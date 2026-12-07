// Nạp Pagefind dùng chung cho /tim-kiem/ và trang 404. Chỉ mục /pagefind/ chỉ có sau npm run build,
// nên ở npm run dev không nạp (trả null) để khỏi lỗi mạng trong console.
import { boNgoac, chuaCum, coDau, gon, hangTen } from './cat-trich.ts';

export const PF_JS = '/pagefind/pagefind.js';

export interface KetQuaCon { url: string; title?: string; excerpt?: string; locations?: number[] }
export interface DuLieuKetQua {
  url: string;
  content?: string;
  excerpt?: string;
  meta?: Record<string, string | undefined>;
  filters?: Record<string, string[] | undefined>;
  sub_results?: KetQuaCon[];
}
export interface KetQua { id?: string; score?: number; data: () => Promise<DuLieuKetQua> }
export interface KetQuaTim { results: KetQua[]; [k: string]: unknown }
export interface Pagefind {
  init?: () => Promise<void>;
  search: (q: string, o?: unknown) => Promise<KetQuaTim | null>;
}

/**
 * Xếp lại kết quả Pagefind theo cụm đã gõ:
 * 1. Gõ từ hai chữ trở lên: Pagefind trả mọi bài có một chữ bất kỳ ("hồng ngọc" ra cả "phổ hồng ngoại", "ngọc trai").
 *    `timCum` chạy thêm một lượt tìm nguyên cụm (Pagefind tìm cụm khi bọc trong ngoặc kép); có bài khớp cụm thì chỉ giữ
 *    các bài đó, theo thứ tự điểm của lượt tìm thường (lượt tìm cụm chấm mọi bài 1 điểm). Không bài nào khớp cụm thì giữ nguyên.
 * 2. Trong `SO_XEP` kết quả đầu: bài có tên (meta "ten" của ChiMucTen) khớp cụm lên trước; gõ có dấu thì bài có đúng
 *    cụm có dấu xếp trên bài chỉ khớp bản bỏ dấu ("cẩm thạch" trên "cam. Thạch anh"); còn lại giữ thứ tự.
 */
export const SO_XEP = 10;
export const sapLai = async (
  q: string | null | undefined,
  kq: KetQuaTim | null,
  tienTo = false,
  timCum?: (c: string) => Promise<KetQuaTim | null>,
): Promise<KetQuaTim | null> => {
  const goc = boNgoac(q);
  const cum = gon(goc);
  if (!cum || !kq || !Array.isArray(kq.results)) return kq;
  let ds = kq.results;
  let ra: KetQuaTim = kq;
  const nhieuChu = cum.includes(' ');
  if (nhieuChu && timCum && ds.length > 1 && ds.every((r) => r.id)) {
    const kc = await timCum(`"${goc}"`).catch(() => null);
    const co = new Set((kc?.results ?? []).map((r) => r.id));
    const loc = ds.filter((r) => co.has(r.id));
    // Số đếm ở bộ lọc "Loại trang" lấy theo lượt tìm cụm cho khớp danh sách đã lọc.
    if (kc && loc.length) {
      ds = loc;
      ra = { ...kq, filters: kc.filters ?? kq.filters, totalFilters: kc.totalFilters ?? kq.totalFilters };
    }
  }
  if (ds.length > 1) {
    const dau = ds.slice(0, SO_XEP);
    const xetDau = nhieuChu && coDau(goc);
    const diem = await Promise.all(dau.map((r) => r.data().then(
      (d) => [hangTen(d.meta?.ten, cum, tienTo), xetDau && !chuaCum([d.meta?.title, d.meta?.ten, d.content], goc) ? 0 : 1],
      () => [0, 0],
    )));
    const xep = dau.map((r, i) => ({ r, d: diem[i], i }))
      .sort((a, b) => b.d[0] - a.d[0] || b.d[1] - a.d[1] || a.i - b.i)
      .map((x) => x.r);
    ds = [...xep, ...ds.slice(SO_XEP)];
  }
  return ds === kq.results ? kq : { ...ra, results: ds };
};

let hua: Promise<Pagefind | null> | null = null;
/** Module pagefind.js đã init, hoặc null khi chạy dev hay nạp lỗi. */
export const napPagefind = (): Promise<Pagefind | null> => {
  if (import.meta.env.DEV) return Promise.resolve(null);
  hua ??= import(/* @vite-ignore */ new URL(PF_JS, location.href).href)
    .then(async (pf: Pagefind) => { await pf.init?.(); return pf; })
    .catch(() => null);
  return hua;
};

/**
 * PagefindUI không có chỗ móc vào thứ tự kết quả, nên đưa nó một module bọc pagefind.js: mọi hàm giữ nguyên,
 * riêng search() xếp lại bằng `sapLai`. Module là blob (cùng gốc với trang, nên import /pagefind/pagefind.js
 * không vướng CORS); PagefindUI nối "pagefind.js" vào bundlePath, phần đó rơi vào sau dấu # nên bị bỏ qua.
 * Trả về giá trị cho tuỳ chọn `bundlePath`.
 */
export const duongBoc = (): string => {
  const pf = new URL(PF_JS, location.href).href;
  (window as unknown as { __sapLaiTim: typeof sapLai }).__sapLaiTim = sapLai;
  const boc = URL.createObjectURL(new Blob([
    `import * as g from ${JSON.stringify(pf)};\nexport * from ${JSON.stringify(pf)};\n` +
    `export const search = async (q, o) => window.__sapLaiTim(q, await g.search(q, o), false, (c) => g.search(c, o));\n`,
  ], { type: 'text/javascript' }));
  return `${boc}#`;
};

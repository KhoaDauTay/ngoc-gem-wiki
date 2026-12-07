// Nạp Pagefind dùng chung cho /tim-kiem/ và trang 404. Chỉ mục /pagefind/ chỉ có sau npm run build,
// nên ở npm run dev không nạp (trả null) để khỏi lỗi mạng trong console.
import { gon, hangTen } from './cat-trich.ts';

export const PF_JS = '/pagefind/pagefind.js';

export interface KetQuaCon { url: string; title?: string; excerpt?: string; locations?: number[] }
export interface DuLieuKetQua {
  url: string;
  excerpt?: string;
  meta?: Record<string, string | undefined>;
  filters?: Record<string, string[] | undefined>;
  sub_results?: KetQuaCon[];
}
export interface KetQua { id?: string; data: () => Promise<DuLieuKetQua> }
export interface KetQuaTim { results: KetQua[]; [k: string]: unknown }
export interface Pagefind {
  init?: () => Promise<void>;
  search: (q: string, o?: unknown) => Promise<KetQuaTim | null>;
}

/** Trong `soXep` kết quả đầu, bài có tên (meta "ten" của ChiMucTen) khớp cụm đã gõ lên trước; còn lại giữ thứ tự. */
export const SO_XEP = 10;
export const sapLai = async (q: string | null | undefined, kq: KetQuaTim | null, tienTo = false): Promise<KetQuaTim | null> => {
  const cum = gon(q ?? '');
  if (!cum || !kq || !Array.isArray(kq.results) || kq.results.length < 2) return kq;
  const dau = kq.results.slice(0, SO_XEP);
  const hang = await Promise.all(dau.map((r) => r.data().then((d) => hangTen(d.meta?.ten, cum, tienTo), () => 0)));
  const xep = dau.map((r, i) => ({ r, h: hang[i], i })).sort((a, b) => b.h - a.h || a.i - b.i).map((x) => x.r);
  return { ...kq, results: [...xep, ...kq.results.slice(SO_XEP)] };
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
    `export const search = async (q, o) => window.__sapLaiTim(q, await g.search(q, o));\n`,
  ], { type: 'text/javascript' }));
  return `${boc}#`;
};

// Bàn đôi (review-san-pham.md mục 3.5): một cặp đá đi qua chuỗi dụng cụ Xưởng, mỗi dụng cụ ở chế độ "So với…".
// Hàm thuần, không DOM, không import dữ liệu: trang ban-doi.astro đưa sẵn danh sách, test node gọi được.
// Không chấm, không biết dụng cụ nào tách được cặp: phiếu chỉ ghi điều người dùng tự bấm.
import type { MaXuong } from './hop-dong.ts';

export const URL_BAN_DOI = '/phong-kiem-dinh/xuong/ban-doi/';
export const urlBanDoi = (a: string, b: string) =>
  `${URL_BAN_DOI}?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`;

/** Khoá của mọi phiếu bàn đôi (riêng, không chung Lịch sử). Nằm trong kho lớn (IndexedDB, game/kho-lon.ts). */
export const KHOA_BAN_DOI = 'ngoc-ban-doi';

/**
 * Dụng cụ không vào bàn đôi. Mọi dụng cụ khác vẽ được hai đá (nc.so).
 * - thu-kim-cuong: khay mẫu riêng theo bảng của bài Máy thử kim cương; trong các đá có trang chỉ kim cương có hàng
 *   trong bảng (moissanite, cubic zirconia, kim cương tổng hợp, thuỷ tinh không có trang đá), nên không cặp nào có
 *   kết quả bút thử cho cả hai đá. Khi có trang cho các đá đó thì cho dụng cụ vẽ hai đá rồi bỏ khỏi đây.
 */
export const NGOAI_BAN_DOI: ReadonlySet<string> = new Set<MaXuong>(['thu-kim-cuong']);

/** Dấu người dùng tự bấm. Bỏ qua = không có dấu. */
export type Dau = 'khac' | 'giong';
/** Phiếu của một cặp: mã dụng cụ → dấu. */
export type Phieu = Record<string, Dau>;
type Kho = { v: 1; cap: Record<string, { dau: Phieu; luc: number }> };

/** Kho kiểu localStorage: trang truyền khoLon (kho-lon.ts), test truyền bản giả. */
export type KhoChu = Pick<Storage, 'getItem' | 'setItem'>;

/** Giữ tối đa bấy nhiêu cặp, bỏ cặp cũ nhất. */
export const TOI_DA_CAP = 60;

/** Một phiếu cho một cặp, không phân biệt trái phải: "Ruby / Spinel" và "Spinel / Ruby" chung phiếu. */
export const khoaCap = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** a, b hợp lệ: cả hai có trang đá, khác nhau. */
export const capHopLe = (a: string | null | undefined, b: string | null | undefined, coTrang: ReadonlySet<string>) =>
  !!a && !!b && a !== b && coTrang.has(a) && coTrang.has(b);

/**
 * Các bước của cặp: dụng cụ có dữ liệu cho cả hai đá, giữ nguyên thứ tự `dungCu` (thứ tự DANH_MUC).
 * `coDl[slug]` = chỉ số trong `dungCu` của các dụng cụ có dữ liệu cho đá đó.
 */
export function buocCuaCap<T>(dungCu: readonly T[], coDl: Readonly<Record<string, readonly number[]>>, a: string, b: string): T[] {
  const coB = new Set(coDl[b] ?? []);
  const chung = new Set((coDl[a] ?? []).filter((i) => coB.has(i)));
  return dungCu.filter((_, i) => chung.has(i));
}

/** ?buoc= (đếm từ 1) → chỉ số 0..n-1; sai hay thiếu thì 0. */
export function docSoBuoc(s: string | null | undefined, n: number): number {
  if (!s || n <= 0 || !/^\d+$/.test(s.trim())) return 0;
  const k = Number(s.trim()) - 1;
  return k >= 0 && k < n ? k : 0;
}

/**
 * Cặp gợi ý cho ô chọn: lấy từ deNham (cả hai chiều), chỉ cặp hai đá có trang và có ít nhất `toiThieu` bước.
 * Mỗi cặp một lần, giữ thứ tự đá đầu theo `ds`.
 */
export function capGoiY(
  ds: readonly { slug: string; deNham: readonly string[] }[],
  coTrang: ReadonlySet<string>,
  soBuoc: (a: string, b: string) => number,
  toiThieu = 1,
): [string, string][] {
  const daCo = new Set<string>();
  const kq: [string, string][] = [];
  for (const d of ds) {
    for (const s of d.deNham) {
      if (!capHopLe(d.slug, s, coTrang)) continue;
      const k = khoaCap(d.slug, s);
      if (daCo.has(k)) continue;
      daCo.add(k);
      if (soBuoc(d.slug, s) >= toiThieu) kq.push([d.slug, s]);
    }
  }
  return kq;
}

function docKho(kho: KhoChu): Kho {
  try {
    const v = JSON.parse(kho.getItem(KHOA_BAN_DOI) ?? 'null');
    if (v && v.v === 1 && v.cap && typeof v.cap === 'object' && !Array.isArray(v.cap)) return v as Kho;
  } catch { /* hỏng thì coi như trống */ }
  return { v: 1, cap: {} };
}

const laDau = (x: unknown): x is Dau => x === 'khac' || x === 'giong';

/** Phiếu của cặp; chưa có hay hỏng thì {}. Bỏ dấu lạ. */
export function docPhieu(kho: KhoChu, a: string, b: string): Phieu {
  const p = docKho(kho).cap[khoaCap(a, b)]?.dau;
  if (!p || typeof p !== 'object') return {};
  return Object.fromEntries(Object.entries(p).filter(([, v]) => laDau(v))) as Phieu;
}

/** Ghi (hoặc xoá, khi dau = null) dấu của một dụng cụ. Trả phiếu mới. Kho đầy hay bị chặn thì vẫn trả phiếu. */
export function ghiDau(kho: KhoChu, a: string, b: string, ma: string, dau: Dau | null, bay = Date.now()): Phieu {
  const k = docKho(kho);
  const khoa = khoaCap(a, b);
  const phieu: Phieu = { ...(k.cap[khoa]?.dau ?? {}) };
  if (dau) phieu[ma] = dau; else delete phieu[ma];
  if (Object.keys(phieu).length) k.cap[khoa] = { dau: phieu, luc: bay };
  else delete k.cap[khoa];
  const ds = Object.entries(k.cap);
  if (ds.length > TOI_DA_CAP) {
    ds.sort((x, y) => y[1].luc - x[1].luc);
    k.cap = Object.fromEntries(ds.slice(0, TOI_DA_CAP));
  }
  try { kho.setItem(KHOA_BAN_DOI, JSON.stringify(k)); } catch { /* chế độ riêng tư, đầy bộ nhớ */ }
  return phieu;
}

/**
 * Gộp hai bản kho (chuỗi JSON) khi hai tab cùng ghi: mỗi cặp lấy bản có `luc` mới hơn, hoà thì bản `ram`. Cặp chỉ một
 * bên có thì giữ (bản gộp không xoá được cặp vừa xoá ở tab kia: chấp nhận, xoá phiếu hiếm). Giữ TOI_DA_CAP cặp mới nhất.
 */
export function hopNhatBanDoi(nen: string, ram: string): string {
  const doc = (s: string) => docKho({ getItem: () => s, setItem: () => {} });
  const a = doc(nen).cap, b = doc(ram).cap;
  const cap: Kho['cap'] = { ...a };
  for (const [k, v] of Object.entries(b)) if (!cap[k] || !(cap[k].luc > v.luc)) cap[k] = v;
  const ds = Object.entries(cap).sort((x, y) => y[1].luc - x[1].luc).slice(0, TOI_DA_CAP);
  return JSON.stringify({ v: 1, cap: Object.fromEntries(ds) } satisfies Kho);
}

/** Xoá phiếu của cặp. */
export function xoaPhieu(kho: KhoChu, a: string, b: string) {
  const k = docKho(kho);
  delete k.cap[khoaCap(a, b)];
  try { kho.setItem(KHOA_BAN_DOI, JSON.stringify(k)); } catch { /* như trên */ }
}

/** Tóm tắt phiếu theo thứ tự bước: thấy khác, không thấy khác, chưa đánh dấu. Dấu của dụng cụ không còn trong bước bị bỏ. */
export function tomTat<T extends { ma: string }>(buoc: readonly T[], phieu: Phieu) {
  return {
    khac: buoc.filter((t) => phieu[t.ma] === 'khac'),
    giong: buoc.filter((t) => phieu[t.ma] === 'giong'),
    chua: buoc.filter((t) => !laDau(phieu[t.ma])),
  };
}

// Cân thuỷ tĩnh ở nhà (docs/nang-cap/review-san-pham.md mục 3.3 phần 1): tỷ trọng = A ÷ (A − W) kèm khoảng sai số.
// Chỉ có toán. Mỗi lần đọc cân coi như lệch tối đa một bước cân (độ phân giải) về mỗi phía.
// SG = 1 ÷ (1 − W/A) tăng theo W/A, nên khoảng là chính xác (trường hợp xấu nhất):
//   thấp nhất khi A lớn nhất và W nhỏ nhất, cao nhất khi A nhỏ nhất và W lớn nhất.

export const DO_PHAN_GIAI = [0.1, 0.01, 0.001] as const;
export type DoPhanGiai = (typeof DO_PHAN_GIAI)[number];

/** Nửa bề rộng khoảng chia cho tỷ trọng vượt mức này thì cảnh báo viên quá nhỏ cho cân. */
export const NGUONG_RONG = 0.02;

export type KetQuaTyTrong =
  | { ok: false; loi: 'thieu' | 'so-sai' | 'a-khong-duong' | 'w-am' | 'w-khong-nho-hon-a' | 'qua-nho'; o?: 'a' | 'w' }
  | { ok: true; sg: number; thap: number; cao: number; rong: boolean; soLe: number };

/** Đọc số người dùng gõ: nhận cả dấu phẩy lẫn dấu chấm thập phân, bỏ khoảng trắng. Rỗng → null, sai → NaN. */
export function docSo(chu: string): number | null {
  const s = chu.trim().replace(/\s+/g, '').replace(',', '.');
  if (s === '') return null;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  return Number(s);
}

/** Số chữ số thập phân để hiện: đủ để hai đầu khoảng khác nhau, ít nhất 2, nhiều nhất 3. */
function soLeHien(thap: number, cao: number): number {
  return cao - thap >= 0.02 ? 2 : 3;
}

export function tinhTyTrong(a: number | null, w: number | null, r: number): KetQuaTyTrong {
  if (a == null) return { ok: false, loi: 'thieu', o: 'a' };
  if (w == null) return { ok: false, loi: 'thieu', o: 'w' };
  if (!Number.isFinite(a)) return { ok: false, loi: 'so-sai', o: 'a' };
  if (!Number.isFinite(w)) return { ok: false, loi: 'so-sai', o: 'w' };
  if (a <= 0) return { ok: false, loi: 'a-khong-duong', o: 'a' };
  if (w < 0) return { ok: false, loi: 'w-am', o: 'w' };
  if (w >= a) return { ok: false, loi: 'w-khong-nho-hon-a', o: 'w' };
  // Mẫu số nhỏ nhất có thể: (A − r) − (W + r). Không dương thì khoảng không chặn trên: cân này không đo được.
  if (a - w <= 2 * r * (1 + 1e-9) || a - r <= 0) return { ok: false, loi: 'qua-nho' };
  const sg = a / (a - w);
  const thap = (a + r) / (a + r - Math.max(0, w - r));
  const cao = (a - r) / (a - r - (w + r));
  const rong = (cao - thap) / 2 / sg > NGUONG_RONG;
  return { ok: true, sg, thap, cao, rong, soLe: soLeHien(thap, cao) };
}

/** Số kiểu Việt (dấu phẩy thập phân). */
export function soViet(x: number, soLe: number): string {
  return x.toFixed(soLe).replace('.', ',');
}

/** Số cho URL (dấu chấm), làm tròn 2 chữ số như quy ước Kho `?tt=`. */
export function soUrl(x: number): string {
  return String(Math.round(x * 100) / 100);
}

/**
 * A − W tối thiểu (gam) để nửa khoảng không quá NGUONG_RONG, xấp xỉ bậc một quanh tỷ trọng sg:
 * sai số tương đối ≈ r·(2 − 1/sg) ÷ (A − W).
 */
export function chenhToiThieu(r: number, sg: number): number {
  return (r * (2 - 1 / sg)) / NGUONG_RONG;
}

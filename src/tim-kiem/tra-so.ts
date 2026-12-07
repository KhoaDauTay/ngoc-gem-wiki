// Nhận dạng truy vấn tìm kiếm là một số đo ("1,76", "chiết suất 1.76", "tỷ trọng 4") để /tim-kiem/ hiện dòng đầu
// "Tra đá có chiết suất quanh 1,76" trỏ sang Kho (/da/?cs= hoặc ?tt=). Hàm thuần, không phụ thuộc trình duyệt.
//
// Luật:
// - Có từ "chiết suất" (hay "RI"): số trong 1,3–3,0 → chiết suất.
// - Có từ "tỷ trọng" / "tỉ trọng" (hay "SG"): số trong 1,0–7,0 → tỷ trọng.
// - Chỉ có số, phải có phần thập phân và nằm trong 1,3–3,0 → chiết suất; từ 2,0 trở lên kèm thêm lối tra tỷ trọng
//   (số trong khoảng đó cũng hay gặp ở tỷ trọng).
// - Có chữ khác ngoài từ khoá và vài chữ đệm ("khoảng", "quanh", "~", "=") → không phải tra số.

export type TruongSo = 'cs' | 'tt';
export type TraSo = { truong: TruongSo; so: number; /** số viết kiểu Việt để hiện */ chu: string; /** số trong URL (dấu chấm) */ url: string };
export type KetQuaTraSo = { chinh: TraSo; khac?: TraSo };

const KHOANG: Record<TruongSo, [number, number]> = { cs: [1.3, 3.0], tt: [1.0, 7.0] };
const TU_CS = /^(?:chiet suat|ri)$/;
const TU_TT = /^(?:ty trong|ti trong|sg|khoi luong rieng)$/;
const DEM = /\b(?:khoang|quanh|tam|chung|gan|la|bang|co)\b/g;

const boDau = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

const tao = (truong: TruongSo, soChu: string): TraSo => {
  const url = soChu.replace(',', '.');
  return { truong, so: Number(url), chu: url.replace('.', ','), url };
};
const trong = (truong: TruongSo, x: number) => x >= KHOANG[truong][0] && x <= KHOANG[truong][1];

export function nhanDangSo(q: string | null | undefined): KetQuaTraSo | null {
  const s = boDau((q ?? '').trim().toLowerCase()).replace(/[~≈=:]/g, ' ');
  const m = s.match(/(?<![\d.,])(\d+(?:[.,]\d+)?)(?![\d.,])/);
  if (!m || s.match(/\d+(?:[.,]\d+)?/g)!.length > 1) return null;
  const soChu = m[1];
  const x = Number(soChu.replace(',', '.'));
  if (!Number.isFinite(x)) return null;
  const tu = (s.slice(0, m.index) + ' ' + s.slice(m.index! + soChu.length)).replace(DEM, ' ').replace(/\s+/g, ' ').trim();

  if (!tu) {
    if (!/[.,]/.test(soChu) || !trong('cs', x)) return null;
    const chinh = tao('cs', soChu);
    return x >= 2 && trong('tt', x) ? { chinh, khac: tao('tt', soChu) } : { chinh };
  }
  const truong: TruongSo | null = TU_CS.test(tu) ? 'cs' : TU_TT.test(tu) ? 'tt' : null;
  if (!truong || !trong(truong, x)) return null;
  return { chinh: tao(truong, soChu) };
}

const TEN: Record<TruongSo, string> = { cs: 'chiết suất', tt: 'tỷ trọng' };
export const tenTruong = (t: TruongSo) => TEN[t];
export const urlTraSo = (t: TraSo) => `/da/?${t.truong}=${t.url}`;

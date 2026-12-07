// Mẫu giả định (review-san-pham.md 3.4): ở khúc xạ kế, chất lỏng nặng, cân thuỷ tĩnh, kính phân cực, người dùng kéo
// chiết suất, lưỡng chiết, tỷ trọng hay chọn quang tính thay cho chọn đá. Ở đây dựng một DaGame tổng hợp từ các biến đó
// để dụng cụ chạy đúng nhánh vật lý đang có (vachKhucXa, noiChim, A ÷ (A − W), doSangPhanCucDu). Không gắn tên đá,
// không thêm số ngọc học: chỉ những số người dùng tự đặt. Thuần TS, không đụng DOM (test node đọc được).
import type { DaGame } from '../game/kiem-dinh.ts';
import type { GiaTriSo } from '../game/doc-thong-so.ts';
import type { MaXuong } from './hop-dong.ts';

export const SLUG_GIA_DINH = 'gia-dinh';
export const TEN_GIA_DINH = 'Mẫu giả định';
export const NHAN_GIA_DINH = 'Mẫu giả định, không phải đá thật';
/** Màu trung tính (xám xanh): không giống màu nhận diện của đá nào trong Kho. */
export const MAU_GIA_DINH = '#9aa7ad';

export type QuangTinhGD = 'dang-huong' | 'don-truc' | 'luong-truc';
export type ThamSoGiaDinh = { cs: number; lc: number; tt: number; qt: QuangTinhGD };
export type BienGD = keyof ThamSoGiaDinh;

/** Mỗi dụng cụ chỉ hiện biến nó cần. */
export const BIEN_THEO_MA: Partial<Record<MaXuong, BienGD[]>> = {
  'khuc-xa-ke': ['cs', 'lc'],
  'chat-long': ['tt'],
  'can-thuy-tinh': ['tt'],
  'phan-cuc': ['qt'],
};
export const coGiaDinh = (ma: MaXuong) => !!BIEN_THEO_MA[ma];
export const laGiaDinh = (d: { slug: string } | null | undefined) => d?.slug === SLUG_GIA_DINH;
/**
 * Đá mới so với đá đang đặt: khác slug, hoặc cùng là mẫu giả định nhưng biến đã đổi (mỗi lần đổi biến là một đối tượng
 * mới). Dụng cụ dùng để xoá số đã đọc của mẫu cũ.
 */
export const doiMau = (cu: DaGame, moi: DaGame) => cu.slug !== moi.slug || (laGiaDinh(moi) && cu !== moi);

export type KhoangGD = { min: number; max: number; buoc: number; le: number };
/** Khoảng thanh trượt (quy ước của trang, không phải số đo). le = số chữ số lẻ khi hiện và ghi URL. */
export const KHOANG_GD: Record<'cs' | 'lc' | 'tt', KhoangGD> = {
  cs: { min: 1.4, max: 2, buoc: 0.005, le: 3 },
  lc: { min: 0, max: 0.3, buoc: 0.001, le: 3 },
  tt: { min: 2, max: 5, buoc: 0.01, le: 2 },
};
export const TEN_QT: Record<QuangTinhGD, string> = { 'dang-huong': 'Đẳng hướng', 'don-truc': 'Đơn trục', 'luong-truc': 'Lưỡng trục' };
export const THAM_SO_DAU: ThamSoGiaDinh = { cs: 1.6, lc: 0.01, tt: 3, qt: 'don-truc' };

/** Kẹp vào khoảng và làm tròn theo bước. */
export function kep(bien: 'cs' | 'lc' | 'tt', v: number): number {
  const k = KHOANG_GD[bien];
  if (!Number.isFinite(v)) return THAM_SO_DAU[bien];
  const t = Math.min(k.max, Math.max(k.min, v));
  const n = Math.round((t - k.min) / k.buoc);
  return Number((k.min + n * k.buoc).toFixed(k.le));
}

/** Số kiểu Việt: dấu phẩy, đủ `le` chữ số lẻ. */
export const soGD = (bien: 'cs' | 'lc' | 'tt', v: number) => v.toFixed(KHOANG_GD[bien].le).replace('.', ',');

const docSo = (s: string | null) => (s == null || s.trim() === '' ? NaN : Number(s.trim().replace(',', '.')));

/** Đọc ?cs=&lc=&tt=&qt= (thiếu hay sai thì lấy mặc định, ngoài khoảng thì kẹp). */
export function docThamSo(q: URLSearchParams): ThamSoGiaDinh {
  const so = (b: 'cs' | 'lc' | 'tt') => {
    const v = docSo(q.get(b));
    return Number.isFinite(v) ? kep(b, v) : THAM_SO_DAU[b];
  };
  const qt = q.get('qt');
  return { cs: so('cs'), lc: so('lc'), tt: so('tt'), qt: qt && qt in TEN_QT ? (qt as QuangTinhGD) : THAM_SO_DAU.qt };
}

/** Cặp khoá–giá trị cho URL, chỉ biến dụng cụ cần (số dấu chấm, bỏ số 0 thừa). */
export function thamSoUrl(ts: ThamSoGiaDinh, ma: MaXuong): [BienGD, string][] {
  return (BIEN_THEO_MA[ma] ?? []).map((b) => [b, b === 'qt' ? ts.qt : String(Number(ts[b].toFixed(KHOANG_GD[b].le)))]);
}

function giaTri(min: number, max: number, le: number): GiaTriSo {
  const v = (x: number) => x.toFixed(le).replace('.', ',');
  return { goc: min === max ? v(min) : `${v(min)}–${v(max)}`, min, max, doan: [{ min, max }], co: [], ghiChu: [] };
}

/**
 * DaGame tổng hợp cho dụng cụ `ma`. Chỉ điền trường dụng cụ đó đọc; trường khác để trống như "bài không ghi".
 * Khúc xạ kế: lưỡng chiết 0 là đẳng hướng (một ranh giới), lớn hơn 0 là đơn trục dương (một ranh giới đứng yên, một
 * ranh giới chạy khi xoay đá). Phân cực: quang tính người dùng chọn; lưỡng chiết để trống (vòng màu dùng mặc định).
 */
export function taoDaGiaDinh(ts: ThamSoGiaDinh, ma: MaXuong): DaGame {
  const bien = BIEN_THEO_MA[ma] ?? [];
  const coCs = bien.includes('cs'), coTt = bien.includes('tt'), coQt = bien.includes('qt');
  const cs = kep('cs', ts.cs), lc = kep('lc', ts.lc), tt = kep('tt', ts.tt);
  const qt: QuangTinhGD = coCs ? (lc > 0 ? 'don-truc' : 'dang-huong') : ts.qt;
  const coQuangTinh = coCs || coQt;
  return {
    slug: SLUG_GIA_DINH,
    ten: TEN_GIA_DINH,
    mau: MAU_GIA_DINH,
    kieu: 'tron',
    mauSac: [],
    thongSo: {
      doCung: null,
      chietSuat: coCs ? giaTri(cs, Number((cs + lc).toFixed(3)), 3) : null,
      tyTrong: coTt ? giaTri(tt, tt, 2) : null,
    },
    dangHuong: coQuangTinh ? (qt === 'dang-huong' ? 'dang-huong' : 'di-huong') : null,
    quangTinh: coQuangTinh ? { loai: qt, dau: qt === 'dang-huong' ? null : 'duong' } : null,
    kiemDinh: {
      luongChiet: coCs && lc > 0 ? giaTri(lc, lc, 3) : null,
      daSac: null, phatQuang: null, catKhai: null, baoThe: [],
    },
    nhanDoi: false,
    phanCucDiThuong: null,
    tanSac: null,
    choiDuoc: { doCung: false, chietSuat: coCs, tyTrong: coTt, phanCuc: coQt },
    deNham: [],
    mo: [],
    noiXuatHien: [],
  };
}

/** Câu ngắn tả mẫu đang đặt (dòng "Đang đặt"), chỉ biến của dụng cụ. */
export function moTaGiaDinh(ts: ThamSoGiaDinh, ma: MaXuong): string {
  return (BIEN_THEO_MA[ma] ?? []).map((b) =>
    b === 'cs' ? `chiết suất ${soGD('cs', ts.cs)}`
      : b === 'lc' ? `lưỡng chiết ${soGD('lc', ts.lc)}`
        : b === 'tt' ? `tỷ trọng ${soGD('tt', ts.tt)}`
          : TEN_QT[ts.qt].toLocaleLowerCase('vi')).join(', ');
}

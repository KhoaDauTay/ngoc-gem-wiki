// URL vào Phòng kiểm định (V15, P8). Không import gì ngoài kiểu: dùng được ở script phía trình duyệt.
import type { MaDungCu } from './ban';
import type { MaXuong } from '../xuong/hop-dong';

export const URL_CA = '/phong-kiem-dinh/ca-kiem-dinh/';
/** Đo thử từ trang đá: không tính điểm, không tính ca trực, Sổ mẫu chỉ ghi "gặp". */
export const urlThu = (slug: string) => `${URL_CA}?dapan=${slug}&thu=1`;
/** Mở ca kiểm định, cầm sẵn một dụng cụ. */
export const urlDungCu = (ma: MaDungCu) => `${URL_CA}?dc=${ma}`;
/** Dựng lại đúng một ca đã chơi (cùng hạt giống, cùng đáp án). */
export const urlLamLai = (hatGiong: number, slug: string, nguonEp?: string) =>
  `${URL_CA}?ca=${hatGiong >>> 0}&da=${slug}${nguonEp ? `&nguon=${nguonEp}` : ''}`;
/** Ca mới (hạt giống mới) với đáp án là đá này. */
export const urlCaMoi = (slug: string) => `${URL_CA}?da=${slug}`;
/** Lịch sử chung (mọi trò, Xưởng, Sổ mẫu). /phong-kiem-dinh/so-mau/ chỉ còn là trang chuyển hướng tới đây. */
export const URL_LICH_SU = '/lich-su/';
/** Tên cũ, giữ cho ban-tham-dinh.ts (link "Sổ mẫu"): nay trỏ tới trang lịch sử. */
export const URL_SO_MAU = URL_LICH_SU;
/** Một dụng cụ Xưởng (hay bàn phân loại/phân cấp) với mẫu `slug`; `mau` = hạt giống khi mẫu có biến thể ngẫu nhiên. */
export const urlXuong = (ma: MaXuong, slug?: string, mau?: number) => {
  const q = new URLSearchParams();
  if (slug) q.set('da', slug);
  if (mau !== undefined) q.set('mau', String(mau >>> 0));
  const s = q.toString();
  return `/phong-kiem-dinh/xuong/${ma}/${s ? `?${s}` : ''}`;
};
/** Hồ sơ mẫu vật của một đá, cuộn tới phần mẫu đã kiểm trong ca (chỉ dùng sau khi ca đóng dấu). */
export const urlHoSoCa = (slug: string) => `/phong-kiem-dinh/ho-so/?da=${encodeURIComponent(slug)}#mau-ca`;

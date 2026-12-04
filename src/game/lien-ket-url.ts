// URL vào Phòng kiểm định (V15, P8). Không import gì ngoài kiểu: dùng được ở script phía trình duyệt.
import type { MaDungCu } from './ban';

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
export const URL_SO_MAU = '/phong-kiem-dinh/so-mau/';

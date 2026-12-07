// Luyện kiểm định theo một mỏ Việt Nam (v5 GD-10, v7 PD-7): điều kiện và danh sách đá dùng chung cho Sổ mẫu
// ở /lich-su/ và nút ở trang mỏ. Ngưỡng lấy từ ban.ts để khớp ô Luyện của ca kiểm định (moChoiDuoc).
import { DA_TOI_THIEU_MO, TIEN_TO_LUYEN_MO } from './ban.ts';
import { URL_CA } from './lien-ket-url.ts';

/** Mỏ cần ít nhất chừng này đá làm được đáp án thì mới luyện được. */
export const LUYEN_MO_TOI_THIEU = DA_TOI_THIEU_MO;

/** Đá của mỏ `moId` (theo trường `mo` của bài đá) có trong tập đá chơi được, giữ thứ tự của `ds`. */
export function daChoiDuocCuaMo<T extends { id: string; data: { mo: string[] } }>(moId: string, ds: T[], choi: Set<string>): T[] {
  return ds.filter((d) => choi.has(d.id) && d.data.mo.includes(moId));
}

/** Mỏ có đủ đá chơi được để mở một lượt luyện. */
export const luyenDuocMo = (soDaChoiDuoc: number) => soDaChoiDuoc >= LUYEN_MO_TOI_THIEU;

/** Ca kiểm định với ô Luyện chọn sẵn mỏ này. */
export const urlLuyenMo = (moId: string) => `${URL_CA}?luyen=${TIEN_TO_LUYEN_MO}${moId}`;

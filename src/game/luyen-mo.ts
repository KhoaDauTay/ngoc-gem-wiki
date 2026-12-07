// Luyện kiểm định theo một mỏ Việt Nam (v5 GD-10, v7 PD-7): điều kiện và danh sách đá dùng chung cho Sổ mẫu
// ở /lich-su/ và nút ở trang mỏ. Ngưỡng lấy từ ban.ts để khớp ô Luyện của ca kiểm định (moChoiDuoc).
// v8 GD-2: luyện một nhóm khoáng vật, cùng chỗ (luyenNhomDuoc, urlLuyenNhom) cho Sổ mẫu, trang nhóm và ô Luyện.
import { DA_TOI_THIEU_MO, TIEN_TO_LUYEN_MO, TIEN_TO_LUYEN_NHOM, luyenNhomDuoc as nhomDuoc, nhomChoiDuoc } from './ban.ts';
import type { DuLieuGame } from './kiem-dinh.ts';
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

/**
 * v8 GD-2: nhóm `nhomId` luyện được: ít nhất hai đá của nhóm làm đáp án được mà mỗi ca có >= 2 nghi vấn thuộc nhóm (cặp
 * chỉ khác màu không chung ca, nên corundum, chrysoberyl, spodumene không đạt). `dl`: dữ liệu game đầy đủ (lúc build:
 * taoDuLieuGame() của xuat-du-lieu; phía trình duyệt: du-lieu.json). Cùng điều kiện với ô Luyện và chonCaTruc({ nhom }).
 */
export const luyenNhomDuoc = (dl: DuLieuGame, nhomId: string) => nhomDuoc(dl, nhomId);

/** v8 GD-2: slug các nhóm luyện được, xếp theo tên. */
export const nhomLuyenDuoc = (dl: DuLieuGame): string[] => nhomChoiDuoc(dl).map((n) => n.slug);

/** Ca kiểm định với ô Luyện chọn sẵn nhóm này. */
export const urlLuyenNhom = (nhomId: string) => `${URL_CA}?luyen=${TIEN_TO_LUYEN_NHOM}${nhomId}`;

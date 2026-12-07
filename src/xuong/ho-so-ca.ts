// Hồ sơ mẫu vật cho mẫu của ca kiểm định (gắn với review-san-pham.md 3.1). Phần thuần, test node chạy được.
// - Bàn thẩm định chỉ gọi dongSoTuBan lúc ketThuc (sau khi đóng dấu): trước đó mẫu ẩn danh, không ghi gì theo slug thật.
// - Dòng sổ nằm trong bản ghi ca của sổ Lịch sử (MauDaQua.dongSo, luu.ts), không nằm trong `ngoc-ho-so`: hồ sơ Xưởng
//   một lúc một viên, ghi vào đó sẽ đè hồ sơ đang mở. Trang /phong-kiem-dinh/ho-so/ đọc cả hai, mỗi nguồn một phần.
// - Không chấm, không so: trang đặt dòng sổ cạnh chữ bài (baiGhiCho), như phiếu Xưởng.
// Import nội bộ có đuôi .ts để test chạy bằng node.
import type { MaPhepDo } from '../game/kiem-dinh.ts';
import { lamSachDongSo, type DongSoCa, type MauDaQua } from '../game/luu.ts';
import { sapSo, type DongPhu } from '../game/ban-ui/tu-phu-thuan.ts';
import { DUNG_CU_HO_SO } from './ho-so.ts';
import type { MaXuong } from './hop-dong.ts';

const THEO_PHEP_DO: Record<Exclude<MaPhepDo, `chatLong-${number}`>, MaXuong> = {
  chietSuat: 'khuc-xa-ke', luongChiet: 'khuc-xa-ke',
  phanCuc: 'phan-cuc', daSac: 'luong-sac',
  phatQuang: 'uv', phatQuangDai: 'uv', phatQuangNgan: 'uv',
  catKhai: 'kinh-lup', baoThe: 'kinh-lup', dauVet: 'kinh-lup',
  doCung: 'do-cung',
};
const MA_HO_SO = new Set<string>(DUNG_CU_HO_SO.map((t) => t.ma));

/** Dụng cụ Xưởng của một dòng sổ: mã phép đo của giá chính, hoặc mã dụng cụ tủ phụ (đã là mã Xưởng). Lạ thì null. */
export function dungCuCuaDong(ma: string): MaXuong | null {
  if (/^chatLong-\d+$/.test(ma)) return 'chat-long';
  if (Object.prototype.hasOwnProperty.call(THEO_PHEP_DO, ma)) return THEO_PHEP_DO[ma as keyof typeof THEO_PHEP_DO];
  return MA_HO_SO.has(ma) ? (ma as MaXuong) : null;
}

/** Sổ của mẫu trên bàn (cùng thứ tự sổ đang hiện, cũ trước) thành dòng có mã dụng cụ, để ghi kèm bản ghi ca. */
export function dongSoTuBan<M extends string>(
  thuTu: readonly M[], ghi: ReadonlyMap<M, string>, phu: ReadonlyMap<string, DongPhu>,
): DongSoCa[] {
  const ra: DongSoCa[] = [];
  for (const x of sapSo(thuTu, ghi, phu)) {
    const dc = dungCuCuaDong(x.ma);
    if (dc) ra.push({ dc, chu: x.chu });
  }
  return ra;
}

/** Một hàng của bảng mẫu đã kiểm: dụng cụ và các dòng sổ của nó, theo thứ tự trang mục Xưởng. */
export type HangMauCa = { ma: MaXuong; dong: string[] };
export function hangMauCa(dong: readonly DongSoCa[]): HangMauCa[] {
  const theoMa = new Map<string, string[]>();
  for (const d of dong) {
    const ds = theoMa.get(d.dc) ?? [];
    if (!ds.includes(d.chu)) ds.push(d.chu);
    theoMa.set(d.dc, ds);
  }
  return DUNG_CU_HO_SO.filter((t) => theoMa.has(t.ma)).map((t) => ({ ma: t.ma, dong: theoMa.get(t.ma)! }));
}

/** Số mẫu ca hiện cho một đá (mới nhất trước). */
export const TOI_DA_MAU_CA = 10;
/** Mẫu có ít nhất một hàng hiện được (dòng hợp lệ của dụng cụ có trong hồ sơ): dòng hỏng không thành khối rỗng. */
const coDong = (m: MauDaQua) => hangMauCa(lamSachDongSo(m.dongSo)).length > 0;

/** Mẫu đã kiểm của đá `slug` có dòng sổ, mới nhất trước. */
export function mauCaCuaDa(ls: readonly MauDaQua[], slug: string, toiDa = TOI_DA_MAU_CA): MauDaQua[] {
  return ls.filter((m) => m.slug === slug && coDong(m)).sort((a, b) => b.ngay - a.ngay).slice(0, toiDa);
}

/** Slug các đá có mẫu đã kiểm (có dòng sổ), đá kiểm gần nhất trước. */
export function daCoMauCa(ls: readonly MauDaQua[]): string[] {
  const ra: string[] = [];
  for (const m of [...ls].sort((a, b) => b.ngay - a.ngay)) if (coDong(m) && !ra.includes(m.slug)) ra.push(m.slug);
  return ra;
}

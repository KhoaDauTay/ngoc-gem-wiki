// Liên kết bài viết ↔ Xưởng dụng cụ (ke-hoach.md mục 1, việc F): thẻ Markdoc thuDungCu và khối "Thử trong Xưởng"
// ở trang đá. Chạy lúc build (Astro frontmatter): dụng cụ có dữ liệu cho đá đọc từ taoDuLieuGame (astro:content),
// import động như lien-ket-game.ts để file này không kéo content vào script trình duyệt.
import { THEO_MA, coTrenMuc, laMaXuong, type MaXuong, type ThongTinDungCu } from './hop-dong.ts';
import { coDungCu } from './nap.ts';

// URL dùng chung với lịch sử và bàn 3D: urlXuong(ma, slug?, mau?) ở src/game/lien-ket-url.ts.
export { urlXuong } from '../game/lien-ket-url';

/** Chữ thường ở chữ cái đầu, để đặt giữa câu: "Kính lúp 10×" → "kính lúp 10×". */
export const giuaCau = (s: string) => s.charAt(0).toLocaleLowerCase('vi') + s.slice(1);

/** Thông tin dụng cụ cho thẻ thuDungCu; mã sai thì null (npm run kiem đã báo lỗi). */
export const thongTinMa = (ma: string): ThongTinDungCu | null => (laMaXuong(ma) ? THEO_MA.get(ma)! : null);

// Thứ tự trên trang đá: dụng cụ của bảng "Nhận biết & kiểm định" trước, rồi tới các dụng cụ còn lại có số đo riêng
// của đá. Bỏ thước kẹp, cân carat, giác cắt, bàn phân cấp: không phụ thuộc đá nên không giúp nhận biết.
const THU_TU_TRANG_DA: MaXuong[] = [
  'khuc-xa-ke', 'phan-cuc', 'luong-sac', 'chat-long', 'can-thuy-tinh', 'uv', 'kinh-lup',
  'quang-pho', 'chelsea', 'hien-vi', 'thu-kim-cuong', 'do-cung', 'so-mau', 'phan-loai',
];

let boNho: Promise<Map<string, ThongTinDungCu[]>> | null = null;

/** slug đá → dụng cụ thử được (lên trang mục, đã có file dụng cụ, đá có dữ liệu), theo THU_TU_TRANG_DA. */
function bangDungCu(): Promise<Map<string, ThongTinDungCu[]>> {
  boNho ??= (async () => {
    const { taoDuLieuGame } = await import('../game/xuat-du-lieu');
    const { da } = await taoDuLieuGame();
    const dung = THU_TU_TRANG_DA.map((ma) => THEO_MA.get(ma)!).filter((t) => coDungCu(t.ma) && coTrenMuc(t, da));
    return new Map(da.map((d) => [d.slug, dung.filter((t) => t.canDuLieu(d))]));
  })();
  boNho.catch(() => { boNho = null; });
  return boNho;
}

/** Dụng cụ cho khối "Thử trong Xưởng" ở trang đá. Rỗng thì trang không hiện khối. */
export async function dungCuCuaDa(slug: string): Promise<ThongTinDungCu[]> {
  return (await bangDungCu()).get(slug) ?? [];
}

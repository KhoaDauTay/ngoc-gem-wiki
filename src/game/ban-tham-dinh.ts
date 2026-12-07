// Giao diện bàn thẩm định (chế độ Ca kiểm định, Phiên bản 12–15). Cơ chế theo thiết kế "Nhà Thẩm Định" của
// chủ dự án: đo tự do, mỗi dụng cụ là một thao tác tay (xoay đá dưới kính lúp, kéo sợi chỉ khúc xạ kế, xoay giữa hai
// kính phân cực, thả vào chất lỏng, bật đèn UV sóng dài hay sóng ngắn). Đúng loài rồi thì (nếu bài có dữ liệu) còn
// bước hai: tự nhiên, tổng hợp, đã xử lý, hay chưa đủ căn cứ và gửi phòng lab (V14).
// V15 (docs/phien-ban/v15-chot.md):
// - Luật nghi vấn mới: game KHÔNG tự gạch. Sổ chỉ ghi kết quả đo; người chơi tự bấm "Loại" như ghi nháp; bảng số tham
//   chiếu chỉ có cột của kênh đã đo, không tô màu khớp/không khớp. Kết luận hai bước: "Chọn" rồi "Kết luận".
// - Chế độ tập trung: lớp HTML trên sân khấu có thứ tự z cố định (Z_SAN), không che hộp bao mẫu (kiemLopHtml dưới
//   ?debug=tap-trung); bảng điều khiển đè mép dưới sân khấu và báo chiều cao cho cảnh (datVungTrong).
// - Khởi động 2D trước, 3D sau (doiCanh); thao tác kéo dùng ganKeo (ban-ui/thao-tac.ts).
// - v3 3D-Đ7: mất context thì về 2D và giữ cảnh 3D đã mất; trình duyệt trả context thì dựng lại 3D (matCtx3d,
//   phucHoi3d). Mất lần thứ ba trong 60 s thì ở hẳn 2D.
// - Ca sinh từ hạt giống (ban.ts chonCaTruc); lịch sử kiểm định, Sổ mẫu, ca đang chơi lưu ở luu.ts.
// Đợt hiệu ứng 3D (docs/phien-ban/hieu-ung-3d-ke-hoach.md): khúc xạ kế xoay đá + kính phân cực + thị kính GL; kính phân
// cực xoay tấm trên (nấc bắt chéo / song song, phép thử 90°); kính lưỡng sắc đổi hướng nhìn (đá ba màu); kính lúp trường
// sáng / tối, thang độ sâu, hai ngón. Mỗi số trên màn do một hàm thuần ở src/3d/hieu-ung/cong-thuc.ts tính.
// Logic ở ban.ts, cảnh 3D ở src/3d/ban (tải lười), cảnh 2D ở ban-ui/canh-2d.ts, màn kết ở ban-ui/man-ket.ts.
import { dangThoCua } from '../3d/da/dang-tho.ts';
import { $, tao, taiDuLieu, veBangDiem, ganPhimSo } from './do-vui';
import {
  docTienDo, ghiTienDo, luuCa, docCa, xoaCa, ghiSoMau, docLichSu, ghiMau, trongSoChon, docCo, ghiCo, bacCaTruc,
  docLanTap, tangLanTap, tienDoBac, napKho,
  type CaDangLuu, type MauDaQua,
} from './luu';
import { soViet } from './doc-thong-so.ts';
import { bienTheChoiDuoc, coTheLamDapAn, quangTinhCua, type DaGame, type DuLieuGame, type MaPhepDo, type SongUV } from './kiem-dinh';
import {
  CAC_HINH, DIEM_NGUON_GOC, GIA_DUNG_CU, SAI_TOI_DA, TEN_COT, TEN_KET_LUAN_NG, tenHinhThucCa,
  caThanhLuu, caTuLuu, cauSoNgan, chonCaTruc, cotCua, diemLoai, giaTriMau,
  kieuHienThi, kim3HuongCa, mauTap, nBetaCa, noiChim, oLuongSac as oLuongSacCa, phatQuangUv, phepDoCua, phepDoGhiDuoc, phepDoSong,
  taoCaBan, tuChoiCua, moChoiDuoc, locMo, timMo, TIEN_TO_LUYEN_MO, TIEN_TO_LUYEN_NHOM, nhomChoiDuoc, luyenMotDaDuoc,
  type CaBan, type HinhThuc, type KetLuanNguonGoc, type MaDungCu, type MoGame, type NguonGoc,
} from './ban';
import type { MauVat } from '../3d/ban';
import { coWebGL2, chonBac, docHinh, ghiHinh } from '../3d/nen/kha-nang';
import { ganCongTac, phat, type TenAm } from './am-thanh';
import {
  KX_CHUYEN_MS, KX_CUA_SO_PHONG, KX_THANG_DU, KX_THANG_TU, Z_SAN,
  type BanUI, type Canh, type CuaSoThang, type DongCa, type HaiNgonCanh, type HinhHoiTu, type KetMau, type SuHuongDan,
  type TrangThaiThiKinh,
} from './ban-ui/hop-dong';
import { taoCanh2D } from './ban-ui/canh-2d';
import { kenhNham, nhanDongDau, oNghiVan, taoManKet, taoTongKet } from './ban-ui/man-ket';
import { taoHuongDan } from './ban-ui/huong-dan';
import { taoThiKinh } from './ban-ui/thi-kinh';
import { taoTuPhu } from './ban-ui/tu-phu';
import { laMaTuPhu, sapSo, type DongPhu, type MaTuPhu } from './ban-ui/tu-phu-thuan.ts';
import { dongSoTuBan } from '../xuong/ho-so-ca.ts';
import { ganThuatNgu } from './ban-ui/thuat-ngu-so';
import { ganKeo, type DieuKhienKeo } from './ban-ui/thao-tac';
import { URL_SO_MAU, urlHoSoCa } from './lien-ket-url';
import { tenDayDu, tenHaiDong } from '../ten-da.ts';
import {
  CAP_BA_MAU, doSangPhanCucDu, doSangRad, heSoHuong, hexSangTuyenTinh, khoaGocTren, mauDaSacTheoMuc, nacGocTren, oLuongSac,
  taoKetQuaKhucXa, tuyenTinhSangHex, vachKhucXa, type DauVaoKhucXa,
} from '../3d/hieu-ung/cong-thuc';
import { LECH_LOP, lopNet, tamLop } from '../3d/da/lop-bao-the';
import type { DaSac3D, MauUv, QuangTinh as QuangTinh3D, ThamSoPhanCuc } from '../3d/hop-dong';

const W_DU = 20; // độ: trong cửa sổ này bao thể hiện rõ hoàn toàn
const W_MO = 10; // độ: dải mờ dần hai bên cửa sổ
const DO_MOI_PX = 0.5;
const KHOP_CHI = 0.004; // sợi chỉ cách vạch bóng không quá chừng này thì "Đọc vạch bóng" (bàn phím) tính là trùng
/**
 * Khúc xạ kế: nút "Xoay đá" thêm 45° (bài Kiểm định 2: đọc nhiều hướng cách nhau khoảng 45°); hướng đá liên tục (#10):
 * kéo thanh "Hướng đá", phím bước 5°, nút tween MS_XOAY_KX (quy ước trình bày).
 */
const BUOC_XOAY_KX = 45;
const BUOC_PHIM_KX = 5;
const MS_XOAY_KX = 300;
/** Quả cầu hội tụ ở cảnh 2D (cảnh không có hoạt cảnh riêng): hạ/cất trong chừng này ms (như MS_CAU của A6). */
const MS_CAU_2D = 250;
/**
 * Lưỡng chiết dị thường (#17, decision.md 2026-12-06): độ sáng hiển thị min(1, HE_SANG_ADR·I), khớp doSangAdr của
 * src/3d/da/phan-cuc-da.ts (file đó import three nên chép hằng). Quy ước trình bày; phép thử tấm trên tính trên I gốc.
 */
const HE_SANG_ADR = 3.5;
/** Kiểu cắt đo điểm trên khúc xạ kế (mặt cong: một vạch nhoè, không đọc lưỡng chiết). */
const CHUA_DU_HUONG = 'Vạch còn dịch theo hướng đá. Xoay đá rồi đọc lại.';
const KIEU_DO_DIEM = new Set(['cabochon', 'mat-meo', 'opal', 'anh-trang', 'sao', 'cabochon-van', 'ngoc-trai']);
const NET_DU = 4; // núm lấy nét lệch không quá chừng này: ảnh rõ hẳn
const NET_MO = 10; // dải mờ dần
const SO_MAU_CA = 5; // một ca trực = năm mẫu, rồi trang tổng kết
const HUY = 'Đã huỷ, trả về như trước.';
const NGUON_GOC_HOP_LE: NguonGoc[] = ['tu-nhien', 'tong-hop', 'xu-ly'];
const BAI_NGUON_GOC = '/chu-de/kiem-dinh-7-tong-hop-va-xu-ly/';
const NHAC_NG = 'Soi kính lúp lại tìm dấu vết tổng hợp hay xử lý, rồi kết luận.';
const XOAY: MaDungCu[] = ['kinh-lup', 'phan-cuc', 'luong-sac'];
/** Dụng cụ nhìn qua thị kính (2.7, thị kính lớn ở màn hẹp). */
const QUANG: MaDungCu[] = ['khuc-xa-ke', 'phan-cuc', 'luong-sac'];
/** Quán tính khi xoay đá trên sân khấu (kế hoạch 3D 3.1): tắt ≤ 1 s (0,9 mỗi khung 60 Hz ≈ τ 0,16 s). */
const TAU_XOAY = 0.16;
/**
 * Kính phân cực (3.5), quy ước trình bày (quyết định 8, không ghi sổ). Đá dị hướng dày dưới ánh trắng: sin²(δ/2) trung
 * bình ½ nên δ = π/2; vì vậy xoay tấm trên 90° ở chỗ sáng nhất, đá dị hướng "gần như không đổi" (bài Kiểm định 3).
 * Lưỡng chiết dị thường (bài ghi, trường phanCucDiThuong): δ nhỏ, đá chỉ sáng mờ giữa hai kính bắt chéo, song song thì
 * sáng hẳn lên. "yếu" nhỏ hơn nữa.
 */
const DELTA_DI_HUONG = Math.PI / 2;
const DELTA_ADR = { thuong: 0.64, yeu: 0.4 } as const;
/** Phép thử xoay tấm trên 90°: tỉ số sáng song song / bắt chéo (kế hoạch 3.5: ADR ≥ 3, dị hướng ≤ 1,5). */
const TI_SANG_HAN = 3;
const TI_KHONG_DOI = 1.5;
/** Ở chỗ sáng nhất: độ sáng lúc bắt chéo ≥ chừng này lần cực đại theo hướng đá. */
const GAN_SANG_NHAT = 0.8;
/**
 * Kính phân cực (#3, decision.md 2026-12-06): một điều kiện ghi sổ cho mọi đá, xoay đủ một vòng (bài Kiểm định 3).
 * Chữ tiến độ, tiếng tick ở mỗi bội 90° của đĩa và vạch loé giống nhau ở mọi đá; chỉ độ sáng viên đá khác.
 */
const VONG_PC = 360;
/** Kính lưỡng sắc (#13): góc mở đầu cách điểm hai ô bằng màu (45° + k·90° so với trục) ít nhất chừng này độ. */
const LS_CACH_BANG = 10;
/** Hai ngón trên kính lúp: px kéo dọc → nấc núm lấy nét. */
const NET_MOI_PX = 0.25;
const TEN_LOP = ['Nông', 'Giữa', 'Sâu'] as const;
const TRANH_GAN_DAY = 10; // không lặp đáp án trong 10 mẫu gần nhất của Sổ mẫu (nếu còn đá khác)

/** Độ nét của ảnh kính lúp (0–1) theo khoảng lệch giữa núm và độ nét đúng của mẫu. */
export function doNet(net: number, netDung: number) {
  return Math.min(1, Math.max(0, 1 - Math.max(0, Math.abs(net - netDung) - NET_DU) / NET_MO));
}

/** Độ rõ của bao thể theo góc xoay (cửa sổ lặp lại mỗi 180°). */
export function doRo(yaw: number, cuaSo: number) {
  const a = ((yaw % 180) + 180) % 180;
  const d0 = Math.abs(a - cuaSo);
  const d = Math.min(d0, 180 - d0);
  return Math.min(1, Math.max(0, 1 - Math.max(0, d - W_DU) / W_MO));
}

/** Chuẩn hoá một góc lệch về (−180°, 180°]. */
export function chuanGoc(d: number) {
  const r = ((((d + 180) % 360) + 360) % 360) - 180;
  return r === -180 ? 180 : r;
}
const goc360 = (y: number) => ((y % 360) + 360) % 360;

const giam = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/**
 * Một hoạt cảnh rAF huỷ được (xoay đá, kính phân cực ở khúc xạ kế, quả cầu hội tụ ở 2D), easeOutCubic. Giảm chuyển
 * động: nhảy ngay tới cuối. Tab ẩn (không có khung hình): hẹn giờ dự phòng chốt ở cuối.
 */
function taoTween() {
  let raf = 0, hen = 0;
  const dung = () => { cancelAnimationFrame(raf); clearTimeout(hen); raf = 0; };
  return {
    dung,
    dang: () => raf !== 0,
    chay(ms: number, buoc: (e: number) => void, xong?: () => void) {
      dung();
      if (ms <= 0 || giam()) { buoc(1); xong?.(); return; }
      const t0 = performance.now();
      const het = () => { dung(); buoc(1); xong?.(); };
      const khung = () => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        if (k >= 1) { het(); return; }
        buoc(1 - (1 - k) ** 3);
        raf = requestAnimationFrame(khung);
      };
      raf = requestAnimationFrame(khung);
      hen = window.setTimeout(() => { if (raf) het(); }, ms + 150);
    },
  };
}
const thuong = (s: string) => s.toLocaleLowerCase('vi');
/** Âm thanh có thể chưa có tên mới (tick, cham do P3 thêm): không có thì im lặng, không ném lỗi. */
const phatAm = (ten: string, tre = 0) => {
  try { phat(ten as TenAm, tre); } catch { /* chưa có tiếng này */ }
};
/** Hạt giống của ca (Sổ mẫu dựng lại đúng ca); ca không có hạt giống thì băm slug. */
function hatCa(ca: CaBan): number {
  if (ca.hatGiong !== undefined) return ca.hatGiong >>> 0;
  let h = 0x811c9dc5;
  for (const c of ca.dapAn.slug) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
/** MauUv của cảnh (src/3d/hop-dong.ts) từ phatQuangUv của ban.ts. */
const mauUvCanh = (ca: CaBan, song: SongUV): MauUv | null => {
  const p = phatQuangUv(ca, song);
  return p && { mau: p.mau, baiCoMau: p.mauTuBai, cuong: p.cuong, lanQuang: p.lanQuang?.tau ?? 0 };
};

type AnhXoay = { yaw: number; daXoay: number; thayCuaSo: boolean; net: number };
/**
 * Ca đặc biệt: đo thử từ trang đá, làm lại từ Sổ mẫu, ca tập, luyện biết trước đáp án (v8 GD-1: luyện một đá hay `?da=`
 * khi không dựng được ca `phaiCo`). Không điểm, không tính ca trực.
 */
type CheDoCa = 'thuong' | 'thu' | 'lam-lai' | 'tap' | 'luyen';
const CHE_DO_CA: CheDoCa[] = ['thuong', 'thu', 'lam-lai', 'tap', 'luyen'];
/** Sổ mẫu (gặp, nhận ra, nguồn gốc) cùng luật với lịch sử ở ketThuc: ca thường và làm lại; ca tập, đo thử, luyện biết trước đáp án không tính. */
const ghiVaoSo = (cheDo: CheDoCa) => cheDo === 'thuong' || cheDo === 'lam-lai';

// ---------- Khởi động ----------
export async function khoiDongBan(goc: HTMLElement) {
  const dangTai = $('[data-dang-tai]', goc);
  dangTai.textContent = 'Đang tải dữ liệu…';
  // 3D-Đ5: không tải module 3D (và three) lúc mở trang; dung3D chỉ chạy sau choGanMan (cuối hàm).
  // Sổ Lịch sử (IndexedDB, kho-lon.ts) nạp song song với dữ liệu game: chọn ca, bậc ca trực đọc nó.
  const [dlTai] = await Promise.all([taiDuLieu(goc), napKho()]);
  if (!dlTai) {
    // Lỗi tải (mạng, trang vừa cập nhật): một nút thử lại, không bắt người chơi tìm nút tải lại của trình duyệt.
    const nut = tao('button', { type: 'button', class: 'pkd-nut' }, 'Thử lại');
    nut.addEventListener('click', () => location.reload());
    dangTai.append(' ', nut);
    return;
  }
  const dl: DuLieuGame = dlTai;
  const dc = dl.dungCu;
  // Thang khúc xạ kế: đầu dưới là trình bày, đầu trên = chất lỏng tiếp xúc đọc từ dữ liệu (bài Kiểm định 2).
  const THANG = { min: 1.4, max: dc.khucXaKe.gioiHan };
  const q = new URLSearchParams(location.search);
  const debugTapTrung = q.get('debug') === 'tap-trung';
  const khu = $('[data-khu-choi]', goc);
  const sanKhau = $('[data-san-khau]', goc);
  const khungCanh = $('[data-canh]', goc);
  const giaEl = $('[data-gia]', goc);
  const bangDc = $('[data-bang-dc]', goc);
  const theDc = $('[data-the-dc]', goc);
  const soGhi = $('[data-so-ghi]', goc);
  const nghiVanEl = $('[data-nghi-van]', goc);
  const bangSoEl = $('[data-bang-so]', goc);
  const dongDauEl = $('[data-dong-dau]', goc);
  const phanHoi = $('[data-phan-hoi]', goc);
  const thongBao = $('[data-thong-bao]', goc);
  const phieu = $('[data-phieu]', goc);
  const bangDiem = $('[data-bang-diem]', goc);
  const oKho = goc.querySelector<HTMLInputElement>('[data-kho]');
  const oLuyen = goc.querySelector<HTMLSelectElement>('[data-luyen]');
  const oHinh = [...goc.querySelectorAll<HTMLInputElement>('[data-hinh]')];
  ganCongTac(goc.querySelector<HTMLInputElement>('[data-am-thanh]'));
  for (const [k, v] of Object.entries(Z_SAN)) sanKhau.style.setProperty(`--z-${k.toLowerCase().replace('_', '-')}`, String(v));
  const thoCung = matchMedia('(pointer: coarse)');
  const mqGiam = matchMedia('(prefers-reduced-motion: reduce)');

  let henBao = 0;
  const bao = (chu: string) => {
    clearTimeout(henBao);
    thongBao.textContent = '';
    henBao = window.setTimeout(() => (thongBao.textContent = chu), 100);
  };

  // Thuật ngữ trong sổ (P9): dữ liệu nhúng lúc build ở ca-kiem-dinh.astro.
  const tuSo = new Map<string, { ten: string; dinhNghia: string; href: string }>();
  try {
    const nhung = goc.querySelector('[data-tu-so]')?.textContent;
    if (nhung) for (const t of JSON.parse(nhung) as { slug: string; ten: string; dinhNghia: string }[]) {
      tuSo.set(t.slug, { ten: t.ten, dinhNghia: t.dinhNghia, href: `/thuat-ngu/${t.slug}/` });
    }
  } catch { /* không có dữ liệu thuật ngữ: sổ vẫn đọc được */ }
  const ganTu = (el: HTMLElement) => {
    if (!tuSo.size) return;
    try { ganThuatNgu(el, tuSo); } catch { /* popover lỗi không chặn game */ }
  };
  /**
   * v4 GD-6: ô cột Phân cực chỉ ghi điều sẽ thấy ("sáng tối 4 lần", "tối suốt vòng", "luôn sáng"); hai chữ đẳng hướng,
   * dị hướng nằm trong popover thuật ngữ mở từ tiêu đề cột. Gọi trước ganTu: thuật ngữ đã bọc ở tiêu đề thì ô không bọc lại.
   */
  const ganTieuDePhanCuc = (el: HTMLElement) => {
    const th = el.querySelector<HTMLElement>('th[data-cot="phanCuc"]');
    if (!th || !tuSo.has('dang-huong') || th.querySelector('.tn-tu')) return;
    const tam = tao('span', {}, 'đẳng hướng');
    try { ganThuatNgu(tam, tuSo); } catch { return; }
    const nut = tam.querySelector<HTMLElement>('.tn-tu');
    if (!nut) return;
    nut.textContent = th.textContent || 'Phân cực';
    th.replaceChildren(nut);
  };

  type TT = {
    ca: CaBan;
    cheDo: CheDoCa;
    ghi: Map<MaPhepDo, string>;
    thuTu: MaPhepDo[];
    doanSai: string[];
    /** Nghi vấn người chơi tự loại (gạch tay). */
    loaiTay: Set<string>;
    /**
     * Dòng sổ của tủ dụng cụ phụ (2.7), mỗi dụng cụ một dòng. Không phải phép đo: không vào thuTu, bảng số, điểm, màn
     * kết; không lưu (luu.ts chưa có trường này), tải lại trang thì mất.
     */
    phu: Map<MaTuPhu, DongPhu>;
    /** Thẻ đang chọn, chờ đóng dấu. */
    chon: string | null;
    xong: boolean;
    dungCu: MaDungCu | null;
    yaw: number;
    daXoay: number;
    thayCuaSo: boolean;
    chi: number;
    den: 'natri' | 'trang';
    /**
     * Khúc xạ kế: hướng đá trên lăng kính (độ, liên tục 0–180, #10), góc xoay của đá gửi cảnh (cộng dồn, không nhảy khi
     * kxGoc quay vòng), góc kính phân cực ở thị kính (độ liên tục 0–90; null = không đặt).
     */
    kxGoc: number;
    kxYaw: number;
    kxPC: number | null;
    /** Thị kính khúc xạ kế đang ở cửa sổ phóng quanh sợi chỉ (#8); false = toàn thang (lúc mở). */
    kxPhong: boolean;
    /** Khúc xạ kế, đá lưỡng trục có nβ (#2): vạch thấp nhỏ nhất và vạch cao lớn nhất đã thấy qua các hướng đá. */
    kxThap: number;
    kxCao: number;
    /** Kính phân cực: góc tấm trên (độ, 90 = bắt chéo, 0 = song song; đã khoá nấc). */
    gocTren: number;
    /** Hướng đá (yaw) lúc còn bắt chéo, mốc của phép thử xoay tấm trên 90°; null = đá đã xoay khi tấm trên lệch. */
    pcCheo: number | null;
    /** Kết quả phép thử xoay tấm trên 90° (thêm vào dòng sổ phân cực). */
    pcThu: string | null;
    /** Kính phân cực: đã hạ quả cầu hội tụ (#20), tiến độ hạ 0–1 (hoạt cảnh của cảnh hay của UI ở 2D). */
    pcCau: boolean;
    cauTien: number;
    /** Kính lúp: trường sáng / tối. */
    truong: 'sang' | 'toi';
    /** Kính lưỡng sắc: hướng nhìn qua đá (0–2) và các trục màu đã thấy khi xoay đủ 90° ở một hướng. */
    lsHuong: number;
    lsTruc: Set<number>;
    /** Góc trục đa sắc của mẫu (độ), chốt lần đầu cầm kính lưỡng sắc (#13); null = chưa cầm. */
    lsPhi: number | null;
    /** Đã xoay đủ 90° ở một hướng có hệ số đa sắc > 0 (#11). Chưa thì dòng sổ ghi đúng điều thấy: hai ô cùng màu. */
    lsCo: boolean;
    /** Phát quang của lần bật đèn gần nhất (tắt đèn vẫn truyền để cảnh cho lân quang tắt dần). */
    pqUv: MauUv | null;
    songUv: SongUV | null;
    dangTha: boolean;
    soCa: number;
    /** v5 GD-9: bậc ca trực lúc mở mẫu (luu.ts bacCaTruc). Chỉ ca trực thường; ca khác là 1. */
    bac: 1 | 2;
    net: number;
    phong: number;
    buocNguonGoc: boolean;
    diemLoai: number;
    chonNguonGoc: KetLuanNguonGoc | null;
    /** Trạng thái lúc bắt đầu kéo hay bấm phím xoay (Esc, chuột phải trả về đây). */
    keoTruoc: AnhXoay | null;
    /** Trạng thái trước lần kéo / chuỗi lăn gần nhất, cho nút "Đặt lại" (cảm ứng không có Esc). */
    hoanTac: AnhXoay | null;
    netTruocLan: number | null;
  };
  /** Ca trực: năm mẫu, mỗi mẫu một dòng tổng kết. */
  let caTruc: DongCa[] = [];
  let s: TT | undefined;
  let henGhi = 0;
  let henUv = 0;
  /** Thị kính khúc xạ kế đang do cảnh 3D vẽ bằng GL (SVG chỉ giữ vành). */
  let glKx = false;
  /** Dụng cụ thị kính GL đang mở (khúc xạ kế hay lưỡng sắc). */
  let glMa: 'khuc-xa-ke' | 'luong-sac' | null = null;
  /** Hình giao thoa quả cầu hội tụ đang do GL vẽ (#20). */
  let glHt = false;
  /** Đang cầm kính phân cực (không bị từ chối): thị kính phân cực có thể chỉ có GL, không có SVG (#4). */
  let pcMo = false;
  /** Khúc xạ kế đang kéo sợi chỉ, kéo hướng đá hay đang tween xoay (#8, #10): thị kính lấy mẫu lại mỗi khung, không damp. */
  let keoKx = false;
  /** Nội suy cửa sổ thang giữa toàn thang và cửa sổ phóng (#8): cửa sổ lúc bắt đầu chuyển, mốc thời gian. */
  let csChuyen: { tu: CuaSoThang; t0: number } | null = null;
  let csRaf = 0;
  /** Tween nút "Xoay đá" / "Xoay kính" ở khúc xạ kế (#10) và đích của chúng (lần bấm giữa chừng cộng vào đích). */
  const twKxDa = taoTween(), twKxPc = taoTween();
  let kxYawDich = 0, kxPcDich = 0;
  /** Hạ / cất quả cầu hội tụ khi cảnh không có hoạt cảnh riêng (2D). */
  const twCau = taoTween();
  /** Thanh kéo hướng đá ở khúc xạ kế (#10). */
  let keoKxGoc: DieuKhienKeo | null = null;
  /** Núm lấy nét liên tục khi kéo hai ngón (datNet làm tròn từng nấc). */
  let netHaiNgon = 0;
  /** Sóng UV vừa bật, đang chờ ghi (đổi sóng, tắt hay cất đèn trước khi hết giờ chờ thì ghi luôn). */
  let uvCho: { st: TT; song: SongUV } | null = null;
  let vuaBamCanh = false;
  let lanDuoc = false;
  let dangKeo = false;
  /** Lần kéo sân khấu hiện tại đã đổi góc (không chỉ bấm): chờ onBuong của ganKeo, kể cả khi còn quán tính. */
  let daDoiKeo = false;
  /** Bộ kéo đang gắn (sân khấu khi cầm dụng cụ xoay, các thanh trượt trong bảng). */
  let keoSan: DieuKhienKeo | null = null;
  let keoBang: DieuKhienKeo[] = [];
  /** Thanh kéo sợi chỉ khúc xạ kế (gắn lại khi vạch đích đổi) và vị trí sợi chỉ trước lần kéo (Esc trả về đây). */
  let keoChi: DieuKhienKeo | null = null;
  let chiTruoc = 1.5;
  /** Kết quả vachKhucXa dùng lại, không cấp phát mỗi lần kéo. */
  const kqKx = taoKetQuaKhucXa();
  /** Kính lưỡng sắc: màu hai trục và hai ô (RGB tuyến tính), dùng lại. */
  const lsO = [0, 0, 0], lsE = [0, 0, 0], ls1 = [0, 0, 0], ls2 = [0, 0, 0];
  /**
   * Góc trục đa sắc của mẫu so với hướng 0 của nút xoay (độ): theo hạt giống ca, chốt lần đầu cầm kính lưỡng sắc
   * (chotPhiLs) để góc mở đầu không rơi vào điểm hai ô bằng màu (#13).
   */
  const phiLs = (ca: CaBan) => (s && s.ca === ca && s.lsPhi != null ? s.lsPhi : (hatCa(ca) >>> 5) % 180);
  /** #13: lần đầu cầm kính lưỡng sắc, θ − φ cách 45° + k·90° ít nhất LS_CACH_BANG; xa quá thì dời φ 25°. */
  function chotPhiLs(st: TT): boolean {
    if (st.lsPhi != null) return false;
    let phi = (hatCa(st.ca) >>> 5) % 180;
    const d = (((st.yaw - phi) % 90) + 90) % 90;
    if (Math.abs(d - 45) < LS_CACH_BANG) phi = (phi + 25) % 180;
    st.lsPhi = phi;
    return true;
  }
  const tt = () => s as TT;
  /** Quang tính cho cảnh 3D và vachKhucXa: kiem-dinh.ts ghi dấu 'duong' / 'am', hợp đồng 3D ghi '+' / '-'. */
  const quangTinh3D = (da: DaGame): QuangTinh3D | null => {
    const qt = quangTinhCua(da);
    return qt && { loai: qt.loai, dau: qt.dau === 'duong' ? '+' : qt.dau === 'am' ? '-' : null, suy: !qt.tuBai };
  };
  /** δ của lưỡng chiết dị thường, chỉ ở đá đẳng hướng mà bài ghi (phanCucDiThuong); null = không có. */
  const deltaAdr = (ca: CaBan): number | null =>
    ca.quanSat.dangHuong === 'dang-huong' && ca.dapAn.phanCucDiThuong ? DELTA_ADR[ca.dapAn.phanCucDiThuong.yeu ? 'yeu' : 'thuong'] : null;
  /** Hướng rung của vùng căng so với hướng 0 của mẫu (độ, theo hạt giống ca). */
  const phiAdr = (ca: CaBan) => (hatCa(ca) >>> 9) % 90;
  function phanCucCa(ca: CaBan): ThamSoPhanCuc {
    const dh = ca.quanSat.dangHuong;
    if (dh === 'di-huong') return { diHuong: true, delta: DELTA_DI_HUONG };
    if (dh !== 'dang-huong') return { diHuong: null };
    const d = deltaAdr(ca);
    return d == null ? { diHuong: false } : { diHuong: false, diThuong: true, delta: d };
  }
  /**
   * Độ sáng của đá giữa hai kính phân cực (một hàm cho thị kính SVG, cảnh 2D, cảnh 3D: doSangPhanCucDu). null = bài
   * không ghi: không vẽ sáng/tối, không ghi sổ. Nhánh theo dangHuong ở đây chỉ quyết định độ sáng viên đá (hiện tượng
   * thật); chữ, âm thanh, khung không theo nhánh nào (#3).
   */
  function sangPC(ca: CaBan, yawDo: number, gocTrenDo: number, hien = true): number | null {
    const dh = ca.quanSat.dangHuong;
    const b = doSangRad(gocTrenDo);
    if (dh === 'di-huong') return doSangPhanCucDu(doSangRad(yawDo), b, true, DELTA_DI_HUONG);
    // #21: thể tập hợp bán trong = vô số hạt dị hướng xếp mọi hướng: trung bình doSangPhanCucDu theo θ (cùng δ quy ước
    // của đá dị hướng) = cos²γ − ½·sin²(δ/2)·cos 2γ; bắt chéo vẫn sáng, xoay đá không đổi ("sáng suốt vòng").
    if (ca.dapAn.tapHop) {
      const sd = Math.sin(DELTA_DI_HUONG / 2);
      return Math.min(1, Math.max(0, Math.cos(b) ** 2 - 0.5 * sd * sd * Math.cos(2 * b)));
    }
    if (dh !== 'dang-huong') return doSangPhanCucDu(0, b, null);
    const d = deltaAdr(ca);
    if (d == null) return doSangPhanCucDu(0, b, false);
    const i = doSangPhanCucDu(doSangRad(yawDo + phiAdr(ca)), b, true, d) ?? 0;
    // #17: hiển thị nhân HE_SANG_ADR (khớp chế độ 3 của phan-cuc-da.ts); hien = false: cường độ gốc cho phép thử tấm trên.
    return hien ? Math.min(1, HE_SANG_ADR * Math.max(0, i)) : i;
  }
  /** Cặp trục kính lưỡng sắc đang thấy: đá ba màu đổi cặp theo hướng nhìn (CAP_BA_MAU), đá hai màu luôn [0, 1]. */
  const capLs = (soMau: number, huong: number): readonly [number, number] => (soMau >= 3 ? CAP_BA_MAU[huong % 3]! : [0, 1]);
  /**
   * Màu trục kính lưỡng sắc của ca (#7): màu bài kéo/đẩy trong Lab cho tới ΔE đích theo mức chữ bài (mauDaSacTheoMuc,
   * quy ước trình bày ở decision.md). Tính một lần mỗi ca; đi với tuongPhan = 1. Bài không ghi màu: màu dự phòng giữ nguyên.
   */
  const mauLsCache = new WeakMap<CaBan, string[]>();
  function mauLs(ca: CaBan): string[] {
    let m = mauLsCache.get(ca);
    if (!m) {
      const o = oLuongSacCa(ca);
      m = o.tuBai ? mauDaSacTheoMuc(o.mau, o.cuong) : [...o.mau];
      if (m.length < o.mau.length) m = [...o.mau];
      mauLsCache.set(ca, m);
    }
    return m;
  }
  /**
   * Hệ số chênh hai ô theo hướng nhìn (#11, heSoHuong): chỉ đá đơn trục mà bài ghi quang tính; một trong ba hướng là dọc
   * trục c (hai ô bằng nhau). Đá lưỡng trục giữ như cũ (luong-sac.md Đ2; đá ba màu đã đổi cặp trục theo hướng), đá khác 1.
   */
  function heSoLs(ca: CaBan, huong: number): number {
    const qt = quangTinh3D(ca.dapAn);
    return qt?.loai === 'don-truc' ? heSoHuong(qt, huong, hatCa(ca)) : 1;
  }
  /** Đa sắc cho cảnh 3D: hai màu đầu là cặp trục đang nhìn (đá ba màu xếp lại theo hướng). null = không đa sắc. */
  function daSacCa(ca: CaBan, huong: number): DaSac3D | null {
    if (ca.quanSat.daSac !== 'co') return null;
    const mau = mauLs(ca);
    const tuongPhan = heSoLs(ca, huong);
    const phi = doSangRad(phiLs(ca));
    if (mau.length >= 3) {
      const [i, j] = capLs(3, huong);
      const k = 3 - i - j;
      return { mau: [mau[i]!, mau[j]!, mau[k]!], tuongPhan, phi };
    }
    return { mau: [mau[0]!, mau[1]!], tuongPhan, phi };
  }
  const doDiem = (ca: CaBan) => KIEU_DO_DIEM.has(ca.dapAn.kieu);
  /**
   * Hình giao thoa qua quả cầu hội tụ (#20), theo quang tính (bài ghi hoặc suy từ hệ tinh thể, quangTinhCua): đơn trục
   * chữ thập + vòng, lưỡng trục hai nhánh, họ thạch anh mắt bò. Không có hình (trường tối): đá không dị hướng, thể tập
   * hợp, đá đục. Không nhãn, không ghi sổ.
   */
  function hinhHoiTu(ca: CaBan): HinhHoiTu | null {
    if (ca.dapAn.tapHop || ca.quanSat.dangHuong !== 'di-huong') return null;
    if (ca.dapAn.nhom === 'thach-anh') return 'mat-bo';
    const qt = quangTinhCua(ca.dapAn);
    return qt?.loai === 'don-truc' ? 'chu-thap' : qt?.loai === 'luong-truc' ? 'hyperbol' : null;
  }
  /** Cửa sổ thang đích (#8): toàn thang khi mới mở; cửa sổ KX_CUA_SO_PHONG quanh sợi chỉ khi đã kéo sợi chỉ. */
  function cuaSoDich(st: TT): CuaSoThang {
    const tu = KX_THANG_TU, den = dc.khucXaKe.gioiHan + KX_THANG_DU;
    if (!st.kxPhong) return [tu, den];
    const h = KX_CUA_SO_PHONG / 2;
    const c = Math.min(den - h, Math.max(tu + h, st.chi));
    return [c - h, c + h];
  }
  /** Cửa sổ thang đang hiện: đích, hoặc đang nội suy KX_CHUYEN_MS từ cửa sổ cũ tới đích (đích còn đi theo sợi chỉ). */
  function cuaSoKx(st: TT): CuaSoThang {
    const d = cuaSoDich(st);
    if (!csChuyen) return d;
    const k = Math.min(1, (performance.now() - csChuyen.t0) / KX_CHUYEN_MS);
    const e = 1 - (1 - k) ** 3;
    return [csChuyen.tu[0] + (d[0] - csChuyen.tu[0]) * e, csChuyen.tu[1] + (d[1] - csChuyen.tu[1]) * e];
  }
  /** Đổi tầng nhìn của thị kính khúc xạ kế (#8): nội suy cửa sổ trong KX_CHUYEN_MS; giảm chuyển động thì nhảy ngay. */
  function doiTangKx(st: TT, phong: boolean) {
    if (st.kxPhong === phong) return;
    const tu = cuaSoKx(st);
    st.kxPhong = phong;
    cancelAnimationFrame(csRaf);
    csChuyen = null;
    if (!giam()) {
      csChuyen = { tu, t0: performance.now() };
      const khung = () => {
        if (!csChuyen || s !== st) { csChuyen = null; return; }
        if (performance.now() - csChuyen.t0 >= KX_CHUYEN_MS) csChuyen = null;
        capNhatThiKinh();
        if (csChuyen) csRaf = requestAnimationFrame(khung);
      };
      csRaf = requestAnimationFrame(khung);
    }
    capNhatThiKinh();
  }
  /**
   * Dòng sổ: cauSoNgan (ban.ts) cộng phần của giao diện đợt hiệu ứng 3D. UV: chữ mức độ của bài (mucChu, không in số
   * quy ước), "bài không nêu màu" khi bài không nêu (3.8). Khúc xạ kế đo điểm (mặt cong): một số, không lưỡng chiết (3.4).
   */
  function cauSo(ca: CaBan, m: MaPhepDo): string {
    const c = cauSoNgan(ca.dapAn, m, ca.quanSat, dc);
    if (!c) return c;
    const qs = ca.quanSat;
    const st = s && s.ca === ca ? s : null;
    if (m === 'phanCuc') {
      // Lưỡng chiết dị thường (bài ghi): đá đẳng hướng mà giữa hai kính bắt chéo vẫn sáng tối mờ (3.5).
      const dong = deltaAdr(ca) != null ? 'Phân cực: sáng tối yếu' : c;
      return st?.pcThu ? `${dong}; ${st.pcThu}` : dong;
    }
    if (m === 'daSac' && qs.daSac === 'co') {
      // #11: chỉ mới xoay ở hướng dọc trục c (hai ô bằng nhau): ghi đúng điều thấy, không nhắc đổi hướng.
      if (st && !st.lsCo) return 'Lưỡng sắc: hai ô cùng màu';
      const o = oLuongSacCa(ca);
      const ba = o.mau.length >= 3 && !!st && st.lsTruc.size >= 3 ? ', đổi hướng thấy màu thứ ba' : '';
      return `${c}${ba}${o.tuBai ? '' : ', bài không ghi màu'}`;
    }
    if (m === 'chietSuat' && doDiem(ca) && qs.ri && !('otl' in qs.ri)) return `Khúc xạ kế, đo điểm: ${soViet(qs.ri.gt, 2)}`;
    const song: SongUV | null = m === 'phatQuangDai' ? 'dai' : m === 'phatQuangNgan' ? 'ngan' : null;
    if (!song || qs[m as 'phatQuangDai' | 'phatQuangNgan'] !== 'phat-quang') return c;
    const p = phatQuangUv(ca, song);
    if (!p) return c;
    const khongMau = !p.mauTuBai && /: phát quang$/u.test(c);
    return `${c}${p.mucChu ? (khongMau ? ` ${p.mucChu}` : `, ${p.mucChu}`) : ''}${khongMau ? ', bài không nêu màu' : ''}`;
  }
  /** Góc xoay đá gửi cảnh: trên khúc xạ kế là hướng đá trên lăng kính, các dụng cụ xoay khác dùng yaw. */
  const yawCanh = (st: TT) => (st.dungCu === 'khuc-xa-ke' ? st.kxYaw : st.yaw);

  // ---------- Cảnh: 2D ngay, 3D thay sau (review A-3) ----------
  /**
   * Mẫu gửi cảnh, kèm trường quang học (ThongSoQuang, đợt hiệu ứng 3D): thiếu = bài không ghi, hiệu ứng tắt.
   * `huong`: hướng nhìn của kính lưỡng sắc (đá ba màu đổi cặp trục).
   */
  const mauVat = (ca: CaBan, buocHai = false, huong = 0): MauVat => ({
    mau: ca.dapAn.mau, kieu: ca.dapAn.kieu, hinhThuc: ca.hinhThuc,
    dangTho: dangThoCua({ slug: ca.dapAn.slug, nhom: ca.dapAn.nhom, heTinhThe: ca.dapAn.thongSo.heTinhThe }),
    baoThe: kieuHienThi(ca, buocHai), catKhaiRo: ca.quanSat.catKhai === 'ro',
    ri: ca.dapAn.thongSo.chietSuat?.doan[0]?.min ?? null,
    tanSac: ca.dapAn.tanSac ?? null,
    quangTinh: quangTinh3D(ca.dapAn),
    luongChiet: ca.quanSat.luongChiet ?? null,
    nhanDoi: !!ca.dapAn.nhanDoi,
    daSac: daSacCa(ca, huong),
    phanCuc: phanCucCa(ca),
    // Đợt 0 (A1): kim ba hướng 0/60/120° của đám tơ, nβ của mẫu (null = bài không ghi), thể tập hợp "luôn sáng" (#21).
    kim3Huong: kim3HuongCa(ca),
    nBeta: nBetaCa(ca),
    tapHop: !!ca.dapAn.tapHop,
    // v4 3D-Đ8, Đ11: cabochon bán trong; ca đá thô bám đá mẹ (cờ của ca, không dò chữ lời khách).
    banTrong: !!ca.dapAn.banTrong,
    anhLabrador: !!ca.dapAn.anhLabrador,
    daMe: !!ca.daMe,
    // v5 3D-Đ14: nhãn mẫu vật ghi "Mã ca <số>"; ca tập, đo thử không có hạt giống thì nhãn chỉ ghi hình thức.
    maCa: ca.hatGiong ?? null,
  });
  const nhanCoc = () => dc.chatLong.danhSach.map((c) => soViet(c.tyTrong));
  const taoLop = () => {
    const lop = tao('div', { class: 'bt-canh bt-lop-canh' });
    khungCanh.append(lop);
    return lop;
  };
  let lopCanh = taoLop();
  let canh: Canh = taoCanh2D(lopCanh);
  sanKhau.dataset.kieu = '2d';
  let boChon: (() => void) | null = null;
  let cuChoDon: { cu: Canh; lop: HTMLElement } | null = null;

  /**
   * 3D-Đ7: cảnh 3D vừa mất context được giữ lại (ẩn, không huỷ) để canvas của nó còn nhận webglcontextrestored.
   * Trình duyệt trả context thì huỷ nó và dựng cảnh mới (dung3D: phát lại trạng thái, chờ chuanBi rồi mới bỏ 2D).
   */
  let giu3d: { cu: Canh; lop: HTMLElement } | null = null;
  const boGiu3d = () => {
    if (!giu3d) return;
    try { giu3d.cu.huy(); } catch { /* đã hỏng */ }
    giu3d.lop.remove();
    giu3d = null;
  };

  /** Đổi cảnh (2D ↔ 3D, mất context): dọn cảnh cũ, phát lại trạng thái đang chơi lên cảnh mới. `giuCu`: xem giu3d. */
  function doiCanh(moi: Canh, lop: HTMLElement, kieu: '2d' | '3d', choSan?: Promise<unknown>, giuCu = false) {
    const cu = canh;
    const lopCu = lopCanh;
    boChon?.();
    boChon = null;
    canh = moi;
    lopCanh = lop as HTMLDivElement;
    // Cảnh mới chưa vẽ được (3D đang biên dịch trước): giữ hình cũ bên dưới tới khi xong, tránh sân khấu trống.
    const hoanDoi = () => {
      if (canh !== moi) return;
      lop.style.removeProperty('visibility');
      sanKhau.dataset.kieu = kieu;
      if (kieu === '3d') sanKhau.dataset.bac = (moi as { bac?(): string }).bac?.() ?? '';
      else delete sanKhau.dataset.bac;
      if (giuCu && lopCu !== lop) {
        boGiu3d();
        lopCu.style.display = 'none';
        lopCu.setAttribute('aria-hidden', 'true');
        giu3d = { cu, lop: lopCu };
        return;
      }
      try { cu.huy(); } catch { /* cảnh cũ đã hỏng */ }
      if (lopCu !== lop) lopCu.remove();
    };
    if (choSan) {
      // Cảnh cũ thôi nhận lệnh nhưng vẫn hiện; mất context giữa chừng thì veLai2D dọn lớp này.
      lopCu.setAttribute('aria-hidden', 'true');
      // Lớp mới ẩn tới lúc hoán đổi: nền 2D của .bt-canh (sân khấu còn data-kieu=2d) không được phủ lên hình cũ.
      lop.style.visibility = 'hidden';
      cuChoDon = { cu, lop: lopCu };
      void choSan.then(hoanDoi, hoanDoi).finally(() => { if (cuChoDon?.lop === lopCu) cuChoDon = null; });
    } else {
      if (cuChoDon) { try { cuChoDon.cu.huy(); } catch { /* đã hỏng */ } cuChoDon.lop.remove(); cuChoDon = null; }
      hoanDoi();
    }
    // Bấm dụng cụ ngay trên bàn 3D (raycast của P5) cũng là chọn dụng cụ.
    const boChon1 = canh.on?.('chon', (ma) => {
      if (!s || s.xong && !s.buocNguonGoc) return;
      chonDungCu(ma === tt().dungCu ? null : ma);
    });
    const boHai = canh.on?.('hai-ngon', haiNgon);
    const boQua = canh.on?.('qua-kinh', quaKinh);
    boChon = () => { boChon1?.(); boHai?.(); boQua?.(); };
    phatLai();
  }

  /** Phát lại trạng thái lên cảnh vừa dựng. Không chạy lại hoạt cảnh từ chối. */
  function phatLai() {
    canh.dungCoc(nhanCoc(), dc.chatLong.danhSach.map((c) => c.chietSuat ?? null));
    baoVungTrong();
    if (!s) return;
    const st = s;
    const dangTha = st.dangTha;
    st.dangTha = false;
    canh.datMauVat(mauVat(st.ca, st.buocNguonGoc, st.lsHuong));
    canh.cheDo(st.dungCu);
    canh.datYaw(yawCanh(st));
    canh.datPhong(st.phong);
    canh.datDen?.(st.den);
    if (st.dungCu === 'kinh-lup') {
      canh.datTruong?.(st.truong);
      capNhatLup();
    } else canh.datMo(0);
    canh.datGocTren?.(st.gocTren);
    if (st.dungCu === 'phan-cuc') capNhatPhanCuc();
    if (st.songUv) canh.datUv(true, st.pqUv, st.songUv);
    const tc = st.dungCu ? tuChoiCua(st.ca.hinhThuc, st.dungCu) : null;
    if (st.dungCu === 'chat-long' && !tc) {
      const ds = bangDc.querySelector('.bt-coc');
      ds?.removeAttribute('aria-busy');
      ds?.querySelectorAll('button').forEach((b) => b.removeAttribute('aria-disabled'));
    }
    capNhatTheDc();
    capNhatNhanSan();
    glKx = false; // cảnh mới: thị kính GL (nếu có) chưa mở
    glMa = null;
    glHt = false;
    capNhatThiKinh();
    if (dangTha) bao('Cảnh 3D gián đoạn, đã chuyển sang 2D. Thả lại vào chất lỏng.');
  }

  const veLai2D = (giuCu = false) => {
    if (sanKhau.dataset.kieu === '2d' && !cuChoDon) return;
    const lop = taoLop();
    doiCanh(taoCanh2D(lop), lop, '2d', undefined, giuCu);
    if (!s?.dangTha) bao('Cảnh 3D gián đoạn, đã chuyển sang 2D.');
  };

  // 3D-Đ7: mỗi lần mất context ghi thời điểm; lần thứ ba trong 60 s thì ở hẳn 2D (không chờ trả context).
  const MS_DEM_MAT = 60_000;
  const lanMat: number[] = [];
  const matCtx3d = (cu: Canh) => {
    if (canh !== cu) return;
    const bay = performance.now();
    while (lanMat.length && bay - lanMat[0] > MS_DEM_MAT) lanMat.shift();
    lanMat.push(bay);
    const oHan = lanMat.length >= 3;
    veLai2D(!oHan);
    if (oHan) {
      chonHinhUi('2d'); // không ghi khoá ban3d-hinh: lần sau vào trang vẫn thử 3D
      bao('Cảnh 3D mất nhiều lần, dùng hình 2D.');
    }
  };
  const phucHoi3d = (cu: Canh) => {
    if (giu3d?.cu !== cu) return;
    boGiu3d();
    if (hinhMuon === '3d') void dung3D();
  };

  let dangDung3d = false;
  async function dung3D() {
    if (dangDung3d || sanKhau.dataset.kieu === '3d') return;
    boGiu3d();
    if (!coWebGL2()) {
      bao('Máy không vẽ được 3D, dùng hình 2D.');
      chonHinhUi('2d');
      return;
    }
    dangDung3d = true;
    dangTai.textContent = 'Đang dựng bàn 3D…';
    dangTai.hidden = false;
    try {
      const m = await import('../3d/ban');
      if (hinhMuon !== '3d') return;
      const lop = taoLop();
      try {
        let ban: Canh | null = null;
        const moi = m.taoCanhBan(lop, {
          khiMatContext: () => { if (ban) matCtx3d(ban); },
          khiPhucHoi: () => { if (ban) phucHoi3d(ban); },
        });
        ban = moi;
        // Phát lại trạng thái (datMauVat) rồi chờ biên dịch trước (P12) mới bỏ hình 2D và chữ "Đang dựng".
        const het = new Promise<void>((r) => window.setTimeout(r, 3000));
        const san = Promise.resolve().then(() => Promise.race([moi.chuanBi?.() ?? Promise.resolve(), het]));
        doiCanh(moi, lop, '3d', san);
        await san.catch(() => undefined);
      } catch (e) {
        lop.remove();
        throw e;
      }
    } catch {
      bao('Không dựng được bàn 3D, dùng hình 2D.');
      chonHinhUi('2d');
    } finally {
      dangDung3d = false;
      dangTai.hidden = true;
    }
  }
  /** Hình muốn dùng: ?canh=2d ép 2D; khoá ban3d-hinh; máy bậc Thấp có màn cảm ứng mặc định 2D. */
  const hinhMacDinh = (): '3d' | '2d' => {
    if (q.get('canh') === '2d') return '2d';
    let daChon = false;
    try { daChon = localStorage.getItem('ban3d-hinh') !== null; } catch { /* không đọc được */ }
    if (!daChon && thoCung.matches && chonBac() === 'thap') return '2d';
    return docHinh();
  };
  let hinhMuon = hinhMacDinh();
  function chonHinhUi(h: '3d' | '2d') {
    hinhMuon = h;
    for (const o of oHinh) o.checked = o.value === h;
  }
  chonHinhUi(hinhMuon);
  for (const o of oHinh) {
    o.addEventListener('change', () => {
      if (!o.checked) return;
      const h = o.value === '2d' ? '2d' : '3d';
      hinhMuon = h;
      ghiHinh(h);
      if (h === '3d') void dung3D();
      else if (sanKhau.dataset.kieu === '3d') {
        const lop = taoLop();
        doiCanh(taoCanh2D(lop), lop, '2d');
      }
    });
  }

  // ---------- Hàng đầu trang (PD-8): hai <details> thả xuống, chỉ mở một, Esc đóng và trả focus về summary ----------
  const moTren = [...goc.querySelectorAll<HTMLDetailsElement>('[data-hang-dau] > details')];
  for (const d of moTren) {
    d.addEventListener('toggle', () => {
      if (d.open) for (const k of moTren) if (k !== d) k.open = false;
    });
    d.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !d.open) return;
      d.open = false;
      d.querySelector('summary')?.focus();
      e.stopPropagation();
    });
  }
  // Bảng nổi che một phần bàn: chạm ra ngoài hàng thì đóng.
  document.addEventListener('pointerdown', (e) => {
    for (const d of moTren) if (d.open && !d.contains(e.target as Node)) d.open = false;
  });

  // ---------- Tuỳ chọn ----------
  const tienDo = () => docTienDo('kiemDinh');
  if (oKho) {
    oKho.checked = !!tienDo().kho;
    oKho.addEventListener('change', () => ghiTienDo('kiemDinh', { ...tienDo(), kho: oKho.checked }));
  }
  // Luyện một nhóm: mỏ Việt Nam (v5 GD-10), nhóm khoáng vật hoặc một loại đá. ?luyen=<giá trị ô> chọn sẵn.
  if (oLuyen) {
    const choi = dl.da.filter(coTheLamDapAn);
    const dsMo = moChoiDuoc(dl);
    if (dsMo.length) {
      oLuyen.append(tao('optgroup', { label: 'Mỏ Việt Nam' },
        ...dsMo.map((m) => tao('option', { value: `${TIEN_TO_LUYEN_MO}${m.slug}` }, m.ten))));
    }
    // v8 GD-2: chỉ nhóm luyện được (luyenNhomDuoc: mỗi ca >= 2 nghi vấn thuộc nhóm); nhóm chỉ có cặp khác màu bị bỏ.
    const nhom = nhomChoiDuoc(dl);
    if (nhom.length) {
      oLuyen.append(tao('optgroup', { label: 'Nhóm khoáng vật' },
        ...nhom.map((n) => tao('option', { value: `${TIEN_TO_LUYEN_NHOM}${n.slug}` }, tenDayDu(n)))));
    }
    // v8 GD-3: tên Việt trong ngoặc ("Ruby (Hồng ngọc)"), xếp theo tên chính như trước.
    const daEl = tao('optgroup', { label: 'Một loại đá' },
      ...[...choi].sort((a, b) => a.ten.localeCompare(b.ten, 'vi')).map((d) => tao('option', { value: `da:${d.slug}` }, tenDayDu(d))));
    oLuyen.append(daEl);
    const luyen = q.get('luyen');
    if (luyen && [...oLuyen.options].some((o) => o.value === luyen)) oLuyen.value = luyen;
  }
  /**
   * Lựa chọn của ô Luyện. v8 GD-1: "Một loại đá" trả `phaiCo` (đá luôn có trong nghi vấn, đáp án chưa biết trước);
   * GD-2: nhóm trả cả `nhom` để chonCaTruc ưu tiên nghi vấn cùng nhóm.
   */
  const locLuyen = (): { loc?: (d: DaGame) => boolean; mo?: MoGame; nhom?: string; phaiCo?: string } => {
    const v = oLuyen?.value ?? '';
    if (v.startsWith(TIEN_TO_LUYEN_NHOM)) {
      const nhom = v.slice(TIEN_TO_LUYEN_NHOM.length);
      return { loc: (d) => d.nhom === nhom, nhom };
    }
    if (v.startsWith('da:')) return { phaiCo: v.slice(3) };
    if (v.startsWith(TIEN_TO_LUYEN_MO)) {
      const mo = timMo(dl, v.slice(TIEN_TO_LUYEN_MO.length));
      if (mo) return { loc: locMo(mo.slug), mo };
    }
    return {};
  };
  oLuyen?.addEventListener('change', () => bao('Áp dụng từ mẫu sau.'));

  const tenDungCuCua = (ma: MaPhepDo) => GIA_DUNG_CU.find((g) => phepDoCua(g.ma, dc).includes(ma))?.ten ?? '';

  // ---------- Giao diện cho P9 (hướng dẫn, thị kính) ----------
  const nghe = new Map<string, Set<(...a: unknown[]) => void>>();
  const phatSu = (su: string, ...a: unknown[]) => nghe.get(su)?.forEach((cb) => { try { cb(...a); } catch { /* bỏ qua */ } });
  const ui: BanUI = {
    goc, sanKhau, thoCung: thoCung.matches, giam: mqGiam, bao,
    dungCuDangCam: () => s?.dungCu ?? null,
    hopBaoMau: () => canh.hopBaoMau?.() ?? null,
    on(su, cb) {
      if (!nghe.has(su)) nghe.set(su, new Set());
      nghe.get(su)!.add(cb);
      return () => nghe.get(su)?.delete(cb);
    },
  };
  const huongDan = taoHuongDan(ui);
  const buoc = (su: SuHuongDan, ...a: unknown[]) => {
    phatSu(su, ...a);
    try { huongDan.buoc(su); } catch { /* hướng dẫn lỗi không chặn game */ }
  };
  const thiKinh = taoThiKinh(ui, sanKhau);
  // Tủ dụng cụ phụ (2.7): ngăn kéo dưới giá, dụng cụ Xưởng với mẫu đã che tên. Chỉ ghi sổ, không điểm, không gạch.
  const tuPhu = taoTuPhu({ dl, ghi: ghiPhu, bao });
  giaEl.after(tuPhu.el);

  // ---------- Chọn ca ----------
  /** Tham số URL chỉ áp cho ca đầu tiên của trang (đo thử, làm lại, ca mới với đá, cầm sẵn dụng cụ). */
  let thamSoDau = true;
  function taoCaMoi(): { ca: CaBan | null; cheDo: CheDoCa } {
    const hinh = q.get('hinh');
    const nguon = q.get('nguon');
    const hinhThuc = hinh && (CAC_HINH as string[]).includes(hinh) ? (hinh as HinhThuc) : undefined;
    const nguonGoc = nguon && (NGUON_GOC_HOP_LE as string[]).includes(nguon) ? (nguon as NguonGoc) : undefined;
    const dau = thamSoDau;
    thamSoDau = false;
    // Làm lại một ca đã chơi: ?ca=<hatGiong>&da=<slug>, thêm &mo=, &nhom=, &pc= khi ca dựng theo luyện (duoiLamLai).
    const hg = Number(q.get('ca'));
    if (dau && q.get('ca') && Number.isFinite(hg) && q.get('da')) {
      const moQ = q.get('mo');
      const moLai = moQ ? timMo(dl, moQ) : null;
      const nhomLai = q.get('nhom');
      const pcLai = q.get('pc');
      const ca = taoCaBan(dl, undefined, {
        hatGiong: hg >>> 0, dapAn: q.get('da')!, ...(nguonGoc ? { nguonGoc } : {}), ...(moLai ? { mo: moLai } : {}),
        ...(nhomLai ? { nhom: nhomLai } : {}), ...(pcLai ? { phaiCo: pcLai } : {}),
      });
      if (ca) return { ca, cheDo: 'lam-lai' };
    }
    const lichSu = docLichSu();
    // Sau tổng kết caTruc còn giữ năm dòng tới khi batDauCa xoá: mẫu mới là mẫu 1 của ca trực mới.
    const truc = caTruc.length >= SO_MAU_CA ? [] : caTruc;
    const tranh = new Set(truc.map((d) => d.da.slug));
    const tranhMem = new Set(lichSu.slice(-TRANH_GAN_DAY).map((m) => m.slug));
    const thu = dau && q.get('thu') === '1' && !!q.get('dapan');
    // ?dapan= (thử, áp cho mọi mẫu): đáp án đã biết, không điểm.
    const dapAn = (thu || !q.get('thu')) && q.get('dapan') ? q.get('dapan')! : undefined;
    const luyen = locLuyen();
    // v8 GD-1: ?da= (Ca mới với đá này ở Sổ mẫu, chỉ mẫu đầu) và "Một loại đá" của ô Luyện: đá luôn có trong nghi vấn.
    const phaiCo = (dau && !dapAn && q.get('da')) || luyen.phaiCo || undefined;
    // Ca tập: lần đầu vào (chưa có cờ pkd-da-tap) hoặc ?tap=1 (v8 GD-6, link "Chơi lại ca tập"), không có tham số ca.
    // Mỗi lần mở đếm một lần: mauTap bắt đầu từ đá khác (DA_TAP[lan % n]).
    if (dau && !dapAn && !q.get('da') && !q.get('ca') && (q.get('tap') === '1' || !docCo('pkd-da-tap').length)) {
      const ca = mauTap(dl, Math.random, docLanTap());
      if (ca) {
        tangLanTap();
        return { ca, cheDo: 'tap' };
      }
    }
    // v4 GD-4: ca thử (nút "Thử kiểm định viên này" trong bài) là mẫu đầu ca trực: đá rời, doKho ≤ 2, để khúc xạ kế
    // không bị từ chối. ?hinh= vẫn thắng (chonCaTruc chỉ ép đá rời khi không có hinhThuc).
    // v5 GD-9: bậc 2 (3 ca trực liền đúng ≥ 4/5) thì mẫu 1–2 cũng cần ≥ 2 phép đo; mẫu 3–5 chonCaTruc tự đặt ≥ 2.
    // Ca thử từ bài giữ mức mẫu 1.
    const doKhoMin = !thu && bacCaTruc(lichSu) === 2 ? 2 : undefined;
    const chon = (o: { dapAn?: string; loc?: (d: DaGame) => boolean; mo?: MoGame; nhom?: string; phaiCo?: string }) => chonCaTruc(dl, Math.random, {
      viTri: thu ? 1 : truc.length + 1, kho: oKho?.checked, hinhThuc, nguonGoc, tranh, tranhMem, doKhoMin,
      trongSo: (slug) => trongSoChon(slug, lichSu), laiLichTruoc: s?.ca.laiLich, ...o,
    });
    if (dapAn) {
      const ca = chon({ dapAn });
      if (ca) return { ca, cheDo: thu ? 'thu' : 'luyen' };
      bao('Không dựng được ca với đá này. Đã mở ca thường.');
    }
    if (phaiCo) {
      // Đáp án là đá này hoặc một đá dễ nhầm của nó (khoảng 50/50): có điểm. Đá không có cặp thì đáp án đã biết:
      // chế độ luyện, không điểm, không vào ca trực (như làm lại).
      const ca = luyenMotDaDuoc(dl, phaiCo) ? chon({ phaiCo }) : null;
      if (ca) return { ca, cheDo: 'thuong' };
      const biet = chon({ dapAn: phaiCo });
      if (biet) return { ca: biet, cheDo: 'luyen' };
    }
    const ca = (luyen.loc && chon(luyen)) || chon({});
    return { ca, cheDo: 'thuong' };
  }

  function batDauCa(ca: CaBan, cheDo: CheDoCa, khoiPhuc?: CaDangLuu) {
    clearTimeout(henGhi);
    clearTimeout(henUv);
    uvCho = null;
    dangKeo = false;
    sanKhau.dataset.keo = '';
    if (cheDo === 'thuong' && caTruc.length >= SO_MAU_CA) caTruc = [];
    s = {
      ca, cheDo, ghi: new Map(), thuTu: [], doanSai: [], loaiTay: new Set(), phu: new Map(), chon: null, xong: false, dungCu: null,
      yaw: 0, daXoay: 0, thayCuaSo: false, chi: 1.5, den: 'natri', kxGoc: 0, kxYaw: 0, kxPC: null, kxPhong: false,
      kxThap: Infinity, kxCao: -Infinity, pqUv: null, songUv: null, dangTha: false,
      gocTren: 90, pcCheo: null, pcThu: null, pcCau: false, cauTien: 0, truong: 'toi', lsHuong: 0, lsTruc: new Set(), lsPhi: null, lsCo: false,
      soCa: cheDo === 'thuong' ? caTruc.length + 1 : 0, bac: cheDo === 'thuong' ? bacCaTruc() : 1,
      net: 0, phong: 1, buocNguonGoc: false, diemLoai: 0,
      chonNguonGoc: null, keoTruoc: null, hoanTac: null, netTruocLan: null,
    };
    if (khoiPhuc) {
      const st = s;
      // #11: dòng lưỡng sắc đã lưu là "cùng màu" (mới xoay ở hướng dọc trục) thì giữ nguyên, không dựng lại thành "khác màu".
      st.lsCo = !khoiPhuc.ghi.some(([m, c]) => m === 'daSac' && c === 'Lưỡng sắc: hai ô cùng màu');
      for (const [m, c] of khoiPhuc.ghi) {
        // Câu sổ dựng lại từ quan sát (không tin chuỗi đã lưu).
        const cau = cauSo(ca, m as MaPhepDo) || c;
        st.ghi.set(m as MaPhepDo, cau);
      }
      st.thuTu = khoiPhuc.thuTu.filter((m) => st.ghi.has(m as MaPhepDo)) as MaPhepDo[];
      st.doanSai = khoiPhuc.doanSai.filter((x) => ca.nghiVan.some((d) => d.slug === x));
      st.loaiTay = new Set(khoiPhuc.loaiTay.filter((x) => ca.nghiVan.some((d) => d.slug === x)));
      st.buocNguonGoc = khoiPhuc.buocNguonGoc;
      for (const [m, d] of khoiPhuc.phu ?? []) if (laMaTuPhu(m)) st.phu.set(m, { chu: d.chu, sau: Math.min(d.sau, st.thuTu.length) });
      st.diemLoai = st.buocNguonGoc ? diemLoai(st.doanSai.length, ca.kho) : 0;
      // soCa giữ bất biến caTruc.length + 1 (đặt ở trên): caTruc đã lọc bỏ dòng có đá đổi slug, số lưu có thể lệch.
    }
    canh.datMauVat(mauVat(ca, s.buocNguonGoc));
    canh.datPhong(1);
    canh.datMo(0);
    dangTai.hidden = !dangDung3d;
    khu.hidden = false;
    phanHoi.hidden = true;
    phanHoi.replaceChildren();
    vePhieu();
    veGia();
    chonDungCu(null);
    tuPhu.datMau(cheDo === 'tap' ? null : ca.dapAn); // ca tập: chỉ sáu dụng cụ chính
    for (const m of s.phu.keys()) tuPhu.danhDauGhi(m, true);
    veSo();
    veNghiVan();
    veBangDiem(bangDiem, tienDo());
    if (s.buocNguonGoc) veBuocHai(false);
    // Mở lại mẫu đang đo (khoiPhuc) không tính gặp thêm lần nữa.
    if (ghiVaoSo(cheDo) && !khoiPhuc) ghiSoMau(ca.dapAn.slug, 'gap');
    luuNgay();
    phatSu('ca-moi', ca);
    if (cheDo === 'tap') {
      try { huongDan.batDau(); } catch { /* bỏ qua */ }
    }
  }

  function caMoi() {
    const { ca, cheDo } = taoCaMoi();
    if (!ca) {
      const loi = 'Không tạo được ca mới. Tải lại trang.';
      dangTai.textContent = loi;
      dangTai.hidden = false;
      bao(loi);
      return;
    }
    batDauCa(ca, cheDo);
  }

  // ---------- Lưu ca đang chơi (rời trang sang bài rồi quay lại, review B-2) ----------
  type DongLuu = Omit<DongCa, 'da' | 'khach'> & { da: string; khach: string };
  function luuNgay() {
    const st = s;
    // L11: ca đo thử và ca tập không lưu (mở ca thường sau đó không bị khôi phục thành ca không điểm).
    if (!st || st.cheDo === 'thu' || st.cheDo === 'tap') return;
    const x = caThanhLuu(st.ca);
    if (!x) return;
    luuCa({
      phienBan: 1, luc: Date.now(), ca: { ...(x as object), che: st.cheDo, xong: st.xong ? 1 : 0 },
      ghi: [...st.ghi.entries()], thuTu: [...st.thuTu], doanSai: [...st.doanSai], loaiTay: [...st.loaiTay],
      buocNguonGoc: st.buocNguonGoc && !st.xong, chonNguonGoc: st.chonNguonGoc, soCa: st.soCa,
      caTruc: caTruc.map((d): DongLuu => ({ ...d, da: d.da.slug, khach: d.khach.slug })),
      phu: [...st.phu.entries()],
    });
  }
  window.addEventListener('pagehide', luuNgay);
  function khoiPhucCa(): boolean {
    // Link có tham số ca (đo thử, làm lại, ca mới với đá) thắng ca đang lưu.
    if (['dapan', 'da', 'ca'].some((k) => q.has(k))) {
      xoaCa();
      return false;
    }
    // v8 GD-6: ?tap=1 mở ca tập; ca đang lưu giữ nguyên (ca tập không lưu), lần sau vào trang vẫn mở lại được.
    if (q.get('tap') === '1') return false;
    const c = docCa();
    if (!c) return false;
    const daCua = (slug: unknown) => dl.da.find((d) => d.slug === slug);
    caTruc = (c.caTruc as DongLuu[]).flatMap((d) => {
      const da = daCua(d?.da), khach = daCua(d?.khach);
      return da && khach ? [{ ...d, da, khach } as DongCa] : [];
    }).slice(0, SO_MAU_CA);
    const ca = caTuLuu(dl, c.ca);
    const meta = (c.ca ?? {}) as { che?: CheDoCa; xong?: number };
    // L11: bản lưu cũ của ca đo thử / ca tập (trước khi luuNgay bỏ qua hai chế độ này) không mở lại.
    if (meta.che === 'thu' || meta.che === 'tap') {
      xoaCa();
      return false;
    }
    if (!ca) return false;
    const cheDo: CheDoCa = meta.che && CHE_DO_CA.includes(meta.che) ? meta.che : 'thuong';
    thamSoDau = false;
    if (meta.xong) {
      // Mẫu đã kết luận trước khi rời trang: mở mẫu tiếp (ca trực đã đủ năm mẫu thì caMoi bắt đầu ca trực mới).
      caMoi();
      return true;
    }
    batDauCa(ca, cheDo, c);
    bao('Đã mở lại mẫu đang đo.');
    return true;
  }

  // ---------- Phiếu ----------
  function vePhieu() {
    const st = tt();
    const ca = st.ca;
    const tieuDe = st.cheDo === 'tap' ? 'Mẫu tập' : st.cheDo === 'thu' ? 'Đo thử' : st.cheDo === 'lam-lai' ? 'Làm lại ca'
      : st.cheDo === 'luyen' ? `Luyện ${ca.dapAn.ten}` : `Mẫu ${st.soCa}/${SO_MAU_CA}`;
    phieu.replaceChildren(
      tao('h2', { id: 'bt-tieu-de-ca', tabindex: '-1', 'data-tieu-de-ca': '' }, tieuDe),
      tao('dl', { class: 'bt-phieu-dl' },
        tao('div', {}, tao('dt', {}, 'Hình thức'), tao('dd', {}, tenHinhThucCa(ca))),
        tao('div', {}, tao('dt', {}, 'Khách khai'), tao('dd', {}, `“Đây là ${tenDayDu(ca.khachNoi)}.”`)),
      ),
      tao('p', { class: 'bt-lai-lich' }, ca.laiLich),
      tao('p', { class: 'bt-dau', 'data-dau': '', hidden: '' }),
      ca.kho ? tao('p', { class: 'bt-the-kho' }, 'Ca khó: nghi vấn dễ nhầm hơn') : '',
      st.cheDo === 'thuong' && st.bac === 2 ? tao('p', { class: 'bt-the-kho' }, 'Bậc 2') : '',
      st.cheDo !== 'thuong' ? tao('p', { class: 'bt-the-kho' }, 'Không tính điểm') : '',
    );
  }

  // ---------- Giá dụng cụ ----------
  function veGia() {
    const st = tt();
    giaEl.replaceChildren(...GIA_DUNG_CU.map((g) => {
      const tc = tuChoiCua(st.ca.hinhThuc, g.ma);
      const idLyDo = `bt-ly-do-${g.ma}`;
      const nut = tao('button', {
        type: 'button', class: 'bt-dc', 'data-ma': g.ma, 'aria-pressed': 'false',
        ...(tc ? { 'data-tu-choi': '', 'aria-describedby': idLyDo } : {}),
      }, tao('span', {}, g.ten), tc ? tao('span', { class: 'visually-hidden' }, ' (không dùng được)') : '',
      tao('span', { class: 'bt-dc-ghi', hidden: '' }, 'đã ghi'));
      nut.addEventListener('click', () => {
        chonDungCu(tt().dungCu === g.ma ? null : g.ma);
        if (tt().dungCu) keoVaoTam();
      });
      return tao('li', {}, nut, tc ? tao('span', { class: 'visually-hidden', id: idLyDo }, tc.chu) : '');
    }));
    capNhatGia();
  }

  /** Cập nhật giá tại chỗ (không vẽ lại nút, để không mất focus). */
  function capNhatGia() {
    const st = tt();
    giaEl.querySelectorAll<HTMLButtonElement>('button[data-ma]').forEach((b) => {
      const ma = b.dataset.ma as MaDungCu;
      const tc = tuChoiCua(st.ca.hinhThuc, ma);
      b.setAttribute('aria-pressed', String(st.dungCu === ma && !tc));
      b.dataset.dangCam = st.dungCu === ma ? 'co' : '';
      const daGhi = b.querySelector<HTMLElement>('.bt-dc-ghi');
      if (daGhi) daGhi.hidden = !phepDoCua(ma, dc).some((p) => st.ghi.has(p));
    });
  }

  /** Nhãn góc trên sân khấu: chỉ ở góc toàn bàn (chế độ tập trung). Cầm dụng cụ thì chữ thao tác về bảng điều khiển. */
  function capNhatTheDc() {
    const st = tt();
    theDc.textContent = 'Chọn một dụng cụ trên giá.';
    theDc.hidden = !!st.dungCu;
    baoVungTrong();
  }

  /** Nhãn sân khấu cho trình đọc màn hình: mô tả của cảnh (P5) hoặc tự soạn. */
  function capNhatNhanSan() {
    const st = s;
    if (!st) return;
    const moTa = canh.moTa?.() || `Mẫu vật, ${thuong(tenHinhThucCa(st.ca))}`;
    const g = st.dungCu ? GIA_DUNG_CU.find((x) => x.ma === st.dungCu)?.ten : null;
    const xoay = st.dungCu && XOAY.includes(st.dungCu) ? ', dùng mũi tên để xoay' : '';
    khungCanh.setAttribute('aria-label', `${moTa}${g ? `, đang dùng ${thuong(g)}` : ''}${xoay}`);
  }

  /**
   * Review UI/UX 17: vừa cầm dụng cụ thì cuộn vừa đủ để sân khấu, lời hướng dẫn và bảng núm cùng nằm trong màn hình
   * (không cuộn quá mép trên sân khấu). Đã thấy hết thì đứng yên.
   */
  function keoVaoTam() {
    if (bangDc.hidden) return;
    const tren = sanKhau.getBoundingClientRect().top;
    const hd = goc.querySelector<HTMLElement>('.bt-ban > .hd-bong:not([hidden])');
    const duoi = Math.max(bangDc.getBoundingClientRect().bottom, hd?.getBoundingClientRect().bottom ?? 0);
    const cao = window.innerHeight;
    if (duoi <= cao - 8) return;
    const dy = Math.min(duoi - cao + 12, tren - 8);
    if (dy > 0) window.scrollBy({ top: dy, behavior: giam() ? 'auto' : 'smooth' });
  }
  function chonDungCu(ma: MaDungCu | null) {
    const st = tt();
    if (st.dangTha) { baoDangTha(); return; }
    xaUv(); // sóng vừa bật mà chưa tới giờ ghi: ghi luôn trước khi cất đèn
    const truoc = st.dungCu;
    st.dungCu = ma;
    st.daXoay = 0;
    // Bậc có thể tự hạ khi máy chậm: vignette CSS của bậc Thấp theo bậc hiện tại.
    const bacNay = sanKhau.dataset.kieu === '3d' ? (canh as { bac?(): string }).bac?.() : undefined;
    if (bacNay) sanKhau.dataset.bac = bacNay;
    st.thayCuaSo = false;
    st.kxThap = Infinity;
    st.kxCao = -Infinity;
    // #8, #10: mở lại khúc xạ kế thì thấy toàn thang; tween xoay đang chạy dừng ở chỗ đang hiện.
    twKxDa.dung();
    twKxPc.dung();
    keoKx = false;
    st.kxPhong = false;
    cancelAnimationFrame(csRaf);
    csChuyen = null;
    // #20: rời kính phân cực thì cất quả cầu (cảnh 3D tự cất khi ra khỏi chế độ).
    twCau.dung();
    st.pcCau = false;
    st.cauTien = 0;
    // #18: rời kính lúp thì bỏ thị sai.
    if (truoc === 'kinh-lup' && ma !== 'kinh-lup') canh.datThiSai?.(0, 0);
    // #13: lần đầu cầm kính lưỡng sắc chốt góc trục (góc mở đầu không ở điểm hai ô bằng màu); cảnh nhận φ mới.
    if (ma === 'luong-sac' && chotPhiLs(st)) canh.capNhatDaSac?.(daSacCa(st.ca, st.lsHuong));
    st.songUv = null;
    // Kính phân cực luôn bắt đầu bắt chéo (quyết định 3); xoay tấm trên là thao tác thêm.
    st.gocTren = 90;
    st.pcCheo = st.yaw;
    st.keoTruoc = null;
    st.netTruocLan = null;
    st.hoanTac = null;
    dangKeo = false;
    clearTimeout(henGhi);
    sanKhau.dataset.dungCu = ma ?? '';
    // 2.7: dụng cụ quang đang mở (không bị từ chối): màn hẹp cho sân khấu và thị kính chiếm cả vùng bàn (CSS).
    sanKhau.dataset.quang = ma && QUANG.includes(ma) && !tuChoiCua(st.ca.hinhThuc, ma) ? 'co' : '';
    choQuaKinh(ma && !tuChoiCua(st.ca.hinhThuc, ma) ? ma : null);
    sanKhau.dataset.batSang = '';
    sanKhau.dataset.keo = '';
    delete sanKhau.dataset.uv;
    delete sanKhau.dataset.song;
    const tc = ma ? tuChoiCua(st.ca.hinhThuc, ma) : null;
    if (ma && tc) {
      // F6: dụng cụ vẫn vào giữa bàn, mẫu thử áp rồi lùi; không ghi gì.
      void canh.tuChoi(ma, tc.ma);
      phatAm('tuChoi');
    } else {
      canh.cheDo(ma);
      if (ma) phatAm('dungCu');
    }
    canh.datYaw(yawCanh(st));
    canh.hienBaoThe(0);
    canh.datGocTren?.(st.gocTren);
    if (ma === 'kinh-lup' && !tc) {
      canh.datPhong(st.phong);
      canh.datTruong?.(st.truong);
    }
    if (ma === 'khuc-xa-ke' && !tc) canh.datDen?.(st.den);
    capNhatTheDc();
    capNhatGia();
    ganKeoSan(ma && !tc && XOAY.includes(ma) ? ma : null);
    veBang(tc ? `${tc.chu} Thử dụng cụ khác hoặc gửi phòng lab.` : null);
    moThiKinh(tc ? null : ma);
    capNhatNhanSan();
    if (tc) bao(`Không dùng được: ${tc.chu}`);
    else if (ma && ma !== truoc) bao(GIA_DUNG_CU.find((x) => x.ma === ma)!.ten);
    if (ma === 'phan-cuc' && !tc) capNhatPhanCuc();
    if (ma === 'kinh-lup' && !tc) capNhatLup();
    if (ma) buoc('chon-dung-cu', ma);
    kiemLopHtmlSau();
  }

  // ---------- Thị kính (P9) ----------
  let thiKinhMo: MaDungCu | null = null;
  function trangThaiThiKinh(): TrangThaiThiKinh | null {
    const st = tt();
    const qs = st.ca.quanSat;
    if (st.dungCu === 'khuc-xa-ke' && qs.ri) {
      // Bản sao: thị kính có thể giữ kq tới lần vẽ sau, còn kqKx bị ghi đè mỗi lần tính.
      const kq = structuredClone(tinhKhucXa(st));
      // #8: toàn thang khi mở, cửa sổ phóng khi kéo sợi chỉ (cuaSoKx tự nội suy). #19: nhoe 1 = vạch sắc: cảnh đậy nắp
      // khi ghé mắt (gheMat) và giọt dầu có từ lúc đặt đá; UI chưa có thao tác mở nắp riêng.
      return {
        ma: 'khuc-xa-ke' as const, chi: st.chi, kq, den: st.den, cuaSo: cuaSoKx(st),
        gocDa: st.kxGoc, gocPC: st.kxPC, diem: doDiem(st.ca), nhoe: 1, dangKeo: keoKx,
      };
    }
    if (st.dungCu === 'luong-sac') {
      // Màu trục đọc từ bài (ban.ts oLuongSac, mau-da-sac.ts); hai ô theo góc do oLuongSac (cong-thuc.ts) tính: chênh
      // ∝ |cos 2(θ − φ)|, lặp mỗi 90°. Đá không đa sắc: hai ô cùng màu thân. Đá ba màu (bài ghi): cặp trục theo hướng
      // nhìn qua đá (nút "Đổi hướng").
      // #7: màu trục đã kéo theo ΔE đích (mauLs, một lần mỗi ca), tuongPhan = hệ số hướng nhìn (#11).
      const o = oLuongSacCa(st.ca);
      const mau = st.ca.quanSat.daSac === 'co' ? mauLs(st.ca) : o.mau;
      const [i, j] = capLs(mau.length, st.lsHuong);
      const hs = st.ca.quanSat.daSac === 'co' ? heSoLs(st.ca, st.lsHuong) : 1;
      hexSangTuyenTinh(mau[i]!, lsO);
      hexSangTuyenTinh(mau[j]!, lsE);
      oLuongSac(lsO, lsE, doSangRad(st.yaw), doSangRad(phiLs(st.ca)), hs, ls1, ls2);
      const c = Math.cos(doSangRad(st.yaw - phiLs(st.ca))) ** 2;
      // Tên màu chỉ hiện sau khi đã ghi kết quả "khác màu" (không đọc hộ), và không ở hướng hai ô bằng nhau; ô nào gần
      // trục nào thì mang tên trục đó.
      const ti = o.ten[i], tj = o.ten[j];
      const ten = st.ghi.has('daSac') && st.lsCo && hs > 0 && o.tuBai && ti && tj ? (c >= 0.5 ? [ti, tj] : [tj, ti]) as [string, string] : undefined;
      return {
        ma: 'luong-sac' as const,
        mau: [tuyenTinhSangHex(ls1[0]!, ls1[1]!, ls1[2]!), tuyenTinhSangHex(ls2[0]!, ls2[1]!, ls2[2]!)] as [string, string],
        huong: st.lsHuong,
        heSoHuong: hs,
        yaw: goc360(st.yaw),
        dangKeo,
        ...(ten ? { ten } : {}),
      };
    }
    if (st.dungCu === 'phan-cuc') {
      const cb = Math.cos(doSangRad(st.gocTren));
      // #3: không huy hiệu số lần tắt; #4: không phủ tối cả đĩa. #20: quả cầu hội tụ (hạ hay đang cất dần), không nhãn.
      const cau = st.pcCau || st.cauTien > 0;
      return {
        ma: 'phan-cuc' as const, goc: goc360(st.yaw), gocTren: st.gocTren, sang: sangPC(st.ca, st.yaw, st.gocTren),
        truong: cb * cb, dangKeo,
        ...(cau ? { cauHoiTu: { bat: st.pcCau, hinh: hinhHoiTu(st.ca), tien: st.cauTien } } : {}),
      };
    }
    return null;
  }
  /**
   * Thị kính GL của cảnh 3D (A6, bậc Cao/Vừa): khúc xạ kế, lưỡng sắc, hình giao thoa quả cầu hội tụ. Mở/cập nhật/đóng;
   * mỗi lần chỉ một. Trả true khi GL đang vẽ; bậc tự hạ xuống Thấp thì lần gọi sau trả false, SVG vẽ lại.
   */
  function thiKinhGl(t: TrangThaiThiKinh | null): boolean {
    const ma = t?.ma ?? null;
    try {
      if (glMa === 'luong-sac' && ma !== 'luong-sac') canh.thiKinhLuongSac?.(null);
      if (glMa === 'khuc-xa-ke' && ma !== 'khuc-xa-ke') canh.thiKinhKhucXa?.(null);
      if (glMa && glMa !== ma) { glMa = null; glKx = false; }
      if (glHt && ma !== 'phan-cuc') { canh.thiKinhHoiTu?.(null); glHt = false; }
      if (!t) return false;
      const khung = thiKinh.vungTron();
      if (t.ma === 'luong-sac') {
        glKx = !!canh.thiKinhLuongSac?.({ mau: t.mau, ...(t.yaw != null ? { yaw: t.yaw } : {}), dangKeo: !!t.dangKeo }, khung);
        glMa = glKx ? 'luong-sac' : null;
        return glKx;
      }
      if (t.ma === 'khuc-xa-ke') {
        glKx = !!canh.thiKinhKhucXa?.({
          kq: t.kq, den: t.den, chi: t.chi, cuaSo: t.cuaSo, gocPC: t.gocPC, diem: t.diem, nhoe: t.nhoe ?? 1, dangKeo: !!t.dangKeo,
        }, khung);
        glMa = glKx ? 'khuc-xa-ke' : null;
        return glKx;
      }
      // Kính phân cực: GL chỉ vẽ hình giao thoa khi quả cầu đã hạ (hay đang cất dần); khung null = giữa sân khấu.
      const c = t.cauHoiTu;
      if (c && (c.bat || (c.tien ?? 1) > 0)) {
        glHt = !!canh.thiKinhHoiTu?.({ hinh: c.hinh, goc: t.goc, ...(c.tien != null ? { tien: c.tien } : {}) }, thiKinhMo === 'phan-cuc' ? khung : null);
      } else if (glHt) {
        canh.thiKinhHoiTu?.(null);
        glHt = false;
      }
      return glHt;
    } catch {
      glKx = false; glMa = null; glHt = false;
      return false;
    }
  }
  const coGl = (t: TrangThaiThiKinh) => t.ma === 'khuc-xa-ke' || t.ma === 'luong-sac';
  /**
   * Kính phân cực (#4): cảnh 3D đã lùi máy quay cho thấy một vành tấm trên, nên không mở thị kính SVG chồng lên; chỉ mở
   * SVG ở cảnh 2D, hoặc khi quả cầu hội tụ hạ mà GL không vẽ được hình (bậc Thấp).
   */
  function capNhatThiKinhPc(t: Extract<TrangThaiThiKinh, { ma: 'phan-cuc' }>) {
    const gl = thiKinhGl(t);
    const cau = !!t.cauHoiTu && (t.cauHoiTu.bat || (t.cauHoiTu.tien ?? 1) > 0);
    const svg = sanKhau.dataset.kieu !== '3d' || (cau && !gl);
    if (svg) {
      const t2 = gl ? { ...t, gl: true } : t;
      if (thiKinhMo === 'phan-cuc') thiKinh.capNhat(t2);
      else { thiKinh.mo(t2); thiKinhMo = 'phan-cuc'; }
    } else if (thiKinhMo === 'phan-cuc') {
      thiKinh.dong();
      thiKinhMo = null;
    }
  }
  /** Lượt ghé mắt khúc xạ kế đang chờ máy quay (đổi dụng cụ giữa chừng thì lượt cũ bỏ). */
  let luotGhe = 0;
  function moThiKinh(ma: MaDungCu | null) {
    try {
      const t = ma ? trangThaiThiKinh() : null;
      const luot = ++luotGhe;
      pcMo = t?.ma === 'phan-cuc';
      if (thiKinhMo && (!t || thiKinhMo !== ma)) {
        if (thiKinhMo === 'khuc-xa-ke') void canh.gheMat?.(false)?.catch(() => undefined);
        thiKinh.dong();
        thiKinhMo = null;
      }
      if (!t || !coGl(t)) thiKinhGl(t?.ma === 'phan-cuc' ? t : null);
      if (!t) return;
      if (t.ma === 'phan-cuc') { capNhatThiKinhPc(t); return; }
      const mo = () => {
        if (luot !== luotGhe || s?.dungCu !== ma) return;
        const t2 = trangThaiThiKinh() ?? t;
        thiKinh.mo(t2);
        thiKinhMo = ma;
        // Khung tròn chỉ đo được sau khi thị kính hiện: GL mở sau, SVG bỏ phần hình nếu GL vẽ.
        if (coGl(t2) && thiKinhGl(t2)) thiKinh.capNhat({ ...t2, gl: true });
      };
      // Khúc xạ kế 3D: máy quay ghé tới chén mắt (A8 gheMat) rồi mới hiện thị kính; 2D hay đã ghé thì mở ngay.
      const ghe = t.ma === 'khuc-xa-ke' && thiKinhMo !== ma ? canh.gheMat?.(true) : undefined;
      if (ghe) void ghe.then(mo, mo);
      else mo();
    } catch { /* thị kính lỗi không chặn đo */ }
  }
  function capNhatThiKinh() {
    if (!thiKinhMo && !pcMo) return;
    try {
      const t = trangThaiThiKinh();
      if (!t) return;
      if (t.ma === 'phan-cuc') { if (pcMo) capNhatThiKinhPc(t); return; }
      if (!thiKinhMo) return;
      if (coGl(t) && thiKinhGl(t)) thiKinh.capNhat({ ...t, gl: true });
      else thiKinh.capNhat(t);
    } catch { /* bỏ qua */ }
  }

  /** Nhãn "Bắt sáng" né hộp bao mẫu: ngay trên mẫu nếu còn chỗ, không thì góc trên phải sân khấu. */
  function datChoBatSang() {
    const el = sanKhau.querySelector<HTMLElement>('.bt-bat-sang');
    if (!el) return;
    const hop = canh.hopBaoMau?.() ?? null;
    if (!hop) { el.removeAttribute('style'); return; }
    const cao = el.offsetHeight || 24;
    const tren = hop.y - cao - 6;
    if (tren >= 8) Object.assign(el.style, { top: `${tren}px`, bottom: 'auto', left: `${hop.x + hop.w / 2}px`, right: 'auto', translate: '-50% 0' });
    else Object.assign(el.style, { top: '0.6rem', bottom: 'auto', left: 'auto', right: '0.6rem', translate: 'none' });
  }

  /**
   * Tâm lấy nét của lớp bao thể gần núm nhất (ba lớp nông/giữa/sâu, lop-bao-the.ts; review A-6: lớp nào nét cũng ghi
   * được). Cảnh 3D đặt ba lớp theo cùng thang (datTieuCu bên dưới).
   */
  function tamNetGan(st: TT, netNum = st.net): number {
    let tot = st.ca.netDung, lech = Infinity;
    for (let i = 0; i < LECH_LOP.length; i++) {
      const t = tamLop(st.ca.netDung, i), d = Math.abs(netNum - t);
      if (d < lech) { lech = d; tot = t; }
    }
    return tot;
  }
  /**
   * Kính lúp: ảnh mờ theo độ lệch nét; bao thể hiện theo độ nét (#6: bỏ cửa sổ góc bật/tắt cả bộ; tơ, vết lành, nứt loé
   * theo góc do shader phanXaMat của bao-the.ts tự tính). Điều kiện ghi sổ vẫn là (độ rõ theo góc) × (độ nét).
   */
  function capNhatLup() {
    const st = tt();
    const tam = tamNetGan(st);
    const net = doNet(st.net, tam);
    canh.datMo(Math.min(6, Math.max(0, Math.abs(st.net - tam) - NET_DU) / 4));
    // 3D: lớp bao thể giữa nét ở z = 50 (bao-the.ts), nên dời theo độ lệch so với netDung của ca.
    canh.datTieuCu?.(Math.min(100, Math.max(0, 50 + st.net - st.ca.netDung)));
    const v = doRo(st.yaw, st.ca.gocCuaSo) * net;
    canh.hienBaoThe(net);
    const batSang = v >= 0.95 && coGiDeThay();
    if (batSang && sanKhau.dataset.batSang !== 'co') datChoBatSang();
    if ((sanKhau.dataset.batSang === 'co') !== batSang) kiemLopHtmlSau();
    sanKhau.dataset.batSang = batSang ? 'co' : '';
    if (v >= 0.95) st.thayCuaSo = true;
    // Thang độ sâu: đánh dấu lớp đang nét (không chỉ trước lớp ở đâu).
    const lop = net >= 0.95 ? lopNet(st.net, st.ca.netDung, 0.5) : null;
    bangDc.querySelectorAll<HTMLElement>('[data-lop] span').forEach((el, i) => el.toggleAttribute('data-net', i === lop));
    bangDc.querySelector('[data-net]')?.setAttribute('aria-valuetext',
      `${st.net}, ${net < 0.95 ? 'ảnh mờ' : `ảnh rõ${lop != null ? `, lớp ${thuong(TEN_LOP[lop]!)}` : ''}`}`);
    const tien = bangDc.querySelector('[data-tien]');
    if (tien) {
      // L13: sau khi ghi thì báo đã ghi (không kẹt "Buông tay để ghi."); chữ tiến độ không nhắc độ góc (#6).
      tien.textContent = daGhiDungCu(st, 'kinh-lup') ? 'Đã ghi.' : net < 0.95 ? 'Ảnh mờ: chỉnh núm lấy nét.'
        : st.thayCuaSo || st.daXoay >= 180 ? 'Đã rõ. Buông tay để ghi.' : 'Đã rõ. Xoay đá.';
    }
  }

  /** Ghi phép đo vào sổ (một lần mỗi phép). Không đánh giá nghi vấn nào (luật V15). Trả số dòng mới. */
  function ghi(cacMa: MaPhepDo[]): number {
    const st = tt();
    if (st.xong) return 0;
    // Dụng cụ không cho dòng nào (không có dữ liệu loại này): báo trung tính, không nhắc tới bài.
    if (!cacMa.length) { bao('Dụng cụ này không cho kết quả với mẫu.'); return 0; }
    const moi = cacMa.filter((m) => !st.ghi.has(m));
    const cau: string[] = [];
    for (const m of moi) {
      const c = cauSo(st.ca, m);
      if (!c) continue;
      st.ghi.set(m, c);
      st.thuTu.push(m);
      cau.push(c);
    }
    if (!cau.length) {
      if (moi.length && moi.every((m) => !cauSo(st.ca, m))) bao('Dụng cụ này không cho kết quả với mẫu.');
      return 0;
    }
    phatAm('ghiSo', 150);
    veSo();
    veBangSo();
    veDongDau(); // v7 GD-7: phép đo đầu tiên bỏ nhãn khi chưa đo
    capNhatGia();
    capNhatBuocHai();
    soGhi.firstElementChild?.animate?.(giam() ? [] : [{ background: 'color-mix(in oklab, var(--vang) 45%, transparent)' }, { background: 'transparent' }], 1200);
    // Review UI/UX 18, 20: dòng vừa ghi hiện ngay trong bảng điều khiển (sổ ghi ở cột phải, trên điện thoại ở rất xa).
    const vuaGhi = bangDc.querySelector<HTMLElement>('[data-vua-ghi]');
    if (vuaGhi && !bangDc.hidden) {
      vuaGhi.textContent = `Đã ghi vào sổ. ${cau.join('; ')}`;
      vuaGhi.hidden = false;
    }
    const moNg = st.buocNguonGoc && moi.includes('dauVet');
    bao(moNg ? 'Đã ghi dấu vết. Chọn kết luận nguồn gốc.' : `Đã ghi: ${cau[0]}${cau.length > 1 ? `, thêm ${cau.length - 1} dòng` : ''}`);
    luuNgay();
    buoc('ghi', moi);
    return cau.length;
  }

  // ---------- Bảng điều khiển theo dụng cụ (đè mép dưới sân khấu) ----------
  function huyKeoBang() {
    for (const k of keoBang) k.huy();
    keoBang = [];
    keoChi = null;
    keoKxGoc = null;
  }
  function veBang(tuChoi: string | null) {
    huyKeoBang();
    const st = tt();
    const ma = st.dungCu;
    bangDc.hidden = !ma;
    if (!ma) {
      bangDc.replaceChildren();
      baoVungTrong();
      return;
    }
    const g = GIA_DUNG_CU.find((x) => x.ma === ma)!;
    const hoi = tao('details', { class: 'bt-hoi' },
      tao('summary', { 'aria-label': `Cách dùng ${thuong(g.ten)}` }, '?'),
      tao('p', {}, thoCung.matches ? g.cachDungCham : g.cachDung, ' ', tao('a', { href: g.bai }, 'Đọc bài')));
    hoi.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !hoi.open) return;
      e.preventDefault(); // Esc đóng ô "?" trước, không cất dụng cụ
      hoi.open = false;
      hoi.querySelector('summary')?.focus();
    });
    const dau = tao('div', { class: 'bt-bang-dau' }, tao('h3', { class: 'bt-bang-ten' }, g.ten), hoi,
      tao('p', { class: 'bt-tien', 'data-tien': '', 'aria-hidden': 'true' }, tuChoi ? '' : g.thaoTac),
      tao('p', { class: 'bt-vua-ghi', 'data-vua-ghi': '', 'aria-hidden': 'true', hidden: '' }));
    if (tuChoi) {
      bangDc.replaceChildren(dau, tao('p', { class: 'bt-tu-choi', role: 'note' }, tuChoi));
      baoVungTrong();
      return;
    }
    const dk: HTMLElement[] = [];
    if (ma === 'kinh-lup') dk.push(...dieuKhienLup());
    if (ma === 'phan-cuc' || ma === 'luong-sac') dk.push(...dieuKhienXoay());
    if (ma === 'khuc-xa-ke') dk.push(...dieuKhienKhucXa());
    if (ma === 'chat-long') dk.push(...dieuKhienChatLong());
    if (ma === 'uv') dk.push(...dieuKhienUv());
    bangDc.replaceChildren(dau, tao('div', { class: 'bt-dk' }, ...dk));
    // Thanh trượt cần có kích thước thật mới tính được vùng hút của vạch: gắn sau khi vào DOM.
    if (ma === 'kinh-lup') ganKeoLup();
    if (ma === 'phan-cuc') ganKeoTren();
    if (ma === 'khuc-xa-ke') {
      ganKeoChi();
      ganKeoKxGoc();
      capNhatThang();
    }
    if (XOAY.includes(ma)) capNhatXoay();
    baoVungTrong();
  }

  const anhXoay = (): AnhXoay => {
    const st = tt();
    return { yaw: st.yaw, daXoay: st.daXoay, thayCuaSo: st.thayCuaSo, net: st.net };
  };

  /** Nút "Đặt lại" (cảm ứng không có Esc hay chuột phải): trả về trước lần kéo / lăn gần nhất. */
  function nutDatLai() {
    const tra = tao('button', { type: 'button', class: 'pkd-nut bt-nut-tra', 'data-tra-ve': '', hidden: '' }, 'Đặt lại');
    tra.addEventListener('click', () => {
      if (tra.getAttribute('aria-disabled') !== 'true') huyThaoTac();
    });
    queueMicrotask(capNhatNutTra);
    return tra;
  }

  function dieuKhienXoay() {
    const st = tt();
    const dk: HTMLElement[] = [tao('output', { class: 'bt-so-goc', 'data-goc': '', 'aria-hidden': 'true' }, `${Math.round(goc360(st.yaw))}°`)];
    if (st.dungCu === 'phan-cuc') {
      // Tấm trên xoay được (quyết định 3, bài Kiểm định 3: "xoay nhanh tấm lọc trên 90°"); nấc khoá bắt chéo / song song.
      // L3: output chỉ có số (không đổi độ rộng khi kéo); "Song song" / "Bắt chéo" là vạch nấc cố định ở hai đầu thanh
      // (như "Nông / Giữa / Sâu" của kính lúp), sáng lên khi tấm trên ở nấc đó.
      const o = tao('input', { type: 'range', id: 'bt-tren', min: '0', max: '90', step: '1', value: String(st.gocTren), 'data-tren': '' });
      dk.push(tao('div', { class: 'bt-num bt-num-tren' },
        tao('label', { for: 'bt-tren', class: 'bt-nhan' }, 'Tấm trên', tao('output', { for: 'bt-tren', 'data-so-tren': '' }, `${st.gocTren}°`)), o,
        tao('p', { class: 'bt-lop bt-nac-tren', 'data-nac-tren': '', 'aria-hidden': 'true' },
          tao('span', { 'data-nac': 'song-song' }, 'Song song'), tao('span', { 'data-nac': 'cheo' }, 'Bắt chéo'))));
      queueMicrotask(() => danhDauNacTren(tt().gocTren));
      // #20: quả cầu hội tụ, có ở mọi đá (không lộ đá nào có hình); không nhãn trên hình, không ghi sổ.
      const cau = tao('button', { type: 'button', class: 'pkd-nut bt-nut-vi', 'aria-pressed': String(st.pcCau), 'data-cau-hoi-tu': '' }, 'Quả cầu hội tụ');
      cau.addEventListener('click', () => batCauHoiTu(!tt().pcCau));
      dk.push(cau);
    }
    if (st.dungCu === 'luong-sac') {
      // Nhìn qua đá theo hướng khác (đá ba màu đổi cặp màu; nút có ở mọi đá để không lộ đá nào ba màu).
      const h = tao('button', { type: 'button', class: 'pkd-nut bt-nut-vi', 'data-ls-huong': '' },
        'Đổi hướng ', tao('span', { 'data-ls-so': '' }, `${st.lsHuong + 1}/3`));
      h.addEventListener('click', doiHuongLs);
      dk.push(h);
    }
    dk.push(nutDatLai());
    return dk;
  }
  /**
   * Hạ / cất quả cầu hội tụ (#20). Cảnh 3D có hoạt cảnh riêng (A6 datCauHoiTu, 250 ms) và báo tiến độ; cảnh không có
   * thì UI tự nội suy MS_CAU_2D. Hình giao thoa hiện dần theo tiến độ, chỉ để nhìn.
   */
  function batCauHoiTu(bat: boolean) {
    const st = tt();
    if (st.dungCu !== 'phan-cuc') return;
    st.pcCau = bat;
    bangDc.querySelector('[data-cau-hoi-tu]')?.setAttribute('aria-pressed', String(bat));
    phatAm('tick');
    const doi = (t: number) => {
      if (s !== st || st.dungCu !== 'phan-cuc') return;
      st.cauTien = Math.min(1, Math.max(0, t));
      capNhatThiKinh();
    };
    twCau.dung();
    if (canh.datCauHoiTu) canh.datCauHoiTu(bat, doi);
    else {
      const tu = st.cauTien, den = bat ? 1 : 0;
      twCau.chay(MS_CAU_2D, (e) => doi(tu + (den - tu) * e));
    }
    capNhatThiKinh();
  }
  /** Chữ cho trình đọc màn hình (aria-valuetext): số kèm tên nấc. Màn hình chỉ in số, nấc là vạch cố định (L3). */
  const chuTren = (g: number) => {
    const n = nacGocTren(g);
    return `${g}°${n === 'cheo' ? ', bắt chéo' : n === 'song-song' ? ', song song' : ''}`;
  };
  /** Vạch nấc đang ở sáng lên (dùng lại kiểu span[data-net] của thang độ sâu). */
  function danhDauNacTren(g: number) {
    const n = nacGocTren(g);
    bangDc.querySelectorAll<HTMLElement>('[data-nac-tren] [data-nac]').forEach((el) => el.toggleAttribute('data-net', el.dataset.nac === n));
  }
  /** Gắn thanh kéo tấm trên (sau khi vào DOM). Thả tay ở nấc song song: phép thử xoay 90° (thuXoayTren). */
  function ganKeoTren() {
    const o = bangDc.querySelector<HTMLInputElement>('[data-tren]');
    if (!o) return;
    let truoc = tt().gocTren;
    o.addEventListener('pointerdown', () => { truoc = tt().gocTren; }, true);
    o.addEventListener('focus', () => { truoc = tt().gocTren; });
    keoBang.push(ganKeo(o, {
      min: 0, max: 90, giaTri: tt().gocTren, buoc: 5, bam: [0, 90], nhan: 'Góc tấm trên', chu: chuTren,
      onDoi(v) { datMocThaoTac(); datGocTren(v); },
      onBuong() { thuXoayTren(); },
      onHuy() { datGocTren(truoc); bao(HUY); },
    }));
  }
  function datGocTren(v: number) {
    const st = tt();
    const g = khoaGocTren(Math.round(v));
    if (g === st.gocTren) return;
    const truoc = st.gocTren;
    st.gocTren = g;
    if (truoc === 90) st.pcCheo = st.yaw; // rời bắt chéo: nhớ hướng đá để so khi tới song song
    const o = bangDc.querySelector<HTMLInputElement>('[data-tren]');
    if (o && Number(o.value) !== g) o.value = String(g);
    bangDc.querySelector('[data-so-tren]')?.replaceChildren(`${g}°`);
    danhDauNacTren(g);
    if (nacGocTren(g)) phatAm('tick');
    canh.datGocTren?.(g);
    capNhatPhanCuc();
    capNhatThiKinh();
  }
  /**
   * Phép thử xoay tấm trên 90° (bài Kiểm định 3): ở chỗ đá sáng nhất giữa hai kính bắt chéo, xoay tấm trên sang song
   * song. Sổ chỉ ghi điều thấy (đá sáng hẳn / gần như không đổi), không kết luận hộ. Một hàm sáng (sangPC) cho cả hai.
   */
  function thuXoayTren() {
    const st = tt();
    if (nacGocTren(st.gocTren) !== 'song-song' || st.pcCheo !== st.yaw) return;
    // #21: thể tập hợp không có phép thử này (sổ đã ghi "sáng suốt vòng"); tỉ số 3 của mô hình trung bình dễ đọc nhầm
    // sang lưỡng chiết dị thường.
    if (st.ca.dapAn.tapHop) return;
    // Tỉ số tính trên cường độ gốc (không qua hệ số hiển thị HE_SANG_ADR, vốn kẹp ở 1 khi song song).
    const cheo = sangPC(st.ca, st.yaw, 90, false), ss = sangPC(st.ca, st.yaw, 0, false);
    if (cheo == null || ss == null) return;
    let max = 0;
    for (let g = 0; g < 90; g += 3) max = Math.max(max, sangPC(st.ca, g, 90, false) ?? 0);
    if (max > 0.02 && cheo < GAN_SANG_NHAT * max) {
      bao('Xoay đá tới chỗ sáng nhất giữa hai kính bắt chéo, rồi mới xoay tấm trên.');
      return;
    }
    const ti = ss / Math.max(cheo, 0.02);
    const kq = ti >= TI_SANG_HAN ? 'đá sáng hẳn lên' : ti <= TI_KHONG_DOI ? 'đá gần như không đổi' : 'đá sáng hơn một chút';
    st.pcThu = `xoay tấm trên 90°: ${kq}`;
    bao(`Tấm trên song song: ${kq}.`);
    capNhatDongSo('phanCuc');
  }
  /** Dòng sổ đã ghi mà có thêm điều thấy (phép thử tấm trên, màu thứ ba): viết lại dòng đó. */
  function capNhatDongSo(m: MaPhepDo) {
    const st = tt();
    if (!st.ghi.has(m)) return;
    const c = cauSo(st.ca, m);
    if (!c || c === st.ghi.get(m)) return;
    st.ghi.set(m, c);
    veSo();
    luuNgay();
  }
  /** Kính lưỡng sắc: nhìn qua đá theo hướng kế tiếp; phải xoay lại đủ 90° ở hướng mới mới ghi. */
  function doiHuongLs() {
    const st = tt();
    st.lsHuong = (st.lsHuong + 1) % 3;
    st.daXoay = 0;
    bangDc.querySelector('[data-ls-so]')?.replaceChildren(`${st.lsHuong + 1}/3`);
    canh.capNhatDaSac?.(daSacCa(st.ca, st.lsHuong));
    phatAm('tick');
    capNhatXoay();
    bao(`Hướng nhìn ${st.lsHuong + 1}.`);
  }

  function dieuKhienLup() {
    const st = tt();
    const net = tao('input', { type: 'range', id: 'bt-net', min: '0', max: '100', step: '1', value: String(st.net), 'data-net': '' }) as HTMLInputElement;
    const phong = tao('input', { type: 'range', id: 'bt-phong', min: '1', max: '2.5', step: '0.1', value: String(st.phong), 'data-phong': '' }) as HTMLInputElement;
    // Trường sáng / tối của đèn bút (bài Kiểm định 1 và 6): nút bật tắt, mặc định trường tối.
    const truong = tao('button', { type: 'button', class: 'pkd-nut bt-nut-vi', 'aria-pressed': String(st.truong === 'sang'), 'data-truong-lup': '' }, 'Trường sáng');
    truong.addEventListener('click', () => {
      const x = tt();
      x.truong = x.truong === 'sang' ? 'toi' : 'sang';
      truong.setAttribute('aria-pressed', String(x.truong === 'sang'));
      canh.datTruong?.(x.truong);
      bao(x.truong === 'sang' ? 'Trường sáng.' : 'Trường tối.');
    });
    return [
      tao('div', { class: 'bt-num' },
        tao('label', { for: 'bt-net', class: 'bt-nhan' }, 'Lấy nét', tao('output', { for: 'bt-net', 'data-so-net': '' }, String(st.net))), net,
        // Thang độ sâu: lớp đang nét sáng lên (aria-hidden; trình đọc màn hình nghe qua aria-valuetext của núm).
        tao('p', { class: 'bt-lop', 'data-lop': '', 'aria-hidden': 'true' }, ...TEN_LOP.map((t) => tao('span', {}, t)))),
      tao('div', { class: 'bt-num' },
        tao('label', { for: 'bt-phong', class: 'bt-nhan' }, 'Phóng', tao('output', { for: 'bt-phong', 'data-so-phong': '' }, `${soViet(st.phong, 1)}×`)), phong),
      truong,
      tao('output', { class: 'bt-so-goc', 'data-goc': '', 'aria-hidden': 'true' }, `${Math.round(goc360(st.yaw))}°`),
      nutDatLai(),
    ];
  }
  function ganKeoLup() {
    const net = bangDc.querySelector<HTMLInputElement>('[data-net]');
    const phong = bangDc.querySelector<HTMLInputElement>('[data-phong]');
    if (net) {
      // L13: đổi bằng bàn phím hay thả thanh cũng cập nhật dòng gợi ý (không kẹt "Ảnh mờ" / "Buông tay để ghi.").
      net.addEventListener('change', () => { if (s?.dungCu === 'kinh-lup') capNhatLup(); });
      let truoc = tt().net;
      net.addEventListener('pointerdown', () => { truoc = tt().net; }, true);
      net.addEventListener('focus', () => { truoc = tt().net; });
      keoBang.push(ganKeo(net, {
        min: 0, max: 100, giaTri: tt().net, buoc: 1, nhan: 'Lấy nét',
        chu: (v) => `${Math.round(v)}, ${doNet(v, tamNetGan(tt(), v)) < 0.95 ? 'ảnh mờ' : 'ảnh rõ'}`,
        onDoi(v) {
          datMocThaoTac();
          if (Math.round(v) % 3 === 0) phatAm('nut');
          datNet(v);
        },
        onBuong() { buongTay(); },
        onHuy() {
          datNet(truoc);
          bao(HUY);
        },
      }));
    }
    if (phong) {
      keoBang.push(ganKeo(phong, {
        min: 1, max: 2.5, giaTri: tt().phong, buoc: 0.1, nhan: 'Phóng', chu: (v) => `${soViet(v, 1)} lần`,
        onDoi(v) {
          tt().phong = v;
          const o = bangDc.querySelector('[data-so-phong]');
          if (o) o.textContent = `${soViet(v, 1)}×`;
          canh.datPhong(v);
        },
      }));
    }
  }

  function capNhatNutTra() {
    const b = bangDc.querySelector<HTMLButtonElement>('[data-tra-ve]');
    if (!b || !s) return;
    const co = dangKeo || s.hoanTac !== null;
    b.hidden = !co && !thoCung.matches;
    if (co) b.removeAttribute('aria-disabled');
    else b.setAttribute('aria-disabled', 'true');
  }

  /** Trả về trước lần kéo / chuỗi lăn gần nhất (sổ đã ghi vẫn giữ). */
  function huyThaoTac() {
    const st = tt();
    const k = st.keoTruoc ?? st.hoanTac;
    if (!k) return;
    clearTimeout(henGhi);
    st.hoanTac = null;
    st.keoTruoc = null;
    st.netTruocLan = null;
    traVe(k);
    keoSan?.datGiaTri(goc360(st.yaw));
    capNhatNutTra();
    bao(HUY);
  }

  /** Thao tác mới bằng thanh trượt: lần kéo / lăn trước không còn là "thao tác gần nhất". */
  function datMocThaoTac() {
    const st = tt();
    if (st.hoanTac === null && st.netTruocLan === null) return;
    st.hoanTac = null;
    st.netTruocLan = null;
    capNhatNutTra();
  }

  function datNet(v: number) {
    const st = tt();
    st.net = Math.min(100, Math.max(0, Math.round(v)));
    const out = bangDc.querySelector('[data-so-net]');
    if (out) out.textContent = String(st.net);
    capNhatLup();
  }

  function doiGoc(delta: number) {
    if (!delta) return;
    const st = tt();
    const truoc = st.yaw;
    st.yaw += delta;
    st.daXoay += Math.abs(delta);
    // Kính phân cực (#3): đĩa mẫu có nấc cơ học ở mỗi bội 90°, tick và vạch khắc loé ở đó cho MỌI đá (không lộ đá nào
    // tắt sáng; người chơi tự đếm số lần tối).
    if (st.dungCu === 'phan-cuc' && Math.floor(st.yaw / 90) !== Math.floor(truoc / 90)) {
      phatAm('tick');
      canh.khoanhKhac?.('cheo');
    }
    // Phép thử tấm trên so ở cùng một hướng đá: đá xoay khi đang bắt chéo thì mốc so là hướng mới, khi không thì mất mốc.
    st.pcCheo = st.gocTren === 90 ? st.yaw : null;
    canh.datYaw(st.yaw);
    capNhatXoay();
  }

  /** Số đo góc, câu tiến độ và hình theo dụng cụ đang cầm. */
  function capNhatXoay() {
    const st = tt();
    const g = Math.round(goc360(st.yaw));
    const out = bangDc.querySelector('[data-goc]');
    if (out) out.textContent = `${g}°`;
    capNhatThiKinh();
    if (st.dungCu === 'kinh-lup') {
      capNhatLup();
      return;
    }
    if (st.dungCu === 'phan-cuc') capNhatPhanCuc();
    const tien = bangDc.querySelector('[data-tien]');
    if (!tien) return;
    if (st.dungCu === 'phan-cuc') {
      // #3: một dòng tiến độ chung cho mọi đá.
      tien.textContent = daGhiDungCu(st, 'phan-cuc') ? 'Đã ghi.' : duDieuKienPhanCuc() ? 'Buông tay để ghi.'
        : `Xoay ${Math.min(VONG_PC, Math.round(st.daXoay))}° / ${VONG_PC}°`;
    }
    if (st.dungCu === 'luong-sac') {
      // Dòng "cùng màu" ghi ở hướng dọc trục c còn được viết lại khi xoay đủ ở hướng khác (#11).
      const xongLs = daGhiDungCu(st, 'luong-sac') && (st.ca.quanSat.daSac !== 'co' || st.lsCo || heSoLs(st.ca, st.lsHuong) === 0);
      tien.textContent = st.daXoay >= 90 ? (xongLs ? 'Đã ghi.' : 'Buông tay để ghi.')
        : `Xoay ${Math.min(90, Math.round(st.daXoay))}° / 90°`;
    }
  }

  /** Trả góc, quãng đã xoay và độ nét về trạng thái đã lưu. */
  function traVe(k: AnhXoay) {
    const st = tt();
    st.yaw = k.yaw;
    st.daXoay = k.daXoay;
    st.thayCuaSo = k.thayCuaSo;
    canh.datYaw(st.yaw);
    if (st.dungCu === 'kinh-lup') {
      datNet(k.net);
      const o = bangDc.querySelector<HTMLInputElement>('[data-net]');
      if (o) o.value = String(st.net);
      keoBang[0]?.datGiaTri(st.net);
    }
    capNhatXoay();
  }

  /** Mọi dòng dụng cụ này ghi được cho mẫu đã có trong sổ (bước nguồn gốc: kính lúp còn dòng dấu vết). */
  function daGhiDungCu(st: TT, ma: MaDungCu): boolean {
    const ds = [...phepDoGhiDuoc(st.ca, ma, dc), ...(ma === 'kinh-lup' && st.buocNguonGoc ? ['dauVet' as const] : [])];
    return ds.length > 0 && ds.every((m) => st.ghi.has(m));
  }
  /** Mẫu có bao thể, dấu vết (bước hai) hay mặt cát khai để kính lúp bắt sáng không. */
  const coGiDeThay = () => !!kieuHienThi(tt().ca, tt().buocNguonGoc).length || tt().ca.quanSat.catKhai === 'ro';

  /** Phân cực (#3, decision.md): một điều kiện cho mọi đá, đã xoay đủ một vòng. */
  const duDieuKienPhanCuc = () => tt().daXoay >= VONG_PC;

  function buongTay() {
    const st = tt();
    const ma = st.dungCu;
    if (!ma) return;
    // Kính lúp: ghi khi đã thấy bao thể (đúng nét + đúng góc), hoặc ảnh đang rõ và đã xoay đủ nửa vòng.
    // Bước nguồn gốc: lần soi này còn ghi dòng dấu vết (chỉ ghi sau khi đã đúng loài).
    if (ma === 'kinh-lup' && (st.thayCuaSo || (st.daXoay >= 180 && doNet(st.net, tamNetGan(st)) >= 0.95))) {
      ghi([...phepDoGhiDuoc(st.ca, 'kinh-lup', dc), ...(st.buocNguonGoc ? ['dauVet' as const] : [])]);
      capNhatLup(); // L13: dòng gợi ý đổi sang "Đã ghi."
    }
    if (ma === 'phan-cuc' && duDieuKienPhanCuc()) {
      ghi(phepDoGhiDuoc(st.ca, 'phan-cuc', dc));
      capNhatXoay();
    }
    if (ma === 'luong-sac' && st.daXoay >= 90) {
      // #11: hướng có hệ số > 0 thì đã thấy hai ô khác màu; hướng dọc trục c (hệ số 0) chỉ thấy hai ô bằng nhau.
      const coChenh = heSoLs(st.ca, st.lsHuong) > 0;
      if (coChenh) {
        st.lsCo = true;
        // Đá ba màu: trục nào đã thấy (xoay đủ 90° ở một hướng). Đủ ba trục thì dòng sổ thêm "màu thứ ba".
        const soMau = oLuongSacCa(st.ca).mau.length;
        for (const i of capLs(soMau, st.lsHuong)) st.lsTruc.add(i);
      }
      if (!ghi(phepDoGhiDuoc(st.ca, 'luong-sac', dc))) capNhatDongSo('daSac');
      capNhatXoay();
    }
  }

  /**
   * Kính phân cực: độ sáng của đá do doSangPhanCucDu (cong-thuc.ts) tính theo hướng đá và góc tấm trên, cùng hàm với
   * thị kính và cảnh 3D. Bài không ghi (null): đá sáng bằng trường nhìn, không có sáng/tối để đọc (bỏ hằng 0,3 cũ).
   */
  function capNhatPhanCuc() {
    const st = tt();
    const v = sangPC(st.ca, st.yaw, st.gocTren);
    const cb = Math.cos(doSangRad(st.gocTren));
    canh.datPhanCuc(v ?? cb * cb);
  }

  // ---------- Khúc xạ kế (review A-4; đợt hiệu ứng 3D 3.4): sợi chỉ hút vào vạch đang thấy ----------
  // Vạch do vachKhucXa (src/3d/hieu-ung/cong-thuc.ts) tính theo hướng đá, kính phân cực, ánh sáng: thị kính SVG, thang
  // trong bảng, vùng hút của sợi chỉ và thị kính GL của cảnh 3D dùng cùng một kết quả. Đá đơn trục bài ghi dấu: một
  // vạch đứng yên, vạch kia dịch khi xoay đá; sổ chỉ ghi khi đọc ở hướng hai vạch xa nhau nhất (đúng lưỡng chiết bài ghi).
  /** Góc lệch giữa hướng 0° của nút xoay và trục tinh thể của mẫu (độ, bội 45°, theo hạt giống ca). Ca tập: 90°. */
  const phiKx = (st: TT) => (st.cheDo === 'tap' ? 90 : ((hatCa(st.ca) >>> 3) % 4) * BUOC_XOAY_KX);
  function tinhKhucXa(st: TT) {
    const qs = st.ca.quanSat;
    const vao: DauVaoKhucXa = {
      nThap: qs.ri && !('otl' in qs.ri) ? qs.ri.gt : null,
      luongChiet: qs.luongChiet,
      vuotThang: !!qs.ri && 'otl' in qs.ri,
      quangTinh: quangTinh3D(st.ca.dapAn),
      // #2: nβ của mẫu khi bài ghi (nBetaCa, ban.ts); không có thì null, hai vạch đá lưỡng trục đứng yên (không bịa).
      nBeta: nBetaCa(st.ca),
      tanSac: st.ca.dapAn.tanSac ?? null,
      gioiHan: dc.khucXaKe.gioiHan,
      diem: doDiem(st.ca),
    };
    const kq = vachKhucXa(vao, doSangRad(st.kxGoc + phiKx(st)), st.kxPC == null ? null : doSangRad(st.kxPC), st.den, kqKx);
    // Đá lưỡng trục có nβ: hai vạch cùng dịch, không hướng nào cho đủ lưỡng chiết; nhớ vạch thấp nhất, cao nhất đã thấy.
    if (st.dungCu === 'khuc-xa-ke' && kq.so === 2) {
      if (kq.n[0] < st.kxThap) st.kxThap = kq.n[0];
      if (kq.n[1] > st.kxCao) st.kxCao = kq.n[1];
    }
    return kq;
  }
  /** Mẫu lưỡng trục có nβ (#2): lưỡng chiết đọc từ vạch thấp nhất và cao nhất qua các hướng, không ở một hướng. */
  const luongTrucNBeta = (st: TT) => quangTinh3D(st.ca.dapAn)?.loai === 'luong-truc' && nBetaCa(st.ca) != null;
  /** Vạch đích của sợi chỉ: vạch bóng đang thấy (hai nếu lưỡng chiết); kết quả âm thì cuối thang. */
  const vachDich = (): number[] => {
    const st = tt();
    if (!st.ca.quanSat.ri) return [];
    const kq = tinhKhucXa(st);
    if (kq.am) return [THANG.max];
    return kq.n.slice(0, kq.so);
  };
  /** Hướng đá đang đọc cho đủ lưỡng chiết bài ghi (hai vạch xa nhau nhất). Đo điểm, một vạch, kết quả âm: luôn đủ. */
  const duChenh = (st: TT) => {
    const b = st.ca.quanSat.luongChiet;
    if (doDiem(st.ca) || !b) return true;
    const kq = tinhKhucXa(st);
    if (kq.am) return true;
    if (kq.so !== 2) return false;
    return kq.chenh >= b - 1e-4 || (luongTrucNBeta(st) && st.kxCao - st.kxThap >= b - 1e-4);
  };
  function dieuKhienKhucXa() {
    const st = tt();
    const qs = st.ca.quanSat;
    if (!qs.ri) {
      queueMicrotask(() => ghi(['chietSuat']));
      return [tao('p', { class: 'bt-goi-y' }, 'Không thấy vạch bóng.')];
    }
    const thang = tao('div', { class: 'bt-thang', 'aria-hidden': 'true' },
      tao('div', { class: 'bt-truong', 'data-truong': '' }, tao('span', { class: 'bt-chi', 'data-chi': '' })),
      tao('div', { class: 'bt-vach' }, ...[1.4, 1.5, 1.6, 1.7, 1.8].map((v) => tao('span', { style: `--p:${(v - THANG.min) / (THANG.max - THANG.min)}` }, soViet(v, 2)))));
    const o = tao('input', { type: 'range', id: 'bt-chi', min: String(THANG.min), max: String(THANG.max), step: '0.001', value: String(st.chi), 'data-chi-o': '' }) as HTMLInputElement;
    // Review UI/UX 19: bấm một lần đổi 0,001; giữ nút thì lặp, sau 10 nấc mỗi nấc 0,01 (dải 0,41 không phải bấm hàng trăm lần).
    const buocNut = (d: number, chu: string, ten: string) => {
      const b = tao('button', { type: 'button', class: 'pkd-nut bt-nut-vi', 'aria-label': ten, title: 'Giữ để chạy nhanh' }, chu);
      const nhich = (x: number) => {
        doiTangKx(tt(), true);
        datChi(tt().chi + x);
        keoChi?.datGiaTri(tt().chi);
      };
      let henGiu = 0, dem = 0, daLap = false;
      const dung = () => {
        if (!henGiu) return;
        clearTimeout(henGiu);
        henGiu = 0;
        if (daLap && tt().dungCu === 'khuc-xa-ke' && !tuGhiKhiTrung()) capNhatThang();
      };
      const lap = () => {
        dem++;
        daLap = true;
        nhich(dem > 10 ? d * 10 : d);
        henGiu = window.setTimeout(lap, 70);
      };
      b.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        dem = 0;
        daLap = false;
        clearTimeout(henGiu);
        henGiu = window.setTimeout(lap, 400);
      });
      for (const su of ['pointerup', 'pointerleave', 'pointercancel', 'blur'] as const) b.addEventListener(su, dung);
      b.addEventListener('contextmenu', (e) => { if (henGiu) e.preventDefault(); });
      b.addEventListener('click', () => {
        // Vừa giữ để lặp thì lần click khi nhả tay không cộng thêm.
        if (daLap) { daLap = false; return; }
        nhich(d);
        if (!tuGhiKhiTrung()) capNhatThang();
      });
      return b;
    };
    const den = tao('button', { type: 'button', class: 'pkd-nut bt-nut-vi', 'aria-pressed': String(st.den === 'trang'), 'data-den': '' }, 'Ánh trắng');
    den.addEventListener('click', () => {
      const x = tt();
      x.den = x.den === 'trang' ? 'natri' : 'trang';
      den.setAttribute('aria-pressed', String(x.den === 'trang'));
      canh.datDen?.(x.den);
      capNhatThang();
    });
    // "Đọc vạch bóng" cho bàn phím: chỉ hiện khi nhận focus.
    const doc = tao('button', { type: 'button', class: 'pkd-nut bt-chi-phim' }, 'Đọc vạch bóng');
    doc.addEventListener('click', docVach);
    const hang: HTMLElement[] = [buocNut(-0.001, '−', 'Lùi 0,001'), buocNut(0.001, '+', 'Tiến 0,001'), den];
    const dk: HTMLElement[] = [];
    if (!doDiem(st.ca)) {
      // Thao tác theo bài Kiểm định 2: xoay đá trên lăng kính, đọc ở nhiều hướng; kính phân cực ở thị kính tách hai vạch.
      // #10: hướng đá liên tục (kéo thanh, phím 5°), nút "Xoay đá 45°" tween 300 ms; vạch trượt theo trong lúc xoay.
      const gocO = tao('input', {
        type: 'range', id: 'bt-kx-goc', min: '0', max: '180', step: '1', value: String(Math.round(st.kxGoc)), 'data-kx-goc-o': '',
      }) as HTMLInputElement;
      dk.push(tao('div', { class: 'bt-num bt-num-kx-goc' },
        tao('label', { for: 'bt-kx-goc', class: 'bt-nhan' }, 'Hướng đá', tao('output', { for: 'bt-kx-goc', 'data-kx-goc': '' }, `${Math.round(st.kxGoc) % 180}°`)), gocO));
      const xoayDa = tao('button', { type: 'button', class: 'pkd-nut bt-nut-vi', 'data-kx-xoay': '', 'aria-label': 'Xoay đá thêm 45°' }, 'Xoay đá 45°');
      xoayDa.addEventListener('click', () => xoayKx(BUOC_XOAY_KX));
      const pc = tao('button', { type: 'button', class: 'pkd-nut bt-nut-vi', 'aria-pressed': String(st.kxPC != null), 'data-kx-pc': '' }, 'Kính phân cực');
      pc.addEventListener('click', () => {
        const x = tt();
        twKxPc.dung();
        x.kxPC = x.kxPC == null ? 0 : null;
        kxPcDich = x.kxPC ?? 0;
        keoKx = false;
        doiVachKx(x.kxPC == null ? 'Đã bỏ kính phân cực.' : 'Đã đặt kính phân cực, hướng 0°.');
      });
      const pcXoay = tao('button', { type: 'button', class: 'pkd-nut bt-nut-vi', 'data-kx-pc-xoay': '', 'aria-label': 'Xoay kính phân cực 90°' },
        'Xoay kính ', tao('span', { 'data-kx-pc-goc': '' }, `${Math.round(st.kxPC ?? 0)}°`));
      // L5: nút luôn có chỗ trong hàng (bật/tắt kính phân cực không xếp lại hàng nút).
      anNutPcXoay(pcXoay as HTMLButtonElement, st.kxPC == null);
      pcXoay.addEventListener('click', xoayPcKx);
      hang.push(xoayDa, pc, pcXoay);
    }
    hang.push(doc);
    return [thang,
      tao('div', { class: 'bt-num bt-num-chi' },
        tao('label', { for: 'bt-chi', class: 'bt-nhan' }, 'Sợi chỉ', tao('output', { for: 'bt-chi', 'data-so-chi': '' })), o),
      ...dk,
      tao('p', { class: 'bt-hang' }, ...hang)];
  }
  /** L5: ẩn nút "Xoay kính" mà vẫn giữ chỗ (visibility, không hidden); nút đang focus thì trả focus về "Kính phân cực". */
  function anNutPcXoay(b: HTMLButtonElement, an: boolean) {
    if (an && document.activeElement === b) bangDc.querySelector<HTMLElement>('[data-kx-pc]')?.focus();
    b.disabled = an;
    b.style.visibility = an ? 'hidden' : '';
  }
  /** Số góc đá và góc kính phân cực trong bảng (đổi mỗi khung khi xoay liên tục; ô số rộng cố định, L4). */
  function capNhatSoKx() {
    const st = tt();
    bangDc.querySelector('[data-kx-goc]')?.replaceChildren(`${Math.round(st.kxGoc) % 180}°`);
    bangDc.querySelector('[data-kx-pc]')?.setAttribute('aria-pressed', String(st.kxPC != null));
    const pcXoay = bangDc.querySelector<HTMLButtonElement>('[data-kx-pc-xoay]');
    if (pcXoay) anNutPcXoay(pcXoay, st.kxPC == null);
    bangDc.querySelector('[data-kx-pc-goc]')?.replaceChildren(`${Math.round(st.kxPC ?? 0)}°`);
  }
  /** Hướng đá hay kính phân cực vừa đổi xong: vạch dịch, vùng hút của sợi chỉ đổi theo (sợi chỉ đứng yên, không tự ghi). */
  function doiVachKx(chu: string) {
    capNhatSoKx();
    phatAm('tick');
    ganKeoChi();
    capNhatThang();
    bao(chu);
  }
  /**
   * Đặt góc xoay đá trên lăng kính (#10): kxYaw cộng dồn cho cảnh (đá không nhảy khi hướng quay vòng 180°), kxGoc là
   * hướng đọc 0–180 cho vachKhucXa. Cảnh nhận ngay (ms 0) mỗi lần đổi, vạch trượt theo.
   */
  function datKxYaw(y: number, dongBoThanh = true) {
    const st = tt();
    st.kxYaw = y;
    st.kxGoc = ((y % 180) + 180) % 180;
    canh.datYaw(y);
    if (dongBoThanh) keoKxGoc?.datGiaTri(st.kxGoc);
    capNhatSoKx();
    capNhatThang();
  }
  /** Nút "Xoay đá 45°": tween MS_XOAY_KX; bấm giữa chừng thì cộng vào đích, không lệch khỏi bội 45° của lần trước. */
  function xoayKx(delta: number) {
    const st = tt();
    const tu = st.kxYaw;
    kxYawDich = (twKxDa.dang() ? kxYawDich : tu) + delta;
    const den = kxYawDich;
    keoKx = true;
    twKxDa.chay(MS_XOAY_KX, (e) => {
      if (s !== st || st.dungCu !== 'khuc-xa-ke') return;
      datKxYaw(tu + (den - tu) * e);
    }, () => {
      if (s !== st || st.dungCu !== 'khuc-xa-ke') return;
      keoKx = false;
      doiVachKx(`Đá xoay ${Math.round(st.kxGoc) % 180}°.`);
    });
  }
  /** Nút "Xoay kính": kính phân cực ở thị kính quay 0° ↔ 90° trong MS_XOAY_KX, vạch đậm nhạt dần theo góc (#10). */
  function xoayPcKx() {
    const st = tt();
    if (st.kxPC == null) return;
    const tu = st.kxPC;
    kxPcDich = (twKxPc.dang() ? kxPcDich : Math.round(tu / 90) * 90) === 0 ? 90 : 0;
    const den = kxPcDich;
    keoKx = true;
    twKxPc.chay(MS_XOAY_KX, (e) => {
      if (s !== st || st.dungCu !== 'khuc-xa-ke' || st.kxPC == null) return;
      st.kxPC = tu + (den - tu) * e;
      capNhatSoKx();
      capNhatThang();
    }, () => {
      if (s !== st || st.dungCu !== 'khuc-xa-ke' || st.kxPC == null) return;
      st.kxPC = den;
      keoKx = false;
      doiVachKx(`Kính phân cực ${den}°.`);
    });
  }
  /** Gắn thanh kéo hướng đá (#10; sau khi vào DOM): kéo liên tục, phím bước 5°, Esc trả về hướng trước lần kéo. */
  function ganKeoKxGoc() {
    keoKxGoc = null;
    const o = bangDc.querySelector<HTMLInputElement>('[data-kx-goc-o]');
    if (!o) return;
    let truoc = tt().kxYaw;
    const batDau = () => { twKxDa.dung(); truoc = tt().kxYaw; };
    o.addEventListener('pointerdown', batDau, true);
    o.addEventListener('focus', batDau);
    const k = ganKeo(o, {
      min: 0, max: 180, giaTri: tt().kxGoc, buoc: BUOC_PHIM_KX, nhan: 'Hướng đá trên lăng kính',
      chu: (v) => `${Math.round(v)}°`,
      onDoi(v) {
        const st = tt();
        twKxDa.dung();
        keoKx = true;
        // Đường ngắn theo chu kỳ 180° (thanh ở 180 và hướng 0 là một).
        let d = v - st.kxGoc;
        d = ((((d + 90) % 180) + 180) % 180) - 90;
        if (d) datKxYaw(st.kxYaw + d, false);
      },
      onBuong() {
        keoKx = false;
        ganKeoChi();
        capNhatThang();
      },
      onHuy() {
        keoKx = false;
        datKxYaw(truoc);
        ganKeoChi();
        capNhatThang();
        bao(HUY);
      },
    });
    keoKxGoc = k;
    keoBang.push(k);
  }
  function datChi(v: number) {
    const st = tt();
    st.chi = Math.round(Math.min(THANG.max, Math.max(THANG.min, v)) * 1000) / 1000;
    capNhatThang();
  }
  /** Gắn (lại) thanh kéo sợi chỉ; gọi lại khi vạch đích đổi (xoay đá, kính phân cực). */
  function ganKeoChi() {
    const o = bangDc.querySelector<HTMLInputElement>('[data-chi-o]');
    if (keoChi) {
      const cu = keoChi;
      cu.huy();
      keoBang = keoBang.filter((k) => k !== cu);
      keoChi = null;
    }
    if (!o) return;
    const rong = o.getBoundingClientRect().width || 300;
    // Vùng hút: 8 px (chuột), 16 px (cảm ứng), đổi ra đơn vị chiết suất.
    const banKinh = ((thoCung.matches ? 16 : 8) * (THANG.max - THANG.min)) / rong;
    if (!o.dataset.ganTruoc) {
      o.dataset.ganTruoc = '1';
      o.addEventListener('pointerdown', () => { chiTruoc = tt().chi; }, true);
      o.addEventListener('focus', () => { chiTruoc = tt().chi; });
    }
    keoChi = ganKeo(o, {
      min: THANG.min, max: THANG.max, giaTri: tt().chi, buoc: 0.001, buocVua: 0.01, nhan: 'Sợi chỉ khúc xạ kế',
      bam: vachDich(), banKinhBam: banKinh,
      chu: (v) => `${soViet(v, 3)}, ${vungChi(v)}`,
      onDoi(v) {
        // #8: kéo sợi chỉ thì thị kính chuyển từ toàn thang sang cửa sổ phóng quanh sợi chỉ; đang kéo: không damp.
        keoKx = true;
        doiTangKx(tt(), true);
        datChi(v);
      },
      onBuong() {
        keoKx = false;
        if (!tuGhiKhiTrung()) capNhatThiKinh();
      },
      onHuy() {
        keoKx = false;
        datChi(chiTruoc);
        bao(HUY);
      },
    });
    keoBang.push(keoChi);
  }
  /** Vùng của sợi chỉ theo đúng mặt cắt đang vẽ. */
  const vungChi = (v: number) => {
    const qs = tt().ca.quanSat;
    if (!qs.ri) return '';
    const kq = tinhKhucXa(tt());
    if (kq.am) return 'vùng tối';
    const m1 = kq.n[0], m2 = kq.so === 2 ? kq.n[1] : kq.n[0];
    return v >= m2 ? 'vùng tối' : v >= m1 ? 'vùng nửa tối' : 'vùng sáng';
  };
  /** Buông tay đúng vạch (đã hút): ghi chiết suất và lưỡng chiết cùng lúc (đo điểm: chỉ chiết suất). */
  function tuGhiKhiTrung(): boolean {
    const st = tt();
    const dich = vachDich();
    if (!dich.length || st.ghi.has('chietSuat')) return false;
    const trung = dich.find((v) => Math.abs(st.chi - v) < 0.0006);
    if (trung === undefined) return false;
    datChi(trung);
    if (!duChenh(st)) {
      // Vạch của đá đơn trục còn dịch theo hướng: chưa ghi; người chơi tự xoay đá đọc lại (không đọc hộ).
      bao(CHUA_DU_HUONG);
      return false;
    }
    phatAm('chiKhop');
    canh.khoanhKhac?.('cham');
    ghi(doDiem(st.ca) ? ['chietSuat'] : ['chietSuat', 'luongChiet']);
    capNhatThang();
    return true;
  }
  function docVach() {
    const st = tt();
    const dich = vachDich();
    if (!dich.length) return;
    const tien = bangDc.querySelector('[data-tien]');
    const noi = (t: string) => { if (tien) tien.textContent = t; bao(t); };
    const otl = dich[0] === THANG.max && st.ca.quanSat.ri && 'otl' in st.ca.quanSat.ri;
    const gan = dich.find((v) => Math.abs(st.chi - v) <= (otl ? 0.005 : KHOP_CHI));
    if (gan === undefined) {
      noi(otl ? 'Sợi chỉ chưa ở vạch bóng. Kéo hết thang rồi đọc lại.' : 'Sợi chỉ chưa ở vạch bóng.');
      return;
    }
    doiTangKx(st, true);
    datChi(gan);
    keoChi?.datGiaTri(st.chi);
    if (!tuGhiKhiTrung() && st.ghi.has('chietSuat')) noi('Dòng này đã có trong sổ.');
  }

  function capNhatThang() {
    const st = tt();
    const qs = st.ca.quanSat;
    const p = (v: number) => (v - THANG.min) / (THANG.max - THANG.min);
    const truong = bangDc.querySelector<HTMLElement>('[data-truong]');
    if (!truong || !qs.ri) return;
    const kq = tinhKhucXa(st);
    let mep = 0, mep2 = 0;
    if (kq.am) truong.dataset.otl = '';
    else {
      delete truong.dataset.otl;
      mep = p(kq.n[0]);
      mep2 = p(kq.so === 2 ? kq.n[1] : kq.n[0]);
    }
    truong.style.setProperty('--mep', String(mep));
    truong.style.setProperty('--mep2', String(mep2));
    truong.style.setProperty('--chi', String(p(st.chi)));
    const out = bangDc.querySelector('[data-so-chi]');
    if (out) out.textContent = soViet(st.chi, 3);
    const tien = bangDc.querySelector('[data-tien]');
    const tren = vachDich().some((v) => Math.abs(st.chi - v) < 0.0006);
    if (tien) tien.textContent = st.ghi.has('chietSuat') ? 'Đã ghi.' : tren && !duChenh(st) ? CHUA_DU_HUONG : 'Chưa ở vạch bóng. Buông tay đúng vạch sẽ tự ghi.';
    capNhatThiKinh();
  }

  function dieuKhienChatLong() {
    const st = tt();
    const ds = tao('ul', { class: 'bt-coc', 'aria-label': 'Thả vào chất lỏng' });
    dc.chatLong.danhSach.forEach((c, i) => {
      const ma = `chatLong-${i}` as MaPhepDo;
      const nut = tao('button', { type: 'button', class: 'pkd-nut', 'aria-label': `Thả vào chất lỏng ${soViet(c.tyTrong)}` }, soViet(c.tyTrong),
        st.ghi.has(ma) ? tao('span', { class: 'pkd-ghi', 'aria-hidden': 'true' }, ' ✓') : '');
      nut.addEventListener('click', async () => {
        const truoc = tt();
        if (truoc.dangTha || truoc.xong || nut.getAttribute('aria-disabled') === 'true') return;
        const ttr = truoc.ca.quanSat.tyTrong;
        truoc.dangTha = true;
        ds.setAttribute('aria-busy', 'true');
        const cacNut = [...ds.querySelectorAll<HTMLButtonElement>('button')];
        cacNut.forEach((b) => b.setAttribute('aria-disabled', 'true'));
        let daXong = false;
        try {
          daXong = await canh.thaChatLong(i, ttr === null ? 'lo-lung' : noiChim(ttr, c.tyTrong, dc.chatLong.dungSai), () => phatAm('chatLong'),
            ttr === null ? undefined : Math.abs(ttr - c.tyTrong));
        } catch {
          // Cảnh lỗi giữa cú thả: không ghi, nhưng vẫn mở khoá để người chơi còn kết luận được.
        } finally {
          truoc.dangTha = false;
          ds.removeAttribute('aria-busy');
          cacNut.forEach((b) => b.removeAttribute('aria-disabled'));
        }
        // Kết quả của mẫu cũ không ghi sang mẫu sau; cú thả bị huỷ (mất context) thì không ghi.
        if (!daXong || s !== truoc || truoc.xong) return;
        ghi([ma]);
        if (truoc.ghi.has(ma) && !nut.querySelector('.pkd-ghi')) nut.append(tao('span', { class: 'pkd-ghi', 'aria-hidden': 'true' }, ' ✓'));
      });
      ds.append(tao('li', {}, nut));
    });
    // Quyết định 9: bài chưa có chiết suất chất lỏng thì hình khúc xạ trong lọ (cảnh 3D) chỉ là minh hoạ.
    const minhHoa = dc.chatLong.danhSach.some((_, i) => canh.khucXaMinhHoa?.(i));
    return minhHoa ? [ds, tao('p', { class: 'bt-tien' }, 'Hình khúc xạ trong lọ chỉ minh hoạ.')] : [ds];
  }

  // Đèn UV: hai nút sóng, mỗi lúc chỉ bật một.
  function dieuKhienUv() {
    const st = tt();
    const SONG: [SongUV, string][] = [['dai', 'Sóng dài'], ['ngan', 'Sóng ngắn']];
    const hang = tao('p', { class: 'bt-hang bt-song', role: 'group', 'aria-label': 'Đèn UV' });
    hang.append(...SONG.map(([song, ten]) => {
      const b = tao('button', { type: 'button', class: 'pkd-nut', 'data-song': song, 'aria-pressed': String(st.songUv === song) }, ten);
      b.addEventListener('click', () => bamSong(song));
      return b;
    }));
    return [hang];
  }
  function capNhatUv() {
    const st = tt();
    bangDc.querySelectorAll<HTMLButtonElement>('[data-song]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.song === st.songUv)));
    const tien = bangDc.querySelector('[data-tien]');
    if (tien && st.dungCu === 'uv') tien.textContent = st.songUv && phepDoSong(st.songUv).some((m) => st.ghi.has(m)) ? 'Đã ghi.' : '';
  }
  function ghiUv(st: TT, song: SongUV) {
    if (s !== st || st.xong) return;
    const duoc = phepDoGhiDuoc(st.ca, 'uv', dc);
    const moi = ghi(phepDoSong(song).filter((m) => duoc.includes(m)));
    if (!moi && st.dungCu === 'uv' && st.songUv === song) bao('Dòng này đã có trong sổ.');
    capNhatUv();
  }
  function xaUv() {
    clearTimeout(henUv);
    const c = uvCho;
    uvCho = null;
    if (c) ghiUv(c.st, c.song);
  }
  function bamSong(song: SongUV) {
    const st = tt();
    const bat = st.songUv !== song;
    xaUv();
    st.songUv = bat ? song : null;
    if (bat) {
      st.pqUv = mauUvCanh(st.ca, song);
      canh.datUv(true, st.pqUv, song);
      canh.khoanhKhac?.('uv');
      phatAm('den');
      sanKhau.dataset.uv = 'bat';
      sanKhau.dataset.song = song;
      uvCho = { st, song };
      henUv = window.setTimeout(xaUv, giam() ? 0 : 700);
    } else {
      canh.datUv(false, st.pqUv, song);
      phatAm('denTat');
      delete sanKhau.dataset.uv;
      delete sanKhau.dataset.song;
    }
    capNhatUv();
  }

  // ---------- Khung tròn kính lúp co về đúng cỡ khi máy quay chui qua thấu kính (A8 'qua-kinh') ----------
  let henQuaKinh = 0;
  function quaKinh(ms: number) {
    clearTimeout(henQuaKinh);
    sanKhau.style.setProperty('--lup-ms', `${giam() ? 0 : Math.max(0, Math.round(ms))}ms`);
    sanKhau.dataset.quaKinh = 'co';
  }
  /** Chọn kính lúp: cảnh 3D báo 'qua-kinh' khi máy quay qua thấu kính; cảnh 2D (hay cảnh không báo) co ngay. */
  function choQuaKinh(ma: MaDungCu | null) {
    clearTimeout(henQuaKinh);
    delete sanKhau.dataset.quaKinh;
    if (ma !== 'kinh-lup') return;
    if (sanKhau.dataset.kieu !== '3d' || giam()) { quaKinh(giam() ? 0 : 300); return; }
    henQuaKinh = window.setTimeout(() => quaKinh(300), 900); // dự phòng khi cảnh không báo
  }

  // ---------- Hai ngón trên kính lúp (cảnh 3D, màn cảm ứng; tuong-tac.ts báo, UI đổi rồi đẩy xuống cảnh) ----------
  function haiNgon(c: HaiNgonCanh) {
    const st = s;
    if (!st || st.dungCu !== 'kinh-lup' || st.xong && !st.buocNguonGoc) return;
    if (c.pha === 'bat-dau') {
      // Ngón thứ hai chạm: lần kéo xoay một ngón đang chạy bị huỷ (đá về góc trước lần kéo), bộ kéo gắn lại.
      clearTimeout(henGhi);
      if (dangKeo && st.keoTruoc) traVe(st.keoTruoc);
      dangKeo = false;
      sanKhau.dataset.keo = '';
      st.keoTruoc = null;
      ganKeoSan('kinh-lup');
      st.hoanTac = anhXoay(); // "Đặt lại" trả về trước lần chụm
      st.netTruocLan = st.net;
      netHaiNgon = st.net;
      capNhatNutTra();
      return;
    }
    if (c.pha === 'doi') {
      if (c.tiLe > 0 && c.tiLe !== 1) {
        st.phong = Math.min(2.5, Math.max(1, st.phong * c.tiLe));
        bangDc.querySelector('[data-so-phong]')?.replaceChildren(`${soViet(st.phong, 1)}×`);
        keoBang[1]?.datGiaTri(st.phong);
        canh.datPhong(st.phong);
      }
      if (c.dy) {
        netHaiNgon = Math.min(100, Math.max(0, netHaiNgon + c.dy * NET_MOI_PX));
        datNet(netHaiNgon);
        keoBang[0]?.datGiaTri(st.net);
      }
      return;
    }
    // Nhấc ngón: như lăn chuột, ghi sau một nhịp nếu đã thấy bao thể.
    clearTimeout(henGhi);
    henGhi = window.setTimeout(() => {
      if (s !== st) return;
      buongTay();
    }, 400);
  }

  // ---------- Kéo trên sân khấu để xoay (ganKeo, P11) ----------
  function ganKeoSan(ma: MaDungCu | null) {
    keoSan?.huy();
    keoSan = null;
    khungCanh.tabIndex = ma ? 0 : -1;
    if (!ma) return;
    keoSan = ganKeo(khungCanh, {
      min: 0, max: 360, giaTri: goc360(tt().yaw), vong: true, buoc: 5, nhan: 'Xoay mẫu', kieu: 'tuong-doi', truc: 'x',
      // Quán tính khi buông (tự tắt khi giảm chuyển động, trong ganKeo); tắt hẳn dưới 1 s. Ghi sổ sau khi đá dừng.
      doNhay: DO_MOI_PX, ganAria: false, quanTinh: true, tauGiam: TAU_XOAY,
      onDoi(v) {
        const st = tt();
        if (dangKeo) daDoiKeo = true;
        if (!st.keoTruoc) {
          // Bấm phím mũi tên (không qua pointerdown): mốc huỷ là trạng thái trước phím đầu.
          st.keoTruoc = anhXoay();
          st.hoanTac = st.keoTruoc;
          capNhatNutTra();
        }
        doiGoc(chuanGoc(v - goc360(st.yaw)));
      },
      onBuong() {
        const st = tt();
        dangKeo = false;
        sanKhau.dataset.keo = '';
        st.keoTruoc = null;
        buongTay();
        capNhatNutTra();
      },
      onHuy() {
        const st = tt();
        dangKeo = false;
        sanKhau.dataset.keo = '';
        const k = st.keoTruoc;
        st.keoTruoc = null;
        st.hoanTac = null;
        clearTimeout(henGhi);
        if (k) traVe(k);
        capNhatNutTra();
        bao(HUY);
      },
    });
  }
  khungCanh.addEventListener('pointerdown', (e) => {
    if (!s) return;
    lanDuoc = true;
    vuaBamCanh = true;
    if (e.button !== 0 || !s.dungCu || !XOAY.includes(s.dungCu) || s.dangTha) return;
    clearTimeout(henGhi); // lần lăn trước đang chờ ghi: kéo mới là thao tác kế tiếp
    s.netTruocLan = null;
    s.keoTruoc = anhXoay();
    s.hoanTac = s.keoTruoc;
    dangKeo = true;
    daDoiKeo = false;
    sanKhau.dataset.keo = 'co';
    capNhatNutTra();
  }, true);
  // Bấm mà không kéo (ganKeo không gọi onBuong): nhả chuột vẫn phải thoát trạng thái đang kéo.
  const nhaTay = () => {
    if (!dangKeo || !s) return;
    // Đã kéo thật: ganKeo sẽ gọi onBuong (sau quán tính) hay onHuy; chỉ đổi con trỏ, giữ mốc huỷ tới lúc đá dừng.
    if (daDoiKeo) { sanKhau.dataset.keo = ''; return; }
    window.setTimeout(() => {
      if (!dangKeo || !s || daDoiKeo) return;
      dangKeo = false;
      sanKhau.dataset.keo = '';
      s.keoTruoc = null;
      capNhatNutTra();
    }, 200); // sau thời gian hút vạch của ganKeo (150 ms)
  };
  window.addEventListener('pointerup', nhaTay);
  window.addEventListener('pointercancel', nhaTay);
  document.addEventListener('focusin', () => { vuaBamCanh = false; });
  khungCanh.addEventListener('pointerleave', () => { if (!dangKeo) lanDuoc = false; });
  // #18: rê chuột trên sân khấu kính lúp = thị sai giữa các lớp bao thể (cảnh 3D; giảm chuyển động thì cảnh tự bỏ qua).
  khungCanh.addEventListener('pointermove', (e) => {
    if (!s || s.dungCu !== 'kinh-lup' || !canh.datThiSai) return;
    const r = khungCanh.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    const y = Math.max(-1, Math.min(1, 1 - ((e.clientY - r.top) / r.height) * 2));
    canh.datThiSai(x, y);
  });
  khungCanh.addEventListener('pointerleave', () => { if (s?.dungCu === 'kinh-lup') canh.datThiSai?.(0, 0); });
  // Lăn chuột trên khung khi đang soi kính lúp = vặn núm lấy nét.
  khungCanh.addEventListener('wheel', (e) => {
    if (!s || !lanDuoc || dangKeo || s.dungCu !== 'kinh-lup') return;
    e.preventDefault();
    const st = s;
    if (st.netTruocLan === null) {
      st.netTruocLan = st.net;
      st.hoanTac = anhXoay();
      capNhatNutTra();
    }
    datNet(st.net + (e.deltaY < 0 ? 1 : -1) * (Math.abs(e.deltaY) > 40 ? 3 : 1));
    keoBang[0]?.datGiaTri(st.net);
    phatAm('nut');
    clearTimeout(henGhi);
    henGhi = window.setTimeout(() => {
      if (s !== st) return;
      buongTay();
    }, 400);
  }, { passive: false });

  // Esc: huỷ thao tác đang dở (lăn chuột); khi rảnh thì cất dụng cụ. Bỏ qua khi bộ kéo hay hộp thoại đã xử lý.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !s || khu.hidden || e.defaultPrevented || document.querySelector('dialog[open]')) return;
    const st = s;
    if (dangKeo) return; // ganKeo tự huỷ lần kéo
    if (st.netTruocLan !== null && st.dungCu === 'kinh-lup') {
      clearTimeout(henGhi);
      const n = st.netTruocLan;
      st.netTruocLan = null;
      st.hoanTac = null;
      datNet(n);
      keoBang[0]?.datGiaTri(n);
      capNhatNutTra();
      bao(HUY);
      return;
    }
    const a = document.activeElement;
    const trongKhu = a instanceof HTMLElement && (khu.contains(a) || (a === document.body && vuaBamCanh));
    if (!st.dungCu || st.dangTha || !trongKhu) return;
    const ma = st.dungCu;
    const trongBang = bangDc.contains(a) || a === khungCanh;
    chonDungCu(null);
    if (trongBang || !a.isConnected) giaEl.querySelector<HTMLElement>(`[data-ma="${ma}"]`)?.focus();
    bao(`Đã cất ${thuong(GIA_DUNG_CU.find((g) => g.ma === ma)!.ten)}.`);
  });

  // Nút "Rời mắt khỏi thị kính" (P9): cất dụng cụ như Esc, trả focus về giá dụng cụ.
  sanKhau.addEventListener('thi-kinh:roi', () => {
    thiKinhMo = null;
    thiKinhGl(null);
    const st = s;
    if (!st?.dungCu || st.dangTha) return;
    const ma = st.dungCu;
    chonDungCu(null);
    giaEl.querySelector<HTMLElement>(`[data-ma="${ma}"]`)?.focus();
  });

  // ---------- Sổ ghi: chỉ kết quả đo, dòng mới nhất lên đầu ----------
  function veSo() {
    const st = tt();
    const ds = sapSo(st.thuTu, st.ghi, st.phu);
    if (!ds.length) {
      soGhi.replaceChildren(tao('li', { class: 'bt-so-trong' }, 'Chưa có dòng nào. Đo xong sẽ tự ghi vào đây.'));
      return;
    }
    soGhi.replaceChildren(...ds.reverse().map((x) => tao('li', x.phu ? { 'data-phu': '' } : {}, x.chu)));
    ganTu(soGhi);
  }

  /** Dòng của tủ dụng cụ phụ: thay dòng cũ của cùng dụng cụ, giữ chỗ trong sổ. Không đụng nghi vấn, bảng số, điểm. */
  function ghiPhu(ma: MaTuPhu, dong: string): boolean {
    const st = s;
    if (!st || st.xong) return false;
    const cu = st.phu.get(ma);
    if (cu?.chu === dong) return true;
    st.phu.set(ma, { chu: dong, sau: cu?.sau ?? st.thuTu.length });
    tuPhu.danhDauGhi(ma, true);
    luuNgay();
    phatAm('ghiSo', 150);
    veSo();
    const li = [...soGhi.children].find((x) => x.textContent === dong);
    li?.animate?.(giam() ? [] : [{ background: 'color-mix(in oklab, var(--vang) 45%, transparent)' }, { background: 'transparent' }], 1200);
    bao(`Đã ghi: ${dong}`);
    return true;
  }

  // ---------- Nghi vấn: Chọn / Loại (người chơi tự gạch), bảng số tham chiếu ----------
  /** v8 GD-3: tên trên thẻ nghi vấn, có tên Việt thì thêm dòng nhỏ bên dưới (kiểu ở ca-kiem-dinh.astro). */
  function tenThe(d: DaGame): HTMLElement {
    const t = tenHaiDong(d);
    const ten = tao('span', { class: 'bt-nv-ten' }, t.chinh);
    return t.phu ? tao('span', { class: 'bt-nv-chu' }, ten, tao('span', { class: 'bt-nv-viet' }, t.phu)) : ten;
  }
  function veNghiVan() {
    const st = tt();
    const a = document.activeElement;
    const giu = a instanceof HTMLElement && nghiVanEl.contains(a)
      ? { slug: a.closest<HTMLElement>('[data-slug]')?.dataset.slug, vai: a.dataset.vai } : null;
    const khoa = st.xong || st.buocNguonGoc;
    nghiVanEl.replaceChildren(...st.ca.nghiVan.map((d, i) => {
      const sai = st.doanSai.includes(d.slug);
      const loai = sai || st.loaiTay.has(d.slug);
      const li = tao('li', { class: 'bt-nv', 'data-slug': d.slug, ...(loai ? { 'data-loai': '' } : {}), ...(st.chon === d.slug ? { 'data-chon': '' } : {}) });
      const chon = tao('button', { type: 'button', class: 'pkd-nut bt-chon', 'data-so': String(i + 1), 'data-vai': 'chon', 'aria-pressed': String(st.chon === d.slug) },
        tao('span', { class: 'pkd-so', 'aria-hidden': 'true' }, String(i + 1)), tenThe(d),
        tao('span', { class: 'visually-hidden' }, loai ? ', đã loại' : ''));
      const nutLoai = tao('button', { type: 'button', class: 'bt-loai', 'data-vai': 'loai', 'aria-pressed': String(loai) },
        'Loại', tao('span', { class: 'visually-hidden' }, ` ${d.ten}`));
      if (khoa || sai) {
        chon.setAttribute('aria-disabled', 'true');
        nutLoai.setAttribute('aria-disabled', 'true');
      }
      chon.addEventListener('click', () => {
        if (chon.getAttribute('aria-disabled') !== 'true') chonThe(d.slug);
      });
      nutLoai.addEventListener('click', () => {
        if (nutLoai.getAttribute('aria-disabled') !== 'true') batLoai(d.slug);
      });
      li.append(chon, nutLoai);
      return li;
    }));
    if (giu?.slug) nghiVanEl.querySelector<HTMLElement>(`[data-slug="${giu.slug}"] [data-vai="${giu.vai ?? 'chon'}"]`)?.focus();
    veBangSo();
    veDongDau();
  }
  // Trên thẻ: Delete hoặc x bật tắt Loại (như ghi nháp).
  nghiVanEl.addEventListener('keydown', (e) => {
    if ((e.key !== 'Delete' && e.key !== 'x' && e.key !== 'X') || e.altKey || e.ctrlKey || e.metaKey) return;
    const li = (e.target as HTMLElement).closest<HTMLElement>('[data-slug]');
    if (!li || !s || s.xong || s.buocNguonGoc || s.doanSai.includes(li.dataset.slug!)) return;
    e.preventDefault();
    batLoai(li.dataset.slug!);
  });

  function batLoai(slug: string) {
    const st = tt();
    if (st.loaiTay.has(slug)) st.loaiTay.delete(slug);
    else {
      st.loaiTay.add(slug);
      if (st.chon === slug) st.chon = null;
    }
    veNghiVan();
    const d = st.ca.nghiVan.find((x) => x.slug === slug)!;
    bao(st.loaiTay.has(slug) ? `Đã loại ${d.ten}.` : `Bỏ loại ${d.ten}.`);
    luuNgay();
    buoc('loai', slug);
  }
  function chonThe(slug: string) {
    const st = tt();
    st.chon = st.chon === slug ? null : slug;
    if (st.chon) st.loaiTay.delete(slug);
    veNghiVan();
    buoc('chon-nghi-van', slug);
  }
  /** Nút dính đáy "Đóng dấu: X" chốt kết luận (review B-6). v7 GD-7: sổ trống thì "Đóng dấu khi chưa đo: X" + một dòng. */
  function veDongDau() {
    const st = tt();
    const d = st.chon ? st.ca.nghiVan.find((x) => x.slug === st.chon) : null;
    dongDauEl.hidden = st.xong || st.buocNguonGoc;
    const nhan = nhanDongDau(d?.ten ?? null, st.thuTu.length, st.cheDo === 'tap');
    const nut = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh bt-nut-dau', ...(d ? {} : { 'aria-disabled': 'true' }),
      ...(nhan.dong ? { 'aria-describedby': 'bt-dau-chua-do' } : {}) }, nhan.nut);
    nut.addEventListener('click', () => {
      const x = s?.chon ? s.ca.nghiVan.find((y) => y.slug === s!.chon) : null;
      if (x && nut.getAttribute('aria-disabled') !== 'true') {
        buoc('dong-dau', x.slug);
        ketLuan(x);
      }
    });
    const focus = dongDauEl.contains(document.activeElement);
    dongDauEl.replaceChildren(...(nhan.dong ? [tao('p', { class: 'bt-dau-chua-do', id: 'bt-dau-chua-do' }, nhan.dong)] : []), nut);
    if (focus) nut.focus();
  }

  /**
   * Bảng số: hàng Mẫu (kết quả đo) + số trong bài của nghi vấn đang chọn; chỉ cột của kênh đã đo; không tô màu, không
   * ký hiệu khớp. Chỉ một nghi vấn mỗi lúc (góp ý chủ dự án 2026-12-07): bảng cả bốn đá làm một lần đo là lọc ngay.
   */
  function veBangSo() {
    const st = tt();
    const cot = [...new Set(st.thuTu.map(cotCua).filter((c): c is string => !!c && c in TEN_COT))];
    if (!cot.length || st.xong) {
      bangSoEl.hidden = true;
      bangSoEl.replaceChildren();
      return;
    }
    const maCua = (c: string) => st.thuTu.find((m) => cotCua(m) === c)!;
    const dangChon = st.chon ? st.ca.nghiVan.find((d) => d.slug === st.chon) ?? null : null;
    const bang = tao('table', { class: 'bt-bang-so' },
      tao('caption', { class: 'visually-hidden' }, 'Số đo của mẫu và số liệu trong bài của nghi vấn đang chọn'),
      tao('thead', {}, tao('tr', {}, tao('th', { scope: 'col' }, 'Đá'), ...cot.map((c) => tao('th', { scope: 'col', 'data-cot': c }, TEN_COT[c])))),
      tao('tbody', {},
        tao('tr', { class: 'bt-hang-mau' }, tao('th', { scope: 'row' }, 'Mẫu'), ...cot.map((c) => tao('td', {}, giaTriMau(c, st.thuTu, st.ca.quanSat, dc)))),
        ...(dangChon
          ? [tao('tr', {}, tao('th', { scope: 'row' }, dangChon.ten), ...cot.map((c) => tao('td', {}, oNghiVan(dangChon, maCua(c)))))]
          : [tao('tr', { class: 'bt-hang-goi-y' }, tao('td', { colspan: String(cot.length + 1) }, 'Chọn một nghi vấn để xem số trong bài.'))])));
    bangSoEl.hidden = false;
    bangSoEl.replaceChildren(tao('div', { class: 'bt-cuon', tabindex: '0', role: 'region', 'aria-label': 'Bảng số, cuộn ngang được' }, bang));
    ganTieuDePhanCuc(bangSoEl);
    ganTu(bangSoEl);
  }

  // ---------- Kết luận, điểm ----------
  function ghiCa(dungLoai: boolean, diem: number) {
    const st = tt();
    if (st.cheDo !== 'thuong') return;
    const td = tienDo();
    td.tong++;
    if (dungLoai) {
      td.dung++;
      td.diem += diem;
    }
    // Chuỗi chỉ hiển thị ở trang chọn chế độ (không cộng điểm, review B-5); sai nguồn gốc không về 0 (B-14).
    if (dungLoai && !st.doanSai.length) {
      td.chuoi++;
      td.chuoiCao = Math.max(td.chuoiCao, td.chuoi);
    } else if (!dungLoai) td.chuoi = 0;
    ghiTienDo('kiemDinh', td);
    veBangDiem(bangDiem, td);
  }

  /** Bấm giữa lúc mẫu đang chìm trong chất lỏng: báo thay cho im lặng. */
  const baoDangTha = () => bao('Mẫu đang trong chất lỏng. Chờ mẫu dừng rồi bấm lại.');

  function ketLuan(d: DaGame) {
    const st = tt();
    if (st.dangTha) { baoDangTha(); return; }
    if (st.xong || st.buocNguonGoc) return;
    const dapAn = st.ca.dapAn;
    phanHoi.hidden = false;
    phanHoi.replaceChildren();
    st.chon = null;
    if (d.slug === dapAn.slug) {
      if (ghiVaoSo(st.cheDo)) ghiSoMau(dapAn.slug, 'nhan-ra');
      const diem = st.cheDo === 'thuong' ? diemLoai(st.doanSai.length, st.ca.kho) : 0;
      if (st.ca.dapAnNguonGoc === null) {
        ghiCa(true, diem);
        ketThuc('dung', diem);
        return;
      }
      // Bước hai: chỉ mở sau khi đúng loài, để không lộ loài nào có biến thể.
      st.buocNguonGoc = true;
      st.diemLoai = diem;
      veNghiVan();
      veBuocHai(true);
      luuNgay();
      return;
    }
    st.doanSai.push(d.slug);
    st.loaiTay.add(d.slug); // kết quả của lần chọn, không phải game giải hộ
    if (st.doanSai.length >= SAI_TOI_DA) {
      ghiCa(false, 0);
      ketThuc('sai', 0);
      return;
    }
    // Sai lần đầu: chỉ kết quả, không gợi ý dụng cụ, không link (v15-chot.md mục 1.2 d).
    // Gộp vào tiêu đề được focus: trình đọc màn hình đọc một lần, không chồng với vùng live.
    const tieuDe = tao('h3', { tabindex: '-1' }, `Sai: không phải ${d.ten}. Còn ${SAI_TOI_DA - st.doanSai.length} lần.`);
    phanHoi.append(tieuDe);
    veNghiVan();
    tieuDe.focus();
    luuNgay();
  }

  // ---------- Bước hai: nguồn gốc ----------
  function veBuocHai(focus: boolean) {
    const st = tt();
    const da = st.ca.dapAn;
    const dauHieu = bienTheChoiDuoc(da).map((b) => ({ ten: b.ten, chu: b.dauHieu.filter((x) => x.dungCu === 'kinhLup').map((x) => x.chuGoc).join(' ') }));
    const cauLab = [...new Set((da.nguonGoc?.bienThe ?? []).flatMap((b) => b.cauLab))];
    const h = tao('h3', { tabindex: '-1' }, `Đúng loài: ${da.ten}. Còn bước nguồn gốc.`);
    const diemChu = st.cheDo === 'thuong' ? `+${st.diemLoai} điểm loài. Đúng nguồn gốc +${DIEM_NGUON_GOC}. Chọn một lần.` : 'Chọn một lần.';
    const chiTiet = tao('details', { class: 'bt-dau-hieu-gap' }, tao('summary', {}, `Dấu hiệu theo bài ${da.ten}`),
      tao('ul', { class: 'bt-dau-hieu' }, ...dauHieu.map((b) => tao('li', {}, tao('strong', {}, `${b.ten}: `), b.chu))),
      ...(cauLab.length ? [tao('p', {}, 'Bài còn ghi:'), tao('ul', { class: 'bt-dau-hieu' }, ...cauLab.map((c) => tao('li', {}, c)))] : []));
    const nhac = tao('p', { class: 'bt-nhac', id: 'bt-nhac-ng', 'data-nhac-ng': '' }, NHAC_NG);
    const nhom = tao('div', { class: 'bt-nut-ng', role: 'group', 'aria-label': 'Kết luận nguồn gốc' },
      ...(['tu-nhien', 'tong-hop', 'xu-ly', 'gui-lab'] as KetLuanNguonGoc[]).map((x) => {
        const b = tao('button', { type: 'button', class: 'pkd-nut' + (x === 'gui-lab' ? ' bt-nut-lab' : ''), 'data-ng': x, 'aria-describedby': 'bt-nhac-ng' }, TEN_KET_LUAN_NG[x]);
        b.addEventListener('click', () => {
          if (b.getAttribute('aria-disabled') !== 'true') chonNguonGoc(x);
        });
        return b;
      }));
    const khoi = tao('div', { class: 'pkd-ket bt-buoc-hai' }, h, tao('p', {}, diemChu), chiTiet, nhac, nhom,
      tao('p', {}, 'Đọc ', tao('a', { href: BAI_NGUON_GOC }, 'Kiểm định 7'), '.'));
    phanHoi.hidden = false;
    phanHoi.replaceChildren(khoi);
    dongDauEl.hidden = true;
    // Dấu vết tổng hợp / xử lý chỉ hiện trên mẫu từ bước này (bước loài chỉ có bao thể tự nhiên).
    canh.datBaoThe(kieuHienThi(st.ca, true), kim3HuongCa(st.ca));
    if (st.dungCu === 'kinh-lup') {
      st.thayCuaSo = false;
      st.daXoay = 0;
      capNhatXoay();
    }
    capNhatBuocHai();
    if (focus) {
      h.focus();
      bao(NHAC_NG);
    }
  }

  function capNhatBuocHai() {
    const st = tt();
    if (!st.buocNguonGoc || st.xong) return;
    const duoc = st.ghi.has('dauVet');
    phanHoi.querySelectorAll<HTMLButtonElement>('[data-ng]').forEach((b) => {
      if (duoc) {
        b.removeAttribute('aria-disabled');
        b.removeAttribute('aria-describedby');
      } else {
        b.setAttribute('aria-disabled', 'true');
        b.setAttribute('aria-describedby', 'bt-nhac-ng');
      }
    });
    const nhac = phanHoi.querySelector<HTMLElement>('[data-nhac-ng]');
    if (nhac) nhac.hidden = duoc;
  }

  function chonNguonGoc(x: KetLuanNguonGoc) {
    const st = tt();
    if (st.dangTha && !st.xong) { baoDangTha(); return; }
    if (st.xong || !st.buocNguonGoc || !st.ghi.has('dauVet') || st.chonNguonGoc) return;
    st.chonNguonGoc = x;
    if (x === st.ca.dapAnNguonGoc) {
      const diem = st.cheDo === 'thuong' ? st.diemLoai + DIEM_NGUON_GOC : 0;
      if (ghiVaoSo(st.cheDo)) ghiSoMau(st.ca.dapAn.slug, 'nguon-goc');
      ghiCa(true, diem);
      ketThuc(x === 'gui-lab' ? 'lab' : 'dung', diem);
    } else {
      // Sai nguồn gốc: giữ điểm loài, mất phần nguồn gốc, không về 0 chuỗi (review B-14).
      ghiCa(true, st.diemLoai);
      ketThuc('sai-ng', st.cheDo === 'thuong' ? st.diemLoai : 0);
    }
  }

  function ketThuc(ket: KetMau, diem: number) {
    const st = tt();
    st.xong = true;
    st.buocNguonGoc = false;
    clearTimeout(henGhi);
    clearTimeout(henUv);
    uvCho = null;
    const ca = st.ca;
    const dapAn = ca.dapAn;
    const dungLoai = ket !== 'sai';
    const thuong_ = st.cheDo === 'thuong';
    if (thuong_) {
      caTruc.push({
        da: dapAn, khach: ca.khachNoi, dung: ket === 'dung' || ket === 'lab', dungLoai, doanSai: st.doanSai.length,
        soDo: st.thuTu.length, toiThieu: ca.doKho, diem, nguonGoc: ca.dapAnNguonGoc, chonNguonGoc: st.chonNguonGoc,
        kenhTach: kenhNham(ca, dc, st.doanSai),
      });
    }
    // Lịch sử kiểm định (Sổ mẫu): mọi ca trừ ca tập, đo thử từ trang đá và ca luyện biết trước đáp án (v8 GD-1).
    let hoSo: string | null = null;
    if ((thuong_ || st.cheDo === 'lam-lai') && ca.hatGiong !== undefined) {
      const m: MauDaQua = {
        slug: dapAn.slug, ngay: Date.now(), ketQua: ket === 'sai' ? 'tra' : ket === 'sai-ng' ? 'sai' : 'dung', // tra = sai hai lần (như con dấu)
        soDo: st.thuTu.length, toiThieu: ca.doKho, diem, khachKhai: ca.khachNoi.slug, hinhThuc: ca.hinhThuc,
        hatGiong: ca.hatGiong,
      };
      if (ca.nguonEp) m.nguonEp = ca.nguonEp;
      if (ca.dapAnNguonGoc) m.nguonGoc = ca.dapAnNguonGoc;
      // v5 GD-9: vị trí mẫu để bacCaTruc gom ca trực; GD-10: mỏ của ca luyện mỏ.
      if (thuong_ && st.soCa >= 1 && st.soCa <= SO_MAU_CA) m.viTri = st.soCa;
      if (ca.mo) m.mo = ca.mo.slug;
      // v8 GD-1: ca luyện một đá (phaiCo) có điểm nhưng không vào chuỗi Bậc 2 (ghiMau bỏ viTri), link mở lại có &pc=.
      if (ca.phaiCo) m.phaiCo = ca.phaiCo;
      if (ca.nhomLuyen) m.nhom = ca.nhomLuyen; // GD-2: link mở lại có &nhom=
      // Hồ sơ mẫu vật: dòng sổ của mẫu, chỉ ghi ở đây (đã đóng dấu, đáp án đã lộ trên phiếu). Trước đó không ghi gì theo slug thật.
      const dongSo = dongSoTuBan(st.thuTu, st.ghi, st.phu);
      if (dongSo.length) { m.dongSo = dongSo; hoSo = urlHoSoCa(dapAn.slug); }
      ghiMau(m);
    }
    if (st.cheDo === 'tap') ghiCo('pkd-da-tap', 'xong');
    // Dấu trên phiếu (kết luận là một con dấu; sai chỉ là vết mực nhỏ ở lề, không nháy đỏ).
    const sai = ket === 'sai' || ket === 'sai-ng';
    phatAm(sai ? 'dauNhe' : 'dau', giam() ? 0 : 110);
    canh.khoanhKhac?.('dau');
    const dau = phieu.querySelector<HTMLElement>('[data-dau]');
    if (dau) {
      dau.hidden = false;
      dau.dataset.ket = sai ? 'tra' : ket;
      const gon = !sai && st.thuTu.length <= ca.doKho;
      dau.replaceChildren(ket === 'lab' ? `Chưa đủ căn cứ, gửi phòng lab: ${dapAn.ten}`
        : ket === 'dung' ? `Đã thẩm định: ${dapAn.ten}${st.chonNguonGoc ? `, ${thuong(TEN_KET_LUAN_NG[st.chonNguonGoc])}` : ''}`
        : ket === 'sai-ng' ? `${dapAn.ten}: sai nguồn gốc`
        : 'Trả mẫu, chưa kết luận',
      gon ? tao('small', { class: 'bt-gon' }, ' Giải gọn') : '');
      if (!giam() && !sai) dau.animate([{ scale: '1.25', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: 110, easing: 'ease-in' });
    }
    const hetCa = thuong_ && caTruc.length >= SO_MAU_CA;
    const khoi = taoManKet({
      ca, dc, thuTu: [...st.thuTu], doanSai: [...st.doanSai], loaiTay: [...st.loaiTay], ket, diem,
      thu: !thuong_, chonNguonGoc: st.chonNguonGoc,
      ...(hoSo ? { hoSo } : {}),
    }, {
      hetCa,
      tiep: () => {
        if (hetCa) {
          tongKet();
          return;
        }
        caMoi();
        phieu.querySelector<HTMLElement>('[data-tieu-de-ca]')?.focus();
      },
    });
    phanHoi.hidden = false;
    phanHoi.replaceChildren(khoi);
    ganTieuDePhanCuc(khoi);
    veNghiVan();
    // aria-live khi kết: chỉ tiêu đề (focus vào h3, không đọc lại bằng vùng live).
    khoi.querySelector<HTMLElement>('h3')?.focus();
    luuNgay();
  }

  /** Tổng kết sau năm mẫu; ca trực mới bắt đầu từ mẫu 1. */
  function tongKet() {
    const dung = caTruc.filter((d) => d.dung).length;
    const khoi = taoTongKet(caTruc, {
      moi: () => {
        caMoi();
        phieu.querySelector<HTMLElement>('[data-tieu-de-ca]')?.focus();
      },
    }, tienDoBac()); // v8 GD-5: một dòng tiến độ Bậc 2
    if (!khoi.querySelector(`a[href="${URL_SO_MAU}"]`)) khoi.append(tao('p', { class: 'bt-so-mau' }, tao('a', { href: URL_SO_MAU }, 'Sổ mẫu')));
    phanHoi.hidden = false;
    phanHoi.replaceChildren(khoi);
    khoi.querySelector<HTMLElement>('h3')?.focus();
    bao(`Đúng ${dung}/${caTruc.length} mẫu.`);
    caTruc = caTruc.slice(); // giữ tới khi mở ca mới
  }

  // ---------- Chế độ tập trung: vùng trong của cảnh, kiểm lớp HTML ----------
  /** Báo cảnh phần sân khấu bị nhãn trên và bảng điều khiển che, để mẫu nằm giữa phần còn lại. */
  function baoVungTrong() {
    const tren = theDc.hidden ? 0 : theDc.offsetTop + theDc.offsetHeight;
    // Bảng điều khiển nằm dưới sân khấu (không đè cảnh) thì không che gì.
    const duoi = bangDc.hidden || !sanKhau.contains(bangDc) ? 0 : sanKhau.clientHeight - bangDc.offsetTop;
    canh.datVungTrong?.({ tren, duoi: Math.max(0, duoi) });
    sanKhau.style.setProperty('--tren', `${Math.round(tren)}px`);
    sanKhau.style.setProperty('--duoi', `${Math.max(0, Math.round(duoi))}px`);
    kiemLopHtmlSau();
  }
  new ResizeObserver(() => baoVungTrong()).observe(bangDc);
  new ResizeObserver(() => {
    baoVungTrong();
    if (glKx || glHt) capNhatThiKinh(); // khung tròn của thị kính GL đổi theo cỡ sân khấu
  }).observe(sanKhau);

  let henKiem = 0;
  function kiemLopHtmlSau() {
    if (!debugTapTrung) return;
    clearTimeout(henKiem);
    henKiem = window.setTimeout(kiemLopHtml, 500); // sau khi máy quay chuyển cảnh xong (≤ 450 ms)
  }
  /** ?debug=tap-trung: phần tử HTML nào đang hiện trên sân khấu mà cắt hộp bao mẫu thì cảnh báo, vẽ khung đỏ. */
  function kiemLopHtml() {
    const hop = canh.hopBaoMau?.() ?? null;
    let khung = sanKhau.querySelector<HTMLElement>('.bt-debug-hop');
    if (!hop) {
      khung?.remove();
      return;
    }
    if (!khung) {
      khung = tao('div', { class: 'bt-debug-hop', 'aria-hidden': 'true' });
      sanKhau.append(khung);
    }
    Object.assign(khung.style, { left: `${hop.x}px`, top: `${hop.y}px`, width: `${hop.w}px`, height: `${hop.h}px` });
    const s0 = sanKhau.getBoundingClientRect();
    for (const el of sanKhau.children) {
      if (!(el instanceof HTMLElement) || el === khung || el.hidden) continue;
      if (el.matches('[data-canh], .bt-canh, .bt-kinh, [class*="thi-kinh"], [class*="tk-"], [data-thi-kinh]')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      const x = r.left - s0.left, y = r.top - s0.top;
      if (x < hop.x + hop.w && x + r.width > hop.x && y < hop.y + hop.h && y + r.height > hop.y) {
        console.warn('[tap-trung] lớp HTML cắt hộp bao mẫu:', el.className || el.tagName, { x, y, w: r.width, h: r.height }, hop);
      }
    }
  }
  if (debugTapTrung) Object.assign(window, { kiemLopHtml });

  // ---------- Bắt đầu ----------
  ganPhimSo(goc, khu, nghiVanEl, 6);
  if (!khoiPhucCa()) caMoi();
  // ?dc=<ma>: cầm sẵn dụng cụ (từ bài Kiểm định).
  const dcUrl = q.get('dc');
  if (dcUrl && GIA_DUNG_CU.some((g) => g.ma === dcUrl) && s && !s.xong) chonDungCu(dcUrl as MaDungCu);
  // 3D-Đ5: chỉ import cảnh bàn khi sân khấu gần màn hình, lần chạm/phím đầu, hoặc lúc rảnh; trước đó hình 2D.
  dangTai.hidden = true;
  if (hinhMuon === '3d') choGanMan(sanKhau, () => { if (hinhMuon === '3d') void dung3D(); });
}

/**
 * 3D-Đ5: gọi `lam` đúng một lần, khi điều kiện đầu tiên xảy ra: `khung` cách màn hình không quá một chiều cao
 * (IntersectionObserver, rootMargin 100%), lần chạm hay phím đầu, hoặc lúc trình duyệt rảnh sau 4 s.
 * `import()` trong dung3D để Vite (preload-helper) chèn modulepreload cho hai chunk three ngay lúc đó.
 */
export function choGanMan(khung: Element, lam: () => void) {
  let xong = false;
  const huy: (() => void)[] = [];
  const chay = () => {
    if (xong) return;
    xong = true;
    for (const h of huy) h();
    lam();
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ds) => { if (ds.some((d) => d.isIntersecting)) chay(); }, { rootMargin: '100% 0px' });
    io.observe(khung);
    huy.push(() => io.disconnect());
  }
  const suKien = ['pointerdown', 'keydown'] as const;
  for (const ten of suKien) window.addEventListener(ten, chay, { capture: true, passive: true });
  huy.push(() => { for (const ten of suKien) window.removeEventListener(ten, chay, { capture: true }); });
  let idRanh = 0;
  const hen = window.setTimeout(() => {
    if ('requestIdleCallback' in window) idRanh = window.requestIdleCallback(chay, { timeout: 1000 });
    else chay();
  }, 4000);
  huy.push(() => {
    window.clearTimeout(hen);
    if (idRanh && 'cancelIdleCallback' in window) window.cancelIdleCallback(idRanh);
  });
}

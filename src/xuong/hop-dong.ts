// Hợp đồng kiểu của Xưởng dụng cụ (docs/lab/ke-hoach.md mục 1, docs/lab/xuong-hop-dong.md).
// Thuần TS, không import three.js: trang mục và trang dụng cụ đều đọc được mà không kéo 3D theo.
// Số đo chỉ lấy từ dữ liệu game (DaGame, DungCu); không có bảng số riêng ở đây.
import { bienTheChoiDuoc, type DaGame, type DungCu } from '../game/kiem-dinh.ts';

/** Mã dụng cụ = phần <ma> của URL /phong-kiem-dinh/xuong/<ma>/ và tên file src/xuong/dung-cu/<ma>.ts. */
export type MaXuong =
  // X1: trùng MaDungCu của src/game/ban.ts
  | 'kinh-lup' | 'khuc-xa-ke' | 'phan-cuc' | 'luong-sac' | 'chat-long' | 'uv'
  // X2
  | 'can-thuy-tinh' | 'can-carat'
  // X3
  | 'quang-pho' | 'chelsea'
  // X4
  | 'hien-vi' | 'thu-kim-cuong' | 'so-mau' | 'do-cung'
  // Hai bàn (mục 2)
  | 'phan-loai' | 'phan-cap';

/** Nhóm theo câu hỏi ở trang mục (ux-xuong.md). 'ban' = hai bàn phân loại, phân cấp, xếp riêng dưới bốn nhóm. */
export type NhomXuong = 'nhin' | 'anh-sang' | 'nang-nhe' | 'mau-phat-quang' | 'ban';

export const TEN_NHOM: Record<NhomXuong, string> = {
  nhin: 'Nhìn',
  'anh-sang': 'Ánh sáng đi qua đá',
  'nang-nhe': 'Nặng nhẹ, kích thước',
  'mau-phat-quang': 'Màu và phát quang',
  ban: 'Phân loại và phân cấp',
};

export type ThongTinDungCu = {
  ma: MaXuong;
  ten: string;
  nhom: NhomXuong;
  /** Một câu "cho biết gì" dưới thẻ ở trang mục. */
  choBiet: string;
  /** Số bước trong loạt bài Kiểm định (1–7), hiện nhỏ ở góc thẻ; không có = không thuộc loạt. */
  buoc?: number;
  /** Bài để link ("Đọc bài …"). Xưởng không in nguồn, chỉ link bài. */
  bai: { ten: string; href: string };
  /** true = có lớp 3D (three.js tải lười). Mọi dụng cụ vẫn phải chạy 2D trước. */
  can3d: boolean;
  /** Đá này có số đo cho dụng cụ không. false = làm mờ, ghi "Bài chưa ghi … cho đá này". */
  canDuLieu(d: DaGame): boolean;
  /**
   * true = chưa lên trang mục (thẻ "Sắp có", không link) dù có dữ liệu: còn chờ nguồn hoặc chờ đợt khác
   * (ke-hoach.md mục 5). Ngoài cờ này, thẻ chỉ có link khi coTrenMuc() đúng.
   */
  sapCo?: boolean;
  /** true = dụng cụ có khay mẫu riêng lấy từ bài (vd. bút thử kim cương), không cần ≥ 3 đá trong dữ liệu để lên trang mục. */
  khayRieng?: boolean;
};

/** Dữ liệu Xưởng đọc từ /phong-kiem-dinh/du-lieu-ban.json (hoặc bản đầy đủ du-lieu.json), xem nap.ts. */
export type DuLieuXuong = {
  phienBan: number;
  taoLuc: string;
  dungCu: DungCu;
  da: DaGame[];
  /** Tra nhanh theo slug, nap.ts dựng sẵn. */
  theoSlug: Map<string, DaGame>;
  /** true = bản đầy đủ du-lieu.json (có kiemDinh.baoTheGoc, xuLy, mo, noiXuatHien, mọi mục deNham). Bản gọn ghép bổ sung (napDuLieuBoSung) là false. */
  dayDu: boolean;
};

/** Ba vùng trang [ma].astro dựng sẵn và đưa cho dụng cụ (ux-xuong.md: A vùng nhìn, B núm, C "vì sao"). */
export type VungXuong = { nhin: HTMLElement; num: HTMLElement; viSao: HTMLElement };

export type NguCanhXuong = {
  da: DaGame;
  /** Đá thứ hai của "So với…"; null/undefined = chỉ một vùng nhìn. */
  so?: DaGame | null;
  duLieu: DuLieuXuong;
  /**
   * Báo trạng thái hiện tại (v3 PD-10). Khung gọi khaiDo.daDo(t): chưa đúng thì không ghi gì; đúng lần đầu thì ghi
   * `tom` vào Lịch sử, sau đó mỗi lần `tom` đổi khi daDo vẫn đúng thì cập nhật (cùng dụng cụ + đá trong 30 phút gộp
   * một dòng). Khung tự gom các lần gọi liền nhau (600 ms), dụng cụ gọi mỗi khi trạng thái hay câu đổi là được.
   * `tom` = kết quả đo ngắn ("n 1,762–1,770"); null = chưa có câu để ghi.
   */
  baoTrangThai(t: unknown, tom: string | null): void;
  /**
   * Cũ (trước v3): ghi thẳng vào Lịch sử, không qua daDo. Dụng cụ đã khai khaiDo thì dùng baoTrangThai;
   * khung bỏ qua ghiDo của dụng cụ có khaiDo để hai đường không ghi chồng.
   */
  ghiDo(tom: string): void;
  /** Xin trang đổi đá (cập nhật URL ?da=, vùng D); trang sẽ gọi lại doiDa() hoặc gan() lại. */
  doiDa(slug: string): void;
  /**
   * Tuỳ chọn (2.9): số người dùng vừa TỰ đọc ra trên dụng cụ (sợi chỉ ở ranh giới, lọ đá lơ lửng, tỷ trọng vừa bấm
   * Tính), không phải số bài ghi. Trang hiện link "Đá nào có số này" tới Kho (/da/?cs=&tt=). null = chưa đọc ra số
   * hoặc số cũ không còn đúng (đổi đá, đổi dầu…): trang ẩn link.
   */
  baoSoDoc?(so: SoDoc | null): void;
};

/**
 * Số người dùng tự đọc (2.9). cs = chiết suất; tt = tỷ trọng một số; ttTu/ttDen = tỷ trọng nằm giữa hai lọ
 * (nổi ở lọ ttDen, chìm ở lọ ttTu).
 */
export type SoDoc = { cs?: number; tt?: number; ttTu?: number; ttDen?: number };

export type PhienDungCu = {
  /** Gỡ sự kiện, huỷ renderer, giải phóng bộ nhớ. Trang gọi khi rời trang hoặc đổi dụng cụ. */
  huy(): void;
  /** Đổi đá tại chỗ, giữ trạng thái núm. Không có = trang huy() rồi gan() lại. */
  doiDa?(d: DaGame, so?: DaGame | null): void;
};

/**
 * Khai đo của một dụng cụ (v3 PD-1, PD-10). Hàm thuần, không đụng DOM: test node gọi được.
 * - `trangThaiDau`: trạng thái lúc vừa mở. Phải là trạng thái đo được (đèn đúng góc, đã nhỏ dầu, đá đã đặt),
 *   nhưng người dùng chưa thao tác nên daDo(trangThaiDau) = false. Trạng thái thiếu bước để cho công tắc "Thử làm sai".
 * - `thaoTacDo`: một thao tác đo tiêu biểu (kéo sợi chỉ tới ranh giới, xoay kính một vòng…), trả trạng thái mới,
 *   không sửa trạng thái cũ. Test dùng để kiểm daDo(thaoTacDo(trangThaiDau)) = true.
 * - `daDo`: trạng thái này đã là một lần đo chưa.
 * Trạng thái là dữ liệu thường (structuredClone được), dụng cụ tự định nghĩa kiểu.
 */
export type KhaiDo<T = unknown> = {
  trangThaiDau: T;
  thaoTacDo(t: T): T;
  daDo(t: T): boolean;
};

/** Mỗi file src/xuong/dung-cu/<ma>.ts `export default` một DungCuXuong. */
export type DungCuXuong = {
  gan(vung: VungXuong, nc: NguCanhXuong): Promise<PhienDungCu>;
  /** v3 PD-10: bắt buộc với mọi dụng cụ (hop-dong.test.ts kiểm). Kiểu tham số để rộng vì mỗi dụng cụ một kiểu trạng thái. */
  khaiDo?: KhaiDo<any>;
};

/** Gom lần báo liền nhau trước khi ghi (ms), như taoGhi cũ của x1.ts. */
export const CHO_GHI_MS = 600;

/**
 * Bộ theo dõi đo của khung (v3 PD-10), thuần để test: nhận các lần baoTrangThai, gọi `ghi(tom)` khi daDo đúng.
 * Chưa từng đúng thì không ghi; đúng rồi thì ghi mỗi khi câu đổi. `datLai()` khi đổi đá (Lịch sử theo từng đá).
 * `cho` = thời gian gom; 0 = ghi ngay (test).
 */
export function taoTheoDoiDo<T>(khai: KhaiDo<T>, ghi: (tom: string) => void, cho = CHO_GHI_MS) {
  let daGhi: string | null = null;
  let hen: ReturnType<typeof setTimeout> | undefined;
  let daDoLanNao = false;
  const xa = () => { if (hen !== undefined) clearTimeout(hen); hen = undefined; };
  const chot = (tom: string) => { daGhi = tom; ghi(tom); };
  return {
    bao(t: T, tom: string | null) {
      let dung = false;
      try { dung = khai.daDo(t) === true; } catch { dung = false; }
      xa();
      if (!dung || !tom) return;
      daDoLanNao = true;
      if (tom === daGhi) return;
      if (cho <= 0) chot(tom);
      else hen = setTimeout(() => { hen = undefined; chot(tom); }, cho);
    },
    /** true = đã có ít nhất một lần daDo đúng từ lần datLai gần nhất. */
    get daDo() { return daDoLanNao; },
    datLai() { xa(); daGhi = null; daDoLanNao = false; },
    huy: xa,
  };
}

// ---------- Điều kiện dữ liệu ----------
const coBaoThe = (d: DaGame) => (d.kiemDinh?.baoThe.length ?? 0) > 0;
/** Trường chưa có trong DaGame (agent E sẽ thêm vào xuat-du-lieu.ts): tự sáng khi dữ liệu có trường đó, không cần sửa ở đây. */
const coTruong = (d: DaGame, ten: string) => {
  const v = (d as unknown as Record<string, unknown>)[ten];
  return Array.isArray(v) ? v.length > 0 : v != null;
};

const KD = (so: number, slug: string, ten: string) => ({ buoc: so, bai: { ten, href: `/chu-de/${slug}/` } });
const KD1 = KD(1, 'kiem-dinh-1-kinh-lup-va-quan-sat', 'Kiểm định 1: kính lúp và quan sát');
const KD2 = KD(2, 'kiem-dinh-2-chiet-suat-khuc-xa-ke', 'Kiểm định 2: chiết suất và khúc xạ kế');
const KD3 = KD(3, 'kiem-dinh-3-kinh-phan-cuc-va-luong-sac', 'Kiểm định 3: kính phân cực và lưỡng sắc');
const KD4 = KD(4, 'kiem-dinh-4-ty-trong', 'Kiểm định 4: tỷ trọng');
const KD5 = KD(5, 'kiem-dinh-5-quang-pho-va-uv', 'Kiểm định 5: quang phổ và UV');
const bai = (slug: string, ten: string) => ({ ten, href: `/chu-de/${slug}/` });

export const DANH_MUC: ThongTinDungCu[] = [
  // Nhìn
  { ma: 'kinh-lup', ten: 'Kính lúp 10×', nhom: 'nhin', choBiet: 'Bề mặt, cát khai, bao thể', ...KD1, can3d: true,
    canDuLieu: (d) => coBaoThe(d) || !!d.choiDuoc.catKhai || !!d.choiDuoc.baoThe },
  { ma: 'hien-vi', ten: 'Kính hiển vi', nhom: 'nhin', choBiet: 'Bao thể dưới nhiều kiểu đèn',
    buoc: 6, bai: bai('kiem-dinh-6-bao-the', 'Kiểm định 6: bao thể'), can3d: true,
    canDuLieu: coBaoThe },
  { ma: 'do-cung', ten: 'Thử độ cứng', nhom: 'nhin', choBiet: 'Vạch nào cào được vạch nào, trên đá thô',
    bai: bai('thang-do-cung-mohs', 'Thang độ cứng Mohs'), can3d: false,
    canDuLieu: (d) => d.thongSo.doCung != null },
  { ma: 'thu-kim-cuong', ten: 'Bút thử kim cương', nhom: 'nhin', choBiet: 'Dẫn nhiệt, dẫn điện',
    bai: bai('may-thu-kim-cuong', 'Máy thử kim cương'), can3d: false,
    canDuLieu: (d) => d.slug === 'kim-cuong' || coTruong(d, 'thuKimCuong'), khayRieng: true },

  // Ánh sáng đi qua đá
  { ma: 'khuc-xa-ke', ten: 'Khúc xạ kế', nhom: 'anh-sang', choBiet: 'Chiết suất, lưỡng chiết', ...KD2, can3d: true,
    canDuLieu: (d) => d.choiDuoc.chietSuat },
  { ma: 'phan-cuc', ten: 'Kính phân cực', nhom: 'anh-sang', choBiet: 'Đẳng hướng hay dị hướng', ...KD3, can3d: true,
    canDuLieu: (d) => d.choiDuoc.phanCuc },
  { ma: 'luong-sac', ten: 'Kính lưỡng sắc', nhom: 'anh-sang', choBiet: 'Hai màu theo hai hướng', ...KD3, can3d: true,
    canDuLieu: (d) => !!d.choiDuoc.daSac },

  // Nặng nhẹ, kích thước
  { ma: 'chat-long', ten: 'Chất lỏng nặng', nhom: 'nang-nhe', choBiet: 'Chìm, lơ lửng hay nổi', ...KD4, can3d: true,
    canDuLieu: (d) => d.choiDuoc.tyTrong },
  { ma: 'can-thuy-tinh', ten: 'Cân thuỷ tĩnh', nhom: 'nang-nhe', choBiet: 'Tỷ trọng từ hai lần cân', ...KD4, can3d: false,
    canDuLieu: (d) => d.thongSo.tyTrong != null },
  { ma: 'can-carat', ten: 'Cân carat', nhom: 'nang-nhe', choBiet: 'Khối lượng tính bằng carat',
    bai: bai('carat-kich-thuoc-va-can-nang', 'Carat, kích thước và cân nặng'), can3d: false,
    canDuLieu: (d) => d.thongSo.tyTrong != null },

  // Màu và phát quang
  { ma: 'uv', ten: 'Đèn UV', nhom: 'mau-phat-quang', choBiet: 'Phát quang sóng dài, sóng ngắn', ...KD5, can3d: true,
    canDuLieu: (d) => !!(d.choiDuoc.phatQuang || d.choiDuoc.phatQuangDai || d.choiDuoc.phatQuangNgan) },
  { ma: 'quang-pho', ten: 'Kính quang phổ', nhom: 'mau-phat-quang', choBiet: 'Vạch hấp thụ', ...KD5, can3d: false,
    canDuLieu: (d) => coTruong(d, 'quangPho') },
  { ma: 'chelsea', ten: 'Kính lọc Chelsea', nhom: 'mau-phat-quang', choBiet: 'Đỏ hay xanh qua kính lọc', ...KD5, can3d: false,
    canDuLieu: (d) => coTruong(d, 'chelsea') },
  { ma: 'so-mau', ten: 'Hộp so màu', nhom: 'mau-phat-quang', choBiet: 'Sắc, tông, độ bão hoà',
    bai: bai('danh-gia-chat-luong-da-mau', 'Đánh giá chất lượng đá màu'), can3d: true,
    canDuLieu: (d) => d.mauSac.length > 0 },

  // Hai bàn
  { ma: 'phan-loai', ten: 'Bàn phân loại', nhom: 'ban', choBiet: 'Tự nhiên, tổng hợp, mô phỏng, đã xử lý',
    bai: bai('phan-loai-da-quy', 'Phân loại đá quý'), can3d: false,
    canDuLieu: (d) => bienTheChoiDuoc(d).length > 0 },
  { ma: 'phan-cap', ten: 'Bàn phân cấp', nhom: 'ban', choBiet: 'Màu, độ sạch, khối lượng',
    bai: bai('phan-cap-kim-cuong', 'Phân cấp kim cương'), can3d: false,
    canDuLieu: () => true },
];

export const THEO_MA = new Map(DANH_MUC.map((t) => [t.ma, t])) as ReadonlyMap<MaXuong, ThongTinDungCu>;
export const laMaXuong = (s: string): s is MaXuong => THEO_MA.has(s as MaXuong);

/** Số đá có dữ liệu cho dụng cụ. */
export const soDaCoDuLieu = (t: ThongTinDungCu, ds: DaGame[]) => ds.filter((d) => t.canDuLieu(d)).length;
/** Thẻ có link ở trang mục khi không sapCo và có dữ liệu cho ≥ 3 đá (ke-hoach.md mục 1.1), hoặc có khay mẫu riêng. */
export const coTrenMuc = (t: ThongTinDungCu, ds: DaGame[]) =>
  !t.sapCo && (t.khayRieng ? soDaCoDuLieu(t, ds) >= 1 : soDaCoDuLieu(t, ds) >= 3);

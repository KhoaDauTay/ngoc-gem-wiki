// Hợp đồng chung của mọi code 3D (bàn thẩm định và Kho). Viết ở bước KHUNG của Phiên bản 15
// (docs/phien-ban/v15-chot.md mục 3.1) và ĐÓNG BĂNG: vai nào cần đổi thì ghi vào báo cáo, agent chính quyết.
// Thêm trường tuỳ chọn ("?") vào kiểu của chính mình thì không cần hỏi.
// File này chỉ import kiểu của three (bị xoá khi build), nên import nó không kéo three vào chunk tải sẵn.
import type * as THREE from 'three';
import type { HinhThuc, KetQuaNoi, KieuBaoThe as KieuBaoTheBan, MaDungCu, MaTuChoi, SongUV } from '../game/ban';

/**
 * Kiểu bao thể mới của đợt "hình trong dụng cụ" (docs/3d/hinh-trong-dung-cu/ke-hoach.md #5). Gộp vào union của
 * game/ban.ts ở đây để mã 3D nhận được ngay; A1 thêm cùng tên vào ban.ts thì union tự trùng, không đổi gì.
 * dai-mau-thang: dải màu thẳng song song (corundum tự nhiên), khác van-cong (vân cong Verneuil); la-sen: đĩa căng
 * "lá sen" quanh tinh thể (peridot); ba-pha / hai-pha: khoang lỏng có bọt (ba pha thêm tinh thể); ong: ống tăng
 * trưởng song song trục c; tinh-the-am: hốc âm hình tinh thể; vanh-sao-tho: vành "sao Thổ" quanh tinh thể (spinel).
 * Bảng hình vẽ: docs/3d/hinh-trong-dung-cu/kinh-lup.md Đ1, Đ2.
 */
export type KieuBaoTheMoi = 'dai-mau-thang' | 'la-sen' | 'ba-pha' | 'hai-pha' | 'ong' | 'tinh-the-am' | 'vanh-sao-tho';
export type KieuBaoThe = KieuBaoTheBan | KieuBaoTheMoi;

export type Bac = 'cao' | 'vua' | 'thap';

/** Thứ tự vẽ (renderOrder). Mọi vật đều depthTest: true; LOP sắp thứ tự vẽ trong danh sách trong suốt, nên quyết định vật nào bị nắp độ sâu của mẫu chặn. */
// Thứ tự vẽ trong danh sách trong suốt. LƯU Ý three r181: Group có renderOrder đặt groupOrder cho mọi con, và
// danh sách trong suốt sắp theo groupOrder TRƯỚC renderOrder; nên chỉ đặt renderOrder lên MESH, nhóm để 0.
// MAU 3 → BAO_THE 4 (bên trong đá) → LOE 4.2 → NAP 4.5 (nắp độ sâu: ghi độ sâu mặt đá) → KINH 4.7 (vật trong suốt
// của dụng cụ, hiệu ứng: phần nằm SAU mẫu bị nắp chặn, phần trước mẫu vẫn phủ lên, đúng vật lý) → NHAN 5.
export const LOP = { BAN: 0, DUNG_CU: 1, GIA_DO: 2, MAU: 3, BAO_THE: 4, LOE: 4.2, NAP: 4.5, KINH: 4.7, NHAN: 5 } as const;

export interface NguCanh {
  renderer: THREE.WebGLRenderer;
  canh: THREE.Scene;
  may: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  bac: Bac;
  giam: MediaQueryList;           // prefers-reduced-motion
  yeuCauVe(): void;               // vẽ ít nhất một khung nữa
  giuVe(id: string, bat: boolean): void; // giữ vòng vẽ khi có hoạt cảnh
  yeuCauBong(): void;             // cập nhật shadow map ở khung kế
}

export interface PhanCanh {
  /** Trả true nếu còn đang động (vòng vẽ chạy tiếp). */
  /** dt (giây) đã kẹp ≤ 0,05 cho hoạt cảnh; dtThoMs = khoảng rAF thật, chưa kẹp (đo hiệu năng). */
  capNhat?(dt: number, t: number, dtThoMs?: number): boolean;
  /** Gọi ngay sau khi vẽ xong một khung (thêm ở khung, tuỳ chọn): kết thúc hoạt cảnh sau khung cuối của nó. */
  sauVe?(t: number): void;
  doiBac?(b: Bac): void;
  huy(): void;
}

export interface ThongSoDa extends ThongSoQuang {
  mau: string;                    // màu nhận diện
  kieu: string;                   // KIEU_CAT của src/lua-chon.ts
  tho: boolean;
  /** Dạng tinh thể khi tho (src/3d/da/hinh-tho.ts DANG_THO); thiếu = cục vỡ chung. */
  dangTho?: string;
  ior: number | null;             // mép thấp của chiết suất trong bài; null → 1,55
  tanSac: number | null;          // B–G đọc từ bảng bài; null → 0
  catKhaiRo?: boolean;
  /** v4 3D-Đ8: bài ghi khoảng "bán trong … đục" (DaGame.banTrong): cabochon mép sáng, tâm đậm. Thiếu = như cũ. */
  banTrong?: boolean;
  /** v6 (v5 3D-Đ12): bài ghi ánh labrador (DaGame.anhLabrador): kiểu 'anh-trang' vẽ mảng loé thay ánh trăng. */
  anhLabrador?: boolean;
}

// ---------- Đợt hiệu ứng 3D (docs/phien-ban/hieu-ung-3d-ke-hoach.md), Đợt 0, A2 ----------
// Kiểu dữ liệu quang học dùng chung cho vật liệu đá (A3), dụng cụ (A6, A7), cảnh bàn (A8), giao diện (A9).
// Mọi trường đều tuỳ chọn: thiếu = bài không ghi → hiệu ứng tắt, không đoán. Số tính bằng hàm thuần ở
// hieu-ung/cong-thuc.ts (vachKhucXa, doSangPhanCucDu, oLuongSac, mauTheoHuongNhin, cuongDoUv) và da/tan-sac.ts.

/**
 * Quang tính (quyết định 5). `loai` đọc từ bảng bài; thiếu thì suy từ hệ tinh thể (lập phương/vô định hình → đẳng
 * hướng; ba phương, sáu phương, bốn phương → đơn trục; còn lại → lưỡng trục) và `suy` = true. `dau` CHỈ khi bài ghi
 * (không đoán dấu): null thì khúc xạ kế giữ hai vạch đứng yên, chỉ đổi độ đậm theo kính phân cực.
 * A1 cung cấp `quangTinhCua(da)` trả đúng kiểu này.
 */
export type QuangTinh = {
  loai: 'dang-huong' | 'don-truc' | 'luong-truc';
  dau: '+' | '-' | null;
  suy: boolean;
};

/**
 * Phát quang dưới một sóng UV (3.8; A1 `mauUv(ca, song)` trả kiểu này, null = trơ / bài không ghi sóng này).
 * `cuong` theo quy ước trình bày (quyết định 8, `cuongDoUv` ở cong-thuc.ts), không ghi vào sổ.
 */
export type MauUv = {
  /** sRGB hex. Bài không nêu màu → '#e9efff' và baiCoMau = false (sổ ghi "bài không nêu màu"). */
  mau: string;
  baiCoMau: boolean;
  /** 0–1. */
  cuong: number;
  /** Hằng thời gian lân quang (giây) sau khi tắt đèn; 0 = bài không ghi lân quang. */
  lanQuang: number;
};

/**
 * Đa sắc của mẫu (3.6). Màu theo trục rung, đọc từ dòng "Đa sắc" của bài (A1 `mau-da-sac.ts`); bài không có màu tách
 * được thì null (không bịa). Hai màu = đơn trục (O, E) hoặc lưỡng trục bài chỉ ghi hai; ba màu = bài ghi "ba màu"
 * (X, Y, Z). `phi` (rad): góc trục tinh thể so với hướng 0 của mẫu, ngẫu nhiên theo hạt giống của ca.
 */
export type DaSac3D = {
  mau: readonly [string, string] | readonly [string, string, string];
  ten?: readonly string[];
  /** 0–1, theo mức "mạnh/vừa/yếu" của bài (quyết định 8). */
  tuongPhan: number;
  phi: number;
};

/** Thông số kính phân cực của mẫu (3.5). */
export type ThamSoPhanCuc = {
  /** true = dị hướng, false = đẳng hướng, null = bài không ghi (không cho đo, không vẽ sáng/tối). */
  diHuong: boolean | null;
  /** Độ lệch pha δ (rad), quy ước trình bày; mặc định DELTA_MAC_DINH (π, sáng nhất ở 45°). */
  delta?: number;
  /** Phân cực dị thường (ADR): chỉ khi bài có trường phanCucDiThuong kèm nguồn. */
  diThuong?: boolean;
};

/** Trường quang học thêm vào ThongSoDa và MauVat (A8 thêm vào MauVat bằng `extends ThongSoQuang`). */
export interface ThongSoQuang {
  quangTinh?: QuangTinh | null;
  /** Lưỡng chiết bài ghi (số); null = không ghi. */
  luongChiet?: number | null;
  /** Bài có số luongChiet VÀ chữ "nhân đôi"/"doubling" (quyết định 4). */
  nhanDoi?: boolean;
  daSac?: DaSac3D | null;
  phanCuc?: ThamSoPhanCuc;
  // ---- Đợt "hình trong dụng cụ" (docs/3d/hinh-trong-dung-cu/ke-hoach.md), A2. Mọi trường tuỳ chọn, thiếu = như cũ.
  /** nβ của đá lưỡng trục khi bài ghi (trường chietSuatBeta có nguồn, #2); thiếu = hai vạch đứng yên. */
  nBeta?: number | null;
  /** Bao thể kim xếp ba hướng 60°/120° (tơ rutile của corundum, #5); thiếu/false = kim một hướng như cũ. */
  kim3Huong?: boolean;
  /** Kim song song một hướng (bài ghi "song song", "mắt mèo"); thiếu/false = như cũ. */
  kimSongSong?: boolean;
  /** Thể tập hợp vi tinh (mã não, ngọc bích, #21): giữa hai kính bắt chéo luôn sáng lốm đốm, không tắt khi xoay. */
  tapHop?: boolean;
}

/**
 * API mới của cảnh bàn (A8 hiện thực trong ban/index.ts CanhBan; A9 thêm vào Canh của ban-ui/hop-dong.ts, cảnh 2D
 * cũng có). Thay chữ ký datUv cũ (mau: string | null) bằng MauUv.
 */
export interface CanhBanMoRong {
  /** Đổi màu đá theo hướng nhìn và màu ô kính lưỡng sắc. null = tắt (đá không đa sắc / bài không ghi). */
  capNhatDaSac(ds: DaSac3D | null): void;
  /** Góc tấm phân cực trên so với tấm dưới, ĐỘ: 90 = bắt chéo (mặc định), 0 = song song. Đã khoá nấc ở UI. */
  datGocTren(gocDo: number): void;
  /** Đèn UV. pq null = trơ (chỉ phản xạ tím mờ). Tắt đèn: lân quang tắt dần theo pq.lanQuang nếu > 0. */
  datUv(bat: boolean, pq: MauUv | null, song: SongUV): void;
}

export interface KhoiDa { hinh: THREE.BufferGeometry; mai: boolean; dinh: number; day: number; }

export interface VatLieuDa extends PhanCanh {
  vatLieu: THREE.Material;
  khucXa: boolean;                // true nếu đang dùng shader BVH
  datTiLe(k: number): void;       // bù attenuationDistance theo tỉ lệ hiển thị
  datCheDo(c: 'thuong' | 'phan-cuc' | 'uv', ts?: { sang?: number; mauUv?: string | null }): void;
  /**
   * v7 3D-2: hướng hệ thế giới từ viên đá tới đèn chủ đạo (đèn bàn; đèn bút khi soi kính lúp; đèn rọi ở Kho), lớp
   * ghép gọi mỗi khung trước khi vẽ. Hiện tượng quang học (opal, ánh trăng, labradorite, mắt mèo, sao) đọc hướng này.
   * Không cần chuẩn hoá; vector 0 hay không hữu hạn thì giữ hướng cũ. Chỉ đổi uniform, không biên dịch lại, không tự
   * yêu cầu vẽ (người gọi đang ở trong vòng vẽ). Chưa gọi lần nào: HUONG_DEN_MAC_DINH.
   */
  datHuongDen?(huong: THREE.Vector3): void;
}

// ---------- v7 3D-1, 3D-2: dải sáng mắt mèo / sao và hướng đèn (hàm thuần, test ở da/hieu-ung.test.ts) ----------
// Shader của da/hieu-ung.ts tính đúng các công thức dưới đây; sửa một bên thì sửa cả bên kia.

export type Vec3 = readonly [number, number, number];

const cham = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Chuẩn hoá như huChuan của shader: v·inversesqrt(max(v·v, 1e-12)); vector 0 ra vector 0. */
function chuan(v: Vec3): [number, number, number] {
  const k = 1 / Math.sqrt(Math.max(cham(v, v), 1e-12));
  return [v[0] * k, v[1] * k, v[2] * k];
}

/** Hướng softbox chính của môi trường studio (nen/moi-truong.ts: trên-trái, hơi phía trước), đã chuẩn hoá. */
export const HUONG_DEN_MAC_DINH: Vec3 = chuan([-0.5, 0.79, 0.35]);

/**
 * Hướng đèn đưa vào uniform: vector đơn vị. Vector quá ngắn (< 1e-6) hay có thành phần không hữu hạn thì trả bản sao
 * của duPhong (mặc định HUONG_DEN_MAC_DINH), để shader không bao giờ nhận NaN.
 */
export function chuanHuongDen(v: ArrayLike<number>, duPhong: Vec3 = HUONG_DEN_MAC_DINH): [number, number, number] {
  const x = Number(v[0]), y = Number(v[1]), z = Number(v[2]);
  const d = Math.hypot(x, y, z);
  if (!Number.isFinite(d) || d < 1e-6) return [duPhong[0], duPhong[1], duPhong[2]];
  return [x / d, y / d, z / d];
}

/**
 * Tia khúc xạ vào đá, quay ngược ra phía mặt: Ei = −refract(−e, n, eta) (refract của GLSL), e là hướng từ điểm trên mặt
 * tới mắt (hay tới đèn), n pháp tuyến ngoài, eta = 1/chiết suất. Phản xạ toàn phần (không xảy ra khi eta < 1) ra 0.
 */
export function khucXaVao(e: Vec3, n: Vec3, eta: number): [number, number, number] {
  const d = -cham(n, e); // dot(N, I) với I = −e
  const k = 1 - eta * eta * (1 - d * d);
  if (!(k >= 0)) return [0, 0, 0];
  const m = eta * d + Math.sqrt(k);
  // refract = eta·I − m·N; Ei = −refract
  return [eta * e[0] + m * n[0], eta * e[1] + m * n[1], eta * e[2] + m * n[2]];
}

/** smoothstep của GLSL. */
function muot(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Dưới mức này (|Ei + Li|) đèn gần như sau đá, thẳng về mắt: không có dải (tránh chia cho 0). */
export const DAI_S_TOI_THIEU = 0.25;

/**
 * Độ sáng một dải (0–1, chưa nhân cường độ) ở một điểm của vòm: c = chuẩn(Ei + Li)·T, T hướng sợi bao thể trong hệ của
 * đá; dải ở chỗ c ≈ 0, độ sáng exp(−manh·c²), mờ dần về 0 khi |Ei + Li| → 0. Mọi đầu vào hữu hạn đều ra số hữu hạn.
 */
export function doSangDai(ei: Vec3, li: Vec3, t: Vec3, manh: number): number {
  const s: Vec3 = [ei[0] + li[0], ei[1] + li[1], ei[2] + li[2]];
  const ds = Math.sqrt(cham(s, s));
  const c = cham(s, chuan(t)) / Math.max(ds, 1e-4);
  const v = Math.exp(-Math.max(0, manh) * c * c) * muot(0, DAI_S_TOI_THIEU, ds);
  return Number.isFinite(v) ? v : 0;
}

/** Nửa bề rộng của dải theo c (|c| tại đó độ sáng còn `muc` của đỉnh). manh ≤ 0 hay không hữu hạn: 1 (không có dải). */
export function nuaBeRongDai(manh: number, muc = 0.5): number {
  if (!(manh > 0) || !Number.isFinite(manh) || !(muc > 0 && muc < 1)) return 1;
  return Math.min(1, Math.sqrt(Math.log(1 / muc) / manh));
}

/**
 * Độ hẹp dải theo kiểu (quy ước trình bày, không phải số đo), tính theo N·T ở vòm khi đèn và mắt ở thẳng trên đỉnh.
 * Qua khúc xạ, c ≈ (1 − 1/n)·(N·T) gần đỉnh, nên shader dùng manhDai(goc, n) = goc / (1 − 1/n)² để bề rộng dải trên vòm
 * gần như không đổi theo chiết suất. sang: độ sáng cộng thêm ở đỉnh dải; sua: mức "sữa" của nửa vòm phía đèn.
 */
export const THONG_SO_DAI = {
  matMeo: { manh: 200, sang: 0.8, sua: 0.45 },
  sao: { manh: 260, sang: 0.45, sua: 0 },
} as const;

/** Độ hẹp đưa vào shader cho chiết suất n (n thiếu, ≤ 1 hay không hữu hạn: 1,53). */
export function manhDai(goc: number, n: number | null | undefined): number {
  const ior = n != null && Number.isFinite(n) && n > 1 ? n : 1.53;
  const f = 1 - 1 / ior;
  return goc / Math.max(f * f, 1e-3);
}

/** Vòm cabochon (da/hinh.ts CAB, chép số để file này không kéo three): cao 0,55, gờ 0,04, bán kính 1. */
const VOM = { cao: 0.55, go: 0.04 } as const;

/**
 * Dải trên mặt cắt vòm vuông góc với dải (mặt phẳng chứa T và trục đứng của đá), hệ của đá: T = +x, đỉnh vòm +y.
 * e, l: hướng tới mắt, tới đèn (hệ của đá). Trả tâm dải và bề rộng ở nửa độ sáng, đều theo phần bề ngang đá
 * (tâm −0,5…0,5, 0 = đỉnh; rong 0…1). Không có điểm nào đạt nửa đỉnh thì rong = 0, tam = NaN.
 * Dùng để chọn THONG_SO_DAI và cho đo ảnh mốc (kiem-tieu-chi.mts) đọc số kỳ vọng.
 */
export function catDaiTrenVom(manh: number, ior: number, e: Vec3, l: Vec3, mau = 801): { tam: number; rong: number; dinh: number } {
  const eta = 1 / (Number.isFinite(ior) && ior > 1 ? ior : 1.53);
  const E = chuan(e), L = chuan(l);
  const h = VOM.cao - VOM.go;
  const xs: number[] = [], vs: number[] = [];
  for (let i = 0; i < mau; i++) {
    const x = -0.995 + (1.99 * i) / (mau - 1);
    const r = Math.sqrt(Math.max(1 - x * x, 1e-9));
    const dydx = (-h * x) / r; // y = go + h·sqrt(1 − x²)
    const n = chuan([-dydx, 1, 0]);
    xs.push(x);
    vs.push(doSangDai(khucXaVao(E, n, eta), khucXaVao(L, n, eta), [1, 0, 0], manh));
  }
  const dinh = Math.max(...vs);
  const tren = xs.filter((_, i) => vs[i] >= dinh * 0.5 && dinh > 1e-6);
  if (!tren.length) return { tam: Number.NaN, rong: 0, dinh };
  const iMax = vs.indexOf(dinh);
  return { tam: xs[iMax] / 2, rong: (Math.max(...tren) - Math.min(...tren)) / 2, dinh };
}

export interface BaoThe3D extends PhanCanh {
  nhom: THREE.Group;
  datHien(v: number): void;       // 0–1, theo góc bắt sáng (logic ở ban-tham-dinh.ts)
  datTieuCu(z: number): void;     // 0–100, cùng thang núm lấy nét
}

export interface VatLieuChung {
  kim: THREE.Material; vangHong: THREE.Material; thep: THREE.Material; thepSang: THREE.Material;
  nhuaDen: THREE.Material; caoSu: THREE.Material; nhung: THREE.Material;
  thuyTinh(doDay: number): THREE.Material;
}

export type TrangThaiDungCu = 'nghi' | 'dang-dung' | 'cat';

export interface DungCu3D extends PhanCanh {
  ma: MaDungCu;
  nhom: THREE.Group;              // dựng tại gốc, tỉ lệ 1; vị trí do P5 (bo-cuc.ts) đặt
  hitbox: THREE.Object3D;         // to hơn mô hình 30%, vô hình
  nhan: THREE.Object3D[];         // chữ trong cảnh; chỉ hiện ở 'dang-dung'
  boPhan: Record<string, THREE.Object3D>;
  hop: THREE.Box3;                // hộp bao cục bộ (để kiểm tập trung)
  datTrangThai(t: TrangThaiDungCu): void; // 'cat': tắt nhãn, tắt đổ bóng, giảm sáng 60%
}

export interface DiemMay { pos: THREE.Vector3; nhin: THREE.Vector3; fov: number; }
export type HopBao = { x: number; y: number; w: number; h: number }; // px CSS trong khung sân khấu
export type { HinhThuc, KetQuaNoi, MaDungCu, MaTuChoi, SongUV };

/** Số ngẫu nhiên có hạt giống: cùng mẫu thì bao thể và khối thô vẽ giống nhau mỗi lần (dùng chung, không phụ thuộc three). */
export const hatGiong = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);

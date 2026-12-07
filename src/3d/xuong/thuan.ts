// Phần thuần của sân khấu Xưởng (san-khau.ts): đổi DaGame thành ThongSoDa cho vật liệu đá, và toán máy quay quỹ đạo.
// Không import three, không DOM: thử bằng node (thuan.test.ts). Không có số liệu riêng: mọi số đo đọc từ DaGame
// (dữ liệu game); thiếu thì để null / tắt hiệu ứng, như bàn thẩm định.
import type { DaSac3D, ThamSoPhanCuc, ThongSoDa, QuangTinh } from '../hop-dong.ts';
import { quangTinhCua, type DaGame } from '../../game/kiem-dinh.ts';
import { doTachNhanDoi, mauDaSacTheoMuc } from '../hieu-ung/cong-thuc.ts';
import { dangThoCua } from '../da/dang-tho.ts';
import { HUONG_DEN_BUT, huongTachNhanDoi, type TruongSang } from '../da/lop-bao-the.ts';
import { chuanHuongDen } from '../hop-dong.ts';

/** Phần DaGame sân khấu cần (bản gọn du-lieu-ban.json đủ các trường này). */
export type DaSanKhau = Pick<DaGame, 'slug' | 'mau' | 'kieu' | 'thongSo'> &
  Partial<Pick<DaGame, 'tanSac' | 'quangTinh' | 'nhanDoi' | 'kiemDinh' | 'dangHuong' | 'phanCucDiThuong'>>;

export type TuyChonDa = {
  /** Khối thô thay cho đá đã mài (thử độ cứng, so sánh thô và mài). */
  tho?: boolean;
  /** Góc trục đa sắc so với hướng 0 của đá (rad). Mặc định 0. */
  phi?: number;
  /** Lưỡng chiết dùng để vẽ nhân đôi; mặc định mép trên đoạn bài ghi. null = tắt. */
  luongChiet?: number | null;
  /** Ghi đè tham số phân cực (vd. dụng cụ muốn δ riêng). */
  phanCuc?: ThamSoPhanCuc;
};

/** Chiết suất vẽ: mép thấp đoạn đầu của bài (như ban-tham-dinh.ts mauVat). null = bài không ghi. */
export const chietSuatVe = (d: Pick<DaGame, 'thongSo'>): number | null => d.thongSo.chietSuat?.doan[0]?.min ?? null;

/** Quang tính theo hợp đồng 3D ('+' / '-'); kiem-dinh.ts ghi 'duong' / 'am'. null = bài không ghi, hệ tinh thể cũng không. */
export function quangTinh3D(d: Pick<DaGame, 'quangTinh' | 'thongSo'>): QuangTinh | null {
  const qt = quangTinhCua({ quangTinh: d.quangTinh ?? null, thongSo: d.thongSo });
  return qt && { loai: qt.loai, dau: qt.dau === 'duong' ? '+' : qt.dau === 'am' ? '-' : null, suy: !qt.tuBai };
}

/**
 * Đa sắc từ màu trục bài ghi (kiemDinh.daSacMau). Bài không tách được màu (tuBai false) thì null: Xưởng không có ca
 * ẩn danh để "đổi sáng tối" thay màu như bàn, nên không vẽ đoán. Màu trục kéo theo ΔE đích của mức bài ghi
 * (mauDaSacTheoMuc, cong-thuc.ts): "yếu" luôn ít khác màu hơn "mạnh"; đi với tuongPhan = 1.
 */
export function daSac3D(d: DaSanKhau, phi = 0): DaSac3D | null {
  const m = d.kiemDinh?.daSacMau;
  if (!m || !m.tuBai || m.mau.length < 2) return null;
  const hex = mauDaSacTheoMuc(m.mau.map((x) => x.hex), m.cuong);
  const mau = hex.length >= 3 ? ([hex[0]!, hex[1]!, hex[2]!] as const) : ([hex[0]!, hex[1]!] as const);
  return { mau, ten: m.mau.map((x) => x.chu), tuongPhan: 1, phi };
}

/** Phân cực: dị hướng / đẳng hướng (kèm dị thường nếu bài ghi) / không rõ. Không đặt δ: phan-cuc-da.ts dùng mặc định của nó. */
export function phanCuc3D(d: DaSanKhau): ThamSoPhanCuc {
  if (d.dangHuong === 'di-huong') return { diHuong: true };
  if (d.dangHuong !== 'dang-huong') return { diHuong: null };
  return d.phanCucDiThuong ? { diHuong: false, diThuong: true } : { diHuong: false };
}

/** DaGame → ThongSoDa của vật liệu đá (src/3d/da). */
export function thongSoTuDa(d: DaSanKhau, tc: TuyChonDa = {}): ThongSoDa {
  const kd = d.kiemDinh;
  const lc = tc.luongChiet !== undefined ? tc.luongChiet : (kd?.luongChiet?.max ?? null);
  return {
    mau: d.mau,
    kieu: d.kieu,
    tho: !!tc.tho,
    ...(tc.tho ? { dangTho: dangThoCua({ slug: d.slug, nhom: (d as { nhom?: string }).nhom, heTinhThe: d.thongSo?.heTinhThe }) } : {}),
    ior: chietSuatVe(d),
    tanSac: d.tanSac ?? null,
    catKhaiRo: !!kd?.catKhai?.lop?.includes('ro'),
    quangTinh: quangTinh3D(d),
    luongChiet: lc,
    nhanDoi: !!d.nhanDoi && lc != null && lc > 0,
    daSac: daSac3D(d, tc.phi ?? 0),
    phanCuc: tc.phanCuc ?? phanCuc3D(d),
  };
}

// ---------- Máy quay quỹ đạo ----------

/** Quỹ đạo: nhìn vào điểm `nhin`, góc ngang (rad, 0 = từ +z), góc cao (rad, 0 = ngang tầm, dương = nhìn từ trên), cự ly. */
export type QuyDao = { nhin: [number, number, number]; ngang: number; cao: number; cach: number };
export type GioiHanQuyDao = { caoMin: number; caoMax: number; cachMin: number; cachMax: number };

export const GIOI_HAN_MAC_DINH: GioiHanQuyDao = { caoMin: -0.15, caoMax: 1.45, cachMin: 1.2, cachMax: 14 };

const kep = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

/** Kẹp góc cao và cự ly vào giới hạn (sửa tại chỗ, trả lại chính q). */
export function kepQuyDao(q: QuyDao, g: GioiHanQuyDao = GIOI_HAN_MAC_DINH): QuyDao {
  q.cao = kep(q.cao, g.caoMin, g.caoMax);
  q.cach = kep(q.cach, g.cachMin, g.cachMax);
  return q;
}

/** Vị trí máy quay của quỹ đạo (ghi vào out). */
export function viTriMay(q: QuyDao, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const c = Math.cos(q.cao);
  out[0] = q.nhin[0] + q.cach * c * Math.sin(q.ngang);
  out[1] = q.nhin[1] + q.cach * Math.sin(q.cao);
  out[2] = q.nhin[2] + q.cach * c * Math.cos(q.ngang);
  return out;
}

/** Cự ly để một khối cầu bán kính r vừa khung (fov dọc, độ; tỉ lệ khung w/h), chừa lề `le` (1 = sát). */
export function cachVuaKhung(r: number, fovDo: number, tiLe: number, le = 1.25): number {
  const fv = (fovDo * Math.PI) / 180;
  const fh = 2 * Math.atan(Math.tan(fv / 2) * Math.max(0.01, tiLe));
  const f = Math.min(fv, fh);
  return (r * le) / Math.sin(f / 2);
}

/** Tiến tới đích theo mũ (không phụ thuộc nhịp khung). k: tốc độ (1/giây). */
export const tienToi = (hien: number, dich: number, dt: number, k = 14) => hien + (dich - hien) * (1 - Math.exp(-k * dt));

// ---------- Kính lưỡng sắc ----------

/** Lệch tối thiểu (độ) của góc mở đầu khỏi điểm bằng màu (45° + k·90° so với trục đá). */
export const LECH_BANG_MAU = 15;

/**
 * Góc trục đá so với vạch 0 của kính lưỡng sắc (độ, bội 5, 0–175), cố định theo slug: đá mài không cho biết trục nằm
 * đâu, nên mỗi đá một góc. Chọn sao cho kính ở 0° lúc mở cách điểm bằng màu ≥ LECH_BANG_MAU: lần nhìn đầu không bao
 * giờ "hai ô giống nhau" giả.
 */
export function gocTrucLuongSac(slug: string): number {
  const hop: number[] = [];
  for (let g = 0; g < 180; g += 5) if (Math.abs((g % 90) - 45) >= LECH_BANG_MAU) hop.push(g);
  const h = [...slug].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
  return hop[h % hop.length]!;
}

// ---------- Khúc xạ kế ----------

/** Đầu thấp của toàn thang khúc xạ kế (docs/3d/hinh-trong-dung-cu/khuc-xa-ke.md mục 2). */
export const THANG_THAP = 1.35;

/** Cửa sổ toàn thang: THANG_THAP → giới hạn (chiết suất dầu) + 0,02, để thấy cả vệt mờ của dầu. */
export const cuaSoToanThang = (gioiHan: number): [number, number] => [THANG_THAP, gioiHan + 0.02];

/**
 * Bước số và bước vạch của thang cho cửa sổ [a, b] cao `px` điểm ảnh: số cách nhau ≥ 18 px, vạch ≥ 4 px.
 * Toàn thang (~0,48 trên ~300 px): số mỗi 0,05, vạch mỗi 0,01; phóng (~0,07): số mỗi 0,01, vạch mỗi 0,005.
 */
export function buocThang(a: number, b: number, px: number): { so: number; vach: number } {
  const pxMoi = px / Math.max(1e-6, b - a);
  const so = [0.01, 0.02, 0.05, 0.1].find((x) => x * pxMoi >= 18) ?? 0.1;
  const vach = [0.005, 0.01, 0.025, 0.05].find((x) => x <= so && x * pxMoi >= 4 && Math.abs(so / x - Math.round(so / x)) < 1e-6) ?? so;
  return { so, vach };
}

// ---------- Hướng đèn cho hiện tượng (v8 3D-6) ----------

/**
 * Hướng thế giới tới đèn bút của kính lúp Xưởng: HUONG_DEN_BUT[t] (hệ máy quay, cùng hằng với kính lúp của bàn,
 * ban/dung-cu/kinh-lup.ts huongDenBut) quay theo quaternion máy quay qMay [x, y, z, w]. Trả vector đơn vị; quaternion
 * hỏng (NaN, độ dài 0) thì trả hướng của trường trong hệ máy quay, không bao giờ NaN (shader đọc thẳng).
 */
export function huongDenButXuong(t: TruongSang, qMay: ArrayLike<number>): [number, number, number] {
  const [vx, vy, vz] = HUONG_DEN_BUT[t];
  const dq = Math.hypot(qMay[0]!, qMay[1]!, qMay[2]!, qMay[3]!);
  if (!Number.isFinite(dq) || dq < 1e-6) return chuanHuongDen([vx, vy, vz]);
  const x = qMay[0]! / dq, y = qMay[1]! / dq, z = qMay[2]! / dq, w = qMay[3]! / dq;
  // v' = v + 2w (q × v) + 2 q × (q × v)
  const cx = y * vz - z * vy, cy = z * vx - x * vz, cz = x * vy - y * vx;
  const rx = vx + 2 * (w * cx + y * cz - z * cy);
  const ry = vy + 2 * (w * cy + z * cx - x * cz);
  const rz = vz + 2 * (w * cz + x * cy - y * cx);
  return chuanHuongDen([rx, ry, rz], chuanHuongDen([vx, vy, vz]));
}

// ---------- K1: nhân đôi cạnh giác đáy ở kính lúp Xưởng ----------

/**
 * Cách kính lúp Xưởng cho thấy nhân đôi cạnh giác đáy (K1, co-che-moi.md mục 7):
 *   'bvh'   bậc Cao, khúc xạ BVH đang vẽ nhân đôi (khi đá đứng yên, khuc-xa-bvh.ts);
 *   'duong' hai đường cạnh đáy LineSegments thường (bậc Vừa; bậc Cao khi BVH chưa chạy hay đã hạ, mucHa ≥ 1);
 *   'chu'   bậc Thấp: không vẽ, nói bằng chữ;
 *   null    không có gì để nói: bài không ghi nhân đôi, không có số lưỡng chiết, đá đẳng hướng, đá thô hay mài tròn.
 */
export type CachNhanDoi = 'bvh' | 'duong' | 'chu' | null;

/** Kính lúp Xưởng vẽ sẵn ở độ phóng này (thang của bàn thẩm định 1–2,5; 10× nhìn gần): quy ước trình bày. */
export const PHONG_LUP_XUONG = 2.5;
/** Hai ảnh cạnh tách ít hơn chừng này (px CSS) thì coi như chập, câu kết quả không nói "hiện đôi". */
export const NGUONG_THAY_NHAN_DOI = 1.5;

/**
 * Đá này có nhân đôi cạnh giác để vẽ không: chỉ khi bài ghi (ts.nhanDoi, đọc từ chữ bài bằng nhanDoiTuBai) VÀ có số
 * lưỡng chiết > 0, không phải đá đẳng hướng, và có giác (không thô, không mài tròn). Không suy từ số lưỡng chiết.
 */
export function coNhanDoiCanh(ts: Pick<ThongSoDa, 'nhanDoi' | 'luongChiet' | 'quangTinh' | 'tho'>, mai: boolean): boolean {
  return !!ts.nhanDoi && (ts.luongChiet ?? 0) > 0 && ts.quangTinh?.loai !== 'dang-huong' && !ts.tho && !mai;
}

/** Chọn cách hiện theo bậc. bvhDoi = shader BVH đang gắn trên đá và chưa hạ chất lượng (mucHa 0). */
export function cachNhanDoiLup(co: boolean, bac: 'cao' | 'vua' | 'thap', bvhDoi: boolean): CachNhanDoi {
  if (!co) return null;
  if (bac === 'thap') return 'chu';
  return bac === 'cao' && bvhDoi ? 'bvh' : 'duong';
}

/**
 * Độ tách (px CSS) giữa hai ảnh của cạnh giác đáy khi nhìn theo hướng v (từ đá tới mắt, hệ thế giới), trục c của mẫu
 * trong hệ thế giới c; ghi hướng tách (đơn vị, hệ thế giới) vào out. Cùng công thức với kính lúp của bàn
 * (doTachNhanDoi · huongTachNhanDoi), ở PHONG_LUP_XUONG. Nhìn dọc trục c thì 0. Không in số này ra giao diện.
 */
export function doTachCanhLup(luongChiet: number | null | undefined, c: readonly [number, number, number],
  v: readonly [number, number, number], out: number[] = []): number {
  const goc = huongTachNhanDoi(c, v, out);
  return doTachNhanDoi(luongChiet, goc, PHONG_LUP_XUONG);
}

/** K1: cách đang cho thấy nhân đôi cạnh giác đáy, và lúc này hai ảnh có tách đủ để thấy không (Thấp: luôn false). */
export type TrangThaiNhanDoi = { cach: CachNhanDoi; thay: boolean };

/** K1: câu nhân đôi cạnh giác đáy của một đá theo trạng thái hình (null = không nói gì). */
export function cauNhanDoi(t: TrangThaiNhanDoi | null | undefined): string | null {
  if (!t?.cach) return null;
  if (t.cach === 'chu') return 'bài ghi cạnh sau hiện đôi; bậc Thấp không vẽ hai đường';
  if (!t.thay) return null;
  return t.cach === 'bvh' ? 'cạnh sau hiện đôi khi đá đứng yên' : 'cạnh sau hiện đôi';
}

// ---------- Dấu bề mặt (kính lúp Xưởng, ngọc trai) ----------
/**
 * Dấu trên bề mặt bài ghi, kính lúp Xưởng vẽ thành hình minh hoạ trên mặt viên. Chỉ ở Xưởng: không đưa vào kieuBaoThe
 * (ban.ts) để bàn thẩm định, hiển vi và hình bao thể của các đá khác không đổi.
 * - 'vet-xuoc': chuỗi vết xước; 'cho-det': chỗ dẹt; 'gon': gờ gợn, nếp nhăn.
 */
export type DauBeMat = 'vet-xuoc' | 'cho-det' | 'gon';

/**
 * Đọc dấu bề mặt từ các câu bao thể của bài (kiemDinh.baoThe). Chỉ câu nói về bề mặt (có chữ "bề mặt") mới tính,
 * để câu tả vết nứt bên trong không thành vết xước trên mặt. Không có câu thì rỗng.
 */
export function dauBeMat(chu: readonly string[]): DauBeMat[] {
  const kq = new Set<DauBeMat>();
  for (const c of chu) {
    const t = c.toLocaleLowerCase('vi');
    if (!/bề mặt/u.test(t)) continue;
    if (/vết xước|vết trầy/u.test(t)) kq.add('vet-xuoc');
    if (/chỗ dẹt|mặt dẹt|vết dẹt/u.test(t)) kq.add('cho-det');
    if (/gợn|nếp nhăn/u.test(t)) kq.add('gon');
  }
  return [...kq];
}

// Phần thuần của sân khấu Xưởng (san-khau.ts): đổi DaGame thành ThongSoDa cho vật liệu đá, và toán máy quay quỹ đạo.
// Không import three, không DOM: thử bằng node (thuan.test.ts). Không có số liệu riêng: mọi số đo đọc từ DaGame
// (dữ liệu game); thiếu thì để null / tắt hiệu ứng, như bàn thẩm định.
import type { DaSac3D, ThamSoPhanCuc, ThongSoDa, QuangTinh } from '../hop-dong.ts';
import { quangTinhCua, type DaGame } from '../../game/kiem-dinh.ts';
import { tuongPhanDaSac } from '../hieu-ung/cong-thuc.ts';
import { dangThoCua } from '../da/dang-tho.ts';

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
 * ẩn danh để "đổi sáng tối" thay màu như bàn, nên không vẽ đoán.
 */
export function daSac3D(d: DaSanKhau, phi = 0): DaSac3D | null {
  const m = d.kiemDinh?.daSacMau;
  if (!m || !m.tuBai || m.mau.length < 2) return null;
  const hex = m.mau.map((x) => x.hex);
  const mau = hex.length >= 3 ? ([hex[0]!, hex[1]!, hex[2]!] as const) : ([hex[0]!, hex[1]!] as const);
  return { mau, ten: m.mau.map((x) => x.chu), tuongPhan: tuongPhanDaSac(m.cuong), phi };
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

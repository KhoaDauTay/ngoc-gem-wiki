// Thị kính vẽ bằng WebGL (đợt hiệu ứng 3D 3.4/3.6, A6; kế hoạch hình trong dụng cụ #8 #9 #12 #13 #19 #20 L8).
// Mỗi dụng cụ một quad ShaderMaterial vẽ đè lên canvas sẵn có bằng setScissor/setViewport ngay sau lượt vẽ cảnh (và
// sau composer ở bậc Cao): không render target, 1 draw call. Bậc Cao, Vừa; bậc Thấp giữ thị kính SVG (ban-ui/thi-kinh.ts).
// Chỉ nhận trạng thái kiểu TrangThaiThiKinh (ban-ui/hop-dong.ts), không đọc `st` của bàn.
//
// Khúc xạ kế. Khớp 2D/3D: độ sáng mỗi hàng KHÔNG tính lại trong shader. Mỗi lần trạng thái đo đổi (xoay đá, kính phân
// cực, đèn, kéo sợi chỉ, đổi cửa sổ thang), CPU lấy mẫu matCatKhucXa (hieu-ung/cong-thuc.ts, cùng hàm thị kính SVG
// dùng) theo kênh R/G/B thành bảng 1D 4096 điểm phủ cả khung, shader chỉ đọc bảng (lọc tuyến tính). Sai số nội suy +
// làm tròn 8 bit < 0,01 ở cả cửa sổ phóng 0,10 lẫn toàn thang (test thi-kinh-gl.test.ts). Kết quả âm và ánh trắng
// (#9, #19) nằm trong matCatKhucXa nên tự khớp.
// Cùng ánh xạ toạ độ với SVG: y% = 6 + (n − a)/(b − a)·88 trong khung tròn đường kính 100, chiết suất thấp ở trên.
// Cửa sổ thang (#8): bên dựng truyền `cuaSo` (toàn thang khi mở, cửa sổ phóng khi kéo sợi chỉ). Đổi lớn (bề rộng lệch
// > 20% hay tâm lệch > nửa bề rộng) thì thị kính tự nội suy KX_CHUYEN_MS, lấy mẫu lại bảng mỗi khung; đổi nhỏ (bên dựng
// đã tự nội suy, hoặc sợi chỉ đi trong cửa sổ phóng) thì đặt thẳng. Giảm chuyển động: nhảy ngay.
// Thang: bước vạch suy từ bề rộng cửa sổ (buocThang: toàn thang vạch 0,01 số mỗi 0,05; phóng vạch 0,005 số mỗi 0,01),
// vẽ bằng khoảng cách (sắc ở mọi cỡ). Vạch đổi màu theo nền (sáng trên vùng tối, đen trên vùng sáng). Số (L8): chữ
// #f3ece2 viền đen (viền dựng trong shader bằng 8 lần lấy mẫu atlas), đọc được trên cả vùng tối lẫn vùng sáng, quầng
// mép chỉ làm tối số một nửa. Atlas số từ chu-canvas.ts (font site), 1,30 … 1,86 mỗi 0,01.
// Đo điểm (#19): `diem` → nền sáng đều mờ NEN_DIEM, một đốm giọt dầu 14×8 đơn vị khung ở y(chi), mỗi hàng của đốm sáng
// theo bảng tại chiết suất hàng đó (đúng doSangDiem của cong-thuc.ts). `nhoe` nhân vào kq.doSac trước khi lấy mẫu.
// Quầng tối mép + thị sai: con ngươi lệch theo con trỏ (≤ 6% đường kính), chỉ khi người chơi rê chuột; giảm chuyển
// động thì không lệch. Không hoạt cảnh tự chạy.
//
// Kính lưỡng sắc (#12, #13): quad thứ hai. Hai ô theo O_LS (ban-ui/hop-dong.ts, cùng hằng SVG đọc): x 12–50 | 50–88,
// y 27–73, sát nhau, không vạch tối, mép chung mềm O_LS.mem (pha tuyến tính hai màu). Màu mỗi ô là màu do oLuongSac
// tính (bên dựng truyền tt.mau, cùng số thị kính SVG tô): shader không tính màu, chỉ nhân màu đó với độ sáng TƯƠNG ĐỐI
// của ảnh đá thật nhìn từ lỗ vào (dung-cu/luong-sac.ts), nên ở giữa đá màu ô đúng bằng tt.mau. Nền sau đá không phân
// cực: hai ô như nhau, xám theo độ chói. Bậc Thấp hoặc chưa có ảnh: tô phẳng như SVG.
// Màu ô đổi dần (≤ 15% khoảng cách mỗi khung) khi đổi hướng hay mở; đang kéo xoay (`dangKeo`) thì đặt thẳng.
// Vạch khắc 0/45/90/135° (và đối xứng) trên vành quay theo `yaw`, khớp vạch trên ống 3D; không số.
//
// Quả cầu hội tụ (#20): quad thứ ba, hình giao thoa qua kính bắt chéo theo cuongDoGiaoThoa (cong-thuc.ts), ba kênh ở
// 650/550/450 nm (số vòng tỉ lệ 550/λ) cho vòng màu kiểu Newton. Không nhãn, không số.
import * as THREE from 'three';
import type { Bac, NguCanh, PhanCanh } from '../hop-dong.ts';
import {
  cuongDoGiaoThoa, DOM_DIEM_RONG, easeInOut, matCatKhucXa, NEN_DIEM, nuaCaoDiem, taoKetQuaKhucXa,
  type KetQuaKhucXa, type LoaiGiaoThoa,
} from '../hieu-ung/cong-thuc.ts';
import { veChu } from '../nen/chu-canvas.ts';
import type { AnhLuongSac } from './dung-cu/luong-sac.ts';
import { KX_CHUYEN_MS, O_LS, type HinhHoiTu } from '../../game/ban-ui/hop-dong.ts';

export { O_LS };

/** Khung tròn của thị kính, px CSS tính từ góc trên trái của canvas. */
export type KhungThiKinh = { x: number; y: number; r: number };

/** Trạng thái đo khúc xạ kế (khớp TrangThaiKhucXaCanh của ban-ui/hop-dong.ts). */
export type TrangThaiKhucXaGl = {
  kq: KetQuaKhucXa;
  den: 'natri' | 'trang';
  chi: number;
  /** Cửa sổ thang đang hiện [chiết suất mép dưới khung, mép trên]. Đổi lớn thì thị kính tự nội suy KX_CHUYEN_MS. */
  cuaSo: readonly [number, number];
  /** Góc kính phân cực ở thị kính (độ), null = không đặt kính. Chỉ vẽ vạch chỉ hướng trên vành. */
  gocPC: number | null;
  /** Đo điểm cabochon: đốm giọt dầu tại y(chi) thay cho vạch ngang (#19). */
  diem?: boolean;
  /** Nhân vào kq.doSac (chưa có giọt dầu / chưa đậy nắp, quy ước trình bày). Thiếu = 1. */
  nhoe?: number;
  /** Đang kéo sợi chỉ / xoay đá: bên dựng gọi lại mỗi khung, bảng lấy mẫu lại mỗi lần gọi. */
  dangKeo?: boolean;
};

/** Trạng thái thị kính lưỡng sắc: màu hai ô (sRGB hex, do oLuongSac tính), góc xoay kính, đang kéo. */
export type TrangThaiLuongSacGl = {
  mau: readonly [string, string];
  /** Góc xoay kính (độ): vạch 0/45/90/135 trên vành quay theo. Thiếu = không vẽ vạch. */
  yaw?: number;
  /** Đang kéo xoay: màu ô đặt thẳng, không damp. */
  dangKeo?: boolean;
};

/** Trạng thái quả cầu hội tụ (#20): loại hình (null = trường tối, không hình), góc đá (độ), tiến độ hạ cầu 0–1. */
export type TrangThaiHoiTuGl = { hinh: HinhHoiTu | null; goc: number; tien?: number };

export type ThiKinhGl = PhanCanh & {
  /** Bậc hiện tại vẽ được thị kính GL (Cao, Vừa). */
  coThe(): boolean;
  /**
   * Mở/cập nhật (tt khác null) hoặc đóng (null). Trả true nếu GL đang vẽ (UI ẩn phần hình của SVG, giữ nút và vành);
   * false ở bậc Thấp hoặc lỗi: UI vẽ SVG như cũ. Gọi lại mỗi khi trạng thái đo đổi (đang kéo: mỗi khung).
   */
  datKhucXa(tt: TrangThaiKhucXaGl | null, khung?: KhungThiKinh | null): boolean;
  /**
   * Thị kính kính lưỡng sắc: mở/cập nhật (tt khác null) hoặc đóng (null). `anh` = ảnh thật từ lỗ vào (ls.anh); null
   * thì tô phẳng. Trả true nếu GL đang vẽ (UI ẩn hai ô màu và vạch vành của SVG, giữ tên màu, nút); false ở bậc Thấp.
   */
  datLuongSac(tt: TrangThaiLuongSacGl | null, anh?: AnhLuongSac | null, khung?: KhungThiKinh | null): boolean;
  /**
   * Quả cầu hội tụ (#20): mở/cập nhật (tt khác null) hoặc đóng (null). Khung mặc định: giữa, bán kính 30% cạnh ngắn.
   * Trả true nếu GL đang vẽ; false ở bậc Thấp (UI vẽ SVG).
   */
  datHoiTu(tt: TrangThaiHoiTuGl | null, khung?: KhungThiKinh | null): boolean;
  /** Đặt khung tròn (px CSS so với canvas). Không gọi thì dùng khung mặc định giống SVG: giữa, bán kính 36% cạnh ngắn. */
  datKhung(k: KhungThiKinh | null): void;
  /** Vẽ đè lên canvas. Lớp ghép gọi ngay sau hk.ve() trong datVe. Không làm gì khi đóng. */
  ve(): void;
  /** Độ hiện 0–1 (ghé mắt khúc xạ kế: hiện dần 200 ms do lớp ghép tính; giảm chuyển động thì 1 ngay). Uniform, không biên dịch lại. */
  datDoMo(a: number): void;
};

// ---- Màu trường sáng / tối (trang trí, cùng giá trị thị kính SVG; không phải số đo) ----
const SANG_NATRI = '#e6d77c';
const SANG_TRANG = '#cfe08a';
const TOI = '#14160f';
const MAU_CHI = '#6e1b17';
const MAU_PC = '#ffd27a';
/** Chữ số thang (L8): kem sáng, viền đen. */
export const MAU_SO = '#f3ece2';
const MAU_VACH_SANG = '#e9e2d4';

/** Số điểm bảng 1D: 4096 để mép natri (rộng 0,001) vẫn khớp ±0,01 ở toàn thang ≈ 0,47 (≈ 9 điểm qua mép). */
export const SO_DIEM = 4096;
/** Thang có số: 1,30 … 1,86 mỗi 0,01 (phủ toàn thang 1,35 → giới hạn + 0,02 và mọi cửa sổ phóng). */
const SO_DAU = 130;
const SO_CUOI = 186;
const SO_O = SO_CUOI - SO_DAU + 1;
/**
 * Ô số trong atlas (px) và trong khung (đơn vị khung 100). Chữ cao ~64% ô (CO_SO / 96): cỡ chữ ≈ 6,4 đơn vị khung,
 * tức ≈ 15 px CSS khi thị kính rộng 240 px (điện thoại 375). Ô 128 × 68 px (57 ô = 3876 px, dưới giới hạn texture 4096
 * của GPU điện thoại) ≈ 1 texel / px thiết bị ở cỡ đó: sắc mà không nặng. Trước đây chữ 40/96 trong ô 80 × 48 px
 * (≈ 10 px CSS, kéo giãn từ ~20 px atlas) nên nhỏ và mờ.
 */
const O_RONG = 128, O_CAO = 68;
const O_W = 19, O_H = 10, O_TAM_X = 27.5;
/** Cỡ chữ số trong ô veChu (canvas logic cao 96); bề rộng logic theo đúng tỉ lệ ô để không méo chữ. */
const CO_SO = 61;
const RONG_SO = Math.round((96 * O_RONG) / O_CAO);
/** Nửa bề dày viền đen của số (đơn vị khung). */
const VIEN_SO = 0.5;

/** Phần chiết suất ứng với hàng y% (0–100) của khung: cùng ánh xạ SVG. */
export function bienBang(a: number, b: number): [number, number] {
  const w = b - a;
  return [a - (6 / 88) * w, b + (6 / 88) * w];
}

/**
 * Lấy mẫu matCatKhucXa vào bảng RGBA8 (SO_DIEM điểm) phủ cả khung [x0, x1]. Natri: một kênh chép ra ba; ánh trắng:
 * mỗi kênh một mặt cắt (viền màu theo tán sắc của bài). Không cấp phát. Thuần (dùng được trong test node).
 */
export function layMauBang(kq: KetQuaKhucXa, den: 'natri' | 'trang', x0: number, x1: number, out: Uint8Array): void {
  const n = out.length >> 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1);
    let r: number, g: number, b: number;
    if (den === 'natri') r = g = b = matCatKhucXa(x, kq);
    else { r = matCatKhucXa(x, kq, 0); g = matCatKhucXa(x, kq, 1); b = matCatKhucXa(x, kq, 2); }
    out[i * 4] = Math.round(r * 255);
    out[i * 4 + 1] = Math.round(g * 255);
    out[i * 4 + 2] = Math.round(b * 255);
    out[i * 4 + 3] = 255;
  }
}

/** Đọc bảng như shader (lọc tuyến tính giữa hai điểm), kênh k, tại chiết suất x. Dùng để test khớp 2D/3D. */
export function docBang(bang: Uint8Array, x0: number, x1: number, x: number, k: 0 | 1 | 2 = 0): number {
  const n = bang.length >> 2;
  const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))) * (n - 1);
  const i = Math.min(n - 2, Math.floor(t));
  const f = t - i;
  return (bang[i * 4 + k]! * (1 - f) + bang[(i + 1) * 4 + k]! * f) / 255;
}

/** Chép kq sang out với doSac × nhoe (#19: mép nhoè khi chưa đậy nắp). Không cấp phát. */
export function apNhoe(kq: KetQuaKhucXa, nhoe: number, out: KetQuaKhucXa): KetQuaKhucXa {
  out.so = kq.so;
  out.n[0] = kq.n[0]; out.n[1] = kq.n[1];
  out.dam[0] = kq.dam[0]; out.dam[1] = kq.dam[1];
  out.am = kq.am;
  out.khongDuLieu = kq.khongDuLieu;
  out.chatLong = kq.chatLong;
  out.rongChatLong = kq.rongChatLong;
  out.doSac = kq.doSac * Math.max(1, nhoe);
  out.lechMau[0] = kq.lechMau[0]; out.lechMau[1] = kq.lechMau[1]; out.lechMau[2] = kq.lechMau[2];
  out.chenh = kq.chenh;
  return out;
}

const BUOC_NHO = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05] as const;
const BUOC_SO = [0.01, 0.02, 0.05, 0.1] as const;
/**
 * Bước vạch thang theo bề rộng cửa sổ w (quy ước trình bày): [vạch nhỏ, vạch dài có số]. Vạch nhỏ: bước nhỏ nhất cho
 * ≤ 48 vạch trong khung; số: bước nhỏ nhất cách nhau ≥ 8,5 đơn vị khung và là bội của vạch nhỏ. Cửa sổ 0,10 →
 * [0,005; 0,01]; toàn thang ≈ 0,46 → [0,01; 0,05].
 */
export function buocThang(w: number): [number, number] {
  const ww = Math.max(1e-4, w);
  let nho: number = BUOC_NHO[BUOC_NHO.length - 1]!;
  for (const b of BUOC_NHO) if (ww / b <= 48) { nho = b; break; }
  let so: number = BUOC_SO[BUOC_SO.length - 1]!;
  for (const b of BUOC_SO) {
    const boi = Math.round(b / nho);
    if (b >= nho - 1e-9 && Math.abs(boi * nho - b) < 1e-9 && (88 * b) / ww >= 8.5) { so = b; break; }
  }
  return [nho, Math.max(so, nho)];
}

/** Đổi cửa sổ có lớn tới mức phải nội suy (bề rộng lệch > 20% hoặc tâm lệch > nửa bề rộng) không. */
export function doiCuaSoLon(cu: readonly [number, number], moi: readonly [number, number]): boolean {
  const w0 = cu[1] - cu[0], w1 = moi[1] - moi[0];
  const w = Math.max(1e-6, Math.min(w0, w1));
  if (Math.abs(w1 - w0) > 0.2 * Math.max(1e-6, w0)) return true;
  return Math.abs((moi[0] + moi[1]) / 2 - (cu[0] + cu[1]) / 2) > 0.5 * w;
}

/**
 * Độ sáng đo điểm như shader tính (đọc bảng thay cho matCatKhucXa): cùng công thức doSangDiem của cong-thuc.ts.
 * Bảng phủ [x0, x1] = bienBang(a, b). Dùng để test khớp.
 */
export function doSangDiemBang(bang: Uint8Array, x0: number, x1: number, xKhung: number, yKhung: number,
  a: number, b: number, chi: number, k: 0 | 1 | 2 = 0): number {
  const n = a + ((yKhung - 6) / 88) * (b - a);
  const u = (xKhung - 50) / (DOM_DIEM_RONG / 2);
  const v = (n - chi) / Math.max(1e-9, nuaCaoDiem(a, b));
  const r = Math.sqrt(u * u + v * v);
  const trong = 1 - easeInOut((r - 0.85) / 0.15);
  if (trong <= 0) return NEN_DIEM;
  return NEN_DIEM + (docBang(bang, x0, x1, n, k) - NEN_DIEM) * trong;
}

// ---- Lưỡng sắc ----
const NEN_LS = '#0d0d0f';
/** Hệ số damp (1/s) và trần mỗi khung (kế hoạch 3.6: màu ô không nhảy quá 15% khoảng cách mỗi khung). */
const DAMP_LS = 9;
export const TRAN_BUOC_LS = 0.15;

/**
 * Một bước đổi màu ô: phần khoảng cách còn lại đi được trong dt giây = min(15%, 1 − e^(−λ·dt)); giảm chuyển động hoặc
 * đang kéo → 1. Thuần, dùng trong test.
 */
export function phanBuocMau(dtGiay: number, giam: boolean, dangKeo = false): number {
  if (giam || dangKeo) return 1;
  return Math.min(TRAN_BUOC_LS, 1 - Math.exp(-DAMP_LS * Math.max(0, dtGiay)));
}

/** Điểm (x, y) đơn vị khung thuộc ô nào: 1, 2, 0 = ngoài ô (nền). Không có vạch chia (#12). Cùng hình SVG. */
export function oCuaDiem(x: number, y: number): 0 | 1 | 2 {
  if (y < O_LS.y0 || y > O_LS.y1 || x < O_LS.x0 || x > O_LS.x1) return 0;
  return x < O_LS.xGiua ? 1 : 2;
}

/** Phần màu ô 2 tại cột x (mép chung mềm O_LS.mem, pha tuyến tính): 0 bên ô 1, 1 bên ô 2, 0,5 đúng giữa. */
export function tronMep(x: number): number {
  const m = O_LS.mem / 2;
  return Math.min(1, Math.max(0, (x - (O_LS.xGiua - m)) / (2 * m)));
}

// ---- Quả cầu hội tụ ----
/** Bước sóng ba kênh (nm) và số vòng ở 550 nm (quy ước trình bày, cùng mặc định cuongDoGiaoThoa). */
export const BUOC_SONG_HT = [650, 550, 450] as const;
const VONG_HT = 3;
const QUAY_HT = 1.1;
const TACH_HT = 0.45;
/** Bán kính đĩa hình giao thoa (đơn vị khung 100). */
const R_HT = 48;
const LOAI_HT: Record<HinhHoiTu, LoaiGiaoThoa> = { 'chu-thap': 'don-truc', hyperbol: 'luong-truc', 'mat-bo': 'mat-bo' };
const SO_LOAI: Record<LoaiGiaoThoa, number> = { 'dang-huong': 0, 'don-truc': 1, 'luong-truc': 2, 'mat-bo': 3 };
export const loaiHoiTu = (h: HinhHoiTu | null): LoaiGiaoThoa => (h ? LOAI_HT[h] : 'dang-huong');

/**
 * Tham số giao thoa kênh k (0/1/2 = R/G/B): số vòng tỉ lệ 550/λ, góc quay tâm mắt bò tỉ lệ (550/λ)² (tán sắc quay,
 * quy ước trình bày). Shader dùng đúng các số này.
 */
export function thamSoHoiTu(k: 0 | 1 | 2, gocRad: number): { vong: number; xoay: number; tachTruc: number; quayTam: number } {
  const t = 550 / BUOC_SONG_HT[k];
  return { vong: VONG_HT * t, xoay: gocRad, tachTruc: TACH_HT, quayTam: QUAY_HT * t * t };
}

/**
 * Cường độ RGB như shader quả cầu hội tụ tính tại điểm khung (xKhung, yKhung) 0–100 (y xuống dưới). Ghi vào out.
 * Bản GLSL trong MANH_HT là bản dịch từng dòng của cuongDoGiaoThoa; test so hàm này với cuongDoGiaoThoa.
 */
export function giaoThoaKhung(xKhung: number, yKhung: number, hinh: HinhHoiTu | null, gocDo: number,
  out: number[] | Float32Array): void {
  const x = (xKhung - 50) / R_HT, y = -(yKhung - 50) / R_HT;
  const loai = loaiHoiTu(hinh);
  const g = (gocDo * Math.PI) / 180;
  for (let k = 0; k < 3; k++) out[k] = cuongDoGiaoThoa(x, y, loai, thamSoHoiTu(k as 0 | 1 | 2, g));
}

const f1 = (x: number) => x.toFixed(1);
const f3 = (x: number) => x.toFixed(3);

const DINH = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Phần chung: mặt nạ tròn, quầng, viền. */
const CHUNG = /* glsl */ `
varying vec2 vUv;
uniform vec2 uThiSai;  // lệch con ngươi, đơn vị khung (y xuống dưới)
uniform float uPx;     // số đơn vị khung ứng với 1 px màn hình
uniform float uDoMo;   // 0–1: hiện dần
float doan(float v, float a, float b) { return smoothstep(a - uPx * 0.5, a + uPx * 0.5, v) * (1.0 - smoothstep(b - uPx * 0.5, b + uPx * 0.5, v)); }
float quangToi(vec2 c) { return 1.0 - 0.85 * smoothstep(36.0, 54.0, length(c - uThiSai)); }
float vienDen(float r) { return smoothstep(48.6 - uPx, 49.3, r); }
`;

const MANH = /* glsl */ `
${CHUNG}
uniform sampler2D uBang;
uniform sampler2D uSo;
uniform vec3 uSang;
uniform vec3 uToi;
uniform vec3 uMauChi;
uniform vec3 uMauPC;
uniform vec3 uMauSo;
uniform vec3 uMauVach;
uniform vec4 uCuaSo;   // a, b, x0, x1
uniform vec3 uBuoc;    // vạch nhỏ, vạch có số, tỉ số (số nguyên)
uniform float uChi;
uniform float uGocPC;  // rad; < -50 = không có kính phân cực
uniform float uDiem;   // 1 = đo điểm (đốm giọt dầu)
uniform float uNuaCao; // nửa chiều cao đốm, đơn vị chiết suất

float nTuY(float y) { return uCuaSo.x + (y - 6.0) / 88.0 * (uCuaSo.y - uCuaSo.x); }
float yTuN(float n) { return 6.0 + (n - uCuaSo.x) / (uCuaSo.y - uCuaSo.x) * 88.0; }
float soA(vec2 o, float hang) {
  o = clamp(o, 0.0, 1.0);
  return texture2D(uSo, vec2(o.x, 1.0 - (hang + o.y) / ${f1(SO_O)})).a;
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * 100.0;
  vec2 c = p - 50.0;
  float r = length(c);
  float matNa = 1.0 - smoothstep(50.0 - uPx * 1.5, 50.0, r);
  if (matNa <= 0.0) discard;

  // Trường sáng/tối: đọc bảng matCatKhucXa.
  float n = nTuY(p.y);
  float t = clamp((n - uCuaSo.z) / (uCuaSo.w - uCuaSo.z), 0.0, 1.0);
  vec3 I = texture2D(uBang, vec2(t, 0.5)).rgb;
  if (uDiem > 0.5) {
    // Đốm giọt dầu (doSangDiem): nền sáng mờ, trong đốm mỗi hàng theo bảng; mép mềm 15% bán kính cuối.
    float u = (p.x - 50.0) / ${f1(DOM_DIEM_RONG / 2)};
    float v = (n - uChi) / max(uNuaCao, 1e-9);
    float e = clamp((sqrt(u * u + v * v) - 0.85) / 0.15, 0.0, 1.0);
    float trong = 1.0 - e * e * (3.0 - 2.0 * e);
    I = vec3(${f3(NEN_DIEM)}) + (I - vec3(${f3(NEN_DIEM)})) * trong;
  }
  vec3 mau = mix(uToi, uSang, I);
  float sangNen = dot(I, vec3(0.3333));

  // Vạch thang: nhỏ mỗi uBuoc.x (x 38–43), dài mỗi uBuoc.y (x 38–46), nét 0,5. Sáng trên vùng tối, đen trên vùng sáng.
  float k = floor(n / uBuoc.x + 0.5);
  float dy = abs(p.y - yTuN(k * uBuoc.x));
  float lon = 1.0 - step(0.5, mod(k + 0.25, uBuoc.z));
  float ngang = doan(p.x, 38.0, mix(43.0, 46.0, lon));
  float vach = (1.0 - smoothstep(0.25 - uPx * 0.5, 0.25 + uPx * 0.5, dy)) * ngang;
  vec3 mauVach = mix(uMauVach, vec3(0.0), smoothstep(0.35, 0.6, sangNen));
  mau = mix(mau, mauVach, vach * 0.8);

  // Số của vạch dài gần nhất (atlas dọc, mỗi ô một số 1,30 … 1,86): chữ kem, viền đen dựng bằng 8 lần lấy mẫu.
  float k2 = floor(n / uBuoc.y + 0.5);
  float giaTri = k2 * uBuoc.y;
  float hang = floor(giaTri * 100.0 + 0.5) - ${f1(SO_DAU)};
  vec2 o = vec2((p.x - ${f1(O_TAM_X - O_W / 2)}) / ${f1(O_W)}, (p.y - (yTuN(giaTri) - ${(O_H / 2).toFixed(2)})) / ${O_H.toFixed(2)});
  float phuSo = 0.0;
  if (hang >= 0.0 && hang < ${f1(SO_O)} && o.x >= -0.05 && o.x <= 1.05 && o.y >= -0.1 && o.y <= 1.1) {
    float a = soA(o, hang);
    vec2 d = vec2(${f3(VIEN_SO / O_W)}, ${f3(VIEN_SO / O_H)});
    float vien = a;
    vien = max(vien, soA(o + vec2(d.x, 0.0), hang));
    vien = max(vien, soA(o - vec2(d.x, 0.0), hang));
    vien = max(vien, soA(o + vec2(0.0, d.y), hang));
    vien = max(vien, soA(o - vec2(0.0, d.y), hang));
    vien = max(vien, soA(o + d * 0.7071, hang));
    vien = max(vien, soA(o - d * 0.7071, hang));
    vien = max(vien, soA(o + vec2(d.x, -d.y) * 0.7071, hang));
    vien = max(vien, soA(o + vec2(-d.x, d.y) * 0.7071, hang));
    mau = mix(mau, vec3(0.0), vien * 0.92);
    mau = mix(mau, uMauSo, a);
    phuSo = vien;
  }

  // Sợi chỉ: đường ngang nét 0,7 + tam giác nhỏ phía trên ở giữa. Đo điểm: đường chỉ chừa chỗ đốm.
  float yc = yTuN(uChi);
  float chi = 1.0 - smoothstep(0.35 - uPx * 0.5, 0.35 + uPx * 0.5, abs(p.y - yc));
  if (uDiem > 0.5) chi *= smoothstep(${f1(DOM_DIEM_RONG / 2 + 0.8)}, ${f1(DOM_DIEM_RONG / 2 + 1.4)}, abs(p.x - 50.0));
  float u2 = (yc - p.y) / 2.4;
  float tg = step(0.0, u2) * step(u2, 1.0) * (1.0 - smoothstep(u2 - uPx, u2 + uPx, abs(p.x - 50.0)));
  mau = mix(mau, uMauChi, max(chi, tg));

  // Vạch hướng truyền của kính phân cực trên vành (hai đầu đối xứng).
  if (uGocPC > -50.0) {
    vec2 h = vec2(sin(uGocPC), -cos(uGocPC));
    float doc = abs(dot(c, h));
    float lech = abs(dot(c, vec2(-h.y, h.x)));
    float pc = doan(doc, 42.0, 48.5) * (1.0 - smoothstep(0.6 - uPx * 0.5, 0.6 + uPx * 0.5, lech));
    mau = mix(mau, uMauPC, pc);
  }

  // Quầng tối (số chỉ tối một nửa để còn đọc được ở mép); vành đen mảnh ở mép.
  float q = quangToi(c);
  q = mix(q, sqrt(q), phuSo);
  gl_FragColor = vec4(mau * q * (1.0 - vienDen(r)), matNa * uDoMo);
}
`;

const MANH_LS = /* glsl */ `
${CHUNG}
uniform sampler2D uAnh;
uniform sampler2D uSau;
uniform float uCoAnh;
uniform vec3 uSo;      // near, far, ngưỡng độ sâu tuyến tính (xa hơn ngưỡng là nền)
uniform vec3 uO1;      // màu ô 1 (sRGB)
uniform vec3 uO2;      // màu ô 2 (sRGB)
uniform vec3 uNen;
uniform vec3 uMauVach;
uniform float uYaw;    // rad; < -50 = không vẽ vạch vành

float sauTT(vec2 uv) {
  float d = texture2D(uSau, uv).r;
  return uSo.x * uSo.y / (uSo.y - d * (uSo.y - uSo.x));
}
float doChoi(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float matNaDa(vec2 uv) { return 1.0 - smoothstep(uSo.z * 0.985, uSo.z * 1.015, sauTT(uv)); }

// Màu ô (mot = ô 1) tại điểm khung p; Lc = độ chói trung bình vùng giữa đá.
vec3 veO(bool mot, vec2 p, float Lc) {
  vec3 mauO = mot ? uO1 : uO2;
  float x0 = mot ? ${f1(O_LS.x0)} : ${f1(O_LS.xGiua)};
  float w = mot ? ${f1(O_LS.xGiua - O_LS.x0)} : ${f1(O_LS.x1 - O_LS.xGiua)};
  vec2 uv = clamp(vec2((p.x - x0) / w, 1.0 - (p.y - ${f1(O_LS.y0)}) / ${f1(O_LS.y1 - O_LS.y0)}), 0.0, 1.0);
  if (uCoAnh < 0.5) return mauO;
  vec3 rgb = texture2D(uAnh, uv).rgb;
  float L = doChoi(rgb);
  float da = matNaDa(uv);
  // Độ sáng tương đối (tuyến tính) → hệ số sRGB; điểm loé rất sáng ngả về trắng.
  float k = Lc > 1e-4 ? clamp(L / Lc, 0.0, 3.0) : 1.0;
  float ks = pow(k, 1.0 / 2.2);
  vec3 mauDa = mauO * min(ks, 1.0) + vec3(1.0) * max(ks - 1.0, 0.0) * 0.45;
  vec3 mauNen = vec3(pow(clamp(L, 0.0, 1.0), 1.0 / 2.2));
  vec3 mau = mix(mauNen, mauDa, da);
  // Tối dần ở mép mỗi ô (ảnh của lỗ vào chữ nhật).
  vec2 e = (uv - 0.5) * vec2(1.7, 1.5);
  return mau * (1.0 - 0.3 * smoothstep(0.55, 1.05, length(e)));
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * 100.0;
  vec2 c = p - 50.0;
  float r = length(c);
  float matNa = 1.0 - smoothstep(50.0 - uPx * 1.5, 50.0, r);
  if (matNa <= 0.0) discard;

  vec3 mau = uNen;
  float trongO = doan(p.y, ${f1(O_LS.y0)}, ${f1(O_LS.y1)}) * doan(p.x, ${f1(O_LS.x0)}, ${f1(O_LS.x1)});
  if (trongO > 0.0) {
    float Lc = 0.0;
    if (uCoAnh > 0.5) {
      // Độ chói trung bình vùng giữa đá (5 điểm, chỉ điểm thuộc đá): ở giữa đá màu ô đúng bằng màu oLuongSac.
      float tong = 0.0, w = 0.0, m;
      vec2 q;
      q = vec2(0.5, 0.5); m = matNaDa(q); tong += m * doChoi(texture2D(uAnh, q).rgb); w += m;
      q = vec2(0.3, 0.5); m = matNaDa(q); tong += m * doChoi(texture2D(uAnh, q).rgb); w += m;
      q = vec2(0.7, 0.5); m = matNaDa(q); tong += m * doChoi(texture2D(uAnh, q).rgb); w += m;
      q = vec2(0.5, 0.3); m = matNaDa(q); tong += m * doChoi(texture2D(uAnh, q).rgb); w += m;
      q = vec2(0.5, 0.7); m = matNaDa(q); tong += m * doChoi(texture2D(uAnh, q).rgb); w += m;
      Lc = w > 0.5 ? tong / w : 0.0;
    }
    // Hai ô sát nhau, không vạch tối: mép chung mềm ${O_LS.mem} đơn vị (tronMep).
    float tb = clamp((p.x - ${f3(O_LS.xGiua - O_LS.mem / 2)}) / ${f3(O_LS.mem)}, 0.0, 1.0);
    vec3 mo;
    if (tb <= 0.0) mo = veO(true, p, Lc);
    else if (tb >= 1.0) mo = veO(false, p, Lc);
    else mo = mix(veO(true, p, Lc), veO(false, p, Lc), tb);
    mau = mix(uNen, mo, trongO);
  }

  float q = quangToi(c);
  mau *= q;
  // Vạch khắc vành mỗi 45° quay theo góc kính (vạch dài ở 0/90/180/270°); vẽ sau quầng để không chìm.
  if (uYaw > -50.0 && r > 40.0) {
    float goc = atan(c.x, -c.y) - uYaw;
    float buoc = 0.785398;
    float kk = floor(goc / buoc + 0.5);
    float lechGoc = abs(goc - kk * buoc);
    float lech = r * sin(lechGoc);
    float dai = 1.0 - step(0.5, mod(abs(kk) + 0.25, 2.0));
    float vv = doan(r, mix(45.0, 41.5, dai), 48.4) * (1.0 - smoothstep(0.45 - uPx * 0.5, 0.45 + uPx * 0.5, lech));
    mau = mix(mau, uMauVach, vv * 0.85);
  }
  gl_FragColor = vec4(mau * (1.0 - vienDen(r)), matNa * uDoMo);
}
`;

const MANH_HT = /* glsl */ `
${CHUNG}
uniform float uLoai;   // 0 đẳng hướng, 1 đơn trục, 2 lưỡng trục, 3 mắt bò
uniform vec3 uVong;    // số vòng mỗi kênh (550/λ)
uniform vec3 uQuay;    // góc quay tâm mắt bò mỗi kênh
uniform float uXoay;   // rad, góc đá
uniform float uTach;   // nửa khoảng cách hai mắt trục
uniform float uTien;   // 0–1 hạ cầu
uniform vec3 uSangHT;

const float PI = 3.14159265;
float atan2s(float y, float x) { return atan(y, abs(x) < 1e-7 && abs(y) < 1e-7 ? 1e-7 : x); }
// Bản dịch từng dòng của cuongDoGiaoThoa (hieu-ung/cong-thuc.ts).
float giaoThoa(vec2 q, float N, float quay) {
  float r2 = dot(q, q);
  if (r2 > 1.0 || uLoai < 0.5) return 0.0;
  if (uLoai > 1.5 && uLoai < 2.5) {
    vec2 cc = vec2(cos(uXoay), sin(uXoay)) * uTach;
    vec2 a1 = q - cc, a2 = q + cc;
    float psi = (atan2s(a1.y, a1.x) + atan2s(a2.y, a2.x)) * 0.5;
    float tich = length(a1) * length(a2);
    float sd = sin(PI * N * tich / (1.0 + uTach * uTach));
    float s2 = sin(2.0 * psi);
    return s2 * s2 * sd * sd;
  }
  float s2 = sin(2.0 * atan2s(q.y, q.x));
  float sd = sin(PI * N * r2);
  float uni = s2 * s2 * sd * sd;
  if (uLoai < 1.5) return uni;
  float t = r2 * N;
  float w = exp(-2.5 * t * t);
  float qq = sin(quay);
  return (1.0 - w) * uni + w * qq * qq;
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * 100.0;
  vec2 c = p - 50.0;
  float r = length(c);
  float matNa = 1.0 - smoothstep(50.0 - uPx * 1.5, 50.0, r);
  if (matNa <= 0.0) discard;
  vec2 q = vec2(c.x, -c.y) / ${f1(R_HT)};
  vec3 I = vec3(giaoThoa(q, uVong.r, uQuay.r), giaoThoa(q, uVong.g, uQuay.g), giaoThoa(q, uVong.b, uQuay.b));
  vec3 mau = vec3(0.02) + I * uSangHT;
  gl_FragColor = vec4(mau * quangToi(c) * (1.0 - vienDen(r)), matNa * uDoMo * uTien);
}
`;

/** Atlas số thang từ veChu (font site, màu trắng: shader chỉ đọc kênh a). Vẽ lại ô khi font thật nạp xong. */
function taoAtlasSo(yeuCauVe: () => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = O_RONG;
  c.height = O_CAO * SO_O;
  const g = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace; // chỉ đọc kênh a
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  // Thu nhỏ ~2,8× từ canvas veChu: lọc chất lượng cao (mặc định "low" dễ răng cưa, nét mảnh nhoè).
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  const ve = (i: number, nguon: CanvasImageSource) => {
    g.clearRect(0, i * O_CAO, O_RONG, O_CAO);
    g.drawImage(nguon, 0, i * O_CAO, O_RONG, O_CAO);
  };
  for (let i = 0; i < SO_O; i++) {
    const chu = ((SO_DAU + i) / 100).toFixed(2).replace('.', ',');
    let t: THREE.CanvasTexture | null = null;
    t = veChu(chu, {
      font: 'be-vietnam', co: CO_SO, mau: '#fff', rong: RONG_SO,
      khiVeLai: () => {
        if (!t) return;
        ve(i, t.image as HTMLCanvasElement);
        tex.needsUpdate = true;
        yeuCauVe();
      },
    });
    ve(i, t.image as HTMLCanvasElement);
    t.dispose(); // texture chưa từng lên GPU; giữ canvas của nó cho lần vẽ lại
  }
  tex.needsUpdate = true;
  return tex;
}

export function taoThiKinhGl(nc: NguCanh): ThiKinhGl {
  const { renderer, canvas, giam } = nc;
  let bac: Bac = nc.bac;
  /** Chế độ đang vẽ: khúc xạ kế, lưỡng sắc, quả cầu hội tụ, hoặc đóng. */
  let cheDo: 'kx' | 'ls' | 'ht' | null = null;
  let mo = false;
  let khungNgoai: KhungThiKinh | null = null;
  const khung: KhungThiKinh = { x: 0, y: 0, r: 0 };
  const coThe = () => bac !== 'thap';

  const bang = new Uint8Array(SO_DIEM * 4);
  const texBang = new THREE.DataTexture(bang, SO_DIEM, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  texBang.minFilter = THREE.LinearFilter;
  texBang.magFilter = THREE.LinearFilter;
  texBang.wrapS = texBang.wrapT = THREE.ClampToEdgeWrapping;
  texBang.generateMipmaps = false;
  texBang.colorSpace = THREE.NoColorSpace;

  let texSo: THREE.CanvasTexture | null = null;
  const trong = new THREE.DataTexture(new Uint8Array(4), 1, 1); // ô số rỗng cho tới khi atlas dựng xong
  trong.needsUpdate = true;

  // Shader ghi thẳng giá trị sRGB như SVG trộn màu (không tone mapping, không đổi không gian màu): Color.set đổi hex
  // sang tuyến tính, nên đổi ngược lại để uniform giữ đúng số sRGB.
  const goc = (h: string) => new THREE.Color(h).convertLinearToSRGB();
  const SANG = { natri: goc(SANG_NATRI), trang: goc(SANG_TRANG) };
  const uThiSai = { value: new THREE.Vector2() };
  const uPx = { value: 0.3 };
  const uDoMo = { value: 1 };
  const U = {
    uBang: { value: texBang as THREE.Texture },
    uSo: { value: trong as THREE.Texture },
    uSang: { value: goc(SANG_NATRI) },
    uToi: { value: goc(TOI) },
    uMauChi: { value: goc(MAU_CHI) },
    uMauPC: { value: goc(MAU_PC) },
    uMauSo: { value: goc(MAU_SO) },
    uMauVach: { value: goc(MAU_VACH_SANG) },
    uCuaSo: { value: new THREE.Vector4(1.5, 1.6, 1.49, 1.61) },
    uBuoc: { value: new THREE.Vector3(0.005, 0.01, 2) },
    uChi: { value: 1.55 },
    uGocPC: { value: -100 },
    uDiem: { value: 0 },
    uNuaCao: { value: 0.005 },
    uThiSai, uPx, uDoMo,
  };
  const taoVl = (manh: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({
    vertexShader: DINH, fragmentShader: manh, uniforms: u,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  });
  const hinhQuad = new THREE.PlaneGeometry(2, 2);
  const taoCanh = (vl: THREE.ShaderMaterial) => {
    const m = new THREE.Mesh(hinhQuad, vl);
    m.frustumCulled = false;
    const s = new THREE.Scene();
    s.add(m);
    return s;
  };
  const vl = taoVl(MANH, U);
  const canhTk = taoCanh(vl);
  const mayTk = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ---- Khúc xạ kế: cửa sổ thang đang hiện, đích, nội suy ----
  const csHien: [number, number] = [1.5, 1.6];
  const csDich: [number, number] = [1.5, 1.6];
  const csTu: [number, number] = [1.5, 1.6];
  let csT0 = -1;
  let kqHien: KetQuaKhucXa | null = null;
  let denHien: 'natri' | 'trang' = 'natri';
  let nhoeHien = 1;
  let chiHien = 1.55;
  let diemHien = false;
  const kqNhoe = taoKetQuaKhucXa();
  /** Lấy mẫu lại bảng và đặt uniform theo cửa sổ đang hiện. */
  const lamBang = () => {
    if (!kqHien) return;
    const [a, b] = csHien;
    const [x0, x1] = bienBang(a, b);
    const kq = nhoeHien > 1 ? apNhoe(kqHien, nhoeHien, kqNhoe) : kqHien;
    layMauBang(kq, denHien, x0, x1, bang);
    texBang.needsUpdate = true;
    U.uCuaSo.value.set(a, b, x0, x1);
    const [nho, lon] = buocThang(b - a);
    U.uBuoc.value.set(nho, lon, Math.round(lon / nho));
    U.uChi.value = chiHien;
    U.uDiem.value = diemHien ? 1 : 0;
    U.uNuaCao.value = nuaCaoDiem(a, b);
  };

  // ---- Lưỡng sắc: quad thứ hai, chung quầng và thị sai ----
  const trongSau = new THREE.DataTexture(new Uint8Array(4), 1, 1); // chỗ giữ cho tới khi có ảnh
  trongSau.needsUpdate = true;
  const ULS = {
    uAnh: { value: trongSau as THREE.Texture },
    uSau: { value: trongSau as THREE.Texture },
    uCoAnh: { value: 0 },
    uSo: { value: new THREE.Vector3(0.05, 6, 1) },
    uO1: { value: goc(NEN_LS) },
    uO2: { value: goc(NEN_LS) },
    uNen: { value: goc(NEN_LS) },
    uMauVach: { value: goc(MAU_VACH_SANG) },
    uYaw: { value: -100 },
    uThiSai, uPx, uDoMo,
  };
  const vlLs = taoVl(MANH_LS, ULS);
  const canhLs = taoCanh(vlLs);
  /** Màu đích hai ô (số sRGB) và thời điểm khung trước, cho damp. */
  const dichO1 = new THREE.Color(), dichO2 = new THREE.Color();
  let anhLs: AnhLuongSac | null = null;
  let tTruoc = -1;
  let keoLs = false;

  // ---- Quả cầu hội tụ: quad thứ ba ----
  const UHT = {
    uLoai: { value: 0 },
    uVong: { value: new THREE.Vector3() },
    uQuay: { value: new THREE.Vector3() },
    uXoay: { value: 0 },
    uTach: { value: TACH_HT },
    uTien: { value: 1 },
    uSangHT: { value: goc('#fff4e6') },
    uThiSai, uPx, uDoMo,
  };
  const vlHt = taoVl(MANH_HT, UHT);
  const canhHt = taoCanh(vlHt);

  // Biên dịch trước (KHR_parallel_shader_compile nếu có) và dựng atlas số lúc rảnh: lần mở đầu không giật.
  let daChuanBi = false;
  const chuanBi = () => {
    if (daChuanBi || !coThe()) return;
    daChuanBi = true;
    try {
      for (const s of [canhTk, canhLs, canhHt]) void renderer.compileAsync(s, mayTk).catch(() => undefined);
    } catch { /* biên dịch lúc vẽ */ }
    const dung = () => {
      if (texSo) return;
      try {
        texSo = taoAtlasSo(() => { if (mo) nc.yeuCauVe(); });
        U.uSo.value = texSo;
        if (mo) nc.yeuCauVe();
      } catch { /* không có canvas 2D: thang không số */ }
    };
    const ric = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (ric) ric(dung, { timeout: 1500 });
    else setTimeout(dung, 200);
  };
  chuanBi();

  // ---- Khung và thị sai ----
  const hopCanvas = { left: 0, top: 0 };
  const tinhKhung = () => {
    if (khungNgoai) { khung.x = khungNgoai.x; khung.y = khungNgoai.y; khung.r = khungNgoai.r; return; }
    const w = canvas.clientWidth, h = canvas.clientHeight;
    khung.x = w / 2; khung.y = h / 2; khung.r = (cheDo === 'ht' ? 0.3 : 0.36) * Math.min(w, h);
  };
  const khiRe = (e: PointerEvent) => {
    if (!mo || giam.matches || khung.r <= 0) return;
    // Lệch con ngươi ngược hướng con trỏ (mắt dời sang phải thì quầng tối lấn từ bên phải), tối đa 6 đơn vị khung.
    let dx = (e.clientX - hopCanvas.left - khung.x) / khung.r;
    let dy = (e.clientY - hopCanvas.top - khung.y) / khung.r;
    const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    uThiSai.value.set(-dx * 6, -dy * 6);
    nc.yeuCauVe();
  };
  const nghe = (bat: boolean) => {
    if (bat) {
      const h = canvas.getBoundingClientRect();
      hopCanvas.left = h.left; hopCanvas.top = h.top;
      window.addEventListener('pointermove', khiRe, { passive: true });
    } else {
      window.removeEventListener('pointermove', khiRe);
      uThiSai.value.set(0, 0);
    }
  };

  const kichThuoc = new THREE.Vector2();
  const vpCu = new THREE.Vector4();
  const scCu = new THREE.Vector4();

  const dong = () => {
    cheDo = null;
    anhLs = null;
    csT0 = -1;
    if (!mo) return;
    mo = false;
    nghe(false);
    nc.yeuCauVe();
  };
  /** Mở chế độ m (đóng chế độ khác nếu đang mở). Trả true nếu vừa đổi chế độ. */
  const moCheDo = (m: 'kx' | 'ls' | 'ht') => {
    chuanBi();
    const moi = cheDo !== m;
    cheDo = m;
    if (!mo) { mo = true; tinhKhung(); nghe(true); } else if (moi) tinhKhung();
    return moi;
  };

  const api: ThiKinhGl = {
    coThe,
    datKhung(k) {
      khungNgoai = k ? { ...k } : null;
      tinhKhung();
      if (mo) {
        const h = canvas.getBoundingClientRect();
        hopCanvas.left = h.left; hopCanvas.top = h.top;
        nc.yeuCauVe();
      }
    },
    datKhucXa(tt, k) {
      if (k !== undefined) api.datKhung(k);
      if (!tt || !coThe()) {
        if (cheDo === 'kx' || !coThe()) dong();
        return false;
      }
      const moi = moCheDo('kx') || kqHien === null;
      kqHien = tt.kq;
      denHien = tt.den;
      nhoeHien = tt.nhoe ?? 1;
      chiHien = tt.chi;
      diemHien = !!tt.diem;
      const a = Math.min(tt.cuaSo[0], tt.cuaSo[1]), b = Math.max(tt.cuaSo[0], tt.cuaSo[1], a + 1e-4);
      const lon = !moi && doiCuaSoLon(csDich, [a, b]);
      csDich[0] = a; csDich[1] = b;
      if (moi || giam.matches) {
        csT0 = -1;
        csHien[0] = a; csHien[1] = b;
      } else if (lon) {
        // Đổi lớn (toàn thang ↔ phóng): nội suy từ cửa sổ đang hiện, lấy mẫu lại bảng mỗi khung trong ve().
        csTu[0] = csHien[0]; csTu[1] = csHien[1];
        csT0 = performance.now();
      } else if (csT0 < 0) {
        csHien[0] = a; csHien[1] = b;
      }
      lamBang();
      U.uSang.value.copy(SANG[tt.den]);
      U.uGocPC.value = tt.gocPC == null ? -100 : (tt.gocPC * Math.PI) / 180;
      nc.yeuCauVe();
      return true;
    },
    datLuongSac(tt, anh, k) {
      if (k !== undefined) api.datKhung(k);
      if (!tt || !coThe()) {
        if (cheDo === 'ls' || !coThe()) dong();
        return false;
      }
      const moi = moCheDo('ls');
      if (anh !== undefined) anhLs = anh;
      keoLs = !!tt.dangKeo;
      ULS.uYaw.value = tt.yaw == null ? -100 : (tt.yaw * Math.PI) / 180;
      // Color.set đổi hex sang tuyến tính; đổi ngược để uniform giữ số sRGB như SVG tô.
      dichO1.set(tt.mau[0]).convertLinearToSRGB();
      dichO2.set(tt.mau[1]).convertLinearToSRGB();
      if (moi || keoLs) {
        // Mở hoặc đang kéo xoay: đặt thẳng, không damp.
        ULS.uO1.value.copy(dichO1);
        ULS.uO2.value.copy(dichO2);
        tTruoc = -1;
      }
      if (moi) anhLs?.capNhat(true);
      nc.yeuCauVe();
      return true;
    },
    datHoiTu(tt, k) {
      if (k !== undefined) api.datKhung(k);
      if (!tt || !coThe()) {
        if (cheDo === 'ht' || !coThe()) dong();
        return false;
      }
      moCheDo('ht');
      const loai = loaiHoiTu(tt.hinh);
      const g = (tt.goc * Math.PI) / 180;
      const t0 = thamSoHoiTu(0, g), t1 = thamSoHoiTu(1, g), t2 = thamSoHoiTu(2, g);
      UHT.uLoai.value = SO_LOAI[loai];
      UHT.uVong.value.set(t0.vong, t1.vong, t2.vong);
      UHT.uQuay.value.set(t0.quayTam, t1.quayTam, t2.quayTam);
      UHT.uXoay.value = g;
      UHT.uTien.value = Math.min(1, Math.max(0, tt.tien ?? 1));
      nc.yeuCauVe();
      return true;
    },
    ve() {
      if (!mo || !coThe() || !cheDo || uDoMo.value <= 0) return;
      if (!khungNgoai) tinhKhung();
      if (khung.r < 2) return;
      let canhVe = canhTk;
      if (cheDo === 'kx' && csT0 >= 0) {
        // Nội suy cửa sổ thang (#8); giảm chuyển động đã nhảy ngay ở datKhucXa.
        const p = (performance.now() - csT0) / KX_CHUYEN_MS;
        if (p >= 1 || giam.matches) {
          csT0 = -1;
          csHien[0] = csDich[0]; csHien[1] = csDich[1];
        } else {
          const e = easeInOut(p);
          csHien[0] = csTu[0] + (csDich[0] - csTu[0]) * e;
          csHien[1] = csTu[1] + (csDich[1] - csTu[1]) * e;
          nc.yeuCauVe();
        }
        lamBang();
      } else if (cheDo === 'ht') canhVe = canhHt;
      else if (cheDo === 'ls') {
        canhVe = canhLs;
        // Ảnh thật từ lỗ vào: vẽ lại RT (nếu đổi) trước khi đặt scissor.
        const co = !!anhLs && anhLs.capNhat();
        const m = co ? anhLs!.mau : null, sd = co ? anhLs!.sau : null;
        if (m && sd) {
          ULS.uAnh.value = m;
          ULS.uSau.value = sd;
          ULS.uSo.value.set(anhLs!.gan, anhLs!.xa, anhLs!.nguong);
          ULS.uCoAnh.value = 1;
        } else ULS.uCoAnh.value = 0;
        // Màu ô đổi dần về đích (≤ 15% mỗi khung), chỉ khi còn lệch; đang kéo thì đặt thẳng.
        const bay = performance.now();
        const dt = tTruoc < 0 ? 1 / 60 : Math.min(0.1, (bay - tTruoc) / 1000);
        tTruoc = bay;
        const f = phanBuocMau(dt, giam.matches, keoLs);
        const o1 = ULS.uO1.value, o2 = ULS.uO2.value;
        o1.lerp(dichO1, f);
        o2.lerp(dichO2, f);
        const lech = Math.max(
          Math.abs(o1.r - dichO1.r), Math.abs(o1.g - dichO1.g), Math.abs(o1.b - dichO1.b),
          Math.abs(o2.r - dichO2.r), Math.abs(o2.g - dichO2.g), Math.abs(o2.b - dichO2.b),
        );
        if (lech < 0.002) { o1.copy(dichO1); o2.copy(dichO2); tTruoc = -1; } else nc.yeuCauVe();
      }
      renderer.getSize(kichThuoc);
      const d = 2 * khung.r;
      const x = khung.x - khung.r;
      const y = kichThuoc.y - (khung.y + khung.r); // gốc viewport ở dưới trái
      uPx.value = 100 / (d * renderer.getPixelRatio());
      renderer.getViewport(vpCu);
      renderer.getScissor(scCu);
      const scBat = renderer.getScissorTest();
      const xoa = renderer.autoClear;
      const rt = renderer.getRenderTarget();
      renderer.setRenderTarget(null);
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(x, y, d, d);
      renderer.setViewport(x, y, d, d);
      renderer.render(canhVe, mayTk);
      renderer.setScissorTest(scBat);
      renderer.setScissor(scCu);
      renderer.setViewport(vpCu);
      renderer.autoClear = xoa;
      renderer.setRenderTarget(rt);
    },
    datDoMo(a) {
      const v = Math.min(1, Math.max(0, a));
      if (v === uDoMo.value) return;
      uDoMo.value = v;
      if (mo) nc.yeuCauVe();
    },
    doiBac(b) {
      bac = b;
      if (!coThe() && mo) dong();
      chuanBi();
      nc.yeuCauVe();
    },
    huy() {
      nghe(false);
      hinhQuad.dispose();
      vl.dispose();
      vlLs.dispose();
      vlHt.dispose();
      trongSau.dispose();
      texBang.dispose();
      trong.dispose();
      texSo?.dispose();
    },
  };
  return api;
}

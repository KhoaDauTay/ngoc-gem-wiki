// Vật lý đá thả vào chất lỏng nặng (đợt hiệu ứng 3D, mục 3.7; A2). Module thuần: không three, không DOM.
// Mô phỏng một lần lúc thả (Euler bán ẩn, bước cố định 1/120 s, vài trăm bước), lưu quỹ đạo vào mảng; vòng vẽ chỉ
// nội suy (không cấp phát, không phụ thuộc tốc độ khung, mất context giữa chừng cũng không sao).
//
// Toạ độ: y = độ sâu TÂM đá chia cho chiều cao cột (0 = mặt thoáng, 1 = đáy lọ, âm = nhô lên khỏi mặt).
// Lực (mỗi đơn vị thể tích đá):
//   trọng lực ρđ·g − lực đẩy ρl·f·g (f = phần đá ngập, 0–1, theo y và bán kính đá r)
//   khối lượng kèm 0,5·ρl·f (chất lỏng bị kéo theo) ở mẫu số
//   cản bậc hai k·f·v|v| + cản tuyến tính nhỏ c·f·v (sóng mặt, để dao động nổi tắt dần)
//   chạm đáy: hồi 0,1.
// Xoay: một góc nghiêng, vận tốc góc ban đầu theo hạt giống, lò xo xoắn về nằm phẳng có cản.
//
// Quy ước trình bày (quyết định 8, không phải số đo, không ghi sổ):
//   - g, k, c, r tính theo chiều cao cột, chọn cho dáng chuyển động; thời gian rồi được chuẩn hoá: thời điểm mốc
//     (chạm đáy khi chìm, yên khi nổi/lơ lửng) ánh xạ đơn điệu tăng vào 0,45–1,2 s (chìm) / 0,5–1,4 s (còn lại).
//     Ánh xạ đơn điệu nên "chênh lớn → chạm đáy sớm hơn" giữ nguyên nghiêm ngặt.
//   - chênh hiệu dụng = √(chênh² + 0,05²): đá gần bằng tỷ trọng chất lỏng vẫn chuyển động thấy được.
//   - lơ lửng: lò xo yếu kéo về giữa cột, lệch ±0,02 theo hạt giống ("trôi"), vì kết quả là của ban.ts.
// Kết quả nổi/chìm/lơ lửng KHÔNG tính ở đây: lấy `ket` từ ban.ts (noiChim) và chỉ dựng hình cho đúng nó.
import type { KetQuaNoi } from '../../../game/ban';

export type ThamSoTha = {
  ket: KetQuaNoi;
  /** Tỷ trọng chất lỏng (dữ liệu bài); thiếu thì 3. */
  tyTrongLong?: number | null;
  /** |tỷ trọng đá − tỷ trọng chất lỏng|; 0/thiếu = không biết (dùng mức tối thiểu). */
  chenh?: number | null;
  /** Hạt giống cho xoay và độ trôi lơ lửng (cùng mẫu → cùng hình). */
  hat?: number;
  /** Nửa chiều cao đá theo chiều cao cột, 0,03–0,15; mặc định 0,07. */
  banKinh?: number;
  /** Độ sâu tâm lúc nhíp mở (mặc định r = đỉnh đá vừa ngang mặt thoáng, đá ngập hẳn) và vận tốc lúc thả (cột/s, mặc định 0,15). */
  y0?: number;
  v0?: number;
};

export type TrangThaiTha = {
  /** Độ sâu tâm (xem đầu file). */
  y: number;
  /** Vận tốc theo thời gian HIỂN THỊ (cột/s), dương = đi xuống. */
  v: number;
  /** Góc nghiêng (rad). */
  goc: number;
  /** Phần đá ngập 0–1 (cho bọt, gợn). */
  ngap: number;
  /** true khi đã yên (t ≥ ms). */
  xong: boolean;
};

export type QuyDaoVatLy = {
  ket: KetQuaNoi;
  /** Tổng thời lượng hiển thị (ms) ≤ 1600. */
  ms: number;
  /** Độ sâu tâm cuối, góc cuối. */
  cuoi: number;
  gocCuoi: number;
  /** Thời điểm (giây hiển thị) chạm đáy lần đầu; null nếu không chạm. */
  tChamDay: number | null;
  /** Vận tốc lúc chạm đáy (cột/s hiển thị), cho gợn/bụi. */
  vChamDay: number;
  /** Thời điểm (giây hiển thị) hướng chìm/nổi/lơ lửng đã rõ (xem `thoiDiemRoRang`). */
  tRoRang: number;
  /** Tương thích QuyDaoTha cũ: độ sâu theo p = t/ms (0–1). Không cấp phát. */
  sau(p: number): number;
  /** Trạng thái tại t giây hiển thị, ghi vào `out` (không cấp phát). t ≥ ms → trạng thái cuối. */
  mau(tGiay: number, out: TrangThaiTha): TrangThaiTha;
};

export const BUOC = 1 / 120;
const G = 30;          // cột/s² (quy ước, xem đầu file)
const K_CAN = 7;       // cản bậc hai
const C_CAN = 2.2;     // cản tuyến tính (sóng mặt)
const HOI = 0.1;       // hệ số hồi khi va đáy
const CHENH_TOI_THIEU = 0.05;
const LO_XO_XOAN = 60, CAN_XOAN = 7;
const LO_XO_LO_LUNG = 18, CAN_LO_LUNG = 5.5;
const TOI_DA_BUOC = 120 * 12;

export const taoTrangThaiTha = (): TrangThaiTha => ({ y: 0, v: 0, goc: 0, ngap: 0.5, xong: false });

const kep = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
/** Ánh xạ đơn điệu tăng nghiêm ngặt từ thời gian thô sang hiển thị, trong (lo, hi). */
const anhXa = (t: number, lo: number, hi: number, tau: number) => lo + (hi - lo) * (1 - Math.exp(-t / tau));

function ngapCua(y: number, r: number) {
  return kep((y + r) / (2 * r), 0, 1);
}

/** Mô phỏng một cú thả. Gọi một lần khi nhíp mở. */
export function moPhongTha(o: ThamSoTha): QuyDaoVatLy {
  const r = kep(o.banKinh ?? 0.07, 0.03, 0.15);
  const rhoL = o.tyTrongLong && o.tyTrongLong > 0 ? o.tyTrongLong : 3;
  const chenh = Math.abs(o.chenh ?? 0) || 0;
  const dEff = Math.sqrt(chenh * chenh + CHENH_TOI_THIEU * CHENH_TOI_THIEU);
  const ket = o.ket;
  // nổi: kẹp ≥ 1 (đá nhẹ nhất trong game cỡ hổ phách), tránh tỷ trọng âm khi chênh lớn hơn chất lỏng
  const rhoD = ket === 'chim' ? rhoL + dEff : ket === 'noi' ? Math.max(1, rhoL - dEff) : rhoL;
  // hạt giống → xoay ban đầu, độ trôi lơ lửng
  let s = (o.hat ?? 12345) >>> 0;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const omega0 = (rand() - 0.5) * 5;
  const goc0 = (rand() - 0.5) * 0.5;
  const dichLoLung = 0.5 + (rand() * 2 - 1) * 0.02;
  const fCan = rhoD / rhoL; // phần ngập lúc cân bằng khi nổi
  const yCanNoi = r * (2 * Math.min(1, fCan) - 1);
  const yDay = 1 - r;
  const yDich = ket === 'chim' ? yDay : ket === 'noi' ? yCanNoi : dichLoLung;

  const Y: number[] = [], A: number[] = [];
  let y = o.y0 ?? r, v = o.v0 ?? 0.15, g = goc0, w = omega0;
  let buocCham = -1, vCham = 0, buocYen = -1, buocRo = -1;
  const y0 = y;
  for (let i = 0; i <= TOI_DA_BUOC; i++) {
    Y.push(y); A.push(g);
    const f = ngapCua(y, r);
    let a: number;
    if (ket === 'lo-lung') {
      a = f < 1 ? G * (1 - f) * 0.5 : 0; // phần còn nhô thì rơi vào hẳn
      a += f * (-LO_XO_LO_LUNG * (y - dichLoLung) - CAN_LO_LUNG * v);
    } else {
      a = (G * (rhoD - rhoL * f)) / (rhoD + 0.5 * rhoL * f) - f * (K_CAN * v * Math.abs(v) + C_CAN * v);
    }
    // Euler bán ẩn: cập nhật v trước rồi dùng v mới cho y.
    v += a * BUOC;
    y += v * BUOC;
    if (y >= yDay) {
      if (buocCham < 0) { buocCham = i + 1; vCham = v; }
      y = yDay;
      v = v > 0.02 ? -HOI * v : 0;
    }
    // xoay có cản, về nằm phẳng; chạm đáy hãm mạnh
    const aw = -LO_XO_XOAN * g - CAN_XOAN * f * w - (y >= yDay ? 10 * w : 0);
    w += aw * BUOC;
    g += w * BUOC;
    // hướng rõ: chìm sâu quá mọi vị trí nổi; nổi đã thôi đi xuống; lơ lửng qua nửa quãng tới giữa
    if (buocRo < 0) {
      if (ket === 'chim' && y > Math.max(y0, yCanNoi) + 2 * r) buocRo = i + 1;
      else if (ket === 'noi' && v <= 0 && i > 0) buocRo = i + 1;
      else if (ket === 'lo-lung' && y - y0 >= 0.5 * (dichLoLung - y0)) buocRo = i + 1;
    }
    if (Math.abs(y - yDich) < 0.004 && Math.abs(v) < 0.02 && Math.abs(g) < 0.01 && Math.abs(w) < 0.05) {
      buocYen = i + 1;
      Y.push(yDich); A.push(0);
      break;
    }
  }
  if (buocYen < 0) { buocYen = Y.length; Y.push(yDich); A.push(0); }
  if (buocRo < 0) buocRo = buocYen;

  // chuẩn hoá thời gian: hệ số tl (giây hiển thị / giây thô)
  const tThoYen = buocYen * BUOC;
  let tl: number;
  if (ket === 'chim' && buocCham > 0) {
    const tCham = buocCham * BUOC;
    tl = anhXa(tCham, 0.45, 1.2, 3.5) / tCham;
    // phần nảy sau chạm không kéo tổng quá 1,6 s
    tl = Math.min(tl, 1.6 / tThoYen);
  } else {
    tl = anhXa(tThoYen, 0.5, 1.4, 1.2) / tThoYen;
  }
  const n = Y.length;
  const Yf = Float32Array.from(Y), Af = Float32Array.from(A);
  const ms = Math.ceil((n - 1) * BUOC * tl * 1000); // làm tròn lên: t = ms/1000 luôn là trạng thái cuối
  const tChamDay = buocCham > 0 ? buocCham * BUOC * tl : null;

  const mau = (tGiay: number, out: TrangThaiTha): TrangThaiTha => {
    const raw = Math.max(0, tGiay) / tl / BUOC;
    if (!(raw < n - 1)) {
      out.y = Yf[n - 1]!; out.v = 0; out.goc = Af[n - 1]!; out.ngap = ngapCua(out.y, r); out.xong = true;
      return out;
    }
    const i = Math.floor(raw), u = raw - i;
    const ya = Yf[i]!, yb = Yf[i + 1]!;
    out.y = ya + (yb - ya) * u;
    out.v = (yb - ya) / BUOC / tl;
    out.goc = Af[i]! + (Af[i + 1]! - Af[i]!) * u;
    out.ngap = ngapCua(out.y, r);
    out.xong = false;
    return out;
  };
  const tam = taoTrangThaiTha();
  return {
    ket, ms, cuoi: yDich, gocCuoi: 0, tChamDay, vChamDay: vCham / tl,
    tRoRang: buocRo * BUOC * tl,
    sau: (p) => mau(kep(p, 0, 1) * ms / 1000, tam).y,
    mau,
  };
}

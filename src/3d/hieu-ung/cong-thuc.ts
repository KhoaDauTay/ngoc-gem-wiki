// P10 (V15): công thức thuần cho hiệu ứng phép đo. Không import three, không DOM: dùng được ở 3D, cảnh 2D,
// thị kính SVG và test node. Mọi hàm đều không cấp phát (trừ quyDaoTha tạo một object khi bắt đầu thả).
import type { KetQuaNoi } from '../../game/ban';

export const kep = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const easeOutCubic = (p: number) => 1 - (1 - kep(p)) ** 3;
export const easeInOut = (p: number) => { const x = kep(p); return x * x * (3 - 2 * x); };

/**
 * Độ sáng của đá giữa hai kính phân cực bắt chéo, 0–1.
 * Vật lý (định luật Malus cho đá dị hướng giữa hai kính bắt chéo): I = I0 · sin²(2θ) · sin²(δ/2);
 * phần sin²(δ/2) là hằng với một mẫu nên gộp vào `sangMax`. Tối ở 0°, 90°, 180°, 270° (bốn lần mỗi vòng),
 * sáng nhất ở 45°. Đá đẳng hướng (hoặc nhìn dọc trục quang): luôn 0.
 * `theta` tính bằng radian, là góc giữa hướng rung của đá và kính dưới.
 */
export function sangPhanCuc(theta: number, diHuong: boolean, sangMax = 1): number {
  if (!diHuong) return 0;
  const s = Math.sin(2 * theta);
  return sangMax * s * s;
}

/** Số lần qua góc tắt khi xoay từ a tới b (radian, cùng chiều hay ngược chiều đều được). */
export function soLanQuaGocTat(a: number, b: number): number {
  const buoc = Math.PI / 2;
  return Math.abs(Math.floor(b / buoc) - Math.floor(a / buoc));
}

/**
 * Làm mượt theo hàm mũ không phụ thuộc tốc độ khung: sau `tau` giây đi được 63% quãng còn lại.
 * Dùng cho độ sáng phân cực, cường độ phát quang, núm lấy nét.
 */
export function lamMuot(hienTai: number, dich: number, dtGiay: number, tau = 0.08): number {
  if (tau <= 0) return dich;
  const k = 1 - Math.exp(-Math.max(0, dtGiay) / tau);
  return hienTai + (dich - hienTai) * k;
}

/**
 * Mặt cắt vạch bóng của khúc xạ kế: phần sáng ở vị trí thang `x` (chiết suất), 0 = tối, 1 = sáng.
 * Trên thang khúc xạ kế, phần chiết suất cao hơn vạch bóng là tối, thấp hơn là sáng.
 * Hai vạch (đá lưỡng chiết): giữa hai vạch sáng một nửa (một tia đã bị chặn).
 * `doSac`: nửa bề rộng vùng chuyển. Đèn natri (đơn sắc) sắc: 0,0006; ánh trắng nhoè do tán sắc: 0,004.
 * `vach` phải sắp tăng dần; mảng rỗng (kết quả âm) thì toàn trường tối trừ phần thang dưới vạch chất lỏng
 * do bên gọi tự vẽ.
 */
export function bienVachBong(x: number, vach: readonly number[], doSac = 0.0006): number {
  if (vach.length === 0) return 0;
  let s = 0;
  for (let i = 0; i < vach.length; i++) {
    const v = vach[i]!;
    // 1 khi x << v (sáng), 0 khi x >> v (tối)
    s += 1 - easeInOut((x - v + doSac) / (2 * doSac));
  }
  return s / vach.length;
}

export type QuyDaoTha = {
  /** Tổng thời lượng (ms), 500–1400 theo độ chênh tỷ trọng. */
  ms: number;
  /**
   * Độ sâu chuẩn hoá theo thời gian p (0–1): 0 = mặt chất lỏng, 1 = đáy lọ. Có thể âm một chút
   * (đá nổi nhô lên khỏi mặt). Hướng chìm/nổi rõ trong 0,3 s đầu.
   */
  sau(p: number): number;
  /** Độ sâu cuối. */
  cuoi: number;
};

/**
 * Quỹ đạo đá thả vào chất lỏng nặng, có quán tính và giảm chấn:
 * - chìm: rơi nhanh dần tới vận tốc giới hạn, chạm đáy nảy rất nhẹ;
 * - nổi: lao xuống theo quán tính rồi bị đẩy lên, vượt mặt một chút và dao động tắt dần;
 * - lơ lửng: lặn tới giữa, dao động tắt dần quanh độ sâu giữa.
 * `chenh` = |tỷ trọng đá − tỷ trọng chất lỏng| (0 nếu không biết): chênh càng lớn càng nhanh.
 */
export function quyDaoTha(ket: KetQuaNoi, chenh: number): QuyDaoTha {
  const c = kep(Math.abs(chenh) / 1.2);
  if (ket === 'chim') {
    const ms = 1100 - 600 * c;            // 500–1100 ms
    return {
      ms, cuoi: 1,
      sau(p) {
        const x = kep(p);
        const tCham = 0.82;
        if (x < tCham) {
          // gia tốc rồi tới vận tốc giới hạn: s(t) ~ t²/(t+k), chuẩn hoá về 1 tại tCham
          const t = x / tCham, k = 0.35;
          return ((t * t) / (t + k)) * (1 + k);
        }
        const q = (x - tCham) / (1 - tCham);
        return 1 - 0.035 * Math.sin(q * Math.PI) * (1 - q);
      },
    };
  }
  if (ket === 'noi') {
    const ms = 1200 - 500 * c;            // 700–1200 ms
    const lan = 0.3 + 0.15 * (1 - c);     // độ lặn tối đa do quán tính (đá nhẹ hơn nhiều lặn nông)
    // dao động tắt dần quanh vị trí nổi (−0,04), bắt đầu bằng cú lặn; sin(w) = 0 tại p = 1 nên kết thúc liền
    const w = 2 * Math.PI * 1.5, z = 5.5;
    const xp = Math.atan2(w, z) / w;
    const A = (lan + 0.04) / (Math.exp(-z * xp) * Math.sin(w * xp));
    return {
      ms, cuoi: -0.04,
      sau(p) {
        const x = kep(p);
        return -0.04 + A * Math.exp(-z * x) * Math.sin(w * x);
      },
    };
  }
  // lơ lửng
  const ms = 1400;
  return {
    ms, cuoi: 0.5,
    sau(p) {
      const x = kep(p);
      const w = 2 * Math.PI * 1.5, z = 3.6;
      // tới 0,5 nhanh rồi lắc nhẹ quanh 0,5
      return 0.5 * easeOutCubic(x * 2.2) + 0.08 * Math.exp(-z * x) * Math.sin(w * x) * kep(x * 4);
    },
  };
}

/** Cường độ phát quang khi bật đèn UV: tăng dần (ống đèn nóng lên), 0–1 theo thời gian t (ms). */
export function batDanUv(tMs: number, ms = 450): number {
  return easeOutCubic(tMs / ms);
}

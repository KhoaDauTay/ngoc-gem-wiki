// Tán sắc: đổi số B–G (chênh chiết suất giữa vạch B và G, đọc từ hàng "Tán sắc" của bảng trong bài bằng
// tanSacTuBai ở src/game/bang-kiem-dinh.ts) sang thông số dispersion của MeshPhysicalMaterial, theo Khronos
// KHR_materials_dispersion (dispersion = 20/Abbe ≈ 12·BG/(n − 1)). Bài không có số → 0 (không bịa).
// Kiểm: kim cương (0,044; 2,417) ≈ 0,37; corundum (0,018; 1,762) ≈ 0,28. Thay công thức V14 (ior − 1,45) × 2,5.
//
// Đợt hiệu ứng 3D (A2): thêm mô hình Cauchy n(λ) = A + B/λ² để khúc xạ BVH, thị kính khúc xạ kế và điểm loé tách màu
// theo bước sóng. Hai mốc là vạch Fraunhofer B (686,7 nm) và G (430,8 nm), đúng định nghĩa "tán sắc B–G" trong bài;
// A đặt theo n_D (589,3 nm) = chiết suất bài ghi. Không import three, không DOM, không cấp phát (trừ hằng mảng).

/** dispersion = clamp(12·bg / (ior − 1), 0, 1); bg null → 0. */
export function dispersionTuBG(bg: number | null, ior: number): number {
  if (bg == null || !(bg > 0) || !(ior > 1)) return 0;
  return Math.min(1, Math.max(0, (12 * bg) / (ior - 1)));
}

/** Bước sóng (µm) của các vạch quang phổ dùng trong ngọc học. */
export const VACH_FRAUNHOFER = {
  /** B (oxy khí quyển), mép đỏ của "tán sắc B–G". */
  B: 0.6867,
  /** C (hydro α), đỏ. */
  C: 0.6563,
  /** D (natri), đèn khúc xạ kế; chiết suất trong bài đo ở vạch này. */
  D: 0.5893,
  /** e (thuỷ ngân), lục. */
  e: 0.5461,
  /** F (hydro β), lam. */
  F: 0.4861,
  /** G (canxi/sắt), mép tím của "tán sắc B–G". */
  G: 0.4308,
} as const;

const NGHICH_BG = 1 / (VACH_FRAUNHOFER.G * VACH_FRAUNHOFER.G) - 1 / (VACH_FRAUNHOFER.B * VACH_FRAUNHOFER.B);

/**
 * Hệ số B của Cauchy (µm²) từ số tán sắc B–G: B = BG / (1/λ_G² − 1/λ_B²). bg null / ≤ 0 → 0 (không tách màu).
 * Kim cương 0,044 → ≈ 0,0135 µm².
 */
export function cauchyB(bg: number | null): number {
  if (bg == null || !(bg > 0)) return 0;
  return bg / NGHICH_BG;
}

/** Hệ số A của Cauchy sao cho n(λ_D) = nD. */
export function cauchyA(nD: number, bg: number | null): number {
  return nD - cauchyB(bg) / (VACH_FRAUNHOFER.D * VACH_FRAUNHOFER.D);
}

/**
 * Chiết suất tại bước sóng `lamUm` (µm) theo Cauchy, neo tại n_D = `nD`. bg null → luôn bằng nD.
 * Bảo đảm n(G) − n(B) = bg (sai số dấu phẩy động).
 */
export function chietSuatTheoBuocSong(nD: number, bg: number | null, lamUm: number): number {
  const B = cauchyB(bg);
  if (B === 0) return nD;
  return nD + B * (1 / (lamUm * lamUm) - 1 / (VACH_FRAUNHOFER.D * VACH_FRAUNHOFER.D));
}

/** Độ lệch chiết suất so với n_D ở bước sóng `lamUm` (không phụ thuộc nD). Dùng cho uniform shader. */
export function lechChietSuat(bg: number | null, lamUm: number): number {
  const B = cauchyB(bg);
  return B === 0 ? 0 : B * (1 / (lamUm * lamUm) - 1 / (VACH_FRAUNHOFER.D * VACH_FRAUNHOFER.D));
}

/**
 * Sáu bước sóng (µm) cho khúc xạ BVH khi soi lúp (3.2 "Lửa theo phổ"), trải đều phổ nhìn thấy; trọng số sRGB của
 * từng bước sóng là việc của shader (A3). Quy ước trình bày, không phải số đo.
 */
export const BUOC_SONG_6 = [0.45, 0.49, 0.53, 0.57, 0.61, 0.65] as const;
/** Ba bước sóng cho R/G/B (vạch C, e, F): viền màu thị kính khúc xạ kế, BVH ba tia. */
export const BUOC_SONG_RGB = [VACH_FRAUNHOFER.C, VACH_FRAUNHOFER.e, VACH_FRAUNHOFER.F] as const;

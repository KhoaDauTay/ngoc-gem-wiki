// Tán sắc: đổi số B–G (chênh chiết suất giữa vạch B và G, đọc từ hàng "Tán sắc" của bảng trong bài bằng
// tanSacTuBai ở src/game/bang-kiem-dinh.ts) sang thông số dispersion của MeshPhysicalMaterial, theo Khronos
// KHR_materials_dispersion (dispersion = 20/Abbe ≈ 12·BG/(n − 1)). Bài không có số → 0 (không bịa).
// Kiểm: kim cương (0,044; 2,417) ≈ 0,37; corundum (0,018; 1,762) ≈ 0,28. Thay công thức V14 (ior − 1,45) × 2,5.

/** dispersion = clamp(12·bg / (ior − 1), 0, 1); bg null → 0. */
export function dispersionTuBG(bg: number | null, ior: number): number {
  if (bg == null || !(bg > 0) || !(ior > 1)) return 0;
  return Math.min(1, Math.max(0, (12 * bg) / (ior - 1)));
}

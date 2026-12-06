// Hàm thuần của hậu kỳ kính lúp (đợt hiệu ứng 3D, A5, kế hoạch mục 3.3). Không phụ thuộc three để test bằng node.
// Shader trong hau-ky.ts dùng CÙNG các hằng này (chèn bằng chuỗi mẫu), nên test ở đây là test của shader.
//
// Tất cả là QUY ƯỚC TRÌNH BÀY (quyết định 8), không phải số đo: méo thùng, quang sai màu, cỡ nhoè.

/** Khung thị kính kính lúp (bậc Cao, pass hoàn thiện): méo thùng, quang sai màu, mặt nạ tròn viền mềm. */
export const KHUNG_KINH = {
  /** Méo thùng: điểm ở bán kính r (đơn vị bán kính khung) lấy mẫu tại r·(1 + meo·r²): mép bị nén lại. */
  meo: 0.03,
  /** Quang sai màu ngang: kênh đỏ lệch ra, lam lệch vào, sacSai·r² theo toạ độ uv (≈ 0,002 uv ở mép). */
  sacSai: 0.002,
  /**
   * Mặt nạ tròn, khớp nền CSS .bt-kinh (ban-tham-dinh.css): trong suốt tới 88% bán kính, đen 0,6 ở 92%, đen hẳn ở 100%.
   * Bán kính = closest-side của hộp .bt-kinh.
   */
  moc: [0.88, 0.92, 1] as const,
  toiGiua: 0.6,
} as const;

/** Độ tối của mặt nạ khung kính ở bán kính r (đơn vị bán kính khung): 0 = trong, 1 = đen. Tuyến tính từng khúc như CSS. */
export function toiKhungKinh(r: number): number {
  const [a, b, c] = KHUNG_KINH.moc;
  if (r <= a) return 0;
  if (r <= b) return (KHUNG_KINH.toiGiua * (r - a)) / (b - a);
  if (r >= c) return 1;
  return KHUNG_KINH.toiGiua + ((1 - KHUNG_KINH.toiGiua) * (r - b)) / (c - b);
}

/** Hệ số méo thùng: điểm cách tâm r lấy mẫu ở r·heSoMeo(r). Tăng đơn điệu, = 1 ở tâm. */
export const heSoMeo = (r: number) => 1 + KHUNG_KINH.meo * r * r;

/**
 * Độ sâu trường ảnh (CoC) ở bậc Cao. Nhoè theo mô hình thấu kính mỏng: bán kính vòng nhoè tỉ lệ |1 − zNet/z|
 * (z = khoảng cách tới máy quay dọc trục nhìn). Đơn vị bán kính: điểm ảnh thiết bị.
 * - vungNet: |1 − zNet/z| dưới ngưỡng này thì nét hẳn (0 px).
 * - heSo: px trên mỗi đơn vị |1 − zNet/z| vượt ngưỡng.
 * - tranTrongDa: điểm ảnh nằm trong khoảng sâu của viên đá (|z − zTam| ≤ bán kính đá) nhoè tối đa chừng này: bộ đệm độ
 *   sâu trong đá là mặt giác trước (nắp độ sâu), không phải độ sâu của bao thể nhìn qua nó; giới hạn nhỏ để mặt giác
 *   hơi mềm khi nét vào lớp sâu mà bao thể đang nét (lớp của bao-the.ts) không bị nhoè thêm đáng kể.
 * - muc: bán kính xấp xỉ (px thiết bị) của hai mức nhoè dual-Kawase (½ và ¼ độ phân giải); CoC lớn nhất = muc[1].
 */
export const COC = {
  vungNet: 0.02,
  heSo: 30,
  tranTrongDa: 1.5,
  muc: [2, 8] as const,
} as const;

/** Bán kính nhoè (px thiết bị) của điểm ở khoảng cách z; zTam, banKinhDa: tâm và bán kính viên đá (cùng đơn vị z). */
export function banKinhCoC(z: number, zNet: number, zTam: number, banKinhDa: number): number {
  if (!(z > 0) || !(zNet > 0)) return 0;
  const k = Math.abs(1 - zNet / z);
  let r = Math.min(COC.muc[1], Math.max(0, (k - COC.vungNet) * COC.heSo));
  if (Math.abs(z - zTam) <= banKinhDa) r = Math.min(r, COC.tranTrongDa);
  return r;
}

/**
 * Trọng số trộn [nét, mức ½, mức ¼] theo bán kính nhoè (px thiết bị). Tổng = 1; 0 px → chỉ ảnh nét;
 * muc[0] px → chỉ mức ½; ≥ muc[1] px → chỉ mức ¼. Tuyến tính giữa các mốc.
 */
export function tronMucCoC(r: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const [a, b] = COC.muc;
  if (r <= 0) { out[0] = 1; out[1] = 0; out[2] = 0; return out; }
  if (r < a) { const t = r / a; out[0] = 1 - t; out[1] = t; out[2] = 0; return out; }
  const t = Math.min(1, (r - a) / (b - a));
  out[0] = 0; out[1] = 1 - t; out[2] = t;
  return out;
}

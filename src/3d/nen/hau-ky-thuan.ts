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

// ---- Chặn NaN/Inf trước bloom và ở pass hoàn thiện (3D-Đ1) ----
// Một điểm ảnh NaN qua lượt nhoè của bloom (hay CoC) loang ra cả khung thành màn đen. Mọi lần đọc ảnh cảnh của các pass
// hậu kỳ (high-pass của bloom, lượt xuống đầu và lượt ghép của CoC, pass hoàn thiện) đi qua locNan: NaN/Inf thành 0 (một
// điểm đen, không loang), giá trị lớn kẹp ở TRAN_SANG (chặn cả "đom đóm" của khúc xạ BVH).

/** Trần độ sáng tuyến tính của ảnh cảnh khi vào hậu kỳ. */
export const TRAN_SANG = 64;

/**
 * Hàm GLSL chặn NaN/Inf bằng so bit: bit mũ toàn 1 là NaN hoặc Inf (IEEE 754). Không dùng isnan/isinf: trình biên dịch
 * HLSL của ANGLE (Windows) coi giá trị "không thể là NaN" và có thể bỏ phép thử (cảnh báo X3577). GLSL ES 3.00 (three
 * r181 chỉ chạy WebGL2).
 */
export const GLSL_LOC_NAN = /* glsl */ `
vec4 locNan( vec4 c ) {
  bvec4 hong = equal( floatBitsToUint( c ) & uvec4( 0x7f800000u ), uvec4( 0x7f800000u ) );
  return any( hong ) ? vec4( 0.0 ) : min( c, vec4( ${TRAN_SANG.toFixed(1)} ) );
}
vec4 docLoc( sampler2D t, vec2 uv ) { return locNan( texture2D( t, uv ) ); }
`;

/** Bản JS của locNan (test, và để đọc cho dễ): một kênh hỏng thì cả bốn kênh về 0. */
export function locNanJs(c: readonly number[]): number[] {
  if (c.some((x) => !Number.isFinite(x))) return c.map(() => 0);
  return c.map((x) => Math.min(x, TRAN_SANG));
}

/**
 * Vá shader mảnh của một pass hậu kỳ: mọi lần đọc `texture2D( tDiffuse, … )` thành `docLoc( tDiffuse, … )`. Hàm chèn
 * ngay sau dòng khai báo `uniform sampler2D tDiffuse;` (trước mọi hàm phụ có thể đọc ảnh), không có dòng đó thì trước
 * `void main`. Trả số chỗ đã thay (0 = không tìm thấy mẫu, shader giữ nguyên; bên gọi báo lỗi). Gọi lại trên shader đã
 * vá thì không vá thêm.
 */
export function vaLocNan(fs: string): { fs: string; soCho: number } {
  if (fs.includes('vec4 locNan(')) return { fs, soCho: (fs.match(/docLoc\(\s*tDiffuse\s*,/g) ?? []).length };
  let soCho = 0;
  const moi = fs.replace(/texture2D\(\s*tDiffuse\s*,/g, () => { soCho++; return 'docLoc( tDiffuse,'; });
  if (!soCho) return { fs, soCho: 0 };
  const kb = /uniform\s+sampler2D\s+tDiffuse\s*;[^\n]*\n?/.exec(moi);
  const i = kb ? kb.index + kb[0].length : moi.search(/void\s+main\s*\(/);
  if (i < 0) return { fs, soCho: 0 };
  return { fs: moi.slice(0, i) + GLSL_LOC_NAN + moi.slice(i), soCho };
}

/** Độ tối góc (vignette): thường, khi đang dùng dụng cụ; bán kính bắt đầu tối và bề rộng dải (đơn vị nửa cạnh dài). */
export const VIGNETTE = { thuong: 0.25, dungCu: 0.4, banKinh: 0.8, rong: 0.75 } as const;

const f4 = (x: number) => x.toFixed(4);

/**
 * Shader mảnh của pass hoàn thiện (hau-ky.ts HOAN_THIEN): vignette + dither + khung thị kính kính lúp, tính trên ảnh đã ra
 * sRGB (sau OutputPass). Khung: uKhung = (x, y tính từ góc dưới-trái, r) theo điểm ảnh thiết bị; uKhungBat 0/1. Mọi lần
 * đọc ảnh đã qua vaLocNan: điểm hỏng còn lại thành một điểm đen.
 */
export const FS_HOAN_THIEN = vaLocNan(/* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float doToi;
    uniform float banKinh;
    uniform float tiLe;
    uniform vec3 uKhung;
    uniform float uKhungBat;
    uniform vec2 uCo;
    varying vec2 vUv;
    // Nhiễu tĩnh theo toạ độ điểm ảnh (không đổi theo thời gian: không có hạt chuyển động).
    float nhieu(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    // Mặt nạ khung kính (khớp toiKhungKinh và nền CSS .bt-kinh).
    float toiKhung(float r) {
      if (r <= ${f4(KHUNG_KINH.moc[0])}) return 0.0;
      if (r <= ${f4(KHUNG_KINH.moc[1])}) return ${f4(KHUNG_KINH.toiGiua)} * (r - ${f4(KHUNG_KINH.moc[0])}) / ${f4(KHUNG_KINH.moc[1] - KHUNG_KINH.moc[0])};
      return min(1.0, ${f4(KHUNG_KINH.toiGiua)} + ${f4(1 - KHUNG_KINH.toiGiua)} * (r - ${f4(KHUNG_KINH.moc[1])}) / ${f4(KHUNG_KINH.moc[2] - KHUNG_KINH.moc[1])});
    }
    void main() {
      vec4 c;
      float toiK = 0.0;
      if (uKhungBat > 0.5) {
        vec2 p = (gl_FragCoord.xy - uKhung.xy) / uKhung.z; // đơn vị bán kính khung
        float r2 = dot(p, p);
        vec2 doiUv = uKhung.z / uCo;
        vec2 tamUv = uKhung.xy / uCo;
        vec2 uvG = tamUv + p * (1.0 + ${f4(KHUNG_KINH.meo)} * r2) * doiUv; // méo thùng: mép nén lại
        vec2 lech = p * ${f4(KHUNG_KINH.sacSai)} * r2; // quang sai màu ngang (uv)
        c = texture2D(tDiffuse, uvG);
        c.r = texture2D(tDiffuse, uvG + lech).r;
        c.b = texture2D(tDiffuse, uvG - lech).b;
        toiK = toiKhung(sqrt(r2));
      } else {
        c = texture2D(tDiffuse, vUv);
      }
      vec2 d = (vUv - 0.5) * vec2(tiLe, 1.0) / max(tiLe, 1.0) * 2.0;
      float v = smoothstep(banKinh, banKinh + ${VIGNETTE.rong.toFixed(2)}, length(d));
      c.rgb *= (1.0 - doToi * v) * (1.0 - toiK);
      c.rgb += (nhieu(gl_FragCoord.xy) - 0.5) / 255.0;
      gl_FragColor = c;
    }`).fs;

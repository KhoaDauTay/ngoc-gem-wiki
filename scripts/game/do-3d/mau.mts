// A10 (đợt hiệu ứng 3D): đổi màu và ΔE2000 cho các phép đo "Màu" (mục 1) và "Kính lưỡng sắc" (mục 3.6)
// trong docs/phien-ban/hieu-ung-3d-ke-hoach.md. Thuần, không phụ thuộc gì; trong-trang.js có bản chép JS thường
// của cùng công thức (test mau.test.mts so hai bản).
// Công thức: Sharma, Wu, Dalal (2005), "The CIEDE2000 color-difference formula"; sRGB → XYZ (D65) → Lab.

export type Lab = { L: number; a: number; b: number };

const tuyenTinh = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** '#rrggbb' hoặc '#rgb' → [r, g, b] 0–1 (sRGB, chưa tuyến tính). */
export function hexSangRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`Màu không hợp lệ: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
}

/** sRGB 0–1 → CIE Lab (D65, 2°). */
export function rgbSangLab([r, g, b]: readonly number[]): Lab {
  const R = tuyenTinh(r!), G = tuyenTinh(g!), B = tuyenTinh(b!);
  const X = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047;
  const Y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
  const Z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const fx = f(X), fy = f(Y), fz = f(Z);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

export const hexSangLab = (hex: string) => rgbSangLab(hexSangRgb(hex));

/** ΔE2000 giữa hai màu Lab (kL = kC = kH = 1). */
export function deltaE2000(x: Lab, y: Lab): number {
  const rad = Math.PI / 180;
  const C1 = Math.hypot(x.a, x.b), C2 = Math.hypot(y.a, y.b);
  const Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1 = (1 + G) * x.a, a2 = (1 + G) * y.a;
  const C1p = Math.hypot(a1, x.b), C2p = Math.hypot(a2, y.b);
  const goc = (b: number, a: number) => {
    if (a === 0 && b === 0) return 0;
    const h = Math.atan2(b, a) / rad;
    return h < 0 ? h + 360 : h;
  };
  const h1 = goc(x.b, a1), h2 = goc(y.b, a2);
  const dL = y.L - x.L, dC = C2p - C1p;
  let dh = 0;
  if (C1p * C2p !== 0) {
    dh = h2 - h1;
    if (dh > 180) dh -= 360;
    else if (dh < -180) dh += 360;
  }
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin((dh / 2) * rad);
  const Lm = (x.L + y.L) / 2, Cmp = (C1p + C2p) / 2;
  let hm = h1 + h2;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1 - h2) <= 180) hm = (h1 + h2) / 2;
    else hm = h1 + h2 < 360 ? (h1 + h2 + 360) / 2 : (h1 + h2 - 360) / 2;
  }
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad)
    + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hm - 275) / 25) ** 2));
  const RC = 2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7));
  const SL = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2);
  const SC = 1 + 0.045 * Cmp, SH = 1 + 0.015 * Cmp * T;
  const RT = -Math.sin(2 * dTheta * rad) * RC;
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}

export const deltaEHex = (a: string, b: string) => deltaE2000(hexSangLab(a), hexSangLab(b));

/** Độ chói tương đối (WCAG) của sRGB 0–1. */
export const doChoi = ([r, g, b]: readonly number[]) => 0.2126 * tuyenTinh(r!) + 0.7152 * tuyenTinh(g!) + 0.0722 * tuyenTinh(b!);

/** Sắc độ (hue, độ) theo HSL của sRGB 0–1; xám → NaN. */
export function sacDo([r, g, b]: readonly number[]): number {
  const mx = Math.max(r!, g!, b!), mn = Math.min(r!, g!, b!), d = mx - mn;
  if (d < 1e-6) return NaN;
  let h = mx === r ? ((g! - b!) / d) % 6 : mx === g ? (b! - r!) / d + 2 : (r! - g!) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}

/** Lệch sắc độ nhỏ nhất giữa hai góc (độ). */
export const lechSacDo = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

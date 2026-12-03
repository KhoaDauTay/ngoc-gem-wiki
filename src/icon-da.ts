// Icon đá quý 2D tự vẽ (phong cách sprite game), tô theo màu nhận diện. Hàm thuần, dùng chung cho
// GemSprite.astro (icon nhúng trong trang) và endpoint /icon-da/<id>.svg (file tĩnh trình duyệt cache được).
// Ánh sáng chiếu từ góc trên-trái. Mỗi mặt cắt lấy một tông trên thang sáng–tối của màu đá
// (tính trong OKLab nên tông tối không bị xỉn), viền ngoài là màu đá đậm (không dùng đen).

type Lab = [number, number, number];
type Pt = [number, number];

export interface TuyChonIcon {
  mau: string;
  kieu?: string;
  /** Bản cho cỡ dưới 40px: nét viền dày hơn, ít chi tiết hơn. */
  nho?: boolean;
  /** Tiền tố id cho gradient/clipPath; phải duy nhất trong trang khi nhúng nhiều icon. */
  id?: string;
}

// ---------- Màu: hex ↔ OKLab ----------
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const toLab = (hex: string): Lab | null => {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const n = parseInt(h, 16);
  const r = lin(((n >> 16) & 255) / 255), g = lin(((n >> 8) & 255) / 255), b = lin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
const toHex = ([L, A, B]: Lab) => {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return '#' + rgb.map((c) => Math.round(Math.min(1, Math.max(0, gam(Math.max(0, c)))) * 255).toString(16).padStart(2, '0')).join('');
};
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const CAB = ['cabochon', 'mat-meo', 'opal', 'anh-trang', 'sao', 'cabochon-van'];

/** Băm ngắn, tất định (FNV-1a 32 bit, cơ số 36) để sinh id gradient ổn định giữa các lần dựng. */
export const bam = (s: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
};

/** Phần bên trong thẻ <svg viewBox="0 0 100 100"> (defs + các path). */
export function veNoiDung({ mau, kieu = 'tron', nho = false, id = 'g' }: TuyChonIcon): string {
  const goc = toLab(mau) ?? toLab('#8a9499')!;
  const [L0, A0, B0] = goc;
  // Thang tông: t = -1 (tối nhất) … 0 (màu gốc) … 1 (sáng nhất). Mặt sáng nhạt dần sắc độ, mặt tối giữ sắc độ.
  const ramp = (t: number) => {
    t = cl(t, -1, 1);
    if (t >= 0) {
      const L = L0 + t * Math.max(0.12, Math.min(0.3, 1.02 - L0));
      const k = 1 - 0.4 * t;
      return toHex([cl(L), A0 * k, B0 * k]);
    }
    const L = L0 + t * Math.min(0.26, L0 * 0.5);
    return toHex([cl(L), A0 * (1 + 0.06 * -t), B0 * (1 + 0.06 * -t)]);
  };
  const mix = (hex: string, t: number) => {
    const o = toLab(hex)!;
    return toHex([L0 + (o[0] - L0) * t, A0 + (o[1] - A0) * t, B0 + (o[2] - B0) * t]);
  };
  const vien = toHex([cl(Math.min(L0 * 0.52, L0 - 0.28), 0.12), A0 * 0.85, B0 * 0.85]);
  const net = ramp(-0.85); // màu nét mặt cắt bên trong
  const sang = ramp(1);

  const C = 50;
  const LD: Pt = [-Math.SQRT1_2, -Math.SQRT1_2]; // hướng ánh sáng
  const W = nho ? 4.6 : 3.2; // nét viền ngoài
  const f = (n: number) => +n.toFixed(1);
  const P = (p: Pt[]) => 'M' + p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
  const at = (deg: number, r: number, cx = C, cy = C): Pt => [cx + Math.cos((deg * Math.PI) / 180) * r, cy + Math.sin((deg * Math.PI) / 180) * r];
  const huong = (p: Pt[], cx = C, cy = C) => {
    const x = p.reduce((s, q) => s + q[0], 0) / p.length - cx, y = p.reduce((s, q) => s + q[1], 0) / p.length - cy;
    const len = Math.hypot(x, y) || 1;
    return (x * LD[0] + y * LD[1]) / len;
  };
  const out: string[] = [];
  // Mặt cắt chỉ mang màu; nét mảnh giữa các mặt đặt một lần trên nhóm <g> bao ngoài (bỏ ở cỡ nhỏ cho khỏi rối).
  const mat = (d: string, t: number | string) => out.push(`<path d="${d}" fill="${typeof t === 'string' ? t : ramp(t)}"/>`);
  const NET = nho ? '' : ` stroke="${net}" stroke-opacity=".45" stroke-width=".6" stroke-linejoin="round"`;
  const moNhom = () => out.push(`<g${NET}>`);
  const dongNhom = () => out.push('</g>');
  const vienNgoai = (d: string) => out.push(`<path d="${d}" fill="none" stroke="${vien}" stroke-width="${W}" stroke-linejoin="round"/>`);
  // Tia lấp lánh 4 cánh cong
  const lapLanh = (x: number, y: number, r: number, o = 1) =>
    out.push(`<path d="M${f(x)} ${f(y - r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + r)}Q${f(x)} ${f(y)} ${f(x - r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y - r)}Z" fill="#fff"${o < 1 ? ` fill-opacity="${o}"` : ''}/>`);
  const defs: string[] = [];
  const gradBan = (x1: number, y1: number, x2: number, y2: number, a: string, b: string) => {
    defs.push(`<linearGradient id="${id}b" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`);
    return `url(#${id}b)`;
  };

  if (kieu === 'chu-nhat') {
    // Giác bậc (emerald cut): bát giác vát góc, ba bậc lùi vào đều nhau, mặt bàn ở giữa.
    const oct = (d: number): Pt[] => {
      const w = 41 - d, h = 31 - d, c = 11 - d * 0.586;
      return [[C - w + c, C - h], [C + w - c, C - h], [C + w, C - h + c], [C + w, C + h - c], [C + w - c, C + h], [C - w + c, C + h], [C - w, C + h - c], [C - w, C - h + c]];
    };
    const phap: Pt[] = [[0, -1], [0.7071, -0.7071], [1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071]];
    const vong = [0, 6, 11.5, 16].map(oct);
    moNhom();
    const kieuVong = [(l: number) => l * 0.85, (l: number) => l * 0.5 + 0.14, (l: number) => l * 0.8 - 0.08];
    for (let r = 0; r < 3; r++) {
      const a = vong[r], b = vong[r + 1];
      a.forEach((_, i) => {
        const j = (i + 1) % 8;
        const l = phap[i][0] * LD[0] + phap[i][1] * LD[1];
        mat(P([a[i], a[j], b[j], b[i]]), kieuVong[r](l));
      });
    }
    const ban = vong[3];
    mat(P(ban), gradBan(25, 34, 75, 66, ramp(0.55), ramp(-0.1)));
    dongNhom();
    if (!nho) {
      // phản chiếu "hành lang gương" trong mặt bàn + hai vệt sáng chéo
      out.push(`<path d="${P(oct(22))}" fill="none" stroke="${sang}" stroke-opacity=".18" stroke-width=".7"/>`);
    }
    out.push(`<path d="M30 ${C + 15}L44 ${C - 15}L50 ${C - 15}L36 ${C + 15}Z" fill="#fff" fill-opacity=".28"/>`);
    vienNgoai(P(vong[0]));
    lapLanh(30, 27, nho ? 10 : 8);
    if (!nho) lapLanh(70, 72, 3.5, 0.8);
  } else if (kieu === 'nhin-ngang') {
    // Nhìn ngang: phần vương miện (crown), gờ (girdle) và đáy nhọn (pavilion).
    const T = 24, G1 = 43, G2 = 48;
    const g = [6, 28, 50, 72, 94];
    const t0: Pt = [30, T], t2: Pt = [70, T];
    moNhom();
    mat(P([[g[0], G1], t0, [g[1], G1]]), 0.7);
    mat(P([t0, [g[2], G1], [g[1], G1]]), 0.3);
    mat(P([t0, t2, [g[2], G1]]), gradBan(30, T, 60, G1, ramp(0.6), ramp(0.05)));
    mat(P([t2, [g[3], G1], [g[2], G1]]), -0.15);
    mat(P([t2, [g[4], G1], [g[3], G1]]), -0.45);
    mat(P([[6, G1], [94, G1], [94, G2], [6, G2]]), 0.1);
    const cu: Pt = [50, 94];
    const pv = [6, 20, 36, 50, 64, 80, 94];
    const tp = [0.25, 0.5, 0.05, -0.2, 0.3, -0.55];
    for (let i = 0; i < 6; i++) mat(P([[pv[i], G2], [pv[i + 1], G2], cu]), tp[i]);
    dongNhom();
    vienNgoai(P([t0, t2, [94, G1], [94, G2], cu, [6, G2], [6, G1]]));
    lapLanh(38, 29, nho ? 10 : 8);
    if (!nho) lapLanh(33, 60, 3.5, 0.8);
  } else if (kieu === 'tinh-the') {
    // Cụm ba tinh thể lăng trụ lục giác đầu nhọn mọc trên đá mẹ.
    const tinhThe = (cx: number, w: number, y1: number, y2: number, xoay: number) => {
      const y0 = 90, e = 2.5, n = w * 0.42;
      const dinh: Pt = [cx + w * 0.08, y2];
      out.push(`<g transform="rotate(${xoay} ${cx} ${y0})"${NET}>`);
      mat(P([[cx - w, y0], [cx - w, y1], [cx - n, y1 + e], [cx - n, y0 + e]]), 0.4);
      mat(P([[cx - n, y0 + e], [cx - n, y1 + e], [cx + n, y1 + e], [cx + n, y0 + e]]), `url(#${id}t)`);
      mat(P([[cx + n, y0 + e], [cx + n, y1 + e], [cx + w, y1], [cx + w, y0]]), -0.5);
      mat(P([[cx - w, y1], [cx - n, y1 + e], dinh]), 0.8);
      mat(P([[cx - n, y1 + e], [cx + n, y1 + e], dinh]), 0.45);
      mat(P([[cx + n, y1 + e], [cx + w, y1], dinh]), -0.15);
      if (!nho) out.push(`<path d="M${f(cx - n + 1.6)} ${f(y1 + e + 4)}V${y0 - 14}" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>`);
      vienNgoai(P([[cx - w, y0], [cx - w, y1], dinh, [cx + w, y1], [cx + w, y0]]));
      out.push('</g>');
    };
    // gradient mặt trước, dùng chung cho cả ba tinh thể (toạ độ theo hộp của từng mặt)
    defs.push(`<linearGradient id="${id}t"><stop offset="0" stop-color="${ramp(0.15)}"/><stop offset="1" stop-color="${ramp(-0.2)}"/></linearGradient>`);
    tinhThe(29, 10, 50, 33, -20);
    tinhThe(72, 10.5, 45, 27, 17);
    tinhThe(49, 13, 33, 9, -2);
    // đá mẹ
    const da = 'M7 88Q11 78 24 80Q36 74 50 79Q64 73 77 79Q90 77 93 88Q92 95 50 95Q9 95 7 88Z';
    out.push(`<path d="${da}" fill="${mix('#6b6560', 0.78)}" stroke="${vien}" stroke-width="${W}" stroke-linejoin="round"/>`);
    if (!nho) out.push(`<path d="M16 84Q24 80 32 83M58 82Q68 78 80 82" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.4" stroke-linecap="round"/>`);
    lapLanh(43, 22, nho ? 9 : 7);
  } else if (kieu === 'ngoc-trai') {
    // Ngọc trai: khối cầu, ánh xà cừ, vành sáng phản chiếu ở mép dưới.
    defs.push(`<radialGradient id="${id}p" cx="40%" cy="36%" r="68%"><stop offset="0" stop-color="${mix('#ffffff', 0.85)}"/><stop offset=".35" stop-color="${ramp(0.45)}"/><stop offset=".78" stop-color="${ramp(-0.15)}"/><stop offset=".94" stop-color="${ramp(-0.4)}"/><stop offset="1" stop-color="${ramp(0.05)}"/></radialGradient>`);
    out.push(`<circle cx="50" cy="51" r="39" fill="url(#${id}p)" stroke="${vien}" stroke-width="${W}"/>`);
    out.push(`<path d="M${f(at(5, 34, 50, 51)[0])} ${f(at(5, 34, 50, 51)[1])}A34 34 0 0 1 ${f(at(65, 34, 50, 51)[0])} ${f(at(65, 34, 50, 51)[1])}" fill="none" stroke="${mix('#f4c6d8', 0.45)}" stroke-opacity=".75" stroke-width="${nho ? 3 : 2.2}" stroke-linecap="round"/>`);
    out.push(`<ellipse cx="38" cy="36" rx="11" ry="6.5" transform="rotate(-40 38 36)" fill="#fff" fill-opacity=".85"/>`);
  } else if (CAB.includes(kieu)) {
    // Cabochon: mặt vòm bầu dục nhìn hơi chếch, thấy một dải thành đá ở dưới.
    const cx = 50, cy = 46, rx = 42, ry = 31, day = 6;
    const vom = `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
    out.push(`<ellipse cx="${cx}" cy="${cy + day}" rx="${rx}" ry="${ry}" fill="${ramp(-0.7)}" stroke="${vien}" stroke-width="${W}"/>`);
    defs.push(`<radialGradient id="${id}c" cx="40%" cy="34%" r="72%"><stop offset="0" stop-color="${ramp(0.75)}"/><stop offset=".5" stop-color="${ramp(0)}"/><stop offset="1" stop-color="${ramp(-0.45)}"/></radialGradient>`);
    defs.push(`<clipPath id="${id}k"><path d="${vom}"/></clipPath>`);
    out.push(`<path d="${vom}" fill="url(#${id}c)"/>`);
    const trong: string[] = [];
    if (kieu === 'mat-meo') {
      // vân sợi lượn sóng + dải sáng mắt mèo vuông góc với sợi
      trong.push(`<path d="M4 34Q28 26 50 34T96 32M4 50Q28 42 50 50T96 48M4 64Q28 56 50 64T96 62" fill="none" stroke="${ramp(-0.6)}" stroke-opacity=".55" stroke-width="${nho ? 4 : 3.2}"/>`);
      trong.push(`<path d="M4 42Q28 34 50 42T96 40M4 57Q28 49 50 57T96 55" fill="none" stroke="${ramp(0.7)}" stroke-opacity=".45" stroke-width="${nho ? 3 : 2}"/>`);
      defs.push(`<linearGradient id="${id}m"><stop offset="0" stop-color="#fff6dc" stop-opacity="0"/><stop offset=".5" stop-color="#fff6dc" stop-opacity=".85"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></linearGradient>`);
      trong.push(`<path d="M53 12Q33 46 50 80Q69 46 53 12Z" fill="url(#${id}m)"/>`);
      trong.push(`<path d="M52.5 15Q47 46 50.5 77" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="${nho ? 2.2 : 1.2}" stroke-linecap="round"/>`);
    } else if (kieu === 'opal') {
      // đốm phản sắc (play-of-colour): mảnh màu nhỏ rải khắp mặt vòm
      const manh: [number, number, number, number, string][] = [
        [26, 34, 7, 20, '#3fcf8e'], [44, 26, 6, -15, '#3c8cf2'], [62, 30, 7, 35, '#f25aa8'], [74, 44, 6, 10, '#f4c24c'],
        [33, 52, 6, -30, '#f4c24c'], [52, 46, 8, 50, '#3fcf8e'], [68, 58, 6, -10, '#3c8cf2'], [24, 46, 5, 60, '#a26cf2'],
        [44, 64, 6, 15, '#f25aa8'], [58, 66, 5, -40, '#3fcf8e'], [80, 54, 4, 25, '#a26cf2'], [36, 40, 4, 0, '#f25aa8'],
      ];
      // cỡ nhỏ: ít mảnh hơn nhưng to hơn để còn đọc được
      (nho ? manh.filter((_, i) => i % 2 === 0) : manh).forEach(([x, y, r, q, c]) => {
        const k = nho ? 1.8 : 1.35, p: Pt[] = [at(q, r * k, x, y), at(q + 110, r * 0.6 * k, x, y), at(q + 180, r * 0.85 * k, x, y), at(q + 260, r * 0.55 * k, x, y)];
        trong.push(`<path d="${P(p)}" fill="${c}" fill-opacity=".72"/>`);
      });
    } else if (kieu === 'anh-trang') {
      // ánh xanh trôi trên mặt đá mặt trăng (adularescence)
      defs.push(`<radialGradient id="${id}s"><stop offset="0" stop-color="#eef5ff"/><stop offset=".4" stop-color="#8fb4ff" stop-opacity=".85"/><stop offset="1" stop-color="#5a86e8" stop-opacity="0"/></radialGradient>`);
      trong.push(`<ellipse cx="54" cy="40" rx="30" ry="19" transform="rotate(-12 54 40)" fill="url(#${id}s)"/>`);
    } else if (kieu === 'sao') {
      // sao sáu cánh (asterism)
      const sx = 52, sy = 42;
      [90, 30, 150].forEach((q) => {
        const a = at(q, 34, sx, sy), b = at(q + 180, 34, sx, sy), u = at(q + 90, 1.4, sx, sy), v = at(q - 90, 1.4, sx, sy);
        trong.push(`<path d="${P([a, u, b, v])}" fill="#fff" fill-opacity=".8"/>`);
      });
      trong.push(`<circle cx="${sx}" cy="${sy}" r="3.4" fill="#fff" fill-opacity=".9"/>`);
    } else if (kieu === 'cabochon-van') {
      // vân mạng (ngọc lam) / vân xám (howlite)
      const mauVan = mix('#3d342d', 0.62);
      const van = ['M8 38Q20 40 27 33T44 30L52 20', 'M44 30Q50 44 62 46T86 40', 'M27 33Q30 46 22 56T20 72', 'M62 46Q60 60 70 66L84 64', 'M50 76Q52 64 42 58'];
      trong.push(`<path d="${(nho ? van.slice(0, 2) : van).join('')}" fill="none" stroke="${mauVan}" stroke-opacity=".7" stroke-width="${nho ? 2.6 : 1.6}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
    if (trong.length) out.push(`<g clip-path="url(#${id}k)">${trong.join('')}</g>`);
    // phản quang ngắn ở mép phải-dưới, vệt sáng trăng khuyết theo mép trên-trái, tia lấp lánh
    const e = (q: number, d: number) => at(q, 1, cx, cy).map((v, i) => (i ? cy + (v - cy) * (ry - d) : cx + (v - cx) * (rx - d))) as Pt;
    const [p1, p2] = [e(8, 5), e(58, 5)];
    out.push(`<path d="M${f(p1[0])} ${f(p1[1])}A${rx - 5} ${ry - 5} 0 0 1 ${f(p2[0])} ${f(p2[1])}" fill="none" stroke="${sang}" stroke-opacity=".5" stroke-width="${nho ? 3 : 2.2}" stroke-linecap="round"/>`);
    out.push(`<path d="${vom}" fill="none" stroke="${vien}" stroke-width="${W}"/>`);
    const [a1, a2] = [e(192, 4.5), e(266, 4.5)];
    out.push(`<path d="M${f(a1[0])} ${f(a1[1])}A${rx - 4.5} ${ry - 4.5} 0 0 1 ${f(a2[0])} ${f(a2[1])}Q${f(cx - rx * 0.42)} ${f(cy - ry * 0.4)} ${f(a1[0])} ${f(a1[1])}Z" fill="#fff" fill-opacity=".8"/>`);
    lapLanh(62, 25, nho ? 7 : 5, 0.9);
  } else {
    // Giác tròn (round brilliant) nhìn từ trên: mặt bàn bát giác, 8 mặt sao, 8 mặt diều, 16 mặt viền.
    const R = 44, rt = 22.5, rs = 33;
    const v = (k: number) => at(22.5 + 45 * k, rt), s = (k: number) => at(45 * k, rs);
    const g = (k: number) => at(22.5 + 45 * k, R), m = (k: number) => at(45 * k, R);
    moNhom();
    const cung = (a: Pt, b: Pt, c: Pt) => `M${f(a[0])} ${f(a[1])}A${R} ${R} 0 0 1 ${f(b[0])} ${f(b[1])}L${f(c[0])} ${f(c[1])}Z`;
    for (let k = 0; k < 8; k++) {
      const l1 = huong([g(k - 1), m(k), s(k)]), l2 = huong([m(k), g(k), s(k)]);
      mat(cung(g(k - 1), m(k), s(k)), l1 * 0.8 + 0.18);
      mat(cung(m(k), g(k), s(k)), l2 * 0.8 - 0.22);
    }
    for (let k = 0; k < 8; k++) {
      const p = [v(k), s(k), g(k), s(k + 1)];
      // mặt diều dưới-phải bắt một chớp sáng phản chiếu cho có độ lấp lánh
      mat(P(p), k === 1 ? 0.3 : huong(p) * 0.75);
    }
    for (let k = 0; k < 8; k++) {
      const p = [v(k - 1), v(k), s(k)];
      mat(P(p), huong(p) * 0.6 + 0.12);
    }
    const ban = Array.from({ length: 8 }, (_, k) => v(k));
    mat(P(ban), gradBan(32, 32, 68, 68, ramp(0.6), ramp(-0.05)));
    dongNhom();
    out.push(`<path d="M39 61L52 39L58 39L45 61Z" fill="#fff" fill-opacity=".22"/>`);
    out.push(`<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="${vien}" stroke-width="${W}"/>`);
    lapLanh(36, 31, nho ? 11 : 9);
    if (!nho) lapLanh(67, 68, 3.5, 0.8);
  }
  const inner = (defs.length ? `<defs>${defs.join('')}</defs>` : '') + out.join('');
  return inner;
}

/** File SVG độc lập (có xmlns), mỗi file một icon nên id gradient cố định. */
export function veIcon({ mau, kieu, nho = false }: Omit<TuyChonIcon, 'id'>): string {
  const co = nho ? 36 : 100;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${co}" height="${co}" viewBox="0 0 100 100">${veNoiDung({ mau, kieu, nho, id: 'g' })}</svg>`;
}

// Đếm icon theo từng lượt dựng trang (khoá bằng đối tượng Request của trang), để id lặp được đánh số.
const demTheoTrang = new WeakMap<object, Map<string, number>>();
/** Id gradient tất định cho icon nhúng: băm màu + kiểu + cỡ, thêm "-n" từ lần lặp thứ hai trong cùng trang. */
export function idIcon(trang: object, mau: string, kieu: string, size: number): string {
  const goc = `g${bam(`${mau}|${kieu}|${size}`)}`;
  let dem = demTheoTrang.get(trang);
  if (!dem) { dem = new Map(); demTheoTrang.set(trang, dem); }
  const n = dem.get(goc) ?? 0;
  dem.set(goc, n + 1);
  return n ? `${goc}-${n}` : goc;
}

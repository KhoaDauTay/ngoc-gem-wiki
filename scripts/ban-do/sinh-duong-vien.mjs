// Sinh đường viền bản đồ thế giới từ Natural Earth 1:50m admin-0 countries (phạm vi công cộng).
// Chạy: node scripts/ban-do/sinh-duong-vien.mjs <ne50.json>
// Ra ba file:
//   src/ban-do-the-gioi.ts        hằng số phép chiếu (RONG, CAO, S, Y_TREN, O_DNA)
//   public/ban-do/the-gioi.svg    đường viền bản đồ lớn (đất, Việt Nam, Hoàng Sa, Trường Sa, nhãn)
//   public/ban-do/dong-nam-a.svg  khung phóng to Đông Nam Á
// File SVG nằm ngoài trang nên không đọc được biến CSS: màu ghi thẳng, đúng màu đang tính từ token trong
// src/layouts/Base.astro (đo trên trang /mo/ ngày 4/12/2026). Đổi token thì sửa bảng MAU dưới đây rồi chạy lại.
import fs from 'node:fs';
import path from 'node:path';

const [, , vao] = process.argv;
if (!vao) { console.error('Thiếu đường dẫn ne50.json'); process.exit(1); }
const j = JSON.parse(fs.readFileSync(vao, 'utf8'));
const GOC = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../..');

// --- Tham số giản lược (ghi lại ở đầu src/ban-do-the-gioi.ts) ---
const SAI_SO = 0.9;        // Douglas–Peucker, đơn vị bản đồ lớn (rộng 1000)
const SAI_SO_VN = 0.45;    // Việt Nam giữ chi tiết hơn
const DIEN_TICH_MIN = 2;   // bỏ đảo nhỏ hơn (đơn vị²), trừ vòng có chấm
const SAI_SO_DNA = 0.6, DIEN_TICH_MIN_DNA = 2;
const P = 1, P_VN = 10, P_DNA = 10; // làm tròn toạ độ: 1 = tới 1 đơn vị, 10 = tới 0,1 (Việt Nam và khung Đông Nam Á mịn hơn)

const MAU = {
  dat: '#dce2e0', vienDat: '#f2f4f1', // color-mix(--ke 60%, white), viền = --nen
  vn: '#9abab2', vienVn: '#629689',   // color-mix(--lien-ket 45%, white), viền 70%
  chu: '#0e6b5b', muc: '#13212a', bien: '#ffffff', khung: '#c5cfcb',
};
const FONT = `'Be Vietnam Pro',system-ui,'Segoe UI',Roboto,Arial,sans-serif`;

const R = Math.PI / 180;
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
const W = 1000, S = W / (2 * 2.7066297), LAT_MAX = 84, LAT_MIN = -58;
function ee(lon, lat) {
  const l = lon * R, t = Math.asin(M * Math.sin(lat * R)), t2 = t * t, t6 = t2 * t2 * t2;
  return [(l * Math.cos(t)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))];
}
const yTop = ee(0, LAT_MAX)[1];
const H = Math.round((yTop - ee(0, LAT_MIN)[1]) * S);
const the = (lon, lat) => { const [x, y] = ee(lon, lat); return [x * S + W / 2, (yTop - y) * S]; };
// Ô phóng to Đông Nam Á: equirectangular, hệ số cos(15°)
const IN = { lon0: 94, lon1: 118.5, lat0: 4.5, lat1: 25.5, w: 300 };
const C = Math.cos(15 * R), KS = IN.w / ((IN.lon1 - IN.lon0) * C);
const IH = Math.round((IN.lat1 - IN.lat0) * KS);
const kep = (v, a, b) => Math.max(a, Math.min(b, v));
// điểm ngoài khung bị ép về mép khung (cách 1°): phần thừa nằm ngoài vùng nhìn thấy
const dna = (lon, lat) => [(kep(lon, IN.lon0 - 1, IN.lon1 + 1) - IN.lon0) * C * KS, (IN.lat1 - kep(lat, IN.lat0 - 1, IN.lat1 + 1)) * KS];

// --- Mọi chấm trên bản đồ: noi-xuat-hien/*.yaml và mo/*.mdoc ---
function docToaDo(thuMuc) {
  const dir = path.join(GOC, thuMuc), out = [];
  for (const f of fs.readdirSync(dir)) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8');
    const la = s.match(/^viDo:\s*(-?[\d.]+)/m), lo = s.match(/^kinhDo:\s*(-?[\d.]+)/m);
    if (la && lo) out.push({ ten: f, lon: +lo[1], lat: +la[1] });
  }
  return out;
}
const CHAM = [...docToaDo('src/content/noi-xuat-hien'), ...docToaDo('src/content/mo')];

function dp(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let mx = 0, idx = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-9;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / L; if (d > mx) { mx = d; idx = i; } }
    if (mx > tol) { keep[idx] = 1; st.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; s += x1 * y2 - x2 * y1; } return Math.abs(s / 2); };
const trong = (x, y, p) => { let c = false; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const [xi, yi] = p[i], [xk, yk] = p[k]; if ((yi > y) !== (yk > y) && x < ((xk - xi) * (y - yi)) / (yk - yi) + xi) c = !c; } return c; };
const kc = (x, y, p) => Math.min(...p.map(([a, b]) => Math.hypot(a - x, b - y)));
const num = (n, P) => { const t = (n / P).toString(); return t.replace(/^(-?)0\./, '$1.'); };
function ringPath(p, P) {
  // toạ độ tương đối, một chữ "l" cho cả vòng (SVG tự hiểu các cặp số tiếp theo là lineto)
  let px = Math.round(p[0][0] * P), py = Math.round(p[0][1] * P), s = `M${num(px, P)} ${num(py, P)}l`, first = true;
  const add = (t) => { s += first || t.startsWith('-') ? t : ' ' + t; first = false; };
  let n = 0;
  for (let i = 1; i < p.length; i++) {
    const x = Math.round(p[i][0] * P), y = Math.round(p[i][1] * P);
    if (x === px && y === py) continue;
    add(num(x - px, P)); add(num(y - py, P)); px = x; py = y; n++;
  }
  return n < 2 ? '' : s + 'z';
}
const rutGon = (raw, tol) => {
  // vòng khép kín: tách tại điểm xa điểm đầu nhất rồi rút gọn hai nửa
  let k = 0, mx = -1; raw.forEach(([x, y], i) => { const d = Math.hypot(x - raw[0][0], y - raw[0][1]); if (d > mx) { mx = d; k = i; } });
  return [...dp(raw.slice(0, k + 1), tol), ...dp(raw.slice(k), tol).slice(1, -1)];
};

// Vòng nào chứa (hoặc gần nhất với) một chấm thì luôn giữ, kể cả đảo nhỏ (Bahrain, Polynesia thuộc Pháp…).
function vongCoCham(proj, loc) {
  const vong = [];
  for (const f of j.features) {
    if (f.properties.ADM0_A3 === 'ATA') continue;
    const g = f.geometry, polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    for (const poly of polys) poly.forEach((ring, ri) => { if (ri === 0 && (!loc || loc(ring))) vong.push(ring); });
  }
  const giu = new Set();
  for (const c of CHAM) {
    const [x, y] = proj(c.lon, c.lat);
    let tot = null, dmin = Infinity;
    for (const ring of vong) {
      const p = ring.map(([lo, la]) => proj(lo, kep(la, LAT_MIN, LAT_MAX)));
      if (trong(x, y, p)) { tot = ring; dmin = 0; break; }
      const d = kc(x, y, p); if (d < dmin) { dmin = d; tot = ring; }
    }
    if (tot && (dmin < 25 || dmin === Infinity)) giu.add(tot);
  }
  return giu;
}

// Nước nhỏ giáp nước khác (Liban, Luxembourg, Brunei, Đông Timor…): bỏ đi sẽ để lại lỗ trên đất liền, nên chỉ
// bỏ theo diện tích những vòng là đảo riêng (không chung đỉnh nào với nước khác).
const dinh = new Map();
for (const f of j.features) {
  const a = f.properties.ADM0_A3, g = f.geometry, polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  for (const poly of polys) for (const ring of poly) for (const [lo, la] of ring) {
    const k = `${lo.toFixed(3)},${la.toFixed(3)}`, s = dinh.get(k);
    if (!s) dinh.set(k, a); else if (s !== a) dinh.set(k, '*');
  }
}
const giapRanh = (ring) => ring.some(([lo, la]) => dinh.get(`${lo.toFixed(3)},${la.toFixed(3)}`) === '*');

function build(proj, tol, tolVn, minA, filt, pDat, pVn) {
  const giu = vongCoCham(proj, filt);
  const out = { dat: [], vn: [], vong: [], co: new Set(), nuoc: new Set(), giu };
  for (const f of j.features) {
    if (f.properties.ADM0_A3 === 'ATA') continue;
    const vn = f.properties.ADM0_A3 === 'VNM';
    const g = f.geometry, polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    for (const poly of polys) for (const ring of poly) {
      if (filt && !filt(ring)) continue;
      const raw = ring.map(([lo, la]) => proj(lo, kep(la, LAT_MIN, LAT_MAX)));
      const batBuoc = giu.has(ring);
      let pts = rutGon(raw, vn ? tolVn : tol);
      const nho = pts.length < 4 || area(pts) < minA, lienDat = nho && !batBuoc && giapRanh(ring);
      if (nho && !batBuoc && !lienDat) continue;
      if ((batBuoc || lienDat) && pts.length < 4) pts = rutGon(raw, 0.05);
      let r = ringPath(pts, vn ? pVn : pDat);
      if (!r && batBuoc) { // đảo quá nhỏ so với lưới làm tròn: vẽ hình thoi 1,5 đơn vị quanh tâm
        const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
        pts = [[cx, cy - 1.5], [cx + 1.5, cy], [cx, cy + 1.5], [cx - 1.5, cy]];
        r = ringPath(pts, vn ? pVn : pDat);
      }
      if (r) { (vn ? out.vn : out.dat).push(r); out.vong.push(pts); out.co.add(ring); out.nuoc.add(f.properties.ADM0_A3); }
    }
  }
  return out;
}

const w = build(the, SAI_SO, SAI_SO_VN, DIEN_TICH_MIN, null, P, P_VN);
const inBox = (ring) => ring.some(([lo, la]) => lo > IN.lon0 - 3 && lo < IN.lon1 + 3 && la > IN.lat0 - 3 && la < IN.lat1 + 3);
const d = build(dna, SAI_SO_DNA, 0.4, DIEN_TICH_MIN_DNA, inBox, P_DNA, P_DNA);

// Tự kiểm: mỗi chấm phải nằm trong, hoặc cách không quá 6 đơn vị, một vòng đất đã giữ.
const lech = CHAM.filter((c) => {
  const [x, y] = the(c.lon, c.lat);
  return !w.vong.some((p) => trong(x, y, p) || kc(x, y, p) <= 6);
});
if (lech.length) { console.error('Chấm không có đất gần:', lech.map((c) => `${c.ten} (${c.lon}, ${c.lat})`).join('; ')); process.exit(1); }
// Vòng đất chứa (hoặc gần nhất với) chấm phải thật sự được vẽ, so theo chính vòng đó, không theo khoảng cách.
const mat = [...w.giu].filter((r) => !w.co.has(r));
if (mat.length) { console.error(`${mat.length} vòng đất có chấm bị bỏ`); process.exit(1); }
// Nước nào trong dữ liệu không còn vòng nào (đảo nhỏ không có chấm): in ra để đối chiếu với quocGia.
const tatCa = new Set(j.features.map((f) => f.properties.ADM0_A3).filter((a) => a !== 'ATA'));
const boHet = [...tatCa].filter((a) => !w.nuoc.has(a));
if (process.env.IN_NUOC_BO) console.log('Nước bị bỏ hết (không có chấm):', boHet.join(' '));

// --- Hoàng Sa, Trường Sa: không có trong Natural Earth 1:50m, chấm tay vài đảo tiêu biểu (giống BanDoMo.astro) ---
const HOANG_SA = [[111.6, 16.5], [112.3, 16.8], [111.2, 16.0], [112.0, 16.2]];
const TRUONG_SA = [[114.3, 10.4], [112.9, 9.9], [114.0, 8.9], [115.0, 10.9], [113.6, 11.4]];
const f1 = (n) => String(Math.round(n * 10) / 10);
const chamDao = (proj, r) => [...HOANG_SA, ...TRUONG_SA].map(([lo, la]) => { const [x, y] = proj(lo, la); return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}"/>`; }).join('');
const chu = (proj, lo, la, dx, dy, lop, s) => { const [x, y] = proj(lo, la); return `<text class="${lop}" x="${f1(x + dx)}" y="${f1(y + dy)}">${s}</text>`; };

const svgTheGioi = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`
  // Khung ảnh hẹp (≤ 600 đơn vị hiển thị, tức điện thoại): ẩn nhãn SVG, BanDoTheGioi.astro hiện nhãn HTML thay thế.
  + `<style>.t{font:italic 9px ${FONT};fill:${MAU.chu}}@media (max-width:600px){.t{display:none}}</style>`
  + `<path fill="${MAU.dat}" stroke="${MAU.vienDat}" stroke-width=".5" stroke-linejoin="round" d="${w.dat.join('')}"/>`
  + `<path fill="${MAU.vn}" stroke="${MAU.vienVn}" stroke-width=".6" stroke-linejoin="round" d="${w.vn.join('')}"/>`
  + `<g fill="${MAU.vn}">${chamDao(the, 1.1)}</g>`
  + chu(the, 112.6, 16.5, 4, 0, 't', 'Hoàng Sa') + chu(the, 115.4, 10, 3, 4, 't', 'Trường Sa')
  + `</svg>\n`;

const svgDna = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${IN.w} ${IH}" width="${IN.w}" height="${IH}">`
  + `<style>.t{font:italic 13px ${FONT};fill:${MAU.chu}}.n{font:600 13px ${FONT};fill:${MAU.muc};opacity:.75}</style>`
  + `<rect width="${IN.w}" height="${IH}" fill="${MAU.bien}"/>`
  + `<path fill="${MAU.dat}" stroke="${MAU.vienDat}" stroke-width=".5" stroke-linejoin="round" d="${d.dat.join('')}"/>`
  + `<path fill="${MAU.vn}" stroke="${MAU.vienVn}" stroke-width=".6" stroke-linejoin="round" d="${d.vn.join('')}"/>`
  + `<g fill="${MAU.vn}">${chamDao(dna, 2.2)}</g>`
  + chu(dna, 112.9, 16.3, 0, 0, 't', 'Hoàng Sa') + chu(dna, 112.2, 7.9, 0, 0, 't', 'Trường Sa') + chu(dna, 106.3, 15.6, 0, 0, 'n', 'Việt Nam')
  + `<rect x=".5" y=".5" width="${IN.w - 1}" height="${IH - 1}" fill="none" stroke="${MAU.khung}"/>`
  + `</svg>\n`;

const ts = `// TỰ SINH bằng scripts/ban-do/sinh-duong-vien.mjs, đừng sửa tay. Nguồn: Natural Earth 1:50m admin-0 countries
// (phạm vi công cộng), bỏ Nam Cực. Rút gọn Douglas–Peucker: sai số ${String(SAI_SO).replace('.', ',')} đơn vị (Việt Nam ${String(SAI_SO_VN).replace('.', ',')}),
// toạ độ tương đối làm tròn tới 1 đơn vị (Việt Nam và khung Đông Nam Á tới 0,1), bỏ đảo dưới ${DIEN_TICH_MIN} đơn vị² trừ vòng đất có chấm
// (kiểm mọi chấm trong noi-xuat-hien và mo). Khung Đông Nam Á: sai số ${String(SAI_SO_DNA).replace('.', ',')}, bỏ đảo dưới ${DIEN_TICH_MIN_DNA} đơn vị².
// Đường viền vẽ trong public/ban-do/the-gioi.svg và public/ban-do/dong-nam-a.svg (cùng viewBox với RONG×CAO
// và O_DNA.w×O_DNA.h). Phép chiếu: xem src/components/BanDoTheGioi.astro.
export const RONG = ${W};
export const CAO = ${H};
export const S = ${S};
export const Y_TREN = ${yTop};
export const O_DNA = ${JSON.stringify({ ...IN, h: IH, ks: KS, c: C })};
`;
fs.mkdirSync(path.join(GOC, 'public/ban-do'), { recursive: true });
fs.writeFileSync(path.join(GOC, 'src/ban-do-the-gioi.ts'), ts);
fs.writeFileSync(path.join(GOC, 'public/ban-do/the-gioi.svg'), svgTheGioi);
fs.writeFileSync(path.join(GOC, 'public/ban-do/dong-nam-a.svg'), svgDna);
const B = (s) => Buffer.byteLength(s);
console.log(`H ${H} IH ${IH} | the-gioi.svg ${B(svgTheGioi)} B, dong-nam-a.svg ${B(svgDna)} B, ts ${B(ts)} B | ${CHAM.length} chấm đều có đất`);

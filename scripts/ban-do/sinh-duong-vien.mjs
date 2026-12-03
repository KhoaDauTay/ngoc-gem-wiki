// Sinh đường viền bản đồ thế giới từ Natural Earth 1:50m (đã có sẵn ở scratchpad/geo/ne50.json)
import fs from 'node:fs';
const [, , vao, ra] = process.argv;
const j = JSON.parse(fs.readFileSync(vao, 'utf8'));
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
const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '');
const num = (n) => { const t = (Math.round(n) / 10).toString(); return t.replace(/^(-?)0\./, '$1.'); };
function ringPath(p) {
  // toạ độ tương đối, một chữ "l" cho cả vòng (SVG tự hiểu các cặp số tiếp theo là lineto)
  let px = Math.round(p[0][0] * 10), py = Math.round(p[0][1] * 10), s = `M${num(px)} ${num(py)}l`, first = true;
  const add = (t) => { s += first || t.startsWith('-') ? t : ' ' + t; first = false; };
  let n = 0;
  for (let i = 1; i < p.length; i++) {
    const x = Math.round(p[i][0] * 10), y = Math.round(p[i][1] * 10);
    if (x === px && y === py) continue;
    add(num(x - px)); add(num(y - py)); px = x; py = y; n++;
  }
  return n < 3 ? '' : s + 'z';
}
function build(proj, tol, minA, filt) {
  const out = { dat: [], vn: [] };
  for (const f of j.features) {
    if (f.properties.ADM0_A3 === 'ATA') continue;
    const g = f.geometry, polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    for (const poly of polys) for (const ring of poly) {
      if (filt && !filt(ring)) continue;
      const raw = ring.map(([lo, la]) => proj(lo, Math.max(LAT_MIN, Math.min(LAT_MAX, la))));
      // vòng khép kín: tách tại điểm xa điểm đầu nhất rồi rút gọn hai nửa
      let k = 0, mx = -1; raw.forEach(([x, y], i) => { const d = Math.hypot(x - raw[0][0], y - raw[0][1]); if (d > mx) { mx = d; k = i; } });
      const pts = [...dp(raw.slice(0, k + 1), tol), ...dp(raw.slice(k), tol).slice(1, -1)];
      if (pts.length < 4 || area(pts) < minA) continue;
      const r = ringPath(pts); if (r) (f.properties.ADM0_A3 === 'VNM' ? out.vn : out.dat).push(r);
    }
  }
  return { dat: out.dat.join(''), vn: out.vn.join('') };
}
const w = build(the, 0.45, 1.2);
const inBox = (ring) => ring.some(([lo, la]) => lo > IN.lon0 - 3 && lo < IN.lon1 + 3 && la > IN.lat0 - 3 && la < IN.lat1 + 3);
const d = build(dna, 0.4, 1.5, inBox);
const ts = `// TỰ SINH — đừng sửa tay. Nguồn: Natural Earth 1:50m admin-0 countries (phạm vi công cộng),
// rút gọn Douglas–Peucker. Xem chú thích phép chiếu trong src/components/BanDoTheGioi.astro.
export const RONG = ${W};
export const CAO = ${H};
export const S = ${S};
export const Y_TREN = ${yTop};
export const O_DNA = ${JSON.stringify({ ...IN, h: IH, ks: KS, c: C })};
export const DAT = ${JSON.stringify(w.dat)};
export const VIET_NAM = ${JSON.stringify(w.vn)};
export const DAT_DNA = ${JSON.stringify(d.dat)};
export const VIET_NAM_DNA = ${JSON.stringify(d.vn)};
`;
fs.writeFileSync(ra, ts);
console.log('H', H, 'IH', IH, 'bytes', ts.length, 'world', w.dat.length + w.vn.length, 'dna', d.dat.length + d.vn.length);
for (const [n, lo, la] of [['lon55,-12', 55, -12], ['lon108,-12', 108, -12], ['lon60,-45', 60, -45], ['aus113,-25', 113, -25], ['mad50,-25', 50, -25], ['kerg', 69, -49], ['sumatra', 105, -6]]) console.log(n, the(lo, la).map(Math.round));

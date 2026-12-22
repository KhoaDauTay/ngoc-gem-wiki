// Cảnh 2D (SVG) của Bàn nuôi tinh thể: dựng khung một lần theo kiểu cảnh, mỗi khung hình chỉ đổi thuộc tính.
// Hình tinh thể là minh hoạ dạng quen, không phải hình đo thật. Không cấp phát phần tử trong lúc chạy.
import type { DangNuoi, VaiGiaiDoan } from './logic.ts';
import type { Canh, KieuCanh, TrangThaiCanh } from './canh.ts';

export type { Canh, KieuCanh, TrangThaiCanh };
/** Cảnh vẽ theo vai trò giai đoạn; quy về chỉ số 0–3 của bốn vai. */
const SO_VAI: Record<VaiGiaiDoan, number> = { 'chuan-bi': 0, 'bien-doi': 1, moc: 2, sau: 3 };
const coSo = (s: TrangThaiCanh) => ({ ...s, gd: SO_VAI[s.vai] ?? 0 });

const NS = 'http://www.w3.org/2000/svg';
const W = 400;
const H = 300;

function el<K extends keyof SVGElementTagNameMap>(ten: K, thuocTinh: Record<string, string | number> = {}, cha?: Element): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, ten);
  for (const [k, v] of Object.entries(thuocTinh)) e.setAttribute(k, String(v));
  cha?.appendChild(e);
  return e;
}

const so = (x: number) => (Number.isFinite(x) ? Math.round(x * 100) / 100 : 0);
const kep = (x: number, a = 0, b = 1) => (Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : a);

/** Đa giác của tinh thể (nhìn nghiêng), tâm (0,0), cạnh lớn nhất khoảng L. Trả hai mảng: mặt tối (bên) và mặt sáng (trên). */
export function hinhTinhThe(dang: DangNuoi, L: number): { ben: string; tren: string; net: string } {
  const p = (ds: [number, number][]) => ds.map(([x, y]) => `${so(x * L)},${so(y * L)}`).join(' ');
  switch (dang) {
    case 'tam-luc-giac': {
      // Tấm lục giác nằm nghiêng: mặt trên dẹt, bề dày nhỏ (hồng ngọc trong đá hoa hay có dạng tấm).
      const tren: [number, number][] = [];
      for (let k = 0; k < 6; k++) { const a = (Math.PI / 3) * k; tren.push([Math.cos(a), Math.sin(a) * 0.42 - 0.12]); }
      const ben: [number, number][] = [[-1, -0.12], [-0.5, 0.244], [0.5, 0.244], [1, -0.12], [1, 0.16], [0.5, 0.524], [-0.5, 0.524], [-1, 0.16]];
      return { ben: p(ben), tren: p(tren), net: p([[-0.5, 0.244], [-0.5, 0.524]]) + ' ' + p([[0.5, 0.244], [0.5, 0.524]]) };
    }
    case 'thung-luc-giac': {
      const ben: [number, number][] = [[-0.34, -1], [0.34, -1], [0.5, -0.35], [0.5, 0.35], [0.34, 1], [-0.34, 1], [-0.5, 0.35], [-0.5, -0.35]];
      const tren: [number, number][] = [[-0.34, -1], [0.34, -1], [0.22, -0.82], [-0.22, -0.82]];
      return { ben: p(ben), tren: p(tren), net: p([[-0.15, -0.82], [-0.18, 0.95]]) + ' ' + p([[0.15, -0.82], [0.18, 0.95]]) };
    }
    case 'bat-dien': {
      const ben: [number, number][] = [[0, -1], [0.85, 0], [0, 1], [-0.85, 0]];
      const tren: [number, number][] = [[0, -1], [0.85, 0], [0.12, 0.08], [-0.85, 0]];
      return { ben: p(ben), tren: p(tren), net: p([[0, -1], [0.12, 0.08], [0, 1]]) };
    }
    case 'boule': {
      // Khối boule: hình quả lê dựng đứng, đáy hẹp trên bệ.
      const ds: [number, number][] = [];
      for (let k = 0; k <= 16; k++) {
        const y = -1 + (2 * k) / 16;
        const r = 0.18 + 0.32 * Math.sin(((y + 1) / 2) * Math.PI * 0.92 + 0.12);
        ds.push([r, y]);
      }
      const ben = [...ds, ...ds.slice().reverse().map(([x, y]) => [-x, y] as [number, number])];
      const tren = ds.slice(0, 6).map(([x, y]) => [x * 0.5, y] as [number, number]);
      return { ben: p(ben), tren: p([...tren, ...tren.slice().reverse().map(([x, y]) => [x - 0.08, y] as [number, number])]), net: '' };
    }
    case 'lang-tru-luc-giac': {
      // Lăng trụ sáu cạnh đầu phẳng, dựng đứng (beryl): mặt đáy trên là lục giác nhìn nghiêng.
      const tren: [number, number][] = [];
      for (let k = 0; k < 6; k++) { const a = (Math.PI / 3) * k; tren.push([Math.cos(a) * 0.42, Math.sin(a) * 0.14 - 0.85]); }
      const ben: [number, number][] = [[-0.42, -0.85], [0.42, -0.85], [0.42, 0.86], [0.21, 0.98], [-0.21, 0.98], [-0.42, 0.86]];
      return { ben: p(ben), tren: p(tren), net: p([[-0.21, -0.73], [-0.21, 0.98], [0.21, 0.98], [0.21, -0.73]]) };
    }
    case 'lang-tru-chop': {
      // Lăng trụ sáu cạnh, đầu nhọn hình chóp (thạch anh).
      const ben: [number, number][] = [[0, -1], [0.38, -0.45], [0.38, 0.9], [0.14, 1], [-0.14, 1], [-0.38, 0.9], [-0.38, -0.45]];
      const tren: [number, number][] = [[0, -1], [0.38, -0.45], [0.14, -0.36], [-0.14, -0.36], [-0.38, -0.45]];
      return { ben: p(ben), tren: p(tren), net: p([[-0.14, -0.36], [-0.14, 1], [0.14, 1], [0.14, -0.36]]) };
    }
    default:
      return { ben: '', tren: '', net: '' };
  }
}

/** Màu đậm hơn hay nhạt hơn (mặt bên, mặt trên). */
export function phaMau(hex: string, k: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '#999999';
  const n = parseInt(m[1], 16);
  const kenh = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = k >= 0 ? c + (255 - c) * k : c * (1 + k);
    return Math.round(kep(v, 0, 255)).toString(16).padStart(2, '0');
  });
  return `#${kenh.join('')}`;
}


/** Tinh thể dùng chung cho mọi cảnh: dựng một lần, cảnh chỉ gọi ve() mỗi khung hình. */
type TinhThe = {
  g: SVGGElement;
  ve(dang: DangNuoi | null, mau: string | null, lon: number, x: number, y: number, L: number, sang?: number): void;
};

function taoTinhThe(): TinhThe {
  const g = el('g', {});
  const ben = el('polygon', { 'stroke-linejoin': 'round', 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke' }, g);
  const tren = el('polygon', { 'stroke-linejoin': 'round', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }, g);
  const net = el('polyline', { fill: 'none', 'stroke-width': 0.8, 'stroke-opacity': 0.55, 'vector-effect': 'non-scaling-stroke' }, g);
  let dangCu: DangNuoi | null = null;
  return {
    g,
    ve(dang, mau, lon, x, y, L, sang = 0) {
      const thay = !!dang && dang !== 'khong' && !!mau && lon > 0.002;
      g.setAttribute('visibility', thay ? 'visible' : 'hidden');
      if (!thay) return;
      if (dang !== dangCu) {
        const h = hinhTinhThe(dang!, 1);
        ben.setAttribute('points', h.ben);
        tren.setAttribute('points', h.tren);
        net.setAttribute('points', h.net);
        dangCu = dang;
      }
      const c = sang > 0 ? phaMau('#ff8a3d', 0.1) : mau!;
      const tron = (a: string, b: string, k: number) => (k <= 0 ? a : b);
      ben.setAttribute('fill', tron(phaMau(mau!, -0.25), phaMau(c, -0.1), sang));
      tren.setAttribute('fill', tron(phaMau(mau!, 0.25), phaMau(c, 0.3), sang));
      ben.setAttribute('stroke', phaMau(mau!, -0.5));
      tren.setAttribute('stroke', phaMau(mau!, -0.35));
      net.setAttribute('stroke', phaMau(mau!, 0.5));
      g.setAttribute('transform', `translate(${so(x)} ${so(y)}) scale(${so(Math.max(0.001, L * lon))})`);
      g.setAttribute('opacity', String(so(0.55 + 0.45 * lon)));
    },
  };
}

export function taoCanh(svg: SVGSVGElement, kieu: KieuCanh): Canh {
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const defs = el('defs', {}, svg);
  const gNong = el('radialGradient', { id: 'nuoi-nong', cx: '50%', cy: '55%', r: '60%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#ff9a3c', 'stop-opacity': 0.75 }, gNong);
  el('stop', { offset: '100%', 'stop-color': '#ff6a1f', 'stop-opacity': 0 }, gNong);
  const tinh = taoTinhThe();

  switch (kieu) {
    case 'da-hoa':
      return canhDaHoa(svg, tinh);
    case 'pegmatit':
      return canhPegmatit(svg, tinh);
    case 'verneuil':
      return canhVerneuil(svg, tinh);
    case 'thuy-nhiet':
      return canhThuyNhiet(svg, tinh);
    case 'tro-dung':
      return canhTroDung(svg, tinh);
    default:
      // Kiểu cảnh chưa có code vẽ (dữ liệu mới hơn code): nền trơn, chỉ vẽ tinh thể.
      return canhTron(svg, tinh);
  }
}

function canhTron(svg: SVGSVGElement, tinh: TinhThe): Canh {
  el('rect', { x: 0, y: 0, width: W, height: H, fill: '#1d2730' }, svg);
  svg.appendChild(tinh.g);
  return { capNhat: (s) => tinh.ve(s.dang, s.mau, s.lon, 200, 160, 60) };
}

// ---------- Khối đá hoa (biến chất) ----------
function canhDaHoa(svg: SVGSVGElement, tinh: TinhThe): Canh {
  const troi = el('rect', { x: 0, y: 0, width: W, height: H, fill: '#9fc3d6' }, svg);
  const bien = el('rect', { x: 0, y: 0, width: W, height: 90, fill: '#3d7ea6' }, svg);
  const da = el('path', { fill: '#d9d4c7', stroke: '#8f8a7e', 'stroke-width': 1 }, svg);
  // Lớp đá vôi (giai đoạn 1) uốn dần thành vân đá hoa (giai đoạn 2 trở đi).
  const lop: SVGPathElement[] = [];
  for (let i = 0; i < 6; i++) lop.push(el('path', { fill: 'none', stroke: '#a9a291', 'stroke-width': 1.4, 'stroke-opacity': 0.8 }, svg));
  const muoi: SVGRectElement[] = [];
  for (let i = 0; i < 3; i++) muoi.push(el('rect', { x: 30, width: 340, height: 5, fill: '#f3efe2', opacity: 0.9 }, svg));
  const nong = el('rect', { x: 0, y: 60, width: W, height: H - 60, fill: 'url(#nuoi-nong)' }, svg);
  const hoc = el('ellipse', { cx: 200, cy: 190, rx: 0, ry: 0, fill: '#efece4', stroke: '#b9b3a4', 'stroke-width': 1 }, svg);
  const soi = el('g', {}, svg);
  for (let i = 0; i < 14; i++) el('ellipse', { cx: 40 + ((i * 53) % 320), cy: 268 + ((i * 7) % 18), rx: 9 + (i % 4) * 3, ry: 5 + (i % 3) * 2, fill: i % 2 ? '#b8ad98' : '#a59a85' }, soi);
  svg.appendChild(tinh.g);

  return {
    capNhat(s0) {
      const s = coSo(s0);
      // Giai đoạn 0: biển trên lớp đá vôi; 1: nén, nung; 2: tinh thể mọc trong hốc; 3: karst, tinh thể nằm trong sỏi.
      const nen = s.gd === 0 ? 1 - s.trong : 0;
      bien.setAttribute('height', String(so(70 + 30 * nen)));
      bien.setAttribute('opacity', String(so(s.gd === 0 ? 1 : 0)));
      troi.setAttribute('fill', s.gd >= 3 ? '#a9cfe0' : '#7f98a6');
      const uon = s.gd === 0 ? 0 : s.gd === 1 ? s.trong : 1;
      const xoi = s.gd >= 3 ? s.trong : 0;
      const dinh = 90 + 70 * xoi;
      // Mặt đá: phẳng khi còn là đá vôi, gồ lên khi nén, bị khoét lõm khi karst.
      da.setAttribute('d', `M0 ${so(dinh + 10 * uon)} Q 100 ${so(dinh - 30 * uon)} 200 ${so(dinh + 40 * xoi)} T 400 ${so(dinh + 5 * uon)} L 400 ${H} L 0 ${H} Z`);
      da.setAttribute('fill', uon > 0.5 ? '#ecebe6' : '#d9d4c7');
      lop.forEach((p, i) => {
        const y = 120 + i * 26;
        const b = 22 * uon * (i % 2 ? 1 : -1);
        p.setAttribute('d', `M0 ${y} C 100 ${so(y + b)} 160 ${so(y - b)} 220 ${so(y + b * 0.6)} S 340 ${so(y - b)} 400 ${y}`);
        p.setAttribute('stroke', uon > 0.5 ? '#c4c6cc' : '#a9a291');
        p.setAttribute('opacity', String(so(1 - xoi * 0.8)));
      });
      muoi.forEach((m, i) => {
        m.setAttribute('y', String(140 + i * 52));
        m.setAttribute('opacity', String(so((1 - uon) * 0.9)));
      });
      const nhiet = s.gd === 1 ? s.trong : s.gd === 2 ? 1 - s.trong * 0.6 : 0;
      nong.setAttribute('opacity', String(so(nhiet)));
      const moHoc = s.gd >= 2 && s.gd < 3 ? 1 : s.gd >= 3 ? 1 - s.trong : 0;
      hoc.setAttribute('rx', String(so(62 * moHoc)));
      hoc.setAttribute('ry', String(so(42 * moHoc)));
      soi.setAttribute('opacity', String(so(xoi)));
      // Tinh thể: trong hốc, rồi rơi xuống sỏi khi đá hoa tan.
      const y = 190 + 75 * xoi;
      tinh.ve(s.dang, s.mau, s.lon, 200, y, 44);
    },
  };
}

// ---------- Hốc pegmatit ----------
// 0: khối magma granit nóng bên dưới; 1: mạch pegmatit xâm nhập lên, cắt qua đá xung quanh;
// 2: hốc miarolit mở ra, thạch anh, fenspat mọc trên thành hốc, beryl mọc giữa hốc; 3: đá trên mạch phong hoá thành đất, tinh thể nằm lại trong sa khoáng tàn tích.
function canhPegmatit(svg: SVGSVGElement, tinh: TinhThe): Canh {
  el('rect', { x: 0, y: 0, width: W, height: H, fill: '#7d7a72' }, svg); // đá xung quanh (đá phiến)
  for (let i = 0; i < 7; i++) {
    const y = 60 + i * 36;
    el('path', { d: `M0 ${y} C 120 ${y - 14} 260 ${y + 16} 400 ${y - 6}`, fill: 'none', stroke: '#6a675f', 'stroke-width': 1.2 }, svg);
  }
  el('ellipse', { cx: 240, cy: 330, rx: 190, ry: 70, fill: '#b7a79c', stroke: '#9b8b80' }, svg); // khối granit
  const nong = el('ellipse', { cx: 240, cy: 320, rx: 230, ry: 110, fill: 'url(#nuoi-nong)' }, svg);
  // Mạch pegmatit: dải chéo từ khối granit lên mặt đất; tâm mạch đi từ (230, 300) lên (170, 40).
  const tamX = (y: number) => 230 - 60 * ((300 - y) / 260);
  const mach = el('polygon', { fill: '#e6d6cb', stroke: '#c9b5a6', 'stroke-width': 1 }, svg);
  const hat: { e: SVGRectElement; muc: number }[] = [];
  const MAU_HAT = ['#f6f1ea', '#e2b8a8', '#5d5a58'];
  for (let i = 0; i < 16; i++) {
    const y = 290 - ((i * 37) % 250);
    const x = tamX(y) + (((i * 29) % 50) - 25);
    hat.push({ e: el('rect', { x: so(x - 5), y: so(y - 4), width: 8 + (i % 3) * 3, height: 6 + (i % 2) * 3, fill: MAU_HAT[i % 3], opacity: 0 }, svg), muc: (300 - y) / 260 });
  }
  const hoc = el('ellipse', { cx: 201, cy: 175, rx: 0, ry: 0, fill: '#2b2622', stroke: '#c9b5a6', 'stroke-width': 1.5 }, svg);
  // Tinh thể thạch anh (trắng) và fenspat (hồng) trên thành hốc, mũi hướng vào tâm.
  const vien: SVGPolygonElement[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (Math.PI * 2 * i) / 9 + 0.3;
    const x = 201 + Math.cos(a) * 62;
    const y = 175 + Math.sin(a) * 40;
    const vx = -Math.cos(a);
    const vy = -Math.sin(a);
    const d = 14;
    const pts = i % 3 === 2
      ? `${so(x - 6)},${so(y - 5)} ${so(x + 6)},${so(y - 5)} ${so(x + 6 + vx * 8)},${so(y + 5 + vy * 8)} ${so(x - 6 + vx * 8)},${so(y + 5 + vy * 8)}`
      : `${so(x - vy * 4)},${so(y + vx * 4)} ${so(x + vx * d)},${so(y + vy * d)} ${so(x + vy * 4)},${so(y - vx * 4)}`;
    vien.push(el('polygon', { points: pts, fill: i % 3 === 2 ? '#e2b8a8' : '#f4f2ee', stroke: '#9a948c', 'stroke-width': 0.8, opacity: 0 }, svg));
  }
  const troi = el('rect', { x: 0, y: 0, width: W, height: 40, fill: '#9fc3d6' }, svg);
  const dat = el('rect', { x: 0, y: 40, width: W, height: 0, fill: '#8a5a3c', opacity: 0.95 }, svg);
  const soi = el('g', { opacity: 0 }, svg);
  for (let i = 0; i < 10; i++) el('ellipse', { cx: 30 + ((i * 47) % 340), cy: 0, rx: 6 + (i % 3) * 2, ry: 4 + (i % 2), fill: i % 2 ? '#d8d2c8' : '#b8aa98', 'data-dy': 8 + ((i * 11) % 22) }, soi);
  const soiCon = Array.from(soi.children) as SVGEllipseElement[];
  svg.appendChild(tinh.g);

  return {
    capNhat(s0) {
      const s = coSo(s0);
      const nhiet = s.gd === 0 ? 0.6 + 0.4 * s.trong : s.gd === 1 ? 1 - 0.5 * s.trong : s.gd === 2 ? 0.5 * (1 - s.trong) : 0;
      nong.setAttribute('opacity', String(so(nhiet)));
      // Mạch dài dần trong giai đoạn 1, giữ nguyên sau đó.
      const dai = s.gd === 0 ? 0 : s.gd === 1 ? s.trong : 1;
      const dinh = 300 - 260 * dai;
      const r = 36;
      mach.setAttribute('points', dai <= 0.001 ? '' : `${so(tamX(300) - r)},300 ${so(tamX(300) + r)},300 ${so(tamX(dinh) + r)},${so(dinh)} ${so(tamX(dinh) - r)},${so(dinh)}`);
      hat.forEach((h) => h.e.setAttribute('opacity', h.muc <= dai ? '1' : '0'));
      // Hốc mở ở giai đoạn 2, bị đất lấp dần khi phong hoá.
      const moHoc = s.gd === 2 ? Math.min(1, s.trong * 4) : s.gd >= 3 ? 1 - s.trong : 0;
      hoc.setAttribute('rx', String(so(70 * moHoc)));
      hoc.setAttribute('ry', String(so(48 * moHoc)));
      const lonVien = s.gd === 2 ? s.trong : s.gd >= 3 ? 1 - s.trong : 0;
      vien.forEach((v) => v.setAttribute('opacity', String(so(lonVien))));
      // Phong hoá: mặt đất hạ xuống, lớp đất đỏ nâu dày lên ngay trên mạch.
      const xoi = s.gd >= 3 ? s.trong : 0;
      const mat = 40 + 90 * xoi;
      troi.setAttribute('height', String(so(mat)));
      dat.setAttribute('y', String(so(mat)));
      dat.setAttribute('height', String(so(40 * xoi)));
      soi.setAttribute('opacity', String(so(xoi)));
      soiCon.forEach((e) => e.setAttribute('cy', String(so(mat + Number(e.getAttribute('data-dy'))))));
      // Tinh thể: đứng trên đáy hốc; khi phong hoá thì nằm lại trong lớp đất.
      const L = 40;
      const yHoc = 175 + 40 - L * s.lon;
      const y = yHoc + (mat + 22 - yHoc) * xoi;
      tinh.ve(s.dang, s.mau, s.lon, 201, y, L);
      if (xoi > 0 && s.lon > 0.002) {
        // Nằm nghiêng trong lớp đất, không đứng nhô lên trời.
        tinh.g.setAttribute('transform', `translate(201 ${so(y)}) rotate(${so(-80 * xoi)}) scale(${so(Math.max(0.001, L * s.lon))})`);
      }
    },
  };
}

// ---------- Ngọn lửa Verneuil ----------
function canhVerneuil(svg: SVGSVGElement, tinh: TinhThe): Canh {
  el('rect', { x: 0, y: 0, width: W, height: H, fill: '#1d2730' }, svg);
  el('rect', { x: 120, y: 18, width: 160, height: 40, rx: 6, fill: '#55626d', stroke: '#8796a2' }, svg); // phễu bột
  el('polygon', { points: '170,58 230,58 212,86 188,86', fill: '#6c7a86', stroke: '#8796a2' }, svg); // đèn khò
  el('rect', { x: 192, y: 86, width: 16, height: 14, fill: '#9aa7b2' }, svg);
  const lua = el('path', { fill: '#ffb347', opacity: 0.85 }, svg);
  const luaTrong = el('path', { fill: '#fff3c4', opacity: 0.9 }, svg);
  const hat: SVGCircleElement[] = [];
  for (let i = 0; i < 10; i++) hat.push(el('circle', { r: 1.8, fill: '#f4f1ea' }, svg));
  const giot = el('circle', { cx: 200, r: 0, fill: '#ffcf7a' }, svg);
  const be = el('rect', { x: 180, width: 40, height: 140, fill: '#4b5660', stroke: '#7d8a96' }, svg);
  const quang = el('ellipse', { cx: 200, rx: 46, ry: 26, fill: 'url(#nuoi-nong)' }, svg);
  svg.appendChild(tinh.g);
  let nhip = 0;

  return {
    capNhat(s0) {
      const s = coSo(s0);
      nhip += s.tinh ? 0 : 1;
      const tat = s.gd >= 3; // nguội: tắt lửa
      const lay = s.tinh ? 0 : Math.sin(nhip * 0.35) * 2;
      const dai = tat ? 0 : 34 + lay;
      lua.setAttribute('d', `M188 100 Q 200 ${so(100 + dai * 1.6)} 212 100 Z`);
      luaTrong.setAttribute('d', `M195 100 Q 200 ${so(100 + dai * 0.9)} 205 100 Z`);
      lua.setAttribute('opacity', String(tat ? 0 : 0.85));
      luaTrong.setAttribute('opacity', String(tat ? 0 : 0.9));
      // Bột rơi ở giai đoạn đầu (và cả lúc boule đang dài ra).
      const roi = !tat && s.gd <= 2;
      hat.forEach((h, i) => {
        const pha = ((nhip * 0.02 + i / hat.length) % 1 + 1) % 1;
        h.setAttribute('cx', String(196 + ((i * 37) % 9)));
        h.setAttribute('cy', String(so(62 + pha * 40)));
        h.setAttribute('opacity', String(roi && !s.tinh ? so(1 - pha) : 0));
      });
      // Bệ hạ dần khi boule dài ra; đỉnh boule luôn ngay dưới ngọn lửa.
      const dinhBoule = 160;
      const caoBoule = 90 * s.lon;
      const mieng = dinhBoule + caoBoule;
      be.setAttribute('y', String(so(mieng)));
      giot.setAttribute('cy', String(so(dinhBoule - 6)));
      giot.setAttribute('r', String(s.gd === 1 ? so(4 + 4 * s.trong) : s.gd === 2 ? 5 : 0));
      quang.setAttribute('cy', String(dinhBoule));
      quang.setAttribute('opacity', String(tat ? so(Math.max(0, 1 - s.trong * 1.5)) : 1));
      const sang = tat ? Math.max(0, 1 - s.trong * 2) : s.gd === 2 ? 1 : 0;
      tinh.ve(s.dang, s.mau, s.lon, 200, dinhBoule + caoBoule / 2, 45, sang);
      if (s.dang === 'boule' && s.lon > 0) {
        // Boule: giữ bề ngang, chỉ dài theo chiều cao.
        tinh.g.setAttribute('transform', `translate(200 ${so(dinhBoule + caoBoule / 2)}) scale(${so(48)} ${so(Math.max(0.001, caoBoule / 2))})`);
      }
    },
  };
}

// ---------- Nồi hấp thuỷ nhiệt ----------
// 0: nạp nguyên liệu, tấm mầm treo trong nồi kín; 1: nước nóng, áp suất lên, nguyên liệu tan; 2: tinh thể mọc trên tấm mầm;
// 3: hạ áp suất, mở nắp lấy tinh thể. Bài chỉ ghi "chênh lệch nhiệt độ giữa hai đầu nồi", nên cảnh không tô đầu nào nóng hơn.
function canhThuyNhiet(svg: SVGSVGElement, tinh: TinhThe): Canh {
  el('rect', { x: 0, y: 0, width: W, height: H, fill: '#1d2730' }, svg);
  el('rect', { x: 140, y: 40, width: 120, height: 248, rx: 14, fill: '#5d6b77', stroke: '#93a2ae', 'stroke-width': 2 }, svg); // thân nồi thép dày
  const nuoc = el('rect', { x: 156, y: 58, width: 88, height: 214, rx: 6, fill: '#2f6283' }, svg);
  const rong = el('rect', { x: 156, y: 58, width: 88, height: 214, rx: 6, fill: '#26313a', opacity: 0 }, svg);
  const nap = el('rect', { x: 132, y: 24, width: 136, height: 22, rx: 4, fill: '#7a8994', stroke: '#a7b4be' }, svg);
  // Đồng hồ áp suất trên nắp.
  el('line', { x1: 250, y1: 30, x2: 300, y2: 30, stroke: '#a7b4be', 'stroke-width': 3 }, svg);
  el('circle', { cx: 318, cy: 30, r: 18, fill: '#eef0f2', stroke: '#a7b4be', 'stroke-width': 2 }, svg);
  const kim = el('line', { x1: 318, y1: 30, x2: 318, y2: 16, stroke: '#c0392b', 'stroke-width': 2, 'stroke-linecap': 'round' }, svg);
  // Nguyên liệu ở đáy nồi: tan dần khi nước nóng lên.
  const lieu: SVGPolygonElement[] = [];
  for (let i = 0; i < 8; i++) {
    const x = 166 + i * 9.5;
    const h = 8 + ((i * 5) % 7);
    lieu.push(el('polygon', { points: `${so(x)},270 ${so(x + 5)},${so(270 - h)} ${so(x + 11)},270`, fill: '#e8ebe8', stroke: '#b5bcbf', 'stroke-width': 0.6 }, svg));
  }
  // Chất đã tan, đi trong nước (không chỉ chiều nóng lạnh).
  const hat: SVGCircleElement[] = [];
  for (let i = 0; i < 12; i++) hat.push(el('circle', { r: 1.6, fill: '#dfe9ee', opacity: 0 }, svg));
  // Tấm mầm treo bằng dây ở nửa trên nồi.
  const day = el('line', { x1: 200, y1: 58, x2: 200, y2: 96, stroke: '#c9d1d6', 'stroke-width': 1 }, svg);
  const mam = el('rect', { x: 197, y: 96, width: 6, height: 70, fill: '#f2f4f4', stroke: '#b5bcbf', 'stroke-width': 0.6 }, svg);
  svg.appendChild(tinh.g);
  let nhip = 0;

  return {
    capNhat(s0) {
      const s = coSo(s0);
      nhip += s.tinh ? 0 : 1;
      const apSuat = s.gd === 0 ? 0 : s.gd === 1 ? s.trong : s.gd === 2 ? 1 : 1 - s.trong;
      const goc = -120 + 240 * apSuat;
      const rad = (goc * Math.PI) / 180;
      kim.setAttribute('x2', String(so(318 + Math.sin(rad) * 14)));
      kim.setAttribute('y2', String(so(30 - Math.cos(rad) * 14)));
      // Giai đoạn cuối: rút nước, nhấc nắp, kéo tấm mầm lên.
      const mo = s.gd >= 3 ? s.trong : 0;
      nuoc.setAttribute('opacity', String(so(1 - mo)));
      rong.setAttribute('opacity', String(so(mo)));
      nap.setAttribute('y', String(so(24 - 20 * mo)));
      const tan = s.gd === 0 ? 0 : s.gd === 1 ? 0.5 * s.trong : s.gd === 2 ? 0.5 + 0.3 * s.trong : 0.8;
      lieu.forEach((l, i) => {
        const x = 166 + i * 9.5;
        const h = (8 + ((i * 5) % 7)) * (1 - tan);
        l.setAttribute('points', `${so(x)},270 ${so(x + 5)},${so(270 - h)} ${so(x + 11)},270`);
      });
      const di = !s.tinh && (s.gd === 1 || s.gd === 2);
      hat.forEach((h, i) => {
        const pha = ((nhip * 0.012 + i / hat.length) % 1 + 1) % 1;
        h.setAttribute('cx', String(so(170 + ((i * 23) % 60) + Math.sin(pha * 6.28 + i) * 4)));
        h.setAttribute('cy', String(so(262 - pha * 190)));
        h.setAttribute('opacity', String(di ? so(0.8 * Math.sin(pha * Math.PI)) : 0));
      });
      const keo = -40 * mo;
      day.setAttribute('y2', String(so(96 + keo)));
      day.setAttribute('y1', String(so(58 - 20 * mo)));
      mam.setAttribute('y', String(so(96 + keo)));
      tinh.ve(s.dang, s.mau, s.lon, 200, 131 + keo, 38);
    },
  };
}

// ---------- Nồi bạch kim (trợ dung) ----------
// 0: nguyên liệu và chất trợ dung (bột rắn) trong nồi; 1: lò nóng, trợ dung chảy, hoà tan nguyên liệu; 2: hạ nhiệt rất chậm, tinh thể mọc trong khối nóng chảy; 3: lò nguội.
function canhTroDung(svg: SVGSVGElement, tinh: TinhThe): Canh {
  el('rect', { x: 0, y: 0, width: W, height: H, fill: '#1d2730' }, svg);
  el('rect', { x: 90, y: 40, width: 220, height: 230, rx: 8, fill: '#3b3431', stroke: '#6d625c', 'stroke-width': 2 }, svg); // vỏ lò
  el('rect', { x: 108, y: 58, width: 184, height: 194, rx: 4, fill: '#241f1d' }, svg); // buồng lò
  const day: SVGPolylineElement[] = [];
  for (const x of [118, 282]) {
    const pts: string[] = [];
    for (let k = 0; k <= 12; k++) pts.push(`${x + (k % 2 ? 6 : -6)},${70 + k * 14}`);
    day.push(el('polyline', { points: pts.join(' '), fill: 'none', stroke: '#6b4a3a', 'stroke-width': 3, 'stroke-linejoin': 'round' }, svg));
  }
  const quang = el('ellipse', { cx: 200, cy: 190, rx: 110, ry: 80, fill: 'url(#nuoi-nong)', opacity: 0 }, svg);
  // Nồi bạch kim: hình thang, miệng rộng.
  el('polygon', { points: '146,130 254,130 240,238 160,238', fill: '#d9dde2', stroke: '#f4f6f8', 'stroke-width': 1.5 }, svg);
  el('polygon', { points: '152,134 248,134 236,232 164,232', fill: '#4a4440' }, svg);
  const tan = el('polygon', { fill: '#ffcf7a', opacity: 0 }, svg); // khối nóng chảy
  const bot: SVGCircleElement[] = [];
  for (let i = 0; i < 18; i++) bot.push(el('circle', { cx: 168 + ((i * 17) % 66), cy: 226 - ((i * 7) % 22), r: 3 + (i % 3), fill: i % 4 ? '#f1efe9' : '#d8cfc4' }, svg));
  // Nhiệt kế (không in số, bài không ghi nhiệt độ).
  el('rect', { x: 330, y: 60, width: 14, height: 180, rx: 7, fill: '#eef0f2', stroke: '#a7b4be' }, svg);
  const cot = el('rect', { x: 334, width: 6, rx: 3, fill: '#d9534f' }, svg);
  svg.appendChild(tinh.g);

  return {
    capNhat(s0) {
      const s = coSo(s0);
      const nhiet = s.gd === 0 ? 0.25 * s.trong : s.gd === 1 ? 0.25 + 0.75 * s.trong : s.gd === 2 ? 1 - 0.7 * s.trong : 0.3 * (1 - s.trong);
      const cao = 14 + 160 * nhiet;
      cot.setAttribute('y', String(so(236 - cao)));
      cot.setAttribute('height', String(so(cao)));
      quang.setAttribute('opacity', String(so(nhiet)));
      day.forEach((d) => d.setAttribute('stroke', nhiet > 0.3 ? phaMau('#ff7a2f', -0.4 * (1 - nhiet)) : '#6b4a3a'));
      // Bột chảy dần thành khối lỏng; mức lỏng giữ nguyên khi tinh thể mọc.
      const chay = s.gd === 0 ? 0 : s.gd === 1 ? s.trong : 1;
      bot.forEach((b, i) => b.setAttribute('opacity', String(so(kep(1 - chay * 1.4 + (i % 3) * 0.1)))));
      const muc = 226 - 56 * chay;
      const xTrai = 164 - (232 - muc) * (12 / 98);
      const xPhai = 236 + (232 - muc) * (12 / 98);
      tan.setAttribute('points', `${so(xTrai)},${so(muc)} ${so(xPhai)},${so(muc)} 236,232 164,232`);
      tan.setAttribute('opacity', String(so(chay * (0.35 + 0.6 * nhiet))));
      tan.setAttribute('fill', phaMau('#ffcf7a', -0.55 * (1 - nhiet)));
      const L = 30;
      tinh.ve(s.dang, s.mau, s.lon, 200, 228 - L * s.lon * 0.9, L);
    },
  };
}

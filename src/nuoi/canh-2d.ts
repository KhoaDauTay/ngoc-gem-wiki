// Cảnh 2D (SVG) của Bàn nuôi tinh thể: dựng khung một lần theo kiểu cảnh, mỗi khung hình chỉ đổi thuộc tính.
// Hình tinh thể là minh hoạ dạng quen, không phải hình đo thật. Không cấp phát phần tử trong lúc chạy.
import type { DangNuoi, VaiGiaiDoan } from './logic.ts';
import type { Canh, KieuCanh, TrangThaiCanh } from './canh.ts';
import { daTrenCanh, phaBazan, SAU_DA, viTriDa, type LoaiDa } from './bazan-mang.ts';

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
    case 'lang-tru-bon-phuong': {
      // Lăng trụ bốn phương hai đầu chóp (zircon), nhìn chéo một cạnh dọc: hai mặt bên, bốn mặt chóp.
      const ben: [number, number][] = [[0, -1], [0.36, -0.62], [0.36, 0.62], [0, 1], [-0.36, 0.62], [-0.36, -0.62]];
      const tren: [number, number][] = [[0, -1], [0.36, -0.62], [0, -0.5], [-0.36, -0.62]];
      return { ben: p(ben), tren: p(tren), net: p([[0, -0.5], [0, 0.5], [-0.36, 0.62]]) + ' ' + p([[0, 0.5], [0.36, 0.62]]) };
    }
    case 'manh-mon': {
      // Mảnh tròn cạnh, mép gợn (bị ăn mòn), không mặt tinh thể (peridot trong khối nhân): không nét cạnh.
      const ben: [number, number][] = [];
      const R = [0.62, 0.7, 0.58, 0.66, 0.74, 0.6, 0.68, 0.55, 0.7, 0.64, 0.57, 0.69];
      for (let k = 0; k < R.length; k++) { const a = (Math.PI * 2 * k) / R.length; ben.push([Math.cos(a) * R[k]!, Math.sin(a) * R[k]! * 0.82]); }
      const tren: [number, number][] = [];
      for (let k = 0; k < 8; k++) { const a = (Math.PI * 2 * k) / 8; tren.push([-0.16 + Math.cos(a) * 0.26, -0.2 + Math.sin(a) * 0.17]); }
      return { ben: p(ben), tren: p(tren), net: '' };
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
  /** `mon` 0–1: mặt rỗ vì dung nham ăn mòn (chấm tối trên mặt tinh thể). */
  ve(dang: DangNuoi | null, mau: string | null, lon: number, x: number, y: number, L: number, sang?: number, mon?: number): void;
};

/** Chấm rỗ trên mặt tinh thể (toạ độ đơn vị, nằm trong mọi dạng). */
const CHAM_RO: readonly [number, number, number][] = [[-0.14, -0.3, 0.07], [0.12, -0.08, 0.06], [-0.06, 0.22, 0.08], [0.18, 0.36, 0.05], [-0.2, 0.05, 0.05], [0.04, -0.52, 0.05]];

function taoTinhThe(): TinhThe {
  const g = el('g', {});
  const ben = el('polygon', { 'stroke-linejoin': 'round', 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke' }, g);
  const tren = el('polygon', { 'stroke-linejoin': 'round', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }, g);
  const net = el('polyline', { fill: 'none', 'stroke-width': 0.8, 'stroke-opacity': 0.55, 'vector-effect': 'non-scaling-stroke' }, g);
  const ro = el('g', { fill: '#000000', visibility: 'hidden' }, g);
  for (const [cx, cy, r] of CHAM_RO) el('circle', { cx, cy, r }, ro);
  let dangCu: DangNuoi | null = null;
  return {
    g,
    ve(dang, mau, lon, x, y, L, sang = 0, mon = 0) {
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
      ro.setAttribute('visibility', mon > 0.01 ? 'visible' : 'hidden');
      if (mon > 0.01) ro.setAttribute('fill-opacity', String(so(0.35 * kep(mon))));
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
    case 'hoc-bazan':
      return canhHocBazan(svg, tinh);
    case 'doi-phan-ung':
      return canhDoiPhanUng(svg, tinh);
    case 'verneuil':
      return canhVerneuil(svg, tinh);
    case 'thuy-nhiet':
      return canhThuyNhiet(svg, tinh);
    case 'tro-dung':
      return canhTroDung(svg, tinh);
    case 'bazan-mang':
      return canhBazanMang(svg);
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

// ---------- Hốc trong dung nham bazan ----------
// 0 (chuẩn bị): dung nham nguội thành bazan đen hạt mịn, túi khí bị giữ lại thành hốc (tròn, thuôn dài), sau cùng có
// lớp vỏ lục nhạt quanh hốc (celadonit, chỉ vẽ, không chữ); 2 (mọc): tinh thể lăng trụ có chóp mọc thành lớp trên vách
// hốc, mũi hướng vào tâm. Môi trường dùng cảnh này có thể không có giai đoạn 1 và 3: gd 1 giữ hốc như cuối gd 0,
// gd 3 giữ như cuối gd 2. Lớp tinh thể theo s.lon, s.mau (kết quả "không kết tinh" thì vách trống).
const VET = { 'vector-effect': 'non-scaling-stroke' } as const;
/** Lăng trụ có chóp nhìn nghiêng, chân ở (0,0), mũi ở (0,-1). */
const CHOP_DON_VI = '-0.24,0 0.24,0 0.24,-0.62 0,-1 -0.24,-0.62';
/** Lăng trụ lục giác đầu phẳng nhìn nghiêng, chân ở (0,0), đầu ở (0,-1); nét giữa là hai cạnh dọc. */
const LANG_TRU_DON_VI = '-0.3,0 0.3,0 0.3,-0.9 0.15,-1 -0.15,-1 -0.3,-0.9';

function canhHocBazan(svg: SVGSVGElement, tinh: TinhThe): Canh {
  el('rect', { x: 0, y: 0, width: W, height: H, fill: '#2a2c2e' }, svg);
  // Hạt mịn của bazan (cố định, có hạt giống).
  let hg = 23;
  const r = () => ((hg = (hg * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 160; i++) {
    el('circle', { cx: so(r() * W), cy: so(r() * H), r: so(0.6 + r() * 1.1), fill: i % 3 === 0 ? '#3c3f42' : i % 3 === 1 ? '#202224' : '#34373a' }, svg);
  }
  // Dung nham còn nóng: lớp đỏ cam và vết nứt sáng, tắt dần khi nguội.
  const nong = el('rect', { x: 0, y: 0, width: W, height: H, fill: '#9c3512', opacity: 0 }, svg);
  const nut = el('g', { fill: 'none', stroke: '#ff8a3d', 'stroke-width': 1.4, 'stroke-linejoin': 'round', opacity: 0 }, svg);
  for (const d of ['M20 60 L70 72 L96 58 L140 80', 'M260 40 L300 64 L350 52 L392 70', 'M30 240 L80 226 L120 250 L150 236', 'M280 250 L320 232 L360 256 L396 240', 'M170 280 L200 262 L236 284']) {
    el('path', { d, ...VET }, nut);
  }
  // Lỗ khí nhỏ quanh hốc chính.
  const LO = [[60, 110, 9, 6], [340, 96, 11, 7], [52, 196, 7, 5], [350, 200, 8, 6], [120, 262, 6, 4], [292, 30, 7, 4], [96, 28, 6, 4]] as const;
  const lo = LO.map(([cx, cy]) => el('ellipse', { cx, cy, rx: 0, ry: 0, fill: '#121314', stroke: '#4a4d50', 'stroke-width': 0.8, ...VET }, svg));
  // Hốc chính thuôn dài, vỏ celadonit lục nhạt quanh miệng.
  const CX = 200, CY = 150, RX = 112, RY = 64;
  const vo = el('ellipse', { cx: CX, cy: CY, rx: 0, ry: 0, fill: '#9cb89c', stroke: '#7d9a80', 'stroke-width': 1, opacity: 0, ...VET }, svg);
  const hoc = el('ellipse', { cx: CX, cy: CY, rx: 0, ry: 0, fill: '#141516', stroke: '#3a3d40', 'stroke-width': 1, ...VET }, svg);
  // Lớp tinh thể trên vách hốc (bỏ khoảng đáy, chỗ tinh thể chính đứng).
  const lop: { e: SVGPolygonElement; x: number; y: number; goc: number; dai: number }[] = [];
  const N = 22;
  for (let i = 0; i < N; i++) {
    const a = (Math.PI * 2 * i) / N + 0.07;
    if (Math.abs(a - Math.PI / 2) < 0.42) continue; // đáy hốc (trục y hướng xuống)
    const x = CX + Math.cos(a) * RX * 0.97;
    const y = CY + Math.sin(a) * RY * 0.97;
    // Hướng vào tâm (pháp tuyến elip), quay đa giác (mũi ở -y) về hướng đó.
    const dx = -Math.cos(a) / RX, dy = -Math.sin(a) / RY;
    const goc = (Math.atan2(dx, -dy) * 180) / Math.PI;
    const e = el('polygon', { points: CHOP_DON_VI, 'stroke-width': 0.8, 'stroke-linejoin': 'round', ...VET }, svg);
    lop.push({ e, x, y, goc, dai: 16 + (i % 3) * 6 });
  }
  const gLop = lop.map((l) => l.e);
  svg.appendChild(tinh.g);
  let mauCu = '';

  return {
    capNhat(s0) {
      const s = coSo(s0);
      const chuanBi = s.gd === 0;
      const nhiet = chuanBi ? 1 - s.trong : 0;
      nong.setAttribute('opacity', String(so(nhiet * 0.55)));
      nut.setAttribute('opacity', String(so(nhiet)));
      // Túi khí nở ra khi dung nham còn chảy, giữ nguyên khi đã đông.
      const mo = chuanBi ? Math.min(1, s.trong * 1.6) : 1;
      LO.forEach(([, , rx, ry], i) => {
        lo[i]!.setAttribute('rx', String(so(rx * mo)));
        lo[i]!.setAttribute('ry', String(so(ry * mo)));
      });
      hoc.setAttribute('rx', String(so(RX * mo)));
      hoc.setAttribute('ry', String(so(RY * mo)));
      const vien = chuanBi ? kep((s.trong - 0.55) / 0.45) : 1;
      vo.setAttribute('rx', String(so((RX + 7) * mo)));
      vo.setAttribute('ry', String(so((RY + 6) * mo)));
      vo.setAttribute('opacity', String(so(vien)));
      // Lớp tinh thể vách hốc: cùng màu, cùng độ lớn với tinh thể chính.
      const thay = !!s.dang && s.dang !== 'khong' && !!s.mau && s.lon > 0.004;
      if (thay && s.mau !== mauCu) {
        mauCu = s.mau!;
        gLop.forEach((e, i) => {
          e.setAttribute('fill', phaMau(mauCu, i % 2 ? -0.12 : 0.12));
          e.setAttribute('stroke', phaMau(mauCu, -0.5));
        });
      }
      lop.forEach((l) => {
        l.e.setAttribute('visibility', thay ? 'visible' : 'hidden');
        if (thay) l.e.setAttribute('transform', `translate(${so(l.x)} ${so(l.y)}) rotate(${so(l.goc)}) scale(${so(Math.max(0.001, l.dai * (0.15 + 0.85 * s.lon)))})`);
      });
      const L = 30;
      tinh.ve(s.dang, s.mau, s.lon, CX, CY + RY - 3 - L * s.lon, L);
    },
  };
}

// ---------- Mạch cắt đá siêu mafic (đới phản ứng) ----------
// 0 (chuẩn bị): hai loại đá riêng: đá chủ siêu mafic sẫm lục xám (talc–chlorit, phân phiến) và khối pegmatit sáng bên
// dưới; 1 (biến đổi): mạch pegmatit xâm nhập lên cắt qua đá chủ, dung dịch nóng (cam nhẹ dọc mạch); 2 (mọc): đới phản
// ứng phlogopit sẫm nâu đen rộng dần hai bên mạch, tinh thể lăng trụ lục giác mọc trong đới. gd 3 giữ như cuối gd 2.
function canhDoiPhanUng(svg: SVGSVGElement, tinh: TinhThe): Canh {
  el('rect', { x: 0, y: 0, width: W, height: H, fill: '#4b5952' }, svg);
  for (let i = 0; i < 9; i++) {
    const y = 18 + i * 30;
    el('path', { d: `M0 ${y} C 110 ${y - 12} 250 ${y + 14} 400 ${y - 4}`, fill: 'none', stroke: i % 2 ? '#5f6f66' : '#3c4842', 'stroke-width': 1.3, ...VET }, svg);
  }
  let hg = 31;
  const r = () => ((hg = (hg * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 70; i++) el('rect', { x: so(r() * W), y: so(r() * H), width: so(2 + r() * 4), height: 1.4, fill: '#a3b3a8', opacity: 0.55 }, svg);
  // Mạch: tâm đi từ (255, 300) lên (160, 0), nghiêng GOC độ.
  const tamX = (y: number) => 255 - 95 * ((300 - y) / 300);
  const GOC = (-Math.atan2(95, 300) * 180) / Math.PI;
  const R_MACH = 15, R_DOI = 30;
  const dai = (dinh: number, hw: number) =>
    `${so(tamX(300) - hw)},300 ${so(tamX(300) + hw)},300 ${so(tamX(dinh) + hw)},${so(dinh)} ${so(tamX(dinh) - hw)},${so(dinh)}`;
  const doi = el('polygon', { fill: '#3a2a21', stroke: '#24180f', 'stroke-width': 1, ...VET }, svg);
  // Vảy phlogopit trong đới (nét ngắn nâu ánh đồng), hiện theo độ rộng đới.
  const vay = el('g', { stroke: '#7a5a3a', 'stroke-width': 1, opacity: 0 }, svg);
  for (let i = 0; i < 18; i++) {
    const y = 12 + i * 16;
    const ben = i % 2 ? 1 : -1;
    const x = tamX(y) + ben * (R_MACH + 6 + (i % 3) * 7);
    el('line', { x1: so(x - 3), y1: so(y), x2: so(x + 3), y2: so(y - 2), ...VET }, vay);
  }
  const quang = el('polygon', { fill: '#ff8a3d', opacity: 0 }, svg);
  const mach = el('polygon', { fill: '#ebe5d9', stroke: '#c9bfae', 'stroke-width': 1, ...VET }, svg);
  const machNong = el('polygon', { fill: '#ffb070', opacity: 0 }, svg);
  const hat: { e: SVGRectElement; y: number }[] = [];
  const MAU_HAT = ['#f7f4ee', '#b8b4ac', '#4a4744'];
  for (let i = 0; i < 14; i++) {
    const y = 290 - ((i * 41) % 280);
    const x = tamX(y) + (((i * 13) % 18) - 9);
    hat.push({ e: el('rect', { x: so(x - 3), y: so(y - 3), width: 5 + (i % 2) * 2, height: 4 + (i % 3), fill: MAU_HAT[i % 3], opacity: 0 }, svg), y });
  }
  // Tinh thể nhỏ trong đới, hai bên mạch, dựng dọc theo mạch.
  const nho: { g: SVGGElement; da: SVGPolygonElement; net: SVGPolylineElement; x: number; y: number; goc: number; dai: number }[] = [];
  const Y_NHO = [52, 92, 128, 214, 250, 74, 112, 196, 236];
  Y_NHO.forEach((y, i) => {
    const ben = i < 5 ? 1 : -1;
    const x = tamX(y) + ben * (R_MACH + R_DOI * 0.5);
    const g = el('g', {}, svg);
    const da = el('polygon', { points: LANG_TRU_DON_VI, 'stroke-width': 0.8, 'stroke-linejoin': 'round', ...VET }, g);
    const net = el('polyline', { points: '-0.1,-0.02 -0.1,-0.97', fill: 'none', 'stroke-width': 0.7, 'stroke-opacity': 0.6, ...VET }, g);
    nho.push({ g, da, net, x, y, goc: GOC + ((i * 37) % 30) - 15, dai: 14 + (i % 3) * 5 });
  });
  // Khối pegmatit sáng bên dưới (đá thứ hai), phủ lên chân mạch.
  el('ellipse', { cx: 268, cy: 338, rx: 180, ry: 72, fill: '#d9d3c7', stroke: '#b7ad9e', 'stroke-width': 1, ...VET }, svg);
  for (let i = 0; i < 26; i++) {
    el('rect', { x: so(120 + r() * 290), y: so(278 + r() * 22), width: so(3 + r() * 5), height: so(2 + r() * 3), fill: MAU_HAT[i % 3] }, svg);
  }
  svg.appendChild(tinh.g);
  let mauCu = '';
  const Y_CHINH = 168;

  return {
    capNhat(s0) {
      const s = coSo(s0);
      const len = s.gd === 0 ? 0 : s.gd === 1 ? Math.min(1, s.trong * 1.25) : 1;
      const rong = s.gd === 0 ? 0 : s.gd === 1 ? 0.35 * s.trong : s.gd === 2 ? 0.35 + 0.65 * s.trong : 1;
      const nhiet = s.gd === 1 ? 0.7 * Math.min(1, s.trong * 2) : s.gd === 2 ? 0.7 * (1 - s.trong) : 0;
      const dinh = 300 - 300 * len;
      const co = len > 0.001;
      mach.setAttribute('points', co ? dai(dinh, R_MACH) : '');
      machNong.setAttribute('points', co ? dai(dinh, R_MACH) : '');
      machNong.setAttribute('opacity', String(so(nhiet * 0.5)));
      quang.setAttribute('points', co ? dai(dinh, R_MACH + 10) : '');
      quang.setAttribute('opacity', String(so(nhiet * 0.45)));
      doi.setAttribute('points', co && rong > 0.005 ? dai(dinh, R_MACH + R_DOI * rong) : '');
      vay.setAttribute('opacity', String(so(kep((rong - 0.4) / 0.6))));
      hat.forEach((h) => h.e.setAttribute('opacity', h.y >= dinh ? '1' : '0'));
      const thay = !!s.dang && s.dang !== 'khong' && !!s.mau && s.lon > 0.004;
      if (thay && s.mau !== mauCu) {
        mauCu = s.mau!;
        nho.forEach((n, i) => {
          n.da.setAttribute('fill', phaMau(mauCu, i % 2 ? -0.1 : 0.1));
          n.da.setAttribute('stroke', phaMau(mauCu, -0.5));
          n.net.setAttribute('stroke', phaMau(mauCu, 0.5));
        });
      }
      nho.forEach((n) => {
        n.g.setAttribute('visibility', thay ? 'visible' : 'hidden');
        if (thay) n.g.setAttribute('transform', `translate(${so(n.x)} ${so(n.y)}) rotate(${so(n.goc)}) scale(${so(Math.max(0.001, n.dai * (0.15 + 0.85 * s.lon)))})`);
      });
      // Tinh thể chính: trong đới bên trái mạch, dựng dọc theo mạch.
      const L = 26;
      const x = tamX(Y_CHINH) - (R_MACH + R_DOI * 0.5);
      tinh.ve(s.dang, s.mau, s.lon, x, Y_CHINH, L);
      if (thay) tinh.g.setAttribute('transform', `translate(${so(x)} ${so(Y_CHINH)}) rotate(${so(GOC)}) scale(${so(Math.max(0.001, L * s.lon))})`);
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

// ---------- Dung nham bazan chở đá từ sâu lên (bazan-mang) ----------
// Mặt cắt đứng, từ dưới lên: lớp phủ (khối nhân lherzolit, túi bazan kiềm chờ sẵn ở đáy), Moho, vỏ dưới (khối magma
// felsic kiềm, nhãn "theo một mô hình đề xuất"), vỏ trên, mặt đất có đồi và suối; một ống núi lửa hẹp từ đáy lên mặt.
// Tinh thể mọc TẠI CHỖ ở sâu (giai đoạn mọc); không bao giờ mọc trong dung nham. Diễn biến dùng chung với 3D:
// bazan-mang.ts (phaBazan, viTriDa, daTrenCanh). gd 1 (môi trường không có) giữ như cuối gd 0.
const MAT_DAT: readonly [number, number][] = [[0, 54], [60, 48], [110, 40], [160, 42], [205, 50], [250, 52], [272, 56], [290, 66], [308, 56], [340, 52], [400, 50]];
function yMat(x: number): number {
  for (let i = 1; i < MAT_DAT.length; i++) {
    const [x1, y1] = MAT_DAT[i]!;
    const [x0, y0] = MAT_DAT[i - 1]!;
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / Math.max(1e-6, x1 - x0);
  }
  return MAT_DAT[MAT_DAT.length - 1]![1];
}
/** Độ sâu 0 (mặt đất ở giữa cảnh) – 1 (đáy) sang toạ độ y. */
const yTheoSau = (d: number) => 50 + 250 * d;

function canhBazanMang(svg: SVGSVGElement): Canh {
  const ONG = 205;
  const matPath = (lech = 0) => MAT_DAT.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y + lech}`).join(' ');
  el('rect', { x: 0, y: 0, width: W, height: H, fill: '#a9c9da' }, svg); // trời
  el('path', { d: `${matPath()} L400 300 L0 300 Z`, fill: '#8b8072' }, svg); // vỏ trên
  el('rect', { x: 0, y: 132, width: W, height: 58, fill: '#6d6358' }, svg); // vỏ dưới
  const moho = 'M0 190 Q 50 185 100 190 T 200 190 T 300 190 T 400 190';
  el('path', { d: `${moho} L400 300 L0 300 Z`, fill: '#4a4630' }, svg); // lớp phủ
  el('path', { d: moho, fill: 'none', stroke: '#cdbf95', 'stroke-width': 1.4, 'stroke-dasharray': '6 3', ...VET }, svg);
  // Lớp đất mặt (nâu), lớp đất đỏ bazan dày dần khi bazan mục.
  el('path', { d: `${matPath()} ${MAT_DAT.slice().reverse().map(([x, y]) => `L${x} ${y + 5}`).join(' ')} Z`, fill: '#7a6a4f' }, svg);
  el('path', { d: 'M281 61 Q 290 71 299 61 Z', fill: '#4f8fb8' }, svg); // suối
  // Túi bazan kiềm ở đáy (sinh ra trong quyển mềm), chờ sẵn.
  const tui = el('ellipse', { cx: ONG, cy: 302, rx: 72, ry: 26, fill: '#c4522a' }, svg);
  const tuiQuang = el('ellipse', { cx: ONG, cy: 296, rx: 96, ry: 40, fill: 'url(#nuoi-nong)', opacity: 0.6 }, svg);
  // Khối nhân lherzolit (xanh ô liu lốm đốm); khối thứ ba chứa peridot, đi theo peridot.
  const nhan = (cx: number, cy: number, rx: number, ry: number) => {
    const g = el('g', { transform: `translate(${cx} ${cy})` }, svg);
    el('ellipse', { cx: 0, cy: 0, rx, ry, fill: '#6f8a3a', stroke: '#3f4f22', 'stroke-width': 1, ...VET }, g);
    for (let i = 0; i < 6; i++) el('circle', { cx: so(Math.cos(i * 2.1) * rx * 0.55), cy: so(Math.sin(i * 1.7) * ry * 0.5), r: 1.4, fill: i % 2 ? '#2f3a1a' : '#a3b56a' }, g);
    return g;
  };
  nhan(78, 250, 16, 11);
  nhan(118, 274, 12, 9);
  const nhanPeridot = nhan(165, 255, 17, 12);
  // Khối magma felsic kiềm ở vỏ dưới (theo một mô hình đề xuất).
  const felsic = el('ellipse', { cx: 150, cy: 176, rx: 44, ry: 12, fill: '#efd98a', stroke: '#b9a35a', 'stroke-width': 1, ...VET }, svg);
  // Vùng zircon: nét đứt, "nơi kết tinh chưa rõ".
  const vungZr = el('ellipse', { cx: 262, cy: 196, rx: 30, ry: 14, fill: 'none', stroke: '#e6d6b4', 'stroke-width': 1.2, 'stroke-dasharray': '4 3', ...VET }, svg);
  // Ống núi lửa: tối khi chưa có dung nham; dung nham dâng theo ống.
  el('polygon', { points: `${ONG - 6},300 ${ONG + 6},300 ${ONG + 7},${yMat(ONG + 7)} ${ONG - 7},${yMat(ONG - 7)}`, fill: '#2a2320' }, svg);
  const dungNham = el('polygon', { fill: '#e0602a' }, svg);
  // Bazan tholeiit: khe nứt bên phải, dòng xám tràn trên mặt (không chở gì).
  const khe = el('line', { x1: 380, y1: 150, x2: 378, y2: yMat(378), stroke: '#8d8f91', 'stroke-width': 2, opacity: 0, ...VET }, svg);
  const tholeiit = el('polygon', { fill: '#8d8f91', opacity: 0 }, svg);
  // Bazan kiềm tràn quanh miệng ống: đỏ cam, nguội thành đen, mục thành đất đỏ.
  const tran = el('polygon', { fill: '#e0602a', opacity: 0 }, svg);
  // Sỏi sa khoáng: sườn đồi (sapphire, peridot) và lòng suối (zircon).
  const soi = el('g', { opacity: 0 }, svg);
  for (let i = 0; i < 12; i++) {
    const x = i < 8 ? 112 + i * 8 : 282 + (i - 8) * 5;
    el('ellipse', { cx: x, cy: so(yMat(x) + 3 + (i % 2)), rx: 2.6 + (i % 3), ry: 1.8, fill: i % 2 ? '#c9bca4' : '#a49783' }, soi);
  }
  const DICH: Record<LoaiDa, [number, number]> = { sapphire: [126, yMat(126) + 2], peridot: [156, yMat(156) + 2], zircon: [290, yMat(290) - 1] };
  const NOI: Record<LoaiDa, [number, number]> = { sapphire: [150, 176], zircon: [262, 196], peridot: [165, 255] };
  const LECH_ONG: Record<LoaiDa, number> = { sapphire: -2, zircon: 3, peridot: 0 };
  const da: Record<LoaiDa, TinhThe> = { sapphire: taoTinhThe(), zircon: taoTinhThe(), peridot: taoTinhThe() };
  for (const l of ['peridot', 'zircon', 'sapphire'] as const) svg.appendChild(da[l].g);
  // Nhãn tầng (chữ duy nhất trên cảnh).
  const nhan2 = (x: number, y: number, chu: string, neo = 'start') => {
    const t = el('text', { x, y, 'font-size': 8.5, fill: '#f2f4f1', stroke: '#1d2730', 'stroke-width': 2.4, 'paint-order': 'stroke', 'text-anchor': neo, 'font-family': 'inherit' }, svg);
    t.textContent = chu;
    return t;
  };
  nhan2(6, 100, 'Vỏ Trái Đất');
  nhan2(394, 184, 'Moho', 'end');
  nhan2(150, 150, 'Magma felsic kiềm', 'middle');
  nhan2(150, 159, '(theo một mô hình đề xuất)', 'middle');
  const nhanZr = nhan2(262, 222, 'Zircon: nơi kết tinh chưa rõ', 'middle');
  nhan2(6, 293, 'Lớp phủ, sâu khoảng 60 km');
  const nhanSa = nhan2(214, 26, 'Sa khoáng', 'middle');
  const MAU_NONG = '#e0602a', MAU_DEN = '#2b2b2c', MAU_DO = '#9a4a2c';
  const tronMau = (a: string, b: string, k: number) => {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const c = [16, 8, 0].map((d) => Math.round(((pa >> d) & 255) * (1 - k) + ((pb >> d) & 255) * k).toString(16).padStart(2, '0'));
    return `#${c.join('')}`;
  };
  const tam = (x0: number, x1: number, day: number) => {
    const ds: string[] = [];
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 8) ds.push(`${so(x)},${so(yMat(x) - day)}`);
    for (let x = x1; x >= x0 - 0.01; x -= (x1 - x0) / 8) ds.push(`${so(x)},${so(yMat(x) + 1)}`);
    return ds.join(' ');
  };

  return {
    capNhat(s0) {
      const s = coSo(s0);
      const gd = s.gd === 1 ? 0 : s.gd;
      const p = s.gd === 1 ? phaBazan(0, { ...s, trong: 1 }) : phaBazan(s.gd, s);
      felsic.setAttribute('opacity', String(so(0.25 + 0.75 * p.hien * (gd >= 3 ? 0.6 : 1))));
      felsic.setAttribute('fill', gd >= 3 ? '#c9b77a' : '#efd98a');
      tuiQuang.setAttribute('opacity', String(so(0.35 + 0.4 * p.hien - 0.3 * p.dau)));
      tui.setAttribute('opacity', String(so(1 - 0.4 * p.dau)));
      // Dung nham trong ống: từ đáy tới đầu dòng; nguội thì đen.
      const yDau = yTheoSau(1 - p.dau);
      const coNham = p.dau > 0.001;
      dungNham.setAttribute('points', coNham ? `${ONG - 5},300 ${ONG + 5},300 ${ONG + 5},${so(Math.max(yMat(ONG), yDau))} ${ONG - 5},${so(Math.max(yMat(ONG), yDau))}` : '');
      dungNham.setAttribute('fill', tronMau(MAU_NONG, MAU_DEN, 1 - p.nong));
      khe.setAttribute('opacity', String(so(p.tholeiit)));
      tholeiit.setAttribute('points', p.tholeiit > 0.001 ? tam(380 - 40 * p.tholeiit, Math.min(400, 380 + 20 * p.tholeiit), 4) : '');
      tholeiit.setAttribute('opacity', String(so(p.tholeiit)));
      tholeiit.setAttribute('fill', tronMau('#8d8f91', MAU_DO, p.muc));
      tran.setAttribute('points', p.tran > 0.001 ? tam(ONG - 10 - 55 * p.tran, ONG + 10 + 45 * p.tran, 5) : '');
      tran.setAttribute('opacity', String(so(p.tran)));
      tran.setAttribute('fill', p.muc > 0 ? tronMau(MAU_DEN, MAU_DO, p.muc) : tronMau(MAU_NONG, MAU_DEN, 1 - p.nong));
      soi.setAttribute('opacity', String(so(p.sa)));
      nhanSa.setAttribute('opacity', String(so(kep((p.sa - 0.6) / 0.4))));
      // Đá: mọc tại chỗ, theo dòng bazan kiềm lên, rồi xuống sa khoáng.
      const ds = daTrenCanh(s0);
      const coZr = ds.some((d) => d.loai === 'zircon');
      vungZr.setAttribute('opacity', coZr ? '1' : '0.35');
      nhanZr.setAttribute('opacity', coZr ? '1' : '0');
      let coPeridot = false;
      for (const l of ['sapphire', 'zircon', 'peridot'] as const) {
        const d = ds.find((x) => x.loai === l);
        if (!d) { da[l].ve(null, null, 0, 0, 0, 1); continue; }
        const v = viTriDa(l, p);
        const [nx, ny] = NOI[l];
        const [dx, dy] = DICH[l];
        const xOng = nx + (ONG + LECH_ONG[l] - nx) * v.vao;
        const yOng = v.sau < SAU_DA[l] ? Math.max(yTheoSau(v.sau), yMat(ONG) + 4) : ny;
        const x = xOng + (dx - xOng) * v.sa;
        const y = yOng + (dy - yOng) * v.sa;
        da[l].ve(d.dang, d.mau, s.lon, x, y, d.chinh ? 14 : 10, 0, v.mon);
        if (l === 'peridot') {
          coPeridot = true;
          nhanPeridot.setAttribute('transform', `translate(${so(x)} ${so(y)}) scale(${so(1 - 0.5 * v.vao)})`);
          nhanPeridot.setAttribute('opacity', String(so(1 - v.sa)));
        }
      }
      if (!coPeridot) {
        nhanPeridot.setAttribute('transform', 'translate(165 255)');
        nhanPeridot.setAttribute('opacity', '1');
      }
    },
  };
}

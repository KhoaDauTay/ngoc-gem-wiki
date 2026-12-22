// Cảnh 2D (SVG) của Bàn nuôi tinh thể: dựng khung một lần theo kiểu cảnh, mỗi khung hình chỉ đổi thuộc tính.
// Hình tinh thể là minh hoạ dạng quen, không phải hình đo thật. Không cấp phát phần tử trong lúc chạy.
import type { DangNuoi } from './logic.ts';

export type KieuCanh = 'da-hoa' | 'verneuil';
export type TrangThaiCanh = {
  /** 0–1 trên thanh thời gian. */
  t: number;
  /** Chỉ số giai đoạn và phần đã qua trong giai đoạn đó. */
  gd: number;
  trong: number;
  /** Độ lớn tinh thể 0–1. */
  lon: number;
  dang: DangNuoi | null;
  mau: string | null;
  /** Tắt hiệu ứng nhấp nháy, hạt rơi (giảm chuyển động). */
  tinh: boolean;
};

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

export type Canh = { capNhat(s: TrangThaiCanh): void };

export function taoCanh(svg: SVGSVGElement, kieu: KieuCanh): Canh {
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const defs = el('defs', {}, svg);
  const gNong = el('radialGradient', { id: 'nuoi-nong', cx: '50%', cy: '55%', r: '60%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#ff9a3c', 'stop-opacity': 0.75 }, gNong);
  el('stop', { offset: '100%', 'stop-color': '#ff6a1f', 'stop-opacity': 0 }, gNong);

  // Tinh thể dùng chung cho cả hai cảnh.
  const gTinh = el('g', {});
  const ben = el('polygon', { 'stroke-linejoin': 'round', 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke' }, gTinh);
  const tren = el('polygon', { 'stroke-linejoin': 'round', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }, gTinh);
  const net = el('polyline', { fill: 'none', 'stroke-width': 0.8, 'stroke-opacity': 0.55, 'vector-effect': 'non-scaling-stroke' }, gTinh);
  let dangCu: DangNuoi | null = null;
  function veTinh(dang: DangNuoi | null, mau: string | null, lon: number, x: number, y: number, L: number, sang = 0) {
    const thay = !!dang && dang !== 'khong' && !!mau && lon > 0.002;
    gTinh.setAttribute('visibility', thay ? 'visible' : 'hidden');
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
    gTinh.setAttribute('transform', `translate(${so(x)} ${so(y)}) scale(${so(Math.max(0.001, L * lon))})`);
    gTinh.setAttribute('opacity', String(so(0.55 + 0.45 * lon)));
  }

  if (kieu === 'da-hoa') {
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
    svg.appendChild(gTinh);

    return {
      capNhat(s) {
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
        veTinh(s.dang, s.mau, s.lon, 200, y, 44);
      },
    };
  }

  // ---------- Verneuil ----------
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
  svg.appendChild(gTinh);
  let nhip = 0;

  return {
    capNhat(s) {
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
      veTinh(s.dang, s.mau, s.lon, 200, dinhBoule + caoBoule / 2, 45, sang);
      if (s.dang === 'boule' && s.lon > 0) {
        // Boule: giữ bề ngang, chỉ dài theo chiều cao.
        gTinh.setAttribute('transform', `translate(200 ${so(dinhBoule + caoBoule / 2)}) scale(${so(48)} ${so(Math.max(0.001, caoBoule / 2))})`);
      }
    },
  };
}

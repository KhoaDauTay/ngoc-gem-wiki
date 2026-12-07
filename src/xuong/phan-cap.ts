// Bàn phân cấp /phong-kiem-dinh/xuong/phan-cap/ (docs/lab/ke-hoach.md mục 2.2, phan-cap.md mục 6).
// Các trạm thao tác, không chấm điểm, không chọn cấp. Ba trạm dùng lại dụng cụ Xưởng (so-mau, can-carat);
// hai trạm riêng ở file này: Độ sạch (soi kính lúp, chấm sơ đồ) và Ngọc trai (lăn dưới đèn, ghép chuỗi).
// Bậc trên màn chỉ lấy từ bài phan-cap-kim-cuong, phan-cap-ngoc-trai. Mẫu, màu, vị trí bao thể là minh hoạ.
// Phần danh mục (TRAM) không đụng DOM: frontmatter Astro import được.
import type { MaXuong, PhienDungCu, VungXuong } from './hop-dong.ts';
import { baoThay } from './khung.ts';

export type MaTram = 'mau-kc' | 'mau-da' | 'do-sach' | 'khoi-luong' | 'ngoc-trai';

export type ThongTinTram = {
  ma: MaTram;
  ten: string;
  /** Một câu: người dùng làm gì ở trạm. */
  lam: string;
  bai: { ten: string; href: string }[];
  /** Dụng cụ Xưởng dùng lại; không có = trạm riêng của bàn này. Nhiều mã = nút đổi dụng cụ trong trạm. */
  dungCu?: MaXuong[];
  /** Đá cố định (không hiện ô chọn đá). */
  daCoDinh?: string;
  /** Màu viền vùng nhìn khi trạm không theo đá. */
  mau?: string;
};

const bai = (slug: string, ten: string) => ({ ten, href: `/chu-de/${slug}/` });
const B_KC = bai('phan-cap-kim-cuong', 'Phân cấp kim cương');

export const TRAM: ThongTinTram[] = [
  { ma: 'mau-kc', ten: 'Màu kim cương', lam: 'Đặt viên úp trên khay trắng, kéo dọc hàng đá mẫu D–Z.',
    bai: [B_KC], dungCu: ['so-mau'], daCoDinh: 'kim-cuong' },
  { ma: 'mau-da', ten: 'Màu đá màu', lam: 'Chọn sắc, kéo tông và độ bão hoà.',
    bai: [bai('danh-gia-chat-luong-da-mau', 'Đánh giá chất lượng đá màu')], dungCu: ['so-mau'] },
  { ma: 'do-sach', ten: 'Độ sạch', lam: 'Soi kính lúp, chấm bao thể lên sơ đồ mặt trên rồi lật sơ đồ mẫu ra so.',
    bai: [B_KC, bai('doc-bao-cao-kim-cuong', 'Đọc báo cáo kim cương')], mau: '#cfd8dc' },
  { ma: 'khoi-luong', ten: 'Khối lượng', lam: 'Cân carat; đổi loài đá cùng cỡ.',
    bai: [bai('carat-kich-thuoc-va-can-nang', 'Carat, kích thước và cân nặng')], dungCu: ['can-carat'] },
  { ma: 'ngoc-trai', ten: 'Ngọc trai', lam: 'Lăn viên dưới đèn, rồi xâu một chuỗi từ khay hạt.',
    bai: [bai('phan-cap-ngoc-trai', 'Phân cấp ngọc trai')], mau: '#e6dccf' },
];
export const THEO_TRAM = new Map(TRAM.map((t) => [t.ma, t])) as ReadonlyMap<MaTram, ThongTinTram>;
export const laMaTram = (s: string | null): s is MaTram => !!s && THEO_TRAM.has(s as MaTram);

// ---------- Phiếu luyện tập (lưu localStorage, theo trạm; trạm theo đá giữ một dòng cho mỗi đá/dụng cụ) ----------
export const KHOA_PHIEU = 'ngoc-phieu-phan-cap';
/** Số dòng tối đa giữ cho một trạm (mới nhất trước). */
export const PHIEU_TOI_DA = 4;
export type DongPhieu = {
  /** Gộp dòng: cùng khoá thì dòng mới thay dòng cũ (vd. "can-carat|ruby"; trạm không theo đá: ""). */
  khoa: string;
  chu: string;
  /** Thời điểm ghi (ms). */
  luc: number;
};
export type PhieuPhanCap = Partial<Record<MaTram, DongPhieu[]>>;

/** Đọc phiếu đã lưu; chuỗi hỏng hay sai kiểu thì bỏ. Nhận cả dạng cũ { trạm: "chữ" } (bản lưu trong phiên). */
export function docPhieu(raw: string | null | undefined): PhieuPhanCap {
  let v: unknown;
  try { v = JSON.parse(raw || '{}'); } catch { return {}; }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const ra: PhieuPhanCap = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
    if (!laMaTram(k)) continue;
    const ds = typeof x === 'string' ? [{ khoa: '', chu: x, luc: 0 }] : Array.isArray(x) ? x : [];
    const tot = ds.filter((d): d is DongPhieu =>
      !!d && typeof d === 'object' && typeof d.chu === 'string' && !!d.chu.trim() && typeof d.khoa === 'string'
      && typeof d.luc === 'number').slice(0, PHIEU_TOI_DA);
    if (tot.length) ra[k] = tot.map((d) => ({ khoa: d.khoa, chu: d.chu.slice(0, 300), luc: d.luc }));
  }
  return ra;
}

/** Ghi một dòng vào trạm: dòng cùng khoá bị thay, dòng mới lên đầu, giữ tối đa PHIEU_TOI_DA. Không đổi phiếu cũ. */
export function ghiPhieu(p: PhieuPhanCap, tram: MaTram, dong: DongPhieu): PhieuPhanCap {
  const cu = (p[tram] ?? []).filter((d) => d.khoa !== dong.khoa);
  return { ...p, [tram]: [dong, ...cu].slice(0, PHIEU_TOI_DA) };
}

/** Vùng của trạm riêng: ba vùng như dụng cụ Xưởng, thêm `them` (dải rộng dưới vùng nhìn) cho sơ đồ, chuỗi ngọc. */
export type VungTram = VungXuong & { them: HTMLElement };

// ---------- DOM ----------
const SVG = 'http://www.w3.org/2000/svg';
type Con = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, at: Record<string, string> = {}, ...con: Con[]) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at)) e.setAttribute(k, v);
  for (const c of con) if (c) e.append(c);
  return e;
}
function s(tag: string, at: Record<string, string | number> = {}, ...con: Con[]) {
  const e = document.createElementNS(SVG, tag) as SVGElement;
  for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v));
  for (const c of con) if (c) e.append(c);
  return e;
}
function nut(chu: string, bam: () => void, sig: AddEventListenerOptions, lop = 'xg-nut xg-nut-nho') {
  const b = h('button', { type: 'button', class: lop }, chu);
  b.addEventListener('click', bam, sig);
  return b;
}
function truot(id: string, nhan: string, min: number, max: number, buoc: number, gt: number) {
  const inp = h('input', { type: 'range', id, min: String(min), max: String(max), step: String(buoc), value: String(gt) });
  const out = h('output', { for: id });
  const lb = h('label', { for: id }, nhan, out);
  return { goc: h('div', { class: 'pc-truot' }, lb, inp), inp, out };
}
/** Toạ độ con trỏ trong hệ viewBox của svg. */
function diemSvg(svg: SVGSVGElement, e: PointerEvent) {
  const m = svg.getScreenCTM();
  if (!m) return null;
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
}
/** Số giả ngẫu nhiên cố định (vị trí vết, màu hạt minh hoạ): mỗi lần mở trang như nhau. */
function hat(seed: number) {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; };
}
const kep = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Chuyển động ngắn bằng Web Animations (transform/opacity, ease-out). Người dùng chọn giảm chuyển động: chỉ giữ
 * khung opacity (150 ms), khung nào không có opacity thì bỏ hẳn. Không chạy trong Node (thiếu Element.animate).
 */
export function hoat(el: Element | null | undefined, kf: Keyframe[], ms = 260, tre = 0) {
  if (!el || typeof (el as HTMLElement).animate !== 'function') return;
  const giam = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (giam && kf.every((k) => k.opacity == null)) return;
  const khung = giam ? kf.map((k) => ({ opacity: k.opacity ?? 1, ...(k.offset != null ? { offset: k.offset } : {}) })) : kf;
  (el as HTMLElement).animate(khung, { duration: giam ? 150 : ms, delay: giam ? 0 : tre, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'backwards' });
}

// ---------- Mặt trên giác tròn (vẽ chung cho viên soi và sơ đồ) ----------
function matTren(cx: number, cy: number, r: number, net: string, nen: string | null) {
  const g = s('g');
  const p = (rr: number, a: number) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)] as const;
  const A = (i: number) => (Math.PI / 4) * i + Math.PI / 8;
  const B = (i: number) => (Math.PI / 4) * i;
  if (nen) g.append(s('circle', { cx, cy, r, fill: nen }));
  const ban = Array.from({ length: 8 }, (_, i) => p(r * 0.55, A(i)));
  if (nen) {
    // Vài mặt giác tối xen kẽ: ánh lấp lánh (minh hoạ).
    for (let i = 0; i < 8; i += 2) {
      const [x1, y1] = p(r * 0.8, B(i)), [x2, y2] = p(r, A(i)), [x3, y3] = p(r * 0.55, A(i));
      g.append(s('polygon', { points: `${x1},${y1} ${x2},${y2} ${x3},${y3}`, fill: 'rgba(40,60,70,0.13)' }));
    }
  }
  g.append(s('polygon', { points: ban.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), fill: nen ? 'rgba(255,255,255,0.28)' : 'none', stroke: net, 'stroke-width': 1 }));
  for (let i = 0; i < 8; i++) {
    const [tx, ty] = ban[i], [tx2, ty2] = ban[(i + 1) % 8];
    const [sx, sy] = p(r * 0.8, B(i + 1));
    const [gx, gy] = p(r, A(i)), [hx, hy] = p(r, B(i + 1));
    const [gx2, gy2] = p(r, A(i + 1));
    g.append(s('path', {
      d: `M${tx} ${ty}L${sx} ${sy}L${tx2} ${ty2}M${tx} ${ty}L${gx} ${gy}M${sx} ${sy}L${hx} ${hy}M${sx} ${sy}L${gx} ${gy}M${sx} ${sy}L${gx2} ${gy2}`,
      fill: 'none', stroke: net, 'stroke-width': 0.7,
    }));
  }
  g.append(s('circle', { cx, cy, r, fill: 'none', stroke: net, 'stroke-width': 1.4 }));
  return g;
}

// =====================================================================
// Trạm Độ sạch
// =====================================================================
type LoaiDD = 'cham' | 'tinh-the' | 'kim' | 'dam-may' | 'long-chim' | 'vet-xuoc';
/** Tên theo bảng "Các loại đặc điểm có tên" của bài phan-cap-kim-cuong; vết xước là vết bề mặt bài nêu. */
const TEN_DD: Record<LoaiDD, string> = {
  cham: 'chấm', 'tinh-the': 'tinh thể', kim: 'kim', 'dam-may': 'đám mây', 'long-chim': 'lông chim', 'vet-xuoc': 'vết xước',
};
const BE_MAT = (l: LoaiDD) => l === 'vet-xuoc';
/** u, v: toạ độ trong mặt đá (bán kính 1); co: cỡ theo bán kính; sau: 0 mặt đá, 1 giữa, 2 sâu. */
type DacDiem = { loai: LoaiDD; u: number; v: number; co: number; goc?: number; sau: 0 | 1 | 2 };
type MauSach = { ma: string; cap: string; dd: DacDiem[] };
/** Năm mẫu minh hoạ, mỗi mẫu ghi cấp tham khảo theo định nghĩa 11 cấp của bài. */
const MAU_SACH: MauSach[] = [
  { ma: '1', cap: 'IF', dd: [{ loai: 'vet-xuoc', u: 0.3, v: -0.32, co: 0.16, goc: 28, sau: 0 }] },
  { ma: '2', cap: 'VVS2', dd: [{ loai: 'cham', u: -0.62, v: 0.36, co: 0.012, sau: 2 }] },
  { ma: '3', cap: 'VS1', dd: [
    { loai: 'tinh-the', u: 0.5, v: 0.45, co: 0.028, goc: 15, sau: 1 },
    { loai: 'cham', u: 0.6, v: 0.36, co: 0.012, sau: 1 },
  ] },
  { ma: '4', cap: 'SI1', dd: [
    { loai: 'tinh-the', u: -0.14, v: 0.12, co: 0.05, goc: 40, sau: 1 },
    { loai: 'kim', u: 0.32, v: -0.36, co: 0.13, goc: -22, sau: 2 },
    { loai: 'long-chim', u: -0.68, v: -0.44, co: 0.1, goc: 210, sau: 1 },
  ] },
  { ma: '5', cap: 'I1', dd: [
    { loai: 'long-chim', u: 0.06, v: -0.06, co: 0.24, goc: 20, sau: 1 },
    { loai: 'dam-may', u: -0.42, v: 0.42, co: 0.12, sau: 2 },
    { loai: 'tinh-the', u: 0.46, v: 0.32, co: 0.06, goc: 70, sau: 2 },
  ] },
];
const DO = '#c2352b', LUC = '#1f7a44';

/** Hình một đặc điểm trên viên đá (px). `ro` 0..1 = độ hiện. */
function veDacDiem(f: DacDiem, cx: number, cy: number, R: number, ro: number, loc: string | null) {
  const x = cx + f.u * R, y = cy + f.v * R, c = Math.max(1.4, f.co * R);
  const g = s('g', { opacity: ro.toFixed(2), ...(loc ? { filter: `url(#${loc})` } : {}) });
  const goc = f.goc ?? 0;
  switch (f.loai) {
    case 'cham': g.append(s('circle', { cx: x, cy: y, r: c, fill: '#3b4a52' })); break;
    case 'tinh-the': {
      const d = Array.from({ length: 6 }, (_, i) => {
        const a = (goc * Math.PI) / 180 + (Math.PI / 3) * i, rr = i % 2 ? c * 0.7 : c;
        return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`;
      }).join(' ');
      g.append(s('polygon', { points: d, fill: 'rgba(30,45,52,0.55)', stroke: '#24343c', 'stroke-width': 0.8 }));
      break;
    }
    case 'kim': case 'vet-xuoc': {
      const a = (goc * Math.PI) / 180, dx = Math.cos(a) * c, dy = Math.sin(a) * c;
      g.append(s('line', { x1: x - dx, y1: y - dy, x2: x + dx, y2: y + dy,
        stroke: f.loai === 'kim' ? '#3b4a52' : '#ffffff', 'stroke-width': f.loai === 'kim' ? 1.1 : 1.3, 'stroke-linecap': 'round' }));
      break;
    }
    case 'dam-may': {
      const r = hat(Math.round(f.u * 1000 + f.v * 7919));
      for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * c;
        g.append(s('circle', { cx: x + Math.cos(a) * d, cy: y + Math.sin(a) * d, r: 0.9, fill: '#ffffff', opacity: 0.85 }));
      }
      break;
    }
    case 'long-chim': {
      const a = (goc * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a);
      let d = `M${x - ux * c} ${y - uy * c}`;
      for (let i = 1; i <= 6; i++) {
        const t = -1 + (i / 6) * 2, l = (i % 2 ? 0.22 : -0.22) * c;
        d += ` L${x + ux * c * t - uy * l} ${y + uy * c * t + ux * l}`;
      }
      g.append(s('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': 2.2, 'stroke-linejoin': 'round', opacity: 0.9 }));
      g.append(s('path', { d, fill: 'none', stroke: '#8fa1a9', 'stroke-width': 0.8 }));
      break;
    }
  }
  return g;
}

/** Ký hiệu trên sơ đồ: đỏ bên trong, lục bề mặt (bài Đọc báo cáo kim cương). */
function kyHieu(l: LoaiDD, x: number, y: number) {
  const m = BE_MAT(l) ? LUC : DO;
  const g = s('g', { stroke: m, fill: 'none', 'stroke-width': 1.6, 'stroke-linecap': 'round' });
  switch (l) {
    case 'cham': g.append(s('circle', { cx: x, cy: y, r: 2.2, fill: m, stroke: 'none' })); break;
    case 'tinh-the': g.append(s('polygon', { points: `${x},${y - 5} ${x + 4.5},${y} ${x},${y + 5} ${x - 4.5},${y}` })); break;
    case 'kim': g.append(s('line', { x1: x - 6, y1: y + 2, x2: x + 6, y2: y - 2 })); break;
    case 'dam-may': g.append(s('circle', { cx: x, cy: y, r: 6, 'stroke-dasharray': '1.5 2' })); break;
    case 'long-chim': g.append(s('path', { d: `M${x - 7} ${y}l2.5 -3l2.5 3l2.5 -3l2.5 3l2.5 -3` })); break;
    case 'vet-xuoc': g.append(s('line', { x1: x - 7, y1: y - 3, x2: x + 7, y2: y + 3 })); break;
  }
  return g;
}

export function ganDoSach(vung: VungTram, ghi: (tom: string) => void): PhienDungCu {
  const ac = new AbortController();
  const sig = { signal: ac.signal };
  const CX = 200, CY = 200, R = 150, Z = 3, RL = 72;
  let mau = MAU_SACH[3];
  let lup = true;
  let lx = CX + 30, ly = CY - 20;
  let net = 1;
  const soDo = new Map<string, { l: LoaiDD; u: number; v: number }[]>();
  const daLat = new Set<string>();
  let loaiChon: LoaiDD = 'tinh-the';

  // ----- A. Viên đá dưới kính -----
  const svg = s('svg', { viewBox: '0 0 400 400', class: 'pc-svg', tabindex: '0', role: 'group',
    'aria-label': 'Viên kim cương nhìn mặt trên. Kéo kính lúp, hoặc dùng phím mũi tên.' }) as SVGSVGElement;
  const defs = s('defs', {},
    s('filter', { id: 'pc-mo1', x: '-50%', y: '-50%', width: '200%', height: '200%' }, s('feGaussianBlur', { stdDeviation: 0.7 })),
    s('filter', { id: 'pc-mo2', x: '-50%', y: '-50%', width: '200%', height: '200%' }, s('feGaussianBlur', { stdDeviation: 1.6 })),
    s('clipPath', { id: 'pc-kinh' }, s('circle', { cx: lx, cy: ly, r: RL })),
  );
  const nenDa = s('g'), trongKinh = s('g'), vanhKinh = s('g'), nhanMau = s('g');
  const kinh = s('g', { 'clip-path': 'url(#pc-kinh)' }, trongKinh);
  svg.append(defs, nenDa, kinh, vanhKinh, nhanMau);
  const chuDuoi = h('p', { class: 'pc-chu-anh' });
  vung.nhin.replaceChildren(h('div', { class: 'pc-anh' }, svg, chuDuoi));

  const hienMat = (f: DacDiem) => kep((f.co - 0.08) * 4, 0, 0.7);
  function veDa() {
    nenDa.replaceChildren(matTren(CX, CY, R, '#aab7bc', '#e8edef'));
    for (const f of mau.dd) { const o = hienMat(f); if (o > 0) nenDa.append(veDacDiem(f, CX, CY, R, o, null)); }
    nhanMau.replaceChildren(
      s('rect', { x: 12, y: 12, width: daLat.has(mau.ma) ? 196 : 92, height: 50, rx: 4, fill: '#fff', stroke: '#13212a', 'stroke-width': 1 }),
      // Cấp chỉ hiện khi đã lật sơ đồ mẫu: soi và chấm trước, so sau.
      s('text', { x: 22, y: 33, 'font-size': 16, fill: '#13212a' }, daLat.has(mau.ma) ? `Mẫu ${mau.ma}: ${mau.cap}` : `Mẫu ${mau.ma}`),
      s('text', { x: 22, y: 52, 'font-size': 13, fill: '#52646b' }, daLat.has(mau.ma) ? 'cấp tham khảo, minh hoạ' : 'minh hoạ'),
    );
  }
  function veKinh() {
    kinh.style.display = lup ? '' : 'none';
    vanhKinh.replaceChildren();
    if (!lup) return;
    (defs.querySelector('clipPath circle') as SVGCircleElement).setAttribute('cx', String(lx));
    (defs.querySelector('clipPath circle') as SVGCircleElement).setAttribute('cy', String(ly));
    const g = s('g', { transform: `translate(${lx} ${ly}) scale(${Z}) translate(${-lx} ${-ly})` });
    g.append(s('rect', { x: 0, y: 0, width: 400, height: 400, fill: '#2b3a46' }), matTren(CX, CY, R, '#aab7bc', '#eef2f3'));
    for (const f of mau.dd) {
      const lech = Math.abs(f.sau - net);
      g.append(veDacDiem(f, CX, CY, R, 1, lech === 0 ? null : lech === 1 ? 'pc-mo1' : 'pc-mo2'));
    }
    trongKinh.replaceChildren(g);
    vanhKinh.append(
      s('circle', { cx: lx, cy: ly, r: RL, fill: 'none', stroke: '#13212a', 'stroke-width': 7 }),
      s('circle', { cx: lx, cy: ly, r: RL + 3.5, fill: 'none', stroke: '#6b7b82', 'stroke-width': 1.5 }),
    );
  }
  const TEN_NET = ['mặt trên', 'giữa', 'sâu'];
  let thayCu = '';
  function bao() {
    let chu: string;
    if (!lup) chu = `Mẫu ${mau.ma}, mắt thường: ${mau.dd.some((f) => hienMat(f) > 0) ? 'thấy vài đặc điểm lớn' : 'không thấy gì'}.`;
    else {
      const trong = mau.dd.filter((f) => Math.hypot(CX + f.u * R - lx, CY + f.v * R - ly) < RL / Z + f.co * R);
      if (!trong.length) chu = 'Trong kính chưa thấy gì ở chỗ này.';
      else {
        // Không gọi tên loại đặc điểm: người chơi tự nhận ra rồi chọn ký hiệu.
        const ro = trong.filter((f) => f.sau === net).length, mo = trong.length - ro;
        chu = `Trong kính: ${trong.length} đặc điểm` + (ro ? `, ${ro} rõ nét` : '') + (mo ? `, ${mo} mờ, chỉnh lấy nét` : '') + '.';
      }
    }
    if (chu !== thayCu) { thayCu = chu; baoThay(vung.nhin, chu); }
  }
  function dat(x: number, y: number) {
    const d = Math.hypot(x - CX, y - CY);
    const k = d > R ? R / d : 1;
    lx = CX + (x - CX) * k; ly = CY + (y - CY) * k;
    veKinh(); bao();
  }
  let keo = false;
  svg.addEventListener('pointerdown', (e) => {
    if (!lup) return;
    const p = diemSvg(svg, e); if (!p) return;
    keo = true; svg.setPointerCapture(e.pointerId); dat(p.x, p.y);
  }, sig);
  svg.addEventListener('pointermove', (e) => { if (!keo) return; const p = diemSvg(svg, e); if (p) dat(p.x, p.y); }, sig);
  const tha = () => { keo = false; };
  svg.addEventListener('pointerup', tha, sig);
  svg.addEventListener('pointercancel', tha, sig);
  svg.addEventListener('keydown', (e) => {
    const d: Record<string, [number, number]> = { ArrowUp: [0, -8], ArrowDown: [0, 8], ArrowLeft: [-8, 0], ArrowRight: [8, 0] };
    const k = d[e.key]; if (!k || !lup) return;
    e.preventDefault(); dat(lx + k[0], ly + k[1]);
  }, sig);

  // ----- B. Núm -----
  const id = `pc${Math.random().toString(36).slice(2, 7)}`;
  const nutMau = MAU_SACH.map((m) => {
    const b = nut(`Mẫu ${m.ma}`, () => {
      if (mau === m) return;
      mau = m; capNhat();
      // Viên khác lên bàn: viên và hai sơ đồ mờ dần hiện lại.
      for (const el of [svg, soDoMinh, soDoMau]) hoat(el, [{ opacity: 0.2 }, { opacity: 1 }], 240);
    }, sig);
    return b;
  });
  const nutLup = nut('Cầm kính lúp 10×', () => {
    lup = !lup; capNhat();
    if (lup) for (const el of [kinh, vanhKinh]) hoat(el, [{ opacity: 0 }, { opacity: 1 }], 200);
  }, sig);
  const tNet = truot(`${id}-net`, 'Lấy nét', 0, 2, 1, net);
  tNet.inp.addEventListener('input', () => { net = Number(tNet.inp.value) as 0 | 1 | 2; capNhat(); }, sig);
  vung.num.replaceChildren(h('div', { class: 'pc-num' },
    h('fieldset', {}, h('legend', {}, 'Viên mẫu'), h('div', { class: 'pc-hang' }, ...nutMau)),
    h('div', { class: 'pc-hang' }, nutLup),
    tNet.goc,
    h('p', { class: 'pc-ghi' }, 'Kính trên màn phóng 3 lần cho dễ nhìn; viên đá và bao thể là minh hoạ.'),
  ));

  // ----- Dải dưới: sơ đồ của bạn, sơ đồ mẫu -----
  const CR = 88, C0 = 100;
  const soDoMinh = s('svg', { viewBox: '0 0 200 200', class: 'pc-so-do', tabindex: '0', role: 'group',
    'aria-label': 'Sơ đồ mặt trên của bạn. Bấm để chấm ký hiệu; hoặc dùng phím mũi tên dời dấu ngắm rồi Enter.' }) as SVGSVGElement;
  const soDoMau = s('svg', { viewBox: '0 0 200 200', class: 'pc-so-do', role: 'img' }) as SVGSVGElement;
  let cu = 0, cv = 0, ngam = false;
  let chamLuc = -1e9; // lúc chấm gần nhất: focus của sơ đồ vẽ lại ngay sau pointerdown, vẫn phải giữ chuyển động
  const dsMinh = () => { let d = soDo.get(mau.ma); if (!d) soDo.set(mau.ma, d = []); return d; };
  function veSoDoMinh() {
    const g = s('g');
    g.append(s('rect', { x: 0, y: 0, width: 200, height: 200, fill: '#fff' }), matTren(C0, C0, CR, '#9aa6ab', null));
    let moi: SVGElement | null = null, mx = 0, my = 0;
    for (const m of dsMinh()) { mx = C0 + m.u * CR; my = C0 + m.v * CR; moi = kyHieu(m.l, mx, my); g.append(moi); }
    if (ngam) {
      const x = C0 + cu * CR, y = C0 + cv * CR;
      g.append(s('path', { d: `M${x - 9} ${y}h6M${x + 3} ${y}h6M${x} ${y - 9}v6M${x} ${y + 3}v6`, stroke: '#0e6b5b', 'stroke-width': 1.5 }));
    }
    soDoMinh.replaceChildren(g);
    // Ký hiệu vừa chấm: hạ từ to xuống đúng chỗ.
    if (moi && performance.now() - chamLuc < 120) {
      moi.style.transformOrigin = `${mx}px ${my}px`;
      hoat(moi, [{ transform: 'scale(2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 220);
    }
  }
  function veSoDoMau() {
    const lat = daLat.has(mau.ma);
    const g = s('g');
    g.append(s('rect', { x: 0, y: 0, width: 200, height: 200, fill: lat ? '#fff' : '#e3e8e6' }));
    if (lat) {
      g.append(matTren(C0, C0, CR, '#9aa6ab', null));
      for (const f of mau.dd) g.append(kyHieu(f.loai, C0 + f.u * CR, C0 + f.v * CR));
      soDoMau.setAttribute('aria-label', `Sơ đồ mẫu ${mau.ma}: ${mau.dd.map((f) => TEN_DD[f.loai]).join(', ')}`);
    } else {
      g.append(s('text', { x: 100, y: 94, 'text-anchor': 'middle', 'font-size': 18, fill: '#52646b' }, 'Đang úp'),
        s('text', { x: 100, y: 118, 'text-anchor': 'middle', 'font-size': 15, fill: '#52646b' }, 'chấm xong thì lật ra so'));
      soDoMau.setAttribute('aria-label', 'Sơ đồ mẫu đang úp');
    }
    soDoMau.replaceChildren(g);
  }
  function cham(u: number, v: number) {
    if (Math.hypot(u, v) > 1) return;
    dsMinh().push({ l: loaiChon, u, v });
    chamLuc = performance.now();
    capNhat();
  }
  soDoMinh.addEventListener('pointerdown', (e) => {
    const p = diemSvg(soDoMinh, e); if (!p) return;
    cham((p.x - C0) / CR, (p.y - C0) / CR);
  }, sig);
  soDoMinh.addEventListener('focus', () => { ngam = true; veSoDoMinh(); }, sig);
  soDoMinh.addEventListener('blur', () => { ngam = false; veSoDoMinh(); }, sig);
  soDoMinh.addEventListener('keydown', (e) => {
    const d: Record<string, [number, number]> = { ArrowUp: [0, -0.05], ArrowDown: [0, 0.05], ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0] };
    if (d[e.key]) {
      e.preventDefault();
      const nu = cu + d[e.key][0], nv = cv + d[e.key][1];
      if (Math.hypot(nu, nv) <= 1) { cu = nu; cv = nv; }
      veSoDoMinh();
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cham(cu, cv); }
  }, sig);

  const nutLoai = (Object.keys(TEN_DD) as LoaiDD[]).map((l) => {
    const sw = s('svg', { viewBox: '0 0 20 20', width: 20, height: 20, 'aria-hidden': 'true' }, kyHieu(l, 10, 10));
    const b = h('button', { type: 'button', class: 'xg-nut xg-nut-nho' }, sw, TEN_DD[l]);
    b.addEventListener('click', () => { loaiChon = l; capNhat(); }, sig);
    return b;
  });
  const nutBo = nut('Bỏ ký hiệu cuối', () => { dsMinh().pop(); capNhat(); }, sig);
  const nutXoa = nut('Xoá sơ đồ', () => { dsMinh().length = 0; capNhat(); }, sig);
  const nutLat = nut('Lật sơ đồ mẫu', () => {
    if (daLat.has(mau.ma)) daLat.delete(mau.ma);
    else {
      daLat.add(mau.ma);
      ghi(`mẫu ${mau.ma} (${mau.cap}), bạn chấm ${dsMinh().length}, sơ đồ mẫu có ${mau.dd.length} đặc điểm`);
    }
    capNhat();
    // Lật tờ sơ đồ mẫu: co ngang rồi mở ra.
    hoat(soDoMau, [{ transform: 'scaleX(0.08)', opacity: 0.4 }, { transform: 'scaleX(1)', opacity: 1 }], 300);
  }, sig);
  const chuMau = h('p', { class: 'pc-ghi', 'aria-live': 'polite' });
  vung.them.replaceChildren(h('section', { class: 'pc-them', 'aria-label': 'Sơ đồ bao thể' },
    h('h3', {}, 'Sơ đồ mặt trên'),
    h('fieldset', {}, h('legend', {}, 'Ký hiệu: đỏ bên trong, lục bề mặt'), h('div', { class: 'pc-hang' }, ...nutLoai)),
    h('div', { class: 'pc-hai-so-do' },
      h('figure', {}, soDoMinh, h('figcaption', {}, 'Sơ đồ của bạn')),
      h('figure', {}, soDoMau, h('figcaption', {}, 'Sơ đồ mẫu'))),
    h('div', { class: 'pc-hang' }, nutBo, nutXoa, nutLat),
    chuMau,
  ));

  // ----- C. Vì sao -----
  vung.viSao.replaceChildren(h('div', { class: 'pc-visao' },
    h('p', {}, 'Độ sạch có 11 cấp, chốt khi soi kính lúp 10×:'),
    h('ul', {},
      h('li', {}, 'FL: không thấy bao thể, không thấy vết bề mặt'),
      h('li', {}, 'IF: không thấy bao thể, chỉ có vết bề mặt'),
      h('li', {}, 'VVS1, VVS2: người chấm có nghề cũng khó thấy'),
      h('li', {}, 'VS1, VS2: phải cố mới thấy, xếp là nhỏ'),
      h('li', {}, 'SI1, SI2: thấy được'),
      h('li', {}, 'I1, I2, I3: rõ, có thể làm giảm độ trong, độ sáng và độ bền')),
    h('p', {}, 'Người chấm xét kích thước, bản chất, số lượng, vị trí và độ nổi của từng đặc điểm. Trên sơ đồ của báo cáo, ký hiệu đỏ là bên trong, lục hoặc đen là bề mặt.'),
  ));

  function capNhat() {
    nutMau.forEach((b, i) => b.setAttribute('aria-pressed', String(MAU_SACH[i] === mau)));
    // Nhãn nói việc nút sẽ làm (không dùng aria-pressed: nhãn đã đổi theo trạng thái).
    nutLup.textContent = lup ? 'Bỏ kính lúp' : 'Cầm kính lúp 10×';
    nutLoai.forEach((b, i) => b.setAttribute('aria-pressed', String((Object.keys(TEN_DD) as LoaiDD[])[i] === loaiChon)));
    tNet.out.textContent = TEN_NET[net];
    tNet.inp.setAttribute('aria-valuetext', TEN_NET[net]);
    tNet.inp.disabled = !lup;
    nutLat.setAttribute('aria-pressed', String(daLat.has(mau.ma)));
    nutBo.disabled = nutXoa.disabled = dsMinh().length === 0;
    chuDuoi.textContent = lup ? 'Kéo kính lúp trên viên đá. Bao thể nằm ở độ sâu khác nhau: chỉnh lấy nét.' : 'Mắt thường, không kính.';
    const n = dsMinh().length;
    chuMau.textContent = daLat.has(mau.ma)
      ? `Bạn chấm ${n} ký hiệu. Sơ đồ mẫu ${mau.ma} (${mau.cap}) có: ${mau.dd.map((f) => TEN_DD[f.loai]).join(', ')}.`
      : `Bạn đã chấm ${n} ký hiệu cho mẫu ${mau.ma}.`;
    veDa(); veKinh(); veSoDoMinh(); veSoDoMau(); bao();
  }
  capNhat();

  return {
    huy() { ac.abort(); vung.nhin.replaceChildren(); vung.num.replaceChildren(); vung.viSao.replaceChildren(); vung.them.replaceChildren(); },
  };
}

// =====================================================================
// Trạm Ngọc trai
// =====================================================================
/** Năm bậc độ ánh và bốn bậc bề mặt theo bài phan-cap-ngoc-trai. */
const DO_ANH = [
  { ten: 'Excellent', thay: 'hình đèn sáng và sắc nét', mo: 0, sang: 0.95 },
  { ten: 'Very Good', thay: 'hình đèn sáng, gần sắc nét', mo: 0.9, sang: 0.9 },
  { ten: 'Good', thay: 'hình đèn sáng nhưng không nét, mép hơi nhoè', mo: 2.2, sang: 0.8 },
  { ten: 'Fair', thay: 'hình đèn yếu, nhoè', mo: 4.5, sang: 0.5 },
  { ten: 'Poor', thay: 'hình đèn mờ, tán ra', mo: 9, sang: 0.32 },
];
const BE_MAT_NT = ['Clean', 'Lightly Spotted', 'Moderately Spotted', 'Heavily Spotted'];
const TEN_BE_MAT: Record<string, string> = { Clean: 'sạch', 'Lightly Spotted': 'ít vết', 'Moderately Spotted': 'vết vừa', 'Heavily Spotted': 'nhiều vết' };
type MauNT = { ma: string; anh: number; mat: number; than: string; sac: string; soVet: number };
const MAU_NT: MauNT[] = [
  { ma: 'A', anh: 0, mat: 0, than: '#f5f0ea', sac: '#efcfd8', soVet: 0 },
  { ma: 'B', anh: 1, mat: 1, than: '#f4efe6', sac: '#ecd2d6', soVet: 2 },
  { ma: 'C', anh: 2, mat: 1, than: '#f2ece2', sac: '#e6d6c8', soVet: 3 },
  { ma: 'D', anh: 3, mat: 2, than: '#efe8dc', sac: '#ddd3c4', soVet: 7 },
  { ma: 'E', anh: 4, mat: 3, than: '#ebe5da', sac: '#d8d2c8', soVet: 14 },
];
type Vet = { kinh: number; vi: number; co: number; kieu: 'dom' | 'phang' };
function vetCua(m: MauNT): Vet[] {
  const r = hat(97 + m.ma.charCodeAt(0) * 31);
  return Array.from({ length: m.soVet }, () => ({
    kinh: r() * 360, vi: (r() - 0.5) * 140, co: 3 + r() * (m.mat >= 2 ? 6 : 3.5), kieu: r() < 0.7 ? 'dom' : 'phang',
  }));
}
/** Khay hạt cho chuỗi: phần lớn trắng ánh hồng, vài hạt ngả kem, một hạt ngả bạc. Màu minh hoạ. */
type HatNT = { than: string; sac: string; r: number };
const KHAY: HatNT[] = (() => {
  const r = hat(4242);
  const goc: [string, string][] = [
    ['#f5efe9', '#efd0d8'], ['#f4eee8', '#edd1d9'], ['#f5f0ea', '#f0d3da'], ['#f3ede7', '#ecd0d7'],
    ['#f2e9d6', '#e9dbb6'], ['#f4efe8', '#eed2d9'], ['#ece9e5', '#d8dce6'], ['#f5efe8', '#efd1d8'],
    ['#f1e7cf', '#e6d6aa'], ['#f4eee9', '#eecfd7'], ['#f6f1eb', '#f1d4db'], ['#f3ede6', '#ebd1d6'],
  ];
  return goc.map(([than, sac]) => ({ than, sac, r: 15 + r() * 2.4 }));
})();

function gradNgoc(id: string, than: string, sac: string, phan: boolean) {
  return s('radialGradient', { id, cx: '38%', cy: '34%', r: '72%' },
    s('stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': phan ? 0.55 : 0.95 }),
    s('stop', { offset: '35%', 'stop-color': than }),
    s('stop', { offset: '82%', 'stop-color': sac }),
    s('stop', { offset: '100%', 'stop-color': '#8e8a86' }));
}

export function ganNgocTrai(vung: VungTram, ghi: (tom: string) => void): PhienDungCu {
  const ac = new AbortController();
  const sig = { signal: ac.signal };
  const CX = 200, CY = 205, R = 128;
  let mau = MAU_NT[2];
  let xoay = 0, den = -0.3;
  let daXoay = false;
  const chuoi: number[] = [];
  let nenToi = false;
  let tomMau = '', tomChuoi = '';
  let hen = 0;
  const gui = () => {
    clearTimeout(hen);
    hen = window.setTimeout(() => { const t = [tomMau, tomChuoi].filter(Boolean).join('; '); if (t) ghi(t); }, 900);
  };

  // ----- A. Viên ngọc dưới đèn -----
  const svg = s('svg', { viewBox: '0 0 400 400', class: 'pc-svg', tabindex: '0', role: 'group',
    'aria-label': 'Viên ngọc trai dưới đèn. Kéo ngang để lăn viên, hoặc dùng phím mũi tên trái phải.' }) as SVGSVGElement;
  const defs = s('defs');
  const lop = s('g');
  svg.append(defs, lop);
  const chuDuoi = h('p', { class: 'pc-chu-anh' }, 'Kéo ngang để lăn viên. Nhìn hình đèn phản chiếu và các vết.');
  vung.nhin.replaceChildren(h('div', { class: 'pc-anh' }, svg, chuDuoi));

  function veNgoc() {
    const a = DO_ANH[mau.anh];
    defs.replaceChildren(
      gradNgoc('pc-ng', mau.than, mau.sac, mau.anh >= 4),
      s('filter', { id: 'pc-anh-mo', x: '-60%', y: '-60%', width: '220%', height: '220%' }, s('feGaussianBlur', { stdDeviation: a.mo })),
      s('clipPath', { id: 'pc-ng-cat' }, s('circle', { cx: CX, cy: CY, r: R })),
    );
    const g = s('g');
    // Đèn trên cao (minh hoạ).
    const dx = CX + den * 120;
    g.append(s('rect', { x: dx - 34, y: 22, width: 68, height: 16, rx: 3, fill: '#f6f3df' }),
      s('text', { x: dx, y: 58, 'text-anchor': 'middle', 'font-size': 14, fill: '#aebcc2' }, 'đèn'));
    g.append(s('ellipse', { cx: CX, cy: CY + R + 18, rx: R * 0.8, ry: 10, fill: 'rgba(0,0,0,0.3)' }));
    g.append(s('circle', { cx: CX, cy: CY, r: R, fill: 'url(#pc-ng)' }));
    const trong = s('g', { 'clip-path': 'url(#pc-ng-cat)' });
    // Vết bề mặt quay theo viên.
    let thay = 0;
    for (const v of vetCua(mau)) {
      const l = ((v.kinh + xoay) * Math.PI) / 180, c = Math.cos(l);
      if (c <= 0.05) continue;
      thay++;
      const vi = (v.vi * Math.PI) / 180 / 2;
      const x = CX + R * Math.cos(vi) * Math.sin(l), y = CY - R * Math.sin(vi);
      trong.append(v.kieu === 'dom'
        ? s('ellipse', { cx: x, cy: y, rx: v.co * c, ry: v.co * 0.8, fill: 'rgba(120,100,80,0.42)' })
        : s('ellipse', { cx: x, cy: y, rx: v.co * 1.6 * c, ry: v.co * 0.9, fill: 'rgba(255,255,255,0.4)', stroke: 'rgba(110,100,90,0.35)', 'stroke-width': 0.8 }));
    }
    // Hình đèn phản chiếu: khung cửa có song để thấy độ nét.
    const hx = CX - 40 + den * 52, hy = CY - 62;
    const anh = s('g', { opacity: a.sang.toFixed(2), ...(a.mo ? { filter: 'url(#pc-anh-mo)' } : {}) });
    anh.append(s('rect', { x: hx - 22, y: hy - 12, width: 44, height: 24, rx: 3, fill: '#ffffff' }),
      s('path', { d: `M${hx} ${hy - 12}v24M${hx - 22} ${hy}h44`, stroke: mau.than, 'stroke-width': 2.4 }));
    trong.append(anh);
    g.append(trong);
    lop.replaceChildren(g);
    return thay;
  }

  let thayCu = '';
  function bao(soVet: number) {
    const a = DO_ANH[mau.anh];
    const chu = `Mẫu ${mau.ma}: ${a.thay}; mặt đang nhìn ${soVet ? `có ${soVet} vết` : 'không thấy vết'}.`;
    if (chu !== thayCu) { thayCu = chu; baoThay(vung.nhin, chu); }
  }
  function lan(d: number) {
    xoay = (xoay + d + 360) % 360;
    tXoay.inp.value = String(Math.round(xoay));
    if (!daXoay) daXoay = true;
    capNhat();
    tomMau = `mẫu ${mau.ma} (độ ánh ${DO_ANH[mau.anh].ten}, bề mặt ${BE_MAT_NT[mau.mat]})`;
    gui();
  }
  let keo: number | null = null;
  svg.addEventListener('pointerdown', (e) => { const p = diemSvg(svg, e); if (!p) return; keo = p.x; svg.setPointerCapture(e.pointerId); }, sig);
  svg.addEventListener('pointermove', (e) => {
    if (keo == null) return;
    const p = diemSvg(svg, e); if (!p) return;
    lan(((p.x - keo) / R) * 57);
    keo = p.x;
  }, sig);
  const tha = () => { keo = null; };
  svg.addEventListener('pointerup', tha, sig);
  svg.addEventListener('pointercancel', tha, sig);
  svg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); lan(e.key === 'ArrowLeft' ? -12 : 12); }
  }, sig);

  // ----- B. Núm -----
  const id = `pn${Math.random().toString(36).slice(2, 7)}`;
  const nutMau = MAU_NT.map((m) => {
    const b = h('button', { type: 'button', class: 'xg-nut xg-nut-nho pc-nut-nhan' },
      h('span', {}, `Mẫu ${m.ma}`), h('small', {}, `Độ ánh ${DO_ANH[m.anh].ten}`), h('small', {}, `Bề mặt ${BE_MAT_NT[m.mat]}`));
    b.addEventListener('click', () => {
      if (mau !== m) hoat(svg, [{ opacity: 0.2 }, { opacity: 1 }], 240);
      mau = m; capNhat();
      tomMau = `mẫu ${m.ma} (độ ánh ${DO_ANH[m.anh].ten}, bề mặt ${BE_MAT_NT[m.mat]})`;
      if (daXoay) gui();
    }, sig);
    return b;
  });
  const tXoay = truot(`${id}-xoay`, 'Lăn viên', 0, 359, 1, 0);
  tXoay.inp.addEventListener('input', () => { lan(Number(tXoay.inp.value) - xoay); }, sig);
  const tDen = truot(`${id}-den`, 'Đèn', -1, 1, 0.1, den);
  tDen.inp.addEventListener('input', () => { den = Number(tDen.inp.value); capNhat(); }, sig);
  vung.num.replaceChildren(h('div', { class: 'pc-num' },
    h('fieldset', {}, h('legend', {}, 'Viên mẫu, cấp tham khảo trên nhãn'), h('div', { class: 'pc-luoi-nut' }, ...nutMau)),
    tXoay.goc, tDen.goc,
    h('p', { class: 'pc-ghi' }, 'Viên ngọc, màu và vết là minh hoạ.'),
  ));

  // ----- Dải dưới: ghép chuỗi -----
  const svgChuoi = s('svg', { viewBox: '0 0 400 90', class: 'pc-chuoi', role: 'img', 'aria-label': 'Chuỗi đang xâu' }) as SVGSVGElement;
  const dsChuoi = h('ul', { class: 'pc-hat-ds', 'aria-label': 'Hạt trên chuỗi, bấm để gỡ' });
  const dsKhay = h('ul', { class: 'pc-hat-ds', 'aria-label': 'Khay hạt, bấm để xâu' });
  const nutNen = nut('Nền tối', () => { nenToi = !nenToi; capNhat(); hoat(svgChuoi, [{ opacity: 0.4 }, { opacity: 1 }], 220); }, sig);
  let vuaXau = false;
  const nutGo = nut('Gỡ hết', () => { chuoi.length = 0; tomChuoi = ''; capNhat(); }, sig);
  const chuChuoi = h('p', { class: 'pc-ghi' });
  const TOI_DA = 9;
  const hatSvg = (k: number, noi: string) => {
    const x = KHAY[k], gid = `${id}-${noi}${k}`;
    return s('svg', { viewBox: '0 0 40 40', width: 36, height: 36, 'aria-hidden': 'true' },
      s('defs', {}, gradNgoc(gid, x.than, x.sac, false)),
      s('circle', { cx: 20, cy: 20, r: (14 * x.r) / 16, fill: `url(#${gid})` }));
  };
  function veChuoi() {
    const g = s('g');
    g.append(s('rect', { x: 0, y: 0, width: 400, height: 90, rx: 8, fill: nenToi ? '#2b3a46' : '#ffffff' }));
    g.append(s('path', { d: 'M8 30 Q200 92 392 30', fill: 'none', stroke: nenToi ? '#8796a0' : '#b9c3c7', 'stroke-width': 1.2 }));
    const n = chuoi.length;
    chuoi.forEach((k, i) => {
      const t = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * (1 / (TOI_DA + 1));
      const x = 8 + t * 384, y = 30 + 4 * 31 * t * (1 - t);
      const hh = KHAY[k];
      const c = s('circle', { cx: x, cy: y, r: hh.r * 1.15, fill: `url(#${id}-s${i})` });
      g.append(s('defs', {}, gradNgoc(`${id}-s${i}`, hh.than, hh.sac, false)), c);
      // Hạt vừa xâu: rơi xuống dây.
      if (vuaXau && i === n - 1) hoat(c, [{ transform: 'translateY(-22px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 280);
    });
    if (!n) g.append(s('text', { x: 200, y: 52, 'text-anchor': 'middle', 'font-size': 19, fill: nenToi ? '#d9e2e6' : '#52646b' }, 'Chưa có hạt nào'));
    svgChuoi.replaceChildren(g);
  }
  function veKhay() {
    dsKhay.replaceChildren(...KHAY.map((_, k) => {
      const b = h('button', { type: 'button', class: 'pc-hat', 'aria-label': `Hạt ${k + 1}` }, hatSvg(k, 'k'));
      b.disabled = chuoi.includes(k) || chuoi.length >= TOI_DA;
      b.addEventListener('click', () => {
        chuoi.push(k); vuaXau = true; tomChuoi = `chuỗi ${chuoi.length} hạt`; capNhat(); if (chuoi.length >= 3) gui();
        const tiep = dsKhay.querySelector<HTMLButtonElement>('button:not(:disabled)');
        tiep?.focus();
      }, sig);
      return h('li', {}, b);
    }));
    dsChuoi.replaceChildren(...chuoi.map((k, i) => {
      const b = h('button', { type: 'button', class: 'pc-hat', 'aria-label': `Gỡ hạt ${k + 1}, vị trí ${i + 1}` }, hatSvg(k, 'c'));
      b.addEventListener('click', () => { chuoi.splice(i, 1); tomChuoi = chuoi.length ? `chuỗi ${chuoi.length} hạt` : ''; capNhat(); }, sig);
      const li = h('li', {}, b);
      if (vuaXau && i === chuoi.length - 1) hoat(li, [{ transform: 'scale(0.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 220);
      return li;
    }));
    vuaXau = false;
  }
  vung.them.replaceChildren(h('section', { class: 'pc-them', 'aria-label': 'Ghép chuỗi' },
    h('h3', {}, 'Ghép chuỗi'),
    h('p', { class: 'pc-ghi' }, `Xâu tối đa ${TOI_DA} hạt từ khay. Hạt gần giống nhau, khác ở màu thân, sắc ánh và cỡ. Màu minh hoạ.`),
    svgChuoi,
    h('div', { class: 'pc-hang' }, nutNen, nutGo),
    h('h4', {}, 'Trên chuỗi'), dsChuoi, chuChuoi,
    h('h4', {}, 'Khay'), dsKhay,
  ));

  // ----- C. Vì sao -----
  vung.viSao.replaceChildren(h('div', { class: 'pc-visao' },
    h('p', {}, 'Độ ánh xem qua hình phản chiếu trên mặt viên:'),
    h('ul', {}, ...DO_ANH.map((a) => h('li', {}, `${a.ten}: ${a.thay}`))),
    h('p', {}, `Bề mặt: ${BE_MAT_NT.map((b) => `${b} (${TEN_BE_MAT[b]})`).join(', ')}. Vết xét theo cỡ, số lượng, vị trí, độ lộ và kiểu vết, nên phải lăn viên xem đủ các mặt.`),
    h('p', {}, 'Độ đồng đều: các hạt trong chuỗi nên khớp nhau ở cả sáu yếu tố còn lại. Món cố ý phối lệch thì ghi không áp dụng.'),
  ));

  function capNhat() {
    nutMau.forEach((b, i) => b.setAttribute('aria-pressed', String(MAU_NT[i] === mau)));
    tXoay.out.textContent = `${Math.round(xoay)}°`;
    tDen.out.textContent = den < -0.15 ? 'bên trái' : den > 0.15 ? 'bên phải' : 'giữa';
    tDen.inp.setAttribute('aria-valuetext', tDen.out.textContent);
    nutNen.setAttribute('aria-pressed', String(nenToi));
    nutGo.disabled = chuoi.length === 0;
    chuChuoi.textContent = chuoi.length ? `${chuoi.length} hạt. Đổi nền để soi lại màu.` : 'Bấm hạt trong khay để xâu.';
    bao(veNgoc());
    veChuoi(); veKhay();
  }
  capNhat();

  return {
    huy() {
      clearTimeout(hen);
      ac.abort();
      vung.nhin.replaceChildren(); vung.num.replaceChildren(); vung.viSao.replaceChildren(); vung.them.replaceChildren();
    },
  };
}

export const TRAM_RIENG: Partial<Record<MaTram, (vung: VungTram, ghi: (tom: string) => void) => PhienDungCu>> = {
  'do-sach': ganDoSach,
  'ngoc-trai': ganNgocTrai,
};

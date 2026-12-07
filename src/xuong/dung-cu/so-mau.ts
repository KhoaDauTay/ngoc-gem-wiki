// Xưởng: hộp so màu (ke-hoach.md X4, mục 2.2 "Màu kim cương", "Màu đá màu"; dung-cu.md 3.12).
// Kim cương: viên đá đặt úp trên khay trắng, kéo dọc hàng đá mẫu D–Z (bài phan-cap-kim-cuong).
// Đá màu: chọn sắc, kéo tông và độ bão hoà, ký hiệu kiểu "B 5/2" (bài danh-gia-chat-luong-da-mau).
// Mọi màu trên màn là minh hoạ. Không chấm, không bộ màu thương mại, không cấp chứng thư.
import type { DungCuXuong, KhaiDo, VungXuong, NguCanhXuong } from '../hop-dong.ts';
import type { DaGame } from '../../game/kiem-dinh.ts';
import { baoThay, datBaiGhi } from '../khung.ts';

// ---------- Thang theo bài ----------
const CHU_KC = 'DEFGHIJKLMNOPQRSTUVWXYZ'.split('');
/** Bảng "Màu: chấm sự vắng màu" của bài phan-cap-kim-cuong. */
const NHOM_KC = [
  { tu: 0, den: 2, ten: 'Không màu', thay: 'tinh khiết nhất về hoá học trong dải D–Z' },
  { tu: 3, den: 6, ten: 'Gần không màu', thay: 'màu thường chỉ người chấm có nghề mới thấy' },
  { tu: 7, den: 9, ten: 'Rất nhạt', thay: 'người không qua đào tạo vẫn khó thấy màu' },
  { tu: 10, den: 14, ten: 'Nhạt', thay: 'viên lớn thì mắt thường thấy màu' },
  { tu: 15, den: 22, ten: 'Hơi màu', thay: 'vàng hoặc nâu thấy được ở nhiều cỡ, nhưng chưa đủ đậm để là kim cương màu' },
];
const nhomKc = (i: number) => NHOM_KC.find((n) => i >= n.tu && i <= n.den)!;

/** Sắc: chữ viết tắt theo hệ mô tả màu bài nhắc (R đỏ, B lam, oR đỏ ngả cam). Góc màu chỉ để vẽ minh hoạ. */
type Sac = { ma: string; ten: string; goc: number; nong: boolean | null };
const SAC: Sac[] = [
  { ma: 'R', ten: 'đỏ', goc: 352, nong: true },
  { ma: 'oR', ten: 'đỏ ngả cam', goc: 10, nong: true },
  { ma: 'O', ten: 'cam', goc: 28, nong: true },
  { ma: 'Y', ten: 'vàng', goc: 50, nong: true },
  { ma: 'G', ten: 'lục', goc: 145, nong: false },
  { ma: 'B', ten: 'lam', goc: 222, nong: false },
  { ma: 'V', ten: 'tím', goc: 275, nong: null },
];
/** Bảng "Tông: 11 bậc, dùng 7". */
const TEN_TONG = ['không màu, trắng', 'cực sáng', 'rất sáng', 'sáng', 'sáng vừa', 'vừa', 'tối vừa', 'tối', 'rất tối', 'cực tối', 'đen'];
/** Bảng "Độ bão hoà: 6 bậc" (màu lạnh, màu nóng). */
const BH_LANH = ['ngả xám', 'hơi xám', 'rất hơi xám', 'khá mạnh', 'mạnh', 'rực'];
const BH_NONG = ['ngả nâu', 'hơi nâu', 'rất hơi nâu', 'khá mạnh', 'mạnh', 'rực'];
const tenBh = (sac: Sac, b: number) =>
  sac.nong === true ? BH_NONG[b - 1] : sac.nong === false ? BH_LANH[b - 1] : b >= 4 ? BH_LANH[b - 1] : '';
/** mauSac của DaGame → sắc. Màu không có trong thang (trắng, đen, nâu, nhiều màu) thì bỏ. */
const SAC_THEO_MAU: Record<string, string> = { do: 'R', hong: 'R', cam: 'O', vang: 'Y', luc: 'G', lam: 'B', tim: 'V' };
const TEN_MAU: Record<string, string> = { do: 'đỏ', hong: 'hồng', cam: 'cam', vang: 'vàng', luc: 'lục', lam: 'lam', tim: 'tím' };

// ---------- Màu vẽ (minh hoạ) ----------
const tron = (x: number) => Math.round(x);
/** Kim cương cấp i: trộn trắng sang vàng nhạt; dam = 1 khi đặt úp, nhỏ hơn khi ngửa. */
function mauKc(i: number, dam = 1) {
  const t = (i / 22) * dam;
  const a = [247, 248, 248], b = [228, 206, 128];
  return `rgb(${a.map((v, k) => tron(v + (b[k] - v) * t)).join(' ')})`;
}
function mauDa(sac: Sac, tong: number, bh: number) {
  const L = 84 - (tong - 2) * (66 / 6);
  const S = [9, 20, 34, 55, 74, 92][bh - 1];
  // Màu nóng độ bão hoà thấp ngả nâu: kéo góc màu về phía cam (minh hoạ cho "hơi nâu").
  let g = sac.goc;
  if (sac.nong && bh <= 3) g = g + ((((28 - g + 540) % 360) - 180) * (4 - bh)) / 4;
  return `hsl(${tron((g + 360) % 360)} ${S}% ${tron(L)}%)`;
}

// ---------- Tiện ích DOM ----------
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
function napCss(id: string, css: string) {
  if (document.getElementById(id)) return;
  const st = document.createElement('style');
  st.id = id;
  st.textContent = css;
  document.head.append(st);
}
let dem = 0;

const CSS = `
.smau { display: grid; grid-template-rows: minmax(0, 1fr) auto; width: 100%; height: 100%; min-height: 0; }
.smau svg { width: 100%; height: 100%; min-height: 0; display: block; }
.smau-hang-mau { cursor: ew-resize; touch-action: none; }
.smau-so { margin: 0; padding: 0.45rem 0.9rem 0.7rem; font-size: 0.92rem; line-height: 1.5; color: #e4ecef; }
.smau-so:empty { display: none; }
.smau-so small { display: block; color: #aebcc2; font-size: 0.78rem; }
.smau-num { display: grid; gap: 0.85rem; }
.smau-num [hidden] { display: none !important; }
.smau-num fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
.smau-num legend, .smau-nhan { padding: 0; margin-bottom: 0.35rem; font-weight: 500; font-size: 0.92rem; display: block; }
.smau-hang { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.smau-truot { display: grid; gap: 0.2rem; }
.smau-truot output { font-weight: 400; color: var(--phu); margin-left: 0.35rem; }
.smau-truot input[type=range] { width: 100%; min-height: 44px; margin: 0; accent-color: var(--muc); }
.smau-ghi { margin: 0; font-size: 0.86rem; color: var(--phu); line-height: 1.5; }
.smau-luoi { display: grid; grid-template-columns: 2.2rem repeat(6, minmax(44px, 1fr)); gap: 2px; max-width: 22rem; font-size: 0.78rem; color: var(--phu); }
.smau-luoi span { display: flex; align-items: center; justify-content: center; }
.smau-luoi button { min-height: 44px; min-width: 44px; border: 2px solid transparent; border-radius: 4px; padding: 0; cursor: pointer; }
.smau-luoi button[aria-pressed=true] { border-color: var(--muc); box-shadow: inset 0 0 0 2px #fff; }
.smau-thang svg { width: 100%; max-width: 24rem; height: auto; display: block; }
.smau-visao p { margin: 0.5rem 0 0; font-size: 0.9rem; line-height: 1.55; }
`;

type CheDo = 'kc' | 'mau';

/** Trạng thái đo (v3 PD-10): đã đo = người dùng đã chỉnh núm hay kéo viên đá trên hàng mẫu. */
export type TrangThaiSoMau = { daChinh: boolean };
export const khaiDoSoMau: KhaiDo<TrangThaiSoMau> = {
  trangThaiDau: { daChinh: false },
  thaoTacDo: () => ({ daChinh: true }),
  daDo: (t) => t.daChinh,
};

const dungCu: DungCuXuong = {
  khaiDo: khaiDoSoMau,
  async gan(vung: VungXuong, nc: NguCanhXuong) {
    napCss('xdc-so-mau', CSS);
    const ac = new AbortController();
    const sig = { signal: ac.signal };
    const id = `smau${++dem}`;

    let da = nc.da;
    const sacDau = (d: DaGame) => SAC.find((x) => x.ma === SAC_THEO_MAU[d.mauSac.find((m) => SAC_THEO_MAU[m]) ?? '']) ?? SAC[5];
    let cheDo: CheDo = da.slug === 'kim-cuong' ? 'kc' : 'mau';
    // Kim cương
    let mauVien = 7; // K, minh hoạ
    let viTri = 0; // khe giữa mẫu viTri-1 và viTri (0..23)
    let up = true;
    // Đá màu
    let sac = sacDau(da);
    let tong = da.mauSac[0] === 'hong' ? 3 : 5;
    let bh = 4;
    const ghim: { sac: Sac; tong: number; bh: number }[] = [];

    // ----- A. Vùng nhìn -----
    const svg = s('svg', { viewBox: '0 0 360 300', role: 'img' }) as SVGSVGElement;
    const soTay = h('p', { class: 'smau-so' });
    vung.nhin.replaceChildren(h('div', { class: 'smau' }, svg, soTay));

    const kimCuongUp = (cx: number, day: number, rong: number, fill: string) => {
      const n = rong / 2, cao = rong * 0.95;
      return s('g', {},
        s('polygon', { points: `${cx - n},${day} ${cx + n},${day} ${cx},${day - cao}`, fill, stroke: '#9aa6ab', 'stroke-width': 1 }),
        s('path', { d: `M${cx - n * 0.5} ${day} L${cx} ${day - cao} L${cx + n * 0.5} ${day} M${cx - n} ${day} L${cx - n * 0.3} ${day - cao * 0.45} L${cx} ${day} L${cx + n * 0.3} ${day - cao * 0.45} L${cx + n} ${day}`, fill: 'none', stroke: '#b9c3c7', 'stroke-width': 0.8 }),
        s('rect', { x: cx - n - 2, y: day, width: rong + 4, height: Math.max(2, rong * 0.05), fill, stroke: '#9aa6ab', 'stroke-width': 0.6 }),
      );
    };
    const giacNgua = (cx: number, cy: number, r: number, fill: string, lap = true) => {
      const diem = (rr: number, lech = 0) => Array.from({ length: 8 }, (_, i) => {
        const a = (Math.PI / 4) * i + Math.PI / 8 + lech;
        return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
      }).join(' ');
      const g = s('g', {},
        s('circle', { cx, cy, r, fill, stroke: 'rgba(0,0,0,0.35)', 'stroke-width': 1 }),
        s('polygon', { points: diem(r * 0.55), fill: 'none', stroke: 'rgba(255,255,255,0.55)', 'stroke-width': 1 }),
      );
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i + Math.PI / 8;
        g.append(s('line', { x1: (cx + r * 0.55 * Math.cos(a)).toFixed(1), y1: (cy + r * 0.55 * Math.sin(a)).toFixed(1),
          x2: (cx + r * Math.cos(a + Math.PI / 8)).toFixed(1), y2: (cy + r * Math.sin(a + Math.PI / 8)).toFixed(1),
          stroke: 'rgba(255,255,255,0.4)', 'stroke-width': 0.8 }));
      }
      if (lap) {
        // Vùng sáng/tối của mặt giác (minh hoạ ánh lấp lánh).
        g.append(
          s('polygon', { points: `${cx},${cy - r * 0.55} ${cx + r * 0.85},${cy - r * 0.4} ${cx + r * 0.4},${cy}`, fill: 'rgba(255,255,255,0.35)' }),
          s('polygon', { points: `${cx - r * 0.5},${cy + r * 0.2} ${cx - r * 0.9},${cy + r * 0.35} ${cx - r * 0.35},${cy + r * 0.8}`, fill: 'rgba(0,0,0,0.22)' }),
          s('polygon', { points: `${cx + r * 0.2},${cy + r * 0.5} ${cx + r * 0.6},${cy + r * 0.75} ${cx + r * 0.1},${cy + r * 0.95}`, fill: 'rgba(0,0,0,0.15)' }),
        );
      }
      return g;
    };

    const X0 = 20, BUOC = 14.4, Y_HANG = 236;
    const xMau = (i: number) => X0 + i * BUOC + 6;
    const hangMau = s('g', { class: 'smau-hang-mau' });

    function veKc() {
      svg.setAttribute('aria-label', 'Khay trắng: ô so sát phía trên, hàng đá mẫu D đến Z phía dưới');
      const trai = viTri - 1, phai = viTri;
      const o = s('g');
      o.append(s('rect', { x: 10, y: 10, width: 340, height: 280, rx: 10, fill: '#fbfbfa' }));
      // Ô so sát: mẫu trái, viên đá, mẫu phải.
      const oSo = (cx: number, i: number | null, nhan: string) => {
        if (i == null || i < 0 || i > 22) {
          o.append(s('text', { x: cx, y: 134, 'text-anchor': 'middle', 'font-size': 11, fill: '#9aa6ab' }, 'hết hàng mẫu'));
          return;
        }
        o.append(kimCuongUp(cx, 130, 80, mauKc(i)));
        o.append(s('text', { x: cx, y: 156, 'text-anchor': 'middle', 'font-size': 13, fill: '#13212a' }, nhan));
      };
      oSo(62, trai, trai >= 0 ? `mẫu ${CHU_KC[trai]}` : '');
      oSo(298, phai <= 22 ? phai : null, phai <= 22 ? `mẫu ${CHU_KC[phai]}` : '');
      if (up) o.append(kimCuongUp(180, 130, 80, mauKc(mauVien)));
      else o.append(giacNgua(180, 92, 40, mauKc(mauVien, 0.45)));
      o.append(s('text', { x: 180, y: 156, 'text-anchor': 'middle', 'font-size': 13, fill: '#13212a' }, up ? 'viên đá, úp' : 'viên đá, ngửa'));
      o.append(s('line', { x1: 24, y1: 172, x2: 336, y2: 172, stroke: '#d8dedb' }));
      // Hàng mẫu
      hangMau.replaceChildren(s('rect', { x: 12, y: 180, width: 336, height: 100, fill: 'transparent' }));
      for (let i = 0; i < 23; i++) {
        hangMau.append(kimCuongUp(xMau(i), Y_HANG, 11, mauKc(i)));
        if (NHOM_KC.some((n) => n.tu === i) || i === 22) {
          hangMau.append(s('text', { x: xMau(i), y: Y_HANG + 18, 'text-anchor': 'middle', 'font-size': 11, fill: '#52646b' }, CHU_KC[i]));
        }
      }
      const xv = X0 + viTri * BUOC - 1.2;
      hangMau.append(
        s('line', { x1: xv, y1: 196, x2: xv, y2: 258, stroke: '#0e6b5b', 'stroke-width': 1.5, 'stroke-dasharray': '3 2' }),
        up ? kimCuongUp(xv, 214, 12, mauKc(mauVien)) : giacNgua(xv, 207, 7, mauKc(mauVien, 0.45), false),
        s('text', { x: Math.min(316, Math.max(44, xv)), y: 276, 'text-anchor': 'middle', 'font-size': 10, fill: '#0e6b5b' }, 'kéo viên đá'),
      );
      o.append(hangMau);
      svg.replaceChildren(o);
    }

    function veMau() {
      svg.setAttribute('aria-label', 'Hộp xám trung tính, viên đá màu mặt bàn ngửa');
      const o = s('g');
      o.append(s('rect', { x: 10, y: 10, width: 340, height: 280, rx: 10, fill: '#8e9395' }));
      o.append(giacNgua(180, 112, 78, mauDa(sac, tong, bh)));
      o.append(s('text', { x: 180, y: 228, 'text-anchor': 'middle', 'font-size': 30, 'font-family': 'var(--serif)', fill: '#fff' }, kyHieu(sac, tong, bh)));
      ghim.forEach((g, i) => {
        const cx = 40 + i * 44;
        o.append(giacNgua(cx, 262, 17, mauDa(g.sac, g.tong, g.bh), false));
        o.append(s('text', { x: cx, y: 290, 'text-anchor': 'middle', 'font-size': 9, fill: '#fff' }, kyHieu(g.sac, g.tong, g.bh)));
      });
      svg.replaceChildren(o);
    }

    const kyHieu = (x: Sac, t: number, b: number) => `${x.ma} ${t}/${b}`;
    const viTriChu = () => viTri === 0 ? `trước mẫu ${CHU_KC[0]}` : viTri === 23 ? `sau mẫu ${CHU_KC[22]}` : `giữa mẫu ${CHU_KC[viTri - 1]} và ${CHU_KC[viTri]}`;

    function moTa(): string {
      if (cheDo === 'kc') {
        const n = nhomKc(mauVien);
        let so = '';
        if (viTri > 0 && viTri < 23) {
          const a = viTri - 1, b = viTri;
          so = mauVien < a ? ' Viên trắng hơn cả hai mẫu kề.' : mauVien > b ? ' Viên đậm hơn cả hai mẫu kề.'
            : mauVien === a ? ` Viên trông như mẫu ${CHU_KC[a]}.` : ` Viên trông như mẫu ${CHU_KC[b]}.`;
        }
        return `Viên màu ${CHU_KC[mauVien]} (minh hoạ), đặt ${up ? 'úp' : 'ngửa'}, ${viTriChu()}.${so} Nhóm ${n.ten.toLowerCase()}: ${n.thay}.`;
      }
      const tbh = tenBh(sac, bh);
      return `${kyHieu(sac, tong, bh)}: sắc ${sac.ten}, tông ${tong} (${TEN_TONG[tong]}), độ bão hoà ${bh}${tbh ? ` (${tbh})` : ''}.`;
    }

    // ----- B. Núm -----
    const nutCd = (cd: CheDo, chu: string) => {
      const b = h('button', { type: 'button', class: 'xg-nut' }, chu);
      b.addEventListener('click', () => { cheDo = cd; capNhat(false); }, sig);
      return b;
    };
    const nutKc = nutCd('kc', 'Kim cương D–Z');
    const nutMau = nutCd('mau', 'Đá màu');

    const truot = (ten: string, min: number, max: number, gt: number, khiDoi: (v: number) => void) => {
      const inp = h('input', { type: 'range', id: `${id}-${ten}`, min: String(min), max: String(max), step: '1', value: String(gt) });
      const out = h('output', { for: inp.id });
      const nhan = h('label', { for: inp.id, class: 'smau-nhan' });
      inp.addEventListener('input', () => { khiDoi(Number(inp.value)); capNhat(false); }, sig);
      inp.addEventListener('change', ghi, sig);
      return { goc: h('div', { class: 'smau-truot' }, nhan, inp), inp, out, nhan };
    };
    const tMauVien = truot('mau', 0, 22, mauVien, (v) => { mauVien = v; });
    const tViTri = truot('vitri', 0, 23, viTri, (v) => { viTri = v; });
    const nutUp = h('button', { type: 'button', class: 'xg-nut' }, 'Úp mặt bàn');
    const nutNgua = h('button', { type: 'button', class: 'xg-nut' }, 'Ngửa mặt bàn');
    nutUp.addEventListener('click', () => { up = true; capNhat(true); }, sig);
    nutNgua.addEventListener('click', () => { up = false; capNhat(true); }, sig);
    const khoiKc = h('div', { class: 'smau-num' },
      tMauVien.goc, tViTri.goc,
      h('fieldset', {}, h('legend', {}, 'Tư thế'), h('div', { class: 'smau-hang' }, nutUp, nutNgua)),
      h('p', { class: 'smau-ghi' }, 'Hàng mẫu và màu viên đá là minh hoạ: màn hình không hiện đúng màu kim cương.'),
    );

    const nutSac = SAC.map((x) => {
      const b = h('button', { type: 'button', class: 'xg-nut xg-nut-nho' }, `${x.ma}, ${x.ten}`);
      b.addEventListener('click', () => { sac = x; capNhat(true); }, sig);
      return b;
    });
    const hangMauBai = h('div', { class: 'smau-hang' });
    const ghiMauBai = h('p', { class: 'smau-ghi' });
    const tTong = truot('tong', 2, 8, tong, (v) => { tong = v; });
    const tBh = truot('bh', 1, 6, bh, (v) => { bh = v; });
    const nutGhim = h('button', { type: 'button', class: 'xg-nut xg-nut-nho' }, 'Ghim màu này để so');
    const nutBoGhim = h('button', { type: 'button', class: 'xg-nut xg-nut-nho' }, 'Bỏ ghim');
    nutGhim.addEventListener('click', () => { ghim.push({ sac, tong, bh }); if (ghim.length > 7) ghim.shift(); capNhat(false); }, sig);
    nutBoGhim.addEventListener('click', () => { ghim.length = 0; capNhat(false); }, sig);
    const khoiMau = h('div', { class: 'smau-num' },
      h('fieldset', {}, h('legend', {}, 'Sắc'), h('div', { class: 'smau-hang' }, ...nutSac)),
      tTong.goc, tBh.goc,
      h('div', { class: 'smau-hang' }, nutGhim, nutBoGhim),
      h('p', { class: 'smau-ghi' }, 'Màu minh hoạ. Đây là thang mô tả màu, không phải cấp trên chứng thư.'),
    );

    vung.num.replaceChildren(h('div', { class: 'smau-num' },
      h('fieldset', {}, h('legend', {}, 'Hộp so'), h('div', { class: 'smau-hang' }, nutKc, nutMau)),
      khoiKc, khoiMau,
    ));

    function veMauBai() {
      const ds = [...new Set(da.mauSac.filter((m) => SAC_THEO_MAU[m]))];
      ghiMauBai.textContent = ds.length ? `Màu của ${da.ten}:` : `Màu ${da.ten} nằm ngoài thang sắc ở đây.`;
      hangMauBai.replaceChildren(...ds.map((m) => {
        const b = h('button', { type: 'button', class: 'xg-nut xg-nut-nho' }, TEN_MAU[m]);
        b.addEventListener('click', () => {
          sac = SAC.find((x) => x.ma === SAC_THEO_MAU[m])!;
          if (m === 'hong' && tong > 4) tong = 3;
          capNhat(true);
        }, sig);
        return b;
      }));
      datBaiGhi(vung.num, [ghiMauBai, hangMauBai]).hidden = cheDo !== 'mau';
    }

    // Kéo viên đá trên hàng mẫu.
    let keo = false;
    const doiKeo = (e: PointerEvent) => {
      const m = svg.getScreenCTM();
      if (!m) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      const v = Math.max(0, Math.min(23, Math.round((p.x - X0) / BUOC)));
      if (v !== viTri) { viTri = v; capNhat(false); }
    };
    svg.addEventListener('pointerdown', (e) => {
      if (cheDo !== 'kc' || !(e.target as Element).closest('.smau-hang-mau')) return;
      keo = true;
      svg.setPointerCapture(e.pointerId);
      doiKeo(e);
    }, sig);
    svg.addEventListener('pointermove', (e) => { if (keo) doiKeo(e); }, sig);
    const thaKeo = () => { if (keo) { keo = false; ghi(); } };
    svg.addEventListener('pointerup', thaKeo, sig);
    svg.addEventListener('pointercancel', thaKeo, sig);

    // ----- C. Vì sao -----
    const visao = h('div', { class: 'smau-visao' });
    vung.viSao.replaceChildren(visao);

    function veViSao() {
      if (cheDo === 'kc') {
        const t = s('svg', { viewBox: '0 0 320 92', role: 'img', 'aria-label': 'Thang D đến Z chia năm nhóm' });
        const w = 300 / 23;
        for (let i = 0; i < 23; i++) t.append(s('rect', { x: 10 + i * w, y: 22, width: w, height: 22, fill: mauKc(i), stroke: '#c5cfcb', 'stroke-width': 0.5 }));
        NHOM_KC.forEach((n, k) => {
          const x1 = 10 + n.tu * w, x2 = 10 + (n.den + 1) * w;
          t.append(
            s('line', { x1: x1 + 1, y1: 50 + (k % 2) * 18, x2: x2 - 1, y2: 50 + (k % 2) * 18, stroke: '#52646b' }),
            s('text', { x: (x1 + x2) / 2, y: 62 + (k % 2) * 18, 'text-anchor': 'middle', 'font-size': 9.5, fill: '#13212a' }, n.ten),
          );
        });
        t.append(
          s('text', { x: 10 + w / 2, y: 15, 'text-anchor': 'middle', 'font-size': 10, fill: '#52646b' }, 'D'),
          s('text', { x: 10 + 22.5 * w, y: 15, 'text-anchor': 'middle', 'font-size': 10, fill: '#52646b' }, 'Z'),
          s('polygon', { points: `${10 + (mauVien + 0.5) * w - 5},${12} ${10 + (mauVien + 0.5) * w + 5},${12} ${10 + (mauVien + 0.5) * w},${20}`, fill: '#0e6b5b' }),
        );
        visao.replaceChildren(
          h('div', { class: 'smau-thang' }, t),
          h('p', {}, 'Thang D–Z chấm mức thiếu màu: viên càng ít màu càng lên cao. Người chấm úp mặt bàn trên nền trắng, đặt viên đá cạnh đá mẫu dưới đèn cố định và tìm khoảng nó rơi vào. Hai cấp kề nhau chênh rất ít.'),
        );
        return;
      }
      // Lưới tông × độ bão hoà của sắc đang chọn. Nút thật, phím mũi tên di chuyển (một điểm dừng Tab).
      const luoi = h('div', { class: 'smau-luoi', role: 'group', 'aria-label': `Lưới tông và độ bão hoà, sắc ${sac.ten}` });
      luoi.append(h('span', {}, ''));
      for (let b = 1; b <= 6; b++) luoi.append(h('span', { 'aria-hidden': 'true' }, String(b)));
      for (let t = 2; t <= 8; t++) {
        luoi.append(h('span', { 'aria-hidden': 'true' }, String(t)));
        for (let b = 1; b <= 6; b++) {
          const chon = t === tong && b === bh;
          const nut = h('button', {
            type: 'button', 'aria-pressed': String(chon), tabindex: chon ? '0' : '-1',
            'aria-label': `Tông ${t}, độ bão hoà ${b}`, 'data-t': String(t), 'data-b': String(b),
          });
          nut.style.background = mauDa(sac, t, b);
          luoi.append(nut);
        }
      }
      luoi.addEventListener('click', (e) => {
        const n = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-t]');
        if (!n) return;
        tong = Number(n.dataset.t); bh = Number(n.dataset.b);
        capNhat(true, true);
      });
      luoi.addEventListener('keydown', (e) => {
        const d: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
        const k = d[e.key];
        if (!k) return;
        e.preventDefault();
        tong = Math.max(2, Math.min(8, tong + k[0]));
        bh = Math.max(1, Math.min(6, bh + k[1]));
        capNhat(true, true);
      });
      visao.replaceChildren(
        h('p', { class: 'smau-ghi', style: 'margin:0 0 0.4rem' }, 'Hàng: tông 2 (rất sáng) đến 8 (rất tối). Cột: độ bão hoà 1 đến 6.'),
        luoi,
        h('p', {}, 'Xám và nâu là bổ ngữ của độ bão hoà, không phải của tông: kéo độ bão hoà xuống, đá xỉn đi chứ không tối hơn. Đá màu xem mặt bàn ngửa, dưới ánh sáng bầu trời phía bắc, không phải nắng trực tiếp.'),
      );
    }

    // ----- Cập nhật -----
    let thayCu = '';
    function ghi() {
      nc.baoTrangThai({ daChinh: true } satisfies TrangThaiSoMau,
        cheDo === 'kc' ? `kim cương màu ${CHU_KC[mauVien]} (minh hoạ), đặt ${up ? 'úp' : 'ngửa'}, ${viTriChu()}` : kyHieu(sac, tong, bh));
    }

    function capNhat(daDo: boolean, giuTieuDiem = false) {
      nutKc.setAttribute('aria-pressed', String(cheDo === 'kc'));
      nutMau.setAttribute('aria-pressed', String(cheDo === 'mau'));
      khoiKc.hidden = cheDo !== 'kc';
      khoiMau.hidden = cheDo !== 'mau';
      const bai = vung.num.querySelector<HTMLElement>(':scope > .xg-bai-ghi');
      if (bai) bai.hidden = cheDo !== 'mau';
      tMauVien.nhan.replaceChildren('Màu viên đá (minh hoạ)', tMauVien.out);
      tMauVien.out.textContent = CHU_KC[mauVien];
      tMauVien.inp.setAttribute('aria-valuetext', CHU_KC[mauVien]);
      tViTri.nhan.replaceChildren('Vị trí trên hàng mẫu', tViTri.out);
      tViTri.out.textContent = viTriChu();
      tViTri.inp.setAttribute('aria-valuetext', viTriChu());
      tViTri.inp.value = String(viTri);
      nutUp.setAttribute('aria-pressed', String(up));
      nutNgua.setAttribute('aria-pressed', String(!up));
      nutSac.forEach((b, i) => b.setAttribute('aria-pressed', String(SAC[i] === sac)));
      const tbh = tenBh(sac, bh);
      tTong.nhan.replaceChildren('Tông', tTong.out);
      tTong.out.textContent = `${tong}, ${TEN_TONG[tong]}`;
      tTong.inp.value = String(tong);
      tTong.inp.setAttribute('aria-valuetext', tTong.out.textContent);
      tBh.nhan.replaceChildren('Độ bão hoà', tBh.out);
      tBh.out.textContent = tbh ? `${bh}, ${tbh}` : String(bh);
      tBh.inp.value = String(bh);
      tBh.inp.setAttribute('aria-valuetext', tBh.out.textContent);
      nutBoGhim.hidden = ghim.length === 0;

      if (cheDo === 'kc') veKc(); else veMau();
      const t = moTa();
      soTay.replaceChildren(h('small', {}, cheDo === 'kc' ? 'Màu minh hoạ. Kéo viên đá trên hàng mẫu hoặc dùng thanh trượt.' : 'Màu minh hoạ, nền xám trung tính.'));
      veViSao();
      if (giuTieuDiem) visao.querySelector<HTMLButtonElement>('button[aria-pressed=true]')?.focus();
      if (t !== thayCu) { thayCu = t; baoThay(vung.nhin, t); }
      if (daDo) ghi();
    }

    veMauBai();
    capNhat(false);

    return {
      huy() { ac.abort(); vung.nhin.replaceChildren(); vung.num.replaceChildren(); vung.viSao.replaceChildren(); },
      doiDa(d: DaGame) {
        da = d;
        if (d.slug === 'kim-cuong') cheDo = 'kc';
        else { cheDo = 'mau'; sac = sacDau(d); }
        veMauBai();
        capNhat(false);
      },
    };
  },
};

export default dungCu;

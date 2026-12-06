// Xưởng: thử độ cứng bằng bộ khoáng vật Mohs trên đá thô (ke-hoach.md X4; dung-cu.md mục 1, "thử độ cứng").
// Thang, khoáng chuẩn, vật thử thông dụng và cách thử theo bài thang-do-cung-mohs; độ cứng của đá lấy từ
// DaGame.thongSo.doCung. Không chấm: người dùng vạch, nhìn vết, tự khoanh độ cứng.
import type { DungCuXuong, KhaiDo, VungXuong, NguCanhXuong } from '../hop-dong.ts';
import type { DaGame } from '../../game/kiem-dinh.ts';
import { baoThay, datBaiGhi } from '../khung.ts';

// ---------- Bảng "Mười khoáng vật chuẩn" của bài ----------
const KHOANG = [
  { bac: 1, ten: 'Talc', vat: 'Móng tay vạch được' },
  { bac: 2, ten: 'Thạch cao', vat: 'Móng tay vạch được' },
  { bac: 3, ten: 'Canxit', vat: 'Đồng xu bằng đồng vạch được' },
  { bac: 4, ten: 'Fluorite', vat: 'Đinh thép, lưỡi dao vạch được' },
  { bac: 5, ten: 'Apatite', vat: 'Tấm kính, lưỡi dao thép tốt vạch được' },
  { bac: 6, ten: 'Fenspat orthoclas', vat: 'Giũa thép vạch được' },
  { bac: 7, ten: 'Thạch anh', vat: 'Vạch được kính; topaz vạch được nó' },
  { bac: 8, ten: 'Topaz', vat: 'Hợp kim vonfram cacbua vạch được' },
  { bac: 9, ten: 'Corundum', vat: 'Đá mài silic cacbua vạch được' },
  { bac: 10, ten: 'Kim cương', vat: 'Vạch được mọi vật liệu khác' },
];
type Khoang = (typeof KHOANG)[number];
/** da = khoáng vạch được đá; khoang = đá vạch được khoáng; ngang = cùng khoảng độ cứng. */
type Kq = 'da' | 'khoang' | 'ngang';
type Vet = { k: Khoang; kq: Kq; phongHoa: boolean };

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
const itChuyenDong = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function napCss(id: string, css: string) {
  if (document.getElementById(id)) return;
  const st = document.createElement('style');
  st.id = id;
  st.textContent = css;
  document.head.append(st);
}

const CSS = `
.dcg { display: grid; grid-template-rows: minmax(0, 1fr) auto; width: 100%; height: 100%; min-height: 0; }
.dcg svg { width: 100%; height: 100%; min-height: 0; display: block; touch-action: none; }
.dcg-so { margin: 0; padding: 0.45rem 0.9rem 0.7rem; font-size: 0.92rem; line-height: 1.5; color: #e4ecef; }
.dcg-so:empty { display: none; }
.dcg-so small { display: block; color: #aebcc2; font-size: 0.78rem; }
.dcg-num { display: grid; gap: 0.85rem; }
.dcg-num [hidden] { display: none !important; }
.dcg-num fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
.dcg-num legend { padding: 0; margin-bottom: 0.35rem; font-weight: 500; font-size: 0.92rem; }
.dcg-hang { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.dcg-bo { display: grid; grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr)); gap: 0.4rem; }
.dcg-bo .xg-nut { justify-content: flex-start; }
.dcg-bo b { font-weight: 500; font-variant-numeric: tabular-nums; min-width: 1.4em; }
.dcg-vach { width: 100%; justify-content: center; }
.dcg-ghi { margin: 0; font-size: 0.88rem; color: var(--phu); line-height: 1.5; }
.dcg-visao svg { width: 100%; max-width: 24rem; height: auto; display: block; }
.dcg-visao p { margin: 0.5rem 0 0; font-size: 0.9rem; line-height: 1.55; }
`;

/** Trạng thái đo (v3 PD-10): đã đo = đã vạch ít nhất một lần lên đá có số độ cứng. */
export type TrangThaiDoCung = { soVet: number; coSo: boolean };
export const khaiDoDoCung: KhaiDo<TrangThaiDoCung> = {
  trangThaiDau: { soVet: 0, coSo: true },
  thaoTacDo: (t) => ({ ...t, soVet: t.soVet + 1 }),
  daDo: (t) => t.coSo && t.soVet > 0,
};

const dungCu: DungCuXuong = {
  khaiDo: khaiDoDoCung,
  async gan(vung: VungXuong, nc: NguCanhXuong) {
    napCss('xdc-do-cung', CSS);
    const ac = new AbortController();
    const sig = { signal: ac.signal };
    let raf = 0;
    let chot = 0;

    let da: DaGame = nc.da;
    let khoang: Khoang = KHOANG[0];
    let daMai = false;
    let phongHoa = false;
    let vet: Vet[] = [];
    let cuoi: Vet | null = null;
    let dangVach = false;

    const doCung = () => da.thongSo.doCung;
    const soSanh = (k: Khoang): Kq | null => {
      const dc = doCung();
      if (!dc) return null;
      return k.bac > dc.max ? 'da' : k.bac < dc.min ? 'khoang' : 'ngang';
    };
    const tenDa = () => da.ten.toLowerCase() === da.ten ? da.ten : da.ten.charAt(0).toLowerCase() + da.ten.slice(1);

    // ----- A. Vùng nhìn -----
    const svg = s('svg', { viewBox: '0 0 360 300', role: 'img' }) as SVGSVGElement;
    const lopDa = s('g');
    const lopVet = s('g');
    const lopKhoang = s('g');
    const lopChan = s('g');
    svg.append(lopDa, lopVet, lopKhoang, lopChan,
      s('text', { x: 14, y: 292, fill: '#aebcc2', 'font-size': 10 }, 'Hình minh hoạ'));
    const soTay = h('p', { class: 'dcg-so' });
    vung.nhin.replaceChildren(h('div', { class: 'dcg' }, svg, soTay));

    // Mặt thử (mặt vỡ phẳng) nằm trong khung x 110–270, y 130–190.
    const Y_VET = (i: number) => 140 + (i % 5) * 11;

    function veDa() {
      lopDa.replaceChildren();
      const fill = da.mau;
      const coSo = !!doCung();
      if (daMai) {
        // Đá đã mài: giác ngửa.
        const cx = 180, cy = 150, r = 82;
        const p8 = (rr: number) => Array.from({ length: 8 }, (_, i) => {
          const a = (Math.PI / 4) * i + Math.PI / 8;
          return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * 0.8 * Math.sin(a)).toFixed(1)}`;
        }).join(' ');
        lopDa.append(
          s('polygon', { points: p8(r), fill, stroke: 'rgba(255,255,255,0.6)' }),
          s('polygon', { points: p8(r * 0.55), fill: 'rgba(255,255,255,0.18)', stroke: 'rgba(255,255,255,0.6)' }),
        );
      } else {
        lopDa.append(
          s('polygon', { points: '70,170 96,108 160,84 236,92 292,128 300,186 250,226 150,232 88,214', fill, stroke: 'rgba(0,0,0,0.45)', 'stroke-width': 1.5 }),
          s('polygon', { points: '96,108 160,84 236,92 200,120 130,128', fill: 'rgba(255,255,255,0.16)' }),
          s('polygon', { points: '250,226 300,186 292,128 276,190', fill: 'rgba(0,0,0,0.22)' }),
          s('polygon', { points: '88,214 70,170 110,196', fill: 'rgba(0,0,0,0.18)' }),
        );
        // Mặt thử
        if (phongHoa) {
          lopDa.append(
            s('path', { d: 'M108 132 Q130 124 150 134 T190 132 T232 136 T272 130 L276 196 Q250 204 228 196 T186 200 T146 194 T108 198 Z', fill: 'rgba(120,100,80,0.35)', stroke: 'rgba(255,255,255,0.35)' }),
            s('path', { d: 'M116 150 q12 -6 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 M116 172 q12 -6 24 0 t24 0 t24 0 t24 0 t24 0 t24 0', fill: 'none', stroke: 'rgba(255,255,255,0.25)' }),
          );
        } else {
          lopDa.append(s('polygon', { points: '108,132 272,130 276,196 108,198', fill: 'rgba(255,255,255,0.22)', stroke: 'rgba(255,255,255,0.5)' }));
        }
        lopDa.append(s('text', { x: 190, y: 214, 'text-anchor': 'middle', 'font-size': 10, fill: 'rgba(255,255,255,0.8)' }, phongHoa ? 'mặt phong hoá' : 'mặt vỡ mới, phẳng'));
      }
      lopDa.setAttribute('opacity', coSo ? '1' : '0.4');
    }

    function veVet() {
      lopVet.replaceChildren();
      if (daMai) return;
      vet.forEach((v, i) => {
        if (v.kq === 'khoang') return; // vết nằm trên khoáng, không trên đá
        const y = Y_VET(i);
        const mo = v.kq === 'ngang' ? 0.45 : 0.95;
        lopVet.append(
          s('path', { d: `M122 ${y} l40 1.5 l36 -1 l40 1.8 l24 -0.8`, fill: 'none', stroke: '#fff', 'stroke-width': v.kq === 'ngang' ? 1 : 2, opacity: mo, 'stroke-linecap': 'round' }),
          s('text', { x: 268, y: y + 3.5, 'font-size': 9, fill: '#fff', opacity: mo }, String(v.k.bac)),
        );
      });
    }

    function veKhoang(dx = 0, dy = 0) {
      lopKhoang.replaceChildren();
      const x = 292 + dx, y = 112 + dy;
      const g = s('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(28)` });
      g.append(
        s('polygon', { points: '0,0 -14,-34 -10,-86 10,-86 14,-34', fill: '#d6dcdf', stroke: '#6d7c84', 'stroke-width': 1.2 }),
        s('polygon', { points: '0,0 -14,-34 0,-30', fill: '#b9c3c7' }),
        s('text', { x: 0, y: -50, 'text-anchor': 'middle', 'font-size': 14, fill: '#13212a' }, String(khoang.bac)),
      );
      // Mũi khoáng bị đá vạch: vết ngang trên khoáng.
      if (vet.some((v) => v.k === khoang && v.kq === 'khoang')) {
        g.append(s('path', { d: 'M-9 -20 l18 -2 M-11 -27 l20 -1.5', stroke: '#52646b', 'stroke-width': 1.4 }));
      }
      lopKhoang.append(g);
    }

    function veChan() {
      lopChan.replaceChildren();
      const lyDo = !doCung() ? `Bài chưa ghi độ cứng cho ${da.ten}` : daMai ? 'Không làm trên đá đã mài' : '';
      if (!lyDo) return;
      lopChan.append(
        s('rect', { x: 40, y: 250, width: 280, height: 30, rx: 6, fill: 'rgba(12,18,22,0.85)' }),
        s('text', { x: 180, y: 270, 'text-anchor': 'middle', 'font-size': 13, fill: '#fff' }, lyDo),
      );
    }

    // ----- B. Núm -----
    const nutKhoang = KHOANG.map((k) => {
      const b = h('button', { type: 'button', class: 'xg-nut xg-nut-nho' }, h('b', {}, String(k.bac)), k.ten);
      b.addEventListener('click', () => { khoang = k; capNhat(); }, sig);
      return b;
    });
    const nutVach = h('button', { type: 'button', class: 'xg-nut dcg-vach' });
    nutVach.addEventListener('click', vach, sig);
    const nutTho = h('button', { type: 'button', class: 'xg-nut xg-nut-nho' }, 'Đá thô');
    const nutMai = h('button', { type: 'button', class: 'xg-nut xg-nut-nho' }, 'Đá đã mài');
    nutTho.addEventListener('click', () => { daMai = false; capNhat(); }, sig);
    nutMai.addEventListener('click', () => { daMai = true; capNhat(); }, sig);
    const nutMoi = h('button', { type: 'button', class: 'xg-nut xg-nut-nho' }, 'Mặt vỡ mới, phẳng');
    const nutPh = h('button', { type: 'button', class: 'xg-nut xg-nut-nho' }, 'Mặt phong hoá');
    nutMoi.addEventListener('click', () => { phongHoa = false; capNhat(); }, sig);
    nutPh.addEventListener('click', () => { phongHoa = true; capNhat(); }, sig);
    const nutLau = h('button', { type: 'button', class: 'xg-nut xg-nut-nho' }, 'Lau vết');
    nutLau.addEventListener('click', () => { vet = []; cuoi = null; capNhat(); }, sig);
    const ghiThieu = h('p', { class: 'dcg-ghi' });
    vung.num.replaceChildren(h('div', { class: 'dcg-num' },
      ghiThieu,
      h('fieldset', {}, h('legend', {}, 'Bộ khoáng Mohs'), h('div', { class: 'dcg-bo' }, ...nutKhoang)),
      nutVach,
      h('fieldset', {}, h('legend', {}, 'Mẫu thử'), h('div', { class: 'dcg-hang' }, nutTho, nutMai)),
      h('fieldset', {}, h('legend', {}, 'Mặt thử'), h('div', { class: 'dcg-hang' }, nutMoi, nutPh)),
      h('div', { class: 'dcg-hang' }, nutLau),
      h('p', { class: 'dcg-ghi' }, 'Phép thử phá huỷ bề mặt: chỉ làm trên đá thô, không làm trên đá đã mài.'),
    ));

    // Kéo khoáng qua mặt đá cũng là vạch.
    let batDau: number | null = null;
    svg.addEventListener('pointerdown', (e) => { batDau = e.clientX; svg.setPointerCapture(e.pointerId); }, sig);
    svg.addEventListener('pointerup', (e) => {
      if (batDau != null && Math.abs(e.clientX - batDau) > 40) vach();
      batDau = null;
    }, sig);
    svg.addEventListener('pointercancel', () => { batDau = null; }, sig);

    // ----- C. Vì sao -----
    const visao = h('div', { class: 'dcg-visao' });
    vung.viSao.replaceChildren(visao);

    function veViSao() {
      const t = s('svg', { viewBox: '0 0 320 96', role: 'img', 'aria-label': 'Thang Mohs 1 đến 10, khoảng độ cứng bài ghi và các khoáng đã vạch' });
      const x = (b: number) => 18 + (b - 1) * 31.5;
      const dc = doCung();
      if (dc) {
        t.append(s('rect', { x: x(dc.min) - 5, y: 44, width: Math.max(10, x(dc.max) - x(dc.min) + 10), height: 16, rx: 8, fill: da.mau, stroke: '#13212a', 'stroke-width': 1 }));
      }
      t.append(s('line', { x1: x(1), y1: 52, x2: x(10), y2: 52, stroke: '#52646b', 'stroke-width': 1.5 }));
      for (const k of KHOANG) {
        t.append(
          s('line', { x1: x(k.bac), y1: 48, x2: x(k.bac), y2: 56, stroke: '#52646b' }),
          s('text', { x: x(k.bac), y: 74, 'text-anchor': 'middle', 'font-size': 11, fill: k === khoang ? '#0e6b5b' : '#13212a', 'font-weight': k === khoang ? 600 : 400 }, String(k.bac)),
        );
        const v = [...vet].reverse().find((w) => w.k === k);
        if (v) {
          const cx = x(k.bac);
          if (v.kq === 'da') t.append(s('polygon', { points: `${cx - 6},22 ${cx + 6},22 ${cx},34`, fill: '#13212a' }));
          else if (v.kq === 'khoang') t.append(s('circle', { cx, cy: 27, r: 5.5, fill: '#fff', stroke: '#13212a', 'stroke-width': 1.5 }));
          else t.append(s('circle', { cx, cy: 27, r: 5.5, fill: '#c5cfcb', stroke: '#13212a', 'stroke-width': 1, 'stroke-dasharray': '2 2' }));
        }
      }
      t.append(
        s('polygon', { points: '18,88 24,82 24,94', fill: '#52646b' }),
        s('text', { x: 30, y: 92, 'font-size': 9.5, fill: '#52646b' }, 'mềm'),
        s('text', { x: 302, y: 92, 'text-anchor': 'end', 'font-size': 9.5, fill: '#52646b' }, 'cứng'),
      );
      const chuGiai = h('p', { class: 'dcg-ghi' }, 'Tam giác đặc: khoáng để lại vết trên đá. Vòng trắng: đá vạch được khoáng. Vòng nét đứt: cùng khoảng, khó làm trầy nhau.');
      const p = h('p', {},
        `${khoang.ten} (${khoang.bac}): ${khoang.vat.charAt(0).toLowerCase()}${khoang.vat.slice(1)}. `,
        'Mỗi khoáng vạch được những khoáng đứng dưới nó. Độ cứng của đá nằm giữa khoáng cao nhất không để vết và khoáng thấp nhất để vết. Thang chỉ là thứ tự, không chia đều: kim cương (10) cứng hơn corundum (9) nhiều lần.',
      );
      const ds = [p];
      if (dc) ds.unshift(h('p', { class: 'dcg-ghi', style: 'margin:0 0 0.3rem' }, `Dải màu: độ cứng bài ghi cho ${da.ten}, ${dc.goc}.`));
      visao.replaceChildren(...ds.slice(0, 1), t, chuGiai, ...ds.slice(1),
        h('p', { class: 'dcg-ghi' }, 'Cách thử theo bài: bắt đầu bằng vật thử mềm rồi tăng dần; chỉ vạch đầu nhọn lên mặt vỡ mới và phẳng.'));
    }

    // ----- Mô tả, cập nhật -----
    function moTa(): string {
      const dc = doCung();
      if (!dc) return `Bài chưa ghi độ cứng cho ${da.ten}.`;
      if (daMai) return 'Không làm trên đá đã mài: phép thử phá huỷ bề mặt. Chọn đá thô.';
      if (!cuoi) return `${da.ten}, đá thô. Cầm ${khoang.ten.toLowerCase()} (${khoang.bac}), chưa vạch.`;
      const k = cuoi.k;
      let t = cuoi.kq === 'da'
        ? `${k.ten} (${k.bac}) để lại vết xước trên ${tenDa()}: đá mềm hơn ${k.bac}.`
        : cuoi.kq === 'khoang'
          ? `${k.ten} (${k.bac}) không làm trầy ${tenDa()}; đá vạch được mũi khoáng: đá cứng hơn ${k.bac}.`
          : `${k.ten} (${k.bac}) nằm trong khoảng độ cứng của ${tenDa()}: khó làm trầy nhau, có thể chỉ để lại vết xước nhỏ.`;
      if (cuoi.phongHoa) t += ' Mặt phong hoá cho kết quả thấp hơn thực tế.';
      return t;
    }

    let thayCu = '';
    function capNhat() {
      const dc = doCung();
      nutKhoang.forEach((b, i) => b.setAttribute('aria-pressed', String(KHOANG[i] === khoang)));
      nutTho.setAttribute('aria-pressed', String(!daMai));
      nutMai.setAttribute('aria-pressed', String(daMai));
      nutMoi.setAttribute('aria-pressed', String(!phongHoa));
      nutPh.setAttribute('aria-pressed', String(phongHoa));
      nutMoi.disabled = nutPh.disabled = daMai;
      nutVach.textContent = `Vạch ${khoang.ten.toLowerCase()} lên đá`;
      nutVach.disabled = !dc || daMai || dangVach;
      nutLau.hidden = vet.length === 0;
      ghiThieu.textContent = dc ? '' : `Bài chưa ghi độ cứng cho ${da.ten}.`;
      ghiThieu.hidden = !!dc;
      veDa();
      veVet();
      if (!dangVach) veKhoang();
      veChan();
      const t = moTa();
      soTay.replaceChildren();
      const ghiChu = dc?.ghiChu ?? [];
      if (dc && ghiChu.length) datBaiGhi(vung.num, `${ghiChu.join('; ')}.`);
      else vung.num.querySelector(':scope > .xg-bai-ghi')?.remove();
      if (cuoi && vet.length === 1 && cuoi.kq === 'da' && cuoi.k.bac > 1) soTay.append(h('small', {}, 'Bài khuyên bắt đầu bằng vật thử mềm rồi tăng dần.'));
      veViSao();
      if (t !== thayCu) { thayCu = t; baoThay(vung.nhin, t); }
    }

    function vach() {
      const kq = soSanh(khoang);
      if (!kq || daMai || dangVach) return;
      const v: Vet = { k: khoang, kq, phongHoa };
      let daXong = false;
      const xong = () => {
        cancelAnimationFrame(raf);
        clearTimeout(chot);
        if (daXong) return;
        daXong = true;
        dangVach = false;
        vet.push(v);
        if (vet.length > 10) vet.shift();
        cuoi = v;
        capNhat();
        const chu = kq === 'da' ? 'có vết trên đá' : kq === 'khoang' ? 'đá vạch được khoáng' : 'cùng khoảng, khó trầy';
        nc.baoTrangThai({ soVet: vet.length, coSo: !!doCung() } satisfies TrangThaiDoCung,
          `${khoang.ten} (${khoang.bac}): ${chu}${phongHoa ? ', mặt phong hoá' : ''}`);
      };
      if (itChuyenDong()) { xong(); return; }
      // Hoạt cảnh chỉ khi người dùng bấm hoặc kéo: mũi khoáng chạy qua mặt thử.
      dangVach = true;
      nutVach.disabled = true;
      const y = Y_VET(vet.length);
      const t0 = performance.now(), dai = 520;
      const buoc = (t: number) => {
        const p = Math.min(1, (t - t0) / dai);
        const q = p < 0.25 ? p / 0.25 : (p - 0.25) / 0.75;
        const dx = p < 0.25 ? (122 - 292) * q : (122 - 292) + 140 * q;
        const dy = p < 0.25 ? (y - 112) * q : y - 112;
        veKhoang(dx, dy);
        if (p < 1) raf = requestAnimationFrame(buoc); else xong();
      };
      raf = requestAnimationFrame(buoc);
      // Tab ẩn thì rAF dừng: chốt bằng hẹn giờ để nút Vạch không bị khoá.
      chot = window.setTimeout(xong, dai + 200);
    }

    capNhat();

    return {
      huy() { cancelAnimationFrame(raf); clearTimeout(chot); ac.abort(); vung.nhin.replaceChildren(); vung.num.replaceChildren(); vung.viSao.replaceChildren(); },
      doiDa(d: DaGame) {
        cancelAnimationFrame(raf);
        clearTimeout(chot);
        dangVach = false;
        da = d;
        vet = [];
        cuoi = null;
        capNhat();
      },
    };
  },
};

export default dungCu;

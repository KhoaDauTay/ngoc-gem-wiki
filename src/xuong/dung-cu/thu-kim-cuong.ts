// Xưởng: bút thử nhiệt và bút thử điện (ke-hoach.md X4, dung-cu.md 3.11).
// Chỉ các đá bài may-thu-kim-cuong có ghi kết quả; kết quả là chữ của bài (bảng "Tóm tắt"), không có số dẫn nhiệt.
// Không chấm điểm: người dùng chạm bút, đọc đèn báo, tự so.
// "So với…" (bàn đôi, trang dụng cụ): hai viên trên giá, một lần chạm bút vào cả hai; mỗi viên chọn trong các viên
// bài ghi cho đá đó (moissanite có viên dẫn điện và viên không dẫn), không so hộ hai viên.
import type { DungCuXuong, KhaiDo, VungXuong, NguCanhXuong } from '../hop-dong.ts';
import type { DaGame } from '../../game/kiem-dinh.ts';
import { baoThay, datBaiGhi } from '../khung.ts';

// ---------- Dữ liệu theo bài may-thu-kim-cuong ----------
type KqNhiet = 'kim-cuong' | 'khong';
/** dan = dẫn điện; khong = không dẫn; tuy = bài ghi "tuỳ viên"; null = bài chưa ghi. */
type KqDien = 'dan' | 'khong' | 'tuy' | null;
export type MauThu = {
  id: string;
  ten: string;
  /** Tên ngắn của viên khi đá đã rõ (ô chọn viên ở chế độ hai đá). */
  vien?: string;
  /** Màu vẽ (minh hoạ). */
  mau: string;
  nhiet: KqNhiet;
  dien: KqDien;
  /** Chữ thêm cho đèn điện, theo bài; hiện trong khối "Bài viết ghi gì" (gập sẵn). */
  dienGhi?: string;
  /** Bước tiếp theo bài ghi. */
  tiep: string;
  /** slug trang đá của viên (chọn sẵn khi trang mở với ?da=, và các viên của một đá ở chế độ hai đá). */
  slug?: string;
  /** Có viên loé lam khi thử điện trong phòng tối (bài: kim cương IIb). */
  loe?: boolean;
};

export const KHAY: readonly MauThu[] = [
  { id: 'kc', ten: 'Kim cương tự nhiên không màu', vien: 'Tự nhiên, không màu', mau: '#eef3f5', nhiet: 'kim-cuong', dien: 'khong',
    dienGhi: 'Phần lớn kim cương gần không màu không dẫn điện.', tiep: 'Máy sàng lọc báo “pass”.', slug: 'kim-cuong' },
  { id: 'kc-iib', ten: 'Kim cương tự nhiên lam, loại IIb', vien: 'Tự nhiên, lam (IIb)', mau: '#7f9cc0', nhiet: 'kim-cuong', dien: 'dan',
    dienGhi: 'Bo làm kim cương loại IIb dẫn điện, cả tự nhiên lẫn tổng hợp.', tiep: 'Kim cương lam dẫn điện cần gửi lab.', loe: true, slug: 'kim-cuong' },
  { id: 'kc-th', ten: 'Kim cương tổng hợp không màu', mau: '#f1f4f2', nhiet: 'kim-cuong', dien: 'tuy',
    dienGhi: 'Tuỳ viên: viên loại IIa không dẫn; bút có bắt được lượng bo rất nhỏ hay không thì bài chưa có nguồn.',
    tiep: 'Máy sàng lọc báo “refer”, gửi lab.' },
  { id: 'mo-dan', ten: 'Moissanite tổng hợp (viên dẫn điện)', vien: 'Viên dẫn điện', mau: '#e9f0ec', nhiet: 'kim-cuong', dien: 'dan',
    dienGhi: 'Moissanite là chất bán dẫn: 13 trong 23 viên bài nhắc dẫn điện.', tiep: 'Soi cạnh giác nhân đôi hoặc đo tỷ trọng.', slug: 'moissanite' },
  { id: 'mo-khong', ten: 'Moissanite tổng hợp (viên không dẫn)', vien: 'Viên không dẫn', mau: '#e9f0ec', nhiet: 'kim-cuong', dien: 'khong',
    dienGhi: '10 trong 23 viên bài nhắc không dẫn điện: bút không kêu chưa loại được moissanite.', tiep: 'Soi cạnh giác nhân đôi hoặc đo tỷ trọng.', slug: 'moissanite' },
  { id: 'cz', ten: 'Cubic zirconia', mau: '#f4f4f6', nhiet: 'khong', dien: null, tiep: 'Xem bài Đá mô phỏng.', slug: 'cubic-zirconia' },
  { id: 'tt', ten: 'Thuỷ tinh', mau: '#e6eef0', nhiet: 'khong', dien: null, tiep: 'Xem bài Đá mô phỏng.' },
];

export type CheDo = 'nhiet' | 'dien';

/** Các viên trên khay thuộc trang đá `slug` (thứ tự khay). Rỗng = bài chưa ghi kết quả bút thử cho đá đó. */
export const vienCuaDa = (slug: string): MauThu[] => KHAY.filter((m) => m.slug === slug);

/** Kết quả ngắn của một lần chạm, đúng chữ của bảng bài. */
export function ketQuaBut(m: MauThu, cheDo: CheDo): string {
  if (cheDo === 'nhiet') return m.nhiet === 'kim-cuong' ? 'báo kim cương' : 'không phải kim cương';
  return m.dien === 'dan' ? 'dẫn điện' : m.dien === 'khong' ? 'không dẫn' : m.dien === 'tuy' ? 'tuỳ viên' : 'bài chưa ghi';
}

/** Trạng thái đo (v3 PD-10): đã đo = đã chạm bút vào một viên trên khay. */
export type TrangThaiThuKc = { coMau: boolean; daCham: boolean };
export const khaiDoThuKc: KhaiDo<TrangThaiThuKc> = {
  trangThaiDau: { coMau: true, daCham: false },
  thaoTacDo: (t) => ({ ...t, daCham: true }),
  daDo: (t) => t.coMau && t.daCham,
};
const thuong = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
const DEN_NHIET = 6; // số ô đèn vẽ trên bảng báo (hình, không phải số đo)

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
.tkc { display: grid; grid-template-rows: minmax(0, 1fr) auto; width: 100%; height: 100%; min-height: 0; }
.tkc svg { width: 100%; height: 100%; min-height: 0; display: block; }
.tkc-but { transition: transform 280ms ease-out; }
.tkc-o { transition: fill 120ms linear; }
.tkc-so { margin: 0; padding: 0.5rem 0.9rem 0.7rem; font-size: 0.92rem; line-height: 1.5; color: #e4ecef; }
.tkc-so:empty { display: none; }
.tkc-so small { display: block; color: #aebcc2; font-size: 0.78rem; }
.tkc-num { display: grid; gap: 0.85rem; }
.tkc-num [hidden] { display: none !important; }
.tkc-num fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
.tkc-num legend { padding: 0; margin-bottom: 0.35rem; font-weight: 500; font-size: 0.92rem; }
.tkc-hang { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.tkc-khay .xg-nut { flex: 1 1 13rem; justify-content: flex-start; }
.tkc-cham { width: 100%; justify-content: center; }
.tkc-ghi { margin: 0; font-size: 0.88rem; color: var(--phu); line-height: 1.5; }
.tkc-bang { width: 100%; border-collapse: collapse; font-size: 0.86rem; line-height: 1.4; }
.tkc-bang caption { text-align: left; font-weight: 500; font-size: 0.92rem; margin-bottom: 0.3rem; }
.tkc-bang th, .tkc-bang td { text-align: left; padding: 0.3rem 0.4rem 0.3rem 0; border-top: 1px solid var(--ke); vertical-align: top; }
.tkc-bang thead th { font-weight: 500; color: var(--phu); border-top: 0; }
.tkc-visao svg { width: 100%; max-width: 22rem; height: auto; display: block; }
.tkc-visao p { margin: 0.4rem 0 0; font-size: 0.9rem; line-height: 1.55; }
.tkc-visao a { font-weight: 500; }
@media (prefers-reduced-motion: reduce) { .tkc-but, .tkc-o { transition: none; } }
`;

/** Một viên trên giá kèm bút riêng (vẽ ở toạ độ gốc tâm x = 180, rồi dời/thu nhỏ bằng transform). */
type Cum = { g: SVGElement; daNhom: SVGElement; but: SVGElement; loe: SVGElement; nhan: SVGElement };
function taoCum(): Cum {
  const but = s('g', { class: 'tkc-but' });
  but.append(
    s('rect', { x: 166, y: -20, width: 28, height: 118, rx: 6, fill: '#55636b', stroke: '#8b9aa1', 'stroke-width': 1 }),
    s('rect', { x: 170, y: 20, width: 20, height: 50, rx: 3, fill: '#3b4850' }),
    s('polygon', { points: '172,96 188,96 182,116 178,116', fill: '#c9d2d6' }),
  );
  const daNhom = s('g');
  const loe = s('circle', { cx: 180, cy: 118, r: 22, fill: '#7fb4ff', opacity: 0 });
  const nhan = s('text', { x: 180, y: 216, 'text-anchor': 'middle', fill: '#e4ecef', 'font-size': 15 }, '');
  const g = s('g', {}, daNhom, loe, but, nhan);
  return { g, daNhom, but, loe, nhan };
}
function veVien(c: Cum, mau: MauThu | null) {
  c.daNhom.replaceChildren();
  const fill = mau?.mau ?? '#4a5961';
  const net = mau ? 'rgba(255,255,255,0.75)' : '#6d7c84';
  // Nhìn ngang: mặt bàn ở trên, chóp đáy xuống giá đỡ.
  c.daNhom.append(
    s('polygon', { points: '152,118 208,118 236,136 124,136', fill, stroke: net, 'stroke-width': 1 }),
    s('polygon', { points: '124,136 236,136 180,192', fill, stroke: net, 'stroke-width': 1, opacity: 0.92 }),
    s('path', { d: 'M152 118 L140 136 L180 192 L220 136 L208 118 M166 118 L160 136 L180 192 L200 136 L194 118', fill: 'none', stroke: net, 'stroke-width': 0.7, opacity: 0.7 }),
    s('rect', { x: 164, y: 186, width: 32, height: 10, rx: 2, fill: '#8b9aa1' }),
  );
  if (!mau) c.daNhom.setAttribute('opacity', '0.4'); else c.daNhom.removeAttribute('opacity');
}
const datBut = (c: Cum, xuong: boolean) => c.but.setAttribute('transform', xuong ? 'translate(0 2)' : 'translate(0 -34)');

// ---------- Dụng cụ ----------
const dungCu: DungCuXuong = {
  khaiDo: khaiDoThuKc,
  async gan(vung: VungXuong, nc: NguCanhXuong) {
    napCss('xdc-thu-kim-cuong', CSS);
    const ac = new AbortController();
    const hen: number[] = [];
    const xoaHen = () => { while (hen.length) clearTimeout(hen.pop()); };

    const timTheoDa = (d: DaGame) => vienCuaDa(d.slug)[0] ?? null;
    let da = nc.da;
    let so: DaGame | null = nc.so ?? null;
    let mau: MauThu | null = timTheoDa(da);
    /** Viên của đá so (chế độ hai đá). */
    let mauSo: MauThu | null = so ? timTheoDa(so) : null;
    let cheDo: CheDo = 'nhiet';
    let toi = false;
    let daCham = false;
    const daThu = new Map<string, { nhiet?: string; dien?: string }>();
    /** Các viên đang trên giá: một viên, hay hai viên khi "So với…". */
    const dangDat = (): { d: DaGame; m: MauThu | null }[] => (so ? [{ d: da, m: mau }, { d: so, m: mauSo }] : [{ d: da, m: mau }]);
    const coDuViens = () => dangDat().every((x) => x.m);

    // ----- A. Vùng nhìn -----
    const cumA = taoCum();
    const cumB = taoCum();
    const nenToi = s('rect', { x: 0, y: 0, width: 360, height: 240, fill: '#0c1216', opacity: 0 });
    const bangDen = s('g');
    const nhanBang = s('text', { x: 303, y: 22, 'text-anchor': 'middle', fill: '#aebcc2', 'font-size': 11 }, 'Đèn báo');
    const svg = s('svg', { viewBox: '0 0 360 240', role: 'img', 'aria-label': 'Bút thử chạm mặt bàn viên đá; bảng đèn báo bên phải' },
      nenToi,
      s('rect', { x: 20, y: 196, width: 236, height: 6, rx: 3, fill: '#6d7c84' }),
      s('rect', { x: 272, y: 12, width: 62, height: 172, rx: 8, fill: '#1e2a33', stroke: '#6d7c84' }),
      nhanBang, bangDen, cumA.g, cumB.g,
      s('text', { x: 20, y: 228, fill: '#aebcc2', 'font-size': 10 }, 'Hình minh hoạ'),
    );
    const soTay = h('p', { class: 'tkc-so' });
    const goc = h('div', { class: 'tkc' }, svg, soTay);
    vung.nhin.replaceChildren(goc);

    /** Đặt chỗ hai cụm: một viên ở giữa giá, hai viên thu nhỏ hai bên. */
    function datCho() {
      if (!so) {
        cumA.g.removeAttribute('transform');
        cumB.g.setAttribute('display', 'none');
        cumA.nhan.textContent = '';
        return;
      }
      const t = 0.62;
      const dich = (cx: number) => `translate(${(cx - 180 * t).toFixed(1)} ${(196 * (1 - t)).toFixed(1)}) scale(${t})`;
      cumA.g.setAttribute('transform', dich(82));
      cumB.g.setAttribute('transform', dich(200));
      cumB.g.removeAttribute('display');
      cumA.nhan.textContent = '1';
      cumB.nhan.textContent = '2';
    }

    /** Vẽ bảng đèn. soO[i] = số ô sáng của viên i (bút nhiệt); dien[i] = kết quả bút điện của viên i, 'tat' = chưa chạm. */
    function veDen(soO: number[], dien: (KqDien | 'tat')[]) {
      bangDen.replaceChildren();
      const hai = !!so;
      if (cheDo === 'nhiet') {
        const cot = hai ? [{ x: 279, w: 20 }, { x: 307, w: 20 }] : [{ x: 286, w: 34 }];
        cot.forEach((c, k) => {
          for (let i = 0; i < DEN_NHIET; i++) {
            bangDen.append(s('rect', { class: 'tkc-o', x: c.x, y: 150 - i * 18, width: c.w, height: 13, rx: 2,
              fill: i < (soO[k] ?? 0) ? '#f2c14e' : '#3a4750', stroke: '#6d7c84', 'stroke-width': 1 }));
          }
          if (hai) bangDen.append(s('text', { x: c.x + c.w / 2, y: 178, 'text-anchor': 'middle', fill: '#aebcc2', 'font-size': 11 }, String(k + 1)));
        });
        bangDen.append(
          s('text', { x: 303, y: 46, 'text-anchor': 'middle', fill: '#e4ecef', 'font-size': 11 }, 'kim cương'),
          s('line', { x1: 280, y1: 52, x2: 326, y2: 52, stroke: '#8b9aa1', 'stroke-dasharray': '3 3' }),
        );
        return;
      }
      const den = hai ? [{ cy: 72 }, { cy: 128 }] : [{ cy: 110 }];
      den.forEach((c, k) => {
        const kq = dien[k] ?? 'tat';
        const tron = s('circle', { cx: hai ? 310 : 303, cy: c.cy, r: hai ? 12 : 14, fill: kq === 'dan' ? '#f06a4f' : '#3a4750', stroke: '#6d7c84', 'stroke-width': 1.5 });
        if (kq === 'tuy' || kq === null) tron.setAttribute('stroke-dasharray', '3 3');
        bangDen.append(tron);
        if (kq === 'tuy' || kq === null) bangDen.append(s('text', { x: hai ? 310 : 303, y: c.cy + 5, 'text-anchor': 'middle', fill: '#e4ecef', 'font-size': 14 }, '?'));
        if (hai) bangDen.append(s('text', { x: 286, y: c.cy + 4, 'text-anchor': 'middle', fill: '#aebcc2', 'font-size': 11 }, String(k + 1)));
      });
      bangDen.append(s('text', { x: 303, y: hai ? 166 : 145, 'text-anchor': 'middle', fill: '#e4ecef', 'font-size': 11 }, 'dẫn điện'));
    }

    // ----- B. Núm -----
    const nutCheDo = (cd: CheDo, chu: string) => {
      const b = h('button', { type: 'button', class: 'xg-nut', 'aria-pressed': 'false', 'data-cd': cd }, chu);
      b.addEventListener('click', () => { cheDo = cd; daCham = false; capNhat(); }, { signal: ac.signal });
      return b;
    };
    const nutNhiet = nutCheDo('nhiet', 'Đầu dò nhiệt');
    const nutDien = nutCheDo('dien', 'Đầu dò điện');
    const nutKhay = KHAY.map((m) => {
      const b = h('button', { type: 'button', class: 'xg-nut', 'aria-pressed': 'false' }, m.ten);
      b.addEventListener('click', () => { mau = m; daCham = false; capNhat(); }, { signal: ac.signal });
      return b;
    });
    const ghiDa = h('p', { class: 'tkc-ghi' });
    const khay = h('fieldset', { class: 'tkc-khay' }, h('legend', {}, 'Đá trên khay'), ghiDa, h('div', { class: 'tkc-hang' }, ...nutKhay));
    // Chế độ hai đá: mỗi đá một nhóm chọn viên (chỉ các viên bài ghi cho đá đó).
    const chonHai = h('div', { class: 'tkc-num' });
    const nutCham = h('button', { type: 'button', class: 'xg-nut tkc-cham' }, 'Chạm bút vào đá');
    nutCham.addEventListener('click', cham, { signal: ac.signal });
    const nutToi = h('button', { type: 'button', class: 'xg-nut xg-nut-nho', 'aria-pressed': 'false' }, 'Tắt đèn phòng');
    nutToi.addEventListener('click', () => { toi = !toi; capNhat(); }, { signal: ac.signal });
    const thanBang = h('tbody');
    const bang = h('table', { class: 'tkc-bang' },
      h('caption', {}, 'Bạn đã chạm'),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Đá'), h('th', { scope: 'col' }, 'Bút nhiệt'), h('th', { scope: 'col' }, 'Bút điện'))),
      thanBang,
    );
    bang.hidden = true;
    vung.num.replaceChildren(h('div', { class: 'tkc-num' },
      h('fieldset', {}, h('legend', {}, 'Đầu dò'), h('div', { class: 'tkc-hang' }, nutNhiet, nutDien)),
      khay,
      chonHai,
      nutCham,
      h('div', { class: 'tkc-hang' }, nutToi),
      bang,
    ));

    function veChonHai() {
      chonHai.replaceChildren();
      if (!so) return;
      const cap: [DaGame, MauThu | null, (m: MauThu) => void][] = [
        [da, mau, (m) => { mau = m; }],
        [so, mauSo, (m) => { mauSo = m; }],
      ];
      cap.forEach(([d, dangChon, dat], k) => {
        const ds = vienCuaDa(d.slug);
        const fs = h('fieldset', {}, h('legend', {}, `${k + 1}. ${d.ten}`));
        if (!ds.length) fs.append(h('p', { class: 'tkc-ghi' }, `Bài Máy thử kim cương chưa ghi kết quả bút thử cho ${d.ten}.`));
        else if (ds.length === 1) fs.append(h('p', { class: 'tkc-ghi' }, ds[0].ten));
        else {
          const hang = h('div', { class: 'tkc-hang' });
          for (const m of ds) {
            const b = h('button', { type: 'button', class: 'xg-nut xg-nut-nho', 'aria-pressed': String(m === dangChon) }, m.vien ?? m.ten);
            b.addEventListener('click', () => { dat(m); daCham = false; capNhat(); }, { signal: ac.signal });
            hang.append(b);
          }
          fs.append(hang);
        }
        chonHai.append(fs);
      });
    }

    // ----- C. Vì sao -----
    const visaoSvg = s('svg', { viewBox: '0 0 300 150', role: 'img' });
    const visaoChu = h('p');
    vung.viSao.replaceChildren(h('div', { class: 'tkc-visao' }, visaoSvg, visaoChu));

    function veViSao() {
      visaoSvg.replaceChildren();
      const net = '#13212a';
      // Hai đá: hình vẽ theo viên 1, chữ ghi riêng từng viên.
      const m = mau;
      visaoSvg.append(
        s('rect', { x: 135, y: 4, width: 30, height: 40, rx: 4, fill: '#c5cfcb', stroke: net }),
        s('polygon', { points: '140,44 160,44 152,62 148,62', fill: '#c5cfcb', stroke: net }),
        s('polygon', { points: '95,64 205,64 230,82 70,82', fill: m?.mau ?? '#f2f4f1', stroke: net }),
        s('polygon', { points: '70,82 230,82 150,140', fill: m?.mau ?? '#f2f4f1', stroke: net }),
      );
      const conDuoc = daCham && !!m;
      if (cheDo === 'nhiet') {
        visaoSvg.setAttribute('aria-label', 'Sơ đồ: nhiệt từ mũi bút đi vào đá');
        visaoSvg.append(s('circle', { cx: 150, cy: 58, r: 7, fill: '#f2a03d' }));
        const nhanh = conDuoc && m!.nhiet === 'kim-cuong';
        const huong = nhanh ? [[-60, 40], [-30, 55], [0, 62], [30, 55], [60, 40]] : [[-14, 18], [0, 22], [14, 18]];
        if (conDuoc) {
          for (const [dx, dy] of huong) {
            visaoSvg.append(s('line', { x1: 150, y1: 66, x2: 150 + dx, y2: 66 + dy, stroke: '#d9822b', 'stroke-width': nhanh ? 3 : 2, 'stroke-linecap': 'round' }));
          }
        }
        visaoChu.textContent = !conDuoc || so
          ? 'Mũi bút nóng. Chạm vào đá, bút đo nhiệt thoát khỏi mũi nhanh hay chậm: nhanh thì bút báo kim cương.'
          : nhanh
            ? 'Nhiệt thoát khỏi mũi bút nhanh: bút báo kim cương.'
            : 'Nhiệt thoát chậm: bút báo không phải kim cương.';
      } else {
        visaoSvg.setAttribute('aria-label', 'Sơ đồ: mạch điện qua mũi bút, viên đá và giá đỡ');
        const dan = conDuoc && m!.dien === 'dan';
        const kin = dan ? '#d9532f' : '#8b9aa1';
        visaoSvg.append(
          s('path', { d: 'M150 4 L150 0 L260 0 L260 140 L150 140', fill: 'none', stroke: kin, 'stroke-width': 2.5, 'stroke-dasharray': dan ? '' : '5 4' }),
          s('rect', { x: 248, y: 55, width: 24, height: 36, rx: 3, fill: '#fff', stroke: net }),
          s('text', { x: 260, y: 78, 'text-anchor': 'middle', 'font-size': 12, fill: net }, 'pin'),
        );
        if (conDuoc && !dan) visaoSvg.append(s('text', { x: 150, y: 110, 'text-anchor': 'middle', 'font-size': 20, fill: '#52646b' }, m!.dien === null ? '' : '×'));
        visaoChu.textContent = !conDuoc || so
          ? 'Bút cho một dòng điện nhỏ qua đá. Đá dẫn điện thì mạch kín, bút kêu.'
          : dan
            ? 'Dòng điện đi qua đá: mạch kín, bút kêu.'
            : m!.dien === 'khong'
              ? 'Đá không dẫn: mạch hở, bút im.'
              : 'Bài chưa ghi kết quả bút điện chắc chắn cho đá này.';
      }
      if (!daCham) return;
      const dsVien = dangDat().filter((x) => x.m);
      const coMo = dsVien.some((x) => x.m!.id.startsWith('mo-'));
      if (so) for (const [k, x] of dangDat().entries()) if (x.m) visaoChu.append(' ', `${k + 1}. ${x.d.ten}: ${x.m.tiep}`);
      if (!so && m) visaoChu.append(' ', m.tiep);
      if (coMo && cheDo === 'nhiet') {
        visaoChu.append(' Bút báo “kim cương” thì chưa xong: soi kính lúp nghiêng đá tìm cạnh giác nhân đôi, hoặc thả vào methylene iodide (moissanite nổi, kim cương chìm).');
      }
    }

    function moTaMot(m: MauThu): string {
      if (cheDo === 'nhiet') {
        return m.nhiet === 'kim-cuong'
          ? `Bút nhiệt, ${thuong(m.ten)}: đèn lên tới vạch “kim cương”.`
          : `Bút nhiệt, ${thuong(m.ten)}: đèn chỉ lên một ô, không phải kim cương.`;
      }
      if (m.dien === 'dan') return `Bút điện, ${thuong(m.ten)}: đèn đỏ, bút kêu, đá dẫn điện.`;
      if (m.dien === 'khong') return `Bút điện, ${thuong(m.ten)}: đèn tắt, bút im.`;
      if (m.dien === 'tuy') return `Bút điện, ${thuong(m.ten)}: bài ghi tuỳ viên.`;
      return `Bút điện, ${thuong(m.ten)}: bài chưa ghi kết quả.`;
    }

    function moTa(): string {
      if (so) {
        const thieu = dangDat().filter((x) => !x.m).map((x) => x.d.ten);
        if (thieu.length) return `Bài Máy thử kim cương chưa ghi kết quả bút thử cho ${thieu.join(' và ')}.`;
        if (!daCham) return `Hai viên trên giá: 1. ${da.ten}, 2. ${so.ten}. Bút chưa chạm.`;
        // Mỗi viên một câu riêng, không so hộ hai viên.
        return dangDat().map((x, k) => `${k + 1}. ${moTaMot(x.m!)}`).join(' ');
      }
      if (!mau) return `Bài Máy thử kim cương chưa ghi kết quả bút thử cho ${da.ten}. Chọn một viên trên khay.`;
      if (!daCham) return `${mau.ten} trên khay. Bút chưa chạm.`;
      return moTaMot(mau);
    }

    function veBang() {
      thanBang.replaceChildren(...KHAY.filter((m) => daThu.has(m.id)).map((m) => {
        const r = daThu.get(m.id)!;
        return h('tr', {}, h('th', { scope: 'row' }, m.ten), h('td', {}, r.nhiet ?? ''), h('td', {}, r.dien ?? ''));
      }));
      bang.hidden = daThu.size === 0;
    }

    function veDenTheoKq(dayDu: boolean) {
      const ds = dangDat();
      if (!daCham) { veDen([], ds.map(() => 'tat')); return; }
      if (cheDo === 'nhiet') veDen(ds.map((x) => (!x.m ? 0 : dayDu && x.m.nhiet === 'kim-cuong' ? DEN_NHIET : 1)), []);
      else veDen([], ds.map((x) => (x.m ? x.m.dien : 'tat')));
    }

    let thayCu = '';
    function capNhat() {
      xoaHen();
      nutNhiet.setAttribute('aria-pressed', String(cheDo === 'nhiet'));
      nutDien.setAttribute('aria-pressed', String(cheDo === 'dien'));
      nutKhay.forEach((b, i) => b.setAttribute('aria-pressed', String(KHAY[i] === mau)));
      nutToi.setAttribute('aria-pressed', String(toi));
      khay.hidden = !!so;
      veChonHai();
      nutCham.textContent = so ? 'Chạm bút vào hai đá' : 'Chạm bút vào đá';
      nutCham.disabled = !coDuViens();
      ghiDa.textContent = timTheoDa(da)
        ? ''
        : `Bài chưa ghi kết quả bút thử cho ${da.ten}. Các viên dưới đây là các viên bài có ghi.`;
      ghiDa.hidden = !ghiDa.textContent;
      nenToi.setAttribute('opacity', toi ? '0.75' : '0');
      datCho();
      veVien(cumA, mau);
      veVien(cumB, mauSo);
      for (const [c, x] of [[cumA, dangDat()[0]], [cumB, dangDat()[1]]] as const) {
        datBut(c, daCham && !!x?.m);
        c.loe.setAttribute('opacity', daCham && x?.m?.loe && cheDo === 'dien' && toi ? '0.55' : '0');
      }
      veDenTheoKq(true);
      const t = moTa();
      soTay.replaceChildren();
      const coLoe = dangDat().some((x) => x.m?.loe);
      if (daCham && coLoe && cheDo === 'dien') soTay.append(h('small', {}, toi ? 'Có viên loại IIb loé tia sáng lam khi thử điện trong phòng tối.' : 'Thử tắt đèn phòng.'));
      const ghi = dangDat().flatMap((x) => (x.m?.dienGhi ? [`${x.m.ten}, bút điện: ${x.m.dienGhi}`] : []));
      if (ghi.length) datBaiGhi(vung.num, ghi.join(' '));
      else vung.num.querySelector(':scope > .xg-bai-ghi')?.remove();
      veViSao();
      if (t !== thayCu) { thayCu = t; baoThay(vung.nhin, t); }
    }

    function cham() {
      if (!coDuViens()) return;
      daCham = true;
      for (const x of dangDat()) {
        const r = daThu.get(x.m!.id) ?? {};
        r[cheDo] = ketQuaBut(x.m!, cheDo);
        daThu.set(x.m!.id, r);
      }
      veBang();
      const but = cheDo === 'nhiet' ? 'Bút nhiệt' : 'Bút điện';
      nc.baoTrangThai({ coMau: true, daCham: true } satisfies TrangThaiThuKc,
        `${but}, ${dangDat().map((x) => `${thuong(x.m!.ten)}: ${ketQuaBut(x.m!, cheDo)}`).join('; ')}`);
      capNhat();
      if (itChuyenDong() || cheDo !== 'nhiet') return;
      // Hoạt cảnh chỉ khi người dùng bấm: bút xuống rồi đèn lên từng ô.
      veDenTheoKq(false);
      const ds = dangDat();
      for (let i = 1; i <= DEN_NHIET; i++) {
        hen.push(window.setTimeout(() => veDen(ds.map((x) => Math.min(i, x.m!.nhiet === 'kim-cuong' ? DEN_NHIET : 1)), []), 260 + i * 90));
      }
    }

    capNhat();

    return {
      huy() { xoaHen(); ac.abort(); vung.nhin.replaceChildren(); vung.num.replaceChildren(); vung.viSao.replaceChildren(); },
      doiDa(d: DaGame, b?: DaGame | null) {
        da = d;
        const m = timTheoDa(d);
        if (m) mau = m;
        so = b ?? null;
        mauSo = so ? timTheoDa(so) : null;
        // Hai đá: viên 1 phải là viên của đá 1 (khay chung không dùng ở chế độ này).
        if (so) mau = m;
        daCham = false;
        capNhat();
      },
    };
  },
};

export default dungCu;

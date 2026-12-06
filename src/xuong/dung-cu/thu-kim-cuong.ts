// Xưởng: bút thử nhiệt và bút thử điện (ke-hoach.md X4, dung-cu.md 3.11).
// Chỉ các đá bài may-thu-kim-cuong có ghi kết quả; kết quả là chữ của bài (bảng "Tóm tắt"), không có số dẫn nhiệt.
// Không chấm điểm: người dùng chạm bút, đọc đèn báo, tự so.
import type { DungCuXuong, KhaiDo, VungXuong, NguCanhXuong } from '../hop-dong.ts';
import type { DaGame } from '../../game/kiem-dinh.ts';
import { baoThay, datBaiGhi } from '../khung.ts';

// ---------- Dữ liệu theo bài may-thu-kim-cuong ----------
type KqNhiet = 'kim-cuong' | 'khong';
/** dan = dẫn điện; khong = không dẫn; tuy = bài ghi "tuỳ viên"; null = bài chưa ghi. */
type KqDien = 'dan' | 'khong' | 'tuy' | null;
type MauThu = {
  id: string;
  ten: string;
  /** Màu vẽ (minh hoạ). */
  mau: string;
  nhiet: KqNhiet;
  dien: KqDien;
  /** Chữ thêm cho đèn điện, theo bài; hiện trong khối "Bài viết ghi gì" (gập sẵn). */
  dienGhi?: string;
  /** Bước tiếp theo bài ghi. */
  tiep: string;
  /** slug DaGame tương ứng (để chọn sẵn khi trang mở với ?da=). */
  slug?: string;
  /** Có viên loé lam khi thử điện trong phòng tối (bài: kim cương IIb). */
  loe?: boolean;
};

const KHAY: MauThu[] = [
  { id: 'kc', ten: 'Kim cương tự nhiên không màu', mau: '#eef3f5', nhiet: 'kim-cuong', dien: 'khong',
    dienGhi: 'Phần lớn kim cương gần không màu không dẫn điện.', tiep: 'Máy sàng lọc báo “pass”.', slug: 'kim-cuong' },
  { id: 'kc-iib', ten: 'Kim cương tự nhiên lam, loại IIb', mau: '#7f9cc0', nhiet: 'kim-cuong', dien: 'dan',
    dienGhi: 'Bo làm kim cương loại IIb dẫn điện, cả tự nhiên lẫn tổng hợp.', tiep: 'Kim cương lam dẫn điện cần gửi lab.', loe: true },
  { id: 'kc-th', ten: 'Kim cương tổng hợp không màu', mau: '#f1f4f2', nhiet: 'kim-cuong', dien: 'tuy',
    dienGhi: 'Tuỳ viên: viên loại IIa không dẫn; bút có bắt được lượng bo rất nhỏ hay không thì bài chưa có nguồn.',
    tiep: 'Máy sàng lọc báo “refer”, gửi lab.' },
  { id: 'mo-dan', ten: 'Moissanite tổng hợp (viên dẫn điện)', mau: '#e9f0ec', nhiet: 'kim-cuong', dien: 'dan',
    dienGhi: 'Moissanite là chất bán dẫn: 13 trong 23 viên bài nhắc dẫn điện.', tiep: 'Soi cạnh giác nhân đôi hoặc đo tỷ trọng.' },
  { id: 'mo-khong', ten: 'Moissanite tổng hợp (viên không dẫn)', mau: '#e9f0ec', nhiet: 'kim-cuong', dien: 'khong',
    dienGhi: '10 trong 23 viên bài nhắc không dẫn điện: bút không kêu chưa loại được moissanite.', tiep: 'Soi cạnh giác nhân đôi hoặc đo tỷ trọng.' },
  { id: 'cz', ten: 'Cubic zirconia', mau: '#f4f4f6', nhiet: 'khong', dien: null, tiep: 'Xem bài Đá mô phỏng.' },
  { id: 'tt', ten: 'Thuỷ tinh', mau: '#e6eef0', nhiet: 'khong', dien: null, tiep: 'Xem bài Đá mô phỏng.' },
];

type CheDo = 'nhiet' | 'dien';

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

// ---------- Dụng cụ ----------
const dungCu: DungCuXuong = {
  khaiDo: khaiDoThuKc,
  async gan(vung: VungXuong, nc: NguCanhXuong) {
    napCss('xdc-thu-kim-cuong', CSS);
    const ac = new AbortController();
    const hen: number[] = [];
    const xoaHen = () => { while (hen.length) clearTimeout(hen.pop()); };

    const timTheoDa = (d: DaGame) => KHAY.find((m) => m.slug === d.slug) ?? null;
    let da = nc.da;
    let mau: MauThu | null = timTheoDa(da);
    let cheDo: CheDo = 'nhiet';
    let toi = false;
    let daCham = false;
    const daThu = new Map<string, { nhiet?: string; dien?: string }>();

    // ----- A. Vùng nhìn -----
    const but = s('g', { class: 'tkc-but' });
    const dau = s('polygon', { points: '172,96 188,96 182,116 178,116', fill: '#c9d2d6' });
    but.append(
      s('rect', { x: 166, y: -20, width: 28, height: 118, rx: 6, fill: '#55636b', stroke: '#8b9aa1', 'stroke-width': 1 }),
      s('rect', { x: 170, y: 20, width: 20, height: 50, rx: 3, fill: '#3b4850' }),
      dau,
    );
    const daNhom = s('g');
    const loe = s('circle', { cx: 180, cy: 118, r: 22, fill: '#7fb4ff', opacity: 0 });
    const nenToi = s('rect', { x: 0, y: 0, width: 360, height: 240, fill: '#0c1216', opacity: 0 });
    const oNhiet: SVGElement[] = [];
    const bangNhiet = s('g');
    for (let i = 0; i < DEN_NHIET; i++) {
      const o = s('rect', { class: 'tkc-o', x: 286, y: 150 - i * 18, width: 34, height: 13, rx: 2, fill: '#3a4750', stroke: '#6d7c84', 'stroke-width': 1 });
      oNhiet.push(o);
      bangNhiet.append(o);
    }
    bangNhiet.append(
      s('text', { x: 303, y: 46, 'text-anchor': 'middle', fill: '#e4ecef', 'font-size': 11 }, 'kim cương'),
      s('line', { x1: 280, y1: 52, x2: 326, y2: 52, stroke: '#8b9aa1', 'stroke-dasharray': '3 3' }),
    );
    const denDien = s('circle', { cx: 303, cy: 110, r: 14, fill: '#3a4750', stroke: '#6d7c84', 'stroke-width': 1.5 });
    const chuDien = s('text', { x: 303, y: 145, 'text-anchor': 'middle', fill: '#e4ecef', 'font-size': 11 }, 'dẫn điện');
    const hoiDien = s('text', { x: 303, y: 115, 'text-anchor': 'middle', fill: '#e4ecef', 'font-size': 14 }, '');
    const bangDien = s('g', {}, denDien, hoiDien, chuDien);
    const nhanBang = s('text', { x: 303, y: 22, 'text-anchor': 'middle', fill: '#aebcc2', 'font-size': 11 }, 'Đèn báo');
    const svg = s('svg', { viewBox: '0 0 360 240', role: 'img', 'aria-label': 'Bút thử chạm mặt bàn viên đá; bảng đèn báo bên phải' },
      nenToi,
      s('rect', { x: 20, y: 196, width: 236, height: 6, rx: 3, fill: '#6d7c84' }),
      s('rect', { x: 272, y: 12, width: 62, height: 172, rx: 8, fill: '#1e2a33', stroke: '#6d7c84' }),
      nhanBang, bangNhiet, bangDien, daNhom, loe, but,
      s('text', { x: 20, y: 228, fill: '#aebcc2', 'font-size': 10 }, 'Hình minh hoạ'),
    );
    const soTay = h('p', { class: 'tkc-so' });
    const goc = h('div', { class: 'tkc' }, svg, soTay);
    vung.nhin.replaceChildren(goc);

    function veDa() {
      daNhom.replaceChildren();
      const fill = mau?.mau ?? '#4a5961';
      const net = mau ? 'rgba(255,255,255,0.75)' : '#6d7c84';
      // Nhìn ngang: mặt bàn ở trên, chóp đáy xuống giá đỡ.
      daNhom.append(
        s('polygon', { points: '152,118 208,118 236,136 124,136', fill, stroke: net, 'stroke-width': 1 }),
        s('polygon', { points: '124,136 236,136 180,192', fill, stroke: net, 'stroke-width': 1, opacity: 0.92 }),
        s('path', { d: 'M152 118 L140 136 L180 192 L220 136 L208 118 M166 118 L160 136 L180 192 L200 136 L194 118', fill: 'none', stroke: net, 'stroke-width': 0.7, opacity: 0.7 }),
        s('rect', { x: 164, y: 186, width: 32, height: 10, rx: 2, fill: '#8b9aa1' }),
      );
      if (!mau) daNhom.setAttribute('opacity', '0.4'); else daNhom.removeAttribute('opacity');
    }

    function datBut(xuong: boolean) {
      but.setAttribute('transform', xuong ? 'translate(0 2)' : 'translate(0 -34)');
    }

    function veDen(soO: number, dien: KqDien | 'tat') {
      bangNhiet.setAttribute('opacity', cheDo === 'nhiet' ? '1' : '0');
      bangDien.setAttribute('opacity', cheDo === 'dien' ? '1' : '0');
      oNhiet.forEach((o, i) => o.setAttribute('fill', i < soO ? '#f2c14e' : '#3a4750'));
      hoiDien.textContent = '';
      denDien.setAttribute('stroke-dasharray', '');
      if (dien === 'dan') denDien.setAttribute('fill', '#f06a4f');
      else {
        denDien.setAttribute('fill', '#3a4750');
        if (dien === 'tuy' || dien === null) { hoiDien.textContent = '?'; denDien.setAttribute('stroke-dasharray', '3 3'); }
      }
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
    const nutCham = h('button', { type: 'button', class: 'xg-nut tkc-cham' }, 'Chạm bút vào đá');
    nutCham.addEventListener('click', cham, { signal: ac.signal });
    const nutToi = h('button', { type: 'button', class: 'xg-nut xg-nut-nho', 'aria-pressed': 'false' }, 'Tắt đèn phòng');
    nutToi.addEventListener('click', () => { toi = !toi; capNhat(); }, { signal: ac.signal });
    const ghiDa = h('p', { class: 'tkc-ghi' });
    const thanBang = h('tbody');
    const bang = h('table', { class: 'tkc-bang' },
      h('caption', {}, 'Bạn đã chạm'),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Đá'), h('th', { scope: 'col' }, 'Bút nhiệt'), h('th', { scope: 'col' }, 'Bút điện'))),
      thanBang,
    );
    bang.hidden = true;
    vung.num.replaceChildren(h('div', { class: 'tkc-num' },
      h('fieldset', {}, h('legend', {}, 'Đầu dò'), h('div', { class: 'tkc-hang' }, nutNhiet, nutDien)),
      h('fieldset', { class: 'tkc-khay' }, h('legend', {}, 'Đá trên khay'), ghiDa, h('div', { class: 'tkc-hang' }, ...nutKhay)),
      nutCham,
      h('div', { class: 'tkc-hang' }, nutToi),
      bang,
    ));

    // ----- C. Vì sao -----
    const visaoSvg = s('svg', { viewBox: '0 0 300 150', role: 'img' });
    const visaoChu = h('p');
    vung.viSao.replaceChildren(h('div', { class: 'tkc-visao' }, visaoSvg, visaoChu));

    function veViSao() {
      visaoSvg.replaceChildren();
      const net = '#13212a';
      // Mũi bút + đá (mặt cắt)
      visaoSvg.append(
        s('rect', { x: 135, y: 4, width: 30, height: 40, rx: 4, fill: '#c5cfcb', stroke: net }),
        s('polygon', { points: '140,44 160,44 152,62 148,62', fill: '#c5cfcb', stroke: net }),
        s('polygon', { points: '95,64 205,64 230,82 70,82', fill: mau?.mau ?? '#f2f4f1', stroke: net }),
        s('polygon', { points: '70,82 230,82 150,140', fill: mau?.mau ?? '#f2f4f1', stroke: net }),
      );
      const conDuoc = daCham && mau;
      if (cheDo === 'nhiet') {
        visaoSvg.setAttribute('aria-label', 'Sơ đồ: nhiệt từ mũi bút đi vào đá');
        visaoSvg.append(s('circle', { cx: 150, cy: 58, r: 7, fill: '#f2a03d' }));
        const nhanh = conDuoc && mau!.nhiet === 'kim-cuong';
        const huong = nhanh ? [[-60, 40], [-30, 55], [0, 62], [30, 55], [60, 40]] : [[-14, 18], [0, 22], [14, 18]];
        if (conDuoc) {
          for (const [dx, dy] of huong) {
            visaoSvg.append(s('line', { x1: 150, y1: 66, x2: 150 + dx, y2: 66 + dy, stroke: '#d9822b', 'stroke-width': nhanh ? 3 : 2, 'stroke-linecap': 'round' }));
          }
        }
        visaoChu.textContent = !conDuoc
          ? 'Mũi bút nóng. Chạm vào đá, bút đo nhiệt thoát khỏi mũi nhanh hay chậm.'
          : nhanh
            ? 'Nhiệt thoát khỏi mũi bút nhanh: bút báo kim cương.'
            : 'Nhiệt thoát chậm: bút báo không phải kim cương.';
      } else {
        visaoSvg.setAttribute('aria-label', 'Sơ đồ: mạch điện qua mũi bút, viên đá và giá đỡ');
        const dan = conDuoc && mau!.dien === 'dan';
        const kin = dan ? '#d9532f' : '#8b9aa1';
        visaoSvg.append(
          s('path', { d: 'M150 4 L150 0 L260 0 L260 140 L150 140', fill: 'none', stroke: kin, 'stroke-width': 2.5, 'stroke-dasharray': dan ? '' : '5 4' }),
          s('rect', { x: 248, y: 55, width: 24, height: 36, rx: 3, fill: '#fff', stroke: net }),
          s('text', { x: 260, y: 78, 'text-anchor': 'middle', 'font-size': 12, fill: net }, 'pin'),
        );
        if (conDuoc && !dan) visaoSvg.append(s('text', { x: 150, y: 110, 'text-anchor': 'middle', 'font-size': 20, fill: '#52646b' }, mau!.dien === null ? '' : '×'));
        visaoChu.textContent = !conDuoc
          ? 'Bút cho một dòng điện nhỏ qua đá. Đá dẫn điện thì mạch kín, bút kêu.'
          : dan
            ? 'Dòng điện đi qua đá: mạch kín, bút kêu.'
            : mau!.dien === 'khong'
              ? 'Đá không dẫn: mạch hở, bút im.'
              : 'Bài chưa ghi kết quả bút điện chắc chắn cho đá này.';
      }
      if (conDuoc) {
        visaoChu.append(' ', mau!.tiep);
        if (mau!.id.startsWith('mo-') && cheDo === 'nhiet') {
          visaoChu.append(' Bút báo “kim cương” thì chưa xong: soi kính lúp nghiêng đá tìm cạnh giác nhân đôi, hoặc thả vào methylene iodide (moissanite nổi, kim cương chìm).');
        }
      }
    }

    function moTa(): string {
      if (!mau) return `Bài Máy thử kim cương chưa ghi kết quả bút thử cho ${da.ten}. Chọn một viên trên khay.`;
      if (!daCham) return `${mau.ten} trên khay. Bút chưa chạm.`;
      if (cheDo === 'nhiet') {
        return mau.nhiet === 'kim-cuong'
          ? `Bút nhiệt, ${thuong(mau.ten)}: đèn lên tới vạch “kim cương”.`
          : `Bút nhiệt, ${thuong(mau.ten)}: đèn chỉ lên một ô, không phải kim cương.`;
      }
      if (mau.dien === 'dan') return `Bút điện, ${thuong(mau.ten)}: đèn đỏ, bút kêu, đá dẫn điện.`;
      if (mau.dien === 'khong') return `Bút điện, ${thuong(mau.ten)}: đèn tắt, bút im.`;
      if (mau.dien === 'tuy') return `Bút điện, ${thuong(mau.ten)}: bài ghi tuỳ viên.`;
      return `Bút điện, ${thuong(mau.ten)}: bài chưa ghi kết quả.`;
    }

    function ketNgan(): string {
      if (!mau) return '';
      if (cheDo === 'nhiet') return mau.nhiet === 'kim-cuong' ? 'báo kim cương' : 'không phải kim cương';
      return mau.dien === 'dan' ? 'dẫn điện' : mau.dien === 'khong' ? 'không dẫn' : mau.dien === 'tuy' ? 'tuỳ viên' : 'bài chưa ghi';
    }

    function veBang() {
      thanBang.replaceChildren(...KHAY.filter((m) => daThu.has(m.id)).map((m) => {
        const r = daThu.get(m.id)!;
        return h('tr', {}, h('th', { scope: 'row' }, m.ten), h('td', {}, r.nhiet ?? ''), h('td', {}, r.dien ?? ''));
      }));
      bang.hidden = daThu.size === 0;
    }

    let thayCu = '';
    function capNhat() {
      xoaHen();
      nutNhiet.setAttribute('aria-pressed', String(cheDo === 'nhiet'));
      nutDien.setAttribute('aria-pressed', String(cheDo === 'dien'));
      nutKhay.forEach((b, i) => b.setAttribute('aria-pressed', String(KHAY[i] === mau)));
      nutToi.setAttribute('aria-pressed', String(toi));
      nutToi.textContent = toi ? 'Bật đèn phòng' : 'Tắt đèn phòng';
      nutCham.disabled = !mau;
      ghiDa.textContent = timTheoDa(da)
        ? ''
        : `Bài chưa ghi kết quả bút thử cho ${da.ten}. Các viên dưới đây là các viên bài có ghi.`;
      ghiDa.hidden = !ghiDa.textContent;
      nenToi.setAttribute('opacity', toi ? '0.75' : '0');
      veDa();
      datBut(daCham);
      if (!daCham || !mau) veDen(0, 'tat');
      else if (cheDo === 'nhiet') veDen(mau.nhiet === 'kim-cuong' ? DEN_NHIET : 1, 'tat');
      else veDen(0, mau.dien);
      loe.setAttribute('opacity', daCham && mau?.loe && cheDo === 'dien' && toi ? '0.55' : '0');
      const t = moTa();
      soTay.replaceChildren();
      if (daCham && mau?.loe && cheDo === 'dien') soTay.append(h('small', {}, toi ? 'Có viên loại IIb loé tia sáng lam khi thử điện trong phòng tối.' : 'Thử tắt đèn phòng.'));
      if (mau?.dienGhi) datBaiGhi(vung.num, `${mau.ten}, bút điện: ${mau.dienGhi}`);
      else vung.num.querySelector(':scope > .xg-bai-ghi')?.remove();
      veViSao();
      if (t !== thayCu) { thayCu = t; baoThay(vung.nhin, t); }
    }

    function cham() {
      if (!mau) return;
      daCham = true;
      const m = mau;
      const r = daThu.get(m.id) ?? {};
      r[cheDo] = ketNgan();
      daThu.set(m.id, r);
      veBang();
      nc.baoTrangThai({ coMau: true, daCham: true } satisfies TrangThaiThuKc,
        `${cheDo === 'nhiet' ? 'Bút nhiệt' : 'Bút điện'}, ${thuong(m.ten)}: ${ketNgan()}`);
      if (itChuyenDong() || cheDo !== 'nhiet') { capNhat(); return; }
      // Hoạt cảnh chỉ khi người dùng bấm: bút xuống rồi đèn lên từng ô.
      capNhat();
      veDen(0, 'tat');
      const soO = m.nhiet === 'kim-cuong' ? DEN_NHIET : 1;
      for (let i = 1; i <= soO; i++) hen.push(window.setTimeout(() => veDen(i, 'tat'), 260 + i * 90));
    }

    capNhat();

    return {
      huy() { xoaHen(); ac.abort(); vung.nhin.replaceChildren(); vung.num.replaceChildren(); vung.viSao.replaceChildren(); },
      doiDa(d: DaGame) {
        da = d;
        const m = timTheoDa(d);
        if (m) mau = m;
        daCham = false;
        capNhat();
      },
    };
  },
};

export default dungCu;

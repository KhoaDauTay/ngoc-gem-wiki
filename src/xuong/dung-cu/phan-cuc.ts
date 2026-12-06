// Xưởng: kính phân cực và quả cầu giao thoa (ke-hoach.md X1, dung-cu.md 3.4, ux-xuong.md 4.2).
// Vùng A: cảnh 3D (src/3d/xuong/pc.ts, nạp lười) + phần 2D luôn chạy: hai đĩa "nhìn từ trên" và đồ thị sáng/tối theo
// góc xoay bàn (đá "So với…" nét đứt). Bật quả cầu: hình giao thoa theo quang tính (đơn trục chữ thập + vòng màu,
// lưỡng trục hai nhánh tối cong quay theo bàn, thạch anh "mắt bò"; màu vòng là minh hoạ).
// Độ sáng do doSangPhanCucDu (cong-thuc.ts), cùng hàm với bàn thẩm định. Không có điểm, không đáp án.
// Không giải hộ (docs/3d/hinh-trong-dung-cu/phan-cuc.md, đề xuất 1): chữ "Bạn đang thấy" chỉ nêu điều kiện (góc bàn,
// tấm trên), giống hệt nhau cho mọi đá; đồ thị chỉ vẽ những góc người dùng đã xoay qua; Lịch sử ghi sau đủ một vòng 360°
// (khaiDoPhanCuc trong doc-quang.ts, v3 PD-10).
import type { DaGame } from '../../game/kiem-dinh.ts';
import type { DungCuXuong, PhienDungCu } from '../hop-dong.ts';
import { THEO_MA } from '../hop-dong.ts';
import { baoThay, chuGiai } from '../khung.ts';
import { khaiDoPhanCuc, type TrangThaiPhanCuc } from '../doc-quang.ts';
import { congTac, h, napCss, phong, taoCanvas, thanhTruot, tron } from '../quang-2d.ts';
import { coWebGL, datMo, hatSlug, taoBoCuc } from '../x1.ts';
import { doSangPhanCucDu, khoaGocTren } from '../../3d/hieu-ung/cong-thuc.ts';
import { quangTinh3D } from '../../3d/xuong/thuan.ts';
import type { Pc3D } from '../../3d/xuong/pc.ts';

const NS = 'http://www.w3.org/2000/svg';
const rad = (d: number) => (d * Math.PI) / 180;
/** δ của đá dị hướng và của vùng căng (quy ước trình bày, cùng số với bàn thẩm định ban-tham-dinh.ts). */
const DELTA_DI_HUONG = Math.PI / 2;
const DELTA_CANG = { thuong: 0.64, yeu: 0.4 } as const;

type ThamPC = { diHuong: boolean | null; delta: number; phi: number };
function thamPC(d: DaGame): ThamPC {
  if (d.dangHuong === 'di-huong') return { diHuong: true, delta: DELTA_DI_HUONG, phi: 0 };
  if (d.dangHuong !== 'dang-huong') return { diHuong: null, delta: 0, phi: 0 };
  // Đá đẳng hướng bài ghi tắt sáng dị thường (căng nội tại): vùng căng hướng theo hạt giống của đá.
  if (d.phanCucDiThuong) return { diHuong: true, delta: DELTA_CANG[d.phanCucDiThuong.yeu ? 'yeu' : 'thuong'], phi: hatSlug(d.slug) % 90 };
  return { diHuong: false, delta: 0, phi: 0 };
}
/** Độ sáng của đá ở góc bàn `goc`, tấm trên `tren` (độ); tren null = tháo tấm trên (đá sáng như thường). */
function sangDa(t: ThamPC, goc: number, tren: number | null): number | null {
  if (tren == null) return 1;
  return doSangPhanCucDu(rad(goc + t.phi), rad(tren), t.diHuong, t.delta);
}
/** Ô góc của vết đồ thị (độ). */
const O_VET = 2;

// ---------- Hình giao thoa (minh hoạ) ----------
type Hinh = {
  loai: 'don-truc' | 'luong-truc' | 'dang-huong' | null; matBo: boolean; tach: number; vong: number;
  /** Bài ghi hàng Quang tính "Không áp dụng: …": chữ sau dấu ":" (có thể rỗng); null = bài không ghi vậy. */
  khongApDung: string | null;
};
/**
 * Hàng Quang tính bài ghi "Không áp dụng" (thể tập hợp, decision.md). Trường quangTinhKhongApDung do xuat-du-lieu.ts
 * điền (chữ sau dấu ":" hoặc true); chưa có trường thì trả null, Xưởng giữ cách cũ.
 */
function qtKhongApDung(d: DaGame): string | null {
  const v = (d as DaGame & { quangTinhKhongApDung?: string | boolean }).quangTinhKhongApDung;
  return v ? (typeof v === 'string' ? v : '') : null;
}
function hinhGiaoThoa(d: DaGame): Hinh {
  const khongApDung = qtKhongApDung(d);
  const qt = quangTinh3D(d);
  const b = d.kiemDinh?.luongChiet?.max ?? null;
  const vong = Math.min(22, Math.max(4, 4 + (b ?? 0.01) * 400));
  const g = (d as DaGame & { goc2V?: { min: number; max: number } }).goc2V;
  let tach = 0.42;
  if (g) {
    const v = (g.min + g.max) / 2;
    tach = Math.min(0.92, Math.max(0.1, Math.sin(rad(Math.min(v, 180 - v) / 2)) * 1.1));
  }
  const loai = khongApDung != null ? null
    : d.dangHuong === 'dang-huong' ? 'dang-huong' : d.dangHuong === 'di-huong' ? qt?.loai ?? null : null;
  return { loai, matBo: d.slug.startsWith('thach-anh'), tach, vong, khongApDung };
}

/** Vẽ hình giao thoa vào ImageData n×n. goc: góc bàn (độ); tren: tấm trên (độ). */
function veGiaoThoa(img: ImageData, hinh: Hinh, goc: number, tren: number) {
  const n = img.width, p = img.data;
  const cb = Math.cos(rad(tren)), cb2 = cb * cb, b2 = 2 * rad(tren);
  const a = rad(goc);
  const s = hinh.loai === 'luong-truc' ? hinh.tach : 0;
  const m1x = s * Math.cos(a), m1y = s * Math.sin(a);
  const LAM = [1.18, 1, 0.82];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n * 2 - 1, y = (j + 0.5) / n * 2 - 1;
      const r2 = x * x + y * y;
      const k = (j * n + i) * 4;
      if (r2 > 1) { p[k + 3] = 0; continue; }
      let I0 = cb2, I1 = cb2, I2 = cb2;
      if (hinh.loai === 'don-truc' || hinh.loai === 'luong-truc') {
        const t1 = Math.atan2(y - m1y, x - m1x), t2 = Math.atan2(y + m1y, x + m1x);
        const d1 = Math.hypot(x - m1x, y - m1y), d2 = Math.hypot(x + m1x, y + m1y);
        const goc2 = t1 + t2; // 2ψ (Biot–Fresnel: hướng rung chia đôi góc tới hai điểm ra trục)
        const gocTu = Math.sin(goc2) * Math.sin(goc2 - b2);
        const G = hinh.vong * d1 * d2;
        let ngoai = 1;
        if (hinh.matBo) {
          const r = Math.sqrt(r2);
          ngoai = r < 0.12 ? 0 : r > 0.26 ? 1 : (r - 0.12) / 0.14;
        }
        const ch = [0, 0, 0];
        for (let c = 0; c < 3; c++) {
          const sd = Math.sin((Math.PI * G) / LAM[c]!);
          const sd2 = sd * sd;
          const thuong = cb2 - gocTu * sd2;
          // "Mắt bò": giữa hình không có chữ thập, chỉ một màu đổi theo tấm trên.
          const giua = sd2 * (1 - cb2) + cb2 * (1 - sd2);
          ch[c] = ngoai * thuong + (1 - ngoai) * giua;
        }
        I0 = ch[0]!; I1 = ch[1]!; I2 = ch[2]!;
      }
      const mep = r2 > 0.92 ? Math.max(0, (1 - r2) / 0.08) : 1;
      p[k] = Math.max(0, Math.min(1, I0)) * 240 * mep + 8;
      p[k + 1] = Math.max(0, Math.min(1, I1)) * 236 * mep + 10;
      p[k + 2] = Math.max(0, Math.min(1, I2)) * 228 * mep + 12;
      p[k + 3] = 255;
    }
  }
}

const moTaHinh = (hn: Hinh): string =>
  hn.khongApDung != null ? `bài ghi quang tính không áp dụng${hn.khongApDung ? ` (${hn.khongApDung})` : ''}`
  : hn.loai === 'dang-huong' ? 'không có hình giao thoa, trường tối'
    : hn.loai === 'don-truc' ? (hn.matBo ? 'vòng màu đồng tâm, giữa không có chữ thập' : 'chữ thập tối đứng yên và các vòng màu')
      : hn.loai === 'luong-truc' ? 'hai nhánh tối cong, quay theo bàn đá' : 'bài chưa ghi quang tính';

const dungCu: DungCuXuong = {
  khaiDo: khaiDoPhanCuc,
  async gan(vung, nc): Promise<PhienDungCu> {
    napCss();
    let da = nc.da;
    let so = nc.so ?? null;
    let goc = 0;
    let tren: number | null = 90;
    let cau = false;
    let daThaoTac = false;
    let pDa = thamPC(da), pSo = so ? thamPC(so) : null;
    let hDa = hinhGiaoThoa(da), hSo = so ? hinhGiaoThoa(so) : null;
    const khongDung = () => nc.duLieu.dungCu.phanCuc.khongDung;
    const tt = THEO_MA.get('phan-cuc')!;
    const coSo = (d: DaGame) => tt.canDuLieu(d) && !khongDung().includes(d.slug);
    /** Góc đã xoay qua khi bắt chéo (36 ô 10°): đủ một vòng 360° thì ghi điều đã thấy vào Lịch sử (mọi đá cùng điều kiện). */
    const daQua = new Set<number>();
    /** Vết đồ thị: ô góc → độ sáng, chỉ những góc đã xoay qua ở góc tấm trên hiện tại. */
    const vetDa = new Map<number, number>(), vetSo = new Map<number, number>();
    let vetTren: number | null = tren;
    const xoaVet = () => { vetDa.clear(); vetSo.clear(); };

    // ---------- A ----------
    const bc = taoBoCuc(vung.nhin);
    const mat = h('div', { style: 'position:absolute;inset:0;display:grid;grid-template-rows:minmax(0,1fr) clamp(4.5rem,24%,7.5rem);grid-template-columns:minmax(0,1fr)' });
    const oNhin = h('div', { style: 'position:relative;min-height:0' });
    const oDoThi = h('div', { style: 'position:relative;min-height:0' });
    mat.append(oNhin, oDoThi);
    bc.mat.append(mat);
    const minhHoa = h('p', { class: 'x1-minh-hoa', text: 'màu vòng: minh hoạ', hidden: true });
    bc.mat.append(minhHoa);

    const anhGT = new Map<string, { cv: HTMLCanvasElement; khoa: string }>();
    function anhGiaoThoa(slug: string, hn: Hinh, n: number): HTMLCanvasElement {
      const khoa = `${hn.loai}|${hn.tach}|${hn.vong}|${hn.matBo}|${Math.round(goc)}|${tren}|${n}`;
      let o = anhGT.get(slug);
      if (!o) { o = { cv: document.createElement('canvas'), khoa: '' }; anhGT.set(slug, o); }
      if (o.khoa !== khoa) {
        o.cv.width = o.cv.height = n;
        const g = o.cv.getContext('2d')!;
        const img = g.createImageData(n, n);
        veGiaoThoa(img, hn, goc, tren ?? 0);
        g.putImageData(img, 0, 0);
        o.khoa = khoa;
      }
      return o.cv;
    }

    const cvNhin = taoCanvas(oNhin, (g, w, hh) => {
      const ds: [DaGame, ThamPC, Hinh][] = [[da, pDa, hDa]];
      if (so && pSo && hSo) ds.push([so, pSo, hSo]);
      const cot = ds.length;
      const nhanCao = cot > 1 || bc.goc.dataset.khong3d != null ? 18 : 0;
      const r = Math.max(10, Math.min((w / cot) * 0.4, (hh - nhanCao) * 0.44));
      ds.forEach(([d, t, hn], i) => {
        const cx = (w / cot) * (i + 0.5), cy = (hh - nhanCao) * 0.5;
        g.save();
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.clip();
        const coDuLieu = coSo(d);
        if (cau && tren != null && coDuLieu) {
          g.imageSmoothingEnabled = true;
          g.drawImage(anhGiaoThoa(d.slug, hn, 96), cx - r, cy - r, r * 2, r * 2);
        } else {
          // Trường nhìn: cos²(tấm trên) của ánh đèn đế; tháo tấm trên = sáng đủ.
          const c = tren == null ? 1 : Math.cos(rad(tren)) ** 2;
          g.fillStyle = tron('#0b0f12', '#f3ecd9', 0.06 + 0.94 * c);
          g.fillRect(cx - r, cy - r, r * 2, r * 2);
          const s = coDuLieu ? sangDa(t, goc, tren) : null;
          const than = s == null ? d.mau : tron('#05080a', tron(d.mau, '#ffffff', 0.45), Math.min(1, s * 1.6));
          const rr = r * 0.55;
          g.translate(cx, cy);
          g.rotate(rad(goc));
          g.beginPath();
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
            g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          g.closePath();
          g.fillStyle = than;
          g.fill();
          g.strokeStyle = 'rgba(255,255,255,.35)';
          g.lineWidth = 1;
          g.stroke();
          g.beginPath();
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
            g.lineTo(Math.cos(a) * rr * 0.55, Math.sin(a) * rr * 0.55);
          }
          g.closePath();
          g.stroke();
        }
        g.restore();
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.strokeStyle = 'rgba(255,255,255,.55)';
        g.lineWidth = 1.5;
        g.stroke();
        if (cot > 1 || bc.goc.dataset.khong3d != null) {
          g.font = phong(12, 500);
          g.fillStyle = '#e6edf0';
          g.textAlign = 'center';
          g.fillText(d.ten, cx, Math.min(hh - 4, cy + r + 14));
        }
      });
    });

    const cvDoThi = taoCanvas(oDoThi, (g, w, hh) => {
      const tr = 34, ph = 8, tren0 = 6, duoi = 18;
      const W = w - tr - ph, H = hh - tren0 - duoi;
      g.font = phong(11);
      g.fillStyle = '#c9d4d9';
      g.textAlign = 'right';
      g.fillText('sáng', tr - 4, tren0 + 9);
      g.fillText('tối', tr - 4, tren0 + H);
      g.strokeStyle = 'rgba(255,255,255,.25)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(tr, tren0); g.lineTo(tr, tren0 + H); g.lineTo(tr + W, tren0 + H);
      g.stroke();
      g.textAlign = 'center';
      for (let a = 0; a <= 360; a += 90) {
        const x = tr + (a / 360) * W;
        g.textAlign = a === 360 ? 'right' : 'center';
        g.fillText(`${a}°`, a === 360 ? w - 2 : Math.max(tr + 6, x), hh - 4);
        g.beginPath(); g.moveTo(x, tren0 + H); g.lineTo(x, tren0 + H + 3); g.stroke();
      }
      const ve = (vet: Map<number, number>, net: boolean) => {
        g.beginPath();
        const n = 360 / O_VET;
        let truoc = false;
        for (let k = 0; k <= n; k++) {
          const s = vet.get(k % n);
          if (s == null) { truoc = false; continue; }
          const x = tr + ((k * O_VET) / 360) * W, y = tren0 + H - Math.min(1, s / (tren == null ? 1 : 0.55)) * H;
          if (!truoc) { g.moveTo(x, y); g.lineTo(x + 0.01, y); } else g.lineTo(x, y);
          truoc = true;
        }
        g.lineCap = 'round';
        g.setLineDash(net ? [5, 4] : []);
        g.lineWidth = net ? 1.5 : 2;
        g.strokeStyle = net ? '#c9d4d9' : '#ffffff';
        g.stroke();
        g.setLineDash([]);
      };
      if (coSo(da)) ve(vetDa, false);
      if (so && pSo && coSo(so)) ve(vetSo, true);
      const x = tr + (goc / 360) * W;
      g.strokeStyle = '#f6f019';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, tren0); g.lineTo(x, tren0 + H); g.stroke();
    });

    // ---------- B ----------
    const truotGoc = thanhTruot({
      nhan: 'Xoay bàn đá', min: 0, max: 360, buoc: 1, gt: goc,
      hien: (v) => `${Math.round(v)}°`, doc: (v) => `${Math.round(v)} độ`,
      doi: (v) => { datGoc(v, true); },
      xong: () => xongThaoTac(),
    });
    const nut45 = (chu: string, d: number) => {
      const b = h('button', { type: 'button', class: 'xq-nut', text: chu });
      b.addEventListener('click', () => { datGoc((goc + d + 360) % 360, false); xongThaoTac(); });
      return b;
    };
    const truotTren = thanhTruot({
      nhan: 'Tấm lọc trên', min: 0, max: 90, buoc: 1, gt: 90,
      hien: (v) => (v >= 90 ? '90°, bắt chéo' : v <= 0 ? '0°, song song' : `${v}°`),
      doc: (v) => (v >= 90 ? '90 độ, bắt chéo' : v <= 0 ? '0 độ, song song' : `${v} độ`),
      doi: (v) => {
        const k = khoaGocTren(v);
        if (k !== v) truotTren.dat(k);
        tren = k;
        daThaoTac = true;
        capNhat();
      },
      xong: () => xongThaoTac(),
    });
    const nutThao = congTac('Tháo tấm lọc trên', false, (bat) => {
      tren = bat ? null : Number(truotTren.inp.value);
      truotTren.inp.disabled = bat;
      daThaoTac = true;
      capNhat();
      xongThaoTac();
    });
    const nutCau = congTac('Đặt quả cầu giao thoa', false, (bat) => {
      cau = bat;
      daThaoTac = true;
      capNhat();
      xongThaoTac();
    });
    const thieu = h('p', { class: 'x1-thieu', hidden: true });
    const tuKho = h('p', { class: 'xq-chu' }, 'Từ khó: ', chuGiai('đẳng hướng', 'dang-huong'), ', ',
      chuGiai('hình giao thoa', 'hinh-giao-thoa'), ', ', chuGiai('đơn trục, lưỡng trục', 'don-truc-luong-truc'), ', ',
      chuGiai('căng nội tại', 'cang-noi-tai'), '.');
    const numNoi = h('div', { class: 'xq-num' },
      h('p', { class: 'xq-chu', text: 'Bắt đầu ở đây: kéo "Xoay bàn đá" đủ một vòng, xem đá sáng tối thế nào.' }),
      truotGoc.el, h('div', { class: 'x1-xoay' }, nut45('Lùi 45°', -45), nut45('Thêm 45°', 45)),
      truotTren.el, h('div', { class: 'xq-hang' }, nutThao.el, nutCau.el), tuKho);
    vung.num.append(h('div', { class: 'xq-num' }, thieu, numNoi));

    // ---------- C: sơ đồ đèn, hai tấm lọc, đá, mắt ----------
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 300 230');
    svg.setAttribute('role', 'img');
    svg.innerHTML = `
      <defs><marker id="x1pc-mt" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L8,4L0,8z" fill="#f3ecd9"/></marker></defs>
      <line x1="150" y1="212" x2="150" y2="22" stroke="#f3ecd9" stroke-opacity=".35" stroke-dasharray="3 4"/>
      <circle cx="150" cy="214" r="9" fill="#f3ecd9"/><text x="168" y="218" fill="#c9d4d9" font-size="12">đèn</text>
      <ellipse cx="150" cy="176" rx="70" ry="11" fill="#3a4a56" stroke="#9fb0b8"/>
      <line x1="150" y1="163" x2="150" y2="189" stroke="#f3ecd9" stroke-width="2" marker-start="url(#x1pc-mt)" marker-end="url(#x1pc-mt)"/>
      <text x="228" y="180" fill="#c9d4d9" font-size="12">tấm dưới</text>
      <polygon data-da points="128,128 172,128 182,138 150,158 118,138" stroke="#fff" stroke-opacity=".6"/>
      <ellipse data-tren cx="150" cy="92" rx="70" ry="11" fill="#3a4a56" stroke="#9fb0b8"/>
      <g data-mui-tren transform="translate(150 92)"><line x1="-24" y1="0" x2="24" y2="0" stroke="#f3ecd9" stroke-width="2" marker-start="url(#x1pc-mt)" marker-end="url(#x1pc-mt)"/></g>
      <text data-chu-tren x="228" y="96" fill="#c9d4d9" font-size="12">tấm trên</text>
      <rect data-mat x="128" y="22" width="44" height="22" rx="11" stroke="#9fb0b8"/>
      <text x="182" y="37" fill="#c9d4d9" font-size="12">mắt</text>`;
    const pDa_ = svg.querySelector<SVGPolygonElement>('[data-da]')!;
    const tTren = svg.querySelector<SVGElement>('[data-tren]')!;
    const mTren = svg.querySelector<SVGGElement>('[data-mui-tren]')!;
    const cTren = svg.querySelector<SVGTextElement>('[data-chu-tren]')!;
    const oMat = svg.querySelector<SVGRectElement>('[data-mat]')!;
    const chuC = h('p', { class: 'xq-chu' });
    vung.viSao.append(h('div', { class: 'xq-visao' }, svg, chuC));

    // ---------- 3D (nạp lười, 2D đã chạy) ----------
    let pc3: Pc3D | null = null;
    let daHuy = false;
    if (coWebGL()) {
      import('../../3d/xuong/pc.ts').then(({ dungPc3D }) => {
        if (daHuy) return;
        pc3 = dungPc3D(bc.san, {
          khiXoay(d) {
            if (Math.abs(d - goc) < 0.01) return;
            goc = d;
            truotGoc.dat(Math.round(d));
            daThaoTac = true;
            capNhat(false);
          },
        });
        pc3.datGocTren(tren);
        pc3.datCau(cau && tren != null);
        pc3.datGoc(goc);
        pc3.khung.addEventListener('pointerup', xongThaoTac);
        pc3.khung.addEventListener('keyup', xongThaoTac);
        void pc3.datDa(da).then(() => pc3?.datSang(coSo(da) ? sangDa(pDa, goc, tren) : null));
      }).catch((e) => { console.info('[xuong] kính phân cực 3D không chạy', e); bc.khong3D(); cvNhin.ve(); });
    } else bc.khong3D();
    const goiY = h('p', { class: 'x1-goi-y', text: 'Kéo ngang để xoay bàn đá' });
    bc.san.append(goiY);

    // ---------- Trạng thái ----------
    function datGoc(v: number, tucThi: boolean) {
      goc = ((v % 360) + 360) % 360;
      truotGoc.dat(Math.round(goc));
      pc3?.datGoc(goc, tucThi);
      daThaoTac = true;
      capNhat(false);
    }

    function xongThaoTac() {
      if (!daThaoTac) return;
      goiY.hidden = true;
      const ttDo: TrangThaiPhanCuc = {
        coDuLieu: coSo(da), tren, daXoayQua: Math.min(360, daQua.size * 10), daXemCau: cau && !!hDa.loai,
      };
      let tom: string | null = null;
      if (cau && tren != null && coSo(da) && hDa.loai) tom = `Quả cầu: ${moTaHinh(hDa)}`;
      else if (daQua.size >= 36 && coSo(da)) {
        let mx = 0;
        for (const o of daQua) mx = Math.max(mx, sangDa(pDa, o * 10 + 5, 90) ?? 0);
        tom = mx > 0.2 ? 'Bắt chéo, xoay bàn: đá sáng tối theo góc' : 'Bắt chéo, xoay bàn: đá tối suốt';
      }
      nc.baoTrangThai(ttDo, tom);
    }

    function capNhat(doi3D = true) {
      const coDa = coSo(da);
      const s = coDa ? sangDa(pDa, goc, tren) : null;
      if (tren === 90 && coDa) daQua.add(Math.floor(goc / 10) % 36);
      if (tren !== vetTren) { xoaVet(); vetTren = tren; }
      const oVet = Math.round(goc / O_VET) % (360 / O_VET);
      if (s != null) vetDa.set(oVet, s);
      const sSo = so && pSo && coSo(so) ? sangDa(pSo, goc, tren) : null;
      if (sSo != null) vetSo.set(oVet, sSo);
      // Thiếu dữ liệu
      if (!coDa) {
        const kad = qtKhongApDung(da);
        thieu.textContent = khongDung().includes(da.slug)
          ? `${da.ten} là đá đục: ánh sáng không đi qua, kính phân cực không cho biết gì.`
          : kad != null && !da.dangHuong
            ? `Bài ghi quang tính của ${da.ten.toLocaleLowerCase('vi')} không áp dụng${kad ? `: ${kad}` : ''}.`
            : `Bài chưa ghi ${da.ten.toLocaleLowerCase('vi')} đẳng hướng hay dị hướng.`;
      }
      thieu.hidden = coDa;
      datMo(numNoi, !coDa);
      // 3D
      if (pc3) {
        if (doi3D) { pc3.datGocTren(tren); pc3.datCau(cau && tren != null && coDa); }
        pc3.datSang(s);
      }
      minhHoa.hidden = !(cau && tren != null && coDa);
      // C
      pDa_.setAttribute('fill', s == null ? da.mau : tron('#05080a', tron(da.mau, '#ffffff', 0.45), Math.min(1, s * 1.6)));
      tTren.setAttribute('opacity', tren == null ? '0.15' : '1');
      mTren.setAttribute('opacity', tren == null ? '0' : '1');
      mTren.setAttribute('transform', `translate(150 92) rotate(${tren == null ? 0 : 90 - tren})`);
      cTren.textContent = tren == null ? 'đã tháo' : 'tấm trên';
      const raMat = tren == null ? (s ?? 1) : s ?? Math.cos(rad(tren)) ** 2;
      oMat.setAttribute('fill', tron('#05080a', '#f3ecd9', Math.min(1, raMat / (tren == null ? 1 : 0.5))));
      chuC.textContent = tren == null
        ? 'Không có tấm trên: mọi ánh sáng qua đá tới mắt, không còn sáng tối để so.'
        : 'Tấm dưới chỉ cho ánh sáng rung một phương. Đá dị hướng tách ánh sáng thành hai tia rung theo hai phương khác, nên một phần lọt qua tấm trên. Đá đẳng hướng không tách: tấm trên chặn hết.';
      cvNhin.ve();
      cvDoThi.ve();
      // Bạn đang thấy
      let cau_: string;
      if (!coDa) cau_ = thieu.textContent ?? '';
      else if (cau && tren != null) {
        cau_ = `Qua quả cầu: ${moTaHinh(hDa)}.`;
        if (so && hSo && coSo(so)) cau_ = `Qua quả cầu, ${da.ten}: ${moTaHinh(hDa)}. ${so.ten}: ${moTaHinh(hSo)}.`;
      } else if (tren == null) cau_ = 'Đã tháo tấm lọc trên: trường sáng, đá hiện màu thường.';
      else {
        // Chỉ điều kiện, không kết quả: hai đá khác nhau xoay cùng góc cho cùng một câu.
        const tam = tren >= 90 ? 'hai tấm lọc bắt chéo' : tren <= 0 ? 'hai tấm lọc song song' : `tấm trên lệch ${Math.round(tren)}°`;
        cau_ = `Bàn đá ${Math.round(goc)}°, ${tam}. Đã xoay qua ${Math.min(360, daQua.size * 10)}° khi bắt chéo.`;
      }
      baoThay(vung.nhin, cau_);
    }

    function doiDa(d: DaGame, s?: DaGame | null) {
      da = d; so = s ?? null;
      pDa = thamPC(da); pSo = so ? thamPC(so) : null;
      hDa = hinhGiaoThoa(da); hSo = so ? hinhGiaoThoa(so) : null;
      daQua.clear();
      xoaVet();
      anhGT.clear();
      if (pc3) void pc3.datDa(da).then(() => pc3?.datSang(coSo(da) ? sangDa(pDa, goc, tren) : null));
      capNhat();
    }

    capNhat();
    return {
      doiDa,
      huy() {
        daHuy = true;
        cvNhin.huy();
        cvDoThi.huy();
        pc3?.huy();
        bc.huy();
      },
    };
  },
};
export default dungCu;

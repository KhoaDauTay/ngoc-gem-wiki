// Xưởng: mô hình giác cắt (ke-hoach.md X2). Mặt cắt 2D một viên giác tròn, dò tia sáng bằng định luật khúc xạ.
// Người dùng kéo góc đáy, đổi chiết suất (mặc định = số bài ghi cho đá đang chọn) và thấy cửa sổ khi đáy nông,
// tắt sáng khi đáy dốc (bài danh-gia-chat-luong-da-mau, kieu-cat-da-quy). Không chấm, không có "góc đúng".
// Tỷ lệ vương miện và mặt bàn giữ cố định, chỉ là hình minh hoạ: không in số nào ngoài số người dùng đặt và chiết suất của bài.
import type { DungCuXuong, KhaiDo, PhienDungCu } from '../hop-dong.ts';
import type { DaGame } from '../../game/kiem-dinh.ts';
import { baoThay, datBaiGhi } from '../khung.ts';
import { gop, h, napCss, phong, soViet, taoCanvas, thanhTruot, tron } from '../quang-2d.ts';

// ---------- Hình học (đơn vị: bán kính gờ đai = 1) ----------
const BAN = 0.55; // nửa mặt bàn (minh hoạ)
const GOC_VUONG = 34; // góc vương miện (minh hoạ, không in)
const CAO_VUONG = (1 - BAN) * Math.tan((GOC_VUONG * Math.PI) / 180);
const DAY_MIN = 30, DAY_MAX = 55;
const N_MIN = 1.3, N_MAX = 2.6;

type Diem = [number, number];
type LoaiCanh = 'ban' | 'vuong' | 'day';
type Canh = { a: Diem; b: Diem; loai: LoaiCanh; n: Diem };
type LoaiTia = 'sang' | 'cua-so' | 'tat';
type Tia = {
  loai: LoaiTia;
  diem: Diem[];
  /** Hướng tia sau khi ra khỏi đá. */
  ra: Diem | null;
  raQua: LoaiCanh | null;
  /** Lần chạm đáy đầu tiên: phản xạ toàn phần hay lọt ra. */
  chamDau: { diem: Diem; n: Diem; tir: boolean } | null;
};

function hinhDa(gocDay: number): Canh[] {
  const sau = Math.tan((gocDay * Math.PI) / 180);
  const P: Diem[] = [[-BAN, CAO_VUONG], [BAN, CAO_VUONG], [1, 0], [0, -sau], [-1, 0]];
  const loai: LoaiCanh[] = ['ban', 'vuong', 'day', 'day', 'vuong'];
  const tam: Diem = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
  return P.map((a, i) => {
    const b = P[(i + 1) % P.length];
    let n: Diem = [b[1] - a[1], -(b[0] - a[0])];
    const l = Math.hypot(n[0], n[1]);
    n = [n[0] / l, n[1] / l];
    const m: Diem = [(a[0] + b[0]) / 2 - tam[0], (a[1] + b[1]) / 2 - tam[1]];
    if (n[0] * m[0] + n[1] * m[1] < 0) n = [-n[0], -n[1]];
    return { a, b, loai: loai[i], n };
  });
}

function cat(o: Diem, d: Diem, c: Canh): number | null {
  const ex = c.b[0] - c.a[0], ey = c.b[1] - c.a[1];
  const den = d[0] * ey - d[1] * ex;
  if (Math.abs(den) < 1e-12) return null;
  const ax = c.a[0] - o[0], ay = c.a[1] - o[1];
  const t = (ax * ey - ay * ex) / den;
  const s = (ax * d[1] - ay * d[0]) / den;
  return t > 1e-7 && s >= -1e-9 && s <= 1 + 1e-9 ? t : null;
}

/** Khúc xạ d qua mặt có pháp tuyến nIn (hướng về phía tia tới), eta = n1/n2. null = phản xạ toàn phần. */
function khucXa(d: Diem, nIn: Diem, eta: number): Diem | null {
  const ci = -(nIn[0] * d[0] + nIn[1] * d[1]);
  const k = 1 - eta * eta * (1 - ci * ci);
  if (k < 0) return null;
  const f = eta * ci - Math.sqrt(k);
  return [eta * d[0] + f * nIn[0], eta * d[1] + f * nIn[1]];
}

/** Tia thẳng đứng từ trên chiếu xuống tại hoành độ x (mắt người xem nhìn từ trên). */
function doTia(x: number, n: number, canh: Canh[]): Tia {
  let o: Diem = [x, CAO_VUONG + 2];
  let d: Diem = [0, -1];
  const diem: Diem[] = [];
  let vao: { t: number; c: Canh } | null = null;
  for (const c of canh) {
    const t = cat(o, d, c);
    if (t != null && (!vao || t < vao.t)) vao = { t, c };
  }
  if (!vao) return { loai: 'tat', diem: [], ra: null, raQua: null, chamDau: null };
  o = [o[0] + d[0] * vao.t, o[1] + d[1] * vao.t];
  diem.push([x, CAO_VUONG + 0.55], o);
  d = khucXa(d, vao.c.n, 1 / n) ?? d;
  let truoc: Canh = vao.c;
  let nay = 0;
  let chamDau: Tia['chamDau'] = null;
  for (let lan = 0; lan < 12; lan++) {
    let gan: { t: number; c: Canh } | null = null;
    for (const c of canh) {
      if (c === truoc) continue;
      const t = cat(o, d, c);
      if (t != null && (!gan || t < gan.t)) gan = { t, c };
    }
    if (!gan) break;
    o = [o[0] + d[0] * gan.t, o[1] + d[1] * gan.t];
    diem.push(o);
    const nIn: Diem = [-gan.c.n[0], -gan.c.n[1]];
    const ra = khucXa(d, nIn, n);
    if (gan.c.loai === 'day' && !chamDau) chamDau = { diem: o, n: gan.c.n, tir: !ra };
    if (ra) {
      const loai: LoaiTia = gan.c.loai !== 'day' ? 'sang' : nay === 0 ? 'cua-so' : 'tat';
      return { loai, diem, ra, raQua: gan.c.loai, chamDau };
    }
    const k = 2 * (d[0] * gan.c.n[0] + d[1] * gan.c.n[1]);
    d = [d[0] - k * gan.c.n[0], d[1] - k * gan.c.n[1]];
    truoc = gan.c;
    nay++;
  }
  return { loai: 'tat', diem, ra: null, raQua: null, chamDau };
}

const SO_VONG = 160;
type KetQua = { vong: LoaiTia[]; ti: Record<LoaiTia, number> };
function quet(n: number, gocDay: number): KetQua {
  const canh = hinhDa(gocDay);
  const vong: LoaiTia[] = [];
  const ti: Record<LoaiTia, number> = { sang: 0, 'cua-so': 0, tat: 0 };
  let tong = 0;
  for (let i = 0; i < SO_VONG; i++) {
    const r = (i + 0.5) / SO_VONG;
    const l = doTia(r * 0.999, n, canh).loai;
    vong.push(l);
    ti[l] += r; // diện tích vành ∝ r
    tong += r;
  }
  for (const k of Object.keys(ti) as LoaiTia[]) ti[k] /= tong;
  return { vong, ti };
}

/** Câu "Bạn đang thấy": chỉ đổi khi đổi bậc. */
function trangThai(kq: KetQua): { cau: string; ngan: string } {
  const cs = kq.ti['cua-so'] > 0.2, ts = kq.ti.tat > 0.25;
  if (cs && ts) return { cau: 'Có cả cửa sổ ở giữa lẫn vùng tắt sáng.', ngan: 'cửa sổ và tắt sáng' };
  if (cs) return { cau: 'Cửa sổ: giữa đá nhạt, nhìn xuyên qua được. Ánh sáng lọt qua đáy ra ngoài.', ngan: 'cửa sổ' };
  if (ts) return { cau: 'Tắt sáng: nhiều vùng tối. Ánh sáng dội một lần rồi lọt qua đáy bên kia.', ngan: 'tắt sáng' };
  return { cau: 'Phần lớn ánh sáng dội lên mặt đá.', ngan: 'sáng đều' };
}

// ---------- Chiết suất theo bài ----------
type MocN = { n: number; chu: string };
function mocBai(d: DaGame | null | undefined): MocN[] {
  const cs = d?.thongSo.chietSuat;
  if (!cs) return [];
  const ra: MocN[] = [];
  const doan = cs.doan.length ? cs.doan : [{ min: cs.min, max: cs.max }];
  // Số chữ số thập phân như bài viết ("1,762–1,770": cả hai số 3 chữ số).
  const chuSo = Math.max(2, Math.min(3, ...doan.flatMap((d0) => [d0.min, d0.max]).map((x) => String(x).split('.')[1]?.length ?? 0)));
  const them = (x: number) => {
    if (x < N_MIN || x > N_MAX || ra.some((m) => Math.abs(m.n - x) < 1e-9)) return;
    ra.push({ n: x, chu: soViet(x, chuSo) });
  };
  for (const d0 of doan) { them(d0.min); them(d0.max); }
  return ra.slice(0, 4);
}

const MAU_TIA = '#f3ecd8';
/** Màu đá rất sáng (kim cương không màu): nét giác vẽ tối để còn thấy. */
const laSang = (hex: string) => {
  const x = hex.replace('#', '');
  if (x.length < 6) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.7;
};
const MAU_CHAN = '#8a969c';
const VANG = '#f6f019';

/** Trạng thái đo (v3 PD-10): đã đo = người dùng đã đổi góc đáy, chiết suất hay chọn số của bài. */
export type TrangThaiGiacCat = { daChinh: boolean };
export const khaiDoGiacCat: KhaiDo<TrangThaiGiacCat> = {
  trangThaiDau: { daChinh: false },
  thaoTacDo: () => ({ daChinh: true }),
  daDo: (t) => t.daChinh,
};

const dungCu: DungCuXuong = {
  khaiDo: khaiDoGiacCat,
  async gan(vung, nc): Promise<PhienDungCu> {
    napCss();
    let da = nc.da;
    let so = nc.so ?? null;
    let moc = mocBai(da);
    let n = moc[0]?.n ?? 1.54;
    let nChu = moc[0]?.chu ?? soViet(n, 2);
    let gocDay = 40;
    let viTri = 0.3;
    let kq = quet(n, gocDay);
    let cauCu = '';

    // ---------- A. Vùng nhìn ----------
    const khung = h('div', {
      class: 'xq-khung', tabindex: 0, role: 'group',
      'aria-label': 'Mặt đá nhìn từ trên. Mũi tên trái phải dời tia đang soi, lên xuống đổi góc đáy.',
    });
    const goiY = h('p', { class: 'xq-goi-y', style: 'top:.6rem;bottom:auto', text: 'Chạm mặt đá để chọn tia.' });
    khung.append(goiY);
    vung.nhin.append(khung);
    let dia: { cx: number; cy: number; R: number } | null = null;
    const cvA = taoCanvas(khung, veA);

    // ---------- B. Núm ----------
    const ghi = gop(1200, () => nc.baoTrangThai({ daChinh: true } satisfies TrangThaiGiacCat, `đáy ${gocDay}°, n ${nChu}: ${trangThai(kq).ngan}`));
    const truDay = thanhTruot({
      nhan: 'Góc đáy', min: DAY_MIN, max: DAY_MAX, buoc: 1, gt: gocDay,
      hien: (v) => `${v}°`, doc: (v) => `${v} độ`,
      doi: (v) => { gocDay = v; capNhat(); }, xong: () => ghi.goi(),
    });
    const truN = thanhTruot({
      nhan: 'Chiết suất', min: N_MIN, max: N_MAX, buoc: 0.01, gt: n,
      hien: () => nChu,
      doi: (v) => { n = v; nChu = soViet(v, 2); capNhat(); }, xong: () => ghi.goi(),
    });
    const hangMoc = h('div', { class: 'xq-hang' });
    const chuMoc = h('p', { class: 'xq-chu' });
    const tenViTri = (v: number) => (v < 0.12 ? 'giữa đá' : v < BAN ? 'trên mặt bàn' : 'trên vương miện');
    const truTia = thanhTruot({
      nhan: 'Tia đang soi', min: 0, max: 95, buoc: 1, gt: Math.round(viTri * 100),
      hien: (v) => tenViTri(v / 100), doi: (v) => { viTri = v / 100; veHai(); },
    });
    vung.num.append(h('div', { class: 'xq-num' },
      truDay.el,
      h('div', { class: 'xq-truot' }, truN.el, chuMoc),
      truTia.el,
      h('p', { class: 'xq-chu', text: 'Mặt cắt 2D, vương miện và mặt bàn giữ cố định. Hình minh hoạ, không phải số đo.' }),
    ));

    function veMoc() {
      hangMoc.replaceChildren();
      chuMoc.hidden = moc.length > 0;
      if (!moc.length) {
        chuMoc.textContent = `Bài chưa ghi chiết suất cho ${da.ten.toLocaleLowerCase('vi')}. Kéo thanh để thử.`;
        vung.num.querySelector(':scope > .xg-bai-ghi')?.remove();
        return;
      }
      datBaiGhi(vung.num, [`Chiết suất của ${da.ten}, bấm để đặt:`, hangMoc]);
      for (const m of moc) {
        const b = h('button', {
          type: 'button', class: 'xq-nut', text: m.chu,
          'aria-pressed': String(Math.abs(m.n - n) < 1e-9), 'aria-label': `Đặt chiết suất ${m.chu} theo bài`,
        });
        b.addEventListener('click', () => {
          n = m.n; nChu = m.chu;
          truN.dat(n, n);
          capNhat();
          ghi.goi();
        });
        hangMoc.append(b);
      }
    }

    // ---------- C. Vì sao ----------
    const visao = h('div', { class: 'xq-visao' });
    vung.viSao.append(visao);
    const cvC = taoCanvas(visao, veC, 0.92);
    const chuC = h('p', { class: 'xq-chu' });
    visao.append(chuC, h('p', { class: 'xq-minh-hoa', text: 'Kéo dọc trong sơ đồ để đổi góc đáy. Tia sáng màu ngà; tia lọt ra ngoài màu xám, có vạch chặn ở cuối.' }));
    let soDoC: { s: number; ox: number; oy: number } | null = null;

    function capNhat() {
      kq = quet(n, gocDay);
      for (const b of hangMoc.querySelectorAll('button')) {
        const m = moc.find((x) => x.chu === b.textContent);
        b.setAttribute('aria-pressed', String(!!m && Math.abs(m.n - n) < 1e-9));
      }
      veHai();
      const cau = trangThai(kq).cau;
      if (cau !== cauCu) { cauCu = cau; baoThay(vung.nhin, cau); }
    }
    function veHai() {
      cvA.ve();
      cvC.ve();
      const tia = doTia(viTri * 0.999, n, hinhDa(gocDay));
      chuC.textContent = !tia.chamDau
        ? 'Tia này không chạm đáy.'
        : tia.chamDau.tir
          ? `Tia chạm đáy nghiêng hơn góc tới hạn nên phản xạ toàn phần${tia.loai === 'sang' ? ', rồi dội lên mắt.' : tia.loai === 'tat' ? ', nhưng tới đáy bên kia thì lọt ra: vùng tối.' : '.'}`
          : 'Tia chạm đáy chưa đủ nghiêng nên lọt thẳng ra ngoài: cửa sổ.';
    }

    function phanDa(): { ten: string; n: number; nChu: string; mau: string; kq: KetQua; chinh: boolean }[] {
      const ds = [{ ten: da.ten, n, nChu, mau: da.mau, kq, chinh: true }];
      if (so) {
        const m = mocBai(so)[0];
        if (m) ds.push({ ten: so.ten, n: m.n, nChu: m.chu, mau: so.mau, kq: quet(m.n, gocDay), chinh: false });
      }
      return ds;
    }

    function veA(ctx: CanvasRenderingContext2D, w: number, hh: number) {
      const ds = phanDa();
      const cot = ds.length;
      const rong = w / cot;
      const R = Math.max(30, Math.min(rong * 0.4, (hh - 150) / 2));
      ctx.font = phong(15, 500);
      ctx.textAlign = 'center';
      ds.forEach((p, i) => {
        const cx = rong * (i + 0.5), cy = 74 + R + 6;
        if (p.chinh) dia = { cx, cy, R };
        ctx.fillStyle = '#fff';
        ctx.fillText(p.ten, cx, 52);
        ctx.fillStyle = '#c9d4d9';
        ctx.font = phong(13, 400);
        ctx.fillText(`chiết suất ${p.nChu}`, cx, 70);
        ctx.font = phong(15, 500);
        veMat(ctx, cx, cy, R, p.mau, p.kq, p.chinh ? viTri : null);
        veThanh(ctx, cx - R, cy + R + 14, 2 * R, p.mau, p.kq);
      });
      // Chú giải
      const y = hh - 22;
      const muc: [string, string][] = [['Sáng', tron('#9aa7ad', '#ffffff', 0.35)], ['Cửa sổ', '#b7c2c7'], ['Tắt sáng', '#151d23']];
      ctx.font = phong(13, 400);
      ctx.textAlign = 'left';
      let x = 12;
      for (const [chu, mau] of muc) {
        ctx.fillStyle = mau;
        ctx.strokeStyle = 'rgba(255,255,255,.5)';
        ctx.fillRect(x, y - 10, 14, 14);
        ctx.strokeRect(x + 0.5, y - 9.5, 13, 13);
        ctx.fillStyle = '#e4ebee';
        ctx.fillText(chu, x + 20, y + 1);
        x += 26 + ctx.measureText(chu).width + 14;
      }
    }

    function mauLoai(mau: string, l: LoaiTia) {
      return l === 'sang' ? tron(mau, '#ffffff', 0.35) : l === 'cua-so' ? tron(mau, '#c9d3d8', 0.62) : tron(mau, '#0d1318', 0.82);
    }

    function veMat(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, mau: string, k: KetQua, chon: number | null) {
      // Vành theo loại tia, từ ngoài vào trong.
      for (let i = SO_VONG - 1; i >= 0; i--) {
        ctx.beginPath();
        ctx.arc(cx, cy, (R * (i + 1)) / SO_VONG, 0, Math.PI * 2);
        ctx.fillStyle = mauLoai(mau, k.vong[i]);
        ctx.fill();
      }
      // Cửa sổ: thấy chữ in phía sau đá (nhìn xuyên được).
      ctx.save();
      const clip = new Path2D();
      let co = false;
      for (let i = 0; i < SO_VONG; i++) {
        if (k.vong[i] !== 'cua-so') continue;
        co = true;
        clip.arc(cx, cy, (R * (i + 1)) / SO_VONG, 0, Math.PI * 2);
        clip.closePath();
        if (i > 0) { clip.moveTo(cx + (R * i) / SO_VONG, cy); clip.arc(cx, cy, (R * i) / SO_VONG, 0, Math.PI * 2, true); clip.closePath(); }
      }
      if (co) {
        ctx.clip(clip, 'evenodd');
        ctx.fillStyle = 'rgba(40,52,60,.45)';
        const buoc = Math.max(7, R / 9);
        for (let y = cy - R + buoc / 2, hang = 0; y < cy + R; y += buoc, hang++) {
          for (let x = cx - R + ((hang * 13) % 17); x < cx + R; ) {
            const dai = 6 + ((x * 7 + hang * 11) % 19);
            ctx.fillRect(x, y, dai, Math.max(2, buoc * 0.28));
            x += dai + 4;
          }
        }
      }
      ctx.restore();
      // Nét giác: mặt bàn bát giác và tám cạnh sao (minh hoạ).
      ctx.strokeStyle = laSang(mau) ? 'rgba(19,33,42,.28)' : 'rgba(255,255,255,.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let j = 0; j <= 8; j++) {
        const a = (j / 8) * Math.PI * 2 + Math.PI / 8;
        const x = cx + Math.cos(a) * R * BAN, y = cy + Math.sin(a) * R * BAN;
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2 + Math.PI / 8;
        ctx.moveTo(cx + Math.cos(a) * R * BAN, cy + Math.sin(a) * R * BAN);
        const b = a + Math.PI / 8;
        ctx.lineTo(cx + Math.cos(b) * R, cy + Math.sin(b) * R);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (chon != null) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = VANG;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(2, R * chon), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(cx + R * chon, cy, 6, 0, Math.PI * 2);
        ctx.fillStyle = VANG;
        ctx.fill();
      }
    }

    function veThanh(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, mau: string, k: KetQua) {
      let x0 = x;
      for (const l of ['sang', 'cua-so', 'tat'] as LoaiTia[]) {
        const ww = w * k.ti[l];
        ctx.fillStyle = mauLoai(mau, l);
        ctx.fillRect(x0, y, ww, 8);
        x0 += ww;
      }
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 7);
    }

    function veC(ctx: CanvasRenderingContext2D, w: number, hh: number) {
      ctx.fillStyle = '#2b3a46';
      ctx.fillRect(0, 0, w, hh);
      const sauMax = Math.tan((DAY_MAX * Math.PI) / 180);
      const s = Math.min((w - 24) / 2.3, (hh - 24) / (CAO_VUONG + sauMax + 1.2));
      const ox = w / 2, oy = 12 + (CAO_VUONG + 0.6) * s;
      soDoC = { s, ox, oy };
      const X = (p: Diem): Diem => [ox + p[0] * s, oy - p[1] * s];
      const canh = hinhDa(gocDay);
      // Đá
      ctx.beginPath();
      canh.forEach((c, i) => { const [x, y] = X(c.a); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.closePath();
      ctx.fillStyle = tron(da.mau, '#2b3a46', 0.55);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.moveTo(...X([-1, 0])); ctx.lineTo(...X([1, 0])); ctx.stroke();
      ctx.setLineDash([]);
      // Nhãn
      ctx.font = phong(12, 400);
      ctx.fillStyle = '#c9d4d9';
      ctx.textAlign = 'center';
      ctx.fillText('mặt bàn', ...X([0, CAO_VUONG + 0.07]));
      ctx.textAlign = 'left';
      const [gx, gy] = X([-1, 0]);
      ctx.fillText('đáy', gx + 4, gy + 30);
      // Cung góc đáy (số người dùng đặt)
      const r = 28;
      const a = (gocDay * Math.PI) / 180;
      ctx.strokeStyle = VANG;
      ctx.beginPath();
      ctx.arc(gx, gy, r, 0, a);
      ctx.stroke();
      ctx.fillStyle = VANG;
      ctx.fillText(`${gocDay}°`, gx + r + 4, gy + 14);
      // Chóp đáy: nắm kéo
      const [cx, cy] = X([0, -Math.tan(a)]);
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.strokeStyle = VANG;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Tia: tia đang soi đậm, hai tia mờ.
      const cac = [0.18, 0.72].filter((v) => Math.abs(v - viTri) > 0.06);
      for (const v of cac) veTia(ctx, doTia(v * 0.999, n, canh), X, 0.35, false);
      veTia(ctx, doTia(viTri * 0.999, n, canh), X, 1, true);
    }

    function veTia(ctx: CanvasRenderingContext2D, t: Tia, X: (p: Diem) => Diem, alpha: number, chinh: boolean) {
      if (t.diem.length < 2) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineWidth = chinh ? 2.2 : 1.4;
      ctx.strokeStyle = MAU_TIA;
      ctx.beginPath();
      t.diem.forEach((p, i) => { const [x, y] = X(p); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
      muiTen(ctx, X(t.diem[0]), X(t.diem[1]), MAU_TIA);
      const cuoi = t.diem[t.diem.length - 1];
      if (t.ra) {
        const dai = t.raQua === 'day' ? 0.45 : 0.55;
        const den: Diem = [cuoi[0] + t.ra[0] * dai, cuoi[1] + t.ra[1] * dai];
        const [x0, y0] = X(cuoi), [x1, y1] = X(den);
        ctx.strokeStyle = t.raQua === 'day' ? MAU_CHAN : MAU_TIA;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        if (t.raQua === 'day') {
          // Vạch chặn ở cuối tia lọt ra.
          const l = Math.hypot(x1 - x0, y1 - y0) || 1;
          const px = (-(y1 - y0) / l) * 6, py = ((x1 - x0) / l) * 6;
          ctx.beginPath(); ctx.moveTo(x1 - px, y1 - py); ctx.lineTo(x1 + px, y1 + py); ctx.stroke();
        } else muiTen(ctx, [x0, y0], [x1, y1], MAU_TIA);
      }
      if (chinh && t.chamDau) {
        // Pháp tuyến nét đứt tại lần chạm đáy đầu.
        const p = t.chamDau.diem, nn = t.chamDau.n;
        const [ax, ay] = X([p[0] - nn[0] * 0.28, p[1] - nn[1] * 0.28]);
        const [bx, by] = X([p[0] + nn[0] * 0.28, p[1] + nn[1] * 0.28]);
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(255,255,255,.55)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    function muiTen(ctx: CanvasRenderingContext2D, a: Diem, b: Diem, mau: string) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      const mx = a[0] + (b[0] - a[0]) * 0.6, my = a[1] + (b[1] - a[1]) * 0.6;
      ctx.beginPath();
      ctx.moveTo(mx + ux * 5, my + uy * 5);
      ctx.lineTo(mx - ux * 4 - uy * 4, my - uy * 4 + ux * 4);
      ctx.lineTo(mx - ux * 4 + uy * 4, my - uy * 4 - ux * 4);
      ctx.closePath();
      ctx.fillStyle = mau;
      ctx.fill();
    }

    // ---------- Thao tác ----------
    const datDay = (v: number) => {
      const g = Math.round(Math.min(DAY_MAX, Math.max(DAY_MIN, v)));
      if (g === gocDay) return;
      gocDay = g;
      truDay.dat(g);
      capNhat();
    };
    const datTia = (v: number) => {
      viTri = Math.min(0.95, Math.max(0, v));
      truTia.dat(Math.round(viTri * 100));
      veHai();
    };

    let keoA = false;
    const chamA = (e: PointerEvent) => {
      if (!dia) return;
      const r = cvA.cv.getBoundingClientRect();
      const dx = e.clientX - r.left - dia.cx, dy = e.clientY - r.top - dia.cy;
      datTia(Math.hypot(dx, dy) / dia.R);
    };
    const xuongA = (e: PointerEvent) => {
      if (!dia) return;
      const r = cvA.cv.getBoundingClientRect();
      if (Math.hypot(e.clientX - r.left - dia.cx, e.clientY - r.top - dia.cy) > dia.R * 1.08) return;
      keoA = true;
      cvA.cv.setPointerCapture(e.pointerId);
      chamA(e);
    };
    const diA = (e: PointerEvent) => { if (keoA) chamA(e); };
    const lenA = () => { keoA = false; };
    cvA.cv.addEventListener('pointerdown', xuongA);
    cvA.cv.addEventListener('pointermove', diA);
    cvA.cv.addEventListener('pointerup', lenA);
    cvA.cv.addEventListener('pointercancel', lenA);

    let keoC = false;
    const chamC = (e: PointerEvent) => {
      if (!soDoC) return;
      const r = cvC.cv.getBoundingClientRect();
      const y = (soDoC.oy - (e.clientY - r.top)) / soDoC.s; // y < 0 dưới gờ đai
      if (y >= -0.05) return;
      datDay((Math.atan(-y) * 180) / Math.PI);
    };
    const xuongC = (e: PointerEvent) => { keoC = true; cvC.cv.setPointerCapture(e.pointerId); chamC(e); };
    const diC = (e: PointerEvent) => { if (keoC) chamC(e); };
    const lenC = () => { if (keoC) { keoC = false; ghi.goi(); } };
    cvC.cv.addEventListener('pointerdown', xuongC);
    cvC.cv.addEventListener('pointermove', diC);
    cvC.cv.addEventListener('pointerup', lenC);
    cvC.cv.addEventListener('pointercancel', lenC);

    const phim = (e: KeyboardEvent) => {
      const lon = e.shiftKey;
      if (e.key === 'ArrowLeft') datTia(viTri - (lon ? 0.1 : 0.02));
      else if (e.key === 'ArrowRight') datTia(viTri + (lon ? 0.1 : 0.02));
      else if (e.key === 'ArrowUp') { datDay(gocDay + (lon ? 5 : 1)); ghi.goi(); }
      else if (e.key === 'ArrowDown') { datDay(gocDay - (lon ? 5 : 1)); ghi.goi(); }
      else return;
      e.preventDefault();
    };
    khung.addEventListener('keydown', phim);

    veMoc();
    capNhat();

    return {
      huy() {
        ghi.huy();
        khung.removeEventListener('keydown', phim);
        cvA.huy();
        cvC.huy();
        khung.remove();
        visao.remove();
        vung.num.replaceChildren();
      },
      doiDa(d, s) {
        da = d;
        so = s ?? null;
        moc = mocBai(da);
        if (moc[0]) { n = moc[0].n; nChu = moc[0].chu; truN.dat(n, n); }
        veMoc();
        capNhat();
      },
    };
  },
};

export default dungCu;

// Cho thử nghiệm Node (không dùng ở trang).
export const _thu = { doTia, hinhDa, quet };

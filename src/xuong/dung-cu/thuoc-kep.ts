// Xưởng: thước kẹp (bài "Carat, kích thước và cân nặng"). Kẹp hai má vào đá rời theo từng chiều, đọc mm.
// Cách ghi theo bài: giác tròn "đường kính nhỏ nhất – lớn nhất × sâu", hình khác "dài × rộng × sâu".
// Ước khối lượng theo công thức của bài (IGS): số đo × tỷ trọng × hệ số theo hình; gờ đai dày/mỏng cộng trừ theo bài.
// Kích thước viên đá sinh ngẫu nhiên trong cỡ thường gặp: không phải số ngọc học.
import type { DaGame } from '../../game/kiem-dinh.ts';
import type { DungCuXuong, KhaiDo, NguCanhXuong, VungXuong } from '../hop-dong.ts';
import { baoThay } from '../khung.ts';
import { chonMot, congTac, napCss, nut, r2, so2, soTay, soViet, tao, thoat, tyTrongDaiDien } from '../can-do-2d.ts';

type Hinh = 'tron' | 'chu-nhat' | 'cabochon' | 'ngoc-trai' | 'tho';
type Chieu = 'c1' | 'c2' | 'sau';
type GoDai = 'mong' | 'vua' | 'hoi-day' | 'cuc-day';

const HINH_THEO_KIEU: Record<string, Hinh> = {
  tron: 'tron', 'nhin-ngang': 'tron', 'chu-nhat': 'chu-nhat',
  cabochon: 'cabochon', 'cabochon-van': 'cabochon', 'mat-meo': 'cabochon', 'anh-trang': 'cabochon', opal: 'cabochon',
  'ngoc-trai': 'ngoc-trai', 'tinh-the': 'tho',
};
/** Hệ số theo bảng của bài. Ngọc trai, đá thô: bài không có hệ số. */
const HE_SO: Partial<Record<Hinh, { so: number; ten: string }>> = {
  tron: { so: 0.0018, ten: 'giác tròn' },
  'chu-nhat': { so: 0.0026, ten: 'chữ nhật' },
  cabochon: { so: 0.0026, ten: 'cabochon vòm cao' },
};
/** Gờ đai: phần trăm cộng trừ theo bài (giác tròn và chữ nhật). */
const GO: Record<GoDai, { chu: string; lo: number; hi: number }> = {
  mong: { chu: 'mỏng', lo: -2, hi: -1 },
  vua: { chu: 'vừa', lo: 0, hi: 0 },
  'hoi-day': { chu: 'hơi dày', lo: 1, hi: 2 },
  'cuc-day': { chu: 'cực dày', lo: 7, hi: 10 },
};

type KichThuoc = { c1: number; c2: number; sau: number };

function sinhKichThuoc(h: Hinh): KichThuoc {
  const ng = (a: number, b: number) => a + Math.random() * (b - a);
  if (h === 'tron') {
    const d = r2(ng(5, 9));
    return { c1: d, c2: r2(d + ng(0.01, 0.05)), sau: r2(d * ng(0.59, 0.62)) };
  }
  if (h === 'chu-nhat') {
    const w = r2(ng(5, 8));
    return { c1: r2(w * ng(1.3, 1.5)), c2: w, sau: r2(w * ng(0.6, 0.66)) };
  }
  if (h === 'cabochon') {
    const w = r2(ng(6, 10));
    return { c1: r2(w * ng(1.25, 1.4)), c2: w, sau: r2(w * ng(0.45, 0.55)) };
  }
  if (h === 'ngoc-trai') {
    const d = r2(ng(6, 9));
    return { c1: d, c2: r2(d - ng(0.02, 0.2)), sau: r2(d - ng(0.05, 0.3)) };
  }
  const l = r2(ng(11, 18));
  return { c1: l, c2: r2(l * ng(0.45, 0.6)), sau: r2(l * ng(0.4, 0.5)) };
}

const PX = 12; // px mỗi mm
const MO_MAX = 25;
const X0 = 22; // mặt trong má cố định

/** Trạng thái đo (v3 PD-10): đã đo = đã ghi đủ ba chiều. */
export type TrangThaiThuocKep = { daGhi: Record<Chieu, boolean> };
export const khaiDoThuocKep: KhaiDo<TrangThaiThuocKep> = {
  trangThaiDau: { daGhi: { c1: false, c2: false, sau: false } },
  thaoTacDo: () => ({ daGhi: { c1: true, c2: true, sau: true } }),
  daDo: (t) => t.daGhi.c1 && t.daGhi.c2 && t.daGhi.sau,
};

const dungCu: DungCuXuong = {
  khaiDo: khaiDoThuocKep,
  async gan(vung: VungXuong, nc: NguCanhXuong) {
    napCss();
    let d = nc.da;
    let so = nc.so ?? null;
    let hinh: Hinh = 'tron';
    let kt: KichThuoc = sinhKichThuoc(hinh);
    let chieu: Chieu = 'c1';
    let mo = 15;
    let goDai: GoDai = 'vua';
    let daGhi: Partial<KichThuoc> = {};

    const tenChieu = (c: Chieu) => {
      if (c === 'sau') return hinh === 'ngoc-trai' ? 'Đường kính 3' : hinh === 'tho' ? 'Dày' : 'Sâu';
      if (hinh === 'tron' || hinh === 'ngoc-trai') return c === 'c1' ? 'Đường kính 1' : 'Đường kính 2';
      return c === 'c1' ? 'Dài' : 'Rộng';
    };
    const lechDuoc = () => hinh !== 'chu-nhat' && hinh !== 'tho';

    /** Số đo thật theo chiều; lệch tâm thì má chỉ chạm một dây cung. */
    const doThat = (c: Chieu) => {
      const v = kt[c];
      return c !== 'sau' && ctLech.bat() && lechDuoc() ? v * Math.sqrt(1 - 0.42 * 0.42) : v;
    };

    // ---------- Vùng A ----------
    const khungHinh = tao('div', { tabindex: '0', 'aria-label': 'Thước kẹp. Mũi tên trái phải để đóng mở má kẹp, Enter để ghi.' });
    const docSoMan = tao('p', { class: 'xd-an' });
    // Số cân đứng / nhảy hiện ở dòng "Bạn đang thấy" của trang (aria-live ở đó).
    new MutationObserver(() => { if (docSoMan.textContent) baoThay(vung.nhin, docSoMan.textContent); })
      .observe(docSoMan, { childList: true, characterData: true, subtree: true });
    const nhin = tao('div', { class: 'xd-nhin' }, khungHinh, docSoMan);
    khungHinh.addEventListener('keydown', (e) => {
      const buoc = e.shiftKey ? 1 : 0.05;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') datMo(mo - buoc);
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') datMo(mo + buoc);
      else if (e.key === 'Home') datMo(0);
      else if (e.key === 'End') datMo(MO_MAX);
      else if (e.key === 'Enter') ghi();
      else return;
      e.preventDefault();
    });

    // ---------- Vùng B ----------
    const truot = tao('input', { class: 'xd-truot', id: 'xtk-mo', type: 'range', min: 0, max: MO_MAX, step: 0.05, value: mo });
    const raMo = tao('output', { for: 'xtk-mo' });
    truot.addEventListener('input', () => datMo(Number(truot.value)));
    const bKep = nut('Kẹp sát', () => datMo(0));
    const bMo = nut('Mở rộng', () => datMo(MO_MAX));
    const bGhi = nut('Ghi số này', () => ghi(), 'xd-chinh');
    const bLam = nut('Đo lại từ đầu', () => { daGhi = {}; so_.xoa(); veUoc(); });

    const hopChieu = tao('div', { class: 'xd-nhom' });
    let chonChieu = taoChonChieu();
    function taoChonChieu() {
      return chonMot<Chieu>('xtk-chieu', 'Chiều đo', (['c1', 'c2', 'sau'] as Chieu[]).map((c) => ({ gt: c, chu: tenChieu(c) })),
        chieu, (c) => { chieu = c; datMo(mo); });
    }
    const ctLech = congTac('Kẹp lệch tâm', () => datMo(mo));
    const chonGo = chonMot<GoDai>('xtk-go', 'Gờ đai', (Object.keys(GO) as GoDai[]).map((g) => ({ gt: g, chu: GO[g].chu })),
      goDai, (g) => { goDai = g; veUoc(); });
    const uoc = tao('div', { class: 'xd-cong-thuc', 'aria-live': 'polite' });

    const so_ = soTay();
    const hopSai = tao('fieldset', { class: 'xd-nhom' }, tao('legend', { text: 'Thử làm sai' }), tao('div', { class: 'xd-hang' }, ctLech.el));
    const num = tao('div', { class: 'xd-num' },
      hopChieu,
      tao('div', {},
        tao('div', { class: 'xd-truot-nhan' }, tao('label', { for: 'xtk-mo', text: 'Độ mở má kẹp' }), raMo),
        truot,
        tao('div', { class: 'xd-hang' }, bKep, bMo, bGhi)),
      hopSai,
      so_.el,
      tao('fieldset', { class: 'xd-nhom' }, tao('legend', { text: 'Ước khối lượng' }), chonGo.el, uoc),
      tao('div', { class: 'xd-hang' }, bLam),
    );

    // ---------- Vùng C ----------
    const viSao = tao('div', { class: 'xd-visao' });

    function datMo(v: number) {
      const that = doThat(chieu);
      const cham = v <= that + 1e-9;
      mo = Math.min(MO_MAX, Math.max(that, Math.round(v * 20) / 20));
      truot.value = String(mo);
      raMo.textContent = `${so2(mo)} mm`;
      truot.setAttribute('aria-valuetext', `${so2(mo)} mi-li-mét${cham ? ', má chạm đá' : ''}`);
      docSoMan.textContent = cham ? `Má chạm đá: ${so2(mo)} mm.` : '';
      bGhi.disabled = !cham;
      veHinh(cham);
      veViSao();
    }

    function ghi() {
      if (mo > doThat(chieu) + 1e-9) {
        docSoMan.textContent = 'Má kẹp chưa chạm đá.';
        return;
      }
      daGhi[chieu] = mo;
      so_.them(`${tenChieu(chieu)}: ${so2(mo)} mm${ctLech.bat() && lechDuoc() ? ' (lệch tâm)' : ''}`);
      veUoc();
    }

    function chuoiGhi(): string | null {
      const { c1, c2, sau } = daGhi;
      if (c1 == null || c2 == null || sau == null) return null;
      if (hinh === 'tron') return `${so2(Math.min(c1, c2))} – ${so2(Math.max(c1, c2))} × ${so2(sau)} mm`;
      return `${so2(c1)} × ${so2(c2)} × ${so2(sau)} mm`;
    }

    function uocCt(x: DaGame, s: KichThuoc, hs: number): number | null {
      const sg = tyTrongDaiDien(x);
      if (!sg) return null;
      const a = hinh === 'tron' ? (s.c1 + s.c2) / 2 : s.c1;
      const b = hinh === 'tron' ? a : s.c2;
      return a * b * s.sau * sg * hs;
    }

    function veUoc() {
      const ghiChu = chuoiGhi();
      const hs = HE_SO[hinh];
      nc.baoTrangThai({ daGhi: { c1: daGhi.c1 != null, c2: daGhi.c2 != null, sau: daGhi.sau != null } } satisfies TrangThaiThuocKep, ghiChu);
      chonGo.el.hidden = !(hinh === 'tron' || hinh === 'chu-nhat');
      if (!ghiChu) {
        const con = (['c1', 'c2', 'sau'] as Chieu[]).filter((c) => daGhi[c] == null).map(tenChieu);
        uoc.textContent = `Còn thiếu: ${con.join(', ').toLocaleLowerCase('vi')}.`;
        return;
      }
      if (!hs) {
        uoc.textContent = `${ghiChu}. ${hinh === 'tho' ? 'Công thức ước chỉ dùng cho đá đã mài.' : 'Bài không có hệ số cho ngọc trai.'}`;
        return;
      }
      const s = daGhi as KichThuoc;
      const sg = tyTrongDaiDien(d);
      const m = uocCt(d, s, hs.so);
      uoc.replaceChildren();
      uoc.append(tao('p', { text: ghiChu }));
      if (m == null || !sg) {
        uoc.append(tao('p', { class: 'xd-mo', text: `Bài chưa ghi tỷ trọng cho ${d.ten}.` }));
        return;
      }
      const a = hinh === 'tron' ? (s.c1 + s.c2) / 2 : s.c1;
      const b = hinh === 'tron' ? a : s.c2;
      const go = chonGo.el.hidden ? GO.vua : GO[goDai];
      const lo = m * (1 + go.lo / 100), hi = m * (1 + go.hi / 100);
      const ra = go.lo === go.hi ? `≈ ${so2(m)} ct` : `≈ ${so2(lo)}–${so2(hi)} ct`;
      uoc.append(tao('p', { text: `${soViet(Math.round(a * 1000) / 1000)} × ${soViet(Math.round(b * 1000) / 1000)} × ${so2(s.sau)} × ${soViet(sg)} × ${soViet(hs.so)} ${ra}` }));
      uoc.append(tao('p', { class: 'xd-chu-nho', text: `Hệ số ${hs.ten}, tỷ trọng ${d.ten}${go.lo !== 0 || go.hi !== 0 ? `, gờ ${go.chu} ${go.lo > 0 ? '+' : ''}${go.lo}–${go.hi}%` : ''}.` }));
      if (so) {
        const mb = uocCt(so, s, hs.so);
        if (mb != null) uoc.append(tao('p', { text: `Cùng cỡ, ${so.ten} (tỷ trọng ${soViet(tyTrongDaiDien(so)!)}): ≈ ${so2(mb)} ct` }));
      }
    }

    /** Hình đá trong mặt phẳng thước: mép trái chạm má cố định, dài w theo trục đo. */
    function hinhDa(w: number, cy: number): string {
      const x0 = X0, mau = thoat(d.mau), net = 'stroke="rgba(255,255,255,.8)" stroke-width="1" stroke-linejoin="round"';
      const nhinNgang = chieu === 'sau';
      const h2 = (nhinNgang ? kt.c1 : chieu === 'c1' ? kt.c2 : kt.c1) * PX; // chiều vuông góc
      const cx = x0 + w / 2;
      if (hinh === 'ngoc-trai') return `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h2 / 2}" fill="${mau}" ${net}/><ellipse cx="${cx - w * 0.15}" cy="${cy - w * 0.15}" rx="${w * 0.1}" ry="${w * 0.07}" fill="rgba(255,255,255,.5)"/>`;
      if (hinh === 'tho') {
        const h = h2 / 2;
        const p = [[x0, cy - h * 0.2], [x0 + w * 0.25, cy - h], [x0 + w * 0.7, cy - h * 0.85], [x0 + w, cy - h * 0.1], [x0 + w * 0.8, cy + h * 0.9], [x0 + w * 0.3, cy + h]];
        return `<polygon points="${p.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${mau}" ${net}/>`;
      }
      if (nhinNgang) {
        // Nhìn ngang: mặt bàn tựa má cố định, chóp đáy (hoặc đỉnh vòm) chạm má trượt.
        const hh = (hinh === 'chu-nhat' ? kt.c2 : kt.c1) * PX / 2;
        if (hinh === 'cabochon') return `<path d="M${x0} ${cy - hh} Q${x0 + w * 1.33} ${cy} ${x0} ${cy + hh} Z" fill="${mau}" ${net}/>`;
        const vm = w * 0.27, t = hh * 0.57;
        const p = [[x0, cy - t], [x0 + vm, cy - hh], [x0 + vm + 2, cy - hh], [x0 + w, cy], [x0 + vm + 2, cy + hh], [x0 + vm, cy + hh], [x0, cy + t]];
        return `<polygon points="${p.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${mau}" ${net}/><line x1="${x0 + vm + 1}" y1="${cy - hh}" x2="${x0 + vm + 1}" y2="${cy + hh}" stroke="rgba(255,255,255,.5)" stroke-width=".8"/>`;
      }
      if (hinh === 'chu-nhat') {
        const hh = h2 / 2, c = Math.min(w, h2) * 0.14;
        const o = `M${x0 + c} ${cy - hh} H${x0 + w - c} L${x0 + w} ${cy - hh + c} V${cy + hh - c} L${x0 + w - c} ${cy + hh} H${x0 + c} L${x0} ${cy + hh - c} V${cy - hh + c} Z`;
        const i = w * 0.22, j = hh * 0.45;
        return `<path d="${o}" fill="${mau}" ${net}/><rect x="${x0 + i}" y="${cy - j}" width="${w - 2 * i}" height="${2 * j}" fill="none" stroke="rgba(255,255,255,.5)" stroke-width=".8"/>`;
      }
      if (hinh === 'cabochon') return `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h2 / 2}" fill="${mau}" ${net}/><ellipse cx="${cx - w * 0.12}" cy="${cy - h2 * 0.15}" rx="${w * 0.14}" ry="${h2 * 0.08}" fill="rgba(255,255,255,.35)"/>`;
      // giác tròn nhìn từ trên: đường tròn + mặt bàn bát giác
      const r = w / 2, t = r * 0.57;
      const bg = Array.from({ length: 8 }, (_, k) => {
        const g = (k * Math.PI) / 4 + Math.PI / 8;
        return `${(cx + t * Math.cos(g)).toFixed(1)},${(cy + t * Math.sin(g)).toFixed(1)}`;
      }).join(' ');
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${mau}" ${net}/><polygon points="${bg}" fill="none" stroke="rgba(255,255,255,.5)" stroke-width=".8"/>`;
    }

    function veHinh(cham: boolean) {
      const that = kt[chieu] * PX;
      const lech = ctLech.bat() && lechDuoc() && chieu !== 'sau';
      const vuong = (chieu === 'sau' ? kt.c1 : chieu === 'c1' ? kt.c2 : kt.c1) * PX;
      const cyMui = Math.max(104, 60 + vuong / 2); // mũi má kẹp
      const cyDa = lech ? cyMui + 0.42 * (vuong / 2) : cyMui;
      const xm = X0 + mo * PX;
      const dX = lech ? -(that - doThat(chieu) * PX) / 2 : 0;
      let s = `<svg viewBox="0 0 340 ${Math.max(200, cyDa + vuong / 2 + 16)}" role="img" aria-label="${thoat(`Thước kẹp đo ${tenChieu(chieu).toLocaleLowerCase('vi')} của ${d.ten}. Đọc ${so2(mo)} mm.${cham ? ' Má đã chạm đá.' : ''}`)}">`;
      // thân thước + vạch mm
      s += '<rect x="8" y="26" width="326" height="22" rx="2" fill="#c9d3d8"/>';
      for (let v = 0; v <= MO_MAX; v++) {
        const x = X0 + v * PX, dai = v % 5 === 0;
        s += `<line x1="${x}" y1="26" x2="${x}" y2="${dai ? 38 : 33}" stroke="#13212a" stroke-width="${dai ? 1.2 : .7}"/>`;
        if (dai) s += `<text x="${x}" y="46" font-size="8" text-anchor="middle" fill="#13212a">${v}</text>`;
      }
      // má cố định (mũi nhọn ở cyMui)
      s += `<path d="M8 48 H${X0} V${cyMui - 6} L${X0} ${cyMui} L${X0 - 8} ${cyMui + 10} H8 Z" fill="#aab8c0" stroke="#e7edf0" stroke-width=".8"/>`;
      // đá (dời sang phải nếu lệch tâm để má trái chạm dây cung)
      s += `<g transform="translate(${dX} 0)">${hinhDa(that, cyDa)}</g>`;
      if (lech) s += `<line x1="${X0}" y1="${cyMui}" x2="${xm}" y2="${cyMui}" stroke="#f6f019" stroke-width="1" stroke-dasharray="3 2"/>`;
      // má trượt + hộp số
      s += `<path d="M${xm} 48 H${xm + 14} V${cyMui + 10} L${xm + 8} ${cyMui + 10} L${xm} ${cyMui} Z" fill="#aab8c0" stroke="${cham ? '#f6f019' : '#e7edf0'}" stroke-width="${cham ? 1.5 : .8}"/>`;
      const hx = Math.min(xm, 340 - 92);
      s += `<rect x="${hx}" y="4" width="88" height="48" rx="4" fill="#1b262e" stroke="#5d7280"/>`;
      s += `<rect x="${hx + 6}" y="10" width="76" height="22" rx="2" fill="#0f171c"/>`;
      s += `<text class="xd-man" x="${hx + 66}" y="27" text-anchor="end" font-size="15" fill="#fff">${so2(mo)}</text><text x="${hx + 69}" y="27" font-size="8" fill="#b9c7cf">mm</text>`;
      s += `<text x="12" y="${cyDa + vuong / 2 + 14}" font-size="11" fill="#dfe7eb">${thoat(d.ten)}, ${thoat(tenChieu(chieu).toLocaleLowerCase('vi'))}${chieu === 'sau' && (hinh === 'tron' || hinh === 'chu-nhat') ? ', nhìn ngang' : ''}</text>`;
      s += '</svg>';
      khungHinh.innerHTML = s;
    }

    function veViSao() {
      // Sơ đồ ba chiều: nhìn trên (dài, rộng) và nhìn ngang (sâu), tô chiều đang đo.
      const to = (c: Chieu) => (c === chieu ? '#0e6b5b' : '#52646b');
      const day = (c: Chieu) => (c === chieu ? 2.2 : 1);
      const mau = thoat(d.mau);
      const tron = hinh === 'tron' || hinh === 'ngoc-trai';
      let s = '<svg viewBox="0 0 320 120" role="img" aria-label="Sơ đồ ba chiều đo: nhìn từ trên đo hai chiều ngang, nhìn ngang đo chiều sâu từ mặt bàn tới chóp đáy.">';
      s += tron ? `<circle cx="70" cy="58" r="34" fill="${mau}" stroke="#13212a"/>` : `<rect x="30" y="34" width="80" height="48" rx="${hinh === 'chu-nhat' ? 4 : 24}" fill="${mau}" stroke="#13212a"/>`;
      s += `<line x1="${tron ? 36 : 30}" y1="100" x2="${tron ? 104 : 110}" y2="100" stroke="${to('c1')}" stroke-width="${day('c1')}"/><text x="70" y="114" font-size="10" text-anchor="middle" fill="${to('c1')}">${thoat(tenChieu('c1').toLocaleLowerCase('vi'))}</text>`;
      s += `<line x1="122" y1="${tron ? 24 : 34}" x2="122" y2="${tron ? 92 : 82}" stroke="${to('c2')}" stroke-width="${day('c2')}"/><text x="126" y="20" font-size="10" fill="${to('c2')}">${thoat(tenChieu('c2').toLocaleLowerCase('vi'))}</text>`;
      if (hinh === 'cabochon') s += `<path d="M190 82 Q240 20 290 82 Z" fill="${mau}" stroke="#13212a"/>`;
      else if (hinh === 'ngoc-trai' || hinh === 'tho') s += `<ellipse cx="240" cy="62" rx="40" ry="24" fill="${mau}" stroke="#13212a"/>`;
      else s += `<polygon points="200,40 280,40 292,50 240,92 188,50" fill="${mau}" stroke="#13212a"/><line x1="188" y1="50" x2="292" y2="50" stroke="#13212a" stroke-width=".6"/>`;
      s += `<line x1="304" y1="40" x2="304" y2="92" stroke="${to('sau')}" stroke-width="${day('sau')}"/><text x="240" y="112" font-size="10" text-anchor="middle" fill="${to('sau')}">${thoat(tenChieu('sau').toLocaleLowerCase('vi'))}${hinh === 'tron' || hinh === 'chu-nhat' ? ': mặt bàn tới chóp đáy' : ''}</text>`;
      s += '</svg>';
      viSao.innerHTML = s;
      const lech = ctLech.bat() && lechDuoc() && chieu !== 'sau';
      if (lech) viSao.append(tao('p', { class: 'xd-chu-nho', text: 'Lệch tâm: má kẹp chạm một dây cung, ngắn hơn đường kính.' }));
      viSao.append(tao('p', { class: 'xd-chu-nho', text: 'Khối lượng ≈ thể tích × tỷ trọng. Thể tích thay bằng số đo nhân hệ số theo hình.' }));
    }

    function gan(dMoi: DaGame, soMoi: DaGame | null) {
      const cu = hinh;
      d = dMoi;
      so = soMoi;
      hinh = HINH_THEO_KIEU[d.kieu] ?? 'tron';
      kt = sinhKichThuoc(hinh);
      daGhi = {};
      so_.xoa();
      if (cu !== hinh || !hopChieu.childElementCount) {
        chonChieu = taoChonChieu();
        hopChieu.replaceChildren(chonChieu.el);
      }
      hopSai.hidden = !lechDuoc();
      chieu = 'c1';
      chonChieu.dat(chieu);
      vung.nhin.replaceChildren(nhin);
      vung.num.replaceChildren(num);
      vung.viSao.replaceChildren(viSao);
      mo = MO_MAX;
      datMo(MO_MAX);
      veUoc();
    }

    gan(d, so);

    return {
      huy() {
        vung.nhin.replaceChildren();
        vung.num.replaceChildren();
        vung.viSao.replaceChildren();
      },
      doiDa(dMoi, soMoi) {
        gan(dMoi, soMoi ?? null);
      },
    };
  },
};

export default dungCu;

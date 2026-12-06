// Cảnh 2D của bàn thẩm định (không WebGL2, mất context, hoặc ?canh=2d): icon đá tự vẽ (src/icon-da.ts) và lớp
// bao thể SVG. Chuyển từ ban-tham-dinh.ts (V12–V14) ở bước KHUNG V15.
// Chế độ tập trung (V15, v15-chot.md mục 1.1 luật 5): dụng cụ không dùng không vẽ (lăng kính chỉ khi cầm khúc xạ kế,
// hàng cốc chỉ khi cầm chất lỏng); mẫu nằm giữa phần sân khấu không bị bảng điều khiển che (datVungTrong).
import { tao } from '../do-vui';
import { veIcon } from '../../icon-da';
import type { KieuBaoThe, MaDungCu, MaTuChoi, SongUV } from '../ban';
import type { MauVat } from '../../3d/ban';
import type { MauUv } from '../../3d/hop-dong';
import type { Canh } from './hop-dong';

const giam = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Cảnh 2D dự phòng (không WebGL2, mất context, hoặc ?canh=2d) ----------
const hatGiong = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const bamChu = (s: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
};
/** Màu hex nhân hệ số sáng (0–1). */
const toiMau = (hex: string, k: number) => {
  const h = hex.replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(h)) return '#333';
  const n = parseInt(h, 16);
  return '#' + [16, 8, 0].map((sh) => Math.round(((n >> sh) & 255) * k).toString(16).padStart(2, '0')).join('');
};

/** Lớp bao thể 2D (viewBox 0–100, viên đá ở giữa): mỗi KieuBaoThe một kiểu nét, chỉ minh hoạ như cảnh 3D. */
export function veBaoThe2D(ds: KieuBaoThe[], catKhaiRo: boolean, mau: string): string {
  const r = hatGiong(bamChu(mau + ds.join()));
  const trong = () => { // điểm ngẫu nhiên trong vòng bán kính 22 quanh tâm
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 22;
    return [50 + Math.cos(a) * d, 50 + Math.sin(a) * d] as const;
  };
  const f = (x: number) => x.toFixed(1);
  const out: string[] = [];
  const vanTay = (mauNet: string) => {
    for (let c = 0; c < 3; c++) {
      const [x, y] = trong();
      for (let k = 0; k < 4; k++) out.push(`<path d="M${f(x - 6)} ${f(y + k * 1.6)} q3 -2 6 0 t6 0" stroke="${mauNet}" stroke-width=".45" fill="none" opacity=".8"/>`);
    }
  };
  for (const kieu of ds) {
    if (kieu === 'kim') {
      const goc = r() * Math.PI;
      for (let i = 0; i < 10; i++) {
        const [x, y] = trong();
        const a = goc + (r() - 0.5) * 0.4, l = 8 + r() * 8;
        out.push(`<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + Math.cos(a) * l)}" y2="${f(y + Math.sin(a) * l)}" stroke="#fff8e5" stroke-width=".5" opacity=".85"/>`);
      }
    } else if (kieu === 'kim-uon') {
      for (let i = 0; i < 8; i++) {
        const [x, y] = trong();
        out.push(`<path d="M${f(x)} ${f(y)} q${f(4 + r() * 4)} ${f(-6 + r() * 12)} ${f(9 + r() * 5)} ${f(-3 + r() * 6)}" stroke="#fff8e5" stroke-width=".6" fill="none" opacity=".85"/>`);
      }
    } else if (kieu === 'bot') {
      for (let i = 0; i < 8; i++) {
        const [x, y] = trong();
        out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(1 + r() * 1.5)}" stroke="#fff" stroke-width=".5" fill="none" opacity=".85"/>`);
      }
    } else if (kieu === 'tinh-the') {
      for (let i = 0; i < 5; i++) {
        const [x, y] = trong();
        const s = 1.5 + r() * 1.5;
        const p = Array.from({ length: 6 }, (_, k) => `${f(x + Math.cos((k * Math.PI) / 3) * s)},${f(y + Math.sin((k * Math.PI) / 3) * s)}`).join(' ');
        out.push(`<polygon points="${p}" fill="rgba(255,255,255,.35)" stroke="#fff" stroke-width=".4"/>`);
      }
    } else if (kieu === 'van-tay') vanTay('#fff3d6');
    else if (kieu === 'tan-du') vanTay('#ffe6a8');
    else if (kieu === 'van-cong') {
      for (let i = 0; i < 4; i++) out.push(`<path d="M${f(28 + i * 3)} 72 A40 40 0 0 1 ${f(72 - i * 3)} 30" stroke="#fff" stroke-width=".5" fill="none" opacity=".5"/>`);
    } else if (kieu === 'vet-nut') {
      for (let i = 0; i < 3; i++) {
        let [x, y] = trong();
        const pts = [`${f(x)},${f(y)}`];
        for (let k = 0; k < 4; k++) { x += 2 + r() * 3; y += (r() - 0.5) * 6; pts.push(`${f(x)},${f(y)}`); }
        out.push(`<polyline points="${pts.join(' ')}" stroke="#fff" stroke-width=".6" fill="none" opacity=".8"/>`);
      }
    } else if (kieu === 'loe-mau') {
      for (let i = 0; i < 3; i++) {
        const [x, y] = trong();
        out.push(`<polygon points="${f(x)},${f(y)} ${f(x + 9)},${f(y - 3)} ${f(x + 7)},${f(y + 4)}" fill="${i % 2 ? '#ff9a3c' : '#3fa0ff'}" opacity=".6" style="mix-blend-mode:screen"/>`);
      }
    } else if (kieu === 'mau-tu') {
      const m = toiMau(mau, 0.4);
      for (let i = 0; i < 4; i++) {
        const [x, y] = trong();
        out.push(`<path d="M${f(x)} ${f(y)} q4 ${f(-2 + r() * 4)} 9 ${f(-1 + r() * 2)}" stroke="${m}" stroke-width=".8" fill="none" opacity=".9"/>`);
      }
    } else if (kieu === 'dom-den') {
      for (let i = 0; i < 30; i++) {
        const [x, y] = trong();
        out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.6 + r() * 0.6)}" fill="#000"/>`);
      }
    } else if (kieu === 'lop-ghep') {
      out.push('<line x1="22" y1="47" x2="78" y2="47" stroke="#fff" stroke-width="1" opacity=".75"/>',
        '<line x1="24" y1="55" x2="76" y2="55" stroke="#fff" stroke-width=".6" opacity=".5"/>');
    } else if (kieu === 'luoi') {
      for (let y = 30; y <= 70; y += 4.3) {
        for (let x = 28 + ((Math.round((y - 30) / 4.3) % 2) * 2.5); x <= 72; x += 5) {
          if ((x - 50) ** 2 + (y - 50) ** 2 <= 22 ** 2) out.push(`<circle cx="${f(x)}" cy="${f(y)}" r=".7" fill="#fff3d0" opacity=".8"/>`);
        }
      }
    }
  }
  if (catKhaiRo) out.push('<line x1="30" y1="66" x2="70" y2="34" stroke="#fff" stroke-width=".8" opacity=".9"/>');
  return out.join('');
}

// Ổ nhẫn 2D: đai phía dưới, chấu nhỏ (mặt bàn lộ) hay chấu dày ôm kín mặt đá.
const NHAN_2D = '<path class="bt-2d-dai" d="M14 66 Q50 118 86 66" stroke="#c9b27a" stroke-width="7" fill="none" stroke-linecap="round"/>'
  + '<g class="bt-2d-chau-lo" fill="#d9c48c" stroke="#7a6436" stroke-width=".8">'
  + '<rect x="22" y="22" width="6" height="9" rx="3"/><rect x="72" y="22" width="6" height="9" rx="3"/>'
  + '<rect x="22" y="69" width="6" height="9" rx="3"/><rect x="72" y="69" width="6" height="9" rx="3"/></g>'
  + '<g class="bt-2d-chau-che" fill="#d9c48c" stroke="#7a6436" stroke-width=".8">'
  + '<path d="M20 22 L42 38 L38 44 L16 28 Z"/><path d="M80 22 L58 38 L62 44 L84 28 Z"/>'
  + '<path d="M20 78 L42 62 L38 56 L16 72 Z"/><path d="M80 78 L58 62 L62 56 L84 72 Z"/>'
  + '<path d="M44 12 L56 12 L54 36 L46 36 Z"/><path d="M44 88 L56 88 L54 64 L46 64 Z"/></g>';

const KF_TU_CHOI: Record<MaTuChoi, Keyframe[]> = {
  // Đá thô hạ xuống lăng kính rồi bập bênh trên một đỉnh, tắt dần, không vọt lên.
  'tho-khong-phang': [
    { transform: 'translateY(0) rotate(0deg)' },
    { transform: 'translateY(22%) rotate(0deg)', offset: 0.25 },
    { transform: 'translateY(22%) rotate(8deg)', offset: 0.4 },
    { transform: 'translateY(22%) rotate(-6deg)', offset: 0.55 },
    { transform: 'translateY(22%) rotate(3deg)', offset: 0.7 },
    { transform: 'translateY(22%) rotate(-1deg)', offset: 0.82 },
    { transform: 'translateY(0) rotate(0deg)' },
  ],
  // Nhẫn chấu che hạ xuống, móng chấu chạm kính, khối nghiêng hở một khe, giữ rồi lùi.
  'chau-che': [
    { transform: 'translateY(0) rotate(0deg)' },
    { transform: 'translateY(20%) rotate(0deg)', offset: 0.3 },
    { transform: 'translateY(18%) rotate(7deg)', offset: 0.42 },
    { transform: 'translateY(18%) rotate(7deg)', offset: 0.85 },
    { transform: 'translateY(0) rotate(0deg)' },
  ],
  // Nhẫn đưa tới miệng cốc đầu tiên thì dừng.
  'kim-loai-nhan': [
    { transform: 'translate(0, 0)' },
    { transform: 'translate(-34%, 32%)', offset: 0.4 },
    { transform: 'translate(-34%, 32%)', offset: 0.75 },
    { transform: 'translate(0, 0)' },
  ],
};
const TINH_TU_CHOI: Record<MaTuChoi, string> = {
  'tho-khong-phang': 'translateY(22%) rotate(8deg)',
  'chau-che': 'translateY(18%) rotate(7deg)',
  'kim-loai-nhan': 'translate(-34%, 32%)',
};

export function taoCanh2D(khung: HTMLElement): Canh {
  const img = tao('img', { alt: '', class: 'bt-2d-da', width: '160', height: '160', draggable: 'false' });
  const lopBt = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lopBt.setAttribute('viewBox', '0 0 100 100');
  lopBt.setAttribute('class', 'bt-2d-lop-bt');
  lopBt.setAttribute('aria-hidden', 'true');
  const nhanSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  nhanSvg.setAttribute('viewBox', '0 0 100 100');
  nhanSvg.setAttribute('class', 'bt-2d-nhan');
  nhanSvg.setAttribute('aria-hidden', 'true');
  nhanSvg.innerHTML = NHAN_2D;
  const xoay = tao('div', { class: 'bt-2d-xoay' }, img, lopBt);
  const vat = tao('div', { class: 'bt-2d-vat' }, xoay, nhanSvg);
  const langKinh = tao('div', { class: 'bt-2d-lang-kinh', 'aria-hidden': 'true' });
  const coc = tao('div', { class: 'bt-2d-coc', 'aria-hidden': 'true' });
  coc.hidden = true;
  khung.append(tao('div', { class: 'bt-2d' }, vat), langKinh, coc);
  let yaw = 0, uv: MauUv | null = null, uvBat = false, song: SongUV = 'dai', pc = -1, ma: MaDungCu | null = null, mo = 0;
  let mauHien: MauVat | null = null;
  let huyTuChoi: (() => void) | null = null;
  /** Lân quang sau khi tắt đèn: quầng tắt dần theo pq.lanQuang (chỉ khi người chơi vừa tắt, giảm chuyển động thì tắt ngay). */
  let lanQuang: Animation | null = null;
  /** Quầng phát quang: bán kính theo cường độ (quy ước trình bày, quyết định 8), màu theo bài. */
  const quang = (p: MauUv) => {
    const c = Math.max(0, Math.min(1, p.cuong));
    return `brightness(${(0.35 + 0.3 * c).toFixed(2)}) drop-shadow(0 0 ${Math.round(4 + 14 * c)}px ${p.mau}) drop-shadow(0 0 ${Math.round(1 + 4 * c)}px ${p.mau})`;
  };
  const ve = () => {
    xoay.style.transform = `rotate(${yaw}deg)`;
    xoay.style.filter = uvBat ? (uv ? quang(uv) : 'brightness(.25)')
      : pc >= 0 ? `brightness(${0.15 + pc * 0.95})` : ma === 'kinh-lup' && mo > 0.15 ? `blur(${mo}px)` : '';
    khung.dataset.toi = uvBat || pc >= 0 ? 'co' : '';
    khung.dataset.song = uvBat ? song : '';
  };
  const datDungCu = (m: MaDungCu | null) => {
    huyTuChoi?.();
    lanQuang?.cancel();
    lanQuang = null;
    ma = m;
    pc = m === 'phan-cuc' ? 0 : -1;
    uvBat = false;
    khung.dataset.dungCu = m ?? '';
    coc.hidden = m !== 'chat-long';
    if (m !== 'kinh-lup') xoay.style.scale = '';
    ve();
  };
  return {
    datMauVat(m) {
      mauHien = m;
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(veIcon({ mau: m.mau, kieu: m.kieu, nho: false }))}`;
      lopBt.innerHTML = veBaoThe2D(m.baoThe, m.catKhaiRo, m.mau);
      lopBt.style.opacity = '0';
      khung.dataset.hinh = m.hinhThuc;
      for (const c of coc.children) delete (c as HTMLElement).dataset.ket;
    },
    datBaoThe(ds) {
      if (!mauHien) return;
      mauHien = { ...mauHien, baoThe: ds };
      lopBt.innerHTML = veBaoThe2D(ds, mauHien.catKhaiRo, mauHien.mau);
    },
    cheDo(m) { datDungCu(m); },
    datYaw(d) { yaw = d; ve(); },
    hienBaoThe(v) { lopBt.style.opacity = ma === 'kinh-lup' ? String(v) : '0'; },
    datUv(b, pq, s) {
      const truoc = uvBat ? uv : null;
      lanQuang?.cancel();
      lanQuang = null;
      uvBat = b; uv = pq; song = s;
      ve();
      // Tắt đèn mà bài ghi lân quang: quầng còn lại rồi tắt dần (hằng thời gian tau, tới ~5·tau).
      const tau = truoc?.lanQuang ?? 0;
      if (!b && truoc && tau > 0 && !giam()) {
        lanQuang = xoay.animate([{ filter: quang(truoc) }, { filter: 'none' }], { duration: Math.min(8000, 5000 * tau), easing: 'cubic-bezier(0.1, 0.6, 0.3, 1)' });
        lanQuang.onfinish = () => { lanQuang = null; };
      }
    },
    datPhanCuc(s) { pc = s; ve(); },
    // Kính phân cực: trường nhìn sáng theo cos² góc tấm trên (độ sáng của đá đã tính sẵn ở datPhanCuc).
    datGocTren(gocDo) {
      const c = Math.cos((gocDo * Math.PI) / 180);
      khung.style.setProperty('--pc-truong', (c * c).toFixed(3));
    },
    // Kính lúp: trường sáng (nền sáng, bao thể thành bóng tối) hay trường tối (bao thể loé sáng trên nền tối).
    datTruong(t) { khung.dataset.truong = t; },
    dungCoc(nhan) { coc.replaceChildren(...nhan.map((n) => tao('span', {}, n))); },
    tuChoi(maDc, lyDo) {
      // Dụng cụ vẫn vào giữa (R5: chặn lúc áp, không chặn lúc chọn); mẫu thử áp rồi về chỗ.
      datDungCu(maDc);
      khung.dataset.tuChoi = lyDo;
      return new Promise<void>((xong) => {
        let anim: Animation | null = null, loe: Animation | null = null, hen = 0;
        const ket = () => {
          if (huyTuChoi === ket) huyTuChoi = null;
          clearTimeout(hen);
          anim?.cancel();
          loe?.cancel();
          vat.style.transform = '';
          delete khung.dataset.tuChoi;
          xong();
        };
        huyTuChoi = ket;
        if (giam()) {
          vat.style.transform = TINH_TU_CHOI[lyDo];
          hen = window.setTimeout(ket, 1000);
          return;
        }
        anim = vat.animate(KF_TU_CHOI[lyDo], { duration: 850, easing: 'ease-in-out' });
        anim.onfinish = ket;
        if (lyDo === 'kim-loai-nhan') loe = nhanSvg.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.2)' }, { filter: 'brightness(1)' }], { duration: 200, delay: 360 });
      });
    },
    datPhong(p) { xoay.style.scale = ma === 'kinh-lup' ? String(p) : ''; },
    datMo(px) { mo = px; ve(); },
    datTieuCu() { /* 2D: độ nét vẽ bằng datMo */ },
    datVungTrong(le) {
      khung.style.setProperty('--tren', `${Math.max(0, Math.round(le.tren))}px`);
      khung.style.setProperty('--duoi', `${Math.max(0, Math.round(le.duoi))}px`);
    },
    hopBaoMau() {
      const r = vat.getBoundingClientRect();
      const k = khung.getBoundingClientRect();
      if (!r.width || !k.width) return null;
      // Đá thô hay nhẫn chấu che vẽ tràn vat một chút: nới 6%.
      const n = 0.06;
      return { x: r.left - k.left - r.width * n, y: r.top - k.top - r.height * n, w: r.width * (1 + 2 * n), h: r.height * (1 + 2 * n) };
    },
    moTa() { return ''; },
    async thaChatLong(i, k, khiCham) {
      const c = coc.children[i] as HTMLElement | undefined;
      let daCham = false;
      const cham = () => { if (!daCham) { daCham = true; khiCham?.(); } };
      if (giam() || !c) {
        cham();
        if (c) c.dataset.ket = k;
        return true;
      }
      c.dataset.dang = 'co';
      const a = vat.animate([
        { transform: 'translateY(0)', opacity: 1 },
        { transform: 'translateY(34%)', opacity: 0.35, offset: 0.6 },
        { transform: 'translateY(0)', opacity: 1 },
      ], { duration: 600, easing: 'ease-in-out' });
      const hen = window.setTimeout(cham, 360);
      await a.finished.catch(() => undefined);
      clearTimeout(hen);
      cham();
      delete c.dataset.dang;
      c.dataset.ket = k;
      return true;
    },
    huy() {
      huyTuChoi?.();
      lanQuang?.cancel();
      khung.replaceChildren();
      for (const k of ['hinh', 'toi', 'song', 'dungCu', 'tuChoi', 'truong']) delete khung.dataset[k];
      khung.style.removeProperty('--pc-truong');
      khung.style.removeProperty('--tren');
      khung.style.removeProperty('--duoi');
    },
  };
}

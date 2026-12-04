// Giao diện bàn thẩm định (chế độ Ca kiểm định, Phiên bản 12–14). Cơ chế theo thiết kế "Nhà Thẩm Định" của
// chủ dự án (F:\game-dev\my-game): đo tự do, mỗi dụng cụ là một thao tác tay (xoay đá dưới kính lúp,
// kéo sợi chỉ khúc xạ kế, xoay giữa hai kính phân cực, thả vào chất lỏng, bật đèn UV sóng dài hay sóng ngắn);
// kết quả ghi vào sổ, nghi vấn tự gạch khi không khớp. Đúng loài rồi thì (nếu bài có dữ liệu) còn bước hai:
// tự nhiên, tổng hợp, đã xử lý, hay chưa đủ căn cứ và gửi phòng lab (V14).
// Logic ở ban.ts, cảnh 3D ở ban-3d.ts (tải lười; không WebGL2, mất context hay ?canh=2d thì vẽ 2D).
import { $, tao, taiDuLieu, veBangDiem, ganPhimSo } from './do-vui';
import { docTienDo, ghiTienDo } from './luu';
import { soViet } from './doc-thong-so.ts';
import {
  bienTheChoiDuoc, doanPhanBiet, type DaGame, type DuLieuGame, type MaPhepDo, type SongUV,
} from './kiem-dinh';
import {
  CAU_CHAU_CHE, DIEM_NGUON_GOC, GIA_DUNG_CU, TEN_HINH_THUC, TEN_KET_LUAN_NG, TEN_NGAN_NG, cauSo, giaTriBai, khopQuanSat,
  kieuHienThi, lyDoNguonGoc, mauUv, noiChim, phepDoCua, phepDoGhiDuoc, phepDoSong, taoCaBan, tenKenh, tuChoiCua,
  type CaBan, type HinhThuc, type KetLuanNguonGoc, type KetQuaNoi, type KieuBaoThe, type MaDungCu, type MaTuChoi,
  type NguonGoc,
} from './ban';
import type { MauVat } from './ban-3d';
import { ganCongTac, phat } from './am-thanh';
import { veIcon } from '../icon-da';

type Canh = {
  datMauVat(m: MauVat): void;
  /** Dựng lại lớp bao thể của mẫu đang bày (bước nguồn gốc thêm dấu vết). */
  datBaoThe(ds: KieuBaoThe[]): void;
  cheDo(ma: MaDungCu | null): void;
  datYaw(d: number): void;
  hienBaoThe(v: number): void;
  datUv(bat: boolean, mau: string | null, song: SongUV): void;
  datPhanCuc(s: number): void;
  dungCoc(nhan: string[]): void;
  tuChoi(ma: MaDungCu, lyDo: MaTuChoi): Promise<void>;
  /** true = đá đã tới chỗ; false = cú thả bị huỷ (không ghi). */
  thaChatLong(i: number, k: KetQuaNoi, khiCham?: () => void): Promise<boolean>;
  datPhong(p: number): void;
  datMo(px: number): void;
  huy(): void;
};

const SAI_TOI_DA = 2;
const W_DU = 20; // độ: trong cửa sổ này bao thể hiện rõ hoàn toàn
const W_MO = 10; // độ: dải mờ dần hai bên cửa sổ
const DO_MOI_PX = 0.5;
const KHOP_CHI = 0.004; // sợi chỉ cách mép bóng không quá chừng này thì tính là trùng
const THANG = { min: 1.4, max: 1.81 };
const NET_DU = 4; // núm lấy nét lệch không quá chừng này: ảnh rõ hẳn
const NET_MO = 10; // dải mờ dần
const SO_MAU_CA = 5; // một ca trực = năm mẫu, rồi trang tổng kết (thiết kế cũ: "cửa hàng phải có giờ đóng cửa")
const HUY = 'Đã huỷ thao tác, trả về như trước.';
const NGUON_GOC_HOP_LE: NguonGoc[] = ['tu-nhien', 'tong-hop', 'xu-ly'];
const BAI_NGUON_GOC = '/chu-de/kiem-dinh-7-tong-hop-va-xu-ly/';
const NHAC_NG = 'Soi kính lúp lại để tìm dấu vết tổng hợp hay xử lý, rồi mới kết luận nguồn gốc.';

/** Độ nét của ảnh kính lúp (0–1) theo khoảng lệch giữa núm và độ nét đúng của mẫu. */
export function doNet(net: number, netDung: number) {
  return Math.min(1, Math.max(0, 1 - Math.max(0, Math.abs(net - netDung) - NET_DU) / NET_MO));
}

/** Độ rõ của bao thể theo góc xoay (cửa sổ lặp lại mỗi 180°). */
export function doRo(yaw: number, cuaSo: number) {
  const a = ((yaw % 180) + 180) % 180;
  const d0 = Math.abs(a - cuaSo);
  const d = Math.min(d0, 180 - d0);
  return Math.min(1, Math.max(0, 1 - Math.max(0, d - W_DU) / W_MO));
}

/** Chuẩn hoá một góc lệch về (−180°, 180°]. */
export function chuanGoc(d: number) {
  const r = ((((d + 180) % 360) + 360) % 360) - 180;
  return r === -180 ? 180 : r;
}

const giam = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const thuong = (s: string) => s.toLocaleLowerCase('vi');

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
function veBaoThe2D(ds: KieuBaoThe[], catKhaiRo: boolean, mau: string): string {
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

function taoCanh2D(khung: HTMLElement): Canh {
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
  let yaw = 0, uv: string | null = null, uvBat = false, song: SongUV = 'dai', pc = -1, ma: MaDungCu | null = null, mo = 0;
  let mauHien: MauVat | null = null;
  let huyTuChoi: (() => void) | null = null;
  const ve = () => {
    xoay.style.transform = `rotate(${yaw}deg)`;
    xoay.style.filter = uvBat ? (uv ? `brightness(.5) drop-shadow(0 0 14px ${uv}) drop-shadow(0 0 4px ${uv})` : 'brightness(.25)')
      : pc >= 0 ? `brightness(${0.15 + pc * 0.95})` : ma === 'kinh-lup' && mo > 0.15 ? `blur(${mo}px)` : '';
    khung.dataset.toi = uvBat || pc >= 0 ? 'co' : '';
    khung.dataset.song = uvBat ? song : '';
  };
  const datDungCu = (m: MaDungCu | null) => {
    huyTuChoi?.();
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
    datUv(b, m, s) { uvBat = b; uv = m; song = s; ve(); },
    datPhanCuc(s) { pc = s; ve(); },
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
      khung.replaceChildren();
      for (const k of ['hinh', 'toi', 'song', 'dungCu', 'tuChoi']) delete khung.dataset[k];
    },
  };
}

/** Dò WebGL2 (không nhận máy chỉ chạy được bằng phần mềm), rồi trả context ngay. */
function coWebGL2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

// ---------- Khởi động ----------
export async function khoiDongBan(goc: HTMLElement) {
  const dlTai = await taiDuLieu(goc);
  if (!dlTai) return;
  const dl: DuLieuGame = dlTai;
  const dc = dl.dungCu;
  const dangTai = $('[data-dang-tai]', goc);
  const khu = $('[data-khu-choi]', goc);
  const sanKhau = $('[data-san-khau]', goc);
  const khungCanh = $('[data-canh]', goc);
  const giaEl = $('[data-gia]', goc);
  const bangDc = $('[data-bang-dc]', goc);
  const soGhi = $('[data-so-ghi]', goc);
  const nghiVanEl = $('[data-nghi-van]', goc);
  const phanHoi = $('[data-phan-hoi]', goc);
  const thongBao = $('[data-thong-bao]', goc);
  const phieu = $('[data-phieu]', goc);
  const bangDiem = $('[data-bang-diem]', goc);
  const oKho = goc.querySelector<HTMLInputElement>('[data-kho]');
  ganCongTac(goc.querySelector<HTMLInputElement>('[data-am-thanh]'));
  let henBao = 0;
  const bao = (chu: string) => {
    clearTimeout(henBao);
    thongBao.textContent = '';
    henBao = window.setTimeout(() => (thongBao.textContent = chu), 100);
  };

  type TT = {
    ca: CaBan;
    ghi: Map<MaPhepDo, string>;
    thuTu: MaPhepDo[];
    doanSai: string[];
    xong: boolean;
    dungCu: MaDungCu | null;
    yaw: number;
    daXoay: number;
    thayCuaSo: boolean;
    chi: number;
    mepThu: 0 | 1;
    songUv: SongUV | null;
    dangTha: boolean;
    soCa: number;
    net: number;
    phong: number;
    /** Nghi vấn bị gạch ngay sau mỗi lần ghi (khoá = phép đo cuối của lần ghi). */
    gach: Map<MaPhepDo, string[]>;
    /** Đã kết luận đúng loài, đang ở bước nguồn gốc. */
    buocNguonGoc: boolean;
    diemLoai: number;
    chiTietLoai: string;
    chonNguonGoc: KetLuanNguonGoc | null;
    /** Trạng thái lúc bắt đầu kéo (Esc hay chuột phải trả về đây). */
    keoTruoc: { yaw: number; daXoay: number; thayCuaSo: boolean; net: number } | null;
    /** Độ nét trước chuỗi lăn chuột gần nhất: giữ tới thao tác kế tiếp (Esc vẫn trả được sau khi đã ghi, R4). */
    netTruocLan: number | null;
    /** Trạng thái trước lần kéo / chuỗi lăn gần nhất, cho nút "Trả về như trước" (cảm ứng không có Esc, R2/R6). */
    hoanTac: { yaw: number; daXoay: number; thayCuaSo: boolean; net: number } | null;
  };
  /** Ca trực: năm mẫu, mỗi mẫu một dòng tổng kết. */
  type DongCa = {
    da: DaGame; khach: DaGame; dung: boolean; dungLoai: boolean; doanSai: number; soDo: number; toiThieu: number; diem: number;
    nguonGoc: KetLuanNguonGoc | null; chonNguonGoc: KetLuanNguonGoc | null;
  };
  let caTruc: DongCa[] = [];
  let s: TT | undefined;
  let henGhi = 0;
  let henUv = 0;
  /** Sóng UV vừa bật, đang chờ ghi (đổi sóng, tắt đèn hay cất đèn trước khi hết giờ chờ thì ghi luôn, không bỏ). */
  let uvCho: { st: TT; song: SongUV } | null = null;
  /** Lần bấm gần nhất là trên khung cảnh (canvas không nhận focus): Esc khi rảnh vẫn cất được dụng cụ. */
  let vuaBamCanh = false;
  let keo: { x: number; id: number } | null = null;
  /** Lăn chuột chỉ vặn núm khi đã bấm vào khung và con trỏ chưa rời khung (A5). */
  let lanDuoc = false;

  // Cảnh: 3D nếu có WebGL2 (không ép 2D), không thì 2D. Mất context giữa chừng: vẽ lại bằng 2D.
  let canh: Canh;
  const mauVat = (ca: CaBan, buocHai = false): MauVat => ({
    mau: ca.dapAn.mau, kieu: ca.dapAn.kieu, hinhThuc: ca.hinhThuc,
    baoThe: kieuHienThi(ca, buocHai), catKhaiRo: ca.quanSat.catKhai === 'ro',
    ri: ca.dapAn.thongSo.chietSuat?.doan[0]?.min ?? null,
  });
  const nhanCoc = () => dc.chatLong.danhSach.map((c) => soViet(c.tyTrong));
  const veLai2D = () => {
    if (sanKhau.dataset.kieu === '2d') return;
    try { canh.huy(); } catch { /* cảnh cũ đã hỏng */ }
    khungCanh.replaceChildren();
    canh = taoCanh2D(khungCanh);
    sanKhau.dataset.kieu = '2d';
    canh.dungCoc(nhanCoc());
    let dangTha = false;
    if (s) {
      const st = s;
      dangTha = st.dangTha;
      st.dangTha = false;
      canh.datMauVat(mauVat(st.ca, st.buocNguonGoc));
      // F6: dụng cụ bị từ chối vẫn đứng giữa bàn như ở cảnh 3D (không chạy lại hoạt cảnh).
      const tc = st.dungCu ? tuChoiCua(st.ca.hinhThuc, st.dungCu) : null;
      canh.cheDo(st.dungCu);
      canh.datYaw(st.yaw);
      canh.datPhong(st.phong);
      if (st.dungCu === 'kinh-lup') capNhatLup();
      else canh.datMo(0);
      if (st.dungCu === 'phan-cuc') capNhatPhanCuc();
      if (st.songUv) canh.datUv(true, mauUv(st.ca, st.songUv), st.songUv);
      if (st.dungCu === 'chat-long' && !tc) {
        // Cập nhật tại chỗ, không dựng lại bảng (A1: không làm mất focus đang ở nút cốc).
        const ds = bangDc.querySelector('.bt-coc');
        ds?.removeAttribute('aria-busy');
        ds?.querySelectorAll('button').forEach((b) => b.removeAttribute('aria-disabled'));
      }
      capNhatTheDc();
    }
    bao(dangTha ? 'Cảnh 3D bị gián đoạn, chuyển sang hình 2D. Lần thả vào chất lỏng chưa xong nên chưa ghi: thả lại.'
      : 'Cảnh 3D bị gián đoạn, chuyển sang hình 2D.');
  };
  const ep2d = new URLSearchParams(location.search).get('canh') === '2d';
  let co3d = !ep2d && coWebGL2();
  if (co3d) {
    try {
      const m = await import('./ban-3d');
      canh = m.taoCanhBan(khungCanh, { khiMatContext: veLai2D });
    } catch {
      co3d = false;
      khungCanh.replaceChildren();
      canh = taoCanh2D(khungCanh);
    }
  } else canh = taoCanh2D(khungCanh);
  sanKhau.dataset.kieu = co3d ? '3d' : '2d';
  canh.dungCoc(nhanCoc());

  const tienDo = () => docTienDo('kiemDinh');
  if (oKho) {
    oKho.checked = !!tienDo().kho;
    oKho.addEventListener('change', () => {
      ghiTienDo('kiemDinh', { ...tienDo(), kho: oKho.checked });
    });
  }

  const tenDungCuCua = (ma: MaPhepDo) => GIA_DUNG_CU.find((g) => phepDoCua(g.ma, dc).includes(ma))?.ten ?? '';
  const tt = () => s as TT;

  function caMoi() {
    // ?hinh=roi|tho|gan-lo|gan-che, ?nguon=tu-nhien|tong-hop|xu-ly, ?dapan=<slug>: ép ca để thử.
    const q = new URLSearchParams(location.search);
    const hinh = q.get('hinh');
    const nguon = q.get('nguon');
    const dapAn = q.get('dapan');
    clearTimeout(henGhi);
    clearTimeout(henUv);
    uvCho = null;
    keo = null;
    sanKhau.dataset.keo = '';
    const ca = taoCaBan(dl, Math.random, {
      kho: oKho?.checked,
      hinhThuc: hinh && hinh in TEN_HINH_THUC ? (hinh as HinhThuc) : undefined,
      nguonGoc: nguon && (NGUON_GOC_HOP_LE as string[]).includes(nguon) ? (nguon as NguonGoc) : undefined,
      dapAn: dapAn || undefined,
    });
    if (!ca) {
      const loi = 'Không tạo được ca mới. Tải lại trang để thử lại.';
      dangTai.textContent = loi;
      dangTai.hidden = false;
      bao(loi);
      return;
    }
    if (caTruc.length >= SO_MAU_CA) caTruc = [];
    s = {
      ca, ghi: new Map(), thuTu: [], doanSai: [], xong: false, dungCu: null, yaw: 0, daXoay: 0, thayCuaSo: false, chi: 1.5,
      mepThu: 0, songUv: null, dangTha: false, soCa: caTruc.length + 1, net: 0, phong: 1, gach: new Map(),
      buocNguonGoc: false, diemLoai: 0, chiTietLoai: '', chonNguonGoc: null, keoTruoc: null, netTruocLan: null, hoanTac: null,
    };
    canh.datMauVat(mauVat(ca));
    canh.datPhong(1);
    canh.datMo(0);
    dangTai.hidden = true;
    khu.hidden = false;
    phanHoi.hidden = true;
    phanHoi.replaceChildren();
    vePhieu();
    veGia();
    chonDungCu(null);
    veSo();
    veNghiVan();
    veBangDiem(bangDiem, tienDo());
  }

  function vePhieu() {
    const st = tt();
    const ca = st.ca;
    phieu.replaceChildren(
      tao('h2', { id: 'bt-tieu-de-ca', tabindex: '-1', 'data-tieu-de-ca': '' }, `Mẫu ${st.soCa}/${SO_MAU_CA}`),
      tao('dl', { class: 'bt-phieu-dl' },
        tao('div', {}, tao('dt', {}, 'Hình thức'), tao('dd', {}, TEN_HINH_THUC[ca.hinhThuc])),
        tao('div', {}, tao('dt', {}, 'Khách khai'), tao('dd', {}, `“Đây là ${ca.khachNoi.ten}.”`)),
      ),
      tao('p', { class: 'bt-lai-lich' }, ca.laiLich),
      tao('p', { class: 'bt-dau', 'data-dau': '', hidden: '' }),
      ca.kho ? tao('p', { class: 'bt-the-kho' }, 'Ca khó: nghi vấn là những đá dễ nhầm với nhau') : '',
    );
  }

  // ---------- Giá dụng cụ ----------
  function veGia() {
    const st = tt();
    giaEl.replaceChildren(...GIA_DUNG_CU.map((g) => {
      const tc = tuChoiCua(st.ca.hinhThuc, g.ma);
      const nut = tao('button', {
        type: 'button', class: 'bt-dc', 'data-ma': g.ma, 'aria-pressed': 'false', ...(tc ? { 'data-tu-choi': '' } : {}),
      }, tao('span', {}, g.ten), tc ? tao('span', { class: 'visually-hidden' }, ' (không áp được với mẫu này)') : '',
      tao('span', { class: 'bt-dc-ghi', hidden: '' }, 'đã ghi'));
      nut.addEventListener('click', () => chonDungCu(tt().dungCu === g.ma ? null : g.ma));
      return tao('li', {}, nut);
    }));
    capNhatGia();
  }

  /** Cập nhật giá tại chỗ (không vẽ lại nút, để không mất focus). */
  function capNhatGia() {
    const st = tt();
    giaEl.querySelectorAll<HTMLButtonElement>('button[data-ma]').forEach((b) => {
      const ma = b.dataset.ma as MaDungCu;
      const tc = tuChoiCua(st.ca.hinhThuc, ma);
      b.setAttribute('aria-pressed', String(st.dungCu === ma && !tc));
      b.dataset.dangCam = st.dungCu === ma ? 'co' : '';
      const daGhi = b.querySelector<HTMLElement>('.bt-dc-ghi');
      if (daGhi) daGhi.hidden = !phepDoCua(ma, dc).some((p) => st.ghi.has(p));
    });
  }

  function capNhatTheDc() {
    const st = tt();
    const theDc = sanKhau.querySelector('[data-the-dc]');
    if (!theDc) return;
    const ma = st.dungCu;
    const g = ma ? GIA_DUNG_CU.find((x) => x.ma === ma)! : null;
    theDc.textContent = !g
      ? (sanKhau.dataset.kieu === '2d' ? 'Chọn một dụng cụ trên giá để soi mẫu.' : 'Dụng cụ bày ở mép bàn. Chọn một dụng cụ trên giá để đưa vào giữa.')
      : tuChoiCua(st.ca.hinhThuc, g.ma) ? `${g.ten}: không áp được lên mẫu này.` : g.thaoTac;
  }

  function chonDungCu(ma: MaDungCu | null) {
    const st = tt();
    if (st.dangTha) return;
    xaUv(); // sóng vừa bật mà chưa tới giờ ghi: ghi luôn trước khi cất đèn
    const truoc = st.dungCu;
    st.dungCu = ma;
    st.daXoay = 0;
    st.thayCuaSo = false;
    st.songUv = null;
    st.mepThu = 0;
    st.keoTruoc = null;
    st.netTruocLan = null;
    st.hoanTac = null;
    keo = null;
    clearTimeout(henGhi);
    sanKhau.dataset.dungCu = ma ?? '';
    sanKhau.dataset.batSang = '';
    sanKhau.dataset.keo = '';
    delete sanKhau.dataset.uv;
    delete sanKhau.dataset.song;
    const tc = ma ? tuChoiCua(st.ca.hinhThuc, ma) : null;
    if (ma && tc) {
      // F6: dụng cụ vẫn vào giữa bàn, mẫu thử áp rồi lùi; không ghi gì.
      void canh.tuChoi(ma, tc.ma);
      phat('tuChoi');
    } else {
      canh.cheDo(ma);
      if (ma) phat('dungCu');
    }
    canh.datYaw(st.yaw);
    canh.hienBaoThe(0);
    if (ma === 'kinh-lup' && !tc) canh.datPhong(st.phong);
    capNhatTheDc();
    capNhatGia();
    veBang(tc?.chu ?? null);
    if (tc) bao(`Không dùng được: ${tc.chu}`);
    else if (ma && ma !== truoc) {
      const g = GIA_DUNG_CU.find((x) => x.ma === ma)!;
      const them = ma === 'kinh-lup' || ma === 'phan-cuc' || ma === 'luong-sac'
        ? 'Kéo trên khung, hoặc dùng thanh trượt bên dưới (phím mũi tên).' : 'Điều khiển ở bảng bên dưới.';
      bao(`${g.ten}. ${g.cachDung} ${them}`);
    }
    if (ma === 'phan-cuc' && !tc) capNhatPhanCuc();
    if (ma === 'kinh-lup' && !tc) capNhatLup();
  }

  /** Kính lúp: ảnh mờ theo độ lệch nét; bao thể hiện theo (độ rõ theo góc) × (độ nét). */
  function capNhatLup() {
    const st = tt();
    const net = doNet(st.net, st.ca.netDung);
    canh.datMo(Math.min(6, Math.max(0, Math.abs(st.net - st.ca.netDung) - NET_DU) / 4));
    const v = doRo(st.yaw, st.ca.gocCuaSo) * net;
    canh.hienBaoThe(v);
    sanKhau.dataset.batSang = v >= 0.95 && coGiDeThay() ? 'co' : '';
    if (v >= 0.95) st.thayCuaSo = true;
    const oNet = bangDc.querySelector<HTMLInputElement>('[data-net]');
    oNet?.setAttribute('aria-valuetext', `${st.net}, ${net < 0.95 ? 'ảnh còn mờ' : 'ảnh rõ'}`);
    const tien = bangDc.querySelector('[data-tien-xoay]');
    if (tien) {
      tien.textContent = net < 0.95 ? 'Ảnh còn mờ: chỉnh núm lấy nét.'
        : st.thayCuaSo || st.daXoay >= 180 ? 'Ảnh đã rõ. Buông tay để ghi vào sổ.' : `Ảnh đã rõ. Đã xoay ${Math.min(180, Math.round(st.daXoay))}° / 180°`;
    }
  }

  /** Ghi phép đo vào sổ (một lần mỗi phép), cập nhật nghi vấn tại chỗ, báo lại. Trả số dòng mới. */
  function ghi(cacMa: MaPhepDo[]): number {
    const st = tt();
    if (st.xong) return 0;
    const moi = cacMa.filter((m) => !st.ghi.has(m));
    // Nghi vấn đã gạch trước lần ghi này (kể cả đã đoán sai), để dòng "Gạch N" chỉ đếm cái mới.
    const truocLoai = new Set(st.ca.nghiVan.filter((d) => lyDoLoai(d).length || st.doanSai.includes(d.slug)).map((d) => d.slug));
    const cau: string[] = [];
    for (const m of moi) {
      const c = cauSo(st.ca.dapAn, m, st.ca.quanSat, dc);
      if (!c) continue;
      st.ghi.set(m, c);
      st.thuTu.push(m);
      cau.push(c);
    }
    if (!cau.length) return 0;
    const loaiMoi = st.ca.nghiVan.filter((d) => !truocLoai.has(d.slug) && lyDoLoai(d).length);
    st.gach.set(st.thuTu[st.thuTu.length - 1], loaiMoi.map((d) => d.ten));
    phat('ghiSo', 150);
    veSo();
    veNghiVan();
    capNhatGia();
    capNhatBuocHai();
    soGhi.lastElementChild?.animate?.(giam() ? [] : [{ background: 'color-mix(in oklab, var(--vang) 45%, transparent)' }, { background: 'transparent' }], 1200);
    // Bước hai: dòng dấu vết vừa ghi thì nút kết luận nguồn gốc mở; focus đang ở bảng kính lúp, nên nói rõ.
    const moNg = st.buocNguonGoc && moi.includes('dauVet') ? ' Đã có thể chọn kết luận nguồn gốc ở phần phản hồi.' : '';
    bao(`Đã ghi: ${cau.join(' ')} ${loaiMoi.length ? `Gạch: ${loaiMoi.map((d) => d.ten).join(', ')}.` : 'Chưa gạch thêm nghi vấn nào.'}${moNg}`);
    return cau.length;
  }

  function lyDoLoai(d: DaGame) {
    const st = tt();
    const ten = new Set<string>();
    for (const m of st.thuTu) if (khopQuanSat(d, m, st.ca.quanSat, dc) === false) ten.add(tenKenh(m));
    return [...ten];
  }

  // ---------- Bảng điều khiển theo dụng cụ ----------
  function veBang(tuChoi: string | null) {
    const ma = tt().dungCu;
    if (!ma) {
      bangDc.replaceChildren(
        tao('p', { class: 'bt-goi-y' }, 'Chọn một dụng cụ trên giá. Đo bao nhiêu lần cũng được, thứ tự là tuỳ bạn; xem hình thức mẫu trước, vì không phải dụng cụ nào cũng áp được.'),
      );
      return;
    }
    const g = GIA_DUNG_CU.find((x) => x.ma === ma)!;
    const dau = [tao('h3', { class: 'bt-bang-ten' }, g.ten)];
    if (tuChoi) {
      bangDc.replaceChildren(...dau, tao('p', { class: 'bt-tu-choi', role: 'note' }, tuChoi),
        tao('p', { class: 'bt-goi-y' }, 'Thử dụng cụ khác trên giá.'));
      return;
    }
    const cachDung = tao('p', { class: 'bt-goi-y' }, g.cachDung, ' ', tao('a', { href: g.bai }, 'Đọc bài'));
    const dk: HTMLElement[] = [];
    if (ma === 'kinh-lup' || ma === 'phan-cuc' || ma === 'luong-sac') dk.push(...dieuKhienXoay(ma));
    if (ma === 'luong-sac') dk.unshift(oLuongSac());
    if (ma === 'khuc-xa-ke') dk.push(...dieuKhienKhucXa());
    if (ma === 'chat-long') dk.push(dieuKhienChatLong());
    if (ma === 'uv') dk.push(...dieuKhienUv());
    bangDc.replaceChildren(...dau, cachDung, ...dk);
    if (ma === 'luong-sac') capNhatLuongSac();
    if (ma === 'khuc-xa-ke') capNhatThang();
    if (ma === 'kinh-lup' || ma === 'phan-cuc' || ma === 'luong-sac') capNhatXoay();
  }

  /** F5: thanh trượt nhớ giá trị lúc nhận focus; Esc trả về giá trị đó (dòng đã ghi vào sổ vẫn giữ). */
  function ganHuyEsc(o: HTMLInputElement, luu: () => () => void) {
    let giaTri = o.value;
    let traVeFn: (() => void) | null = null;
    o.addEventListener('focus', () => {
      giaTri = o.value;
      traVeFn = luu();
    });
    o.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || keo || !traVeFn || o.value === giaTri) return;
      e.preventDefault();
      e.stopPropagation();
      o.value = giaTri;
      traVeFn();
      bao(HUY);
    });
  }

  const anhXoay = () => {
    const st = tt();
    return { yaw: st.yaw, daXoay: st.daXoay, thayCuaSo: st.thayCuaSo, net: st.net };
  };

  // Xoay: kéo trên sân khấu hoặc thanh trượt (phím mũi tên 5° mỗi lần).
  function dieuKhienXoay(ma: MaDungCu) {
    const st = tt();
    const id = 'bt-xoay';
    const o = tao('input', {
      type: 'range', id, min: '0', max: '360', step: '5', value: String((Math.round(st.yaw / 5) * 5) % 360), 'data-xoay': '',
      'aria-describedby': 'bt-tien-xoay',
    }) as HTMLInputElement;
    o.addEventListener('input', () => {
      datMocThaoTac();
      doiGoc(chuanGoc(Number(o.value) - (((tt().yaw % 360) + 360) % 360)));
    });
    o.addEventListener('change', buongTay);
    ganHuyEsc(o, () => {
      const k = anhXoay();
      return () => traVe(k);
    });
    const nhan = ma === 'luong-sac' ? 'Xoay kính lưỡng sắc' : 'Xoay mẫu';
    const xoayDk = [tao('label', { for: id, class: 'bt-nhan' }, nhan, tao('output', { for: id, 'data-goc': '' }, `${Math.round(((st.yaw % 360) + 360) % 360)}°`)), o];
    // R2/R6: cảm ứng không có Esc hay chuột phải: nút trên màn hình huỷ lần kéo đang dở hoặc trả về trước lần kéo / lăn gần nhất.
    const tra = tao('button', { type: 'button', class: 'pkd-nut bt-nut-tra', 'data-tra-ve': '', hidden: '' }, 'Trả về như trước');
    tra.addEventListener('click', () => {
      if (tra.getAttribute('aria-disabled') !== 'true') huyThaoTac();
    });
    const tien = tao('p', { class: 'bt-tien', id: 'bt-tien-xoay' }, tao('span', { 'data-tien-xoay': '' }, ''));
    queueMicrotask(capNhatNutTra);
    if (ma !== 'kinh-lup') return [...xoayDk, tien, tao('p', { class: 'bt-hang' }, tra)];
    // Kính lúp: núm lấy nét (bước 1, phím mũi tên chỉnh tinh) và độ phóng thêm.
    const net = tao('input', {
      type: 'range', id: 'bt-net', min: '0', max: '100', step: '1', value: String(st.net), 'data-net': '', 'aria-describedby': 'bt-tien-xoay',
    }) as HTMLInputElement;
    net.addEventListener('input', () => {
      datMocThaoTac();
      datNet(Number(net.value));
      phat('nut');
    });
    net.addEventListener('change', buongTay);
    ganHuyEsc(net, () => {
      const n = tt().net;
      return () => datNet(n);
    });
    const phong = tao('input', { type: 'range', id: 'bt-phong', min: '1', max: '2.5', step: '0.1', value: String(st.phong) }) as HTMLInputElement;
    const outPhong = tao('output', { for: 'bt-phong' }, `${soViet(st.phong, 1)}×`);
    phong.addEventListener('input', () => {
      tt().phong = Number(phong.value);
      outPhong.textContent = `${soViet(tt().phong, 1)}×`;
      canh.datPhong(tt().phong);
    });
    phong.setAttribute('aria-valuetext', `${soViet(st.phong, 1)} lần`);
    phong.addEventListener('input', () => phong.setAttribute('aria-valuetext', `${soViet(tt().phong, 1)} lần`));
    return [
      tao('div', { class: 'bt-num' },
        tao('div', {}, tao('label', { for: 'bt-net', class: 'bt-nhan' }, 'Lấy nét', tao('output', { for: 'bt-net', 'data-so-net': '' }, String(st.net))), net),
        tao('div', {}, tao('label', { for: 'bt-phong', class: 'bt-nhan' }, 'Phóng thêm', outPhong), phong)),
      ...xoayDk, tien, tao('p', { class: 'bt-hang' }, tra),
    ];
  }

  const coTro = matchMedia('(pointer: coarse)');
  /** Nút "Trả về như trước": hiện trên máy cảm ứng, hoặc khi có thao tác để huỷ; khoá khi chưa có gì để trả. */
  function capNhatNutTra() {
    const b = bangDc.querySelector<HTMLButtonElement>('[data-tra-ve]');
    if (!b || !s) return;
    const co = !!keo || s.hoanTac !== null;
    b.hidden = !co && !coTro.matches;
    if (co) b.removeAttribute('aria-disabled');
    else b.setAttribute('aria-disabled', 'true');
  }

  /** Huỷ thao tác: đang kéo thì huỷ lần kéo; không thì trả về trước lần kéo / chuỗi lăn gần nhất (sổ đã ghi vẫn giữ). */
  function huyThaoTac() {
    const st = tt();
    if (keo) {
      huyKeo();
      return;
    }
    const k = st.hoanTac;
    if (!k) return;
    clearTimeout(henGhi);
    st.hoanTac = null;
    st.netTruocLan = null;
    traVe(k);
    capNhatNutTra();
    bao(HUY);
  }

  /** Thao tác mới bằng thanh trượt: lần kéo / lăn trước không còn là "thao tác gần nhất" (thanh trượt có Esc riêng). */
  function datMocThaoTac() {
    const st = tt();
    if (st.hoanTac === null && st.netTruocLan === null) return;
    st.hoanTac = null;
    st.netTruocLan = null;
    capNhatNutTra();
  }

  function datNet(v: number) {
    const st = tt();
    st.net = Math.min(100, Math.max(0, Math.round(v)));
    const o = bangDc.querySelector<HTMLInputElement>('[data-net]');
    if (o && document.activeElement !== o) o.value = String(st.net);
    const out = bangDc.querySelector('[data-so-net]');
    if (out) out.textContent = String(st.net);
    capNhatLup();
  }

  function doiGoc(delta: number) {
    if (!delta) return;
    const st = tt();
    st.yaw += delta;
    st.daXoay += Math.abs(delta);
    canh.datYaw(st.yaw);
    capNhatXoay();
  }

  /** Số đo góc, thanh xoay, câu tiến độ và hình theo dụng cụ đang cầm. */
  function capNhatXoay() {
    const st = tt();
    const goc360 = Math.round(((st.yaw % 360) + 360) % 360);
    const can = st.dungCu === 'luong-sac' ? 90 : 180;
    const out = bangDc.querySelector('[data-goc]');
    if (out) out.textContent = `${goc360}°`;
    const o = bangDc.querySelector<HTMLInputElement>('[data-xoay]');
    if (o) {
      if (document.activeElement !== o) o.value = String((Math.round(goc360 / 5) * 5) % 360);
      o.setAttribute('aria-valuetext', `${goc360}°, đã xoay ${Math.min(can, Math.round(st.daXoay))} trên ${can}`);
    }
    if (st.dungCu === 'kinh-lup') {
      capNhatLup();
      return;
    }
    if (st.dungCu === 'phan-cuc') capNhatPhanCuc();
    if (st.dungCu === 'luong-sac') capNhatLuongSac();
    const tien = bangDc.querySelector('[data-tien-xoay]');
    if (tien) tien.textContent = st.daXoay >= can || st.thayCuaSo ? 'Buông tay để ghi vào sổ.' : `Đã xoay ${Math.min(can, Math.round(st.daXoay))}° / ${can}°`;
  }

  /** Trả góc, quãng đã xoay và độ nét về trạng thái đã lưu (không gọi doiGoc ngược). */
  function traVe(k: { yaw: number; daXoay: number; thayCuaSo: boolean; net: number }) {
    const st = tt();
    st.yaw = k.yaw;
    st.daXoay = k.daXoay;
    st.thayCuaSo = k.thayCuaSo;
    canh.datYaw(st.yaw);
    if (st.dungCu === 'kinh-lup') {
      datNet(k.net);
      const o = bangDc.querySelector<HTMLInputElement>('[data-net]');
      if (o) o.value = String(st.net);
    }
    capNhatXoay();
  }

  /** Mẫu có bao thể, dấu vết (bước hai) hay mặt cát khai để kính lúp bắt sáng không. */
  const coGiDeThay = () => !!kieuHienThi(tt().ca, tt().buocNguonGoc).length || tt().ca.quanSat.catKhai === 'ro';

  function buongTay() {
    const st = tt();
    const ma = st.dungCu;
    if (!ma) return;
    // Kính lúp: ghi khi đã thấy bao thể (đúng nét + đúng góc), hoặc ảnh đang rõ và đã xoay đủ nửa vòng.
    // Bước nguồn gốc: lần soi này còn ghi dòng dấu vết (chỉ ghi sau khi đã đúng loài).
    if (ma === 'kinh-lup' && (st.thayCuaSo || (st.daXoay >= 180 && doNet(st.net, st.ca.netDung) >= 0.95))) {
      ghi([...phepDoGhiDuoc(st.ca, 'kinh-lup', dc), ...(st.buocNguonGoc ? ['dauVet' as const] : [])]);
    }
    if (ma === 'phan-cuc' && st.daXoay >= 180) ghi(['phanCuc']);
    if (ma === 'luong-sac' && st.daXoay >= 90) ghi(['daSac']);
  }

  function capNhatPhanCuc() {
    const st = tt();
    const dh = st.ca.quanSat.dangHuong;
    const t = (st.yaw * Math.PI) / 180;
    canh.datPhanCuc(dh === 'di-huong' ? Math.abs(Math.sin(2 * t)) : dh === 'dang-huong' ? 0.03 : 0.3);
  }

  function oLuongSac() {
    return tao('div', { class: 'bt-luong-sac', 'aria-hidden': 'true', style: `--mau:${tt().ca.dapAn.mau}` },
      tao('span', { class: 'bt-ls-o bt-ls-trai' }), tao('span', { class: 'bt-ls-o bt-ls-phai' }));
  }
  function capNhatLuongSac() {
    const st = tt();
    const o = bangDc.querySelector<HTMLElement>('.bt-luong-sac');
    if (!o) return;
    const co = st.ca.quanSat.daSac === 'co';
    o.style.setProperty('--lech', co ? String(Math.abs(Math.sin((2 * st.yaw * Math.PI) / 180))) : '0');
  }

  // Khúc xạ kế: thang 1,40–1,81, sợi chỉ là thanh trượt bước 0,001.
  function dieuKhienKhucXa() {
    const st = tt();
    const qs = st.ca.quanSat;
    if (!qs.ri) {
      queueMicrotask(() => ghi(['chietSuat']));
      return [tao('p', { class: 'bt-goi-y' }, 'Bài viết về mẫu này chưa ghi chiết suất, nên thang đo không có gì để đọc.')];
    }
    const thang = tao('div', { class: 'bt-thang', 'aria-hidden': 'true' },
      tao('div', { class: 'bt-truong', 'data-truong': '' }, tao('span', { class: 'bt-chi', 'data-chi': '' })),
      tao('div', { class: 'bt-vach' }, ...[1.4, 1.5, 1.6, 1.7, 1.8].map((v) => tao('span', { style: `--p:${(v - THANG.min) / (THANG.max - THANG.min)}` }, soViet(v, 2)))));
    const id = 'bt-chi';
    const o = tao('input', {
      type: 'range', id, min: String(THANG.min), max: String(THANG.max), step: '0.001', value: String(st.chi), 'aria-describedby': 'bt-tien-chi',
    }) as HTMLInputElement;
    o.addEventListener('input', () => {
      tt().chi = Number(o.value);
      capNhatThang();
    });
    ganHuyEsc(o, () => {
      const c = tt().chi;
      return () => {
        tt().chi = c;
        capNhatThang();
      };
    });
    const nut = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, 'Đọc mép bóng');
    nut.addEventListener('click', docMep);
    return [thang, tao('label', { for: id, class: 'bt-nhan' }, 'Sợi chỉ', tao('output', { for: id, 'data-so-chi': '' })), o,
      tao('p', { class: 'bt-hang' }, nut, tao('span', { class: 'bt-tien', id: 'bt-tien-chi', 'data-tien-chi': '' }))];
  }

  function capNhatThang() {
    const st = tt();
    const qs = st.ca.quanSat;
    const p = (v: number) => (v - THANG.min) / (THANG.max - THANG.min);
    const truong = bangDc.querySelector<HTMLElement>('[data-truong]');
    if (!truong || !qs.ri) return;
    let mep = 0, mep2 = 0;
    const otl = 'otl' in qs.ri;
    if ('otl' in qs.ri) {
      truong.dataset.otl = '';
    } else {
      mep = p(qs.ri.gt);
      mep2 = p(qs.ri.gt + (qs.luongChiet ?? 0));
    }
    truong.style.setProperty('--mep', String(mep));
    truong.style.setProperty('--mep2', String(mep2));
    const pc = p(st.chi);
    truong.style.setProperty('--chi', String(pc));
    const out = bangDc.querySelector('[data-so-chi]');
    if (out) out.textContent = soViet(st.chi, 3);
    // A2: vùng của sợi chỉ theo đúng quy tắc tô .bt-truong.
    const vung = otl || pc >= mep2 ? 'vùng tối' : pc >= mep ? 'vùng nửa tối' : 'vùng sáng';
    bangDc.querySelector('#bt-chi')?.setAttribute('aria-valuetext', `${soViet(st.chi, 3)}, sợi chỉ trong ${vung}`);
    const tien = bangDc.querySelector('[data-tien-chi]');
    if (tien) {
      const conMep2 = qs.luongChiet && st.ghi.has('chietSuat') && !st.ghi.has('luongChiet');
      tien.textContent = st.ghi.has('chietSuat') && !conMep2 ? 'Đã ghi.' : conMep2 ? 'Còn mép thứ hai.' : '';
    }
  }

  function docMep() {
    const st = tt();
    const qs = st.ca.quanSat;
    if (!qs.ri) return;
    const tien = bangDc.querySelector('[data-tien-chi]');
    const noi = (t: string) => { if (tien) tien.textContent = t; bao(t); };
    if ('otl' in qs.ri) {
      if (st.chi >= THANG.max - 0.005) {
        phat('chiKhop');
        ghi(['chietSuat']);
      } else noi('Chưa thấy mép bóng ở chỗ sợi chỉ. Kéo hết thang rồi đọc lại.');
      return;
    }
    const can = st.ghi.has('chietSuat') && qs.luongChiet ? qs.ri.gt + qs.luongChiet : qs.ri.gt;
    if (Math.abs(st.chi - can) > KHOP_CHI) {
      noi('Sợi chỉ chưa nằm đúng mép bóng.');
      return;
    }
    st.chi = Math.round(can * 1000) / 1000;
    const o = bangDc.querySelector<HTMLInputElement>('#bt-chi');
    if (o) o.value = String(st.chi);
    phat('chiKhop');
    if (!st.ghi.has('chietSuat')) ghi(qs.luongChiet === 0 ? ['chietSuat', 'luongChiet'] : ['chietSuat']);
    else ghi(['luongChiet']);
    capNhatThang();
  }

  function dieuKhienChatLong() {
    const st = tt();
    const ds = tao('ul', { class: 'bt-coc' });
    dc.chatLong.danhSach.forEach((c, i) => {
      const ma = `chatLong-${i}` as MaPhepDo;
      const nut = tao('button', { type: 'button', class: 'pkd-nut' }, `Thả vào chất lỏng ${soViet(c.tyTrong)}`,
        st.ghi.has(ma) ? tao('span', { class: 'pkd-ghi' }, 'đã ghi') : '');
      nut.addEventListener('click', async () => {
        const truoc = tt();
        if (truoc.dangTha || truoc.xong || nut.getAttribute('aria-disabled') === 'true') return;
        const ttr = truoc.ca.quanSat.tyTrong;
        truoc.dangTha = true;
        ds.setAttribute('aria-busy', 'true');
        const cacNut = [...ds.querySelectorAll<HTMLButtonElement>('button')];
        cacNut.forEach((b) => b.setAttribute('aria-disabled', 'true'));
        const daXong = await canh.thaChatLong(i, ttr === null ? 'lo-lung' : noiChim(ttr, c.tyTrong, dc.chatLong.dungSai), () => phat('chatLong'));
        truoc.dangTha = false;
        ds.removeAttribute('aria-busy');
        cacNut.forEach((b) => b.removeAttribute('aria-disabled'));
        // R4: kết quả của mẫu cũ không ghi sang mẫu sau; cú thả bị huỷ (mất context) thì đá chưa tới đáy, không ghi.
        if (!daXong || s !== truoc || truoc.xong) return;
        ghi([ma]);
        if (truoc.ghi.has(ma) && !nut.querySelector('.pkd-ghi')) nut.append(tao('span', { class: 'pkd-ghi' }, 'đã ghi'));
      });
      ds.append(tao('li', {}, nut));
    });
    return ds;
  }

  // Đèn UV: hai nút sóng, nhãn cố định, mỗi lúc chỉ bật một.
  function dieuKhienUv() {
    const st = tt();
    const SONG: [SongUV, string][] = [['dai', 'Đèn UV sóng dài'], ['ngan', 'Đèn UV sóng ngắn']];
    const hang = tao('p', { class: 'bt-hang bt-song', role: 'group', 'aria-label': 'Đèn UV' });
    const tien = tao('p', { class: 'bt-tien', 'data-tien-uv': '' });
    const nut = SONG.map(([song, ten]) => {
      const b = tao('button', { type: 'button', class: 'pkd-nut', 'data-song': song, 'aria-pressed': String(st.songUv === song) }, ten);
      b.addEventListener('click', () => bamSong(song));
      return b;
    });
    hang.append(...nut);
    return [hang, tien];
  }

  function capNhatUv() {
    const st = tt();
    bangDc.querySelectorAll<HTMLButtonElement>('[data-song]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.song === st.songUv)));
    const tien = bangDc.querySelector('[data-tien-uv]');
    if (!tien) return;
    const song = st.songUv;
    tien.textContent = song && phepDoSong(song).some((m) => st.ghi.has(m)) ? 'Đã ghi.' : '';
  }

  /** Ghi sóng UV đang chờ (nếu còn cùng mẫu). Đã ghi từ trước thì báo lại, để trình đọc màn hình không im lặng. */
  function ghiUv(st: TT, song: SongUV) {
    if (s !== st || st.xong) return;
    const duoc = phepDoGhiDuoc(st.ca, 'uv', dc);
    const moi = ghi(phepDoSong(song).filter((m) => duoc.includes(m)));
    if (!moi && st.dungCu === 'uv' && st.songUv === song) bao(`Đèn UV sóng ${song === 'dai' ? 'dài' : 'ngắn'}: dòng này đã có trong sổ.`);
    capNhatUv();
  }
  /** Ghi ngay sóng đang chờ (đổi sóng, tắt hay cất đèn trước 700 ms): không có "giữ đủ lâu mới được" (R4). */
  function xaUv() {
    clearTimeout(henUv);
    const c = uvCho;
    uvCho = null;
    if (c) ghiUv(c.st, c.song);
  }

  function bamSong(song: SongUV) {
    const st = tt();
    const bat = st.songUv !== song;
    xaUv();
    st.songUv = bat ? song : null;
    if (bat) {
      canh.datUv(true, mauUv(st.ca, song), song);
      phat('den');
      sanKhau.dataset.uv = 'bat';
      sanKhau.dataset.song = song;
      uvCho = { st, song };
      henUv = window.setTimeout(xaUv, giam() ? 0 : 700);
    } else {
      canh.datUv(false, null, song);
      phat('denTat');
      delete sanKhau.dataset.uv;
      delete sanKhau.dataset.song;
    }
    capNhatUv();
  }

  // ---------- Kéo trên sân khấu để xoay (kính lúp, kính phân cực, kính lưỡng sắc) ----------
  const coTheXoay = () => s !== undefined && !s.dangTha && ['kinh-lup', 'phan-cuc', 'luong-sac'].includes(s.dungCu ?? '');
  /** F5: Esc hay chuột phải giữa lúc kéo: trả mọi thứ về như lúc bắt đầu kéo, không ghi gì. */
  function huyKeo() {
    const st = tt();
    if (!keo) return;
    const k = st.keoTruoc;
    try { khungCanh.releasePointerCapture(keo.id); } catch { /* đã nhả */ }
    keo = null;
    st.keoTruoc = null;
    st.hoanTac = null;
    sanKhau.dataset.keo = '';
    clearTimeout(henGhi);
    if (k) traVe(k);
    capNhatNutTra();
    bao(HUY);
  }
  /** Kết thúc kéo bình thường (buông tay, mất con trỏ, rời cửa sổ): giữ giá trị và ghi nếu đủ. */
  function ketThucKeo() {
    if (!keo || !s) return;
    try { khungCanh.releasePointerCapture(keo.id); } catch { /* đã nhả */ }
    keo = null;
    s.keoTruoc = null;
    sanKhau.dataset.keo = '';
    buongTay();
    capNhatNutTra();
  }
  khungCanh.addEventListener('pointerdown', (e) => {
    if (keo) {
      if (e.button === 2) {
        e.preventDefault();
        huyKeo();
      }
      return;
    }
    if (!s) return;
    lanDuoc = true;
    vuaBamCanh = true;
    if (e.button !== 0 || !coTheXoay()) return;
    clearTimeout(henGhi); // lần lăn trước đang chờ ghi: kéo mới là thao tác kế tiếp
    s.netTruocLan = null;
    s.keoTruoc = anhXoay();
    s.hoanTac = s.keoTruoc;
    keo = { x: e.clientX, id: e.pointerId };
    khungCanh.setPointerCapture(e.pointerId);
    sanKhau.dataset.keo = 'co';
    capNhatNutTra();
  });
  document.addEventListener('focusin', () => { vuaBamCanh = false; });
  khungCanh.addEventListener('pointermove', (e) => {
    if (!keo || e.pointerId !== keo.id) return;
    // Bấm thêm chuột phải khi đang giữ chuột trái (sự kiện chord đến dưới dạng pointermove).
    if (e.button === 2) {
      huyKeo();
      return;
    }
    const dx = e.clientX - keo.x;
    keo.x = e.clientX;
    doiGoc(dx * DO_MOI_PX);
  });
  const tha = (e: PointerEvent) => {
    if (!keo || e.pointerId !== keo.id) return;
    ketThucKeo();
  };
  khungCanh.addEventListener('pointerup', tha);
  khungCanh.addEventListener('pointercancel', tha);
  khungCanh.addEventListener('pointerleave', () => { if (!keo) lanDuoc = false; });
  window.addEventListener('blur', ketThucKeo);
  document.addEventListener('contextmenu', (e) => {
    if (!keo) return;
    e.preventDefault();
    huyKeo();
  }, true);
  // Lăn chuột trên khung khi đang soi kính lúp = vặn núm lấy nét.
  khungCanh.addEventListener('wheel', (e) => {
    if (!s || !lanDuoc || keo || s.dungCu !== 'kinh-lup') return;
    e.preventDefault();
    const st = s;
    if (st.netTruocLan === null) {
      st.netTruocLan = st.net;
      st.hoanTac = anhXoay();
      capNhatNutTra();
    }
    datNet(st.net + (e.deltaY < 0 ? 1 : -1) * (Math.abs(e.deltaY) > 40 ? 3 : 1));
    phat('nut');
    clearTimeout(henGhi);
    // Hẹn ghi vẫn chạy; netTruocLan giữ tới thao tác kế tiếp nên Esc vẫn trả được nét (không phụ thuộc tay nhanh hay chậm).
    henGhi = window.setTimeout(() => {
      if (s !== st) return;
      buongTay();
    }, 400);
  }, { passive: false });

  // Esc: huỷ thao tác đang dở; khi rảnh thì cất dụng cụ.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !s || khu.hidden) return;
    const st = s;
    if (keo) {
      e.preventDefault();
      huyKeo();
      return;
    }
    if (st.netTruocLan !== null && st.dungCu === 'kinh-lup') {
      clearTimeout(henGhi);
      const n = st.netTruocLan;
      st.netTruocLan = null;
      st.hoanTac = null;
      datNet(n);
      capNhatNutTra();
      bao(HUY);
      return;
    }
    const a = document.activeElement;
    // Bấm trên khung cảnh (canvas không nhận focus) thì activeElement là body: vẫn tính là đang ở trong khu.
    const trongKhu = a instanceof HTMLElement && (khu.contains(a) || (a === document.body && vuaBamCanh));
    if (!st.dungCu || st.dangTha || !trongKhu) return;
    const ma = st.dungCu;
    const trongBang = bangDc.contains(a);
    chonDungCu(null);
    if (trongBang || !a.isConnected) giaEl.querySelector<HTMLElement>(`[data-ma="${ma}"]`)?.focus();
    bao(`Đã cất ${GIA_DUNG_CU.find((g) => g.ma === ma)!.ten}.`);
  });

  // ---------- Sổ ghi và nghi vấn ----------
  function veSo() {
    const st = tt();
    if (!st.thuTu.length) {
      soGhi.replaceChildren(tao('li', { class: 'bt-so-trong' }, 'Chưa có dòng nào. Mỗi phép đo xong sẽ tự ghi vào đây.'));
      return;
    }
    // Dòng liền nhau cùng một dụng cụ chỉ ghi tên dụng cụ một lần.
    soGhi.replaceChildren(...st.thuTu.map((m, i) => {
      const ten = tenDungCuCua(m);
      const lap = i > 0 && tenDungCuCua(st.thuTu[i - 1]) === ten;
      const g = st.gach.get(m);
      return tao('li', {}, lap ? '' : tao('strong', {}, `${ten}. `), st.ghi.get(m)!,
        g ? tao('span', { class: 'bt-so-gach' }, g.length ? ` Gạch ${g.length}: ${g.join(', ')}.` : ' Chưa gạch thêm nghi vấn nào.') : '');
    }));
  }

  /** Vẽ lại danh sách nghi vấn, trả focus về đúng nút (theo data-so) nếu focus đang ở trong danh sách. */
  function veNghiVan() {
    const st = tt();
    const a = document.activeElement;
    const soFocus = a instanceof HTMLElement && nghiVanEl.contains(a) ? a.closest<HTMLElement>('[data-so]')?.dataset.so : undefined;
    nghiVanEl.replaceChildren(...st.ca.nghiVan.map((d, i) => {
      const lyDo = lyDoLoai(d);
      const sai = st.doanSai.includes(d.slug);
      const li = tao('li', { class: 'bt-nv' + (lyDo.length || sai ? ' bt-gach' : '') });
      const idTt = `bt-tt-${i + 1}`;
      const nut = tao('button', { type: 'button', class: 'pkd-nut bt-chon', 'data-so': String(i + 1), 'aria-describedby': idTt },
        tao('span', { class: 'pkd-so', 'aria-hidden': 'true' }, String(i + 1)), tao('span', {}, `Kết luận: ${d.ten}`));
      if (st.xong || sai || st.buocNguonGoc) nut.setAttribute('aria-disabled', 'true');
      nut.addEventListener('click', () => {
        if (nut.getAttribute('aria-disabled') !== 'true') ketLuan(d);
      });
      const dong = [...new Set(st.thuTu.map((m) => giaTriBai(d, m)).filter(Boolean) as string[])];
      li.append(nut,
        tao('span', { class: 'bt-tt', id: idTt }, sai ? 'Đã đoán, không đúng.' : lyDo.length ? `Không khớp: ${lyDo.join(', ')}.` : 'Còn khả năng.'),
        dong.length ? tao('span', { class: 'bt-bai' }, `Bài ghi: ${dong.join('; ')}.`) : '');
      return li;
    }));
    if (soFocus) nghiVanEl.querySelector<HTMLElement>(`[data-so="${soFocus}"]`)?.focus();
  }

  function ghiCa(giai: boolean, diem: number) {
    const td = tienDo();
    td.tong++;
    if (giai) {
      td.dung++;
      td.diem += diem;
    }
    if (giai && !tt().doanSai.length) {
      td.chuoi++;
      td.chuoiCao = Math.max(td.chuoiCao, td.chuoi);
    } else td.chuoi = 0;
    ghiTienDo('kiemDinh', td);
    veBangDiem(bangDiem, td);
  }

  function ketLuan(d: DaGame) {
    const st = tt();
    if (st.xong || st.dangTha || st.buocNguonGoc) return;
    const dapAn = st.ca.dapAn;
    phanHoi.hidden = false;
    phanHoi.replaceChildren();
    if (d.slug === dapAn.slug) {
      const thuongChuoi = st.doanSai.length ? 0 : 10 * Math.min(tienDo().chuoi, 5);
      const diem = Math.max(0, 100 - 30 * st.doanSai.length + (st.ca.kho ? 50 : 0) + thuongChuoi);
      const chiTiet = ['100', st.doanSai.length ? `trừ ${30 * st.doanSai.length} cho lần đoán sai` : '',
        st.ca.kho ? 'cộng 50 cho ca khó' : '', thuongChuoi ? `cộng ${thuongChuoi} thưởng chuỗi đúng` : ''].filter(Boolean).join(', ');
      if (st.ca.dapAnNguonGoc === null) {
        ghiCa(true, diem);
        ketThuc(`Đúng: mẫu này là ${dapAn.ten}.`, `+${diem} điểm (${chiTiet}).`, false, true, diem, 'dung');
        return;
      }
      // Bước hai: chỉ mở sau khi đúng loài, để không lộ loài nào có biến thể.
      st.buocNguonGoc = true;
      st.diemLoai = diem;
      st.chiTietLoai = chiTiet;
      veNghiVan();
      veBuocHai();
      return;
    }
    st.doanSai.push(d.slug);
    const het = st.doanSai.length >= SAI_TOI_DA;
    const tieuDe = tao('h3', { tabindex: '-1' }, `Chưa đúng: mẫu này không phải ${d.ten}.`);
    phanHoi.append(tieuDe);
    veNghiVan();
    if (het) {
      ghiCa(false, 0);
      ketThuc(`Đáp án: ${dapAn.ten}.`, 'Đã đoán sai hai lần nên mẫu này không tính điểm, chuỗi đúng về 0.', true, false, 0, 'tra');
      return;
    }
    // Gợi ý dụng cụ chưa dùng tách được mẫu với đá vừa đoán (không trích deNham vì đoạn trích nêu tên đáp án).
    const tach = GIA_DUNG_CU.filter((g) => !tuChoiCua(st.ca.hinhThuc, g.ma)).flatMap((g) => phepDoGhiDuoc(st.ca, g.ma, dc))
      .filter((m) => !st.ghi.has(m) && khopQuanSat(d, m, st.ca.quanSat, dc) === false);
    const dungCu = [...new Set(tach.map(tenDungCuCua))];
    const goiY = dungCu.length ? `Gợi ý: ${dungCu.join(', ')} tách được mẫu này với ${d.ten}.` : `Sổ ghi đã đủ để loại ${d.ten}. Đọc lại sổ.`;
    const conLai = `Bạn còn ${SAI_TOI_DA - st.doanSai.length} lần đoán.`;
    phanHoi.append(
      tao('p', {}, goiY),
      tao('p', {}, `${conLai} `, tao('a', { href: `/da/${d.slug}/` }, `Đọc bài ${d.ten}`)),
    );
    tieuDe.focus();
    // A9: tiêu đề đã được đọc khi nhận focus; thông báo chỉ nói phần còn lại.
    bao(`${goiY} ${conLai}`);
  }

  // ---------- Bước hai: nguồn gốc (F1, F2) ----------
  function veBuocHai() {
    const st = tt();
    const da = st.ca.dapAn;
    const choi = bienTheChoiDuoc(da);
    const cauLab = [...new Set((da.nguonGoc?.bienThe ?? []).flatMap((b) => b.cauLab))];
    const h = tao('h3', { tabindex: '-1' }, `Đúng loài: ${da.ten}. Còn nguồn gốc của mẫu.`);
    const khoi = tao('div', { class: 'pkd-ket bt-buoc-hai' }, h,
      tao('p', {}, `Điểm loài: +${st.diemLoai} (${st.chiTietLoai}). Kết luận đúng nguồn gốc được cộng thêm ${DIEM_NGUON_GOC}; kết luận sai thì mẫu không tính điểm. Chỉ được chọn một lần.`),
      tao('p', {}, `Bài viết về ${da.ten} nêu dấu hiệu nhận ra:`),
      tao('ul', { class: 'bt-dau-hieu' }, ...choi.map((b) => tao('li', {},
        tao('strong', {}, `${b.ten}: `), b.dauHieu.filter((x) => x.dungCu === 'kinhLup').map((x) => x.chuGoc).join(' ')))),
    );
    if (cauLab.length) khoi.append(tao('p', {}, 'Bài viết cũng ghi:'), tao('ul', { class: 'bt-dau-hieu' }, ...cauLab.map((c) => tao('li', {}, c))));
    const nhac = tao('p', { class: 'bt-nhac', id: 'bt-nhac-ng', 'data-nhac-ng': '' }, NHAC_NG);
    const nhom = tao('div', { class: 'bt-nut-ng', role: 'group', 'aria-label': 'Kết luận nguồn gốc' },
      ...(['tu-nhien', 'tong-hop', 'xu-ly', 'gui-lab'] as KetLuanNguonGoc[]).map((x) => {
        const b = tao('button', { type: 'button', class: 'pkd-nut' + (x === 'gui-lab' ? ' bt-nut-lab' : ''), 'data-ng': x, 'aria-describedby': 'bt-nhac-ng' }, TEN_KET_LUAN_NG[x]);
        b.addEventListener('click', () => {
          if (b.getAttribute('aria-disabled') !== 'true') chonNguonGoc(x);
        });
        return b;
      }));
    khoi.append(nhac, nhom, tao('p', {}, 'Cách nhận ra đá tổng hợp và đá đã xử lý: ', tao('a', { href: BAI_NGUON_GOC }, 'Kiểm định 7: Tự nhiên, tổng hợp, giả hay đã xử lý'), '.'));
    phanHoi.hidden = false;
    phanHoi.replaceChildren(khoi);
    // Dấu vết tổng hợp / xử lý chỉ hiện trên mẫu từ bước này (bước loài chỉ có bao thể tự nhiên).
    canh.datBaoThe(kieuHienThi(st.ca, true));
    if (st.dungCu === 'kinh-lup') {
      st.thayCuaSo = false;
      st.daXoay = 0;
      capNhatXoay();
    }
    capNhatBuocHai();
    h.focus();
    bao(NHAC_NG);
  }

  function capNhatBuocHai() {
    const st = tt();
    if (!st.buocNguonGoc || st.xong) return;
    const duoc = st.ghi.has('dauVet');
    phanHoi.querySelectorAll<HTMLButtonElement>('[data-ng]').forEach((b) => {
      // Mô tả ẩn mà vẫn được trỏ bằng aria-describedby thì vẫn bị đọc: gỡ hẳn khi nút đã mở.
      if (duoc) {
        b.removeAttribute('aria-disabled');
        b.removeAttribute('aria-describedby');
      } else {
        b.setAttribute('aria-disabled', 'true');
        b.setAttribute('aria-describedby', 'bt-nhac-ng');
      }
    });
    const nhac = phanHoi.querySelector<HTMLElement>('[data-nhac-ng]');
    if (nhac) nhac.hidden = duoc;
  }

  function chonNguonGoc(x: KetLuanNguonGoc) {
    const st = tt();
    if (st.xong || st.dangTha || !st.buocNguonGoc || !st.ghi.has('dauVet') || st.chonNguonGoc) return;
    const dapAnNg = st.ca.dapAnNguonGoc!;
    st.chonNguonGoc = x;
    const ten = st.ca.dapAn.ten;
    if (x === dapAnNg) {
      const diem = st.diemLoai + DIEM_NGUON_GOC;
      ghiCa(true, diem);
      ketThuc(`Đúng: mẫu này là ${ten}, ${thuong(TEN_KET_LUAN_NG[x])}.`,
        `+${diem} điểm (${st.chiTietLoai}, cộng ${DIEM_NGUON_GOC} cho nguồn gốc).`, false, true, diem, x === 'gui-lab' ? 'lab' : 'dung');
    } else {
      ghiCa(false, 0);
      ketThuc(`Đúng loài ${ten}, nhưng nguồn gốc chưa đúng.`,
        `Bạn chọn “${TEN_KET_LUAN_NG[x]}”, kết luận đúng là “${TEN_KET_LUAN_NG[dapAnNg]}”. Mẫu này không tính điểm, chuỗi đúng về 0.`, false, false, 0, 'sai-ng');
    }
  }

  /** Phần giải thích bước hai (đúng hay sai đều hiện): câu nguyên văn của bài. */
  function khoiLyDoNguonGoc(): HTMLElement[] {
    const st = tt();
    const ca = st.ca;
    const dapAnNg = ca.dapAnNguonGoc;
    if (dapAnNg === null || !st.chonNguonGoc) return [];
    const ten = ca.dapAn.ten;
    const ng = ca.quanSat.nguonGoc;
    const mo = dapAnNg === 'tu-nhien' ? 'Mẫu không có dấu hiệu nào trong số bài viết nêu. Không thấy dấu hiệu chưa chứng minh được đá chưa qua xử lý; dấu hiệu bài viết nêu:'
      : dapAnNg === 'gui-lab' ? 'Trên bàn chưa đủ căn cứ, vì bài viết ghi:'
      : 'Dấu vết thấy trên mẫu, theo bài viết:';
    const ra: HTMLElement[] = [tao('h4', {}, 'Nguồn gốc của mẫu')];
    if (ng?.biChe) ra.push(tao('p', {}, CAU_CHAU_CHE));
    const lyDo = lyDoNguonGoc(ca);
    if (lyDo.length) {
      ra.push(tao('p', {}, mo));
      for (const c of lyDo.slice(0, 5)) ra.push(tao('blockquote', {}, tao('p', {}, c), tao('footer', {}, `Bài ${ten}`)));
    }
    ra.push(tao('p', {}, 'Đọc thêm: ', tao('a', { href: BAI_NGUON_GOC }, 'Kiểm định 7: Tự nhiên, tổng hợp, giả hay đã xử lý'), '.'));
    return ra;
  }

  function ketThuc(tieuDe: string, dong: string, noi: boolean, giai: boolean, diem: number, dauKet: 'dung' | 'tra' | 'lab' | 'sai-ng') {
    const st = tt();
    st.xong = true;
    clearTimeout(henGhi);
    clearTimeout(henUv);
    uvCho = null;
    const ca = st.ca;
    const dapAn = ca.dapAn;
    caTruc.push({
      da: dapAn, khach: ca.khachNoi, dung: giai, dungLoai: giai || dauKet === 'sai-ng', doanSai: st.doanSai.length,
      soDo: st.thuTu.length, toiThieu: ca.doKho, diem, nguonGoc: ca.dapAnNguonGoc, chonNguonGoc: st.chonNguonGoc,
    });
    // Dấu trên phiếu (art bible: kết luận là một con dấu; sai chỉ là vết mực nhỏ ở lề, không nháy đỏ).
    const sai = dauKet === 'tra' || dauKet === 'sai-ng';
    phat(sai ? 'dauNhe' : 'dau', giam() ? 0 : 110);
    const dau = phieu.querySelector<HTMLElement>('[data-dau]');
    if (dau) {
      dau.hidden = false;
      dau.dataset.ket = sai ? 'tra' : dauKet;
      dau.textContent = dauKet === 'lab' ? `Chưa đủ căn cứ, gửi phòng lab: ${dapAn.ten}`
        : dauKet === 'dung' ? `Đã thẩm định: ${dapAn.ten}${st.chonNguonGoc ? `, ${thuong(TEN_KET_LUAN_NG[st.chonNguonGoc])}` : ''}`
        : dauKet === 'sai-ng' ? `Đúng loài ${dapAn.ten}, nguồn gốc chưa đúng: trả mẫu`
        : 'Trả mẫu, chưa kết luận';
      if (!giam() && !sai) dau.animate([{ scale: '1.25', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: 110, easing: 'ease-in' });
    }
    const h = tao('h3', { tabindex: '-1' }, tieuDe);
    const khachDung = ca.khachNoi.slug === dapAn.slug;
    const khach = khachDung ? 'Khách khai đúng tên đá.' : `Khách khai sai: đây không phải ${ca.khachNoi.ten}.`;
    const doiChieu = tao('dl', { class: 'bt-doi-chieu' },
      tao('div', {}, tao('dt', {}, 'Khách khai'), tao('dd', {}, ca.khachNoi.ten)),
      tao('div', {}, tao('dt', {}, 'Kết quả đo'), tao('dd', {}, dapAn.ten)));
    const khoi = tao('div', { class: 'pkd-ket' }, h, tao('p', {}, dong), doiChieu, tao('p', {}, khach),
      tao('p', {}, `Bạn đã ghi ${st.thuTu.length} phép đo; mẫu này giải được với ít nhất ${ca.doKho}.`));
    khoi.append(...khoiLyDoNguonGoc());
    if (st.doanSai.length) {
      const trich = st.doanSai.flatMap((slug) => doanPhanBiet(dapAn, ca.nghiVan.find((x) => x.slug === slug)!));
      if (trich.length) {
        khoi.append(tao('h4', {}, 'Cách phân biệt'));
        for (const t of trich.slice(0, 3)) khoi.append(tao('blockquote', {}, tao('p', {}, t.cachPhanBiet!), tao('footer', {}, `Bài ${t.cua.ten}, mục “${t.ten}”`)));
      }
    }
    const t = dapAn.thongSo;
    const kd = dapAn.kiemDinh;
    const bang = tao('dl', { class: 'pkd-bang' });
    const hang: [string, string | undefined][] = [
      ['Chiết suất', t.chietSuat?.goc], ['Lưỡng chiết', kd?.luongChiet?.goc], ['Tỷ trọng', t.tyTrong?.goc],
      ['Độ cứng Mohs', t.doCung?.goc], ['Hệ tinh thể', t.heTinhThe],
    ];
    for (const [k, v] of hang) if (v) bang.append(tao('dt', {}, k), tao('dd', {}, v));
    khoi.append(tao('p', {}, `Số liệu của ${dapAn.ten} trên trang:`), bang);
    if (dapAn.nguon.length) khoi.append(tao('p', { class: 'pkd-nguon' }, `Nguồn: ${dapAn.nguon.map((n) => n.sach).join('; ')}.`));
    const hetCa = caTruc.length >= SO_MAU_CA;
    const tiep = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, hetCa ? 'Xem tổng kết ca trực' : 'Mẫu tiếp theo');
    tiep.addEventListener('click', () => {
      if (hetCa) {
        tongKet();
        return;
      }
      caMoi();
      phieu.querySelector<HTMLElement>('[data-tieu-de-ca]')?.focus();
    });
    khoi.append(tao('p', { class: 'pkd-hang' }, tao('a', { href: `/da/${dapAn.slug}/`, class: 'pkd-lien' }, `Đọc bài ${dapAn.ten}`), tiep));
    if (noi) phanHoi.append(khoi);
    else phanHoi.replaceChildren(khoi);
    veNghiVan();
    h.focus();
    bao(`${dong} ${khach}`);
  }

  const chuNguonGoc = (d: DongCa) => {
    if (d.nguonGoc === null || d.chonNguonGoc === null) return 'không hỏi';
    return d.chonNguonGoc === d.nguonGoc ? `đúng (${TEN_NGAN_NG[d.nguonGoc]})`
      : `sai: chọn “${TEN_NGAN_NG[d.chonNguonGoc]}”, đúng là “${TEN_NGAN_NG[d.nguonGoc]}”`;
  };

  /** Trang tổng kết sau năm mẫu: mỗi mẫu một dòng, link tới bài; ca trực mới bắt đầu từ mẫu 1. */
  function tongKet() {
    const dung = caTruc.filter((d) => d.dung).length;
    const batSai = caTruc.filter((d) => d.dung && d.khach.slug !== d.da.slug).length;
    const khaiSai = caTruc.filter((d) => d.khach.slug !== d.da.slug).length;
    const gon = caTruc.filter((d) => d.dung && d.soDo <= d.toiThieu).length;
    const h = tao('h3', { tabindex: '-1' }, 'Tổng kết ca trực');
    const bang = tao('table', { class: 'bt-tong-ket' },
      tao('caption', {}, `Kết quả ${caTruc.length} mẫu của ca trực`),
      tao('thead', {}, tao('tr', {}, ...['Mẫu', 'Đá', 'Khách khai', 'Kết luận', 'Nguồn gốc', 'Phép đo', 'Điểm'].map((t) => tao('th', { scope: 'col' }, t)))),
      tao('tbody', {}, ...caTruc.map((d, i) => tao('tr', {},
        tao('td', {}, String(i + 1)),
        tao('td', {}, tao('a', { href: `/da/${d.da.slug}/` }, d.da.ten)),
        tao('td', {}, d.khach.slug === d.da.slug ? 'đúng' : `sai (${d.khach.ten})`),
        tao('td', {}, d.dungLoai ? (d.doanSai ? `đúng loài, sau ${d.doanSai} lần sai` : 'đúng loài') : 'trả mẫu'),
        tao('td', {}, chuNguonGoc(d)),
        tao('td', {}, `${d.soDo} (ít nhất ${d.toiThieu})`),
        tao('td', {}, String(d.diem))))));
    const tiep = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, 'Mở ca trực mới');
    tiep.addEventListener('click', () => {
      caMoi();
      phieu.querySelector<HTMLElement>('[data-tieu-de-ca]')?.focus();
    });
    phanHoi.hidden = false;
    phanHoi.replaceChildren(tao('div', { class: 'pkd-ket' }, h,
      tao('p', {}, `Thẩm định đúng ${dung}/${caTruc.length} mẫu. Khách khai sai ${khaiSai} lần, bạn phát hiện ${batSai}. ${gon} mẫu giải bằng số phép đo ít nhất.`),
      tao('div', { class: 'bt-cuon', tabindex: '0', role: 'region', 'aria-label': 'Bảng tổng kết ca trực, cuộn ngang được' }, bang),
      tao('p', {}, 'Mỗi tên đá dẫn tới bài viết của nó, để đọc lại điều vừa đo.'),
      tao('p', { class: 'pkd-hang' }, tiep)));
    h.focus();
    bao(`Đúng ${dung} trên ${caTruc.length} mẫu.`);
  }

  ganPhimSo(goc, khu, nghiVanEl, 6);
  caMoi();
}

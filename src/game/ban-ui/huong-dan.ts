// Ca tập (5 bước) và gợi ý lần đầu cầm mỗi dụng cụ (P9, V15; docs/phien-ban/v15-chot.md P9 mục 2).
// Bóng chữ nằm trên sân khấu (lớp Z_SAN.CHU), ở mép trên hoặc dưới, phía không có mẫu; cắt hộp bao mẫu ở cả hai mép
// thì ra ngoài sân khấu. Mỗi bước tự qua khi người chơi làm đúng việc (sự kiện của BanUI, hoặc P7 gọi buoc()).
// Đọc bước mới qua ui.bao (vùng live duy nhất), không lấy focus.
import { tao } from '../do-vui';
import { GIA_DUNG_CU, type MaDungCu } from '../ban';
import { docCo, ghiCo } from '../luu';
import { Z_SAN, type BanUI, type SuHuongDan, type TaoHuongDan } from './hop-dong';

const KD2 = '/chu-de/kiem-dinh-2-chiet-suat-khuc-xa-ke/';
const KD3 = '/chu-de/kiem-dinh-3-kinh-phan-cuc-va-luong-sac/';
const KD = '/chu-de/kiem-dinh-da-quy/';

type Buoc = {
  chu: string; bai: string; tenBai: string;
  /** Vật cần bấm, để viền nét đứt. */
  chi?: string;
  qua(su: SuHuongDan, dc: MaDungCu | null): boolean;
};
const BUOC: Buoc[] = [
  { chu: 'Chọn khúc xạ kế trên giá.', bai: KD2, tenBai: 'Kiểm định 2', chi: '[data-gia] [data-ma="khuc-xa-ke"]',
    qua: (su, dc) => su === 'chon-dung-cu' && dc === 'khuc-xa-ke' },
  { chu: 'Kéo sợi chỉ tới vạch bóng rồi buông tay.', bai: KD2, tenBai: 'Kiểm định 2',
    qua: (su, dc) => su === 'ghi' && dc === 'khuc-xa-ke' },
  { chu: 'Đo thêm bằng kính phân cực.', bai: KD3, tenBai: 'Kiểm định 3', chi: '[data-gia] [data-ma="phan-cuc"]',
    qua: (su, dc) => su === 'ghi' && dc === 'phan-cuc' },
  { chu: 'So số đo với bảng. Bấm Loại ở đá không khớp.', bai: KD, tenBai: 'Kiểm định đá quý', chi: '[data-nghi-van]',
    qua: (su) => su === 'loai' },
  { chu: 'Chọn đá còn lại rồi bấm Kết luận.', bai: KD, tenBai: 'Kiểm định đá quý', chi: '[data-nghi-van]',
    qua: (su) => su === 'dong-dau' },
];

/** Dụng cụ của một phép đo (đối số sự kiện 'ghi' nếu P7 truyền mã phép đo). */
const dcCuaPhepDo = (ma: unknown): MaDungCu | null => {
  if (typeof ma !== 'string') return null;
  if (GIA_DUNG_CU.some((g) => g.ma === ma)) return ma as MaDungCu;
  if (ma === 'chietSuat' || ma === 'luongChiet') return 'khuc-xa-ke';
  if (ma === 'phanCuc') return 'phan-cuc';
  if (ma === 'daSac') return 'luong-sac';
  if (ma.startsWith('chatLong-')) return 'chat-long';
  if (ma.startsWith('phatQuang')) return 'uv';
  if (ma === 'catKhai' || ma === 'baoThe' || ma === 'dauVet') return 'kinh-lup';
  return null;
};

type Hop = { x: number; y: number; w: number; h: number };
const cat = (a: Hop, b: Hop) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export const taoHuongDan: TaoHuongDan = (ui: BanUI) => {
  let dangO = -1; // -1 = không chạy ca tập
  let henAn = 0;
  let henCho = 0;
  const bong = tao('div', { class: 'hd-bong', hidden: '' });
  bong.style.zIndex = String(Z_SAN.CHU);

  const boChi = () => ui.goc.querySelectorAll('[data-hd-chi]').forEach((e) => e.removeAttribute('data-hd-chi'));

  /**
   * Hộp tròn thị kính đang mở (ban-ui/thi-kinh.ts, .tk-o), toạ độ trong sân khấu. Đo bằng offset* như vungTron(): bỏ
   * qua transform scale lúc mở, ra đúng cỡ cuối.
   */
  function hopThiKinh(): Hop | null {
    const tk = ui.sanKhau.querySelector<HTMLElement>('.tk:not([hidden])');
    const o = tk?.querySelector<HTMLElement>('.tk-o');
    if (!tk || !o || !o.offsetWidth) return null;
    return { x: tk.offsetLeft + o.offsetLeft, y: tk.offsetTop + o.offsetTop, w: o.offsetWidth, h: o.offsetHeight };
  }

  /**
   * Đặt bóng chữ ở mép không có mẫu và không che thị kính (v4 GD-2: ở 1024 px bóng chữ che nửa thị kính); cắt một
   * trong hai hộp ở cả hai mép thì ra ngoài sân khấu (ngay sau nó).
   */
  function datCho() {
    if (bong.hidden) return;
    const san = ui.sanKhau;
    if (bong.parentElement !== san) san.append(bong);
    const hb = ui.hopBaoMau();
    const vat: Hop[] = [];
    if (hb) vat.push(hb);
    const tk = hopThiKinh();
    if (tk) vat.push(tk);
    const cao = san.clientHeight;
    const thu: ('tren' | 'duoi')[] = hb && hb.y + hb.h / 2 < cao / 2 ? ['duoi', 'tren'] : ['tren', 'duoi'];
    for (const cho of thu) {
      bong.dataset.cho = cho;
      if (!vat.length) return;
      const r = bong.getBoundingClientRect();
      const s = san.getBoundingClientRect();
      const o = { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
      if (!vat.some((h) => cat(o, h))) return;
    }
    bong.dataset.cho = 'ngoai';
    san.after(bong);
  }
  let henDat = 0;
  const datChoSau = () => {
    cancelAnimationFrame(henDat);
    henDat = requestAnimationFrame(() => datCho());
  };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(datChoSau) : null;
  ro?.observe(ui.sanKhau);
  // Thị kính mở, đóng (thuộc tính hidden, data-mo của .tk): đặt lại chỗ bóng chữ.
  const mo = typeof MutationObserver === 'function'
    ? new MutationObserver((ds) => { if (ds.some((d) => (d.target as Element).classList?.contains('tk'))) datChoSau(); })
    : null;
  mo?.observe(ui.sanKhau, { subtree: true, attributes: true, attributeFilter: ['hidden', 'data-mo'] });

  // v3 PD-9: bóng chữ đang hiện thì nhãn góc "Chọn một dụng cụ trên giá." ([data-the-dc]) ẩn (CSS theo data-hd-hien),
  // không để hai lời chồng nhau ở mép trên sân khấu.
  function hien(noiDung: (Node | string)[]) {
    clearTimeout(henAn);
    bong.replaceChildren(...noiDung);
    bong.hidden = false;
    ui.sanKhau.dataset.hdHien = '';
    datCho();
  }
  function an() {
    clearTimeout(henAn);
    bong.hidden = true;
    delete ui.sanKhau.dataset.hdHien;
    boChi();
  }

  /** Lời khách (nếu P7 dựng bóng lời khách trên sân khấu) đang hiện thì chờ, không chồng hai lời. */
  const loiKhachDangHien = () => {
    const el = ui.goc.querySelector<HTMLElement>('[data-loi-khach]');
    return !!el && !el.hidden && el.getClientRects().length > 0;
  };

  function veBuoc() {
    clearTimeout(henCho);
    if (dangO < 0) return;
    if (loiKhachDangHien()) {
      bong.hidden = true;
      delete ui.sanKhau.dataset.hdHien;
      henCho = window.setTimeout(veBuoc, 400);
      return;
    }
    const b = BUOC[dangO];
    boChi();
    if (b.chi) ui.goc.querySelector(b.chi)?.setAttribute('data-hd-chi', '');
    const boQuaNut = tao('button', { type: 'button' }, 'Bỏ qua hướng dẫn');
    boQuaNut.addEventListener('click', () => api.boQua());
    hien([
      tao('p', { class: 'hd-buoc' }, `Bước ${dangO + 1}/${BUOC.length}`),
      tao('p', {}, b.chu),
      tao('p', { class: 'hd-hang' }, tao('a', { href: b.bai }, `Đọc ${b.tenBai}`), boQuaNut),
    ]);
    ui.bao(b.chu);
  }

  function xong() {
    dangO = -1;
    ghiCo('pkd-da-tap', 'xong');
    an();
  }

  let suCuoi = '';
  let lucCuoi = 0;
  function nhan(su: SuHuongDan, doiSo?: unknown) {
    // Cùng một sự kiện tới hai đường (ui.on và P7 gọi buoc) trong cùng nhịp: chỉ tính một lần.
    const bay = performance.now();
    if (su === suCuoi && bay - lucCuoi < 60) return;
    suCuoi = su;
    lucCuoi = bay;
    const dc = dcCuaPhepDo(doiSo) ?? ui.dungCuDangCam();
    if (dangO >= 0) {
      if (su === 'chon-dung-cu' && dc) ghiCo('pkd-dc-da-dung', dc);
      // v4 GD-2: đóng dấu là kết luận, ở bước nào cũng ẩn hướng dẫn (không còn "Bước 5/5" sau khi đóng dấu).
      if (su === 'dong-dau') { xong(); return; }
      // Bấm Loại trước khi tới bước Loại (vd. còn ở bước phân cực): nhảy tới bước sau đó, không kẹt. Sự kiện khác chỉ
      // tính cho bước hiện tại, để không bỏ qua lời dạy khúc xạ kế.
      const den = su === 'loai' ? BUOC.length : dangO + 1;
      let toi = -1;
      for (let i = dangO; i < den && toi < 0; i++) if (BUOC[i].qua(su, dc)) toi = i;
      if (toi < 0) return;
      dangO = toi + 1;
      if (dangO >= BUOC.length) xong();
      else veBuoc();
      return;
    }
    if (su === 'dong-dau') { an(); return; }
    // Ngoài ca tập: lần đầu cầm mỗi dụng cụ thì hiện một dòng thao tác.
    if (su === 'chon-dung-cu' && dc) {
      if (docCo('pkd-dc-da-dung').includes(dc)) { an(); return; }
      ghiCo('pkd-dc-da-dung', dc);
      const g = GIA_DUNG_CU.find((x) => x.ma === dc);
      if (!g) return;
      hien([tao('p', {}, g.thaoTac)]);
      henAn = window.setTimeout(an, 6000);
    } else if (su === 'ghi' && !bong.hidden) an();
  }

  for (const su of ['chon-dung-cu', 'ghi', 'loai', 'chon-nghi-van', 'dong-dau'] as SuHuongDan[]) {
    ui.on(su, (...a: unknown[]) => nhan(su, a[0]));
  }
  ui.on('ca-moi', () => { if (dangO < 0) an(); });

  const api = {
    batDau() {
      dangO = 0;
      veBuoc();
    },
    buoc(su: SuHuongDan) { nhan(su); },
    xemLai() {
      dangO = 0;
      veBuoc();
    },
    boQua() {
      xong();
      ui.bao('Đã bỏ qua hướng dẫn.');
    },
    dangChay: () => dangO >= 0,
  };
  return api;
};

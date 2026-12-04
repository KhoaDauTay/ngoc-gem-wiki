// Giao diện bàn thẩm định (chế độ Ca kiểm định, Phiên bản 12). Cơ chế theo thiết kế "Nhà Thẩm Định" của
// chủ dự án (F:\game-dev\my-game): đo tự do, mỗi dụng cụ là một thao tác tay (xoay đá dưới kính lúp,
// kéo sợi chỉ khúc xạ kế, xoay giữa hai kính phân cực, thả vào chất lỏng, bật đèn UV); kết quả ghi vào sổ,
// nghi vấn tự gạch khi không khớp. Logic ở ban.ts, cảnh 3D ở ban-3d.ts (tải lười; không WebGL2 thì vẽ 2D).
import { $, tao, taiDuLieu, veBangDiem, ganPhimSo } from './do-vui';
import { docTienDo, ghiTienDo } from './luu';
import { soViet } from './doc-thong-so.ts';
import { doanPhanBiet, type DaGame, type DuLieuGame, type MaPhepDo } from './kiem-dinh';
import {
  GIA_DUNG_CU, TEN_HINH_THUC, cauSo, giaTriBai, khopQuanSat, kieuBaoThe, lyDoTuChoi, mauPhatQuang, noiChim,
  phepDoCua, phepDoDuocDung, phepDoGhiDuoc, taoCaBan, type CaBan, type KetQuaNoi, type MaDungCu,
} from './ban';
import type { MauVat } from './ban-3d';

type Canh = {
  datMauVat(m: MauVat): void;
  cheDo(ma: MaDungCu | null): void;
  datYaw(d: number): void;
  hienBaoThe(v: number): void;
  datUv(bat: boolean, mau: string | null): void;
  datPhanCuc(s: number): void;
  dungCoc(nhan: string[]): void;
  tuChoi(): void;
  thaChatLong(i: number, k: KetQuaNoi): Promise<void>;
};

const SAI_TOI_DA = 2;
const W_DU = 20; // độ: trong cửa sổ này bao thể hiện rõ hoàn toàn
const W_MO = 10; // độ: dải mờ dần hai bên cửa sổ
const DO_MOI_PX = 0.5;
const KHOP_CHI = 0.004; // sợi chỉ cách mép bóng không quá chừng này thì tính là trùng
const THANG = { min: 1.4, max: 1.81 };

/** Độ rõ của bao thể theo góc xoay (cửa sổ lặp lại mỗi 180°). */
export function doRo(yaw: number, cuaSo: number) {
  const a = ((yaw % 180) + 180) % 180;
  const d0 = Math.abs(a - cuaSo);
  const d = Math.min(d0, 180 - d0);
  return Math.min(1, Math.max(0, 1 - Math.max(0, d - W_DU) / W_MO));
}

const giam = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Cảnh 2D dự phòng (không WebGL2) ----------
function taoCanh2D(khung: HTMLElement): Canh {
  const img = tao('img', { alt: '', class: 'bt-2d-da', width: '160', height: '160' });
  const bt = tao('span', { class: 'bt-2d-bt', 'aria-hidden': 'true' });
  const coc = tao('div', { class: 'bt-2d-coc', 'aria-hidden': 'true' });
  khung.append(tao('div', { class: 'bt-2d' }, img, bt), coc);
  let yaw = 0, uv: string | null = null, uvBat = false, pc = -1, ma: MaDungCu | null = null;
  const ve = () => {
    img.style.transform = `rotate(${yaw}deg)`;
    img.style.filter = uvBat ? (uv ? `brightness(.5) drop-shadow(0 0 14px ${uv}) drop-shadow(0 0 4px ${uv})` : 'brightness(.25)')
      : pc >= 0 ? `brightness(${0.15 + pc * 0.95})` : '';
    khung.dataset.toi = uvBat || pc >= 0 ? 'co' : '';
  };
  return {
    datMauVat(m) {
      img.src = `/icon-da/${m.slug}.svg`;
      bt.textContent = '';
    },
    cheDo(m) {
      ma = m;
      pc = m === 'phan-cuc' ? 0 : -1;
      uvBat = false;
      coc.hidden = m !== 'chat-long';
      ve();
    },
    datYaw(d) { yaw = d; ve(); },
    hienBaoThe(v) { bt.style.opacity = ma === 'kinh-lup' ? String(v) : '0'; bt.textContent = v > 0.5 ? 'Bắt sáng' : ''; },
    datUv(b, m) { uvBat = b; uv = m; ve(); },
    datPhanCuc(s) { pc = s; ve(); },
    dungCoc(nhan) { coc.replaceChildren(...nhan.map((n) => tao('span', {}, n))); },
    tuChoi() {
      if (giam()) return;
      img.animate([{ translate: '0' }, { translate: '-6px' }, { translate: '6px' }, { translate: '0' }], 300);
    },
    async thaChatLong(i, k) {
      [...coc.children].forEach((c, j) => ((c as HTMLElement).dataset.ket = j === i ? k : (c as HTMLElement).dataset.ket ?? ''));
    },
  };
}

// ---------- Khởi động ----------
export async function khoiDongBan(goc: HTMLElement) {
  const dl = await taiDuLieu(goc);
  if (!dl) return;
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
  const bao = (s: string) => {
    thongBao.textContent = '';
    requestAnimationFrame(() => (thongBao.textContent = s));
  };

  // Cảnh: 3D nếu có WebGL2, không thì 2D.
  let canh: Canh;
  let co3d = false;
  try {
    co3d = !!document.createElement('canvas').getContext('webgl2');
  } catch { /* không có */ }
  if (co3d) {
    try {
      const m = await import('./ban-3d');
      canh = m.taoCanhBan(khungCanh);
    } catch {
      co3d = false;
      canh = taoCanh2D(khungCanh);
    }
  } else canh = taoCanh2D(khungCanh);
  sanKhau.dataset.kieu = co3d ? '3d' : '2d';
  canh.dungCoc(dc.chatLong.danhSach.map((c) => soViet(c.tyTrong)));

  const tienDo = () => docTienDo('kiemDinh');
  if (oKho) {
    oKho.checked = !!tienDo().kho;
    oKho.addEventListener('change', () => {
      ghiTienDo('kiemDinh', { ...tienDo(), kho: oKho.checked });
    });
  }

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
    uv: boolean;
    dangTha: boolean;
    soCa: number;
  };
  let s: TT;

  const tenDungCuCua = (ma: MaPhepDo) => GIA_DUNG_CU.find((g) => phepDoCua(g.ma, dc).includes(ma))?.ten ?? '';

  function caMoi() {
    // ?hinh=roi|tho|gan-lo|gan-che: ép hình thức mẫu (để thử từng dạng).
    const hinh = new URLSearchParams(location.search).get('hinh');
    const ca = taoCaBan(dl as DuLieuGame, Math.random, { kho: oKho?.checked, hinhThuc: hinh && hinh in TEN_HINH_THUC ? (hinh as CaBan['hinhThuc']) : undefined });
    if (!ca) {
      dangTai.textContent = 'Không tạo được ca mới. Tải lại trang để thử lại.';
      return;
    }
    s = { ca, ghi: new Map(), thuTu: [], doanSai: [], xong: false, dungCu: null, yaw: 0, daXoay: 0, thayCuaSo: false, chi: 1.5, mepThu: 0, uv: false, dangTha: false, soCa: (s?.soCa ?? 0) + 1 };
    const da = ca.dapAn;
    canh.datMauVat({
      mau: da.mau, kieu: da.kieu, hinhThuc: ca.hinhThuc, slug: da.slug,
      baoThe: kieuBaoThe(da.kiemDinh?.baoThe ?? []), catKhaiRo: ca.quanSat.catKhai === 'ro',
    });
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
    const ca = s.ca;
    phieu.replaceChildren(
      tao('h2', { id: 'bt-tieu-de-ca', tabindex: '-1', 'data-tieu-de-ca': '' }, `Mẫu số ${s.soCa}`),
      tao('dl', { class: 'bt-phieu-dl' },
        tao('div', {}, tao('dt', {}, 'Hình thức'), tao('dd', {}, TEN_HINH_THUC[ca.hinhThuc])),
        tao('div', {}, tao('dt', {}, 'Khách nói'), tao('dd', {}, `“Đây là ${ca.khachNoi.ten}.”`)),
      ),
      ca.kho ? tao('p', { class: 'bt-the-kho' }, 'Ca khó: nghi vấn là những đá dễ nhầm với nhau') : '',
    );
  }

  // ---------- Giá dụng cụ ----------
  function veGia() {
    giaEl.replaceChildren(...GIA_DUNG_CU.map((g, i) => {
      const tuChoi = lyDoTuChoi(s.ca.hinhThuc, g.ma);
      const daDung = phepDoCua(g.ma, dc).some((p) => s.ghi.has(p));
      const nut = tao('button', {
        type: 'button', class: 'bt-dc', 'data-ma': g.ma, 'aria-pressed': String(s.dungCu === g.ma),
        ...(tuChoi ? { 'data-tu-choi': '' } : {}),
      }, tao('span', { class: 'bt-dc-so', 'aria-hidden': 'true' }, String.fromCharCode(65 + i)), tao('span', {}, g.ten),
      daDung ? tao('span', { class: 'bt-dc-ghi' }, 'đã ghi') : '');
      nut.addEventListener('click', () => chonDungCu(s.dungCu === g.ma ? null : g.ma));
      return tao('li', {}, nut);
    }));
  }

  function chonDungCu(ma: MaDungCu | null) {
    if (s.dangTha) return;
    const truoc = s.dungCu;
    s.dungCu = ma;
    s.daXoay = 0;
    s.thayCuaSo = false;
    s.uv = false;
    s.mepThu = 0;
    sanKhau.dataset.dungCu = ma ?? '';
    sanKhau.dataset.batSang = '';
    const tuChoi = ma ? lyDoTuChoi(s.ca.hinhThuc, ma) : null;
    canh.cheDo(tuChoi ? null : ma);
    canh.datYaw(s.yaw);
    canh.hienBaoThe(0);
    giaEl.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ma === ma)));
    veBang(tuChoi);
    if (tuChoi) {
      canh.tuChoi();
      bao(`Không dùng được: ${tuChoi}`);
    } else if (ma && ma !== truoc) {
      const g = GIA_DUNG_CU.find((x) => x.ma === ma)!;
      bao(`${g.ten}. ${g.cachDung}`);
    }
    if (ma === 'phan-cuc') capNhatPhanCuc();
    if (ma === 'kinh-lup') canh.hienBaoThe(doRo(s.yaw, s.ca.gocCuaSo));
  }

  /** Ghi một phép đo vào sổ (một lần mỗi phép), cập nhật nghi vấn, báo lại. */
  function ghi(cacMa: MaPhepDo[]) {
    const moi = cacMa.filter((m) => !s.ghi.has(m));
    const truocLoai = new Set(s.ca.nghiVan.filter((d) => lyDoLoai(d).length).map((d) => d.slug));
    const cau: string[] = [];
    for (const m of moi) {
      const c = cauSo(s.ca.dapAn, m, s.ca.quanSat, dc);
      if (!c) continue;
      s.ghi.set(m, c);
      s.thuTu.push(m);
      cau.push(c);
    }
    if (!cau.length) return;
    const loaiMoi = s.ca.nghiVan.filter((d) => !truocLoai.has(d.slug) && lyDoLoai(d).length);
    veSo();
    veNghiVan();
    veGia();
    giaEl.querySelector(`[data-ma="${s.dungCu}"]`)?.setAttribute('aria-pressed', 'true');
    soGhi.lastElementChild?.animate?.(giam() ? [] : [{ background: 'color-mix(in oklab, var(--vang) 45%, transparent)' }, { background: 'transparent' }], 1200);
    bao(`Đã ghi: ${cau.join(' ')} ${loaiMoi.length ? `Gạch: ${loaiMoi.map((d) => d.ten).join(', ')}.` : 'Chưa gạch thêm nghi vấn nào.'}`);
  }

  function lyDoLoai(d: DaGame) {
    const ten = new Set<string>();
    for (const m of s.thuTu) {
      if (khopQuanSat(d, m, s.ca.quanSat, dc) === false) {
        ten.add(m.startsWith('chatLong-') ? 'tỷ trọng' : m === 'chietSuat' ? 'chiết suất' : m === 'luongChiet' ? 'lưỡng chiết'
          : m === 'phanCuc' ? 'kính phân cực' : m === 'daSac' ? 'đa sắc' : m === 'phatQuang' ? 'đèn UV' : m === 'catKhai' ? 'cát khai' : m);
      }
    }
    return [...ten];
  }

  // ---------- Bảng điều khiển theo dụng cụ ----------
  function veBang(tuChoi: string | null) {
    const ma = s.dungCu;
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
    if (ma === 'uv') dk.push(dieuKhienUv());
    bangDc.replaceChildren(...dau, cachDung, ...dk);
    if (ma === 'luong-sac') capNhatLuongSac();
    if (ma === 'khuc-xa-ke') capNhatThang();
  }

  // Xoay: kéo trên sân khấu hoặc thanh trượt (phím mũi tên 5° mỗi lần).
  function dieuKhienXoay(ma: MaDungCu) {
    const id = 'bt-xoay';
    const o = tao('input', { type: 'range', id, min: '0', max: '360', step: '5', value: String(Math.round(s.yaw / 5) * 5 % 360), 'data-xoay': '' }) as HTMLInputElement;
    o.addEventListener('input', () => doiGoc(Number(o.value) - (((s.yaw % 360) + 360) % 360)));
    o.addEventListener('change', buongTay);
    const nhan = ma === 'luong-sac' ? 'Xoay kính lưỡng sắc' : 'Xoay mẫu';
    return [tao('label', { for: id, class: 'bt-nhan' }, nhan, tao('output', { for: id, 'data-goc': '' }, `${Math.round(((s.yaw % 360) + 360) % 360)}°`)), o,
      tao('p', { class: 'bt-tien' }, tao('span', { 'data-tien-xoay': '' }, ''))];
  }

  function doiGoc(delta: number) {
    if (!delta) return;
    s.yaw += delta;
    s.daXoay += Math.abs(delta);
    canh.datYaw(s.yaw);
    const goc360 = Math.round(((s.yaw % 360) + 360) % 360);
    const out = bangDc.querySelector('[data-goc]');
    if (out) out.textContent = `${goc360}°`;
    const o = bangDc.querySelector<HTMLInputElement>('[data-xoay]');
    if (o && document.activeElement !== o) o.value = String(Math.round(goc360 / 5) * 5);
    if (s.dungCu === 'kinh-lup') {
      const v = doRo(s.yaw, s.ca.gocCuaSo);
      canh.hienBaoThe(v);
      sanKhau.dataset.batSang = v >= 0.95 && coGiDeThay() ? 'co' : '';
      if (v >= 0.95) s.thayCuaSo = true;
    }
    if (s.dungCu === 'phan-cuc') capNhatPhanCuc();
    if (s.dungCu === 'luong-sac') capNhatLuongSac();
    const can = s.dungCu === 'luong-sac' ? 90 : 180;
    const tien = bangDc.querySelector('[data-tien-xoay]');
    if (tien) tien.textContent = s.daXoay >= can || s.thayCuaSo ? 'Buông tay để ghi vào sổ.' : `Đã xoay ${Math.min(can, Math.round(s.daXoay))}° / ${can}°`;
  }

  /** Mẫu có bao thể hay mặt cát khai để kính lúp bắt sáng không. */
  const coGiDeThay = () => !!kieuBaoThe(s.ca.dapAn.kiemDinh?.baoThe ?? []).length || s.ca.quanSat.catKhai === 'ro';

  function buongTay() {
    const ma = s.dungCu;
    if (!ma) return;
    if (ma === 'kinh-lup' && (s.thayCuaSo || s.daXoay >= 180)) ghi(phepDoGhiDuoc(s.ca, 'kinh-lup', dc));
    if (ma === 'phan-cuc' && s.daXoay >= 180) ghi(['phanCuc']);
    if (ma === 'luong-sac' && s.daXoay >= 90) ghi(['daSac']);
  }

  function capNhatPhanCuc() {
    const dh = s.ca.quanSat.dangHuong;
    const t = (s.yaw * Math.PI) / 180;
    canh.datPhanCuc(dh === 'di-huong' ? Math.abs(Math.sin(2 * t)) : dh === 'dang-huong' ? 0.03 : 0.3);
  }

  function oLuongSac() {
    return tao('div', { class: 'bt-luong-sac', 'aria-hidden': 'true', style: `--mau:${s.ca.dapAn.mau}` },
      tao('span', { class: 'bt-ls-o bt-ls-trai' }), tao('span', { class: 'bt-ls-o bt-ls-phai' }));
  }
  function capNhatLuongSac() {
    const o = bangDc.querySelector<HTMLElement>('.bt-luong-sac');
    if (!o) return;
    const co = s.ca.quanSat.daSac === 'co';
    o.style.setProperty('--lech', co ? String(Math.abs(Math.sin((2 * s.yaw * Math.PI) / 180))) : '0');
  }

  // Khúc xạ kế: thang 1,40–1,81, sợi chỉ là thanh trượt bước 0,001.
  function dieuKhienKhucXa() {
    const qs = s.ca.quanSat;
    if (!qs.ri) {
      queueMicrotask(() => ghi(['chietSuat']));
      return [tao('p', { class: 'bt-goi-y' }, 'Bài viết về mẫu này chưa ghi chiết suất, nên thang đo không có gì để đọc.')];
    }
    const thang = tao('div', { class: 'bt-thang', 'aria-hidden': 'true' },
      tao('div', { class: 'bt-truong', 'data-truong': '' }, tao('span', { class: 'bt-chi', 'data-chi': '' })),
      tao('div', { class: 'bt-vach' }, ...[1.4, 1.5, 1.6, 1.7, 1.8].map((v) => tao('span', { style: `--p:${(v - THANG.min) / (THANG.max - THANG.min)}` }, soViet(v, 2)))));
    const id = 'bt-chi';
    const o = tao('input', { type: 'range', id, min: String(THANG.min), max: String(THANG.max), step: '0.001', value: String(s.chi) }) as HTMLInputElement;
    o.addEventListener('input', () => {
      s.chi = Number(o.value);
      capNhatThang();
    });
    const nut = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, 'Đọc mép bóng');
    nut.addEventListener('click', docMep);
    return [thang, tao('label', { for: id, class: 'bt-nhan' }, 'Sợi chỉ', tao('output', { for: id, 'data-so-chi': '' })), o,
      tao('p', { class: 'bt-hang' }, nut, tao('span', { class: 'bt-tien', 'data-tien-chi': '' }))];
  }

  function capNhatThang() {
    const qs = s.ca.quanSat;
    const p = (v: number) => (v - THANG.min) / (THANG.max - THANG.min);
    const truong = bangDc.querySelector<HTMLElement>('[data-truong]');
    if (!truong || !qs.ri) return;
    if ('otl' in qs.ri) {
      truong.style.setProperty('--mep', '0');
      truong.style.setProperty('--mep2', '0');
      truong.dataset.otl = '';
    } else {
      truong.style.setProperty('--mep', String(p(qs.ri.gt)));
      truong.style.setProperty('--mep2', String(p(qs.ri.gt + (qs.luongChiet ?? 0))));
    }
    truong.style.setProperty('--chi', String(p(s.chi)));
    const out = bangDc.querySelector('[data-so-chi]');
    if (out) out.textContent = soViet(s.chi, 3);
    const tien = bangDc.querySelector('[data-tien-chi]');
    if (tien) {
      const conMep2 = qs.luongChiet && s.ghi.has('chietSuat') && !s.ghi.has('luongChiet');
      tien.textContent = s.ghi.has('chietSuat') && !conMep2 ? 'Đã ghi.' : conMep2 ? 'Còn mép thứ hai.' : '';
    }
  }

  function docMep() {
    const qs = s.ca.quanSat;
    if (!qs.ri) return;
    const tien = bangDc.querySelector('[data-tien-chi]');
    const noi = (t: string) => { if (tien) tien.textContent = t; bao(t); };
    if ('otl' in qs.ri) {
      if (s.chi >= THANG.max - 0.005) ghi(['chietSuat']);
      else noi('Chưa thấy mép bóng ở chỗ sợi chỉ. Kéo hết thang rồi đọc lại.');
      return;
    }
    const can = s.ghi.has('chietSuat') && qs.luongChiet ? qs.ri.gt + qs.luongChiet : qs.ri.gt;
    if (Math.abs(s.chi - can) > KHOP_CHI) {
      noi('Sợi chỉ chưa nằm đúng mép bóng.');
      return;
    }
    s.chi = Math.round(can * 1000) / 1000;
    const o = bangDc.querySelector<HTMLInputElement>('#bt-chi');
    if (o) o.value = String(s.chi);
    if (!s.ghi.has('chietSuat')) ghi(qs.luongChiet === 0 ? ['chietSuat', 'luongChiet'] : ['chietSuat']);
    else ghi(['luongChiet']);
    capNhatThang();
  }

  function dieuKhienChatLong() {
    const ds = tao('ul', { class: 'bt-coc' });
    dc.chatLong.danhSach.forEach((c, i) => {
      const ma = `chatLong-${i}` as MaPhepDo;
      const nut = tao('button', { type: 'button', class: 'pkd-nut' }, `Thả vào chất lỏng ${soViet(c.tyTrong)}`,
        s.ghi.has(ma) ? tao('span', { class: 'pkd-ghi' }, 'đã ghi') : '');
      nut.addEventListener('click', async () => {
        if (s.dangTha) return;
        const tt = s.ca.quanSat.tyTrong;
        s.dangTha = true;
        ds.setAttribute('aria-busy', 'true');
        await canh.thaChatLong(i, tt === null ? 'lo-lung' : noiChim(tt, c.tyTrong, dc.chatLong.dungSai));
        s.dangTha = false;
        ds.removeAttribute('aria-busy');
        ghi([ma]);
        if (s.dungCu === 'chat-long') {
          veBang(null);
          bangDc.querySelectorAll<HTMLButtonElement>('.bt-coc button')[i]?.focus();
        }
      });
      ds.append(tao('li', {}, nut));
    });
    return ds;
  }

  function dieuKhienUv() {
    const nut = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh', 'aria-pressed': String(s.uv) }, s.uv ? 'Tắt đèn UV' : 'Bật đèn UV');
    nut.addEventListener('click', () => {
      s.uv = !s.uv;
      const qs = s.ca.quanSat;
      const mau = qs.phatQuang === 'phat-quang' ? (mauPhatQuang(s.ca.dapAn.kiemDinh?.phatQuang?.chu) ?? '#e9efff') : null;
      canh.datUv(s.uv, mau);
      sanKhau.dataset.uv = s.uv ? 'bat' : '';
      nut.setAttribute('aria-pressed', String(s.uv));
      nut.textContent = s.uv ? 'Tắt đèn UV' : 'Bật đèn UV';
      if (s.uv) setTimeout(() => s.uv && s.dungCu === 'uv' && ghi(['phatQuang']), giam() ? 0 : 700);
    });
    return nut;
  }

  // Kéo trên sân khấu để xoay (kính lúp, kính phân cực, kính lưỡng sắc).
  let keo: { x: number; id: number } | null = null;
  khungCanh.addEventListener('pointerdown', (e) => {
    if (!s || !['kinh-lup', 'phan-cuc', 'luong-sac'].includes(s.dungCu ?? '') || lyDoTuChoi(s.ca.hinhThuc, s.dungCu!)) return;
    keo = { x: e.clientX, id: e.pointerId };
    khungCanh.setPointerCapture(e.pointerId);
    sanKhau.dataset.keo = 'co';
  });
  khungCanh.addEventListener('pointermove', (e) => {
    if (!keo || e.pointerId !== keo.id) return;
    const dx = e.clientX - keo.x;
    keo.x = e.clientX;
    doiGoc(dx * DO_MOI_PX);
  });
  const tha = (e: PointerEvent) => {
    if (!keo || e.pointerId !== keo.id) return;
    keo = null;
    sanKhau.dataset.keo = '';
    buongTay();
  };
  khungCanh.addEventListener('pointerup', tha);
  khungCanh.addEventListener('pointercancel', tha);

  // ---------- Sổ ghi và nghi vấn ----------
  function veSo() {
    if (!s.thuTu.length) {
      soGhi.replaceChildren(tao('li', { class: 'bt-so-trong' }, 'Chưa có dòng nào. Mỗi phép đo xong sẽ tự ghi vào đây.'));
      return;
    }
    // Dòng liền nhau cùng một dụng cụ chỉ ghi tên dụng cụ một lần.
    soGhi.replaceChildren(...s.thuTu.map((m, i) => {
      const ten = tenDungCuCua(m);
      const lap = i > 0 && tenDungCuCua(s.thuTu[i - 1]) === ten;
      return tao('li', {}, lap ? '' : tao('strong', {}, `${ten}. `), s.ghi.get(m)!);
    }));
  }

  function veNghiVan() {
    nghiVanEl.replaceChildren(...s.ca.nghiVan.map((d, i) => {
      const lyDo = lyDoLoai(d);
      const sai = s.doanSai.includes(d.slug);
      const li = tao('li', { class: 'bt-nv' + (lyDo.length || sai ? ' bt-gach' : '') });
      const idTt = `bt-tt-${i + 1}`;
      const nut = tao('button', { type: 'button', class: 'pkd-nut bt-chon', 'data-so': String(i + 1), 'aria-describedby': idTt },
        tao('span', { class: 'pkd-so', 'aria-hidden': 'true' }, String(i + 1)), tao('span', {}, `Kết luận: ${d.ten}`));
      if (s.xong || sai) nut.setAttribute('aria-disabled', 'true');
      nut.addEventListener('click', () => {
        if (nut.getAttribute('aria-disabled') !== 'true') ketLuan(d);
      });
      const dong = [...new Set(s.thuTu.map((m) => giaTriBai(d, m)).filter(Boolean) as string[])];
      li.append(nut,
        tao('span', { class: 'bt-tt', id: idTt }, sai ? 'Đã đoán, không đúng.' : lyDo.length ? `Không khớp: ${lyDo.join(', ')}.` : 'Còn khả năng.'),
        dong.length ? tao('span', { class: 'bt-bai' }, `Bài ghi: ${dong.join('; ')}.`) : '');
      return li;
    }));
  }

  function ghiCa(giai: boolean, diem: number) {
    const td = tienDo();
    td.tong++;
    if (giai) {
      td.dung++;
      td.diem += diem;
    }
    if (giai && !s.doanSai.length) {
      td.chuoi++;
      td.chuoiCao = Math.max(td.chuoiCao, td.chuoi);
    } else td.chuoi = 0;
    ghiTienDo('kiemDinh', td);
    veBangDiem(bangDiem, td);
  }

  function ketLuan(d: DaGame) {
    const dapAn = s.ca.dapAn;
    phanHoi.hidden = false;
    phanHoi.replaceChildren();
    if (d.slug === dapAn.slug) {
      const thuong = s.doanSai.length ? 0 : 10 * Math.min(tienDo().chuoi, 5);
      const diem = Math.max(0, 100 - 30 * s.doanSai.length + (s.ca.kho ? 50 : 0) + thuong);
      ghiCa(true, diem);
      const chiTiet = ['100', s.doanSai.length ? `trừ ${30 * s.doanSai.length} cho lần đoán sai` : '',
        s.ca.kho ? 'cộng 50 cho ca khó' : '', thuong ? `cộng ${thuong} thưởng chuỗi đúng` : ''].filter(Boolean).join(', ');
      ketThuc(`Đúng: mẫu này là ${dapAn.ten}.`, `+${diem} điểm (${chiTiet}).`, false);
      return;
    }
    s.doanSai.push(d.slug);
    const het = s.doanSai.length >= SAI_TOI_DA;
    const tieuDe = tao('h3', { tabindex: '-1' }, `Chưa đúng: mẫu này không phải ${d.ten}.`);
    phanHoi.append(tieuDe);
    veNghiVan();
    if (het) {
      ghiCa(false, 0);
      ketThuc(`Đáp án: ${dapAn.ten}.`, 'Đã đoán sai hai lần nên ca này không tính điểm, chuỗi đúng về 0.', true);
      return;
    }
    // Gợi ý dụng cụ chưa dùng tách được mẫu với đá vừa đoán (không trích deNham vì đoạn trích nêu tên đáp án).
    const tach = phepDoDuocDung(s.ca.hinhThuc, dc).filter((m) => !s.ghi.has(m) && khopQuanSat(d, m, s.ca.quanSat, dc) === false);
    const dungCu = [...new Set(tach.map(tenDungCuCua))];
    phanHoi.append(
      tao('p', {}, dungCu.length ? `Gợi ý: ${dungCu.join(', ')} tách được mẫu này với ${d.ten}.` : `Sổ ghi đã đủ để loại ${d.ten}. Đọc lại sổ.`),
      tao('p', {}, `Bạn còn ${SAI_TOI_DA - s.doanSai.length} lần đoán. `, tao('a', { href: `/da/${d.slug}/` }, `Đọc bài ${d.ten}`)),
    );
    tieuDe.focus();
    bao(`Chưa đúng, không phải ${d.ten}.`);
  }

  function ketThuc(tieuDe: string, dong: string, noi: boolean) {
    s.xong = true;
    const ca = s.ca;
    const dapAn = ca.dapAn;
    const h = tao('h3', { tabindex: '-1' }, tieuDe);
    const khach = ca.khachNoi.slug === dapAn.slug ? 'Khách nói đúng tên đá.' : `Khách nói nhầm: đây không phải ${ca.khachNoi.ten}.`;
    const khoi = tao('div', { class: 'pkd-ket' }, h, tao('p', {}, dong), tao('p', {}, khach),
      tao('p', {}, `Bạn đã ghi ${s.thuTu.length} phép đo; ca này giải được với ít nhất ${ca.doKho}.`));
    if (s.doanSai.length) {
      const trich = s.doanSai.flatMap((slug) => doanPhanBiet(dapAn, ca.nghiVan.find((x) => x.slug === slug)!));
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
    const tiep = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, 'Ca tiếp theo');
    tiep.addEventListener('click', () => {
      caMoi();
      phieu.querySelector<HTMLElement>('[data-tieu-de-ca]')?.focus();
    });
    khoi.append(tao('p', { class: 'pkd-hang' }, tao('a', { href: `/da/${dapAn.slug}/`, class: 'pkd-lien' }, `Đọc bài ${dapAn.ten}`), tiep));
    if (noi) phanHoi.append(khoi);
    else phanHoi.replaceChildren(khoi);
    veNghiVan();
    h.focus();
    bao(`${tieuDe} ${dong} ${khach}`);
  }

  ganPhimSo(goc, khu, nghiVanEl, 6);
  caMoi();
}

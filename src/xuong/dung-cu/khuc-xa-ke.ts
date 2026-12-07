// Xưởng: khúc xạ kế, đá giác và đo điểm (ke-hoach.md X1, dung-cu.md 3.3, ux-xuong.md 5.3).
// Vùng A: cảnh 3D (src/3d/xuong/kxk.ts, nạp lười) + thị kính 2D luôn chạy. Vạch bóng do vachKhucXa và matCatKhucXa
// (cong-thuc.ts) tính, cùng hàm với bàn thẩm định: đèn natri / trắng, xoay đá, kính phân cực ở thị kính, dầu tiếp xúc
// 1,79 / 1,81 theo bài. Số chiết suất, lưỡng chiết, quang tính lấy từ dữ liệu game; bài không ghi thì không vẽ vạch.
// "So với…": thị kính chia đôi, nửa trái đá đang đặt, nửa phải đá so.
// Theo docs/3d/hinh-trong-dung-cu/khuc-xa-ke.md: mở ra thấy toàn thang 1,35 → giới hạn (vạch bóng hiện ngay, không cần
// tìm); nút "Phóng quanh vạch" nội suy 200 ms sang cửa sổ hẹp để đọc số lẻ. Số thang chữ sáng viền tối, đọc được trên
// cả vùng sáng lẫn vùng tối. Kết quả âm (kim cương, zircon): matCatKhucXa cho cả thang tối, chỉ vệt mờ của dầu.
import type { DaGame } from '../../game/kiem-dinh.ts';
import type { DungCuXuong, PhienDungCu } from '../hop-dong.ts';
import { khaiDoKxk, TRANG_THAI_DAU_KXK, type TrangThaiKxk } from '../doc-quang.ts';
import { baoThay, chuGiai, datBaiGhi } from '../khung.ts';
import { doiMau, laGiaDinh } from '../gia-dinh.ts';
import { chonMot, congTac, giam, h, napCss, phong, soViet, taoCanvas, thanhTruot } from '../quang-2d.ts';
import { napCss as napCssXd } from '../can-do-2d.ts';
import { coWebGL, datMo, taoBoCuc } from '../x1.ts';
import { matCatKhucXa, taoKetQuaKhucXa, vachKhucXa, type DauVaoKhucXa, type KetQuaKhucXa } from '../../3d/hieu-ung/cong-thuc.ts';
import { buocThang, cuaSoToanThang, quangTinh3D, THANG_THAP } from '../../3d/xuong/thuan.ts';
import type { Kxk3D } from '../../3d/xuong/kxk.ts';

const NS = 'http://www.w3.org/2000/svg';
const rad = (d: number) => (d * Math.PI) / 180;
/** Kiểu cắt mặt cong: đo điểm (cùng tập với bàn thẩm định). */
const KIEU_DO_DIEM = new Set(['cabochon', 'mat-meo', 'opal', 'anh-trang', 'sao', 'cabochon-van', 'ngoc-trai']);
const MAU_DEN = { natri: [255, 196, 92], trang: [246, 241, 230] } as const;
const TOI = [22, 26, 30] as const;

type Den = 'natri' | 'trang';
type CachDo = 'giac' | 'diem';

/** Đầu vào vạch bóng từ bài: mép thấp của hàng bài, lưỡng chiết bài ghi (không vượt khoảng chiết suất của hàng đó). */
function vaoKx(d: DaGame, hang: number, gioiHan: number, diem: boolean): DauVaoKhucXa {
  const doan = d.thongSo.chietSuat?.doan[hang] ?? d.thongSo.chietSuat?.doan[0] ?? null;
  const b0 = d.kiemDinh?.luongChiet?.max ?? null;
  let b = b0 != null && b0 > 0 ? b0 : null;
  if (b != null && doan && doan.max > doan.min) b = Math.min(b, doan.max - doan.min);
  const nThap = doan ? doan.min : null;
  return {
    nThap: nThap != null && nThap < gioiHan ? nThap : null,
    vuotThang: nThap != null && nThap >= gioiHan,
    luongChiet: b,
    quangTinh: quangTinh3D(d),
    tanSac: d.tanSac ?? null,
    gioiHan,
    diem,
  };
}

const coSo = (d: DaGame) => !!d.thongSo.chietSuat?.doan.length;

/**
 * Vị trí ranh giới ở độ chính xác của thang (vạch chia 0,01): "giữa 1,54 và 1,55", "ngay vạch 1,76".
 * Chữ "Bạn đang thấy" tả hình, không đọc thang hộ (v3 PD-3); số 3 chữ số chỉ có khi người dùng kéo sợi chỉ tới ranh giới.
 */
export function khoangThang(n: number): string {
  const k = Math.round(n * 1000);
  if (k % 10 === 0) return `ngay vạch ${soViet(k / 1000, 2)}`;
  const lo = Math.floor(k / 10) / 100;
  return `giữa ${soViet(lo, 2)} và ${soViet(lo + 0.01, 2)}`;
}

/** anSo = người dùng chưa kéo sợi chỉ: tả hình mà không nói vị trí trên thang (để tự đọc). */
export function moTaVach(kq: KetQuaKhucXa, diem: boolean, L: number, anSo = false): string {
  if (kq.khongDuLieu) return 'bài chưa ghi chiết suất';
  if (kq.am) return `không có ranh giới của đá, chỉ còn vệt mờ của dầu gần ${soViet(L, 2)}`;
  const dam = kq.so === 2 ? (kq.dam[0] - kq.dam[1] > 0.4 ? ', ranh giới dưới mờ' : kq.dam[1] - kq.dam[0] > 0.4 ? ', ranh giới trên mờ' : '') : '';
  if (anSo) return kq.so === 1 ? (diem ? 'một vệt nhoè trên thang' : 'một ranh giới sáng tối trên thang') : `hai ranh giới sáng tối trên thang${dam}`;
  if (kq.so === 1) return diem ? `một vệt nhoè ở khoảng ${soViet(kq.n[0], 2)}` : `ranh giới sáng tối ${khoangThang(kq.n[0])}`;
  const a = khoangThang(kq.n[0]), b = khoangThang(kq.n[1]);
  return a === b ? `hai ranh giới sát nhau, cùng ${a}${dam}` : `hai ranh giới, một ${a}, một ${b}${dam}`;
}

/** Độ lệch sợi chỉ với ranh giới vẫn tính là trùng (đá giác: ranh giới sắc; đo điểm: vệt nhoè). */
export const SAI_CHI = { giac: 0.002, diem: 0.01 } as const;

/** Ranh giới (trong kq) mà sợi chỉ đang trùng; null = không trùng ranh giới nào. */
export function ranhGioiTrung(kq: KetQuaKhucXa, chi: number, diem: boolean): number | null {
  if (kq.khongDuLieu || kq.am || !kq.so || !Number.isFinite(chi)) return null;
  const sai = diem ? SAI_CHI.diem : SAI_CHI.giac;
  for (let i = 0; i < kq.so; i++) if (Math.abs(kq.n[i]! - chi) <= sai) return kq.n[i]!;
  return null;
}

/** Sợi chỉ lúc mở: gần đầu thang, xa mọi ranh giới của đá trong dữ liệu. */
export const CHI_DAU = 1.4;

const dungCu: DungCuXuong = {
  khaiDo: khaiDoKxk,
  async gan(vung, nc): Promise<PhienDungCu> {
    napCss();
    napCssXd();
    let da = nc.da;
    let so = nc.so ?? null;
    const dc = nc.duLieu.dungCu.khucXaKe;
    const mucDau = dc.chatLongTiepXuc?.length ? dc.chatLongTiepXuc : [dc.gioiHan];
    let L = mucDau[mucDau.length - 1]!;
    // Mở ở trạng thái đo được (v3 PD-1): đã nhỏ dầu, sợi chỉ nằm xa ranh giới. Bỏ dầu nằm trong "Thử làm sai".
    let dau = TRANG_THAI_DAU_KXK.dau;
    let chi = CHI_DAU;
    let daKeoChi = false;
    /** Số người dùng đã đọc bằng sợi chỉ (phần nghìn), cho Lịch sử; xoá khi đổi đá, hàng, dầu. */
    const daDoc = new Set<number>();
    /** Lần gần nhất sợi chỉ trùng ranh giới (2.9). */
    let soCuoi: number | null = null;
    let den: Den = 'trang';
    let goc = 0;
    let pc: number | null = null;
    let cach: CachDo = KIEU_DO_DIEM.has(da.kieu) ? 'diem' : 'giac';
    let hang = 0;
    let daThaoTac = false;
    const kqDa = taoKetQuaKhucXa(), kqSo = taoKetQuaKhucXa();

    const tinh = () => {
      const diem = cach === 'diem';
      vachKhucXa(vaoKx(da, hang, L, diem), rad(goc), pc == null ? null : rad(pc), den, kqDa);
      if (so) vachKhucXa(vaoKx(so, 0, L, diem), rad(goc), pc == null ? null : rad(pc), den, kqSo);
    };

    // ---------- A ----------
    const bc = taoBoCuc(vung.nhin);
    const nhanTK = h('p', { class: 'x1-nhan', text: 'Thị kính' });
    bc.mat.append(nhanTK);

    /** Cửa sổ phóng: gom mép của mọi đá đang xem (cố định khi xoay, để thấy vạch nào chạy). */
    function cuaSoPhong(): [number, number] {
      const ds: number[] = [];
      for (const d of so ? [da, so] : [da]) {
        const v = vaoKx(d, d === da ? hang : 0, L, false);
        if (v.vuotThang) ds.push(L - 0.02, L + 0.01);
        else if (v.nThap != null) { ds.push(v.nThap); ds.push(v.nThap + (v.luongChiet ?? 0)); if (v.nThap + (v.luongChiet ?? 0) >= L) ds.push(L + 0.01); }
      }
      if (!ds.length) return [1.5, 1.6];
      const lo = Math.min(...ds), hi = Math.max(...ds);
      const nua = Math.max(0.035, (hi - lo) / 2 + 0.022);
      const giua = (lo + hi) / 2;
      return [giua - nua, giua + nua];
    }
    /** Phóng quanh vạch hay toàn thang (mặc định: toàn thang, như nhìn vào khúc xạ kế thật). */
    let phong_ = false;
    const dichCuaSo = (): [number, number] => (phong_ ? cuaSoPhong() : cuaSoToanThang(L));
    /** Cửa sổ đang vẽ; đổi tầng thì nội suy 200 ms (giảm chuyển động: nhảy ngay). */
    let cs: [number, number] = dichCuaSo();
    let dichCu: [number, number] = cs;
    let raf = 0;
    function chuyenCuaSo() {
      const d = dichCuaSo();
      dichCu = d;
      cancelAnimationFrame(raf);
      if (giam()) { cs = d; cv.ve(); return; }
      const tu: [number, number] = [cs[0], cs[1]], t0 = performance.now();
      const buoc = (t: number) => {
        const p = Math.min(1, (t - t0) / 200), e = p * p * (3 - 2 * p);
        cs = [tu[0] + (d[0] - tu[0]) * e, tu[1] + (d[1] - tu[1]) * e];
        cv.ve();
        if (p < 1) raf = requestAnimationFrame(buoc);
      };
      raf = requestAnimationFrame(buoc);
    }

    const cv = taoCanvas(bc.mat, (g, w, hh) => {
      const duoi = so ? 20 : 4;
      const R = Math.max(20, Math.min(w * 0.88, hh - duoi - 8) / 2);
      const cx = w / 2, cy = (hh - duoi) / 2;
      const [a, b] = cs;
      const nDong = (y: number) => a + ((y - (cy - R)) / (2 * R)) * (b - a);
      const ds: [DaGame, KetQuaKhucXa][] = so ? [[da, kqDa], [so, kqSo]] : [[da, kqDa]];
      const mau = MAU_DEN[den];
      g.save();
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = '#111518';
      g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      const buoc = 1;
      ds.forEach(([d, kq], i) => {
        const x0 = so ? cx - R + i * R : cx - R, rong = so ? R : 2 * R;
        for (let y = cy - R; y < cy + R; y += buoc) {
          const n = nDong(y + 0.5);
          let c0: number, c1: number, c2: number;
          if (!dau || !coSo(d)) {
            // Chưa có dầu: không có ranh giới của đá (cả thang một màu); bài không ghi: vẽ mờ.
            const k = coSo(d) ? 0.85 : 0.25;
            c0 = c1 = c2 = k;
          } else if (den === 'trang' && kq.lechMau.some((x) => x !== 0)) {
            c0 = matCatKhucXa(n, kq, 0); c1 = matCatKhucXa(n, kq, 1); c2 = matCatKhucXa(n, kq, 2);
          } else c0 = c1 = c2 = matCatKhucXa(n, kq);
          const r = TOI[0] + (mau[0] - TOI[0]) * c0, gg = TOI[1] + (mau[1] - TOI[1]) * c1, bb = TOI[2] + (mau[2] - TOI[2]) * c2;
          g.fillStyle = `rgb(${r | 0},${gg | 0},${bb | 0})`;
          g.fillRect(x0, y, rong, buoc + 0.75);
        }
      });
      // Thang: bước vạch và bước số theo độ rộng cửa sổ (buocThang). Chữ sáng viền tối: đọc được trên cả hai vùng.
      const { so: buocSo, vach: buocVach } = buocThang(a, b, 2 * R);
      g.font = phong(Math.max(10, Math.min(13, R / 9)), 500);
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      const xT = cx + R * 0.42;
      const k0 = Math.ceil(a / buocVach - 1e-6), k1 = Math.floor(b / buocVach + 1e-6);
      for (let k = k0; k <= k1; k++) {
        const n = k * buocVach;
        const y = cy - R + ((n - a) / (b - a)) * 2 * R;
        const lon = Math.abs(n / buocSo - Math.round(n / buocSo)) < 1e-6;
        const dai = lon ? 12 : 6;
        g.beginPath();
        g.moveTo(xT, y); g.lineTo(xT + dai, y);
        g.strokeStyle = 'rgba(0,0,0,.85)';
        g.lineWidth = 3;
        g.stroke();
        g.strokeStyle = '#f3ece2';
        g.lineWidth = 1;
        g.stroke();
        if (lon) {
          const chu = soViet(n, 2);
          g.strokeStyle = 'rgba(0,0,0,.9)';
          g.lineWidth = 3;
          g.strokeText(chu, xT - 4, y);
          g.fillStyle = '#f3ece2';
          g.fillText(chu, xT - 4, y);
        }
      }
      // Sợi chỉ: người dùng kéo tới ranh giới để đọc số.
      if (chi >= a && chi <= b) {
        const yc = cy - R + ((chi - a) / (b - a)) * 2 * R;
        // Sợi chỉ sát một số trên thang: ngắt chỉ chỗ con số để số không bị gạch ngang.
        const kSo = Math.round(chi / buocSo);
        const ySo = cy - R + ((kSo * buocSo - a) / (b - a)) * 2 * R;
        const wSo = g.measureText(soViet(kSo * buocSo, 2)).width;
        g.beginPath();
        if (Math.abs(ySo - yc) < 9) {
          g.moveTo(cx - R, yc); g.lineTo(xT - wSo - 8, yc);
          g.moveTo(xT - 1, yc); g.lineTo(cx + R, yc);
        } else { g.moveTo(cx - R, yc); g.lineTo(cx + R, yc); }
        g.strokeStyle = 'rgba(0,0,0,.8)';
        g.lineWidth = 3;
        g.stroke();
        g.strokeStyle = '#e8483a';
        g.lineWidth = 1.2;
        g.stroke();
      }
      if (so) {
        g.strokeStyle = 'rgba(0,0,0,.6)';
        g.lineWidth = 2;
        g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
      }
      g.restore();
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(255,255,255,.6)';
      g.lineWidth = 2;
      g.stroke();
      if (so) {
        g.font = phong(12, 500);
        g.fillStyle = '#e6edf0';
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        g.fillText(da.ten, cx - R / 2, hh - 4);
        g.fillText(so.ten, cx + R / 2, hh - 4);
      }
    });

    // Kéo dọc trong thị kính = kéo sợi chỉ.
    cv.cv.style.touchAction = 'none';
    cv.cv.style.cursor = 'ns-resize';
    let keo = false;
    const chiTuY = (e: PointerEvent) => {
      const r = cv.cv.getBoundingClientRect();
      const { w, h: hh } = cv.kichThuoc();
      const duoi = so ? 20 : 4;
      const R = Math.max(20, Math.min(w * 0.88, hh - duoi - 8) / 2);
      const cy = (hh - duoi) / 2;
      const t = (e.clientY - r.top - (cy - R)) / (2 * R);
      return cs[0] + Math.min(1, Math.max(0, t)) * (cs[1] - cs[0]);
    };
    cv.cv.addEventListener('pointerdown', (e) => {
      if (!dau || !coSo(da)) return;
      keo = true;
      cv.cv.setPointerCapture(e.pointerId);
      datChi(chiTuY(e));
    });
    cv.cv.addEventListener('pointermove', (e) => { if (keo) datChi(chiTuY(e)); });
    const thaKeo = () => { if (!keo) return; keo = false; xong(); };
    cv.cv.addEventListener('pointerup', thaKeo);
    cv.cv.addEventListener('pointercancel', thaKeo);

    // ---------- B ----------
    const truotChi = thanhTruot({
      nhan: 'Sợi chỉ', min: THANG_THAP, max: L + 0.02, buoc: 0.001, gt: chi,
      hien: (v) => soViet(v, 3), doc: (v) => `sợi chỉ ở ${soViet(v, 3)}`,
      doi: (v) => datChi(v, false), xong: () => xong(),
    });
    function datChi(v: number, dongBoThanh = true) {
      if (!Number.isFinite(v)) return;
      chi = Math.min(L + 0.02, Math.max(THANG_THAP, Math.round(v * 1000) / 1000));
      daKeoChi = true;
      if (dongBoThanh) truotChi.dat(chi);
      thaoTac(false);
    }
    const nutDau = congTac('Bỏ dầu tiếp xúc', false, (v) => {
      dau = !v;
      kx3?.datDau(dau, dau);
      daDoc.clear();
      thaoTac();
    });
    const chonDau = mucDau.length > 1
      ? chonMot('Dầu tiếp xúc', mucDau.map((m) => ({ gt: String(m), chu: soViet(m, 2) })), String(L), (v) => {
        L = Number(v);
        truotChi.inp.max = String(L + 0.02);
        if (chi > L + 0.02) datChi(L + 0.02);
        daDoc.clear();
        thaoTac();
      })
      : null;
    const chonDen = chonMot<Den>('Đèn', [{ gt: 'trang', chu: 'Ánh trắng' }, { gt: 'natri', chu: 'Đèn natri' }], den, (v) => {
      den = v;
      kx3?.datDen(v);
      thaoTac();
    });
    const truotGoc = thanhTruot({
      nhan: 'Xoay đá', min: 0, max: 180, buoc: 5, gt: 0,
      hien: (v) => `${Math.round(v)}°`, doc: (v) => `${Math.round(v)} độ`,
      doi: (v) => { goc = v; kx3?.datGoc(v); thaoTac(false); },
      xong: () => xong(),
    });
    const nut45 = h('button', { type: 'button', class: 'xq-nut', text: 'Xoay thêm 45°' });
    nut45.addEventListener('click', () => {
      goc = (Math.round(goc / 45) * 45 + 45) % 180;
      truotGoc.dat(goc);
      kx3?.datGoc(goc, false);
      thaoTac();
    });
    const truotPC = thanhTruot({
      nhan: 'Kính phân cực ở thị kính', min: 0, max: 180, buoc: 5, gt: 0,
      hien: (v) => `${Math.round(v)}°`, doc: (v) => `${Math.round(v)} độ`,
      doi: (v) => { pc = v; kx3?.datKinhPhanCuc(v); thaoTac(false); },
      xong: () => xong(),
    });
    truotPC.inp.disabled = true;
    const nutPC = congTac('Lắp kính phân cực', false, (v) => {
      pc = v ? Number(truotPC.inp.value) : null;
      truotPC.inp.disabled = !v;
      kx3?.datKinhPhanCuc(pc);
      thaoTac();
    });
    const nutPhong = congTac('Phóng quanh vạch', false, (v) => { phong_ = v; chuyenCuaSo(); });
    const chonCach = chonMot<CachDo>('Cách đo', [{ gt: 'giac', chu: 'Đá giác' }, { gt: 'diem', chu: 'Đo điểm' }], cach, (v) => {
      cach = v;
      thaoTac();
    });
    const oHang = h('div');
    let chonHang: ReturnType<typeof chonMot> | null = null;
    function dungHang() {
      oHang.replaceChildren();
      const ds = da.thongSo.chietSuat?.doan ?? [];
      chonHang = null;
      // Số bài chỉ nằm trong "Bài viết ghi gì" (gập sẵn); nút chọn hàng không in số để khỏi đọc thang hộ.
      const chuHang = (x: { min: number; max: number }) => (x.min === x.max ? soViet(x.min, 3) : `${soViet(x.min, 3)}–${soViet(x.max, 3)}`);
      // Mẫu giả định: không có bài, không có "Xem trích từ bài".
      if (ds.length && !laGiaDinh(da)) datBaiGhi(numNgoai, `Chiết suất: ${ds.map((x, i) => `${ds.length > 1 ? `hàng ${i + 1}: ` : ''}${chuHang(x)}`).join('; ')}.`);
      else numNgoai.querySelector(':scope > .xg-bai-ghi')?.remove();
      if (ds.length < 2) return;
      chonHang = chonMot('Hàng bài', ds.map((_, i) => ({ gt: String(i), chu: `Hàng ${i + 1}` })), String(hang), (v) => { hang = Number(v); daDoc.clear(); thaoTac(); });
      oHang.append(chonHang.el);
    }
    const thieu = h('p', { class: 'x1-thieu', hidden: true });
    const goiYNum = h('p', { class: 'xq-chu', text: 'Bắt đầu ở đây: kéo sợi chỉ (hoặc kéo dọc trong thị kính) tới chỗ sáng chuyển sang tối.' });
    const sai = h('fieldset', { class: 'xd-nhom' }, h('legend', { text: 'Thử làm sai' }),
      h('div', { class: 'xq-num' }, h('div', { class: 'xq-hang' }, nutDau.el),
        h('p', { class: 'xq-chu', text: 'Không có lớp dầu giữa đá và lăng kính thì ánh sáng không đi vào đá.' })));
    const numNoi = h('div', { class: 'xq-num' },
      goiYNum, truotChi.el, h('div', { class: 'xq-hang' }, nutPhong.el), chonDau?.el, chonDen.el,
      truotGoc.el, h('div', { class: 'x1-xoay' }, nut45),
      h('div', { class: 'xq-hang' }, nutPC.el), truotPC.el, chonCach.el, oHang, sai,
      h('p', { class: 'xq-chu' }, 'Từ khó: ', chuGiai('chiết suất', 'chiet-suat'), ', ', chuGiai('lưỡng chiết', 'luong-chiet'), ', ',
        chuGiai('dầu tiếp xúc', 'chat-long-tiep-xuc'), ', ', chuGiai('đèn natri', 'den-natri'), ', ',
        chuGiai('đo điểm', 'do-diem'), ', ', chuGiai('kết quả âm', 'ket-qua-am'), '.'));
    const numNgoai = h('div', { class: 'xq-num' }, thieu, numNoi);
    vung.num.append(numNgoai);

    // ---------- C: mặt cắt bán trụ, góc tới hạn (minh hoạ) ----------
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 300 190');
    svg.setAttribute('role', 'img');
    const chuC = h('p', { class: 'xq-chu', text: 'Tia tới dốc hơn góc tới hạn thì phản xạ hết về thang: phần thang đó sáng. Tia thoải hơn đi vào đá: phần thang đó tối. Ranh giới sáng tối ứng với chiết suất của đá, nên đá chiết suất càng cao thì ranh giới càng xuống thấp trên thang.' });
    vung.viSao.append(h('div', { class: 'xq-visao' }, svg, h('p', { class: 'xq-minh-hoa', text: 'Góc vẽ là minh hoạ.' }), chuC));
    function veC(n: number | null) {
      const O = [150, 70];
      // Góc tới hạn minh hoạ: tăng theo chiết suất đá trong khoảng thang (không phải số đo).
      const tc = n == null ? 55 : 38 + Math.min(1, Math.max(0, (n - 1.3) / (L - 1.3))) * 44;
      const tia = (goc_: number, phan: boolean) => {
        const x0 = O[0]! - Math.sin(rad(goc_)) * 105, y0 = O[1]! + Math.cos(rad(goc_)) * 105;
        const vao = `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${O[0]}" y2="${O[1]}" stroke="#f3ecd9" stroke-width="1.6"/>`;
        if (phan) {
          const x1 = O[0]! + Math.sin(rad(goc_)) * 105, y1 = O[1]! + Math.cos(rad(goc_)) * 105;
          return `${vao}<line x1="${O[0]}" y1="${O[1]}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#f3ecd9" stroke-width="1.6" marker-end="url(#x1kx-mt)"/>`;
        }
        // Đi vào đá: khúc xạ lên trên, tia không tới thang (gạch chặn ở cuối).
        const x1 = O[0]! + Math.sin(rad(goc_ + 10)) * 46, y1 = O[1]! - Math.cos(rad(goc_ + 10)) * 46;
        return `${vao}<line x1="${O[0]}" y1="${O[1]}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#9fb0b8" stroke-width="1.4" stroke-dasharray="4 3"/>`;
      };
      svg.innerHTML = `
        <defs><marker id="x1kx-mt" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8z" fill="#f3ecd9"/></marker></defs>
        <path d="M40,70 A110,110 0 0 0 260,70 Z" fill="#3a4a56" stroke="#9fb0b8"/>
        <rect x="112" y="${dau ? 66 : 64}" width="76" height="${dau ? 4 : 0}" fill="#d9c27a" opacity=".8"/>
        <polygon points="118,64 182,64 172,40 128,40" fill="${da.mau}" stroke="#fff" stroke-opacity=".6"/>
        ${dau && n != null ? tia(tc - 14, false) + tia(tc + 12, true) : ''}
        <text x="20" y="182" fill="#c9d4d9" font-size="12">${dau ? 'đèn' : 'Chưa có dầu: ánh sáng không đi vào đá'}</text>
        <text x="236" y="182" fill="#c9d4d9" font-size="12">thang</text>
        <text x="196" y="52" fill="#c9d4d9" font-size="12">đá</text>`;
    }

    // ---------- 3D ----------
    let kx3: Kxk3D | null = null;
    let daHuy = false;
    if (coWebGL()) {
      import('../../3d/xuong/kxk.ts').then(({ dungKxk3D }) => {
        if (daHuy) return;
        kx3 = dungKxk3D(bc.san, {
          khiXoay(d) {
            const g180 = Math.round((d % 180) / 5) * 5 % 180;
            if (g180 === goc) return;
            goc = g180;
            truotGoc.dat(goc);
            thaoTac(false);
          },
        });
        kx3.datDen(den);
        kx3.datDau(dau, dau);
        kx3.datKinhPhanCuc(pc);
        kx3.datGoc(goc);
        kx3.khung.addEventListener('pointerup', xong);
        kx3.khung.addEventListener('keyup', xong);
        void kx3.datDa(da);
        capNhat();
      }).catch((e) => { console.info('[xuong] khúc xạ kế 3D không chạy', e); bc.khong3D(); });
    } else bc.khong3D();

    // ---------- Trạng thái ----------
    function thaoTac(xongNgay = true) {
      daThaoTac = true;
      capNhat();
      if (xongNgay) xong();
    }
    /** Trạng thái cho khaiDo (v3 PD-10). */
    function trangThai(): TrangThaiKxk {
      tinh();
      return {
        dau,
        daKeoChi,
        trungRanhGioi: coSo(da) && ranhGioiTrung(kqDa, chi, cach === 'diem') != null,
        amDaXem: daThaoTac && coSo(da) && kqDa.am,
      };
    }
    /**
     * Báo khung sau mỗi lần thả núm. Khung chỉ ghi khi daDoKxk đúng. Số 3 chữ số là chỗ người dùng đặt sợi chỉ
     * trên ranh giới, không phải số bài (v3 PD-3). Kết quả âm ghi "trên giới hạn", không cần sợi chỉ.
     */
    function xong() {
      if (!daThaoTac) return;
      const t = trangThai();
      if (t.trungRanhGioi) { daDoc.add(Math.round(chi * 1000)); soCuoi = chi; }
      const diem = cach === 'diem';
      baoSo();
      const ds = [...daDoc].sort((a, b) => a - b);
      const hai = ds.length > 2 ? [ds[0]!, ds[ds.length - 1]!] : ds;
      const s = !t.dau || !coSo(da) ? null
        : kqDa.am && !hai.length ? `Kết quả âm (trên ${soViet(L, 2)})`
          : hai.length === 1 ? `${diem ? 'Đo điểm' : 'Sợi chỉ ở ranh giới'}: ${soViet(hai[0]! / 1000, diem ? 2 : 3)}`
            : hai.length === 2 ? `Sợi chỉ ở ranh giới: ${soViet(hai[0]! / 1000, 3)} và ${soViet(hai[1]! / 1000, 3)}${ds.length > 2 ? ' (thấp nhất, cao nhất)' : ''}`
              : null;
      nc.baoTrangThai(t, s && `${s} (${den === 'natri' ? 'đèn natri' : 'ánh trắng'}, xoay ${goc}°)`);
    }

    /**
     * 2.9: số người dùng vừa đọc bằng sợi chỉ (lần trùng ranh giới gần nhất) cho link "Đá nào có số này".
     * Không còn số đã đọc (đổi đá, hàng, dầu, bỏ dầu) thì ẩn link. Đo điểm đọc tới 0,01.
     */
    function baoSo() {
      if (!daDoc.size || soCuoi == null || !dau || !coSo(da)) { soCuoi = null; nc.baoSoDoc?.(null); return; }
      const cs = cach === 'diem' ? Math.round(soCuoi * 100) / 100 : Math.round(soCuoi * 1000) / 1000;
      nc.baoSoDoc?.({ cs });
    }

    function capNhat() {
      tinh();
      const coDa = coSo(da);
      thieu.hidden = coDa;
      if (!coDa) thieu.textContent = `Bài chưa ghi chiết suất cho ${da.ten.toLocaleLowerCase('vi')}.`;
      datMo(numNoi, !coDa);
      kx3?.datChi(chi);
      veC(kqDa.khongDuLieu ? null : kqDa.am ? L : kqDa.n[0]);
      // Đổi dầu, đá, hàng bài: cửa sổ đích đổi theo. Xoay đá giữ cửa sổ (cuaSoPhong gom cả hai mép).
      const d = dichCuaSo();
      if (Math.abs(d[0] - dichCu[0]) > 1e-6 || Math.abs(d[1] - dichCu[1]) > 1e-6) chuyenCuaSo();
      else cv.ve();
      let cau: string;
      if (!coDa) cau = thieu.textContent ?? '';
      else if (!dau) cau = 'Chưa có dầu: ánh sáng không đi vào đá, thang không có ranh giới của đá.';
      else {
        const diem = cach === 'diem';
        // Chưa kéo sợi chỉ: chưa nói ranh giới ở đâu trên thang, người dùng tự kéo chỉ tới đó mà đọc.
        const an = !daKeoChi;
        cau = so
          ? `${da.ten}: ${moTaVach(kqDa, diem, L, an)}. ${so.ten}: ${moTaVach(kqSo, diem, L, an)}.`
          : `${moTaVach(kqDa, diem, L, an).replace(/^./u, (c) => c.toLocaleUpperCase('vi'))}.`;
        if (den === 'trang' && !diem && !kqDa.am) cau += ' Ánh trắng: ranh giới nhoè, viền màu.';
        if (an && !kqDa.am) cau += ' Kéo sợi chỉ đỏ tới ranh giới để đọc số.';
      }
      baoThay(vung.nhin, cau);
    }

    function doiDa(d: DaGame, s?: DaGame | null) {
      const doiKieu = d.kieu !== da.kieu;
      // Đổi biến của mẫu giả định cũng là mẫu mới: số đã đọc của mẫu cũ không còn đúng.
      const moi = doiMau(da, d);
      if (moi) daDoc.clear();
      const cungGiaDinh = laGiaDinh(d) && laGiaDinh(da);
      da = d; so = s ?? null;
      hang = 0;
      dungHang();
      if (doiKieu) { cach = KIEU_DO_DIEM.has(da.kieu) ? 'diem' : 'giac'; chonCach.dat(cach); }
      // Kéo biến của mẫu giả định: viên đá 3D giữ nguyên (chỉ thị kính đổi), khỏi dựng lại mỗi nấc kéo.
      if (kx3 && !cungGiaDinh) void kx3.datDa(da);
      capNhat();
      baoSo();
    }

    dungHang();
    capNhat();
    return {
      doiDa,
      huy() {
        daHuy = true;
        cancelAnimationFrame(raf);
        cv.huy();
        kx3?.huy();
        bc.huy();
      },
    };
  },
};
export default dungCu;

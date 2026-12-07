// Khung thị kính trên sân khấu (P9, V15; v15-chot.md P9 mục 3), lớp Z_SAN.THI_KINH.
// Chỉ nhận TrangThaiThiKinh (ban-ui/hop-dong.ts), không đọc `st` của bàn: Xưởng dùng lại được.
// Khúc xạ kế: thang theo cửa sổ `cuaSo` (toàn thang khi mới mở, phóng quanh sợi chỉ khi kéo, #8); bước vạch suy từ độ rộng
// cửa sổ. Độ sáng mỗi điểm của thang do matCatKhucXa (src/3d/hieu-ung/cong-thuc.ts) tính từ kết quả vachKhucXa: cùng hàm
// với thị kính GL của cảnh 3D. Ánh trắng: mỗi kênh R/G/B một mặt cắt (đã giảm bão hoà trong matCatKhucXa); `nhoe` nhân vào
// độ nhoè mép (#19). Đo điểm cabochon: đốm giọt dầu tại sợi chỉ (doSangDiem, NEN_DIEM). Số thang chữ sáng viền đen, đọc
// được trên cả vùng sáng lẫn vùng tối (L8).
// Kính lưỡng sắc: hai ô sát nhau theo O_LS, mép chung mềm, không vạch giữa (#12); bậc Thấp/2D thêm hoa văn giác chung cho
// hai ô, xoay theo yaw; vạch 0/45/90/135° trên vành quay theo yaw (#13).
// Kính phân cực: vạch góc trên vành, kim hướng đá, hai khía tấm trên. Không huy hiệu số lần tắt (#3), không phủ tối cả
// đĩa (#4). Quả cầu hội tụ (#20, bậc Thấp/2D): hình giao thoa lấy mẫu cuongDoGiaoThoa, không nhãn.
// Hình là SVG trang trí (aria-hidden); bản chữ cho trình đọc màn hình nằm trong bảng điều khiển của P7.
// Nút "Rời mắt khỏi thị kính" phát CustomEvent 'thi-kinh:roi' (bubbles) trên khung rồi tự đóng.
import { tao } from '../do-vui';
import {
  DOM_DIEM_CAO, DOM_DIEM_RONG, NEN_DIEM, cuongDoGiaoThoa, matCatKhucXa,
  type KetQuaKhucXa, type LoaiGiaoThoa,
} from '../../3d/hieu-ung/cong-thuc';
import { O_LS, Z_SAN, type HinhHoiTu, type TaoThiKinh, type TrangThaiThiKinh } from './hop-dong';

const NS = 'http://www.w3.org/2000/svg';
const so = (x: number, c: number) => x.toFixed(c).replace('.', ',');
// Màu trường sáng / tối của thị kính (trang trí, không phải số đo).
const SANG: RGB = [0xcf, 0xe0, 0x8a];
const SANG_NATRI: RGB = [0xe6, 0xd7, 0x7c];
const TOI: RGB = [0x14, 0x16, 0x0f];
type RGB = [number, number, number];
const hex2 = (x: number) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0');
const tron = (a: number, b: number, k: number) => a + (b - a) * k;
/** Chữ trên thị kính: sáng, viền đen vẽ trước (paint-order), đọc được trên nền sáng lẫn tối (L8). */
const CHU = 'fill="#f3ece2" stroke="#000" stroke-width="1.1" stroke-linejoin="round" paint-order="stroke"';
/** Khung tròn hẹp hơn mức này (px CSS): chữ thang 5,2 đơn vị thay cho 4,6 (L8). */
const KHUNG_NHO = 260;
/** Bước vạch có số của thang khúc xạ kế: chọn bước nhỏ nhất cho không quá SO_VACH_TOI_DA số trong cửa sổ (#8). */
const BUOC_THANG = [0.01, 0.02, 0.05, 0.1] as const;
const SO_VACH_TOI_DA = 10;

/** Bước vạch có số cho cửa sổ [a, b]; vạch phụ = nửa bước. */
export function buocThang(a: number, b: number): number {
  const rong = Math.abs(b - a);
  return BUOC_THANG.find((s) => rong / s <= SO_VACH_TOI_DA + 1e-6) ?? BUOC_THANG[BUOC_THANG.length - 1]!;
}

/**
 * Điểm lấy mẫu của mặt cắt trên đoạn [x0, x1]: đều 1/120 đoạn cộng dày quanh mỗi mép (bề rộng mép natri chỉ 0,0005,
 * lấy đều sẽ mất mép). Trả mảng tăng dần.
 */
export function diemMatCat(kq: KetQuaKhucXa, x0: number, x1: number): number[] {
  const ds: number[] = [];
  const buoc = (x1 - x0) / 120;
  for (let x = x0; x <= x1 + 1e-9; x += buoc) ds.push(x);
  const mep: [number, number][] = [];
  for (let i = 0; i < kq.so; i++) {
    for (const l of [0, ...kq.lechMau]) mep.push([kq.n[i]! + l, kq.doSac]);
  }
  mep.push([kq.chatLong - kq.rongChatLong / 2, kq.rongChatLong / 2]);
  for (const [m, d] of mep) {
    for (let j = -10; j <= 10; j++) {
      const x = m + (d * j) / 5;
      if (x > x0 && x < x1) ds.push(x);
    }
  }
  ds.sort((p, q) => p - q);
  return ds.filter((x, i) => i === 0 || x - ds[i - 1]! > 1e-7);
}

const mauDoSang = (s: RGB, r: number, g: number, b: number) =>
  `#${hex2(tron(TOI[0], s[0], r))}${hex2(tron(TOI[1], s[1], g))}${hex2(tron(TOI[2], s[2], b))}`;

/** Màu thang tại x: natri một kênh, ánh trắng ba kênh (matCatKhucXa theo kênh). */
export function mauMatCat(x: number, kq: KetQuaKhucXa, den: 'natri' | 'trang'): string {
  if (den === 'natri') {
    const I = matCatKhucXa(x, kq);
    return mauDoSang(SANG_NATRI, I, I, I);
  }
  return mauDoSang(SANG, matCatKhucXa(x, kq, 0), matCatKhucXa(x, kq, 1), matCatKhucXa(x, kq, 2));
}

const LOAI_HOI_TU: Record<HinhHoiTu, LoaiGiaoThoa> = { 'chu-thap': 'don-truc', hyperbol: 'luong-truc', 'mat-bo': 'mat-bo' };
const CO_ANH_HOI_TU = 96;
const anhHoiTu = new Map<string, string>();
/**
 * Ảnh hình giao thoa (#20) cho bậc Thấp/2D: lấy mẫu cuongDoGiaoThoa trên lưới CO_ANH_HOI_TU², trả data URL (rỗng nếu
 * không có canvas). `xoayDo` chỉ đổi hình lưỡng trục; làm tròn 2° để dùng lại ảnh khi đang xoay.
 */
function anhGiaoThoa(hinh: HinhHoiTu, xoayDo: number): string {
  const loai = LOAI_HOI_TU[hinh];
  const xoay = loai === 'luong-truc' ? Math.round((((xoayDo % 180) + 180) % 180) / 2) * 2 : 0;
  const khoa = `${loai}|${xoay}`;
  const co = anhHoiTu.get(khoa);
  if (co !== undefined) return co;
  let url = '';
  try {
    const c = document.createElement('canvas');
    c.width = c.height = CO_ANH_HOI_TU;
    const g = c.getContext('2d');
    if (g) {
      const anh = g.createImageData(CO_ANH_HOI_TU, CO_ANH_HOI_TU);
      const ts = { xoay: (xoay * Math.PI) / 180 };
      const N = CO_ANH_HOI_TU;
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const x = ((i + 0.5) / N) * 2 - 1, y = 1 - ((j + 0.5) / N) * 2;
          const k = (j * N + i) * 4;
          if (x * x + y * y > 1) { anh.data[k + 3] = 0; continue; }
          const I = cuongDoGiaoThoa(x, y, loai, ts);
          anh.data[k] = tron(5, 0xf3, I);
          anh.data[k + 1] = tron(5, 0xec, I);
          anh.data[k + 2] = tron(5, 0xe2, I);
          anh.data[k + 3] = 255;
        }
      }
      g.putImageData(anh, 0, 0);
      url = c.toDataURL();
    }
  } catch { url = ''; }
  if (anhHoiTu.size > 96) anhHoiTu.clear();
  anhHoiTu.set(khoa, url);
  return url;
}

let demThiKinh = 0;

export const taoThiKinh: TaoThiKinh = (ui, khung) => {
  // Mã riêng cho id trong SVG (một trang có thể có nhiều thị kính, như Xưởng).
  const id = `tk${++demThiKinh}`;
  const goc = tao('div', { class: 'tk', hidden: '' });
  goc.style.zIndex = String(Z_SAN.THI_KINH);
  const o = tao('div', { class: 'tk-o' });
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = `<defs><clipPath id="${id}-tron"><circle cx="50" cy="50" r="50"/></clipPath></defs>
    <g clip-path="url(#${id}-tron)"><g data-nen></g><g data-thang></g><g data-dong></g></g>
    <circle cx="50" cy="50" r="49.3" fill="none" stroke="#000" stroke-width="1.4"/>`;
  const nen = svg.querySelector('[data-nen]')!;
  const thang = svg.querySelector('[data-thang]')!;
  const dong = svg.querySelector('[data-dong]')!;
  const roi = tao('button', { type: 'button', class: 'tk-roi' }, 'Rời mắt khỏi thị kính');
  o.append(svg);
  goc.append(o, roi);
  khung.append(goc);

  let ma: TrangThaiThiKinh['ma'] | null = null;
  let cuaSoCu = '';
  let henDong = 0;
  let henChot = 0;
  /** Khung tròn hẹp (< KHUNG_NHO px): chữ to hơn. */
  let nho = false;
  /** Cỡ khung tròn (px CSS) lần đo gần nhất. */
  let khungPx = 0;

  // Khung tròn 72% cạnh ngắn của sân khấu. Bên chứa đổi được qua CSS (2.7, thị kính lớn ở màn hẹp): `--tk-ti` trên .tk
  // là tỉ lệ thay cho 0,72; padding-top của .tk chừa chỗ nút "Rời mắt", khung tròn đo trong phần còn lại.
  const coLai = () => {
    const cs = getComputedStyle(goc);
    const ti = parseFloat(cs.getPropertyValue('--tk-ti')) || 0.72;
    const dem = parseFloat(cs.paddingTop) || 0;
    const c = Math.round(ti * Math.min(khung.clientWidth, khung.clientHeight - dem));
    if (c > 0) {
      goc.style.setProperty('--tk-co', `${c}px`);
      if (Math.abs(c - khungPx) >= 8) cuaSoCu = '';
      khungPx = c;
      const n = c < KHUNG_NHO;
      if (n !== nho) { nho = n; cuaSoCu = ''; }
    }
  };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(coLai) : null;
  ro?.observe(khung);
  // Review UI/UX 47: số thang không nhỏ hơn 12 px trên màn hình (đơn vị khung 100 = khungPx px).
  const coChu = () => Math.max(nho ? 5.2 : 4.6, khungPx ? Math.min(6.4, 1200 / khungPx) : 0);

  roi.addEventListener('click', () => {
    khung.dispatchEvent(new CustomEvent('thi-kinh:roi', { bubbles: true }));
    api.dong();
  });

  // L14: hoạt cảnh mở xong (hoặc không chạy, như tab đang ẩn) thì chốt đủ sáng, không kẹt ở độ mờ giữa chừng.
  const chotMo = () => { if (!goc.hidden && goc.hasAttribute('data-mo')) goc.setAttribute('data-xong', ''); };
  o.addEventListener('transitionend', (e) => { if (e.target === o && e.propertyName === 'opacity') chotMo(); });

  // ---------- Khúc xạ kế ----------
  function veKhucXa(tt: Extract<TrangThaiThiKinh, { ma: 'khuc-xa-ke' }>) {
    if (tt.gl) {
      // Thị kính GL của cảnh 3D vẽ trường nhìn, thang, sợi chỉ, vạch kính phân cực (cùng matCatKhucXa): SVG chỉ giữ vành.
      if (cuaSoCu !== 'gl') { nen.innerHTML = ''; thang.innerHTML = ''; dong.innerHTML = ''; cuaSoCu = 'gl'; }
      return;
    }
    const [a, b] = tt.cuaSo;
    const y = (v: number) => 6 + ((v - a) / (b - a)) * 88;
    const khoa = `${a}|${b}|${nho ? 1 : 0}`;
    if (khoa !== cuaSoCu) {
      cuaSoCu = khoa;
      // Thang: vạch có số theo buocThang, vạch phụ nửa bước. Vạch và số sáng có viền tối: đọc được ở cả hai vùng.
      const buoc = buocThang(a, b), phu = buoc / 2;
      const co = coChu();
      let vach = '', chu = '';
      const dau = Math.ceil(a / phu - 1e-6);
      const cuoi = Math.floor(b / phu + 1e-6);
      for (let i = dau; i <= cuoi; i++) {
        const v = i * phu;
        const lon = i % 2 === 0;
        const yy = y(v).toFixed(2);
        const x2 = lon ? 46 : 43;
        vach += `<line x1="38" x2="${x2}" y1="${yy}" y2="${yy}" stroke="#000" stroke-opacity=".7" stroke-width="1.2"/>`
          + `<line x1="38" x2="${x2}" y1="${yy}" y2="${yy}" stroke="#f3ece2" stroke-width=".5"/>`;
        if (lon) chu += `<text x="36" y="${(y(v) + co * 0.35).toFixed(2)}" text-anchor="end" font-size="${co}" ${CHU}>${so(v, 2)}</text>`;
      }
      thang.innerHTML = vach + chu;
    }
    // Độ nhoè thêm (#19): chưa có giọt dầu / chưa đậy nắp thì mép rộng hơn. Bản sao để không sửa kq của bên dựng.
    const nhoe = tt.nhoe ?? 1;
    const kq = nhoe !== 1 && nhoe > 0 ? { ...tt.kq, doSac: tt.kq.doSac * nhoe } : tt.kq;
    if (tt.diem) veDiem(tt, kq, y);
    else {
      // Mặt cắt sáng/tối: một dải gradient dọc, mỗi điểm dừng là matCatKhucXa tại chiết suất đó (cùng hàm với 3D).
      const x0 = a - (6 / 88) * (b - a), x1 = b + (6 / 88) * (b - a);
      let stop = '';
      for (const x of diemMatCat(kq, x0, x1)) {
        stop += `<stop offset="${(y(x) / 100).toFixed(5)}" stop-color="${mauMatCat(x, kq, tt.den)}"/>`;
      }
      nen.innerHTML = `<linearGradient id="${id}-kx" x1="0" x2="0" y1="0" y2="100" gradientUnits="userSpaceOnUse">${stop}</linearGradient>`
        + `<rect width="100" height="100" fill="url(#${id}-kx)"/>`;
    }
    // Sợi chỉ.
    const yc = y(tt.chi).toFixed(2);
    dong.innerHTML = `<line x1="0" x2="100" y1="${yc}" y2="${yc}" stroke="#6e1b17" stroke-width=".7"/>`
      + `<path d="M49 ${(+yc - 2.4).toFixed(2)}h2l-1 2.4z" fill="#6e1b17"/>`
      // Kính phân cực ở thị kính: vạch chỉ hướng truyền trên vành (trang trí; độ đậm vạch đã tính trong kq.dam).
      + (tt.gocPC == null ? '' : vachPhanCuc(tt.gocPC));
  }

  /**
   * Đo điểm cabochon (#19): thang sáng đều mờ NEN_DIEM, một đốm giọt dầu DOM_DIEM_RONG × DOM_DIEM_CAO đơn vị khung tại sợi
   * chỉ. Trong đốm mỗi hàng sáng theo matCatKhucXa của chiết suất hàng đó (như doSangDiem), mép đốm mềm 15% bán kính cuối.
   */
  function veDiem(tt: Extract<TrangThaiThiKinh, { ma: 'khuc-xa-ke' }>, kq: KetQuaKhucXa, y: (v: number) => number) {
    const [a, b] = tt.cuaSo;
    const s = tt.den === 'natri' ? SANG_NATRI : SANG;
    const nenMau = mauDoSang(s, NEN_DIEM, NEN_DIEM, NEN_DIEM);
    const yc = y(tt.chi), h = DOM_DIEM_CAO / 2, w = DOM_DIEM_RONG / 2;
    let stop = '';
    for (let k = 0; k <= 16; k++) {
      const yy = yc - h + (k / 16) * 2 * h;
      const n = a + ((yy - 6) / 88) * (b - a);
      stop += `<stop offset="${(k / 16).toFixed(4)}" stop-color="${mauMatCat(n, kq, tt.den)}"/>`;
    }
    nen.innerHTML = `<defs><linearGradient id="${id}-dm" x1="0" x2="0" y1="${(yc - h).toFixed(2)}" y2="${(yc + h).toFixed(2)}" gradientUnits="userSpaceOnUse">${stop}</linearGradient>`
      + `<radialGradient id="${id}-dmm"><stop offset=".85" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>`
      + `<mask id="${id}-dmk"><ellipse cx="50" cy="${yc.toFixed(2)}" rx="${w}" ry="${h}" fill="url(#${id}-dmm)"/></mask></defs>`
      + `<rect width="100" height="100" fill="${nenMau}"/>`
      + `<ellipse cx="50" cy="${yc.toFixed(2)}" rx="${w}" ry="${h}" fill="url(#${id}-dm)" mask="url(#${id}-dmk)"/>`;
  }

  // ---------- Kính lưỡng sắc ----------
  function veLuongSac(tt: Extract<TrangThaiThiKinh, { ma: 'luong-sac' }>) {
    const { x0, xGiua, x1, y0, y1, mem } = O_LS;
    const yaw = tt.yaw ?? 0;
    // Vạch 0/45/90/135° trên vành quay theo góc xoay kính (#13); chỉ khi bên dựng truyền yaw.
    thang.innerHTML = tt.yaw == null ? '' : vachVanhLs(yaw);
    // Thị kính GL (cảnh 3D, bậc Cao/Vừa) vẽ hai ô bằng ảnh thật của đá: SVG chỉ giữ tên màu, vạch vành và vành.
    if (tt.gl) nen.innerHTML = '';
    else {
      // Hai ô sát nhau, mép chung mềm `mem` đơn vị (pha tuyến tính), không vạch giữa (#12).
      const w = x1 - x0;
      const p0 = ((xGiua - mem / 2 - x0) / w).toFixed(4), p1 = ((xGiua + mem / 2 - x0) / w).toFixed(4);
      nen.innerHTML = `<defs><linearGradient id="${id}-ls" x1="${x0}" x2="${x1}" y1="0" y2="0" gradientUnits="userSpaceOnUse">`
        + `<stop offset="${p0}" stop-color="${tt.mau[0]}"/><stop offset="${p1}" stop-color="${tt.mau[1]}"/></linearGradient>`
        // Hoa văn giác chung cho hai ô (bậc Thấp/2D): cùng một pattern nhân lên hai màu, xoay theo kính.
        + `<pattern id="${id}-giac" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(${yaw.toFixed(1)} 50 50)">`
        + '<path d="M0 0H16L8 8Z" fill="#c4c4c4"/><path d="M16 0V16L8 8Z" fill="#6e6e6e"/>'
        + '<path d="M16 16H0L8 8Z" fill="#9a9a9a"/><path d="M0 16V0L8 8Z" fill="#e2e2e2"/></pattern></defs>'
        + `<rect width="100" height="100" fill="#0d0d0f"/>`
        + `<rect x="${x0}" y="${y0}" width="${w}" height="${y1 - y0}" fill="url(#${id}-ls)"/>`
        + `<rect x="${x0}" y="${y0}" width="${w}" height="${y1 - y0}" fill="url(#${id}-giac)" opacity=".2" style="mix-blend-mode:multiply"/>`;
    }
    const co = coChu();
    const ty = (y1 + 6).toFixed(1);
    dong.innerHTML = tt.ten
      ? `<text x="${(x0 + xGiua) / 2}" y="${ty}" text-anchor="middle" font-size="${co}" ${CHU}>${esc(tt.ten[0])}</text>`
        + `<text x="${(xGiua + x1) / 2}" y="${ty}" text-anchor="middle" font-size="${co}" ${CHU}>${esc(tt.ten[1])}</text>`
      : '';
  }

  // ---------- Kính phân cực: vạch góc, kim hướng đá, khía tấm trên, quả cầu hội tụ ----------
  function vePhanCuc(tt: Extract<TrangThaiThiKinh, { ma: 'phan-cuc' }>) {
    if (!thang.firstChild || ma !== 'phan-cuc') {
      // Vạch mỗi 15°, đậm ở mọi bội 90°: giống nhau cho mọi đá.
      let vach = '';
      for (let d = 0; d < 360; d += 15) {
        const r = (d * Math.PI) / 180;
        const dai = d % 90 === 0 ? 6 : 3;
        vach += `<line x1="${(50 + 44 * Math.sin(r)).toFixed(2)}" y1="${(50 - 44 * Math.cos(r)).toFixed(2)}" x2="${(50 + (44 - dai) * Math.sin(r)).toFixed(2)}" y2="${(50 - (44 - dai) * Math.cos(r)).toFixed(2)}" stroke="#f3ece2" stroke-opacity="${d % 90 === 0 ? 0.9 : 0.4}" stroke-width=".8"/>`;
      }
      thang.innerHTML = vach;
    }
    // #4: không phủ tối cả đĩa (đá giữ tối phải khác "không có đá"); độ sáng của đá do cảnh (3D hay 2D) vẽ.
    const cau = tt.cauHoiTu;
    if (cau?.bat && cau.hinh && !tt.gl) {
      const url = anhGiaoThoa(cau.hinh, tt.goc);
      const tien = Math.max(0, Math.min(1, cau.tien ?? 1));
      const R = 34 * (0.85 + 0.15 * tien);
      nen.innerHTML = url
        ? `<g opacity="${tien.toFixed(2)}"><image href="${url}" x="${(50 - R).toFixed(2)}" y="${(50 - R).toFixed(2)}" width="${(2 * R).toFixed(2)}" height="${(2 * R).toFixed(2)}" preserveAspectRatio="none"/>`
          + `<circle cx="50" cy="50" r="${R.toFixed(2)}" fill="none" stroke="#000" stroke-width=".8"/></g>`
        : '';
    } else nen.innerHTML = '';
    const r = (tt.goc * Math.PI) / 180;
    const s = Math.sin(r), c = Math.cos(r);
    dong.innerHTML = `<line x1="${(50 + 30 * s).toFixed(2)}" y1="${(50 - 30 * c).toFixed(2)}" x2="${(50 + 40 * s).toFixed(2)}" y2="${(50 - 40 * c).toFixed(2)}" stroke="#ffd27a" stroke-width="1.6" stroke-linecap="round"/>`
      // Hướng truyền của tấm trên so với tấm dưới (dọc = 0°): hai khía trên vành, cùng kiểu vạch của khúc xạ kế.
      + vachPhanCuc(tt.gocTren, '#9fd3ff');
  }

  function ve(tt: TrangThaiThiKinh) {
    if (tt.ma !== ma) cuaSoCu = '';
    if (tt.ma === 'khuc-xa-ke') veKhucXa(tt);
    else if (tt.ma === 'luong-sac') veLuongSac(tt);
    else vePhanCuc(tt);
    ma = tt.ma;
    goc.dataset.ma = tt.ma;
  }

  const api = {
    mo(tt: TrangThaiThiKinh) {
      clearTimeout(henDong);
      clearTimeout(henChot);
      goc.removeAttribute('data-xong');
      // Hiện trước rồi mới đo: CSS của bên chứa có thể đổi cỡ theo lúc thị kính hiện (2.7).
      goc.hidden = false;
      coLai();
      ve(tt);
      goc.dataset.giam = ui.giam.matches ? '1' : '0';
      // Một khung để trình duyệt nhận trạng thái đóng rồi mới chuyển sang mở (hoạt cảnh 250 ms, giảm chuyển động 150 ms).
      const batMo = () => { if (!goc.hidden) goc.setAttribute('data-mo', ''); };
      requestAnimationFrame(batMo);
      // Tab ẩn: không có khung hình, không có transitionend. Sau 300 ms tự bật và chốt đủ sáng (L14).
      henChot = window.setTimeout(() => { batMo(); chotMo(); }, 300);
    },
    capNhat(tt: TrangThaiThiKinh) {
      if (goc.hidden) return;
      ve(tt);
    },
    dong() {
      if (goc.hidden) return;
      clearTimeout(henChot);
      goc.removeAttribute('data-xong');
      goc.removeAttribute('data-mo');
      clearTimeout(henDong);
      henDong = window.setTimeout(() => { goc.hidden = true; }, ui.giam.matches ? 150 : 250);
    },
    vungTron() {
      if (goc.hidden) return null;
      // offset* bỏ qua transform scale lúc mở: khung đúng cỡ cuối.
      const w = o.offsetWidth;
      if (!w) return null;
      return { x: goc.offsetLeft + o.offsetLeft + w / 2, y: goc.offsetTop + o.offsetTop + o.offsetHeight / 2, r: (w / 2) * 0.986 };
    },
    huy() {
      clearTimeout(henDong);
      clearTimeout(henChot);
      ro?.disconnect();
      goc.remove();
    },
  };
  return api;
};

/** Hai khía trên vành theo hướng truyền của kính phân cực (độ; 0 = dọc thang). */
function vachPhanCuc(goc: number, mau = '#ffd27a') {
  const r = (goc * Math.PI) / 180, sx = Math.sin(r), cy = Math.cos(r);
  const k = (d: number) => `<line x1="${(50 + 44 * d * sx).toFixed(2)}" y1="${(50 - 44 * d * cy).toFixed(2)}" x2="${(50 + 49 * d * sx).toFixed(2)}" y2="${(50 - 49 * d * cy).toFixed(2)}" stroke="${mau}" stroke-width="1.6" stroke-linecap="round"/>`;
  return k(1) + k(-1);
}

/** Vạch 0/45/90/135° (mỗi hướng hai đầu) trên vành kính lưỡng sắc, quay theo yaw (độ). 0/90 dài, 45/135 ngắn. */
function vachVanhLs(yaw: number) {
  let s = '';
  for (let d = 0; d < 180; d += 45) {
    const r = ((d + yaw) * Math.PI) / 180, sx = Math.sin(r), cy = Math.cos(r);
    const r0 = d % 90 === 0 ? 43 : 45.5;
    for (const k of [1, -1]) {
      s += `<line x1="${(50 + r0 * k * sx).toFixed(2)}" y1="${(50 - r0 * k * cy).toFixed(2)}" x2="${(50 + 49 * k * sx).toFixed(2)}" y2="${(50 - 49 * k * cy).toFixed(2)}" stroke="#f3ece2" stroke-opacity="${d % 90 === 0 ? 0.9 : 0.5}" stroke-width=".8"/>`;
    }
  }
  return s;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

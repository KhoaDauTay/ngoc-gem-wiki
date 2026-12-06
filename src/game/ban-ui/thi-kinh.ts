// Khung thị kính trên sân khấu (P9, V15; v15-chot.md P9 mục 3), lớp Z_SAN.THI_KINH.
// Khúc xạ kế: cửa sổ thang 0,10 trượt theo sợi chỉ. Độ sáng mỗi điểm của thang do matCatKhucXa (src/3d/hieu-ung/
// cong-thuc.ts) tính từ kết quả vachKhucXa: cùng hàm với thị kính GL của cảnh 3D (đợt hiệu ứng 3D, 3.4). Vạch chất
// lỏng tiếp xúc lấy từ dữ liệu (dc.khucXaKe), không gõ số ở đây. Ánh trắng: mỗi kênh R/G/B một mặt cắt, viền màu theo
// tán sắc của bài; bài không có số tán sắc thì mép chỉ nhoè.
// Kính lưỡng sắc: hai ô sát nhau. Kính phân cực: đồng hồ số lần tắt "n/2" và hai khía hướng tấm trên.
// Hình là SVG trang trí (aria-hidden); bản chữ cho trình đọc màn hình nằm trong bảng điều khiển của P7.
// Nút "Rời mắt khỏi thị kính" phát CustomEvent 'thi-kinh:roi' (bubbles) trên khung rồi tự đóng.
import { tao } from '../do-vui';
import { matCatKhucXa, type KetQuaKhucXa } from '../../3d/hieu-ung/cong-thuc';
import { Z_SAN, type TaoThiKinh, type TrangThaiThiKinh } from './hop-dong';

const NS = 'http://www.w3.org/2000/svg';
const so = (x: number, c: number) => x.toFixed(c).replace('.', ',');
// Màu trường sáng / tối của thị kính (trang trí, không phải số đo).
const SANG: RGB = [0xcf, 0xe0, 0x8a];
const SANG_NATRI: RGB = [0xe6, 0xd7, 0x7c];
const TOI: RGB = [0x14, 0x16, 0x0f];
type RGB = [number, number, number];
const hex2 = (x: number) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0');
const tron = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * Điểm lấy mẫu của mặt cắt trên đoạn [x0, x1]: đều 0,001 cộng dày quanh mỗi mép (bề rộng mép natri chỉ 0,0005,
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

/** Màu thang tại x: natri một kênh, ánh trắng ba kênh (matCatKhucXa theo kênh). */
export function mauMatCat(x: number, kq: KetQuaKhucXa, den: 'natri' | 'trang'): string {
  const s = den === 'natri' ? SANG_NATRI : SANG;
  if (den === 'natri') {
    const I = matCatKhucXa(x, kq);
    return `#${hex2(tron(TOI[0], s[0], I))}${hex2(tron(TOI[1], s[1], I))}${hex2(tron(TOI[2], s[2], I))}`;
  }
  return `#${hex2(tron(TOI[0], s[0], matCatKhucXa(x, kq, 0)))}${hex2(tron(TOI[1], s[1], matCatKhucXa(x, kq, 1)))}${hex2(tron(TOI[2], s[2], matCatKhucXa(x, kq, 2)))}`;
}

export const taoThiKinh: TaoThiKinh = (ui, khung) => {
  const goc = tao('div', { class: 'tk', hidden: '' });
  goc.style.zIndex = String(Z_SAN.THI_KINH);
  const o = tao('div', { class: 'tk-o' });
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = `<defs><clipPath id="tk-tron"><circle cx="50" cy="50" r="50"/></clipPath></defs>
    <g clip-path="url(#tk-tron)"><g data-nen></g><g data-thang></g><g data-dong></g></g>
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

  // Khung tròn 72% cạnh ngắn của sân khấu.
  const coLai = () => {
    const c = Math.round(0.72 * Math.min(khung.clientWidth, khung.clientHeight));
    if (c > 0) goc.style.setProperty('--tk-co', `${c}px`);
  };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(coLai) : null;
  ro?.observe(khung);

  roi.addEventListener('click', () => {
    khung.dispatchEvent(new CustomEvent('thi-kinh:roi', { bubbles: true }));
    api.dong();
  });

  // ---------- Khúc xạ kế ----------
  function veKhucXa(tt: Extract<TrangThaiThiKinh, { ma: 'khuc-xa-ke' }>) {
    if (tt.gl) {
      // Thị kính GL của cảnh 3D vẽ trường nhìn, thang, sợi chỉ, vạch kính phân cực (cùng matCatKhucXa): SVG chỉ giữ vành.
      if (cuaSoCu !== 'gl') { nen.innerHTML = ''; thang.innerHTML = ''; dong.innerHTML = ''; cuaSoCu = 'gl'; }
      return;
    }
    const [a, b] = tt.cuaSo;
    const y = (v: number) => 6 + ((v - a) / (b - a)) * 88;
    const khoa = `${a}|${b}`;
    if (khoa !== cuaSoCu) {
      cuaSoCu = khoa;
      // Thang: vạch mỗi 0,01 có số, vạch phụ mỗi 0,005.
      let s = '';
      const dau = Math.ceil(a / 0.005 - 1e-6);
      const cuoi = Math.floor(b / 0.005 + 1e-6);
      for (let i = dau; i <= cuoi; i++) {
        const v = i * 0.005;
        const lon = i % 2 === 0;
        const yy = y(v).toFixed(2);
        s += `<line x1="38" x2="${lon ? 46 : 43}" y1="${yy}" y2="${yy}" stroke="#000" stroke-opacity=".75" stroke-width=".5"/>`;
        if (lon) s += `<text x="36" y="${(y(v) + 1.6).toFixed(2)}" text-anchor="end" font-size="4.6" fill="#000" fill-opacity=".8">${so(v, 2)}</text>`;
      }
      thang.innerHTML = s;
    }
    // Mặt cắt sáng/tối: một dải gradient dọc, mỗi điểm dừng là matCatKhucXa tại chiết suất đó (cùng hàm với 3D).
    const x0 = a - (6 / 88) * (b - a), x1 = b + (6 / 88) * (b - a);
    let stop = '';
    for (const x of diemMatCat(tt.kq, x0, x1)) {
      stop += `<stop offset="${(y(x) / 100).toFixed(5)}" stop-color="${mauMatCat(x, tt.kq, tt.den)}"/>`;
    }
    nen.innerHTML = `<linearGradient id="tk-kx" x1="0" x2="0" y1="0" y2="100" gradientUnits="userSpaceOnUse">${stop}</linearGradient>`
      + `<rect width="100" height="100" fill="url(#tk-kx)"/>`;
    // Sợi chỉ.
    const yc = y(tt.chi).toFixed(2);
    dong.innerHTML = `<line x1="0" x2="100" y1="${yc}" y2="${yc}" stroke="#6e1b17" stroke-width=".7"/>`
      + `<path d="M49 ${(+yc - 2.4).toFixed(2)}h2l-1 2.4z" fill="#6e1b17"/>`
      // Kính phân cực ở thị kính: vạch chỉ hướng truyền trên vành (trang trí; độ đậm vạch đã tính trong kq.dam).
      + (tt.gocPC == null ? '' : vachPhanCuc(tt.gocPC));
  }

  // ---------- Kính lưỡng sắc ----------
  function veLuongSac(tt: Extract<TrangThaiThiKinh, { ma: 'luong-sac' }>) {
    thang.innerHTML = '';
    // Thị kính GL (cảnh 3D, bậc Cao/Vừa) vẽ hai ô bằng ảnh thật của đá: SVG chỉ giữ tên màu và vành.
    if (tt.gl) nen.innerHTML = '';
    else nen.innerHTML = `<rect width="100" height="100" fill="#0d0d0f"/>`
      + `<rect x="17" y="31" width="33" height="38" fill="${tt.mau[0]}"/>`
      + `<rect x="50" y="31" width="33" height="38" fill="${tt.mau[1]}"/>`
      + `<line x1="50" x2="50" y1="31" y2="69" stroke="#0d0d0f" stroke-width=".6"/>`;
    dong.innerHTML = tt.ten
      ? `<text x="33.5" y="77" text-anchor="middle" font-size="4.6" fill="#f3ece2">${esc(tt.ten[0])}</text>`
        + `<text x="66.5" y="77" text-anchor="middle" font-size="4.6" fill="#f3ece2">${esc(tt.ten[1])}</text>`
      : '';
  }

  // ---------- Kính phân cực: đồng hồ số lần tắt, góc tấm trên ----------
  function vePhanCuc(tt: Extract<TrangThaiThiKinh, { ma: 'phan-cuc' }>) {
    const k = Math.max(0, Math.min(1, tt.sang ?? tt.truong));
    if (!thang.firstChild || ma !== 'phan-cuc') {
      let vach = '';
      for (let d = 0; d < 360; d += 15) {
        const r = (d * Math.PI) / 180;
        const dai = d % 90 === 0 ? 6 : 3;
        vach += `<line x1="${(50 + 44 * Math.sin(r)).toFixed(2)}" y1="${(50 - 44 * Math.cos(r)).toFixed(2)}" x2="${(50 + (44 - dai) * Math.sin(r)).toFixed(2)}" y2="${(50 - (44 - dai) * Math.cos(r)).toFixed(2)}" stroke="#f3ece2" stroke-opacity="${d % 90 === 0 ? 0.9 : 0.4}" stroke-width=".8"/>`;
      }
      thang.innerHTML = vach;
    }
    // Không phủ kín mẫu (chủ dự án: "UI bị đè lên"): chỉ một lớp tối trong suốt theo độ sáng,
    // đá 3D vẫn hiện sáng/tối xuyên qua; kim chỉ góc và số lần tắt nằm ở vành.
    // Cảnh 3D có trường tối thật (A6) nên không phủ thêm; cảnh 2D phủ theo độ sáng của đá.
    nen.innerHTML = tt.phuToi ? `<rect width="100" height="100" fill="#000" fill-opacity="${(0.8 * (1 - k)).toFixed(2)}"/>` : '';
    const r = (tt.goc * Math.PI) / 180;
    const s = Math.sin(r), c = Math.cos(r);
    dong.innerHTML = `<line x1="${(50 + 30 * s).toFixed(2)}" y1="${(50 - 30 * c).toFixed(2)}" x2="${(50 + 40 * s).toFixed(2)}" y2="${(50 - 40 * c).toFixed(2)}" stroke="#ffd27a" stroke-width="1.6" stroke-linecap="round"/>`
      // Hướng truyền của tấm trên so với tấm dưới (dọc = 0°): hai khía trên vành, cùng kiểu vạch của khúc xạ kế.
      + vachPhanCuc(tt.gocTren, '#9fd3ff')
      + `<rect x="39" y="86" width="22" height="9" rx="4.5" fill="#13212a" fill-opacity=".85"/>`
      + `<text x="50" y="92.6" text-anchor="middle" font-size="6.5" fill="#f3ece2">${tt.lanTat}/${tt.can}</text>`;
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
      coLai();
      ve(tt);
      goc.hidden = false;
      goc.dataset.giam = ui.giam.matches ? '1' : '0';
      // Một khung để trình duyệt nhận trạng thái đóng rồi mới chuyển sang mở (hoạt cảnh 250 ms, giảm chuyển động 150 ms).
      requestAnimationFrame(() => goc.setAttribute('data-mo', ''));
    },
    capNhat(tt: TrangThaiThiKinh) {
      if (goc.hidden) return;
      ve(tt);
    },
    dong() {
      if (goc.hidden) return;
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

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

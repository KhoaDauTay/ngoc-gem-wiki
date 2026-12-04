// Khung thị kính trên sân khấu (P9, V15; v15-chot.md P9 mục 3), lớp Z_SAN.THI_KINH.
// Khúc xạ kế: cửa sổ thang 0,10 trượt theo sợi chỉ, vùng tối phía trên và vùng sáng phía dưới vạch bóng (bài Kiểm
// định 2), vạch mờ của chất lỏng tiếp xúc ở 1,79–1,81; đèn natri cho vạch sắc, ánh trắng cho vạch nhoè cầu vồng.
// Kính lưỡng sắc: hai ô sát nhau. Kính phân cực: đồng hồ số lần tắt "n/2".
// Hình là SVG trang trí (aria-hidden); bản chữ cho trình đọc màn hình nằm trong bảng điều khiển của P7.
// Nút "Rời mắt khỏi thị kính" phát CustomEvent 'thi-kinh:roi' (bubbles) trên khung rồi tự đóng.
import { tao } from '../do-vui';
import { Z_SAN, type TaoThiKinh, type TrangThaiThiKinh } from './hop-dong';

const NS = 'http://www.w3.org/2000/svg';
const so = (x: number, c: number) => x.toFixed(c).replace('.', ',');
/** Vạch mờ của chất lỏng tiếp xúc (bài Kiểm định 2: chất lỏng tự cho một vạch quanh 1,79; loại 1,81). */
const CHAT_LONG: [number, number] = [1.79, 1.81];
const SANG = '#cfe08a';
const SANG_NATRI = '#e6d77c';
const TOI = '#14160f';
const GIUA = '#5d6638';
const CAU_VONG = ['#3b2a6e', '#2f5fb3', '#2f9e6a', '#d9c93a', '#e08a2c', '#b8322a'];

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
    const sang = tt.den === 'natri' ? SANG_NATRI : SANG;
    const vach = [...tt.vach].filter((v) => Number.isFinite(v)).sort((p, q) => p - q);
    let s = `<rect width="100" height="100" fill="${sang}"/>`;
    // Mép của vùng tối: vạch bóng của đá; kết quả âm thì vạch mờ của chất lỏng.
    const mep = tt.am ? [(CHAT_LONG[0] + CHAT_LONG[1]) / 2] : vach;
    if (mep.length) {
      const y1 = Math.max(0, Math.min(100, y(mep[0])));
      const yN = Math.max(0, Math.min(100, y(mep[mep.length - 1])));
      if (mep.length > 1) s += `<rect y="${y1}" width="100" height="${Math.max(0, yN - y1)}" fill="${GIUA}"/>`;
      if (tt.am) {
        // Vạch chất lỏng luôn nhoè: dải chuyển từ tối sang sáng trên cả khoảng 1,79–1,81.
        const t0 = y(CHAT_LONG[0]);
        const t1 = y(CHAT_LONG[1]);
        s += `<linearGradient id="tk-am" x1="0" x2="0" y1="${t0}" y2="${t1}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${TOI}"/><stop offset="1" stop-color="${TOI}" stop-opacity="0"/></linearGradient>`;
        s += `<rect width="100" height="${Math.max(0, t0)}" fill="${TOI}"/><rect y="${t0}" width="100" height="${Math.max(0, t1 - t0)}" fill="url(#tk-am)"/>`;
      } else if (tt.den === 'natri') {
        s += `<rect width="100" height="${y1}" fill="${TOI}"/>`;
      } else {
        // Ánh trắng: vạch nhoè thành dải cầu vồng.
        const dai = 3.2;
        s += `<rect width="100" height="${Math.max(0, y1 - dai)}" fill="${TOI}"/>`;
        CAU_VONG.forEach((m, i) => {
          s += `<rect y="${(y1 - dai + (i * 2 * dai) / CAU_VONG.length).toFixed(2)}" width="100" height="${((2 * dai) / CAU_VONG.length + 0.05).toFixed(2)}" fill="${m}" fill-opacity="${i === 0 ? 0.9 : 0.75}"/>`;
        });
      }
    } else {
      // Bài chưa ghi chiết suất: trường sáng mờ, không vạch.
      s += `<rect width="100" height="100" fill="${TOI}" fill-opacity=".35"/>`;
    }
    // Vạch mờ của chất lỏng (khi không phải kết quả âm) nếu nằm trong cửa sổ.
    if (!tt.am) {
      const yc = y((CHAT_LONG[0] + CHAT_LONG[1]) / 2);
      if (yc > 0 && yc < 100) s += `<rect y="${(yc - 1.5).toFixed(2)}" width="100" height="3" fill="#000" fill-opacity=".12"/>`;
    }
    nen.innerHTML = s;
    // Sợi chỉ.
    const yc = y(tt.chi).toFixed(2);
    dong.innerHTML = `<line x1="0" x2="100" y1="${yc}" y2="${yc}" stroke="#6e1b17" stroke-width=".7"/>`
      + `<path d="M49 ${(+yc - 2.4).toFixed(2)}h2l-1 2.4z" fill="#6e1b17"/>`;
  }

  // ---------- Kính lưỡng sắc ----------
  function veLuongSac(tt: Extract<TrangThaiThiKinh, { ma: 'luong-sac' }>) {
    thang.innerHTML = '';
    nen.innerHTML = `<rect width="100" height="100" fill="#0d0d0f"/>`
      + `<rect x="17" y="31" width="33" height="38" fill="${tt.mau[0]}"/>`
      + `<rect x="50" y="31" width="33" height="38" fill="${tt.mau[1]}"/>`
      + `<line x1="50" x2="50" y1="31" y2="69" stroke="#0d0d0f" stroke-width=".6"/>`;
    dong.innerHTML = tt.ten
      ? `<text x="33.5" y="77" text-anchor="middle" font-size="4.6" fill="#f3ece2">${esc(tt.ten[0])}</text>`
        + `<text x="66.5" y="77" text-anchor="middle" font-size="4.6" fill="#f3ece2">${esc(tt.ten[1])}</text>`
      : '';
  }

  // ---------- Kính phân cực: đồng hồ số lần tắt ----------
  function vePhanCuc(tt: Extract<TrangThaiThiKinh, { ma: 'phan-cuc' }>) {
    const k = Math.max(0, Math.min(1, tt.sang));
    const xam = Math.round(12 + k * 200);
    if (!nen.firstChild || ma !== 'phan-cuc') {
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
    void xam;
    nen.innerHTML = `<rect width="100" height="100" fill="#000" fill-opacity="${(0.8 * (1 - k)).toFixed(2)}"/>`;
    const r = (tt.goc * Math.PI) / 180;
    const s = Math.sin(r), c = Math.cos(r);
    dong.innerHTML = `<line x1="${(50 + 30 * s).toFixed(2)}" y1="${(50 - 30 * c).toFixed(2)}" x2="${(50 + 40 * s).toFixed(2)}" y2="${(50 - 40 * c).toFixed(2)}" stroke="#ffd27a" stroke-width="1.6" stroke-linecap="round"/>`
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
    huy() {
      clearTimeout(henDong);
      ro?.disconnect();
      goc.remove();
    },
  };
  return api;
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

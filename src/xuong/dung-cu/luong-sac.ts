// Xưởng: kính lưỡng sắc (ke-hoach.md X1, dung-cu.md 3.5). Hai ô màu trong thị kính đổi theo góc xoay kính và hướng
// nhìn qua đá. Thị kính là HTML (chạy không cần 3D); sân khấu 3D (đá + ống kính, src/3d/ban/dung-cu/luong-sac.ts) tải
// lười và phủ lên hình 2D khi sẵn.
// Màu hai ô: oLuongSac của cong-thuc.ts (cùng hàm bàn thẩm định), màu trục lấy từ kiemDinh.daSacMau (chữ bài).
// Bài viết ghi có đa sắc mà chưa ghi màu: hai ô kẻ sọc, ghi "Bài chưa ghi màu", không vẽ đoán. Đá đẳng hướng hoặc bài ghi
// "không có": hai ô cùng màu thân. Hướng nhìn theo trục tinh thể (đá mài không cho biết trục nằm đâu: phải xoay nhiều
// hướng, như bài dặn). Không chấm, không kết luận: người dùng tự ghi màu đã thấy. Lịch sử: khaiDoLuongSac (doc-quang.ts),
// ghi các màu đã hiện ở hai ô sau khi người dùng xoay kính hay đổi hướng (v3 PD-10).
// Theo docs/3d/hinh-trong-dung-cu/luong-sac.md: màu trục kéo theo ΔE đích của mức bài ghi (mauDaSacTheoMuc), nên đa sắc
// yếu / vừa / mạnh khác nhau thấy được; đơn trục (bài ghi) có ba hướng vuông góc / 45° / dọc trục c (heSoHuong); hai ô
// to, sát nhau, không vạch giữa, cùng hoa văn giác; trục đá lệch một góc theo đá nên lúc mở không rơi vào điểm bằng màu.
import type { DungCuXuong, NguCanhXuong, PhienDungCu, VungXuong } from '../hop-dong.ts';
import type { DaGame } from '../../game/kiem-dinh.ts';
import { quangTinhCua } from '../../game/kiem-dinh.ts';
import { deltaE76Hex, heSoHuong, hexSangTuyenTinh, mauDaSacTheoMuc, oLuongSac, tuyenTinhSangHex } from '../../3d/hieu-ung/cong-thuc.ts';
import { gocTrucLuongSac, quangTinh3D } from '../../3d/xuong/thuan.ts';
import { baoThay, chuGiai, datBaiGhi } from '../khung.ts';
import { khaiDoLuongSac, type TrangThaiLuongSac } from '../doc-quang.ts';
import { chonMot, napCss, nut, tao, thoat } from '../can-do-2d.ts';
import { boChe, hoaDau, moSanKhau, taoKhung } from '../ba-chieu-x1.ts';
import type { SanKhau } from '../../3d/xuong/san-khau.ts';
import type { LuongSac3D } from '../../3d/ban/dung-cu/luong-sac.ts';

type KieuKinh = 'canxit' | 'phan-cuc';
/** he: hệ số chênh theo hướng (heSoHuong): dọc trục c = 0, 45° = 0,5, vuông góc = 1. */
type Huong = { ma: string; chu: string; cap: [number, number]; yaw: number; he: number };
type DocLS = {
  /** mau = bài ghi màu trục; cung = không đa sắc (hai ô luôn như nhau); chua-ghi = có đa sắc, bài chưa ghi màu. */
  loai: 'mau' | 'cung' | 'chua-ghi';
  truc: { hex: string; chu: string }[];
  tuongPhan: number;
  huong: Huong[];
  /** Câu bài (đã bỏ phần che tên). */
  cau: string;
  ghiChu: string;
  /** Góc trục đá so với vạch 0 của kính (độ), cố định theo đá. */
  phi: number;
};

const DO = Math.PI / 180;

/** Đọc dữ liệu đa sắc của đá thành các hướng nhìn và màu trục. */
function docDa(d: DaGame): DocLS | null {
  if (!d.choiDuoc.daSac) return null;
  const kd = d.kiemDinh;
  const lop = kd?.daSac?.lop ?? null;
  const cau = boChe(kd?.daSac?.chu ?? '');
  const qt = quangTinhCua({ quangTinh: d.quangTinh ?? null, thongSo: d.thongSo });
  const khong = d.dangHuong === 'dang-huong' || qt?.loai === 'dang-huong' || (!!lop && !lop.includes('co'));
  const phi = gocTrucLuongSac(d.slug);
  const ba = (cap: [number, number][]): Huong[] => [
    { ma: 'x', chu: 'Hướng X', cap: cap[0]!, yaw: 0, he: 1 },
    { ma: 'y', chu: 'Hướng Y', cap: cap[1]!, yaw: Math.PI / 2, he: 1 },
    { ma: 'z', chu: 'Hướng Z', cap: cap[2]!, yaw: Math.PI / 4, he: 1 },
  ];
  if (khong) {
    return {
      loai: 'cung', truc: [{ hex: d.mau, chu: 'màu thân đá' }], tuongPhan: 1, cau, phi,
      huong: [0, 1, 2].map((i) => ({ ma: `h${i + 1}`, chu: `Hướng ${i + 1}`, cap: [0, 0] as [number, number], yaw: (i * Math.PI) / 3, he: 0 })),
      ghiChu: d.dangHuong === 'dang-huong' ? 'Đá đẳng hướng.' : 'Theo bài, đá không đa sắc.',
    };
  }
  const m = kd?.daSacMau;
  const coMau = !!m?.tuBai && m.mau.length >= 2;
  // Màu trục kéo theo ΔE đích của mức bài ghi; bài không ghi mức thì giữ màu bài.
  const hex = coMau ? mauDaSacTheoMuc(m!.mau.map((x) => x.hex), m!.cuong) : [];
  const truc = coMau ? m!.mau.map((x, i) => ({ hex: hex[i]!, chu: x.chu || x.ten })) : [{ hex: d.mau, chu: '' }, { hex: d.mau, chu: '' }];
  const qt3 = quangTinh3D(d);
  let huong: Huong[];
  let ghiChu = '';
  if (truc.length >= 3) {
    huong = ba([[1, 2], [0, 2], [0, 1]]);
  } else if (qt3?.loai === 'don-truc' && !qt3.suy) {
    // Bài viết ghi đơn trục: ba hướng theo góc với trục quang (heSoHuong, hạt 0: vuông góc, 45°, theo trục).
    const ten = ['Vuông góc trục quang', 'Lệch trục quang 45°', 'Theo trục quang'];
    huong = [0, 1, 2].map((i) => ({ ma: `c${i}`, chu: ten[i]!, cap: [0, 1] as [number, number], yaw: Math.PI / 2 - (i * Math.PI) / 4, he: heSoHuong(qt3, i, 0) }));
  } else if (qt?.loai === 'luong-truc' && !coMau) {
    huong = ba([[1, 2], [0, 2], [0, 1]]);
  } else {
    huong = [{ ma: 'ngang', chu: 'Hướng thấy hai màu', cap: [0, 1], yaw: Math.PI / 2, he: 1 }];
    ghiChu = 'Bài viết ghi hai màu, chưa ghi theo trục.';
  }
  return { loai: coMau ? 'mau' : 'chua-ghi', truc, tuongPhan: 1, huong, cau, ghiChu, phi };
}

/** ΔE76 dưới mức này: coi như cùng màu (dưới đích "rất yếu" 5). */
const DE_CUNG = 2.5;

/** Màu hai ô ở góc kính θ (rad) và hướng h. k = trọng số ô 1 theo trục đầu của cặp; chenh = ΔE76 giữa hai ô. */
function mauO(ls: DocLS, h: Huong, theta: number) {
  const A = ls.truc[h.cap[0]] ?? ls.truc[0]!;
  // Hướng theo trục quang (he = 0): chỉ có tia thường, hai ô cùng màu A.
  const B = h.he > 0 ? (ls.truc[h.cap[1]] ?? A) : A;
  const O = [0, 0, 0], E = [0, 0, 0], o1 = [0, 0, 0], o2 = [0, 0, 0];
  hexSangTuyenTinh(A.hex, O);
  hexSangTuyenTinh(B.hex, E);
  const phi = ls.phi * DO;
  oLuongSac(O, E, theta, phi, ls.tuongPhan * (h.he > 0 ? h.he : 1), o1, o2);
  const k = Math.cos(theta - phi) ** 2;
  const m1 = tuyenTinhSangHex(o1[0]!, o1[1]!, o1[2]!), m2 = tuyenTinhSangHex(o2[0]!, o2[1]!, o2[2]!);
  return { o1: m1, o2: m2, chenh: A.hex === B.hex ? 0 : deltaE76Hex(m1, m2), k, A, B };
}

const CSS = `
.ls-tk{position:absolute;right:.6rem;bottom:.6rem;width:clamp(8.5rem,38%,13rem);aspect-ratio:1;border-radius:50%;
  background:#0d161c;box-shadow:0 0 0 3px #1b2830,0 0 0 4px rgba(255,255,255,.18);display:grid;place-items:center;overflow:hidden}
.ls-tk[data-lon]{right:50%;bottom:50%;transform:translate(50%,50%);width:min(70%,18rem)}
.ls-o-hang{position:relative;display:flex;width:76%;height:46%;transform-origin:50% 50%;border-radius:3px;overflow:hidden;
  box-shadow:0 0 0 1px rgba(255,255,255,.18)}
.ls-o{flex:1}
.ls-o-hang::after{content:"";position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply;
  background:repeating-conic-gradient(from 22.5deg at 50% 50%,rgba(0,0,0,.2) 0 22.5deg,rgba(0,0,0,0) 0 45deg) 0 0/50% 100%,
  radial-gradient(closest-side,rgba(0,0,0,0) 60%,rgba(0,0,0,.28)) 0 0/50% 100%}
.ls-tk[data-mot] .ls-o+.ls-o{display:none}
.ls-tk[data-mot] .ls-o-hang{width:38%}
.ls-tk[data-mot] .ls-o-hang::after{background-size:100% 100%}
.ls-tk[data-soc] .ls-o{background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.22) 0 6px,transparent 6px 12px)!important}
.ls-tk-nhan{position:absolute;bottom:9%;left:0;right:0;text-align:center;font-size:.72rem;color:#c9d4d9;margin:0}
.ls-so{position:absolute;left:.6rem;bottom:.6rem;margin:0;max-width:calc(62% - 1.2rem);font-size:.82rem;line-height:1.45;color:#e6edf0;
  background:rgba(13,22,28,.72);padding:.35rem .55rem;border-radius:6px}
.ls-so:empty{display:none}
.ls-so i{font-style:normal;display:inline-block;width:.8em;height:.8em;border-radius:2px;vertical-align:-.05em;margin-right:.3em;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)}
`;

/** Hình nhỏ ba mũi tên vuông góc X, Y, Z cạnh nhãn "Hướng nhìn qua đá" (v3 PD-4). */
const SVG_BA_HUONG = `<svg viewBox="0 0 44 36" width="44" height="36" aria-hidden="true" style="vertical-align:middle;margin-left:.4rem">
  <defs><marker id="ls-mt" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L6,3L0,6z" fill="currentColor"/></marker></defs>
  <g stroke="currentColor" stroke-width="1.4" fill="none" marker-end="url(#ls-mt)">
    <line x1="14" y1="24" x2="36" y2="24"/><line x1="14" y1="24" x2="14" y2="4"/><line x1="14" y1="24" x2="4" y2="33"/>
  </g>
  <g fill="currentColor" font-size="8" font-family="system-ui,sans-serif">
    <text x="37" y="21">X</text><text x="17" y="8">Y</text><text x="0" y="30">Z</text>
  </g></svg>`;

const dungCu: DungCuXuong = {
  khaiDo: khaiDoLuongSac,
  async gan(vung: VungXuong, nc: NguCanhXuong): Promise<PhienDungCu> {
    napCss();
    if (!document.getElementById('ls-css')) document.head.append(tao('style', { id: 'ls-css', text: CSS }));
    let da = nc.da;
    let so = nc.so ?? null;
    let ls = docDa(da);
    let lsSo = so ? docDa(so) : null;
    let gocDo = 0;
    let huongMa = ls?.huong[0]?.ma ?? '';
    let kieu: KieuKinh = 'canxit';
    let cauCu = '';
    let daHuy = false;
    const daThay = new Map<string, string>(); // tên màu → hex, người dùng tự ghi
    // Lịch sử (v3 PD-10): màu đã hiện ở hai ô kể từ khi người dùng xoay kính hay đổi hướng; xoá khi đổi đá.
    let daXoay = false;
    let daDoiHuong = false;
    const daHien = new Map<string, string>();

    // ---------- A: vùng nhìn ----------
    const kh = taoKhung(vung.nhin, 'Kính lưỡng sắc soi đá. Thị kính ở góc dưới bên phải.');
    const o1 = tao('span', { class: 'ls-o' });
    const o2 = tao('span', { class: 'ls-o' });
    const hang = tao('div', { class: 'ls-o-hang' }, o1, o2);
    const nhanTk = tao('p', { class: 'ls-tk-nhan', text: 'thị kính' });
    const tk = tao('div', { class: 'ls-tk', 'data-lon': '', role: 'img', 'aria-label': 'Hai ô màu trong thị kính' }, hang, nhanTk);
    const dongSo = tao('p', { class: 'ls-so', 'aria-live': 'off' });
    const thieu = tao('div', { class: 'x1-thieu', hidden: true }, tao('p'));
    kh.phu.append(tk, dongSo, thieu);

    // ---------- B: núm ----------
    const truot = tao('input', { type: 'range', class: 'xd-truot', min: 0, max: 180, step: 5, value: 0, id: 'ls-goc' }) as HTMLInputElement;
    const outGoc = tao('output', { for: 'ls-goc', text: '0°' });
    truot.addEventListener('input', () => { gocDo = Number(truot.value); daXoay = true; capNhat(); });
    const nhomGoc = tao('div', { class: 'x1-mo-duoc' },
      tao('label', { class: 'xd-truot-nhan', for: 'ls-goc' }, tao('span', { text: 'Xoay kính' }), outGoc), truot);
    const oHuong = tao('div');
    let chonHuong: { el: HTMLFieldSetElement; dat(gt: string): void } | null = null;
    const chonKieu = chonMot<KieuKinh>('ls-kieu', 'Loại kính', [
      { gt: 'canxit', chu: 'Kính canxit: hai ô cạnh nhau' }, { gt: 'phan-cuc', chu: 'Tấm phân cực: một ô' },
    ], kieu, (v) => { kieu = v; capNhat(); });
    const nutGhi = nut('Ghi màu đang thấy', () => ghi(), 'xd-chinh');
    const dsThay = tao('ul', { class: 'x1-ghi', 'aria-label': 'Màu đã ghi' });
    const chuThay = tao('p', { class: 'x1-chu' });
    const nutXoa = nut('Xoá danh sách', () => { daThay.clear(); veThay(); });
    const tuKho = tao('p', { class: 'x1-chu' }, 'Từ khó: ', chuGiai('đa sắc', 'da-sac'), ', ',
      chuGiai('trục quang', 'truc-quang'), ', ', chuGiai('đơn trục, lưỡng trục', 'don-truc-luong-truc'), ', ',
      chuGiai('đẳng hướng', 'dang-huong'), '.');
    const num = tao('div', { class: 'x1-num' },
      tao('p', { class: 'x1-chu', text: 'Bắt đầu ở đây: kéo "Xoay kính", xem hai ô có khác màu nhau không.' }),
      nhomGoc, oHuong, chonKieu.el,
      tao('div', { class: 'xd-hang x1-mo-duoc' }, nutGhi),
      tao('section', { 'aria-label': 'Màu đã thấy' }, tao('h3', { text: 'Màu đã thấy' }), chuThay, dsThay,
        tao('div', { class: 'xd-hang' }, nutXoa)),
      tuKho,
    );
    vung.num.append(num);

    // ---------- C: vì sao ----------
    const svgVs = tao('div');
    const chuVs = tao('p', { class: 'x1-chu' });
    vung.viSao.append(tao('div', { class: 'x1-visao' }, svgVs, chuVs));

    function dungHuong() {
      oHuong.replaceChildren();
      chonHuong = null;
      if (!ls) return;
      if (!ls.huong.some((h) => h.ma === huongMa)) huongMa = ls.huong[0]!.ma;
      chonHuong = chonMot('ls-huong', 'Hướng nhìn qua đá', ls.huong.map((h) => ({ gt: h.ma, chu: h.chu })), huongMa, (v) => {
        huongMa = v;
        daDoiHuong = true;
        san?.datYawDa(huong()?.yaw ?? 0);
        capNhat();
      });
      chonHuong.el.classList.add('x1-mo-duoc');
      if (ls.huong.some((h) => h.ma === 'x')) chonHuong.el.querySelector('legend')!.insertAdjacentHTML('beforeend', SVG_BA_HUONG);
      oHuong.append(chonHuong.el);
    }
    const huong = () => ls?.huong.find((h) => h.ma === huongMa) ?? ls?.huong[0];

    function capNhat() {
      outGoc.textContent = `${gocDo}°`;
      const h = huong();
      num.toggleAttribute('data-mo', !ls);
      thieu.hidden = !!ls;
      tk.toggleAttribute('data-mot', kieu === 'phan-cuc');
      if (!ls || !h) {
        thieu.querySelector('p')!.textContent = `Bài chưa ghi đa sắc cho ${da.ten.toLocaleLowerCase('vi')}.`;
        o1.style.background = o2.style.background = '#3a4a55';
        nutGhi.disabled = true;
        noi(`Chưa có dữ liệu đa sắc cho ${da.ten.toLocaleLowerCase('vi')}.`);
        veVs(null, null);
        num.querySelector(':scope > .xg-bai-ghi')?.remove();
        baoDo(null);
        return;
      }
      const theta = gocDo * DO;
      hang.style.transform = `rotate(${gocDo}deg)`;
      const m = mauO(ls, h, theta);
      // Mép chung mềm, không vạch tối: mỗi ô pha sang màu ô kia ở 3% sát mép giữa.
      const mot = kieu === 'phan-cuc';
      o1.style.background = mot ? m.o1 : `linear-gradient(90deg,${m.o1} 97%,${m.o2})`;
      o2.style.background = `linear-gradient(90deg,${m.o1},${m.o2} 3%)`;
      tk.toggleAttribute('data-soc', ls.loai === 'chua-ghi');
      nutGhi.disabled = ls.loai === 'chua-ghi';
      san3dMau();
      // Đá so: một dòng nhỏ, cùng hướng, cùng góc.
      if (so && lsSo) {
        const hs = lsSo.huong.find((x) => x.ma === huongMa) ?? lsSo.huong[0]!;
        const ms = mauO(lsSo, hs, theta);
        const ten = thoat(so.ten);
        dongSo.innerHTML = lsSo.loai === 'chua-ghi'
          ? `${ten}: bài chưa ghi màu`
          : `${ten}: <i style="background:${ms.o1}"></i><i style="background:${ms.o2}"></i>${ms.chenh < DE_CUNG ? 'cùng màu' : 'khác màu'}`;
      } else if (so) {
        dongSo.textContent = `${so.ten}: bài chưa ghi đa sắc`;
      } else dongSo.textContent = '';
      noi(cau(ls, h, m));
      veVs(ls, h);
      if (ls.cau) datBaiGhi(num, ls.cau);
      else num.querySelector(':scope > .xg-bai-ghi')?.remove();
      baoDo(m);
    }

    /** Màu hai ô đang cho thấy rõ (cùng luật với nút Ghi). */
    function mauRo(l: DocLS, m: ReturnType<typeof mauO>): [string, string][] {
      if (l.loai === 'cung') return [[l.truc[0]!.chu, l.truc[0]!.hex]];
      if (kieu === 'phan-cuc') {
        const x = m.k >= 0.5 ? m.A : m.B;
        return m.k > 0.75 || m.k < 0.25 || m.A.hex === m.B.hex ? [[x.chu, x.hex]] : [];
      }
      return m.A.hex === m.B.hex || m.chenh >= DE_CUNG ? [[m.A.chu, m.A.hex], [m.B.chu, m.B.hex]] : [];
    }

    /** Báo khung trạng thái và câu Lịch sử; khung chỉ ghi khi khaiDoLuongSac.daDo đúng. */
    function baoDo(m: ReturnType<typeof mauO> | null) {
      const tt: TrangThaiLuongSac = { coDuLieu: !!ls && ls.loai !== 'chua-ghi', daXoay, daDoiHuong };
      if (!ls || !m || ls.loai === 'chua-ghi') { nc.baoTrangThai(tt, null); return; }
      if (daXoay || daDoiHuong) for (const [ten, hex] of mauRo(ls, m)) daHien.set(ten, hex);
      const tom = ls.loai === 'cung' ? 'Hai ô cùng màu khi xoay kính'
        : daHien.size ? `Đã thấy ${daHien.size} màu: ${[...daHien.keys()].join(', ')}` : null;
      nc.baoTrangThai(tt, tom);
    }

    function cau(l: DocLS, h: Huong, m: ReturnType<typeof mauO>): string {
      if (l.loai === 'chua-ghi') return 'Bài viết ghi có đa sắc nhưng chưa ghi màu.';
      if (l.loai === 'cung') return kieu === 'phan-cuc' ? 'Màu ô không đổi khi xoay kính.' : 'Hai ô cùng màu.';
      if (m.A.hex === m.B.hex) return `Hướng này: hai ô cùng màu ${m.A.chu}.`;
      if (kieu === 'phan-cuc') {
        if (m.k > 0.75) return `Ô màu ${m.A.chu}.`;
        if (m.k < 0.25) return `Ô màu ${m.B.chu}.`;
        return `Ô màu giữa ${m.A.chu} và ${m.B.chu}.`;
      }
      if (m.chenh < DE_CUNG) return 'Hai ô gần như cùng màu.';
      return `Hai ô khác màu: ${m.A.chu} và ${m.B.chu}.`;
    }

    function noi(c: string) {
      if (c === cauCu) return;
      cauCu = c;
      baoThay(vung.nhin, c);
    }

    function ghi() {
      if (!ls) return;
      const h = huong();
      if (!h) return;
      const m = mauO(ls, h, gocDo * DO);
      for (const [ten, hex] of mauRo(ls, m)) daThay.set(ten, hex);
      veThay();
    }

    function veThay() {
      dsThay.replaceChildren(...[...daThay].map(([ten, hex]) =>
        tao('li', {}, tao('span', { style: `display:inline-block;width:.9em;height:.9em;border-radius:2px;margin-right:.4em;vertical-align:-.1em;background:${hex};box-shadow:inset 0 0 0 1px rgba(0,0,0,.2)` }), hoaDau(ten))));
      chuThay.textContent = daThay.size
        ? (ls?.loai === 'cung' ? 'Hai ô cùng màu ở mọi lần ghi.' : `${daThay.size} màu khác nhau.`)
        : 'Chưa ghi. Xoay kính tới khi hai ô khác nhau nhất, rồi bấm Ghi. Đổi hướng nhìn và ghi lại.';
      nutXoa.disabled = daThay.size === 0;
    }

    /** Sơ đồ: trục rung của đá (màu trục) và hai hướng rung của kính (nét đứt, quay theo góc). */
    function veVs(l: DocLS | null, h: Huong | null | undefined) {
      if (!l || !h) {
        svgVs.innerHTML = '';
        chuVs.textContent = 'Chọn đá có ghi đa sắc để xem sơ đồ.';
        return;
      }
      const A = l.truc[h.cap[0]] ?? l.truc[0]!, B = l.truc[h.cap[1]] ?? A;
      const soc = l.loai === 'chua-ghi';
      const mA = soc ? '#8a9aa3' : A.hex, mB = soc ? '#8a9aa3' : B.hex;
      const cx = 110, cy = 100, r = 70;
      const t = gocDo * DO, p = l.phi * DO;
      const net = (a: number, mau: string, dash = '') =>
        `<line x1="${(cx - Math.cos(a) * r).toFixed(1)}" y1="${(cy - Math.sin(a) * r).toFixed(1)}" x2="${(cx + Math.cos(a) * r).toFixed(1)}" y2="${(cy + Math.sin(a) * r).toFixed(1)}" stroke="${mau}" stroke-width="${dash ? 1.5 : 5}" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
      const nhanA = soc ? 'chưa ghi' : thoat(A.chu), nhanB = soc ? 'chưa ghi' : thoat(B.chu);
      svgVs.innerHTML = `<svg viewBox="0 0 320 200" role="img" aria-label="Trục rung của đá và hai hướng rung của kính">
        <circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="#f2f4f1" stroke="#c5cfcb"/>
        ${net(p, mA)}${net(p + Math.PI / 2, mB)}
        ${net(t, '#13212a', '5 4')}${net(t + Math.PI / 2, '#13212a', '5 4')}
        <text x="${(cx + Math.cos(p) * (r + 14)).toFixed(1)}" y="${(cy + Math.sin(p) * (r + 14) + 4).toFixed(1)}" font-size="12" fill="#13212a" text-anchor="middle">${nhanA}</text>
        <text x="${(cx - Math.sin(p) * (r + 14)).toFixed(1)}" y="${(cy + Math.cos(p) * (r + 14) + 4).toFixed(1)}" font-size="12" fill="#13212a" text-anchor="middle">${nhanB}</text>
        <text x="210" y="160" font-size="11" fill="#52646b">nét liền: trục rung của đá</text>
        <text x="210" y="176" font-size="11" fill="#52646b">nét đứt: hai tia của kính</text>
      </svg>`;
      chuVs.textContent = l.loai === 'cung'
        ? `${l.ghiChu} Ánh sáng đi qua đá theo hướng nào cũng một màu, nên hai ô luôn như nhau.`
        : h.he === 0
          ? 'Nhìn theo trục quang chỉ có một tia rung, nên hai ô cùng màu dù xoay kính thế nào.'
          : `Kính tách ánh sáng qua đá thành hai tia rung vuông góc. Mỗi ô nghiêng về màu của trục gần tia của nó. Hai tia lệch trục đá 45° thì hai ô như nhau. ${l.ghiChu}`.trim();
    }

    // ---------- 3D ----------
    let san: SanKhau | null = null;
    let kinh: LuongSac3D | null = null;
    function san3dMau() {
      if (!kinh) return;
      kinh.datGoc(gocDo * DO);
      kinh.lamMoi();
    }
    async function moSan() {
      const s = await moSanKhau(kh.san, {
        keo: 'quy-dao', nhan: 'Đá và kính lưỡng sắc. Kéo để xoay quanh, phím mũi tên khi đang chọn.',
        quyDao: { ngang: 0.55, cao: 0.32 },
      }, () => daHuy);
      if (!s) return;
      san = s;
      tk.removeAttribute('data-lon');
      try {
        const m = await import('../../3d/ban/dung-cu/luong-sac.ts');
        if (daHuy) return;
        kinh = m.dungLuongSac(s.nguCanh, s.vatLieu);
        s.datDungCu(kinh, { trangThai: 'dang-dung' });
      } catch (e) { console.info('[xuong] không dựng được kính lưỡng sắc 3D', e); }
      await datDa3D();
    }
    async function datDa3D() {
      if (!san || daHuy) return;
      const tren = await san.datDa(da, { tiLe: 0.62, phi: (ls?.phi ?? 0) * DO });
      if (!tren || daHuy) return;
      san.datYawDa(huong()?.yaw ?? 0, true);
      if (kinh) {
        const tamY = tren.nhom.position.y;
        kinh.nhom.position.set(0.62 + 0.25 + 0.6, tamY - 0.1, 0);
        kinh.datDich(tren.nhom.position.clone(), 0.62, tren.xoay);
      }
      san.vuaKhung(null, 1.2, true);
      san3dMau();
    }

    // ---------- Khởi động ----------
    dungHuong();
    veThay();
    capNhat();
    void moSan();

    return {
      doiDa(d, s) {
        const doiChinh = d.slug !== da.slug;
        da = d;
        so = s ?? null;
        ls = docDa(da);
        lsSo = so ? docDa(so) : null;
        if (doiChinh) {
          daThay.clear();
          daHien.clear();
          daXoay = false;
          daDoiHuong = false;
          veThay();
          dungHuong();
          void datDa3D();
        }
        capNhat();
      },
      huy() {
        daHuy = true;
        san?.huy();
        san = null;
        kinh = null;
        kh.goc.remove();
        num.remove();
        vung.viSao.replaceChildren();
      },
    };
  },
};

export default dungCu;

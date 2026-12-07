// Xưởng: kính lọc Chelsea (ke-hoach.md X3, dung-cu.md 3.10). 2D.
// Bật/tắt kính lọc; màu qua kính chỉ vẽ khi bài ghi phản ứng cho đá đó (DaGame.chelsea, đọc bằng doc-quang.ts).
// Không có dữ liệu thì vùng qua kính mờ và ghi "Bài chưa ghi". Màu vẽ là minh hoạ, tên màu là chữ bài.
// Đèn huỳnh quang phát rất ít ánh đỏ nên phản ứng đỏ yếu đi (bài Kiểm định 5).
// Mở ở trạng thái đo được (v3 PD-1): đèn sợi đốt, kính lọc đã đặt trước mắt. Đèn huỳnh quang nằm trong "Thử làm sai".
import type { DungCuXuong, PhienDungCu } from '../hop-dong.ts';
import type { DaGame } from '../../game/kiem-dinh.ts';
import { baoThay, datBaiGhi } from '../khung.ts';
import { khaiDoChelsea, mauTheoNhan, phanUngCuaDa, type PhanUng, type TrangThaiChelsea } from '../doc-quang.ts';
import { chonMot, congTac, h, napCss, tron } from '../quang-2d.ts';
import { napCss as napCssXd } from '../can-do-2d.ts';

type Den = 'soi-dot' | 'huynh-quang';
const NS = 'http://www.w3.org/2000/svg';
const hoa = (s: string) => s.charAt(0).toLocaleUpperCase('vi') + s.slice(1);
const thoat = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Viên giác nhìn từ trên (bát giác, mặt bàn, cạnh sao), tâm (x, y), bán kính r. */
function vienDa(x: number, y: number, r: number, mau: string) {
  const dinh = (k: number, rr: number) => {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr];
  };
  const ngoai = Array.from({ length: 8 }, (_, k) => dinh(k, r).map((v) => v.toFixed(1)).join(',')).join(' ');
  const trong = Array.from({ length: 8 }, (_, k) => dinh(k, r * 0.55).map((v) => v.toFixed(1)).join(',')).join(' ');
  const sao = Array.from({ length: 8 }, (_, k) => {
    const [ax, ay] = dinh(k, r * 0.55), [bx, by] = dinh(k + 0.5, r);
    return `M${ax.toFixed(1)},${ay.toFixed(1)}L${bx.toFixed(1)},${by.toFixed(1)}`;
  }).join('');
  return `<polygon points="${ngoai}" fill="${mau}" stroke="rgba(255,255,255,.75)" stroke-width="1.5"/>
    <polygon points="${trong}" fill="${tron(mau, '#ffffff', 0.18)}" stroke="rgba(255,255,255,.35)"/>
    <path d="${sao}" stroke="rgba(255,255,255,.3)" fill="none"/>`;
}

type Mau = { ten: string; than: string; pu: PhanUng | null };

const dungCu: DungCuXuong = {
  khaiDo: khaiDoChelsea,
  async gan(vung, nc): Promise<PhienDungCu> {
    napCss();
    napCssXd();
    let da = nc.da;
    let so = nc.so ?? null;
    let cacPu = phanUngCuaDa(da);
    let chon = 0;
    let loc = khaiDoChelsea.trangThaiDau.loc;
    let den: Den = 'soi-dot';
    let cauCu = '';
    let daBam = false;

    // ---------- A ----------
    const khung = h('div', {
      class: 'xq-khung', tabindex: 0, role: 'group',
      'aria-label': 'Đá nhìn qua kính lọc Chelsea. Phím cách hoặc Enter bật, tắt kính lọc.',
    });
    const svgA = document.createElementNS(NS, 'svg');
    svgA.setAttribute('aria-hidden', 'true');
    svgA.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    khung.append(svgA);
    vung.nhin.append(khung);

    // ---------- B ----------
    // Nút bật/tắt (aria-pressed) giữ một nhãn danh từ; gợi ý bên trên nói đang nhìn thế nào và bấm thì đổi gì.
    const nutLoc = congTac('Kính lọc', loc, (v) => { loc = v; capNhat(true); veGoiY(); });
    const nutDen = congTac('Dùng đèn huỳnh quang', false, (v) => { den = v ? 'huynh-quang' : 'soi-dot'; capNhat(true); });
    const vungPu = h('div', { class: 'xq-truot' });
    const vungChu = h('div', { class: 'xq-truot' });
    const goiY = h('p', { class: 'xq-chu' });
    function veGoiY() {
      goiY.textContent = loc
        ? 'Đang nhìn qua kính lọc. Bấm "Kính lọc" để bỏ kính ra, so với màu thật của đá.'
        : 'Đang nhìn bằng mắt thường. Bấm "Kính lọc" để đặt kính lại trước mắt.';
    }
    veGoiY();
    const sai = h('fieldset', { class: 'xd-nhom' }, h('legend', { text: 'Thử làm sai' }),
      h('div', { class: 'xq-num' }, h('div', { class: 'xq-hang' }, nutDen.el),
        h('p', { class: 'xq-chu', text: 'Đèn huỳnh quang phát rất ít ánh đỏ.' })));
    const num = h('div', { class: 'xq-num' }, goiY, h('div', { class: 'xq-hang' }, nutLoc.el), vungPu, vungChu, sai);
    vung.num.append(num);

    // ---------- C ----------
    const visao = h('div', { class: 'xq-visao' });
    const svgC = document.createElementNS(NS, 'svg');
    svgC.setAttribute('viewBox', '0 0 320 150');
    svgC.setAttribute('role', 'img');
    visao.append(svgC, h('p', { class: 'xq-chu', text: 'Kính chỉ cho hai phần ánh sáng đi qua: đỏ và lục vàng. Đá hắt nhiều đỏ thì qua kính hiện đỏ.' }));
    vung.viSao.append(visao);

    const puDangXem = () => cacPu[chon] ?? cacPu[0] ?? null;

    function mauCua(ten: string, macDinh: string, pu: PhanUng | null): Mau {
      return { ten, than: mauTheoNhan(pu?.nhan ?? '', macDinh), pu };
    }

    function veChonPu() {
      vungPu.replaceChildren();
      if (cacPu.length > 1) {
        const c = chonMot<string>(`Mẫu theo bài (${da.ten})`, cacPu.map((p, i) => ({
          gt: String(i), chu: p.nhan ? hoa(p.nhan) : 'Chung',
        })), String(chon), (v) => { chon = Number(v); veChuBai(); capNhat(true); });
        vungPu.append(c.el);
      }
    }
    function veChuBai() {
      vungChu.replaceChildren();
      const p = puDangXem();
      if (!p) {
        num.querySelector(':scope > .xg-bai-ghi')?.remove();
        vungChu.append(h('p', { class: 'xq-chu', text: `Bài chưa ghi phản ứng qua kính lọc cho ${da.ten.toLocaleLowerCase('vi')}.` }));
        return;
      }
      vungChu.append(h('p', { class: 'xq-chu', text: 'Kính chỉ báo sớm đá có crom hay coban, không nói đá là gì và không tách được đá tự nhiên với đá tổng hợp.' }));
      datBaiGhi(num, p.chu);
    }

    /** Màu đá qua kính; null = bài không ghi màu. Đèn huỳnh quang làm phản ứng đỏ yếu đi. */
    function quaKinh(m: Mau): string | null {
      if (!m.pu) return null;
      // Không phản ứng: kính chặn gần hết, đá chỉ còn tối xỉn (minh hoạ).
      if (m.pu.khong) return tron(m.than, '#2a3035', 0.7);
      if (!m.pu.mau) return null;
      let mau = m.pu.mau;
      if (m.pu.yeu) mau = tron(mau, '#4a4446', 0.45);
      const doLike = !(m.pu.tenMau ?? '').startsWith('lục');
      return den === 'huynh-quang' && doLike ? tron(mau, '#3a3434', 0.6) : mau;
    }

    function cau(m: Mau): string {
      if (!loc) return `Không có kính: thấy màu thật của ${m.ten.toLocaleLowerCase('vi')}.`;
      if (!m.pu) return 'Bài chưa ghi phản ứng qua kính lọc cho đá này.';
      if (m.pu.khong) return 'Qua kính: không đổi màu, chỉ tối đi.';
      if (!m.pu.mau) return 'Bài không ghi màu qua kính.';
      const yeu = den === 'huynh-quang' && !(m.pu.tenMau ?? '').startsWith('lục') ? ' Đèn huỳnh quang ít ánh đỏ nên màu yếu đi.' : '';
      const rao = m.pu.rao ? ' Bài viết ghi kèm "có thể": có viên thế, có viên không.' : '';
      return `Qua kính: ${m.pu.tenMau}${m.pu.yeu ? ', yếu' : ''}${m.pu.nhuom ? ' (đá nhuộm)' : ''}.${rao}${yeu}`;
    }

    function veA() {
      const r = khung.getBoundingClientRect();
      const w = Math.max(200, r.width), hh = Math.max(200, r.height);
      svgA.setAttribute('viewBox', `0 0 ${w.toFixed(0)} ${hh.toFixed(0)}`);
      const ds: Mau[] = [mauCua(da.ten, da.mau, puDangXem())];
      if (so) ds.push(mauCua(so.ten, so.mau, phanUngCuaDa(so)[0] ?? null));
      const rong = w / ds.length;
      const R = Math.min(rong * 0.34, hh * 0.26);
      let noi = '';
      ds.forEach((m, i) => {
        const cx = rong * (i + 0.5), cy = hh * 0.48;
        const qk = quaKinh(m);
        noi += `<text x="${cx}" y="${cy - R * 1.22 - 30}" fill="#fff" font-size="15" font-weight="500" text-anchor="middle">${thoat(m.ten)}</text>`;
        if (m.pu?.nhan) noi += `<text x="${cx}" y="${cy - R * 1.22 - 12}" fill="#c9d4d9" font-size="13" text-anchor="middle">${thoat(m.pu.nhan)}</text>`;
        if (!loc) {
          noi += vienDa(cx, cy, R, m.than);
        } else {
          // Qua kính: cả khung tối đi (kính chặn phần lớn ánh sáng), đá hiện màu bài ghi.
          const R2 = R * 1.22;
          noi += `<circle cx="${cx}" cy="${cy}" r="${R2}" fill="#141b20"/>`;
          if (qk) noi += vienDa(cx, cy, R, qk);
          else {
            noi += `<g opacity=".28">${vienDa(cx, cy, R, '#6b777d')}</g>`;
            noi += `<text x="${cx}" y="${cy + 5}" fill="#e4ebee" font-size="14" text-anchor="middle">${m.pu ? 'bài không ghi màu' : 'chưa có dữ liệu'}</text>`;
          }
          noi += `<circle cx="${cx}" cy="${cy}" r="${R2}" fill="none" stroke="#52646b" stroke-width="${Math.max(6, R * 0.12)}"/>`;
          noi += `<circle cx="${cx}" cy="${cy}" r="${R2 + Math.max(3, R * 0.06)}" fill="none" stroke="#9fb0b7" stroke-width="1"/>`;
        }
        if (loc && qk) {
          const ten = m.pu!.khong ? 'không phản ứng' : `qua kính: ${m.pu!.tenMau}${m.pu!.yeu ? ', yếu' : ''}${m.pu!.rao ? ' (có thể)' : ''}`;
          noi += `<text x="${cx}" y="${cy + R * 1.22 + 26}" fill="#e4ebee" font-size="14" text-anchor="middle">${thoat(ten)}</text>`;
        }
      });
      noi += `<text x="12" y="${hh - 12}" fill="#9fb0b7" font-size="12">Màu vẽ là minh hoạ; tên màu theo bài.</text>`;
      svgA.innerHTML = noi;
    }

    function veC() {
      // Dải màu với hai cửa cho qua: lục vàng và đỏ. Không có số nm: bài chỉ ghi hai vùng màu.
      const x0 = 16, w = 288, y0 = 40, cao = 34;
      const dung = [['0', '#7a3df0'], ['.18', '#2f6bff'], ['.36', '#16b8c8'], ['.5', '#3fcf4a'], ['.62', '#c8e62a'], ['.72', '#ffd21f'], ['.84', '#ff7a1a'], ['1', '#e3122a']]
        .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
      const chan = (a: number, b: number) => `<rect x="${x0 + a * w}" y="${y0}" width="${(b - a) * w}" height="${cao}" fill="#141b20" fill-opacity="${loc ? 0.86 : 0}"/>`;
      svgC.innerHTML = `
        <title>Kính lọc Chelsea cho đỏ và lục vàng đi qua${loc ? ', đang bật' : ', đang tắt'}</title>
        <defs><linearGradient id="xq-che-dai" x1="0" x2="1">${dung}</linearGradient></defs>
        <text x="${x0}" y="24" fill="#e4ebee" font-size="13">${loc ? 'Ánh sáng qua kính' : 'Ánh sáng trắng (chưa có kính)'}</text>
        <rect x="${x0}" y="${y0}" width="${w}" height="${cao}" fill="url(#xq-che-dai)"/>
        ${chan(0, 0.55)}${chan(0.66, 0.86)}
        <rect x="${x0 - 0.5}" y="${y0 - 0.5}" width="${w + 1}" height="${cao + 1}" fill="none" stroke="rgba(255,255,255,.5)"/>
        <text x="${x0 + 0.605 * w}" y="${y0 + cao + 20}" fill="#e4ebee" font-size="12" text-anchor="middle">lục vàng</text>
        <text x="${x0 + 0.93 * w}" y="${y0 + cao + 20}" fill="#e4ebee" font-size="12" text-anchor="middle">đỏ</text>
        <text x="${x0}" y="${y0 + cao + 20}" fill="#9fb0b7" font-size="12">tím, lam</text>
        <text x="${x0}" y="${y0 + cao + 52}" fill="#9fb0b7" font-size="12">Dải màu vẽ minh hoạ, không phải thang đo.</text>`;
    }

    function capNhat(nguoiBam: boolean) {
      veA();
      veC();
      const m = mauCua(da.ten, da.mau, puDangXem());
      const c = cau(m);
      if (c !== cauCu) { cauCu = c; baoThay(vung.nhin, c); }
      if (nguoiBam) daBam = true;
      // Khung chỉ ghi Lịch sử khi khaiDoChelsea.daDo đúng (v3 PD-10).
      const tt: TrangThaiChelsea = { coDuLieu: !!m.pu, loc, denHuynhQuang: den === 'huynh-quang', daBam };
      const tom = m.pu
        ? `qua kính lọc ${m.pu.nhan ? `${m.pu.nhan}: ` : ''}${m.pu.khong ? 'không phản ứng' : m.pu.tenMau ?? 'bài không ghi màu'}${den === 'huynh-quang' ? ' (đèn huỳnh quang)' : ''}`
        : null;
      nc.baoTrangThai(tt, tom);
    }

    const phim = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      loc = !loc;
      nutLoc.dat(loc);
      capNhat(true);
      veGoiY();
    };
    khung.addEventListener('keydown', phim);
    const ro = new ResizeObserver(() => veA());
    ro.observe(khung);

    function datDa(d: DaGame, s: DaGame | null) {
      da = d;
      so = s;
      cacPu = phanUngCuaDa(da);
      chon = 0;
      veChonPu();
      veChuBai();
      capNhat(false);
    }
    datDa(da, so);

    return {
      huy() {
        ro.disconnect();
        khung.removeEventListener('keydown', phim);
        khung.remove();
        visao.remove();
        vung.num.replaceChildren();
      },
      doiDa(d, s) { datDa(d, s ?? null); },
    };
  },
};

export default dungCu;

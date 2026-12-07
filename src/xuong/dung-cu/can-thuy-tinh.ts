// Xưởng: cân thuỷ tĩnh (bài Kiểm định 4). Ghi A trong không khí, thả vào giỏ ngập nước, ghi W, tự tính
// SG = A ÷ (A − W). Theo đặc tả V16 C2, bỏ phần chấm: không đúng/sai, chỉ có khoảng của bài để tự so.
// Sinh số: SG ngẫu nhiên trong khoảng thongSo.tyTrong của bài, A 3,00–12,00 ct, W làm tròn 2 chữ số,
// tính lại từ hai số đã làm tròn mà ra ngoài khoảng thì sinh lại.
// v3 PD-1: mở với đá đã nằm trên đĩa, số đứng, bấm "Ghi A" được ngay. v3 PD-10: đã đo = đã bấm "Tính".
import type { DaGame } from '../../game/kiem-dinh.ts';
import type { DungCuXuong, KhaiDo, NguCanhXuong, VungXuong } from '../hop-dong.ts';
import { baoThay } from '../khung.ts';
import { laGiaDinh } from '../gia-dinh.ts';
import {
  chuaCoDuLieu, congTac, docSo, napCss, nut, r2, so2, soTay, soViet, tao, taoSoDoc, thoat, tyTrongDaiDien, vienDa,
} from '../can-do-2d.ts';

type ViTri = 'ngoai' | 'dia' | 'gio';
type SoCan = { A: number; W: number; sg: number };

function sinhCan(d: DaGame): SoCan | null {
  const t = d.thongSo.tyTrong;
  if (!t?.doan.length) return null;
  let cuoi: SoCan | null = null;
  for (let i = 0; i < 400; i++) {
    const k = t.doan[Math.floor(Math.random() * t.doan.length)];
    const sg = k.min + Math.random() * (k.max - k.min);
    if (sg <= 1.0001) continue;
    const A = r2(3 + Math.random() * 9);
    const W = r2(A - A / sg);
    if (W <= 0 || W >= A) continue;
    cuoi = { A, W, sg: A / (A - W) };
    const sgTron = r2(cuoi.sg);
    if (sgTron >= r2(k.min) - 1e-9 && sgTron <= r2(k.max) + 1e-9) return cuoi;
  }
  return cuoi;
}

/** Trạng thái đo (v3 PD-10). */
export type TrangThaiCtt = { viTri: ViTri; daGhiA: boolean; daGhiW: boolean; daTinh: boolean };
export const khaiDoCtt: KhaiDo<TrangThaiCtt> = {
  trangThaiDau: { viTri: 'dia', daGhiA: false, daGhiW: false, daTinh: false },
  thaoTacDo: (t) => ({ ...t, viTri: 'gio', daGhiA: true, daGhiW: true, daTinh: true }),
  daDo: (t) => t.daGhiA && t.daGhiW && t.daTinh,
};

const dungCu: DungCuXuong = {
  khaiDo: khaiDoCtt,
  async gan(vung: VungXuong, nc: NguCanhXuong) {
    napCss();
    let d = nc.da;
    let so = nc.so ?? null;
    let can = sinhCan(d);
    let botLech = 0;
    let viTri: ViTri = khaiDoCtt.trangThaiDau.viTri;
    let dung = true;
    let ghiA: number | null = null;
    let ghiW: number | null = null;
    let ghiWBot = false;
    let daTinh = false;

    // ---------- Vùng A ----------
    const khungHinh = tao('div');
    const docSoMan = tao('p', { class: 'xd-an' });
    // Số cân đứng / nhảy hiện ở dòng "Bạn đang thấy" của trang (aria-live ở đó).
    new MutationObserver(() => { if (docSoMan.textContent) baoThay(vung.nhin, docSoMan.textContent); })
      .observe(docSoMan, { childList: true, characterData: true, subtree: true });
    const nhin = tao('div', { class: 'xd-nhin' }, khungHinh, docSoMan);

    // ---------- Vùng B ----------
    const bDia = nut('Đặt lên đĩa', () => doiViTri('dia'));
    const bGio = nut('Thả vào giỏ', () => doiViTri('gio'));
    const bRa = nut('Lấy ra', () => doiViTri('ngoai'));
    const bGhiA = nut('Ghi A', () => ghi('A'), 'xd-chinh');
    const bGhiW = nut('Ghi W', () => ghi('W'), 'xd-chinh');
    const ctBot = congTac('Để bọt bám', (b) => { if (b) botLech = r2(0.03 + Math.random() * 0.03); datSo(); veLai(); });
    const bGat = nut('Gạt bọt', () => { ctBot.dat(false); datSo(); veLai(); });
    const ctCham = congTac('Giỏ chạm thành cốc', () => { datSo(); veLai(); });
    const ctRung = congTac('Bàn rung', () => { datSo(); veLai(); });

    const congThuc = tao('p', { class: 'xd-cong-thuc' });
    const oTinh = tao('input', {
      class: 'xd-o', id: 'xct-sg', type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: '0,00',
    });
    const bGhiBan = nut('Ghi số bạn tính', () => ghiBan());
    const bTinh = nut('Tính', () => tinh());
    const ketQua = tao('p', { class: 'xd-cong-thuc', 'aria-live': 'polite' });
    const khoiTinh = tao('fieldset', { class: 'xd-nhom' },
      tao('legend', { text: 'Tính tỷ trọng' }),
      congThuc,
      tao('div', { class: 'xd-hang' }, tao('label', { for: 'xct-sg', text: 'SG bạn tính' }), oTinh, bGhiBan),
      tao('div', { class: 'xd-hang' }, bTinh),
      ketQua,
    );
    oTinh.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ghiBan(); } });

    const so_ = soTay();
    const num = tao('div', { class: 'xd-num' },
      tao('p', { class: 'xd-chu-nho', text: 'Đá đang nằm trên đĩa. Bấm "Ghi A" trước, rồi thả vào giỏ.' }),
      tao('fieldset', { class: 'xd-nhom' }, tao('legend', { text: 'Ghi số' }), tao('div', { class: 'xd-hang' }, bGhiA, bGhiW)),
      tao('fieldset', { class: 'xd-nhom' }, tao('legend', { text: 'Đá' }), tao('div', { class: 'xd-hang' }, bDia, bGio, bRa)),
      tao('fieldset', { class: 'xd-nhom' }, tao('legend', { text: 'Thử làm sai' }),
        tao('div', { class: 'xd-hang' }, ctBot.el, bGat, ctCham.el, ctRung.el)),
      khoiTinh,
      so_.el,
    );

    // ---------- Vùng C ----------
    const viSao = tao('div', { class: 'xd-visao' });

    // ---------- Số trên cân ----------
    const soDoc = taoSoDoc((v, dg) => {
      dung = dg;
      const man = khungHinh.querySelector('[data-man]');
      const on = khungHinh.querySelector('[data-on]');
      if (man) man.textContent = so2(Math.max(-99.99, v));
      if (on) on.textContent = dg ? '' : '~';
      capNhatNut();
      if (dg) docSoMan.textContent = `Cân đứng: ${so2(v)} carat.`;
    });

    function dich(): number {
      if (!can || viTri === 'ngoai') return 0;
      if (viTri === 'dia') return can.A;
      return can.W - (ctBot.bat() ? botLech : 0);
    }
    function datSo(ms = 700) {
      const chamCoc = viTri === 'gio' && ctCham.bat();
      if (chamCoc) {
        soDoc.dat(dich(), { rung: true, bienDo: 0.6 });
        docSoMan.textContent = 'Số nhảy: giỏ chạm thành cốc.';
      } else if (ctRung.bat()) {
        soDoc.dat(dich(), { rung: true, bienDo: 0.04 });
        docSoMan.textContent = 'Số nhảy: bàn rung.';
      } else soDoc.dat(dich(), { ms, bienDo: viTri === 'ngoai' ? 0.02 : 0.12 });
    }

    function doiViTri(v: ViTri) {
      viTri = v;
      veLai();
      datSo();
    }

    function ghi(loai: 'A' | 'W') {
      const v = r2(dich());
      if (loai === 'A') {
        ghiA = v;
        so_.them(`Cân: A ${so2(v)}`);
      } else {
        ghiW = v;
        ghiWBot = ctBot.bat();
        so_.them(`Cân: W ${so2(v)}${ghiWBot ? ' (còn bọt)' : ''}`);
      }
      daTinh = false;
      ketQua.textContent = '';
      nc.baoSoDoc?.(null);
      veLai();
      baoDo();
    }

    function ghiBan() {
      const v = docSo(oTinh.value);
      if (v == null) {
        ketQua.textContent = 'Gõ một số, ví dụ 3,78.';
        oTinh.focus();
        return;
      }
      so_.them(`Bạn tính: ${so2(v)}`);
      oTinh.value = '';
    }

    function tinh() {
      if (ghiA == null || ghiW == null || ghiA - ghiW <= 0) return;
      const hieu = r2(ghiA - ghiW);
      const sg = ghiA / (ghiA - ghiW);
      ketQua.textContent = `${so2(ghiA)} ÷ ${so2(hieu)} = ${soViet(Math.round(sg * 1000) / 1000)} ≈ ${so2(sg)}`;
      if (!daTinh) so_.them(`Tỷ trọng: ${so2(sg)}`);
      daTinh = true;
      // 2.9: số người dùng vừa tính (từ hai lần cân của chính họ, kể cả khi còn bọt) cho link "Đá nào có số này".
      nc.baoSoDoc?.({ tt: r2(sg) });
      baoDo();
      veViSao();
    }

    function baoDo() {
      const t: TrangThaiCtt = { viTri, daGhiA: ghiA != null, daGhiW: ghiW != null, daTinh };
      const tom = daTinh && ghiA != null && ghiW != null && ghiA - ghiW > 0
        ? `A ${so2(ghiA)} · W ${so2(ghiW)} · SG ${so2(ghiA / (ghiA - ghiW))}${ghiWBot ? ' (còn bọt)' : ''}`
        : null;
      nc.baoTrangThai(t, tom);
    }

    function capNhatNut() {
      bDia.disabled = viTri === 'dia';
      bGio.disabled = viTri === 'gio';
      bRa.disabled = viTri === 'ngoai';
      const chamCoc = viTri === 'gio' && ctCham.bat();
      bGhiA.disabled = !(viTri === 'dia' && dung);
      bGhiW.disabled = !(viTri === 'gio' && dung && !chamCoc);
      bGat.disabled = !ctBot.bat();
      const du = ghiA != null && ghiW != null;
      bTinh.disabled = !du;
      bGhiBan.disabled = !du;
      oTinh.disabled = !du;
    }

    function veCongThuc() {
      congThuc.textContent = ghiA != null && ghiW != null
        ? `SG = A ÷ (A − W) = ${so2(ghiA)} ÷ (${so2(ghiA)} − ${so2(ghiW)})`
        : `SG = A ÷ (A − W). Ghi A và W trước.`;
    }

    function veHinh() {
      const gx = viTri === 'gio' && ctCham.bat() ? -22 : 0;
      const bot = ctBot.bat() && viTri === 'gio';
      const moTa = viTri === 'ngoai' ? 'Đá nằm ngoài cân.'
        : viTri === 'dia' ? 'Đá trên đĩa cân, trong không khí.'
          : `Đá trong giỏ ngập nước${gx ? ', giỏ chạm thành cốc' : ''}${bot ? ', có bọt khí bám' : ''}.`;
      const daXY: Record<ViTri, [number, number]> = { ngoai: [314, 221], dia: [165, 33], gio: [165 + gx, 137] };
      const [sx, sy] = daXY[viTri];
      let s = `<svg viewBox="0 0 340 240" role="img" aria-label="Cân thuỷ tĩnh. ${thoat(moTa)}">`;
      s += '<line x1="0" y1="229.5" x2="340" y2="229.5" stroke="#8fa2ad" stroke-width="2"/>';
      // cầu đỡ cốc (không chạm đĩa cân)
      s += '<rect x="34" y="157" width="6" height="72" fill="#6f8593"/><rect x="290" y="157" width="6" height="72" fill="#6f8593"/>';
      s += '<rect x="34" y="153" width="262" height="6" rx="2" fill="#8fa2ad"/>';
      // thân cân + màn số
      s += '<rect x="58" y="188" width="214" height="40" rx="6" fill="#1b262e" stroke="#5d7280"/>';
      s += '<rect x="72" y="195" width="128" height="26" rx="3" fill="#0f171c"/>';
      s += '<text data-on x="80" y="214" font-size="15" fill="#b9c7cf"></text>';
      s += '<text data-man class="xd-man" x="188" y="215" text-anchor="end" font-size="18" fill="#fff">0,00</text>';
      s += '<text x="206" y="214" font-size="11" fill="#b9c7cf">ct</text>';
      s += '<rect x="135" y="181" width="60" height="6" rx="2" fill="#aab8c0"/>';
      // khung treo đứng trên đĩa: đĩa trên (không khí), giỏ dưới (trong nước)
      s += '<path d="M150 181 V172 H108 V45 H222 V172 H180 V181" fill="none" stroke="#c9d3d8" stroke-width="2.5" stroke-linejoin="round"/>';
      s += '<path d="M139 41 Q165 49 191 41" fill="none" stroke="#c9d3d8" stroke-width="2.5"/><line x1="165" y1="45" x2="165" y2="47" stroke="#c9d3d8" stroke-width="2"/>';
      // cốc nước
      s += '<rect x="120" y="98" width="90" height="54" fill="#5b8fb0" opacity=".45"/>';
      s += '<path d="M118 82 V151 Q118 153 120 153 H210 Q212 153 212 151 V82" fill="none" stroke="#dfe7eb" stroke-width="2"/>';
      s += `<line x1="165" y1="47" x2="${165 + gx}" y2="125" stroke="#c9d3d8" stroke-width="1.2"/>`;
      const bx = 145 + gx;
      s += `<path d="M${bx} 125 H${bx + 40} V145 Q${bx + 20} 150 ${bx} 145 Z" fill="none" stroke="#e7edf0" stroke-width="1.5"/>`;
      for (let i = 1; i < 5; i++) s += `<line x1="${bx + i * 8}" y1="126" x2="${bx + i * 8}" y2="147" stroke="#e7edf0" stroke-width=".6" opacity=".7"/>`;
      if (gx) s += `<circle cx="${bx - 1}" cy="135" r="5" fill="none" stroke="#f6f019" stroke-width="1.5"/>`;
      s += vienDa(sx, sy, 20, d.mau);
      if (bot) {
        for (const [ox, oy, r] of [[-11, -5, 2.2], [10, -6, 1.8], [12, 2, 1.5], [-8, 5, 1.6], [3, -9, 1.4]])
          s += `<circle cx="${sx + ox}" cy="${sy + oy}" r="${r}" fill="rgba(255,255,255,.25)" stroke="#fff" stroke-width=".8"/>`;
      }
      if (viTri === 'gio' && !gx) s += '<path d="M140 100 q4 -3 8 0 t8 0" fill="none" stroke="#dfe7eb" stroke-width=".8" opacity=".7"/>';
      // Mẫu giả định: trang đã đặt nhãn ở đầu vùng nhìn, không in tên chồng lên.
      if (!laGiaDinh(d)) s += `<text x="12" y="20" font-size="12" fill="#dfe7eb">${thoat(d.ten)}</text>`;
      s += '</svg>';
      const cu = khungHinh.querySelector('[data-man]')?.textContent;
      const cuOn = khungHinh.querySelector('[data-on]')?.textContent;
      khungHinh.innerHTML = s;
      if (cu) khungHinh.querySelector('[data-man]')!.textContent = cu;
      if (cuOn) khungHinh.querySelector('[data-on]')!.textContent = cuOn;
    }

    function veViSao() {
      const t = d.thongSo.tyTrong;
      // Sơ đồ lực: trọng lượng A xuống, lực đẩy A − W lên (bằng nước bị chiếm chỗ).
      const coSo = ghiA != null && ghiW != null;
      const nhanA = coSo ? `A = ${so2(ghiA!)}` : 'A';
      const nhanDay = coSo ? `A − W = ${so2(r2(ghiA! - ghiW!))}` : 'A − W';
      const bot = ctBot.bat();
      let s = '<svg viewBox="0 0 320 150" role="img" aria-label="Sơ đồ lực: trọng lượng A hướng xuống, lực đẩy của nước bằng A trừ W hướng lên.">';
      s += '<rect x="20" y="30" width="120" height="110" fill="#d8e8ef" stroke="#52646b"/>';
      s += `<polygon points="70,80 90,80 98,88 80,104 62,88" fill="${thoat(d.mau)}" stroke="#13212a" stroke-width="1"/>`;
      s += '<line x1="80" y1="104" x2="80" y2="134" stroke="#13212a" stroke-width="2"/><path d="M74 128 L80 138 L86 128" fill="#13212a"/>';
      s += '<line x1="80" y1="78" x2="80" y2="44" stroke="#0e6b5b" stroke-width="2"/><path d="M74 50 L80 40 L86 50" fill="#0e6b5b"/>';
      if (bot) s += '<line x1="98" y1="78" x2="98" y2="54" stroke="#0e6b5b" stroke-width="1.5" stroke-dasharray="3 2"/><path d="M94 58 L98 50 L102 58" fill="#0e6b5b"/>';
      s += `<text x="152" y="50" font-size="12" fill="#0e6b5b">Lực đẩy: ${thoat(nhanDay)}</text>`;
      s += '<text x="152" y="66" font-size="11" fill="#52646b">bằng khối lượng nước</text><text x="152" y="80" font-size="11" fill="#52646b">bị đá chiếm chỗ</text>';
      if (bot) s += '<text x="152" y="98" font-size="11" fill="#0e6b5b">Bọt khí đẩy thêm (nét đứt)</text>';
      s += `<text x="152" y="128" font-size="12" fill="#13212a">Trọng lượng: ${thoat(nhanA)}</text>`;
      s += '</svg>';

      // Thang tỷ trọng: khoảng của bài, số vừa tính.
      let thang = '';
      // Mẫu giả định: số do người dùng đặt, không phải bài ghi.
      const ghi = laGiaDinh(d) ? 'đặt' : 'bài ghi';
      if (t) {
        const sgTinh = daTinh && ghiA != null && ghiW != null ? ghiA / (ghiA - ghiW) : null;
        const tso = so?.thongSo.tyTrong ?? null;
        const cacGt = [t.min, t.max, ...(sgTinh ? [sgTinh] : []), ...(tso ? [tso.min, tso.max] : [])];
        const lo = Math.max(1, Math.floor((Math.min(...cacGt) - 0.15) * 10) / 10);
        const hi = Math.ceil((Math.max(...cacGt) + 0.15) * 10) / 10;
        const x = (v: number) => 20 + ((v - lo) / (hi - lo)) * 280;
        const h = tso ? 92 : 70;
        thang = `<svg viewBox="0 0 320 ${h}" role="img" aria-label="${thoat(`Thang tỷ trọng. ${laGiaDinh(d) ? 'Đã đặt' : 'Bài viết ghi'} ${d.ten}: ${t.goc}.${sgTinh ? ` Số vừa tính: ${so2(sgTinh)}.` : ''}${tso ? ` ${so!.ten}: ${tso.goc}.` : ''}`)}">`;
        thang += `<line x1="20" y1="40" x2="300" y2="40" stroke="#52646b"/>`;
        const buoc = hi - lo > 2 ? 0.5 : hi - lo > 0.8 ? 0.2 : 0.1;
        for (let v = Math.ceil(lo / buoc) * buoc; v <= hi + 1e-9; v += buoc)
          thang += `<line x1="${x(v)}" y1="37" x2="${x(v)}" y2="43" stroke="#52646b"/><text x="${x(v)}" y="56" font-size="10" text-anchor="middle" fill="#52646b">${soViet(Math.round(v * 10) / 10, 1)}</text>`;
        for (const k of t.doan)
          thang += `<rect x="${x(k.min) - 1.5}" y="30" width="${Math.max(3, x(k.max) - x(k.min) + 3)}" height="8" fill="${thoat(d.mau)}" stroke="#13212a" stroke-width=".8"/>`;
        thang += `<text x="20" y="20" font-size="11" fill="#13212a">${thoat(d.ten)}, ${ghi} ${thoat(t.goc)}</text>`;
        if (tso) {
          for (const k of tso.doan)
            thang += `<rect x="${x(k.min) - 1.5}" y="62" width="${Math.max(3, x(k.max) - x(k.min) + 3)}" height="8" fill="none" stroke="#13212a" stroke-dasharray="3 2"/>`;
          thang += `<text x="20" y="86" font-size="11" fill="#13212a">${thoat(so!.ten)} (nét đứt), bài ghi ${thoat(tso.goc)}</text>`;
        }
        if (sgTinh) {
          thang += `<line x1="${x(sgTinh)}" y1="24" x2="${x(sgTinh)}" y2="46" stroke="#13212a" stroke-width="2"/>`;
          thang += `<text x="${Math.min(300, Math.max(20, x(sgTinh)))}" y="${tso ? 80 : 68}" font-size="11" text-anchor="middle" fill="#13212a">vừa tính ${so2(sgTinh)}</text>`;
        }
        thang += '</svg>';
      }

      // Hai đá cùng A: đá nhẹ hơn chiếm nhiều nước hơn (A − W lớn hơn).
      let hai = '';
      const sgA = tyTrongDaiDien(d), sgB = so ? tyTrongDaiDien(so) : null;
      if (so && sgA && sgB) {
        const A = ghiA ?? 5;
        const va = A / sgA, vb = A / sgB, max = Math.max(va, vb);
        const w = (v: number) => (v / max) * 140;
        hai = `<svg viewBox="0 0 320 78" role="img" aria-label="${thoat(`Cùng A ${so2(A)}: nước bị chiếm chỗ ${d.ten} khoảng ${so2(va)}, ${so.ten} khoảng ${so2(vb)}.`)}">`;
        hai += `<text x="0" y="12" font-size="11" fill="#52646b">Cùng A = ${so2(A)}, nước bị chiếm chỗ (A − W)</text>`;
        hai += `<text x="0" y="36" font-size="11" fill="#13212a">${thoat(d.ten)}</text><rect x="110" y="26" width="${w(va)}" height="12" fill="${thoat(d.mau)}" stroke="#13212a" stroke-width=".8"/><text x="${116 + w(va)}" y="36" font-size="11" fill="#13212a">≈ ${so2(va)}</text>`;
        hai += `<text x="0" y="62" font-size="11" fill="#13212a">${thoat(so.ten)}</text><rect x="110" y="52" width="${w(vb)}" height="12" fill="none" stroke="#13212a" stroke-dasharray="3 2"/><text x="${116 + w(vb)}" y="62" font-size="11" fill="#13212a">≈ ${so2(vb)}</text>`;
        hai += '</svg>';
      }

      viSao.innerHTML = s + thang + hai;
      if (bot) viSao.append(tao('p', { class: 'xd-chu-nho', text: 'Bọt khí làm W nhẹ đi. Mức lệch ở đây chỉ minh hoạ, bài không ghi số.' }));
      viSao.append(tao('p', { class: 'xd-chu-nho', text: 'Nên dùng nước cất hoặc nước đun sôi để nguội.' }));
    }

    function veLai() {
      veHinh();
      veCongThuc();
      capNhatNut();
      veViSao();
    }

    function gan(dMoi: DaGame, soMoi: DaGame | null) {
      d = dMoi;
      so = soMoi;
      if (!d.thongSo.tyTrong) {
        nc.baoSoDoc?.(null);
        soDoc.huy();
        chuaCoDuLieu(vung, `Bài chưa ghi tỷ trọng cho ${d.ten}.`);
        return;
      }
      can = sinhCan(d);
      viTri = khaiDoCtt.trangThaiDau.viTri;
      ghiA = ghiW = null;
      ghiWBot = daTinh = false;
      ketQua.textContent = '';
      nc.baoSoDoc?.(null);
      so_.xoa();
      vung.nhin.replaceChildren(nhin);
      vung.num.replaceChildren(num);
      vung.viSao.replaceChildren(viSao);
      veLai();
      soDoc.dat(dich(), { ms: 0 });
      baoDo();
    }

    gan(d, so);

    return {
      huy() {
        soDoc.huy();
        vung.nhin.replaceChildren();
        vung.num.replaceChildren();
        vung.viSao.replaceChildren();
      },
      doiDa(dMoi, soMoi) {
        gan(dMoi, soMoi ?? null);
      },
    };
  },
};

export default dungCu;

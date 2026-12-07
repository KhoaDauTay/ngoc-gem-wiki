// Xưởng: cân carat (bài "Carat, kích thước và cân nặng"). 1 ct = 0,2 g = 100 điểm; về 0 rồi đặt đá, đợi số đứng.
// Ghi giấy tờ hai chữ số: GIA chỉ làm tròn lên khi chữ số thứ ba là 9 (1,128 → 1,12; 1,129 → 1,13).
// Khối lượng đá dựng từ công thức ước của bài cho giác tròn, sâu 60% đường kính (giả định của bảng trong bài):
// đường kính × đường kính × sâu × tỷ trọng × 0,0018. Cùng cỡ, khác loài thì khác carat theo tỷ trọng.
import type { DaGame } from '../../game/kiem-dinh.ts';
import type { DungCuXuong, KhaiDo, NguCanhXuong, VungXuong } from '../hop-dong.ts';
import { baoThay } from '../khung.ts';
import {
  chonMot, chuaCoDuLieu, congTac, napCss, nut, soTay, soViet, tao, taoSoDoc, thoat, tyTrongDaiDien,
} from '../can-do-2d.ts';

type DonVi = 'ct' | 'g' | 'diem';
type CachTron = 'gia' | 'thuong';

/** Khay giấy đặt sẵn trên cân (không phải số ngọc học, chỉ để có việc "về 0"). */
const KHAY = 1.532;
const SAU = 0.6;
const HE_SO_TRON = 0.0018;
const D_MIN = 2, D_MAX = 14;

const khoiLuong = (dMm: number, sg: number) => dMm * dMm * (SAU * dMm) * sg * HE_SO_TRON;
const tron3 = (x: number) => Math.round(x * 1000) / 1000;

/** Hai chữ số trên giấy tờ, tính từ số ba chữ số trên cân. */
function ghiHaiSo(ct3: number, cach: CachTron): number {
  const n = Math.round(ct3 * 1000);
  if (cach === 'thuong') return Math.round(n / 10) / 100;
  const am = n < 0 ? -1 : 1;
  const a = Math.abs(n);
  const chuSo3 = a % 10;
  return (am * (Math.floor(a / 10) + (chuSo3 === 9 ? 1 : 0))) / 100;
}

function hienDonVi(ct: number, dv: DonVi): string {
  if (dv === 'g') return soViet(Math.round(ct * 0.2 * 10000) / 10000, 4);
  if (dv === 'diem') return soViet(Math.round(ct * 1000) / 10, 1);
  return soViet(tron3(ct), 3);
}
const TEN_DV: Record<DonVi, string> = { ct: 'ct', g: 'g', diem: 'điểm' };

/** Trạng thái đo (v3 PD-10): đã đo = đá trên cân, số đứng, đã bấm Ghi. */
export type TrangThaiCanCarat = { trenCan: boolean; daGhi: boolean };
export const khaiDoCanCarat: KhaiDo<TrangThaiCanCarat> = {
  trangThaiDau: { trenCan: false, daGhi: false },
  thaoTacDo: (t) => ({ ...t, trenCan: true, daGhi: true }),
  daDo: (t) => t.trenCan && t.daGhi,
};

const dungCu: DungCuXuong = {
  khaiDo: khaiDoCanCarat,
  async gan(vung: VungXuong, nc: NguCanhXuong) {
    napCss();
    let d = nc.da;
    let so = nc.so ?? null;
    let dMm = 6.4;
    let trenCan = false;
    const tare = [0, 0];
    let donVi: DonVi = 'ct';
    let cach: CachTron = 'gia';
    const dung = [true, true];
    const hien = [0, 0];

    const sgCua = (x: DaGame | null) => (x ? tyTrongDaiDien(x) : null);

    // ---------- Vùng A ----------
    const khungHinh = tao('div');
    const docSoMan = tao('p', { class: 'xd-an' });
    // Số cân đứng / nhảy hiện ở dòng "Bạn đang thấy" của trang (aria-live ở đó).
    new MutationObserver(() => { if (docSoMan.textContent) baoThay(vung.nhin, docSoMan.textContent); })
      .observe(docSoMan, { childList: true, characterData: true, subtree: true });
    const nhin = tao('div', { class: 'xd-nhin' }, khungHinh, docSoMan);

    // ---------- Vùng B ----------
    const truot = tao('input', {
      class: 'xd-truot', id: 'xcc-d', type: 'range', min: D_MIN, max: D_MAX, step: 0.05, value: dMm,
    });
    const raD = tao('output', { for: 'xcc-d' });
    const bNhan = nut('× 2', () => datD(dMm * 2));
    const bChia = nut('÷ 2', () => datD(dMm / 2));
    truot.addEventListener('input', () => datD(Number(truot.value)));

    const bVe0 = nut('Về 0', () => {
      tare[0] = tong(0);
      tare[1] = tong(1);
      datSo(300);
    });
    const bDat = nut('Đặt đá lên cân', () => {
      trenCan = !trenCan;
      bDat.textContent = trenCan ? 'Lấy đá ra' : 'Đặt đá lên cân';
      veHinh();
      datSo();
    });
    const bGhi = nut('Ghi', () => ghi(), 'xd-chinh');
    const ctGio = congTac('Gió thổi, chạm bàn', () => { veHinh(); datSo(); });

    const chonDv = chonMot<DonVi>('xcc-dv', 'Đơn vị', [
      { gt: 'ct', chu: 'carat' }, { gt: 'g', chu: 'gam' }, { gt: 'diem', chu: 'điểm' },
    ], donVi, (v) => { donVi = v; veMan(); });
    const chonCach = chonMot<CachTron>('xcc-tron', 'Ghi hai chữ số', [
      { gt: 'gia', chu: 'cách GIA' }, { gt: 'thuong', chu: 'làm tròn thông thường' },
    ], cach, (v) => { cach = v; veGiay(); });
    const giay = tao('p', { class: 'xd-cong-thuc', 'aria-live': 'polite' });

    const so_ = soTay();
    // Nút cân (thao tác chính) đứng đầu, ngay dưới sân khấu; thanh đường kính sau.
    const num = tao('div', { class: 'xd-num' },
      tao('fieldset', { class: 'xd-nhom' }, tao('legend', { text: 'Cân' }), tao('div', { class: 'xd-hang' }, bVe0, bDat, bGhi)),
      tao('div', {},
        tao('div', { class: 'xd-truot-nhan' }, tao('label', { for: 'xcc-d', text: 'Đường kính đá, giác tròn' }), raD),
        truot,
        tao('div', { class: 'xd-hang' }, bChia, bNhan)),
      chonDv.el,
      tao('div', {}, chonCach.el, giay),
      tao('fieldset', { class: 'xd-nhom' }, tao('legend', { text: 'Thử làm sai' }), tao('div', { class: 'xd-hang' }, ctGio.el)),
      so_.el,
    );

    // ---------- Vùng C ----------
    const viSao = tao('div', { class: 'xd-visao' });

    // ---------- Số trên cân ----------
    const tong = (i: number) => {
      const sg = sgCua(i === 0 ? d : so);
      return KHAY + (trenCan && sg ? khoiLuong(dMm, sg) : 0);
    };
    const soDoc = [0, 1].map((i) => taoSoDoc((v, dg) => {
      hien[i] = v;
      dung[i] = dg;
      veMan();
      if (i === 0) {
        veGiay();
        capNhatNut();
        // Nói rõ đá đã lên cân hay chưa: số khác 0 khi khay trống dễ tưởng là đá đang nằm trên cân.
        if (dg) docSoMan.textContent = `${trenCan ? 'Đá trên khay.' : 'Khay trống.'} Cân đứng: ${hienDonVi(v, donVi)} ${TEN_DV[donVi]}.`;
      }
    }));

    function datSo(ms = 700) {
      const gio = ctGio.bat();
      soDoc.forEach((s, i) => {
        if (i === 1 && !so) return;
        if (gio) s.dat(tong(i) - tare[i], { rung: true, bienDo: 0.008 });
        else s.dat(tong(i) - tare[i], { ms, bienDo: 0.02 });
      });
      if (gio) docSoMan.textContent = 'Số nhảy, chưa đứng.';
    }

    function datD(v: number) {
      dMm = Math.min(D_MAX, Math.max(D_MIN, Math.round(v * 20) / 20));
      truot.value = String(dMm);
      raD.textContent = `${soViet(dMm, 2)} mm`;
      truot.setAttribute('aria-valuetext', `${soViet(dMm, 2)} mi-li-mét`);
      bNhan.disabled = dMm * 2 > D_MAX;
      bChia.disabled = dMm / 2 < D_MIN;
      veHinh();
      veViSao();
      if (trenCan) datSo(350);
    }

    function veMan() {
      [0, 1].forEach((i) => {
        const man = khungHinh.querySelector(`[data-man="${i}"]`);
        const on = khungHinh.querySelector(`[data-on="${i}"]`);
        const dv = khungHinh.querySelector(`[data-dv="${i}"]`);
        if (man) man.textContent = hienDonVi(hien[i], donVi);
        if (on) on.textContent = dung[i] ? '' : '~';
        if (dv) dv.textContent = TEN_DV[donVi];
      });
    }

    function veGiay() {
      giay.textContent = dung[0]
        ? `Trên cân ${soViet(tron3(hien[0]), 3)} ct, ghi giấy tờ ${soViet(ghiHaiSo(hien[0], cach), 2)} ct`
        : 'Số chưa đứng.';
    }

    function ghi() {
      const ct3 = tron3(hien[0]);
      const chu = `${soViet(ct3, 3)} ct, ghi ${soViet(ghiHaiSo(ct3, cach), 2)} ct`;
      const chuaVe0 = Math.abs(tare[0] - KHAY) > 1e-6;
      so_.them(`Cân ${d.ten}: ${chu}${chuaVe0 ? ' (chưa về 0)' : ''}`);
      if (so && dung[1]) so_.them(`Cân ${so.ten}: ${soViet(tron3(hien[1]), 3)} ct`);
      nc.baoTrangThai({ trenCan, daGhi: true } satisfies TrangThaiCanCarat, `${soViet(dMm, 2)} mm: ${chu}`);
    }

    function capNhatNut() {
      bGhi.disabled = !(trenCan && dung[0]);
      bVe0.disabled = !dung[0];
    }

    function hinhCan(i: number, x: DaGame, k: number, dx: number): string {
      // Toạ độ riêng 330 × 200, thu nhỏ khi có hai cân.
      const px = 5;
      const w = dMm * px;
      const cx = 260, day = 94;
      let s = `<g transform="translate(${dx} 0) scale(${k})">`;
      s += '<line x1="0" y1="195.5" x2="330" y2="195.5" stroke="#8fa2ad" stroke-width="2"/>';
      s += '<rect x="10" y="110" width="310" height="82" rx="10" fill="#1b262e" stroke="#5d7280"/>';
      s += '<rect x="24" y="124" width="160" height="54" rx="4" fill="#0f171c"/>';
      s += `<text data-on="${i}" x="32" y="160" font-size="22" fill="#b9c7cf"></text>`;
      s += `<text data-man="${i}" x="176" y="163" text-anchor="end" font-size="30" fill="#fff">0,000</text>`;
      s += `<text data-dv="${i}" x="192" y="163" font-size="15" fill="#b9c7cf">ct</text>`;
      s += '<rect x="255" y="108" width="10" height="4" fill="#8fa2ad"/><rect x="210" y="100" width="100" height="8" rx="2" fill="#aab8c0"/>';
      s += '<path d="M226 100 L230 94 H290 L294 100 Z" fill="#e9e4d6" stroke="#cfc8b6"/>';
      if (trenCan) {
        // Giác tròn nằm úp mặt bàn: mặt bàn ở dưới, chóp đáy hướng lên. Sâu = 60% đường kính.
        const a = w / 2, t = w * 0.285, vm = w * 0.16, g = w * 0.02, sau = w * SAU;
        const y0 = day; // mặt bàn
        const p = [
          [cx - t, y0], [cx + t, y0], [cx + a, y0 - vm], [cx + a, y0 - vm - g], [cx, y0 - sau], [cx - a, y0 - vm - g], [cx - a, y0 - vm],
        ].map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ');
        s += `<polygon points="${p}" fill="${thoat(x.mau)}" stroke="rgba(255,255,255,.8)" stroke-width="1" stroke-linejoin="round"/>`;
        s += `<line x1="${cx - a}" y1="${y0 - vm - g / 2}" x2="${cx + a}" y2="${y0 - vm - g / 2}" stroke="rgba(255,255,255,.5)" stroke-width=".8"/>`;
      }
      if (ctGio.bat()) s += '<path d="M150 50 q10 -6 20 0 t20 0 M140 66 q10 -6 20 0 t20 0" fill="none" stroke="#dfe7eb" stroke-width="1.5" opacity=".8"/>';
      s += `<text x="10" y="24" font-size="${k < 1 ? 26 : 16}" fill="#dfe7eb">${thoat(x.ten)}</text>`;
      s += '</g>';
      return s;
    }

    function veHinh() {
      const hai = !!so;
      const moTa = `Cân carat${hai ? ', hai cân cạnh nhau' : ''}. ${trenCan ? `Đá giác tròn ${soViet(dMm, 2)} mm trên khay.` : 'Khay trống.'}`;
      let s = `<svg viewBox="0 0 340 ${hai ? 120 : 210}" role="img" aria-label="${thoat(moTa)}">`;
      if (hai) s += hinhCan(0, d, 0.5, 2) + hinhCan(1, so!, 0.5, 172);
      else s += hinhCan(0, d, 1, 5);
      s += '</svg>';
      khungHinh.innerHTML = s;
      veMan();
    }

    function veViSao() {
      const sgA = sgCua(d)!;
      const sgB = sgCua(so);
      const yMax = khoiLuong(D_MAX, Math.max(sgA, sgB ?? 0));
      const X = (v: number) => 40 + ((v - D_MIN) / (D_MAX - D_MIN)) * 265;
      const Y = (v: number) => 130 - (v / yMax) * 110;
      const duong = (sg: number) => {
        const p: string[] = [];
        for (let v = D_MIN; v <= D_MAX + 1e-9; v += 0.25) p.push(`${X(v).toFixed(1)},${Y(khoiLuong(v, sg)).toFixed(1)}`);
        return p.join(' ');
      };
      const mA = khoiLuong(dMm, sgA);
      const mB = sgB ? khoiLuong(dMm, sgB) : null;
      const nhan = `Khối lượng theo đường kính. ${d.ten} ${soViet(dMm, 2)} mm khoảng ${soViet(mA, 2)} ct.${so && mB ? ` ${so.ten} cùng cỡ khoảng ${soViet(mB, 2)} ct.` : ''}`;
      let s = `<svg viewBox="0 0 320 168" role="img" aria-label="${thoat(nhan)}">`;
      s += '<line x1="40" y1="130" x2="305" y2="130" stroke="#52646b"/><line x1="40" y1="20" x2="40" y2="130" stroke="#52646b"/>';
      for (let v = 2; v <= 14; v += 2) s += `<line x1="${X(v)}" y1="130" x2="${X(v)}" y2="134" stroke="#52646b"/><text x="${X(v)}" y="146" font-size="10" text-anchor="middle" fill="#52646b">${v}</text>`;
      const buocY = yMax > 40 ? 10 : yMax > 15 ? 5 : 2;
      for (let v = 0; v <= yMax; v += buocY) s += `<line x1="36" y1="${Y(v)}" x2="40" y2="${Y(v)}" stroke="#52646b"/><text x="33" y="${Y(v) + 3}" font-size="10" text-anchor="end" fill="#52646b">${v}</text>`;
      s += '<text x="305" y="162" font-size="10" text-anchor="end" fill="#52646b">đường kính, mm</text><text x="4" y="12" font-size="10" fill="#52646b">carat</text>';
      s += `<polyline points="${duong(sgA)}" fill="none" stroke="#13212a" stroke-width="2"/>`;
      if (sgB) s += `<polyline points="${duong(sgB)}" fill="none" stroke="#13212a" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      s += `<line x1="${X(dMm)}" y1="20" x2="${X(dMm)}" y2="130" stroke="#0e6b5b" stroke-width="1"/>`;
      s += `<circle cx="${X(dMm)}" cy="${Y(mA)}" r="4" fill="${thoat(d.mau)}" stroke="#13212a"/>`;
      if (mB != null) s += `<circle cx="${X(dMm)}" cy="${Y(mB)}" r="4" fill="#fff" stroke="#13212a"/>`;
      s += `<text x="48" y="30" font-size="11" fill="#13212a">${thoat(d.ten)}, tỷ trọng ${soViet(sgA)}: ≈ ${soViet(mA, 2)} ct</text>`;
      if (so && sgB && mB != null) s += `<text x="48" y="45" font-size="11" fill="#13212a">${thoat(so.ten)} (nét đứt), tỷ trọng ${soViet(sgB)}: ≈ ${soViet(mB, 2)} ct</text>`;
      s += '</svg>';
      viSao.innerHTML = s;
      viSao.append(
        tao('p', { class: 'xd-chu-nho', text: 'Giả định giác tròn, sâu 60% đường kính. Khối lượng = thể tích × tỷ trọng.' }),
        tao('p', { class: 'xd-chu-nho', text: '1 ct = 0,2 g = 100 điểm. Carat (ct) là khối lượng đá, karat (K) là độ tinh khiết của vàng.' }),
      );
    }

    function gan(dMoi: DaGame, soMoi: DaGame | null) {
      d = dMoi;
      so = soMoi && sgCua(soMoi) ? soMoi : null;
      soDoc.forEach((s) => s.huy());
      if (!sgCua(d)) {
        chuaCoDuLieu(vung, `Bài chưa ghi tỷ trọng cho ${d.ten}.`);
        return;
      }
      vung.nhin.replaceChildren(nhin);
      vung.num.replaceChildren(num);
      vung.viSao.replaceChildren(viSao);
      tare[1] = Math.abs(tare[0] - KHAY) < 1e-6 ? KHAY : 0;
      datD(dMm);
      veHinh();
      soDoc.forEach((s, i) => s.dat(tong(i) - tare[i], { ms: 0 }));
    }

    gan(d, so);

    return {
      huy() {
        soDoc.forEach((s) => s.huy());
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

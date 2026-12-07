// Tủ dụng cụ phụ (review-san-pham.md 2.7): ngăn kéo 2D dưới giá dụng cụ của bàn thẩm định. Mở dụng cụ Xưởng mà giá
// 6 dụng cụ chưa có (kính quang phổ, kính lọc Chelsea, cân thuỷ tĩnh) với mẫu của ca, qua napDungCu (src/xuong/nap.ts,
// tải lười cùng module dụng cụ).
// Không lộ tên: dụng cụ nhận bản sao mẫu đã che (tu-phu-thuan.ts daChoTuPhu); vùng "Vì sao" của Xưởng (có khoảng số bài
// ghi, tên đá) không gắn vào trang; khối "Xem trích từ bài" và link tới trang đá ẩn bằng CSS (ban-tham-dinh.css, .tp).
// Ghi sổ: khung theo dõi đo của Xưởng (taoTheoDoiDo + khaiDo của dụng cụ) chỉ gọi ghi khi người dùng đã thật đo; mỗi
// dụng cụ một dòng, đo lại thì thay. Không chấm điểm, không gạch nghi vấn (luật V15). Mẫu không có dữ liệu: báo trung
// tính như giá chính, không mở dụng cụ.
import { tao } from '../do-vui';
import type { DaGame, DuLieuGame } from '../kiem-dinh';
import { taoTheoDoiDo, type DuLieuXuong, type NguCanhXuong, type PhienDungCu } from '../../xuong/hop-dong.ts';
import { SU_KIEN_THAY } from '../../xuong/khung.ts';
import { MA_TU_PHU, coKetQuaTuPhu, daChoTuPhu, dongSoPhu, laMaTuPhu, taoCheTenDa, tenTuPhu, type MaTuPhu } from './tu-phu-thuan.ts';

export const KHONG_KET_QUA = 'Dụng cụ này không cho kết quả với mẫu.';

export type TuPhu = {
  el: HTMLDetailsElement;
  /** Mẫu mới (ca mới): cất dụng cụ đang mở. null = ẩn tủ (ca tập). */
  datMau(da: DaGame | null): void;
  /** Dụng cụ đã có dòng trong sổ (dấu "đã ghi" trên nút). */
  danhDauGhi(ma: MaTuPhu, co: boolean): void;
  cat(): void;
};

export function taoTuPhu(o: {
  dl: DuLieuGame;
  /** Ghi một dòng sổ cho dụng cụ; trả false khi mẫu đã kết luận (không ghi nữa). */
  ghi(ma: MaTuPhu, dong: string): boolean;
  bao(chu: string): void;
}): TuPhu {
  const che = taoCheTenDa(o.dl.da);
  const duLieu: DuLieuXuong = {
    phienBan: o.dl.phienBan, taoLuc: o.dl.taoLuc, dungCu: o.dl.dungCu, da: o.dl.da,
    theoSlug: new Map(o.dl.da.map((d): [string, DaGame] => [d.slug, d])), dayDu: false,
  };

  const el = tao('details', { class: 'tp', 'data-tu-phu': '' });
  const tom = tao('summary', {},
    tao('span', { class: 'tp-ten' }, 'Tủ dụng cụ phụ'),
    tao('span', { class: 'tp-phu' }, 'Không tính điểm. Kết quả vẫn ghi vào sổ.'));
  const gia = tao('ul', { class: 'tp-gia' });
  const nut = new Map<MaTuPhu, HTMLButtonElement>();
  for (const ma of MA_TU_PHU) {
    const b = tao('button', { type: 'button', class: 'bt-dc tp-dc', 'data-tp': ma, 'aria-pressed': 'false' },
      tenTuPhu(ma), tao('span', { class: 'bt-dc-ghi', hidden: '' }, 'đã ghi'));
    nut.set(ma, b);
    gia.append(tao('li', {}, b));
  }
  const tenDc = tao('h3', { class: 'tp-ten-dc' });
  const nutCat = tao('button', { type: 'button', class: 'tp-cat' }, 'Cất vào tủ');
  const thay = tao('p', { class: 'tp-thay', 'aria-live': 'polite' });
  const nhin = tao('div', { class: 'tp-nhin' });
  const num = tao('div', { class: 'tp-num' });
  const mo = tao('div', { class: 'tp-mo', hidden: '' },
    tao('div', { class: 'tp-dau' }, tenDc, nutCat), thay, tao('div', { class: 'tp-vung' }, nhin, num));
  el.append(tom, tao('div', { class: 'tp-noi' }, gia, mo));

  let mau: DaGame | null = null;
  let daChe: DaGame | null = null;
  let dang: MaTuPhu | null = null;
  let phien: PhienDungCu | null = null;
  let huyTheoDoi: (() => void) | null = null;
  let luot = 0;

  // Dòng "Bạn đang thấy" của dụng cụ (khung.ts baoThay phát sự kiện trên vùng nhìn).
  nhin.addEventListener(SU_KIEN_THAY, (e) => {
    const chu = (e as CustomEvent<string>).detail;
    if (typeof chu === 'string') thay.textContent = chu;
  });

  function capNhatNut() {
    for (const [ma, b] of nut) b.setAttribute('aria-pressed', String(ma === dang));
  }

  function cat() {
    luot++;
    huyTheoDoi?.();
    huyTheoDoi = null;
    try { phien?.huy(); } catch { /* dụng cụ lỗi khi gỡ không chặn bàn */ }
    phien = null;
    dang = null;
    nhin.replaceChildren();
    num.replaceChildren();
    thay.textContent = '';
    mo.hidden = true;
    capNhatNut();
  }

  async function moDungCu(ma: MaTuPhu) {
    if (!daChe) return;
    if (dang === ma) { cat(); nut.get(ma)?.focus(); return; }
    cat();
    const lan = ++luot;
    dang = ma;
    capNhatNut();
    mo.hidden = false;
    tenDc.textContent = tenTuPhu(ma);
    if (!coKetQuaTuPhu(ma, daChe)) {
      nhin.replaceChildren(tao('p', { class: 'tp-trong' }, KHONG_KET_QUA));
      o.bao(KHONG_KET_QUA);
      return;
    }
    nhin.replaceChildren(tao('p', { class: 'tp-trong' }, 'Đang lấy dụng cụ…'));
    try {
      const { napDungCu } = await import('../../xuong/nap.ts');
      const dc = await napDungCu(ma);
      if (lan !== luot) return;
      if (!dc) throw new Error('thiếu dụng cụ');
      nhin.replaceChildren();
      const theoDoi = dc.khaiDo ? taoTheoDoiDo(dc.khaiDo, (t) => ghiDong(ma, t)) : null;
      huyTheoDoi = () => theoDoi?.huy();
      const nc: NguCanhXuong = {
        da: daChe, so: null, duLieu,
        baoTrangThai: (t, tomTat) => theoDoi?.bao(t, tomTat),
        // Dụng cụ chưa khai khaiDo: ghi thẳng (như khung Xưởng).
        ghiDo: (t) => { if (!theoDoi) ghiDong(ma, t); },
        doiDa: () => { /* trong ca chỉ có một mẫu */ },
        baoSoDoc: () => { /* không có link tra số trong ca: số người chơi tự đọc nằm trong sổ */ },
      };
      // Vùng "Vì sao" không gắn vào trang: ở Xưởng nó có khoảng số bài ghi và tên đá.
      const p = await dc.gan({ nhin, num, viSao: document.createElement('div') }, nc);
      if (lan !== luot) { try { p.huy(); } catch { /* bỏ qua */ } return; }
      phien = p;
      o.bao(`Đã lấy ${tenTuPhu(ma).toLocaleLowerCase('vi')} ra khỏi tủ.`);
    } catch {
      if (lan !== luot) return;
      nhin.replaceChildren(tao('p', { class: 'tp-trong' }, 'Không lấy được dụng cụ. Bấm lại tên dụng cụ để thử lại.'));
      dang = null;
      capNhatNut();
    }
  }

  function ghiDong(ma: MaTuPhu, t: string) {
    if (dang !== ma) return;
    o.ghi(ma, dongSoPhu(ma, t));
  }

  gia.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tp]');
    const ma = b?.dataset.tp;
    if (ma && laMaTuPhu(ma)) void moDungCu(ma);
  });
  nutCat.addEventListener('click', () => {
    const ma = dang;
    cat();
    if (ma) { nut.get(ma)?.focus(); o.bao(`Đã cất ${tenTuPhu(ma).toLocaleLowerCase('vi')}.`); }
  });
  // Đóng ngăn kéo thì cất dụng cụ (gỡ sự kiện, renderer).
  el.addEventListener('toggle', () => { if (!el.open) cat(); });

  return {
    el,
    datMau(da) {
      cat();
      for (const b of nut.values()) b.querySelector<HTMLElement>('.bt-dc-ghi')!.hidden = true;
      mau = da;
      daChe = mau ? daChoTuPhu(mau, che) : null;
      el.hidden = !mau;
    },
    danhDauGhi(ma, co) {
      const g = nut.get(ma)?.querySelector<HTMLElement>('.bt-dc-ghi');
      if (g) g.hidden = !co;
    },
    cat,
  };
}

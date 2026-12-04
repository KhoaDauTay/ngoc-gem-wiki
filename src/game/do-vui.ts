// Khung chạy chung cho ba chế độ trắc nghiệm (thật/giả, thuật ngữ, nguồn gốc).
// Vanilla TS, dựng DOM bằng textContent (không innerHTML với dữ liệu).
import { PHIEN_BAN, type DuLieuGame } from './kiem-dinh';
import { ghiNhan, docTienDo, docPhimSo, ghiPhimSo, type CheDo, type TienDo } from './luu';
import type { Cau } from './cau-hoi';

export const $ = <T extends HTMLElement>(sel: string, goc: ParentNode = document) => goc.querySelector<T>(sel)!;
export function tao<K extends keyof HTMLElementTagNameMap>(the: K, thuocTinh: Record<string, string> = {}, ...con: (Node | string)[]) {
  const el = document.createElement(the);
  for (const [k, v] of Object.entries(thuocTinh)) el.setAttribute(k, v);
  el.append(...con);
  return el;
}

/** Tải du-lieu.json; lỗi thì ghi vào ô [data-dang-tai] và trả null. */
export async function taiDuLieu(goc: HTMLElement): Promise<DuLieuGame | null> {
  const dangTai = $('[data-dang-tai]', goc);
  try {
    const r = await fetch(goc.dataset.duLieu!);
    if (!r.ok) throw new Error(String(r.status));
    const dl: DuLieuGame = await r.json();
    if (dl.phienBan !== PHIEN_BAN) {
      dangTai.textContent = 'Trang vừa cập nhật. Tải lại để chơi tiếp.';
      return null;
    }
    return dl;
  } catch {
    dangTai.textContent = 'Không tải được dữ liệu. Kiểm tra kết nối rồi tải lại trang.';
    return null;
  }
}

/** Điểm mỗi câu đúng: 10, cộng thưởng chuỗi (1 điểm mỗi câu đúng liên tiếp trước đó, tối đa 10). */
export const diemCau = (chuoiTruoc: number) => 10 + Math.min(chuoiTruoc, 10);

export function veBangDiem(el: HTMLElement, td: TienDo) {
  el.replaceChildren(
    tao('span', { class: 'visually-hidden' }, 'Tiến độ: '),
    tao('span', {}, `Điểm ${td.diem}`),
    tao('span', {}, `Đúng ${td.dung}/${td.tong}`),
    tao('span', {}, `Chuỗi ${td.chuoi}`),
  );
  // Kỷ lục chuỗi chỉ hiện ở trang chọn chế độ, không chiếm chỗ lúc chơi.
}

// Một hộp đang mở (dialog, popover, định nghĩa thuật ngữ .tu): phím số thuộc về hộp đó, không chuyển nghi vấn.
function dangMoHop(dich: EventTarget | null) {
  if (dich instanceof Element && dich.closest('dialog, [role="dialog"], [popover], .tu')) return true;
  if (document.querySelector('dialog[open]')) return true;
  try {
    return !!document.querySelector(':popover-open');
  } catch {
    return false;
  }
}

/**
 * Phím số 1–toiDa: đưa tiêu điểm tới nút [data-so] tương ứng trong ds (không tự chọn, tránh bấm nhầm).
 * Tắt được bằng ô [data-phim-so] (WCAG 2.1.4), có lưu. Nghe trên cả trang, KHÔNG thu hẹp về khu chơi:
 * sau khi mở ca/câu mới, tiêu điểm có thể đang ở body. Bỏ qua khi đang gõ vào ô nhập hoặc đang mở hộp.
 */
export function ganPhimSo(goc: HTMLElement, khu: HTMLElement, ds: HTMLElement, toiDa: number) {
  const o = goc.querySelector<HTMLInputElement>('[data-phim-so]');
  const goiY = goc.querySelectorAll<HTMLElement>('[data-goi-y-phim]');
  const ve = (bat: boolean) => goiY.forEach((g) => (g.hidden = !bat));
  const bat = () => (o ? o.checked : docPhimSo());
  if (o) {
    o.checked = docPhimSo();
    o.addEventListener('change', () => {
      ghiPhimSo(o.checked);
      ve(o.checked);
    });
  }
  ve(bat());
  const mau = new RegExp(`^[1-${toiDa}]$`);
  document.addEventListener('keydown', (e) => {
    if (!bat() || e.altKey || e.ctrlKey || e.metaKey || khu.hidden || !mau.test(e.key)) return;
    const dich = e.target;
    if (dich instanceof HTMLElement && dich.closest('input, textarea, select, [contenteditable]')) return;
    if (dangMoHop(dich)) return;
    const nut = ds.querySelector<HTMLElement>(`[data-so="${e.key}"]`);
    if (nut) {
      e.preventDefault();
      nut.focus();
    }
  });
}

export type TuyChonDoVui = {
  cheDo: CheDo;
  taoCau: (dl: DuLieuGame, rand: () => number, boQua?: string) => Cau | null;
  /** Gọi sau khi trả lời (chế độ bản đồ dùng để hiện chấm). */
  sauTraLoi?: (cau: Cau | null) => void;
};

export async function khoiDongDoVui(goc: HTMLElement, tc: TuyChonDoVui) {
  const dl = await taiDuLieu(goc);
  if (!dl) return;
  const thongBao = $('[data-thong-bao]', goc);
  const bao = (chu: string) => {
    thongBao.textContent = '';
    setTimeout(() => (thongBao.textContent = chu), 60);
  };
  const khu = $('[data-khu-choi]', goc);
  const tieuDe = $('[data-hoi]', goc);
  const trichEl = $('[data-trich]', goc);
  const dsEl = $<HTMLOListElement>('[data-lua-chon]', goc);
  const phanHoi = $('[data-phan-hoi]', goc);
  const diemEl = $('[data-bang-diem]', goc);
  const soCauEl = $('[data-so-cau]', goc);
  const ganDay: string[] = [];
  let soCau = 0;
  let cau: Cau | null = null;
  let xong = false;

  veBangDiem(diemEl, docTienDo(tc.cheDo));

  function cauMoi() {
    let c: Cau | null = null;
    for (let i = 0; i < 15; i++) {
      c = tc.taoCau(dl!, Math.random, ganDay.at(-1));
      if (c && !ganDay.includes(c.id)) break;
    }
    if (!c) {
      $('[data-dang-tai]', goc).textContent = 'Chưa đủ dữ liệu để tạo câu hỏi.';
      return;
    }
    cau = c;
    ganDay.push(c.id);
    if (ganDay.length > 12) ganDay.shift();
    soCau++;
    xong = false;
    soCauEl.textContent = String(soCau);
    tieuDe.textContent = c.hoi;
    trichEl.replaceChildren(...(c.trich ?? []).map((t) => tao('p', {}, t)));
    trichEl.hidden = !c.trich?.length;
    phanHoi.hidden = true;
    phanHoi.replaceChildren();
    dsEl.replaceChildren(
      ...c.luaChon.map((lc, i) => {
        const nut = tao('button', { type: 'button', class: 'pkd-nut pkd-chon', 'data-so': String(i + 1), 'data-ma': lc.ma },
          tao('span', { class: 'pkd-so', 'aria-hidden': 'true' }, String(i + 1)),
          tao('span', { class: 'pkd-chu-chon' }, lc.chu));
        nut.addEventListener('click', () => traLoi(lc.ma));
        return tao('li', {}, nut);
      }),
    );
    $('[data-dang-tai]', goc).hidden = true;
    khu.hidden = false;
    tc.sauTraLoi?.(null);
  }

  function traLoi(ma: string) {
    if (xong || !cau) return;
    xong = true;
    const dung = ma === cau.dung;
    const truoc = docTienDo(tc.cheDo);
    const cong = dung ? diemCau(truoc.chuoi) : 0;
    const td = ghiNhan(tc.cheDo, dung, cong);
    veBangDiem(diemEl, td);
    const tenDung = cau.luaChon.find((x) => x.ma === cau!.dung)!.chu;
    for (const nut of dsEl.querySelectorAll<HTMLButtonElement>('button')) {
      nut.setAttribute('aria-disabled', 'true');
      const m = nut.dataset.ma;
      const li = nut.parentElement!;
      if (m === cau.dung) {
        li.classList.add('pkd-dung');
        nut.append(tao('span', { class: 'pkd-ghi' }, 'Đáp án đúng'));
      } else if (m === ma) {
        li.classList.add('pkd-sai');
        nut.append(tao('span', { class: 'pkd-ghi' }, 'Bạn chọn'));
      }
    }
    // Kết quả gọn một dòng ("Đúng: X (+12, chuỗi 3)"), rồi một câu giải thích; đoạn trích gốc gập trong "Trích bài".
    // Điểm để trong ngoặc: đáp án nơi chốn có dấu phẩy ("Goshen, Hoa Kỳ") nên không nối điểm bằng dấu phẩy.
    const h = tao('h3', { tabindex: '-1' }, dung
      ? `Đúng: ${tenDung} (+${cong}${td.chuoi > 1 ? `, chuỗi ${td.chuoi}` : ''})`
      : `Chưa đúng. Đáp án: ${tenDung}`);
    const khoi = tao('div', { class: 'pkd-ket' }, h);
    for (const d of cau.giaiThich.dong) khoi.append(tao('p', {}, d));
    if (cau.giaiThich.trich) {
      khoi.append(tao('details', { class: 'pkd-trich-bai' }, tao('summary', {}, 'Trích bài'),
        tao('blockquote', {}, tao('p', {}, cau.giaiThich.trich.chu))));
    }
    const tiep = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, 'Câu tiếp');
    tiep.addEventListener('click', () => {
      cauMoi();
      tieuDe.focus();
    });
    const hang = tao('p', { class: 'pkd-hang' });
    for (const l of cau.giaiThich.lienKet) hang.append(tao('a', { href: l.href, class: 'pkd-lien' }, l.chu));
    hang.append(tiep);
    khoi.append(hang);
    phanHoi.replaceChildren(khoi);
    phanHoi.hidden = false;
    tc.sauTraLoi?.(cau);
    h.focus();
    bao(`${h.textContent}. ${cau.giaiThich.dong.join(' ')}`);
  }

  ganPhimSo(goc, khu, dsEl, 9);

  cauMoi();
}

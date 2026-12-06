// Khung chạy chung cho ba chế độ trắc nghiệm (thật/giả, thuật ngữ, nguồn gốc).
// Vanilla TS, dựng DOM bằng textContent (không innerHTML với dữ liệu).
import { PHIEN_BAN, type DuLieuGame } from './kiem-dinh';
import { ghiNhan, docPhimSo, ghiPhimSo, ghiBanGhi, type CheDo, type LoaiTro, type TienDo } from './luu';
import { URL_SO_MAU } from './lien-ket-url';
import type { Cau } from './cau-hoi';

export const $ = <T extends HTMLElement>(sel: string, goc: ParentNode = document) => goc.querySelector<T>(sel)!;
export function tao<K extends keyof HTMLElementTagNameMap>(the: K, thuocTinh: Record<string, string> = {}, ...con: (Node | string)[]) {
  const el = document.createElement(the);
  for (const [k, v] of Object.entries(thuocTinh)) el.setAttribute(k, v);
  el.append(...con);
  return el;
}

/** Tải file dữ liệu ở data-du-lieu (mỗi chế độ một file, P3); lỗi thì ghi vào ô [data-dang-tai] và trả null. */
export async function taiDuLieu<T extends { phienBan: number } = DuLieuGame>(goc: HTMLElement): Promise<T | null> {
  const dangTai = $('[data-dang-tai]', goc);
  try {
    const r = await fetch(goc.dataset.duLieu!);
    if (!r.ok) throw new Error(String(r.status));
    const dl: T = await r.json();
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

export function veBangDiem(el: HTMLElement, td: Pick<TienDo, 'diem' | 'dung' | 'tong' | 'chuoi'>) {
  el.replaceChildren(
    tao('span', { class: 'visually-hidden' }, 'Tiến độ: '),
    // Nhãn và số tách riêng; số có bề rộng tối thiểu (CSS) để bảng không xê dịch khi số thêm chữ số (L9).
    tao('span', {}, 'Điểm ', tao('b', { class: 'pkd-so-diem' }, String(td.diem))),
    tao('span', {}, 'Đúng ', tao('b', { class: 'pkd-so-dung' }, `${td.dung}/${td.tong}`)),
    tao('span', {}, 'Chuỗi ', tao('b', { class: 'pkd-so-chuoi' }, String(td.chuoi))),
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

/** Số câu một lượt (U21): hết lượt thì tổng kết, không chạy vô tận. */
export const SO_CAU_LUOT = 10;

/** Chế độ câu hỏi → mã trò trong lịch sử chung (luu.ts). */
const TRO_CUA: Partial<Record<CheDo, LoaiTro>> = { thatGia: 'that-gia', thuatNgu: 'thuat-ngu', nguonGoc: 'nguon-goc' };

/** Slug đá trong một câu, để lọc lịch sử theo đá. Câu thuật ngữ không có đá. */
function daTrongCau(c: Cau): string | null {
  const [loai, a, b] = c.id.split(':');
  if (loai === 'tg') return a || null; // tg:<slug đá>:<tên mục>
  if (loai === 'ng' && a === 'da') return b || null; // ng:da:<slug đá>
  if (loai === 'ng' && a === 'noi') return c.dung || null; // ng:noi:<nơi>, đáp án là slug đá
  return null;
}

export type TuyChonDoVui<T> = {
  cheDo: CheDo;
  taoCau: (dl: T, rand: () => number, boQua?: string) => Cau | null;
  /** Gọi sau khi trả lời (chế độ bản đồ dùng để hiện chấm). */
  sauTraLoi?: (cau: Cau | null) => void;
};

export async function khoiDongDoVui<T extends { phienBan: number }>(goc: HTMLElement, tc: TuyChonDoVui<T>) {
  const dl = await taiDuLieu<T>(goc);
  if (!dl) return;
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
  // Bảng điểm chỉ tính lượt đang chơi (U21); tổng cộng dồn vẫn ghi vào localStorage cho trang chọn chế độ.
  let luot = { diem: 0, dung: 0, tong: 0, chuoi: 0 };
  // Lịch sử chung: một lượt = một dòng, tạo khi trả lời câu đầu và cập nhật sau mỗi câu.
  const tro = TRO_CUA[tc.cheDo];
  let idLuot: string | undefined;
  let daLuot: string[] = [];

  veBangDiem(diemEl, luot);

  const oPhim = goc.querySelector<HTMLInputElement>('[data-phim-so]');
  const veGoiYPhim = (coCau: boolean) => {
    const bat = coCau && (oPhim ? oPhim.checked : docPhimSo());
    goc.querySelectorAll<HTMLElement>('[data-goi-y-phim]').forEach((g) => (g.hidden = !bat));
  };

  function ghiLuot(hetLuot: boolean) {
    if (!tro) return;
    idLuot = ghiBanGhi({
      id: idLuot, tro,
      ket: hetLuot ? 'xong' : 'do',
      tom: hetLuot ? `${luot.dung}/${luot.tong} đúng` : `Dừng ở câu ${luot.tong}/${SO_CAU_LUOT}, đúng ${luot.dung}`,
      diem: luot.diem,
      ...(daLuot.length ? { daKhac: daLuot } : {}),
      moLai: location.pathname,
    });
  }

  function luotMoi() {
    luot = { diem: 0, dung: 0, tong: 0, chuoi: 0 };
    idLuot = undefined;
    daLuot = [];
    soCau = 0;
    veBangDiem(diemEl, luot);
    cauMoi();
    tieuDe.focus();
  }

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
    soCauEl.parentElement!.hidden = false;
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
    veGoiYPhim(true);
    tc.sauTraLoi?.(null);
  }

  function traLoi(ma: string) {
    if (xong || !cau) return;
    xong = true;
    const dung = ma === cau.dung;
    const cong = dung ? diemCau(luot.chuoi) : 0;
    ghiNhan(tc.cheDo, dung, cong);
    luot = { diem: luot.diem + cong, dung: luot.dung + (dung ? 1 : 0), tong: luot.tong + 1, chuoi: dung ? luot.chuoi + 1 : 0 };
    const td = luot;
    veBangDiem(diemEl, luot);
    const hetLuot = soCau >= SO_CAU_LUOT;
    const da = daTrongCau(cau);
    if (da && !daLuot.includes(da)) daLuot = [...daLuot, da].slice(-10);
    ghiLuot(hetLuot);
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
    const h = tao('h3', { tabindex: '-1', id: 'pkd-ket-qua' }, dung
      ? `Đúng: ${tenDung} (+${cong}${td.chuoi > 1 ? `, chuỗi ${td.chuoi}` : ''})`
      : `Chưa đúng. Đáp án: ${tenDung}`);
    const khoi = tao('div', { class: 'pkd-ket' }, h);
    for (const d of cau.giaiThich.dong) khoi.append(tao('p', {}, d));
    if (cau.giaiThich.trich) {
      khoi.append(tao('details', { class: 'pkd-trich-bai' }, tao('summary', {}, 'Trích bài'),
        tao('blockquote', {}, tao('p', {}, cau.giaiThich.trich.chu))));
    }
    const tiep = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh', 'aria-describedby': h.id }, hetLuot ? 'Xem kết quả lượt' : 'Câu tiếp');
    tiep.addEventListener('click', () => {
      if (hetLuot) return tongKet();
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
    // A16 + L16: tiêu điểm tới nút "Câu tiếp" (Enter sang câu luôn); nút trỏ aria-describedby tới dòng kết quả
    // nên trình đọc màn hình đọc kết quả một lần, không báo thêm qua vùng live.
    tiep.focus();
  }

  /** Hết lượt: một dòng kết quả, nút chơi lượt mới, link về Phòng kiểm định. */
  function tongKet() {
    cau = null;
    xong = true;
    tieuDe.textContent = `Hết lượt: đúng ${luot.dung}/${luot.tong}, ${luot.diem} điểm`;
    trichEl.hidden = true;
    soCauEl.parentElement!.hidden = true;
    // Hết lượt không còn lựa chọn: ẩn gợi ý phím số (câu mới hiện lại theo tuỳ chọn).
    veGoiYPhim(false);
    dsEl.replaceChildren();
    tc.sauTraLoi?.(null);
    const lai = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, 'Chơi lượt mới');
    lai.addEventListener('click', luotMoi);
    phanHoi.replaceChildren(tao('div', { class: 'pkd-ket' },
      tao('p', { class: 'pkd-hang' }, lai, tao('a', { href: URL_SO_MAU, class: 'pkd-lien' }, 'Lịch sử'),
      tao('a', { href: '/phong-kiem-dinh/', class: 'pkd-lien' }, 'Về Phòng kiểm định'))));
    phanHoi.hidden = false;
    tieuDe.focus();
  }

  ganPhimSo(goc, khu, dsEl, 9);

  cauMoi();
}

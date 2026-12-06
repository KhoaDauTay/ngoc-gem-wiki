// Khung trang Xưởng (phía trình duyệt): URL ?da=&so=, ô chọn đá tìm không dấu, "So với…", ghi Lịch sử,
// dòng "Bạn đang thấy". Không import three.js, không import dữ liệu game: trang đưa sẵn danh sách đá gọn.
import { docSo, ghiDoXuong, type BanGhi } from '../game/luu.ts';
import type { MaXuong } from './hop-dong.ts';

/** Một đá trong ô chọn: chỉ những gì cần để vẽ chip (trang dựng lúc build từ DaGame). */
export type DaChon = { slug: string; ten: string; mau: string; deNham?: string[] };

export const URL_XUONG = '/phong-kiem-dinh/xuong/';
export const urlXuong = (ma: MaXuong, da?: string | null, so?: string | null) => {
  const q = new URLSearchParams();
  if (da) q.set('da', da);
  if (so) q.set('so', so);
  const s = q.toString();
  return `${URL_XUONG}${ma}/${s ? `?${s}` : ''}`;
};

// ---------- URL ----------
export function docUrl(): { da: string | null; so: string | null } {
  const q = new URLSearchParams(location.search);
  return { da: q.get('da'), so: q.get('so') };
}

/** Ghi ?da=&so= mà không thêm mục lịch sử trình duyệt (đổi đá liên tục không làm đầy nút Quay lại). */
export function ghiUrl(da: string | null, so: string | null) {
  const u = new URL(location.href);
  if (da) u.searchParams.set('da', da); else u.searchParams.delete('da');
  if (so) u.searchParams.set('so', so); else u.searchParams.delete('so');
  history.replaceState(history.state, '', u.pathname + u.search + u.hash);
}

// ---------- Tìm không dấu ----------
export const boDau = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();

/** Lọc theo tên hoặc slug, không phân biệt dấu; khớp đầu từ xếp trước. */
export function locDa(ds: DaChon[], q: string): DaChon[] {
  const k = boDau(q);
  if (!k) return ds;
  const diem = (d: DaChon) => {
    const t = boDau(d.ten);
    if (t.startsWith(k)) return 0;
    if (t.split(/\s+/).some((w) => w.startsWith(k))) return 1;
    if (t.includes(k) || d.slug.includes(k.replace(/\s+/g, '-'))) return 2;
    return -1;
  };
  return ds.map((d) => [d, diem(d)] as const).filter(([, s]) => s >= 0).sort((a, b) => a[1] - b[1]).map(([d]) => d);
}

// ---------- Ô chọn đá ----------
export type OChonDa = {
  chon(slug: string | null): void;
  /** Đá gợi ý xếp đầu khi ô tìm trống (vd. deNham của đá đang đặt). */
  goiY(slugs: string[]): void;
  /** Đá bị khoá (vd. đá đang đặt khi chọn "So với…"). */
  khoa(slugs: string[]): void;
  focus(): void;
};

/**
 * Dựng ô tìm + hàng chip trong `goc`. Mỗi chip là nút thật (aria-pressed), ≥ 44px.
 * `nhan` là nhãn đọc màn hình của ô tìm.
 */
export function ganOChonDa(
  goc: HTMLElement,
  ds: DaChon[],
  opt: { nhan: string; dangChon?: string | null; khiChon(slug: string): void; toiDa?: number },
): OChonDa {
  const id = `xg-tim-${Math.random().toString(36).slice(2, 7)}`;
  goc.classList.add('xg-chon');
  goc.innerHTML = '';
  const nhan = document.createElement('label');
  nhan.className = 'xg-an';
  nhan.htmlFor = id;
  nhan.textContent = opt.nhan;
  const o = document.createElement('input');
  o.type = 'search';
  o.id = id;
  o.className = 'xg-tim';
  o.placeholder = 'Tìm đá';
  o.autocomplete = 'off';
  o.spellcheck = false;
  o.enterKeyHint = 'done';
  const dsEl = document.createElement('ul');
  dsEl.className = 'xg-chip-ds';
  dsEl.id = `${id}-ds`;
  o.setAttribute('aria-controls', dsEl.id);
  const trong = document.createElement('p');
  trong.className = 'xg-trong';
  trong.hidden = true;
  trong.textContent = 'Không có đá nào khớp.';
  goc.append(nhan, o, dsEl, trong);

  let dangChon = opt.dangChon ?? null;
  let goiY: string[] = [];
  let khoa = new Set<string>();
  const toiDa = opt.toiDa ?? 200;

  function ve() {
    const q = o.value;
    let kq = locDa(ds, q);
    if (!boDau(q) && goiY.length) {
      const g = new Set(goiY);
      kq = [...kq.filter((d) => g.has(d.slug)), ...kq.filter((d) => !g.has(d.slug))];
    }
    // Đá đang chọn luôn có mặt ở đầu khi ô tìm trống.
    if (!boDau(q) && dangChon) {
      const d = kq.find((x) => x.slug === dangChon);
      if (d) kq = [d, ...kq.filter((x) => x !== d)];
    }
    kq = kq.slice(0, toiDa);
    dsEl.replaceChildren(...kq.map((d) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'xg-chip';
      b.dataset.slug = d.slug;
      b.style.setProperty('--gem', d.mau);
      b.setAttribute('aria-pressed', String(d.slug === dangChon));
      if (khoa.has(d.slug)) b.disabled = true;
      const img = document.createElement('img');
      img.src = `/icon-da/${d.slug}-nho.svg`;
      img.alt = '';
      img.width = 24;
      img.height = 24;
      img.loading = 'lazy';
      img.decoding = 'async';
      const t = document.createElement('span');
      t.textContent = d.ten;
      b.append(img, t);
      li.append(b);
      return li;
    }));
    trong.hidden = kq.length > 0;
  }

  dsEl.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-slug]');
    if (!b || b.disabled) return;
    const s = b.dataset.slug!;
    dangChon = s;
    for (const x of dsEl.querySelectorAll<HTMLButtonElement>('button[data-slug]')) x.setAttribute('aria-pressed', String(x === b));
    opt.khiChon(s);
  });
  o.addEventListener('input', ve);
  // Enter trong ô tìm = chọn đá đầu tiên khớp.
  o.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const b = dsEl.querySelector<HTMLButtonElement>('button[data-slug]:not(:disabled)');
    if (b) { e.preventDefault(); b.click(); }
  });
  ve();

  return {
    chon(s) { dangChon = s; ve(); },
    goiY(s) { goiY = s; ve(); },
    khoa(s) { khoa = new Set(s); ve(); },
    focus() { o.focus(); },
  };
}

// ---------- Lịch sử ----------
/**
 * Ghi một lần đo của Xưởng vào Lịch sử chung qua ghiDoXuong (luu.ts): cùng dụng cụ + cùng đá trong 30 phút gộp một dòng.
 * `tom` = kết quả đo cuối do dụng cụ đưa ("n 1,762–1,770"); trang Lịch sử tự hiện tên dụng cụ từ rieng.dungCu.
 */
export function ghiLichSuXuong(ma: MaXuong, da: string, so: string | null | undefined, tom: string): string {
  return ghiDoXuong({ tro: 'xuong', dungCu: ma, da, tom: tom.slice(0, 200), moLai: urlXuong(ma, da, so) });
}

/** Các lần dùng Xưởng gần nhất, mới trước. */
export function ganDayXuong(n = 3): BanGhi[] {
  return docSo().filter((b) => b.tro === 'xuong').slice(-n).reverse();
}

const rtf = typeof Intl !== 'undefined' ? new Intl.RelativeTimeFormat('vi', { numeric: 'auto' }) : null;
/** "2 phút trước", "hôm qua"… */
export function luc(ms: number, bay = Date.now()): string {
  const giay = Math.round((ms - bay) / 1000);
  const buoc: [number, Intl.RelativeTimeFormatUnit][] = [[60, 'second'], [3600, 'minute'], [86400, 'hour'], [604800, 'day']];
  if (!rtf) return new Date(ms).toLocaleString('vi');
  if (Math.abs(giay) < 45) return 'vừa xong';
  for (let i = 1; i < buoc.length; i++) {
    if (Math.abs(giay) < buoc[i][0]) return rtf.format(Math.round(giay / buoc[i - 1][0]), buoc[i][1]);
  }
  return rtf.format(Math.round(giay / 86400), 'day');
}

// ---------- "Bạn đang thấy" ----------
/** Tên sự kiện dụng cụ phát trên vung.nhin để trang cập nhật dòng "Bạn đang thấy" (aria-live). */
export const SU_KIEN_THAY = 'xuong:thay';

/**
 * Dụng cụ gọi khi điều nhìn thấy đổi bậc ("Đá tối" → "Đá sáng lên"), không gọi mỗi độ.
 * Trang nghe sự kiện trên vùng nhìn và ghi vào dòng aria-live.
 */
export function baoThay(nhin: HTMLElement, chu: string) {
  nhin.dispatchEvent(new CustomEvent(SU_KIEN_THAY, { detail: chu, bubbles: true }));
}

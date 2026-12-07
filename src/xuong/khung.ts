// Khung trang Xưởng (phía trình duyệt): URL ?da=&so=, ô chọn đá tìm không dấu, "So với…", ghi Lịch sử,
// dòng "Bạn đang thấy". Không import three.js, không import dữ liệu game: trang đưa sẵn danh sách đá gọn.
import { docSo, ghiDoXuong, type BanGhi } from '../game/luu.ts';
import type { MaXuong, SoDoc } from './hop-dong.ts';
import { tenHaiDong } from '../ten-da.ts';

/** Một đá trong ô chọn: chỉ những gì cần để vẽ chip (trang dựng lúc build từ DaGame). */
export type DaChon = { slug: string; ten: string; mau: string; deNham?: string[]; /** v8 GD-3: tên Việt, dòng nhỏ dưới tên. */ tenViet?: string };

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

/** Lọc theo tên, tên Việt hoặc slug, không phân biệt dấu; khớp đầu từ xếp trước. */
export function locDa(ds: DaChon[], q: string): DaChon[] {
  const k = boDau(q);
  if (!k) return ds;
  const diemTen = (ten: string) => {
    const t = boDau(ten);
    if (t.startsWith(k)) return 0;
    if (t.split(/\s+/).some((w) => w.startsWith(k))) return 1;
    if (t.includes(k)) return 2;
    return -1;
  };
  const diem = (d: DaChon) => {
    const ds_ = [d.ten, d.tenViet].filter((t): t is string => !!t).map(diemTen).filter((x) => x >= 0);
    if (ds_.length) return Math.min(...ds_);
    return d.slug.includes(k.replace(/\s+/g, '-')) ? 2 : -1;
  };
  return ds.map((d) => [d, diem(d)] as const).filter(([, s]) => s >= 0).sort((a, b) => a[1] - b[1]).map(([d]) => d);
}

// ---------- Ô chọn đá ----------
/**
 * v8 GD-3: tên trong chip; có tên Việt thì thêm dòng nhỏ bên dưới. Kiểu đặt thẳng trên phần tử để mọi trang dùng ô chọn
 * (dụng cụ, hai bàn) không phải sửa xuong.css; màu chữ kế thừa nên chip đang chọn (nền tối) vẫn đủ tương phản.
 */
export function tenChip(d: Pick<DaChon, 'ten' | 'tenViet'>): HTMLSpanElement {
  const t = document.createElement('span');
  const ten = tenHaiDong(d);
  if (!ten.phu) {
    t.textContent = ten.chinh;
    return t;
  }
  t.style.cssText = 'display:grid;line-height:1.15';
  const chinh = document.createElement('span');
  chinh.textContent = ten.chinh;
  const phu = document.createElement('span');
  phu.textContent = ten.phu;
  phu.style.cssText = 'font-size:0.8em';
  t.append(chinh, phu);
  return t;
}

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
 * `ngoai` (2.9): đá không chọn được ở đây (vd. bài chưa ghi số cho dụng cụ này), gom trong một <details> gập sẵn dưới
 * hàng chip, mỗi đá là link về bài. Ô tìm lọc cả mục này; chỉ mục này có đá khớp thì tự mở.
 */
export function ganOChonDa(
  goc: HTMLElement,
  ds: DaChon[],
  opt: {
    nhan: string; dangChon?: string | null; khiChon(slug: string): void; toiDa?: number;
    ngoai?: { ds: DaChon[]; tieuDe(n: number): string };
  },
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
  trong.setAttribute('role', 'status');
  trong.hidden = true;
  trong.textContent = 'Không có đá nào khớp.';
  goc.append(nhan, o, dsEl, trong);

  // Mục gập "đá chưa có số": link về bài, không phải nút chọn.
  let ngoaiEl: HTMLDetailsElement | null = null, ngoaiTom: HTMLElement | null = null, ngoaiDs: HTMLUListElement | null = null;
  if (opt.ngoai?.ds.length) {
    ngoaiEl = document.createElement('details');
    ngoaiEl.className = 'xg-ngoai';
    ngoaiTom = document.createElement('summary');
    ngoaiDs = document.createElement('ul');
    ngoaiDs.className = 'xg-ngoai-ds';
    ngoaiEl.append(ngoaiTom, ngoaiDs);
    goc.append(ngoaiEl);
  }
  function veNgoai(q: string): number {
    if (!ngoaiEl || !ngoaiDs || !ngoaiTom || !opt.ngoai) return 0;
    const kq = locDa(opt.ngoai.ds, q);
    ngoaiEl.hidden = kq.length === 0;
    ngoaiTom.textContent = opt.ngoai.tieuDe(kq.length);
    ngoaiDs.replaceChildren(...kq.map((d) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `/da/${d.slug}/`;
      a.style.setProperty('--gem', d.mau);
      a.append(tenChip(d));
      li.append(a);
      return li;
    }));
    return kq.length;
  }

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
    // Dựng lại chip gỡ nút đang focus khỏi DOM: nhớ slug để trả focus về đúng chip sau khi dựng.
    const nutFocus = document.activeElement instanceof HTMLElement && dsEl.contains(document.activeElement)
      ? document.activeElement.closest<HTMLElement>('button[data-slug]')?.dataset.slug
      : undefined;
    dsEl.replaceChildren(...kq.map((d) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'xg-chip';
      b.dataset.slug = d.slug;
      b.style.setProperty('--gem', d.mau);
      b.setAttribute('aria-pressed', String(d.slug === dangChon));
      if (khoa.has(d.slug)) {
        b.disabled = true;
        b.title = 'Đá này đang đặt ở ô kia';
      }
      const img = document.createElement('img');
      img.src = `/icon-da/${d.slug}-nho.svg`;
      img.alt = '';
      img.width = 24;
      img.height = 24;
      img.loading = 'lazy';
      img.decoding = 'async';
      b.append(img, tenChip(d));
      li.append(b);
      return li;
    }));
    const nNgoai = veNgoai(q);
    trong.hidden = kq.length > 0 || nNgoai > 0;
    soKhop = kq.length;
    if (nutFocus) {
      const b = dsEl.querySelector<HTMLButtonElement>(`button[data-slug="${CSS.escape(nutFocus)}"]`);
      if (b && !b.disabled) b.focus({ preventScroll: true });
      else o.focus({ preventScroll: true });
    }
  }

  dsEl.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-slug]');
    if (!b || b.disabled) return;
    const s = b.dataset.slug!;
    dangChon = s;
    for (const x of dsEl.querySelectorAll<HTMLButtonElement>('button[data-slug]')) x.setAttribute('aria-pressed', String(x === b));
    opt.khiChon(s);
  });
  let soKhop = 0;
  o.addEventListener('input', () => {
    ve();
    // Gõ tên một đá chỉ có trong mục gập thì mở mục; xoá ô tìm thì gập lại.
    if (!ngoaiEl) return;
    if (!boDau(o.value)) ngoaiEl.open = false;
    else if (soKhop === 0 && !ngoaiEl.hidden) ngoaiEl.open = true;
  });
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

// ---------- "Xem trích từ bài" (v3 PD-2, trước gọi "Bài viết ghi gì") ----------
type NoiDungBai = string | Node | (string | Node)[];

/**
 * Điều bài viết ghi cho đá đang đặt, gập sẵn ở cuối bảng núm: người dùng nhìn dụng cụ trước, muốn đối chiếu thì mở.
 * Thay cho dòng "Bài ghi: …" in sẵn dưới núm (v1–v2). Không bao giờ mở sẵn. Chuỗi được gán bằng textContent.
 */
export function baiGhi(noiDung: NoiDungBai, tieuDe = 'Xem trích từ bài'): HTMLDetailsElement {
  const d = document.createElement('details');
  d.className = 'xg-bai-ghi';
  const s = document.createElement('summary');
  s.textContent = tieuDe;
  const noi = document.createElement('div');
  noi.className = 'xg-bai-ghi-noi';
  d.append(s, noi);
  capNhatBaiGhi(d, noiDung);
  return d;
}

/** Đổi nội dung khi đổi đá; giữ trạng thái mở/đóng người dùng đã chọn. */
export function capNhatBaiGhi(d: HTMLDetailsElement, noiDung: NoiDungBai) {
  const noi = d.querySelector<HTMLElement>(':scope > .xg-bai-ghi-noi')!;
  const ds = Array.isArray(noiDung) ? noiDung : [noiDung];
  noi.replaceChildren(...ds.map((x) => {
    if (typeof x !== 'string') return x;
    const p = document.createElement('p');
    p.textContent = x;
    return p;
  }));
}

/** Đặt (hoặc thay) khối "Bài viết ghi gì" ở cuối bảng núm. Trả về khối để cập nhật sau. */
export function datBaiGhi(num: HTMLElement, noiDung: NoiDungBai, tieuDe?: string): HTMLDetailsElement {
  const cu = num.querySelector<HTMLDetailsElement>(':scope > .xg-bai-ghi');
  if (cu) {
    capNhatBaiGhi(cu, noiDung);
    if (tieuDe) cu.querySelector('summary')!.textContent = tieuDe;
    num.append(cu);
    return cu;
  }
  const d = baiGhi(noiDung, tieuDe);
  num.append(d);
  return d;
}

// ---------- Chú giải thuật ngữ (v3 PD-4) ----------
/** Định nghĩa lấy từ src/content/thuat-ngu qua dữ liệu thuat-ngu của game (cat-du-lieu.ts catThuatNgu). */
const URL_THUAT_NGU = '/phong-kiem-dinh/du-lieu-thuat-ngu.json';
/** Một dòng: câu đầu của định nghĩa (như sổ ghi ở bàn thẩm định). */
export const motDong = (s: string) => (s.match(/^.+?[.!?](?=\s|$)/u)?.[0] ?? s).trim();
type MucThuatNgu = { slug: string; ten: string; tenEn?: string; dinhNghia: string };
let napTN: Promise<Map<string, MucThuatNgu>> | null = null;
/** Tải định nghĩa một lần, lúc người dùng mở chú giải đầu tiên (không nhúng vào trang). Lỗi mạng thì lần sau thử lại. */
function napThuatNgu(): Promise<Map<string, MucThuatNgu>> {
  if (!napTN) {
    napTN = fetch(URL_THUAT_NGU)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<{ thuatNgu: MucThuatNgu[] }>; })
      .then((d) => new Map(d.thuatNgu.map((t) => [t.slug, t])));
    napTN.catch(() => { napTN = null; });
  }
  return napTN;
}

let hopTN: HTMLElement | null = null;
let tuDangMo: HTMLElement | null = null;
const coPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

function layHopTN(): HTMLElement {
  if (hopTN?.isConnected) return hopTN;
  hopTN = document.createElement('div');
  hopTN.className = 'xg-tu-hop';
  hopTN.id = 'xg-tu-hop';
  hopTN.setAttribute('popover', 'auto');
  document.body.append(hopTN);
  hopTN.addEventListener('toggle', (e) => {
    if ((e as ToggleEvent).newState === 'closed') { tuDangMo?.setAttribute('aria-expanded', 'false'); tuDangMo = null; }
  });
  return hopTN;
}

async function moChuGiai(a: HTMLAnchorElement) {
  const hop = layHopTN();
  if (tuDangMo === a && hop.matches(':popover-open')) { hop.hidePopover(); return; }
  const slug = a.dataset.tn!;
  let t: MucThuatNgu | undefined;
  try { t = (await napThuatNgu()).get(slug); } catch { t = undefined; }
  if (!t) { location.href = a.href; return; }
  const ten = document.createElement('strong');
  ten.textContent = t.ten;
  const xem = document.createElement('a');
  xem.href = a.href;
  xem.textContent = 'Xem trong Thuật ngữ';
  hop.replaceChildren(ten, `${t.tenEn ? ` (${t.tenEn})` : ''}: ${motDong(t.dinhNghia)} `, xem);
  // hide rồi show liền nhau thì sự kiện toggle bị gộp (newState 'open'): tự trả aria-expanded của từ trước.
  if (tuDangMo && tuDangMo !== a) tuDangMo.setAttribute('aria-expanded', 'false');
  if (hop.matches(':popover-open')) hop.hidePopover();
  hop.showPopover();
  const r = a.getBoundingClientRect();
  const w = hop.offsetWidth, hh = hop.offsetHeight;
  const rong = document.documentElement.clientWidth;
  hop.style.left = `${Math.max(8, Math.min(rong - w - 8, r.left))}px`;
  hop.style.top = `${r.bottom + 6 + hh < innerHeight ? r.bottom + 6 : Math.max(8, r.top - 6 - hh)}px`;
  a.setAttribute('aria-expanded', 'true');
  tuDangMo = a;
}

/**
 * Bọc một từ chuyên môn trong núm: link tới trang riêng /thuat-ngu/<slug>/; bấm thì mở hộp một dòng định nghĩa lấy từ
 * src/content/thuat-ngu (không viết định nghĩa mới). Slug phải có thật trong thư mục đó. Trình duyệt không có
 * popover thì là link thường. Không đặt trong <label> hay <summary> (bấm sẽ đổi núm thay vì mở chú giải).
 */
export function chuGiai(chu: string, slug: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.className = 'xg-tu';
  a.href = `/thuat-ngu/${slug}/`;
  a.dataset.tn = slug;
  a.textContent = chu;
  if (coPopover) {
    a.setAttribute('aria-expanded', 'false');
    a.setAttribute('aria-controls', 'xg-tu-hop');
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      void moChuGiai(a);
    });
  }
  return a;
}

// ---------- "Đá nào có số này" (2.9) ----------
/** Số trong URL Kho: dấu chấm, bỏ số 0 thừa, tối đa 3 chữ số lẻ. */
const soUrl = (x: number) => String(Number(x.toFixed(3)));
const huu = (x: number | undefined): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0;

/**
 * Link Kho tra theo số người dùng tự đọc: /da/?cs=1.762, /da/?tt=3.33, khoảng giữa hai lọ /da/?tt=3.05-3.33.
 * null = không có số nào dùng được.
 */
export function urlTraSo(s: SoDoc | null | undefined): string | null {
  if (!s) return null;
  const q: string[] = [];
  if (huu(s.cs)) q.push(`cs=${soUrl(s.cs)}`);
  if (huu(s.tt)) q.push(`tt=${soUrl(s.tt)}`);
  else if (huu(s.ttTu) && huu(s.ttDen) && s.ttTu < s.ttDen) q.push(`tt=${soUrl(s.ttTu)}-${soUrl(s.ttDen)}`);
  return q.length ? `/da/?${q.join('&')}` : null;
}

/**
 * Tỷ trọng người dùng đọc ra từ các lần thả một đá vào chất lỏng nặng (mỗi lọ lấy lần thả cuối).
 * Lơ lửng ở lọ nào: tt = lọ đó (lần thả gần nhất). Không thì: chìm ở lọ nặng nhất trong số lọ chìm, nổi ở lọ nhẹ nhất
 * trong số lọ nổi, lọ chìm nhẹ hơn lọ nổi → khoảng giữa hai lọ. Mâu thuẫn hay chưa đủ hai phía: null.
 */
export function soDocTuCacLo(lan: { tyTrong: number; ket: 'noi' | 'lo-lung' | 'chim' }[]): SoDoc | null {
  const theoLo = new Map<number, 'noi' | 'lo-lung' | 'chim'>();
  for (const l of lan) { theoLo.delete(l.tyTrong); theoLo.set(l.tyTrong, l.ket); }
  const ds = [...theoLo];
  const loLung = ds.filter(([, k]) => k === 'lo-lung');
  if (loLung.length) return { tt: loLung[loLung.length - 1]![0] };
  const chim = ds.filter(([, k]) => k === 'chim').map(([t]) => t);
  const noi = ds.filter(([, k]) => k === 'noi').map(([t]) => t);
  if (!chim.length || !noi.length) return null;
  const tu = Math.max(...chim), den = Math.min(...noi);
  return tu < den ? { ttTu: tu, ttDen: den } : null;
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

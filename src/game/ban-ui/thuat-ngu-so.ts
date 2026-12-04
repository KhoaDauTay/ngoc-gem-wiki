// Thuật ngữ trong sổ ghi và bảng số (P9, V15; v15-chot.md P9 mục 4): từ khoá mở popover một dòng định nghĩa + link
// /thuat-ngu/#<slug>. Chỉ dùng slug có thật trong src/content/thuat-ngu/; định nghĩa do P7 nhúng lúc build (map theo slug).
import { tao } from '../do-vui';
import type { GanThuatNgu } from './hop-dong';

/** Cụm chữ trong sổ và slug thuật ngữ. Cụm dài đứng trước để khớp "kết quả âm" trước "âm". */
const TU_KHOA: [string, string][] = [
  ['kết quả âm', 'khuc-xa-ke'],
  ['vạch bóng', 'khuc-xa-ke'],
  ['tối suốt vòng', 'dang-huong'],
  ['sáng tối 4 lần', 'dang-huong'],
  ['đẳng hướng', 'dang-huong'],
  ['dị hướng', 'dang-huong'],
  ['căng nội tại', 'cang-noi-tai'],
  ['lưỡng chiết', 'luong-chiet'],
  ['phát quang', 'phat-quang'],
  ['đa sắc', 'da-sac'],
  ['cát khai', 'cat-khai'],
  ['bao thể', 'bao-the'],
];

/** Slug thuật ngữ dùng trong sổ (P7 nhúng dữ liệu vào ca-kiem-dinh.astro lúc build). */
export const TU_SO_GHI: string[] = [...new Set(TU_KHOA.map(([, s]) => s))];

const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = new RegExp(`(${TU_KHOA.map(([t]) => thoat(t)).join('|')})`, 'iu');
const slugCua = (cum: string) => TU_KHOA.find(([t]) => t === cum.toLocaleLowerCase('vi'))?.[1];
/** Một dòng: câu đầu của định nghĩa. */
const motDong = (s: string) => (s.match(/^.+?[.!?](?=\s|$)/u)?.[0] ?? s).trim();

let hop: HTMLElement | null = null;
let dangMo: HTMLElement | null = null;
const coPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

function layHop(): HTMLElement {
  if (hop?.isConnected) return hop;
  hop = tao('div', { class: 'tn-hop', id: 'tn-hop' });
  if (coPopover) hop.setAttribute('popover', 'auto');
  else hop.hidden = true;
  document.body.append(hop);
  if (coPopover) hop.addEventListener('toggle', (e) => {
    if ((e as ToggleEvent).newState === 'closed') { dangMo?.setAttribute('aria-expanded', 'false'); dangMo = null; }
  });
  else document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dangMo && !e.defaultPrevented) { e.preventDefault(); dong(); } });
  return hop;
}
function dong() {
  if (!hop) return;
  if (coPopover) { if (hop.matches(':popover-open')) hop.hidePopover(); }
  else hop.hidden = true;
  dangMo?.setAttribute('aria-expanded', 'false');
  dangMo = null;
}
function mo(nut: HTMLElement, tu: { ten: string; dinhNghia: string; href: string }) {
  const h = layHop();
  if (dangMo === nut) { dong(); return; }
  dong();
  h.replaceChildren(tao('a', { href: tu.href }, tu.ten), `: ${motDong(tu.dinhNghia)}`);
  if (coPopover) h.showPopover(); else h.hidden = false;
  const r = nut.getBoundingClientRect();
  const w = h.offsetWidth;
  const x = Math.max(8, Math.min(window.innerWidth - w - 8, r.left));
  const duoi = r.bottom + 6 + h.offsetHeight < window.innerHeight;
  h.style.left = `${x}px`;
  h.style.top = `${duoi ? r.bottom + 6 : Math.max(8, r.top - 6 - h.offsetHeight)}px`;
  nut.setAttribute('aria-expanded', 'true');
  dangMo = nut;
}

/**
 * Bọc lần xuất hiện đầu tiên của mỗi thuật ngữ trong el bằng nút mở popover. Gọi lại được sau mỗi lần vẽ sổ: bỏ qua chữ
 * đã bọc, link, nút, ô nhập. Thuật ngữ không có trong map thì để nguyên chữ.
 */
export const ganThuatNgu: GanThuatNgu = (el, tu) => {
  if (!tu.size) return;
  const daBoc = new Set<string>();
  el.querySelectorAll<HTMLElement>('.tn-tu').forEach((b) => daBoc.add(b.dataset.tn ?? ''));
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest('a, button, input, select, textarea, summary, .tn-tu, [aria-hidden="true"], .visually-hidden')
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nut: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nut.push(n as Text);
  for (let t of nut) {
    for (;;) {
      const m = RE.exec(t.data);
      if (!m) break;
      const slug = slugCua(m[1]);
      const muc = slug ? tu.get(slug) : undefined;
      const sau = t.splitText(m.index);
      const con = sau.splitText(m[1].length);
      if (!slug || !muc || daBoc.has(slug)) { t = con; continue; }
      daBoc.add(slug);
      const b = tao('button', { type: 'button', class: 'tn-tu', 'data-tn': slug, 'aria-expanded': 'false', 'aria-controls': 'tn-hop' }, sau.data);
      b.addEventListener('click', (e) => { e.stopPropagation(); mo(b, muc); });
      sau.replaceWith(b);
      t = con;
    }
  }
};

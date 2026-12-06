// Phần dùng chung của ba dụng cụ 2D nhóm ánh sáng/màu: giác cắt, kính quang phổ, kính lọc Chelsea.
// Thuần DOM + canvas, không three.js. Nằm ngoài src/xuong/dung-cu/ để nap.ts không coi là một dụng cụ.
import { soViet } from '../game/doc-thong-so.ts';

export { soViet };
export const giam = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

type Con = Node | string | null | undefined | false;
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, at: Record<string, string | number | boolean | null | undefined> = {}, ...con: Con[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k === 'text') e.textContent = String(v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of con) if (c) e.append(c);
  return e;
}

const CSS = `
.xq-khung{position:relative;width:100%;height:100%;min-height:16rem;outline:none}
.xq-khung canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.xq-khung:focus-visible{outline:2px solid var(--vang,#f6f019);outline-offset:-4px;border-radius:10px}
.xq-goi-y{position:absolute;left:.75rem;bottom:.6rem;margin:0;font-size:.85rem;line-height:1.4;color:#d9e2e6;pointer-events:none;max-width:calc(100% - 1.5rem)}
.xq-num{display:grid;gap:.85rem;font-family:var(--sans,system-ui,sans-serif)}
.xq-num h2{margin:0}
.xq-truot{display:grid;gap:.15rem}
.xq-truot label{display:flex;justify-content:space-between;gap:.75rem;font-size:.95rem}
.xq-truot output{font-variant-numeric:tabular-nums;color:var(--muc,#13212a);font-weight:500}
.xq-truot input[type=range]{width:100%;min-height:44px;margin:0;accent-color:var(--lien-ket,#0e6b5b);cursor:pointer}
.xq-truot input[type=range]:disabled{cursor:not-allowed;opacity:.5}
.xq-chon{border:0;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:.4rem;min-width:0}
.xq-chon legend{padding:0;margin-bottom:.35rem;font-size:.95rem}
.xq-chon label{position:relative;display:inline-flex}
.xq-chon input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.xq-chon span{display:inline-flex;align-items:center;min-height:44px;padding:.3rem .8rem;box-sizing:border-box;border:1px solid var(--ke,#c5cfcb);border-radius:22px;background:var(--nhan,#fff);font-size:.92rem;line-height:1.25}
.xq-chon label:hover span{background:color-mix(in oklab,var(--lien-ket,#0e6b5b) 8%,var(--nhan,#fff))}
.xq-chon input:checked+span{background:var(--muc,#13212a);color:#fff;border-color:var(--muc,#13212a)}
.xq-chon input:focus-visible+span{outline:2px solid var(--lien-ket,#0e6b5b);outline-offset:2px}
.xq-nut{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:.35rem .85rem;box-sizing:border-box;border:1px solid var(--muc,#13212a);border-radius:8px;background:var(--nhan,#fff);color:var(--muc,#13212a);font:500 .95rem/1.3 var(--sans,system-ui,sans-serif);cursor:pointer}
.xq-nut:hover{background:color-mix(in oklab,var(--lien-ket,#0e6b5b) 10%,var(--nhan,#fff))}
.xq-nut[aria-pressed=true]{background:var(--muc,#13212a);color:#fff}
.xq-nut:disabled{opacity:.45;cursor:not-allowed}
.xq-hang{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}
.xq-chu{margin:0;font-size:.9rem;line-height:1.6;color:var(--phu,#52646b)}
.xq-chu q{quotes:'“' '”'}
.xq-bai{margin:0;font-size:.9rem;line-height:1.6;padding:.5rem .7rem;background:var(--nen,#f2f4f1);border-radius:6px}
.xq-bai b{font-weight:500}
.xq-visao{display:grid;gap:.5rem}
.xq-visao canvas,.xq-visao svg{display:block;width:100%;height:auto;border-radius:8px;background:#2b3a46}
.xq-visao text{font-family:var(--sans,system-ui,sans-serif);font-variant-numeric:tabular-nums}
.xq-minh-hoa{font-size:.8rem;color:var(--phu,#52646b);margin:0}
`;

export function napCss() {
  if (document.getElementById('xq-css')) return;
  document.head.append(h('style', { id: 'xq-css', text: CSS }));
}

/** Phông cho canvas (canvas không đọc được biến CSS): lấy phông thân bài đang dùng. */
export function phong(co: number, dam = 400): string {
  const ho = typeof document !== 'undefined' ? getComputedStyle(document.body).fontFamily : 'system-ui, sans-serif';
  return `${dam} ${co}px ${ho || 'system-ui, sans-serif'}`;
}

let soId = 0;
export const taoId = (goc: string) => `${goc}-${++soId}`;

/** Thanh trượt thật (input range) có nhãn và số đọc được; đọc màn hình nghe "Góc đáy, 41 độ". */
export function thanhTruot(o: {
  nhan: string; min: number; max: number; buoc: number; gt: number;
  hien: (v: number) => string; doc?: (v: number) => string;
  doi: (v: number) => void; xong?: (v: number) => void;
}) {
  const id = taoId('xq-tr');
  const out = h('output', { for: id });
  const inp = h('input', { type: 'range', id, min: o.min, max: o.max, step: o.buoc, value: o.gt });
  const capNhat = (v: number) => {
    out.textContent = o.hien(v);
    inp.setAttribute('aria-valuetext', o.doc ? o.doc(v) : o.hien(v));
  };
  inp.addEventListener('input', () => {
    const v = Number(inp.value);
    capNhat(v);
    o.doi(v);
  });
  inp.addEventListener('change', () => o.xong?.(Number(inp.value)));
  capNhat(o.gt);
  const el = h('div', { class: 'xq-truot' }, h('label', { for: id }, h('span', { text: o.nhan }), out), inp);
  return {
    el, inp,
    /** Đặt giá trị từ chỗ khác (bàn phím trên vùng nhìn, kéo trong sơ đồ). hienGt = số hiện, khác giá trị thanh khi thanh làm tròn. */
    dat(v: number, hienGt = v) {
      inp.value = String(v);
      out.textContent = o.hien(hienGt);
      inp.setAttribute('aria-valuetext', o.doc ? o.doc(hienGt) : o.hien(hienGt));
    },
  };
}

/** Nhóm chọn một: radio thật, nhãn bấm ≥ 44px. */
export function chonMot<T extends string>(
  nhan: string, cac: { gt: T; chu: string }[], dau: T, doi: (gt: T) => void,
) {
  const ten = taoId('xq-chon');
  const fs = h('fieldset', { class: 'xq-chon' }, h('legend', { text: nhan }));
  for (const c of cac) {
    const inp = h('input', { type: 'radio', name: ten, value: c.gt, checked: c.gt === dau });
    inp.addEventListener('change', () => inp.checked && doi(c.gt));
    fs.append(h('label', {}, inp, h('span', { text: c.chu })));
  }
  return {
    el: fs,
    dat(gt: T) {
      fs.querySelectorAll<HTMLInputElement>('input').forEach((i) => (i.checked = i.value === gt));
    },
  };
}

/** Nút bật/tắt (aria-pressed). */
export function congTac(chu: string, bat: boolean, doi: (bat: boolean) => void) {
  const b = h('button', { type: 'button', class: 'xq-nut', 'aria-pressed': String(bat), text: chu });
  b.addEventListener('click', () => {
    const moi = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(moi));
    doi(moi);
  });
  return { el: b, dat: (v: boolean) => b.setAttribute('aria-pressed', String(v)) };
}

/**
 * Canvas tự co theo khung (ResizeObserver, devicePixelRatio). ve(ctx, w, h) nhận kích thước CSS px.
 * cao: null = theo khung cha; số = tỉ lệ cao/rộng (sơ đồ vùng C).
 */
export function taoCanvas(cha: HTMLElement, ve: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, cao: number | null = null) {
  const cv = h('canvas', { 'aria-hidden': 'true' });
  cha.append(cv);
  const ctx = cv.getContext('2d')!;
  let w = 0, hh = 0, raf = 0;
  const veLai = () => {
    raf = 0;
    if (!w || !hh) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(w * dpr), H = Math.round(hh * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, hh);
    ve(ctx, w, hh);
  };
  const ro = new ResizeObserver(() => {
    const r = (cao == null ? cha : cv).getBoundingClientRect();
    w = r.width;
    hh = cao == null ? r.height : r.width * cao;
    if (cao != null) cv.style.height = `${hh}px`;
    veLai();
  });
  ro.observe(cao == null ? cha : cv);
  return {
    cv,
    /** Vẽ lại ở khung hình sau (gộp nhiều lần đổi núm trong một khung). */
    ve() { if (!raf) raf = requestAnimationFrame(veLai); },
    kichThuoc: () => ({ w, h: hh }),
    huy() { ro.disconnect(); if (raf) cancelAnimationFrame(raf); cv.remove(); },
  };
}

/** Màu gần đúng của một bước sóng 380–760 nm (công thức hiển thị thường dùng; chỉ để tô dải, không phải số đo). */
export function mauSong(nm: number): [number, number, number] {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else r = 1;
  let f = 1;
  if (nm < 420) f = 0.3 + (0.7 * (nm - 380)) / 40;
  else if (nm > 700) f = 0.3 + (0.7 * (760 - nm)) / 60;
  const k = (c: number) => Math.round(255 * Math.pow(Math.max(0, c * f), 0.8));
  return [k(r), k(g), k(b)];
}

/** Trộn hai màu (hex hoặc rgb()): t = 0 → a, 1 → b. */
export function tron(a: string, b: string, t: number): string {
  const p = (s: string) => {
    const rgb = s.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (rgb) return [1, 2, 3].map((i) => Number(rgb[i]));
    const x = s.replace('#', '');
    const n = x.length === 3 ? x.split('').map((c) => c + c).join('') : x;
    return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
  };
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}

/** Hẹn giờ gộp: gọi nhiều lần trong khoảng ms thì chỉ chạy lần cuối. */
export function gop(ms: number, f: () => void) {
  let t = 0;
  return {
    goi() { clearTimeout(t); t = window.setTimeout(f, ms); },
    huy() { clearTimeout(t); },
  };
}

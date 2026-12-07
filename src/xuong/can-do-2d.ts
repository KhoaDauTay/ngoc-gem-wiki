// Phần dùng chung của hai dụng cụ 2D nhóm "Nặng nhẹ, kích thước": cân thuỷ tĩnh, cân carat.
// Thuần DOM + SVG, không three.js. Nằm ngoài src/xuong/dung-cu/ để nap.ts không coi là một dụng cụ.
import { soViet } from '../game/doc-thong-so.ts';
import type { DaGame } from '../game/kiem-dinh.ts';

export { soViet };
export const so2 = (x: number) => soViet(x, 2);
export const r2 = (x: number) => Math.round(x * 100) / 100;
export const giam = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** "3,78" hoặc "3.78" → 3.78; không phải số thì null. */
export function docSo(s: string): number | null {
  const t = s.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

/**
 * Một số tỷ trọng đại diện để vẽ (cân carat): số đầu chuỗi bài ghi ("2,15 (+0,08/−0,90)" → 2,15),
 * khoảng thì lấy giữa ("2,60–2,85" → 2,725). Không đặt số mới: chỉ chọn trong chuỗi của bài.
 */
export function tyTrongDaiDien(d: DaGame): number | null {
  const t = d.thongSo.tyTrong;
  if (!t) return null;
  const m = t.goc.replace(/^khoảng\s*/iu, '').match(/^(\d+(?:,\d+)?)(?:\s*[-–—−]\s*(\d+(?:,\d+)?))?/u);
  if (m) {
    const a = Number(m[1].replace(',', '.'));
    const b = m[2] ? Number(m[2].replace(',', '.')) : a;
    return (a + b) / 2;
  }
  return (t.min + t.max) / 2;
}

type Thuoc = Record<string, string | number | boolean | undefined | null>;

export function tao<K extends keyof HTMLElementTagNameMap>(
  tag: K, thuoc: Thuoc = {}, ...con: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(thuoc)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'text') el.textContent = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of con) if (c) el.append(c);
  return el;
}

/** Thoát chữ trước khi đưa vào chuỗi SVG. */
export const thoat = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function nut(chu: string, bam: () => void, cls = ''): HTMLButtonElement {
  const b = tao('button', { type: 'button', class: `xd-nut ${cls}`.trim(), text: chu });
  b.addEventListener('click', bam);
  return b;
}

/** Bật/tắt bằng nút thật, aria-pressed (đọc được, vùng bấm ≥ 44px). */
export function congTac(chu: string, doi: (bat: boolean) => void): { el: HTMLButtonElement; dat(bat: boolean): void; bat(): boolean } {
  const b = tao('button', { type: 'button', class: 'xd-nut xd-cong-tac', 'aria-pressed': 'false', text: chu });
  b.addEventListener('click', () => {
    const moi = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(moi));
    doi(moi);
  });
  return {
    el: b,
    dat: (bat) => b.setAttribute('aria-pressed', String(bat)),
    bat: () => b.getAttribute('aria-pressed') === 'true',
  };
}

/** Nhóm nút chọn một (radio thật, nhãn bấm ≥ 44px). */
export function chonMot<T extends string>(
  ten: string, nhan: string, cac: { gt: T; chu: string }[], dau: T, doi: (gt: T) => void,
): { el: HTMLFieldSetElement; dat(gt: T): void } {
  const fs = tao('fieldset', { class: 'xd-chon' }, tao('legend', { text: nhan }));
  for (const c of cac) {
    const inp = tao('input', { type: 'radio', name: ten, value: c.gt, checked: c.gt === dau });
    inp.addEventListener('change', () => inp.checked && doi(c.gt));
    fs.append(tao('label', {}, inp, tao('span', { text: c.chu })));
  }
  return {
    el: fs,
    dat(gt) {
      fs.querySelectorAll<HTMLInputElement>('input').forEach((i) => (i.checked = i.value === gt));
    },
  };
}

/** Sổ tay: danh sách thật <ol>, mới nhất ở cuối. */
export function soTay(tieuDe = 'Sổ tay') {
  const ol = tao('ol', { class: 'xd-so-tay' });
  const el = tao('section', { class: 'xd-so', 'aria-label': tieuDe }, tao('h3', { text: tieuDe }), ol);
  const trong = tao('li', { class: 'xd-trong', text: 'Chưa ghi gì.' });
  ol.append(trong);
  return {
    el,
    them(chu: string) {
      trong.remove();
      ol.append(tao('li', { text: chu }));
    },
    xoa() {
      ol.replaceChildren(trong);
    },
  };
}

/**
 * Số trên mặt cân: đổi số thì nhảy rồi đứng (chỉ chạy sau khi người dùng bấm). rung = không bao giờ đứng.
 * Giảm chuyển động: không nhấp nháy, hiện ngay số đứng (hoặc một số lệch cố định nếu đang rung).
 */
export function taoSoDoc(capNhat: (v: number, dung: boolean) => void) {
  // Hẹn giờ thay cho requestAnimationFrame: số trên cân đổi khoảng 11 lần mỗi giây là đủ, và vẫn đứng đúng lúc khi tab ở nền.
  let dich = 0, batDau = 0, thoiGian = 0, bienDo = 0, rung = false, hen = 0;
  const buoc = () => {
    const p = thoiGian ? Math.min(1, (performance.now() - batDau) / thoiGian) : 1;
    if (!rung && p >= 1) {
      hen = 0;
      capNhat(dich, true);
      return;
    }
    const nhieu = rung ? bienDo : bienDo * (1 - p);
    capNhat(dich + (Math.random() * 2 - 1) * nhieu, false);
    hen = window.setTimeout(buoc, 90);
  };
  return {
    dat(v: number, tuy: { ms?: number; bienDo?: number; rung?: boolean } = {}) {
      dich = v;
      thoiGian = tuy.ms ?? 700;
      bienDo = tuy.bienDo ?? 0.05;
      rung = !!tuy.rung;
      clearTimeout(hen);
      hen = 0;
      if (giam() || thoiGian === 0) {
        if (rung) capNhat(dich + bienDo * 0.6, false);
        else capNhat(dich, true);
        return;
      }
      batDau = performance.now();
      buoc();
    },
    huy() {
      clearTimeout(hen);
      hen = 0;
    },
  };
}

/** Hộp chữ "bài chưa ghi …" khi đá không có số cho dụng cụ; vùng núm làm mờ. */
export function chuaCoDuLieu(vung: { nhin: HTMLElement; num: HTMLElement; viSao: HTMLElement }, chu: string) {
  vung.nhin.replaceChildren(tao('div', { class: 'xd-nhin xd-thieu' }, tao('p', { text: chu })));
  vung.num.replaceChildren(tao('p', { class: 'xd-mo', text: 'Chưa có dữ liệu. Chọn đá khác để đo.' }));
  vung.viSao.replaceChildren();
}

const CSS = `
.xd-num [hidden],.xd-visao [hidden]{display:none!important}
.xd-nhin{background:#2b3a46;color:#fff;border-radius:8px;padding:.5rem;display:grid;gap:.5rem;height:100%;box-sizing:border-box;grid-template-rows:minmax(0,1fr)}
.xd-nhin>div{min-height:0}
.xd-nhin svg{display:block;width:100%;height:100%}
.xd-nhin text{font-family:var(--sans,system-ui,sans-serif);font-variant-numeric:tabular-nums}
.xd-nhin .xd-man{font-variant-numeric:tabular-nums}
.xd-thieu{min-height:12rem;place-items:center;text-align:center;opacity:.75}
.xd-mo{color:var(--phu);opacity:.75}
.xd-num{display:grid;gap:.75rem;font-family:var(--sans,system-ui,sans-serif)}
.xd-hang{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}
.xd-nhom{border:1px solid var(--ke);border-radius:4px;padding:.5rem .75rem .75rem;margin:0;display:grid;gap:.5rem;min-width:0}
.xd-nhom>legend{padding:0 .25rem;color:var(--phu);font-size:.9rem}
.xd-nut{min-height:44px;min-width:44px;padding:.5rem .9rem;border:1px solid var(--ke);border-radius:999px;background:var(--nhan,#fff);color:var(--muc);font:inherit;font-weight:500;cursor:pointer;touch-action:manipulation}
.xd-nut:hover:not(:disabled){border-color:var(--muc)}
.xd-nut:disabled,.xd-nut[aria-disabled="true"]{opacity:.45;cursor:not-allowed}
.xd-nut.xd-chinh{background:var(--muc);border-color:var(--muc);color:#fff}
.xd-cong-tac{padding-left:2.6rem;position:relative}
.xd-cong-tac::before{content:"";position:absolute;left:.7rem;top:50%;width:1.4rem;height:.8rem;margin-top:-.4rem;border-radius:999px;background:var(--ke);transition:background .15s}
.xd-cong-tac::after{content:"";position:absolute;left:.8rem;top:50%;width:.6rem;height:.6rem;margin-top:-.3rem;border-radius:50%;background:#fff;transition:transform .15s}
.xd-cong-tac[aria-pressed="true"]::before{background:var(--lien-ket)}
.xd-cong-tac[aria-pressed="true"]::after{transform:translateX(.6rem)}
.xd-nut:focus-visible,.xd-chon input:focus-visible+span,.xd-o:focus-visible,.xd-truot:focus-visible{outline:2px solid var(--lien-ket);outline-offset:2px}
.xd-nhin :focus-visible{outline:2px solid var(--vang)}
.xd-chon{border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:.25rem .5rem;min-width:0}
.xd-chon legend{width:100%;color:var(--phu);font-size:.9rem;margin-bottom:.15rem}
.xd-chon label{display:inline-flex;align-items:center;gap:.4rem;min-height:44px;padding:0 .6rem 0 .2rem;cursor:pointer}
.xd-chon input{width:1.1rem;height:1.1rem;accent-color:var(--lien-ket);margin:0}
.xd-truot-nhan{display:flex;justify-content:space-between;gap:.5rem;color:var(--phu);font-size:.9rem}
.xd-truot-nhan output{color:var(--muc);font-variant-numeric:tabular-nums}
.xd-truot{width:100%;min-height:44px;accent-color:var(--lien-ket);margin:0}
.xd-o{min-height:44px;width:7rem;max-width:100%;padding:.4rem .6rem;border:1px solid var(--ke);border-radius:4px;font:inherit;font-variant-numeric:tabular-nums;background:#fff;color:var(--muc)}
.xd-cong-thuc{margin:0;font-variant-numeric:tabular-nums;line-height:1.6;overflow-wrap:anywhere}
.xd-so h3{font-family:var(--serif,Georgia,serif);font-weight:500;font-size:1rem;margin:0 0 .25rem}
.xd-so-tay{margin:0;padding-left:1.4rem;font-variant-numeric:tabular-nums;line-height:1.6}
.xd-so-tay .xd-trong{list-style:none;margin-left:-1.4rem;color:var(--phu)}
.xd-chu-nho{color:var(--phu);font-size:.9rem;line-height:1.6;margin:0}
.xd-an{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.xd-visao{display:grid;gap:.5rem;font-family:var(--sans,system-ui,sans-serif)}
.xd-visao svg{display:block;width:100%;height:auto}
.xd-visao text{font-family:var(--sans,system-ui,sans-serif);font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){.xd-cong-tac::before,.xd-cong-tac::after{transition:none}}
`;

export function napCss() {
  if (document.getElementById('xd-css')) return;
  document.head.append(tao('style', { id: 'xd-css', text: CSS }));
}

/** Viên đá nhỏ nhìn nghiêng (bát giác), tâm (x, y), rộng w. */
export function vienDa(x: number, y: number, w: number, mau: string, them = '') {
  const h = w * 0.62, a = w / 2;
  const p = [
    [x - a * 0.55, y - h * 0.45], [x + a * 0.55, y - h * 0.45], [x + a, y - h * 0.12],
    [x, y + h * 0.55], [x - a, y - h * 0.12],
  ].map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ');
  return `<polygon points="${p}" fill="${thoat(mau)}" stroke="rgba(255,255,255,.75)" stroke-width="1" stroke-linejoin="round" ${them}/>`
    + `<polyline points="${(x - a).toFixed(1)},${(y - h * 0.12).toFixed(1)} ${(x + a).toFixed(1)},${(y - h * 0.12).toFixed(1)}" stroke="rgba(255,255,255,.5)" stroke-width=".8" fill="none"/>`;
}

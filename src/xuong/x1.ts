// Phần dùng chung của ba dụng cụ 3D nhóm X1 trong Xưởng: kính lúp, khúc xạ kế, kính phân cực.
// Thuần DOM, không import three.js: lớp 3D (src/3d/xuong/{lup,kxk,pc}.ts) chỉ nạp lười bên trong gan(). Nằm ngoài
// src/xuong/dung-cu/ để nap.ts không coi là một dụng cụ. Không có số liệu riêng ở đây.
import type { DaGame } from '../game/kiem-dinh.ts';
import { h } from './quang-2d.ts';

const CSS = `
.x1-goc{position:absolute;inset:0;display:grid;grid-template-rows:minmax(0,1fr) minmax(0,1fr);grid-template-columns:minmax(0,1fr)}
.x1-goc[data-ngang]{grid-template-rows:minmax(0,1fr);grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}
.x1-goc[data-mot]{grid-template-rows:minmax(0,1fr);grid-template-columns:minmax(0,1fr)}
.x1-goc[data-khong3d] .x1-san{display:none}
.x1-goc[data-khong3d]{grid-template-rows:minmax(0,1fr);grid-template-columns:minmax(0,1fr)}
.x1-san,.x1-mat{position:relative;min-width:0;min-height:0;overflow:hidden}
.x1-mat canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.x1-cho{position:absolute;inset:0;display:grid;place-items:center;margin:0;padding:1rem;text-align:center;color:#d9e2e6;font-size:.9rem;line-height:1.5}
.x1-nhan{position:absolute;left:.6rem;top:.5rem;z-index:2;margin:0;display:flex;align-items:center;gap:.4rem;font-size:.85rem;line-height:1.3;color:#fff;pointer-events:none;max-width:calc(100% - 1.2rem)}
.x1-nhan[hidden]{display:none}
.x1-nhan i{flex:none;width:.7rem;height:.7rem;border-radius:50%;background:var(--x1-mau,#8fa3ad);box-shadow:0 0 0 1px rgba(255,255,255,.6)}
.x1-goi-y{position:absolute;left:.6rem;right:.6rem;bottom:.45rem;z-index:2;margin:0;font-size:.8rem;line-height:1.4;color:#c9d4d9;pointer-events:none}
.x1-minh-hoa{position:absolute;right:.6rem;top:.5rem;z-index:2;margin:0;font-size:.75rem;color:#aebbc1;pointer-events:none}
.x1-mo{opacity:.45}
.x1-thieu{margin:0;padding:.5rem .7rem;font-size:.9rem;line-height:1.55;background:var(--nen,#f2f4f1);border-left:3px solid var(--ke,#c5cfcb);border-radius:4px}
.x1-thieu[hidden]{display:none}
.x1-so-tay{margin:0;font-size:.9rem;line-height:1.6;color:var(--phu,#52646b)}
.x1-so-tay b{font-weight:500;color:var(--muc,#13212a)}
.x1-xoay{display:flex;flex-wrap:wrap;gap:.4rem}
.x1-bai{margin:0;font-size:.9rem;line-height:1.6}
.x1-bai summary{cursor:pointer;padding:.72rem 0}
.x1-bai ul{margin:.25rem 0 0;padding-left:1.1rem}
.x1-bai li{margin:.2rem 0}
@media (prefers-reduced-motion:no-preference){.x1-san canvas{transition:opacity .2s}}
`;

export function napCssX1() {
  if (document.getElementById('x1-css')) return;
  document.head.append(h('style', { id: 'x1-css', text: CSS }));
}

/** Một khoang trong vùng nhìn: phần 3D (san) và phần 2D (mat). */
export type BoCuc = {
  goc: HTMLElement;
  san: HTMLElement;
  mat: HTMLElement;
  /** 3D không chạy được (không WebGL, lỗi): ẩn phần 3D, phần 2D chiếm cả vùng. */
  khong3D(): void;
  huy(): void;
};

/**
 * Chia vùng nhìn: 3D trên / 2D dưới (khung dọc, 375px), 3D trái / 2D phải (khung ngang, desktop).
 * mot = true: chỉ phần 3D (kính lúp), phần 2D dùng khi không có 3D.
 */
export function taoBoCuc(nhin: HTMLElement, mot = false): BoCuc {
  napCssX1();
  const san = h('div', { class: 'x1-san' });
  const mat = h('div', { class: 'x1-mat' });
  const goc = h('div', { class: 'x1-goc' }, san, mat);
  if (mot) goc.dataset.mot = '';
  nhin.append(goc);
  const ro = new ResizeObserver(() => {
    const r = goc.getBoundingClientRect();
    const ngang = r.width > r.height * 1.25;
    if (ngang) goc.dataset.ngang = ''; else delete goc.dataset.ngang;
  });
  ro.observe(goc);
  return {
    goc, san, mat,
    khong3D() {
      goc.dataset.khong3d = '';
      if (mot) mat.hidden = false;
    },
    huy() { ro.disconnect(); goc.remove(); },
  };
}

/** Có WebGL không (thử tạo context rồi bỏ ngay). */
export function coWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const g = c.getContext('webgl2') ?? c.getContext('webgl');
    (g as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!g;
  } catch {
    return false;
  }
}

/** Nhãn tên đá ở góc khoang (khi so hai đá). */
export function nhanDa(cha: HTMLElement, d: Pick<DaGame, 'ten' | 'mau'>) {
  const el = h('p', { class: 'x1-nhan' }, h('i', { 'aria-hidden': 'true' }), d.ten);
  el.style.setProperty('--x1-mau', d.mau);
  cha.append(el);
  return {
    el,
    dat(x: Pick<DaGame, 'ten' | 'mau'>) {
      el.lastChild!.textContent = x.ten;
      el.style.setProperty('--x1-mau', x.mau);
    },
  };
}

/** Làm mờ phần núm khi đá không có dữ liệu cho dụng cụ (inert: bỏ qua khi Tab). */
export function datMo(el: HTMLElement, mo: boolean) {
  el.classList.toggle('x1-mo', mo);
  el.inert = mo;
}

/** Hạt giống ổn định theo slug (góc trục đá, hướng vùng căng): cùng đá thì cùng hình mỗi lần. */
export const hatSlug = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Bỏ dấu cách thừa, bỏ phần trong ngoặc đã che tên ("(ẩn tên)"). */
export const gonChu = (s: string) => s.replace(/\s*\(ẩn tên\)/gu, '').replace(/\s+/g, ' ').trim();

/** Gom lần gọi ghiDo: chỉ ghi khi người dùng đã thao tác, và chỉ khi câu đổi (trang tự gộp trong 30 phút). */
export function taoGhi(ghi: (tom: string) => void) {
  let cu = '';
  let id = 0;
  return {
    ghi(tom: string | null) {
      clearTimeout(id);
      if (!tom || tom === cu) return;
      id = window.setTimeout(() => { cu = tom; ghi(tom); }, 600);
    },
    huy() { clearTimeout(id); },
  };
}

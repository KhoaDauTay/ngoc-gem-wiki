// Phần dùng chung của ba dụng cụ 3D X1 nhóm B: kính lưỡng sắc, chất lỏng nặng, đèn UV (src/xuong/dung-cu/).
// Nằm ngoài dung-cu/ để nap.ts không coi là một dụng cụ. File này KHÔNG import three ở mức module: mọi phần 3D tải
// bằng import() lúc cần, nên phần 2D (khung vùng nhìn, thị kính HTML, sơ đồ) hiện trước, 3D phủ lên sau.
// Không số liệu riêng: dụng cụ đọc mọi số từ DaGame / DungCu (dữ liệu game).
import type { DaGame } from '../game/kiem-dinh.ts';
import type { SanKhau, TuyChonSanKhau } from '../3d/xuong/san-khau.ts';
import type * as THREE_NS from 'three';
import { tao } from './can-do-2d.ts';

export const giamCD = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Chữ bài đã che tên đá ("(ẩn tên) hồng") → bỏ phần che để đọc được. */
export const boChe = (s: string) => s.replace(/\(ẩn tên\)\s*/gu, '').replace(/\s{2,}/g, ' ').trim();
export const hoaDau = (s: string) => (s ? s.charAt(0).toLocaleUpperCase('vi') + s.slice(1) : s);

/** Khung vùng nhìn: lớp sân khấu (2D trước, 3D thay khi sẵn) + lớp phủ HTML (thị kính, nhãn). */
export type KhungX1 = {
  goc: HTMLElement;
  /** Lớp sân khấu: chứa hình 2D, rồi canvas 3D. */
  san: HTMLElement;
  /** Lớp phủ HTML trên sân khấu (không chặn kéo trừ phần tử có pointer-events). */
  phu: HTMLElement;
};

export function taoKhung(nhin: HTMLElement, nhan: string): KhungX1 {
  napCssX1();
  const san = tao('div', { class: 'x1-san' });
  const phu = tao('div', { class: 'x1-phu' });
  const goc = tao('div', { class: 'x1-khung', role: 'group', 'aria-label': nhan }, san, phu);
  nhin.append(goc);
  return { goc, san, phu };
}

/**
 * Mở sân khấu 3D trong `cha` (import lười). null = không có WebGL hay lỗi tải: dụng cụ giữ hình 2D.
 * `huyRoi()` trả true = phiên đã huỷ trong lúc tải (sân khấu vừa tạo bị dọn ngay).
 */
export async function moSanKhau(cha: HTMLElement, tc: TuyChonSanKhau, huyRoi: () => boolean): Promise<SanKhau | null> {
  try {
    const m = await import('../3d/xuong/san-khau.ts');
    if (huyRoi()) return null;
    const s = m.taoSanKhau(cha, tc);
    if (huyRoi()) { s.huy(); return null; }
    return s;
  } catch (e) {
    console.info('[xuong 3D] không mở được sân khấu, giữ hình 2D', e);
    return null;
  }
}

/** Viên đá thứ hai (đá "So với…"): sân khấu chỉ giữ một viên, viên này do dụng cụ tự dựng bằng cùng module đá. */
export type DaPhu = {
  slug: string;
  nhom: THREE_NS.Group;
  xoay: THREE_NS.Group;
  mesh: THREE_NS.Mesh;
  vatLieu: import('../3d/da/vat-lieu-da').VatLieuDaV14;
  nuaCao: number;
  huy(): void;
};

const hatSlug = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Dựng viên đá phụ trong cảnh của sân khấu (đáy chạm sàn tại viTri nếu không đưa y). null = lỗi. */
export async function taoDaPhu(
  san: SanKhau, d: DaGame, tc: { tiLe?: number; viTri?: [number, number, number] } = {},
): Promise<DaPhu | null> {
  try {
    const [THREE, { thongSoTuDa }, { khoiDa }, { taoVatLieuDa }, { chuanBiCanh }, { hatGiong }] = await Promise.all([
      import('three'),
      import('../3d/xuong/thuan.ts'),
      import('../3d/da/hinh'),
      import('../3d/da/vat-lieu-da'),
      import('../3d/hieu-nang'),
      import('../3d/hop-dong'),
    ]);
    const ts = thongSoTuDa(d);
    const k = khoiDa(ts, hatGiong(hatSlug(d.slug)));
    const v = await taoVatLieuDa(san.nguCanh, ts, k);
    const nuaCao = (k.dinh + k.day) / 2;
    const mesh = new THREE.Mesh(k.hinh, v.vatLieu);
    mesh.position.y = (k.day - k.dinh) / 2;
    const xoay = new THREE.Group();
    xoay.add(mesh);
    const nhom = new THREE.Group();
    nhom.add(xoay);
    const tiLe = tc.tiLe ?? 1;
    nhom.scale.setScalar(tiLe);
    const p = tc.viTri ?? [0, nuaCao * tiLe, 0];
    nhom.position.set(p[0], p[1], p[2]);
    v.ganMesh(mesh);
    if (ts.daSac) v.capNhatDaSac(ts.daSac);
    nhom.visible = false;
    san.canh.add(nhom);
    try { await chuanBiCanh(san.renderer, san.canh, san.may); } catch { /* vẽ thẳng */ }
    try { v.kiemBienDich(san.renderer); } catch { /* giữ vật liệu */ }
    nhom.visible = true;
    const go = san.them({
      capNhat: (dt, t, dtTho) => !!v.capNhat?.(dt, t, dtTho),
      doiBac: (b) => v.doiBac?.(b),
      huy() { /* dọn ở huy() của viên đá */ },
    });
    san.ve();
    let daHuy = false;
    return {
      slug: d.slug, nhom, xoay, mesh, nuaCao, vatLieu: v,
      huy() {
        if (daHuy) return;
        daHuy = true;
        go();
        nhom.removeFromParent();
        v.huy();
        k.hinh.dispose();
        san.ve();
      },
    };
  } catch (e) {
    console.info('[xuong 3D] không dựng được viên đá thứ hai', e);
    return null;
  }
}

/** Hộp chữ "chưa có dữ liệu" trong vùng nhìn, phần còn lại làm mờ. */
export function hopThieu(chu: string): HTMLElement {
  return tao('div', { class: 'x1-thieu' }, tao('p', { text: chu }));
}

/** Nhãn "minh hoạ" nhỏ ở góc vùng nhìn (quy ước trình bày, không phải số đo). */
export function nhanMinhHoa(chu = 'Màu nền, tốc độ: minh hoạ'): HTMLElement {
  return tao('p', { class: 'x1-minh-hoa', text: chu });
}

const CSS = `
.x1-khung{position:relative;width:100%;height:100%;min-height:inherit;overflow:hidden;border-radius:10px}
.x1-san{position:absolute;inset:0;display:grid;place-items:center}
.x1-san>svg{width:100%;height:100%;display:block}
.x1-phu{position:absolute;inset:0;pointer-events:none;font-family:var(--sans,system-ui,sans-serif)}
.x1-phu>*{pointer-events:auto}
.x1-minh-hoa{position:absolute;left:.6rem;top:.5rem;margin:0;font-size:.75rem;color:#c9d4d9;opacity:.85;pointer-events:none}
.x1-thieu{position:absolute;inset:0;display:grid;place-items:center;padding:1.5rem;text-align:center;color:#e6edf0;background:rgba(19,33,42,.55)}
.x1-thieu p{margin:0;max-width:28ch;line-height:1.6}
.x1-num{display:grid;gap:.75rem;font-family:var(--sans,system-ui,sans-serif)}
.x1-num[data-mo] fieldset,.x1-num[data-mo] .x1-mo-duoc{opacity:.45;pointer-events:none}
.x1-num h3,.x1-visao h3{font:500 1rem/1.3 var(--serif,Georgia,serif);margin:0}
.x1-ghi{margin:0;padding-left:1.2rem;line-height:1.6;font-variant-numeric:tabular-nums}
.x1-ghi:empty{display:none}
.x1-chu{margin:0;color:var(--phu);font-size:.9rem;line-height:1.6}
.x1-visao{display:grid;gap:.5rem;font-family:var(--sans,system-ui,sans-serif)}
.x1-visao svg{display:block;width:100%;height:auto}
.x1-visao svg text{font-family:var(--sans,system-ui,sans-serif);font-variant-numeric:tabular-nums}
.x1-canh-bao{margin:0;padding:.5rem .7rem;border-left:3px solid #b5602b;background:color-mix(in oklab,#b5602b 8%,var(--nhan,#fff));font-size:.9rem;line-height:1.55}
`;

export function napCssX1() {
  if (document.getElementById('x1-css')) return;
  document.head.append(tao('style', { id: 'x1-css', text: CSS }));
}

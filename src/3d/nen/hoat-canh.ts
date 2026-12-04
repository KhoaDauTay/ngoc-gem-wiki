// Hoạt cảnh: bộ lerp có theo dõi độ lệch (vòng vẽ theo yêu cầu dừng khi mọi lerp hội tụ, chuyển từ ban-3d.ts V14),
// tween và đường cung (P5). Máy quay, đá và dụng cụ của bàn KHÔNG dùng tween riêng (rAF riêng trễ một khung): chúng
// chạy trong capNhat của vòng vẽ (may-quay.ts, tap-trung.ts); tween dùng cho hoạt cảnh lẻ của dụng cụ (P3).
import type * as THREE from 'three';
import type { NguCanh } from '../hop-dong';

export type BoLerp = {
  /** Đặt lại độ lệch đầu mỗi khung. */
  batDau(): void;
  /** Độ lệch lớn nhất của khung (mọi lerp). */
  lech(): number;
  /** Độ lệch lớn nhất của các lerp đánh dấu laVat (vật dịch chuyển: cần vẽ lại bóng). */
  lechVat(): number;
  /** Ghi một độ lệch tự tính. */
  ghi(d: number, laVat?: boolean): void;
  L(a: number, b: number, k: number, laVat?: boolean): number;
  LV(v: THREE.Vector3, dich: THREE.Vector3, k: number, laVat?: boolean): void;
  LC(c: THREE.Color, dich: THREE.Color, k: number): void;
};

export function taoBoLerp(): BoLerp {
  let lech = 0;
  let lechVat = 0;
  const ghi = (d: number, laVat = false) => {
    if (d > lech) lech = d;
    if (laVat && d > lechVat) lechVat = d;
  };
  return {
    batDau() { lech = 0; lechVat = 0; },
    lech: () => lech,
    lechVat: () => lechVat,
    ghi,
    L(a, b, k, laVat = false) {
      const d = Math.abs(b - a);
      ghi(d, laVat);
      return d < 1e-4 ? b : a + (b - a) * k;
    },
    LV(v, dich, k, laVat = false) {
      const d = v.distanceTo(dich);
      ghi(d, laVat);
      if (d < 1e-4) v.copy(dich);
      else v.lerp(dich, k);
    },
    LC(c, dich, k) {
      const d = Math.abs(c.r - dich.r) + Math.abs(c.g - dich.g) + Math.abs(c.b - dich.b);
      ghi(d);
      if (d < 1e-4) c.copy(dich);
      else c.lerp(dich, k);
    },
  };
}

/** smoothstep, không vọt. */
export const em = (p: number) => { const x = Math.min(1, Math.max(0, p)); return x * x * (3 - 2 * x); };
export const easeOutCubic = (p: number) => { const x = Math.min(1, Math.max(0, p)); return 1 - (1 - x) ** 3; };

let soTween = 0;
/** Tween ms mili giây (giảm chuyển động: nhảy thẳng tới cuối). Giữ vòng vẽ trong lúc chạy. */
export function tween(nc: NguCanh, ms: number, f: (p: number) => void, ease: (p: number) => number = easeOutCubic): { huy(): void; xong: Promise<void> } {
  const id = `tween-${++soTween}`;
  let raf = 0;
  let ket: () => void = () => undefined;
  const xong = new Promise<void>((r) => (ket = r));
  const dung = () => { cancelAnimationFrame(raf); nc.giuVe(id, false); ket(); };
  if (nc.giam.matches || ms <= 0) {
    f(1);
    nc.yeuCauVe();
    ket();
    return { huy() { /* đã xong */ }, xong };
  }
  const bd = performance.now();
  nc.giuVe(id, true);
  const buoc = (t: number) => {
    const p = Math.min(1, Math.max(0, (t - bd) / ms));
    f(ease(p));
    if (p < 1) raf = requestAnimationFrame(buoc);
    else dung();
  };
  raf = requestAnimationFrame(buoc);
  return { huy: dung, xong };
}

/**
 * Đưa obj tới toi theo đường cung: vị trí ease-out cubic, độ cao cộng thêm caoNhac·sin(πp) (nhấc lên rồi hạ xuống).
 * Không cấp phát mỗi khung (chỉ giữ 6 số). Ngắt được (huy); giảm chuyển động thì đặt thẳng tới đích.
 */
export function duongCung(nc: NguCanh, obj: THREE.Object3D, toi: THREE.Vector3, caoNhac: number, ms: number): { huy(): void; xong: Promise<void> } {
  const x0 = obj.position.x, y0 = obj.position.y, z0 = obj.position.z;
  const x1 = toi.x, y1 = toi.y, z1 = toi.z;
  let pTho = 0;
  const bd = performance.now();
  return tween(nc, ms, (p) => {
    // Độ nhấc theo thời gian thật (không theo p đã ease), để đỉnh cung nằm giữa quãng.
    pTho = Math.min(1, (performance.now() - bd) / Math.max(1, ms));
    obj.position.set(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p + Math.sin(pTho * Math.PI) * caoNhac * (p < 1 ? 1 : 0), z0 + (z1 - z0) * p);
  });
}

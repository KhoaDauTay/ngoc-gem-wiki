// Tương tác trên cảnh ở góc toàn bàn (P5, V15): raycast hitbox của dụng cụ.
//  - Rê chuột (chỉ máy có chuột: hover + pointer fine): dụng cụ nhấc 0,03 trong 150 ms (tap-trung.datRe), con trỏ pointer,
//    phát 're'. Không viền shell, không nhãn 3D (review D-4).
//  - Bấm hoặc chạm (nhấn rồi nhả tại chỗ, lệch < 6 px, < 600 ms): phát 'chon'. Dụng cụ bị chặn với hình thức mẫu vẫn
//    chọn được (R5, V14): chặn lúc áp, không chặn lúc chọn.
// Sự kiện gắn trên khung chứa canvas (ban-tham-dinh.ts bắt con trỏ vào khung đó khi kéo xoay đá).
// pointermove không cấp phát: raycast gom về một lần mỗi khung hình, mảng kết quả và vector dùng lại.
import * as THREE from 'three';
import type { DungCu3D, MaDungCu, NguCanh, PhanCanh } from '../hop-dong';

export type TuongTac = PhanCanh & {
  on(su: 'chon' | 're', cb: (ma: MaDungCu | null) => void): () => void;
  /** Bật khi đang ở góc toàn bàn. */
  datBat(bat: boolean): void;
};

const LECH_BAM = 6;
const MS_BAM = 600;

export function taoTuongTac(nc: NguCanh, dungCu: DungCu3D[], o: { re?(ma: MaDungCu | null): void } = {}): TuongTac {
  const { canvas, may } = nc;
  const el = canvas.parentElement ?? canvas;
  const coChuot = matchMedia('(hover: hover) and (pointer: fine)');
  const ray = new THREE.Raycaster();
  const v2 = new THREE.Vector2();
  const kq: THREE.Intersection[] = [];
  const nghe = { chon: new Set<(ma: MaDungCu | null) => void>(), re: new Set<(ma: MaDungCu | null) => void>() };
  let bat = true;
  let re: MaDungCu | null = null;

  // Vật để raycast: hitbox (P3: mesh vô hình to hơn mô hình 30%) nếu đã gắn vào nhóm; không thì cả nhóm.
  const dich: THREE.Object3D[] = [];
  const maCua = new Map<THREE.Object3D, MaDungCu>();
  function dungDich() {
    dich.length = 0;
    maCua.clear();
    for (const dc of dungCu) {
      const hb = dc.hitbox as THREE.Mesh;
      const dungHb = !!hb && !!hb.parent && !!hb.geometry;
      dich.push(dungHb ? hb : dc.nhom);
      maCua.set(dc.nhom, dc.ma);
      if (dungHb) maCua.set(hb, dc.ma);
    }
  }
  dungDich();

  /** Dụng cụ dưới điểm (x, y) px CSS trong khung; chỉ dụng cụ đang hiện. */
  function trung(x: number, y: number): MaDungCu | null {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return null;
    v2.set((x / w) * 2 - 1, -(y / h) * 2 + 1);
    ray.setFromCamera(v2, may);
    kq.length = 0;
    ray.intersectObjects(dich, true, kq);
    for (const k of kq) {
      let x0: THREE.Object3D | null = k.object;
      while (x0) {
        const ma = maCua.get(x0);
        if (ma) {
          const dc = dungCu.find((d) => d.ma === ma);
          if (dc && dc.nhom.visible) return ma;
          break;
        }
        x0 = x0.parent;
      }
    }
    return null;
  }

  function datRe(ma: MaDungCu | null) {
    if (ma === re) return;
    re = ma;
    el.style.cursor = ma ? 'pointer' : '';
    o.re?.(ma);
    for (const cb of nghe.re) cb(ma);
  }

  // Toạ độ trong khung: chỉ nhận sự kiện có đích là khung hay canvas (offsetX khi đó tính từ góc khung, không cấp phát).
  const trongKhung = (e: PointerEvent) => e.target === el || e.target === canvas;

  let choRe = false;
  let reX = 0, reY = 0;
  let idRaf = 0;
  const xetRe = () => {
    choRe = false;
    if (!bat) return;
    datRe(trung(reX, reY));
  };
  const diChuyen = (e: PointerEvent) => {
    if (!bat || e.pointerType !== 'mouse' || !coChuot.matches || e.buttons !== 0) return;
    if (!trongKhung(e)) {
      datRe(null);
      return;
    }
    reX = e.offsetX;
    reY = e.offsetY;
    if (!choRe) {
      choRe = true;
      idRaf = requestAnimationFrame(xetRe);
    }
  };
  const roi = () => datRe(null);

  let bam: { id: number; x: number; y: number; t: number } | null = null;
  const nhan = (e: PointerEvent) => {
    if (!bat || e.button !== 0 || !trongKhung(e)) return;
    bam = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  };
  const nha = (e: PointerEvent) => {
    const b = bam;
    bam = null;
    if (!b || !bat || e.pointerId !== b.id || e.button !== 0) return;
    if (Math.abs(e.clientX - b.x) > LECH_BAM || Math.abs(e.clientY - b.y) > LECH_BAM || performance.now() - b.t > MS_BAM) return;
    // Khung có thể đã bắt con trỏ (đích là khung): toạ độ tính lại từ khung.
    const r = el.getBoundingClientRect();
    const ma = trung(e.clientX - r.left - (canvas.offsetLeft || 0), e.clientY - r.top - (canvas.offsetTop || 0));
    if (!ma) return;
    for (const cb of nghe.chon) cb(ma);
  };
  const huyBam = () => { bam = null; };

  el.addEventListener('pointermove', diChuyen);
  el.addEventListener('pointerleave', roi);
  el.addEventListener('pointerdown', nhan);
  el.addEventListener('pointerup', nha);
  el.addEventListener('pointercancel', huyBam);

  return {
    on(su, cb) {
      nghe[su].add(cb);
      return () => nghe[su].delete(cb);
    },
    datBat(b) {
      bat = b;
      if (!b) {
        datRe(null);
        bam = null;
      } else dungDich();
    },
    huy() {
      cancelAnimationFrame(idRaf);
      el.removeEventListener('pointermove', diChuyen);
      el.removeEventListener('pointerleave', roi);
      el.removeEventListener('pointerdown', nhan);
      el.removeEventListener('pointerup', nha);
      el.removeEventListener('pointercancel', huyBam);
      el.style.cursor = '';
      nghe.chon.clear();
      nghe.re.clear();
    },
  };
}

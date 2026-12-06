// Tương tác trên cảnh ở góc toàn bàn (P5, V15): raycast hitbox của dụng cụ.
//  - Rê chuột (chỉ máy có chuột: hover + pointer fine): dụng cụ nhấc 0,03 trong 150 ms (tap-trung.datRe), con trỏ pointer,
//    phát 're'. Không viền shell, không nhãn 3D (review D-4).
//  - Bấm hoặc chạm (nhấn rồi nhả tại chỗ, lệch < 6 px, < 600 ms): phát 'chon'. Dụng cụ bị chặn với hình thức mẫu vẫn
//    chọn được (R5, V14): chặn lúc áp, không chặn lúc chọn.
// Sự kiện gắn trên khung chứa canvas (ban-tham-dinh.ts bắt con trỏ vào khung đó khi kéo xoay đá).
// pointermove không cấp phát: raycast gom về một lần mỗi khung hình, mảng kết quả và vector dùng lại.
// Hai ngón (kế hoạch hiệu ứng 3D 3.1, chỉ khi datHaiNgon(true), tức đang soi kính lúp): chụm/mở hai ngón → 'hai-ngon'
// với tiLe (khoảng cách hai ngón so với lần báo trước, > 1 = mở ra), kéo hai ngón dọc → dy (px CSS, dương = xuống).
// Chỉ báo, không tự đổi gì: ban-tham-dinh.ts đổi độ phóng (datPhong) và núm lấy nét (datTieuCu) rồi đẩy lại xuống
// cảnh, như mọi thao tác khác. 'bat-dau' báo ngay khi ngón thứ hai chạm (UI huỷ lần kéo xoay một ngón đang chạy),
// 'het' khi một trong hai ngón nhấc. Không quán tính, không tự xoay về (D-5).
import * as THREE from 'three';
import type { DungCu3D, MaDungCu, NguCanh, PhanCanh } from '../hop-dong';

/** Một lần báo hai ngón. Đối tượng dùng lại giữa các lần báo: đọc ngay trong callback, không giữ. */
export type HaiNgon = { pha: 'bat-dau' | 'doi' | 'het'; tiLe: number; dy: number };

export type TuongTac = PhanCanh & {
  on(su: 'chon' | 're', cb: (ma: MaDungCu | null) => void): () => void;
  on(su: 'hai-ngon', cb: (c: HaiNgon) => void): () => void;
  /** Bật khi đang ở góc toàn bàn. */
  datBat(bat: boolean): void;
  /** Bật nhận hai ngón (đang soi kính lúp). */
  datHaiNgon(bat: boolean): void;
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
  const ngheHai = new Set<(c: HaiNgon) => void>();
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

  // ---- Hai ngón (kính lúp) ----
  let haiBat = false;
  const idCham: [number, number] = [-1, -1];
  const xCham = new Float64Array(2), yCham = new Float64Array(2);
  let soCham = 0, dTruoc = 0, myTruoc = 0;
  const bao: HaiNgon = { pha: 'het', tiLe: 1, dy: 0 };
  const phat = (pha: HaiNgon['pha'], tiLe: number, dy: number) => {
    bao.pha = pha; bao.tiLe = tiLe; bao.dy = dy;
    for (const cb of ngheHai) cb(bao);
  };
  const khoang = () => Math.hypot(xCham[0] - xCham[1], yCham[0] - yCham[1]);
  const oCham = (id: number) => (idCham[0] === id ? 0 : idCham[1] === id ? 1 : -1);
  function datLaiCham(bao0: boolean) {
    const dangHai = soCham === 2;
    idCham[0] = idCham[1] = -1;
    soCham = 0;
    if (dangHai && bao0) phat('het', 1, 0);
  }
  const chamXuong = (e: PointerEvent) => {
    if (!haiBat || e.pointerType !== 'touch' || soCham >= 2 || oCham(e.pointerId) >= 0) return;
    const i = idCham[0] < 0 ? 0 : 1;
    idCham[i] = e.pointerId;
    xCham[i] = e.clientX;
    yCham[i] = e.clientY;
    soCham++;
    if (soCham === 2) {
      dTruoc = Math.max(1, khoang());
      myTruoc = (yCham[0] + yCham[1]) / 2;
      phat('bat-dau', 1, 0);
    }
  };
  const chamDi = (e: PointerEvent) => {
    if (soCham === 0) return;
    const i = oCham(e.pointerId);
    if (i < 0) return;
    xCham[i] = e.clientX;
    yCham[i] = e.clientY;
    if (soCham < 2) return;
    const d = Math.max(1, khoang());
    const my = (yCham[0] + yCham[1]) / 2;
    const tiLe = d / dTruoc, dy = my - myTruoc;
    if (Math.abs(tiLe - 1) < 1e-3 && Math.abs(dy) < 0.5) return;
    dTruoc = d;
    myTruoc = my;
    phat('doi', tiLe, dy);
  };
  const chamLen = (e: PointerEvent) => {
    if (oCham(e.pointerId) < 0) return;
    // Một ngón nhấc: kết thúc cả cử chỉ (ngón còn lại không tự thành kéo xoay giữa chừng).
    datLaiCham(true);
  };

  el.addEventListener('pointerdown', chamXuong, true);
  el.addEventListener('pointermove', chamDi, true);
  el.addEventListener('pointerup', chamLen, true);
  el.addEventListener('pointercancel', chamLen, true);
  el.addEventListener('pointermove', diChuyen);
  el.addEventListener('pointerleave', roi);
  el.addEventListener('pointerdown', nhan);
  el.addEventListener('pointerup', nha);
  el.addEventListener('pointercancel', huyBam);

  return {
    on(su: 'chon' | 're' | 'hai-ngon', cb: ((ma: MaDungCu | null) => void) | ((c: HaiNgon) => void)) {
      if (su === 'hai-ngon') {
        const f = cb as (c: HaiNgon) => void;
        ngheHai.add(f);
        return () => { ngheHai.delete(f); };
      }
      const f = cb as (ma: MaDungCu | null) => void;
      nghe[su].add(f);
      return () => { nghe[su].delete(f); };
    },
    datHaiNgon(b) {
      if (b === haiBat) return;
      haiBat = b;
      if (!b) datLaiCham(true);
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
      el.removeEventListener('pointerdown', chamXuong, true);
      el.removeEventListener('pointermove', chamDi, true);
      el.removeEventListener('pointerup', chamLen, true);
      el.removeEventListener('pointercancel', chamLen, true);
      ngheHai.clear();
      el.style.cursor = '';
      nghe.chon.clear();
      nghe.re.clear();
    },
  };
}

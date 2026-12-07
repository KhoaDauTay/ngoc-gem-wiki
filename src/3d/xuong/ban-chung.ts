// Phần chung của hai bàn 3D Xưởng (ban-phan-loai.ts, ban-phan-cap.ts): ngữ cảnh vẽ theo yêu cầu (src/3d/nen,
// bậc Vừa như Kho, không tự hạ bậc), môi trường studio, đèn bàn và một đèn nhấn dời được, máy quay quỹ đạo có tween
// và lệch nhẹ theo con trỏ, đồng hồ hoạt cảnh chạy trong vòng vẽ (ban-thuan.ts), viên đá từ src/3d/da (chỉ import),
// chạm chọn vật bằng raycast. Không vẽ khi đứng yên: vòng vẽ chỉ chạy tiếp khi đồng hồ còn hoạt cảnh hay máy quay
// chưa tới đích. Lớp 3D chỉ là lớp thêm: trang giữ nguyên nút DOM; bậc Thấp, không WebGL2, giảm chuyển động thì
// trang không gọi module này (xem nenMo3D).
import * as THREE from 'three';
import type { NguCanhDayDu } from '../nen/renderer';
import { taoNguCanh } from '../nen/renderer';
import { taoMoiTruong } from '../nen/moi-truong';
import { veChu } from '../nen/chu-canvas';
import { hatGiong, type PhanCanh } from '../hop-dong';
import { khoiDa } from '../da/hinh';
import { taoVatLieuDa, type VatLieuDaV14 } from '../da/vat-lieu-da';
import { chuanBiCanh } from '../hieu-nang';
import { thongSoTuDa, viTriMay, tienToi, type DaSanKhau, type QuyDao } from './thuan';
import { emVaoRa, lechTheoTro, saoQuyDao, taoDongHo, tronQuyDao, type DongHo } from './ban-thuan';

export const NEN_BAN = '#16242d';
const DEBUG = typeof location !== 'undefined' && new URLSearchParams(location.search).get('debug') === 'hieu-nang';

export type TuyChonBan = {
  /** Mất context, lỗi dựng: trang gỡ lớp 3D và giữ giao diện 2D. */
  khiLoi(): void;
  /** Chạm (không kéo) trúng vật có userData.chon: trả giá trị đó. */
  khiCham?(gt: string): void;
  fov?: number;
};

export type Ban3D = {
  nc: NguCanhDayDu;
  canh: THREE.Scene;
  dongHo: DongHo;
  /** Đèn nhấn (spot) dời tới vật đang thao tác; cường độ do lớp gọi đặt. */
  denNhan: THREE.SpotLight;
  /** Bay máy quay tới quỹ đạo q trong ms (0 = đặt ngay). */
  bayMay(q: QuyDao, ms: number): void;
  /** Quỹ đạo đích hiện tại (sau khi bay xong). */
  readonly mayDich: QuyDao;
  /** Thêm phần cảnh (capNhat trả true khi còn động). Trả hàm gỡ. */
  them(p: PhanCanh): () => void;
  ve(): void;
  /** Biên dịch shader trước khi hiện vật mới (nối đuôi, không chặn). */
  bienDich(): Promise<void>;
  /** Chạy fn sau lượt biên dịch đang chạy (huỷ vật liệu an toàn khi đổi nhanh). */
  sauBienDich(fn: () => void): void;
  daDung(): boolean;
  huy(): void;
};

export function moBan(khung: HTMLElement, tc: TuyChonBan): Ban3D {
  const t0 = performance.now();
  soBanMo++;
  let loi = false;
  const baoLoi = () => { if (!loi) { loi = true; tc.khiLoi(); } };
  const nc = taoNguCanh(khung, {
    bac: 'vua', nen: NEN_BAN, bong: false, tuDieuChinh: false,
    may: { fov: tc.fov ?? 32, gan: 0.05, xa: 60 },
    khiMatContext: baoLoi, khiPhucHoi: baoLoi,
  });
  const { canh, may, canvas, renderer } = nc;
  renderer.toneMappingExposure = 1.05;
  const moiTruong = taoMoiTruong(nc, 'kho');
  canh.environmentIntensity = 0.8;

  // Đèn: trời / đất nhẹ, đèn chính trên-trái, đèn nhấn hẹp dời được.
  const troi = new THREE.HemisphereLight('#dfe8ee', '#2a2622', 0.9);
  const chinh = new THREE.DirectionalLight('#fff6ea', 1.6);
  chinh.position.set(-3, 6, 4);
  const denNhan = new THREE.SpotLight('#fff3c4', 0, 9, THREE.MathUtils.degToRad(16), 0.6, 1.4);
  denNhan.position.set(0, 4.5, 1.5);
  canh.add(troi, chinh, denNhan, denNhan.target);

  const dongHo = taoDongHo();
  const phan: PhanCanh[] = [moiTruong];

  // ---- Máy quay ----
  const tu: QuyDao = { nhin: [0, 0, 0], ngang: 0, cao: 0.6, cach: 6 };
  const dich: QuyDao = saoQuyDao(tu);
  const hien: QuyDao = saoQuyDao(tu);
  let lechNgang = 0, lechCao = 0, muonNgang = 0, muonCao = 0;
  const vt: [number, number, number] = [0, 0, 0];
  const apMay = () => {
    const q = { nhin: hien.nhin, ngang: hien.ngang + lechNgang, cao: hien.cao + lechCao, cach: hien.cach };
    viTriMay(q, vt);
    may.position.set(vt[0], vt[1], vt[2]);
    may.lookAt(hien.nhin[0], hien.nhin[1], hien.nhin[2]);
  };
  const bayMay = (q: QuyDao, ms: number) => {
    Object.assign(tu, saoQuyDao(hien));
    Object.assign(dich, saoQuyDao(q));
    if (ms <= 0) { Object.assign(hien, saoQuyDao(q)); apMay(); nc.yeuCauVe(); return; }
    dongHo.them('may', ms, (p) => { tronQuyDao(tu, dich, emVaoRa(p), hien); apMay(); });
    nc.yeuCauVe();
  };
  apMay();

  // Rê chuột: lệch nhẹ theo vị trí con trỏ; chạm kéo ngang: lệch theo quãng kéo. Kéo dọc trên cảm ứng vẫn cuộn trang.
  canvas.style.touchAction = 'pan-y';
  let keo: { id: number; x: number; y: number; u0: number; dx: number } | null = null;
  const chuan = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1, ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1] as const;
  };
  const datLech = (u: number, v: number) => {
    [muonNgang, muonCao] = lechTheoTro(u, v);
    nc.yeuCauVe();
  };
  const xuong = (e: PointerEvent) => {
    keo = { id: e.pointerId, x: e.clientX, y: e.clientY, u0: muonNgang / 0.22, dx: 0 };
  };
  const di = (e: PointerEvent) => {
    if (keo && e.pointerId === keo.id) {
      keo.dx = Math.max(keo.dx, Math.hypot(e.clientX - keo.x, e.clientY - keo.y));
      if (e.pointerType === 'touch') {
        const r = canvas.getBoundingClientRect();
        datLech(keo.u0 - ((e.clientX - keo.x) / Math.max(1, r.width)) * 2, 0);
        return;
      }
    }
    if (e.pointerType === 'mouse') { const [u, v] = chuan(e); datLech(-u, v); }
  };
  const ray = new THREE.Raycaster();
  const diem = new THREE.Vector2();
  const len = (e: PointerEvent) => {
    const k = keo;
    keo = null;
    if (!k || k.id !== e.pointerId || k.dx > 6 || !tc.khiCham) return;
    const [u, v] = chuan(e);
    diem.set(u, -v);
    ray.setFromCamera(diem, may);
    for (const h of ray.intersectObjects(canh.children, true)) {
      let o: THREE.Object3D | null = h.object;
      while (o && o.userData.chon == null) o = o.parent;
      if (o && o.visible) { tc.khiCham(String(o.userData.chon)); return; }
    }
  };
  const roi = () => { if (!keo) datLech(0, 0); };
  const huyKeo = () => { keo = null; };
  canvas.addEventListener('pointerdown', xuong);
  canvas.addEventListener('pointermove', di);
  canvas.addEventListener('pointerup', len);
  canvas.addEventListener('pointercancel', huyKeo);
  canvas.addEventListener('pointerleave', roi);

  const phanMay: PhanCanh = {
    capNhat(dt, t) {
      const conHoat = dongHo.buoc(t);
      const n0 = lechNgang, c0 = lechCao;
      lechNgang = tienToi(lechNgang, muonNgang, dt, 6);
      lechCao = tienToi(lechCao, muonCao, dt, 6);
      if (Math.abs(lechNgang - muonNgang) < 1e-4) lechNgang = muonNgang;
      if (Math.abs(lechCao - muonCao) < 1e-4) lechCao = muonCao;
      const doiLech = lechNgang !== n0 || lechCao !== c0;
      if (doiLech || conHoat) apMay();
      return conHoat || lechNgang !== muonNgang || lechCao !== muonCao;
    },
    huy() { /* dọn ở huy() chung */ },
  };
  phan.push(phanMay);

  let daVeDau = false;
  let dangBienDich: Promise<unknown> = Promise.resolve();
  const ban: Ban3D = {
    nc, canh, dongHo, denNhan, bayMay,
    get mayDich() { return dich; },
    them(p) {
      phan.push(p);
      nc.yeuCauVe();
      return () => { const i = phan.indexOf(p); if (i >= 0) phan.splice(i, 1); };
    },
    ve: () => nc.yeuCauVe(),
    bienDich() {
      // Biên dịch xong (hay lỗi) thì xin một khung: vật mới hiện ngay, không chờ thao tác chuột mới vẽ.
      const p = dangBienDich.then(() => chuanBiCanh(renderer, canh, may)).catch(() => { /* vẽ thẳng */ })
        .then(() => { if (!nc.daDung()) nc.yeuCauVe(); });
      dangBienDich = p;
      return p;
    },
    sauBienDich(fn) { dangBienDich = dangBienDich.then(fn, fn); },
    daDung: () => nc.daDung(),
    huy() {
      canvas.removeEventListener('pointerdown', xuong);
      canvas.removeEventListener('pointermove', di);
      canvas.removeEventListener('pointerup', len);
      canvas.removeEventListener('pointercancel', huyKeo);
      canvas.removeEventListener('pointerleave', roi);
      dongHo.xongHet();
      canh.remove(troi, chinh, denNhan, denNhan.target);
      troi.dispose(); chinh.dispose(); denNhan.dispose();
      nc.huy(); // gọi huy() của mọi phần đã thêm
    },
  };
  if (DEBUG) (khung as HTMLElement & { __ban3d?: Ban3D }).__ban3d = ban; // ?debug=hieu-nang: soi cảnh từ console
  // datVe sau cùng: phan là mảng sống, phần thêm sau vẫn được gọi.
  nc.datVe(() => {
    renderer.render(canh, may);
    if (!daVeDau) {
      daVeDau = true;
      khung.dataset.ve = '1';
      if (DEBUG) console.info(`[ban 3D] ảnh đầu sau ${Math.round(performance.now() - t0)} ms`);
    }
  }, phan);
  return ban;
}

// ---------- Vật dựng sẵn ----------

const vlCache = new Map<string, THREE.MeshStandardMaterial>();
/** Số bàn đang mở (moBan tăng, donVatLieu giảm): bàn mới dựng trước khi bàn cũ huỷ không mất vật liệu đang dùng. */
let soBanMo = 0;
/** Vật liệu đặc dùng chung giữa các bàn đang mở (mỗi bàn gọi donVatLieu một lần khi huỷ; bàn cuối mới dọn). */
export function vlDac(mau: string, nham = 0.6, kim = 0, them: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const k = `${mau}|${nham}|${kim}|${JSON.stringify(them)}`;
  let v = vlCache.get(k);
  if (!v) { v = new THREE.MeshStandardMaterial({ color: mau, roughness: nham, metalness: kim, ...them }); vlCache.set(k, v); }
  return v;
}
export function donVatLieu() {
  soBanMo = Math.max(0, soBanMo - 1);
  if (soBanMo > 0) return;
  for (const v of vlCache.values()) v.dispose();
  vlCache.clear();
}

/** Dọn geometry và vật liệu riêng (không thuộc vlCache) của một nhóm. */
export function donNhomRieng(g: THREE.Object3D) {
  const chung = new Set<THREE.Material>(vlCache.values());
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry?.dispose();
    const ds = Array.isArray(m.material) ? m.material : [m.material];
    for (const v of ds) {
      if (!v || chung.has(v)) continue;
      const map = (v as THREE.MeshBasicMaterial).map;
      map?.dispose();
      v.dispose();
    }
  });
}

/** Nhãn chữ phẳng (thẻ trắng, chữ mực) nằm nghiêng trên mặt bàn. rong: bề rộng (đơn vị cảnh); co: cỡ chữ (canvas cao 96). */
export function nhanChu(chu: string, rong: number, khiVeLai: () => void, co = 40): THREE.Mesh {
  const tex = veChu(chu, { font: 'be-vietnam', co, mau: '#13212a', nen: '#ffffff', rong: 384, khiVeLai });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rong, (rong * 96) / 384),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }),
  );
  m.rotation.x = -Math.PI / 2 + 0.5;
  return m;
}

export type Da3D = {
  slug: string;
  /** Nhóm đặt vị trí (gốc ở đáy viên đá). */
  nhom: THREE.Group;
  /** Nhóm xoay quanh trục đứng. */
  xoay: THREE.Group;
  mesh: THREE.Mesh;
  /** Chiều cao viên đá ở tỉ lệ 1. */
  cao: number;
  huy(): void;
};

const hatSlug = (s: string) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);

/**
 * Viên đá của bàn: hình giác và vật liệu đá chung (src/3d/da), cùng cách dựng như viên đá phụ của Xưởng
 * (ba-chieu-x1.ts taoDaPhu). Đặt nhom.scale để thu nhỏ. null = lỗi (bàn bỏ viên đó, không ném lỗi).
 */
export async function taoDa(ban: Ban3D, d: DaSanKhau, tiLe: number): Promise<Da3D | null> {
  let v: VatLieuDaV14 | null = null;
  let k: ReturnType<typeof khoiDa> | null = null;
  try {
    const ts = thongSoTuDa(d);
    k = khoiDa(ts, hatGiong(hatSlug(d.slug)));
    v = await taoVatLieuDa(ban.nc, ts, k);
    if (ban.daDung()) { v.huy(); k.hinh.dispose(); return null; }
    const kd = k;
    const mesh = new THREE.Mesh(kd.hinh, v.vatLieu);
    mesh.position.y = (k.day - k.dinh) / 2;
    const xoay = new THREE.Group();
    xoay.add(mesh);
    xoay.position.y = (k.dinh + k.day) / 2;
    const nhom = new THREE.Group();
    nhom.add(xoay);
    nhom.scale.setScalar(tiLe);
    v.ganMesh(mesh);
    if (ts.daSac) v.capNhatDaSac(ts.daSac);
    const vl = v;
    const go = ban.them({ capNhat: (dt, t, tho) => !!vl.capNhat?.(dt, t, tho), huy() { /* dọn ở huy() của đá */ } });
    let daHuy = false;
    return {
      slug: d.slug, nhom, xoay, mesh, cao: kd.dinh + kd.day,
      huy() {
        if (daHuy) return;
        daHuy = true;
        go();
        nhom.removeFromParent();
        ban.sauBienDich(() => { vl.huy(); kd.hinh.dispose(); });
        ban.ve();
      },
    };
  } catch (e) {
    v?.huy();
    k?.hinh.dispose();
    console.info('[ban 3D] không dựng được viên đá', e);
    return null;
  }
}

// Phần dùng chung của dụng cụ (P3, V15): vật liệu riêng của từng dụng cụ (bản sao vật liệu chung, để giảm sáng
// khi cất mà không đụng dụng cụ khác), gộp hình theo vật liệu (≤ 8 draw call mỗi dụng cụ), bóng nướng dưới đế,
// hitbox, hộp bao, và datTrangThai:
//  'nghi'      đủ sáng, có bóng, không nhãn
//  'dang-dung' đủ sáng, có bóng, có nhãn
//  'cat'       tắt nhãn, tắt castShadow, giảm sáng 70% (color × 0,3 trên vật liệu riêng; kế hoạch hiệu ứng 3D 3.1:
//              dụng cụ cất tối thêm để dụng cụ đang dùng, có đèn nhấn của tap-trung.ts, nổi lên trên)
// Không tự di chuyển: vị trí, tỉ lệ và visible của cả nhóm do P5 (bo-cuc.ts, tap-trung.ts) đặt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LOP, type DungCu3D, type MaDungCu, type NguCanh, type TrangThaiDungCu, type VatLieuChung } from '../../hop-dong';
import { bongNuong } from '../../nen/bong-nuong';

/** Hệ số sáng khi cất (giảm 70%). */
export const SANG_CAT = 0.3;

/** Bật đổ bóng và nhận bóng cho mọi mesh trong o (kể cả o); nhớ cờ gốc để datTrangThai trả lại. */
export const bong = (o: THREE.Object3D) => o.traverse((x) => {
  if (!(x as THREE.Mesh).isMesh || x.userData.boQuaHop) return;
  x.castShadow = true;
  x.receiveShadow = true;
  x.userData.bongGoc = true;
});
/** Tắt đổ bóng (vật trong suốt, vật phát sáng, chữ). */
export const khongBong = (...ds: THREE.Object3D[]) => ds.forEach((o) => { o.castShadow = false; o.userData.bongGoc = false; });

/**
 * Vật liệu riêng của một dụng cụ: bản sao (cache) của vật liệu chung, cộng vật liệu dụng cụ tự tạo.
 * Bản sao giữ chung texture với bản gốc (không dispose texture của P4).
 */
export function taoVatLieuRieng(vl: VatLieuChung) {
  const ban = new Map<THREE.Material, THREE.Material>();
  const sao = <T extends THREE.Material>(m: T): T => {
    let c = ban.get(m) as T | undefined;
    if (!c) {
      c = m.clone() as T;
      // Material.copy không chép hai hàm này: giữ shader tuỳ biến của P4 (nếu có).
      c.onBeforeCompile = m.onBeforeCompile;
      c.customProgramCacheKey = m.customProgramCacheKey;
      ban.set(m, c);
    }
    return c;
  };
  return {
    sao,
    get thep() { return sao(vl.thep); },
    get thepSang() { return sao(vl.thepSang); },
    get kim() { return sao(vl.kim); },
    get nhuaDen() { return sao(vl.nhuaDen); },
    get caoSu() { return sao(vl.caoSu); },
    get nhung() { return sao(vl.nhung); },
  };
}

/** Gộp nhiều hình (đã áp ma trận) thành một BufferGeometry: một draw call cho mỗi vật liệu. */
export function gop(ds: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const coChiSo = ds.every((g) => g.index !== null);
  const chuan = ds.map((g) => {
    let h = coChiSo ? g : g.index ? g.toNonIndexed() : g;
    if (h !== g) g.dispose();
    // Chỉ giữ position, normal, uv (Extrude, Lathe, RoundedBox đều có) để gộp được.
    for (const ten of Object.keys(h.attributes)) if (ten !== 'position' && ten !== 'normal' && ten !== 'uv') h.deleteAttribute(ten);
    if (!h.attributes.uv) {
      // uv chiếu phẳng (x, z + y) thay cho toàn 0: vật liệu có normalMap/anisotropy lấy khung tiếp tuyến từ đạo hàm uv,
      // uv hằng thì đạo hàm 0, normalize(0) ra NaN và bloom bậc Cao loang thành màn hình đen (xem nhip.ts).
      const p = h.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[2 * i] = p.getX(i); uv[2 * i + 1] = p.getZ(i) + p.getY(i); }
      h.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    }
    h.clearGroups();
    return h;
  });
  const kq = mergeGeometries(chuan, false);
  for (const g of chuan) g.dispose();
  return kq ?? new THREE.BufferGeometry();
}

/** Đặt hình: dời, quay (Euler XYZ), co giãn rồi trả lại chính hình đó (để gom vào gop). */
const mTam = new THREE.Matrix4();
const qTam = new THREE.Quaternion();
const eTam = new THREE.Euler();
const vTam = new THREE.Vector3();
const sTam = new THREE.Vector3();
export function dat(g: THREE.BufferGeometry, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s: number | [number, number, number] = 1) {
  eTam.set(r[0], r[1], r[2]);
  qTam.setFromEuler(eTam);
  if (typeof s === 'number') sTam.setScalar(s);
  else sTam.set(s[0], s[1], s[2]);
  mTam.compose(vTam.set(p[0], p[1], p[2]), qTam, sTam);
  g.applyMatrix4(mTam);
  return g;
}

/**
 * Mesh thuộc lớp dụng cụ. renderOrder LOP.KINH (sau nắp độ sâu của mẫu): phần trong suốt (lăng kính, dầu, lọ,
 * tấm lọc) nằm SAU mẫu bị nắp chặn, không hoà lên mặt đá; phần trước mẫu vẫn phủ lên. Vật đục không bị ảnh hưởng.
 */
export function luoi(g: THREE.BufferGeometry, m: THREE.Material, ten?: string) {
  const o = new THREE.Mesh(g, m);
  o.renderOrder = LOP.KINH;
  if (ten) o.name = ten;
  return o;
}

/**
 * Bóng nướng (P4) dưới đế. Mờ dần khi dụng cụ được nhấc khỏi mặt bàn (lưỡng sắc, đèn UV ở tư thế dùng),
 * để bóng không treo lơ lửng: độ đậm tính trong onBeforeRender từ độ cao thế giới, không cấp phát.
 */
export function bongDuoi(nc: NguCanh, rong: number, sau: number, hinh: 'tron' | 'chu-nhat' = 'chu-nhat', dam = 0.55) {
  const b = bongNuong(nc, hinh, rong, sau, dam);
  b.position.y = 0.004;
  b.castShadow = false;
  b.receiveShadow = false;
  b.renderOrder = LOP.BAN;
  b.userData.boQuaHop = true;
  b.userData.boQuaSang = true;
  const vlB = b.material as THREE.MeshBasicMaterial;
  const goc = vlB.opacity;
  b.onBeforeRender = () => {
    const y = b.matrixWorld.elements[13];
    const k = y <= 0.03 ? 1 : y >= 0.35 ? 0 : 1 - (y - 0.03) / 0.32;
    vlB.opacity = goc * k;
  };
  return b;
}

/** Nhãn chữ trong cảnh (giấy, chữ khắc): luôn depthTest, lớp NHAN, ẩn cho tới khi dụng cụ được dùng. */
export function laNhan(o: THREE.Object3D) {
  o.renderOrder = LOP.NHAN;
  o.castShadow = false;
  o.userData.bongGoc = false;
  o.userData.laNhan = true;
  o.visible = false;
  return o;
}

type MauGoc = { c?: THREE.Color; e?: THREE.Color };

export type GoiDungCu = DungCu3D & {
  /** Áp lại trạng thái hiện tại (sau khi dựng thêm phần, vd. dãy cốc). */
  apLai(): void;
  /** Tính lại hộp bao và hitbox (sau khi dựng thêm phần). */
  tinhHop(): void;
  trangThai(): TrangThaiDungCu;
};

const vlHitbox = new THREE.MeshBasicMaterial({ visible: false });

export function goiDungCu(
  nc: NguCanh, ma: MaDungCu, nhom: THREE.Group,
  them: { nhan?: THREE.Object3D[]; boPhan?: Record<string, THREE.Object3D>; huy?(): void; khiDoi?(t: TrangThaiDungCu): void } = {},
): GoiDungCu {
  let tt: TrangThaiDungCu = 'nghi';
  const nhan = them.nhan ?? [];
  const hop = new THREE.Box3();
  const hitbox = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), vlHitbox);
  hitbox.name = 'hitbox';
  hitbox.visible = false; // vô hình nhưng raycast vẫn trúng (Raycaster không xét visible)
  hitbox.castShadow = false;
  hitbox.userData.boQuaHop = true;
  hitbox.userData.hitbox = true;
  hitbox.userData.ma = ma;
  nhom.add(hitbox);
  const goc = new Map<THREE.Material, MauGoc>();
  const tam = new THREE.Box3();
  const kt = new THREE.Vector3();
  const tamHop = new THREE.Vector3();

  /** Hộp bao cục bộ (nhóm đặt ở gốc khi tính, không xét bóng nướng và hitbox). */
  function tinhHop() {
    hop.makeEmpty();
    nhom.updateMatrixWorld(true);
    const nguoc = new THREE.Matrix4().copy(nhom.matrixWorld).invert();
    nhom.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.userData.boQuaHop) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      tam.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld).applyMatrix4(nguoc);
      hop.union(tam);
    });
    if (hop.isEmpty()) hop.set(kt.set(-0.1, 0, -0.1), tamHop.set(0.1, 0.2, 0.1));
    hop.getSize(kt).multiplyScalar(1.3);
    hop.getCenter(tamHop);
    hitbox.scale.copy(kt);
    hitbox.position.copy(tamHop);
  }

  function apLai() {
    const k = tt === 'cat' ? SANG_CAT : 1;
    nhom.traverse((o) => {
      if (o.userData.laNhan) o.visible = tt === 'dang-dung';
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.userData.hitbox) return;
      if (!m.userData.boQuaHop) m.castShadow = tt !== 'cat' && m.userData.bongGoc === true;
      if (m.userData.boQuaSang) return;
      const ds = Array.isArray(m.material) ? m.material : [m.material];
      for (const v of ds) {
        const s = v as THREE.MeshStandardMaterial;
        let g = goc.get(v);
        if (!g) {
          g = { c: s.color?.clone(), e: s.emissive?.clone() };
          goc.set(v, g);
        }
        if (g.c) s.color.copy(g.c).multiplyScalar(k);
        if (g.e) s.emissive.copy(g.e).multiplyScalar(k);
      }
    });
    nc.yeuCauVe();
    nc.yeuCauBong();
  }

  tinhHop();
  return {
    ma, nhom, hitbox, nhan, hop,
    boPhan: them.boPhan ?? {},
    apLai, tinhHop,
    trangThai: () => tt,
    datTrangThai(t) {
      if (t === tt) return;
      tt = t;
      apLai();
      them.khiDoi?.(t);
    },
    huy() {
      them.huy?.();
      // Mọi vật liệu trong nhóm là của riêng dụng cụ (bản sao hoặc tự tạo): dispose hết; texture chung không đụng.
      nhom.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        if (m.material === vlHitbox) return;
        const ds = Array.isArray(m.material) ? m.material : [m.material];
        for (const v of ds) {
          if (m.userData.laNhan || m.userData.texRieng) (v as THREE.MeshStandardMaterial).map?.dispose(); // texture chữ, vân tự vẽ
          v.dispose();
        }
      });
      goc.clear();
    },
  };
}

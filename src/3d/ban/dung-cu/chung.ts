// Phần dùng chung của dụng cụ (P3, V15): vật liệu riêng của từng dụng cụ (bản sao vật liệu chung, để giảm sáng
// khi cất mà không đụng dụng cụ khác), gộp hình theo vật liệu (≤ 8 draw call mỗi dụng cụ), bóng nướng dưới đế,
// hitbox, hộp bao, và datTrangThai:
//  'nghi'      đủ sáng, có bóng, không nhãn
//  'dang-dung' đủ sáng, có bóng, có nhãn
//  'cat'       tắt nhãn, tắt castShadow, giảm sáng 70% (color × 0,3 trên vật liệu riêng; kế hoạch hiệu ứng 3D 3.1:
//              dụng cụ cất tối thêm để dụng cụ đang dùng, có đèn nhấn của tap-trung.ts, nổi lên trên)
// Không tự di chuyển: vị trí, tỉ lệ và visible của cả nhóm do P5 (bo-cuc.ts, tap-trung.ts) đặt.
// v4 (3D-Đ9), bớt draw call:
//  - 'nghi': các mesh đục cùng vật liệu (kể cả bộ phận rời trong boPhan) gộp tạm thành một mesh mỗi vật liệu (taoGopNghi);
//    rời 'nghi' thì hiện lại mesh gốc. Bộ phận đổi chỗ hay đổi visible trong lúc gộp thì gộp lại ở khung sau.
//  - chi tiết nhỏ hơn 2% vùng bàn (CO_VUNG_BAN) không đổ bóng (lượt bóng vẽ lại mọi vật đổ bóng).
//  - nhanAtlas: nhiều nhãn chữ một texture (chu-canvas.ts veAtlasChu), một vật liệu, một mesh.
//  - nhom.userData.ten = mã dụng cụ: HUD ?debug=hieu-nang gom "calls theo vật" theo tên này.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LOP, type DungCu3D, type MaDungCu, type NguCanh, type TrangThaiDungCu, type VatLieuChung } from '../../hop-dong';
import { bongNuong } from '../../nen/bong-nuong';
import { veAtlasChu, type TuyChonChu } from '../../nen/chu-canvas';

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

/**
 * Nhiều nhãn chữ thành MỘT mesh (3D-Đ9): vẽ chung một atlas (veAtlasChu), đổi uv của từng hình (đã đặt chỗ bằng dat,
 * uv gốc 0–1) vào ô của nhãn, gộp hình. Trả mesh đã qua laNhan; huy() của goiDungCu dọn texture (cờ laNhan).
 * vatLieu: tuỳ chọn thêm cho MeshStandardMaterial (roughness, alphaTest, transparent…).
 */
export function nhanAtlas(
  ds: readonly { chu: string; o: TuyChonChu; hinh: THREE.BufferGeometry }[],
  vatLieu: THREE.MeshStandardMaterialParameters = {}, khiVeLai?: () => void,
): THREE.Mesh {
  const at = veAtlasChu(ds.map((d) => ({ chu: d.chu, o: d.o })), khiVeLai);
  const hinh = ds.map((d, i) => {
    const r = at.uv[i];
    const uv = d.hinh.attributes.uv as THREE.BufferAttribute | undefined;
    if (uv) {
      for (let k = 0; k < uv.count; k++) {
        const u = Math.min(1, Math.max(0, uv.getX(k))), v = Math.min(1, Math.max(0, uv.getY(k)));
        uv.setXY(k, r.u0 + (r.u1 - r.u0) * u, r.v0 + (r.v1 - r.v0) * v);
      }
      uv.needsUpdate = true;
    }
    return d.hinh;
  });
  const vl = new THREE.MeshStandardMaterial({ roughness: 0.9, ...vatLieu, map: at.tex });
  return laNhan(luoi(gop(hinh), vl, 'nhanAtlas')) as THREE.Mesh;
}

/** Cỡ vùng bàn (đường kính tấm lót, ban-go.ts BAN_KINH_LOT × 2) làm mốc "chi tiết nhỏ": dưới 2% thì không đổ bóng. */
export const CO_VUNG_BAN = 3.2;
export const NGUONG_CHI_TIET = 0.02;

/** Mesh có thể gộp khi nghỉ: đục, một vật liệu, không hook vẽ riêng, chỉ position/normal/uv. */
function gopDuoc(m: THREE.Mesh): boolean {
  if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return false;
  const u = m.userData;
  if (u.hitbox || u.boQuaHop || u.laNhan || u.gopNghi || u.khongGop) return false;
  if (Array.isArray(m.material)) return false;
  const v = m.material as THREE.MeshPhysicalMaterial;
  if (v.transparent || (v.transmission ?? 0) > 0 || v.vertexColors || !v.visible) return false;
  if (m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return false;
  if (m.morphTargetInfluences?.length) return false;
  const ten = Object.keys(m.geometry.attributes).sort().join(',');
  return ten === 'normal,position,uv'; // groups bị bỏ qua khi vật liệu không phải mảng: gộp xoá groups
}

type MauGoc = { c?: THREE.Color; e?: THREE.Color };

export type GoiDungCu = DungCu3D & {
  /** Áp lại trạng thái hiện tại (sau khi dựng thêm phần, vd. dãy cốc). */
  apLai(): void;
  /** Tính lại hộp bao và hitbox (sau khi dựng thêm phần). */
  tinhHop(): void;
  trangThai(): TrangThaiDungCu;
  /** Gộp lại mesh nghỉ (gọi sau khi đổi hình bộ phận lúc đang nghỉ; đổi chỗ, đổi visible thì tự phát hiện). */
  gopLai(): void;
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
  nhom.userData.ten = ma;
  const goc = new Map<THREE.Material, MauGoc>();
  const gopNghi = taoGopNghi(nc, nhom);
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
    tatBongChiTiet();
    gopNghi.danhDau();
  }

  /** Chi tiết nhỏ (cạnh dài nhất của hộp bao, theo tỉ lệ nhóm) dưới NGUONG_CHI_TIET × CO_VUNG_BAN: không đổ bóng. */
  function tatBongChiTiet() {
    const s = Math.max(Math.abs(nhom.scale.x), 1e-6);
    const nguoc = new THREE.Matrix4().copy(nhom.matrixWorld).invert();
    nhom.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.userData.boQuaHop || m.userData.hitbox || m.userData.bongGoc !== true) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      tam.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld).applyMatrix4(nguoc);
      if (tam.isEmpty()) return;
      tam.getSize(kt);
      if (Math.max(kt.x, kt.y, kt.z) * s < NGUONG_CHI_TIET * CO_VUNG_BAN) {
        m.userData.bongGoc = false;
        m.castShadow = false;
      }
    });
  }

  function apLai() {
    const k = tt === 'cat' ? SANG_CAT : 1;
    if (tt === 'nghi') gopNghi.bat(); else gopNghi.tat();
    nhom.traverse((o) => {
      if (o.userData.laNhan) o.visible = tt === 'dang-dung';
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.userData.hitbox) return;
      if (!m.userData.boQuaHop) m.castShadow = tt !== 'cat' && m.userData.bongGoc === true;
      if (m.userData.boQuaSang || m.userData.gopNghi) return; // mesh gộp chung vật liệu với mesh gốc: màu đặt qua mesh gốc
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
  // Lớp gọi còn dựng thêm phần ngay sau goiDungCu (cùng lượt): gộp sau lượt đó.
  queueMicrotask(() => { if (tt === 'nghi') gopNghi.bat(); });
  return {
    ma, nhom, hitbox, nhan, hop,
    boPhan: them.boPhan ?? {},
    apLai, tinhHop,
    gopLai: () => { gopNghi.danhDau(); if (tt === 'nghi') gopNghi.bat(); },
    trangThai: () => tt,
    datTrangThai(t) {
      if (t === tt) return;
      tt = t;
      apLai();
      them.khiDoi?.(t);
    },
    huy() {
      gopNghi.huy();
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

// ---------------------------------------------------------------- gộp khi nghỉ (3D-Đ9)

type NguonGop = { m: THREE.Mesh; ma: THREE.Matrix4; muon: boolean };

/** ?gop=0: tắt gộp khi nghỉ (so draw call và ảnh mốc với bản không gộp). */
const TAT_GOP = typeof location !== 'undefined' && /[?&]gop=0\b/.test(location.search);

/**
 * Gộp tạm các mesh đục cùng (vật liệu, renderOrder, bóng, layers) trong nhóm thành một mesh mỗi khoá, khi dụng cụ nghỉ.
 * Mesh gốc bị chặn visible (getter trả false, giữ giá trị lớp gọi ghi để trả lại); lớp gọi ghi visible khác đi, hay mesh
 * gốc đổi chỗ so với lúc gộp (kiểm trong onBeforeRender của mesh gộp đầu), thì gộp lại ở khung sau. Mesh gộp cùng vật
 * liệu, cùng bộ thuộc tính (position, normal, uv) với mesh gốc: không sinh chương trình mới.
 */
function taoGopNghi(nc: NguCanh, nhom: THREE.Group) {
  let nguon: NguonGop[] = [];
  let gop: THREE.Mesh[] = [];
  let dang = false;
  let ban = true; // cần gộp lại
  const nguoc = new THREE.Matrix4();
  const mTam = new THREE.Matrix4();

  const tuongDoi = (m: THREE.Object3D, ra: THREE.Matrix4) => ra.multiplyMatrices(nguoc, m.matrixWorld);
  /** m và mọi cha tới nhom đều hiện. */
  const hienThat = (m: THREE.Object3D) => {
    for (let p: THREE.Object3D | null = m; p && p !== nhom; p = p.parent) if (!p.visible) return false;
    return true;
  };

  function chan(n: NguonGop) {
    n.m.userData.anGop = true; // hieu-nang.ts chuanBiCanh không ghi visible vào mesh này
    Object.defineProperty(n.m, 'visible', {
      configurable: true, enumerable: true,
      get: () => (dang ? false : n.muon),
      set: (v: boolean) => {
        if (v === n.muon) return;
        n.muon = v;
        if (dang) { ban = true; queueMicrotask(() => { if (dang) bat(); }); nc.yeuCauVe(); }
      },
    });
  }
  function boChan(n: NguonGop) {
    delete (n.m as { visible?: boolean }).visible; // bỏ getter riêng, trả lại thuộc tính thường
    n.m.visible = n.muon;
    delete n.m.userData.anGop;
  }

  function donGop() {
    for (const g of gop) { nhom.remove(g); g.geometry.dispose(); }
    gop = [];
  }
  function thaNguon() {
    for (const n of nguon) boChan(n);
    nguon = [];
  }

  function dung() {
    donGop();
    thaNguon();
    nhom.updateMatrixWorld(true);
    nguoc.copy(nhom.matrixWorld).invert();
    const theoKhoa = new Map<string, { vl: THREE.Material; m0: THREE.Mesh; ds: NguonGop[] }>();
    nhom.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !gopDuoc(m) || !hienThat(m)) return;
      const ma = tuongDoi(m, new THREE.Matrix4());
      if (!(ma.determinant() > 0)) return; // lật mặt (co giãn âm) hay suy biến: giữ nguyên
      const vl = m.material as THREE.Material;
      const khoa = [vl.uuid, m.renderOrder, m.userData.bongGoc === true, m.receiveShadow, m.layers.mask, m.userData.boQuaSang ? 1 : 0].join('|');
      let g = theoKhoa.get(khoa);
      if (!g) theoKhoa.set(khoa, (g = { vl, m0: m, ds: [] }));
      g.ds.push({ m, ma, muon: m.visible });
    });
    for (const g of theoKhoa.values()) {
      if (g.ds.length < 2) continue; // một mesh: gộp không bớt lần vẽ
      const coChiSo = g.ds.every((n) => n.m.geometry.index !== null);
      const hinh = g.ds.map((n) => {
        let h = n.m.geometry.clone();
        if (!coChiSo && h.index) { const k = h.toNonIndexed(); h.dispose(); h = k; }
        h.clearGroups();
        return h.applyMatrix4(n.ma);
      });
      let kq: THREE.BufferGeometry | null = null;
      try { kq = mergeGeometries(hinh, false); } catch { kq = null; }
      for (const h of hinh) h.dispose();
      if (!kq) continue;
      kq.computeBoundingBox();
      kq.computeBoundingSphere();
      const mg = new THREE.Mesh(kq, g.vl);
      mg.name = 'gopNghi';
      mg.userData.gopNghi = true;
      mg.userData.boQuaHop = true; // hộp bao, hitbox tính từ mesh gốc
      mg.userData.bongGoc = g.m0.userData.bongGoc;
      mg.userData.boQuaSang = g.m0.userData.boQuaSang;
      mg.renderOrder = g.m0.renderOrder;
      mg.castShadow = g.m0.castShadow;
      mg.receiveShadow = g.m0.receiveShadow;
      mg.layers.mask = g.m0.layers.mask;
      mg.raycast = () => {}; // raycast vẫn đi qua hitbox và mesh gốc
      nhom.add(mg);
      gop.push(mg);
      for (const n of g.ds) { nguon.push(n); chan(n); }
    }
    // Mesh gốc đổi chỗ: kiểm một lần mỗi khung (mesh gộp đầu), so ma trận tương đối với lúc gộp.
    if (gop[0]) {
      gop[0].onBeforeRender = () => {
        if (ban || !dang) return;
        nguoc.copy(nhom.matrixWorld).invert();
        for (const n of nguon) {
          let p: THREE.Object3D | null = n.m;
          while (p && p !== nhom) p = p.parent;
          const a = tuongDoi(n.m, mTam).elements, b = n.ma.elements;
          for (let i = 0; i < 16; i++) {
            // Mesh gốc đã bị gỡ khỏi nhóm (dụng cụ dựng lại phần) hay đổi chỗ: gộp lại.
            if (!p || Math.abs(a[i] - b[i]) > 1e-5) {
              ban = true;
              queueMicrotask(() => { if (dang) bat(); });
              nc.yeuCauVe();
              return;
            }
          }
        }
      };
    }
    ban = false;
  }

  function bat() {
    if (TAT_GOP || (dang && !ban)) return;
    dang = false; // dựng lại theo visible thật của mesh gốc
    dung();
    dang = gop.length > 0;
    nc.yeuCauVe();
    nc.yeuCauBong();
  }
  function tat() {
    if (!dang && !gop.length) return;
    dang = false;
    thaNguon();
    donGop();
    ban = true;
    nc.yeuCauVe();
    nc.yeuCauBong();
  }
  return {
    bat,
    tat,
    danhDau() { ban = true; },
    huy() { tat(); },
  };
}

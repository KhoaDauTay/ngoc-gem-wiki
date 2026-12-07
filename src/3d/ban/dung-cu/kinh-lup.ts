// Kính lúp 10× triplet gấp (P3, V15): vỏ nhôm anod đen nằm trên bàn, vành crôm mở nghiêng quanh chốt,
// thấu kính ba lớp thấy được ở mép (mép ánh lục). Hiện ở góc toàn bàn; khi dùng ('dang-dung') máy quay nhìn qua
// kính nên mô hình ẩn (hitbox vẫn giữ). 5 draw call: vỏ, crôm, thấu kính, mép lục, bóng nướng.
// Hiệu ứng 3D (A4): thêm đèn bút nằm cạnh vỏ (thân gộp vào lưới vỏ, đầu đèn gộp vào lưới crôm: không thêm draw call).
// Đèn bút là nguồn sáng của trường tối / trường sáng khi soi; hướng chiếu trong hệ máy quay ở HUONG_DEN_BUT
// (da/lop-bao-the.ts), bao thể đọc trực tiếp (bao-the.ts datTruong).
// Đợt "hình trong dụng cụ" #14 (kinh-lup.md Đ5): đường cạnh giác đáy nhìn qua mặt bàn (EdgesGeometry, cạnh dưới gờ,
// dời độ sâu biểu kiến như bao thể), LineSegments2 × 2 ở mọi bậc: đường thứ nhất mọi đá có giác, đường thứ hai chỉ khi
// bài ghi nhân đôi, lệch theo doTachNhanDoi (cong-thuc.ts) và hướng trục c so với mắt (lop-bao-the.ts huongTachNhanDoi).
// Xoay, nghiêng đá thì hai đường tách ra, chập lại, đổi hướng: tự nhận ra, không chữ. Nhóm `canhDay` do cảnh bàn
// gắn vào nhóm xoay của đá (cùng hệ với viên đá); dụng cụ không import ban/index.ts.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LOP, type DungCu3D, type KhoiDa, type NguCanh, type QuangTinh, type VatLieuChung } from '../../hop-dong';
import { doTachNhanDoi } from '../../hieu-ung/cong-thuc';
import { HUONG_DEN_BUT, dichBieuKien, huongTachNhanDoi, trucCMau, type TruongSang } from '../../da/lop-bao-the';
import { bong, bongDuoi, dat, gop, goiDungCu, khongBong, luoi } from './chung';

/** Tâm thân đèn bút trong hệ của kính lúp (nằm trên bàn, sát cạnh sau vỏ). */
const DEN_BUT_TAM: [number, number, number] = [-0.04, 0.022, -0.2];

const _qMay = new THREE.Quaternion();
/**
 * v7 3D-2: hướng thế giới tới đèn bút khi soi (HUONG_DEN_BUT ở hệ máy quay, quay theo máy quay), vector đơn vị ghi vào
 * out. Lớp ghép đưa hướng này cho vật liệu đá (datHuongDen) để ô loé opal, dải mắt mèo đổi theo đèn bút.
 */
export function huongDenBut(t: TruongSang, may: THREE.Camera, out: THREE.Vector3): THREE.Vector3 {
  return out.set(...HUONG_DEN_BUT[t]).applyQuaternion(may.getWorldQuaternion(_qMay));
}

/** Thông số mẫu cho đường cạnh đáy (MauVat của ban/index.ts có đủ các trường, trừ hat). */
export type MauCanhDay = {
  mau: string;
  /** Chiết suất mép thấp (độ sâu biểu kiến); null = không dời. */
  ri?: number | null;
  luongChiet?: number | null;
  /** Bài ghi nhân đôi (quyết định 4): chỉ khi đó mới có đường thứ hai. */
  nhanDoi?: boolean;
  quangTinh?: QuangTinh | null;
  /** Hạt giống của mẫu (hướng trục c trong khối); thiếu thì băm từ màu. */
  hat?: number;
};

export type KinhLup3D = DungCu3D & {
  /**
   * Nhóm đường cạnh đáy: cảnh bàn thêm vào nhóm xoay của đá (cùng hệ toạ độ khối với viên đá, cùng chỗ với nhóm
   * bao thể). Chỉ hiện khi kính lúp 'dang-dung' và mẫu có giác.
   */
  canhDay: THREE.Group;
  /** Dựng lại đường cạnh cho mẫu mới. khoi null, đá thô (tho) hoặc mài tròn (khoi.mai): không có đường. */
  datMauCanh(khoi: KhoiDa | null, m: MauCanhDay | null, tho?: boolean): void;
  /** Độ phóng hiện tại (1–2,5): độ tách tính theo px ở độ phóng này (doTachNhanDoi). Thiếu = 1. */
  datPhong(p: number): void;
  /** 0–1: độ hiện của đường cạnh (vd. độ nét của lớp sâu); mặc định 1. */
  datHienCanh(v: number): void;
};

/** Bề rộng đường cạnh (px CSS) và độ đục: quy ước trình bày. */
const RONG_CANH = 1.25;
const DUC_CANH = 0.55;
/** Ngưỡng góc (độ) giữa hai mặt để coi là cạnh giác. */
const NGUONG_CANH = 20;
/** Cạnh nằm từ mép dưới gờ trở xuống (gờ ở y = ±0,03, hinh.ts). */
const DUOI_GO = -0.025;
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _c = new THREE.Vector3();
const _v = new THREE.Vector3();
const _d = new THREE.Vector3();
const _kt = new THREE.Vector2();
const _huong: number[] = [0, 0, 0];
const _cArr: [number, number, number] = [0, 1, 0];
const _vArr: [number, number, number] = [0, 1, 0];
const bamMau = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function dungKinhLup(nc: NguCanh, vl: VatLieuChung): KinhLup3D {
  void vl; // mọi vật liệu là của riêng kính lúp
  const anod = new THREE.MeshStandardMaterial({ color: '#17181b', metalness: 0.6, roughness: 0.38 });
  const crom = new THREE.MeshStandardMaterial({ color: '#d9dde2', metalness: 1, roughness: 0.08 });
  const kinh = new THREE.MeshPhysicalMaterial({
    color: '#f4fbf8', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.28, ior: 1.52,
    clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2, depthWrite: false,
  });
  const mepLuc = new THREE.MeshStandardMaterial({ color: '#d8efe6', roughness: 0.15, transparent: true, opacity: 0.7 });

  const mo = new THREE.Group(); // phần nhìn thấy, ẩn khi máy quay nhìn qua kính
  // Vỏ: hai má gấp nằm chồng trên bàn, chốt ở đầu +x.
  const vo = luoi(gop([
    dat(new RoundedBoxGeometry(0.62, 0.05, 0.3, 2, 0.022), [0, 0.025, 0]),
    dat(new RoundedBoxGeometry(0.58, 0.04, 0.27, 2, 0.018), [-0.01, 0.07, 0]),
    // Thân đèn bút: ống nằm dọc cạnh sau vỏ, nút bấm nhỏ ở đuôi.
    dat(new THREE.CylinderGeometry(0.022, 0.022, 0.4, 20), DEN_BUT_TAM, [0, 0, Math.PI / 2]),
    dat(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 12), [DEN_BUT_TAM[0] - 0.08, DEN_BUT_TAM[1] + 0.024, DEN_BUT_TAM[2]]),
  ]), anod, 'vo');
  // Vành thấu kính mở nghiêng ra phía trước, đứng trên chốt.
  const tam: [number, number, number] = [0.36, 0.2, 0.02];
  const nghieng: [number, number, number] = [-0.42, 0, 0];
  const cromG = luoi(gop([
    dat(new THREE.TorusGeometry(0.15, 0.028, 12, 48), tam, nghieng),
    dat(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 16), [0.31, 0.05, 0], [Math.PI / 2, 0, 0]), // chốt
    dat(new RoundedBoxGeometry(0.06, 0.16, 0.05, 2, 0.015), [0.34, 0.1, 0.0], [-0.42, 0, 0]), // tay đỡ vành
    // Đầu đèn bút: vòng crôm loe ra ở đầu −x (đầu chiếu), kẹp crôm dọc thân.
    dat(new THREE.CylinderGeometry(0.03, 0.023, 0.05, 20), [DEN_BUT_TAM[0] - 0.225, DEN_BUT_TAM[1], DEN_BUT_TAM[2]], [0, 0, Math.PI / 2]),
    dat(new THREE.BoxGeometry(0.12, 0.008, 0.012), [DEN_BUT_TAM[0] + 0.06, DEN_BUT_TAM[1] + 0.024, DEN_BUT_TAM[2]]),
  ]), crom, 'vanh');
  // Thấu kính triplet: ba đĩa sát nhau (thấy ba lớp ở mép).
  const lop = [-0.024, 0, 0.024].map((dz) => {
    const g = new THREE.CylinderGeometry(0.13, 0.13, 0.02, 40);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, dz);
    return dat(g, tam, nghieng);
  });
  const thauKinh = luoi(gop(lop), kinh, 'thauKinh');
  const mep = luoi(dat(new THREE.CylinderGeometry(0.133, 0.133, 0.066, 40, 1, true), tam, [nghieng[0] + Math.PI / 2, 0, 0]), mepLuc, 'mep');
  mo.add(vo, cromG, thauKinh, mep, bongDuoi(nc, 0.9, 0.5, 'chu-nhat', 0.5));
  bong(mo);
  khongBong(thauKinh, mep);

  const g = new THREE.Group();
  g.add(mo);

  // ---- Đường cạnh giác đáy (#14): 2 draw call mọi bậc, chỉ khi soi ----
  const canhDay = new THREE.Group();
  canhDay.name = 'canhDay';
  const vlCanh = new LineMaterial({
    color: 0xffffff, linewidth: RONG_CANH, worldUnits: false, transparent: true, opacity: 0, depthWrite: false, depthTest: true,
  });
  const hinhCanh = new LineSegmentsGeometry();
  const duongO = new LineSegments2(hinhCanh, vlCanh);
  const duongE = new LineSegments2(hinhCanh, vlCanh);
  for (const d of [duongO, duongE]) {
    d.frustumCulled = false; // đường E dời trong onBeforeRender
    d.renderOrder = LOP.BAO_THE - 0.005; // sâu nhất: vẽ trước bao thể, trước nắp độ sâu của mẫu
    d.visible = false;
    canhDay.add(d);
  }
  canhDay.visible = false;
  let coCanh = false, dangDung = false, phong = 1, hienCanh = 1;
  let mauCanh: MauCanhDay | null = null;
  let trucC: [number, number, number] = [0, 1, 0];
  const apHien = () => {
    canhDay.visible = coCanh && dangDung;
    duongO.visible = coCanh;
    duongE.visible = coCanh && !!mauCanh?.nhanDoi && (mauCanh.luongChiet ?? 0) > 0 && mauCanh.quangTinh?.loai !== 'dang-huong';
    vlCanh.opacity = DUC_CANH * Math.max(0, Math.min(1, hienCanh));
    nc.yeuCauVe();
  };
  /** Độ phân giải và bề rộng theo đích đang vẽ (RT của composer ở Cao, canvas ở bậc khác). */
  const datDoPhanGiai = (renderer: THREE.WebGLRenderer) => {
    const dich = renderer.getRenderTarget();
    if (dich) _kt.set(dich.width, dich.height);
    else renderer.getDrawingBufferSize(_kt);
    vlCanh.resolution.copy(_kt);
    vlCanh.linewidth = RONG_CANH * (_kt.y / Math.max(1, nc.canvas.clientHeight || _kt.y));
  };
  duongO.onBeforeRender = (renderer) => datDoPhanGiai(renderer);
  /** Đường thứ hai: dời theo thành phần của trục c vuông góc hướng nhìn; độ tách đổi px CSS ra đơn vị khối. */
  // LineSegments2 khai onBeforeRender(renderer) một tham số, nhưng three vẫn truyền đủ (renderer, cảnh, máy quay…).
  (duongE as unknown as { onBeforeRender: (r: THREE.WebGLRenderer, c: THREE.Scene, m: THREE.Camera) => void }).onBeforeRender = (renderer, _canh, camera) => {
    datDoPhanGiai(renderer);
    if (camera !== nc.may || !mauCanh || !canhDay.parent) return;
    canhDay.matrixWorld.decompose(_p, _q, _s);
    _c.set(trucC[0], trucC[1], trucC[2]).applyQuaternion(_q);
    _v.setFromMatrixPosition(camera.matrixWorld).sub(_p);
    const kc = _v.length();
    if (kc < 1e-6) return;
    _v.divideScalar(kc);
    _cArr[0] = _c.x; _cArr[1] = _c.y; _cArr[2] = _c.z;
    _vArr[0] = _v.x; _vArr[1] = _v.y; _vArr[2] = _v.z;
    const goc = huongTachNhanDoi(_cArr, _vArr, _huong);
    const px = doTachNhanDoi(mauCanh.luongChiet, goc, phong, mauCanh.nhanDoi ?? false);
    const cao = nc.canvas.clientHeight || 1;
    const dvMoiPx = (2 * kc * Math.tan((nc.may.fov * Math.PI) / 360)) / ((nc.may.zoom || 1) * cao);
    _d.set(_huong[0], _huong[1], _huong[2]).multiplyScalar((px * dvMoiPx) / (_s.x || 1)).applyQuaternion(_q.invert());
    duongE.position.copy(_d);
    duongE.updateMatrixWorld();
  };

  function datMauCanh(khoi: KhoiDa | null, m: MauCanhDay | null, tho = false) {
    mauCanh = m;
    coCanh = false;
    duongE.position.set(0, 0, 0);
    if (khoi && m && !khoi.mai && !tho) {
      const canh = new THREE.EdgesGeometry(khoi.hinh, NGUONG_CANH);
      const p = canh.attributes.position;
      const ds: number[] = [];
      for (let i = 0; i + 1 < p.count; i += 2) {
        // Cạnh từ mép dưới gờ (y = −0,03, gồm cả vòng gờ dưới) xuống chóp đáy.
        if (Math.max(p.getY(i), p.getY(i + 1)) > DUOI_GO) continue;
        for (const j of [i, i + 1]) {
          const y = p.getY(j);
          // Sát mặt sau của đá: co vào 0,3% để không trùng mặt; dời độ sâu biểu kiến như bao thể.
          ds.push(p.getX(j) * 0.997, y + dichBieuKien(y, khoi.dinh, m.ri), p.getZ(j) * 0.997);
        }
      }
      canh.dispose();
      if (ds.length) {
        hinhCanh.setPositions(ds);
        coCanh = true;
      }
      trucC = trucCMau(m.hat ?? bamMau(m.mau));
      vlCanh.color.set(m.mau).lerp(new THREE.Color('#ffffff'), 0.55);
    }
    apHien();
  }

  const dc = goiDungCu(nc, 'kinh-lup', g, {
    boPhan: { vo, vanh: cromG, thauKinh },
    khiDoi(t) { mo.visible = t !== 'dang-dung'; dangDung = t === 'dang-dung'; apHien(); },
    huy() {
      canhDay.removeFromParent();
      hinhCanh.dispose();
      vlCanh.dispose();
    },
  });
  return Object.assign(dc, {
    canhDay,
    datMauCanh,
    datPhong(p: number) { phong = Number.isFinite(p) && p > 0 ? p : 1; nc.yeuCauVe(); },
    datHienCanh(v: number) { hienCanh = Number.isFinite(v) ? v : 1; apHien(); },
  });
}

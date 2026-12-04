// P10 (V15): hiệu ứng phép đo trên bàn thẩm định. Ngắn (≤ 600 ms), đúng khoa học, không tài sản ngoài.
// - goNuoc: gợn tròn lan trên mặt chất lỏng khi đá chạm mặt.
// - bot: vài bọt khí bám đá tách ra và nổi lên (nhanh dần do sức đẩy), vỡ ở cuối.
// - loeSang: lóe sáng nhỏ bốn tia khi kính lúp bắt sáng; luôn cùng cỡ trên màn hình, đặt nhích về phía máy quay.
// - phatQuang: đèn UV bật dần, đá phát quang tăng dần theo màu bài ghi; mau = null → tối hẳn (không bịa màu).
// - vetDo (thêm, tuỳ chọn): vệt đỏ mờ trên mặt bàn khi dụng cụ bị từ chối (phần rung do P5 tu-choi.ts làm).
// Giảm chuyển động: gợn, bọt bỏ qua (trạng thái cuối là không còn gì); lóe sáng và vệt đỏ chỉ hiện rồi mờ,
// không đổi cỡ; phát quang đặt thẳng giá trị cuối.
// Không cấp phát trong capNhat: mọi vật dựng sẵn thành bể (pool) lúc tạo. Mọi vật depthTest: true.
// Công thức thuần (phân cực |sin 2θ|², vạch bóng, quỹ đạo thả) ở ./cong-thuc.ts.
import * as THREE from 'three';
import { LOP } from '../hop-dong';
import { easeOutCubic, kep } from './cong-thuc';

export * from './cong-thuc';

export type BacHieuUng = 'cao' | 'vua' | 'thap';

export interface HieuUng {
  goNuoc(viTri: THREE.Vector3, banKinh: number): void;
  bot(viTri: THREE.Vector3, soLuong: number): void;
  loeSang(viTri: THREE.Vector3): void;
  /**
   * Đặt phát quang của `doiTuong` (mọi vật liệu có `emissive` bên trong). Tăng dần trong 450 ms, giảm trong 250 ms.
   * - `mau` là màu bài ghi (0xRRGGBB); `null` = bài ghi trơ hoặc chưa rõ: đá tối hẳn (emissive 0), không quầng.
   * - `cuongDo` 0–1 (độ mạnh tương đối; 1 ≈ emissiveIntensity 1,8). `cuongDo` = 0: tắt dần rồi trả lại
   *   emissive gốc của vật liệu (nhả quyền điều khiển).
   */
  phatQuang(doiTuong: THREE.Object3D, mau: number | null, cuongDo: number): void;
  /** Thêm (tuỳ chọn): vệt đỏ mờ trên mặt phẳng ngang tại viTri, bán kính banKinh (mặc định 0,5), 500 ms. */
  vetDo?(viTri: THREE.Vector3, banKinh?: number): void;
  /** Thêm (tuỳ chọn): đổi bậc hoặc giảm chuyển động tại chỗ. */
  datTuyChon?(tc: Partial<{ giam: boolean; bac: BacHieuUng }>): void;
  /** true = còn hiệu ứng đang chạy, cần vẽ khung tiếp. */
  capNhat(dtGiay: number): boolean;
  huy(): void;
}

// ---------- texture sinh bằng code (DataTexture, không cần canvas) ----------

function taoTextureLoe(px = 64): THREE.DataTexture {
  const d = new Uint8Array(px * px * 4);
  const c = (px - 1) / 2;
  for (let y = 0; y < px; y++) {
    for (let x = 0; x < px; x++) {
      const dx = (x - c) / c, dy = (y - c) / c;
      const r = Math.hypot(dx, dy);
      const loi = Math.exp(-r * r * 18);                       // lõi sáng
      const quang = Math.max(0, 1 - r) ** 2 * 0.35;            // quầng mềm
      const tia = Math.max(0, 1 - r) ** 1.5 * (Math.exp(-(dx * dx) * 900) + Math.exp(-(dy * dy) * 900)) * 0.9;
      const v = Math.min(1, loi + quang + tia);
      const i = (y * px + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = Math.round(v * 255);
    }
  }
  const t = new THREE.DataTexture(d, px, px, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function taoTextureQuang(px = 64): THREE.DataTexture {
  const d = new Uint8Array(px * px * 4);
  const c = (px - 1) / 2;
  for (let y = 0; y < px; y++) {
    for (let x = 0; x < px; x++) {
      const r = Math.hypot((x - c) / c, (y - c) / c);
      const v = Math.max(0, 1 - r);
      const i = (y * px + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = Math.round(v * v * (3 - 2 * v) * 255);
    }
  }
  const t = new THREE.DataTexture(d, px, px, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// ---------- hằng ----------

const MS_GON = 440;          // một vòng gợn
const TRE_GON = 70;          // gợn sau trễ hơn gợn trước
const MS_BOT = 560;          // tối đa cho một bọt (kể cả trễ xuất phát)
const MS_LOE = 380;
const MS_VET = 500;
const MS_UV_LEN = 450;
const MS_UV_XUONG = 250;
const CUONG_DO_MAX = 1.8;    // emissiveIntensity khi cuongDo = 1 (cùng thang V14: 1,6)

type Gon = { mesh: THREE.Mesh; vl: THREE.MeshBasicMaterial; t: number; tre: number; r: number; chay: boolean };
type Bot = { t: number; tre: number; song: number; x: number; y: number; z: number; r: number; pha: number; leo: number; chay: boolean };
type Loe = { sprite: THREE.Sprite; vl: THREE.SpriteMaterial; t: number; chay: boolean; goc: number };
type VlGoc = { vl: THREE.Material & { emissive: THREE.Color; emissiveIntensity: number }; mau: THREE.Color; cuong: number };
type PhatQuang = {
  obj: THREE.Object3D;
  goc: VlGoc[];
  mauDau: THREE.Color; mauDich: THREE.Color; mauHien: THREE.Color;
  cdDau: number; cdDich: number; cdHien: number;
  quangDau: number; quangDich: number; quangHien: number;
  t: number; ms: number; chay: boolean; nha: boolean;
  quang: THREE.Sprite; vlQuang: THREE.SpriteMaterial; banKinh: number;
};

// biến tạm đầu module: không cấp phát trong vòng vẽ
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _hop = new THREE.Box3();
const _cau = new THREE.Sphere();

export function taoHieuUng(canh: THREE.Scene, tuyChon: { giam: boolean; bac: BacHieuUng }): HieuUng {
  let giam = tuyChon.giam;
  let bac = tuyChon.bac;
  const nhom = new THREE.Group();
  nhom.name = 'hieu-ung';
  canh.add(nhom);

  const texLoe = taoTextureLoe();
  const texQuang = taoTextureQuang();

  // ----- gợn nước: bể 6 vòng, hình chung -----
  const hinhVong = new THREE.RingGeometry(0.9, 1, 48, 1);
  hinhVong.rotateX(-Math.PI / 2);
  const gon: Gon[] = [];
  for (let i = 0; i < 6; i++) {
    const vl = new THREE.MeshBasicMaterial({
      color: 0xf4f1ea, transparent: true, opacity: 0, depthTest: true, depthWrite: false, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(hinhVong, vl);
    mesh.visible = false;
    mesh.renderOrder = LOP.KINH; // sau nắp độ sâu: phần gợn sau mẫu không vẽ đè lên đá
    mesh.frustumCulled = false;
    nhom.add(mesh);
    gon.push({ mesh, vl, t: 0, tre: 0, r: 0, chay: false });
  }

  // ----- bọt khí: một InstancedMesh -----
  const SO_BOT = 32;
  const hinhBot = new THREE.SphereGeometry(1, 10, 8);
  const vlBot = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false,
    envMapIntensity: 1.4,
  });
  const botMesh = new THREE.InstancedMesh(hinhBot, vlBot, SO_BOT);
  botMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  botMesh.frustumCulled = false;
  botMesh.renderOrder = LOP.KINH;
  botMesh.visible = false;
  botMesh.castShadow = false;
  _m.makeScale(0, 0, 0);
  for (let i = 0; i < SO_BOT; i++) botMesh.setMatrixAt(i, _m);
  nhom.add(botMesh);
  const bots: Bot[] = [];
  for (let i = 0; i < SO_BOT; i++) bots.push({ t: 0, tre: 0, song: 0, x: 0, y: 0, z: 0, r: 0, pha: 0, leo: 0, chay: false });
  let hatBot = 0x2f6b9a;
  const ngauNhien = () => {
    // LCG nhỏ, không cấp phát
    hatBot = (Math.imul(hatBot, 1664525) + 1013904223) >>> 0;
    return hatBot / 4294967296;
  };

  // ----- lóe sáng: bể 3 sprite -----
  const loes: Loe[] = [];
  const truocVe = function (this: THREE.Sprite, _r: THREE.WebGLRenderer, _c: THREE.Scene, cam: THREE.Camera) {
    // giữ cỡ cố định trên màn hình và nhích về phía máy quay để không bị mặt đá che
    const goc = this.userData.goc as THREE.Vector3;
    cam.getWorldPosition(_v2);
    _v.copy(_v2).sub(goc);
    const kc = _v.length();
    if (kc > 1e-6) _v.multiplyScalar(Math.min(0.04, kc * 0.05) / kc);
    this.position.copy(goc).add(_v);
    const fov = (cam as THREE.PerspectiveCamera).isPerspectiveCamera ? (cam as THREE.PerspectiveCamera).fov : 40;
    const co = (this.userData.co as number) * kc * Math.tan(THREE.MathUtils.degToRad(fov) / 2) * 2;
    this.scale.set(co, co, 1);
    this.updateMatrixWorld();
  };
  for (let i = 0; i < 3; i++) {
    const vl = new THREE.SpriteMaterial({
      map: texLoe, color: 0xfff6e0, transparent: true, opacity: 0, depthTest: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(vl);
    sprite.visible = false;
    sprite.renderOrder = LOP.NHAN;
    sprite.frustumCulled = false;
    sprite.userData.goc = new THREE.Vector3();
    sprite.userData.co = 0;
    sprite.onBeforeRender = truocVe as unknown as THREE.Object3D['onBeforeRender'];
    nhom.add(sprite);
    loes.push({ sprite, vl, t: 0, chay: false, goc: 0 });
  }

  // ----- vệt đỏ khi từ chối -----
  const hinhVet = new THREE.PlaneGeometry(2, 2);
  hinhVet.rotateX(-Math.PI / 2);
  const vlVet = new THREE.MeshBasicMaterial({
    map: texQuang, color: 0xb3261e, transparent: true, opacity: 0, depthTest: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const vet = new THREE.Mesh(hinhVet, vlVet);
  vet.visible = false;
  vet.renderOrder = LOP.KINH;
  nhom.add(vet);
  let tVet = 0, chayVet = false;

  // ----- phát quang -----
  const pqs: PhatQuang[] = [];
  const timPQ = (obj: THREE.Object3D) => pqs.find((p) => p.obj === obj) ?? null;
  const ganVatLieu = (obj: THREE.Object3D): VlGoc[] => {
    const ds: VlGoc[] = [];
    const daCo = new Set<THREE.Material>();
    obj.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!m || !(o as THREE.Mesh).isMesh) return;
      for (const vl of Array.isArray(m) ? m : [m]) {
        const e = (vl as unknown as { emissive?: THREE.Color }).emissive;
        if (!e || !e.isColor || daCo.has(vl)) continue;
        daCo.add(vl);
        const v = vl as VlGoc['vl'];
        ds.push({ vl: v, mau: v.emissive.clone(), cuong: v.emissiveIntensity ?? 1 });
      }
    });
    return ds;
  };
  const apPQ = (p: PhatQuang) => {
    for (const g of p.goc) {
      g.vl.emissive.copy(p.mauHien);
      g.vl.emissiveIntensity = p.cdHien;
    }
    p.vlQuang.color.copy(p.mauHien);
    p.vlQuang.opacity = p.quangHien;
    p.quang.visible = p.quangHien > 0.002;
  };
  const nhaPQ = (p: PhatQuang) => {
    for (const g of p.goc) {
      g.vl.emissive.copy(g.mau);
      g.vl.emissiveIntensity = g.cuong;
    }
    nhom.remove(p.quang);
    p.vlQuang.dispose();
    pqs.splice(pqs.indexOf(p), 1);
  };
  const viTriQuang = (p: PhatQuang) => {
    _hop.setFromObject(p.obj);
    if (_hop.isEmpty()) {
      p.obj.getWorldPosition(p.quang.position);
      return;
    }
    _hop.getBoundingSphere(_cau);
    p.quang.position.copy(_cau.center);
    p.banKinh = _cau.radius;
    const co = _cau.radius * 3.2;
    p.quang.scale.set(co, co, 1);
  };

  const soVongGon = () => (bac === 'cao' ? 3 : bac === 'vua' ? 2 : 1);
  const tranBot = () => (bac === 'cao' ? SO_BOT : bac === 'vua' ? 16 : 8);

  let dangChay = false;

  const hu: HieuUng = {
    goNuoc(viTri, banKinh) {
      if (giam) return;
      const n = soVongGon();
      let dat = 0;
      for (const g of gon) {
        if (dat >= n) break;
        if (g.chay) continue;
        g.chay = true;
        g.t = 0;
        g.tre = dat * TRE_GON;
        g.r = Math.max(0.01, banKinh) * (1 - dat * 0.12);
        g.mesh.position.set(viTri.x, viTri.y + 0.002, viTri.z);
        g.mesh.scale.setScalar(0.001);
        g.vl.opacity = 0;
        g.mesh.visible = true;
        dat++;
      }
      dangChay = true;
    },

    bot(viTri, soLuong) {
      if (giam) return;
      const n = Math.min(Math.max(0, Math.round(soLuong)), tranBot());
      let dat = 0;
      for (const b of bots) {
        if (dat >= n) break;
        if (b.chay) continue;
        const goc = ngauNhien() * Math.PI * 2, rr = Math.sqrt(ngauNhien()) * 0.07;
        b.chay = true;
        b.t = 0;
        b.tre = ngauNhien() * 140;
        b.song = MS_BOT - b.tre - ngauNhien() * 80;
        b.x = viTri.x + Math.cos(goc) * rr;
        b.y = viTri.y;
        b.z = viTri.z + Math.sin(goc) * rr;
        b.r = 0.008 + ngauNhien() * 0.016;
        b.pha = ngauNhien() * Math.PI * 2;
        // bọt to nổi nhanh hơn (Stokes: v ~ r²), quãng leo 0,18–0,4 trong thời gian sống
        b.leo = 0.18 + (b.r - 0.008) / 0.016 * 0.22;
        dat++;
      }
      if (dat > 0) {
        botMesh.visible = true;
        dangChay = true;
      }
    },

    loeSang(viTri) {
      let l = loes.find((x) => !x.chay);
      if (!l) l = loes.reduce((a, b) => (a.t > b.t ? a : b));
      l.chay = true;
      l.t = 0;
      l.goc = ngauNhien() * Math.PI * 0.5;
      (l.sprite.userData.goc as THREE.Vector3).copy(viTri);
      l.sprite.position.copy(viTri);
      l.sprite.userData.co = 0;
      l.vl.rotation = l.goc;
      l.vl.opacity = 0;
      l.sprite.visible = true;
      dangChay = true;
    },

    phatQuang(doiTuong, mau, cuongDo) {
      const cd = kep(cuongDo);
      let p = timPQ(doiTuong);
      if (!p) {
        if (cd === 0) return; // chưa từng bật: không có gì để tắt
        const vlQuang = new THREE.SpriteMaterial({
          map: texQuang, color: 0x000000, transparent: true, opacity: 0, depthTest: true, depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const quang = new THREE.Sprite(vlQuang);
        quang.visible = false;
        quang.renderOrder = LOP.KINH; // sau nắp: phần giữa bị mặt đá che, chỉ còn quầng quanh mẫu (không phủ màu phát quang)
        quang.frustumCulled = false;
        nhom.add(quang);
        const goc = ganVatLieu(doiTuong);
        const mau0 = goc[0] ? goc[0].vl.emissive.clone().multiplyScalar(goc[0].vl.emissiveIntensity) : new THREE.Color(0);
        p = {
          obj: doiTuong, goc,
          mauDau: new THREE.Color(), mauDich: new THREE.Color(), mauHien: mau0,
          cdDau: 0, cdDich: 0, cdHien: goc[0] ? 1 : 0,
          quangDau: 0, quangDich: 0, quangHien: 0,
          t: 0, ms: MS_UV_LEN, chay: false, nha: false,
          quang, vlQuang, banKinh: 0,
        };
        // emissive gốc được gộp vào mauHien (cường độ 1) để chuyển mượt từ trạng thái đang thấy
        pqs.push(p);
      }
      viTriQuang(p);
      p.mauDau.copy(p.mauHien).multiplyScalar(p.cdHien);
      p.cdDau = 1;
      p.mauHien.copy(p.mauDau);
      p.cdHien = 1;
      p.quangDau = p.quangHien;
      // Màu đích: màu bài ghi × cường độ. Không có màu (trơ, chưa rõ) → đen: đá tối hẳn, không quầng.
      if (mau == null || cd === 0) p.mauDich.setRGB(0, 0, 0);
      else p.mauDich.setHex(mau).multiplyScalar(cd * CUONG_DO_MAX);
      p.cdDich = 1;
      p.quangDich = mau == null ? 0 : cd * (bac === 'thap' ? 0.25 : 0.4);
      p.nha = cd === 0;
      p.t = 0;
      p.ms = p.nha || mau == null ? MS_UV_XUONG : MS_UV_LEN;
      if (giam) {
        p.mauHien.copy(p.mauDich);
        p.quangHien = p.quangDich;
        if (p.nha) nhaPQ(p);
        else apPQ(p);
        return;
      }
      p.chay = true;
      dangChay = true;
    },

    vetDo(viTri, banKinh = 0.5) {
      vet.position.set(viTri.x, viTri.y + 0.003, viTri.z);
      vet.scale.setScalar(banKinh);
      vlVet.opacity = 0;
      vet.visible = true;
      tVet = 0;
      chayVet = true;
      dangChay = true;
    },

    datTuyChon(tc) {
      if (tc.giam != null) giam = tc.giam;
      if (tc.bac) bac = tc.bac;
    },

    capNhat(dtGiay) {
      if (!dangChay) return false;
      const dt = Math.min(0.1, Math.max(0, dtGiay)) * 1000;
      let con = false;

      // gợn: bán kính lan ease-out, mờ dần; mỏng dần khi lan (vòng scale đều nên chỉ mờ)
      for (const g of gon) {
        if (!g.chay) continue;
        g.t += dt;
        const p = (g.t - g.tre) / MS_GON;
        if (p >= 1) {
          g.chay = false;
          g.mesh.visible = false;
          continue;
        }
        con = true;
        if (p <= 0) { g.vl.opacity = 0; continue; }
        const r = g.r * (0.12 + 0.88 * easeOutCubic(p));
        g.mesh.scale.setScalar(r);
        g.vl.opacity = 0.55 * (1 - p) ** 1.6 * Math.min(1, p * 6);
      }

      // bọt: nổi nhanh dần (sức đẩy), lắc ngang nhẹ, phồng ra khi tách, vỡ (co lại) ở 12% cuối
      let coBot = false;
      for (let i = 0; i < SO_BOT; i++) {
        const b = bots[i]!;
        if (!b.chay) continue;
        b.t += dt;
        const p = (b.t - b.tre) / b.song;
        if (p >= 1) {
          b.chay = false;
          _m.makeScale(0, 0, 0);
          botMesh.setMatrixAt(i, _m);
          coBot = true;
          continue;
        }
        con = true;
        coBot = true;
        if (p <= 0) { _m.makeScale(0, 0, 0); botMesh.setMatrixAt(i, _m); continue; }
        const y = b.y + b.leo * p * p * (1.4 - 0.4 * p);
        const lac = Math.sin(b.pha + p * 14) * b.r * 0.9 * p;
        const phong = p < 0.15 ? p / 0.15 : p > 0.88 ? (1 - p) / 0.12 : 1;
        const r = b.r * phong;
        _v.set(b.x + lac, y, b.z + Math.cos(b.pha + p * 11) * b.r * 0.5 * p);
        _s.set(r, r * (1 - 0.15 * p), r);
        _m.compose(_v, _q.identity(), _s);
        botMesh.setMatrixAt(i, _m);
      }
      if (coBot) botMesh.instanceMatrix.needsUpdate = true;
      if (!bots.some((b) => b.chay)) botMesh.visible = false;

      // lóe: bật nhanh tới đỉnh ở 22%, tắt dần; xoay nhẹ. Giảm chuyển động: cùng cỡ, chỉ mờ.
      for (const l of loes) {
        if (!l.chay) continue;
        l.t += dt;
        const p = l.t / MS_LOE;
        if (p >= 1) {
          l.chay = false;
          l.sprite.visible = false;
          continue;
        }
        con = true;
        const len = p < 0.22 ? p / 0.22 : 1 - (p - 0.22) / 0.78;
        l.vl.opacity = Math.min(1, len * 1.1);
        l.sprite.userData.co = giam ? 0.07 : 0.07 * (0.35 + 0.65 * easeOutCubic(Math.min(1, p / 0.22))) * (1 - 0.3 * kep((p - 0.22) / 0.78));
        if (!giam) l.vl.rotation = l.goc + p * 0.35;
      }

      // vệt đỏ: hiện nhanh, mờ dần; loang nhẹ (không loang khi giảm chuyển động)
      if (chayVet) {
        tVet += dt;
        const p = tVet / MS_VET;
        if (p >= 1) {
          chayVet = false;
          vet.visible = false;
        } else {
          con = true;
          vlVet.opacity = 0.32 * (p < 0.15 ? p / 0.15 : (1 - p) / 0.85);
          if (!giam) vet.scale.setScalar(vet.scale.x * (1 + 0.0004 * dt));
        }
      }

      // phát quang: nội suy màu (đã nhân cường độ) và quầng
      for (let i = pqs.length - 1; i >= 0; i--) {
        const p = pqs[i]!;
        if (!p.chay) continue;
        p.t += dt;
        const k = kep(p.t / p.ms);
        // bật dần kiểu ống đèn nóng lên (ease-out), tắt nhanh hơn
        const e = easeOutCubic(k);
        p.mauHien.copy(p.mauDau).lerp(p.mauDich, e);
        p.cdHien = 1;
        p.quangHien = p.quangDau + (p.quangDich - p.quangDau) * e;
        _hop.setFromObject(p.obj);
        if (!_hop.isEmpty()) {
          _hop.getBoundingSphere(_cau);
          p.quang.position.copy(_cau.center);
        }
        if (k >= 1) {
          p.chay = false;
          if (p.nha) { nhaPQ(p); continue; }
        } else con = true;
        apPQ(p);
      }

      dangChay = con;
      return con;
    },

    huy() {
      for (let i = pqs.length - 1; i >= 0; i--) nhaPQ(pqs[i]!);
      canh.remove(nhom);
      hinhVong.dispose();
      for (const g of gon) g.vl.dispose();
      hinhBot.dispose();
      vlBot.dispose();
      botMesh.dispose();
      for (const l of loes) l.vl.dispose();
      hinhVet.dispose();
      vlVet.dispose();
      texLoe.dispose();
      texQuang.dispose();
      dangChay = false;
    },
  };
  return hu;
}

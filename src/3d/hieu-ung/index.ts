// P10 (V15): hiệu ứng phép đo trên bàn thẩm định. Ngắn (≤ 600 ms), đúng khoa học, không tài sản ngoài.
// - goNuoc: gợn tròn lan trên mặt chất lỏng khi đá chạm mặt. CHỈ bậc Thấp: bậc Cao, Vừa gợn nằm trong shader mặt
//   thoáng của dung-cu/chat-long.ts (mục 3.7), vẽ thêm vòng ở đây sẽ thành hai lớp gợn.
// - bot (đợt hiệu ứng 3D, A7, Đợt 2): bọt khí vẽ bằng một ShaderMaterial instanced (tấm quay về máy quay): rìa sáng
//   kiểu Fresnel, lõi trong, chấm phản chiếu. Có `nguon` (nhóm đá) thì sinh trên đỉnh lưới đá (nửa dưới), bám theo
//   đá 100–300 ms và to dần, rồi tách ra nổi lên nhanh dần (bọt to nổi nhanh hơn), lắc ngang theo sin, tới mặt thoáng
//   thì vỡ thành một vòng nằm ngang loang ra rồi mờ. Chỉ hình ảnh, không đổi kết quả. Một draw call.
// - loeSang: lóe sáng nhỏ bốn tia khi kính lúp bắt sáng; luôn cùng cỡ trên màn hình, đặt nhích về phía máy quay.
// - phatQuang / phatQuangUv: đèn UV bật dần, đá phát quang tăng dần theo màu bài ghi; null → tối hẳn (không bịa màu).
//   Đợt hiệu ứng 3D (A7, mục 3.8): bật tới 95% lúc 450 ms; tắt đèn thì lân quang (chỉ khi bài ghi) tắt dần e^(−t/τ);
//   quầng sprite cỡ theo cường độ ở bậc Vừa, Thấp (bậc Cao dùng bloom của hậu kỳ, không vẽ sprite).
// - phanCuc: độ sáng phân cực bậc Thấp qua emissive, làm mượt bằng lamMuot.
// MỘT CHỦ EMISSIVE (quyết định 6): chỉ file này ghi emissive của viên đá (UV, phân cực bậc Thấp).
// - vetDo (thêm, tuỳ chọn): vệt đỏ mờ trên mặt bàn khi dụng cụ bị từ chối (phần rung do P5 tu-choi.ts làm).
// Giảm chuyển động: gợn, bọt bỏ qua (trạng thái cuối là không còn gì); lóe sáng và vệt đỏ chỉ hiện rồi mờ,
// không đổi cỡ; phát quang đặt thẳng giá trị cuối.
// Không cấp phát trong capNhat: mọi vật dựng sẵn thành bể (pool) lúc tạo. Mọi vật depthTest: true.
// Công thức thuần (phân cực |sin 2θ|², vạch bóng, quỹ đạo thả) ở ./cong-thuc.ts.
import * as THREE from 'three';
import { LOP } from '../hop-dong';
import { batDanUv, easeOutCubic, kep, lamMuot, lanQuangSau } from './cong-thuc';

export * from './cong-thuc';

export type BacHieuUng = 'cao' | 'vua' | 'thap';

export interface HieuUng {
  goNuoc(viTri: THREE.Vector3, banKinh: number): void;
  /**
   * Bọt khí quanh viTri. tc.nguon: nhóm đá (bọt sinh trên đỉnh lưới đá, bám theo đá rồi tách); tc.matThoang: độ cao
   * (thế giới) của mặt chất lỏng, nơi bọt vỡ (thiếu: viTri.y).
   */
  bot(viTri: THREE.Vector3, soLuong: number, tc?: { nguon?: THREE.Object3D | null; matThoang?: number }): void;
  /** Lân quang sau khi tắt đèn: đá đang phát quang tắt dần e^(−t/τ) từ độ sáng đang thấy (τ giây; ≤ 0 = tắt thường). */
  lanQuang(doiTuong: THREE.Object3D, tau: number): void;
  loeSang(viTri: THREE.Vector3): void;
  /**
   * Đặt phát quang của `doiTuong` (mọi vật liệu có `emissive` bên trong). Tăng dần trong 450 ms, giảm trong 250 ms.
   * - `mau` là màu bài ghi (0xRRGGBB); `null` = bài ghi trơ hoặc chưa rõ: đá tối hẳn (emissive 0), không quầng.
   * - `cuongDo` 0–1 (độ mạnh tương đối; 1 ≈ emissiveIntensity 1,8). `cuongDo` = 0: tắt dần rồi trả lại
   *   emissive gốc của vật liệu (nhả quyền điều khiển).
   */
  phatQuang(doiTuong: THREE.Object3D, mau: number | null, cuongDo: number): void;
  /**
   * Đèn UV theo dữ liệu bài (A7, mục 3.8). `bat` true: `pq` null = trơ (emissive 0, không quầng); có pq: bật dần
   * tới màu × cuong (95% lúc 450 ms). `bat` false: pq có lân quang (τ > 0, bài ghi) → tắt dần e^(−t/τ) theo màu lân
   * quang; không thì tắt trong 250 ms. Giảm chuyển động: đặt thẳng trạng thái cuối (tắt là tắt hẳn).
   * Nhận cả `PhatQuangUv` của src/game/ban.ts và `MauUv` của hop-dong.ts.
   */
  phatQuangUv(doiTuong: THREE.Object3D, pq: PhatQuangVao | null, bat: boolean): void;
  /**
   * Phân cực bậc Thấp (A3 không có lượt vẽ phân cực): emissive = mau × sang × 1,4, làm mượt bằng lamMuot (τ 0,08 s).
   * `mau` null = nhả (trả emissive gốc). Gọi mỗi lần độ sáng đích đổi, không cần gọi mỗi khung.
   */
  phanCuc(doiTuong: THREE.Object3D, mau: number | null, sang: number): void;
  /** Thêm (tuỳ chọn): vệt đỏ mờ trên mặt phẳng ngang tại viTri, bán kính banKinh (mặc định 0,5), 500 ms. */
  vetDo?(viTri: THREE.Vector3, banKinh?: number): void;
  /** Thêm (tuỳ chọn): đổi bậc hoặc giảm chuyển động tại chỗ. */
  datTuyChon?(tc: Partial<{ giam: boolean; bac: BacHieuUng }>): void;
  /** true = còn hiệu ứng đang chạy, cần vẽ khung tiếp. */
  capNhat(dtGiay: number): boolean;
  huy(): void;
}

/** Phát quang đầu vào: `PhatQuangUv` (ban.ts, lanQuang {mau, tau}) hoặc `MauUv` (hop-dong.ts, lanQuang = τ). */
export type PhatQuangVao = {
  mau: string;
  /** 0–1 (quy ước trình bày, quyết định 8). */
  cuong: number;
  lanQuang?: number | { mau: string; tau: number } | null;
};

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
/**
 * Bọt (quy ước trình bày, quyết định 8): trễ xuất hiện, thời gian bám đá 100–300 ms, gia tốc nổi (theo bán kính
 * 0,015), trần vận tốc, thời gian vỡ thành vòng, tuổi tối đa (bọt chưa tới mặt thì vỡ tại chỗ). Đơn vị thế giới, ms.
 */
export const BOT = { tre: 120, bamMin: 100, bamMax: 300, giaToc: 2.4, vMax: 0.9, msVo: 200, tuoiMax: 1600 } as const;
const MS_LOE = 380;
const MS_VET = 500;
/**
 * Thời lượng đường cong bật UV (batDanUv = easeOutCubic): tới 95% lúc 0,632 × 712 ≈ 450 ms (mục 3.8: 450 ± 50 ms).
 * A10 đo bằng `batDanUv(t, MS_UV_BAT)`.
 */
export const MS_UV_BAT = 712;
const MS_UV_XUONG = 250;
/** emissive khi cuong = 1. "Yếu" (0,3) → 0,54 < 1 sau tone mapping, không loé bloom (mục 3.8). */
export const CUONG_DO_MAX = 1.8;
/** Quầng sprite (bậc Vừa, Thấp): độ đục và cỡ (bội số bán kính hình bao) theo cường độ. Bậc Cao: 0 (bloom). */
export const QUANG_UV = { duc: { vua: 0.42, thap: 0.3 }, coGoc: 2.2, coTheoCuong: 1.6 } as const;
/** Lân quang tắt hẳn (nhả emissive) khi còn dưới mức này. */
const LQ_NGUONG = 0.01;
const PC_SANG = 1.4;         // cùng thang V14 (vat-lieu-da.ts)
const PC_TAU = 0.08;

type Gon = { mesh: THREE.Mesh; vl: THREE.MeshBasicMaterial; t: number; tre: number; r: number; chay: boolean };
/** pha: 0 trễ, 1 bám đá, 2 nổi, 3 vỡ. */
type Bot = {
  chay: boolean; pha: 0 | 1 | 2 | 3; t: number; tuoi: number; tre: number; bam: number; r: number; lac: number;
  x: number; y: number; z: number; v: number; mat: number;
  /** Mesh đá và đỉnh (toạ độ của mesh) để bám theo; null = đứng tại x, y, z. */
  luoi: THREE.Object3D | null; dinh: THREE.Vector3;
};

const VS_BOT = /* glsl */ `
attribute vec3 aTam;
attribute float aCo;
attribute float aVo;
varying vec2 vUv;
varying float vVo;
void main() {
  vUv = uv * 2.0 - 1.0;
  vVo = aVo;
  vec4 mv;
  if ( aVo > 0.0 ) {
    // Vỡ: vòng nằm ngang trên mặt thoáng, loang ra.
    float co = aCo * ( 1.0 + aVo * 2.2 );
    mv = modelViewMatrix * vec4( aTam + vec3( position.x, 0.0, - position.y ) * co, 1.0 );
  } else {
    mv = modelViewMatrix * vec4( aTam, 1.0 );
    mv.xy += position.xy * aCo;
  }
  gl_Position = projectionMatrix * mv;
}`;

const FS_BOT = /* glsl */ `
uniform float uDuc;
varying vec2 vUv;
varying float vVo;
void main() {
  float d = length( vUv );
  if ( d > 1.0 ) discard;
  vec3 mau;
  float a;
  if ( vVo > 0.0 ) {
    float vong = smoothstep( 0.6, 0.82, d ) * ( 1.0 - smoothstep( 0.86, 1.0, d ) );
    a = vong * ( 1.0 - vVo ) * 0.75;
    mau = vec3( 0.93, 0.95, 0.97 );
  } else {
    // Cầu nhìn từ trước: z = sqrt(1 - d^2); rìa Fresnel (1 - z)^2, lõi gần trong suốt, chấm phản chiếu trên-trái
    // và một chấm nhỏ dưới-phải (ánh sáng đi xuyên bọt hội tụ).
    float z = sqrt( max( 0.0, 1.0 - d * d ) );
    float vien = pow( 1.0 - z, 2.0 );
    float cham = 1.0 - smoothstep( 0.0, 0.2, length( vUv - vec2( - 0.36, 0.38 ) ) );
    float cham2 = ( 1.0 - smoothstep( 0.0, 0.12, length( vUv - vec2( 0.3, - 0.34 ) ) ) ) * 0.45;
    a = clamp( 0.05 + vien * 0.9 + cham + cham2, 0.0, 1.0 );
    mau = vec3( 0.86, 0.9, 0.95 ) * ( 0.55 + 0.45 * vien ) + vec3( cham + cham2 ) * 1.3;
  }
  gl_FragColor = vec4( mau, a * uDuc );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
type Loe = { sprite: THREE.Sprite; vl: THREE.SpriteMaterial; t: number; chay: boolean; goc: number };
type VlGoc = { vl: THREE.Material & { emissive: THREE.Color; emissiveIntensity: number }; mau: THREE.Color; cuong: number };
type PhatQuang = {
  obj: THREE.Object3D;
  goc: VlGoc[];
  mauDau: THREE.Color; mauDich: THREE.Color; mauHien: THREE.Color;
  quangDau: number; quangDich: number; quangHien: number;
  /** 'chuyen': nội suy mauDau → mauDich; 'lan': lân quang mauDau × e^(−t/τ); 'pc': phân cực, lamMuot về mauDich. */
  pha: 'chuyen' | 'lan' | 'pc';
  tau: number;
  t: number; ms: number; chay: boolean; nha: boolean;
  /** Lân quang chờ dùng khi tắt đèn (màu đã nhân cường độ, τ giây); tau 0 = không. */
  lqMau: THREE.Color; lqTau: number;
  quang: THREE.Sprite; vlQuang: THREE.SpriteMaterial; banKinh: number;
};

// biến tạm đầu module: không cấp phát trong vòng vẽ
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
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

  // ----- bọt khí: một lưới instanced (tấm vuông quay về máy quay), ShaderMaterial -----
  const SO_BOT = 32;
  const tamBot = new THREE.PlaneGeometry(2, 2);
  const hinhBot = new THREE.InstancedBufferGeometry();
  hinhBot.index = tamBot.index;
  hinhBot.setAttribute('position', tamBot.getAttribute('position'));
  hinhBot.setAttribute('uv', tamBot.getAttribute('uv'));
  const aTam = new THREE.InstancedBufferAttribute(new Float32Array(SO_BOT * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const aCo = new THREE.InstancedBufferAttribute(new Float32Array(SO_BOT), 1).setUsage(THREE.DynamicDrawUsage);
  const aVo = new THREE.InstancedBufferAttribute(new Float32Array(SO_BOT), 1).setUsage(THREE.DynamicDrawUsage);
  hinhBot.setAttribute('aTam', aTam);
  hinhBot.setAttribute('aCo', aCo);
  hinhBot.setAttribute('aVo', aVo);
  hinhBot.instanceCount = SO_BOT;
  const vlBot = new THREE.ShaderMaterial({
    uniforms: { uDuc: { value: 0.8 } }, vertexShader: VS_BOT, fragmentShader: FS_BOT,
    transparent: true, depthWrite: false, depthTest: true,
  });
  const botMesh = new THREE.Mesh(hinhBot, vlBot);
  botMesh.name = 'botKhi';
  botMesh.frustumCulled = false;
  botMesh.renderOrder = LOP.KINH + 0.05; // sau thân và mặt chất lỏng (chat-long.ts: +0, +0,02), trước thành lọ (+0,1)
  botMesh.visible = false;
  botMesh.castShadow = false;
  nhom.add(botMesh);
  const bots: Bot[] = [];
  for (let i = 0; i < SO_BOT; i++) {
    bots.push({
      chay: false, pha: 0, t: 0, tuoi: 0, tre: 0, bam: 0, r: 0, lac: 0, x: 0, y: 0, z: 0, v: 0, mat: 0,
      luoi: null, dinh: new THREE.Vector3(),
    });
  }
  const _hopDa = new THREE.Box3();
  const _tamDa = new THREE.Vector3();
  /** Chọn đỉnh nửa dưới của lưới đá, đẩy ra ngoài 4% (bọt nằm trên mặt đá). Ghi vào out; false nếu không có đỉnh. */
  const dinhDa = (luoiDa: THREE.Mesh, out: THREE.Vector3) => {
    const pos = luoiDa.geometry.getAttribute('position');
    if (!pos || pos.count === 0) return false;
    if (!luoiDa.geometry.boundingBox) luoiDa.geometry.computeBoundingBox();
    _hopDa.copy(luoiDa.geometry.boundingBox!);
    _hopDa.getCenter(_tamDa);
    for (let k = 0; k < 10; k++) {
      out.fromBufferAttribute(pos as THREE.BufferAttribute, Math.floor(ngauNhien() * pos.count));
      if (out.y <= _tamDa.y) break;
    }
    out.sub(_tamDa).multiplyScalar(1.04).add(_tamDa);
    return true;
  };
  /**
   * Lưới đá để sinh bọt: chính `o` nếu là Mesh (nên truyền lưới viên đá); nhóm thì lấy lưới đang hiện có hình bao
   * lớn nhất (viên đá lớn hơn bao thể, nắp, chấu).
   */
  const timLuoi = (o: THREE.Object3D): THREE.Mesh | null => {
    if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).geometry?.getAttribute('position')) return o as THREE.Mesh;
    let kq: THREE.Mesh | null = null, lon = 0;
    o.traverseVisible((x) => {
      const m = x as THREE.Mesh;
      if (!m.isMesh || m.userData.hitbox || !m.geometry?.getAttribute('position')) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const r = m.geometry.boundingSphere!.radius * m.getWorldScale(_tamDa).x;
      if (r > lon) { lon = r; kq = m; }
    });
    return kq;
  };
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
      g.vl.emissiveIntensity = 1;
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
  };
  /** Cỡ quầng theo cường độ (bội số bán kính hình bao). */
  const coQuang = (p: PhatQuang, cuong: number) => {
    const co = p.banKinh * (QUANG_UV.coGoc + QUANG_UV.coTheoCuong * kep(cuong));
    p.quang.scale.set(co, co, 1);
  };
  /** Bậc Cao: 0 (bloom của hậu kỳ lo quầng). Vừa, Thấp: sprite đục theo cường độ. */
  const ducQuang = (cuong: number) => (bac === 'cao' ? 0 : QUANG_UV.duc[bac] * kep(cuong));

  /** Lấy (hoặc tạo) mục phát quang của vật; mục mới bắt đầu từ emissive đang thấy (gộp cường độ vào màu). */
  const layPQ = (obj: THREE.Object3D): PhatQuang => {
    const co = timPQ(obj);
    if (co) return co;
    const vlQuang = new THREE.SpriteMaterial({
      map: texQuang, color: 0x000000, transparent: true, opacity: 0, depthTest: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const quang = new THREE.Sprite(vlQuang);
    quang.visible = false;
    quang.renderOrder = LOP.KINH; // sau nắp: phần giữa bị mặt đá che, chỉ còn quầng quanh mẫu (không phủ màu phát quang)
    quang.frustumCulled = false;
    nhom.add(quang);
    const goc = ganVatLieu(obj);
    const mau0 = goc[0] ? goc[0].vl.emissive.clone().multiplyScalar(goc[0].vl.emissiveIntensity) : new THREE.Color(0);
    const p: PhatQuang = {
      obj, goc,
      mauDau: new THREE.Color(), mauDich: new THREE.Color(), mauHien: mau0,
      quangDau: 0, quangDich: 0, quangHien: 0,
      pha: 'chuyen', tau: 0,
      t: 0, ms: MS_UV_BAT, chay: false, nha: false,
      lqMau: new THREE.Color(), lqTau: 0,
      quang, vlQuang, banKinh: 0,
    };
    pqs.push(p);
    return p;
  };

  /** Chuyển tới màu đích `dich` (đã nhân cường độ; null = tối). nha = xong thì trả emissive gốc. */
  const chuyenPQ = (p: PhatQuang, dich: THREE.Color | null, cuong: number, nha: boolean, ms: number) => {
    viTriQuang(p);
    p.pha = 'chuyen';
    p.mauDau.copy(p.mauHien);
    if (dich) p.mauDich.copy(dich);
    else p.mauDich.setRGB(0, 0, 0);
    p.quangDau = p.quangHien;
    p.quangDich = dich ? ducQuang(cuong) : 0;
    if (dich) coQuang(p, cuong);
    p.nha = nha;
    p.t = 0;
    p.ms = ms;
    if (giam) {
      p.mauHien.copy(p.mauDich);
      p.quangHien = p.quangDich;
      p.chay = false;
      if (nha) nhaPQ(p);
      else apPQ(p);
      return;
    }
    p.chay = true;
    dangChay = true;
  };

  const _mauTam = new THREE.Color();

  const soVongGon = () => (bac === 'cao' ? 3 : bac === 'vua' ? 2 : 1);
  const tranBot = () => (bac === 'cao' ? SO_BOT : bac === 'vua' ? 16 : 8);

  let dangChay = false;

  const hu: HieuUng = {
    goNuoc(viTri, banKinh) {
      if (giam || bac !== 'thap') return; // Cao, Vừa: gợn trong shader mặt thoáng (chat-long.ts)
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

    bot(viTri, soLuong, tc) {
      if (giam) return;
      const n = Math.min(Math.max(0, Math.round(soLuong)), tranBot());
      const luoiDa = tc?.nguon ? timLuoi(tc.nguon) : null;
      if (luoiDa) luoiDa.updateWorldMatrix(true, false);
      const mat = tc?.matThoang ?? viTri.y;
      let dat = 0;
      for (const b of bots) {
        if (dat >= n) break;
        if (b.chay) continue;
        b.chay = true;
        b.pha = 0;
        b.t = 0;
        b.tuoi = 0;
        b.tre = ngauNhien() * BOT.tre;
        b.bam = BOT.bamMin + ngauNhien() * (BOT.bamMax - BOT.bamMin);
        b.r = 0.008 + ngauNhien() * 0.014;
        b.lac = ngauNhien() * Math.PI * 2;
        b.v = 0;
        b.mat = mat;
        b.luoi = luoiDa && dinhDa(luoiDa, b.dinh) ? luoiDa : null;
        if (b.luoi) {
          _v.copy(b.dinh).applyMatrix4(b.luoi.matrixWorld);
          b.x = _v.x; b.y = _v.y; b.z = _v.z;
        } else {
          const goc = ngauNhien() * Math.PI * 2, rr = Math.sqrt(ngauNhien()) * 0.07;
          b.x = viTri.x + Math.cos(goc) * rr;
          b.y = Math.min(viTri.y, mat - 0.03);
          b.z = viTri.z + Math.sin(goc) * rr;
        }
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
      if (cd === 0) {
        const p = timPQ(doiTuong);
        if (p) chuyenPQ(p, null, 0, true, MS_UV_XUONG);
        return;
      }
      const p = layPQ(doiTuong);
      p.lqTau = 0;
      if (mau == null) chuyenPQ(p, null, 0, false, MS_UV_XUONG);
      else chuyenPQ(p, _mauTam.setHex(mau).multiplyScalar(cd * CUONG_DO_MAX), cd, false, MS_UV_BAT);
    },

    phatQuangUv(doiTuong, pq, bat) {
      if (bat) {
        const p = layPQ(doiTuong);
        if (!pq) {
          // Trơ / bài không ghi sóng này: tối hẳn, không quầng, không lân quang.
          p.lqTau = 0;
          chuyenPQ(p, null, 0, false, MS_UV_XUONG);
          return;
        }
        const cd = kep(pq.cuong);
        const lq = pq.lanQuang;
        const tau = typeof lq === 'number' ? lq : lq?.tau ?? 0;
        p.lqTau = tau > 0 ? tau : 0;
        if (p.lqTau > 0) p.lqMau.set(typeof lq === 'object' && lq ? lq.mau : pq.mau);
        chuyenPQ(p, _mauTam.set(pq.mau).multiplyScalar(cd * CUONG_DO_MAX), cd, false, MS_UV_BAT);
        return;
      }
      const p = timPQ(doiTuong);
      if (!p) return;
      const sang = Math.max(p.mauHien.r, p.mauHien.g, p.mauHien.b);
      if (p.lqTau > 0 && !giam && p.pha !== 'pc' && sang > 1e-3) {
        // Lân quang (chỉ khi bài ghi): bắt đầu từ độ sáng đang thấy, theo màu lân quang bài ghi, tắt dần e^(−t/τ).
        const mMax = Math.max(p.lqMau.r, p.lqMau.g, p.lqMau.b, 1e-6);
        p.mauDau.copy(p.lqMau).multiplyScalar(sang / mMax);
        p.pha = 'lan';
        p.tau = p.lqTau;
        p.quangDau = p.quangHien;
        p.nha = true;
        p.t = 0;
        p.chay = true;
        dangChay = true;
        return;
      }
      chuyenPQ(p, null, 0, true, MS_UV_XUONG);
    },

    lanQuang(doiTuong, tau) {
      // Cho ban/index.ts (gọi khi tắt đèn, kèm τ của bài): lân quang theo màu đang phát, tắt dần e^(−t/τ).
      const p = timPQ(doiTuong);
      if (!p) return;
      p.lqTau = tau > 0 ? tau : 0;
      if (p.lqTau > 0) {
        p.lqMau.copy(p.pha === 'chuyen' ? p.mauDich : p.mauHien);
        const m = Math.max(p.lqMau.r, p.lqMau.g, p.lqMau.b);
        if (m > 1e-6) p.lqMau.multiplyScalar(1 / m);
      }
      hu.phatQuangUv(doiTuong, null, false);
    },

    phanCuc(doiTuong, mau, sang) {
      let p = timPQ(doiTuong);
      if (mau == null) {
        if (p) nhaPQ(p);
        return;
      }
      if (p && p.pha !== 'pc') { nhaPQ(p); p = null; } // UV còn sót (đổi chế độ): trả gốc rồi mới bắt đầu
      if (!p) p = layPQ(doiTuong);
      p.pha = 'pc';
      p.quangDich = p.quangHien = 0;
      p.lqTau = 0;
      p.mauDich.setHex(mau).multiplyScalar(kep(sang) * PC_SANG);
      p.nha = false;
      if (giam) {
        p.mauHien.copy(p.mauDich);
        p.chay = false;
        apPQ(p);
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

      // bọt: trễ → bám đá (to dần, theo đá) → nổi nhanh dần, lắc ngang → vỡ thành vòng trên mặt thoáng
      let coBot = false, conBot = false;
      for (let i = 0; i < SO_BOT; i++) {
        const b = bots[i]!;
        if (!b.chay) continue;
        coBot = true;
        b.t += dt;
        b.tuoi += dt;
        let co = 0, vo = 0;
        if (b.pha === 0 && b.t >= b.tre) { b.pha = 1; b.t = 0; }
        if (b.pha === 1) {
          if (b.luoi) {
            _v.copy(b.dinh).applyMatrix4(b.luoi.matrixWorld);
            b.x = _v.x; b.y = _v.y; b.z = _v.z;
          }
          const p = Math.min(1, b.t / b.bam);
          co = b.y < b.mat ? b.r * (0.35 + 0.65 * p * p * (3 - 2 * p)) : 0; // trên mặt thoáng: chưa thành bọt
          if (p >= 1) {
            b.pha = b.y < b.mat - b.r * 0.5 ? 2 : 3;
            b.t = 0;
            if (b.pha === 3) b.y = b.mat; // đã ở (sát) mặt thoáng: vỡ ngay trên mặt
          }
        } else if (b.pha === 2) {
          // sức đẩy: bọt to nổi nhanh hơn
          b.v = Math.min(BOT.vMax, b.v + BOT.giaToc * (b.r / 0.015) * dt / 1000);
          b.y += b.v * dt / 1000;
          co = b.r;
          if (b.y >= b.mat - b.r * 0.5 || b.tuoi > BOT.tuoiMax) {
            if (b.y >= b.mat - b.r * 0.5) b.y = b.mat; // tới mặt: vỡ trên mặt; quá tuổi: vỡ tại chỗ
            b.pha = 3;
            b.t = 0;
          }
        }
        if (b.pha === 3) {
          const p = b.t / BOT.msVo;
          if (p >= 1) {
            b.chay = false;
            aCo.setX(i, 0);
            aVo.setX(i, 0);
            continue;
          }
          co = b.r;
          vo = Math.max(1e-3, p);
        }
        conBot = true;
        const noi = b.pha === 2;
        aTam.setXYZ(i,
          b.x + (noi ? Math.sin(b.lac + b.t * 0.018) * b.r * 0.8 : 0),
          b.y,
          b.z + (noi ? Math.cos(b.lac + b.t * 0.013) * b.r * 0.4 : 0));
        aCo.setX(i, co);
        aVo.setX(i, vo);
      }
      if (coBot) {
        aTam.needsUpdate = true;
        aCo.needsUpdate = true;
        aVo.needsUpdate = true;
      }
      if (conBot) con = true;
      else botMesh.visible = false;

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

      // phát quang: nội suy màu (đã nhân cường độ) và quầng; lân quang tắt dần; phân cực làm mượt
      for (let i = pqs.length - 1; i >= 0; i--) {
        const p = pqs[i]!;
        if (!p.chay) continue;
        p.t += dt;
        if (p.pha === 'pc') {
          const d = dt / 1000;
          const h = p.mauHien, m = p.mauDich;
          h.r = lamMuot(h.r, m.r, d, PC_TAU);
          h.g = lamMuot(h.g, m.g, d, PC_TAU);
          h.b = lamMuot(h.b, m.b, d, PC_TAU);
          if (Math.abs(h.r - m.r) + Math.abs(h.g - m.g) + Math.abs(h.b - m.b) < 1e-3) { h.copy(m); p.chay = false; } else con = true;
          apPQ(p);
          continue;
        }
        if (p.pha === 'lan') {
          const f = lanQuangSau(p.t / 1000, p.tau);
          p.mauHien.copy(p.mauDau).multiplyScalar(f);
          p.quangHien = p.quangDau * f;
          if (f < LQ_NGUONG) { p.chay = false; nhaPQ(p); continue; }
          con = true;
          apPQ(p);
          continue;
        }
        const k = kep(p.t / p.ms);
        // Bật: batDanUv trên MS_UV_BAT (95% lúc 450 ms). Tắt: ease-out 250 ms.
        const e = p.ms === MS_UV_BAT ? batDanUv(p.t, p.ms) : easeOutCubic(k);
        p.mauHien.copy(p.mauDau).lerp(p.mauDich, e);
        p.quangHien = p.quangDau + (p.quangDich - p.quangDau) * e;
        if (p.quangHien > 0.002) {
          _hop.setFromObject(p.obj);
          if (!_hop.isEmpty()) {
            _hop.getBoundingSphere(_cau);
            p.quang.position.copy(_cau.center);
          }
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
      tamBot.dispose();
      vlBot.dispose();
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

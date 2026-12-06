// Đá mẹ và cụm tinh thể (v4 3D-Đ11, docs/nang-cap/3d.md). Quy ước trình bày, không phải số đo:
//   - cumTinhThe(dang, rand): 3–6 tinh thể theo dạng thô của loài (khoiThoTheoDang, thu 0,35–0,7, trục nghiêng ≤ 25°
//     quanh pháp tuyến đế) cắm vào một khối đá mẹ. Kho dùng cho kiểu `tinh-the` (trước là một lăng trụ có chóp chung).
//   - khoiDaMeBam(hop, rand): cục đá mẹ bám ở đầu vỡ của mẫu thô trên bàn (chỉ khi ca có cờ đá mẹ), không đổi số đo.
//   - taoVatLieuDaMe(bac): nâu xám, roughness 0,9; Cao/Vừa thêm nhiễu fBm chiếu ba mặt (triplanar, không cần uv); Thấp
//     chỉ màu đỉnh. Chặn NaN: chuẩn hoá có cận dưới, không pow, so bit số mũ trước khi nhân màu.
// Đá mẹ là icosahedron chia 2 lần (180 tam giác), dịch đỉnh theo nhiễu (cùng hạt giống thì cùng hình).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DANG_THO, khoiThoTheoDang, trucCCua, type DangTho } from './hinh-tho.ts';
import type { Bac } from '../hop-dong';

type R = () => number;

/** Khung của cụm (như khối thô): bán kính ngang ≤ 0,9, cao ≤ 1,1. */
export const KHUNG_CUM = { ngang: 0.9, cao: 1.1 } as const;
/** Đỉnh đá mẹ dịch theo bán kính trong [1 − PHINH, 1 + PHINH]. */
export const PHINH_DA_ME = 0.14;
/** Nghiêng tối đa của trục tinh thể so với pháp tuyến đế (độ). */
export const NGHIENG_TOI_DA = 25;
/** Dạng không có hình tinh thể (cuội, cục vỡ) thì cụm dùng lăng trụ có mũi. */
const DANG_DU_PHONG: DangTho = 'thach-anh';

// ---------- Nhiễu (JS, cho hình) ----------
function bam(ix: number, iy: number, iz: number, hat: number) {
  let h = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + hat * 144665) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const muot = (t: number) => t * t * (3 - 2 * t);
function nhieu3(x: number, y: number, z: number, hat: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = muot(x - ix), fy = muot(y - iy), fz = muot(z - iz);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const g = (dx: number, dy: number, dz: number) => bam(ix + dx, iy + dy, iz + dz, hat);
  return l(
    l(l(g(0, 0, 0), g(1, 0, 0), fx), l(g(0, 1, 0), g(1, 1, 0), fx), fy),
    l(l(g(0, 0, 1), g(1, 0, 1), fx), l(g(0, 1, 1), g(1, 1, 1), fx), fy),
    fz,
  );
}
/** fBm 3 tầng, trong [0, 1]. */
function fbm3(x: number, y: number, z: number, hat: number) {
  let s = 0, a = 0.5, f = 1, t = 0;
  for (let i = 0; i < 3; i++) {
    s += a * nhieu3(x * f, y * f, z * f, hat + i * 17);
    t += a;
    a *= 0.5;
    f *= 2.03;
  }
  return s / t;
}

const NAU = new THREE.Color('#5c5148');
const XAM = new THREE.Color('#8b837a');

/**
 * Khối đá mẹ: icosahedron chia 2 lần, mỗi đỉnh dịch theo fBm (đỉnh trùng nhau dịch như nhau nên không hở), co theo
 * (rx, ry, rz), màu đỉnh nâu xám theo nhiễu. Không chỉ số; pháp tuyến phẳng từng mặt (mặt vỡ của đá).
 */
export function khoiDaMe(rand: R, rx: number, ry: number, rz: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 2);
  g.deleteAttribute('uv');
  const p = g.getAttribute('position');
  const hat = Math.floor(rand() * 1e6);
  const lech = [rand() * 9, rand() * 9, rand() * 9];
  const mau = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = fbm3(x * 1.7 + lech[0], y * 1.7 + lech[1], z * 1.7 + lech[2], hat);
    const s = 1 - PHINH_DA_ME + 2 * PHINH_DA_ME * n;
    p.setXYZ(i, x * s * rx, y * s * ry, z * s * rz);
    const m = fbm3(x * 3.1 + 5, y * 3.1, z * 3.1 - 2, hat + 101);
    c.copy(NAU).lerp(XAM, Math.min(1, Math.max(0, m * 1.3 - 0.15)));
    mau[i * 3] = c.r; mau[i * 3 + 1] = c.g; mau[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(mau, 3));
  g.computeVertexNormals();
  g.computeBoundingBox();
  return g;
}

export type CumTinhThe = {
  /** Các tinh thể đã gộp (position, normal, aVo): vẽ bằng vật liệu đá. */
  tinhThe: THREE.BufferGeometry;
  /** Khối đá mẹ (position, normal, color). Cùng hệ toạ độ với tinhThe. */
  daMe: THREE.BufferGeometry;
  /** Đỉnh xa nhất của từng tinh thể (để kiểm không tinh thể nào lọt hẳn trong đá mẹ). */
  dinhTinhThe: THREE.Vector3[];
  /** Elipxoit chưa phình của đá mẹ sau khi đưa về khung: tâm và ba bán trục. */
  khungDaMe: { tam: THREE.Vector3; r: THREE.Vector3 };
};

const TRUC_Y = new THREE.Vector3(0, 1, 0);

/** Một tinh thể đứng: trục c dọc +y, đầu vỡ (nếu có) ở dưới, đáy ở y = 0, tâm ngang ở gốc. Trả cả chiều cao. */
function tinhTheDung(dang: DangTho, rand: R): { g: THREE.BufferGeometry; cao: number } {
  const g = khoiThoTheoDang(dang, rand);
  for (const ten of Object.keys(g.attributes)) if (ten !== 'position' && ten !== 'normal' && ten !== 'aVo') g.deleteAttribute(ten);
  // Khối nằm (trục c dọc x, đầu vỡ ở +x, hinh-tho.ts nam()): quay −90° quanh z để đầu vỡ xuống dưới.
  if (trucCCua(dang) === 'x') g.rotateZ(-Math.PI / 2);
  g.computeBoundingBox();
  const b = g.boundingBox!;
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  return { g, cao: b.max.y - b.min.y };
}

/** Hướng lệch khỏi n một góc ≤ gocMax (rad), quanh một trục vuông góc ngẫu nhiên. */
function lechHuong(n: THREE.Vector3, gocMax: number, rand: R): THREE.Vector3 {
  const phu = Math.abs(n.y) < 0.9 ? TRUC_Y : new THREE.Vector3(1, 0, 0);
  const a = new THREE.Vector3().crossVectors(n, phu).normalize();
  a.applyAxisAngle(n, rand() * Math.PI * 2);
  return n.clone().applyAxisAngle(a, rand() * gocMax).normalize();
}

/**
 * Cụm tinh thể trên đá mẹ, trong khung Kho (ngang ≤ 0,9, cao ≤ 1,1). dang: dạng thô của loài (dang-tho.ts); thiếu,
 * sai hay không có hình tinh thể (cuội, cục vỡ) thì dùng lăng trụ có mũi. Cùng hạt giống thì cùng hình.
 */
export function cumTinhThe(dang: string | null | undefined, rand: R): CumTinhThe {
  const d: DangTho = dang && (DANG_THO as readonly string[]).includes(dang) && dang !== 'cuoi' && dang !== 'khoi'
    ? (dang as DangTho)
    : DANG_DU_PHONG;
  // Đá mẹ: elipxoit dẹt, tâm thấp; tinh thể mọc từ nửa trên.
  const rx = 0.62, ry = 0.3, rz = 0.52, cy = 0;
  const daMe = khoiDaMe(rand, rx, ry, rz);
  const n = 3 + Math.min(3, Math.floor(rand() * 4));
  const ds: THREE.BufferGeometry[] = [];
  const dinh: THREE.Vector3[] = [];
  const goc0 = rand() * Math.PI * 2;
  const q = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    // Điểm đế trên mặt elipxoit (chưa phình): tinh thể đầu ở gần đỉnh, các tinh thể sau vòng quanh.
    const a = goc0 + (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.5;
    const f = i === 0 ? rand() * 0.2 : 0.35 + rand() * 0.4;
    const de = new THREE.Vector3(rx * f * Math.cos(a), cy + ry * Math.sqrt(Math.max(1 - f * f, 0)), rz * f * Math.sin(a));
    const phap = new THREE.Vector3(de.x / (rx * rx), (de.y - cy) / (ry * ry), de.z / (rz * rz)).normalize();
    const huong = lechHuong(phap, (NGHIENG_TOI_DA * Math.PI) / 180, rand);
    const { g, cao } = tinhTheDung(d, rand);
    const k = (i === 0 ? 0.55 + rand() * 0.15 : 0.35 + rand() * 0.3); // 0,35–0,7
    const caoK = cao * k;
    // Cắm sâu một phần tư chiều cao (ít nhất 0,1) để đế phủ chỗ đá mẹ lõm.
    const sau = Math.max(0.25 * caoK, 0.1);
    q.setFromUnitVectors(TRUC_Y, huong);
    const xoayRieng = new THREE.Quaternion().setFromAxisAngle(TRUC_Y, rand() * Math.PI * 2);
    q.multiply(xoayRieng);
    const goc = de.clone().addScaledVector(huong, -sau);
    m.compose(goc, q, new THREE.Vector3(k, k, k));
    g.applyMatrix4(m);
    ds.push(g);
    dinh.push(goc.clone().addScaledVector(huong, caoK));
  }
  const tinhThe = mergeGeometries(ds) ?? ds[0];
  if (tinhThe !== ds[0]) for (const g of ds) g.dispose();

  // Đưa cả cụm về khung: tâm hộp bao về gốc, co giãn đều cho vừa khung (cụm nhỏ thì phóng tới 1,6 lần).
  tinhThe.computeBoundingBox();
  const hop = tinhThe.boundingBox!.clone().union(daMe.boundingBox!);
  const tam = hop.getCenter(new THREE.Vector3());
  const rong = Math.max(hop.max.x - hop.min.x, hop.max.z - hop.min.z) / 2;
  const caoHop = hop.max.y - hop.min.y;
  const s = Math.min(KHUNG_CUM.ngang / Math.max(rong, 1e-3), KHUNG_CUM.cao / Math.max(caoHop, 1e-3), 1.6);
  for (const g of [tinhThe, daMe]) {
    g.translate(-tam.x, -tam.y, -tam.z);
    g.scale(s, s, s);
    g.computeBoundingBox();
  }
  for (const p of dinh) p.sub(tam).multiplyScalar(s);
  const tamMe = new THREE.Vector3(0, cy, 0).sub(tam).multiplyScalar(s);
  return { tinhThe, daMe, dinhTinhThe: dinh, khungDaMe: { tam: tamMe, r: new THREE.Vector3(rx * s, ry * s, rz * s) } };
}

/**
 * Cục đá mẹ bám mẫu thô trên bàn (ca có cờ đá mẹ). hop: hộp bao của khối thô. Cục nằm ở phía +x (đầu vỡ của khối dài
 * nằm ngang, hinh-tho.ts), đáy trùng đáy khối nên không cắm xuống khay, không đổi chỗ đặt hay số đo.
 */
export function khoiDaMeBam(hop: THREE.Box3, rand: R): THREE.BufferGeometry {
  const w = hop.getSize(new THREE.Vector3());
  const kep = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const rx = kep(0.3 * Math.max(w.x, w.z), 0.22, 0.42);
  const ry = kep(0.4 * w.y, 0.16, 0.32);
  const rz = kep(0.55 * w.z, 0.22, 0.48);
  const g = khoiDaMe(rand, rx, ry, rz);
  const b = g.boundingBox!;
  const tz = (hop.min.z + hop.max.z) / 2;
  g.translate(hop.max.x - rx * 0.45 - (b.min.x + b.max.x) / 2, hop.min.y - b.min.y, tz - (b.min.z + b.max.z) / 2);
  g.computeBoundingBox();
  return g;
}

// ---------- Vật liệu ----------
const GLSL_KHAI = /* glsl */ `
uniform float uDmBac;
varying vec3 vDmP;
varying vec3 vDmN;
float dmBam( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float dmNhieu( vec2 p ) {
  vec2 i = floor( p ), f = fract( p );
  vec2 u = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( dmBam( i ), dmBam( i + vec2( 1.0, 0.0 ) ), u.x ), mix( dmBam( i + vec2( 0.0, 1.0 ) ), dmBam( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}
float dmFbm( vec2 p ) {
  float s = 0.0, a = 0.5;
  for ( int i = 0; i < 4; i ++ ) { s += a * dmNhieu( p ); p = p * 2.03 + vec2( 1.7, 9.2 ); a *= 0.5; }
  return s / 0.9375;
}
`;

const GLSL_MAU = /* glsl */ `
#include <color_fragment>
if ( uDmBac > 0.5 ) {
  vec3 dmW = abs( vDmN );
  dmW *= dmW; dmW *= dmW; // |n|^4, không pow
  dmW /= max( dmW.x + dmW.y + dmW.z, 1e-4 );
  vec3 dmQ = vDmP * 6.0;
  float dmN = dmW.x * dmFbm( dmQ.yz ) + dmW.y * dmFbm( dmQ.zx ) + dmW.z * dmFbm( dmQ.xy );
  float dmK = 0.7 + 0.6 * dmN;
  // NaN/Inf (so bit số mũ, isnan có thể bị ANGLE bỏ): giữ màu đỉnh.
  if ( ( floatBitsToUint( dmK ) & 0x7f800000u ) == 0x7f800000u ) dmK = 1.0;
  diffuseColor.rgb *= clamp( dmK, 0.5, 1.4 );
}
`;

export type VatLieuDaMe = { vatLieu: THREE.MeshStandardMaterial; datBac(b: Bac): void; huy(): void };

/** Vật liệu đá mẹ: một chương trình cho mọi bậc (đổi bậc chỉ đổi uniform). */
export function taoVatLieuDaMe(bac: Bac): VatLieuDaMe {
  const u = { uDmBac: { value: bac === 'thap' ? 0 : 1 } };
  const vatLieu = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: true });
  vatLieu.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec3 vDmP;\nvarying vec3 vDmN;\n' + s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vDmP = transformed;\n  vDmN = objectNormal;',
    );
    s.fragmentShader = GLSL_KHAI + s.fragmentShader.replace('#include <color_fragment>', GLSL_MAU);
  };
  vatLieu.customProgramCacheKey = () => 'da-me1';
  return {
    vatLieu,
    datBac(b) { u.uDmBac.value = b === 'thap' ? 0 : 1; },
    huy() { vatLieu.dispose(); },
  };
}

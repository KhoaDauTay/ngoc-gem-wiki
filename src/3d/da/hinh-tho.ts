// Hình đá thô theo dạng tinh thể thường gặp (quy ước trình bày, decision.md 2026-12-06 "Mô hình đá thô"): mỗi loài
// một dạng quen thuộc của mẫu vật chưa chế tác (beryl lăng trụ sáu cạnh đầu bằng, thạch anh lăng trụ có mũi, corundum
// thùng hay tấm sáu cạnh, spinel và kim cương bát diện, garnet mười hai mặt thoi, tourmaline lăng trụ ba cạnh bo tròn,
// zircon lăng trụ vuông hai đầu chóp, topaz lăng trụ thoi đầu vát, đá khối và đá hữu cơ là cục gồ ghề hay cuội mòn).
// Hình là minh hoạ dạng quen gặp, không phải số đo; mẫu thật thường vỡ, mòn, dính đá mẹ.
//
// Cách dựng: đỉnh theo trục c (trục y), lệch ngẫu nhiên nhỏ theo hạt giống (cùng hạt giống thì cùng hình), rồi bao
// lồi (ConvexGeometry) nên mỗi mặt tinh thể vẫn phẳng. Khối dài nằm ngang trên bàn (trục c dọc trục x), như mẫu đặt
// trên khay. Cỡ: bán kính ngang lớn nhất ≈ 1, gần cỡ giác brilliant, để nhíp, lọ, khay dùng chung mốc.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

import { type DangTho, type VanMat, trucCCua } from './dang-tho.ts';
export {
  DANG_THO, TEN_DANG_THO, dangThoCua, type DangTho, VAN_MAT, vanMatCua, type VanMat, DANG_CO_DAU_VO, trucCCua,
} from './dang-tho.ts';

// ---------- Dựng hình ----------
type R = () => number;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Lệch đều trong [−a, a]. */
const lech = (r: R, a: number) => (r() * 2 - 1) * a;

/** Vòng n đỉnh quanh trục y; mỗi mặt lăng trụ rộng hẹp khác nhau một chút (tinh thể thật hiếm khi đều). */
function vongLech(n: number, rx: number, rz: number, y: number, r: R, goc0 = 0, doLech = 0.08) {
  return Array.from({ length: n }, (_, i) => {
    const g = goc0 + (i / n) * Math.PI * 2 + lech(r, 0.06);
    const k = 1 + lech(r, doLech);
    return V(Math.cos(g) * rx * k, y + lech(r, 0.02), Math.sin(g) * rz * k);
  });
}

/** Đầu vỡ (chỗ tinh thể bám đá mẹ): vòng thu nhỏ gồ ghề thay cho mặt đáy phẳng. */
function dauVo(n: number, rx: number, rz: number, y: number, huong: number, r: R) {
  const d: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const g = (i / n) * Math.PI * 2 + lech(r, 0.3);
    const k = 0.35 + r() * 0.5;
    d.push(V(Math.cos(g) * rx * k, y + huong * r() * 0.18, Math.sin(g) * rz * k));
  }
  return d;
}

const khoaDinh = (x: number, y: number, z: number) => `${Math.fround(x)},${Math.fround(y)},${Math.fround(z)}`;

/**
 * Bao lồi; vo = các đỉnh đầu vỡ (đã nằm trong d). Thuộc tính aVo (3D-Đ3): 1 cho tam giác có đỉnh thuộc đầu vỡ (mặt vỡ
 * và dải chuyển tiếp sang mặt tinh thể), 0 cho mặt tinh thể. ConvexGeometry không đánh chỉ số: 3 đỉnh một tam giác.
 */
function bao(d: THREE.Vector3[], vo: THREE.Vector3[] = []) {
  const h = new ConvexGeometry(d);
  const p = h.getAttribute('position');
  const a = new Float32Array(p.count);
  if (vo.length) {
    const tap = new Set(vo.map((v) => khoaDinh(v.x, v.y, v.z)));
    for (let t = 0; t + 2 < p.count; t += 3) {
      let laVo = false;
      for (let j = 0; j < 3 && !laVo; j++) laVo = tap.has(khoaDinh(p.getX(t + j), p.getY(t + j), p.getZ(t + j)));
      if (laVo) a[t] = a[t + 1] = a[t + 2] = 1;
    }
  }
  h.setAttribute('aVo', new THREE.BufferAttribute(a, 1));
  return h;
}

/** Đặt nằm: trục c (y) sang trục x. */
function nam(h: THREE.BufferGeometry) {
  h.rotateZ(Math.PI / 2);
  return h;
}

function lucGiac(r: R) {
  const R0 = 0.5, L = 1.7;
  const g0 = Math.PI / 6; // một mặt lăng trụ úp xuống bàn
  // Thứ tự gọi r() giữ như cũ: cùng hạt giống thì cùng hình với bản trước.
  const tren = vongLech(6, R0, R0, L / 2, r, g0), duoi = vongLech(6, R0, R0, -L / 2, r, g0);
  const vo = dauVo(7, R0, R0, -L / 2, -1, r);
  return nam(bao([...tren, ...duoi, ...vo], vo));
}

function thachAnh(r: R) {
  // Lăng trụ + mũi sáu mặt (hai hình thoi xen kẽ nhìn như chóp sáu mặt); đầu kia vỡ.
  const R0 = 0.46, L = 1.15, mui = 0.55;
  const g0 = Math.PI / 6;
  const tren = vongLech(6, R0, R0, L / 2, r, g0, 0.12);
  const dinh = V(lech(r, 0.05), L / 2 + mui, lech(r, 0.05));
  const duoi = vongLech(6, R0, R0, -L / 2, r, g0, 0.12);
  const vo = dauVo(8, R0, R0, -L / 2, -1, r);
  return nam(bao([...tren, dinh, ...duoi, ...vo], vo));
}

function thung(r: R) {
  // Thùng sáu cạnh: hai tháp sáu mặt dốc cụt đầu (corundum, kiểu sapphire Sri Lanka).
  const d = [
    ...vongLech(6, 0.62, 0.62, 0, r),
    ...vongLech(6, 0.36, 0.36, 0.72, r), ...vongLech(6, 0.36, 0.36, -0.72, r),
  ];
  return nam(bao(d));
}

function tamLucGiac(r: R) {
  // Tấm sáu cạnh dày, mặt đáy phẳng (ruby Myanmar, Lục Yên hay gặp dạng tấm).
  const R0 = 0.95, H = 0.42;
  return bao([...vongLech(6, R0, R0, H / 2, r, 0, 0.06), ...vongLech(6, R0 * 0.97, R0 * 0.97, -H / 2, r, 0, 0.06)]);
}

function batDien(r: R) {
  const a = 0.95;
  const d = [V(a, 0, 0), V(-a, 0, 0), V(0, a, 0), V(0, -a, 0), V(0, 0, a), V(0, 0, -a)].map((p) => p.multiplyScalar(1 + lech(r, 0.05)));
  // Cụt nhẹ các đỉnh (mẫu thật hiếm khi nhọn hoàn hảo).
  const cut: THREE.Vector3[] = [];
  for (const p of d) {
    for (const q of d) {
      if (p === q || Math.abs(p.dot(q)) > 1e-6) continue;
      cut.push(p.clone().lerp(q, 0.1));
    }
  }
  const h = bao(cut);
  h.rotateX(Math.atan(Math.SQRT1_2)); // đặt một mặt tam giác gần nằm trên bàn
  return h;
}

function muoiHaiMat(r: R) {
  // Mười hai mặt thoi: đỉnh (±1,±1,±1) và (±2,0,0) hoán vị, chia 2.
  const d: THREE.Vector3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) d.push(V(x, y, z));
  for (const s of [-2, 2]) d.push(V(s, 0, 0), V(0, s, 0), V(0, 0, s));
  const k = 0.5;
  return bao(d.map((p) => p.multiplyScalar(k * (1 + lech(r, 0.04)))));
}

function lapPhuong(r: R) {
  const a = 0.68;
  const d: THREE.Vector3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) d.push(V(x * a * (1 + lech(r, 0.05)), y * a, z * a * (1 + lech(r, 0.05))));
  const h = bao(d);
  h.rotateY(lech(r, 0.4));
  return h;
}

function tourmaline(r: R) {
  // Mặt cắt tam giác cầu (ba cạnh phình), lăng trụ dài có sọc dọc, đầu vát xiên.
  const L = 1.8, n = 18;
  const tren: THREE.Vector3[] = [], duoi: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const g = (i / n) * Math.PI * 2;
    const ban = 0.5 * (1 + 0.16 * Math.cos(3 * g)) * (1 + (i % 2 ? 0.03 : -0.03)); // sọc dọc
    const x = Math.cos(g) * ban, z = Math.sin(g) * ban;
    tren.push(V(x, L / 2 + x * 0.35, z)); // đầu vát
    duoi.push(V(x, -L / 2, z));
  }
  const vo = dauVo(8, 0.5, 0.5, -L / 2, -1, r);
  return nam(bao([...tren, ...duoi, ...vo], vo));
}

function bonPhuong(r: R) {
  const a = 0.42, L = 1.0, chop = 0.42;
  const vong = (y: number) => [V(a, y, a), V(-a, y, a), V(-a, y, -a), V(a, y, -a)].map((p) => V(p.x * (1 + lech(r, 0.05)), p.y, p.z * (1 + lech(r, 0.05))));
  return nam(bao([...vong(L / 2), ...vong(-L / 2), V(0, L / 2 + chop, 0), V(0, -L / 2 - chop, 0)]));
}

function trucThoi(r: R) {
  // Lăng trụ thoi tám mặt (mặt thoi + mặt bên vát), đầu vát hình nêm.
  const ax = 0.62, az = 0.42, L = 1.35;
  const vong = (y: number) => [
    V(ax, y, 0), V(ax * 0.7, y, az * 0.75), V(0, y, az), V(-ax * 0.7, y, az * 0.75),
    V(-ax, y, 0), V(-ax * 0.7, y, -az * 0.75), V(0, y, -az), V(ax * 0.7, y, -az * 0.75),
  ].map((p) => V(p.x * (1 + lech(r, 0.05)), p.y + lech(r, 0.02), p.z * (1 + lech(r, 0.05))));
  const nem = [V(ax * 0.45, L / 2 + 0.32, 0), V(-ax * 0.45, L / 2 + 0.32, 0)];
  const tren = vong(L / 2), duoi = vong(-L / 2);
  const vo = dauVo(8, ax, az, -L / 2, -1, r);
  return nam(bao([...tren, ...nem, ...duoi, ...vo], vo));
}

function tamSinhBa(r: R) {
  // Ba tinh thể dẹt xuyên nhau thành tấm giả sáu cạnh, mép có góc lõm nhỏ (bao lồi làm mất góc lõm: thêm khía).
  const R0 = 0.95, H = 0.34;
  const d = [...vongLech(6, R0, R0, H / 2, r, Math.PI / 6, 0.05), ...vongLech(6, R0, R0, -H / 2, r, Math.PI / 6, 0.05)];
  // Mặt trên hơi gồ ở tâm (chóp rất thấp) như mẫu chrysoberyl sinh ba.
  d.push(V(0, H / 2 + 0.07, 0), V(0, -H / 2 - 0.04, 0));
  return bao(d);
}

function luoi(r: R) {
  // Lưỡi dẹt dài (kyanite) hay lăng trụ dẹt có sọc (spodumene).
  const L = 1.9, w = 0.48, t = 0.2;
  const d: THREE.Vector3[] = [];
  for (const y of [L / 2, -L / 2]) {
    d.push(V(w, y, t * 0.6), V(w * 0.8, y, t), V(-w * 0.8, y, t), V(-w, y, t * 0.6));
    d.push(V(-w, y, -t * 0.6), V(-w * 0.8, y, -t), V(w * 0.8, y, -t), V(w, y, -t * 0.6));
  }
  d.push(V(lech(r, 0.2), L / 2 + 0.12, 0));
  const than = d.map((p) => V(p.x * (1 + lech(r, 0.04)), p.y, p.z));
  const vo = dauVo(7, w, t, -L / 2, -1, r);
  return nam(bao([...than, ...vo], vo));
}

function khoiNghieng(r: R) {
  // Khối hộp xiên (góc giữa hai cạnh khác 90°, như feldspar một nghiêng): hình hộp bị trượt theo x.
  const ax = 0.75, ay = 0.45, az = 0.55, truot = 0.28;
  const d: THREE.Vector3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    d.push(V(x * ax + y * truot + lech(r, 0.04), y * ay, z * az + lech(r, 0.04)));
  }
  return bao(d);
}

/** Cuội mòn nước: elipxoit mượt, gợn rất nhẹ (ngọc bích, peridot, hổ phách...). */
function cuoi(r: R) {
  const h = new THREE.IcosahedronGeometry(1, 4);
  const p = h.getAttribute('position');
  const a1 = r() * 6.28, a2 = r() * 6.28, a3 = r() * 6.28;
  const sx = 0.95, sy = 0.55 + r() * 0.12, sz = 0.68 + r() * 0.12;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.05 * Math.sin(2.1 * x + a1) * Math.sin(1.7 * y + a2) + 0.04 * Math.sin(2.6 * z + a3);
    p.setXYZ(i, x * sx * n, y * sy * n, z * sz * n);
  }
  h.computeVertexNormals();
  return h;
}

/** Cục vỡ: bao lồi của đám điểm gồ ghề, mặt vỡ phẳng to nhỏ không đều (vỏ sò, mặt tách). */
function khoi(r: R) {
  const d: THREE.Vector3[] = [];
  for (let i = 0; i < 22; i++) {
    const u = r() * 2 - 1, g = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const k = 0.7 + r() * 0.3;
    d.push(V(Math.cos(g) * s * 0.95 * k, u * 0.6 * k, Math.sin(g) * s * 0.8 * k));
  }
  return bao(d);
}

const DUNG: Record<DangTho, (r: R) => THREE.BufferGeometry> = {
  'luc-giac': lucGiac, 'thach-anh': thachAnh, thung, 'tam-luc-giac': tamLucGiac, 'bat-dien': batDien,
  'muoi-hai-mat': muoiHaiMat, 'lap-phuong': lapPhuong, tourmaline, 'bon-phuong': bonPhuong, 'truc-thoi': trucThoi,
  'tam-sinh-ba': tamSinhBa, luoi, 'khoi-nghieng': khoiNghieng, cuoi, khoi,
};

/** Khối đá thô theo dạng; đáy đặt chạm y = −day như các khối khác (khoiDa đọc hộp bao). Bán kính ngang ≤ ~1. */
export function khoiThoTheoDang(dang: DangTho, rand: R): THREE.BufferGeometry {
  const h = (DUNG[dang] ?? khoi)(rand);
  h.computeBoundingBox();
  const b = h.boundingBox!;
  // Thu về khung: bán kính ngang lớn nhất 0,9 (khối dài nằm ngang thì dài 1,8), cao không quá 1,1. Cỡ gần khối thô cũ.
  const rong = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
  const cao = b.max.y - b.min.y;
  const k = Math.min(0.9 / Math.max(rong, 1e-3), 1.1 / Math.max(cao, 1e-3), 1.1);
  const c = b.getCenter(new THREE.Vector3());
  h.translate(-c.x, -c.y, -c.z);
  h.scale(k, k, k);
  h.computeVertexNormals();
  h.computeBoundingBox();
  // Mọi hình có aVo (shader đọc); cuội và hình không qua bao() là 0 hết.
  if (!h.getAttribute('aVo')) h.setAttribute('aVo', new THREE.BufferAttribute(new Float32Array(h.getAttribute('position').count), 1));
  return h;
}

// ---------- Mặt đá thô trong shader (3D-Đ3) ----------
// Quy ước trình bày (decision.md cạnh "Mô hình 3D đá thô"), không phải số đo. ConvexGeometry không có uv nên normal map
// vô tác dụng; ở đây làm nghiêng pháp tuyến theo toạ độ cục bộ của khối (vThoP), mỗi dạng một vanMat (dang-tho.ts).
// Mọi uniform khai báo sẵn, đổi bậc chỉ đổi uThoBac: khoá chương trình chỉ thêm `tho:<vanMat>`.
// Chặn NaN/Inf như 3d.md: chuẩn hoá chỉ khi độ dài > 1e-6, không pow, không chia cho số có thể bằng 0, kẹp độ nghiêng,
// cuối cùng so bit số mũ (NaN, Inf) rồi bỏ phần vá pháp tuyến.

/** Phần khai báo của fragment shader (chèn sau normal_pars_fragment, tức sau common nên có saturate). */
export const GLSL_THO_KHAI = /* glsl */ `
uniform float uThoBac;
uniform vec3 uThoC;
uniform float uThoDay;
uniform vec3 uThoTam;
uniform vec3 uThoTam2;
varying float vVo;
varying vec3 vThoP;
varying vec3 vThoN;
varying mat3 vThoMa;
float thoBam( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float thoNhieu1( float x ) {
  float i = floor( x );
  float f = fract( x );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( thoBam( vec2( i, 0.0 ) ), thoBam( vec2( i + 1.0, 0.0 ) ), f );
}
vec3 thoChuan( vec3 v, vec3 du ) {
  float l = length( v );
  return l > 1e-6 ? v / l : du;
}
bool thoHong( vec3 v ) {
  uvec3 b = floatBitsToUint( v ) & uvec3( 0x7f800000u );
  return any( equal( b, uvec3( 0x7f800000u ) ) );
}
float thoTat( float w ) { return 1.0 - smoothstep( 0.6, 1.6, w ); }
// Hố tam giác (trigon): lưới tam giác đều, ô có xác suất 0,15; đáy phẳng, thành dốc. Trả độ sâu (≤ 0).
float thoTrigon( vec2 q ) {
  vec2 s = vec2( q.x - q.y * 0.57735, q.y * 1.1547 );
  vec2 o = floor( s );
  vec2 f = fract( s );
  float tren = step( 1.0, f.x + f.y );
  vec3 b = tren > 0.5 ? vec3( 1.0 - f.x, 1.0 - f.y, f.x + f.y - 1.0 ) : vec3( f.x, f.y, 1.0 - f.x - f.y );
  float m = min( b.x, min( b.y, b.z ) );
  float co = step( thoBam( o + vec2( 0.37, 0.71 ) * tren ), 0.15 );
  return - co * smoothstep( 0.1, 0.2, m );
}
// Vòng vỡ vỏ sò quanh một tâm: trả độ nghiêng (chưa chiếu lên mặt).
vec3 thoVoSo( vec3 p, vec3 tam, vec3 n, vec3 fw, float k, float bien ) {
  vec3 d = p - tam;
  float r = length( d );
  vec3 huong = r > 1e-4 ? d / r : n;
  float suy = exp( - min( r * 1.2, 20.0 ) );
  return huong * ( cos( k * r + 2.0 * thoNhieu1( r * 6.0 ) ) * bien * suy * thoTat( dot( fw, abs( huong ) ) * k ) );
}
`;

type VanMatTho = VanMat;

const THAN_RIENG: Record<VanMatTho, string> = {
  // Sọc vuông góc trục c trên mặt lăng trụ: nghiêng theo cos(k·s), biên độ đổi theo nhiễu 1D dọc trục.
  'soc-ngang': `
  float thoNc = abs( dot( thoN, uThoC ) );
  if ( thoNc < 0.2 ) {
    float thoS = dot( vThoP, uThoC );
    float thoW = dot( thoFw, abs( uThoC ) );
    float thoMep = 1.0 - smoothstep( 0.12, 0.2, thoNc );
    thoG += uThoC * ( ( 0.35 + 0.65 * thoNhieu1( thoS * 9.0 + 3.1 ) ) * cos( 70.0 * thoS ) * 0.24 * thoTat( thoW * 70.0 ) * thoMep );
    if ( uThoBac > 0.5 ) thoG += uThoC * ( thoNhieu1( thoS * 23.0 + 7.7 ) * cos( 190.0 * thoS + 1.3 ) * 0.09 * thoTat( thoW * 190.0 ) * thoMep );
  }`,
  // Sọc dọc trục c: nghiêng theo hướng vòng quanh trục (B = c × n) trên mặt lăng trụ.
  'soc-doc': `
  float thoNc = abs( dot( thoN, uThoC ) );
  if ( thoNc < 0.2 ) {
    vec3 thoB = thoChuan( cross( uThoC, thoN ), vec3( 0.0 ) );
    float thoT = dot( vThoP, thoB );
    float thoS = dot( vThoP, uThoC );
    float thoW = dot( thoFw, abs( thoB ) );
    float thoMep = 1.0 - smoothstep( 0.12, 0.2, thoNc );
    float thoPha = 0.8 * thoNhieu1( thoS * 2.5 + 0.4 );
    thoG += thoB * ( ( 0.4 + 0.6 * thoNhieu1( thoT * 7.0 + 1.7 ) ) * cos( 60.0 * thoT + thoPha ) * 0.24 * thoTat( thoW * 60.0 ) * thoMep );
    if ( uThoBac > 0.5 ) thoG += thoB * ( thoNhieu1( thoT * 19.0 + 5.3 ) * cos( 170.0 * thoT + 2.1 ) * 0.08 * thoTat( thoW * 170.0 ) * thoMep );
  }`,
  // Hố tam giác nông trên mặt (uThoDay = 1: chỉ mặt đáy, vuông góc trục c). Độ dốc bằng sai phân trên lưới.
  'tam-giac': `
  if ( uThoDay < 0.5 || abs( dot( thoN, uThoC ) ) > 0.7 ) {
    vec3 thoT1 = thoChuan( cross( thoN, abs( thoN.y ) < 0.9 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ) ), vec3( 1.0, 0.0, 0.0 ) );
    vec3 thoT2 = cross( thoN, thoT1 );
    vec2 thoQ = vec2( dot( vThoP, thoT1 ), dot( vThoP, thoT2 ) ) / 0.14;
    float thoH0 = thoTrigon( thoQ );
    float thoHx = thoTrigon( thoQ + vec2( 0.025, 0.0 ) );
    float thoHy = thoTrigon( thoQ + vec2( 0.0, 0.025 ) );
    float thoTt = 1.0 - smoothstep( 0.08, 0.3, dot( thoFw, abs( thoT1 ) ) / 0.14 );
    thoG += ( thoT1 * ( thoHx - thoH0 ) + thoT2 * ( thoHy - thoH0 ) ) * ( 2.0 * thoTt );
  }`,
  // Mặt cuội mòn: gợn rất nhẹ (tổng sin ba tầng, đạo hàm giải tích), nhám 0,45 → 0,55. Bậc Thấp: mặt trơn.
  'mo-cat': `
  if ( uThoBac > 0.5 ) {
    vec3 thoD1 = vec3( 7.1, 3.3, -5.2 );
    vec3 thoD2 = vec3( -4.4, 9.7, 6.1 );
    vec3 thoD3 = vec3( 13.9, -11.2, 8.3 );
    float thoA1 = dot( vThoP, thoD1 ) + 1.3;
    float thoA2 = dot( vThoP, thoD2 ) + 4.1;
    float thoA3 = dot( vThoP, thoD3 ) + 0.7;
    float thoTt = thoTat( dot( thoFw, abs( thoD3 ) ) );
    thoG += thoD1 * ( cos( thoA1 ) * 0.012 ) + thoD2 * ( cos( thoA2 ) * 0.008 ) + thoD3 * ( cos( thoA3 ) * 0.004 * thoTt );
    thoNham += 0.05 + 0.05 * ( sin( thoA1 ) * 0.5 + sin( thoA2 ) * 0.3 + sin( thoA3 ) * 0.2 );
  }`,
  // Cục vỡ: vòng vỡ vỏ sò quanh hai tâm lấy từ hình (cùng hạt giống thì cùng chỗ). Bậc Thấp: mặt trơn.
  'vo-sot': `
  if ( uThoBac > 0.5 ) {
    thoG += thoVoSo( vThoP, uThoTam, thoN, thoFw, 38.0, 0.3 );
    thoG += thoVoSo( vThoP, uThoTam2, thoN, thoFw, 55.0, 0.15 );
  }`,
};

/** Phần thân theo vanMat (chèn sau normal_fragment_maps; `normal`, `roughnessFactor` đã có). */
export function glslThoThan(van: VanMatTho): string {
  return /* glsl */ `
{
  vec3 thoN = thoChuan( vThoN, vec3( 0.0, 1.0, 0.0 ) );
  // Đạo hàm màn hình lấy ngoài mọi nhánh (nhánh theo mặt không đồng nhất trong khối 2×2 ở mép mặt).
  vec3 thoFw = fwidth( vThoP );
  vec3 thoG = vec3( 0.0 );
  float thoNham = 0.0;
${THAN_RIENG[van] ?? THAN_RIENG['vo-sot']}
  // Đầu vỡ (aVo): vỡ vỏ sò nhẹ (Cao, Vừa), nhám ít nhất 0,6.
  if ( vVo > 0.0 && uThoBac > 0.5 ) thoG += vVo * thoVoSo( vThoP, uThoTam, thoN, thoFw, 42.0, 0.25 );
  thoG -= dot( thoG, thoN ) * thoN;
  float thoL = length( thoG );
  if ( thoL > 0.5 ) thoG *= 0.5 / thoL;
  vec3 thoD = vThoMa * ( - thoG );
  float thoLd = length( thoD );
  thoD = thoLd > 1e-6 ? thoD * ( min( thoL, 0.5 ) / thoLd ) : vec3( 0.0 );
  if ( ! thoHong( thoD ) && ! thoHong( vec3( thoNham ) ) ) {
    normal = thoChuan( normal + thoD, normal );
    roughnessFactor = clamp( roughnessFactor + thoNham, 0.0, 1.0 );
  }
  roughnessFactor = mix( roughnessFactor, max( roughnessFactor, 0.6 ), saturate( vVo ) );
}
`;
}

type ShaderVa = { vertexShader: string; fragmentShader: string };

const NEO = {
  dinh: '#include <begin_vertex>',
  khai: '#include <normal_pars_fragment>',
  phap: '#include <normal_fragment_maps>',
  khuech: 'vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;',
  ra: 'vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',
} as const;

/**
 * Vá shader MeshPhysical cho đá thô (gọi cuối onBeforeCompile, sau các vá khác). Thiếu chỗ neo (three đổi chunk) thì
 * không vá gì, trả false. Đầu vỡ: kéo phần khuếch tán về trước lúc cộng ánh sáng xuyên đá (cả transmission lẫn khúc
 * xạ giả) 60%, tối hơn 20%.
 */
export function vaShaderTho(s: ShaderVa, van: VanMatTho): boolean {
  const { vertexShader: vs, fragmentShader: fs } = s;
  if (![NEO.khai, NEO.phap, NEO.khuech, NEO.ra].every((n) => fs.includes(n)) || !vs.includes(NEO.dinh)) return false;
  s.vertexShader = 'attribute float aVo;\nvarying float vVo;\nvarying vec3 vThoP;\nvarying vec3 vThoN;\nvarying mat3 vThoMa;\n'
    + vs.replace(NEO.dinh, `${NEO.dinh}\n  vVo = aVo;\n  vThoP = position;\n  vThoN = objectNormal;\n  vThoMa = normalMatrix;`);
  s.fragmentShader = fs
    .replace(NEO.khai, `${NEO.khai}\n${GLSL_THO_KHAI}`)
    .replace(NEO.phap, `${NEO.phap}\n${glslThoThan(van)}`)
    .replace(NEO.khuech, `${NEO.khuech}\n  vec3 thoDiffTruoc = totalDiffuse;`)
    .replace(NEO.ra, `totalDiffuse = mix( totalDiffuse, thoDiffTruoc * 0.8, 0.6 * saturate( vVo ) );\n  ${NEO.ra}`);
  return true;
}

/**
 * Uniform của vá đá thô theo hình: trục c cục bộ, chỉ mặt đáy (hố tam giác của tấm ruby), hai tâm vỡ vỏ sò (trọng
 * tâm đầu vỡ nếu có, không thì hai đỉnh của hình; đẩy ra ngoài một chút). Không có aVo thì thêm aVo = 0.
 */
export function uniformTho(dang: string | null | undefined, hinh: THREE.BufferGeometry, thap: boolean) {
  const p = hinh.getAttribute('position');
  if (!hinh.getAttribute('aVo')) hinh.setAttribute('aVo', new THREE.BufferAttribute(new Float32Array(p.count), 1));
  const a = hinh.getAttribute('aVo');
  const tam = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < p.count; i++) {
    if (a.getX(i) > 0.5) { tam.x += p.getX(i); tam.y += p.getY(i); tam.z += p.getZ(i); n++; }
  }
  if (n) tam.multiplyScalar(1.15 / n);
  else if (p.count) tam.set(p.getX(0), p.getY(0), p.getZ(0)).multiplyScalar(1.1);
  const j = Math.floor(p.count / 2);
  const tam2 = p.count ? new THREE.Vector3(p.getX(j), p.getY(j), p.getZ(j)).multiplyScalar(1.1) : new THREE.Vector3(0, 1, 0);
  if (![tam.x, tam.y, tam.z, tam2.x, tam2.y, tam2.z].every(Number.isFinite)) { tam.set(1, 0, 0); tam2.set(0, 1, 0); }
  return {
    uThoBac: { value: thap ? 0 : 1 },
    uThoC: { value: trucCCua(dang) === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0) },
    uThoDay: { value: dang === 'tam-luc-giac' ? 1 : 0 },
    uThoTam: { value: tam },
    uThoTam2: { value: tam2 },
  };
}

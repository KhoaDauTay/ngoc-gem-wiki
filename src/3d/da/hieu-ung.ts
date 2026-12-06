// Hiệu ứng quang học của cabochon: mắt mèo (một dải sáng) và sao (ba dải lệch 0°/60°/120°, thành sao 6 cánh).
// Dải sáng kiểu Kajiya–Kay: exp(−k·(H·T)²), T là hướng sợi bao thể (cố định theo viên đá), H nửa đường giữa
// hướng đèn và hướng nhìn. Vì T gắn với đá, dải chạy theo góc người chơi xoay; không có gì tự trôi theo thời gian,
// nên giảm chuyển động thì đứng yên. Không thêm draw call: chỉ vá shader của chính vật liệu đá (onBeforeCompile).
// Sao 6 cánh: Yokoi et al. 1986 (ba hệ kim rutile lệch 60°); bài đá chưa ghi số cánh nên dùng 6 cho kiểu 'sao'.
//
// v5 3D-Đ12, hiện tượng bề mặt (thay iridescence/sheen đều của MeshPhysical; mọi hằng số là quy ước trình bày):
//   - opal: Voronoi 3D trong hệ của đá, mỗi ô một hướng lưới cầu silica g và một khoảng cách lưới (bước sóng gốc).
//     Bước sóng phản xạ λ = λ_ô·|g·H| (Bragg, H nửa đường đèn–mắt trong hệ đá), đổi ra màu bằng hàm CIE (phoMau,
//     khuc-xa-gia.ts). Ô chỉ loé khi |g·H| vượt ngưỡng riêng của ô; viền ô và ô không có lưới giữ màu nền sữa.
//   - ánh trăng: thuỳ rộng dưới bề mặt quanh pháp tuyến lớp albite (hướng cố định theo đá), tính theo tia đèn và tia
//     mắt đã khúc xạ vào đá nên thuỳ nằm ở một vùng của vòm và trôi khi xoay; độ sáng lốm đốm đọc ở điểm lùi vào
//     trong đá theo hướng nhìn (thị sai, như lớp sáng nằm sâu dưới mặt).
//   - ánh labrador (chỉ khi bài ghi "ánh labrador"): ô Voronoi lớn, lưới gần cùng hướng, thuỳ hẹp, mỗi mảng một màu.
// Mọi thứ chỉ phụ thuộc góc giữa đá, đèn và mắt: chỉ đổi khi người chơi xoay (hoặc Kho tự xoay khi không giảm
// chuyển động), không có gì tự trôi theo thời gian.
// Bậc Thấp (uHuBac 0): một lần băm theo ô thay cho Voronoi 2×2×2, không viền ô. Chỉ đổi uniform, không biên dịch lại.
import * as THREE from 'three';
import type { NguCanh, PhanCanh } from '../hop-dong';
import { GLSL_PHO } from './khuc-xa-gia';

/** Hướng softbox chính của môi trường studio (nen/moi-truong.ts: trên-trái, hơi phía trước). */
const HUONG_DEN = new THREE.Vector3(-0.5, 0.79, 0.35).normalize();

export interface HieuUngVatLieu {
  /** Khoá bộ nhớ đệm chương trình shader. */
  khoa: string;
  /** Vá shader (gọi trong onBeforeCompile của vật liệu). */
  va(s: THREE.WebGLProgramParametersWithUniforms): void;
  /** 0–1: tắt dải khi đá nằm giữa hai kính phân cực hay dưới UV. */
  datCuongDo(k: number): void;
  /** Bậc Thấp: hiện tượng bề mặt rút về một lần băm (chỉ đổi uniform). Kiểu dải sáng bỏ qua. */
  datBac?(thap: boolean): void;
  huy(): void;
}

export type TuyChonHieuUng = {
  /** Chiết suất để khúc xạ tia đèn, tia mắt vào đá (ánh trăng); thiếu = 1,53. */
  ior?: number | null;
  /** Bài ghi ánh labrador (bang-kiem-dinh.ts anhLabradorTuBai): kiểu 'anh-trang' vẽ mảng loé thay ánh trăng. */
  anhLabrador?: boolean;
  /** Bậc Thấp lúc dựng. */
  thap?: boolean;
};

/** Mã hiện tượng bề mặt trong shader. */
const HT = { opal: 1, anhTrang: 2, labrador: 3 } as const;

/**
 * Thông số trình bày của từng hiện tượng (quy ước, không phải số đo):
 * tan = số ô trên một đơn vị cục bộ (đá rộng ≈ 2), manh = độ hẹp thuỳ, sang = độ sáng cộng thêm,
 * lam = khoảng bước sóng gốc của ô (nm), tyLe = phần ô có lưới, nguong = ngưỡng |g·H| thấp nhất để ô loé,
 * sau = độ lùi vào trong đá của lớp ánh trăng (thị sai).
 */
export const THONG_SO_HT = {
  opal: { tan: 3.2, manh: 6, sang: 1.4, lam: [560, 760] as const, tyLe: 0.75, nguong: 0.55 },
  anhTrang: { tan: 2.2, manh: 4.5, sang: 0.55, sau: 0.35, mau: '#a9c8ff' },
  labrador: { tan: 1.25, manh: 55, sang: 1.25, lam: [455, 615] as const, tyLe: 0.85, nguong: 0.0 },
} as const;

const GLSL_HT_PARS = /* glsl */ `
uniform float uHuTan;
uniform float uHuManh;
uniform float uHuSang;
uniform vec2 uHuLam;
uniform float uHuTyLe;
uniform float uHuNguong;
uniform float uHuBac;
uniform float uHuEta;
uniform float uHuSau;
uniform vec3 uHuMau;
uniform vec3 uHuDen;
varying vec3 vHuP;
varying vec3 vHuL;
varying vec3 vHuE;
varying vec3 vHuT;
${GLSL_PHO}
uvec3 huPcg( uvec3 v ) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec3 huBam( vec3 c ) {
  uvec3 u = uvec3( ivec3( floor( c ) ) + ivec3( 32768 ) );
  return vec3( huPcg( u ) ) * ( 1.0 / 4294967295.0 );
}
// Ô Voronoi gần nhất (toạ độ nguyên của ô) và khoảng cách tới điểm gần nhất, gần nhì. Bậc Thấp: ô chứa p, không viền.
void huVoronoi( vec3 p, out vec3 id, out float d1, out float d2 ) {
  id = floor( p );
  d1 = 0.0;
  d2 = 1.0;
  if ( uHuBac < 0.5 ) return;
  vec3 goc = floor( p - 0.5 );
  float a = 1e4, b = 1e4;
  for ( int k = 0; k < 8; k ++ ) {
    vec3 c = goc + vec3( float( k & 1 ), float( ( k >> 1 ) & 1 ), float( ( k >> 2 ) & 1 ) );
    vec3 dd = c + 0.15 + 0.7 * huBam( c ) - p;
    float d = dot( dd, dd );
    if ( d < a ) { b = a; a = d; id = c; } else if ( d < b ) { b = d; }
  }
  d1 = sqrt( a );
  d2 = sqrt( b );
}
vec3 huChuan( vec3 v ) { return v * inversesqrt( max( dot( v, v ), 1e-12 ) ); }
`;

const GLSL_HT_DINH = /* glsl */ `#include <project_vertex>
  vHuP = transformed;
  mat3 huM = mat3( modelMatrix );
  vHuL = transpose( huM ) * uHuDen;
  vHuE = transpose( huM ) * ( cameraPosition - ( modelMatrix * vec4( transformed, 1.0 ) ).xyz );
  vHuT = mat3( modelViewMatrix ) * uHuT;`;

const GLSL_HT_MANH = /* glsl */ `{
    vec3 huC = vec3( 0.0 );
    vec3 huId; float huD1, huD2;
    #if DA_HT == 2
    // Ánh trăng: tia đèn, tia mắt khúc xạ vào đá (hệ nhìn); thuỳ rộng quanh pháp tuyến lớp vHuT.
    vec3 Ld = huChuan( ( viewMatrix * vec4( uHuDen, 0.0 ) ).xyz );
    vec3 Ev = huChuan( vViewPosition );
    vec3 Ei = - refract( - Ev, normal, uHuEta );
    vec3 Li = - refract( - Ld, normal, uHuEta );
    float dH = dot( huChuan( Ei + Li ), huChuan( vHuT ) );
    float thuy = exp( - uHuManh * ( 1.0 - dH * dH ) );
    // Thị sai: độ lốm đốm đọc ở điểm lùi vào trong đá theo hướng nhìn.
    huVoronoi( ( vHuP - huChuan( vHuE ) * uHuSau ) * uHuTan, huId, huD1, huD2 );
    float may = uHuBac < 0.5 ? 0.8 : mix( 0.55, 1.0, smoothstep( 0.1, 0.75, huD1 ) );
    huC = uHuMau * ( uHuSang * thuy * may * saturate( dot( normal, Ev ) + 0.25 ) );
    #else
    // Opal, labradorite: ô có hướng lưới g; bước sóng Bragg λ = λ_ô·|g·H| (hệ đá).
    vec3 Ho = huChuan( huChuan( vHuL ) + huChuan( vHuE ) );
    huVoronoi( vHuP * uHuTan, huId, huD1, huD2 );
    vec3 h1 = huBam( huId + vec3( 71.0, 3.0, 19.0 ) );
    vec3 h2 = huBam( huId + vec3( 13.0, 101.0, 7.0 ) );
    #if DA_HT == 3
    vec3 g = huChuan( vec3( 0.15, 1.0, 0.2 ) + 0.45 * ( h1 * 2.0 - 1.0 ) );
    float lamO = mix( uHuLam.x, uHuLam.y, h2.x * h2.x );
    #else
    vec3 g = huChuan( h1 * 2.0 - 1.0 );
    float lamO = mix( uHuLam.x, uHuLam.y, h2.x );
    #endif
    float x = abs( dot( g, Ho ) );
    float nguong = uHuNguong + ( 1.0 - uHuNguong ) * 0.35 * h2.z;
    float bat = step( h2.y, uHuTyLe ) * smoothstep( nguong, nguong + 0.06, x );
    float bien = uHuBac < 0.5 ? 1.0 : smoothstep( 0.02, 0.12, huD2 - huD1 );
    huC = phoMau( lamO * x ) * ( uHuSang * exp( - uHuManh * ( 1.0 - x ) ) * bat * bien );
    #endif
    // Chặn NaN/Inf (so bit mũ như khúc xạ giả; isnan có thể bị ANGLE bỏ).
    if ( any( equal( floatBitsToUint( huC ) & uvec3( 0x7f800000u ), uvec3( 0x7f800000u ) ) ) ) huC = vec3( 0.0 );
    outgoingLight += huC;
  }
  #include <opaque_fragment>`;

/** Hiện tượng bề mặt của opal, đá mặt trăng, labradorite (v5 3D-Đ12); kiểu khác trả null. */
function ganHienTuong(kieu: string, o: TuyChonHieuUng): HieuUngVatLieu | null {
  const ma = kieu === 'opal' ? HT.opal : kieu === 'anh-trang' ? (o.anhLabrador ? HT.labrador : HT.anhTrang) : 0;
  if (!ma) return null;
  const at = THONG_SO_HT.anhTrang;
  const ts = ma === HT.opal ? THONG_SO_HT.opal : ma === HT.labrador ? THONG_SO_HT.labrador : null;
  const sangGoc = ts ? ts.sang : at.sang;
  const ior = o.ior != null && Number.isFinite(o.ior) && o.ior > 1 ? o.ior : 1.53;
  const u = {
    uHuDen: { value: HUONG_DEN.clone() },
    // Pháp tuyến lớp albite của đá mặt trăng: hơi nghiêng khỏi trục đứng để thuỳ nằm lệch tâm vòm.
    uHuT: { value: new THREE.Vector3(0.25, 1, 0.15).normalize() },
    uHuTan: { value: ts ? ts.tan : at.tan },
    uHuManh: { value: ts ? ts.manh : at.manh },
    uHuSang: { value: sangGoc },
    uHuLam: { value: ts ? new THREE.Vector2(ts.lam[0], ts.lam[1]) : new THREE.Vector2(500, 500) },
    uHuTyLe: { value: ts ? ts.tyLe : 1 },
    uHuNguong: { value: ts ? ts.nguong : 0 },
    uHuBac: { value: o.thap ? 0 : 1 },
    uHuEta: { value: 1 / ior },
    uHuSau: { value: at.sau },
    uHuMau: { value: new THREE.Color(at.mau) },
  };
  return {
    khoa: `ht${ma}`,
    va(s) {
      Object.assign(s.uniforms, u);
      s.vertexShader = 'uniform vec3 uHuDen;\nuniform vec3 uHuT;\nvarying vec3 vHuP;\nvarying vec3 vHuL;\nvarying vec3 vHuE;\nvarying vec3 vHuT;\n'
        + s.vertexShader.replace('#include <project_vertex>', GLSL_HT_DINH);
      s.fragmentShader = `#define DA_HT ${ma}\n${GLSL_HT_PARS}\n` + s.fragmentShader.replace('#include <opaque_fragment>', GLSL_HT_MANH);
    },
    datCuongDo(k) { u.uHuSang.value = sangGoc * (Number.isFinite(k) ? Math.max(0, Math.min(1, k)) : 0); },
    datBac(thap) { u.uHuBac.value = thap ? 0 : 1; },
    huy() { /* uniform thuần */ },
  };
}

/**
 * Bản vá hiệu ứng theo kiểu cắt: dải sáng (mắt mèo, sao) hay hiện tượng bề mặt (opal, ánh trăng, ánh labrador).
 * Kiểu khác trả null.
 */
export function ganHieuUng(kieu: string, o: TuyChonHieuUng = {}): HieuUngVatLieu | null {
  const ht = ganHienTuong(kieu, o);
  if (ht) return ht;
  const soDai = kieu === 'mat-meo' ? 1 : kieu === 'sao' ? 3 : 0;
  if (!soDai) return null;
  const sangGoc = soDai === 1 ? 0.6 : 0.42;
  const T = [0, 60, 120].slice(0, soDai).map((d) => {
    const g = (d * Math.PI) / 180;
    return new THREE.Vector3(Math.cos(g), 0, Math.sin(g));
  });
  const u = {
    uDaDen: { value: HUONG_DEN.clone() },
    uDaManh: { value: soDai === 1 ? 70 : 110 },
    uDaSang: { value: sangGoc },
    uDaMau: { value: new THREE.Color('#fff4e0') },
    uDaT0: { value: T[0] },
    uDaT1: { value: T[1] ?? T[0] },
    uDaT2: { value: T[2] ?? T[0] },
  };
  return {
    khoa: `dai${soDai}`,
    va(s) {
      Object.assign(s.uniforms, u);
      s.vertexShader =
        'uniform vec3 uDaT0;\nuniform vec3 uDaT1;\nuniform vec3 uDaT2;\nvarying vec3 vDaT0;\nvarying vec3 vDaT1;\nvarying vec3 vDaT2;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
  vDaT0 = normalize( mat3( modelViewMatrix ) * uDaT0 );
  vDaT1 = normalize( mat3( modelViewMatrix ) * uDaT1 );
  vDaT2 = normalize( mat3( modelViewMatrix ) * uDaT2 );`,
        );
      s.fragmentShader =
        `#define DA_DAI ${soDai}\nuniform vec3 uDaDen;\nuniform float uDaManh;\nuniform float uDaSang;\nuniform vec3 uDaMau;\nvarying vec3 vDaT0;\nvarying vec3 vDaT1;\nvarying vec3 vDaT2;\n` +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `{
    vec3 Ld = normalize( ( viewMatrix * vec4( uDaDen, 0.0 ) ).xyz );
    vec3 Hd = normalize( Ld + normalize( vViewPosition ) );
    float tHd = dot( Hd, normalize( vDaT0 ) );
    float bd = exp( - uDaManh * tHd * tHd );
    #if DA_DAI > 1
    tHd = dot( Hd, normalize( vDaT1 ) ); bd += exp( - uDaManh * tHd * tHd );
    tHd = dot( Hd, normalize( vDaT2 ) ); bd += exp( - uDaManh * tHd * tHd );
    #endif
    outgoingLight += uDaMau * ( uDaSang * bd * saturate( dot( normal, Ld ) * 0.5 + 0.5 ) );
  }
  #include <opaque_fragment>`,
        );
    },
    datCuongDo(k) { u.uDaSang.value = sangGoc * k; },
    huy() { /* uniform thuần, không có tài nguyên GPU riêng */ },
  };
}

/**
 * API cũ của khung (giữ cho tương thích): gắn dải sáng vào một MeshPhysicalMaterial có sẵn.
 * vat-lieu-da.ts đã tự gắn theo kiểu cắt, nên lớp ghép không cần gọi hàm này.
 */
export function taoHieuUng(nc: NguCanh, vatLieu: THREE.Material, kieu: string): (PhanCanh & { datGoc(yaw: number): void }) | null {
  const hu = ganHieuUng(kieu);
  if (!hu || !(vatLieu instanceof THREE.MeshPhysicalMaterial)) return null;
  const cu = vatLieu.onBeforeCompile;
  vatLieu.onBeforeCompile = (s, r) => { cu.call(vatLieu, s, r); hu.va(s); };
  vatLieu.customProgramCacheKey = () => `da-hu:${hu.khoa}`;
  vatLieu.needsUpdate = true;
  nc.yeuCauVe();
  return {
    datGoc() { /* dải gắn với hình học của đá: tự chạy theo góc xoay */ },
    huy() { hu.huy(); },
  };
}

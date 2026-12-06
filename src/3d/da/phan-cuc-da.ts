// Viên đá giữa hai kính phân cực (đợt hiệu ứng 3D, mục 3.5): lượt vẽ thứ hai cộng sáng trên chính khối đá.
// Thay emissive phẳng cũ (mauPC × sáng: ra một mảng hồng đều, không thấy hình viên đá).
//
// Mỗi điểm ảnh: I = doSangPhanCucDu(θ + φ, β, δ) (cùng công thức với cong-thuc.ts, 2D và 3D khớp), nhân
//   - (1 − Fresnel) của giác trước (giác nghiêng sáng tối khác nhau),
//   - đường sáng trong đá: tia nhìn khúc xạ vào, nảy trên mặt giác thật (cùng mặt phẳng với khúc xạ giả), ló ra hướng
//     xuống phía tấm dưới đang sáng thì sáng, ló ngang/lên thì tối dần; hết lượt nảy vẫn phản xạ toàn phần thì tối,
//   - màu thân đá (cùng màu hấp thụ với khúc xạ giả/BVH, có đa sắc nếu bài ghi).
// Không màu giao thoa Michel-Lévy. θ = góc đá quanh trục đứng, đọc thẳng từ ma trận (người chơi xoay đá thì tự đổi).
// β = góc tấm trên (datGocTren; 90° bắt chéo). Đá đẳng hướng: cos²β. Phân cực dị thường (ADR, chỉ khi bài ghi):
// φ và δ đổi theo điểm (Cao: nhiễu 3D; Vừa: theo giác), δ nhỏ nên bắt chéo chỉ loang mờ, song song sáng hẳn.
// δ lấy từ phanCuc.delta của mẫu (giao diện đặt, cùng số với thị kính 2D: dị hướng π/2, ADR 0,64, yếu 0,4); ADR: δ
// mỗi điểm = δ × (0,5–1,5) nên trung bình đúng bằng δ của 2D. Thiếu thì DELTA_MAC_DINH / DELTA_ADR.
// Thấp: không có lượt này (emissive qua hieu-ung/index.ts, quyết định 6).
// Đợt "hình trong dụng cụ" (docs/3d/hinh-trong-dung-cu/ke-hoach.md):
//   #4  viền 0,04·(1 − N·V)³ không phụ thuộc θ: ở góc tắt vẫn thấy mép giác ("đá giữ tối" khác "không có đá");
//   #17 ADR thành vệt căng dài (nhiễu kéo dãn theo trục lấy từ hạt giống ca), HE_SANG_ADR; sàn pcNguon 0,1 (giác ló
//       ngang tối hẳn); θ hiển thị làm mượt τ 60 ms khi đá quay > 90°/s (chỉ hình, không đổi số đo);
//   #21 thể tập hợp vi tinh (tapHop, chế độ 4): hạt Voronoi, mỗi hạt một hướng, trung bình gần như không đổi khi xoay.
// Mọi giá trị chặn NaN (NaN + bloom từng làm màn đen).
// Mọi uniform khai báo sẵn: xoay đá, đổi góc tấm trên, bật/tắt không biên dịch lại. Một draw call, chỉ khi ở chế độ.
import * as THREE from 'three';
import { LOP, hatGiong, type Bac, type ThongSoQuang } from '../hop-dong.ts';
import { DELTA_MAC_DINH, doSangPhanCucDu } from '../hieu-ung/cong-thuc.ts';
import { GLSL_DA_SAC, taoUniformDaSac, type KhucXaGia } from './khuc-xa-gia.ts';

/**
 * δ của phân cực dị thường khi mẫu thiếu δ (rad): quy ước trình bày (quyết định 8), không phải số đo; bằng số ADR của
 * giao diện (0,64; trước 0,9). Nhỏ để bắt chéo chỉ loang mờ, song song sáng lên rõ (phép thử ADR của bài kiem-dinh-3);
 * với HE_SANG_ADR, 0,9 cho tỉ số song song / bắt chéo dưới 3 nên hạ về 0,64.
 */
export const DELTA_ADR = 0.64;
/** Hệ số sáng của lượt cộng (quy ước trình bày): đá dị hướng ở 45° sáng rõ trên trường tối. */
export const HE_SANG_PC = 1.7;
/**
 * Hệ số sáng riêng của vệt căng ADR (chế độ 3; quy ước trình bày, decision.md 2026-12-06): I_adr = min(1, HE_SANG_ADR·I).
 * δ nhỏ nên chỗ sáng nhất khi bắt chéo chỉ ≈ 0,1; nhân 3,5 ra ≈ 0,35 (thấy được, vẫn mờ hơn đá dị hướng); song song
 * thì kẹp ở 1 nên phép thử xoay tấm trên vẫn cho tỉ số ≥ 3.
 */
export const HE_SANG_ADR = 3.5;
export const doSangAdr = (i: number) => Math.min(1, HE_SANG_ADR * Math.max(0, i));
/** Viền mép giác không phụ thuộc θ (#4): VIEN_PC·(1 − |N·V|)³, cộng cả ở góc tắt. Quy ước trình bày. */
export const VIEN_PC = 0.04;
/** Sàn ánh sáng tấm dưới cho tia ló ngang/lên (#17; trước 0,22): giác ló ngang tối hẳn, ở 45° giác sáng tối xen kẽ. */
export const SAN_NGUON_PC = 0.1;
/** Thể tập hợp (#21): δ mỗi hạt (π/2, sáng nhất của một hạt = 0,5) và số hạt trên một đơn vị cục bộ (≈ 0,04/hạt). */
export const DELTA_TAP_HOP = Math.PI / 2;
export const HAT_TAP_HOP = 25;
/** Làm mượt θ hiển thị (#17): τ (giây) và tốc độ quay tối thiểu (rad/s) để bật. Quy ước trình bày. */
export const TAU_THETA = 0.06;
export const NGUONG_QUAY = Math.PI / 2;
/** Bù phơi sáng cho đá dị hướng khi δ < π (sáng nhất lúc bắt chéo chỉ còn sin²(δ/2)): quy ước trình bày, trần 2. */
export const BU_PHOI_MAX = 2;
export const buPhoi = (cd: CheDoPC, delta: number) => {
  if (cd !== 1) return 1;
  const s = Math.sin(delta / 2);
  return Math.min(BU_PHOI_MAX, 1 / Math.max(1e-3, s * s));
};
/** δ của một điểm ở chế độ ADR (b = nhiễu 0–1 của điểm): trung bình bằng δ của mẫu. Shader tính đúng như vậy. */
export const deltaAdrDiem = (delta: number, b: number) => delta * (0.5 + b);

/**
 * Chế độ của lượt vẽ: -1 = bài không ghi (không vẽ sáng/tối, không cho đo); 0 = chưa có trường quang học (dùng độ
 * sáng giao diện gửi xuống qua datSangNgoai, như V15); 1 = dị hướng; 2 = đẳng hướng; 3 = đẳng hướng có ADR;
 * 4 = thể tập hợp vi tinh (luôn sáng, hạt Voronoi; decision.md #21).
 */
export type CheDoPC = -1 | 0 | 1 | 2 | 3 | 4;

/** Chọn chế độ từ trường quang học (tapHop trước; phanCuc của bài; thiếu thì suy từ quangTinh, quyết định 5). */
export function cheDoPhanCuc(q: ThongSoQuang): CheDoPC {
  if (q.tapHop) return 4;
  const pc = q.phanCuc;
  if (pc) {
    if (pc.diHuong == null) return -1;
    if (pc.diHuong) return 1;
    return pc.diThuong ? 3 : 2;
  }
  if (q.quangTinh) return q.quangTinh.loai === 'dang-huong' ? 2 : 1;
  return 0;
}

/** θ (rad) của đá quanh trục đứng, từ ma trận thế giới (cột 0 = trục X cục bộ). Cùng chiều với yaw của giao diện. */
export const thetaTuMaTran = (e: ArrayLike<number>) => Math.atan2(-e[2]!, e[0]!);

/**
 * Bản JS của độ sáng tại một điểm (shader tính đúng như vậy; test so với doSangPhanCucDu). phi, deltaDiem: chỉ dùng
 * ở chế độ 3 (ADR; đã nhân HE_SANG_ADR, kẹp 1) và 4 (phi = hướng của hạt), là giá trị nhiễu của điểm đó.
 * Trả null ở chế độ -1.
 */
export function doSangDiem(cd: CheDoPC, theta: number, gocTrenRad: number, o: { delta?: number; sangNgoai?: number; phi?: number; deltaDiem?: number } = {}): number | null {
  if (cd === -1) return null;
  if (cd === 0) return o.sangNgoai ?? 0;
  if (cd === 2) return doSangPhanCucDu(theta, gocTrenRad, false);
  if (cd === 1) return doSangPhanCucDu(theta, gocTrenRad, true, o.delta ?? DELTA_MAC_DINH);
  if (cd === 4) return doSangPhanCucDu(theta + (o.phi ?? 0), gocTrenRad, true, DELTA_TAP_HOP);
  return doSangAdr(doSangPhanCucDu(theta + (o.phi ?? 0), gocTrenRad, true, o.deltaDiem ?? DELTA_ADR) ?? 0);
}

/** Góc (rad) quy về [−π, π). */
const quyGoc = (a: number) => a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));

/**
 * θ hiển thị sau một khung (#17): đá quay nhanh hơn NGUONG_QUAY thì đuổi theo θ thật với τ = TAU_THETA (không nhảy qua
 * góc tối trong 1–2 khung); chậm hơn, giảm chuyển động hay dt không hợp lệ thì gán thẳng. Không bao giờ trả NaN.
 */
export function damTheta(hien: number, that: number, thatTruoc: number, dt: number, giam = false): number {
  if (!Number.isFinite(that)) return Number.isFinite(hien) ? hien : 0;
  if (giam || !Number.isFinite(hien) || !Number.isFinite(thatTruoc) || !(dt > 0) || dt > 0.25) return that;
  const tocDo = Math.abs(quyGoc(that - thatTruoc)) / dt;
  if (tocDo <= NGUONG_QUAY) return that;
  return that - quyGoc(that - hien) * Math.exp(-dt / TAU_THETA);
}

/**
 * Hai trục của vệt căng ADR (#17) từ hạt giống ca: a = hướng ngang vệt (tần số cao), b = dọc vệt (kéo dãn). Đơn vị,
 * vuông góc, cùng hạt → cùng hình. Không import three (dùng cho test, 2D có thể dùng lại).
 */
export function trucAdr(hat: number): { a: [number, number, number]; b: [number, number, number] } {
  const r = hatGiong((Number.isFinite(hat) ? Math.floor(Math.abs(hat)) : 0) + 0x9e37);
  r(); r();
  // Hướng ngẫu nhiên đều trên cầu, rồi b = một hướng vuông góc a, xoay quanh a một góc ngẫu nhiên.
  const z = r() * 2 - 1, ph = r() * Math.PI * 2, s = Math.sqrt(Math.max(0, 1 - z * z));
  const a: [number, number, number] = [s * Math.cos(ph), s * Math.sin(ph), z];
  const t: [number, number, number] = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const ta = t[0] * a[0] + t[1] * a[1] + t[2] * a[2];
  let b: [number, number, number] = [t[0] - ta * a[0], t[1] - ta * a[1], t[2] - ta * a[2]];
  let l = Math.hypot(...b) || 1;
  b = [b[0] / l, b[1] / l, b[2] / l];
  const c: [number, number, number] = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const g = r() * Math.PI * 2, cg = Math.cos(g), sg = Math.sin(g);
  b = [cg * b[0] + sg * c[0], cg * b[1] + sg * c[1], cg * b[2] + sg * c[2]];
  l = Math.hypot(...b) || 1;
  return { a, b: [b[0] / l, b[1] / l, b[2] / l] };
}

/** Hạt giống dự phòng khi giao diện chưa gửi hạt của ca: băm màu và chiết suất (cùng đá → cùng vệt). */
export function hatDuPhong(mau: string, ior: number | null | undefined): number {
  let h = 2166136261;
  const s = `${mau}|${ior ?? ''}`;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const DINH = /* glsl */ `
varying vec3 vPcP;
varying vec3 vPcN;
varying vec3 vPcW;
void main() {
  vPcP = position;
  vPcN = normalize( mat3( modelMatrix ) * normal );
  vec4 tg = modelMatrix * vec4( position, 1.0 );
  vPcW = tg.xyz;
  gl_Position = projectionMatrix * viewMatrix * tg;
}
`;

const MANH = /* glsl */ `
#include <common>
uniform float uCheDo;
uniform vec3 uAdrA;
uniform vec3 uAdrB;
uniform float uVien;
uniform float uTheta;
uniform float uBeta;
uniform float uSd2;
uniform float uSangNgoai;
uniform float uAdrDelta;
uniform float uNhieu3D;
uniform float uPhang;
uniform float uCuong;
uniform float uIor;
uniform vec3 uHap;
uniform float uCuLy;
uniform vec3 uKxgSo;
uniform sampler2D uKxgMat;
uniform mat3 uKxgMa;
uniform vec3 uKxgCam;
varying vec3 vPcP;
varying vec3 vPcN;
varying vec3 vPcW;
${GLSL_DA_SAC}

float pcI( float th, float sd2 ) {
  float cb = cos( uBeta );
  return clamp( cb * cb - sin( 2.0 * th ) * sin( 2.0 * ( th - uBeta ) ) * sd2, 0.0, 1.0 );
}
float pcBam( vec3 p ) { return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ); }
float pcNhieu( vec3 p ) {
  vec3 i = floor( p ), f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( pcBam( i ), pcBam( i + vec3( 1, 0, 0 ) ), f.x ), mix( pcBam( i + vec3( 0, 1, 0 ) ), pcBam( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
              mix( mix( pcBam( i + vec3( 0, 0, 1 ) ), pcBam( i + vec3( 1, 0, 1 ) ), f.x ), mix( pcBam( i + vec3( 0, 1, 1 ) ), pcBam( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
vec3 pcHap( vec3 hap, float q ) {
  return pow( clamp( hap, vec3( 0.002 ), vec3( 1.0 ) ), vec3( max( q, 0.6 ) / max( uCuLy, 0.1 ) ) );
}
// Thể tập hợp (#21): Voronoi 3D, mỗi hạt một hướng θc; trả sin²(2(θ+θc))·sin²(δ/2) theo công thức chung (pcI).
// Cao: xét 27 ô lân cận; Vừa: 8 ô (khối 2×2×2 về phía gần điểm).
float pcTapHop( vec3 p ) {
  vec3 i = floor( p ), f = fract( p );
  float dMin = 1e4;
  float th = 0.0;
  if ( uNhieu3D > 0.5 ) {
    for ( int z = -1; z <= 1; z ++ ) for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) {
      vec3 o = vec3( float( x ), float( y ), float( z ) );
      vec3 c = o + vec3( pcBam( i + o ), pcBam( i + o + 17.0 ), pcBam( i + o + 31.0 ) ) - f;
      float d = dot( c, c );
      if ( d < dMin ) { dMin = d; th = pcBam( i + o + 53.0 ); }
    }
  } else {
    vec3 s = step( 0.5, f ) - 1.0;
    for ( int z = 0; z <= 1; z ++ ) for ( int y = 0; y <= 1; y ++ ) for ( int x = 0; x <= 1; x ++ ) {
      vec3 o = s + vec3( float( x ), float( y ), float( z ) );
      vec3 c = o + vec3( pcBam( i + o ), pcBam( i + o + 17.0 ), pcBam( i + o + 31.0 ) ) - f;
      float d = dot( c, c );
      if ( d < dMin ) { dMin = d; th = pcBam( i + o + 53.0 ); }
    }
  }
  return pcI( uTheta + th * PI, 0.5 );
}
// Ánh sáng tấm dưới theo hướng ló (cục bộ): ló xuống thì sáng, ngang/lên tối dần (tán xạ của kính còn một phần).
float pcNguon( vec3 dVat ) {
  vec3 d = normalize( uKxgMa * dVat );
  return mix( ${SAN_NGUON_PC.toFixed(2)}, 1.0, smoothstep( -0.1, 0.75, - d.y ) );
}
// Đường sáng xuyên đá (giống kxgDi của khúc xạ giả, nguồn sáng là tấm dưới).
vec3 pcDuong( vec3 p, vec3 d0, vec3 n0, vec3 hap ) {
  float eta = max( uIor, 1.0 );
  vec3 d = refract( d0, n0, 1.0 / eta );
  if ( uKxgSo.z < 0.5 ) return pcHap( hap, 1.2 ) * 0.6;
  int nDay = int( uKxgSo.x + 0.5 );
  int nDuoi = int( uKxgSo.y + 0.5 );
  int nTong = int( uKxgSo.z + 0.5 );
  float f0 = pow( ( eta - 1.0 ) / ( eta + 1.0 ), 2.0 );
  vec3 ket = vec3( 0.0 );
  float con = 1.0;
  float q = 0.0;
  p += d * 1e-3;
  for ( int i = 0; i < 3; i ++ ) {
    bool xuong = d.y < 0.0;
    int tu = xuong ? 0 : nDay;
    int den = xuong ? nDuoi : nTong;
    float tMin = 1e4;
    vec3 n = vec3( 0.0, 1.0, 0.0 );
    for ( int j = tu; j < den; j ++ ) {
      vec4 m = texelFetch( uKxgMat, ivec2( j, 0 ), 0 );
      float dn = dot( m.xyz, d );
      if ( dn > 1e-4 ) {
        float t = ( m.w - dot( m.xyz, p ) ) / dn;
        if ( t < tMin ) { tMin = t; n = m.xyz; }
      }
    }
    if ( tMin > 50.0 ) break;
    float t = max( tMin, 0.0 );
    q += t;
    p += d * t;
    vec3 ra = refract( d, - n, eta );
    if ( dot( ra, ra ) > 0.0 ) {
      float c = clamp( dot( ra, n ), 0.0, 1.0 );
      float F = f0 + ( 1.0 - f0 ) * pow( 1.0 - c, 5.0 );
      ket += con * ( 1.0 - F ) * pcNguon( ra ) * pcHap( hap, q );
      con *= F;
      if ( con < 0.03 ) break;
    }
    d = reflect( d, n );
    p += d * 1e-3;
  }
  return ket;
}

vec3 pcChuan( vec3 v, vec3 duPhong ) {
  float l2 = dot( v, v );
  return l2 > 1e-20 ? v * inversesqrt( l2 ) : duPhong;
}
void main() {
  vec3 nN = pcChuan( vPcN, vec3( 0.0, 1.0, 0.0 ) );
  vec3 nW = uPhang > 0.5 ? pcChuan( cross( dFdx( vPcW ), dFdy( vPcW ) ), nN ) : nN;
  vec3 vW = pcChuan( vPcW - cameraPosition, vec3( 0.0, -1.0, 0.0 ) );
  if ( dot( nW, vW ) > 0.0 ) nW = - nW;
  // Pháp tuyến và tia nhìn trong không gian đá (uKxgMa: quay cục bộ → thế giới).
  vec3 n = pcChuan( transpose( uKxgMa ) * nW, nW );
  vec3 d0 = pcChuan( vPcP - uKxgCam, - n );
  // Độ sáng phân cực.
  float I;
  if ( uCheDo < 0.5 ) I = uSangNgoai;
  else if ( uCheDo < 1.5 ) I = pcI( uTheta, uSd2 );
  else if ( uCheDo < 2.5 ) { float cb = cos( uBeta ); I = cb * cb; }
  else if ( uCheDo < 3.5 ) {
    // ADR (#17): vệt căng dài. a = ngang vệt (tần số cao), b = dọc vệt (kéo dãn), hai trục từ hạt giống ca.
    // φ trôi theo nhiễu kéo dãn, δ theo dải (trung bình 0,5 nên δ trung bình bằng δ của mẫu).
    // Cao: theo vị trí trong khối; Vừa: theo giác (băm pháp tuyến) nhưng thêm dải theo dot(n, a).
    float a, b;
    if ( uNhieu3D > 0.5 ) {
      vec3 c = cross( uAdrA, uAdrB );
      vec3 k = vec3( dot( vPcP, uAdrA ) * 6.0, dot( vPcP, uAdrB ) * 1.5, dot( vPcP, c ) * 1.5 );
      a = pcNhieu( k );
      b = 0.5 + 0.5 * sin( dot( vPcP, uAdrA ) * 14.0 + 3.0 * pcNhieu( vPcP * 3.0 + 5.0 ) );
    } else {
      vec3 k = floor( n * 9.0 + 0.5 );
      float t = dot( n, uAdrA );
      a = fract( t * 1.5 + 0.35 * pcBam( k ) );
      b = 0.5 + 0.5 * sin( t * 7.0 + 2.0 * pcBam( k + 7.0 ) );
    }
    float s = sin( 0.5 * uAdrDelta * ( 0.5 + b ) );
    I = min( 1.0, ${HE_SANG_ADR.toFixed(2)} * pcI( uTheta + a * PI, s * s ) );
  }
  else I = pcTapHop( vPcP * ${HAT_TAP_HOP.toFixed(1)} );
  float eta = max( uIor, 1.0 );
  float f0 = pow( ( eta - 1.0 ) / ( eta + 1.0 ), 2.0 );
  float nv = clamp( - dot( nW, vW ), 0.0, 1.0 );
  float F = f0 + ( 1.0 - f0 ) * pow( 1.0 - nv, 5.0 );
  vec3 hap = daSacHap( d0, uHap );
  // Thể tập hợp bán trong: tán xạ (sáng mờ đều theo màu thân), không lần theo đường giác, không thấy giác phía sau.
  vec3 duong = uCheDo > 3.5 ? pcHap( hap, 1.0 ) * 0.7 : pcDuong( vPcP, d0, n, hap );
  vec3 mau = clamp( I, 0.0, 1.0 ) * uCuong * ( 1.0 - F ) * duong;
  // #4: viền mép giác không phụ thuộc θ (góc tắt vẫn thấy hình viên đá).
  float vien = 1.0 - nv;
  mau += vec3( uVien * vien * vien * vien );
  // So bit mũ (toàn 1 = NaN/Inf): isnan có thể bị HLSL của ANGLE (Windows) bỏ khi tối ưu.
  if ( any( equal( floatBitsToUint( mau ) & uvec3( 0x7f800000u ), uvec3( 0x7f800000u ) ) ) ) mau = vec3( 0.0 );
  mau = clamp( mau, vec3( 0.0 ), vec3( 8.0 ) );
  gl_FragColor = vec4( mau, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export type LuotPhanCuc = {
  mesh: THREE.Mesh;
  vatLieu: THREE.ShaderMaterial;
  cheDo: CheDoPC;
  /** Hiện/ẩn lượt vẽ (chế độ phân cực, bậc Cao/Vừa). */
  datHien(b: boolean): void;
  /** Góc tấm trên (độ; 90 bắt chéo, 0 song song). */
  datGocTren(gocDo: number): void;
  /** Độ sáng giao diện gửi xuống (chỉ dùng ở chế độ 0). */
  datSangNgoai(s: number): void;
  /** Hạt giống của ca (#17): trục vệt căng ADR. Chưa gọi thì dùng hatDuPhong (màu + chiết suất). */
  datHat(hat: number): void;
  /**
   * Một bước làm mượt θ hiển thị (#17), gọi trong capNhat của vòng vẽ (trước render). dt giây; giam = giảm chuyển động.
   * Trả độ lệch còn lại (rad) giữa θ hiển thị và θ thật: > 0 thì cần vẽ tiếp khung sau.
   */
  buocTheta(dt: number, giam: boolean): number;
  doiBac(b: Bac): void;
  huy(): void;
};

const _nguoc = new THREE.Matrix4();
const _m3 = new THREE.Matrix3();

/**
 * Lượt vẽ phân cực cho một viên đá. kxg: khúc xạ giả của đá (dùng chung texture mặt phẳng giác, uniform đa sắc);
 * null với đá không có (đá đục): đường sáng theo kiểu chung. cuong: phần ánh sáng đi xuyên được (0 = đá đen, không vẽ).
 */
export function taoLuotPhanCuc(o: {
  hinh: THREE.BufferGeometry; quang: ThongSoQuang; ior: number; hap: THREE.Color; kxg: KhucXaGia | null;
  cuong: number; phang: boolean; bac: Bac;
}): LuotPhanCuc {
  const cd = cheDoPhanCuc(o.quang);
  const trucDau = trucAdr(hatDuPhong(o.hap.getHexString(), o.ior));
  const delta = o.quang.phanCuc?.delta ?? DELTA_MAC_DINH;
  const sd = Math.sin(delta / 2);
  const deltaAdr = o.quang.phanCuc?.diThuong && o.quang.phanCuc.delta != null ? o.quang.phanCuc.delta : DELTA_ADR;
  const ku = o.kxg?.u;
  const u: Record<string, THREE.IUniform> = {
    uCheDo: { value: cd },
    uAdrA: { value: new THREE.Vector3(...trucDau.a) },
    uAdrB: { value: new THREE.Vector3(...trucDau.b) },
    uVien: { value: VIEN_PC },
    uTheta: { value: 0 },
    uBeta: { value: Math.PI / 2 },
    uSd2: { value: sd * sd },
    uSangNgoai: { value: 0 },
    uAdrDelta: { value: deltaAdr },
    uNhieu3D: { value: o.bac === 'cao' ? 1 : 0 },
    uPhang: { value: o.phang ? 1 : 0 },
    uCuong: { value: (Number.isFinite(o.cuong) ? o.cuong : 0) * HE_SANG_PC * buPhoi(cd, delta) },
    uIor: { value: Math.max(1, o.ior) },
    uHap: { value: o.hap },
    uCuLy: { value: 2.4 },
    // Dùng chung đối tượng uniform với khúc xạ giả (mặt phẳng giác, ma trận, đa sắc): cập nhật một chỗ.
    uKxgSo: ku?.uKxgSo ?? { value: new THREE.Vector3() },
    uKxgMat: ku?.uKxgMat ?? { value: null },
    uKxgMa: ku?.uKxgMa ?? { value: new THREE.Matrix3() },
    uKxgCam: ku?.uKxgCam ?? { value: new THREE.Vector3(0, 0, 10) },
    ...(o.kxg ? o.kxg.uDaSac : taoUniformDaSac()),
  };
  const vl = new THREE.ShaderMaterial({
    name: 'da-phan-cuc',
    vertexShader: DINH,
    fragmentShader: MANH,
    uniforms: u,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(o.hinh, vl);
  mesh.name = 'da-phan-cuc';
  mesh.renderOrder = LOP.MAU + 0.05; // ngay sau mặt đá, trước bao thể và nắp độ sâu
  mesh.raycast = () => {};
  mesh.castShadow = mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  mesh.visible = false;
  let bac = o.bac;
  let hien = false;
  // θ hiển thị (#17): buocTheta đặt trước render; khung nào không gọi thì onBeforeRender dùng θ thật.
  let thetaHien = NaN, thetaTruoc = NaN, coBuoc = false;
  const capHien = () => { mesh.visible = hien && cd !== -1 && o.cuong > 0 && bac !== 'thap'; };
  // Object3D.onBeforeRender nhận (renderer, scene, camera, geometry, material, group): không có đối tượng, dùng chính mesh.
  mesh.onBeforeRender = (_r, _s, may) => {
    const obj = mesh;
    const e = obj.matrixWorld.elements;
    const that = thetaTuMaTran(e);
    const th = coBuoc && Number.isFinite(thetaHien) ? thetaHien : that;
    coBuoc = false;
    u.uTheta.value = Number.isFinite(th) ? th : 0;
    if (o.kxg) {
      o.kxg.capNhat(obj, may);
    } else {
      _nguoc.copy(obj.matrixWorld).invert();
      (u.uKxgCam.value as THREE.Vector3).setFromMatrixPosition(may.matrixWorld).applyMatrix4(_nguoc);
      const m = _m3.setFromMatrix4(obj.matrixWorld).elements;
      for (let c = 0; c < 3; c++) {
        const l = Math.hypot(m[c * 3], m[c * 3 + 1], m[c * 3 + 2]) || 1;
        m[c * 3] /= l; m[c * 3 + 1] /= l; m[c * 3 + 2] /= l;
      }
      (u.uKxgMa.value as THREE.Matrix3).copy(_m3);
    }
  };
  return {
    mesh, vatLieu: vl, cheDo: cd,
    datHien(b) { hien = b; capHien(); },
    datGocTren(gocDo) { if (Number.isFinite(gocDo)) u.uBeta.value = (Math.min(90, Math.max(0, gocDo)) * Math.PI) / 180; },
    datSangNgoai(s) { u.uSangNgoai.value = Number.isFinite(s) ? Math.min(1, Math.max(0, s)) : 0; },
    datHat(hat) {
      if (!Number.isFinite(hat)) return;
      const t = trucAdr(hat);
      (u.uAdrA.value as THREE.Vector3).set(...t.a);
      (u.uAdrB.value as THREE.Vector3).set(...t.b);
    },
    buocTheta(dt, giam) {
      if (!mesh.visible) { thetaHien = thetaTruoc = NaN; return 0; }
      mesh.updateWorldMatrix(true, false);
      const that = thetaTuMaTran(mesh.matrixWorld.elements);
      thetaHien = damTheta(thetaHien, that, thetaTruoc, dt, giam);
      thetaTruoc = that;
      coBuoc = true;
      const lech = Math.abs(quyGoc(that - thetaHien));
      return Number.isFinite(lech) && lech > 1e-3 ? lech : 0;
    },
    doiBac(b) { bac = b; u.uNhieu3D.value = b === 'cao' ? 1 : 0; capHien(); },
    huy() {
      mesh.removeFromParent();
      vl.dispose();
    },
  };
}

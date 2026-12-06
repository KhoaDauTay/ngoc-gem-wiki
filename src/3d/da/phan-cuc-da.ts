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
// Mọi uniform khai báo sẵn: xoay đá, đổi góc tấm trên, bật/tắt không biên dịch lại. Một draw call, chỉ khi ở chế độ.
import * as THREE from 'three';
import { LOP, type Bac, type ThongSoQuang } from '../hop-dong.ts';
import { DELTA_MAC_DINH, doSangPhanCucDu } from '../hieu-ung/cong-thuc.ts';
import { GLSL_DA_SAC, taoUniformDaSac, type KhucXaGia } from './khuc-xa-gia.ts';

/**
 * δ lớn nhất của phân cực dị thường (rad): quy ước trình bày (quyết định 8), không phải số đo. Nhỏ để bắt chéo chỉ
 * loang mờ (sin²(δ/2) ≤ 0,19) còn xoay tấm trên sang song song thì sáng lên rõ (phép thử ADR của bài kiem-dinh-3).
 */
export const DELTA_ADR = 0.9;
/** Hệ số sáng của lượt cộng (quy ước trình bày): đá dị hướng ở 45° sáng rõ trên trường tối. */
export const HE_SANG_PC = 1.7;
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
 * sáng giao diện gửi xuống qua datSangNgoai, như V15); 1 = dị hướng; 2 = đẳng hướng; 3 = đẳng hướng có ADR.
 */
export type CheDoPC = -1 | 0 | 1 | 2 | 3;

/** Chọn chế độ từ trường quang học (phanCuc của bài; thiếu thì suy từ quangTinh, quyết định 5). */
export function cheDoPhanCuc(q: ThongSoQuang): CheDoPC {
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
 * ở chế độ 3 (ADR), là giá trị nhiễu của điểm đó. Trả null ở chế độ -1.
 */
export function doSangDiem(cd: CheDoPC, theta: number, gocTrenRad: number, o: { delta?: number; sangNgoai?: number; phi?: number; deltaDiem?: number } = {}): number | null {
  if (cd === -1) return null;
  if (cd === 0) return o.sangNgoai ?? 0;
  if (cd === 2) return doSangPhanCucDu(theta, gocTrenRad, false);
  if (cd === 1) return doSangPhanCucDu(theta, gocTrenRad, true, o.delta ?? DELTA_MAC_DINH);
  return doSangPhanCucDu(theta + (o.phi ?? 0), gocTrenRad, true, o.deltaDiem ?? DELTA_ADR);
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
  return pow( max( hap, vec3( 0.002 ) ), vec3( max( q, 0.6 ) / uCuLy ) );
}
// Ánh sáng tấm dưới theo hướng ló (cục bộ): ló xuống thì sáng, ngang/lên tối dần (tán xạ của kính còn một phần).
float pcNguon( vec3 dVat ) {
  vec3 d = normalize( uKxgMa * dVat );
  return mix( 0.22, 1.0, smoothstep( -0.1, 0.75, - d.y ) );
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

void main() {
  vec3 nW = uPhang > 0.5 ? normalize( cross( dFdx( vPcW ), dFdy( vPcW ) ) ) : normalize( vPcN );
  vec3 vW = normalize( vPcW - cameraPosition );
  if ( dot( nW, vW ) > 0.0 ) nW = - nW;
  // Pháp tuyến và tia nhìn trong không gian đá (uKxgMa: quay cục bộ → thế giới).
  vec3 n = normalize( transpose( uKxgMa ) * nW );
  vec3 d0 = normalize( vPcP - uKxgCam );
  // Độ sáng phân cực.
  float I;
  if ( uCheDo < 0.5 ) I = uSangNgoai;
  else if ( uCheDo < 1.5 ) I = pcI( uTheta, uSd2 );
  else if ( uCheDo < 2.5 ) { float cb = cos( uBeta ); I = cb * cb; }
  else {
    // ADR: φ và δ đổi theo điểm. Cao: nhiễu 3D theo vị trí; Vừa: một giá trị mỗi giác (băm pháp tuyến).
    vec3 k = uNhieu3D > 0.5 ? vPcP * 2.3 : floor( n * 9.0 + 0.5 );
    float a = uNhieu3D > 0.5 ? pcNhieu( k ) : pcBam( k );
    float b = uNhieu3D > 0.5 ? pcNhieu( k * 1.7 + 11.0 ) : pcBam( k + 7.0 );
    float s = sin( 0.5 * uAdrDelta * ( 0.5 + b ) );
    I = pcI( uTheta + a * PI, s * s );
  }
  float eta = max( uIor, 1.0 );
  float f0 = pow( ( eta - 1.0 ) / ( eta + 1.0 ), 2.0 );
  float F = f0 + ( 1.0 - f0 ) * pow( 1.0 - clamp( - dot( nW, vW ), 0.0, 1.0 ), 5.0 );
  vec3 hap = daSacHap( d0, uHap );
  vec3 mau = I * uCuong * ( 1.0 - F ) * pcDuong( vPcP, d0, n, hap );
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
  const delta = o.quang.phanCuc?.delta ?? DELTA_MAC_DINH;
  const sd = Math.sin(delta / 2);
  const deltaAdr = o.quang.phanCuc?.diThuong && o.quang.phanCuc.delta != null ? o.quang.phanCuc.delta : DELTA_ADR;
  const ku = o.kxg?.u;
  const u: Record<string, THREE.IUniform> = {
    uCheDo: { value: cd },
    uTheta: { value: 0 },
    uBeta: { value: Math.PI / 2 },
    uSd2: { value: sd * sd },
    uSangNgoai: { value: 0 },
    uAdrDelta: { value: deltaAdr },
    uNhieu3D: { value: o.bac === 'cao' ? 1 : 0 },
    uPhang: { value: o.phang ? 1 : 0 },
    uCuong: { value: o.cuong * HE_SANG_PC * buPhoi(cd, delta) },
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
  const capHien = () => { mesh.visible = hien && cd !== -1 && o.cuong > 0 && bac !== 'thap'; };
  // Object3D.onBeforeRender nhận (renderer, scene, camera, geometry, material, group): không có đối tượng, dùng chính mesh.
  mesh.onBeforeRender = (_r, _s, may) => {
    const obj = mesh;
    const e = obj.matrixWorld.elements;
    u.uTheta.value = thetaTuMaTran(e);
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
    datGocTren(gocDo) { u.uBeta.value = (Math.min(90, Math.max(0, gocDo)) * Math.PI) / 180; },
    datSangNgoai(s) { u.uSangNgoai.value = Math.min(1, Math.max(0, s)); },
    doiBac(b) { bac = b; u.uNhieu3D.value = b === 'cao' ? 1 : 0; capHien(); },
    huy() {
      mesh.removeFromParent();
      vl.dispose();
    },
  };
}

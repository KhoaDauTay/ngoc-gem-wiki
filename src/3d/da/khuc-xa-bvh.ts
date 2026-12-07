// Khúc xạ dò tia trong viên đá giác (bậc Cao). Chỉ được import động từ vat-lieu-da.ts (chunk riêng cùng three-mesh-bvh).
//
// Phần shader dò tia là bản chuyển thể từ MeshRefractionMaterial của pmndrs/drei:
//   MIT License. Copyright (c) 2020 react-spring (Poimandres).
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
//   documentation files (the "Software"), to deal in the Software without restriction, including without limitation
//   the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
//   permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright
//   notice and this permission notice shall be included in all copies or substantial portions of the Software.
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.
// Cấu trúc BVH và hàm giao tia trong GLSL lấy từ three-mesh-bvh 0.10:
//   MIT License. Copyright (c) 2018 Garrett Johnson. (cùng điều khoản như trên)
//
// Khác bản gốc: hấp thụ Beer–Lambert theo quãng tia đi trong đá (đơn vị cục bộ, nên không đổi khi phóng to);
// phản xạ mặt ngoài theo Fresnel–Schlick lấy từ môi trường thay cho pha trắng; môi trường là PMREM (cube UV)
// của cảnh; tán sắc = ba tia R/G/B với chiết suất ± aberrationStrength (= dispersion × 0,02).
//
// Sửa sau khi thử trên GPU thật (ruby gần đen, mảnh đỏ răng cưa, tam giác kem ở mép):
//   - Môi trường PMREM của bàn gần đen (#0b0a09) với vài tấm đèn rất sáng (softbox ×6). Tia ló khỏi đá chỉ
//     "thấy" đen hoặc đèn chói, nên thân đá đen, chỉ vài mảnh sáng. Bậc Vừa (MeshPhysical transmission) lấy cảnh bàn
//     đã chiếu sáng phía sau nên sáng hơn. Nay tia ló lấy "lều sáng" (trần sáng, nền tối dần, dựng bằng code) cộng
//     ánh đèn của PMREM đã nén đỉnh.
//   - Softbox (≈12 sau nhân sáng) qua NeutralToneMapping bị bạc màu thành trắng kem: một giác lớn nhìn thẳng vào
//     softbox (khúc xạ hay phản xạ Fresnel ở mép) thành tam giác kem. Nay nén đỉnh sáng trước khi hấp thụ, nên ánh
//     đèn qua ruby vẫn đỏ; phản xạ mặt ngoài nén mạnh hơn.
//   - Màu hấp thụ = màu nhận diện tuyến tính (ruby r = 0,45) mũ q/2 với q 2–4: còn 0,2–0,45. Nay kéo màu về kênh lớn
//     nhất ≈ 0,92 (giữ sắc độ, 20% độ sẫm gốc) và cự ly 2,4 (q ≈ 2,6 cho cùng mũ ≈ 1,1 như bậc Vừa); quãng tối thiểu
//     0,6 để tia sát gờ vẫn nhuốm màu. Số lần nảy 3 → 5 (giác đáy brilliant cần 2 lần phản xạ toàn phần).
//
// Đợt hiệu ứng 3D (mục 3.2, Đợt 2):
//   - Fresnel ở mặt ló: phần phản xạ lại đi tiếp trong đá (như khúc xạ giả); hết lượt nảy mà vẫn phản xạ toàn phần
//     thì phần còn lại là TỐI (trước đây lấy luôn hướng cuối: giác kẹt sáng sai, hoa văn tắt sáng nhoè).
//   - Lửa theo phổ: chiết suất từng bước sóng theo Cauchy (tan-sac.ts, neo n_D, B từ số B–G của bài); bình thường 3
//     tia (vạch C, e, F), khi soi kính lúp 6 bước sóng; bài không có số tán sắc thì một tia (B = 0, không bịa).
//     Số lần nảy: 5 thường, 4 khi soi lúp (6 tia × 4 thay 3 × 5). Đổi bằng uniform, không biên dịch lại.
//   - Cảnh hiện trong đá: CubeCamera 128 px HalfFloat đặt ở tâm đá; ẩn viên đá khi chụp, near = bán kính đá (bao thể
//     bên trong không lọt vào). Chỉ chụp lại khi chế độ/dụng cụ đổi hoặc đá dừng ở chỗ mới; cộng vào lều sáng (nhẫn, dụng cụ, bàn
//     hiện trong đá).
//   - Đa sắc: màu hấp thụ theo hướng nhìn (daSacHap, dùng chung với khúc xạ giả).
//
// Đợt 3:
//   - Nhân đôi cạnh giác đáy (quyết định 4): đá bài ghi nhân đôi (nhanDoi) đi hai tia chiết suất ior và ior + Δ·1,5
//     (lechNhanDoiBvh), trọng số 0,5. Chỉ khi đứng yên: đá hay máy quay đổi trong khung thì một tia; dừng lại thì
//     vẽ thêm đúng một khung có nhân đôi. Có lửa: 3 bước sóng × 2 tia (soi lúp cũng 3, không 6 × 2).
//   - Hạ chất lượng theo bậc (datMucHa): 1 = tắt nhân đôi, 2 = không 6 bước sóng khi soi lúp; 3 = bỏ BVH (vat-lieu-da).
import * as THREE from 'three';
import { MeshBVH, MeshBVHUniformStruct, BVHShaderGLSL } from 'three-mesh-bvh';
import type { DaSac3D, KhoiDa, NguCanh, ThongSoDa } from '../hop-dong';
import { BUOC_SONG_6, BUOC_SONG_RGB, cauchyB, lechChietSuat } from './tan-sac';
import { GLSL_DA_SAC, IOR_VE_KHI_THIEU, lechNhanDoiBvh, mauHapThu, napDaSac, taoUniformDaSac, trongSoPho, TRUONG_SANG, TRUONG_TOI } from './khuc-xa-gia';

/** Cự ly hấp thụ (đơn vị cục bộ của đá: đường kính viên ≈ 2). */
const CU_LY_HAP_THU = 2.4;
/** Quãng tối thiểu (tia sát gờ, giác mỏng) để mọi chỗ trên đá vẫn có màu. */
const QUANG_TOI_THIEU = 0.6;
/** environmentIntensity "bình thường" của bàn (moi-truong.ts CUONG_DO_MT.ban): lều sáng dịu đi theo tỉ lệ này. */
const MT_CHUAN = 0.95;
/** Độ sáng môi trường nhân thêm (vật liệu MeshPhysical cũ dùng envMapIntensity 2,4 cho đá trong). */
const HE_SANG = 2.2;
/** Số lần nảy tối đa trong vòng lặp (define); số dùng thật là uniform: 5 thường, 4 khi soi lúp. */
const SO_NAY_MAX = 5;
/** Cảnh thật (CubeCamera) cộng vào lều sáng: hệ số và mức nén đỉnh. Quy ước trình bày. */
const HE_CANH = 0.6;
const CO_CUBE = 128;

const DINH = /* glsl */ `
varying vec3 vViTri;
varying vec3 vPhap;
void main() {
  vec4 tg = modelMatrix * vec4( position, 1.0 );
  vViTri = tg.xyz;
  vPhap = normalize( mat3( modelMatrix ) * normal );
  gl_Position = projectionMatrix * viewMatrix * tg;
}
`;

const MANH = /* glsl */ `
precision highp isampler2D;
precision highp usampler2D;
#include <common>
${BVHShaderGLSL.bvh_struct_definitions}
${BVHShaderGLSL.common_functions}
${BVHShaderGLSL.bvh_ray_functions}

uniform BVH bvh;
uniform samplerCube envMap;
uniform float ior;
uniform float uLech[ 6 ];
uniform vec3 uTrong[ 6 ];
uniform float uSoBuoc;
uniform float uSoNay;
uniform float uNhanDoi;
uniform float uTruong;
uniform samplerCube uCanh;
uniform float uCoCanh;
uniform float sangMT;
uniform float cuLy;
uniform float heMT;
uniform vec3 mauHapThu;
uniform mat4 maTran;
uniform mat4 maTranNguoc;
varying vec3 vViTri;
varying vec3 vPhap;
${GLSL_DA_SAC}

vec3 moiTruong( vec3 d ) { return textureLod( envMap, d, 0.0 ).rgb; }
// Nén đỉnh giữ sắc độ: c / (1 + max(c)/k), giá trị nhỏ gần như giữ nguyên, đèn chói không vượt k.
vec3 nenDinh( vec3 c, float k ) { return c / ( 1.0 + max( max( c.r, c.g ), c.b ) / k ); }
// Ánh sáng tia ló "thấy": lều sáng (trần sáng, ngang vừa, dưới tối, nên các giác sáng tối xen nhau) + đèn PMREM đã nén
// + cảnh thật quanh đá (CubeCamera, khi có).
vec3 lePhong( vec3 d ) {
  float tren = smoothstep( -0.25, 0.75, d.y );
  vec3 leu = mix( vec3( 0.045, 0.042, 0.04 ), vec3( 0.92, 0.89, 0.85 ), tren );
  vec3 c = leu * heMT + nenDinh( moiTruong( d ) * sangMT, 2.5 );
  if ( uCoCanh > 0.0 ) c += nenDinh( texture( uCanh, d ).rgb * ${HE_CANH.toFixed(2)}, 1.5 ) * uCoCanh;
  // Soi kính lúp (#18, cùng quy ước với khúc xạ giả): 2 = trường sáng (đèn sau đá), 1 = trường tối.
  if ( uTruong > 1.5 ) c = mix( c, vec3( ${TRUONG_SANG.toFixed(2)} ), smoothstep( -0.2, 0.6, - d.y ) );
  else if ( uTruong > 0.5 ) c *= ${TRUONG_TOI.toFixed(2)};
  return c;
}

// Tia vào đá tại vViTri với chiết suất eta: nảy trong đá tối đa uSoNay lần. Mỗi lần chạm mặt: phần ló (1 − Fresnel)
// lấy ánh sáng phía ngoài, hấp thụ theo quãng đã đi; phần phản xạ đi tiếp. Hết lượt: phần còn lại tối.
vec3 diXuyen( vec3 rd, vec3 n, float eta, vec3 hap ) {
  vec3 d = refract( rd, n, 1.0 / eta );
  vec3 o = ( maTranNguoc * vec4( vViTri, 1.0 ) ).xyz;
  d = normalize( ( maTranNguoc * vec4( d, 0.0 ) ).xyz );
  o += d * 0.001;
  float f0 = pow( ( eta - 1.0 ) / ( eta + 1.0 ), 2.0 );
  float q = 0.0;
  float con = 1.0;
  vec3 ket = vec3( 0.0 );
  int soNay = int( uSoNay + 0.5 );
  for ( int i = 0; i < SO_NAY; i ++ ) {
    if ( i >= soNay ) break;
    uvec4 fi = uvec4( 0u );
    vec3 fn = vec3( 0.0, 0.0, 1.0 );
    vec3 bc = vec3( 0.0 );
    float side = 1.0;
    float dist = 0.0;
    if ( ! bvhIntersectFirstHit( bvh, o, d, fi, fn, bc, side, dist ) ) break;
    q += dist;
    vec3 p = o + d * dist;
    vec3 ra = refract( d, fn, eta );
    if ( dot( ra, ra ) > 0.0 ) {
      float c = clamp( abs( dot( normalize( ra ), normalize( fn ) ) ), 0.0, 1.0 );
      float F = f0 + ( 1.0 - f0 ) * pow( 1.0 - c, 5.0 );
      vec3 L = lePhong( normalize( ( maTran * vec4( ra, 0.0 ) ).xyz ) );
      ket += con * ( 1.0 - F ) * L * pow( max( hap, vec3( 0.002 ) ), vec3( max( q, QUANG_MIN ) / cuLy ) );
      con *= F;
      if ( con < 0.03 ) break;
    }
    d = reflect( d, fn );
    o = p + d * 0.001;
  }
  return ket;
}

void main() {
  vec3 n = normalize( vPhap );
  vec3 rd = normalize( vViTri - cameraPosition );
  if ( dot( n, rd ) > 0.0 ) n = - n;
  vec3 hap = daSacHap( normalize( ( maTranNguoc * vec4( rd, 0.0 ) ).xyz ), mauHapThu );
  vec3 mau = vec3( 0.0 );
  int soBuoc = int( uSoBuoc + 0.5 );
  // Nhân đôi (uNhanDoi = lệch chiết suất tia thứ hai; 0 = tắt): hai tia trọng số 0,5.
  bool doi = uNhanDoi > 0.0;
  if ( soBuoc == 0 ) {
    mau = diXuyen( rd, n, max( ior, 1.0 ), hap );
    if ( doi ) mau = 0.5 * ( mau + diXuyen( rd, n, max( ior + uNhanDoi, 1.0 ), hap ) );
  } else {
    // Lửa: mỗi bước sóng một tia với chiết suất Cauchy, trọng số sRGB (tổng mỗi kênh = 1).
    for ( int k = 0; k < 6; k ++ ) {
      if ( k >= soBuoc ) break;
      vec3 c = diXuyen( rd, n, max( ior + uLech[ k ], 1.0 ), hap );
      if ( doi ) c = 0.5 * ( c + diXuyen( rd, n, max( ior + uLech[ k ] + uNhanDoi, 1.0 ), hap ) );
      mau += uTrong[ k ] * c;
    }
  }
  // Phản xạ mặt ngoài (Fresnel–Schlick).
  float f0 = pow( ( ior - 1.0 ) / ( ior + 1.0 ), 2.0 );
  float c = clamp( dot( - rd, n ), 0.0, 1.0 );
  float F = f0 + ( 1.0 - f0 ) * pow( 1.0 - c, 5.0 );
  vec3 phanXa = nenDinh( moiTruong( reflect( rd, n ) ) * sangMT, 1.6 );
  vec3 ra = mau * ( 1.0 - F ) + phanXa * F;
  // Chặn NaN/Inf (NaN qua bloom từng làm màn đen). So bit mũ (toàn 1 = NaN/Inf): isnan có thể bị HLSL của ANGLE bỏ.
  if ( any( equal( floatBitsToUint( ra ) & uvec3( 0x7f800000u ), uvec3( 0x7f800000u ) ) ) ) ra = vec3( 0.0 );
  gl_FragColor = vec4( clamp( ra, vec3( 0.0 ), vec3( 16.0 ) ), 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Màu hấp thụ dùng chung với khúc xạ giả (Vừa, Thấp): cùng màu ở ba bậc. */
export { mauHapThu };

/** Khúc xạ BVH của một viên đá (bậc Cao). */
export type KhucXaBvh = {
  vl: THREE.ShaderMaterial;
  /** Soi kính lúp: 6 bước sóng, 4 lần nảy (đá có số tán sắc); thôi: 3 tia, 5 lần nảy. Chỉ đổi uniform. */
  datLup(b: boolean): void;
  /** Nền sau đá khi soi lúp (#18): 0 không soi, 1 trường tối, 2 trường sáng (maTruong của khuc-xa-gia). */
  datTruong(ma: number): void;
  /** Đá này có nhân đôi cạnh đáy không (bài ghi; quyết định 4). */
  readonly coNhanDoi: boolean;
  /** Đang vẽ nhân đôi (đứng yên) trong khung tới. */
  readonly dangNhanDoi: boolean;
  /** Hạ chất lượng (hieu-nang.ts): 0 đủ; 1 tắt nhân đôi; ≥ 2 thêm: soi lúp vẫn 3 bước sóng. Chỉ đổi uniform. */
  datMucHa(muc: number): void;
  datDaSac(ds: DaSac3D | null): void;
  /**
   * v5 3D-Đ13: màu hấp thụ (tuyến tính, như mauHapThu) khi đá đổi màu theo nguồn sáng. Chỉ đổi uniform. Màu không
   * hữu hạn thì bỏ qua (giữ màu cũ, không đưa NaN vào shader).
   */
  datHapThu(c: THREE.Color): void;
  /** Đánh dấu cần chụp lại cảnh quanh đá (dụng cụ, nhẫn, đèn đổi). Chụp khi đá đứng yên ở chỗ mới. */
  canhDoi(): void;
  /** Gọi trước khi vẽ (ngoài lượt render): chụp CubeCamera nếu cần. Trả true nếu vừa chụp. */
  truocVe(mesh: THREE.Object3D): boolean;
  dispose(): void;
};

/**
 * Môi trường dùng được cho khúc xạ: texture PMREM của three r187 (cube texture có mipmap, `isPMREMTexture`).
 * Trả bản định nghĩa cho shader (số mip lớn nhất), hoặc null khi không phải PMREM.
 */
function dinhNghiaCubeUV(t: THREE.Texture): Record<string, string> | null {
  const pm = t as THREE.Texture & { isPMREMTexture?: boolean };
  if (pm.isPMREMTexture !== true || !t.mipmaps?.length) return null;
  return { ENVMAP_MAX_LOD: (t.mipmaps.length - 1).toFixed(1) };
}

/**
 * Shader khúc xạ BVH cho viên đá, hoặc null khi không dùng được (không phải bậc Cao, cảnh chưa có môi trường PMREM,
 * lỗi biên dịch). Vật liệu tự cập nhật ma trận và môi trường trong onBeforeRender; dispose() dọn cả BVH, CubeCamera.
 */
export async function taoKhucXa(nc: NguCanh, khoi: KhoiDa, ts: ThongSoDa): Promise<KhucXaBvh | null> {
  if (nc.bac !== 'cao') return null;
  const env = nc.canh.environment;
  const cube = env ? dinhNghiaCubeUV(env) : null;
  if (!env || !cube) return null;

  // BVH dựng trên bản sao (MeshBVH sắp lại chỉ số tam giác; không đụng hình của mesh đang vẽ).
  const hinh = khoi.hinh.clone();
  for (const ten of Object.keys(hinh.attributes)) if (ten !== 'position' && ten !== 'normal') hinh.deleteAttribute(ten);
  // three-mesh-bvh 0.10 không có maxLeafSize (tên đúng: targetLeafSize, mặc định 10); tuỳ chọn cũ vốn bị bỏ qua,
  // giữ mặc định để hình bậc Cao không đổi.
  const cauTruc = new MeshBVH(hinh);
  const bvh = new MeshBVHUniformStruct();
  bvh.updateFrom(cauTruc);

  const iorThat = ts.ior ?? IOR_VE_KHI_THIEU;
  const mau = mauHapThu(ts.mau);
  // Lửa: chênh chiết suất theo bước sóng (Cauchy) và trọng số sRGB. Không có số B–G → một tia.
  const coLua = cauchyB(ts.tanSac) > 0;
  const lech3 = BUOC_SONG_RGB.map((l) => lechChietSuat(ts.tanSac, l));
  const lech6 = BUOC_SONG_6.map((l) => lechChietSuat(ts.tanSac, l));
  const trong3 = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  const trong6 = trongSoPho(BUOC_SONG_6).map((w) => new THREE.Vector3(w[0], w[1], w[2]));
  const uLech = new Array<number>(6).fill(0);
  const uTrong = Array.from({ length: 6 }, () => new THREE.Vector3());
  const napPho = (lup: boolean) => {
    const l = lup ? lech6 : lech3, w = lup ? trong6 : trong3;
    for (let k = 0; k < 6; k++) {
      uLech[k] = l[k] ?? 0;
      uTrong[k]!.copy(w[k] ?? trong3[0]!).multiplyScalar(k < l.length ? 1 : 0);
    }
  };
  napPho(false);
  const defines: Record<string, string | number> = {
    ...cube, SO_NAY: SO_NAY_MAX, BVH_STACK_DEPTH: 24, QUANG_MIN: QUANG_TOI_THIEU.toFixed(2),
  };

  // Cảnh quanh đá (CubeCamera). Texture rỗng 1 px cho tới lần chụp đầu (uCoCanh = 0 thì không đọc).
  const rtCanh = new THREE.WebGLCubeRenderTarget(CO_CUBE, { type: THREE.HalfFloatType, generateMipmaps: false });
  const mayCube = new THREE.CubeCamera(0.05, 40, rtCanh);
  const uDaSac = taoUniformDaSac();
  const vl = new THREE.ShaderMaterial({
    vertexShader: DINH,
    fragmentShader: MANH,
    defines,
    uniforms: {
      ...uDaSac,
      bvh: { value: bvh },
      envMap: { value: env },
      ior: { value: Math.max(1.0, iorThat) },
      uLech: { value: uLech },
      uTrong: { value: uTrong },
      uSoBuoc: { value: coLua ? 3 : 0 },
      uSoNay: { value: SO_NAY_MAX },
      uNhanDoi: { value: 0 },
      uTruong: { value: 0 },
      uCanh: { value: rtCanh.texture },
      uCoCanh: { value: 0 },
      sangMT: { value: HE_SANG * nc.canh.environmentIntensity },
      cuLy: { value: CU_LY_HAP_THU },
      heMT: { value: nc.canh.environmentIntensity / MT_CHUAN },
      mauHapThu: { value: mau },
      maTran: { value: new THREE.Matrix4() },
      maTranNguoc: { value: new THREE.Matrix4() },
    },
    // Không ghi độ sâu, vẽ trong danh sách trong suốt (xem vat-lieu-da.ts: bao thể theo độ sâu, nắp độ sâu).
    transparent: true,
    depthWrite: false,
  });
  vl.name = 'da-khuc-xa-bvh';
  let envHien: THREE.Texture = env;
  vl.onBeforeRender = (_r, canh, _c, _g, obj) => {
    const u = vl.uniforms;
    (u.maTran.value as THREE.Matrix4).copy(obj.matrixWorld);
    (u.maTranNguoc.value as THREE.Matrix4).copy(obj.matrixWorld).invert();
    u.sangMT.value = HE_SANG * (canh as THREE.Scene).environmentIntensity;
    u.heMT.value = (canh as THREE.Scene).environmentIntensity / MT_CHUAN;
    const e = (canh as THREE.Scene).environment;
    if (e && e !== envHien) {
      const c = dinhNghiaCubeUV(e);
      if (c) {
        envHien = e;
        u.envMap.value = e;
        Object.assign(vl.defines, c);
        vl.needsUpdate = true;
      }
    }
    vl.uniformsNeedUpdate = true;
  };

  // ---- Chụp cảnh: khi bị đánh dấu, hoặc khi đá dừng ở chỗ mới (vị trí/tỉ lệ thế giới khác lần chụp trước) ----
  let canChup = true;
  const viTriChup = new THREE.Vector3(Infinity, 0, 0);
  const viTriTruoc = new THREE.Vector3(Infinity, 0, 0);
  let tiLeChup = -1, tiLeTruoc = -1;
  const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
  let banKinh = 1;
  khoi.hinh.computeBoundingSphere();
  if (khoi.hinh.boundingSphere) banKinh = khoi.hinh.boundingSphere.radius;

  // ---- Nhân đôi cạnh đáy: chỉ khi đá và máy quay đứng yên (so ma trận với khung trước) ----
  const lechDoi = lechNhanDoiBvh(ts);
  let lup = false;
  let mucHa = 0;
  let doi = false;
  const cuDa = new Float32Array(16), cuMay = new Float32Array(16);
  const khac = (a: Float32Array, e: ArrayLike<number>) => {
    let d = false;
    for (let i = 0; i < 16; i++) if (a[i] !== e[i]) { a[i] = e[i]!; d = true; }
    return d;
  };
  /** Nạp số tia theo lúp, nhân đôi, mức hạ. Nhân đôi hay mức ≥ 2: soi lúp vẫn 3 bước sóng (6 tia × 4 lần nảy là trần). */
  const apPho = () => {
    const sau = lup && !doi && mucHa < 2;
    napPho(sau && coLua);
    vl.uniforms.uSoBuoc.value = coLua ? (sau ? 6 : 3) : 0;
    vl.uniforms.uSoNay.value = lup ? 4 : SO_NAY_MAX;
    vl.uniforms.uNhanDoi.value = doi ? lechDoi : 0;
  };
  const datDoi = (b: boolean) => {
    if (b === doi) return;
    doi = b;
    apPho();
  };

  const kq: KhucXaBvh = {
    vl,
    get coNhanDoi() { return lechDoi > 0; },
    get dangNhanDoi() { return doi; },
    datLup(b) {
      lup = b;
      apPho();
    },
    datTruong(ma) {
      vl.uniforms.uTruong.value = ma === 1 || ma === 2 ? ma : 0;
    },
    datMucHa(m) {
      mucHa = Math.max(0, Math.floor(m));
      if (mucHa >= 1) doi = false;
      apPho();
    },
    datDaSac(ds) { napDaSac(uDaSac, ds, true); },
    datHapThu(c) {
      if (![c.r, c.g, c.b].every(Number.isFinite)) return;
      (vl.uniforms.mauHapThu.value as THREE.Color).copy(c);
    },
    canhDoi() { canChup = true; },
    truocVe(mesh) {
      if (!mesh.visible || !mesh.parent) return false;
      mesh.updateWorldMatrix(true, false);
      // Nhân đôi: đá hay máy quay vừa đổi so với khung trước → một tia (đang xoay, đỡ tốn) và xin thêm một khung;
      // khung đó thấy đứng yên thì bật nhân đôi cho chính nó. Sau đó không xin thêm (đứng yên: không vẽ lại).
      if (lechDoi > 0 && mucHa < 1) {
        nc.may.updateMatrixWorld();
        const doiDa = khac(cuDa, mesh.matrixWorld.elements);
        const dong = khac(cuMay, nc.may.matrixWorld.elements) || doiDa;
        if (dong) {
          datDoi(false);
          nc.yeuCauVe(); // khung kế: nếu đã dừng thì vẽ có nhân đôi (đúng một khung thêm)
        } else {
          datDoi(true); // áp ngay cho khung đang chuẩn bị vẽ
        }
      }
      mesh.matrixWorld.decompose(_p, _q, _s);
      const tl = _s.x;
      // Đá còn đang chạy (chuyển cảnh): chờ tới khi đứng yên một khung rồi mới chụp.
      const dungYen = _p.distanceToSquared(viTriTruoc) < 1e-10 && Math.abs(tl - tiLeTruoc) < 1e-6;
      viTriTruoc.copy(_p);
      tiLeTruoc = tl;
      const choKhac = _p.distanceToSquared(viTriChup) > 1e-8 || Math.abs(tl - tiLeChup) > 1e-5;
      if (!(canChup || choKhac)) return false;
      if (!dungYen) { nc.yeuCauVe(); return false; } // thêm một khung để thấy đá đã dừng
      canChup = false;
      viTriChup.copy(_p);
      tiLeChup = tl;
      // near = bán kính đá (thế giới): không chụp chính viên đá, bao thể, điểm loé, nắp độ sâu bên trong nó.
      const gan = banKinh * tl * 1.08;
      for (const c of mayCube.children as THREE.PerspectiveCamera[]) {
        c.near = Math.max(0.01, gan);
        c.updateProjectionMatrix();
      }
      mayCube.position.copy(_p);
      mayCube.updateMatrixWorld(true);
      // Ẩn chính viên đá (và con của nó: nắp, điểm loé, lượt phân cực) khi chụp: shader đang đọc texture này.
      // Không vẽ lại shadow map 6 lần (bóng đã có từ khung trước); HUD đếm cả 6 lượt vào khung này.
      const r = nc.renderer;
      const hien = mesh.visible, bong = r.shadowMap.autoUpdate, tuXoa = r.info.autoReset, xoa = r.autoClear;
      mesh.visible = false;
      r.shadowMap.autoUpdate = false;
      r.info.autoReset = false;
      r.autoClear = true;
      try {
        mayCube.update(r, nc.canh);
      } finally {
        mesh.visible = hien;
        r.shadowMap.autoUpdate = bong;
        r.info.autoReset = tuXoa;
        r.autoClear = xoa;
      }
      vl.uniforms.uCoCanh.value = 1;
      return true;
    },
    dispose() {
      vl.dispose();
      bvh.dispose();
      hinh.dispose();
      // Cube RT chưa chụp lần nào: three có thể chưa dựng framebuffer, deallocateRenderTarget đọc undefined[0]
      // (thấy khi rời trang kính lúp Xưởng). Lỗi dọn này không được chặn phần dọn còn lại của cảnh.
      try { rtCanh.dispose(); } catch { /* RT chưa dựng: không có gì để trả */ }
    },
  };

  // Biên dịch thử trước khi giao: lỗi (GPU không hỗ trợ usampler/vòng lặp) thì trả null để dùng MeshPhysical.
  // Đèn, bóng lấy từ cảnh thật (v2 3D-Đ2): khoá chương trình của three gồm số đèn, số bóng kể cả với ShaderMaterial,
  // biên dịch trong cảnh trống ra một chương trình không bao giờ dùng, còn lần vẽ thật lại biên dịch đồng bộ.
  const thu = new THREE.Scene();
  thu.environment = env;
  const m = new THREE.Mesh(khoi.hinh, vl);
  thu.add(m);
  try {
    await nc.renderer.compileAsync(thu, nc.may, nc.canh);
    const ct = (nc.renderer.properties.get(vl) as { currentProgram?: { diagnostics?: { runnable: boolean } } }).currentProgram;
    if (ct?.diagnostics && !ct.diagnostics.runnable) throw new Error('shader khúc xạ không biên dịch được');
  } catch (e) {
    thu.remove(m);
    kq.dispose();
    throw e;
  }
  thu.remove(m);
  return kq;
}

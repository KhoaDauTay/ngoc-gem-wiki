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
import * as THREE from 'three';
import { MeshBVH, MeshBVHUniformStruct, BVHShaderGLSL } from 'three-mesh-bvh';
import type { KhoiDa, NguCanh, ThongSoDa } from '../hop-dong';
import { dispersionTuBG } from './tan-sac';

/** Cự ly hấp thụ (đơn vị cục bộ của đá: đường kính viên ≈ 2). */
const CU_LY_HAP_THU = 2.4;
/** Quãng tối thiểu (tia sát gờ, giác mỏng) để mọi chỗ trên đá vẫn có màu. */
const QUANG_TOI_THIEU = 0.6;
/** Kênh lớn nhất của màu hấp thụ sau khi kéo sáng, và phần giữ lại của màu gốc. */
const KENH_MAX = 0.92;
const GIU_GOC = 0.2;
/** environmentIntensity "bình thường" của bàn (moi-truong.ts CUONG_DO_MT.ban): lều sáng dịu đi theo tỉ lệ này. */
const MT_CHUAN = 0.95;
/** Độ sáng môi trường nhân thêm (vật liệu MeshPhysical cũ dùng envMapIntensity 2,4 cho đá trong). */
const HE_SANG = 2.2;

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
#include <cube_uv_reflection_fragment>
${BVHShaderGLSL.bvh_struct_definitions}
${BVHShaderGLSL.common_functions}
${BVHShaderGLSL.bvh_ray_functions}

uniform BVH bvh;
uniform sampler2D envMap;
uniform float ior;
uniform float sacSai;
uniform float sangMT;
uniform float cuLy;
uniform float heMT;
uniform vec3 mauHapThu;
uniform mat4 maTran;
uniform mat4 maTranNguoc;
varying vec3 vViTri;
varying vec3 vPhap;

vec3 moiTruong( vec3 d ) { return textureCubeUV( envMap, d, 0.0 ).rgb; }
// Nén đỉnh giữ sắc độ: c / (1 + max(c)/k), giá trị nhỏ gần như giữ nguyên, đèn chói không vượt k.
vec3 nenDinh( vec3 c, float k ) { return c / ( 1.0 + max( max( c.r, c.g ), c.b ) / k ); }
// Ánh sáng tia ló "thấy": lều sáng (trần sáng, ngang vừa, dưới tối, nên các giác sáng tối xen nhau) + đèn PMREM đã nén.
vec3 lePhong( vec3 d ) {
  float tren = smoothstep( -0.25, 0.75, d.y );
  vec3 leu = mix( vec3( 0.045, 0.042, 0.04 ), vec3( 0.92, 0.89, 0.85 ), tren );
  return leu * heMT + nenDinh( moiTruong( d ) * sangMT, 2.5 );
}

// Tia vào đá tại vViTri, nảy trong đá tối đa SO_NAY lần (phản xạ toàn phần), trả hướng ra (thế giới) và quãng đi.
vec3 diXuyen( vec3 rd, vec3 n, float eta, out float quang ) {
  vec3 d = refract( rd, n, 1.0 / eta );
  vec3 o = ( maTranNguoc * vec4( vViTri, 1.0 ) ).xyz;
  d = normalize( ( maTranNguoc * vec4( d, 0.0 ) ).xyz );
  o += d * 0.001;
  quang = 0.0;
  for ( int i = 0; i < SO_NAY; i ++ ) {
    uvec4 fi = uvec4( 0u );
    vec3 fn = vec3( 0.0, 0.0, 1.0 );
    vec3 bc = vec3( 0.0 );
    float side = 1.0;
    float dist = 0.0;
    if ( ! bvhIntersectFirstHit( bvh, o, d, fi, fn, bc, side, dist ) ) break;
    quang += dist;
    vec3 p = o + d * dist;
    vec3 ra = refract( d, fn, eta );
    if ( dot( ra, ra ) > 0.0 ) { d = ra; break; }
    d = reflect( d, fn );
    o = p + d * 0.001;
  }
  return normalize( ( maTran * vec4( d, 0.0 ) ).xyz );
}

void main() {
  vec3 n = normalize( vPhap );
  vec3 rd = normalize( vViTri - cameraPosition );
  if ( dot( n, rd ) > 0.0 ) n = - n;
  float q = 0.0;
  vec3 mau;
  #ifdef SAC_SAI
    float qr, qb;
    vec3 dR = diXuyen( rd, n, max( ior * ( 1.0 - sacSai ), 1.0 ), qr );
    vec3 dG = diXuyen( rd, n, max( ior, 1.0 ), q );
    vec3 dB = diXuyen( rd, n, max( ior * ( 1.0 + sacSai ), 1.0 ), qb );
    mau = vec3( lePhong( dR ).r, lePhong( dG ).g, lePhong( dB ).b );
  #else
    vec3 dG = diXuyen( rd, n, max( ior, 1.0 ), q );
    mau = lePhong( dG );
  #endif
  // Hấp thụ Beer–Lambert: màu đá = mauHapThu^(quãng / cự ly).
  mau *= pow( max( mauHapThu, vec3( 0.002 ) ), vec3( max( q, QUANG_MIN ) / cuLy ) );
  // Phản xạ mặt ngoài (Fresnel–Schlick).
  float f0 = pow( ( ior - 1.0 ) / ( ior + 1.0 ), 2.0 );
  float c = clamp( dot( - rd, n ), 0.0, 1.0 );
  float F = f0 + ( 1.0 - f0 ) * pow( 1.0 - c, 5.0 );
  vec3 phanXa = nenDinh( moiTruong( reflect( rd, n ) ) * sangMT, 1.6 );
  gl_FragColor = vec4( mau * ( 1.0 - F ) + phanXa * F, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * Màu hấp thụ (tuyến tính) từ màu nhận diện: kéo về kênh lớn nhất = KENH_MAX, giữ GIU_GOC độ sẫm gốc.
 * Ruby #B3203A: (0,45; 0,014; 0,042) → (0,83; 0,026; 0,078); goshenite gần trắng giữ gần trong.
 */
export function mauHapThu(hex: string): THREE.Color {
  const c = new THREE.Color(hex); // ColorManagement: giá trị tuyến tính
  const m = Math.max(c.r, c.g, c.b, 1e-4);
  const k = KENH_MAX / m;
  return new THREE.Color(
    c.r + (c.r * k - c.r) * (1 - GIU_GOC),
    c.g + (c.g * k - c.g) * (1 - GIU_GOC),
    c.b + (c.b * k - c.b) * (1 - GIU_GOC),
  );
}

/** Kích thước cube UV của texture PMREM (cùng công thức WebGLProgram.generateCubeUVSize của three r181). */
function dinhNghiaCubeUV(t: THREE.Texture): Record<string, string> | null {
  const h = (t.image as { height?: number } | undefined)?.height;
  if (t.mapping !== THREE.CubeUVReflectionMapping || !h) return null;
  const maxMip = Math.log2(h) - 2;
  return {
    ENVMAP_TYPE_CUBE_UV: '',
    CUBEUV_TEXEL_WIDTH: String(1 / (3 * Math.max(2 ** maxMip, 7 * 16))),
    CUBEUV_TEXEL_HEIGHT: String(1 / h),
    CUBEUV_MAX_MIP: maxMip.toFixed(1),
  };
}

/**
 * Shader khúc xạ BVH cho viên đá, hoặc null khi không dùng được (không phải bậc Cao, cảnh chưa có môi trường PMREM,
 * lỗi biên dịch). Vật liệu tự cập nhật ma trận và môi trường trong onBeforeRender; dispose() dọn cả BVH.
 */
export async function taoKhucXa(nc: NguCanh, khoi: KhoiDa, ts: ThongSoDa): Promise<THREE.ShaderMaterial | null> {
  if (nc.bac !== 'cao') return null;
  const env = nc.canh.environment;
  const cube = env ? dinhNghiaCubeUV(env) : null;
  if (!env || !cube) return null;

  // BVH dựng trên bản sao (MeshBVH sắp lại chỉ số tam giác; không đụng hình của mesh đang vẽ).
  const hinh = khoi.hinh.clone();
  for (const ten of Object.keys(hinh.attributes)) if (ten !== 'position' && ten !== 'normal') hinh.deleteAttribute(ten);
  const cauTruc = new MeshBVH(hinh, { maxLeafSize: 4 });
  const bvh = new MeshBVHUniformStruct();
  bvh.updateFrom(cauTruc);

  const iorThat = ts.ior ?? 1.55;
  const sacSai = dispersionTuBG(ts.tanSac, iorThat) * 0.02;
  const mau = mauHapThu(ts.mau);
  const defines: Record<string, string | number> = {
    ...cube, SO_NAY: 5, BVH_STACK_DEPTH: 24, QUANG_MIN: QUANG_TOI_THIEU.toFixed(2),
  };
  if (sacSai > 0) defines.SAC_SAI = '';

  const vl = new THREE.ShaderMaterial({
    vertexShader: DINH,
    fragmentShader: MANH,
    defines,
    uniforms: {
      bvh: { value: bvh },
      envMap: { value: env },
      ior: { value: Math.max(1.0, iorThat) },
      sacSai: { value: sacSai },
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
  const huyGoc = vl.dispose.bind(vl);
  vl.dispose = () => {
    huyGoc();
    bvh.dispose();
    hinh.dispose();
  };

  // Biên dịch thử trước khi giao: lỗi (GPU không hỗ trợ usampler/vòng lặp) thì trả null để dùng MeshPhysical.
  const thu = new THREE.Scene();
  thu.environment = env;
  const m = new THREE.Mesh(khoi.hinh, vl);
  thu.add(m);
  try {
    await nc.renderer.compileAsync(thu, nc.may);
    const ct = (nc.renderer.properties.get(vl) as { currentProgram?: { diagnostics?: { runnable: boolean } } }).currentProgram;
    if (ct?.diagnostics && !ct.diagnostics.runnable) throw new Error('shader khúc xạ không biên dịch được');
  } catch (e) {
    thu.remove(m);
    vl.dispose();
    throw e;
  }
  thu.remove(m);
  return vl;
}

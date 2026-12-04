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
import * as THREE from 'three';
import { MeshBVH, MeshBVHUniformStruct, BVHShaderGLSL } from 'three-mesh-bvh';
import type { KhoiDa, NguCanh, ThongSoDa } from '../hop-dong';
import { dispersionTuBG } from './tan-sac';

/** Cự ly hấp thụ (đơn vị cục bộ của đá: đường kính viên ≈ 2). */
const CU_LY_HAP_THU = 2.0;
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
uniform vec3 mauHapThu;
uniform mat4 maTran;
uniform mat4 maTranNguoc;
varying vec3 vViTri;
varying vec3 vPhap;

vec3 moiTruong( vec3 d ) { return textureCubeUV( envMap, d, 0.0 ).rgb; }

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
    mau = vec3( moiTruong( dR ).r, moiTruong( dG ).g, moiTruong( dB ).b );
  #else
    vec3 dG = diXuyen( rd, n, max( ior, 1.0 ), q );
    mau = moiTruong( dG );
  #endif
  // Hấp thụ Beer–Lambert: màu đá = mauHapThu^(quãng / cự ly).
  mau *= pow( max( mauHapThu, vec3( 0.002 ) ), vec3( q / cuLy ) );
  // Phản xạ mặt ngoài (Fresnel–Schlick).
  float f0 = pow( ( ior - 1.0 ) / ( ior + 1.0 ), 2.0 );
  float c = clamp( dot( - rd, n ), 0.0, 1.0 );
  float F = f0 + ( 1.0 - f0 ) * pow( 1.0 - c, 5.0 );
  vec3 phanXa = moiTruong( reflect( rd, n ) );
  gl_FragColor = vec4( ( mau * ( 1.0 - F ) + phanXa * F ) * sangMT, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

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
  const mau = new THREE.Color(ts.mau); // ColorManagement: giá trị tuyến tính
  const defines: Record<string, string | number> = { ...cube, SO_NAY: 3, BVH_STACK_DEPTH: 24 };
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

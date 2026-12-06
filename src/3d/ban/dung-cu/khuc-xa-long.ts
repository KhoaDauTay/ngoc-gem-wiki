// Khúc xạ qua chất lỏng nặng (đợt hiệu ứng 3D, mục 3.7; A7, Đợt 2). Chỉ chạy ở chế độ 'chat-long', bậc Cao và Vừa.
//
// Cách làm (như Reflector của three): ngay trước khi thân chất lỏng được vẽ bằng máy quay chính, vẽ lớp "phía sau
// mặt chất lỏng" (viên đá đang ở trong lọ + khay) vào một render target nhỏ (Cao ½, Vừa ¼ khung), nền trong suốt.
// Thân chất lỏng và mặt thoáng (MeshPhysicalMaterial của chat-long.ts) đọc RT đó tại toạ độ màn hình lệch theo tia
// khúc xạ:  lệch = (refract(I, N, 1/n) − I).xy × quãng tới tâm cột, chiếu ra màn hình. Mặt trụ cho N ngang → ảnh đá
// giãn theo bề ngang (thấu kính trụ); mặt thoáng có gợn cho N lắc → ảnh dưới mặt gãy theo gợn.
// Chỗ RT có đá (alpha) thì thân chất lỏng thay ảnh thẳng của đá bằng ảnh khúc xạ (che luôn ảnh thẳng vì ảnh trụ luôn
// rộng hơn); chỗ RT trống giữ y như trước (trong suốt, thấy bàn phía sau). Bậc Cao thêm hấp thụ Beer–Lambert theo
// dây cung qua trụ (≈ 2R·N·V); bậc Vừa bỏ hấp thụ. Bậc Thấp: không RT, chất lỏng trong suốt như V15.
//
// Chiết suất chất lỏng (quyết định 9): bài kiem-dinh-4-ty-trong chưa có số kèm nguồn, nên dùng một mức chung
// MUC_KHUC_XA_MINH_HOA cho mọi lọ và giao diện ghi "minh hoạ" (khucXaMinhHoa). Có số trong dữ liệu (chatLong[].chietSuat,
// A1) thì dùng số đó. Màu hấp thụ lấy từ MAU_LONG_MINH_HOA (gần không màu): không có hiệu ứng "đá tan biến".
//
// RT chỉ vẽ khi: bật (chat-long.ts bật ở 'dang-dung', bậc ≠ Thấp), có đá trong cột chất lỏng, và đang vẽ bằng nc.may
// (máy quay khác, lượt bóng: bỏ qua). Máy quay RT là bản sao riêng (lượt transmission của three tạo RT theo id máy
// quay: dùng máy riêng để không đổi cỡ RT transmission của máy chính mỗi khung). Lượt RT: không cập nhật shadow map,
// không xoá bộ đếm info (HUD đếm cả lượt này), không vẽ nền cảnh.
// Draw call lượt RT: đá (1–3, theo mẫu) + khay 1. Không cấp phát trong vòng vẽ.
//
// Cuối file: công thức mặt thoáng (khum, gợn) của chat-long.ts, bản JS doCaoMat và bản GLSL GLSL_MAT cùng một công
// thức (test so pháp tuyến giải tích với sai phân); để ở đây cho test node chạy không cần dựng cảnh.
import * as THREE from 'three';
import type { Bac, NguCanh } from '../../hop-dong';

/** Lớp (Layers) của lượt RT: đá trong lọ, khay, mọi đèn. Máy quay chính không bật lớp này. */
export const LOP_KHUC_XA_LONG = 6;
/**
 * Chiết suất chất lỏng khi dữ liệu chưa có số kèm nguồn (quyết định 9): quy ước trình bày, CHỈ để ảnh đá trong lọ
 * lệch thấy được; không phải số đo, không ghi sổ, giao diện ghi "minh hoạ".
 */
export const MUC_KHUC_XA_MINH_HOA = 1.5;
/** Tỉ lệ RT so với khung đang vẽ. */
export const TI_LE_RT_KXL: Record<Bac, number> = { cao: 0.5, vua: 0.25, thap: 0 };

export type UniformKxl = {
  uKxl: { value: THREE.Texture | null };
  uKxlBat: { value: number };
  /** 1 / cỡ khung đang vẽ (px). */
  uKxlNghich: { value: THREE.Vector2 };
  /** projectionMatrix[0][0], [1][1]. */
  uKxlChieu: { value: THREE.Vector2 };
  /** 1/n (không khí → chất lỏng). */
  uKxlEta: { value: number };
  /** Bán kính trong của lọ (đơn vị thế giới): quãng tới tâm cột ở thân = R·N·V. */
  uKxlBanKinh: { value: number };
  /** Độ sâu ảnh dưới mặt thoáng (đơn vị thế giới) dùng cho mặt. */
  uKxlSauMat: { value: number };
  /** Hệ số hấp thụ (1/đơn vị thế giới, tuyến tính); 0 ở bậc Vừa. */
  uKxlHapThu: { value: THREE.Vector3 };
};

export type KhucXaLong = {
  u: UniformKxl;
  /** Chèn khúc xạ vào shader MeshPhysical (gọi trong onBeforeCompile). mat = true: mặt thoáng (độ sâu cố định). */
  chen(s: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }, mat: boolean): void;
  /** Gắn lượt RT vào onBeforeRender của thân chất lỏng (mesh vẽ trước mặt thoáng). */
  ganLuot(than: THREE.Mesh): void;
  /** Viên đá đang ở trong lọ (null = không có). */
  datDa(da: THREE.Object3D | null): void;
  /** Bật/tắt (dang-dung). Bậc Thấp luôn tắt. */
  datBat(bat: boolean): void;
  /** Chiết suất chất lỏng của lọ đang chứa đá; null = minh hoạ. */
  datChietSuat(n: number | null): void;
  /** Hàm kiểm "đá có đang trong cột chất lỏng" (toạ độ thế giới của tâm đá); chat-long.ts cung cấp. */
  datKiemTrong(f: ((tamDa: THREE.Vector3) => boolean) | null): void;
  /** Cỡ thế giới: bán kính trong và độ sâu ảnh dưới mặt (đã nhân tỉ lệ nhóm). */
  datCo(banKinh: number, sauMat: number): void;
  /** true khi lượt RT vừa chạy ở khung trước (cho HUD/test). */
  dangVe(): boolean;
  /** Biên dịch sẵn biến thể shader của đá khi vẽ vào RT (Vừa: khác biến thể vẽ thẳng ra canvas). */
  chuanBi(): void;
  doiBac(b: Bac): void;
  huy(): void;
};

/** Hấp thụ theo màu chất lỏng: σ = −ln(màu tuyến tính) / quãng chuẩn (màu là màu thấy qua quãng chuẩn). */
export function hapThuTuMau(mau: THREE.Color, quangChuan: number, out: THREE.Vector3): THREE.Vector3 {
  const s = (c: number) => -Math.log(Math.min(1, Math.max(1e-3, c))) / Math.max(1e-6, quangChuan);
  return out.set(s(mau.r), s(mau.g), s(mau.b));
}

/**
 * Bản JS của độ lệch ảnh (cho test): điểm trên mặt trụ có pháp tuyến n (view space, đơn vị), hướng tới máy quay v
 * (đơn vị), quãng s → độ lệch (view space, đơn vị thế giới) mà ảnh bị kéo về. Trả [dx, dy].
 */
export function lechKhucXa(n: [number, number, number], v: [number, number, number], eta: number, s: number): [number, number] {
  const I = [-v[0], -v[1], -v[2]];
  const ndi = n[0] * I[0] + n[1] * I[1] + n[2] * I[2];
  const k = 1 - eta * eta * (1 - ndi * ndi);
  if (k < 0) return [0, 0];
  const a = eta * ndi + Math.sqrt(k);
  const R = [eta * I[0] - a * n[0], eta * I[1] - a * n[1]];
  return [(R[0] - I[0]) * s, (R[1] - I[1]) * s];
}

const GLSL_UNIFORM = /* glsl */ `
uniform sampler2D uKxl;
uniform float uKxlBat;
uniform vec2 uKxlNghich;
uniform vec2 uKxlChieu;
uniform float uKxlEta;
uniform float uKxlBanKinh;
uniform float uKxlSauMat;
uniform vec3 uKxlHapThu;
// NaN/Inf ở một điểm ảnh bị bloom (bậc Cao) lan ra cả khung thành màn hình đen: lọc trước khi trộn. So bit mũ (toàn 1 =
// NaN/Inf) như GLSL_LOC_NAN (hau-ky-thuan.ts): isnan/isinf có thể bị HLSL của ANGLE (Windows) bỏ khi tối ưu.
vec4 kxSach( vec4 c ) {
  bvec4 hong = equal( floatBitsToUint( c ) & uvec4( 0x7f800000u ), uvec4( 0x7f800000u ) );
  return any( hong ) ? vec4( 0.0 ) : clamp( c, vec4( 0.0 ), vec4( 64.0, 64.0, 64.0, 1.0 ) );
}
`;

const glslKhucXa = (mat: boolean) => /* glsl */ `
if ( uKxlBat > 0.5 ) {
  vec3 kxV = normalize( vViewPosition );
  vec3 kxI = - kxV;
  vec3 kxN = normalize( normal );
  vec3 kxR = refract( kxI, kxN, uKxlEta );
  if ( dot( kxR, kxR ) < 1e-6 ) kxR = kxI;
  float kxS = ${mat ? 'uKxlSauMat' : 'uKxlBanKinh * clamp( dot( kxN, kxV ), 0.0, 1.0 )'};
  vec2 kxUv = gl_FragCoord.xy * uKxlNghich + 0.5 * uKxlChieu * ( kxR.xy - kxI.xy ) * kxS / max( vViewPosition.z, 1e-3 );
  vec4 kxA = kxSach( texture2D( uKxl, clamp( kxUv, vec2( 0.001 ), vec2( 0.999 ) ) ) );
  vec3 kxT = exp( - uKxlHapThu * 2.0 * kxS );
  float kxM = clamp( kxA.a, 0.0, 1.0 );
  // Phần đi vào chất lỏng = 1 − Fresnel (Schlick, F0 0,04): nhìn xiên mặt thoáng thì phản chiếu môi trường trội hơn.
  float kxF = 0.04 + 0.96 * pow( clamp( 1.0 - dot( kxN, kxV ), 0.0, 1.0 ), 5.0 );
  vec3 kxSau = outgoingLight * diffuseColor.a + kxA.rgb * kxT * ( 1.0 - diffuseColor.a ) * ( 1.0 - kxF );
  vec4 kxKq = kxSach( vec4( mix( outgoingLight, kxSau, kxM ), mix( diffuseColor.a, 1.0, kxM ) ) );
  outgoingLight = kxKq.rgb;
  diffuseColor.a = kxKq.a;
}
#include <opaque_fragment>`;

const _v2 = new THREE.Vector2();
const _tam = new THREE.Vector3();

export function taoKhucXaLong(nc: NguCanh, mauLong: THREE.Color): KhucXaLong {
  let bac: Bac = nc.bac;
  let bat = false;
  let da: THREE.Object3D | null = null;
  let kiemTrong: ((tamDa: THREE.Vector3) => boolean) | null = null;
  let vuaVe = false;
  let rt: THREE.WebGLRenderTarget | null = null;
  const sigmaGoc = new THREE.Vector3();
  let banKinh = 0.36;

  const u: UniformKxl = {
    uKxl: { value: null },
    uKxlBat: { value: 0 },
    uKxlNghich: { value: new THREE.Vector2(1, 1) },
    uKxlChieu: { value: new THREE.Vector2(1, 1) },
    uKxlEta: { value: 1 / MUC_KHUC_XA_MINH_HOA },
    uKxlBanKinh: { value: 0.36 },
    uKxlSauMat: { value: 0.3 },
    uKxlHapThu: { value: new THREE.Vector3() },
  };

  const apHapThu = () => {
    // Màu chất lỏng là màu thấy qua cả đường kính lọ.
    hapThuTuMau(mauLong, 2 * banKinh, sigmaGoc);
    u.uKxlHapThu.value.copy(sigmaGoc).multiplyScalar(bac === 'cao' ? 1 : 0);
  };
  apHapThu();

  const kieuRt = () => {
    const ex = nc.renderer.extensions;
    return ex.has('EXT_color_buffer_float') || ex.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  };
  const layRt = () => {
    if (!rt) {
      rt = new THREE.WebGLRenderTarget(4, 4, {
        type: kieuRt(), depthBuffer: true, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false,
      });
      u.uKxl.value = rt.texture;
    }
    return rt;
  };

  const may = new THREE.PerspectiveCamera();
  may.matrixAutoUpdate = false;
  may.matrixWorldAutoUpdate = false;
  may.layers.set(LOP_KHUC_XA_LONG);

  // Bật lớp cho đá (mọi con) và mọi đèn trong cảnh (cùng số đèn với lượt chính → cùng chương trình shader).
  const batLop = (o: THREE.Object3D) => { o.layers.enable(LOP_KHUC_XA_LONG); };
  const batLopDen = (o: THREE.Object3D) => { if ((o as THREE.Light).isLight) o.layers.enable(LOP_KHUC_XA_LONG); };

  const luu = { mau: new THREE.Color(), alpha: 1, autoClear: true, bong: true, tuXoa: true, nen: null as THREE.Scene['background'] };

  function veRt(renderer: THREE.WebGLRenderer, canh: THREE.Scene, camera: THREE.Camera) {
    vuaVe = false;
    u.uKxlBat.value = 0;
    if (!bat || bac === 'thap' || !da || camera !== nc.may) return;
    da.getWorldPosition(_tam);
    if (kiemTrong && !kiemTrong(_tam)) return;
    const dich = renderer.getRenderTarget();
    if (dich) _v2.set(dich.width, dich.height);
    else renderer.getDrawingBufferSize(_v2);
    const k = TI_LE_RT_KXL[bac];
    const w = Math.max(1, Math.ceil(_v2.x * k)), h = Math.max(1, Math.ceil(_v2.y * k));
    const r = layRt();
    if (r.width !== w || r.height !== h) r.setSize(w, h);
    u.uKxlNghich.value.set(1 / _v2.x, 1 / _v2.y);
    const P = (camera as THREE.PerspectiveCamera).projectionMatrix.elements;
    u.uKxlChieu.value.set(P[0]!, P[5]!);
    may.matrixWorld.copy(camera.matrixWorld);
    may.matrixWorldInverse.copy(camera.matrixWorldInverse);
    may.projectionMatrix.copy((camera as THREE.PerspectiveCamera).projectionMatrix);
    may.projectionMatrixInverse.copy((camera as THREE.PerspectiveCamera).projectionMatrixInverse);
    da.traverse(batLop);
    canh.traverse(batLopDen);

    luu.autoClear = renderer.autoClear;
    renderer.getClearColor(luu.mau);
    luu.alpha = renderer.getClearAlpha();
    luu.bong = renderer.shadowMap.autoUpdate;
    luu.tuXoa = renderer.info.autoReset;
    luu.nen = canh.background;
    canh.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.info.autoReset = false;
    renderer.autoClear = false;
    renderer.setRenderTarget(r);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, false);
    renderer.render(canh, may);
    renderer.setRenderTarget(dich);
    canh.background = luu.nen;
    renderer.setClearColor(luu.mau, luu.alpha);
    renderer.autoClear = luu.autoClear;
    renderer.shadowMap.autoUpdate = luu.bong;
    renderer.info.autoReset = luu.tuXoa;
    u.uKxlBat.value = 1;
    vuaVe = true;
  }

  return {
    u,
    chen(s, mat) {
      Object.assign(s.uniforms, u);
      s.fragmentShader = GLSL_UNIFORM + s.fragmentShader.replace('#include <opaque_fragment>', glslKhucXa(mat));
    },
    ganLuot(than) {
      than.onBeforeRender = (renderer, canh, camera) => veRt(renderer, canh, camera);
    },
    datDa(d) { da = d; },
    datBat(b) {
      bat = b && bac !== 'thap';
      if (!bat) u.uKxlBat.value = 0;
    },
    datChietSuat(n) {
      const ri = n != null && Number.isFinite(n) && n > 1 ? n : MUC_KHUC_XA_MINH_HOA;
      u.uKxlEta.value = 1 / ri;
    },
    datKiemTrong(f) { kiemTrong = f; },
    datCo(r, sauMat) {
      banKinh = r;
      u.uKxlBanKinh.value = r;
      u.uKxlSauMat.value = sauMat;
      apHapThu();
    },
    dangVe: () => vuaVe,
    chuanBi() {
      if (bac === 'thap' || !da) return;
      const renderer = nc.renderer;
      const cu = renderer.getRenderTarget();
      try {
        may.matrixWorld.copy(nc.may.matrixWorld);
        may.matrixWorldInverse.copy(nc.may.matrixWorldInverse);
        may.projectionMatrix.copy(nc.may.projectionMatrix);
        da.traverse(batLop);
        nc.canh.traverse(batLopDen);
        renderer.setRenderTarget(layRt());
        // Chỉ vật liệu của đá (đèn lấy từ cảnh): không biên dịch thừa mọi vật liệu của bàn cho RT.
        renderer.compile(da, may, nc.canh);
      } catch { /* biên dịch trước là tối ưu, lỗi thì lần vẽ đầu tự biên dịch */ }
      renderer.setRenderTarget(cu);
    },
    doiBac(b) {
      bac = b;
      if (b === 'thap') {
        bat = false;
        u.uKxlBat.value = 0;
        rt?.dispose();
        rt = null;
        u.uKxl.value = null;
      }
      apHapThu();
    },
    huy() {
      rt?.dispose();
      rt = null;
      u.uKxl.value = null;
      da = null;
    },
  };
}

// ---------- Mặt thoáng: khum và gợn (chat-long.ts dùng; hàm thuần + GLSL cùng một công thức) ----------

/** Mặt khum (quy ước trình bày): độ cao mép H và bề rộng λ (đơn vị cục bộ, cột cao 0,81). */
export const KHUM = { cao: 0.018, rong: 0.022 } as const;
/**
 * Gợn (quy ước trình bày, quyết định 8): vận tốc lan c, bước sóng, bề rộng gói sóng, hằng thời gian tắt, khoảng tắt
 * theo khoảng cách (1/√(1 + d/d0)), thời gian sống (s), biên độ lúc đá chạm mặt.
 */
export const GON = { c: 0.75, buocSong: 0.11, rong: 0.07, tat: 0.4, d0: 0.05, song: 1.2, bienDo: 0.012 } as const;
export const SO_NGUON_GON = 3;

/**
 * Độ cao mặt và đạo hàm tại (x, z) cục bộ của dãy lọ: [h, ∂h/∂x, ∂h/∂z]. Bản JS của GLSL_MAT (cho test).
 * nguon: [x, z, t0, A] (A ≤ 0 = trống).
 */
export function doCaoMat(
  x: number, z: number, t: number, nguon: readonly (readonly [number, number, number, number])[],
  o: { x0: number; khoang: number; r: number; gon: boolean },
): [number, number, number] {
  const iLo = Math.floor((x - o.x0) / o.khoang + 0.5);
  const cx = o.x0 + iLo * o.khoang;
  const dx = x - cx, dz = z;
  const r = Math.hypot(dx, dz);
  const hx = r > 1e-5 ? dx / r : 0, hz = r > 1e-5 ? dz / r : 0;
  const e = Math.exp(-Math.max(o.r - r, 0) / KHUM.rong);
  const kq: [number, number, number] = [KHUM.cao * e, (KHUM.cao / KHUM.rong) * e * hx, (KHUM.cao / KHUM.rong) * e * hz];
  if (!o.gon) return kq;
  const K = (2 * Math.PI) / GON.buocSong, W2 = GON.rong * GON.rong;
  for (const [sx, sz, t0, A0] of nguon) {
    const tau = t - t0;
    if (A0 <= 0 || tau < 0 || tau > GON.song || Math.abs(sx - cx) > 0.5 * o.khoang) continue;
    const ex = x - sx, ez = z - sz;
    const d = Math.hypot(ex, ez);
    const ux = d > 1e-5 ? ex / d : 0, uz = d > 1e-5 ? ez / d : 0;
    const u = d - GON.c * tau;
    const g = Math.exp(-(u * u) / W2), f = Math.cos(K * u);
    const A = A0 * Math.exp(-tau / GON.tat) / Math.sqrt(1 + d / GON.d0);
    const dA = A * (-0.5 / (GON.d0 + d));
    const dh = A * ((-2 * u / W2) * g * f - g * K * Math.sin(K * u)) + dA * g * f;
    kq[0] += A * g * f;
    kq[1] += dh * ux;
    kq[2] += dh * uz;
  }
  return kq;
}

export const GLSL_MAT = /* glsl */ `
uniform vec4 uGon[${SO_NGUON_GON}];
uniform float uT;
uniform float uGonBat;
uniform float uX0;
uniform float uKhoang;
uniform float uRTrong;
vec3 matDoc( vec2 p ) {
  float iLo = floor( ( p.x - uX0 ) / uKhoang + 0.5 );
  float cx = uX0 + iLo * uKhoang;
  vec2 dc = vec2( p.x - cx, p.y );
  float r = length( dc );
  vec2 hr = r > 1e-5 ? dc / r : vec2( 0.0 );
  float e = exp( - max( uRTrong - r, 0.0 ) / ${KHUM.rong.toFixed(4)} );
  vec3 kq = vec3( ${KHUM.cao.toFixed(4)} * e, ${(KHUM.cao / KHUM.rong).toFixed(4)} * e * hr );
  if ( uGonBat > 0.5 ) {
    const float K = ${((2 * Math.PI) / GON.buocSong).toFixed(4)};
    const float W2 = ${(GON.rong * GON.rong).toFixed(6)};
    for ( int i = 0; i < ${SO_NGUON_GON}; i ++ ) {
      vec4 s = uGon[ i ];
      float tau = uT - s.z;
      if ( s.w <= 0.0 || tau < 0.0 || tau > ${GON.song.toFixed(3)} || abs( s.x - cx ) > 0.5 * uKhoang ) continue;
      vec2 ds = p - s.xy;
      float d = length( ds );
      vec2 hd = d > 1e-5 ? ds / d : vec2( 0.0 );
      float u = d - ${GON.c.toFixed(4)} * tau;
      float g = exp( - u * u / W2 );
      float f = cos( K * u );
      float A = s.w * exp( - tau / ${GON.tat.toFixed(4)} ) / sqrt( 1.0 + d / ${GON.d0.toFixed(4)} );
      float dA = A * ( - 0.5 / ( ${GON.d0.toFixed(4)} + d ) );
      float dh = A * ( ( - 2.0 * u / W2 ) * g * f - g * K * sin( K * u ) ) + dA * g * f;
      kq.x += A * g * f;
      kq.yz += dh * hd;
    }
  }
  return kq;
}
`;


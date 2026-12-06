// Hậu kỳ. Đợt hiệu ứng 3D (kế hoạch mục 2, quyết định 1): CHỈ bậc Cao có composer.
// - Cao: RenderPass → [CoC, chỉ khi soi lúp] → UnrealBloomPass → OutputPass (Neutral tone mapping, sRGB; đặt ở
//   renderer.ts) → pass "hoàn thiện" (vignette + dither 1/255 + khung thị kính, không grain), vẽ ra màn hình. MSAA 4 mẫu
//   ở render target HalfFloat của composer. Pass hoàn thiện chạy SAU OutputPass nên vignette và dither tính trên giá trị
//   đã ra sRGB (dither đúng bậc 8 bit).
//   Bloom: ngưỡng 1,0, strength 0,35 (UV 0,8), radius 0,4: chỉ chỗ sáng hơn 1 mới loé.
// - Vừa, Thấp: không composer, renderer.render() thẳng ra canvas (canvas tạo với antialias: true ở renderer.ts),
//   tone mapping và sRGB trong shader vật liệu. Vignette bằng lớp phủ CSS (radial-gradient, cùng đường cong
//   smoothstep với shader) đặt ngay trên canvas; dither do vật liệu bàn (dithering: true, ban-go.ts). Không bloom:
//   quầng sáng ở Vừa/Thấp do sprite (diem-loe.ts, hieu-ung/index.ts).
// Vì vậy ở Vừa không có render target nào của hậu kỳ (ngân sách: ≤ 1 RT mỗi khung là RT transmission).
// Canvas có data-bac để CSS bám.
//
// Kính lúp (mục 3.3, chỉ bậc Cao; Vừa, Thấp: mặt nạ CSS .bt-kinh của ban-tham-dinh.css, bao thể tự nhoè theo lớp):
// - Độ sâu trường ảnh (datTieuDiem): pass CoC tự viết (không BokehPass, quyết định 2) ngay sau RenderPass, đọc
//   DepthTexture của render target composer (không vẽ thêm lượt độ sâu). Nhoè dual-Kawase: ½ rồi ¼ độ phân giải, lên lại
//   ½; lượt xuống đầu nhân màu với trọng số CoC (vùng nét ít lan sang nền nhoè, không quầng quanh đá). Ghép theo bán kính
//   CoC (hau-ky-thuan.ts). Chỉ chạy khi đang soi lúp: ngoài chế độ đó không RT nào của pass này được vẽ và bộ đệm độ sâu
//   MSAA không được giải (resolveDepthBuffer false).
// - Khung thị kính (datKhungKinh): gộp vào pass hoàn thiện (không thêm pass): méo thùng, quang sai màu, mặt nạ tròn viền
//   mềm khớp nền CSS .bt-kinh. Bật/tắt bằng uniform, không biên dịch lại. Khi shader đang vẽ khung, canvas có
//   data-khung-kinh để CSS bỏ nền .bt-kinh (khỏi tối hai lần).
// - chuanBi(): biên dịch sẵn chương trình của MỌI pass composer (CoC 4, bloom 8, OutputPass, hoàn thiện), song song
//   (KHR_parallel_shader_compile), tự gọi khi dựng composer: khung đầu ở bậc Cao và lần đầu mở kính lúp không phải
//   biên dịch đồng bộ. Mỗi chương trình biên dịch đúng đích vẽ lúc chạy (RT hay màn hình: khoá chương trình của three
//   gồm tone mapping và không gian màu đầu ra, khác nhau giữa hai đích).
//   Có composer thì bật datBienDichHaiDich (hieu-nang.ts): lời gọi compile của file khác với đích null biên dịch thêm
//   bản RT, đúng bản RenderPass dùng.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import type { Bac, NguCanh } from '../hop-dong';
import { COC, FS_HOAN_THIEN, VIGNETTE, vaLocNan } from './hau-ky-thuan';
import { datBienDichHaiDich } from '../hieu-nang';

/** Khung tròn của thị kính kính lúp, điểm ảnh CSS tính từ góc trên-trái canvas; r = closest-side của hộp .bt-kinh. */
export type KhungKinh = { x: number; y: number; r: number };
/**
 * Tiêu điểm kính lúp (toạ độ thế giới; đọc lại mỗi khung, bên gọi sửa vector tại chỗ được, nhớ yêu cầu vẽ).
 * net: điểm đang nét trong đá (theo núm lấy nét); tamDa, banKinhDa: tâm và bán kính viên đá.
 */
export type TieuDiem = { net: THREE.Vector3; tamDa: THREE.Vector3; banKinhDa: number };

export type HauKy = {
  ve(): void;
  doiCo(w: number, h: number, dpr: number): void;
  /** Đèn UV bật: bloom mạnh hơn để vầng phát quang toả ra (ngưỡng giữ 1,0). Chỉ có tác dụng ở bậc Cao. */
  datUv(bat: boolean): void;
  /**
   * Độ tối góc (0..1; mặc định VIGNETTE.thuong 0,25, khi đang dùng dụng cụ VIGNETTE.dungCu 0,4). Áp ngay (bên gọi tự
   * làm mượt nếu cần); cùng một giá trị cho shader (Cao) và lớp phủ CSS (Vừa, Thấp).
   */
  datVignette(doToi: number): void;
  /** Đổi bậc tại chỗ (Cao ↔ không composer). */
  doiBac(b: Bac): void;
  /** true khi đang vẽ qua composer (bậc Cao). */
  coComposer(): boolean;
  /**
   * Độ sâu trường ảnh của kính lúp (chỉ bậc Cao, bậc khác giữ lại để dùng khi lên Cao). null = tắt (rời kính lúp).
   */
  datTieuDiem(td: TieuDiem | null): void;
  /** Khung thị kính kính lúp (chỉ bậc Cao; Vừa, Thấp do CSS .bt-kinh). null = tắt. */
  datKhungKinh(k: KhungKinh | null): void;
  /** true khi khung thị kính đang do shader vẽ (bậc Cao và đã đặt khung). */
  veKhungKinh(): boolean;
  /** Biên dịch sẵn chương trình của mọi pass composer (bậc Cao; bậc khác trả ngay). Không ném lỗi. */
  chuanBi(): Promise<void>;
  huy(): void;
  /** Bloom của composer; null khi chưa có composer (Vừa, Thấp). */
  readonly bloom: UnrealBloomPass | null;
};

export const BLOOM = { nguong: 1, manh: 0.35, manhUv: 0.8, banKinh: 0.4 } as const;
export { VIGNETTE };
const MSAA_CAO = 4;

/** Bậc có composer (quyết định 1: chỉ Cao). */
export const coComposerO = (b: Bac): boolean => b === 'cao';

const f = (x: number) => x.toFixed(4);

/**
 * Vignette + dither + khung thị kính kính lúp, tính trên ảnh đã ra sRGB (sau OutputPass). Khung: uKhung = (x, y tính từ
 * góc dưới-trái, r) theo điểm ảnh thiết bị; uKhungBat 0/1 (uniform: bật/tắt không biên dịch lại). Shader mảnh ở
 * hau-ky-thuan.ts (FS_HOAN_THIEN, đã chặn NaN; toiKhungKinh, heSoMeo là bản JS để test).
 */
const HOAN_THIEN = {
  name: 'HoanThien',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    doToi: { value: VIGNETTE.thuong as number },
    banKinh: { value: VIGNETTE.banKinh as number },
    tiLe: { value: 1 },
    uKhung: { value: new THREE.Vector3(0, 0, 1) },
    uKhungBat: { value: 0 },
    uCo: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: FS_HOAN_THIEN,
};

// ---- Độ sâu trường ảnh (CoC) ----
const VS_QUAD = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Hàm CoC dùng chung của các shader (khớp banKinhCoC trong hau-ky-thuan.ts). */
const GLSL_COC = /* glsl */ `
  #include <packing>
  uniform sampler2D tDoSau;
  uniform vec2 uGanXa;
  uniform vec3 uNet; // zNet, zTam, banKinhDa (khoảng cách dương tới máy quay dọc trục nhìn)
  float zTai(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDoSau, uv).x, uGanXa.x, uGanXa.y); }
  float cocTai(vec2 uv) {
    float z = zTai(uv);
    float k = abs(1.0 - uNet.x / max(z, 1e-4));
    float r = clamp((k - ${f(COC.vungNet)}) * ${f(COC.heSo)}, 0.0, ${f(COC.muc[1])});
    if (abs(z - uNet.y) <= uNet.z) r = min(r, ${f(COC.tranTrongDa)});
    return r;
  }`;

/** Vá chặn NaN cho shader đọc ảnh cảnh (vaLocNan); không tìm thấy chỗ đọc thì báo một lần, giữ shader cũ. */
function locNan(fs: string, ten = 'CoC'): string {
  const { fs: moi, soCho } = vaLocNan(fs);
  if (!soCho) console.warn(`[hau-ky] không vá chặn NaN được shader ${ten}`);
  return moi;
}

const vlQuad = (name: string, uniforms: Record<string, THREE.IUniform>, fragmentShader: string) => new THREE.ShaderMaterial({
  name, uniforms, vertexShader: VS_QUAD, fragmentShader, depthTest: false, depthWrite: false,
});

/** Lượt xuống đầu (đủ → ½): dual-Kawase 5 mẫu, màu nhân trọng số CoC (premultiplied, a = tổng trọng số). */
const vlXuongDau = () => vlQuad('CocXuongDau', {
  tDiffuse: { value: null }, tDoSau: { value: null }, uGanXa: { value: new THREE.Vector2(0.05, 60) },
  uNet: { value: new THREE.Vector3(1, 1, 0) }, uNua: { value: new THREE.Vector2() },
}, locNan(/* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uNua;
  varying vec2 vUv;
  ${GLSL_COC}
  vec4 mau(vec2 uv, float he) {
    float w = he * clamp(cocTai(uv) / ${f(COC.muc[1])}, 0.04, 1.0);
    return vec4(texture2D(tDiffuse, uv).rgb * w, w);
  }
  void main() {
    vec4 s = mau(vUv, 4.0);
    s += mau(vUv - uNua, 1.0);
    s += mau(vUv + uNua, 1.0);
    s += mau(vUv + vec2(uNua.x, -uNua.y), 1.0);
    s += mau(vUv - vec2(uNua.x, -uNua.y), 1.0);
    gl_FragColor = s / 8.0;
  }`));

/** Lượt xuống (½ → ¼): dual-Kawase 5 mẫu trên màu đã nhân trọng số. */
const vlXuong = () => vlQuad('CocXuong', { tDiffuse: { value: null }, uNua: { value: new THREE.Vector2() } }, /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uNua;
  varying vec2 vUv;
  void main() {
    vec4 s = texture2D(tDiffuse, vUv) * 4.0;
    s += texture2D(tDiffuse, vUv - uNua);
    s += texture2D(tDiffuse, vUv + uNua);
    s += texture2D(tDiffuse, vUv + vec2(uNua.x, -uNua.y));
    s += texture2D(tDiffuse, vUv - vec2(uNua.x, -uNua.y));
    gl_FragColor = s / 8.0;
  }`);

/** Lượt lên (¼ → ½): dual-Kawase 8 mẫu. */
const vlLen = () => vlQuad('CocLen', { tDiffuse: { value: null }, uNua: { value: new THREE.Vector2() } }, /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uNua;
  varying vec2 vUv;
  void main() {
    vec4 s = texture2D(tDiffuse, vUv + vec2(-uNua.x * 2.0, 0.0));
    s += texture2D(tDiffuse, vUv + vec2(-uNua.x, uNua.y)) * 2.0;
    s += texture2D(tDiffuse, vUv + vec2(0.0, uNua.y * 2.0));
    s += texture2D(tDiffuse, vUv + vec2(uNua.x, uNua.y)) * 2.0;
    s += texture2D(tDiffuse, vUv + vec2(uNua.x * 2.0, 0.0));
    s += texture2D(tDiffuse, vUv + vec2(uNua.x, -uNua.y)) * 2.0;
    s += texture2D(tDiffuse, vUv + vec2(0.0, -uNua.y * 2.0));
    s += texture2D(tDiffuse, vUv + vec2(-uNua.x, -uNua.y)) * 2.0;
    gl_FragColor = s / 12.0;
  }`);

/** Lượt ghép (đủ độ phân giải): trộn ảnh nét, mức ½, mức ¼ theo CoC từng điểm (khớp tronMucCoC). */
const vlGhep = () => vlQuad('CocGhep', {
  tDiffuse: { value: null }, tDoSau: { value: null }, tMucA: { value: null }, tMucB: { value: null },
  uGanXa: { value: new THREE.Vector2(0.05, 60) }, uNet: { value: new THREE.Vector3(1, 1, 0) },
}, locNan(/* glsl */ `
  uniform sampler2D tDiffuse;
  uniform sampler2D tMucA;
  uniform sampler2D tMucB;
  varying vec2 vUv;
  ${GLSL_COC}
  vec3 boTrongSo(vec4 x, vec3 duPhong) { return x.a > 1e-4 ? x.rgb / x.a : duPhong; }
  void main() {
    vec4 net = texture2D(tDiffuse, vUv);
    float r = cocTai(vUv);
    if (r <= 0.0) { gl_FragColor = net; return; }
    vec3 a = boTrongSo(texture2D(tMucA, vUv), net.rgb);
    vec3 b = boTrongSo(texture2D(tMucB, vUv), a);
    vec3 c = r < ${f(COC.muc[0])}
      ? mix(net.rgb, a, r / ${f(COC.muc[0])})
      : mix(a, b, clamp((r - ${f(COC.muc[0])}) / ${f(COC.muc[1] - COC.muc[0])}, 0.0, 1.0));
    gl_FragColor = vec4(c, net.a);
  }`));

const _v = new THREE.Vector3();

/**
 * Pass độ sâu trường ảnh: đọc màu và DepthTexture của readBuffer (render target composer), viết ra writeBuffer.
 * Ba RT HalfFloat không độ sâu (½, ¼, ½), cấp phát GPU lười ở lượt vẽ đầu. Chỉ bật (enabled) khi đang soi lúp.
 * Không cấp phát trong render().
 */
class PassCoC extends Pass {
  readonly quad = new FullScreenQuad();
  readonly vl = [vlXuongDau(), vlXuong(), vlLen(), vlGhep()] as const;
  readonly rt: THREE.WebGLRenderTarget[] = [0, 1, 2].map((i) => {
    const r = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    r.texture.name = `CoC.${i}`;
    return r;
  });
  private w = 1;
  private h = 1;
  td: TieuDiem | null = null;
  private readonly may: THREE.Camera;

  constructor(may: THREE.Camera) {
    super();
    this.may = may;
    this.needsSwap = true;
    this.enabled = false;
  }

  setSize(w: number, h: number) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    const n = (x: number, d: number) => Math.max(1, Math.round(x / d));
    this.rt[0].setSize(n(this.w, 2), n(this.h, 2));
    this.rt[1].setSize(n(this.w, 4), n(this.h, 4));
    this.rt[2].setSize(n(this.w, 2), n(this.h, 2));
  }

  /** Uniform máy quay và tiêu điểm (đọc mỗi khung: máy quay và núm lấy nét đổi liên tục). */
  private datNet() {
    const may = this.may as THREE.PerspectiveCamera;
    const td = this.td;
    let zNet = 1, zTam = 1, bk = 1e9; // không có tiêu điểm: mọi điểm "trong đá", nhoè tối đa tranTrongDa
    if (td) {
      zNet = Math.max(1e-3, -_v.copy(td.net).applyMatrix4(may.matrixWorldInverse).z);
      zTam = -_v.copy(td.tamDa).applyMatrix4(may.matrixWorldInverse).z;
      bk = td.banKinhDa;
    }
    for (const m of [this.vl[0], this.vl[3]]) {
      m.uniforms.uGanXa.value.set(may.near ?? 0.05, may.far ?? 60);
      m.uniforms.uNet.value.set(zNet, zTam, bk);
    }
  }

  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    const doSau = readBuffer.depthTexture;
    const [xd, xu, le, gh] = this.vl;
    const [a, b, c] = this.rt;
    this.datNet();
    // ½: mỗi mẫu cách tâm nửa texel của ảnh nguồn (đủ độ phân giải).
    xd.uniforms.tDiffuse.value = readBuffer.texture;
    xd.uniforms.tDoSau.value = doSau;
    xd.uniforms.uNua.value.set(0.5 / this.w, 0.5 / this.h);
    this.quad.material = xd;
    renderer.setRenderTarget(a);
    this.quad.render(renderer);
    // ¼
    xu.uniforms.tDiffuse.value = a.texture;
    xu.uniforms.uNua.value.set(0.5 / a.width, 0.5 / a.height);
    this.quad.material = xu;
    renderer.setRenderTarget(b);
    this.quad.render(renderer);
    // lên ½
    le.uniforms.tDiffuse.value = b.texture;
    le.uniforms.uNua.value.set(0.5 / c.width, 0.5 / c.height);
    this.quad.material = le;
    renderer.setRenderTarget(c);
    this.quad.render(renderer);
    // ghép
    const g = gh.uniforms;
    g.tDiffuse.value = readBuffer.texture;
    g.tDoSau.value = doSau;
    g.tMucA.value = a.texture;
    g.tMucB.value = c.texture;
    this.quad.material = gh;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    if (this.clear) renderer.clear();
    this.quad.render(renderer);
  }

  dispose() {
    for (const r of this.rt) r.dispose();
    for (const m of this.vl) m.dispose();
    this.quad.dispose();
  }
}

// ---- Gỡ lỗi NaN (3D-Đ1): ?debug=nan đếm điểm NaN/Inf của ảnh cảnh mỗi 2 s; ?debug=nan-thu thêm một điểm 1 px xuất
// NaN để thử bộ lọc (khung vẫn sáng, chỉ vài điểm ảnh đen). Ngoài hai chế độ này không có pass, chương trình nào thêm.
const DEBUG_NAN: false | 'dem' | 'thu' = (() => {
  try {
    const d = new URLSearchParams(location.search).get('debug');
    return d === 'nan' ? 'dem' : d === 'nan-thu' ? 'thu' : false;
  } catch {
    return false;
  }
})();
/** Cỡ lưới đếm: mỗi texel của RT 32×32 đếm số điểm hỏng trong một ô của ảnh cảnh. */
const O_DEM = 32;

/** Đếm NaN/Inf theo ô: mỗi texel quét ô của nó (tối đa 128×128 điểm, đủ cho 4096 px mỗi chiều). */
const vlDemNan = () => vlQuad('DemNan', { tDiffuse: { value: null }, uCo: { value: new THREE.Vector2(1, 1) } }, /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uCo;
  varying vec2 vUv;
  void main() {
    ivec2 co = ivec2( uCo );
    ivec2 o = ( co + ${O_DEM - 1} ) / ${O_DEM};
    ivec2 goc = ivec2( gl_FragCoord.xy ) * o;
    float n = 0.0;
    for ( int y = 0; y < 128; y ++ ) {
      if ( y >= o.y || goc.y + y >= co.y ) break;
      for ( int x = 0; x < 128; x ++ ) {
        if ( x >= o.x || goc.x + x >= co.x ) break;
        vec4 c = texelFetch( tDiffuse, goc + ivec2( x, y ), 0 );
        bvec4 hong = equal( floatBitsToUint( c ) & uvec4( 0x7f800000u ), uvec4( 0x7f800000u ) );
        if ( any( hong ) ) n += 1.0;
      }
    }
    gl_FragColor = vec4( n, 0.0, 0.0, 1.0 );
  }`);

/** Pass gỡ lỗi đặt ngay sau RenderPass: đọc ảnh cảnh (readBuffer), không vẽ gì vào chuỗi (needsSwap false). */
class PassDemNan extends Pass {
  private readonly quad = new FullScreenQuad(vlDemNan());
  private readonly rt = new THREE.WebGLRenderTarget(O_DEM, O_DEM, { type: THREE.FloatType, depthBuffer: false });
  private readonly dem = new Float32Array(O_DEM * O_DEM * 4);
  private lan = -Infinity;
  private hong = false;

  constructor() {
    super();
    this.needsSwap = false;
  }

  render(renderer: THREE.WebGLRenderer, _w: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    const bayGio = performance.now();
    if (this.hong || bayGio - this.lan < 2000) return;
    this.lan = bayGio;
    const vl = this.quad.material as THREE.ShaderMaterial;
    vl.uniforms.tDiffuse.value = readBuffer.texture;
    (vl.uniforms.uCo.value as THREE.Vector2).set(readBuffer.width, readBuffer.height);
    const cu = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(this.rt);
      this.quad.render(renderer);
      this.dem[3] = -1; // shader ghi alpha 1: còn -1 là three không đọc được (đã tự báo lỗi), không in số 0 giả
      renderer.readRenderTargetPixels(this.rt, 0, 0, O_DEM, O_DEM, this.dem);
      if (this.dem[3] !== 1) throw new Error('không đọc được RT số thực');
      let n = 0;
      for (let i = 0; i < this.dem.length; i += 4) n += this.dem[i];
      (globalThis as { __nan3d?: number }).__nan3d = n;
      console.info(`[hau-ky] điểm NaN/Inf trong ảnh cảnh: ${n}`);
    } catch (e) {
      this.hong = true; // máy không đọc được RT số thực: thôi đếm
      console.warn('[hau-ky] không đếm được NaN:', e);
    } finally {
      renderer.setRenderTarget(cu);
    }
  }

  dispose() {
    this.rt.dispose();
    this.quad.material.dispose();
    this.quad.dispose();
  }
}

/**
 * Điểm thử 1 px xuất NaN (dựng từ bit, có uniform để trình biên dịch không gập), cố định trong khung nhìn. Chỉ vẽ vào màn
 * hình hay RT của composer: RT khác (khúc xạ transmission, CubeCamera) bỏ qua, vì mipmap của RT khúc xạ sẽ loang NaN lên
 * đá, ngoài phạm vi bộ lọc hậu kỳ.
 */
function taoDiemNanThu(renderer: THREE.WebGLRenderer, layComposer: () => EffectComposer | null): THREE.Points {
  const hinh = new THREE.BufferGeometry();
  hinh.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  const vl = new THREE.ShaderMaterial({
    name: 'DiemNanThu',
    uniforms: { uKhong: { value: 0 }, uBat: { value: 0 } },
    vertexShader: /* glsl */ `
      void main() { gl_Position = vec4( 0.37 + position.x * 0.0, 0.21, 0.0, 1.0 ); gl_PointSize = 1.0; }`,
    fragmentShader: /* glsl */ `
      uniform float uKhong;
      uniform float uBat;
      void main() {
        if ( uBat < 0.5 ) discard;
        // 0/0 có thể bị gập thành 1 khi tối ưu (HLSL của ANGLE); dựng NaN từ bit (0x7fc00000), uKhong = 0.
        gl_FragColor = vec4( uintBitsToFloat( 0x7fc00000u | uint( uKhong ) ) );
      }`,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const p = new THREE.Points(hinh, vl);
  p.name = 'diem-nan-thu';
  p.frustumCulled = false;
  p.renderOrder = 1e6;
  p.raycast = () => {};
  p.onBeforeRender = () => {
    const rt = renderer.getRenderTarget();
    const c = layComposer();
    vl.uniforms.uBat.value = rt === null || (c !== null && (rt === c.renderTarget1 || rt === c.renderTarget2)) ? 1 : 0;
    vl.uniformsNeedUpdate = true;
  };
  return p;
}

/**
 * Biên dịch sẵn các vật liệu quad, mỗi nhóm vào đích của nó (null = màn hình), song song. Không ném lỗi.
 * Đích RT nào cũng cho cùng khoá chương trình (không tone mapping, đầu ra tuyến tính), nên dùng một RT 1×1.
 */
async function bienDichQuad(renderer: THREE.WebGLRenderer, nhom: { dich: 'rt' | 'man'; vl: THREE.Material[] }[]): Promise<void> {
  const hinh = new THREE.PlaneGeometry(2, 2);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const cu = renderer.getRenderTarget();
  const cho: Promise<unknown>[] = [];
  try {
    for (const n of nhom) {
      if (!n.vl.length) continue;
      const canh = new THREE.Scene();
      for (const m of n.vl) canh.add(new THREE.Mesh(hinh, m));
      renderer.setRenderTarget(n.dich === 'rt' ? rt : null);
      cho.push(renderer.compileAsync(canh, cam));
    }
  } finally {
    renderer.setRenderTarget(cu);
  }
  try { await Promise.all(cho); } finally { hinh.dispose(); rt.dispose(); }
}

/**
 * OutputPass chỉ đặt define (tone mapping, sRGB) ở lần render đầu; đặt trước theo đúng quy tắc của nó (three r181
 * OutputPass.render) để biên dịch sẵn được. Ghi lại trạng thái nó so sánh, nên lần render đầu không đổi define nữa.
 */
function datDinhNghiaRa(pass: OutputPass, renderer: THREE.WebGLRenderer): boolean {
  const p = pass as unknown as { _outputColorSpace?: unknown; _toneMapping?: unknown; material: THREE.ShaderMaterial };
  if (!('_outputColorSpace' in p) || !('_toneMapping' in p)) return false; // three đổi cách làm: để nó tự đặt
  if (p._outputColorSpace === renderer.outputColorSpace && p._toneMapping === renderer.toneMapping) return true;
  const TEN: Partial<Record<THREE.ToneMapping, string>> = {
    [THREE.LinearToneMapping]: 'LINEAR_TONE_MAPPING',
    [THREE.ReinhardToneMapping]: 'REINHARD_TONE_MAPPING',
    [THREE.CineonToneMapping]: 'CINEON_TONE_MAPPING',
    [THREE.ACESFilmicToneMapping]: 'ACES_FILMIC_TONE_MAPPING',
    [THREE.AgXToneMapping]: 'AGX_TONE_MAPPING',
    [THREE.NeutralToneMapping]: 'NEUTRAL_TONE_MAPPING',
    [THREE.CustomToneMapping]: 'CUSTOM_TONE_MAPPING',
  };
  const d: Record<string, string> = {};
  if (THREE.ColorManagement.getTransfer(renderer.outputColorSpace) === THREE.SRGBTransfer) d.SRGB_TRANSFER = '';
  const t = TEN[renderer.toneMapping];
  if (t) d[t] = '';
  p._outputColorSpace = renderer.outputColorSpace;
  p._toneMapping = renderer.toneMapping;
  p.material.defines = d;
  p.material.needsUpdate = true;
  return true;
}

/**
 * Nền CSS của lớp phủ vignette, khớp shader HOAN_THIEN: bán kính 1 = nửa cạnh dài của khung (circle farthest-side
 * ở tâm), độ tối = doToi · smoothstep(banKinh, banKinh + rong, r). Lấy mẫu đường cong thành các mốc màu (> 100% hợp lệ).
 */
export function nenVignetteCss(doToi: number): string {
  const a = VIGNETTE.banKinh, b = a + VIGNETTE.rong;
  const moc: string[] = ['transparent 0%', `transparent ${Math.round(a * 100)}%`];
  const N = 8;
  for (let i = 1; i <= N; i++) {
    const r = a + ((b - a) * i) / N;
    const t = (r - a) / (b - a);
    const s = t * t * (3 - 2 * t);
    moc.push(`rgba(0,0,0,${(doToi * s).toFixed(3)}) ${Math.round(r * 100)}%`);
  }
  return `radial-gradient(circle farthest-side at 50% 50%, ${moc.join(', ')})`;
}

export function taoHauKy(nc: NguCanh & { khiDoiBac?(cb: (b: Bac) => void): void }): HauKy {
  const { renderer, canh, may } = nc;
  let bac: Bac = nc.bac;
  let w = 1, h = 1, dpr = 1;
  let uv = false;
  let doToi: number = VIGNETTE.thuong;
  let khung: KhungKinh | null = null;
  let tieuDiem: TieuDiem | null = null;

  let bloom: UnrealBloomPass | null = null;
  let passCanh: RenderPass | null = null;
  let passCoC: PassCoC | null = null;
  let passRa: OutputPass | null = null;
  let hoanThien: ShaderPass | null = null;
  let composer: EffectComposer | null = null;
  let huaChuanBi: Promise<void> | null = null;
  let passDem: PassDemNan | null = null;
  const diemThu = DEBUG_NAN === 'thu' ? taoDiemNanThu(renderer, () => composer) : null;
  if (diemThu) canh.add(diemThu);

  // Lớp phủ vignette CSS cho Vừa, Thấp (Cao: ẩn, shader làm). Không bắt chuột.
  let phu: HTMLDivElement | null = null;
  try {
    const cha = nc.canvas.parentElement;
    if (cha && typeof document !== 'undefined') {
      phu = document.createElement('div');
      phu.dataset.vignette = '';
      phu.setAttribute('aria-hidden', 'true');
      phu.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
      nc.canvas.after(phu);
    }
  } catch { phu = null; }
  const apPhu = () => {
    if (!phu) return;
    phu.hidden = !!composer;
    phu.style.background = nenVignetteCss(doToi);
  };

  const datCoBloom = () => {
    bloom?.setSize(Math.max(1, Math.round(w * dpr)), Math.max(1, Math.round(h * dpr)));
  };

  /** Uniform khung thị kính (điểm ảnh thiết bị, gốc dưới-trái) và cờ data-khung-kinh cho CSS. */
  const apKhung = () => {
    const bat = !!(composer && khung && khung.r > 0);
    if (hoanThien) {
      const u = hoanThien.uniforms;
      u.uKhungBat.value = bat ? 1 : 0;
      (u.uCo.value as THREE.Vector2).set(Math.max(1, w * dpr), Math.max(1, h * dpr));
      if (khung) (u.uKhung.value as THREE.Vector3).set(khung.x * dpr, (h - khung.y) * dpr, Math.max(1, khung.r * dpr));
    }
    if (bat) nc.canvas.dataset.khungKinh = '';
    else delete nc.canvas.dataset.khungKinh;
  };

  /** Bật pass CoC chỉ khi có composer và đang soi lúp; giải bộ đệm độ sâu MSAA chỉ khi đó. */
  const apCoC = () => {
    const bat = !!(composer && passCoC && tieuDiem);
    if (passCoC) {
      passCoC.td = tieuDiem;
      passCoC.enabled = bat;
    }
    if (composer) {
      composer.renderTarget1.resolveDepthBuffer = bat;
      composer.renderTarget2.resolveDepthBuffer = bat;
    }
  };

  const chuanBi = (): Promise<void> => {
    if (!passCoC || !coComposerO(bac)) return Promise.resolve();
    huaChuanBi ??= (() => {
      // Thứ tự đích như lúc chạy: CoC, bloom, OutputPass vẽ vào RT của composer; pass hoàn thiện (cuối) ra màn hình.
      const vaoRt: THREE.Material[] = [...passCoC.vl];
      if (bloom) {
        vaoRt.push(bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial);
      }
      if (passRa && datDinhNghiaRa(passRa, renderer)) vaoRt.push((passRa as unknown as { material: THREE.Material }).material);
      const raMan: THREE.Material[] = hoanThien ? [hoanThien.material] : [];
      return bienDichQuad(renderer, [{ dich: 'rt', vl: vaoRt }, { dich: 'man', vl: raMan }]);
    })().catch(() => undefined);
    return huaChuanBi;
  };

  const dungComposer = () => {
    // Có composer: cảnh vẽ vào RT, nên lời gọi compile của các file khác (đích null) biên dịch thêm bản RT (hieu-nang.ts).
    datBienDichHaiDich(renderer, coComposerO(bac));
    if (!coComposerO(bac)) {
      composer?.dispose(); // render target của composer; pass giữ lại để lên Cao lần nữa
      composer?.renderTarget1.depthTexture?.dispose();
      composer?.renderTarget2.depthTexture?.dispose();
      composer = null;
      return;
    }
    if (composer) return;
    if (!bloom) {
      bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), uv ? BLOOM.manhUv : BLOOM.manh, BLOOM.banKinh, BLOOM.nguong);
      // 3D-Đ1: high-pass đọc ảnh cảnh qua locNan trước bước ngưỡng (vá trước lần biên dịch đầu ở chuanBi).
      const hp = bloom.materialHighPassFilter;
      hp.fragmentShader = locNan(hp.fragmentShader, 'high-pass của bloom');
      hp.needsUpdate = true;
    }
    passCanh ??= new RenderPass(canh, may);
    passCoC ??= new PassCoC(may);
    passRa ??= new OutputPass();
    if (!hoanThien) {
      hoanThien = new ShaderPass(HOAN_THIEN);
      hoanThien.uniforms.doToi.value = doToi;
    }
    hoanThien.uniforms.tiLe.value = h > 0 ? w / h : 1;
    // DepthTexture cho pass CoC (EffectComposer nhân bản RT, bản sao có DepthTexture riêng: readBuffer đổi luân phiên).
    const rt = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType, samples: MSAA_CAO, depthTexture: new THREE.DepthTexture(1, 1),
    });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(passCanh);
    if (DEBUG_NAN) {
      passDem ??= new PassDemNan();
      composer.addPass(passDem);
    }
    composer.addPass(passCoC);
    composer.addPass(bloom);
    composer.addPass(passRa);
    composer.addPass(hoanThien);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    datCoBloom();
    apCoC();
    apKhung();
    void chuanBi();
  };
  const danNhan = () => { nc.canvas.dataset.bac = bac; };

  dpr = renderer.getPixelRatio();
  dungComposer();
  danNhan();
  apPhu();

  const doiBac = (b: Bac) => {
    if (b === bac) return;
    bac = b;
    dungComposer();
    apCoC();
    apKhung();
    danNhan();
    apPhu();
    nc.yeuCauVe();
  };
  nc.khiDoiBac?.(doiBac);

  return {
    get bloom() { return bloom; },
    ve() {
      if (composer) composer.render();
      else renderer.render(canh, may);
    },
    doiCo(nw, nh, pr) {
      w = nw; h = nh; dpr = pr;
      if (hoanThien) hoanThien.uniforms.tiLe.value = nh > 0 ? nw / nh : 1;
      composer?.setPixelRatio(pr);
      composer?.setSize(nw, nh);
      datCoBloom();
      apKhung();
    },
    datUv(bat) {
      if (bat === uv) return;
      uv = bat;
      if (bloom) {
        bloom.strength = bat ? BLOOM.manhUv : BLOOM.manh;
        bloom.threshold = BLOOM.nguong;
      }
      if (composer) nc.yeuCauVe();
    },
    datVignette(x) {
      const v = Math.min(1, Math.max(0, x));
      if (Math.abs(v - doToi) < 1e-4) return;
      doToi = v;
      if (hoanThien) hoanThien.uniforms.doToi.value = v;
      if (composer) nc.yeuCauVe();
      else apPhu();
    },
    datTieuDiem(td) {
      if (td === tieuDiem && td === null) return;
      tieuDiem = td;
      apCoC();
      if (composer) nc.yeuCauVe();
    },
    datKhungKinh(k) {
      if (k === null && khung === null) return;
      khung = k ? { x: k.x, y: k.y, r: k.r } : null;
      apKhung();
      if (composer) nc.yeuCauVe();
    },
    veKhungKinh: () => !!(composer && khung && khung.r > 0),
    chuanBi,
    doiBac,
    coComposer: () => composer !== null,
    huy() {
      passCanh?.dispose();
      passCoC?.dispose();
      bloom?.dispose();
      passRa?.dispose();
      hoanThien?.dispose();
      passDem?.dispose();
      if (diemThu) {
        diemThu.removeFromParent();
        diemThu.geometry.dispose();
        (diemThu.material as THREE.Material).dispose();
      }
      composer?.renderTarget1.depthTexture?.dispose();
      composer?.renderTarget2.depthTexture?.dispose();
      composer?.dispose();
      composer = null;
      datBienDichHaiDich(renderer, false);
      delete nc.canvas.dataset.khungKinh;
      phu?.remove();
      phu = null;
    },
  };
}

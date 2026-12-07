// Bản thử Đợt C (docs/nang-cap/thu-vien.md): hậu kỳ bằng pmndrs/postprocessing 6.39.6, chỉ khi URL có `?hauky=pp`
// (hau-ky.ts nạp file này bằng import động, nên postprocessing nằm trong chunk riêng). Cùng hợp đồng HauKy với bản tự viết,
// để cùng một trang đo được cả hai. Chỉ bậc Cao có composer, như bản cũ; Vừa, Thấp vẽ thẳng + lớp phủ vignette CSS.
//
// Chuỗi ở bậc Cao:
//   RenderPass (HalfFloat, MSAA 4)
//   → [EffectPass độ sâu trường ảnh, chỉ dựng khi soi kính lúp lần đầu; tắt (enabled = false) khi rời lúp]
//   → EffectPass(LocNan, Bloom cộng, ToneMapping Neutral): gộp vào một lượt vẽ quad; bloom là mipmap blur của pp
//   → ShaderPass hoàn thiện: đúng shader FS_HOAN_THIEN của bản cũ (vignette, dither 1/255, khung thị kính), chỉ thêm
//     bước đổi tuyến tính → sRGB ở mỗi lần đọc ảnh (bản cũ đọc ảnh đã qua OutputPass), vẽ ra màn hình.
// Khác bản cũ (ghi trong decision.md): bloom 8 → `levels` mức mipmap, ngưỡng cùng đường smoothstep nhưng không có trung
// bình Karis; chặn NaN ở lượt lọc độ chói của bloom và ở lượt gộp (vá shader), chưa chặn trong DoF; DoF của pp là bokeh
// theo khoảng cách thế giới (focusRange), không có trần nhoè trong đá (COC.tranTrongDa); chuanBi() không biên dịch sẵn
// (pp đặt define ở lượt vẽ đầu), nên khung đầu có thể giật, không so được với bản cũ ở điểm này. Đã dùng DoF một lần thì
// composer chép bộ đệm độ sâu mỗi khung (blitFramebuffer) cho tới khi đổi bậc.
// `?debug=gui` thêm bảng "Hậu kỳ pp" (lil-gui, góc dưới phải) để chỉnh cường độ bloom, ngưỡng, bán kính, DoF.
import * as THREE from 'three';
import {
  BlendFunction, BloomEffect, DepthOfFieldEffect, Effect, EffectComposer, EffectPass, RenderPass, ShaderPass,
  ToneMappingEffect, ToneMappingMode,
} from 'postprocessing';
import type { Bac } from '../hop-dong';
import { BLOOM, FS_HOAN_THIEN, GLSL_LOC_NAN, VIGNETTE } from './hau-ky-thuan.ts';
import {
  coComposerO, DEBUG_NAN, nenVignetteCss, taoDiemNanThu, type HauKy, type KhungKinh, type NguCanhHauKy, type TieuDiem,
} from './hau-ky';
import { datBienDichHaiDich } from '../hieu-nang.ts';

/**
 * Tham số pp, chỉnh được bằng ?debug=gui. Cường độ: bản cũ cộng manh · (tổng ba mức nhoè đã chuẩn hoá) ≈ 3 · manh lần
 * ảnh đã lọc ngưỡng ở vùng sáng rộng; mipmap blur của pp trộn các mức (mix theo radius) nên ra ≈ 1 lần: nhân 3 để gần
 * nhau. Đây là ước lượng bằng mắt, cần so ảnh thật.
 */
export const PP = {
  cuongDo: BLOOM.manh * 3,
  cuongDoUv: BLOOM.manhUv * 3,
  nguong: BLOOM.nguong,
  dauGoi: BLOOM.dauGoi,
  banKinh: 0.6,
  soMuc: 4,
  /** DoF: khoảng (đơn vị thế giới) từ mặt nét tới nhoè hết, theo tỉ lệ khoảng cách tới điểm nét. */
  dofTiLe: 0.3,
  dofBokeh: 2,
};
const MSAA_CAO = 4;

/** Đổi tuyến tính → sRGB (đúng công thức chuẩn, không phụ thuộc chunk của three). */
const GLSL_RA_SRGB = /* glsl */ `
vec3 raSrgb( vec3 c ) {
  c = max( c, vec3( 0.0 ) );
  return mix( pow( c, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), c * 12.92, vec3( lessThanEqual( c, vec3( 0.0031308 ) ) ) );
}
vec4 docRa( sampler2D t, vec2 uv ) { vec4 c = docLoc( t, uv ); return vec4( raSrgb( c.rgb ), c.a ); }
`;

/** FS_HOAN_THIEN của bản cũ, đọc ảnh tuyến tính (đầu ra EffectPass) và tự đổi sang sRGB trước khi tính vignette, dither. */
function fsHoanThienPP(): string {
  const fs = FS_HOAN_THIEN.replace(/docLoc\( tDiffuse,/g, 'docRa( tDiffuse,');
  const i = fs.search(/\n\s*uniform float doToi;/);
  return i < 0 ? fs : fs.slice(0, i) + '\n' + GLSL_RA_SRGB + fs.slice(i);
}

/** Hiệu ứng chặn NaN/Inf (gộp vào EffectPass, không thêm lượt vẽ): chạy đầu tiên, trước bloom và tone mapping. */
class LocNanEffect extends Effect {
  constructor() {
    super('LocNanEffect', /* glsl */ `
      ${GLSL_LOC_NAN.replace(/vec4 docLoc[^\n]*\n/, '')}
      void mainImage( const in vec4 inputColor, const in vec2 uv, out vec4 outputColor ) { outputColor = locNan( inputColor ); }
    `);
  }
}

/** Vá lượt lọc độ chói của bloom pp: chặn NaN/Inf và kẹp TRAN_SANG trước khi nhoè (một điểm hỏng không loang ra khung). */
function vaLocNanBloom(bloom: BloomEffect): boolean {
  const m = bloom.luminanceMaterial as unknown as THREE.ShaderMaterial;
  const doc = 'vec4 texel=texture2D(inputBuffer,vUv);';
  if (!m.fragmentShader.includes(doc)) return false;
  m.fragmentShader = m.fragmentShader
    .replace(doc, 'vec4 texel=locNan(texture2D(inputBuffer,vUv));')
    .replace('varying vec2 vUv;void main(){', `${GLSL_LOC_NAN.replace(/vec4 docLoc[^\n]*\n/, '')}\nvarying vec2 vUv;void main(){`);
  m.needsUpdate = true;
  return true;
}

const _v = new THREE.Vector3();
const _c = new THREE.Vector2();

export function taoHauKyPP(nc: NguCanhHauKy): HauKy {
  const { renderer, canh, may } = nc;
  let bac: Bac = nc.bac;
  let w = 1, h = 1, dpr = renderer.getPixelRatio();
  let uv = false;
  let doToi: number = VIGNETTE.thuong;
  let khung: KhungKinh | null = null;
  let tieuDiem: TieuDiem | null = null;

  let composer: EffectComposer | null = null;
  let passCanh: RenderPass | null = null;
  let bloom: BloomEffect | null = null;
  let passGop: EffectPass | null = null;
  let dof: DepthOfFieldEffect | null = null;
  let passDof: EffectPass | null = null;
  let hoanThien: ShaderPass | null = null;
  let vlHoanThien: THREE.ShaderMaterial | null = null;
  const diemThu = DEBUG_NAN === 'thu'
    ? taoDiemNanThu(renderer, () => (composer ? [composer.inputBuffer, composer.outputBuffer] : []))
    : null;
  if (diemThu) canh.add(diemThu);
  if (DEBUG_NAN === 'dem') console.info('[hau-ky-pp] ?debug=nan (đếm) chưa có ở bản pp; ?debug=nan-thu vẫn chạy');

  // Lớp phủ vignette CSS cho Vừa, Thấp (như bản cũ).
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

  /** Cỡ RT theo cỡ renderer hiện tại (renderer.ts đã đặt): cùng cỡ nên composer không gọi lại renderer.setSize. */
  const datCo = () => {
    if (!composer) return;
    renderer.getSize(_c);
    composer.setSize(_c.x, _c.y, false);
  };

  const apBloom = () => {
    if (!bloom) return;
    bloom.intensity = uv ? PP.cuongDoUv : PP.cuongDo;
    bloom.luminanceMaterial.threshold = PP.nguong;
    bloom.luminanceMaterial.smoothing = PP.dauGoi;
    bloom.mipmapBlurPass.radius = PP.banKinh;
    bloom.mipmapBlurPass.levels = PP.soMuc;
  };

  const apKhung = () => {
    const bat = !!(composer && khung && khung.r > 0);
    if (vlHoanThien) {
      const u = vlHoanThien.uniforms;
      u.uKhungBat.value = bat ? 1 : 0;
      (u.uCo.value as THREE.Vector2).set(Math.max(1, w * dpr), Math.max(1, h * dpr));
      if (khung) (u.uKhung.value as THREE.Vector3).set(khung.x * dpr, (h - khung.y) * dpr, Math.max(1, khung.r * dpr));
      u.tiLe.value = h > 0 ? w / h : 1;
      u.doToi.value = doToi;
    }
    if (bat) nc.canvas.dataset.khungKinh = '';
    else delete nc.canvas.dataset.khungKinh;
  };

  /** DoF: dựng lười ở lần soi lúp đầu (pass cần độ sâu làm composer bật chép độ sâu mỗi khung). */
  const apDof = () => {
    if (!composer) return;
    if (tieuDiem && !passDof) {
      dof = new DepthOfFieldEffect(may, { focusDistance: 1, focusRange: 0.3, bokehScale: PP.dofBokeh, resolutionScale: 0.5 });
      passDof = new EffectPass(may, dof);
      composer.addPass(passDof, 1); // ngay sau RenderPass
    }
    if (passDof) passDof.enabled = !!tieuDiem;
    if (dof) dof.target = tieuDiem ? tieuDiem.net : null;
  };

  const dungComposer = () => {
    datBienDichHaiDich(renderer, coComposerO(bac));
    if (!coComposerO(bac)) {
      composer?.dispose(); // huỷ cả pass: lên Cao lần nữa thì dựng lại
      composer = null; passCanh = null; bloom = null; passGop = null; dof = null; passDof = null; hoanThien = null;
      vlHoanThien = null;
      return;
    }
    if (composer) return;
    const tuXoa = renderer.autoClear;
    composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: MSAA_CAO });
    renderer.autoClear = tuXoa; // composer đặt false cho cả renderer: các lượt vẽ khác (RT khúc xạ, thị kính GL) cần giữ
    passCanh = new RenderPass(canh, may);
    bloom = new BloomEffect({
      blendFunction: BlendFunction.ADD, mipmapBlur: true, luminanceThreshold: PP.nguong, luminanceSmoothing: PP.dauGoi,
      intensity: PP.cuongDo, radius: PP.banKinh, levels: PP.soMuc,
    });
    if (!vaLocNanBloom(bloom)) console.warn('[hau-ky-pp] không vá chặn NaN được lượt độ chói của bloom');
    apBloom();
    const tm = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    passGop = new EffectPass(may, new LocNanEffect(), bloom, tm);
    vlHoanThien = new THREE.ShaderMaterial({
      name: 'HoanThienPP',
      uniforms: {
        tDiffuse: { value: null }, doToi: { value: doToi }, banKinh: { value: VIGNETTE.banKinh }, tiLe: { value: 1 },
        uKhung: { value: new THREE.Vector3(0, 0, 1) }, uKhungBat: { value: 0 }, uCo: { value: new THREE.Vector2(1, 1) },
      },
      // Tam giác phủ khung của pp: position đã ở hệ clip, không có thuộc tính uv.
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
      fragmentShader: fsHoanThienPP(),
      depthTest: false, depthWrite: false, toneMapped: false,
    });
    hoanThien = new ShaderPass(vlHoanThien, 'tDiffuse');
    composer.addPass(passCanh);
    composer.addPass(passGop);
    composer.addPass(hoanThien);
    datCo();
    apDof();
    apKhung();
  };
  const danNhan = () => { nc.canvas.dataset.bac = bac; };

  dungComposer();
  danNhan();
  apPhu();

  const doiBac = (b: Bac) => {
    if (b === bac) return;
    bac = b;
    dungComposer();
    apKhung();
    danNhan();
    apPhu();
    nc.yeuCauVe();
  };
  nc.khiDoiBac?.(doiBac);

  // ---- ?debug=gui: bảng chỉnh tham số pp ----
  let gui: { destroy(): void } | null = null;
  let daHuy = false;
  try {
    if (new URLSearchParams(location.search).get('debug') === 'gui') {
      void import('lil-gui').then(({ default: GUI }) => {
        if (daHuy) return;
        const g = new GUI({ title: 'Hậu kỳ pp', autoPlace: false });
        g.domElement.style.cssText += ';position:fixed;right:0;bottom:0;z-index:10000;';
        document.body.append(g.domElement);
        const doi = () => { apBloom(); if (dof) dof.bokehScale = PP.dofBokeh; nc.yeuCauVe(); };
        g.add(PP, 'cuongDo', 0, 4, 0.05).name('Bloom cường độ').onChange(doi);
        g.add(PP, 'cuongDoUv', 0, 6, 0.05).name('Bloom khi UV').onChange(doi);
        g.add(PP, 'nguong', 0, 3, 0.05).name('Ngưỡng').onChange(doi);
        g.add(PP, 'dauGoi', 0, 1, 0.01).name('Đầu gối').onChange(doi);
        g.add(PP, 'banKinh', 0, 1, 0.01).name('Bán kính').onChange(doi);
        g.add(PP, 'soMuc', 1, 8, 1).name('Số mức mipmap').onChange(doi);
        g.add(PP, 'dofTiLe', 0.05, 1, 0.01).name('DoF dải nét (× khoảng cách)').onChange(doi);
        g.add(PP, 'dofBokeh', 0, 6, 0.1).name('DoF bokeh').onChange(doi);
        gui = g;
      }).catch(() => { /* không có bảng */ });
    }
  } catch { /* không có location */ }

  return {
    ve() {
      if (!composer) { renderer.render(canh, may); return; }
      if (dof && tieuDiem && passDof?.enabled) {
        may.updateMatrixWorld();
        const zNet = Math.max(1e-3, -_v.copy(tieuDiem.net).applyMatrix4(may.matrixWorldInverse).z);
        dof.cocMaterial.focusRange = Math.max(1e-3, zNet * PP.dofTiLe);
      }
      const tuXoa = renderer.autoClear;
      renderer.autoClear = false;
      try { composer.render(); } finally { renderer.autoClear = tuXoa; }
    },
    doiCo(nw, nh, pr) {
      w = nw; h = nh; dpr = pr;
      datCo();
      apKhung();
    },
    datUv(b) {
      if (b === uv) return;
      uv = b;
      apBloom();
      if (composer) nc.yeuCauVe();
    },
    datVignette(x) {
      const v = Math.min(1, Math.max(0, x));
      if (Math.abs(v - doToi) < 1e-4) return;
      doToi = v;
      if (vlHoanThien) vlHoanThien.uniforms.doToi.value = v;
      if (composer) nc.yeuCauVe();
      else apPhu();
    },
    datTieuDiem(td) {
      if (td === tieuDiem && td === null) return;
      tieuDiem = td;
      apDof();
      if (composer) nc.yeuCauVe();
    },
    datKhungKinh(k) {
      if (k === null && khung === null) return;
      khung = k ? { x: k.x, y: k.y, r: k.r } : null;
      apKhung();
      if (composer) nc.yeuCauVe();
    },
    veKhungKinh: () => !!(composer && khung && khung.r > 0),
    chuanBi: () => Promise.resolve(),
    doiBac,
    coComposer: () => composer !== null,
    huy() {
      daHuy = true;
      gui?.destroy();
      gui = null;
      composer?.dispose();
      composer = null;
      if (diemThu) {
        diemThu.removeFromParent();
        diemThu.geometry.dispose();
        (diemThu.material as THREE.Material).dispose();
      }
      datBienDichHaiDich(renderer, false);
      delete nc.canvas.dataset.khungKinh;
      phu?.remove();
      phu = null;
    },
  };
}

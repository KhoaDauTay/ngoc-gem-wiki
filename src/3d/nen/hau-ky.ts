// Hậu kỳ (đặc tả mỹ thuật mục 3.3, V15 P2). Chuỗi: RenderPass → UnrealBloomPass → OutputPass (Neutral tone mapping,
// sRGB; đặt ở renderer.ts) → pass "hoàn thiện" (vignette 0,25/0,8 + dither 1/255, không grain), vẽ ra màn hình.
// Pass hoàn thiện chạy SAU OutputPass nên vignette và dither tính trên giá trị đã ra sRGB (dither đúng bậc 8 bit).
// MSAA nằm ở render target HalfFloat của composer (canvas tạo với antialias: false): 4 mẫu ở Cao, 2 ở Vừa.
// Bloom: ngưỡng 1,0, strength 0,35, radius 0,4 (chỉ chỗ sáng hơn 1 mới loé: điểm loé giác, đá phát quang, cửa đèn
// UV); bậc Vừa chạy bloom nửa độ phân giải. Bậc Thấp: không composer, renderer.render() thẳng (MSAA của canvas),
// vignette do CSS (.bt-san[data-bac=thap], P7); canvas có data-bac để CSS bám.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import type { Bac, NguCanh } from '../hop-dong';

export type HauKy = {
  ve(): void;
  doiCo(w: number, h: number, dpr: number): void;
  /** Đèn UV bật: bloom mạnh hơn để vầng phát quang toả ra (ngưỡng giữ 1,0). */
  datUv(bat: boolean): void;
  /** Đổi bậc tại chỗ (Thấp ↔ có composer, số mẫu MSAA, độ phân giải bloom). */
  doiBac(b: Bac): void;
  huy(): void;
  /** Bloom (giữ cho lớp ghép V14 còn đọc/ghi; V15 nên gọi datUv thay vì đặt strength/threshold tay). */
  bloom: UnrealBloomPass;
};

export const BLOOM = { nguong: 1, manh: 0.35, manhUv: 0.6, banKinh: 0.4 } as const;
const MSAA: Record<Bac, number> = { cao: 4, vua: 2, thap: 0 };

/** Vignette + dither, tính trên ảnh đã ra sRGB (sau OutputPass). */
const HOAN_THIEN = {
  name: 'HoanThien',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    doToi: { value: 0.25 },
    banKinh: { value: 0.8 },
    tiLe: { value: 1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float doToi;
    uniform float banKinh;
    uniform float tiLe;
    varying vec2 vUv;
    // Nhiễu tĩnh theo toạ độ điểm ảnh (không đổi theo thời gian: không có hạt chuyển động).
    float nhieu(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = (vUv - 0.5) * vec2(tiLe, 1.0) / max(tiLe, 1.0) * 2.0;
      float v = smoothstep(banKinh, banKinh + 0.75, length(d));
      c.rgb *= 1.0 - doToi * v;
      c.rgb += (nhieu(gl_FragCoord.xy) - 0.5) / 255.0;
      gl_FragColor = c;
    }`,
};

export function taoHauKy(nc: NguCanh & { khiDoiBac?(cb: (b: Bac) => void): void }): HauKy {
  const { renderer, canh, may } = nc;
  let bac: Bac = nc.bac;
  let w = 1, h = 1, dpr = 1;
  let uv = false;

  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), BLOOM.manh, BLOOM.banKinh, BLOOM.nguong);
  const passCanh = new RenderPass(canh, may);
  const passRa = new OutputPass();
  const hoanThien = new ShaderPass(HOAN_THIEN);
  let composer: EffectComposer | null = null;
  let mauMsaa = -1;

  const dungComposer = () => {
    if (bac === 'thap') {
      composer?.dispose();
      composer = null;
      mauMsaa = -1;
      return;
    }
    if (composer && mauMsaa === MSAA[bac]) return;
    composer?.dispose(); // dispose render target cũ; các pass dùng lại
    mauMsaa = MSAA[bac];
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: mauMsaa }));
    composer.addPass(passCanh);
    composer.addPass(bloom);
    composer.addPass(passRa);
    composer.addPass(hoanThien);
    composer.setSize(w, h);
    datCoBloom();
  };
  const datCoBloom = () => {
    const k = bac === 'cao' ? 1 : 0.5;
    bloom.setSize(Math.max(1, Math.round(w * dpr * k)), Math.max(1, Math.round(h * dpr * k)));
  };
  const danNhan = () => { nc.canvas.dataset.bac = bac; };

  dungComposer();
  danNhan();

  const doiBac = (b: Bac) => {
    if (b === bac) return;
    bac = b;
    dungComposer();
    danNhan();
    nc.yeuCauVe();
  };
  nc.khiDoiBac?.(doiBac);

  return {
    bloom,
    ve() {
      if (composer) composer.render();
      else renderer.render(canh, may);
    },
    doiCo(nw, nh, pr) {
      w = nw; h = nh; dpr = pr;
      hoanThien.uniforms.tiLe.value = nh > 0 ? nw / nh : 1;
      composer?.setPixelRatio(pr);
      composer?.setSize(nw, nh);
      datCoBloom();
    },
    datUv(bat) {
      if (bat === uv) return;
      uv = bat;
      bloom.strength = bat ? BLOOM.manhUv : BLOOM.manh;
      bloom.threshold = BLOOM.nguong;
      nc.yeuCauVe();
    },
    doiBac,
    huy() {
      passCanh.dispose();
      bloom.dispose();
      passRa.dispose();
      hoanThien.dispose();
      composer?.dispose();
      composer = null;
    },
  };
}

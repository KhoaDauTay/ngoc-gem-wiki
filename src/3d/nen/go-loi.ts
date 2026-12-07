// Công cụ gỡ lỗi 3D, chỉ khi URL có ?debug=gui (Đợt B, docs/nang-cap/thu-vien.md). renderer.ts nạp file này bằng
// import động nên stats-gl và lil-gui nằm trong chunk riêng, không vào bundle trang thường.
// - stats-gl: FPS, ms CPU của lượt vẽ, ms GPU (EXT_disjoint_timer_query_webgl2; máy không có thì panel GPU trống).
//   Khởi tạo bằng context WebGL2 chứ không bằng renderer: stats-gl sẽ vá renderer.render, mà hậu kỳ gọi render nhiều
//   lần mỗi khung. Ở đây bao đúng một lượt ve() của renderer.ts (truocVe/sauVe), kể cả composer và thị kính GL.
//   Không bật cùng ?debug=hieu-nang (HUD đó cũng dùng truy vấn thời gian GPU; ?debug chỉ nhận một giá trị).
// - lil-gui: bậc (gọi datBac của renderer, không ghi khoá ban3d-bac), "vẽ liên tục" (để đo GPU khi cảnh đứng yên), và
//   vài tham số vật liệu đá: sáng (nhân envMapIntensity, hoặc sangMT của khúc xạ BVH), tán sắc (nhân uKxgSacSai, hoặc
//   uLech của BVH), số lượt nảy (uKxgNay ≤ 4 của khúc xạ giả, uSoNay ≤ 5 của BVH; 0 = theo bậc).
//   Ghi đè chỉ trong lúc vẽ: truocVe đặt giá trị, sauVe trả lại giá trị cũ, nên trạng thái của bàn (bậc, chế độ phân
//   cực, soi lúp) không bị đổi. Đá nhận ra theo uniform: vật liệu có uKxgSacSai (khúc xạ giả, bậc Vừa/Thấp) hoặc
//   ShaderMaterial có uSoNay (BVH, bậc Cao). Quét lại cảnh mỗi 30 khung (đá đổi vật liệu khi đổi bậc, chế độ).
import * as THREE from 'three';
import Stats from 'stats-gl';
import GUI from 'lil-gui';
import type { Bac } from '../hop-dong';

export type CongCuGoLoi = {
  /** Gọi ngay trước lượt vẽ của khung. */
  truocVe(): void;
  /** Gọi ngay sau lượt vẽ. */
  sauVe(): void;
  huy(): void;
};

export type TuyChonGoLoi = {
  khung: HTMLElement;
  renderer: THREE.WebGLRenderer;
  canh: THREE.Scene;
  layBac(): Bac;
  datBac(b: Bac): void;
  yeuCauVe(): void;
  giuVe(id: string, bat: boolean): void;
};

type UniformSo = THREE.IUniform<number>;
/** Một viên đá tìm thấy trong cảnh: vật liệu và các uniform cần chỉnh. */
type Da =
  | { loai: 'gia'; m: THREE.MeshPhysicalMaterial; sacSai: UniformSo; nay: UniformSo }
  | { loai: 'bvh'; m: THREE.ShaderMaterial; lech: THREE.IUniform<number[]>; nay: UniformSo; sang: UniformSo };

const TEN_BAC: Record<string, Bac> = { Cao: 'cao', Vừa: 'vua', Thấp: 'thap' };

export function taoCongCuGoLoi(o: TuyChonGoLoi): CongCuGoLoi {
  const { renderer, canh } = o;
  const gl = renderer.getContext();

  // ---- stats-gl ----
  const stats = new Stats({ trackGPU: true, logsPerSecond: 4, graphsPerSecond: 30, samplesLog: 40, samplesGraph: 10, precision: 2 });
  stats.dom.style.cssText += ';position:fixed;left:0;top:0;z-index:10000;';
  document.body.append(stats.dom);
  if (gl instanceof WebGL2RenderingContext) {
    stats.init(gl).catch((e: unknown) => console.info('[go-loi] stats-gl không khởi tạo được', e));
  }

  // ---- tham số ----
  const ts = { sang: 1, tanSac: 1, nay: 0, lienTuc: false, dangVe: '—' };
  const bacGui = {
    get bac(): string {
      const b = o.layBac();
      return Object.keys(TEN_BAC).find((k) => TEN_BAC[k] === b) ?? 'Cao';
    },
    set bac(t: string) {
      const b = TEN_BAC[t];
      if (b) o.datBac(b);
    },
  };

  const gui = new GUI({ title: 'Gỡ lỗi 3D' });
  gui.domElement.style.zIndex = '10000';
  gui.add(bacGui, 'bac', Object.keys(TEN_BAC)).name('Bậc').listen();
  gui.add(ts, 'lienTuc').name('Vẽ liên tục').onChange((v: boolean) => o.giuVe('go-loi', v));
  const thuMuc = gui.addFolder('Vật liệu đá');
  thuMuc.add(ts, 'dangVe').name('Đang vẽ').listen().disable();
  thuMuc.add(ts, 'sang', 0, 3, 0.05).name('Sáng ×').onChange(o.yeuCauVe);
  thuMuc.add(ts, 'tanSac', 0, 5, 0.1).name('Tán sắc ×').onChange(o.yeuCauVe);
  thuMuc.add(ts, 'nay', 0, 5, 1).name('Lượt nảy (0 = theo bậc)').onChange(o.yeuCauVe);
  thuMuc.add({ datLai() { ts.sang = 1; ts.tanSac = 1; ts.nay = 0; gui.controllersRecursive().forEach((c) => c.updateDisplay()); o.yeuCauVe(); } }, 'datLai').name('Đặt lại');

  // ---- tìm đá ----
  let da: Da[] = [];
  let demKhung = 0;
  /** onBeforeRender gốc của vật liệu BVH (đã bọc để nhân sangMT sau khi vật liệu tự đặt). */
  const goc = new Map<THREE.ShaderMaterial, THREE.Material['onBeforeRender']>();
  let dangGhiDe = false;

  function bocBvh(m: THREE.ShaderMaterial, sang: UniformSo) {
    if (goc.has(m)) return;
    const f = m.onBeforeRender;
    goc.set(m, f);
    m.onBeforeRender = function (this: THREE.Material, ...a: Parameters<THREE.Material['onBeforeRender']>) {
      f.apply(this, a);
      if (dangGhiDe) sang.value *= ts.sang;
    };
  }

  function quet() {
    const moi: Da[] = [];
    const thay = new Set<THREE.Material>();
    canh.traverse((x) => {
      const mesh = x as THREE.Mesh;
      if (!mesh.isMesh || !mesh.visible) return;
      const ds = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of ds) {
        if (!m || thay.has(m)) continue;
        thay.add(m);
        const sm = m as THREE.ShaderMaterial;
        if (sm.isShaderMaterial && sm.uniforms?.uSoNay && sm.uniforms.uLech && sm.uniforms.sangMT) {
          bocBvh(sm, sm.uniforms.sangMT as UniformSo);
          moi.push({ loai: 'bvh', m: sm, lech: sm.uniforms.uLech as THREE.IUniform<number[]>, nay: sm.uniforms.uSoNay as UniformSo, sang: sm.uniforms.sangMT as UniformSo });
          continue;
        }
        if ((m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
          // Uniform vá trong onBeforeCompile nằm ở thuộc tính chương trình của renderer (cùng đối tượng IUniform).
          const u = (renderer.properties.get(m) as { uniforms?: Record<string, THREE.IUniform> }).uniforms;
          if (u?.uKxgSacSai && u.uKxgNay) {
            moi.push({ loai: 'gia', m: m as THREE.MeshPhysicalMaterial, sacSai: u.uKxgSacSai as UniformSo, nay: u.uKxgNay as UniformSo });
          }
        }
      }
    });
    da = moi;
    ts.dangVe = da.length ? [...new Set(da.map((d) => (d.loai === 'bvh' ? 'khúc xạ BVH' : 'khúc xạ giả')))].join(', ') : 'không thấy đá';
  }

  // Giá trị gốc để trả lại sau lượt vẽ.
  let luu: (() => void)[] = [];
  function apDung() {
    luu = [];
    if (ts.sang === 1 && ts.tanSac === 1 && ts.nay === 0) return;
    dangGhiDe = true;
    for (const d of da) {
      if (d.loai === 'gia') {
        const { m, sacSai, nay } = d;
        const e = m.envMapIntensity, s = sacSai.value, n = nay.value;
        luu.push(() => { m.envMapIntensity = e; sacSai.value = s; nay.value = n; });
        m.envMapIntensity = e * ts.sang;
        sacSai.value = s * ts.tanSac;
        if (ts.nay > 0) nay.value = Math.min(4, ts.nay); // vòng lặp trong shader tối đa 4
      } else {
        const { lech, nay } = d;
        const l = lech.value.slice(), n = nay.value;
        luu.push(() => { for (let i = 0; i < l.length; i++) lech.value[i] = l[i]; nay.value = n; });
        for (let i = 0; i < l.length; i++) lech.value[i] = l[i] * ts.tanSac;
        if (ts.nay > 0) nay.value = Math.min(5, ts.nay); // SO_NAY_MAX của khuc-xa-bvh.ts
        // sangMT: nhân trong onBeforeRender đã bọc (vật liệu tự đặt lại mỗi khung).
      }
    }
  }

  let daHuy = false;
  return {
    truocVe() {
      if (daHuy) return;
      if (demKhung++ % 30 === 0) quet();
      apDung();
      stats.begin();
    },
    sauVe() {
      if (daHuy) return;
      stats.end();
      stats.update();
      dangGhiDe = false;
      for (const f of luu) f();
      luu = [];
    },
    huy() {
      if (daHuy) return;
      daHuy = true;
      o.giuVe('go-loi', false);
      for (const [m, f] of goc) m.onBeforeRender = f;
      goc.clear();
      da = [];
      gui.destroy();
      try { stats.dispose(); } catch { /* context đã mất */ }
      stats.dom.remove();
    },
  };
}

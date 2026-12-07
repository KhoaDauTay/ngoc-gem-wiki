// Ngữ cảnh vẽ dùng chung cho bàn thẩm định và Kho (V15, P2): renderer theo bậc chất lượng, cảnh, máy quay, vòng
// vẽ theo yêu cầu (đứng yên thì không vẽ khung nào), dừng khi khuất màn hình hay tab ẩn, mất context.
// Logic vòng vẽ chuyển nguyên từ ban-3d.ts V14 (canVe / conDong / bongCan, nghỉ tối đa 30 khung/giây).
// Thêm ở V15: thông số theo bậc (Cao / Vừa / Thấp), compileAsync trước khung đầu, đo 2 giây đầu (bỏ 30 khung đầu):
// trung vị > 22 ms thì hạ pixelRatio 0,25 một bước, chạm sàn thì hạ bậc; tối đa một lần, ghi khoá ban3d-bac.
// Đợt hiệu ứng 3D (kế hoạch mục 3.1): canvas luôn antialias (Vừa, Thấp vẽ thẳng không composer: hau-ky.ts); màn cảm ứng
// vào Vừa, trần dpr 1,5 (kha-nang.ts). Mẫu đo khung nằm trong vòng cố định (không cấp phát trong vòng vẽ).
// ?debug=hieu-nang: HUD (hieu-nang.ts taoHud) và renderer.info ra console mỗi 5 giây.
// Đợt 3 (biên dịch sẵn toàn bộ): đổi bậc giữa phiên (tự hạ, hay datBac) làm đổi shader (bóng tắt ở Thấp, đá bỏ
// transmission, không còn composer). Vòng vẽ dừng vẽ cho tới khi chuanBiCanh biên dịch xong (tối đa MS_CHO_BAC):
// ảnh đứng yên một lúc thay cho một khung dài biên dịch đồng bộ.
// v3 (3D-Đ7): nghe cả webglcontextrestored, báo khiPhucHoi; bên dùng dựng lại cảnh trên renderer mới. huy() bỏ hẳn
// context (forceContextLoss) để dựng lại nhiều lần không giữ context cũ chờ thu gom.
// v6 (v3 3D-Đ7): tắt lệnh xoá ngay lúc context được trả, không đợi huy(). Khi trả, three dựng lại bộ quản lý GPU của
// renderer cũ (initGLContext), nhưng geometry, texture, render target của cảnh cũ vẫn giữ hàm nghe 'dispose' của bộ cũ,
// trỏ tới buffer, texture của thế hệ context đã mất. Bên dùng dọn chúng trước nc.huy() (ban/index.ts huyTha, Xưởng chờ
// khung dựng lại) là sinh cảnh báo "object does not belong to this context". Tài nguyên dùng chung mức module
// (bong-nuong.ts textureCache, vat-lieu.ts) là đối tượng three, mỗi renderer tự tải lên lại, không giữ handle GL.
// ?debug=mat-context: sau khung đầu, mất context một lần rồi trả (WEBGL_lose_context), mỗi lần nạp trang một lần.
// v7 3D-6: trước khung đầu chỉ biên dịch vật đang hiện (bienDichPhanHien), không compileAsync cả cảnh (biên dịch đồng
// bộ mọi dụng cụ ẩn, phần lớn thời gian chuẩn bị ở 375); đổi bậc chờ phần đầu của chuanBiCanh, phần nền chạy sau.
// Đợt B (thư viện): ?debug=gui nạp động go-loi.ts (stats-gl + lil-gui, chunk riêng) và bao lượt ve() bằng truocVe/sauVe.
import * as THREE from 'three';
import type { Bac, NguCanh, PhanCanh } from '../hop-dong';
import { bacDuoi, duocTuHa, ghiBac, giamChuyenDong } from './kha-nang';
import { bienDichPhanHien, chuanBiCanh, taoHud, type Hud } from '../hieu-nang';
import type { CongCuGoLoi } from './go-loi';

export type TuyChonNguCanh = {
  bac: Bac;
  /** Màu nền cảnh; null = nền trong suốt (Kho). */
  nen: string | null;
  bong: boolean;
  khiMatContext?(): void;
  /**
   * 3D-Đ7: trình duyệt trả lại context sau khi mất (sự kiện webglcontextrestored). Ngữ cảnh này KHÔNG vẽ tiếp
   * (texture sinh bằng GPU như môi trường PMREM, bóng nướng đã mất): bên dùng huy() nó rồi dựng cảnh mới.
   */
  khiPhucHoi?(): void;
  /** Máy quay (tuỳ chọn). Mặc định như bàn V14: fov 34, gần 0,05, xa 60. */
  may?: { fov: number; gan: number; xa: number };
  /** Tự đo khung và hạ bậc (ghi khoá ban3d-bac). Mặc định true; Kho nên đặt false (khoá là của bàn). */
  tuDieuChinh?: boolean;
};

/**
 * Nhịp của vòng vẽ (tuỳ chọn). ban(t): còn việc phải vẽ (hoạt cảnh, thả đá…).
 * nghi(t): chỉ còn hoạt cảnh nền (xoay chậm khi để nghỉ): vẽ tối đa 30 khung/giây.
 */
export type NhipVe = { ban?(t: number): boolean; nghi?(t: number): boolean };

export type NguCanhDayDu = NguCanh & {
  datVe(ve: () => void, phan: PhanCanh[], nhip?: NhipVe): void;
  doiCo(): void;
  /** Nhận trung vị thời gian khung (ms) sau mỗi lần đo (2 giây khung liền, bỏ 30 khung đầu). */
  doFps(cb: (msTrungVi: number) => void): void;
  huy(): void;
  /** Đăng ký hàm gọi mỗi khi khung đổi cỡ hoặc đổi pixelRatio (sau renderer và máy quay). */
  khiDoiCo(cb: (w: number, h: number, dpr: number) => void): void;
  /** Đăng ký hàm gọi khi bậc đổi (tự hạ hoặc datBac). den.ts và hau-ky.ts tự đăng ký. */
  khiDoiBac(cb: (b: Bac) => void): void;
  /** Đổi bậc tại chỗ: pixelRatio, bóng, transmission; báo các phần đã đăng ký. Không ghi khoá. */
  datBac(b: Bac): void;
  /** true sau khi mất context hay đã huỷ. */
  daDung(): boolean;
  /** Bí danh V14: true ở bậc Thấp (lớp ghép cũ tắt bloom khi nhe; Thấp vốn không có composer). */
  nhe: boolean;
};

/** Thông số renderer theo bậc (đặc tả mỹ thuật mục 7; Vừa: trần dpr 1,5, transmission nửa độ phân giải). */
const THONG_SO: Record<Bac, { dpr: number; truyenQua: number; bong: boolean }> = {
  cao: { dpr: 2, truyenQua: 1, bong: true },
  vua: { dpr: 1.5, truyenQua: 0.5, bong: true },
  thap: { dpr: 1, truyenQua: 0.5, bong: false },
};
const SAN_DPR = 1;
const BUOC_DPR = 0.25;
const KHUNG_BO = 30;
const MS_DO = 2000;
const NGUONG_MS = 22;
const SO_MAU_TOI_DA = 512; // 2 giây ở 240 Hz vẫn đủ chỗ
/** Chờ tối đa (ms) biên dịch lại sau khi đổi bậc; quá thì vẽ tiếp (phần còn lại biên dịch khi vẽ). */
const MS_CHO_BAC = 2500;

const debugHieuNang = () => {
  try {
    return new URLSearchParams(location.search).get('debug') === 'hieu-nang';
  } catch {
    return false;
  }
};

const debugGui = () => {
  try {
    return new URLSearchParams(location.search).get('debug') === 'gui';
  } catch {
    return false;
  }
};

const THU_BAC: Bac[] = ['thap', 'vua', 'cao'];

/** Lệnh xoá đối tượng GPU của WebGL2. Gán hàm rỗng trên chính đối tượng context (che hàm của prototype). */
const LENH_XOA = [
  'deleteBuffer', 'deleteTexture', 'deleteFramebuffer', 'deleteRenderbuffer', 'deleteProgram', 'deleteShader',
  'deleteVertexArray', 'deleteQuery', 'deleteSampler', 'deleteTransformFeedback', 'deleteSync',
] as const;
function tatLenhXoa(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const g = gl as unknown as Record<string, unknown>;
  for (const k of LENH_XOA) if (typeof g[k] === 'function') g[k] = () => {};
}

const debugMatContext = () => {
  try {
    return new URLSearchParams(location.search).get('debug') === 'mat-context';
  } catch {
    return false;
  }
};
/** ?debug=mat-context đã chạy trong lần nạp trang này: cảnh dựng lại sau khi trả không mất thêm lần nữa. */
let daThuMatContext = false;
function thuMatContext(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  if (daThuMatContext || !debugMatContext()) return;
  daThuMatContext = true;
  window.setTimeout(() => {
    const ext = gl.getExtension('WEBGL_lose_context');
    if (!ext) { console.info('[mat-context] không có WEBGL_lose_context'); return; }
    console.info('[mat-context] loseContext');
    ext.loseContext();
    window.setTimeout(() => {
      console.info('[mat-context] restoreContext');
      ext.restoreContext();
    }, 1000);
  }, 1500);
}

export function taoNguCanh(khung: HTMLElement, o: TuyChonNguCanh): NguCanhDayDu {
  const giam = giamChuyenDong();
  let bac: Bac = o.bac;
  // Vừa, Thấp vẽ thẳng (không composer) nên khử răng cưa bằng MSAA của canvas. Cao khử ở render target của composer;
  // canvas vẫn tạo antialias vì antialias không đổi được sau khi tạo context mà bàn có thể tự hạ Cao → Vừa giữa phiên.
  // (RT transmission của three luôn 4 mẫu, không phụ thuộc cờ này.)
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: o.nen === null, powerPreference: 'high-performance' });
  const dprGoc = (b: Bac) => Math.min(devicePixelRatio || 1, THONG_SO[b].dpr);
  renderer.setPixelRatio(dprGoc(bac));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.transmissionResolutionScale = THONG_SO[bac].truyenQua;
  renderer.shadowMap.enabled = o.bong && THONG_SO[bac].bong;
  renderer.shadowMap.type = THREE.PCFShadowMap; // PCF + shadow.radius (PCFSoft bỏ qua radius)
  renderer.shadowMap.autoUpdate = false; // chỉ vẽ lại bóng khi có vật dịch chuyển
  renderer.shadowMap.needsUpdate = true;
  renderer.info.autoReset = false; // composer gọi render nhiều lần một khung: đặt lại thủ công đầu mỗi khung
  const canvas = renderer.domElement;
  const gl = renderer.getContext();
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.bac = bac;
  khung.append(canvas);

  const canh = new THREE.Scene();
  if (o.nen !== null) canh.background = new THREE.Color(o.nen);
  const mq = o.may ?? { fov: 34, gan: 0.05, xa: 60 };
  const may = new THREE.PerspectiveCamera(mq.fov, 1, mq.gan, mq.xa);

  /** Vẽ theo yêu cầu: bật khi có setter gọi; vòng vẽ tự bật tiếp khi còn lerp chưa hội tụ hay hoạt cảnh. */
  let canVe = true;
  let bongCan = true;
  let conDong = true;
  const giu = new Set<string>();
  let chay = true;
  let sanSang = false; // compileAsync xong (hoặc quá hạn): mới bắt đầu vòng vẽ
  let daHuy = false;
  let matCtx = false;
  let ve: (() => void) | null = null;
  let phan: PhanCanh[] = [];
  let nhip: NhipVe = {};
  const doiCoCb: ((w: number, h: number, dpr: number) => void)[] = [];
  const doiBacCb: ((b: Bac) => void)[] = [];
  const fpsCb: ((ms: number) => void)[] = [];

  function coKhung() {
    const w = khung.clientWidth, h = khung.clientHeight;
    if (!w || !h) return;
    const pr = renderer.getPixelRatio();
    renderer.setSize(w, h, false);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    may.aspect = w / h;
    may.updateProjectionMatrix();
    for (const cb of doiCoCb) cb(w, h, pr); // sau renderer và máy quay: phép chiếu đã theo tỉ lệ mới
    canVe = true;
  }
  const ro = new ResizeObserver(coKhung);
  ro.observe(khung);

  // ---- Đo khung và tự hạ (một lần) ----
  const tuDieuChinh = (o.tuDieuChinh ?? true) && duocTuHa();
  let daChot = false; // đã chốt: đủ nhanh, hoặc đã hạ bậc (tối đa một lần)
  let soKhungBo = KHUNG_BO;
  const mau = new Float64Array(SO_MAU_TOI_DA);
  let soMau = 0;
  let tongMau = 0;
  let khungTruocVe = false; // khung rAF trước có vẽ (để chỉ đo khoảng giữa hai khung vẽ liền nhau)
  function ghiMau(ms: number) {
    if (soKhungBo > 0) { soKhungBo--; return; }
    if (ms > 100) return; // khựng do tab, GC: bỏ
    if (soMau < SO_MAU_TOI_DA) mau[soMau++] = ms;
    tongMau += ms;
    if (tongMau < MS_DO) return;
    const trungVi = soMau ? mau.subarray(0, soMau).sort()[soMau >> 1] : 0;
    soMau = 0;
    tongMau = 0;
    for (const cb of fpsCb) cb(trungVi);
    if (!tuDieuChinh || daChot) return;
    if (trungVi <= NGUONG_MS) { daChot = true; return; } // đủ nhanh: chốt, không đo để hạ nữa
    const pr = renderer.getPixelRatio();
    if (pr - BUOC_DPR >= SAN_DPR - 1e-6) {
      renderer.setPixelRatio(pr - BUOC_DPR);
      coKhung();
      soKhungBo = 10; // đo lại sau khi đổi
    } else if (bac !== 'thap') {
      daChot = true;
      const moi = bacDuoi(bac);
      ghiBac(moi);
      datBac(moi);
      if (debugHieuNang()) console.info(`[hieu-nang] trung vị ${trungVi.toFixed(1)} ms: hạ bậc xuống ${moi}`);
    } else daChot = true;
  }

  function datBac(b: Bac) {
    if (b === bac) return;
    const len = THU_BAC.indexOf(b) > THU_BAC.indexOf(bac); // đổi lên bậc cao hơn: trả pixelRatio của bậc mới
    bac = b;
    nc.bac = b;
    nc.nhe = b === 'thap';
    canvas.dataset.bac = b;
    renderer.setPixelRatio(len ? dprGoc(b) : Math.min(renderer.getPixelRatio(), dprGoc(b)));
    renderer.transmissionResolutionScale = THONG_SO[b].truyenQua;
    const bong = o.bong && THONG_SO[b].bong;
    if (bong !== renderer.shadowMap.enabled) {
      renderer.shadowMap.enabled = bong;
      // Đổi bóng làm đổi shader: đánh dấu mọi vật liệu cần biên dịch lại.
      canh.traverse((x) => {
        const m = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(m)) m.forEach((v) => { v.needsUpdate = true; });
        else if (m) m.needsUpdate = true;
      });
    }
    for (const cb of doiBacCb) cb(b);
    coKhung();
    bongCan = true;
    bienDichSauDoiBac();
  }

  /** Dừng vẽ trong lúc biên dịch biến thể của bậc mới (lượt đổi sau thay lượt trước). */
  let choBac = 0;
  function bienDichSauDoiBac() {
    if (daHuy || matCtx) return;
    const luot = ++choBac;
    let xong = false;
    const moi = () => {
      if (xong) return;
      xong = true;
      if (luot !== choBac) return;
      choBac = 0;
      canVe = true;
      bongCan = true;
    };
    window.setTimeout(moi, MS_CHO_BAC);
    chuanBiCanh(renderer, canh, may).then(moi, moi);
  }

  let truoc = 0;
  let daVe = 0;
  let idVe = 0;
  let frameSauVe = -1; // renderer.info.render.frame ngay sau khung vẽ gần nhất
  function vongVe(t: number) {
    if (!chay || !ve) return;
    idVe = requestAnimationFrame(vongVe);
    if (choBac) { truoc = 0; khungTruocVe = false; return; } // đang biên dịch cho bậc mới: giữ ảnh cũ
    // L19: khung chưa có cỡ (Kho lần nạp đầu, phần tử ẩn) hay tab ẩn: bỏ lượt vẽ (tránh GL_INVALID_FRAMEBUFFER_OPERATION
    // với framebuffer cỡ 0). Giữ canVe: khi có cỡ lại, ResizeObserver gọi coKhung và vòng vẽ vẽ ngay.
    if (document.hidden || !khung.clientWidth || !khung.clientHeight || !gl.drawingBufferWidth || !gl.drawingBufferHeight) {
      truoc = 0;
      khungTruocVe = false;
      return;
    }
    // Có lượt render() ngoài vòng vẽ (phần nền của chuanBiCanh, vẽ thử, chụp phụ) từ khung vẽ trước: các lượt đó có
    // thể đụng framebuffer của canvas (khung trình bày ra đen/xám) mà không ai xin vẽ lại. Vẽ lại một khung cho chắc.
    if (renderer.info.render.frame !== frameSauVe) canVe = true;
    const quay = nhip.nghi?.(t) ?? false;
    const coViec = canVe || conDong || giu.size > 0 || (nhip.ban?.(t) ?? false);
    if (!coViec && !quay) {
      truoc = 0; // đứng yên: không vẽ (GPU nghỉ)
      khungTruocVe = false;
      return;
    }
    if (!coViec && t - daVe < 1000 / 30 - 2) { khungTruocVe = false; return; } // chỉ còn hoạt cảnh nền: ≤ 30 khung/giây
    // Chỉ đo khoảng giữa hai khung vẽ liền nhau ở nhịp đầy (không đo nhịp nghỉ 30 khung/giây).
    const lien = khungTruocVe && coViec && truoc > 0;
    if (lien) ghiMau(t - truoc);
    khungTruocVe = coViec;
    daVe = t;
    const dtTho = truoc ? t - truoc : 16;
    const dt = Math.min(0.05, dtTho / 1000);
    truoc = t;
    let dong = false;
    for (const p of phan) if (p.capNhat?.(dt, t, dtTho)) dong = true;
    if (bongCan) renderer.shadowMap.needsUpdate = true;
    renderer.info.reset();
    hud?.truocVe();
    goLoi?.truocVe();
    ve();
    goLoi?.sauVe();
    hud?.sauVe(lien ? dtTho : 0);
    canVe = false;
    bongCan = false;
    conDong = dong;
    for (const p of phan) p.sauVe?.(t);
    frameSauVe = renderer.info.render.frame;
  }
  const batDau = () => {
    if (!chay || !sanSang || !ve || daHuy || matCtx) return;
    cancelAnimationFrame(idVe);
    truoc = 0;
    khungTruocVe = false;
    canVe = true;
    idVe = requestAnimationFrame(vongVe);
    thuMatContext(gl);
  };
  const datChay = (bat: boolean) => {
    if (daHuy || matCtx) bat = false;
    if (bat === chay) return;
    chay = bat;
    if (bat) batDau();
    else {
      cancelAnimationFrame(idVe);
      truoc = 0;
      khungTruocVe = false;
    }
  };
  let trongMan = true;
  // Một lượt gọi có thể gom nhiều entry theo thứ tự thời gian: trạng thái hiện tại là entry cuối.
  const io = new IntersectionObserver((es) => {
    const e = es[es.length - 1];
    if (!e) return;
    trongMan = e.isIntersecting;
    datChay(trongMan && !document.hidden);
  });
  const khiDoiTab = () => datChay(trongMan && !document.hidden);
  const khiMatContext = (e: Event) => {
    e.preventDefault();
    datChay(false);
    matCtx = true;
    o.khiMatContext?.();
  };
  canvas.addEventListener('webglcontextlost', khiMatContext);
  const khiPhucHoi = () => {
    if (daHuy || !matCtx) return;
    // Ngữ cảnh này không vẽ lại (batDau chặn khi matCtx): mọi lệnh xoá từ đây là trên đối tượng của thế hệ cũ.
    tatLenhXoa(gl);
    o.khiPhucHoi?.();
  };
  canvas.addEventListener('webglcontextrestored', khiPhucHoi);

  let henDebug = 0;
  let hud: Hud | null = null;
  if (debugHieuNang()) {
    try { hud = taoHud(khung, renderer, () => bac); } catch (e) { console.info('[hieu-nang] không tạo được HUD', e); }
    henDebug = window.setInterval(() => {
      const i = renderer.info;
      console.info('[hieu-nang]', {
        bac, dpr: renderer.getPixelRatio(), frame: i.render.frame, calls: i.render.calls, triangles: i.render.triangles,
        geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length ?? 0,
      });
    }, 5000);
  }

  let goLoi: CongCuGoLoi | null = null;
  if (debugGui()) {
    import('./go-loi').then(
      ({ taoCongCuGoLoi }) => {
        if (daHuy) return;
        goLoi = taoCongCuGoLoi({
          khung, renderer, canh, layBac: () => bac, datBac, yeuCauVe: () => { canVe = true; },
          giuVe: (id, bat) => nc.giuVe(id, bat),
        });
        canVe = true;
      },
      (e) => console.info('[go-loi] không nạp được công cụ gỡ lỗi', e),
    );
  }

  const nc: NguCanhDayDu = {
    renderer, canh, may, canvas, bac, giam, nhe: bac === 'thap',
    yeuCauVe() { canVe = true; },
    giuVe(id, bat) {
      if (bat) giu.add(id);
      else giu.delete(id);
      canVe = true;
    },
    yeuCauBong() { bongCan = true; },
    datVe(h, ds, n = {}) {
      ve = h;
      phan = ds;
      nhip = n;
      io.observe(khung);
      document.addEventListener('visibilitychange', khiDoiTab);
      chay = !document.hidden;
      // Biên dịch shader trước khung đầu (không chặn quá 1,5 s: máy không có KHR_parallel_shader_compile vẫn chạy).
      // v7 3D-6: chỉ vật đang hiện (bienDichPhanHien, dưới cờ chuẩn bị); dụng cụ ẩn để chuanBiCanh lo ở phần nền.
      let xong = false;
      const moi = () => {
        if (xong) return;
        xong = true;
        sanSang = true;
        batDau();
      };
      window.setTimeout(moi, 1500);
      bienDichPhanHien(renderer, canh, may).then(moi, moi);
    },
    doiCo: coKhung,
    khiDoiCo(cb) { doiCoCb.push(cb); },
    khiDoiBac(cb) { doiBacCb.push(cb); },
    datBac,
    doFps(cb) { fpsCb.push(cb); },
    daDung: () => daHuy || matCtx,
    huy() {
      if (daHuy) return;
      daHuy = true;
      chay = false;
      cancelAnimationFrame(idVe);
      window.clearInterval(henDebug);
      hud?.huy();
      hud = null;
      goLoi?.huy();
      goLoi = null;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', khiDoiTab);
      canvas.removeEventListener('webglcontextlost', khiMatContext);
      canvas.removeEventListener('webglcontextrestored', khiPhucHoi);
      // v4: context đã mất (dù đã trả lại) thì buffer, texture, program cũ thuộc thế hệ context trước; gl.delete* trên
      // chúng chỉ sinh cảnh báo "object does not belong to this context". Context này sắp bỏ hẳn nên tắt lệnh xoá
      // (đã trả thì khiPhucHoi đã tắt; mất mà chưa trả thì tắt ở đây).
      if (matCtx) tatLenhXoa(gl);
      // Một phần ném lỗi không được chặn phần dọn renderer bên dưới (context WebGL sống có giới hạn).
      for (const p of phan) {
        try { p.huy(); } catch (e) { console.error('[3d] huỷ phần cảnh lỗi', e); }
      }
      doiCoCb.length = 0;
      doiBacCb.length = 0;
      fpsCb.length = 0;
      renderer.dispose();
      // Trả context ngay (trình duyệt giới hạn số context sống); đang mất thì loseContext báo lỗi nên bỏ qua.
      try { if (!gl.isContextLost()) renderer.forceContextLoss(); } catch { /* không có WEBGL_lose_context */ }
      canvas.remove();
    },
  };
  return nc;
}

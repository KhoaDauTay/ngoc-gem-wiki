// P12 (V15) Mượt và hiệu năng, dùng chung cho bàn thẩm định và Kho.
//
// chuanBiCanh: biên dịch shader của MỌI vật liệu trong cảnh (kể cả dụng cụ đang ẩn, đèn đang tắt) và đưa
// texture, bộ đệm hình, bóng, render target khúc xạ lên GPU trước khi mở bàn, để lần đầu bấm dụng cụ không
// giật. Gọi trước khi ẩn chữ "Đang dọn bàn".
//
// taoBoDieuTiet: hạ pixelRatio từng bậc 0,25 khi khung dài hơn 20 ms liên tục, nâng lại khi ổn lâu; bỏ qua
// khung khi tab ẩn hay canvas ra khỏi màn hình. Dưới ?debug=1 (hoặc ?debug=hieu-nang) in khung dài
// (PerformanceObserver 'long-animation-frame', không có thì 'longtask') và mỗi lần đổi tỉ lệ ra console.
import * as THREE from 'three';
import type { Bac } from './hop-dong';

const DEBUG = (() => {
  try {
    const d = new URLSearchParams(location.search).get('debug');
    return d === '1' || d === 'hieu-nang';
  } catch {
    return false;
  }
})();
const ghiLog = (...a: unknown[]) => { if (DEBUG) console.info('[hieu-nang]', ...a); };

/** Chờ tối đa (ms) cho shader biên dịch song song; quá thì cho mở bàn, phần còn lại biên dịch dần. */
const CHO_TOI_DA = 6000;
/** Số đèn đang tắt được thử bật riêng từng cái để biên dịch sẵn biến thể theo số đèn. */
const DEN_THU_TOI_DA = 6;

type DoiTuongCoVatLieu = THREE.Object3D & { material?: THREE.Material | THREE.Material[] };

function laVatVe(o: THREE.Object3D): o is DoiTuongCoVatLieu {
  const x = o as unknown as Record<string, unknown>;
  return !!(x.isMesh || x.isPoints || x.isLine || x.isSprite);
}

/** Đặt o và mọi tổ tiên hiện; ghi lại cái nào đã đổi để trả về. */
function hienCaNhanh(o: THREE.Object3D, daDoi: THREE.Object3D[]) {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) {
    if (!p.visible) { p.visible = true; daDoi.push(p); }
  }
}
function traLai(ds: THREE.Object3D[]) {
  for (const o of ds) o.visible = false;
  ds.length = 0;
}

/**
 * Biên dịch trước mọi shader của cảnh (bản vẽ ra màn hình và bản vẽ vào render target của hậu kỳ), ở trạng
 * thái đèn hiện tại, khi mọi đèn đều bật, và khi từng đèn đang tắt bật riêng; rồi vẽ thử một lần vào render
 * target 1×1 với mọi vật hiện, không cắt theo khung nhìn, để tải texture, bộ đệm hình, vật liệu bóng và
 * render target khúc xạ. Trạng thái hiện/ẩn, frustumCulled, render target đang đặt được trả nguyên. Không
 * ném lỗi (mất context, trình duyệt cũ): khi lỗi thì bỏ qua, bàn vẫn mở được.
 */
export async function chuanBiCanh(renderer: THREE.WebGLRenderer, canh: THREE.Scene, camera: THREE.Camera): Promise<void> {
  const bd = performance.now();
  try {
    if (renderer.getContext().isContextLost()) return;
  } catch {
    return;
  }

  const an: THREE.Object3D[] = [];
  const denTat: THREE.Object3D[] = [];
  canh.traverse((o) => {
    if (!o.visible) an.push(o);
  });
  // Đèn không tới được bằng traverseVisible (tự ẩn hoặc nằm trong nhóm ẩn).
  const denHien = new Set<THREE.Object3D>();
  canh.traverseVisible((o) => { if ((o as THREE.Light).isLight) denHien.add(o); });
  canh.traverse((o) => { if ((o as THREE.Light).isLight && !denHien.has(o)) denTat.push(o); });

  const rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true });
  const rtCu = renderer.getRenderTarget();
  const cho: Promise<unknown>[] = [];
  const daDoi: THREE.Object3D[] = [];

  // compile() phần đồng bộ tạo program ngay; chỉ phần chờ là bất đồng bộ, nên trả trạng thái hiện/ẩn liền sau.
  const bienDich = () => {
    try {
      renderer.setRenderTarget(null);
      cho.push(renderer.compileAsync(canh, camera));
      renderer.setRenderTarget(rt); // biến thể không tone mapping, không sRGB: đường vẽ qua composer
      cho.push(renderer.compileAsync(canh, camera));
    } catch (e) {
      ghiLog('compileAsync lỗi', e);
    } finally {
      renderer.setRenderTarget(rtCu);
    }
  };

  try {
    // 1. Trạng thái hiện tại (compile duyệt mọi vật kể cả vật ẩn; đèn theo trạng thái hiện).
    bienDich();
    // 2. Từng đèn đang tắt bật riêng (ví dụ đèn UV, đèn natri).
    for (const d of denTat.slice(0, DEN_THU_TOI_DA)) {
      hienCaNhanh(d, daDoi);
      bienDich();
      traLai(daDoi);
    }
    // 3. Mọi đèn và vật cùng bật.
    if (an.length) {
      for (const o of an) o.visible = true;
      try { bienDich(); } finally { for (const o of an) o.visible = false; }
    }

    let hetGio = 0;
    await Promise.race([
      Promise.all(cho),
      new Promise<void>((r) => { hetGio = window.setTimeout(() => { ghiLog('quá giờ chờ biên dịch'); r(); }, CHO_TOI_DA); }),
    ]);
    clearTimeout(hetGio);

    if (renderer.getContext().isContextLost()) return;

    // 4. Vẽ thử vào render target 1×1: tải texture, VBO, vật liệu bóng, render target khúc xạ.
    // Chụp lại danh sách ẩn SAU khi chờ: trong lúc chờ người chơi có thể đã cầm dụng cụ (vật vừa được hiện
    // không được tắt lại), nên chỉ bật rồi trả đúng những vật đang ẩn lúc này.
    an.length = 0;
    canh.traverse((o) => { if (!o.visible) an.push(o); });
    const catKhung: THREE.Object3D[] = [];
    for (const o of an) o.visible = true;
    canh.traverse((o) => {
      if (laVatVe(o) && o.frustumCulled) { o.frustumCulled = false; catKhung.push(o); }
    });
    const bongCu = renderer.shadowMap.needsUpdate;
    const tuDongCu = renderer.info.autoReset;
    try {
      renderer.shadowMap.needsUpdate = true;
      renderer.info.autoReset = false;
      renderer.setRenderTarget(rt);
      renderer.render(canh, camera);
    } finally {
      renderer.setRenderTarget(rtCu);
      renderer.info.autoReset = tuDongCu;
      // Bóng cần vẽ lại ở khung thật đầu tiên với đúng trạng thái hiện/ẩn.
      renderer.shadowMap.needsUpdate = renderer.shadowMap.autoUpdate ? bongCu : true;
      for (const o of catKhung) o.frustumCulled = true;
      for (const o of an) o.visible = false;
    }
  } catch (e) {
    ghiLog('chuanBiCanh lỗi, bỏ qua', e);
    traLai(daDoi);
  } finally {
    rt.dispose();
    ghiLog(`chuẩn bị cảnh ${Math.round(performance.now() - bd)} ms, ${renderer.info.programs?.length ?? '?'} program`);
  }
}

export type TuyChonDieuTiet = { bac: Bac; onDoi?(tiLe: number): void };
export type BoDieuTiet = {
  /** Gọi mỗi khung đã vẽ, dtMs = khoảng cách giữa hai lần gọi requestAnimationFrame liền nhau (không phải giữa hai lần vẽ). */
  khung(dtMs: number): void;
  dung(): void;
};

/** Sàn pixelRatio theo bậc (không xuống thấp hơn tỉ lệ ban đầu). */
const SAN: Record<Bac, number> = { cao: 1, vua: 0.75, thap: 0.5 };
const BUOC = 0.25;
const NGUONG_CHAM = 20; // ms
const CHAM_DE_HA = 24; // số khung chậm gần như liên tục (~0,5 s) thì hạ
const BO_KHUNG_DAU = 30; // bỏ khung đầu và sau mỗi lần đổi (biên dịch, cấp phát)
const KHUNG_KHE = 100; // dt lớn hơn: khoảng nghỉ của vòng vẽ theo yêu cầu, không phải khung chậm
const TOT = 18; // ms, khung coi là mượt (60 Hz có dao động)
const CHO_NANG_DAU = 3000; // ms mượt liên tục trước khi thử nâng
const CHO_NANG_MAX = 60000;

/**
 * Bộ điều tiết pixelRatio. Trần là tỉ lệ renderer đang có lúc tạo (P2 đã chọn theo bậc), sàn theo bậc.
 * Đổi tỉ lệ bằng renderer.setPixelRatio rồi gọi onDoi(tiLe): bên gọi cần đổi cỡ composer và render target
 * (ví dụ gọi nc.doiCo()) và yêu cầu vẽ lại. Nâng lại mà lại phải hạ ngay thì chờ lâu gấp đôi lần sau (chống
 * dao động).
 */
export function taoBoDieuTiet(renderer: THREE.WebGLRenderer, tc: TuyChonDieuTiet): BoDieuTiet {
  let tran = renderer.getPixelRatio();
  const san = Math.min(tran, SAN[tc.bac]);
  let tiLe = tran;
  let bo = BO_KHUNG_DAU;
  let cham = 0;
  let mvot = 0; // ms mượt cộng dồn
  let choNang = CHO_NANG_DAU;
  let lucNang = -Infinity;
  let anTab = typeof document !== 'undefined' && document.hidden;
  let ngoaiMan = false;
  let daDung = false;
  let soKhung = 0;

  const datLai = () => { bo = BO_KHUNG_DAU; cham = 0; mvot = 0; };

  const doi = (moi: number, lyDo: string) => {
    moi = Math.round(Math.min(tran, Math.max(san, moi)) * 100) / 100;
    if (moi === tiLe) return;
    tiLe = moi;
    try { renderer.setPixelRatio(moi); } catch { /* mất context */ }
    datLai();
    ghiLog(`pixelRatio ${moi} (${lyDo})`);
    tc.onDoi?.(moi);
  };

  const khiDoiTab = () => { anTab = document.hidden; datLai(); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', khiDoiTab);

  let io: IntersectionObserver | null = null;
  try {
    const el = renderer.domElement;
    if (typeof IntersectionObserver !== 'undefined' && el) {
      io = new IntersectionObserver(([e]) => { ngoaiMan = !e.isIntersecting; datLai(); });
      io.observe(el);
    }
  } catch { /* không có canvas thật (thử nghiệm) */ }

  let po: PerformanceObserver | null = null;
  if (DEBUG && typeof PerformanceObserver !== 'undefined') {
    const loai = PerformanceObserver.supportedEntryTypes ?? [];
    const kieu = loai.includes('long-animation-frame') ? 'long-animation-frame' : loai.includes('longtask') ? 'longtask' : null;
    if (kieu) {
      po = new PerformanceObserver((ds) => {
        for (const e of ds.getEntries()) {
          const x = e as PerformanceEntry & { blockingDuration?: number; scripts?: { sourceURL?: string; sourceFunctionName?: string; duration: number }[] };
          const kb = x.scripts
            ?.slice()
            .sort((a, b) => b.duration - a.duration)
            .slice(0, 3)
            .map((s) => `${s.sourceFunctionName || '?'}@${(s.sourceURL || '').split('/').pop()} ${Math.round(s.duration)}ms`);
          console.warn('[hieu-nang] khung dài', Math.round(e.duration), 'ms', x.blockingDuration != null ? `chặn ${Math.round(x.blockingDuration)} ms` : '', kb ?? '');
        }
      });
      try { po.observe({ type: kieu, buffered: false }); } catch { po = null; }
    }
  }

  return {
    khung(dtMs) {
      if (daDung || anTab || ngoaiMan) return;
      // Bên khác (P2 đo lúc đầu, đổi bậc) vừa đặt pixelRatio: lấy đó làm trần mới, không nâng vượt lại.
      const thuc = renderer.getPixelRatio();
      if (Math.abs(thuc - tiLe) > 1e-3) {
        tiLe = thuc;
        tran = thuc;
        datLai();
        ghiLog(`pixelRatio ngoài đổi: ${thuc}`);
      }
      soKhung++;
      if (!(dtMs > 0) || dtMs > KHUNG_KHE) { cham = 0; return; } // khoảng nghỉ: không phải số đo
      if (bo > 0) { bo--; return; }

      if (dtMs > NGUONG_CHAM) {
        cham++;
        mvot = 0;
      } else {
        cham = Math.max(0, cham - 1); // một khung nhanh lẻ không xoá chuỗi chậm
        if (dtMs <= TOT) mvot += dtMs;
      }

      if (cham >= CHAM_DE_HA && tiLe > san) {
        const vuaNang = performance.now() - lucNang < 5000;
        if (vuaNang) choNang = Math.min(CHO_NANG_MAX, choNang * 2);
        doi(tiLe - BUOC, `khung > ${NGUONG_CHAM} ms`);
        return;
      }
      if (mvot >= choNang && tiLe < tran) {
        lucNang = performance.now();
        doi(tiLe + BUOC, 'ổn định');
        return;
      }
      if (mvot >= choNang) mvot = 0;
      if (DEBUG && soKhung % 600 === 0) ghiLog(`pixelRatio ${tiLe}, ${soKhung} khung`);
    },
    dung() {
      if (daDung) return;
      daDung = true;
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', khiDoiTab);
      io?.disconnect();
      po?.disconnect();
    },
  };
}

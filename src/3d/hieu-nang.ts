// P12 (V15) Mượt và hiệu năng, dùng chung cho bàn thẩm định và Kho.
//
// chuanBiCanh: biên dịch shader của MỌI vật liệu trong cảnh (kể cả dụng cụ đang ẩn, đèn đang tắt) và đưa
// texture, bộ đệm hình, bóng, render target khúc xạ lên GPU trước khi mở bàn, để lần đầu bấm dụng cụ không
// giật. Gọi trước khi ẩn chữ "Đang dọn bàn".
// Đợt hiệu ứng 3D (Đợt 3, "biên dịch sẵn toàn bộ"): thêm hai chỗ đăng ký để chủ từng file khai báo phần cảnh chưa gắn:
// - dangKyBienThe(vat, ...vatLieu): vật liệu mà vật sẽ đổi sang sau (ví dụ đá bậc Cao đang dùng vật liệu BVH, sang
//   MeshPhysical khi bật UV hay phân cực). Biên dịch trên bản sao vật (cùng hình, cùng cờ bóng) trong cảnh tạm, đèn và
//   môi trường lấy từ cảnh thật (compile(scene, camera, targetScene)).
// - dangKyChuanBi(vat, fn): việc chuẩn bị riêng (lượt vẽ phụ, RT riêng, cảnh riêng); chuanBiCanh gọi và chờ.
// v2 (3D-Đ2): dangKyBienThe gọi muộn (cảnh đã chuẩn bị) thì biên dịch ngay bằng bienDichTruoc; bienDichTruoc cũng dùng
// trực tiếp được (vat-lieu-da.ts chờ nó rồi mới đổi sang vật liệu BVH). Biên dịch luôn lấy đèn của cảnh thật.
// Và một luật tự động: MeshPhysicalMaterial đang có transmission > 0 được biên dịch thêm bản transmission = 0 (đá, kính
// tắt khúc xạ khi phân cực, UV: USE_TRANSMISSION là một define, đổi là ra chương trình mới).
// Mỗi lần xong ghi mốc programs; HUD đếm chương trình mới sinh ra SAU mốc (tiêu chí "không giật" mục 1) và ghi tên.
// v7 3D-6: chuanBiCanh chia hai phần. Phần đầu (chờ xong mới trả): vật đang hiện (cảnh nghỉ) và nhóm ưu tiên (dụng cụ
// đang cầm, mặc định ?dc= của URL, kèm biến thể của mẫu), biên dịch trên bản sao trong cảnh tạm, rồi vẽ thử phần đó.
// Phần nền: từng nhóm còn lại, từng đèn tắt, mọi đèn cùng bật, vẽ thử toàn cảnh; mỗi lượt một việc, nhường luồng giữa
// hai lượt (requestIdleCallback, không có thì scheduler.yield, setTimeout). Lần chuẩn bị mới của cùng cảnh huỷ phần nền
// cũ. Mọi lời biên dịch trước (chuanBiCanh, bienDichTruoc, renderer.ts) chạy trong trongChuanBi: cờ chung
// globalThis.__chuanBi3d > 0 và khoá chương trình gộp ngay vào mốc, nên HUD và __do3d (trong-trang.js) cùng không tính
// chương trình sinh ra lúc chuẩn bị là "mới sau chuẩn bị".
// v8 3D-2: vật có userData.chuanBiDau (bao thể của mẫu) vào phần đầu dù ẩn. Không có composer thì phần đầu chỉ biên dịch
// bản RT cho vật đục (canBanRt) và vẽ thử ra màn hình trong vùng 1×1. 3D-4: vẽ thử xong thì nướng lại bóng ở trạng
// thái hiện/ẩn thật và tắt cờ, khung thật đầu tiên không vẽ lại bóng; HUD ghi riêng số lần vẽ bóng (callsBong).
//
// taoBoDieuTiet: hạ pixelRatio từng bậc 0,25 khi khung dài hơn 20 ms liên tục, nâng lại khi ổn lâu; bỏ qua
// khung khi tab ẩn hay canvas ra khỏi màn hình. Dưới ?debug=1 (hoặc ?debug=hieu-nang) in khung dài
// (PerformanceObserver 'long-animation-frame', không có thì 'longtask') và mỗi lần đổi tỉ lệ ra console.
//
// taoHud: bảng số đo dưới ?debug=hieu-nang (khung trung vị/p95, GPU ms, draw call và calls theo vật, RT mỗi khung,
// programs, khung dài);
// renderer.ts tạo và gọi quanh lượt vẽ. Số liệu ở globalThis.__hieuNang3d cho script đo (A10).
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

// ---- Đăng ký biến thể và việc chuẩn bị (WeakMap, không ghi vào userData: userData bị JSON hoá khi clone) ----
const BIEN_THE = new WeakMap<THREE.Object3D, Set<THREE.Material>>();
type ViecChuanBi = () => Promise<unknown> | unknown;
const VIEC = new WeakMap<THREE.Object3D, Set<ViecChuanBi>>();

/**
 * Khai báo vật liệu mà `vat` sẽ đổi sang về sau (chưa gắn lúc chuẩn bị). chuanBiCanh biên dịch chúng cho cả đường vẽ ra
 * màn hình và đường vẽ vào render target, với đèn và môi trường của cảnh chứa `vat`. Trả hàm huỷ đăng ký (gọi khi huỷ
 * vật liệu). Vật liệu đang gắn không cần khai báo.
 */
export function dangKyBienThe(vat: THREE.Object3D, ...vatLieu: THREE.Material[]): () => void {
  let ds = BIEN_THE.get(vat);
  if (!ds) BIEN_THE.set(vat, (ds = new Set()));
  const moi: THREE.Material[] = [];
  for (const v of vatLieu) {
    if (!ds.has(v)) moi.push(v);
    ds.add(v);
  }
  // Đăng ký muộn (cảnh chứa vật đã qua chuanBiCanh): biên dịch ngay, không chờ lần chuẩn bị sau (3D-Đ2).
  const goc = gocCanh(vat);
  const noi = goc ? DA_CHUAN_BI.get(goc) : undefined;
  if (noi && goc && moi.length) void bienDichTruoc(noi.renderer, goc, noi.camera, vat, moi);
  return () => { for (const v of vatLieu) ds!.delete(v); };
}

/** Cảnh gốc chứa vật (null khi vật chưa gắn vào cảnh nào). */
function gocCanh(vat: THREE.Object3D): THREE.Scene | null {
  let p = vat;
  while (p.parent) p = p.parent;
  return (p as THREE.Scene).isScene ? (p as THREE.Scene) : null;
}

/** Cảnh đã qua chuanBiCanh ít nhất một lần: renderer, máy quay để biên dịch biến thể đăng ký muộn. */
const DA_CHUAN_BI = new WeakMap<THREE.Scene, { renderer: THREE.WebGLRenderer; camera: THREE.Camera }>();
/** Lần biên dịch riêng của từng (vật, vật liệu) (bienDichTruoc): gọi lại thì chờ đúng lần đó, không biên dịch nữa. */
const DA_BIEN_DICH = new WeakMap<THREE.Object3D, WeakMap<THREE.Material, Promise<void>>>();

/**
 * Biên dịch các vật liệu `vatLieu` cho `vat` trước khi gắn (3D-Đ2): bản sao vật (cùng hình, cùng cờ bóng) trong cảnh tạm,
 * đèn, bóng và môi trường lấy từ `canh` (khoá chương trình của three gồm số đèn, số bóng: biên dịch trong cảnh trống
 * ra khoá khác, lần vẽ thật vẫn biên dịch đồng bộ). Đích như lúc vẽ: màn hình, thêm bản render target khi có composer
 * (datBienDichHaiDich). Xong (hay lỗi, hay quá CHO_TOI_DA) thì resolve; không ném lỗi. Vật liệu đã biên dịch cho vật
 * này rồi thì bỏ qua.
 */
export async function bienDichTruoc(
  renderer: THREE.WebGLRenderer, canh: THREE.Scene, camera: THREE.Camera, vat: THREE.Object3D, vatLieu: THREE.Material[],
): Promise<void> {
  let da = DA_BIEN_DICH.get(vat);
  if (!da) DA_BIEN_DICH.set(vat, (da = new WeakMap()));
  const cho: Promise<void>[] = [];
  const tam = new THREE.Scene();
  const moi: THREE.Material[] = [];
  for (const v of vatLieu) {
    const dang = da.get(v);
    if (dang) { cho.push(dang); continue; }
    const s = banSao(vat, v);
    if (!s) continue;
    moi.push(v);
    tam.add(s);
  }
  if (moi.length) {
    const hua = bienDichCanhTam(renderer, canh, camera, tam);
    for (const v of moi) da.set(v, hua);
    cho.push(hua);
  }
  await Promise.all(cho);
}

async function bienDichCanhTam(renderer: THREE.WebGLRenderer, canh: THREE.Scene, camera: THREE.Camera, tam: THREE.Scene): Promise<void> {
  let hetGio: ReturnType<typeof setTimeout> | undefined;
  try {
    if (renderer.getContext().isContextLost()) return;
    const rtCu = renderer.getRenderTarget();
    let hua: Promise<unknown> = Promise.resolve();
    trongChuanBi(renderer, () => {
      try {
        renderer.setRenderTarget(null);
        hua = renderer.compileAsync(tam, camera, canh);
      } finally {
        renderer.setRenderTarget(rtCu);
      }
    });
    await Promise.race([hua, new Promise<void>((r) => { hetGio = setTimeout(r, CHO_TOI_DA); })]);
    ghiLog(`biên dịch trước ${tam.children.length} vật liệu`);
  } catch (e) {
    ghiLog('biên dịch trước lỗi', e);
  } finally {
    clearTimeout(hetGio);
  }
}

/**
 * Khai báo việc chuẩn bị riêng gắn với `vat` (ví dụ biên dịch lượt vẽ phân cực, RT khúc xạ chất lỏng, máy quay phụ).
 * chuanBiCanh gọi mọi việc của các vật đang nằm trong cảnh (kể cả vật ẩn) và chờ cùng hạn CHO_TOI_DA. Lỗi bị nuốt.
 */
export function dangKyChuanBi(vat: THREE.Object3D, fn: ViecChuanBi): () => void {
  let ds = VIEC.get(vat);
  if (!ds) VIEC.set(vat, (ds = new Set()));
  ds.add(fn);
  return () => { ds!.delete(fn); };
}

// ---- Biên dịch hai đích khi có composer ----
// Bậc Cao vẽ cảnh vào render target của composer (không tone mapping, không sRGB: khoá chương trình khác bản vẽ ra màn
// hình). Các file tự biên dịch sẵn (BVH, lượt phân cực, kính transmission của khúc xạ kế…) gọi compile/compileAsync với
// đích null nên chỉ ra bản màn hình, lần vẽ đầu vẫn biên dịch đồng bộ. Khi hau-ky.ts có composer, renderer.compile được
// bọc: lời gọi với đích null biên dịch thêm bản RT (1×1, tạo một lần). compileAsync của three gọi this.compile nên cũng
// được bọc. chuanBiCanh tự làm cả hai đích nên tắt bọc trong lúc chạy (boQuaHaiDich).
type HaiDich = { bat: boolean; rt: THREE.WebGLRenderTarget | null };
const HAI_DICH = new WeakMap<THREE.WebGLRenderer, HaiDich>();
let boQuaHaiDich = 0;

/**
 * Bật/tắt biên dịch thêm bản render target cho mọi lời gọi compile/compileAsync với đích null (hau-ky.ts gọi khi dựng
 * hay bỏ composer). Bọc renderer.compile một lần; tắt thì giải phóng RT 1×1.
 */
export function datBienDichHaiDich(renderer: THREE.WebGLRenderer, bat: boolean): void {
  let s = HAI_DICH.get(renderer);
  if (!s) {
    s = { bat: false, rt: null };
    HAI_DICH.set(renderer, s);
    const tt = s;
    const goc = renderer.compile;
    renderer.compile = function (scene, camera, targetScene = null) {
      const kq = goc.call(renderer, scene, camera, targetScene);
      if (!tt.bat || boQuaHaiDich > 0 || renderer.getRenderTarget() !== null) return kq;
      tt.rt ??= new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true });
      boQuaHaiDich++;
      try {
        renderer.setRenderTarget(tt.rt);
        for (const m of goc.call(renderer, scene, camera, targetScene)) kq.add(m);
      } catch (e) {
        ghiLog('biên dịch bản RT lỗi', e);
      } finally {
        renderer.setRenderTarget(null);
        boQuaHaiDich--;
      }
      return kq;
    } as typeof renderer.compile;
  }
  s.bat = bat;
  if (!bat && s.rt) {
    s.rt.dispose();
    s.rt = null;
  }
}

/** Mốc sau lần chuẩn bị gần nhất của mỗi renderer (HUD so với chương trình hiện có). */
type MocChuanBi = {
  programs: number;
  /** Phần đầu (tới khi chuanBiCanh trả). */
  ms: number;
  khoa: Map<string, string>;
  /** performance.now() lúc bắt đầu chuẩn bị (HUD đo tới khung đầu). */
  batDau: number;
  /** Tới khi phần nền xong (null: đang chạy hay bị lần chuẩn bị sau huỷ). */
  msNen: number | null;
};
const MOC = new WeakMap<THREE.WebGLRenderer, MocChuanBi>();

type ChuongTrinh = { name?: string; cacheKey?: string };
const dsChuongTrinh = (r: THREE.WebGLRenderer): ChuongTrinh[] => (r.info?.programs as ChuongTrinh[] | null | undefined) ?? [];

type BienChuanBi = { __chuanBi3d?: number };
/** true khi đang trong một lời biên dịch trước (cờ chung với scripts/game/do-3d/trong-trang.js). */
export const dangBienDichTruoc = () => ((globalThis as BienChuanBi).__chuanBi3d ?? 0) > 0;

/**
 * Chạy fn (phần đồng bộ của compile, compileAsync, lượt vẽ thử) dưới cờ chuẩn bị: chương trình sinh ra trong đó là
 * chương trình chuẩn bị, khoá được gộp ngay vào mốc của renderer (nếu đã có mốc). HUD đọc mốc bằng setInterval nên
 * không thể đọc giữa lúc biên dịch và lúc gộp. Lỗi của fn ném tiếp sau khi trả cờ.
 */
export function trongChuanBi<T>(renderer: THREE.WebGLRenderer, fn: () => T): T {
  const g = globalThis as BienChuanBi;
  g.__chuanBi3d = (g.__chuanBi3d ?? 0) + 1;
  try {
    return fn();
  } finally {
    g.__chuanBi3d = Math.max(0, (g.__chuanBi3d ?? 1) - 1);
    gopVaoMoc(renderer);
  }
}

/** Gộp khoá mọi chương trình hiện có vào mốc đang có của renderer (không tạo mốc mới). */
function gopVaoMoc(renderer: THREE.WebGLRenderer) {
  const moc = MOC.get(renderer);
  if (!moc) return;
  let ds: ChuongTrinh[];
  try { ds = dsChuongTrinh(renderer); } catch { return; }
  for (const p of ds) if (p.cacheKey && !moc.khoa.has(p.cacheKey)) moc.khoa.set(p.cacheKey, p.name ?? '');
  moc.programs = Math.max(moc.programs, ds.length);
}

/** Số lần chuẩn bị (phần đầu hoặc phần nền) đang chạy trên mỗi renderer (HUD đếm khung dài trong lúc chuẩn bị). */
const DANG_CHUAN_BI = new WeakMap<THREE.WebGLRenderer, number>();
const doiDangChuanBi = (r: THREE.WebGLRenderer, d: number) => DANG_CHUAN_BI.set(r, Math.max(0, (DANG_CHUAN_BI.get(r) ?? 0) + d));
/** Tên và khoá đầy đủ của một chương trình (__hieuNang3d.programsMoi; script so khoá). */
const tenChuongTrinh = (p: ChuongTrinh) => `${p.name || '?'} [${p.cacheKey ?? ''}]`;

/**
 * So khoá chương trình của three (các phần nối bằng dấu phẩy): các vị trí khác nhau, dạng "i: a → b". Khoá dài khác
 * nhau thì phần thừa ghi "∅". Dùng để tìm vì sao một chương trình sinh sau chuẩn bị (đích vẽ, tone mapping, số đèn…).
 */
export function khacKhoa(a: string, b: string): string[] {
  const x = a.split(','), y = b.split(',');
  const kq: string[] = [];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] !== y[i]) kq.push(`${i}: ${x[i] ?? '∅'} → ${y[i] ?? '∅'}`);
  }
  return kq;
}

/**
 * Khoá đã chuẩn bị gần nhất với khoá mới (cùng tên vật liệu, ít phần khác nhất). null khi không có khoá cùng tên.
 */
export function khoaGanNhat(moi: string, ten: string, daCo: Map<string, string>): { khoa: string; khac: string[] } | null {
  let tot: { khoa: string; khac: string[] } | null = null;
  for (const [k, t] of daCo) {
    if (t !== ten) continue;
    const khac = khacKhoa(k, moi);
    if (!tot || khac.length < tot.khac.length) tot = { khoa: k, khac };
  }
  return tot;
}

const laVatLieuTruyenQua = (m: THREE.Material): m is THREE.MeshPhysicalMaterial =>
  !!(m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial && (m as THREE.MeshPhysicalMaterial).transmission > 0;

/** Có composer (bậc Cao, hau-ky.ts bật datBienDichHaiDich): đường vẽ chính đi qua render target. */
const coComposer = (r: THREE.WebGLRenderer) => !!HAI_DICH.get(r)?.bat;

/**
 * v8 3D-2: vật liệu có cần bản render target không. Có composer thì mọi vật liệu cần. Không có composer (Vừa, Thấp) thì
 * RT duy nhất của lượt chính là RT khúc xạ của three, chỉ vẽ vật đục (renderTransmissionPass: opaqueObjects, three
 * r181); vật trong suốt (transparent) và vật truyền qua (transmission > 0) không cần bản RT ở phần đầu. Lượt RT riêng
 * (bao thể nhoè, khúc xạ chất lỏng) tự biên dịch; phần nền ("cả cảnh") vẫn biên dịch đủ hai đích.
 */
export function canBanRt(vl: THREE.Material, composer: boolean): boolean {
  if (composer) return true;
  if (vl.transparent) return false;
  return !laVatLieuTruyenQua(vl);
}

/** v8 3D-2: vật hay một tổ tiên có userData.chuanBiDau (bao thể của mẫu): biên dịch ở phần đầu dù đang ẩn. */
export function laChuanBiDau(o: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData?.chuanBiDau) return true;
  return false;
}

/** Bản sao tối thiểu để biên dịch: cùng loại vật, cùng hình, cùng cờ ảnh hưởng tới khoá chương trình. */
function banSao(o: THREE.Object3D, vl: THREE.Material): THREE.Object3D | null {
  const x = o as unknown as Record<string, unknown> & { geometry?: THREE.BufferGeometry };
  let s: THREE.Object3D;
  if (x.isInstancedMesh) {
    const im = new THREE.InstancedMesh(x.geometry, vl, 1);
    // Màu theo bản (USE_INSTANCING_COLOR) là một phần khoá chương trình: dùng chung bộ đệm của vật thật.
    im.instanceColor = (o as THREE.InstancedMesh).instanceColor;
    s = im;
  }
  else if (x.isMesh) s = new THREE.Mesh(x.geometry, vl);
  else if (x.isPoints) s = new THREE.Points(x.geometry, vl);
  else if (x.isLineSegments) s = new THREE.LineSegments(x.geometry, vl);
  else if (x.isLine) s = new THREE.Line(x.geometry, vl);
  else if (x.isSprite) s = new THREE.Sprite(vl as THREE.SpriteMaterial);
  else return null;
  s.castShadow = o.castShadow;
  s.receiveShadow = o.receiveShadow;
  return s;
}

function laVatVe(o: THREE.Object3D): o is DoiTuongCoVatLieu {
  const x = o as unknown as Record<string, unknown>;
  return !!(x.isMesh || x.isPoints || x.isLine || x.isSprite);
}

/**
 * Vật chuanBiCanh không được bật/tắt visible (3D-Đ9, Đ10): mesh gốc đang gộp khi nghỉ (userData.anGop: mesh gộp cùng vật
 * liệu đã biên dịch; ghi visible vào nó làm hỏng trạng thái gộp) và đèn ẩn theo bậc (userData.anTheoBac: bậc này không bật).
 */
const giuAn = (o: THREE.Object3D) => !!(o.userData.anGop || o.userData.anTheoBac);

const RONG: THREE.Material[] = [];
function vatLieuCua(o: THREE.Object3D): THREE.Material[] {
  if (!laVatVe(o) || !o.material) return RONG;
  return Array.isArray(o.material) ? o.material : [o.material];
}

/**
 * Bước 4: vẽ mọi vật (kể cả ẩn, không cắt khung) vào RT 1×1. Lỗi của một lượt vẽ (onBeforeRender của vật nào đó ném)
 * được ghi log và nuốt ở đây: trạng thái hiện/ẩn, cắt khung, đích vẽ, autoReset, bóng luôn được trả.
 */
function veThu(
  renderer: THREE.WebGLRenderer, canh: THREE.Scene, camera: THREE.Camera, rt: THREE.WebGLRenderTarget, rtCu: THREE.WebGLRenderTarget | null,
  chon: (o: THREE.Object3D) => boolean = () => true,
) {
  const an: THREE.Object3D[] = [];
  canh.traverse((o) => { if (!o.visible && !giuAn(o) && chon(o)) an.push(o); });
  const catKhung: THREE.Object3D[] = [];
  for (const o of an) o.visible = true;
  canh.traverse((o) => {
    if (laVatVe(o) && o.frustumCulled) { o.frustumCulled = false; catKhung.push(o); }
  });
  const bongCu = renderer.shadowMap.needsUpdate;
  const tuDongCu = renderer.info.autoReset;
  const ve = veMotDiem(renderer, rt, rtCu);
  let loi = false;
  try {
    renderer.shadowMap.needsUpdate = true;
    renderer.info.autoReset = false;
    ve(canh, camera);
  } catch (e) {
    loi = true;
    // Báo cả khi không debug: lỗi này cũng sẽ làm hỏng khung thật khi vật đó hiện.
    console.warn('[hieu-nang] vẽ thử lỗi (một vật trong cảnh ném lỗi khi vẽ):', e);
  } finally {
    renderer.setRenderTarget(rtCu);
    for (const o of catKhung) o.frustumCulled = true;
    for (const o of an) o.visible = false;
  }
  // v8 3D-4: lượt trên vẽ bóng với mọi vật ẩn đang hiện. Nướng lại bóng ngay ở trạng thái hiện/ẩn thật rồi tắt cờ,
  // để khung thật đầu tiên (thường là khung cuối khi bàn đứng yên) không vẽ lại bóng. Vật dịch chuyển sau đó tự gọi
  // yeuCauBong như cũ.
  const sm = renderer.shadowMap as THREE.WebGLShadowMap;
  if (!loi && sm.enabled && !sm.autoUpdate) {
    try {
      sm.needsUpdate = true;
      ve(canh, camera);
      sm.needsUpdate = false;
    } catch (e) {
      ghiLog('nướng bóng sau vẽ thử lỗi', e);
      sm.needsUpdate = true;
    } finally {
      renderer.setRenderTarget(rtCu);
    }
  } else {
    // Bóng cần vẽ lại ở khung thật đầu tiên với đúng trạng thái hiện/ẩn.
    sm.needsUpdate = sm.autoUpdate ? bongCu : true;
  }
  renderer.info.autoReset = tuDongCu;
}

/**
 * Hàm vẽ thử một điểm ảnh. Có composer: vào RT 1×1 (đường vẽ chính đi qua RT). Không có composer (Vừa, Thấp): vẽ ra màn
 * hình, khung nhìn và vùng cắt 1×1 (gl.clear cũng theo vùng cắt), để lượt vẽ thử dùng đúng chương trình màn hình, không
 * buộc biên dịch đồng bộ bản RT của vật trong suốt (v8 3D-2, canBanRt). Renderer không có setViewport (test): vào RT.
 */
function veMotDiem(renderer: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget, rtCu: THREE.WebGLRenderTarget | null) {
  const r = renderer as Partial<THREE.WebGLRenderer>;
  const manHinh = !coComposer(renderer) && typeof r.setViewport === 'function' && typeof r.getViewport === 'function'
    && typeof r.setScissor === 'function' && typeof r.getScissor === 'function' && typeof r.setScissorTest === 'function'
    && typeof r.getScissorTest === 'function';
  return (canh: THREE.Scene, camera: THREE.Camera) => {
    if (!manHinh) {
      renderer.setRenderTarget(rt);
      renderer.render(canh, camera);
      return;
    }
    const vp = renderer.getViewport(new THREE.Vector4());
    const sc = renderer.getScissor(new THREE.Vector4());
    const cat = renderer.getScissorTest();
    try {
      renderer.setRenderTarget(null);
      renderer.setViewport(0, 0, 1, 1);
      renderer.setScissor(0, 0, 1, 1);
      renderer.setScissorTest(true);
      renderer.render(canh, camera);
    } finally {
      renderer.setRenderTarget(null);
      renderer.setViewport(vp);
      renderer.setScissor(sc);
      renderer.setScissorTest(cat);
      renderer.setRenderTarget(rtCu);
    }
  };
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

/** Mã nhóm của mẫu đá trên bàn (ban/index.ts nhomDa.userData.ten): biến thể của mẫu đi cùng dụng cụ đang cầm. */
const NHOM_MAU = 'mau';

/** Nhóm của vật: userData.ten gần nhất (mã dụng cụ, 'mau', 'ban'…); không có thì ''. */
export function nhomCua(o: THREE.Object3D): string {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) {
    const t = p.userData?.ten;
    if (typeof t === 'string' && t) return t;
  }
  return '';
}

export type TuyChonChuanBi = {
  /** Nhóm (userData.ten) biên dịch cùng cảnh nghỉ trong phần đầu. Mặc định: ?dc= của URL (dụng cụ cầm sẵn). */
  uuTien?: readonly string[] | null;
  /** false: chờ cả phần nền rồi mới trả (thử nghiệm). Mặc định true. */
  nen?: boolean;
};

function dcTuUrl(): string[] {
  try {
    const d = new URLSearchParams(location.search).get('dc');
    return d ? [d] : [];
  } catch {
    return [];
  }
}

/** Nhường luồng giữa hai lượt của phần nền. */
function nhuong(): Promise<void> {
  const g = globalThis as {
    requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number;
    scheduler?: { yield?: () => Promise<void> };
  };
  if (typeof g.requestIdleCallback === 'function') return new Promise((r) => { g.requestIdleCallback!(() => r(), { timeout: 400 }); });
  if (typeof g.scheduler?.yield === 'function') return g.scheduler.yield();
  return new Promise((r) => setTimeout(r, 0));
}

/** Chờ mọi promise trong `cho`, tối đa `ms`; không ném lỗi. */
async function choHan(cho: Promise<unknown>[], ms: number): Promise<void> {
  if (!cho.length) return;
  let hen: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    Promise.all(cho).catch(() => undefined),
    new Promise<void>((r) => { hen = setTimeout(() => { ghiLog('quá giờ chờ biên dịch'); r(); }, Math.max(0, ms)); }),
  ]);
  clearTimeout(hen);
}

/** Lần chuẩn bị gần nhất của mỗi cảnh: lần mới huỷ phần nền của lần cũ. */
const LUOT_CANH = new WeakMap<THREE.Scene, number>();
/** Phần nền đang chạy của mỗi cảnh (choChuanBiNen). */
const NEN_CANH = new WeakMap<THREE.Scene, Promise<void>>();

/** Chờ phần nền của lần chuẩn bị gần nhất (không có thì trả ngay). */
export function choChuanBiNen(canh: THREE.Scene): Promise<void> {
  return NEN_CANH.get(canh) ?? Promise.resolve();
}

/**
 * Cảnh tạm chứa bản sao của các vật vẽ được thoả `chon` (hien: vật và mọi tổ tiên đang hiện). Vật không sao được (kiểu
 * lạ) trả trong `le` để biên dịch thẳng.
 */
function canhBanSao(canh: THREE.Scene, chon: (o: THREE.Object3D, hien: boolean) => boolean): { tam: THREE.Scene; le: THREE.Object3D[] } {
  const hien = new Set<THREE.Object3D>();
  canh.traverseVisible((o) => { hien.add(o); });
  const tam = new THREE.Scene();
  const le: THREE.Object3D[] = [];
  canh.traverse((o) => {
    if (!laVatVe(o) || !o.material || !chon(o, hien.has(o))) return;
    for (const vl of vatLieuCua(o)) {
      const s = banSao(o, vl);
      if (s) tam.add(s);
      else le.push(o);
    }
  });
  return { tam, le };
}

/**
 * Phần của `s` cần biên dịch bản RT (v8 3D-2). Cảnh thật và vật lẻ: cả `s`. Cảnh tạm (bản sao) khi không có composer:
 * chuyển bản sao có vật liệu cần bản RT (canBanRt) sang một cảnh tạm khác (gọi SAU lần biên dịch màn hình, lúc chương
 * trình đã tạo); không còn bản nào thì null.
 */
function phanCanRt(renderer: THREE.WebGLRenderer, s: THREE.Object3D, canh: THREE.Scene): THREE.Object3D | null {
  if (s === canh || !(s as THREE.Scene).isScene || coComposer(renderer)) return s;
  const giu = s.children.filter((c) => {
    const ds = vatLieuCua(c);
    return !ds.length || ds.some((m) => canBanRt(m, false));
  });
  if (giu.length === s.children.length) return s;
  if (!giu.length) return null;
  const t = new THREE.Scene();
  for (const c of giu) t.add(c);
  return t;
}

/**
 * Biên dịch `s` (cảnh thật, hay cảnh tạm / một vật với đèn, môi trường của `canh`) cho cả đích màn hình và đích render
 * target, dưới cờ chuẩn bị. Promise đẩy vào `cho`.
 */
function haiDich(
  renderer: THREE.WebGLRenderer, s: THREE.Object3D, camera: THREE.Camera, canh: THREE.Scene,
  rt: THREE.WebGLRenderTarget, rtCu: THREE.WebGLRenderTarget | null, cho: Promise<unknown>[],
) {
  trongChuanBi(renderer, () => {
    boQuaHaiDich++;
    try {
      const dich = s === canh ? null : canh;
      renderer.setRenderTarget(null);
      cho.push(renderer.compileAsync(s, camera, dich));
      const sRt = phanCanRt(renderer, s, canh);
      if (sRt) {
        renderer.setRenderTarget(rt); // biến thể không tone mapping, không sRGB: đường vẽ qua composer, RT khúc xạ
        cho.push(renderer.compileAsync(sRt, camera, dich));
      }
    } catch (e) {
      ghiLog('compileAsync lỗi', e);
    } finally {
      renderer.setRenderTarget(rtCu);
      boQuaHaiDich--;
    }
  });
}

/** Biên dịch bản sao các vật thoả `chon` (cộng vật lẻ biên dịch thẳng), hai đích. */
function haiDichBanSao(
  renderer: THREE.WebGLRenderer, canh: THREE.Scene, camera: THREE.Camera, rt: THREE.WebGLRenderTarget,
  rtCu: THREE.WebGLRenderTarget | null, cho: Promise<unknown>[], chon: (o: THREE.Object3D, hien: boolean) => boolean,
) {
  const { tam, le } = canhBanSao(canh, chon);
  if (tam.children.length) haiDich(renderer, tam, camera, canh, rt, rtCu, cho);
  for (const o of new Set(le)) haiDich(renderer, o, camera, canh, rt, rtCu, cho);
}

/**
 * Biên dịch các vật đang hiện (cảnh nghỉ) trên bản sao, với đèn và môi trường của cảnh thật; không đụng vật ẩn.
 * renderer.ts gọi trước khung đầu (thay cho compileAsync cả cảnh, vốn biên dịch luôn mọi dụng cụ ẩn).
 */
export async function bienDichPhanHien(renderer: THREE.WebGLRenderer, canh: THREE.Scene, camera: THREE.Camera): Promise<void> {
  try {
    if (renderer.getContext().isContextLost()) return;
    const cho: Promise<unknown>[] = [];
    const { tam, le } = canhBanSao(canh, (_o, hien) => hien);
    trongChuanBi(renderer, () => {
      if (tam.children.length) cho.push(renderer.compileAsync(tam, camera, canh));
      for (const o of new Set(le)) cho.push(renderer.compileAsync(o, camera, canh));
    });
    await choHan(cho, CHO_TOI_DA);
  } catch (e) {
    ghiLog('biên dịch phần hiện lỗi', e);
  }
}

/**
 * Biên dịch trước mọi shader của cảnh (bản vẽ ra màn hình và bản vẽ vào render target của hậu kỳ), ở trạng
 * thái đèn hiện tại, khi mọi đèn đều bật, và khi từng đèn đang tắt bật riêng; rồi vẽ thử vào render target 1×1 với
 * mọi vật hiện, không cắt theo khung nhìn, để tải texture, bộ đệm hình, vật liệu bóng và render target khúc xạ.
 * v7 3D-6: trả sau phần đầu (cảnh nghỉ và nhóm ưu tiên); phần còn lại chạy nền (xem đầu file). Trạng thái hiện/ẩn,
 * frustumCulled, render target đang đặt được trả nguyên sau mỗi lượt. Không ném lỗi (mất context, trình duyệt cũ).
 */
export async function chuanBiCanh(
  renderer: THREE.WebGLRenderer, canh: THREE.Scene, camera: THREE.Camera, tc: TuyChonChuanBi = {},
): Promise<void> {
  const bd = performance.now();
  const matCtx = () => {
    try { return renderer.getContext().isContextLost(); } catch { return true; }
  };
  if (matCtx()) return;
  const luot = (LUOT_CANH.get(canh) ?? 0) + 1;
  LUOT_CANH.set(canh, luot);
  const conHieuLuc = () => LUOT_CANH.get(canh) === luot && !matCtx();

  const uu = new Set(tc.uuTien ?? dcTuUrl());
  if (uu.size) uu.add(NHOM_MAU);
  const trongUu = (o: THREE.Object3D) => uu.size > 0 && uu.has(nhomCua(o));
  // v8 3D-2: vật đánh dấu chuanBiDau (bao thể, loé của mẫu) vào phần đầu dù đang ẩn: chương trình có trước mốc.
  const dau = (o: THREE.Object3D) => trongUu(o) || laChuanBiDau(o);

  doiDangChuanBi(renderer, 1);
  let daTraDem = false;
  const traDem = () => { if (!daTraDem) { daTraDem = true; doiDangChuanBi(renderer, -1); } };

  const rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true });
  const rtCu = renderer.getRenderTarget();
  const daDoi: THREE.Object3D[] = [];
  try {
    const cho: Promise<unknown>[] = [];
    // A0. Biến thể, bản transmission 0, việc riêng của nhóm ưu tiên (trước A1: chương trình hiện hành của vật liệu
    //     đang gắn phải là bản đang dùng, A3 kiemBienDich đọc nó).
    bienDichBienThe(renderer, canh, camera, rt, rtCu, cho, dau);
    // A1. Vật đang hiện, mọi vật của nhóm ưu tiên và vật chuanBiDau, trên bản sao, đèn đang bật.
    haiDichBanSao(renderer, canh, camera, rt, rtCu, cho, (o, hien) => hien || dau(o));
    // A2. Từng đèn đang tắt của nhóm ưu tiên bật riêng.
    for (const d of denTat(canh, trongUu).slice(0, DEN_THU_TOI_DA)) {
      hienCaNhanh(d, daDoi);
      try { haiDichBanSao(renderer, canh, camera, rt, rtCu, cho, (o, hien) => hien || trongUu(o)); } finally { traLai(daDoi); }
    }
    await choHan(cho, CHO_TOI_DA);
    if (matCtx()) return;
    // A3. Vẽ thử phần đó (texture, bộ đệm hình, vật liệu bóng, RT khúc xạ): vật ẩn của nhóm ưu tiên hiện tạm.
    const vlTruoc = tapVatLieu(canh);
    trongChuanBi(renderer, () => veThu(renderer, canh, camera, rt, rtCu, trongUu));
    // A4. Vật sinh ra trong lượt vẽ thử (onBeforeRender gắn lượt vẽ phụ): bản sao của chúng.
    const moi = new Set<THREE.Material>();
    canh.traverse((o) => { for (const m of vatLieuCua(o)) if (!vlTruoc.has(m)) moi.add(m); });
    if (moi.size && !matCtx()) {
      cho.length = 0;
      haiDichBanSao(renderer, canh, camera, rt, rtCu, cho, (o) => vatLieuCua(o).some((m) => moi.has(m)));
      await choHan(cho, Math.max(0, CHO_TOI_DA - (performance.now() - bd)));
      ghiLog(`phần đầu: ${moi.size} vật liệu sinh ra khi vẽ thử`);
    }
  } catch (e) {
    ghiLog('chuanBiCanh lỗi, bỏ qua', e);
    traLai(daDoi);
  } finally {
    rt.dispose();
    datMoc(renderer, canh, camera, bd);
  }

  if (!conHieuLuc()) { traDem(); return; }
  const nen = chayNen(renderer, canh, camera, uu, conHieuLuc, bd).catch((e) => ghiLog('phần nền lỗi', e)).finally(traDem);
  NEN_CANH.set(canh, nen);
  if (tc.nen === false) await nen;
}

function tapVatLieu(canh: THREE.Scene): Set<THREE.Material> {
  const s = new Set<THREE.Material>();
  canh.traverse((o) => { for (const m of vatLieuCua(o)) s.add(m); });
  return s;
}

/** Đèn đang tắt (không tới được bằng traverseVisible) thoả `chon`, trừ đèn ẩn theo bậc. */
function denTat(canh: THREE.Scene, chon: (o: THREE.Object3D) => boolean): THREE.Object3D[] {
  const denHien = new Set<THREE.Object3D>();
  canh.traverseVisible((o) => { if ((o as THREE.Light).isLight) denHien.add(o); });
  const ds: THREE.Object3D[] = [];
  canh.traverse((o) => { if ((o as THREE.Light).isLight && !denHien.has(o) && !giuAn(o) && chon(o)) ds.push(o); });
  return ds;
}

/** Mốc mới sau phần đầu (HUD đếm lại từ đây). */
function datMoc(renderer: THREE.WebGLRenderer, canh: THREE.Scene, camera: THREE.Camera, bd: number) {
  let ds: ChuongTrinh[] = [];
  try { ds = dsChuongTrinh(renderer); } catch { /* mất context */ }
  const moc: MocChuanBi = { programs: ds.length, ms: Math.round(performance.now() - bd), khoa: new Map(), batDau: bd, msNen: null };
  for (const p of ds) if (p.cacheKey) moc.khoa.set(p.cacheKey, p.name ?? '');
  MOC.set(renderer, moc);
  DA_CHUAN_BI.set(canh, { renderer, camera });
  ghiLog(`chuẩn bị (phần đầu) ${moc.ms} ms, ${ds.length} program`);
}

type ViecNen = (rt: THREE.WebGLRenderTarget, rtCu: THREE.WebGLRenderTarget | null, cho: Promise<unknown>[]) => void;

/** Một lượt của phần nền: chạy fn, chờ promise biên dịch (trong hạn); dưới ?debug báo lượt đồng bộ dài hơn 50 ms. */
async function luotNen(renderer: THREE.WebGLRenderer, ten: string, fn: ViecNen) {
  const t0 = performance.now();
  const rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true });
  const rtCu = renderer.getRenderTarget();
  const cho: Promise<unknown>[] = [];
  try {
    fn(rt, rtCu, cho);
  } catch (e) {
    ghiLog(`phần nền "${ten}" lỗi`, e);
  }
  const dongBo = performance.now() - t0;
  if (dongBo > 50) ghiLog(`phần nền "${ten}": ${Math.round(dongBo)} ms đồng bộ`);
  await choHan(cho, CHO_TOI_DA);
  rt.dispose();
}

/** Bật tạm mọi vật đang ẩn (trừ giuAn) trong lúc chạy fn. */
function voiMoiVatHien(canh: THREE.Scene, fn: () => void) {
  const an: THREE.Object3D[] = [];
  canh.traverse((o) => { if (!o.visible && !giuAn(o)) an.push(o); });
  for (const o of an) o.visible = true;
  try { fn(); } finally { for (const o of an) o.visible = false; }
  return an.length;
}

/**
 * Phần nền của chuanBiCanh: mỗi việc một lượt, nhường luồng trước mỗi lượt, dừng khi có lần chuẩn bị mới hay mất
 * context. Thứ tự: từng nhóm ngoài ưu tiên (biến thể, bản transmission 0, việc riêng, rồi bản sao mọi vật của nhóm);
 * cả cảnh ở trạng thái hiện tại (chương trình hiện hành của mọi vật liệu về bản đang dùng); từng đèn tắt; mọi đèn và
 * vật cùng bật; vẽ thử toàn cảnh; vật sinh ra khi vẽ thử.
 */
async function chayNen(
  renderer: THREE.WebGLRenderer, canh: THREE.Scene, camera: THREE.Camera, uu: Set<string>, conHieuLuc: () => boolean, bd: number,
): Promise<void> {
  const viec: [string, ViecNen][] = [];
  const nhom = new Set<string>();
  canh.traverse((o) => { const g = nhomCua(o); if (!uu.has(g)) nhom.add(g); });
  for (const g of nhom) {
    const laNhom = (o: THREE.Object3D) => nhomCua(o) === g;
    viec.push([`nhóm ${g || '(không tên)'}`, (rt, rtCu, cho) => {
      bienDichBienThe(renderer, canh, camera, rt, rtCu, cho, laNhom);
      haiDichBanSao(renderer, canh, camera, rt, rtCu, cho, laNhom);
    }]);
  }
  viec.push(['cả cảnh', (rt, rtCu, cho) => haiDich(renderer, canh, camera, canh, rt, rtCu, cho)]);
  for (const d of denTat(canh, () => true).slice(0, DEN_THU_TOI_DA)) {
    viec.push(['một đèn tắt', (rt, rtCu, cho) => {
      const daDoi: THREE.Object3D[] = [];
      hienCaNhanh(d, daDoi);
      try { haiDich(renderer, canh, camera, canh, rt, rtCu, cho); } finally { traLai(daDoi); }
    }]);
  }
  viec.push(['mọi vật cùng bật', (rt, rtCu, cho) => {
    const an: THREE.Object3D[] = [];
    canh.traverse((o) => { if (!o.visible && !giuAn(o)) an.push(o); });
    if (an.length) voiMoiVatHien(canh, () => haiDich(renderer, canh, camera, canh, rt, rtCu, cho));
  }]);
  let vlTruoc = new Set<THREE.Material>();
  viec.push(['vẽ thử', (rt, rtCu) => {
    vlTruoc = tapVatLieu(canh);
    trongChuanBi(renderer, () => veThu(renderer, canh, camera, rt, rtCu));
  }]);
  viec.push(['vật sinh khi vẽ thử', (rt, rtCu, cho) => {
    let moi = 0;
    canh.traverse((o) => { for (const m of vatLieuCua(o)) if (!vlTruoc.has(m)) moi++; });
    if (!moi) return;
    voiMoiVatHien(canh, () => haiDich(renderer, canh, camera, canh, rt, rtCu, cho));
    ghiLog(`phần nền: ${moi} vật liệu sinh ra khi vẽ thử`);
  }]);

  for (const [ten, fn] of viec) {
    await nhuong();
    if (!conHieuLuc()) return;
    await luotNen(renderer, ten, fn);
  }
  if (!conHieuLuc()) return;
  gopVaoMoc(renderer);
  const moc = MOC.get(renderer);
  if (moc && moc.batDau === bd) moc.msNen = Math.round(performance.now() - bd);
  ghiLog(`chuẩn bị (phần nền) xong sau ${Math.round(performance.now() - bd)} ms, ${viec.length} lượt`);
}

/**
 * Biến thể đăng ký, bản transmission = 0 và việc chuẩn bị riêng của các vật thoả `chon` (mặc định mọi vật). Phần đồng
 * bộ của compileAsync tạo chương trình ngay, nên vật liệu tạm đổi (transmission = 0) được trả lại liền sau lời gọi.
 * Việc chuẩn bị riêng: promise đẩy vào `cho`.
 */
function bienDichBienThe(
  renderer: THREE.WebGLRenderer, canh: THREE.Scene, camera: THREE.Camera,
  rt: THREE.WebGLRenderTarget, rtCu: THREE.WebGLRenderTarget | null, cho: Promise<unknown>[],
  chon: (o: THREE.Object3D) => boolean = () => true,
) {
  const tam = new THREE.Scene();
  const truyenQua = new Map<THREE.MeshPhysicalMaterial, THREE.Object3D>();
  canh.traverse((o) => {
    if (!chon(o)) return;
    const viec = VIEC.get(o);
    if (viec) {
      for (const fn of viec) {
        try {
          cho.push(Promise.resolve(trongChuanBi(renderer, fn)).catch((e) => ghiLog('việc chuẩn bị lỗi', e)));
        } catch (e) {
          ghiLog('việc chuẩn bị lỗi', e);
        }
      }
    }
    const bt = BIEN_THE.get(o);
    if (bt) {
      for (const vl of bt) {
        const s = banSao(o, vl);
        if (s) tam.add(s);
        if (laVatLieuTruyenQua(vl) && !truyenQua.has(vl)) truyenQua.set(vl, o);
      }
    }
    if (laVatVe(o) && o.material) {
      for (const vl of Array.isArray(o.material) ? o.material : [o.material]) {
        if (laVatLieuTruyenQua(vl) && !truyenQua.has(vl)) truyenQua.set(vl, o);
      }
    }
  });
  if (tam.children.length) haiDich(renderer, tam, camera, canh, rt, rtCu, cho);
  if (truyenQua.size) {
    const tam0 = new THREE.Scene();
    const cu: [THREE.MeshPhysicalMaterial, number][] = [];
    for (const [vl, o] of truyenQua) {
      const s = banSao(o, vl);
      if (!s) continue;
      tam0.add(s);
      cu.push([vl, vl.transmission]);
    }
    try {
      for (const [vl] of cu) vl.transmission = 0;
      haiDich(renderer, tam0, camera, canh, rt, rtCu, cho);
    } finally {
      for (const [vl, t] of cu) vl.transmission = t;
    }
  }
  if (tam.children.length || truyenQua.size) ghiLog(`biến thể: ${tam.children.length} vật liệu chưa gắn, ${truyenQua.size} bản transmission 0`);
}

export type TuyChonDieuTiet = {
  bac: Bac;
  onDoi?(tiLe: number): void;
  /**
   * Khung chậm: hạ chất lượng hiệu ứng (vd. vật liệu đá datMucHa) trước khi giảm pixelRatio. Trả true nếu đã hạ được
   * một nấc (bộ đo bắt đầu lại), false khi hết nấc.
   */
  haChatLuong?(): boolean;
};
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

      if (cham >= CHAM_DE_HA && tc.haChatLuong?.()) {
        datLai();
        ghiLog(`hạ chất lượng hiệu ứng (khung > ${NGUONG_CHAM} ms)`);
        return;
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

// ---------------------------------------------------------------------------------------------------------------
// HUD hiệu năng (?debug=hieu-nang). Bảng chữ nhỏ ở góc dưới trái khung 3D, cập nhật 2 lần/giây bằng setInterval (không
// gắn vào vòng vẽ: đứng yên thì số lần vẽ không tăng). Số liệu cũng đặt ở globalThis.__hieuNang3d để script đo đọc.
// - Khung: trung vị, p95 (ms) của khoảng giữa hai khung vẽ liền nhau trong 2 giây gần nhất (vòng 240 mẫu cố định).
// - GPU: EXT_disjoint_timer_query_webgl2, chuỗi truy vấn nối nhau theo lượt (cảnh, transmission, CoC, bloom, hoàn
//   thiện; xem danhDauLuot), trung bình 30 khung đo gần nhất; dòng dưới ghi từng lượt. Máy không có phần mở rộng thì
//   ghi "không đo được".
// - calls, tam giác của khung vừa vẽ (renderer.info.autoReset = false, đặt lại đầu mỗi khung ở renderer.ts).
// - RT/khung: số render target khác nhau được đặt trong khung (kể cả bóng, transmission, composer).
// - programs: renderer.info.programs.length (bật/tắt UV, đổi góc phân cực không được làm số này tăng).
// - khung dài: số mục long-animation-frame có blockingDuration > 50 ms (longtask: duration) từ lúc mở, chỉ khi trang
//   đang hiện (v7 3D-6, laKhungDai). Dòng "chuẩn bị": phần đầu, phần nền, tới khung đầu, khung chặn > 100 ms lúc chuẩn bị.

// ---- Khung dài (v7 3D-6) ----
/** Mục PerformanceObserver ('long-animation-frame' có blockingDuration; 'longtask' thì không). */
export type MucKhungDai = { duration: number; blockingDuration?: number | null };

/**
 * Khung dài tính vào HUD: trang đang hiện (khung của tab ẩn bị trình duyệt điều tiết, không phải giật) và thời gian
 * chặn > nguong ms. LoAF dùng blockingDuration (khung dài mà không chặn nhập liệu, blockingDuration 0, không tính);
 * longtask không có trường này thì dùng duration.
 */
export function laKhungDai(e: MucKhungDai, hien: boolean, nguong = 50): boolean {
  if (!hien) return false;
  const chan = e.blockingDuration ?? e.duration;
  return Number.isFinite(chan) && chan > nguong;
}

/** Thời gian chặn của mục (ms): blockingDuration nếu có, không thì duration. */
export const msChan = (e: MucKhungDai) => e.blockingDuration ?? e.duration;

const trangDangHien = () => {
  try { return typeof document === 'undefined' || document.visibilityState === 'visible'; } catch { return true; }
};

// ---- GPU theo lượt (3D-Đ6) ----
// HUD đo GPU bằng một chuỗi truy vấn TIME_ELAPSED nối nhau (truy vấn không lồng được): đầu khung mở lượt 'cảnh'; mỗi lần
// danhDauLuot đóng lượt đang đo và mở lượt mới. RT khúc xạ transmission (three tự vẽ trong renderer.render) nhận ra qua
// setRenderTarget đã bọc. Tổng các lượt = GPU của khung. Không có HUD thì danhDauLuot chỉ là một lần tra WeakMap.

/** Tên lượt GPU, theo thứ tự hiện trên HUD. 'hoàn thiện' gồm OutputPass và pass hoàn thiện. */
export const LUOT_GPU = ['cảnh', 'transmission', 'CoC', 'bloom', 'hoàn thiện'] as const;
export type LuotGpu = (typeof LUOT_GPU)[number];

const DANH_DAU = new WeakMap<THREE.WebGLRenderer, (ten: LuotGpu) => void>();

/** Báo HUD (nếu đang mở) rằng từ đây GPU làm lượt `ten`. */
export function danhDauLuot(renderer: THREE.WebGLRenderer, ten: LuotGpu): void {
  DANH_DAU.get(renderer)?.(ten);
}

/** RT khúc xạ transmission của three r181 (WebGLRenderer tạo với generateMipmaps, LinearMipmapLinear, 4 mẫu). */
export function laRtTransmission(rt: unknown): boolean {
  const r = rt as { samples?: number; texture?: { generateMipmaps?: boolean; minFilter?: number } } | null;
  return !!r && r.samples === 4 && r.texture?.generateMipmaps === true && r.texture.minFilter === THREE.LinearMipmapLinearFilter;
}

/**
 * Trung bình GPU theo lượt trên `n` khung gần nhất. them(khung): các đoạn đo của một khung (một lượt có thể có nhiều
 * đoạn, cộng lại). trungBinh(): ms mỗi khung của từng lượt (khung không có lượt đó tính 0) và tổng; null khi chưa có khung.
 */
export function taoSoLuot(n = 30) {
  const vong: Map<string, number>[] = [];
  let i = 0;
  return {
    them(khung: readonly { ten: string; ms: number }[]) {
      const m = new Map<string, number>();
      for (const d of khung) if (Number.isFinite(d.ms) && d.ms >= 0) m.set(d.ten, (m.get(d.ten) ?? 0) + d.ms);
      if (vong.length < n) vong.push(m);
      else vong[i] = m;
      i = (i + 1) % n;
    },
    trungBinh(): { tong: number; luot: Record<string, number> } | null {
      if (!vong.length) return null;
      const luot: Record<string, number> = {};
      let tong = 0;
      for (const m of vong) for (const [ten, ms] of m) { luot[ten] = (luot[ten] ?? 0) + ms; tong += ms; }
      for (const ten of Object.keys(luot)) luot[ten] /= vong.length;
      return { tong: tong / vong.length, luot };
    },
  };
}

// ---- Calls theo vật (3D-Đ9) ----
// HUD bọc renderer.renderBufferDirect (chỉ khi HUD mở): mỗi lần vẽ gom theo tên vật gần nhất (tenVatVe), tách lượt bóng
// (three gọi với scene = null) khỏi lượt thường. Số của khung vừa vẽ, xếp giảm dần.

/** Tên nhóm để đếm lần vẽ: userData.ten gần nhất; không có thì vật cấp cao nhất dưới Scene (tên hay kiểu); mesh không cha
 *  (quad toàn màn hình của hậu kỳ) là 'hậu kỳ'. */
export function tenVatVe(o: THREE.Object3D | null | undefined): string {
  if (!o) return 'khác';
  for (let p: THREE.Object3D | null = o; p; p = p.parent) {
    const t = p.userData?.ten;
    if (typeof t === 'string' && t) return t;
  }
  if (!o.parent) return 'hậu kỳ';
  let p = o;
  while (p.parent && !(p.parent as THREE.Scene).isScene) p = p.parent;
  return p.name || p.type;
}

export type CallsVat = { ten: string; ve: number; bong: number };

/** Bộ đếm lần vẽ theo vật: them(ten, laBong) mỗi lần vẽ; chot() trả bảng của khung (giảm dần theo tổng) rồi đặt lại. */
export function taoDemCalls() {
  const m = new Map<string, CallsVat>();
  return {
    them(ten: string, laBong: boolean) {
      let d = m.get(ten);
      if (!d) m.set(ten, (d = { ten, ve: 0, bong: 0 }));
      if (laBong) d.bong++;
      else d.ve++;
    },
    chot(): CallsVat[] {
      const kq = [...m.values()].sort((a, b) => b.ve + b.bong - (a.ve + a.bong) || a.ten.localeCompare(b.ten));
      m.clear();
      return kq;
    },
  };
}

/** Tổng lần vẽ trong lượt bóng (cột "bóng" của bảng calls theo vật). */
export function tongBong(ds: readonly CallsVat[]): number {
  let n = 0;
  for (const d of ds) n += d.bong;
  return n;
}

export type SoLieuHieuNang = {
  bac: Bac;
  dpr: number;
  /** renderer.info.render.frame (tăng mỗi lần render(), kể cả các pass composer). */
  frame: number;
  soKhungVe: number;
  trungVi: number;
  p95: number;
  gpuMs: number | null;
  /** GPU ms mỗi khung theo lượt (LUOT_GPU); rỗng khi không đo được. */
  gpuLuot: Partial<Record<LuotGpu, number>>;
  calls: number;
  /** v8 3D-4: lần vẽ trong lượt bóng của khung vừa vẽ (tổng cột bóng của callsTheoVat); đứng yên thì 0. */
  callsBong: number;
  tamGiac: number;
  rtKhung: number;
  programs: number;
  textures: number;
  geometries: number;
  khungDai: number;
  khungDaiMaxMs: number;
  /** Số chương trình lúc chuanBiCanh xong gần nhất (null: chưa chuẩn bị) và thời gian chuẩn bị phần đầu (ms). */
  programsMoc: number | null;
  msChuanBi: number | null;
  /** v7 3D-6: performance.now() lúc bắt đầu lần chuẩn bị của mốc hiện tại (định danh mốc; null: chưa chuẩn bị). */
  mocLuc: number | null;
  /** v7 3D-6: từ lúc bắt đầu chuẩn bị tới khi phần nền xong (null: đang chạy). */
  msChuanBiNen: number | null;
  /** v7 3D-6: từ lúc bắt đầu chuẩn bị gần nhất tới khung 3D đầu tiên vẽ sau đó (null: chưa vẽ). */
  msToiKhungDau: number | null;
  /** v7 3D-6: khung dài (blockingDuration > 100 ms, trang hiện) trong lúc đang chuẩn bị (phần đầu hay phần nền). */
  khungDaiChuanBi: number;
  /** Chương trình sinh ra SAU mốc (tên vật liệu và khoá đầy đủ): tiêu chí mục 1 muốn rỗng khi bật/tắt UV, đổi góc phân cực. */
  programsMoi: string[];
  /** Cùng thứ tự với programsMoi: phần khoá khác với khoá đã chuẩn bị gần nhất cùng tên (rỗng: không có khoá cùng tên). */
  programsMoiLech: string[][];
  /** Lần vẽ của khung vừa vẽ theo vật (3D-Đ9): ve = lượt thường (cả hậu kỳ), bong = lượt bóng. */
  callsTheoVat: CallsVat[];
};

export type Hud = {
  /** Gọi ngay trước lượt vẽ của khung. */
  truocVe(): void;
  /** Gọi ngay sau lượt vẽ; dtMs = khoảng từ khung vẽ trước (≤ 0 khi không phải khung liền). */
  sauVe(dtMs: number): void;
  huy(): void;
};

const SO_MAU = 240;
type BienHieuNang = { __hieuNang3d?: SoLieuHieuNang };

/** Tạo HUD (chỉ gọi dưới ?debug=hieu-nang). layBac đọc bậc hiện tại. */
export function taoHud(khung: HTMLElement, renderer: THREE.WebGLRenderer, layBac: () => Bac): Hud {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  type ExtTimer = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };
  let ext: ExtTimer | null = null;
  try { ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as ExtTimer | null; } catch { ext = null; }
  type Doan = { q: WebGLQuery; ten: LuotGpu };
  /** Khung đã đo xong, chờ kết quả (theo thứ tự). */
  const choKq: Doan[][] = [];
  const roi: WebGLQuery[] = [];
  /** Các đoạn của khung đang đo (null: khung này không đo); đoạn cuối là đoạn đang mở. */
  let khungDo: Doan[] | null = null;
  /** Lượt trước khi three chuyển sang RT transmission (để trở lại khi xong). */
  let truocTransmission: LuotGpu = 'cảnh';
  const soLuot = taoSoLuot(30);

  /** Đóng đoạn đang mở, mở đoạn mới tên `ten` (null: chỉ đóng). */
  const sangLuot = (ten: LuotGpu | null) => {
    if (!ext || !khungDo) return;
    const cuoi = khungDo[khungDo.length - 1];
    if (cuoi && cuoi.ten === ten) return;
    if (cuoi) {
      try { gl.endQuery(ext.TIME_ELAPSED_EXT); } catch { /* mất context */ }
    }
    if (ten === null) return;
    const q = roi.pop() ?? gl.createQuery();
    if (!q) return;
    try {
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      khungDo.push({ q, ten });
    } catch { roi.push(q); }
  };
  DANH_DAU.set(renderer, (ten) => sangLuot(ten));

  const mau = new Float64Array(SO_MAU);
  const lucMau = new Float64Array(SO_MAU);
  const tam = new Float64Array(SO_MAU);
  let soMau = 0, iMau = 0;
  let soKhungVe = 0;

  // Đếm render target mỗi khung: bọc setRenderTarget của chính renderer này (three gọi nội bộ qua _this.setRenderTarget).
  const rtKhung = new Set<unknown>();
  const goc = renderer.setRenderTarget;
  const boc = function (this: unknown, rt: THREE.WebGLRenderTarget | null, ...a: unknown[]) {
    if (rt) rtKhung.add(rt);
    if (khungDo) {
      const dang = khungDo[khungDo.length - 1]?.ten;
      if (laRtTransmission(rt)) {
        if (dang && dang !== 'transmission') { truocTransmission = dang; sangLuot('transmission'); }
      } else if (dang === 'transmission') sangLuot(truocTransmission);
    }
    return (goc as (...x: unknown[]) => void).call(renderer, rt, ...a);
  };
  renderer.setRenderTarget = boc as typeof renderer.setRenderTarget;

  // Calls theo vật: bọc renderBufferDirect của renderer này (three gọi qua _this.renderBufferDirect, cả lượt bóng).
  const demCalls = taoDemCalls();
  let callsKhung: CallsVat[] = [];
  const gocRbd = renderer.renderBufferDirect;
  const bocRbd = function (this: unknown, camera: THREE.Camera, scene: THREE.Object3D | null, ...a: unknown[]) {
    demCalls.them(tenVatVe(a[2] as THREE.Object3D), scene === null);
    return (gocRbd as (...x: unknown[]) => void).call(renderer, camera, scene, ...a);
  };
  renderer.renderBufferDirect = bocRbd as unknown as typeof renderer.renderBufferDirect;

  // v7 3D-6: mọi lời biên dịch trước của các file (compile, compileAsync gọi compile) là chuẩn bị: chạy dưới cờ chung và
  // gộp khoá vào mốc, để HUD và __do3d (trong-trang.js) cùng một mốc "mới sau chuẩn bị".
  const gocCompile = renderer.compile;
  const bocCompile = function (this: unknown, ...a: Parameters<THREE.WebGLRenderer['compile']>) {
    return trongChuanBi(renderer, () => gocCompile.apply(renderer, a));
  };
  renderer.compile = bocCompile as typeof renderer.compile;

  let khungDai = 0, khungDaiMax = 0, khungDaiChuanBi = 0;
  /** Mốc đã ghi khung đầu (msToiKhungDau). */
  let mocKhungDau: MocChuanBi | null = null;
  let po: PerformanceObserver | null = null;
  if (typeof PerformanceObserver !== 'undefined') {
    const loai = PerformanceObserver.supportedEntryTypes ?? [];
    const kieu = loai.includes('long-animation-frame') ? 'long-animation-frame' : loai.includes('longtask') ? 'longtask' : null;
    if (kieu) {
      po = new PerformanceObserver((ds) => {
        const hien = trangDangHien();
        for (const e of ds.getEntries()) {
          const m = e as PerformanceEntry & MucKhungDai;
          if (laKhungDai(m, hien, 100) && (DANG_CHUAN_BI.get(renderer) ?? 0) > 0) khungDaiChuanBi++;
          if (!laKhungDai(m, hien)) continue;
          khungDai++;
          khungDaiMax = Math.max(khungDaiMax, msChan(m));
        }
      });
      try { po.observe({ type: kieu, buffered: false }); } catch { po = null; }
    }
  }

  const thuKq = () => {
    if (!ext) return;
    while (choKq.length) {
      const ds = choKq[0];
      let co = false;
      // Truy vấn xong theo thứ tự: đoạn cuối có kết quả thì cả khung có.
      try { co = !ds.length || !!gl.getQueryParameter(ds[ds.length - 1].q, gl.QUERY_RESULT_AVAILABLE); } catch { co = false; }
      if (!co) break;
      choKq.shift();
      const roiRac = !!gl.getParameter(ext.GPU_DISJOINT_EXT);
      if (!roiRac && ds.length) {
        try {
          soLuot.them(ds.map((d) => ({ ten: d.ten, ms: (gl.getQueryParameter(d.q, gl.QUERY_RESULT) as number) / 1e6 })));
        } catch { /* mất context */ }
      }
      for (const d of ds) roi.push(d.q);
    }
  };

  const so: SoLieuHieuNang = {
    bac: layBac(), dpr: renderer.getPixelRatio(), frame: 0, soKhungVe: 0, trungVi: 0, p95: 0, gpuMs: null, gpuLuot: {},
    calls: 0, callsBong: 0, tamGiac: 0, rtKhung: 0, programs: 0, textures: 0, geometries: 0, khungDai: 0, khungDaiMaxMs: 0,
    programsMoc: null, mocLuc: null, msChuanBi: null, msChuanBiNen: null, msToiKhungDau: null, khungDaiChuanBi: 0,
    programsMoi: [], programsMoiLech: [], callsTheoVat: [],
  };
  let mocDaDoc: MocChuanBi | null = null;
  const daBao = new Set<string>();
  (globalThis as BienHieuNang).__hieuNang3d = so;

  const bang = document.createElement('pre');
  bang.dataset.hudHieuNang = '';
  bang.setAttribute('aria-hidden', 'true');
  bang.style.cssText = 'position:absolute;left:6px;bottom:6px;z-index:30;margin:0;padding:4px 6px;border-radius:4px;'
    + 'background:rgba(0,0,0,.72);color:#e8f0ea;font:11px/1.35 ui-monospace,Consolas,monospace;pointer-events:none;white-space:pre;';
  khung.append(bang);

  const capNhat = () => {
    thuKq();
    const bayGio = performance.now();
    let n = 0;
    for (let i = 0; i < soMau; i++) if (bayGio - lucMau[i] <= 2000) tam[n++] = mau[i];
    const s = tam.subarray(0, n).sort();
    const i = renderer.info;
    so.bac = layBac();
    so.dpr = renderer.getPixelRatio();
    so.frame = i.render.frame;
    so.soKhungVe = soKhungVe;
    so.trungVi = n ? s[n >> 1] : 0;
    so.p95 = n ? s[Math.min(n - 1, Math.floor(n * 0.95))] : 0;
    const tb = ext ? soLuot.trungBinh() : null;
    so.gpuMs = tb ? tb.tong : null;
    so.gpuLuot = {};
    if (tb) for (const ten of LUOT_GPU) if (tb.luot[ten] !== undefined) so.gpuLuot[ten] = tb.luot[ten];
    so.programs = i.programs?.length ?? 0;
    const moc = MOC.get(renderer) ?? null;
    if (moc !== mocDaDoc) {
      // Lần chuẩn bị mới (mẫu mới): đếm lại từ mốc này.
      mocDaDoc = moc;
      so.programsMoi = [];
      so.programsMoiLech = [];
      daBao.clear();
    }
    so.programsMoc = moc?.programs ?? null;
    so.mocLuc = moc?.batDau ?? null;
    so.msChuanBi = moc?.ms ?? null;
    so.msChuanBiNen = moc?.msNen ?? null;
    so.khungDaiChuanBi = khungDaiChuanBi;
    if (moc && so.programs > 0) {
      for (const p of dsChuongTrinh(renderer)) {
        const k = p.cacheKey ?? '';
        if (!k || moc.khoa.has(k) || daBao.has(k)) continue;
        daBao.add(k);
        const ten = tenChuongTrinh(p);
        const gan = khoaGanNhat(k, p.name ?? '', moc.khoa);
        so.programsMoi.push(ten);
        so.programsMoiLech.push(gan?.khac ?? []);
        console.info('[hieu-nang] chương trình mới sau chuẩn bị:', ten, gan ? `lệch: ${gan.khac.join('; ')}` : '(không có bản cùng tên)');
      }
    }
    so.textures = i.memory.textures;
    so.geometries = i.memory.geometries;
    so.khungDai = khungDai;
    so.khungDaiMaxMs = Math.round(khungDaiMax);
    so.callsTheoVat = callsKhung;
    const ms = (x: number) => x.toFixed(1);
    const gpuChu = so.gpuMs === null ? (ext ? 'đang đo' : 'không đo được') : `${ms(so.gpuMs)} ms`;
    bang.textContent = [
      `bậc ${so.bac}  dpr ${so.dpr}`,
      `khung ${n ? `${ms(so.trungVi)}, p95 ${ms(so.p95)} ms` : 'đứng yên'}`,
      `GPU ${gpuChu}`,
      // Theo lượt (3D-Đ6): ms mỗi khung, trung bình 30 khung đo gần nhất.
      ...(so.gpuMs === null ? [] : [`  ${LUOT_GPU.filter((t) => so.gpuLuot[t] !== undefined).map((t) => `${t} ${(so.gpuLuot[t] as number).toFixed(2)}`).join(', ')}`]),
      `calls ${so.calls} (bóng ${so.callsBong})  tam giác ${(so.tamGiac / 1000).toFixed(1)}k`,
      // Calls theo vật (3D-Đ9): 8 vật nhiều nhất của khung vừa vẽ; "+n bóng" là lần vẽ trong lượt bóng.
      ...so.callsTheoVat.slice(0, 8).map((d) => `  ${d.ten} ${d.ve}${d.bong ? ` +${d.bong} bóng` : ''}`),
      `RT/khung ${so.rtKhung}  programs ${so.programs}${so.programsMoc === null ? '' : `  mới sau chuẩn bị ${so.programsMoi.length}`}`,
      ...(so.msChuanBi === null ? [] : [
        `chuẩn bị ${so.msChuanBi} ms, nền ${so.msChuanBiNen === null ? 'đang chạy' : `${so.msChuanBiNen} ms`}`
        + `${so.msToiKhungDau === null ? '' : `, tới khung đầu ${so.msToiKhungDau} ms`}${khungDaiChuanBi ? `, chặn > 100 ms: ${khungDaiChuanBi}` : ''}`,
      ]),
      // Chương trình mới gần nhất (tiêu chí "không giật": lẽ ra rỗng). Đủ danh sách ở console và __hieuNang3d.
      ...(so.programsMoi.length ? [`  mới: ${so.programsMoi[so.programsMoi.length - 1].slice(0, 40)}`] : []),
      `texture ${so.textures}  hình ${so.geometries}`,
      `số lần vẽ ${so.frame}  khung vẽ ${soKhungVe}`,
      `khung chặn > 50 ms: ${khungDai}${khungDai ? ` (lâu nhất ${so.khungDaiMaxMs})` : ''}`,
    ].join('\n');
  };
  const hen = window.setInterval(capNhat, 500);
  capNhat();

  return {
    truocVe() {
      rtKhung.clear();
      demCalls.chot(); // bỏ lần vẽ ngoài vòng vẽ (biên dịch trước, lượt phụ)
      if (!ext || khungDo) return;
      thuKq();
      if (choKq.length >= 4) return; // GPU chậm trả kết quả: bỏ đo khung này, không chồng truy vấn
      khungDo = [];
      truocTransmission = 'cảnh';
      sangLuot('cảnh');
    },
    sauVe(dtMs) {
      if (ext && khungDo) {
        sangLuot(null);
        choKq.push(khungDo);
        khungDo = null;
      }
      soKhungVe++;
      const moc = MOC.get(renderer);
      if (moc && moc !== mocKhungDau && performance.now() >= moc.batDau) {
        mocKhungDau = moc;
        so.msToiKhungDau = Math.round(performance.now() - moc.batDau);
      }
      so.rtKhung = rtKhung.size;
      so.calls = renderer.info.render.calls;
      callsKhung = demCalls.chot();
      so.callsBong = tongBong(callsKhung);
      so.tamGiac = renderer.info.render.triangles;
      if (dtMs > 0 && dtMs <= 100) {
        mau[iMau] = dtMs;
        lucMau[iMau] = performance.now();
        iMau = (iMau + 1) % SO_MAU;
        soMau = Math.min(SO_MAU, soMau + 1);
      }
    },
    huy() {
      window.clearInterval(hen);
      po?.disconnect();
      if ((renderer.setRenderTarget as unknown) === boc) renderer.setRenderTarget = goc;
      if ((renderer.renderBufferDirect as unknown) === bocRbd) renderer.renderBufferDirect = gocRbd;
      if ((renderer.compile as unknown) === bocCompile) renderer.compile = gocCompile;
      DANH_DAU.delete(renderer);
      if (khungDo?.length) { try { gl.endQuery(ext!.TIME_ELAPSED_EXT); } catch { /* mất context */ } }
      try {
        for (const d of [...choKq.flat(), ...(khungDo ?? [])]) gl.deleteQuery(d.q);
        for (const q of roi) gl.deleteQuery(q);
      } catch { /* mất context */ }
      khungDo = null;
      bang.remove();
      const g = globalThis as BienHieuNang;
      if (g.__hieuNang3d === so) delete g.__hieuNang3d;
    },
  };
}

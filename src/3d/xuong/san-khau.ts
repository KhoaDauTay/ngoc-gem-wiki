// Sân khấu 3D tối giản của Xưởng dụng cụ (docs/lab/ke-hoach.md mục 1, ux-xuong.md vùng A). Thay cho ban/index.ts khi
// chỉ cần MỘT dụng cụ và MỘT viên đá: cấp NguCanh + VatLieuChung mà mô hình src/3d/ban/dung-cu/*.ts cần, dựng lại
// bằng các module nền có sẵn (src/3d/nen, src/3d/da), không sửa file nào của bàn thẩm định.
//
// Gồm: renderer theo bậc Cao / Vừa / Thấp (vẽ theo yêu cầu: đứng yên thì không vẽ khung nào), môi trường studio, đèn
// rọi kiểu Kho (ánh màu đá), nền tối có quầng màu đá, sàn nhận bóng (Cao, Vừa), hậu kỳ (composer ở Cao), máy quay quỹ
// đạo (kéo để xoay, chụm hai ngón hay Ctrl + cuộn để phóng, phím mũi tên / + / − / Home khi khung đang được chọn),
// viên đá đúng màu, chiết suất, tán sắc, đa sắc theo dữ liệu game (thuan.ts thongSoTuDa).
//
// Chuyển động chỉ khi người dùng thao tác: không tự xoay. Giảm chuyển động: máy quay và đá tới đích ngay, không trôi.
// Không ghi khoá ban3d-bac (khoá của bàn thẩm định): chỉ đọc để chọn bậc ban đầu.
// Module này import three: trang Xưởng chỉ import động (await import) khi dụng cụ cần 3D.
import * as THREE from 'three';
import { LOP, hatGiong, type Bac, type DungCu3D, type KhoiDa, type NguCanh, type PhanCanh, type ThongSoDa, type TrangThaiDungCu, type VatLieuChung } from '../hop-dong';
import { taoNguCanh, type NguCanhDayDu } from '../nen/renderer';
import { chonBac } from '../nen/kha-nang';
import { taoMoiTruong } from '../nen/moi-truong';
import { taoDenKho } from '../nen/den';
import { taoHauKy, type HauKy } from '../nen/hau-ky';
import { bongDaTrong } from '../nen/bong-nuong';
import { doiBacVatLieu, huyVatLieu, vatLieu, type VatLieuDayDu } from '../nen/vat-lieu';
import { khoiDa } from '../da/hinh';
import { taoVatLieuDa, type VatLieuDaV14 } from '../da/vat-lieu-da';
import { chuanBiCanh } from '../hieu-nang';
import {
  GIOI_HAN_MAC_DINH, cachVuaKhung, kepQuyDao, thongSoTuDa, tienToi, viTriMay,
  type DaSanKhau, type GioiHanQuyDao, type QuyDao, type TuyChonDa,
} from './thuan';

export type { DaSanKhau, GioiHanQuyDao, QuyDao, TuyChonDa } from './thuan';

/**
 * Đợt C (docs/nang-cap/thu-vien.md, bản thử): `?mayquay=cc` cho camera-controls chạy máy quay quỹ đạo (may-quay-cc.ts,
 * import động). Trong lúc nạp và khi nạp hỏng: máy quay tự viết bên dưới.
 */
const MAY_QUAY_CC: boolean = (() => {
  try { return new URLSearchParams(location.search).get('mayquay') === 'cc'; } catch { return false; }
})();
export { thongSoTuDa } from './thuan';

/** Kéo trên sân khấu làm gì: xoay máy quay quanh điểm nhìn, xoay viên đá (trục đứng), hay không gì (dụng cụ tự lo). */
export type KieuKeo = 'quy-dao' | 'da' | 'khong';

export type TuyChonSanKhau = {
  /** Bậc chất lượng; mặc định ?bac= rồi khoá của bàn rồi dò máy (chonBac). */
  bac?: Bac;
  /** Màu nền tối (mặc định #13212a, cùng nền sân khấu Kho). */
  nen?: string;
  /** Sàn nhận bóng (Cao, Vừa). Mặc định true. */
  san?: boolean;
  keo?: KieuKeo;
  /** Quỹ đạo ban đầu (phần thiếu lấy mặc định). */
  quyDao?: Partial<QuyDao>;
  gioiHan?: Partial<GioiHanQuyDao>;
  /** Màn cảm ứng: kéo dọc một ngón để cuộn trang (true, mặc định) hay để nghiêng máy quay (false). */
  chamCuon?: boolean;
  /** Nhãn cho trình đọc màn hình của khung (focus được bằng Tab). */
  nhan?: string;
  /** fov dọc (độ), mặc định 32. */
  fov?: number;
  khiMatContext?(): void;
  /**
   * v3 (3D-Đ7): context trở lại sau khi mất. Sân khấu này không vẽ tiếp: bên gọi huy() rồi mở sân khấu mới.
   * Không truyền thì sân khấu phát SU_KIEN_PHUC_HOI trên khung. Mất lần thứ ba trong 60 s thì không gọi.
   */
  khiPhucHoi?(): void;
};

export type TuyChonDatDa = TuyChonDa & {
  /** Vị trí của nhóm đá; mặc định đáy đá chạm sàn tại gốc. */
  viTri?: [number, number, number];
  /** Tỉ lệ hiển thị, mặc định 1. */
  tiLe?: number;
  /** Vệt bóng pha màu đá dưới đáy. Mặc định true. */
  bong?: boolean;
  /** Nền và đèn ánh màu đá. Mặc định true. */
  nhuomNen?: boolean;
};

/** Viên đá đang trên sân khấu. Dụng cụ dời `nhom`, xoay `xoay`; không dispose gì ở đây (sân khấu dọn). */
export type DaTrenSan = {
  slug: string;
  /** Vị trí và tỉ lệ. */
  nhom: THREE.Group;
  /** Góc xoay (kéo kiểu 'da' và datYawDa ghi vào rotation.y của nhóm này). */
  xoay: THREE.Group;
  mesh: THREE.Mesh;
  vatLieu: VatLieuDaV14;
  khoi: KhoiDa;
  ts: ThongSoDa;
  /** Nửa chiều cao khối (đơn vị của khối, trước tỉ lệ): tâm khối nằm ở gốc của `xoay`. */
  nuaCao: number;
};

export type TuyChonDatDungCu = {
  viTri?: [number, number, number];
  tiLe?: number;
  /** Mặc định 'dang-dung' (hiện nhãn trong cảnh). */
  trangThai?: TrangThaiDungCu;
  /** true = không huy() dụng cụ cũ (bên gọi giữ lại để dùng lại). */
  giuCu?: boolean;
};

export type SanKhau = {
  canh: THREE.Scene;
  may: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  /** Khung bao canvas (focus được, nhận kéo và phím). Vùng nhìn đặt lớp HTML đè lên thì đặt vào đây. */
  khung: HTMLElement;
  /** Ngữ cảnh cho mô hình dụng cụ: dungPhanCuc(san.nguCanh, san.vatLieu)… */
  nguCanh: NguCanh;
  vatLieu: VatLieuChung & VatLieuDayDu;
  hauKy: HauKy;
  bac(): Bac;
  /** Đổi bậc tại chỗ (không ghi khoá). */
  datBac(b: Bac): void;
  /** Đặt viên đá (null = cất). Promise xong khi đá đã hiện (đã biên dịch shader); null nếu bị lượt sau thay hoặc lỗi. */
  datDa(d: DaSanKhau | null, tc?: TuyChonDatDa): Promise<DaTrenSan | null>;
  da(): DaTrenSan | null;
  /** Góc xoay đá quanh trục đứng (rad). tucThi false: đá quay tới (giảm chuyển động thì ngay). */
  datYawDa(rad: number, tucThi?: boolean): void;
  yawDa(): number;
  /** Đặt dụng cụ chính (null = cất). Dụng cụ cũ bị gỡ và huy() trừ khi giuCu. */
  datDungCu(m: DungCu3D | null, tc?: TuyChonDatDungCu): void;
  dungCu(): DungCu3D | null;
  /** Thêm phần động (hiệu ứng, vật phụ). Trả hàm gỡ (không tự huy). */
  them(p: PhanCanh): () => void;
  quyDao(): QuyDao;
  datQuyDao(q: Partial<QuyDao>, tucThi?: boolean): void;
  /** Đưa máy quay về quỹ đạo ban đầu (hoặc quỹ đạo vừa khung gần nhất). */
  veGoc(tucThi?: boolean): void;
  /** Lùi / tiến máy quay để vật (mặc định dụng cụ + đá) vừa khung. Ghi nhớ làm quỹ đạo gốc của veGoc. */
  vuaKhung(vat?: THREE.Object3D | THREE.Box3 | null, le?: number, tucThi?: boolean): void;
  /** Nhân cự ly (k < 1 = phóng to). */
  phong(k: number): void;
  datKeo(k: KieuKeo): void;
  /** Dụng cụ muốn tự xử lý một cú kéo (vd. kéo núm trên mô hình): hàm trả true thì sân khấu bỏ qua cú đó. */
  datChanKeo(f: ((e: PointerEvent) => boolean) | null): void;
  /** Raycast từ toạ độ client vào các vật cho sẵn. */
  trung(x: number, y: number, vat: THREE.Object3D[]): THREE.Intersection | null;
  /** Vẽ ít nhất một khung nữa (sau khi tự đổi gì trong cảnh). */
  ve(): void;
  giuVe(id: string, bat: boolean): void;
  /** 'quy-dao': người dùng vừa xoay/phóng máy quay. 'xoay-da': người dùng vừa xoay đá (rad). */
  on(su: 'quy-dao', cb: (q: QuyDao) => void): () => void;
  on(su: 'xoay-da', cb: (rad: number) => void): () => void;
  /**
   * v8 3D-6: hướng tới đèn chủ đạo cho hiện tượng của đá (mắt mèo, opal, ánh trăng…), ghi vào out (thế giới). null =
   * đèn rọi của sân khấu (xem thường). Kính lúp truyền hướng đèn bút. Sân khấu gọi vatLieu.datHuongDen mỗi khung:
   * chỉ đổi uniform, không biên dịch lại. Đổi nguồn (vd. trường sáng/tối) thì gọi ve().
   */
  datNguonDen(f: ((out: THREE.Vector3) => THREE.Vector3) | null): void;
  huy(): void;
};

const NEN_TOI = '#13212a';

/**
 * 3D-Đ7: thời điểm mất context của mọi sân khấu trên trang (dụng cụ dựng lại thì sân khấu mới, nên đếm ở mức module).
 * Lần mất thứ ba trong 60 s: sân khấu ở yên, không báo phục hồi nữa.
 */
const MS_DEM_MAT = 60_000;
const lanMat: number[] = [];
/**
 * Sự kiện (bubbles, cancelable) phát trên khung sân khấu khi trình duyệt trả context mà bên gọi không truyền
 * khiPhucHoi. Bên nghe (khung Xưởng) dựng lại dụng cụ rồi gọi preventDefault(); không ai nhận thì khung ghi
 * "Tải lại trang để xem lại".
 */
export const SU_KIEN_PHUC_HOI = 'san-khau-phuc-hoi';
const CHU_TAM_DUNG = 'Hình 3D tạm dừng.';
const CHU_DA_DUNG = 'Hình 3D đã dừng. Tải lại trang để xem lại.';
const BUOC_PHIM = Math.PI / 18; // 10°
const QUY_DAO_GOC: QuyDao = { nhin: [0, 0.45, 0], ngang: 0.45, cao: 0.42, cach: 5.2 };
const KIEU_FOCUS_ID = 'xs-san-khau-kieu';

/** Hạt giống theo slug: cùng đá thì khối thô giống nhau mỗi lần. */
const hatSlug = (s: string) => hatGiong([...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7));

/** Nền tối có quầng màu đá ở giữa, nhiễu 1/255 chống dải màu (cùng cách Kho, viết lại vì xem-truoc.ts không export). */
function veNen(g: CanvasRenderingContext2D, nen: string, mau: string | null) {
  const c = g.canvas, w = c.width, h = c.height;
  g.fillStyle = nen;
  g.fillRect(0, 0, w, h);
  const toi = new THREE.Color(nen);
  const da = mau ? new THREE.Color(mau) : new THREE.Color('#8fa3ad');
  const giua = toi.clone().lerp(da, mau ? 0.42 : 0.18).lerp(new THREE.Color('#ffffff'), 0.05);
  const vua = toi.clone().lerp(da, mau ? 0.18 : 0.08);
  const qr = g.createRadialGradient(w * 0.5, h * 0.55, 0, w * 0.5, h * 0.55, w * 0.65);
  qr.addColorStop(0, `#${giua.getHexString()}`);
  qr.addColorStop(0.45, `#${vua.getHexString()}`);
  qr.addColorStop(1, nen);
  g.fillStyle = qr;
  g.fillRect(0, 0, w, h);
  const anh = g.getImageData(0, 0, w, h);
  const p = anh.data;
  let s = 12345;
  for (let i = 0; i < p.length; i += 4) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const n = (s >>> 30) - 1.5;
    p[i] += n; p[i + 1] += n; p[i + 2] += n;
  }
  g.putImageData(anh, 0, 0);
}

/** Viền focus của khung (một lần mỗi trang). Vàng logo trên nền tối. */
function themKieuFocus() {
  if (document.getElementById(KIEU_FOCUS_ID)) return;
  const st = document.createElement('style');
  st.id = KIEU_FOCUS_ID;
  st.textContent = '[data-san-khau]:focus{outline:none}[data-san-khau]:focus-visible{outline:2px solid #f6f019;outline-offset:-3px}';
  document.head.append(st);
}

export function taoSanKhau(cha: HTMLElement, o: TuyChonSanKhau = {}): SanKhau {
  // ---- Khung ----
  themKieuFocus();
  const khung = document.createElement('div');
  khung.dataset.sanKhau = '';
  khung.tabIndex = 0;
  khung.setAttribute('role', 'group');
  khung.setAttribute('aria-roledescription', 'sân khấu 3D');
  khung.setAttribute('aria-label', o.nhan ?? 'Kéo để xoay, chụm hai ngón hoặc phím cộng trừ để phóng, phím mũi tên để xoay');
  khung.style.cssText = 'position:relative;width:100%;height:100%;min-height:0;overflow:hidden;';
  cha.append(khung);

  // 3D-Đ7: dòng báo khi mất context (canvas đứng hình, không để người dùng tưởng đá treo).
  let quaHan = false;
  let nhanMat: HTMLParagraphElement | null = null;
  const baoMat = (chu: string) => {
    if (!nhanMat) {
      nhanMat = document.createElement('p');
      nhanMat.setAttribute('role', 'status');
      nhanMat.style.cssText = 'position:absolute;left:50%;bottom:.75rem;transform:translateX(-50%);margin:0;'
        + 'padding:.35rem .7rem;border-radius:4px;background:rgba(19,33,42,.85);color:#e6edf0;font-size:.85rem;'
        + 'line-height:1.5;text-align:center;max-width:calc(100% - 1.5rem);pointer-events:none;';
      khung.append(nhanMat);
    }
    nhanMat.textContent = chu;
  };

  const nenMau = o.nen ?? NEN_TOI;
  const nc: NguCanhDayDu = taoNguCanh(khung, {
    bac: o.bac ?? (() => { try { return chonBac(); } catch { return 'vua' as Bac; } })(),
    nen: nenMau,
    bong: true,
    tuDieuChinh: false,
    may: { fov: o.fov ?? 32, gan: 0.05, xa: 60 },
    khiMatContext: () => {
      const bay = performance.now();
      while (lanMat.length && bay - lanMat[0] > MS_DEM_MAT) lanMat.shift();
      lanMat.push(bay);
      quaHan = lanMat.length >= 3;
      baoMat(quaHan ? CHU_DA_DUNG : CHU_TAM_DUNG);
      o.khiMatContext?.();
    },
    khiPhucHoi: () => {
      if (daHuy || quaHan) return;
      if (o.khiPhucHoi) { o.khiPhucHoi(); return; }
      const coNguoiNhan = !khung.dispatchEvent(new CustomEvent(SU_KIEN_PHUC_HOI, { bubbles: true, cancelable: true }));
      if (!coNguoiNhan && !daHuy) baoMat(CHU_DA_DUNG);
    },
  });
  const { renderer, canh, may, canvas, giam } = nc;
  const vl = vatLieu(nc);
  const mt = taoMoiTruong(nc, 'kho');
  const den = taoDenKho(nc);
  const hk = taoHauKy(nc);

  // ---- Nền ----
  const cvNen = document.createElement('canvas');
  cvNen.width = cvNen.height = 256;
  const gNen = cvNen.getContext('2d', { willReadFrequently: true })!;
  const texNen = new THREE.CanvasTexture(cvNen);
  texNen.colorSpace = THREE.SRGBColorSpace;
  veNen(gNen, nenMau, null);
  canh.background = texNen;

  // ---- Sàn nhận bóng (chỉ khi có shadow map) ----
  let san: THREE.Mesh | null = null;
  if (o.san !== false) {
    san = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.ShadowMaterial({ opacity: 0.32, depthWrite: false }));
    san.rotation.x = -Math.PI / 2;
    san.receiveShadow = true;
    san.renderOrder = LOP.BAN;
    san.visible = renderer.shadowMap.enabled;
    canh.add(san);
  }

  // ---- Máy quay quỹ đạo ----
  const gh: GioiHanQuyDao = { ...GIOI_HAN_MAC_DINH, ...o.gioiHan };
  const q: QuyDao = kepQuyDao({ ...QUY_DAO_GOC, ...o.quyDao, nhin: [...(o.quyDao?.nhin ?? QUY_DAO_GOC.nhin)] as QuyDao['nhin'] }, gh);
  const qDich: QuyDao = { ...q, nhin: [...q.nhin] as QuyDao['nhin'] };
  let qGoc: QuyDao = { ...q, nhin: [...q.nhin] as QuyDao['nhin'] };
  const pTam: [number, number, number] = [0, 0, 0];
  const vNhin = new THREE.Vector3();
  /** camera-controls (?mayquay=cc) khi đã nạp: nó đặt vị trí máy quay, qDich chỉ còn là trạng thái của API. */
  let cc: import('./may-quay-cc').MayQuayCC | null = null;
  /** Đưa qDich sang camera-controls (nếu có). */
  const dayQ = (tucThi = false) => { cc?.dat(qDich, !tucThi); };
  function apMay() {
    if (cc) return;
    viTriMay(q, pTam);
    may.position.set(pTam[0], pTam[1], pTam[2]);
    may.lookAt(vNhin.set(q.nhin[0], q.nhin[1], q.nhin[2]));
  }
  apMay();
  const chepQ = (a: QuyDao): QuyDao => ({ ...a, nhin: [...a.nhin] as QuyDao['nhin'] });

  // ---- Sự kiện ----
  const ngheQ = new Set<(q: QuyDao) => void>();
  const ngheDa = new Set<(r: number) => void>();
  const baoQ = () => { for (const f of ngheQ) f(chepQ(qDich)); };
  const baoDa = () => { for (const f of ngheDa) f(yawDich); };

  // ---- Viên đá ----
  let daHien: DaTrenSan | null = null;
  let bongDa: THREE.Mesh | null = null;
  let yawHien = 0, yawDich = 0;
  let luot = 0;
  let dangBienDich: Promise<unknown> = Promise.resolve();
  const sauBienDich = (fn: () => void) => { dangBienDich = dangBienDich.then(fn, fn); };

  function donDa(d: DaTrenSan | null, b: THREE.Mesh | null) {
    if (b) {
      b.removeFromParent();
      b.traverse((x) => {
        const m = x as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      });
    }
    if (!d) return;
    d.nhom.removeFromParent();
    // Huỷ vật liệu sau lượt biên dịch đang chạy (đổi đá nhanh: three còn đọc vật liệu cũ).
    sauBienDich(() => { d.vatLieu.huy(); d.khoi.hinh.dispose(); });
  }

  async function datDa(d: DaSanKhau | null, tc: TuyChonDatDa = {}): Promise<DaTrenSan | null> {
    const so = ++luot;
    if (!d) {
      donDa(daHien, bongDa);
      daHien = null; bongDa = null;
      veNen(gNen, nenMau, null);
      texNen.needsUpdate = true;
      nc.yeuCauVe();
      return null;
    }
    if (tc.nhuomNen !== false) {
      veNen(gNen, nenMau, d.mau);
      texNen.needsUpdate = true;
      den.datMau(d.mau);
    }
    const ts = thongSoTuDa(d, tc);
    const k = khoiDa(ts, hatSlug(d.slug));
    let v: VatLieuDaV14;
    try {
      v = await taoVatLieuDa(nc, ts, k);
    } catch (e) {
      console.info('[xuong 3D] không tạo được vật liệu đá', e);
      k.hinh.dispose();
      return null;
    }
    if (so !== luot || nc.daDung()) { v.huy(); k.hinh.dispose(); return null; }
    const nuaCao = (k.dinh + k.day) / 2;
    const mesh = new THREE.Mesh(k.hinh, v.vatLieu);
    mesh.position.y = (k.day - k.dinh) / 2; // tâm khối về gốc: xoay quanh giữa viên đá
    const xoay = new THREE.Group();
    xoay.add(mesh);
    const nhom = new THREE.Group();
    nhom.add(xoay);
    const tiLe = tc.tiLe ?? 1;
    nhom.scale.setScalar(tiLe);
    if (tc.viTri) nhom.position.set(...tc.viTri);
    else nhom.position.set(0, nuaCao * tiLe, 0);
    v.ganMesh(mesh);
    if (ts.daSac) v.capNhatDaSac(ts.daSac);
    nhom.visible = false;
    canh.add(nhom);
    // Biên dịch trước khi hiện (đá cũ vẫn trên sân khấu trong lúc chờ): lần đầu không giật.
    const bd = dangBienDich.then(() => chuanBiCanh(renderer, canh, may)).catch(() => { /* vẽ thẳng */ });
    dangBienDich = bd;
    await bd;
    const moi: DaTrenSan = { slug: d.slug, nhom, xoay, mesh, vatLieu: v, khoi: k, ts, nuaCao };
    if (so !== luot || nc.daDung()) { donDa(moi, null); return null; }
    try { v.kiemBienDich(renderer); } catch { /* giữ vật liệu */ }
    donDa(daHien, bongDa);
    bongDa = null;
    if (tc.bong !== false) {
      bongDa = bongDaTrong(nc, d.mau);
      bongDa.position.y = -nuaCao + 0.004 / tiLe;
      bongDa.scale.setScalar(1.15);
      // Sau nắp độ sâu của đá: nửa bóng nằm sau đá không hoà lên đáy đá trong suốt.
      bongDa.traverse((x) => { x.renderOrder = LOP.KINH; });
      nhom.add(bongDa);
    }
    xoay.rotation.y = yawHien = yawDich;
    nhom.visible = true;
    daHien = moi;
    nc.yeuCauVe();
    nc.yeuCauBong();
    return moi;
  }

  // ---- Dụng cụ và phần thêm ----
  let dc: DungCu3D | null = null;
  const phu = new Set<PhanCanh>();
  function datDungCu(m: DungCu3D | null, tc: TuyChonDatDungCu = {}) {
    if (dc && dc !== m) {
      dc.nhom.removeFromParent();
      if (!tc.giuCu) dc.huy();
    }
    dc = m;
    if (m) {
      if (tc.viTri) m.nhom.position.set(...tc.viTri);
      if (tc.tiLe != null) m.nhom.scale.setScalar(tc.tiLe);
      m.nhom.visible = true;
      canh.add(m.nhom);
      m.datTrangThai(tc.trangThai ?? 'dang-dung');
      m.doiBac?.(nc.bac);
    }
    nc.yeuCauVe();
    nc.yeuCauBong();
  }

  // ---- Hướng đèn cho hiện tượng (v8 3D-6) ----
  let nguonDen: ((out: THREE.Vector3) => THREE.Vector3) | null = null;
  const vHuongDen = new THREE.Vector3();
  const vTamDa = new THREE.Vector3();

  // ---- Vòng vẽ: một phần gộp (máy quay, xoay đá, vật liệu đá, dụng cụ, phần thêm) ----
  const phanTong: PhanCanh = {
    capNhat(dt, t, dtTho) {
      let dong = false;
      const ngay = giam.matches;
      // Máy quay
      if (cc) {
        if (cc.capNhat(dt)) dong = true;
        cc.doc(qDich);
      } else {
      const kq = (a: number, b: number) => (ngay ? b : tienToi(a, b, dt));
      q.ngang = kq(q.ngang, qDich.ngang);
      q.cao = kq(q.cao, qDich.cao);
      q.cach = kq(q.cach, qDich.cach);
      for (let i = 0; i < 3; i++) q.nhin[i] = kq(q.nhin[i]!, qDich.nhin[i]!);
      const lech = Math.abs(q.ngang - qDich.ngang) + Math.abs(q.cao - qDich.cao) + Math.abs(q.cach - qDich.cach) * 0.2
        + Math.abs(q.nhin[0] - qDich.nhin[0]) + Math.abs(q.nhin[1] - qDich.nhin[1]) + Math.abs(q.nhin[2] - qDich.nhin[2]);
      if (lech > 1e-4) dong = true;
      else { Object.assign(q, { ngang: qDich.ngang, cao: qDich.cao, cach: qDich.cach }); q.nhin[0] = qDich.nhin[0]; q.nhin[1] = qDich.nhin[1]; q.nhin[2] = qDich.nhin[2]; }
      apMay();
      }
      // Xoay đá
      if (daHien) {
        yawHien = ngay ? yawDich : tienToi(yawHien, yawDich, dt, 16);
        if (Math.abs(yawHien - yawDich) > 1e-4) dong = true;
        else yawHien = yawDich;
        if (daHien.xoay.rotation.y !== yawHien) { daHien.xoay.rotation.y = yawHien; nc.yeuCauBong(); }
        // v8 3D-6: hiện tượng theo đèn chủ đạo (đèn bút khi soi kính lúp, đèn rọi khi xem thường), sau apMay().
        if (nguonDen) nguonDen(vHuongDen);
        else den.huongChinh(daHien.mesh.getWorldPosition(vTamDa), vHuongDen);
        daHien.vatLieu.datHuongDen(vHuongDen);
        if (daHien.vatLieu.capNhat?.(dt, t, dtTho)) dong = true;
      }
      if (dc?.capNhat?.(dt, t, dtTho)) dong = true;
      for (const p of phu) if (p.capNhat?.(dt, t, dtTho)) dong = true;
      return dong;
    },
    sauVe(t) {
      dc?.sauVe?.(t);
      for (const p of phu) p.sauVe?.(t);
    },
    huy() { /* dọn ở huy() của sân khấu */ },
  };

  // ---- Bậc ----
  function apBac(b: Bac) {
    doiBacVatLieu(nc, b);
    daHien?.vatLieu.doiBac?.(b);
    dc?.doiBac?.(b);
    mt.doiBac?.(b);
    for (const p of phu) p.doiBac?.(b);
    if (san) san.visible = renderer.shadowMap.enabled;
    nc.yeuCauVe();
    nc.yeuCauBong();
  }
  nc.khiDoiBac(apBac);
  nc.khiDoiCo(hk.doiCo);
  nc.doiCo();

  nc.datVe(() => { hk.ve(); }, [mt, den, phanTong]);

  // ---- Thao tác: kéo, chụm, cuộn, phím ----
  let kieuKeo: KieuKeo = o.keo ?? 'quy-dao';
  let chanKeo: ((e: PointerEvent) => boolean) | null = null;
  const chamCuon = o.chamCuon !== false;
  const datTouchAction = () => {
    khung.style.touchAction = kieuKeo === 'khong' ? 'auto' : chamCuon ? 'pan-y' : 'none';
    khung.style.cursor = kieuKeo === 'khong' ? '' : 'grab';
  };
  datTouchAction();

  const diem = new Map<number, { x: number; y: number; loai: string }>();
  let chum0 = 0, cach0 = 0;
  let daKeo = false;

  const khoangCach = () => {
    const [a, b] = [...diem.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  function xuong(e: PointerEvent) {
    if (kieuKeo === 'khong' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    // ?mayquay=cc: camera-controls nhận kéo quỹ đạo (listener của nó đăng ký sau, chạy sau hàm này).
    if (cc && kieuKeo === 'quy-dao') { cc.truocKeo(e, !!chanKeo?.(e)); return; }
    if (chanKeo?.(e)) return;
    diem.set(e.pointerId, { x: e.clientX, y: e.clientY, loai: e.pointerType });
    try { khung.setPointerCapture(e.pointerId); } catch { /* bỏ qua */ }
    if (diem.size === 2) { chum0 = khoangCach(); cach0 = qDich.cach; }
    khung.style.cursor = 'grabbing';
    daKeo = false;
  }
  function di(e: PointerEvent) {
    const p = diem.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (diem.size >= 2) {
      const d = khoangCach();
      if (chum0 > 0 && d > 0) {
        qDich.cach = cach0 * (chum0 / d);
        kepQuyDao(qDich, gh);
        daKeo = true;
        nc.yeuCauVe();
      }
      return;
    }
    if (!dx && !dy) return;
    daKeo = true;
    const w = Math.max(200, khung.clientWidth);
    const k = (Math.PI * 1.4) / w; // kéo hết bề rộng khung ≈ 250°
    // Màn cảm ứng với chamCuon: kéo dọc là cuộn trang (touch-action pan-y), chỉ lấy phần ngang.
    const doc = p.loai === 'touch' && chamCuon ? 0 : dy;
    if (kieuKeo === 'da') {
      yawDich += dx * k;
    } else {
      qDich.ngang -= dx * k;
      qDich.cao += doc * k;
      kepQuyDao(qDich, gh);
    }
    nc.yeuCauVe();
  }
  function len(e: PointerEvent) {
    if (!diem.delete(e.pointerId)) return;
    if (diem.size < 2) chum0 = 0;
    if (diem.size === 0) {
      khung.style.cursor = kieuKeo === 'khong' ? '' : 'grab';
      if (daKeo) { if (kieuKeo === 'da') baoDa(); else baoQ(); }
      daKeo = false;
    }
  }
  function cuon(e: WheelEvent) {
    // Không chiếm cuộn trang: chỉ phóng khi giữ Ctrl (chụm trên bàn di) hoặc khung đang được chọn.
    if (kieuKeo === 'khong' || !(e.ctrlKey || document.activeElement === khung)) return;
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    phong(Math.exp(Math.max(-0.5, Math.min(0.5, dy * 0.0015))));
  }
  function phim(e: KeyboardEvent) {
    // Khung không cho kéo: phím không được đổi ngầm đích máy quay (không kẹp, không vẽ lại).
    if (kieuKeo === 'khong' || e.altKey || e.metaKey || (e.ctrlKey && e.key !== '+' && e.key !== '-')) return;
    let xong = true;
    const laDa = kieuKeo === 'da';
    switch (e.key) {
      case 'ArrowLeft': if (laDa) yawDich -= BUOC_PHIM; else qDich.ngang += BUOC_PHIM; break;
      case 'ArrowRight': if (laDa) yawDich += BUOC_PHIM; else qDich.ngang -= BUOC_PHIM; break;
      case 'ArrowUp': if (laDa) xong = false; else qDich.cao += BUOC_PHIM; break;
      case 'ArrowDown': if (laDa) xong = false; else qDich.cao -= BUOC_PHIM; break;
      case '+': case '=': case 'PageUp': qDich.cach *= 0.85; break;
      case '-': case '_': case 'PageDown': qDich.cach /= 0.85; break;
      case 'Home': if (laDa) yawDich = 0; else Object.assign(qDich, chepQ(qGoc)); break;
      default: xong = false;
    }
    if (!xong) return;
    e.preventDefault();
    kepQuyDao(qDich, gh);
    dayQ();
    nc.yeuCauVe();
    if (laDa && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home')) baoDa();
    else baoQ();
  }
  khung.addEventListener('pointerdown', xuong);
  khung.addEventListener('pointermove', di);
  khung.addEventListener('pointerup', len);
  khung.addEventListener('pointercancel', len);
  khung.addEventListener('lostpointercapture', len);
  khung.addEventListener('wheel', cuon, { passive: false });
  khung.addEventListener('keydown', phim);
  const doiGiam = () => nc.yeuCauVe();
  giam.addEventListener('change', doiGiam);

  if (MAY_QUAY_CC) {
    void import('./may-quay-cc').then(({ taoMayQuayCC }) => {
      if (daHuy) return;
      diem.clear();
      cc = taoMayQuayCC({
        may, khung, gh, giam, chamCuon, datTouchAction,
        khiDoi: () => nc.yeuCauVe(),
        khiXong: () => { cc?.doc(qDich); baoQ(); },
      });
      cc.batTat(kieuKeo === 'quy-dao');
      datTouchAction();
      cc.dat(q, false); // vị trí hiện tại, không nhảy
      cc.dat(qDich, true); // rồi tới đích nếu đang chuyển dở
    }).catch((e) => console.warn('[xuong 3D] không nạp được camera-controls, dùng máy quay tự viết', e));
  }

  function phong(k: number) {
    qDich.cach *= k;
    kepQuyDao(qDich, gh);
    dayQ();
    nc.yeuCauVe();
    baoQ();
  }

  // ---- Vừa khung ----
  const hopTam = new THREE.Box3();
  const hopVat = new THREE.Box3();
  const cauTam = new THREE.Sphere();
  function vuaKhung(vat?: THREE.Object3D | THREE.Box3 | null, le = 1.25, tucThi = false) {
    hopTam.makeEmpty();
    if (vat instanceof THREE.Box3) hopTam.copy(vat);
    else if (vat) hopTam.setFromObject(vat);
    else {
      if (dc) {
        dc.nhom.updateMatrixWorld(true);
        hopVat.copy(dc.hop).applyMatrix4(dc.nhom.matrixWorld);
        hopTam.union(hopVat);
      }
      if (daHien) hopTam.union(hopVat.setFromObject(daHien.mesh));
    }
    if (hopTam.isEmpty()) return;
    hopTam.getBoundingSphere(cauTam);
    qDich.nhin = [cauTam.center.x, cauTam.center.y, cauTam.center.z];
    qDich.cach = cachVuaKhung(cauTam.radius, may.fov, may.aspect || 1, le);
    kepQuyDao(qDich, gh);
    qGoc = chepQ(qDich);
    if (tucThi) Object.assign(q, chepQ(qDich));
    apMay();
    dayQ(tucThi);
    nc.yeuCauVe();
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  let daHuy = false;
  return {
    canh, may, renderer, canvas, khung, nguCanh: nc, vatLieu: vl, hauKy: hk,
    bac: () => nc.bac,
    datBac(b) { nc.datBac(b); },
    datDa,
    da: () => daHien,
    datYawDa(rad, tucThi = false) {
      yawDich = rad;
      if (tucThi) yawHien = rad;
      nc.yeuCauVe();
    },
    yawDa: () => yawDich,
    datDungCu,
    dungCu: () => dc,
    them(p) {
      phu.add(p);
      p.doiBac?.(nc.bac);
      nc.yeuCauVe();
      return () => { phu.delete(p); nc.yeuCauVe(); };
    },
    quyDao: () => chepQ(qDich),
    datQuyDao(p, tucThi = false) {
      if (p.nhin) qDich.nhin = [...p.nhin] as QuyDao['nhin'];
      if (p.ngang != null) qDich.ngang = p.ngang;
      if (p.cao != null) qDich.cao = p.cao;
      if (p.cach != null) qDich.cach = p.cach;
      kepQuyDao(qDich, gh);
      if (tucThi) { Object.assign(q, chepQ(qDich)); apMay(); }
      dayQ(tucThi);
      nc.yeuCauVe();
    },
    veGoc(tucThi = false) {
      Object.assign(qDich, chepQ(qGoc));
      if (tucThi) { Object.assign(q, chepQ(qDich)); apMay(); }
      dayQ(tucThi);
      nc.yeuCauVe();
    },
    vuaKhung,
    phong,
    datKeo(k) {
      kieuKeo = k;
      diem.clear();
      cc?.batTat(k === 'quy-dao');
      datTouchAction();
    },
    datChanKeo(f) { chanKeo = f; },
    datNguonDen(f) { nguonDen = f; nc.yeuCauVe(); },
    trung(x, y, vat) {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, may);
      return ray.intersectObjects(vat, true)[0] ?? null;
    },
    ve() { nc.yeuCauVe(); },
    giuVe(id, bat) { nc.giuVe(id, bat); },
    on(su: 'quy-dao' | 'xoay-da', cb: ((q: QuyDao) => void) | ((r: number) => void)) {
      if (su === 'quy-dao') {
        const f = cb as (q: QuyDao) => void;
        ngheQ.add(f);
        return () => { ngheQ.delete(f); };
      }
      const f = cb as (r: number) => void;
      ngheDa.add(f);
      return () => { ngheDa.delete(f); };
    },
    huy() {
      if (daHuy) return;
      daHuy = true;
      luot++;
      khung.removeEventListener('pointerdown', xuong);
      khung.removeEventListener('pointermove', di);
      khung.removeEventListener('pointerup', len);
      khung.removeEventListener('pointercancel', len);
      khung.removeEventListener('lostpointercapture', len);
      khung.removeEventListener('wheel', cuon);
      khung.removeEventListener('keydown', phim);
      giam.removeEventListener('change', doiGiam);
      cc?.huy();
      cc = null;
      ngheQ.clear();
      ngheDa.clear();
      donDa(daHien, bongDa);
      daHien = null; bongDa = null;
      if (dc) { dc.nhom.removeFromParent(); dc.huy(); dc = null; }
      for (const p of phu) p.huy();
      phu.clear();
      if (san) { san.geometry.dispose(); (san.material as THREE.Material).dispose(); san.removeFromParent(); san = null; }
      canh.background = null;
      texNen.dispose();
      hk.huy();
      huyVatLieu(nc);
      nc.huy(); // huy() của môi trường, đèn; dispose renderer, gỡ canvas
      khung.remove();
    },
  };
}

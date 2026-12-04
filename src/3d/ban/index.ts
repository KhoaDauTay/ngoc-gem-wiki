// Cảnh 3D của bàn thẩm định (Three.js, WebGL2): lớp ghép nối nền vẽ (src/3d/nen), viên đá (src/3d/da), dụng cụ
// (src/3d/ban/dung-cu), giá đỡ, máy quay, chế độ tập trung, tương tác, hiệu ứng (src/3d/hieu-ung) và hiệu năng
// (src/3d/hieu-nang.ts) thành API CanhBan. Chỉ VẼ: mọi trạng thái (góc xoay, đèn UV, kết quả chất lỏng, độ phóng và
// độ nét của kính lúp) do src/game/ban-tham-dinh.ts quyết định rồi đẩy vào đây. Import động khi trang game chạy.
// Kế hoạch: docs/phien-ban/v15-chot.md (P5: máy quay, bố cục, tập trung, tương tác, lớp ghép).
//
// Chuyển cảnh (chọn dụng cụ): máy quay và viên đá 450 ms ease-out cubic, dụng cụ mới vào theo đường cung ≤ 400 ms,
// dụng cụ khác lùi khỏi khung rồi ẩn, cùng chạy song song trong capNhat của vòng vẽ; lần thứ hai cùng mẫu 150 ms.
// Giảm chuyển động: cắt cảnh, mờ 150 ms. Đứng yên thì không vẽ khung nào (bỏ xoay chậm tự phát của V14).
import * as THREE from 'three';
import { hatGiong, type Bac, type DiemMay, type DungCu3D, type HinhThuc, type HopBao, type KetQuaNoi, type KieuBaoThe, type MaDungCu, type MaTuChoi, type PhanCanh, type SongUV, type ThongSoDa } from '../hop-dong';
import { taoNguCanh } from '../nen/renderer';
import { chonBac, ghiBac } from '../nen/kha-nang';
import { taoMoiTruong } from '../nen/moi-truong';
import { taoDenBan } from '../nen/den';
import { taoHauKy } from '../nen/hau-ky';
import { doiBacVatLieu, donNhom, huyVatLieu, vatLieu, vatLieuChungCua } from '../nen/vat-lieu';
import { easeOutCubic, taoBoLerp } from '../nen/hoat-canh';
import { khoiDa } from '../da/hinh';
import { taoVatLieuDaDongBo, type VatLieuDaV14 } from '../da/vat-lieu-da';
import { taoBaoThe } from '../da/bao-the';
import { taoDiemLoe } from '../da/diem-loe';
import { taoHieuUng, type HieuUng } from '../hieu-ung';
import { chuanBiCanh, taoBoDieuTiet } from '../hieu-nang';
import { dungBan } from './ban-go';
import { dungGiaDo } from './gia-do';
import { LUP_FOV, MS_CHUYEN, MS_LAP } from './bo-cuc';
import { taoMayQuay, type TrangThaiDat } from './may-quay';
import { taoTapTrung } from './tap-trung';
import { taoTuongTac } from './tuong-tac';
import { taoTuChoi, type Hoat } from './tu-choi';
import { dungKhucXaKe } from './dung-cu/khuc-xa-ke';
import { dungPhanCuc } from './dung-cu/phan-cuc';
import { dungLuongSac } from './dung-cu/luong-sac';
import { dungDenUv } from './dung-cu/den-uv';
import { dungChatLong } from './dung-cu/chat-long';
import { dungKinhLup } from './dung-cu/kinh-lup';

export type { HopBao } from '../hop-dong';

export type MauVat = {
  mau: string; kieu: string; hinhThuc: HinhThuc; baoThe: KieuBaoThe[]; catKhaiRo: boolean;
  /** Chiết suất (mép thấp trong bài) để vật liệu khúc xạ đúng độ "lửa"; null = dùng 1,55. */
  ri: number | null;
  /** Tán sắc B–G đọc từ bảng bài (V15); null = không có số, tán sắc 0. */
  tanSac: number | null;
};

export interface CanhBan {
  // Giữ nguyên từ V14
  datMauVat(m: MauVat): void;
  /** Dựng lại lớp bao thể của mẫu đang bày (bước nguồn gốc thêm dấu vết), giữ nguyên viên đá và góc xoay. */
  datBaoThe(ds: KieuBaoThe[]): void;
  /** Chọn dụng cụ (null = cất). Huỷ hoạt cảnh từ chối đang chạy (promise của nó resolve ngay). */
  cheDo(ma: MaDungCu | null): void;
  datYaw(d: number): void;
  hienBaoThe(v: number): void;
  /** Đèn UV: bat, màu phát quang trong bài (null = trơ / không rõ), sóng. */
  datUv(bat: boolean, mau: string | null, song: SongUV): void;
  datPhanCuc(s: number): void;
  dungCoc(nhan: string[]): void;
  /** R5: chặn lúc áp, không chặn lúc chọn. Dụng cụ vẫn tiến vào giữa bàn, đá thử áp rồi lùi về tư thế chờ. */
  tuChoi(ma: MaDungCu, lyDo: MaTuChoi): Promise<void>;
  /**
   * Thả đá vào cốc i. khiCham gọi đúng một lần khi đá chạm mặt chất lỏng (giảm chuyển động: gọi ngay).
   * Promise trả true khi đá đã tới chỗ; false khi cú thả bị huỷ (mất context, đổi dụng cụ, đổi mẫu): UI không ghi.
   * chenh (thêm, tuỳ chọn): |tỷ trọng đá − tỷ trọng chất lỏng| để hoạt cảnh nhanh chậm đúng độ chênh.
   */
  thaChatLong(i: number, k: KetQuaNoi, khiCham?: () => void, chenh?: number): Promise<boolean>;
  nhacKhoiCoc(): void;
  /** Kính lúp: độ phóng (1–2,5, đổi góc nhìn). */
  datPhong(p: number): void;
  /** 3D: không làm gì (đã thay bằng datTieuCu). Giữ cho hợp đồng chung với cảnh 2D. */
  datMo(px: number): void;
  huy(): void;
  // Mới ở V15
  /** 0–100, cùng thang núm lấy nét: đá dịch theo trục nhìn, bao thể nét theo độ sâu. */
  datTieuCu(z: number): void;
  datDen(d: 'natri' | 'trang'): void;
  /** Hình chiếu của mẫu (viên đá + ổ nhẫn) đã nới 15% mỗi cạnh, px CSS trong khung sân khấu. */
  hopBaoMau(): HopBao | null;
  /** Phần sân khấu bị lớp HTML che ở mép trên/dưới (px): máy quay dời tâm khung hình cho mẫu nằm giữa phần còn lại. */
  datVungTrong(le: { tren: number; duoi: number }): void;
  /**
   * 'chon': bấm dụng cụ trong cảnh (toàn bàn). 're': rê chuột lên dụng cụ (null = rời).
   * 'hop-mau' (thêm): hình chiếu mẫu đổi, báo sau khi chuyển cảnh dừng (để lớp HTML tránh mẫu).
   */
  on(su: 'chon' | 're', cb: (ma: MaDungCu | null) => void): () => void;
  on(su: 'hop-mau', cb: (h: HopBao | null) => void): () => void;
  /** Mô tả tĩnh cho aria-label: hình thức mẫu, dụng cụ đang cầm (không lộ tên đá). */
  moTa(): string;
  bac(): Bac;
  datBac(b: Bac | 'tu-dong'): void;
  khoanhKhac(k: 'cham' | 'cheo' | 'uv' | 'dau'): void;
  /**
   * Thêm: biên dịch trước mọi shader của cảnh (kể cả dụng cụ đang ẩn, vật liệu mẫu đang bày). Gọi sau datMauVat,
   * chờ xong rồi mới ẩn chữ "Đang dọn bàn". Lần gọi sau trả lại cùng promise; datMauVat tự gọi nếu chưa ai gọi.
   */
  chuanBi(): Promise<void>;
}

// Màu dựng sẵn (không cấp phát trong vòng vẽ).
const MAU_NEN = new THREE.Color('#120e0b');
const NEN_UV: Record<SongUV, THREE.Color> = { dai: new THREE.Color('#0b0614'), ngan: new THREE.Color('#050a12') };
const MAU_UV_MAC_DINH = '#e9efff';

const TEN_HINH: Record<HinhThuc, string> = {
  roi: 'đá rời đã mài giác',
  tho: 'đá thô',
  'gan-lo': 'gắn nhẫn, mặt bàn lộ',
  'gan-che': 'gắn nhẫn, chấu che mặt bàn',
};
const TEN_DC: Record<MaDungCu, string> = {
  'kinh-lup': 'kính lúp', 'khuc-xa-ke': 'khúc xạ kế', 'phan-cuc': 'kính phân cực',
  'luong-sac': 'kính lưỡng sắc', 'chat-long': 'chất lỏng nặng', uv: 'đèn UV',
};
/** Mốc (ms kể từ lúc đá bắt đầu thử áp) đá chạm dụng cụ trong hoạt cảnh từ chối (tu-choi.ts). */
const CHAM_TU_CHOI: Record<MaTuChoi, number> = { 'tho-khong-phang': 250, 'chau-che': 250, 'kim-loai-nhan': 350 };
/** Đá nảy nhẹ khi chạm lăng kính (khoảnh khắc 'cham'), ms. */
const MS_NAY = 160;

// Phần tuỳ chọn của các module khác (đã có ở khung hoặc vai khác thêm): gọi qua kiểu này để không vỡ khi bị bỏ.
type CoV14<T> = T & Partial<{ capNhatV14(...a: unknown[]): void }>;
type DungCuMo = DungCu3D & Partial<{ khoanhKhac(k: string): void }>;

const vTam = new THREE.Vector3();

export function taoCanhBan(khung: HTMLElement, tuyChon: { khiMatContext?: () => void } = {}): CanhBan {
  let daHuy = false;
  let matCtx = false;
  const nc = taoNguCanh(khung, {
    bac: chonBac(), nen: '#120e0b', bong: true,
    khiMatContext: () => {
      matCtx = true;
      huyHoat();
      cl.huyTha();
      tuyChon.khiMatContext?.();
    },
  });
  const { canh, canvas, giam } = nc;
  let bacHien: Bac = nc.bac;
  const mt = taoMoiTruong(nc, 'ban');

  // ---- Bàn, đèn, vật liệu chung ----
  const vl = vatLieu(nc);
  const dungChung = vatLieuChungCua(nc);
  const banGo = dungBan(nc, vl);
  canh.add(banGo.nhom);
  const tamLot = banGo.tamLot;
  const den = taoDenBan(nc) as CoV14<ReturnType<typeof taoDenBan>>;

  // ---- Viên đá ----
  const nhomDa = new THREE.Group(); // vị trí trên bàn
  const xoay = new THREE.Group(); // góc xoay của người chơi
  nhomDa.add(xoay);
  nhomDa.position.set(0, 0.78, 0);
  nhomDa.scale.setScalar(0.62);
  canh.add(nhomDa);
  let vat: THREE.Mesh | null = null;
  let vlDa: VatLieuDaV14 | null = null;
  let loe: (PhanCanh & { datGoc(yaw: number): void }) | null = null;
  const mauUvC = new THREE.Color(MAU_UV_MAC_DINH);
  const baoThe = new THREE.Group(); // chứa lớp bao thể của mẫu đang bày
  const giaDo = dungGiaDo(nc, vl);
  const nhan = giaDo.nhomNhan; // ổ nhẫn
  xoay.add(baoThe, nhan);
  let bt: CoV14<ReturnType<typeof taoBaoThe>> | null = null;
  canh.add(giaDo.de);
  xoay.add(giaDo.nhip); // quay cùng đá: càng không quét xuyên đá khi xoay
  /** Các vật tạo nên hình bao của mẫu (viên đá, ổ nhẫn), mảng dùng lại. */
  const vatMau: THREE.Object3D[] = [nhan];

  /** Trạng thái dùng chung giữa lớp ghép, máy quay và hoạt cảnh từ chối. */
  const S: TrangThaiDat & {
    nhomDa: THREE.Group; dinhVat: number; dayVat: number; dinhNhan: number; dangTha(): boolean;
  } = {
    cheDo: 'nghi',
    coNhan: false,
    laTho: false,
    phong: 1,
    tieuCu: 50,
    soCoc: 5,
    choTuChoi: false,
    daDich: new THREE.Vector3(0, 0.78, 0),
    tiLeDich: 0.62,
    nhomDa,
    dangTha: () => cl.dangTha(),
    /** Đỉnh và đáy của khối đá (toạ độ trong khối, trước khi lật), để đặt đá chạm đúng mặt lăng kính. */
    dinhVat: 0.3,
    dayVat: 0.86,
    /** Đỉnh móng chấu (khi lật úp lên lăng kính, đây là điểm thấp nhất). */
    dinhNhan: 0,
  };

  // ---- Dụng cụ (vị trí, tỉ lệ, visible do tap-trung.ts đặt theo bo-cuc.ts) ----
  const cl = dungChatLong(nc, vl);
  const kxk = dungKhucXaKe(nc, vl);
  const pc = dungPhanCuc(nc, vl);
  const ls = dungLuongSac(nc, vl);
  const uvDc = dungDenUv(nc, vl);
  const lup = dungKinhLup(nc, vl);
  const dungCu: DungCu3D[] = [kxk, pc, ls, uvDc, cl, lup];
  for (const d of dungCu) canh.add(d.nhom);
  const tc3 = taoTuChoi(nc, vl.kim as THREE.MeshStandardMaterial, cl.nhom, () => cl.xCoc?.(0));

  // ---- Máy quay, chế độ tập trung, tương tác ----
  const mq = taoMayQuay(nc);
  const tt = taoTapTrung(nc, dungCu, { mq, mau: () => vatMau });
  const tg = taoTuongTac(nc, dungCu, { re: (ma) => tt.datRe(ma) });

  // ---- Hậu kỳ (P2): bloom, vignette; MSAA ở render target ----
  const hk = taoHauKy(nc);

  // ---- Hiệu ứng (P10) và hiệu năng (P12): lỗi ở đây không được làm hỏng bàn ----
  let hu: HieuUng | null = null;
  try { hu = taoHieuUng(canh, { giam: giam.matches, bac: bacHien }); } catch (e) { console.info('[ban-3d] không tạo được hiệu ứng', e); }
  const khiDoiGiam = () => hu?.datTuyChon?.({ giam: giam.matches });
  giam.addEventListener?.('change', khiDoiGiam);
  let bdt: { khung(dtMs: number): void; dung(): void } | null = null;
  function taoBdt() {
    try { bdt?.dung(); } catch { /* đã dừng */ }
    bdt = null;
    try {
      bdt = taoBoDieuTiet(nc.renderer, { bac: bacHien, onDoi: () => { nc.doiCo(); nc.yeuCauVe(); } });
    } catch (e) { console.info('[ban-3d] không tạo được bộ điều tiết', e); }
  }
  taoBdt();

  // ---- Trạng thái vẽ ----
  let yaw = 0;
  let hienBT = 0;
  let uv: { bat: boolean; coMau: boolean; song: SongUV } = { bat: false, coMau: false, song: 'dai' };
  let sangPC = 0;
  let hoat: Hoat | null = null;
  let rungTuChoi = false; // đã rung + vệt đỏ cho lần từ chối đang chạy
  const diemMay: DiemMay = { pos: new THREE.Vector3(), nhin: new THREE.Vector3(), fov: 34 };
  const diemTam: DiemMay = { pos: new THREE.Vector3(), nhin: new THREE.Vector3(), fov: 34 };
  /** Dụng cụ (và 'nghi') đã ghé trong mẫu này: lần thứ hai chuyển cảnh 150 ms. */
  const daGhe = new Set<MaDungCu | 'nghi'>();

  // Viên đá chuyển cùng nhịp máy quay (thay lerp mũ của V14: dừng đúng lúc, không kéo dài 1,3 s).
  const daTu = new THREE.Vector3();
  let daS0 = 0.62, daBd = 0, daMs = 0, daChay = false;
  let nayBd = -1;
  function chuyenDa(ms: number) {
    if (cl.dangTha()) return;
    if (giam.matches || ms <= 0) {
      daChay = false;
      nhomDa.position.copy(S.daDich);
      nhomDa.scale.setScalar(S.tiLeDich);
      return;
    }
    daTu.copy(nhomDa.position);
    daS0 = nhomDa.scale.x;
    daBd = performance.now();
    daMs = ms;
    daChay = true;
  }

  /** Mẫu đang bày (để datBaoThe dựng lại lớp bao thể mà không dựng lại viên đá). */
  let mauHien: MauVat | null = null;
  const hatCua = (m: MauVat) => hatGiong([...m.mau, ...m.kieu].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
  let khoiHien: ReturnType<typeof khoiDa> | null = null;
  function datMauVat(m: MauVat) {
    huyHoat();
    cl.huyTha(); // đổi mẫu giữa lúc thả: huỷ cú thả cũ (promise báo bị huỷ), không để RAF cũ kéo đá mới
    mauHien = m;
    if (vat) {
      hu?.phatQuang(vat, null, 0);
      xoay.remove(vat);
      vat.geometry.dispose();
      vlDa?.huy();
      loe?.huy();
      loe = null;
    }
    const rand = hatCua(m);
    S.laTho = m.hinhThuc === 'tho';
    const ts: ThongSoDa = { mau: m.mau, kieu: m.kieu, tho: S.laTho, ior: m.ri, tanSac: m.tanSac, catKhaiRo: m.catKhaiRo };
    const kd = khoiDa(ts, rand);
    khoiHien = kd;
    S.dinhVat = kd.dinh;
    S.dayVat = kd.day;
    // Mũi nhíp (ở x ≈ 0,62 trong hình nhíp) chạm mép gờ: dời theo bán kính thật của đá (brilliant 1, bậc 1,25).
    kd.hinh.computeBoundingBox();
    const bk = kd.hinh.boundingBox ? kd.hinh.boundingBox.max.x : 1;
    giaDo.nhip.position.x = bk - 0.65; // mũi lấn vào 0,03: hai hàm ôm sát trên dưới gờ, không cắm vào mặt vương miện
    vlDa = taoVatLieuDaDongBo(ts, kd, nc);
    vat = new THREE.Mesh(kd.hinh, vlDa.vatLieu);
    vat.castShadow = true;
    xoay.add(vat);
    vlDa.ganMesh?.(vat);
    // Bậc Cao: khúc xạ BVH tải lười do vat-lieu-da.ts tự gọi (đổi vật liệu khi xong; lỗi thì giữ MeshPhysical).
    try { loe = taoDiemLoe(nc, vat, { trong: vlDa.truyenQuaGoc > 0 }); } catch { loe = null; }
    vatMau.length = 0;
    vatMau.push(vat, nhan);
    dungNhan(m.hinhThuc);
    yaw = 0;
    S.choTuChoi = false;
    daGhe.clear();
    S.tieuCu = 50;
    apCheDo(0);
    dungBaoThe(m, rand);
    apDen();
    nc.yeuCauVe();
    nc.yeuCauBong();
    // Biên dịch trước vật liệu của mẫu mới (chương trình thường đã có sẵn: nhanh). P7 có thể gọi chuanBi() ngay sau
    // datMauVat và chờ; lần gọi trong setTimeout trả lại cùng promise.
    if (!choBienDich) {
      huaChuanBi = null;
      window.setTimeout(() => { void chuanBi(); }, 0);
    }
  }

  function dungNhan(h: HinhThuc) {
    const r = giaDo.nhan(h);
    S.coNhan = h === 'gan-lo' || h === 'gan-che';
    S.dinhNhan = r?.dinh ?? 0;
  }

  function dungBaoThe(m: MauVat, rand: () => number) {
    bt?.huy();
    bt = taoBaoThe(nc, m.baoThe, m.catKhaiRo, khoiHien, rand, m.mau);
    bt.datTieuCu?.(S.tieuCu);
    baoThe.add(bt.nhom);
  }

  /** Tính đích máy quay và viên đá theo chế độ rồi chuyển (ms 0 = đặt ngay). */
  function apCheDo(ms: number) {
    mq.tinhDich(S, diemMay);
    mq.diToi(diemMay, ms);
    chuyenDa(ms);
    nc.yeuCauVe();
    nc.yeuCauBong();
  }

  /** Đẩy chế độ hiện tại vào đèn, hậu kỳ, vật liệu đá (theo hợp đồng của P1, P2). */
  function apDen() {
    const toi = S.cheDo === 'uv' && uv.bat;
    den.datCheDo(S.cheDo === 'nghi' ? null : S.cheDo, { bat: uv.bat, song: uv.song }, sangPC);
    hk.datUv(toi);
    vlDa?.datCheDo(toi ? 'uv' : S.cheDo === 'phan-cuc' ? 'phan-cuc' : 'thuong', { sang: sangPC, mauUv: uv.coMau ? `#${mauUvC.getHexString()}` : null });
  }

  // ---- Hoạt cảnh từ chối (F6) ----
  const datLaiHoat = () => tc3.datLai(S);
  function huyHoat() {
    if (!hoat) return;
    const x = hoat.xong;
    hoat = null;
    datLaiHoat();
    nc.yeuCauVe();
    x();
  }

  // ---- Biên dịch trước (P12) ----
  let huaChuanBi: Promise<void> | null = null;
  let choBienDich = false;
  /** Chỉ lần chuẩn bị đầu (mở bàn) mới hoãn vẽ; mẫu sau vẫn vẽ trong lúc biên dịch vật liệu mới (thường đã có sẵn). */
  let chanVe = true;
  function chuanBi(): Promise<void> {
    if (huaChuanBi) return huaChuanBi;
    choBienDich = true;
    const het = new Promise<void>((r) => window.setTimeout(r, 2500));
    huaChuanBi = Promise.race([chuanBiCanh(nc.renderer, canh, nc.may).catch(() => undefined), het]).then(() => {
      choBienDich = false;
      chanVe = false;
      nc.yeuCauVe();
      nc.yeuCauBong();
    });
    return huaChuanBi;
  }
  // Chưa ai bày mẫu sau 400 ms: vẫn biên dịch bàn và dụng cụ.
  const henChuanBi = window.setTimeout(() => { void chuanBi(); }, 400);

  // ---- Vòng vẽ (theo yêu cầu; khung chung ở nen/renderer.ts) ----
  const l = taoBoLerp();
  let hoatXongKhung = false;
  const lopGhep: PhanCanh = {
    capNhat(dt, t, dtThoMs) {
      l.batDau();
      const k = giam.matches ? 1 : 1 - Math.exp(-dt * 7); // nhịp của đèn và vật liệu (den.ts suy dt từ k này)
      let dong = mq.capNhat!(dt, t);
      if (tt.capNhat!(dt, t)) dong = true;
      let hoatXong = false;
      const eHoat = hoat ? t - hoat.bd - hoat.tre : -1;
      if (hoat && eHoat >= 0) {
        hoatXong = tc3.khungHoat(hoat, eHoat, S);
        const mc = CHAM_TU_CHOI[hoat.ma];
        if (eHoat >= mc && !rungTuChoi) {
          rungTuChoi = true;
          vTam.copy(nhomDa.position);
          vTam.y -= Math.max(S.dinhVat, S.coNhan ? S.dinhNhan : 0) * nhomDa.scale.x;
          hu?.vetDo?.(vTam.clone(), 0.4);
        }
        // Rung ngang tắt dần 200 ms ngay khi chạm (không rung khi giảm chuyển động).
        if (!giam.matches && eHoat >= mc && eHoat < mc + 200) {
          const u = (eHoat - mc) / 200;
          nhomDa.position.x += Math.sin(u * Math.PI * 8) * 0.018 * (1 - u);
        }
      } else if (!cl.dangTha()) {
        let s = S.tiLeDich;
        if (daChay) {
          const p = Math.min(1, Math.max(0, (t - daBd) / daMs));
          const e = easeOutCubic(p);
          nhomDa.position.lerpVectors(daTu, S.daDich, e);
          s = daS0 + (S.tiLeDich - daS0) * e;
          if (p >= 1) daChay = false;
          else dong = true;
          nc.yeuCauBong();
        } else if (nhomDa.position.distanceToSquared(S.daDich) > 1e-10) {
          nhomDa.position.copy(S.daDich); // thao tác tay (núm lấy nét): theo ngay
          nc.yeuCauBong();
        }
        if (nayBd >= 0) {
          const p = (t - nayBd) / MS_NAY;
          if (p >= 1) nayBd = -1;
          else {
            s *= 1 + 0.03 * Math.sin(Math.max(0, p) * Math.PI);
            dong = true;
          }
        }
        if (Math.abs(nhomDa.scale.x - s) > 1e-6) nhomDa.scale.setScalar(s);
      }
      // Đá rời: nằm trên đế nhung khi nghỉ; kẹp bằng nhíp khi soi kính lúp.
      giaDo.de.visible = !S.coNhan && (S.cheDo === 'nghi' || S.cheDo === 'uv' || S.cheDo === 'luong-sac');
      giaDo.nhip.visible = !S.coNhan && S.cheDo === 'kinh-lup';
      tamLot.visible = S.cheDo !== 'khuc-xa-ke' && S.cheDo !== 'phan-cuc';
      const gocYaw = (yaw * Math.PI) / 180;
      xoay.rotation.set(S.cheDo === 'khuc-xa-ke' ? Math.PI : S.cheDo === 'phan-cuc' ? 0 : S.cheDo === 'kinh-lup' ? 0.18 : 0.32, gocYaw, 0);
      if (bt) {
        bt.datHien(hienBT);
        bt.capNhatV14?.(gocYaw);
        if (bt.capNhat?.(dt, t)) dong = true;
      }
      baoThe.visible = S.cheDo === 'kinh-lup' && hienBT > 0.01;
      // Đèn, vật liệu đá theo chế độ (P2, P1)
      const toi = S.cheDo === 'uv' && uv.bat;
      den.capNhatV14?.(S.cheDo, toi, sangPC, t, l, k);
      if (den.capNhat?.(dt, t)) dong = true;
      if (uvDc.vlOng) uvDc.vlOng.emissiveIntensity = l.L(uvDc.vlOng.emissiveIntensity, toi ? 4 : 0.12, k);
      if (kxk.vlDenNatri) kxk.vlDenNatri.emissiveIntensity = S.cheDo === 'khuc-xa-ke' ? 3 : 0.6;
      if (pc.vlSang) pc.vlSang.emissiveIntensity = S.cheDo === 'phan-cuc' ? 0.15 + sangPC * 0.3 : 0.35;
      vlDa?.capNhatV14({ cheDo: S.cheDo, toi, uvCoMau: uv.coMau, mauUv: mauUvC, sangPC, k, l });
      if (loe?.capNhat?.(dt, t)) dong = true;
      for (const d of dungCu) if (d.capNhat?.(dt, t)) dong = true;
      if (canh.background instanceof THREE.Color) l.LC(canh.background, toi ? NEN_UV[uv.song] : MAU_NEN, k);
      // Hiệu ứng (P10) cập nhật sau vật liệu đá: lúc đang tăng dần phát quang thì hiệu ứng thắng trong khung.
      if (hu?.capNhat(dt)) dong = true;
      bdt?.khung(dtThoMs ?? dt * 1000); // khoảng rAF thật (chưa kẹp 50 ms): đo được khung dài
      if (l.lechVat() > 1e-4 || cl.dangTha() || hoat) nc.yeuCauBong();
      hoatXongKhung = hoatXong;
      return dong || l.lech() > 1e-4;
    },
    sauVe() {
      if (hoatXongKhung && hoat) {
        const x = hoat.xong;
        hoat = null;
        datLaiHoat();
        nhomDa.position.copy(S.daDich);
        nc.yeuCauVe();
        x();
      }
      hoatXongKhung = false;
      tt.sauVe();
    },
    huy() {
      window.clearTimeout(henChuanBi);
      giam.removeEventListener?.('change', khiDoiGiam);
      tg.huy();
      tt.huy();
      mq.huy();
      try { hu?.huy(); } catch { /* đã dọn */ }
      try { bdt?.dung(); } catch { /* đã dừng */ }
      bt?.huy();
      loe?.huy();
      vlDa?.huy();
      for (const d of dungCu) d.huy();
      donNhom(canh, dungChung);
      huyVatLieu(nc);
      banGo.huy();
      giaDo.huy();
      tc3.huy();
      mt.huy();
      den.huy();
      hk.huy();
    },
  };
  // Đổi cỡ khung: đăng ký sau khi mọi biến trạng thái đã khai báo (nc.doiCo gọi lại ngay, đồng bộ).
  nc.khiDoiCo(hk.doiCo);
  let coTruoc = '';
  nc.khiDoiCo((w, h) => {
    // Chỉ đổi pixelRatio (bộ điều tiết P12) thì không đụng máy quay: không cắt ngang chuyển cảnh đang chạy.
    const co = `${w}x${h}`;
    if (co === coTruoc) return;
    coTruoc = co;
    mq.doiCo(w, h);
    apCheDo(0); // khung đổi tỉ lệ: đặt lại điểm máy quay (khung hẹp lùi ra) ngay, không chuyển cảnh
  });
  nc.doiCo();

  // Đổi bậc (người chơi chọn hoặc renderer tự hạ khi máy chậm): vật liệu, BVH, bao thể, dụng cụ, hiệu ứng, bộ điều tiết.
  function apBac(moi: Bac) {
    if (daHuy || moi === bacHien) return;
    bacHien = moi;
    doiBacVatLieu(nc, moi);
    vlDa?.doiBac?.(moi);
    bt?.doiBac?.(moi);
    for (const d of dungCu) d.doiBac?.(moi);
    mt.doiBac?.(moi);
    hu?.datTuyChon?.({ bac: moi });
    taoBdt();
    nc.yeuCauVe();
    nc.yeuCauBong();
  }
  nc.khiDoiBac?.(apBac);

  nc.datVe(() => {
    if (choBienDich && chanVe) { nc.yeuCauVe(); return; } // lần đầu đang biên dịch trước: chưa vẽ (lớp 2D còn hiện bên dưới)
    hk.ve();
  }, [lopGhep], {
    ban: () => cl.dangTha() || hoat !== null,
    nghi: () => false,
  });

  /** Đổi chế độ dụng cụ (dùng chung cho cheDo và tuChoi). Trả thời lượng chuyển cảnh. */
  function doiCheDo(ma: MaDungCu | null): number {
    const moi = ma ?? 'nghi';
    const cu = S.cheDo;
    if (moi !== cu) cl.huyTha();
    S.cheDo = moi;
    if (S.cheDo !== 'uv' && uv.bat) {
      uv = { bat: false, coMau: false, song: uv.song };
      uvDc.datUv(false, uv.song); // mô hình đèn (cần gạt, ống) về tắt, khớp nút HTML
      if (vat) hu?.phatQuang(vat, null, 0);
    }
    const ms = moi === cu ? MS_LAP : daGhe.has(moi) ? MS_LAP : MS_CHUYEN;
    daGhe.add(moi);
    tt.datDangDung(ma, ms);
    tg.datBat(moi === 'nghi');
    apDen();
    return ms;
  }

  function huy() {
    if (daHuy) return;
    daHuy = true;
    huyHoat();
    cl.huyTha();
    nc.huy();
  }

  const ngheHop = new Set<(h: HopBao | null) => void>();
  tt.khiDoiHop((h) => { for (const cb of ngheHop) cb(h); });

  return {
    datMauVat,
    datBaoThe(ds: KieuBaoThe[]) {
      if (!mauHien) return;
      mauHien = { ...mauHien, baoThe: ds };
      dungBaoThe(mauHien, hatCua(mauHien));
      nc.yeuCauVe();
    },
    cheDo(ma: MaDungCu | null) {
      huyHoat();
      const ms = doiCheDo(ma);
      S.choTuChoi = false;
      apCheDo(ms);
    },
    datYaw(d: number) {
      yaw = d;
      const r = (d * Math.PI) / 180;
      loe?.datGoc(r);
      if (S.cheDo === 'phan-cuc') pc.datGoc(r);
      nc.yeuCauVe();
      nc.yeuCauBong();
    },
    hienBaoThe(v: number) {
      // Kính lúp vừa bắt sáng: loé nhỏ trên mặt đá (P10), một lần mỗi lần vượt ngưỡng.
      if (S.cheDo === 'kinh-lup' && v >= 0.6 && hienBT < 0.6 && hu) {
        nhomDa.getWorldPosition(vTam);
        vTam.y += S.dinhVat * nhomDa.scale.x;
        hu.loeSang(vTam.clone());
      }
      hienBT = v;
      nc.yeuCauVe();
    },
    datUv(bat: boolean, mauPQ: string | null, song: SongUV) {
      const truoc = uv.bat;
      uv = { bat, coMau: !!mauPQ, song };
      if (mauPQ) mauUvC.set(mauPQ);
      uvDc.datUv(bat, song);
      apDen(); // den.ts đổi màu ánh UV theo sóng
      if (vat && (bat || truoc)) hu?.phatQuang(vat, bat && mauPQ ? new THREE.Color(mauPQ).getHex() : null, bat ? 1 : 0);
      nc.yeuCauVe();
    },
    datPhanCuc(s: number) {
      sangPC = s;
      pc.datSang(s);
      apDen();
      nc.yeuCauVe();
    },
    datPhong(p: number) {
      S.phong = p;
      if (S.cheDo === 'kinh-lup') mq.datFov(LUP_FOV / Math.max(1, p));
      nc.yeuCauVe();
    },
    datMo() { /* 3D: độ nét nằm ở datTieuCu (bao thể theo độ sâu), không làm mờ canvas */ },
    dungCoc(nhanSo: string[]) {
      cl.dungCoc(nhanSo);
      S.soCoc = nhanSo.length;
      tt.boTriLai('chat-long');
      if (S.cheDo === 'chat-long') apCheDo(0);
      nc.yeuCauVe();
      nc.yeuCauBong();
    },
    tuChoi(ma: MaDungCu, lyDo: MaTuChoi): Promise<void> {
      huyHoat();
      const daCo = S.cheDo === ma && !giam.matches;
      const ms = doiCheDo(ma);
      S.choTuChoi = true;
      apCheDo(daCo ? MS_LAP : ms);
      return new Promise<void>((xong) => {
        if (daHuy || matCtx) return xong();
        // Chờ dụng cụ và máy quay tới chỗ rồi mới áp đá.
        const tre = giam.matches ? 0 : daCo ? 0 : Math.max(tt.conLai(ma), mq.conLai());
        rungTuChoi = false;
        hoat = { ma: lyDo, bd: performance.now(), tre, batDau: false, s0: S.tiLeDich, xong };
        nc.yeuCauVe();
      });
    },
    thaChatLong(i: number, ket: KetQuaNoi, khiCham?: () => void, chenh?: number): Promise<boolean> {
      huyHoat();
      // Bấm lọ khác khi đá còn đang rơi: kết thúc ngay cú thả cũ (review B-10).
      if (cl.dangTha()) {
        if (cl.xongNgay) cl.xongNgay();
        else cl.huyTha();
      }
      S.choTuChoi = false;
      daChay = false;
      // Đặt dãy cốc ngay vào tư thế dùng để điểm rơi tính đúng cả khi dãy cốc chưa tiến tới nơi.
      tt.xongNgay('chat-long');
      const cham = () => {
        khiCham?.();
        if (!hu) return;
        const v = new THREE.Vector3();
        if (cl.matCoc) cl.matCoc(i, v);
        else nhomDa.getWorldPosition(v);
        const r = (cl.banKinhTrong ?? 0.36) * cl.nhom.scale.x;
        hu.goNuoc(v, r);
        hu.bot(nhomDa.getWorldPosition(new THREE.Vector3()), ket === 'noi' ? 2 : 4);
      };
      return cl.tha(i, ket, nhomDa, cham, { dayVat: S.dayVat, daDich: S.daDich, daDung: daHuy || matCtx, ...(chenh != null ? { chenh } : {}) });
    },
    nhacKhoiCoc() { S.choTuChoi = false; apCheDo(MS_LAP); },
    huy,
    datTieuCu(z: number) {
      S.tieuCu = Math.min(100, Math.max(0, z));
      bt?.datTieuCu?.(S.tieuCu);
      if (S.cheDo === 'kinh-lup' && !hoat && !cl.dangTha()) mq.tinhDich(S, diemTam); // chỉ dời đích của đá
      nc.yeuCauVe();
    },
    datDen(d: 'natri' | 'trang') { kxk.datDen(d); nc.yeuCauVe(); },
    hopBaoMau() { return tt.hopBaoMau(); },
    datVungTrong(le: { tren: number; duoi: number }) { mq.datVungTrong(le); },
    on(su: 'chon' | 're' | 'hop-mau', cb: ((ma: MaDungCu | null) => void) | ((h: HopBao | null) => void)) {
      if (su === 'hop-mau') {
        const f = cb as (h: HopBao | null) => void;
        ngheHop.add(f);
        return () => { ngheHop.delete(f); };
      }
      return tg.on(su, cb as (ma: MaDungCu | null) => void);
    },
    moTa() {
      const hinh = mauHien ? TEN_HINH[mauHien.hinhThuc] : 'chưa bày';
      return `Mẫu: ${hinh}. ${S.cheDo === 'nghi' ? 'Chưa cầm dụng cụ.' : `Đang dùng ${TEN_DC[S.cheDo]}.`}`;
    },
    bac: () => bacHien,
    datBac(b: Bac | 'tu-dong') {
      ghiBac(b);
      const moi: Bac = b === 'tu-dong' ? chonBac() : b;
      if (moi === bacHien) return;
      nc.datBac?.(moi); // renderer + mọi phần đã đăng ký khiDoiBac (đèn, hậu kỳ, apBac bên dưới)
    },
    khoanhKhac(k: 'cham' | 'cheo' | 'uv' | 'dau') {
      if (k === 'cham') {
        kxk.cham?.();
        if (!giam.matches) nayBd = performance.now();
      } else if (k === 'cheo') pc.loeVach?.();
      const dc = dungCu.find((d) => d.ma === S.cheDo) as DungCuMo | undefined;
      dc?.khoanhKhac?.(k);
      nc.yeuCauVe();
    },
    chuanBi,
  } as CanhBan;
}

// Chế độ tập trung (v15-chot.md mục 1.1, P5). Mẫu và dụng cụ đang dùng luôn ở trên cùng:
//  - toàn bàn: dụng cụ nghỉ ở hai cánh (bo-cuc.ts), mép trong tính từ hộp bao thật nên không chen vào hình chiếu mẫu;
//  - đang dùng một dụng cụ: dụng cụ đó vào giữa bàn theo đường cung (≤ 400 ms), các dụng cụ khác chuyển 'cat', lùi
//    ngang ra khỏi khung hình trong cùng nhịp rồi visible = false. Giảm chuyển động: đặt thẳng trạng thái cuối.
//  - nhãn chữ chỉ hiện ở 'dang-dung' (P3 bật trong datTrangThai; ở đây ép thêm một lần cho chắc).
// Chuyển động chạy trong capNhat của vòng vẽ, không cấp phát mỗi khung.
// Đèn nhấn (kế hoạch hiệu ứng 3D, 3.1): SpotLight hẹp không đổ bóng, luôn trong cảnh, rọi vùng dụng cụ đang dùng và
// viên đá; cường độ và vignette (0,25 → 0,4, hau-ky.ts) lên cùng nhịp dụng cụ vào giữa (≈ 400 ms), về khi cất.
// Giảm chuyển động: đặt thẳng giá trị cuối.
// v4 (3D-Đ10) bậc Thấp: đèn nhấn ẩn hẳn (three không đếm đèn ẩn: mỗi fragment bớt một đèn). Thay vào đó vật liệu của
// dụng cụ đang dùng (bản sao riêng của dụng cụ, chung.ts taoVatLieuRieng) tăng envMapIntensity theo cùng nhịp, cộng
// vignette như cũ. envMapIntensity là uniform: đổi dụng cụ ở Thấp không sinh chương trình mới.
// ?debug=tap-trung: khung đỏ quanh hình chiếu mẫu, khung vàng quanh mọi dụng cụ và nhãn còn hiện (dụng cụ đang dùng:
// khung lam, không tính), console.warn khi khung vàng cắt khung đỏ (chỉ kiểm khi mọi thứ đã đứng yên).
import * as THREE from 'three';
import type { Bac, DungCu3D, HopBao, MaDungCu, NguCanh, PhanCanh, TrangThaiDungCu } from '../hop-dong';
import { easeOutCubic } from '../nen/hoat-canh';
import { VIGNETTE } from '../nen/hau-ky';
import { CUNG_VAO, CUNG_VE, DEN_NHAN, HE_SO_NHAN, LUP_MO, MS_CHUYEN, MS_VAO, NHAC_RE, O_NGHI, TU_THE_DUNG, X_CAT, tuTheKinhChan } from './bo-cuc';
import type { MayQuay } from './may-quay';

type Muc = {
  dc: DungCu3D;
  tt: TrangThaiDungCu;
  nghi: TuTheSo; cat: TuTheSo; dung: TuTheSo | null;
  tu: TuTheSo; toi: TuTheSo;
  bd: number; ms: number; cung: number; chay: boolean; anKhiXong: boolean;
  nhac: number; nhacDich: number;
};

export type TapTrung = PhanCanh & {
  /** Gọi khi đổi dụng cụ đang dùng (null = toàn bàn). ms: thời lượng (450 lần đầu, 150 lần lặp, 0 = đặt ngay). */
  datDangDung(ma: MaDungCu | null, ms?: number): void;
  /** Hình chiếu của mẫu, nới 15% mỗi cạnh (px CSS trong khung sân khấu); cache theo phiên bản máy quay và mẫu. */
  hopBaoMau(): HopBao | null;
  /** Tính lại chỗ nghỉ theo hộp bao (sau khi dụng cụ dựng thêm phần, vd. dãy cốc). */
  boTriLai(ma: MaDungCu): void;
  /** Đặt ngay dụng cụ về tư thế đích (thả chất lỏng cần cốc đứng đúng chỗ). */
  xongNgay(ma: MaDungCu): void;
  /** ms còn lại tới khi dụng cụ ma tới chỗ. */
  conLai(ma: MaDungCu): number;
  /** Rê chuột trên dụng cụ ở toàn bàn: nhấc nhẹ (null = thả). */
  datRe(ma: MaDungCu | null): void;
  dangChuyen(): boolean;
  /** Gọi sau mỗi khung vẽ: cập nhật hình chiếu mẫu, vẽ khung kiểm khi ?debug=tap-trung. */
  sauVe(): void;
  /** Đăng ký nghe hình chiếu mẫu đổi (sau khi chuyển cảnh dừng). */
  khiDoiHop(cb: (h: HopBao | null) => void): () => void;
  /** Cảnh tối (đèn UV đang bật): đèn nhấn về 0. */
  datToi(toi: boolean): void;
  /** Đèn nhấn (để đo, hoặc để chế độ khác đọc). */
  denNhan: THREE.SpotLight;
  /**
   * Tư thế dùng tính theo mẫu (kính lưỡng sắc áp sát đá: bo-cuc.ts tuTheLuongSac), thay bảng TU_THE_DUNG. null = về
   * bảng. Đang dùng thì đặt ngay (gọi khi đổi mẫu, cùng lúc cảnh đặt lại).
   */
  datTuTheDung(ma: MaDungCu, p: TuTheSo | null): void;
  /**
   * Mở kính lúp có hoạt cảnh (bo-cuc.ts LUP_MO): kính bay từ chỗ nghỉ tới chắn đường máy quay tại phần LUP_MO.phanQuang
   * của quãng tuMay → toiMay, mặt kính quay về phía máy quay; ẩn khi máy quay đi qua (thời điểm tQua, performance.now).
   * Gọi ngay sau datDangDung('kinh-lup'). Trả false khi không bay (quãng quá ngắn, giảm chuyển động).
   */
  bayLup(tuMay: THREE.Vector3, toiMay: THREE.Vector3, tQua: number): boolean;
};

export type TuTheSo = { x: number; y: number; z: number; s: number; ry: number };

/** Phần hậu kỳ tap-trung cần (hau-ky.ts HauKy.datVignette). */
type CoVignette = { datVignette(doToi: number): void };

const NOI = 0.15;
/** Bậc Thấp: envMapIntensity của dụng cụ đang dùng nhân (1 + MT_NHAN × phần đèn nhấn đang bật × HE_SO_NHAN). */
export const MT_NHAN = 0.6;
const hopTam = new THREE.Box3();
const hopPhu = new THREE.Box3();
const vTam = new THREE.Vector3();
const goc8 = Array.from({ length: 8 }, () => new THREE.Vector3());
const mRy = new THREE.Matrix4();

const catNhau = (a: HopBao, b: HopBao) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const noiRong = (h: HopBao, k: number, ra: HopBao) => {
  ra.x = h.x - h.w * k; ra.y = h.y - h.h * k; ra.w = h.w * (1 + 2 * k); ra.h = h.h * (1 + 2 * k);
  return ra;
};

/**
 * mau(): các vật tạo nên hình bao của mẫu (viên đá và ổ nhẫn; không tính nhíp, đế). mq: máy quay để chiếu hình.
 */
export function taoTapTrung(
  nc: NguCanh, dungCu: DungCu3D[], o?: { mq: MayQuay; mau(): THREE.Object3D[]; hk?: CoVignette },
): TapTrung {
  const { giam } = nc;
  const debug = typeof location !== 'undefined' && new URLSearchParams(location.search).get('debug') === 'tap-trung';
  const so = (): TuTheSo => ({ x: 0, y: 0, z: 0, s: 1, ry: 0 });
  const ds: Muc[] = dungCu.map((dc) => ({
    dc, tt: 'nghi', nghi: so(), cat: so(), dung: null, tu: so(), toi: so(),
    bd: 0, ms: 0, cung: 0, chay: false, anKhiXong: false, nhac: 0, nhacDich: 0,
  }));
  let dangDung: MaDungCu | null = null;
  /** Tư thế dùng theo mẫu (datTuTheDung), thay bảng TU_THE_DUNG. */
  const dungRieng = new Map<MaDungCu, TuTheSo>();

  // ---- Kính lúp bay tới chắn đường máy quay (LUP_MO) ----
  const bay = {
    m: null as Muc | null, chay: false, bd: 0, tQua: 0,
    pTu: new THREE.Vector3(), pToi: new THREE.Vector3(),
    qTu: new THREE.Quaternion(), qToi: new THREE.Quaternion(), sTu: 1,
  };
  const eBay = new THREE.Euler();
  /** Phần mô hình kính lúp mà dung-cu/kinh-lup.ts ẩn khi 'dang-dung' (cha của vỏ): bay thì phải hiện. */
  const phanHien = (m: Muc) => m.dc.boPhan?.vo?.parent ?? null;
  /** Máy quay đã qua mặt kính (kính ở sau máy quay): ẩn cả mô hình, như khi dùng không hoạt cảnh. */
  function dungBay() {
    const m = bay.m;
    bay.chay = false;
    bay.m = null;
    if (!m) return;
    m.dc.nhom.visible = false;
    nc.yeuCauVe();
    nc.yeuCauBong();
  }

  // ---- Đèn nhấn ----
  const denNhan = new THREE.SpotLight(DEN_NHAN.mau, 0, DEN_NHAN.xa, DEN_NHAN.gocMax, DEN_NHAN.penumbra, DEN_NHAN.suyGiam);
  denNhan.name = 'denNhan';
  denNhan.castShadow = false;
  denNhan.position.set(...DEN_NHAN.viTri);
  denNhan.target.position.set(0, 0.5, 0);
  nc.canh.add(denNhan, denNhan.target);
  denNhan.updateMatrixWorld();
  denNhan.target.updateMatrixWorld();
  let toiCanh = false;

  // ---- Bậc Thấp: đèn nhấn thành envMapIntensity cục bộ ----
  let thap = nc.bac === 'thap';
  /** envMapIntensity gốc của vật liệu đang được tăng (để trả lại). */
  const mtGoc = new Map<THREE.Material & { envMapIntensity: number }, number>();
  /** Dụng cụ đang nhận phần tăng, và hệ số đã áp (để không ghi lại khi không đổi). */
  let mtMuc: Muc | null = null;
  let mtDaAp = -1;
  function traMt() {
    for (const [v, g] of mtGoc) v.envMapIntensity = g;
    mtGoc.clear();
    mtMuc = null;
    mtDaAp = -1;
  }
  /** Áp hệ số cho vật liệu của dụng cụ đang dùng (gọi khi phần đèn nhấn đổi; rẻ khi không đổi). */
  function apMt() {
    if (!thap) { if (mtGoc.size) traMt(); return; }
    const m = dangDung ? ds.find((x) => x.dc.ma === dangDung) ?? null : null;
    if (m !== mtMuc) {
      traMt();
      mtMuc = m;
      m?.dc.nhom.traverse((x) => {
        const me = x as THREE.Mesh;
        if (!me.isMesh || me.userData.hitbox || me.userData.boQuaSang) return;
        for (const v of Array.isArray(me.material) ? me.material : [me.material]) {
          const s = v as THREE.Material & { envMapIntensity?: number };
          if (typeof s.envMapIntensity === 'number' && !mtGoc.has(s as THREE.Material & { envMapIntensity: number })) {
            mtGoc.set(s as THREE.Material & { envMapIntensity: number }, s.envMapIntensity);
          }
        }
      });
    }
    const k = 1 + MT_NHAN * nhanHien;
    if (k === mtDaAp) return;
    mtDaAp = k;
    for (const [v, g] of mtGoc) v.envMapIntensity = g * k;
  }
  /** Ẩn đèn nhấn ở Thấp (đổi số đèn: chỉ khi đổi bậc, renderer biên dịch lại một lần). */
  function apBacNhan(b: Bac) {
    thap = b === 'thap';
    denNhan.visible = !thap;
    denNhan.userData.anTheoBac = thap; // hieu-nang.ts không thử bật khi biên dịch sẵn
    apMt();
    nc.yeuCauVe();
  }
  /** 0–1: phần đèn nhấn đang bật (nhân với DEN_NHAN.cuong) và phần vignette (0 = thường, 1 = đang dùng dụng cụ). */
  let nhanHien = 0, nhanDich = 0, vigHien = 0, vigDich = 0;
  apBacNhan(nc.bac);
  (nc as NguCanh & { khiDoiBac?(cb: (b: Bac) => void): void }).khiDoiBac?.(apBacNhan);
  const datVig = (v: number) => o?.hk?.datVignette(VIGNETTE.thuong + (VIGNETTE.dungCu - VIGNETTE.thuong) * v);
  datVig(0);

  /**
   * Đặt đích của đèn nhấn theo tư thế dùng của dụng cụ: rọi khoảng giữa dụng cụ và viên đá (đá ở gần gốc), nón vừa
   * ôm cả hai. Kính lúp không có tư thế dùng: rọi viên đá. Gọi khi đổi dụng cụ hoặc bố trí lại (dãy cốc), không mỗi khung.
   */
  function nhamDenNhan(m: Muc | undefined) {
    let cx = 0, cy = 0.6, cz = 0, r = 0.7;
    if (m && m.dung) {
      const d = m.dung;
      const hop = m.dc.hop;
      let hx = 0.5, hz = 0.5, tamY = 0.3;
      if (hop && !hop.isEmpty()) {
        hx = (hop.max.x - hop.min.x) / 2;
        hz = (hop.max.z - hop.min.z) / 2;
        tamY = (hop.max.y + hop.min.y) / 2;
      }
      const tx = d.x, tz = d.z; // tâm dụng cụ trên bàn (hộp bao gần như cân quanh gốc nhóm)
      cx = tx * 0.5;
      cz = tz * 0.5;
      cy = Math.min(0.7, Math.max(0.2, (d.y + tamY * d.s) * 0.5));
      // Bán kính: nửa bề rộng dụng cụ (dài nhất trên mặt bàn) cộng nửa khoảng cách tới đá, cộng lề.
      r = Math.max(Math.max(hx, hz) * d.s, 0.7) + Math.hypot(tx, tz) * 0.5 + 0.15;
    }
    denNhan.target.position.set(cx, cy, cz);
    denNhan.target.updateMatrixWorld();
    const kc = denNhan.position.distanceTo(denNhan.target.position);
    denNhan.angle = Math.min(DEN_NHAN.gocMax, Math.max(DEN_NHAN.gocMin, Math.atan(r / Math.max(0.1, kc))));
  }
  function datDichNhan() {
    nhanDich = dangDung && !toiCanh ? HE_SO_NHAN[dangDung] : 0;
    vigDich = dangDung ? 1 : 0;
    if (giam.matches) {
      nhanHien = nhanDich;
      vigHien = vigDich;
      denNhan.intensity = DEN_NHAN.cuong * nhanHien;
      datVig(vigHien);
    }
    apMt();
    nc.yeuCauVe();
  }

  /** Bề ngang [min, max] theo x của hộp bao cục bộ sau khi quay ry và co s (8 góc, không cấp phát). */
  const xMinMax = (dc: DungCu3D, s: number, ry: number): [number, number] => {
    let hop = dc.hop;
    if (!hop || hop.isEmpty()) {
      // Hộp chưa có: tính từ hình (nhóm có thể đang ở chỗ khác: nhân ngược ma trận thế giới).
      hopTam.makeEmpty();
      dc.nhom.updateWorldMatrix(true, true);
      const nguoc = mRy.copy(dc.nhom.matrixWorld).invert();
      dc.nhom.traverse((x) => {
        const m = x as THREE.Mesh;
        if (!m.isMesh || x.userData.boQuaHop || x.userData.hitbox) return;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        hopTam.union(hopPhu.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld).applyMatrix4(nguoc));
      });
      hop = hopTam;
    }
    if (hop.isEmpty()) return [-0.3, 0.3];
    const { min, max } = hop;
    const c = Math.cos(ry), sn = Math.sin(ry);
    let a = Infinity, b = -Infinity;
    for (let i = 0; i < 8; i++) {
      const x = i & 1 ? max.x : min.x, z = i & 2 ? max.z : min.z;
      const xr = (x * c + z * sn) * s; // quay quanh trục y
      if (xr < a) a = xr;
      if (xr > b) b = xr;
    }
    return [a, b];
  };

  function boTri(m: Muc) {
    const on = O_NGHI[m.dc.ma];
    const [a, b] = xMinMax(m.dc, on.s, on.ry);
    const x = on.ben < 0 ? -on.mep - b : on.mep - a;
    Object.assign(m.nghi, { x, y: on.y, z: on.z, s: on.s, ry: on.ry });
    Object.assign(m.cat, { x: on.ben * X_CAT + (x - on.ben * on.mep), y: on.y, z: on.z, s: on.s, ry: on.ry });
    const rieng = dungRieng.get(m.dc.ma);
    const d = TU_THE_DUNG[m.dc.ma];
    m.dung = rieng ? { ...rieng } : d ? { x: d.v.x, y: d.v.y, z: d.v.z, s: d.s, ry: d.ry } : null;
  }

  const dat = (m: Muc, p: TuTheSo) => {
    const n = m.dc.nhom;
    n.position.set(p.x, p.y + m.nhac, p.z);
    n.scale.setScalar(p.s);
    n.rotation.set(0, p.ry, 0); // xoá góc nghiêng của lần bay kính lúp (nếu có)
  };

  const dichCua = (m: Muc): TuTheSo => (m.tt === 'dang-dung' ? m.dung ?? m.nghi : m.tt === 'cat' ? m.cat : m.nghi);

  for (const m of ds) {
    boTri(m);
    dat(m, m.nghi);
    try { m.dc.datTrangThai('nghi'); } catch { /* dụng cụ lỗi không làm hỏng bàn */ }
  }

  function apNhan(m: Muc) {
    for (const x of m.dc.nhan) x.visible = m.tt === 'dang-dung';
  }

  function batDau(m: Muc, ms: number, cung: number, anKhiXong: boolean) {
    const n = m.dc.nhom;
    const toi = dichCua(m);
    m.anKhiXong = anKhiXong;
    if (giam.matches || ms <= 0 || !n.visible) {
      // Đang ẩn (đã cất) thì bắt đầu từ chỗ cất; giảm chuyển động thì đặt thẳng.
      if (!n.visible && !giam.matches && ms > 0 && !anKhiXong) {
        dat(m, m.cat);
        n.visible = true;
      } else {
        m.chay = false;
        Object.assign(m.toi, toi);
        dat(m, toi);
        n.visible = !anKhiXong;
        return;
      }
    }
    m.tu.x = n.position.x; m.tu.y = n.position.y - m.nhac; m.tu.z = n.position.z;
    m.tu.s = n.scale.x; m.tu.ry = n.rotation.y;
    Object.assign(m.toi, toi);
    m.bd = performance.now();
    m.ms = ms;
    m.cung = cung;
    m.chay = true;
  }

  let pbMau = -1;
  let coHop = false;
  const hbm: HopBao = { x: 0, y: 0, w: 0, h: 0 };
  const hbmNoi: HopBao = { x: 0, y: 0, w: 0, h: 0 };
  const hTam: HopBao = { x: 0, y: 0, w: 0, h: 0 };
  const nghe = new Set<(h: HopBao | null) => void>();
  let canBao = false;
  // Vị trí mẫu lần tính trước: đổi thì tính lại dù máy quay đứng yên.
  const viTriMau = new THREE.Vector3(Infinity, 0, 0);
  let tiLeMau = -1;

  function tinhHopMau(): boolean {
    if (!o) return false;
    hopTam.makeEmpty();
    for (const x of o.mau()) hopTam.union(o.mq.hopTheGioi(x, goc8BoxTam));
    if (!o.mq.chieuHop(hopTam, hbm)) return false;
    noiRong(hbm, NOI, hbmNoi);
    return true;
  }
  const goc8BoxTam = new THREE.Box3();

  // ---- Khung kiểm (?debug=tap-trung) ----
  let lop: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  const daBao = new Set<string>();
  if (debug) {
    lop = document.createElement('canvas');
    lop.setAttribute('aria-hidden', 'true');
    lop.dataset.kiemTapTrung = '';
    Object.assign(lop.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '50' });
    const cha = nc.canvas.parentElement;
    if (cha) {
      if (getComputedStyle(cha).position === 'static') cha.style.position = 'relative';
      cha.append(lop);
    }
    ctx = lop.getContext('2d');
  }
  function veKiem() {
    if (!lop || !ctx || !o) return;
    const w = nc.canvas.clientWidth, h = nc.canvas.clientHeight, dpr = devicePixelRatio || 1;
    if (lop.width !== Math.round(w * dpr) || lop.height !== Math.round(h * dpr)) {
      lop.width = Math.round(w * dpr);
      lop.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 2;
    const khung = (b: HopBao, mau: string, chu: string) => {
      ctx!.strokeStyle = mau;
      ctx!.strokeRect(b.x, b.y, b.w, b.h);
      ctx!.fillStyle = mau;
      ctx!.font = '12px system-ui';
      ctx!.fillText(chu, b.x + 3, b.y + 13);
    };
    if (coHop) khung(hbmNoi, '#ff3b30', 'mẫu');
    const yen = !dangChuyenNoiBo() && !o.mq.dangChuyen();
    for (const m of ds) {
      if (!m.dc.nhom.visible) continue;
      const laDung = m.dc.ma === dangDung;
      if (o.mq.chieuHop(o.mq.hopTheGioi(m.dc.nhom, hopTam), hTam)) {
        khung(hTam, laDung ? '#3a8dff' : '#ffd60a', m.dc.ma);
        if (!laDung && yen && coHop && catNhau(hTam, hbmNoi)) canhBao(`${dangDung ?? 'toan-ban'}:${m.dc.ma}`, `dụng cụ ${m.dc.ma}`);
      }
      for (const x of m.dc.nhan) {
        if (!x.visible) continue;
        if (o.mq.chieuHop(o.mq.hopTheGioi(x, hopTam), hTam)) {
          khung(hTam, '#ffd60a', 'nhãn');
          if (yen && coHop && catNhau(hTam, hbmNoi)) canhBao(`${dangDung ?? 'toan-ban'}:nhan-${m.dc.ma}`, `nhãn của ${m.dc.ma}`);
        }
      }
    }
  }
  function canhBao(khoa: string, ten: string) {
    if (daBao.has(khoa)) return;
    daBao.add(khoa);
    console.warn(`[tap-trung] ${ten} cắt hình bao của mẫu (chế độ: ${dangDung ?? 'toàn bàn'})`);
  }

  const dangChuyenNoiBo = () => ds.some((m) => m.chay || m.nhac !== m.nhacDich);

  const tt: TapTrung = {
    datDangDung(ma, ms = MS_CHUYEN) {
      const cu = dangDung;
      dangDung = ma;
      // Đổi dụng cụ giữa lúc kính lúp đang bay: dừng bay, các nhánh dưới đặt kính về đúng chỗ.
      bay.chay = false;
      bay.m = null;
      daBao.clear();
      for (const m of ds) {
        const truoc = m.tt;
        const moi: TrangThaiDungCu = ma === null ? 'nghi' : m.dc.ma === ma ? 'dang-dung' : 'cat';
        m.tt = moi;
        m.nhacDich = 0;
        m.nhac = moi === 'nghi' ? m.nhac : 0;
        try { m.dc.datTrangThai(moi); } catch { /* dụng cụ lỗi không làm hỏng bàn */ }
        apNhan(m);
        if (moi === truoc && !(moi === 'dang-dung' && cu !== ma)) continue;
        if (moi === 'dang-dung') {
          if (!m.dung) {
            // Kính lúp: máy quay nhìn qua kính, ẩn mô hình ngay.
            m.chay = false;
            m.dc.nhom.visible = false;
            continue;
          }
          batDau(m, Math.min(ms, MS_VAO), truoc === 'nghi' ? CUNG_VAO : 0, false);
        } else if (moi === 'cat') {
          batDau(m, ms, 0, true);
        } else if (!m.dung && truoc === 'dang-dung') {
          // Kính lúp rời mắt: mô hình hiện lại ngay ở chỗ nghỉ (nó chưa từng rời chỗ).
          m.chay = false;
          Object.assign(m.toi, m.nghi);
          dat(m, m.nghi);
          m.dc.nhom.visible = true;
        } else {
          batDau(m, ms, truoc === 'dang-dung' ? CUNG_VE : 0, false);
        }
      }
      if (ma) nhamDenNhan(ds.find((x) => x.dc.ma === ma));
      datDichNhan();
      nc.yeuCauVe();
      nc.yeuCauBong();
    },
    datTuTheDung(ma, p) {
      if (p) dungRieng.set(ma, { ...p });
      else dungRieng.delete(ma);
      const m = ds.find((x) => x.dc.ma === ma);
      if (!m) return;
      const d = TU_THE_DUNG[ma];
      m.dung = p ? { ...p } : d ? { x: d.v.x, y: d.v.y, z: d.v.z, s: d.s, ry: d.ry } : null;
      if (m.tt === 'dang-dung' && m.dung) {
        Object.assign(m.toi, m.dung);
        if (!m.chay && m.dc.nhom.visible) dat(m, m.toi);
        if (dangDung === ma) nhamDenNhan(m);
        nc.yeuCauVe();
        nc.yeuCauBong();
      }
    },
    bayLup(tuMay, toiMay, tQua) {
      const m = ds.find((x) => x.dc.ma === 'kinh-lup');
      if (!m || giam.matches || m.tt !== 'dang-dung') return false;
      if (tuMay.distanceTo(toiMay) < LUP_MO.quangMin || !(tQua > performance.now())) return false;
      const n = m.dc.nhom;
      // Đích: tâm thấu kính tại phần phanQuang của quãng máy quay; pháp tuyến kính quay về phía máy quay đến.
      bay.sTu = m.nghi.s;
      tuTheKinhChan(tuMay, toiMay, bay.sTu, bay.pToi, bay.qToi);
      // Xuất phát: chỗ đang đứng (chỗ nghỉ).
      dat(m, m.nghi);
      bay.pTu.copy(n.position);
      bay.qTu.setFromEuler(eBay.set(0, m.nghi.ry, 0));
      bay.m = m;
      bay.bd = performance.now();
      bay.tQua = tQua;
      bay.chay = true;
      m.chay = false;
      n.visible = true;
      const hien = phanHien(m);
      if (hien) hien.visible = true; // kinh-lup.ts ẩn phần này khi 'dang-dung'; hết bay thì cả nhóm ẩn
      nc.yeuCauVe();
      return true;
    },
    datToi(toi) {
      if (toi === toiCanh) return;
      toiCanh = toi;
      datDichNhan();
    },
    denNhan,
    hopBaoMau() {
      if (!coHop) return null;
      return { x: hbmNoi.x, y: hbmNoi.y, w: hbmNoi.w, h: hbmNoi.h };
    },
    boTriLai(ma) {
      const m = ds.find((x) => x.dc.ma === ma);
      if (!m) return;
      boTri(m);
      if (!m.chay) {
        Object.assign(m.toi, dichCua(m));
        if (m.dc.nhom.visible) dat(m, m.toi);
      }
      if (dangDung === ma) nhamDenNhan(m);
      nc.yeuCauVe();
    },
    xongNgay(ma) {
      const m = ds.find((x) => x.dc.ma === ma);
      if (!m) return;
      m.chay = false;
      const toi = dichCua(m);
      Object.assign(m.toi, toi);
      dat(m, toi);
      if (m.anKhiXong) m.dc.nhom.visible = false;
      m.dc.nhom.updateMatrixWorld(true);
    },
    conLai(ma) {
      const m = ds.find((x) => x.dc.ma === ma);
      return m && m.chay ? Math.max(0, m.bd + m.ms - performance.now()) : 0;
    },
    datRe(ma) {
      for (const m of ds) m.nhacDich = m.tt === 'nghi' && m.dc.ma === ma ? NHAC_RE : 0;
      nc.yeuCauVe();
    },
    dangChuyen: () => dangChuyenNoiBo(),
    capNhat(dt, t) {
      let dong = false;
      // Đèn nhấn và vignette: lerp mũ cùng nhịp dụng cụ vào giữa (giảm chuyển động: datDichNhan đã đặt thẳng).
      if (nhanHien !== nhanDich || vigHien !== vigDich) {
        const k = giam.matches ? 1 : 1 - Math.exp(-dt * DEN_NHAN.toc);
        nhanHien += (nhanDich - nhanHien) * k;
        vigHien += (vigDich - vigHien) * k;
        if (Math.abs(nhanDich - nhanHien) < 2e-3) nhanHien = nhanDich;
        if (Math.abs(vigDich - vigHien) < 2e-3) vigHien = vigDich;
        denNhan.intensity = DEN_NHAN.cuong * nhanHien;
        datVig(vigHien);
        apMt();
        if (nhanHien !== nhanDich || vigHien !== vigDich) dong = true;
      }
      if (bay.chay && bay.m) {
        // Kính lúp bay lên chắn đường máy quay: ease-out theo đường cung, quay dần cho mặt kính hướng về máy quay.
        const n = bay.m.dc.nhom;
        const p = Math.min(1, Math.max(0, (t - bay.bd) / LUP_MO.msBay));
        const e = easeOutCubic(p);
        n.position.lerpVectors(bay.pTu, bay.pToi, e);
        n.position.y += Math.sin(p * Math.PI) * CUNG_VAO;
        n.quaternion.slerpQuaternions(bay.qTu, bay.qToi, e);
        n.scale.setScalar(bay.sTu);
        nc.yeuCauBong();
        if (t >= bay.tQua) dungBay(); // máy quay đã qua mặt kính: kính ở sau máy quay, ẩn
        else dong = true;
      }
      for (const m of ds) {
        // Nhấc khi rê chuột: 150 ms tuyến tính (giảm chuyển động: đặt thẳng).
        if (m.nhac !== m.nhacDich) {
          const buoc = giam.matches ? 1 : (dt / 0.15) * NHAC_RE;
          m.nhac = m.nhac < m.nhacDich ? Math.min(m.nhacDich, m.nhac + buoc) : Math.max(m.nhacDich, m.nhac - buoc);
          if (!m.chay) dat(m, m.toi);
          dong = true;
          nc.yeuCauBong();
        }
        if (!m.chay) continue;
        const p = Math.min(1, Math.max(0, (t - m.bd) / m.ms));
        const e = easeOutCubic(p);
        const n = m.dc.nhom;
        const { tu, toi } = m;
        n.position.set(
          tu.x + (toi.x - tu.x) * e,
          tu.y + (toi.y - tu.y) * e + Math.sin(p * Math.PI) * m.cung + m.nhac,
          tu.z + (toi.z - tu.z) * e,
        );
        n.scale.setScalar(tu.s + (toi.s - tu.s) * e);
        n.rotation.set(0, tu.ry + (toi.ry - tu.ry) * e, 0);
        nc.yeuCauBong();
        if (p >= 1) {
          m.chay = false;
          if (m.anKhiXong) n.visible = false;
        } else dong = true;
      }
      return dong;
    },
    sauVe() {
      if (!o) return;
      // Tính lại hình chiếu khi máy quay hay mẫu đổi (rẻ: vài hộp bao, 8 góc).
      const ds0 = o.mau();
      const goc = ds0[0];
      const pb = o.mq.phienBan();
      const doiMau = goc ? goc.getWorldPosition(vTam).distanceToSquared(viTriMau) > 1e-8 || Math.abs(goc.getWorldScale(goc8[0]).x - tiLeMau) > 1e-5 : false;
      if (pb !== pbMau || doiMau) {
        pbMau = pb;
        if (goc) {
          goc.getWorldPosition(viTriMau);
          tiLeMau = goc.getWorldScale(goc8[0]).x;
        }
        coHop = tinhHopMau();
        canBao = true;
      }
      // Báo người nghe khi đã đứng yên (không báo mỗi khung lúc chuyển cảnh).
      if (canBao && !o.mq.dangChuyen() && !dangChuyenNoiBo()) {
        canBao = false;
        const h = tt.hopBaoMau();
        for (const cb of nghe) cb(h);
      }
      if (debug) veKiem();
    },
    khiDoiHop(cb) {
      nghe.add(cb);
      return () => nghe.delete(cb);
    },
    huy() {
      traMt();
      nghe.clear();
      lop?.remove();
      nc.canh.remove(denNhan, denNhan.target);
      denNhan.dispose();
    },
  };
  return tt;
}

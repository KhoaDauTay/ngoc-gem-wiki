// Lớp 3D của kính lúp 10× trong Xưởng (src/xuong/dung-cu/kinh-lup.ts nạp lười). Một sân khấu Xưởng (san-khau.ts)
// cho một viên đá, nhìn gần từ trên như qua thị kính; lớp bao thể theo độ sâu của bàn (da/bao-the.ts, chỉ import):
// ba lớp, lớp lệch tiêu cự thì nhoè, đèn bút trường tối / trường sáng (HUONG_DEN_BUT). Kiểu bao thể do trang suy
// từ chữ bài (kieuBaoThe); hình chỉ minh hoạ, chữ bài là dữ kiện. Kéo ngang = xoay đá.
// v8 3D-6: hiện tượng của đá (ô loé opal, dải mắt mèo) theo hướng đèn bút của trường đang chọn (san.datNguonDen).
//
// Đợt "kính lúp thật hơn" (chủ dự án: "animation hơi giả, khó nhận biết hiệu ứng"), làm như bàn thẩm định đã có:
//   - Nền sau đá theo trường (vatLieu.datTruongLup): trường tối thì ánh sáng xuyên đá gần đen, bao thể sáng nổi lên;
//     trường sáng thì đĩa đèn sau đá, bao thể thành bóng. Trước đây Xưởng không gọi nên đá vẫn sáng như xem thường.
//   - Độ sâu trường ảnh nông: bao thể nhoè theo lớp mạnh hơn (datHeSoNhoe), mặt giác của đá nhoè theo độ sâu (CoC của
//     hậu kỳ ở bậc Cao, datMoDa ở Vừa/Thấp); khung thị kính (méo thùng, quang sai màu, mép tối) ở bậc Cao do shader.
//   - Tween ~220 ms (tienToi k = 14, mỗi khung trong vòng vẽ) cho lấy nét và đổi trường (nền sáng dần lên / tắt dần,
//     bao thể chuyển sáng ↔ bóng liên tục). Giảm chuyển động: tới đích ngay.
//   - Đèn bút theo con trỏ: rê chuột quanh khung là dời đèn bút quanh gờ đá (trường tối) hay nghiêng đèn sau đá (trường
//     sáng); vệt loé trên tơ, vết lành, cát khai chạy theo; một đốm sáng ở gờ đá chỉ chỗ đèn chiếu vào.
//   - Thị sai: rê chuột và lúc xoay đá, lớp nông và lớp sâu dời ngược chiều nhau (bt.datThiSai, lop-bao-the.ts THI_SAI).
import * as THREE from 'three';
import { taoSanKhau, type DaSanKhau, type DaTrenSan } from './san-khau';
import { taoBaoThe, type BaoTheV14, type TruongSang } from '../da/bao-the';
import { HUONG_DEN_BUT, LECH_LOP, dichBieuKien, tamBeMat } from '../da/lop-bao-the';
import { hatGiong, type KieuBaoThe } from '../hop-dong';
import { VIGNETTE, type TieuDiem } from '../nen/hau-ky';
import { tienToi } from './thuan';

export type DaLup = DaSanKhau & { baoThe: KieuBaoThe[]; catKhaiRo: boolean; kim3Huong?: boolean };

export type Lup3D = {
  khung: HTMLElement;
  datDa(d: DaLup): Promise<void>;
  /** Núm lấy nét 0–100 (50 = lớp giữa rõ). */
  datTieuCu(z: number): void;
  datTruong(t: TruongSang): void;
  datGoc(gocDo: number, tucThi?: boolean): void;
  huy(): void;
};

const NEN_SANG = new THREE.Color('#d9dcd6');
const hatSlug = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Bao thể lệch nét nhoè mạnh hơn bàn (quy ước trình bày): kính lúp 10× có độ sâu trường ảnh rất nông. */
const HE_SO_NHOE_LUP = 1.8;
/** Khoảng cách y (đơn vị khối) giữa hai lớp kề nhau, như bàn (ban/index.ts capNhatTieuDiem). */
const KHOANG_LOP_Y = 0.18;
/** Thị sai theo tốc độ xoay: rad/s → độ dời (−1…1) của thiSaiLop. */
const THI_SAI_XOAY = 0.22;
/** Con trỏ gần tâm hơn chừng này (bán kính khung) thì đèn bút về chỗ mặc định. */
const TAM_CHET = 0.12;
const kep = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const chuanGoc = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Đốm sáng tròn mềm (gradient) cho chỗ đèn bút chạm gờ đá; null khi không có canvas. */
function taoDom(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  if (!g) return null;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,250,236,1)');
  gr.addColorStop(0.18, 'rgba(255,244,220,0.75)');
  gr.addColorStop(0.5, 'rgba(255,236,200,0.18)');
  gr.addColorStop(1, 'rgba(255,236,200,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function dungLup3D(cha: HTMLElement, o: { khiXoay(gocDo: number): void; nhan?: string }): Lup3D {
  const san = taoSanKhau(cha, {
    keo: 'da',
    san: false,
    quyDao: { nhin: [0, 0.6, 0], ngang: 0, cao: 0.95, cach: 3.6 },
    // cachMin 1,8: phóng gần nhất vẫn ở ngoài khối đá (bán kính ~1), không cắt vào đá (kế hoạch #16).
    gioiHan: { caoMin: 0.2, caoMax: 1.45, cachMin: 1.8, cachMax: 6 },
    nhan: o.nhan ?? 'Đá nhìn qua kính lúp. Kéo ngang hoặc dùng phím mũi tên để xoay đá, phím cộng trừ để phóng.',
  });
  const nc = san.nguCanh;
  const giam = () => nc.giam.matches;
  let da: DaTrenSan | null = null;
  let bt: BaoTheV14 | null = null;
  let truong: TruongSang = 'toi';
  let yawBao = Number.NaN;

  // ---- Trạng thái tween: đích (núm) và hiện (đang vẽ) ----
  let tieuCuDich = 50, tieuCuHien = 50;
  let kSangDich = 0, kSangHien = 0;
  /** Con trỏ trong khung (−1…1, y lên); null = ngoài khung. */
  let troX = 0, troY = 0, coTro = false;
  let thiSaiX = 0, thiSaiY = 0;
  const gocDenMacDinh = Math.atan2(HUONG_DEN_BUT.toi[1], HUONG_DEN_BUT.toi[0]);
  const ngangDen = Math.hypot(HUONG_DEN_BUT.toi[0], HUONG_DEN_BUT.toi[1]);
  let gocDen = gocDenMacDinh;
  let nghiengX = 0, nghiengY = 0; // trường sáng: đèn sau đá nghiêng theo con trỏ
  let yawTruoc = Number.NaN, vanToc = 0;
  /** Hướng tới đèn bút trong hệ máy quay (đã chuẩn hoá), cập nhật mỗi khung. */
  const denMay: [number, number, number] = [HUONG_DEN_BUT.toi[0], HUONG_DEN_BUT.toi[1], HUONG_DEN_BUT.toi[2]];
  let denMoi = true; // bao thể mới cần nhận hướng đèn dù hướng không đổi
  let tsDaGui = [Number.NaN, Number.NaN];

  const qMay = new THREE.Quaternion();
  san.datNguonDen((out) => {
    san.may.getWorldQuaternion(qMay);
    out.set(denMay[0], denMay[1], denMay[2]).applyQuaternion(qMay);
    if (!Number.isFinite(out.x + out.y + out.z) || out.lengthSq() < 1e-8) out.set(0, 0, 1).applyQuaternion(qMay);
    return out.normalize();
  });

  // ---- Nền trường sáng: tấm trước nền, mờ dần theo kSang (vẽ trong danh sách đục, trước đá, nên đá và lượt
  // transmission vẫn thấy). CustomBlending giữ alpha mà vật vẫn nằm trong danh sách đục. ----
  const vlNen = new THREE.MeshBasicMaterial({
    color: NEN_SANG, transparent: false, blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    opacity: 0, depthWrite: false, depthTest: false, toneMapped: false, fog: false,
  });
  const tamNen = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), vlNen);
  tamNen.frustumCulled = false;
  tamNen.renderOrder = -1000;
  tamNen.visible = false;
  san.canh.add(tamNen);

  // ---- Đốm đèn bút ở gờ đá (trường tối) ----
  const texDom = taoDom();
  const vlDom = new THREE.SpriteMaterial({
    map: texDom, color: '#fff4dc', transparent: true, opacity: 0, depthTest: false, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const dom = new THREE.Sprite(vlDom);
  dom.renderOrder = 1000;
  dom.visible = false;
  san.canh.add(dom);

  // ---- Độ sâu trường ảnh của đá (hậu kỳ, bậc Cao) và khung thị kính ----
  const td: TieuDiem = { net: new THREE.Vector3(), tamDa: new THREE.Vector3(), banKinhDa: 1 };
  let banKinhKhoi = 1;
  const kt = new THREE.Vector2();
  let khungW = 0, khungH = 0;
  san.hauKy.datVignette(VIGNETTE.dungCu);

  const vTam = new THREE.Vector3();
  const vPhai = new THREE.Vector3();
  const vLen = new THREE.Vector3();
  const vToi = new THREE.Vector3();

  function apKhung() {
    san.renderer.getDrawingBufferSize(kt);
    if (kt.x === khungW && kt.y === khungH) return;
    khungW = kt.x; khungH = kt.y;
    const r = Math.min(kt.x, kt.y) / 2;
    san.hauKy.datKhungKinh(r > 0 ? { x: kt.x / 2, y: kt.y / 2, r } : null);
    if (san.hauKy.veKhungKinh()) cha.dataset.khungKinh = ''; else delete cha.dataset.khungKinh;
  }

  function apTieuDiem() {
    if (!da) return;
    const k = da.khoi;
    const y0 = kep(((50 - tieuCuHien) / LECH_LOP[2]) * KHOANG_LOP_Y, -k.day, k.dinh);
    td.net.set(0, y0 + dichBieuKien(y0, k.dinh, da.ts.ior), 0).add(da.mesh.position);
    da.xoay.updateWorldMatrix(true, false);
    da.xoay.localToWorld(td.net);
    da.mesh.getWorldPosition(td.tamDa);
    td.banKinhDa = banKinhKhoi * da.nhom.scale.x;
    // Vừa/Thấp: mặt giác mềm dần khi nét đi sâu khỏi mặt bàn (Cao đã có CoC theo độ sâu).
    da.vatLieu.datMoDa(giam() ? 0 : kep((Math.abs(tieuCuHien - tamBeMat(50)) - 12) / 70, 0, 0.35));
  }

  /** Hướng đèn bút (hệ máy quay) theo trường đang trộn và vị trí con trỏ. */
  function apDen() {
    const toiX = Math.cos(gocDen) * ngangDen, toiY = Math.sin(gocDen) * ngangDen, toiZ = HUONG_DEN_BUT.toi[2];
    const sX = nghiengX * 0.35, sY = nghiengY * 0.35, sZ = -1;
    const lS = Math.hypot(sX, sY, sZ);
    const k = kSangHien;
    let x = toiX + (sX / lS - toiX) * k, y = toiY + (sY / lS - toiY) * k, z = toiZ + (sZ / lS - toiZ) * k;
    const l = Math.hypot(x, y, z);
    if (!Number.isFinite(l) || l < 1e-4) { x = HUONG_DEN_BUT.toi[0]; y = HUONG_DEN_BUT.toi[1]; z = HUONG_DEN_BUT.toi[2]; }
    else { x /= l; y /= l; z /= l; }
    // Chỉ báo khi đổi: datHuongDen yêu cầu vẽ thêm khung (gọi mỗi khung thì vòng vẽ không bao giờ nghỉ).
    if (x === denMay[0] && y === denMay[1] && z === denMay[2] && !denMoi) return;
    denMoi = false;
    denMay[0] = x; denMay[1] = y; denMay[2] = z;
    bt?.datHuongDen?.(denMay);
  }

  /** Tấm nền trường sáng phủ kín khung nhìn, đốm đèn ở gờ đá phía đèn bút. */
  function apNenVaDom() {
    const may = san.may;
    may.updateMatrixWorld();
    const e = may.matrixWorld.elements;
    vPhai.set(e[0], e[1], e[2]).normalize();
    vLen.set(e[4], e[5], e[6]).normalize();
    vToi.set(-e[8], -e[9], -e[10]).normalize();
    // Nền
    tamNen.visible = kSangHien > 0.002;
    vlNen.opacity = kSangHien;
    if (tamNen.visible) {
      const d = may.far * 0.8;
      const cao = 2 * d * Math.tan((may.fov * Math.PI) / 360) * 1.1;
      tamNen.position.set(e[12], e[13], e[14]).addScaledVector(vToi, d);
      may.getWorldQuaternion(tamNen.quaternion);
      tamNen.scale.set(cao * Math.max(1, may.aspect || 1), cao, 1);
    }
    // Đốm đèn
    const hienDom = (1 - kSangHien) * 0.75;
    dom.visible = !!da && hienDom > 0.01;
    vlDom.opacity = hienDom;
    if (da && dom.visible) {
      da.mesh.getWorldPosition(vTam);
      const r = banKinhKhoi * da.nhom.scale.x;
      const c = Math.cos(gocDen), s = Math.sin(gocDen);
      dom.position.copy(vTam).addScaledVector(vPhai, c * r * 0.92).addScaledVector(vLen, s * r * 0.62);
      dom.scale.setScalar(r * 0.75);
    }
  }

  const theo = san.them({
    capNhat(dt, t) {
      let dong = false;
      const ngay = giam();
      const y = san.yawDa();
      if (y !== yawBao) {
        yawBao = y;
        o.khiXoay(((((y * 180) / Math.PI) % 360) + 360) % 360);
      }
      const buoc = (a: number, b: number) => (ngay ? b : tienToi(a, b, dt));
      // Lấy nét
      if (tieuCuHien !== tieuCuDich) {
        tieuCuHien = Math.abs(tieuCuDich - tieuCuHien) < 0.05 ? tieuCuDich : buoc(tieuCuHien, tieuCuDich);
        bt?.datTieuCu(tieuCuHien);
        dong = tieuCuHien !== tieuCuDich || dong;
      }
      // Trường tối ↔ sáng
      if (kSangHien !== kSangDich) {
        kSangHien = Math.abs(kSangDich - kSangHien) < 0.004 ? kSangDich : buoc(kSangHien, kSangDich);
        bt?.datTronTruong?.(kSangHien);
        // Nền sau đá đổi rời rạc ở nửa đường (lúc tấm nền đã nửa sáng).
        da?.vatLieu.datTruongLup(kSangHien >= 0.5 ? 'sang' : 'toi');
        dong = kSangHien !== kSangDich || dong;
      }
      // Đèn bút theo con trỏ
      const gocDich = coTro && Math.hypot(troX, troY) > TAM_CHET ? Math.atan2(troY, troX) : gocDenMacDinh;
      const lech = chuanGoc(gocDich - gocDen);
      gocDen = Math.abs(lech) < 1e-3 ? gocDich : (ngay ? gocDich : gocDen + lech * (1 - Math.exp(-10 * dt)));
      const nXd = coTro ? troX : 0, nYd = coTro ? troY : 0;
      nghiengX = Math.abs(nXd - nghiengX) < 1e-3 ? nXd : buoc(nghiengX, nXd);
      nghiengY = Math.abs(nYd - nghiengY) < 1e-3 ? nYd : buoc(nghiengY, nYd);
      if (gocDen !== gocDich || nghiengX !== nXd || nghiengY !== nYd) dong = true;
      apDen();
      // Thị sai: con trỏ + tốc độ xoay đá (đang quay thì lớp nông, lớp sâu trượt ngược chiều nhau, dừng thì về chỗ).
      const yawHien = da ? da.xoay.rotation.y : 0;
      if (Number.isFinite(yawTruoc) && dt > 0) {
        const v = (yawHien - yawTruoc) / dt;
        vanToc = ngay ? 0 : tienToi(vanToc, Number.isFinite(v) ? v : 0, dt, 10);
      }
      yawTruoc = yawHien;
      if (Math.abs(vanToc) < 1e-3) vanToc = 0; else dong = true;
      const tsXd = kep((coTro ? troX * 0.8 : 0) + vanToc * THI_SAI_XOAY, -1, 1);
      const tsYd = coTro ? troY * 0.8 : 0;
      thiSaiX = Math.abs(tsXd - thiSaiX) < 1e-3 ? tsXd : buoc(thiSaiX, tsXd);
      thiSaiY = Math.abs(tsYd - thiSaiY) < 1e-3 ? tsYd : buoc(thiSaiY, tsYd);
      if (thiSaiX !== tsXd || thiSaiY !== tsYd) dong = true;
      if (thiSaiX !== tsDaGui[0] || thiSaiY !== tsDaGui[1]) {
        tsDaGui = [thiSaiX, thiSaiY];
        bt?.datThiSai(thiSaiX, thiSaiY);
      }
      apTieuDiem();
      apKhung();
      apNenVaDom();
      if (bt) {
        // Không cửa sổ góc: bao thể khối luôn hiện, chỉ nhoè theo nét; mặt phản xạ tự loé theo góc trong bao-the.ts.
        bt.datHien(1);
        bt.capNhatV14(y);
        if (bt.capNhat?.(dt, t)) dong = true;
      }
      return dong;
    },
    doiBac(b) { bt?.doiBac(b); khungW = khungH = 0; },
    huy() { /* bt dọn ở datDa / huy */ },
  });

  // ---- Con trỏ: đèn bút và thị sai ----
  const khung = san.khung;
  function diChuot(e: PointerEvent) {
    const r = khung.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const n = Math.min(r.width, r.height) / 2;
    troX = kep((e.clientX - (r.left + r.width / 2)) / n, -1.2, 1.2);
    troY = kep(-(e.clientY - (r.top + r.height / 2)) / n, -1.2, 1.2);
    coTro = true;
    san.ve();
  }
  function roiChuot() { coTro = false; san.ve(); }
  khung.addEventListener('pointermove', diChuot);
  khung.addEventListener('pointerleave', roiChuot);
  khung.addEventListener('pointercancel', roiChuot);

  return {
    khung,
    async datDa(d) {
      const moi = await san.datDa(d, { tiLe: 1, bong: false });
      if (!moi) return;
      bt?.huy();
      bt = null;
      da = moi;
      moi.mesh.geometry.computeBoundingSphere();
      banKinhKhoi = moi.mesh.geometry.boundingSphere?.radius ?? 1;
      const goc = new THREE.Group();
      goc.position.copy(moi.mesh.position); // toạ độ khối: bao thể theo mặt bàn (dinh) của khối
      moi.xoay.add(goc);
      bt = taoBaoThe(nc, d.baoThe, d.catKhaiRo, moi.khoi, hatGiong(hatSlug(d.slug)), d.mau, {
        ri: moi.ts.ior, luongChiet: moi.ts.luongChiet ?? null, nhanDoi: moi.ts.nhanDoi ?? false, kim3Huong: !!d.kim3Huong,
      });
      bt.datTieuCu(tieuCuHien);
      bt.datTruong(truong);
      bt.datTronTruong?.(kSangHien);
      bt.datHeSoNhoe?.(HE_SO_NHOE_LUP);
      bt.datHien(1);
      denMoi = true;
      tsDaGui = [Number.NaN, Number.NaN];
      apDen();
      goc.add(bt.nhom);
      moi.vatLieu.datTruongLup(kSangHien >= 0.5 ? 'sang' : 'toi');
      san.hauKy.datTieuDiem(td);
      apTieuDiem();
      void bt.chuanBi().then(() => san.ve());
      san.vuaKhung(moi.mesh, 0.9, true);
      san.ve();
    },
    datTieuCu(z) {
      tieuCuDich = Number.isFinite(z) ? kep(z, 0, 100) : 50;
      if (giam()) { tieuCuHien = tieuCuDich; bt?.datTieuCu(tieuCuHien); }
      san.ve();
    },
    datTruong(t) {
      truong = t;
      kSangDich = t === 'sang' ? 1 : 0;
      if (giam() || !bt) {
        kSangHien = kSangDich;
        bt?.datTruong(t);
        da?.vatLieu.datTruongLup(t);
      }
      san.ve();
    },
    datGoc(g, tucThi = true) { san.datYawDa((g * Math.PI) / 180, tucThi); },
    huy() {
      theo();
      khung.removeEventListener('pointermove', diChuot);
      khung.removeEventListener('pointerleave', roiChuot);
      khung.removeEventListener('pointercancel', roiChuot);
      san.hauKy.datTieuDiem(null);
      san.hauKy.datKhungKinh(null);
      tamNen.removeFromParent(); tamNen.geometry.dispose(); vlNen.dispose();
      dom.removeFromParent(); vlDom.dispose(); texDom?.dispose();
      bt?.huy();
      bt = null;
      da = null;
      san.huy();
    },
  };
}

// Máy quay của bàn (P5, V15): đi giữa các điểm đặt sẵn trong 450 ms ease-out cubic (lần thứ hai cùng mẫu 150 ms),
// đổi đích giữa chừng được, chạy trong capNhat của vòng vẽ (không rAF riêng). Giảm chuyển động: cắt cảnh, mờ 150 ms.
// Khung hẹp thì lùi máy quay theo hướng nhìn cho đủ bề ngang cần thấy (bo-cuc.ts RONG_CAN). datVungTrong dời tâm khung
// hình bằng setViewOffset để mẫu nằm giữa phần sân khấu không bị bảng điều khiển che. hopBao chiếu hộp bao ra px CSS.
// Không xoay lệch rồi tự về (review D-5): máy quay chỉ đứng ở điểm đặt sẵn.
// Đợt hiệu ứng 3D (A8, Đợt 2): diToi nhận độ trễ (kính lúp bay tới chắn đường trước rồi máy quay mới chui qua);
// ghé mắt vào thị kính khúc xạ kế (TrangThaiDat.gheMat) là một điểm đặt nữa, cùng nhịp 450 ms.
// Đợt "hình trong dụng cụ" (#16): kính lúp phóng = hẹp góc nhìn theo cạnh ngắn (bo-cuc.ts fovLup), máy quay đứng yên;
// tỉ lệ đá theo bán kính thật của mẫu (tiLeLup, TrangThaiDat.banKinh) để 2,5× đá vẫn nằm trọn trong vòng thị kính.
// v2 (3D-Đ4): khung dọc (tỉ lệ < 0,9) nâng máy quay nhìn dốc hơn và dời ảnh lên cho chân trời bàn về 13,5% trên cùng
// (bo-cuc.ts khungDoc); phần dời này chạy cùng nhịp máy quay, cộng với lệch của datVungTrong (lấy phần lớn hơn).
import * as THREE from 'three';
import type { DiemMay, HopBao, MaDungCu, NguCanh, PhanCanh } from '../hop-dong';
import { easeOutCubic } from '../nen/hoat-canh';
import {
  GHE_MAT, LUP_DOI_NET, LUP_LECH, MS_CHUYEN, TI_LE_PHAN_CUC, VI_TRI_CAMERA, fovLup, khopRong, khungDoc, rongCan, rongChatLong,
  tiLeLup,
} from './bo-cuc';
import { MAT_LANG_KINH } from './dung-cu/khuc-xa-ke';
import { MAT_DIA_PC } from './dung-cu/phan-cuc';

/** Đáy đai nhẫn trong khối đá (tâm đai −1,37, bán kính ngoài 0,805; gia-do.ts). */
const DAY_DAI_NHAN = 2.175;

/** Phần trạng thái của bàn mà tinhDich đọc và ghi (lớp ghép index.ts giữ). */
export type TrangThaiDat = {
  cheDo: MaDungCu | 'nghi';
  coNhan: boolean;
  laTho: boolean;
  phong: number;
  /** Núm lấy nét của kính lúp (0–100); 50 = đá ở tâm khung. */
  tieuCu: number;
  soCoc: number;
  choTuChoi: boolean;
  daDich: THREE.Vector3;
  tiLeDich: number;
  /** Đáy khối đá dưới tâm (toạ độ trong khối, trước khi lật). */
  dayVat?: number;
  /** Khúc xạ kế: đang ghé mắt vào thị kính (máy quay ở chén mắt, nhìn dọc trục ống). */
  gheMat?: boolean;
  /** Bán kính bao của mẫu (toạ độ khối: lớn nhất của bán kính ngang, đỉnh, đáy; gồm ổ nhẫn). Kính lúp chọn tỉ lệ theo. */
  banKinh?: number;
};

export type MayQuay = PhanCanh & {
  /**
   * Đi tới điểm đặt (ms mặc định 450; 0 = đặt ngay; giảm chuyển động: cắt cảnh kèm mờ 150 ms). tre (ms): đứng yên
   * chừng này rồi mới đi (kính lúp bay tới trước); giảm chuyển động bỏ qua.
   */
  diToi(d: DiemMay, ms?: number, tre?: number): void;
  datVungTrong(le: { tren: number; duoi: number }): void;
  hopBao(o: THREE.Object3D): HopBao | null;
  /** Chiếu hộp bao thế giới ra px CSS của khung (không cấp phát). false nếu hộp rỗng hoặc ở sau máy quay. */
  chieuHop(b: THREE.Box3, ra: HopBao): boolean;
  /** Hộp bao thế giới của o, chỉ tính vật đang hiện và có hình (bỏ userData.boQuaHop). */
  hopTheGioi(o: THREE.Object3D, ra: THREE.Box3): THREE.Box3;
  /** Tính đích của máy quay và của viên đá theo chế độ (đổi s.daDich, s.tiLeDich; ghi vào ra). */
  tinhDich(s: TrangThaiDat, ra: DiemMay): DiemMay;
  /** Đổi fov ngay (thao tác tay). */
  datFov(fov: number): void;
  /** Kính lúp: độ phóng (1–2,5) thành góc nhìn theo cạnh ngắn của khung hiện tại (fovLup). Máy quay không tiến. */
  datPhong(phong: number): void;
  dangChuyen(): boolean;
  /** Số ms còn lại của lần chuyển đang chạy. */
  conLai(): number;
  /** Đổi cỡ khung (gọi từ khiDoiCo). */
  doiCo(w: number, h: number): void;
  /** Phiên bản: tăng mỗi khi máy quay hay khung hình đổi (để cache hình chiếu). */
  phienBan(): number;
};

const nhinTam = new THREE.Vector3();
const huongTam = new THREE.Vector3();
const goc = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(),
  new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const hopTam = new THREE.Box3();
const lechLup = LUP_LECH.clone().normalize();
/** Phần chiều cao dời ảnh lên của khung dọc, theo điểm đặt tinhDich đã tính (DiemMay không có trường này). */
const docCua = new WeakMap<DiemMay, number>();

export function taoMayQuay(nc: NguCanh): MayQuay {
  const { may, giam, canvas } = nc;
  const [x0, y0, z0, f0] = VI_TRI_CAMERA.nghi;
  may.position.set(x0, y0, z0);
  may.fov = f0;
  const nhin = new THREE.Vector3(0, 0.8, 0);
  may.lookAt(nhin);
  may.updateProjectionMatrix();

  // Lần chuyển đang chạy: từ (tu*) tới (dich*), bd/ms theo performance.now().
  const tuPos = new THREE.Vector3(), tuNhin = new THREE.Vector3();
  const dichPos = may.position.clone(), dichNhin = nhin.clone();
  let tuFov = f0, dichFov = f0;
  let bd = 0, ms = 0, treMs = 0, chuyen = false;
  // Lệch tâm khung (setViewOffset, px): chạy riêng 200 ms.
  let W = Math.max(1, canvas.clientWidth), H = Math.max(1, canvas.clientHeight);
  let lechDich = 0, lechHien = 0, lechTu = 0, lechBd = 0, lechChay = false;
  let le = { tren: 0, duoi: 0 };
  let pb = 0;
  // Khung dọc: phần chiều cao dời ảnh lên (0–1), đi cùng lần chuyển máy quay.
  let docTu = 0, docDich = 0, docHien = 0;

  /** v: lệch của vùng trong (px). Lệch thật = phần lớn hơn của v và lệch khung dọc, không quá 30% chiều cao. */
  function apLech(v: number) {
    lechHien = v;
    const L = Math.min(0.3 * H, Math.max(v, docHien * H));
    if (Math.abs(L) < 0.5) may.clearViewOffset();
    else may.setViewOffset(W, H, 0, L, W, H);
    pb++;
  }
  function tinhLechDich() {
    // Dời ảnh lên (lệch dương) nửa phần chênh giữa chỗ bị che dưới và trên; không quá 30% chiều cao.
    const d = (le.duoi - le.tren) / 2;
    lechDich = Math.max(-0.3 * H, Math.min(0.3 * H, d));
  }

  function mo() {
    // Giảm chuyển động: cắt cảnh rồi hiện dần 150 ms (chỉ độ mờ, không chuyển động).
    canvas.style.transition = 'none';
    canvas.style.opacity = '0.35';
    requestAnimationFrame(() => {
      canvas.style.transition = 'opacity 150ms linear';
      canvas.style.opacity = '1';
    });
  }

  function datNgay() {
    may.position.copy(dichPos);
    nhin.copy(dichNhin);
    may.fov = dichFov;
    may.updateProjectionMatrix();
    may.lookAt(nhin);
    chuyen = false;
    if (docHien !== docDich) {
      docHien = docDich;
      apLech(lechHien);
    }
    pb++;
  }

  /** Lùi máy quay theo hướng nhìn nếu khung không đủ rộng để thấy rongCan (nửa bề ngang tại điểm nhìn). */
  const khop = (pos: THREE.Vector3, diemNhin: THREE.Vector3, fov: number, rongCan: number) => khopRong(pos, diemNhin, fov, W / H, rongCan);

  const mq: MayQuay = {
    diToi(d, t = MS_CHUYEN, tre = 0) {
      const doc = docCua.get(d) ?? 0;
      const giong = d.pos.distanceToSquared(dichPos) < 1e-8 && d.nhin.distanceToSquared(dichNhin) < 1e-8 && Math.abs(d.fov - dichFov) < 1e-4
        && Math.abs(doc - docDich) < 1e-6;
      dichPos.copy(d.pos);
      dichNhin.copy(d.nhin);
      dichFov = d.fov;
      docDich = doc;
      if (t <= 0) {
        datNgay();
      } else if (giam.matches) {
        if (!giong || chuyen) mo();
        datNgay();
      } else if (!giong || chuyen) {
        tuPos.copy(may.position);
        tuNhin.copy(nhin);
        tuFov = may.fov;
        docTu = docHien;
        bd = performance.now();
        ms = t;
        treMs = Math.max(0, tre);
        chuyen = true;
      }
      nc.yeuCauVe();
    },
    datVungTrong(o) {
      le = { tren: Math.max(0, o.tren || 0), duoi: Math.max(0, o.duoi || 0) };
      tinhLechDich();
      if (giam.matches || Math.abs(lechDich - lechHien) < 0.5) {
        apLech(lechDich);
        lechChay = false;
      } else {
        lechTu = lechHien;
        lechBd = performance.now();
        lechChay = true;
      }
      nc.yeuCauVe();
    },
    hopTheGioi(o, ra) {
      ra.makeEmpty();
      o.updateWorldMatrix(true, true);
      o.traverseVisible((x) => {
        const m = x as THREE.Mesh;
        if (!m.geometry || x.userData.boQuaHop || x.userData.hitbox) return;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        hopTam.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
        ra.union(hopTam);
      });
      return ra;
    },
    chieuHop(b, ra) {
      if (b.isEmpty()) return false;
      const { min, max } = b;
      goc[0].set(min.x, min.y, min.z); goc[1].set(min.x, min.y, max.z);
      goc[2].set(min.x, max.y, min.z); goc[3].set(min.x, max.y, max.z);
      goc[4].set(max.x, min.y, min.z); goc[5].set(max.x, min.y, max.z);
      goc[6].set(max.x, max.y, min.z); goc[7].set(max.x, max.y, max.z);
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      may.updateMatrixWorld();
      for (const g of goc) {
        g.applyMatrix4(may.matrixWorldInverse);
        if (g.z > -may.near) return false; // một góc ở sau máy quay: hình chiếu không tin được
        g.applyMatrix4(may.projectionMatrix);
        const sx = ((g.x + 1) / 2) * W, sy = ((1 - g.y) / 2) * H;
        if (sx < x1) x1 = sx;
        if (sx > x2) x2 = sx;
        if (sy < y1) y1 = sy;
        if (sy > y2) y2 = sy;
      }
      ra.x = x1; ra.y = y1; ra.w = x2 - x1; ra.h = y2 - y1;
      return true;
    },
    hopBao(o) {
      const ra: HopBao = { x: 0, y: 0, w: 0, h: 0 };
      return mq.chieuHop(mq.hopTheGioi(o, new THREE.Box3()), ra) ? ra : null;
    },
    tinhDich(s, ra) {
      const ma = s.cheDo;
      const [x, y, z, fov] = VI_TRI_CAMERA[ma] ?? VI_TRI_CAMERA.nghi;
      ra.pos.set(x, y, z);
      ra.fov = fov;
      ra.nhin.set(0, 0.8, 0);
      s.tiLeDich = 0.62;
      const nang = s.coNhan ? 0.75 : 0;
      const { daDich } = s;
      let rong = rongCan(ma, W / H);
      if (ma === 'kinh-lup') {
        // Máy quay nhắm thẳng vào tâm viên đá (kể cả khi đá nằm trên ổ nhẫn), nhìn chếch từ trên.
        // Núm lấy nét dời đá dọc trục nhìn (máy quay đứng yên): mặt phẳng nét đi xuyên viên đá.
        nhinTam.set(0, 1.05 + nang, 0);
        ra.nhin.copy(nhinTam);
        // Phóng chỉ đổi góc nhìn (#16): máy quay đứng yên, đá nhỏ đủ để ở 2,5× vẫn nằm trọn trong vòng thị kính.
        ra.pos.copy(nhinTam).add(LUP_LECH);
        ra.fov = fovLup(s.phong, W / H);
        s.tiLeDich = tiLeLup(s.banKinh ?? 1);
        daDich.copy(nhinTam).addScaledVector(lechLup, ((s.tieuCu - 50) / 50) * LUP_DOI_NET * (s.tiLeDich / 0.72));
        rong = 0;
      } else if (ma === 'khuc-xa-ke') {
        s.tiLeDich = 0.36;
        ra.nhin.set(0, 0.6, 0);
        if (s.gheMat && !s.choTuChoi) {
          // Ghé mắt: mắt sau chén mắt theo trục ống, nhìn vào trong ống (chén phủ kín khung; thị kính 2D/GL hiện đè).
          const [cx, cy, cz] = GHE_MAT.chenMat;
          const tx = -Math.sin(GHE_MAT.gocOng), ty = Math.cos(GHE_MAT.gocOng);
          ra.pos.set(cx + tx * GHE_MAT.lui, cy + ty * GHE_MAT.lui, cz);
          ra.nhin.set(cx - tx * GHE_MAT.vao, cy - ty * GHE_MAT.vao, cz);
          ra.fov = GHE_MAT.fov;
          rong = 0;
        }
        if (s.choTuChoi) daDich.set(0, MAT_LANG_KINH + 0.6, 0); // treo phía trên lăng kính, không chạm
        else daDich.set(0, MAT_LANG_KINH + 0.3 * 0.36, 0); // mặt bàn (y = 0,3 trong khối) úp sát lăng kính
      } else if (ma === 'phan-cuc') {
        // Đáy mẫu đặt đúng mặt đĩa (MAT_DIA_PC). Có nhẫn: thu nhỏ để cả đai (đáy ở −2,175 trong khối, gia-do.ts)
        // lẫn chấu nằm gọn giữa đĩa và tấm phân tích (TAM_TREN_PC), không xuyên hộp đèn.
        if (s.coNhan) {
          s.tiLeDich = 0.4;
          daDich.set(0, MAT_DIA_PC + 0.02 + DAY_DAI_NHAN * s.tiLeDich, 0);
        } else {
          s.tiLeDich = TI_LE_PHAN_CUC; // đá nằm gọn trong vành đĩa mẫu, còn thấy trường tối quanh đá
          daDich.set(0, MAT_DIA_PC + 0.01 + (s.dayVat ?? 0.86) * s.tiLeDich, 0);
        }
        ra.nhin.copy(daDich);
        ra.pos.x = daDich.x; // nhìn từ trên, chếch về phía người xem (bo-cuc.ts): thấy cả hai tấm và đá ở giữa
      } else if (ma === 'chat-long') {
        daDich.set(0, 2.5, 1.2);
        s.tiLeDich = 0.26;
        rong = rongChatLong(s.soCoc);
      } else if (ma === 'luong-sac') {
        daDich.set(0, 0.85 + nang, 0);
        ra.nhin.set(0.5, 0.85 + nang * 0.7, 0.2);
        if (s.coNhan) {
          // Nhẫn cao gấp đôi đá rời: nhìn thấp hơn một chút và lùi 20% cho cả đá lẫn đai nhẫn nằm trong khung.
          ra.nhin.y = 0.85 + nang * 0.45;
          huongTam.subVectors(ra.pos, ra.nhin).multiplyScalar(1.2);
          ra.pos.copy(ra.nhin).add(huongTam);
        }
      } else {
        daDich.set(0, (s.laTho ? 0.62 : 0.78) + nang, 0);
        if (s.coNhan) ra.nhin.y = 1.1;
      }
      khop(ra.pos, ra.nhin, ra.fov, rong);
      // Khung dọc: nhìn dốc hơn, dời ảnh lên. Không áp cho chất lỏng (cần nhìn ngang thành lọ) và chế độ không lùi máy
      // quay (kính lúp, ghé mắt); kính phân cực đã nhìn từ trên nên khungDoc tự bỏ qua.
      docCua.set(ra, rong > 0 && ma !== 'chat-long' ? khungDoc(ra.pos, ra.nhin, ra.fov, W / H) : 0);
      return ra;
    },
    datFov(fov) {
      dichFov = fov;
      if (!chuyen) {
        may.fov = fov;
        may.updateProjectionMatrix();
        pb++;
      }
      nc.yeuCauVe();
    },
    datPhong(p) {
      mq.datFov(fovLup(p, W / H));
    },
    dangChuyen: () => chuyen || lechChay,
    conLai: () => (chuyen ? Math.max(0, bd + treMs + ms - performance.now()) : 0),
    doiCo(w, h) {
      W = Math.max(1, w);
      H = Math.max(1, h);
      tinhLechDich();
      lechChay = false;
      apLech(lechDich);
    },
    phienBan: () => pb,
    capNhat(_dt, t) {
      let dong = false;
      if (chuyen && t - bd < treMs) {
        dong = true; // còn trễ: đứng ở chỗ cũ
      } else if (chuyen) {
        const p = Math.min(1, Math.max(0, (t - bd - treMs) / ms));
        const e = easeOutCubic(p);
        may.position.lerpVectors(tuPos, dichPos, e);
        nhin.lerpVectors(tuNhin, dichNhin, e);
        may.fov = tuFov + (dichFov - tuFov) * e;
        if (docTu !== docDich) {
          docHien = docTu + (docDich - docTu) * e;
          apLech(lechHien);
        }
        may.updateProjectionMatrix();
        may.lookAt(nhin);
        pb++;
        if (p >= 1) chuyen = false;
        else dong = true;
      }
      if (lechChay) {
        const p = Math.min(1, Math.max(0, (t - lechBd) / 200));
        apLech(lechTu + (lechDich - lechTu) * easeOutCubic(p));
        if (p >= 1) lechChay = false;
        else dong = true;
      }
      return dong;
    },
    huy() {
      canvas.style.transition = '';
      canvas.style.opacity = '';
    },
  };
  return mq;
}

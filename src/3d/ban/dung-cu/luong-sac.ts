// Kính lưỡng sắc calcite (P3, V15; đợt hiệu ứng 3D 3.6, A6): ống nhôm anod đen dọc trục x, lỗ vào chữ nhật ở đầu -x
// (hướng vào đá), hai nhẫn crôm, nhẫn giữa có vạch khắc mỗi 45° (vạch dài ở 0/90/180/270°), thị kính bọc cao su khía
// ở đầu +x. Phần ống quay quanh trục của nó (datGoc): người chơi xoay kính, vạch khắc quay theo, ảnh trong thị kính
// quay theo. Lúc nghỉ nằm trên hai gối cao su (ẩn khi cầm lên dùng).
// Tấm khuếch tán trắng đặt sau đá khi đang dùng (đá được soi bằng ánh sáng truyền qua), hiện dần khi kính về tới chỗ.
//
// Ảnh thật cho thị kính (bậc Cao, Vừa): máy quay phụ đặt ở lỗ vào, nhìn vào đá, vẽ cảnh vào một render target nhỏ
// (Cao 128×155, Vừa 64×77, cùng tỉ lệ một ô của thị kính 38:46, O_LS ở ban-ui/hop-dong.ts) kèm DepthTexture để thị kính tách đá khỏi nền.
// RT chỉ tạo khi thị kính mở lần đầu, chỉ vẽ khi khung hình chính được vẽ VÀ máy quay phụ hoặc đá đã đổi (ở Vừa
// thưa nhất 66 ms một lần, ≤ 15 lần/s). Bậc Thấp không có RT: thị kính SVG như cũ.
// Màu hai ô KHÔNG tính ở đây: ban-tham-dinh.ts tính bằng oLuongSac (cong-thuc.ts, cùng hàm thị kính SVG), thị kính GL
// (ban/thi-kinh-gl.ts) chỉ lấy độ sáng tương đối của ảnh này nhân với màu đó.
// Không làm khối calcite trong lỗ vào (kế hoạch ghi "C"): lỗ vào luôn quay về phía đá, máy quay chính không bao giờ
// nhìn thấy, nên tốn một draw call mà không hiện.
// Draw call: ống 1, crôm 1, cao su thị kính 1, gối 1 (ẩn khi dùng), lỗ vào 1, tấm khuếch tán 1 (chỉ khi dùng),
// bóng 1 = 6 khi dùng.
import * as THREE from 'three';
import type { Bac, DungCu3D, NguCanh, TrangThaiDungCu, VatLieuChung } from '../../hop-dong';
import { TU_THE_DUNG } from '../bo-cuc';
import { bong, bongDuoi, dat, gop, goiDungCu, khongBong, luoi, taoVatLieuRieng } from './chung';

/** Toạ độ x cục bộ của lỗ vào (đầu hướng vào đá). */
export const DAU_VAO_LS = -0.6;
/** Trục ống: cao chừng này trên đáy dụng cụ. */
const TRUC_Y = 0.1;
/**
 * Tâm đá trong toạ độ cục bộ của dụng cụ khi ở tư thế dùng (bo-cuc.ts: dụng cụ ở (1,35; 1,0; 0,45), quay −0,32;
 * đá ở (0; 0,85; 0)). Chỉ là mặc định cho máy quay phụ khi lớp ghép chưa gọi datDich.
 */
export const DICH_LS = new THREE.Vector3(-1.42, -0.15, 0);
/** Bán kính đá mặc định (đơn vị cảnh) khi chưa có datDich: brilliant bán kính 1 × tỉ lệ 0,62 trên bàn. */
const BAN_KINH_MAC_DINH = 0.62;
/** Phần đường kính đá ô thị kính nhìn thấy theo chiều cao (lỗ vào áp sát: đá phủ kín ô, quy ước trình bày). */
const PHAN_NHIN = 0.55;
/** Kích thước RT theo bậc (rộng × cao, tỉ lệ một ô thị kính 38:46 theo O_LS). */
const KICH_RT: Record<Exclude<Bac, 'thap'>, [number, number]> = { cao: [128, 155], vua: [64, 77] };
/** Bậc Vừa: khoảng cách tối thiểu giữa hai lần vẽ RT (ms). */
const MS_THUA_VUA = 66;

/** Góc nhìn dọc (độ) của máy quay phụ: ô thấy PHAN_NHIN đường kính đá ở khoảng cách d. Thuần, để test. */
export function fovLuongSac(d: number, banKinh: number): number {
  const nua = Math.atan2(PHAN_NHIN * Math.max(1e-3, banKinh), Math.max(1e-3, d));
  return Math.min(70, Math.max(6, (2 * nua * 180) / Math.PI));
}

/** Ảnh nhìn từ lỗ vào, cho thị kính GL. */
export type AnhLuongSac = {
  /**
   * Vẽ lại RT nếu cần (máy quay phụ hoặc đá đã đổi, hoặc `epBuoc`). Gọi trong lượt vẽ, sau cảnh chính. Trả false ở
   * bậc Thấp hoặc khi chưa có ảnh: thị kính tô màu phẳng như SVG.
   */
  capNhat(epBuoc?: boolean): boolean;
  /** Ảnh màu (tuyến tính, chưa tone mapping) và độ sâu; null trước lần vẽ đầu. */
  readonly mau: THREE.Texture | null;
  readonly sau: THREE.DepthTexture | null;
  /** near, far của máy quay phụ và ngưỡng độ sâu tuyến tính: xa hơn ngưỡng là nền (sau đá). */
  readonly gan: number;
  readonly xa: number;
  readonly nguong: number;
};

export type LuongSac3D = DungCu3D & {
  /** Góc quay của ống quanh trục (rad): vạch khắc và ảnh trong thị kính quay theo. Không hoạt cảnh. */
  datGoc(rad: number): void;
  /**
   * Tâm đá (toạ độ thế giới), bán kính đá (đơn vị cảnh) và vật mang góc xoay của đá (để biết khi nào vẽ lại ảnh).
   * null = dùng DICH_LS. Lớp ghép gọi khi đặt mẫu và khi vào chế độ lưỡng sắc.
   */
  datDich(tam: THREE.Vector3 | null, banKinh?: number, vat?: THREE.Object3D | null): void;
  /** Cảnh đổi mà máy quay phụ không tự thấy (đèn, đa sắc, mẫu mới): vẽ lại ảnh ở lần vẽ tới. */
  lamMoi(): void;
  /** Ảnh thật cho thị kính GL (ban/thi-kinh-gl.ts datLuongSac). */
  anh: AnhLuongSac;
};

export function dungLuongSac(nc: NguCanh, vl: VatLieuChung): LuongSac3D {
  const r = taoVatLieuRieng(vl);
  const anod = new THREE.MeshStandardMaterial({ color: '#16171a', metalness: 0.65, roughness: 0.36 });
  const crom = new THREE.MeshStandardMaterial({ color: '#d6dade', metalness: 1, roughness: 0.1 });
  const g = new THREE.Group();
  // Phần quay quanh trục ống (trục ở y = 0 trong nhóm này).
  const quay = new THREE.Group();
  quay.position.y = TRUC_Y;

  // Thân Lathe dựng theo trục y rồi quay nằm theo trục x (đầu -x là lỗ vào).
  const P = (x: number, y: number) => new THREE.Vector2(x, y);
  const than = new THREE.LatheGeometry([
    P(0, -0.6), P(0.085, -0.6), P(0.092, -0.585), P(0.092, -0.5), P(0.1, -0.48), P(0.1, 0.5), P(0.094, 0.53), P(0, 0.53),
  ], 32);
  than.rotateZ(Math.PI / 2); // y → -x: đầu y = -0,6 thành x = +0,6, nên lật lại
  than.rotateY(Math.PI);
  const nhan = (x: number, rr: number, dai: number) => dat(new THREE.CylinderGeometry(rr, rr, dai, 32), [x, 0, 0], [0, 0, Math.PI / 2]);
  // Vạch khắc trên nhẫn crôm giữa (x = 0,2): mỗi 45°, vạch dài ở 0/90/180/270°. Gộp vào thân anod (màu tối trên crôm).
  const X_VACH = 0.2;
  const vach: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const dai = i % 2 === 0 ? 0.03 : 0.016;
    vach.push(dat(new THREE.BoxGeometry(dai, 0.005, 0.007), [X_VACH, 0.107 * Math.cos(a), 0.107 * Math.sin(a)], [a, 0, 0]));
  }
  const ong = luoi(gop([than, ...vach]), anod, 'ong');
  const cromM = luoi(gop([nhan(-0.46, 0.106, 0.035), nhan(X_VACH, 0.106, 0.035), nhan(0.47, 0.104, 0.05)]), crom, 'crom');
  // Thị kính cao su khía.
  const khia: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) khia.push(nhan(0.56 + i * 0.035, 0.125, 0.026));
  const caoSu = luoi(gop([
    ...khia,
    dat(new THREE.CylinderGeometry(0.12, 0.11, 0.04, 24), [0.7, 0, 0], [0, 0, Math.PI / 2]),
  ]), r.caoSu, 'caoSu');
  // Lỗ vào chữ nhật 2×4 mm (phóng như thân), ánh lam nhạt của calcite bên trong.
  const loVao = luoi(new THREE.PlaneGeometry(0.06, 0.11), new THREE.MeshStandardMaterial({ color: '#223', emissive: '#7fa2c4', emissiveIntensity: 0.4 }), 'loVao');
  loVao.rotation.y = -Math.PI / 2;
  loVao.position.set(DAU_VAO_LS - 0.002, 0, 0);
  quay.add(ong, cromM, caoSu, loVao);

  // Hai gối cao su lúc nghỉ trên bàn (không quay theo ống; ẩn khi cầm lên dùng).
  const goi = luoi(gop([
    dat(new THREE.BoxGeometry(0.08, 0.02, 0.16), [-0.3, 0.01, 0]),
    dat(new THREE.BoxGeometry(0.08, 0.02, 0.16), [0.32, 0.01, 0]),
  ]), r.caoSu, 'goi');

  // Tấm khuếch tán trắng sau đá (opal), quay mặt về lỗ vào. Không tính vào hộp bao (hitbox giữ cỡ ống).
  const vlKt = new THREE.MeshBasicMaterial({ color: '#ebe7de', transparent: true, opacity: 0, depthWrite: false });
  const tamKt = luoi(new THREE.PlaneGeometry(1.6, 1.5), vlKt, 'tamKhuechTan');
  tamKt.rotation.y = Math.PI / 2; // mặt trước quay về +x (về phía ống)
  tamKt.position.set(DICH_LS.x - 0.95, DICH_LS.y, DICH_LS.z);
  tamKt.visible = false;
  tamKt.userData.boQuaHop = true;
  tamKt.userData.boQuaSang = true;
  // Hiện dần theo khoảng cách tới tư thế dùng (không hoạt cảnh riêng: theo đúng nhịp dụng cụ vào giữa bàn).
  const dichDung = TU_THE_DUNG['luong-sac']?.v ?? null;
  tamKt.onBeforeRender = () => {
    if (!dichDung) { vlKt.opacity = 1; return; }
    const e = g.matrixWorld.elements;
    const dx = e[12]! - dichDung.x, dy = e[13]! - dichDung.y, dz = e[14]! - dichDung.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const t = Math.min(1, Math.max(0, (d - 0.03) / 0.32));
    vlKt.opacity = 1 - t * t * (3 - 2 * t);
  };

  g.add(quay, goi, tamKt, bongDuoi(nc, 1.5, 0.4, 'chu-nhat', 0.5));
  bong(g);
  khongBong(loVao, tamKt);

  let tt: TrangThaiDungCu = 'nghi';
  let bac: Bac = nc.bac;

  // ---- Máy quay phụ và render target (tạo lười) ----
  const may = new THREE.PerspectiveCamera(30, KICH_RT.cao[0] / KICH_RT.cao[1], 0.05, 6);
  let rt: THREE.WebGLRenderTarget | null = null;
  let banKinh = BAN_KINH_MAC_DINH;
  let coDich = false;
  const dich = new THREE.Vector3();
  let vatTheo: THREE.Object3D | null = null;
  let phien = 1;
  let phienVe = 0;
  let tVe = -1e9;
  const cuMay = new Float32Array(16);
  const cuVat = new Float32Array(16);
  const vDau = new THREE.Vector3();
  const vDich = new THREE.Vector3();
  const vLen = new THREE.Vector3();
  const so = { gan: 0.05, xa: 6, nguong: 1 };

  const huyRt = () => {
    if (!rt) return;
    rt.depthTexture?.dispose();
    rt.dispose();
    rt = null;
    phienVe = 0;
  };
  const taoRt = () => {
    if (bac === 'thap') return null;
    const [w, h] = KICH_RT[bac];
    if (rt && rt.width === w && rt.height === h) return rt;
    huyRt();
    const sau = new THREE.DepthTexture(w, h);
    rt = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.UnsignedByteType, depthBuffer: true, depthTexture: sau, samples: 0,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false,
    });
    rt.texture.colorSpace = THREE.NoColorSpace;
    may.aspect = w / h;
    phienVe = 0;
    return rt;
  };
  /** So và chép 16 số; true nếu khác. Không cấp phát. */
  const doi = (m: THREE.Matrix4, cu: Float32Array) => {
    const e = m.elements;
    let khac = false;
    for (let i = 0; i < 16; i++) if (cu[i] !== e[i]) { khac = true; cu[i] = e[i]!; }
    return khac;
  };
  /** Đặt máy quay phụ ở lỗ vào, nhìn vào tâm đá; "lên" quay theo ống. */
  const datMay = () => {
    g.updateWorldMatrix(true, true);
    vDau.set(DAU_VAO_LS - 0.012, 0, 0).applyMatrix4(quay.matrixWorld);
    if (coDich) vDich.copy(dich);
    else vDich.copy(DICH_LS).applyMatrix4(g.matrixWorld);
    vLen.set(0, 1, 0).transformDirection(quay.matrixWorld);
    may.position.copy(vDau);
    may.up.copy(vLen);
    may.lookAt(vDich);
    const d = vDau.distanceTo(vDich);
    const rk = banKinh;
    may.fov = fovLuongSac(d, rk);
    may.near = Math.max(0.01, d - rk * 1.6);
    may.far = d + rk * 5;
    may.updateProjectionMatrix();
    may.updateMatrixWorld();
    so.gan = may.near;
    so.xa = may.far;
    so.nguong = d + rk * 0.95;
  };

  const anh: AnhLuongSac = {
    capNhat(epBuoc = false) {
      const muc = taoRt();
      if (!muc) return false;
      datMay();
      let can = epBuoc || phienVe !== phien;
      if (doi(may.matrixWorld, cuMay)) can = true;
      if (vatTheo && doi(vatTheo.matrixWorld, cuVat)) can = true;
      if (!can) return phienVe > 0;
      const bay = performance.now();
      if (bac === 'vua' && phienVe > 0 && bay - tVe < MS_THUA_VUA) {
        // Thưa nhịp ở Vừa: giữ ảnh cũ, hẹn vẽ lại; đánh dấu để lần sau chắc chắn vẽ.
        phien++;
        nc.yeuCauVe();
        return true;
      }
      const { renderer } = nc;
      const truoc = renderer.getRenderTarget();
      const xoa = renderer.autoClear;
      const kt = renderer.getScissorTest();
      try {
        renderer.setScissorTest(false);
        renderer.setRenderTarget(muc);
        renderer.autoClear = true;
        renderer.render(nc.canh, may);
        tVe = bay;
        phienVe = phien;
      } catch {
        phienVe = 0;
      } finally {
        renderer.autoClear = xoa;
        renderer.setRenderTarget(truoc);
        renderer.setScissorTest(kt);
      }
      return phienVe > 0;
    },
    get mau() { return rt && phienVe > 0 ? rt.texture : null; },
    get sau() { return rt && phienVe > 0 ? rt.depthTexture as THREE.DepthTexture : null; },
    get gan() { return so.gan; },
    get xa() { return so.xa; },
    get nguong() { return so.nguong; },
  };

  const dc = goiDungCu(nc, 'luong-sac', g, {
    boPhan: { thiKinh: caoSu, vatKinh: loVao, ong, quay, tamKhuechTan: tamKt },
    khiDoi(t) {
      tt = t;
      const dung = tt === 'dang-dung';
      tamKt.visible = dung;
      goi.visible = !dung;
      if (!dung) huyRt(); // ra khỏi chế độ: trả bộ nhớ RT
      phien++;
      nc.yeuCauVe();
    },
    huy() {
      huyRt();
      vlKt.dispose();
    },
  });

  return {
    ...dc,
    anh,
    datGoc(rad) {
      if (quay.rotation.x === rad) return;
      quay.rotation.x = rad;
      nc.yeuCauVe();
    },
    datDich(tam, bk, vat) {
      coDich = !!tam;
      if (tam) dich.copy(tam);
      banKinh = bk && bk > 0 ? bk : BAN_KINH_MAC_DINH;
      if (vat !== undefined) vatTheo = vat;
      phien++;
      nc.yeuCauVe();
    },
    lamMoi() {
      phien++;
      if (tt === 'dang-dung') nc.yeuCauVe();
    },
    doiBac(b) {
      if (b === bac) return;
      bac = b;
      huyRt(); // cỡ RT theo bậc; Thấp: không RT
      phien++;
      nc.yeuCauVe();
    },
  };
}

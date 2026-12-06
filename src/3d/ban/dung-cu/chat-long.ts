// Chất lỏng nặng (P3, V15): khay nhựa đen, dãy lọ thuỷ tinh Lathe có thành và đáy dày, chất lỏng gần không màu,
// nhãn giấy số tỷ trọng dán quanh cổ lọ (depthTest, chỉ hiện ở 'dang-dung', đặt trên mức chất lỏng nên không che đá
// đang nổi/lơ lửng/chìm).
// Màu chất lỏng (quyết định 9): bài kiem-dinh-4-ty-trong chưa có màu, chiết suất chất lỏng kèm nguồn, nên mọi lọ cùng
// một màu gần không màu MAU_LONG_MINH_HOA (quy ước trình bày, không phải số đo); bỏ màu V15 suy từ tỷ trọng.
//
// Vì sao không dùng transmission cho lọ: đá cũng là vật transmission, mà lượt transmission của three chỉ chụp vật đục,
// nên đá nằm trong lọ transmission sẽ biến mất. Lọ và chất lỏng là vật trong suốt (transparent) vẽ sau đá.
//
// Draw call (mọi lọ gộp chung): khay 1, thuỷ tinh 1, chất lỏng 2 (thân, mặt thoáng), nhãn n (≤ 5, chỉ khi dùng), nhíp 2
// (chỉ khi thả); lượt RT khúc xạ (Cao, Vừa, chỉ khi đang dùng và có đá trong lọ): đá + khay.
// Hoạt cảnh thả (tha; đợt hiệu ứng 3D, A7, mục 3.7): nhíp kẹp đá đưa từ chỗ chờ tới trên miệng lọ (180 ms), hạ tới
// mặt chất lỏng (180 ms; gọi khiCham khi đáy đá chạm mặt), mở nhíp (60 ms) rồi đá chuyển động theo vật lý
// (chat-long-vat-ly.ts moPhongTha: mô phỏng một lần lúc thả, vòng vẽ chỉ nội suy, mất context giữa chừng không lỗi):
// chìm tăng tốc rồi nảy nhẹ ở đáy, nổi ngụp rồi trồi lên dập dềnh, lơ lửng trôi về giữa cột; đá nghiêng rồi về phẳng.
// Kết quả nổi/chìm lấy từ ban.ts (tham số ket), không tính lại. Ba vị trí cuối khác nhau theo chiều cao (đọc được cả
// trên ảnh xám). Giảm chuyển động: đặt thẳng vị trí cuối, không nhíp.
// Gọi tha khi cú thả trước còn chạy: cú trước kết thúc ngay ở vị trí cuối (promise trả true) rồi mới thả cú mới.
//
// Đợt 2 (A7, mục 3.7):
// - Mặt thoáng là lưới tròn riêng (48 cung × 12 vòng, vòng dày dần về mép) có mặt khum: chất lỏng nặng thấm ướt
//   thuỷ tinh nên mép cong lên sát thành lọ (h = H·e^(−(R−r)/λ)); thân chất lỏng cao tới mép khum.
// - Gợn sóng: sóng tròn tắt dần tính giải tích trong shader (onBeforeCompile), ≤ 3 nguồn qua uniform vec4[3]
//   (x, z, t0, biên độ), pháp tuyến giải tích theo từng điểm ảnh. Nguồn: lúc đá chạm mặt, lúc nhíp mở, lúc đá nổi
//   trồi lên. Bậc Cao, Vừa; bậc Thấp giữ vòng gợn của hieu-ung/index.ts (goNuoc), mặt chỉ có khum tĩnh.
//   Giảm chuyển động: không gợn.
// - Khúc xạ chất lỏng: khuc-xa-long.ts (RT chỉ ở 'dang-dung', Cao ½, Vừa ¼); chiết suất lọ null → "minh hoạ".
// Hằng của khum và gợn là quy ước trình bày (quyết định 8), không phải số đo.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LOP, type DungCu3D, type KetQuaNoi, type NguCanh, type VatLieuChung } from '../../hop-dong';
import { dat, gop, goiDungCu, khongBong, luoi, nhanAtlas, taoVatLieuRieng } from './chung';
import { moPhongTha, taoTrangThaiTha } from './chat-long-vat-ly';
import { dungNhip } from './nhip';
import { GLSL_MAT, GON, KHUM, LOP_KHUC_XA_LONG, SO_NGUON_GON, taoKhucXaLong } from './khuc-xa-long';

/** Chiều cao miệng lọ (mốc V14: hoạt cảnh từ chối đưa nhẫn tới đây). */
export const COC_CAO = 1.4;
/** Khoảng cách tâm hai lọ. */
export const KHOANG_COC = 1.15;
const R_NGOAI = 0.4;
const R_TRONG = 0.36;
const KHAY_CAO = 0.06;
const DAY_TRONG = KHAY_CAO + 0.08; // mặt trong của đáy lọ
/** Mặt thoáng chất lỏng (cục bộ). Thấp hơn nhãn cổ lọ. */
export const MAT_THOANG = 0.95;
const TI_LE_DA = 0.26;

export type TuyChonTha = {
  /** Đáy khối đá (toạ độ trong khối, trước tỉ lệ). */
  dayVat: number;
  /** Đích của đá, cập nhật khi tới chỗ. */
  daDich: THREE.Vector3;
  /** Cảnh đã dừng (mất context, đã huỷ): không thả. */
  daDung: boolean;
  /** |tỷ trọng đá − tỷ trọng chất lỏng| nếu biết; quyết định thời lượng. Không có: mức tối thiểu của vật lý. */
  chenh?: number;
  /** Tỷ trọng chất lỏng của lọ (số trên nhãn); thiếu thì đọc từ nhãn đã dựng. */
  tyTrongLong?: number;
  /** Hạt giống cho độ nghiêng và độ trôi lơ lửng (cùng ca → cùng hình). Thiếu: theo lọ và kết quả. */
  hat?: number;
  /** Gọi một lần khi đá chạm đáy lọ (vận tốc chuẩn hoá, cột/s): bụi, gợn đáy (tuỳ chọn). */
  khiChamDay?(v: number): void;
};

export type ChatLong3D = DungCu3D & {
  /**
   * Dựng dãy lọ theo nhãn tỷ trọng. chietSuat (tuỳ chọn, cùng thứ tự): chiết suất chất lỏng có nguồn trong dữ liệu
   * (kiem-dinh.ts ChatLong.chietSuat); null/thiếu → khúc xạ một mức chung, giao diện ghi "minh hoạ".
   */
  dungCoc(nhan: string[], chietSuat?: (number | null | undefined)[]): void;
  /** true khi khúc xạ của lọ i là mức minh hoạ (dữ liệu chưa có chiết suất kèm nguồn, quyết định 9). */
  khucXaMinhHoa(i: number): boolean;
  /** Biên dịch sẵn biến thể shader của đá khi vẽ vào RT khúc xạ (gọi trong chuanBi của cảnh, truyền nhóm đá). */
  chuanBi(da?: THREE.Object3D): void;
  /**
   * Thả đá vào lọ i. khiCham gọi đúng một lần khi đá chạm mặt chất lỏng (giảm chuyển động: gọi ngay).
   * Promise trả true khi đá đã tới chỗ (kể cả khi bị cú thả sau làm xong sớm); false khi cú thả bị huỷ (huyTha).
   */
  tha(i: number, ket: KetQuaNoi, da: THREE.Object3D, khiCham?: () => void, o?: TuyChonTha): Promise<boolean>;
  /** Huỷ cú thả đang chạy (promise trả false), đá đứng tại chỗ. */
  huyTha(): void;
  /** Kết thúc ngay cú thả đang chạy ở vị trí cuối (promise trả true). B-10: bấm lọ khác để bỏ qua hoạt cảnh. */
  xongNgay(): void;
  dangTha(): boolean;
  /** Toạ độ x cục bộ của lọ i. */
  xCoc(i: number): number | undefined;
  /** Tâm mặt thoáng của lọ i (toạ độ thế giới) ghi vào ra; dùng cho gợn nước, bọt (P10). */
  matCoc(i: number, ra: THREE.Vector3): THREE.Vector3;
  /** Bán kính trong của lọ (cục bộ, nhân tỉ lệ nhóm khi cần). */
  banKinhTrong: number;
};

/**
 * Màu chất lỏng (quyết định 9, quy ước trình bày): gần không màu, như nhau ở mọi lọ, cho tới khi bài
 * kiem-dinh-4-ty-trong có màu kèm nguồn. Phân biệt lọ bằng nhãn số tỷ trọng.
 */
export const MAU_LONG_MINH_HOA = '#f1eee6';
const DUC_LONG = 0.3;

/** Lưới mặt thoáng một lọ: tâm + 12 vòng (dày dần về mép để thấy khum), 48 cung; pháp tuyến +y, nằm ở y = 0. */
function hinhMat(R: number, cung = 48, vong = 12): THREE.BufferGeometry {
  const pos: number[] = [0, 0, 0];
  const uv: number[] = [0.5, 0.5];
  for (let k = 1; k <= vong; k++) {
    const r = R * (1 - Math.pow(1 - k / vong, 1.8));
    for (let j = 0; j < cung; j++) {
      const a = (j / cung) * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, 0, z);
      uv.push(0.5 + x / (2 * R), 0.5 - z / (2 * R));
    }
  }
  const chi: number[] = [];
  const v = (k: number, j: number) => (k === 0 ? 0 : 1 + (k - 1) * cung + (j % cung));
  for (let j = 0; j < cung; j++) chi.push(0, v(1, j + 1), v(1, j));
  for (let k = 1; k < vong; k++) {
    for (let j = 0; j < cung; j++) {
      const a = v(k, j), b = v(k, j + 1), c = v(k + 1, j), d = v(k + 1, j + 1);
      chi.push(a, b, d, a, d, c);
    }
  }
  const h = new THREE.BufferGeometry();
  h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  h.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  h.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  h.setIndex(chi);
  return h;
}

/** Số tỷ trọng trên nhãn ("3,32" → 3.32); không đọc được → null. */
const soNhan = (nhan: string) => {
  const sg = Number.parseFloat(nhan.replace(',', '.'));
  return Number.isFinite(sg) ? sg : null;
};

/** Lọ: thành dày, đáy dày, miệng bo (Lathe). */
function hinhLo(): THREE.BufferGeometry {
  const P = (x: number, y: number) => new THREE.Vector2(x, y);
  const day = KHAY_CAO;
  return new THREE.LatheGeometry([
    P(0, day + 0.002), P(R_NGOAI - 0.03, day), P(R_NGOAI, day + 0.03), P(R_NGOAI, COC_CAO - 0.02),
    P(R_NGOAI - 0.01, COC_CAO), P(R_TRONG + 0.01, COC_CAO), P(R_TRONG, COC_CAO - 0.02),
    P(R_TRONG, DAY_TRONG + 0.02), P(R_TRONG - 0.02, DAY_TRONG), P(0, DAY_TRONG),
  ], 40);
}

const eOut = (p: number) => 1 - (1 - p) * (1 - p);
const eInOut = (p: number) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p));
/** Mốc hoạt cảnh trước khi thả (ms): tới trên miệng lọ, hạ tới mặt chất lỏng, mở nhíp. Nhíp rút lên sau khi mở. */
const MS_TOI = 180, MS_HA = 180, MS_MO = 60, MS_RUT = 260;
const kep = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function dungChatLong(nc: NguCanh, vl: VatLieuChung): ChatLong3D {
  const r = taoVatLieuRieng(vl);
  const g = new THREE.Group();
  const nhanSo: THREE.Object3D[] = [];
  let viTriCoc: number[] = [];

  const vlKhay = r.nhuaDen;
  const vlThuy = new THREE.MeshPhysicalMaterial({
    color: '#eef7fb', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.03,
    envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false,
    // v5 (3D-Đ9): một lượt cho cả hai mặt (three mặc định vẽ vật trong suốt hai mặt hai lượt). Không ghi độ sâu, độ đục
    // 0,2 cùng màu nên thứ tự mặt trong/ngoài gần như không đổi ảnh; bớt một lần vẽ.
    forceSinglePass: true,
  });
  const mauLong = new THREE.Color(MAU_LONG_MINH_HOA);
  const kxl = taoKhucXaLong(nc, mauLong);
  let bac = nc.bac;
  const vlLong = new THREE.MeshPhysicalMaterial({
    color: mauLong, roughness: 0.08, metalness: 0, transparent: true, opacity: DUC_LONG, depthWrite: false,
  });
  vlLong.onBeforeCompile = (s) => kxl.chen(s, false);
  vlLong.customProgramCacheKey = () => 'kxl-than';
  // Mặt thoáng: khum + gợn (đỉnh và pháp tuyến), rồi khúc xạ ảnh dưới mặt theo pháp tuyến gợn.
  const uMat = {
    uGon: { value: Array.from({ length: SO_NGUON_GON }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uT: { value: 0 },
    uGonBat: { value: 0 },
    uX0: { value: 0 },
    uKhoang: { value: KHOANG_COC },
    uRTrong: { value: R_TRONG - 0.006 },
  };
  const vlMat = new THREE.MeshPhysicalMaterial({
    color: mauLong, roughness: 0.05, metalness: 0, transparent: true, opacity: DUC_LONG, depthWrite: false,
    envMapIntensity: 1.3,
  });
  vlMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uMat);
    s.vertexShader = GLSL_MAT + 'varying vec2 vMatP;\nvarying vec3 vTrucX;\nvarying vec3 vTrucY;\nvarying vec3 vTrucZ;\n'
      + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vMatP = position.xz;
  transformed.y += matDoc( position.xz ).x;
  vTrucX = normalMatrix * vec3( 1.0, 0.0, 0.0 );
  vTrucY = normalMatrix * vec3( 0.0, 1.0, 0.0 );
  vTrucZ = normalMatrix * vec3( 0.0, 0.0, 1.0 );`);
    s.fragmentShader = GLSL_MAT + 'varying vec2 vMatP;\nvarying vec3 vTrucX;\nvarying vec3 vTrucY;\nvarying vec3 vTrucZ;\n'
      + s.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  {
    vec3 md = matDoc( vMatP );
    normal = normalize( vTrucY - md.y * vTrucX - md.z * vTrucZ );
  }`);
    kxl.chen(s, true);
  };
  vlMat.customProgramCacheKey = () => 'kxl-mat';
  const vlNhan: THREE.MeshStandardMaterial[] = [];

  let soCoc: (number | null)[] = [];
  let ksCoc: (number | null)[] = [];
  const nhip = dungNhip(vl);
  g.add(nhip.nhom);
  let khay: THREE.Mesh | null = null, thuy: THREE.Mesh | null = null, long: THREE.Mesh | null = null;
  let mat: THREE.Mesh | null = null;

  // ---- Gợn: ≤ 3 nguồn (vòng xoay), thời gian tính từ lúc dựng ----
  const t0Gon = performance.now();
  let iGon = 0;
  let hetGon = -1; // thời điểm (s) nguồn cuối tắt; < uT = không còn gợn
  const gonBat = () => bac !== 'thap' && !nc.giam.matches;
  const bayGio = () => (performance.now() - t0Gon) / 1000;
  /** Thêm một nguồn gợn tại (x, z) cục bộ, biên độ A (đơn vị cục bộ). */
  function themGon(x: number, z: number, A: number) {
    if (!gonBat() || !mat) return;
    const t = bayGio();
    uMat.uGon.value[iGon]!.set(x, z, t, A);
    iGon = (iGon + 1) % SO_NGUON_GON;
    uMat.uT.value = t;
    uMat.uGonBat.value = 1;
    hetGon = t + GON.song;
    nc.giuVe('gon-chat-long', true);
    nc.yeuCauVe();
  }

  function donCoc() {
    for (const m of [khay, thuy, long, mat]) if (m) { g.remove(m); m.geometry.dispose(); }
    for (const o of nhanSo) { g.remove(o); (o as THREE.Mesh).geometry.dispose(); }
    for (const m of vlNhan) { m.map?.dispose(); m.dispose(); }
    vlNhan.length = 0;
    nhanSo.length = 0;
    khay = thuy = long = mat = null;
  }

  const _vt = new THREE.Vector3();
  const _st = new THREE.Vector3();
  /** Tâm đá (thế giới) có nằm trong cột chất lỏng của lọ nào không; cập nhật luôn cỡ thế giới cho khúc xạ. */
  const trongCot = (tam: THREE.Vector3) => {
    if (!viTriCoc.length) return false;
    const s = g.getWorldScale(_st).y || 1;
    kxl.datCo(R_TRONG * s, (MAT_THOANG - DAY_TRONG) * 0.3 * s); // ảnh dưới mặt: khoảng một phần ba cột
    g.worldToLocal(_vt.copy(tam));
    if (_vt.y < DAY_TRONG - 0.05 || _vt.y > MAT_THOANG + 0.25 || Math.abs(_vt.z) > R_TRONG) return false;
    for (const x of viTriCoc) if (Math.abs(_vt.x - x) < R_TRONG) return true;
    return false;
  };
  kxl.datKiemTrong(trongCot);

  function dungCoc(ds: string[], chietSuat?: (number | null | undefined)[]) {
    donCoc();
    const n = ds.length;
    viTriCoc = ds.map((_, i) => (i - (n - 1) / 2) * KHOANG_COC);
    soCoc = ds.map(soNhan);
    ksCoc = ds.map((_, i) => {
      const v = chietSuat?.[i];
      return v != null && Number.isFinite(v) && v > 1 ? v : null;
    });
    uMat.uX0.value = viTriCoc[0] ?? 0;
    const rong = Math.max(1, n) * KHOANG_COC + 0.2;
    khay = luoi(gop([
      dat(new RoundedBoxGeometry(rong, KHAY_CAO, 1.05, 2, 0.025), [0, KHAY_CAO / 2, 0]),
    ]), vlKhay, 'khay');
    khay.castShadow = khay.receiveShadow = true;
    khay.userData.bongGoc = true;
    const dsLo: THREE.BufferGeometry[] = [];
    const dsLong: THREE.BufferGeometry[] = [];
    const dsMat: THREE.BufferGeometry[] = [];
    const dsNhan: Parameters<typeof nhanAtlas>[0][number][] = [];
    ds.forEach((chu, i) => {
      const x = viTriCoc[i]!;
      dsLo.push(dat(hinhLo(), [x, 0, 0]));
      // Thân hở hai đầu, cao tới mép khum (chất lỏng leo lên thành lọ); mặt thoáng là lưới riêng.
      const cao = MAT_THOANG + KHUM.cao - DAY_TRONG;
      const l = new THREE.CylinderGeometry(R_TRONG - 0.006, R_TRONG - 0.02, cao, 32, 1, true);
      l.translate(x, DAY_TRONG + cao / 2, 0);
      dsLong.push(l);
      const m = hinhMat(R_TRONG - 0.006);
      m.translate(x, MAT_THOANG, 0);
      dsMat.push(m);
      // Nhãn giấy quanh cổ lọ, cung 70° hướng về máy quay (+z), sát miệng lọ (1,4): chừa khoảng hở rõ trên đỉnh đá
      // đang nổi. v5 (3D-Đ9): mọi nhãn chung một atlas, một mesh (chung.ts nhanAtlas).
      const cung = new THREE.CylinderGeometry(R_NGOAI + 0.004, R_NGOAI + 0.004, 0.14, 16, 1, true, -0.61, 1.22);
      dsNhan.push({
        chu, o: { font: 'be-vietnam', co: 54, mau: '#2a1d12', nen: 'rgba(244,236,220,1)', rong: 256 },
        hinh: dat(cung, [x, 1.28, 0]),
      });
    });
    if (dsNhan.length) {
      const nh = nhanAtlas(dsNhan, { roughness: 0.92, alphaTest: 0.5 }, () => nc.yeuCauVe());
      nh.name = 'nhanLo';
      vlNhan.push(nh.material as THREE.MeshStandardMaterial);
      nhanSo.push(nh);
    }
    const hinhLong = gop(dsLong);
    thuy = luoi(gop(dsLo), vlThuy, 'thuyTinh');
    long = luoi(hinhLong, vlLong, 'chatLong');
    mat = luoi(gop(dsMat), vlMat, 'matThoang');
    // Chất lỏng vẽ trước thành lọ; cả hai sau nắp độ sâu của mẫu (LOP.KINH), nên đá trong lọ bị chất lỏng và
    // thành trước phủ lên, còn thành sau bị mặt đá che: giống nhau ở mọi bậc (BVH, đá đục, transmissive).
    // Thân vẽ trước mặt thoáng: lượt RT khúc xạ chạy trong onBeforeRender của thân, mặt dùng lại RT đó.
    long.renderOrder = LOP.KINH;
    mat.renderOrder = LOP.KINH + 0.02;
    thuy.renderOrder = LOP.KINH + 0.1;
    khongBong(long, mat);
    mat.frustumCulled = false; // đỉnh dời trong shader (khum, gợn)
    kxl.ganLuot(long);
    // Khay vào lượt RT khúc xạ (đá thì bật lúc thả).
    khay.layers.enable(LOP_KHUC_XA_LONG);
    g.add(khay, long, mat, thuy, ...nhanSo);
    goi.tinhHop();
    goi.apLai();
  }

  // ---- Hoạt cảnh thả ----
  type Tha = { raf: number; xong(daXong: boolean): void; ketThuc(): void; da: THREE.Object3D };
  let tha: Tha | null = null;

  function huyTha() {
    if (!tha) return;
    cancelAnimationFrame(tha.raf);
    const x = tha.xong;
    tha.da.rotation.z = 0;
    nhip.nhom.visible = false;
    tha = null;
    nc.giuVe('tha-chat-long', false);
    nc.yeuCauVe();
    x(false);
  }
  function xongNgay() {
    tha?.ketThuc();
  }

  const goi = goiDungCu(nc, 'chat-long', g, {
    nhan: nhanSo,
    // RT khúc xạ chỉ ở chế độ đang dùng (cất, nghỉ: không vẽ RT).
    khiDoi: (t) => kxl.datBat(t === 'dang-dung'),
    huy() {
      huyTha(); donCoc(); nhip.huy(); kxl.huy();
      nc.giuVe('gon-chat-long', false);
      vlThuy.dispose(); vlLong.dispose(); vlMat.dispose(); vlKhay.dispose();
    },
  });

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const st = taoTrangThaiTha();

  return {
    ...goi,
    dungCoc,
    khucXaMinhHoa: (i) => ksCoc[i] == null,
    chuanBi(da) {
      if (da) kxl.datDa(da);
      kxl.chuanBi();
    },
    capNhat() {
      if (hetGon < 0) return false;
      const t = bayGio();
      uMat.uT.value = t;
      if (t <= hetGon) return true;
      // Hết gợn: tắt nhánh gợn (mặt về khum tĩnh), nhả vòng vẽ.
      hetGon = -1;
      uMat.uGonBat.value = 0;
      for (const v of uMat.uGon.value) v.w = 0;
      nc.giuVe('gon-chat-long', false);
      nc.yeuCauVe();
      return false;
    },
    doiBac(b) {
      bac = b;
      kxl.doiBac(b);
      kxl.datBat(goi.trangThai() === 'dang-dung');
      if (!gonBat() && hetGon >= 0) { hetGon = 0; uMat.uT.value = 1e6; } // capNhat kế tiếp dọn gợn
      nc.yeuCauVe();
    },
    huyTha,
    xongNgay,
    dangTha: () => tha !== null,
    xCoc: (i) => viTriCoc[i],
    banKinhTrong: R_TRONG,
    matCoc(i, ra) {
      g.updateMatrixWorld(true);
      return g.localToWorld(ra.set(viTriCoc[i] ?? 0, MAT_THOANG, 0));
    },
    tha(i, ket, nhomDa, khiCham, o = { dayVat: 0.86, daDich: new THREE.Vector3(), daDung: false }) {
      xongNgay(); // B-10: cú trước (nếu có) về ngay vị trí cuối
      g.updateMatrixWorld(true);
      const xLoc = viTriCoc[i] ?? 0;
      const ti = g.getWorldScale(vC).y;
      const dayDa = o.dayVat * TI_LE_DA / Math.max(ti, 1e-6); // đáy đá dưới tâm, quy về toạ độ cục bộ của nhóm
      const cao = MAT_THOANG - DAY_TRONG;
      const nua = Math.min(dayDa, cao * 0.45); // nửa chiều cao đá dùng cho ánh xạ (đá quá to vẫn nằm trong cột)
      // Vật lý tính với bán kính chuẩn hoá (kẹp 0,03–0,15); ánh xạ ngược từng khúc để phần ngập ở mặt thoáng và chỗ
      // chạm đáy đúng với cỡ đá thật: |y| ≤ r → quanh mặt thoáng theo nua; r < y ≤ 1 − r → tuyến tính tới đáy.
      const r = Math.min(0.15, Math.max(0.03, nua / cao));
      const q = moPhongTha({
        ket, banKinh: r, y0: 0, v0: 0.15,
        tyTrongLong: o.tyTrongLong ?? soCoc[i] ?? null,
        chenh: o.chenh ?? null,
        hat: o.hat ?? ((i + 1) * 7919 + (ket === 'chim' ? 1 : ket === 'noi' ? 2 : 3)),
      });
      const yCuc = (y: number) => (y <= r
        ? MAT_THOANG - (y / r) * nua
        : MAT_THOANG - nua - ((y - r) / (1 - 2 * r)) * (cao - 2 * nua));
      const yMat = MAT_THOANG; // tâm đá lúc nhíp mở (y vật lý 0: nửa đá ngập, mũi nhíp ngang mặt thoáng)
      const yChamMat = MAT_THOANG + nua; // đáy đá vừa chạm mặt
      const yTren = COC_CAO + nua + 0.12;
      const cuoi = g.localToWorld(new THREE.Vector3(xLoc, yCuc(q.cuoi), 0));
      const tren = g.localToWorld(vA.set(xLoc, yTren, 0)).clone();
      let daCham = false, daChamDay = false, daMo = false, daTroi = false, vTruoc = 0;
      // Gợn (Cao, Vừa): biên độ theo cỡ đá; lúc chạm mặt, lúc nhíp mở (nhẹ), lúc đá nổi trồi lên (nhẹ).
      const aGon = GON.bienDo * kep(nua / 0.1, 0.6, 1.4);
      const cham = () => { if (!daCham) { daCham = true; themGon(xLoc, 0, aGon); khiCham?.(); } };
      // Khúc xạ: đá này vào lượt RT; chiết suất của lọ (null → minh hoạ).
      kxl.datDa(nhomDa);
      kxl.datChietSuat(ksCoc[i] ?? null);
      nc.yeuCauVe();
      nc.yeuCauBong();
      if (o.daDung) return Promise.resolve(false);
      const datCuoi = () => {
        nhomDa.position.copy(cuoi);
        nhomDa.scale.setScalar(TI_LE_DA);
        nhomDa.rotation.z = 0;
        o.daDich.copy(cuoi);
        nhip.nhom.visible = false;
      };
      if (nc.giam.matches) {
        datCuoi();
        cham();
        return Promise.resolve(true);
      }
      const dau = nhomDa.position.clone();
      const s0 = nhomDa.scale.x;
      const bd = performance.now();
      // Nhíp: mũi kẹp ngang tâm đá, khớp ở trên.
      nhip.datKep(nua * 0.9);
      nhip.datMo(0);
      const caoMui = nhip.caoMui();
      const tMo = MS_TOI + MS_HA, tTha = tMo + MS_MO;
      nc.giuVe('tha-chat-long', true);
      return new Promise<boolean>((xong) => {
        const ketThuc = () => {
          if (!tha) return;
          cancelAnimationFrame(tha.raf);
          tha = null;
          datCuoi();
          cham();
          nc.giuVe('tha-chat-long', false);
          nc.yeuCauVe();
          nc.yeuCauBong();
          xong(true);
        };
        /** Nhíp theo tâm đá (toạ độ cục bộ của dãy lọ): mũi ngang tâm, rut = đã rút lên bao nhiêu. */
        const datNhip = (x: number, yTamCuc: number, z: number, mo: number, rut: number) => {
          nhip.nhom.visible = true;
          nhip.nhom.position.set(x, yTamCuc + caoMui + rut, z);
          nhip.datMo(mo);
        };
        const buoc = (tg: number) => {
          if (!tha) return;
          const tMs = tg - bd;
          if (tMs < MS_TOI) {
            // Nhíp kẹp đá từ chỗ chờ tới trên miệng lọ, thu nhỏ về tỉ lệ trong lọ.
            const p = eOut(tMs / MS_TOI);
            nhomDa.position.lerpVectors(dau, tren, p);
            nhomDa.scale.setScalar(s0 + (TI_LE_DA - s0) * p);
            g.worldToLocal(vB.copy(nhomDa.position));
            datNhip(vB.x, vB.y, vB.z, 0, 0);
          } else if (tMs < tMo) {
            // Hạ chậm qua miệng lọ tới mặt chất lỏng (đúng bài: hạ tới mặt rồi mới thả).
            const p = eInOut((tMs - MS_TOI) / MS_HA);
            const yL = yTren + (yMat - yTren) * p;
            nhomDa.scale.setScalar(TI_LE_DA);
            nhomDa.position.copy(g.localToWorld(vB.set(xLoc, yL, 0)));
            datNhip(xLoc, yL, 0, 0, 0);
            if (yL <= yChamMat) cham();
          } else if (tMs < tTha) {
            // Mở nhíp, đá còn đứng ở mặt chất lỏng.
            nhomDa.position.copy(g.localToWorld(vB.set(xLoc, yMat, 0)));
            datNhip(xLoc, yMat, 0, (tMs - tMo) / MS_MO, 0);
            cham();
          } else {
            const t = (tMs - tTha) / 1000;
            q.mau(t, st);
            if (!daMo) { daMo = true; themGon(xLoc, 0, aGon * 0.4); }
            if (ket === 'noi' && !daTroi && vTruoc > 0 && st.v <= 0 && t > 0.05) { daTroi = true; themGon(xLoc, 0, aGon * 0.5); }
            vTruoc = st.v;
            const yL = yCuc(st.y);
            nhomDa.position.copy(g.localToWorld(vB.set(xLoc, yL, 0)));
            nhomDa.rotation.z = st.goc;
            if (!daChamDay && q.tChamDay != null && t >= q.tChamDay) {
              daChamDay = true;
              o.khiChamDay?.(q.vChamDay);
            }
            // Nhíp rút thẳng lên rồi ẩn.
            const pr = (tMs - tTha) / MS_RUT;
            if (pr < 1) datNhip(xLoc, yMat, 0, 1, eOut(pr) * 0.9);
            else nhip.nhom.visible = false;
            if (st.xong && pr >= 1) { ketThuc(); return; }
          }
          nc.yeuCauVe();
          tha!.raf = requestAnimationFrame(buoc);
        };
        tha = { raf: requestAnimationFrame(buoc), xong, ketThuc, da: nhomDa };
      });
    },
  };
}

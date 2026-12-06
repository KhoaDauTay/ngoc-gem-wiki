// Bố cục bàn theo chế độ tập trung (v15-chot.md mục 1.1): điểm đặt máy quay cho từng dụng cụ, tư thế nghỉ của dụng
// cụ ở hai cánh (không vật nào nằm sau mẫu theo hướng máy quay, không chen vào hình chiếu của mẫu), tư thế dùng ở
// giữa bàn (như V14), tư thế cất ngoài khung hình khi đang dùng dụng cụ khác.
// Đơn vị: 1 ≈ 10 cm. Mẫu nằm ở gốc (0; 0,78; 0) khi nghỉ.
import * as THREE from 'three';
import type { MaDungCu } from '../hop-dong';

export type CheDoMay = MaDungCu | 'nghi';

/** Máy quay theo chế độ: x, y, z, fov. Kính lúp tính riêng (LUP_LECH, fov chia cho độ phóng). */
export const VI_TRI_CAMERA: Record<CheDoMay, [number, number, number, number]> = {
  nghi: [0, 2.5, 5.6, 34],
  'khuc-xa-ke': [0.4, 2.5, 3.9, 34],
  // Kính phân cực: nhìn từ trên qua tấm phân tích, chếch về phía người xem để thấy cả hai tấm, mặt vương miện của viên
  // đá và trường tối quanh đá. Đợt "hình trong dụng cụ" (#4): cảnh 3D chỉ một vành (thị kính SVG không mở chồng). Bản
  // (0; 5,8; 2,1; 28°) cho vành tấm trên 91% cạnh ngắn khung (chạm mép, như nhìn qua ống). Lùi xa ≈ 2,6 lần, chếch 20°
  // (23° lùi xa thì tia tới mép gờ xa cắt tấm trên ở r 0,82, qua vành vân), góc hẹp: vành tấm trên (r = 1) ≈ 73% cạnh
  // ngắn, đá (TI_LE_PHAN_CUC) ≈ 31%, còn trường tối quanh đá và nền ngoài vành; xa thì bớt phối cảnh (đá/vành ≈ 0,42).
  // Mọi tia từ máy quay tới đá cắt tấm trên ở r < 0,8: đá luôn được nhìn QUA tấm phân tích. bo-cuc.test.ts kiểm cả hai
  // tỉ lệ ở 16:10, 4:3 và điện thoại dọc (khopRong lùi theo RONG_CAN).
  'phan-cuc': [0, 14.0, 4.75, 12.0],
  'luong-sac': [1.9, 1.9, 3.6, 32],
  'chat-long': [0, 2.6, 7.4, 34],
  uv: [0.6, 2.2, 4.4, 32],
  'kinh-lup': [0, 2.35, 2.2, 34],
};
/** Tên theo hợp đồng V15 (cùng bảng). */
export const DIEM_MAY = VI_TRI_CAMERA;

/**
 * Nửa bề ngang (đơn vị cảnh, tại điểm nhìn) phải thấy được ở mỗi chế độ. Khung hẹp (điện thoại dọc) thì máy quay lùi
 * ra theo hướng nhìn cho đủ bề ngang này. Chất lỏng tính theo số cốc (rongChatLong).
 */
export const RONG_CAN: Record<CheDoMay, number> = {
  nghi: 2.4,
  'khuc-xa-ke': 1.45,
  'phan-cuc': 1.45,
  'luong-sac': 1.15,
  'chat-long': 2.9,
  uv: 1.15,
  'kinh-lup': 0,
};

/**
 * Khung dọc (tỉ lệ < KHUNG_DOC.tiLe, 3D-Đ4): bề ngang cần thấy ở toàn bàn. 2,4 cắt mất khoảng 40% khúc xạ kế và khay
 * chất lỏng ở hai cánh; 2,75 cho mọi dụng cụ nghỉ hiện ≥ 70% bề ngang (hộp bao) mà đá vẫn rộng ≥ 22% khung
 * (bo-cuc.test.ts). Cao hơn nữa thì đá nhỏ lại. Khung ngang giữ RONG_CAN.
 */
export const RONG_CAN_DOC: Partial<Record<CheDoMay, number>> = {
  nghi: 2.75,
};

/** Bề ngang cần thấy của chế độ ma ở khung tỉ lệ aspect. */
export function rongCan(ma: CheDoMay, aspect: number) {
  const doc = aspect < KHUNG_DOC.tiLe ? RONG_CAN_DOC[ma] : undefined;
  return doc ?? RONG_CAN[ma] ?? RONG_CAN.nghi;
}

/**
 * Lùi pos theo hướng nhìn (ghi đè pos) nếu khung tỉ lệ aspect (rộng/cao), góc nhìn dọc fov (độ) không đủ rộng để thấy
 * nửa bề ngang rongCan tại diemNhin. Hàm thuần, dùng chung cho may-quay.ts và test.
 */
export function khopRong(pos: THREE.Vector3, diemNhin: THREE.Vector3, fov: number, aspect: number, rongCan: number) {
  if (rongCan <= 0) return pos;
  const tanNua = Math.tan((fov * Math.PI) / 360);
  const kc = pos.distanceTo(diemNhin);
  const can = rongCan / (aspect * tanNua);
  if (kc >= can || kc < 1e-6) return pos;
  return pos.sub(diemNhin).multiplyScalar(can / kc).add(diemNhin);
}

/** Mép sau của mặt bàn (z): ban-go.ts MEP_TRUOC − SAU (5 − 18). Đường này là chân trời của bàn trên khung hình. */
export const MEP_SAU_BAN = -13;

/**
 * Khung dọc (3D-Đ4, v2): ở điện thoại dọc, khopRong lùi máy quay xa nên khoảng 1/3 trên của khung là tường tối sau mép
 * bàn. Dưới tỉ lệ `tiLe`: nâng máy quay quanh điểm nhìn (nhìn xuống dốc hơn `haMin`–`haMax` độ, dốc nhất từ tỉ lệ
 * `tiLeHaMax` trở xuống), rồi phần chân trời còn thấp hơn `chanTroi` (phần chiều cao tính từ mép trên) thì may-quay.ts
 * dời ảnh lên bằng setViewOffset. Khung ngang (≥ tiLe) không đổi gì.
 */
export const KHUNG_DOC = {
  tiLe: 0.9,
  haMin: 6,
  haMax: 10,
  tiLeHaMax: 0.6,
  /** Chân trời bàn đặt ở phần này tính từ mép trên (đích 12–15%). */
  chanTroi: 0.135,
  /** Góc ngẩng (độ, nhìn xuống) không vượt: chế độ đã nhìn từ trên (kính phân cực) thì giữ nguyên. */
  ngangMax: 60,
} as const;

/** Số độ hạ góc ngẩng ở khung tỉ lệ aspect (0 ở khung ngang). */
export function haDoc(aspect: number) {
  const { tiLe, haMin, haMax, tiLeHaMax } = KHUNG_DOC;
  if (!(aspect < tiLe)) return 0;
  const t = Math.min(1, Math.max(0, (tiLe - aspect) / (tiLe - tiLeHaMax)));
  return haMin + (haMax - haMin) * t;
}

/**
 * Phần chiều cao khung (tính từ mép trên, 0–1) mà mép sau bàn hiện ra, với máy quay ở pos nhìn nhin, góc nhìn dọc fov
 * (độ), chưa dời tâm. Âm: chân trời ở trên mép khung (không thấy tường). null: mép sau ở sau máy quay.
 */
export function chanTroiBan(pos: THREE.Vector3, nhin: THREE.Vector3, fov: number): number | null {
  const fx = nhin.x - pos.x, fy = nhin.y - pos.y, fz = nhin.z - pos.z;
  const fl = Math.hypot(fx, fy, fz);
  if (fl < 1e-6 || Math.abs(fz) < 1e-6) return null;
  // Điểm trên mép sau nằm trong mặt phẳng đứng chứa hướng nhìn (cột giữa khung).
  const k = (MEP_SAU_BAN - pos.z) / fz;
  if (!(k > 0)) return null;
  const px = fx * k, py = -pos.y, pz = MEP_SAU_BAN - pos.z;
  const sau = (px * fx + py * fy + pz * fz) / fl;
  if (sau <= 1e-6) return null;
  // Trục lên của máy quay (không nghiêng): u = (r × f) với r = f × (0, 1, 0).
  const rx = -fz, rz = fx; // f × y (bỏ hệ số, chỉ cần hướng)
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy; // r × f, r = (rx, 0, rz)
  const ul = Math.hypot(ux, uy, uz);
  if (ul < 1e-9) return null;
  const len = (px * ux + py * uy + pz * uz) / ul;
  const y = len / sau / Math.tan((fov * Math.PI) / 360);
  return (1 - y) / 2;
}

/**
 * Khung dọc: nâng pos quanh nhin (ghi đè pos; giữ khoảng cách nên bề ngang thấy được không đổi) tới khi chân trời bàn
 * về KHUNG_DOC.chanTroi, nhiều nhất haDoc(aspect) độ; trả phần chiều cao còn phải dời ảnh lên (≥ 0; 0 ở khung ngang
 * hay khi chân trời đã đủ cao). Gọi sau khopRong.
 */
export function khungDoc(pos: THREE.Vector3, nhin: THREE.Vector3, fov: number, aspect: number): number {
  const ha = haDoc(aspect);
  if (ha <= 0) return 0;
  const dich = KHUNG_DOC.chanTroi;
  const f0 = chanTroiBan(pos, nhin, fov);
  if (f0 == null || f0 <= dich) return 0;
  const vx = pos.x - nhin.x, vy = pos.y - nhin.y, vz = pos.z - nhin.z;
  const ngang = Math.hypot(vx, vz), kc = Math.hypot(vx, vy, vz);
  if (ngang < 1e-6 || kc < 1e-6) return 0;
  const e = Math.atan2(vy, ngang);
  const eMax = Math.max(e, (KHUNG_DOC.ngangMax * Math.PI) / 180);
  const dat = (g: number) => {
    const n2 = Math.cos(g) * kc;
    pos.set(nhin.x + (vx / ngang) * n2, nhin.y + Math.sin(g) * kc, nhin.z + (vz / ngang) * n2);
    return chanTroiBan(pos, nhin, fov);
  };
  // Nâng hết mức mà chân trời vẫn thấp hơn đích: giữ góc đó, phần còn lại dời ảnh. Không thì tìm góc vừa đủ.
  const e2 = Math.min(eMax, e + (ha * Math.PI) / 180);
  const f2 = dat(e2);
  if (f2 == null) {
    dat(e);
    return Math.max(0, f0 - dich);
  }
  if (f2 >= dich) return f2 - dich;
  let a = e, b = e2;
  for (let i = 0; i < 24; i++) {
    const g = (a + b) / 2;
    const f = dat(g);
    if (f != null && f > dich) a = g;
    else b = g;
  }
  dat(b);
  return 0;
}

export const rongChatLong = (soCoc: number) => (Math.max(1, soCoc) - 1) * 0.575 + 0.65;

/** Kính phân cực: tỉ lệ đá rời trên đĩa mẫu (vành đĩa bán kính 0,62; brilliant bán kính 1 → 0,45 nằm gọn trong vành). */
export const TI_LE_PHAN_CUC = 0.45;

/**
 * Ghé mắt vào thị kính khúc xạ kế (kế hoạch 3.4): máy quay tiến tới chén mắt, nhìn dọc trục ống. Toạ độ cục bộ của
 * khúc xạ kế (tư thế dùng ở gốc, tỉ lệ 1, ry 0 nên trùng toạ độ thế giới). Khớp CHEN_MAT, GOC_ONG của
 * dung-cu/khuc-xa-ke.ts (chưa export: đổi mô hình thì đổi cả ở đây).
 */
export const GHE_MAT = {
  chenMat: [1.47, 0.86, 0.16] as [number, number, number],
  gocOng: -0.96,
  /** Mắt lùi sau chén mắt chừng này theo trục ống (chén bán kính 0,16 phủ kín khung fov 34). */
  lui: 0.42,
  /** Điểm nhìn: vào trong ống chừng này. */
  vao: 0.6,
  fov: 34,
  /** Thị kính (SVG/GL) hiện dần sau khi máy quay tới chén mắt. */
  msHien: 200,
} as const;

/**
 * Mở kính lúp có hoạt cảnh (kế hoạch 3.3): kính bay từ chỗ nghỉ lên đứng chắn trên đường đi của máy quay (mặt thấu
 * kính quay về phía máy quay), máy quay xuất phát trễ một chút rồi chui qua thấu kính; qua rồi thì mô hình ẩn và
 * khung tròn của thị kính (lớp HTML, A9) co về đúng cỡ. Chỉ lần đầu chọn trong mẫu (lần lặp 150 ms: không bay).
 * Giảm chuyển động: không bay, cắt cảnh như cũ.
 */
export const LUP_MO = {
  /** Kính bay tới chỗ chắn trong chừng này (ms), cùng nhịp vành mở (A4, 300 ms). */
  msBay: 300,
  /** Máy quay xuất phát trễ (ms) để kính tới trước. */
  treMay: 150,
  /** Thấu kính đứng ở phần này của quãng máy quay đi (0 = chỗ máy quay bắt đầu, 1 = chỗ dừng). */
  phanQuang: 0.8,
  /** Quãng đi ngắn hơn chừng này thì không bay (máy quay gần như đứng yên). */
  quangMin: 0.4,
  /** Tâm thấu kính và pháp tuyến mặt kính trong hệ của mô hình (khớp dung-cu/kinh-lup.ts: tam, nghieng −0,42). */
  tamKinh: [0.36, 0.2, 0.02] as [number, number, number],
  nghieng: -0.42,
} as const;

const _n = new THREE.Vector3();
const _w = new THREE.Vector3();
const _c = new THREE.Vector3();
/**
 * Tư thế của mô hình kính lúp khi chắn đường máy quay: tâm thấu kính ở phần LUP_MO.phanQuang của quãng tuMay → toiMay,
 * pháp tuyến mặt kính hướng về chỗ máy quay xuất phát (máy quay đi xuyên đúng tâm kính). s: tỉ lệ mô hình. Ghi vào
 * raPos (gốc nhóm) và raQ (quaternion nhóm). Không cấp phát.
 */
export function tuTheKinhChan(tuMay: THREE.Vector3, toiMay: THREE.Vector3, s: number, raPos: THREE.Vector3, raQ: THREE.Quaternion) {
  _n.set(0, -Math.sin(LUP_MO.nghieng), Math.cos(LUP_MO.nghieng)); // pháp tuyến mặt kính trong hệ mô hình
  _w.subVectors(tuMay, toiMay).normalize();
  raQ.setFromUnitVectors(_n, _w);
  raPos.copy(tuMay).lerp(toiMay, LUP_MO.phanQuang);
  raPos.sub(_c.set(...LUP_MO.tamKinh).multiplyScalar(s).applyQuaternion(raQ));
  return raPos;
}
/** Phần thời gian (0–1) của lần chuyển máy quay (easeOutCubic) lúc máy quay qua mặt kính. */
export const pQuaKinh = () => 1 - Math.cbrt(1 - LUP_MO.phanQuang);

/**
 * Kính lưỡng sắc áp sát (kế hoạch 3.6): lỗ vào cách mặt đá chừng này (đơn vị cảnh; 1 ≈ 10 cm → 5 mm), trục ống nằm
 * ngang nhắm vào tâm đá theo hướng HUONG_LS (góc quay quanh trục đứng, cùng góc tư thế dùng cũ). Lỗ vào ở x cục bộ
 * DAU_VAO_LS (−0,6), trục ống cao 0,1 trên gốc mô hình (dung-cu/luong-sac.ts).
 */
export const KHE_LS = 0.05;
export const HUONG_LS = -0.32;
const DAU_LS = 0.6, TRUC_LS = 0.1;
/** Tâm đá thấp hơn gốc nhóm đá chừng này × tỉ lệ (giữa mặt bàn 0,33 và chóp đáy −0,89 của brilliant ≈ −0,28). */
const TAM_DA_DUOI = 0.22;
/**
 * Tư thế dùng của kính lưỡng sắc theo chỗ và cỡ thật của mẫu: lỗ vào cách mặt ngoài của đá KHE_LS. banKinh = bán kính
 * ngang lớn nhất của mẫu (đã nhân tỉ lệ, gồm cả chấu nhẫn nếu có).
 */
export function tuTheLuongSac(tamNhom: THREE.Vector3, tiLe: number, banKinh: number, ra: { x: number; y: number; z: number; s: number; ry: number }) {
  const ry = HUONG_LS;
  const ux = Math.cos(ry), uz = -Math.sin(ry); // hướng từ đá ra phía kính (ngược trục ống)
  const kc = banKinh + KHE_LS + DAU_LS;
  ra.x = tamNhom.x + ux * kc;
  ra.z = tamNhom.z + uz * kc;
  ra.y = tamNhom.y - TAM_DA_DUOI * tiLe - TRUC_LS;
  ra.s = 1;
  ra.ry = ry;
  return ra;
}

/**
 * Chỗ đặt nhíp khi không kẹp đá (kế hoạch 3.7): nằm trên mép trước của khay chất lỏng (khay sâu 1,05, lọ bán kính
 * 0,4 ở z = 0), giữa dãy lọ, mũi chĩa sang phải. Toạ độ cục bộ của nhóm chất lỏng: dung-cu/chat-long.ts đặt
 * nhip.nhom ở đây (rotation Euler XYZ) khi đang dùng mà chưa thả và sau khi thả xong.
 * Gốc nhíp ở khớp, càng chĩa −y, mở theo x (dung-cu/nhip.ts): quay z +90° cho mũi chĩa +x, rồi x +90° cho hai càng
 * mở theo z (nằm dẹt trên khay, không dựng đứng).
 */
export const NHIP_NGHI = { x: -0.46, y: 0.075, z: 0.47, rx: Math.PI / 2, ry: 0, rz: Math.PI / 2 } as const;

/**
 * Đèn nhấn (kế hoạch hiệu ứng 3D, 3.1): SpotLight hẹp không đổ bóng, luôn trong cảnh (số đèn không đổi → không biên
 * dịch lại), cường độ lerp 0 → CUONG × hệ số của chế độ khi dụng cụ vào giữa bàn. Ánh 4500 K. Kính phân cực 0: đèn
 * rọi từ trên làm sáng đá giữa hai kính bắt chéo, phá trường tối. Đèn UV: tắt khi UV bật (tap-trung.datToi).
 * Vị trí: trên-phải-trước (đèn bàn ở trên-trái), để vùng dụng cụ sáng hơn vùng bàn quanh nó (đích ≥ 1,5 lần).
 */
export const DEN_NHAN = {
  mau: '#ffdbba',
  cuong: 70,
  xa: 14,
  suyGiam: 1.6,
  penumbra: 0.55,
  viTri: [1.2, 5.2, 3.4] as [number, number, number],
  /** Góc nón (rad) kẹp trong khoảng này; tính từ bán kính vùng cần rọi. */
  gocMin: 0.16,
  gocMax: 0.55,
  /** Hằng tốc (1/s): ≈ 400 ms tới 95%, cùng nhịp dụng cụ vào giữa (MS_VAO). */
  toc: 7.5,
} as const;
export const HE_SO_NHAN: Record<MaDungCu, number> = {
  'khuc-xa-ke': 1,
  'phan-cuc': 0,
  'luong-sac': 1,
  'chat-long': 1,
  uv: 1,
  'kinh-lup': 0.6,
};

/**
 * Kính lúp (#16): máy quay ĐỨNG YÊN cách tâm viên đá LUP_LECH (nhìn chếch 30° từ trên); phóng = hẹp góc nhìn
 * (tan(fov/2) chia cho độ phóng), không tiến máy quay vào đá. Bản cũ để đá (tỉ lệ 0,72) chiếm 92% nửa khung ngay ở 1×
 * nên 2,5× chỉ còn thấy phần giữa khối (như máy quay chui vào đá); điện thoại dọc thì cắt cả ở 1×.
 * Bây giờ tỉ lệ đá tính theo bán kính thật của mẫu (tiLeLup): ở LUP_PHONG_MAX bán kính đá = LUP_LAP × nửa cạnh ngắn
 * khung (vòng thị kính trong suốt tới 88% nửa cạnh ngắn: đá nằm trọn trong vòng). Góc nhìn tính theo cạnh ngắn
 * (fovLup): khung dọc mở rộng góc dọc cho bề ngang vẫn đủ.
 */
export const LUP_LECH = new THREE.Vector3(0, 2.0, 3.4);
/** Góc nhìn ở 1× theo cạnh ngắn của khung (độ). */
export const LUP_FOV = 34;
/** Độ phóng lớn nhất của núm (ban-tham-dinh.ts: thanh 1–2,5). */
export const LUP_PHONG_MAX = 2.5;
/** Ở phóng lớn nhất, bán kính đá chiếm phần này của nửa cạnh ngắn khung (vòng thị kính trong suốt tới 0,88). */
export const LUP_LAP = 0.84;
/** Núm lấy nét dời đá theo trục nhìn tối đa chừng này mỗi phía (z = 0 hoặc 100), cho tỉ lệ đá 0,72 (nhân theo tỉ lệ thật). */
export const LUP_DOI_NET = 0.12;
/** Góc nhìn dọc (độ) của kính lúp ở độ phóng phong, khung tỉ lệ aspect (rộng/cao). Phóng thật: tan(fov/2) / phong. */
export function fovLup(phong: number, aspect: number) {
  const t = Math.tan((LUP_FOV * Math.PI) / 360) / (Math.max(1, phong) * Math.min(1, Math.max(0.05, aspect)));
  return (Math.atan(t) * 360) / Math.PI;
}
/**
 * Tỉ lệ nhóm đá ở kính lúp cho mẫu bán kính banKinh (toạ độ khối: lớn nhất của bán kính ngang, đỉnh, đáy). Ở
 * LUP_PHONG_MAX đá chiếm đúng LUP_LAP nửa cạnh ngắn khung, mọi tỉ lệ khung.
 */
export function tiLeLup(banKinh: number) {
  const nuaNgan1 = LUP_LECH.length() * Math.tan((LUP_FOV * Math.PI) / 360); // nửa cạnh ngắn ở 1×, tại tâm đá
  return (LUP_LAP * nuaNgan1) / (LUP_PHONG_MAX * Math.max(0.3, banKinh));
}

export type TuThe = { v: THREE.Vector3; s: number; ry: number };
export const tuThe = (p: [number, number, number], s: number, ry: number): TuThe => ({ v: new THREE.Vector3(...p), s, ry });

/**
 * Chỗ nghỉ ở toàn bàn. ben: cánh trái (−1) hay phải (1); mep: mép trong của dụng cụ cách trục giữa bàn chừng này
 * (x tính từ hộp bao thật của mô hình, nên P3 đổi mô hình thì chỗ nghỉ tự dời theo).
 * Không chỗ nào ở sau mẫu (|x| nhỏ, z âm): cánh trái có khúc xạ kế, lưỡng sắc (trước-trái), dãy lọ chất lỏng (góc
 * sau-trái); cánh phải có kính phân cực, đèn UV (trước-phải), kính lúp (góc sau-phải).
 */
export type ONghi = { ben: -1 | 1; y: number; z: number; s: number; ry: number; mep: number };
export const O_NGHI: Record<MaDungCu, ONghi> = {
  'khuc-xa-ke': { ben: -1, y: 0, z: -0.55, s: 0.6, ry: 0.35, mep: 1.3 },
  'luong-sac': { ben: -1, y: 0.1, z: 0.95, s: 0.8, ry: 0.5, mep: 1.15 },
  'chat-long': { ben: -1, y: 0, z: -2.4, s: 0.42, ry: 0.2, mep: 1.2 },
  'phan-cuc': { ben: 1, y: 0, z: -0.65, s: 0.5, ry: -0.35, mep: 1.3 },
  uv: { ben: 1, y: 0.15, z: 0.95, s: 0.8, ry: -0.4, mep: 1.15 },
  'kinh-lup': { ben: 1, y: 0, z: -2.2, s: 1, ry: -0.3, mep: 1.3 },
};

/** Tư thế dùng (giữa bàn, như V14). null = không có tư thế dùng: kính lúp ẩn mô hình, máy quay nhìn qua nó. */
export const TU_THE_DUNG: Record<MaDungCu, TuThe | null> = {
  'khuc-xa-ke': tuThe([0, 0, 0], 1, 0),
  'phan-cuc': tuThe([0, 0, 0], 1, 0),
  'luong-sac': tuThe([1.35, 1.0, 0.45], 1, -0.32),
  uv: tuThe([0, 2.05, 0.15], 1, 0),
  'chat-long': tuThe([0, 0, 0], 1, 0),
  'kinh-lup': null,
};

/** Tư thế cất: lùi ngang ra khỏi mọi khung hình (|x| = X_CAT), rồi ẩn hẳn. */
export const X_CAT = 9;

/** Thời lượng (ms): máy quay và đá; dụng cụ vào giữa bàn theo đường cung; lần thứ hai trong cùng một mẫu. */
export const MS_CHUYEN = 450;
export const MS_VAO = 400;
export const MS_LAP = 150;
/** Độ nhấc của đường cung khi dụng cụ vào giữa bàn và khi về chỗ nghỉ. */
export const CUNG_VAO = 0.3;
export const CUNG_VE = 0.15;
/** Rê chuột trên dụng cụ ở toàn bàn: nhấc chừng này trong 150 ms. */
export const NHAC_RE = 0.03;

/** Giữ tên V14 cho chỗ cũ còn đọc (tư thế nghỉ thô, chưa tính hộp bao). */
export const VI_TRI: Partial<Record<MaDungCu, { nghi: TuThe; dung: TuThe }>> = Object.fromEntries(
  (Object.keys(O_NGHI) as MaDungCu[]).filter((m) => TU_THE_DUNG[m]).map((m) => {
    const o = O_NGHI[m];
    return [m, { nghi: tuThe([o.ben * (o.mep + 0.6), o.y, o.z], o.s, o.ry), dung: TU_THE_DUNG[m]! }];
  }),
);

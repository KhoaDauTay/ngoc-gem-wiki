// Khúc xạ giả cho viên đá ở bậc Vừa và Thấp (đợt hiệu ứng 3D, mục 3.2). Thay transmission của MeshPhysicalMaterial
// (một render target mỗi khung) bằng một bản vá shader trên chính vật liệu đá: không RT, không draw call thêm.
//
// Cách tính (không gian cục bộ của đá, một điểm ảnh):
//   1. Tia nhìn khúc xạ vào đá ở mặt giác (refract, 1/ior).
//   2. Đá giác lồi: lấy các mặt phẳng giác thật của khối (matPhangLoi, đọc từ hinh.ts), tìm mặt tia gặp đầu tiên
//      (t nhỏ nhất). Tia ló được (không phản xạ toàn phần) thì cộng phần ló theo Fresnel, phần còn lại phản xạ tiếp;
//      tối đa uKxgNay lần (Vừa 3, Thấp 2). Hết lượt mà vẫn phản xạ toàn phần thì phần còn lại là tối: chính là chỗ
//      "tắt sáng" làm ra hoa văn giác (kim cương ít cửa sổ, thạch anh có cửa sổ ở giữa). Thấp bù phần còn lại bằng
//      một lần đọc môi trường theo hướng phản xạ cuối (KXG_BU_THAP), kẻo nửa dưới đá đen kịt.
//   3. Ánh sáng tia ló "thấy" = lều sáng (trần sáng, dưới tối) + môi trường PMREM nén đỉnh: cùng mô hình với khúc xạ
//      BVH bậc Cao (khuc-xa-bvh.ts, lePhong), để ruby ba bậc cùng tông.
//   4. Hấp thụ Beer–Lambert theo quãng tia trong đá (bậc Thấp: bỏ quãng, nhuộm một mức cố định).
//   Khối không lồi hay mặt cong (khối thô, cabochon trong mờ): tia đi thẳng qua một bản dày đều (kiểu chung).
// Mọi uniform khai báo sẵn: bật/tắt (chế độ phân cực, UV), đổi bậc Vừa ↔ Thấp không biên dịch lại.
// Soi kính lúp (#18, docs/3d/hinh-trong-dung-cu/kinh-lup.md Đ4, Đ6): uKxgTruong đổi nền sau đá (trường tối: ánh sáng
// xuyên qua còn TRUONG_TOI; trường sáng: tia ló xuống thấy đĩa đèn sáng đều), uKxgMo nhoè môi trường (lệch nét, bậc Vừa).
import * as THREE from 'three';
import type { DaSac3D } from '../hop-dong';
import { mauTheoHuongNhin } from '../hieu-ung/cong-thuc.ts';
import { HE_SO_NHAN_DOI } from './lop-bao-the.ts';

/**
 * Nhân đôi cạnh giác đáy do lưỡng chiết (quyết định 4; bậc Cao, BVH, chỉ khi đứng yên): tia thứ hai đi với chiết suất
 * ior + lệch, hai tia trọng số 0,5. Chỉ khi bài ghi nhân đôi (nhanDoi: có số luongChiet và chữ "nhân đôi") — không tự
 * đặt ngưỡng. ior của bài là mép thấp nên cặp chiết suất là (ior, ior + Δ), không cần dấu quang tính. Cùng hệ số phóng
 * đại HE_SO_NHAN_DOI với bản sao bao thể (quy ước trình bày, quyết định 8). Trả 0 = không nhân đôi.
 */
export function lechNhanDoiBvh(q: { nhanDoi?: boolean | null; luongChiet?: number | null }): number {
  const d = q.luongChiet;
  if (!q.nhanDoi || d == null || !Number.isFinite(d) || d <= 0) return 0;
  return d * HE_SO_NHAN_DOI;
}

/**
 * Chiết suất dùng để VẼ khi bài không ghi chiết suất (đá đục, đá hữu cơ…): quy ước trình bày (quyết định 8),
 * không phải số đo, không vào sổ, không dùng cho khúc xạ kế. Gần chiết suất thuỷ tinh thường để phản chiếu trung tính.
 */
export const IOR_VE_KHI_THIEU = 1.55;
/** Số mặt phẳng giác tối đa đưa vào shader (brilliant 57 giác + 16 mặt gờ = 73; giác tròn Kho 16 cạnh ≈ 81). */
export const KXG_TOI_DA = 96;
/** Lều sáng dịu theo environmentIntensity; mức "bình thường" của bàn (moi-truong.ts CUONG_DO_MT.ban). */
const MT_CHUAN = 0.95;
/** Nhân sáng môi trường (giống khúc xạ BVH). */
const HE_SANG = 2.2;
/** Quãng tối thiểu (tia sát gờ vẫn nhuốm màu) và cự ly hấp thụ (đơn vị cục bộ, đường kính đá ≈ 2), như BVH. */
const QUANG_MIN = 0.6;
export const CU_LY_KXG = 2.4;
/** Trường tối khi soi lúp: phần ánh sáng xuyên đá còn lại (nền sau đá gần đen). Quy ước trình bày. */
export const TRUONG_TOI = 0.15;
/** Trường sáng: độ sáng đĩa đèn sau đá (tia ló xuống thấy). Quy ước trình bày. */
export const TRUONG_SANG = 0.9;
/** Mã trường cho uniform: 0 không soi lúp, 1 trường tối, 2 trường sáng. */
export const maTruong = (t: 'sang' | 'toi' | null | undefined) => (t === 'toi' ? 1 : t === 'sang' ? 2 : 0);
/** Nhoè môi trường lớn nhất (roughness của môi trường PMREM) khi lệch nét hẳn (uMoDa = 1). Quy ước trình bày. */
export const MO_MT_TOI_DA = 0.6;
/**
 * Bậc Thấp chỉ nảy 2 lượt: phần năng lượng còn kẹt trong đá sau lượt 2 được bù bằng một lần đọc môi trường theo
 * hướng phản xạ cuối, nhân hệ số này (quy ước trình bày; < 1 để còn chút hoa văn tắt sáng). Vừa 3 lượt không bù.
 */
export const KXG_BU_THAP = 0.8;
/** Bản dày quy ước cho kiểu chung (khối thô, cabochon trong mờ). */
const DAY_CHUNG = 1.2;
/** Kênh lớn nhất của màu hấp thụ sau khi kéo sáng, và phần giữ lại của màu gốc (xem mauHapThu). */
const KENH_MAX = 0.92;
const GIU_GOC = 0.2;

/**
 * Màu hấp thụ (tuyến tính) từ màu nhận diện: kéo về kênh lớn nhất = KENH_MAX, giữ GIU_GOC độ sẫm gốc.
 * Ruby #B3203A: (0,45; 0,014; 0,042) → (0,83; 0,026; 0,078); goshenite gần trắng giữ gần trong.
 * Dùng chung cho khúc xạ BVH (bậc Cao) và khúc xạ giả (Vừa, Thấp).
 */
export function mauHapThu(hex: string): THREE.Color {
  const c = new THREE.Color(hex); // ColorManagement: giá trị tuyến tính
  const m = Math.max(c.r, c.g, c.b, 1e-4);
  const k = KENH_MAX / m;
  return new THREE.Color(
    c.r + (c.r * k - c.r) * (1 - GIU_GOC),
    c.g + (c.g * k - c.g) * (1 - GIU_GOC),
    c.b + (c.b * k - c.b) * (1 - GIU_GOC),
  );
}

/** Mặt phẳng giác của khối lồi: mỗi mặt (nx, ny, nz, w) với n hướng ra ngoài, n·x = w. Thứ tự: đáy, gờ, trên. */
export type MatPhang = { mat: Float32Array; soDay: number; soGo: number; soTong: number };

const DA_TINH = new WeakMap<THREE.BufferGeometry, MatPhang | null>();

/**
 * Mặt phẳng giác của khối (gom tam giác cùng mặt phẳng). null khi khối không lồi (khối thô, cụm tinh thể ghép),
 * có quá nhiều mặt (mặt cong) hoặc rỗng: shader dùng kiểu chung.
 */
export function matPhangLoi(hinh: THREE.BufferGeometry): MatPhang | null {
  if (DA_TINH.has(hinh)) return DA_TINH.get(hinh)!;
  const kq = tinhMatPhang(hinh);
  DA_TINH.set(hinh, kq);
  return kq;
}

function tinhMatPhang(hinh: THREE.BufferGeometry): MatPhang | null {
  const pos = hinh.getAttribute('position');
  if (!pos) return null;
  const idx = hinh.getIndex();
  const soTG = idx ? idx.count / 3 : pos.count / 3;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), n = new THREE.Vector3();
  const gom = new Map<string, { n: THREE.Vector3; w: number; s: number }>();
  for (let i = 0; i < soTG; i++) {
    const i0 = idx ? idx.getX(i * 3) : i * 3, i1 = idx ? idx.getX(i * 3 + 1) : i * 3 + 1, i2 = idx ? idx.getX(i * 3 + 2) : i * 3 + 2;
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
    n.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a));
    const s = n.length() / 2;
    if (s < 1e-7) continue;
    n.normalize();
    const w = (n.dot(a) + n.dot(b) + n.dot(c)) / 3;
    const k = `${Math.round(n.x * 1e3)},${Math.round(n.y * 1e3)},${Math.round(n.z * 1e3)},${Math.round(w * 1e3)}`;
    const g = gom.get(k);
    if (g) {
      g.n.addScaledVector(n, s);
      g.w += w * s;
      g.s += s;
    } else {
      gom.set(k, { n: n.clone().multiplyScalar(s), w: w * s, s });
    }
    if (gom.size > KXG_TOI_DA) return null;
  }
  if (gom.size < 4) return null;
  const mat = [...gom.values()].map((g) => ({ n: g.n.normalize(), w: g.w / g.s }));
  // Lồi: mọi đỉnh nằm phía trong (hoặc trên) mọi mặt.
  const cl = 2e-3;
  for (let i = 0; i < pos.count; i++) {
    a.fromBufferAttribute(pos, i);
    for (const m of mat) if (m.n.dot(a) > m.w + cl) return null;
  }
  const day = mat.filter((m) => m.n.y < -0.1);
  const go = mat.filter((m) => Math.abs(m.n.y) <= 0.1);
  const tren = mat.filter((m) => m.n.y > 0.1);
  const ds = [...day, ...go, ...tren];
  const f = new Float32Array(KXG_TOI_DA * 4);
  ds.forEach((m, i) => { f[i * 4] = m.n.x; f[i * 4 + 1] = m.n.y; f[i * 4 + 2] = m.n.z; f[i * 4 + 3] = m.w; });
  return { mat: f, soDay: day.length, soGo: go.length, soTong: ds.length };
}

// ---------- Đa sắc (3.6 "đá đổi màu khi xoay") ----------
// Màu hấp thụ theo hướng nhìn trong hệ trục tinh thể: đúng công thức mauTheoHuongNhin (cong-thuc.ts), áp lên màu
// hấp thụ của từng trục (mauHapThu của màu bài). Hệ trục tinh thể trong hệ của đá: a1 = (cos φ, 0, −sin φ),
// a2 = trục đứng, a3 (trục c) = (sin φ, 0, cos φ); φ = DaSac3D.phi (ngẫu nhiên theo ca). Đơn trục: X = Y = O, Z = E.
// Nhìn dọc trục c → màu O; nhìn vuông góc trục c → (O + E)/2 (ánh sáng không phân cực). Dùng chung cho khúc xạ giả
// (Vừa), khúc xạ BVH (Cao), lượt phân cực. Thấp: tắt (màu tĩnh). Uniform có sẵn: bật/tắt không biên dịch lại.

export const GLSL_DA_SAC = /* glsl */ `
uniform float uDs;
uniform float uDsTp;
uniform vec3 uDsX;
uniform vec3 uDsY;
uniform vec3 uDsZ;
uniform mat3 uDsTruc;
vec3 daSacHap( vec3 dVat, vec3 hapGoc ) {
  if ( uDs < 0.5 ) return hapGoc;
  vec3 v = uDsTruc * dVat;
  vec3 w = ( 1.0 - v * v / max( dot( v, v ), 1e-6 ) ) * 0.5;
  vec3 tb = ( uDsX + uDsY + uDsZ ) / 3.0;
  return w.x * ( tb + ( uDsX - tb ) * uDsTp ) + w.y * ( tb + ( uDsY - tb ) * uDsTp ) + w.z * ( tb + ( uDsZ - tb ) * uDsTp );
}
`;

/** Uniform đa sắc (đối tượng giữ nguyên; dùng chung giữa vật liệu đá, BVH, lượt phân cực). */
export function taoUniformDaSac(): Record<string, THREE.IUniform> {
  return {
    uDs: { value: 0 }, uDsTp: { value: 0 },
    uDsX: { value: new THREE.Color() }, uDsY: { value: new THREE.Color() }, uDsZ: { value: new THREE.Color() },
    uDsTruc: { value: new THREE.Matrix3() },
  };
}

/** Ma trận đổi hướng trong hệ đá sang hệ trục tinh thể (hàng = a1, a2, a3), theo φ. */
export function trucDaSac(phi: number, out = new THREE.Matrix3()): THREE.Matrix3 {
  const c = Math.cos(phi), s = Math.sin(phi);
  return out.set(c, 0, -s, 0, 1, 0, s, 0, c);
}

/**
 * Nạp đa sắc vào uniform. ds null hoặc bat false (bậc Thấp) → tắt. Màu trục = mauHapThu(màu bài): cùng phép kéo
 * sáng với màu đá thường, nên đá không đa sắc và đá đa sắc nhìn ở hướng trung bình cùng tông.
 */
export function napDaSac(u: Record<string, THREE.IUniform>, ds: DaSac3D | null, bat: boolean): void {
  if (!ds || !bat || ds.mau.length < 2) { u.uDs.value = 0; return; }
  const m = ds.mau;
  const O = mauHapThu(m[0]), E = mauHapThu(m[1]);
  if (m.length >= 3) {
    (u.uDsX.value as THREE.Color).copy(O);
    (u.uDsY.value as THREE.Color).copy(E);
    (u.uDsZ.value as THREE.Color).copy(mauHapThu(m[2]!));
  } else {
    (u.uDsX.value as THREE.Color).copy(O);
    (u.uDsY.value as THREE.Color).copy(O);
    (u.uDsZ.value as THREE.Color).copy(E);
  }
  u.uDsTp.value = Math.min(1, Math.max(0, ds.tuongPhan));
  trucDaSac(ds.phi, u.uDsTruc.value as THREE.Matrix3);
  u.uDs.value = 1;
}

/**
 * Bản JS của daSacHap (test, script đo): màu hấp thụ khi nhìn theo hướng d (hệ đá). Gọi mauTheoHuongNhin của
 * cong-thuc.ts trên màu hấp thụ ba trục, đúng như shader.
 */
export function mauHapTheoHuong(ds: DaSac3D, d: THREE.Vector3, out: number[] = [0, 0, 0]): number[] {
  const m = ds.mau;
  const O = mauHapThu(m[0]), E = mauHapThu(m[1]);
  const Z = m.length >= 3 ? mauHapThu(m[2]!) : E;
  const Y = m.length >= 3 ? E : O;
  const v = d.clone().applyMatrix3(trucDaSac(ds.phi));
  mauTheoHuongNhin(v.x, v.y, v.z, [O.r, O.g, O.b, Y.r, Y.g, Y.b, Z.r, Z.g, Z.b], ds.tuongPhan, out);
  return out;
}

// ---------- Lửa theo phổ: trọng số sRGB của từng bước sóng ----------

/** Hàm khớp màu CIE 1931 (xấp xỉ nhiều thuỳ Gauss của Wyman, Sloan, Shirley 2013); λ tính bằng nm. */
function cie1931(nm: number): [number, number, number] {
  const g = (x: number, mu: number, s1: number, s2: number) => {
    const t = (x - mu) / (x < mu ? s1 : s2);
    return Math.exp(-0.5 * t * t);
  };
  const x = 1.056 * g(nm, 599.8, 37.9, 31.0) + 0.362 * g(nm, 442.0, 16.0, 26.7) - 0.065 * g(nm, 501.1, 20.4, 26.2);
  const y = 0.821 * g(nm, 568.8, 46.9, 40.5) + 0.286 * g(nm, 530.9, 16.3, 31.1);
  const z = 1.217 * g(nm, 437.0, 11.8, 36.0) + 0.681 * g(nm, 459.0, 26.0, 13.8);
  return [x, y, z];
}

/**
 * Trọng số RGB tuyến tính (sRGB) của từng bước sóng (µm) để cộng các tia lửa: CIE 1931 → sRGB, cắt âm về 0, rồi chia
 * để mỗi kênh cộng lại đúng 1 (ánh sáng trắng đi thẳng qua đá không tán sắc vẫn trắng). Quy ước trình bày.
 */
export function trongSoPho(lamUm: readonly number[]): [number, number, number][] {
  const w = lamUm.map((l) => {
    const [X, Y, Z] = cie1931(l * 1000);
    return [
      Math.max(0, 3.2406 * X - 1.5372 * Y - 0.4986 * Z),
      Math.max(0, -0.9689 * X + 1.8758 * Y + 0.0415 * Z),
      Math.max(0, 0.0557 * X - 0.204 * Y + 1.057 * Z),
    ] as [number, number, number];
  });
  for (let c = 0; c < 3; c++) {
    const t = w.reduce((a, v) => a + v[c]!, 0) || 1;
    for (const v of w) v[c] /= t;
  }
  return w;
}

/**
 * Hệ số đưa màu phổ về kênh lớn nhất ≈ 1 (CIE → sRGB cho đỉnh R ≈ 2,5 ở 600 nm). Quy ước trình bày.
 * Dùng cho phản sắc opal, ánh labrador (hieu-ung.ts, v5 3D-Đ12).
 */
export const PHO_CHUAN = 0.45;

/** Màu sRGB tuyến tính của một bước sóng (nm): cùng hàm CIE với trongSoPho, cắt âm, nhân PHO_CHUAN, chặn kênh ≤ 1. */
export function mauBuocSong(nm: number): [number, number, number] {
  if (!Number.isFinite(nm)) return [0, 0, 0];
  const [X, Y, Z] = cie1931(nm);
  const c: [number, number, number] = [
    Math.max(0, 3.2406 * X - 1.5372 * Y - 0.4986 * Z) * PHO_CHUAN,
    Math.max(0, -0.9689 * X + 1.8758 * Y + 0.0415 * Z) * PHO_CHUAN,
    Math.max(0, 0.0557 * X - 0.204 * Y + 1.057 * Z) * PHO_CHUAN,
  ];
  const m = Math.max(1, c[0], c[1], c[2]);
  return [c[0] / m, c[1] / m, c[2] / m];
}

/** Bản GLSL của mauBuocSong (giữ đúng hệ số với cie1931 ở trên). */
export const GLSL_PHO = /* glsl */ `
float phoG( float x, float mu, float s1, float s2 ) {
  float t = ( x - mu ) / ( x < mu ? s1 : s2 );
  return exp( -0.5 * t * t );
}
vec3 phoMau( float nm ) {
  float X = 1.056 * phoG( nm, 599.8, 37.9, 31.0 ) + 0.362 * phoG( nm, 442.0, 16.0, 26.7 ) - 0.065 * phoG( nm, 501.1, 20.4, 26.2 );
  float Y = 0.821 * phoG( nm, 568.8, 46.9, 40.5 ) + 0.286 * phoG( nm, 530.9, 16.3, 31.1 );
  float Z = 1.217 * phoG( nm, 437.0, 11.8, 36.0 ) + 0.681 * phoG( nm, 459.0, 26.0, 13.8 );
  vec3 c = max( vec3(
    3.2406 * X - 1.5372 * Y - 0.4986 * Z,
    -0.9689 * X + 1.8758 * Y + 0.0415 * Z,
    0.0557 * X - 0.204 * Y + 1.057 * Z ), vec3( 0.0 ) ) * ${PHO_CHUAN.toFixed(2)};
  return c / max( 1.0, max( max( c.r, c.g ), c.b ) );
}
`;

// ---------- Cabochon bán trong (v4 3D-Đ8) ----------
// Quy ước trình bày, không phải số đo. Độ dày vòm t(r) (hinh.ts doDayCab) nhuộm phần khuếch tán theo Beer–Lambert:
// hệ số F = c^(t / BT_CU_LY − 1) (c: màu nhận diện tuyến tính), nên ở độ dày BT_CU_LY màu đúng màu bài, tâm dày đậm
// hơn, vành mỏng nhạt hơn; trộn BT_MUC với màu đều cũ. Thêm ánh sáng xuyên từ phía sau ở chỗ mỏng (wrap ngược, vat-lieu-da.ts).
// Bậc Thấp: không Beer, chỉ sáng mép (F = c^(−BT_MEP_THAP·(1 − t/cao))), không ánh xuyên.

/** Cự ly hấp thụ của cabochon bán trong (đơn vị cục bộ, vòm cao 0,55). */
export const BT_CU_LY = 0.4;
/** Mức trộn hấp thụ theo độ dày (0 = màu đều như trước v4). */
export const BT_MUC = 0.7;
/** Cường độ ánh sáng xuyên từ phía sau ở chỗ mỏng (Cao, Vừa). */
export const BT_XUYEN = 0.35;
/** Bậc Thấp: mũ làm sáng mép. */
export const BT_MEP_THAP = 0.5;
/** Khúc xạ giả của cabochon bán trong (ánh trăng): quãng hấp thụ ở tâm gấp bao nhiêu lần bản dày chung. */
const BT_DAY_KXG = 1.5;

/**
 * Bản JS của hệ số trong GLSL_BAN_TRONG (một kênh tuyến tính c, độ dày t, cao vòm): màu sau khi nhuộm = c × hệ số.
 * Dùng cho test và script đo. Đầu vào không hữu hạn → 1 (giữ màu).
 */
export function heSoBanTrong(c: number, t: number, cao: number, thap = false): number {
  if (![c, t, cao].every(Number.isFinite)) return 1;
  const hap = Math.max(c, 0.02);
  const mong = 1 - Math.min(1, Math.max(0, t / Math.max(cao, 1e-3)));
  const e = thap ? -BT_MEP_THAP * mong : t / BT_CU_LY - 1;
  const f = 1 + (hap ** e - 1) * BT_MUC;
  return Number.isFinite(f) ? f : 1;
}

/** Khai báo (đặt đầu fragment shader; gBtDay, gBtMong là biến toàn cục để hàm đèn và khúc xạ giả đọc). */
export const GLSL_BAN_TRONG_KHAI = /* glsl */ `
#define DA_BAN_TRONG
uniform vec3 uBtHap;
uniform float uBtCuLy;
uniform float uBtMuc;
uniform float uBtXuyen;
uniform float uBtBeer;
uniform vec3 uBtCab;
varying vec3 vBtP;
float gBtDay = 0.0;
float gBtMong = 0.0;
`;

/** Thân (chèn sau color_fragment): t(r) giải tích, rồi nhân màu khuếch tán. Chặn NaN bằng so bit số mũ. */
export const GLSL_BAN_TRONG = /* glsl */ `
#include <color_fragment>
{
  float btR = length( vec2( vBtP.x, vBtP.z / max( uBtCab.z, 1e-3 ) ) );
  gBtDay = uBtCab.y + ( uBtCab.x - uBtCab.y ) * sqrt( max( 1.0 - btR * btR, 0.0 ) );
  gBtMong = 1.0 - clamp( gBtDay / max( uBtCab.x, 1e-3 ), 0.0, 1.0 );
  vec3 btHap = max( uBtHap, vec3( 0.02 ) );
  float btE = uBtBeer > 0.5 ? gBtDay / max( uBtCuLy, 1e-3 ) - 1.0 : - ${BT_MEP_THAP.toFixed(2)} * gBtMong;
  vec3 btF = mix( vec3( 1.0 ), pow( btHap, vec3( btE ) ), uBtMuc );
  if ( any( equal( floatBitsToUint( btF ) & uvec3( 0x7f800000u ), uvec3( 0x7f800000u ) ) ) ) btF = vec3( 1.0 );
  if ( ( floatBitsToUint( gBtMong ) & 0x7f800000u ) == 0x7f800000u ) gBtMong = 0.0;
  diffuseColor.rgb *= btF;
}
`;

/** Dòng khuếch tán trực tiếp trong RE_Direct_Physical của three r187 (lights_physical_pars_fragment): chỗ neo của
 *  quấn sáng (vat-lieu-da.ts) và ánh xuyên bán trong. Nâng three thì kiểm lại (hinh-tho.test.ts, 3D-Đ8). */
export const DONG_KHUECH_TAN = 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );';

/** Hạng ánh xuyên sau (thêm vào RE_Direct_Physical cạnh dòng wrap): max(dot(−N, L), 0) · (1 − t/cao). */
export const GLSL_BAN_TRONG_XUYEN =
  'reflectedLight.directDiffuse += uBtXuyen * gBtMong * saturate( - dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );';

export type BanTrong = {
  u: Record<string, THREE.IUniform>;
  /** Vá shader (gọi trong onBeforeCompile). Trả false khi không tìm thấy chỗ neo (three đổi): shader giữ nguyên. */
  va(s: THREE.WebGLProgramParametersWithUniforms): boolean;
  /** Thấp: chỉ sáng mép, không Beer, không ánh xuyên. Chỉ đổi uniform. */
  datBac(thap: boolean): void;
};

/** Uniform và vá cho cabochon bán trong. mau: màu nhận diện; sz: hệ số co trục z của vòm (hinh.ts cabochon). */
export function taoBanTrong(o: { mau: string; cao: number; go: number; sz: number; thap: boolean }): BanTrong {
  const u: Record<string, THREE.IUniform> = {
    uBtHap: { value: new THREE.Color(o.mau) },
    uBtCuLy: { value: BT_CU_LY },
    uBtMuc: { value: BT_MUC },
    uBtXuyen: { value: o.thap ? 0 : BT_XUYEN },
    uBtBeer: { value: o.thap ? 0 : 1 },
    uBtCab: { value: new THREE.Vector3(o.cao, o.go, o.sz > 0 ? o.sz : 1) },
  };
  return {
    u,
    va(s) {
      if (!s.vertexShader.includes('#include <begin_vertex>') || !s.fragmentShader.includes('#include <color_fragment>')) return false;
      Object.assign(s.uniforms, u);
      s.vertexShader = 'varying vec3 vBtP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vBtP = transformed;');
      s.fragmentShader = GLSL_BAN_TRONG_KHAI + s.fragmentShader.replace('#include <color_fragment>', GLSL_BAN_TRONG);
      return true;
    },
    datBac(thap) {
      u.uBtBeer.value = thap ? 0 : 1;
      u.uBtXuyen.value = thap ? 0 : BT_XUYEN;
    },
  };
}

// ---------- GLSL ----------

const PARS = /* glsl */ `
// Bản dày của khối không có mặt phẳng giác. Cabochon bán trong (3D-Đ8, GLSL_BAN_TRONG đã tính gBtDay): theo độ dày vòm.
#ifdef DA_BAN_TRONG
  #define KXG_DAY_CHUNG ( ${DAY_CHUNG.toFixed(2)} * ${BT_DAY_KXG.toFixed(2)} * clamp( gBtDay / max( uBtCab.x, 1e-3 ), 0.05, 1.0 ) )
#else
  #define KXG_DAY_CHUNG ${DAY_CHUNG.toFixed(2)}
#endif
uniform float uKxg;
uniform float uKxgIor;
uniform float uKxgSacSai;
uniform vec3 uKxgHapThu;
uniform float uKxgCuLy;
uniform float uKxgNay;
uniform float uKxgTruong;
uniform float uKxgMo;
uniform vec3 uKxgSo;
uniform sampler2D uKxgMat;
uniform mat3 uKxgMa;
uniform vec3 uKxgCam;
varying vec3 vKxgP;
${GLSL_DA_SAC}
vec3 kxgHapHien;

vec3 kxgNen( vec3 c, float k ) { return c / ( 1.0 + max( max( c.r, c.g ), c.b ) / k ); }
// Nền sau đá khi soi lúp (d: hướng thế giới của tia ló). 1 = trường tối, 2 = trường sáng (đèn sau đá, phía dưới).
vec3 kxgTruong( vec3 c, vec3 d ) {
  if ( uKxgTruong > 1.5 ) return mix( c, vec3( ${TRUONG_SANG.toFixed(2)} ), smoothstep( -0.2, 0.6, - d.y ) );
  if ( uKxgTruong > 0.5 ) return c * ${TRUONG_TOI.toFixed(2)};
  return c;
}
// Ánh sáng theo hướng d (cục bộ của đá): lều sáng + môi trường PMREM nén đỉnh (như lePhong của khúc xạ BVH).
vec3 kxgMT( vec3 dVat ) {
  vec3 d = normalize( uKxgMa * dVat );
  float tren = smoothstep( -0.25, 0.75, d.y );
  vec3 leu = mix( vec3( 0.045, 0.042, 0.04 ), vec3( 0.92, 0.89, 0.85 ), tren );
  vec3 c;
  #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
    float k = envMapIntensity;
    float r = clamp( uKxgMo, 0.0, 1.0 );
    vec3 mt = textureLod( envMap, envMapRotation * d, ENVMAP_MAX_LOD * r * ( 2.0 - r ) ).rgb;
    c = leu * ( k / ${MT_CHUAN.toFixed(2)} ) + kxgNen( mt * k * ${HE_SANG.toFixed(2)}, 2.5 );
  #else
    c = leu;
  #endif
  return kxgTruong( c, d );
}
vec3 kxgHap( float q ) {
  float e = uKxgCuLy > 0.0 ? max( q, ${QUANG_MIN.toFixed(2)} ) / uKxgCuLy : 1.1;
  return pow( max( kxgHapHien, vec3( 0.002 ) ), vec3( e ) );
}
// Tia từ trong đá (p, d) ra: mặt gặp đầu tiên trong các mặt [tu, den). Trả t, n = pháp tuyến ngoài của mặt đó.
float kxgRa( vec3 p, vec3 d, int tu, int den, out vec3 n ) {
  float tMin = 1e4;
  n = vec3( 0.0, 1.0, 0.0 );
  for ( int i = tu; i < den; i ++ ) {
    vec4 m = texelFetch( uKxgMat, ivec2( i, 0 ), 0 );
    float dn = dot( m.xyz, d );
    if ( dn > 1e-4 ) {
      float t = ( m.w - dot( m.xyz, p ) ) / dn;
      if ( t < tMin ) { tMin = t; n = m.xyz; }
    }
  }
  return max( tMin, 0.0 );
}
vec3 kxgDi( vec3 p, vec3 d0, vec3 n0 ) {
  float eta = max( uKxgIor, 1.0 );
  vec3 d = refract( d0, n0, 1.0 / eta );
  if ( uKxgSo.z < 0.5 ) return kxgMT( normalize( mix( d0, d, 0.5 ) ) ) * kxgHap( KXG_DAY_CHUNG );
  int nDay = int( uKxgSo.x + 0.5 );
  int nDuoi = int( uKxgSo.y + 0.5 );
  int nTong = int( uKxgSo.z + 0.5 );
  int soNay = int( uKxgNay + 0.5 );
  float f0 = pow( ( eta - 1.0 ) / ( eta + 1.0 ), 2.0 );
  vec3 ket = vec3( 0.0 );
  float con = 1.0;
  float q = 0.0;
  p += d * 1e-3;
  for ( int i = 0; i < 4; i ++ ) {
    if ( i >= soNay ) break;
    vec3 n;
    // Đi xuống: mặt đáy và gờ; đi lên: gờ và mặt trên (khối lồi, tia trong đá không quay lại phía đã rời).
    bool xuong = d.y < 0.0;
    float t = kxgRa( p, d, xuong ? 0 : nDay, xuong ? nDuoi : nTong, n );
    if ( t > 50.0 ) break;
    q += t;
    p += d * t;
    vec3 ra = refract( d, - n, eta );
    if ( dot( ra, ra ) > 0.0 ) {
      float c = clamp( dot( ra, n ), 0.0, 1.0 );
      float F = f0 + ( 1.0 - f0 ) * pow( 1.0 - c, 5.0 );
      vec3 L;
      if ( uKxgSacSai > 0.0 ) {
        // Tán sắc ở mặt ló: R và B lệch chiết suất ± sacSai (cùng quy ước với BVH), lửa có màu ở mép giác.
        vec3 rR = refract( d, - n, eta * ( 1.0 - uKxgSacSai ) );
        vec3 rB = refract( d, - n, eta * ( 1.0 + uKxgSacSai ) );
        L = vec3( kxgMT( dot( rR, rR ) > 0.0 ? rR : ra ).r, kxgMT( ra ).g, dot( rB, rB ) > 0.0 ? kxgMT( rB ).b : 0.0 );
      } else {
        L = kxgMT( ra );
      }
      ket += con * ( 1.0 - F ) * L * kxgHap( q );
      con *= F;
      if ( con < 0.03 ) break;
    }
    d = reflect( d, n );
    p += d * 1e-3;
  }
  // Bậc Thấp (2 lượt): phần còn lại coi như ló theo hướng phản xạ cuối (một lần đọc môi trường, không quét mặt giác),
  // thay cho lượt nảy thứ ba của Vừa. Không có thì nửa dưới đá đen kịt, nhất là trong kính lúp (KXG_BU_THAP).
  if ( soNay < 3 ) ket += con * ${KXG_BU_THAP.toFixed(2)} * kxgMT( d ) * kxgHap( q );
  return ket;
}
`;

const MAIN = /* glsl */ `
#include <transmission_fragment>
if ( uKxg > 0.0 ) {
  vec3 kxgN = normalize( transpose( uKxgMa ) * inverseTransformDirection( normal, viewMatrix ) );
  vec3 kxgD = normalize( vKxgP - uKxgCam );
  if ( dot( kxgN, kxgD ) > 0.0 ) kxgN = - kxgN;
  kxgHapHien = daSacHap( kxgD, uKxgHapThu );
  vec3 kxgL = kxgDi( vKxgP, kxgD, kxgN );
  // NaN qua bloom từng làm màn đen. So bit mũ (toàn 1 = NaN/Inf): isnan/isinf có thể bị HLSL của ANGLE bỏ.
  if ( any( equal( floatBitsToUint( kxgL ) & uvec3( 0x7f800000u ), uvec3( 0x7f800000u ) ) ) ) kxgL = vec3( 0.0 );
  float kxgEta = max( uKxgIor, 1.0 );
  float kxgF0 = pow( ( kxgEta - 1.0 ) / ( kxgEta + 1.0 ), 2.0 );
  float kxgFo = kxgF0 + ( 1.0 - kxgF0 ) * pow( 1.0 - saturate( - dot( kxgN, kxgD ) ), 5.0 );
  // Phản xạ mặt ngoài do phần gương của MeshPhysical lo; ở đây chỉ thay phần khuếch tán bằng ánh sáng đi xuyên đá.
  totalDiffuse = mix( totalDiffuse, kxgL * ( 1.0 - kxgFo ), uKxg );
}
`;

export type KhucXaGia = {
  /** Uniform (đối tượng giữ nguyên suốt đời vật liệu). */
  u: Record<string, THREE.IUniform>;
  /** Uniform đa sắc (cũng nằm trong u; tách ra để lượt phân cực, BVH dùng chung). */
  uDaSac: Record<string, THREE.IUniform>;
  /** Đa sắc của mẫu (null = tắt). Bậc Thấp tự tắt (màu tĩnh). Chỉ đổi uniform. */
  datDaSac(ds: DaSac3D | null): void;
  /** Vá shader (gọi trong onBeforeCompile của vật liệu đá). */
  va(s: THREE.WebGLProgramParametersWithUniforms): void;
  /** Cập nhật ma trận và vị trí máy quay trong không gian đá (gọi trong onBeforeRender). */
  capNhat(obj: THREE.Object3D, may: THREE.Camera): void;
  /** Đổi bậc: Vừa đủ hấp thụ và 3 lượt nảy; Thấp bỏ quãng hấp thụ, 2 lượt. */
  datBac(thap: boolean): void;
  /** Nền sau đá khi soi lúp (#18): 0 không soi, 1 trường tối, 2 trường sáng (maTruong). Chỉ đổi uniform. */
  datTruong(ma: number): void;
  /** Nhoè môi trường đọc qua đá, 0–1 (lệch nét; 1 = MO_MT_TOI_DA). Chỉ đổi uniform. */
  datMo(m: number): void;
  huy(): void;
};

const _nguoc = new THREE.Matrix4();
const _m3 = new THREE.Matrix3();

/**
 * Khúc xạ giả cho một viên đá. ior: chiết suất dùng để vẽ; tanSac: dispersion (dispersionTuBG), quy về lệch chiết suất
 * ×0,02 như BVH; mau: màu nhận diện; hinh: khối (giác lồi thì dùng mặt phẳng thật).
 */
export function taoKhucXaGia(o: { ior: number; tanSac: number; mau: string; hinh: THREE.BufferGeometry }): KhucXaGia {
  const mp = matPhangLoi(o.hinh);
  const tex = new THREE.DataTexture(mp?.mat ?? new Float32Array(4), mp ? KXG_TOI_DA : 1, 1, THREE.RGBAFormat, THREE.FloatType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  const uDaSac = taoUniformDaSac();
  let daSac: DaSac3D | null = null;
  let thap = false;
  const u: Record<string, THREE.IUniform> = {
    ...uDaSac,
    uKxg: { value: 0 },
    uKxgIor: { value: Math.max(1, o.ior) },
    uKxgSacSai: { value: o.tanSac * 0.02 },
    uKxgHapThu: { value: mauHapThu(o.mau) },
    uKxgCuLy: { value: CU_LY_KXG },
    uKxgNay: { value: 3 },
    uKxgTruong: { value: 0 },
    uKxgMo: { value: 0 },
    uKxgSo: { value: mp ? new THREE.Vector3(mp.soDay, mp.soDay + mp.soGo, mp.soTong) : new THREE.Vector3() },
    uKxgMat: { value: tex },
    uKxgMa: { value: new THREE.Matrix3() },
    uKxgCam: { value: new THREE.Vector3(0, 0, 10) },
  };
  return {
    u,
    uDaSac,
    datDaSac(ds) {
      daSac = ds;
      napDaSac(uDaSac, daSac, !thap);
    },
    va(s) {
      Object.assign(s.uniforms, u);
      s.vertexShader = 'varying vec3 vKxgP;\n' + s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n  vKxgP = transformed;',
      );
      s.fragmentShader = s.fragmentShader
        .replace('#include <transmission_pars_fragment>', `#include <transmission_pars_fragment>\n${PARS}`)
        .replace('#include <transmission_fragment>', MAIN);
    },
    capNhat(obj, may) {
      _nguoc.copy(obj.matrixWorld).invert();
      (u.uKxgCam.value as THREE.Vector3).setFromMatrixPosition(may.matrixWorld).applyMatrix4(_nguoc);
      // Chỉ phần quay (cột chuẩn hoá): tia tính trong không gian đá, đổi ra thế giới để đọc môi trường.
      const e = _m3.setFromMatrix4(obj.matrixWorld).elements;
      for (let c = 0; c < 3; c++) {
        const l = Math.hypot(e[c * 3], e[c * 3 + 1], e[c * 3 + 2]) || 1;
        e[c * 3] /= l; e[c * 3 + 1] /= l; e[c * 3 + 2] /= l;
      }
      (u.uKxgMa.value as THREE.Matrix3).copy(_m3);
    },
    datBac(t) {
      thap = t;
      u.uKxgCuLy.value = t ? 0 : CU_LY_KXG;
      u.uKxgNay.value = t ? 2 : 3;
      napDaSac(uDaSac, daSac, !t);
    },
    datTruong(ma) {
      u.uKxgTruong.value = ma === 1 || ma === 2 ? ma : 0;
    },
    datMo(m) {
      u.uKxgMo.value = Number.isFinite(m) ? Math.min(1, Math.max(0, m)) * MO_MT_TOI_DA : 0;
    },
    huy() {
      tex.dispose();
    },
  };
}

// ---------- Bản JS của đường tia (giống hệt kxgDi trong shader), cho test và script đo ----------

export type LoTia = { huong: THREE.Vector3; nangLuong: number; quang: number };

const refractV = (i: THREE.Vector3, n: THREE.Vector3, eta: number, out: THREE.Vector3): boolean => {
  const c = n.dot(i);
  const k = 1 - eta * eta * (1 - c * c);
  if (k < 0) return false;
  out.copy(i).multiplyScalar(eta).addScaledVector(n, -(eta * c + Math.sqrt(k)));
  return true;
};

/**
 * Tia nhìn d0 (đơn vị, cục bộ của đá) chạm mặt giác tại p với pháp tuyến n0 (hướng về máy quay): trả các lần ló
 * (hướng ra, phần năng lượng sau Fresnel, quãng đã đi). Phần năng lượng không ló sau soNay lượt là tối.
 */
export function duongTiaKxg(mp: MatPhang, ior: number, p0: THREE.Vector3, d0: THREE.Vector3, n0: THREE.Vector3, soNay = 3): LoTia[] {
  const eta = Math.max(ior, 1);
  const f0 = ((eta - 1) / (eta + 1)) ** 2;
  const d = new THREE.Vector3();
  if (!refractV(d0, n0, 1 / eta, d)) return [];
  const p = p0.clone().addScaledVector(d, 1e-3);
  const n = new THREE.Vector3(), m = new THREE.Vector3(), ra = new THREE.Vector3(), am = new THREE.Vector3();
  const kq: LoTia[] = [];
  let con = 1, q = 0;
  for (let i = 0; i < Math.min(soNay, 4); i++) {
    const xuong = d.y < 0;
    const tu = xuong ? 0 : mp.soDay, den = xuong ? mp.soDay + mp.soGo : mp.soTong;
    let tMin = 1e4;
    n.set(0, 1, 0);
    for (let j = tu; j < den; j++) {
      m.set(mp.mat[j * 4], mp.mat[j * 4 + 1], mp.mat[j * 4 + 2]);
      const dn = m.dot(d);
      if (dn > 1e-4) {
        const t = (mp.mat[j * 4 + 3] - m.dot(p)) / dn;
        if (t < tMin) { tMin = t; n.copy(m); }
      }
    }
    const t = Math.max(tMin, 0);
    if (t > 50) break;
    q += t;
    p.addScaledVector(d, t);
    if (refractV(d, am.copy(n).negate(), eta, ra)) {
      const c = Math.min(1, Math.max(0, ra.dot(n)));
      const F = f0 + (1 - f0) * (1 - c) ** 5;
      kq.push({ huong: ra.clone(), nangLuong: con * (1 - F), quang: q });
      con *= F;
      if (con < 0.03) break;
    }
    d.reflect(n);
    p.addScaledVector(d, 1e-3);
  }
  return kq;
}

// Lớp bao thể theo độ sâu (không import three: logic game ở src/game dùng được mà không kéo three vào chunk tải sẵn).
// Bao thể trong đá chia ba lớp theo độ sâu; mỗi lớp nét ở một vị trí của núm lấy nét (thang 0–100, cùng thang
// st.net / ca.netDung của ban-tham-dinh.ts). Lớp giữa nét đúng ở netDung (như V14); lớp nông và lớp sâu lệch
// ±LECH. Kính lúp ghi được khi BẤT KỲ lớp nào vừa nét vừa đúng cửa sổ góc (review A-6): dùng lopNet().

/** Độ lệch tiêu cự của ba lớp so với netDung: nông (gần mặt bàn đá), giữa, sâu (gần chóp đáy). */
export const LECH_LOP = [-14, 0, 14] as const;
/** Lệch không quá chừng này: lớp rõ hẳn (bằng NET_DU của ban-tham-dinh.ts). */
export const NET_DU_LOP = 4;
/** Lệch thêm chừng này nữa thì lớp mờ gần hết. */
export const NET_MO_LOP = 24;

/** Độ nét 0–1 của một lớp khi núm ở `net`, lớp đặt tại `tamLop`. */
export const doNetLop = (net: number, tamLop: number) =>
  Math.min(1, Math.max(0, 1 - Math.max(0, Math.abs(net - tamLop) - NET_DU_LOP) / NET_MO_LOP));

/** Vị trí núm làm lớp i nét (kẹp trong thang 2–98 để lớp nào cũng vặn tới được). */
export const tamLop = (netDung: number, i: number) => Math.min(98, Math.max(2, netDung + LECH_LOP[i]));

/** Chỉ số lớp đang nét (độ nét ≥ nguong) gần nhất, hoặc null. netDung = tâm của lớp giữa. */
export function lopNet(net: number, netDung: number, nguong = 0.95): number | null {
  let tot: number | null = null;
  let lech = Infinity;
  LECH_LOP.forEach((_, i) => {
    const t = tamLop(netDung, i);
    const l = Math.abs(net - t);
    if (doNetLop(net, t) >= nguong && l < lech) { tot = i; lech = l; }
  });
  return tot;
}

// ---------- Đợt hiệu ứng 3D, A4 (docs/phien-ban/hieu-ung-3d-ke-hoach.md mục 3.3) ----------
// Hàm thuần cho bao-the.ts (không import three, test bằng node: lop-bao-the.test.ts).

export type BacVe = 'cao' | 'vua' | 'thap';

/**
 * Độ sâu biểu kiến khi nhìn từ mặt bàn đá xuống: vật ở sâu d dưới mặt bàn trông như ở d / RI (gần trục nhìn).
 * y, dinh: toạ độ y cục bộ (trên = nông), dinh = mặt bàn của khối. Không có RI (null, ≤ 1) thì không dịch.
 */
export function doSauBieuKien(y: number, dinh: number, ri: number | null | undefined): number {
  if (ri == null || !Number.isFinite(ri) || ri <= 1) return y;
  return dinh - (dinh - y) / ri;
}

/** Lượng dời lên của một vật ở y (≥ 0 khi vật nằm dưới mặt bàn). */
export const dichBieuKien = (y: number, dinh: number, ri: number | null | undefined) => doSauBieuKien(y, dinh, ri) - y;

/**
 * Nhân đôi bao thể do lưỡng chiết (quyết định 4): bản sao lệch ngang tỉ lệ với lưỡng chiết bài ghi và quãng đường
 * trong đá (độ sâu thật dưới mặt bàn). HE_SO_NHAN_DOI là quy ước trình bày (quyết định 8), không phải số đo:
 * zircon (0,059) sâu 0,4 lệch ≈ 0,035 đơn vị khối, peridot (0,036) ≈ 0,02.
 */
export const HE_SO_NHAN_DOI = 1.5;
/** Độ mờ của bản sao (quyết định 4). */
export const DO_MO_BAN_SAO = 0.5;
export function lechNhanDoi(y: number, dinh: number, luongChiet: number | null | undefined): number {
  if (luongChiet == null || !Number.isFinite(luongChiet) || luongChiet <= 0) return 0;
  return Math.max(0, dinh - y) * luongChiet * HE_SO_NHAN_DOI;
}

/**
 * Bán kính nhoè (px của bộ đệm vẽ) của một lớp có độ mờ mo (0–1). Quy ước trình bày: lệch hẳn (mo = 1) nhoè 1,2%
 * chiều cao khung, không dưới 6 px (đạt "lệch hẳn ≥ 4 px"); lớp nét (mo = 0) 0 px.
 */
export const banKinhNhoe = (mo: number, caoPx: number) => Math.max(0, Math.min(1, mo)) * Math.max(6, 0.012 * caoPx);

/** RT nhoè vẽ ở ¼ độ phân giải. */
export const TI_LE_RT_NHOE = 0.25;
/**
 * Dưới bán kính này (px) lớp vẽ thẳng trong lượt chính: RT ¼ phóng lên đã mềm cỡ 2 px, nên lớp gần nét
 * đưa vào RT sẽ nhoè hơn mức nó cần.
 */
export const NGUONG_NHOE_PX = 2.5;

/**
 * Cách vẽ ba lớp: -1 = vẽ thẳng (nét, hoặc bậc Thấp to ra + nhạt đi), k ≥ 0 = vẽ vào RT nhoè thứ k.
 * Cao: mỗi lớp lệch một RT riêng (bán kính riêng). Vừa: mọi lớp lệch gộp vào một RT, nhoè một lượt. Thấp: không RT.
 */
export function cachVeLop(bac: BacVe, mo: readonly number[], caoPx: number, out: number[] = []): number[] {
  // out: mảng dùng lại (vòng vẽ gọi mỗi khung, không cấp phát).
  out.length = mo.length;
  let k = 0;
  for (let i = 0; i < mo.length; i++) {
    out[i] = bac === 'thap' || banKinhNhoe(mo[i], caoPx) < NGUONG_NHOE_PX ? -1 : bac === 'vua' ? 0 : k++;
  }
  return out;
}

/** Trường sáng: đèn đặt sau đá, bao thể hiện thành bóng tối. Trường tối: đèn bút chiếu chếch, bao thể sáng trên nền tối. */
export type TruongSang = 'sang' | 'toi';

/**
 * Hướng tới đèn bút trong hệ toạ độ máy quay (x phải, y lên, máy nhìn theo −z), đã chuẩn hoá. Trường tối: đèn bút
 * kề gờ đá bên phải, hơi thấp, chiếu ngang qua đá. Trường sáng: đèn nằm sau đá, chiếu thẳng về phía mắt.
 */
export const HUONG_DEN_BUT: Readonly<Record<TruongSang, readonly [number, number, number]>> = {
  toi: chuan([0.86, -0.3, -0.42]),
  sang: [0, 0, -1],
};

/** Vệt sáng trên kim (pow(max(0, dot(reflect(−L, N), V)), MU_VET_SANG)). Cường độ > 1 để bloom bắt ở bậc Cao. */
export const MU_VET_SANG = 24;
export const CUONG_VET_SANG: Readonly<Record<TruongSang, number>> = { toi: 1.6, sang: 0.2 };
/** Trường sáng: màu bao thể sáng nhân hệ số này (thành bóng); vật vốn tối giữ nguyên. */
export const TOI_TRUONG_SANG = 0.2;

function chuan(v: [number, number, number]): readonly [number, number, number] {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
}

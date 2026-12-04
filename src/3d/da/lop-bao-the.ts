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

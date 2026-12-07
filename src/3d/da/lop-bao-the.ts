// Lớp bao thể theo độ sâu (không import three: logic game ở src/game dùng được mà không kéo three vào chunk tải sẵn).
// Bao thể trong đá chia ba lớp theo độ sâu; mỗi lớp nét ở một vị trí của núm lấy nét (thang 0–100, cùng thang
// st.net / ca.netDung của ban-tham-dinh.ts). Lớp giữa nét đúng ở netDung (như V14); lớp nông và lớp sâu lệch
// ±LECH. Kính lúp ghi được khi BẤT KỲ lớp nào vừa nét vừa đúng cửa sổ góc (review A-6): dùng lopNet().

/**
 * Độ lệch tiêu cự của ba lớp so với netDung: nông (gần mặt bàn đá), giữa, sâu (gần chóp đáy). Đợt "hình trong dụng
 * cụ" #18 (kinh-lup.md Đ4): ±14 → ±20 để mỗi lớp "chạm nét" riêng (quy ước trình bày).
 */
export const LECH_LOP = [-20, 0, 20] as const;
/** Lệch không quá chừng này: lớp rõ hẳn (#18: 4 → 3). */
export const NET_DU_LOP = 3;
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

// ---------- Đợt "hình trong dụng cụ" (docs/3d/hinh-trong-dung-cu/ke-hoach.md #6, #14, #15, #18), A4 ----------
// Mọi hằng dưới đây là quy ước trình bày (quyết định 8), không phải số đo ngọc học.

/**
 * Lớp bề mặt (#18, kinh-lup.md Đ4): bụi, vết xước đánh bóng nằm đúng mặt bàn. Nét khi núm lệch chừng này so với lớp
 * giữa (trước cả lớp nông): mốc "đã chạm mặt đá" người chơi tự định vị.
 */
export const LECH_BE_MAT = -38;
/** Vị trí núm làm lớp bề mặt nét (kẹp 2–98 như tamLop). */
export const tamBeMat = (netDung: number) => Math.min(98, Math.max(2, netDung + LECH_BE_MAT));

/** Ngưỡng y cục bộ chia ba lớp (trên = nông). */
export const NGUONG_LOP_Y = 0.07;
/** Chỉ số lớp (0 nông, 1 giữa, 2 sâu) của một vật có tâm ở y cục bộ. */
export const lopCuaY = (y: number) => (y > NGUONG_LOP_Y ? 0 : y < -NGUONG_LOP_Y ? 2 : 1);

/** Số kim tơ theo bậc (#15: 150–300 ở Cao, ít ở Thấp). */
export const SO_KIM: Readonly<Record<BacVe, number>> = { cao: 240, vua: 120, thap: 50 };
/** Số instance dùng ở bậc b khi dựng tối đa `toiDa` (dựng ở Cao, hạ count khi đổi bậc). */
export const soTheoBac = (toiDa: number, b: BacVe) => Math.max(toiDa > 0 ? 1 : 0, Math.round((toiDa * SO_KIM[b]) / SO_KIM.cao));

/**
 * Góc của một kim trong đám (rad quanh trục c = trục y khối, kim nằm trong mặt phẳng song song mặt bàn).
 * kim3Huong: một trong ba hướng goc0 + 0/60/120° (tơ rutile của corundum). Không cờ: cả đám một hướng goc0
 * (kimSongSong thì nơi gọi truyền cùng goc0 cho mọi đám). r: số ngẫu nhiên 0–1 của kim.
 */
export function gocKim(goc0: number, kim3Huong: boolean, r: number): number {
  if (!kim3Huong) return goc0;
  return goc0 + Math.min(2, Math.floor(r * 3)) * (Math.PI / 3);
}

/** Bề rộng kim trên màn: [tối thiểu, tối đa] px (#15: kim ≤ 3 px). */
export const KIM_PX = [1.5, 3] as const;
/**
 * Hệ số nhân bán kính kim (uniform uDay) để bề rộng trên màn nằm trong KIM_PX. bkPx = bán kính gốc tính ra px
 * (của đích đang vẽ). Không đo được (≤ 0) thì 1.
 */
export function heSoDayKim(bkPx: number): number {
  if (!(bkPx > 0)) return 1;
  return Math.min(Math.max(1, KIM_PX[0] / 2 / bkPx), KIM_PX[1] / 2 / bkPx);
}

/** Mũ của độ loé mặt phản xạ phẳng (#6: vết nứt, vết lành, cát khai): pow(max(0, dot(reflect(−L, N), V)), MU_PHAN_XA). */
export const MU_PHAN_XA = 8;
/**
 * Mũ loé của kim trụ: trụ có pháp tuyến quanh trục nên với mũ 8 cửa sổ loé rộng ≈ 64° mỗi 180° (ba hướng 60° phủ
 * kín, loé ở mọi góc). Mũ 24 (= MU_VET_SANG) cho ≈ 40°: tơ ba hướng loé ở 2–3 trong 4 góc 0/45/90/135°.
 */
export const MU_PHAN_XA_KIM = 24;
/**
 * Độ hiện nền (khi không loé) của từng loại mặt phản xạ; phần còn lại do loé. Bao thể khối (tinh thể, bọt, lá sen,
 * khoang, ống) không theo góc: luôn hiện khi nét.
 */
export const NEN_PHAN_XA = { kim: 0.3, 'vet-nut': 0.08, 'van-tay': 0.25, 'loe-mau': 0.15, 'cat-khai': 0.1, xuoc: 0.2 } as const;

type V3 = readonly [number, number, number];
const cham = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Độ loé của một mặt phản xạ (bản CPU của shader, để test): pháp tuyến N quay về phía mắt, L hướng tới đèn,
 * V hướng tới mắt (đều đã chuẩn hoá, cùng hệ toạ độ).
 */
export function phanXaMat(L: V3, N: V3, V: V3, mu = MU_PHAN_XA): number {
  const s = cham(N, V) < 0 ? -1 : 1;
  const nl = cham(N, L) * s;
  // reflect(−L, N) = −L + 2·(N·L)·N
  const d = -cham(L, V) + 2 * nl * cham(N, V) * s;
  return Math.pow(Math.max(0, d), mu);
}

/**
 * Độ loé lớn nhất trên một kim trụ có trục `a` (mọi pháp tuyến quanh trục): pháp tuyến tốt nhất là hình chiếu của
 * nửa vectơ H = L + V lên mặt phẳng vuông góc trục. Dùng để kiểm "tơ loé ở 2–3 trong 4 góc".
 */
export function loeKim(a: V3, L: V3, V: V3, mu = MU_PHAN_XA): number {
  const h: [number, number, number] = [L[0] + V[0], L[1] + V[1], L[2] + V[2]];
  const k = cham(h, a);
  const n: [number, number, number] = [h[0] - a[0] * k, h[1] - a[1] * k, h[2] - a[2] * k];
  const l = Math.hypot(n[0], n[1], n[2]);
  if (l < 1e-9) return 0;
  return phanXaMat(L, [n[0] / l, n[1] / l, n[2] / l], V, mu);
}

/** Trường sáng: dải màu thẳng, vân cong hiện mạnh hơn hệ số này (kinh-lup.md Đ6). */
export const TRUONG_SANG_DAI = 1.6;

/**
 * Thị sai khi rê chuột (#18): độ dời (đơn vị khối, theo hướng rê trên màn) của lớp có tâm ở yLop, quay quanh lớp
 * giữa yTam. x: vị trí con trỏ −1…1 so với tâm khung. Lớp nông dời cùng chiều, lớp sâu ngược chiều.
 */
export const THI_SAI = 0.25;
export const thiSaiLop = (yLop: number, yTam: number, x: number) => Math.max(-1, Math.min(1, x)) * THI_SAI * (yLop - yTam);

/**
 * Trục c (trục quang của đá đơn trục; đá lưỡng trục dùng như phân giác nhọn) của mẫu trong hệ khối: lệch khỏi
 * pháp tuyến mặt bàn (trục y) 60–88° theo hạt giống, để nhìn qua mặt bàn thấy được nhân đôi (#14). Quy ước trình bày:
 * bài không ghi hướng cắt.
 */
export function trucCMau(hat: number): [number, number, number] {
  let s = (hat >>> 0) || 1;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const lech = ((60 + r() * 28) * Math.PI) / 180;
  const phuong = r() * Math.PI * 2;
  return [Math.sin(lech) * Math.cos(phuong), Math.cos(lech), Math.sin(lech) * Math.sin(phuong)];
}

/**
 * Hướng tách ảnh thứ hai của cạnh giác (#14): thành phần của trục c vuông góc hướng nhìn V, chuẩn hoá, ghi vào out
 * (0 khi nhìn dọc trục c). Trả góc (rad) giữa trục c và V, đưa vào doTachNhanDoi (cong-thuc.ts).
 */
export function huongTachNhanDoi(c: V3, v: V3, out: number[] = []): number {
  const k = cham(c, v);
  const x = c[0] - v[0] * k, y = c[1] - v[1] * k, z = c[2] - v[2] * k;
  const l = Math.hypot(x, y, z);
  out.length = 3;
  if (l < 1e-9) { out[0] = out[1] = out[2] = 0; return 0; }
  out[0] = x / l; out[1] = y / l; out[2] = z / l;
  return Math.atan2(l, k);
}

/**
 * Bố cục đám tơ (#15, sửa lỗi "đám bông" ở lớp giữa): đám đầu luôn nằm ở lớp giữa (lớp nét khi núm ở 50) và gần trục
 * nhìn qua mặt bàn; các đám sau xen kẽ lớp nông / lớp sâu. Tổng diện tích các đám cố định (CUM_KIM.dienTich) để mật độ
 * kim không phụ thuộc số đám: SO_KIM.cao kim dài trung bình ≈ 0,08 rải trên ≈ 0,9 đơn vị² → khoảng cách giữa hai kim
 * ≈ 0,04 đơn vị (5–8 px ở kính lúp), không chập thành một đám sáng. Quy ước trình bày, không phải số đo.
 */
export const CUM_KIM = {
  /** Tổng diện tích (đơn vị khối²) các đám, chia đều. */
  dienTich: 0.9,
  /** Đám ở lớp giữa: |y| ≤ chừng này (kim lệch thêm ≤ 0,01 + độ nghiêng), còn cách NGUONG_LOP_Y. */
  yGiua: 0.025,
  /** Đám lớp nông / sâu: |y| trong khoảng này. */
  yLech: [0.13, 0.2] as const,
  /** Tâm đám giữa cách trục chừng này; đám khác [tamMin, tamMax]. */
  tamGiua: 0.1,
  tamMin: 0.14,
  tamMax: 0.26,
} as const;
export type CumKim = { x: number; y: number; z: number; r: number };
export function bocCumKim(soCum: number, rand: () => number): CumKim[] {
  const n = Math.max(1, Math.floor(soCum));
  const rTb = Math.sqrt(CUM_KIM.dienTich / (Math.PI * n));
  const a0 = rand() * Math.PI * 2;
  const nongTruoc = rand() < 0.5;
  const ds: CumKim[] = [];
  for (let c = 0; c < n; c++) {
    const a = a0 + (c * Math.PI * 2) / n + (rand() - 0.5) * 0.6;
    const rc = c === 0 ? rand() * CUM_KIM.tamGiua : CUM_KIM.tamMin + rand() * (CUM_KIM.tamMax - CUM_KIM.tamMin);
    const [l0, l1] = CUM_KIM.yLech;
    const dau = (c % 2 === 1) === nongTruoc ? 1 : -1;
    const y = c === 0 ? (rand() - 0.5) * 2 * CUM_KIM.yGiua : dau * (l0 + rand() * (l1 - l0));
    ds.push({ x: Math.cos(a) * rc, y, z: Math.sin(a) * rc, r: rTb * (0.88 + rand() * 0.24) });
  }
  return ds;
}

/**
 * Lớp kim vẽ vào RT ¼ (lớp lệch nét): kim phải rộng ≥ KIM_PX[0] texel RT (= 4× bề rộng trên màn), nên độ hiện nhân hệ
 * số này để năng lượng (bề rộng × độ hiện) bằng kim nét, tránh kim to bè chập thành đám sáng khi nhoè. bkPx: bán kính
 * gốc ra px màn; s: tỉ lệ điểm ảnh RT / màn (TI_LE_RT_NHOE). Kết quả trong (0, 1].
 */
export function heSoHienKimRt(bkPx: number, s: number): number {
  if (!(bkPx > 0) || !(s > 0) || s >= 1) return 1;
  const k = heSoDayKim(bkPx) / heSoDayKim(bkPx * s);
  return Number.isFinite(k) ? Math.min(1, Math.max(0.05, k)) : 1;
}

/** Bán kính ngang (xz) và nửa cao (y, quanh 0) của vùng rải bao thể trong taoBaoThe: tính cho viên giác tròn bán kính 1. */
export const VUNG_RAI = { r: 0.55, y: 0.2 } as const;

export type KhungBaoThe = { sX: number; sY: number; sZ: number; x: number; y: number; z: number };

/**
 * Co (không phóng to) và dời vùng rải bao thể cho nằm trọn trong khối đá. Vùng rải tính cho viên giác tròn bán kính 1;
 * khối hẹp (tinh thể dài, bát diện), nằm ngang (lăng trụ thạch anh, tourmaline), dẹt (lưỡi, tấm) hay lệch tâm (cabochon
 * đáy phẳng ở y = 0) thì bao thể lọt ra ngoài thân đá nếu không co.
 * viTri: toạ độ đỉnh (x, y, z liên tiếp) của khối; chiSo: chỉ số tam giác (thiếu = mỗi 3 đỉnh một tam giác).
 * Bước 1 co theo hộp bao từng trục; bước 2 coi khối là lồi, thử các điểm mép vùng rải với mặt phẳng từng tam giác,
 * còn điểm nào ra ngoài (chừa lề LE_KHOI) thì co tiếp 10 % một lần.
 */
export const LE_KHOI = 0.03;
export function khungBaoThe(viTri: ArrayLike<number>, chiSo?: ArrayLike<number> | null): KhungBaoThe {
  const giuNguyen = { sX: 1, sY: 1, sZ: 1, x: 0, y: 0, z: 0 };
  const n = Math.floor(viTri.length / 3);
  if (n < 4) return giuNguyen;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], tam = [0, 0, 0];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const v = viTri[i * 3 + k]!;
    if (!Number.isFinite(v)) return giuNguyen;
    lo[k] = Math.min(lo[k]!, v); hi[k] = Math.max(hi[k]!, v); tam[k]! += v / n;
  }
  const nua = (k: number) => (hi[k]! - lo[k]!) / 2;
  const giua = (k: number) => (hi[k]! + lo[k]!) / 2;
  // 0,62 ngang, 0,6 dọc: chừa chỗ cho vật to (đám, ống) quanh tâm điểm rải.
  let sX = Math.min(1, (nua(0) * 0.62) / VUNG_RAI.r);
  let sZ = Math.min(1, (nua(2) * 0.62) / VUNG_RAI.r);
  let sY = Math.min(1, (nua(1) * 0.6) / VUNG_RAI.y);
  // Tâm ngang: giữa hộp bao (viên đối xứng = 0). Dọc: vùng rải còn trọn trong khối thì giữ 0 (độ sâu biểu kiến như cũ).
  const x = Math.abs(giua(0)) < 1e-6 ? 0 : giua(0), z = Math.abs(giua(2)) < 1e-6 ? 0 : giua(2);
  const h = VUNG_RAI.y * sY;
  const y = -h >= lo[1]! + 0.05 && h <= hi[1]! - 0.05 ? 0 : giua(1);

  // Mặt phẳng các tam giác, pháp tuyến hướng ra ngoài (so với trọng tâm đỉnh).
  const mat: number[] = [];
  const soTg = chiSo ? Math.floor(chiSo.length / 3) : Math.floor(n / 3);
  const dinh = (t: number, j: number) => (chiSo ? chiSo[t * 3 + j]! : t * 3 + j) * 3;
  for (let t = 0; t < soTg; t++) {
    const a = dinh(t, 0), b = dinh(t, 1), c = dinh(t, 2);
    const ux = viTri[b]! - viTri[a]!, uy = viTri[b + 1]! - viTri[a + 1]!, uz = viTri[b + 2]! - viTri[a + 2]!;
    const wx = viTri[c]! - viTri[a]!, wy = viTri[c + 1]! - viTri[a + 1]!, wz = viTri[c + 2]! - viTri[a + 2]!;
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) continue;
    nx /= l; ny /= l; nz /= l;
    let d = nx * viTri[a]! + ny * viTri[a + 1]! + nz * viTri[a + 2]!;
    if (nx * tam[0]! + ny * tam[1]! + nz * tam[2]! > d) { nx = -nx; ny = -ny; nz = -nz; d = -d; }
    mat.push(nx, ny, nz, d);
  }
  const vua = () => {
    for (let a = 0; a < 16; a++) {
      const co = Math.cos((a / 16) * Math.PI * 2), si = Math.sin((a / 16) * Math.PI * 2);
      for (const fy of [-1, 0, 1]) {
        const px = x + co * VUNG_RAI.r * sX, py = y + fy * VUNG_RAI.y * sY, pz = z + si * VUNG_RAI.r * sZ;
        for (let m = 0; m < mat.length; m += 4) {
          if (mat[m + 3]! - (mat[m]! * px + mat[m + 1]! * py + mat[m + 2]! * pz) < LE_KHOI) return false;
        }
      }
    }
    return true;
  };
  for (let lan = 0; lan < 24 && mat.length && !vua(); lan++) { sX *= 0.9; sY *= 0.9; sZ *= 0.9; }
  return { sX, sY, sZ, x, y, z };
}

// Phần thuần của hai bàn 3D Xưởng (ban-phan-loai.ts, ban-phan-cap.ts): bố cục khay / trạm, đường cung, nhún,
// tween máy quay quỹ đạo, đồng hồ hoạt cảnh chạy trong vòng vẽ theo yêu cầu. Không import three, không DOM:
// thử bằng node (ban-thuan.test.ts). Mọi hàm trả số hữu hạn (đầu vào NaN/Inf được kẹp hoặc thay bằng mặc định),
// vì kết quả đi thẳng vào vị trí vật và máy quay.
import type { QuyDao } from './thuan.ts';

const huu = (x: number, d = 0) => (Number.isFinite(x) ? x : d);
export const kep = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : Number.isFinite(x) ? x : a);
export const kep01 = (x: number) => kep(huu(x), 0, 1);

/** Ease vào ra (bậc ba) và ease ra (bậc ba), đầu vào kẹp [0, 1]. */
export const emVaoRa = (p: number) => { const x = kep01(p); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
export const emRa = (p: number) => 1 - (1 - kep01(p)) ** 3;

// ---------- Bàn phân loại ----------

/** Khoảng cách tâm hai khay liền nhau (đơn vị cảnh). */
export const BUOC_KHAY = 1.5;
/** Số mẫu tối đa dựng 3D trên một khay (khay có nhiều mẫu hơn vẫn đủ ở danh sách DOM). */
export const MAU_TOI_DA_KHAY = 3;

/** Khoảng cách tâm hai hàng khay khi bàn xếp nhiều hàng (khung hẹp). */
export const BUOC_HANG = 1.55;

/**
 * Số cột khay theo tỉ lệ khung (w/h): khung rộng xếp một hàng; khung hẹp (điện thoại) từ 3 khay xếp hai hàng, khay to
 * gần gấp đôi và nhãn đọc được.
 */
export function soCotKhay(n: number, tiLe: number): number {
  const so = Math.max(1, Math.floor(huu(n, 1)));
  if (so <= 2 || huu(tiLe, 2) >= 1.9) return so;
  return Math.ceil(so / 2);
}

/**
 * Tâm khay thứ i trong n khay, xếp `cot` cột (mặc định một hàng) (x, z). Một hàng: cong nhẹ về phía sau ở hai đầu.
 * Nhiều hàng: lưới, hàng cuối ít khay hơn thì căn giữa, hàng đầu ở phía sau.
 */
export function viTriKhay(n: number, i: number, cot?: number): [number, number] {
  const so = Math.max(1, Math.floor(huu(n, 1)));
  const k = kep(Math.floor(huu(i)), 0, so - 1);
  const c = kep(Math.floor(huu(cot ?? so, so)), 1, so);
  if (c >= so) {
    const x = (k - (so - 1) / 2) * BUOC_KHAY;
    const lech = so > 1 ? (k - (so - 1) / 2) / ((so - 1) / 2) : 0; // −1 … 1
    return [x, -0.35 * lech * lech];
  }
  const hang = Math.ceil(so / c);
  const h = Math.floor(k / c);
  const trongHang = Math.min(c, so - h * c);
  return [((k % c) - (trongHang - 1) / 2) * BUOC_KHAY, (h - (hang - 1) / 2) * BUOC_HANG];
}

/** Vị trí mẫu j trong m mẫu của một khay, lệch từ tâm khay (x, z). Một mẫu ở giữa; nhiều mẫu xếp hàng ngang. */
export function viTriMauTrongKhay(m: number, j: number): [number, number] {
  const so = kep(Math.floor(huu(m, 1)), 1, MAU_TOI_DA_KHAY);
  const k = kep(Math.floor(huu(j)), 0, so - 1);
  if (so === 1) return [0, 0.05];
  const b = so === 2 ? 0.5 : 0.4;
  return [(k - (so - 1) / 2) * b, 0.05 + (k % 2 ? -0.12 : 0.06)];
}

/** Nửa bề ngang của bàn khay (cot cột; mặc định một hàng n khay), để máy quay nhìn toàn bàn vừa khung. */
export const banKinhBan = (n: number, cot?: number) => {
  const so = Math.max(1, Math.floor(huu(n, 1)));
  return (kep(Math.floor(huu(cot ?? so, so)), 1, so) * BUOC_KHAY) / 2 + 0.2;
};
/** Nửa chiều sâu của bàn khay (gồm khay sâu 1 và nhãn trước khay), cot cột. */
export const nuaSauBan = (n: number, cot?: number) => {
  const so = Math.max(1, Math.floor(huu(n, 1)));
  const hang = Math.ceil(so / kep(Math.floor(huu(cot ?? so, so)), 1, so));
  return ((hang - 1) * BUOC_HANG) / 2 + 0.75;
};

// ---------- Đường cung, nhún ----------

/**
 * Điểm trên đường cung từ a tới b ở tiến độ p (0–1): vị trí ease ra, độ cao cộng caoNhac·sin(πp_thô) (nhấc rồi hạ).
 * Ghi vào out, trả out. Không cấp phát.
 */
export function diemCung(
  a: ArrayLike<number>, b: ArrayLike<number>, caoNhac: number, p: number, out: [number, number, number] = [0, 0, 0],
): [number, number, number] {
  const tho = kep01(p);
  const e = emRa(tho);
  const nhac = Math.sin(tho * Math.PI) * huu(caoNhac);
  out[0] = huu(a[0]!) + (huu(b[0]!) - huu(a[0]!)) * e;
  out[1] = huu(a[1]!) + (huu(b[1]!) - huu(a[1]!)) * e + nhac;
  out[2] = huu(a[2]!) + (huu(b[2]!) - huu(a[2]!)) * e;
  return out;
}

/** Nhún khi vừa được đặt lên: lún xuống rồi nảy nhẹ, về đúng 0 ở p = 1. Trả độ dịch dọc (âm = lún) theo biên độ. */
export function nhun(p: number, bienDo = 0.06): number {
  const x = kep01(p);
  if (x >= 1) return 0;
  return -huu(bienDo) * Math.sin(x * Math.PI * 2) * (1 - x) * (x < 0.5 ? 1 : 0.45);
}

/** Xung sáng: lên nhanh, tắt chậm; 0 ở hai đầu, đỉnh 1 quanh p ≈ 0,15. */
export function xungSang(p: number): number {
  const x = kep01(p);
  if (x <= 0 || x >= 1) return 0;
  return x < 0.15 ? x / 0.15 : (1 - (x - 0.15) / 0.85) ** 2;
}

// ---------- Máy quay ----------

/** Góc a → b theo đường ngắn nhất (rad). */
export function gocGanNhat(a: number, b: number): number {
  const d = ((((huu(b) - huu(a)) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return huu(a) + d;
}

/** Trộn hai quỹ đạo ở tiến độ p (đã ease bên ngoài). Góc ngang đi đường ngắn nhất. Ghi vào out. */
export function tronQuyDao(a: QuyDao, b: QuyDao, p: number, out: QuyDao): QuyDao {
  const k = kep01(p);
  const l = (x: number, y: number) => huu(x) + (huu(y) - huu(x)) * k;
  out.nhin[0] = l(a.nhin[0], b.nhin[0]);
  out.nhin[1] = l(a.nhin[1], b.nhin[1]);
  out.nhin[2] = l(a.nhin[2], b.nhin[2]);
  out.ngang = l(a.ngang, gocGanNhat(a.ngang, b.ngang));
  out.cao = l(a.cao, b.cao);
  out.cach = Math.max(0.1, l(a.cach, b.cach));
  return out;
}

export const saoQuyDao = (q: QuyDao): QuyDao => ({ nhin: [q.nhin[0], q.nhin[1], q.nhin[2]], ngang: q.ngang, cao: q.cao, cach: q.cach });

/**
 * Lệch quỹ đạo theo con trỏ (rê chuột / kéo): u, v là vị trí con trỏ chuẩn hoá trong khung (−1 … 1).
 * Trả [lệch ngang, lệch cao] (rad), giới hạn nhỏ để chỉ "xoay nhẹ".
 */
export function lechTheoTro(u: number, v: number, ngangToiDa = 0.22, caoToiDa = 0.1): [number, number] {
  return [kep(huu(u), -1, 1) * ngangToiDa, -kep(huu(v), -1, 1) * caoToiDa];
}

// ---------- Bàn phân cấp ----------

/** Bán kính vòng đặt các trạm quanh tâm bàn. */
export const BAN_KINH_TRAM = 2.4;

/** Tâm trạm i trong n trạm: chia đều trên vòng tròn, trạm 0 ở phía trước (gần máy quay, +z). (x, z) */
export function viTriTram(n: number, i: number): [number, number] {
  const so = Math.max(1, Math.floor(huu(n, 1)));
  const k = kep(Math.floor(huu(i)), 0, so - 1);
  const g = (k / so) * Math.PI * 2;
  return [BAN_KINH_TRAM * Math.sin(g), BAN_KINH_TRAM * Math.cos(g)];
}

/** Quỹ đạo máy quay nhìn trạm i: đứng ngoài vòng, phía sau trạm tính từ tâm bàn, nhìn xuống trạm. */
export function quyDaoTram(n: number, i: number): QuyDao {
  const [x, z] = viTriTram(n, i);
  const ngang = Math.atan2(x, z); // máy quay ở phía ngoài, cùng hướng với trạm
  return { nhin: [x, 0.25, z], ngang, cao: 0.62, cach: 3.1 };
}

/** Thời gian bay máy quay giữa hai trạm (ms): 500–700 ms theo khoảng góc phải đi. */
export function msBayTram(n: number, tu: number, toi: number): number {
  const so = Math.max(1, Math.floor(huu(n, 1)));
  const buoc = Math.abs(((((Math.floor(huu(toi)) - Math.floor(huu(tu))) % so) + so) % so));
  const xa = Math.min(buoc, so - buoc) / Math.max(1, so / 2); // 0 … 1
  return Math.round(500 + 200 * kep01(xa));
}

/**
 * Hạt thứ i trong chuỗi n hạt trên dây võng (cùng công thức với hình 2D: t từ giữa ra, dây parabol).
 * Trả (x, y) trong hệ của dây, dây dài `dai`, độ võng `vong`. toiDa: số hạt tối đa của chuỗi.
 */
export function viTriHat(n: number, i: number, toiDa: number, dai = 1.6, vong = 0.22): [number, number] {
  const so = Math.max(1, Math.floor(huu(n, 1)));
  const td = Math.max(1, Math.floor(huu(toiDa, 1)));
  const k = kep(Math.floor(huu(i)), 0, so - 1);
  const t = so === 1 ? 0.5 : 0.5 + (k - (so - 1) / 2) * (1 / (td + 1));
  return [(t - 0.5) * huu(dai, 1.6), -4 * huu(vong) * t * (1 - t)];
}

// ---------- Đồng hồ hoạt cảnh ----------

/**
 * Hoạt cảnh chạy trong capNhat của vòng vẽ (không rAF riêng). Mỗi hoạt cảnh có thời lượng và trễ; gọi buoc(t)
 * mỗi khung với thời gian rAF (ms): gọi f(p) cho hoạt cảnh đã bắt đầu, xoá hoạt cảnh xong. Trả true khi còn hoạt cảnh.
 * Thêm với cùng khoá thì hoạt cảnh cũ bị thay (gọi f(1) của cái cũ trước để vật về trạng thái cuối).
 */
export type DongHo = {
  them(khoa: string, ms: number, f: (p: number) => void, tre?: number): void;
  /** Kết thúc ngay mọi hoạt cảnh (gọi f(1)). */
  xongHet(): void;
  buoc(t: number): boolean;
  readonly so: number;
};

export function taoDongHo(): DongHo {
  type Muc = { ms: number; tre: number; f: (p: number) => void; bd: number | null };
  const ds = new Map<string, Muc>();
  return {
    them(khoa, ms, f, tre = 0) {
      const cu = ds.get(khoa);
      if (cu) cu.f(1);
      ds.set(khoa, { ms: Math.max(1, huu(ms, 1)), tre: Math.max(0, huu(tre)), f, bd: null });
    },
    xongHet() {
      const cu = [...ds.values()];
      ds.clear();
      for (const m of cu) m.f(1);
    },
    buoc(t) {
      const bay = huu(t);
      for (const [k, m] of ds) {
        if (m.bd === null) m.bd = bay;
        const p = (bay - m.bd - m.tre) / m.ms;
        if (p < 0) { m.f(0); continue; }
        m.f(kep01(p));
        if (p >= 1) ds.delete(k);
      }
      return ds.size > 0;
    },
    get so() { return ds.size; },
  };
}

/**
 * Cự ly để một hộp nửa rộng × nửa cao (nhìn từ trước) vừa khung: khớp theo chiều chật hơn (fov dọc, độ; tỉ lệ w/h).
 * Khác cachVuaKhung (khối cầu): hàng khay dài và thấp, khớp theo khối cầu thì lùi quá xa trên khung rộng.
 */
export function cachVuaHop(nuaRong: number, nuaCao: number, fovDo: number, tiLe: number, le = 1.08): number {
  const fv = (kep(huu(fovDo, 30), 5, 120) * Math.PI) / 180;
  const fh = 2 * Math.atan(Math.tan(fv / 2) * kep(huu(tiLe, 1), 0.2, 6));
  const c = Math.max(Math.max(0, huu(nuaRong)) / Math.tan(fh / 2), Math.max(0, huu(nuaCao)) / Math.tan(fv / 2));
  return Math.max(0.5, c * Math.max(1, huu(le, 1)));
}

/**
 * Cự ly nhỏ nhất để mọi điểm (toạ độ cảnh) lọt khung khi máy quay nhìn `nhin` ở góc cao `cao`, góc ngang lấy lần lượt
 * từng giá trị của `ngangs` (gồm cả lệch theo con trỏ) — phép chiếu phối cảnh thật, không xấp xỉ hộp: điểm gần máy
 * (nhãn khay phía trước, khay hai đầu khi xoay ngang) cũng được tính. `le` < 1 chừa lề (0,92 = điểm xa nhất ở 92% nửa khung).
 */
export function cachVuaDiem(
  diem: ReadonlyArray<ArrayLike<number>>, nhin: ArrayLike<number>, cao: number, ngangs: ReadonlyArray<number>,
  fovDo: number, tiLe: number, le = 0.92,
): number {
  const fv = (kep(huu(fovDo, 30), 5, 120) * Math.PI) / 180;
  const k = kep(huu(le, 0.92), 0.3, 1);
  const tv = Math.tan(fv / 2) * k;
  const th = Math.tan(fv / 2) * kep(huu(tiLe, 1), 0.2, 6) * k;
  const sc = Math.sin(huu(cao)), cc = Math.cos(huu(cao));
  let c = 0.5;
  for (const ng0 of ngangs.length ? ngangs : [0]) {
    const ng = huu(ng0), sn = Math.sin(ng), cn = Math.cos(ng);
    for (const p of diem) {
      const x = huu(p[0]!) - huu(nhin[0]!), y = huu(p[1]!) - huu(nhin[1]!), z = huu(p[2]!) - huu(nhin[2]!);
      const sau = x * cc * sn + y * sc + z * cc * cn; // về phía máy quay
      const ngang = x * cn - z * sn;
      const doc = -x * sc * sn + y * cc - z * sc * cn;
      c = Math.max(c, Math.abs(ngang) / th + sau, Math.abs(doc) / tv + sau);
    }
  }
  return c;
}

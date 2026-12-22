// Cảnh "bazan-mang" (dung nham bazan chở đá từ sâu lên) của Bàn nuôi tinh thể: phần dùng chung cho cảnh 2D (canh-2d.ts)
// và bình 3D (src/3d/nuoi/binh.ts). Hàm thuần, test ở bazan-mang.test.ts.
// Bẫy khoa học cảnh phải giữ: ba đá KHÔNG kết tinh từ bazan và không mọc chung một chỗ. Tinh thể chỉ lớn trong giai đoạn
// "mọc", tại chỗ ở dưới sâu (peridot trong khối nhân lớp phủ; sapphire trong khối magma felsic kiềm ở vỏ dưới, theo một
// mô hình đề xuất; zircon ở vùng "nơi kết tinh chưa rõ"). Dung nham bazan kiềm chỉ vớt chúng lên (giai đoạn "sau" thứ
// nhất), rồi phong hoá dồn vào sa khoáng (giai đoạn "sau" thứ hai): sapphire, peridot ở sườn đồi, zircon ở lòng suối.
// Không có bazan kiềm phun (chất `bazan-kiem` = không): ống tối mãi, tinh thể nằm yên dưới sâu.
import type { DangNuoi } from './logic.ts';
import type { TrangThaiCanh } from './canh.ts';

export type LoaiDa = 'sapphire' | 'zircon' | 'peridot';

/** Đá vẽ trên cảnh. `chinh`: đá của kết quả (màu, dạng theo kết quả); đá phụ vẽ nhỏ, màu minh hoạ cố định. */
export type DaCanh = { loai: LoaiDa; dang: DangNuoi; mau: string; chinh: boolean };

export const DANG_DA: Record<LoaiDa, DangNuoi> = { sapphire: 'thung-luc-giac', zircon: 'lang-tru-bon-phuong', peridot: 'manh-mon' };
/** Màu minh hoạ của đá phụ (theo màu kết quả cùng tên trong bazan-tay-nguyen.yaml). */
export const MAU_DA: Record<LoaiDa, string> = { sapphire: '#2f62b8', zircon: '#9a4a2a', peridot: '#9ab52f' };
/** Độ sâu nơi mọc, 0 = mặt đất, 1 = đáy cảnh. */
export const SAU_DA: Record<LoaiDa, number> = { sapphire: 0.5, zircon: 0.58, peridot: 0.82 };
/** Chỗ ngồi trong ống (cách đầu dòng dung nham) để ba đá không chồng lên nhau. */
const LECH: Record<LoaiDa, number> = { sapphire: 0.03, zircon: 0.1, peridot: 0.17 };
const THU_TU: readonly LoaiDa[] = ['sapphire', 'zircon', 'peridot'];

const kep = (x: number) => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0);
const muot = (x: number) => { const y = kep(x); return y * y * (3 - 2 * y); };

function co(s: Pick<TrangThaiCanh, 'lo'>, ma: string): boolean {
  return (s.lo.find((l) => l.ma === ma)?.nac ?? 'khong') !== 'khong';
}

/** Có đợt bazan kiềm phun (điều kiện trên kệ). */
export function coBazanKiem(s: Pick<TrangThaiCanh, 'lo'>): boolean {
  return co(s, 'bazan-kiem');
}

function loaiCuaDang(d: DangNuoi): LoaiDa {
  return d === 'manh-mon' ? 'peridot' : d === 'lang-tru-bon-phuong' ? 'zircon' : 'sapphire';
}

/**
 * Đá có trên cảnh. Bài chưa ghi (dang null) hay kết quả không có tinh thể: không đá nào, trừ khi kết quả không có tinh
 * thể vì tắt bazan kiềm: lúc đó vẽ đá của `ketQuaPhun` (kết quả của cùng kệ nếu bazan kiềm phun), nằm yên dưới sâu.
 * Đá chính theo dạng, màu của kết quả; đá phụ theo kệ (zirconi → zircon; magie và sắt → peridot; nhôm → sapphire). Bảng
 * kết quả bazan-tay-nguyen.yaml giữ cho đá phụ theo kệ khớp chữ kết quả (kết quả chỉ một đá ghi "không" cho chất của
 * đá kia).
 */
export function daTrenCanh(s: Pick<TrangThaiCanh, 'dang' | 'mau' | 'lo' | 'ketQuaPhun'>): DaCanh[] {
  const kq = s.dang === 'khong' && !coBazanKiem(s) ? s.ketQuaPhun ?? null : s.dang && s.dang !== 'khong' ? { dang: s.dang, mau: s.mau } : null;
  if (!kq) return [];
  const theoKe = new Set<LoaiDa>();
  if (co(s, 'al')) theoKe.add('sapphire');
  if (co(s, 'zr')) theoKe.add('zircon');
  if (co(s, 'mg') && co(s, 'fe')) theoKe.add('peridot');
  const chinh = loaiCuaDang(kq.dang);
  theoKe.delete(chinh);
  const ra: DaCanh[] = [{ loai: chinh, dang: kq.dang, mau: kq.mau ?? MAU_DA[chinh], chinh: true }];
  for (const l of THU_TU) if (theoKe.has(l)) ra.push({ loai: l, dang: DANG_DA[l], mau: MAU_DA[l], chinh: false });
  return ra;
}

export type PhaBazan = {
  /** Tầng đá, túi magma felsic hiện dần (giai đoạn chuẩn bị). */
  hien: number;
  /** Bazan tholeiit tràn từ khe nứt (không chở gì). */
  tholeiit: number;
  /** Đầu dòng bazan kiềm trong ống: 0 đáy, 1 mặt đất. */
  dau: number;
  /** Bazan kiềm tràn ra mặt đất quanh miệng ống. */
  tran: number;
  /** Dung nham nóng (đỏ cam) 0–1; nguội thành bazan đen. */
  nong: number;
  /** Bazan trên mặt mục thành đất đỏ. */
  muc: number;
  /** Đá rời đá mẹ, theo nước tới sa khoáng. */
  sa: number;
};

/** Diễn biến của cảnh theo vai giai đoạn (gd 0–3) và phần đã qua của dãy giai đoạn cùng vai. */
export function phaBazan(gd: number, s: Pick<TrangThaiCanh, 'trong' | 'trongVai' | 'lo'>): PhaBazan {
  const kiem = coBazanKiem(s);
  const v = kep(s.trongVai ?? s.trong);
  const hien = gd === 0 ? kep(s.trong) : 1;
  // Hai giai đoạn "sau": nửa đầu phun trào, nửa sau phong hoá.
  const p1 = gd >= 3 ? kep(v * 2) : 0;
  const p2 = gd >= 3 ? kep(v * 2 - 1) : 0;
  const tholeiit = kep(p1 / 0.3);
  const dau = kiem ? muot((p1 - 0.3) / 0.5) : 0;
  const tran = kiem ? kep((p1 - 0.8) / 0.2) : 0;
  const nong = kiem && gd >= 3 ? (p2 > 0 ? 1 - kep(p2 / 0.3) : kep((p1 - 0.3) / 0.1)) : 0;
  const muc = kep((p2 - 0.3) / 0.5);
  const sa = kiem ? muot((p2 - 0.35) / 0.55) : 0;
  return { hien, tholeiit, dau, tran, nong, muc, sa };
}

export type ViTriDa = {
  /** Độ sâu hiện giờ (0 mặt đất, 1 đáy). */
  sau: number;
  /** Đã rời nơi mọc, vào ống (0–1): cảnh dời ngang từ nơi mọc vào ống. */
  vao: number;
  /** Tới sa khoáng (0–1). */
  sa: number;
  /** Mặt rỗ vì dung nham ăn mòn (0–1). */
  mon: number;
};

/** Vị trí một đá: nằm ở nơi mọc tới khi đầu dòng bazan kiềm tới độ sâu của nó, rồi theo dòng lên, rồi xuống sa khoáng. */
export function viTriDa(loai: LoaiDa, p: PhaBazan): ViTriDa {
  const d0 = SAU_DA[loai];
  const dau = 1 - p.dau; // độ sâu của đầu dòng
  const sau = p.dau > 0 ? Math.min(d0, dau + LECH[loai]) : d0;
  const di = d0 - sau;
  return { sau, vao: kep(di / 0.1), sa: p.sa, mon: kep(di / (d0 * 0.5)) };
}

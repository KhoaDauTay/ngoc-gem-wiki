// Trang /lich-su/ (review-san-pham.md mục 2.11): kiểu xem "Theo đá" và gộp lượt bỏ dở ở dòng thời gian.
// Hàm thuần, không đụng DOM hay localStorage: trang truyền sổ (docSo()) và bảng dụng cụ theo đá dựng lúc build.
import type { BanGhi, LoaiTro } from './luu';

/** Trò câu hỏi: lượt không có đá chính, đá nằm trong `daKhac`. */
const TRO_CAU_HOI: ReadonlySet<LoaiTro> = new Set(['that-gia', 'thuat-ngu', 'nguon-goc']);

/** Khoá ô dụng cụ của một bản ghi: mã dụng cụ Xưởng, hay tên bàn (mỗi bàn một ô). Không phải lần đo thì null. */
export function khoaO(b: Pick<BanGhi, 'tro' | 'rieng'>): string | null {
  if (b.tro === 'xuong') return typeof b.rieng?.dungCu === 'string' ? b.rieng.dungCu : null;
  if (b.tro === 'phan-loai' || b.tro === 'phan-cap') return b.tro;
  return null;
}

export type ODungCu = {
  /** Mã dụng cụ Xưởng, 'phan-loai' hay 'phan-cap'. */
  ma: string;
  /** Lần đo mới nhất; null = chưa thử. */
  moi: BanGhi | null;
  /** Số dòng (phiên) đã đo với dụng cụ này trên đá. */
  soPhien: number;
};
export type DongTro = { tro: LoaiTro; so: number; dung: number; cuoi: number };
export type TheDa = {
  slug: string;
  /** Lần ghi cuối của mọi dòng liên quan tới đá, ms. */
  cuoi: number;
  /** Ô theo thứ tự `dungCuTheoDa[slug]`, rồi ô của dụng cụ đã đo mà không nằm trong danh sách (vd. bàn phân cấp). */
  o: ODungCu[];
  /** Lượt game có đá này, theo thứ tự trò trong `TRO_GAME`. */
  game: DongTro[];
};

const TRO_GAME: LoaiTro[] = ['ca-kiem-dinh', 'that-gia', 'thuat-ngu', 'nguon-goc'];

/** Bản ghi có liên quan tới đá `slug` không. Ca kiểm định chỉ tính đá đáp án (đá khách gọi tên không tính). */
export function coDa(b: Pick<BanGhi, 'tro' | 'da' | 'daKhac'>, slug: string): boolean {
  if (b.da === slug) return true;
  return TRO_CAU_HOI.has(b.tro) && !!b.daKhac?.includes(slug);
}

/**
 * Gom sổ thành thẻ theo đá, đá mới đụng tới trước. `dungCuTheoDa`: slug → mã dụng cụ thử được (thứ tự hiện ô).
 * `loc.tro`: chỉ đá có ít nhất một dòng của trò đó. `loc.da`: chỉ thẻ của đá đó, có cả khi chưa có dòng nào
 * (ô trống dẫn thẳng tới dụng cụ), miễn là đá có trong `dungCuTheoDa`.
 */
export function gomTheoDa(so: readonly BanGhi[], dungCuTheoDa: Readonly<Record<string, readonly string[]>>, loc: { tro?: LoaiTro | ''; da?: string } = {}): TheDa[] {
  const theo = new Map<string, BanGhi[]>();
  const them = (slug: string, b: BanGhi) => {
    const ds = theo.get(slug);
    if (ds) { if (!ds.includes(b)) ds.push(b); } else theo.set(slug, [b]);
  };
  for (const b of so) {
    if (b.da) them(b.da, b);
    if (TRO_CAU_HOI.has(b.tro)) for (const s of b.daKhac ?? []) them(s, b);
  }
  if (loc.da && !theo.has(loc.da) && loc.da in dungCuTheoDa) theo.set(loc.da, []);

  const kq: TheDa[] = [];
  for (const [slug, ds] of theo) {
    if (loc.da && slug !== loc.da) continue;
    if (loc.tro && ds.length && !ds.some((b) => b.tro === loc.tro)) continue;
    if (loc.tro && !ds.length) continue;
    const thuTu = dungCuTheoDa[slug] ?? [];
    const o = new Map<string, ODungCu>(thuTu.map((ma) => [ma, { ma, moi: null, soPhien: 0 }]));
    const game = new Map<LoaiTro, DongTro>();
    let cuoi = 0;
    for (const b of ds) {
      cuoi = Math.max(cuoi, b.cuoi);
      const k = khoaO(b);
      if (k) {
        const c = o.get(k) ?? { ma: k, moi: null, soPhien: 0 };
        c.soPhien++;
        if (!c.moi || b.cuoi >= c.moi.cuoi) c.moi = b;
        o.set(k, c);
      } else if (TRO_GAME.includes(b.tro)) {
        const g = game.get(b.tro) ?? { tro: b.tro, so: 0, dung: 0, cuoi: 0 };
        g.so++;
        if (b.ket === 'dung') g.dung++;
        g.cuoi = Math.max(g.cuoi, b.cuoi);
        game.set(b.tro, g);
      }
    }
    kq.push({ slug, cuoi, o: [...o.values()], game: TRO_GAME.flatMap((t) => (game.has(t) ? [game.get(t)!] : [])) });
  }
  return kq.sort((a, b) => b.cuoi - a.cuoi || a.slug.localeCompare(b.slug));
}

/** Lượt câu hỏi bỏ dở mà chưa được điểm nào ("Dừng ở câu 1/10, đúng 0"). */
export const laBoDo = (b: Pick<BanGhi, 'tro' | 'ket' | 'diem'>) => TRO_CAU_HOI.has(b.tro) && b.ket === 'do' && !b.diem;

export type MucDong<T> = { mot: T } | { gop: T[] };
/** Gộp các phần tử `laGop` liền nhau (từ `toiThieu` cái trở lên) thành một mục; còn lại giữ nguyên thứ tự. */
export function gopLienNhau<T>(ds: readonly T[], laGop: (t: T) => boolean, toiThieu = 2): MucDong<T>[] {
  const kq: MucDong<T>[] = [];
  let cum: T[] = [];
  const xa = () => {
    if (cum.length >= toiThieu) kq.push({ gop: cum });
    else for (const t of cum) kq.push({ mot: t });
    cum = [];
  };
  for (const t of ds) {
    if (laGop(t)) cum.push(t);
    else { xa(); kq.push({ mot: t }); }
  }
  xa();
  return kq;
}

const PHUT = 60_000;
const GIO = 60 * PHUT;
/**
 * "Vừa xong", "5 phút trước", "3 giờ trước", "Hôm qua", "4 ngày trước"; từ 30 ngày trở lên trả null (trang in ngày).
 * Hôm qua tính theo ngày lịch giờ máy, không theo 24 giờ.
 */
export function thoiGianTuongDoi(t: number, bay: number): string | null {
  const lech = Math.max(0, bay - t);
  if (lech < PHUT) return 'Vừa xong';
  if (lech < GIO) return `${Math.floor(lech / PHUT)} phút trước`;
  const dau = (x: number) => { const d = new Date(x); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const ngay = Math.round((dau(bay) - dau(t)) / (24 * GIO));
  if (ngay === 0) return `${Math.floor(lech / GIO)} giờ trước`;
  if (ngay === 1) return 'Hôm qua';
  if (ngay < 30) return `${ngay} ngày trước`;
  return null;
}

/** Cắt chuỗi tóm tắt cho ô nhỏ, ở ranh giới từ, thêm "…". */
export function tomNgan(s: string, toiDa = 70): string {
  const t = s.trim();
  if (t.length <= toiDa) return t;
  const cat = t.slice(0, toiDa);
  const i = cat.lastIndexOf(' ');
  return `${(i > toiDa * 0.6 ? cat.slice(0, i) : cat).replace(/[\s,.;:–-]+$/, '')}…`;
}

// Tủ dụng cụ phụ của bàn thẩm định (review-san-pham.md 2.7): phần thuần, không đụng DOM, test node chạy được.
// - Ba dụng cụ Xưởng mà giá 6 dụng cụ chưa có và có dữ liệu cho nhiều mẫu: kính quang phổ, kính lọc Chelsea, cân thuỷ
//   tĩnh. Kính hiển vi không vào tủ: trùng việc với kính lúp, và nó đọc bao thể nguyên văn chưa che tên
//   (du-lieu-bao-the-goc.json) nên lộ đáp án.
// - Dụng cụ Xưởng nhận bản sao mẫu đã che tên (daChoTuPhu): tên = "mẫu này", slug = "mau", bỏ tên Việt, tên tiếng Anh; chữ bài trong hàng
//   quang phổ, Chelsea qua taoCheTen rồi bỏ phần "(ẩn tên)"; hàng quang phổ chỉ tả bằng chữ (không số nm) bị bỏ.
// - Dòng sổ: "<Tên dụng cụ>: <kết quả ngắn của dụng cụ>", một dòng mỗi dụng cụ, đo lại thì thay tại chỗ (sapSo).
// Không chấm điểm, không gạch nghi vấn (luật V15). Import nội bộ có đuôi .ts để test chạy bằng node.
import { AN_TEN, taoCheTen } from '../bang-kiem-dinh.ts';
import type { DaGame } from '../kiem-dinh.ts';
import type { ChelseaBai, QuangPhoBai, ThemXuongDa } from '../doc-xuong.ts';
import { THEO_MA, type MaXuong } from '../../xuong/hop-dong.ts';

export const MA_TU_PHU = ['quang-pho', 'chelsea', 'can-thuy-tinh'] as const satisfies readonly MaXuong[];
export type MaTuPhu = (typeof MA_TU_PHU)[number];
export const laMaTuPhu = (s: string): s is MaTuPhu => (MA_TU_PHU as readonly string[]).includes(s);

/** Tên trên nút và đầu dòng sổ: lấy từ danh mục Xưởng (một nguồn tên). */
export const tenTuPhu = (ma: MaTuPhu): string => THEO_MA.get(ma)?.ten ?? ma;

/** Tên mẫu đưa cho dụng cụ Xưởng (chữ thường: dụng cụ viết "cho mẫu này", "Mẫu theo bài (mẫu này)"). */
export const TEN_MAU = 'mẫu này';
/** Slug của bản sao: ba dụng cụ trong tủ không dùng slug, nhưng đổi luôn để không còn dấu vết nào của đáp án. */
export const SLUG_MAU = 'mau';

type DaXuong = DaGame & ThemXuongDa;

/** Hàm che mọi tên đá (tên chính, tên tiếng Anh, tên Việt) trong dữ liệu ca. */
export function taoCheTenDa(ds: readonly Pick<DaGame, 'ten' | 'tenEn' | 'tenViet'>[]): (s: string) => string {
  return taoCheTen(ds.flatMap((d) => [d.ten, d.tenEn ?? '', d.tenViet ?? '']));
}

/** Che tên rồi bỏ phần "(ẩn tên)" để chữ còn đọc được ("Spinel lam coban" thành "lam coban"). */
export function cheChu(che: (s: string) => string, s: string): string {
  return che(s).replaceAll(AN_TEN, ' ').replace(/\s+([,;:.])/g, '$1').replace(/\s{2,}/g, ' ').replace(/^[\s,;:.]+/, '').trim();
}

const cheDieuKien = (che: (s: string) => string, s: string | null) => (s ? cheChu(che, s) || null : null);

function cheQuangPho(che: (s: string) => string, v: QuangPhoBai | undefined): QuangPhoBai | undefined {
  if (!v) return undefined;
  // Hàng chỉ tả bằng chữ: dụng cụ sẽ viết "Bài chỉ tả bằng chữ" (nhắc tới bài, lộ mẫu thiếu số). Bỏ như không có.
  const hang = v.hang.filter((h) => h.kieu !== 'thieu-so')
    .map((h) => ({ ...h, chu: cheChu(che, h.chu), dieuKien: cheDieuKien(che, h.dieuKien) }));
  return hang.length ? { hang } : undefined;
}

function cheChelsea(che: (s: string) => string, v: ChelseaBai | undefined): ChelseaBai | undefined {
  if (!v?.hang.length) return undefined;
  return { hang: v.hang.map((h) => ({ ...h, chu: cheChu(che, h.chu), dieuKien: cheDieuKien(che, h.dieuKien) })) };
}

/** Bản sao mẫu cho dụng cụ Xưởng trong ca: không còn tên nào của đá. Số đo giữ nguyên. */
export function daChoTuPhu(d: DaGame, che: (s: string) => string): DaGame {
  const { tenEn: _en, tenViet: _viet, ...con } = d as DaXuong;
  const ra: DaXuong = { ...con, slug: SLUG_MAU, ten: TEN_MAU };
  const qp = cheQuangPho(che, (d as DaXuong).quangPho);
  const ch = cheChelsea(che, (d as DaXuong).chelsea);
  if (qp) ra.quangPho = qp; else delete ra.quangPho;
  if (ch) ra.chelsea = ch; else delete ra.chelsea;
  return ra;
}

/**
 * Mẫu có cho kết quả với dụng cụ phụ không (điều kiện canDuLieu của Xưởng, đọc trên bản đã che). Không có thì tủ chỉ
 * báo trung tính như giá chính ("Dụng cụ này không cho kết quả với mẫu."), không nhắc tới bài.
 */
export function coKetQuaTuPhu(ma: MaTuPhu, daChe: DaGame): boolean {
  return THEO_MA.get(ma)?.canDuLieu(daChe) ?? false;
}

/** Dòng sổ từ câu tóm tắt dụng cụ báo (taoTheoDoiDo). Bỏ chuỗi " · " và lặp chữ "qua kính lọc". */
export function dongSoPhu(ma: MaTuPhu, tom: string): string {
  let t = tom.replace(/\s+·\s+/g, ', ').trim();
  if (ma === 'chelsea') t = t.replace(/^qua kính lọc\s+/u, '');
  // Câu có nhãn biến thể ("Lam coban Lục Yên: hồng hoặc đỏ"): đưa nhãn vào ngoặc để dòng sổ chỉ một dấu hai chấm.
  const m = /^([^:]{1,60}):\s+(.+)$/u.exec(t);
  if (m) t = `${m[2]} (${m[1]!.charAt(0).toLocaleLowerCase('vi')}${m[1]!.slice(1)})`;
  return `${tenTuPhu(ma)}: ${t}`;
}

/** Dòng sổ của tủ phụ: `sau` = số dòng giá chính đã có lúc ghi lần đầu (giữ chỗ theo thời gian khi đo lại). */
export type DongPhu = { chu: string; sau: number };

/**
 * Thứ tự sổ theo thời gian (cũ trước): dòng giá chính theo `thuTu`, dòng tủ phụ chen vào sau đúng số dòng chính đã có
 * lúc ghi. Bên vẽ đảo ngược để dòng mới nhất lên đầu. `ma` = mã phép đo (giá chính) hoặc mã dụng cụ tủ phụ.
 */
export function sapSo<M extends string>(
  thuTu: readonly M[], ghi: ReadonlyMap<M, string>, phu: ReadonlyMap<string, DongPhu>,
): { chu: string; phu: boolean; ma: string }[] {
  const ra: { chu: string; phu: boolean; ma: string }[] = [];
  const dsPhu = [...phu.entries()];
  const chen = (i: number) => { for (const [ma, p] of dsPhu) if (Math.min(p.sau, thuTu.length) === i) ra.push({ chu: p.chu, phu: true, ma }); };
  thuTu.forEach((m, i) => {
    chen(i);
    const c = ghi.get(m);
    if (c) ra.push({ chu: c, phu: false, ma: m });
  });
  chen(thuTu.length);
  return ra;
}

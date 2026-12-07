// Tra đá theo số đo (chiết suất, tỷ trọng): hàm thuần, dùng chung cho Kho (/da/?cs=&tt=), tìm kiếm, Xưởng, bản đồ thông số.
// Khoảng của đá đọc bằng docThongSo (src/game/doc-thong-so.ts), kể cả dung sai lệch "(+0,08/−0,90)" và đoạn phụ.
// Đá khớp khi một đoạn của đá giao với [số − dung sai, số + dung sai]. Đá thiếu số của trường đang tra thì không khớp.
import { docThongSo, type Doan } from './game/doc-thong-so.ts';

export type { Doan };
export type TruongTra = 'cs' | 'tt';
export type SoTra = { cs?: number | null; tt?: number | null };
export type DungSai = { cs: number; tt: number };
export type DoanDa = { cs: Doan[] | null; tt: Doan[] | null };

/** Dung sai mặc định: chiết suất ±0,01 (cỡ sai số đọc khúc xạ kế), tỷ trọng ±0,05 (cân thuỷ tĩnh tại nhà). */
export const DUNG_SAI: DungSai = { cs: 0.01, tt: 0.05 };
/** Khoảng số hợp lý của ô nhập; ngoài khoảng coi như chưa nhập. */
export const GIOI_HAN: Record<TruongTra, { min: number; max: number }> = {
  cs: { min: 1, max: 3.5 },
  tt: { min: 0.5, max: 8 },
};

/** Đọc số người dùng gõ: nhận cả "1,76" lẫn "1.76", bỏ khoảng trắng. Không phải số dương thì null. */
export function docSoNhap(s: string | null | undefined): number | null {
  const t = (s ?? '').trim().replace(/\s+/g, '').replace(',', '.');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(t)) return null;
  const x = Number(t);
  return Number.isFinite(x) && x > 0 ? x : null;
}

/** Số đo của một trường, đã kiểm khoảng hợp lý. */
export function docSoTruong(truong: TruongTra, s: string | null | undefined): number | null {
  const x = docSoNhap(s);
  const g = GIOI_HAN[truong];
  return x !== null && x >= g.min && x <= g.max ? x : null;
}

/** Đoạn số của một chuỗi thongSo; trống hay không đọc được thì null. */
export const doanThongSo = (s: string | null | undefined): Doan[] | null => docThongSo(s).giaTri?.doan ?? null;

/** Đoạn chiết suất và tỷ trọng của một đá, từ thongSo. */
export const doanCuaDa = (t: { chietSuat?: string | null; tyTrong?: string | null }): DoanDa => ({
  cs: doanThongSo(t.chietSuat),
  tt: doanThongSo(t.tyTrong),
});

const tron = (x: number) => Math.round(x * 1e6) / 1e6;

/** Có đoạn nào của đá giao với [so − dungSai, so + dungSai] (chạm mép cũng tính). */
export function khopDoan(doan: Doan[] | null | undefined, so: number, dungSai: number): boolean {
  if (!doan?.length) return false;
  const lo = tron(so - Math.abs(dungSai)), hi = tron(so + Math.abs(dungSai));
  return doan.some((d) => d.min <= hi && lo <= d.max);
}

/** Đá khớp mọi số đang tra. Không tra số nào thì false (không có gì để so). */
export function khopDa(da: DoanDa, tra: SoTra, dungSai: DungSai = DUNG_SAI): boolean {
  const truong = (['cs', 'tt'] as const).filter((k) => tra[k] != null);
  if (!truong.length) return false;
  return truong.every((k) => khopDoan(da[k], tra[k]!, dungSai[k]));
}

/** Có số nào để tra không. */
export const coSoTra = (tra: SoTra) => tra.cs != null || tra.tt != null;

/** Số trong URL: dấu chấm, bỏ số 0 thừa (1.760 → "1.76"). */
export const soUrl = (x: number) => String(tron(x));

/** Khoảng "a-b" trong URL (chất lỏng nặng: chìm lọ nhẹ, nổi lọ nặng → tt=3.05-3.33): số giữa ± nửa khoảng. */
function docKhoang(truong: TruongTra, s: string | null | undefined): { so: number; dungSai: number } | null {
  const m = (s ?? '').trim().match(/^([\d.,]+)\s*[-–]\s*([\d.,]+)$/);
  if (!m) return null;
  const a = docSoTruong(truong, m[1]), b = docSoTruong(truong, m[2]);
  if (a == null || b == null || a === b) return null;
  return { so: tron((a + b) / 2), dungSai: tron(Math.abs(b - a) / 2) };
}

/** Đọc ?cs=&tt= (nhận cả dấu phẩy, và khoảng "a-b": khi đó trả thêm dung sai bằng nửa khoảng). */
export function docTraSoUrl(p: URLSearchParams): { cs: number | null; tt: number | null; dungSai: Partial<DungSai> } {
  const kq = { cs: null as number | null, tt: null as number | null, dungSai: {} as Partial<DungSai> };
  for (const k of ['cs', 'tt'] as const) {
    const khoang = docKhoang(k, p.get(k));
    if (khoang) { kq[k] = khoang.so; kq.dungSai[k] = khoang.dungSai; }
    else kq[k] = docSoTruong(k, p.get(k));
  }
  return kq;
}

/** URL Kho tra theo số đo: urlTraSo({ cs: 1.76, tt: 4 }) → "/da/?cs=1.76&tt=4". Không có số thì "/da/". */
export function urlTraSo(tra: SoTra, goc = '/da/'): string {
  const p = new URLSearchParams();
  if (tra.cs != null && Number.isFinite(tra.cs)) p.set('cs', soUrl(tra.cs));
  if (tra.tt != null && Number.isFinite(tra.tt)) p.set('tt', soUrl(tra.tt));
  const q = p.toString();
  return q ? `${goc}?${q}` : goc;
}

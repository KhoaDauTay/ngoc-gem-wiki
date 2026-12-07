// Bản đồ thông số (/ban-do-thong-so/): dựng "hộp" chiết suất × tỷ trọng của từng đá và bố cục SVG.
// Hàm thuần, không import astro: — dùng lúc build (vẽ khung tĩnh) và trong script trình duyệt (vẽ lại khi phóng, đổi cỡ).
// Số chỉ lấy từ chuỗi thongSo của bài qua docThongSo (src/game/doc-thong-so.ts); không thêm số ngọc học nào.
import { docThongSo, soViet, type Doan } from '../game/doc-thong-so.ts';

export type { Doan };
/** Quang tính để lọc: từ hàng "Quang tính" của bài, thiếu thì suy từ hệ tinh thể (quangTinhCua của game). */
export type LopQuang = 'dang-huong' | 'don-truc' | 'luong-truc' | 'khac';

export type HopDa = {
  id: string;
  ten: string;
  mau: string;
  cs: Doan[];
  tt: Doan[];
  csGoc: string;
  ttGoc: string;
  doCungGoc: string | null;
  /** Cờ "(cả nhóm)" trong chuỗi bài ghi: vẽ nét đứt. */
  caNhom: boolean;
  /** Giữa khoảng độ cứng Mohs; null = bài không ghi số. */
  doCung: number | null;
  quang: LopQuang;
};

export type VaoHop = {
  id: string;
  ten: string;
  mau: string;
  chietSuat?: string | null;
  tyTrong?: string | null;
  doCung?: string | null;
  quang?: LopQuang | null;
};

/** Bỏ đoạn nằm trọn trong đoạn khác (vd. "thường 1,490" trong 1,480–1,510), giữ thứ tự. */
export function gonDoan(ds: Doan[]): Doan[] {
  const kq: Doan[] = [];
  ds.forEach((d, i) => {
    const bi = ds.some((k, j) => j !== i && k.min <= d.min && d.max <= k.max && (k.min < d.min || d.max < k.max || j < i));
    if (!bi) kq.push({ min: d.min, max: d.max });
  });
  return kq;
}

/** Một đá → hộp. Thiếu (hoặc không đọc được) chiết suất hay tỷ trọng thì null: không đặt được lên hai trục. */
export function dungHop(v: VaoHop): HopDa | null {
  const cs = docThongSo(v.chietSuat).giaTri;
  const tt = docThongSo(v.tyTrong).giaTri;
  if (!cs || !tt) return null;
  const dc = docThongSo(v.doCung).giaTri;
  return {
    id: v.id,
    ten: v.ten,
    mau: v.mau,
    cs: gonDoan(cs.doan),
    tt: gonDoan(tt.doan),
    csGoc: cs.goc,
    ttGoc: tt.goc,
    doCungGoc: dc?.goc ?? null,
    caNhom: cs.co.includes('caNhom') || tt.co.includes('caNhom'),
    doCung: dc ? Math.round(((dc.min + dc.max) / 2) * 100) / 100 : null,
    quang: v.quang ?? 'khac',
  };
}

export type ChuNhat = { cs: Doan; tt: Doan };
/** Mọi tổ hợp đoạn chiết suất × đoạn tỷ trọng (đa số đá chỉ có một). */
export const cacChuNhat = (h: Pick<HopDa, 'cs' | 'tt'>): ChuNhat[] => h.cs.flatMap((cs) => h.tt.map((tt) => ({ cs, tt })));

/** Vùng đo: null ở một trục = mọi giá trị. */
export type Vung = { cs: Doan | null; tt: Doan | null };
const giao = (a: Doan, b: Doan | null) => !b || (a.min <= b.max && b.min <= a.max);
/** Đá có chạm vùng đo không (chạm mép cũng tính). */
export const trongVung = (h: Pick<HopDa, 'cs' | 'tt'>, v: Vung) => cacChuNhat(h).some((r) => giao(r.cs, v.cs) && giao(r.tt, v.tt));

/** Đọc số người dùng gõ: nhận cả "1,76" lẫn "1.76". */
export function docSo(s: string | null | undefined): number | null {
  const t = (s ?? '').trim().replace(',', '.');
  if (!/^\d+(?:\.\d+)?$/.test(t)) return null;
  const x = Number(t);
  return Number.isFinite(x) ? x : null;
}

/** Tham số URL ?cs= / ?tt=: một số (cộng trừ dung sai) hoặc khoảng "a-b". Sai dạng → null. */
export function docThamSo(s: string | null | undefined, dungSai: number): Doan | null {
  const t = (s ?? '').trim();
  if (!t) return null;
  const m = t.match(/^(\d+(?:[.,]\d+)?)\s*[-–]\s*(\d+(?:[.,]\d+)?)$/);
  if (m) {
    const a = docSo(m[1]);
    const b = docSo(m[2]);
    return a == null || b == null ? null : { min: Math.min(a, b), max: Math.max(a, b) };
  }
  const x = docSo(t);
  return x == null ? null : { min: lam(x - dungSai), max: lam(x + dungSai) };
}

const lam = (x: number) => Math.round(x * 1e4) / 1e4;
/** Số trong URL: dấu chấm, tối đa 4 chữ số thập phân. */
export const soUrl = (x: number) => String(lam(x));
/** Khoảng trong URL: "1.74-1.78", hoặc một số khi hai đầu trùng. */
export const doanUrl = (d: Doan) => (d.min === d.max ? soUrl(d.min) : `${soUrl(d.min)}-${soUrl(d.max)}`);

/** Vạch chia đẹp (bước 1, 2, 2,5 hoặc 5 × 10^k) trong [min, max], khoảng `muon` vạch. */
export function vachChia(min: number, max: number, muon = 6): { buoc: number; vach: number[]; chuSo: number } {
  const tho = (max - min) / Math.max(1, muon);
  const mu = 10 ** Math.floor(Math.log10(tho));
  const buoc = [1, 2, 2.5, 5, 10].map((k) => k * mu).find((b) => b >= tho * (1 - 1e-9)) ?? 10 * mu;
  const vach: number[] = [];
  for (let x = Math.ceil(min / buoc - 1e-9) * buoc; x <= max + 1e-9; x += buoc) vach.push(lam(x));
  const chuSo = Math.max(0, -Math.floor(Math.log10(buoc) + 1e-9) + (String(lam(buoc / mu)).includes('.') ? 1 : 0));
  return { buoc, vach, chuSo };
}

export type KhungNhin = { cs: Doan; tt: Doan };
export type CoKhung = { rong: number; cao: number; trai: number; phai: number; tren: number; duoi: number };

/** Khung nhìn bao mọi hộp, nới 4% mỗi phía. */
export function khungToanCanh(ds: HopDa[]): KhungNhin {
  const bao = (lay: (h: HopDa) => Doan[]) => {
    const all = ds.flatMap(lay);
    const a = Math.min(...all.map((d) => d.min));
    const b = Math.max(...all.map((d) => d.max));
    const n = (b - a) * 0.04 || 0.05;
    return { min: lam(a - n), max: lam(b + n) };
  };
  return { cs: bao((h) => h.cs), tt: bao((h) => h.tt) };
}

/** Thu/phóng khung quanh tâm theo hệ số (<1 phóng to), không vượt khung giới hạn. */
export function coGian(k: KhungNhin, heSo: number, gioiHan: KhungNhin): KhungNhin {
  const mot = (d: Doan, g: Doan): Doan => {
    const tam = (d.min + d.max) / 2;
    const nua = Math.min((d.max - d.min) * heSo, g.max - g.min) / 2;
    let a = tam - nua;
    let b = tam + nua;
    if (a < g.min) { b += g.min - a; a = g.min; }
    if (b > g.max) { a -= b - g.max; b = g.max; }
    return { min: lam(Math.max(a, g.min)), max: lam(Math.min(b, g.max)) };
  };
  return { cs: mot(k.cs, gioiHan.cs), tt: mot(k.tt, gioiHan.tt) };
}

const bao = (ngoai: Doan, trong: Doan) => ngoai.min <= trong.min && trong.max <= ngoai.max;
/** Khung nhỏ nhất trong danh sách (theo thứ tự đưa vào) chứa trọn vùng; không khung nào chứa thì khung cuối. */
export function chonKhung(v: Vung, cacKhung: KhungNhin[]): KhungNhin {
  return cacKhung.find((k) => (!v.cs || bao(k.cs, v.cs)) && (!v.tt || bao(k.tt, v.tt))) ?? cacKhung[cacKhung.length - 1];
}

export type Hinh = { x: number; y: number; w: number; h: number; diem: boolean };
export type BoCuc = { id: string; hinh: Hinh[]; trongKhung: boolean };

/** Toạ độ px trong vùng vẽ. Trục tỷ trọng hướng lên. */
export function thuoc(k: KhungNhin, c: CoKhung) {
  const x0 = c.trai;
  const x1 = c.rong - c.phai;
  const y0 = c.cao - c.duoi;
  const y1 = c.tren;
  return {
    x: (v: number) => x0 + ((v - k.cs.min) / (k.cs.max - k.cs.min)) * (x1 - x0),
    y: (v: number) => y0 + ((v - k.tt.min) / (k.tt.max - k.tt.min)) * (y1 - y0),
    raCs: (px: number) => k.cs.min + ((px - x0) / (x1 - x0)) * (k.cs.max - k.cs.min),
    raTt: (py: number) => k.tt.min + ((py - y0) / (y1 - y0)) * (k.tt.max - k.tt.min),
    x0, x1, y0, y1,
  };
}

/** Cạnh nhỏ nhất (px) để khoảng hẹp vẫn thấy và bấm được. */
export const CANH_NHO = 6;

/** Đổi hộp ra hình px. Hai số đều là một giá trị → điểm. `trongKhung` = có phần nào lọt vào khung nhìn. */
export function boCuc(h: HopDa, k: KhungNhin, c: CoKhung): BoCuc {
  const t = thuoc(k, c);
  const hinh = cacChuNhat(h).map((r): Hinh => {
    const diem = r.cs.min === r.cs.max && r.tt.min === r.tt.max;
    let x = t.x(r.cs.min);
    let w = t.x(r.cs.max) - x;
    let y = t.y(r.tt.max);
    let hh = t.y(r.tt.min) - y;
    if (w < CANH_NHO) { x -= (CANH_NHO - w) / 2; w = CANH_NHO; }
    if (hh < CANH_NHO) { y -= (CANH_NHO - hh) / 2; hh = CANH_NHO; }
    const r1 = (n: number) => Math.round(n * 10) / 10;
    return { x: r1(x), y: r1(y), w: r1(w), h: r1(hh), diem };
  });
  const trongKhung = trongVung(h, { cs: k.cs, tt: k.tt });
  return { id: h.id, hinh, trongKhung };
}

/** Diện tích tương đối (theo bề rộng toàn cảnh) để xếp hộp to ra sau, hộp nhỏ nằm trên cùng. */
export function dienTich(h: HopDa, toanCanh: KhungNhin): number {
  return cacChuNhat(h).reduce(
    (s, r) => s + ((r.cs.max - r.cs.min) / (toanCanh.cs.max - toanCanh.cs.min)) * ((r.tt.max - r.tt.min) / (toanCanh.tt.max - toanCanh.tt.min)),
    0,
  );
}

/** Độ đậm nền hộp theo Mohs (lớp phụ "độ cứng"): 1 → nhạt, 10 → đậm. Không có số → mức giữa. */
export const doDamCung = (mohs: number | null) => (mohs == null ? 0.3 : Math.round((0.08 + (Math.min(10, Math.max(1, mohs)) - 1) * 0.075) * 100) / 100);

/** Số kiểu Việt theo số chữ số. */
export const soVn = (x: number, chuSo: number) => soViet(x, chuSo);

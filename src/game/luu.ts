// Lưu tiến độ trong localStorage. Mọi lần đọc/ghi bọc try/catch: chế độ riêng tư, bộ nhớ đầy hay
// trình duyệt chặn lưu trữ thì game vẫn chạy, chỉ nhớ trong phiên (biến trong bộ nhớ).
import type { HinhThuc, KetLuanNguonGoc } from './ban';
export type CheDo = 'kiemDinh' | 'thatGia' | 'thuatNgu' | 'nguonGoc';
export type TienDo = {
  diem: number;
  /** Số câu/ca trả lời đúng (ca kiểm định: giải đúng, kể cả sau khi đoán sai một lần). */
  dung: number;
  tong: number;
  chuoi: number;
  chuoiCao: number;
  /** Chỉ phòng kiểm định: mở mọi dụng cụ không chờ mở khoá. */
  moHet?: boolean;
  /** Chỉ phòng kiểm định: ca khó (nghi vấn lấy từ danh sách dễ nhầm). */
  kho?: boolean;
};

const KHOA = 'ngoc-pkd-v2';
const TRONG: TienDo = { diem: 0, dung: 0, tong: 0, chuoi: 0, chuoiCao: 0 };
let boNho: Partial<Record<CheDo, TienDo>> = {};

function docTatCa(): Partial<Record<CheDo, TienDo>> {
  try {
    const s = localStorage.getItem(KHOA);
    if (s) {
      const v = JSON.parse(s);
      if (v && typeof v === 'object') boNho = { ...v, ...boNho };
    }
  } catch {
    /* không đọc được: dùng bộ nhớ phiên */
  }
  return boNho;
}

export function docTienDo(cheDo: CheDo): TienDo {
  const v = docTatCa()[cheDo];
  const so = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : 0);
  return v
    ? { diem: so(v.diem), dung: so(v.dung), tong: so(v.tong), chuoi: so(v.chuoi), chuoiCao: so(v.chuoiCao), moHet: !!v.moHet, kho: !!v.kho }
    : { ...TRONG };
}

export function ghiTienDo(cheDo: CheDo, td: TienDo) {
  boNho = { ...docTatCa(), [cheDo]: td };
  try {
    localStorage.setItem(KHOA, JSON.stringify(boNho));
  } catch {
    /* không ghi được: vẫn giữ trong bộ nhớ phiên */
  }
}

export function xoaTienDo(cheDo: CheDo) {
  boNho = { ...docTatCa() };
  delete boNho[cheDo];
  try {
    localStorage.setItem(KHOA, JSON.stringify(boNho));
  } catch {
    /* bỏ qua */
  }
}

/** Ghi nhận một câu trả lời: cập nhật điểm, chuỗi đúng, kỷ lục. Trả về tiến độ mới. */
export function ghiNhan(cheDo: CheDo, dung: boolean, diemCong: number): TienDo {
  const td = docTienDo(cheDo);
  td.tong++;
  if (dung) {
    td.dung++;
    td.chuoi++;
    td.chuoiCao = Math.max(td.chuoiCao, td.chuoi);
    td.diem += diemCong;
  } else {
    td.chuoi = 0;
  }
  ghiTienDo(cheDo, td);
  return td;
}

// Tuỳ chọn "Dùng phím số 1–6" (WCAG 2.1.4: phím tắt một ký tự phải tắt được). Dùng chung mọi chế độ,
// lưu riêng khoá để không lẫn với tiến độ. Mặc định bật.
const KHOA_PHIM_SO = 'ngoc-pkd-phim-so';
let phimSoPhien: boolean | null = null;

export function docPhimSo(): boolean {
  if (phimSoPhien !== null) return phimSoPhien;
  try {
    return localStorage.getItem(KHOA_PHIM_SO) !== 'tat';
  } catch {
    return true;
  }
}

export function ghiPhimSo(bat: boolean) {
  phimSoPhien = bat;
  try {
    localStorage.setItem(KHOA_PHIM_SO, bat ? 'bat' : 'tat');
  } catch {
    /* không ghi được: chỉ nhớ trong phiên */
  }
}

// ---------- V15: ca đang chơi, Sổ mẫu, lịch sử kiểm định, cờ hướng dẫn (v15-chot.md mục 3.4) ----------
// Mọi đọc/ghi bọc try/catch như phần trên: bị chặn hay đầy bộ nhớ thì chỉ nhớ trong phiên.

type Kho = 'local' | 'session';
const khoLuu = (kho: Kho) => (kho === 'local' ? localStorage : sessionStorage);
/** Đọc JSON từ kho lưu; lỗi hay rỗng thì trả null. */
function docJson(kho: Kho, khoa: string): unknown {
  try {
    const s = khoLuu(kho).getItem(khoa);
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}
/** Ghi JSON; trả false nếu không ghi được (bị chặn, đầy). */
function ghiJson(kho: Kho, khoa: string, gt: unknown): boolean {
  try {
    khoLuu(kho).setItem(khoa, JSON.stringify(gt));
    return true;
  } catch {
    return false;
  }
}
function xoaKhoa(kho: Kho, khoa: string) {
  try {
    khoLuu(kho).removeItem(khoa);
  } catch {
    /* bỏ qua */
  }
}
const laSo = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

// --- Ca đang chơi (sessionStorage): rời trang sang bài rồi quay lại vẫn còn ca ---
export type CaDangLuu = {
  phienBan: 1; luc: number;
  /** Do P7 tạo bằng caThanhLuu / đọc bằng caTuLuu (ban.ts). */
  ca: unknown;
  ghi: [string, string][]; thuTu: string[]; doanSai: string[]; loaiTay: string[];
  buocNguonGoc: boolean; chonNguonGoc: string | null; soCa: number; caTruc: unknown[];
};
const KHOA_CA = 'ngoc-pkd-ca';
const HAN_CA = 2 * 60 * 60 * 1000;
let caPhien: CaDangLuu | null = null;

export function luuCa(c: CaDangLuu): void {
  caPhien = c;
  ghiJson('session', KHOA_CA, c);
}
/** null nếu khác phiên bản hoặc cũ quá 2 giờ. */
export function docCa(): CaDangLuu | null {
  const v = (docJson('session', KHOA_CA) ?? caPhien) as Partial<CaDangLuu> | null;
  if (!v || typeof v !== 'object' || v.phienBan !== 1 || !laSo(v.luc) || Date.now() - v.luc > HAN_CA) return null;
  if (!Array.isArray(v.ghi) || !Array.isArray(v.thuTu) || !Array.isArray(v.doanSai) || !Array.isArray(v.loaiTay)) return null;
  return {
    phienBan: 1, luc: v.luc, ca: v.ca, ghi: v.ghi, thuTu: v.thuTu, doanSai: v.doanSai, loaiTay: v.loaiTay,
    buocNguonGoc: !!v.buocNguonGoc, chonNguonGoc: typeof v.chonNguonGoc === 'string' ? v.chonNguonGoc : null,
    soCa: laSo(v.soCa) ? v.soCa : 0, caTruc: Array.isArray(v.caTruc) ? v.caTruc : [],
  };
}
export function xoaCa(): void {
  caPhien = null;
  xoaKhoa('session', KHOA_CA);
}

// --- Sổ mẫu (localStorage): đếm lần gặp, nhận ra, nhận ra nguồn gốc của từng loại đá ---
export type TrangThaiMau = { gap: number; nhanRa: number; nguonGoc: number; lanCuoi: number };
const KHOA_SO_MAU = 'ngoc-pkd-so-mau';
let soMauPhien: Record<string, TrangThaiMau> | null = null;

export function docSoMau(): Record<string, TrangThaiMau> {
  const v = docJson('local', KHOA_SO_MAU) ?? soMauPhien;
  const kq: Record<string, TrangThaiMau> = {};
  if (v && typeof v === 'object') {
    const so = (x: unknown) => (laSo(x) && x >= 0 ? x : 0);
    for (const [slug, t] of Object.entries(v as Record<string, Partial<TrangThaiMau>>)) {
      if (!t || typeof t !== 'object') continue;
      kq[slug] = { gap: so(t.gap), nhanRa: so(t.nhanRa), nguonGoc: so(t.nguonGoc), lanCuoi: so(t.lanCuoi) };
    }
  }
  return kq;
}
export function ghiSoMau(slug: string, su: 'gap' | 'nhan-ra' | 'nguon-goc'): void {
  const so = docSoMau();
  const t = (so[slug] ??= { gap: 0, nhanRa: 0, nguonGoc: 0, lanCuoi: 0 });
  if (su === 'gap') t.gap++;
  else if (su === 'nhan-ra') t.nhanRa++;
  else t.nguonGoc++;
  t.lanCuoi = Date.now();
  soMauPhien = so;
  ghiJson('local', KHOA_SO_MAU, so);
}

// --- Lịch sử kiểm định (localStorage): mỗi mẫu xong một dòng, đủ để dựng lại ca bằng hatGiong ---
export type KetQuaLichSu = 'dung' | 'sai' | 'tra';
export type MauDaQua = {
  slug: string;
  /** Lúc xong mẫu, ms (Date.now()). */
  ngay: number;
  /** dung: gọi đúng tên (kể cả gửi phòng lab đúng); sai: đúng loài, sai nguồn gốc; tra: trả mẫu (đoán sai hai lần). */
  ketQua: KetQuaLichSu;
  soDo: number;
  toiThieu: number;
  diem: number;
  /** Slug đá khách khai. */
  khachKhai: string;
  hinhThuc: HinhThuc;
  /** Nguồn gốc thật của mẫu (chỉ đá có bước nguồn gốc). */
  nguonGoc?: KetLuanNguonGoc;
  /**
   * Hạt giống sinh ca: mở lại bằng ?ca=<hatGiong>&da=<slug> (urlLamLai). Dựng lại đúng khi gọi lại
   * taoCaBan(dl, rand(hatGiong), { dapAn: slug, kho }) với cùng tuỳ chọn như lần đầu.
   */
  hatGiong: number;
  /** Ca khó (nghi vấn dễ nhầm): cần để dựng lại đúng ca. */
  kho?: boolean;
  /** Nguồn gốc bị ép lúc sinh ca (?nguon=): urlLamLai thêm lại để dựng đúng ca. */
  nguonEp?: string;
};
const KHOA_LICH_SU = 'ngoc-pkd-lich-su';
const PHIEN_BAN_LICH_SU = 1;
/** Giữ tối đa chừng này dòng mới nhất; đầy bộ nhớ thì cắt dần nửa cũ rồi ghi lại. */
const TOI_DA_LICH_SU = 500;
let lichSuPhien: MauDaQua[] | null = null;
const KET_QUA = new Set(['dung', 'sai', 'tra']);
const HINH_THUC = new Set(['roi', 'tho', 'gan-lo', 'gan-che']);

function hopLe(m: unknown): m is MauDaQua {
  if (!m || typeof m !== 'object') return false;
  const x = m as Record<string, unknown>;
  return typeof x.slug === 'string' && !!x.slug && laSo(x.ngay) && KET_QUA.has(x.ketQua as string)
    && laSo(x.soDo) && laSo(x.toiThieu) && laSo(x.diem) && typeof x.khachKhai === 'string'
    && HINH_THUC.has(x.hinhThuc as string) && laSo(x.hatGiong)
    && (x.nguonGoc === undefined || typeof x.nguonGoc === 'string') && (x.kho === undefined || typeof x.kho === 'boolean') && (x.nguonEp === undefined || typeof x.nguonEp === 'string');
}

/** Lịch sử kiểm định, cũ trước mới sau. Khoá khác phiên bản hay hỏng thì bỏ qua. */
export function docLichSu(): MauDaQua[] {
  const v = docJson('local', KHOA_LICH_SU) as { phienBan?: number; ds?: unknown[] } | null;
  if (v && v.phienBan === PHIEN_BAN_LICH_SU && Array.isArray(v.ds)) return v.ds.filter(hopLe);
  return lichSuPhien ? [...lichSuPhien] : [];
}
export function ghiMau(m: MauDaQua): void {
  if (!hopLe(m)) return;
  // Bộ nhớ phiên giữ đủ; bản ghi xuống đĩa cắt dần nửa cũ nếu đầy (bị chặn hẳn thì thôi, chỉ nhớ trong phiên).
  let ds = [...docLichSu(), { ...m }].slice(-TOI_DA_LICH_SU);
  lichSuPhien = ds;
  while (!ghiJson('local', KHOA_LICH_SU, { phienBan: PHIEN_BAN_LICH_SU, ds }) && ds.length > 1) {
    ds = ds.slice(Math.ceil(ds.length / 2));
  }
}
/** Xoá lịch sử kiểm định và Sổ mẫu (trang Sổ mẫu hỏi lại trước khi gọi). Điểm từng chế độ giữ nguyên. */
export function xoaLichSu(): void {
  lichSuPhien = [];
  soMauPhien = {};
  xoaKhoa('local', KHOA_LICH_SU);
  xoaKhoa('local', KHOA_SO_MAU);
}

/**
 * Trọng số chọn đá làm đáp án, luôn > 0: chưa thẩm định 3; lần gần nhất sai hay trả mẫu 2; đã đúng 1;
 * đúng từ 3 lần 0,5. Có trong 5 mẫu gần nhất thì chia 10. Luật "không lặp trong ca trực" do bên chọn lọc.
 */
export function trongSoChon(slug: string, ds: MauDaQua[] = docLichSu()): number {
  const cua = ds.filter((m) => m.slug === slug);
  let w: number;
  if (!cua.length) w = 3;
  else if (cua[cua.length - 1].ketQua !== 'dung') w = 2;
  else w = cua.filter((m) => m.ketQua === 'dung').length >= 3 ? 0.5 : 1;
  if (ds.slice(-5).some((m) => m.slug === slug)) w /= 10;
  return w;
}

// --- Cờ hướng dẫn (localStorage): ca tập đã xong, dụng cụ đã cầm lần đầu ---
type TenCo = 'pkd-da-tap' | 'pkd-dc-da-dung';
const coPhien: Partial<Record<TenCo, string[]>> = {};
export function docCo(ten: TenCo): string[] {
  const v = docJson('local', ten);
  if (Array.isArray(v)) return v.filter((x): x is string => typeof x === 'string');
  return [...(coPhien[ten] ?? [])];
}
export function ghiCo(ten: TenCo, gt: string): void {
  const ds = docCo(ten);
  if (!ds.includes(gt)) ds.push(gt);
  coPhien[ten] = ds;
  ghiJson('local', ten, ds);
}

/** Slug các đá đã thẩm định xong ít nhất một lần (có trong lịch sử, hoặc Sổ mẫu ghi đã nhận ra). Đo thử không tính. */
export function daThamDinh(ls: MauDaQua[] = docLichSu(), so: Record<string, TrangThaiMau> = docSoMau()): Set<string> {
  const kq = new Set(ls.map((m) => m.slug));
  for (const [slug, t] of Object.entries(so)) if (t.nhanRa > 0) kq.add(slug);
  return kq;
}

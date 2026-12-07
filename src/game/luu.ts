// Lưu tiến độ trong localStorage (sổ Lịch sử, hồ sơ mẫu vật: IndexedDB qua kho-lon.ts). Mọi lần đọc/ghi bọc try/catch: chế độ riêng tư, bộ nhớ đầy hay
// trình duyệt chặn lưu trữ thì game vẫn chạy, chỉ nhớ trong phiên (biến trong bộ nhớ).
import type { HinhThuc, KetLuanNguonGoc } from './ban';
import { urlLamLai } from './lien-ket-url';
import { khoLon, napKho } from './kho-lon';
// Sổ Lịch sử và hồ sơ mẫu vật nằm trong kho lớn (IndexedDB, kho-lon.ts); trang đọc chúng lúc tải gọi `await napKho()`.
export { napKho };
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
/** Lần ghi gần nhất thất bại: bộ nhớ phiên mới hơn storage. Ghi được thì storage là gốc (tab khác có thể đã ghi). */
let ghiLoi = false;
/** Chế độ đã xoá trong phiên mà chưa ghi được: storage còn bản cũ, không trộn lại. */
const daXoa = new Set<CheDo>();

function docTatCa(): Partial<Record<CheDo, TienDo>> {
  try {
    const s = localStorage.getItem(KHOA);
    const v = s ? JSON.parse(s) : {};
    if (v && typeof v === 'object') {
      const goc: Partial<Record<CheDo, TienDo>> = { ...v };
      for (const k of daXoa) delete goc[k];
      boNho = ghiLoi ? { ...goc, ...boNho } : goc;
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
  daXoa.delete(cheDo);
  try {
    localStorage.setItem(KHOA, JSON.stringify(boNho));
    ghiLoi = false;
    daXoa.clear();
  } catch {
    /* không ghi được: vẫn giữ trong bộ nhớ phiên */
    ghiLoi = true;
  }
}

export function xoaTienDo(cheDo: CheDo) {
  boNho = { ...docTatCa() };
  delete boNho[cheDo];
  try {
    localStorage.setItem(KHOA, JSON.stringify(boNho));
    ghiLoi = false;
    daXoa.clear();
  } catch {
    ghiLoi = true;
    daXoa.add(cheDo);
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

/** 'lon': kho lớn (IndexedDB, RAM đồng bộ; không có IndexedDB thì chính localStorage). */
type Kho = 'local' | 'session' | 'lon';
const khoLuu = (kho: Kho) => (kho === 'local' ? localStorage : kho === 'lon' ? khoLon : sessionStorage);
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
  /** Dòng tủ dụng cụ phụ: [mã, { chu, sau }] (sau = số dòng giá chính lúc ghi lần đầu). */
  phu?: [string, { chu: string; sau: number }][];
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
    phu: Array.isArray(v.phu)
      ? v.phu.filter((x): x is [string, { chu: string; sau: number }] =>
        Array.isArray(x) && typeof x[0] === 'string' && typeof x[1]?.chu === 'string' && laSo(x[1]?.sau))
      : [],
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

// --- Lịch sử kiểm định: kiểu MauDaQua giữ nguyên cho ban-tham-dinh.ts; dữ liệu nằm trong sổ chung (bên dưới) ---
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
   * Hạt giống sinh ca: mở lại bằng ?ca=<hatGiong>&da=<slug> (urlLamLai; ca luyện mỏ thêm &mo=<slug>). Dựng lại đúng khi
   * gọi lại taoCaBan(dl, _, { hatGiong, dapAn: slug, mo }) với cùng tuỳ chọn như lần đầu.
   */
  hatGiong: number;
  /** Ca khó (nghi vấn dễ nhầm): cần để dựng lại đúng ca. */
  kho?: boolean;
  /** Nguồn gốc bị ép lúc sinh ca (?nguon=): urlLamLai thêm lại để dựng đúng ca. */
  nguonEp?: string;
  /** Vị trí mẫu trong ca trực (1–5), chỉ ca trực thường (v5 GD-9: bacCaTruc gom năm mẫu thành một ca). */
  viTri?: number;
  /** Ca luyện một mỏ Việt Nam (v5 GD-10): slug mỏ. */
  mo?: string;
  /**
   * v7 GD-1: nghi vấn của ca luyện mỏ dựng theo mỏ (ghiMau tự đặt khi có `mo`). Chỉ khi có cờ này link mở lại mới mang
   * &mo=: dòng ghi trước v7 dựng không mỏ.
   */
  moNghiVan?: boolean;
  /**
   * v8 GD-1: ca luyện một đá (`?da=` từ Sổ mẫu, ô Luyện "Một loại đá"): slug đá luôn có trong nghi vấn (chonCaTruc
   * `phaiCo`). Không bao giờ có viTri (ghiMau tự bỏ); link mở lại thêm &pc=<slug> như duoiLamLai (ban.ts).
   */
  phaiCo?: string;
  /** v8 GD-2: ca luyện một nhóm khoáng vật (slug nhóm, CaBan.nhomLuyen); link mở lại thêm &nhom=<slug>. */
  nhom?: string;
  /**
   * Hồ sơ mẫu vật cho mẫu của ca (2026-12-07): các dòng sổ của mẫu theo thứ tự đo, mỗi dòng kèm mã dụng cụ Xưởng (`dc`).
   * Chỉ ghi lúc ketThuc (sau khi đóng dấu). Dòng ghi trước đó không có; đọc qua dongSoCuaMau (làm sạch, không loại cả dòng).
   */
  dongSo?: DongSoCa[];
};
/** Một dòng sổ của mẫu trong ca: mã dụng cụ Xưởng và câu sổ đã ghi trên bàn. */
export type DongSoCa = { dc: string; chu: string };
const TOI_DA_DONG_SO = 40;
const TOI_DA_CHU_DONG_SO = 200;
const MA_DC_SO = /^[a-z0-9][a-z0-9-]{0,40}$/;
/** Làm sạch danh sách dòng sổ (từ bàn hay từ sổ đã lưu): bỏ dòng sai dạng, cắt độ dài và số dòng. */
export function lamSachDongSo(v: unknown): DongSoCa[] {
  if (!Array.isArray(v)) return [];
  const ra: DongSoCa[] = [];
  for (const x of v) {
    if (!x || typeof x !== 'object') continue;
    const { dc, chu } = x as Record<string, unknown>;
    if (typeof dc !== 'string' || !MA_DC_SO.test(dc) || typeof chu !== 'string' || !chu.trim()) continue;
    ra.push({ dc, chu: chu.trim().slice(0, TOI_DA_CHU_DONG_SO) });
    if (ra.length >= TOI_DA_DONG_SO) break;
  }
  return ra;
}
/** Dòng sổ của một mẫu đã kiểm (rỗng với dòng ghi trước khi có trường này, hay trường hỏng). */
export const dongSoCuaMau = (m: Pick<MauDaQua, 'dongSo'>): DongSoCa[] => lamSachDongSo(m.dongSo);
/** Khoá cũ (V15), chỉ đọc để chuyển sang sổ chung. Chưa xoá ở bản này (docs/lab/lich-su-chung.md mục 4). */
const KHOA_LICH_SU_CU = 'ngoc-pkd-lich-su';
const KET_QUA = new Set(['dung', 'sai', 'tra']);
const HINH_THUC = new Set(['roi', 'tho', 'gan-lo', 'gan-che']);

function hopLe(m: unknown): m is MauDaQua {
  if (!m || typeof m !== 'object') return false;
  const x = m as Record<string, unknown>;
  return typeof x.slug === 'string' && !!x.slug && laSo(x.ngay) && KET_QUA.has(x.ketQua as string)
    && laSo(x.soDo) && laSo(x.toiThieu) && laSo(x.diem) && typeof x.khachKhai === 'string'
    && HINH_THUC.has(x.hinhThuc as string) && laSo(x.hatGiong)
    && (x.nguonGoc === undefined || typeof x.nguonGoc === 'string') && (x.kho === undefined || typeof x.kho === 'boolean') && (x.nguonEp === undefined || typeof x.nguonEp === 'string')
    && (x.viTri === undefined || (laSo(x.viTri) && Number.isInteger(x.viTri) && x.viTri >= 1 && x.viTri <= 5))
    && (x.mo === undefined || typeof x.mo === 'string') && (x.moNghiVan === undefined || typeof x.moNghiVan === 'boolean')
    && (x.phaiCo === undefined || (typeof x.phaiCo === 'string' && !!x.phaiCo))
    && (x.nhom === undefined || (typeof x.nhom === 'string' && !!x.nhom));
}

// ---------- Lịch sử chung: một sổ cho mọi trò và mọi ca (docs/lab/lich-su-chung.md) ----------
export type LoaiTro = 'ca-kiem-dinh' | 'that-gia' | 'thuat-ngu' | 'nguon-goc' | 'xuong' | 'phan-loai' | 'phan-cap';
/** dung/sai/tra: ca kiểm định; xong: hết lượt câu hỏi; do: lượt dừng giữa chừng hoặc một phiên đo ở Xưởng. */
export type KetNgan = 'dung' | 'sai' | 'tra' | 'xong' | 'do';
export type BanGhi = {
  /** Mã bản ghi; ghi lại cùng id thì cập nhật dòng đó (lượt đang chơi, phiên Xưởng đang mở). */
  id: string;
  tro: LoaiTro;
  /** Lúc bắt đầu và lúc ghi cuối, ms. Sổ xếp theo `cuoi`, cũ trước mới sau. */
  luc: number;
  cuoi: number;
  /** Slug đá chính (đáp án ca, mẫu trên dụng cụ). */
  da?: string;
  /** Đá khác có mặt (đá khách khai, đá trong lượt câu hỏi). Tối đa 10. */
  daKhac?: string[];
  ket: KetNgan;
  /** Một dòng tóm tắt viết sẵn: "Đúng, 4 phép đo (tối thiểu 3)", "7/10 đúng". */
  tom: string;
  diem?: number;
  /** Đường dẫn mở lại đúng ca/mẫu; không có thì trang chỉ link tới trò. */
  moLai?: string;
  /** Dữ liệu riêng của trò. Ca kiểm định: nguyên MauDaQua để docLichSu() trả lại đúng. */
  rieng?: Record<string, unknown>;
};
export const TEN_TRO: Record<LoaiTro, string> = {
  'ca-kiem-dinh': 'Ca kiểm định',
  'that-gia': 'Thật hay giả',
  'thuat-ngu': 'Ôn thuật ngữ',
  'nguon-goc': 'Đá này từ đâu',
  xuong: 'Xưởng dụng cụ',
  'phan-loai': 'Bàn phân loại',
  'phan-cap': 'Bàn phân cấp',
};
const KHOA_SO = 'ngoc-lich-su';
const TOI_DA_SO = 1000;
type SoChung = { phienBan: 1; ds: BanGhi[]; daChuyen: string[] };
let soPhien: SoChung | null = null;
const LOAI_TRO = new Set(Object.keys(TEN_TRO));
const KET_NGAN = new Set(['dung', 'sai', 'tra', 'xong', 'do']);
const laChuoi = (x: unknown): x is string => typeof x === 'string';

function banGhiHopLe(b: unknown): b is BanGhi {
  if (!b || typeof b !== 'object') return false;
  const x = b as Record<string, unknown>;
  return laChuoi(x.id) && !!x.id && LOAI_TRO.has(x.tro as string) && laSo(x.luc) && laSo(x.cuoi)
    && KET_NGAN.has(x.ket as string) && laChuoi(x.tom)
    && (x.da === undefined || (laChuoi(x.da) && !!x.da))
    && (x.daKhac === undefined || (Array.isArray(x.daKhac) && x.daKhac.every(laChuoi)))
    && (x.diem === undefined || laSo(x.diem))
    && (x.moLai === undefined || (laChuoi(x.moLai) && x.moLai.startsWith('/') && !x.moLai.startsWith('//')))
    && (x.rieng === undefined || (!!x.rieng && typeof x.rieng === 'object' && !Array.isArray(x.rieng)));
}

const TEN_KET_CA: Record<KetQuaLichSu, string> = { dung: 'Đúng', sai: 'Sai nguồn gốc', tra: 'Trả mẫu' };
/**
 * MauDaQua → BanGhi. id ổn định theo lúc xong và hạt giống, nên chuyển lại hay ghi lại không sinh dòng trùng.
 * Ca trả mẫu không có `moLai`: không mở lại ca hỏng, chỉ mở ca mới với đá đó (luật v2 GD-8).
 */
function mauThanhBanGhi(m: MauDaQua): BanGhi {
  return {
    id: `c-${m.ngay.toString(36)}-${(m.hatGiong >>> 0).toString(36)}`,
    tro: 'ca-kiem-dinh', luc: m.ngay, cuoi: m.ngay, da: m.slug,
    ...(m.khachKhai && m.khachKhai !== m.slug ? { daKhac: [m.khachKhai] } : {}),
    ket: m.ketQua,
    tom: `${TEN_KET_CA[m.ketQua]}, ${m.soDo} phép đo (tối thiểu ${m.toiThieu})`,
    diem: m.diem,
    // v7 GD-1: ca luyện mỏ dựng nghi vấn theo mỏ, nên link mở lại mang thêm &mo=<slug>.
    // v8 GD-1, GD-2: ca luyện nhóm, luyện một đá dựng nghi vấn theo nhóm/đá, nên link mang thêm &nhom=, &pc= (cùng thứ
    // tự với duoiLamLai của ban.ts; luu.ts không import ban.ts để trang lịch sử khỏi kéo cả luật ca).
    ...(m.ketQua === 'tra' ? {} : {
      moLai: urlLamLai(m.hatGiong, m.slug, m.nguonEp) + (m.mo && m.moNghiVan ? `&mo=${encodeURIComponent(m.mo)}` : '')
        + (m.nhom ? `&nhom=${encodeURIComponent(m.nhom)}` : '') + (m.phaiCo ? `&pc=${encodeURIComponent(m.phaiCo)}` : ''),
    }),
    rieng: { ...m },
  };
}

/** Bỏ `moLai` khỏi ca trả mẫu (dòng ghi trước v2 còn link `?ca=` tới ca hỏng). */
function boMoLaiTra(b: BanGhi): BanGhi {
  if (b.tro !== 'ca-kiem-dinh' || b.ket !== 'tra' || b.moLai === undefined) return b;
  const { moLai: _m, ...con } = b;
  return con;
}

/** Ghi sổ; đầy thì cắt dần nửa cũ rồi ghi lại. Trả false nếu không ghi được gì (bị chặn): chỉ nhớ trong phiên. */
function ghiSo(so: SoChung): boolean {
  soPhien = so;
  let ds = so.ds;
  while (!ghiJson('lon', KHOA_SO, { ...so, ds })) {
    if (ds.length <= 1) return false;
    ds = ds.slice(Math.ceil(ds.length / 2));
  }
  return true;
}

/** Ghép danh sách, bỏ id trùng (giữ bản sau), xếp theo `cuoi`, cắt còn TOI_DA_SO dòng mới nhất. */
function ghep(cu: BanGhi[], moi: BanGhi[]): BanGhi[] {
  const theoId = new Map<string, BanGhi>();
  for (const b of [...cu, ...moi]) theoId.set(b.id, b);
  return [...theoId.values()].sort((a, b) => a.cuoi - b.cuoi).slice(-TOI_DA_SO);
}

/** Đọc sổ thô (có `daChuyen`), chuyển dữ liệu cũ nếu chưa chuyển. */
function docSoDayDu(): SoChung {
  const v = docJson('lon', KHOA_SO) as Partial<SoChung> | null;
  let so: SoChung = v && v.phienBan === 1 && Array.isArray(v.ds)
    ? { phienBan: 1, ds: v.ds.filter(banGhiHopLe).map(boMoLaiTra), daChuyen: Array.isArray(v.daChuyen) ? v.daChuyen.filter(laChuoi) : [] }
    : soPhien ? { ...soPhien, ds: [...soPhien.ds], daChuyen: [...soPhien.daChuyen] } : { phienBan: 1, ds: [], daChuyen: [] };
  if (!so.daChuyen.includes(KHOA_LICH_SU_CU)) {
    // Lịch sử kiểm định V15 → sổ chung. Không xoá khoá cũ. Ghi không được thì lần sau chuyển lại (id ổn định, không trùng).
    const cu = docJson('local', KHOA_LICH_SU_CU) as { phienBan?: number; ds?: unknown[] } | null;
    const dsCu = cu && cu.phienBan === 1 && Array.isArray(cu.ds) ? cu.ds.filter(hopLe).map(mauThanhBanGhi) : [];
    so = { phienBan: 1, ds: ghep(dsCu, so.ds), daChuyen: [...so.daChuyen, KHOA_LICH_SU_CU] };
    ghiSo(so);
  }
  return so;
}

/**
 * Gộp hai bản sổ (chuỗi JSON): bản trong IndexedDB do tab khác ghi và bản trong RAM chưa ghi xuống. Dòng cùng id lấy
 * bản `ram`, `daChuyen` hợp lại. Một bản hỏng thì lấy bản kia.
 */
export function hopNhatSo(nen: string, ram: string): string {
  const doc = (s: string): SoChung | null => {
    try {
      const v = JSON.parse(s) as Partial<SoChung> | null;
      return v && v.phienBan === 1 && Array.isArray(v.ds)
        ? { phienBan: 1, ds: v.ds.filter(banGhiHopLe), daChuyen: Array.isArray(v.daChuyen) ? v.daChuyen.filter(laChuoi) : [] }
        : null;
    } catch {
      return null;
    }
  };
  const a = doc(nen), b = doc(ram);
  if (!a || !b) return b ? ram : a ? nen : ram;
  return JSON.stringify({ phienBan: 1, ds: ghep(a.ds, b.ds), daChuyen: [...new Set([...a.daChuyen, ...b.daChuyen])] });
}
khoLon.datHopNhat(KHOA_SO, hopNhatSo);

/** Toàn bộ sổ, cũ trước mới sau. Đã chuyển dữ liệu cũ. */
export function docSo(): BanGhi[] {
  return docSoDayDu().ds;
}

/** Lọc cho trang lịch sử. `da` khớp cả `da` lẫn `daKhac`. */
export function locSo(loc: { tro?: LoaiTro; da?: string }): BanGhi[] {
  return docSo().filter((b) => (!loc.tro || b.tro === loc.tro) && (!loc.da || b.da === loc.da || !!b.daKhac?.includes(loc.da)));
}

type BanGhiVao = Omit<BanGhi, 'id' | 'luc' | 'cuoi'> & { id?: string; luc?: number };

function ghiBanGhiDayDu(b: BanGhiVao, cuoi?: number): string {
  const so = docSoDayDu();
  const bay = Date.now();
  const id = b.id || `${bay.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const cu = so.ds.find((x) => x.id === id);
  const moi: BanGhi = boMoLaiTra({
    ...cu, ...b, id,
    luc: cu?.luc ?? b.luc ?? bay,
    cuoi: cuoi ?? bay,
    ...(b.daKhac ? { daKhac: [...new Set(b.daKhac)].slice(0, 10) } : {}),
  });
  if (!banGhiHopLe(moi)) return id;
  ghiSo({ ...so, ds: ghep(so.ds, [moi]) });
  return id;
}

/** Ghi mới, hoặc cập nhật bản ghi cùng id (lượt câu hỏi đang chơi, phiên Xưởng đang mở). Trả id. */
export function ghiBanGhi(b: BanGhiVao): string {
  return ghiBanGhiDayDu(b);
}

/** Hai lần đo cùng dụng cụ, cùng mẫu cách nhau dưới mức này thì gộp một dòng (lựa chọn thiết kế, lich-su-chung.md mục 6). */
export const GOP_PHIEN_XUONG = 30 * 60 * 1000;
/**
 * Xưởng và hai bàn ghi một lần đo. Chỉ gọi khi dụng cụ đã hiện kết quả. Cùng `tro` + `dungCu` + `da`, lần ghi cuối
 * dưới 30 phút trước: cập nhật dòng đó (`tom` mới, `soLan` + 1). Khác thì thêm dòng. Trả id.
 */
export function ghiDoXuong(d: { tro: 'xuong' | 'phan-loai' | 'phan-cap'; dungCu: string; da?: string; tom: string; moLai?: string }): string {
  const bay = Date.now();
  const cu = [...docSo()].reverse().find((b) => b.tro === d.tro && b.da === d.da && b.rieng?.dungCu === d.dungCu);
  const mo = cu && bay - cu.cuoi < GOP_PHIEN_XUONG ? cu : undefined;
  const soLan = mo && laSo(mo.rieng?.soLan) ? (mo.rieng!.soLan as number) + 1 : 1;
  return ghiBanGhi({
    ...(mo ? { id: mo.id } : {}),
    tro: d.tro, ket: 'do', tom: d.tom,
    ...(d.da ? { da: d.da } : {}),
    ...(d.moLai ? { moLai: d.moLai } : {}),
    rieng: { dungCu: d.dungCu, soLan },
  });
}

/** Lần đo gần nhất của một dụng cụ Xưởng, cho thẻ "Thử dụng cụ" trong bài. */
export type DaThuDungCu = {
  /** Kết quả đo cuối, đã rút gọn (≤ TOM_NGAN ký tự). */
  tom: string;
  cuoi: number;
  /** true = lần đo trên đúng đá của thẻ (hoặc thẻ không gắn đá). */
  cungDa: boolean;
};
export const TOM_NGAN = 80;
/** Cắt chuỗi ở ranh giới chữ, thêm "…" khi dài hơn `n`. */
export function rutGon(s: string, n = TOM_NGAN): string {
  const t = s.replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cat = t.slice(0, n - 1);
  const o = cat.lastIndexOf(' ');
  return `${(o > n / 2 ? cat.slice(0, o) : cat).replace(/[\s,;:.]+$/u, '')}…`;
}
/**
 * Đã thử dụng cụ `ma` ở Xưởng chưa (đọc Lịch sử chung). Bàn phân loại, bàn phân cấp khớp theo trò (dòng ghi của hai bàn
 * mang mã dụng cụ con trong rieng.dungCu); dụng cụ khác khớp `rieng.dungCu`. Thẻ gắn đá: ưu tiên lần đo trên đá đó,
 * không có thì lần đo trên đá khác (cungDa false). Chưa thử thì null.
 */
export function docDaThu(ma: string, da?: string, so: BanGhi[] = docSo()): DaThuDungCu | null {
  const khop = (b: BanGhi) => (ma === 'phan-loai' || ma === 'phan-cap' ? b.tro === ma : b.tro === 'xuong' && b.rieng?.dungCu === ma);
  let khac: BanGhi | undefined;
  for (let i = so.length - 1; i >= 0; i--) {
    const b = so[i]!;
    if (!khop(b)) continue;
    if (!da || b.da === da) return { tom: rutGon(b.tom), cuoi: b.cuoi, cungDa: true };
    khac ??= b;
  }
  return khac ? { tom: rutGon(khac.tom), cuoi: khac.cuoi, cungDa: false } : null;
}

/** Ca kiểm định trong sổ chung, cũ trước mới sau (chữ ký V15 giữ nguyên). */
export function docLichSu(): MauDaQua[] {
  return docSo().filter((b) => b.tro === 'ca-kiem-dinh').map((b) => b.rieng).filter(hopLe);
}
export function ghiMau(m: MauDaQua): void {
  if (!hopLe(m)) return;
  // v8 GD-1: ca luyện một đá biết trước một nghi vấn, không vào ca trực.
  const { viTri: _v, ...khongViTri } = m;
  const { dongSo: _d, ...goc } = m.phaiCo ? khongViTri : m;
  const so = lamSachDongSo(m.dongSo);
  const vao: MauDaQua = so.length ? { ...goc, dongSo: so } : goc;
  const { luc: _l, cuoi, ...b } = mauThanhBanGhi({ ...vao, ...(m.mo ? { moNghiVan: true } : {}) });
  ghiBanGhiDayDu({ ...b, luc: m.ngay }, cuoi);
}
/** Xoá toàn bộ lịch sử (mọi trò) và Sổ mẫu; trang lịch sử hỏi lại trước khi gọi. Điểm từng chế độ giữ nguyên. */
export function xoaLichSu(): void {
  soPhien = null;
  soMauPhien = {};
  xoaKhoa('lon', KHOA_SO);
  // Người dùng chủ động xoá: bỏ cả bản localStorage giữ lại từ lúc chuyển sang IndexedDB, để khỏi hiện lại.
  xoaKhoa('local', KHOA_SO);
  xoaKhoa('local', KHOA_LICH_SU_CU);
  xoaKhoa('local', KHOA_SO_MAU);
}

/**
 * Trọng số chọn đá làm đáp án, luôn > 0: chưa thẩm định 3, đã gặp 1; có trong 5 mẫu gần nhất thì chia 10.
 * Không ưu tiên đá làm sai (luật 2026-12-04: bỏ chạy lại ca sai). Luật "không lặp trong ca trực" do bên chọn lọc.
 */
export function trongSoChon(slug: string, ds: MauDaQua[] = docLichSu()): number {
  let w = ds.some((m) => m.slug === slug) ? 1 : 3;
  if (ds.slice(-5).some((m) => m.slug === slug)) w /= 10;
  return w;
}

/** Số ca trực liền nhau cần đạt và số mẫu đúng tối thiểu mỗi ca để lên bậc 2 (v5 GD-9). */
export const BAC_2 = { soCa: 3, dungToiThieu: 4, soMau: 5 } as const;
/**
 * Bậc ca trực (v5 GD-9): 2 khi lịch sử có BAC_2.soCa ca trực trọn vẹn liền nhau, mỗi ca đúng ≥ 4/5 (ketQua `dung`,
 * gồm gửi lab đúng; sai nguồn gốc và trả mẫu không tính). Ca trực = các mẫu có viTri 1, 2, …, 5 liên tiếp trong sổ;
 * ca bỏ dở (thiếu mẫu) không tính và không cắt chuỗi. Đã lên bậc 2 thì giữ (quyết định E5 v5).
 * Bậc 2: mẫu 1–2 cũng cần ≥ 2 phép đo (chonCaTruc doKhoMin). Dụng cụ và điểm không đổi.
 */
export function bacCaTruc(ls: MauDaQua[] = docLichSu()): 1 | 2 {
  let dang: MauDaQua[] = [];
  let lien = 0;
  for (const m of ls) {
    if (m.viTri === undefined) continue;
    if (m.viTri === 1) dang = [m];
    else if (dang.length && m.viTri === dang.length + 1) dang.push(m);
    else { dang = []; continue; }
    if (dang.length < BAC_2.soMau) continue;
    lien = dang.filter((x) => x.ketQua === 'dung').length >= BAC_2.dungToiThieu ? lien + 1 : 0;
    dang = [];
    if (lien >= BAC_2.soCa) return 2;
  }
  return 1;
}

/** v8 GD-5: tiến độ lên Bậc 2 cho dòng tổng kết. */
export type TienDoBac = {
  /** Bậc hiện tại, khớp bacCaTruc. */
  bac: 1 | 2;
  /** Số ca trực trọn vẹn liền nhau đúng ≥ 4/5 tính tới ca cuối (Bậc 2: số lúc vừa lên, ≥ 3). */
  lien: number;
  can: typeof BAC_2.soCa;
  /** Ca trực trọn vẹn gần nhất; null khi chưa có ca nào đủ 5 mẫu. */
  caTruoc: { dung: number; tong: number } | null;
};
/**
 * v8 GD-5: cùng luật đếm với bacCaTruc (ca bỏ dở không tính, không cắt chuỗi; sai nguồn gốc và trả mẫu không đúng).
 * Đã lên Bậc 2 thì `bac` giữ 2, `lien` giữ số lúc lên.
 */
export function tienDoBac(ls: MauDaQua[] = docLichSu()): TienDoBac {
  let dang: MauDaQua[] = [];
  let lien = 0;
  let caTruoc: TienDoBac['caTruoc'] = null;
  for (const m of ls) {
    if (m.viTri === undefined) continue;
    if (m.viTri === 1) dang = [m];
    else if (dang.length && m.viTri === dang.length + 1) dang.push(m);
    else { dang = []; continue; }
    if (dang.length < BAC_2.soMau) continue;
    const dung = dang.filter((x) => x.ketQua === 'dung').length;
    caTruoc = { dung, tong: BAC_2.soMau };
    lien = dung >= BAC_2.dungToiThieu ? lien + 1 : 0;
    dang = [];
    if (lien >= BAC_2.soCa) return { bac: 2, lien, can: BAC_2.soCa, caTruoc };
  }
  return { bac: 1, lien, can: BAC_2.soCa, caTruoc };
}

// --- Ca tập: đếm số lần đã mở (v8 GD-6), để mauTap(…, lan) xoay đá đầu tiên ---
const KHOA_LAN_TAP = 'pkd-lan-tap';
let lanTapPhien = 0;
/** Số lần đã mở ca tập (0 khi chưa mở lần nào). */
export function docLanTap(): number {
  const v = docJson('local', KHOA_LAN_TAP);
  return laSo(v) && v >= 0 ? Math.floor(v) : lanTapPhien;
}
/** Gọi mỗi lần mở ca tập, sau khi đã dựng ca bằng docLanTap(). Trả số lần mới. */
export function tangLanTap(): number {
  const n = docLanTap() + 1;
  lanTapPhien = n;
  ghiJson('local', KHOA_LAN_TAP, n);
  return n;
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

/**
 * Slug các đá đã thẩm định ít nhất một lần: ca `dung` hoặc `sai` (sai nguồn gốc vẫn gọi đúng loài), hoặc Sổ mẫu ghi
 * đã nhận ra. Trả mẫu (`tra`) và đo thử không tính.
 */
export function daThamDinh(ls: MauDaQua[] = docLichSu(), so: Record<string, TrangThaiMau> = docSoMau()): Set<string> {
  const kq = new Set(ls.filter((m) => m.ketQua !== 'tra').map((m) => m.slug));
  for (const [slug, t] of Object.entries(so)) if (t.nhanRa > 0) kq.add(slug);
  return kq;
}

/**
 * "Đã thẩm định n/m loại đá" cho /phong-kiem-dinh/ và /lich-su/. `choiDuoc` = slug đá làm đáp án được
 * (`coTheLamDapAn`, nhúng lúc build qua slugChoiDuoc); đá đã bỏ khỏi game không vào tử số.
 */
export function demThamDinh(choiDuoc: Iterable<string>, daQua: Set<string> = daThamDinh()): { n: number; tong: number } {
  const choi = new Set(choiDuoc);
  let n = 0;
  for (const s of choi) if (daQua.has(s)) n++;
  return { n, tong: choi.size };
}

// --- Hồ sơ mẫu vật (review-san-pham.md 3.1): một đá, nhiều phép đo ở Xưởng, một phiếu ---
// Một hồ sơ một lúc (kho lớn: IndexedDB, kho-lon.ts). Đóng hồ sơ thì thôi ghi nhưng còn xem được ở /phong-kiem-dinh/ho-so/ tới khi mở hồ
// sơ khác. Mỗi dụng cụ giữ lần đọc cuối: `doc` = câu kết quả người dùng tự đọc (câu Lịch sử của dụng cụ), số đọc
// (cs, tt, ttTu–ttDen) khi dụng cụ báo. Không chấm, không lưu số bài.
export type PhepDoHoSo = { doc: string; luc: number; cs?: number; tt?: number; ttTu?: number; ttDen?: number };
export type HoSoMau = { phienBan: 1; da: string; moLuc: number; dangMo: boolean; phepDo: Record<string, PhepDoHoSo> };
const KHOA_HO_SO = 'ngoc-ho-so';
/** Bản trong phiên, chỉ khi lần ghi storage gần nhất thất bại (bị chặn, đầy). */
let hoSoPhien: HoSoMau | null = null;
const SLUG_HO_SO = /^[a-z0-9][a-z0-9-]{0,80}$/;
const TOI_DA_DOC = 200;

function phepDoHopLe(v: unknown): PhepDoHoSo | null {
  if (!v || typeof v !== 'object') return null;
  const p = v as Record<string, unknown>;
  if (!laChuoi(p.doc) || !p.doc.trim() || !laSo(p.luc)) return null;
  const kq: PhepDoHoSo = { doc: p.doc.slice(0, TOI_DA_DOC), luc: p.luc };
  for (const k of ['cs', 'tt', 'ttTu', 'ttDen'] as const) if (laSo(p[k]) && (p[k] as number) > 0) kq[k] = p[k] as number;
  return kq;
}

/** Kiểm và làm sạch hồ sơ đọc từ storage hay từ link chia sẻ; sai thì null. */
export function hoSoHopLe(v: unknown): HoSoMau | null {
  if (!v || typeof v !== 'object') return null;
  const h = v as Record<string, unknown>;
  if (h.phienBan !== 1 || !laChuoi(h.da) || !SLUG_HO_SO.test(h.da) || !laSo(h.moLuc)) return null;
  const phepDo: Record<string, PhepDoHoSo> = {};
  if (h.phepDo && typeof h.phepDo === 'object') {
    for (const [ma, p] of Object.entries(h.phepDo as Record<string, unknown>)) {
      if (!SLUG_HO_SO.test(ma)) continue;
      const ok = phepDoHopLe(p);
      if (ok) phepDo[ma] = ok;
    }
  }
  return { phienBan: 1, da: h.da, moLuc: h.moLuc, dangMo: h.dangMo === true, phepDo };
}

/** Hồ sơ gần nhất (đang mở hay đã đóng); null khi chưa có. */
export function docHoSo(): HoSoMau | null {
  return hoSoPhien ?? hoSoHopLe(docJson('lon', KHOA_HO_SO));
}
function ghiHoSo(h: HoSoMau): HoSoMau {
  hoSoPhien = ghiJson('lon', KHOA_HO_SO, h) ? null : h;
  return h;
}

/** Mở hồ sơ cho một đá. Đá đang có hồ sơ thì mở lại hồ sơ đó (giữ phép đo); đá khác thì hồ sơ mới thay hồ sơ cũ. */
export function moHoSo(da: string, bay = Date.now()): HoSoMau | null {
  if (!SLUG_HO_SO.test(da)) return null;
  const cu = docHoSo();
  if (cu && cu.da === da) return ghiHoSo({ ...cu, dangMo: true });
  return ghiHoSo({ phienBan: 1, da, moLuc: bay, dangMo: true, phepDo: {} });
}

/** Thôi ghi vào hồ sơ; phiếu vẫn xem được. */
export function dongHoSo(): void {
  const cu = docHoSo();
  if (cu?.dangMo) ghiHoSo({ ...cu, dangMo: false });
}

/** Hồ sơ đang mở của đá `da` (null nếu không mở, hoặc mở cho đá khác). */
export function hoSoDangMo(da?: string | null): HoSoMau | null {
  const h = docHoSo();
  return h?.dangMo && (da == null || h.da === da) ? h : null;
}

/**
 * Ghi một phép đo vào hồ sơ đang mở, chỉ khi hồ sơ là của đá `da`. Mỗi dụng cụ giữ lần đọc cuối. `doc` rỗng thì giữ câu
 * cũ và chỉ cập nhật số đọc (dụng cụ báo số trước khi câu kết quả tới). Trả hồ sơ mới, hoặc null nếu không ghi.
 */
export function ghiPhepDoHoSo(
  da: string, dungCu: string, p: { doc?: string | null; cs?: number; tt?: number; ttTu?: number; ttDen?: number },
  bay = Date.now(),
): HoSoMau | null {
  const h = hoSoDangMo(da);
  if (!h || !SLUG_HO_SO.test(dungCu)) return null;
  const cu = h.phepDo[dungCu];
  const doc = p.doc?.trim() || cu?.doc;
  if (!doc) return null;
  const moi = phepDoHopLe({ ...(p.doc?.trim() ? {} : cu), ...p, doc, luc: bay });
  if (!moi) return null;
  return ghiHoSo({ ...h, phepDo: { ...h.phepDo, [dungCu]: moi } });
}

/** Hồ sơ → chuỗi cho phần # của link chia sẻ (JSON gọn, base64url, chữ có dấu giữ nguyên qua UTF-8). */
export function maHoaHoSo(h: HoSoMau): string {
  const gon = { v: 1, d: h.da, m: h.moLuc, p: Object.fromEntries(Object.entries(h.phepDo).map(([k, x]) => [k, x])) };
  const byte = new TextEncoder().encode(JSON.stringify(gon));
  let nhiPhan = '';
  for (const b of byte) nhiPhan += String.fromCharCode(b);
  return btoa(nhiPhan).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Ngược của maHoaHoSo; chuỗi hỏng hay sai dạng thì null. Hồ sơ từ link luôn là "đã đóng" (chỉ xem). */
export function giaiMaHoSo(s: string): HoSoMau | null {
  try {
    const b64 = s.trim().replace(/-/g, '+').replace(/_/g, '/');
    const nhiPhan = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const byte = Uint8Array.from(nhiPhan, (c) => c.charCodeAt(0));
    const v = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(byte)) as Record<string, unknown>;
    if (!v || v.v !== 1) return null;
    return hoSoHopLe({ phienBan: 1, da: v.d, moLuc: v.m, dangMo: false, phepDo: v.p });
  } catch {
    return null;
  }
}

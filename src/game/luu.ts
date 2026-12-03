// Lưu tiến độ trong localStorage. Mọi lần đọc/ghi bọc try/catch: chế độ riêng tư, bộ nhớ đầy hay
// trình duyệt chặn lưu trữ thì game vẫn chạy, chỉ nhớ trong phiên (biến trong bộ nhớ).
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

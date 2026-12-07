// Logic Phòng kiểm định: dụng cụ, so khớp kết quả đo, sinh ca chơi.
// Thuần TS, chỉ nhận dữ liệu từ /phong-kiem-dinh/du-lieu.json (không đọc content trực tiếp),
// nên dùng được ở trình duyệt và trong scripts/game/bao-cao-thong-so.mjs.
import { chongLan, doanViet, soViet, type Doan, type GiaTriSo } from './doc-thong-so.ts';
import type { DacTinh, LopCatKhai, LopDaSac, LopUV, QuangTinhBai, LoaiQuangTinh } from './bang-kiem-dinh.ts';
import type { MauDaSac } from './mau-da-sac.ts';

/** Tăng khi đổi tên/xoá trường hoặc đổi nghĩa trường của du-lieu.json. Thêm trường thì không tăng. */
export const PHIEN_BAN = 2; // V15: bỏ trường nguon của đá, dungCu.*.nguon đổi tên thành bai

export type DangHuong = 'dang-huong' | 'di-huong';

// ---------- Nguồn gốc: tự nhiên / tổng hợp / đã xử lý (V14, F1) ----------
export type SongUV = 'dai' | 'ngan';
export type LoaiBienThe = 'tong-hop' | 'xu-ly';
export type DungCuDauHieu = 'kinhLup' | 'uv' | 'khucXa' | 'chatLong' | 'phanCuc';
export type DauHieuNguonGoc = {
  dungCu: DungCuDauHieu;
  /** 'canh': chỉ thấy khi nhìn từ cạnh bên / quanh lỗ khoan; bị chấu che ở 'gan-che'. */
  viTri: 'mat' | 'canh';
  /** Câu trích đã che tên (hiện trước khi kết luận loài). */
  chu: string;
  /** Câu trích nguyên văn (chỉ hiện sau khi đã kết luận đúng loài). */
  chuGoc: string;
};
export type BienThe = {
  /** `${slug}:${tu}:${i}` */
  id: string;
  loai: LoaiBienThe;
  /** Nguyên văn: tên mục deNham / tiêu đề ### / phương pháp đầu đoạn xuLy. */
  ten: string;
  tu: 'deNham' | 'xuLy' | 'nhanBiet';
  dauHieu: DauHieuNguonGoc[];
  canLab: boolean;
  khongPhatHien: boolean;
  /** Nguyên văn. */
  cauLab: string[];
};
export type NguonGocDa = { bienThe: BienThe[] };

export type DaGame = {
  slug: string;
  ten: string;
  tenEn?: string;
  tenViet?: string;
  nhom?: string;
  mau: string;
  kieu: string;
  mauSac: string[];
  thongSo: {
    congThuc?: string;
    doCung: GiaTriSo | null;
    chietSuat: GiaTriSo | null;
    tyTrong: GiaTriSo | null;
    heTinhThe?: string;
    /** nβ của đá lưỡng trục, chỉ khi bài điền ô "Chiết suất nβ" (có nguồn ở bài). Thiếu = bài không ghi, không suy. */
    chietSuatBeta?: GiaTriSo | null;
  };
  dangHuong: DangHuong | null;
  /**
   * Thể tập hợp vi tinh thể bán trong (mã não, ngọc bích…): dưới kính phân cực bắt chéo "luôn sáng" ở mọi góc xoay
   * (bài Kiểm định 3). dangHuong của các đá này là null (không dùng để loại nghi vấn); trường này chỉ để vẽ.
   */
  tapHop?: boolean;
  /** Trích từ bảng "Nhận biết & kiểm định" của thân bài; chữ đã che tên mọi loại đá. Thêm ở bản đầy đủ. */
  kiemDinh?: {
    luongChiet: GiaTriSo | null;
    daSac: DacTinh<LopDaSac> | null;
    phatQuang: DacTinh<LopUV> | null;
    /** Dữ liệu riêng từng sóng UV (V14). Khác null = bài ghi riêng sóng đó (lop có thể null: tuỳ mẫu). */
    phatQuangDai?: DacTinh<LopUV> | null;
    phatQuangNgan?: DacTinh<LopUV> | null;
    catKhai: DacTinh<LopCatKhai> | null;
    baoThe: string[];
    /** Bao thể nguyên văn (chưa che tên), chỉ để chế độ thật/giả tính lúc build; bản của bàn bỏ trường này. */
    baoTheGoc?: string[];
    /** Màu trục đa sắc tách từ dòng "Đa sắc" (mau-da-sac.ts, đợt 3D); tuBai false = bài không ghi màu. Tên màu đã che tên đá. */
    daSacMau?: MauDaSac | null;
    /** Lân quang bài ghi chắc chắn (đợt 3D): chu = màu theo chữ bài (đã che tên), tau = quy ước trình bày (giây). */
    lanQuang?: { chu: string; tau: number } | null;
  };
  /** Quang tính đọc từ hàng "Quang tính" của bài (quyết định 5); null = bài không ghi. Dùng qua quangTinhCua(). */
  quangTinh?: QuangTinhBai | null;
  /** v5: hàng Quang tính ghi "Không áp dụng" (thể tập hợp): chữ sau dấu ":" hay true. Xưởng phân cực đọc trường này. */
  quangTinhKhongApDung?: string | true;
  /** Bài ghi nhân đôi ảnh ở chính đá này VÀ có số lưỡng chiết > 0 (quyết định 4). */
  nhanDoi?: boolean;
  /** Đá đẳng hướng mà bài ghi lưỡng chiết / tắt sáng dị thường (ADR); yeu = bài ghi "yếu". */
  phanCucDiThuong?: { yeu: boolean } | null;
  /** Biến thể tổng hợp / đã xử lý cùng loài (V14). Không có = bài không có dữ liệu. */
  nguonGoc?: NguonGocDa;
  choiDuoc: {
    doCung: boolean; chietSuat: boolean; tyTrong: boolean; phanCuc: boolean;
    luongChiet?: boolean; daSac?: boolean; phatQuang?: boolean; catKhai?: boolean; baoThe?: boolean;
    phatQuangDai?: boolean; phatQuangNgan?: boolean; nguonGoc?: boolean;
  };
  deNham: { ten: string; cachPhanBiet?: string; daKhop: string[] }[];
  xuLy?: string;
  mo: string[];
  noiXuatHien: string[];
  /** Nước có chấm trên bản đồ mà bài đá có nhắc (thân bài, moTa, xuLy, deNham): không làm phương án nhiễu (N15). */
  nuocNhac?: string[];
  /** Tán sắc B–G đọc từ bảng "Tán sắc" của bài (V15, P1 điền ở xuat-du-lieu.ts); không có số = null. */
  tanSac?: number | null;
  /** v4 3D-Đ8: bài ghi "bán trong … đục" (banTrongTuBai): cabochon mép sáng, tâm đậm. Thiếu = không. */
  banTrong?: boolean;
  /** v6 (v5 3D-Đ12): bài ghi ánh labrador (anhLabradorTuBai, xuat-du-lieu.ts điền): kiểu 'anh-trang' vẽ mảng loé. */
  anhLabrador?: boolean;
};
export type ChatLong = {
  ten: string;
  tyTrong: number;
  /** Chiết suất chất lỏng, chỉ khi bảng của bài tỷ trọng có cột "Chiết suất" (quyết định 9); null = chưa có nguồn, vẽ "minh hoạ". */
  chietSuat?: number | null;
};
export type DungCu = {
  /** bai: link bài Kiểm định của dụng cụ (V15 đổi tên từ nguon: game không in nguồn, chỉ link bài). */
  /** chatLongTiepXuc: các mức chất lỏng tiếp xúc đọc từ bài Kiểm định 2 ("chiết suất 1,79 hoặc 1,81"), tăng dần. */
  khucXaKe: { gioiHan: number; bai: string; chatLongTiepXuc?: number[] };
  chatLong: { danhSach: ChatLong[]; dungSai: number; bai: string };
  /** khongDung: không dùng kính phân cực để loại nghi vấn (đục + tập hợp). tapHop: phần trong đó là thể tập hợp bán trong, vẽ "luôn sáng". */
  phanCuc: { khongDung: string[]; tapHop?: string[]; bai: string };
};
export type DuLieuGame = {
  phienBan: number;
  taoLuc: string;
  dungCu: DungCu;
  da: DaGame[];
  canhBao: string[];
  [khac: string]: unknown;
};

// ---------- Quang tính (đợt hiệu ứng 3D, quyết định 5) ----------
export type QuangTinh = {
  loai: LoaiQuangTinh;
  /** null = bài không ghi dấu (hoặc ghi cả hai); không đoán dấu từ hệ tinh thể. */
  dau: QuangTinhBai['dau'];
  /** true = đọc từ hàng "Quang tính" của bài; false = suy từ hệ tinh thể. */
  tuBai: boolean;
};
const TRUC_THEO_HE: Record<string, LoaiQuangTinh> = {
  'Lập phương': 'dang-huong', 'Vô định hình': 'dang-huong',
  'Bốn phương': 'don-truc', 'Sáu phương': 'don-truc', 'Ba phương': 'don-truc',
  'Trực thoi': 'luong-truc', 'Một nghiêng': 'luong-truc', 'Ba nghiêng': 'luong-truc',
};
/**
 * Một hàm quang tính dùng chung cho khúc xạ kế, kính phân cực, kính lưỡng sắc (2D và 3D).
 * Ưu tiên hàng "Quang tính" của bài; thiếu thì suy đơn / lưỡng trục / đẳng hướng từ hệ tinh thể, không đoán dấu.
 * null = không có cả hai (đá hữu cơ, đá nhiều khoáng vật).
 */
export function quangTinhCua(da: Pick<DaGame, 'quangTinh' | 'thongSo'>): QuangTinh | null {
  if (da.quangTinh) return { loai: da.quangTinh.loai, dau: da.quangTinh.dau, tuBai: true };
  const loai = da.thongSo.heTinhThe ? TRUC_THEO_HE[da.thongSo.heTinhThe] : undefined;
  return loai ? { loai, dau: null, tuBai: false } : null;
}

// ---------- Bảy bước (loạt bài kiem-dinh-*) ----------
export type Buoc = { so: number; ten: string; bai: string };
export const CAC_BUOC: Buoc[] = [
  { so: 1, ten: 'Kính lúp và quan sát', bai: '/chu-de/kiem-dinh-1-kinh-lup-va-quan-sat/' },
  { so: 2, ten: 'Khúc xạ kế', bai: '/chu-de/kiem-dinh-2-chiet-suat-khuc-xa-ke/' },
  { so: 3, ten: 'Kính phân cực và kính lưỡng sắc', bai: '/chu-de/kiem-dinh-3-kinh-phan-cuc-va-luong-sac/' },
  { so: 4, ten: 'Tỷ trọng', bai: '/chu-de/kiem-dinh-4-ty-trong/' },
  { so: 5, ten: 'Đèn UV', bai: '/chu-de/kiem-dinh-5-quang-pho-va-uv/' },
  { so: 6, ten: 'Kính hiển vi: bao thể', bai: '/chu-de/kiem-dinh-6-bao-the/' },
  { so: 7, ten: 'Tự nhiên, tổng hợp, giả hay xử lý', bai: '/chu-de/kiem-dinh-7-tong-hop-va-xu-ly/' },
];
/** Bước cuối có dụng cụ trong phòng kiểm định (bước 7 là chế độ riêng). */
export const BUOC_CUOI = 6;
/** Mở thêm một bước sau mỗi bấy nhiêu ca giải đúng. */
export const CA_MOI_BUOC = 2;
export const BUOC_DAU = 2;
export const buocDaMo = (caDung: number, moHet = false) =>
  moHet ? BUOC_CUOI : Math.min(BUOC_CUOI, BUOC_DAU + Math.floor(caDung / CA_MOI_BUOC));

// ---------- Phép đo ----------
export type MaPhepDo =
  | 'chietSuat' | 'luongChiet' | 'doCung' | 'catKhai' | 'phanCuc' | 'daSac' | 'phatQuang'
  | 'phatQuangDai' | 'phatQuangNgan' | 'baoThe' | `chatLong-${number}`
  /** Chỉ ở bàn thẩm định, bước nguồn gốc: soi lại kính lúp tìm dấu vết tổng hợp / xử lý (không loại nghi vấn). */
  | 'dauVet';
export type NhomPhepDo = 'khucXa' | 'doCung' | 'phanCuc' | 'chatLong' | 'quanSat' | 'uv' | 'hienVi';
export type PhepDo = { ma: MaPhepDo; ten: string; nhom: NhomPhepDo; buoc: number; loaiTru: boolean };

export const cacPhepDo = (dc: DungCu): PhepDo[] => [
  { ma: 'catKhai', ten: 'Soi cát khai', nhom: 'quanSat', buoc: 1, loaiTru: true },
  { ma: 'doCung', ten: 'Thử độ cứng', nhom: 'doCung', buoc: 1, loaiTru: true },
  { ma: 'chietSuat', ten: 'Khúc xạ kế', nhom: 'khucXa', buoc: 2, loaiTru: true },
  { ma: 'luongChiet', ten: 'Lưỡng chiết', nhom: 'khucXa', buoc: 2, loaiTru: true },
  { ma: 'phanCuc', ten: 'Kính phân cực', nhom: 'phanCuc', buoc: 3, loaiTru: true },
  { ma: 'daSac', ten: 'Kính lưỡng sắc', nhom: 'phanCuc', buoc: 3, loaiTru: true },
  ...dc.chatLong.danhSach.map((c, i) => ({
    ma: `chatLong-${i}` as MaPhepDo,
    ten: `Chất lỏng ${soViet(c.tyTrong)}`,
    nhom: 'chatLong' as const,
    buoc: 4,
    loaiTru: true,
  })),
  { ma: 'phatQuang', ten: 'Đèn UV', nhom: 'uv', buoc: 5, loaiTru: true },
  { ma: 'phatQuangDai', ten: 'Đèn UV sóng dài', nhom: 'uv', buoc: 5, loaiTru: true },
  { ma: 'phatQuangNgan', ten: 'Đèn UV sóng ngắn', nhom: 'uv', buoc: 5, loaiTru: true },
  { ma: 'baoThe', ten: 'Soi bao thể', nhom: 'hienVi', buoc: 6, loaiTru: false },
];
export const phepDoDenBuoc = (dc: DungCu, buoc: number) => cacPhepDo(dc).filter((p) => p.buoc <= buoc);

// ---------- Đèn UV theo sóng (V14, F3) ----------
const maSong = (song: SongUV) => (song === 'dai' ? 'phatQuangDai' : 'phatQuangNgan');
/** Bài có ghi riêng sóng này không (không tính suy từ "trơ" của dòng gộp). */
export const coDuLieuSong = (d: DaGame, song: SongUV): boolean => !!d.kiemDinh?.[maSong(song)];
/**
 * Lớp dùng để loại nghi vấn ở một sóng: dữ liệu riêng sóng nếu có; không có thì "trơ" của dòng gộp
 * áp cho cả hai sóng; "phát quang" không kèm sóng thì không suy ra từng sóng (null).
 */
export function lopTheoSong(d: DaGame, song: SongUV): DacTinh<LopUV> | null {
  const kd = d.kiemDinh;
  const rieng = kd?.[maSong(song)];
  if (rieng) return rieng;
  const gop = kd?.phatQuang;
  if (gop?.lop?.length === 1 && gop.lop[0] === 'tro') return gop;
  return null;
}

// ---------- Biến thể chơi được (V14, F1) ----------
/**
 * Đá ghép (doublet, triplet) không phải "đã xử lý": bài Kiểm định 7 tách tự nhiên / tổng hợp / giả / đã xử lý, và bài
 * opal ghi đá ghép "không phải opal nguyên khối". Bước hai chỉ có bốn kết luận nên không chơi biến thể ghép (V14, decision.md).
 */
export const laDaGhep = (b: BienThe): boolean =>
  /(?<!\p{L})(?:ghép|doublet|triplet)(?!\p{L})/iu.test([b.ten, ...b.dauHieu.map((d) => d.chuGoc)].join(' '));
/** Chỉ biến thể mà mọi dấu hiệu bài ghi đều nhìn được bằng kính lúp, không cần lab, không "không phát hiện được", không phải đá ghép. */
export const choiDuocBienThe = (b: BienThe): boolean =>
  !b.canLab && !b.khongPhatHien && b.dauHieu.length > 0 && b.dauHieu.every((d) => d.dungCu === 'kinhLup') && !laDaGhep(b);
export const bienTheChoiDuoc = (d: DaGame): BienThe[] => (d.nguonGoc?.bienThe ?? []).filter(choiDuocBienThe);

type KetQuaNoi = 'noi' | 'lo-lung' | 'chim';
type DauHieu =
  | { loai: 'khucXa'; thay: Doan[]; am: boolean }
  | { loai: 'doan'; doan: Doan[] }
  | { loai: 'dangHuong'; gt: DangHuong }
  | { loai: 'noi'; tap: KetQuaNoi[] }
  | { loai: 'lop'; lop: string[] | null; chu: string }
  | { loai: 'chu'; doan: string[] };

const chatLongCua = (ma: MaPhepDo, dc: DungCu) =>
  ma.startsWith('chatLong-') ? dc.chatLong.danhSach[Number(ma.slice(9))] : undefined;

/** "Dấu hiệu" mà một dụng cụ cho ra với một loại đá; null = không có dữ liệu / không đo được. */
export function dauHieu(da: DaGame, ma: MaPhepDo, dc: DungCu): DauHieu | null {
  const t = da.thongSo;
  const kd = da.kiemDinh;
  if (ma === 'chietSuat') {
    if (!t.chietSuat) return null;
    // Khúc xạ kế chỉ đọc được dưới chiết suất của chất lỏng tiếp xúc (1,81): cao hơn là "kết quả âm".
    const L = dc.khucXaKe.gioiHan;
    const thay: Doan[] = [];
    let am = false;
    for (const d of t.chietSuat.doan) {
      if (d.max > L) am = true;
      if (d.min < L) thay.push({ min: d.min, max: Math.min(d.max, L) });
    }
    return { loai: 'khucXa', thay, am };
  }
  if (ma === 'luongChiet') {
    // Lưỡng chiết đọc trên khúc xạ kế: chỉ đọc được khi cả hai vạch bóng nằm dưới 1,81.
    if (!kd?.luongChiet || !t.chietSuat || t.chietSuat.max >= dc.khucXaKe.gioiHan) return null;
    return { loai: 'doan', doan: kd.luongChiet.doan };
  }
  if (ma === 'doCung') return t.doCung ? { loai: 'doan', doan: t.doCung.doan } : null;
  if (ma === 'phanCuc') return da.dangHuong ? { loai: 'dangHuong', gt: da.dangHuong } : null;
  if (ma === 'daSac' || ma === 'phatQuang' || ma === 'catKhai') {
    const v = kd?.[ma];
    return v ? { loai: 'lop', lop: v.lop, chu: v.chu } : null;
  }
  if (ma === 'phatQuangDai' || ma === 'phatQuangNgan') {
    const v = lopTheoSong(da, ma === 'phatQuangDai' ? 'dai' : 'ngan');
    return v ? { loai: 'lop', lop: v.lop, chu: v.chu } : null;
  }
  if (ma === 'baoThe') return kd?.baoThe.length ? { loai: 'chu', doan: kd.baoThe } : null;
  const cl = chatLongCua(ma, dc);
  if (!cl || !t.tyTrong) return null;
  const r4 = (x: number) => Math.round(x * 1e4) / 1e4; // tránh sai số dấu phẩy động (2,65 + 0,01)
  const duoi = r4(cl.tyTrong - dc.chatLong.dungSai);
  const tren = r4(cl.tyTrong + dc.chatLong.dungSai);
  const tap = new Set<KetQuaNoi>();
  for (const k of t.tyTrong.doan) {
    if (k.min < duoi) tap.add('noi');
    if (k.max > tren) tap.add('chim');
    if (k.min <= tren && k.max >= duoi) tap.add('lo-lung');
  }
  return { loai: 'noi', tap: (['noi', 'lo-lung', 'chim'] as const).filter((x) => tap.has(x)) };
}

/** Hai loại đá có thể cho cùng kết quả với dụng cụ này không. null = thiếu dữ liệu, không kết luận. */
export function hopNhau(a: DaGame, b: DaGame, ma: MaPhepDo, dc: DungCu): boolean | null {
  const x = dauHieu(a, ma, dc);
  const y = dauHieu(b, ma, dc);
  if (!x || !y) return null;
  if (x.loai === 'khucXa' && y.loai === 'khucXa') return chongLan(x.thay, y.thay) || (x.am && y.am);
  if (x.loai === 'doan' && y.loai === 'doan') return chongLan(x.doan, y.doan);
  if (x.loai === 'dangHuong' && y.loai === 'dangHuong') return x.gt === y.gt;
  if (x.loai === 'noi' && y.loai === 'noi') return x.tap.some((k) => y.tap.includes(k));
  if (x.loai === 'lop' && y.loai === 'lop') {
    // Chữ không xếp lớp được (rào đón, nguồn mâu thuẫn) thì không loại.
    if (!x.lop || !y.lop) return null;
    return x.lop.some((k) => y.lop!.includes(k));
  }
  return null; // bao thể: manh mối chữ, không tự loại
}

const coTrong = (cho: MaPhepDo[] | undefined, ma: MaPhepDo) => !cho || cho.includes(ma);

/** Có dụng cụ nào (trong số được phép) tách được hai đá không. Không tách được = chỉ khác màu → không chung ca. */
export const phanBietDuoc = (a: DaGame, b: DaGame, dc: DungCu, cho?: MaPhepDo[]) =>
  cacPhepDo(dc).some((p) => coTrong(cho, p.ma) && hopNhau(a, b, p.ma, dc) === false);

const TEN_NOI: Record<KetQuaNoi, string> = { noi: 'nổi', 'lo-lung': 'lơ lửng', chim: 'chìm' };
const noiDanh = (ds: string[]) => (ds.length < 2 ? ds.join('') : `${ds.slice(0, -1).join(', ')} hoặc ${ds.at(-1)}`);
const trich = (chu: string) => `Bài ghi: “${chu}”.`;

/**
 * @deprecated Không hiện cho người chơi (sổ ghi dùng cauSoNgan trong ban.ts). Chỉ scripts/game/bao-cao-thong-so.mjs còn
 * gọi để kiểm chữ trích không lộ tên đáp án. Không nối lại vào giao diện: chữ ở đây có diễn giải (luật V15 cấm).
 */
export function moTaKetQua(da: DaGame, ma: MaPhepDo, dc: DungCu): string {
  const h = dauHieu(da, ma, dc);
  if (!h) {
    if (ma === 'luongChiet' && da.kiemDinh?.luongChiet) return 'Không đọc được: chiết suất vượt thang.';
    return ma === 'chietSuat' || ma === 'doCung' || ma === 'phanCuc' || ma.startsWith('chatLong')
      ? 'Không đo được trên mẫu này.'
      : 'Bài chưa ghi kết quả này.';
  }
  if (h.loai === 'khucXa') {
    const L = soViet(dc.khucXaKe.gioiHan);
    const thay = noiDanh(h.thay.map((d) => doanViet(d, 3))); // khúc xạ kế đọc tới phần nghìn
    if (!h.thay.length) return `Không thấy vạch bóng dưới ${L}: kết quả âm (chiết suất cao hơn chất lỏng tiếp xúc).`;
    const cau = `Vạch bóng đọc được trong khoảng ${thay}.`;
    return h.am ? `${cau} Có mẫu cho kết quả âm.` : cau;
  }
  if (h.loai === 'doan' && ma === 'luongChiet') {
    if (h.doan.every((d) => d.max === 0)) return 'Chỉ một vạch bóng, không đổi khi xoay mẫu: không thấy lưỡng chiết.';
    const ds = h.doan.filter((d) => d.max > 0).map((d) => doanViet(d, 3));
    const khong = h.doan.some((d) => d.max === 0) ? ' Có nguồn ghi không có lưỡng chiết.' : '';
    return `Hiệu hai vạch bóng (lưỡng chiết) khoảng ${noiDanh(ds)}.${khong}`;
  }
  if (h.loai === 'doan') return `Độ cứng Mohs khoảng ${noiDanh(h.doan.map((d) => doanViet(d)))}.`;
  if (h.loai === 'dangHuong') {
    return h.gt === 'dang-huong'
      ? 'Phân cực: tối suốt vòng.'
      : 'Phân cực: sáng tối 4 lần mỗi vòng.';
  }
  if (h.loai === 'lop') {
    const l = h.lop?.length === 1 ? h.lop[0] : null;
    const cau: Record<string, string> = {
      co: 'Hai ô màu khác nhau: mẫu có đa sắc.',
      khong: 'Hai ô cùng một màu: không thấy đa sắc.',
      tro: 'Mẫu trơ dưới đèn UV.',
      'phat-quang': 'Mẫu phát quang dưới đèn UV.',
      ro: 'Thấy mặt cát khai phẳng dưới kính lúp: cát khai rõ.',
      'khong-ro': 'Không thấy mặt cát khai rõ.',
    };
    if (ma === 'phatQuangDai' || ma === 'phatQuangNgan') {
      const s = ma === 'phatQuangDai' ? 'dài' : 'ngắn';
      cau.tro = `Mẫu trơ dưới UV sóng ${s}.`;
      cau['phat-quang'] = `Mẫu phát quang dưới UV sóng ${s}.`;
    }
    const dau = l ? cau[l] : 'Tuỳ mẫu.';
    return `${dau} ${trich(h.chu)}`;
  }
  if (h.loai === 'chu') return `Dưới kính hiển vi: ${h.doan.join(' ')}`;
  const cl = chatLongCua(ma, dc)!;
  const d = soViet(cl.tyTrong);
  if (h.tap.length === 1) {
    const k = h.tap[0];
    const so = k === 'noi' ? `nhẹ hơn ${d}` : k === 'chim' ? `nặng hơn ${d}` : `xấp xỉ ${d}`;
    return `Mẫu ${TEN_NOI[k]}: tỷ trọng ${so}.`;
  }
  return `Tuỳ mẫu: có thể ${noiDanh(h.tap.map((k) => TEN_NOI[k]))} (tỷ trọng quanh ${d}).`;
}

/** Số dụng cụ có dữ liệu trong bốn dụng cụ gốc (chiết suất, tỷ trọng, độ cứng, phân cực). */
export const soDungCuCoDuLieu = (da: DaGame) =>
  [da.choiDuoc.doCung, da.choiDuoc.chietSuat, da.choiDuoc.tyTrong, da.choiDuoc.phanCuc].filter(Boolean).length;
export const coTheLamDapAn = (da: DaGame) => soDungCuCoDuLieu(da) >= 3;

// ---------- Sinh ca ----------
export type DoKho = 'thuong' | 'kho';
export type Ca = { dapAn: DaGame; nghiVan: DaGame[]; doKho: number; kho: boolean; buoc: number };
export const NGAN_SACH = 4;

/** Số phép đo ít nhất (trong số được phép) để loại hết nghi vấn sai. Infinity nếu không loại hết được. */
export function soPhepDoToiThieu(dapAn: DaGame, nghiVan: DaGame[], dc: DungCu, cho?: MaPhepDo[]): number {
  const sai = nghiVan.filter((d) => d.slug !== dapAn.slug);
  if (!sai.length) return 0;
  const du = (1 << sai.length) - 1;
  const mat = [...new Set(
    cacPhepDo(dc)
      .filter((p) => coTrong(cho, p.ma))
      .map((p) => sai.reduce((m, d, j) => (hopNhau(dapAn, d, p.ma, dc) === false ? m | (1 << j) : m), 0))
      .filter((m) => m),
  )];
  let tang = [0];
  for (let k = 1; k <= Math.min(mat.length, 6); k++) {
    const moi = new Set<number>();
    for (const t of tang) for (const m of mat) moi.add(t | m);
    if (moi.has(du)) return k;
    tang = [...moi];
  }
  return Infinity;
}

const tron = <T>(ds: T[], rand: () => number) => {
  const a = [...ds];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Các đá có quan hệ "dễ nhầm" với đá này, theo deNham của cả hai phía. */
export function daDeNham(dl: DuLieuGame, da: DaGame): string[] {
  const s = new Set(da.deNham.flatMap((n) => n.daKhop));
  for (const k of dl.da) if (k.deNham.some((n) => n.daKhop.includes(da.slug))) s.add(k.slug);
  s.delete(da.slug);
  return [...s];
}

/** cho: danh sách phép đo được dùng, thay cho "mọi phép đo tới bước buoc" (bàn thẩm định: theo hình thức mẫu). */
/** mauToiThieu: số nghi vấn sai tối thiểu phải cùng nhóm màu với đáp án (bàn thẩm định vẽ đá đúng màu). */
/**
 * uuTien, uuTienToiThieu (v7 GD-1): slug đá ưu tiên làm nghi vấn (đá cùng mỏ khi luyện mỏ) và số nghi vấn sai tối thiểu
 * lấy từ tập đó. Chỉ đổi thứ tự xếp, không gọi thêm rand: không truyền thì ca sinh y như trước.
 */
export type TuyChonCa = {
  buoc?: number; kho?: boolean; cho?: MaPhepDo[]; mauToiThieu?: number; uuTien?: ReadonlySet<string>; uuTienToiThieu?: number;
};
/** Đưa đá ưu tiên lên trước, giữ thứ tự còn lại; `giu` phần tử đầu (chỗ của nghi vấn dễ nhầm ở ca khó) đứng yên. */
const xepUuTien = (ds: DaGame[], uu: ReadonlySet<string>, giu = 0) => {
  const dau = ds.slice(0, giu), sau = ds.slice(giu);
  return [...dau, ...sau.filter((d) => uu.has(d.slug)), ...sau.filter((d) => !uu.has(d.slug))];
};

/**
 * Chọn đáp án + 3–5 nghi vấn sai, chỉ dùng dụng cụ của các bước đã mở. Quy tắc:
 * - mỗi nghi vấn sai tách được khỏi đáp án bằng ít nhất một dụng cụ đã mở (không để màu quyết định);
 * - không có cặp nào trong ca không tách được bằng dụng cụ đã mở (vd. aquamarine/ngọc lục bảo);
 * - ca thường: nghi vấn ngoài danh sách dễ nhầm, ưu tiên cùng nhóm màu để hình không lộ đáp án;
 * - ca khó: ít nhất hai nghi vấn lấy từ danh sách dễ nhầm (deNham, cả hai chiều);
 * - loại được hết trong NGAN_SACH lượt đo.
 */
export function taoCa(dl: DuLieuGame, rand: () => number = Math.random, dapAnChon?: string, tuyChon: TuyChonCa = {}): Ca | null {
  const dc = dl.dungCu;
  const buoc = tuyChon.buoc ?? BUOC_CUOI;
  const kho = !!tuyChon.kho;
  const cho = tuyChon.cho ?? phepDoDenBuoc(dc, buoc).map((p) => p.ma);
  const ungVien = dl.da.filter(coTheLamDapAn);
  const thuTu = dapAnChon ? ungVien.filter((d) => d.slug === dapAnChon) : tron(ungVien, rand);
  for (const dapAn of thuTu) {
    const nham = new Set(daDeNham(dl, dapAn));
    // Không đổi giữa các lần thử: tính một lần cho mỗi đáp án (L-7b).
    const pool = dl.da.filter((d) => d.slug !== dapAn.slug && phanBietDuoc(dapAn, d, dc, cho));
    const cungMau = (d: DaGame) => d.mauSac.some((m) => dapAn.mauSac.includes(m));
    const khac = pool.filter((d) => !nham.has(d.slug));
    for (let lan = 0; lan < 8; lan++) {
      const soSai = 3 + Math.floor(rand() * 3);
      const xepThuong = [...tron(khac.filter(cungMau), rand), ...tron(khac.filter((d) => !cungMau(d)), rand)];
      const uu = tuyChon.uuTien;
      // Ca thường có tập ưu tiên (luyện mỏ): đá dễ nhầm cùng mỏ (hồng ngọc / spinel, topaz / aquamarine) vẫn được làm
      // nghi vấn, vì đá cùng mỏ hay dễ nhầm với nhau; ca vẫn không phải ca khó (không +50).
      const xepNham = kho ? tron(pool.filter((d) => nham.has(d.slug)), rand)
        : uu ? tron(pool.filter((d) => nham.has(d.slug) && uu.has(d.slug)), rand) : [];
      // Ca khó: hai chỗ đầu vẫn của nghi vấn dễ nhầm (ưu tiên đá dễ nhầm cùng mỏ), rồi mới tới đá ưu tiên khác.
      const xep = uu ? xepUuTien([...xepUuTien(xepNham, uu), ...xepThuong], uu, kho ? Math.min(2, xepNham.length) : 0)
        : [...xepNham, ...xepThuong];
      const chon: DaGame[] = [dapAn];
      for (const d of xep) {
        if (chon.length > soSai) break;
        if (chon.every((c) => phanBietDuoc(c, d, dc, cho))) chon.push(d);
      }
      if (chon.length < 4) break;
      if (kho && chon.filter((d) => nham.has(d.slug)).length < 2) break;
      if (uu && tuyChon.uuTienToiThieu && chon.filter((d) => d !== dapAn && uu.has(d.slug)).length < tuyChon.uuTienToiThieu) continue;
      if (tuyChon.mauToiThieu && chon.filter((d) => d !== dapAn && cungMau(d)).length < tuyChon.mauToiThieu) continue;
      const doKho = soPhepDoToiThieu(dapAn, chon, dc, cho);
      if (doKho <= NGAN_SACH) return { dapAn, nghiVan: tron(chon, rand), doKho, kho, buoc };
    }
  }
  return null;
}

/** Đoạn phân biệt lấy nguyên văn từ deNham: của đáp án nói về đá bị đoán nhầm, hoặc ngược lại. */
export function doanPhanBiet(dapAn: DaGame, doanNham: DaGame) {
  const tu = (nguon: DaGame, dich: DaGame) =>
    nguon.deNham.filter((n) => n.cachPhanBiet && n.daKhop.includes(dich.slug)).map((n) => ({ ...n, cua: nguon }));
  return [...tu(dapAn, doanNham), ...tu(doanNham, dapAn)];
}

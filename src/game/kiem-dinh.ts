// Logic Phòng kiểm định: dụng cụ, so khớp kết quả đo, sinh ca chơi.
// Thuần TS, chỉ nhận dữ liệu từ /phong-kiem-dinh/du-lieu.json (không đọc content trực tiếp),
// nên dùng được ở trình duyệt và trong scripts/game/bao-cao-thong-so.mjs.
import { chongLan, doanViet, soViet, type Doan, type GiaTriSo } from './doc-thong-so.ts';

/** Tăng khi đổi tên/xoá trường hoặc đổi nghĩa trường của du-lieu.json. Thêm trường thì không tăng. */
export const PHIEN_BAN = 1;

export type DangHuong = 'dang-huong' | 'di-huong';
export type DaGame = {
  slug: string;
  ten: string;
  tenEn?: string;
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
  };
  dangHuong: DangHuong | null;
  choiDuoc: { doCung: boolean; chietSuat: boolean; tyTrong: boolean; phanCuc: boolean };
  deNham: { ten: string; cachPhanBiet?: string; daKhop: string[] }[];
  xuLy?: string;
  mo: string[];
  noiXuatHien: string[];
  nguon: { sach: string }[];
};
export type ChatLong = { ten: string; tyTrong: number };
export type DungCu = {
  khucXaKe: { gioiHan: number; nguon: string };
  chatLong: { danhSach: ChatLong[]; dungSai: number; nguon: string };
  phanCuc: { khongDung: string[]; nguon: string };
};
export type DuLieuGame = {
  phienBan: number;
  taoLuc: string;
  dungCu: DungCu;
  da: DaGame[];
  canhBao: string[];
  [khac: string]: unknown;
};

// ---------- Phép đo ----------
export type MaPhepDo = 'chietSuat' | 'doCung' | 'phanCuc' | `chatLong-${number}`;
export type PhepDo = { ma: MaPhepDo; ten: string; nhom: 'khucXa' | 'doCung' | 'phanCuc' | 'chatLong' };

export const cacPhepDo = (dc: DungCu): PhepDo[] => [
  { ma: 'chietSuat', ten: 'Khúc xạ kế', nhom: 'khucXa' },
  { ma: 'phanCuc', ten: 'Kính phân cực', nhom: 'phanCuc' },
  ...dc.chatLong.danhSach.map((c, i) => ({
    ma: `chatLong-${i}` as MaPhepDo,
    ten: `Chất lỏng ${soViet(c.tyTrong)}`,
    nhom: 'chatLong' as const,
  })),
  { ma: 'doCung', ten: 'Thử độ cứng', nhom: 'doCung' },
];

type KetQuaNoi = 'noi' | 'lo-lung' | 'chim';
type DauHieu =
  | { loai: 'khucXa'; thay: Doan[]; am: boolean }
  | { loai: 'doan'; doan: Doan[] }
  | { loai: 'dangHuong'; gt: DangHuong }
  | { loai: 'noi'; tap: KetQuaNoi[] };

const chatLongCua = (ma: MaPhepDo, dc: DungCu) =>
  ma.startsWith('chatLong-') ? dc.chatLong.danhSach[Number(ma.slice(9))] : undefined;

/** "Dấu hiệu" mà một dụng cụ cho ra với một loại đá; null = không có dữ liệu / không đo được. */
export function dauHieu(da: DaGame, ma: MaPhepDo, dc: DungCu): DauHieu | null {
  const t = da.thongSo;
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
  if (ma === 'doCung') return t.doCung ? { loai: 'doan', doan: t.doCung.doan } : null;
  if (ma === 'phanCuc') return da.dangHuong ? { loai: 'dangHuong', gt: da.dangHuong } : null;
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
  return null;
}

/** Có dụng cụ nào tách được hai đá không. Không tách được = chỉ khác màu → không bao giờ chung một ca. */
export const phanBietDuoc = (a: DaGame, b: DaGame, dc: DungCu) =>
  cacPhepDo(dc).some((p) => hopNhau(a, b, p.ma, dc) === false);

const TEN_NOI: Record<KetQuaNoi, string> = { noi: 'nổi', 'lo-lung': 'lơ lửng', chim: 'chìm' };
const noiDanh = (ds: string[]) => (ds.length < 2 ? ds.join('') : `${ds.slice(0, -1).join(', ')} hoặc ${ds.at(-1)}`);

/** Câu kết quả hiển thị cho người chơi. Dựng từ số đã phân tích, không dùng chuỗi gốc (chuỗi gốc có thể lộ tên, như "cả nhóm"). */
export function moTaKetQua(da: DaGame, ma: MaPhepDo, dc: DungCu): string {
  const h = dauHieu(da, ma, dc);
  if (!h) return 'Không đo được trên mẫu này.';
  if (h.loai === 'khucXa') {
    const L = soViet(dc.khucXaKe.gioiHan);
    const thay = noiDanh(h.thay.map((d) => doanViet(d, 3))); // khúc xạ kế đọc tới phần nghìn
    if (!h.thay.length) return `Không thấy vạch bóng nào dưới ${L}: chiết suất cao hơn chất lỏng tiếp xúc (kết quả âm).`;
    const cau = `Vạch bóng đọc được trong khoảng ${thay}.`;
    return h.am ? `${cau} Có mẫu không thấy vạch nào dưới ${L} (chiết suất vượt thang đo).` : cau;
  }
  if (h.loai === 'doan') return `Độ cứng Mohs khoảng ${noiDanh(h.doan.map(doanViet))}.`;
  if (h.loai === 'dangHuong') {
    return h.gt === 'dang-huong'
      ? 'Giữ tối suốt vòng xoay: đá đẳng hướng (hệ lập phương hoặc vô định hình).'
      : 'Sáng tối bốn lần mỗi vòng: đá dị hướng (không thuộc hệ lập phương).';
  }
  const cl = chatLongCua(ma, dc)!;
  const d = soViet(cl.tyTrong);
  if (h.tap.length === 1) {
    const k = h.tap[0];
    const so = k === 'noi' ? `nhẹ hơn ${d}` : k === 'chim' ? `nặng hơn ${d}` : `xấp xỉ ${d}`;
    return `Mẫu ${TEN_NOI[k]}: tỷ trọng ${so}.`;
  }
  return `Tuỳ mẫu: có thể ${noiDanh(h.tap.map((k) => TEN_NOI[k]))}, vì khoảng tỷ trọng của loại đá này trùm mức ${d}.`;
}

/** Số dụng cụ có dữ liệu (chiết suất, tỷ trọng, độ cứng, phân cực). */
export const soDungCuCoDuLieu = (da: DaGame) => Object.values(da.choiDuoc).filter(Boolean).length;
export const coTheLamDapAn = (da: DaGame) => soDungCuCoDuLieu(da) >= 3;

// ---------- Sinh ca ----------
export type Ca = { dapAn: DaGame; nghiVan: DaGame[]; doKho: number };
export const NGAN_SACH = 4;

/** Số phép đo ít nhất để loại hết nghi vấn sai (vét cạn, số phép đo nhỏ). */
export function soPhepDoToiThieu(dapAn: DaGame, nghiVan: DaGame[], dc: DungCu): number {
  const sai = nghiVan.filter((d) => d.slug !== dapAn.slug);
  const phep = cacPhepDo(dc).map((p) => sai.map((d) => hopNhau(dapAn, d, p.ma, dc) === false));
  const n = phep.length;
  let tot = Infinity;
  for (let mask = 0; mask < 1 << n; mask++) {
    let dem = 0;
    for (let m = mask; m; m &= m - 1) dem++;
    if (dem >= tot) continue;
    if (sai.every((_, j) => phep.some((p, i) => mask & (1 << i) && p[j]))) tot = dem;
  }
  return tot;
}

const tron = <T>(ds: T[], rand: () => number) => {
  const a = [...ds];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Chọn đáp án + 3–5 nghi vấn sai. Quy tắc:
 * - mỗi nghi vấn sai tách được khỏi đáp án bằng ít nhất một dụng cụ (không để màu quyết định);
 * - không có cặp nào trong ca chỉ khác nhau ở màu (aquamarine/ngọc lục bảo, thạch anh tím/vàng…);
 * - ưu tiên nghi vấn cùng nhóm màu với đáp án, để màu của hình không lộ đáp án;
 * - loại được hết trong NGAN_SACH lượt đo.
 */
export function taoCa(dl: DuLieuGame, rand: () => number = Math.random, dapAnChon?: string): Ca | null {
  const dc = dl.dungCu;
  const ungVien = dl.da.filter(coTheLamDapAn);
  const thuTu = dapAnChon ? ungVien.filter((d) => d.slug === dapAnChon) : tron(ungVien, rand);
  for (const dapAn of thuTu) {
    for (let lan = 0; lan < 8; lan++) {
      const soSai = 3 + Math.floor(rand() * 3);
      const pool = dl.da.filter((d) => d.slug !== dapAn.slug && phanBietDuoc(dapAn, d, dc));
      const cungMau = (d: DaGame) => d.mauSac.some((m) => dapAn.mauSac.includes(m));
      const xep = [...tron(pool.filter(cungMau), rand), ...tron(pool.filter((d) => !cungMau(d)), rand)];
      const chon: DaGame[] = [dapAn];
      for (const d of xep) {
        if (chon.length > soSai) break;
        if (chon.every((c) => phanBietDuoc(c, d, dc))) chon.push(d);
      }
      if (chon.length < 4) break;
      const doKho = soPhepDoToiThieu(dapAn, chon, dc);
      if (doKho <= NGAN_SACH) return { dapAn, nghiVan: tron(chon, rand), doKho };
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

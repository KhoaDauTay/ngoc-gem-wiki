// Logic bàn thẩm định (Phiên bản 12, docs/phien-ban/v12.md): hình thức mẫu, dụng cụ trên giá, quan sát của một ca.
// Cơ chế theo thiết kế game "Nhà Thẩm Định" của chủ dự án: đo miễn phí, không giới hạn lượt; hình thức mẫu
// (rời, thô, gắn nhẫn) quyết định dụng cụ nào áp được, và từ chối luôn có lý do; nghi vấn bị loại theo
// GIÁ TRỊ đo được trên mẫu (lấy ngẫu nhiên trong khoảng số của bài), không theo cả khoảng.
// Thuần TS: không DOM, không three.js, dùng được trong script kiểm.
// V14: đèn UV hai sóng, bước hai "tự nhiên / tổng hợp / đã xử lý" (chỉ mở sau khi đúng loài), con dấu gửi lab.
import { soViet } from './doc-thong-so.ts';
import {
  cacPhepDo, taoCa, coDuLieuSong, lopTheoSong, bienTheChoiDuoc,
  type BienThe, type Ca, type DaGame, type DauHieuNguonGoc, type DuLieuGame, type DungCu, type MaPhepDo, type SongUV,
} from './kiem-dinh.ts';
import type { Doan, GiaTriSo } from './doc-thong-so.ts';
export type { SongUV } from './kiem-dinh.ts';

// ---------- Hình thức mẫu ----------
export type HinhThuc = 'roi' | 'tho' | 'gan-lo' | 'gan-che';
export const TEN_HINH_THUC: Record<HinhThuc, string> = {
  roi: 'Đá rời, đã mài giác',
  tho: 'Đá thô, chưa mài',
  'gan-lo': 'Gắn trên nhẫn, mặt bàn lộ',
  'gan-che': 'Gắn trên nhẫn, chấu che mặt bàn',
};

// ---------- Dụng cụ trên giá ----------
export type MaDungCu = 'kinh-lup' | 'khuc-xa-ke' | 'phan-cuc' | 'luong-sac' | 'chat-long' | 'uv';
/** thaoTac: một câu hiện ở góc sân khấu khi cầm dụng cụ, nói tay đang làm gì (thiết kế cũ: dụng cụ phải tự giải thích). */
export type DungCuBan = { ma: MaDungCu; ten: string; bai: string; cachDung: string; thaoTac: string };
export const GIA_DUNG_CU: DungCuBan[] = [
  { ma: 'kinh-lup', ten: 'Kính lúp 10×', bai: '/chu-de/kiem-dinh-1-kinh-lup-va-quan-sat/', cachDung: 'Kéo ngang trên viên đá để xoay, chỉnh núm lấy nét cho ảnh rõ (hoặc lăn chuột trên khung). Bao thể và mặt cát khai chỉ hiện khi vừa đúng nét vừa đúng góc bắt sáng; buông tay khi đã thấy để ghi vào sổ.', thaoTac: 'Kính lúp 10×: kéo ngang để xoay đá, lăn chuột để lấy nét' },
  { ma: 'khuc-xa-ke', ten: 'Khúc xạ kế', bai: '/chu-de/kiem-dinh-2-chiet-suat-khuc-xa-ke/', cachDung: 'Đá đã được úp mặt bàn lên lăng kính, có giọt dung dịch tiếp xúc. Nhìn qua thị kính (thang bên dưới), kéo sợi chỉ tới mép bóng. Đá lưỡng chiết cho hai mép.', thaoTac: 'Khúc xạ kế: đá úp mặt bàn lên lăng kính, đèn vàng chiếu từ phía sau' },
  { ma: 'phan-cuc', ten: 'Kính phân cực', bai: '/chu-de/kiem-dinh-3-kinh-phan-cuc-va-luong-sac/', cachDung: 'Kéo để xoay đá giữa hai kính phân cực bắt chéo. Xoay ít nhất nửa vòng rồi mới kết luận.', thaoTac: 'Kính phân cực: đá nằm giữa hai tấm lọc vuông góc, kéo ngang để xoay' },
  { ma: 'luong-sac', ten: 'Kính lưỡng sắc', bai: '/chu-de/kiem-dinh-3-kinh-phan-cuc-va-luong-sac/', cachDung: 'Nhìn qua kính (hai ô bên dưới): hai ô cạnh nhau cùng màu hay khác màu. Kéo để xoay kính ít nhất 90°.', thaoTac: 'Kính lưỡng sắc: ống kính hướng vào đá, kéo ngang để xoay kính' },
  { ma: 'chat-long', ten: 'Chất lỏng nặng', bai: '/chu-de/kiem-dinh-4-ty-trong/', cachDung: 'Thả đá vào từng cốc chất lỏng đã biết tỷ trọng: nổi, lơ lửng hay chìm.', thaoTac: 'Chất lỏng nặng: mỗi cốc ghi tỷ trọng của chất lỏng' },
  { ma: 'uv', ten: 'Đèn UV', bai: '/chu-de/kiem-dinh-5-quang-pho-va-uv/', cachDung: 'Bật đèn sóng dài hoặc sóng ngắn trong phòng tối: đá trơ hay phát quang.', thaoTac: 'Đèn UV: treo trên đá, bật đèn thì phòng tắt sáng' },
];

/** Phép đo (của kiem-dinh.ts) mà mỗi dụng cụ ghi được. Thử độ cứng không có trên bàn: không cào đá đã mài. */
export const phepDoCua = (ma: MaDungCu, dc: DungCu): MaPhepDo[] =>
  ma === 'kinh-lup' ? ['catKhai', 'baoThe']
    : ma === 'khuc-xa-ke' ? ['chietSuat', 'luongChiet']
    : ma === 'phan-cuc' ? ['phanCuc']
    : ma === 'luong-sac' ? ['daSac']
    : ma === 'uv' ? ['phatQuangDai', 'phatQuangNgan']
    : dc.chatLong.danhSach.map((_, i) => `chatLong-${i}` as MaPhepDo);

/**
 * Phép đo của một lần bật sóng. Bàn không ghi dòng UV gộp nữa (V14 sửa): mỗi sóng luôn ghi một dòng cùng khuôn chữ
 * cho mọi đáp án, để dạng câu không lộ đáp án có dữ liệu riêng sóng hay không.
 */
export const phepDoSong = (song: SongUV): MaPhepDo[] => [song === 'dai' ? 'phatQuangDai' : 'phatQuangNgan'];

/** Tên kênh cho "Không khớp: …" và câu báo. */
export function tenKenh(ma: MaPhepDo): string {
  if (ma.startsWith('chatLong-')) return 'tỷ trọng';
  const TEN: Record<string, string> = {
    chietSuat: 'chiết suất', luongChiet: 'lưỡng chiết', phanCuc: 'kính phân cực', daSac: 'đa sắc', phatQuang: 'đèn UV',
    phatQuangDai: 'UV sóng dài', phatQuangNgan: 'UV sóng ngắn', catKhai: 'cát khai', baoThe: 'bao thể', doCung: 'độ cứng',
    dauVet: 'dấu vết',
  };
  return TEN[ma] ?? ma;
}

/** Lý do dụng cụ không áp được lên mẫu, theo hình thức (từ chối trong thế giới game, không tắt im lặng). */
export type MaTuChoi = 'tho-khong-phang' | 'chau-che' | 'kim-loai-nhan';
const KIM_LOAI = { ma: 'kim-loai-nhan', chu: 'Kim loại của ổ nhẫn làm sai phép thử tỷ trọng: phải tháo đá ra mới thả vào chất lỏng.' } as const;
const TU_CHOI: Partial<Record<HinhThuc, Partial<Record<MaDungCu, { ma: MaTuChoi; chu: string }>>>> = {
  tho: { 'khuc-xa-ke': { ma: 'tho-khong-phang', chu: 'Đá thô chưa có mặt phẳng đánh bóng, không áp sát được lên mặt kính khúc xạ kế.' } },
  'gan-lo': { 'chat-long': KIM_LOAI },
  'gan-che': {
    'khuc-xa-ke': { ma: 'chau-che', chu: 'Chấu giữ đá che mất mặt bàn, không áp được mặt phẳng nào lên kính.' },
    'chat-long': KIM_LOAI,
  },
};
/** Mã hoạt cảnh từ chối (F6) và câu lý do. null = áp được. */
export function tuChoiCua(h: HinhThuc, ma: MaDungCu): { ma: MaTuChoi; chu: string } | null {
  const t = TU_CHOI[h]?.[ma];
  return t ? { ma: t.ma, chu: t.chu } : null;
}
export const lyDoTuChoi = (h: HinhThuc, ma: MaDungCu): string | null => tuChoiCua(h, ma)?.chu ?? null;
export const phepDoDuocDung = (h: HinhThuc, dc: DungCu): MaPhepDo[] =>
  GIA_DUNG_CU.filter((d) => !lyDoTuChoi(h, d.ma)).flatMap((d) => phepDoCua(d.ma, dc));

// ---------- Quan sát trên mẫu ----------
export type LopQs = string | null;
export type QuanSat = {
  /** Mép bóng thấp; otl = không có mép dưới 1,81 (vượt thang). null = bài không ghi chiết suất. */
  ri: { gt: number } | { otl: true } | null;
  /** Lưỡng chiết (0 = một mép). null = bài không ghi, hoặc không đọc được vì vượt thang. */
  luongChiet: number | null;
  tyTrong: number | null;
  dangHuong: DaGame['dangHuong'];
  daSac: LopQs;
  phatQuang: LopQs;
  catKhai: LopQs;
  /**
   * Theo lopTheoSong (cùng quy tắc loại nghi vấn): lớp riêng sóng nếu bài ghi; không thì "trơ" của dòng gộp áp cho cả
   * hai sóng; còn lại null (tuỳ mẫu, hoặc bài không nói sóng nào).
   */
  phatQuangDai: LopQs;
  phatQuangNgan: LopQs;
  /** Hình thức mẫu (taoCaBan đặt): câu chấu che trong sổ theo hình thức, không theo loài. */
  hinhThuc?: HinhThuc;
  /**
   * null = đáp án không có bước nguồn gốc. dauVet = mô tả trung tính (moTaDauVet) của dấu vết nhìn được trên mẫu;
   * cau = câu bài (đã che tên) mà dấu vết lấy ra, chỉ để vẽ hình.
   */
  nguonGoc: { loai: NguonGoc; dauVet: string[]; cau: string[]; biChe: boolean } | null;
};

// ---------- Nguồn gốc (V14, F1/F2) ----------
export type NguonGoc = 'tu-nhien' | 'tong-hop' | 'xu-ly';
export type KetLuanNguonGoc = NguonGoc | 'gui-lab';
/**
 * 'tu-nhien' chỉ là "không thấy dấu hiệu": kính lúp không chứng minh được đá chưa xử lý (Kiểm định 7, lỗi hay gặp:
 * tin "không phát hiện xử lý" nghĩa là "chưa xử lý"). Nhãn nói đúng điều quan sát được (V14 sửa).
 */
export const TEN_KET_LUAN_NG: Record<KetLuanNguonGoc, string> = {
  'tu-nhien': 'Không thấy dấu hiệu tổng hợp hay xử lý', 'tong-hop': 'Tổng hợp', 'xu-ly': 'Đã xử lý',
  'gui-lab': 'Chưa đủ căn cứ, gửi phòng lab',
};
/** Nhãn ngắn cho bảng tổng kết. */
export const TEN_NGAN_NG: Record<KetLuanNguonGoc, string> = {
  'tu-nhien': 'không thấy dấu hiệu', 'tong-hop': 'tổng hợp', 'xu-ly': 'đã xử lý', 'gui-lab': 'gửi lab',
};
/** Đáp án có bước hai: xác suất mẫu là đá tự nhiên; phần còn lại chia đều cho các biến thể chơi được. */
export const XAC_SUAT_TU_NHIEN = 0.5;
export const DIEM_NGUON_GOC = 30;

/** Dấu hiệu (kính lúp) của biến thể nhìn được trên mẫu: gắn chấu che thì mất các dấu hiệu chỉ thấy từ cạnh bên. */
export function dauHieuThay(b: BienThe, h: HinhThuc): DauHieuNguonGoc[] {
  return b.dauHieu.filter((d) => d.dungCu === 'kinhLup' && !(h === 'gan-che' && d.viTri === 'canh'));
}

/** Dấu hiệu kính lúp có rào đón: bài chỉ nói "có thể chứa", "ở phần lớn vật liệu"… nên không thấy chưa chứng minh được gì. */
const RE_RAO_DON_NG = /có thể chứa|phần lớn|không phải lúc nào|đôi khi thấy/iu;
export const raoDon = (b: BienThe) => b.dauHieu.some((d) => d.dungCu === 'kinhLup' && RE_RAO_DON_NG.test(d.chuGoc));
/** Biến thể bài ghi là hiếm gặp: ít ra hơn (không chia đều với biến thể thường gặp). */
const hiem = (b: BienThe) => b.dauHieu.some((d) => /(?<!\p{L})hiếm(?!\p{L})/iu.test(d.chuGoc));
const TRONG_SO_HIEM = 0.4;

/** Đáp án bước hai. null khi đá không có biến thể chơi được (không hỏi bước hai). */
export function ketLuanNguonGocDung(da: DaGame, h: HinhThuc, bt: BienThe | null): KetLuanNguonGoc | null {
  const choi = bienTheChoiDuoc(da);
  if (!choi.length) return null;
  if (bt) return dauHieuThay(bt, h).length ? bt.loai : 'gui-lab';
  const tat = da.nguonGoc?.bienThe ?? [];
  // Không thấy dấu vết vẫn chưa đủ căn cứ khi: bài ghi có biến thể cần lab / không phát hiện được, dấu hiệu bài nêu
  // có rào đón ("có thể chứa", "phần lớn"), hoặc chấu che đúng chỗ phải nhìn.
  if (tat.some((b) => b.canLab || b.khongPhatHien) || choi.some(raoDon)
    || choi.some((b) => dauHieuThay(b, h).length === 0)) return 'gui-lab';
  return 'tu-nhien';
}

const lam = (x: number, k: number) => Math.round(x * 10 ** k) / 10 ** k;
const layTrong = (g: GiaTriSo | null | undefined, rand: () => number): number | null => {
  if (!g?.doan.length) return null;
  const d = g.doan[Math.floor(rand() * g.doan.length)];
  return d.min + (d.max - d.min) * rand();
};
const chonLop = (v: { lop: string[] | null } | null | undefined, rand: () => number): LopQs =>
  v?.lop?.length ? v.lop[Math.floor(rand() * v.lop.length)] : null;

export function taoQuanSat(da: DaGame, dc: DungCu, rand: () => number = Math.random): QuanSat {
  const L = dc.khucXaKe.gioiHan;
  const kd = da.kiemDinh;
  let b = layTrong(kd?.luongChiet, rand);
  let ri: QuanSat['ri'] = null;
  const cs = da.thongSo.chietSuat;
  if (cs?.doan.length) {
    const d = cs.doan[Math.floor(rand() * cs.doan.length)];
    // Mép thấp nằm sao cho mép cao (thấp + lưỡng chiết) vẫn trong khoảng của bài.
    const tren = Math.max(d.min, d.max - (b ?? 0));
    const v = lam(d.min + (tren - d.min) * rand(), 3);
    ri = v >= L ? { otl: true } : { gt: v };
  }
  if (b !== null) b = lam(b, 3);
  if (!ri || 'otl' in ri || (b !== null && ri.gt + b >= L)) b = null;
  const tt = layTrong(da.thongSo.tyTrong, rand);
  return {
    ri,
    luongChiet: b,
    tyTrong: tt === null ? null : lam(tt, 2),
    dangHuong: da.dangHuong,
    daSac: chonLop(kd?.daSac, rand),
    phatQuang: chonLop(kd?.phatQuang, rand),
    catKhai: chonLop(kd?.catKhai, rand),
    phatQuangDai: chonLop(lopTheoSong(da, 'dai'), rand),
    phatQuangNgan: chonLop(lopTheoSong(da, 'ngan'), rand),
    nguonGoc: null,
  };
}

const songCua = (ma: MaPhepDo): SongUV | null => (ma === 'phatQuangDai' ? 'dai' : ma === 'phatQuangNgan' ? 'ngan' : null);

export type KetQuaNoi = 'noi' | 'lo-lung' | 'chim';
export const TEN_NOI: Record<KetQuaNoi, string> = { noi: 'nổi', 'lo-lung': 'lơ lửng', chim: 'chìm' };
const r4 = (x: number) => Math.round(x * 1e4) / 1e4;
export function noiChim(tt: number, chat: number, dungSai: number): KetQuaNoi {
  if (tt < r4(chat - dungSai)) return 'noi';
  if (tt > r4(chat + dungSai)) return 'chim';
  return 'lo-lung';
}
const chua = (ds: Doan[], v: number, sai: number) => ds.some((d) => v >= d.min - sai && v <= d.max + sai);

/** Một nghi vấn có khớp kết quả đã đo trên mẫu không. null = không đủ dữ liệu để loại (không bao giờ loại oan). */
export function khopQuanSat(d: DaGame, ma: MaPhepDo, qs: QuanSat, dc: DungCu): boolean | null {
  const L = dc.khucXaKe.gioiHan;
  const kd = d.kiemDinh;
  if (ma === 'chietSuat') {
    const cs = d.thongSo.chietSuat;
    if (!qs.ri || !cs) return null;
    if ('otl' in qs.ri) return cs.doan.some((x) => x.max >= L);
    return chua(cs.doan, qs.ri.gt, 0.003);
  }
  if (ma === 'luongChiet') {
    if (qs.luongChiet === null || !kd?.luongChiet) return null;
    return chua(kd.luongChiet.doan, qs.luongChiet, 0.002);
  }
  if (ma.startsWith('chatLong-')) {
    const cl = dc.chatLong.danhSach[Number(ma.slice(9))];
    const tt = d.thongSo.tyTrong;
    if (!cl || qs.tyTrong === null || !tt) return null;
    const ket = noiChim(qs.tyTrong, cl.tyTrong, dc.chatLong.dungSai);
    return tt.doan.some((k) => {
      if (ket === 'noi') return k.min < r4(cl.tyTrong - dc.chatLong.dungSai);
      if (ket === 'chim') return k.max > r4(cl.tyTrong + dc.chatLong.dungSai);
      return k.min <= r4(cl.tyTrong + dc.chatLong.dungSai) && k.max >= r4(cl.tyTrong - dc.chatLong.dungSai);
    });
  }
  if (ma === 'phanCuc') return qs.dangHuong && d.dangHuong ? qs.dangHuong === d.dangHuong : null;
  const song = songCua(ma);
  if (song) {
    const o = qs[ma as 'phatQuangDai' | 'phatQuangNgan'];
    const lop = lopTheoSong(d, song)?.lop;
    return o && lop ? lop.includes(o as never) : null;
  }
  if (ma === 'phatQuang') {
    const o = qs.phatQuang;
    const lop = kd?.phatQuang?.lop;
    if (o && lop && !lop.includes(o as never)) return false;
    // "Trơ" không kèm sóng nghĩa là trơ ở cả hai sóng: nghi vấn mà bài ghi riêng một sóng phát quang thì không khớp.
    // Ngược lại, mẫu phát quang mà nghi vấn trơ ở cả hai sóng (ghi riêng) cũng không khớp.
    const rieng = (['dai', 'ngan'] as const).map((s) => (coDuLieuSong(d, s) ? lopTheoSong(d, s)?.lop ?? null : null));
    if (o === 'tro' && rieng.some((l) => l && !l.includes('tro'))) return false;
    if (o === 'phat-quang' && rieng.every((l) => l && l.length === 1 && l[0] === 'tro')) return false;
    return o && lop ? true : null;
  }
  if (ma === 'daSac' || ma === 'catKhai') {
    const o = qs[ma];
    const lop = kd?.[ma]?.lop;
    return o && lop ? lop.includes(o as never) : null;
  }
  return null; // bao thể: manh mối chữ
}

// ---------- Câu ghi vào sổ ----------
const trich = (chu?: string) => (chu ? ` Bài viết ghi: “${chu}”.` : '');
export function cauSo(da: DaGame, ma: MaPhepDo, qs: QuanSat, dc: DungCu): string {
  const L = soViet(dc.khucXaKe.gioiHan);
  const kd = da.kiemDinh;
  if (ma === 'chietSuat') {
    if (!qs.ri) return 'Bài viết về mẫu này chưa ghi chiết suất.';
    if ('otl' in qs.ri) return `Không thấy mép bóng nào dưới ${L}: chiết suất vượt thang đo.`;
    return `Mép bóng ở ${soViet(qs.ri.gt, 3)}.`;
  }
  if (ma === 'luongChiet') {
    if (qs.luongChiet === null) return '';
    if (qs.luongChiet === 0 || !qs.ri || 'otl' in qs.ri) return 'Chỉ một mép bóng: không thấy lưỡng chiết.';
    return `Mép thứ hai ở ${soViet(qs.ri.gt + qs.luongChiet, 3)}: lưỡng chiết ${soViet(qs.luongChiet, 3)}.`;
  }
  if (ma.startsWith('chatLong-')) {
    const cl = dc.chatLong.danhSach[Number(ma.slice(9))];
    if (qs.tyTrong === null) return 'Bài viết về mẫu này chưa ghi tỷ trọng.';
    return `Trong chất lỏng ${soViet(cl.tyTrong)}: mẫu ${TEN_NOI[noiChim(qs.tyTrong, cl.tyTrong, dc.chatLong.dungSai)]}.`;
  }
  if (ma === 'phanCuc') {
    if (!qs.dangHuong) return 'Bài viết về mẫu này chưa đủ để biết đẳng hướng hay dị hướng.';
    return qs.dangHuong === 'dang-huong'
      ? 'Tối suốt vòng xoay: đá đẳng hướng (hệ lập phương hoặc vô định hình).'
      : 'Sáng tối bốn lần mỗi vòng: đá dị hướng.';
  }
  if (ma === 'daSac') {
    const c = kd?.daSac?.chu;
    if (!qs.daSac) return c ? `Kết quả tuỳ mẫu, chưa dùng để loại.${trich(c)}` : 'Bài viết về mẫu này chưa ghi đa sắc.';
    return (qs.daSac === 'co' ? 'Hai ô khác màu: có đa sắc.' : 'Hai ô cùng một màu: không thấy đa sắc.') + trich(c);
  }
  // Dòng gộp không ghi trên bàn (V14 sửa): mỗi sóng một dòng cùng khuôn chữ cho mọi đáp án.
  if (ma === 'phatQuang') return '';
  const song = songCua(ma);
  if (song) {
    const m = ma as 'phatQuangDai' | 'phatQuangNgan';
    const c = (coDuLieuSong(da, song) ? kd?.[m]?.chu : undefined) ?? kd?.phatQuang?.chu;
    const ten = song === 'dai' ? 'sóng dài' : 'sóng ngắn';
    const o = qs[m];
    if (!o) return `Dưới UV ${ten}: chưa đủ để nói trơ hay phát quang, chưa dùng để loại.${trich(c)}`;
    return `Dưới UV ${ten}: mẫu ${o === 'tro' ? 'trơ' : 'phát quang'}.${trich(c)}`;
  }
  if (ma === 'catKhai') {
    if (!qs.catKhai) return '';
    return qs.catKhai === 'ro' ? 'Thấy mặt cát khai phẳng, bắt sáng như gương.' : 'Không thấy mặt cát khai rõ.';
  }
  if (ma === 'baoThe') {
    // Bước loài: chỉ bao thể tự nhiên. Dấu vết tổng hợp / xử lý ghi ở 'dauVet', chỉ sau khi đúng loài (V14 sửa:
    // câu dấu vết ở bước loài lộ loài nào có biến thể).
    const ng = qs.nguonGoc;
    // Mẫu tổng hợp không có bao thể tự nhiên của bài.
    const tuNhien = ng?.loai === 'tong-hop' ? [] : kd?.baoThe ?? [];
    const phan = [tuNhien.length ? `Bao thể: ${tuNhien.join(' ')}` : 'Không thấy bao thể nào bài viết mô tả.'];
    // Câu chấu che theo hình thức, giống nhau với mọi loài.
    if (qs.hinhThuc === 'gan-che') phan.push(CAU_CHAU_CHE);
    return phan.join(' ');
  }
  if (ma === 'dauVet') {
    const ng = qs.nguonGoc;
    if (!ng) return '';
    if (ng.dauVet.length) return `Soi lại tìm dấu vết tổng hợp hay xử lý: thấy ${ng.dauVet.join(', ')}.`;
    return qs.hinhThuc === 'gan-che'
      ? `Soi lại tìm dấu vết tổng hợp hay xử lý: không thấy gì khác thường ở phần nhìn được. ${CAU_CHAU_CHE}`
      : 'Soi lại tìm dấu vết tổng hợp hay xử lý: không thấy gì khác thường.';
  }
  return '';
}
export const CAU_CHAU_CHE = 'Chấu che kín cạnh viên đá: không nhìn được từ cạnh bên.';

/**
 * Mô tả trung tính (điều mắt thấy, không tên phương pháp, không trích nguồn) của câu dấu hiệu trong bài. Sổ ghi mô tả
 * này; câu nguyên văn chỉ ở bảng bước hai và phần giải thích (V14 sửa: sổ từng chép câu kể của bài như quan sát).
 * Chữ lấy từ chính câu bài, bỏ phần diễn giải.
 */
const MO_TA_DAU_VET: [RegExp, string][] = [
  [/vân tăng trưởng cong|đường cong/u, 'vân tăng trưởng cong'],
  [/bọt khí/u, 'bọt khí'],
  [/hình lục giác/u, 'hoa văn tăng trưởng hình lục giác'],
  [/tàn dư/u, 'tàn dư lạ bên trong'],
  [/tơ tan/u, 'tơ tan một phần'],
  [/bao thể bị biến đổi/u, 'tinh thể bao thể bị biến đổi'],
  [/vết nứt đã hàn/u, 'vết nứt đã hàn'],
  [/đông lại thành thuỷ tinh|đông lại thành thủy tinh/u, 'chất như thuỷ tinh đông trong vết nứt'],
  [/lo[eé] màu|ánh loé/u, 'ánh loé màu dọc vết nứt'],
  [/màu (?:tụ|dồn|đọng|tập trung)|tụ (?:màu|dày|lại)/u, 'màu dồn đậm dọc vết nứt'],
  [/vệt vàng/u, 'vệt vàng trong vết nứt'],
  [/đầu đinh/u, 'gai hình đầu đinh'],
  [/vệt hai pha/u, 'vệt hai pha song song'],
  [/tấm mầm/u, 'tấm mầm'],
  [/mảnh (?:vàng|bạch kim)/u, 'mảnh kim loại sáng'],
  [/kim uốn lượn/u, 'kim uốn lượn'],
  [/lưới gà|da rắn/u, 'mảng màu hoa văn lưới gà, da rắn'],
  [/cấu trúc (?:dạng )?cột/u, 'cấu trúc dạng cột'],
  [/ba lớp|hai lớp|lớp ghép|doublet|triplet/u, 'đường dán giữa các lớp khi nhìn từ cạnh'],
];
export function moTaDauVet(chu: string[]): string[] {
  const s = chu.join(' ').toLocaleLowerCase('vi');
  return [...new Set(MO_TA_DAU_VET.filter(([re]) => re.test(s)).map(([, m]) => m))];
}

/** Giá trị trong bài của một nghi vấn cho kênh đã đo: sổ tay chỉ mở dòng này SAU khi đã đo kênh đó. */
export function giaTriBai(d: DaGame, ma: MaPhepDo): string | null {
  const kd = d.kiemDinh;
  if (ma === 'chietSuat') return d.thongSo.chietSuat ? `Chiết suất ${d.thongSo.chietSuat.goc}` : null;
  if (ma === 'luongChiet') return kd?.luongChiet ? `Lưỡng chiết ${kd.luongChiet.goc}` : null;
  if (ma.startsWith('chatLong-')) return d.thongSo.tyTrong ? `Tỷ trọng ${d.thongSo.tyTrong.goc}` : null;
  if (ma === 'phanCuc') return d.dangHuong ? (d.dangHuong === 'dang-huong' ? 'Đẳng hướng' : 'Dị hướng') : null;
  const TEN: Record<string, string> = { co: 'có', khong: 'không', tro: 'trơ', 'phat-quang': 'phát quang', ro: 'rõ', 'khong-ro': 'không rõ' };
  const lopChu = (lop: string[] | null | undefined) => (lop?.length ? lop.map((l) => TEN[l] ?? l).join(' hoặc ') : 'tuỳ mẫu');
  if (ma === 'daSac') return kd?.daSac ? `Đa sắc: ${lopChu(kd.daSac.lop)}` : null;
  if (ma === 'phatQuang') return kd?.phatQuang ? `UV: ${lopChu(kd.phatQuang.lop)}` : null;
  const song = songCua(ma);
  if (song) {
    const v = lopTheoSong(d, song);
    return v ? `UV sóng ${song === 'dai' ? 'dài' : 'ngắn'}: ${lopChu(v.lop)}` : null;
  }
  if (ma === 'catKhai') return kd?.catKhai ? `Cát khai: ${lopChu(kd.catKhai.lop)}` : null;
  return null;
}

// ---------- Hình ảnh bao thể (chỉ để vẽ, suy từ chữ của bài) ----------
export type KieuBaoThe = 'kim' | 'bot' | 'tinh-the' | 'van-tay' | 'van-cong' | 'vet-nut'
  | 'loe-mau' | 'mau-tu' | 'dom-den' | 'lop-ghep' | 'luoi' | 'tan-du' | 'kim-uon';
/**
 * Từ khoá trong mục bao thể của bài (và dấu vết của biến thể) → loại hình vẽ. Hình chỉ minh hoạ; dữ kiện là câu chữ ghi vào sổ.
 * dauVet = false (bao thể tự nhiên): chỉ các kiểu tự nhiên; kiểu chỉ có ở đá tổng hợp / xử lý (loé màu, màu tụ, lớp ghép,
 * tàn dư, lưới, kim uốn lượn) chỉ suy từ dấu vết, để chữ "nhuộm", "phủ" trong bao thể tự nhiên không vẽ thành đá nhuộm, đá ghép.
 */
export function kieuBaoThe(chu: string[], dauVet = false): KieuBaoThe[] {
  const s = chu.join(' ').toLocaleLowerCase('vi');
  const ds: KieuBaoThe[] = [];
  const kimUon = dauVet && /kim uốn lượn/u.test(s);
  if (kimUon) ds.push('kim-uon');
  else if (/kim(?! loại)|tơ|sợi|rutil|đầu đinh/u.test(s)) ds.push('kim');
  if (/bọt|bong bóng|khí/u.test(s)) ds.push('bot');
  if (/tinh thể|khoáng vật|hạt/u.test(s)) ds.push('tinh-the');
  if (/vân tay|lông vũ|vết lành|màng/u.test(s)) ds.push('van-tay');
  if (/vân cong|đường cong|vân tăng trưởng|dải màu/u.test(s)) ds.push('van-cong');
  if (/nứt|khe|rạn|mạng nhện|quầng nứt/u.test(s)) ds.push('vet-nut');
  if (/đốm đen/u.test(s)) ds.push('dom-den');
  if (!dauVet) return ds;
  if (/lo[eé] màu|ánh loé/u.test(s)) ds.push('loe-mau');
  if (/màu (tụ|dồn|đọng|tập trung)|tụ (màu|lại|dày)|nhuộm/u.test(s)) ds.push('mau-tu');
  if (/ba lớp|hai lớp|lớp ghép|doublet|triplet|giao giữa các mặt giác/u.test(s)) ds.push('lop-ghep');
  if (/lưới gà|da rắn|cấu trúc (dạng )?cột/u.test(s)) ds.push('luoi');
  if (/tàn dư|trợ dung|flux/u.test(s)) ds.push('tan-du');
  return ds;
}

/**
 * Màu vầng UV của sóng đang bật; null = trơ / chưa rõ (không phát sáng). Chỉ theo giá trị của sóng đó (quanSat theo
 * lopTheoSong): bài chỉ ghi chung "phát quang" hay chỉ ghi sóng kia thì đá không sáng, để hình không nói điều bài không ghi.
 */
export function mauUv(ca: CaBan, song: SongUV): string | null {
  const kd = ca.dapAn.kiemDinh;
  const m = song === 'dai' ? 'phatQuangDai' : 'phatQuangNgan';
  if (ca.quanSat[m] !== 'phat-quang') return null;
  return mauPhatQuang((coDuLieuSong(ca.dapAn, song) ? kd?.[m]?.chu : undefined) ?? kd?.phatQuang?.chu) ?? '#e9efff';
}

/** Màu phát quang nêu ĐẦU TIÊN trong câu của bài (để tô vầng sáng); không nêu thì null (vẽ màu trung tính). */
export function mauPhatQuang(chu?: string): string | null {
  if (!chu) return null;
  const s = chu.toLocaleLowerCase('vi');
  const MAU: [RegExp, string][] = [
    [/(?<!\p{L})đỏ(?!\p{L})/u, '#ff5a4a'], [/(?<!\p{L})cam(?!\p{L})/u, '#ff9a3c'], [/(?<!\p{L})vàng(?!\p{L})/u, '#ffe14d'],
    [/(?<!\p{L})(?:lục|xanh lá)(?!\p{L})/u, '#6dff8a'], [/(?<!\p{L})(?:lam|xanh dương|xanh lam)(?!\p{L})/u, '#6fb6ff'],
    [/(?<!\p{L})tím(?!\p{L})/u, '#c08bff'], [/(?<!\p{L})hồng(?!\p{L})/u, '#ff8fc8'], [/(?<!\p{L})trắng(?!\p{L})/u, '#f4f7ff'],
  ];
  let tot: [number, string] | null = null;
  for (const [re, mau] of MAU) {
    const i = s.search(re);
    if (i >= 0 && (!tot || i < tot[0])) tot = [i, mau];
  }
  return tot?.[1] ?? null;
}

// ---------- Lai lịch mẫu ----------
/** Một dòng về đường đi của mẫu, chỉ theo hình thức (không theo loài, mỏ hay xử lý, để không lộ đáp án).
 *  Theo provenance_note của thiết kế "Nhà Thẩm Định": người chơi nhớ viên đá bằng câu chuyện, không bằng con số. */
export const LAI_LICH: Record<HinhThuc, string[]> = {
  roi: [
    'Khách mua ở chợ đá, người bán chỉ nói “đá đẹp, giá mềm”.',
    'Viên đá gói trong giấy pơ-luya, mặt giấy ghi tên bằng bút chì đã nhoè.',
    'Quà mừng cưới từ hai mươi năm trước; khách muốn biết đã được tặng thứ gì.',
    'Khách vừa mua qua mạng, kèm một tờ giấy chứng nhận không có tên phòng thí nghiệm.',
  ],
  tho: [
    'Khách nhặt ở bãi sỏi ven suối, rửa sạch rồi mang tới.',
    'Mẫu thô còn bám đất đỏ; người đưa nói lấy từ một bãi đãi đá cũ.',
    'Chưa từng qua tay thợ mài. Khách muốn biết có đáng đem cắt không.',
  ],
  'gan-lo': [
    'Chiếc nhẫn của bà để lại; khách chưa bao giờ tháo đá ra.',
    'Nhẫn mua ở tiệm vàng nhỏ, hoá đơn chỉ ghi “đá màu”.',
    'Khách định bán lại chiếc nhẫn và muốn biết trước mình đang có gì.',
  ],
  'gan-che': [
    'Vành nhẫn còn vết cạy quanh chấu. Ai đó đã vội.',
    'Nhẫn kiểu cũ, chấu dày ôm kín mặt đá; thợ không dám tháo vì sợ vỡ.',
    'Khách được cầm cố chiếc nhẫn này để trừ nợ.',
  ],
};

// ---------- Ca trên bàn ----------
export type CaBan = Ca & {
  hinhThuc: HinhThuc; quanSat: QuanSat; khachNoi: DaGame; gocCuaSo: number; laiLich: string; netDung: number;
  /** null = mẫu tự nhiên. */
  bienThe: BienThe | null;
  nguonGoc: NguonGoc;
  /** null = không hỏi bước hai. */
  dapAnNguonGoc: KetLuanNguonGoc | null;
};

const khongLap = (ds: string[]) => [...new Set(ds)];
/** Câu giải thích (nguyên văn) cho bước hai sau khi chọn, đúng hay sai đều hiện. */
export function lyDoNguonGoc(ca: CaBan): string[] {
  if (ca.dapAnNguonGoc === null) return [];
  const h = ca.hinhThuc;
  const bt = ca.bienThe;
  const tat = ca.dapAn.nguonGoc?.bienThe ?? [];
  const choi = bienTheChoiDuoc(ca.dapAn);
  const goc = (ds: DauHieuNguonGoc[]) => ds.map((d) => d.chuGoc);
  if (bt) {
    const thay = dauHieuThay(bt, h);
    // Thấy dấu vết: câu bài tả đúng dấu vết đó. Chấu che: câu bài nói dấu hiệu chỉ thấy từ cạnh bên.
    return khongLap(thay.length ? goc(thay) : goc(bt.dauHieu.filter((d) => d.dungCu === 'kinhLup')));
  }
  if (ca.dapAnNguonGoc === 'gui-lab') {
    const lab = tat.flatMap((b) => b.cauLab);
    const rao = choi.filter(raoDon).flatMap((b) => goc(b.dauHieu.filter((d) => RE_RAO_DON_NG.test(d.chuGoc))));
    const che = choi.filter((b) => dauHieuThay(b, h).length === 0).flatMap((b) => goc(b.dauHieu));
    return khongLap([...lab, ...rao, ...che]);
  }
  // Tự nhiên: các dấu hiệu bài nêu mà mẫu không có.
  return khongLap(choi.flatMap((b) => goc(dauHieuThay(b, h))));
}

/** Chữ bao thể tự nhiên của mẫu (tổng hợp: không có). */
export function baoTheHienThi(ca: CaBan): string[] {
  return ca.quanSat.nguonGoc?.loai === 'tong-hop' ? [] : ca.dapAn.kiemDinh?.baoThe ?? [];
}
/**
 * Kiểu hình bao thể để vẽ. Bước loài: chỉ bao thể tự nhiên (khớp với sổ). Bước nguồn gốc: thêm dấu vết của biến thể
 * (UI dựng lại lớp bao thể khi mở bước hai).
 */
export function kieuHienThi(ca: CaBan, buocHai = false): KieuBaoThe[] {
  const ds = kieuBaoThe(baoTheHienThi(ca));
  const ng = ca.quanSat.nguonGoc;
  if (!buocHai || !ng?.cau.length) return ds;
  return [...new Set([...ds, ...kieuBaoThe(ng.cau, true)])];
}

const HINH_THUC_XAC_SUAT: [HinhThuc, number][] = [['roi', 0.5], ['tho', 0.2], ['gan-lo', 0.15], ['gan-che', 0.15]];
const chonHinhThuc = (rand: () => number): HinhThuc => {
  let r = rand();
  for (const [h, p] of HINH_THUC_XAC_SUAT) if ((r -= p) < 0) return h;
  return 'roi';
};

/** Sinh một ca: hình thức trước, rồi chọn nghi vấn chỉ tách được bằng dụng cụ áp được lên hình thức đó. */
export function taoCaBan(
  dl: DuLieuGame,
  rand: () => number = Math.random,
  tuyChon: { kho?: boolean; dapAn?: string; hinhThuc?: HinhThuc; nguonGoc?: NguonGoc } = {},
): CaBan | null {
  const thu: HinhThuc[] = [tuyChon.hinhThuc ?? chonHinhThuc(rand), 'roi'];
  for (const h of thu) {
    const cho = phepDoDuocDung(h, dl.dungCu);
    // Ít nhất hai nghi vấn sai cùng nhóm màu với mẫu: màu của viên đá trên bàn không được tự nói ra đáp án.
    const tc = { kho: tuyChon.kho, cho, mauToiThieu: 2 };
    // L-7a: có đáp án chọn sẵn thì vẫn thử giữ ca khó (bỏ điều kiện màu) trước khi bỏ luôn ca khó.
    const ca = (tuyChon.dapAn && (taoCa(dl, rand, tuyChon.dapAn, tc) || taoCa(dl, rand, tuyChon.dapAn, { kho: tuyChon.kho, cho })
      || taoCa(dl, rand, tuyChon.dapAn, { cho })))
      || taoCa(dl, rand, undefined, tc) || taoCa(dl, rand, undefined, { kho: tuyChon.kho, cho }) || taoCa(dl, rand, undefined, { cho });
    if (!ca) continue;
    // taoCa bảo đảm tách được theo KHOẢNG số; giá trị lấy mẫu có thể rơi vào chỗ hai đá cùng cho một kết quả
    // (vd. cùng chìm trong mọi chất lỏng). Lấy mẫu lại tới khi mọi nghi vấn sai đều loại được bằng quan sát.
    const ghiDuoc = (qs: QuanSat) => GIA_DUNG_CU.filter((g) => !lyDoTuChoi(h, g.ma))
      .flatMap((g) => phepDoCua(g.ma, dl.dungCu)).filter((m) => cauSo(ca.dapAn, m, qs, dl.dungCu) !== '');
    let quanSat: QuanSat | null = null;
    for (let lan = 0; lan < 30 && !quanSat; lan++) {
      const qs = taoQuanSat(ca.dapAn, dl.dungCu, rand);
      const ma = ghiDuoc(qs);
      if (ca.nghiVan.every((d) => d.slug === ca.dapAn.slug || ma.some((m) => khopQuanSat(d, m, qs, dl.dungCu) === false))) quanSat = qs;
    }
    if (!quanSat) {
      if (tuyChon.dapAn) continue;
      return taoCaBan(dl, rand, tuyChon);
    }
    // Lời khách: một nghi vấn bất kỳ, xác suất như nhau (đúng tên chỉ 1/n), để "chọn theo lời khách" không phải lối tắt.
    const khachNoi = ca.nghiVan[Math.floor(rand() * ca.nghiVan.length)];
    const ll = LAI_LICH[h];
    // Nguồn gốc (F1): chỉ khi đáp án có biến thể chơi được. Tự nhiên với xác suất XAC_SUAT_TU_NHIEN, còn lại chia đều.
    const choi = bienTheChoiDuoc(ca.dapAn);
    let bienThe: BienThe | null = null;
    quanSat.hinhThuc = h;
    if (choi.length) {
      if (tuyChon.nguonGoc) {
        const ung = tuyChon.nguonGoc === 'tu-nhien' ? [] : choi.filter((b) => b.loai === tuyChon.nguonGoc);
        if (ung.length) bienThe = ung[Math.floor(rand() * ung.length)];
      } else if (rand() >= XAC_SUAT_TU_NHIEN) {
        bienThe = choi[Math.floor(rand() * choi.length)];
        // Bài ghi "hiếm gặp": phần lớn lần rút trúng biến thể này trở thành mẫu không có dấu vết.
        if (hiem(bienThe) && rand() >= TRONG_SO_HIEM) bienThe = null;
      }
      const thay = bienThe ? dauHieuThay(bienThe, h) : [];
      const biChe = h === 'gan-che' && (bienThe
        ? bienThe.dauHieu.some((d) => d.viTri === 'canh') && thay.length === 0
        : choi.some((b) => dauHieuThay(b, h).length === 0));
      quanSat.nguonGoc = {
        loai: bienThe?.loai ?? 'tu-nhien', dauVet: moTaDauVet(thay.map((d) => d.chuGoc)), cau: thay.map((d) => d.chu), biChe,
      };
    }
    return {
      ...ca, hinhThuc: h, quanSat, khachNoi, gocCuaSo: 30 + Math.floor(rand() * 120),
      // Độ khó thật: số phép đo ít nhất trong các phép GHI ĐƯỢC trên mẫu này, theo giá trị đã lấy mẫu (không theo khoảng).
      doKho: soDoToiThieu(ca.dapAn, ca.nghiVan, ghiDuoc(quanSat), quanSat, dl.dungCu),
      laiLich: ll[Math.floor(rand() * ll.length)],
      // Độ nét đúng của kính lúp (0–100) khác nhau mỗi mẫu, xa vị trí ban đầu của núm (0).
      netDung: 30 + Math.floor(rand() * 60),
      bienThe,
      nguonGoc: bienThe?.loai ?? 'tu-nhien',
      dapAnNguonGoc: ketLuanNguonGocDung(ca.dapAn, h, bienThe),
    };
  }
  return null;
}

/** Số phép đo ít nhất (trong danh sách ghi được) để gạch hết nghi vấn sai theo giá trị đo thật trên mẫu. */
function soDoToiThieu(dapAn: DaGame, nghiVan: DaGame[], ma: MaPhepDo[], qs: QuanSat, dc: DungCu): number {
  const sai = nghiVan.filter((d) => d.slug !== dapAn.slug);
  if (!sai.length) return 0;
  const du = (1 << sai.length) - 1;
  const mat = [...new Set(ma.map((m) => sai.reduce((k, d, j) => (khopQuanSat(d, m, qs, dc) === false ? k | (1 << j) : k), 0)).filter(Boolean))];
  let tang = [0];
  for (let k = 1; k <= Math.min(mat.length, 8); k++) {
    const moi = new Set<number>();
    for (const t of tang) for (const m of mat) moi.add(t | m);
    if (moi.has(du)) return k;
    tang = [...moi];
  }
  return mat.length;
}

/** Các phép đo một dụng cụ thực sự ghi được trên mẫu này (bỏ phép bài không ghi gì). */
export function phepDoGhiDuoc(ca: CaBan, ma: MaDungCu, dc: DungCu): MaPhepDo[] {
  return phepDoCua(ma, dc).filter((p) => cauSo(ca.dapAn, p, ca.quanSat, dc) !== '');
}

export const tenPhepDo = (dc: DungCu, ma: MaPhepDo) => cacPhepDo(dc).find((p) => p.ma === ma)?.ten ?? ma;

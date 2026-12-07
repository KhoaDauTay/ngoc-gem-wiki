// Logic bàn thẩm định (Phiên bản 12, docs/phien-ban/v12.md): hình thức mẫu, dụng cụ trên giá, quan sát của một ca.
// Cơ chế theo thiết kế game "Nhà Thẩm Định" của chủ dự án: đo miễn phí, không giới hạn lượt; hình thức mẫu
// (rời, thô, gắn nhẫn) quyết định dụng cụ nào áp được, và từ chối luôn có lý do. Giá trị đo lấy ngẫu nhiên trong
// khoảng số của bài; mọi nghi vấn sai đều tách được bằng giá trị đo.
// V15 (luật mới, docs/game/thiet-ke-game.md): game KHÔNG tự gạch nghi vấn. Sổ chỉ ghi kết quả đo (cauSoNgan),
// người chơi tự loại; khopQuanSat chỉ dùng để sinh ca, tính độ khó và màn kết đối chiếu.
// Ca sinh từ một hạt giống (hatGiong): cùng hạt giống + cùng đáp án = cùng ca (Sổ mẫu mở lại được).
// Thuần TS: không DOM, không three.js, dùng được trong script kiểm.
// V14: đèn UV hai sóng, bước hai "tự nhiên / tổng hợp / đã xử lý" (chỉ mở sau khi đúng loài), con dấu gửi lab.
import { doanViet, soViet } from './doc-thong-so.ts';
import {
  cacPhepDo, taoCa, coDuLieuSong, lopTheoSong, bienTheChoiDuoc, daDeNham, coTheLamDapAn, quangTinhCua, phanBietDuoc,
  type BienThe, type Ca, type DaGame, type DauHieuNguonGoc, type DuLieuGame, type DungCu, type MaPhepDo, type SongUV,
} from './kiem-dinh.ts';
import type { Doan, GiaTriSo } from './doc-thong-so.ts';
import { CUONG_DO, cuongUvTuChu } from './bang-kiem-dinh.ts';
import { mauDuPhong } from './mau-da-sac.ts';

export type { SongUV } from './kiem-dinh.ts';

// ---------- Hình thức mẫu ----------
export type HinhThuc = 'roi' | 'tho' | 'gan-lo' | 'gan-che';
/** Nhãn hình thức của đá mài giác. Ca cụ thể dùng tenHinhThucCa (theo lớp hình dáng của đáp án, v4 GD-3). */
export const TEN_HINH_THUC: Record<HinhThuc, string> = {
  roi: 'Đá rời, đã mài giác',
  tho: 'Đá thô, chưa mài',
  'gan-lo': 'Gắn trên nhẫn, mặt bàn lộ',
  'gan-che': 'Gắn trên nhẫn, chấu che mặt bàn',
};

// ---------- Lớp hình dáng (v4 GD-3) ----------
/**
 * Ba lớp theo `kieu` (KIEU_CAT, src/lua-chon.ts): giác (kể cả icon cụm tinh thể: thạch anh, danburite… thường mài giác),
 * cabochon / khối tròn, hữu cơ không mài giác (ngọc trai). Không thêm dữ liệu: chỉ đọc kieu.
 */
export type LopHinhDang = 'giac' | 'cabochon' | 'huu-co';
const KIEU_CABOCHON = new Set(['cabochon', 'cabochon-van', 'opal', 'mat-meo', 'anh-trang', 'sao']);
export const lopHinhDang = (d: Pick<DaGame, 'kieu'>): LopHinhDang =>
  d.kieu === 'ngoc-trai' ? 'huu-co' : KIEU_CABOCHON.has(d.kieu) ? 'cabochon' : 'giac';
/**
 * Nhóm nghi vấn: cabochon và hữu cơ chung một nhóm "mặt tròn". Chỉ có một đá hữu cơ không mài giác (ngọc trai):
 * để riêng thì ngọc trai không có nghi vấn, còn hễ ngọc trai là nghi vấn thì nó là đáp án.
 */
export const nhomHinhDang = (d: Pick<DaGame, 'kieu'>): 'giac' | 'tron' => (lopHinhDang(d) === 'giac' ? 'giac' : 'tron');
const TEN_HINH_THUC_TRON: Record<HinhThuc, string> = {
  roi: 'Đá rời, mặt tròn nhẵn',
  tho: 'Đá thô, chưa mài',
  'gan-lo': 'Gắn trên nhẫn, mặt trên lộ',
  'gan-che': 'Gắn trên nhẫn, chấu che mặt trên',
};
/** Nhãn hình thức của ca, theo nhóm hình dáng của đáp án (cùng nhóm với mọi nghi vấn ngoài deNham). */
export const tenHinhThucCa = (ca: { hinhThuc: HinhThuc; dapAn: Pick<DaGame, 'kieu'> }): string =>
  (nhomHinhDang(ca.dapAn) === 'giac' ? TEN_HINH_THUC : TEN_HINH_THUC_TRON)[ca.hinhThuc];

// ---------- Dụng cụ trên giá ----------
export type MaDungCu = 'kinh-lup' | 'khuc-xa-ke' | 'phan-cuc' | 'luong-sac' | 'chat-long' | 'uv';
/**
 * thaoTac: một câu ở đầu bảng điều khiển khi cầm dụng cụ, nói tay đang làm gì. cachDung: chuột; cachDungCham: màn cảm ứng
 * (V15, review B-9). Chữ theo docs/phien-ban/van-phong-lab.md mục 2.3.
 */
export type DungCuBan = { ma: MaDungCu; ten: string; bai: string; cachDung: string; cachDungCham: string; thaoTac: string };
export const GIA_DUNG_CU: DungCuBan[] = [
  { ma: 'kinh-lup', ten: 'Kính lúp 10×', bai: '/chu-de/kiem-dinh-1-kinh-lup-va-quan-sat/',
    cachDung: 'Kéo để xoay đá, chỉnh núm cho rõ nét. Bao thể chỉ hiện khi rõ nét và đúng góc bắt sáng. Thấy rồi thì buông tay để ghi.',
    cachDungCham: 'Vuốt ngang để xoay đá, chỉnh núm cho rõ nét. Bao thể chỉ hiện khi rõ nét và đúng góc bắt sáng. Thấy rồi thì buông tay để ghi.',
    thaoTac: 'Kéo ngang để xoay đá, lăn chuột để lấy nét' },
  { ma: 'khuc-xa-ke', ten: 'Khúc xạ kế', bai: '/chu-de/kiem-dinh-2-chiet-suat-khuc-xa-ke/',
    cachDung: 'Kéo sợi chỉ tới vạch bóng trên thang. Đá lưỡng chiết cho hai vạch.',
    cachDungCham: 'Kéo sợi chỉ tới vạch bóng trên thang. Đá lưỡng chiết cho hai vạch.',
    thaoTac: 'Đá úp mặt bàn lên lăng kính, đèn vàng chiếu từ sau' },
  { ma: 'phan-cuc', ten: 'Kính phân cực', bai: '/chu-de/kiem-dinh-3-kinh-phan-cuc-va-luong-sac/',
    cachDung: 'Kéo để xoay đá giữa hai kính bắt chéo, ít nhất nửa vòng.',
    cachDungCham: 'Vuốt ngang để xoay đá giữa hai kính bắt chéo, ít nhất nửa vòng.',
    thaoTac: 'Kéo ngang để xoay đá giữa hai tấm lọc vuông góc' },
  { ma: 'luong-sac', ten: 'Kính lưỡng sắc', bai: '/chu-de/kiem-dinh-3-kinh-phan-cuc-va-luong-sac/',
    cachDung: 'Kéo để xoay kính ít nhất 90°. Xem hai ô cùng màu hay khác màu.',
    cachDungCham: 'Vuốt ngang để xoay kính ít nhất 90°. Xem hai ô cùng màu hay khác màu.',
    thaoTac: 'Kéo ngang để xoay kính' },
  { ma: 'chat-long', ten: 'Chất lỏng nặng', bai: '/chu-de/kiem-dinh-4-ty-trong/',
    cachDung: 'Thả đá vào từng cốc: nổi, lơ lửng hay chìm.',
    cachDungCham: 'Chạm từng cốc để thả đá: nổi, lơ lửng hay chìm.',
    thaoTac: 'Mỗi cốc ghi tỷ trọng của chất lỏng' },
  { ma: 'uv', ten: 'Đèn UV', bai: '/chu-de/kiem-dinh-5-quang-pho-va-uv/',
    cachDung: 'Bật sóng dài hoặc sóng ngắn: đá trơ hay phát quang.',
    cachDungCham: 'Bật sóng dài hoặc sóng ngắn: đá trơ hay phát quang.',
    thaoTac: 'Bật đèn thì phòng tối lại' },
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

/** Tên kênh (cột bảng số, màn kết đối chiếu). */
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
const KIM_LOAI = { ma: 'kim-loai-nhan', chu: 'Đá còn gắn nhẫn: kim loại làm sai tỷ trọng. Tháo đá trước.' } as const;
const TU_CHOI: Partial<Record<HinhThuc, Partial<Record<MaDungCu, { ma: MaTuChoi; chu: string }>>>> = {
  tho: { 'khuc-xa-ke': { ma: 'tho-khong-phang', chu: 'Đá thô chưa có mặt phẳng để áp lên khúc xạ kế.' } },
  'gan-lo': { 'chat-long': KIM_LOAI },
  'gan-che': {
    'khuc-xa-ke': { ma: 'chau-che', chu: 'Chấu che mặt đá, không áp được đá lên kính.' },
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
  /** Thể tập hợp vi tinh (#21): giữa hai kính bắt chéo luôn sáng. Chỉ để ghi nhãn, không dùng để loại. */
  tapHop?: true;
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
  'tu-nhien': 'Không thấy dấu hiệu', 'tong-hop': 'Tổng hợp', 'xu-ly': 'Đã xử lý',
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
    ...(da.tapHop ? { tapHop: true as const } : {}),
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

// ---------- Câu ghi vào sổ (V15: chỉ kết quả đo, khuôn "Dụng cụ: kết quả", không diễn giải) ----------
/** Tên ngắn của kiểu bao thể cho sổ ghi. */
const TEN_BAO_THE: Partial<Record<KieuBaoThe, string>> = {
  kim: 'kim', 'kim-uon': 'kim uốn', bot: 'bọt khí', 'tinh-the': 'tinh thể', 'van-tay': 'vân tay', 'van-cong': 'vân cong',
  'vet-nut': 'vết nứt', 'dom-den': 'đốm đen',
  'dai-mau-thang': 'dải màu thẳng', 'la-sen': 'lá sen', 'ba-pha': 'ba pha', 'hai-pha': 'hai pha', ong: 'ống',
  'tinh-the-am': 'tinh thể âm', 'vanh-sao-tho': 'vành sao Thổ',
};
/**
 * Một dòng sổ ghi cho phép đo ma. '' = dụng cụ không ghi được gì (bài không có dữ liệu loại này): không ghi, không tính
 * là phép đo được. Dòng bao thể, dấu vết ≤ 14 chữ; còn lại ≤ 10 chữ (v15-chot.md mục 1.2 b).
 */
export function cauSoNgan(da: DaGame, ma: MaPhepDo, qs: QuanSat, dc: DungCu): string {
  const L = soViet(dc.khucXaKe.gioiHan);
  const kd = da.kiemDinh;
  if (ma === 'chietSuat') {
    if (!qs.ri) return ''; // bài không có số: không ghi (dòng "chưa ghi" lộ đáp án qua ô trống của bảng số)
    if ('otl' in qs.ri) return `Khúc xạ kế: kết quả âm (trên ${L})`;
    const b = qs.luongChiet;
    return b ? `Khúc xạ kế: ${soViet(qs.ri.gt, 3)} – ${soViet(qs.ri.gt + b, 3)}` : `Khúc xạ kế: ${soViet(qs.ri.gt, 3)}`;
  }
  if (ma === 'luongChiet') {
    // Vượt thang hay bài không ghi lưỡng chiết: không có dòng nào (sửa lỗi V14: dòng một vạch khi vượt thang).
    if (qs.luongChiet === null || !qs.ri || 'otl' in qs.ri) return '';
    return qs.luongChiet === 0 ? 'Khúc xạ kế: một vạch' : `Lưỡng chiết: ${soViet(qs.luongChiet, 3)}`;
  }
  if (ma.startsWith('chatLong-')) {
    const cl = dc.chatLong.danhSach[Number(ma.slice(9))];
    if (qs.tyTrong === null) return '';
    return `Chất lỏng ${soViet(cl.tyTrong)}: ${TEN_NOI[noiChim(qs.tyTrong, cl.tyTrong, dc.chatLong.dungSai)]}`;
  }
  if (ma === 'phanCuc') {
    // #21: thể tập hợp bán trong luôn sáng (chỉ ghi kết quả, không dùng để loại: dangHuong null).
    if (!qs.dangHuong) return da.tapHop ? `Phân cực: ${PHAN_CUC_THAY.tapHop}` : '';
    return qs.dangHuong === 'dang-huong' ? `Phân cực: ${PHAN_CUC_THAY.dangHuong}` : `Phân cực: ${PHAN_CUC_THAY.diHuong} mỗi vòng`;
  }
  if (ma === 'daSac') {
    if (!qs.daSac) return kd?.daSac ? 'Lưỡng sắc: tuỳ mẫu' : '';
    return qs.daSac === 'co' ? 'Lưỡng sắc: hai ô khác màu' : 'Lưỡng sắc: hai ô cùng màu';
  }
  // Dòng gộp không ghi trên bàn (V14): mỗi sóng một dòng cùng khuôn chữ cho mọi đáp án.
  if (ma === 'phatQuang') return '';
  const song = songCua(ma);
  if (song) {
    const m = ma as 'phatQuangDai' | 'phatQuangNgan';
    const ten = song === 'dai' ? 'UV dài' : 'UV ngắn';
    const o = qs[m];
    if (!o) return ''; // bài không ghi sóng này: không ghi ("chưa rõ" lộ đáp án qua ô '–' của bảng số, như khúc xạ kế)
    if (o === 'tro') return `${ten}: trơ`;
    const mau = tenMauPhatQuang((coDuLieuSong(da, song) ? kd?.[m]?.chu : undefined) ?? kd?.phatQuang?.chu);
    return mau ? `${ten}: phát quang ${mau}` : `${ten}: phát quang`;
  }
  const che = qs.hinhThuc === 'gan-che' ? CAU_CHAU_CHE : '';
  if (ma === 'catKhai') {
    if (!qs.catKhai) return '';
    return qs.catKhai === 'ro' ? 'Lúp: thấy cát khai' : 'Lúp: không thấy cát khai';
  }
  if (ma === 'baoThe') {
    // Bước loài: chỉ bao thể tự nhiên. Dấu vết tổng hợp / xử lý ghi ở 'dauVet', chỉ sau khi đúng loài.
    const tuNhien = qs.nguonGoc?.loai === 'tong-hop' ? [] : kd?.baoThe ?? [];
    if (!tuNhien.length) return `Lúp: không thấy bao thể${che}`;
    const ten = [...new Set(kieuBaoThe(tuNhien).map((k) => TEN_BAO_THE[k]).filter(Boolean))].slice(0, 3);
    return ten.length ? `Lúp: bao thể ${ten.join(', ')}${che}` : `Lúp: có bao thể${che}`;
  }
  if (ma === 'dauVet') {
    const ng = qs.nguonGoc;
    if (!ng) return '';
    if (!ng.dauVet.length) return `Lúp, soi lại: không thấy gì lạ${che}`;
    // Tối đa 14 chữ: thêm từng dấu vết khi còn chỗ (luôn có ít nhất một).
    const dem = (x: string) => x.split(/\s+/).filter(Boolean).length;
    const ds: string[] = [];
    for (const v of ng.dauVet) if (!ds.length || dem(`Lúp, soi lại: ${[...ds, v].join(', ')}${che} +1`) <= 14) ds.push(v);
    // Không bỏ âm thầm: còn dấu vết không đủ chỗ thì báo số còn lại.
    const con = ng.dauVet.length - ds.length;
    const dong = (c: string) => `Lúp, soi lại: ${ds.join(', ')}${con > 0 ? ` +${con}` : ''}${c}`;
    // Dấu vết đầu đã dài: thu đuôi chấu che cho vừa 14 chữ (vẫn báo bị che).
    return che && dem(dong(che)) > 14 ? dong(', chấu che') : dong(che);
  }
  return '';
}
/**
 * Điều thấy được giữa hai kính phân cực bắt chéo (v4 GD-6): cùng một bộ chữ cho sổ, hàng Mẫu và hàng nghi vấn của bảng
 * số. Thuật ngữ "đẳng hướng / dị hướng" chỉ ở chú giải tiêu đề cột.
 */
export const PHAN_CUC_THAY = { dangHuong: 'tối suốt vòng', diHuong: 'sáng tối 4 lần', tapHop: 'luôn sáng' } as const;
const phanCucThay = (dh: DaGame['dangHuong'], tapHop: boolean | undefined): string | null =>
  dh === 'dang-huong' ? PHAN_CUC_THAY.dangHuong : dh ? PHAN_CUC_THAY.diHuong : tapHop ? PHAN_CUC_THAY.tapHop : null;
/** Tên cũ (V12–V14), giữ cho script kiểm: nay là cauSoNgan. */
export const cauSo = cauSoNgan;
/** Phần đuôi dòng sổ khi mẫu gắn chấu che (cùng chữ với cauSoNgan). */
export const CAU_CHAU_CHE = ', chấu che cạnh đá';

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
  [/đông lại thành thuỷ tinh|đông lại thành thủy tinh/u, 'chất như thuỷ tinh trong vết nứt'],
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

/**
 * Giá trị ngắn trong bài của một nghi vấn cho kênh đã đo, cho bảng số tham chiếu (V15): chỉ số hay nhãn, không câu chữ,
 * không tên nguồn (dựng từ số đã phân tích, không dùng chuỗi gốc có ngoặc ghi nguồn). null = bài không ghi.
 */
export function giaTriNgan(d: DaGame, ma: MaPhepDo): string | null {
  const kd = d.kiemDinh;
  const doan = (g: GiaTriSo | null | undefined) => (g?.doan.length ? g.doan.map((x) => doanViet(x)).join(', ') : null);
  if (ma === 'chietSuat') return doan(d.thongSo.chietSuat);
  if (ma === 'luongChiet') return doan(kd?.luongChiet);
  if (ma.startsWith('chatLong-')) return doan(d.thongSo.tyTrong);
  if (ma === 'phanCuc') return phanCucThay(d.dangHuong, d.tapHop);
  const lop = (v: { lop: string[] | null } | null | undefined) =>
    (v ? (v.lop?.length ? v.lop.map((l) => TEN_LOP[l] ?? l).join(' hoặc ') : 'tuỳ mẫu') : null);
  if (ma === 'daSac') return lop(kd?.daSac);
  const song = songCua(ma);
  if (song) return lop(lopTheoSong(d, song));
  if (ma === 'catKhai') return lop(kd?.catKhai);
  return null;
}
const TEN_LOP: Record<string, string> = { co: 'có', khong: 'không', tro: 'trơ', 'phat-quang': 'phát quang', ro: 'rõ', 'khong-ro': 'không rõ' };

/** Cột của bảng số: các phép đo cùng một cột (mọi cốc chất lỏng là cột Tỷ trọng). null = không lên bảng (bao thể). */
export const cotCua = (ma: MaPhepDo): string | null =>
  ma.startsWith('chatLong-') ? 'tyTrong' : ma === 'baoThe' || ma === 'dauVet' || ma === 'phatQuang' || ma === 'doCung' ? null : ma;
export const TEN_COT: Record<string, string> = {
  chietSuat: 'Chiết suất', luongChiet: 'Lưỡng chiết', tyTrong: 'Tỷ trọng', phanCuc: 'Phân cực', daSac: 'Lưỡng sắc',
  phatQuangDai: 'UV dài', phatQuangNgan: 'UV ngắn', catKhai: 'Cát khai',
};
/** Ô "Mẫu" của bảng số: kết quả đo ngắn của mọi phép đo đã ghi thuộc cột. */
export function giaTriMau(cot: string, thuTu: MaPhepDo[], qs: QuanSat, dc: DungCu): string {
  if (cot === 'chietSuat') return !qs.ri ? '–' : 'otl' in qs.ri ? `trên ${soViet(dc.khucXaKe.gioiHan)}` : soViet(qs.ri.gt, 3);
  if (cot === 'luongChiet') return qs.luongChiet === null ? '–' : soViet(qs.luongChiet, 3);
  if (cot === 'tyTrong') {
    const tt = qs.tyTrong;
    if (tt === null) return '–';
    return thuTu.filter((m) => m.startsWith('chatLong-')).map((m) => {
      const cl = dc.chatLong.danhSach[Number(m.slice(9))];
      const k = noiChim(tt, cl.tyTrong, dc.chatLong.dungSai);
      return `${k === 'noi' ? '<' : k === 'chim' ? '>' : '≈'} ${soViet(cl.tyTrong)}`;
    }).join(', ');
  }
  if (cot === 'phanCuc') return phanCucThay(qs.dangHuong, qs.tapHop) ?? '–';
  if (cot === 'daSac') return qs.daSac ? TEN_LOP[qs.daSac] : 'tuỳ mẫu';
  if (cot === 'phatQuangDai' || cot === 'phatQuangNgan') {
    const o = qs[cot];
    return o ? TEN_LOP[o] : '–';
  }
  if (cot === 'catKhai') return qs.catKhai ? TEN_LOP[qs.catKhai] : '–';
  return '–';
}

// ---------- Khúc xạ kế: nβ của đá lưỡng trục (D2) ----------
/**
 * nβ của mẫu cho khúc xạ kế (DauVaoKhucXa.nBeta), chỉ khi đá lưỡng trục và bài điền ô "Chiết suất nβ".
 * Bài ghi nβ cho cả loài, mẫu thì có nα (ri.gt) và lưỡng chiết riêng: đặt nβ cùng tỉ lệ trong [nα, nγ] như giữa khoảng
 * nβ bài ghi nằm trong khoảng chiết suất bài ghi (quy ước trình bày, decision.md 2026-12-06). null = không có số,
 * vượt thang, một mép, hay không phải lưỡng trục: khúc xạ kế giữ hai vạch đứng yên như cũ, không bịa.
 */
export function nBetaCa(ca: Pick<CaBan, 'dapAn' | 'quanSat'>): number | null {
  const d = ca.dapAn;
  const nb = d.thongSo.chietSuatBeta;
  const cs = d.thongSo.chietSuat;
  const ri = ca.quanSat.ri;
  const b = ca.quanSat.luongChiet;
  if (!nb || !cs || !ri || 'otl' in ri || !b) return null;
  if (quangTinhCua(d)?.loai !== 'luong-truc') return null;
  const rong = cs.max - cs.min;
  if (rong <= 0) return null;
  const p = Math.min(1, Math.max(0, ((nb.min + nb.max) / 2 - cs.min) / rong));
  return Math.round((ri.gt + p * b) * 1e4) / 1e4;
}

// ---------- Hình ảnh bao thể (chỉ để vẽ, suy từ chữ của bài) ----------
export type KieuBaoThe = 'kim' | 'bot' | 'tinh-the' | 'van-tay' | 'van-cong' | 'vet-nut'
  | 'loe-mau' | 'mau-tu' | 'dom-den' | 'lop-ghep' | 'luoi' | 'tan-du' | 'kim-uon'
  // #5 (docs/3d/hinh-trong-dung-cu/kinh-lup.md Đ1): kiểu chi tiết hơn, đều là bao thể tự nhiên.
  | 'dai-mau-thang' | 'la-sen' | 'ba-pha' | 'hai-pha' | 'ong' | 'tinh-the-am' | 'vanh-sao-tho';
/** Dải/vân màu cong (dấu hiệu Verneuil), phân biệt với dải màu thẳng góc cạnh của đá tự nhiên. */
const RE_VAN_CONG = /vân cong|đường cong|(?:dải|vân|đường)(?: màu| tăng trưởng)? cong/u;
const RE_DAI_THANG = /dải màu|vân màu|dải thẳng|vân tăng trưởng|đường tăng trưởng/u;
/**
 * Từ khoá trong mục bao thể của bài (và dấu vết của biến thể) → loại hình vẽ. Hình chỉ minh hoạ; dữ kiện là câu chữ ghi vào sổ.
 * dauVet = false (bao thể tự nhiên): chỉ các kiểu tự nhiên; kiểu chỉ có ở đá tổng hợp / xử lý (loé màu, màu tụ, lớp ghép,
 * tàn dư, lưới, kim uốn lượn) chỉ suy từ dấu vết, để chữ "nhuộm", "phủ" trong bao thể tự nhiên không vẽ thành đá nhuộm, đá ghép.
 * Dải màu: chỉ vẽ cung cong (van-cong) khi chữ có "cong"; "dải màu", "vân màu góc cạnh" của đá tự nhiên là dai-mau-thang.
 */
export function kieuBaoThe(chu: string[], dauVet = false): KieuBaoThe[] {
  const s = chu.join(' ').toLocaleLowerCase('vi');
  const ds: KieuBaoThe[] = [];
  const co = (re: RegExp) => re.test(s);
  const kimUon = dauVet && /kim uốn lượn/u.test(s);
  if (kimUon) ds.push('kim-uon');
  else if (/(?<!\p{L})(?<!vàng )kim(?!\p{L})(?! loại| cương)|tơ|sợi|rutil|đầu đinh/u.test(s)) ds.push('kim'); // "vàng kim" là màu
  const baPha = co(/ba pha/u);
  const haiPha = co(/hai pha/u);
  // Bọt trong khoang hai/ba pha là một phần của khoang, không vẽ thêm bọt rời.
  if (!baPha && !haiPha && co(/bọt|bong bóng|khí/u)) ds.push('bot');
  if (baPha) ds.push('ba-pha');
  if (haiPha) ds.push('hai-pha');
  // "tinh thể âm" là hốc rỗng, không phải tinh thể khoáng vật: bỏ cụm này trước khi dò tinh thể.
  if (co(/tinh thể âm/u)) ds.push('tinh-the-am');
  if (/tinh thể|khoáng vật|(?<!\p{L})hạt(?!\p{L})/u.test(s.replace(/tinh thể âm/gu, ''))) ds.push('tinh-the'); // "nhạt" không phải hạt
  if (/vân tay|lông vũ|vết lành|màng|vằn hổ/u.test(s)) ds.push('van-tay');
  if (co(RE_VAN_CONG)) ds.push('van-cong');
  if (RE_DAI_THANG.test(s.replace(new RegExp(RE_VAN_CONG.source, 'gu'), ''))) ds.push('dai-mau-thang');
  if (/nứt|khe|rạn|mạng nhện|quầng nứt/u.test(s)) ds.push('vet-nut');
  if (/đốm đen/u.test(s)) ds.push('dom-den');
  if (co(/lá sen/u)) ds.push('la-sen');
  if (co(/(?<!\p{L})ống(?!\p{L})/u)) ds.push('ong');
  if (co(/sao thổ/u)) ds.push('vanh-sao-tho');
  if (!dauVet) return ds;
  if (/lo[eé] màu|ánh loé/u.test(s)) ds.push('loe-mau');
  if (/màu (tụ|dồn|đọng|tập trung)|tụ (màu|lại|dày)|nhuộm/u.test(s)) ds.push('mau-tu');
  if (/ba lớp|hai lớp|lớp ghép|doublet|triplet|giao giữa các mặt giác/u.test(s)) ds.push('lop-ghep');
  if (/lưới gà|da rắn|cấu trúc (dạng )?cột/u.test(s)) ds.push('luoi');
  if (/tàn dư|trợ dung|flux/u.test(s)) ds.push('tan-du');
  return ds;
}

/**
 * Kim (tơ rutil) xếp theo ba hướng cách 60° trong mặt phẳng vuông góc trục c: bài ghi "đan chéo", "đan nhau",
 * "ba hướng", "60°" (sapphire, hồng ngọc). Không cờ = mỗi đám một hướng ngẫu nhiên (zircon "tơ"). Chỉ có nghĩa khi
 * kieuBaoThe ra 'kim'.
 */
export function kim3Huong(chu: string[]): boolean {
  const s = chu.join(' ').toLocaleLowerCase('vi');
  // "hai hệ cắt nhau khoảng 57–60°" (enstatite) là hai hướng: không tính.
  return kieuBaoThe(chu).includes('kim') && !/hai (?:hệ|hướng)/u.test(s)
    && /đan chéo|đan nhau|ba hướng|(?<![\d–-])60\s*(?:°|độ)/u.test(s);
}

/**
 * Màu vầng UV của sóng đang bật; null = trơ / chưa rõ (không phát sáng). Chỉ theo giá trị của sóng đó (quanSat theo
 * lopTheoSong): bài chỉ ghi chung "phát quang" hay chỉ ghi sóng kia thì đá không sáng, để hình không nói điều bài không ghi.
 */
export function mauUv(ca: CaBan, song: SongUV): string | null {
  return phatQuangUv(ca, song)?.mau ?? null;
}

/** Màu vẽ khi bài ghi phát quang mà không nêu màu (sổ ghi "bài không nêu màu"). */
export const MAU_PQ_KHONG_RO = '#e9efff';
/** Cường độ vẽ khi bài không ghi mức độ ("vừa", quyết định 8); sổ không ghi chữ mạnh / yếu. */
export const CUONG_UV_MAC_DINH = CUONG_DO['vừa'];
export type PhatQuangUv = {
  mau: string;
  /** false = bài không nêu màu (mau = MAU_PQ_KHONG_RO). */
  mauTuBai: boolean;
  /** 0–1 theo chữ mức độ của bài (quyết định 8); bài không ghi thì CUONG_UV_MAC_DINH. */
  cuong: number;
  /** Chữ mức độ bài ghi cho sóng này ("yếu", "vừa đến rất mạnh", "yếu hơn"); null = bài không ghi, sổ không ghi. */
  mucChu: string | null;
  /** Lân quang khi bài ghi chắc chắn; tau giây (quy ước trình bày). */
  lanQuang: { mau: string; tau: number } | null;
};
/**
 * Phát quang của sóng đang bật (đợt 3D, mục 3.8). null = trơ / chưa rõ (không phát sáng): chỉ theo giá trị của sóng đó
 * (quanSat theo lopTheoSong), bài chỉ ghi chung "phát quang" hay chỉ ghi sóng kia thì đá không sáng.
 */
export function phatQuangUv(ca: CaBan, song: SongUV): PhatQuangUv | null {
  const kd = ca.dapAn.kiemDinh;
  const m = song === 'dai' ? 'phatQuangDai' : 'phatQuangNgan';
  if (ca.quanSat[m] !== 'phat-quang') return null;
  const mauBai = mauPhatQuang((coDuLieuSong(ca.dapAn, song) ? kd?.[m]?.chu : undefined) ?? kd?.phatQuang?.chu);
  const c = cuongUvTuChu(kd?.phatQuang?.chu)[song];
  const mau = mauBai ?? MAU_PQ_KHONG_RO;
  const lq = kd?.lanQuang;
  return {
    mau,
    mauTuBai: !!mauBai,
    cuong: c?.cuong ?? CUONG_UV_MAC_DINH,
    mucChu: c?.chu ?? null,
    lanQuang: lq ? { mau: mauPhatQuang(lq.chu) ?? mau, tau: lq.tau } : null,
  };
}

export type OLuongSac = {
  /** Màu các trục (2 hoặc 3). Đá không đa sắc: hai màu như nhau (màu thân đá). */
  mau: string[];
  /** Tên màu theo chữ bài (đã che tên đá); null = bài không ghi màu (dùng màu thân ± độ sáng). Chỉ hiện sau khi ghi kết quả. */
  ten: (string | null)[];
  /** false = bài không ghi màu trục: ghi "bài không ghi màu". */
  tuBai: boolean;
  /** Cường độ theo chữ bài (quyết định 8), null = bài không ghi. */
  cuong: number | null;
};
/**
 * Màu hai (ba) ô kính lưỡng sắc của mẫu, thay lechMau ±28° (đợt 3D, mục 3.6). Chỉ đá quanSat.daSac 'co' mới khác màu;
 * 'khong' hay chưa rõ: hai ô cùng màu thân (ΔE = 0). Màu ba chỉ khi bài ghi ba màu và đá không đơn trục.
 */
export function oLuongSac(ca: CaBan): OLuongSac {
  const than = ca.dapAn.mau;
  if (ca.quanSat.daSac !== 'co') return { mau: [than, than], ten: [null, null], tuBai: false, cuong: null };
  const ds = ca.dapAn.kiemDinh?.daSacMau;
  if (ds?.tuBai && ds.mau.length >= 2) {
    return { mau: ds.mau.map((x) => x.hex), ten: ds.mau.map((x) => x.chu || x.ten), tuBai: true, cuong: ds.cuong };
  }
  const cuong = ds?.cuong ?? null;
  return { mau: mauDuPhong(than, cuong), ten: [null, null], tuBai: false, cuong };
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

/** Tên màu phát quang nêu đầu tiên trong câu bài (cho sổ ghi); không nêu thì null. */
export function tenMauPhatQuang(chu?: string): string | null {
  if (!chu) return null;
  const s = chu.toLocaleLowerCase('vi');
  const TEN: [RegExp, string][] = [
    [/(?<!\p{L})đỏ(?!\p{L})/u, 'đỏ'], [/(?<!\p{L})cam(?!\p{L})/u, 'cam'], [/(?<!\p{L})vàng(?!\p{L})/u, 'vàng'],
    [/(?<!\p{L})(?:lục|xanh lá)(?!\p{L})/u, 'lục'], [/(?<!\p{L})(?:lam|xanh dương|xanh lam)(?!\p{L})/u, 'lam'],
    [/(?<!\p{L})tím(?!\p{L})/u, 'tím'], [/(?<!\p{L})hồng(?!\p{L})/u, 'hồng'], [/(?<!\p{L})trắng(?!\p{L})/u, 'trắng'],
  ];
  let tot: [number, string] | null = null;
  for (const [re, ten] of TEN) {
    const i = s.search(re);
    if (i >= 0 && (!tot || i < tot[0])) tot = [i, ten];
  }
  return tot?.[1] ?? null;
}

// ---------- Lai lịch mẫu ----------
/** Một dòng về đường đi của mẫu, chỉ theo hình thức (không theo loài, mỏ hay xử lý, để không lộ đáp án).
 *  Theo provenance_note của thiết kế "Nhà Thẩm Định": người chơi nhớ viên đá bằng câu chuyện, không bằng con số.
 *  v4 GD-5: mỗi hình thức 10 câu, ≤ 18 chữ, chỉ bối cảnh, không dữ kiện ngọc học, không tên đá (test trong ban.test.ts). */
export const LAI_LICH: Record<HinhThuc, string[]> = {
  roi: [
    'Khách mua ở chợ đá, người bán chỉ nói “đá đẹp, giá mềm”.',
    'Mẫu gói trong giấy pơ-luya, mặt giấy ghi tên bằng bút chì đã nhoè.',
    'Quà mừng cưới từ hai mươi năm trước; khách muốn biết mình đã nhận thứ gì.',
    'Khách vừa mua qua mạng, kèm tờ giấy chứng nhận không có tên phòng thí nghiệm.',
    'Mẫu nằm trong hộp thiếc cũ cùng mấy chiếc cúc áo, tìm thấy khi dọn nhà.',
    'Khách mua lại của một người quen vừa đi du lịch về, giá không rẻ.',
    'Một tiệm trang sức gửi sang, nhờ kiểm trước khi gắn lên mặt dây.',
    'Khách thắng một phiên đấu giá trên mạng; ảnh rao bán trông khác mẫu thật.',
    'Người bán hứa trả lại tiền nếu phòng kiểm định nói khác lời rao.',
    'Mẫu rơi ra từ chiếc trâm cài cũ, khách muốn gắn lại cho đúng.',
  ],
  tho: [
    'Khách nhặt ở bãi sỏi ven suối, rửa sạch rồi mang tới.',
    'Mẫu thô còn bám đất đỏ; người đưa nói lấy từ một bãi đãi đá cũ.',
    'Chưa từng qua tay thợ mài. Khách muốn biết có đáng đem cắt không.',
    'Một thợ đãi gửi xuống từ vùng núi, kèm lời nhắn viết vội.',
    'Khách đổi được mẫu này ở hội chợ khoáng vật, bằng một con dao gấp.',
    'Mẫu còn dính một mảng đá mẹ; khách sợ đập ra thì vỡ.',
    'Lô hàng thô mua theo cân, người bán nói “có viên tốt, có viên không”.',
    'Đứa cháu nhặt được khi đi cắm trại, cả nhà tranh cãi đã lâu.',
    'Thợ mài trả lại, bảo chưa dám cắt khi chưa biết là gì.',
    'Mẫu nằm trong bộ sưu tập của ông ngoại, nhãn ghi đã bong mất.',
  ],
  'gan-lo': [
    'Chiếc nhẫn của bà để lại; khách chưa bao giờ tháo đá ra.',
    'Nhẫn mua ở tiệm vàng nhỏ, hoá đơn chỉ ghi “đá màu”.',
    'Khách định bán lại chiếc nhẫn và muốn biết trước mình đang có gì.',
    'Nhẫn đính hôn của bố mẹ; khách muốn sửa lại vành mà vẫn giữ đá cũ.',
    'Khách mua nhẫn cũ ở chợ phiên, người bán không nhớ mua từ đâu.',
    'Nhẫn thuộc phần gia tài; hai anh em muốn biết giá trị thật trước khi chia.',
    'Thợ kim hoàn nhờ kiểm trước khi đánh bóng lại nhẫn cho khách.',
    'Khách nhận nhẫn làm quà sinh nhật, hộp đựng in tên một hãng lạ.',
    'Nhẫn mua lúc đi nước ngoài, giấy tờ viết bằng thứ tiếng khách không đọc được.',
    'Chiếc nhẫn nằm trong két sắt cũ, mua lại cùng căn nhà.',
  ],
  'gan-che': [
    'Vành nhẫn còn vết cạy quanh chấu. Ai đó đã vội.',
    'Nhẫn kiểu cũ, chấu dày ôm kín mặt đá; thợ không dám tháo vì sợ vỡ.',
    'Một người đem chiếc nhẫn này tới gán nợ cho khách.',
    'Nhẫn đeo lâu đã mòn, chấu gập xuống che gần hết mặt đá.',
    'Tiệm cầm đồ nhờ kiểm nhanh, không cho tháo chấu.',
    'Một chấu gãy đã hàn kín; khách không muốn hàn thêm lần nữa.',
    'Khách mua chiếc nhẫn ở buổi thanh lý của một tiệm sắp đóng cửa.',
    'Nhẫn gia truyền; khách đã hứa với mẹ sẽ không tháo đá ra.',
    'Người bán chỉ cho xem tại chỗ, không cho mang đi tháo.',
    'Nhẫn tìm thấy trong túi áo khoác cũ mua ở chợ đồ si.',
  ],
};
/**
 * Câu lai lịch nói mẫu còn bám đất hay dính đá mẹ: ca có cờ daMe để cảnh 3D đặt đá mẹ (v4 3D-Đ11). Cờ đọc từ đây,
 * không dò chữ câu khách.
 */
const LAI_LICH_DA_ME = new Set([LAI_LICH.tho[1], LAI_LICH.tho[5]]);
/**
 * Câu lai lịch theo hạt giống: một lần rand() như trước (đổi câu không đổi số đo của ca). Trùng câu của mẫu trước trong
 * ca trực thì lấy câu kế tiếp.
 */
export function chonLaiLich(h: HinhThuc, r: number, truoc?: string): string {
  const ll = LAI_LICH[h];
  let i = Math.min(ll.length - 1, Math.floor(r * ll.length));
  if (truoc !== undefined && ll[i] === truoc) i = (i + 1) % ll.length;
  return ll[i];
}

// ---------- Ca trên bàn ----------
export type CaBan = Ca & {
  hinhThuc: HinhThuc; quanSat: QuanSat; khachNoi: DaGame; gocCuaSo: number; laiLich: string; netDung: number;
  /** null = mẫu tự nhiên. */
  bienThe: BienThe | null;
  nguonGoc: NguonGoc;
  /** null = không hỏi bước hai. */
  dapAnNguonGoc: KetLuanNguonGoc | null;
  /** Hạt giống đã sinh ca (V15): taoCaBan(dl, _, { hatGiong, dapAn }) dựng lại đúng ca này. */
  hatGiong?: number;
  /** Nguồn gốc bị ép lúc sinh (?nguon=): cần để dựng lại đúng ca từ hạt giống. */
  nguonEp?: NguonGoc;
  /** Ca tập (mauTap): chỉ khúc xạ kế và kính phân cực, không điểm. */
  tap?: boolean;
  /** Câu lai lịch nói mẫu bám đất / dính đá mẹ (chỉ đá thô): cảnh 3D thêm đá mẹ (v4 3D-Đ11). */
  daMe?: boolean;
  /** Ca luyện một mỏ Việt Nam (v5 GD-10): lai lịch là câu bãi đãi của mỏ; màn kết đúng thì link /mo/<slug>/. */
  mo?: MoGame;
  /** v8 GD-1: ca luyện một loại đá: đá này luôn có trong nghi vấn. Dựng lại cần truyền lại (duoiLamLai). */
  phaiCo?: string;
  /** v8 GD-2: ca luyện một nhóm khoáng vật (slug nhóm): ≥ 2 nghi vấn thuộc nhóm. Dựng lại cần truyền lại. */
  nhomLuyen?: string;
};

// ---------- Mỏ Việt Nam (v5 GD-10) ----------
/** Mỏ trong dữ liệu game (DuLieuGame.mo, từ src/content/mo): `tinh` theo nguồn, như trang mỏ. */
export type MoGame = { slug: string; ten: string; tinh?: string };
/** Tiền tố giá trị ô Luyện và tham số ?luyen= cho một mỏ: `mo:<slug>`. */
export const TIEN_TO_LUYEN_MO = 'mo:';
/** Ít nhất bấy nhiêu đá chơi được thì mỏ mới có trong ô Luyện. */
export const DA_TOI_THIEU_MO = 2;
const moCua = (dl: DuLieuGame): MoGame[] =>
  ((dl.mo as MoGame[] | undefined) ?? []).filter((m) => m && typeof m.slug === 'string' && typeof m.ten === 'string');
/**
 * Mỏ Việt Nam có >= DA_TOI_THIEU_MO đá làm được đáp án (theo trường `mo` của bài đá), xếp theo tên. `da`: slug các đá đó.
 * Dữ liệu thiếu `mo` (bản cắt cũ) thì rỗng: ô Luyện không có nhóm mỏ.
 */
export function moChoiDuoc(dl: DuLieuGame, toiThieu = DA_TOI_THIEU_MO): (MoGame & { da: string[] })[] {
  const choi = dl.da.filter(coTheLamDapAn);
  return moCua(dl)
    .map((m) => ({ slug: m.slug, ten: m.ten, ...(m.tinh ? { tinh: m.tinh } : {}), da: choi.filter((d) => d.mo?.includes(m.slug)).map((d) => d.slug) }))
    .filter((m) => m.da.length >= toiThieu)
    .sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
}
/** Mỏ theo slug (trong dữ liệu game), null nếu không có. */
export const timMo = (dl: DuLieuGame, slug: string): MoGame | null => moCua(dl).find((m) => m.slug === slug) ?? null;
/** Đá thuộc mỏ (bộ lọc của ô Luyện). */
export const locMo = (slug: string) => (d: DaGame) => !!d.mo?.includes(slug);
/** "Lục Yên (Yên Bái)"; tỉnh trùng tên mỏ (Đắk Nông, Phú Thọ) thì chỉ tên. */
export const tenNoiMo = (m: MoGame) => (m.tinh && m.tinh !== m.ten ? `${m.ten} (${m.tinh})` : m.ten);
/**
 * Lai lịch ca luyện mỏ: chỉ nơi đãi, không thêm dữ kiện ngọc học. Đá thô đúng câu của kế hoạch; đá đã mài, đá gắn nhẫn
 * nói đá mài từ lô thô đó, để câu không trái với mẫu trên bàn.
 */
export function laiLichMo(m: MoGame, h: HinhThuc): string {
  const noi = tenNoiMo(m);
  if (h === 'tho') return `Lô đá thô từ bãi đãi ở ${noi}.`;
  if (h === 'roi') return `Mài từ lô đá thô của bãi đãi ở ${noi}.`;
  return `Đá trên nhẫn mài từ lô đá thô của bãi đãi ở ${noi}.`;
}
/** Gắn mỏ vào ca: đổi câu lai lịch (bỏ cờ đá mẹ của câu cũ), không đổi số đo hay nghi vấn. */
export function ganMo(ca: CaBan, m: MoGame): CaBan {
  const { daMe: _bo, ...con } = ca;
  return { ...con, mo: { slug: m.slug, ten: m.ten, ...(m.tinh ? { tinh: m.tinh } : {}) }, laiLich: laiLichMo(m, ca.hinhThuc) };
}

// ---------- Luyện một nhóm khoáng vật (v8 GD-2) ----------
/** Tiền tố giá trị ô Luyện và tham số ?luyen= cho một nhóm: `nhom:<slug>`. */
export const TIEN_TO_LUYEN_NHOM = 'nhom:';
/** Nhóm cần ít nhất bấy nhiêu đá luyện được (daLuyenNhom) thì mới có trong ô Luyện. */
export const DA_TOI_THIEU_NHOM = 2;
/** Ca luyện nhóm cần ít nhất bấy nhiêu nghi vấn thuộc nhóm (kể cả đáp án): biết nhóm thì chưa đoán được đáp án. */
export const NGHI_VAN_NHOM_TOI_THIEU = 2;
/** Đá thuộc nhóm (theo trường `nhom` của bài đá). */
export const locNhom = (slug: string) => (d: DaGame) => d.nhom === slug;
export const soNghiVanNhom = (ca: Pick<CaBan, 'nghiVan'>, slugNhom: string) => ca.nghiVan.filter(locNhom(slugNhom)).length;
/**
 * Đá của nhóm làm đáp án được và có ít nhất một đá khác cùng nhóm làm nghi vấn chung ca được: cùng nhóm hình dáng hoặc
 * dễ nhầm (duLieuCungHinh), và tách được bằng dụng cụ của đá rời (cặp chỉ khác màu như hồng ngọc / sapphire không
 * chung ca). Giữ thứ tự của dl.da.
 */
export function daLuyenNhom(dl: DuLieuGame, slugNhom: string): string[] {
  const cua = dl.da.filter(locNhom(slugNhom));
  const cho = phepDoDuocDung('roi', dl.dungCu);
  return cua.filter(coTheLamDapAn).filter((d) => {
    const hinh = new Set(duLieuCungHinh(dl, d).da.map((x) => x.slug));
    return cua.some((g) => g !== d && hinh.has(g.slug) && phanBietDuoc(d, g, dl.dungCu, cho));
  }).map((d) => d.slug);
}
type NhomGame = { slug: string; ten: string; tenViet?: string };
const nhomCua = (dl: DuLieuGame): NhomGame[] =>
  ((dl.nhom as NhomGame[] | undefined) ?? []).filter((n) => n && typeof n.slug === 'string' && typeof n.ten === 'string');
/** Nhóm luyện được: >= DA_TOI_THIEU_NHOM đá trong daLuyenNhom. Nhóm chỉ có cặp khác màu (corundum…) không có. */
export const luyenNhomDuoc = (dl: DuLieuGame, slugNhom: string) => daLuyenNhom(dl, slugNhom).length >= DA_TOI_THIEU_NHOM;
/** Các nhóm luyện được, xếp theo tên; `da`: slug các đá làm đáp án được trong ca luyện nhóm. */
export function nhomChoiDuoc(dl: DuLieuGame): (NhomGame & { da: string[] })[] {
  return nhomCua(dl)
    .map((n) => ({ ...n, da: daLuyenNhom(dl, n.slug) }))
    .filter((n) => n.da.length >= DA_TOI_THIEU_NHOM)
    .sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
}

// ---------- Luyện một loại đá (v8 GD-1) ----------
/**
 * Đá đi cặp với X trong ca luyện X: đá dễ nhầm với X (cả hai chiều), làm đáp án được, tách được khỏi X bằng dụng cụ của
 * đá rời. Rỗng = X không luyện riêng được (đáp án sẽ luôn là X): bên gọi chạy chế độ luyện, không điểm.
 */
export function daCapPhaiCo(dl: DuLieuGame, slug: string): string[] {
  const x = dl.da.find((d) => d.slug === slug);
  if (!x) return [];
  const nham = new Set(daDeNham(dl, x));
  const cho = phepDoDuocDung('roi', dl.dungCu);
  return dl.da.filter((d) => nham.has(d.slug) && coTheLamDapAn(d) && phanBietDuoc(x, d, dl.dungCu, cho)).map((d) => d.slug);
}
/** X làm đáp án được và có đá đi cặp: ca luyện X dựng theo luật phaiCo (có điểm). */
export const luyenMotDaDuoc = (dl: DuLieuGame, slug: string) =>
  dl.da.some((d) => d.slug === slug && coTheLamDapAn(d)) && daCapPhaiCo(dl, slug).length > 0;
/** Ca đạt luật phaiCo: X có trong nghi vấn và có thêm ít nhất một đá đi cặp của X (đáp án X hay không đều như nhau). */
export function datPhaiCo(dl: DuLieuGame, ca: Pick<CaBan, 'nghiVan'>, slug: string, cap = daCapPhaiCo(dl, slug)): boolean {
  const s = new Set(cap);
  return ca.nghiVan.some((d) => d.slug === slug) && ca.nghiVan.some((d) => s.has(d.slug));
}
/**
 * Phần thêm vào link làm lại (?ca=<mã>&da=<slug>) để dựng lại đúng nghi vấn: &mo=, &nhom=, &pc=. Ca thường: chuỗi rỗng.
 * Bên đọc: taoCaBan(dl, _, { hatGiong, dapAn, mo, nhom, phaiCo }).
 */
export function duoiLamLai(ca: Pick<CaBan, 'mo' | 'nhomLuyen' | 'phaiCo'>): string {
  const q: string[] = [];
  if (ca.mo) q.push(`mo=${encodeURIComponent(ca.mo.slug)}`);
  if (ca.nhomLuyen) q.push(`nhom=${encodeURIComponent(ca.nhomLuyen)}`);
  if (ca.phaiCo) q.push(`pc=${encodeURIComponent(ca.phaiCo)}`);
  return q.map((x) => `&${x}`).join('');
}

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
/** Cờ kim ba hướng của mẫu (theo bao thể tự nhiên của mẫu, như kieuHienThi): truyền vào MauVat / BaoThe3D. */
export const kim3HuongCa = (ca: CaBan): boolean => kim3Huong(baoTheHienThi(ca));
export function kieuHienThi(ca: CaBan, buocHai = false): KieuBaoThe[] {
  const ds = kieuBaoThe(baoTheHienThi(ca));
  const ng = ca.quanSat.nguonGoc;
  if (!buocHai || !ng?.cau.length) return ds;
  return [...new Set([...ds, ...kieuBaoThe(ng.cau, true)])];
}

const HINH_THUC_XAC_SUAT: [HinhThuc, number][] = [['roi', 0.5], ['tho', 0.2], ['gan-lo', 0.15], ['gan-che', 0.15]];
export const chonHinhThuc = (rand: () => number): HinhThuc => {
  let r = rand();
  for (const [h, p] of HINH_THUC_XAC_SUAT) if ((r -= p) < 0) return h;
  return 'roi';
};

// ---------- Hạt giống (V15) ----------
export const CAC_HINH: HinhThuc[] = ['roi', 'tho', 'gan-lo', 'gan-che'];
/** PRNG mulberry32: cùng hạt giống cho cùng chuỗi số trên mọi trình duyệt. */
export function prng(h: number): () => number {
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/**
 * Hạt giống gói luôn hình thức mẫu (2 bit thấp) và ca khó (bit 2): ?ca=<hatGiong>&da=<slug> dựng lại đúng ca mà không
 * cần nhớ tuỳ chọn lúc chơi.
 */
export const goiHatGiong = (ngauNhien: number, o: { hinhThuc: HinhThuc; kho: boolean }): number =>
  (((ngauNhien >>> 0) & ~7) | (o.kho ? 4 : 0) | Math.max(0, CAC_HINH.indexOf(o.hinhThuc))) >>> 0;
export const moHatGiong = (h: number): { hinhThuc: HinhThuc; kho: boolean } =>
  ({ hinhThuc: CAC_HINH[(h >>> 0) & 3], kho: ((h >>> 0) & 4) !== 0 });
export const hatGiongMoi = (rand: () => number = Math.random) => Math.floor(rand() * 2 ** 32) >>> 0;

export type TuyChonCaBan = {
  kho?: boolean; dapAn?: string; hinhThuc?: HinhThuc; nguonGoc?: NguonGoc;
  /** Có hạt giống: mọi số ngẫu nhiên lấy từ prng(hatGiong); hình thức và ca khó đọc từ chính hạt giống. */
  hatGiong?: number;
  /** Chỉ dùng các phép đo này (ca tập). */
  chiDung?: MaPhepDo[];
  /** Câu lai lịch của mẫu trước trong ca trực: tránh lặp (v4 GD-5). Chỉ đổi chữ, không đổi số đo. */
  laiLichTruoc?: string;
  /** Ca tập (v4 GD-2): nghi vấn dựng theo boTap. Bản lưu ca tập truyền lại cờ này để dựng lại đúng ca. */
  tap?: boolean;
  /**
   * v7 GD-1: ca luyện mỏ. Đá của mỏ được ưu tiên làm nghi vấn (ít nhất một nghi vấn sai thuộc mỏ khi dựng được) và lai
   * lịch là câu bãi đãi (ganMo). Đổi nghi vấn, nên dựng lại ca luyện mỏ từ hạt giống phải truyền lại mỏ.
   */
  mo?: MoGame;
  /**
   * v8 GD-1: ca luyện một loại đá X (slug). Đáp án X: đá đi cặp của X (daCapPhaiCo) được ưu tiên làm nghi vấn, ít nhất
   * một. Đáp án khác X: X được ưu tiên làm nghi vấn. Thắng `nhom` và tập ưu tiên của `mo`. Dựng lại phải truyền lại.
   */
  phaiCo?: string;
  /** v8 GD-2: ca luyện một nhóm (slug): đá cùng nhóm được ưu tiên làm nghi vấn, cần >= NGHI_VAN_NHOM_TOI_THIEU. Thắng `mo`. */
  nhom?: string;
};
/** v7 GD-1: số đá thuộc mỏ trong nghi vấn (kể cả đáp án). */
export const soNghiVanMo = (ca: Pick<CaBan, 'nghiVan'>, slugMo: string) => ca.nghiVan.filter(locMo(slugMo)).length;
/** v7 GD-1: ca luyện mỏ cần ít nhất bấy nhiêu nghi vấn thuộc mỏ (kể cả đáp án), để biết mỏ không đủ để đoán. */
export const NGHI_VAN_MO_TOI_THIEU = 2;

/**
 * Dữ liệu chỉ giữ đá được làm nghi vấn cho đáp án (v4 GD-3): cùng nhóm hình dáng, hoặc có quan hệ dễ nhầm với đáp án
 * (daDeNham, cả hai chiều). Mẫu mài giác không có nghi vấn ngọc trai trừ khi bài ghi là dễ nhầm.
 */
export function duLieuCungHinh(dl: DuLieuGame, dapAn: DaGame): DuLieuGame {
  const nham = new Set(daDeNham(dl, dapAn));
  const nhom = nhomHinhDang(dapAn);
  return { ...dl, da: dl.da.filter((d) => d.slug === dapAn.slug || nham.has(d.slug) || nhomHinhDang(d) === nhom) };
}
const doanCs = (d: DaGame): Doan[] => d.thongSo.chietSuat?.doan ?? [];
const chongNhau = (a: Doan[], b: Doan[], sai: number) => a.some((x) => b.some((y) => x.min - sai <= y.max && y.min - sai <= x.max));
/**
 * Bộ đá của ca tập (v4 GD-2): đáp án, một "đá sinh đôi" (khoảng chiết suất chồng lên đáp án, khác đẳng / dị hướng: khúc
 * xạ kế không tách, kính phân cực tách) và hai đá chiết suất xa hẳn (khúc xạ kế tách). Ngoài danh sách dễ nhầm, như ca
 * thường. null = đáp án không có đá sinh đôi. Mọi lựa chọn lấy từ rand (hạt giống), nên cùng hạt giống cùng bộ.
 */
function boTap(dl: DuLieuGame, dlHinh: DuLieuGame, dapAn: DaGame, rand: () => number): DuLieuGame | null {
  const cs = doanCs(dapAn);
  if (!cs.length || !dapAn.dangHuong) return null;
  const nham = new Set(daDeNham(dl, dapAn));
  const khac = dlHinh.da.filter((d) => d.slug !== dapAn.slug && !nham.has(d.slug) && doanCs(d).length);
  const sinhDoi = khac.filter((d) => d.dangHuong && d.dangHuong !== dapAn.dangHuong && chongNhau(doanCs(d), cs, 0.003));
  if (!sinhDoi.length) return null;
  const sd = sinhDoi[Math.floor(rand() * sinhDoi.length)];
  const cungMau = (d: DaGame) => d.mauSac.some((m) => dapAn.mauSac.includes(m));
  const xa = khac.filter((d) => d !== sd && !chongNhau(doanCs(d), cs, 0.01) && !chongNhau(doanCs(d), doanCs(sd), 0.01));
  const chon: DaGame[] = [];
  for (const d of [...tronDs(xa.filter(cungMau), rand), ...tronDs(xa.filter((x) => !cungMau(x)), rand)]) {
    if (chon.length === 2) break;
    if (chon.every((c) => !chongNhau(doanCs(c), doanCs(d), 0.01))) chon.push(d);
  }
  return chon.length === 2 ? { ...dlHinh, da: [dapAn, sd, ...chon] } : null;
}
const tronDs = <T>(ds: T[], rand: () => number) => {
  const a = [...ds];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Sinh một ca: hình thức trước, rồi chọn nghi vấn chỉ tách được bằng dụng cụ áp được lên hình thức đó. */
export function taoCaBan(dl: DuLieuGame, rand: () => number = Math.random, tuyChon: TuyChonCaBan = {}): CaBan | null {
  if (tuyChon.hatGiong !== undefined) {
    const h = tuyChon.hatGiong >>> 0;
    const o = moHatGiong(h);
    const ca = taoCaBan(dl, prng(h), { ...tuyChon, hatGiong: undefined, hinhThuc: o.hinhThuc, kho: o.kho });
    return ca && { ...ca, hatGiong: h, ...(tuyChon.nguonGoc ? { nguonEp: tuyChon.nguonGoc } : {}) };
  }
  if (!tuyChon.dapAn) {
    // Chưa chọn đáp án (mô phỏng): thử lần lượt các đá theo thứ tự ngẫu nhiên, vì nghi vấn phụ thuộc hình dáng đáp án.
    for (const d of tronDs(dl.da.filter(coTheLamDapAn), rand)) {
      const ca = taoCaBan(dl, rand, { ...tuyChon, dapAn: d.slug });
      if (ca) return ca;
    }
    return null;
  }
  const daChon = dl.da.find((d) => d.slug === tuyChon.dapAn);
  if (!daChon) return null;
  const dlHinh = tuyChon.tap ? boTap(dl, duLieuCungHinh(dl, daChon), daChon, rand) : duLieuCungHinh(dl, daChon);
  if (!dlHinh) return null;
  const chi = tuyChon.chiDung;
  const uuTien = tapUuTien(dl, daChon, tuyChon);
  const thu: HinhThuc[] = [tuyChon.hinhThuc ?? chonHinhThuc(rand), 'roi'];
  for (const h of thu) {
    const cho = phepDoDuocDung(h, dl.dungCu).filter((m) => !chi || chi.includes(m));
    // Ít nhất hai nghi vấn sai cùng nhóm màu với mẫu: màu của viên đá trên bàn không được tự nói ra đáp án.
    const tc = { kho: tuyChon.kho, cho, mauToiThieu: 2 };
    // L-7a: có đáp án chọn sẵn thì vẫn thử giữ ca khó (bỏ điều kiện màu) trước khi bỏ luôn ca khó.
    // V15: có đáp án chọn sẵn thì không rơi về đáp án khác (hạt giống + đáp án phải dựng lại đúng ca); bên gọi tự chọn lại.
    // v7 GD-1: luyện mỏ thì thử trước với đá của mỏ làm nghi vấn; không dựng được mới rơi về cách cũ (chonCaTruc thử hạt
    // giống khác). Không có mỏ thì không gọi thêm taoCa nào: ca cũ dựng lại y như trước.
    // v8 GD-1, GD-2: luyện một loại đá hay một nhóm dùng cùng lối này với tập ưu tiên của mình (tapUuTien).
    const mo = uuTien;
    // v8: luyện một loại đá hay một nhóm mà ca khó không dựng được (đá ít đá dễ nhầm) thì thử ca thường còn giữ tập ưu
    // tiên, trước khi bỏ tập ưu tiên. Luyện mỏ giữ thứ tự cũ để ca đã lưu dựng lại y như trước.
    const giuUu = !!mo && !!(tuyChon.phaiCo || tuyChon.nhom);
    const ca = (mo && (taoCa(dlHinh, rand, tuyChon.dapAn, { ...tc, ...mo }) || taoCa(dlHinh, rand, tuyChon.dapAn, { kho: tuyChon.kho, cho, ...mo })))
      || (giuUu && tuyChon.kho && taoCa(dlHinh, rand, tuyChon.dapAn, { cho, ...mo }))
      || taoCa(dlHinh, rand, tuyChon.dapAn, tc) || taoCa(dlHinh, rand, tuyChon.dapAn, { kho: tuyChon.kho, cho })
      || taoCa(dlHinh, rand, tuyChon.dapAn, { cho });
    if (!ca) continue;
    // taoCa bảo đảm tách được theo KHOẢNG số; giá trị lấy mẫu có thể rơi vào chỗ hai đá cùng cho một kết quả
    // (vd. cùng chìm trong mọi chất lỏng). Lấy mẫu lại tới khi mọi nghi vấn sai đều loại được bằng quan sát.
    const ghiDuoc = (qs: QuanSat) => GIA_DUNG_CU.filter((g) => !lyDoTuChoi(h, g.ma))
      .flatMap((g) => phepDoCua(g.ma, dl.dungCu)).filter((m) => (!chi || chi.includes(m)) && cauSoNgan(ca.dapAn, m, qs, dl.dungCu) !== '');
    let quanSat: QuanSat | null = null;
    for (let lan = 0; lan < 30 && !quanSat; lan++) {
      const qs = taoQuanSat(ca.dapAn, dl.dungCu, rand);
      const ma = ghiDuoc(qs);
      if (ca.nghiVan.every((d) => d.slug === ca.dapAn.slug || ma.some((m) => khopQuanSat(d, m, qs, dl.dungCu) === false))) quanSat = qs;
    }
    if (!quanSat) continue;
    // Lời khách: một nghi vấn bất kỳ, xác suất như nhau (đúng tên chỉ 1/n), để "chọn theo lời khách" không phải lối tắt.
    // Khi khách khai sai, ưu tiên tên đá mà bài ghi là dễ nhầm với mẫu (review B-8): khách nhầm như người thật hay nhầm.
    let khachNoi = ca.nghiVan[Math.floor(rand() * ca.nghiVan.length)];
    if (khachNoi.slug !== ca.dapAn.slug) {
      const nham = new Set(daDeNham(dl, ca.dapAn));
      const ds = ca.nghiVan.filter((d) => d.slug !== ca.dapAn.slug && nham.has(d.slug));
      if (ds.length) khachNoi = ds[Math.floor(rand() * ds.length)];
    }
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
    const ket: CaBan = {
      ...ca, hinhThuc: h, quanSat, khachNoi, gocCuaSo: 30 + Math.floor(rand() * 120),
      // Độ khó thật: số phép đo ít nhất trong các phép GHI ĐƯỢC trên mẫu này, theo giá trị đã lấy mẫu (không theo khoảng).
      doKho: soDoToiThieu(ca.dapAn, ca.nghiVan, ghiDuoc(quanSat), quanSat, dl.dungCu),
      ...(() => {
        const laiLich = chonLaiLich(h, rand(), tuyChon.laiLichTruoc);
        return LAI_LICH_DA_ME.has(laiLich) ? { laiLich, daMe: true } : { laiLich };
      })(),
      // Độ nét đúng của kính lúp (0–100) khác nhau mỗi mẫu, xa vị trí ban đầu của núm (0).
      netDung: 30 + Math.floor(rand() * 60),
      bienThe,
      nguonGoc: bienThe?.loai ?? 'tu-nhien',
      dapAnNguonGoc: ketLuanNguonGocDung(ca.dapAn, h, bienThe),
    };
    const gan = tuyChon.mo ? ganMo(ket, tuyChon.mo) : ket;
    if (tuyChon.tap) return gan;
    return { ...gan, ...(tuyChon.phaiCo ? { phaiCo: tuyChon.phaiCo } : {}), ...(tuyChon.nhom ? { nhomLuyen: tuyChon.nhom } : {}) };
  }
  return null;
}
/**
 * Tập đá ưu tiên làm nghi vấn và số nghi vấn sai tối thiểu lấy từ tập đó (taoCa uuTien). Ca tập và ca thường: null (không
 * gọi thêm taoCa nào, ca cũ dựng lại y như trước). Thứ tự: phaiCo, nhóm, mỏ.
 */
function tapUuTien(dl: DuLieuGame, daChon: DaGame, o: TuyChonCaBan): { uuTien: Set<string>; uuTienToiThieu: number } | null {
  if (o.tap) return null;
  if (o.phaiCo) {
    if (daChon.slug !== o.phaiCo) return { uuTien: new Set([o.phaiCo]), uuTienToiThieu: 1 };
    const cap = daCapPhaiCo(dl, o.phaiCo);
    return cap.length ? { uuTien: new Set(cap), uuTienToiThieu: 1 } : null;
  }
  if (o.nhom) {
    const s = new Set(dl.da.filter(locNhom(o.nhom)).map((d) => d.slug));
    return { uuTien: s, uuTienToiThieu: Math.max(0, NGHI_VAN_NHOM_TOI_THIEU - (s.has(daChon.slug) ? 1 : 0)) };
  }
  if (o.mo) {
    const s = new Set(dl.da.filter(locMo(o.mo.slug)).map((d) => d.slug));
    return { uuTien: s, uuTienToiThieu: NGHI_VAN_MO_TOI_THIEU - (s.has(daChon.slug) ? 1 : 0) };
  }
  return null;
}

// ---------- Ca tập (V15, review B-3) ----------
/** Ca tập chỉ đo bằng khúc xạ kế và kính phân cực. */
export const CHI_DUNG_TAP: MaPhepDo[] = ['chietSuat', 'luongChiet', 'phanCuc'];
/**
 * v8 GD-6: đá đẳng hướng quen, chiết suất trong thang khúc xạ kế, có "đá sinh đôi" (boTap). Thạch anh (tím, vàng, hồng)
 * bỏ khỏi danh sách: trên dữ liệu v7 không hạt giống nào cho ca caTapDung (không có đá sinh đôi), chỉ tốn lượt thử.
 */
const DA_TAP = ['spinel', 'pyrope', 'hessonite'];
/**
 * Ca tập dạy đúng hai dụng cụ (v4 GD-2): khúc xạ kế loại mọi nghi vấn sai trừ một, nghi vấn còn lại khúc xạ kế không
 * tách được mà kính phân cực tách được. Nên doKho = 2 và cần cả hai dụng cụ.
 */
export function caTapDung(ca: CaBan, dc: DungCu): boolean {
  if (ca.doKho !== 2) return false;
  const sai = ca.nghiVan.filter((d) => d.slug !== ca.dapAn.slug);
  const kxk = phepDoGhiDuoc(ca, 'khuc-xa-ke', dc);
  const pc = phepDoGhiDuoc(ca, 'phan-cuc', dc);
  if (!kxk.length || !pc.length) return false;
  const con = sai.filter((d) => kxk.every((m) => khopQuanSat(d, m, ca.quanSat, dc) !== false));
  return con.length === 1 && pc.some((m) => khopQuanSat(con[0], m, ca.quanSat, dc) === false);
}
/**
 * Mẫu tập: spinel hoặc garnet (DA_TAP), đá rời, 4 nghi vấn, cần đúng khúc xạ kế + kính phân cực (caTapDung), không có bước
 * nguồn gốc. Thử nhiều hạt giống; cùng hạt giống dựng lại đúng ca (caTuLuu).
 * v8 GD-6: `lan` = số lần đã mở ca tập (luu.ts đếm): bắt đầu từ DA_TAP[lan % n], nên mở lại thì gặp đá khác.
 */
export function mauTap(dl: DuLieuGame, rand: () => number = Math.random, lan = 0): CaBan | null {
  const coDuoc = DA_TAP.filter((s) => dl.da.some((d) => d.slug === s && coTheLamDapAn(d)));
  if (!coDuoc.length) return null;
  const k = ((Math.floor(Number.isFinite(lan) ? lan : 0) % coDuoc.length) + coDuoc.length) % coDuoc.length;
  const ds = [...coDuoc.slice(k), ...coDuoc.slice(0, k)];
  let du: CaBan | null = null;
  let duTot = -1;
  // v5: thử hết lượt của đá đầu danh sách rồi mới tới đá sau: chỉ ra đá sau khi đá đầu không dựng được.
  const moiDa = Math.ceil(3000 / ds.length);
  for (let i = 0; i < moiDa * ds.length; i++) {
    const h = goiHatGiong(hatGiongMoi(rand), { hinhThuc: 'roi', kho: false });
    const ca = taoCaBan(dl, undefined, { hatGiong: h, dapAn: ds[Math.floor(i / moiDa)], chiDung: CHI_DUNG_TAP, tap: true });
    if (!ca || ca.hinhThuc !== 'roi' || ca.nghiVan.length !== 4) continue;
    const tap: CaBan = { ...ca, tap: true };
    const dung = caTapDung(tap, dl.dungCu);
    if (dung && ca.dapAnNguonGoc === null) return tap;
    // Dự phòng khi dữ liệu đổi: ưu tiên ca cần đủ hai dụng cụ, rồi ca không có bước nguồn gốc.
    const diem = (dung ? 2 : 0) + (ca.dapAnNguonGoc === null ? 1 : 0);
    if (diem > duTot) { du = tap; duTot = diem; }
  }
  return du;
}

// ---------- Lưu ca đang chơi (V15, luu.ts CaDangLuu.ca) ----------
/** l: chỉ số câu lai lịch (đã tránh câu của mẫu trước, hạt giống một mình không dựng lại được). */
/** pc, nh (v8): đá phải có, nhóm của ca luyện. */
type CaLuu = { h: number; da: string; nv: string[]; tap?: 1; n?: NguonGoc; l?: number; mo?: string; pc?: string; nh?: string };
/** Chỉ lưu hạt giống, đáp án và slug nghi vấn (không lưu object đá); null nếu ca không có hạt giống. */
export function caThanhLuu(ca: CaBan): unknown {
  if (ca.hatGiong === undefined) return null;
  const x: CaLuu = { h: ca.hatGiong, da: ca.dapAn.slug, nv: ca.nghiVan.map((d) => d.slug) };
  if (ca.tap) x.tap = 1;
  if (ca.nguonEp) x.n = ca.nguonEp;
  const l = LAI_LICH[ca.hinhThuc].indexOf(ca.laiLich);
  if (l >= 0) x.l = l;
  if (ca.mo) x.mo = ca.mo.slug;
  if (ca.phaiCo) x.pc = ca.phaiCo;
  if (ca.nhomLuyen) x.nh = ca.nhomLuyen;
  return x;
}
/** Dựng lại ca từ bản lưu; null nếu bản lưu hỏng hoặc dữ liệu đã đổi (nghi vấn không còn như cũ). */
export function caTuLuu(dl: DuLieuGame, x: unknown): CaBan | null {
  if (!x || typeof x !== 'object') return null;
  const v = x as Partial<CaLuu>;
  if (typeof v.h !== 'number' || typeof v.da !== 'string' || !Array.isArray(v.nv)) return null;
  const mo = typeof v.mo === 'string' ? timMo(dl, v.mo) : null;
  const tc: TuyChonCaBan = {
    hatGiong: v.h, dapAn: v.da, ...(v.tap ? { chiDung: CHI_DUNG_TAP, tap: true } : {}), ...(typeof v.n === 'string' ? { nguonGoc: v.n } : {}),
    ...(typeof v.pc === 'string' ? { phaiCo: v.pc } : {}), ...(typeof v.nh === 'string' ? { nhom: v.nh } : {}),
  };
  const nv = v.nv;
  const dung = (c: CaBan | null) => !!c && c.dapAn.slug === v.da && c.nghiVan.map((d) => d.slug).join() === nv.join();
  // v7 GD-1: ca luyện mỏ dựng với mỏ (nghi vấn ưu tiên đá của mỏ); bản lưu trước v7 dựng không mỏ rồi gắn mỏ.
  let ca = mo ? taoCaBan(dl, undefined, { ...tc, mo }) : null;
  if (!dung(ca)) {
    const cu = taoCaBan(dl, undefined, tc);
    ca = cu && mo ? ganMo(cu, mo) : cu;
  }
  if (!ca || !dung(ca)) return null;
  const laiLich = typeof v.l === 'number' ? LAI_LICH[ca.hinhThuc][v.l] : undefined;
  const { daMe: _bo, ...goc } = ca;
  const ll = laiLich === undefined || mo ? ca : { ...goc, laiLich, ...(LAI_LICH_DA_ME.has(laiLich) ? { daMe: true } : {}) };
  return v.tap ? { ...ll, tap: true } : ll;
}

// ---------- Chọn mẫu cho ca trực (V15, review B-3, B-5) ----------
export type TuyChonChon = {
  /** Vị trí mẫu trong ca trực, 1–5. */
  viTri: number;
  kho?: boolean;
  /** Ép hình thức (thử ?hinh=). */
  hinhThuc?: HinhThuc;
  /** Ép đáp án (?dapan=, "Ca mới với đá này"). */
  dapAn?: string;
  nguonGoc?: NguonGoc;
  /** Luyện một nhóm: chỉ chọn đá thoả điều kiện. */
  loc?: (d: DaGame) => boolean;
  /** Không lặp: đá đã có trong ca trực (bắt buộc tránh). */
  tranh?: Set<string>;
  /** Đá vừa gặp gần đây (Sổ mẫu): tránh nếu còn đá khác. */
  tranhMem?: Set<string>;
  /** Trọng số chọn (luu.ts trongSoChon): ưu tiên đá chưa thẩm định, đã sai. Không có thì như nhau. */
  trongSo?: (slug: string) => number;
  /** Câu lai lịch của mẫu trước trong ca trực (ca.laiLich): mẫu này không ra cùng câu (v4 GD-5). */
  laiLichTruoc?: string;
  /**
   * v5 GD-9: số phép đo tối thiểu (doKho) cần đạt. Không truyền: mẫu 1–2 là 1, mẫu 3–5 là 2. Bậc 2 (luu.ts bacCaTruc)
   * truyền 2 cho mọi mẫu. Mẫu 1–2 đá rời vẫn giữ trần doKho <= 2. Không đạt sau mọi lần thử thì lấy ca gần nhất.
   */
  doKhoMin?: number;
  /**
   * v5 GD-10: ca luyện mỏ. Lai lịch thành câu bãi đãi của mỏ (ganMo); bộ lọc đá truyền ở `loc` (locMo). v7 GD-1: mỏ
   * truyền vào taoCaBan, ca cần >= NGHI_VAN_MO_TOI_THIEU nghi vấn thuộc mỏ (kể cả đáp án), không đạt thì thử hạt giống khác.
   */
  mo?: MoGame;
  /**
   * v8 GD-1: luyện một loại đá X ("Một loại đá" ở ô Luyện, ?da= từ Sổ mẫu). X luôn có trong nghi vấn; đáp án là X hoặc một
   * đá đi cặp (daCapPhaiCo), khoảng 50/50. Bỏ qua `dapAn`, `loc`. null khi X không có đá đi cặp hay không dựng được ca
   * đạt luật: bên gọi chạy chế độ luyện (không điểm, không ca trực).
   */
  phaiCo?: string;
  /**
   * v8 GD-2: luyện một nhóm (slug). Đáp án lấy trong daLuyenNhom, mỗi ca >= NGHI_VAN_NHOM_TOI_THIEU nghi vấn thuộc nhóm.
   * null khi nhóm không luyện được (luyenNhomDuoc) hay không dựng được ca đạt luật.
   */
  nhom?: string;
};
/** v5 GD-9: doKho tối thiểu mặc định theo vị trí mẫu trong ca trực. */
export const doKhoMinMacDinh = (viTri: number) => (viTri >= 3 ? 2 : 1);
/**
 * v7 GD-2: mẫu 5 (ca khó, +50) nhắm doKho >= 3 để khác mẫu 3–4. Thử tối đa DA_THU_MAU_5 đá (mỗi đá 12 hạt giống); đá
 * không đạt bị bỏ qua, nên lượt chọn tự nghiêng về đá làm được ca khó cần 3 phép đo. Hết lượt thì nhận ca khó doKho 2.
 */
export const MAU_5_NHAM = 3;
export const DA_THU_MAU_5 = 3;
const chonTrongSo = (ds: DaGame[], w: ((s: string) => number) | undefined, rand: () => number): DaGame => {
  const tw = ds.map((d) => Math.max(0, w ? w(d.slug) : 1) || 0);
  const tong = tw.reduce((x, y) => x + y, 0);
  if (!(tong > 0)) return ds[Math.floor(rand() * ds.length)];
  let r = rand() * tong;
  for (let i = 0; i < ds.length; i++) if ((r -= tw[i]) < 0) return ds[i];
  return ds[ds.length - 1];
};
/**
 * Chọn đáp án (ngẫu nhiên có trọng số) rồi sinh ca bằng hạt giống mới. Theo vị trí trong ca trực: mẫu 1–2 đá rời và giải
 * được với ≤ 2 phép đo; mẫu 3–4 hình thức ngẫu nhiên (thô, gắn nhẫn được) và cần ≥ 2 phép đo; mẫu 5 ca khó (nghi vấn từ
 * deNham), cần ≥ 2 phép đo (v5 GD-9), nhắm ≥ 3 (v7 GD-2).
 */
export function chonCaTruc(dl: DuLieuGame, rand: () => number = Math.random, o: TuyChonChon): CaBan | null {
  const ngoai = (s?: Set<string>) => (d: DaGame) => !s?.has(d.slug);
  const tranhLap = (ds: DaGame[]) => {
    const p1 = ds.filter(ngoai(o.tranh)).filter(ngoai(o.tranhMem));
    const p2 = ds.filter(ngoai(o.tranh));
    return p1.length ? p1 : p2.length ? p2 : ds;
  };
  if (o.phaiCo) {
    // v8 GD-1: bên đáp án chọn trước theo rand (X hay đá đi cặp); bên đó không dựng được thì thử bên kia, rồi null.
    const x = dl.da.find((d) => d.slug === o.phaiCo && coTheLamDapAn(d));
    const cap = x ? daCapPhaiCo(dl, x.slug) : [];
    if (!x || !cap.length) return null;
    const benX = [x];
    const benCap = tranhLap(dl.da.filter((d) => cap.includes(d.slug)));
    const { dapAn: _a, loc: _l, nhom: _n, ...con } = o;
    const thu = rand() < 0.5 ? [benX, benCap] : [benCap, benX];
    for (const ds of thu) {
      const ca = chonTrongPool(dl, rand, con, ds, (c) => datPhaiCo(dl, c, x.slug, cap));
      if (ca) return ca;
    }
    return null;
  }
  if (o.nhom) {
    const duoc = new Set(daLuyenNhom(dl, o.nhom));
    if (duoc.size < DA_TOI_THIEU_NHOM) return null;
    const { dapAn: _a, ...con } = o;
    const ds = tranhLap(dl.da.filter((d) => duoc.has(d.slug)).filter(o.loc ?? (() => true)));
    return chonTrongPool(dl, rand, con, ds, (c) => soNghiVanNhom(c, o.nhom!) >= NGHI_VAN_NHOM_TOI_THIEU);
  }
  const pool = o.dapAn ? dl.da.filter((d) => d.slug === o.dapAn) : tranhLap(dl.da.filter(coTheLamDapAn).filter(o.loc ?? (() => true)));
  return chonTrongPool(dl, rand, o, pool);
}
/**
 * Vòng chọn của chonCaTruc trên một tập đáp án. `batBuoc` (v8 GD-1, GD-2): luật ca luyện phải đạt; không đạt sau mọi lần
 * thử thì null thay vì nhận ca gần nhất.
 */
function chonTrongPool(dl: DuLieuGame, rand: () => number, o: TuyChonChon, pool0: DaGame[], batBuoc?: (ca: CaBan) => boolean): CaBan | null {
  let pool = pool0;
  const kho = !!o.kho || o.viTri >= 5;
  const roi = o.viTri <= 2 && !o.hinhThuc;
  const min = Math.max(o.doKhoMin ?? 0, doKhoMinMacDinh(o.viTri));
  const max = roi ? 2 : Infinity;
  // v7 GD-2: mẫu 5 (ca khó) nhắm doKho >= MAU_5_NHAM cho DA_THU_MAU_5 đá đầu; không đá nào đạt thì nhận ca khó doKho 2.
  const nham = o.viTri >= 5 ? MAU_5_NHAM : 0;
  // Độ lệch khỏi điều kiện (nhỏ hơn là gần hơn): thiếu ca khó hay thiếu nghi vấn thuộc mỏ (v7 GD-1) trước, rồi khoảng
  // cách tới [min, max], rồi thiếu mức nhắm của mẫu 5, rồi doKho thấp (mẫu 5: doKho cao).
  const lech = (ca: CaBan): [number, number, number, number] => [
    (kho && !ca.kho ? 1 : 0) + (o.mo && soNghiVanMo(ca, o.mo.slug) < NGHI_VAN_MO_TOI_THIEU ? 1 : 0) + (batBuoc && !batBuoc(ca) ? 1 : 0),
    Math.max(0, min - ca.doKho) + Math.max(0, ca.doKho - max),
    Math.max(0, nham - ca.doKho),
    nham ? -ca.doKho : ca.doKho,
  ];
  const hon = (a: CaBan, b: CaBan) => {
    const x = lech(a), y = lech(b);
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || x[3] - y[3];
  };
  let du: CaBan | null = null;
  for (let lanDa = 0; lanDa < 8 && pool.length; lanDa++) {
    const da = chonTrongSo(pool, o.trongSo, rand);
    for (let lan = 0; lan < 12; lan++) {
      const hinh = o.hinhThuc ?? (roi ? 'roi' : chonHinhThuc(rand));
      const ca = taoCaBan(dl, undefined, {
        hatGiong: goiHatGiong(hatGiongMoi(rand), { hinhThuc: hinh, kho }), dapAn: da.slug, nguonGoc: o.nguonGoc,
        laiLichTruoc: o.laiLichTruoc, ...(o.mo ? { mo: o.mo } : {}), ...(o.phaiCo ? { phaiCo: o.phaiCo } : {}),
        ...(o.nhom ? { nhom: o.nhom } : {}),
      });
      if (!ca) continue;
      const l = lech(ca);
      if (l[0] === 0 && l[1] === 0 && (l[2] === 0 || lanDa >= DA_THU_MAU_5)) return ca;
      if (!du || hon(ca, du) < 0) du = ca;
    }
    // Mẫu 5 đã thử đủ DA_THU_MAU_5 đá mà chưa đạt mức nhắm: nhận ca tốt nhất đã có nếu nó đạt điều kiện cũ.
    if (nham && lanDa + 1 >= DA_THU_MAU_5 && du) {
      const l = lech(du);
      if (l[0] === 0 && l[1] === 0) return du;
    }
    // Đá này không cho ca đạt điều kiện sau 12 hạt giống: thử đá khác (v5 GD-9; trước đây nhận ca gần nhất của đá đầu).
    pool = pool.filter((d) => d !== da);
  }
  return du && batBuoc && !batBuoc(du) ? null : du;
}

// ---------- Điểm (V15, chốt bằng scripts/game/mo-phong-ban.mts) ----------
/** Số lần chọn sai tối đa trước khi trả mẫu. */
export const SAI_TOI_DA = 2;
export const DIEM = { LAN_1: 100, LAN_2: 40, KHO: 50 } as const;
/** Điểm loài của một mẫu đã đúng sau doanSai lần chọn sai (chưa tính nguồn gốc). Không có thưởng chuỗi (review B-5). */
export const diemLoai = (doanSai: number, kho: boolean) =>
  (doanSai === 0 ? DIEM.LAN_1 : doanSai === 1 ? DIEM.LAN_2 : 0) + (kho && doanSai < SAI_TOI_DA ? DIEM.KHO : 0);

/** Số phép đo ít nhất (trong danh sách ghi được) để loại hết nghi vấn sai theo giá trị đo thật trên mẫu. */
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
  return phepDoCua(ma, dc).filter((p) => (!ca.tap || CHI_DUNG_TAP.includes(p)) && cauSoNgan(ca.dapAn, p, ca.quanSat, dc) !== '');
}

export const tenPhepDo = (dc: DungCu, ma: MaPhepDo) => cacPhepDo(dc).find((p) => p.ma === ma)?.ten ?? ma;

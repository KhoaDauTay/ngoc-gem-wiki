// Logic bàn thẩm định (Phiên bản 12, docs/phien-ban/v12.md): hình thức mẫu, dụng cụ trên giá, quan sát của một ca.
// Cơ chế theo thiết kế game "Nhà Thẩm Định" của chủ dự án: đo miễn phí, không giới hạn lượt; hình thức mẫu
// (rời, thô, gắn nhẫn) quyết định dụng cụ nào áp được, và từ chối luôn có lý do; nghi vấn bị loại theo
// GIÁ TRỊ đo được trên mẫu (lấy ngẫu nhiên trong khoảng số của bài), không theo cả khoảng.
// Thuần TS: không DOM, không three.js, dùng được trong script kiểm.
import { soViet } from './doc-thong-so.ts';
import { cacPhepDo, taoCa, type Ca, type DaGame, type DuLieuGame, type DungCu, type MaPhepDo } from './kiem-dinh.ts';
import type { Doan, GiaTriSo } from './doc-thong-so.ts';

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
  { ma: 'uv', ten: 'Đèn UV', bai: '/chu-de/kiem-dinh-5-quang-pho-va-uv/', cachDung: 'Bật đèn trong phòng tối: đá trơ hay phát quang.', thaoTac: 'Đèn UV: treo trên đá, bật đèn thì phòng tắt sáng' },
];

/** Phép đo (của kiem-dinh.ts) mà mỗi dụng cụ ghi được. Thử độ cứng không có trên bàn: không cào đá đã mài. */
export const phepDoCua = (ma: MaDungCu, dc: DungCu): MaPhepDo[] =>
  ma === 'kinh-lup' ? ['catKhai', 'baoThe']
    : ma === 'khuc-xa-ke' ? ['chietSuat', 'luongChiet']
    : ma === 'phan-cuc' ? ['phanCuc']
    : ma === 'luong-sac' ? ['daSac']
    : ma === 'uv' ? ['phatQuang']
    : dc.chatLong.danhSach.map((_, i) => `chatLong-${i}` as MaPhepDo);

/** Lý do dụng cụ không áp được lên mẫu, theo hình thức (từ chối trong thế giới game, không tắt im lặng). */
const TU_CHOI: Partial<Record<HinhThuc, Partial<Record<MaDungCu, string>>>> = {
  tho: { 'khuc-xa-ke': 'Đá thô chưa có mặt phẳng đánh bóng, không áp sát được lên mặt kính khúc xạ kế.' },
  'gan-lo': { 'chat-long': 'Kim loại của ổ nhẫn làm sai phép thử tỷ trọng: phải tháo đá ra mới thả vào chất lỏng.' },
  'gan-che': {
    'khuc-xa-ke': 'Chấu giữ đá che mất mặt bàn, không áp được mặt phẳng nào lên kính.',
    'chat-long': 'Kim loại của ổ nhẫn làm sai phép thử tỷ trọng: phải tháo đá ra mới thả vào chất lỏng.',
  },
};
export const lyDoTuChoi = (h: HinhThuc, ma: MaDungCu) => TU_CHOI[h]?.[ma] ?? null;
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
};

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
  };
}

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
  if (ma === 'daSac' || ma === 'phatQuang' || ma === 'catKhai') {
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
  if (ma === 'phatQuang') {
    const c = kd?.phatQuang?.chu;
    if (!qs.phatQuang) return c ? `Kết quả tuỳ mẫu, chưa dùng để loại.${trich(c)}` : 'Bài viết về mẫu này chưa ghi phát quang.';
    return (qs.phatQuang === 'tro' ? 'Mẫu trơ dưới đèn UV.' : 'Mẫu phát quang dưới đèn UV.') + trich(c);
  }
  if (ma === 'catKhai') {
    if (!qs.catKhai) return '';
    return qs.catKhai === 'ro' ? 'Thấy mặt cát khai phẳng, bắt sáng như gương.' : 'Không thấy mặt cát khai rõ.';
  }
  if (ma === 'baoThe') {
    const bt = kd?.baoThe ?? [];
    return bt.length ? `Bao thể: ${bt.join(' ')}` : 'Không thấy bao thể nào bài viết mô tả.';
  }
  return '';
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
  if (ma === 'catKhai') return kd?.catKhai ? `Cát khai: ${lopChu(kd.catKhai.lop)}` : null;
  return null;
}

// ---------- Hình ảnh bao thể (chỉ để vẽ, suy từ chữ của bài) ----------
export type KieuBaoThe = 'kim' | 'bot' | 'tinh-the' | 'van-tay' | 'van-cong' | 'vet-nut';
/** Từ khoá trong mục bao thể của bài → loại hình vẽ. Hình chỉ minh hoạ; dữ kiện là câu chữ ghi vào sổ. */
export function kieuBaoThe(chu: string[]): KieuBaoThe[] {
  const s = chu.join(' ').toLocaleLowerCase('vi');
  const ds: KieuBaoThe[] = [];
  if (/kim|tơ|sợi|rutil/u.test(s)) ds.push('kim');
  if (/bọt|bong bóng|khí/u.test(s)) ds.push('bot');
  if (/tinh thể|khoáng vật|hạt/u.test(s)) ds.push('tinh-the');
  if (/vân tay|lông vũ|vết lành|màng/u.test(s)) ds.push('van-tay');
  if (/vân cong|đường cong|vân tăng trưởng|dải màu/u.test(s)) ds.push('van-cong');
  if (/nứt|khe|rạn/u.test(s)) ds.push('vet-nut');
  return ds;
}

/** Màu phát quang nêu trong câu của bài (để tô vầng sáng); không nêu thì null (vẽ màu trung tính). */
export function mauPhatQuang(chu?: string): string | null {
  if (!chu) return null;
  const s = chu.toLocaleLowerCase('vi');
  const MAU: [RegExp, string][] = [
    [/đỏ/u, '#ff5a4a'], [/cam/u, '#ff9a3c'], [/vàng/u, '#ffe14d'], [/lục|xanh lá/u, '#6dff8a'],
    [/lam|xanh dương|xanh lam/u, '#6fb6ff'], [/tím/u, '#c08bff'], [/hồng/u, '#ff8fc8'], [/trắng/u, '#f4f7ff'],
  ];
  return MAU.find(([re]) => re.test(s))?.[1] ?? null;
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
export type CaBan = Ca & { hinhThuc: HinhThuc; quanSat: QuanSat; khachNoi: DaGame; gocCuaSo: number; laiLich: string; netDung: number };

const HINH_THUC_XAC_SUAT: [HinhThuc, number][] = [['roi', 0.5], ['tho', 0.2], ['gan-lo', 0.15], ['gan-che', 0.15]];
const chonHinhThuc = (rand: () => number): HinhThuc => {
  let r = rand();
  for (const [h, p] of HINH_THUC_XAC_SUAT) if ((r -= p) < 0) return h;
  return 'roi';
};

/** Sinh một ca: hình thức trước, rồi chọn nghi vấn chỉ tách được bằng dụng cụ áp được lên hình thức đó. */
export function taoCaBan(dl: DuLieuGame, rand: () => number = Math.random, tuyChon: { kho?: boolean; dapAn?: string; hinhThuc?: HinhThuc } = {}): CaBan | null {
  const thu: HinhThuc[] = [tuyChon.hinhThuc ?? chonHinhThuc(rand), 'roi'];
  for (const h of thu) {
    const cho = phepDoDuocDung(h, dl.dungCu);
    // Ít nhất hai nghi vấn sai cùng nhóm màu với mẫu: màu của viên đá trên bàn không được tự nói ra đáp án.
    const tc = { kho: tuyChon.kho, cho, mauToiThieu: 2 };
    const ca = (tuyChon.dapAn && (taoCa(dl, rand, tuyChon.dapAn, tc) || taoCa(dl, rand, tuyChon.dapAn, { cho })))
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
    return {
      ...ca, hinhThuc: h, quanSat, khachNoi, gocCuaSo: 30 + Math.floor(rand() * 120),
      laiLich: ll[Math.floor(rand() * ll.length)],
      // Độ nét đúng của kính lúp (0–100) khác nhau mỗi mẫu, xa vị trí ban đầu của núm (0).
      netDung: 30 + Math.floor(rand() * 60),
    };
  }
  return null;
}

/** Các phép đo một dụng cụ thực sự ghi được trên mẫu này (bỏ phép bài không ghi gì). */
export function phepDoGhiDuoc(ca: CaBan, ma: MaDungCu, dc: DungCu): MaPhepDo[] {
  return phepDoCua(ma, dc).filter((p) => cauSo(ca.dapAn, p, ca.quanSat, dc) !== '');
}

export const tenPhepDo = (dc: DungCu, ma: MaPhepDo) => cacPhepDo(dc).find((p) => p.ma === ma)?.ten ?? ma;

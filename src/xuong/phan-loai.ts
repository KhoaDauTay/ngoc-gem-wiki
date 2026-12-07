// Bàn phân loại của Xưởng (docs/lab/ke-hoach.md mục 2.1): dựng các khay có nhãn cho một đá từ dữ liệu game.
// Thuần TS, không import three.js, chạy được trong Node. Không có số liệu riêng: mọi câu là chữ bài
// (DaGame.nguonGoc, deNham, thongSo, kiemDinh, quangPho); bài không ghi thì ô ghi "Bài không ghi".
// Không chấm, không đáp án: hàm chỉ trả điều bài ghi cho cặp dụng cụ × mẫu.
import { laDaGhep, type BienThe, type DaGame, type DungCuDauHieu } from '../game/kiem-dinh.ts';
import type { QuangPhoBai } from '../game/doc-xuong.ts';
import type { MaXuong } from './hop-dong.ts';

export type MaKhay = 'tu-nhien' | 'tong-hop' | 'mo-phong' | 'ghep' | 'xu-ly';
/** Hàng của bảng "dụng cụ × nhóm": dụng cụ Xưởng mà bài có câu để đọc. */
export type HangDungCu = Extract<MaXuong, 'kinh-lup' | 'khuc-xa-ke' | 'phan-cuc' | 'luong-sac' | 'chat-long' | 'uv' | 'quang-pho'>;
/**
 * thay: bài ghi điều thấy được; lab: bài ghi cần phòng lab (D+); chua-phat-hien: bài ghi chưa phát hiện được (ND);
 * khong-ghi: bài không ghi gì cho dụng cụ này (không suy ra "không thấy"); khong-dung: bài ghi không dùng dụng cụ này cho đá.
 */
export type KieuO = 'thay' | 'lab' | 'chua-phat-hien' | 'khong-ghi' | 'khong-dung';
export type KetQuaO = {
  kieu: KieuO;
  /** Câu bài, nguyên văn (đã bỏ ngoặc nguồn ở bộ trích của game). */
  cau: string[];
  /** Mẫu này bài còn ghi kèm câu cần lab (hiện thêm một dòng nhỏ khi kieu = 'thay'). */
  kemLab?: string[];
};
export type MauKhay = {
  /** Duy nhất trong một đá: 'tu-nhien', id biến thể, 'dn:<i>'. */
  id: string;
  ten: string;
  khay: MaKhay;
  /** Đá để vẽ icon và mở dụng cụ trong Xưởng (đá mô phỏng có trang riêng thì là đá đó). */
  slugDa: string;
  /** Link tới đoạn bài ghi mẫu này. */
  href: string;
  /** Mẫu là một đá khác có trang (mô phỏng có daKhop): mở dụng cụ với ?da=<đá đó>&so=<đá chính>. */
  laDaKhac: boolean;
  ketQua: Record<HangDungCu, KetQuaO>;
};
export type KhayBan = { ma: MaKhay; ten: string; laGi: string; bai: { ten: string; href: string }; mau: MauKhay[] };

export const HANG: { ma: HangDungCu; ten: string }[] = [
  { ma: 'kinh-lup', ten: 'Kính lúp 10×' },
  { ma: 'khuc-xa-ke', ten: 'Khúc xạ kế' },
  { ma: 'phan-cuc', ten: 'Kính phân cực' },
  { ma: 'luong-sac', ten: 'Kính lưỡng sắc' },
  { ma: 'chat-long', ten: 'Chất lỏng nặng' },
  { ma: 'uv', ten: 'Đèn UV' },
  { ma: 'quang-pho', ten: 'Kính quang phổ' },
];
export const TEN_HANG = new Map(HANG.map((h) => [h.ma, h.ten])) as ReadonlyMap<HangDungCu, string>;
export const laHang = (s: string): s is HangDungCu => TEN_HANG.has(s as HangDungCu);

const bai = (slug: string, ten: string, neo = '') => ({ ten, href: `/chu-de/${slug}/${neo}` });
/** Nhãn khay và câu "là gì" theo bảng "Ba câu hỏi tách năm nhóm" của bài phan-loai-da-quy. */
export const KHAY: Record<MaKhay, Omit<KhayBan, 'mau'>> = {
  'tu-nhien': { ma: 'tu-nhien', ten: 'Tự nhiên', laGi: 'Khai thác từ mỏ, chỉ cắt mài', bai: bai('phan-loai-da-quy', 'Phân loại đá quý', '#tu-nhien') },
  'tong-hop': { ma: 'tong-hop', ten: 'Tổng hợp', laGi: 'Cùng khoáng vật, người làm ra', bai: bai('phuong-phap-tong-hop-da-quy', 'Phương pháp tổng hợp đá quý') },
  'mo-phong': { ma: 'mo-phong', ten: 'Mô phỏng', laGi: 'Khoáng vật khác, chỉ trông giống', bai: bai('da-mo-phong', 'Đá mô phỏng') },
  ghep: { ma: 'ghep', ten: 'Ghép', laGi: 'Hai, ba lớp dán hoặc nung dính', bai: bai('da-ghep', 'Đá ghép') },
  'xu-ly': { ma: 'xu-ly', ten: 'Đã xử lý', laGi: 'Đá tự nhiên bị can thiệp ngoài cắt mài', bai: bai('cac-phuong-phap-xu-ly', 'Các phương pháp xử lý') },
};
export const THU_TU_KHAY: MaKhay[] = ['tu-nhien', 'tong-hop', 'mo-phong', 'ghep', 'xu-ly'];

/** Chữ cho ô theo kiểu (D+ / ND của bài hiện bằng chữ, không in mã). */
export const CHU_KIEU: Record<Exclude<KieuO, 'thay'>, string> = {
  lab: 'Cần phòng lab',
  'chua-phat-hien': 'Chưa phát hiện được',
  'khong-ghi': 'Bài không ghi dấu hiệu thấy bằng dụng cụ này',
  'khong-dung': 'Bài viết không dùng dụng cụ này cho đá này',
};

// ---------- Đọc câu ----------
const AN_TEN = '(ẩn tên)'; // trùng AN_TEN của bang-kiem-dinh.ts; không import để khỏi kéo cả bộ trích vào bundle
const tachCau = (s: string) => s.split(/(?<=[.!?])\s+(?=\p{Lu}|")/u).map((x) => x.trim()).filter(Boolean);
const moTen = (s: string, ten: string) => s.split(AN_TEN).join(ten);

const RE_LAB = /phòng lab|phòng giám định|phòng thí nghiệm|giấy giám định|FTIR|hồng ngoại|Raman|DiamondView|EDXRF|LA-ICP|SIMS|phổ học/iu;
/** Câu bài nhắc tới dụng cụ nào (chỉ dùng cho chữ deNham và câu lab, nơi bộ trích của game không xếp sẵn). */
const RE_HANG: Record<HangDungCu, RegExp> = {
  'kinh-lup': /kính lúp|ngâm đá|phóng đại|hiển vi|bao thể|bọt khí|vân tăng trưởng|vân cong|loé màu|nhìn ngang|đường ghép|mặt ghép|cạnh giác|hoa văn|bằng mắt|tàn dư/iu,
  'khuc-xa-ke': /chiết suất|khúc xạ|lưỡng chiết|chấm mực/iu,
  'phan-cuc': /phân cực|đẳng hướng|dị hướng|đơn chiết|giữ tối/iu,
  'luong-sac': /đa sắc|lưỡng sắc/iu,
  'chat-long': /tỷ trọng|chất lỏng|nặng tay|nặng gần|chìm|nổi trong/iu,
  uv: /(?<!\p{L})UV(?!\p{L})|phát quang|lân quang/u,
  'quang-pho': /quang phổ|vạch hấp thụ|\d\s?nm(?!\p{L})/iu,
};
const DC_HANG: Record<DungCuDauHieu, HangDungCu> = {
  kinhLup: 'kinh-lup', khucXa: 'khuc-xa-ke', phanCuc: 'phan-cuc', chatLong: 'chat-long', uv: 'uv',
};

const oTrong = (): KetQuaO => ({ kieu: 'khong-ghi', cau: [] });
const theoHang = (f: (h: HangDungCu) => KetQuaO) =>
  Object.fromEntries(HANG.map((h) => [h.ma, f(h.ma)])) as Record<HangDungCu, KetQuaO>;

/** Điều bài ghi về chính đá x cho từng dụng cụ (khay tự nhiên, và đá mô phỏng có trang riêng). */
export function ketQuaDa(x: DaGame, h: HangDungCu, khongDungPhanCuc: readonly string[] = []): KetQuaO {
  const kd = x.kiemDinh;
  const co = (cau: (string | null | undefined)[]): KetQuaO => {
    const c = cau.filter((s): s is string => !!s && !!s.trim()).map((s) => moTen(s, x.ten));
    return c.length ? { kieu: 'thay', cau: c } : oTrong();
  };
  switch (h) {
    case 'kinh-lup':
      return co((kd?.baoTheGoc ?? kd?.baoThe ?? []).slice(0, 3));
    case 'khuc-xa-ke': {
      const n = x.thongSo.chietSuat?.goc;
      const b = kd?.luongChiet?.goc;
      return co([n ? `Chiết suất: ${n}.${b ? ` Lưỡng chiết: ${b}.` : ''}` : null]);
    }
    case 'phan-cuc':
      if (khongDungPhanCuc.includes(x.slug)) return { kieu: 'khong-dung', cau: [] };
      if (!x.dangHuong) return oTrong();
      return co([
        `${x.dangHuong === 'dang-huong' ? 'Đẳng hướng' : 'Dị hướng'}${
          x.phanCucDiThuong ? `, bài ghi có tắt sáng dị thường${x.phanCucDiThuong.yeu ? ' (yếu)' : ''}` : ''}.`,
      ]);
    case 'luong-sac':
      return co([kd?.daSac?.chu && `Đa sắc: ${kd.daSac.chu}`]);
    case 'chat-long': {
      const t = x.thongSo.tyTrong?.goc;
      return co([t ? `Tỷ trọng: ${t}.` : null]);
    }
    case 'uv': {
      const rieng = [kd?.phatQuangDai?.chu && `Sóng dài: ${kd.phatQuangDai.chu}`, kd?.phatQuangNgan?.chu && `Sóng ngắn: ${kd.phatQuangNgan.chu}`];
      return co(rieng.some(Boolean) ? rieng : [kd?.phatQuang?.chu && `Phát quang: ${kd.phatQuang.chu}`]);
    }
    case 'quang-pho': {
      const qp = (x as DaGame & { quangPho?: QuangPhoBai | null }).quangPho;
      return co((qp?.hang ?? []).map((r) =>
        (r.dieuKien && !r.chu.toLocaleLowerCase('vi').includes(r.dieuKien.toLocaleLowerCase('vi')) ? `${r.dieuKien}: ${r.chu}` : r.chu)));
    }
  }
}

/** Biến thể tổng hợp / xử lý / ghép: câu bộ trích của game đã xếp theo dụng cụ; lưỡng sắc, quang phổ dò theo chữ. */
function ketQuaBienThe(b: BienThe, h: HangDungCu): KetQuaO {
  const cau = b.dauHieu.filter((d) => DC_HANG[d.dungCu] === h).map((d) => d.chuGoc);
  // Kính lúp, lưỡng sắc, quang phổ: câu bộ trích xếp sang dụng cụ khác mà có nhắc dấu hiệu của dụng cụ này.
  const doTheoChu = h === 'kinh-lup' || h === 'luong-sac' || h === 'quang-pho';
  if (doTheoChu) for (const d of b.dauHieu) if (RE_HANG[h].test(d.chuGoc) && !cau.includes(d.chuGoc)) cau.push(d.chuGoc);
  // Câu lab có nhắc dấu hiệu nhìn được (vd. "vân tăng trưởng cong và chuỗi bọt khí"): hiện ở dụng cụ đó, kèm dòng cần lab.
  if (doTheoChu) for (const c of b.cauLab) if (RE_HANG[h].test(c) && !/^cần (phòng )?lab/iu.test(c) && !cau.includes(c)) cau.push(c);
  if (cau.length) return { kieu: 'thay', cau, ...(b.canLab && b.cauLab.length ? { kemLab: b.cauLab.filter((c) => !cau.includes(c)) } : {}) };
  if (b.khongPhatHien) return { kieu: 'chua-phat-hien', cau: b.cauLab };
  if (b.canLab) return { kieu: 'lab', cau: b.cauLab };
  return oTrong();
}

/** Mục deNham không thuộc nguonGoc (mô phỏng, ghép): câu cách phân biệt dò theo chữ; đá có trang thì thêm số đo của đá đó. */
function ketQuaDeNham(
  m: DaGame['deNham'][number], h: HangDungCu, theoSlug: ReadonlyMap<string, DaGame>, khongDungPhanCuc: readonly string[],
): KetQuaO {
  const cauDn = tachCau(m.cachPhanBiet ?? '');
  const lab = cauDn.filter((c) => RE_LAB.test(c));
  const cau = cauDn.filter((c) => !RE_LAB.test(c) && RE_HANG[h].test(c));
  for (const s of m.daKhop) {
    const x = theoSlug.get(s);
    if (!x) continue;
    const kq = ketQuaDa(x, h, khongDungPhanCuc);
    if (kq.kieu === 'thay') cau.push(...kq.cau.slice(0, h === 'kinh-lup' ? 1 : 3).map((c) => `${x.ten}: ${c}`));
  }
  if (cau.length) return { kieu: 'thay', cau };
  if (lab.length) return { kieu: 'lab', cau: lab };
  return oTrong();
}

const RE_GHEP = /(?<!\p{L})(?:ghép|doublet|triplet)(?!\p{L})/iu;
const NEO_TU: Record<BienThe['tu'], string> = { deNham: '#de-nham-voi', xuLy: '#xu-ly-hang-gia', nhanBiet: '#nhan-biet-kiem-dinh' };
/** Tên mẫu gọn: bỏ phần sau dấu ":" hoặc ";" của đoạn xuLy dài, viết hoa chữ đầu. */
function tenGon(s: string) {
  let t = s.split(/[;:]/)[0].trim();
  if (t.length > 70) t = `${t.slice(0, 68).replace(/\s+\S*$/, '')}…`;
  return t.charAt(0).toLocaleUpperCase('vi') + t.slice(1);
}

/**
 * Các khay có mẫu của đá d, theo thứ tự tự nhiên, tổng hợp, mô phỏng, ghép, đã xử lý. Khay không có mẫu thì bỏ.
 * - tổng hợp, đã xử lý: d.nguonGoc.bienThe (mọi biến thể, kể cả cần lab, không chỉ biến thể chơi được của bàn thẩm định);
 * - ghép: biến thể laDaGhep và mục deNham mang chữ ghép/doublet/triplet;
 * - mô phỏng: mục deNham còn lại, trừ mục bài ghi "cùng loài" (không phải khoáng vật khác).
 */
export function dungBan(d: DaGame, theoSlug: ReadonlyMap<string, DaGame>, khongDungPhanCuc: readonly string[] = []): KhayBan[] {
  const mau: MauKhay[] = [{
    id: 'tu-nhien', ten: `${d.ten} tự nhiên`, khay: 'tu-nhien', slugDa: d.slug, href: `/da/${d.slug}/#nhan-biet-kiem-dinh`, laDaKhac: false,
    ketQua: theoHang((h) => ketQuaDa(d, h, khongDungPhanCuc)),
  }];
  const bt = d.nguonGoc?.bienThe ?? [];
  const dnDaDung = new Set(bt.filter((b) => b.tu === 'deNham').map((b) => Number(b.id.split(':')[2])));
  for (const b of bt) {
    mau.push({
      id: b.id, ten: tenGon(b.ten), khay: laDaGhep(b) ? 'ghep' : b.loai, slugDa: d.slug,
      href: `/da/${d.slug}/${NEO_TU[b.tu]}`, laDaKhac: false, ketQua: theoHang((h) => ketQuaBienThe(b, h)),
    });
  }
  d.deNham.forEach((m, i) => {
    if (dnDaDung.has(i) || !m.cachPhanBiet) return;
    if (/cùng loài/iu.test(m.cachPhanBiet)) return;
    const ghep = RE_GHEP.test(m.ten);
    // Đá có trang: ưu tiên đá mà tên mục nhắc tới ("Tsavorite (garnet lục)…" → tsavorite).
    const dsKhac = m.daKhop.filter((s) => s !== d.slug && theoSlug.has(s));
    const thuong = m.ten.toLocaleLowerCase('vi');
    // Tên nhắc tới sớm nhất thắng: "Tsavorite (garnet lục)" → tsavorite, không phải garnet (tên chính của ngọc hồng lựu).
    const viTri = (s: string) => thuong.indexOf(theoSlug.get(s)!.ten.toLocaleLowerCase('vi'));
    const khac = dsKhac.filter((s) => viTri(s) >= 0).sort((x, y) => viTri(x) - viTri(y))[0] ?? dsKhac[0];
    mau.push({
      id: `dn:${i}`, ten: tenGon(m.ten), khay: ghep ? 'ghep' : 'mo-phong',
      slugDa: khac ?? d.slug, href: khac ? `/da/${khac}/` : `/da/${d.slug}/#de-nham-voi`, laDaKhac: !!khac,
      ketQua: theoHang((h) => ketQuaDeNham(m, h, theoSlug, khongDungPhanCuc)),
    });
  });
  return THU_TU_KHAY.map((k) => ({ ...KHAY[k], mau: mau.filter((x) => x.khay === k) })).filter((k) => k.mau.length > 0);
}

/**
 * Dụng cụ mà bài không ghi gì cho cả bàn: mọi mẫu của mọi khay đều 'khong-ghi'. Giá dụng cụ hiện mờ sẵn những
 * dụng cụ này (vẫn bấm được). Chỉ nói "bài chưa ghi", không suy ra dụng cụ nào tách được nhóm nào.
 */
export function hangKhongGhi(ban: readonly KhayBan[]): Set<HangDungCu> {
  const mau = ban.flatMap((k) => k.mau);
  return new Set(mau.length ? HANG.map((h) => h.ma).filter((h) => mau.every((m) => m.ketQua[h].kieu === 'khong-ghi')) : []);
}

/** Một dòng ngắn cho ô bảng và dòng Lịch sử. */
export function tomO(kq: KetQuaO, toiDa = 110): string {
  if (kq.kieu !== 'thay') return CHU_KIEU[kq.kieu];
  const c = kq.cau[0] ?? '';
  const t = c.length > toiDa ? `${c.slice(0, toiDa - 1).replace(/\s+\S*$/, '')}…` : c;
  return kq.cau.length > 1 ? `${t} Thêm ${kq.cau.length - 1} câu.` : t;
}

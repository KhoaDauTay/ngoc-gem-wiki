// Trích dữ liệu cho các dụng cụ "chữ" (đa sắc, đèn UV, cát khai, lưỡng chiết, bao thể) từ mục
// "## Nhận biết & kiểm định" trong thân bài đá. Chỉ đọc mục đó (thân bài còn có mục văn hoá, không đụng tới).
// Module thuần TS (không import astro:), dùng chung cho xuat-du-lieu.ts và script báo cáo.
//
// Hai lớp cho mỗi giá trị:
//   - `chu`: chữ hiển thị (đã bỏ thẻ Markdoc, bỏ phần trong ngoặc, che tên đá ở bước sau);
//   - `lop`: lớp thô để loại nghi vấn, CHỈ xếp theo danh sách từ đóng. Câu rào đón, hai nguồn mâu thuẫn
//     hay không khớp danh sách → `lop` = null: vẫn hiện cho người chơi đọc nhưng không loại nghi vấn nào.
import { docThongSo, type GiaTriSo } from './doc-thong-so.ts';
import type { BienThe, DauHieuNguonGoc, DungCuDauHieu, LoaiBienThe, SongUV } from './kiem-dinh.ts';
import { mauTuCum } from './mau-da-sac.ts';

export type LopDaSac = 'co' | 'khong';
export type LopUV = 'tro' | 'phat-quang';
export type LopCatKhai = 'ro' | 'khong-ro';
export type DacTinh<L extends string> = {
  /** Chữ gốc của bài (đã làm sạch), có thể nhiều cột: "Cột: giá trị". Chưa che tên. */
  chu: string;
  /** Tập lớp có thể quan sát; null = không xếp được, chỉ hiển thị. */
  lop: L[] | null;
};
export type BangKiemDinh = {
  daSac: DacTinh<LopDaSac> | null;
  phatQuang: DacTinh<LopUV> | null;
  /** Riêng từng sóng UV; null = bài không nói tới sóng đó. lop null = có nói nhưng không xếp được. */
  phatQuangDai: DacTinh<LopUV> | null;
  phatQuangNgan: DacTinh<LopUV> | null;
  catKhai: DacTinh<LopCatKhai> | null;
  luongChiet: GiaTriSo | null;
  /** Các gạch đầu dòng/đoạn của mục bao thể (chưa che tên). */
  baoThe: string[];
};

/**
 * Lấy mục "## Nhận biết…" (nhận cả tên cũ "Nhận biết & phân biệt" lẫn tên chuẩn "Nhận biết & kiểm định"),
 * tới tiêu đề ## kế tiếp. Mục này thường là ## cuối của thân bài, nên cắt thêm ở dòng "Bài gốc:" đầu dòng
 * (lời ghi nguồn fanpage, không thuộc bảng kiểm định).
 */
export function mucNhanBiet(than: string | undefined): string {
  if (!than) return '';
  const i = than.search(/^## Nhận biết/m);
  if (i < 0) return '';
  const sau = than.slice(i + 3);
  const j = sau.search(/^## |^Bài gốc:/m);
  return j < 0 ? sau : sau.slice(0, j);
}

/** Bỏ thẻ Markdoc, chữ đậm, link Markdown. */
export const lamSach = (s: string) =>
  s
    .normalize('NFC')
    .replace(/\{%[^%]*%\}/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Bỏ phần trong ngoặc (thường là nguồn hoặc tên loài, dễ lộ đáp án). */
export const boNgoac = (s: string) =>
  s.replace(/\s*\([^()]*\)/g, '').replace(/\s+([,;.])/g, '$1').replace(/\s+/g, ' ').trim();

type Hang = { nhan: string; o: { cot: string; chu: string }[] };

const tachO = (dong: string) => {
  const t = dong.trim().replace(/^\|/, '').replace(/\|$/, '');
  return t.split('|').map((x) => lamSach(x));
};

/**
 * Đọc mọi hàng bảng trong mục. Cột được giữ: mọi cột giá trị, trừ cột mô tả đồ giả hay khoáng vật
 * khác (tiêu đề có "giả", "lazurit", "khoáng vật tạo màu").
 */
export function docHang(muc: string): Hang[] {
  const ds: Hang[] = [];
  const dong = muc.split('\n');
  let tieuDe: string[] | null = null;
  for (let i = 0; i < dong.length; i++) {
    const d = dong[i].trim();
    if (!d.startsWith('|')) {
      tieuDe = null;
      continue;
    }
    if (/^\|[\s|:-]+\|?$/.test(d)) continue; // hàng kẻ |---|
    const o = tachO(d);
    const keTiep = dong[i + 1]?.trim() ?? '';
    if (!tieuDe && /^\|[\s|:-]+\|?$/.test(keTiep)) {
      tieuDe = o;
      continue;
    }
    const cot = tieuDe ?? [];
    const giu = o.slice(1).flatMap((chu, k) => {
      const ten = cot[k + 1] ?? '';
      if (/giả|lazurit|khoáng vật tạo màu/iu.test(ten)) return [];
      return chu && chu !== '—' && chu !== '-' ? [{ cot: ten, chu }] : [];
    });
    if (o[0]) ds.push({ nhan: o[0], o: giu });
  }
  return ds;
}

/** Tách theo dấu ';' nằm ngoài ngoặc. */
function tachMenh(s: string): string[] {
  const kq: string[] = [];
  let cap = 0;
  let dau = 0;
  [...s].forEach((c, i) => {
    if (c === '(') cap++;
    else if (c === ')') cap = Math.max(0, cap - 1);
    else if (c === ';' && cap === 0) {
      kq.push(s.slice(dau, i));
      dau = i + 1;
    }
  });
  kq.push(s.slice(dau));
  return kq.map((x) => x.trim()).filter(Boolean);
}

const thuong = (s: string) => s.normalize('NFC').toLocaleLowerCase('vi');
const RAO_DON = /(^|[^\p{L}])(thường|có thể|tuỳ|tùy|đôi khi|khác nhau|gần như|một số|hiếm khi)($|[^\p{L}])/u;
const MAU = /(^|[^\p{L}])(đỏ|cam|vàng|lục|lam|tím|hồng|trắng|nâu|xanh|tía)($|[^\p{L}])/u;

/** Đa sắc: "Không"/"Không có" → không; mở đầu bằng mức độ hay số màu và không rào đón → có. */
export function lopDaSac(chu: string): LopDaSac[] | null {
  const t = thuong(boNgoac(chu)).replace(/[.\s]+$/, '');
  if (/^không( có)?$/u.test(t)) return ['khong'];
  // Cụm tả màu/cách nhìn, không phải lời rào đón: "gần như không màu", "mắt thường", "tia thường".
  const u = t.replace(/(gần như |gần )?không màu|mắt thường|tia thường/gu, '');
  if (!RAO_DON.test(u) && !/không/u.test(u) && /^(rất mạnh|mạnh|rõ|vừa|trung bình|yếu|ba màu|hai màu)/u.test(u)) return ['co'];
  return lopDaSacMenh(t);
}

// D1 (docs/3d/hinh-trong-dung-cu/nhan-dien.md): câu đa sắc bài ghi theo từng mệnh đề, có tiền tố loại mẫu ("Đá lam: …").
const TU_CUONG_DS = /^(rất mạnh|khá mạnh|mạnh|rõ|vừa|trung bình|rất yếu|yếu|ba màu|hai màu|hai sắc|ba sắc)(?!\p{L})/u;
/** Hai tên màu trở lên nối bằng "và", "/" hay dấu phẩy: "lam ánh tím và lam ánh lục", "vàng / lục". */
const HAI_MAU = new RegExp(String.raw`${MAU.source}[^;.]*?(?:\s+và\s+|\s*\/\s*|,\s*)[^;.]*?${MAU.source}`, 'u');
/** Mệnh đề nói có mẫu không đa sắc: "yếu hoặc không có", "gần như không", "phần lớn không có", "chưa thấy đa sắc". */
const KHONG_DS = /(?<!\p{L})(?:không có|gần như không|phần lớn không|hoặc không|chưa thấy)(?!\p{L})|(?<!\p{L})không$/u;
/**
 * Luật bổ sung khi câu không mở đầu bằng mức độ: tách mệnh đề (";", "."), bỏ tiền tố loại mẫu "X:" (X không có từ mức độ).
 * Mệnh đề mở đầu bằng mức độ (cả khoảng "Yếu đến mạnh tuỳ màu") hoặc nêu hai tên màu → có đa sắc. Có thêm mệnh đề
 * "không có / gần như không" → ['co','khong'] (tuỳ mẫu, vẫn đúng bài). Không có mệnh đề "có" → null như cũ.
 */
function lopDaSacMenh(t: string): LopDaSac[] | null {
  const sach = t.replace(/(gần như |gần )?không màu|mắt thường|tia (bất )?thường/gu, ' ');
  const menh = sach.split(/;|\.\s+/u).map((m) => m.replace(/[.,\s]+$/u, '').trim()).filter(Boolean);
  let co = false;
  let khong = false;
  for (const m0 of menh) {
    const m = m0.replace(/^[^:]{1,40}:\s*/u, (tien) => (TU_CUONG_DS.test(tien) ? tien : ''));
    if (KHONG_DS.test(m)) khong = true;
    const dau = m.replace(/\s+(?:hoặc|và)\s+không( có)?$/u, '');
    if (TU_CUONG_DS.test(dau) || HAI_MAU.test(dau)) co = true;
  }
  if (!co) return null;
  return khong ? ['co', 'khong'] : ['co'];
}
/** Đèn UV: chỉ giữ mệnh đề nói về UV (bỏ mệnh đề chỉ nói tia X). */
export function chuUV(chu: string): string {
  const menh = tachMenh(chu).flatMap((m) => m.split(/(?<=\.)\s+(?=\p{Lu})/u));
  return menh
    .filter((m) => !(/tia X/iu.test(m) && !/UV|cực tím/iu.test(m)))
    .map((m) => m.replace(/[.;\s]+$/u, ''))
    .join('; ')
    .trim();
}
export function lopUV(chuDaLoc: string): LopUV[] | null {
  // "cực tím" là tên tia, không phải màu "tím" (L-UV1: sugilite "Trơ với tia cực tím…" trước đây không xếp được).
  const t = thuong(boNgoac(chuDaLoc)).replace(/(tia )?cực tím/gu, 'uv').replace(/[.\s]+$/, '');
  if (!t) return null;
  if (RAO_DON.test(t)) return null;
  const menh = tachMenh(t);
  const tro = (m: string) => /^(trơ|không phát quang|không có|không)($|[^\p{L}])/u.test(m) && !MAU.test(m) && !/đến|hoặc/u.test(m);
  if (menh.every(tro)) return ['tro'];
  if (/trơ|không/u.test(t)) return null;
  if (menh.every((m) => MAU.test(m) || !/\p{L}/u.test(m)) || (MAU.test(menh[0]) && menh.slice(1).every((m) => !/trơ|không/u.test(m)))) {
    return ['phat-quang'];
  }
  return null;
}

/** Cát khai: lớp theo từ chỉ mức độ đầu tiên của từng mệnh đề; các mệnh đề phải cùng lớp. */
export function lopCatKhai(chu: string): LopCatKhai[] | null {
  const menh = tachMenh(thuong(chu))
    .flatMap((m) => m.split(/(?<=[.])\s+/u))
    .map((m) => m.replace(/[.]$/u, '').trim())
    .filter(Boolean)
    .map((m) => m.replace(/^[\p{L}&\s]+ ghi\s+/u, '')) // "GIA ghi không có…" → "không có…"
    .filter((m) => !/^(vết vỡ|có mặt tách|có thể tách|viên song tinh|tách)/u.test(m));
  if (!menh.length) return null;
  const lop = menh.map((m): LopCatKhai | null => {
    if (/(^|[^\p{L}])(gần như|tuỳ|tùy|thường)($|[^\p{L}])/u.test(m)) return null;
    const tu = m.match(/không hoàn toàn|không rõ|không có|^không(?=$|[^\p{L}])|rất kém|kém|yếu|vừa|hoàn toàn|hoàn hảo|tốt|rõ/u)?.[0];
    if (!tu) return null;
    if (/đến/u.test(m)) {
      // "Rõ đến hoàn toàn": hai đầu phải cùng lớp mạnh; "Yếu đến vừa" không xếp được.
      return /^(rõ|tốt|hoàn toàn) đến (hoàn toàn|hoàn hảo)/u.test(m) ? 'ro' : null;
    }
    if (tu === 'vừa') return null;
    return /^(hoàn toàn|hoàn hảo|tốt|rõ)$/u.test(tu) ? 'ro' : 'khong-ro';
  });
  if (lop.some((x) => x === null)) return null;
  return [...new Set(lop as LopCatKhai[])].length === 1 ? [lop[0] as LopCatKhai] : null;
}

/** Ghép giá trị nhiều cột thành một chuỗi hiển thị; lớp = hợp các cột, cột nào không xếp được thì cả hàng null. */
function gop<L extends string>(o: Hang['o'], xep: (chu: string) => L[] | null, sua: (chu: string) => string = (x) => x): DacTinh<L> | null {
  const cot = o.map((x) => ({ ...x, chu: sua(x.chu) })).filter((x) => x.chu);
  if (!cot.length) return null;
  const chu = cot.length === 1 ? cot[0].chu : cot.map((x) => `${x.cot || 'Cột khác'}: ${x.chu}`).join('. ');
  const lopTung = cot.map((x) => xep(x.chu));
  const lop = lopTung.some((l) => l === null) ? null : [...new Set(lopTung.flat() as L[])];
  return { chu, lop };
}

const timHang = (hang: Hang[], dk: RegExp) => hang.find((h) => dk.test(h.nhan) && h.o.length);

/**
 * Đọc lưỡng chiết, cách thận trọng: hợp MỌI số/khoảng số trong ô (kể cả số của nguồn thứ hai, "thường…",
 * "tuỳ mỏ"), bỏ số ≥ 0,3 (năm, chỉ số mặt {110}, góc). Ô mở đầu "Không"/"Không có" → thêm 0.
 * "Không đo được" → không dùng.
 */
const SO_TRONG_CHU = /(\d+(?:,\d+)?)(?:\s*[-–—−]\s*(\d+(?:,\d+)?))?/gu;
function docLuongChiet(h: Hang | undefined): GiaTriSo | null {
  if (!h) return null;
  const so: number[] = [];
  for (const x of h.o) {
    const t = x.chu.replace(/"[^"]*"|“[^”]*”/gu, '').replace(/\d+\.\d+/g, '').replace(/\{[^}]*\}/g, '');
    if (/không đo được/iu.test(t)) return null;
    if (/^(không( có)?|đẳng hướng)(?!\p{L})/iu.test(t) || /nhỏ hơn/iu.test(t)) so.push(0);
    for (const m of t.matchAll(SO_TRONG_CHU)) {
      const a = Number(m[1].replace(',', '.'));
      const b = m[2] ? Number(m[2].replace(',', '.')) : a;
      if (a >= 0.3 || b >= 0.3) continue;
      so.push(a, b);
    }
  }
  if (!so.length) return null;
  // Một khoảng bao mọi số (kể cả nguồn thứ hai, "thường…", "tới…"): rộng hơn thì chỉ loại ít hơn, không loại sai.
  const doan = [{ min: Math.min(...so), max: Math.max(...so) }];
  return { goc: h.o.map((x) => x.chu).join('; '), min: doan[0].min, max: doan[0].max, doan, co: [], ghiChu: [] };
}

/** Mục bao thể: tiêu đề ### có chữ "Bao thể" (không phải mục đá tổng hợp), lấy tối đa 3 gạch đầu dòng. */
function docBaoThe(muc: string, hang: Hang[]): string[] {
  const phan = muc.split(/^### /m).slice(1);
  for (const p of phan) {
    const [tieuDe, ...than] = p.split('\n');
    if (!/bao thể/iu.test(tieuDe) || /tổng hợp|xử lý|giả/iu.test(tieuDe)) continue;
    const dong = than.join('\n');
    const gach = dong.split('\n').filter((d) => /^\s*[-*] /.test(d)).map((d) => lamSach(d.replace(/^\s*[-*] /, '')));
    const coIch = (x: string) => x.length > 12 && !/không ghi bao thể|chưa (có|ghi)/iu.test(x);
    if (gach.length) return gach.filter(coIch).slice(0, 3);
    const doan = dong.split(/\n\s*\n/).map((d) => d.trim()).find((d) => d && !d.startsWith('{%') && !d.startsWith('!') && !d.startsWith('|'));
    if (doan && coIch(lamSach(doan))) return [lamSach(doan)];
  }
  const h = timHang(hang, /^bao thể/iu);
  return h ? [h.o.map((x) => x.chu).join('. ')] : [];
}

/** L-UV3: bài không có hàng bảng thì đọc gạch đầu dòng mở đầu bằng "Phát quang:" (không đọc đoạn văn tự do). */
function docGachPhatQuang(muc: string): Hang | undefined {
  for (const d of muc.split('\n')) {
    if (!/^\s*[-*] /.test(d)) continue;
    const m = lamSach(d.replace(/^\s*[-*] /, '')).match(/^Phát quang:\s*(.+)$/u);
    if (m) return { nhan: 'Phát quang', o: [{ cot: '', chu: m[1] }] };
  }
  return undefined;
}

// ---------- Đèn UV theo sóng (V14, F3) ----------
const RE_SONG_DAI = /sóng dài|(?:và|lẫn|hoặc|hơn)\s+(?:cả\s+)?(?:sóng\s+)?dài(?!\p{L})/u;
const RE_SONG_NGAN = /sóng ngắn|(?:và|lẫn|hoặc|hơn)\s+(?:cả\s+)?(?:sóng\s+)?ngắn(?!\p{L})/u;
const coSong = (t: string) => RE_SONG_DAI.test(t) || RE_SONG_NGAN.test(t);
/** Mệnh đề nói về một giống / một màu đá ("Đá lam: …", "đá đỏ …"): các giống được hợp lớp, không tính là trái nhau. */
const RE_GIONG = /^(?:đá|mẫu)\s+(?:lam|đỏ|vàng|lục|hồng|tím|trắng|cam|nâu|xanh)(?!\p{L})/u;
/** Rào đón thêm cho từng sóng: số đo trên một vài viên không đại diện cho loài. */
const RAO_SO_VIEN = /(^|[^\p{L}])(một viên|hai viên|ba viên|\d+ viên|viên \d|một mẫu)($|[^\p{L}])/u;
/** Cả ô rào đón: nguồn mâu thuẫn, hoặc ô chỉ tả một viên ("Viên 84,23 ct: …"). */
const RAO_CA_O = /khác nhau|không khớp|mâu thuẫn|^(?:viên|mẫu)\s[^:]*:/u;
/** Mệnh đề bỏ: chỉ nói tia X / lân quang / nhiệt phát quang; hoặc nói về chất lấp, đá xử lý, đồ giả (không phải đá tự nhiên). */
const boMenhSong = (t: string) =>
  (/tia x|lân quang|nhiệt phát quang/u.test(t) && !/uv|cực tím|sóng (?:dài|ngắn)/u.test(t))
  || /(^|[^\p{L}])(chất lấp|lấp|tẩm|nhuộm|ép|xử lý|tổng hợp|giả|polymer)($|[^\p{L}])/u.test(t);

/** Bỏ chữ chỉ sóng, tên tia, tiền tố giống/nguồn để còn lại phần kết quả cho lopUV. */
const boChuSong = (m: string) =>
  thuong(m)
    .replace(/(tia )?cực tím/gu, 'uv')
    .replace(/(?:(?:dưới|với|ở|trong)\s+)?(?:cả\s+)?(?:(?:đèn\s+)?uv\s+)?sóng\s+(?:dài|ngắn)(?:\s*(?:và|lẫn|hoặc|hơn)\s*(?:cả\s+)?(?:sóng\s+)?(?:dài|ngắn))?/gu, ' ')
    .replace(/(?:(?:dưới|với)\s+)?(?:đèn\s+)?uv(?!\p{L})/gu, ' ')
    .replace(/ở cả hai/gu, ' ')
    .replace(/^\s*(?:đá|mẫu)\s+(?:lam|đỏ|vàng|lục|hồng|tím|trắng|cam|nâu|xanh)\s*:?\s*/u, '')
    .replace(/^[^:]{1,40}:\s*/u, '')
    .replace(/^[\p{L}&\s]+ ghi\s+/u, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:.]+|[\s,;:.]+$/gu, '');

/** Tách ô thành mệnh đề: theo ';', theo dấu chấm trước chữ hoa, theo dấu phẩy khi cả hai phía đều nói tới sóng (hoặc giống đá). */
function chiaMenhSong(s: string): string[] {
  const kq: string[] = [];
  for (const m of tachMenh(s).flatMap((x) => x.split(/(?<=\.)\s+(?=\p{Lu})/u))) {
    const doan = m.split(/,\s*/u);
    let hien = doan[0];
    for (const d of doan.slice(1)) {
      const t = thuong(d);
      const moi = coSong(t) || RE_GIONG.test(t);
      if (moi && (coSong(thuong(hien)) || RE_GIONG.test(thuong(hien)))) {
        kq.push(hien);
        hien = d;
      } else hien = `${hien}, ${d}`;
    }
    kq.push(hien);
  }
  return kq.map((x) => x.replace(/[.;,\s]+$/u, '').trim()).filter(Boolean);
}

type KetSong = { lop: LopUV[] | null; chu: string };
/** Quy tắc a–e (báo cáo du-lieu-uv). undefined = ô không nói tới sóng đó. */
function tachSongCT(chuO: string): { dai: KetSong | undefined; ngan: KetSong | undefined } {
  const goc = boNgoac(chuO);
  const caO = RAO_CA_O.test(thuong(goc));
  type Gom = { co: boolean; nul: boolean; chung: Set<LopUV>; giong: Set<LopUV>; chu: string[] };
  const moi = (): Gom => ({ co: false, nul: false, chung: new Set(), giong: new Set(), chu: [] });
  const g = { dai: moi(), ngan: moi() };
  let chungNull = false;
  const chung = new Set<LopUV>();
  for (const m of chiaMenhSong(goc)) {
    const t = thuong(m);
    if (boMenhSong(t)) continue;
    const s = boChuSong(m);
    const lop = s && !RAO_SO_VIEN.test(s) ? lopUV(s) : null;
    const dai = RE_SONG_DAI.test(t);
    const ngan = RE_SONG_NGAN.test(t);
    if (!dai && !ngan) {
      // Mệnh đề không nêu sóng: không gán, nhưng nếu nêu kết quả (màu, trơ, rào đón) thì dùng để soát mâu thuẫn.
      const coKetQua = MAU.test(s) || /trơ|không/u.test(s) || RAO_DON.test(s) || RAO_SO_VIEN.test(s);
      if (coKetQua) {
        if (lop) lop.forEach((l) => chung.add(l));
        else chungNull = true;
      }
      continue;
    }
    const giong = RE_GIONG.test(t);
    for (const [k, co] of [['dai', dai], ['ngan', ngan]] as const) {
      if (!co) continue;
      const x = g[k];
      x.co = true;
      x.chu.push(m);
      if (!lop) x.nul = true;
      else lop.forEach((l) => (giong ? x.giong : x.chung).add(l));
    }
  }
  const ket = (x: Gom): KetSong | undefined => {
    if (!x.co) return undefined;
    const chu = x.chu.join('; ');
    // Hai mệnh đề (không phải hai giống) trái lớp → null.
    if (caO || x.nul || chungNull || x.chung.size > 1) return { lop: null, chu };
    const lop = [...new Set([...x.chung, ...x.giong])];
    return { lop: lop.length ? lop : null, chu };
  };
  const dai = ket(g.dai);
  const ngan = ket(g.ngan);
  // Mệnh đề chung trái với mọi sóng đã đọc → không tin sóng nào.
  const daDoc = new Set([...(dai?.lop ?? []), ...(ngan?.lop ?? [])]);
  if ([...chung].some((l) => !daDoc.has(l))) {
    return { dai: dai && { ...dai, lop: null }, ngan: ngan && { ...ngan, lop: null } };
  }
  return { dai, ngan };
}

/** undefined = mệnh đề không nói tới sóng đó; null = nói nhưng không xếp được. */
export function tachSongUV(chu: string): { dai: LopUV[] | null | undefined; ngan: LopUV[] | null | undefined } {
  const r = tachSongCT(chu);
  return { dai: r.dai ? r.dai.lop : undefined, ngan: r.ngan ? r.ngan.lop : undefined };
}

/** Nhiều cột: cột không nói gì về sóng thì sóng đó null (giống gop). */
function docSong(o: Hang['o'], song: 'dai' | 'ngan'): DacTinh<LopUV> | null {
  const cot = o.map((x) => ({ cot: x.cot, r: tachSongCT(x.chu)[song] }));
  const co = cot.filter((c) => c.r);
  if (!co.length) return null;
  const lop = cot.some((c) => !c.r || c.r.lop === null) ? null : [...new Set(co.flatMap((c) => c.r!.lop!))];
  const chu = o.length === 1 ? co[0].r!.chu : co.map((c) => `${c.cot || 'Cột khác'}: ${c.r!.chu}`).join('. ');
  return { chu, lop };
}

export function docBangKiemDinh(than: string | undefined): BangKiemDinh {
  const muc = mucNhanBiet(than);
  const hang = docHang(muc);
  const daSacH = timHang(hang, /đa sắc/iu);
  // L-UV2: nhận cả nhãn "Huỳnh quang"; L-UV3: không có hàng thì đọc gạch đầu dòng "Phát quang:".
  const uvH = timHang(hang, /^(phát quang|huỳnh quang)/iu) ?? docGachPhatQuang(muc);
  const catKhaiH = timHang(hang, /^cát khai/iu);
  const lcH = timHang(hang, /^lưỡng chiết/iu);
  const sach = (s: string) => boNgoac(s);
  return {
    daSac: daSacH ? gop(daSacH.o, lopDaSac, sach) : null,
    phatQuang: uvH ? gop(uvH.o, (c) => lopUV(c), (c) => sach(chuUV(c))) : null,
    phatQuangDai: uvH ? docSong(uvH.o, 'dai') : null,
    phatQuangNgan: uvH ? docSong(uvH.o, 'ngan') : null,
    catKhai: catKhaiH ? gop(catKhaiH.o, lopCatKhai, sach) : null,
    luongChiet: docLuongChiet(lcH),
    baoThe: docBaoThe(muc, hang),
  };
}

/** Số tán sắc đầu tiên trong chữ: "0,014", khoảng "0,017–0,020" hay hai hướng "0,039 và 0,046" → trung bình. */
const SO_TAN_SAC = /(?<![\d,])(0,\d{3})(?!\d)(?:\s*(?:[–—-]|và)\s*(0,\d{3})(?!\d))?/u;
function soTanSac(chu: string): number | null {
  const m = chu.match(SO_TAN_SAC);
  if (!m) return null;
  const a = Number(m[1].replace(',', '.'));
  const b = m[2] ? Number(m[2].replace(',', '.')) : a;
  const v = Math.round(((a + b) / 2) * 10000) / 10000;
  return v > 0 && v < 0.3 ? v : null;
}

/**
 * Tán sắc B–G đọc từ hàng "Tán sắc" của bảng "Nhận biết & kiểm định" (V15), hoặc dòng liệt kê
 * "- **Tán sắc:** 0,014." trong cùng mục (topaz, zircon viết dạng này). Lấy số đầu tiên (nguồn bài ghi trước);
 * khoảng hay hai hướng thì lấy trung bình. null = bài không ghi số (câu "Yếu", "thấp" không kèm số cũng null).
 */
export function tanSacTuBai(than: string | undefined): number | null {
  const muc = mucNhanBiet(than);
  if (!muc) return null;
  const h = docHang(muc).find((x) => /^Tán sắc/iu.test(x.nhan) && x.o.length);
  if (h) return soTanSac(h.o[0].chu);
  for (const dong of muc.split('\n')) {
    const d = lamSach(dong);
    const m = d.match(/^[-*]\s*Tán sắc\s*:\s*(.+)$/iu);
    if (m) return soTanSac(m[1]);
  }
  return null;
}

// ---------- Độ trong (v4 3D-Đ8) ----------
const DUC = '(?:mờ đục|đục)';
const BAN_TRONG = '(?:bán trong(?: suốt)?|khá trong|trong mờ)';
/** Câu khoảng độ trong của chính loài: "từ bán trong đến đục", "mờ đục đến khá trong", "bán trong suốt đến gần trong suốt". */
const RE_BAN_TRONG = new RegExp(
  String.raw`(?<!\p{L})(?:${DUC} đến ${BAN_TRONG}|${BAN_TRONG} đến (?:${DUC}|gần trong suốt|trong suốt))(?!\p{L})`,
  'u',
);
/**
 * Đá bài ghi "bán trong" (3D-Đ8: cabochon mép sáng, tâm đậm). Chỉ nhận câu nêu khoảng độ trong (một đầu đục, một
 * đầu bán trong/khá trong), vì câu lẻ "Grossular bán trong hay được mài cabochon", "Đá nên bán trong suốt", "bán trong
 * nước" nói về một loại riêng hay không nói về độ trong. Đọc cả thân bài lẫn mô tả ngắn. Không có câu thì false.
 */
export function banTrongTuBai(than: string | undefined, moTa?: string | null): boolean {
  const chu = thuong(lamSach(`${moTa ?? ''}\n${than ?? ''}`));
  return RE_BAN_TRONG.test(chu);
}

// ---------- Hiện tượng hiện bằng 3D (v5 3D-Đ12, Đ13) ----------

/**
 * Bài ghi ánh labrador của chính đá (3D-Đ12: kiểu 'anh-trang' vẽ mảng loé một màu thay ánh trăng). Chỉ nhận cụm
 * "ánh labrador"; bài khác chỉ nhắc tên labradorite (đá mặt trăng: "labradorite cầu vồng") không tính.
 */
export function anhLabradorTuBai(than: string | undefined, moTa?: string | null): boolean {
  return /(?<!\p{L})ánh labrador(?!\p{L})/u.test(thuong(lamSach(`${moTa ?? ''}\n${than ?? ''}`)));
}

export type DoiMauBai = {
  /** Mã sRGB của hai màu (từ điển màu cố định mau-da-sac.ts, quy ước trình bày). */
  ngay: string;
  vang: string;
  /** Cụm chữ màu đúng như bài ghi, và câu chứa chúng (đã bỏ thẻ Markdoc): để truy về bài. */
  chuNgay: string;
  chuVang: string;
  cau: string;
};

/** Nguồn sáng ban ngày / đèn vàng trong câu đổi màu. */
const RE_DEN_NGAY = /^(?:ánh sáng (?:ban )?ngày|ánh nắng|đèn huỳnh quang|ánh sáng huỳnh quang|đèn ban ngày)/u;
const RE_DEN_VANG = /^(?:đèn sợi đốt|đèn dây tóc|ánh nến|đèn vàng|ánh đèn sợi đốt|đèn halogen)/u;
/** Câu nói về một số viên, một biến thể hiếm, không phải về cả loài: không bật đổi màu cho cả loài. */
const RAO_DOI_MAU = /(?<!\p{L})(?:một số|vài|rất hiếm|hiếm khi|hiếm hơn|một biến thể|một loại|có viên|có loại|một viên)(?!\p{L})/u;

/**
 * Đổi màu theo nguồn sáng của chính loài (3D-Đ13), đọc từ một câu có "đổi màu" nêu cả hai màu kèm nguồn sáng:
 * "<màu> dưới <ánh sáng ban ngày | đèn huỳnh quang>" và "<màu> dưới <đèn sợi đốt | ánh nến>". Đọc mô tả ngắn
 * trước, rồi thân bài. Câu có rào ("một số", "vài viên", "rất hiếm", "một biến thể") bỏ qua. Không có câu thì null:
 * không suy từ tên đá hay màu nhận diện.
 */
export function doiMauTuBai(than: string | undefined, moTa?: string | null): DoiMauBai | null {
  const doan = [moTa ?? '', ...(than ?? '').split(/\n+/u)].map(lamSach).filter(Boolean);
  for (const d of doan) {
    for (const cau of d.split(/(?<=[.!?])\s+(?=\p{Lu})/u)) {
      const t = thuong(cau);
      if (!/(?<!\p{L})đổi màu(?!\p{L})/u.test(t) || RAO_DOI_MAU.test(t)) continue;
      let ngay: string | null = null, vang: string | null = null;
      // Mỗi vế "<màu> dưới <nguồn sáng>", tách bằng dấu câu hay "và".
      for (const ve of cau.split(/[:;,]|\s+và\s+/u)) {
        const m = ve.trim().match(/^(.+?)\s+dưới\s+(.+)$/u);
        if (!m || !MAU.test(thuong(m[1]))) continue;
        const nguon = thuong(m[2]);
        if (RE_DEN_NGAY.test(nguon)) ngay ??= m[1].trim();
        else if (RE_DEN_VANG.test(nguon)) vang ??= m[1].trim();
      }
      if (!ngay || !vang) continue;
      const hn = mauTuCum(ngay), hv = mauTuCum(vang);
      if (!hn || !hv) continue;
      return { ngay: hn.hex, vang: hv.hex, chuNgay: ngay, chuVang: vang, cau };
    }
  }
  return null;
}

// ---------- Che tên ----------
const thoat =(s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const AN_TEN = '(ẩn tên)';

/**
 * Tạo hàm che mọi tên trong danh sách (dài trước), không phân biệt hoa thường. Tên ngắn (< 5 chữ cái) phải đứng
 * thành từ riêng; tên dài hơn được che cả khi nằm trong một từ ghép ("magnesioaxinite" lộ "axinite").
 */
export function taoCheTen(tenList: string[]): (s: string) => string {
  const ds = [...new Set(tenList.map((t) => t.normalize('NFC').trim()).filter((t) => t.length >= 3))]
    .sort((a, b) => b.length - a.length);
  if (!ds.length) return (s) => s;
  const dai = ds.filter((t) => t.length >= 5 && !/\s/.test(t));
  const reDai = dai.length ? new RegExp(String.raw`\p{L}*(?:${dai.map(thoat).join('|')})\p{L}*`, 'giu') : null;
  const re = new RegExp(String.raw`(^|[^\p{L}])(${ds.map(thoat).join('|')})(?=$|[^\p{L}])`, 'giu');
  return (s) => {
    let t = s.normalize('NFC').replace(re, (_m, truoc) => `${truoc}${AN_TEN}`);
    if (reDai) t = t.replace(reDai, (m) => (m === 'ẩn' || m === 'tên' ? m : AN_TEN));
    return t.replace(/(\(ẩn tên\)[\s,]*){2,}/gu, `${AN_TEN} `).trim();
  };
}

/** Chữ có chứa tên nào trong danh sách không (tên ≥ 5 chữ cái, một từ: tính cả khi nằm trong từ ghép). */
export function coTen(s: string, tenList: string[]): string | null {
  const t = thuong(s);
  for (const ten of tenList) {
    const x = thuong(ten.trim());
    if (x.length < 3) continue;
    if (new RegExp(String.raw`(^|[^\p{L}])${thoat(x)}($|[^\p{L}])`, 'u').test(t)) return ten;
    if (x.length >= 5 && !/\s/.test(x) && t.includes(x)) return ten;
  }
  return null;
}

/** Tên `tu` đứng thành từ riêng trong `chu` (không phân biệt hoa thường). Dùng chung với xuat-du-lieu.ts. */
export const coTu = (chu: string, tu: string) =>
  new RegExp(String.raw`(^|[^\p{L}])${thoat(thuong(tu))}($|[^\p{L}])`, 'u').test(thuong(chu));

// ---------- Nguồn gốc: biến thể tổng hợp / đã xử lý cùng loài (V14, F1) ----------
/** Khớp cả cụm, không khớp giữa từ ("tụ" không khớp "liên tục", "nổi" không khớp "nổi tiếng"). */
const cum = (s: string) => new RegExp(String.raw`(?<!\p{L})(?:${s})(?!\p{L})`, 'iu');
const RE_LAB = cum(String.raw`phòng (?:lab|kiểm định|giám định|thí nghiệm)|FTIR|Raman|LA-ICP-MS|SIMS|DiamondView|phân tích (?:hoá học|hóa học|nguyên tố)|phổ (?:hồng ngoại|hấp thụ)|quang phổ|ngâm|nhúng|nam châm|hình giao thoa|trục quang|vạch hấp thụ|kính lọc Chelsea`);
const RE_KHONG_PHAT_HIEN = /không (thể )?phát hiện được|không tách được|không phân biệt được|thường không phát hiện|chưa có cách phát hiện/iu;
const RE_UV_NG = cum('UV|tia cực tím|phát quang|lân quang|huỳnh quang');
const RE_PHAN_CUC_NG = cum('tabby|vằn tối|phân cực');
const RE_KHUC_XA_NG = /chiết suất|lưỡng chiết|\b1,[4-9]\d\d/u;
const RE_CHAT_LONG_NG = cum('tỷ trọng|tỉ trọng|chìm|nổi(?! (?:tiếng|bật|rõ|lên|lềnh|màu))');
const RE_KINH_LUP_NG = cum(
  'kính (?:lúp|phóng đại|hiển vi)|soi|phóng đại|vân tăng trưởng|bọt khí|tàn dư|chất trợ dung|lo[eé] màu|ánh loé|tụ|dồn|đọng|đốm đen'
  + '|lưới gà|da rắn|cấu trúc cột|kim uốn lượn|đầu đinh|vết nứt đã hàn|quầng nứt|tơ tan|mạng nhện|vệt chảy|cạnh bên|ba lớp|hai lớp'
  + '|lớp ghép|doublet|triplet|lỗ khoan|giao giữa các mặt giác|tấm mầm|vệt hai pha|mảnh (?:vàng|bạch kim)',
);
const RE_CANH_NG = cum('cạnh bên|nhìn từ cạnh|ba lớp|hai lớp|lớp ghép|doublet|triplet|lỗ khoan');
/**
 * Câu chỉ nói biến thể GIỐNG đá tự nhiên ("Cùng chiết suất, tỷ trọng với đá tự nhiên"): không phải dấu hiệu,
 * và không mâu thuẫn với việc mẫu đo theo khoảng số của bài, nên bỏ thay vì xếp vào khúc xạ / tỷ trọng.
 */
const RE_GIONG_TU_NHIEN = /^(?:có )?cùng (?:thành phần, )?(?:chiết suất|tỷ trọng)|(?:cùng|giống|trùng)[^.]*(?:đá|loại|viên) tự nhiên/iu;
const RE_XU_LY_TEN = cum('nhuộm|lấp|tẩm|ghép|phủ|ép|chiếu xạ|nung|xử lý|composite');
const RE_CACH_XU_LY = cum('nhuộm|lấp|tẩm|phủ|nung|chiếu xạ|khuếch tán|ghép|tẩy trắng|composite');
const RE_PHUONG_PHAP = /^(Nung[^:.]*|Lấp[^:.]*|Nhuộm|Tẩm[^:.]*|Khuếch tán|Chiếu xạ|Phủ[^:.]*|Ép[^:.]*|Ghép[^:.]*|Xử lý \S+)/u;
/**
 * Câu kính lúp không tả điều thấy trên một mẫu: lời dặn ("cần soi kỹ") hay liệt kê phương pháp khác ("ngoài ra còn có
 * phương pháp kéo…"). Không làm dấu hiệu (V14 sửa: một mẫu không thể vừa Verneuil vừa trợ dung).
 */
const RE_KHONG_QUAN_SAT = /cần soi kỹ|ngoài ra còn có/iu;

type Nhanh = 'canLab' | 'khongPhatHien' | DungCuDauHieu | null;
function xepCau(c: string): Nhanh {
  if (RE_LAB.test(c)) return 'canLab';
  if (RE_KHONG_PHAT_HIEN.test(c)) return 'khongPhatHien';
  if (RE_GIONG_TU_NHIEN.test(c)) return null;
  if (RE_UV_NG.test(c)) return 'uv';
  if (RE_PHAN_CUC_NG.test(c)) return 'phanCuc';
  if (RE_KHUC_XA_NG.test(c)) return 'khucXa';
  if (RE_CHAT_LONG_NG.test(c)) return 'chatLong';
  if (RE_KINH_LUP_NG.test(c)) return 'kinhLup';
  return null;
}

/**
 * Bỏ ngoặc chỉ nguồn (có năm, tên viết tắt in hoa, "theo …", "xem …"); giữ ngoặc mang nội dung quan sát
 * ("(loé màu, bọt khí)"): bỏ hết như boNgoac thì câu dấu hiệu còn trơ "Dễ nhận ra dưới kính hiển vi."
 */
const boNgoacNguon = (s: string) =>
  s
    .replace(/\s*\(([^()]*)\)/g, (m, x: string) => (/\d{4}|^[A-Z&\s.,]+$|^(theo|xem) /u.test(x.trim()) ? '' : m))
    .replace(/\s+([,;.])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

const tachCau = (s: string) => s.split(/(?<=[.!?])\s+(?=\p{Lu})/u).map((x) => x.trim()).filter(Boolean);

function taoBienThe(slug: string, tu: BienThe['tu'], i: number | string, loai: LoaiBienThe, ten: string, doan: string[]): BienThe {
  const b: BienThe = { id: `${slug}:${tu}:${i}`, loai, ten, tu, dauHieu: [], canLab: false, khongPhatHien: false, cauLab: [] };
  const daCo = new Set<string>();
  for (const d of doan) {
    for (const cau of tachCau(d)) {
      const c = boNgoacNguon(cau);
      if (!c || daCo.has(c)) continue;
      daCo.add(c);
      const n = xepCau(c);
      if (!n) continue;
      if (n === 'canLab' || n === 'khongPhatHien') {
        b[n] = true;
        b.cauLab.push(c);
        continue;
      }
      if (n === 'kinhLup' && RE_KHONG_QUAN_SAT.test(c)) continue;
      const dh: DauHieuNguonGoc = { dungCu: n, viTri: n === 'kinhLup' && RE_CANH_NG.test(c) ? 'canh' : 'mat', chu: c, chuGoc: c };
      b.dauHieu.push(dh);
    }
  }
  return b;
}

/**
 * Đá dự kiến có biến thể chơi được (khảo sát V14, đã đối chiếu với kết quả trích thật). Lệch → canhBao, không hỏng build.
 * Đặt ở đây (không phải xuat-du-lieu.ts, file đó import astro:content) để script kiểm trong Node dùng được; xuat-du-lieu.ts export lại.
 */
export const DOI_CHIEU_NGUON_GOC: string[] = [
  'aventurine', 'heliodor', 'hong-ngoc', 'ngoc-luc-bao', 'sapphire', 'tsavorite',
];
/**
 * Câu "không phát hiện được" nằm ở chỗ bộ trích không đọc (mục deNham trỏ sang đá khác, câu tổng hợp ở xuLy).
 * Thêm thành một biến thể khongPhatHien, nguyên văn; build kiểm câu còn trong bài (thiếu thì bỏ, không bịa).
 */
export const THEM_KHONG_PHAT_HIEN: Record<string, { ten: string; cau: string }[]> = {
  heliodor: [{
    ten: 'Chiếu xạ',
    cau: 'Các nguồn đã tham khảo không nêu cách phát hiện heliodor do chiếu xạ aquamarine; với goshenite chiếu xạ thành vàng, IGS ghi màu bền và không phát hiện được.',
  }],
};
/** Bỏ tay biến thể trích sai (id → lý do, trích câu bài). */
export const BO_BIEN_THE: Record<string, string> = {
  'tanzanite:nhanBiet:0':
    'Mục "Đá tổng hợp và đá giả" ghi "Đến nay chưa có tanzanite tổng hợp được biết đến"; chữ "triplet" trong câu là đồ giả khác loài (spinel tổng hợp, thuỷ tinh coban), không phải tanzanite đã xử lý.',
  'ammolite:xuLy:0.1':
    'Câu "Ổn định hoá bằng nhựa epoxy (polymer) được dùng cho một phần ammolite nguyên khối và viên ghép hai lớp…" nói cách ổn định hoá, không nêu dấu hiệu nhìn được; "hai lớp" chỉ là tên loại viên ghép.',
  'rhodolite:xuLy:0.1':
    'Bài ghi rhodolite "từng bị nung đến màu nâu kèm lớp phủ oxit kim loại", "hiếm gặp": màu mẫu trên bàn không đổi theo biến thể (vẫn tím đỏ), và bài còn ghi "Garnet đôi khi được lấp vết nứt" mà không nêu cách nhận ra, nên không chơi bước hai.',
  'howlite:xuLy:0':
    'Bài ghi howlite nhuộm xanh hoặc đỏ ("Mọi màu xanh, đỏ rực trên thị trường đều là howlite đã nhuộm"), mẫu trên bàn vẫn vẽ màu trắng xám; và "Ở phần lớn vật liệu" là rào đón: không thấy màu tụ chưa đủ để nói chưa nhuộm.',
  'thach-anh-tim:xuLy:1.1':
    'Câu "Thạch anh không màu được làm nứt nhiệt rồi nhuộm tím để giả thạch anh tím" tả đồ giả, không phải thạch anh tím đã xử lý.',
  'howlite:nhanBiet:0':
    'Câu "phòng giám định" ở mục này nói phép cạo thử độ cứng làm hỏng mẫu ("thử cạo sẽ để lại vết, nên chỉ phòng giám định mới làm ở chỗ khuất"), không phải nhuộm cần lab mới thấy; dấu hiệu "thuốc nhuộm tụ dày trong vết nứt" đã có ở biến thể xuLy "Nhuộm".',
};

type MucDeNham = { ten: string; cachPhanBiet?: string; da?: string | string[] | null; nhom?: string | null };

/**
 * Biến thể cùng loài (tổng hợp / đã xử lý), chữ CHƯA che tên (chu === chuGoc; xuat-du-lieu che sau).
 * Ba nguồn: deNham (mục mang tên chính đá này, không trỏ sang đá/nhóm khác), đoạn xuLy mở đầu bằng phương pháp,
 * mục ### tổng hợp/xử lý trong "Nhận biết & kiểm định". Đã lọc: chỉ giữ biến thể có dấu hiệu, cần lab
 * hoặc bài ghi không phát hiện được.
 */
export function docNguonGoc(
  than: string | undefined,
  fm: { ten: string; tenEn?: string | null; tenViet?: string | null; deNham: MucDeNham[]; xuLy?: string | null },
  slug = '',
): BienThe[] {
  const ds: BienThe[] = [];
  const tenDa = [fm.ten, fm.tenEn, fm.tenViet].filter((t): t is string => !!t);
  const mangTen = (s: string) => tenDa.some((t) => coTu(s, t));

  // 1. deNham
  fm.deNham.forEach((n, i) => {
    const daKhac = Array.isArray(n.da) ? n.da.length > 0 : !!n.da;
    if (daKhac || n.nhom || !n.cachPhanBiet || !mangTen(n.ten)) return;
    const loai: LoaiBienThe | null = /tổng hợp/iu.test(n.ten) ? 'tong-hop' : RE_XU_LY_TEN.test(n.ten) ? 'xu-ly' : null;
    if (loai) ds.push(taoBienThe(slug, 'deNham', i, loai, lamSach(n.ten), [lamSach(n.cachPhanBiet)]));
  });

  // 2. xuLy: đoạn mở đầu bằng phương pháp (cả đoạn là một biến thể).
  //    Đoạn không mở đầu bằng phương pháp: gom theo câu, mỗi câu nêu một cách xử lý (hoặc "tổng hợp") mở một
  //    nhóm mới, câu sau không nêu cách nào thì thuộc nhóm trước (vd. "Hiếm khi gặp đá lấp vết nứt, nhận ra qua…").
  (fm.xuLy ?? '').split('\n').forEach((p, i) => {
    const s = lamSach(p);
    if (!s) return;
    const m = s.match(RE_PHUONG_PHAP);
    if (m) {
      ds.push(taoBienThe(slug, 'xuLy', i, /tổng hợp/iu.test(s) ? 'tong-hop' : 'xu-ly', m[1].trim(), [s]));
      return;
    }
    const nhom: { loai: LoaiBienThe; ten: string; cau: string[] }[] = [];
    for (const c of tachCau(s)) {
      // Chỉ câu nói đá NÀY tổng hợp ("alexandrite tổng hợp", "đá tổng hợp"), không phải "mặt spinel tổng hợp" của viên ghép.
      const th = tenDa.some((t) => coTu(c, `${t} tổng hợp`)) || /(?<!\p{L})đá tổng hợp/iu.test(c);
      const xl = c.match(RE_CACH_XU_LY);
      if (th || xl) nhom.push({ loai: th ? 'tong-hop' : 'xu-ly', ten: th ? 'tổng hợp' : xl![0].toLocaleLowerCase('vi'), cau: [c] });
      else nhom.at(-1)?.cau.push(c);
    }
    nhom.forEach((n, g) => ds.push(taoBienThe(slug, 'xuLy', `${i}.${g + 1}`, n.loai, n.ten, n.cau)));
  });

  // 3. Mục ### tổng hợp / xử lý / giả trong "Nhận biết & kiểm định" (phần docBaoThe bỏ qua)
  let k = 0;
  for (const p of mucNhanBiet(than).split(/^### /m).slice(1)) {
    const [dau, ...than3] = p.split('\n');
    const ten = lamSach(dau);
    if (!/tổng hợp|xử lý|giả/iu.test(ten)) continue;
    const coTH = /tổng hợp/iu.test(ten);
    const coXL = /xử lý|nhuộm|lấp|tẩm/iu.test(ten);
    // Mục chỉ nói đồ giả (không tổng hợp, không xử lý) mà không mang tên đá này: đồ giả khác loài, bỏ.
    if (!coTH && !coXL && !mangTen(ten)) continue;
    // Mục gộp "Tự nhiên, tổng hợp hay đã xử lý?": chỉ nhắc lại các phương pháp đã có ở deNham / xuLy, tên mục là
    // một câu hỏi chứ không phải tên biến thể; tạo biến thể từ đây thì lặp và lệch xác suất (V14 sửa). Bỏ.
    if (coTH && /xử lý/iu.test(ten)) continue;
    const loaiMuc: LoaiBienThe = coXL ? 'xu-ly' : 'tong-hop';
    const cau: string[] = [];
    for (const dong of than3) {
      const d = dong.trim();
      if (!d || d.startsWith('|') || d.startsWith('!')) continue;
      const s = lamSach(d.replace(/^(?:[-*]|\d+\.)\s+/, ''));
      if (s) cau.push(s);
    }
    if (cau.length) ds.push(taoBienThe(slug, 'nhanBiet', k++, loaiMuc, ten, cau));
  }

  // 4. Câu "không phát hiện được" thêm tay (có trong bài mới thêm).
  const toanBai = thuong([than ?? '', fm.xuLy ?? '', ...fm.deNham.map((n) => n.cachPhanBiet ?? '')].join('\n'));
  (THEM_KHONG_PHAT_HIEN[slug] ?? []).forEach((t, i) => {
    if (!toanBai.includes(thuong(t.cau))) return;
    ds.push({ id: `${slug}:them:${i}`, loai: 'xu-ly', ten: t.ten, tu: 'deNham', dauHieu: [], canLab: false, khongPhatHien: true, cauLab: [t.cau] });
  });

  return ds.filter((b) => b.dauHieu.length > 0 || b.canLab || b.khongPhatHien);
}

// ---------- Đợt hiệu ứng 3D (docs/phien-ban/hieu-ung-3d-ke-hoach.md, quyết định 4, 5, 8) ----------
/**
 * Quy ước trình bày (quyết định 8, KHÔNG phải số đo, không ghi vào sổ): chữ mức độ của bài → cường độ 0–1.
 * Dùng cho độ tương phản đa sắc và độ sáng phát quang. "rõ"/"trung bình" xếp như "vừa", "mờ" như "yếu", "khá mạnh" như "mạnh".
 */
export const CUONG_DO: Record<string, number> = {
  'rất mạnh': 1, 'khá mạnh': 0.8, mạnh: 0.8, vừa: 0.55, 'trung bình': 0.55, rõ: 0.55,
  yếu: 0.3, mờ: 0.3, 'rất yếu': 0.18, 'rất mờ': 0.18,
};
/** "mạnh hơn dưới sóng X": sóng kia lấy cường độ sóng X nhân hệ số này (quyết định 8). */
export const HE_SO_SONG_YEU = 0.6;
const TU_MUC = String.raw`rất mạnh|khá mạnh|mạnh|trung bình|rất yếu|yếu|vừa|rõ|rất mờ|mờ`;
const RE_MUC = new RegExp(String.raw`(?<!\p{L})(${TU_MUC})(?!\p{L})(?!\s+(?:hơn|nhất))(?:\s+(?:đến|tới)\s+(${TU_MUC})(?!\p{L}))?`, 'u');

/**
 * Mức độ đầu tiên bài ghi trong chữ ("Yếu đến vừa: …" → 0,425, chu "yếu đến vừa"). Khoảng "X đến Y" lấy trung bình.
 * Bỏ cụm so sánh ("mạnh hơn", "rõ nhất") vì đó không phải mức độ. null = bài không ghi chữ mức độ.
 */
export function cuongTheoChu(chu: string): { cuong: number; chu: string } | null {
  const t = thuong(chu).replace(/thấy rõ|rõ ràng|rõ hơn|rõ nhất|mạnh hơn|yếu hơn|mạnh nhất/gu, ' ');
  const m = t.match(RE_MUC);
  if (!m) return null;
  const a = CUONG_DO[m[1]];
  const b = m[2] ? CUONG_DO[m[2]] : a;
  return { cuong: Math.round(((a + b) / 2) * 1000) / 1000, chu: m[2] ? `${m[1]} đến ${m[2]}` : m[1] };
}

export type LoaiQuangTinh = 'dang-huong' | 'don-truc' | 'luong-truc';
export type DauQuangTinh = 'duong' | 'am';
/** Quang tính bài ghi ở hàng "Quang tính" (quyết định 5). dau null = bài không ghi dấu, hoặc ghi cả hai dấu (không đoán). */
export type QuangTinhBai = { loai: LoaiQuangTinh; dau: DauQuangTinh | null };

const RE_LOAI_QT: [RegExp, LoaiQuangTinh][] = [
  [/(?<!\p{L})(?:đẳng hướng|đơn chiết)(?!\p{L})/u, 'dang-huong'],
  [/(?<!\p{L})(?:đơn trục|một trục)(?!\p{L})/u, 'don-truc'],
  [/(?<!\p{L})(?:lưỡng trục|hai trục)(?!\p{L})/u, 'luong-truc'],
];
/** Đọc chữ của ô "Quang tính". Loại = loại nêu ĐẦU TIÊN (phần sau thường là "đôi khi lưỡng trục dị thường"). */
export function quangTinhTuChu(chu: string): QuangTinhBai | null {
  const t = thuong(boNgoac(lamSach(chu)));
  let tot: [number, LoaiQuangTinh] | null = null;
  for (const [re, loai] of RE_LOAI_QT) {
    const i = t.search(re);
    if (i >= 0 && (!tot || i < tot[0])) tot = [i, loai];
  }
  if (!tot) return null;
  if (tot[1] === 'dang-huong') return { loai: 'dang-huong', dau: null };
  const duong = /(?<!\p{L})dương(?!\p{L})/u.test(t);
  const am = /(?<!\p{L})âm(?!\p{L})/u.test(t);
  // Hai dấu cùng có ("thường dương; có mẫu âm", "dương hoặc âm") hoặc rào đón "thường" trước dấu: không đoán dấu.
  const rao = /thường (?:dương|âm)/u.test(t);
  return { loai: tot[1], dau: duong && !am && !rao ? 'duong' : am && !duong && !rao ? 'am' : null };
}

/** Hàng "Quang tính" của bảng (hoặc dòng "- **Quang tính:** …") trong mục "Nhận biết & kiểm định". null = bài không ghi. */
export function docQuangTinh(than: string | undefined): QuangTinhBai | null {
  const muc = mucNhanBiet(than);
  if (!muc) return null;
  const hang = docHang(muc);
  const h = hang.find((x) => /^quang tính/iu.test(x.nhan) && x.o.length);
  const qt = h ? quangTinhTuChu(h.o.map((x) => x.chu).join('; ')) : null;
  if (qt) return qt;
  for (const dong of muc.split('\n')) {
    const m = lamSach(dong).match(/^[-*]\s*Quang tính\s*:\s*(.+)$/iu);
    if (m) return quangTinhTuChu(m[1]);
  }
  return quangTinhTuLuongChiet(hang);
}

/**
 * Hàng "Quang tính" bài ghi "Không áp dụng" (thể tập hợp, decision.md v4): trả chữ sau dấu ":" (vd. "thể tập hợp vi
 * tinh"), hay true khi không có chữ; bài không ghi như vậy thì null. Xưởng (phan-cuc.ts) không suy chữ thập từ hệ tinh thể.
 */
export function quangTinhKhongApDungTuBai(than: string | undefined): string | true | null {
  const muc = mucNhanBiet(than);
  if (!muc) return null;
  const h = docHang(muc).find((x) => /^quang tính/iu.test(x.nhan) && x.o.length);
  let chu = h ? h.o.map((x) => x.chu).join('; ') : '';
  if (!chu) {
    for (const dong of muc.split('\n')) {
      const m = lamSach(dong).match(/^[-*]\s*Quang tính\s*:\s*(.+)$/iu);
      if (m) { chu = m[1]; break; }
    }
  }
  const m = lamSach(chu).match(/^không áp dụng\s*(?::\s*(.*))?$/iu);
  if (!m) return null;
  return m[1]?.trim() || true;
}

/**
 * D2: bài không có hàng "Quang tính" nhưng ghi "đơn trục âm", "lưỡng trục âm", "hai trục dương" ở hàng Lưỡng chiết
 * (sapphire, andalusite, diopside). Chỉ nhận đơn / lưỡng trục: chữ "đẳng hướng" ở hàng này thường nằm trong ngoặc
 * giải thích "Không", không phải lời ghi quang tính.
 */
function quangTinhTuLuongChiet(hang: Hang[]): QuangTinhBai | null {
  const h = hang.find((x) => /^lưỡng chiết/iu.test(x.nhan) && x.o.length);
  if (!h) return null;
  const qt = quangTinhTuChu(h.o.map((x) => x.chu).join('; '));
  return qt && qt.loai !== 'dang-huong' ? qt : null;
}

/** Câu phủ định nhân đôi: "không nhân đôi", "không bao giờ nhân đôi", "không thấy nhân đôi". */
const RE_KHONG_NHAN_DOI = /(?<!\p{L})(?:không|chẳng|chưa)(?:\s+\p{L}+){0,3}\s+(?:nhân đôi|hiện đôi|doubling)/u;
/**
 * Bài có ghi hiện tượng nhân đôi ảnh ở CHÍNH đá này không (quyết định 4: điều kiện chung = có số lưỡng chiết VÀ chữ
 * "nhân đôi"/"doubling"; phần số do xuat-du-lieu.ts kiểm). Chỉ đọc thân bài và moTa (mục deNham nói về đá khác),
 * bỏ câu phủ định. Không tự đặt ngưỡng lưỡng chiết.
 */
export function nhanDoiTuBai(than: string | undefined, moTa?: string | null): boolean {
  const chu = [moTa ?? '', than ?? ''].join('\n');
  return chu
    .split('\n')
    .flatMap((d) => tachCau(lamSach(d)))
    .some((c) => {
      const t = thuong(c);
      // "hiện đôi" (cạnh giác/bao thể hiện đôi) là cùng hiện tượng, bài zircon ghi kèm liên kết thuật ngữ nhan-doi.
      return /(?<!\p{L})(?:nhân đôi|hiện đôi|doubling)(?!\p{L})/u.test(t) && !RE_KHONG_NHAN_DOI.test(t);
    });
}

/**
 * Phân cực dị thường (lưỡng chiết / tắt sáng dị thường do ứng suất, ADR) bài ghi trong mục "Nhận biết & kiểm định"
 * (hàng Lưỡng chiết, Quang tính, Kính phân cực hay câu văn trong mục). Chỉ có nghĩa với đá đẳng hướng: xuat-du-lieu.ts
 * chỉ gán cho đá dangHuong 'dang-huong'. yeu = bài ghi "yếu". null = bài không ghi.
 */
const RE_DI_THUONG = /(?:lưỡng chiết|tắt sáng|dị hướng|lưỡng trục|sáng tối|vùng tắt)\s+(?:\p{L}+\s+)?(?:dị thường|bất thường)/u;
export function docPhanCucDiThuong(than: string | undefined): { yeu: boolean } | null {
  const muc = mucNhanBiet(than);
  if (!muc) return null;
  const cau = muc
    .split('\n')
    .filter((d) => !/^\s*###/.test(d))
    .flatMap((d) => (d.trim().startsWith('|') ? tachO(d) : tachCau(lamSach(d))))
    .map(thuong)
    .filter((c) => RE_DI_THUONG.test(c) && !/tia bất thường/u.test(c.match(RE_DI_THUONG)![0]));
  if (!cau.length) return null;
  return { yeu: cau.every((c) => /(?<!\p{L})(?:yếu|nhẹ|hơi)(?!\p{L})/u.test(c)) };
}

/**
 * Lân quang bài ghi chắc chắn (không rào đón "đôi khi", "có thể", "một số", "có viên") cho đá tự nhiên, ở hàng
 * Phát quang hoặc hàng "Lân quang". Bỏ mệnh đề nói tia X, chất nhuộm, nhiệt phát quang. tau (giây) là quy ước trình bày
 * (quyết định 8): "vài giây" và mặc định đều 1 s. chu = chữ màu lân quang của bài (chưa đổi sang hex), rỗng = bài không nêu màu.
 */
export function docLanQuang(than: string | undefined): { chu: string; tau: number } | null {
  const muc = mucNhanBiet(than);
  if (!muc) return null;
  const hang = docHang(muc);
  const hopLe = (t: string) =>
    !/tia x|nhuộm|nhiệt phát quang|tổng hợp|phủ/u.test(t)
    && !RAO_DON.test(t) && !/(?<!\p{L})(?:có viên|có mẫu|đôi khi|có thể)(?!\p{L})/u.test(t);
  // Hàng riêng "Lân quang | Có, đỏ đến hồng".
  const lq = timHang(hang, /^lân quang/iu);
  if (lq) {
    const t = thuong(boNgoac(lq.o.map((x) => x.chu).join('; ')));
    if (/^có(?!\p{L})/u.test(t) && hopLe(t)) return { chu: t.replace(/^có[,:]?\s*/u, '').trim(), tau: 1 };
  }
  // Mệnh đề "lân quang …" trong hàng Phát quang (không tách theo dấu phẩy: rào đón "có viên …, kèm lân quang" nằm trước dấu phẩy).
  const pq = timHang(hang, /^(phát quang|huỳnh quang)/iu) ?? docGachPhatQuang(muc);
  for (const x of pq?.o ?? []) {
    for (const m of tachMenh(boNgoac(x.chu))) {
      const t = thuong(m);
      if (!/lân quang/u.test(t) || /không (?:có )?lân quang/u.test(t) || !hopLe(t)) continue;
      return { chu: t.slice(t.indexOf('lân quang') + 'lân quang'.length).replace(/^[\s,:]+|[.\s]+$/gu, ''), tau: 1 };
    }
  }
  return null;
}

export type CuongSong = { cuong: number; chu: string | null } | null;
/**
 * Cường độ phát quang từng sóng theo chữ bài (quyết định 8). Một ô Phát quang (đã lọc chuUV) → { dai, ngan }.
 * - Mức của sóng = chữ mức độ đầu tiên trong các mệnh đề nói tới sóng đó (bỏ cụm so sánh).
 * - "mạnh hơn dưới sóng X", "mạnh dưới sóng X hơn sóng Y", "yếu hơn dưới sóng Y": sóng yếu = sóng mạnh × HE_SO_SONG_YEU
 *   khi sóng yếu không có mức riêng (hay dùng chung mệnh đề với sóng mạnh).
 * - null = bài không ghi mức cho sóng đó (nơi vẽ dùng mức mặc định, sổ không ghi chữ mạnh / yếu).
 * Ví dụ: "phát quang vàng yếu, mạnh hơn dưới sóng dài" → dài 0,3, ngắn 0,18.
 */
export function cuongUvTuChu(chu: string | null | undefined): { dai: CuongSong; ngan: CuongSong } {
  if (!chu) return { dai: null, ngan: null };
  const t = thuong(boNgoac(chu)).replace(/(tia )?cực tím/gu, 'uv');
  const S = String.raw`(?:dưới|ở|với)\s+(?:cả\s+)?(?:đèn\s+)?(?:uv\s+)?sóng\s+(dài|ngắn)`;
  const songKia = (x: string): SongUV => (x === 'dài' ? 'ngan' : 'dai');
  const songCua = (x: string): SongUV => (x === 'dài' ? 'dai' : 'ngan');
  let manh: SongUV | null = null;
  let yeuCoChu = false;
  let m = t.match(new RegExp(String.raw`(?:mạnh|rõ|sáng)\s+hơn,?\s+${S}`, 'u'))
    ?? t.match(new RegExp(String.raw`(?:mạnh|rõ|sáng)\s+${S}\s+hơn`, 'u'));
  if (m) manh = songCua(m[1]);
  else if ((m = t.match(new RegExp(String.raw`yếu hơn,?\s+${S}`, 'u')))) {
    manh = songKia(m[1]);
    yeuCoChu = true;
  }
  const r = tachSongCT(chu);
  const goc = (x: KetSong | undefined): CuongSong => {
    const c = x ? cuongTheoChu(x.chu) : null;
    return c ? { cuong: c.cuong, chu: c.chu } : null;
  };
  const kq = { dai: goc(r.dai), ngan: goc(r.ngan) };
  // Câu không nêu sóng nào ("Đỏ yếu, mạnh hơn dưới sóng dài" đã gán vào sóng dài); mức chung cho sóng mạnh nếu nó chưa có.
  if (!manh) return kq;
  const yeu: SongUV = manh === 'dai' ? 'ngan' : 'dai';
  const lam = (x: number) => Math.round(Math.min(1, x) * 1000) / 1000;
  const chungMenh = r[manh] && r[yeu] && r[manh]!.chu === r[yeu]!.chu;
  if (!kq[manh] && kq[yeu] && !chungMenh) {
    // "vừa dưới sóng dài; … hơi mạnh hơn dưới sóng ngắn": sóng mạnh = sóng yếu ÷ hệ số (cùng quy ước, chặn ở 1).
    kq[manh] = { cuong: lam(kq[yeu]!.cuong / HE_SO_SONG_YEU), chu: yeuCoChu ? null : 'mạnh hơn' };
    return kq;
  }
  if (!kq[manh]) {
    const c = cuongTheoChu(t);
    if (c) kq[manh] = { cuong: c.cuong, chu: c.chu };
  }
  if (kq[manh] && (!kq[yeu] || chungMenh)) {
    kq[yeu] = { cuong: lam(kq[manh]!.cuong * HE_SO_SONG_YEU), chu: yeuCoChu ? 'yếu hơn' : null };
  }
  return kq;

}

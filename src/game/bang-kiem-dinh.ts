// Trích dữ liệu cho các dụng cụ "chữ" (đa sắc, đèn UV, cát khai, lưỡng chiết, bao thể) từ mục
// "## Nhận biết & kiểm định" trong thân bài đá. Chỉ đọc mục đó (thân bài còn có mục văn hoá, không đụng tới).
// Module thuần TS (không import astro:), dùng chung cho xuat-du-lieu.ts và script báo cáo.
//
// Hai lớp cho mỗi giá trị:
//   - `chu`: chữ hiển thị (đã bỏ thẻ Markdoc, bỏ phần trong ngoặc, che tên đá ở bước sau);
//   - `lop`: lớp thô để loại nghi vấn, CHỈ xếp theo danh sách từ đóng. Câu rào đón, hai nguồn mâu thuẫn
//     hay không khớp danh sách → `lop` = null: vẫn hiện cho người chơi đọc nhưng không loại nghi vấn nào.
import { docThongSo, type GiaTriSo } from './doc-thong-so.ts';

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
  if (RAO_DON.test(u) || /không/u.test(u)) return null;
  if (/^(rất mạnh|mạnh|rõ|vừa|trung bình|yếu|ba màu|hai màu)/u.test(u)) return ['co'];
  return null;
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
  const t = thuong(boNgoac(chuDaLoc)).replace(/[.\s]+$/, '');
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

export function docBangKiemDinh(than: string | undefined): BangKiemDinh {
  const muc = mucNhanBiet(than);
  const hang = docHang(muc);
  const daSacH = timHang(hang, /đa sắc/iu);
  const uvH = timHang(hang, /^phát quang/iu);
  const catKhaiH = timHang(hang, /^cát khai/iu);
  const lcH = timHang(hang, /^lưỡng chiết/iu);
  const sach = (s: string) => boNgoac(s);
  return {
    daSac: daSacH ? gop(daSacH.o, lopDaSac, sach) : null,
    phatQuang: uvH ? gop(uvH.o, (c) => lopUV(c), (c) => sach(chuUV(c))) : null,
    catKhai: catKhaiH ? gop(catKhaiH.o, lopCatKhai, sach) : null,
    luongChiet: docLuongChiet(lcH),
    baoThe: docBaoThe(muc, hang),
  };
}

// ---------- Che tên ----------
const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

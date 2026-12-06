// A10 (đợt hiệu ứng 3D): "đáp án mẫu" đọc THẲNG từ bài đá (src/content/da/*.mdoc), độc lập với code game
// (không import bang-kiem-dinh.ts), để quét xem hiệu ứng có điều kiện chỉ bật ở đá mà bài ghi
// (docs/phien-ban/hieu-ung-3d-ke-hoach.md mục 1 "Đúng dữ liệu", quyết định 4, 5, 3.5 ghi sổ, 3.7, 3.8).
// Cố ý viết luật đơn giản, dễ soát bằng mắt: chỉ thân bài (không đọc frontmatter deNham, vì đoạn đó nói về ĐÁ KHÁC),
// bỏ mệnh đề phủ định ("không hiện đôi"), bỏ "kim cương"/"kim loại" khi tìm bao thể kim.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export type Bai = {
  slug: string;
  heTinhThe: string | null;
  /** Thân bài sau frontmatter, đã bỏ thẻ Markdoc. */
  than: string;
  /** Mục "## Nhận biết & kiểm định" (đã làm sạch), rỗng nếu không có. */
  nhanBiet: string;
  /** Hàng bảng trong mục Nhận biết: nhãn cột 1 → chữ các cột sau nối "; ". Nhãn trùng thì nối thêm. */
  hang: Map<string, string>;
  /** Thân bài gốc (còn thẻ Markdoc), để gọi hàm đọc bài của code game. */
  thanGoc: string;
  moTa: string | null;
};

export type QuangTinh = { truc: 'dang-huong' | 'don-truc' | 'luong-truc' | null; dau: '+' | '-' | null; tu: 'bai' | 'he-tinh-the' | null };

export type KyVong = {
  slug: string;
  /** Bài có số lưỡng chiết (hàng "Lưỡng chiết" có chữ số > 0). */
  coSoLuongChiet: boolean;
  /** Quyết định 4 đúng chữ: "nhân đôi" hoặc "doubling", không phủ định. */
  nhanDoiChu: boolean;
  /** Mở rộng: thêm "hiện đôi", "hiện thành hai", liên kết thuật ngữ muc="nhan-doi". */
  nhanDoiRong: boolean;
  /** Bao thể dạng kim (vệt sáng 3.3). */
  kim: boolean;
  /** Đa sắc có (không phải "Không"). */
  daSac: boolean;
  /** Bài ghi "ba màu" trong hàng Đa sắc. */
  baMau: boolean;
  /** Lưỡng chiết / tắt sáng dị thường (ADR) ở đá đẳng hướng. */
  adr: boolean;
  /** "lưỡng trục dị thường" (hình giao thoa, không phải ADR). */
  luongTrucDiThuong: boolean;
  lanQuang: boolean;
  /** Số tán sắc B–G trong bài (hàng "Tán sắc" hoặc gạch đầu dòng "Tán sắc:"). */
  tanSac: number | null;
  /** Phát quang theo sóng: 'co' | 'tro' | 'ca-hai' (bài ghi cả trơ lẫn có) | null (không ghi). */
  uvDai: 'co' | 'tro' | 'ca-hai' | null;
  uvNgan: 'co' | 'tro' | 'ca-hai' | null;
  /** Bài ghi phát quang mà không nói sóng. */
  uvChung: 'co' | 'tro' | 'ca-hai' | null;
  quangTinh: QuangTinh;
  /** Quang tính suy từ hệ tinh thể (quyết định 5: chỉ trục, không dấu). */
  quangTinhHe: QuangTinh['truc'];
};

export const lamSach = (s: string) =>
  s.normalize('NFC')
    .replace(/\{%[^%]*%\}/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__/g, '')
    .replace(/[ \t]+/g, ' ');

const thuong = (s: string) => s.normalize('NFC').toLocaleLowerCase('vi');

/** Tách frontmatter YAML (chỉ lấy heTinhThe, không cần thư viện). */
export function tachBai(slug: string, goc: string): Bai {
  const m = goc.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const fm = m?.[1] ?? '';
  const thanGoc = m?.[2] ?? goc;
  const he = fm.match(/^\s+heTinhThe:\s*['"]?([^'"\n]+?)['"]?\s*$/m)?.[1]?.trim() ?? null;
  // Giữ dấu vết liên kết thuật ngữ nhan-doi trước khi bỏ thẻ.
  const than = lamSach(thanGoc.replace(/\{%\s*tu\s+muc="nhan-doi"\s*%\}/g, ' ⟦nhan-doi⟧ '));
  const i = than.search(/^## Nhận biết/m);
  let nhanBiet = '';
  if (i >= 0) {
    const sau = than.slice(i + 3);
    const j = sau.search(/^## |^Bài gốc:/m);
    nhanBiet = j < 0 ? sau : sau.slice(0, j);
  }
  const hang = new Map<string, string>();
  for (const dong of nhanBiet.split('\n')) {
    const d = dong.trim();
    if (!d.startsWith('|') || /^\|[\s|:-]+\|?$/.test(d)) continue;
    const o = d.replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
    const nhan = o[0]!.replace(/⟦nhan-doi⟧/g, '').trim();
    if (!nhan) continue;
    const chu = o.slice(1).filter((x) => x && x !== '—' && x !== '-').join('; ');
    hang.set(nhan, hang.has(nhan) ? `${hang.get(nhan)}; ${chu}` : chu);
  }
  const moTa = fm.match(/^moTa:\s*(.+)$/m)?.[1]?.trim().replace(/^['"]|['"]$/g, '') ?? null;
  return { slug, heTinhThe: he, than, nhanBiet, hang, thanGoc, moTa };
}

export function docTatCaBai(thuMuc = 'src/content/da'): Bai[] {
  return readdirSync(thuMuc).filter((f) => f.endsWith('.mdoc')).sort()
    .map((f) => tachBai(f.replace(/\.mdoc$/, ''), readFileSync(join(thuMuc, f), 'utf8')));
}

/** Hàng có nhãn khớp (bỏ dấu sao, so đầu nhãn). */
export function layHang(b: Bai, re: RegExp): string | null {
  for (const [k, v] of b.hang) if (re.test(k.replace(/⟦nhan-doi⟧/g, '').trim())) return v;
  return null;
}

/** Tách mệnh đề: câu ('.', '!', '?', xuống dòng) rồi ';'. Dấu chấm thập phân "0,5" không bị cắt vì dùng phẩy. */
// Ngoặc là mệnh đề riêng: "Không (có thể có lưỡng chiết bất thường)" thì "Không" không phủ định phần trong ngoặc.
export const tachMenh = (s: string) =>
  s.split(/(?<=[.!?])\s+|\n+|;\s*|\s*[()]\s*/u).map((x) => x.trim()).filter(Boolean);

const PHU_DINH = /(?<!\p{L})(không|chẳng|chưa|không có|no|not|without)(?!\p{L})/u;

/** Có mệnh đề chứa mẫu `re` mà KHÔNG có từ phủ định đứng trước chỗ khớp trong cùng mệnh đề. */
export function coKhongPhuDinh(s: string, re: RegExp): boolean {
  for (const m of tachMenh(s)) {
    const t = thuong(m);
    const k = t.search(re);
    if (k < 0) continue;
    if (!PHU_DINH.test(t.slice(0, k))) return true;
  }
  return false;
}

/** Các mệnh đề (chữ thường) chứa `re`, không phủ định. */
export function menhKhop(s: string, re: RegExp): string[] {
  const kq: string[] = [];
  for (const m of tachMenh(s)) {
    const t = thuong(m);
    const k = t.search(re);
    if (k >= 0 && !PHU_DINH.test(t.slice(0, k))) kq.push(t);
  }
  return kq;
}

const soViet = (s: string) => Number(s.replace(',', '.'));

/** Số đầu tiên > 0 trong chuỗi (dạng Việt "0,059"). */
function coSoDuong(s: string | null): boolean {
  if (!s) return false;
  for (const m of s.matchAll(/\d+(?:,\d+)?/g)) if (soViet(m[0]) > 0) return true;
  return false;
}

/** Số tán sắc: trung bình các số trong [0,005; 0,3] của hàng (bỏ số nằm trong ngoặc là bước sóng v.v.). */
export function soTanSac(s: string | null): number | null {
  if (!s) return null;
  const ds = [...s.replace(/\([^)]*\)/g, '').matchAll(/\d+,\d+/g)].map((m) => soViet(m[0])).filter((x) => x >= 0.005 && x <= 0.3);
  if (!ds.length) return null;
  return ds.length >= 2 ? (Math.min(...ds) + Math.max(...ds)) / 2 : ds[0]!;
}

const RE_KIM = /(?<!\p{L})(kim(?! cương| loại| tuyến| châm| hoàn)|tơ|sợi|needle|rutil\p{L}*)(?!\p{L})/u;
const RE_NHAN_DOI_CHU = /nhân đôi|doubling/u;
const RE_NHAN_DOI_RONG = /nhân đôi|doubling|hiện đôi|hiện thành hai|thành hai đường|⟦nhan-doi⟧/u;
// "Dị thường"/"bất thường" (không tính "tia bất thường" = tia e). ADR chỉ có nghĩa ở đá ĐẲNG HƯỚNG; ở đá dị hướng
// "lưỡng trục bất thường" là hình giao thoa, không phải ADR.
const RE_ADR = /(?<!tia )(dị|bất) thường|anomal\p{L}*|(?<!\p{L})adr(?!\p{L})/u;
const RE_LT_DT = /lưỡng trục (âm |dương )?(dị|bất) thường/u;
/** Đoạn chữ bao thể có kim/tơ/sợi/rutil (không tính "kim cương", "kim loại"…). */
export const coKim = (chu: string) => coKhongPhuDinh(chu, RE_KIM);

/** Lớp phát quang của một đoạn chữ: có màu/có sáng → 'co', chỉ "trơ" → 'tro', cả hai → 'ca-hai'. */
export function lopUv(chu: string): 'co' | 'tro' | 'ca-hai' | null {
  const t = thuong(chu);
  if (!t.trim()) return null;
  const tro = /(?<!\p{L})trơ(?!\p{L})|inert|không phát quang/u.test(t);
  const co = /đỏ|cam|vàng|lục|lam|tím|hồng|trắng|xanh|phấn|sáng|phát quang|huỳnh quang/u.test(t.replace(/không phát quang/gu, ''));
  return co && tro ? 'ca-hai' : co ? 'co' : tro ? 'tro' : null;
}

/** Tách câu phát quang theo sóng. Mệnh đề nói "sóng dài"/"LW" → dài; "sóng ngắn"/"SW" → ngắn; không nói → chung. */
export function tachUv(chu: string | null) {
  const kq = { dai: [] as string[], ngan: [] as string[], chung: [] as string[] };
  if (!chu) return kq;
  for (const m of chu.split(/;\s*|(?<=\.)\s+/u)) {
    const t = thuong(m);
    const dai = /sóng dài|\blw\b|uv dài|365/u.test(t);
    const ngan = /sóng ngắn|\bsw\b|uv ngắn|254/u.test(t);
    if (dai) kq.dai.push(m);
    if (ngan) kq.ngan.push(m);
    if (!dai && !ngan) kq.chung.push(m);
  }
  return kq;
}

const gop = (ds: string[]) => (ds.length ? lopUv(ds.join('; ')) : null);

export function quangTinhTuHe(he: string | null): QuangTinh['truc'] {
  if (!he) return null;
  const t = thuong(he);
  if (/lập phương|vô định hình/u.test(t)) return 'dang-huong';
  if (/bốn phương|sáu phương|ba phương/u.test(t)) return 'don-truc';
  if (/trực thoi|một nghiêng|ba nghiêng/u.test(t)) return 'luong-truc';
  return null;
}

/** Quang tính từ hàng "Quang tính" (trục + dấu); chỉ lấy mệnh đề ĐẦU (mệnh đề sau thường là ngoại lệ "loại metamict…"). */
export function docQuangTinh(chu: string | null): Omit<QuangTinh, 'tu'> {
  if (!chu) return { truc: null, dau: null };
  const dau1 = thuong(tachMenh(chu)[0] ?? '');
  const truc = /đơn trục|một trục|uniaxial/u.test(dau1) ? 'don-truc'
    : /lưỡng trục|hai trục|biaxial/u.test(dau1) ? 'luong-truc'
    : /đẳng hướng|đơn chiết|isotropic/u.test(dau1) ? 'dang-huong' : null;
  const dau = truc === 'dang-huong' || !truc ? null
    : /(?<!\p{L})dương(?!\p{L})|\(\+\)|positive/u.test(dau1) ? '+'
    : /(?<!\p{L})âm(?!\p{L})|\(−\)|\(-\)|negative/u.test(dau1) ? '-' : null;
  return { truc, dau };
}

export function kyVong(b: Bai): KyVong {
  const lc = layHang(b, /^Lưỡng chiết/iu);
  const ds = layHang(b, /^Đa sắc/iu);
  const bt = layHang(b, /^Bao thể/iu);
  const pq = layHang(b, /^(Phát quang|Huỳnh quang|Đèn UV)/iu);
  const qt = layHang(b, /^Quang tính/iu);
  // Tán sắc: hàng bảng hoặc gạch đầu dòng "Tán sắc: …".
  let ts = layHang(b, /^Tán sắc/iu);
  if (!ts) ts = b.nhanBiet.match(/^[-*]\s*Tán sắc\s*:\s*(.+)$/imu)?.[1] ?? null;
  const thanThuong = b.than;
  const uv = tachUv(pq);
  const q = docQuangTinh(qt);
  const he = quangTinhTuHe(b.heTinhThe);
  const coSoLc = coSoDuong(lc);
  return {
    slug: b.slug,
    coSoLuongChiet: coSoLc,
    nhanDoiChu: coKhongPhuDinh(thanThuong, RE_NHAN_DOI_CHU),
    nhanDoiRong: coKhongPhuDinh(thanThuong, RE_NHAN_DOI_RONG),
    kim: !!bt && coKhongPhuDinh(bt, RE_KIM),
    daSac: !!ds && !/^\s*(không|đẳng hướng)(?!\p{L})/u.test(thuong(ds)),
    baMau: !!ds && /ba màu|tam sắc|trichro/u.test(thuong(ds)),
    adr: (q.truc ?? he) === 'dang-huong' && coKhongPhuDinh(b.nhanBiet, RE_ADR),
    luongTrucDiThuong: (q.truc ?? he) !== 'dang-huong' && RE_LT_DT.test(thuong(b.nhanBiet)),
    // Lân quang dưới UV: bỏ mệnh đề nói tia X (hiddenite), bỏ mệnh đề do nhuộm/phủ (san hô, fluorite phủ lớp).
    lanQuang: menhKhop(b.than, /lân quang|phosphoresc/u).some((m) => !/tia x|x-ray|nhuộm|phủ lớp/u.test(m)),
    tanSac: soTanSac(ts),
    uvDai: gop(uv.dai),
    uvNgan: gop(uv.ngan),
    uvChung: gop(uv.chung),
    quangTinh: q.truc ? { ...q, tu: 'bai' } : { truc: he, dau: null, tu: he ? 'he-tinh-the' : null },
    quangTinhHe: he,
  };
}

/** Điều kiện nhân đôi theo quyết định 4 (đúng chữ) và bản rộng (đề nghị gửi A1). */
export const nhanDoiQd4 = (k: KyVong) => k.coSoLuongChiet && k.nhanDoiChu;
export const nhanDoiRong = (k: KyVong) => k.coSoLuongChiet && k.nhanDoiRong;

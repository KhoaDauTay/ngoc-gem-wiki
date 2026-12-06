// Màu đa sắc từ chữ của bài (đợt hiệu ứng 3D, docs/phien-ban/hieu-ung-3d-ke-hoach.md mục 3.6).
// Tách dòng "Đa sắc" của bảng "Nhận biết & kiểm định" thành 2–3 màu trục bằng một TỪ ĐIỂN CỐ ĐỊNH tên màu → sRGB.
// Mã màu là quy ước trình bày (quyết định 8), không phải số đo; mỗi màu trả về giữ nguyên cụm chữ của bài (`chu`) để
// truy được về một từ trong bài. Không tách được thì `tuBai: false`: nơi vẽ dùng màu thân đá ± độ sáng và ghi
// "bài không ghi màu" (không bịa màu, thôi xoay hue ±28° như V15).
// Thuần TS, không DOM: dùng được ở xuat-du-lieu.ts (lúc build) và trong script kiểm.
import { cuongTheoChu } from './bang-kiem-dinh.ts';

export type MauTruc = {
  /** Cụm chữ của bài cho trục này (chưa che tên), vd. "đỏ ánh tím". */
  chu: string;
  /** Tên màu gốc trong từ điển (từ đầu tiên của cụm), vd. "đỏ". */
  ten: string;
  hex: string;
};
export type MauDaSac = {
  /** 2 hoặc 3 màu trục; rỗng khi không tách được. */
  mau: MauTruc[];
  /** Bài ghi "ba màu" hoặc liệt kê đủ ba trục. */
  baMau: boolean;
  /** Cường độ đa sắc theo chữ mức độ của bài (quyết định 8); null = bài không ghi mức độ. */
  cuong: number | null;
  /** false = không tách được ≥ 2 màu: nơi vẽ dùng màu thân đá ± độ sáng, ghi "bài không ghi màu". */
  tuBai: boolean;
};

type RGB = [number, number, number];
/**
 * Từ điển cố định (dài trước khi khớp). Tên ghép thông dụng được khai riêng để khỏi pha hai sắc theo luật chung.
 * Gồm cả "không màu"/"trắng"/"xám" (trục không màu là một màu trục hợp lệ).
 */
const TU_DIEN: [string, string][] = [
  ['gần như không màu', '#eeeeea'], ['gần không màu', '#eeeeea'], ['không màu', '#f2f2ee'],
  ['lục ngọc lục bảo', '#1f8a5c'], ['lục ô liu', '#7a8a35'], ['lam oải hương', '#8a7fc8'], ['tím oải hương', '#9a7fc8'],
  ['lam trời', '#5a9be0'], ['lam da trời', '#5a9be0'], ['lam coban', '#2347b8'], ['nâu quế', '#8b4a22'],
  ['vàng kim', '#d4a520'], ['vàng chanh', '#d6d33a'], ['đỏ hồng ngọc', '#b0103a'], ['đỏ tía', '#9c1f5a'],
  ['xanh lam', '#2f5fb3'], ['xanh dương', '#2f5fb3'], ['xanh lục', '#3f9a4a'], ['xanh lá', '#3f9a4a'],
  ['trắng', '#f6f6f3'], ['xám', '#9a9a9a'], ['đen', '#222222'],
  ['đỏ', '#c62828'], ['cam', '#e8792b'], ['vàng', '#e8c22e'], ['lục', '#3f9a4a'], ['lam', '#2f5fb3'],
  ['tím', '#7b3fa6'], ['tía', '#8e2a7a'], ['hồng', '#e07aa0'], ['nâu', '#7a4a2a'], ['xanh', '#2f7f9f'],
];
const thuong = (s: string) => s.normalize('NFC').toLocaleLowerCase('vi');
const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE_MAU = new RegExp(String.raw`(?<!\p{L})(${TU_DIEN.map(([t]) => thoat(t)).join('|')})(?!\p{L})`, 'gu');
const HEX = new Map(TU_DIEN);

const docHex = (h: string): RGB => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const raHex = (c: RGB) => `#${c.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('')}`;
const tron = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;
const TRANG: RGB = [255, 255, 255];
const DEN: RGB = [0, 0, 0];

/**
 * Một cụm chữ → màu. Từ màu đầu tiên là gốc; từ màu sau (có "ánh" thì 0,3, không thì 0,4) pha vào; "nhạt" pha trắng,
 * "đậm"/"sẫm" pha đen ("rất" mạnh hơn). "X đến Y", "X hoặc Y" chỉ lấy X (vế bài ghi trước). null = cụm không có từ màu.
 */
export function mauTuCum(cum: string): MauTruc | null {
  const t = thuong(cum).split(/\s+(?:đến|tới|hoặc|hay)\s+/u)[0];
  const tatCa = [...t.matchAll(RE_MAU)];
  if (!tatCa.length) return null;
  // Chỉ lấy chuỗi từ màu liền nhau (cách nhau bởi khoảng trắng hoặc "ánh"): "lục vàng ở mẫu lục vàng" → "lục vàng".
  const ds = [tatCa[0]];
  for (const m of tatCa.slice(1)) {
    const truoc = ds.at(-1)!;
    if (!/^\s*(?:ánh\s+)?$/u.test(t.slice(truoc.index! + truoc[1].length, m.index))) break;
    ds.push(m);
  }
  let c = docHex(HEX.get(ds[0][1])!);
  for (const m of ds.slice(1)) {
    const truoc = t.slice(0, m.index).trimEnd();
    c = tron(c, docHex(HEX.get(m[1])!), /ánh$/u.test(truoc) ? 0.3 : 0.4);
  }
  const het = ds.at(-1)!.index! + ds.at(-1)![1].length;
  const duoi = t.slice(het).match(/^(?:\s+(?:rất\s+)?(?:nhạt|đậm|sẫm|thẫm)(?!\p{L}))?/u)![0];
  if (/rất nhạt/u.test(duoi)) c = tron(c, TRANG, 0.7);
  else if (/nhạt/u.test(duoi)) c = tron(c, TRANG, 0.45);
  if (/rất (?:đậm|sẫm)/u.test(duoi)) c = tron(c, DEN, 0.45);
  else if (/đậm|sẫm|thẫm/u.test(duoi)) c = tron(c, DEN, 0.3);
  return { chu: t.slice(ds[0].index, het + duoi.length).trim(), ten: ds[0][1], hex: raHex(c) };
}

/** Tách theo câu rồi theo ';' (ngoặc đã bỏ trước); giữ số câu để chỉ nối trục trong cùng một câu. */
const tachMenh = (s: string) =>
  s.split(/(?<=\.)\s+/u).flatMap((cau, i) =>
    cau.split(/;\s*/u).map((x) => ({ chu: x.replace(/[.\s]+$/u, '').trim(), cau: i })).filter((x) => x.chu));
/** Bỏ nhãn trước dấu ':' cuối cùng của mệnh đề ("đá hồng, tím: lam đậm…" → "lam đậm…"). */
const boNhan = (m: string) => m.slice(m.lastIndexOf(':') + 1).trim();
/** Một trục = phần trước dấu ',' / ' và ': tách danh sách màu trong một mệnh đề. */
const tachDanhSach = (m: string) => m.split(/\s*,\s*|\s+và\s+/u).map((x) => x.trim()).filter(Boolean);

/**
 * Tách màu trục từ chữ dòng "Đa sắc".
 * - Mệnh đề đầu tiên (sau nhãn ':') có từ màu là chỗ bắt đầu; mệnh đề nhãn chứa màu ("đá hồng, tím:") bị bỏ nhãn.
 * - Có '/' trong mệnh đề: mỗi vế là một trục. Không thì tách theo ',' và 'và'.
 * - Mệnh đề đầu chỉ ra 1 màu, hoặc bài ghi "ba màu" mà chưa đủ 3: các mệnh đề ';' tiếp theo (không có nhãn) là các trục sau.
 * - Chỉ một cụm "X đến Y": X và Y là hai màu.
 * - Không ghi "ba màu" mà liệt kê > 3 màu (màu thân đá, không phải trục) hay < 2 màu: không tách được.
 * - donTruc: đá đơn trục chỉ có hai màu trục, cắt về 2.
 */
export function tachMauDaSac(chu: string | null | undefined, o: { donTruc?: boolean } = {}): MauDaSac {
  const rong = (cuong: number | null): MauDaSac => ({ mau: [], baMau: false, cuong, tuBai: false });
  if (!chu) return rong(null);
  const goc = thuong(chu).replace(/\s*\([^()]*\)/g, '');
  const cuong = cuongTheoChu(goc)?.cuong ?? null;
  if (/^không( có)?\.?$/u.test(goc.trim())) return rong(null);
  const baMauBai = /(?<!\p{L})ba (?:màu|sắc)(?!\p{L})/u.test(goc);
  const menh = tachMenh(goc);
  const coMau = (s: string) => new RegExp(RE_MAU.source, 'u').test(s);
  const dau = menh.findIndex((m) => coMau(boNhan(m.chu)));
  if (dau < 0) return rong(cuong);
  const menhDau = boNhan(menh[dau].chu);
  const vat = (ds: string[]) => ds.map(mauTuCum).filter((x): x is MauTruc => !!x);
  /** Một trục là cả mệnh đề / vế '/': lấy cụm màu đầu tiên của danh sách ("không màu, vàng nhạt…" → "không màu"). */
  const vatTruc = (ds: string[]) => ds.map((x) => vat(tachDanhSach(x))[0]).filter((x): x is MauTruc => !!x);
  let mau = menhDau.includes('/') ? vatTruc(menhDau.split('/')) : vat(tachDanhSach(menhDau));
  if (!menhDau.includes('/') && (mau.length < 2 || (baMauBai && mau.length < 3))) {
    // Trục theo từng mệnh đề ';' tiếp theo trong cùng câu (mệnh đề có nhãn ':' là giống đá khác: dừng).
    const sau: string[] = [];
    for (const m of menh.slice(dau + 1)) {
      if (m.cau !== menh[dau].cau || m.chu.includes(':') || !coMau(m.chu)) break;
      sau.push(m.chu);
    }
    if (sau.length && (mau.length < 2 || sau.length + 1 >= 3)) {
      const truc = vatTruc([menhDau, ...sau]);
      if (truc.length >= 2) mau = truc;
    }
  }
  if (mau.length === 1) {
    // "tím đến đỏ cam": hai đầu khoảng là hai màu.
    const hai = menhDau.split(/\s+(?:đến|tới)\s+/u);
    if (tachDanhSach(menhDau).length === 1 && hai.length === 2) mau = vat(hai);
  }
  if (mau.length > 3 && !baMauBai) return rong(cuong);
  mau = mau.slice(0, baMauBai || mau.length === 3 ? 3 : 2);
  if (o.donTruc) mau = mau.slice(0, 2);
  if (mau.length < 2) return rong(cuong);
  return { mau, baMau: mau.length === 3, cuong, tuBai: true };
}

/** Màu thân đá ± độ sáng khi bài không ghi màu trục (hai ô cùng sắc, khác sáng tối theo cường độ). */
export function mauDuPhong(mauThan: string, cuong: number | null): [string, string] {
  const k = 0.12 + 0.18 * (cuong ?? 0.55);
  const c = docHex(/^#[0-9a-f]{6}$/i.test(mauThan) ? mauThan : '#888888');
  return [raHex(tron(c, DEN, k)), raHex(tron(c, TRANG, k))];
}

// Nhãn hàng trong bảng thân bài trang đá ("Chiết suất", "Kính quang phổ"…) → dụng cụ Xưởng đo được hàng đó.
// Thuần, không import gì ngoài kiểu: markdoc renderer (qua biến doHang) và frontmatter trang đá cùng dùng.
// Designer không phải làm gì: khớp theo chữ đầu nhãn, có dấu hay không dấu, có hay không thẻ thuật ngữ / chữ đậm.
import type { MaXuong } from './hop-dong.ts';

/** Bỏ dấu, chữ thường, gộp mọi ký tự không phải chữ/số thành một khoảng trắng. */
export const chuanHoaNhan = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Đầu nhãn (đã chuẩn hoá) → dụng cụ theo thứ tự ưu tiên; dụng cụ đầu tiên có dữ liệu cho đá được chọn.
// Khớp đầu nhãn nên "Kính quang phổ, pyrope crom", "Phát quang UV", "Lưỡng chiết, đa sắc" vẫn nhận ra.
const BANG: [string, MaXuong[]][] = [
  ['chiet suat', ['khuc-xa-ke']],
  ['luong chiet', ['khuc-xa-ke']],
  ['quang tinh', ['phan-cuc']],
  ['kinh phan cuc', ['phan-cuc']],
  ['da sac', ['luong-sac']],
  ['luong sac', ['luong-sac']],
  ['ty trong', ['can-thuy-tinh', 'chat-long']],
  ['phat quang', ['uv']],
  ['huynh quang', ['uv']],
  ['lan quang', ['uv']],
  ['kinh quang pho', ['quang-pho']],
  ['quang pho', ['quang-pho']],
  ['pho hap thu', ['quang-pho']],
  ['kinh loc chelsea', ['chelsea']],
  ['chelsea', ['chelsea']],
  ['bao the', ['hien-vi', 'kinh-lup']],
  ['cat khai', ['kinh-lup']],
  ['do cung', ['do-cung']],
];

/** Mọi dụng cụ ứng với nhãn, theo thứ tự ưu tiên; nhãn không đo được thì rỗng. */
export function maTheoNhan(nhan: string): MaXuong[] {
  const n = chuanHoaNhan(nhan);
  if (!n) return [];
  const hit = BANG.find(([dau]) => n === dau || n.startsWith(dau + ' '));
  return hit ? hit[1] : [];
}

/** Dụng cụ cho nút "Đo" của một hàng: dụng cụ đầu tiên có trong `coSan` (đã lọc coTrenMuc/canDuLieu). */
export function chonDungCuHang(nhan: string, coSan: Iterable<MaXuong>): MaXuong | null {
  const co = new Set(coSan);
  return maTheoNhan(nhan).find((m) => co.has(m)) ?? null;
}

/**
 * Nhãn hàng (ô đầu mỗi hàng dưới dòng kẻ |---|---|) của mọi bảng ≥ 2 cột trong thân bài Markdoc, kể cả bảng
 * "Chung | Mẫu Tây Nguyên". Bỏ thẻ {% … %} và dấu nhấn ** * _ `. Cùng điều kiện với renderer bảng trong markdoc.config.mjs.
 */
export function nhanHangBang(body: string): string[] {
  const dong = body.split(/\r?\n/);
  const ra: string[] = [];
  const o = (d: string) => d.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/);
  for (let i = 1; i < dong.length; i++) {
    const ke = dong[i].trim();
    if (!/^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(ke)) continue;
    if (!dong[i - 1].trim().startsWith('|') || o(ke).length < 2) continue;
    for (let j = i + 1; j < dong.length && dong[j].trim().startsWith('|'); j++) {
      const nhan = (o(dong[j])[0] ?? '').replace(/\{%[^%]*%\}/g, '').replace(/[*_`]/g, '').trim();
      if (nhan) ra.push(nhan);
    }
  }
  return ra;
}

/** Dụng cụ có hàng trong bảng của bài → thứ tự hàng đầu tiên của nó (để xếp khối "Thử trong Xưởng"). */
export function maCoHang(body: string, coSan: Iterable<MaXuong>): Map<MaXuong, number> {
  const co = [...coSan];
  const ra = new Map<MaXuong, number>();
  for (const nhan of nhanHangBang(body)) {
    const m = chonDungCuHang(nhan, co);
    if (m && !ra.has(m)) ra.set(m, ra.size);
  }
  return ra;
}

/** Dụng cụ có hàng trong bảng lên trước, theo thứ tự hàng trong bài; phần còn lại giữ thứ tự cũ. */
export function xepTheoHang<T extends { ma: MaXuong }>(ds: T[], coHang: ReadonlyMap<MaXuong, number>): T[] {
  const co = ds.filter((t) => coHang.has(t.ma)).sort((a, b) => coHang.get(a.ma)! - coHang.get(b.ma)!);
  return [...co, ...ds.filter((t) => !coHang.has(t.ma))];
}

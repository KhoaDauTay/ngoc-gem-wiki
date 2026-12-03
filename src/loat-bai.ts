import { getCollection, getEntry } from 'astro:content';
import { DUONG_DAN } from './lua-chon';

type Loai = keyof typeof DUONG_DAN;
export const duongDan = (loai: Loai, id: string) => `${DUONG_DAN[loai]}${id}/`;

// Các loạt bài có chứa bài (loai, id), kèm danh sách bài đã đổi ra tên + đường dẫn.
// Thứ tự bài do designer sắp trong Keystatic (Sắp xếp > Loạt bài).
export async function loatChua(loai: Loai, id: string) {
  const ds = await getCollection('loatBai');
  const ket = [];
  for (const l of ds) {
    const vt = l.data.bai.findIndex((b) => b.discriminant === loai && b.value === id);
    if (vt < 0) continue;
    const bai = await Promise.all(
      l.data.bai.map(async (b) => {
        const e = await getEntry(b.discriminant as any, b.value);
        const d = e?.data as { ten?: string; mau?: string; kieu?: string } | undefined;
        return { href: duongDan(b.discriminant, b.value), ten: d?.ten ?? b.value, mau: d?.mau, kieu: d?.kieu };
      }),
    );
    ket.push({ id: l.id, ten: l.data.ten, bai, vt });
  }
  return ket;
}

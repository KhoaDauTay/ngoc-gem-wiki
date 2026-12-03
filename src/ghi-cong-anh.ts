import { getCollection } from 'astro:content';

export type GhiCong = { tacGia?: string; giayPhep?: string; nguonAnh?: string };

let bang: Map<string, GhiCong> | undefined;

/** Tra ghi công theo đường dẫn ảnh (/images/thu-vien/<ma>/anh.jpg). Ảnh của chủ dự án thì không có. */
export async function layGhiCong(src: string): Promise<GhiCong | undefined> {
  bang ??= new Map(
    (await getCollection('thuVien'))
      .filter((e) => e.data.tacGia || e.data.giayPhep)
      .map((e) => [e.data.anh, { tacGia: e.data.tacGia, giayPhep: e.data.giayPhep, nguonAnh: e.data.nguonAnh }]),
  );
  return bang.get(src);
}

/** Chuỗi ghi công ngắn: "Ảnh: Tác giả, CC BY-SA 4.0, Wikimedia Commons". */
export const chuGhiCong = (g: GhiCong) =>
  ['Ảnh: ' + (g.tacGia ?? 'không rõ tác giả'), g.giayPhep, g.nguonAnh?.includes('wikimedia.org') ? 'Wikimedia Commons' : undefined]
    .filter(Boolean)
    .join(', ');

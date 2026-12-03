// Gom mọi chấm cho bản đồ thế giới: collection `noiXuatHien` (nước ngoài và vài nơi ở Việt Nam)
// cộng với các mỏ Việt Nam trong collection `mo` (đá lấy từ trường "Mỏ ở Việt Nam" của từng trang đá).
import { getCollection, type CollectionEntry } from 'astro:content';

export interface Diem {
  id: string;
  ten: string;
  quocGia: string;
  viDo: number;
  kinhDo: number;
  da: string[];
  moTa?: string;
  /** Mỏ Việt Nam có trang riêng /mo/<slug>/; nơi khác dẫn tới mục trong danh sách ở /mo/. */
  trang?: string;
  nguon: CollectionEntry<'noiXuatHien'>['data']['nguon'];
}

export const VIET_NAM = 'Việt Nam';
export const neo = (id: string) => `noi-${id}`;
export const duongDan = (d: Diem) => d.trang ?? `/mo/#${neo(d.id)}`;

export async function layDiem(): Promise<Diem[]> {
  const [noi, mo, da] = await Promise.all([getCollection('noiXuatHien'), getCollection('mo'), getCollection('da')]);
  const tuNoi: Diem[] = noi.map((n) => ({ id: n.id, ...n.data, quocGia: n.data.quocGia.trim() }));
  const tuMo: Diem[] = mo.flatMap((m) =>
    m.data.viDo != null && m.data.kinhDo != null
      ? [{
          id: `mo-${m.id}`,
          // Chỉ thêm "(tỉnh)" khi khác tên mỏ, tránh "Bình Thuận (Bình Thuận)".
          ten: m.data.tinh && m.data.tinh !== m.data.ten ? `${m.data.ten} (${m.data.tinh})` : m.data.ten,
          quocGia: VIET_NAM,
          viDo: m.data.viDo,
          kinhDo: m.data.kinhDo,
          da: da.filter((d) => d.data.mo.includes(m.id)).map((d) => d.id),
          moTa: m.data.moTa,
          trang: `/mo/${m.id}/`,
          nguon: m.data.nguon,
        }]
      : []
  );
  // Bỏ mã đá không còn tồn tại (đá bị xoá hoặc đổi đường dẫn) để không hiện chip rỗng.
  const coDa = new Set(da.map((d) => d.id));
  return [...tuMo, ...tuNoi].map((d) => ({ ...d, da: d.da.filter((x) => coDa.has(x)) }));
}

/** Nhóm theo quốc gia: Việt Nam đứng đầu, còn lại theo bảng chữ cái tiếng Việt. */
export function theoQuocGia(ds: Diem[]) {
  const nhom = new Map<string, Diem[]>();
  for (const d of ds) nhom.set(d.quocGia, [...(nhom.get(d.quocGia) ?? []), d]);
  return [...nhom.entries()]
    .map(([quocGia, diem]) => ({ quocGia, diem: diem.sort((a, b) => a.ten.localeCompare(b.ten, 'vi')) }))
    .sort((a, b) => (a.quocGia === VIET_NAM ? -1 : b.quocGia === VIET_NAM ? 1 : a.quocGia.localeCompare(b.quocGia, 'vi')));
}

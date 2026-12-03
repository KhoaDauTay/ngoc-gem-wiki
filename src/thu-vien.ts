import { getCollection } from 'astro:content';

// Đổi danh sách mã ảnh (field thuVien) thành ảnh hiển thị được, giữ đúng thứ tự designer chọn.
export async function layAnhThuVien(ids: string[]) {
  const tv = new Map((await getCollection('thuVien')).map((e) => [e.id, e.data]));
  return ids.flatMap((id) => {
    const a = tv.get(id);
    return a ? [{ src: a.anh, alt: a.ten }] : [];
  });
}

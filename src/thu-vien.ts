import { getCollection } from 'astro:content';
import type { GhiCong } from './ghi-cong-anh';

/**
 * Ghi công bản ngắn: "Ảnh: Tác giả, CC BY-SA 4.0". Bỏ chữ "Wikimedia Commons" vì cả dòng là link tới trang Commons
 * (giấy phép CC BY chấp nhận nguồn dạng link). Ảnh của chủ dự án (không tác giả, không giấy phép) → undefined.
 */
export const chuGhiCongNgan = (g: GhiCong | undefined) =>
  g && (g.tacGia || g.giayPhep) ? ['Ảnh: ' + (g.tacGia ?? 'không rõ tác giả'), g.giayPhep].filter(Boolean).join(', ') : undefined;

type ThongTin = { ghiCong?: string; nguonAnh?: string; loai?: string };
let bang: Map<string, ThongTin> | undefined;

/** Tra ghi công ngắn, link nguồn và loại ảnh theo đường dẫn ảnh (/images/thu-vien/<ma>/anh.jpg). */
export async function layThongTinAnh(src: string): Promise<ThongTin> {
  bang ??= new Map(
    (await getCollection('thuVien')).map((e) => [
      e.data.anh,
      { ghiCong: chuGhiCongNgan(e.data), nguonAnh: e.data.nguonAnh, loai: e.data.loai },
    ]),
  );
  return bang.get(src) ?? {};
}

// Đổi danh sách mã ảnh (field thuVien) thành ảnh hiển thị được, giữ đúng thứ tự designer chọn.
export async function layAnhThuVien(ids: string[]) {
  const tv = new Map((await getCollection('thuVien')).map((e) => [e.id, e.data]));
  return ids.flatMap((id) => {
    const a = tv.get(id);
    return a ? [{ src: a.anh, alt: a.ten, ghiCong: chuGhiCongNgan(a), nguonAnh: a.nguonAnh, loai: a.loai }] : [];
  });
}

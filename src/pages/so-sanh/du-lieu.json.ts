// Dữ liệu trang /so-sanh/, sinh lúc build thành file tĩnh /so-sanh/du-lieu.json (tải khi trang mở),
// để HTML trang chỉ chứa cặp mặc định. Gồm: các hàng thông số đã dựng sẵn chữ (giống hệt BangSoSanh)
// và các mục deNham đã nối với trang đá có chữ cách phân biệt. Không chứa tinNguong.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { layHang, layCapNham } from '../../so-sanh';
import { soTenChinh, tenVietRieng } from '../../ten-da';

export const prerender = true;

export const GET: APIRoute = async () => {
  const ds = (await getCollection('da')).sort((a, b) => soTenChinh(a.data, b.data));
  const hang = await layHang();
  const duLieu = {
    hang: hang.map((h) => ({ khoa: h.khoa, nhan: h.nhan })),
    // o: khoá hàng → [chữ] hoặc [chữ, 1] khi là ô ghi chú "không áp dụng"; hàng thiếu số liệu thì không có khoá.
    da: ds.map((d) => {
      const o: Record<string, [string] | [string, 1]> = {};
      for (const h of hang) {
        const v = h.lay(d);
        if (v) o[h.khoa] = v.ghiChu ? [v.chu, 1] : [v.chu];
      }
      const tenViet = tenVietRieng(d.data);
      return { id: d.id, ten: d.data.ten, ...(tenViet ? { tenViet } : {}), mau: d.data.mau, o };
    }),
    cap: await layCapNham(ds),
  };
  return new Response(JSON.stringify(duLieu), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};

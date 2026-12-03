// File SVG tĩnh cho mỗi loại đá: /icon-da/<id>.svg (bản thường, dùng từ 40px) và /icon-da/<id>-nho.svg
// (bản nét dày, dùng dưới 40px). Trình duyệt cache được, trang dùng <img> thay cho SVG nhúng.
// Dùng ở /nhom/, /so-sanh/ (đá chọn thêm) và game.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { veIcon } from '../../icon-da';

export const prerender = true;

export const getStaticPaths = (async () => {
  const da = await getCollection('da');
  return da.flatMap((d) => [false, true].map((nho) => ({
    params: { ten: nho ? `${d.id}-nho` : d.id },
    props: { mau: d.data.mau, kieu: d.data.kieu, nho },
  })));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(veIcon(props as { mau: string; kieu?: string; nho: boolean }), {
    headers: { 'Content-Type': 'image/svg+xml' },
  });

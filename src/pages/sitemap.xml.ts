// Sitemap tự sinh, không cần gói @astrojs/sitemap: trang tĩnh trong src/pages (trừ trang động, 404, /icon)
// và mọi trang đá, chủ đề, nhóm, mỏ, thuật ngữ. Khai trong public/robots.txt.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const prerender = true;

const KHONG_DUA = new Set(['/404/', '/icon/', '/ngoai-tuyen/']);

export const GET: APIRoute = async ({ site }) => {
  const goc = site ?? new URL('https://ngoc-gem-wiki.vercel.app');
  const trangTinh = Object.keys(import.meta.glob('./**/*.astro'))
    .filter((f) => !f.includes('['))
    .map((f) => f.slice(1).replace(/\.astro$/, '').replace(/(^|\/)index$/, '$1'))
    .map((d) => (d.endsWith('/') ? d : `${d}/`))
    .filter((d) => !KHONG_DUA.has(d));
  const [da, chuDe, nhom, mo, thuatNgu] = await Promise.all([
    getCollection('da'), getCollection('chuDe'), getCollection('nhom'), getCollection('mo'), getCollection('thuatNgu'),
  ]);
  const duong = [
    ...trangTinh,
    ...da.map((e) => `/da/${e.id}/`),
    ...chuDe.map((e) => `/chu-de/${e.id}/`),
    ...nhom.map((e) => `/nhom/${e.id}/`),
    ...mo.map((e) => `/mo/${e.id}/`),
    ...thuatNgu.map((e) => `/thuat-ngu/${e.id}/`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...new Set(duong)].sort().map((d) => `  <url><loc>${new URL(d, goc).href}</loc></url>`).join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

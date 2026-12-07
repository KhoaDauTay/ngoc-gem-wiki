// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import vercel from '@astrojs/vercel';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Font tự host (Fonts API của Astro): tải từ Google lúc build, phục vụ từ /_astro/fonts.
// Chỉ hai tập con latin + vietnamese (không latin-ext). Hai mục cùng name + cssVariable
// được Astro gộp làm một họ, để chỉ khai báo đúng các kiểu đang dùng (không nhân chéo
// mọi độ đậm với nghiêng). Literata không khai trục opsz nên lấy bản mặc định.
/** @type {[string, ...string[]]} */
const tapCon = ['latin', 'vietnamese'];
const beVietnam = { name: 'Be Vietnam Pro', cssVariable: '--font-be-vietnam-pro', provider: fontProviders.google(), subsets: tapCon, fallbacks: ['system-ui', 'sans-serif'] };
const literata = { name: 'Literata', cssVariable: '--font-literata', provider: fontProviders.google(), subsets: tapCon, fallbacks: ['Georgia', 'serif'] };

// Cache trình duyệt cho tệp tĩnh không có hash trong tên (/_astro/ đã được adapter đặt immutable).
// Ảnh Thư viện có thể bị thay cùng tên khi designer sửa, nên chỉ giữ 1 ngày, sau đó dùng bản cũ trong lúc hỏi lại.
const CACHE_DAI = 'public, max-age=86400, stale-while-revalidate=604800';
const DUONG_CACHE = ['/images/', '/icon-da/', '/ban-do/', '/logo.svg', '/favicon.svg'];

// Ghi thêm vào .vercel/output/config.json sau khi adapter Vercel viết xong (adapter chạy hook trước):
// 1. header cache cho DUONG_CACHE;
// 2. chuyển hướng 308 thật cho các trang chuyển hướng tĩnh ở src/pages/[...cu].astro, khớp cả dạng có và
//    không có dấu / cuối. Danh sách đọc thẳng từ HTML đã build nên chỉ cần sửa bảng trong [...cu].astro.
// Làm ở đây thay vì vercel.json: dự án deploy qua Build Output API, config.json do adapter sinh ra là nơi
// Vercel đọc route; ghi thẳng vào đó thì chắc chắn có hiệu lực.
/** @param {string} s */
const thoat = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
/**
 * @param {string} thuMuc
 * @param {string} [goc]
 * @param {[string, string][]} [kq]
 * @returns {Promise<[string, string][]>}
 */
async function timChuyenHuong(thuMuc, goc = thuMuc, kq = []) {
  for (const muc of await readdir(thuMuc, { withFileTypes: true })) {
    const duong = join(thuMuc, muc.name);
    if (muc.isDirectory()) {
      if (!['_astro', 'images', 'pagefind', 'icon-da', 'ban-do'].includes(muc.name)) await timChuyenHuong(duong, goc, kq);
    } else if (muc.name === 'index.html') {
      const html = await readFile(duong, 'utf8');
      const m = html.match(/<meta http-equiv="refresh" content="0; url=([^"]+)"/);
      if (m) kq.push(['/' + relative(goc, thuMuc).split(sep).join('/'), m[1]]);
    }
  }
  return kq;
}
/** @type {import('astro').AstroIntegration} */
const cauHinhVercel = {
  name: 'ngoc-cau-hinh-vercel',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const tep = fileURLToPath(new URL('./.vercel/output/config.json', import.meta.url));
      // Đọc HTML từ thư mục build (`dir`), không từ .vercel/output/static: adapter xoá rỗng thư mục đó
      // trong hook của nó, và bước chép tệp tĩnh sang (integration adapter thêm vào cuối) chạy sau hook này.
      const tinh = fileURLToPath(dir);
      let cauHinh;
      try { cauHinh = JSON.parse(await readFile(tep, 'utf8')); } catch { return; }
      const chuyen = await timChuyenHuong(tinh);
      const them = [
        ...chuyen.map(([cu, moi]) => ({ src: `^${thoat(cu)}/?$`, headers: { Location: moi }, status: 308 })),
        ...DUONG_CACHE.map((d) => ({
          src: d.endsWith('/') ? `^${thoat(d)}(.*)$` : `^${thoat(d)}$`,
          headers: { 'cache-control': CACHE_DAI },
          continue: true,
        })),
      ];
      const i = cauHinh.routes.findIndex((/** @type {{ handle?: string }} */ r) => r.handle === 'filesystem');
      cauHinh.routes.splice(i === -1 ? 0 : i, 0, ...them);
      await writeFile(tep, JSON.stringify(cauHinh, null, 2));
      logger.info(`Đã thêm ${chuyen.length} chuyển hướng và ${DUONG_CACHE.length} header cache vào config.json`);
    },
  },
};

// Trang web là site tĩnh; riêng /keystatic và /api/keystatic chạy server trên Vercel.
export default defineConfig({
  site: 'https://ngoc-gem-wiki.vercel.app',
  integrations: [react(), markdoc(), keystatic(), cauHinhVercel],
  adapter: vercel(),
  fonts: [
    { ...beVietnam, weights: [400, 500, 600], styles: ['normal'] },
    { ...beVietnam, weights: [400], styles: ['italic'] },
    { ...literata, weights: [500, 600], styles: ['normal'] },
    { ...literata, weights: [400], styles: ['italic'] },
  ],
});

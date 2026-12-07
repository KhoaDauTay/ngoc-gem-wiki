// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import vercel from '@astrojs/vercel';
import { AstroPWAIntegration } from '@vite-pwa/astro';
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
      thuMucTinh = tinh;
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
        // Service worker và manifest PWA: luôn hỏi lại máy chủ, để bản build mới đến tay người đọc ngay.
        ...['/sw.js', '/manifest.webmanifest'].map((d) => ({
          src: `^${thoat(d)}$`,
          headers: { 'cache-control': 'public, max-age=0, must-revalidate' },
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

// ---------------------------------------------------------------------------------------------------
// PWA (chơi offline) bằng @vite-pwa/astro, chiến lược generateSW. Ghi lý do ở decision.md (2026-12-07, PWA).
// - Precache chỉ "vỏ" Phòng kiểm định: HTML + JSON của /phong-kiem-dinh/** (trừ Xưởng), trang /ngoai-tuyen/, và đúng các
//   tệp /_astro (JS, CSS, font) mà các trang đó nạp (lần theo import). Bài viết, ảnh, Keystatic không precache.
// - Trang khác: network-first (có mạng là bản mới nhất; mất mạng thì bản đã xem, chưa xem thì /ngoai-tuyen/).
// - Không đụng /keystatic, /api (OAuth Keystatic), /pagefind: không có luật nào khớp, request đi thẳng ra mạng.
// - registerType 'prompt': SW mới chờ, Base.astro hiện "Có bản mới" + nút "Tải lại" (không tự tải lại giữa ca chơi).
// ---------------------------------------------------------------------------------------------------
/** Thư mục tĩnh Astro vừa build (đặt trong hook build:done của cauHinhVercel, chạy trước hook của PWA). */
let thuMucTinh = '';
const TRAN_MOT_TEP = 700 * 1024; // chunk three (~600 KB) lọt; keystatic-page (~2,8 MB) không
// Tổng precache (chưa nén) vượt mức này thì in cảnh báo lúc build. 2026-12: ~3,2 MB chưa nén, ~1,05 MB gzip,
// trong đó JSON dữ liệu game ~1,25 MB và lớn dần theo số đá.
const TRAN_TONG = 4 * 1024 * 1024;

/** Chunk chỉ nạp khi URL có cờ thử (?hauky=pp, ?mayquay=cc, ?debug=gui): không precache, kẻo mọi người chơi tải về. */
const CHUNK_THEO_CO = /_astro\/(?:hau-ky-pp|may-quay-cc|go-loi|lil-gui|stats-gl)[.-]/;

/**
 * Lọc danh sách precache: tệp /_astro chỉ giữ cái các trang HTML trong danh sách thực sự nạp (thẻ trong HTML,
 * url() trong CSS, import tĩnh/động trong JS), để chunk của Keystatic hay của trang khác không lọt vào.
 * Đổi `x/index.html` thành `x/` cho khớp URL thật của site (luôn có / cuối).
 * @param {{ url: string, revision: string | null, size: number }[]} ds
 */
async function locPrecache(ds) {
  if (!thuMucTinh) throw new Error('PWA: chưa biết thư mục build (hook của ngoc-cau-hinh-vercel phải chạy trước)');
  const coTrongDs = new Set(ds.map((e) => e.url));
  const ref = /\/?_astro\/[\w./-]+?\.(?:js|css|woff2)/g;
  const refTuongDoi = /["'`]\.\/([\w.-]+\.(?:js|css))["'`]/g;
  /** @type {Set<string>} */
  const can = new Set();
  /** @type {string[]} */
  const hang = ds.filter((e) => e.url.endsWith('.html')).map((e) => e.url);
  while (hang.length) {
    const url = /** @type {string} */ (hang.pop());
    const noiDung = await readFile(join(thuMucTinh, url), 'utf8');
    const thay = [...noiDung.matchAll(ref)].map((m) => m[0].replace(/^\//, ''));
    if (url.startsWith('_astro/')) thay.push(...[...noiDung.matchAll(refTuongDoi)].map((m) => `_astro/${m[1]}`));
    for (const t of thay) {
      if (can.has(t) || !coTrongDs.has(t) || CHUNK_THEO_CO.test(t)) continue;
      can.add(t);
      if (!t.endsWith('.woff2')) hang.push(t);
    }
  }
  const manifest = ds
    .filter((e) => !e.url.startsWith('_astro/') || can.has(e.url))
    .map((e) => (e.url.endsWith('index.html') ? { ...e, url: e.url.slice(0, -'index.html'.length) } : e));
  const tong = manifest.reduce((s, e) => s + e.size, 0);
  const warnings = tong > TRAN_TONG ? [`PWA: precache ${(tong / 1024).toFixed(0)} KB, vượt ${TRAN_TONG / 1024} KB`] : [];
  console.log(`[pwa] precache ${manifest.length} tệp, ${(tong / 1024).toFixed(0)} KB`);
  return { manifest, warnings };
}

/** @param {string} tenCache @param {number} soMuc */
const hetHan = (tenCache, soMuc) => ({
  cacheName: tenCache,
  expiration: { maxEntries: soMuc, maxAgeSeconds: 30 * 24 * 3600, purgeOnQuotaError: true },
  cacheableResponse: { statuses: [200] },
});

const pwa = AstroPWAIntegration({
  registerType: 'prompt',
  injectRegister: false, // Base.astro tự đăng ký qua virtual:pwa-register (Astro không qua transformIndexHtml)
  includeManifestIcons: true,
  maximumFileSizeToCacheInBytes: TRAN_MOT_TEP,
  throwMaximumFileSizeToCacheInBytes: false, // du-lieu.json lớn dần theo nội dung: bỏ khỏi precache, không làm hỏng build
  manifest: {
    name: 'Ngọc',
    short_name: 'Ngọc',
    description: 'Sổ tay đá quý tiếng Việt: kiến thức ngọc học và Phòng kiểm định chơi được khi không có mạng.',
    lang: 'vi',
    dir: 'ltr',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    theme_color: '#f2f4f1',
    background_color: '#f2f4f1',
    icons: [
      { src: '/pwa/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  },
  generateSW: {
    globPatterns: [
      'phong-kiem-dinh/**/*.{html,json}',
      'ngoai-tuyen/index.html',
      'lich-su/index.html', // Sổ mẫu (/phong-kiem-dinh/so-mau/ chuyển sang đây)
      'xuong/*.svg', // icon dụng cụ ở trang Phòng kiểm định
      '_astro/**/*.{js,css,woff2}',
      'ban-do/the-gioi.svg',
      'logo.svg', // favicon.svg đã vào qua icon của manifest (thêm lần nữa là trùng URL, SW cài lỗi)
    ],
    // Xưởng (21 trang dụng cụ, ~650 KB HTML + JS riêng) không precache: trang nào đã mở thì luật runtime giữ lại.
    globIgnores: ['**/keystatic*', 'phong-kiem-dinh/xuong/**'],
    manifestTransforms: [locPrecache],
    // Mặc định plugin đặt navigateFallback '/' (kiểu SPA): mọi điều hướng, kể cả /keystatic và callback OAuth,
    // sẽ nhận trang chủ. Site nhiều trang nên tắt hẳn; trang chưa xem khi mất mạng do luật dưới lo.
    navigateFallback: null,
    // Trang game đọc tham số (?dapan=, ?nguon=…) bằng JS: cùng một HTML cho mọi tham số.
    ignoreURLParametersMatching: [/.*/],
    cleanupOutdatedCaches: true,
    clientsClaim: false,
    skipWaiting: false,
    runtimeCaching: [
      {
        // Điều hướng: mạng trước. Chờ mạng tối đa 5 s rồi mới dùng bản đã lưu (bản lưu vẫn được cập nhật khi mạng về).
        // Hàm urlPattern được chép nguyên văn vào sw.js: không dùng biến ngoài hàm (regex viết thẳng tại đây).
        urlPattern: ({ request, url, sameOrigin }) =>
          sameOrigin && request.mode === 'navigate' && !/^\/(keystatic|api|pagefind)(\/|$)/.test(url.pathname),
        handler: 'NetworkFirst',
        options: { ...hetHan('ngoc-trang', 60), networkTimeoutSeconds: 5, precacheFallback: { fallbackURL: '/ngoai-tuyen/' } },
      },
      {
        // JS/CSS/font có hash trong tên: không bao giờ đổi nội dung, lấy cache trước.
        urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/_astro/') && !url.pathname.startsWith('/_astro/keystatic'),
        handler: 'CacheFirst',
        options: hetHan('ngoc-astro', 120),
      },
      {
        // Ảnh, icon đá, bản đồ: có thể bị thay cùng tên → dùng bản lưu, đồng thời hỏi lại mạng.
        urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/(images|icon-da|ban-do)\//.test(url.pathname),
        handler: 'StaleWhileRevalidate',
        options: hetHan('ngoc-anh', 200),
      },
    ],
  },
});

// Trang web là site tĩnh; riêng /keystatic và /api/keystatic chạy server trên Vercel.
export default defineConfig({
  site: 'https://ngoc-gem-wiki.vercel.app',
  integrations: [react(), markdoc(), keystatic(), cauHinhVercel, pwa],
  // Tệp tĩnh build thẳng vào dist/ (mặc định dist/client/). @vite-pwa/astro quét outDir khi `output` không phải
  // 'server' (ở đây để mặc định, chỉ /keystatic chạy server), nên hai thư mục phải trùng. Adapter Vercel vẫn chép
  // thư mục này sang .vercel/output/static, phần server nằm ở .vercel/output/server.
  build: { client: './' },
  adapter: vercel(),
  // Worktree của agent (.claude/worktrees) và bản build không thuộc mã nguồn: dev server không theo dõi, kẻo một lần
  // build trong worktree làm dev server nạp lại liên tục.
  vite: { server: { watch: { ignored: ['**/.claude/**', '**/.vercel/**', '**/dist/**'] } } },
  fonts: [
    { ...beVietnam, weights: [400, 500, 600], styles: ['normal'] },
    { ...beVietnam, weights: [400], styles: ['italic'] },
    { ...literata, weights: [500, 600], styles: ['normal'] },
    { ...literata, weights: [400], styles: ['italic'] },
  ],
});

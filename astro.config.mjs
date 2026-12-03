// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import vercel from '@astrojs/vercel';

// Font tự host (Fonts API của Astro): tải từ Google lúc build, phục vụ từ /_astro/fonts.
// Chỉ hai tập con latin + vietnamese (không latin-ext). Hai mục cùng name + cssVariable
// được Astro gộp làm một họ, để chỉ khai báo đúng các kiểu đang dùng (không nhân chéo
// mọi độ đậm với nghiêng). Literata không khai trục opsz nên lấy bản mặc định.
const tapCon = ['latin', 'vietnamese'];
const beVietnam = { name: 'Be Vietnam Pro', cssVariable: '--font-be-vietnam-pro', provider: fontProviders.google(), subsets: tapCon, fallbacks: ['system-ui', 'sans-serif'] };
const literata = { name: 'Literata', cssVariable: '--font-literata', provider: fontProviders.google(), subsets: tapCon, fallbacks: ['Georgia', 'serif'] };

// Trang web là site tĩnh; riêng /keystatic và /api/keystatic chạy server trên Vercel.
export default defineConfig({
  integrations: [react(), markdoc(), keystatic()],
  adapter: vercel(),
  fonts: [
    { ...beVietnam, weights: [400, 500, 600], styles: ['normal'] },
    { ...beVietnam, weights: [400], styles: ['italic'] },
    { ...literata, weights: [500, 600], styles: ['normal'] },
    { ...literata, weights: [400], styles: ['italic'] },
  ],
});

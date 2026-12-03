// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';

// ponytail: trang soạn bài /keystatic chỉ bật khi `npm run dev` (storage local) để bản build là site tĩnh.
// Khi chuyển Keystatic sang storage github: thêm adapter (vd. @astrojs/netlify) và luôn bật keystatic().
const isDev = process.argv.includes('dev');

export default defineConfig({
  integrations: [react(), markdoc(), ...(isDev ? [keystatic()] : [])],
});

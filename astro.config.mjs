// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import vercel from '@astrojs/vercel';

// Trang web là site tĩnh; riêng /keystatic và /api/keystatic chạy server trên Vercel.
export default defineConfig({
  // Bài cũ đã chuyển chỗ (loạt "Viên đá của…" thành trang đá, garnet/spodumene thành trang nhóm).
  redirects: {
    '/chu-de/vien-da-thach-anh-tim': '/da/thach-anh-tim/',
    '/chu-de/vien-da-ngoc-luc-bao': '/da/ngoc-luc-bao/',
    '/chu-de/vien-da-opal': '/da/opal/',
    '/chu-de/vien-da-garnet': '/da/ngoc-hong-luu/',
    '/chu-de/vien-da-mat-trang': '/da/da-mat-trang/',
    '/chu-de/vien-da-thach-anh-vang': '/da/thach-anh-vang/',
    '/chu-de/vien-da-howlite': '/da/howlite/',
    '/chu-de/vien-da-ngoc-lam': '/da/ngoc-lam/',
    '/chu-de/vien-da-mat-ho': '/da/mat-ho/',
    '/chu-de/garnet': '/nhom/garnet/',
    '/chu-de/nhom-spodumene': '/nhom/spodumene/',
  },
  integrations: [react(), markdoc(), keystatic()],
  adapter: vercel(),
});

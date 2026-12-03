// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import vercel from '@astrojs/vercel';

// Trang web là site tĩnh; riêng /keystatic và /api/keystatic chạy server trên Vercel.
export default defineConfig({
  integrations: [react(), markdoc(), keystatic()],
  adapter: vercel(),
});

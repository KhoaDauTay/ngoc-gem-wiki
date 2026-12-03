import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const nguon = z
  .array(z.object({ sach: z.string(), tacGia: z.string().optional(), trang: z.string().optional() }))
  .default([]);

// Phải khớp schema trong keystatic.config.ts.
const da = defineCollection({
  loader: glob({ pattern: '*.mdoc', base: './src/content/da' }),
  schema: z.object({
    ten: z.string(),
    tenEn: z.string().optional(),
    nhom: z.string().optional(),
    moTa: z.string().optional(),
    mau: z.string().default('#7B8C8A'),
    kieu: z.string().default('tron'),
    anh: z.string().nullish(),
    thuVien: z.array(z.string()).default([]),
    thongSo: z
      .object({
        congThuc: z.string().optional(),
        doCung: z.string().optional(),
        chietSuat: z.string().optional(),
        tyTrong: z.string().optional(),
        heTinhThe: z.string().optional(),
        anh: z.string().optional(),
      })
      .default({}),
    tinNguong: z.string().optional(),
    nguon,
  }),
});

const chuDe = defineCollection({
  loader: glob({ pattern: '*.mdoc', base: './src/content/chu-de' }),
  schema: z.object({
    ten: z.string(),
    loai: z.enum(['khoa-hoc', 'van-hoa', 'tin-nguong']).default('khoa-hoc'),
    moTa: z.string().optional(),
    anh: z.string().nullish(),
    thuVien: z.array(z.string()).default([]),
    boAnh: z.array(z.object({ anh: z.string().nullish(), chuThich: z.string().optional() })).default([]),
    daLienQuan: z.array(z.string()).default([]),
    nguon,
  }),
});

const thuVien = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/thu-vien' }),
  schema: z.object({
    ten: z.string(),
    anh: z.string(),
    nhom: z.string().optional(),
    loai: z.string().optional(),
    fileGoc: z.string().optional(),
  }),
});

export const collections = { da, chuDe, thuVien };

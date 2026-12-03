// Tạo bản ảnh nhỏ (WebP 240px cho thẻ, 480px, 960px) cho mọi ảnh trong public/images, chạy trước astro dev/build.
// Ảnh designer tải lên qua Keystatic cũng được xử lý vì Vercel chạy lại script này mỗi lần build.
// Kết quả: <ten>-240.webp, <ten>-480.webp, <ten>-960.webp cạnh ảnh gốc + src/anh-kich-thuoc.json (kích thước, bản có sẵn).
import sharp from 'sharp';
import { readdir, stat, writeFile } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';

const GOC = 'public/images';
const RONG = [240, 480, 960];
const anhGoc = /\.(jpe?g|png)$/i;

async function* duyet(dir) {
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) yield* duyet(p);
    else if (anhGoc.test(d.name)) yield p;
  }
}

const moiNhat = async (p) => (await stat(p).catch(() => null))?.mtimeMs ?? 0;
const ketQua = {};
let taoMoi = 0;

for await (const file of duyet(GOC)) {
  const meta = await sharp(file).metadata();
  const url = '/' + relative('public', file).replaceAll('\\', '/');
  const coBan = [];
  const tGoc = await moiNhat(file);
  for (const w of RONG) {
    if (meta.width <= w) continue; // không phóng to ảnh nhỏ
    const ra = file.slice(0, -extname(file).length) + `-${w}.webp`;
    if ((await moiNhat(ra)) < tGoc) {
      await sharp(file).resize({ width: w }).webp({ quality: 78 }).toFile(ra);
      taoMoi++;
    }
    coBan.push(w);
  }
  ketQua[url] = { w: meta.width, h: meta.height, nho: coBan };
}

await writeFile('src/anh-kich-thuoc.json', JSON.stringify(ketQua));
console.log(`anh-nho: ${Object.keys(ketQua).length} ảnh, tạo mới ${taoMoi} bản nhỏ`);

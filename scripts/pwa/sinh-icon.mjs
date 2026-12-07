// Sinh icon PNG cho PWA (manifest, apple-touch-icon) từ public/logo.svg. Chạy tay khi đổi logo:
//   node scripts/pwa/sinh-icon.mjs
// Kết quả nằm ở public/pwa/ và được commit (không chạy lúc build). Dùng sharp có sẵn (như scripts/anh-nho.mjs).
// - icon-<n>.png: nền trong, logo chiếm 92% bề rộng, căn giữa.
// - icon-maskable-512.png: nền --nen, logo nằm trong vùng an toàn (vòng tròn 80%), nên logo chỉ rộng 62%.
// - apple-touch-icon.png (180): iOS tô đen nền trong, nên cũng dùng nền --nen.
import sharp from 'sharp';
import { readFile, mkdir } from 'node:fs/promises';

const NEN = '#f2f4f1';
const svg = await readFile('public/logo.svg');
await mkdir('public/pwa', { recursive: true });

async function ve(canh, tiLe, nen, tep) {
  const rong = Math.round(canh * tiLe);
  const logo = await sharp(svg, { density: 1200 }).resize({ width: rong }).png().toBuffer();
  await sharp({ create: { width: canh, height: canh, channels: 4, background: nen ?? { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: logo, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(`public/pwa/${tep}`);
  console.log(`public/pwa/${tep}`);
}

await ve(192, 0.92, null, 'icon-192.png');
await ve(512, 0.92, null, 'icon-512.png');
await ve(512, 0.62, NEN, 'icon-maskable-512.png');
await ve(180, 0.8, NEN, 'apple-touch-icon.png');

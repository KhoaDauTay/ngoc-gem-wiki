// Mở mọi bài .mdoc bằng chính bộ đọc thân bài của Keystatic (bản trình duyệt, chạy qua Vite SSR), để bắt lỗi kiểu
// "tag has unexpected children" mà build Astro không thấy: bài vẫn lên site nhưng trang soạn bài không mở được.
// Chạy tay: npm run kiem-ks (khoảng nửa phút). Thoát mã 1 nếu có bài lỗi.
import { createServer } from 'vite';
import fs from 'node:fs'; import path from 'node:path';
const v = await createServer({ configFile: false, ssr: { noExternal: [/@keystatic/], resolve: { conditions: ['module','browser','development|production'], externalConditions: ['browser'] } }, server: { middlewareMode: true, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
const { default: config } = await v.ssrLoadModule('/keystatic.config.ts');
let loi = 0, tong = 0;
for (const [col, dir] of [['da','src/content/da'],['chuDe','src/content/chu-de'],['nhom','src/content/nhom'],['mo','src/content/mo']]) {
  const c = config.collections[col]; if (!c) { console.log('khong co', col); continue; }
  const key = Object.keys(c.schema).find(k => c.schema[k].formKind === 'content' || c.schema[k].kind === 'form' && c.schema[k].contentExtension);
  const f = c.schema[key];
  for (const fn of fs.readdirSync(dir).filter(x=>x.endsWith('.mdoc'))) {
    tong++;
    const raw = fs.readFileSync(path.join(dir,fn),'utf8').replace(/\r\n/g,'\n').replace(/^---\n[\s\S]*?\n---\n/,'');
    try { f.parse(undefined, { content: new TextEncoder().encode(raw), other: new Map(), external: new Map(), slug: fn.replace('.mdoc','') }); }
    catch (e) { loi++; console.log(dir+'/'+fn, '|', String(e.message).slice(0,200)); }
  }
  console.log(col, key);
}
console.log('tong', tong, 'loi', loi);
await v.close();
if (loi) process.exit(1);




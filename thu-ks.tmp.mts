import config from './keystatic.config.ts';
import fs from 'node:fs';
const f = config.collections.da.schema.noiDung;
console.log(f.kind, f.formKind, Object.keys(f));
const p = 'src/content/da/alexandrite.mdoc';
const raw = fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n').replace(/^---\n[\s\S]*?\n---\n/,'');
try { f.parse(undefined, { content: new TextEncoder().encode(raw), other: new Map(), external: new Map(), slug: 'alexandrite' }); console.log('ok'); } catch (e) { console.log('loi', e.message); }

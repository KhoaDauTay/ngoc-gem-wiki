// Báo cáo độ phủ dữ liệu cho Phòng kiểm định + tự kiểm luật sinh ca.
// Dùng: node scripts/game/bao-cao-thong-so.mjs [url-hoặc-file-json]
//   mặc định đọc http://localhost:4321/phong-kiem-dinh/du-lieu.json (cần npm run dev đang chạy),
//   hoặc truyền đường dẫn file, ví dụ .vercel/output/static/phong-kiem-dinh/du-lieu.json sau khi build.
// Cần Node ≥ 22.18 (tự bỏ kiểu TypeScript khi import file .ts).
import { readFile } from 'node:fs/promises';
import {
  PHIEN_BAN, cacPhepDo, coTheLamDapAn, hopNhau, phanBietDuoc, taoCa, NGAN_SACH,
} from '../../src/game/kiem-dinh.ts';

const nguon = process.argv[2] ?? 'http://localhost:4321/phong-kiem-dinh/du-lieu.json';
const dl = /^https?:/.test(nguon)
  ? await (await fetch(nguon)).json()
  : JSON.parse(await readFile(nguon, 'utf8'));
if (dl.phienBan !== PHIEN_BAN) {
  console.error(`Sai phiên bản dữ liệu: ${dl.phienBan}, code cần ${PHIEN_BAN}`);
  process.exit(1);
}
const dc = dl.dungCu;
const co = (b) => (b ? 'có' : '—');

console.log(`Dữ liệu: ${nguon}\nTạo lúc: ${dl.taoLuc}\n`);
console.log('Đá'.padEnd(22), 'Chiết suất', 'Tỷ trọng', 'Độ cứng', 'Phân cực', ' Hệ tinh thể', ' Đáp án?');
for (const d of dl.da) {
  const c = d.choiDuoc;
  console.log(
    d.slug.padEnd(22), co(c.chietSuat).padEnd(10), co(c.tyTrong).padEnd(8), co(c.doCung).padEnd(7),
    co(c.phanCuc).padEnd(8), ' ' + (d.thongSo.heTinhThe ?? '—').padEnd(12), ' ' + (coTheLamDapAn(d) ? 'được' : 'không'),
  );
}

const dem = (k) => dl.da.filter((d) => d.choiDuoc[k]).length;
const n = dl.da.length;
console.log(`\nTổng ${n} đá. Chiết suất ${dem('chietSuat')}/${n}, tỷ trọng ${dem('tyTrong')}/${n}, độ cứng ${dem('doCung')}/${n}, phân cực ${dem('phanCuc')}/${n}, có hệ tinh thể ${dl.da.filter((d) => d.thongSo.heTinhThe).length}/${n}.`);

// Cặp chỉ khác màu: không dụng cụ nào tách được → không bao giờ chung một ca.
const cap = [];
for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
  if (!phanBietDuoc(dl.da[i], dl.da[j], dc)) cap.push(`${dl.da[i].slug} / ${dl.da[j].slug}`);
}
console.log(`\nCặp không tách được bằng dụng cụ (${cap.length}), không xếp chung ca:\n  ${cap.join('\n  ')}`);

// Tự kiểm: sinh nhiều ca cho mỗi đáp án, kiểm mọi luật.
let rand = 12345;
const ngauNhien = () => ((rand = (rand * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const choiDuoc = [];
const khongSinhDuoc = [];
let loi = 0;
const phep = cacPhepDo(dc);
for (const d of dl.da.filter(coTheLamDapAn)) {
  let ok = 0;
  for (let k = 0; k < 100; k++) {
    const ca = taoCa(dl, ngauNhien, d.slug);
    if (!ca) break;
    ok++;
    const nv = ca.nghiVan;
    if (nv.length < 4 || nv.length > 6) { loi++; console.error(`LỖI ${d.slug}: ${nv.length} nghi vấn`); }
    for (const x of nv) {
      if (x.slug !== d.slug && !phep.some((p) => hopNhau(d, x, p.ma, dc) === false)) {
        loi++; console.error(`LỖI ${d.slug}: không loại được ${x.slug}`);
      }
      for (const y of nv) if (x !== y && !phanBietDuoc(x, y, dc)) { loi++; console.error(`LỖI ${d.slug}: ${x.slug} và ${y.slug} chỉ khác màu`); }
    }
    if (ca.doKho > NGAN_SACH) { loi++; console.error(`LỖI ${d.slug}: cần ${ca.doKho} lượt`); }
  }
  (ok ? choiDuoc : khongSinhDuoc).push(d.slug);
}
console.log(`\nĐá làm đáp án được (≥3 dụng cụ có số liệu và sinh được ca): ${choiDuoc.length}/${n}`);
if (khongSinhDuoc.length) console.log(`Đủ dữ liệu nhưng không sinh được ca: ${khongSinhDuoc.join(', ')}`);
console.log(`Không đủ dữ liệu làm đáp án: ${dl.da.filter((d) => !coTheLamDapAn(d)).map((d) => d.slug).join(', ') || 'không có'}`);
if (dl.canhBao.length) console.log(`\nCảnh báo khi dựng dữ liệu:\n  ${dl.canhBao.join('\n  ')}`);
console.log(loi ? `\n${loi} lỗi luật sinh ca.` : '\nTự kiểm luật sinh ca: đạt.');
process.exit(loi ? 1 : 0);

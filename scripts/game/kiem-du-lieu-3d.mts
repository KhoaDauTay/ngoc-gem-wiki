// Kiểm phần dữ liệu của đợt hiệu ứng 3D (docs/phien-ban/hieu-ung-3d-ke-hoach.md, quyết định 4, 5, 8), đọc thẳng
// src/content/da (không cần build hay dev server):
//   node --experimental-strip-types scripts/game/kiem-du-lieu-3d.mts
// Kiểm: quy ước cường độ UV; màu đa sắc truy được về chữ bài (cả 107 đá), đá không đa sắc / đơn trục không có màu thừa;
// quang tính khớp hệ tinh thể; nhân đôi bỏ câu phủ định; lân quang bỏ câu rào đón.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { parse } from 'yaml';
import {
  docBangKiemDinh, docQuangTinh, nhanDoiTuBai, docPhanCucDiThuong, docLanQuang, cuongUvTuChu, cuongTheoChu,
} from '../../src/game/bang-kiem-dinh.ts';
import { tachMauDaSac, mauTuCum } from '../../src/game/mau-da-sac.ts';
import { quangTinhCua } from '../../src/game/kiem-dinh.ts';

let loi = 0;
const thu = (ten: string, f: () => void) => {
  try {
    f();
  } catch (e) {
    loi++;
    console.error(`LỖI ${ten}: ${(e as Error).message}`);
  }
};

// ---------- Quy ước cường độ (quyết định 8) ----------
thu('cường độ chữ', () => {
  assert.equal(cuongTheoChu('Rất mạnh')?.cuong, 1);
  assert.equal(cuongTheoChu('mạnh hơn dưới sóng dài'), null);
  assert.equal(cuongTheoChu('Yếu đến vừa: tím')?.cuong, 0.425);
});
thu('UV: "mạnh hơn dưới sóng X"', () => {
  const r = cuongUvTuChu('phát quang vàng yếu, mạnh hơn dưới sóng dài');
  assert.equal(r.dai?.cuong, 0.3);
  assert.equal(r.ngan?.cuong, 0.18);
  assert.equal(r.ngan?.chu, null); // bài không ghi chữ cho sóng ngắn: sổ không ghi
  const h = cuongUvTuChu('Đỏ, mạnh dưới UV sóng dài hơn sóng ngắn; sắt làm yếu đi');
  assert.equal(h.dai?.cuong, 0.8);
  assert.equal(h.ngan?.cuong, 0.48);
  const k = cuongUvTuChu('Hồng vàng đến cam, vừa đến rất mạnh dưới UV sóng dài, yếu hơn dưới sóng ngắn');
  assert.ok(k.dai!.cuong > k.ngan!.cuong);
  assert.deepEqual(cuongUvTuChu('Trắng lam'), { dai: null, ngan: null });
});
thu('màu cụm', () => {
  assert.equal(mauTuCum('lục vàng ở mẫu lục vàng')?.chu, 'lục vàng');
  assert.equal(mauTuCum('gần không màu đến vàng rất nhạt')?.ten, 'gần không màu');
  assert.equal(mauTuCum('yếu đến vừa'), null);
});

// ---------- Toàn bộ đá ----------
const THU_MUC = new URL('../../src/content/da/', import.meta.url);
const HE: Record<string, string> = {
  'Lập phương': 'dang-huong', 'Vô định hình': 'dang-huong', 'Bốn phương': 'don-truc', 'Sáu phương': 'don-truc',
  'Ba phương': 'don-truc', 'Trực thoi': 'luong-truc', 'Một nghiêng': 'luong-truc', 'Ba nghiêng': 'luong-truc',
};
const tk = { da: 0, qt: 0, coDS: 0, tach: 0, nhanDoi: [] as string[], adr: [] as string[], lq: [] as string[] };
for (const f of fs.readdirSync(THU_MUC).filter((x) => x.endsWith('.mdoc'))) {
  const slug = f.replace(/\.mdoc$/, '');
  const chu = fs.readFileSync(new URL(f, THU_MUC), 'utf8');
  const m = chu.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n/);
  if (!m) continue;
  const fm = parse(m[1]);
  const than = chu.slice(m[0].length);
  const he: string | undefined = fm.thongSo?.heTinhThe || undefined;
  const bang = docBangKiemDinh(than);
  const qt = docQuangTinh(than);
  tk.da++;
  if (qt) tk.qt++;
  thu(`${slug}: quang tính khớp hệ tinh thể`, () => {
    if (qt && he && HE[he]) assert.equal(qt.loai, HE[he], `${qt.loai} / ${he}`);
  });
  const q = quangTinhCua({ quangTinh: qt, thongSo: { heTinhThe: he } as never });
  const ds = bang.daSac ? tachMauDaSac(bang.daSac.chu, { donTruc: q?.loai === 'don-truc' }) : null;
  thu(`${slug}: màu đa sắc truy được về chữ bài`, () => {
    if (!ds) return;
    const goc = bang.daSac!.chu.toLocaleLowerCase('vi');
    for (const x of ds.mau) assert.ok(goc.includes(x.chu), `"${x.chu}" không có trong "${bang.daSac!.chu}"`);
    if (bang.daSac!.lop?.length === 1 && bang.daSac!.lop[0] === 'khong') assert.equal(ds.tuBai, false);
    if (q?.loai === 'don-truc' || q?.loai === 'dang-huong') assert.ok(ds.mau.length <= 2);
    if (ds.tuBai) assert.ok(ds.mau.length >= 2 && ds.mau.length <= 3);
  });
  if (bang.daSac?.lop?.includes('co')) {
    tk.coDS++;
    if (ds?.tuBai) tk.tach++;
  }
  if (nhanDoiTuBai(than, fm.moTa) && (bang.luongChiet?.max ?? 0) > 0) tk.nhanDoi.push(slug);
  if (q?.loai === 'dang-huong' && docPhanCucDiThuong(than)) tk.adr.push(slug);
  if (docLanQuang(than)) tk.lq.push(slug);
}
thu('nhân đôi bỏ câu phủ định', () => {
  for (const s of ['kim-cuong', 'sphalerite', 'demantoid', 'tsavorite']) assert.ok(!tk.nhanDoi.includes(s), s);
  for (const s of ['peridot', 'titanite', 'hambergite']) assert.ok(tk.nhanDoi.includes(s), s);
});
thu('lân quang bỏ câu rào đón', () => {
  for (const s of ['kunzite', 'zircon', 'opal', 'brazilianite', 'hiddenite', 'san-ho']) assert.ok(!tk.lq.includes(s), s);
});
thu('phân cực dị thường', () => {
  assert.ok(tk.adr.includes('spinel') && tk.adr.includes('sphalerite'));
});
thu('đủ đá', () => assert.ok(tk.da >= 100, `chỉ đọc được ${tk.da} đá`));

console.log(
  `${tk.da} đá. Quang tính từ bài ${tk.qt}; đa sắc tách được ${tk.tach}/${tk.coDS}; nhân đôi ${tk.nhanDoi.length} `
  + `(${tk.nhanDoi.join(', ')}); phân cực dị thường ${tk.adr.join(', ')}; lân quang ${tk.lq.join(', ')}.`,
);
console.log(loi ? `${loi} lỗi.` : 'Đạt.');
process.exit(loi ? 1 : 0);

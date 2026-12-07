// v5 PD-2: bản gọn + bản bổ sung = đủ những gì kính lúp, kính hiển vi, bàn phân loại đọc từ bản đầy đủ.
// Chạy sau build: node --experimental-strip-types --test src/xuong/bo-sung.test.ts
// (đọc .vercel/output/static/phong-kiem-dinh/du-lieu.json; chưa build thì dùng bộ dữ liệu giả.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { catBan } from '../game/cat-du-lieu.ts';
import type { DaGame, DuLieuGame } from '../game/kiem-dinh.ts';
import { ghepBoSung, taoBaoTheGoc, taoBoSung } from './bo-sung.ts';

const TEP = new URL('../../.vercel/output/static/phong-kiem-dinh/du-lieu.json', import.meta.url);

const da = (slug: string, deNham: DaGame['deNham'], baoThe: string[], baoTheGoc: string[]) =>
  ({ slug, ten: slug, deNham, mo: [], noiXuatHien: [], kiemDinh: { baoThe, baoTheGoc } }) as unknown as DaGame;

function kiem(dl: DuLieuGame) {
  const gon = catBan(dl);
  const bs = taoBoSung(dl);
  const theoSlug = new Map(gon.da.map((d) => [d.slug, d]));
  for (const day of dl.da) {
    const ghep = ghepBoSung(theoSlug.get(day.slug)!, bs);
    assert.deepEqual(ghep.deNham, day.deNham, `deNham ${day.slug}`);
    const kd = day.kiemDinh;
    const doc = ghep.kiemDinh?.baoTheGoc ?? ghep.kiemDinh?.baoThe ?? [];
    assert.deepEqual(doc, kd?.baoTheGoc ?? kd?.baoThe ?? [], `baoTheGoc ${day.slug}`);
  }
  return bs;
}

test('dữ liệu giả: chèn lại deNham đúng vị trí, chỉ giữ baoTheGoc khác bản đã che', () => {
  const dl = {
    da: [
      da('a', [{ ten: 'x', daKhop: [] }, { ten: 'y', daKhop: ['b'] }, { ten: 'z', cachPhanBiet: 'c', daKhop: [] }], ['(ẩn tên) lỏng'], ['b lỏng']),
      da('b', [{ ten: 'a', daKhop: ['a'] }], ['bọt'], ['bọt']),
    ],
  } as unknown as DuLieuGame;
  const bs = kiem(dl);
  assert.deepEqual(Object.keys(bs.baoTheGoc), ['a']);
  assert.deepEqual(bs.deNham.a.map((m) => m.i), [0, 2]);
  assert.equal(bs.deNham.b, undefined);
  // v6 #16: bản gốc chỉ có baoTheGoc, trùng phần baoTheGoc của bản bổ sung.
  const goc = taoBaoTheGoc(dl);
  assert.deepEqual(Object.keys(goc), ['baoTheGoc']);
  assert.deepEqual(goc.baoTheGoc, bs.baoTheGoc);
});

test('du-lieu.json bản build: bản gọn + bổ sung khớp bản đầy đủ', { skip: !existsSync(TEP) && 'chưa build' }, () => {
  const dl = JSON.parse(readFileSync(TEP, 'utf8')) as DuLieuGame;
  const bs = kiem(dl);
  assert.ok(Object.keys(bs.baoTheGoc).length > 0);
  // v6 #16: kính lúp, kính hiển vi ghép bản gốc vào bản gọn đọc đúng baoTheGoc như bản đầy đủ.
  const goc = taoBaoTheGoc(dl);
  assert.deepEqual(goc.baoTheGoc, bs.baoTheGoc);
  const theoSlug = new Map(catBan(dl).da.map((d) => [d.slug, d]));
  for (const day of dl.da) {
    const kd = theoSlug.get(day.slug)!.kiemDinh;
    const doc = goc.baoTheGoc[day.slug] ?? kd?.baoThe ?? [];
    assert.deepEqual(doc, day.kiemDinh?.baoTheGoc ?? day.kiemDinh?.baoThe ?? [], `bản gốc ${day.slug}`);
  }
  assert.ok(JSON.stringify(goc).length < 10_000, 'bản gốc phải nhỏ (khoảng 3 KB)');
});

test('bàn phân loại: khay dựng từ bản ghép trùng khay dựng từ bản đầy đủ', { skip: !existsSync(TEP) && 'chưa build' }, async () => {
  const { dungBan } = await import('./phan-loai.ts');
  const dl = JSON.parse(readFileSync(TEP, 'utf8')) as DuLieuGame;
  const bs = taoBoSung(dl);
  const ghep = catBan(dl).da.map((d) => ghepBoSung(d, bs));
  const day = new Map(dl.da.map((d) => [d.slug, d]));
  const theoGhep = new Map(ghep.map((d) => [d.slug, d]));
  const kd = dl.dungCu.phanCuc.khongDung;
  for (const d of ghep) assert.deepEqual(dungBan(d, theoGhep, kd), dungBan(day.get(d.slug)!, day, kd), d.slug);
});

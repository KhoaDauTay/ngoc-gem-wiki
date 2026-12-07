import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sapLai, type DuLieuKetQua, type KetQuaTim } from './nap-pagefind.ts';

const kq = (ds: (DuLieuKetQua & { id: string })[]): KetQuaTim => ({
  results: ds.map((d) => ({ id: d.id, data: async () => d })),
});
const ids = (k: KetQuaTim | null) => k?.results.map((r) => r.id);

const BAI = [
  { id: 'ftir', url: '/thuat-ngu/ftir/', meta: { title: 'Phổ hồng ngoại (FTIR)' }, content: 'Phổ hồng ngoại đo dao động.' },
  { id: 'chu-de', url: '/chu-de/x/', meta: { title: 'Địa chất hồng ngọc Lục Yên', ten: 'Địa chất hồng ngọc Lục Yên' }, content: 'Hồng ngọc Lục Yên.' },
  { id: 'ngoc-trai', url: '/da/ngoc-trai/', meta: { title: 'Ngọc trai' }, content: 'Ngọc trai màu hồng.' },
  { id: 'ruby', url: '/da/hong-ngoc/', meta: { title: 'Ruby', ten: 'Ruby, Hồng ngọc, Hong ngoc' }, content: 'Ruby là corundum đỏ.' },
];

test('hai chữ: chỉ giữ bài khớp cụm, bài trùng tên lên đầu', async () => {
  const timCum = async (c: string) => {
    assert.equal(c, '"hồng ngọc"');
    return kq(BAI.filter((b) => ['chu-de', 'ruby'].includes(b.id)));
  };
  const r = await sapLai('hồng ngọc', kq(BAI), false, timCum);
  assert.deepEqual(ids(r), ['ruby', 'chu-de']);
});

test('không bài nào khớp cụm thì giữ nguyên danh sách', async () => {
  const r = await sapLai('hồng trai', kq(BAI), false, async () => kq([]));
  assert.equal(r?.results.length, 4);
});

test('gõ có dấu: bài có đúng cụm có dấu lên trước bài chỉ khớp bản bỏ dấu', async () => {
  const ds = [
    { id: 'vang', url: '/da/thach-anh-vang/', meta: { title: 'Thạch anh vàng' }, content: 'Vàng ánh cam. Thạch anh nung.' },
    { id: 'jadeite', url: '/da/ngoc-bich-jadeite/', meta: { title: 'Jadeite' }, content: 'Jadeite còn gọi là cẩm thạch.' },
  ];
  const r = await sapLai('cẩm thạch', kq(ds), false, async () => kq(ds));
  assert.deepEqual(ids(r), ['jadeite', 'vang']);
  // Gõ không dấu thì không phân biệt.
  const r2 = await sapLai('cam thach', kq(ds), false, async () => kq(ds));
  assert.deepEqual(ids(r2), ['vang', 'jadeite']);
});

test('một chữ: không tìm cụm, chỉ xếp theo tên', async () => {
  let goi = 0;
  const r = await sapLai('ruby', kq(BAI), false, async () => { goi++; return kq([]); });
  assert.equal(goi, 0);
  assert.equal(ids(r)?.[0], 'ruby');
});

test('cụm không dấu nằm trọn trong một tên: bài đó lên đầu', async () => {
  const ds = [
    { id: 'vang', url: '/da/thach-anh-vang/', meta: { title: 'Thạch anh vàng' }, content: 'Vàng ánh cam. Thạch anh nung.' },
    { id: 'jadeite', url: '/da/ngoc-bich-jadeite/', meta: { title: 'Jadeite', ten: 'Jadeite, Ngọc cẩm thạch, Ngoc cam thach' }, content: 'Jadeite.' },
  ];
  const r = await sapLai('cam thach', kq(ds), false, async () => kq(ds));
  assert.deepEqual(ids(r), ['jadeite', 'vang']);
});

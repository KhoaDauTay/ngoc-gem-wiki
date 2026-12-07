import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catTrich, cumTuDuong, gon, hangTen } from './cat-trich.ts';

const BO_DAU = /Hong ngoc|Phi thuy|Dia chat|Cam thach/;

test('hồng ngọc: bỏ khối tên, giữ câu đầu bài', () => {
  const ten = 'Ruby, Hồng ngọc, Hong ngoc';
  const ex = 'Ruby, Hồng ngọc, <mark>Hong</mark> <mark>ngoc</mark>. <mark>Hồng</mark> <mark>ngọc</mark> là corundum (oxit nhôm) màu đỏ; tên tiếng Phạn';
  const kq = catTrich(ex, ten);
  assert.doesNotMatch(kq, BO_DAU);
  assert.equal(kq, '<mark>Hồng</mark> <mark>ngọc</mark> là corundum (oxit nhôm) màu đỏ; tên tiếng Phạn');
});

test('cẩm thạch: cửa sổ bắt đầu giữa một tên', () => {
  const ten = 'Ngọc bích jadeite, Jadeite, Cẩm thạch, Phỉ thuý, Ngoc bich jadeite, Cam thach, Phi thuy';
  const ex = 'Ngoc bich jadeite, <mark>Cam</mark> <mark>thach</mark>, Phi thuy. Ngọc bích jadeite là một trong hai loại đá';
  assert.equal(catTrich(ex, ten), 'Ngọc bích jadeite là một trong hai loại đá');
  const ex2 = 'bich jadeite, <mark>Cam</mark> <mark>thach</mark>, Phi thuy. Ngọc bích jadeite là một trong hai loại đá';
  assert.equal(catTrich(ex2, ten), 'Ngọc bích jadeite là một trong hai loại đá');
});

test('lục yên: bài chủ đề', () => {
  const ten = 'Địa chất hồng ngọc Lục Yên, Dia chat hong ngoc Luc Yen';
  const ex = 'Địa chất hồng ngọc <mark>Lục</mark> <mark>Yên</mark>, Dia chat hong ngoc <mark>Luc</mark> <mark>Yen</mark>. Hồng ngọc <mark>Lục</mark> <mark>Yên</mark> thuộc một vành đai';
  const kq = catTrich(ex, ten);
  assert.doesNotMatch(kq, BO_DAU);
  assert.match(kq, /^Hồng ngọc <mark>Lục<\/mark>/);
});

test('không có khối tên thì giữ nguyên', () => {
  const ex = 'Màu đỏ đến từ <mark>crom</mark> thay một phần nhôm.';
  assert.equal(catTrich(ex, 'Ruby, Hồng ngọc, Hong ngoc'), ex);
  assert.equal(catTrich(ex, undefined), ex);
  // Câu bắt đầu bằng tên nhưng chưa hết câu: giữ.
  assert.equal(catTrich('Ruby là corundum đỏ.', 'Ruby'), 'Ruby là corundum đỏ.');
});

test('chỉ còn tên thì lấy câu đầu kết quả con', () => {
  const ten = 'Ruby, Hồng ngọc, Hong ngoc';
  const kq = catTrich('Ruby, Hồng ngọc, <mark>Hong</mark> <mark>ngoc</mark>', ten, [
    'Ruby, Hong ngoc',
    'Màu đỏ đến từ crom. Crom càng nhiều càng đỏ.',
  ]);
  assert.equal(kq, 'Màu đỏ đến từ crom.');
  assert.equal(catTrich('Ruby, Hồng ngọc', ten, []), '');
});

test('cumTuDuong', () => {
  assert.equal(cumTuDuong('/da/hong-ngoc-x/'), 'hong ngoc x');
  assert.equal(cumTuDuong('/chu-de/c%E1%BA%A9m-th%E1%BA%A1ch'), 'cẩm thạch');
  assert.equal(cumTuDuong('/abc.html'), 'abc');
  assert.equal(cumTuDuong('/'), '');
  assert.equal(cumTuDuong('/%E0%A4%A'), '%E0%A4%A');
});

test('hangTen: tiền tố chỉ khi bật', () => {
  const ten = 'Ruby, Hồng ngọc, Hong ngoc';
  assert.equal(hangTen(ten, gon('hồng ngọc')), 2);
  assert.equal(hangTen(ten, gon('hong')), 1);
  assert.equal(hangTen(ten, gon('hong ngoc x')), 0);
  assert.equal(hangTen(ten, gon('hong ngoc x'), true), 1);
  const jade = 'Jadeite, Ngọc cẩm thạch, Ngoc cam thach';
  assert.equal(hangTen(jade, gon('cam thach')), 1);
  assert.equal(hangTen(jade, gon('cam')), 0);
  assert.equal(hangTen(jade, gon('am thach')), 0);
});

test('chuaCum: giữ dấu, trọn chữ', async () => {
  const { chuaCum, coDau, boNgoac } = await import('./cat-trich.ts');
  assert.equal(chuaCum(['Ngọc cẩm thạch là jadeite.'], 'cẩm thạch'), true);
  assert.equal(chuaCum(['Vàng ánh cam. Thạch anh vàng'], 'cẩm thạch'), false);
  assert.equal(chuaCum(['Phổ HỒNG NGỌC đỏ'], 'hồng ngọc'), true);
  assert.equal(chuaCum(['phổ hồng ngoại'], 'hồng ngọc'), false);
  assert.equal(chuaCum(['ngọc hồng lựu'], 'hồng ngọc'), false);
  assert.equal(chuaCum([undefined, 'Hồng\nngọc'], 'hồng ngọc'), true);
  assert.equal(coDau('cẩm thạch'), true);
  assert.equal(coDau('đa'), true);
  assert.equal(coDau('cam thach'), false);
  assert.equal(boNgoac(' "hồng  ngọc" '), 'hồng ngọc');
});

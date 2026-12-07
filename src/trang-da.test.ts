import { test } from 'node:test';
import assert from 'node:assert/strict';
import { taoKhopDeNham } from './trang-da.ts';

const da = (id: string, data: Record<string, unknown>) => ({ id, data: { tenKhac: [], deNham: [], ...data } as any });
const DA = [
  da('almandine', { ten: 'Almandine', deNham: [{ ten: 'Spessartite' }, { ten: 'Spessartite cam' }] }),
  da('spessartite', { ten: 'Spessartine', tenEn: 'Spessartine', tenKhac: ['Spessartite'] }),
  da('goshenite', { ten: 'Goshenite', deNham: [{ ten: 'Thạch anh không màu' }, { ten: 'Thạch anh xanh lam' }, { ten: 'Thạch anh tổng hợp' }] }),
  da('thach-anh-tim', { ten: 'Amethyst', tenViet: 'Thạch anh tím' }),
  // Tên khác trùng tên chính của đá khác: tên chính thắng.
  da('a', { ten: 'Alpha', tenKhac: ['Almandine'] }),
];
const NHOM = [
  { id: 'thach-anh', data: { ten: 'Quartz', tenEn: 'Quartz', tenViet: 'Thạch anh' } },
  { id: 'garnet', data: { ten: 'Garnet', tenViet: 'Ngọc hồng lựu' } },
];
const khop = taoKhopDeNham(DA, NHOM, []);

test('"Spessartite" nối sang trang spessartine qua tenKhac', () => {
  const [a, b] = khop(DA[0]);
  assert.equal(a.trang?.id, 'spessartite');
  assert.equal(b.trang?.id, 'spessartite');
});

test('"Thạch anh không màu" nối sang nhóm thach-anh qua tenViet của nhóm', () => {
  const [khongMau, xanhLam, tongHop] = khop(DA[2]);
  assert.equal(khongMau.trang, undefined);
  assert.equal(khongMau.nhomLink?.id, 'thach-anh');
  assert.equal(xanhLam.nhomLink?.id, 'thach-anh');
  assert.equal(tongHop.nhomLink, undefined);
});

test('tenKhac không chiếm tên chính của đá khác', () => {
  const k = taoKhopDeNham(DA, NHOM, []);
  const [r] = k(da('x', { ten: 'X', deNham: [{ ten: 'Almandine' }] }));
  assert.equal(r.trang?.id, 'almandine');
});

test('nhóm khớp cả tên tiếng Anh và tên Việt', () => {
  const [en, vi] = khop(da('x', { ten: 'X', deNham: [{ ten: 'Quartz' }, { ten: 'Ngọc hồng lựu' }] }));
  assert.equal(en.nhomLink?.id, 'thach-anh');
  assert.equal(vi.nhomLink?.id, 'garnet');
});

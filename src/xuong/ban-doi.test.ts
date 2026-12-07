// Chạy: node --experimental-strip-types --test src/xuong/ban-doi.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  KHOA_BAN_DOI, TOI_DA_CAP, buocCuaCap, capGoiY, capHopLe, docPhieu, docSoBuoc, ghiDau, hopNhatBanDoi, khoaCap, tomTat, urlBanDoi, xoaPhieu,
  type KhoChu,
} from './ban-doi.ts';

const taoKho = (dau: Record<string, string> = {}) => {
  const m = new Map(Object.entries(dau));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m } satisfies KhoChu & { m: Map<string, string> };
};

test('khoaCap không phân biệt trái phải', () => {
  assert.equal(khoaCap('spinel', 'hong-ngoc'), khoaCap('hong-ngoc', 'spinel'));
  assert.equal(khoaCap('a', 'b'), 'a|b');
});

test('capHopLe: hai đá có trang, khác nhau', () => {
  const co = new Set(['a', 'b']);
  assert.ok(capHopLe('a', 'b', co));
  assert.ok(!capHopLe('a', 'a', co));
  assert.ok(!capHopLe('a', 'x', co));
  assert.ok(!capHopLe(null, 'b', co));
  assert.ok(!capHopLe('', 'b', co));
});

test('buocCuaCap giữ thứ tự danh mục, chỉ dụng cụ chung', () => {
  const dc = [{ ma: 'kinh-lup' }, { ma: 'khuc-xa-ke' }, { ma: 'phan-cuc' }, { ma: 'uv' }];
  const co = { a: [3, 0, 1], b: [1, 3, 2] };
  assert.deepEqual(buocCuaCap(dc, co, 'a', 'b').map((t) => t.ma), ['khuc-xa-ke', 'uv']);
  assert.deepEqual(buocCuaCap(dc, co, 'b', 'a').map((t) => t.ma), ['khuc-xa-ke', 'uv']);
  assert.deepEqual(buocCuaCap(dc, co, 'a', 'khong-co'), []);
});

test('docSoBuoc đếm từ 1, sai thì về 0', () => {
  assert.equal(docSoBuoc('3', 9), 2);
  assert.equal(docSoBuoc('9', 9), 8);
  assert.equal(docSoBuoc('10', 9), 0);
  assert.equal(docSoBuoc('0', 9), 0);
  assert.equal(docSoBuoc('2a', 9), 0);
  assert.equal(docSoBuoc(null, 9), 0);
  assert.equal(docSoBuoc('1', 0), 0);
});

test('capGoiY: hai chiều một lần, chỉ đá có trang, đủ bước', () => {
  const ds = [
    { slug: 'hong-ngoc', deNham: ['spinel', 'granat', 'ruby-tong-hop'] },
    { slug: 'spinel', deNham: ['hong-ngoc'] },
    { slug: 'granat', deNham: ['hong-ngoc'] },
  ];
  const co = new Set(['hong-ngoc', 'spinel', 'granat']);
  assert.deepEqual(capGoiY(ds, co, () => 2), [['hong-ngoc', 'spinel'], ['hong-ngoc', 'granat']]);
  assert.deepEqual(capGoiY(ds, co, (a, b) => (a === 'hong-ngoc' && b === 'granat' ? 0 : 1)), [['hong-ngoc', 'spinel']]);
});

test('ghiDau, docPhieu, bỏ qua thì xoá dấu', () => {
  const kho = taoKho();
  assert.deepEqual(docPhieu(kho, 'a', 'b'), {});
  ghiDau(kho, 'a', 'b', 'khuc-xa-ke', 'khac', 1);
  ghiDau(kho, 'b', 'a', 'uv', 'giong', 2);
  assert.deepEqual(docPhieu(kho, 'a', 'b'), { 'khuc-xa-ke': 'khac', uv: 'giong' });
  assert.deepEqual(ghiDau(kho, 'a', 'b', 'uv', null, 3), { 'khuc-xa-ke': 'khac' });
  ghiDau(kho, 'a', 'b', 'khuc-xa-ke', null, 4);
  assert.deepEqual(JSON.parse(kho.m.get(KHOA_BAN_DOI)!).cap, {});
});

test('phiếu hỏng hay dấu lạ thì bỏ', () => {
  assert.deepEqual(docPhieu(taoKho({ [KHOA_BAN_DOI]: '{hỏng' }), 'a', 'b'), {});
  assert.deepEqual(docPhieu(taoKho({ [KHOA_BAN_DOI]: '[]' }), 'a', 'b'), {});
  const kho = taoKho({ [KHOA_BAN_DOI]: JSON.stringify({ v: 1, cap: { 'a|b': { dau: { x: 'khac', y: 'dung', z: 1 }, luc: 0 } } }) });
  assert.deepEqual(docPhieu(kho, 'b', 'a'), { x: 'khac' });
});

test('giữ tối đa TOI_DA_CAP cặp, bỏ cặp cũ nhất', () => {
  const kho = taoKho();
  for (let i = 0; i <= TOI_DA_CAP; i++) ghiDau(kho, `d${i}`, 'z', 'uv', 'khac', i);
  assert.deepEqual(docPhieu(kho, 'd0', 'z'), {});
  assert.deepEqual(docPhieu(kho, `d${TOI_DA_CAP}`, 'z'), { uv: 'khac' });
  assert.equal(Object.keys(JSON.parse(kho.m.get(KHOA_BAN_DOI)!).cap).length, TOI_DA_CAP);
});

test('kho bị chặn ghi vẫn trả phiếu', () => {
  const kho = { getItem: () => null, setItem: () => { throw new Error('đầy'); } };
  assert.deepEqual(ghiDau(kho, 'a', 'b', 'uv', 'khac'), { uv: 'khac' });
  assert.doesNotThrow(() => xoaPhieu(kho, 'a', 'b'));
});

test('xoaPhieu chỉ xoá cặp đó', () => {
  const kho = taoKho();
  ghiDau(kho, 'a', 'b', 'uv', 'khac');
  ghiDau(kho, 'a', 'c', 'uv', 'giong');
  xoaPhieu(kho, 'b', 'a');
  assert.deepEqual(docPhieu(kho, 'a', 'b'), {});
  assert.deepEqual(docPhieu(kho, 'a', 'c'), { uv: 'giong' });
});

test('tomTat theo thứ tự bước, bỏ dấu của dụng cụ không còn', () => {
  const buoc = [{ ma: 'kinh-lup' }, { ma: 'khuc-xa-ke' }, { ma: 'uv' }];
  const t = tomTat(buoc, { uv: 'khac', 'kinh-lup': 'khac', 'khuc-xa-ke': 'giong', 'hien-vi': 'khac' });
  assert.deepEqual(t.khac.map((x) => x.ma), ['kinh-lup', 'uv']);
  assert.deepEqual(t.giong.map((x) => x.ma), ['khuc-xa-ke']);
  assert.deepEqual(t.chua, []);
  assert.deepEqual(tomTat(buoc, {}).chua.length, 3);
});

test('urlBanDoi mã hoá tham số', () => {
  assert.equal(urlBanDoi('hong-ngoc', 'spinel'), '/phong-kiem-dinh/xuong/ban-doi/?a=hong-ngoc&b=spinel');
});

test('hopNhatBanDoi: hai tab ghi cặp khác nhau thì giữ cả hai, cùng cặp thì lấy bản mới hơn, bản hỏng bỏ qua', () => {
  const A = taoKho(), B = taoKho();
  ghiDau(A, 'a', 'b', 'uv', 'khac', 10);
  ghiDau(A, 'a', 'c', 'uv', 'giong', 30);
  ghiDau(B, 'a', 'c', 'uv', 'khac', 20);
  ghiDau(B, 'b', 'c', 'kinh-lup', 'giong', 5);
  const g = taoKho({ [KHOA_BAN_DOI]: hopNhatBanDoi(A.m.get(KHOA_BAN_DOI)!, B.m.get(KHOA_BAN_DOI)!) });
  assert.deepEqual(docPhieu(g, 'a', 'b'), { uv: 'khac' });
  assert.deepEqual(docPhieu(g, 'a', 'c'), { uv: 'giong' });
  assert.deepEqual(docPhieu(g, 'b', 'c'), { 'kinh-lup': 'giong' });
  const h = taoKho({ [KHOA_BAN_DOI]: hopNhatBanDoi('{hỏng', B.m.get(KHOA_BAN_DOI)!) });
  assert.deepEqual(docPhieu(h, 'a', 'c'), { uv: 'khac' });
});

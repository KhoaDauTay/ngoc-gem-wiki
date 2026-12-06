// Thử hình đá thô: node --experimental-strip-types --test src/3d/da/hinh-tho.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DANG_THO, dangThoCua, khoiThoTheoDang } from './hinh-tho.ts';
import { khoiDa } from './hinh.ts';

const hatGiong = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };

test('mọi dạng thô: số hữu hạn, nằm trong khung (ngang ≤ 0,9, cao ≤ 1,1)', () => {
  for (const d of DANG_THO) {
    const h = khoiThoTheoDang(d, hatGiong(11));
    const p = h.getAttribute('position');
    assert.ok(p.count >= 12, `${d}: quá ít đỉnh`);
    for (let i = 0; i < p.array.length; i++) assert.ok(Number.isFinite(p.array[i]), `${d}: đỉnh không hữu hạn`);
    const b = h.boundingBox!;
    const rong = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
    assert.ok(rong <= 0.9 + 1e-6, `${d}: rộng ${rong}`);
    assert.ok(b.max.y - b.min.y <= 1.1 + 1e-6, `${d}: cao ${b.max.y - b.min.y}`);
    assert.ok(rong > 0.3, `${d}: quá nhỏ`);
  }
});

test('cùng hạt giống thì cùng hình', () => {
  const a = khoiThoTheoDang('thach-anh', hatGiong(5)).getAttribute('position').array;
  const b = khoiThoTheoDang('thach-anh', hatGiong(5)).getAttribute('position').array;
  assert.deepEqual(Array.from(a), Array.from(b));
});

test('bảng dạng: theo slug, nhóm, hệ tinh thể, mặc định cục vỡ', () => {
  assert.equal(dangThoCua({ slug: 'kim-cuong' }), 'bat-dien');
  assert.equal(dangThoCua({ slug: 'goshenite', nhom: 'beryl' }), 'luc-giac');
  assert.equal(dangThoCua({ slug: 'xyz', heTinhThe: 'Bốn phương' }), 'bon-phuong');
  assert.equal(dangThoCua({}), 'khoi');
});

test('khoiDa: đá thô có dangTho dùng hình theo dạng, thiếu dangTho dùng khối cũ', () => {
  const co = khoiDa({ mau: '#fff', kieu: 'tron', tho: true, dangTho: 'lap-phuong', ior: null, tanSac: null }, hatGiong(3));
  const khong = khoiDa({ mau: '#fff', kieu: 'tron', tho: true, ior: null, tanSac: null }, hatGiong(3));
  assert.notEqual(co.hinh.getAttribute('position').count, khong.hinh.getAttribute('position').count);
  assert.ok(co.dinh > 0 && co.day > 0);
});

// Phiếu luyện tập của bàn phân cấp: đọc/ghi thuần, không DOM.
// Chạy: node --experimental-strip-types --test src/xuong/phan-cap.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// phan-cap.ts → khung.ts → game/luu.ts import không đuôi (kiểu Vite): thêm ".ts" khi Node không tìm thấy.
registerHooks({
  resolve(spec, ctx, next) {
    try { return next(spec, ctx); } catch (e) {
      if (spec.startsWith('.') && !/\.\w+$/.test(spec)) return next(`${spec}.ts`, ctx);
      throw e;
    }
  },
});
const { docPhieu, ghiPhieu, PHIEU_TOI_DA } = await import('./phan-cap.ts');

test('docPhieu bỏ chuỗi hỏng, trạm lạ, dòng sai kiểu', () => {
  assert.deepEqual(docPhieu(null), {});
  assert.deepEqual(docPhieu('{hỏng'), {});
  assert.deepEqual(docPhieu('[1,2]'), {});
  const p = docPhieu(JSON.stringify({
    'mau-kc': [{ khoa: '', chu: 'G', luc: 1 }, { khoa: 1, chu: 'x', luc: 2 }, { khoa: '', chu: '  ', luc: 3 }],
    la: [{ khoa: '', chu: 'x', luc: 1 }],
  }));
  assert.deepEqual(p, { 'mau-kc': [{ khoa: '', chu: 'G', luc: 1 }] });
});

test('docPhieu nhận dạng cũ { trạm: chữ }', () => {
  assert.deepEqual(docPhieu(JSON.stringify({ 'do-sach': 'VS1', 'mau-da': '' })), { 'do-sach': [{ khoa: '', chu: 'VS1', luc: 0 }] });
});

test('ghiPhieu thay dòng cùng khoá, dòng mới lên đầu, giữ tối đa', () => {
  let p = ghiPhieu({}, 'khoi-luong', { khoa: 'can-carat|ruby', chu: 'Ruby 1 ct', luc: 1 });
  p = ghiPhieu(p, 'khoi-luong', { khoa: 'can-carat|kim-cuong', chu: 'Kim cương 1 ct', luc: 2 });
  const truoc = p;
  p = ghiPhieu(p, 'khoi-luong', { khoa: 'can-carat|ruby', chu: 'Ruby 2 ct', luc: 3 });
  assert.deepEqual(p['khoi-luong']!.map((d) => d.chu), ['Ruby 2 ct', 'Kim cương 1 ct']);
  assert.equal(truoc['khoi-luong']!.length, 2);
  assert.equal(truoc['khoi-luong']![0].chu, 'Kim cương 1 ct');
  for (let i = 0; i < 10; i++) p = ghiPhieu(p, 'khoi-luong', { khoa: `k${i}`, chu: `d${i}`, luc: 10 + i });
  assert.equal(p['khoi-luong']!.length, PHIEU_TOI_DA);
  assert.equal(p['khoi-luong']![0].chu, 'd9');
  // Vòng qua lại docPhieu.
  assert.deepEqual(docPhieu(JSON.stringify(p)), p);
});

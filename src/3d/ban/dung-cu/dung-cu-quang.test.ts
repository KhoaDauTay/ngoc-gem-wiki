// Dụng cụ quang (kế hoạch hiệu ứng 3D 3.5, 3.6; A6): hàm thuần của kính phân cực và kính lưỡng sắc.
// node --experimental-strip-types --test src/3d/ban/dung-cu/dung-cu-quang.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// Mã 3D import không đuôi (theo Vite): thử thêm .ts khi chạy bằng node.
registerHooks({
  resolve(spec, ctx, next) {
    try { return next(spec, ctx); } catch (e) {
      if (spec.startsWith('.') && !/\.[cm]?[jt]s$/.test(spec)) return next(`${spec}.ts`, ctx);
      throw e;
    }
  },
});
const { sangTruong } = await import('./phan-cuc.ts');
const { fovLuongSac } = await import('./luong-sac.ts');
const { doSangPhanCucDu } = await import('../../hieu-ung/cong-thuc.ts');

test('phân cực: trường bắt chéo ≤ 5%, song song ≥ 80%, giảm đơn điệu theo góc', () => {
  assert.ok(sangTruong(90) <= 0.05 + 1e-12);
  assert.ok(sangTruong(0) >= 0.8);
  for (let g = 0; g < 90; g += 5) assert.ok(sangTruong(g + 5) <= sangTruong(g) + 1e-12);
});

test('phân cực: trường theo cùng quy luật cos²α của đá đẳng hướng (doSangPhanCucDu), cộng sàn tối', () => {
  for (let g = 0; g <= 90; g += 15) {
    const dh = doSangPhanCucDu(0.3, (g * Math.PI) / 180, false)!;
    assert.ok(Math.abs(sangTruong(g) - (0.05 + 0.95 * dh)) < 1e-9, `góc ${g}`);
  }
});

test('lưỡng sắc: máy quay phụ nhìn 55% đường kính đá, góc nhìn kẹp 6–70°', () => {
  const d = 0.82, r = 0.62;
  const fov = fovLuongSac(d, r);
  const nuaCao = Math.tan(((fov / 2) * Math.PI) / 180) * d;
  assert.ok(Math.abs(nuaCao - 0.55 * r) < 1e-9);
  assert.equal(fovLuongSac(0.01, 5), 70);
  assert.equal(fovLuongSac(50, 0.1), 6);
});

// Thử hình đá thô: node --experimental-strip-types --test src/3d/da/hinh-tho.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DANG_THO, DANG_CO_DAU_VO, VAN_MAT, dangThoCua, khoiThoTheoDang, trucCCua, vanMatCua } from './hinh-tho.ts';
import { VAN_MAT_THEO_DANG, vanMatBacThap } from './dang-tho.ts';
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

/** Tỉ lệ diện tích mặt có aVo = 1 (mặt đầu vỡ và dải chuyển tiếp). */
function tiLeVo(h: ReturnType<typeof khoiThoTheoDang>) {
  const p = h.getAttribute('position'), a = h.getAttribute('aVo');
  let tong = 0, vo = 0;
  for (let t = 0; t + 2 < p.count; t += 3) {
    const ux = p.getX(t + 1) - p.getX(t), uy = p.getY(t + 1) - p.getY(t), uz = p.getZ(t + 1) - p.getZ(t);
    const vx = p.getX(t + 2) - p.getX(t), vy = p.getY(t + 2) - p.getY(t), vz = p.getZ(t + 2) - p.getZ(t);
    const s = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    tong += s;
    if (a.getX(t) > 0.5) vo += s;
  }
  return vo / tong;
}

test('3D-Đ3: mọi dạng có vanMat, bậc Thấp chỉ sọc và hố tam giác', () => {
  for (const d of DANG_THO) {
    assert.ok((VAN_MAT as readonly string[]).includes(VAN_MAT_THEO_DANG[d]), `${d}: thiếu vanMat`);
    assert.equal(vanMatCua(d), VAN_MAT_THEO_DANG[d]);
    assert.ok(trucCCua(d) === 'x' || trucCCua(d) === 'y');
  }
  assert.equal(vanMatCua('thach-anh'), 'soc-ngang');
  assert.equal(vanMatCua('tourmaline'), 'soc-doc');
  assert.equal(vanMatCua('bat-dien'), 'tam-giac');
  assert.equal(vanMatCua('cuoi'), 'mo-cat');
  assert.equal(vanMatCua('khoi'), 'vo-sot');
  assert.equal(vanMatCua('la'), 'vo-sot');
  assert.deepEqual(VAN_MAT.filter(vanMatBacThap), ['soc-ngang', 'soc-doc', 'tam-giac']);
});

test('3D-Đ3: mọi hình có aVo; đầu vỡ chiếm 0,05–0,4 diện tích ở dạng có đầu vỡ, 0 ở dạng khác', () => {
  for (const d of DANG_THO) {
    for (const hat of [1, 7, 11, 42, 99, 1234]) {
      const h = khoiThoTheoDang(d, hatGiong(hat));
      const a = h.getAttribute('aVo');
      assert.ok(a, `${d}: thiếu aVo`);
      assert.equal(a.count, h.getAttribute('position').count, `${d}: aVo lệch số đỉnh`);
      for (let i = 0; i < a.count; i++) assert.ok(a.getX(i) === 0 || a.getX(i) === 1, `${d}: aVo không phải 0/1`);
      const k = tiLeVo(h);
      if (DANG_CO_DAU_VO.includes(d)) assert.ok(k >= 0.05 && k <= 0.4, `${d} hạt ${hat}: đầu vỡ ${k.toFixed(3)}`);
      else assert.equal(k, 0, `${d}: không có đầu vỡ mà aVo ${k}`);
    }
  }
  assert.equal(tiLeVo(khoiThoTheoDang('bat-dien', hatGiong(3))), 0);
  assert.equal(tiLeVo(khoiThoTheoDang('lap-phuong', hatGiong(3))), 0);
});

test('3D-Đ3: vá shader đá thô bám đúng chunk của three, chặn NaN, khoá theo vanMat', async () => {
  const THREE = await import('three');
  const { vaShaderTho, glslThoThan, GLSL_THO_KHAI, uniformTho } = await import('./hinh-tho.ts');
  for (const v of VAN_MAT) {
    const s = { vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader };
    assert.ok(vaShaderTho(s, v), `${v}: thiếu chỗ neo trong shader MeshPhysical`);
    assert.match(s.vertexShader, /vVo = aVo;/);
    assert.match(s.fragmentShader, /thoHong\( thoD \)/);
    assert.match(s.fragmentShader, /thoDiffTruoc \* 0\.8/);
    const than = glslThoThan(v);
    // Quy ước chặn NaN (3d.md): không pow, không normalize trần; chia chỉ sau khi kiểm độ dài.
    assert.doesNotMatch(than + GLSL_THO_KHAI, /\bpow\s*\(|\bnormalize\s*\(|inversesqrt/);
    assert.match(than, /max\( roughnessFactor, 0\.6 \)/);
  }
  const hong = { vertexShader: 'void main() {}', fragmentShader: 'void main() {}' };
  assert.equal(vaShaderTho(hong, 'soc-ngang'), false);
  assert.equal(hong.fragmentShader, 'void main() {}');
  const h = khoiThoTheoDang('thach-anh', hatGiong(2));
  const u = uniformTho('thach-anh', h, true);
  assert.equal(u.uThoBac.value, 0);
  assert.deepEqual(u.uThoC.value.toArray(), [1, 0, 0]);
  assert.ok([...u.uThoTam.value.toArray(), ...u.uThoTam2.value.toArray()].every(Number.isFinite));
  // Hình cũ không có aVo (khoiTho trong hinh.ts): uniformTho thêm aVo = 0.
  const cu = new THREE.BoxGeometry(1, 1, 1);
  uniformTho(null, cu, false);
  assert.equal(cu.getAttribute('aVo').count, cu.getAttribute('position').count);
});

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

// ---------- v4 3D-Đ8: cabochon bán trong ----------
test('3D-Đ8: độ dày vòm t(r): t(0) = cao, t(1) = go, giảm dần, không NaN khi r > 1', async () => {
  const { doDayCab, CAB } = await import('./hinh.ts');
  assert.equal(doDayCab(0), CAB.cao);
  assert.ok(Math.abs(doDayCab(1) - CAB.go) < 1e-12);
  let truoc = Infinity;
  for (let i = 0; i <= 100; i++) {
    const t = doDayCab(i / 100);
    assert.ok(t <= truoc + 1e-12, `tăng ở r = ${i / 100}`);
    truoc = t;
  }
  for (const r of [1.0001, 1.5, 3, -2, Infinity, -Infinity, NaN]) {
    const t = doDayCab(r);
    assert.ok(Number.isFinite(t), `r = ${r}`);
    assert.equal(t, CAB.go, `r = ${r}`);
  }
});

/** sRGB hex → (L*, C*) sau khi nhân hệ số từng kênh tuyến tính. */
function labSau(hex: string, heSo: (c: number) => number): [number, number] {
  const lin = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }).map((c) => Math.min(1, c * heSo(c)));
  const [r, g, b] = lin;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * Y - 16, Math.hypot(500 * (X - Y), 200 * (Y - Z))];
}

test('3D-Đ8: màu khuếch tán theo độ dày: vành (r 0,85–0,95) sáng hơn tâm ≥ 6 L*, sắc độ vành < tâm', async () => {
  const { doDayCab, CAB } = await import('./hinh.ts');
  const { heSoBanTrong } = await import('./khuc-xa-gia.ts');
  // Màu nhận diện các đá bài ghi bán trong (nephrite, jadeite, đá mặt trăng, labradorite, carnelian, prehnite).
  for (const hex of ['#557A45', '#2F8F55', '#B9C6DA', '#3E5A6E', '#C4562A', '#B4C66A']) {
    const [lTam, cTam] = labSau(hex, (c) => heSoBanTrong(c, doDayCab(0), CAB.cao));
    for (const r of [0.85, 0.9, 0.95]) {
      const [lVanh, cVanh] = labSau(hex, (c) => heSoBanTrong(c, doDayCab(r), CAB.cao));
      assert.ok(lVanh - lTam >= 6, `${hex} r ${r}: ΔL* ${(lVanh - lTam).toFixed(1)}`);
      assert.ok(cVanh < cTam, `${hex} r ${r}: sắc độ vành ${cVanh.toFixed(1)} ≥ tâm ${cTam.toFixed(1)}`);
    }
  }
  // Bậc Thấp: tâm giữ màu, vành sáng hơn.
  assert.equal(heSoBanTrong(0.3, doDayCab(0), CAB.cao, true), 1);
  assert.ok(heSoBanTrong(0.3, doDayCab(0.9), CAB.cao, true) > 1);
  for (const x of [NaN, Infinity, -1]) assert.ok(Number.isFinite(heSoBanTrong(x, 0.3, CAB.cao)));
  assert.ok(Number.isFinite(heSoBanTrong(0.2, NaN, CAB.cao)) && Number.isFinite(heSoBanTrong(0.2, 0.3, 0)));
});

test('3D-Đ8: vá bán trong bám chunk của three, chặn NaN, bậc Thấp chỉ đổi uniform', async () => {
  const THREE = await import('three');
  const { taoBanTrong, GLSL_BAN_TRONG, GLSL_BAN_TRONG_XUYEN } = await import('./khuc-xa-gia.ts');
  const bt = taoBanTrong({ mau: '#557A45', cao: 0.55, go: 0.04, sz: 0.8, thap: false });
  type S = Parameters<typeof bt.va>[0];
  const s = { vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader, uniforms: {} } as unknown as S;
  assert.ok(bt.va(s));
  assert.match(s.vertexShader, /vBtP = transformed;/);
  assert.match(s.fragmentShader, /#define DA_BAN_TRONG/);
  assert.match(s.fragmentShader, /diffuseColor\.rgb \*= btF;/);
  assert.match(GLSL_BAN_TRONG, /floatBitsToUint\( btF \)/);
  assert.match(GLSL_BAN_TRONG, /sqrt\( max\( 1\.0 - btR \* btR, 0\.0 \) \)/);
  // Hạng ánh xuyên gắn cạnh dòng khuếch tán mà vat-lieu-da.ts thay (three r187): chỗ neo phải còn trong chunk.
  const { DONG_KHUECH_TAN } = await import('./khuc-xa-gia.ts');
  assert.ok(THREE.ShaderChunk.lights_physical_pars_fragment.includes(DONG_KHUECH_TAN));
  assert.match(GLSL_BAN_TRONG_XUYEN, /gBtMong/);
  bt.datBac(true);
  assert.equal(bt.u.uBtBeer.value, 0);
  assert.equal(bt.u.uBtXuyen.value, 0);
  const hong = { vertexShader: 'void main() {}', fragmentShader: 'void main() {}', uniforms: {} } as unknown as S;
  assert.equal(bt.va(hong), false);
  assert.equal(hong.fragmentShader, 'void main() {}');
});

// ---------- v4 3D-Đ11: cụm tinh thể, đá mẹ ----------
test('3D-Đ11: cụm tinh thể nằm trong khung Kho, 3–6 tinh thể, không tinh thể nào lọt hẳn trong đá mẹ', async () => {
  const { cumTinhThe, PHINH_DA_ME } = await import('./da-me.ts');
  for (const d of [...DANG_THO, undefined, 'la']) {
    for (const hat of [1, 7, 42, 99, 1234]) {
      const c = cumTinhThe(d, hatGiong(hat));
      for (const g of [c.tinhThe, c.daMe]) {
        const p = g.getAttribute('position');
        for (let i = 0; i < p.array.length; i++) assert.ok(Number.isFinite(p.array[i]), `${d}: đỉnh không hữu hạn`);
      }
      const b = c.tinhThe.boundingBox!.clone().union(c.daMe.boundingBox!);
      const ngang = Math.max(...[b.min.x, b.max.x, b.min.z, b.max.z].map(Math.abs));
      assert.ok(ngang <= 0.9 + 1e-6, `${d} hạt ${hat}: ngang ${ngang}`);
      assert.ok(b.max.y - b.min.y <= 1.1 + 1e-6, `${d} hạt ${hat}: cao ${b.max.y - b.min.y}`);
      assert.ok(c.dinhTinhThe.length >= 3 && c.dinhTinhThe.length <= 6, `${d}: ${c.dinhTinhThe.length} tinh thể`);
      const { tam, r } = c.khungDaMe;
      for (const p of c.dinhTinhThe) {
        const k = ((p.x - tam.x) / r.x) ** 2 + ((p.y - tam.y) / r.y) ** 2 + ((p.z - tam.z) / r.z) ** 2;
        assert.ok(k > (1 + PHINH_DA_ME) ** 2, `${d} hạt ${hat}: đỉnh tinh thể nằm trong đá mẹ (${k.toFixed(2)})`);
      }
      assert.ok(c.daMe.getAttribute('position').count / 3 <= 3000, 'đá mẹ quá 3k tam giác');
      assert.ok(c.tinhThe.getAttribute('aVo') && c.daMe.getAttribute('color'));
    }
  }
});

test('3D-Đ11: cùng hạt giống cùng cụm; Kho dùng cụm cho tinh-the, bàn giữ khối cũ', async () => {
  const { cumTinhThe } = await import('./da-me.ts');
  const a = cumTinhThe('bon-phuong', hatGiong(5)), b = cumTinhThe('bon-phuong', hatGiong(5));
  assert.deepEqual(Array.from(a.tinhThe.getAttribute('position').array), Array.from(b.tinhThe.getAttribute('position').array));
  assert.deepEqual(Array.from(a.daMe.getAttribute('position').array), Array.from(b.daMe.getAttribute('position').array));
  const ts = { mau: '#dfe8e6', kieu: 'tinh-the', tho: false, dangTho: 'bon-phuong', ior: 1.53, tanSac: null };
  const cum = khoiDa(ts, hatGiong(7), { cum: true });
  assert.ok(cum.daMe, 'Kho: thiếu đá mẹ');
  assert.ok(cum.dinh > 0 && cum.day > 0 && cum.dinh + cum.day <= 1.1 + 1e-6);
  assert.equal(khoiDa(ts, hatGiong(7)).daMe, undefined);
  // Đá đã mài hay đá thô trên Kho không thành cụm.
  assert.equal(khoiDa({ ...ts, kieu: 'tron' }, hatGiong(7), { cum: true }).daMe, undefined);
  assert.equal(khoiDa({ ...ts, tho: true }, hatGiong(7), { cum: true }).daMe, undefined);
});

test('3D-Đ11: đá mẹ bám mẫu thô không cắm xuống khay; vật liệu chặn NaN, bậc Thấp chỉ đổi uniform', async () => {
  const THREE = await import('three');
  const { khoiDaMeBam, taoVatLieuDaMe } = await import('./da-me.ts');
  for (const d of DANG_THO) {
    const h = khoiThoTheoDang(d, hatGiong(3));
    const g = khoiDaMeBam(h.boundingBox!, hatGiong(4));
    assert.ok(Math.abs(g.boundingBox!.min.y - h.boundingBox!.min.y) < 1e-6, `${d}: đáy đá mẹ lệch đáy mẫu`);
    assert.ok(g.getAttribute('position').count / 3 <= 3000);
  }
  const v = taoVatLieuDaMe('vua');
  const s = {
    vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    uniforms: {} as Record<string, { value: number }>,
  };
  v.vatLieu.onBeforeCompile(s as never, null as never);
  assert.match(s.vertexShader, /vDmP = transformed;/);
  assert.match(s.vertexShader, /beginnormal_vertex>[\s\S]*vDmN = objectNormal;/);
  assert.match(s.fragmentShader, /floatBitsToUint\( dmK \)/);
  assert.equal(s.uniforms.uDmBac.value, 1);
  v.datBac('thap');
  assert.equal(s.uniforms.uDmBac.value, 0);
  assert.equal(v.vatLieu.customProgramCacheKey(), 'da-me1');
  v.huy();
});

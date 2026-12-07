// K3: lô đá của một mỏ cho chất lỏng nặng. node --experimental-strip-types --test src/xuong/lo-mo.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cacLoMo, chonLo, daCuaLo, LO_TOI_THIEU, urlLoMo } from './lo-mo.ts';

const tt = (min: number, max = min) => ({ goc: `${min}`, min, max, doan: [{ min, max }], co: [], ghiChu: [] });
const da = (slug: string, mo: string[], tyTrong: ReturnType<typeof tt> | null = tt(3)) =>
  ({ slug, mo, thongSo: { doCung: null, chietSuat: null, tyTrong } });
const dl = {
  mo: [{ slug: 'luc-yen', ten: 'Lục Yên' }, { slug: 'thuong-xuan', ten: 'Thường Xuân' }],
  da: [
    da('spinel', ['luc-yen', 'quy-chau']), da('hong-ngoc', ['luc-yen']), da('tourmaline', ['luc-yen']),
    da('garnet', []), da('khong-so', ['luc-yen'], null), da('aquamarine', ['thuong-xuan']), da('topaz', ['thuong-xuan']),
  ],
};

test('K3: chỉ đá bài ghi mỏ đó và có tỷ trọng', () => {
  assert.deepEqual(daCuaLo(dl.da, 'luc-yen'), ['spinel', 'hong-ngoc', 'tourmaline'], 'không thêm garnet, bỏ đá không có số');
  assert.deepEqual(daCuaLo(dl.da, 'khong-co'), []);
});

test(`K3: mỏ dưới ${LO_TOI_THIEU} đá không có lô`, () => {
  assert.deepEqual(cacLoMo(dl).map((l) => l.slug), ['luc-yen']);
  assert.deepEqual(cacLoMo({ da: dl.da }), [], 'thiếu danh sách mỏ: không đoán');
});

test('K3: URL và đọc ?mo=', () => {
  assert.equal(urlLoMo('luc-yen'), '/phong-kiem-dinh/xuong/chat-long/?mo=luc-yen');
  const ds = cacLoMo(dl);
  assert.equal(chonLo(new URLSearchParams('mo=luc-yen'), ds)?.ten, 'Lục Yên');
  assert.equal(chonLo(new URLSearchParams('mo=thuong-xuan'), ds), null, 'mỏ có ít đá: chế độ thường');
  assert.equal(chonLo(new URLSearchParams('mo=xyz'), ds), null);
  assert.equal(chonLo(new URLSearchParams(''), ds), null);
  assert.equal(chonLo(new URLSearchParams('mo=luc-yen'), null), null);
});

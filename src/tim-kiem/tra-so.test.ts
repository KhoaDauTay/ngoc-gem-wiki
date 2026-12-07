import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nhanDangSo, urlTraSo } from './tra-so.ts';

test('số trần có thập phân trong 1,3–3,0 là chiết suất', () => {
  const k = nhanDangSo('1,76');
  assert.equal(k?.chinh.truong, 'cs');
  assert.equal(k?.chinh.chu, '1,76');
  assert.equal(urlTraSo(k!.chinh), '/da/?cs=1.76');
  assert.equal(k?.khac, undefined);
  assert.equal(nhanDangSo(' 1.544 ')?.chinh.url, '1.544');
});

test('số trần từ 2,0 kèm lối tra tỷ trọng', () => {
  const k = nhanDangSo('2,65');
  assert.equal(k?.chinh.truong, 'cs');
  assert.equal(k?.khac && urlTraSo(k.khac), '/da/?tt=2.65');
});

test('có từ khoá', () => {
  assert.equal(urlTraSo(nhanDangSo('chiết suất 1.76')!.chinh), '/da/?cs=1.76');
  assert.equal(urlTraSo(nhanDangSo('Chiết suất khoảng 1,54')!.chinh), '/da/?cs=1.54');
  assert.equal(urlTraSo(nhanDangSo('tỷ trọng 4')!.chinh), '/da/?tt=4');
  assert.equal(urlTraSo(nhanDangSo('tỉ trọng: 3,52')!.chinh), '/da/?tt=3.52');
  assert.equal(urlTraSo(nhanDangSo('4,0 tỷ trọng')!.chinh), '/da/?tt=4.0');
  assert.equal(nhanDangSo('ty trong ~2.7')?.chinh.chu, '2,7');
  assert.equal(nhanDangSo('RI 1.62')?.chinh.truong, 'cs');
});

test('không phải tra số', () => {
  for (const q of ['', 'ruby', '4', '9', '1,2', '3,5', '0,5', 'ruby 1,76', 'tỷ trọng 9', 'chiết suất 4', '1,76–1,77', 'độ cứng 7', 'kiểm định 2', 'chiết suất']) {
    assert.equal(nhanDangSo(q), null, q);
  }
});

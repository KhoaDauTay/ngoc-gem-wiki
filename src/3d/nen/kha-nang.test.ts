// Thử xếp bậc: node --experimental-strip-types --test src/3d/nen/kha-nang.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { xepBac, bacDuoi } from './kha-nang.ts';

test('iPhone (cảm ứng, dpr 3, Safari không có deviceMemory) vào Vừa, không vào Thấp', () => {
  assert.equal(xepBac({ camUng: true, dpr: 3, nhan: 4 }), 'vua');
  assert.equal(xepBac({ camUng: true, dpr: 3, nhan: 6 }), 'vua');
  assert.equal(xepBac({ camUng: true, dpr: 3 }), 'vua');
});

test('Pixel 7 (cảm ứng, 8 nhân, 8 GB, dpr 2,6) vào Vừa', () => {
  assert.equal(xepBac({ camUng: true, dpr: 2.625, nhan: 8, boNho: 8 }), 'vua');
});

test('máy rõ yếu vào Thấp', () => {
  assert.equal(xepBac({ camUng: true, nhan: 2 }), 'thap');
  assert.equal(xepBac({ camUng: true, nhan: 8, boNho: 2 }), 'thap');
  assert.equal(xepBac({ camUng: false, nhan: 2 }), 'thap');
  assert.equal(xepBac({ camUng: false, nhan: 8, boNho: 1 }), 'thap');
});

test('máy bàn: mạnh Cao, 4 nhân hoặc 4 GB Vừa', () => {
  assert.equal(xepBac({ camUng: false, nhan: 16, boNho: 8, dpr: 1 }), 'cao');
  assert.equal(xepBac({ camUng: false, nhan: 12 }), 'cao');
  assert.equal(xepBac({ camUng: false, nhan: 4, boNho: 8 }), 'vua');
  assert.equal(xepBac({ camUng: false, nhan: 8, boNho: 4 }), 'vua');
});

test('không rõ số nhân thì không hạ', () => {
  assert.equal(xepBac({ camUng: false, nhan: 0 }), 'cao');
  assert.equal(xepBac({ camUng: false }), 'cao');
});

test('bacDuoi hạ đúng một nấc', () => {
  assert.equal(bacDuoi('cao'), 'vua');
  assert.equal(bacDuoi('vua'), 'thap');
  assert.equal(bacDuoi('thap'), 'thap');
});

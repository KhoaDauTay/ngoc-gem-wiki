import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daTrenCanh, phaBazan, SAU_DA, viTriDa } from './bazan-mang.ts';
import type { LoCanh } from './canh.ts';

const lo = (them: Record<string, LoCanh['nac']>): LoCanh[] =>
  ['al', 'fe', 'ti', 'zr', 'mg', 'bazan-kiem'].map((ma) => ({ ma, ten: ma, mau: '#888888', nac: them[ma] ?? 'khong' }));

test('bazan-mang: đá trên cảnh theo kết quả và kệ', () => {
  assert.deepEqual(daTrenCanh({ dang: null, mau: null, lo: lo({ al: 'it' }) }), [], 'bài chưa ghi: không vẽ đá');
  const gop = daTrenCanh({ dang: 'thung-luc-giac', mau: '#2f62b8', lo: lo({ al: 'it', zr: 'it', mg: 'it', fe: 'it', ti: 'it', 'bazan-kiem': 'it' }) });
  assert.deepEqual(gop.map((d) => [d.loai, d.chinh]), [['sapphire', true], ['zircon', false], ['peridot', false]]);
  const zr = daTrenCanh({ dang: 'lang-tru-bon-phuong', mau: '#9a4a2a', lo: lo({ zr: 'it', 'bazan-kiem': 'it' }) });
  assert.deepEqual(zr.map((d) => d.loai), ['zircon']);
  // Không có bazan kiềm: vẽ đá của kết quả cùng kệ nếu bazan kiềm phun (không đoán từ kệ), nằm yên dưới sâu.
  const ke = lo({ al: 'it', fe: 'nhieu' });
  const vang = daTrenCanh({ dang: 'khong', mau: '#e6e2d8', lo: ke, ketQuaPhun: { dang: 'thung-luc-giac', mau: '#e2c13a' } });
  assert.deepEqual(vang.map((d) => [d.loai, d.mau, d.chinh]), [['sapphire', '#e2c13a', true]]);
  assert.deepEqual(daTrenCanh({ dang: 'khong', mau: '#e6e2d8', lo: lo({ al: 'it' }), ketQuaPhun: null }), [], 'bài chưa ghi khi phun: không vẽ');
  assert.deepEqual(daTrenCanh({ dang: 'khong', mau: '#e6e2d8', lo: ke }), [], 'thiếu ketQuaPhun: không đoán');
  // Kết quả "không có sapphire, zircon hay peridot" (có bazan kiềm): không vẽ, dù kệ thế nào.
  assert.deepEqual(daTrenCanh({ dang: 'khong', mau: '#e6e2d8', lo: lo({ fe: 'it', 'bazan-kiem': 'it' }), ketQuaPhun: { dang: 'thung-luc-giac', mau: '#000000' } }), []);
});

test('bazan-mang: tinh thể mọc tại chỗ, chỉ lên khi có bazan kiềm, cuối cùng nằm trong sa khoáng', () => {
  const co = lo({ al: 'it', 'bazan-kiem': 'it' });
  const khong = lo({ al: 'it' });
  // Giai đoạn mọc: đá nằm đúng nơi mọc, ống chưa có dung nham.
  const moc = phaBazan(2, { trong: 0.5, lo: co });
  assert.equal(moc.dau, 0);
  assert.equal(viTriDa('sapphire', moc).sau, SAU_DA.sapphire);
  assert.equal(viTriDa('sapphire', moc).mon, 0);
  // Cuối giai đoạn sau thứ nhất: đá đã theo ống lên gần mặt đất, mặt rỗ.
  const phun = phaBazan(3, { trong: 1, trongVai: 0.5, lo: co });
  const v = viTriDa('peridot', phun);
  assert.ok(v.sau < 0.2 && v.vao === 1 && v.mon === 1 && v.sa === 0);
  // Cuối: trong sa khoáng.
  assert.equal(viTriDa('zircon', phaBazan(3, { trong: 1, trongVai: 1, lo: co })).sa, 1);
  // Không có bazan kiềm: ống tối mãi, đá nằm yên.
  for (const tv of [0.2, 0.5, 0.8, 1]) {
    const p = phaBazan(3, { trong: 1, trongVai: tv, lo: khong });
    assert.equal(p.dau, 0);
    assert.equal(p.sa, 0);
    assert.deepEqual(viTriDa('sapphire', p), { sau: SAU_DA.sapphire, vao: 0, sa: 0, mon: 0 });
  }
  // Ba đá mọc ở ba độ sâu khác nhau.
  assert.equal(new Set(Object.values(SAU_DA)).size, 3);
});

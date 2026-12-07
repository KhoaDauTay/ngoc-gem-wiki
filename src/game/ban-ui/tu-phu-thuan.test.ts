// Tủ dụng cụ phụ (review-san-pham.md 2.7): che tên mẫu, điều kiện có kết quả, dòng sổ, thứ tự sổ.
// Chạy: node --experimental-strip-types --test src/game/ban-ui/tu-phu-thuan.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { DaGame } from '../kiem-dinh.ts';
import {
  MA_TU_PHU, TEN_MAU, cheChu, coKetQuaTuPhu, daChoTuPhu, dongSoPhu, sapSo, taoCheTenDa, tenTuPhu, type DongPhu,
} from './tu-phu-thuan.ts';

// Mẫu tối thiểu: chỉ các trường tủ phụ và canDuLieu của Xưởng đọc.
const da = (o: Record<string, unknown>): DaGame => ({
  slug: 'x', ten: 'X', thongSo: { tyTrong: null }, ...o,
}) as unknown as DaGame;

const spinel = da({
  slug: 'spinel', ten: 'Spinel', tenViet: 'Đá spinel', tenEn: 'Spinel',
  thongSo: { tyTrong: { min: 3.58, max: 3.61, doan: [{ min: 3.58, max: 3.61 }], goc: '3,58–3,61' } },
  chelsea: { hang: [{ dieuKien: 'Spinel lam coban Lục Yên', phanUng: 'co', mau: ['hồng', 'đỏ'], chu: 'Spinel lam coban Lục Yên hiện hồng đến đỏ' }] },
  quangPho: { hang: [
    { dieuKien: null, kieu: 'co-so', net: [{ kieu: 'vach', nm: 685 }], chu: 'Vạch 685 nm, khác ruby' },
    { dieuKien: 'Spinel lam', kieu: 'thieu-so', net: [], chu: 'Spinel lam tả bằng chữ' },
  ] },
});
const ruby = da({ slug: 'hong-ngoc', ten: 'Ruby', tenViet: 'Hồng ngọc' });
const che = taoCheTenDa([spinel, ruby]);

test('tủ có ba dụng cụ, tên lấy từ danh mục Xưởng', () => {
  assert.deepEqual([...MA_TU_PHU], ['quang-pho', 'chelsea', 'can-thuy-tinh']);
  assert.equal(tenTuPhu('chelsea'), 'Kính lọc Chelsea');
  assert.equal(tenTuPhu('can-thuy-tinh'), 'Cân thuỷ tĩnh');
});

test('daChoTuPhu: không còn tên đá ở đâu trong bản sao (kể cả chữ bài quang phổ, Chelsea)', () => {
  const m = daChoTuPhu(spinel, che);
  assert.equal(m.ten, TEN_MAU);
  assert.equal(m.slug, 'mau');
  assert.equal(m.tenViet, undefined);
  assert.equal(m.tenEn, undefined);
  const chu = JSON.stringify(m).toLocaleLowerCase('vi');
  for (const ten of ['spinel', 'ruby', 'hồng ngọc']) assert.ok(!chu.includes(`"${ten}`) && !chu.includes(` ${ten}`), `còn tên ${ten}: ${chu}`);
  assert.ok(!chu.includes('ẩn tên'));
  const x = m as unknown as { chelsea: { hang: { dieuKien: string; chu: string }[] }; quangPho: { hang: { chu: string }[] } };
  assert.equal(x.chelsea.hang[0]!.dieuKien, 'lam coban Lục Yên');
  // Hàng chỉ tả bằng chữ bị bỏ; số đo giữ nguyên.
  assert.equal(x.quangPho.hang.length, 1);
  assert.equal(x.quangPho.hang[0]!.chu, 'Vạch 685 nm, khác');
  assert.equal(m.thongSo.tyTrong?.goc, '3,58–3,61');
  // Bản gốc không bị sửa.
  assert.equal(spinel.ten, 'Spinel');
});

test('cheChu bỏ phần che, gọn dấu câu', () => {
  assert.equal(cheChu(che, 'Ruby, spinel: không đặc trưng'), 'không đặc trưng');
  assert.equal(cheChu(che, 'Không có dải đặc trưng, như phần lớn ruby'), 'Không có dải đặc trưng, như phần lớn');
});

test('coKetQuaTuPhu theo canDuLieu của Xưởng, trên bản đã che', () => {
  const m = daChoTuPhu(spinel, che);
  assert.equal(coKetQuaTuPhu('quang-pho', m), true);
  assert.equal(coKetQuaTuPhu('chelsea', m), true);
  assert.equal(coKetQuaTuPhu('can-thuy-tinh', m), true);
  const r = daChoTuPhu(ruby, che);
  assert.equal(coKetQuaTuPhu('quang-pho', r), false);
  assert.equal(coKetQuaTuPhu('chelsea', r), false);
  assert.equal(coKetQuaTuPhu('can-thuy-tinh', r), false);
  // Chỉ có hàng tả bằng chữ: coi như không có kết quả.
  const chiChu = daChoTuPhu(da({ quangPho: { hang: [{ dieuKien: null, kieu: 'thieu-so', net: [], chu: 'tả bằng chữ' }] } }), che);
  assert.equal(coKetQuaTuPhu('quang-pho', chiChu), false);
});

test('dongSoPhu: tên dụng cụ đầu dòng, không chuỗi " · ", không lặp "qua kính lọc"', () => {
  assert.equal(dongSoPhu('can-thuy-tinh', 'A 5,20 · W 3,75 · SG 3,59'), 'Cân thuỷ tĩnh: A 5,20, W 3,75, SG 3,59');
  assert.equal(dongSoPhu('chelsea', 'qua kính lọc đỏ'), 'Kính lọc Chelsea: đỏ');
  assert.equal(dongSoPhu('quang-pho', 'vạch 685 nm'), 'Kính quang phổ: vạch 685 nm');
  assert.equal(dongSoPhu('chelsea', 'Lam coban Lục Yên: hồng hoặc đỏ'), 'Kính lọc Chelsea: hồng hoặc đỏ (lam coban Lục Yên)');
});

test('sapSo: dòng tủ phụ chen đúng chỗ theo thời gian, đo lại giữ chỗ', () => {
  const ghi = new Map([['a', 'A'], ['b', 'B'], ['c', 'C']]);
  const phu = new Map<string, DongPhu>([['quang-pho', { chu: 'Q', sau: 1 }], ['chelsea', { chu: 'H', sau: 3 }]]);
  assert.deepEqual(sapSo(['a', 'b', 'c'], ghi, phu).map((x) => x.chu), ['A', 'Q', 'B', 'C', 'H']);
  assert.deepEqual(sapSo([], new Map(), new Map([['x', { chu: 'X', sau: 0 }]])).map((x) => `${x.chu}${x.phu ? '*' : ''}`), ['X*']);
  // sau vượt số dòng chính (bản lưu khôi phục ít dòng hơn): xuống cuối.
  assert.deepEqual(sapSo(['a'], ghi, new Map([['x', { chu: 'X', sau: 5 }]])).map((x) => x.chu), ['A', 'X']);
});

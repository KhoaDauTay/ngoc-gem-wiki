import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tenDayDu, tenHaiDong, soTenViet, tenVietRieng } from './ten-da.ts';

test('tenDayDu', () => {
  assert.equal(tenDayDu({ ten: 'Ruby', tenViet: 'Hồng ngọc' }), 'Ruby (Hồng ngọc)');
  assert.equal(tenDayDu({ ten: 'Topaz' }), 'Topaz');
  assert.equal(tenDayDu({ ten: 'Topaz', tenViet: null }), 'Topaz');
  assert.equal(tenDayDu({ ten: 'Spinel', tenViet: ' spinel ' }), 'Spinel');
  assert.equal(tenDayDu({ ten: 'Amber', tenViet: '' }), 'Amber');
});

test('tenHaiDong', () => {
  assert.deepEqual(tenHaiDong({ ten: 'Amber', tenViet: 'Hổ phách' }), { chinh: 'Amber', phu: 'Hổ phách' });
  assert.deepEqual(tenHaiDong({ ten: 'Topaz' }), { chinh: 'Topaz' });
  assert.equal(tenVietRieng({ ten: 'Opal', tenViet: 'Opal' }), undefined);
});

test('soTenViet: đá không có tên Việt xếp theo tên chính, chung một dãy', () => {
  const ds = [
    { ten: 'Ruby', tenViet: 'Hồng ngọc' },
    { ten: 'Amber', tenViet: 'Hổ phách' },
    { ten: 'Topaz' },
    { ten: 'Beryl' },
  ].sort(soTenViet);
  assert.deepEqual(ds.map((d) => d.ten), ['Beryl', 'Amber', 'Ruby', 'Topaz']);
});

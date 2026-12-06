// Thử vật lý chất lỏng nặng: node --experimental-strip-types --test src/3d/ban/dung-cu/chat-long-vat-ly.test.ts
// Tiêu chí: docs/phien-ban/hieu-ung-3d-ke-hoach.md mục 3.7 "Đo riêng".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moPhongTha, taoTrangThaiTha } from './chat-long-vat-ly.ts';
import type { KetQuaNoi } from '../../../game/ban';

const CAC_KET: KetQuaNoi[] = ['chim', 'noi', 'lo-lung'];
const CHENH = [0, 0.01, 0.02, 0.05, 0.1, 0.2, 0.3, 0.5, 0.8, 1.2, 1.6, 2.5];
const LONG = [2.57, 2.62, 2.65, 2.89, 3.05, 3.32];

test('chìm: chạm đáy sớm hơn NGHIÊM NGẶT khi chênh tăng', () => {
  for (const tyTrongLong of LONG) {
    let truoc = Infinity;
    for (const chenh of CHENH) {
      const q = moPhongTha({ ket: 'chim', chenh, tyTrongLong, hat: 3 });
      assert.ok(q.tChamDay != null);
      assert.ok(q.tChamDay! < truoc, `ρl ${tyTrongLong} chênh ${chenh}: ${q.tChamDay} ≥ ${truoc}`);
      truoc = q.tChamDay!;
    }
  }
});

test('tổng ≤ 1,6 s, hướng rõ ≤ 0,3 s, không NaN', () => {
  const st = taoTrangThaiTha();
  for (const ket of CAC_KET) for (const chenh of CHENH) for (const tyTrongLong of LONG) for (const hat of [1, 99, 123456]) {
    const q = moPhongTha({ ket, chenh, tyTrongLong, hat });
    assert.ok(q.ms <= 1600 && q.ms >= 400, `${ket} ${chenh}: ${q.ms} ms`);
    assert.ok(q.tRoRang <= 0.3, `${ket} ${chenh} ${tyTrongLong}: rõ lúc ${q.tRoRang}`);
    for (let t = 0; t <= q.ms / 1000 + 0.1; t += 1 / 60) {
      q.mau(t, st);
      assert.ok(Number.isFinite(st.y) && Number.isFinite(st.v) && Number.isFinite(st.goc));
      assert.ok(st.y <= 1 && st.y >= -0.2);
    }
  }
});

test('ba vị trí cuối lệch nhau ≥ 15% chiều cao cột và đúng kết quả của ban.ts', () => {
  for (const chenh of CHENH) {
    const c = moPhongTha({ ket: 'chim', chenh, tyTrongLong: 2.89 }).cuoi;
    const n = moPhongTha({ ket: 'noi', chenh, tyTrongLong: 2.89 }).cuoi;
    const l = moPhongTha({ ket: 'lo-lung', chenh, tyTrongLong: 2.89, hat: 5 }).cuoi;
    assert.ok(c - l >= 0.15 && l - n >= 0.15, `${chenh}: ${n} ${l} ${c}`);
    assert.ok(c > 0.85, 'chìm nằm đáy');
    assert.ok(n < 0.1, 'nổi ở mặt');
    assert.ok(Math.abs(l - 0.5) <= 0.02 + 1e-9, 'lơ lửng giữa cột, trôi ±0,02');
  }
});

test('chỉ chìm mới chạm đáy; trạng thái cuối khớp cuoi, xong = true', () => {
  const st = taoTrangThaiTha();
  for (const ket of CAC_KET) {
    const q = moPhongTha({ ket, chenh: 0.2, tyTrongLong: 3.05, hat: 9 });
    assert.equal(q.tChamDay != null, ket === 'chim');
    q.mau(q.ms / 1000 + 0.01, st);
    assert.ok(st.xong && Math.abs(st.y - q.cuoi) < 1e-6 && st.goc === q.gocCuoi);
    assert.ok(Math.abs(q.sau(1) - q.cuoi) < 1e-6);
    assert.ok(Math.abs(q.sau(5) - q.cuoi) < 1e-6 && Number.isFinite(q.sau(-1)));
  }
});

test('cùng hạt giống → cùng quỹ đạo; hạt khác → xoay khác', () => {
  const a = moPhongTha({ ket: 'noi', chenh: 0.1, hat: 42 });
  const b = moPhongTha({ ket: 'noi', chenh: 0.1, hat: 42 });
  const c = moPhongTha({ ket: 'noi', chenh: 0.1, hat: 43 });
  const sa = taoTrangThaiTha(), sb = taoTrangThaiTha(), sc = taoTrangThaiTha();
  let khac = 0;
  for (let t = 0; t < 1; t += 0.05) {
    a.mau(t, sa); b.mau(t, sb); c.mau(t, sc);
    assert.equal(sa.y, sb.y);
    assert.equal(sa.goc, sb.goc);
    khac += Math.abs(sa.goc - sc.goc);
  }
  assert.ok(khac > 0);
});

test('thiếu dữ liệu (chênh/tỷ trọng chất lỏng null) vẫn chạy', () => {
  for (const ket of CAC_KET) {
    const q = moPhongTha({ ket, chenh: null, tyTrongLong: null });
    assert.ok(q.ms > 0 && Number.isFinite(q.cuoi));
  }
});

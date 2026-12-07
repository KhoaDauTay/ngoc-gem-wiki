// node --experimental-strip-types --test src/game/lich-su-theo-da.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gomTheoDa, gopLienNhau, laBoDo, thoiGianTuongDoi, tomNgan, khoaO } from './lich-su-theo-da.ts';
import type { BanGhi } from './luu';

let n = 0;
const bg = (b: Partial<BanGhi> & Pick<BanGhi, 'tro'>): BanGhi => ({ id: `b${++n}`, luc: 0, cuoi: 0, ket: 'do', tom: '', ...b });

test('khoaO: Xưởng theo dụng cụ, mỗi bàn một ô, game không có ô', () => {
  assert.equal(khoaO(bg({ tro: 'xuong', rieng: { dungCu: 'khuc-xa-ke' } })), 'khuc-xa-ke');
  assert.equal(khoaO(bg({ tro: 'phan-loai', rieng: { dungCu: 'uv' } })), 'phan-loai');
  assert.equal(khoaO(bg({ tro: 'phan-cap', rieng: { dungCu: 'mau-da' } })), 'phan-cap');
  assert.equal(khoaO(bg({ tro: 'ca-kiem-dinh' })), null);
  assert.equal(khoaO(bg({ tro: 'xuong' })), null);
});

test('gomTheoDa: ô theo thứ tự dụng cụ, lần đo mới nhất, ô trống, ô ngoài danh sách, dòng game', () => {
  const so = [
    bg({ tro: 'xuong', da: 'ruby', cuoi: 10, tom: 'cũ', rieng: { dungCu: 'khuc-xa-ke' } }),
    bg({ tro: 'xuong', da: 'ruby', cuoi: 30, tom: 'mới', rieng: { dungCu: 'khuc-xa-ke' } }),
    bg({ tro: 'phan-cap', da: 'ruby', cuoi: 20, tom: 'Màu: x', rieng: { dungCu: 'mau-da' } }),
    bg({ tro: 'ca-kiem-dinh', da: 'ruby', cuoi: 5, ket: 'dung', daKhac: ['spinel'] }),
    bg({ tro: 'ca-kiem-dinh', da: 'ruby', cuoi: 6, ket: 'sai' }),
    bg({ tro: 'that-gia', daKhac: ['ruby', 'spinel'], cuoi: 40, ket: 'xong' }),
    bg({ tro: 'xuong', da: 'topaz', cuoi: 50, rieng: { dungCu: 'uv' } }),
  ];
  const the = gomTheoDa(so, { ruby: ['khuc-xa-ke', 'uv', 'phan-loai'], topaz: ['uv'], spinel: ['uv'] });
  assert.deepEqual(the.map((t) => t.slug), ['topaz', 'ruby', 'spinel']);
  const ruby = the.find((t) => t.slug === 'ruby')!;
  assert.equal(ruby.cuoi, 40);
  assert.deepEqual(ruby.o.map((o) => [o.ma, o.moi?.tom ?? null, o.soPhien]), [
    ['khuc-xa-ke', 'mới', 2], ['uv', null, 0], ['phan-loai', null, 0], ['phan-cap', 'Màu: x', 1],
  ]);
  assert.deepEqual(ruby.game.map((g) => [g.tro, g.so, g.dung]), [['ca-kiem-dinh', 2, 1], ['that-gia', 1, 0]]);
  // Đá khách gọi tên trong ca kiểm định không thành thẻ riêng; đá trong lượt câu hỏi thì có.
  const spinel = the.find((t) => t.slug === 'spinel')!;
  assert.deepEqual(spinel.game.map((g) => g.tro), ['that-gia']);
});

test('gomTheoDa: lọc theo trò và theo đá; lọc đá chưa có dòng vẫn ra thẻ trống', () => {
  const so = [
    bg({ tro: 'xuong', da: 'ruby', cuoi: 1, rieng: { dungCu: 'uv' } }),
    bg({ tro: 'ca-kiem-dinh', da: 'topaz', cuoi: 2, ket: 'dung' }),
  ];
  const ds = { ruby: ['uv'], topaz: ['uv'], opal: ['uv', 'kinh-lup'] };
  assert.deepEqual(gomTheoDa(so, ds, { tro: 'xuong' }).map((t) => t.slug), ['ruby']);
  assert.deepEqual(gomTheoDa(so, ds, { da: 'topaz' }).map((t) => t.slug), ['topaz']);
  const opal = gomTheoDa(so, ds, { da: 'opal' });
  assert.equal(opal.length, 1);
  assert.deepEqual(opal[0].o.map((o) => o.moi), [null, null]);
  assert.deepEqual(gomTheoDa(so, ds, { da: 'khong-co' }), []);
  assert.deepEqual(gomTheoDa(so, ds, { da: 'opal', tro: 'xuong' }), []);
});

test('laBoDo + gopLienNhau: chỉ gộp từ 2 lượt bỏ dở liền nhau', () => {
  const a = bg({ tro: 'that-gia', ket: 'do', diem: 0 });
  const b = bg({ tro: 'thuat-ngu', ket: 'do' });
  const c = bg({ tro: 'that-gia', ket: 'do', diem: 20 });
  const d = bg({ tro: 'nguon-goc', ket: 'xong', diem: 0 });
  const e = bg({ tro: 'xuong', ket: 'do' });
  assert.deepEqual([a, b, c, d, e].map(laBoDo), [true, true, false, false, false]);
  const g = gopLienNhau([a, b, c, a, e, b, a, b], laBoDo);
  assert.deepEqual(g.map((m) => ('gop' in m ? m.gop.length : 'mot')), [2, 'mot', 'mot', 'mot', 3]);
  assert.deepEqual(gopLienNhau([], laBoDo), []);
});

test('thoiGianTuongDoi', () => {
  const bay = new Date(2026, 11, 7, 15, 0).getTime();
  assert.equal(thoiGianTuongDoi(bay - 10_000, bay), 'Vừa xong');
  assert.equal(thoiGianTuongDoi(bay + 10_000, bay), 'Vừa xong');
  assert.equal(thoiGianTuongDoi(bay - 5 * 60_000, bay), '5 phút trước');
  assert.equal(thoiGianTuongDoi(new Date(2026, 11, 7, 9, 0).getTime(), bay), '6 giờ trước');
  assert.equal(thoiGianTuongDoi(new Date(2026, 11, 6, 23, 0).getTime(), bay), 'Hôm qua');
  assert.equal(thoiGianTuongDoi(new Date(2026, 11, 3, 12, 0).getTime(), bay), '4 ngày trước');
  assert.equal(thoiGianTuongDoi(new Date(2026, 9, 1).getTime(), bay), null);
});

test('tomNgan', () => {
  assert.equal(tomNgan('  ngắn  '), 'ngắn');
  const dai = 'n 1,762–1,770, lưỡng chiết 0,008, một trục âm, đọc ở ánh sáng natri, vạch bóng rõ';
  const t = tomNgan(dai, 40);
  assert.ok(t.length <= 41 && t.endsWith('…'), t);
  assert.ok(!/[,\s]…$/.test(t), t);
});

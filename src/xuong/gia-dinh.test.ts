// Mẫu giả định (review 3.4): DaGame tổng hợp chạy đúng nhánh vật lý của dụng cụ.
// Chạy: node --experimental-strip-types --test src/xuong/gia-dinh.test.ts
import { register } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const MOC = `
const DUOI = ['.ts', '.mts', '.js', '.mjs', '.json'];
export async function resolve(s, c, next) {
  try { return await next(s, c); } catch (e) {
    const tuongDoi = s.startsWith('./') || s.startsWith('../');
    if (e && e.code === 'ERR_MODULE_NOT_FOUND' && tuongDoi && !DUOI.some((d) => s.endsWith(d))) return next(s + '.ts', c);
    throw e;
  }
}`;
register(`data:text/javascript,${encodeURIComponent(MOC)}`);

const G = await import('./gia-dinh.ts');
const { vachKhucXa } = await import('../3d/hieu-ung/cong-thuc.ts');
const { noiChim } = await import('../game/ban.ts');
const { THEO_MA } = await import('./hop-dong.ts');

const ts = (x: Partial<import('./gia-dinh.ts').ThamSoGiaDinh>) => ({ ...G.THAM_SO_DAU, ...x });

test('docThamSo: mặc định, dấu phẩy, kẹp khoảng, làm tròn theo bước', () => {
  assert.deepEqual(G.docThamSo(new URLSearchParams('')), G.THAM_SO_DAU);
  const t = G.docThamSo(new URLSearchParams('cs=1,702&lc=0.5&tt=1&qt=luong-truc'));
  assert.equal(t.cs, 1.7);
  assert.equal(t.lc, 0.3);
  assert.equal(t.tt, 2);
  assert.equal(t.qt, 'luong-truc');
  assert.equal(G.docThamSo(new URLSearchParams('qt=abc&cs=x')).qt, G.THAM_SO_DAU.qt);
  assert.equal(G.docThamSo(new URLSearchParams('cs=x')).cs, G.THAM_SO_DAU.cs);
});

test('thamSoUrl: chỉ biến dụng cụ cần', () => {
  const t = ts({ cs: 1.7, lc: 0.01, tt: 3.5, qt: 'dang-huong' });
  assert.deepEqual(G.thamSoUrl(t, 'khuc-xa-ke'), [['cs', '1.7'], ['lc', '0.01']]);
  assert.deepEqual(G.thamSoUrl(t, 'chat-long'), [['tt', '3.5']]);
  assert.deepEqual(G.thamSoUrl(t, 'phan-cuc'), [['qt', 'dang-huong']]);
  assert.deepEqual(G.thamSoUrl(t, 'uv'), []);
});

test('mẫu giả định có dữ liệu cho đúng dụng cụ của nó, không cho dụng cụ khác', () => {
  for (const ma of ['khuc-xa-ke', 'chat-long', 'can-thuy-tinh', 'phan-cuc'] as const) {
    assert.ok(THEO_MA.get(ma)!.canDuLieu(G.taoDaGiaDinh(G.THAM_SO_DAU, ma)), ma);
  }
  const d = G.taoDaGiaDinh(G.THAM_SO_DAU, 'chat-long');
  assert.equal(d.thongSo.chietSuat, null);
  assert.equal(d.dangHuong, null);
  assert.equal(d.slug, G.SLUG_GIA_DINH);
});

/** Như vaoKx của khuc-xa-ke.ts (hàng 0). */
function vaoKx(d: ReturnType<typeof G.taoDaGiaDinh>, L: number) {
  const doan = d.thongSo.chietSuat!.doan[0]!;
  const b0 = d.kiemDinh?.luongChiet?.max ?? null;
  const b = b0 != null && b0 > 0 ? Math.min(b0, doan.max - doan.min) : null;
  const q = d.quangTinh!;
  return {
    nThap: doan.min < L ? doan.min : null, vuotThang: doan.min >= L, luongChiet: b,
    quangTinh: { loai: q.loai, dau: q.dau === 'duong' ? '+' as const : null, suy: false }, tanSac: null, gioiHan: L, diem: false,
  };
}

test('khúc xạ kế: một ranh giới khi lưỡng chiết 0, kết quả âm khi vượt dầu tiếp xúc, hai ranh giới tách khi tăng lưỡng chiết', () => {
  const L = 1.81;
  const mot = vachKhucXa(vaoKx(G.taoDaGiaDinh(ts({ cs: 1.7, lc: 0 }), 'khuc-xa-ke'), L), 0, null, 'natri');
  assert.equal(mot.so, 1);
  assert.ok(Math.abs(mot.n[0] - 1.7) < 1e-9);
  const am = vachKhucXa(vaoKx(G.taoDaGiaDinh(ts({ cs: 1.85, lc: 0 }), 'khuc-xa-ke'), L), 0, null, 'natri');
  assert.equal(am.am, true);
  // Dầu 1,79: cùng mẫu 1,80 thì vượt, dầu 1,81 thì còn ranh giới.
  const d180 = G.taoDaGiaDinh(ts({ cs: 1.8, lc: 0 }), 'khuc-xa-ke');
  assert.equal(vachKhucXa(vaoKx(d180, 1.79), 0, null, 'natri').am, true);
  assert.equal(vachKhucXa(vaoKx(d180, 1.81), 0, null, 'natri').so, 1);
  // Đơn trục: xoay đá thì có góc thấy hai ranh giới, khoảng cách lớn nhất bằng lưỡng chiết.
  const hai = G.taoDaGiaDinh(ts({ cs: 1.6, lc: 0.03 }), 'khuc-xa-ke');
  let rongNhat = 0;
  for (let g = 0; g <= 180; g += 5) {
    const kq = vachKhucXa(vaoKx(hai, L), (g * Math.PI) / 180, null, 'natri');
    if (kq.so === 2) rongNhat = Math.max(rongNhat, kq.n[1] - kq.n[0]);
  }
  assert.ok(Math.abs(rongNhat - 0.03) < 1e-6, String(rongNhat));
});

test('chất lỏng nặng: lơ lửng khi tỷ trọng bằng lọ, chìm khi nặng hơn, nổi khi nhẹ hơn', () => {
  const tt = (x: number) => G.taoDaGiaDinh(ts({ tt: x }), 'chat-long').thongSo.tyTrong!.min;
  assert.equal(noiChim(tt(3.33), 3.33, 0.01), 'lo-lung');
  assert.equal(noiChim(tt(3.5), 3.33, 0.01), 'chim');
  assert.equal(noiChim(tt(3.2), 3.33, 0.01), 'noi');
});

test('phân cực: quang tính người dùng chọn quyết định đẳng hướng hay dị hướng', () => {
  assert.equal(G.taoDaGiaDinh(ts({ qt: 'dang-huong' }), 'phan-cuc').dangHuong, 'dang-huong');
  assert.equal(G.taoDaGiaDinh(ts({ qt: 'luong-truc' }), 'phan-cuc').quangTinh?.loai, 'luong-truc');
  assert.equal(G.taoDaGiaDinh(ts({ qt: 'don-truc' }), 'phan-cuc').dangHuong, 'di-huong');
});

test('doiMau: cùng mẫu giả định nhưng biến đổi là mẫu mới', () => {
  const a = G.taoDaGiaDinh(G.THAM_SO_DAU, 'khuc-xa-ke');
  const b = G.taoDaGiaDinh(ts({ cs: 1.7 }), 'khuc-xa-ke');
  assert.equal(G.doiMau(a, a), false);
  assert.equal(G.doiMau(a, b), true);
});

// Hồ sơ mẫu vật (review 3.1): chữ số đọc, cột "Bài ghi", tiến độ n/m.
// Chạy: node --experimental-strip-types --test src/xuong/ho-so.test.ts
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

const H = await import('./ho-so.ts');
type DaGame = import('../game/kiem-dinh.ts').DaGame;

const gt = (goc: string, min: number, max = min) => ({ goc, min, max, doan: [{ min, max }], co: [], ghiChu: [] });
const DA: DaGame = {
  slug: 'mau-thu', ten: 'Mẫu thử', mau: '#888888', kieu: 'tron', mauSac: ['do', 'hong'],
  thongSo: { doCung: gt('9', 9), chietSuat: gt('1,762–1,770', 1.762, 1.77), tyTrong: gt('4,00', 4) },
  dangHuong: 'di-huong', quangTinh: { loai: 'don-truc', dau: 'am' }, nhanDoi: false, phanCucDiThuong: null,
  kiemDinh: {
    luongChiet: gt('0,008', 0.008), daSac: { chu: 'Mạnh: đỏ ánh tím', lop: null },
    phatQuang: { chu: 'Đỏ', lop: null }, catKhai: null, baoThe: ['Tơ (ẩn tên)'], baoTheGoc: ['Tơ rutil'],
  },
  choiDuoc: { doCung: true, chietSuat: true, tyTrong: true, phanCuc: true, daSac: true, phatQuang: true },
  deNham: [], mo: [], noiXuatHien: [],
};

test('chuSoDoc: chiết suất, tỷ trọng, khoảng giữa hai lọ', () => {
  assert.equal(H.chuSoDoc({ cs: 1.762 }), 'Chiết suất 1,762');
  assert.equal(H.chuSoDoc({ cs: 1.76 }), 'Chiết suất 1,760');
  assert.equal(H.chuSoDoc({ tt: 4 }), 'Tỷ trọng 4,00');
  assert.equal(H.chuSoDoc({ ttTu: 3.33, ttDen: 4.2 }), 'Tỷ trọng giữa 3,33 và 4,20');
  assert.equal(H.chuSoDoc({}), null);
});

test('baiGhiCho: chữ bài theo dụng cụ, bao thể bản chưa che tên', () => {
  assert.deepEqual(H.baiGhiCho('khuc-xa-ke', DA), ['Chiết suất 1,762–1,770', 'Lưỡng chiết 0,008']);
  assert.deepEqual(H.baiGhiCho('chat-long', DA), ['Tỷ trọng 4,00']);
  assert.deepEqual(H.baiGhiCho('phan-cuc', DA), ['Dị hướng, đơn trục âm']);
  assert.deepEqual(H.baiGhiCho('luong-sac', DA), ['Mạnh: đỏ ánh tím']);
  assert.deepEqual(H.baiGhiCho('uv', DA), ['Đỏ']);
  assert.deepEqual(H.baiGhiCho('so-mau', DA), ['Đỏ, hồng']);
  assert.deepEqual(H.baiGhiCho('hien-vi', DA), ['Tơ rutil']);
  assert.deepEqual(H.baiGhiCho('quang-pho', DA), []);
});

test('tienDoHoSo: chỉ đếm dụng cụ có dữ liệu cho đá', () => {
  const ds = H.dungCuCuaDaHoSo(DA).map((t) => t.ma);
  assert.ok(ds.includes('khuc-xa-ke') && ds.includes('chat-long'));
  assert.ok(!ds.includes('quang-pho'), 'không có dữ liệu quang phổ');
  const p = { 'khuc-xa-ke': { doc: 'x', luc: 1 }, 'quang-pho': { doc: 'y', luc: 1 } };
  assert.deepEqual(H.tienDoHoSo(p, DA), { n: 1, tong: ds.length });
});

// Thử phần thuần của sân khấu Xưởng: node --test src/3d/xuong/thuan.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cachVuaKhung, chietSuatVe, daSac3D, kepQuyDao, phanCuc3D, quangTinh3D, thongSoTuDa, tienToi, viTriMay, type DaSanKhau } from './thuan.ts';

const so = (min: number, max = min) => ({ goc: `${min}`, min, max, doan: [{ min, max }], co: [], ghiChu: [] });
const da = (them: Partial<DaSanKhau> = {}): DaSanKhau => ({
  slug: 'thu', mau: '#c62828', kieu: 'tron',
  thongSo: { doCung: so(9), chietSuat: so(1.762, 1.77), tyTrong: so(4), heTinhThe: 'Ba phương' },
  ...them,
});

test('chiết suất vẽ = mép thấp đoạn đầu; thiếu thì null', () => {
  assert.equal(chietSuatVe(da()), 1.762);
  assert.equal(chietSuatVe(da({ thongSo: { doCung: null, chietSuat: null, tyTrong: null } })), null);
});

test('quang tính: suy từ hệ tinh thể khi bài không ghi, không đoán dấu', () => {
  assert.deepEqual(quangTinh3D(da()), { loai: 'don-truc', dau: null, suy: true });
  assert.deepEqual(quangTinh3D(da({ quangTinh: { loai: 'don-truc', dau: 'am' } })), { loai: 'don-truc', dau: '-', suy: false });
  assert.equal(quangTinh3D(da({ thongSo: { doCung: null, chietSuat: null, tyTrong: null } })), null);
});

test('đa sắc chỉ khi bài tách được màu', () => {
  const kd = (daSacMau: unknown) => ({ kiemDinh: { luongChiet: null, daSac: null, phatQuang: null, catKhai: null, baoThe: [], daSacMau } }) as Partial<DaSanKhau>;
  assert.equal(daSac3D(da()), null);
  assert.equal(daSac3D(da(kd({ mau: [], baMau: false, cuong: null, tuBai: false }))), null);
  const ds = daSac3D(da(kd({ mau: [{ chu: 'đỏ', ten: 'đỏ', hex: '#c62828' }, { chu: 'cam', ten: 'cam', hex: '#e8792b' }], baMau: false, cuong: null, tuBai: true })), 0.5);
  assert.deepEqual(ds?.mau, ['#c62828', '#e8792b']);
  assert.equal(ds?.tuongPhan, 1);
  assert.equal(ds?.phi, 0.5);
});

test('phân cực theo dangHuong', () => {
  assert.deepEqual(phanCuc3D(da({ dangHuong: 'di-huong' })), { diHuong: true });
  assert.deepEqual(phanCuc3D(da({ dangHuong: 'dang-huong' })), { diHuong: false });
  assert.deepEqual(phanCuc3D(da({ dangHuong: 'dang-huong', phanCucDiThuong: { yeu: false } })), { diHuong: false, diThuong: true });
  assert.deepEqual(phanCuc3D(da({ dangHuong: null })), { diHuong: null });
});

test('thongSoTuDa: nhân đôi chỉ khi có lưỡng chiết', () => {
  const ts = thongSoTuDa(da({ nhanDoi: true, tanSac: 0.018 }));
  assert.equal(ts.ior, 1.762);
  assert.equal(ts.tanSac, 0.018);
  assert.equal(ts.luongChiet, null);
  assert.equal(ts.nhanDoi, false);
  assert.equal(ts.tho, false);
  const ts2 = thongSoTuDa(da({ nhanDoi: true }), { luongChiet: 0.008, tho: true });
  assert.equal(ts2.nhanDoi, true);
  assert.equal(ts2.tho, true);
});

test('máy quay quỹ đạo', () => {
  const p = viTriMay({ nhin: [0, 1, 0], ngang: 0, cao: 0, cach: 5 });
  assert.deepEqual(p.map((x) => Math.round(x * 1e6) / 1e6), [0, 1, 5]);
  const q = kepQuyDao({ nhin: [0, 0, 0], ngang: 0, cao: 3, cach: 100 });
  assert.ok(q.cao < Math.PI / 2 && q.cach <= 14);
  assert.ok(cachVuaKhung(1, 32, 0.5) > cachVuaKhung(1, 32, 1.5)); // khung hẹp lùi xa hơn
  assert.equal(tienToi(0, 1, 0), 0);
  assert.ok(Math.abs(tienToi(0, 1, 10) - 1) < 1e-9);
});

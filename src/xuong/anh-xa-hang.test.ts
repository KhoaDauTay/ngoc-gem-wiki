// Chạy: node --experimental-strip-types --test src/xuong/anh-xa-hang.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chonDungCuHang, maCoHang, maTheoNhan, nhanHangBang, xepTheoHang } from './anh-xa-hang.ts';
import type { MaXuong } from './hop-dong.ts';

const TAT_CA: MaXuong[] = ['khuc-xa-ke', 'phan-cuc', 'luong-sac', 'chat-long', 'can-thuy-tinh', 'uv', 'kinh-lup',
  'quang-pho', 'chelsea', 'hien-vi', 'do-cung'];

test('nhãn có dấu và không dấu khớp cùng dụng cụ', () => {
  assert.deepEqual(maTheoNhan('Chiết suất'), ['khuc-xa-ke']);
  assert.deepEqual(maTheoNhan('chiet suat'), ['khuc-xa-ke']);
  assert.deepEqual(maTheoNhan('ĐA SẮC'), ['luong-sac']);
  assert.deepEqual(maTheoNhan('Kính lọc Chelsea'), ['chelsea']);
  assert.deepEqual(maTheoNhan('Độ cứng Mohs'), ['do-cung']);
});

test('khớp đầu nhãn, không khớp giữa nhãn', () => {
  assert.equal(chonDungCuHang('Kính quang phổ, pyrope crom', TAT_CA), 'quang-pho');
  assert.equal(chonDungCuHang('Phát quang UV', TAT_CA), 'uv');
  assert.equal(chonDungCuHang('Quang phổ (đá lục tự nhiên)', TAT_CA), 'quang-pho');
  assert.equal(chonDungCuHang('Lưỡng chiết, đa sắc', TAT_CA), 'khuc-xa-ke');
  assert.equal(chonDungCuHang('Tán sắc', TAT_CA), null);
  assert.equal(chonDungCuHang('Vết vỡ', TAT_CA), null);
  assert.equal(chonDungCuHang('Thông số (san hô vôi)', TAT_CA), null);
  assert.equal(chonDungCuHang('Chiết suấtx', TAT_CA), null);
  assert.equal(chonDungCuHang('', TAT_CA), null);
});

test('chỉ chọn dụng cụ có dữ liệu, theo thứ tự ưu tiên', () => {
  assert.equal(chonDungCuHang('Tỷ trọng', TAT_CA), 'can-thuy-tinh');
  assert.equal(chonDungCuHang('Tỷ trọng', ['chat-long']), 'chat-long');
  assert.equal(chonDungCuHang('Bao thể', ['kinh-lup']), 'kinh-lup');
  assert.equal(chonDungCuHang('Kính quang phổ', ['khuc-xa-ke']), null);
});

const BAI = `## Nhận biết & kiểm định

| Thông số | Giá trị |
|---|---|
| {% tu muc="chiet-suat" %}**Chiết suất**{% /tu %} | 1,762–1,770 |
| Quang tính | {% tu muc="x" %}**Đơn trục**{% /tu %} âm |
| Đa sắc | Mạnh |
| {% tu muc="kinh-quang-pho" %}**Kính quang phổ**{% /tu %} | Phổ crom |
| Vết vỡ | Vỏ sò |

| Tính chất | Ruby | Garnet |
|---|---|---|
| Đa sắc | Có | Không |
| Phát quang | Đỏ | Không |
`;

test('đọc nhãn hàng của mọi bảng ≥ 2 cột', () => {
  assert.deepEqual(nhanHangBang(BAI), ['Chiết suất', 'Quang tính', 'Đa sắc', 'Kính quang phổ', 'Vết vỡ', 'Đa sắc', 'Phát quang']);
  assert.equal(nhanHangBang(BAI.replace(/\n/g, '\r\n')).length, 7);
  assert.deepEqual(nhanHangBang('Không có bảng'), []);
  assert.deepEqual(nhanHangBang('| a |\n|---|\n| Chiết suất |'), []);
});

test('maCoHang và xepTheoHang', () => {
  const co = maCoHang(BAI, TAT_CA);
  assert.deepEqual([...co.keys()], ['khuc-xa-ke', 'phan-cuc', 'luong-sac', 'quang-pho', 'uv']);
  const ds = (['khuc-xa-ke', 'uv', 'luong-sac', 'kinh-lup', 'quang-pho', 'phan-cuc', 'chelsea'] as MaXuong[]).map((ma) => ({ ma }));
  assert.deepEqual(xepTheoHang(ds, co).map((t) => t.ma), ['khuc-xa-ke', 'phan-cuc', 'luong-sac', 'quang-pho', 'uv', 'kinh-lup', 'chelsea']);
});

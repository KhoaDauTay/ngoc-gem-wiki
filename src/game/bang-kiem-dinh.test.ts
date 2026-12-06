// Thử đọc bảng kiểm định: node --experimental-strip-types --test src/game/bang-kiem-dinh.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lopDaSac, docQuangTinh } from './bang-kiem-dinh.ts';

test('D1: chín câu đa sắc trước đây null nay xếp được', () => {
  const co: [string, string[]][] = [
    ['Đá lam: lam ánh tím và lam ánh lục', ['co']],
    ['Yếu đến mạnh; tia thường (O) hấp thụ mạnh hơn tia bất thường (E)', ['co']],
    ['Rất yếu đến yếu: hai sắc vàng hoặc cam', ['co']],
    ['Yếu đến mạnh tuỳ màu; rõ nhất ở đá xanh lam: lam và vàng nhạt', ['co']],
    ['Yếu hoặc không có; có viên vàng / lục ánh vàng', ['co', 'khong']],
    ['Rất yếu đến mạnh, rõ nhất ở tinh thể màu đậm: vàng, lục vàng, nâu vàng, đỏ, nâu đỏ', ['co']],
    ['Loại crom: vàng / lục; diopside thường gần như không', ['co', 'khong']],
    ['Gần không màu, lục ánh vàng, lục đậm', ['co']],
    ['Đá vàng trong suốt: yếu đến vừa, hai sắc vàng; màu khác phần lớn không có', ['co', 'khong']],
  ];
  for (const [chu, lop] of co) assert.deepEqual(lopDaSac(chu), lop, chu);
});

test('D1: câu cũ giữ nguyên lớp', () => {
  assert.deepEqual(lopDaSac('Không'), ['khong']);
  assert.deepEqual(lopDaSac('Không có'), ['khong']);
  assert.deepEqual(lopDaSac('Mạnh: đỏ ánh tím và đỏ ánh cam'), ['co']);
  assert.deepEqual(lopDaSac('Mạnh: hồng tím theo trục c, gần như không màu theo hướng khác'), ['co']);
  assert.deepEqual(lopDaSac('Ba màu, rất mạnh, thấy bằng mắt thường'), ['co']);
  // Không có từ mức độ, không có hai tên màu: vẫn không xếp.
  assert.equal(lopDaSac('Có thể có ở một số mẫu'), null);
  assert.deepEqual(lopDaSac('Không (thể tập hợp)'), ['khong']);
});

const bai = (hang: string) => `## Nhận biết & kiểm định\n\n| Tính chất | Giá trị |\n|---|---|\n${hang}\n`;

test('D2: quang tính đọc ở hàng Lưỡng chiết khi không có hàng Quang tính', () => {
  assert.deepEqual(docQuangTinh(bai('| **Lưỡng chiết** | 0,008–0,010; đơn trục âm |')), { loai: 'don-truc', dau: 'am' });
  assert.deepEqual(docQuangTinh(bai('| Lưỡng chiết | 0,024–0,031, hai trục dương |')), { loai: 'luong-truc', dau: 'duong' });
  assert.deepEqual(docQuangTinh(bai('| Lưỡng chiết | 0,008–0,010, lưỡng trục âm |')), { loai: 'luong-truc', dau: 'am' });
  // "Không (đẳng hướng)": chữ trong ngoặc giải thích, không lấy làm quang tính.
  assert.equal(docQuangTinh(bai('| Lưỡng chiết | Không (đơn chiết, đẳng hướng) |')), null);
  assert.equal(docQuangTinh(bai('| Lưỡng chiết | 0,035–0,038 |')), null);
  // Hàng Quang tính vẫn được ưu tiên.
  assert.deepEqual(
    docQuangTinh(bai('| Lưỡng chiết | 0,008; đơn trục âm |\n| Quang tính | Lưỡng trục dương |')),
    { loai: 'luong-truc', dau: 'duong' },
  );
});

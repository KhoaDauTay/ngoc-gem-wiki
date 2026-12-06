// Thử đọc bảng kiểm định: node --experimental-strip-types --test src/game/bang-kiem-dinh.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { lopDaSac, docQuangTinh, banTrongTuBai, doiMauTuBai, anhLabradorTuBai, lamSach, quangTinhKhongApDungTuBai } from './bang-kiem-dinh.ts';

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

test('3D-Đ8: bán trong chỉ khi bài ghi khoảng độ trong của loài', () => {
  for (const c of [
    'Nephrite là đá biến chất gồm các sợi amphibol đan chặt, từ bán trong đến đục.',
    '- **Độ trong:** từ đục đến bán trong; bán trong được ưa hơn.',
    'Chalcedony cam đến đỏ cam, mờ đục đến khá trong, màu do oxit sắt.',
    'quý nhất là đá gần như không màu, bán trong suốt đến gần trong suốt.',
    'nên đá thường chỉ **bán trong** đến mờ đục.',
  ]) assert.equal(banTrongTuBai(c), true, c);
  for (const c of [
    'Đá mài chủ yếu bán trong nước.',
    'Grossular bán trong hay được mài cabochon.',
    'Đá nên bán trong suốt, chỉ đủ "tơ" để tạo sao.',
    'một dải trắng bán trong suốt chứa mây bao thể',
    'Độ trong: thường ít bao thể.',
    '',
  ]) assert.equal(banTrongTuBai(c), false, c);
  assert.equal(banTrongTuBai(undefined, 'Chalcedony mờ đục đến khá trong'), true);
});

// ---------- v5 3D-Đ12, Đ13: đổi màu theo nguồn sáng, ánh labrador ----------

const THU_MUC_DA = new URL('../content/da/', import.meta.url);
/** Mọi bài đá: slug, moTa (frontmatter), thân bài. */
const baiDa = readdirSync(THU_MUC_DA).filter((f) => f.endsWith('.mdoc')).map((f) => {
  const chu = readFileSync(new URL(f, THU_MUC_DA), 'utf8').replace(/\r\n/g, '\n');
  const m = chu.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const dau = m?.[1] ?? '';
  const moTa = dau.match(/^moTa:\s*(.+)$/m)?.[1]?.trim().replace(/^(['"])([\s\S]*)\1$/, '$2') ?? null;
  return { slug: f.replace(/\.mdoc$/, ''), moTa, than: m?.[2] ?? chu };
});

test('3D-Đ13: mọi doiMau truy được về câu trong bài; đá không có câu thì không có trường', () => {
  assert.ok(baiDa.length > 100, 'đọc được thư mục bài đá');
  const co: string[] = [];
  for (const b of baiDa) {
    const dm = doiMauTuBai(b.than, b.moTa);
    if (!dm) continue;
    co.push(b.slug);
    const chuBai = lamSach(`${b.moTa ?? ''}\n${b.than}`);
    assert.ok(chuBai.includes(dm.cau), `${b.slug}: câu không có trong bài`);
    assert.ok(dm.cau.includes(dm.chuNgay) && dm.cau.includes(dm.chuVang), `${b.slug}: màu không nằm trong câu`);
    assert.match(dm.cau, /đổi màu/u);
    assert.match(dm.cau, /dưới (?:ánh sáng (?:ban )?ngày|đèn huỳnh quang|ánh nắng)/u);
    assert.match(dm.cau, /dưới (?:đèn sợi đốt|ánh nến|đèn dây tóc|đèn vàng)/u);
    assert.match(dm.ngay, /^#[0-9a-f]{6}$/);
    assert.match(dm.vang, /^#[0-9a-f]{6}$/);
  }
  assert.ok(co.includes('alexandrite'), 'alexandrite có doiMau');
  // Các câu "một số sapphire", "vài viên demantoid", "rất hiếm khi … axinite", "một biến thể … staurolite" là ngoại lệ.
  for (const s of ['sapphire', 'demantoid', 'axinite', 'staurolite', 'petalite', 'pyrope']) assert.ok(!co.includes(s), s);
});

test('3D-Đ13: alexandrite lục lam dưới đèn ngày, đỏ tía dưới đèn vàng (mô tả ngắn)', () => {
  const b = baiDa.find((x) => x.slug === 'alexandrite')!;
  const dm = doiMauTuBai(b.than, b.moTa)!;
  assert.equal(dm.chuNgay, 'lục lam');
  assert.equal(dm.chuVang, 'đỏ tía');
  // Lệch sắc độ giữa hai màu ≥ 60° (tiêu chí 3D-Đ13 đo trên ảnh; ở đây kiểm dữ liệu đầu vào).
  const hue = (h: string) => {
    const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, bl = (n & 255) / 255;
    const mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), d = mx - mn;
    const x = mx === r ? ((g - bl) / d) % 6 : mx === g ? (bl - r) / d + 2 : (r - g) / d + 4;
    return (x * 60 + 360) % 360;
  };
  const lech = Math.abs(hue(dm.ngay) - hue(dm.vang));
  assert.ok(Math.min(lech, 360 - lech) >= 60, `lệch ${lech}`);
});

test('3D-Đ13: câu có rào hay thiếu một nguồn sáng thì không bật', () => {
  assert.equal(doiMauTuBai('Một số sapphire đổi màu: xanh lam dưới ánh sáng ban ngày, tím dưới đèn sợi đốt.'), null);
  assert.equal(doiMauTuBai('Đá đổi màu: lục dưới ánh sáng ban ngày.'), null);
  assert.equal(doiMauTuBai('Lục dưới ánh sáng ban ngày, đỏ dưới đèn sợi đốt.'), null);
  assert.equal(doiMauTuBai(undefined, null), null);
  const dm = doiMauTuBai('', 'Đá đổi màu, lục dưới ánh sáng ban ngày và đỏ dưới đèn sợi đốt.');
  assert.ok(dm);
  assert.equal(dm.chuNgay, 'lục');
  assert.equal(dm.chuVang, 'đỏ');
});

test('3D-Đ12: ánh labrador chỉ ở bài ghi hiện tượng', () => {
  const co = baiDa.filter((b) => anhLabradorTuBai(b.than, b.moTa)).map((b) => b.slug);
  assert.ok(co.includes('labradorite'));
  assert.ok(!co.includes('da-mat-trang'), 'đá mặt trăng chỉ nhắc tên labradorite');
});

test('v5: hàng Quang tính "Không áp dụng" đọc ra chữ sau dấu ":", bài khác null', () => {
  const bang = (o: string) => `## Nhận biết & kiểm định

| Đặc tính | Giá trị |
|---|---|
| Quang tính | ${o} |
`;
  assert.equal(quangTinhKhongApDungTuBai(bang('Không áp dụng: thể tập hợp vi tinh')), 'thể tập hợp vi tinh');
  assert.equal(quangTinhKhongApDungTuBai(bang('Không áp dụng')), true);
  assert.equal(quangTinhKhongApDungTuBai(bang('Lưỡng trục dương')), null);
  assert.equal(quangTinhKhongApDungTuBai(undefined), null);
});

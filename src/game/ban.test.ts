// Thử logic bàn (phần dữ liệu): node --experimental-strip-types --test src/game/ban.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kieuBaoThe, kim3Huong, nBetaCa, cauSoNgan } from './ban.ts';
import { docThongSo } from './doc-thong-so.ts';
import type { DaGame, DungCu } from './kiem-dinh.ts';

// Chữ bao thể trích nguyên từ các bài (src/content/da/*.mdoc, mục Nhận biết & kiểm định).
const SAPPHIRE = ['Các bao thể thường gặp: kim rutil đan chéo (gọi là tơ rutil), tinh thể khoáng vật khác, vết nứt đã lành hình "dấu vân tay", vân màu và dải màu thẳng.'];
const ZIRCON = ['Phần lớn sạch bằng mắt thường, nhiều viên chưa nung đục như khói. Dải màu góc cạnh và vệt ở loại thấp; tơ, vết nứt căng, vết nứt nhuốm oxit sắt; hiếm khi bao thể song song tạo mắt mèo'];
const HONG_NGOC = ['Tơ rutil (silk): kim rutil mảnh đan nhau.', 'Dải màu và vết nứt đã lành dạng "vân tay".'];
const PERIDOT = ['"Lá sen", tinh thể cromit bát diện đen. "Lá sen" phổ biến nhất; cromit có quầng nứt, hercynit (nhóm spinel)'];
const LUC_BAO = ['Bao thể ba pha: tinh thể muối, chất lỏng và bọt khí trong cùng một khoang. Đá Colombia còn có bao thể hai pha và ống tăng trưởng dày như rừng tre.'];
const SPINEL = ['Bát diện spinel nhỏ; spinel đỏ Myanmar có vết nứt ứng suất "vành sao Thổ"'];
const THACH_ANH = ['Dưới kính phóng đại có thể gặp bao thể "vằn hổ", bao thể hai pha và ba pha, tinh thể âm.'];

test('#5: dải màu tự nhiên là dải thẳng, không phải vân cong Verneuil', () => {
  const k = kieuBaoThe(SAPPHIRE);
  assert.ok(k.includes('dai-mau-thang'));
  assert.ok(k.includes('kim'));
  assert.ok(!k.includes('van-cong'));
  assert.ok(kieuBaoThe(HONG_NGOC).includes('dai-mau-thang'));
  assert.ok(!kieuBaoThe(HONG_NGOC).includes('van-cong'));
  // Dấu vết Verneuil (bước hai) vẫn ra vân cong.
  const v = kieuBaoThe(['Vân tăng trưởng cong và bọt khí tròn'], true);
  assert.ok(v.includes('van-cong'));
  assert.ok(!v.includes('dai-mau-thang'));
});

test('#5: kim ba hướng chỉ khi bài ghi đan chéo / đan nhau', () => {
  assert.equal(kim3Huong(SAPPHIRE), true);
  assert.equal(kim3Huong(HONG_NGOC), true);
  assert.equal(kim3Huong(ZIRCON), false);
  assert.equal(kim3Huong(PERIDOT), false);
  assert.equal(kim3Huong(['Kim rutil rất dày theo hai hệ cắt nhau khoảng 57–60°, gây sao bốn cánh']), false);
  assert.equal(kim3Huong(['Kim rutil cắt nhau ở góc 60° và 120° là nguồn gốc của sao.']), true);
  // Sapphire và zircon không còn cùng một bộ hình.
  const s = kieuBaoThe(SAPPHIRE);
  const z = kieuBaoThe(ZIRCON);
  assert.ok(z.includes('kim') && z.includes('dai-mau-thang'));
  assert.ok(s.includes('van-tay') && !z.includes('van-tay'));
});

test('#5: lá sen, ba pha, hai pha, ống, tinh thể âm, vành sao Thổ', () => {
  assert.ok(kieuBaoThe(PERIDOT).includes('la-sen'));
  const lb = kieuBaoThe(LUC_BAO);
  assert.ok(lb.includes('ba-pha') && lb.includes('hai-pha') && lb.includes('ong'));
  assert.ok(!lb.includes('bot'), 'bọt trong khoang ba pha không vẽ thành bọt rời');
  assert.ok(kieuBaoThe(SPINEL).includes('vanh-sao-tho'));
  const ta = kieuBaoThe(THACH_ANH);
  assert.ok(ta.includes('tinh-the-am') && !ta.includes('tinh-the'));
  assert.ok(ta.includes('van-tay'));
  // "kim cương", "kim loại" không phải kim.
  assert.ok(!kieuBaoThe(['Tinh thể kim cương nhỏ']).includes('kim'));
  assert.ok(!kieuBaoThe(['Phiến kim loại dày đặc']).includes('kim'));
});

const gt = (s: string) => docThongSo(s).giaTri!;
const da = (o: Partial<DaGame>): DaGame => ({
  slug: 'x', ten: 'x', mau: '#888', kieu: 'oval', mauSac: [], thongSo: { doCung: null, chietSuat: gt('1,600–1,640'), tyTrong: null, heTinhThe: 'Trực thoi' },
  dangHuong: 'di-huong', choiDuoc: { doCung: false, chietSuat: true, tyTrong: false, phanCuc: true }, deNham: [], mo: [], noiXuatHien: [], ...o,
});
const qs = (gtRi: number, b: number) => ({ ri: { gt: gtRi }, luongChiet: b, tyTrong: null, dangHuong: 'di-huong' as const,
  daSac: null, phatQuang: null, catKhai: null, phatQuangDai: null, phatQuangNgan: null, nguonGoc: null });

test('D2: nBetaCa chỉ khi lưỡng trục và bài ghi nβ', () => {
  const d0 = da({});
  assert.equal(nBetaCa({ dapAn: d0, quanSat: qs(1.61, 0.02) }), null, 'bài không ghi nβ: không suy');
  const d1 = da({ thongSo: { ...d0.thongSo, chietSuatBeta: gt('1,610') } });
  // nβ giữa khoảng: (1,610 − 1,600) / 0,040 = 0,25 → 1,61 + 0,25 × 0,02.
  assert.equal(nBetaCa({ dapAn: d1, quanSat: qs(1.61, 0.02) }), 1.615);
  const d2 = da({ thongSo: { ...d1.thongSo, heTinhThe: 'Sáu phương' } });
  assert.equal(nBetaCa({ dapAn: d2, quanSat: qs(1.61, 0.02) }), null, 'đơn trục: bỏ nβ');
  assert.equal(nBetaCa({ dapAn: d1, quanSat: { ...qs(1.61, 0.02), ri: { otl: true } } }), null);
  assert.equal(nBetaCa({ dapAn: d1, quanSat: qs(1.61, 0) }), null);
});

test('#21: thể tập hợp ghi "sáng suốt vòng", đá đục không ghi', () => {
  const dc = { khucXaKe: { gioiHan: 1.81, bai: '' }, chatLong: { danhSach: [], dungSai: 0.01, bai: '' }, phanCuc: { khongDung: [], bai: '' } } as DungCu;
  const q = { ...qs(1.54, 0), dangHuong: null };
  assert.equal(cauSoNgan(da({ dangHuong: null, tapHop: true }), 'phanCuc', q, dc), 'Phân cực: sáng suốt vòng');
  assert.equal(cauSoNgan(da({ dangHuong: null }), 'phanCuc', q, dc), '');
});

// Thử bộ đọc dữ liệu Xưởng: node --experimental-strip-types --test src/game/doc-xuong.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { capDeNhamMotChieu, chelseaTuBai, goc2VTuBai, MEP_DO, quangPhoTuBai } from './doc-xuong.ts';

const thanBai = (slug: string) =>
  readFileSync(new URL(`../content/da/${slug}.mdoc`, import.meta.url), 'utf8')
    .replace(/^﻿/, '')
    .replace(/^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n/, '');

/** Bài giả: chỉ có mục Nhận biết với một ô bảng hoặc một dòng liệt kê. */
const bang = (nhan: string, chu: string) => `## Nhận biết & kiểm định\n\n| Phép thử | Kết quả |\n|---|---|\n| ${nhan} | ${chu} |\n`;
const lietKe = (dong: string) => `## Nhận biết & kiểm định\n\n${dong}\n`;
// Bài thuộc C9 v3 có thể đổi: chép nguyên dòng bản v2 thay vì đọc file.
const NLB_V2 = '- **{% tu muc="kinh-loc-chelsea" %}Kính lọc Chelsea{% /tu %}:** đá màu crom hiện đỏ hoặc hồng. Đỏ rực từng được coi là dấu hiệu đá Colombia hoặc tổng hợp; nay không còn tin cậy vì đá tổng hợp cũng chứa crom, và sắt ở một số mỏ làm phản ứng yếu đi.';
const JADEIT_V2 = '- **{% tu muc="kinh-loc-chelsea" %}Kính lọc Chelsea{% /tu %}:** hỗ trợ nhận biết jadeite lục.';
const tom = (than: string) => chelseaTuBai(than)?.hang.map((h) => ({ dk: h.dieuKien, pu: h.phanUng, mau: h.mau, ...(h.rao ? { rao: true } : {}) })) ?? null;

test('NC-19: bài chỉ có dòng liệt kê Chelsea vẫn đọc được', () => {
  assert.deepEqual(tom(thanBai('chrysoprase')), [{ dk: null, pu: 'khong', mau: [] }]);
  assert.deepEqual(tom(thanBai('enstatite')), [{ dk: 'mẫu lục vàng', pu: 'co', mau: ['cam'] }]);
  const jasper = chelseaTuBai(thanBai('jasper'))!.hang;
  assert.equal(jasper.length, 1);
  assert.equal(jasper[0].nhuom, true);
  assert.deepEqual(jasper[0].mau, ['hồng']);
  // Dòng của ngọc lục bảo (bản v2; C9 có thể đổi sang hàng bảng nên chép vào đây): câu sau là lời bàn, không thành hàng.
  assert.deepEqual(tom(lietKe(NLB_V2)), [{ dk: 'đá màu crom', pu: 'co', mau: ['đỏ', 'hồng'] }]);
});

test('NC-19: bài nói tới Chelsea mà không ghi phản ứng thì không có dữ liệu', () => {
  // "hỗ trợ nhận biết jadeite lục": không có màu. Opal: câu "không có giá trị chẩn đoán" trong đoạn văn.
  assert.equal(chelseaTuBai(lietKe(JADEIT_V2)), null);
  assert.equal(chelseaTuBai(thanBai('opal')), null);
});

test('Chelsea: hàng bảng của sáu bài cũ giữ nguyên (demantoid, tsavorite chép chữ v2)', () => {
  assert.deepEqual(tom(bang('Kính lọc Chelsea', 'Hiện đỏ, mạnh yếu theo lượng crom')), [{ dk: null, pu: 'co', mau: ['đỏ'] }]);
  assert.deepEqual(tom(bang('Kính lọc Chelsea', 'Viên có crom có thể hiện đỏ')), [{ dk: 'Viên có crom', pu: 'co', mau: ['đỏ'], rao: true }]);
  assert.deepEqual(tom(thanBai('zircon')), [
    { dk: 'Zircon xanh', pu: 'co', mau: ['lục'] },
    { dk: 'zircon nâu cam', pu: 'co', mau: ['đỏ cam'] },
  ]);
  for (const s of ['apatite', 'kyanite', 'spinel']) assert.ok(chelseaTuBai(thanBai(s)), s);
});

test('Chelsea: cách viết hàng mới hay gặp', () => {
  // Ô mở đầu bằng màu.
  assert.deepEqual(tom(bang('Kính lọc Chelsea', 'Đỏ rực')), [{ dk: null, pu: 'co', mau: ['đỏ'] }]);
  assert.deepEqual(tom(bang('Kính lọc Chelsea', 'Hồng đến đỏ, mạnh yếu theo lượng crom')), [{ dk: null, pu: 'co', mau: ['hồng', 'đỏ'] }]);
  // Có phản ứng và không phản ứng trong một câu.
  assert.deepEqual(tom(bang('Kính lọc Chelsea', 'Hiện đỏ, viên nhiều sắt không phản ứng')), [
    { dk: null, pu: 'co', mau: ['đỏ'] },
    { dk: 'viên nhiều sắt', pu: 'khong', mau: [] },
  ]);
  // Câu sau bàn về nguồn gốc không thành hàng.
  assert.deepEqual(tom(bang('Kính lọc Chelsea', 'Hiện đỏ hoặc hồng; không chứng minh nguồn gốc')), [{ dk: null, pu: 'co', mau: ['đỏ', 'hồng'] }]);
  assert.deepEqual(tom(bang('Kính lọc Chelsea', 'Không đổi màu')), [{ dk: null, pu: 'khong', mau: [] }]);
  assert.deepEqual(tom(lietKe('- **Kính lọc Chelsea:** đá tổng hợp không hiện đỏ.')), [{ dk: 'đá tổng hợp', pu: 'khong', mau: [] }]);
  // Hàng bảng có thì không đọc dòng liệt kê (tránh đếm hai lần).
  assert.equal(chelseaTuBai(bang('Kính lọc Chelsea', 'Hiện đỏ') + '\n- Kính lọc Chelsea: hiện hồng\n')!.hang.length, 1);
});

test('Quang phổ và 2V: bài mẫu vẫn đọc như trước', () => {
  const qp = quangPhoTuBai(bang('Kính quang phổ', 'Vạch mạnh 415 nm'));
  assert.deepEqual(qp?.hang[0].net, [{ kieu: 'vach', nm: 415, muc: 'manh' }]);
  assert.equal(qp?.hang[0].kieu, 'co-so');
  assert.equal(quangPhoTuBai(bang('Kính quang phổ', 'Không có vạch đặc trưng'))?.hang[0].kieu, 'khong');
  assert.deepEqual(goc2VTuBai(bang('Quang tính', 'Lưỡng trục dương, 2V 48–68°')), { min: 48, max: 68 });
  assert.equal(goc2VTuBai(bang('Quang tính', 'Đơn trục âm')), null);
});

test('deNham một chiều: ghi lại bằng slug hay bằng nhóm (cả nhóm cha) đều tính', () => {
  const ds = [
    { slug: 'a', nhom: 'spodumene', deNham: [{ da: 'b' }, { da: 'c' }, { da: 'd' }, { da: 'a' }, { da: 'khong-co' }] },
    { slug: 'b', deNham: [{ da: 'a' }] },
    { slug: 'c', deNham: [{ nhom: 'pyroxene' }] },
    { slug: 'd', deNham: [{ da: 'b' }] },
  ];
  assert.deepEqual(capDeNhamMotChieu(ds, { spodumene: 'pyroxene' }), [{ a: 'a', b: 'd' }, { a: 'd', b: 'b' }]);
  // Không biết nhóm cha thì c ghi "pyroxene" không phủ a.
  assert.equal(capDeNhamMotChieu(ds).length, 3);
});

test('v4: quang phổ "vùng đỏ trên N nm" và khoảng sau "hấp thụ rộng dưới"', () => {
  const net = (chu: string) => quangPhoTuBai(bang('Kính quang phổ', chu))?.hang[0].net;
  assert.deepEqual(net('Hấp thụ ở vùng đỏ trên 640 nm'), [{ kieu: 'dai', nm: 640, den: MEP_DO, denMep: true }]);
  assert.deepEqual(net('Hấp thụ rộng dưới 430 nm, hấp thụ ở vùng đỏ trên 650 nm, vạch 504 nm'), [
    { kieu: 'tat', nm: 430 }, { kieu: 'dai', nm: 650, den: MEP_DO, denMep: true }, { kieu: 'vach', nm: 504 },
  ]);
  assert.deepEqual(net('Có thể hấp thụ toàn phần trên 680 nm'), [{ kieu: 'dai', nm: 680, den: MEP_DO, denMep: true, rao: true }]);
  // Ngưỡng ở mép đỏ trở lên: không vẽ được.
  assert.equal(quangPhoTuBai(bang('Kính quang phổ', 'Hấp thụ trên 720 nm'))?.hang[0].kieu, 'thieu-so');
  // Khoảng sau "hấp thụ rộng dưới": ngưỡng nhạt dần (doc-quang.ts đọc nm → den), số sau đó là dải.
  assert.deepEqual(net('Hấp thụ rộng dưới 440–490 nm tuỳ viên'), [{ kieu: 'tat', nm: 440, den: 490 }]);
  assert.deepEqual(net('Hấp thụ rộng dưới khoảng 420 nm và 500–600 nm'), [{ kieu: 'tat', nm: 420 }, { kieu: 'dai', nm: 500, den: 600 }]);
  // Chữ "vùng đỏ" không kèm "trên N" (tourmaline) không sinh nét.
  assert.deepEqual(net('Hấp thụ rộng dưới 420 nm và ở vùng đỏ, vạch khoảng 498 nm'), [{ kieu: 'tat', nm: 420 }, { kieu: 'vach', nm: 498 }]);
});

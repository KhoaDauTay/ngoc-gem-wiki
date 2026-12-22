import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import {
  buocDongHo, chonKetQua, docT, trangThaiTai, docThem, doLon, giaiDoanTai, khopNac, nacKe, nacMacDinh, vietThem,
  type ChatNuoi, type KetQuaNuoi, type Nac,
} from './logic.ts';

const CHAT: ChatNuoi[] = [
  { ma: 'al', ten: 'Nhôm', mau: '#ccc', macDinh: 'nhieu' },
  { ma: 'cr', ten: 'Crom', mau: '#0a0', macDinh: 'it' },
  { ma: 'mg', ten: 'Magie', mau: '#eee', macDinh: 'khong' },
];

test('khopNac: "có" nhận chút ít và nhiều', () => {
  assert.equal(khopNac('co', 'it'), true);
  assert.equal(khopNac('co', 'nhieu'), true);
  assert.equal(khopNac('co', 'khong'), false);
  assert.equal(khopNac('it', 'nhieu'), false);
});

test('nacKe xoay vòng ba nấc', () => {
  assert.equal(nacKe('khong'), 'it');
  assert.equal(nacKe('it'), 'nhieu');
  assert.equal(nacKe('nhieu'), 'khong');
});

test('URL: đọc, viết, mã lạ bị bỏ, thiếu tham số thì lấy mặc định', () => {
  assert.deepEqual(docThem(null, CHAT), { al: 'nhieu', cr: 'it', mg: 'khong' });
  assert.deepEqual(docThem('al2,mg1,xx2,cr9', CHAT), { al: 'nhieu', cr: 'khong', mg: 'it' });
  assert.deepEqual(docThem('', CHAT), { al: 'khong', cr: 'khong', mg: 'khong' });
  assert.equal(vietThem({ al: 'nhieu', cr: 'it', mg: 'khong' }, CHAT), 'al2,cr1');
  const n = { al: 'it', cr: 'nhieu', mg: 'it' } as Record<string, Nac>;
  assert.deepEqual(docThem(vietThem(n, CHAT), CHAT), n);
  assert.equal(docT('50'), 0.5);
  assert.equal(docT('abc'), 0);
  assert.equal(docT('500'), 1);
  assert.equal(docT(null), 0);
});

test('đồng hồ: giai đoạn, độ lớn chỉ tăng trong giai đoạn mọc, không NaN', () => {
  const gd = (['chuan-bi', 'bien-doi', 'moc', 'sau'] as const).map((vaiTro) => ({ vaiTro }));
  assert.deepEqual(giaiDoanTai(0, 4), { i: 0, trong: 0 });
  assert.equal(giaiDoanTai(1, 4).i, 3);
  assert.equal(giaiDoanTai(0.6, 4).i, 2);
  assert.equal(doLon(0.4, gd), 0);
  assert.equal(doLon(0.75, gd), 1);
  assert.equal(doLon(1, gd), 1);
  const giua = doLon(0.625, gd);
  assert.ok(giua > 0.4 && giua < 0.6);
  let truoc = 0;
  for (let t = 0; t <= 1.0001; t += 0.01) {
    const v = doLon(t, gd);
    assert.ok(Number.isFinite(v) && v >= truoc - 1e-12, `đơn điệu ở t=${t}`);
    truoc = v;
  }
  assert.equal(doLon(NaN, gd), 0);
  assert.equal(doLon(0.5, []), 0);
  assert.deepEqual(trangThaiTai(0.6, gd).vai, 'moc');
  assert.equal(trangThaiTai(0.1, [...gd, { vaiTro: 'sau' as const }]).vai, 'chuan-bi');
  assert.equal(buocDongHo(0.5, NaN, 1), 0.5);
  assert.equal(buocDongHo(0.99, 10, 4), 1);
  assert.ok(buocDongHo(0, 1, 0.25) < buocDongHo(0, 1, 1));
});

// ---------- Dữ liệu thật trong src/content/moi-truong-nuoi ----------
const THU_MUC = new URL('../content/moi-truong-nuoi/', import.meta.url);
type File = { ten: string; chat: ChatNuoi[]; ketQua: (KetQuaNuoi & { dauHieu?: string[] })[]; giaiDoan: { vaiTro?: string }[] };
const FILE: Record<string, File> = Object.fromEntries(
  readdirSync(THU_MUC).filter((f) => f.endsWith('.yaml')).map((f) => [f.replace(/\.yaml$/, ''), parse(readFileSync(new URL(f, THU_MUC), 'utf8')) as File]),
);
const chon = (slug: string, them: string) => {
  const f = FILE[slug];
  return chonKetQua(f.ketQua.map((k) => ({ ...k, dieuKien: k.dieuKien ?? [], dauHieu: k.dauHieu ?? [] })), docThem(them, f.chat))?.ten ?? null;
};

test('đá hoa Lục Yên: các ca bài đã ghi', () => {
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1'), 'Hồng ngọc');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,fe1'), 'Hồng ngọc', 'đá hoa nghèo sắt, không phải không có sắt');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,fe2'), 'Hồng ngọc đỏ sẫm (nhiều sắt)');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,mg1'), 'Hồng ngọc', 'chút ít magie vẫn ra corundum');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,mg2'), 'Spinel đỏ');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,mg2,fe1'), 'Spinel cam đến tía');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,mg2,co1'), 'Spinel tím');
  assert.equal(chon('da-hoa-luc-yen', 'al2,mg2,co1'), 'Spinel lam');
  assert.equal(chon('da-hoa-luc-yen', 'al2,fe1,ti1'), 'Sapphire lam');
  assert.equal(chon('da-hoa-luc-yen', 'cr1'), 'Không có tinh thể đá quý');
  assert.equal(chon('da-hoa-luc-yen', 'al2'), null, 'corundum không màu: bài chưa ghi');
});

test('Verneuil: các ca bài đã ghi', () => {
  assert.equal(chon('verneuil', 'al2,cr1'), 'Hồng ngọc tổng hợp');
  assert.equal(chon('verneuil', 'al2,fe1,ti1'), 'Sapphire lam tổng hợp');
  assert.equal(chon('verneuil', 'al2,mg1,cr1'), 'Spinel đỏ bị nứt');
  assert.equal(chon('verneuil', 'al1,mg1,cr1'), 'Spinel tổng hợp đỏ');
  assert.equal(chon('verneuil', 'al2,mg1'), 'Spinel tổng hợp dư nhôm');
  assert.equal(chon('verneuil', 'al2,cr1,fe1'), null, 'có sắt: bài chưa ghi');
  assert.equal(chon('verneuil', 'cr2'), 'Không thành hồng ngọc, sapphire hay spinel');
});

test('pegmatit granit: màu beryl theo nguyên tố vết bài đã ghi', () => {
  assert.equal(chon('pegmatit-granit', 'fe21'), 'Aquamarine', 'kệ mặc định ra aquamarine');
  assert.equal(chon('pegmatit-granit', 'fe31'), 'Heliodor');
  assert.equal(chon('pegmatit-granit', 'mn1'), 'Morganite');
  assert.equal(chon('pegmatit-granit', ''), 'Goshenite');
  assert.equal(chon('pegmatit-granit', 'fe21,cr1'), 'Ngọc lục bảo', 'crom: bài ghi ngọc lục bảo hình thành ở nơi khác');
  assert.equal(FILE['pegmatit-granit'].ketQua.find((k) => k.ten === 'Ngọc lục bảo')?.khongMoc, true);
  assert.equal(chon('pegmatit-granit', 'fe21,fe31'), null, 'hai dạng sắt cùng lúc: bài chưa ghi');
  assert.equal(chon('pegmatit-granit', 'fe21,mn1'), null);
});

test('trợ dung: các ca bài đã ghi', () => {
  assert.equal(chon('tro-dung', 'al2,cr1'), 'Hồng ngọc tổng hợp (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,fe1,ti1'), 'Sapphire lam tổng hợp (trợ dung)');
  assert.equal(chon('tro-dung', 'al1,mg1,cr1'), 'Spinel tổng hợp đỏ (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,mg2,cr1'), 'Spinel tổng hợp đỏ (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,mg1,cr1'), null, 'dư nhôm: bài chỉ ghi spinel trợ dung tỷ lệ 1 : 1');
  assert.equal(chon('tro-dung', 'cr1'), 'Không thành hồng ngọc, sapphire hay spinel');
});

test('thuỷ nhiệt: các ca bài đã ghi', () => {
  assert.equal(chon('thuy-nhiet', 'beryl2,cr1'), 'Ngọc lục bảo tổng hợp (thuỷ nhiệt)');
  assert.equal(chon('thuy-nhiet', 'beryl2,ti1'), 'Beryl hồng, đỏ tổng hợp (Biron)');
  assert.equal(chon('thuy-nhiet', 'si2'), 'Thạch anh tổng hợp');
  assert.equal(chon('thuy-nhiet', 'al2,cr1'), 'Hồng ngọc tổng hợp (thuỷ nhiệt)');
  assert.equal(chon('thuy-nhiet', 'cr1'), 'Không có gì kết tinh');
  assert.equal(chon('thuy-nhiet', 'beryl2'), 'Beryl không màu tổng hợp');
  assert.equal(chon('thuy-nhiet', 'beryl1,al1,si1'), 'Beryl không màu tổng hợp', 'nguyên liệu oxit riêng vẫn ra beryl không màu');
  assert.equal(chon('thuy-nhiet', 'beryl2,cr1,ti1'), null, 'crom và titan cùng lúc: bài chưa ghi');
  assert.equal(chon('thuy-nhiet', 'si2,fe1'), 'Thạch anh tổng hợp', 'mã lạ bị bỏ');
});

test('mọi file: mã chất trong điều kiện có trên kệ, mặc định ra một kết quả, có giai đoạn mọc', () => {
  for (const [slug, f] of Object.entries(FILE)) {
    const ma = new Set(f.chat.map((c) => c.ma));
    for (const k of f.ketQua) for (const d of k.dieuKien ?? []) assert.ok(ma.has(d.chat), `${slug}: ${k.ten} dùng mã ${d.chat}`);
    assert.ok(chonKetQua(f.ketQua.map((k) => ({ ...k, dieuKien: k.dieuKien ?? [], dauHieu: [] })), nacMacDinh(f.chat)), `${slug}: kệ mặc định phải ra kết quả`);
    assert.ok(f.giaiDoan.some((g) => g.vaiTro === 'moc'), `${slug}: cần một giai đoạn mọc`);
  }
});

test('vòng 4: hốc thạch anh, đới phản ứng, trợ dung có berili', () => {
  assert.equal(chon('hoc-thach-anh', 'si2,fe1,buc-xa1'), 'Thạch anh tím');
  assert.equal(chon('hoc-thach-anh', 'si2,fe1,al2,buc-xa1'), 'Thạch anh ám khói');
  assert.equal(chon('hoc-thach-anh', 'si2,buc-xa1'), 'Thạch anh không màu');
  assert.equal(chon('hoc-thach-anh', 'si2'), 'Thạch anh không màu');
  assert.equal(chon('hoc-thach-anh', 'si2,fe1'), 'Thạch anh gần như không màu (chứa sắt, chưa chịu bức xạ)');
  assert.equal(chon('hoc-thach-anh', 'si2,al1,buc-xa1'), 'Thạch anh khói');
  assert.equal(chon('doi-phan-ung', 'be1,cr1'), 'Ngọc lục bảo');
  assert.equal(chon('doi-phan-ung', 'be2'), 'Không thành ngọc lục bảo');
  assert.equal(chon('tro-dung', 'al2,be1,si1,cr1'), 'Ngọc lục bảo tổng hợp (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,be1,cr1'), 'Alexandrite tổng hợp (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,cr1'), 'Hồng ngọc tổng hợp (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,be1,fe1,ti1'), null);
});

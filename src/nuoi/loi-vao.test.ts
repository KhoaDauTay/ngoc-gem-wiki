import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { chonKetQua, docThem } from './logic.ts';
import { loiVaoCuaDa, loiVaoTheoNhanh, moiTruongCuaMo, URL_BAN_NUOI, type MoiTruongVao } from './loi-vao.ts';

// Dữ liệu thật: tự đọc mọi file, không cứng hoá tên môi trường.
const THU_MUC = new URL('../content/moi-truong-nuoi/', import.meta.url);
const DS: MoiTruongVao[] = readdirSync(THU_MUC)
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => ({ id: f.replace(/\.yaml$/, ''), ...(parse(readFileSync(new URL(f, THU_MUC), 'utf8')) as Omit<MoiTruongVao, 'id'>) }));

/** Mở link như trang bàn: đọc mt, them, chọn kết quả. */
function moLink(href: string) {
  const u = new URL(href, 'http://x');
  assert.equal(u.pathname, URL_BAN_NUOI);
  const mt = DS.find((m) => m.id === u.searchParams.get('mt'));
  assert.ok(mt, `không có môi trường ${u.searchParams.get('mt')}`);
  assert.ok(u.searchParams.has('them'), 'link phải ghi them=');
  const ds = mt.ketQua.map((k) => ({ ...k, dieuKien: [...(k.dieuKien ?? [])] }));
  return chonKetQua(ds, docThem(u.searchParams.get('them'), mt.chat));
}

const SLUG_DA = [...new Set(DS.flatMap((m) => m.ketQua.map((k) => k.da).filter((d): d is string => !!d)))];

test('mọi đá có trong bàn: mỗi link mở ra đúng kết quả của đá đó, không có kết quả "không hình thành"', () => {
  for (const slug of SLUG_DA) {
    for (const l of loiVaoCuaDa(DS, slug)) {
      const k = moLink(l.href);
      assert.ok(k, `${slug}: ${l.href} không ra kết quả`);
      assert.equal(k.da, slug, `${slug}: ${l.href} ra ${k.ten}`);
      assert.equal(k.ten, l.tenKetQua);
      assert.ok(!k.khongMoc, `${slug}: ${k.ten} là kết quả không hình thành`);
    }
  }
});

test('mọi kết quả có đá và mọc được đều có lối vào (tổ hợp từ điều kiện chọn ra được)', () => {
  for (const mt of DS) {
    for (const k of mt.ketQua) {
      if (!k.da || k.khongMoc) continue;
      assert.ok(loiVaoCuaDa(DS, k.da).some((l) => l.mt === mt.id && l.tenKetQua === k.ten), `${mt.id}: "${k.ten}" không có lối vào`);
    }
  }
});

test('một lối vào mỗi nhánh, link nằm trong số lối vào của đá', () => {
  for (const slug of SLUG_DA) {
    const tat = loiVaoCuaDa(DS, slug);
    const nhanh = loiVaoTheoNhanh(DS, slug);
    assert.equal(nhanh.length, new Set(tat.map((l) => l.nhanh)).size);
    for (const l of nhanh) assert.ok(tat.some((x) => x.href === l.href));
  }
  assert.deepEqual(loiVaoCuaDa(DS, 'khong-co-da-nay'), []);
});

test('hồng ngọc ở đá hoa Lục Yên: al1,cr1 ra "Hồng ngọc"; hồng ngọc nhiều sắt (không hình thành) không có link', () => {
  const l = loiVaoCuaDa(DS, 'hong-ngoc').filter((x) => x.mt === 'da-hoa-luc-yen');
  assert.deepEqual(l.map((x) => x.tenKetQua), ['Hồng ngọc']);
  assert.equal(new URL(l[0].href, 'http://x').searchParams.get('them'), 'al1,cr1');
});

test('mỏ: môi trường có trường mo chứa mỏ đó', () => {
  const mtLucYen = moiTruongCuaMo(DS, 'luc-yen').map((m) => m.mt);
  assert.ok(mtLucYen.includes('da-hoa-luc-yen'));
  assert.deepEqual(moiTruongCuaMo(DS, 'khong-co-mo-nay'), []);
});

test('hai kết quả trùng tên: lối vào theo nhánh lấy đúng kết quả ít điều kiện (theo chỉ số, không theo tên)', () => {
  const chat = [
    { ma: 'al', ten: 'Nhôm', mau: '#eee', macDinh: 'it' as const },
    { ma: 'cr', ten: 'Crom', mau: '#c00', macDinh: 'khong' as const },
  ];
  const mt: MoiTruongVao = {
    id: 'thu', ten: 'Thử', nhanh: 'phong-lab', chat,
    ketQua: [
      { ten: 'Đá X', da: 'x', dieuKien: [{ chat: 'al', nac: 'nhieu' }, { chat: 'cr', nac: 'it' }] },
      { ten: 'Đá X', da: 'x', dieuKien: [{ chat: 'al', nac: 'it' }] },
    ],
  };
  const tat = loiVaoCuaDa([mt], 'x');
  assert.deepEqual(tat.map((l) => l.chiSo), [0, 1]);
  const [l] = loiVaoTheoNhanh([mt], 'x');
  assert.equal(l.chiSo, 1);
  assert.equal(new URL(l.href, 'http://x').searchParams.get('them'), 'al1');
});

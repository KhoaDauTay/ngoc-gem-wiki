// Chạy: node --experimental-strip-types --test src/thong-so/hop.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  dungHop, gonDoan, trongVung, docSo, docThamSo, doanUrl, vachChia, coGian, chonKhung, boCuc, CANH_NHO, khungToanCanh, doDamCung,
  type HopDa,
} from './hop.ts';

const hop = (cs: string, tt: string, doCung?: string) => dungHop({ id: 'x', ten: 'X', mau: '#888', chietSuat: cs, tyTrong: tt, doCung })!;

test('dựng hộp từ chuỗi thongSo', () => {
  const h = hop('1,762–1,770', '4,00 (±0,05)', '9');
  assert.deepEqual(h.cs, [{ min: 1.762, max: 1.77 }]);
  assert.deepEqual(h.tt, [{ min: 3.95, max: 4.05 }]);
  assert.equal(h.doCung, 9);
  assert.equal(h.caNhom, false);
  assert.equal(hop('1,714–1,888 (cả nhóm)', '3,5').caNhom, true);
  assert.equal(dungHop({ id: 'a', ten: 'A', mau: '#000', chietSuat: 'Không đo được (đá đục, ánh kim)', tyTrong: '5' }), null);
  assert.equal(dungHop({ id: 'a', ten: 'A', mau: '#000', chietSuat: '1,5' }), null);
});

test('gộp đoạn phụ nằm trong đoạn chính, giữ đoạn ngoài', () => {
  assert.deepEqual(hop('1,480–1,510 (thường 1,490)', '2').cs, [{ min: 1.48, max: 1.51 }]);
  assert.deepEqual(hop('1,50 (đôi khi 1,67)', '2').cs, [{ min: 1.5, max: 1.5 }, { min: 1.67, max: 1.67 }]);
  assert.deepEqual(gonDoan([{ min: 1, max: 2 }, { min: 1, max: 2 }]), [{ min: 1, max: 2 }]);
});

test('vùng đo: chạm mép tính là trong, null là mọi giá trị', () => {
  const h = hop('1,762–1,770', '4,00');
  assert.equal(trongVung(h, { cs: { min: 1.75, max: 1.762 }, tt: null }), true);
  assert.equal(trongVung(h, { cs: { min: 1.6, max: 1.7 }, tt: null }), false);
  assert.equal(trongVung(h, { cs: null, tt: { min: 3.9, max: 4.1 } }), true);
  // Hai đoạn: chỉ cần một tổ hợp chạm vùng.
  assert.equal(trongVung(hop('1,50 (đôi khi 1,67)', '2'), { cs: { min: 1.66, max: 1.68 }, tt: { min: 1.9, max: 2.1 } }), true);
});

test('đọc số và tham số URL', () => {
  assert.equal(docSo('1,76'), 1.76);
  assert.equal(docSo(' 1.76 '), 1.76);
  assert.equal(docSo('abc'), null);
  assert.equal(docSo('-1'), null);
  assert.deepEqual(docThamSo('1.76', 0.01), { min: 1.75, max: 1.77 });
  assert.deepEqual(docThamSo('1,78-1,74', 0.01), { min: 1.74, max: 1.78 });
  assert.equal(docThamSo('', 0.01), null);
  assert.equal(docThamSo('x', 0.01), null);
  assert.equal(doanUrl({ min: 1.74, max: 1.78 }), '1.74-1.78');
  assert.equal(doanUrl({ min: 4, max: 4 }), '4');
});

test('vạch chia đẹp', () => {
  const v = vachChia(1.5, 1.8, 6);
  assert.equal(v.buoc, 0.05);
  assert.deepEqual(v.vach, [1.5, 1.55, 1.6, 1.65, 1.7, 1.75, 1.8]);
  assert.equal(v.chuSo, 2);
  assert.equal(vachChia(1, 7, 6).chuSo, 0);
  assert.equal(vachChia(2.4, 4.4, 8).chuSo, 2); // bước 0,25
});

test('co giãn khung không vượt giới hạn', () => {
  const g = { cs: { min: 1.3, max: 3.3 }, tt: { min: 1, max: 7 } };
  const k = coGian({ cs: { min: 1.5, max: 1.8 }, tt: { min: 2, max: 4 } }, 0.5, g);
  assert.deepEqual(k.cs, { min: 1.575, max: 1.725 });
  const to = coGian({ cs: { min: 1.3, max: 2 }, tt: { min: 1, max: 7 } }, 10, g);
  assert.deepEqual(to, g);
  const lech = coGian({ cs: { min: 1.3, max: 1.5 }, tt: { min: 1, max: 2 } }, 2, g);
  assert.deepEqual(lech.cs, { min: 1.3, max: 1.7 });
});

test('chọn khung nhỏ nhất chứa vùng', () => {
  const nho = { cs: { min: 1.5, max: 1.8 }, tt: { min: 2.4, max: 4.4 } };
  const vua = { cs: { min: 1.4, max: 2.1 }, tt: { min: 1, max: 5.4 } };
  const to = { cs: { min: 1.3, max: 3.3 }, tt: { min: 1, max: 7.2 } };
  assert.equal(chonKhung({ cs: { min: 1.75, max: 1.77 }, tt: null }, [nho, vua, to]), nho);
  assert.equal(chonKhung({ cs: { min: 2.4, max: 2.45 }, tt: null }, [nho, vua, to]), to);
  assert.equal(chonKhung({ cs: null, tt: { min: 5, max: 5.1 } }, [nho, vua, to]), vua);
});

test('bố cục: điểm và khoảng hẹp có cạnh tối thiểu, trục tỷ trọng hướng lên', () => {
  const k = { cs: { min: 1, max: 2 }, tt: { min: 0, max: 10 } };
  const c = { rong: 110, cao: 110, trai: 10, phai: 0, tren: 0, duoi: 10 };
  const b = boCuc(hop('1,5', '5'), k, c);
  assert.equal(b.hinh[0].diem, true);
  assert.equal(b.hinh[0].w, CANH_NHO);
  assert.equal(b.hinh[0].x, 60 - CANH_NHO / 2);
  const r = boCuc(hop('1,2–1,4', '2–4'), k, c).hinh[0];
  assert.deepEqual(r, { x: 30, y: 60, w: 20, h: 20, diem: false });
  assert.equal(boCuc(hop('2,5', '5'), k, c).trongKhung, false);
});

test('độ đậm theo độ cứng tăng dần', () => {
  assert.ok(doDamCung(10) > doDamCung(5) && doDamCung(5) > doDamCung(1));
  assert.equal(doDamCung(null), 0.3);
});

test('dữ liệu thật: mọi đá có hai số đều dựng được hộp hợp lệ', () => {
  const dir = new URL('../content/da/', import.meta.url);
  const ds: HopDa[] = [];
  let thieu = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.mdoc'))) {
    const s = readFileSync(new URL(f, dir), 'utf8');
    const lay = (k: string) => s.match(new RegExp(`^\\s+${k}: (.+)$`, 'm'))?.[1].replace(/^'(.*)'$/, '$1');
    const h = dungHop({ id: f, ten: f, mau: '#888', chietSuat: lay('chietSuat'), tyTrong: lay('tyTrong'), doCung: lay('doCung') });
    if (!h) { thieu++; continue; }
    for (const d of [...h.cs, ...h.tt]) assert.ok(d.min <= d.max && d.min > 0, f);
    ds.push(h);
  }
  assert.ok(ds.length >= 100, `chỉ dựng được ${ds.length}`);
  assert.ok(thieu <= 7);
  const k = khungToanCanh(ds);
  assert.ok(k.cs.min < 1.45 && k.tt.max > 7);
});

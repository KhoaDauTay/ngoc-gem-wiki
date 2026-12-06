// Thị kính GL khớp thị kính SVG (kế hoạch hiệu ứng 3D, mục 1 "Khớp 2D/3D" ±0,01): bảng shader đọc phải trùng
// matCatKhucXa ở mọi điểm của khung, cả natri lẫn ánh trắng từng kênh.
// node --experimental-strip-types --test src/3d/ban/thi-kinh-gl.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bienBang, docBang, layMauBang, O_LS, oCuaDiem, phanBuocMau, SO_DIEM, TRAN_BUOC_LS } from './thi-kinh-gl.ts';
import { matCatKhucXa, vachKhucXa, type DauVaoKhucXa } from '../hieu-ung/cong-thuc.ts';
import type { QuangTinh } from '../hop-dong.ts';

const qt = (loai: QuangTinh['loai'], dau: QuangTinh['dau']): QuangTinh => ({ loai, dau, suy: false });
const CA: [string, DauVaoKhucXa][] = [
  ['thạch anh', { nThap: 1.544, luongChiet: 0.009, quangTinh: qt('don-truc', '+'), tanSac: 0.013, gioiHan: 1.79 }],
  ['spinel', { nThap: 1.718, luongChiet: null, quangTinh: qt('dang-huong', null), tanSac: 0.02, gioiHan: 1.79 }],
  ['peridot', { nThap: 1.654, luongChiet: 0.036, quangTinh: qt('luong-truc', null), tanSac: null, gioiHan: 1.79 }],
  ['kết quả âm', { nThap: 1.9, luongChiet: null, vuotThang: true, quangTinh: null, tanSac: null, gioiHan: 1.79 }],
  ['cabochon', { nThap: 1.62, luongChiet: 0.02, quangTinh: qt('don-truc', '-'), tanSac: null, gioiHan: 1.79, diem: true }],
];

test('bảng 1D khớp matCatKhucXa ±0,01 trên toàn khung', () => {
  const bang = new Uint8Array(SO_DIEM * 4);
  for (const [ten, ts] of CA) {
    for (const den of ['natri', 'trang'] as const) {
      for (const gocDa of [0, 0.4, Math.PI / 4, Math.PI / 2]) {
        for (const gocPC of [null, 0, Math.PI / 2]) {
          const kq = vachKhucXa(ts, gocDa, gocPC, den);
          const giua = kq.so ? kq.n[0] : 1.75;
          for (const chi of [giua - 0.03, giua, giua + 0.04]) {
            const a = chi - 0.05, b = chi + 0.05;
            const [x0, x1] = bienBang(a, b);
            layMauBang(kq, den, x0, x1, bang);
            let lechMax = 0;
            for (let i = 0; i <= 20000; i++) {
              const x = x0 + ((x1 - x0) * i) / 20000;
              for (const k of [0, 1, 2] as const) {
                const chuan = den === 'natri' ? matCatKhucXa(x, kq) : matCatKhucXa(x, kq, k);
                lechMax = Math.max(lechMax, Math.abs(docBang(bang, x0, x1, x, k) - chuan));
              }
            }
            assert.ok(lechMax <= 0.01, `${ten} ${den} góc ${gocDa.toFixed(2)} pc ${gocPC}: lệch ${lechMax.toFixed(4)}`);
          }
        }
      }
    }
  }
});

test('khung: cùng ánh xạ SVG (y% = 6 + (n − a)/(b − a)·88)', () => {
  const [x0, x1] = bienBang(1.5, 1.6);
  const y = (n: number) => 6 + ((n - 1.5) / 0.1) * 88;
  assert.ok(Math.abs(y(x0)) < 1e-9 && Math.abs(y(x1) - 100) < 1e-9);
});

// ---- Lưỡng sắc (3.6) ----
test('lưỡng sắc: ô GL trùng ô SVG (x 17–50 | 50–83, y 31–69), vạch chia 0,6', () => {
  assert.equal(oCuaDiem(33.5, 50), 1);
  assert.equal(oCuaDiem(66.5, 50), 2);
  assert.equal(oCuaDiem(50, 50), null);
  assert.equal(oCuaDiem(10, 50), 0);
  assert.equal(oCuaDiem(33.5, 30), 0);
  assert.equal(oCuaDiem(33.5, 70), 0);
  assert.deepEqual(O_LS, { x0: 17, xGiua: 50, x1: 83, y0: 31, y1: 69 });
});

test('lưỡng sắc: màu ô đổi ≤ 15% khoảng cách mỗi khung, giảm chuyển động đổi ngay, tới đích', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 30, 0.1, 1]) {
    const f = phanBuocMau(dt, false);
    assert.ok(f > 0 && f <= TRAN_BUOC_LS + 1e-12, `dt ${dt}: ${f}`);
  }
  assert.equal(phanBuocMau(1 / 60, true), 1);
  // Mô phỏng: một kênh đi từ 0 tới 1 ở 60 khung/s, không bước nào vượt 15% phần còn lại, ≤ 1 s tới 99%.
  let x = 0, khung = 0;
  while (1 - x > 0.01 && khung < 600) {
    const truoc = x;
    x += (1 - x) * phanBuocMau(1 / 60, false);
    assert.ok(x - truoc <= 0.15 * (1 - truoc) + 1e-12);
    khung++;
  }
  assert.ok(khung <= 60, `${khung} khung`);
});

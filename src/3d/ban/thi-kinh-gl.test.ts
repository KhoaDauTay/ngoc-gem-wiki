// Thị kính GL khớp thị kính SVG (kế hoạch hiệu ứng 3D, mục 1 "Khớp 2D/3D" ±0,01): bảng shader đọc phải trùng
// matCatKhucXa ở mọi điểm của khung, cả natri lẫn ánh trắng từng kênh, ở cửa sổ phóng lẫn toàn thang (#8).
// node --experimental-strip-types --test src/3d/ban/thi-kinh-gl.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  apNhoe, bienBang, buocThang, docBang, doiCuaSoLon, doSangDiemBang, giaoThoaKhung, layMauBang, loaiHoiTu, MAU_SO,
  O_LS, oCuaDiem, phanBuocMau, SO_DIEM, thamSoHoiTu, TRAN_BUOC_LS, tronMep,
} from './thi-kinh-gl.ts';
import {
  cuongDoGiaoThoa, doSangDiem, matCatKhucXa, taoKetQuaKhucXa, TRAN_SANG_AM, vachKhucXa, type DauVaoKhucXa,
} from '../hieu-ung/cong-thuc.ts';
import { O_LS as O_LS_HOP_DONG, KX_THANG_TU, KX_THANG_DU } from '../../game/ban-ui/hop-dong.ts';
import type { QuangTinh } from '../hop-dong.ts';

const qt = (loai: QuangTinh['loai'], dau: QuangTinh['dau']): QuangTinh => ({ loai, dau, suy: false });
const CA: [string, DauVaoKhucXa][] = [
  ['thạch anh', { nThap: 1.544, luongChiet: 0.009, quangTinh: qt('don-truc', '+'), tanSac: 0.013, gioiHan: 1.79 }],
  ['spinel', { nThap: 1.718, luongChiet: null, quangTinh: qt('dang-huong', null), tanSac: 0.02, gioiHan: 1.79 }],
  ['peridot', { nThap: 1.654, luongChiet: 0.036, quangTinh: qt('luong-truc', null), tanSac: null, gioiHan: 1.79 }],
  ['kết quả âm', { nThap: 1.9, luongChiet: null, vuotThang: true, quangTinh: null, tanSac: null, gioiHan: 1.79 }],
  ['cabochon', { nThap: 1.62, luongChiet: 0.02, quangTinh: qt('don-truc', '-'), tanSac: null, gioiHan: 1.79, diem: true }],
];

/** Lệch lớn nhất giữa bảng đọc như shader và matCatKhucXa trên cả khung của cửa sổ [a, b]. */
function lechBang(kq: ReturnType<typeof vachKhucXa>, den: 'natri' | 'trang', a: number, b: number, bang: Uint8Array) {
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
  return lechMax;
}

test('bảng 1D khớp matCatKhucXa ±0,01 trên toàn khung (cửa sổ phóng 0,10)', () => {
  const bang = new Uint8Array(SO_DIEM * 4);
  for (const [ten, ts] of CA) {
    for (const den of ['natri', 'trang'] as const) {
      for (const gocDa of [0, 0.4, Math.PI / 4, Math.PI / 2]) {
        for (const gocPC of [null, 0, Math.PI / 2]) {
          const kq = vachKhucXa(ts, gocDa, gocPC, den);
          const giua = kq.so ? kq.n[0] : 1.75;
          for (const chi of [giua - 0.03, giua, giua + 0.04]) {
            const l = lechBang(kq, den, chi - 0.05, chi + 0.05, bang);
            assert.ok(l <= 0.01, `${ten} ${den} góc ${gocDa.toFixed(2)} pc ${gocPC}: lệch ${l.toFixed(4)}`);
          }
        }
      }
    }
  }
});

test('#8 toàn thang (1,35 → giới hạn + 0,02, rộng ≈ 0,46): bảng vẫn khớp ±0,01, cả mép natri', () => {
  const bang = new Uint8Array(SO_DIEM * 4);
  const a = KX_THANG_TU, b = 1.79 + KX_THANG_DU;
  for (const [ten, ts] of CA) {
    for (const den of ['natri', 'trang'] as const) {
      const kq = vachKhucXa(ts, 0.7, null, den);
      const l = lechBang(kq, den, a, b, bang);
      assert.ok(l <= 0.01, `${ten} ${den}: lệch ${l.toFixed(4)}`);
    }
  }
});

test('#9 kết quả âm ở toàn thang: không hàng nào sáng hơn TRAN_SANG_AM', () => {
  const bang = new Uint8Array(SO_DIEM * 4);
  const kq = vachKhucXa(CA[3]![1], 0, null, 'natri');
  const [x0, x1] = bienBang(KX_THANG_TU, 1.81);
  layMauBang(kq, 'natri', x0, x1, bang);
  let max = 0;
  for (let i = 0; i < SO_DIEM; i++) max = Math.max(max, bang[i * 4]! / 255);
  assert.ok(max <= TRAN_SANG_AM + 0.005, `sáng nhất ${max}`);
});

test('#19 nhoè: doSac nhân hệ số, phần còn lại giữ nguyên; bảng vẫn khớp hàm', () => {
  const kq = vachKhucXa(CA[0]![1], 0.5, null, 'natri');
  const out = apNhoe(kq, 4, taoKetQuaKhucXa());
  assert.equal(out.doSac, kq.doSac * 4);
  assert.deepEqual(out.n, kq.n);
  assert.equal(out.so, kq.so);
  assert.equal(apNhoe(kq, 0.5, taoKetQuaKhucXa()).doSac, kq.doSac, 'nhoè < 1 không làm sắc hơn');
  const bang = new Uint8Array(SO_DIEM * 4);
  assert.ok(lechBang(out, 'natri', 1.5, 1.6, bang) <= 0.01);
});

test('#19 đốm điểm: shader (đọc bảng) khớp doSangDiem ±0,01', () => {
  const bang = new Uint8Array(SO_DIEM * 4);
  const kq = vachKhucXa(CA[4]![1], 0, null, 'natri');
  for (const chi of [1.6, 1.62, 1.64]) {
    const a = chi - 0.05, b = chi + 0.05;
    const [x0, x1] = bienBang(a, b);
    layMauBang(kq, 'natri', x0, x1, bang);
    let lech = 0;
    for (let x = 30; x <= 70; x += 0.5) {
      for (let y = 30; y <= 70; y += 0.25) {
        lech = Math.max(lech, Math.abs(doSangDiemBang(bang, x0, x1, x, y, a, b, chi) - doSangDiem(x, y, a, b, chi, kq)));
      }
    }
    assert.ok(lech <= 0.01, `chỉ ${chi}: lệch ${lech.toFixed(4)}`);
  }
});

test('khung: cùng ánh xạ SVG (y% = 6 + (n − a)/(b − a)·88)', () => {
  const [x0, x1] = bienBang(1.5, 1.6);
  const y = (n: number) => 6 + ((n - 1.5) / 0.1) * 88;
  assert.ok(Math.abs(y(x0)) < 1e-9 && Math.abs(y(x1) - 100) < 1e-9);
});

test('#8 bước vạch theo bề rộng cửa sổ: phóng [0,005; 0,01], toàn thang [0,01; 0,05], số là bội vạch nhỏ', () => {
  assert.deepEqual(buocThang(0.1), [0.005, 0.01]);
  assert.deepEqual(buocThang(0.46), [0.01, 0.05]);
  assert.deepEqual(buocThang(0.48), [0.01, 0.05]);
  for (let w = 0.08; w <= 0.5; w += 0.01) {
    const [nho, so] = buocThang(w);
    assert.ok(w / nho <= 48 + 1e-9, `w ${w}: ${w / nho} vạch`);
    const boi = so / nho;
    assert.ok(Math.abs(boi - Math.round(boi)) < 1e-9, `w ${w}: số ${so} không là bội ${nho}`);
    assert.ok((88 * so) / w >= 8.5 - 1e-9, `w ${w}: số cách ${(88 * so) / w}`);
  }
});

test('#8 đổi cửa sổ lớn mới nội suy: toàn thang ↔ phóng có, sợi chỉ trượt trong cửa sổ phóng không', () => {
  assert.ok(doiCuaSoLon([1.35, 1.81], [1.55, 1.65]));
  assert.ok(doiCuaSoLon([1.55, 1.65], [1.35, 1.81]));
  assert.ok(!doiCuaSoLon([1.55, 1.65], [1.552, 1.652]));
  assert.ok(!doiCuaSoLon([1.35, 1.81], [1.37, 1.79]), 'bên dựng tự nội suy từng khung: bước nhỏ đặt thẳng');
});

// ---- Lưỡng sắc (#12, #13) ----
test('lưỡng sắc: O_LS lấy từ ban-ui/hop-dong.ts; hai ô sát nhau x 12–50 | 50–88, y 27–73, không vạch chia', () => {
  assert.equal(O_LS, O_LS_HOP_DONG);
  assert.deepEqual({ ...O_LS }, { x0: 12, xGiua: 50, x1: 88, y0: 27, y1: 73, mem: 0.4, vachGiua: false });
  assert.equal(oCuaDiem(31, 50), 1);
  assert.equal(oCuaDiem(69, 50), 2);
  assert.equal(oCuaDiem(49.99, 50), 1);
  assert.equal(oCuaDiem(50, 50), 2);
  assert.equal(oCuaDiem(10, 50), 0);
  assert.equal(oCuaDiem(31, 26), 0);
  assert.equal(oCuaDiem(31, 74), 0);
});

test('lưỡng sắc: mép chung mềm 0,4 (pha tuyến tính), ngoài dải là màu ô thuần', () => {
  assert.equal(tronMep(49.7), 0);
  assert.equal(tronMep(50.3), 1);
  assert.ok(Math.abs(tronMep(50) - 0.5) < 1e-9);
  assert.ok(Math.abs(tronMep(49.9) - 0.25) < 1e-9);
});

test('lưỡng sắc: màu ô đổi ≤ 15% khoảng cách mỗi khung, giảm chuyển động hoặc đang kéo đổi ngay, tới đích', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 30, 0.1, 1]) {
    const f = phanBuocMau(dt, false);
    assert.ok(f > 0 && f <= TRAN_BUOC_LS + 1e-12, `dt ${dt}: ${f}`);
  }
  assert.equal(phanBuocMau(1 / 60, true), 1);
  assert.equal(phanBuocMau(1 / 60, false, true), 1);
  let x = 0, khung = 0;
  while (1 - x > 0.01 && khung < 600) {
    const truoc = x;
    x += (1 - x) * phanBuocMau(1 / 60, false);
    assert.ok(x - truoc <= 0.15 * (1 - truoc) + 1e-12);
    khung++;
  }
  assert.ok(khung <= 60, `${khung} khung`);
});

// ---- Quả cầu hội tụ (#20) ----
test('quả cầu hội tụ: mỗi kênh đúng cuongDoGiaoThoa với số vòng 550/λ', () => {
  const out = [0, 0, 0];
  for (const hinh of ['chu-thap', 'hyperbol', 'mat-bo', null] as const) {
    for (const gocDo of [0, 30, 45]) {
      for (let x = 4; x <= 96; x += 7) {
        for (let y = 4; y <= 96; y += 7) {
          giaoThoaKhung(x, y, hinh, gocDo, out);
          const qx = (x - 50) / 48, qy = -(y - 50) / 48;
          for (const k of [0, 1, 2] as const) {
            const chuan = cuongDoGiaoThoa(qx, qy, loaiHoiTu(hinh), thamSoHoiTu(k, (gocDo * Math.PI) / 180));
            assert.ok(Math.abs(out[k]! - chuan) < 1e-12);
          }
        }
      }
    }
  }
  assert.ok(thamSoHoiTu(2, 0).vong > thamSoHoiTu(1, 0).vong && thamSoHoiTu(1, 0).vong > thamSoHoiTu(0, 0).vong);
});

test('quả cầu hội tụ: chữ thập tối ở tâm và trên trục, sáng ở 45°; mắt bò tâm sáng; đẳng hướng tối hết', () => {
  const o = [0, 0, 0];
  giaoThoaKhung(50, 50, 'chu-thap', 0, o);
  assert.ok(Math.max(...o) < 1e-6);
  giaoThoaKhung(70, 50, 'chu-thap', 0, o);
  assert.ok(Math.max(...o) < 1e-6, 'trên nhánh chữ thập');
  let sang = 0;
  for (let d = 2; d < 30; d += 0.5) { giaoThoaKhung(50 + d, 50 - d, 'chu-thap', 0, o); sang = Math.max(sang, o[1]!); }
  assert.ok(sang > 0.5);
  giaoThoaKhung(50, 50, 'mat-bo', 0, o);
  assert.ok(o[1]! > 0.5);
  let tong = 0;
  for (let x = 2; x < 98; x += 4) for (let y = 2; y < 98; y += 4) { giaoThoaKhung(x, y, null, 0, o); tong += o[0]! + o[1]! + o[2]!; }
  assert.equal(tong, 0);
});

// ---- L8 ----
const doChoiTD = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
test('L8: chữ số thang so với viền đen ≥ 4,5:1 (viền luôn có, đọc được cả trên vùng sáng lẫn vùng tối)', () => {
  const tl = (doChoiTD(MAU_SO) + 0.05) / (0 + 0.05);
  assert.ok(tl >= 4.5, `${tl}`);
  assert.ok((doChoiTD(MAU_SO) + 0.05) / (doChoiTD('#14160f') + 0.05) >= 4.5, 'trên trường tối');
});

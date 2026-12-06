// Thử hàm thuần của hiệu ứng phép đo: node --experimental-strip-types --test src/3d/hieu-ung/cong-thuc.test.ts
// Tiêu chí lấy từ docs/phien-ban/hieu-ung-3d-ke-hoach.md mục 3.4, 3.5, 3.6, 3.8.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sangPhanCuc, doSangPhanCucDu, khoaGocTren, nacGocTren, GOC_CHEO,
  vachKhucXa, matCatKhucXa, taoKetQuaKhucXa, type DauVaoKhucXa,
  oLuongSac, mauTheoHuongNhin, hexSangTuyenTinh, tuyenTinhSangHex,
  cuongDoUv, lanQuangSau, doSangRad,
} from './cong-thuc.ts';
import type { QuangTinh } from '../hop-dong';

const D = doSangRad;
const gan = (a: number, b: number, e = 1e-9) => Math.abs(a - b) <= e;

// ---------- Kính phân cực ----------
test('phân cực bắt chéo: dị hướng tắt ở 0/90/180/270°, sáng nhất ở 45°', () => {
  for (const g of [0, 90, 180, 270]) assert.ok(doSangPhanCucDu(D(g), GOC_CHEO, true)! <= 0.02, `${g}°`);
  let max = 0;
  for (let g = 0; g < 360; g += 1) max = Math.max(max, doSangPhanCucDu(D(g), GOC_CHEO, true)!);
  for (const g of [45, 135, 225, 315]) assert.ok(doSangPhanCucDu(D(g), GOC_CHEO, true)! >= 0.95 * max, `${g}°`);
});

test('phân cực: đẳng hướng bắt chéo = 0, song song = 1; bài không ghi → null', () => {
  for (let g = 0; g < 360; g += 15) {
    assert.ok(gan(doSangPhanCucDu(D(g), GOC_CHEO, false)!, 0, 1e-12));
    assert.ok(gan(doSangPhanCucDu(D(g), 0, false)!, 1));
  }
  assert.equal(doSangPhanCucDu(0.3, GOC_CHEO, null), null);
});

test('phân cực: bắt chéo khớp sangPhanCuc cũ; song song = 1 − sin²2θ·sin²(δ/2)', () => {
  for (let g = 0; g <= 360; g += 7) {
    const t = D(g);
    assert.ok(gan(doSangPhanCucDu(t, GOC_CHEO, true)!, sangPhanCuc(t, true), 1e-9));
    for (const delta of [Math.PI, 1.1, 0.4]) {
      const s = Math.sin(2 * t), sd = Math.sin(delta / 2);
      assert.ok(gan(doSangPhanCucDu(t, 0, true, delta)!, 1 - s * s * sd * sd, 1e-9));
    }
  }
});

test('phân cực: góc tấm trên bất kỳ giữ trong 0–1; nấc khoá 0°/90°', () => {
  for (let b = 0; b <= 90; b += 5) for (let g = 0; g < 360; g += 10) {
    const I = doSangPhanCucDu(D(g), D(b), true, 1.3)!;
    assert.ok(I >= 0 && I <= 1);
  }
  assert.equal(khoaGocTren(3), 0);
  assert.equal(khoaGocTren(88), 90);
  assert.equal(khoaGocTren(40), 40);
  assert.equal(khoaGocTren(120), 90);
  assert.equal(nacGocTren(90), 'cheo');
  assert.equal(nacGocTren(0), 'song-song');
  assert.equal(nacGocTren(40), null);
});

// ---------- Khúc xạ kế ----------
const qt = (loai: QuangTinh['loai'], dau: QuangTinh['dau'] = null): QuangTinh => ({ loai, dau, suy: false });
const thachAnh: DauVaoKhucXa = { nThap: 1.544, luongChiet: 0.009, quangTinh: qt('don-truc', '+'), tanSac: 0.013, gioiHan: 1.81 };

test('khúc xạ kế: thạch anh xoay 0→90°: ω lệch < 0,0005, ε′ đi hết 0,009', () => {
  const kq = taoKetQuaKhucXa();
  let minE = Infinity, maxE = -Infinity;
  for (let g = 0; g <= 90; g += 1) {
    vachKhucXa(thachAnh, D(g), null, 'natri', kq);
    assert.ok(kq.so >= 1 && kq.so <= 2);
    assert.ok(Math.abs(kq.n[0] - 1.544) < 0.0005, `ω ở ${g}°`);
    const e = kq.so === 2 ? kq.n[1] : kq.n[0];
    minE = Math.min(minE, e); maxE = Math.max(maxE, e);
  }
  assert.ok(gan(minE, 1.544, 1e-9) && gan(maxE, 1.553, 1e-9));
});

test('khúc xạ kế: kính phân cực 0°/90° mỗi hướng một vạch, vạch kia < 10% tương phản', () => {
  const kq = taoKetQuaKhucXa();
  const gocDa = D(90); // hai vạch tách hết
  for (const gocPC of [gocDa, gocDa + D(90)]) {
    vachKhucXa(thachAnh, gocDa, gocPC, 'natri', kq);
    assert.equal(kq.so, 2);
    // tương phản của mỗi mép = bước nhảy độ sáng quanh mép
    const buoc = (n: number) => matCatKhucXa(n + 0.002, kq) - matCatKhucXa(n - 0.002, kq);
    const c0 = buoc(kq.n[0]), c1 = buoc(kq.n[1]);
    assert.ok(Math.max(c0, c1) > 0.9, 'một vạch rõ');
    assert.ok(Math.min(c0, c1) < 0.1, 'vạch kia mờ');
  }
  // không kính: giữa hai vạch sáng một nửa
  vachKhucXa(thachAnh, gocDa, null, 'natri', kq);
  assert.ok(gan(matCatKhucXa(1.5485, kq), 0.5, 1e-6));
});

test('khúc xạ kế: scapolite (đơn trục âm) ε xuống dưới ω', () => {
  const kq = vachKhucXa({ nThap: 1.55, luongChiet: 0.02, quangTinh: qt('don-truc', '-'), tanSac: null, gioiHan: 1.81 }, D(0), null, 'natri');
  assert.equal(kq.so, 1); // trùng nhau ở 0°
  assert.ok(gan(kq.n[0], 1.57));
  vachKhucXa({ nThap: 1.55, luongChiet: 0.02, quangTinh: qt('don-truc', '-'), tanSac: null, gioiHan: 1.81 }, D(90), null, 'natri', kq);
  assert.ok(gan(kq.n[0], 1.55) && gan(kq.n[1], 1.57));
});

test('khúc xạ kế: không rõ dấu / lưỡng trục không nβ: hai vạch đứng yên; lưỡng trục có nβ: hai vạch cùng đi', () => {
  for (const q of [qt('don-truc', null), qt('luong-truc'), null]) {
    for (let g = 0; g <= 180; g += 30) {
      const kq = vachKhucXa({ nThap: 1.6, luongChiet: 0.01, quangTinh: q, tanSac: null, gioiHan: 1.81 }, D(g), null, 'natri');
      assert.ok(gan(kq.n[0], 1.6) && gan(kq.n[1], 1.61));
    }
  }
  const ts: DauVaoKhucXa = { nThap: 1.6, luongChiet: 0.02, nBeta: 1.605, quangTinh: qt('luong-truc', '+'), tanSac: null, gioiHan: 1.81 };
  const a = vachKhucXa(ts, 0, null, 'natri'), b = vachKhucXa(ts, D(90), null, 'natri');
  assert.ok(gan(a.n[0], 1.6) && gan(a.n[1], 1.605) && gan(b.n[0], 1.605) && gan(b.n[1], 1.62));
});

test('khúc xạ kế: đẳng hướng một vạch đứng yên; đá vượt thang chỉ còn vạch chất lỏng', () => {
  for (let g = 0; g < 360; g += 20) {
    const kq = vachKhucXa({ nThap: 1.718, luongChiet: null, quangTinh: qt('dang-huong'), tanSac: 0.02, gioiHan: 1.81 }, D(g), D(30), 'natri');
    assert.equal(kq.so, 1);
    assert.ok(gan(kq.n[0], 1.718) && kq.dam[0] === 1);
  }
  const am = vachKhucXa({ nThap: null, vuotThang: true, luongChiet: null, quangTinh: qt('dang-huong'), tanSac: 0.044, gioiHan: 1.81 }, 0, null, 'natri');
  assert.ok(am.am && am.so === 0 && !am.khongDuLieu);
  // bài Kiểm định 2: tối phía trên (chiết suất thấp) tới vạch chất lỏng, sáng sau vạch
  assert.ok(matCatKhucXa(1.815, am) > 0.99 && matCatKhucXa(1.7, am) < 0.01);
  // mép cao vượt giới hạn: chỉ còn một vạch, không đọc lưỡng chiết
  const mot = vachKhucXa({ nThap: 1.80, luongChiet: 0.02, quangTinh: qt('don-truc', '+'), tanSac: null, gioiHan: 1.81 }, D(90), null, 'natri');
  assert.ok(mot.so === 1 && !mot.am && mot.chenh === 0);
  // bài không ghi chiết suất
  const k = vachKhucXa({ nThap: null, luongChiet: null, quangTinh: null, tanSac: null, gioiHan: 1.81 }, 0, null, 'natri');
  assert.ok(k.khongDuLieu && !k.am && k.so === 0);
});

test('khúc xạ kế: viền màu ánh trắng tỉ lệ tán sắc (±5%), natri và tanSac null không tách màu', () => {
  const vien = (bg: number | null, den: 'natri' | 'trang') => {
    const kq = vachKhucXa({ ...thachAnh, tanSac: bg }, 0, null, den);
    return kq.lechMau[2] - kq.lechMau[0];
  };
  const v1 = vien(0.013, 'trang'), v2 = vien(0.044, 'trang');
  assert.ok(v1 > 0);
  assert.ok(Math.abs(v2 / v1 / (0.044 / 0.013) - 1) < 0.05);
  assert.equal(vien(0.044, 'natri'), 0);
  assert.equal(vien(null, 'trang'), 0);
  const kq = vachKhucXa({ ...thachAnh, tanSac: 0.044 }, 0, null, 'trang');
  assert.ok(matCatKhucXa(thachAnh.nThap! + kq.lechMau[2] - 0.0001, kq, 2) < 0.5);
});

test('khúc xạ kế: đo điểm (cabochon) một vạch nhoè, không đọc lưỡng chiết', () => {
  const kq = vachKhucXa({ ...thachAnh, diem: true }, D(90), null, 'natri');
  assert.ok(kq.so === 1 && kq.chenh === 0 && kq.doSac > 0.004);
});

// ---------- Kính lưỡng sắc ----------
const dE = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

test('lưỡng sắc: hai màu trục bằng nhau → hai ô bằng nhau ở mọi góc 0/15/…/180°', () => {
  const O = [0, 0, 0];
  hexSangTuyenTinh('#b0303a', O);
  const o1 = [0, 0, 0], o2 = [0, 0, 0];
  for (let g = 0; g <= 180; g += 15) {
    oLuongSac(O, O, D(g), 0.4, 1, o1, o2);
    assert.ok(dE(o1, o2) < 1e-12);
  }
});

test('lưỡng sắc: chênh hai ô ∝ |cos 2(θ−φ)|, lặp 90°, bằng 0 ở 45°, đổi chỗ ở 90°', () => {
  const O = [0, 0, 0], E = [0, 0, 0];
  hexSangTuyenTinh('#c02040', O); hexSangTuyenTinh('#d09030', E);
  const a1 = [0, 0, 0], a2 = [0, 0, 0], b1 = [0, 0, 0], b2 = [0, 0, 0];
  const phi = 0.3, full = dE(O, E);
  for (let g = 0; g < 180; g += 5) {
    const k = oLuongSac(O, E, D(g), phi, 1, a1, a2);
    oLuongSac(O, E, D(g) + Math.PI / 2, phi, 1, b1, b2);
    assert.ok(gan(dE(a1, a2), full * Math.abs(Math.cos(2 * (D(g) - phi))), 1e-9));
    assert.ok(gan(k, Math.abs(Math.cos(2 * (D(g) - phi))), 1e-12));
    assert.ok(dE(a1, b2) < 1e-9 && dE(a2, b1) < 1e-9);
  }
  oLuongSac(O, E, phi + Math.PI / 4, phi, 1, a1, a2);
  assert.ok(dE(a1, a2) < 1e-9);
  // tương phản 0,3 kéo chênh về 30%
  oLuongSac(O, E, phi, phi, 0.3, a1, a2);
  assert.ok(gan(dE(a1, a2), 0.3 * full, 1e-9));
});

test('màu theo hướng nhìn: trọng số tổng 1; đơn trục nhìn dọc trục c thấy màu O', () => {
  const O = [0.5, 0.1, 0.1], E = [0.1, 0.1, 0.6];
  const mau = [...O, ...O, ...E];
  const out = [0, 0, 0];
  mauTheoHuongNhin(0, 0, 5, mau, 1, out);
  assert.ok(dE(out, O) < 1e-12);
  mauTheoHuongNhin(1, 0, 0, mau, 1, out); // vuông góc c: nửa O nửa E
  assert.ok(dE(out, [(O[0]! + E[0]!) / 2, (O[1]! + E[1]!) / 2, (O[2]! + E[2]!) / 2]) < 1e-12);
  const cung = [0.2, 0.3, 0.4, 0.2, 0.3, 0.4, 0.2, 0.3, 0.4];
  mauTheoHuongNhin(0.3, -0.7, 0.2, cung, 1, out);
  assert.ok(dE(out, [0.2, 0.3, 0.4]) < 1e-12);
});

test('đổi màu hex ↔ tuyến tính khứ hồi', () => {
  for (const h of ['#000000', '#ffffff', '#b0303a', '#12ab9c']) {
    const c = [0, 0, 0];
    hexSangTuyenTinh(h, c);
    assert.equal(tuyenTinhSangHex(c[0]!, c[1]!, c[2]!), h);
  }
});

// ---------- UV ----------
test('UV: "phát quang vàng yếu, mạnh hơn dưới sóng dài" → dài 0,3; ngắn 0,18', () => {
  assert.ok(gan(cuongDoUv('yeu', 'dai', 'dai'), 0.3));
  assert.ok(gan(cuongDoUv('yeu', 'ngan', 'dai'), 0.18));
  assert.ok(cuongDoUv('manh', 'dai') / cuongDoUv('yeu', 'dai') >= 1.8);
  assert.equal(lanQuangSau(1, 0), 0);
  assert.ok(gan(lanQuangSau(1, 1), Math.exp(-1)));
});

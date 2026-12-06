// Thử hàm thuần của hiệu ứng phép đo: node --experimental-strip-types --test src/3d/hieu-ung/cong-thuc.test.ts
// Tiêu chí lấy từ docs/phien-ban/hieu-ung-3d-ke-hoach.md mục 3.4, 3.5, 3.6, 3.8.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sangPhanCuc, doSangPhanCucDu, khoaGocTren, nacGocTren, GOC_CHEO,
  vachKhucXa, matCatKhucXa, taoKetQuaKhucXa, type DauVaoKhucXa,
  oLuongSac, mauTheoHuongNhin, hexSangTuyenTinh, tuyenTinhSangHex,
  cuongDoUv, lanQuangSau, doSangRad,
  TRAN_SANG_AM, DO_SAC_TRANG, DO_SAC_TRANG_KHONG_SO, doSangDiem, nuaCaoDiem, NEN_DIEM, DOM_DIEM_RONG,
  deltaEDich, deltaE76Hex, keoMauTheoDeltaE, mauDaSacTheoMuc, DE_DICH, DE_SAI_SO, tuyenTinhSangLab, labSangTuyenTinh,
  heSoHuong, gocTrucCHuong, doTachNhanDoi, cuongDoGiaoThoa, nhieuKeoDan, CUONG_DO_CHU,
} from './cong-thuc.ts';
import type { QuangTinh } from '../hop-dong.ts';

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
  // kết quả âm (#9): thang tối, chỉ vệt mờ chất lỏng; không chỗ nào sáng hơn TRAN_SANG_AM
  assert.ok(matCatKhucXa(1.7, am) < 0.01);
  let maxAm = 0, xMax = 0;
  for (let x = 1.35; x <= 1.9; x += 0.0005) { const v = matCatKhucXa(x, am); if (v > maxAm) { maxAm = v; xMax = x; } }
  assert.ok(maxAm <= TRAN_SANG_AM + 1e-9 && maxAm > 0.3, `trần ${maxAm}`);
  assert.ok(Math.abs(xMax - 1.81) < 0.003, `vệt ở ${xMax}`);
  assert.ok(matCatKhucXa(1.85, am) < matCatKhucXa(1.81, am) * 0.7, 'sau vệt mờ hơn vệt');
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
  // kênh lam (lệch cao hơn) còn tối hơn kênh đỏ ở mép: có viền, đã giảm bão hoà
  const x = thachAnh.nThap!;
  assert.ok(matCatKhucXa(x, kq, 2) < matCatKhucXa(x, kq, 0));
});

test('khúc xạ kế ánh trắng (#19): mép nhoè ×2, giảm bão hoà 50%, cả hai mép có viền', () => {
  assert.equal(DO_SAC_TRANG, 0.004);
  assert.equal(DO_SAC_TRANG_KHONG_SO, 0.008);
  const tour: DauVaoKhucXa = { nThap: 1.62, luongChiet: 0.02, quangTinh: qt('don-truc', '-'), tanSac: 0.017, gioiHan: 1.81 };
  const kq = vachKhucXa(tour, D(90), null, 'trang');
  assert.equal(kq.so, 2);
  const vien = (n: number) => {
    let m = 0;
    for (let x = n - 0.01; x <= n + 0.01; x += 0.0002) {
      const r = matCatKhucXa(x, kq, 0), b = matCatKhucXa(x, kq, 2);
      m = Math.max(m, Math.abs(r - b));
    }
    return m;
  };
  const v0 = vien(kq.n[0]), v1 = vien(kq.n[1]);
  assert.ok(v0 > 0.02 && v1 > 0.02, `viền ${v0} ${v1}`);
  assert.ok(Math.abs(v0 - v1) < 0.25 * Math.max(v0, v1), 'hai mép viền như nhau');
  // giảm bão hoà: chênh kênh bằng nửa chênh thô
  for (const x of [kq.n[0] - 0.002, kq.n[0], kq.n[1] + 0.001]) {
    const r = matCatKhucXa(x, kq, 0), g = matCatKhucXa(x, kq, 1), b = matCatKhucXa(x, kq, 2);
    const tb = (r + g + b) / 3;
    assert.ok(Math.abs(r - tb) <= 0.5 + 1e-9 && Math.abs(b - tb) <= 0.5 + 1e-9);
  }
  // natri không đổi (một kênh)
  const na = vachKhucXa(tour, D(90), null, 'natri');
  assert.equal(matCatKhucXa(1.6, na, 0), matCatKhucXa(1.6, na));
});

test('khúc xạ kế đo điểm (#19): đốm tối dưới chiết suất đá, sáng trên, nửa nửa ngay tại; ngoài đốm nền mờ', () => {
  const kq = vachKhucXa({ ...thachAnh, diem: true }, 0, null, 'natri');
  const n = kq.n[0];
  const a = n - 0.1, b = n + 0.1;
  const yCua = (x: number) => 6 + ((x - a) / (b - a)) * 88;
  // ngoài đốm
  assert.equal(doSangDiem(5, 50, a, b, n, kq), NEN_DIEM);
  assert.equal(doSangDiem(50, yCua(n), a, b, n + 0.04, kq), NEN_DIEM);
  // đốm dưới chiết suất đá: tối cả; trên: sáng cả
  const lo = n - 0.02, hi = n + 0.02;
  assert.ok(doSangDiem(50, yCua(lo), a, b, lo, kq) < 0.05);
  assert.ok(doSangDiem(50, yCua(hi), a, b, hi, kq) > 0.95);
  // ngay tại: nửa trên tối, nửa dưới sáng
  const h = nuaCaoDiem(a, b);
  assert.ok(doSangDiem(50, yCua(n - 0.7 * h), a, b, n, kq) < 0.1);
  assert.ok(doSangDiem(50, yCua(n + 0.7 * h), a, b, n, kq) > 0.9);
  // mép mềm: giữa nền và trong đốm
  const mep = doSangDiem(50 + 0.92 * DOM_DIEM_RONG / 2, yCua(hi), a, b, hi, kq);
  assert.ok(mep > NEN_DIEM && mep < 0.95);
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

// ---------- Đợt "hình trong dụng cụ": ΔE đích (#7) ----------
test('Lab: khứ hồi tuyến tính ↔ Lab; trắng L = 100', () => {
  const l = [0, 0, 0], c = [0, 0, 0];
  tuyenTinhSangLab(1, 1, 1, l);
  assert.ok(Math.abs(l[0]! - 100) < 0.01 && Math.abs(l[1]!) < 0.01 && Math.abs(l[2]!) < 0.01);
  for (const [r, g, b] of [[0.2, 0.5, 0.1], [0.9, 0.05, 0.3], [0.001, 0.002, 0.003]]) {
    tuyenTinhSangLab(r!, g!, b!, l);
    labSangTuyenTinh(l[0]!, l[1]!, l[2]!, c);
    assert.ok(Math.abs(c[0]! - r!) < 1e-6 && Math.abs(c[1]! - g!) < 1e-6 && Math.abs(c[2]! - b!) < 1e-6);
  }
});

test('ΔE đích: đúng bảng ở các mức, nội suy "yếu đến vừa", kẹp ngoài khoảng', () => {
  for (const [m, d] of Object.entries(DE_DICH)) {
    assert.equal(deltaEDich(m as keyof typeof DE_DICH), d);
    assert.ok(gan(deltaEDich(CUONG_DO_CHU[m as keyof typeof CUONG_DO_CHU]), d, 1e-9));
  }
  assert.ok(gan(deltaEDich((0.3 + 0.55) / 2), 12, 1e-9));
  assert.equal(deltaEDich(0), 5);
  assert.equal(deltaEDich(2), 40);
});

// Cặp màu trục kiểu từ điển màu bài (gần trắng cạnh màu bão hoà, hai màu gần nhau, ba màu)
const CAP_MAU: string[][] = [
  ['#eeeeea', '#2f6fd0'], ['#f2f2ee', '#c0303a'], ['#a8c040', '#c8c060'], ['#7a3fa0', '#9a5fb8'],
  ['#2f8f5a', '#5fb0a0'], ['#d04060', '#e0a020', '#4060c0'], ['#70a0e0', '#7090c8'],
];

test('ΔE đích: kéo/đẩy về đích ±15% ở mọi mức, giữ màu trung bình', () => {
  for (const mau of CAP_MAU) {
    for (const muc of Object.keys(DE_DICH) as (keyof typeof DE_DICH)[]) {
      const dich = DE_DICH[muc];
      const kq = mauDaSacTheoMuc(mau, muc);
      let m = 0;
      for (let i = 0; i < kq.length; i++) for (let j = i + 1; j < kq.length; j++) m = Math.max(m, deltaE76Hex(kq[i]!, kq[j]!));
      const goc = Math.max(...mau.flatMap((a, i) => mau.slice(i + 1).map((b) => deltaE76Hex(a, b))));
      if (goc * 3 >= dich) assert.ok(Math.abs(m - dich) <= DE_SAI_SO * dich, `${mau} ${muc}: ΔE ${m.toFixed(2)} đích ${dich}`);
      // giữ màu trung bình: Lab trung bình lệch ít (≤ 2 đơn vị, do kẹp gam và làm tròn hex)
      const tb = (ds: string[]) => {
        const t = [0, 0, 0], c = [0, 0, 0], l = [0, 0, 0];
        for (const h of ds) { hexSangTuyenTinh(h, c); tuyenTinhSangLab(c[0]!, c[1]!, c[2]!, l); for (let k = 0; k < 3; k++) t[k] = t[k]! + l[k]! / ds.length; }
        return t;
      };
      const a = tb(mau), b = tb(kq);
      assert.ok(Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) <= 2.5, `${mau} ${muc}: lệch trung bình`);
    }
  }
});

test('ΔE đích: thứ tự mức giữ đúng dù màu bài xa gần khác nhau; null giữ nguyên; màu trùng giữ nguyên', () => {
  // "yếu" với cặp xa (zircon kiểu gần trắng/lam) vẫn nhỏ hơn "mạnh" với cặp gần
  const yeu = mauDaSacTheoMuc(['#eeeeea', '#2f6fd0'], 'yeu');
  const manh = mauDaSacTheoMuc(['#a8c040', '#c8c060'], 'manh');
  assert.ok(deltaE76Hex(yeu[0]!, yeu[1]!) < deltaE76Hex(manh[0]!, manh[1]!));
  assert.deepEqual(mauDaSacTheoMuc(['#123456', '#abcdef'], null), ['#123456', '#abcdef']);
  assert.deepEqual(keoMauTheoDeltaE(['#b0303a', '#b0303a'], 16), ['#b0303a', '#b0303a']);
});

// ---------- #11 heSoHuong ----------
test('heSoHuong: đơn trục có một hướng dọc trục c (0), một 45° (0,5), một vuông góc (1), xáo theo hạt', () => {
  const dt = qt('don-truc', '-');
  for (let hat = 0; hat < 12; hat++) {
    const v = [0, 1, 2].map((h) => heSoHuong(dt, h, hat)).sort();
    assert.ok(gan(v[0]!, 0) && gan(v[1]!, 0.5, 1e-12) && gan(v[2]!, 1, 1e-12), `hạt ${hat}: ${v}`);
    for (let h = 0; h < 3; h++) {
      const s = Math.sin(gocTrucCHuong(dt, h, hat));
      assert.ok(gan(heSoHuong(dt, h, hat), s * s, 1e-12));
    }
  }
  const thuTu = new Set([0, 1, 2, 3, 4, 5].map((hat) => [0, 1, 2].map((h) => heSoHuong(dt, h, hat)).join()));
  assert.equal(thuTu.size, 6);
  // hồng ngọc ở hướng dọc trục: hai ô bằng nhau ở mọi góc
  const O = [0, 0, 0], E = [0, 0, 0], o1 = [0, 0, 0], o2 = [0, 0, 0];
  hexSangTuyenTinh('#c02040', O); hexSangTuyenTinh('#d09030', E);
  const hDoc = [0, 1, 2].find((h) => heSoHuong(dt, h, 4) === 0)!;
  for (let g = 0; g < 180; g += 10) {
    oLuongSac(O, E, D(g), 0.2, heSoHuong(dt, hDoc, 4), o1, o2);
    assert.ok(dE(o1, o2) < 1e-12);
  }
});

test('heSoHuong: lưỡng trục 3 mức khác nhau đều > 0; đẳng hướng 0; suy/không có → 1', () => {
  const lt = qt('luong-truc', '+');
  for (let hat = 0; hat < 6; hat++) {
    const v = [0, 1, 2].map((h) => heSoHuong(lt, h, hat));
    assert.equal(new Set(v).size, 3);
    assert.ok(v.every((x) => x > 0));
  }
  for (let h = 0; h < 3; h++) {
    assert.equal(heSoHuong(qt('dang-huong'), h, 7), 0);
    assert.equal(heSoHuong({ loai: 'don-truc', dau: null, suy: true }, h, 7), 1);
    assert.equal(heSoHuong(null, h), 1);
  }
});

// ---------- #14 độ tách nhân đôi ----------
test('nhân đôi: zircon 3–4 px, peridot ≈ 2 px ở 2,5× vuông góc trục c; kim cương, dọc trục c → 0', () => {
  const z = doTachNhanDoi(0.059, Math.PI / 2, 2.5), p = doTachNhanDoi(0.036, Math.PI / 2, 2.5);
  assert.ok(z >= 3 && z <= 4, `zircon ${z}`);
  assert.ok(p >= 1.7 && p <= 2.4, `peridot ${p}`);
  assert.equal(doTachNhanDoi(null, Math.PI / 2, 2.5), 0);
  assert.equal(doTachNhanDoi(0.059, Math.PI / 2, 2.5, false), 0);
  assert.ok(doTachNhanDoi(0.059, 0, 2.5) < 1e-12);
  assert.ok(gan(doTachNhanDoi(0.059, D(30), 2.5), z / 2, 1e-9));
  assert.ok(gan(doTachNhanDoi(0.059, Math.PI / 2, 5), 2 * z, 1e-9));
});

// ---------- #20 hình giao thoa ----------
test('giao thoa đơn trục: chữ thập tối trên hai trục kính, vòng tối ở r² = k/N, đối xứng quay 90°', () => {
  const N = 3;
  for (let r = 0.05; r < 1; r += 0.05) {
    assert.ok(cuongDoGiaoThoa(r, 0, 'don-truc') < 1e-12);
    assert.ok(cuongDoGiaoThoa(0, r, 'don-truc') < 1e-12);
  }
  for (let k = 1; k <= 2; k++) {
    const r = Math.sqrt(k / N);
    assert.ok(cuongDoGiaoThoa(r * Math.SQRT1_2, r * Math.SQRT1_2, 'don-truc') < 1e-9);
  }
  // giữa hai vòng ở 45° sáng
  const rs = Math.sqrt(0.5 / N);
  assert.ok(cuongDoGiaoThoa(rs * Math.SQRT1_2, rs * Math.SQRT1_2, 'don-truc') > 0.99);
  // xoay bàn không đổi hình
  assert.equal(cuongDoGiaoThoa(0.3, 0.4, 'don-truc', { xoay: 0.7 }), cuongDoGiaoThoa(0.3, 0.4, 'don-truc'));
  assert.equal(cuongDoGiaoThoa(0.9, 0.9, 'don-truc'), 0); // ngoài đĩa
  assert.equal(cuongDoGiaoThoa(0.3, 0.3, 'dang-huong'), 0);
});

test('giao thoa lưỡng trục: tối ở hai mắt trục; xoay 45° hai nhánh tách (tâm sáng), xoay 0 chữ thập', () => {
  const d = 0.45;
  for (const xoay of [0, D(45), D(20)]) {
    const cx = Math.cos(xoay) * d, cy = Math.sin(xoay) * d;
    assert.ok(cuongDoGiaoThoa(cx, cy, 'luong-truc', { xoay }) < 1e-9);
    assert.ok(cuongDoGiaoThoa(-cx, -cy, 'luong-truc', { xoay }) < 1e-9);
  }
  // xoay 0: đường nối hai mắt trục và trung trực đều tối
  assert.ok(cuongDoGiaoThoa(0.2, 0, 'luong-truc') < 1e-9 && cuongDoGiaoThoa(0, 0.3, 'luong-truc') < 1e-9);
  // xoay 45°: trung điểm hai mắt trục không còn nằm trên nhánh tối theo hướng kính: điểm trên trục x (giữa) sáng hơn 0
  const sang45 = cuongDoGiaoThoa(0.2, -0.2, 'luong-truc', { xoay: D(45) });
  assert.ok(sang45 > 0.05, `${sang45}`);
  // khác đơn trục
  let khac = 0;
  for (let i = 0; i < 50; i++) {
    const x = Math.cos(i) * 0.7, y = Math.sin(i * 1.3) * 0.6;
    khac = Math.max(khac, Math.abs(cuongDoGiaoThoa(x, y, 'luong-truc', { xoay: D(45) }) - cuongDoGiaoThoa(x, y, 'don-truc')));
  }
  assert.ok(khac > 0.3);
});

test('giao thoa mắt bò: tâm sáng (không chữ thập), ngoài vòng đầu giống đơn trục', () => {
  assert.ok(cuongDoGiaoThoa(0.05, 0, 'mat-bo') > 0.5);
  assert.ok(cuongDoGiaoThoa(0.05, 0, 'don-truc') < 1e-9);
  const x = 0.9 * Math.SQRT1_2, y = 0.3;
  assert.ok(Math.abs(cuongDoGiaoThoa(x, y, 'mat-bo') - cuongDoGiaoThoa(x, y, 'don-truc')) < 0.01);
  for (let i = 0; i <= 40; i++) {
    const v = cuongDoGiaoThoa(Math.cos(i) * i / 41, Math.sin(i) * i / 41, 'mat-bo');
    assert.ok(v >= 0 && v <= 1);
  }
});

// ---------- #17 nhiễu kéo dãn ----------
test('nhiễu kéo dãn: 0–1, cùng hạt cùng giá trị, dọc trục biến đổi chậm hơn ngang trục', () => {
  let dDoc = 0, dNgang = 0;
  const g = D(30), c = Math.cos(g), s = Math.sin(g);
  for (let i = 0; i < 400; i++) {
    const x = (i % 20) / 20 - 0.5, y = Math.floor(i / 20) / 20 - 0.5;
    const v = nhieuKeoDan(x, y, g, 4, 7);
    assert.ok(v >= 0 && v <= 1);
    assert.equal(v, nhieuKeoDan(x, y, g, 4, 7));
    const h = 0.02;
    dDoc += Math.abs(nhieuKeoDan(x + c * h, y + s * h, g, 4, 7) - v);
    dNgang += Math.abs(nhieuKeoDan(x - s * h, y + c * h, g, 4, 7) - v);
  }
  assert.ok(dDoc * 2 < dNgang, `${dDoc} ${dNgang}`);
  assert.notEqual(nhieuKeoDan(0.13, 0.27, g, 4, 1), nhieuKeoDan(0.13, 0.27, g, 4, 2));
});

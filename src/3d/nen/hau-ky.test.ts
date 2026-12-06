// Thử hàm thuần của hậu kỳ kính lúp: node --experimental-strip-types --test src/3d/nen/hau-ky.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OutputShader } from 'three/addons/shaders/OutputShader.js';
import {
  BLOOM, BLOOM_LUOT, BLOOM_MUC, COC, FS_BLOOM_LOC, FS_HOAN_THIEN, KHUNG_KINH, TRAN_SANG, banKinhCoC, heSoMeo, heSoNguong,
  locNanJs, locTruocJs, toiKhungKinh, tronMucCoC, trongSoKaris, vaLocNan, vaTronBloom,
} from './hau-ky-thuan.ts';
import { PassBloom } from './hau-ky.ts';

test('mặt nạ khung kính khớp nền CSS .bt-kinh: trong tới 88%, 0,6 ở 92%, đen ở 100%', () => {
  assert.equal(toiKhungKinh(0), 0);
  assert.equal(toiKhungKinh(0.88), 0);
  assert.ok(Math.abs(toiKhungKinh(0.92) - 0.6) < 1e-9);
  assert.equal(toiKhungKinh(1), 1);
  assert.equal(toiKhungKinh(1.4), 1);
  let truoc = -1;
  for (let r = 0; r <= 1.2; r += 0.005) {
    const t = toiKhungKinh(r);
    assert.ok(t >= truoc - 1e-12, `không giảm ở r=${r}`);
    truoc = t;
  }
});

test('méo thùng: tâm không đổi, mép lấy mẫu xa hơn đúng 3%, đơn điệu', () => {
  assert.equal(heSoMeo(0), 1);
  assert.ok(Math.abs(heSoMeo(1) - (1 + KHUNG_KINH.meo)) < 1e-12);
  let truoc = 0;
  for (let r = 0; r <= 1; r += 0.01) {
    const x = r * heSoMeo(r);
    assert.ok(x >= truoc);
    truoc = x;
  }
});

test('CoC: điểm nét 0 px; xa tiêu điểm nhoè tăng dần tới trần', () => {
  const zNet = 2.5, zTam = 2.5, bk = 0.3;
  assert.equal(banKinhCoC(zNet, zNet, zTam, bk), 0);
  // Trong vùng nét (|1 − zNet/z| < vungNet) vẫn 0.
  assert.equal(banKinhCoC(zNet * (1 + COC.vungNet * 0.5), zNet, zTam, bk), 0);
  // Nền bàn sau đá: nhoè rõ (≥ 4 px), không quá trần.
  const nen = banKinhCoC(3.6, zNet, zTam, bk);
  assert.ok(nen >= 4 && nen <= COC.muc[1], `nền ${nen}`);
  assert.equal(banKinhCoC(60, zNet, zTam, bk), COC.muc[1]);
  let truoc = 0;
  for (let z = zTam + bk + 0.01; z < 10; z += 0.05) {
    const r = banKinhCoC(z, zNet, zTam, bk);
    assert.ok(r >= truoc - 1e-12);
    truoc = r;
  }
});

test('CoC trong đá giới hạn tranTrongDa: nét vào lớp sâu thì mặt giác trước chỉ hơi mềm', () => {
  const zTam = 2.5, bk = 0.3;
  const zNetSau = zTam + 0.25; // nét vào lớp sâu
  const matTruoc = banKinhCoC(zTam - 0.28, zNetSau, zTam, bk);
  assert.ok(matTruoc > 0, 'mặt giác trước có nhoè khi nét sâu');
  assert.ok(matTruoc <= COC.tranTrongDa);
  // Nét vào mặt trước: mặt trước nét.
  assert.equal(banKinhCoC(zTam - 0.28, zTam - 0.28, zTam, bk), 0);
});

test('trộn mức: tổng 1, 0 px chỉ ảnh nét, trần chỉ mức ¼, liên tục', () => {
  const o: [number, number, number] = [0, 0, 0];
  assert.deepEqual(tronMucCoC(0, o), [1, 0, 0]);
  assert.deepEqual(tronMucCoC(COC.muc[0], o), [0, 1, 0]);
  assert.deepEqual(tronMucCoC(COC.muc[1], o), [0, 0, 1]);
  assert.deepEqual(tronMucCoC(99, o), [0, 0, 1]);
  let truoc = tronMucCoC(0, [0, 0, 0]).slice();
  for (let r = 0.01; r <= COC.muc[1] + 1; r += 0.01) {
    const w = tronMucCoC(r, o);
    assert.ok(Math.abs(w[0] + w[1] + w[2] - 1) < 1e-9);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(w[i] - truoc[i]) < 0.02, `nhảy ở r=${r}`);
    truoc = w.slice();
  }
});

// ---- 3D-Đ1: chặn NaN/Inf ----
const coLoc = (fs: string) => fs.includes('vec4 locNan(') && /floatBitsToUint\( c \) & uvec4\( 0x7f800000u \)/.test(fs);
const conDocTho = (fs: string) => /texture2D\(\s*tDiffuse\s*,/.test(fs.replace(/vec4 docLoc[^\n]*/, ''));

test('lượt lọc trước của bloom: mọi lần đọc ảnh cảnh đi qua locNan, khai báo hàm trước hàm đọc, kẹp trần sáng', () => {
  assert.ok(coLoc(FS_BLOOM_LOC));
  assert.ok(!conDocTho(FS_BLOOM_LOC), 'không còn chỗ đọc tDiffuse chưa lọc');
  assert.equal((FS_BLOOM_LOC.match(/docLoc\( tDiffuse,/g) ?? []).length, 1, 'một chỗ đọc trong hàm mau');
  assert.equal((FS_BLOOM_LOC.match(/\bmau\(vec2\(/g) ?? []).length, 4, 'gọi mau 4 lần');
  assert.ok(FS_BLOOM_LOC.indexOf('vec4 locNan(') < FS_BLOOM_LOC.indexOf('void mau('));
  assert.ok(FS_BLOOM_LOC.includes(`vec4( ${TRAN_SANG.toFixed(1)} )`), 'kẹp trần sáng');
});

test('pass hoàn thiện: cả ba lần đọc (khung kính) và lần đọc thường đều đi qua locNan', () => {
  assert.ok(coLoc(FS_HOAN_THIEN));
  assert.ok(!conDocTho(FS_HOAN_THIEN));
  assert.equal((FS_HOAN_THIEN.match(/docLoc\( tDiffuse,/g) ?? []).length, 4);
});

test('vaLocNan: hàm chèn sau khai báo tDiffuse (hàm phụ đọc ảnh trước main vẫn biên dịch được); vá hai lần không chồng', () => {
  const goc = `uniform sampler2D tDiffuse;
varying vec2 vUv;
vec4 mau(vec2 uv) { return texture2D(tDiffuse, uv); }
void main() { gl_FragColor = mau(vUv); }`;
  const { fs, soCho } = vaLocNan(goc);
  assert.equal(soCho, 1);
  assert.ok(fs.indexOf('vec4 docLoc(') < fs.indexOf('vec4 mau('));
  const lai = vaLocNan(fs);
  assert.equal(lai.fs, fs);
  assert.equal((lai.fs.match(/vec4 locNan\(/g) ?? []).length, 1);
  // Không có chỗ đọc: giữ nguyên, báo 0.
  assert.deepEqual(vaLocNan('void main() { gl_FragColor = vec4(1.0); }').soCho, 0);
});

test('locNanJs (bản JS của shader): NaN/Inf về 0 cả bốn kênh, sáng quá kẹp ở trần, số thường giữ nguyên', () => {
  assert.deepEqual(locNanJs([NaN, 1, 1, 1]), [0, 0, 0, 0]);
  assert.deepEqual(locNanJs([1, Infinity, 0, 1]), [0, 0, 0, 0]);
  assert.deepEqual(locNanJs([1, 1, -Infinity, 1]), [0, 0, 0, 0]);
  assert.deepEqual(locNanJs([200, 0.5, 0, 1]), [TRAN_SANG, 0.5, 0, 1]);
  assert.deepEqual(locNanJs([0.2, 0.3, 0.4, 1]), [0.2, 0.3, 0.4, 1]);
});

// ---- 3D-Đ6: bloom dual-Kawase ----
test('bloom: 3 RT (½, ¼, ⅛), 5 lượt, lượt đầu lọc ảnh cảnh, hai lượt lên cộng vào mức đang có', () => {
  assert.deepEqual([...BLOOM_MUC], [2, 4, 8]);
  assert.deepEqual(BLOOM_LUOT.map((l) => l.kieu), ['loc', 'xuong', 'xuong', 'len', 'len']);
  assert.deepEqual(BLOOM_LUOT.map((l) => l.cong), [false, false, false, true, true]);
  assert.equal(BLOOM_LUOT[0].tu, 'anh');
  for (const l of BLOOM_LUOT) assert.notEqual(l.tu, l.den, 'không đọc và ghi cùng một RT');
  assert.equal(BLOOM_LUOT[BLOOM_LUOT.length - 1].den, 0, 'mức cuối là ½');
  assert.equal(BLOOM.manh, 0.35);
  assert.equal(BLOOM.manhUv, 0.8);
  assert.equal(BLOOM.nguong, 1);
});

test('PassBloom: đúng 3 RT không độ sâu, cỡ theo mức; lượt lọc trước có locNan; hai lượt lên hoà trộn cộng', () => {
  const p = new PassBloom();
  try {
    assert.equal(p.rt.length, 3);
    p.setSize(1280, 800);
    assert.deepEqual(p.rt.map((r) => [r.width, r.height]), [[640, 400], [320, 200], [160, 100]]);
    for (const r of p.rt) assert.equal(r.depthBuffer, false);
    assert.equal(p.vl.length, 5);
    assert.ok(coLoc(p.vl[0].fragmentShader), 'lọc NaN ở lượt lọc trước');
    assert.ok(!conDocTho(p.vl[0].fragmentShader));
    assert.deepEqual(p.vl.map((m) => m.blending !== 1), [false, false, false, true, true]); // 1 = NormalBlending
    assert.equal(p.needsSwap, false);
    assert.equal(p.anh, p.rt[0].texture);
  } finally {
    p.dispose();
  }
});

test('vaTronBloom: OutputShader (three r181) cộng bloom sau lần đọc ảnh cảnh, trước tone mapping; vá lại không chồng', () => {
  const { fs, ok } = vaTronBloom(OutputShader.fragmentShader);
  assert.ok(ok);
  const doc = fs.search(/gl_FragColor\s*=\s*texture2D\(\s*tDiffuse/);
  const cong = fs.indexOf('gl_FragColor.rgb += uBloomManh * texture2D( tBloom, vUv ).rgb;');
  const tone = fs.indexOf('#ifdef LINEAR_TONE_MAPPING');
  assert.ok(doc >= 0 && cong > doc && cong < tone);
  assert.ok(fs.indexOf('uniform sampler2D tBloom;') < fs.indexOf('void main'));
  assert.equal(vaTronBloom(fs).fs, fs);
  assert.equal(vaTronBloom('void main() {}').ok, false);
});

test('ngưỡng đầu gối mềm: tới 1 không loé, từ 1 + dauGoi loé đủ, đơn điệu', () => {
  assert.equal(heSoNguong(0.5), 0);
  assert.equal(heSoNguong(BLOOM.nguong), 0);
  assert.equal(heSoNguong(BLOOM.nguong + BLOOM.dauGoi), 1);
  assert.equal(heSoNguong(30), 1);
  let truoc = 0;
  for (let l = 0.9; l < 1.3; l += 0.005) {
    const k = heSoNguong(l);
    assert.ok(k >= truoc - 1e-12);
    truoc = k;
  }
});

test('lọc trước (bản JS): NaN một mẫu chỉ mất mẫu đó, đom đóm một điểm bị nén, chấm loé phủ ô giữ nguyên', () => {
  const coNan = locTruocJs([[NaN, 1, 1], [4, 4, 4], [4, 4, 4], [4, 4, 4]]);
  assert.ok(coNan.every(Number.isFinite));
  assert.deepEqual(coNan, locTruocJs([[0, 0, 0], [4, 4, 4], [4, 4, 4], [4, 4, 4]]));
  assert.deepEqual(locTruocJs([[0.5, 0.5, 0.5], [0.8, 0.8, 0.8], [0.2, 0.2, 0.2], [0.9, 0.9, 0.9]]), [0, 0, 0]);
  for (const x of locTruocJs([[3, 3, 3], [3, 3, 3], [3, 3, 3], [3, 3, 3]])) assert.ok(Math.abs(x - 3) < 1e-9);
  // Đom đóm 64 ở một mẫu: trung bình thường là 16, Karis nén xuống dưới một phần ba.
  const domDom = locTruocJs([[64, 64, 64], [0, 0, 0], [0, 0, 0], [0, 0, 0]]);
  assert.ok(domDom[0] < 16 / 3, `đom đóm ${domDom[0]}`);
  // Chấm loé độ sáng 3 phủ nửa ô: còn ≥ 70% trung bình thường (1,5).
  const nua = locTruocJs([[3, 3, 3], [3, 3, 3], [0, 0, 0], [0, 0, 0]]);
  assert.ok(nua[0] >= 0.7 * 1.5, `nửa ô ${nua[0]}`);
  assert.ok(trongSoKaris(0) === 1 && trongSoKaris(10) < trongSoKaris(1));
});

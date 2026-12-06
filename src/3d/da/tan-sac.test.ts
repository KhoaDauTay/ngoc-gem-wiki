// Thử tán sắc Cauchy: node --experimental-strip-types --test src/3d/da/tan-sac.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dispersionTuBG, cauchyA, cauchyB, chietSuatTheoBuocSong, lechChietSuat, VACH_FRAUNHOFER as V, BUOC_SONG_6 } from './tan-sac.ts';

const gan = (a: number, b: number, e = 1e-9) => Math.abs(a - b) <= e;

test('dispersionTuBG giữ như V15', () => {
  assert.ok(gan(dispersionTuBG(0.044, 2.417), 0.3726, 1e-3));
  assert.ok(gan(dispersionTuBG(0.018, 1.762), 0.2835, 1e-3));
  assert.equal(dispersionTuBG(null, 1.5), 0);
});

test('Cauchy neo n_D, n(G) − n(B) đúng bằng số B–G của bài', () => {
  for (const [nD, bg] of [[2.417, 0.044], [1.762, 0.018], [1.544, 0.013], [1.92, 0.039]] as const) {
    assert.ok(gan(chietSuatTheoBuocSong(nD, bg, V.D), nD, 1e-12));
    assert.ok(gan(chietSuatTheoBuocSong(nD, bg, V.G) - chietSuatTheoBuocSong(nD, bg, V.B), bg, 1e-12));
    assert.ok(gan(cauchyA(nD, bg) + cauchyB(bg) / (V.D * V.D), nD, 1e-12));
  }
  assert.ok(gan(cauchyB(0.044), 0.01346, 1e-4)); // kim cương ≈ 0,0135 µm²
});

test('không có số tán sắc → không tách màu', () => {
  for (const l of BUOC_SONG_6) {
    assert.equal(chietSuatTheoBuocSong(1.7, null, l), 1.7);
    assert.equal(lechChietSuat(null, l), 0);
    assert.equal(lechChietSuat(0, l), 0);
  }
});

test('chiết suất giảm dần theo bước sóng (tím lệch nhiều hơn đỏ)', () => {
  let truoc = Infinity;
  for (const l of BUOC_SONG_6) {
    const n = chietSuatTheoBuocSong(2.417, 0.044, l);
    assert.ok(n < truoc);
    truoc = n;
  }
});

// Thử lớp bao thể: node --experimental-strip-types --test src/3d/da/lop-bao-the.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LECH_LOP, NET_DU_LOP, NET_MO_LOP, HUONG_DEN_BUT, NGUONG_NHOE_PX, banKinhNhoe, cachVeLop, dichBieuKien, doNetLop,
  doSauBieuKien, lechNhanDoi, lopNet, tamLop,
} from './lop-bao-the.ts';

const moLop = (net: number, netDung: number) =>
  LECH_LOP.map((_, i) => Math.min(1, Math.max(0, Math.abs(net - tamLop(netDung, i)) - NET_DU_LOP) / NET_MO_LOP));

test('độ sâu biểu kiến: độ dời lớp = độ sâu / RI (±1%), không RI thì không dời', () => {
  const dinh = 0.3;
  for (const ri of [1.544, 1.76, 2.42]) {
    for (const y of [0.15, 0, -0.15]) {
      const sauThat = dinh - y;
      const sauBk = dinh - doSauBieuKien(y, dinh, ri);
      assert.ok(Math.abs(sauBk - sauThat / ri) <= 0.01 * (sauThat / ri));
      assert.ok(dichBieuKien(y, dinh, ri) > 0, 'vật dưới mặt bàn dời lên');
    }
  }
  for (const ri of [null, undefined, 1, 0.9, Number.NaN]) assert.equal(doSauBieuKien(-0.1, dinh, ri), -0.1);
  // Lớp sâu dời nhiều hơn lớp nông (giữ thứ tự lớp).
  assert.ok(dichBieuKien(-0.15, dinh, 1.76) > dichBieuKien(0.15, dinh, 1.76));
  assert.ok(doSauBieuKien(-0.15, dinh, 1.76) < doSauBieuKien(0.15, dinh, 1.76));
});

test('nhân đôi: chỉ khi có lưỡng chiết, tỉ lệ với lưỡng chiết và độ sâu', () => {
  assert.equal(lechNhanDoi(-0.1, 0.3, null), 0);
  assert.equal(lechNhanDoi(-0.1, 0.3, 0), 0);
  const zircon = lechNhanDoi(-0.1, 0.3, 0.059), peridot = lechNhanDoi(-0.1, 0.3, 0.036);
  assert.ok(zircon > peridot && peridot > 0);
  assert.ok(Math.abs(zircon / peridot - 0.059 / 0.036) < 1e-9);
  assert.ok(lechNhanDoi(-0.2, 0.3, 0.059) > zircon);
});

test('vặn núm 0→100: mỗi lớp nét đúng một lần, khớp lopNet()', () => {
  for (const netDung of [30, 50, 70]) {
    const lanNet = [0, 0, 0];
    let truoc: number | null = null;
    for (let net = 0; net <= 100; net++) {
      const l = lopNet(net, netDung);
      if (l !== truoc && l != null) lanNet[l]++;
      truoc = l;
      // Lớp lopNet chọn cũng là lớp có bán kính nhoè nhỏ nhất và vẽ thẳng (không vào RT nhoè).
      if (l != null) {
        const mo = moLop(net, netDung);
        assert.ok(doNetLop(net, tamLop(netDung, l)) >= 0.95);
        assert.equal(cachVeLop('cao', mo, 1080)[l], -1);
        assert.equal(banKinhNhoe(mo[l], 1080) < 1, true);
      }
    }
    assert.deepEqual(lanNet, [1, 1, 1], `netDung ${netDung}`);
  }
});

test('bán kính nhoè: lớp nét 0 px, lớp lệch hẳn ≥ 4 px', () => {
  for (const cao of [360, 720, 1080, 2160]) {
    assert.equal(banKinhNhoe(0, cao), 0);
    assert.ok(banKinhNhoe(1, cao) >= 4);
  }
  // Núm ở lớp giữa: hai lớp kia lệch 14 → mo 10/24.
  const mo = moLop(50, 50);
  assert.equal(mo[1], 0);
  assert.ok(banKinhNhoe(mo[0], 1080) >= NGUONG_NHOE_PX);
});

test('cách vẽ lớp: Cao mỗi lớp lệch một RT, Vừa gộp một RT, Thấp không RT', () => {
  const mo = moLop(50, 50); // [lệch, nét, lệch]
  assert.deepEqual(cachVeLop('cao', mo, 1080), [0, -1, 1]);
  assert.deepEqual(cachVeLop('vua', mo, 1080), [0, -1, 0]);
  assert.deepEqual(cachVeLop('thap', mo, 1080), [-1, -1, -1]);
  assert.deepEqual(cachVeLop('cao', [1, 1, 1], 1080), [0, 1, 2]);
  const out: number[] = [];
  assert.equal(cachVeLop('vua', [0, 0, 0], 1080, out), out, 'dùng lại mảng out');
});

test('hướng đèn bút đã chuẩn hoá', () => {
  for (const v of Object.values(HUONG_DEN_BUT)) assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-9);
});

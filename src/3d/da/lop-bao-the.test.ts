// Thử lớp bao thể: node --experimental-strip-types --test src/3d/da/lop-bao-the.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LECH_LOP, NET_DU_LOP, NET_MO_LOP, HUONG_DEN_BUT, NGUONG_NHOE_PX, banKinhNhoe, cachVeLop, dichBieuKien, doNetLop,
  doSauBieuKien, lechNhanDoi, lopNet, tamLop, LECH_BE_MAT, tamBeMat, lopCuaY, soTheoBac, SO_KIM, gocKim, heSoDayKim,
  KIM_PX, MU_PHAN_XA_KIM, phanXaMat, loeKim, thiSaiLop, trucCMau, huongTachNhanDoi, bocCumKim, CUM_KIM, heSoHienKimRt,
  NGUONG_LOP_Y, TI_LE_RT_NHOE,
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
  // Núm ở lớp giữa: hai lớp kia lệch 20 → mo 17/24.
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

// ---------- Đợt "hình trong dụng cụ", A4 ----------

test('lớp bề mặt nằm trước lớp nông, tách đủ xa để nét riêng', () => {
  for (const netDung of [30, 50, 70, 89]) {
    const be = tamBeMat(netDung);
    assert.ok(be >= 2 && be <= 98);
    if (netDung >= 45) assert.ok(tamLop(netDung, 0) - be >= 15, `netDung ${netDung}`);
  }
  assert.ok(LECH_BE_MAT < LECH_LOP[0]);
});

test('lopCuaY: nông / giữa / sâu', () => {
  assert.equal(lopCuaY(0.2), 0);
  assert.equal(lopCuaY(0), 1);
  assert.equal(lopCuaY(-0.3), 2);
});

test('số kim theo bậc: Cao 150–300, Thấp ít hơn Vừa', () => {
  assert.ok(SO_KIM.cao >= 150 && SO_KIM.cao <= 300);
  assert.ok(SO_KIM.thap < SO_KIM.vua && SO_KIM.vua < SO_KIM.cao);
  assert.equal(soTheoBac(SO_KIM.cao, 'cao'), SO_KIM.cao);
  assert.equal(soTheoBac(SO_KIM.cao, 'thap'), SO_KIM.thap);
  assert.equal(soTheoBac(3, 'thap'), 1, 'còn ít nhất một khi có');
  assert.equal(soTheoBac(0, 'cao'), 0);
});

test('kim ba hướng: đúng 0/60/120° quanh trục c; không cờ thì một hướng', () => {
  for (const goc0 of [0, 0.4, 2.1]) {
    const gap = new Set<number>();
    for (let i = 0; i < 300; i++) {
      const g = gocKim(goc0, true, i / 300);
      gap.add(Math.round(((g - goc0) * 180) / Math.PI));
    }
    assert.deepEqual([...gap].sort((a, b) => a - b), [0, 60, 120]);
    assert.equal(gocKim(goc0, false, 0.9), goc0);
  }
  assert.equal(Math.round((gocKim(0, true, 0.999999) * 180) / Math.PI), 120);
});

test('bề rộng kim trên màn trong 1,5–3 px', () => {
  for (const bk of [0.1, 0.5, 0.75, 1, 1.4, 3, 8]) {
    const w = 2 * bk * heSoDayKim(bk);
    assert.ok(w >= KIM_PX[0] - 1e-9 && w <= KIM_PX[1] + 1e-9, `bk ${bk}: ${w}`);
  }
  assert.equal(heSoDayKim(0), 1);
});

const chuanHoa = (v: number[]) => { const l = Math.hypot(...v); return v.map((x) => x / l) as [number, number, number]; };

test('loé mặt phản xạ: đúng góc gương = 1, lệch xa = 0, hai mặt như nhau', () => {
  const L = chuanHoa([1, 0, 1]), V: [number, number, number] = [0, 0, 1];
  const N = chuanHoa([L[0] + V[0], L[1] + V[1], L[2] + V[2]]);
  assert.ok(Math.abs(phanXaMat(L, N, V) - 1) < 1e-9);
  assert.ok(Math.abs(phanXaMat(L, [-N[0], -N[1], -N[2]], V) - 1) < 1e-9, 'mặt sau cũng loé');
  assert.equal(phanXaMat(L, [0, 1, 0], V), 0);
});

test('tơ ba hướng loé ở 2–3 trong 4 góc xoay 0/45/90/135° (đèn bút trường tối, nhìn từ trên)', () => {
  // Hệ máy quay: V = +z; kim nằm trong mặt phẳng xy (song song mặt bàn), xoay đá = quay kim quanh z.
  const L = HUONG_DEN_BUT.toi, V = [0, 0, 1] as const;
  for (let g0 = 0; g0 < 180; g0 += 3) {
    let lan = 0;
    for (const yaw of [0, 45, 90, 135]) {
      let max = 0;
      for (const k of [0, 1, 2]) {
        const g = ((g0 + yaw) * Math.PI) / 180 + gocKim(0, true, k / 3 + 0.01);
        max = Math.max(max, loeKim([Math.cos(g), Math.sin(g), 0], L, V, MU_PHAN_XA_KIM));
      }
      if (max > 0.3) lan++;
    }
    assert.ok(lan >= 2 && lan <= 3, `goc0 ${g0}: ${lan}`);
  }
});

test('thị sai: lớp nông và lớp sâu dời ngược chiều, lớp giữa đứng yên, kẹp con trỏ', () => {
  assert.equal(thiSaiLop(0, 0, 1), 0);
  assert.ok(thiSaiLop(0.2, 0, 1) > 0 && thiSaiLop(-0.2, 0, 1) < 0);
  assert.equal(thiSaiLop(0.2, 0, 5), thiSaiLop(0.2, 0, 1));
});

test('trục c của mẫu: đơn vị, lệch 60–88° khỏi trục y, cố định theo hạt', () => {
  for (const hat of [1, 7, 12345, 0xffffffff]) {
    const c = trucCMau(hat);
    assert.ok(Math.abs(Math.hypot(...c) - 1) < 1e-9);
    const lech = (Math.acos(c[1]) * 180) / Math.PI;
    assert.ok(lech >= 60 - 1e-9 && lech <= 88 + 1e-9);
    assert.deepEqual(trucCMau(hat), c);
  }
});

test('hướng tách nhân đôi: vuông góc hướng nhìn; nhìn dọc trục c thì 0', () => {
  const out: number[] = [];
  assert.equal(huongTachNhanDoi([0, 1, 0], [0, 1, 0], out), 0);
  assert.deepEqual(out, [0, 0, 0]);
  const g = huongTachNhanDoi(chuanHoa([1, 1, 0]), [0, 1, 0], out);
  assert.ok(Math.abs(g - Math.PI / 4) < 1e-9);
  assert.ok(Math.abs(out[0] - 1) < 1e-9 && Math.abs(out[1]) < 1e-9);
  assert.ok(Math.abs(huongTachNhanDoi([1, 0, 0], [0, 1, 0], out) - Math.PI / 2) < 1e-9);
});

const lcg = (hat: number) => { let s = hat >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); };

test('đám tơ: đám đầu ở lớp giữa (nét ở núm 50), đám sau ở lớp nông/sâu, mật độ không theo số đám', () => {
  for (let hat = 1; hat <= 200; hat++) {
    for (const n of [2, 3, 4]) {
      const ds = bocCumKim(n, lcg(hat * 7 + n));
      assert.equal(ds.length, n);
      // Kim lệch y thêm ≤ 0,01 (vị trí) + ≤ 0,12 · 0,03 / 2 (nghiêng): đám đầu vẫn cả ở lớp giữa.
      assert.ok(Math.abs(ds[0].y) + 0.012 < NGUONG_LOP_Y, `hạt ${hat}: y ${ds[0].y}`);
      for (const c of ds.slice(1)) assert.notEqual(lopCuaY(c.y), 1, `hạt ${hat}: đám phụ rơi vào lớp giữa`);
      if (n >= 3) assert.ok(ds.some((c) => c.y > 0) && ds.some((c) => c.y < 0), 'có cả nông lẫn sâu');
      const dt = ds.reduce((a, c) => a + Math.PI * c.r * c.r, 0);
      assert.ok(Math.abs(dt - CUM_KIM.dienTich) / CUM_KIM.dienTich < 0.3, `diện tích ${dt}`);
      for (const c of ds) {
        assert.ok(Math.hypot(c.x, c.z) + c.r < 0.75, 'đám nằm trong đá');
        assert.ok([c.x, c.y, c.z, c.r].every(Number.isFinite));
      }
      // Khoảng cách trung bình giữa kim (diện tích / tổng chiều dài) ≥ 0,03 đơn vị: không chập thành đám sáng.
      assert.ok(dt / (SO_KIM.cao * 0.08) >= 0.03);
    }
  }
});

test('kim trong RT ¼: độ hiện bù bề rộng phình (năng lượng như kim nét), trong (0, 1], chặn NaN', () => {
  for (const bk of [0.1, 0.3, 0.5, 1, 2, 6]) {
    const k = heSoHienKimRt(bk, TI_LE_RT_NHOE);
    assert.ok(k > 0 && k <= 1, `bk ${bk}: ${k}`);
    const rongNet = 2 * bk * heSoDayKim(bk); // px màn
    const rongRt = (2 * bk * TI_LE_RT_NHOE * heSoDayKim(bk * TI_LE_RT_NHOE)) / TI_LE_RT_NHOE; // px màn
    if (k > 0.05) assert.ok(Math.abs(rongRt * k - rongNet) < 1e-9, `bk ${bk}`);
  }
  assert.ok(heSoHienKimRt(0.3, TI_LE_RT_NHOE) <= 0.3, 'kim 1,5 px màn → RT 6 px: còn ≤ 30% độ hiện');
  for (const x of [0, -1, Number.NaN, Infinity]) assert.equal(heSoHienKimRt(x, TI_LE_RT_NHOE), 1);
  assert.equal(heSoHienKimRt(0.3, 1), 1);
  assert.equal(heSoHienKimRt(0.3, Number.NaN), 1);
});

test('khungBaoThe: hộp lớn giữ nguyên; lăng trụ nằm ngang co theo trục; vùng rải luôn trong khối', async () => {
  const { khungBaoThe, VUNG_RAI } = await import('./lop-bao-the.ts');
  // Hộp (12 tam giác) tâm c, nửa cạnh e.
  const hop = (e: [number, number, number], c: [number, number, number] = [0, 0, 0]) => {
    const v: number[] = [];
    for (let i = 0; i < 8; i++) v.push(c[0] + (i & 1 ? e[0] : -e[0]), c[1] + (i & 2 ? e[1] : -e[1]), c[2] + (i & 4 ? e[2] : -e[2]));
    const f = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3];
    return { v, f };
  };
  const trong = (k: ReturnType<typeof khungBaoThe>, e: number[], c = [0, 0, 0]) =>
    VUNG_RAI.r * k.sX + Math.abs(k.x - c[0]!) <= e[0]! && VUNG_RAI.r * k.sZ + Math.abs(k.z - c[2]!) <= e[2]! &&
    VUNG_RAI.y * k.sY + Math.abs(k.y - c[1]!) <= e[1]!;
  const lon = hop([1.2, 0.9, 1.2]);
  assert.deepEqual(khungBaoThe(lon.v, lon.f), { sX: 1, sY: 1, sZ: 1, x: 0, y: 0, z: 0 });
  const nam = hop([1, 0.3, 0.3]);
  const kn = khungBaoThe(nam.v, nam.f);
  assert.ok(kn.sX > kn.sZ && trong(kn, [1, 0.3, 0.3]), 'lăng trụ nằm ngang: co z nhiều hơn x');
  const cab = hop([1, 0.275, 1], [0, 0.275, 0]);
  const kc = khungBaoThe(cab.v, cab.f);
  assert.ok(Math.abs(kc.y - 0.275) < 1e-9 && trong(kc, [1, 0.275, 1], [0, 0.275, 0]), 'cabochon: dời lên giữa khối');
  assert.deepEqual(khungBaoThe([NaN, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]), { sX: 1, sY: 1, sZ: 1, x: 0, y: 0, z: 0 });
});

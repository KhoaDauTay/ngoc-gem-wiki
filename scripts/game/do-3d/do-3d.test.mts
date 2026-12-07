// Test của chính bộ đo A10: ΔE2000 đúng bảng mẫu Sharma 2005, đáp án mẫu đọc bài đúng các ca khó đã gặp.
// Chạy: node --test scripts/game/do-3d/do-3d.test.mts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deltaE2000, hexSangLab, deltaEHex } from './mau.mts';
import { coKhongPhuDinh, docQuangTinh, kyVong, lopUv, soTanSac, tachBai, coKim } from './doc-bai.mts';

test('ΔE2000 khớp dữ liệu kiểm của Sharma, Wu, Dalal (2005)', () => {
  // [L1, a1, b1, L2, a2, b2, ΔE00] — các cặp 1, 7, 13, 17, 19, 25, 34 của bảng 1.
  const mau: number[][] = [
    [50, 2.6772, -79.7751, 50, 0, -82.7485, 2.0425],
    [50, 0, 0, 50, -1, 2, 2.3669],
    [50, 2.49, -0.001, 50, -2.49, 0.0011, 7.2195],
    [50, 2.5, 0, 73, 25, -18, 27.1492],
    [50, 2.5, 0, 50, 3.1736, 0.5854, 1.0],
    [60.2574, -34.0099, 36.2677, 60.4626, -34.1751, 39.4387, 1.2644],
    [2.0776, 0.0795, -1.135, 0.9033, -0.0636, -0.5514, 0.9082],
  ];
  for (const [L1, a1, b1, L2, a2, b2, d] of mau) {
    assert.ok(Math.abs(deltaE2000({ L: L1!, a: a1!, b: b1! }, { L: L2!, a: a2!, b: b2! }) - d!) < 1e-4, `cặp ${L1},${a1},${b1}`);
  }
});

test('sRGB → Lab: trắng L 100, đen L 0, cùng màu ΔE 0', () => {
  assert.ok(Math.abs(hexSangLab('#ffffff').L - 100) < 0.01);
  assert.ok(Math.abs(hexSangLab('#000000').L) < 1e-9);
  assert.equal(deltaEHex('#9b111e', '#9b111e'), 0);
});

test('trong-trang.js: bản ΔE2000 chép tay khớp mau.mts', async () => {
  const { readFileSync } = await import('node:fs');
  const g = globalThis as any;
  g.window = { requestAnimationFrame: () => 0 };
  g.document = { querySelectorAll: () => [] };
  new Function(readFileSync(new URL('./trong-trang.js', import.meta.url), 'utf8'))();
  const ds = ['#9b111e', '#50c878', '#3f51b5', '#ffe14d', '#e9efff', '#2b3a46', '#808080'];
  for (const a of ds) for (const b of ds) assert.ok(Math.abs(g.window.__do3d.deltaE(a, b) - deltaEHex(a, b)) < 1e-9, `${a} ${b}`);
  assert.equal(g.window.__do3d.batDau(), 'chưa thấy canvas WebGL (bàn chưa mở?)');
  delete g.window; delete g.document;
});

test('phủ định trong cùng mệnh đề; ngoặc là mệnh đề riêng', () => {
  assert.equal(coKhongPhuDinh('Spinel đẳng hướng nên cạnh giác không hiện đôi.', /hiện đôi/u), false);
  assert.equal(coKhongPhuDinh('Cạnh giác phía sau hiện đôi rõ.', /hiện đôi/u), true);
  assert.equal(coKhongPhuDinh('Không (có thể có lưỡng chiết bất thường)', /bất thường/u), true);
});

test('bao thể kim: không tính "kim cương", "kim loại"', () => {
  assert.equal(coKim('Bao thể kim cương nhỏ, ánh kim loại'), false);
  assert.equal(coKim('Tơ rutil mảnh đan nhau'), true);
  assert.equal(coKim('Kim đen; tấm ilmenit'), true);
});

test('quang tính: mệnh đề đầu, dấu chỉ khi ghi', () => {
  assert.deepEqual(docQuangTinh('Đơn trục dương; loại metamict đẳng hướng'), { truc: 'don-truc', dau: '+' });
  assert.deepEqual(docQuangTinh('Lưỡng trục'), { truc: 'luong-truc', dau: null });
  assert.deepEqual(docQuangTinh('Đẳng hướng (đơn chiết); có thể có lưỡng chiết dị thường do ứng suất'), { truc: 'dang-huong', dau: null });
});

test('UV và tán sắc', () => {
  assert.equal(lopUv('Trơ'), 'tro');
  assert.equal(lopUv('Vàng mù tạt đến vàng cam'), 'co');
  assert.equal(lopUv('Thường trơ; có viên phát quang vàng yếu'), 'ca-hai');
  assert.equal(soTanSac('0,039'), 0.039);
  assert.equal(soTanSac('Thấp'), null);
});

test('đáp án mẫu trên một bài giả lập: ADR chỉ ở đá đẳng hướng, deNham không tính', () => {
  const goc = [
    '---', 'ten: Thử', 'thongSo:', '  heTinhThe: Lập phương', 'deNham:',
    "- ten: Zircon\n  cachPhanBiet: 'Zircon cạnh giác phía sau hiện đôi rõ.'", '---',
    'Mở bài.', '## Nhận biết & kiểm định', '| Thông số | Giá trị |', '|---|---|',
    '| Lưỡng chiết | Không (có thể có lưỡng chiết bất thường) |', '| Đa sắc | Không |',
    '| Phát quang | Đỏ mạnh dưới sóng dài; trơ dưới sóng ngắn |', '| Tán sắc | 0,020 |', '## Nguồn gốc', 'Hết.',
  ].join('\n');
  const k = kyVong(tachBai('thu', goc));
  assert.equal(k.adr, true);
  assert.equal(k.nhanDoiRong, false, 'câu hiện đôi nằm ở deNham (đá khác)');
  assert.equal(k.daSac, false);
  assert.equal(k.uvDai, 'co');
  assert.equal(k.uvNgan, 'tro');
  assert.equal(k.tanSac, 0.02);
  assert.equal(k.quangTinh.truc, 'dang-huong');
  assert.equal(k.quangTinh.tu, 'he-tinh-the');
});

// ---------- Đợt 3: chấm số đo trình duyệt, so mốc ----------
test('anh-moc chamKetQua: kính phân cực, RT Vừa, GPU thêm, giảm chuyển động', async () => {
  const { chamKetQua } = await import('./anh-moc.mts');
  const doan = (ten: string, o: Record<string, unknown> = {}) => ({
    ten, khung: { n: 0, trungVi: null, p95: null, max: null, tren50: 0 }, ve: { khung: 0, drawToiDa: 0, drawTb: 0, tamGiacToiDa: 0 },
    loaf: [], programMoi: 0, heap: null, ...o,
  });
  const vung = (choi: number, hex = '#808080') => ({ choi, hex });
  const kq = {
    canh: {
      'hong-ngoc/vua/phan-cuc': {
        ketQua: { doan: [
          doan('truoc-phan-cuc', { hn: { gpuTrungVi: 3, gpuP95: 3, rtToiDa: 0, programs: 10 } }),
          doan('phan-cuc', { hn: { gpuTrungVi: 5, gpuP95: 5, rtToiDa: 2, programs: 10 } }),
        ] },
        chup: {
          'goc-tat': { vung: { da: vung(0.01), truong: vung(0.01) } },
          'goc-45': { vung: { da: vung(0.4), truong: vung(0.01) } },
          'song-song-45': { vung: { da: vung(0.5), truong: vung(0.6) } },
        },
      },
      'kim-cuong/vua/giam-chuyen-dong': { chup: { cuoi: { vung: { tam: vung(0.3, '#9b111e') } }, 'cuoi-giam': { vung: { tam: vung(0.3, '#9b111e') } } } },
    },
  };
  const ds = chamKetQua(kq as any);
  const tim = (s: string) => ds.find((d) => d.id.includes(s));
  assert.equal(tim('[trường]')?.ok, true);
  assert.equal(tim('[góc tắt]')?.ok, true);
  assert.equal(tim('[xoay 90°]')?.ok, true);
  assert.equal(tim('[thấy viên đá]')?.ok, true);
  assert.equal(ds.find((d) => d.chu.startsWith('GPU thêm'))?.ok, false, 'phân cực Vừa thêm 2 ms > 1,5');
  assert.equal(ds.find((d) => d.id.endsWith('[phan-cuc]') && d.chu.startsWith('RT mỗi khung'))?.ok, false, 'phân cực không có RT riêng: 2 > 1');
  assert.equal(tim('giảm chuyển động, tam')?.ok, true);
  // Mảng phẳng (đá = trường) thì trượt "thấy viên đá".
  kq.canh['hong-ngoc/vua/phan-cuc'].chup['goc-45'].vung.truong = vung(0.4);
  assert.equal(chamKetQua(kq as any).find((d) => d.id.includes('[thấy viên đá]'))?.ok, false);
});

test('so-moc: đổi trạng thái tiêu chí, hằng số hết/mới, lỗi dữ liệu', async () => {
  const { soTieuChi, soHangSo, soDuLieu } = await import('./so-moc.mts');
  const a = { dem: { dat: 1, truot: 1, 'chua-co': 0 }, ket: [{ nhom: 'x', ten: 'a', trangThai: 'truot' as const }, { nhom: 'x', ten: 'b', trangThai: 'dat' as const }] };
  const b = { dem: { dat: 2, truot: 0, 'chua-co': 0 }, ket: [{ nhom: 'x', ten: 'a', trangThai: 'dat' as const }, { nhom: 'x', ten: 'b', trangThai: 'dat' as const }] };
  assert.ok(soTieuChi(a, b).some((d) => d.includes('trượt → đạt: x · a')));
  const h = soHangSo({ tong: 2, chuaDuyet: [{ file: 'f', loai: 'l', doan: 'cu' }] }, { tong: 2, chuaDuyet: [{ file: 'f', loai: 'l', doan: 'moi' }] });
  assert.ok(h.some((d) => d.includes('hết') && d.includes('cu')) && h.some((d) => d.includes('mới') && d.includes('moi')));
  const dl = soDuLieu({ doPhu: {}, loi: [{ muc: 'adr', slug: 'x', chu: '' }], canhBao: [] }, { doPhu: {}, loi: [], canhBao: [] });
  assert.ok(dl.some((d) => d.includes('hết lỗi [adr] x')));
});

test('quet-hang-so: cho-phep.json đọc được, mục nào cũng có lý do', async () => {
  const { readFileSync } = await import('node:fs');
  const ds = JSON.parse(readFileSync(new URL('./cho-phep.json', import.meta.url), 'utf8'));
  for (const p of ds) assert.ok(p.file && p.doan && p.loai && p.lyDo && p.lyDo.length > 10, JSON.stringify(p));
});

// ---------- v7 3D-5, 3D-6: ma trận hiện tượng, số đo trên lưới điểm ảnh ----------
/** Lưới n × n giả, f(x, y) với x, y ∈ [−0,5, 0,5] (tâm ô) trả độ chói; sac(x, y) trả sắc độ (null: xám). */
function luoiGia(n: number, f: (x: number, y: number) => number, sac: (x: number, y: number) => number | null = () => null) {
  const choi: number[] = [], s: (number | null)[] = [], bao: number[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n - 0.5, y = (j + 0.5) / n - 0.5;
    choi.push(f(x, y));
    const h = sac(x, y);
    s.push(h);
    bao.push(h == null ? 0 : 0.6);
  }
  return { nx: n, ny: n, cw: 10, ch: 10, choi, sac: s, bao };
}
/** Dải sáng thẳng qua điểm (x0, 0), nghiêng goc độ so với trục dọc, nửa bề dày w. */
const daiGia = (x0: number, goc = 0, w = 0.03) => (x: number, y: number) => {
  const a = (goc * Math.PI) / 180;
  return Math.abs((x - x0) * Math.cos(a) - y * Math.sin(a)) <= w ? 0.6 : 0.1;
};

test('v7 maTran: ≥ 75 cảnh, mã không trùng, đủ 5 hiện tượng × Kho/bàn × Vừa/Thấp, 3 đá thô, 4 cảnh 375', async () => {
  const { maTran, HIEN_TUONG, DA_THO } = await import('./anh-moc.mts');
  const ds = maTran();
  assert.ok(ds.length >= 75, `${ds.length} cảnh`);
  assert.equal(new Set(ds.map((c) => c.id)).size, ds.length);
  for (const h of HIEN_TUONG) for (const noi of ['kho', 'ban']) for (const bac of ['vua', 'thap']) {
    assert.ok(ds.some((c) => c.id === `${h.da}/${bac}/ht-${noi}`), `${h.da} ${noi} ${bac}`);
  }
  for (const da of DA_THO) assert.ok(ds.some((c) => c.id === `${da}/vua/tho-lup` && c.url.includes('hinh=tho') && c.url.includes('dc=kinh-lup')));
  assert.equal(ds.filter((c) => c.id.split('/')[2]!.startsWith('375-')).length, 4);
  assert.ok(ds.some((c) => c.id === 'opal/cao/kinh-lup-den-but'), 'kính lúp bậc Cao');
});

test('v7 doDai, doiDai: dải hẹp đo đúng bề rộng, đỉnh / trung vị, độ dời theo phương vuông góc', async () => {
  const { doDai, doiDai } = await import('./anh-moc.mts');
  const a = luoiGia(32, daiGia(0)), b = luoiGia(32, daiGia(0.15));
  const d = doDai(a)!;
  assert.ok(d.rong > 0.04 && d.rong <= 0.15, `rộng ${d.rong}`);
  assert.ok(d.tiSoDinh >= 1.6, `${d.tiSoDinh}`);
  assert.ok(Math.abs(Math.abs(d.huong[1]) - 1) < 0.05, 'dải dọc');
  assert.ok(Math.abs(doiDai(a, b) - 0.15) < 0.04, `dời ${doiDai(a, b)}`);
  // Dải nghiêng 30°: vẫn đo bề dày theo phương vuông góc.
  assert.ok(doDai(luoiGia(32, daiGia(0, 30)))!.rong <= 0.15);
  // Vòm sáng đều (không có dải): đỉnh / trung vị ≈ 1.
  assert.ok(doDai(luoiGia(32, () => 0.3))!.tiSoDinh < 1.01);
  // Dải rộng (nửa bề dày 0,2): trượt bề rộng.
  assert.ok(doDai(luoiGia(32, daiGia(0, 0, 0.2)))!.rong > 0.15);
});

test('v7 soDinhVong: một dải qua tâm 2 đỉnh, sao ba dải 6 đỉnh, vòm đều 0', async () => {
  const { soDinhVong } = await import('./anh-moc.mts');
  assert.equal(soDinhVong(luoiGia(48, daiGia(0, 10))), 2);
  const sao = (x: number, y: number) => Math.max(daiGia(0, 5)(x, y), daiGia(0, 65)(x, y), daiGia(0, 125)(x, y));
  assert.equal(soDinhVong(luoiGia(48, sao)), 6);
  assert.equal(soDinhVong(luoiGia(48, () => 0.2)), 0);
});

test('v7 phanODoiSac, phanODoiLoe, lechChuanChoi, khoangSac', async () => {
  const { phanODoiSac, phanODoiLoe, lechChuanChoi, khoangSac, sacHex } = await import('./anh-moc.mts');
  assert.equal(khoangSac([350, 20]), 30, 'qua 0°');
  assert.equal(khoangSac([0, 120, 240]), 240);
  const doi = (x: number) => x < -0.1; // khoảng 40% bề ngang
  const a = luoiGia(32, () => 0.2, () => 30), b = luoiGia(32, () => 0.2, (x) => (doi(x) ? 120 : 40));
  const f = phanODoiSac([a, b]);
  assert.ok(f > 0.3 && f < 0.5, `${f}`);
  assert.equal(phanODoiSac([a, luoiGia(32, () => 0.2, () => 70)]), 0, 'đổi 40° chưa đủ 60°');
  // Ô xám (bao thấp) không tính sắc độ.
  assert.equal(phanODoiSac([a, { ...b, bao: b.bao.map(() => 0.05) }]), 0);
  const loeA = luoiGia(32, (x) => (doi(x) ? 0.9 : 0.2)), loeB = luoiGia(32, (x) => (x > 0.2 ? 0.9 : 0.2));
  const g = phanODoiLoe([loeA, loeB]);
  assert.ok(g > 0.4, `${g}`);
  assert.equal(phanODoiLoe([loeA, loeA]), 0);
  assert.ok(Math.abs(lechChuanChoi({ nx: 1, ny: 4, choi: [0.1, 0.2, 0.1, 0.2], sac: [] }) - 0.05) < 1e-12);
  assert.ok(Math.abs(sacHex('#00ff00')! - 120) < 1e-9);
  assert.equal(sacHex('#808080'), null);
});

test('v7 chamKetQua: mắt mèo, đổi màu ở Kho, đá thô, 375, đèn bút, HUD khớp __do3d', async () => {
  const { chamKetQua } = await import('./anh-moc.mts');
  const doan = (ten: string, o: Record<string, unknown> = {}) => ({
    ten, khung: { n: 0, trungVi: null, p95: null, max: null, tren50: 0 }, ve: { khung: 0, drawToiDa: 0, drawTb: 0, tamGiacToiDa: 0 },
    loaf: [], programMoi: 0, heap: null, ...o,
  });
  const vung = (choi: number, hex = '#808080', deltaE?: number) => ({ choi, hex, ...(deltaE == null ? {} : { deltaE }) });
  const kq = {
    canh: {
      'chrysoberyl-mat-meo/vua/ht-ban': {
        ketQua: { doan: [doan('xoay', { hnMoi: 1, programMoi: 0 })] },
        chup: {
          'xoay-0': { vung: { tam: vung(0.3, '#c8a040', 30) }, luoi: { da: luoiGia(32, daiGia(0)) } },
          'xoay-20': { vung: { tam: vung(0.3) }, luoi: { da: luoiGia(32, daiGia(0.15)) } },
        },
      },
      'alexandrite/vua/ht-kho': {
        chup: {
          'den-ngay': { vung: { tam: vung(0.2, '#2e8b57', 6) } },
          'den-vang': { vung: { tam: vung(0.2, '#8b2e5a', 9) } },
        },
      },
      'thach-anh-tim/vua/tho-lup': {
        chup: { lup: { vung: { 'dau-vo': vung(0.2), 'mat-tinh-the': vung(0.3) }, luoi: { mat: { nx: 1, ny: 4, choi: [0.1, 0.2, 0.1, 0.2], sac: [] } } } },
      },
      'hong-ngoc/vua/375-nghi': {
        ketQua: { doan: [doan('qua-6-dung-cu', { hnMoi: 0 })], hn: { msChuanBi: 300, msChuanBiNen: 2000, msToiKhungDau: 640, khungDaiChuanBi: 0, programsMoi: 0 } },
      },
      'opal/vua/kinh-lup-den-but': {
        chup: {
          'den-but-toi': { vung: {}, luoi: { da: luoiGia(32, (x) => (x < -0.2 ? 0.9 : 0.2)) } },
          'den-but-sang': { vung: {}, luoi: { da: luoiGia(32, (x) => (x > 0.2 ? 0.9 : 0.2)) } },
        },
      },
    },
  };
  const ds = chamKetQua(kq as any);
  const tim = (s: string) => ds.filter((d) => d.id.includes(s));
  assert.equal(tim('[mắt mèo: bề rộng dải]')[0]?.ok, true);
  assert.equal(tim('[mắt mèo: xoay 20°]')[0]?.ok, true);
  assert.equal(tim('[mắt mèo: đỉnh / trung vị]')[0]?.ok, true);
  assert.ok(!ds.some((d) => d.id.includes('ht-ban [xoay-0]') && d.chu.startsWith('ΔE2000 tâm')), 'cảnh hiện tượng không chấm ΔE ≤ 5 chung');
  assert.equal(tim('ht-ban [xoay] [HUD khớp __do3d]')[0]?.ok, false, 'HUD +1, __do3d 0');
  assert.equal(tim('[đổi màu: sắc độ]')[0]?.ok, true);
  assert.equal(tim('[đổi màu: đèn vàng so màu bài]')[0]?.ok, false, 'ΔE 9 > 8');
  assert.equal(tim('[đá thô: vân dọc trục c]')[0]?.ok, true);
  assert.equal(tim('[đá thô: đầu vỡ]')[0]?.ok, true);
  assert.equal(tim('[chuẩn bị tới khung đầu]')[0]?.ok, false, '640 > 600');
  assert.equal(tim('[khung chặn > 100 ms lúc chuẩn bị]')[0]?.ok, true);
  assert.equal(tim('375-nghi [qua-6-dung-cu] [HUD khớp __do3d]')[0]?.ok, true);
  assert.equal(tim('[đèn bút đổi loé]')[0]?.ok, true);
});

test('v7 trong-trang.js: linkProgram lúc chuẩn bị (cờ __chuanBi3d) không tính là chương trình mới', async () => {
  const { readFileSync } = await import('node:fs');
  const g = globalThis as any;
  let link = 0;
  const gl: any = { TRIANGLES: 4, linkProgram: () => { link++; }, drawElements() {}, drawArrays() {} };
  const canvas: any = { width: 10, height: 10, getContext: () => gl };
  g.window = { requestAnimationFrame: () => 0 };
  g.document = { querySelectorAll: () => [canvas], visibilityState: 'visible' };
  const cu = { dpr: g.devicePixelRatio, loc: g.location, w: g.innerWidth, h: g.innerHeight };
  Object.assign(g, { devicePixelRatio: 1, location: { search: '' }, innerWidth: 375, innerHeight: 812 });
  try {
    new Function(readFileSync(new URL('./trong-trang.js', import.meta.url), 'utf8'))();
    assert.equal(g.window.__do3d.batDau(), 'đã gắn');
    gl.linkProgram({});
    g.__chuanBi3d = 1;
    gl.linkProgram({});
    gl.linkProgram({});
    g.__chuanBi3d = 0;
    const d = g.window.__do3d.ketQua().doan[0];
    assert.equal(d.programMoi, 1);
    assert.equal(d.programChuanBi, 2);
    assert.equal(link, 3, 'vẫn gọi hàm gốc');
  } finally {
    delete g.window; delete g.document; delete g.__chuanBi3d;
    Object.assign(g, { devicePixelRatio: cu.dpr, location: cu.loc, innerWidth: cu.w, innerHeight: cu.h });
  }
});

// ---------- v8 3D-1, 3D-6: mốc pixel hiện tượng v7, so với mốc, kính lúp Xưởng đổi trường ----------
test('v8 canhMocV7: ≥ 24 cảnh, có kính lúp sapphire bậc Cao, opal đổi trường ở Xưởng, cảnh hiện tượng và đá thô', async () => {
  const { canhMocV7, HIEN_TUONG, DA_THO } = await import('./anh-moc.mts');
  const ds = canhMocV7();
  const id = new Set(ds.map((c) => c.id));
  assert.ok(ds.length >= 24, `${ds.length} cảnh`);
  assert.ok(id.has('sapphire/cao/xuong-kinh-lup'), 'kính lúp sapphire bậc Cao');
  assert.ok(id.has('opal/vua/xuong-kinh-lup-den-but') && id.has('opal/cao/xuong-kinh-lup-den-but'));
  for (const h of HIEN_TUONG) for (const noi of ['kho', 'ban']) for (const bac of ['vua', 'thap']) assert.ok(id.has(`${h.da}/${bac}/ht-${noi}`));
  for (const da of DA_THO) assert.ok(id.has(`${da}/vua/tho-lup`));
  assert.ok(!id.has('hong-ngoc/cao/nghi'), 'không gồm ảnh mốc màu của A10');
});

test('v8 chamKetQua: opal ở kính lúp Xưởng, đổi trường chấm theo sắc độ, loé chỉ in', async () => {
  const { chamKetQua } = await import('./anh-moc.mts');
  const toi = luoiGia(32, () => 0.3, (x) => (x < 0 ? 30 : 200)), sang = luoiGia(32, () => 0.3, () => 200);
  const ds = chamKetQua({ canh: { 'opal/vua/xuong-kinh-lup-den-but': { chup: { 'truong-toi': { vung: {}, luoi: { da: toi } }, 'truong-sang': { vung: {}, luoi: { da: sang } } } } } } as any);
  const sac = ds.find((d) => d.id.endsWith('[đổi trường: sắc độ]'));
  assert.equal(sac?.ok, true, sac?.chu);
  assert.equal(ds.find((d) => d.id.endsWith('[đổi trường: loé]'))?.ok, null);
  const khong = chamKetQua({ canh: { 'opal/vua/xuong-kinh-lup-den-but': { chup: { 'truong-toi': { vung: {}, luoi: { da: sang } }, 'truong-sang': { vung: {}, luoi: { da: sang } } } } } } as any);
  assert.equal(khong.find((d) => d.id.endsWith('[đổi trường: sắc độ]'))?.ok, false);
});

test('v8 rutGonMoc bỏ ảnh, giữ lưới; soHienTuong bắt trượt mới, hết trượt, cảnh chưa đo lại', async () => {
  const { rutGonMoc } = await import('./anh-moc.mts');
  const { soHienTuong } = await import('./so-moc.mts');
  const meo = (x0: number, w = 0.03) => ({
    'xoay-0': { vung: { tam: { choi: 0.3, hex: '#c8a040' } }, luoi: { da: luoiGia(32, daiGia(0, 0, w)) }, anh: 'data:image/webp;base64,AAAA' },
    'xoay-20': { vung: { tam: { choi: 0.3, hex: '#c8a040' } }, luoi: { da: luoiGia(32, daiGia(x0, 0, w)) } },
  });
  const moc = rutGonMoc({ canh: { 'chrysoberyl-mat-meo/vua/ht-ban': { chup: meo(0.15) }, 'opal/vua/ht-kho': { chup: {} } } } as any, { ghiChu: 'thử' });
  assert.equal(moc.soCanh, 2);
  assert.ok(!JSON.stringify(moc).includes('base64'), 'không giữ ảnh');
  assert.ok(moc.canh['chrysoberyl-mat-meo/vua/ht-ban']!.chup!['xoay-0']!.luoi!.da, 'giữ lưới');
  assert.ok(moc.cham.some((d) => d.id.includes('[mắt mèo: bề rộng dải]') && d.ok === true));
  // Lần sau: dải rộng gấp mấy lần (lỗi kiểu v5) → trượt mới ở bề rộng; opal chưa đo lại.
  const sau = { canh: { 'chrysoberyl-mat-meo/vua/ht-ban': { chup: meo(0.15, 0.2) } } };
  const r = soHienTuong(moc as any, sau as any);
  assert.ok(r.truotMoi >= 1, r.dong.join('\n'));
  assert.ok(r.dong.some((d) => d.includes('TRƯỢT MỚI') && d.includes('bề rộng dải')));
  assert.ok(r.dong[0]!.includes('chưa đo lại 1'));
  // Cùng số: không trượt mới, ngược lại thì "hết trượt".
  assert.equal(soHienTuong(moc as any, { canh: { 'chrysoberyl-mat-meo/vua/ht-ban': { chup: meo(0.15) } } } as any).truotMoi, 0);
  const nguoc = soHienTuong(rutGonMoc(sau as any) as any, { canh: { 'chrysoberyl-mat-meo/vua/ht-ban': { chup: meo(0.15) } } } as any);
  assert.equal(nguoc.truotMoi, 0);
  assert.ok(nguoc.dong.some((d) => d.includes('hết trượt')));
});

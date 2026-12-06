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

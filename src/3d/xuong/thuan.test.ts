// Thử phần thuần của sân khấu Xưởng: node --test src/3d/xuong/thuan.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buocThang, cachNhanDoiLup, cauNhanDoi, coNhanDoiCanh, doTachCanhLup, NGUONG_THAY_NHAN_DOI, cuaSoToanThang, gocTrucLuongSac, huongDenButXuong, LECH_BANG_MAU, cachVuaKhung, chietSuatVe, daSac3D, kepQuyDao, phanCuc3D, quangTinh3D, thongSoTuDa, tienToi, viTriMay, type DaSanKhau } from './thuan.ts';
import { DE_DICH, deltaE76Hex } from '../hieu-ung/cong-thuc.ts';

const so = (min: number, max = min) => ({ goc: `${min}`, min, max, doan: [{ min, max }], co: [], ghiChu: [] });
const da = (them: Partial<DaSanKhau> = {}): DaSanKhau => ({
  slug: 'thu', mau: '#c62828', kieu: 'tron',
  thongSo: { doCung: so(9), chietSuat: so(1.762, 1.77), tyTrong: so(4), heTinhThe: 'Ba phương' },
  ...them,
});

test('chiết suất vẽ = mép thấp đoạn đầu; thiếu thì null', () => {
  assert.equal(chietSuatVe(da()), 1.762);
  assert.equal(chietSuatVe(da({ thongSo: { doCung: null, chietSuat: null, tyTrong: null } })), null);
});

test('quang tính: suy từ hệ tinh thể khi bài không ghi, không đoán dấu', () => {
  assert.deepEqual(quangTinh3D(da()), { loai: 'don-truc', dau: null, suy: true });
  assert.deepEqual(quangTinh3D(da({ quangTinh: { loai: 'don-truc', dau: 'am' } })), { loai: 'don-truc', dau: '-', suy: false });
  assert.equal(quangTinh3D(da({ thongSo: { doCung: null, chietSuat: null, tyTrong: null } })), null);
});

test('đa sắc chỉ khi bài tách được màu', () => {
  const kd = (daSacMau: unknown) => ({ kiemDinh: { luongChiet: null, daSac: null, phatQuang: null, catKhai: null, baoThe: [], daSacMau } }) as Partial<DaSanKhau>;
  assert.equal(daSac3D(da()), null);
  assert.equal(daSac3D(da(kd({ mau: [], baMau: false, cuong: null, tuBai: false }))), null);
  const ds = daSac3D(da(kd({ mau: [{ chu: 'đỏ', ten: 'đỏ', hex: '#c62828' }, { chu: 'cam', ten: 'cam', hex: '#e8792b' }], baMau: false, cuong: null, tuBai: true })), 0.5);
  assert.deepEqual(ds?.mau, ['#c62828', '#e8792b']);
  assert.equal(ds?.tuongPhan, 1);
  assert.equal(ds?.phi, 0.5);
});

test('đa sắc: mức bài ghi quyết định độ khác màu (ΔE đích), không phải khoảng cách hai tên màu', () => {
  const kd = (cuong: number | null) => ({ kiemDinh: { luongChiet: null, daSac: null, phatQuang: null, catKhai: null, baoThe: [],
    daSacMau: { mau: [{ chu: 'lục', ten: 'lục', hex: '#3f8f3a' }, { chu: 'không màu', ten: 'không màu', hex: '#eeeeea' }], baMau: false, cuong, tuBai: true } } }) as Partial<DaSanKhau>;
  const yeu = daSac3D(da(kd(0.3)))!, manh = daSac3D(da(kd(0.8)))!;
  const dE = (m: readonly string[]) => deltaE76Hex(m[0]!, m[1]!);
  assert.ok(Math.abs(dE(yeu.mau) - DE_DICH.yeu) <= DE_DICH.yeu * 0.15, `yếu ${dE(yeu.mau)}`);
  assert.ok(Math.abs(dE(manh.mau) - DE_DICH.manh) <= DE_DICH.manh * 0.15, `mạnh ${dE(manh.mau)}`);
  assert.equal(yeu.tuongPhan, 1);
});

test('phân cực theo dangHuong', () => {
  assert.deepEqual(phanCuc3D(da({ dangHuong: 'di-huong' })), { diHuong: true });
  assert.deepEqual(phanCuc3D(da({ dangHuong: 'dang-huong' })), { diHuong: false });
  assert.deepEqual(phanCuc3D(da({ dangHuong: 'dang-huong', phanCucDiThuong: { yeu: false } })), { diHuong: false, diThuong: true });
  assert.deepEqual(phanCuc3D(da({ dangHuong: null })), { diHuong: null });
});

test('thongSoTuDa: nhân đôi chỉ khi có lưỡng chiết', () => {
  const ts = thongSoTuDa(da({ nhanDoi: true, tanSac: 0.018 }));
  assert.equal(ts.ior, 1.762);
  assert.equal(ts.tanSac, 0.018);
  assert.equal(ts.luongChiet, null);
  assert.equal(ts.nhanDoi, false);
  assert.equal(ts.tho, false);
  const ts2 = thongSoTuDa(da({ nhanDoi: true }), { luongChiet: 0.008, tho: true });
  assert.equal(ts2.nhanDoi, true);
  assert.equal(ts2.tho, true);
});

test('máy quay quỹ đạo', () => {
  const p = viTriMay({ nhin: [0, 1, 0], ngang: 0, cao: 0, cach: 5 });
  assert.deepEqual(p.map((x) => Math.round(x * 1e6) / 1e6), [0, 1, 5]);
  const q = kepQuyDao({ nhin: [0, 0, 0], ngang: 0, cao: 3, cach: 100 });
  assert.ok(q.cao < Math.PI / 2 && q.cach <= 14);
  assert.ok(cachVuaKhung(1, 32, 0.5) > cachVuaKhung(1, 32, 1.5)); // khung hẹp lùi xa hơn
  assert.equal(tienToi(0, 1, 0), 0);
  assert.ok(Math.abs(tienToi(0, 1, 10) - 1) < 1e-9);
});

test('lưỡng sắc: góc mở đầu không rơi vào điểm bằng màu, cố định theo đá', () => {
  for (const slug of ['andalusite', 'iolite', 'hong-ngoc', 'tanzanite', 'peridot', 'ngoc-luc-bao', 'a', '']) {
    const g = gocTrucLuongSac(slug);
    assert.equal(g, gocTrucLuongSac(slug));
    assert.ok(g >= 0 && g < 180 && g % 5 === 0);
    assert.ok(Math.abs((g % 90) - 45) >= LECH_BANG_MAU, `${slug} ${g}`);
  }
});

test('khúc xạ kế: toàn thang 1,35 → giới hạn, bước số đọc được', () => {
  assert.deepEqual(cuaSoToanThang(1.79).map((x) => Math.round(x * 1000) / 1000), [1.35, 1.81]);
  assert.deepEqual(buocThang(1.35, 1.81, 300), { so: 0.05, vach: 0.01 });
  assert.deepEqual(buocThang(1.68, 1.75, 300), { so: 0.01, vach: 0.005 });
  const r = buocThang(1.35, 1.81, 120); // điện thoại: thị kính nhỏ
  assert.ok(r.so * (120 / 0.46) >= 18 && r.vach <= r.so);
});

test('v8 3D-6: hướng đèn bút Xưởng đổi theo trường, vector đơn vị, quay theo máy quay, không NaN', () => {
  const dai = (v: number[]) => Math.hypot(v[0]!, v[1]!, v[2]!);
  const khong = [0, 0, 0, 1];
  // Máy quay quay 90° quanh trục đứng (y): [0, sin45°, 0, cos45°].
  const s = Math.SQRT1_2;
  const quay = [0, s, 0, s];
  for (const q of [khong, quay, [0.1, 0.7, -0.2, 0.68]]) {
    const toi = huongDenButXuong('toi', q), sang = huongDenButXuong('sang', q);
    for (const v of [toi, sang]) {
      assert.ok(v.every(Number.isFinite));
      assert.ok(Math.abs(dai(v) - 1) < 1e-9);
    }
    const dot = toi[0] * sang[0] + toi[1] * sang[1] + toi[2] * sang[2];
    assert.ok(dot < 0.9, `trường sáng/tối phải khác hướng (cos ${dot})`);
  }
  // Không quay: trường sáng chiếu dọc trục nhìn (hệ máy quay [0, 0, -1]).
  assert.deepEqual(huongDenButXuong('sang', khong).map((x) => +x.toFixed(9) + 0), [0, 0, -1]);
  // Quay 90° quanh y: -z của máy quay thành -x thế giới.
  const v = huongDenButXuong('sang', quay);
  assert.ok(Math.abs(v[0] + 1) < 1e-9 && Math.abs(v[1]) < 1e-9 && Math.abs(v[2]) < 1e-9);
  // Quaternion hỏng: vẫn ra vector đơn vị, không NaN.
  for (const q of [[0, 0, 0, 0], [Number.NaN, 0, 0, 1], [Infinity, 0, 0, 1]]) {
    const h = huongDenButXuong('toi', q);
    assert.ok(h.every(Number.isFinite) && Math.abs(dai(h) - 1) < 1e-9);
  }
});

test('K1: nhân đôi cạnh giác chỉ khi bài ghi, có số, dị hướng, có giác', () => {
  const qt = { loai: 'don-truc', dau: '+', suy: false } as const;
  const zircon = { nhanDoi: true, luongChiet: 0.059, quangTinh: qt, tho: false };
  assert.equal(coNhanDoiCanh(zircon, false), true);
  assert.equal(coNhanDoiCanh({ ...zircon, nhanDoi: false }, false), false, 'có số mà bài không ghi: không vẽ');
  assert.equal(coNhanDoiCanh({ ...zircon, luongChiet: null }, false), false, 'không có số: không bịa');
  assert.equal(coNhanDoiCanh({ ...zircon, luongChiet: 0 }, false), false);
  assert.equal(coNhanDoiCanh({ ...zircon, quangTinh: { loai: 'dang-huong', dau: null, suy: false } }, false), false, 'spinel, kim cương');
  assert.equal(coNhanDoiCanh({ ...zircon, tho: true }, false), false, 'đá thô');
  assert.equal(coNhanDoiCanh(zircon, true), false, 'cabochon');
  // Từ DaGame qua thongSoTuDa: spinel (đẳng hướng, không cờ) không bao giờ có.
  const spinel = thongSoTuDa(da({ slug: 'spinel', thongSo: { doCung: so(8), chietSuat: so(1.712), tyTrong: so(3.6), heTinhThe: 'Lập phương' } }));
  assert.equal(coNhanDoiCanh(spinel, false), false);
});

test('K1: cách hiện theo bậc', () => {
  assert.equal(cachNhanDoiLup(false, 'cao', true), null);
  assert.equal(cachNhanDoiLup(true, 'thap', true), 'chu');
  assert.equal(cachNhanDoiLup(true, 'vua', true), 'duong');
  assert.equal(cachNhanDoiLup(true, 'cao', true), 'bvh');
  assert.equal(cachNhanDoiLup(true, 'cao', false), 'duong', 'BVH chưa chạy hay đã hạ: vẽ đường như Vừa');
});

test('K1: độ tách theo hướng nhìn so với trục c', () => {
  const out: number[] = [];
  assert.equal(doTachCanhLup(0.059, [0, 1, 0], [0, 1, 0], out), 0, 'nhìn dọc trục c: chập');
  const ngang = doTachCanhLup(0.059, [1, 0, 0], [0, 1, 0], out);
  assert.ok(ngang >= NGUONG_THAY_NHAN_DOI, 'zircon nhìn vuông góc trục c: thấy đôi');
  assert.deepEqual(out.map((x) => Math.round(x)), [1, 0, 0]);
  assert.ok(doTachCanhLup(0.036, [1, 0, 0], [0, 1, 0]) < ngang, 'peridot tách ít hơn zircon');
  assert.equal(doTachCanhLup(null, [1, 0, 0], [0, 1, 0]), 0);
});

test('K1: câu kết quả chỉ nói "hiện đôi" khi hình đang cho thấy; bậc Thấp nói bằng chữ', () => {
  assert.equal(cauNhanDoi(null), null);
  assert.equal(cauNhanDoi({ cach: null, thay: false }), null, 'bài không ghi, đẳng hướng, cabochon: im');
  assert.equal(cauNhanDoi({ cach: 'duong', thay: false }), null, 'nhìn gần trục c: hai đường chập, không nói');
  assert.equal(cauNhanDoi({ cach: 'duong', thay: true }), 'cạnh sau hiện đôi');
  assert.match(cauNhanDoi({ cach: 'bvh', thay: true })!, /đứng yên/);
  assert.match(cauNhanDoi({ cach: 'chu', thay: false })!, /bậc Thấp/);
  for (const t of [{ cach: 'duong', thay: true }, { cach: 'chu', thay: false }] as const) assert.doesNotMatch(cauNhanDoi(t)!, /\d/, 'không in số');
});

test('dấu bề mặt: chỉ câu nói về bề mặt; câu ngọc trai ra ba dấu; vết nứt bên trong không thành vết xước', async () => {
  const { dauBeMat } = await import('./thuan.ts');
  const ngocTrai = [
    'Lớp xà cừ: xà cừ xếp thành nhiều lớp đồng tâm; ánh sáng phản xạ từ các lớp bên trong tạo độ ánh.',
    'Dấu trên bề mặt: vết mài mòn như chuỗi vết xước, chỗ dẹt, gờ gợn như nếp nhăn. Ít và nhỏ, giấu được ở lỗ khoan hay chân gắn thì ảnh hưởng ít.',
    'Xà cừ mỏng: thấy được nhân bên dưới lớp xà cừ, hoặc bề mặt xỉn như phấn, nghĩa là lớp xà cừ mỏng, kém ánh và kém bền.',
  ];
  assert.deepEqual(dauBeMat(ngocTrai).sort(), ['cho-det', 'gon', 'vet-xuoc']);
  assert.deepEqual(dauBeMat(['Vết xước bên trong vết nứt, gợn sóng']), []);
  assert.deepEqual(dauBeMat([]), []);
});

test('dấu bề mặt trên dữ liệu bản build: chỉ ngọc trai có, và bài ngọc trai đọc ra đủ ba dấu', async () => {
  const { existsSync, readFileSync } = await import('node:fs');
  const { dauBeMat } = await import('./thuan.ts');
  const tep = new URL('../../../.vercel/output/static/phong-kiem-dinh/du-lieu-ban.json', import.meta.url);
  if (!existsSync(tep)) return; // chưa build
  const dl = JSON.parse(readFileSync(tep, 'utf8')) as { da: { slug: string; kiemDinh?: { baoThe: string[] } }[] };
  const co = dl.da.filter((d) => dauBeMat(d.kiemDinh?.baoThe ?? []).length).map((d) => d.slug);
  assert.deepEqual(co, ['ngoc-trai']);
  const nt = dl.da.find((d) => d.slug === 'ngoc-trai')!;
  assert.deepEqual(dauBeMat(nt.kiemDinh!.baoThe).sort(), ['cho-det', 'gon', 'vet-xuoc']);
});

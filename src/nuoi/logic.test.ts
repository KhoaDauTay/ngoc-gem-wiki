import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import {
  buocDongHo, cacDatSan, chiaDatSan, chonKetQua, docT, trangThaiTai, trongCungVai, docThem, doLon, giaiDoanTai, khopNac, loiDatSan, nacBuoc, nacCo,
  nacCuaChat, nacKe, nacMacDinh, nacXoay, tenNacLo, vietThem,
  type ChatNuoi, type KetQuaNuoi, type Nac,
} from './logic.ts';

const CHAT: ChatNuoi[] = [
  { ma: 'al', ten: 'Nhôm', mau: '#ccc', macDinh: 'nhieu' },
  { ma: 'cr', ten: 'Crom', mau: '#0a0', macDinh: 'it' },
  { ma: 'mg', ten: 'Magie', mau: '#eee', macDinh: 'khong' },
];

test('khopNac: "có" nhận chút ít và nhiều', () => {
  assert.equal(khopNac('co', 'it'), true);
  assert.equal(khopNac('co', 'nhieu'), true);
  assert.equal(khopNac('co', 'khong'), false);
  assert.equal(khopNac('it', 'nhieu'), false);
});

test('nacKe xoay vòng ba nấc', () => {
  assert.equal(nacKe('khong'), 'it');
  assert.equal(nacKe('it'), 'nhieu');
  assert.equal(nacKe('nhieu'), 'khong');
});

test('URL: đọc, viết, mã lạ bị bỏ, thiếu tham số thì lấy mặc định', () => {
  assert.deepEqual(docThem(null, CHAT), { al: 'nhieu', cr: 'it', mg: 'khong' });
  assert.deepEqual(docThem('al2,mg1,xx2,cr9', CHAT), { al: 'nhieu', cr: 'khong', mg: 'it' });
  assert.deepEqual(docThem('', CHAT), { al: 'khong', cr: 'khong', mg: 'khong' });
  assert.equal(vietThem({ al: 'nhieu', cr: 'it', mg: 'khong' }, CHAT), 'al2,cr1');
  const n = { al: 'it', cr: 'nhieu', mg: 'it' } as Record<string, Nac>;
  assert.deepEqual(docThem(vietThem(n, CHAT), CHAT), n);
  assert.equal(docT('50'), 0.5);
  assert.equal(docT('abc'), 0);
  assert.equal(docT('500'), 1);
  assert.equal(docT(null), 0);
});

test('đồng hồ: giai đoạn, độ lớn chỉ tăng trong giai đoạn mọc, không NaN', () => {
  const gd = (['chuan-bi', 'bien-doi', 'moc', 'sau'] as const).map((vaiTro) => ({ vaiTro }));
  assert.deepEqual(giaiDoanTai(0, 4), { i: 0, trong: 0 });
  assert.equal(giaiDoanTai(1, 4).i, 3);
  assert.equal(giaiDoanTai(0.6, 4).i, 2);
  assert.equal(doLon(0.4, gd), 0);
  assert.equal(doLon(0.75, gd), 1);
  assert.equal(doLon(1, gd), 1);
  const giua = doLon(0.625, gd);
  assert.ok(giua > 0.4 && giua < 0.6);
  let truoc = 0;
  for (let t = 0; t <= 1.0001; t += 0.01) {
    const v = doLon(t, gd);
    assert.ok(Number.isFinite(v) && v >= truoc - 1e-12, `đơn điệu ở t=${t}`);
    truoc = v;
  }
  assert.equal(doLon(NaN, gd), 0);
  assert.equal(doLon(0.5, []), 0);
  assert.deepEqual(trangThaiTai(0.6, gd).vai, 'moc');
  assert.equal(trangThaiTai(0.1, [...gd, { vaiTro: 'sau' as const }]).vai, 'chuan-bi');
  assert.equal(buocDongHo(0.5, NaN, 1), 0.5);
  assert.equal(buocDongHo(0.99, 10, 4), 1);
  assert.ok(buocDongHo(0, 1, 0.25) < buocDongHo(0, 1, 1));
});

// ---------- Dữ liệu thật trong src/content/moi-truong-nuoi ----------
const THU_MUC = new URL('../content/moi-truong-nuoi/', import.meta.url);
type File = { ten: string; chat: ChatNuoi[]; ketQua: (KetQuaNuoi & { dauHieu?: string[] })[]; giaiDoan: { vaiTro?: string }[] };
const FILE: Record<string, File> = Object.fromEntries(
  readdirSync(THU_MUC).filter((f) => f.endsWith('.yaml')).map((f) => [f.replace(/\.yaml$/, ''), parse(readFileSync(new URL(f, THU_MUC), 'utf8')) as File]),
);
const chon = (slug: string, them: string) => {
  const f = FILE[slug];
  return chonKetQua(f.ketQua.map((k) => ({ ...k, dieuKien: k.dieuKien ?? [], dauHieu: k.dauHieu ?? [] })), docThem(them, f.chat))?.ten ?? null;
};

test('đá hoa Lục Yên: các ca bài đã ghi', () => {
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1'), 'Hồng ngọc');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,fe1'), 'Hồng ngọc', 'đá hoa nghèo sắt, không phải không có sắt');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,fe2'), 'Hồng ngọc đỏ sẫm (nhiều sắt)');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,mg1'), 'Hồng ngọc', 'chút ít magie vẫn ra corundum');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,mg2'), 'Spinel đỏ');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,mg2,fe1'), 'Spinel cam đến tía');
  assert.equal(chon('da-hoa-luc-yen', 'al2,cr1,mg2,co1'), 'Spinel tím');
  assert.equal(chon('da-hoa-luc-yen', 'al2,mg2,co1'), 'Spinel lam');
  assert.equal(chon('da-hoa-luc-yen', 'al2,fe1,ti1'), 'Sapphire lam');
  assert.equal(chon('da-hoa-luc-yen', 'cr1'), 'Không có tinh thể đá quý');
  assert.equal(chon('da-hoa-luc-yen', 'al2'), null, 'corundum không màu: bài chưa ghi');
});

test('Verneuil: các ca bài đã ghi', () => {
  assert.equal(chon('verneuil', 'al2,cr1'), 'Hồng ngọc tổng hợp');
  assert.equal(chon('verneuil', 'al2,fe1,ti1'), 'Sapphire lam tổng hợp');
  assert.equal(chon('verneuil', 'al2,mg1,cr1'), 'Spinel đỏ bị nứt');
  assert.equal(chon('verneuil', 'al1,mg1,cr1'), 'Spinel tổng hợp đỏ');
  assert.equal(chon('verneuil', 'al2,mg1'), 'Spinel tổng hợp dư nhôm');
  assert.equal(chon('verneuil', 'al2,cr1,fe1'), null, 'có sắt: bài chưa ghi');
  assert.equal(chon('verneuil', 'cr2'), 'Không thành hồng ngọc, sapphire hay spinel');
});

test('pegmatit granit: màu beryl theo nguyên tố vết bài đã ghi', () => {
  assert.equal(chon('pegmatit-granit', 'fe21'), 'Aquamarine', 'kệ mặc định ra aquamarine');
  assert.equal(chon('pegmatit-granit', 'fe31'), 'Heliodor');
  assert.equal(chon('pegmatit-granit', 'mn1'), 'Morganite');
  assert.equal(chon('pegmatit-granit', ''), 'Goshenite');
  assert.equal(chon('pegmatit-granit', 'fe21,cr1'), 'Ngọc lục bảo', 'crom: bài ghi ngọc lục bảo hình thành ở nơi khác');
  assert.equal(FILE['pegmatit-granit'].ketQua.find((k) => k.ten === 'Ngọc lục bảo')?.khongMoc, true);
  assert.equal(chon('pegmatit-granit', 'fe21,fe31'), null, 'hai dạng sắt cùng lúc: bài chưa ghi');
  assert.equal(chon('pegmatit-granit', 'fe21,mn1'), null);
});

test('trợ dung: các ca bài đã ghi', () => {
  assert.equal(chon('tro-dung', 'al2,cr1'), 'Hồng ngọc tổng hợp (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,fe1,ti1'), 'Sapphire lam tổng hợp (trợ dung)');
  assert.equal(chon('tro-dung', 'al1,mg1,cr1'), 'Spinel tổng hợp đỏ (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,mg2,cr1'), 'Spinel tổng hợp đỏ (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,mg1,cr1'), null, 'dư nhôm: bài chỉ ghi spinel trợ dung tỷ lệ 1 : 1');
  assert.equal(chon('tro-dung', 'cr1'), 'Không thành hồng ngọc, sapphire hay spinel');
});

test('thuỷ nhiệt: các ca bài đã ghi', () => {
  assert.equal(chon('thuy-nhiet', 'beryl2,cr1'), 'Ngọc lục bảo tổng hợp (thuỷ nhiệt)');
  assert.equal(chon('thuy-nhiet', 'beryl2,ti1'), 'Beryl hồng, đỏ tổng hợp (Biron)');
  assert.equal(chon('thuy-nhiet', 'si2'), 'Thạch anh tổng hợp');
  assert.equal(chon('thuy-nhiet', 'al2,cr1'), 'Hồng ngọc tổng hợp (thuỷ nhiệt)');
  assert.equal(chon('thuy-nhiet', 'cr1'), 'Không có gì kết tinh');
  assert.equal(chon('thuy-nhiet', 'beryl2'), 'Beryl không màu tổng hợp');
  assert.equal(chon('thuy-nhiet', 'beryl1,al1,si1'), 'Beryl không màu tổng hợp', 'nguyên liệu oxit riêng vẫn ra beryl không màu');
  assert.equal(chon('thuy-nhiet', 'beryl2,cr1,ti1'), null, 'crom và titan cùng lúc: bài chưa ghi');
  assert.equal(chon('thuy-nhiet', 'si2,fe1'), 'Thạch anh tổng hợp', 'mã lạ bị bỏ');
});

test('mọi file: mã chất trong điều kiện có trên kệ, mặc định ra một kết quả, có giai đoạn mọc', () => {
  for (const [slug, f] of Object.entries(FILE)) {
    const ma = new Set(f.chat.map((c) => c.ma));
    for (const k of f.ketQua) for (const d of k.dieuKien ?? []) assert.ok(ma.has(d.chat), `${slug}: ${k.ten} dùng mã ${d.chat}`);
    assert.ok(chonKetQua(f.ketQua.map((k) => ({ ...k, dieuKien: k.dieuKien ?? [], dauHieu: [] })), nacMacDinh(f.chat)), `${slug}: kệ mặc định phải ra kết quả`);
    assert.ok(f.giaiDoan.some((g) => g.vaiTro === 'moc'), `${slug}: cần một giai đoạn mọc`);
  }
});

test('vòng 4: hốc thạch anh, đới phản ứng, trợ dung có berili', () => {
  assert.equal(chon('hoc-thach-anh', 'si2,fe1,buc-xa1'), 'Thạch anh tím');
  assert.equal(chon('hoc-thach-anh', 'si2,fe1,al2,buc-xa1'), 'Thạch anh ám khói');
  assert.equal(chon('hoc-thach-anh', 'si2,buc-xa1'), 'Thạch anh không màu');
  assert.equal(chon('hoc-thach-anh', 'si2'), 'Thạch anh không màu');
  assert.equal(chon('hoc-thach-anh', 'si2,fe1'), 'Thạch anh gần như không màu (chứa sắt, chưa chịu bức xạ)');
  assert.equal(chon('hoc-thach-anh', 'si2,al1,buc-xa1'), 'Thạch anh khói');
  assert.equal(chon('doi-phan-ung', 'be1,cr1'), 'Ngọc lục bảo');
  assert.equal(chon('doi-phan-ung', 'be2'), 'Không thành ngọc lục bảo');
  assert.equal(chon('tro-dung', 'al2,be1,si1,cr1'), 'Ngọc lục bảo tổng hợp (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,be1,cr1'), 'Alexandrite tổng hợp (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,cr1'), 'Hồng ngọc tổng hợp (trợ dung)');
  assert.equal(chon('tro-dung', 'al2,be1,fe1,ti1'), null);
});

test('số nấc suy từ điều kiện: "chút ít"/"nhiều" thì ba nấc, còn lại hai nấc', () => {
  const kq = [
    { dieuKien: [{ chat: 'al', nac: 'nhieu' as const }, { chat: 'cr', nac: 'co' as const }] },
    { dieuKien: [{ chat: 'mg', nac: 'khong' as const }] },
  ];
  const ds = nacCuaChat(CHAT, kq);
  assert.deepEqual(ds.al, ['khong', 'it', 'nhieu']);
  assert.deepEqual(ds.cr, ['khong', 'it'], 'cr chỉ có điều kiện "có": hai nấc, "có" = mặc định chút ít');
  assert.deepEqual(ds.mg, ['khong', 'it'], 'mặc định không có: nấc "có" là chút ít');
  assert.equal(nacCo({ macDinh: 'nhieu' }), 'nhieu');
  assert.equal(nacCo({ macDinh: 'khong' }), 'it');
  assert.equal(tenNacLo('it', ds.cr), 'Có');
  assert.equal(tenNacLo('khong', ds.cr), 'Không có');
  assert.equal(tenNacLo('it', ds.al), 'Chút ít');
});

test('xoay vòng và phím mũi tên: dừng ở hai đầu, nấc lạ trên chất hai nấc giữ để luật vẫn khớp', () => {
  const ba = ['khong', 'it', 'nhieu'] as const;
  const hai = ['khong', 'it'] as const;
  assert.equal(nacXoay('khong', ba), 'it');
  assert.equal(nacXoay('nhieu', ba), 'khong');
  assert.equal(nacXoay('it', hai), 'khong');
  assert.equal(nacXoay('khong', hai), 'it');
  assert.equal(nacXoay('nhieu', hai), 'khong', 'nấc lạ: bấm là bỏ');
  assert.equal(nacBuoc('nhieu', ba, 1), 'nhieu');
  assert.equal(nacBuoc('khong', ba, -1), 'khong');
  assert.equal(nacBuoc('it', ba, 1), 'nhieu');
  assert.equal(nacBuoc('it', ba, -1), 'khong');
  assert.equal(nacBuoc('nhieu', hai, 1), 'nhieu', 'nấc lạ: tăng thì giữ');
  assert.equal(nacBuoc('nhieu', hai, -1), 'khong');
  assert.equal(nacBuoc('khong', hai, 1), 'it');
  // URL cũ vẫn mở: nấc lạ đọc nguyên.
  assert.deepEqual(docThem('cr2', CHAT).cr, 'nhieu');
});

test('đặt sẵn: mỗi kết quả bài ghi tới được bằng một lần bấm, lời không nói tên đá', () => {
  for (const [slug, f] of Object.entries(FILE)) {
    const kq = f.ketQua.map((k) => ({ ...k, dieuKien: k.dieuKien ?? [] }));
    const nacDs = nacCuaChat(f.chat, kq);
    const ds = cacDatSan(f.chat, kq);
    const khoa = new Set<string>();
    kq.forEach((k, i) => {
      const d = ds.find((x) => x.ketQua === i);
      assert.ok(d, `${slug}: kết quả "${k.ten}" không có cách đặt sẵn nào chọn ra nó`);
      assert.equal(chonKetQua(kq, d.nac), k, `${slug}: đặt sẵn của "${k.ten}" chọn nhầm`);
      // Qua URL vẫn giữ đúng kết quả.
      assert.equal(chonKetQua(kq, docThem(vietThem(d.nac, f.chat), f.chat)), k, `${slug}: "${k.ten}" qua URL`);
      for (const c of f.chat) assert.ok(nacDs[c.ma].includes(d.nac[c.ma]), `${slug}: "${k.ten}" đặt ${c.ma} ở nấc không chọn được`);
      khoa.add(vietThem(d.nac, f.chat));
      const loi = loiDatSan(d.nac, f.chat, nacDs);
      assert.ok(!loi.includes(k.ten), `${slug}: lời đặt sẵn lộ tên "${k.ten}"`);
    });
    assert.equal(khoa.size, kq.length, `${slug}: hai kết quả trùng một cách đặt`);
  }
});

test('pegmatit granit: flo cho topaz, không đổi các ca không có flo', () => {
  assert.equal(chon('pegmatit-granit', 'f1'), 'Topaz', 'chỉ flo: topaz');
  assert.equal(chon('pegmatit-granit', 'fe21,f1'), 'Topaz', 'đặt sẵn aquamarine thêm flo: topaz');
  assert.equal(chon('pegmatit-granit', 'cr1,f1'), 'Ngọc lục bảo', 'crom vẫn đứng trước');
  assert.equal(chon('pegmatit-granit', 'fe21'), 'Aquamarine', 'mặc định không có flo');
  assert.equal(FILE['pegmatit-granit'].chat.find((c) => c.ma === 'f')?.macDinh, 'khong');
  assert.ok(FILE['pegmatit-granit'].chat.length <= 9, 'kệ tối đa 9 chất');
});

test('thuỷ nhiệt: nhôm oxit hay silic oxit thêm vào nguyên liệu beryl có crom vẫn ra ngọc lục bảo', () => {
  assert.equal(chon('thuy-nhiet', 'beryl2,cr1,si1'), 'Ngọc lục bảo tổng hợp (thuỷ nhiệt)');
  assert.equal(chon('thuy-nhiet', 'beryl2,cr1,al1'), 'Ngọc lục bảo tổng hợp (thuỷ nhiệt)');
  assert.equal(chon('thuy-nhiet', 'beryl2,cr1,ti1,al1'), null, 'crom và titan cùng lúc vẫn chưa ghi');
  assert.equal(chon('thuy-nhiet', 'beryl2,ti1,si1'), null, 'beryl Biron: bài chưa ghi nguyên liệu');
});

test('bazan Tây Nguyên: mặc định sapphire lam đậm, tắt bazan kiềm thì không đá nào lên mặt đất', () => {
  const f = FILE['bazan-tay-nguyen'];
  assert.ok(f, 'có file môi trường bazan Tây Nguyên (test chung phủ nó)');
  const kq = f.ketQua.map((k) => ({ ...k, dieuKien: k.dieuKien ?? [], dauHieu: k.dauHieu ?? [] }));
  const md = chonKetQua(kq, nacMacDinh(f.chat));
  assert.equal(md?.ten, 'Sapphire lam đậm');
  assert.equal(md?.da, 'sapphire');
  const tat = { ...nacMacDinh(f.chat), 'bazan-kiem': 'khong' as Nac };
  const k = chonKetQua(kq, tat);
  assert.equal(k?.dang, 'khong');
  assert.ok(!k?.da, 'tắt bazan kiềm: không có đá');
  // Bật mọi chất nhưng tắt bazan kiềm: vẫn không có gì lên mặt đất.
  assert.equal(chon('bazan-tay-nguyen', 'al1,zr1,mg1,fe2,ti2'), 'Không có đá nào lên tới mặt đất');
  assert.equal(chon('bazan-tay-nguyen', 'al1,zr1,mg1,fe2,ti2,bazan-kiem1'), 'Sapphire, zircon và peridot trong cùng vùng sỏi');
  assert.equal(chon('bazan-tay-nguyen', 'zr1,bazan-kiem1'), 'Zircon nâu đỏ');
  assert.equal(chon('bazan-tay-nguyen', 'mg1,fe1,bazan-kiem1'), 'Peridot');
  assert.equal(chon('bazan-tay-nguyen', 'al1,fe2,ti1,bazan-kiem1'), 'Sapphire vàng lục');
  // Bỏ sapphire không màu (bài miền Nam không ghi): nhôm không sắt, không titan là bài chưa ghi.
  assert.equal(chon('bazan-tay-nguyen', 'al1,bazan-kiem1'), null);
  assert.ok(!f.ketQua.some((x) => /không màu/i.test(x.ten)));
  // Dạng: sapphire thùng lục giác, zircon lăng trụ bốn phương, peridot mảnh mòn; kết quả gộp vẽ đá chính.
  for (const x of f.ketQua) {
    if (x.da === 'zircon') assert.equal(x.dang, 'lang-tru-bon-phuong', x.ten);
    if (x.da === 'peridot') assert.equal(x.dang, 'manh-mon', x.ten);
    if (x.da === 'sapphire') assert.equal(x.dang, 'thung-luc-giac', x.ten);
  }
  assert.ok(f.giaiDoan.filter((g) => g.vaiTro === 'sau').length === 2, 'hai giai đoạn sau: phun trào, phong hoá');
});

test('trongCungVai: hai giai đoạn "sau" liền nhau chia đôi thanh của vai', () => {
  const gd = [{ vaiTro: 'chuan-bi' as const }, { vaiTro: 'moc' as const }, { vaiTro: 'sau' as const }, { vaiTro: 'sau' as const }];
  assert.equal(trongCungVai(0.5, gd), 0);
  assert.ok(Math.abs(trongCungVai(0.625, gd) - 0.25) < 1e-9);
  assert.ok(Math.abs(trongCungVai(0.875, gd) - 0.75) < 1e-9);
  assert.equal(trongCungVai(1, gd), 1);
  assert.ok(Math.abs(trongCungVai(0.375, gd) - 0.5) < 1e-9, 'một giai đoạn mọc: bằng trong');
  assert.equal(trongCungVai(0.3, []), 0);
});

test('dải Đặt sẵn: tối đa 3 nút hiện, mỗi đá một nút trước, kệ trống vào phần ẩn', () => {
  for (const [slug, f] of Object.entries(FILE)) {
    const kq = f.ketQua.map((k) => ({ ...k, dieuKien: k.dieuKien ?? [] }));
    const dau = vietThem(nacMacDinh(f.chat), f.chat);
    const ds = cacDatSan(f.chat, kq).filter((d) => vietThem(d.nac, f.chat) !== dau);
    const daDau = chonKetQua(kq, nacMacDinh(f.chat))?.da ?? null;
    const { hien, an } = chiaDatSan(ds, kq, daDau);
    assert.ok(hien.length <= 3, slug);
    assert.equal(hien.length + an.length, ds.length, `${slug}: không mất cách đặt nào`);
    if (!an.length) continue;
    // Mọi đá (mọc được) không phải đá của kệ ban đầu đều có mặt trong phần hiện, nếu còn chỗ.
    const daKhac = [...new Set(kq.filter((k) => k.da && !k.khongMoc && k.da !== daDau).map((k) => k.da))];
    const daHien = new Set(hien.map((d) => kq[d.ketQua].da));
    assert.equal(daKhac.filter((d) => daHien.has(d)).length, Math.min(daKhac.length, 3), `${slug}: thiếu đá trong phần hiện`);
    assert.ok(hien.every((d) => Object.values(d.nac).some((n) => n !== 'khong')), `${slug}: "Bỏ hết các chất" phải ẩn`);
  }
  const b = FILE['bazan-tay-nguyen'];
  if (b) {
    const kq = b.ketQua.map((k) => ({ ...k, dieuKien: k.dieuKien ?? [] }));
    const dau = vietThem(nacMacDinh(b.chat), b.chat);
    const ds = cacDatSan(b.chat, kq).filter((d) => vietThem(d.nac, b.chat) !== dau);
    const { hien, an } = chiaDatSan(ds, kq, chonKetQua(kq, nacMacDinh(b.chat))?.da ?? null);
    assert.equal(hien.length, 3);
    assert.ok(an.length > 0);
    assert.deepEqual(new Set(hien.map((d) => kq[d.ketQua].da)).size, hien.length, 'bazan: mỗi nút một đá khác');
  }
});

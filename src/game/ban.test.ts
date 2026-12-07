// Thử logic bàn (phần dữ liệu): node --experimental-strip-types --test src/game/ban.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  kieuBaoThe, kim3Huong, nBetaCa, cauSoNgan, LAI_LICH, CAC_HINH, chonLaiLich, lopHinhDang, nhomHinhDang, tenHinhThucCa,
  giaTriNgan, giaTriMau, PHAN_CUC_THAY, mauTap, prng, caTapDung, caThanhLuu, caTuLuu, chonCaTruc, taoCaBan, cotCua,
  phepDoGhiDuoc, GIA_DUNG_CU, tuChoiCua, moChoiDuoc, locMo, timMo, laiLichMo, tenNoiMo, soNghiVanMo, NGHI_VAN_MO_TOI_THIEU,
  goiHatGiong, daCapPhaiCo, datPhaiCo, luyenMotDaDuoc, nhomChoiDuoc, luyenNhomDuoc, daLuyenNhom, soNghiVanNhom,
  NGHI_VAN_NHOM_TOI_THIEU, duoiLamLai, type CaBan,
} from './ban.ts';
import { luyenNhomDuoc as luyenNhomDuocMo, nhomLuyenDuoc, urlLuyenNhom } from './luyen-mo.ts';
import { docThongSo } from './doc-thong-so.ts';
import { coTheLamDapAn, daDeNham, type DaGame, type DuLieuGame, type DungCu, type MaPhepDo } from './kiem-dinh.ts';

// Chữ bao thể trích nguyên từ các bài (src/content/da/*.mdoc, mục Nhận biết & kiểm định).
const SAPPHIRE = ['Các bao thể thường gặp: kim rutil đan chéo (gọi là tơ rutil), tinh thể khoáng vật khác, vết nứt đã lành hình "dấu vân tay", vân màu và dải màu thẳng.'];
const ZIRCON = ['Phần lớn sạch bằng mắt thường, nhiều viên chưa nung đục như khói. Dải màu góc cạnh và vệt ở loại thấp; tơ, vết nứt căng, vết nứt nhuốm oxit sắt; hiếm khi bao thể song song tạo mắt mèo'];
const HONG_NGOC = ['Tơ rutil (silk): kim rutil mảnh đan nhau.', 'Dải màu và vết nứt đã lành dạng "vân tay".'];
const PERIDOT = ['"Lá sen", tinh thể cromit bát diện đen. "Lá sen" phổ biến nhất; cromit có quầng nứt, hercynit (nhóm spinel)'];
const LUC_BAO = ['Bao thể ba pha: tinh thể muối, chất lỏng và bọt khí trong cùng một khoang. Đá Colombia còn có bao thể hai pha và ống tăng trưởng dày như rừng tre.'];
const SPINEL = ['Bát diện spinel nhỏ; spinel đỏ Myanmar có vết nứt ứng suất "vành sao Thổ"'];
const THACH_ANH = ['Dưới kính phóng đại có thể gặp bao thể "vằn hổ", bao thể hai pha và ba pha, tinh thể âm.'];

test('#5: dải màu tự nhiên là dải thẳng, không phải vân cong Verneuil', () => {
  const k = kieuBaoThe(SAPPHIRE);
  assert.ok(k.includes('dai-mau-thang'));
  assert.ok(k.includes('kim'));
  assert.ok(!k.includes('van-cong'));
  assert.ok(kieuBaoThe(HONG_NGOC).includes('dai-mau-thang'));
  assert.ok(!kieuBaoThe(HONG_NGOC).includes('van-cong'));
  // Dấu vết Verneuil (bước hai) vẫn ra vân cong.
  const v = kieuBaoThe(['Vân tăng trưởng cong và bọt khí tròn'], true);
  assert.ok(v.includes('van-cong'));
  assert.ok(!v.includes('dai-mau-thang'));
});

test('#5: kim ba hướng chỉ khi bài ghi đan chéo / đan nhau', () => {
  assert.equal(kim3Huong(SAPPHIRE), true);
  assert.equal(kim3Huong(HONG_NGOC), true);
  assert.equal(kim3Huong(ZIRCON), false);
  assert.equal(kim3Huong(PERIDOT), false);
  assert.equal(kim3Huong(['Kim rutil rất dày theo hai hệ cắt nhau khoảng 57–60°, gây sao bốn cánh']), false);
  assert.equal(kim3Huong(['Kim rutil cắt nhau ở góc 60° và 120° là nguồn gốc của sao.']), true);
  // Sapphire và zircon không còn cùng một bộ hình.
  const s = kieuBaoThe(SAPPHIRE);
  const z = kieuBaoThe(ZIRCON);
  assert.ok(z.includes('kim') && z.includes('dai-mau-thang'));
  assert.ok(s.includes('van-tay') && !z.includes('van-tay'));
});

test('#5: lá sen, ba pha, hai pha, ống, tinh thể âm, vành sao Thổ', () => {
  assert.ok(kieuBaoThe(PERIDOT).includes('la-sen'));
  const lb = kieuBaoThe(LUC_BAO);
  assert.ok(lb.includes('ba-pha') && lb.includes('hai-pha') && lb.includes('ong'));
  assert.ok(!lb.includes('bot'), 'bọt trong khoang ba pha không vẽ thành bọt rời');
  assert.ok(kieuBaoThe(SPINEL).includes('vanh-sao-tho'));
  const ta = kieuBaoThe(THACH_ANH);
  assert.ok(ta.includes('tinh-the-am') && !ta.includes('tinh-the'));
  assert.ok(ta.includes('van-tay'));
  // "kim cương", "kim loại" không phải kim.
  assert.ok(!kieuBaoThe(['Tinh thể kim cương nhỏ']).includes('kim'));
  assert.ok(!kieuBaoThe(['Phiến kim loại dày đặc']).includes('kim'));
});

const gt = (s: string) => docThongSo(s).giaTri!;
const da = (o: Partial<DaGame>): DaGame => ({
  slug: 'x', ten: 'x', mau: '#888', kieu: 'oval', mauSac: [], thongSo: { doCung: null, chietSuat: gt('1,600–1,640'), tyTrong: null, heTinhThe: 'Trực thoi' },
  dangHuong: 'di-huong', choiDuoc: { doCung: false, chietSuat: true, tyTrong: false, phanCuc: true }, deNham: [], mo: [], noiXuatHien: [], ...o,
});
const qs = (gtRi: number, b: number) => ({ ri: { gt: gtRi }, luongChiet: b, tyTrong: null, dangHuong: 'di-huong' as const,
  daSac: null, phatQuang: null, catKhai: null, phatQuangDai: null, phatQuangNgan: null, nguonGoc: null });

test('D2: nBetaCa chỉ khi lưỡng trục và bài ghi nβ', () => {
  const d0 = da({});
  assert.equal(nBetaCa({ dapAn: d0, quanSat: qs(1.61, 0.02) }), null, 'bài không ghi nβ: không suy');
  const d1 = da({ thongSo: { ...d0.thongSo, chietSuatBeta: gt('1,610') } });
  // nβ giữa khoảng: (1,610 − 1,600) / 0,040 = 0,25 → 1,61 + 0,25 × 0,02.
  assert.equal(nBetaCa({ dapAn: d1, quanSat: qs(1.61, 0.02) }), 1.615);
  const d2 = da({ thongSo: { ...d1.thongSo, heTinhThe: 'Sáu phương' } });
  assert.equal(nBetaCa({ dapAn: d2, quanSat: qs(1.61, 0.02) }), null, 'đơn trục: bỏ nβ');
  assert.equal(nBetaCa({ dapAn: d1, quanSat: { ...qs(1.61, 0.02), ri: { otl: true } } }), null);
  assert.equal(nBetaCa({ dapAn: d1, quanSat: qs(1.61, 0) }), null);
});

test('#21: thể tập hợp ghi "luôn sáng", đá đục không ghi', () => {
  const dc = { khucXaKe: { gioiHan: 1.81, bai: '' }, chatLong: { danhSach: [], dungSai: 0.01, bai: '' }, phanCuc: { khongDung: [], bai: '' } } as DungCu;
  const q = { ...qs(1.54, 0), dangHuong: null };
  assert.equal(cauSoNgan(da({ dangHuong: null, tapHop: true }), 'phanCuc', q, dc), 'Phân cực: luôn sáng');
  assert.equal(cauSoNgan(da({ dangHuong: null }), 'phanCuc', q, dc), '');
});

// ---------- v4: GD-3, GD-5, GD-6 (không cần build) ----------
const tenTrongNoiDung = (thuMuc: string): string[] => {
  const dir = path.join('src/content', thuMuc);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.mdoc')).flatMap((f) => {
    const dau = fs.readFileSync(path.join(dir, f), 'utf8').split(/^---\s*$/m)[1] ?? '';
    return [...dau.matchAll(/^(?:ten|tenEn):\s*['"]?(.+?)['"]?\s*$/gm)].map((m) => m[1]);
  });
};
const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('GD-5: mỗi hình thức ≥ 10 câu lai lịch, ≤ 18 chữ, không tên đá hay nhóm', () => {
  const ten = [...tenTrongNoiDung('da'), ...tenTrongNoiDung('nhom')].map((t) => t.toLocaleLowerCase('vi'));
  assert.ok(ten.length > 50, 'đọc được tên đá từ src/content');
  for (const h of CAC_HINH) {
    const ds = LAI_LICH[h];
    assert.ok(ds.length >= 10, `${h}: ${ds.length} câu`);
    assert.equal(new Set(ds).size, ds.length, `${h}: câu trùng`);
    for (const c of ds) {
      assert.ok(c.split(/\s+/).filter(Boolean).length <= 18, `quá 18 chữ: ${c}`);
      const thuong = c.toLocaleLowerCase('vi');
      for (const t of ten) {
        const re = new RegExp(`(?<!\\p{L})${thoat(t)}(?!\\p{L})`, 'u');
        assert.ok(!re.test(thuong), `câu có tên "${t}": ${c}`);
      }
    }
  }
});

test('GD-5: chọn câu theo hạt giống, trùng câu mẫu trước thì lấy câu kế', () => {
  for (const h of CAC_HINH) {
    const ll = LAI_LICH[h];
    for (let i = 0; i < ll.length; i++) {
      const r = (i + 0.5) / ll.length;
      assert.equal(chonLaiLich(h, r), ll[i]);
      assert.equal(chonLaiLich(h, r, ll[i]), ll[(i + 1) % ll.length]);
    }
    assert.equal(chonLaiLich(h, 0.9999999), ll[ll.length - 1]);
  }
});

test('GD-3: ba lớp hình dáng theo kieu, cabochon và hữu cơ chung nhóm nghi vấn', () => {
  assert.equal(lopHinhDang({ kieu: 'tron' }), 'giac');
  assert.equal(lopHinhDang({ kieu: 'tinh-the' }), 'giac');
  assert.equal(lopHinhDang({ kieu: 'cabochon-van' }), 'cabochon');
  assert.equal(lopHinhDang({ kieu: 'mat-meo' }), 'cabochon');
  assert.equal(lopHinhDang({ kieu: 'ngoc-trai' }), 'huu-co');
  assert.equal(nhomHinhDang({ kieu: 'ngoc-trai' }), nhomHinhDang({ kieu: 'opal' }));
  assert.notEqual(nhomHinhDang({ kieu: 'ngoc-trai' }), nhomHinhDang({ kieu: 'chu-nhat' }));
  assert.equal(tenHinhThucCa({ hinhThuc: 'roi', dapAn: { kieu: 'tron' } }), 'Đá rời, đã mài giác');
  assert.ok(!/giác|mặt bàn/u.test(tenHinhThucCa({ hinhThuc: 'roi', dapAn: { kieu: 'cabochon' } })));
  assert.ok(!/giác|mặt bàn/u.test(tenHinhThucCa({ hinhThuc: 'gan-che', dapAn: { kieu: 'ngoc-trai' } })));
});

test('GD-6: hàng nghi vấn cột phân cực ghi điều sẽ thấy, cùng chữ với hàng Mẫu', () => {
  const dc = { khucXaKe: { gioiHan: 1.81, bai: '' }, chatLong: { danhSach: [], dungSai: 0.01, bai: '' }, phanCuc: { khongDung: [], bai: '' } } as DungCu;
  assert.equal(giaTriNgan(da({ dangHuong: 'dang-huong' }), 'phanCuc'), PHAN_CUC_THAY.dangHuong);
  assert.equal(giaTriNgan(da({ dangHuong: 'di-huong' }), 'phanCuc'), PHAN_CUC_THAY.diHuong);
  assert.equal(giaTriNgan(da({ dangHuong: null, tapHop: true }), 'phanCuc'), PHAN_CUC_THAY.tapHop);
  assert.equal(giaTriNgan(da({ dangHuong: null }), 'phanCuc'), null);
  assert.equal(giaTriMau('phanCuc', ['phanCuc'], { ...qs(1.6, 0.01), dangHuong: 'dang-huong' }, dc), PHAN_CUC_THAY.dangHuong);
  assert.equal(giaTriMau('phanCuc', ['phanCuc'], qs(1.6, 0.01), dc), PHAN_CUC_THAY.diHuong);
  assert.equal(giaTriMau('phanCuc', ['phanCuc'], { ...qs(1.6, 0), dangHuong: null, tapHop: true }, dc), PHAN_CUC_THAY.tapHop);
  for (const v of Object.values(PHAN_CUC_THAY)) assert.ok(!/hướng/u.test(v));
});

// ---------- v4: kiểm trên dữ liệu thật (cần npm run build; không có thì bỏ qua) ----------
const DU_LIEU = process.env.DU_LIEU_GAME ?? '.vercel/output/static/phong-kiem-dinh/du-lieu.json';
const dl: DuLieuGame | null = fs.existsSync(DU_LIEU) ? JSON.parse(fs.readFileSync(DU_LIEU, 'utf8')) : null;
const canDl = { skip: dl ? false : `chưa có ${DU_LIEU} (chạy npm run build)` };

test('GD-2: 500 hạt giống ca tập đều doKho = 2, cần đúng khúc xạ kế + kính phân cực', canDl, () => {
  const d = dl!;
  for (let i = 0; i < 500; i++) {
    const c = mauTap(d, prng(i));
    assert.ok(c, `hạt giống ${i}: không có ca tập`);
    assert.equal(c.doKho, 2, `hạt giống ${i}: doKho ${c.doKho}`);
    assert.ok(caTapDung(c, d.dungCu), `hạt giống ${i}: không cần đủ hai dụng cụ`);
    assert.equal(c.hinhThuc, 'roi');
    assert.equal(c.dapAnNguonGoc, null);
    if (i % 50 === 0) {
      const lai = caTuLuu(d, JSON.parse(JSON.stringify(caThanhLuu(c))));
      assert.ok(lai && lai.tap && lai.doKho === 2 && lai.laiLich === c.laiLich, `hạt giống ${i}: bản lưu dựng lại khác`);
    }
  }
});

test('GD-3: nghi vấn cùng nhóm hình dáng với đáp án, trừ đá dễ nhầm', canDl, () => {
  const d = dl!;
  const r = prng(7);
  for (let i = 0; i < 400; i++) {
    const c = chonCaTruc(d, r, { viTri: 1 + (i % 5) });
    assert.ok(c);
    const nham = new Set(daDeNham(d, c.dapAn));
    for (const n of c.nghiVan) {
      assert.ok(n.slug === c.dapAn.slug || nham.has(n.slug) || nhomHinhDang(n) === nhomHinhDang(c.dapAn),
        `${c.dapAn.slug} (${c.dapAn.kieu}) có nghi vấn ${n.slug} (${n.kieu})`);
    }
  }
});

test('GD-5: ca trực không ra cùng câu lai lịch ở hai mẫu liền nhau; cờ đá mẹ chỉ ở đá thô', canDl, () => {
  const d = dl!;
  const r = prng(11);
  for (let n = 0; n < 200; n++) {
    let truoc: CaBan | null = null;
    const daCo = new Set<string>();
    for (let vt = 1; vt <= 5; vt++) {
      const c: CaBan | null = chonCaTruc(d, r, { viTri: vt, tranh: daCo, laiLichTruoc: truoc?.laiLich });
      assert.ok(c);
      daCo.add(c.dapAn.slug);
      if (truoc) assert.notEqual(c.laiLich, truoc.laiLich);
      assert.ok(!c.daMe || c.hinhThuc === 'tho');
      truoc = c;
    }
  }
});

test('GD-6: mọi ca, nhãn hàng Mẫu là tập con nhãn hàng nghi vấn (cột chữ)', canDl, () => {
  const d = dl!;
  const dc = d.dungCu;
  const COT_CHU = new Set(['phanCuc', 'daSac', 'phatQuangDai', 'phatQuangNgan', 'catKhai']);
  const mau = new Map<string, Set<string>>();
  const bai = new Map<string, Set<string>>();
  const them = (m: Map<string, Set<string>>, k: string, v: string) => {
    if (!m.has(k)) m.set(k, new Set());
    m.get(k)!.add(v);
  };
  const r = prng(3);
  for (let i = 0; i < 1500; i++) {
    const c = taoCaBan(d, r, { kho: i % 2 === 0 });
    if (!c) continue;
    const ghi = GIA_DUNG_CU.filter((g) => !tuChoiCua(c.hinhThuc, g.ma)).flatMap((g) => phepDoGhiDuoc(c, g.ma, dc));
    for (const m of ghi) {
      const cot = cotCua(m);
      if (!cot || !COT_CHU.has(cot)) continue;
      const v = giaTriMau(cot, ghi, c.quanSat, dc);
      if (v !== '–') them(mau, cot, v);
      for (const n of c.nghiVan) {
        const g = giaTriNgan(n, m as MaPhepDo);
        if (g) for (const x of g.split(' hoặc ')) them(bai, cot, x);
      }
    }
  }
  assert.ok(mau.size >= 4);
  for (const [cot, ds] of mau) for (const v of ds) assert.ok(bai.get(cot)?.has(v), `cột ${cot}: "${v}" chỉ có ở hàng Mẫu`);
});

// ---------- v5 ----------
test('GD-9: mẫu 3–5 cần ≥ 2 phép đo (≤ 5% doKho = 1); doKhoMin 2 áp cả mẫu 1–2, vẫn ≤ 2', canDl, () => {
  const d = dl!;
  const r = prng(21);
  let mot = 0, tong = 0;
  for (let n = 0; n < 150; n++) {
    const daCo = new Set<string>();
    for (let vt = 1; vt <= 5; vt++) {
      const c = chonCaTruc(d, r, { viTri: vt, tranh: daCo });
      assert.ok(c);
      daCo.add(c.dapAn.slug);
      if (vt <= 2) assert.ok(c.doKho <= 2, `mẫu ${vt} doKho ${c.doKho}`);
      else { tong++; if (c.doKho === 1) mot++; }
    }
  }
  assert.ok(mot / tong <= 0.05, `mẫu 3–5 doKho = 1: ${mot}/${tong}`);
  let bac2 = 0;
  for (let i = 0; i < 200; i++) {
    const c = chonCaTruc(d, r, { viTri: 1 + (i % 2), doKhoMin: 2 });
    assert.ok(c && c.doKho <= 2 && c.hinhThuc === 'roi');
    if (c.doKho === 2) bac2++;
  }
  assert.ok(bac2 >= 190, `bậc 2, mẫu 1–2 doKho = 2: ${bac2}/200`);
});

test('GD-10: mỏ chơi được ≥ 2 đá; 200 ca luyện Lục Yên: đáp án thuộc mỏ, lai lịch có tên mỏ, bản lưu giữ mỏ', canDl, () => {
  const d = dl!;
  const ds = moChoiDuoc(d);
  assert.ok(ds.length >= 5, `chỉ ${ds.length} mỏ`);
  for (const m of ds) assert.ok(m.da.length >= 2);
  const ly = ds.find((m) => m.slug === 'luc-yen');
  assert.ok(ly && ly.da.length >= 5);
  const mo = timMo(d, 'luc-yen')!;
  const r = prng(5);
  const daCo = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const vt = 1 + (i % 5);
    if (vt === 1) daCo.clear();
    const c = chonCaTruc(d, r, { viTri: vt, loc: locMo('luc-yen'), mo, tranh: daCo });
    assert.ok(c, `ca ${i}`);
    daCo.add(c.dapAn.slug);
    assert.ok(c.dapAn.mo.includes('luc-yen'), `${c.dapAn.slug} không thuộc Lục Yên`);
    assert.ok(c.laiLich.includes(mo.ten), c.laiLich);
    assert.equal(c.laiLich, laiLichMo(mo, c.hinhThuc));
    assert.equal(c.mo?.slug, 'luc-yen');
    assert.ok(!c.daMe);
    // Nghi vấn có đá ngoài mỏ và (v7 GD-1) ít nhất 2 đá thuộc mỏ: biết mỏ không đủ để đoán.
    if (i % 20 === 0) {
      const lai = caTuLuu(d, JSON.parse(JSON.stringify(caThanhLuu(c))));
      assert.ok(lai && lai.mo?.slug === 'luc-yen' && lai.laiLich === c.laiLich, 'bản lưu mất mỏ');
    }
  }
  assert.equal(tenNoiMo({ slug: 'x', ten: 'Đắk Nông', tinh: 'Đắk Nông' }), 'Đắk Nông');
  assert.equal(laiLichMo({ slug: 'luc-yen', ten: 'Lục Yên', tinh: 'Yên Bái' }, 'tho'), 'Lô đá thô từ bãi đãi ở Lục Yên (Yên Bái).');
  // Dữ liệu không có mỏ (bản cắt cũ): không có nhóm mỏ.
  assert.deepEqual(moChoiDuoc({ ...d, mo: undefined }), []);
});

test('v7 GD-1: luyện mỏ, mọi mỏ: ca có ≥ 2 nghi vấn thuộc mỏ; dựng lại đúng từ bản lưu và từ hạt giống + mỏ', canDl, () => {
  const d = dl!;
  const r = prng(71);
  for (const m of moChoiDuoc(d)) {
    const mo = timMo(d, m.slug)!;
    const daCo = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const vt = 1 + (i % 5);
      if (vt === 1) daCo.clear();
      const c = chonCaTruc(d, r, { viTri: vt, loc: locMo(m.slug), mo, tranh: daCo });
      assert.ok(c, `${m.slug} ca ${i}`);
      daCo.add(c.dapAn.slug);
      assert.ok(soNghiVanMo(c, m.slug) >= NGHI_VAN_MO_TOI_THIEU, `${m.slug}: ${c.nghiVan.map((x) => x.slug).join()}`);
      if (vt === 5) assert.ok(c.kho, `${m.slug}: mẫu 5 không phải ca khó`);
      const lai = caTuLuu(d, JSON.parse(JSON.stringify(caThanhLuu(c))));
      assert.deepEqual(lai?.nghiVan.map((x) => x.slug), c.nghiVan.map((x) => x.slug), `${m.slug}: bản lưu dựng ra nghi vấn khác`);
      assert.equal(lai?.laiLich, c.laiLich);
      const hg = taoCaBan(d, undefined, { hatGiong: c.hatGiong, dapAn: c.dapAn.slug, mo });
      assert.deepEqual(hg?.nghiVan.map((x) => x.slug), c.nghiVan.map((x) => x.slug), `${m.slug}: hạt giống + mỏ dựng ra ca khác`);
      assert.deepEqual(hg?.quanSat, c.quanSat);
    }
  }
});

test('v7 GD-1: không truyền mỏ thì ca dựng từ hạt giống không đổi so với trước (ca thường, ca khó)', canDl, () => {
  const d = dl!;
  // Không có mỏ thì taoCaBan không gọi thêm taoCa nào: hai lần dựng cùng hạt giống ra cùng ca, không có trường mo.
  for (let i = 0; i < 50; i++) {
    const h = goiHatGiong(i * 2654435761, { hinhThuc: CAC_HINH[i % 4], kho: i % 2 === 0 });
    const a = taoCaBan(d, undefined, { hatGiong: h, dapAn: 'spinel' });
    const b = taoCaBan(d, undefined, { hatGiong: h, dapAn: 'spinel' });
    assert.deepEqual(a?.nghiVan.map((x) => x.slug), b?.nghiVan.map((x) => x.slug));
    assert.equal(a?.mo, undefined);
  }
  // Bản lưu ca luyện mỏ trước v7 (dựng không mỏ rồi gắn mỏ) vẫn mở lại được.
  const mo = timMo(d, 'luc-yen')!;
  const cu = taoCaBan(d, undefined, { hatGiong: 12345, dapAn: 'spinel' })!;
  const lai = caTuLuu(d, { h: 12345, da: 'spinel', nv: cu.nghiVan.map((x) => x.slug), mo: 'luc-yen' });
  assert.ok(lai, 'bản lưu cũ không mở lại được');
  assert.equal(lai.mo?.slug, 'luc-yen');
  assert.equal(lai.laiLich, laiLichMo(mo, lai.hinhThuc));
});

test('v7 GD-2: mẫu 5 (ca khó) doKho ≥ 3 từ 35% trở lên, vẫn là ca khó', canDl, () => {
  const d = dl!;
  const r = prng(72);
  let ba = 0;
  const N = 200;
  for (let i = 0; i < N; i++) {
    const c = chonCaTruc(d, r, { viTri: 5 });
    assert.ok(c && c.kho, `mẫu 5 lần ${i} không phải ca khó`);
    if (c.doKho >= 3) ba++;
  }
  assert.ok(ba / N >= 0.35, `mẫu 5 doKho ≥ 3: ${ba}/${N}`);
});

test('v5: ca tập ra spinel khi spinel dựng được', canDl, () => {
  const d = dl!;
  for (let i = 0; i < 30; i++) assert.equal(mauTap(d, prng(100 + i))?.dapAn.slug, 'spinel');
});

// ---------- v8 ----------
const tenNv = (c: CaBan | null | undefined) => c?.nghiVan.map((x) => x.slug);

test('v8 GD-1: phaiCo, X luôn có trong nghi vấn, đáp án X khoảng 50/50; dựng lại từ bản lưu và hạt giống + phaiCo', canDl, () => {
  const d = dl!;
  const r = prng(81);
  for (const x of ['hong-ngoc', 'spinel', 'ngoc-bich-jadeite', 'ngoc-trai']) {
    assert.ok(luyenMotDaDuoc(d, x), `${x}: không luyện được`);
    const cap = daCapPhaiCo(d, x);
    let laX = 0;
    const N = 100;
    for (let i = 0; i < N; i++) {
      const c = chonCaTruc(d, r, { viTri: 1 + (i % 5), phaiCo: x });
      assert.ok(c, `${x} lần ${i}: null`);
      assert.ok(c.nghiVan.some((v) => v.slug === x), `${x}: X không có trong ${tenNv(c)}`);
      assert.ok(datPhaiCo(d, c, x), `${x}: thiếu đá đi cặp trong ${tenNv(c)}`);
      assert.ok(c.dapAn.slug === x || cap.includes(c.dapAn.slug), `${x}: đáp án ${c.dapAn.slug} ngoài cặp`);
      assert.equal(c.phaiCo, x);
      if (c.dapAn.slug === x) laX++;
      if (i % 10 === 0) {
        const lai = caTuLuu(d, JSON.parse(JSON.stringify(caThanhLuu(c))));
        assert.deepEqual(tenNv(lai), tenNv(c), `${x}: bản lưu dựng ra nghi vấn khác`);
        assert.equal(lai?.phaiCo, x);
        const hg = taoCaBan(d, undefined, { hatGiong: c.hatGiong, dapAn: c.dapAn.slug, phaiCo: x });
        assert.deepEqual(tenNv(hg), tenNv(c), `${x}: hạt giống + phaiCo dựng ra ca khác`);
        assert.deepEqual(hg?.quanSat, c.quanSat);
        assert.equal(duoiLamLai(c), `&pc=${x}`);
      }
    }
    assert.ok(laX >= 30 && laX <= 70, `${x}: đáp án là X ${laX}/${N}`);
  }
});

test('v8 GD-1: đá không có đá đi cặp thì chonCaTruc({ phaiCo }) trả null (bên gọi chạy chế độ luyện)', canDl, () => {
  const d = dl!;
  const khong = d.da.filter(coTheLamDapAn).filter((x) => !daCapPhaiCo(d, x.slug).length);
  assert.ok(khong.length > 0);
  for (const x of khong.slice(0, 3)) {
    assert.equal(luyenMotDaDuoc(d, x.slug), false);
    assert.equal(chonCaTruc(d, prng(1), { viTri: 1, phaiCo: x.slug }), null);
  }
  assert.equal(chonCaTruc(d, prng(1), { viTri: 1, phaiCo: 'khong-co-da-nay' }), null);
});

test('v8 GD-2: nhóm luyện được, mỗi ca ≥ 2 nghi vấn thuộc nhóm; corundum, chrysoberyl, spodumene không có', canDl, () => {
  const d = dl!;
  const ds = nhomChoiDuoc(d).map((n) => n.slug);
  assert.deepEqual(nhomLuyenDuoc(d), ds);
  for (const n of ['corundum', 'chrysoberyl', 'spodumene']) {
    assert.ok(!ds.includes(n), `${n} vẫn trong ô Luyện`);
    assert.equal(luyenNhomDuocMo(d, n), false);
    assert.equal(chonCaTruc(d, prng(2), { viTri: 1, nhom: n }), null);
  }
  assert.ok(ds.length >= 3, `chỉ ${ds.length} nhóm`);
  assert.equal(urlLuyenNhom('beryl'), '/phong-kiem-dinh/ca-kiem-dinh/?luyen=nhom:beryl');
  const r = prng(82);
  for (const n of ds) {
    assert.equal(luyenNhomDuoc(d, n), true);
    const duoc = new Set(daLuyenNhom(d, n));
    const daCo = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const vt = 1 + (i % 5);
      if (vt === 1) daCo.clear();
      const c = chonCaTruc(d, r, { viTri: vt, nhom: n, tranh: daCo });
      assert.ok(c, `${n} ca ${i}: null`);
      daCo.add(c.dapAn.slug);
      assert.ok(duoc.has(c.dapAn.slug), `${n}: đáp án ${c.dapAn.slug}`);
      assert.ok(soNghiVanNhom(c, n) >= NGHI_VAN_NHOM_TOI_THIEU, `${n}: ${tenNv(c)}`);
      assert.equal(c.nhomLuyen, n);
      if (i % 6 === 0) {
        const lai = caTuLuu(d, JSON.parse(JSON.stringify(caThanhLuu(c))));
        assert.deepEqual(tenNv(lai), tenNv(c), `${n}: bản lưu dựng ra nghi vấn khác`);
        const hg = taoCaBan(d, undefined, { hatGiong: c.hatGiong, dapAn: c.dapAn.slug, nhom: n });
        assert.deepEqual(tenNv(hg), tenNv(c), `${n}: hạt giống + nhóm dựng ra ca khác`);
      }
    }
  }
});

test('v8 GD-6: mauTap theo lan bắt đầu từ đá khác; 500 hạt giống mỗi lan đều caTapDung', canDl, () => {
  const d = dl!;
  const dau = new Set<string>();
  for (let lan = 0; lan < 4; lan++) {
    dau.add(mauTap(d, prng(7), lan)!.dapAn.slug);
    for (let i = 0; i < 500; i++) {
      const c = mauTap(d, prng(1000 * lan + i), lan);
      assert.ok(c, `lan ${lan} hạt giống ${i}: null`);
      assert.ok(c.tap && caTapDung(c, d.dungCu), `lan ${lan} hạt giống ${i}: ${c.dapAn.slug} không cần đủ hai dụng cụ`);
      assert.equal(c.hinhThuc, 'roi');
      assert.equal(c.dapAnNguonGoc, null);
      assert.equal(c.phaiCo, undefined);
    }
  }
  assert.ok(dau.size >= 2, `lan 0…3 chỉ ra ${[...dau]}`);
});

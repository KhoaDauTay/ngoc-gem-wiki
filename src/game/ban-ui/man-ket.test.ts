// v7 GD-4 (dòng nhầm ở tổng kết ca trực), GD-7 (nhãn nút đóng dấu khi sổ trống); v8 GD-3 (tên Việt), GD-5 (dòng Bậc 2).
// Chạy: node --experimental-strip-types --test src/game/ban-ui/man-ket.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// DOM tối thiểu cho tao(): phần tử có thuộc tính, con, chữ. Chỉ trong test.
type Nut = { the: string; tt: Record<string, string>; con: (Nut | string)[] };
const taoNut = (the: string): Nut & Record<string, unknown> => {
  const n = {
    the, tt: {} as Record<string, string>, con: [] as (Nut | string)[],
    setAttribute(k: string, v: string) { n.tt[k] = v; },
    getAttribute(k: string) { return n.tt[k] ?? null; },
    append(...c: (Nut | string)[]) { n.con.push(...c); },
    addEventListener() {},
  };
  return n;
};
(globalThis as Record<string, unknown>).document = { createElement: taoNut };

const { taoTongKet, taoManKet, dongNham, dongBac, nhanDongDau, kenhNham, linkSoSanh } = await import('./man-ket.ts');
const { DANH_MUC, coTrenMuc } = await import('../../xuong/hop-dong.ts');
const { chonCaTruc, prng, phepDoDuocDung, khopQuanSat, taoCaBan } = await import('../ban.ts');
type DongCa = import('./hop-dong.ts').DongCa;
type DuLieuGame = import('../kiem-dinh.ts').DuLieuGame;

const duyet = (n: Nut | string, f: (x: Nut) => void) => {
  if (typeof n === 'string') return;
  f(n);
  n.con.forEach((c) => duyet(c, f));
};
const chu = (n: Nut | string): string => (typeof n === 'string' ? n : n.con.map(chu).join(''));
const link = (goc: Nut) => {
  const ra: string[] = [];
  duyet(goc, (x) => { if (x.the === 'a') ra.push(x.tt.href!); });
  return ra;
};
/** Dòng chữ ngoài bảng và hàng nút: mọi <p> trực tiếp của khối, trừ hàng cuối. */
const dongChu = (goc: Nut) => goc.con.filter((c): c is Nut => typeof c !== 'string' && c.the === 'p' && !c.tt.class?.includes('mk-cuoi'));

const da = (slug: string) => ({ slug, ten: slug }) as unknown as DongCa['da'];
const dong = (o: Partial<DongCa>): DongCa => ({
  da: da('spinel'), khach: da('spinel'), dung: true, dungLoai: true, doanSai: 0, soDo: 3, toiThieu: 2, diem: 100,
  nguonGoc: null, chonNguonGoc: null, kenhTach: null, ...o,
});

const DU_LIEU = process.env.DU_LIEU_GAME ?? '.vercel/output/static/phong-kiem-dinh/du-lieu.json';
const dl: DuLieuGame | null = fs.existsSync(DU_LIEU) ? JSON.parse(fs.readFileSync(DU_LIEU, 'utf8')) : null;
const canDl = { skip: dl ? false : `chưa có ${DU_LIEU} (chạy npm run build)` };

test('GD-4: 3 đúng, 1 sai lần một, 1 trả mẫu: một dòng nhầm, đúng một link Xưởng', () => {
  const ds = [
    dong({}), dong({}), dong({}),
    dong({ doanSai: 1, diem: 40, kenhTach: 'chietSuat' }),
    dong({ doanSai: 2, dung: false, dungLoai: false, diem: 0, kenhTach: 'luongChiet' }),
  ];
  const goc = taoTongKet(ds, { moi() {} }) as unknown as Nut;
  const xuong = link(goc).filter((h) => h.startsWith('/phong-kiem-dinh/xuong/'));
  assert.equal(xuong.length, 1);
  const ma = /^\/phong-kiem-dinh\/xuong\/([a-z-]+)\/$/.exec(xuong[0]!)?.[1];
  assert.equal(ma, 'khuc-xa-ke');
  const n = dongNham(ds)!;
  assert.equal(n.chu, 'Nhầm ở 2 mẫu: khúc xạ kế tách được.');
  assert.ok(link(goc).includes('/chu-de/kiem-dinh-2-chiet-suat-khuc-xa-ke/'), 'link bài Kiểm định của dụng cụ');
  assert.ok(link(goc).includes('/lich-su/'));
  assert.ok(!link(goc).includes('/phong-kiem-dinh/so-mau/'));
});

test('GD-4: link Xưởng của dụng cụ có trên trang mục', canDl, () => {
  const t = DANH_MUC.find((x) => x.ma === 'khuc-xa-ke')!;
  assert.ok(coTrenMuc(t, dl!.da));
});

test('GD-4: hai mẫu nhầm khác dụng cụ ghi số mẫu', () => {
  const n = dongNham([dong({ doanSai: 1, kenhTach: 'phanCuc' }), dong({ doanSai: 1, kenhTach: 'chietSuat' })])!;
  // Hoà thì theo thứ tự trên bàn (khúc xạ kế trước kính phân cực).
  assert.equal(n.dungCu, 'khuc-xa-ke');
  assert.equal(n.chu, 'Nhầm ở 2 mẫu: khúc xạ kế tách được một mẫu.');
  // Bản lưu cũ không có kenhTach: chỉ đếm, không link Xưởng.
  const cu = dong({ doanSai: 1 });
  delete cu.kenhTach;
  assert.deepEqual(dongNham([cu]), { chu: 'Nhầm ở 1 mẫu.', dungCu: null });
});

test('GD-4: 5 mẫu đúng thì không có dòng nhầm, tổng kết ≤ 3 dòng chữ', () => {
  const ds = [dong({}), dong({}), dong({}), dong({}), dong({})];
  assert.equal(dongNham(ds), null);
  const goc = taoTongKet(ds, { moi() {} }) as unknown as Nut;
  assert.ok(!chu(goc).includes('Nhầm'));
  assert.equal(link(goc).filter((h) => h.startsWith('/phong-kiem-dinh/xuong/')).length, 0);
  assert.ok(dongChu(goc).length <= 3);
  assert.ok(link(goc).includes('/chu-de/kiem-dinh-da-quy/'));
});

test('GD-4: kenhNham là phép đo đầu tiên trên bàn tách được nghi vấn chọn sai', canDl, () => {
  const d = dl!;
  const r = prng(3);
  for (let i = 0; i < 100; i++) {
    const ca = chonCaTruc(d, r, { viTri: 1 + (i % 5) })!;
    const sai = ca.nghiVan.find((x) => x.slug !== ca.dapAn.slug)!;
    const ma = kenhNham(ca, d.dungCu, [sai.slug]);
    const dau = phepDoDuocDung(ca.hinhThuc, d.dungCu).find((m) => khopQuanSat(sai, m, ca.quanSat, d.dungCu) === false);
    assert.equal(ma, dau ?? null);
    assert.equal(kenhNham(ca, d.dungCu, []), null);
  }
});

test('GD-7: nhãn nút kết luận', () => {
  const trong = nhanDongDau('Spinel', 0);
  assert.ok(trong.nut.includes('khi chưa đo'));
  assert.equal(trong.nut, 'Kết luận khi chưa đo: Spinel');
  assert.equal(trong.dong, 'Sổ chưa có phép đo nào.');
  assert.deepEqual(nhanDongDau('Spinel', 1), { nut: 'Kết luận: Spinel', dong: null });
  // Ca tập không đổi; chưa chọn nghi vấn thì như cũ.
  assert.deepEqual(nhanDongDau('Spinel', 0, true), { nut: 'Kết luận: Spinel', dong: null });
  assert.deepEqual(nhanDongDau(null, 0), { nut: 'Chọn một nghi vấn để kết luận', dong: null });
  // Không gợi ý dụng cụ.
  const ten = DANH_MUC.map((t) => t.ten.toLocaleLowerCase('vi'));
  for (const s of [trong.nut, trong.dong!]) assert.ok(!ten.some((t) => s.toLocaleLowerCase('vi').includes(t)), s);
});

test('GD-3: tổng kết có tên Việt dưới tên đá', () => {
  const ruby = { slug: 'hong-ngoc', ten: 'Ruby', tenViet: 'Hồng ngọc' } as unknown as DongCa['da'];
  const goc = taoTongKet([dong({ da: ruby, khach: ruby }), dong({})], { moi() {} }) as unknown as Nut;
  assert.ok(chu(goc).includes('Hồng ngọc'));
  assert.ok(link(goc).includes('/da/hong-ngoc/'));
});

test('GD-3: màn kết đáp án hong-ngoc có "Hồng ngọc"', canDl, () => {
  const d = dl!;
  const ca = taoCaBan(d, prng(7), { dapAn: 'hong-ngoc' });
  assert.ok(ca, 'dựng được ca hong-ngoc');
  for (const ket of ['dung', 'sai'] as const) {
    const goc = taoManKet({
      ca: ca!, dc: d.dungCu, thuTu: [], doanSai: [], loaiTay: [], ket, diem: 0, thu: false, chonNguonGoc: null,
    }, { tiep() {}, hetCa: false }) as unknown as Nut;
    assert.ok(chu(goc).includes('Hồng ngọc'), ket);
  }
});

test('GD-5: dòng Bậc 2 thêm đúng một <p>, số link không đổi', () => {
  const ds = [dong({}), dong({}), dong({}), dong({ doanSai: 1, kenhTach: 'chietSuat' }), dong({})];
  const truoc = taoTongKet(ds, { moi() {} }) as unknown as Nut;
  const td = { bac: 1 as const, lien: 1, can: 3 as const, caTruoc: { dung: 4, tong: 5 } };
  const sau = taoTongKet(ds, { moi() {} }, td) as unknown as Nut;
  const p = (g: Nut) => g.con.filter((c) => typeof c !== 'string' && c.the === 'p').length;
  assert.equal(p(sau), p(truoc) + 1);
  assert.deepEqual(link(sau), link(truoc));
  assert.ok(chu(sau).includes('Bậc 2: 1/3 ca trực liền đúng từ 4/5.'));
  assert.equal(dongBac({ ...td, bac: 2, lien: 3 }), 'Đang ở Bậc 2: mẫu nào cũng cần ít nhất hai phép đo.');
  assert.equal(dongBac({ ...td, lien: 0, caTruoc: null }), 'Bậc 2: 0/3 ca trực liền đúng từ 4/5.');
});

test('Màn kết: chọn sai thì có link "So sánh X và Y", không nhắc dụng cụ; không sai thì không có', canDl, () => {
  const d = dl!;
  const r = prng(11);
  const ten = DANH_MUC.map((t) => t.ten.toLocaleLowerCase('vi'));
  for (let i = 0; i < 40; i++) {
    const ca = chonCaTruc(d, r, { viTri: 1 + (i % 5) })!;
    const sai = ca.nghiVan.find((x) => x.slug !== ca.dapAn.slug)!;
    const man = (doanSai: string[], ket: 'dung' | 'sai') => taoManKet({
      ca, dc: d.dungCu, thuTu: [], doanSai, loaiTay: [], ket, diem: 0, thu: false, chonNguonGoc: null,
    }, { tiep() {}, hetCa: false }) as unknown as Nut;
    const can = `/so-sanh/?a=${sai.slug}&b=${ca.dapAn.slug}`;
    for (const ket of ['dung', 'sai'] as const) {
      const goc = man([sai.slug], ket);
      assert.ok(link(goc).includes(can), `${ket}: ${can}`);
      let a: Nut | undefined;
      duyet(goc, (x) => { if (x.the === 'a' && x.tt.href === can) a = x; });
      const c = chu(a!);
      assert.equal(c, `So sánh ${sai.ten} và ${ca.dapAn.ten}`);
      assert.ok(!ten.some((t) => c.toLocaleLowerCase('vi').includes(t)), c);
    }
    assert.ok(!link(man([], 'dung')).some((h) => h.startsWith('/so-sanh/')), 'không sai thì không có link so sánh');
  }
});

test('linkSoSanh: X là nghi vấn chọn sai đầu tiên; slug lạ hay trùng đáp án thì null', () => {
  const dapAn = { slug: 'hong-ngoc', ten: 'Ruby' };
  const ca = { dapAn, nghiVan: [dapAn, { slug: 'spinel', ten: 'Spinel' }, { slug: 'granat', ten: 'Garnet' }] } as never;
  assert.deepEqual(linkSoSanh(ca, ['la', 'granat', 'spinel']), { href: '/so-sanh/?a=granat&b=hong-ngoc', chu: 'So sánh Garnet và Ruby' });
  assert.equal(linkSoSanh(ca, []), null);
  assert.equal(linkSoSanh(ca, ['hong-ngoc']), null);
  assert.equal(linkSoSanh(ca, ['khong-co']), null);
});

test('Hồ sơ mẫu vật: link chỉ khi ca vừa ghi dòng sổ (k.hoSo), nằm ở hàng cuối', canDl, () => {
  const d = dl!;
  const ca = taoCaBan(d, prng(5), { dapAn: 'hong-ngoc' })!;
  const k = { ca, dc: d.dungCu, thuTu: [], doanSai: [], loaiTay: [], ket: 'dung' as const, diem: 0, thu: false, chonNguonGoc: null };
  const co = taoManKet({ ...k, hoSo: '/phong-kiem-dinh/ho-so/?da=hong-ngoc#mau-ca' }, { tiep() {}, hetCa: false }) as unknown as Nut;
  const khong = taoManKet(k, { tiep() {}, hetCa: false }) as unknown as Nut;
  assert.ok(link(co).includes('/phong-kiem-dinh/ho-so/?da=hong-ngoc#mau-ca'));
  assert.ok(!link(khong).some((h) => h.startsWith('/phong-kiem-dinh/ho-so/')));
  assert.deepEqual(dongChu(co).length, dongChu(khong).length, 'không thêm dòng chữ');
});

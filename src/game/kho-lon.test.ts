// Thử kho lớn (IndexedDB qua idb-keyval) bằng lớp lưu giả: node --test src/game/kho-lon.test.ts
// Không có IndexedDB thật: taoKhoLon nhận NenKho tiêm vào, localStorage giả, hẹn giờ tay để thấy gộp ghi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { taoKhoLon, KHOA_DA_CHUYEN, type NenKho, type KenhKho } from './kho-lon.ts';

class KhoGia {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
}
class NenGia implements NenKho {
  m = new Map<string, unknown>();
  lanGhi = 0;
  loi = false;
  async getMany(k: string[]) { if (this.loi) throw new Error('chặn'); return k.map((x) => this.m.get(x)); }
  async setMany(ds: [string, unknown][]) { if (this.loi) throw new Error('chặn'); this.lanGhi++; for (const [k, v] of ds) this.m.set(k, v); }
  async delMany(k: string[]) { if (this.loi) throw new Error('chặn'); this.lanGhi++; for (const x of k) this.m.delete(x); }
}
/** Hẹn giờ tay: chay() chạy mọi việc đang hẹn. */
function henTay() {
  let ds: (() => void)[] = [];
  return {
    hen: (f: () => void) => { ds.push(f); return f; },
    huyHen: (h: unknown) => { ds = ds.filter((f) => f !== h); },
    soCho: () => ds.length,
    chay: async () => { const c = ds; ds = []; c.forEach((f) => f()); await new Promise((r) => setTimeout(r, 0)); },
  };
}
const KHOA = ['ngoc-lich-su', 'ngoc-ho-so'];
function tao(nen: NenKho | null, cu = new KhoGia(), them: Partial<Parameters<typeof taoKhoLon>[0]> = {}) {
  const h = henTay();
  const kho = taoKhoLon({ khoa: KHOA, nen: () => nen, cu: () => cu, hen: h.hen, huyHen: h.huyHen, ...them });
  return { kho, cu, h };
}

test('di trú: lần nạp đầu chép localStorage sang, đánh dấu, xoá bản cũ; lần sau không chép lại', async () => {
  const nen = new NenGia();
  const cu = new KhoGia();
  cu.setItem('ngoc-lich-su', '{"cu":1}');
  cu.setItem('khac', 'x');
  const { kho } = tao(nen, cu);
  assert.equal(kho.cheDo, 'cho');
  await kho.nap();
  assert.equal(kho.cheDo, 'idb');
  assert.equal(nen.m.get('ngoc-lich-su'), '{"cu":1}');
  assert.equal(nen.m.has('ngoc-ho-so'), false, 'localStorage không có thì không chép gì');
  assert.deepEqual(nen.m.get(KHOA_DA_CHUYEN), KHOA);
  assert.equal(cu.getItem('ngoc-lich-su'), null, 'xoá bản localStorage sau khi chép');
  assert.equal(cu.getItem('khac'), 'x', 'khoá không thuộc kho lớn giữ nguyên');
  assert.equal(kho.getItem('ngoc-lich-su'), '{"cu":1}');
  // Lần sau (trang khác): IndexedDB đã có bản mới hơn, localStorage còn bản cũ: không chép đè.
  nen.m.set('ngoc-lich-su', '{"moi":1}');
  // Hồ sơ đã đánh dấu chuyển: localStorage có thêm cũng không chép (bản cũ bỏ lại), và bị xoá.
  cu.setItem('ngoc-ho-so', '{"cu":2}');
  const ghiTruoc = nen.lanGhi;
  const b = tao(nen, cu).kho;
  await b.nap();
  assert.equal(b.getItem('ngoc-lich-su'), '{"moi":1}');
  assert.equal(b.getItem('ngoc-ho-so'), null);
  assert.equal(nen.lanGhi, ghiTruoc, 'không ghi gì khi đã chuyển');
  assert.equal(cu.getItem('ngoc-ho-so'), null);
});

test('gộp ghi: nhiều lần setItem liền nhau thành một lần ghi IndexedDB, RAM đổi ngay', async () => {
  const nen = new NenGia();
  const { kho, cu, h } = tao(nen);
  await kho.nap();
  const truoc = nen.lanGhi;
  for (let i = 0; i < 20; i++) kho.setItem('ngoc-lich-su', `{"i":${i}}`);
  kho.setItem('ngoc-ho-so', '{"h":1}');
  assert.equal(kho.getItem('ngoc-lich-su'), '{"i":19}', 'đọc ngay thấy bản mới');
  assert.equal(nen.lanGhi, truoc, 'chưa ghi xuống');
  assert.equal(h.soCho(), 1, 'chỉ một hẹn ghi');
  await h.chay();
  await kho.ghiNgay();
  assert.equal(nen.lanGhi, truoc + 1);
  assert.equal(nen.m.get('ngoc-lich-su'), '{"i":19}');
  assert.equal(nen.m.get('ngoc-ho-so'), '{"h":1}');
  assert.equal(cu.getItem('ngoc-lich-su'), null, 'không ghi localStorage');
  kho.removeItem('ngoc-ho-so');
  await kho.ghiNgay();
  assert.equal(nen.m.has('ngoc-ho-so'), false);
  // Khoá không thuộc kho lớn đi thẳng localStorage.
  kho.setItem('ngoc-pkd-v2', '{}');
  assert.equal(cu.getItem('ngoc-pkd-v2'), '{}');
});

test('ghi trong lúc đang nạp: gộp với bản đọc được theo luật gộp, rồi ghi xuống', async () => {
  const nen = new NenGia();
  nen.m.set('ngoc-lich-su', 'a');
  nen.m.set(KHOA_DA_CHUYEN, KHOA);
  const { kho } = tao(nen);
  kho.datHopNhat('ngoc-lich-su', (n, r) => `${n}+${r}`);
  const hua = kho.nap();
  kho.setItem('ngoc-lich-su', 'b');
  kho.setItem('ngoc-ho-so', 'h');
  await hua;
  await kho.ghiNgay();
  assert.equal(kho.getItem('ngoc-lich-su'), 'a+b');
  assert.equal(nen.m.get('ngoc-lich-su'), 'a+b');
  assert.equal(nen.m.get('ngoc-ho-so'), 'h', 'không có luật gộp: bản RAM thắng');
});

test('không có IndexedDB: đọc ghi thẳng localStorage, lỗi ghi ném ra như Storage', () => {
  const cu = new KhoGia();
  const { kho } = tao(null, cu);
  assert.equal(kho.cheDo, 'local');
  kho.setItem('ngoc-lich-su', 'x');
  assert.equal(cu.getItem('ngoc-lich-su'), 'x');
  assert.equal(kho.getItem('ngoc-lich-su'), 'x');
  const chan = taoKhoLon({ khoa: KHOA, nen: () => null, cu: () => { throw new Error('SecurityError'); } });
  assert.equal(chan.getItem('ngoc-lich-su'), null);
  assert.throws(() => chan.setItem('ngoc-lich-su', 'x'));
});

test('IndexedDB lỗi khi mở: về localStorage, đổ phần đã ghi lúc chờ', async () => {
  const nen = new NenGia();
  nen.loi = true;
  const { kho, cu } = tao(nen);
  kho.setItem('ngoc-lich-su', 'cho');
  await kho.nap();
  assert.equal(kho.cheDo, 'local');
  assert.equal(cu.getItem('ngoc-lich-su'), 'cho');
  kho.setItem('ngoc-ho-so', 'h');
  assert.equal(cu.getItem('ngoc-ho-so'), 'h');
});

test('IndexedDB treo: quá hạn thì về localStorage', async () => {
  const nen: NenKho = { getMany: () => new Promise(() => {}), setMany: async () => {}, delMany: async () => {} };
  const { kho } = tao(nen, new KhoGia(), { han: 20 });
  await kho.nap();
  assert.equal(kho.cheDo, 'local');
});

test('hai tab: ghi xong báo qua kênh, tab kia đọc lại và báo đổi; khoá đang ghi dở thì gộp', async () => {
  const nen = new NenGia();
  const nghe: ((k: string[]) => void)[] = [];
  const kenh: KenhKho = { gui: (k) => nghe.forEach((f) => f(k)), nghe: (f) => { nghe.push(f); } };
  const doiB: string[] = [];
  const A = tao(nen, new KhoGia(), { kenh });
  const B = tao(nen, new KhoGia(), { kenh, baoDoi: (k) => doiB.push(k) });
  await A.kho.nap();
  await B.kho.nap();
  A.kho.setItem('ngoc-ho-so', 'tu-A');
  await A.kho.ghiNgay();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(B.kho.getItem('ngoc-ho-so'), 'tu-A');
  assert.deepEqual(doiB, ['ngoc-ho-so']);
  // B đang có bản chưa ghi của sổ, A ghi sổ: B gộp rồi ghi lại bản gộp.
  B.kho.datHopNhat('ngoc-lich-su', (n, r) => [...new Set([...n.split(','), ...r.split(',')])].sort().join(','));
  A.kho.datHopNhat('ngoc-lich-su', (n, r) => [...new Set([...n.split(','), ...r.split(',')])].sort().join(','));
  B.kho.setItem('ngoc-lich-su', 'b1');
  A.kho.setItem('ngoc-lich-su', 'a1');
  await A.kho.ghiNgay();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(B.kho.getItem('ngoc-lich-su'), 'a1,b1');
  await B.kho.ghiNgay();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(nen.m.get('ngoc-lich-su'), 'a1,b1');
  assert.equal(A.kho.getItem('ngoc-lich-su'), 'a1,b1', 'A đọc lại bản gộp');
  // Đọc lại khi tab hiện lại (không có kênh): thấy bản tab khác ghi.
  nen.m.set('ngoc-ho-so', 'ngoai');
  assert.deepEqual(await A.kho.napLai(), ['ngoc-ho-so']);
  assert.equal(A.kho.getItem('ngoc-ho-so'), 'ngoai');
});

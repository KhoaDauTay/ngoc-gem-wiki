// Hợp đồng Xưởng v3 (PD-1, PD-10): 16 dụng cụ khai khaiDo; trạng thái đầu chưa đo, sau một thao tác đo thì đo.
// Chạy: node --experimental-strip-types --test src/xuong/hop-dong.test.ts
import { register } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';

// Module dụng cụ được Vite dựng; chạy trong node cần hai chỗ vá, chỉ trong test:
// - import tương đối không đuôi (vd. luu.ts → '../game/lien-ket-url') thử thêm '.ts';
// - import.meta.glob (nap.ts) thay bằng hàm trả bảng rỗng.
const MOC = `
const DUOI = ['.ts', '.mts', '.js', '.mjs', '.json'];
export async function resolve(s, c, next) {
  try { return await next(s, c); } catch (e) {
    const tuongDoi = s.startsWith('./') || s.startsWith('../');
    if (e && e.code === 'ERR_MODULE_NOT_FOUND' && tuongDoi && !DUOI.some((d) => s.endsWith(d))) return next(s + '.ts', c);
    throw e;
  }
}
export async function load(u, c, next) {
  const r = await next(u, c);
  if (!u.endsWith('.ts') || r.source == null) return r;
  const src = typeof r.source === 'string' ? r.source : new TextDecoder().decode(r.source);
  if (!src.includes('import.meta.glob')) return r;
  return { ...r, source: src.split('import.meta.glob').join('globalThis.__xgGlob') };
}`;
register(`data:text/javascript,${encodeURIComponent(MOC)}`);
(globalThis as Record<string, unknown>).__xgGlob = () => ({});

const { DANH_MUC, taoTheoDoiDo } = await import('./hop-dong.ts');
type KhaiDo<T = unknown> = import('./hop-dong.ts').KhaiDo<T>;

const MA = DANH_MUC.map((t) => t.ma).filter((m) => m !== 'phan-loai' && m !== 'phan-cap');

test('Xưởng có đúng 16 dụng cụ', () => {
  assert.equal(MA.length, 16);
});

for (const ma of MA) {
  test(`${ma}: khaiDo — đầu chưa đo, sau một thao tác đo thì đo`, async () => {
    const mod = (await import(`./dung-cu/${ma}.ts`)) as { default: { khaiDo?: KhaiDo } };
    const k = mod.default.khaiDo;
    assert.ok(k, `${ma}.ts chưa khai khaiDo trong export default`);
    assert.equal(typeof k.daDo, 'function');
    assert.equal(typeof k.thaoTacDo, 'function');
    const dau = structuredClone(k.trangThaiDau);
    assert.deepEqual(dau, k.trangThaiDau, 'trangThaiDau phải là dữ liệu thường');
    assert.equal(k.daDo(dau), false, 'trạng thái đầu không được tính là đã đo');
    const sau = k.thaoTacDo(dau);
    assert.deepEqual(dau, k.trangThaiDau, 'thaoTacDo không được sửa trạng thái cũ');
    assert.equal(k.daDo(sau), true, 'sau một thao tác đo phải tính là đã đo');
    assert.deepEqual(structuredClone(sau), sau, 'trạng thái sau thao tác phải là dữ liệu thường');
  });
}

// ---------- Bộ theo dõi của khung ----------
type TT = { daKeo: boolean };
const KHAI: KhaiDo<TT> = { trangThaiDau: { daKeo: false }, thaoTacDo: () => ({ daKeo: true }), daDo: (t) => t.daKeo };

test('taoTheoDoiDo: chưa đo thì không ghi, đo lần đầu thì ghi', () => {
  const ghi: string[] = [];
  const td = taoTheoDoiDo(KHAI, (s) => ghi.push(s), 0);
  td.bao({ daKeo: false }, 'n 1,544');
  td.bao({ daKeo: false }, null);
  assert.deepEqual(ghi, []);
  assert.equal(td.daDo, false);
  td.bao({ daKeo: true }, 'n 1,544');
  assert.deepEqual(ghi, ['n 1,544']);
  assert.equal(td.daDo, true);
});

test('taoTheoDoiDo: câu không đổi thì không ghi lại; câu đổi thì ghi; datLai khi đổi đá', () => {
  const ghi: string[] = [];
  const td = taoTheoDoiDo(KHAI, (s) => ghi.push(s), 0);
  td.bao({ daKeo: true }, 'a');
  td.bao({ daKeo: true }, 'a');
  td.bao({ daKeo: true }, 'b');
  td.bao({ daKeo: true }, null);
  assert.deepEqual(ghi, ['a', 'b']);
  td.datLai();
  assert.equal(td.daDo, false);
  td.bao({ daKeo: true }, 'b');
  assert.deepEqual(ghi, ['a', 'b', 'b']);
});

test('taoTheoDoiDo: daDo ném lỗi thì coi như chưa đo', () => {
  const ghi: string[] = [];
  const td = taoTheoDoiDo<TT>({ ...KHAI, daDo: () => { throw new Error('x'); } }, (s) => ghi.push(s), 0);
  td.bao({ daKeo: true }, 'a');
  assert.deepEqual(ghi, []);
});

test('taoTheoDoiDo: gom các lần báo liền nhau, chỉ ghi câu cuối', async () => {
  const ghi: string[] = [];
  const td = taoTheoDoiDo(KHAI, (s) => ghi.push(s), 20);
  td.bao({ daKeo: true }, 'a');
  td.bao({ daKeo: true }, 'b');
  td.bao({ daKeo: true }, 'c');
  assert.deepEqual(ghi, []);
  await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(ghi, ['c']);
  // Trạng thái lùi về chưa đo trong lúc chờ: huỷ lần ghi đang hẹn.
  td.bao({ daKeo: true }, 'd');
  td.bao({ daKeo: false }, 'd');
  await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(ghi, ['c']);
  td.huy();
});

// v5 3D-Đ14: nhãn mẫu vật trên bàn chỉ ghi mã ca và hình thức, không lộ tên đá; chữ đủ tương phản trên thẻ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chuNhanMau, HINH_NHAN, MAU_NHAN } from '../nen/chu-canvas.ts';

const THU_MUC_DA = join(import.meta.dirname, '..', '..', 'content', 'da');

/** Tên (ten, tenEn) của mọi bài đá, chữ thường. */
function tenDa(): string[] {
  const ds: string[] = [];
  for (const f of readdirSync(THU_MUC_DA)) {
    if (!f.endsWith('.mdoc')) continue;
    const dau = readFileSync(join(THU_MUC_DA, f), 'utf8').split(/^---\s*$/m)[1] ?? '';
    for (const m of dau.matchAll(/^(ten|tenEn):\s*(.+)$/gm)) {
      const t = m[2]!.trim().replace(/^['"]|['"]$/g, '').toLocaleLowerCase('vi');
      if (t) ds.push(t);
    }
    ds.push(f.replace(/\.mdoc$/, '').replace(/-/g, ' '));
  }
  return ds;
}

test('chuNhanMau: chuỗi nhãn không chứa tên của đá nào', () => {
  const ten = tenDa();
  assert.ok(ten.length >= 107 * 2, `đọc được ${ten.length} tên`);
  const hinh = [...Object.keys(HINH_NHAN), 'la', ''];
  const ma: (string | number | null | undefined)[] = [undefined, null, 0, 7, 4294967295, '123456', 'opal', 'ruby-99', 'Thạch anh tím 12'];
  for (const h of hinh) {
    for (const m of ma) {
      const chu = chuNhanMau({ maCa: m, hinhThuc: h }).join(' ').toLocaleLowerCase('vi');
      for (const t of ten) assert.ok(!chu.includes(t), `"${chu}" chứa tên đá "${t}"`);
    }
  }
});

test('chuNhanMau: mã ca chỉ giữ chữ số; hình thức lạ bỏ dòng', () => {
  assert.deepEqual(chuNhanMau({ maCa: 3489123456, hinhThuc: 'tho' }), ['Mã ca 3489123456', 'Đá thô, chưa mài']);
  assert.deepEqual(chuNhanMau({ maCa: 'ruby', hinhThuc: 'roi' }), ['Đá rời, đã mài giác']);
  assert.deepEqual(chuNhanMau({ hinhThuc: 'la' }), []);
  assert.deepEqual(chuNhanMau({ maCa: 12, hinhThuc: 'toString' }), ['Mã ca 12']);
});

/** Độ chói tương đối WCAG của màu #rrggbb, nhân hệ số sáng tuyến tính k (vật liệu nhãn dịu bớt). */
function doChoi(hex: string, k = 1) {
  const n = Number.parseInt(hex.slice(1), 16);
  const kenh = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * k;
  });
  return 0.2126 * kenh[0]! + 0.7152 * kenh[1]! + 0.0722 * kenh[2]!;
}
const tiSo = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

test('nhãn mẫu vật: chữ trên thẻ ≥ 4,5:1, cả khi vật liệu dịu còn 0,86', () => {
  for (const k of [1, 0.86]) {
    for (const chu of [MAU_NHAN.chu, MAU_NHAN.phu]) {
      const r = tiSo(doChoi(MAU_NHAN.nen, k), doChoi(chu, k));
      assert.ok(r >= 4.5, `${chu} trên ${MAU_NHAN.nen} × ${k}: ${r.toFixed(2)}`);
    }
  }
});

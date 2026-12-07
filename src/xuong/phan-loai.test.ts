// Bàn phân loại: dụng cụ bài không ghi gì cho cả bàn.
// Chạy: node --experimental-strip-types --test src/xuong/phan-loai.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HANG, hangKhongGhi, type HangDungCu, type KetQuaO, type KhayBan, type KieuO } from './phan-loai.ts';

const mau = (id: string, kieu: Partial<Record<HangDungCu, KieuO>>) => ({
  id, ten: id, khay: 'tu-nhien' as const, slugDa: 'x', href: '#', laDaKhac: false,
  ketQua: Object.fromEntries(HANG.map((h) => [h.ma, { kieu: kieu[h.ma] ?? 'khong-ghi', cau: [] } satisfies KetQuaO])) as unknown as Record<HangDungCu, KetQuaO>,
});
const khay = (...m: ReturnType<typeof mau>[]): KhayBan => ({ ma: 'tu-nhien', ten: '', laGi: '', bai: { ten: '', href: '' }, mau: m });

test('bàn rỗng: không mờ dụng cụ nào', () => {
  assert.equal(hangKhongGhi([]).size, 0);
});

test('chỉ mờ dụng cụ mà mọi mẫu đều "khong-ghi"', () => {
  const ban = [
    khay(mau('a', { 'khuc-xa-ke': 'thay' })),
    { ...khay(mau('b', { uv: 'lab', 'phan-cuc': 'khong-dung' }), mau('c', { 'quang-pho': 'chua-phat-hien' })), ma: 'tong-hop' as const },
  ];
  assert.deepEqual([...hangKhongGhi(ban)].sort(), ['chat-long', 'kinh-lup', 'luong-sac']);
});

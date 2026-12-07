// Tên hiển thị của một đá: tên chính (quốc tế) và tên Việt (`tenViet`) nếu có.
// Hàm thuần, không import gì: dùng được lúc build (Astro) và trong script phía trình duyệt.

export type CoTen = { ten: string; tenViet?: string | null };

const giongNhau = (a: string, b: string) => a.normalize('NFC').toLocaleLowerCase('vi') === b.normalize('NFC').toLocaleLowerCase('vi');

/** Tên Việt khác tên chính, đã cắt khoảng trắng; không có thì undefined. */
export function tenVietRieng(d: CoTen): string | undefined {
  const v = d.tenViet?.trim();
  return v && !giongNhau(v, d.ten.trim()) ? v : undefined;
}

/** "Ruby (Hồng ngọc)" khi có tên Việt, không thì "Ruby". Dùng cho `<option>`, nút lọc, chú giải, danh sách một dòng. */
export function tenDayDu(d: CoTen): string {
  const v = tenVietRieng(d);
  return v ? `${d.ten} (${v})` : d.ten;
}

/** Tên hai dòng: `chinh` là tên quốc tế, `phu` là tên Việt (hiện nhỏ bên dưới). */
export function tenHaiDong(d: CoTen): { chinh: string; phu?: string } {
  const phu = tenVietRieng(d);
  return phu ? { chinh: d.ten, phu } : { chinh: d.ten };
}

/** Sắp theo tên Việt; đá không có tên Việt xếp theo tên chính, chung một dãy chữ cái. */
export function soTenViet(a: CoTen, b: CoTen): number {
  return (tenVietRieng(a) ?? a.ten).localeCompare(tenVietRieng(b) ?? b.ten, 'vi');
}

/** Sắp theo tên chính (tên quốc tế), thứ tự chữ cái tiếng Việt. */
export function soTenChinh(a: CoTen, b: CoTen): number {
  return a.ten.localeCompare(b.ten, 'vi');
}

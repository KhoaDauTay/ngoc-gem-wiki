// Dữ liệu dùng chung cho bảng so sánh (BangSoSanh.astro) và trang /so-sanh/ (HTML + /so-sanh/du-lieu.json),
// để các hàng thông số và cặp "dễ nhầm" chỉ định nghĩa một lần.
import { getCollection, type CollectionEntry } from 'astro:content';
import { MAU_SAC } from './lua-chon';
import { khopDeNham } from './trang-da';
import { tenDayDu } from './ten-da';

type Da = CollectionEntry<'da'>;
/** Giá trị một ô. ghiChu = ô "không áp dụng" (chữ ghi chú thay cho số liệu), hiện khác ô thiếu số liệu. */
export type O = { chu: string; ghiChu?: boolean };
export type Hang = { khoa: string; nhan: string; lay: (d: Da) => O | undefined };

const chu = (s: string | undefined | null): O | undefined => (s ? { chu: s } : undefined);

export async function layHang(): Promise<Hang[]> {
  const tenNhom = new Map((await getCollection('nhom')).map((n) => [n.id, n.data.ten]));
  return [
    // Đá chưa xếp vào nhóm nào: ghi rõ thay cho "—" (dấu — là thiếu số liệu).
    { khoa: 'nhom', nhan: 'Nhóm', lay: (d) => (d.data.nhom ? chu(tenNhom.get(d.data.nhom)) : { chu: 'Chưa xếp nhóm', ghiChu: true }) },
    { khoa: 'congThuc', nhan: 'Công thức', lay: (d) => chu(d.data.thongSo.congThuc) },
    { khoa: 'doCung', nhan: 'Độ cứng Mohs', lay: (d) => chu(d.data.thongSo.doCung) },
    { khoa: 'chietSuat', nhan: 'Chiết suất', lay: (d) => chu(d.data.thongSo.chietSuat) },
    { khoa: 'tyTrong', nhan: 'Tỷ trọng', lay: (d) => chu(d.data.thongSo.tyTrong) },
    {
      khoa: 'heTinhThe',
      nhan: 'Hệ tinh thể',
      lay: (d) => {
        if (d.data.thongSo.heTinhThe) return { chu: d.data.thongSo.heTinhThe };
        // Trường tuỳ chọn heTinhTheGhiChu (N1): đá không có một hệ duy nhất.
        const g = (d.data.thongSo as { heTinhTheGhiChu?: string | null })?.heTinhTheGhiChu;
        return g ? { chu: g, ghiChu: true } : undefined;
      },
    },
    { khoa: 'anh', nhan: 'Ánh', lay: (d) => chu(d.data.thongSo.anh) },
    {
      khoa: 'mau',
      nhan: 'Màu thường gặp',
      lay: (d) => chu(MAU_SAC.filter((m) => d.data.mauSac.includes(m.value)).map((m) => m.label).join(', ')),
    },
  ];
}

/** Một mục deNham đã nối được với trang đá và có chữ cách phân biệt. tu = trang chứa mục, toi = đá bị nhầm. */
export type CapNham = { tu: string; toi: string; ten: string; cachPhanBiet: string };

export async function layCapNham(ds: Da[]): Promise<CapNham[]> {
  const kq: CapNham[] = [];
  for (const d of ds) {
    for (const m of await khopDeNham(d)) {
      if (m.trang && m.cachPhanBiet?.trim()) kq.push({ tu: d.id, toi: m.trang.id, ten: m.ten, cachPhanBiet: m.cachPhanBiet.trim() });
    }
  }
  return kq;
}

/**
 * Chip "Cặp hay nhầm": cặp không thứ tự, ưu tiên cặp được nhắc cả hai chiều, rồi theo tên đá.
 * Thứ tự cố định để HTML không đổi giữa các lần build.
 */
export function chonCapHayNham(cap: CapNham[], ds: Da[], soLuong = 8) {
  const ten = new Map(ds.map((d) => [d.id, d.data.ten]));
  // Chữ trên chip: tên đầy đủ "Ruby (Hồng ngọc)" (v8 PD-1); thứ tự vẫn theo tên chính.
  const tenChip = new Map(ds.map((d) => [d.id, tenDayDu(d.data)]));
  const nhom = new Map<string, { a: string; b: string; chieu: Set<string> }>();
  for (const c of cap) {
    const [a, b] = [c.tu, c.toi].sort();
    const k = `${a}|${b}`;
    const g = nhom.get(k) ?? { a: c.tu, b: c.toi, chieu: new Set<string>() };
    g.chieu.add(c.tu);
    nhom.set(k, g);
  }
  // Đá được nhắc trong nhiều cặp dễ nhầm (hồng ngọc, ngọc lục bảo…) là đá người đọc hay gặp: xếp cặp của chúng lên trước.
  const soLan = new Map<string, number>();
  for (const c of cap) for (const id of [c.tu, c.toi]) soLan.set(id, (soLan.get(id) ?? 0) + 1);
  const diem = (g: { a: string; b: string }) => Math.min(soLan.get(g.a) ?? 0, soLan.get(g.b) ?? 0);
  const xep = [...nhom.values()].sort(
    (x, y) => y.chieu.size - x.chieu.size || diem(y) - diem(x) || (ten.get(x.a) ?? '').localeCompare(ten.get(y.a) ?? '', 'vi') || (ten.get(x.b) ?? '').localeCompare(ten.get(y.b) ?? '', 'vi'),
  );
  // Mỗi đá xuất hiện ở tối đa một chip khi còn đủ cặp, để 8 chip phủ nhiều đá khác nhau.
  const da = new Set<string>();
  const chon = xep.filter((g) => {
    if (da.has(g.a) || da.has(g.b)) return false;
    da.add(g.a).add(g.b);
    return true;
  });
  for (const g of xep) if (chon.length < soLuong && !chon.includes(g)) chon.push(g);
  return chon
    .slice(0, soLuong)
    .map((g) => ({ a: g.a, b: g.b, tenA: tenChip.get(g.a) ?? g.a, tenB: tenChip.get(g.b) ?? g.b }));
}

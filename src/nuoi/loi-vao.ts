// Lối vào Bàn nuôi tinh thể từ trang đá, Kho đá, trang mỏ. Hàm thuần (không astro:content), dùng lúc build. Test: loi-vao.test.ts.
// Mỗi kết quả có `da` (và không `khongMoc`) cho một link mở bàn đúng tổ hợp kệ ra kết quả đó. Kết quả đầu tiên khớp thắng,
// nên chỉ giữ link khi tổ hợp dựng từ điều kiện thật sự chọn ra chính kết quả ấy.
import { chonKetQua, docThem, vietThem, type ChatNuoi, type DieuKienNac, type Nac } from './logic.ts';

export const URL_BAN_NUOI = '/phong-kiem-dinh/nuoi-tinh-the/';

export type MoiTruongVao = {
  id: string;
  ten: string;
  nhanh: string;
  thuTu?: number;
  mo?: readonly string[] | null;
  chat: readonly ChatNuoi[];
  ketQua: readonly { ten: string; da?: string | null; khongMoc?: boolean | null; dieuKien?: readonly { chat: string; nac: DieuKienNac }[] | null }[];
};

/** `chiSo`: vị trí kết quả trong `ketQua` của môi trường (tên kết quả có thể trùng, vd. hai cách nuôi cùng một đá). */
export type LoiVao = { mt: string; tenMt: string; nhanh: string; tenKetQua: string; chiSo: number; href: string };

/** Thứ tự như trang bàn: thuTu rồi tên. */
export function xepMoiTruong<T extends Pick<MoiTruongVao, 'ten' | 'thuTu'>>(ds: readonly T[]): T[] {
  return [...ds].sort((a, b) => (a.thuTu ?? 0) - (b.thuTu ?? 0) || a.ten.localeCompare(b.ten, 'vi'));
}

export function urlBanNuoi(mt: string, them?: string): string {
  const q = new URLSearchParams({ mt });
  // Luôn ghi them= (kể cả rỗng): thiếu tham số thì bàn lấy nấc mặc định của kệ, rỗng nghĩa là kệ trống.
  if (them !== undefined) q.set('them', them);
  return `${URL_BAN_NUOI}?${q}`;
}

/** Tổ hợp kệ ra đúng kết quả `i`: "có" thử "chút ít" trước, rồi lần lượt đổi sang "nhiều"; chất không nêu là "không có". */
function themCho(mt: MoiTruongVao, i: number): string | null {
  const ds = mt.ketQua.map((k) => ({ dieuKien: [...(k.dieuKien ?? [])] }));
  const dk = ds[i].dieuKien;
  const co = dk.filter((d) => d.nac === 'co').map((d) => d.chat);
  const soCo = Math.min(co.length, 10);
  for (let m = 0; m < 2 ** soCo; m++) {
    const nac: Record<string, Nac> = Object.fromEntries(mt.chat.map((c) => [c.ma, 'khong' as Nac]));
    for (const d of dk) {
      if (d.nac !== 'co') nac[d.chat] = d.nac;
      else { const j = co.indexOf(d.chat); nac[d.chat] = j < soCo && (m >> j) & 1 ? 'nhieu' : 'it'; }
    }
    const them = vietThem(nac, mt.chat);
    if (chonKetQua(ds, docThem(them, mt.chat)) === ds[i]) return them;
  }
  return null;
}

/** Mọi lối vào cho một đá, theo thứ tự môi trường (thuTu, tên) rồi thứ tự kết quả. */
export function loiVaoCuaDa(ds: readonly MoiTruongVao[], slug: string): LoiVao[] {
  const ra: LoiVao[] = [];
  for (const mt of xepMoiTruong(ds)) {
    mt.ketQua.forEach((k, i) => {
      if (k.da !== slug || k.khongMoc) return;
      const them = themCho(mt, i);
      if (them !== null) ra.push({ mt: mt.id, tenMt: mt.ten, nhanh: mt.nhanh, tenKetQua: k.ten, chiSo: i, href: urlBanNuoi(mt.id, them) });
    });
  }
  return ra;
}

/**
 * Một lối vào mỗi nhánh (tự nhiên trước, phòng lab sau) cho nút ở trang đá và Kho.
 * Trong môi trường đầu tiên của nhánh, chọn kết quả ít điều kiện nhất (ca cơ bản, vd. spinel dư nhôm thay vì spinel đỏ bị nứt).
 */
export function loiVaoTheoNhanh(ds: readonly MoiTruongVao[], slug: string): LoiVao[] {
  const tat = loiVaoCuaDa(ds, slug);
  const soDk = (l: LoiVao) => ds.find((m) => m.id === l.mt)?.ketQua[l.chiSo]?.dieuKien?.length ?? 0;
  const nhanh = [...new Set(tat.map((l) => l.nhanh))].sort((a, b) => (a === 'tu-nhien' ? -1 : b === 'tu-nhien' ? 1 : a.localeCompare(b)));
  return nhanh.map((n) => {
    const cung = tat.filter((l) => l.nhanh === n);
    const dau = cung.filter((l) => l.mt === cung[0].mt);
    return dau.reduce((tot, l) => (soDk(l) < soDk(tot) ? l : tot));
  });
}

/** Môi trường gắn với một mỏ Việt Nam (trường `mo`), theo thứ tự trang bàn. */
export function moiTruongCuaMo<T extends MoiTruongVao>(ds: readonly T[], mo: string): { mt: string; tenMt: string; nhanh: string; href: string }[] {
  return xepMoiTruong(ds.filter((m) => (m.mo ?? []).includes(mo))).map((m) => ({ mt: m.id, tenMt: m.ten, nhanh: m.nhanh, href: urlBanNuoi(m.id) }));
}

/** Chữ nút theo nhánh. */
export function chuNutNuoi(nhanh: string): string {
  return nhanh === 'phong-lab' ? 'Xem đá này được nuôi trong phòng lab' : 'Xem đá này hình thành thế nào';
}

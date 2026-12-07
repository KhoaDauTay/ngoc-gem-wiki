// Cắt dữ liệu game theo chế độ (P3, kiểm web 2026-12-04): mỗi trang chỉ tải phần mình cần.
// /phong-kiem-dinh/du-lieu.json vẫn là bản đầy đủ cho script (mo-phong-ban.mts, bao-cao-thong-so.mjs).
// Thuần TS (không đọc astro:content) để script so được bản cắt với bản đầy đủ.
import type { DaGame, DuLieuGame } from './kiem-dinh.ts';
import { mucThatGia, type Diem, type MucThatGia, type ThuatNgu } from './cau-hoi.ts';

export const CHE_DO_DU_LIEU = ['ban', 'that-gia', 'thuat-ngu', 'nguon-goc'] as const;
export type CheDoDuLieu = (typeof CHE_DO_DU_LIEU)[number];
export const urlDuLieu = (cd: CheDoDuLieu) => `/phong-kiem-dinh/du-lieu-${cd}.json`;

const vo = (dl: DuLieuGame) => ({ phienBan: dl.phienBan, taoLuc: dl.taoLuc, canhBao: [] as string[] });

/**
 * Ca kiểm định: bỏ trường bàn không đọc (xuLy, noiXuatHien, nuocNhac, baoTheGoc) và mục deNham không khớp
 * trang đá nào (daDeNham, doanPhanBiet chỉ đọc mục có daKhop). Giữ `mo` của đá và danh sách `dl.mo` cho ô Luyện mỏ
 * (v5 GD-10). Thứ tự đá giữ nguyên để mã ca dựng lại đúng. Cờ hình (banTrong, anhLabrador) đi theo `con`, cả `tenViet`
 * (v8 GD-3: dòng tên Việt ở thẻ nghi vấn, lời khách khai, màn kết).
 */
export function catBan(dl: DuLieuGame): DuLieuGame {
  const da = dl.da.map((d): DaGame => {
    const { xuLy: _x, noiXuatHien: _n, nuocNhac: _q, ...con } = d;
    const kiemDinh = d.kiemDinh && (({ baoTheGoc: _b, ...k }) => k)(d.kiemDinh);
    return {
      ...con, noiXuatHien: [],
      ...(kiemDinh ? { kiemDinh } : {}),
      deNham: d.deNham.filter((n) => n.daKhop.length),
    };
  });
  return { ...vo(dl), dungCu: dl.dungCu, da, nhom: dl.nhom, mo: dl.mo };
}

/** Thật/giả: mục đã che chữ, xếp loại sẵn lúc build; `da` chỉ còn slug + tên. */
export function catThatGia(dl: DuLieuGame) {
  const muc: MucThatGia[] = mucThatGia(dl).map((m) => ({ ...m, da: { slug: m.da.slug, ten: m.da.ten } }));
  return { phienBan: dl.phienBan, taoLuc: dl.taoLuc, mucThatGia: muc };
}

export function catThuatNgu(dl: DuLieuGame) {
  return { phienBan: dl.phienBan, taoLuc: dl.taoLuc, thuatNgu: dl.thuatNgu as ThuatNgu[] };
}

/** Đá này từ đâu: chỉ đá có chấm trên bản đồ (tên + nước bài có nhắc) và các chấm. */
export function catNguonGoc(dl: DuLieuGame) {
  const diem = ((dl.diem as Diem[] | undefined) ?? []).filter((p) => p.da.length);
  const coCham = new Set(diem.flatMap((p) => p.da));
  return {
    phienBan: dl.phienBan,
    taoLuc: dl.taoLuc,
    da: dl.da.filter((d) => coCham.has(d.slug)).map((d) => ({ slug: d.slug, ten: d.ten, tenEn: d.tenEn, nuocNhac: d.nuocNhac ?? [] })),
    diem,
  };
}

// ---------- N15: nước bài đá có nhắc ----------
/**
 * Tên khác của nước trong bài viết (tên vùng, tên cũ, tên tiếng Anh). Không cần ghi tên điểm trên bản đồ:
 * tên điểm (bỏ phần trong ngoặc) tự tính là tên của nước đó. Khớp phân biệt hoa thường ("Pháp" ≠ "phương pháp").
 */
const BI_DANH: Record<string, string[]> = {
  'Hoa Kỳ': ['Mỹ', 'Arizona', 'California', 'Montana', 'Maine', 'Utah', 'Oregon', 'Nevada', 'Colorado', 'Idaho', 'Alaska', 'Arkansas', 'North Carolina', 'New Mexico', 'Connecticut', 'Massachusetts', 'New York', 'Texas', 'Virginia', 'Pennsylvania', 'Wyoming', 'New Hampshire'],
  'Úc': ['Australia', 'Queensland', 'New South Wales', 'Lightning Ridge', 'Coober Pedy', 'Tasmania'],
  'Nga': ['Liên Xô', 'Ural', 'Siberia', 'Sibir', 'Yakutia'],
  'CHDC Congo': ['Congo', 'Zaire'],
  'Myanmar': ['Miến Điện', 'Burma', 'Mogok'],
  'Sri Lanka': ['Ceylon', 'Tích Lan'],
  'Vương quốc Anh': ['nước Anh', 'Anh Quốc', 'Scotland', 'Cornwall', 'Whitby', 'Derbyshire'],
  'Cộng hoà Séc': ['Séc', 'Bohemia', 'Tiệp Khắc', 'Cộng hòa Séc'],
  'Cộng hoà Dominica': ['Dominica', 'Cộng hòa Dominica'],
  'Tanzania': ['Tanganyika', 'Merelani'],
  'Brazil': ['Minas Gerais', 'Bahia'],
  'Greenland (Đan Mạch)': ['Greenland'],
  'Ý': ['Italy'],
  'Thuỵ Sĩ': ['Thụy Sĩ'],
  'Thuỵ Điển': ['Thụy Điển'],
  'Nhật Bản': ['Nhật'],
  'Polynesia thuộc Pháp': ['Polynesia', 'Tahiti'],
  'Ấn Độ': ['Kashmir'],
  'Pakistan': ['Kashmir'],
  'Nam Phi': ['Kimberley'],
};
const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Các nước (đúng chữ quocGia trên bản đồ) mà đoạn chữ có nhắc. */
export function taoTimNuoc(diem: Diem[]): (chu: string) => string[] {
  const ten = new Map<string, Set<string>>();
  const them = (nuoc: string, t: string) => {
    const x = t.normalize('NFC').trim();
    if (x.length < 2) return;
    if (!ten.has(nuoc)) ten.set(nuoc, new Set());
    ten.get(nuoc)!.add(x);
  };
  for (const p of diem) {
    them(p.quocGia, p.quocGia);
    them(p.quocGia, p.quocGia.replace(/\s*\([^)]*\)/gu, ''));
    const tenNoi = p.ten.replace(/\s*\([^)]*\)/gu, '').trim();
    if (tenNoi.length >= 4 && tenNoi !== p.quocGia) them(p.quocGia, tenNoi);
    for (const b of BI_DANH[p.quocGia] ?? []) them(p.quocGia, b);
  }
  const re = [...ten].map(([nuoc, ds]) => [nuoc, new RegExp(String.raw`(?<!\p{L})(?:${[...ds].map(thoat).join('|')})(?!\p{L})`, 'u')] as const);
  return (chu) => {
    const s = chu.normalize('NFC');
    return re.filter(([, r]) => r.test(s)).map(([nuoc]) => nuoc).sort();
  };
}

export const CAT: Record<CheDoDuLieu, (dl: DuLieuGame) => unknown> = {
  ban: catBan, 'that-gia': catThatGia, 'thuat-ngu': catThuatNgu, 'nguon-goc': catNguonGoc,
};

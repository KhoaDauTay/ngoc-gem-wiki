import { getCollection } from 'astro:content';
import { LOAI_CHU_DE } from './lua-chon';

// Đọc singleton "Trang Chủ đề" (Keystatic > Sắp xếp > Trang Chủ đề) rồi dựng các khu của /chu-de/.
// Dùng chung cho /chu-de/, trang bài chủ đề (đường dẫn vị trí, thanh lộ trình), khối loạt bài cuối bài,
// /loat-bai/ và trang chủ. Quy tắc dự phòng: không bài nào biến mất.
//  - Loạt có bài chủ đề nhưng chưa thuộc khu nào, và bài chủ đề chưa được xếp ở đâu, tự vào khu cuối "Khác".
//  - Loạt không có bài chủ đề nào (chỉ có trang đá, nhóm) không hiện ở /chu-de/.
//  - Một bài xuất hiện hai lần: chỉ hiện lần đầu (in cảnh báo khi chạy npm run dev).
//  - Mã bài hay mã loạt không còn tồn tại: bỏ qua.

export type Bai = { id: string; ten: string; moTa?: string; loai: string; bia?: string | null; href: string; da: string[] };
export type Chang = { id: string; ten: string; moTa?: string; bai: Bai[] };
export type Khu = {
  ten: string;
  ma: string;
  tenLoiVao: string;
  danhCho?: string;
  moTa?: string;
  kieu: 'luoi' | 'lo-trinh';
  loiVao: boolean;
  moDau?: Bai;
  chang: Chang[];
  baiLe: Bai[];
  docThem: Bai[];
  lienKet: { nhan: string; duongDan: string; moTa?: string }[];
  soBai: number;
  coTinNguong: boolean;
  coAnh: boolean; // ít nhất một nửa số bài có ảnh bìa: khu hiện thẻ có ảnh
  tuDong?: boolean;
};

const coGiaTri = (s: string | null | undefined): s is string => !!s && s.trim() !== '';

export async function layKhu(): Promise<Khu[]> {
  const [chuDe, loatBai, thuVien, cauHinh] = await Promise.all([
    getCollection('chuDe'),
    getCollection('loatBai'),
    getCollection('thuVien'),
    getCollection('trangChuDe'),
  ]);
  const tv = new Map(thuVien.map((e) => [e.id, e.data.anh]));
  const baiTheoId = new Map<string, Bai>(
    chuDe.map((c) => [
      c.id,
      {
        id: c.id,
        ten: c.data.ten,
        moTa: c.data.moTa,
        loai: c.data.loai,
        bia: (c.data.anhBia && tv.get(c.data.anhBia)) || c.data.anh,
        href: `/chu-de/${c.id}/`,
        da: c.data.daLienQuan,
      },
    ]),
  );
  const loatTheoId = new Map(loatBai.map((l) => [l.id, l]));
  const daHien = new Set<string>();
  const loatDaDung = new Set<string>();

  const lay = (id: string | null | undefined, noi: string): Bai | undefined => {
    if (!coGiaTri(id)) return undefined;
    const b = baiTheoId.get(id);
    if (!b) return undefined;
    if (daHien.has(id)) {
      if (import.meta.env.DEV) console.warn(`[Trang Chủ đề] Bài "${id}" đã hiện ở khu khác, bỏ qua lần lặp ở ${noi}.`);
      return undefined;
    }
    daHien.add(id);
    return b;
  };
  const changTu = (id: string, noi: string): Chang | undefined => {
    const l = loatTheoId.get(id);
    if (!l) return undefined;
    loatDaDung.add(id);
    const bai = l.data.bai.filter((b) => b.discriminant === 'chuDe').flatMap((b) => lay(b.value, noi) ?? []);
    return bai.length ? { id: l.id, ten: l.data.ten, moTa: l.data.moTa, bai } : undefined;
  };
  const hoanTat = (k: Omit<Khu, 'soBai' | 'coTinNguong' | 'coAnh'>): Khu => {
    const tatCa = [...(k.moDau ? [k.moDau] : []), ...k.chang.flatMap((c) => c.bai), ...k.baiLe];
    return { ...k, soBai: tatCa.length, coTinNguong: tatCa.some((b) => b.loai === 'tin-nguong'), coAnh: tatCa.filter((b) => b.bia).length * 2 >= tatCa.length };
  };

  const maDaDung = new Set<string>();
  const ket: Khu[] = [];
  for (const k of cauHinh[0]?.data.khu ?? []) {
    if (maDaDung.has(k.ma)) {
      if (import.meta.env.DEV) console.warn(`[Trang Chủ đề] Mã neo "${k.ma}" bị trùng, khu "${k.ten}" sẽ hiện trong khu "Khác".`);
      continue;
    }
    maDaDung.add(k.ma);
    const moDau = lay(k.moDau, k.ten);
    const chang = k.loat.filter(coGiaTri).flatMap((id) => changTu(id, k.ten) ?? []);
    const baiLe = k.baiLe.flatMap((id) => lay(id, k.ten) ?? []);
    // Đọc thêm trỏ sang bài của khu khác: không đánh dấu đã hiện.
    const docThem = k.docThem.filter(coGiaTri).flatMap((id) => baiTheoId.get(id) ?? []);
    const khu = hoanTat({
      ten: k.ten,
      ma: k.ma,
      tenLoiVao: coGiaTri(k.tenLoiVao) ? k.tenLoiVao : k.ten,
      danhCho: k.danhCho ?? undefined,
      moTa: k.moTa ?? undefined,
      kieu: k.kieu,
      loiVao: k.loiVao,
      moDau,
      chang,
      baiLe,
      docThem,
      lienKet: k.lienKet.map((l) => ({ nhan: l.nhan, duongDan: l.duongDan, moTa: l.moTa ?? undefined })),
    });
    if (khu.soBai) ket.push(khu);
  }

  // Khu dự phòng "Khác": loạt chưa xếp (theo tên file) rồi bài lẻ chưa xếp (theo loại, rồi theo tên).
  const changKhac = loatBai.filter((l) => !loatDaDung.has(l.id)).flatMap((l) => changTu(l.id, 'Khác') ?? []);
  const thuTuLoai = (v: string) => LOAI_CHU_DE.findIndex((l) => l.value === v);
  const baiKhac = [...baiTheoId.values()]
    .filter((b) => !daHien.has(b.id))
    .sort((a, b) => thuTuLoai(a.loai) - thuTuLoai(b.loai) || a.ten.localeCompare(b.ten, 'vi'));
  baiKhac.forEach((b) => daHien.add(b.id));
  if (changKhac.length || baiKhac.length) {
    ket.push(
      hoanTat({
        ten: 'Khác',
        ma: maDaDung.has('khac') ? 'khac-tu-dong' : 'khac',
        tenLoiVao: 'Khác',
        moTa: 'Những bài và loạt bài chưa được xếp vào khu nào.',
        kieu: 'luoi',
        loiVao: false,
        chang: changKhac,
        baiLe: baiKhac,
        docThem: [],
        lienKet: [],
        tuDong: true,
      }),
    );
  }
  return ket;
}

// Vị trí của một bài chủ đề trong các khu.
export type ViTri = {
  khu: Khu;
  vai: 'mo-dau' | 'chang' | 'bai-le';
  chang?: number; // chỉ số chặng (0..)
  bai?: number; // chỉ số bài trong chặng
};

export function timViTri(ds: Khu[], id: string): ViTri | undefined {
  for (const khu of ds) {
    if (khu.moDau?.id === id) return { khu, vai: 'mo-dau' };
    for (const [ci, c] of khu.chang.entries()) {
      const bi = c.bai.findIndex((b) => b.id === id);
      if (bi >= 0) return { khu, vai: 'chang', chang: ci, bai: bi };
    }
    if (khu.baiLe.some((b) => b.id === id)) return { khu, vai: 'bai-le' };
  }
  return undefined;
}

// Bài liền trước / liền sau trong một khu kiểu lộ trình: Mở đầu, các chặng nối nhau, rồi Học tiếp.
// nhan: chữ nhỏ trên nút ("Bài trước", "Chặng sau"…); chang: tên chặng khi nút đưa sang chặng khác.
export type Buoc = { bai: Bai; nhan: string; chang?: string };
export function lanCan(v: ViTri): { truoc?: Buoc; sau?: Buoc } {
  const { khu } = v;
  const chuoi: { bai: Bai; ci: number }[] = [];
  if (khu.moDau) chuoi.push({ bai: khu.moDau, ci: -1 });
  khu.chang.forEach((c, ci) => c.bai.forEach((b) => chuoi.push({ bai: b, ci })));
  const nC = khu.chang.length;
  khu.baiLe.forEach((b) => chuoi.push({ bai: b, ci: nC }));
  const id = v.vai === 'mo-dau' ? khu.moDau!.id : v.vai === 'chang' ? khu.chang[v.chang!].bai[v.bai!].id : khu.baiLe[0]?.id;
  const i = chuoi.findIndex((x) => x.bai.id === id);
  if (i < 0) return {};
  const ciNay = chuoi[i].ci;
  const tenChang = (ci: number) => `Chặng ${ci + 1}: ${khu.chang[ci].ten}`;
  const buoc = (x: { bai: Bai; ci: number } | undefined, huong: 'truoc' | 'sau'): Buoc | undefined => {
    if (!x) return undefined;
    if (x.ci === ciNay) return { bai: x.bai, nhan: huong === 'truoc' ? 'Bài trước' : 'Bài sau' };
    if (x.ci === -1) return { bai: x.bai, nhan: 'Mở đầu' };
    if (x.ci === nC) return { bai: x.bai, nhan: 'Học tiếp' };
    return { bai: x.bai, nhan: ciNay === -1 ? 'Bắt đầu' : huong === 'truoc' ? 'Chặng trước' : 'Chặng sau', chang: tenChang(x.ci) };
  };
  // Các bài Học tiếp đều lùi về bài cuối của chặng cuối, không nối với nhau.
  if (ciNay === nC) return { truoc: buoc([...chuoi].reverse().find((x) => x.ci < nC), 'truoc') };
  return { truoc: buoc(chuoi[i - 1], 'truoc'), sau: buoc(chuoi[i + 1], 'sau') };
}

// Khối "Đọc tiếp" cuối bài chủ đề: tối đa 3 bài. Ưu tiên bài cùng khu nhưng khác loạt (theo thứ tự trong khu),
// rồi bài chung nhiều đá liên quan nhất. Bỏ bài đang đọc và mọi bài cùng loạt với nó (đã có trong khối loạt).
// Bài thuộc khu lộ trình không có khối này (đã có nút sang chặng sau).
export async function baiDocTiep(ds: Khu[], id: string, toiDa = 3): Promise<Bai[]> {
  const vt = timViTri(ds, id);
  if (vt?.khu.kieu === 'lo-trinh') return [];
  const loatBai = await getCollection('loatBai');
  const bo = new Set([id]);
  for (const l of loatBai) {
    const cd = l.data.bai.filter((b) => b.discriminant === 'chuDe').map((b) => b.value);
    if (cd.includes(id)) cd.forEach((x) => bo.add(x));
  }
  const tatCa = (k: Khu) => [...(k.moDau ? [k.moDau] : []), ...k.chang.flatMap((c) => c.bai), ...k.baiLe];
  const moi = ds.flatMap(tatCa);
  const nay = moi.find((b) => b.id === id);
  const ket: Bai[] = [];
  const them = (b: Bai) => {
    if (ket.length < toiDa && !bo.has(b.id)) { ket.push(b); bo.add(b.id); }
  };
  if (vt) tatCa(vt.khu).forEach(them);
  if (nay?.da.length) {
    const daNay = new Set(nay.da);
    moi
      .map((b) => ({ b, chung: b.da.filter((d) => daNay.has(d)).length }))
      .filter((x) => x.chung > 0)
      .sort((a, b) => b.chung - a.chung)
      .forEach((x) => them(x.b));
  }
  return ket;
}

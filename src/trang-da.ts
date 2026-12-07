// Logic riêng cho trang chi tiết đá (src/pages/da/[slug].astro): chọn ảnh mở đầu,
// khớp mục "Dễ nhầm với" với trang đá, sắp chủ đề liên quan.
// astro:content nạp lười trong hàm để test node import được phần thuần (taoKhopDeNham, taoTimThuatNgu).
import type { CollectionEntry } from 'astro:content';

const noiDung = () => import('astro:content');

export type AnhMoDau = { src: string; alt: string; ghiCong?: string; nguonAnh?: string };

const ANH_MD = /!\[([^\]]*)\]\(\s*<?([^\s)>]+)>?(?:\s+"([^"]*)")?\s*\)/;

/**
 * Ảnh mở đầu trên nhãn mẫu vật, theo thứ tự:
 * (1) anhBia — mã ảnh Thư viện designer chọn; (2) anh — ảnh tải lên;
 * (3) ảnh inline đầu tiên nằm TRƯỚC tiêu đề ## đầu tiên của thân bài.
 * Ảnh giữa bài không bao giờ bị kéo lên. Không có gì thì trả undefined (trang giữ icon).
 */
export async function chonAnhMoDau(entry: CollectionEntry<'da'>): Promise<AnhMoDau | undefined> {
  const { getEntry } = await noiDung();
  const { layGhiCong, chuGhiCong } = await import('./ghi-cong-anh');
  const { data } = entry;
  let anh: { src: string; alt: string } | undefined;
  if (data.anhBia) {
    const tv = await getEntry('thuVien', data.anhBia);
    if (tv) anh = { src: tv.data.anh, alt: tv.data.ten };
  }
  if (!anh && data.anh) anh = { src: data.anh, alt: `Ảnh ${data.ten}` };
  if (!anh && entry.body) {
    const moBai = entry.body.split(/^##\s/m)[0];
    const m = moBai.match(ANH_MD);
    if (m) anh = { src: m[2], alt: (m[3] || m[1]).trim() || `Ảnh ${data.ten}` };
  }
  if (!anh) return undefined;
  const gc = await layGhiCong(anh.src);
  return { ...anh, ghiCong: gc ? chuGhiCong(gc) : undefined, nguonAnh: gc?.nguonAnh };
}

const TU_MAU = new Set(
  'đỏ hồng lục lam xanh vàng nâu cam tím đen trắng không màu crom mắt mèo sao lá cây dương nhạt đậm sẫm tươi'.split(' '),
);
const KHONG_NOI_NHOM = ['tổng hợp', 'nhuộm', 'chiếu xạ', 'phủ', 'giả', 'nhân tạo'];
const chuan = (s: string) => s.normalize('NFC').toLocaleLowerCase('vi').replace(/\s+/g, ' ').trim();

type ThuatNguVao = { id: string; data: { ten: string; tenEn?: string | null } };
export type KhopThuatNgu = { id: string; ten: string; truoc: string; link: string; sau: string };

/**
 * Tra một mục "Dễ nhầm với" sang trang thuật ngữ. Khoá của thuật ngữ: phần trước "(" và phần trong ngoặc của `ten`,
 * từng phần (tách dấu phẩy) của `tenEn`; bỏ chữ "phương pháp", "synthetic" ở đầu ("Verneuil", "moissanite").
 * Mục được thử theo thứ tự: phần trước "(" hoặc ",", từng đoạn tách dấu phẩy ngoài ngoặc, từng đoạn trong ngoặc
 * (khớp trọn), rồi khoá ≥ 3 chữ nằm trọn từ trong mục ("Hồng ngọc lấp thuỷ tinh chì"). Chỉ đoạn khớp thành link.
 */
export function taoTimThuatNgu(ds: ThuatNguVao[]) {
  const theoKhoa = new Map<string, ThuatNguVao>();
  const them = (s: string | undefined, t: ThuatNguVao) => {
    if (!s) return;
    const k = chuan(s).replace(/^(phương pháp|synthetic) /, '');
    if (k.length >= 2 && !theoKhoa.has(k)) theoKhoa.set(k, t);
  };
  for (const t of [...ds].sort((x, y) => x.id.localeCompare(y.id))) {
    const [dau, ...trong] = t.data.ten.split('(');
    them(dau, t);
    for (const p of trong) them(p.split(')')[0], t);
    for (const p of (t.data.tenEn ?? '').split(',')) them(p, t);
  }
  const dai = [...theoKhoa.keys()]
    .filter((k) => k.split(' ').length >= 3)
    .sort((x, y) => y.length - x.length)
    .map((k) => ({ k, re: new RegExp(`(?<![\\p{L}\\p{N}])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')}(?![\\p{L}\\p{N}])`, 'u') }));
  return (tenMuc: string): KhopThuatNgu | undefined => {
    const goc = tenMuc.normalize('NFC');
    const doan: [number, number][] = [];
    const dauMuc = goc.search(/[(,]/);
    doan.push([0, dauMuc < 0 ? goc.length : dauMuc]);
    let sau = 0, mo = 0, moTai = -1;
    for (let k = 0; k <= goc.length; k++) {
      const c = goc[k];
      if (c === '(') { if (mo === 0) moTai = k + 1; mo++; }
      else if (c === ')') { mo = Math.max(0, mo - 1); if (mo === 0 && moTai >= 0) { let a = moTai; for (const p of goc.slice(moTai, k).split(',')) { doan.push([a, a + p.length]); a += p.length + 1; } moTai = -1; } }
      else if (k === goc.length || (c === ',' && mo === 0)) { doan.push([sau, k]); sau = k + 1; }
    }
    const ra = (t: ThuatNguVao, a: number, b: number): KhopThuatNgu => {
      while (a < b && /[\s"“”'«»]/.test(goc[a])) a++;
      while (b > a && /[\s"“”'«»]/.test(goc[b - 1])) b--;
      return { id: t.id, ten: t.data.ten, truoc: goc.slice(0, a), link: goc.slice(a, b), sau: goc.slice(b) };
    };
    for (const [a, b] of doan) {
      const t = theoKhoa.get(chuan(goc.slice(a, b).replace(/["“”«»]/g, '')));
      if (t) return ra(t, a, b);
    }
    const thap = goc.toLocaleLowerCase('vi');
    if (thap.length === goc.length) {
      for (const { k, re } of dai) {
        const m = re.exec(thap);
        if (m) return ra(theoKhoa.get(k)!, m.index, m.index + m[0].length);
      }
    }
    return undefined;
  };
}

type MucDeNham = { ten: string; da?: string | null; nhom?: string | null; cachPhanBiet?: string };
type DaVao = { id: string; data: { ten: string; tenEn?: string; tenViet?: string; tenKhac?: string[] } };
type NhomVao = { id: string; data: { ten: string; tenEn?: string; tenViet?: string } };

/**
 * Mỗi mục deNham → trang đá nếu có: trường `da` designer chọn, không thì khớp đúng tên
 * (phần trước "(" hoặc ",") với tên chính / tiếng Anh / tiếng Việt / tên khác của một trang đá. Không khớp lỏng
 * theo tiền tố để "Ngọc lục bảo tổng hợp" không bị nối nhầm sang trang ngọc lục bảo thiên nhiên.
 * Hàm thuần: nhận sẵn danh sách đá, nhóm, thuật ngữ; trả hàm khớp cho từng trang đá.
 */
export function taoKhopDeNham<D extends DaVao, N extends NhomVao>(tatCa: D[], tatCaNhom: N[], thuatNgu: ThuatNguVao[]) {
  const theoTen = new Map<string, D>();
  const themTen = (t: string | undefined, d: D) => { if (t && !theoTen.has(chuan(t))) theoTen.set(chuan(t), d); };
  for (const d of tatCa) for (const t of [d.data.ten, d.data.tenEn, d.data.tenViet]) themTen(t, d);
  // Tên khác ("Spessartite" của spessartine) xét sau mọi tên chính, để không chiếm tên chính của đá khác.
  for (const d of tatCa) for (const t of d.data.tenKhac ?? []) themTen(t, d);
  const theoId = new Map(tatCa.map((d) => [d.id, d]));
  // "Topaz xanh lam", "Spinel đỏ", "Zircon nâu cam": tên đá + chỉ toàn từ chỉ màu/biến thể → vẫn là trang đá đó.
  // Có chữ khác ("tổng hợp", "giả", "nhuộm"…) thì không nối.
  const tenDai = [...theoTen.keys()].sort((x, y) => y.length - x.length);
  const theoMau = (k: string) => {
    const goc = tenDai.find((t) => k.startsWith(t + ' '));
    if (!goc) return undefined;
    const du = k.slice(goc.length).trim().split(' ');
    return du.every((w) => TU_MAU.has(w)) ? theoTen.get(goc) : undefined;
  };
  // Trang nhóm: trường `nhom` designer chọn, rồi tên đúng của nhóm (tên chính, tên Việt, tên tiếng Anh; phần trước "("),
  // rồi tên nhóm + chỉ toàn từ chỉ màu ("Thạch anh không màu", "Beryl lục"). Mục đá tổng hợp, nhuộm, chiếu xạ,
  // phủ, giả, nhân tạo thì không nối, kể cả khi đã chọn nhóm.
  const nhomTheoId = new Map(tatCaNhom.map((n) => [n.id, n]));
  const nhomTheoTen = new Map<string, N>();
  const themNhom = (s: string | undefined, n: N) => {
    const t = s ? chuan(s.split('(')[0]) : '';
    if (t && !nhomTheoTen.has(t)) nhomTheoTen.set(t, n);
  };
  for (const n of tatCaNhom) themNhom(n.data.ten, n);
  for (const n of tatCaNhom) { themNhom(n.data.tenViet, n); themNhom(n.data.tenEn, n); }
  const tenNhomDai = [...nhomTheoTen.keys()].sort((x, y) => y.length - x.length);
  const timNhom = (muc: { ten: string; nhom?: string | null }) => {
    const tu = ` ${chuan(chuan(muc.ten).replace(/[^\p{L}\s]/gu, ' '))} `;
    if (KHONG_NOI_NHOM.some((x) => tu.includes(` ${x} `))) return undefined;
    if (muc.nhom) return nhomTheoId.get(muc.nhom);
    const dau = chuan(muc.ten.split(/[(,]/)[0]);
    const dung = nhomTheoTen.get(dau);
    if (dung) return dung;
    const goc = tenNhomDai.find((t) => dau.startsWith(t + ' '));
    if (!goc) return undefined;
    return dau.slice(goc.length).trim().split(' ').every((w) => TU_MAU.has(w)) ? nhomTheoTen.get(goc) : undefined;
  };
  const timThuatNgu = taoTimThuatNgu(thuatNgu);
  return <M extends MucDeNham>(entry: { id: string; data: { deNham: M[] } }) => entry.data.deNham.map((muc) => {
    let da = muc.da ? theoId.get(muc.da) : undefined;
    if (!da) da = theoTen.get(chuan(muc.ten.split(/[(,]/)[0])) ?? theoMau(chuan(muc.ten.split(/[(,]/)[0]));
    if (da?.id === entry.id) da = undefined;
    // Trang chọn tay (`da`) mà tên đá đó không đứng đầu ("Azurit, lazulit, ngọc lam" → ngọc lam): link đúng
    // đoạn (tách theo dấu phẩy ngoài ngoặc) có nhắc tên trang; không đoạn nào nhắc thì link cả mục.
    if (da && muc.da) {
      const doan: [number, number][] = [];
      let sau = 0, mo = 0;
      for (let k = 0; k <= muc.ten.length; k++) {
        const c = muc.ten[k];
        if (c === '(') mo++;
        else if (c === ')') mo = Math.max(0, mo - 1);
        else if (k === muc.ten.length || (c === ',' && mo === 0)) { doan.push([sau, k]); sau = k + 1; }
      }
      const tenTrang = [da.data.ten, da.data.tenEn, da.data.tenViet, ...(da.data.tenKhac ?? [])].filter(Boolean).map((t) => chuan(t!));
      const hit = doan.length > 1 ? doan.find(([a, b]) => tenTrang.some((t) => chuan(muc.ten.slice(a, b)).includes(t))) : undefined;
      if (hit) {
        const a = hit[0] + (muc.ten.slice(hit[0], hit[1]).length - muc.ten.slice(hit[0], hit[1]).trimStart().length);
        return { ...muc, trang: { id: da.id, ten: da.data.ten }, nhomLink: undefined, thuatNgu: undefined, chuTruoc: muc.ten.slice(0, a), chuLink: muc.ten.slice(a, hit[1]), chuSau: muc.ten.slice(hit[1]) };
      }
      return { ...muc, trang: { id: da.id, ten: da.data.ten }, nhomLink: undefined, thuatNgu: undefined, chuTruoc: '', chuLink: muc.ten, chuSau: '' };
    }
    // Không nối được trang đá: thử trang nhóm (nhomLink, tách khỏi `trang` để game và so-sanh.ts không đổi).
    const nhom = da ? undefined : timNhom(muc);
    // Không trang đá, không trang nhóm: thử trang thuật ngữ ("Cubic zirconia (CZ)", "Copal", "(Verneuil)").
    const tn = da || nhom ? undefined : timThuatNgu(muc.ten);
    if (tn) return { ...muc, trang: undefined, nhomLink: undefined, thuatNgu: { id: tn.id, ten: tn.ten }, chuTruoc: tn.truoc, chuLink: tn.link, chuSau: tn.sau };
    // Mục liệt kê nhiều đá ("Hồng ngọc, sapphire"): chỉ tên đầu thành link, phần sau để chữ thường.
    const phay = muc.ten.indexOf(','), ngoac = muc.ten.indexOf('(');
    const tach = (da || (nhom && !muc.nhom)) && phay > 0 && (ngoac < 0 || phay < ngoac);
    return {
      ...muc,
      trang: da ? { id: da.id, ten: da.data.ten } : undefined,
      nhomLink: nhom ? { id: nhom.id, ten: nhom.data.ten } : undefined,
      thuatNgu: undefined,
      chuTruoc: '',
      chuLink: tach ? muc.ten.slice(0, phay) : muc.ten,
      chuSau: tach ? muc.ten.slice(phay) : '',
    };
  });
}

/** Khớp "Dễ nhầm với" của một trang đá. */
export async function khopDeNham(entry: CollectionEntry<'da'>) {
  const { getCollection } = await noiDung();
  return taoKhopDeNham(await getCollection('da'), await getCollection('nhom'), await getCollection('thuatNgu'))(entry);
}

// Thân bài bỏ đường dẫn ảnh/link và thẻ Markdoc, để "ruby" trong "/images/thu-vien/ruby-…/" không bị tính là nhắc tên.
const chuThan = (b: string) => chuan(b.replace(/\]\([^)]*\)/g, ']').replace(/\{%[^%]*%\}/g, ' '));
const coTu = (than: string, t: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(than);

/**
 * Mức một bài (chủ đề) nói về một đá: 2 = có link tới trang đá hoặc chèn thẻ đá/bảng so sánh của đá,
 * 1 = chỉ nhắc tên (tiếng Việt hoặc tiếng Anh, trọn từ), 0 = không nhắc.
 */
export function mucNhacDa(body: string | undefined, da: CollectionEntry<'da'>): 0 | 1 | 2 {
  const b = body ?? '';
  const the = b.match(/\{%\s*(?:theDa|soSanh)[^%]*%\}/g) ?? [];
  if (b.includes(`/da/${da.id}/`) || b.includes(`/da/${da.id})`) || the.some((x) => x.includes(`"${da.id}"`))) return 2;
  const than = chuThan(b);
  return [da.data.ten, da.data.tenEn, da.data.tenViet].some((t) => t && coTu(than, chuan(t))) ? 1 : 0;
}

/**
 * Chủ đề liên quan theo độ cụ thể: chủ đề dẫn link tới trang đá lên đầu, rồi chủ đề nhắc tên đá trong thân bài,
 * rồi chủ đề có ít đá liên quan hơn (bài chung như "Đá quý là gì" gắn hàng chục đá thì xuống cuối).
 * Chỉ giữ chủ đề có dẫn link tới đá; không có thì chủ đề nhắc tên; không có nữa thì chủ đề đã gắn. Tối đa 8.
 * Đá chưa có chủ đề nào: hai chủ đề mặc định để khối không trống.
 */
const CHU_DE_TOI_DA = 8;
export async function sapChuDe(entry: CollectionEntry<'da'>) {
  const { getCollection, getEntry } = await noiDung();
  const ds = (await getCollection('chuDe'))
    .filter((c) => c.data.daLienQuan.includes(entry.id))
    .map((c) => ({ c, nhac: mucNhacDa(c.body, entry), so: c.data.daLienQuan.length }))
    .sort((a, b) => b.nhac - a.nhac || a.so - b.so || a.c.data.ten.localeCompare(b.c.data.ten, 'vi'));
  const muc = ds[0]?.nhac ?? 0;
  const chon = ds.filter((x) => x.nhac === muc).slice(0, CHU_DE_TOI_DA).map((x) => x.c);
  if (chon.length) return { ds: chon, macDinh: false };
  const md = (await Promise.all(['kiem-dinh-da-quy', 'da-mo-phong'].map((id) => getEntry('chuDe', id)))).filter(
    (c): c is CollectionEntry<'chuDe'> => c !== undefined,
  );
  return { ds: md, macDinh: true };
}

/**
 * Khối "Đá liên quan" ở trang chủ đề: chỉ đá trong daLienQuan mà thân bài thật sự nói tới (link, thẻ đá
 * hoặc nhắc tên), đá có link lên trước. Đá gắn nhầm (bài ngũ hành gắn topaz mà không nhắc) không hiện.
 */
export async function daTrongChuDe(c: CollectionEntry<'chuDe'>) {
  const { getCollection } = await noiDung();
  return (await getCollection('da'))
    .filter((d) => c.data.daLienQuan.includes(d.id))
    .map((d) => ({ d, nhac: mucNhacDa(c.body, d) }))
    .filter((x) => x.nhac > 0)
    .sort((a, b) => b.nhac - a.nhac || a.d.data.ten.localeCompare(b.d.data.ten, 'vi'))
    .map((x) => x.d);
}

/** "A", "A và B", "A, B và C". */
export const noiTen = (ds: string[]) => (ds.length < 2 ? ds.join('') : `${ds.slice(0, -1).join(', ')} và ${ds[ds.length - 1]}`);

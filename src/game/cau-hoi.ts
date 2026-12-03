// Sinh câu hỏi cho ba chế độ trắc nghiệm: "Thật, tổng hợp, giả hay xử lý?", "Ôn thuật ngữ", "Đá này từ đâu?".
// Thuần TS, chỉ đọc du-lieu.json, dùng chung cho trình duyệt và script tự kiểm.
// Mỗi câu có đúng một đáp án đúng; luật bảo đảm điều đó nằm ngay trong hàm sinh và được script kiểm lại.
import { AN_TEN, coTen, taoCheTen } from './bang-kiem-dinh.ts';
import type { DaGame, DuLieuGame } from './kiem-dinh.ts';

export type LuaChon = { ma: string; chu: string };
export type LienKet = { href: string; chu: string };
export type Cau = {
  /** Mã để nhận ra câu (tránh lặp liền nhau, tự kiểm). */
  id: string;
  hoi: string;
  /** Đoạn chữ của đề (trích từ bài, đã che). */
  trich?: string[];
  luaChon: LuaChon[];
  dung: string;
  /** Hiện sau khi trả lời. */
  giaiThich: { dong: string[]; trich?: { chu: string; nguon: string }; lienKet: LienKet[] };
  /** Chế độ bản đồ: mã các chấm cần hiện sau khi trả lời. */
  banDo?: { diem: string[]; noiBat?: string };
};

const tron = <T>(ds: T[], rand: () => number) => {
  const a = [...ds];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const chon1 = <T>(ds: T[], rand: () => number) => ds[Math.floor(rand() * ds.length)];
const thuong = (s: string) => s.normalize('NFC').toLocaleLowerCase('vi');

// =====================================================================
// (b) Thật, tổng hợp, giả hay xử lý? — bốn khả năng theo bài Kiểm định 7
// =====================================================================
export type Loai = 'tu-nhien' | 'tong-hop' | 'gia' | 'xu-ly';
export const TEN_LOAI: Record<Loai, string> = {
  'tu-nhien': 'Tự nhiên, đúng tên gọi',
  'tong-hop': 'Đá tổng hợp',
  gia: 'Đá giả',
  'xu-ly': 'Đá đã xử lý',
};
const THU_TU_LOAI: Loai[] = ['tu-nhien', 'tong-hop', 'gia', 'xu-ly'];

/** Regex chỉ khớp từ đứng riêng: "giả" không khớp trong "giải". */
const tuRieng = (ds: string, co = 'u') => new RegExp(String.raw`(?<!\p{L})(?:${ds})(?!\p{L})`, co);
const TU_XU_LY = tuRieng('nhuộm|nung(?! chảy)|tẩm|lấp vết nứt|lấp|chiếu xạ|phủ|khuếch tán|zachery|xử lý|nứt nhiệt|tẩy trắng');
const TU_TONG_HOP = tuRieng('tổng hợp');
const TU_GIA = tuRieng('thuỷ tinh|thủy tinh|nhựa|ghép|doublet|triplet|goldstone|cubic zirconia|cz|yag|men sứ|gốm|giả|slocum');
/** Mọi từ chỉ loại, che khỏi đoạn đề để chữ không tự nói đáp án. */
const TU_CHE = tuRieng('tự nhiên|tổng hợp|nhân tạo|thuỷ tinh|thủy tinh|nhựa|ghép|doublet|triplet|giả|mô phỏng|nhuộm|nung|tẩm|lấp|chiếu xạ|phủ|khuếch tán|xử lý|polymer|gốm|men sứ|goldstone|slocum|cubic zirconia|yag|verneuil|trợ dung|thuỷ nhiệt|thủy nhiệt|gilson|hpht|cvd|czochralski', 'giu');
const AN_LOAI = '(ẩn)';

const tenCua = (d: DaGame) => [d.ten, d.tenEn ?? ''].filter(Boolean);

/**
 * Xếp một mục deNham vào đúng một loại, hoặc null nếu mơ hồ. Chỉ dựa vào chữ trong `ten`:
 * - tổng hợp: có "tổng hợp" và tên chứa chính đá đó (tổng hợp của loài khác là đồ giả, dễ gây hiểu nhầm nên bỏ);
 * - xử lý: nhuộm, nung, tẩm, lấp, chiếu xạ, phủ…;
 * - giả: thuỷ tinh, nhựa, ghép…, hoặc khoáng vật tự nhiên khác (khớp trang đá khác, khác nhóm) — đúng định nghĩa
 *   "đá giả" của wiki: vật liệu chỉ trông giống, kể cả khoáng vật tự nhiên khác;
 * - tên có ngoặc kép, "khi", "với" (tên thương mại, quan hệ đảo chiều) bị bỏ.
 */
export function xepLoai(chu: DaGame, muc: DaGame['deNham'][number], dl: DuLieuGame): Loai | null {
  const t = thuong(muc.ten);
  if (/["“”'‘’]/u.test(muc.ten) || /(^|[^\p{L}])(khi|với|và|tự nhiên hoặc)($|[^\p{L}])/u.test(t)) return null;
  const nhom = (dl.nhom as { slug: string; ten: string; tenEn?: string }[] | undefined)?.find((n) => n.slug === chu.nhom);
  // "Cùng loài": tên mục chứa tên đá, tên nhóm của đá, hoặc khớp một trang đá cùng nhóm.
  const cungLoai = [...tenCua(chu), nhom?.ten ?? '', nhom?.tenEn ?? ''].some((ten) => ten && t.includes(thuong(ten)))
    || (!!chu.nhom && muc.daKhop.some((s) => dl.da.find((d) => d.slug === s)?.nhom === chu.nhom));
  const loai = new Set<Loai>();
  if (TU_XU_LY.test(t)) {
    // Theo Kiểm định 7, đá xử lý "số đo vẫn đúng loài": vật liệu khác đem nhuộm thì vừa xử lý vừa giả → bỏ.
    if (!cungLoai) return null;
    loai.add('xu-ly');
  }
  if (TU_TONG_HOP.test(t)) {
    if (!tenCua(chu).some((ten) => t.includes(thuong(ten)))) return null;
    loai.add('tong-hop');
  }
  if (TU_GIA.test(t)) loai.add('gia');
  if (!loai.size && muc.daKhop.length) {
    const khac = muc.daKhop.map((s) => dl.da.find((d) => d.slug === s)).filter((d): d is DaGame => !!d);
    if (khac.length && khac.every((d) => !chu.nhom || d.nhom !== chu.nhom)) loai.add('gia');
  }
  return loai.size === 1 ? [...loai][0] : null;
}

/** Che tên đá giả, tên mọi loại đá khác (trừ chính đá được chào bán) và từ chỉ loại. */
function cheDoan(chu: string, giu: DaGame, muc: { ten: string } | null, dl: DuLieuGame) {
  const giuTen = new Set(tenCua(giu).map(thuong));
  const tenKhac = dl.da.flatMap(tenCua).filter((t) => !giuTen.has(thuong(t)));
  const manh = muc
    ? muc.ten.split(/[,()–;:/]|\s(?:và|hoặc)\s/u).map((x) => x.trim())
      // Cụm chứa tên đá được chào bán ("Beryl đỏ tổng hợp"): giữ tên, chỉ che từ chỉ loại ở bước sau.
      .filter((x) => x.length >= 3 && ![...giuTen].some((t) => thuong(x).includes(t)))
    : [];
  const che = taoCheTen([...manh, ...tenKhac]);
  return che(chu).replace(TU_CHE, AN_LOAI).replace(/(\(ẩn\)\s*){2,}/gu, `${AN_LOAI} `);
}

const loCoLoai = (s: string) => {
  TU_CHE.lastIndex = 0;
  return TU_CHE.test(s);
};

/** Đoạn bị che quá 4 chỗ thì khó đọc: bỏ mục đó. */
const CHE_TOI_DA = 4;
export const soChe = (s: string) => (s.match(/\(ẩn( tên)?\)/gu) ?? []).length;

export type MucThatGia = { da: DaGame; loai: Loai; ten: string; doan: string[]; goc: string };

/** Mọi mục dùng được cho chế độ thật/giả. */
export function mucThatGia(dl: DuLieuGame): MucThatGia[] {
  const ds: MucThatGia[] = [];
  for (const d of dl.da) {
    for (const n of d.deNham) {
      if (!n.cachPhanBiet) continue;
      const loai = xepLoai(d, n, dl);
      if (!loai) continue;
      const doan = cheDoan(n.cachPhanBiet, d, n, dl);
      if (doan.replace(/\(ẩn( tên)?\)/gu, '').trim().length < 60 || soChe(doan) > CHE_TOI_DA) continue;
      ds.push({ da: d, loai, ten: n.ten, doan: [doan], goc: n.cachPhanBiet });
    }
    // Câu "tự nhiên": bao thể tự nhiên của chính đá (bỏ dòng nhắc tổng hợp/xử lý/giả).
    const bt = (d.kiemDinh?.baoThe ?? []).filter((x) => !/tổng hợp|nhân tạo|nung|xử lý|giả|nhuộm|tẩm|lấp|thuỷ tinh|thủy tinh|chiếu xạ|không mô tả|chưa (có|ghi)/iu.test(x));
    const doanBt = bt.map((x) => cheDoan(x, d, null, dl));
    if (bt.join(' ').replace(/\(ẩn tên\)/gu, '').length >= 60 && soChe(doanBt.join(' ')) <= CHE_TOI_DA) {
      ds.push({ da: d, loai: 'tu-nhien', ten: `${d.ten} tự nhiên`, doan: doanBt, goc: bt.join(' ') });
    }
  }
  return ds;
}

export function taoCauThatGia(dl: DuLieuGame, rand: () => number = Math.random, ds = mucThatGia(dl), boQua?: string): Cau | null {
  if (!ds.length) return null;
  // Chọn loại trước cho đều bốn khả năng, rồi chọn mục trong loại đó.
  const coLoai = THU_TU_LOAI.filter((l) => ds.some((m) => m.loai === l));
  for (let lan = 0; lan < 10; lan++) {
    const loai = chon1(coLoai, rand);
    const m = chon1(ds.filter((x) => x.loai === loai), rand);
    const id = `tg:${m.da.slug}:${m.ten}`;
    if (id === boQua) continue;
    return {
      id,
      hoi: `Khách mang tới một mẫu được giới thiệu là ${m.da.ten}. Theo bài viết, đoạn ghi nhận dưới đây ứng với khả năng nào?`,
      trich: m.doan,
      luaChon: THU_TU_LOAI.map((l) => ({ ma: l, chu: TEN_LOAI[l] })),
      dung: m.loai,
      giaiThich: {
        dong: m.loai === 'tu-nhien'
          ? [`Bài ${m.da.ten} mô tả những bao thể này cho đá tự nhiên.`, 'Bao thể tự nhiên vẫn còn sau nhiều kiểu xử lý, nên muốn biết đá có qua xử lý hay không cần thêm dấu hiệu riêng của từng phương pháp.']
          : [`Mẫu thật ra là: ${m.ten}.`],
        trich: { chu: m.goc, nguon: m.loai === 'tu-nhien' ? `Bài ${m.da.ten}, mục bao thể` : `Bài ${m.da.ten}, mục “${m.ten}”` },
        lienKet: [
          { href: `/da/${m.da.slug}/`, chu: `Đọc bài ${m.da.ten}` },
          { href: '/chu-de/kiem-dinh-7-tong-hop-va-xu-ly/', chu: 'Bốn khả năng trong bài Kiểm định 7' },
        ],
      },
    };
  }
  return null;
}

// =====================================================================
// (c) Ôn thuật ngữ
// =====================================================================
export type ThuatNgu = { slug: string; ten: string; tenEn?: string; dinhNghia: string };

/** Các cụm tên của một thuật ngữ: "Đẳng hướng và dị hướng" → ["Đẳng hướng và dị hướng", "Đẳng hướng", "dị hướng"]. */
export function manhTen(t: ThuatNgu): string[] {
  const goc = [t.ten, t.tenEn ?? ''].filter(Boolean);
  const manh = goc.flatMap((x) => x.split(/[,()/]|\s(?:và|hoặc)\s|\s—\s/u)).map((x) => x.trim());
  return [...new Set([...goc, ...manh])].filter((x) => x.length >= 3);
}
/** Hai thuật ngữ "dính" nhau: tên của bên này xuất hiện trong định nghĩa bên kia → không làm phương án nhiễu. */
const dinhNhau = (a: ThuatNgu, b: ThuatNgu) => !!coTen(a.dinhNghia, manhTen(b)) || !!coTen(b.dinhNghia, manhTen(a));

export function taoCauThuatNgu(dl: DuLieuGame, rand: () => number = Math.random, boQua?: string): Cau | null {
  const ds = (dl.thuatNgu as ThuatNgu[] | undefined) ?? [];
  if (ds.length < 4) return null;
  for (let lan = 0; lan < 20; lan++) {
    const t = chon1(ds, rand);
    const kieu = t.tenEn && thuong(t.tenEn) !== thuong(t.ten) && rand() < 0.35 ? 'en' : 'dinh-nghia';
    const id = `tn:${kieu}:${t.slug}`;
    if (id === boQua) continue;
    const nhieu = tron(ds.filter((x) => x.slug !== t.slug && thuong(x.ten) !== thuong(t.ten) && !dinhNhau(t, x)
      && (kieu === 'dinh-nghia' || (x.tenEn && thuong(x.tenEn) !== thuong(t.tenEn!)))), rand).slice(0, 3);
    if (nhieu.length < 3) continue;
    const luaChon = tron([t, ...nhieu], rand).map((x) => ({ ma: x.slug, chu: x.ten }));
    const lienKet = [{ href: `/thuat-ngu/#${t.slug}`, chu: `Xem “${t.ten}” trong trang Thuật ngữ` }];
    if (kieu === 'en') {
      return {
        id, hoi: `Thuật ngữ tiếng Anh “${t.tenEn}” trong tiếng Việt là gì?`, luaChon, dung: t.slug,
        giaiThich: { dong: [`${t.tenEn} là ${t.ten}.`], trich: { chu: t.dinhNghia, nguon: 'Trang Thuật ngữ' }, lienKet },
      };
    }
    const che = taoCheTen(manhTen(t));
    const dinhNghia = che(t.dinhNghia);
    if (coTen(dinhNghia, manhTen(t)) || dinhNghia.replace(/\(ẩn tên\)/gu, '').trim().length < 25) continue;
    return {
      id, hoi: 'Định nghĩa sau là của thuật ngữ nào?', trich: [dinhNghia], luaChon, dung: t.slug,
      giaiThich: { dong: [`Đó là ${t.ten}${t.tenEn ? ` (${t.tenEn})` : ''}.`], trich: { chu: t.dinhNghia, nguon: 'Trang Thuật ngữ' }, lienKet },
    };
  }
  return null;
}

// =====================================================================
// (d) Đá này từ đâu? — theo bản đồ của trang
// =====================================================================
export type Diem = { id: string; ten: string; quocGia: string; viDo: number; kinhDo: number; da: string[]; trang?: string };
const tenDiem = (p: Diem) => (p.ten === p.quocGia ? p.ten : `${p.ten}, ${p.quocGia}`);

export function taoCauNguonGoc(dl: DuLieuGame, rand: () => number = Math.random, boQua?: string): Cau | null {
  const diem = ((dl.diem as Diem[] | undefined) ?? []).filter((p) => p.da.length);
  const daCo = dl.da.filter((d) => diem.some((p) => p.da.includes(d.slug)));
  if (diem.length < 4 || daCo.length < 4) return null;
  const nuocCo = (slug: string) => new Set(diem.filter((p) => p.da.includes(slug)).map((p) => p.quocGia));
  for (let lan = 0; lan < 30; lan++) {
    if (rand() < 0.5) {
      // Kiểu 1: đá → nơi. Phương án nhiễu chỉ lấy ở nước không có điểm nào ghi đá này.
      const d = chon1(daCo, rand);
      const id = `ng:da:${d.slug}`;
      if (id === boQua) continue;
      const co = nuocCo(d.slug);
      const dung = chon1(diem.filter((p) => p.da.includes(d.slug)), rand);
      const nuocDung = new Set<string>();
      const nhieu = tron(diem.filter((p) => !co.has(p.quocGia)), rand).filter((p) => {
        if (nuocDung.has(p.quocGia)) return false;
        nuocDung.add(p.quocGia);
        return true;
      }).slice(0, 3);
      if (nhieu.length < 3) continue;
      const tatCa = diem.filter((p) => p.da.includes(d.slug));
      return {
        id,
        hoi: `Theo bản đồ của trang, ${d.ten} được ghi nhận ở nơi nào?`,
        luaChon: tron([dung, ...nhieu], rand).map((p) => ({ ma: p.id, chu: tenDiem(p) })),
        dung: dung.id,
        giaiThich: {
          dong: [`${d.ten} có ở ${tenDiem(dung)}.`, `Bản đồ ghi ${tatCa.length} nơi có ${d.ten}: ${tatCa.map(tenDiem).join('; ')}.`],
          lienKet: [{ href: `/da/${d.slug}/`, chu: `Đọc bài ${d.ten}` }, { href: `/mo/?da=${d.slug}`, chu: `Xem các nơi có ${d.ten}` }],
        },
        banDo: { diem: tatCa.map((p) => p.id), noiBat: dung.id },
      };
    }
    // Kiểu 2: nơi → đá. Ưu tiên mỏ Việt Nam một nửa số lần.
    const vn = diem.filter((p) => p.quocGia === 'Việt Nam');
    const p = rand() < 0.5 && vn.length ? chon1(vn, rand) : chon1(diem, rand);
    const id = `ng:noi:${p.id}`;
    if (id === boQua) continue;
    const coO = dl.da.filter((d) => p.da.includes(d.slug));
    if (!coO.length) continue;
    const dung = chon1(coO, rand);
    const trongNuoc = new Set(diem.filter((x) => x.quocGia === p.quocGia).flatMap((x) => x.da));
    const nhieu = tron(daCo.filter((d) => !trongNuoc.has(d.slug)), rand).slice(0, 3);
    if (nhieu.length < 3) continue;
    const tenDa = (slug: string) => dl.da.find((d) => d.slug === slug)?.ten ?? slug;
    return {
      id,
      hoi: `Theo bản đồ của trang, ở ${tenDiem(p)} có loại đá nào sau đây?`,
      luaChon: tron([dung, ...nhieu], rand).map((d) => ({ ma: d.slug, chu: d.ten })),
      dung: dung.slug,
      giaiThich: {
        dong: [`${tenDiem(p)} có ${p.da.map(tenDa).join(', ')}.`, `Ba phương án còn lại không có điểm nào ở ${p.quocGia} trên bản đồ.`],
        lienKet: [
          { href: p.trang ?? `/mo/#noi-${p.id}`, chu: `Xem ${p.ten} trên trang Mỏ` },
          { href: `/da/${dung.slug}/`, chu: `Đọc bài ${dung.ten}` },
        ],
      },
      banDo: { diem: [p.id], noiBat: p.id },
    };
  }
  return null;
}

// =====================================================================
// Tự kiểm dùng chung cho script: trả danh sách lỗi của một câu.
// =====================================================================
export function kiemCau(c: Cau): string[] {
  const loi: string[] = [];
  const ma = c.luaChon.map((x) => x.ma);
  const chu = c.luaChon.map((x) => thuong(x.chu));
  if (c.luaChon.length < 2) loi.push('ít hơn 2 phương án');
  if (new Set(ma).size !== ma.length) loi.push('trùng mã phương án');
  if (new Set(chu).size !== chu.length) loi.push('trùng chữ phương án');
  if (ma.filter((x) => x === c.dung).length !== 1) loi.push('không có đúng một đáp án đúng');
  return loi;
}
export { loCoLoai, AN_TEN };

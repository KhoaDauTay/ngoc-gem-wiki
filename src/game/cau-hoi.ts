// Sinh câu hỏi cho ba chế độ trắc nghiệm: "Tự nhiên, tổng hợp, giả hay xử lý?", "Ôn thuật ngữ", "Đá này từ đâu?".
// Thuần TS, chỉ đọc du-lieu.json, dùng chung cho trình duyệt và script tự kiểm.
// Mỗi câu có đúng một đáp án đúng; luật bảo đảm điều đó nằm ngay trong hàm sinh và được script kiểm lại.
import { AN_TEN, coTen, coTu, taoCheTen } from './bang-kiem-dinh.ts';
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
  giaiThich: { dong: string[]; trich?: { chu: string }; lienKet: LienKet[] };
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
// (b) Tự nhiên, tổng hợp, giả hay xử lý? — bốn khả năng theo bài Kiểm định 7
// =====================================================================
export type Loai = 'tu-nhien' | 'tong-hop' | 'gia' | 'xu-ly';
export const TEN_LOAI: Record<Loai, string> = {
  'tu-nhien': 'Tự nhiên',
  'tong-hop': 'Tổng hợp',
  gia: 'Giả',
  'xu-ly': 'Đã xử lý',
};
const THU_TU_LOAI: Loai[] = ['tu-nhien', 'tong-hop', 'gia', 'xu-ly'];
/**
 * Trọng số chọn loại theo số mục (U22): căn bậc hai số mục của loại đó. Loại ít mục (tổng hợp, xử lý: vài mục)
 * vẫn ra đủ để tập, nhưng không lặp một mục tới 20% số câu như khi chia đều bốn loại.
 */
const trongSoLoai = (soMuc: number) => Math.sqrt(soMuc);
/**
 * Mục bỏ tay vì xếp loại còn tranh cãi (U25): "thạch anh mắt mèo chiếu xạ" bán thay mắt hổ là đá khác biến thể
 * được xử lý, vừa xử lý vừa giả.
 */
const BO_MUC = new Set(['mat-ho:Thạch anh mắt mèo chiếu xạ']);
/** Đề phải có ít nhất một dấu hiệu quan sát/đo được; đoạn chỉ nói "cần phòng lab" thì không có gì để đoán (U22). */
const CO_DAU_HIEU = /\d|thấy|soi|kính|phóng đại|bao thể|bọt khí|vân|sợi|(?<!\p{L})kim(?!\p{L})|tinh thể|vết|tụ|dải|vằn|hạt|ống|chấm|màng|chìm|nổi|lơ lửng|cát khai|chiết suất|tỷ trọng|độ cứng|phát quang|đa sắc|lưỡng sắc|phổ|ánh|bóng|màu/iu;
const CHI_CAN_LAB = /phòng (?:kiểm định|lab|thí nghiệm|giám định)/iu;
const CO_QUAN_SAT = /thấy|soi|dưới kính|kính lúp|phóng đại|\d,\d/iu;
const coDauHieu = (s: string) => CO_DAU_HIEU.test(s) && !(CHI_CAN_LAB.test(s) && !CO_QUAN_SAT.test(s));

/** Regex chỉ khớp từ đứng riêng: "giả" không khớp trong "giải". */
const tuRieng = (ds: string, co = 'u') => new RegExp(String.raw`(?<!\p{L})(?:${ds})(?!\p{L})`, co);
const TU_XU_LY = tuRieng('nhuộm|nung(?! chảy)|tẩm|lấp vết nứt|lấp|chiếu xạ|phủ|khuếch tán|zachery|xử lý|nứt nhiệt|tẩy trắng');
const TU_TONG_HOP = tuRieng('tổng hợp');
const TU_GIA = tuRieng('thuỷ tinh|thủy tinh|nhựa|ghép|doublet|triplet|goldstone|cubic zirconia|cz|yag|men sứ|gốm|giả|slocum');
/** Mọi từ chỉ loại, che khỏi đoạn đề để chữ không tự nói đáp án. */
const TU_CHE = tuRieng('tự nhiên|tổng hợp|nhân tạo|thuỷ tinh|thủy tinh|nhựa|ghép|doublet|triplet|giả|mô phỏng|nhuộm|nung|tẩm|lấp|chiếu xạ|phủ|khuếch tán|xử lý|polymer|gốm|men sứ|goldstone|slocum|cubic zirconia|yag|verneuil|trợ dung|thuỷ nhiệt|thủy nhiệt|gilson|hpht|cvd|czochralski', 'giu');
const AN_LOAI = '(ẩn)';

const tenCua = (d: Pick<DaGame, 'ten' | 'tenEn' | 'tenViet'>) => [d.ten, d.tenEn ?? '', d.tenViet ?? ''].filter(Boolean);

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
  const nhom = (dl.nhom as { slug: string; ten: string; tenEn?: string; tenViet?: string }[] | undefined)?.find((n) => n.slug === chu.nhom);
  // "Cùng loài": tên mục chứa tên đá, tên nhóm của đá (cả tên Việt: "Quartz" / "Thạch anh"), hoặc khớp một trang đá cùng nhóm.
  const cungLoai = [...tenCua(chu), nhom?.ten ?? '', nhom?.tenEn ?? '', nhom?.tenViet ?? ''].some((ten) => ten && t.includes(thuong(ten)))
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
  // Một ký hiệu che cho cả tên và từ chỉ loại (U22): hai ký hiệu khác nhau tự lộ chỗ nào là từ chỉ loại.
  return che(boNguon(chu)).replaceAll(AN_TEN, AN_LOAI).replace(TU_CHE, AN_LOAI).replace(/(\(ẩn\)\s*){2,}/gu, `${AN_LOAI} `).trim();
}

/**
 * Bỏ cụm trích nguồn khỏi đề (U22, F6: nguồn chỉ ở bài viết): "Theo phân loại Stockton và Manson (1985), …",
 * "(theo GIA)", câu "… được Peretti xác định năm 1996 là …".
 */
export function boNguon(chu: string) {
  return chu
    .replace(/\s*\((?:theo\s+)?(?:GIA|G&G|Gems & Gemology|Handbook of Mineralogy|LMHC|Mindat)[^)]*\)/gu, '')
    .replace(/(^|[.;]\s+)Theo (?:[^,.;]{1,60}?\(\d{4}\)|GIA|G&G|Gems & Gemology|LMHC|Handbook of Mineralogy),\s*(\p{L})/gu,
      (_m, dau: string, chu1: string) => `${dau}${chu1.toLocaleUpperCase('vi')}`)
    .split(/(?<=[.;])\s+/u)
    .filter((cau) => !/\p{Lu}\p{Ll}+ (?:xác định|công bố|mô tả|ghi nhận) (?:năm|vào năm) \d{4}/u.test(cau))
    .join(' ')
    .trim();
}

const loCoLoai = (s: string) => {
  TU_CHE.lastIndex = 0;
  return TU_CHE.test(s);
};

/** Đoạn bị che quá 3 chỗ thì thành câu đố chữ: bỏ mục đó. */
const CHE_TOI_DA = 3;
/** Đoạn dài quá thì bỏ hẳn mục (không cắt giữa chừng, tránh mất câu chứa số đo quyết định). */
const DAI_TOI_DA = 400;
/** Chỗ che vẫn lộ đáp án qua phép đối chiếu ("tách được nó khỏi đá (ẩn)", "trùng đá (ẩn)"). */
const LO_QUA_DOI_CHIEU = /(?<!\p{L})(khỏi|trùng) đá \(ẩn\)/u;
export const soChe = (s: string) => (s.match(/\(ẩn( tên)?\)/gu) ?? []).length;
const dungDuoc = (doan: string) => doan.length <= DAI_TOI_DA && soChe(doan) <= CHE_TOI_DA && !LO_QUA_DOI_CHIEU.test(doan);

/** Mục thật/giả. Lúc build cắt `da` còn slug + tên (cat-du-lieu.ts) để trang không tải cả dữ liệu đá. */
export type MucThatGia = { da: Pick<DaGame, 'slug' | 'ten'>; loai: Loai; ten: string; doan: string[]; goc: string };
const chuCon = (s: string) => s.replace(/\(ẩn( tên)?\)/gu, '').trim();

/** Mọi mục dùng được cho chế độ thật/giả. Chạy lúc build (du-lieu-that-gia.json) và trong script tự kiểm. */
export function mucThatGia(dl: DuLieuGame): MucThatGia[] {
  const ds: MucThatGia[] = [];
  for (const d of dl.da) {
    for (const n of d.deNham) {
      if (!n.cachPhanBiet || BO_MUC.has(`${d.slug}:${n.ten}`)) continue;
      const loai = xepLoai(d, n, dl);
      if (!loai) continue;
      const doan = cheDoan(n.cachPhanBiet, d, n, dl);
      if (chuCon(doan).length < 60 || !dungDuoc(doan) || !coDauHieu(doan)) continue;
      ds.push({ da: d, loai, ten: n.ten, doan: [doan], goc: boNguon(n.cachPhanBiet) });
    }
    // Câu "tự nhiên": bao thể tự nhiên của chính đá (bỏ dòng nhắc tổng hợp/xử lý/giả). Đọc bản chưa che
    // (baoTheGoc) để giữ tên chính đá khách gọi, chỉ che tên đá khác (U22).
    const bt = (d.kiemDinh?.baoTheGoc ?? d.kiemDinh?.baoThe ?? [])
      .filter((x) => !/tổng hợp|nhân tạo|nung|xử lý|giả|nhuộm|tẩm|lấp|thuỷ tinh|thủy tinh|chiếu xạ|không mô tả|chưa (có|ghi)/iu.test(x));
    const doanBt = bt.map((x) => cheDoan(x, d, null, dl)).filter(Boolean);
    const noi = doanBt.join(' ');
    if (chuCon(noi).length >= 60 && dungDuoc(noi) && coDauHieu(noi)) {
      ds.push({ da: d, loai: 'tu-nhien', ten: `${d.ten} tự nhiên`, doan: doanBt, goc: boNguon(bt.join(' ')) });
    }
  }
  return ds;
}

export function taoCauThatGia(dl: unknown, rand: () => number = Math.random, ds = mucThatGia(dl as DuLieuGame), boQua?: string): Cau | null {
  if (!ds.length) return null;
  // Chọn loại theo trọng số (căn bậc hai số mục), rồi chọn mục trong loại đó.
  const coLoai = THU_TU_LOAI.filter((l) => ds.some((m) => m.loai === l));
  const soMuc = (l: Loai) => ds.filter((m) => m.loai === l).length;
  const tongTrongSo = coLoai.reduce((s, l) => s + trongSoLoai(soMuc(l)), 0);
  const chonLoai = () => {
    let r = rand() * tongTrongSo;
    for (const l of coLoai) if ((r -= trongSoLoai(soMuc(l))) < 0) return l;
    return coLoai[coLoai.length - 1];
  };
  for (let lan = 0; lan < 10; lan++) {
    const loai = chonLoai();
    const m = chon1(ds.filter((x) => x.loai === loai), rand);
    const id = `tg:${m.da.slug}:${m.ten}`;
    if (id === boQua) continue;
    // Phản hồi một câu: mẫu thật là gì và vì sao thuộc khả năng đó. Đoạn gốc (chưa che) để trong phần "Trích bài".
    const lyDo: Record<Loai, string> = {
      'tu-nhien': `Đây là bao thể của ${m.da.ten} tự nhiên. Bao thể tự nhiên vẫn còn sau nhiều kiểu xử lý, nên chưa loại trừ được xử lý.`,
      'tong-hop': `${m.ten}: cùng loài, do người tạo.`,
      gia: `${m.ten}: vật liệu khác, chỉ trông giống ${m.da.ten}.`,
      'xu-ly': `${m.ten}: đúng loài, nhưng đã qua xử lý.`,
    };
    return {
      id,
      hoi: `Mẫu khách gọi là ${m.da.ten}. Đoạn này cho thấy gì?`,
      trich: m.doan,
      luaChon: THU_TU_LOAI.map((l) => ({ ma: l, chu: TEN_LOAI[l] })),
      dung: m.loai,
      giaiThich: {
        dong: [lyDo[m.loai]],
        trich: { chu: m.goc },
        lienKet: [{ href: `/da/${m.da.slug}/`, chu: `Đọc bài ${m.da.ten}` }],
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
/** Câu đầu của một đoạn (cắt ở dấu chấm câu đứng trước chữ hoa). */
export const cauDau = (s: string) => s.split(/(?<=[.!?…])\s+(?=[\p{Lu}"“(])/u)[0].trim();
/** Hạ chữ hoa đầu câu khi đặt sau dấu ":" (giữ nguyên nếu là viết tắt như "GIA", "UV"). */
const thuongChuDau = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s[0].toLocaleLowerCase('vi') + s.slice(1) : s);
/** Hai thuật ngữ "dính" nhau: tên của bên này xuất hiện trong định nghĩa bên kia → không làm phương án nhiễu. */
const dinhNhau = (a: ThuatNgu, b: ThuatNgu) => !!coTen(a.dinhNghia, manhTen(b)) || !!coTen(b.dinhNghia, manhTen(a));

/**
 * Đuôi tên (U23): tên ≥ 3 chữ thì che cả cụm sau chữ đầu ("Ánh kim cương" → "kim cương", "Hệ tinh thể" →
 * "tinh thể"), vì định nghĩa hay viết lại đúng cụm đó ("ánh của kim cương").
 */
const duoiTen = (t: ThuatNgu) => {
  const tu = t.ten.replace(/\s*\([^)]*\)/gu, '').split(/[\s,]+/u).filter(Boolean);
  return tu.length >= 3 ? [tu.slice(1).join(' ')] : [];
};
/** Tên hai chữ, chữ sau ≥ 4 ký tự vẫn đứng riêng trong đề ("Ánh nhựa": "giống nhựa cây"): bỏ đề định nghĩa. */
const loDuoi = (de: string, t: ThuatNgu) => {
  const tu = t.ten.replace(/\s*\([^)]*\)/gu, '').split(/\s+/u).filter(Boolean);
  return tu.length === 2 && tu[1].length >= 4 && coTu(de, tu[1]);
};
/** Cụm thường gặp không được che dù chứa tên thuật ngữ ngắn: "ánh sáng" không thành "(ẩn tên) sáng" (U23). */
const GIU_NGUYEN = /(ánh sáng)/iu;
const cheGiu = (che: (s: string) => string, s: string) =>
  s.split(GIU_NGUYEN).map((x, i) => (i % 2 ? x : x.replace(/^(\s*)([\s\S]*?)(\s*)$/u, (_m, a, b, c) => `${a}${b ? che(b) : ''}${c}`))).join('');

export function taoCauThuatNgu(dl: { thuatNgu?: unknown }, rand: () => number = Math.random, boQua?: string): Cau | null {
  const ds = (dl.thuatNgu as ThuatNgu[] | undefined) ?? [];
  if (ds.length < 4) return null;
  for (let lan = 0; lan < 20; lan++) {
    const t = chon1(ds, rand);
    const kieu = t.tenEn && thuong(t.tenEn) !== thuong(t.ten) && rand() < 0.35 ? 'en' : 'dinh-nghia';
    const id = `tn:${kieu}:${t.slug}`;
    if (id === boQua) continue;
    // Phương án nhiễu: ưu tiên thuật ngữ cùng từ đầu hoặc tên dài gần bằng (khó đoán hơn lấy ngẫu nhiên mọi nhóm).
    const hopLe = tron(ds.filter((x) => x.slug !== t.slug && thuong(x.ten) !== thuong(t.ten) && !dinhNhau(t, x)
      && (kieu === 'dinh-nghia' || (x.tenEn && thuong(x.tenEn) !== thuong(t.tenEn!)))), rand);
    const tuDau = (s: string) => thuong(s).split(/\s+/u)[0];
    const gan = (x: ThuatNgu) => (tuDau(x.ten) === tuDau(t.ten) ? 0 : 1) * 100 + Math.abs(x.ten.length - t.ten.length);
    const nhieu = tron(hopLe.sort((a, b) => gan(a) - gan(b)).slice(0, 8), rand).slice(0, 3);
    if (nhieu.length < 3) continue;
    const luaChon = tron([t, ...nhieu], rand).map((x) => ({ ma: x.slug, chu: x.ten }));
    const lienKet = [{ href: `/thuat-ngu/${t.slug}/`, chu: `Xem “${t.ten}”` }];
    const dau = cauDau(t.dinhNghia);
    // Định nghĩa đầy đủ chỉ để trong "Trích bài" khi phần đã hiện chưa đủ.
    const trichDu = (daHien: string) => (daHien.length < t.dinhNghia.length ? { chu: t.dinhNghia } : undefined);
    if (kieu === 'en') {
      return {
        id, hoi: `“${t.tenEn}” tiếng Việt là gì?`, luaChon, dung: t.slug,
        giaiThich: { dong: [`${t.ten}: ${thuongChuDau(dau)}`], trich: trichDu(dau), lienKet },
      };
    }
    const ten = [...manhTen(t), ...duoiTen(t)];
    const giu = !ten.some((x) => GIU_NGUYEN.test(x));
    const cheTen = taoCheTen(ten);
    const che = (s: string) => (giu ? cheGiu(cheTen, s) : cheTen(s));
    // Cụm giữ nguyên vẫn tính là lộ ("Ánh": "do ánh sáng phản xạ"): không che vỡ chữ, cũng không ra đề đó.
    const lo = (s: string) => !!coTen(s, ten) || loDuoi(s, t);
    // Đề chỉ lấy câu đầu của định nghĩa; câu đầu quá ngắn sau khi che thì dùng cả định nghĩa.
    const deDau = che(dau);
    const dinhNghia = deDau.replace(/\(ẩn tên\)/gu, '').trim().length >= 25 && !lo(deDau) ? deDau : che(t.dinhNghia);
    if (lo(dinhNghia) || dinhNghia.replace(/\(ẩn tên\)/gu, '').trim().length < 25) continue;
    const coEn = t.tenEn && !thuong(t.ten).includes(thuong(t.tenEn));
    return {
      id, hoi: 'Đây là thuật ngữ nào?', trich: [dinhNghia], luaChon, dung: t.slug,
      giaiThich: { dong: coEn ? [`Tiếng Anh: ${t.tenEn}.`] : [], trich: trichDu(dinhNghia === deDau ? dau : t.dinhNghia), lienKet },
    };
  }
  return null;
}

// =====================================================================
// (d) Đá này từ đâu? — theo bản đồ của trang
// =====================================================================
export type Diem = { id: string; ten: string; quocGia: string; viDo: number; kinhDo: number; da: string[]; trang?: string };
const tenDiem = (p: Diem) => (p.ten === p.quocGia ? p.ten : `${p.ten}, ${p.quocGia}`);
/** Tên ngắn cho nút đáp án (bỏ phần trong ngoặc): "Goshen (hạt Hampshire, Massachusetts), Hoa Kỳ" → "Goshen, Hoa Kỳ". */
const tenNgan = (p: Diem) => {
  const ten = p.ten.replace(/\s*\([^)]*\)/gu, '').trim() || p.ten;
  return ten === p.quocGia ? ten : `${ten}, ${p.quocGia}`;
};
/** Tên nơi lộ đáp án qua gốc tên đá ("Goshenite" ↔ "Goshen", "Tsavorite" ↔ "Tsavo"): hai từ chung ≥5 chữ đầu. */
const loQuaTen = (d: DaNguonGoc, p: Diem) => {
  const tu = (s: string) => thuong(s).split(/[^\p{L}]+/u).filter((x) => x.length >= 5);
  const noi = tu(tenDiem(p));
  return tenCua(d).flatMap(tu).some((a) => noi.some((b) => a.slice(0, 5) === b.slice(0, 5)));
};
/** Liệt kê tối đa n mục, phần còn lại ghi "và k nơi khác". */
const lietKe = (ds: string[], n: number, donVi: string, ngan = '; ') =>
  ds.length <= n ? ds.join(ngan) : `${ds.slice(0, n).join(ngan)} và ${ds.length - n} ${donVi} khác`;

/** Đá ở chế độ "Đá này từ đâu?" (du-lieu-nguon-goc.json); bản đầy đủ du-lieu.json cũng khớp kiểu này. */
export type DaNguonGoc = Pick<DaGame, 'slug' | 'ten' | 'tenEn' | 'nuocNhac'>;

export function taoCauNguonGoc(dl: { da: DaNguonGoc[]; diem?: unknown }, rand: () => number = Math.random, boQua?: string): Cau | null {
  const diem = ((dl.diem as Diem[] | undefined) ?? []).filter((p) => p.da.length);
  const daCo = dl.da.filter((d) => diem.some((p) => p.da.includes(d.slug)));
  if (diem.length < 4 || daCo.length < 4) return null;
  // N15: nước có chấm ghi đá này, cộng nước bài đá có nhắc (bản đồ chưa ghi hết): không làm phương án nhiễu,
  // để người biết đúng (vd. kim cương ở Nga) không bị chấm sai.
  const nuocCo = (d: DaNguonGoc) =>
    new Set([...diem.filter((p) => p.da.includes(d.slug)).map((p) => p.quocGia), ...(d.nuocNhac ?? [])]);
  for (let lan = 0; lan < 30; lan++) {
    if (rand() < 0.5) {
      // Kiểu 1: đá → nơi. Phương án nhiễu chỉ lấy ở nước không có điểm nào ghi đá này.
      const d = chon1(daCo, rand);
      const id = `ng:da:${d.slug}`;
      if (id === boQua) continue;
      const co = nuocCo(d);
      const coDung = diem.filter((p) => p.da.includes(d.slug) && !loQuaTen(d, p));
      if (!coDung.length) continue;
      const dung = chon1(coDung, rand);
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
        hoi: `${d.ten} có ở đâu?`,
        luaChon: tron([dung, ...nhieu], rand).map((p) => ({ ma: p.id, chu: tenNgan(p) })),
        dung: dung.id,
        giaiThich: {
          // Nơi đúng đứng đầu, ghi đủ tên; tối đa 3 nơi, phần còn lại đã có chấm trên bản đồ.
          dong: [tatCa.length === 1
            ? `Bản đồ ghi 1 nơi có ${d.ten}: ${tenDiem(dung)}.`
            : `Bản đồ ghi ${tatCa.length} nơi có ${d.ten}, gồm ${lietKe([dung, ...tatCa.filter((p) => p !== dung)].map(tenDiem), 3, 'nơi')}.`],
          lienKet: [{ href: `/mo/?da=${d.slug}`, chu: `Các nơi có ${d.ten} ở trang Mỏ đá quý` }],
        },
        banDo: { diem: tatCa.map((p) => p.id), noiBat: dung.id },
      };
    }
    // Kiểu 2: nơi → đá. Ưu tiên mỏ Việt Nam một nửa số lần.
    const vn = diem.filter((p) => p.quocGia === 'Việt Nam');
    const p = rand() < 0.5 && vn.length ? chon1(vn, rand) : chon1(diem, rand);
    const id = `ng:noi:${p.id}`;
    if (id === boQua) continue;
    const coO = dl.da.filter((d) => p.da.includes(d.slug) && !loQuaTen(d, p));
    if (!coO.length) continue;
    const dung = chon1(coO, rand);
    const trongNuoc = new Set(diem.filter((x) => x.quocGia === p.quocGia).flatMap((x) => x.da));
    const nhieu = tron(daCo.filter((d) => !trongNuoc.has(d.slug) && !d.nuocNhac?.includes(p.quocGia)), rand).slice(0, 3);
    if (nhieu.length < 3) continue;
    const tenDa = (slug: string) => dl.da.find((d) => d.slug === slug)?.ten ?? slug;
    // U24: đáp án đứng đầu danh sách giải thích, kể cả khi nơi đó có hơn 5 đá.
    const thuTu = [dung.slug, ...p.da.filter((s) => s !== dung.slug)];
    return {
      id,
      hoi: `Ở ${tenNgan(p)} có đá nào?`,
      luaChon: tron([dung, ...nhieu], rand).map((d) => ({ ma: d.slug, chu: d.ten })),
      dung: dung.slug,
      giaiThich: {
        dong: [`${tenDiem(p)} có ${lietKe(thuTu.map(tenDa), 5, 'đá', ', ')}.`],
        lienKet: [p.trang
          ? { href: p.trang, chu: `Đọc trang mỏ ${tenNgan(p).replace(/, Việt Nam$/u, '')}` }
          : { href: `/mo/#noi-${p.id}`, chu: `Đọc về ${tenNgan(p)} ở trang Mỏ đá quý` }],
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

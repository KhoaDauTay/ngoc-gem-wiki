// Trường dữ liệu thêm cho Xưởng dụng cụ (docs/lab/xuong-hop-dong.md mục "Dữ liệu"), đọc từ chữ bài:
//   - quangPho: hàng "Kính quang phổ" / "Quang phổ" / "Phổ hấp thụ" trong mục "Nhận biết & kiểm định" của bài đá;
//   - chelsea: hàng "Kính lọc Chelsea";
//   - goc2V: góc 2V ở hàng "Quang tính" (chỉ đá lưỡng trục), cho quả cầu giao thoa;
//   - bảng của bài carat (hệ số ước khối lượng, cỡ 1 carat) và bài máy thử kim cương (DungCu thêm).
// Module thuần TS (không import astro:) để script Node kiểm được. Không thêm số nào ngoài chữ bài.
// Bàn thẩm định không đọc các trường này (không đổi hành vi game). Chữ giữ nguyên tên đá: Xưởng hiện tên công khai.
import { mucNhanBiet, docHang, lamSach, boNgoac, docQuangTinh } from './bang-kiem-dinh.ts';

// ---------- Kiểu ----------
/** Một nét trong thị kính: vạch hẹp, dải rộng, hay vùng tắt từ đầu tím (400 nm) tới `nm`. */
export type NetPho = {
  kieu: 'vach' | 'dai' | 'tat';
  /** Bước sóng bài ghi (nm). Khoảng "680–690" thì nm = 680, den = 690. */
  nm: number;
  den?: number;
  /** Mức bài ghi: "mạnh", "yếu"/"mờ". Không ghi thì bỏ trống. */
  muc?: 'manh' | 'yeu';
  /** Câu có rào ("có thể", "đôi khi", "thường"…): chỉ vẽ khi dụng cụ cho bật "có khi thấy". */
  rao?: true;
  /**
   * v4: "hấp thụ ở vùng đỏ trên N nm": dải từ N tới mép đỏ của thị kính (den = MEP_DO, không phải số bài ghi).
   * Nơi hiện chữ nên ghi "trên N nm" thay cho khoảng N–700.
   */
  denMep?: true;
};
/** Mép đỏ của thị kính Xưởng (quang-pho.ts vẽ 400–700 nm): đầu kia của dải "vùng đỏ trên N nm". */
export const MEP_DO = 700;
export type HangQuangPho = {
  /** Điều kiện bài ghi ("loại crom", "Viên nhạt", "pyrope đỏ sẫm"); null = chung cho đá. */
  dieuKien: string | null;
  /**
   * co-so: có ít nhất một nét chắc chắn; rao: chỉ có nét trong câu rào; khong: bài ghi không có vạch/không đặc trưng;
   * thieu-so: bài tả bằng chữ, không có số nm (không vẽ, ghi "chưa có dữ liệu").
   */
  kieu: 'co-so' | 'rao' | 'khong' | 'thieu-so';
  net: NetPho[];
  /** Bài ghi "không đặc trưng", "không đủ để chẩn đoán", "không quyết định" kèm các nét. */
  khongChanDoan?: true;
  /** Chữ bài (đã bỏ thẻ, bỏ phần trong ngoặc). */
  chu: string;
};
export type QuangPhoBai = { hang: HangQuangPho[] };

export type HangChelsea = {
  dieuKien: string | null;
  /** co: bài ghi màu hiện qua kính; khong: bài ghi không phản ứng. */
  phanUng: 'co' | 'khong';
  /** Tên màu đúng chữ bài: 'đỏ', 'hồng', 'lục', 'cam', 'đỏ cam'… */
  mau: string[];
  yeu?: true;
  rao?: true;
  /** Điều kiện là đá nhuộm (jasper nhuộm): dụng cụ ghi rõ, không coi là đá tự nhiên. */
  nhuom?: true;
  chu: string;
};
export type ChelseaBai = { hang: HangChelsea[] };

/** Góc 2V (độ) ở hàng Quang tính; chỉ đá lưỡng trục. gan = bài ghi "gần"/"khoảng". */
export type Goc2V = { min: number; max: number; gan?: true };

/** Trường thêm trên mỗi DaGame (không có = bài không ghi). */
export type ThemXuongDa = {
  quangPho?: QuangPhoBai;
  chelsea?: ChelseaBai;
  goc2V?: Goc2V;
  thuKimCuong?: HangThuKimCuong[];
};

export type HeSoHinh = { hinh: string; cachDo: 'duong-kinh' | 'dai-rong'; heSo: number };
export type CoMotCarat = { slug: string[]; ten: string; tyTrong: number; theTich: number | null; duongKinh: number | null; ghiChu: string | null };
export type HangThuKimCuong = { ten: string; butNhiet: string | null; butDien: string | null; tachTiep: string | null };
/** Trường thêm trong DungCu. */
export type ThemXuongDungCu = {
  carat?: { bai: string; heSo: HeSoHinh[]; motCarat: CoMotCarat[] };
  thuKimCuong?: { bai: string; hang: HangThuKimCuong[] };
};

// ---------- Chung ----------
const thuong = (s: string) => s.normalize('NFC').toLocaleLowerCase('vi');
const so = (s: string) => Number(s.replace(',', '.'));
/** Tách câu: theo ';' ngoài ngoặc và theo dấu chấm kết câu. */
function tachCau(s: string): string[] {
  const kq: string[] = [];
  let cap = 0;
  let dau = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') cap++;
    else if (c === ')') cap = Math.max(0, cap - 1);
    else if (cap === 0 && (c === ';' || (c === '.' && (i === s.length - 1 || /\s/.test(s[i + 1]))))) {
      kq.push(s.slice(dau, i));
      dau = i + 1;
    }
  }
  kq.push(s.slice(dau));
  return kq.map((x) => x.trim()).filter(Boolean);
}

/** Các ô (nhãn, chữ) khớp nhãn: hàng bảng trước; không có hàng nào thì đọc dòng liệt kê "- Nhãn: chữ". */
function docMuc(than: string | undefined, nhan: RegExp): { nhan: string; chu: string }[] {
  const muc = mucNhanBiet(than);
  if (!muc) return [];
  const hang = docHang(muc)
    .filter((h) => nhan.test(h.nhan) && h.o.length)
    .map((h) => ({ nhan: h.nhan, chu: h.o[0].chu }));
  if (hang.length) return hang;
  const ds: { nhan: string; chu: string }[] = [];
  for (const dong of muc.split('\n')) {
    const d = lamSach(dong);
    const m = d.match(/^(?:[-*]|\d+\.)\s*([^:]{2,60}?)\s*:\s*(.+)$/u) ?? d.match(/^(?:[-*]|\d+\.)\s*(Kính quang phổ)\s+(không .+)$/iu);
    if (m && nhan.test(m[1])) ds.push({ nhan: m[1], chu: m[2] });
  }
  return ds;
}

const RAO = /(?<!\p{L})(?:có thể|đôi khi|có khi|thường|có viên|hay có)(?!\p{L})/iu;
const KHONG_CD = /không (?:đủ để |có giá trị )?chẩn đoán|không đặc trưng|không quyết định|không cho dấu hiệu/u;
const boRao = (s: string) => s.replace(new RegExp(RAO.source, 'giu'), ' ').replace(/\s+/g, ' ').trim();

// ---------- Kính quang phổ ----------
const NHAN_PHO = /^(?:kính quang phổ|quang phổ|phổ hấp thụ)/iu;
// Thứ tự: cụm dài trước cụm ngắn.
const TOKEN_PHO = new RegExp([
  String.raw`(?<tat>vùng hấp thụ rộng dưới|hấp thụ toàn phần dưới|hấp thụ rộng dưới|vùng tắt tới|ngưỡng cắt)`,
  // v4: hấp thụ phía đầu đỏ ("hấp thụ ở vùng đỏ trên 640 nm", "hấp thụ toàn phần trên 700 nm").
  String.raw`(?<tren>vùng đỏ trên|hấp thụ toàn phần trên|hấp thụ rộng trên|hấp thụ mạnh trên|hấp thụ trên)`,
  String.raw`(?<vach>vạch kép|vạch đôi|cặp vạch|cụm vạch|vạch)`,
  String.raw`(?<dai>cặp dải|dải)`,
  String.raw`(?<rao>có thể|đôi khi|có khi|thường|có viên|hay có)`,
  String.raw`(?<phu>không có|không thấy|không còn)`,
  String.raw`(?<manh>rất mạnh|mạnh)`,
  String.raw`(?<yeu>rất yếu|yếu|mờ)`,
].map((x) => String.raw`(?<!\p{L})${x}(?!\p{L})`).join('|')
  + String.raw`|(?<![\d,])(?<so>\d{3}(?:,\d)?)(?!\d)(?:\s*[–-]\s*(?<den>\d{3}(?:,\d)?)(?!\d))?`, 'giu');

/** Đọc các nét trong một câu (đã bỏ ngoặc). */
function netTrongCau(cau: string, raoSan: boolean): NetPho[] {
  const ds: NetPho[] = [];
  let kieu: NetPho['kieu'] = 'vach';
  let sau: NetPho['kieu'] = 'vach';
  let muc: NetPho['muc'];
  let rao = raoSan;
  let phu = false;
  let tren = false;
  for (const m of thuong(cau).matchAll(TOKEN_PHO)) {
    const g = m.groups!;
    if (g.tren) { tren = true; muc = undefined; }
    else if (g.tat) { kieu = 'tat'; muc = undefined; }
    else if (g.vach) { kieu = sau = 'vach'; muc = undefined; }
    else if (g.dai) { kieu = sau = 'dai'; muc = undefined; }
    else if (g.rao) rao = true;
    else if (g.phu) phu = true;
    else if (g.manh) muc = 'manh';
    else if (g.yeu) muc = 'yeu';
    else if (g.so) {
      const nm = so(g.so);
      const den = g.den ? so(g.den) : undefined;
      if (phu || nm < 380 || nm > 760 || (den != null && (den <= nm || den > 760))) continue;
      if (tren) {
        // Chỉ số đầu sau "trên" là ngưỡng; số sau đó đọc như thường. Ngưỡng ở mép đỏ trở lên: không vẽ được, bỏ.
        tren = false;
        if (nm < MEP_DO) {
          ds.push({ kieu: 'dai', nm, den: MEP_DO, denMep: true, ...(muc ? { muc } : {}), ...(rao ? { rao: true as const } : {}) });
        }
        continue;
      }
      ds.push({ kieu, nm, ...(den != null ? { den } : {}), ...(muc ? { muc } : {}), ...(rao ? { rao: true as const } : {}) });
      // "Vùng tắt tới 430 nm và 500–600 nm": chỉ số đầu tiên là ngưỡng tắt.
      if (kieu === 'tat') kieu = sau === 'vach' ? 'dai' : sau;
    }
  }
  return ds;
}

/** Điều kiện ở đầu câu: "Viên nhạt: …", "Đá vàng có dải…", "đá chứa crom có thêm…", "Jasper tự nhiên không có…". */
function tachDieuKien(cau: string): { dk: string | null; than: string; khongCD: boolean } {
  const hai = cau.match(/^([^:]{2,60}):\s*(.+)$/u);
  if (hai) {
    if (KHONG_CD.test(thuong(hai[1]))) return { dk: null, than: hai[2], khongCD: true };
    if (/^phổ\s/iu.test(hai[1])) return { dk: null, than: hai[2], khongCD: false };
    return { dk: hai[1].trim(), than: hai[2], khongCD: false };
  }
  const chu = cau.match(/^((?:đá|viên|loại|mẫu)\s[^,]*?)\s+((?:có thêm|cho|có)\s.+)$/iu);
  // "Đá Lục Yên không có đỉnh…": "không" thuộc vị ngữ, không thuộc điều kiện.
  if (chu && !/(?<!\p{L})không$/iu.test(chu[1])) return { dk: boRao(chu[1]) || null, than: chu[2], khongCD: false };
  const khong = cau.match(/^([^,]{2,40}?)\s+(không (?:có|cho|thấy)\s.+)$/iu);
  if (khong && !/^(?:kính|phổ)/iu.test(khong[1])) return { dk: boRao(khong[1]) || null, than: khong[2], khongCD: false };
  return { dk: null, than: cau, khongCD: false };
}

/** Kính quang phổ theo bài. null = bài không có hàng, hoặc mọi câu là số máy đo / đá nhuộm. */
export function quangPhoTuBai(than: string | undefined): QuangPhoBai | null {
  const theoDk = new Map<string, { dk: string | null; net: NetPho[]; khong: boolean; khongCD: boolean; chu: string[] }>();
  for (const o of docMuc(than, NHAN_PHO)) {
    const nhan = boNgoac(o.nhan).replace(/\s*cầm tay\s*/iu, ' ').trim();
    const dkNhan = o.nhan.match(/\(([^)]+)\)/u)?.[1] ?? nhan.match(/,\s*(.+)$/u)?.[1] ?? null;
    const raoNhan = KHONG_CD.test(thuong(nhan));
    for (const cauGoc of tachCau(o.chu)) {
      // Số máy đo (heliodor "máy đo"), cực đại/cực tiểu hấp thụ, câu về đá nhuộm hay tổng hợp: không phải kính cầm tay.
      if (/máy|cực tiểu|cực đại|nhuộm|tổng hợp/iu.test(cauGoc)) continue;
      const cau = boNgoac(cauGoc);
      if (!cau) continue;
      const t = tachDieuKien(cau);
      const dk = t.dk ?? dkNhan;
      const khoa = dk ? thuong(dk) : '';
      const x = theoDk.get(khoa) ?? { dk, net: [], khong: false, khongCD: raoNhan, chu: [] };
      const thanT = thuong(t.than);
      x.khongCD ||= t.khongCD || KHONG_CD.test(thanT);
      // Phủ định và rào đọc trên cả câu (điều kiện có thể chứa "có khi", "không").
      const net = netTrongCau(cau, raoNhan);
      // "Không có vạch…" mà câu không có số nào: bài ghi không thấy phổ. "Không có đỉnh 585 nm" thì không tính.
      if (/^(?:không|chưa)(?!\p{L})/u.test(boRao(thanT)) && !/\d{3}/u.test(thanT)) x.khong = true;
      x.net.push(...net);
      x.chu.push(cau);
      theoDk.set(khoa, x);
    }
  }
  const hang: HangQuangPho[] = [...theoDk.values()].map((x) => {
    const net = x.net.filter((n, i) => x.net.findIndex((k) => k.kieu === n.kieu && k.nm === n.nm && k.den === n.den) === i);
    const kieu: HangQuangPho['kieu'] = net.some((n) => !n.rao) ? 'co-so' : x.khong ? 'khong' : net.length ? 'rao' : 'thieu-so';
    return { dieuKien: x.dk, kieu, net, ...(x.khongCD && kieu !== 'khong' ? { khongChanDoan: true as const } : {}), chu: x.chu.join('; ') };
  });
  return hang.length ? { hang } : null;
}

// ---------- Kính lọc Chelsea ----------
const MAU_CHELSEA = ['đỏ cam', 'đỏ', 'hồng', 'cam', 'lục', 'vàng', 'lam', 'tím', 'xanh'];
const RE_MAU = new RegExp(String.raw`(?<!\p{L})(${MAU_CHELSEA.join('|')})(?!\p{L})`, 'gu');

// "Không phản ứng", "Viên nhiều sắt không đổi màu", "không hiện đỏ": phần trước là điều kiện.
const CHELSEA_KHONG = /^(.*?)\s*(?<!\p{L})không (?:có )?(?:phản ứng|đổi màu|hiện (?:màu )?(?:đỏ|hồng))(?!\p{L})/iu;
const HIEN = /(?<!\p{L})hiện(?!\p{L})/iu;
// Câu đầu của ô mở đầu bằng màu ("Đỏ rực", "Hồng đến đỏ"): đọc như "Hiện đỏ rực". Câu sau thì không
// ("Đỏ rực từng được coi là dấu hiệu…" ở ngọc lục bảo là lời bàn, không phải phản ứng).
const DAU_MAU = new RegExp(String.raw`^(?:${MAU_CHELSEA.join('|')})(?!\p{L})`, 'u');

export function chelseaTuBai(than: string | undefined): ChelseaBai | null {
  const hang: HangChelsea[] = [];
  for (const o of docMuc(than, /^kính lọc chelsea/iu)) {
    for (const [iCau, cau] of tachCau(boNgoac(o.chu)).entries()) {
      // Ghép lại mẩu không có "hiện" vào mẩu trước ("Hiện đỏ, mạnh yếu theo lượng crom"); mẩu "không phản ứng" đứng riêng.
      const manh: string[] = [];
      for (const p of cau.split(/,\s+/u)) {
        if (manh.length && !HIEN.test(p) && !CHELSEA_KHONG.test(p)) manh[manh.length - 1] += `, ${p}`;
        else manh.push(p);
      }
      for (const p of manh) {
        const t = thuong(p);
        const k = p.match(CHELSEA_KHONG);
        if (k && !HIEN.test(k[1])) {
          const dk = boRao(k[1]) || null;
          hang.push({
            dieuKien: dk,
            phanUng: 'khong',
            mau: [],
            ...(RAO.test(t) ? { rao: true as const } : {}),
            ...(dk && /nhuộm/iu.test(dk) ? { nhuom: true as const } : {}),
            chu: p,
          });
          continue;
        }
        const m = p.match(/^(.*?)\s*(?<!\p{L})hiện\s+(?:màu\s+)?(.+)$/iu)
          ?? (iCau === 0 && p === manh[0] && DAU_MAU.test(thuong(boRao(p))) ? ['', '', p] : null);
        if (!m) continue;
        const sauHien = thuong(m[2]).split(',')[0];
        const mau = [...sauHien.matchAll(RE_MAU)].map((x) => x[1]);
        if (!mau.length) continue;
        const dk = boRao(m[1]) || null;
        hang.push({
          dieuKien: dk,
          phanUng: 'co',
          mau: [...new Set(mau)],
          ...(/(?<!\p{L})(?:yếu|nhẹ)(?!\p{L})/u.test(sauHien) ? { yeu: true as const } : {}),
          ...(RAO.test(t) ? { rao: true as const } : {}),
          ...(dk && /nhuộm/iu.test(dk) ? { nhuom: true as const } : {}),
          chu: p,
        });
      }
    }
  }
  return hang.length ? { hang } : null;
}

// ---------- Góc 2V ----------
export function goc2VTuBai(than: string | undefined): Goc2V | null {
  if (docQuangTinh(than)?.loai !== 'luong-truc') return null;
  const o = docMuc(than, /^quang tính/iu)[0];
  const m = o && lamSach(o.chu).match(/2V\s*(khoảng|gần)?\s*(\d{1,3})°?(?:\s*[–-]\s*(\d{1,3})°?)?/u);
  if (!m) return null;
  const min = Number(m[2]);
  const max = m[3] ? Number(m[3]) : min;
  if (!(min > 0 && max >= min && max <= 180)) return null;
  return { min, max, ...(m[1] ? { gan: true as const } : {}) };
}

// ---------- Bảng trong bài chủ đề ----------
/** Các hàng của bảng có tiêu đề khớp `tieuDe` (ô gốc, chưa làm sạch, để còn đọc được link /da/<slug>/). */
function bangCo(than: string | undefined, tieuDe: RegExp): string[][] {
  const dong = (than ?? '').split('\n').map((d) => d.trim());
  for (let i = 0; i < dong.length; i++) {
    if (!dong[i].startsWith('|') || !tieuDe.test(lamSach(dong[i]))) continue;
    const ds: string[][] = [];
    for (let j = i + 2; j < dong.length && dong[j].startsWith('|'); j++) {
      ds.push(dong[j].replace(/^\||\|$/g, '').split('|').map((x) => x.trim()));
    }
    return ds;
  }
  return [];
}

/** Bài carat: bảng "Hình | Công thức" (hệ số ước khối lượng) và bảng cỡ 1 carat. Bài đổi bảng → mảng rỗng. */
export function docBaiCarat(than: string | undefined): { heSo: HeSoHinh[]; motCarat: CoMotCarat[] } {
  const heSo = bangCo(than, /^\|\s*Hình\s*\|\s*Công thức/u).flatMap((o) => {
    const ct = lamSach(o[1] ?? '');
    const m = ct.match(/(0,\d{3,4})\s*$/u);
    if (!m) return [];
    return [{ hinh: lamSach(o[0]), cachDo: /^đường kính/iu.test(ct) ? 'duong-kinh' as const : 'dai-rong' as const, heSo: so(m[1]) }];
  });
  const motCarat = bangCo(than, /Thể tích của 1 carat/u).flatMap((o) => {
    const ty = lamSach(o[1] ?? '').match(/^(\d,\d{2})/u);
    if (!ty) return [];
    const tt = lamSach(o[2] ?? '').match(/(\d+)\s*mm³/u);
    const dkO = lamSach(o[3] ?? '');
    const dk = boNgoac(dkO).match(/(\d+,\d)\s*mm/u);
    return [{
      slug: [...o[0].matchAll(/\]\(\/da\/([^/)]+)\/?\)/gu)].map((x) => x[1]),
      ten: lamSach(o[0]),
      tyTrong: so(ty[1]),
      theTich: tt ? Number(tt[1]) : null,
      duongKinh: dk ? so(dk[1]) : null,
      ghiChu: dk ? null : dkO.replace(/^\(|\)$/g, '') || null,
    }];
  });
  return { heSo, motCarat };
}

/** Bài máy thử kim cương: bảng "Đá | Bút nhiệt | Bút điện | Cách tách tiếp". */
export function docBaiThuKimCuong(than: string | undefined): HangThuKimCuong[] {
  const o2 = (x: string | undefined) => lamSach(x ?? '') || null;
  return bangCo(than, /^\|\s*Đá\s*\|\s*Bút nhiệt/u).map((o) => ({
    ten: lamSach(o[0]), butNhiet: o2(o[1]), butDien: o2(o[2]), tachTiep: o2(o[3]),
  })).filter((h) => h.ten);
}

/**
 * Hàng bảng thử kim cương thuộc đá có một trong các tên `ten` (tên quốc tế, tên Việt…): tên hàng là đúng tên đó,
 * hoặc bắt đầu bằng tên đó rồi tới dấu cách hay dấu phẩy ("Kim cương tự nhiên…" của Diamond/Kim cương,
 * "Moissanite tổng hợp" của Moissanite). Tên rỗng bỏ qua.
 */
export const thuKimCuongCua = (ten: string | readonly (string | null | undefined)[], hang: HangThuKimCuong[]) => {
  const ds = (typeof ten === 'string' ? [ten] : ten).map((t) => thuong(t ?? '').trim()).filter(Boolean);
  return hang.filter((h) => {
    const t = thuong(h.ten);
    return ds.some((x) => t === x || t.startsWith(`${x} `) || t.startsWith(`${x},`));
  });
};

// ---------- Cặp deNham một chiều (npm run kiem cảnh báo, bao-cao-thong-so --thieu liệt kê) ----------
export type DaDeNham = { slug: string; nhom?: string | null; deNham?: { da?: string | null; nhom?: string | null }[] | null };
export type CapMotChieu = { a: string; b: string };

/**
 * A ghi `deNham.da: B` mà B không ghi lại A. B ghi cả nhóm chứa A (`deNham.nhom` là nhóm của A hay nhóm cha
 * của nó, theo `nhomCha`) thì coi là có ghi. B không có trang đá thì bỏ (kiem-noi-dung đã báo lỗi slug).
 */
export function capDeNhamMotChieu(ds: DaDeNham[], nhomCha: Record<string, string | null | undefined> = {}): CapMotChieu[] {
  const theoSlug = new Map(ds.map((d) => [d.slug, d]));
  const toTien = (n: string | null | undefined) => {
    const kq = new Set<string>();
    for (let x = n; x && !kq.has(x); x = nhomCha[x]) kq.add(x);
    return kq;
  };
  const kq: CapMotChieu[] = [];
  for (const a of ds) {
    const nhomA = toTien(a.nhom);
    const daGhi = new Set<string>();
    for (const x of a.deNham ?? []) {
      const b = x?.da ? theoSlug.get(x.da) : undefined;
      if (!b || b.slug === a.slug || daGhi.has(b.slug)) continue;
      daGhi.add(b.slug);
      const ghiLai = (b.deNham ?? []).some((y) => y?.da === a.slug || (!!y?.nhom && nhomA.has(y.nhom)));
      if (!ghiLai) kq.push({ a: a.slug, b: b.slug });
    }
  }
  return kq;
}

// Đọc chuỗi thông số tự do (kiểu Việt, dấu phẩy thập phân) thành khoảng số để game so sánh.
// Luôn giữ chuỗi gốc để hiển thị. Không đọc được thì trả null kèm cảnh báo, không bao giờ ném lỗi.
// Module thuần TS (không import astro:), dùng chung cho endpoint, trang game và script báo cáo.
//
// Ví dụ có thật trong src/content/da:
//   "9"                                   → 9–9
//   "7,5–8"                               → 7,5–8
//   "4,00 (±0,05)"                        → 3,95–4,05
//   "2,15 (+0,08/−0,90)"                  → 1,25–2,23
//   "2,66 (+0,03, −0,02)"                 → 2,64–2,69 (dấu phân cách là phẩy)
//   "1,606–1,632 (+0,009, −0,006)"        → 1,600–1,641 (khoảng + dung sai: nới cả hai đầu)
//   "1,714–1,888 (cả nhóm)"               → 1,714–1,888, cờ caNhom
//   "1,925–1,984 (loại cao); 1,810–1,815 (loại thấp)" → hai đoạn
//   "1,50 (đôi khi 1,67)"                 → hai đoạn: 1,50 và 1,67 (số trong ngoặc không phải dung sai)
//   "6–7,5 (loại thấp đến loại cao)"      → 6–7,5, ghi chú chữ
//   "khoảng 3,84"                         → 3,84, ghi chú "khoảng"
//   "1,619–1,627 (GIA); cả loài 1,606–1,644" → hai đoạn, cờ caNhom

export type Doan = { min: number; max: number };
export type CoThongSo = 'caNhom' | 'tuyLoai' | 'nhieuDoan' | 'doanPhu' | 'ghiChu';
export type GiaTriSo = {
  goc: string;
  min: number;
  max: number;
  doan: Doan[];
  co: CoThongSo[];
  ghiChu: string[];
};
/** coY: giá trị cố ý không phải số (vd. "Không đo được bằng khúc xạ kế…"): null nhưng không phải thiếu dữ liệu. */
export type KetQuaDoc = { giaTri: GiaTriSo | null; canhBao?: string; coY?: true };

const SO = String.raw`\d+(?:,\d+)?`;
const GACH = '[-–—−]';
const re = (s: string) => new RegExp(s, 'u');
const KHOANG = re(`^(${SO})\\s*(?:${GACH}\\s*(${SO}))?$`);
// "±0,05" hoặc "±0,05, GIA" (sai số kèm tên nguồn sau dấu phẩy và khoảng trắng).
const CONG_TRU = re(`^±\\s*(${SO})(?:\\s*,\\s+\\D.*)?$`);
const CONG_TRU_LECH = re(`^\\+\\s*(${SO})\\s*[/,]\\s*${GACH}\\s*(${SO})$`);
const KHOANG_TRONG_CHU = new RegExp(`(${SO})(?:\\s*${GACH}\\s*(${SO}))?`, 'gu');

const so = (s: string) => Number(s.replace(',', '.'));
const tron = (x: number) => Math.round(x * 1e4) / 1e4;

/** Đổi một chuỗi thông số thành khoảng số. Chuỗi trống → null, không cảnh báo (chỉ là thiếu dữ liệu).
 *  Chuỗi bắt đầu bằng "Không đo được" → null, coY, không cảnh báo. */
export function docThongSo(dauVao: string | null | undefined): KetQuaDoc {
  const goc = (dauVao ?? '').normalize('NFC').trim();
  if (!goc) return { giaTri: null };
  // Người viết ghi rõ là không đo được (đá đục, ánh kim…): cố ý, chỉ tắt dụng cụ, không cảnh báo.
  if (/^không đo được/iu.test(goc)) return { giaTri: null, coY: true };
  const loi = (lyDo: string): KetQuaDoc => ({ giaTri: null, canhBao: `không đọc được "${goc}" (${lyDo})` });

  const doan: Doan[] = [];
  const co = new Set<CoThongSo>();
  const ghiChu: string[] = [];

  // Tách theo ';' nằm ngoài ngoặc (ghi chú nguồn trong ngoặc có thể chứa ';').
  const cacPhan: string[] = [];
  let sau = 0;
  let cap = 0;
  [...goc].forEach((c, i) => {
    if (c === '(') cap++;
    else if (c === ')') cap = Math.max(0, cap - 1);
    else if (c === ';' && cap === 0) {
      cacPhan.push(goc.slice(sau, i));
      sau = i + 1;
    }
  });
  cacPhan.push(goc.slice(sau));

  for (const [thuTu, phan] of cacPhan.map((p) => p.trim()).filter(Boolean).entries()) {
    const ngoac = [...phan.matchAll(/\(([^)]*)\)/gu)].map((m) => m[1].trim());
    let chinh = phan.replace(/\([^)]*\)/gu, '').trim();
    // Chữ đứng trước số ("khoảng 3,84", "cả loài 1,606–1,644", "~2,6"): vẫn dùng số, giữ chữ làm ghi chú.
    const truoc = chinh.match(/^([^\d]+?)\s*(?=\d)/u);
    if (truoc) {
      if (/[-–—−+]$/u.test(truoc[1].trim())) return loi('số có dấu ở đầu');
      chinh = chinh.slice(truoc[0].length);
      co.add(/cả (nhóm|loài)/iu.test(truoc[1]) ? 'caNhom' : 'ghiChu');
      ghiChu.push(truoc[1].trim());
    }
    const m = chinh.match(KHOANG);
    if (!m) {
      // Đoạn sau đoạn đầu là lời bình (vd. "IGS ghi 3,4–3,71, thường khoảng 3,65"): giữ làm ghi chú.
      if (thuTu > 0) {
        co.add('ghiChu');
        ghiChu.push(phan);
        continue;
      }
      return loi('phần chính không phải số hoặc khoảng số');
    }
    const a = so(m[1]);
    const b = m[2] ? so(m[2]) : a;
    let duoi = 0;
    let tren = 0;
    const phu: Doan[] = [];

    for (const p of ngoac) {
      let t: RegExpMatchArray | null;
      if ((t = p.match(CONG_TRU))) {
        duoi = tren = so(t[1]);
      } else if ((t = p.match(CONG_TRU_LECH))) {
        tren = so(t[1]);
        duoi = so(t[2]);
      } else if (/\d/u.test(p)) {
        // Số trong ngoặc mà không phải dung sai: giá trị phụ ("đôi khi 1,67").
        for (const k of p.matchAll(KHOANG_TRONG_CHU)) {
          const x = so(k[1]);
          if (x >= 100) continue; // năm xuất bản, số mẫu… không phải giá trị đo
          phu.push({ min: x, max: k[2] ? so(k[2]) : x });
        }
        co.add('doanPhu');
        ghiChu.push(p);
      } else {
        if (/cả nhóm/iu.test(p)) co.add('caNhom');
        else if (/t[uù][yỳ] loài/iu.test(p)) co.add('tuyLoai');
        else co.add('ghiChu');
        ghiChu.push(p);
      }
    }
    doan.push({ min: tron(Math.min(a, b) - duoi), max: tron(Math.max(a, b) + tren) }, ...phu);
  }

  if (!doan.length || doan.some((d) => !Number.isFinite(d.min) || !Number.isFinite(d.max) || d.min > d.max)) {
    return loi('khoảng số không hợp lệ');
  }
  if (doan.length > 1) co.add('nhieuDoan');
  return {
    giaTri: {
      goc,
      min: Math.min(...doan.map((d) => d.min)),
      max: Math.max(...doan.map((d) => d.max)),
      doan,
      co: [...co],
      ghiChu,
    },
  };
}

/** Hai tập đoạn có chồng lên nhau ở đâu đó không (chạm mép cũng tính là chồng). */
export const chongLan = (a: Doan[], b: Doan[]) =>
  a.some((x) => b.some((y) => x.min <= y.max && y.min <= x.max));

/** Viết số kiểu Việt: 1.762 → "1,762". */
export const soViet = (x: number, chuSo?: number) => (chuSo === undefined ? String(tron(x)) : x.toFixed(chuSo)).replace('.', ',');
export const doanViet = (d: Doan, chuSo?: number) =>
  d.min === d.max ? soViet(d.min, chuSo) : `${soViet(d.min, chuSo)}–${soViet(d.max, chuSo)}`;

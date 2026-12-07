// Hàm thuần cho trang Tìm kiếm và trang 404 (không DOM, không Pagefind): chạy được bằng node --test.

/** So khớp không dấu: bỏ dấu, đ → d, chữ thường, gộp khoảng trắng. */
export const gon = (t: unknown): string =>
  String(t ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Hạng tên bài so với cụm đã gõ (đã `gon`): 2 = trùng nguyên một tên, 1 = có tên bắt đầu bằng cụm
 * (hoặc chứa trọn cụm, khi cụm từ hai chữ).
 * `tienTo`: thêm hạng 1 khi cụm bắt đầu bằng một tên (trang 404: "hong ngoc x" vẫn đưa "Hồng ngọc" lên).
 */
export const hangTen = (ten: unknown, cum: string, tienTo = false): number => {
  const ds = String(ten ?? '').split(',').map(gon).filter(Boolean);
  if (ds.includes(cum)) return 2;
  if (ds.some((t) => t.startsWith(cum + ' '))) return 1;
  // Cụm từ hai chữ nằm trọn trong một tên ("cam thach" trong "Ngoc cam thach").
  if (cum.includes(' ') && ds.some((t) => ` ${t} `.includes(` ${cum} `))) return 1;
  if (tienTo && ds.some((t) => cum.startsWith(t + ' '))) return 1;
  return 0;
};

/** Bỏ ngoặc kép người đọc tự gõ (Pagefind hiểu là tìm cụm), gộp khoảng trắng. */
export const boNgoac = (q: unknown): string => String(q ?? '').replace(/["“”]/g, ' ').replace(/\s+/g, ' ').trim();

/** Chuỗi có dấu tiếng Việt (hay chữ đ) không. */
export const coDau = (s: string): boolean => /[đĐ]/.test(s) || /[̀-ͯ]/.test(s.normalize('NFD'));

/**
 * Có đúng cụm (giữ dấu, không phân biệt hoa thường) đứng trọn chữ trong một trong các chuỗi không.
 * Pagefind so khớp bỏ dấu nên "cẩm thạch" cũng khớp "cam. Thạch anh"; hàm này phân biệt hai trường hợp.
 */
export const chuaCum = (vanBan: unknown[], cum: string): boolean => {
  const thuong = (s: unknown) => String(s ?? '').normalize('NFC').toLocaleLowerCase('vi').replace(/\s+/g, ' ');
  const c = thuong(cum).trim();
  if (!c) return false;
  const thoat = c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
  const re = new RegExp(`(?:^|[^\\p{L}\\p{N}])${thoat}(?![\\p{L}\\p{N}])`, 'u');
  return vanBan.some((v) => re.test(thuong(v)));
};

/** Đoạn cuối đường dẫn thành cụm tìm: "/da/hong-ngoc-x/" → "hong ngoc x". */
export const cumTuDuong = (duong: string): string => {
  const doan = duong.split(/[?#]/)[0].split('/').filter(Boolean).pop() ?? '';
  let s = doan;
  try { s = decodeURIComponent(doan); } catch { /* giữ nguyên */ }
  return s.replace(/\.html?$/i, '').replace(/[-_+.]+/g, ' ').replace(/\s+/g, ' ').trim();
};

const THE = /<\/?mark>/g;
const giaiThucThe = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/**
 * Bỏ khỏi đầu đoạn trích Pagefind các tên bài (meta "ten" của ChiMucTen, ngăn bằng dấu phẩy, đã gồm bản bỏ dấu)
 * cùng dấu câu theo sau. Khối tên nằm đầu vùng chỉ mục nên đoạn trích hay mở bằng "Ruby, Hồng ngọc, Hong ngoc…".
 * Cửa sổ đoạn trích có thể bắt đầu giữa một tên ("bich jadeite, Phi thuy"): cụm đầu tiên được bỏ cả khi chỉ là
 * phần đuôi (trọn chữ) của một tên. Giữ thẻ <mark> của phần còn lại. Rỗng thì lấy câu đầu của `duPhong` theo thứ tự.
 */
export const catTrich = (excerpt: unknown, ten: unknown, duPhong: unknown[] = []): string => {
  const ds = new Set(String(ten ?? '').split(',').map(gon).filter(Boolean));
  const cat = (vao: unknown): string => {
    let s = String(vao ?? '');
    if (!ds.size || !s) return s.trim();
    let dau = true;
    for (;;) {
      // Bỏ khoảng trắng, dấu "…" và thẻ đóng mồ côi ở đầu.
      s = s.replace(/^(?:\s|…|<\/mark>)+/, '');
      const m = /^[^,.;:!?]*/.exec(s);
      const cum = m ? m[0] : '';
      const g = gon(giaiThucThe(cum.replace(THE, '')));
      if (!g) break;
      const khop = ds.has(g) || (dau && [...ds].some((t) => t.endsWith(' ' + g)));
      if (!khop) break;
      // Chỉ bỏ khi sau cụm là dấu câu hoặc hết chuỗi: cụm chưa kết thúc có thể là đầu câu thật.
      const sau = s.slice(cum.length);
      const dauCau = /^(?:<\/mark>)?[,.;:!?]+/.exec(sau);
      if (!dauCau && sau.trim()) break;
      s = sau.slice(dauCau ? dauCau[0].length : 0);
      dau = false;
    }
    return s.replace(/^(?:\s|<\/mark>)+/, '').trim();
  };
  const chinh = cat(excerpt);
  if (chinh) return chinh;
  for (const p of duPhong) {
    const c = cat(p);
    if (!c) continue;
    // Câu đầu: tới dấu kết câu đầu tiên theo sau bởi khoảng trắng.
    const het = /[.!?](?=\s)/.exec(c);
    return het ? c.slice(0, het.index + 1) : c;
  }
  return '';
};

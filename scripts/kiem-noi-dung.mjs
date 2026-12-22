// Kiểm nội dung trong src/content trước khi build: những lỗi Zod không thấy được
// (slug sai, ảnh không có file, mã thuật ngữ không có, link nội bộ hỏng…).
//
//   node scripts/kiem-noi-dung.mjs              in lỗi + cảnh báo; có lỗi thì thoát mã 1
//   node scripts/kiem-noi-dung.mjs --chat       cảnh báo cũng tính là lỗi
//   node scripts/kiem-noi-dung.mjs --khong-chan chỉ in, luôn thoát mã 0 (dùng cho npm run dev)
//
// Chạy trước scripts/anh-nho.mjs, nên không được đòi file -480.webp / -960.webp.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const GOC = fileURLToPath(new URL('..', import.meta.url));
const ND = join(GOC, 'src', 'content');
const PUBLIC = join(GOC, 'public');
const coCo = (c) => process.argv.includes(c);
const CHAT = coCo('--chat');
const KHONG_CHAN = coCo('--khong-chan');
if (KHONG_CHAN) {
  // Chế độ dev: script hỏng cũng không được chặn astro dev.
  process.on('uncaughtException', (e) => {
    console.error(`Kiểm nội dung bị lỗi, bỏ qua: ${e?.stack ?? e}`);
    process.exit(0);
  });
}

const loi = [];
const canhBao = [];
const tuongDoi = (p) => relative(GOC, p).replaceAll('\\', '/');
const ghi = (ds, file, dong, thongDiep, loai) => ds.push({ file: tuongDoi(file), dong, thongDiep, loai });
const baoLoi = (f, d, m) => ghi(loi, f, d, m);
const baoCanhBao = (f, d, m, loai = 'khác') => ghi(canhBao, f, d, m, loai);

// ---------- Đọc file ----------
const dsFile = (thuMuc, duoi) => {
  const p = join(ND, thuMuc);
  return existsSync(p) ? readdirSync(p).filter((f) => f.endsWith(duoi)).map((f) => join(p, f)) : [];
};
const tenSlug = (p) => basename(p, extname(p));
const docChu = (p) => readFileSync(p, 'utf8').replace(/^\uFEFF/, '');

// Tìm số dòng (1-based) của lần xuất hiện đầu tiên khớp `mau` trong `chu`, bắt đầu từ dòng `tuDong`.
function timDong(chu, mau, tuDong = 1) {
  const dong = chu.split(/\r?\n/);
  for (let i = tuDong - 1; i < dong.length; i++) {
    if (typeof mau === 'string' ? dong[i].includes(mau) : mau.test(dong[i])) return i + 1;
  }
  return undefined;
}
const thoatRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Dòng của "khoa: giaTri" trong frontmatter/YAML.
const dongKhoa = (chu, khoa, giaTri) =>
  timDong(chu, new RegExp(`(^|[\\s-])${thoatRegex(khoa)}:\\s*['"]?${giaTri === undefined ? '' : thoatRegex(giaTri)}`)) ??
  (giaTri !== undefined ? timDong(chu, String(giaTri)) : undefined);
// Dòng của một mục trong danh sách (vd. "- luc-yen" dưới "mo:") hoặc giá trị bất kỳ.
const dongGiaTri = (chu, giaTri) =>
  timDong(chu, new RegExp(`(^|[\\s:\\[,-])['"]?${thoatRegex(giaTri)}['"]?\\s*(,|\\]|$)`)) ?? timDong(chu, String(giaTri));

function docYaml(p) {
  const chu = docChu(p);
  try {
    return { chu, du: parse(chu) ?? {} };
  } catch (e) {
    baoLoi(p, e.linePos?.[0]?.line, `YAML không đọc được: ${e.message.split('\n')[0]}`);
    return { chu, du: null };
  }
}

function docMdoc(p) {
  const chu = docChu(p);
  const m = chu.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!m) {
    baoLoi(p, 1, 'Không có frontmatter (khối --- ở đầu file).');
    return { chu, fm: '', du: null, than: chu, lechDong: 0 };
  }
  const fm = m[1];
  const than = chu.slice(m[0].length);
  const lechDong = m[0].split(/\r?\n/).length - 1; // số dòng trước thân bài
  try {
    return { chu, fm, du: parse(fm) ?? {}, than, lechDong };
  } catch (e) {
    const d = e.linePos?.[0]?.line;
    baoLoi(p, d ? d + 1 : undefined, `Frontmatter không đọc được: ${e.message.split('\n')[0]}`);
    return { chu, fm, du: null, than, lechDong };
  }
}

const mang = (x) => [].concat(x ?? []).filter((v) => v !== null && v !== undefined && String(v).trim() !== '');

// ---------- Tập slug ----------
const DA = new Set(dsFile('da', '.mdoc').map(tenSlug));
const NHOM = new Set(dsFile('nhom', '.mdoc').map(tenSlug));
const MO = new Set(dsFile('mo', '.mdoc').map(tenSlug));
const CHU_DE = new Set(dsFile('chu-de', '.mdoc').map(tenSlug));
const THUAT_NGU = new Set(dsFile('thuat-ngu', '.yaml').map(tenSlug));
const THU_VIEN = new Set(dsFile('thu-vien', '.yaml').map(tenSlug));
const LOAT = new Set(dsFile('loat-bai', '.yaml').map(tenSlug));
const TAP = { da: DA, nhom: NHOM, mo: MO, 'chu-de': CHU_DE, chuDe: CHU_DE, 'loat-bai': LOAT };
const TEN_TAP = { da: 'đá', nhom: 'nhóm', mo: 'mỏ', 'chu-de': 'chủ đề', chuDe: 'chủ đề', 'loat-bai': 'loạt bài' };

// Mã dụng cụ Xưởng (DANH_MUC của src/xuong/hop-dong.ts), đọc thẳng chữ nguồn để khỏi cần bỏ kiểu TypeScript.
// Giá trị: true = còn "Sắp có" (thẻ thuDungCu không hiện nút).
const XUONG = new Map();
try {
  const hd = readFileSync(join(GOC, 'src', 'xuong', 'hop-dong.ts'), 'utf8');
  const dm = hd.slice(hd.indexOf('export const DANH_MUC'));
  const khuc = dm.split(/\{\s*ma:\s*'/).slice(1);
  for (const k of khuc) {
    const ma = k.match(/^([a-z0-9-]+)'/)?.[1];
    if (ma) XUONG.set(ma, /\bsapCo:\s*true\b/.test(k));
  }
} catch {}

// URL cũ còn chuyển hướng (src/pages/[...cu].astro): link tới đây vẫn hợp lệ.
const CHUYEN_HUONG = new Set();
try {
  const cu = readFileSync(join(GOC, 'src', 'pages', '[...cu].astro'), 'utf8');
  for (const m of cu.matchAll(/'([a-z0-9-]+\/[a-z0-9-]+)'\s*:/g)) CHUYEN_HUONG.add(m[1]);
} catch {}

function kiemSlug(file, chu, giaTri, tap, truong) {
  for (const v of mang(giaTri)) {
    if (typeof v !== 'string') {
      baoLoi(file, dongKhoa(chu, truong.split(/[.[]/)[0]), `${truong}: giá trị "${JSON.stringify(v)}" phải là slug (chuỗi).`);
    } else if (!TAP[tap].has(v)) {
      baoLoi(file, dongGiaTri(chu, v), `${truong}: không có ${TEN_TAP[tap]} "${v}" (src/content/${tap === 'chuDe' ? 'chu-de' : tap}/).`);
    }
  }
}

function kiemThuVien(file, chu, giaTri, truong) {
  for (const v of mang(giaTri)) {
    if (!THU_VIEN.has(String(v))) baoLoi(file, dongGiaTri(chu, v), `${truong}: không có ảnh Thư viện mã "${v}" (src/content/thu-vien/).`);
  }
}

// Đường dẫn /images/... → file trong public/.
const ANH_SINH = /-(480|960)\.webp$/i;
function kiemFileAnh(file, dong, duongDan, truong) {
  const p = duongDan.split(/[?#]/)[0];
  if (ANH_SINH.test(p)) {
    baoLoi(file, dong, `${truong}: dẫn ảnh sinh tự động "${p}". Hãy dẫn ảnh gốc, trang tự chọn cỡ.`);
    return;
  }
  let giai = p;
  try { giai = decodeURIComponent(p); } catch {}
  if (!existsSync(join(PUBLIC, giai)) && !existsSync(join(PUBLIC, p))) {
    baoLoi(file, dong, `${truong}: ảnh "${p}" không có file trong public/.`);
  }
}

// Đi qua mọi khoá trong object, gọi ham(khoa, giaTri, duongDan).
function diQua(obj, ham, duong = '') {
  if (Array.isArray(obj)) obj.forEach((v, i) => diQua(v, ham, `${duong}[${i}]`));
  else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      const d = duong ? `${duong}.${k}` : k;
      ham(k, v, d);
      diQua(v, ham, d);
    }
  }
}

const TRUONG_CHUOI = new Set(['trang', 'chietSuat', 'tyTrong', 'doCung']);
const TRUONG_CHU_THUAN = new Set(['moTa', 'cachPhanBiet', 'dinhNghia', 'xuLy', 'tinNguong', 'chuThich', 'ten']);

// Luật chung cho dữ liệu (frontmatter hay YAML).
function kiemDuLieuChung(file, chu, du) {
  diQua(du, (k, v, duong) => {
    if (TRUONG_CHUOI.has(k) && typeof v !== 'string') {
      const goiY = typeof v === 'number' ? ` Đặt trong nháy: ${k}: '${v}'.` : '';
      baoLoi(file, dongKhoa(chu, k, v ?? undefined), `${duong}: phải là chuỗi, đang là ${v === null ? 'rỗng' : typeof v} (${JSON.stringify(v)}).${goiY}`);
    }
    if (k === 'trang' && typeof v === 'string' && /\d-\d/.test(v)) {
      baoCanhBao(file, dongKhoa(chu, k, v), `${duong}: "${v}" dùng gạch nối "-"; khoảng trang dùng gạch "–" (vd. '233–245').`);
    }
    if (k === 'trang' && typeof v === 'string' && /(^|[^\p{L}])(tr|pp)\./iu.test(v)) {
      baoCanhBao(file, dongKhoa(chu, k, v), `${duong}: "${v}" có "tr."/"pp."; chỉ ghi trang được dẫn (vd. '237'), bài tạp chí dẫn cả bài thì ghi khoảng trang (vd. '233–245').`, 'trang có tr./pp.');
    }
    if (TRUONG_CHU_THUAN.has(k) && typeof v === 'string' && (v.includes('](') || v.includes('**'))) {
      const dau = v.includes('](') ? '](' : '**';
      baoCanhBao(file, timDong(chu, dau) ?? dongKhoa(chu, k), `${duong}: trường chữ thuần có Markdown ("${dau}"); chữ này hiện nguyên dạng trên trang.`);
    }
    // Ảnh /images/... trong các trường ảnh của frontmatter (anh, thongSo.anh, boAnh[].anh).
    if (k === 'anh' && typeof v === 'string' && v.startsWith('/images/')) kiemFileAnh(file, dongKhoa(chu, k, v), v, duong);
  });
}

// Link nội bộ /da|chu-de|nhom|mo/<slug>/ trong một chuỗi.
const LINK = /(?:\]\(|href=["']|duongDan:\s*['"]?|^\s*)\/(da|chu-de|nhom|mo)\/([a-z0-9-]+)(?=\/|#|\)|["'?\s]|$)/gm;
function kiemLink(file, chu, noiDung, lechDong = 0, truong = 'link') {
  for (const m of noiDung.matchAll(LINK)) {
    const [, loai, slug] = m;
    if (TAP[loai].has(slug) || CHUYEN_HUONG.has(`${loai}/${slug}`)) continue;
    const dong = noiDung.slice(0, m.index).split('\n').length + lechDong;
    baoLoi(file, dong, `${truong}: /${loai}/${slug}/ dẫn tới ${TEN_TAP[loai]} không có.`);
  }
}

// Thân bài Markdoc.
function kiemThanBai(file, than, lechDong) {
  const dongCua = (i) => than.slice(0, i).split('\n').length + lechDong;
  for (const m of than.matchAll(/\{%\s*tu\b[^%]*?muc=["']([^"']*)["']/g)) {
    if (!THUAT_NGU.has(m[1])) baoLoi(file, dongCua(m.index), `{% tu muc="${m[1]}" %}: không có thuật ngữ này (src/content/thuat-ngu/).`);
  }
  for (const m of than.matchAll(/\{%\s*theDa\b[^%]*?da=["']([^"']*)["']/g)) {
    if (!DA.has(m[1])) baoLoi(file, dongCua(m.index), `{% theDa da="${m[1]}" %}: không có đá này.`);
  }
  for (const m of than.matchAll(/\{%\s*soSanh\b[^%]*?da=\[([^\]]*)\]/g)) {
    for (const s of m[1].matchAll(/["']([^"']+)["']/g)) {
      if (!DA.has(s[1])) baoLoi(file, dongCua(m.index), `{% soSanh %}: không có đá "${s[1]}".`);
    }
  }
  for (const m of than.matchAll(/\{%\s*thuDungCu\b([^%]*)%\}/g)) {
    const ma = m[1].match(/\bma=["']([^"']*)["']/)?.[1];
    const da = m[1].match(/\bda=["']([^"']*)["']/)?.[1];
    if (!ma) baoLoi(file, dongCua(m.index), '{% thuDungCu %}: thiếu ma (mã dụng cụ).');
    else if (XUONG.size && !XUONG.has(ma)) baoLoi(file, dongCua(m.index), `{% thuDungCu ma="${ma}" %}: không có dụng cụ này (src/xuong/hop-dong.ts).`);
    else if (XUONG.get(ma)) baoCanhBao(file, dongCua(m.index), `{% thuDungCu ma="${ma}" %}: dụng cụ còn "Sắp có", nút chưa hiện.`, 'thuDungCu sắp có');
    if (da !== undefined && !DA.has(da)) baoLoi(file, dongCua(m.index), `{% thuDungCu da="${da}" %}: không có đá này.`);
  }
  // Khối bọc (chuThich) viết liền một dòng: site build vẫn được, nhưng Keystatic báo "tag has unexpected children"
  // và không mở được bài để soạn. Thẻ mở phải đứng riêng một dòng, nội dung ở dòng sau.
  for (const m of than.matchAll(/^\{%\s*chuThich\b[^%]*%\}[ \t]*\S/gm)) {
    baoLoi(file, dongCua(m.index), '{% chuThich %}: nội dung phải xuống dòng sau thẻ mở (và thẻ đóng đứng riêng một dòng), nếu không Keystatic không mở được bài.');
  }
  kiemLink(file, than, than, lechDong, 'Link trong thân bài');
  for (const m of than.matchAll(/(?:\]\(|=["'])(\/images\/[^)\s"']+)/g)) {
    kiemFileAnh(file, dongCua(m.index), m[1], 'Ảnh trong thân bài');
  }
}

// ---------- Luật văn phong (chỉ cảnh báo) ----------
// Tên nguồn không chèn trong thongSo: nguồn chỉ nằm ở danh sách nguon cuối bài.
const TEN_NGUON = /\b(GIA|LMHC|CIBJO|Gems\s*&\s*Gemology|Handbook|Mindat|Webster|O'Donoghue|Gemology Project|IGS|Gem Society)\b|\btheo\s+(sách|nguồn|bài)/i;
// Từ khoá tín ngưỡng: chỉ được nằm trong tinNguong (bài đá).
const TU_TIN_NGUONG = ['phơi trăng', 'năng lượng', 'chữa lành', 'hộ mệnh', 'vùi muối'];
const viTri = (chu, i) => chu.slice(0, i).split('\n').length;

// Bài thuộc loạt: "discriminant:slug".
const TRONG_LOAT = new Set();
for (const f of dsFile('loat-bai', '.yaml')) {
  try {
    for (const b of mang(parse(docChu(f))?.bai)) if (b?.discriminant && b?.value) TRONG_LOAT.add(`${b.discriminant}:${b.value}`);
  } catch {}
}

function kiemVanPhong(file, ten, du, than, lechDong) {
  const chuFile = docChu(file);
  if (du) {
    if (du.thongSo && typeof du.thongSo === 'object') {
      diQua(du.thongSo, (k, v, duong) => {
        if (typeof v === 'string' && TEN_NGUON.test(v)) {
          baoCanhBao(file, timDong(chuFile, v.slice(0, 40)), `thongSo.${duong}: có tên nguồn ("${v.match(TEN_NGUON)[0]}"); nguồn chỉ để ở nguon.`, 'thongSo có tên nguồn');
        }
      });
    }
    if (typeof du.moTa === 'string' && [...du.moTa].length > 160) {
      baoCanhBao(file, timDong(chuFile, /^moTa:/), `moTa dài ${[...du.moTa].length} ký tự (> 160).`, 'moTa > 160 ký tự');
    }
  }
  const theoGia = [...chuFile.matchAll(/theo GIA/gi)];
  if (theoGia.length >= 3) {
    baoCanhBao(file, viTri(chuFile, theoGia[0].index), `${theoGia.length} lần "theo GIA" trong bài (≥ 3); nguồn để ở nguon.`, '≥3 "theo GIA"');
  }
  for (const m of chuFile.matchAll(/Các nguồn đã/g)) {
    baoCanhBao(file, viTri(chuFile, m.index), 'Câu meta "Các nguồn đã…"; nên bỏ.', 'câu "Các nguồn đã…"');
  }
  if (TRONG_LOAT.has(`${ten}:${tenSlug(file)}`)) {
    for (const m of than.matchAll(/Bài sau:/g)) {
      baoCanhBao(file, viTri(than, m.index) + lechDong, '"Bài sau:" gõ tay trong bài thuộc loạt; loạt bài tự hiện bài trước/sau.', '"Bài sau:" trong loạt');
    }
  }
  if (ten === 'da') {
    const { tinNguong, nguon, ...conLai } = du ?? {}; // tên sách trong nguon không tính
    const vungKiem = [];
    diQua(conLai, (k, v, duong) => { if (typeof v === 'string') vungKiem.push([duong, v]); });
    vungKiem.push(['thân bài', than]);
    for (const [duong, chu] of vungKiem) {
      const thuong = chu.toLowerCase();
      for (const tu of TU_TIN_NGUONG) {
        const i = thuong.indexOf(tu);
        if (i < 0) continue;
        const dong = duong === 'thân bài' ? viTri(chu, i) + lechDong : timDong(chuFile, chu.slice(0, 40));
        baoCanhBao(file, dong, `${duong}: có từ tín ngưỡng "${tu}" ngoài tinNguong.`, 'tín ngưỡng ngoài tinNguong');
      }
    }
  }
}

// ---------- Dữ liệu cho hiệu ứng 3D của game (chỉ cảnh báo) ----------
// Hàng "Quang tính" phải đọc được và khớp hệ tinh thể; chữ "nhân đôi" ở chính đá cần số lưỡng chiết > 0
// (docs/phien-ban/hieu-ung-3d-ke-hoach.md, quyết định 4, 5). Bộ đọc nằm ở src/game/bang-kiem-dinh.ts; không nạp được
// (Node cũ không tự bỏ kiểu TypeScript) thì bỏ qua, không chặn build.
const bk = await import('../src/game/bang-kiem-dinh.ts').catch((e) => {
  console.warn(`Bỏ qua kiểm dữ liệu game 3D: ${e?.message ?? e}`);
  return null;
});
// Miễn cảnh báo nβ lệch mép: nβ lấy khoảng của cả loài theo Handbook of Mineralogy, lệch nhẹ mép
// khoảng chiết suất của bài nhưng giữa khoảng vẫn nằm trong, nên nBetaCa vẫn hợp lý. Không sửa số cho hết
// cảnh báo. Quyết định: decision.md, mục "2026-12-07 — v4: nội dung có nguồn (N1–N5) và kiểm (N6)", ý nβ.
const MIEN_NBETA_LECH_MEP = {
  amazonite: 'HoM microcline nβ 1,518–1,533; chiết suất bài 1,522–1,530',
  hiddenite: 'HoM spodumene nβ 1,655–1,669; chiết suất bài 1,66–1,68',
  kunzite: 'HoM spodumene nβ 1,655–1,669; chiết suất bài 1,660–1,676',
  labradorite: 'HoM labradorite nβ 1,558–1,569; chiết suất bài 1,559–1,568',
};
const daMienNBeta = new Set();
const HE_TRUC = {
  'Lập phương': 'dang-huong', 'Vô định hình': 'dang-huong', 'Bốn phương': 'don-truc', 'Sáu phương': 'don-truc',
  'Ba phương': 'don-truc', 'Trực thoi': 'luong-truc', 'Một nghiêng': 'luong-truc', 'Ba nghiêng': 'luong-truc',
};
function kiemGame3D(f, du, than, lechDong, chuFm = '') {
  if (!bk) return;
  const dong = (mau) => {
    const d = timDong(than, mau);
    return d ? d + lechDong : undefined;
  };
  const hangQT = bk.docHang(bk.mucNhanBiet(than)).find((h) => /^quang tính/iu.test(h.nhan) && h.o.length);
  if (hangQT) {
    const qt = bk.quangTinhTuChu(hangQT.o.map((x) => x.chu).join('; '));
    const he = du.thongSo?.heTinhThe;
    const viTri = dong(/^\|\s*Quang tính/u);
    // v4: thể tập hợp ghi "Không áp dụng: …" (luật v4.md); game suy từ hệ tinh thể như khi không có hàng.
    const khongApDung = /^\s*không áp dụng/iu.test(hangQT.o.map((x) => x.chu).join('; '));
    if (!qt && !khongApDung) baoCanhBao(f, viTri, 'Hàng "Quang tính" không đọc được (cần "Đẳng hướng", "Đơn trục" hay "Lưỡng trục"): game suy từ hệ tinh thể.', 'game 3D');
    else if (qt && he && HE_TRUC[he] && HE_TRUC[he] !== qt.loai) baoCanhBao(f, viTri, `Hàng "Quang tính" (${qt.loai}) không khớp hệ tinh thể "${he}".`, 'game 3D');
  }
  // chietSuatBeta (nβ, D2): chỉ đá lưỡng trục; số phải đọc được và nằm trong khoảng chiết suất.
  const nb = du.thongSo?.chietSuatBeta;
  const slugDa = tenSlug(f);
  if (typeof nb === 'string' && nb.trim()) {
    const he = du.thongSo?.heTinhThe;
    const qt = bk.docQuangTinh(than);
    const loai = qt?.loai ?? HE_TRUC[he];
    const viTri = timDong(chuFm, 'chietSuatBeta');
    if (loai && loai !== 'luong-truc') baoLoi(f, viTri, `thongSo.chietSuatBeta chỉ dùng cho đá lưỡng trục (bài này ${loai}).`);
    const so = [...nb.matchAll(/\d+,\d+/gu)].map((m) => Number(m[0].replace(',', '.')));
    const cs = [...String(du.thongSo?.chietSuat ?? '').matchAll(/\d+,\d+/gu)].map((m) => Number(m[0].replace(',', '.')));
    if (!so.length) baoLoi(f, viTri, `thongSo.chietSuatBeta "${nb}" không có số (viết như ô Chiết suất, dấu phẩy thập phân).`);
    else if (cs.length && so.some((x) => x < Math.min(...cs) || x > Math.max(...cs))) {
      if (MIEN_NBETA_LECH_MEP[slugDa]) daMienNBeta.add(slugDa);
      else baoCanhBao(f, viTri, `thongSo.chietSuatBeta "${nb}" nằm ngoài khoảng chiết suất "${du.thongSo.chietSuat}".`, 'game 3D');
    }
  }
  if (bk.nhanDoiTuBai(than, du.moTa) && !((bk.docBangKiemDinh(than).luongChiet?.max ?? 0) > 0)) {
    baoCanhBao(f, dong(/nhân đôi/iu), 'Bài ghi nhân đôi nhưng bảng không có số lưỡng chiết: game không vẽ nhân đôi.', 'game 3D');
  }
}

// ---------- thongSo đầu trang khớp bảng "Nhận biết & kiểm định" (v7 NC-1, chỉ cảnh báo) ----------
// xuat-du-lieu.ts lấy số đầu trang cho game và Xưởng, nên số đầu trang phải nằm trong dải của hàng cùng tên trong bảng
// (từ số nhỏ nhất tới số lớn nhất của hàng, mọi cột). Số đầu trang làm tròn thì được nới nửa đơn vị chữ số cuối
// (kim cương 2,42 so với 2,417). Hàng không có số (pyrite "Không đo được") hay bài không có hàng thì bỏ qua.
const HANG_THONG_SO = [
  ['chietSuat', /^chiết suất/iu, 1.3, 3.3],
  ['tyTrong', /^tỷ trọng/iu, 1, 8],
  ['doCung', /^độ cứng/iu, 1, 10],
];
// Miễn: khoá "slug.truong", giá trị là lý do. Không sửa số cho hết cảnh báo; quyết định ghi ở decision.md (v7 NC-1).
const MIEN_THONG_SO_LECH_BANG = {
  'da-mat-troi.doCung': 'bảng ghi 6–6,5 cho từng feldspar; đầu trang lấy 6–7,2 của sunstone nói chung, ghi ở đoạn ngay dưới bảng',
};
const daMienThongSo = new Set();
// Số trong chữ (dấu phẩy thập phân, "6½"), bỏ số đi kèm ct, °, nm, % và năm; chỉ giữ số trong khoảng hợp lý của trường.
const soTrongChu = (s, thap, cao) =>
  [...String(s).replace(/½/gu, ',5').matchAll(/(?<![\d,])(\d+(?:,\d+)?)(?!\s*(?:ct|°|nm|%|\d))/gu)]
    .map((m) => ({ x: Number(m[1].replace(',', '.')), le: m[1].split(',')[1]?.length ?? 0 }))
    .filter(({ x }) => x >= thap && x <= cao);
function kiemThongSoBang(f, du, than, chuFm = '') {
  if (!bk || !du.thongSo || typeof du.thongSo !== 'object') return;
  const slugDa = tenSlug(f);
  if (typeof du.thongSo.anh === 'string' && /^ánh(?!\p{L})/u.test(du.thongSo.anh.trim())) {
    baoCanhBao(f, timDong(chuFm, 'anh:'), `thongSo.anh "${du.thongSo.anh}": viết hoa chữ đầu, bỏ chữ "ánh" (vd. "Thuỷ tinh").`, 'thongSo.anh');
  }
  const hang = bk.docHang(bk.mucNhanBiet(than));
  for (const [truong, re, thap, cao] of HANG_THONG_SO) {
    const giaTri = du.thongSo[truong];
    const h = hang.find((x) => re.test(x.nhan) && x.o.length);
    if (giaTri === undefined || giaTri === null || !h) continue;
    const dau = soTrongChu(giaTri, thap, cao);
    const bang = soTrongChu(h.o.map((x) => x.chu).join('; '), thap, cao).map(({ x }) => x);
    if (!dau.length || !bang.length) continue;
    const min = Math.min(...bang);
    const max = Math.max(...bang);
    const lech = dau.filter(({ x, le }) => {
      const noi = le ? 0.5 * 10 ** -le : 0;
      return x < min - noi - 1e-9 || x > max + noi + 1e-9;
    });
    if (!lech.length) continue;
    if (MIEN_THONG_SO_LECH_BANG[`${slugDa}.${truong}`]) {
      daMienThongSo.add(slugDa);
      continue;
    }
    const goc = h.o.map((x) => x.chu).join('; ');
    baoCanhBao(
      f,
      timDong(chuFm, `${truong}:`),
      `thongSo.${truong} "${giaTri}" có số ngoài dải hàng "${h.nhan}" của bảng (${String(min).replace('.', ',')}–${String(max).replace('.', ',')}: "${goc.length > 80 ? goc.slice(0, 80) + '…' : goc}").`,
      'thongSo lệch bảng',
    );
  }
}

// ---------- Link /mo/x trong bài đá mà `mo` không có x (v8 NC-4) ----------
// Luật: `mo` chỉ ghi mỏ có đá này đạt chất lượng đá quý và được khai thác. Bài vẫn được nhắc mỏ khác bằng link;
// cặp nào cố ý như vậy thì ghi vào đây kèm lý do, còn lại là cảnh báo.
const MIEN_LINK_MO = {
  'cassiterite:quy-chau': 'khoáng vật thiếc đi cùng hồng ngọc ở Quỳ Châu chưa rõ là cassiterite',
  'fluorite:thuong-xuan': 'fluorite trong hốc pegmatit Thường Xuân chưa ghi nhận chất lượng đá quý',
  'ngoc-hong-luu:ham-rong-bien-ho': 'pyrope Biển Hồ chỉ là ghi nhận năm 1991, chưa khai thác thương mại',
  'pyrope:ham-rong-bien-ho': 'ghi nhận năm 1991, chưa khai thác thương mại',
  'pyrope:bao-yen': 'đá Bảo Yên là pyrope–almandine (chiết suất 1,753–1,758), gắn mỏ ở ngoc-hong-luu',
  'rhodolite:bao-yen': 'đá Bảo Yên đỏ thuần, đúng tên là pyrope–almandine, gắn mỏ ở ngoc-hong-luu',
};
const linkMo = { tong: 0, mien: 0, canhBao: 0, daDungMien: new Set() };
function kiemLinkMo(file, chuFm, du, than, lechDong) {
  const slug = tenSlug(file);
  const mo = new Set(mang(du.mo));
  const daBao = new Set();
  for (const [noiDung, lech] of [[chuFm, 0], [than, lechDong]]) {
    for (const m of noiDung.matchAll(LINK)) {
      const [, loai, x] = m;
      if (loai !== 'mo' || !MO.has(x) || mo.has(x) || daBao.has(x)) continue;
      daBao.add(x);
      linkMo.tong++;
      const khoa = `${slug}:${x}`;
      if (MIEN_LINK_MO[khoa]) {
        linkMo.mien++;
        linkMo.daDungMien.add(khoa);
        continue;
      }
      linkMo.canhBao++;
      const dong = noiDung.slice(0, m.index).split('\n').length + lech;
      baoCanhBao(file, dong, `link /mo/${x}/ nhưng mo không có ${x}: thêm vào mo nếu đá này khai thác ở đó, không thì thêm vào MIEN_LINK_MO kèm lý do.`, 'link mỏ ngoài mo');
    }
  }
}

// ---------- Collection Markdoc ----------
const DS_DE_NHAM = [];
const NHOM_CHA = {};
for (const [thuMuc, ten] of [['da', 'da'], ['chu-de', 'chuDe'], ['nhom', 'nhom'], ['mo', 'mo']]) {
  for (const f of dsFile(thuMuc, '.mdoc')) {
    const { fm, du, than, lechDong } = docMdoc(f);
    // Số dòng trong frontmatter lệch 1 vì dòng "---" đầu file.
    const chuFm = '\n' + fm;
    if (du) {
      kiemDuLieuChung(f, chuFm, du);
      if (ten === 'da') {
        kiemSlug(f, chuFm, du.nhom, 'nhom', 'nhom');
        kiemSlug(f, chuFm, du.mo, 'mo', 'mo');
        mang(du.deNham).forEach((d, i) => {
          if (d && typeof d === 'object') {
            kiemSlug(f, chuFm, d.da, 'da', `deNham[${i}].da`);
            kiemSlug(f, chuFm, d.nhom, 'nhom', `deNham[${i}].nhom`);
          }
        });
        kiemThuVien(f, chuFm, du.anhThe, 'anhThe');
        kiemGame3D(f, du, than, lechDong, chuFm);
        kiemThongSoBang(f, du, than, chuFm);
        kiemLinkMo(f, chuFm, du, than, lechDong);
        DS_DE_NHAM.push({ slug: tenSlug(f), nhom: du.nhom, deNham: mang(du.deNham), f, chuFm });

      }
      if (ten === 'nhom') {
        kiemSlug(f, chuFm, du.nhomCha, 'nhom', 'nhomCha');
        NHOM_CHA[tenSlug(f)] = du.nhomCha ?? null;
      }
      if (ten === 'chuDe') kiemSlug(f, chuFm, du.daLienQuan, 'da', 'daLienQuan');
      if (ten === 'da' || ten === 'chuDe') {
        kiemThuVien(f, chuFm, du.anhBia, 'anhBia');
        kiemThuVien(f, chuFm, du.thuVien, 'thuVien');
      }
    }
    kiemThanBai(f, than, lechDong);
    kiemVanPhong(f, ten, du, than, lechDong);
  }
}

// ---------- deNham một chiều (chỉ cảnh báo, v3 việc 21) ----------
// A ghi `deNham.da: B` mà B không ghi lại A (bằng slug, hay bằng nhóm chứa A). Bộ đọc ở src/game/doc-xuong.ts;
// không nạp được thì bỏ qua như kiemGame3D.
{
  const dx = await import('../src/game/doc-xuong.ts').catch((e) => {
    console.warn(`Bỏ qua kiểm deNham một chiều: ${e?.message ?? e}`);
    return null;
  });
  if (dx) {
    const theoSlug = new Map(DS_DE_NHAM.map((d) => [d.slug, d]));
    for (const { a, b } of dx.capDeNhamMotChieu(DS_DE_NHAM, NHOM_CHA)) {
      const da = theoSlug.get(a);
      baoCanhBao(da.f, dongGiaTri(da.chuFm, b), `deNham ghi "${b}", bài ${b} chưa ghi lại đá này (theo đá hay theo nhóm).`, 'deNham một chiều');
    }
  }
}

// ---------- Collection YAML ----------
for (const f of dsFile('thuat-ngu', '.yaml')) {
  const { chu, du } = docYaml(f);
  if (du) kiemDuLieuChung(f, chu, du);
}

for (const f of dsFile('noi-xuat-hien', '.yaml')) {
  const { chu, du } = docYaml(f);
  if (!du) continue;
  kiemDuLieuChung(f, chu, du);
  kiemSlug(f, chu, du.da, 'da', 'da');
}

for (const f of dsFile('loat-bai', '.yaml')) {
  const { chu, du } = docYaml(f);
  if (!du) continue;
  kiemDuLieuChung(f, chu, du);
  if (typeof du.moTa === 'string' && [...du.moTa].length > 160) {
    baoCanhBao(f, dongKhoa(chu, 'moTa'), `moTa dài ${[...du.moTa].length} ký tự (> 160).`, 'moTa > 160 ký tự');
  }
  mang(du.bai).forEach((b, i) => {
    const tap = b?.discriminant;
    if (!TAP[tap] || !['da', 'chuDe', 'nhom'].includes(tap)) {
      baoLoi(f, dongGiaTri(chu, String(tap)), `bai[${i}]: loại "${tap}" không hợp lệ (da, chuDe, nhom).`);
    } else kiemSlug(f, chu, b.value, tap, `bai[${i}]`);
  });
}

// Bàn nuôi tinh thể: slug đá, bài đọc, mã chất trong điều kiện phải có trên kệ, giai đoạn mọc.
for (const f of dsFile('moi-truong-nuoi', '.yaml')) {
  const { chu, du } = docYaml(f);
  if (!du) continue;
  kiemDuLieuChung(f, chu, du);
  const kiemBai = (b, ten) => {
    if (!b || b.value == null) return;
    if (!['da', 'chuDe', 'nhom'].includes(b.discriminant)) baoLoi(f, dongGiaTri(chu, String(b.discriminant)), `${ten}: loại "${b.discriminant}" không hợp lệ.`);
    else kiemSlug(f, chu, b.value, b.discriminant, ten);
  };
  kiemBai(du.baiDoc, 'baiDoc');
  if (du.mo != null) kiemSlug(f, chu, du.mo, 'mo', 'mo');
  const ma = new Set(mang(du.chat).map((c) => c?.ma));
  if (ma.size !== mang(du.chat).length) baoLoi(f, dongKhoa(chu, 'chat'), 'Kệ chất có mã trùng nhau.');
  if (!mang(du.giaiDoan).some((g) => g?.vaiTro === 'moc')) baoLoi(f, dongKhoa(chu, 'giaiDoan'), 'Cần ít nhất một giai đoạn có vai trò "Tinh thể mọc".');
  mang(du.ketQua).forEach((k, i) => {
    if (k?.da) kiemSlug(f, chu, k.da, 'da', `ketQua[${i}].da`);
    kiemBai(k?.bai, `ketQua[${i}].bai`);
    for (const d of mang(k?.dieuKien)) {
      if (!ma.has(d?.chat)) baoLoi(f, dongGiaTri(chu, String(d?.chat)), `ketQua[${i}] "${k?.ten}": mã chất "${d?.chat}" không có trên kệ.`);
    }
    if (k?.moiTruongKhac) {
      const fKhac = join(ND, 'moi-truong-nuoi', `${k.moiTruongKhac}.yaml`);
      if (!existsSync(fKhac)) baoLoi(f, dongGiaTri(chu, String(k.moiTruongKhac)), `ketQua[${i}] "${k?.ten}": môi trường "${k.moiTruongKhac}" không có.`);
      else if (k.da) {
        // Link "Xem ở …" phải dẫn tới nơi đá này thật sự mọc (kết quả cùng da, không khongMoc).
        // Đọc thẳng, không qua docYaml: file kia tự được kiểm riêng, khỏi báo lỗi YAML hai lần.
        let khac = null;
        try { khac = parse(readFileSync(fKhac, 'utf8')); } catch { /* lỗi YAML báo ở lượt của chính file đó */ }
        if (!mang(khac?.ketQua).some((x) => x?.da === k.da && !x?.khongMoc))
          baoCanhBao(f, dongGiaTri(chu, String(k.moiTruongKhac)), `ketQua[${i}] "${k?.ten}": moiTruongKhac "${k.moiTruongKhac}" không có kết quả ${k.da} mọc được; link "Xem ở …" dẫn tới nơi không ra đá này.`, 'bàn nuôi moiTruongKhac');
      }
    }
  });
  // Duyệt mọi tổ hợp nấc trên kệ (3^n): kết quả nào không bao giờ được chọn (một luật phía trên đã bắt hết) thì báo.
  const ke = mang(du.chat).map((c) => c?.ma).filter(Boolean);
  const kq = mang(du.ketQua);
  if (ke.length && ke.length <= 9) {
    const tới = new Array(kq.length).fill(0);
    const khop = (n, dk) => (dk === 'co' ? n !== 'khong' : n === dk);
    const tong = 3 ** ke.length;
    for (let x = 0; x < tong; x++) {
      let y = x;
      const nac = {};
      for (const m of ke) { nac[m] = ['khong', 'it', 'nhieu'][y % 3]; y = Math.floor(y / 3); }
      const i = kq.findIndex((k) => mang(k?.dieuKien).every((d) => khop(nac[d?.chat] ?? 'khong', d?.nac)));
      if (i >= 0) tới[i]++;
    }
    kq.forEach((k, i) => {
      if (!tới[i]) baoLoi(f, dongGiaTri(chu, String(k?.ten)), `ketQua[${i}] "${k?.ten}": không tổ hợp nào tới được (luật phía trên đã bắt hết). Đổi thứ tự hoặc điều kiện.`);
    });
    if (process.argv.includes('--bang-nuoi')) {
      console.log(`\n${tuongDoi(f)}: ${tong} tổ hợp`);
      kq.forEach((k, i) => console.log(`  ${String(tới[i]).padStart(5)}  ${k?.ten}`));
      console.log(`  ${String(tong - tới.reduce((a, b) => a + b, 0)).padStart(5)}  (bài chưa ghi)`);
    }
  }
  else if (ke.length > 9) {
    baoCanhBao(f, dongKhoa(chu, 'chat'), `Kệ có ${ke.length} chất (> 9, 3^${ke.length} tổ hợp): bỏ qua duyệt kết quả không tới được; kiểm tay thứ tự luật.`, 'bàn nuôi kệ > 9 chất');
  }
}

for (const f of dsFile('thu-vien', '.yaml')) {
  const { chu, du } = docYaml(f);
  if (!du) continue;
  kiemDuLieuChung(f, chu, du);
  const laCommons = /^File:/.test(String(du.fileGoc ?? '')) || /wikimedia\.org/.test(String(du.nguonAnh ?? ''));
  if (laCommons) {
    if (!du.tacGia) baoLoi(f, undefined, 'Ảnh Commons thiếu tacGia (giấy phép bắt buộc ghi công).');
    if (!du.giayPhep) baoLoi(f, undefined, 'Ảnh Commons thiếu giayPhep.');
  }
  if (typeof du.anh !== 'string' || !du.anh) baoLoi(f, dongKhoa(chu, 'anh'), 'Thiếu đường dẫn ảnh (anh).');
}

// ---------- Singleton ----------
{
  const f = join(ND, 'trang-chu.yaml');
  if (existsSync(f)) {
    const { chu, du } = docYaml(f);
    if (du) {
      kiemDuLieuChung(f, chu, du);
      kiemSlug(f, chu, du.noiBat, 'da', 'noiBat');
      kiemSlug(f, chu, du.moTieuBieu, 'mo', 'moTieuBieu');
      kiemLink(f, chu, chu, 0, 'loiVao.lienKet');
    }
  }
}
{
  const f = join(ND, 'trang-chu-de.yaml');
  if (existsSync(f)) {
    const { chu, du } = docYaml(f);
    if (du) {
      kiemDuLieuChung(f, chu, du);
      mang(du.khu).forEach((k, i) => {
        kiemSlug(f, chu, k.loat, 'loat-bai', `khu[${i}].loat`);
        kiemSlug(f, chu, k.moDau, 'chu-de', `khu[${i}].moDau`);
        kiemSlug(f, chu, k.baiLe, 'chu-de', `khu[${i}].baiLe`);
        kiemSlug(f, chu, k.docThem, 'chu-de', `khu[${i}].docThem`);
      });
      kiemLink(f, chu, chu, 0, 'khu.lienKet');
    }
  }
}

for (const khoa of Object.keys(MIEN_LINK_MO)) {
  if (!linkMo.daDungMien.has(khoa)) {
    baoCanhBao(join(GOC, 'scripts', 'kiem-noi-dung.mjs'), null, `MIEN_LINK_MO["${khoa}"] không còn dùng (bài đã bỏ link hoặc mo đã có mỏ này): xoá khỏi danh sách miễn.`, 'link mỏ ngoài mo');
  }
}

// ---------- In kết quả ----------
console.log(`Link /mo/ ngoài mo của bài đá: ${linkMo.tong} (${linkMo.mien} miễn có lý do, ${linkMo.canhBao} cảnh báo).`);
console.log(`${daMienThongSo.size} đá được miễn cảnh báo thongSo lệch bảng${daMienThongSo.size ? ` (${[...daMienThongSo].sort().join(', ')})` : ''}.`);
if (daMienNBeta.size) console.log(`${daMienNBeta.size} đá được miễn cảnh báo nβ lệch mép khoảng chiết suất (${[...daMienNBeta].sort().join(', ')}).`);
const inDong = (x) => `  ${x.file}${x.dong ? `:${x.dong}` : ''}  ${x.thongDiep}`;
const sapXep = (a, b) => a.file.localeCompare(b.file) || (a.dong ?? 0) - (b.dong ?? 0);
const dsLoi = CHAT ? [...loi, ...canhBao] : loi;
const dsCanhBao = CHAT ? [] : canhBao;

if (dsLoi.length) {
  console.log(`Lỗi (${dsLoi.length}):`);
  dsLoi.sort(sapXep).forEach((x) => console.log(inDong(x)));
}
if (dsCanhBao.length) {
  console.log(`Cảnh báo (${dsCanhBao.length}):`);
  dsCanhBao.sort(sapXep).forEach((x) => console.log(inDong(x)));
}
if (dsCanhBao.length) {
  const demLoai = {};
  for (const x of dsCanhBao) demLoai[x.loai ?? 'khác'] = (demLoai[x.loai ?? 'khác'] ?? 0) + 1;
  console.log('Cảnh báo theo loại:');
  for (const [k, n] of Object.entries(demLoai).sort((a, b) => b[1] - a[1])) console.log(`  ${k}: ${n}`);
}
console.log(
  `Kiểm nội dung: ${DA.size} đá, ${CHU_DE.size} chủ đề, ${NHOM.size} nhóm, ${MO.size} mỏ, ${THUAT_NGU.size} thuật ngữ, ${THU_VIEN.size} ảnh thư viện, ${LOAT.size} loạt bài. ` +
    `${dsLoi.length} lỗi, ${dsCanhBao.length} cảnh báo${CHAT ? ' (--chat: cảnh báo tính là lỗi)' : ''}.`,
);
if (dsLoi.length && !KHONG_CHAN) process.exitCode = 1;

// Báo cáo độ phủ dữ liệu cho Phòng kiểm định + tự kiểm mọi chế độ.
// Dùng: node scripts/game/bao-cao-thong-so.mjs [url-hoặc-file-json] [--chi-tiet]
//   mặc định đọc http://localhost:4321/phong-kiem-dinh/du-lieu.json (cần npm run dev đang chạy),
//   hoặc truyền đường dẫn file, ví dụ .vercel/output/static/phong-kiem-dinh/du-lieu.json sau khi build.
//   --chi-tiet: in từng dòng chữ trích từ bảng "Nhận biết & kiểm định" kèm lớp đã xếp (để người đọc soát).
// Cần Node ≥ 22.18 (tự bỏ kiểu TypeScript khi import file .ts).
import { readFile } from 'node:fs/promises';
import {
  PHIEN_BAN, BUOC_DAU, BUOC_CUOI, cacPhepDo, phepDoDenBuoc, coTheLamDapAn, hopNhau, phanBietDuoc, taoCa,
  moTaKetQua, daDeNham, NGAN_SACH,
} from '../../src/game/kiem-dinh.ts';
import { coTen } from '../../src/game/bang-kiem-dinh.ts';
import { kieuBaoThe, kim3Huong } from '../../src/game/ban.ts';
import {
  mucThatGia, taoCauThatGia, taoCauThuatNgu, taoCauNguonGoc, kiemCau, xepLoai, manhTen, loCoLoai,
} from '../../src/game/cau-hoi.ts';

const doiSo = process.argv.slice(2);
const chiTiet = doiSo.includes('--chi-tiet');

// ---------- --thieu: danh sách dữ liệu còn thiếu theo từng đá (v3 việc 20, mốc cho đợt quét nội dung v4) ----------
// Đọc thẳng src/content/da/*.mdoc qua cùng bộ đọc với xuat-du-lieu.ts, nên chạy được khi chưa build, chưa bật dev.
//   node scripts/game/bao-cao-thong-so.mjs --thieu [--da=peridot,topaz]
if (doiSo.includes('--thieu')) {
  await inThieu(doiSo.find((x) => x.startsWith('--da='))?.slice(5).split(',').filter(Boolean));
  process.exit(0);
}

async function inThieu(chiDa) {
  const { readdirSync, readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { parse } = await import('yaml');
  const { docBangKiemDinh, docQuangTinh, quangTinhKhongApDungTuBai } = await import('../../src/game/bang-kiem-dinh.ts');
  const { tachMauDaSac } = await import('../../src/game/mau-da-sac.ts');
  const { quangPhoTuBai, chelseaTuBai, goc2VTuBai, capDeNhamMotChieu } = await import('../../src/game/doc-xuong.ts');
  const ND = fileURLToPath(new URL('../../src/content/', import.meta.url));
  const docMdoc = (p) => {
    const chu = readFileSync(p, 'utf8').replace(/^﻿/, '');
    const m = chu.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
    return m ? { du: parse(m[1]) ?? {}, than: chu.slice(m[0].length) } : { du: {}, than: chu };
  };
  const tep = (thuMuc) => readdirSync(join(ND, thuMuc)).filter((f) => f.endsWith('.mdoc'));
  const ds = tep('da').map((f) => ({ slug: f.slice(0, -5), ...docMdoc(join(ND, 'da', f)) }));
  const nhomCha = Object.fromEntries(tep('nhom').map((f) => [f.slice(0, -5), docMdoc(join(ND, 'nhom', f)).du.nhomCha ?? null]));
  const HE_TRUC = {
    'Lập phương': 'dang-huong', 'Vô định hình': 'dang-huong', 'Bốn phương': 'don-truc', 'Sáu phương': 'don-truc',
    'Ba phương': 'don-truc', 'Trực thoi': 'luong-truc', 'Một nghiêng': 'luong-truc', 'Ba nghiêng': 'luong-truc',
  };
  // Cặp một chiều ghi ở đá B (đá cần thêm A vào deNham).
  const motChieu = {};
  for (const { a, b } of capDeNhamMotChieu(ds.map((d) => ({ slug: d.slug, nhom: d.du.nhom, deNham: d.du.deNham })), nhomCha)) {
    (motChieu[b] ??= []).push(a);
  }
  const MUC = ['quang tính', 'dấu quang tính', 'nβ', '2V', 'quang phổ', 'số nm', 'đa sắc', 'màu đa sắc', 'Chelsea', 'UV', 'deNham một chiều'];
  const dem = Object.fromEntries(MUC.map((m) => [m, 0]));
  let coNm = 0;
  const dong = [];
  for (const d of ds) {
    const he = d.du.thongSo?.heTinhThe || null;
    const qtBai = docQuangTinh(d.than);
    const loai = qtBai?.loai ?? HE_TRUC[he] ?? null; // không hệ tinh thể (heTinhTheGhiChu) thì không xét mục quang học
    const bang = docBangKiemDinh(d.than);
    const qp = quangPhoTuBai(d.than);
    if (qp?.hang.some((h) => h.kieu === 'co-so')) coNm++;
    const thieu = [];
    const them = (m, chu = m) => { dem[m]++; thieu.push(chu); };
    // Thể tập hợp ghi "Quang tính | Không áp dụng: …" (v7 NC-2): không có quang tính, nβ, 2V để thiếu.
    const khongApDung = quangTinhKhongApDungTuBai(d.than) !== null;
    if (loai && loai !== 'dang-huong') {
      if (!khongApDung && !qtBai) them('quang tính');
      else if (!khongApDung && !qtBai.dau) them('dấu quang tính');
      if (!bang.daSac) them('đa sắc', 'đa sắc (không có hàng)');
      else if (bang.daSac.lop?.includes('co') && !tachMauDaSac(bang.daSac.chu, { donTruc: loai === 'don-truc' }).tuBai) them('màu đa sắc');
    }
    if (loai === 'luong-truc' && !khongApDung) {
      if (!String(d.du.thongSo?.chietSuatBeta ?? '').trim()) them('nβ');
      if (!goc2VTuBai(d.than)) them('2V');
    }
    if (!qp) them('quang phổ', 'quang phổ (không có hàng)');
    else if (!qp.hang.some((h) => h.kieu === 'co-so' || h.kieu === 'khong')) them('số nm', 'quang phổ chưa có số nm');
    if (!chelseaTuBai(d.than)) them('Chelsea');
    if (!bang.phatQuang) them('UV');
    if (motChieu[d.slug]) them('deNham một chiều', `deNham chưa ghi lại: ${motChieu[d.slug].join(', ')}`);
    if (!chiDa || chiDa.includes(d.slug)) dong.push(`${d.slug.padEnd(24)} ${thieu.join('; ') || 'đủ'}`);
  }
  console.log(`Dữ liệu còn thiếu, đọc từ src/content/da (${ds.length} đá). Mục quang học chỉ xét đá có hệ tinh thể; đa sắc, quang tính bỏ qua đá đẳng hướng; nβ, 2V chỉ đá lưỡng trục; thể tập hợp "Không áp dụng" không tính thiếu quang tính, nβ, 2V.`);
  console.log(`Đếm: ${MUC.map((m) => `${m} ${dem[m]}`).join(', ')}.`);
  console.log(`Số đá có số nm quang phổ chắc chắn: ${coNm}.\n`);
  for (const x of dong) console.log(x);
}
const nguon = doiSo.find((x) => !x.startsWith('--')) ?? 'http://localhost:4321/phong-kiem-dinh/du-lieu.json';
const dl = /^https?:/.test(nguon)
  ? await (await fetch(nguon)).json()
  : JSON.parse(await readFile(nguon, 'utf8'));
if (dl.phienBan !== PHIEN_BAN) {
  console.error(`Sai phiên bản dữ liệu: ${dl.phienBan}, code cần ${PHIEN_BAN}`);
  process.exit(1);
}
const dc = dl.dungCu;
const n = dl.da.length;
let loi = 0;
const baoLoi = (s) => { loi++; console.error(`LỖI ${s}`); };
// Che tên/che từ không được cắt giữa một từ (vd. "phân (ẩn)i" khi che "giả" trong "giải").
const DINH_CHU = /\p{L}\(ẩn|\(ẩn( tên)?\)\p{L}/u;

let rand = 12345;
const ngauNhien = () => ((rand = (rand * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);

console.log(`Dữ liệu: ${nguon}\nTạo lúc: ${dl.taoLuc}\nTổng ${n} đá.\n`);

// ---------- 1. Độ phủ từng dụng cụ ----------
const L = dc.khucXaKe.gioiHan;
const DUNG_CU = [
  ['Bước 1', 'Thử độ cứng', (d) => d.choiDuoc.doCung, (d) => d.choiDuoc.doCung],
  ['Bước 1', 'Soi cát khai', (d) => !!d.kiemDinh?.catKhai, (d) => !!d.kiemDinh?.catKhai?.lop],
  ['Bước 2', 'Khúc xạ kế', (d) => d.choiDuoc.chietSuat, (d) => d.choiDuoc.chietSuat],
  ['Bước 2', 'Lưỡng chiết', (d) => !!d.kiemDinh?.luongChiet, (d) => !!d.kiemDinh?.luongChiet && !!d.thongSo.chietSuat && d.thongSo.chietSuat.max < L],
  ['Bước 3', 'Kính phân cực', (d) => !!d.thongSo.heTinhThe, (d) => d.choiDuoc.phanCuc],
  ['Bước 3', 'Kính lưỡng sắc', (d) => !!d.kiemDinh?.daSac, (d) => !!d.kiemDinh?.daSac?.lop],
  ['Bước 4', 'Chất lỏng nặng', (d) => !!d.thongSo.tyTrong, (d) => d.choiDuoc.tyTrong],
  ['Bước 5', 'Đèn UV', (d) => !!d.kiemDinh?.phatQuang, (d) => !!d.kiemDinh?.phatQuang?.lop],
  ['Bước 6', 'Soi bao thể', (d) => !!d.kiemDinh?.baoThe?.length, () => false],
];
console.log('Độ phủ dụng cụ (có dữ liệu để hiện / dùng được để loại nghi vấn):');
for (const [buoc, ten, coChu, loaiDuoc] of DUNG_CU) {
  const a = dl.da.filter(coChu).length;
  const b = dl.da.filter(loaiDuoc).length;
  console.log(`  ${buoc}  ${ten.padEnd(15)} hiện ${String(a).padStart(3)}/${n}   loại được ${String(b).padStart(3)}/${n}${ten === 'Soi bao thể' ? '   (manh mối chữ, không loại)' : ''}`);
}

// ---------- 2. Từng dòng xếp lớp (để soát bằng mắt) ----------
const LOP = [['catKhai', 'Cát khai'], ['daSac', 'Đa sắc'], ['phatQuang', 'Đèn UV']];
for (const [k, ten] of LOP) {
  const ds = dl.da.filter((d) => d.kiemDinh?.[k]);
  const dem = {};
  for (const d of ds) { const l = d.kiemDinh[k].lop?.join('+') ?? 'chỉ hiện'; dem[l] = (dem[l] ?? 0) + 1; }
  console.log(`\n${ten}: ${Object.entries(dem).map(([l, c]) => `${l} ${c}`).join(', ')}`);
  if (chiTiet) for (const d of ds) console.log(`  ${d.slug.padEnd(22)} ${(d.kiemDinh[k].lop?.join('+') ?? '—').padEnd(11)} ${d.kiemDinh[k].chu}`);
}
if (chiTiet) {
  console.log('\nLưỡng chiết:');
  for (const d of dl.da.filter((x) => x.kiemDinh?.luongChiet)) {
    console.log(`  ${d.slug.padEnd(22)} ${d.kiemDinh.luongChiet.doan.map((x) => `${x.min}–${x.max}`).join(', ').padEnd(28)} ${d.kiemDinh.luongChiet.goc}`);
  }
}

// ---------- 2b. Dữ liệu cho hiệu ứng 3D (docs/phien-ban/hieu-ung-3d-ke-hoach.md, quyết định 4, 5, 8) ----------
{
  const dsQT = dl.da.filter((d) => d.quangTinh);
  const qtTen = (d) => (d.quangTinh ? `${d.quangTinh.loai}${d.quangTinh.dau ? ` ${d.quangTinh.dau}` : ''}` : '—');
  const coDS = dl.da.filter((d) => d.kiemDinh?.daSac?.lop?.includes('co'));
  const tachDuoc = coDS.filter((d) => d.kiemDinh?.daSacMau?.tuBai);
  const baMau = tachDuoc.filter((d) => d.kiemDinh.daSacMau.baMau);
  console.log('\nDữ liệu hiệu ứng 3D (từ chữ bài):');
  console.log(`  Quang tính: hàng bài ${dsQT.length}/${n} (có dấu ${dsQT.filter((d) => d.quangTinh.dau).length}), còn lại suy từ hệ tinh thể, không đoán dấu`);
  console.log(`  Nhân đôi (chữ + lưỡng chiết > 0): ${dl.da.filter((d) => d.nhanDoi).map((d) => d.slug).join(', ') || 'không'}`);
  console.log(`  Phân cực dị thường (đá đẳng hướng): ${dl.da.filter((d) => d.phanCucDiThuong).map((d) => `${d.slug}${d.phanCucDiThuong.yeu ? ' (yếu)' : ''}`).join(', ') || 'không'}`);
  console.log(`  Đa sắc tách được ≥ 2 màu: ${tachDuoc.length}/${coDS.length} đá có đa sắc (${Math.round((100 * tachDuoc.length) / Math.max(1, coDS.length))}%), ba màu ${baMau.length}`);
  console.log(`    Không tách được (vẽ màu thân ± độ sáng, ghi "bài không ghi màu"): ${coDS.filter((d) => !d.kiemDinh?.daSacMau?.tuBai).map((d) => d.slug).join(', ') || 'không'}`);
  console.log(`  Lân quang (bài ghi chắc chắn): ${dl.da.filter((d) => d.kiemDinh?.lanQuang).map((d) => `${d.slug} (${d.kiemDinh.lanQuang.chu || 'không nêu màu'})`).join(', ') || 'không'}`);
  const cl = dc.chatLong.danhSach;
  console.log(`  Chất lỏng nặng có chiết suất trong bài: ${cl.filter((c) => c.chietSuat != null).length}/${cl.length} (thiếu thì vẽ "minh hoạ", quyết định 9)`);
  console.log(`  Chất lỏng tiếp xúc khúc xạ kế: ${(dc.khucXaKe.chatLongTiepXuc ?? []).join(', ') || 'không đọc được'}`);
  if (chiTiet) {
    for (const d of dl.da) console.log(`    ${d.slug.padEnd(22)} ${qtTen(d).padEnd(18)} ${d.thongSo.heTinhThe ?? '—'}`);
    for (const d of tachDuoc) console.log(`    ${d.slug.padEnd(22)} ${d.kiemDinh.daSacMau.mau.map((m) => `${m.chu} ${m.hex}`).join(' | ')}`);
  }
  // Tự kiểm: màu ô truy được về chữ bài; đá không đa sắc không có màu; nhân đôi chỉ ở đá có lưỡng chiết > 0.
  for (const d of dl.da) {
    const m = d.kiemDinh?.daSacMau;
    if (m?.tuBai && !d.kiemDinh.daSac?.chu) baoLoi(`${d.slug}: có màu đa sắc mà không có chữ đa sắc`);
    for (const x of m?.mau ?? []) {
      const tu = x.ten.toLocaleLowerCase('vi');
      if (tu && !d.kiemDinh.daSac.chu.toLocaleLowerCase('vi').includes(tu)) baoLoi(`${d.slug}: màu "${x.ten}" không có trong chữ bài`);
    }
    if (m?.tuBai && d.kiemDinh.daSac.lop?.length === 1 && d.kiemDinh.daSac.lop[0] === 'khong') baoLoi(`${d.slug}: đá không đa sắc mà có màu trục`);
    if (d.nhanDoi && !(d.kiemDinh?.luongChiet?.max > 0)) baoLoi(`${d.slug}: nhân đôi mà không có số lưỡng chiết > 0`);
    if (d.phanCucDiThuong && d.dangHuong !== 'dang-huong') baoLoi(`${d.slug}: phân cực dị thường ở đá không đẳng hướng`);
    if (d.quangTinh?.loai === 'don-truc' && m?.baMau) baoLoi(`${d.slug}: đơn trục mà có ba màu đa sắc`);
  }
  // Đợt "hình trong dụng cụ" (docs/3d/hinh-trong-dung-cu/ke-hoach.md #1, #2, #5, #21).
  // v4: "Không áp dụng: …" (thể tập hợp) cố ý không xếp lớp, không tính vào tiêu chí.
  const dsNull = dl.da.filter((d) => d.kiemDinh?.daSac && !d.kiemDinh.daSac.lop && !/^\s*không áp dụng/iu.test(d.kiemDinh.daSac.chu ?? ''));
  console.log(`  Đa sắc có chữ mà không xếp lớp (lop null): ${dsNull.map((d) => d.slug).join(', ') || 'không'}`);
  if (dsNull.length > 3) baoLoi(`${dsNull.length} đá đa sắc lop null (tiêu chí ≤ 3)`);
  const nb = dl.da.filter((d) => d.thongSo.chietSuatBeta);
  console.log(`  Chiết suất nβ (bài điền, đá lưỡng trục): ${nb.map((d) => d.slug).join(', ') || 'chưa có'}`);
  for (const d of nb) if (d.quangTinh?.loai && d.quangTinh.loai !== 'luong-truc') baoLoi(`${d.slug}: có nβ mà quang tính bài ghi ${d.quangTinh.loai}`);
  console.log(`  Thể tập hợp (phân cực luôn sáng): ${dl.da.filter((d) => d.tapHop).map((d) => d.slug).join(', ') || 'không'}`);
  const coBt = dl.da.filter((d) => d.kiemDinh?.baoThe?.length);
  const rong = coBt.filter((d) => !kieuBaoThe(d.kiemDinh.baoThe).length);
  console.log(`  Bao thể có chữ mà không ra kiểu hình nào: ${rong.map((d) => d.slug).join(', ') || 'không'}`);
  console.log(`  Kim ba hướng: ${coBt.filter((d) => kim3Huong(d.kiemDinh.baoThe)).map((d) => d.slug).join(', ') || 'không'}`);
  if (chiTiet) for (const d of coBt) console.log(`    ${d.slug.padEnd(22)} ${kieuBaoThe(d.kiemDinh.baoThe).join(', ') || '—'}`);
  for (const d of coBt) {
    const k = kieuBaoThe(d.kiemDinh.baoThe);
    if (k.includes('van-cong') && !/cong/iu.test(d.kiemDinh.baoThe.join(' '))) baoLoi(`${d.slug}: vẽ vân cong mà bài không ghi "cong"`);
  }
}

// ---------- 2c. Dữ liệu Xưởng dụng cụ (src/game/doc-xuong.ts, docs/lab/xuong-hop-dong.md mục Dữ liệu) ----------
// Bàn thẩm định không đọc các trường này; chỉ kiểm mỗi số đều truy được về chữ bài.
{
  const soChu = (x) => String(x).replace('.', ',');
  const dsQP = dl.da.filter((d) => d.quangPho);
  const demKieu = {};
  for (const d of dsQP) for (const h of d.quangPho.hang) demKieu[h.kieu] = (demKieu[h.kieu] ?? 0) + 1;
  const coSo = dsQP.filter((d) => d.quangPho.hang.some((h) => h.kieu === 'co-so'));
  console.log('\nDữ liệu Xưởng (từ chữ bài):');
  console.log(`  Kính quang phổ: ${dsQP.length}/${n} đá có hàng, ${coSo.length} đá có số nm chắc chắn; hàng theo kiểu: ${Object.entries(demKieu).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  const dsCh = dl.da.filter((d) => d.chelsea);
  console.log(`  Kính lọc Chelsea: ${dsCh.length}/${n} đá (${dsCh.map((d) => d.slug).join(', ') || 'không'})`);
  const ds2V = dl.da.filter((d) => d.goc2V);
  console.log(`  Góc 2V (đá lưỡng trục): ${ds2V.length}/${dl.da.filter((d) => d.quangTinh?.loai === 'luong-truc').length} đá lưỡng trục theo bài`);
  console.log(`  Bút thử kim cương: bảng ${dc.thuKimCuong?.hang.length ?? 0} hàng, khớp trang đá: ${dl.da.filter((d) => d.thuKimCuong).map((d) => d.slug).join(', ') || 'không'}`);
  console.log(`  Bài carat: hệ số hình ${dc.carat?.heSo.length ?? 0}, cỡ 1 carat ${dc.carat?.motCarat.length ?? 0} hàng`);
  if (chiTiet) {
    for (const d of dsQP) for (const h of d.quangPho.hang) {
      const net = h.net.map((x) => `${x.kieu} ${soChu(x.nm)}${x.den ? `–${soChu(x.den)}` : ''}${x.muc ? ` ${x.muc}` : ''}${x.rao ? ' (rào)' : ''}`).join(', ');
      console.log(`    ${d.slug.padEnd(22)} ${h.kieu.padEnd(8)} ${(h.dieuKien ?? '—').padEnd(26)} ${net}`);
    }
    for (const d of dsCh) for (const h of d.chelsea.hang) console.log(`    ${d.slug.padEnd(22)} ${(h.dieuKien ?? '—').padEnd(26)} ${h.phanUng} ${h.mau.join('+')}${h.rao ? ' (rào)' : ''}${h.nhuom ? ' (nhuộm)' : ''}`);
    for (const d of ds2V) console.log(`    ${d.slug.padEnd(22)} 2V ${d.goc2V.min}–${d.goc2V.max}°${d.goc2V.gan ? ' (khoảng)' : ''}`);
  }
  for (const d of dsQP) for (const h of d.quangPho.hang) {
    for (const x of h.net) {
      if (!h.chu.includes(soChu(x.nm))) baoLoi(`${d.slug}: quang phổ ${x.nm} nm không có trong chữ bài`);
      if (x.den != null && !(x.den > x.nm)) baoLoi(`${d.slug}: quang phổ khoảng ${x.nm}–${x.den} ngược`);
      if (x.nm < 380 || (x.den ?? x.nm) > 760) baoLoi(`${d.slug}: quang phổ ${x.nm} nm ngoài 380–760`);
    }
    if (h.kieu === 'co-so' && !h.net.some((x) => !x.rao)) baoLoi(`${d.slug}: hàng quang phổ co-so mà không có nét chắc chắn`);
    if (h.kieu === 'khong' && h.net.some((x) => !x.rao)) baoLoi(`${d.slug}: hàng quang phổ "không" mà có nét chắc chắn`);
    if (h.kieu === 'thieu-so' && h.net.length) baoLoi(`${d.slug}: hàng quang phổ thiếu số mà có nét`);
  }
  for (const d of dsCh) for (const h of d.chelsea.hang) {
    if (h.phanUng === 'co' && !h.mau.length) baoLoi(`${d.slug}: Chelsea có phản ứng mà không có màu`);
    for (const m of h.mau) if (!h.chu.toLocaleLowerCase('vi').includes(m)) baoLoi(`${d.slug}: Chelsea màu "${m}" không có trong chữ bài`);
  }
  for (const d of ds2V) {
    if (d.quangTinh?.loai !== 'luong-truc') baoLoi(`${d.slug}: có góc 2V mà bài không ghi lưỡng trục`);
    if (!(d.goc2V.min > 0 && d.goc2V.max >= d.goc2V.min && d.goc2V.max <= 180)) baoLoi(`${d.slug}: góc 2V sai ${d.goc2V.min}–${d.goc2V.max}`);
  }
  for (const c of dc.carat?.motCarat ?? []) {
    for (const s of c.slug) {
      const d = dl.da.find((x) => x.slug === s);
      if (!d) baoLoi(`bài carat: link /da/${s}/ không có trang đá`);
      // Bảng bài carat làm tròn tỷ trọng: chỉ nhắc khi lệch khỏi khoảng của trang đá.
      else if (d.thongSo.tyTrong && (c.tyTrong < d.thongSo.tyTrong.min - 0.05 || c.tyTrong > d.thongSo.tyTrong.max + 0.05)) {
        console.log(`  Lưu ý: bài carat ghi ${s} tỷ trọng ${soChu(c.tyTrong)}, trang đá ${soChu(d.thongSo.tyTrong.min)}–${soChu(d.thongSo.tyTrong.max)}`);
      }
    }
  }
  for (const h of dc.carat?.heSo ?? []) if (!(h.heSo > 0 && h.heSo < 0.01)) baoLoi(`bài carat: hệ số "${h.hinh}" ${h.heSo} bất thường`);
}

// ---------- 3. Không lộ tên ----------

const tenNhom = (d) => {
  const g = (dl.nhom ?? []).find((x) => x.slug === d.nhom);
  return g ? [g.ten, g.tenEn ?? ''] : [];
};
let soCau = 0;
for (const d of dl.da) {
  const ten = [d.ten, d.tenEn ?? '', ...tenNhom(d)].filter(Boolean);
  for (const p of cacPhepDo(dc)) {
    const cau = moTaKetQua(d, p.ma, dc);
    soCau++;
    const lo = coTen(cau, ten);
    if (lo) baoLoi(`${d.slug}: kết quả "${p.ten}" lộ tên "${lo}": ${cau}`);
    if (DINH_CHU.test(cau)) baoLoi(`${d.slug}: kết quả "${p.ten}" che dính vào giữa từ: ${cau}`);
  }
}
console.log(`\nKiểm lộ tên: ${soCau} câu kết quả đo, ${loi ? 'có lỗi' : 'không câu nào chứa tên, tên tiếng Anh hay tên nhóm của đáp án'}.`);

// ---------- 4. Cặp chỉ khác màu ----------
const cap = [];
for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
  if (!phanBietDuoc(dl.da[i], dl.da[j], dc)) cap.push(`${dl.da[i].slug} / ${dl.da[j].slug}`);
}
console.log(`\nCặp không tách được bằng mọi dụng cụ (${cap.length}), không xếp chung ca:\n  ${cap.join('\n  ')}`);

// ---------- 5. Tự kiểm sinh ca, từng cấp mở khoá, ca thường và ca khó ----------
console.log('\nTự kiểm sinh ca (mỗi đáp án 30 lần mỗi cấp):');
for (let buoc = BUOC_DAU; buoc <= BUOC_CUOI; buoc++) {
  const cho = phepDoDenBuoc(dc, buoc).map((p) => p.ma);
  for (const kho of [false, true]) {
    const duoc = [];
    for (const d of dl.da.filter(coTheLamDapAn)) {
      let ok = 0;
      for (let k = 0; k < 30; k++) {
        const ca = taoCa(dl, ngauNhien, d.slug, { buoc, kho });
        if (!ca) break;
        ok++;
        const nv = ca.nghiVan;
        if (nv.length < 4 || nv.length > 6) baoLoi(`${d.slug}: ${nv.length} nghi vấn`);
        if (nv.filter((x) => x.slug === d.slug).length !== 1) baoLoi(`${d.slug}: đáp án không có đúng một lần trong nghi vấn`);
        for (const x of nv) {
          if (x.slug !== d.slug && !cho.some((ma) => hopNhau(d, x, ma, dc) === false)) baoLoi(`${d.slug} bước ${buoc}: không loại được ${x.slug} bằng dụng cụ đã mở`);
          for (const y of nv) if (x !== y && !phanBietDuoc(x, y, dc, cho)) baoLoi(`${d.slug}: ${x.slug} và ${y.slug} không tách được ở bước ${buoc}`);
        }
        if (ca.doKho > NGAN_SACH) baoLoi(`${d.slug}: cần ${ca.doKho} lượt`);
        if (kho) {
          const nham = new Set(daDeNham(dl, d));
          if (nv.filter((x) => nham.has(x.slug)).length < 2) baoLoi(`${d.slug}: ca khó có ít hơn 2 nghi vấn dễ nhầm`);
        }
      }
      if (ok) duoc.push(d.slug);
    }
    console.log(`  Mở tới bước ${buoc}, ${kho ? 'ca khó  ' : 'ca thường'}: ${duoc.length}/${n} đá làm đáp án được`);
  }
}
console.log(`Không đủ dữ liệu làm đáp án (cần ≥3 trong 4 dụng cụ gốc): ${dl.da.filter((d) => !coTheLamDapAn(d)).map((d) => d.slug).join(', ') || 'không có'}`);

// ---------- 6. Chế độ "Thật, tổng hợp, giả hay xử lý?" ----------
const muc = mucThatGia(dl);
const tongDeNham = dl.da.reduce((s, d) => s + d.deNham.filter((x) => x.cachPhanBiet).length, 0);
const demLoai = {};
for (const m of muc) demLoai[m.loai] = (demLoai[m.loai] ?? 0) + 1;
console.log(`\nThật/giả: ${muc.length} mục dùng được (${Object.entries(demLoai).map(([k, v]) => `${k} ${v}`).join(', ')}); dùng ${muc.filter((m) => m.loai !== 'tu-nhien').length}/${tongDeNham} mục deNham có cachPhanBiet, phần còn lại mơ hồ nên bỏ.`);
for (const m of muc) {
  if (m.loai !== 'tu-nhien') {
    const nn = m.da.deNham.find((x) => x.ten === m.ten);
    if (xepLoai(m.da, nn, dl) !== m.loai) baoLoi(`thật/giả ${m.da.slug} "${m.ten}": xếp loại không ổn định`);
    const manh = m.ten.split(/[,()–;:/]|\s(?:và|hoặc)\s/u).map((x) => x.trim()).filter((x) => x.length >= 3
      && ![m.da.ten, m.da.tenEn].filter(Boolean).some((t) => t.toLocaleLowerCase('vi') === x.toLocaleLowerCase('vi')));
    const lo = m.doan.map((x) => coTen(x, manh)).find(Boolean);
    if (lo) baoLoi(`thật/giả ${m.da.slug} "${m.ten}": đoạn đề còn tên "${lo}"`);
  }
  if (m.doan.some(loCoLoai)) baoLoi(`thật/giả ${m.da.slug} "${m.ten}": đoạn đề còn từ chỉ loại`);
  if (m.doan.some((x) => DINH_CHU.test(x))) baoLoi(`thật/giả ${m.da.slug} "${m.ten}": che dính vào giữa từ`);
}
for (let k = 0; k < 400; k++) {
  const c = taoCauThatGia(dl, ngauNhien, muc);
  if (!c) { baoLoi('thật/giả: không sinh được câu'); break; }
  for (const e of kiemCau(c)) baoLoi(`thật/giả ${c.id}: ${e}`);
}

// ---------- 7. Chế độ "Ôn thuật ngữ" ----------
const tn = dl.thuatNgu ?? [];
let soTn = 0;
for (let k = 0; k < 600; k++) {
  const c = taoCauThuatNgu(dl, ngauNhien);
  if (!c) { baoLoi('thuật ngữ: không sinh được câu'); break; }
  soTn++;
  for (const e of kiemCau(c)) baoLoi(`thuật ngữ ${c.id}: ${e}`);
  const t = tn.find((x) => x.slug === c.dung);
  if (c.trich) {
    const lo = coTen(c.trich.join(' '), manhTen(t));
    if (lo) baoLoi(`thuật ngữ ${t.slug}: định nghĩa còn tên "${lo}"`);
    if (DINH_CHU.test(c.trich.join(' '))) baoLoi(`thuật ngữ ${t.slug}: che dính vào giữa từ`);
  } else if (!c.hoi.includes(t.tenEn)) baoLoi(`thuật ngữ ${t.slug}: câu tiếng Anh không khớp tenEn`);
}
console.log(`\nThuật ngữ: ${tn.length} thuật ngữ, ${tn.filter((t) => t.tenEn && t.tenEn.toLocaleLowerCase() !== t.ten.toLocaleLowerCase()).length} có tên tiếng Anh khác tên Việt; tự kiểm ${soTn} câu.`);

// ---------- 8. Chế độ "Đá này từ đâu?" ----------
const diem = (dl.diem ?? []).filter((p) => p.da.length);
for (let k = 0; k < 600; k++) {
  const c = taoCauNguonGoc(dl, ngauNhien);
  if (!c) { baoLoi('nguồn gốc: không sinh được câu'); break; }
  for (const e of kiemCau(c)) baoLoi(`nguồn gốc ${c.id}: ${e}`);
  const [, kieu, ma] = c.id.split(':');
  if (kieu === 'da') {
    // Đúng: điểm có đá; sai: điểm ở nước không có điểm nào ghi đá này.
    const nuoc = new Set(diem.filter((p) => p.da.includes(ma)).map((p) => p.quocGia));
    for (const lc of c.luaChon) {
      const p = diem.find((x) => x.id === lc.ma);
      const co = p.da.includes(ma);
      if (lc.ma === c.dung ? !co : (co || nuoc.has(p.quocGia))) baoLoi(`nguồn gốc ${c.id}: phương án ${p.id} sai luật`);
    }
  } else {
    const p = diem.find((x) => x.id === ma);
    const trongNuoc = new Set(diem.filter((x) => x.quocGia === p.quocGia).flatMap((x) => x.da));
    for (const lc of c.luaChon) {
      if (lc.ma === c.dung ? !p.da.includes(lc.ma) : trongNuoc.has(lc.ma)) baoLoi(`nguồn gốc ${c.id}: phương án ${lc.ma} sai luật`);
    }
  }
}
console.log(`\nNguồn gốc: ${diem.length} điểm có đá (${diem.filter((p) => p.quocGia === 'Việt Nam').length} ở Việt Nam), ${dl.da.filter((d) => diem.some((p) => p.da.includes(d.slug))).length}/${n} đá có trên bản đồ; tự kiểm 600 câu.`);

if (dl.canhBao.length) console.log(`\nCảnh báo khi dựng dữ liệu:\n  ${dl.canhBao.join('\n  ')}`);
console.log(loi ? `\n${loi} lỗi.` : '\nTự kiểm luật sinh ca: đạt.\nTự kiểm chế độ thật/giả, thuật ngữ, nguồn gốc: đạt.');
process.exit(loi ? 1 : 0);

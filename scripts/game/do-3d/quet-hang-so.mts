// A10 (đợt hiệu ứng 3D): "grep không thấy hằng chiết suất/màu chất lỏng ngoài dữ liệu có nguồn"
// (docs/phien-ban/hieu-ung-3d-ke-hoach.md mục 1 "Đúng dữ liệu", quyết định 8–9, rủi ro "lấy số không có nguồn").
//
// Dùng: node scripts/game/do-3d/quet-hang-so.mts [--khong-chan] [--ghi moc/<ten>.json]
//
// Quét src/3d/**, src/game/ban-tham-dinh.ts, src/game/ban-ui/** (không quét test). Gắn cờ:
//   chiet-suat  số thực 1,30–3,00 có ≥ 2 chữ số thập phân, hoặc số 1,xx trên dòng nói về ior/chiết suất/khúc xạ/thang/vạch;
//   mau-long    màu (hex, setHSL, Color(...)) trong file/hàm chất lỏng;
//   bia-mau     xoay sắc độ tự đặt (lechMau ±28°: màu đa sắc phải lấy từ bài, 3.6).
// Mỗi dòng còn lại phải có trong cho-phep.json kèm lý do (vd. quy ước trình bày đã ghi trong decision.md, số
// minh hoạ có nhãn). Dòng code đổi thì khoá (file + đoạn chữ) không khớp nữa và hiện lại để người soát xét.
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const doiSo = process.argv.slice(2);
const khongChan = doiSo.includes('--khong-chan');
const iGhi = doiSo.indexOf('--ghi');
const fileGhi = iGhi >= 0 ? doiSo[iGhi + 1] : null;

const GOC = ['src/3d', 'src/game/ban-tham-dinh.ts', 'src/game/ban-ui'];
const fileChoPhep = new URL('./cho-phep.json', import.meta.url);
/** canCo: điều kiện kèm theo lời cho phép (vd. số minh hoạ thì giao diện phải ghi "minh hoạ"): file phải chứa chữ `chu`. */
type ChoPhep = { file: string; doan: string; loai: string; lyDo: string; canCo?: { file: string; chu: string; vi: string } };
const choPhep: ChoPhep[] = existsSync(fileChoPhep) ? JSON.parse(readFileSync(fileChoPhep, 'utf8')) : [];

function* tep(p: string): Generator<string> {
  if (!existsSync(p)) return;
  if (statSync(p).isDirectory()) for (const f of readdirSync(p)) yield* tep(join(p, f));
  else if (/\.(ts|mts|js)$/.test(p) && !/\.test\./.test(p)) yield p;
}

type Co = { file: string; dong: number; loai: 'chiet-suat' | 'mau-long' | 'bia-mau'; chu: string; doan: string };
const co: Co[] = [];
const RE_SO = /(?<![\w.])(\d+\.\d+)(?![\w.])/g;
const RE_NGU_CANH_RI = /ior|Ior|IOR|chiet|Chiet|CHIET|khucXa|KhucXa|KHUC_XA|khuc-xa|THANG|CHAT_LONG|\bri\b|refract|\bn[DOE]\b|omega|epsilon/;
const RE_MAU = /#[0-9a-f]{3,8}\b|0x[0-9a-f]{6}\b|setHSL|setRGB|new THREE\.Color\(/i;

for (const g of GOC) for (const f of tep(g)) {
  const rel = relative('.', f).replaceAll('\\', '/');
  const dong = readFileSync(f, 'utf8').split('\n');
  const laChatLong = /chat-long|khuc-xa-long/.test(rel);
  let trongHamLong = false;
  dong.forEach((d, i) => {
    const t = d.trim();
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return; // chú thích
    const code = d.replace(/\/\/.*$/, '');
    if (/function\s+\w*[Ll]ong\w*|mauLong|chatLong/.test(code)) trongHamLong = true;
    for (const m of code.matchAll(RE_SO)) {
      const x = Number(m[1]);
      // Chỉ dòng có ngữ cảnh chiết suất (toạ độ, kích thước hình không phải chiết suất). Bỏ số mũ GLSL "2.0".
      const nghi = x > 1.3 && x < 2.7 && RE_NGU_CANH_RI.test(code) && !/pow\(/.test(code);
      if (nghi) co.push({ file: rel, dong: i + 1, loai: 'chiet-suat', chu: m[1]!, doan: t.slice(0, 160) });
    }
    if ((laChatLong || (trongHamLong && /chat-long|khuc-xa-long/.test(rel))) && RE_MAU.test(code) && !/veChu|nhan/.test(code)) co.push({ file: rel, dong: i + 1, loai: 'mau-long', chu: code.match(RE_MAU)![0], doan: t.slice(0, 160) });
    if (/lechMau\s*\(/.test(code) && /\d/.test(code) && !/function\s+lechMau/.test(code)) co.push({ file: rel, dong: i + 1, loai: 'bia-mau', chu: 'lechMau', doan: t.slice(0, 160) });
    if (/^\}/.test(d)) trongHamLong = false;
  });
}

const duocPhep = (c: Co) => choPhep.find((p) => p.file === c.file && c.doan.includes(p.doan) && p.loai === c.loai);
const con = co.filter((c) => !duocPhep(c));
const daDung = new Set(co.map(duocPhep).filter(Boolean));
const thua = choPhep.filter((p) => !daDung.has(p));

console.log(`Quét hằng số: ${co.length} chỗ nghi, ${co.length - con.length} đã có trong cho-phep.json.`);
const nhom = Object.groupBy(con, (c) => c.loai);
for (const [loai, ds] of Object.entries(nhom)) {
  console.log(`\n${loai} (${ds!.length}):`);
  for (const c of ds!) console.log(`  ${c.file}:${c.dong}  ${c.chu.padEnd(8)} ${c.doan}`);
}
// Lời cho phép có điều kiện: điều kiện chưa đạt thì tính như chưa duyệt.
const chuaDatDk = [...daDung].filter((p) => p!.canCo && !(existsSync(p!.canCo.file) && readFileSync(p!.canCo.file, 'utf8').includes(p!.canCo.chu)));
if (chuaDatDk.length) console.log(`\nĐiều kiện cho phép chưa đạt (${chuaDatDk.length}):\n  ${chuaDatDk.map((p) => `${p!.file}: ${p!.canCo!.vi}`).join('\n  ')}`);
if (thua.length) console.log(`\ncho-phep.json có ${thua.length} mục không còn khớp dòng nào (code đã đổi, xoá hoặc sửa):\n  ${thua.map((p) => `${p.file}: ${p.doan}`).join('\n  ')}`);
if (fileGhi) {
  writeFileSync(fileGhi, JSON.stringify({ taoLuc: new Date().toISOString(), tong: co.length, chuaDuyet: con, thua, chuaDatDk }, null, 1));
  console.log(`\nĐã ghi ${fileGhi}`);
}
const soLoi = con.length + chuaDatDk.length;
console.log(soLoi ? `\n${con.length} chỗ chưa có lý do, ${chuaDatDk.length} điều kiện cho phép chưa đạt.` : '\nKhông còn hằng số chưa duyệt.');
process.exit(soLoi && !khongChan ? 1 : 0);

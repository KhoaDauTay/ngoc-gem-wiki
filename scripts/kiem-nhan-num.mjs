#!/usr/bin/env node
// v5 PD-5: quét núm Xưởng do JS tạo (src/xuong/**/*.ts) tìm ô nhập và nút thiếu nhãn đọc được.
// - input (range, checkbox, radio, number, text, search): cần aria-label, aria-labelledby, <label for> trùng id
//   hoặc nằm trong <label>;
// - button: cần chữ (text, con, textContent) hoặc aria-label / aria-labelledby;
// - nút bật tắt (đổi class / data-* / toggleAttribute ngay trên nút): cần aria-pressed.
// Quét tĩnh theo các mẫu dựng DOM của Xưởng: h(…) / tao(…) và document.createElement(…).
// Chạy: node scripts/kiem-nhan-num.mjs  (mã thoát 1 khi có chỗ thiếu)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = fileURLToPath(new URL('..', import.meta.url));
const THU_MUC = process.argv[2] ?? join(GOC, 'src', 'xuong'); // tham số: thư mục khác (thử script)

function tep(dir) {
  return readdirSync(dir).flatMap((t) => {
    const p = join(dir, t);
    if (statSync(p).isDirectory()) return tep(p);
    return /\.ts$/.test(t) && !/\.test\.ts$/.test(t) ? [p] : [];
  });
}

/** Vị trí ngoặc đóng khớp với ngoặc mở ở i (bỏ qua chuỗi và template đơn giản). */
function dong(s, i) {
  const mo = s[i];
  const cap = { '(': ')', '{': '}', '[': ']' }[mo];
  let sau = 0;
  for (let k = i; k < s.length; k++) {
    const c = s[k];
    if (c === "'" || c === '"' || c === '`') {
      for (k++; k < s.length && s[k] !== c; k++) if (s[k] === '\\') k++;
      continue;
    }
    if (c === '/' && s[k + 1] === '/') { k = s.indexOf('\n', k); if (k < 0) return s.length; continue; }
    if (c === '(' || c === '{' || c === '[') sau++;
    else if (c === ')' || c === '}' || c === ']') { sau--; if (sau === 0) return c === cap ? k : -1; }
  }
  return -1;
}

/** Tách đối số cấp một của chuỗi trong ngoặc. */
function tachDoiSo(s) {
  const kq = [];
  let dau = 0;
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (c === "'" || c === '"' || c === '`') { for (k++; k < s.length && s[k] !== c; k++) if (s[k] === '\\') k++; continue; }
    if (c === '(' || c === '{' || c === '[') { k = dong(s, k); if (k < 0) break; continue; }
    if (c === ',') { kq.push(s.slice(dau, k).trim()); dau = k + 1; }
  }
  const cuoi = s.slice(dau).trim();
  if (cuoi) kq.push(cuoi);
  return kq;
}

const thoat = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const dong_ = (s, i) => s.slice(0, i).split('\n').length;
const LOAI_NHAP = new Set(['range', 'checkbox', 'radio', 'number', 'text', 'search', 'email']);

function quet(p) {
  const s = readFileSync(p, 'utf8');
  const loi = [];
  const bao = (i, chu) => loi.push(`${relative(GOC, p).replace(/\\/g, '/')}:${dong_(s, i)}  ${chu}`);
  /** Tên biến nhận phần tử (const x = h(…), const x = tao(…) as …). */
  const tenBien = (i) => s.slice(Math.max(0, i - 80), i).match(/(?:const|let|var)\s+([\w$]+)\s*(?::[^=]+)?=\s*\(?\s*$/)?.[1] ?? null;
  const co = (re) => re.test(s);
  /** Phần tử x có được đặt nhãn sau khi tạo không. */
  const datNhanSau = (x) => x && co(new RegExp(`\\b${thoat(x)}\\.(?:setAttribute\\(\\s*'aria-label(?:ledby)?'|ariaLabel\\s*=|textContent\\s*=|append\\(|replaceChildren\\()`));
  const coPressedSau = (x) => x && co(new RegExp(`\\b${thoat(x)}\\.setAttribute\\(\\s*'aria-pressed'`));
  const doiTrangThai = (x) => x && co(new RegExp(`\\b${thoat(x)}\\.(?:classList\\.toggle|toggleAttribute|dataset\\.[\\w$]+\\s*=)`));
  /** Chữ nút đổi theo trạng thái (x.textContent = a ? 'Bật…' : 'Tắt…'): đi cùng aria-pressed thì đọc ngược nghĩa. */
  const doiChu = (x) => x && co(new RegExp(`\\b${thoat(x)}\\.textContent\\s*=[^;\\n]*\\?`));
  /** Có <label for=…> trỏ tới id này: for: EXPR, for: x.id, htmlFor = EXPR. */
  const coLabelFor = (idExpr, x) => {
    const mau = [idExpr, x && `${x}.id`].filter(Boolean).map(thoat).join('|');
    return mau && co(new RegExp(`(?:\\bfor:\\s*|htmlFor\\s*=\\s*)(?:${mau})\\s*[,})\\n;]`));
  };
  /** Biến x là con trực tiếp của một lời gọi tạo <label>. */
  const nam_trongLabel = (x) => {
    if (!x) return false;
    const re = /\b(?:h|tao)\(\s*'label'\s*,/g;
    let m;
    while ((m = re.exec(s))) {
      const mo = s.indexOf('(', m.index);
      const d = dong(s, mo);
      if (d < 0) continue;
      const ds = tachDoiSo(s.slice(mo + 1, d)).slice(1);
      if (ds.some((a) => a === x)) return true;
    }
    return false;
  };

  // h(…) / tao(…)
  const re = /\b(h|tao)\(\s*'(input|button)'\s*(,|\))/g;
  let m;
  while ((m = re.exec(s))) {
    const mo = s.indexOf('(', m.index);
    const d = dong(s, mo);
    if (d < 0) { bao(m.index, `không đọc được lời gọi ${m[1]}('${m[2]}')`); continue; }
    const ds = tachDoiSo(s.slice(mo + 1, d));
    const obj = ds[1]?.startsWith('{') ? ds[1] : '';
    const con = ds.slice(obj ? 2 : 1);
    const x = tenBien(m.index);
    const coAria = /'aria-label(?:ledby)?'\s*:/.test(obj);
    if (m[2] === 'input') {
      const kieu = obj.match(/\btype:\s*'([\w-]+)'/)?.[1] ?? 'text';
      if (!LOAI_NHAP.has(kieu)) continue;
      const idExpr = obj.match(/\bid(?::\s*([^,}]+?))?\s*[,}]/)?.[1]?.trim() ?? (/\bid\s*[,}]/.test(obj) ? 'id' : null);
      const coNhan = coAria || datNhanSau(x) || (idExpr && coLabelFor(idExpr, x)) || nam_trongLabel(x)
        // gọi trực tiếp làm con của label: h('label', {}, h('input', …), …)
        || /\b(?:h|tao)\(\s*'label'\s*,\s*\{[^}]*\}\s*,\s*$/.test(s.slice(Math.max(0, m.index - 120), m.index));
      if (!coNhan) bao(m.index, `input type=${kieu}${x ? ` (${x})` : ''} thiếu nhãn: thêm aria-label hay <label for>`);
    } else {
      const coChu = /\btext:\s*\S/.test(obj) || con.some((a) => a && a !== "''" && a !== '""') || datNhanSau(x);
      if (!coAria && !coChu) bao(m.index, `button${x ? ` (${x})` : ''} không có chữ hay aria-label`);
      const laBatTat = /'aria-pressed'\s*:/.test(obj) || coPressedSau(x);
      if (!laBatTat && doiTrangThai(x)) bao(m.index, `button ${x} đổi trạng thái nhưng thiếu aria-pressed`);
      if (laBatTat && doiChu(x)) bao(m.index, `button ${x} vừa aria-pressed vừa đổi chữ theo trạng thái: giữ một chữ cố định`);
    }
  }

  // document.createElement(…)
  const reC = /document\.createElement\(\s*'(input|button)'\s*\)/g;
  while ((m = reC.exec(s))) {
    const x = tenBien(m.index);
    if (!x) { bao(m.index, `createElement('${m[1]}') không gán biến, không kiểm được`); continue; }
    if (m[1] === 'input') {
      const kieu = s.match(new RegExp(`\\b${thoat(x)}\\.type\\s*=\\s*'([\\w-]+)'`))?.[1] ?? 'text';
      if (!LOAI_NHAP.has(kieu)) continue;
      const idExpr = s.match(new RegExp(`\\b${thoat(x)}\\.id\\s*=\\s*([^;\\n]+)`))?.[1]?.trim();
      const coNhan = datNhanSau(x) || (idExpr && coLabelFor(idExpr, x)) || nam_trongLabel(x);
      if (!coNhan) bao(m.index, `input type=${kieu} (${x}) thiếu nhãn`);
    } else {
      const coChu = datNhanSau(x) || co(new RegExp(`\\b${thoat(x)}\\.(?:innerText|innerHTML)\\s*=`));
      if (!coChu) bao(m.index, `button (${x}) không có chữ hay aria-label`);
      if (!coPressedSau(x) && doiTrangThai(x)) bao(m.index, `button ${x} đổi trạng thái nhưng thiếu aria-pressed`);
    }
  }
  return loi;
}

const ds = tep(THU_MUC);
const loi = ds.flatMap(quet);
for (const l of loi) console.log(l);
console.log(`Kiểm nhãn núm Xưởng: ${ds.length} tệp, ${loi.length} chỗ thiếu nhãn.`);
process.exitCode = loi.length ? 1 : 0;

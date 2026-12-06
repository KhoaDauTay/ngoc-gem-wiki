// A10 (đợt hiệu ứng 3D): quét 107 đá, kiểm "mọi hiệu ứng có điều kiện chỉ bật ở đá mà bài ghi"
// (docs/phien-ban/hieu-ung-3d-ke-hoach.md mục 1 "Đúng dữ liệu").
//
// Dùng (từ gốc repo):
//   node scripts/game/do-3d/quet-du-lieu.mts [du-lieu.json] [--chi-tiet] [--khong-chan] [--ghi moc/<ten>.json]
//   du-lieu.json mặc định .vercel/output/static/phong-kiem-dinh/du-lieu.json (bỏ qua phần so dữ liệu game nếu không có).
//
// Đáp án mẫu (doc-bai.mts) đọc thẳng thân bài, độc lập với code game. So ba lớp:
//   A. Dữ liệu game đã xuất (du-lieu.json): đa sắc, tán sắc, bao thể kim (kieuBaoThe), lớp UV theo sóng.
//   B. Hàm đọc bài mới của A1 (bang-kiem-dinh.ts, mau-da-sac.ts, ban.ts) — dò theo tên, chưa có thì ghi "chưa có".
//   C. Độ phủ: bao nhiêu đá bật mỗi hiệu ứng.
// LỖI = hiệu ứng bật ở đá mà bài KHÔNG ghi (vi phạm tiêu chí). CẢNH BÁO = bài ghi mà không bật (thiếu độ phủ) hoặc
// đáp án mẫu và code hiểu khác nhau, cần người soát. Thoát mã 1 khi có LỖI (trừ --khong-chan).
import { existsSync, readFileSync, statSync, writeFileSync, readdirSync } from 'node:fs';
import { docTatCaBai, kyVong, nhanDoiQd4, nhanDoiRong, layHang, coKim, type Bai, type KyVong } from './doc-bai.mts';

const doiSo = process.argv.slice(2);
const chiTiet = doiSo.includes('--chi-tiet');
const khongChan = doiSo.includes('--khong-chan');
const iGhi = doiSo.indexOf('--ghi');
const fileGhi = iGhi >= 0 ? doiSo[iGhi + 1] : null;
const fileDl = doiSo.find((x, i) => !x.startsWith('--') && doiSo[i - 1] !== '--ghi') ?? '.vercel/output/static/phong-kiem-dinh/du-lieu.json';

type Muc = { muc: string; slug: string; chu: string };
const loi: Muc[] = [];
const canhBao: Muc[] = [];
const chuaCo: string[] = [];
const baoLoi = (muc: string, slug: string, chu: string) => loi.push({ muc, slug, chu });
const baoCanh = (muc: string, slug: string, chu: string) => canhBao.push({ muc, slug, chu });

const bai = docTatCaBai();
const kv = new Map<string, KyVong>(bai.map((b) => [b.slug, kyVong(b)]));
const theoSlug = new Map<string, Bai>(bai.map((b) => [b.slug, b]));

/** Nạp module, trả {} nếu lỗi. */
async function nap(duong: string): Promise<Record<string, unknown>> {
  try { return await import(new URL(duong, import.meta.url).href); } catch (e) {
    chuaCo.push(`không nạp được ${duong}: ${(e as Error).message.split('\n')[0]}`);
    return {};
  }
}
const ham = (m: Record<string, unknown>, ten: string, tep: string) => {
  const f = m[ten];
  if (typeof f === 'function') return f as (...a: unknown[]) => unknown;
  chuaCo.push(`${tep}: chưa có ${ten}()`);
  return null;
};

// ---------- A. Dữ liệu game đã xuất ----------
type DaGame = {
  slug: string; tanSac?: number | null; thongSo: { heTinhThe?: string };
  kiemDinh?: Record<string, { chu?: string; lop?: string[] | null; doan?: unknown; max?: number } | string[] | null | undefined> & { baoThe?: string[] };
  [k: string]: unknown;
};
let dl: { da: DaGame[]; taoLuc?: string } | null = null;
if (existsSync(fileDl)) {
  dl = JSON.parse(readFileSync(fileDl, 'utf8'));
  const moiNhat = Math.max(...readdirSync('src/content/da').map((f) => statSync(`src/content/da/${f}`).mtimeMs));
  if (statSync(fileDl).mtimeMs < moiNhat) console.log(`Chú ý: ${fileDl} cũ hơn bài đá sửa gần nhất; chạy lại build để so đúng.`);
} else console.log(`Không có ${fileDl}: bỏ phần A (so dữ liệu game).`);

const ban = await nap('../../../src/game/ban.ts');
const kieuBaoThe = ham(ban, 'kieuBaoThe', 'ban.ts') as ((chu: string[]) => string[]) | null;

if (dl) {
  for (const d of dl.da) {
    const k = kv.get(d.slug);
    if (!k) { baoCanh('du-lieu', d.slug, 'không có bài .mdoc tương ứng'); continue; }
    const kd = d.kiemDinh ?? {};
    // Đa sắc: game cho lớp 'co' (ô lưỡng sắc hai màu) chỉ khi bài ghi có đa sắc.
    const ds = kd.daSac as { lop?: string[] | null; chu?: string } | null | undefined;
    if (ds?.lop?.includes('co') && !k.daSac) baoLoi('da-sac', d.slug, `game cho đa sắc "co" nhưng bài: "${layHang(theoSlug.get(d.slug)!, /^Đa sắc/iu) ?? '(không có hàng)'}"`);
    if (k.daSac && !ds) baoCanh('da-sac', d.slug, 'bài có đa sắc, dữ liệu game không có');
    // Tán sắc (lửa 3.2): số trong game phải là số trong bài.
    const tg = d.tanSac ?? null;
    if (tg !== null && k.tanSac === null) baoLoi('lua', d.slug, `game có tán sắc ${tg}, bài không có số`);
    else if (tg !== null && k.tanSac !== null && Math.abs(tg - k.tanSac) > 0.0015) baoCanh('lua', d.slug, `game ${tg}, đáp án mẫu ${k.tanSac}`);
    else if (tg === null && k.tanSac !== null) baoCanh('lua', d.slug, `bài có tán sắc ${k.tanSac}, game null`);
    // Bao thể kim (vệt sáng 3.3).
    if (kieuBaoThe) {
      // Cùng đoạn chữ bao thể game đã trích (phần trích là việc của A1), so nghĩa: kieuBaoThe với coKim của đáp án mẫu.
      const chuBt = (kd.baoThe ?? []).join('. ');
      const coKimCode = kieuBaoThe(kd.baoThe ?? []).includes('kim');
      const coKimMau = coKim(chuBt) || k.kim;
      if (coKimCode && !coKimMau) baoLoi('kim', d.slug, `kieuBaoThe ra 'kim' nhưng chữ bao thể không có kim/tơ/sợi/rutil (khớp nhầm "kim cương", "kim loại"…?): "${chuBt.slice(0, 140)}"`);
      if (!coKimCode && coKimMau) baoCanh('kim', d.slug, `bài có kim/tơ/sợi, kieuBaoThe không ra kim: "${chuBt.slice(0, 100)}"`);
    }
    // UV theo sóng: lớp 'phat-quang' chỉ khi bài ghi phát quang ở sóng đó (hoặc ghi chung không nói sóng).
    for (const [song, ma] of [['dai', 'phatQuangDai'], ['ngan', 'phatQuangNgan']] as const) {
      const v = kd[ma] as { lop?: string[] | null } | null | undefined;
      const lopGop = (kd.phatQuang as { lop?: string[] | null } | null | undefined)?.lop;
      // Như lopTheoSong (kiem-dinh.ts): sóng không có dữ liệu riêng chỉ mượn "trơ" của dòng gộp, không mượn "phát quang".
      const lop = v ? v.lop : (lopGop?.length === 1 && lopGop[0] === 'tro' ? lopGop : null);
      const bSong = song === 'dai' ? k.uvDai : k.uvNgan;
      const coBai = bSong === 'co' || bSong === 'ca-hai' || (!bSong && (k.uvChung === 'co' || k.uvChung === 'ca-hai'));
      if (lop?.includes('phat-quang') && !coBai) baoLoi('uv', d.slug, `game cho phát quang sóng ${song} nhưng bài không ghi (bài: dài ${k.uvDai}, ngắn ${k.uvNgan}, chung ${k.uvChung})`);
    }
  }
}

// ---------- B. Hàm đọc bài của A1 ----------
const bkd = await nap('../../../src/game/bang-kiem-dinh.ts');
const mds = await nap('../../../src/game/mau-da-sac.ts');

const fNhanDoi = ham(bkd, 'nhanDoiTuBai', 'bang-kiem-dinh.ts') as ((t: string, m?: string | null) => boolean) | null;
const fQuangTinh = ham(bkd, 'docQuangTinh', 'bang-kiem-dinh.ts') as ((t: string) => { loai: string; dau: string | null } | null) | null;
const fAdr = ham(bkd, 'docPhanCucDiThuong', 'bang-kiem-dinh.ts') as ((t: string) => unknown) | null;
const fLanQuang = ham(bkd, 'docLanQuang', 'bang-kiem-dinh.ts') as ((t: string) => { chu: string; tau: number } | null) | null;
const fMauDaSac = ham(mds, 'tachMauDaSac', 'mau-da-sac.ts') as ((c: string | null, o?: { donTruc?: boolean }) => { tuBai?: boolean; mau: { chu: string; hex: string }[]; cuong?: number | null }) | null;

const dem: Record<string, { bai: number; code: number | null }> = {};
const ghiDem = (ten: string, bai: number, code: number | null) => { dem[ten] = { bai, code }; };

// Nhân đôi (quyết định 4).
{
  const qd4 = bai.filter((b) => nhanDoiQd4(kv.get(b.slug)!)).map((b) => b.slug);
  const rong = bai.filter((b) => nhanDoiRong(kv.get(b.slug)!)).map((b) => b.slug);
  for (const s of rong.filter((x) => !qd4.includes(x))) baoCanh('nhan-doi', s, 'bài ghi "hiện đôi"/liên kết thuật ngữ nhân đôi, không đúng chữ "nhân đôi" của quyết định 4');
  let code: number | null = null;
  if (fNhanDoi) {
    code = 0;
    for (const b of bai) {
      const c = !!fNhanDoi(b.thanGoc, b.moTa);
      if (c) code++;
      if (c && !rong.includes(b.slug)) baoLoi('nhan-doi', b.slug, 'nhanDoiTuBai bật nhưng bài không có số lưỡng chiết kèm chữ nhân đôi/hiện đôi');
      if (!c && qd4.includes(b.slug)) baoCanh('nhan-doi', b.slug, 'bài có số lưỡng chiết + "nhân đôi" mà nhanDoiTuBai tắt');
    }
  }
  ghiDem('nhân đôi (qđ 4 / rộng)', qd4.length * 1000 + rong.length, code);
}

// Quang tính (quyết định 5): không đoán dấu.
{
  let code: number | null = null;
  if (fQuangTinh) {
    code = 0;
    for (const b of bai) {
      const k = kv.get(b.slug)!;
      const q = fQuangTinh(b.thanGoc);
      if (!q) continue;
      code++;
      const truc = k.quangTinh.tu === 'bai' ? k.quangTinh.truc : null;
      if (truc && q.loai !== truc) baoCanh('quang-tinh', b.slug, `code ${q.loai}, đáp án mẫu ${truc}`);
      const dauCode = q.dau === 'duong' || q.dau === '+' ? '+' : q.dau === 'am' || q.dau === '-' ? '-' : null;
      if (dauCode && !k.quangTinh.dau) baoLoi('quang-tinh', b.slug, `code có dấu ${dauCode} nhưng hàng Quang tính không ghi dấu (không đoán dấu)`);
      if (dauCode && k.quangTinh.dau && dauCode !== k.quangTinh.dau) baoCanh('quang-tinh', b.slug, `dấu code ${dauCode}, đáp án mẫu ${k.quangTinh.dau}`);
    }
  }
  ghiDem('quang tính từ bài', bai.filter((b) => kv.get(b.slug)!.quangTinh.tu === 'bai').length, code);
  ghiDem('quang tính có dấu', bai.filter((b) => kv.get(b.slug)!.quangTinh.dau).length, null);
}

// Phân cực dị thường (ADR).
{
  const coBai = bai.filter((b) => kv.get(b.slug)!.adr).map((b) => b.slug);
  let code: number | null = null;
  if (fAdr) {
    code = 0;
    // Có du-lieu.json thì chấm giá trị game thật dùng (xuat-du-lieu.ts chỉ giữ ở đá đẳng hướng), không chấm hàm thô.
    const adrDl = dl ? new Map(dl.da.map((d) => [d.slug, (d as { phanCucDiThuong?: unknown }).phanCucDiThuong ?? null])) : null;
    for (const b of bai) {
      const c = adrDl ? adrDl.get(b.slug) ?? null : fAdr(b.thanGoc);
      if (!c) continue;
      code++;
      if (!coBai.includes(b.slug)) {
        const k = kv.get(b.slug)!;
        baoLoi('adr', b.slug, k.luongTrucDiThuong
          ? `docPhanCucDiThuong bật (${JSON.stringify(c)}) ở đá dị hướng: "lưỡng trục bất thường" là hình giao thoa, không phải ADR`
          : `docPhanCucDiThuong bật (${JSON.stringify(c)}) nhưng bài không ghi đá đẳng hướng có lưỡng chiết/tắt sáng dị thường, bất thường (câu có thể nói về đá khác)`);
      }
    }
    for (const s of coBai) if (!(adrDl ? adrDl.get(s) : fAdr(theoSlug.get(s)!.thanGoc))) baoCanh('adr', s, 'bài ghi dị thường mà docPhanCucDiThuong tắt');
  }
  ghiDem('ADR', coBai.length, code);
}

// Lân quang.
{
  const coBai = bai.filter((b) => kv.get(b.slug)!.lanQuang).map((b) => b.slug);
  let code: number | null = null;
  if (fLanQuang) {
    code = 0;
    for (const b of bai) {
      const c = fLanQuang(b.thanGoc);
      if (!c) continue;
      code++;
      if (!coBai.includes(b.slug)) baoLoi('lan-quang', b.slug, `docLanQuang bật ("${c.chu}") nhưng bài không ghi lân quang dưới UV (đáp án mẫu bỏ câu tia X / do nhuộm)`);
      if (!(c.tau > 0)) baoLoi('lan-quang', b.slug, `tau = ${c.tau}`);
    }
    for (const s of coBai) if (!fLanQuang(theoSlug.get(s)!.thanGoc)) baoCanh('lan-quang', s, 'bài ghi lân quang mà docLanQuang tắt');
  }
  ghiDem('lân quang', coBai.length, code);
}

// Màu đa sắc (3.6): mọi màu ô truy được về một từ trong hàng Đa sắc của bài; báo tỉ lệ tách được ≥ 2 màu.
{
  const coBai = bai.filter((b) => kv.get(b.slug)!.daSac);
  let tach2: number | null = null;
  if (fMauDaSac) {
    tach2 = 0;
    for (const b of coBai) {
      const hang = layHang(b, /^Đa sắc/iu) ?? '';
      const k = kv.get(b.slug)!;
      const r = fMauDaSac(hang, { donTruc: k.quangTinh.truc === 'don-truc' });
      const tuBai = r.tuBai ?? r.mau.length >= 2;
      if (tuBai && r.mau.length >= 2) tach2++;
      if (!tuBai) continue;
      const thuongHang = hang.normalize('NFC').toLocaleLowerCase('vi');
      for (const m of r.mau) {
        const tu = (m.chu ?? '').normalize('NFC').toLocaleLowerCase('vi').trim();
        if (!tu || !thuongHang.includes(tu)) baoLoi('mau-da-sac', b.slug, `màu "${m.chu}" (${m.hex}) không có trong hàng Đa sắc: "${hang.slice(0, 120)}"`);
      }
      // decision.md 2026-12-06: hàng "Đa sắc" liệt kê ba màu trục = bài ghi ba màu; chỉ cảnh báo để soát.
      if (r.mau.length === 3 && !k.baMau) baoCanh('mau-da-sac', b.slug, 'ra ba màu: bài liệt kê ba màu trục, không có chữ "ba màu"');
    }
    for (const b of bai.filter((x) => !kv.get(x.slug)!.daSac)) {
      const hang = layHang(b, /^Đa sắc/iu);
      if (!hang) continue;
      const r = fMauDaSac(hang);
      if ((r.tuBai ?? false) && r.mau.length >= 2) baoLoi('mau-da-sac', b.slug, `bài ghi "${hang.slice(0, 60)}" mà tách ra ${r.mau.length} màu`);
    }
  }
  ghiDem('đa sắc (bài) / tách ≥ 2 màu', coBai.length, tach2);
  ghiDem('ba màu', bai.filter((b) => kv.get(b.slug)!.baMau).length, null);
}

ghiDem('bao thể kim', bai.filter((b) => kv.get(b.slug)!.kim).length, dl && kieuBaoThe ? dl.da.filter((d) => kieuBaoThe(d.kiemDinh?.baoThe ?? []).includes('kim')).length : null);
ghiDem('lửa (tán sắc có số)', bai.filter((b) => kv.get(b.slug)!.tanSac !== null).length, dl ? dl.da.filter((d) => d.tanSac != null).length : null);

// ---------- In ----------
console.log(`\nQuét ${bai.length} bài đá.\n\nĐộ phủ (bài ghi / code bật; "—" = code chưa có):`);
for (const [ten, { bai: b, code }] of Object.entries(dem)) {
  const chuBai = ten.startsWith('nhân đôi') ? `${Math.floor(b / 1000)} / ${b % 1000}` : String(b);
  console.log(`  ${ten.padEnd(30)} ${chuBai.padStart(9)}   ${code === null ? '—' : code}`);
}
if (chiTiet) {
  console.log('\nĐáp án mẫu từng đá (chỉ đá có ít nhất một hiệu ứng có điều kiện):');
  for (const k of kv.values()) {
    const co = [
      nhanDoiQd4(k) ? 'nhân đôi' : nhanDoiRong(k) ? 'hiện đôi' : '', k.kim ? 'kim' : '', k.daSac ? (k.baMau ? 'đa sắc 3' : 'đa sắc') : '',
      k.adr ? 'ADR' : '', k.lanQuang ? 'lân quang' : '', k.tanSac !== null ? `lửa ${k.tanSac}` : '',
      k.quangTinh.truc ? `${k.quangTinh.truc}${k.quangTinh.dau ?? ''}${k.quangTinh.tu === 'he-tinh-the' ? '(suy)' : ''}` : '',
      `UV d:${k.uvDai ?? '-'} n:${k.uvNgan ?? '-'} c:${k.uvChung ?? '-'}`,
    ].filter(Boolean);
    console.log(`  ${k.slug.padEnd(22)} ${co.join(', ')}`);
  }
}
const inDs = (ten: string, ds: Muc[]) => {
  if (!ds.length) return;
  console.log(`\n${ten} (${ds.length}):`);
  for (const m of ds) console.log(`  [${m.muc}] ${m.slug}: ${m.chu}`);
};
inDs('LỖI: hiệu ứng bật ở đá bài không ghi', loi);
inDs('CẢNH BÁO: cần soát', canhBao);
if (chuaCo.length) console.log(`\nChưa có (đợt sau sẽ có):\n  ${[...new Set(chuaCo)].join('\n  ')}`);

if (fileGhi) {
  writeFileSync(fileGhi, JSON.stringify({
    taoLuc: new Date().toISOString(), duLieu: dl ? { file: fileDl, taoLuc: dl.taoLuc } : null,
    doPhu: dem, loi, canhBao, chuaCo: [...new Set(chuaCo)], kyVong: [...kv.values()],
  }, null, 1));
  console.log(`\nĐã ghi ${fileGhi}`);
}
console.log(loi.length ? `\n${loi.length} lỗi.` : '\nKhông có hiệu ứng bật sai đá.');
process.exit(loi.length && !khongChan ? 1 : 0);

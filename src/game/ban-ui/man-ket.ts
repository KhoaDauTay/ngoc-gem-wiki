// Màn kết một mẫu và tổng kết ca trực của bàn thẩm định (P9, V15; docs/phien-ban/v15-chot.md mục 1.3).
// Khuôn: một tiêu đề (kết quả + điểm), một bảng đối chiếu (kênh đã đo × nghi vấn, ✕ ở ô đã loại), tối đa hai dòng
// chữ, một link, một nút. Không in nguồn (nguồn chỉ ở bài viết). Bảng chỉ dựng SAU khi người chơi đóng dấu: lúc này
// mới được chỉ ra kênh nào loại nghi vấn nào (luật nghi vấn mới, mục 1.2 d).
import { tao } from '../do-vui';
import { CAC_BUOC, doanPhanBiet, lopTheoSong, type DaGame, type DungCu, type MaPhepDo } from '../kiem-dinh';
import { doanViet, soViet, type GiaTriSo } from '../doc-thong-so';
import {
  GIA_DUNG_CU, TEN_KET_LUAN_NG, TEN_NGAN_NG, TEN_NOI, khopQuanSat, lyDoNguonGoc, noiChim,
  phepDoDuocDung, tenKenh, type CaBan, type KetLuanNguonGoc, type MaDungCu, type QuanSat,
} from '../ban';
import type { DongCa, KetQuaMau, TaoManKet, TaoTongKet } from './hop-dong';

const BAI_NGUON_GOC = '/chu-de/kiem-dinh-7-tong-hop-va-xu-ly/';
const SO_MAU = '/phong-kiem-dinh/so-mau/';
const thuong = (s: string) => s.toLocaleLowerCase('vi');
const hoa = (s: string) => s.charAt(0).toLocaleUpperCase('vi') + s.slice(1);
const an = (chu: string) => tao('span', { class: 'visually-hidden' }, chu);

// ---------- Bảng đối chiếu ----------
/** Một cột của bảng = một nhóm kênh (mọi cốc chất lỏng gộp thành cột "Tỷ trọng"). */
type Cot = { khoa: string; ten: string; ma: MaPhepDo[] };
const TEN_COT: Record<string, string> = {
  chietSuat: 'Chiết suất', luongChiet: 'Lưỡng chiết', tyTrong: 'Tỷ trọng', phanCuc: 'Phân cực', daSac: 'Đa sắc',
  phatQuangDai: 'UV dài', phatQuangNgan: 'UV ngắn', catKhai: 'Cát khai',
};
const khoaCot = (ma: MaPhepDo): string | null =>
  ma.startsWith('chatLong-') ? 'tyTrong' : ma in TEN_COT ? ma : null; // bao thể, dấu vết: manh mối chữ, không thành cột

function cacCot(thuTu: MaPhepDo[]): Cot[] {
  const ra = new Map<string, Cot>();
  for (const ma of thuTu) {
    const k = khoaCot(ma);
    if (!k) continue;
    const c = ra.get(k) ?? { khoa: k, ten: TEN_COT[k], ma: [] };
    if (!c.ma.includes(ma)) c.ma.push(ma);
    ra.set(k, c);
  }
  // Thứ tự cột cố định theo bảng, không theo thứ tự đo: đọc ngang dễ hơn.
  const thuTuCot = Object.keys(TEN_COT);
  return [...ra.values()].sort((a, b) => thuTuCot.indexOf(a.khoa) - thuTuCot.indexOf(b.khoa));
}

const doan = (g: GiaTriSo | null | undefined) => (g?.doan.length ? g.doan.map((d) => doanViet(d)).join('; ') : '–');
const TEN_LOP: Record<string, string> = { co: 'có', khong: 'không', tro: 'trơ', 'phat-quang': 'phát quang', ro: 'rõ', 'khong-ro': 'không rõ' };
const lop = (l: readonly string[] | null | undefined) => (!l ? '–' : l.length === 1 ? TEN_LOP[l[0]] ?? l[0] : 'tuỳ mẫu');

/** Kết quả đo trên mẫu, dạng ô bảng (ngắn, cùng chữ với sổ ghi). */
function oMau(c: Cot, qs: QuanSat, dc: DungCu): string {
  switch (c.khoa) {
    case 'chietSuat':
      if (!qs.ri) return '–';
      return 'otl' in qs.ri ? `âm (trên ${soViet(dc.khucXaKe.gioiHan)})` : soViet(qs.ri.gt, 3);
    case 'luongChiet':
      return qs.luongChiet === null ? '–' : soViet(qs.luongChiet, 3);
    case 'tyTrong':
      if (qs.tyTrong === null) return '–';
      return c.ma.map((ma) => {
        const cl = dc.chatLong.danhSach[Number(ma.slice(9))];
        return cl ? `${soViet(cl.tyTrong)}: ${TEN_NOI[noiChim(qs.tyTrong!, cl.tyTrong, dc.chatLong.dungSai)]}` : '';
      }).filter(Boolean).join(', ');
    case 'phanCuc':
      return !qs.dangHuong ? '–' : qs.dangHuong === 'dang-huong' ? 'tối suốt vòng' : 'sáng tối 4 lần';
    case 'daSac':
      return !qs.daSac ? 'tuỳ mẫu' : qs.daSac === 'co' ? 'có' : 'không thấy';
    case 'phatQuangDai':
    case 'phatQuangNgan': {
      const o = qs[c.khoa];
      return !o ? 'chưa rõ' : o === 'tro' ? 'trơ' : 'phát quang';
    }
    case 'catKhai':
      return !qs.catKhai ? '–' : qs.catKhai === 'ro' ? 'rõ' : 'không thấy';
  }
  return '–';
}

/** Giá trị trong bài của một nghi vấn, chỉ số và nhãn ngắn. */
function oBai(c: Cot, d: DaGame): string {
  const kd = d.kiemDinh;
  switch (c.khoa) {
    case 'chietSuat': return doan(d.thongSo.chietSuat);
    case 'luongChiet': return doan(kd?.luongChiet);
    case 'tyTrong': return doan(d.thongSo.tyTrong);
    case 'phanCuc': return !d.dangHuong ? '–' : d.dangHuong === 'dang-huong' ? 'đẳng hướng' : 'dị hướng';
    case 'daSac': return kd?.daSac ? lop(kd.daSac.lop) : '–';
    case 'phatQuangDai': { const v = lopTheoSong(d, 'dai'); return v ? lop(v.lop) : '–'; }
    case 'phatQuangNgan': { const v = lopTheoSong(d, 'ngan'); return v ? lop(v.lop) : '–'; }
    case 'catKhai': return kd?.catKhai ? lop(kd.catKhai.lop) : '–';
  }
  return '–';
}

const loaiO = (c: Cot, d: DaGame, qs: QuanSat, dc: DungCu) => c.ma.some((ma) => khopQuanSat(d, ma, qs, dc) === false);

/** Bảng đối chiếu: hàng Mẫu + mỗi nghi vấn một hàng; ô kênh đã loại nghi vấn có ✕ kèm chữ ẩn "loại". */
function bangDoiChieu(ca: CaBan, dc: DungCu, cot: Cot[]): HTMLElement {
  const qs = ca.quanSat;
  const dapAn = ca.dapAn;
  const coCang = cot.some((c) => c.khoa === 'phanCuc') && qs.dangHuong === 'dang-huong';
  const bang = tao('table', { class: 'mk-bang' },
    tao('caption', { class: 'visually-hidden' }, 'Đối chiếu số đo với từng nghi vấn. Dấu ✕: phép đo loại nghi vấn đó.'),
    tao('thead', {}, tao('tr', {}, tao('th', { scope: 'col' }, an('Mẫu vật hoặc nghi vấn')), ...cot.map((c) => tao('th', { scope: 'col' }, c.ten)))),
    tao('tbody', {},
      tao('tr', { class: 'mk-hang-mau' }, tao('th', { scope: 'row' }, 'Mẫu'), ...cot.map((c) => tao('td', {}, oMau(c, qs, dc)))),
      ...ca.nghiVan.map((d) => {
        const la = d.slug === dapAn.slug;
        const ten = d.ten; // không link: màn kết chỉ một link (Đọc bài) ở dòng cuối
        return tao('tr', la ? { class: 'mk-dap-an' } : {},
          tao('th', { scope: 'row' }, ten, la ? an(' (đáp án)') : ''),
          ...cot.map((c) => {
            const loai = !la && loaiO(c, d, qs, dc);
            return tao('td', loai ? { class: 'mk-loai' } : {}, oBai(c, d), loai ? tao('span', { 'aria-hidden': 'true', class: 'mk-x' }, ' ✕') : '', loai ? an(' loại') : '');
          }));
      })),
  );
  // Lời rào khoa học (van-phong-lab.md mục 3): tối suốt vòng có thể do căng nội tại.
  if (coCang) bang.append(tao('tfoot', {}, tao('tr', {}, tao('td', { colspan: String(cot.length + 1) }, 'Tối suốt vòng có thể do căng nội tại.'))));
  return tao('div', { class: 'mk-cuon', tabindex: '0', role: 'region', 'aria-label': 'Bảng đối chiếu, cuộn ngang được' }, bang);
}

/**
 * Một câu (≤ 12 chữ) chỉ khi bảng chưa tách hết: còn nghi vấn không có ✕ nào. Nêu phép đo trên bàn tách được nó.
 */
function cauPhanBiet(ca: CaBan, dc: DungCu, cot: Cot[]): string | null {
  const qs = ca.quanSat;
  const con = ca.nghiVan.filter((d) => d.slug !== ca.dapAn.slug && !cot.some((c) => loaiO(c, d, qs, dc)));
  if (!con.length) return null;
  const x = con[0];
  const ma = phepDoDuocDung(ca.hinhThuc, dc).find((m) => khopQuanSat(x, m, qs, dc) === false);
  return ma ? `${hoa(tenKenh(ma))} tách được ${x.ten}.` : null;
}

// ---------- Nguồn gốc ----------
/** Một lý do ngắn cho bước nguồn gốc (≤ 20 chữ), giữ lời rào của Kiểm định 7. */
function lyDoNgan(ca: CaBan, sai: boolean): string {
  const ng = ca.dapAnNguonGoc!;
  const qs = ca.quanSat.nguonGoc;
  const dau = sai ? `Đúng là: ${TEN_NGAN_NG[ng]}. ` : '';
  if (ng === 'tu-nhien') return `${dau}Không thấy dấu hiệu. Chưa thể nói đá chưa xử lý.`;
  if (ng === 'gui-lab') return `${dau}${qs?.biChe ? 'Chấu che cạnh đá. ' : ''}Chưa đủ căn cứ trên bàn. Gửi lab là kết luận đúng.`;
  const vet = qs?.dauVet.slice(0, 2) ?? [];
  return vet.length ? `${dau}Dấu vết: ${vet.join(', ')}.` : `${dau}Mẫu ${TEN_NGAN_NG[ng]}.`;
}

function trichBai(ca: CaBan): HTMLElement | null {
  const cau = lyDoNguonGoc(ca).slice(0, 3);
  if (!cau.length) return null;
  return tao('details', { class: 'mk-gap' }, tao('summary', {}, 'Trích bài'),
    ...cau.map((c) => tao('blockquote', {}, tao('p', {}, c), tao('footer', {}, `Bài ${ca.dapAn.ten}`))));
}

// ---------- Dụng cụ đã dùng trong ca (cho link đọc tiếp ở tổng kết) ----------
const DC_CUA = (ma: MaPhepDo): MaDungCu | null =>
  ma.startsWith('chatLong-') ? 'chat-long'
    : ma === 'chietSuat' || ma === 'luongChiet' ? 'khuc-xa-ke'
    : ma === 'phanCuc' ? 'phan-cuc'
    : ma === 'daSac' ? 'luong-sac'
    : ma.startsWith('phatQuang') ? 'uv'
    : ma === 'catKhai' || ma === 'baoThe' || ma === 'dauVet' ? 'kinh-lup'
    : null;
/** Số lần dùng từng dụng cụ trong ca trực đang chạy (ghi ở taoManKet, xoá ở taoTongKet). Mất khi tải lại trang. */
const daDung = new Map<MaDungCu, number>();

// ---------- Màn kết một mẫu ----------
export const taoManKet: TaoManKet = (k: KetQuaMau, hd) => {
  const { ca, dc } = k;
  const dapAn = ca.dapAn;
  const ten = dapAn.ten;
  if (!k.thu) for (const ma of new Set(k.thuTu.map(DC_CUA))) if (ma) daDung.set(ma, (daDung.get(ma) ?? 0) + 1);

  const diem = k.thu ? '' : k.diem > 0 ? ` +${k.diem}` : ' 0 điểm';
  const ng = k.chonNguonGoc;
  const tieuDe = k.ket === 'sai' ? `Đáp án: ${ten}.${diem}`
    : k.ket === 'sai-ng' ? `Đúng loài ${ten}, sai nguồn gốc.${diem}`
    : `Đúng: ${ten}${ng ? `, ${thuong(TEN_KET_LUAN_NG[ng])}` : ''}.${diem}`;
  const h = tao('h3', { tabindex: '-1' }, tieuDe);
  const khoi = tao('div', { class: 'pkd-ket mk' }, h);

  const coNguonGoc = ca.dapAnNguonGoc !== null && ng !== null;
  const cot = cacCot(k.thuTu);
  if (cot.length) khoi.append(bangDoiChieu(ca, dc, cot));
  const cau = cauPhanBiet(ca, dc, cot);

  if (coNguonGoc) {
    khoi.append(tao('p', {}, lyDoNgan(ca, k.ket === 'sai-ng')));
    const trich = trichBai(ca);
    if (trich) khoi.append(trich);
  } else {
    const khach = ca.khachNoi.slug === dapAn.slug ? 'Khách khai đúng.' : 'Khách khai sai.';
    khoi.append(tao('p', {}, `${k.thuTu.length} phép đo, tối thiểu ${ca.doKho}. ${khach}`));
    if (cau) khoi.append(tao('p', {}, cau));
  }

  // Đã đoán sai: một câu cách phân biệt (nguyên văn deNham), gập lại. Tối đa 3 dòng chữ: chỉ khi chưa có câu kênh
  // phân biệt (cau) và không có bước nguồn gốc (đã có lý do + Trích bài).
  const sai = coNguonGoc || cau ? undefined : k.doanSai.map((s) => ca.nghiVan.find((x) => x.slug === s)).find(Boolean);
  const pb = sai ? doanPhanBiet(dapAn, sai).find((t) => t.cachPhanBiet) : undefined;
  if (pb) {
    khoi.append(tao('details', { class: 'mk-gap' }, tao('summary', {}, 'Cách phân biệt'),
      tao('blockquote', {}, tao('p', {}, pb.cachPhanBiet!), tao('footer', {}, `Bài ${pb.cua.ten}`))));
  }

  const tiep = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, hd.hetCa ? 'Xem tổng kết' : 'Mẫu tiếp');
  tiep.addEventListener('click', () => hd.tiep());
  const doc = coNguonGoc
    ? tao('a', { href: BAI_NGUON_GOC, class: 'pkd-lien' }, 'Đọc Kiểm định 7')
    : tao('a', { href: `/da/${dapAn.slug}/`, class: 'pkd-lien' }, `Đọc bài ${ten}`);
  // Một link (Đọc bài) + nút Mẫu tiếp; Sổ mẫu nằm ở tổng kết ca trực.
  khoi.append(tao('p', { class: 'pkd-hang mk-cuoi' }, doc, tiep));
  return khoi;
};

// ---------- Tổng kết ca trực ----------
const chuNguonGoc = (d: DongCa) => {
  if (d.nguonGoc === null || d.chonNguonGoc === null) return '–';
  return d.chonNguonGoc === d.nguonGoc ? `đúng (${TEN_NGAN_NG[d.nguonGoc]})` : `sai (đúng: ${TEN_NGAN_NG[d.nguonGoc]})`;
};
const BUOC_CUA: Record<MaDungCu, number> = { 'kinh-lup': 1, 'khuc-xa-ke': 2, 'phan-cuc': 3, 'luong-sac': 3, 'chat-long': 4, uv: 5 };

/** Bài Kiểm định của dụng cụ dùng ít nhất trong ca (không có số liệu thì bài tổng quan). */
function docTiep(): HTMLElement {
  if (!daDung.size) return tao('a', { href: '/chu-de/kiem-dinh-da-quy/', class: 'pkd-lien' }, 'Đọc bài Kiểm định đá quý');
  const it = GIA_DUNG_CU.map((g) => g.ma).reduce((a, b) => ((daDung.get(b) ?? 0) < (daDung.get(a) ?? 0) ? b : a));
  const b = CAC_BUOC.find((x) => x.so === BUOC_CUA[it])!;
  return tao('a', { href: b.bai, class: 'pkd-lien' }, `Đọc Kiểm định ${b.so}: ${b.ten}`);
}

export const taoTongKet: TaoTongKet = (caTruc: DongCa[], hd) => {
  const dung = caTruc.filter((d) => d.dung).length;
  const khaiSai = caTruc.filter((d) => d.khach.slug !== d.da.slug).length;
  const batSai = caTruc.filter((d) => d.dung && d.khach.slug !== d.da.slug).length;
  const gon = caTruc.filter((d) => d.dung && d.soDo <= d.toiThieu).length;
  const h = tao('h3', { tabindex: '-1' }, 'Tổng kết ca trực');
  const so = tao('dl', { class: 'mk-so' },
    tao('div', {}, tao('dt', {}, 'Đúng'), tao('dd', {}, `${dung}/${caTruc.length}`)),
    tao('div', {}, tao('dt', {}, 'Bắt được khai sai'), tao('dd', {}, `${batSai}/${khaiSai}`)),
    tao('div', {}, tao('dt', {}, 'Giải gọn'), tao('dd', {}, `${gon} mẫu`)));
  const bang = tao('table', { class: 'mk-bang mk-tong' },
    tao('caption', { class: 'visually-hidden' }, 'Từng mẫu trong ca trực'),
    tao('thead', {}, tao('tr', {}, ...['Mẫu', 'Đá', 'Khách khai', 'Kết luận', 'Nguồn gốc', 'Đo / tối thiểu', 'Điểm'].map((t) => tao('th', { scope: 'col' }, t)))),
    tao('tbody', {}, ...caTruc.map((d, i) => tao('tr', {},
      tao('td', {}, String(i + 1)),
      tao('th', { scope: 'row' }, tao('a', { href: `/da/${d.da.slug}/` }, d.da.ten)),
      tao('td', {}, d.khach.slug === d.da.slug ? 'đúng' : `sai (${d.khach.ten})`),
      tao('td', {}, d.dungLoai ? (d.doanSai ? `đúng, sai ${d.doanSai} lần` : 'đúng') : 'trả mẫu'),
      tao('td', {}, chuNguonGoc(d)),
      tao('td', {}, `${d.soDo}/${d.toiThieu}`),
      tao('td', {}, String(d.diem))))));
  const doc = docTiep();
  daDung.clear();
  const tiep = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, 'Mở ca trực mới');
  tiep.addEventListener('click', () => hd.moi());
  return tao('div', { class: 'pkd-ket mk' }, h, so,
    tao('div', { class: 'mk-cuon', tabindex: '0', role: 'region', 'aria-label': 'Bảng tổng kết, cuộn ngang được' }, bang),
    tao('p', { class: 'pkd-hang mk-cuoi' }, doc, tao('a', { href: SO_MAU, class: 'mk-phu' }, 'Sổ mẫu'), tiep));
};

// Dựng dữ liệu game lúc build từ content collections (đi qua schema Zod).
// Chỉ lấy trường khoa học (không xuất nguồn: nguồn chỉ ghi ở bài viết, game chỉ link bài; V15). KHÔNG đưa tinNguong, chủ đề tín ngưỡng. Thân bài chỉ được đọc ở mục
// "## Nhận biết & kiểm định" (bang-kiem-dinh.ts), và chỉ các hàng/đoạn đã trích, đã che tên được đưa ra.
// Đá nào thiếu/sai số thì chỉ tắt dụng cụ đó và ghi vào canhBao; không bao giờ làm hỏng build.
import { getCollection } from 'astro:content';
import { docThongSo } from './doc-thong-so';
import {
  docBangKiemDinh, docNguonGoc, tanSacTuBai, taoCheTen, coTen, coTu, BO_BIEN_THE, DOI_CHIEU_NGUON_GOC, THEM_KHONG_PHAT_HIEN, type DacTinh,
  docQuangTinh, nhanDoiTuBai, docPhanCucDiThuong, docLanQuang, lamSach, AN_TEN, banTrongTuBai,
  doiMauTuBai, anhLabradorTuBai, quangTinhKhongApDungTuBai,
} from './bang-kiem-dinh';
import { tachMauDaSac } from './mau-da-sac';
import {
  PHIEN_BAN, CAC_BUOC, bienTheChoiDuoc, choiDuocBienThe, quangTinhCua, type BienThe, type DaGame, type DangHuong, type DuLieuGame, type ChatLong,
} from './kiem-dinh';
import { kieuBaoThe, moTaDauVet } from './ban';
import { layDiem } from '../noi-xuat-hien';
import { taoTimNuoc } from './cat-du-lieu';
import {
  quangPhoTuBai, chelseaTuBai, goc2VTuBai, docBaiCarat, docBaiThuKimCuong, thuKimCuongCua, type ThemXuongDa, type ThemXuongDungCu,
} from './doc-xuong';

// Đá tập hợp vi tinh thể hoặc đục: kính phân cực không cho kết quả tin cậy (bài Kiểm định 3: thể tập hợp
// "luôn sáng", vật đục "giữ tối mà không đẳng hướng"). Tạm liệt kê ở đây cho tới khi có trường
// thongSo.dangHuong trong Keystatic (docs/game/thiet-ke-game.md mục 5).
// #21 (decision.md 2026-12-06): thể tập hợp bán trong mà bài ghi "luôn sáng" / là thể tập hợp thấu quang tách thành
// TAP_HOP_PHAN_CUC: vẫn không dùng để loại nghi vấn (dangHuong null, vẫn nằm trong khongDung), nhưng bàn vẽ "luôn sáng"
// thay cho lời từ chối của đá đục. jasper, onyx: bài ghi đục, thêm vào nhóm đục.
export const TAP_HOP_PHAN_CUC = ['ma-nao', 'carnelian', 'chrysoprase', 'aventurine', 'ngoc-bich', 'ngoc-bich-jadeite'];
export const KHONG_DUNG_PHAN_CUC = [
  'mat-ho', 'howlite', 'ngoc-lam', // tài liệu thiết kế nêu tên
  'malachite', 'lapis-lazuli', 'jasper', 'onyx', // đục
  ...TAP_HOP_PHAN_CUC,
];

const DANG_HUONG: Record<string, DangHuong> = {
  'Lập phương': 'dang-huong', 'Vô định hình': 'dang-huong',
  'Bốn phương': 'di-huong', 'Sáu phương': 'di-huong', 'Ba phương': 'di-huong',
  'Trực thoi': 'di-huong', 'Một nghiêng': 'di-huong', 'Ba nghiêng': 'di-huong',
};

const BAI_TY_TRONG = 'kiem-dinh-4-ty-trong';
const BAI_KHUC_XA = 'kiem-dinh-2-chiet-suat-khuc-xa-ke';
const BAI_PHAN_CUC = 'kiem-dinh-3-kinh-phan-cuc-va-luong-sac';
// Bảng cho Xưởng dụng cụ (doc-xuong.ts): cân carat, bút thử kim cương.
const BAI_CARAT = 'carat-kich-thuoc-va-can-nang';
const BAI_THU_KIM_CUONG = 'may-thu-kim-cuong';

/**
 * Đọc bảng chất lỏng nặng trong mục "Cách 2" của bài tỷ trọng. Bài đổi/không có bảng → danh sách rỗng, dụng cụ tự tắt.
 * Cột "Chiết suất" (nếu bài thêm, kèm nguồn ở bài) → chietSuat; không có cột → null (quyết định 9: vẽ "minh hoạ").
 */
function docChatLong(than: string | undefined): ChatLong[] {
  if (!than) return [];
  const muc = than.split(/^## /m).find((m) => m.startsWith('Cách 2')) ?? '';
  const ds: ChatLong[] = [];
  let cotCS = -1;
  for (const dong of muc.split('\n')) {
    if (!dong.trim().startsWith('|')) continue;
    const o = dong.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
    if (/^chất lỏng$/iu.test(o[0])) {
      cotCS = o.findIndex((x) => /^chiết suất/iu.test(x));
      continue;
    }
    const m = o[1]?.match(/^(\d+(?:,\d+)?)\b/u);
    if (!m) continue;
    const cs = cotCS > 0 ? o[cotCS]?.match(/(?<![\d,])(1,\d{2,4})(?!\d)/u) : null;
    ds.push({ ten: o[0], tyTrong: Number(m[1].replace(',', '.')), chietSuat: cs ? Number(cs[1].replace(',', '.')) : null });
  }
  return ds.sort((a, b) => a.tyTrong - b.tyTrong);
}

/** Các mức chất lỏng tiếp xúc trong bài Kiểm định 2 ("Chất lỏng tiếp xúc chiết suất 1,79 hoặc 1,81"); không đọc được → []. */
function docTiepXuc(than: string | undefined): number[] {
  for (const dong of (than ?? '').split('\n')) {
    const d = lamSach(dong);
    if (!/chất lỏng tiếp xúc/iu.test(d) || !/chiết suất/iu.test(d)) continue;
    const so = [...d.matchAll(/(?<![\d,])(1,\d{2,3})(?!\d)/gu)].map((m) => Number(m[1].replace(',', '.')));
    if (so.length) return [...new Set(so)].sort((a, b) => a - b);
  }
  return [];
}

// So khớp tên trong deNham (chữ tự do) với trang đá: coTu (bang-kiem-dinh.ts) tìm ten/tenEn đứng thành từ riêng.
// Hai hằng của bước nguồn gốc (V14) đặt ở bang-kiem-dinh.ts để script kiểm trong Node đọc được; export lại ở đây.
export { DOI_CHIEU_NGUON_GOC, BO_BIEN_THE };

// Dựng một lần mỗi lượt build: du-lieu.json, bốn file cắt theo chế độ (du-lieu-[cheDo].json) và slugChoiDuoc dùng chung.
let daDung: Promise<DuLieuGame> | null = null;
export function taoDuLieuGame(): Promise<DuLieuGame> {
  // Lúc dev không nhớ: sửa bài thì lần tải sau thấy ngay.
  if (import.meta.env.DEV) return dungDuLieuGame();
  daDung ??= dungDuLieuGame();
  return daDung;
}

async function dungDuLieuGame(): Promise<DuLieuGame> {
  const [da, nhom, mo, noi, thuatNgu, chuDe] = await Promise.all([
    getCollection('da'), getCollection('nhom'), getCollection('mo'),
    getCollection('noiXuatHien'), getCollection('thuatNgu'), getCollection('chuDe'),
  ]);
  const canhBao: string[] = [];
  for (const b of CAC_BUOC) {
    const id = b.bai.split('/').at(-2);
    if (!chuDe.some((c) => c.id === id)) canhBao.push(`không thấy bài ${b.bai} (bước ${b.so}): link dụng cụ sẽ hỏng`);
  }
  // Che tên mọi loại đá và nhóm trong chữ trích từ bài, để kết quả đo không lộ đáp án.
  const dsTen = [
    ...da.flatMap((e) => [e.data.ten, e.data.tenEn ?? '', e.data.tenViet ?? '']),
    ...nhom.flatMap((n) => [n.data.ten, n.data.tenEn ?? '', n.data.tenViet ?? '']),
  ];
  const cheTen = taoCheTen(dsTen);
  /** Biến thể cùng loài: câu dấu hiệu che tên (chu), giữ nguyên văn (chuGoc, cauLab) cho sau khi kết luận đúng loài. */
  const docBienThe = (id: string, than: string | undefined, d: (typeof da)[number]['data']): BienThe[] =>
    docNguonGoc(than, d, id)
      .filter((b) => !BO_BIEN_THE[b.id])
      .map((b) => ({ ...b, dauHieu: b.dauHieu.map((x) => ({ ...x, chu: cheTen(x.chuGoc) })) }));
  const che = <L extends string>(v: DacTinh<L> | null) => (v ? { ...v, chu: cheTen(v.chu) } : null);
  const baiTyTrong = chuDe.find((c) => c.id === BAI_TY_TRONG && c.data.loai !== 'tin-nguong');
  const chatLong = docChatLong(baiTyTrong?.body);
  const tiepXuc = docTiepXuc(chuDe.find((c) => c.id === BAI_KHUC_XA)?.body);
  if (!tiepXuc.length) canhBao.push(`không đọc được chiết suất chất lỏng tiếp xúc trong /chu-de/${BAI_KHUC_XA}/: giới hạn khúc xạ kế giữ 1,81`);
  /** Tên màu trích từ bài: che tên đá ("lục ngọc lục bảo" → "lục"). */
  const cheMau = (s: string) => cheTen(s).replaceAll(AN_TEN, '').replace(/\s+/g, ' ').trim();
  const diemBanDo = await layDiem();
  // N15: nước bài đá có nhắc thì không lấy làm phương án nhiễu ở "Đá này từ đâu?".
  const timNuoc = taoTimNuoc(diemBanDo.filter((p) => p.da.length));
  if (!chatLong.length) canhBao.push(`không đọc được bảng chất lỏng nặng trong /chu-de/${BAI_TY_TRONG}/: tắt dụng cụ chất lỏng`);
  // Xưởng: bảng của bài carat và bài máy thử kim cương. Không đọc được thì Xưởng ghi "chưa có dữ liệu".
  const carat = docBaiCarat(chuDe.find((c) => c.id === BAI_CARAT)?.body);
  if (!carat.heSo.length || !carat.motCarat.length) canhBao.push(`Xưởng: không đọc được bảng hệ số / cỡ 1 carat trong /chu-de/${BAI_CARAT}/`);
  const thuKC = docBaiThuKimCuong(chuDe.find((c) => c.id === BAI_THU_KIM_CUONG)?.body);
  if (!thuKC.length) canhBao.push(`Xưởng: không đọc được bảng bút nhiệt / bút điện trong /chu-de/${BAI_THU_KIM_CUONG}/`);

  const dsDa: DaGame[] = da
    .map((e) => {
      const d = e.data;
      const t = d.thongSo;
      const thieu: string[] = [];
      const doc = (truong: 'doCung' | 'chietSuat' | 'tyTrong') => {
        const r = docThongSo(t[truong]);
        if (r.canhBao) canhBao.push(`${e.id}: ${truong} ${r.canhBao}`);
        else if (!r.giaTri && !r.coY) thieu.push(truong);
        return r.giaTri;
      };
      const doCung = doc('doCung');
      const chietSuat = doc('chietSuat');
      const tyTrong = doc('tyTrong');
      // D2: nβ chỉ khi bài điền ô "Chiết suất nβ" (có nguồn ở bài); không có thì không suy.
      const nb = docThongSo(t.chietSuatBeta);
      if (nb.canhBao) canhBao.push(`${e.id}: chietSuatBeta ${nb.canhBao}`);
      const chietSuatBeta = nb.giaTri;
      const heTinhThe = t.heTinhThe || undefined;
      // Có heTinhTheGhiChu (vô định hình hữu cơ, đá nhiều khoáng vật, chưa thống nhất…) là cố ý để trống.
      if (!heTinhThe && !t.heTinhTheGhiChu) thieu.push('heTinhThe');
      const dangHuong = heTinhThe && !KHONG_DUNG_PHAN_CUC.includes(e.id) ? DANG_HUONG[heTinhThe] ?? null : null;
      if (thieu.length) canhBao.push(`${e.id}: thiếu ${thieu.join(', ')}`);
      const bang = docBangKiemDinh(e.body);
      const kiemDinh = {
        luongChiet: bang.luongChiet,
        daSac: che(bang.daSac),
        phatQuang: che(bang.phatQuang),
        phatQuangDai: che(bang.phatQuangDai),
        phatQuangNgan: che(bang.phatQuangNgan),
        catKhai: che(bang.catKhai),
        baoThe: bang.baoThe.map(cheTen),
        baoTheGoc: bang.baoThe,
      } as NonNullable<DaGame['kiemDinh']>;
      const bienThe = docBienThe(e.id, e.body, d);
      // Đợt hiệu ứng 3D (quyết định 4, 5): quang tính, nhân đôi, phân cực dị thường, màu đa sắc, lân quang. Đều từ chữ bài.
      const quangTinh = docQuangTinh(e.body);
      const qtHe = quangTinhCua({ thongSo: { heTinhThe } as DaGame['thongSo'] });
      if (quangTinh && qtHe && quangTinh.loai !== qtHe.loai) {
        canhBao.push(`${e.id}: hàng Quang tính ghi ${quangTinh.loai} nhưng hệ tinh thể ${heTinhThe} cho ${qtHe.loai}`);
      }
      const coChuNhanDoi = nhanDoiTuBai(e.body, d.moTa);
      const nhanDoi = coChuNhanDoi && (bang.luongChiet?.max ?? 0) > 0;
      if (coChuNhanDoi && !nhanDoi) canhBao.push(`${e.id}: bài ghi nhân đôi nhưng không có số lưỡng chiết > 0: không vẽ nhân đôi`);
      const phanCucDiThuong = dangHuong === 'dang-huong' ? docPhanCucDiThuong(e.body) : null;
      const qt = quangTinhCua({ quangTinh, thongSo: { heTinhThe } as DaGame['thongSo'] });
      if (chietSuatBeta && qt?.loai !== 'luong-truc') canhBao.push(`${e.id}: có chietSuatBeta nhưng không phải đá lưỡng trục: khúc xạ kế bỏ nβ`);
      if (chietSuatBeta && chietSuat && (chietSuatBeta.min < chietSuat.min || chietSuatBeta.max > chietSuat.max)) {
        canhBao.push(`${e.id}: chietSuatBeta ${chietSuatBeta.goc} nằm ngoài khoảng chiết suất ${chietSuat.goc}`);
      }
      const mauDS = bang.daSac ? tachMauDaSac(bang.daSac.chu, { donTruc: qt?.loai === 'don-truc' }) : null;
      kiemDinh.daSacMau = mauDS && { ...mauDS, mau: mauDS.mau.map((m) => ({ ...m, chu: cheMau(m.chu), ten: cheMau(m.ten) })) };
      const lq = docLanQuang(e.body);
      kiemDinh.lanQuang = lq && { ...lq, chu: cheMau(lq.chu) };
      // Tán sắc B–G từ hàng "Tán sắc" trong bảng của bài (đã có nguồn ở bài); không có số → null, cảnh 3D đặt 0.
      const tanSac = tanSacTuBai(e.body);
      // Xưởng dụng cụ (doc-xuong.ts): bàn thẩm định không đọc các trường này. Không có = bài không ghi.
      const quangPho = quangPhoTuBai(e.body);
      const chelsea = chelseaTuBai(e.body);
      const goc2V = goc2VTuBai(e.body);
      const thuKimCuong = thuKimCuongCua([d.ten, d.tenViet, d.tenEn], thuKC);
      const themXuong: ThemXuongDa = {
        ...(quangPho ? { quangPho } : {}),
        ...(chelsea ? { chelsea } : {}),
        ...(goc2V ? { goc2V } : {}),
        ...(thuKimCuong.length ? { thuKimCuong } : {}),
      };
      const daGame = {
        slug: e.id,
        ten: d.ten,
        tenEn: d.tenEn,
        ...(d.tenViet ? { tenViet: d.tenViet } : {}),
        nhom: d.nhom ?? undefined,
        mau: d.mau,
        kieu: d.kieu,
        mauSac: d.mauSac,
        thongSo: { congThuc: t.congThuc, doCung, chietSuat, tyTrong, heTinhThe, ...(chietSuatBeta ? { chietSuatBeta } : {}) },
        ...(TAP_HOP_PHAN_CUC.includes(e.id) ? { tapHop: true } : {}),
        tanSac,
        dangHuong,
        quangTinh,
        ...((): { quangTinhKhongApDung?: string | true } => {
          const k = quangTinhKhongApDungTuBai(e.body);
          return k ? { quangTinhKhongApDung: k } : {};
        })(),
        nhanDoi,
        phanCucDiThuong,
        kiemDinh,
        ...(bienThe.length ? { nguonGoc: { bienThe } } : {}),
        choiDuoc: {
          doCung: !!doCung,
          chietSuat: !!chietSuat,
          tyTrong: !!tyTrong && chatLong.length > 0,
          phanCuc: !!dangHuong,
          luongChiet: !!kiemDinh.luongChiet,
          daSac: !!kiemDinh.daSac,
          phatQuang: !!kiemDinh.phatQuang,
          phatQuangDai: !!kiemDinh.phatQuangDai,
          phatQuangNgan: !!kiemDinh.phatQuangNgan,
          catKhai: !!kiemDinh.catKhai,
          baoThe: kiemDinh.baoThe.length > 0,
          nguonGoc: bienThe.some(choiDuocBienThe),
        },
        deNham: d.deNham.map((n) => ({ ten: n.ten, cachPhanBiet: n.cachPhanBiet, daKhop: [] as string[] })),
        xuLy: d.xuLy,
        mo: d.mo,
        noiXuatHien: noi.filter((n) => n.data.da.includes(e.id)).map((n) => n.id),
        nuocNhac: timNuoc([e.body ?? '', d.moTa ?? '', d.xuLy ?? '', ...d.deNham.map((n) => `${n.ten} ${n.cachPhanBiet ?? ''}`)].join('\n')),
      } satisfies DaGame;
      // v4 3D-Đ8: bài ghi khoảng độ trong "bán trong … đục" → cabochon 3D mép sáng, tâm đậm. Không có câu = không bật.
      const banTrong = banTrongTuBai(e.body, d.moTa);
      // v5 3D-Đ12: bài ghi ánh labrador → mảng loé một màu. 3D-Đ13: câu đổi màu theo nguồn sáng của cả loài → hai mã
      // màu (chỉ mã, không kèm câu: câu có thể lộ tên nhóm). Không có câu = không có trường.
      const anhLabrador = anhLabradorTuBai(e.body, d.moTa);
      const dm = doiMauTuBai(e.body, d.moTa);
      // Trải sau `satisfies`: DaGame (kiem-dinh.ts) chưa khai báo các trường Xưởng, banTrong, anhLabrador, doiMau.
      return {
        ...daGame, ...themXuong, ...(banTrong ? { banTrong: true as const } : {}),
        ...(anhLabrador ? { anhLabrador: true as const } : {}),
        ...(dm ? { doiMau: { ngay: dm.ngay, vang: dm.vang } } : {}),
      };
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));

  for (const d of dsDa) {
    for (const n of d.deNham) {
      n.daKhop = dsDa
        .filter((k) => k.slug !== d.slug && [k.ten, k.tenEn, k.tenViet].some((ten) => ten && coTu(n.ten, ten)))
        .map((k) => k.slug);
    }
  }
  // Bước nguồn gốc (V14): đối chiếu danh sách dự kiến, hình vẽ suy được, và tên đã che hết chưa.
  const choiNG = dsDa.filter((d) => bienTheChoiDuoc(d).length > 0).map((d) => d.slug);
  const thua = choiNG.filter((s) => !DOI_CHIEU_NGUON_GOC.includes(s));
  const thieuNG = DOI_CHIEU_NGUON_GOC.filter((s) => !choiNG.includes(s));
  if (thua.length) canhBao.push(`nguồn gốc: đá có biến thể chơi được nhưng ngoài DOI_CHIEU_NGUON_GOC: ${thua.join(', ')}`);
  if (thieuNG.length) canhBao.push(`nguồn gốc: đá trong DOI_CHIEU_NGUON_GOC không còn biến thể chơi được: ${thieuNG.join(', ')}`);
  for (const d of dsDa) {
    for (const b of d.nguonGoc?.bienThe ?? []) {
      if (choiDuocBienThe(b) && !kieuBaoThe(b.dauHieu.map((x) => x.chu), true).length) {
        canhBao.push(`${b.id}: biến thể chơi được nhưng không suy ra được hình bao thể nào`);
      }
      if (choiDuocBienThe(b) && !moTaDauVet(b.dauHieu.map((x) => x.chuGoc)).length) {
        canhBao.push(`${b.id}: biến thể chơi được nhưng không có câu tả dấu vết trung tính nào`);
      }
      for (const x of b.dauHieu) {
        const lo = coTen(x.chu, dsTen);
        if (lo) canhBao.push(`${b.id}: câu dấu hiệu còn lộ tên "${lo}" sau khi che`);
      }
    }
  }
  for (const [slug, ds] of Object.entries(THEM_KHONG_PHAT_HIEN)) {
    const d = dsDa.find((x) => x.slug === slug);
    ds.forEach((_, i) => {
      if (!d?.nguonGoc?.bienThe.some((b) => b.id === `${slug}:them:${i}`)) {
        canhBao.push(`${slug}: câu THEM_KHONG_PHAT_HIEN thứ ${i} không còn trong bài, đã bỏ`);
      }
    });
  }
  // Thông tin (không phải lỗi): số đá có số tán sắc trong bài (khảo sát V15: 44/107).
  canhBao.push(`tán sắc: ${dsDa.filter((d) => d.tanSac != null).length}/${dsDa.length} đá có số trong bài, còn lại cảnh 3D đặt 0`);
  // Thông tin đợt 3D (không phải lỗi): độ phủ các trường suy từ chữ bài.
  const dem = (f: (d: DaGame) => unknown) => dsDa.filter(f).length;
  canhBao.push(
    `hiệu ứng 3D: quang tính từ bài ${dem((d) => d.quangTinh)}/${dsDa.length}, nhân đôi ${dem((d) => d.nhanDoi)}, `
    + `phân cực dị thường ${dem((d) => d.phanCucDiThuong)}, màu đa sắc tách được ${dem((d) => d.kiemDinh?.daSacMau?.tuBai && d.kiemDinh?.daSac?.lop?.includes('co'))}/`
    + `${dem((d) => d.kiemDinh?.daSac?.lop?.includes('co'))} đá có đa sắc, lân quang ${dem((d) => d.kiemDinh?.lanQuang)}, `
    + `chất lỏng nặng có chiết suất ${chatLong.filter((c) => c.chietSuat != null).length}/${chatLong.length}, `
    + `bán trong ${dsDa.filter((d) => (d as { banTrong?: boolean }).banTrong).map((d) => d.slug).join(', ') || 'không đá nào'}, `
    + `đổi màu theo nguồn sáng ${dsDa.filter((d) => (d as { doiMau?: unknown }).doiMau).map((d) => d.slug).join(', ') || 'không đá nào'}, `
    + `ánh labrador ${dsDa.filter((d) => (d as { anhLabrador?: boolean }).anhLabrador).map((d) => d.slug).join(', ') || 'không đá nào'}`,
  );
  // Thông tin Xưởng (không phải lỗi): độ phủ các trường đọc thêm cho Xưởng dụng cụ.
  const xd = dsDa as (DaGame & ThemXuongDa)[];
  const demX = (f: (d: DaGame & ThemXuongDa) => unknown) => xd.filter(f).length;
  canhBao.push(
    `Xưởng: quang phổ ${demX((d) => d.quangPho)}/${dsDa.length} đá (có số nm ${demX((d) => d.quangPho?.hang.some((h) => h.kieu === 'co-so'))}), `
    + `Chelsea ${demX((d) => d.chelsea)}, góc 2V ${demX((d) => d.goc2V)}, bút thử kim cương ${demX((d) => d.thuKimCuong)}, `
    + `hệ số hình ${carat.heSo.length}, cỡ 1 carat ${carat.motCarat.length}`,
  );
  for (const c of canhBao) console.warn(`[phong-kiem-dinh] ${c}`);

  return {
    phienBan: PHIEN_BAN,
    taoLuc: new Date().toISOString(),
    dungCu: {
      khucXaKe: { gioiHan: tiepXuc.at(-1) ?? 1.81, bai: `/chu-de/${BAI_KHUC_XA}/`, chatLongTiepXuc: tiepXuc },

      // dungSai: luật chơi (không phải số liệu sách): đá trong khoảng ±0,01 quanh mức chất lỏng tính là lơ lửng,
      // để thạch anh 2,66 "lơ lửng trong 2,65" như bài viết mô tả.
      chatLong: { danhSach: chatLong, dungSai: 0.01, bai: `/chu-de/${BAI_TY_TRONG}/` },
      phanCuc: { khongDung: KHONG_DUNG_PHAN_CUC, tapHop: TAP_HOP_PHAN_CUC, bai: `/chu-de/${BAI_PHAN_CUC}/` },
      // Xưởng dụng cụ (DungCu trong kiem-dinh.ts chưa khai báo; trải để khỏi bị kiểm thuộc tính thừa).
      ...({
        ...(carat.heSo.length || carat.motCarat.length ? { carat: { bai: `/chu-de/${BAI_CARAT}/`, ...carat } } : {}),
        ...(thuKC.length ? { thuKimCuong: { bai: `/chu-de/${BAI_THU_KIM_CUONG}/`, hang: thuKC } } : {}),
      } satisfies ThemXuongDungCu),
    },
    da: dsDa,
    nhom: nhom.map((n) => ({ slug: n.id, ten: n.data.ten, tenEn: n.data.tenEn, ...(n.data.tenViet ? { tenViet: n.data.tenViet } : {}), congThuc: n.data.congThuc })),
    mo: mo.map((m) => ({ slug: m.id, ten: m.data.ten, tinh: m.data.tinh, viDo: m.data.viDo, kinhDo: m.data.kinhDo })),
    noiXuatHien: noi.map((n) => ({
      slug: n.id, ten: n.data.ten, quocGia: n.data.quocGia, viDo: n.data.viDo, kinhDo: n.data.kinhDo, da: n.data.da,
    })),
    // Mọi chấm của bản đồ thế giới (noiXuatHien + mỏ Việt Nam), cho chế độ "Đá này từ đâu?".
    diem: diemBanDo.map((d) => ({
      id: d.id, ten: d.ten, quocGia: d.quocGia, viDo: d.viDo, kinhDo: d.kinhDo, da: d.da, trang: d.trang,
    })),
    thuatNgu: thuatNgu.map((t) => ({ slug: t.id, ten: t.data.ten, tenEn: t.data.tenEn, dinhNghia: t.data.dinhNghia })),
    canhBao,
  };
}

// Dựng dữ liệu game lúc build từ content collections (đi qua schema Zod).
// Chỉ lấy trường khoa học (không xuất nguồn: nguồn chỉ ghi ở bài viết, game chỉ link bài; V15). KHÔNG đưa tinNguong, chủ đề tín ngưỡng. Thân bài chỉ được đọc ở mục
// "## Nhận biết & kiểm định" (bang-kiem-dinh.ts), và chỉ các hàng/đoạn đã trích, đã che tên được đưa ra.
// Đá nào thiếu/sai số thì chỉ tắt dụng cụ đó và ghi vào canhBao; không bao giờ làm hỏng build.
import { getCollection } from 'astro:content';
import { docThongSo } from './doc-thong-so';
import {
  docBangKiemDinh, docNguonGoc, tanSacTuBai, taoCheTen, coTen, coTu, BO_BIEN_THE, DOI_CHIEU_NGUON_GOC, THEM_KHONG_PHAT_HIEN, type DacTinh,
} from './bang-kiem-dinh';
import {
  PHIEN_BAN, CAC_BUOC, bienTheChoiDuoc, choiDuocBienThe, type BienThe, type DaGame, type DangHuong, type DuLieuGame, type ChatLong,
} from './kiem-dinh';
import { kieuBaoThe, moTaDauVet } from './ban';
import { layDiem } from '../noi-xuat-hien';
import { taoTimNuoc } from './cat-du-lieu';

// Đá tập hợp vi tinh thể hoặc đục: kính phân cực không cho kết quả tin cậy (bài Kiểm định 3: thể tập hợp
// "luôn sáng", vật đục "giữ tối mà không đẳng hướng"). Tạm liệt kê ở đây cho tới khi có trường
// thongSo.dangHuong trong Keystatic (docs/game/thiet-ke-game.md mục 5).
export const KHONG_DUNG_PHAN_CUC = [
  'mat-ho', 'howlite', 'ngoc-lam', // tài liệu thiết kế nêu tên
  'ma-nao', 'ngoc-bich', 'ngoc-bich-jadeite', 'malachite', 'lapis-lazuli', // thể tập hợp / đục
];

const DANG_HUONG: Record<string, DangHuong> = {
  'Lập phương': 'dang-huong', 'Vô định hình': 'dang-huong',
  'Bốn phương': 'di-huong', 'Sáu phương': 'di-huong', 'Ba phương': 'di-huong',
  'Trực thoi': 'di-huong', 'Một nghiêng': 'di-huong', 'Ba nghiêng': 'di-huong',
};

const BAI_TY_TRONG = 'kiem-dinh-4-ty-trong';
const BAI_KHUC_XA = 'kiem-dinh-2-chiet-suat-khuc-xa-ke';
const BAI_PHAN_CUC = 'kiem-dinh-3-kinh-phan-cuc-va-luong-sac';

/** Đọc bảng chất lỏng nặng trong mục "Cách 2" của bài tỷ trọng. Bài đổi/không có bảng → danh sách rỗng, dụng cụ tự tắt. */
function docChatLong(than: string | undefined): ChatLong[] {
  if (!than) return [];
  const muc = than.split(/^## /m).find((m) => m.startsWith('Cách 2')) ?? '';
  const ds: ChatLong[] = [];
  for (const dong of muc.split('\n')) {
    const m = dong.match(/^\|\s*([^|]+?)\s*\|\s*(\d+(?:,\d+)?)\b/u);
    if (m) ds.push({ ten: m[1], tyTrong: Number(m[2].replace(',', '.')) });
  }
  return ds.sort((a, b) => a.tyTrong - b.tyTrong);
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
    ...da.flatMap((e) => [e.data.ten, e.data.tenEn ?? '']),
    ...nhom.flatMap((n) => [n.data.ten, n.data.tenEn ?? '']),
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
  const diemBanDo = await layDiem();
  // N15: nước bài đá có nhắc thì không lấy làm phương án nhiễu ở "Đá này từ đâu?".
  const timNuoc = taoTimNuoc(diemBanDo.filter((p) => p.da.length));
  if (!chatLong.length) canhBao.push(`không đọc được bảng chất lỏng nặng trong /chu-de/${BAI_TY_TRONG}/: tắt dụng cụ chất lỏng`);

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
      };
      const bienThe = docBienThe(e.id, e.body, d);
      // Tán sắc B–G từ hàng "Tán sắc" trong bảng của bài (đã có nguồn ở bài); không có số → null, cảnh 3D đặt 0.
      const tanSac = tanSacTuBai(e.body);
      return {
        slug: e.id,
        ten: d.ten,
        tenEn: d.tenEn,
        nhom: d.nhom ?? undefined,
        mau: d.mau,
        kieu: d.kieu,
        mauSac: d.mauSac,
        thongSo: { congThuc: t.congThuc, doCung, chietSuat, tyTrong, heTinhThe },
        tanSac,
        dangHuong,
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
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));

  for (const d of dsDa) {
    for (const n of d.deNham) {
      n.daKhop = dsDa
        .filter((k) => k.slug !== d.slug && [k.ten, k.tenEn].some((ten) => ten && coTu(n.ten, ten)))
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
  for (const c of canhBao) console.warn(`[phong-kiem-dinh] ${c}`);

  return {
    phienBan: PHIEN_BAN,
    taoLuc: new Date().toISOString(),
    dungCu: {
      khucXaKe: { gioiHan: 1.81, bai: `/chu-de/${BAI_KHUC_XA}/` },
      // dungSai: luật chơi (không phải số liệu sách): đá trong khoảng ±0,01 quanh mức chất lỏng tính là lơ lửng,
      // để thạch anh 2,66 "lơ lửng trong 2,65" như bài viết mô tả.
      chatLong: { danhSach: chatLong, dungSai: 0.01, bai: `/chu-de/${BAI_TY_TRONG}/` },
      phanCuc: { khongDung: KHONG_DUNG_PHAN_CUC, bai: `/chu-de/${BAI_PHAN_CUC}/` },
    },
    da: dsDa,
    nhom: nhom.map((n) => ({ slug: n.id, ten: n.data.ten, tenEn: n.data.tenEn, congThuc: n.data.congThuc })),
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

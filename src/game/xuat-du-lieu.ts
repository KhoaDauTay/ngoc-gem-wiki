// Dựng dữ liệu game lúc build từ content collections (đi qua schema Zod).
// Chỉ lấy trường khoa học + tên nguồn. KHÔNG đưa tinNguong, chủ đề tín ngưỡng. Thân bài chỉ được đọc ở mục
// "## Nhận biết & kiểm định" (bang-kiem-dinh.ts), và chỉ các hàng/đoạn đã trích, đã che tên được đưa ra.
// Đá nào thiếu/sai số thì chỉ tắt dụng cụ đó và ghi vào canhBao; không bao giờ làm hỏng build.
import { getCollection } from 'astro:content';
import { docThongSo } from './doc-thong-so';
import { docBangKiemDinh, taoCheTen, type DacTinh } from './bang-kiem-dinh';
import { PHIEN_BAN, CAC_BUOC, type DaGame, type DangHuong, type DuLieuGame, type ChatLong } from './kiem-dinh';
import { layDiem } from '../noi-xuat-hien';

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

// So khớp tên trong deNham (chữ tự do) với trang đá: tìm ten/tenEn đứng thành từ riêng.
const thuong = (s: string) => s.normalize('NFC').toLocaleLowerCase('vi');
const coTu = (chu: string, tu: string) => {
  const t = thuong(tu).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}])${t}($|[^\\p{L}])`, 'u').test(thuong(chu));
};

export async function taoDuLieuGame(): Promise<DuLieuGame> {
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
  const cheTen = taoCheTen([
    ...da.flatMap((e) => [e.data.ten, e.data.tenEn ?? '']),
    ...nhom.flatMap((n) => [n.data.ten, n.data.tenEn ?? '']),
  ]);
  const che = <L extends string>(v: DacTinh<L> | null) => (v ? { ...v, chu: cheTen(v.chu) } : null);
  const baiTyTrong = chuDe.find((c) => c.id === BAI_TY_TRONG && c.data.loai !== 'tin-nguong');
  const chatLong = docChatLong(baiTyTrong?.body);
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
        catKhai: che(bang.catKhai),
        baoThe: bang.baoThe.map(cheTen),
      };
      return {
        slug: e.id,
        ten: d.ten,
        tenEn: d.tenEn,
        nhom: d.nhom ?? undefined,
        mau: d.mau,
        kieu: d.kieu,
        mauSac: d.mauSac,
        thongSo: { congThuc: t.congThuc, doCung, chietSuat, tyTrong, heTinhThe },
        dangHuong,
        kiemDinh,
        choiDuoc: {
          doCung: !!doCung,
          chietSuat: !!chietSuat,
          tyTrong: !!tyTrong && chatLong.length > 0,
          phanCuc: !!dangHuong,
          luongChiet: !!kiemDinh.luongChiet,
          daSac: !!kiemDinh.daSac,
          phatQuang: !!kiemDinh.phatQuang,
          catKhai: !!kiemDinh.catKhai,
          baoThe: kiemDinh.baoThe.length > 0,
        },
        deNham: d.deNham.map((n) => ({ ten: n.ten, cachPhanBiet: n.cachPhanBiet, daKhop: [] as string[] })),
        xuLy: d.xuLy,
        mo: d.mo,
        noiXuatHien: noi.filter((n) => n.data.da.includes(e.id)).map((n) => n.id),
        nguon: d.nguon.map((n) => ({ sach: n.sach })),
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
  for (const c of canhBao) console.warn(`[phong-kiem-dinh] ${c}`);

  return {
    phienBan: PHIEN_BAN,
    taoLuc: new Date().toISOString(),
    dungCu: {
      khucXaKe: { gioiHan: 1.81, nguon: `/chu-de/${BAI_KHUC_XA}/` },
      // dungSai: luật chơi (không phải số liệu sách): đá trong khoảng ±0,01 quanh mức chất lỏng tính là lơ lửng,
      // để thạch anh 2,66 "lơ lửng trong 2,65" như bài viết mô tả.
      chatLong: { danhSach: chatLong, dungSai: 0.01, nguon: `/chu-de/${BAI_TY_TRONG}/` },
      phanCuc: { khongDung: KHONG_DUNG_PHAN_CUC, nguon: `/chu-de/${BAI_PHAN_CUC}/` },
    },
    da: dsDa,
    nhom: nhom.map((n) => ({ slug: n.id, ten: n.data.ten, tenEn: n.data.tenEn, congThuc: n.data.congThuc })),
    mo: mo.map((m) => ({ slug: m.id, ten: m.data.ten, tinh: m.data.tinh, viDo: m.data.viDo, kinhDo: m.data.kinhDo })),
    noiXuatHien: noi.map((n) => ({
      slug: n.id, ten: n.data.ten, quocGia: n.data.quocGia, viDo: n.data.viDo, kinhDo: n.data.kinhDo, da: n.data.da,
    })),
    // Mọi chấm của bản đồ thế giới (noiXuatHien + mỏ Việt Nam), cho chế độ "Đá này từ đâu?".
    diem: (await layDiem()).map((d) => ({
      id: d.id, ten: d.ten, quocGia: d.quocGia, viDo: d.viDo, kinhDo: d.kinhDo, da: d.da, trang: d.trang,
    })),
    thuatNgu: thuatNgu.map((t) => ({ slug: t.id, ten: t.data.ten, tenEn: t.data.tenEn, dinhNghia: t.data.dinhNghia })),
    canhBao,
  };
}

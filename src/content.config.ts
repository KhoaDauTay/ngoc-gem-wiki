import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { HE_TINH_THE, MAU_SAC, LOAI_CHU_DE, KIEU_CAT, LOAI_BAI, NHOM_THUAT_NGU, KIEU_MO, NHANH_NUOI, KIEU_CANH_NUOI, DANG_NUOI, NAC_NUOI, DIEU_KIEN_NAC, VAI_GIAI_DOAN } from './lua-chon';

// Phải khớp schema trong keystatic.config.ts. Ô chọn dùng enum từ src/lua-chon.ts:
// giá trị lệch (ví dụ "Lục phương" thay vì "Sáu phương") làm build lỗi thay vì làm hỏng form soạn bài.
const enumTu = <T extends readonly { value: string }[]>(ds: T) =>
  z.enum(ds.map((d) => d.value) as [T[number]['value'], ...T[number]['value'][]]);

const nguon = z
  .array(z.object({ sach: z.string(), tacGia: z.string().optional(), trang: z.string().optional() }))
  .default([]);
const mdoc = (thuMuc: string) => glob({ pattern: '*.mdoc', base: `./src/content/${thuMuc}` });

const da = defineCollection({
  loader: mdoc('da'),
  schema: z.object({
    // Tên chính là tên quốc tế (tên khoa học / tên đá trong ngọc học); tên tiếng Việt là tên phụ, hiện dưới tên chính.
    ten: z.string(),
    tenEn: z.string().optional(),
    tenViet: z.string().optional(),
    // Tên ở chợ, tên thương mại (vd. "saphia"): vào chỉ mục tìm kiếm và dòng "Còn gọi" trên nhãn mẫu vật.
    tenKhac: z.array(z.string()).default([]),
    nhom: z.string().nullish(),
    moTa: z.string().optional(),
    mau: z.string().default('#7B8C8A'),
    kieu: enumTu(KIEU_CAT).default('tron'),
    mauSac: z.array(enumTu(MAU_SAC)).default([]),
    // Ảnh mở đầu trên nhãn mẫu vật: mã ảnh Thư viện. Để trống thì trang tự lấy ảnh inline đầu tiên trước ## đầu tiên.
    anhBia: z.string().nullish(),
    anh: z.string().nullish(),
    // Ảnh trên thẻ danh sách (LuoiDa): mã ảnh Thư viện. Để trống thì dùng ảnh mở đầu.
    anhThe: z.string().nullish(),
    thuVien: z.array(z.string()).default([]),
    thongSo: z
      .object({
        congThuc: z.string().optional(),
        doCung: z.string().optional(),
        chietSuat: z.string().optional(),
        // nβ của đá lưỡng trục (khúc xạ kế: cả hai vạch cùng dịch). Tuỳ chọn, chỉ khi sách nguồn ghi.
        chietSuatBeta: z.string().optional(),
        tyTrong: z.string().optional(),
        heTinhThe: enumTu(HE_TINH_THE).optional(),
        heTinhTheGhiChu: z.string().optional(),
        anh: z.string().optional(),
      })
      .default({}),
    mo: z.array(z.string()).default([]),
    deNham: z.array(z.object({ ten: z.string(), da: z.string().nullish(), nhom: z.string().nullish(), cachPhanBiet: z.string().optional() })).default([]),
    xuLy: z.string().optional(),
    tinNguong: z.string().optional(),
    nguon,
  }),
});

const chuDe = defineCollection({
  loader: mdoc('chu-de'),
  schema: z.object({
    ten: z.string(),
    loai: enumTu(LOAI_CHU_DE).default('khoa-hoc'),
    moTa: z.string().optional(),
    anhBia: z.string().nullish(),
    anh: z.string().nullish(),
    thuVien: z.array(z.string()).default([]),
    boAnh: z.array(z.object({ anh: z.string().nullish(), chuThich: z.string().optional() })).default([]),
    daLienQuan: z.array(z.string()).default([]),
    nguon,
  }),
});

const nhom = defineCollection({
  loader: mdoc('nhom'),
  schema: z.object({
    ten: z.string(),
    tenEn: z.string().optional(),
    tenViet: z.string().optional(),
    congThuc: z.string().optional(),
    nhomCha: z.string().nullish(),
    moTa: z.string().optional(),
    anh: z.string().nullish(),
    nguon,
  }),
});

const mo = defineCollection({
  loader: mdoc('mo'),
  schema: z.object({
    ten: z.string(),
    tinh: z.string().optional(),
    tinhNay: z.string().nullish(),
    phatHien: z.string().nullish(),
    kieuMo: z.array(enumTu(KIEU_MO)).default([]),
    viDo: z.number().nullish(),
    kinhDo: z.number().nullish(),
    moTa: z.string().optional(),
    nguon,
  }),
});

// Nơi xuất hiện trên thế giới: chấm trên bản đồ /mo/. Mỏ ở Việt Nam nằm ở collection `mo`, bản đồ tự lấy.
const noiXuatHien = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/noi-xuat-hien' }),
  schema: z.object({
    ten: z.string(),
    quocGia: z.string(),
    viDo: z.number().min(-90).max(90),
    kinhDo: z.number().min(-180).max(180),
    da: z.array(z.string()).default([]),
    moTa: z.string().optional(),
    nguon,
  }),
});

const loatBai = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/loat-bai' }),
  schema: z.object({
    ten: z.string(),
    moTa: z.string().optional(),
    bai: z.array(z.object({ discriminant: enumTu(LOAI_BAI), value: z.string() })).default([]),
  }),
});

const thuatNgu = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/thuat-ngu' }),
  // nhom: nhóm đề tài cho chip lọc ở /thuat-ngu/ (tuỳ chọn; "" = chưa xếp nhóm).
  schema: z.object({ ten: z.string(), tenEn: z.string().optional(), nhom: enumTu(NHOM_THUAT_NGU).nullish(), dinhNghia: z.string(), nguon }),
});

const thuVien = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/thu-vien' }),
  schema: z.object({
    ten: z.string(),
    anh: z.string(),
    nhom: z.string().optional(),
    loai: z.string().optional(),
    fileGoc: z.string().optional(),
    // Ghi công cho ảnh có giấy phép mở (Wikimedia Commons): bắt buộc theo giấy phép CC BY / CC BY-SA.
    tacGia: z.string().optional(),
    giayPhep: z.string().optional(),
    nguonAnh: z.string().optional(),
  }),
});

// Bàn nuôi tinh thể: mỗi file một môi trường (tự nhiên) hay phương pháp (phòng lab). Phải khớp keystatic.config.ts.
// Kết quả xét từ trên xuống, cái đầu tiên khớp mọi điều kiện thắng; không khớp cái nào thì trang báo "bài chưa ghi".
const maChat = z.string().regex(/^[a-z0-9-]+$/);
const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
const moiTruongNuoi = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/moi-truong-nuoi' }),
  schema: z.object({
    ten: z.string(),
    nhanh: enumTu(NHANH_NUOI),
    kieuCanh: enumTu(KIEU_CANH_NUOI),
    thuTu: z.number().default(0),
    // Mỏ Việt Nam liên quan: trang mỏ có link "Xem đá hình thành ở đây" (src/nuoi/loi-vao.ts).
    mo: z.array(z.string()).default([]),
    moTa: z.string().optional(),
    baiDoc: z.object({ discriminant: enumTu(LOAI_BAI), value: z.string().nullish() }).nullish(),
    giaiDoan: z
      .array(z.object({ ten: z.string(), moTa: z.string().optional(), thoiGian: z.string().optional(), vaiTro: enumTu(VAI_GIAI_DOAN).default('chuan-bi') }))
      .min(1),
    chat: z
      .array(z.object({ ma: maChat, ten: z.string(), kyHieu: z.string().optional(), mau: hex.default('#9aa5a8'), macDinh: enumTu(NAC_NUOI).default('khong') }))
      .min(1),
    ketQua: z
      .array(
        z.object({
          ten: z.string(),
          da: z.string().nullish(),
          mau: hex.default('#d9dedc'),
          dang: enumTu(DANG_NUOI).default('tam-luc-giac'),
          dieuKien: z.array(z.object({ chat: maChat, nac: enumTu(DIEU_KIEN_NAC) })).default([]),
          // Kết quả bài ghi là KHÔNG hình thành ở môi trường này (vd. hồng ngọc nhiều sắt ở đá hoa nghèo sắt): không vẽ tinh thể mọc.
          khongMoc: z.boolean().default(false),
          moiTruongKhac: z.string().nullish(),
          giaiThich: z.string(),
          dauHieu: z.array(z.string()).default([]),
          bai: z.object({ discriminant: enumTu(LOAI_BAI), value: z.string().nullish() }).nullish(),
        }),
      )
      .default([]),
    nguon,
  }),
});

// Singleton Keystatic "Trang Chủ đề": chia trang /chu-de/ thành các khu theo nhu cầu người đọc.
// Một file duy nhất src/content/trang-chu-de.yaml (id "trang-chu-de"). Phải khớp keystatic.config.ts.
const slugHoacRong = z.string().nullish();
const trangChuDe = defineCollection({
  loader: glob({ pattern: 'trang-chu-de.yaml', base: './src/content' }),
  schema: z.object({
    khu: z
      .array(
        z.object({
          ten: z.string(),
          ma: z.string().regex(/^[a-z0-9-]+$/),
          tenLoiVao: z.string().nullish(),
          danhCho: z.string().nullish(),
          moTa: z.string().nullish(),
          kieu: z.enum(['luoi', 'lo-trinh']).default('luoi'),
          loiVao: z.boolean().default(false),
          moDau: slugHoacRong,
          loat: z.array(slugHoacRong).default([]),
          baiLe: z.array(slugHoacRong).default([]),
          docThem: z.array(slugHoacRong).default([]),
          // Thẻ link thêm cuối khu (vd. Phòng kiểm định), không phải bài chủ đề.
          lienKet: z
            .array(z.object({ nhan: z.string(), duongDan: z.string(), moTa: z.string().nullish() }))
            .default([]),
        }),
      )
      .default([]),
  }),
});

// Singleton Keystatic "Trang chủ": đá trên khay, thẻ "Bắt đầu theo nhu cầu", mỏ tiêu biểu, gợi ý tìm kiếm.
// Một file src/content/trang-chu.yaml (id "trang-chu"). Phải khớp keystatic.config.ts.
const trangChu = defineCollection({
  loader: glob({ pattern: 'trang-chu.yaml', base: './src/content' }),
  schema: z.object({
    noiBat: z.array(z.string()).default([]),
    loiVao: z
      .array(
        z.object({
          ten: z.string(),
          moTa: z.string().nullish(),
          lienKet: z.array(z.object({ nhan: z.string(), duongDan: z.string() })).default([]),
        }),
      )
      .default([]),
    moTieuBieu: z.array(z.string()).default([]),
    goiYTim: z.array(z.string()).default([]),
  }),
});

export const collections = { da, chuDe, nhom, mo, noiXuatHien, loatBai, thuatNgu, thuVien, moiTruongNuoi, trangChuDe, trangChu };

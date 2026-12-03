import { createElement } from 'react';
import { config, fields, collection } from '@keystatic/core';
import { wrapper, block, mark } from '@keystatic/core/content-components';
import { KIEU_CAT, LOAI_CHU_DE, LOAI_ANH, HE_TINH_THE, MAU_SAC, LOAI_CHU_THICH, LOAI_BAI } from './src/lua-chon';

// Đổi trường ở đây thì sửa cả src/content.config.ts (Zod) và markdoc.config.mjs (khối chèn).

const nguon = fields.array(
  fields.object({
    sach: fields.text({ label: 'Tên nguồn', description: 'Sách, bài báo, trang web hoặc bài fanpage', validation: { length: { min: 1 } } }),
    tacGia: fields.text({ label: 'Tác giả' }),
    trang: fields.text({ label: 'Trang' }),
  }),
  { label: 'Nguồn', itemLabel: (p) => p.fields.sach.value || 'Nguồn mới' }
);

// Ô chọn ảnh có sẵn trong Thư viện ảnh.
const thuVien = fields.multiRelationship({
  label: 'Chọn ảnh từ thư viện',
  collection: 'thuVien',
  description: 'Gõ tên để tìm. Với trang đá, ảnh đầu tiên là ảnh chính ở cột thông số.',
});

const opts = (ds: readonly { label: string; value: string }[]) => ds.map(({ label, value }) => ({ label, value }));
const bieuTuong = (chu: string) => createElement('span', { style: { fontWeight: 700, fontSize: 12 } }, chu);

// Khối chèn trong thân bài: bấm nút "+" hoặc "/" trong trình soạn để thêm.
const khoiChen = {
  chuThich: wrapper({
    label: 'Chú thích',
    description: 'Khung nổi bật: lưu ý, mẹo hoặc cảnh báo khi mua',
    schema: { loai: fields.select({ label: 'Loại', options: opts(LOAI_CHU_THICH), defaultValue: 'luu-y' }) },
  }),
  theDa: block({
    label: 'Thẻ đá',
    description: 'Chèn thẻ tóm tắt một loại đá (màu, độ cứng, link sang trang đá)',
    schema: { da: fields.relationship({ label: 'Đá', collection: 'da', validation: { isRequired: true } }) },
  }),
  soSanh: block({
    label: 'So sánh đá',
    description: 'Bảng so sánh thông số 2–3 loại đá, tự lấy từ trang đá',
    schema: { da: fields.multiRelationship({ label: 'Các đá cần so sánh', collection: 'da' }) },
  }),
  tu: mark({
    label: 'Thuật ngữ',
    icon: bieuTuong('Tt'),
    tag: 'abbr',
    schema: { muc: fields.relationship({ label: 'Thuật ngữ', collection: 'thuatNgu', validation: { isRequired: true } }) },
  }),
};

const noiDung = (thuMuc: string) =>
  fields.markdoc({
    label: 'Nội dung bài',
    extension: 'mdoc',
    options: { image: { directory: `public/images/${thuMuc}`, publicPath: `/images/${thuMuc}/` } },
    components: khoiChen,
  });

const ten = (nhan: string, viDu: string) =>
  fields.slug({
    name: { label: nhan, validation: { isRequired: true } },
    slug: { label: 'Đường dẫn', description: `Tự sinh từ tên, ví dụ ${viDu}` },
  });

const moTa = fields.text({ label: 'Mô tả ngắn', multiline: true, description: '1–2 câu, hiện ở thẻ danh sách' });

// Trang soạn bài cho người không viết code: mở /keystatic.
export default config({
  // Mỗi lần designer bấm Lưu, Keystatic commit thẳng vào repo này; Vercel tự build lại site.
  storage: { kind: 'github', repo: 'KhoaDauTay/ngoc-gem-wiki' },
  ui: {
    brand: { name: 'Ngọc — Soạn bài' },
    navigation: {
      'Bài viết': ['da', 'chuDe', 'nhom'],
      'Bản đồ': ['noiXuatHien', 'mo'],
      'Sắp xếp': ['loatBai', 'thuatNgu'],
      'Tài nguyên': ['thuVien'],
    },
  },
  collections: {
    da: collection({
      label: 'Đá quý',
      slugField: 'ten',
      path: 'src/content/da/*',
      format: { contentField: 'noiDung' },
      entryLayout: 'content',
      columns: ['tenEn', 'nhom'],
      schema: {
        ten: ten('Tên tiếng Việt', 'thach-anh-tim'),
        tenEn: fields.text({ label: 'Tên tiếng Anh' }),
        nhom: fields.relationship({ label: 'Nhóm khoáng vật', collection: 'nhom', description: 'Để trống nếu đá là một loài riêng (ví dụ topaz)' }),
        moTa,
        mau: fields.text({
          label: 'Màu nhận diện',
          description: 'Mã màu lấy từ viên đá, ví dụ #7B4FA0',
          defaultValue: '#7B8C8A',
          validation: { pattern: { regex: /^#[0-9A-Fa-f]{6}$/, message: 'Nhập dạng #RRGGBB' } },
        }),
        kieu: fields.select({ label: 'Kiểu icon 2D', options: opts(KIEU_CAT), defaultValue: 'tron' }),
        mauSac: fields.multiselect({ label: 'Các màu thường gặp', description: 'Dùng cho bộ lọc theo màu', options: opts(MAU_SAC) }),
        anh: fields.image({ label: 'Ảnh chính (tải lên)', directory: 'public/images/da', publicPath: '/images/da/' }),
        thuVien,
        thongSo: fields.object(
          {
            congThuc: fields.text({ label: 'Công thức hoá học' }),
            doCung: fields.text({ label: 'Độ cứng Mohs', description: 'Ví dụ: 7 hoặc 6–6,5' }),
            chietSuat: fields.text({ label: 'Chiết suất (RI)', description: 'Ví dụ: 1,762–1,770' }),
            tyTrong: fields.text({ label: 'Tỷ trọng (SG)' }),
            heTinhThe: fields.select({ label: 'Hệ tinh thể', defaultValue: '', options: opts(HE_TINH_THE) }),
            anh: fields.text({ label: 'Ánh', description: 'Ví dụ: ánh thuỷ tinh' }),
          },
          { label: 'Thông số ngọc học (có nguồn)', layout: [6, 6, 4, 4, 4, 12] }
        ),
        mo: fields.multiRelationship({
          label: 'Mỏ ở Việt Nam',
          collection: 'mo',
          description: 'Nơi có đá này ở nước ngoài: thêm ở mục Bản đồ > Nơi xuất hiện trên thế giới',
        }),
        deNham: fields.array(
          fields.object({
            ten: fields.text({ label: 'Đá dễ nhầm', validation: { length: { min: 1 } } }),
            cachPhanBiet: fields.text({ label: 'Cách phân biệt', multiline: true }),
          }),
          { label: 'Dễ nhầm với', itemLabel: (p) => p.fields.ten.value || 'Đá mới' }
        ),
        xuLy: fields.text({ label: 'Xử lý & hàng giả', multiline: true, description: 'Các cách xử lý phổ biến, đá tổng hợp, hàng nhái' }),
        noiDung: noiDung('da'),
        tinNguong: fields.text({
          label: 'Tín ngưỡng & phong thủy',
          multiline: true,
          description: 'Quan niệm dân gian, mỗi ý một dòng. Hiện trong khung riêng, tách khỏi phần khoa học.',
        }),
        nguon,
      },
    }),
    chuDe: collection({
      label: 'Chủ đề',
      slugField: 'ten',
      path: 'src/content/chu-de/*',
      format: { contentField: 'noiDung' },
      entryLayout: 'content',
      columns: ['loai'],
      schema: {
        ten: ten('Tên chủ đề', 'hieu-ung-quang-hoc'),
        loai: fields.select({
          label: 'Loại chủ đề',
          description: 'Tín ngưỡng sẽ tự hiện lời lưu ý "không phải kết luận khoa học"',
          defaultValue: 'khoa-hoc',
          options: opts(LOAI_CHU_DE),
        }),
        moTa,
        anhBia: fields.relationship({ label: 'Ảnh bìa từ thư viện', description: 'Ảnh trên thẻ ở trang Chủ đề. Gõ tên để tìm.', collection: 'thuVien' }),
        anh: fields.image({ label: 'Hoặc tải ảnh bìa mới', directory: 'public/images/chu-de', publicPath: '/images/chu-de/' }),
        thuVien,
        noiDung: noiDung('chu-de'),
        boAnh: fields.array(
          fields.object({
            anh: fields.image({ label: 'Ảnh', directory: 'public/images/chu-de', publicPath: '/images/chu-de/' }),
            chuThich: fields.text({ label: 'Chú thích' }),
          }),
          { label: 'Tải thêm ảnh mới cho bài này', itemLabel: (p) => p.fields.chuThich.value || 'Ảnh' }
        ),
        daLienQuan: fields.multiRelationship({ label: 'Đá liên quan', collection: 'da' }),
        nguon,
      },
    }),
    nhom: collection({
      label: 'Nhóm khoáng vật',
      slugField: 'ten',
      path: 'src/content/nhom/*',
      format: { contentField: 'noiDung' },
      entryLayout: 'content',
      columns: ['tenEn'],
      schema: {
        ten: ten('Tên nhóm', 'corundum'),
        tenEn: fields.text({ label: 'Tên tiếng Anh' }),
        congThuc: fields.text({ label: 'Công thức chung' }),
        moTa,
        anh: fields.image({ label: 'Ảnh bìa', directory: 'public/images/nhom', publicPath: '/images/nhom/' }),
        noiDung: noiDung('nhom'),
        nguon,
      },
    }),
    mo: collection({
      label: 'Mỏ đá Việt Nam (có trang riêng)',
      slugField: 'ten',
      path: 'src/content/mo/*',
      format: { contentField: 'noiDung' },
      entryLayout: 'content',
      columns: ['tinh'],
      schema: {
        ten: ten('Tên vùng mỏ', 'luc-yen'),
        tinh: fields.text({ label: 'Tỉnh' }),
        viDo: fields.number({ label: 'Vĩ độ', description: 'Để đặt điểm trên bản đồ, ví dụ 22.1', step: 0.01 }),
        kinhDo: fields.number({ label: 'Kinh độ', description: 'Ví dụ 104.77', step: 0.01 }),
        moTa,
        noiDung: noiDung('mo'),
        nguon,
      },
    }),
    noiXuatHien: collection({
      label: 'Nơi xuất hiện trên thế giới',
      slugField: 'ten',
      path: 'src/content/noi-xuat-hien/*',
      columns: ['quocGia'],
      schema: {
        ten: ten('Tên nơi (mỏ, vùng)', 'mogok'),
        quocGia: fields.text({
          label: 'Quốc gia',
          description: 'Dùng để gom nhóm ở trang Mỏ, nên gõ đúng y như các nơi khác cùng nước, ví dụ "Hoa Kỳ", "Úc", "Việt Nam"',
          validation: { length: { min: 1 } },
        }),
        viDo: fields.number({
          label: 'Vĩ độ',
          description: 'Số thập phân, Bắc dương, Nam âm. Ví dụ Mogok 22.92, Montepuez -13.1. Chỉ cần gần đúng.',
          step: 0.01,
          validation: { isRequired: true, min: -90, max: 90 },
        }),
        kinhDo: fields.number({
          label: 'Kinh độ',
          description: 'Đông dương, Tây âm. Ví dụ Mogok 96.51, Muzo (Colombia) -74.1.',
          step: 0.01,
          validation: { isRequired: true, min: -180, max: 180 },
        }),
        da: fields.multiRelationship({ label: 'Đá có ở đây', collection: 'da' }),
        moTa: fields.text({ label: 'Mô tả ngắn', multiline: true, description: '1–2 câu, có nguồn bên dưới' }),
        nguon,
      },
    }),
    loatBai: collection({
      label: 'Loạt bài',
      slugField: 'ten',
      path: 'src/content/loat-bai/*',
      columns: ['moTa'],
      schema: {
        ten: ten('Tên loạt bài', 'hieu-ung-quang-hoc'),
        moTa: fields.text({ label: 'Mô tả ngắn', multiline: true }),
        bai: fields.array(
          fields.conditional(fields.select({ label: 'Loại bài', options: opts(LOAI_BAI), defaultValue: 'chuDe' }), {
            da: fields.relationship({ label: 'Đá', collection: 'da' }),
            chuDe: fields.relationship({ label: 'Chủ đề', collection: 'chuDe' }),
            nhom: fields.relationship({ label: 'Nhóm khoáng vật', collection: 'nhom' }),
          }),
          {
            label: 'Các bài theo thứ tự',
            description: 'Kéo để đổi thứ tự. Trang bài tự hiện mục "Trong loạt bài" và nút bài trước / sau.',
            itemLabel: (p) => `${LOAI_BAI.find((l) => l.value === p.discriminant)?.label ?? p.discriminant}: ${p.value.value ?? '…'}`,
          }
        ),
      },
    }),
    thuatNgu: collection({
      label: 'Thuật ngữ',
      slugField: 'ten',
      path: 'src/content/thuat-ngu/*',
      columns: ['tenEn'],
      schema: {
        ten: ten('Thuật ngữ', 'chiet-suat'),
        tenEn: fields.text({ label: 'Tiếng Anh' }),
        dinhNghia: fields.text({ label: 'Định nghĩa', multiline: true, validation: { length: { min: 1 } } }),
        nguon,
      },
    }),
    thuVien: collection({
      label: 'Thư viện ảnh',
      slugField: 'ten',
      path: 'src/content/thu-vien/*',
      columns: ['nhom', 'loai'],
      schema: {
        ten: fields.slug({
          name: { label: 'Tên ảnh', validation: { isRequired: true }, description: 'Đặt tên dễ tìm, ví dụ "Luân xa – số 4 Tim"' },
          slug: { label: 'Mã ảnh' },
        }),
        anh: fields.image({
          label: 'Ảnh',
          directory: 'public/images/thu-vien',
          publicPath: '/images/thu-vien/',
          validation: { isRequired: true },
        }),
        nhom: fields.text({ label: 'Đá / chủ đề', description: 'Ví dụ: Thạch anh tím, Luân xa, Hiệu ứng quang học' }),
        loai: fields.select({ label: 'Loại ảnh', options: opts(LOAI_ANH), defaultValue: 'the-thong-tin' }),
        fileGoc: fields.text({ label: 'Tên file gốc', description: 'Chỉ để tra cứu, không cần sửa' }),
      },
    }),
  },
});

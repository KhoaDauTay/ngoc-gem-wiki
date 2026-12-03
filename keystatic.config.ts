import { config, fields, collection } from '@keystatic/core';
import { KIEU_CAT, LOAI_CHU_DE, LOAI_ANH } from './src/lua-chon';

const nguon = fields.array(
  fields.object({
    sach: fields.text({ label: 'Tên sách', validation: { length: { min: 1 } } }),
    tacGia: fields.text({ label: 'Tác giả' }),
    trang: fields.text({ label: 'Trang' }),
  }),
  { label: 'Nguồn sách', itemLabel: (p) => p.fields.sach.value || 'Sách mới' }
);

// Ô chọn ảnh có sẵn trong Thư viện ảnh (dùng cho bài đá và chủ đề).
const thuVien = fields.multiRelationship({
  label: 'Chọn ảnh từ thư viện',
  collection: 'thuVien',
  description: 'Gõ tên để tìm. Ảnh mới: thêm ở mục "Thư viện ảnh" để dùng lại nhiều bài, hoặc tải lên trực tiếp ở ô ảnh của bài.',
});

// Trang soạn bài cho người không viết code: mở /keystatic khi chạy `npm run dev`.
export default config({
  // Mỗi lần designer bấm Lưu, Keystatic commit thẳng vào repo này; Vercel tự build lại site.
  storage: { kind: 'github', repo: 'KhoaDauTay/ngoc-gem-wiki' },
  ui: { brand: { name: 'Ngọc — Soạn bài' } },
  collections: {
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
        loai: fields.select({ label: 'Loại ảnh', options: LOAI_ANH, defaultValue: 'the-thong-tin' }),
        fileGoc: fields.text({ label: 'Tên file gốc', description: 'Chỉ để tra cứu, không cần sửa' }),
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
        ten: fields.slug({
          name: { label: 'Tên chủ đề', validation: { isRequired: true } },
          slug: { label: 'Đường dẫn', description: 'Tự sinh từ tên, ví dụ hieu-ung-quang-hoc' },
        }),
        loai: fields.select({
          label: 'Loại chủ đề',
          description: 'Tín ngưỡng sẽ tự hiện lời lưu ý "không phải kết luận khoa học"',
          defaultValue: 'khoa-hoc',
          options: LOAI_CHU_DE,
        }),
        moTa: fields.text({ label: 'Mô tả ngắn', multiline: true, description: '1–2 câu, hiện ở thẻ danh sách' }),
        anh: fields.image({ label: 'Ảnh bìa', directory: 'public/images/chu-de', publicPath: '/images/chu-de/' }),
        thuVien,
        noiDung: fields.markdoc({
          label: 'Nội dung bài',
          extension: 'mdoc',
          options: { image: { directory: 'public/images/chu-de', publicPath: '/images/chu-de/' } },
        }),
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
    da: collection({
      label: 'Đá quý',
      slugField: 'ten',
      path: 'src/content/da/*',
      format: { contentField: 'noiDung' },
      entryLayout: 'content',
      columns: ['tenEn', 'nhom'],
      schema: {
        ten: fields.slug({
          name: { label: 'Tên tiếng Việt', validation: { isRequired: true } },
          slug: { label: 'Đường dẫn', description: 'Tự sinh từ tên, ví dụ thach-anh-tim' },
        }),
        tenEn: fields.text({ label: 'Tên tiếng Anh' }),
        nhom: fields.text({ label: 'Họ khoáng vật', description: 'Ví dụ: Thạch anh, Corundum, Beryl' }),
        moTa: fields.text({ label: 'Mô tả ngắn', multiline: true, description: '1–2 câu, hiện ở thẻ danh sách' }),
        mau: fields.text({
          label: 'Màu nhận diện',
          description: 'Mã màu lấy từ viên đá, ví dụ #7B4FA0',
          defaultValue: '#7B8C8A',
          validation: { pattern: { regex: /^#[0-9A-Fa-f]{6}$/, message: 'Nhập dạng #RRGGBB' } },
        }),
        kieu: fields.select({ label: 'Kiểu icon 2D', options: KIEU_CAT, defaultValue: 'tron' }),
        anh: fields.image({ label: 'Ảnh chính (tải lên)', directory: 'public/images/da', publicPath: '/images/da/' }),
        thuVien,
        thongSo: fields.object(
          {
            congThuc: fields.text({ label: 'Công thức hoá học' }),
            doCung: fields.text({ label: 'Độ cứng Mohs', description: 'Ví dụ: 7 hoặc 6–6,5' }),
            chietSuat: fields.text({ label: 'Chiết suất (RI)' }),
            tyTrong: fields.text({ label: 'Tỷ trọng (SG)' }),
            heTinhThe: fields.select({
              label: 'Hệ tinh thể',
              defaultValue: '',
              options: [
                { label: '— Chưa rõ —', value: '' },
                { label: 'Lập phương', value: 'Lập phương' },
                { label: 'Bốn phương', value: 'Bốn phương' },
                { label: 'Sáu phương', value: 'Sáu phương' },
                { label: 'Ba phương', value: 'Ba phương' },
                { label: 'Trực thoi', value: 'Trực thoi' },
                { label: 'Một nghiêng', value: 'Một nghiêng' },
                { label: 'Ba nghiêng', value: 'Ba nghiêng' },
                { label: 'Vô định hình', value: 'Vô định hình' },
              ],
            }),
            anh: fields.text({ label: 'Ánh', description: 'Ví dụ: ánh thuỷ tinh' }),
          },
          { label: 'Thông số ngọc học (lấy từ sách)', layout: [6, 6, 4, 4, 4, 12] }
        ),
        noiDung: fields.markdoc({
          label: 'Nội dung bài',
          extension: 'mdoc',
          options: { image: { directory: 'public/images/da', publicPath: '/images/da/' } },
        }),
        tinNguong: fields.text({
          label: 'Tín ngưỡng & phong thủy',
          multiline: true,
          description: 'Quan niệm dân gian (mệnh, luân xa…). Hiện trong khung riêng, tách khỏi phần khoa học.',
        }),
        nguon,
      },
    }),
  },
});

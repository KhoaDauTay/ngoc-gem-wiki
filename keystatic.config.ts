import { createElement } from 'react';
import { config, fields, collection, singleton } from '@keystatic/core';
import { wrapper, block, mark } from '@keystatic/core/content-components';
import { DANH_MUC as XUONG } from './src/xuong/hop-dong';
import { KIEU_CAT, LOAI_CHU_DE, LOAI_ANH, HE_TINH_THE, MAU_SAC, LOAI_CHU_THICH, LOAI_BAI, NHOM_THUAT_NGU, KIEU_MO, NHANH_NUOI, KIEU_CANH_NUOI, DANG_NUOI, NAC_NUOI, DIEU_KIEN_NAC, VAI_GIAI_DOAN } from './src/lua-chon';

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
// Dụng cụ Xưởng chọn được trong khối "Thử dụng cụ": bỏ dụng cụ còn "Sắp có".
const DUNG_CU_XUONG = XUONG.filter((t) => !t.sapCo).map((t) => ({ label: t.ten, value: t.ma }));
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
  thuDungCu: block({
    label: 'Thử dụng cụ',
    description: 'Nút mở một dụng cụ trong Xưởng, đặt sẵn đá (vd. "Thử kính lúp với sapphire")',
    schema: {
      ma: fields.select({ label: 'Dụng cụ', options: opts(DUNG_CU_XUONG), defaultValue: 'kinh-lup' }),
      da: fields.relationship({ label: 'Đá', collection: 'da', description: 'Bỏ trống thì mở dụng cụ với đá mặc định' }),
    },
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

const BAI_DOC_NUOI = (nhan: string) =>
  fields.conditional(fields.select({ label: nhan, options: opts(LOAI_BAI), defaultValue: 'chuDe' }), {
            da: fields.relationship({ label: 'Đá', collection: 'da' }),
            chuDe: fields.relationship({ label: 'Chủ đề', collection: 'chuDe' }),
            nhom: fields.relationship({ label: 'Nhóm khoáng vật', collection: 'nhom' }),
          });

// Trang soạn bài cho người không viết code: mở /keystatic.
export default config({
  // Mỗi lần designer bấm Lưu, Keystatic commit thẳng vào repo này; Vercel tự build lại site.
  storage: { kind: 'github', repo: 'KhoaDauTay/ngoc-gem-wiki' },
  ui: {
    brand: { name: 'Ngọc — Soạn bài' },
    navigation: {
      'Bài viết': ['da', 'chuDe', 'nhom'],
      'Bản đồ': ['noiXuatHien', 'mo'],
      'Sắp xếp': ['trangChu', 'trangChuDe', 'loatBai', 'thuatNgu'],
      'Tài nguyên': ['thuVien'],
      'Phòng kiểm định': ['moiTruongNuoi'],
    },
  },
  // Trang /chu-de/: các khu theo nhu cầu người đọc. Đổi trường ở đây thì sửa cả trangChuDe trong src/content.config.ts.
  singletons: {
    // Trang chủ (/). Đổi trường ở đây thì sửa cả trangChu trong src/content.config.ts.
    trangChu: singleton({
      label: 'Trang chủ',
      path: 'src/content/trang-chu',
      format: 'yaml',
      schema: {
        noiBat: fields.multiRelationship({
          label: 'Đá nổi bật',
          collection: 'da',
          description: 'Các đá trong thư mục "Nổi bật" của kho (trang chủ và trang Đá quý). Không chọn viên nào thì thư mục này ẩn.',
        }),
        loiVao: fields.array(
          fields.object({
            ten: fields.text({ label: 'Tên thẻ', description: 'Ví dụ: Mua trang sức', validation: { length: { min: 1 } } }),
            moTa: fields.text({ label: 'Mô tả một câu' }),
            lienKet: fields.array(
              fields.object({
                nhan: fields.text({ label: 'Chữ của link', validation: { length: { min: 1 } } }),
                duongDan: fields.text({ label: 'Đường dẫn', description: 'Ví dụ: /chu-de/mua-da-quy-an-toan/', validation: { length: { min: 1 } } }),
              }),
              { label: 'Các link (3–4 dòng)', itemLabel: (p) => p.fields.nhan.value || 'Link mới' }
            ),
          }),
          {
            label: 'Bắt đầu theo nhu cầu',
            description: 'Các thẻ ngay dưới khay đá. Nên giữ 3 thẻ.',
            itemLabel: (p) => p.fields.ten.value || 'Thẻ mới',
          }
        ),
        moTieuBieu: fields.multiRelationship({
          label: 'Mỏ Việt Nam tiêu biểu',
          collection: 'mo',
          description: 'Hiện ở khối "Mỏ đá quý", nên chọn 3 mỏ.',
        }),
        goiYTim: fields.array(fields.text({ label: 'Từ khoá' }), {
          label: 'Gợi ý ở trang Tìm kiếm',
          description: 'Hiện thành dòng "Thử tìm" khi ô tìm còn trống. Nên để 6 từ khoá.',
          itemLabel: (p) => p.value || 'Từ khoá mới',
        }),
      },
    }),
    trangChuDe: singleton({
      label: 'Trang Chủ đề',
      path: 'src/content/trang-chu-de',
      format: 'yaml',
      schema: {
        khu: fields.array(
          fields.object({
            ten: fields.text({ label: 'Tên khu', description: 'Ví dụ: Học kiểm định', validation: { length: { min: 1 } } }),
            ma: fields.text({
              label: 'Mã neo (không đổi sau khi đăng)',
              description: 'Chữ thường không dấu, số và gạch ngang, ví dụ kiem-dinh. Dùng cho đường dẫn /chu-de/#kiem-dinh, trang chủ và đường dẫn vị trí trên trang bài.',
              validation: { length: { min: 1 }, pattern: { regex: /^[a-z0-9-]+$/, message: 'Chỉ dùng chữ thường không dấu, số và gạch ngang' } },
            }),
            tenLoiVao: fields.text({ label: 'Tên trên thẻ lối vào (tuỳ chọn)', description: 'Tên ngắn ở hàng thẻ đầu trang, ví dụ "Sắp mua đá". Bỏ trống thì dùng tên khu.' }),
            danhCho: fields.text({ label: 'Dành cho ai', description: 'Ví dụ: Dành cho người học ngọc học, muốn tự soi và đo đá' }),
            moTa: fields.text({ label: 'Mô tả ngắn', multiline: true, description: '1 câu, hiện dưới tên khu và trên thẻ lối vào' }),
            kieu: fields.select({
              label: 'Cách hiện',
              options: [
                { label: 'Lưới bài', value: 'luoi' },
                { label: 'Lộ trình (mỗi loạt bài là một chặng, có thanh lộ trình trên từng bài)', value: 'lo-trinh' },
              ],
              defaultValue: 'luoi',
            }),
            loiVao: fields.checkbox({ label: 'Hiện ở hàng lối vào đầu trang', defaultValue: false }),
            moDau: fields.relationship({ label: 'Bài mở đầu (tuỳ chọn)', collection: 'chuDe', description: 'Hiện thành thẻ lớn ở đầu khu' }),
            loat: fields.array(fields.relationship({ label: 'Loạt bài', collection: 'loatBai' }), {
              label: 'Các loạt bài, theo thứ tự',
              description: 'Kéo để đổi thứ tự. Với kiểu Lộ trình, loạt thứ nhất là Chặng 1, loạt thứ hai là Chặng 2…',
              itemLabel: (p) => p.value ?? 'Chọn loạt bài',
            }),
            baiLe: fields.array(fields.relationship({ label: 'Bài', collection: 'chuDe' }), {
              label: 'Bài lẻ (cuối khu)',
              description: 'Bài không thuộc loạt nào. Với kiểu Lộ trình, các bài này hiện dưới nhãn "Học tiếp".',
              itemLabel: (p) => p.value ?? 'Chọn bài',
            }),
            docThem: fields.array(fields.relationship({ label: 'Bài', collection: 'chuDe' }), {
              label: 'Đọc thêm ở khu khác',
              description: 'Chỉ hiện thành một dòng chữ có link, không lặp thẻ bài.',
              itemLabel: (p) => p.value ?? 'Chọn bài',
            }),
            lienKet: fields.array(
              fields.object({
                nhan: fields.text({ label: 'Tên hiện trên thẻ', description: 'Ví dụ: Phòng kiểm định', validation: { length: { min: 1 } } }),
                duongDan: fields.text({ label: 'Đường dẫn', description: 'Ví dụ: /phong-kiem-dinh/', validation: { length: { min: 1 } } }),
                moTa: fields.text({ label: 'Mô tả một câu' }),
              }),
              {
                label: 'Thẻ link thêm (cuối khu)',
                description: 'Link tới trang không phải bài chủ đề, ví dụ trò chơi Phòng kiểm định. Hiện thành thẻ nền tối nhỏ cuối khu.',
                itemLabel: (p) => p.fields.nhan.value || 'Link mới',
              }
            ),
          }),
          {
            label: 'Các khu trên trang Chủ đề',
            description: 'Kéo để đổi thứ tự khu. Bài hay loạt bài chưa được xếp vào khu nào sẽ tự hiện ở khu "Khác" cuối trang.',
            itemLabel: (p) => p.fields.ten.value || 'Khu mới',
          }
        ),
      },
    }),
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
        ten: ten('Tên chính (tên quốc tế, vd. Ruby, Amethyst)', 'thach-anh-tim'),
        tenEn: fields.text({ label: 'Tên tiếng Anh', description: 'Để trống hoặc giống tên chính nếu không khác' }),
        tenViet: fields.text({ label: 'Tên tiếng Việt (tên phụ)', description: 'Hiện dưới tên chính, vd. Hồng ngọc' }),
        tenKhac: fields.array(fields.text({ label: 'Tên' }), {
          label: 'Tên gọi khác / tên ở chợ',
          description: 'Tên người mua hay gõ khi tìm, ví dụ "saphia". Chỉ ghi tên có trong bài fanpage hoặc nguồn của bài. Hiện thành dòng "Còn gọi" dưới tên phụ',
          itemLabel: (p) => p.value || 'Tên mới',
        }),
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
        anhBia: fields.relationship({
          label: 'Ảnh mở đầu từ thư viện',
          description: 'Ảnh lớn trên nhãn ở đầu trang. Gõ tên để tìm. Để trống thì trang tự lấy ảnh đầu tiên trong bài (ảnh nằm trước tiêu đề đầu tiên); bài không có ảnh thì hiện icon.',
          collection: 'thuVien',
        }),
        anh: fields.image({ label: 'Hoặc tải ảnh mở đầu mới', directory: 'public/images/da', publicPath: '/images/da/' }),
        anhThe: fields.relationship({
          label: 'Ảnh trên thẻ danh sách (tuỳ chọn)',
          description: 'Để trống thì dùng ảnh mở đầu. Chọn khi ảnh mở đầu bị cắt mất viên đá trên thẻ',
          collection: 'thuVien',
        }),
        thuVien,
        thongSo: fields.object(
          {
            congThuc: fields.text({ label: 'Công thức hoá học' }),
            doCung: fields.text({ label: 'Độ cứng Mohs', description: 'Ví dụ: 7 hoặc 6–6,5' }),
            chietSuat: fields.text({ label: 'Chiết suất (RI)', description: 'Ví dụ: 1,762–1,770' }),
            tyTrong: fields.text({ label: 'Tỷ trọng (SG)' }),
            heTinhThe: fields.select({ label: 'Hệ tinh thể', defaultValue: '', options: opts(HE_TINH_THE) }),
            heTinhTheGhiChu: fields.text({
              label: 'Ghi chú hệ tinh thể (khi không có một hệ duy nhất)',
              description: 'Chỉ điền khi để trống ô Hệ tinh thể, ví dụ đá gồm nhiều khoáng vật hay vật liệu hữu cơ',
            }),
            anh: fields.text({ label: 'Ánh', description: 'Ví dụ: ánh thuỷ tinh' }),
            chietSuatBeta: fields.text({
              label: 'Chiết suất nβ (chỉ đá lưỡng trục, tuỳ chọn)',
              description: 'Chiết suất trung gian nβ, viết như ô Chiết suất (một số hoặc một khoảng). Chỉ điền khi sách nguồn ghi rõ nβ và nguồn đã có trong danh sách nguồn cuối bài; không có thì để trống',
            }),
          },
          { label: 'Thông số ngọc học (có nguồn)', layout: [6, 6, 4, 4, 4, 12, 12, 12] }
        ),
        mo: fields.multiRelationship({
          label: 'Mỏ ở Việt Nam',
          collection: 'mo',
          description: 'Nơi có đá này ở nước ngoài: thêm ở mục Bản đồ > Nơi xuất hiện trên thế giới',
        }),
        deNham: fields.array(
          fields.object({
            ten: fields.text({ label: 'Đá dễ nhầm', validation: { length: { min: 1 } } }),
            da: fields.relationship({
              label: 'Trang đá (tuỳ chọn)',
              collection: 'da',
              description: 'Chọn để tên thành link và có nút So sánh. Để trống thì trang tự khớp theo tên.',
            }),
            nhom: fields.relationship({
              label: 'Nhóm khoáng vật (tuỳ chọn)',
              collection: 'nhom',
              description: 'Khi đá dễ nhầm là cả một nhóm, vd. thạch anh không màu',
            }),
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
        ten: ten('Tên nhóm (tên khoa học)', 'corundum'),
        tenEn: fields.text({ label: 'Tên tiếng Anh' }),
        tenViet: fields.text({ label: 'Tên tiếng Việt (tên phụ)' }),
        congThuc: fields.text({ label: 'Công thức chung' }),
        nhomCha: fields.relationship({ label: 'Thuộc nhóm lớn hơn', collection: 'nhom', description: 'Để trống nếu nhóm không nằm trong nhóm nào khác (ví dụ spodumene thuộc pyroxen)' }),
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
        tinh: fields.text({ label: 'Tỉnh', description: 'Tên tỉnh như trong nguồn' }),
        tinhNay: fields.text({ label: 'Tỉnh sau sáp nhập 2025', description: 'Để trống nếu tên tỉnh không đổi' }),
        phatHien: fields.text({ label: 'Năm phát hiện (theo nguồn)', description: 'Ví dụ "1987", "cuối năm 1990". Để trống nếu nguồn không ghi năm' }),
        kieuMo: fields.multiselect({ label: 'Kiểu mỏ', description: 'Đá chứa hoặc dạng tích tụ, chọn được nhiều', options: opts(KIEU_MO) }),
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
    // Bàn nuôi tinh thể (/phong-kiem-dinh/nuoi-tinh-the/). Đổi trường thì sửa cả moiTruongNuoi trong src/content.config.ts.
    moiTruongNuoi: collection({
      label: 'Bàn nuôi tinh thể',
      slugField: 'ten',
      path: 'src/content/moi-truong-nuoi/*',
      columns: ['nhanh'],
      schema: {
        ten: ten('Tên môi trường hay phương pháp', 'da-hoa-luc-yen'),
        nhanh: fields.select({ label: 'Nhánh', options: opts(NHANH_NUOI), defaultValue: 'tu-nhien' }),
        kieuCanh: fields.select({
          label: 'Kiểu cảnh',
          description: 'Cảnh vẽ trên bàn. Chỉ chọn kiểu đã có; kiểu mới cần lập trình thêm.',
          options: opts(KIEU_CANH_NUOI),
          defaultValue: 'da-hoa',
        }),
        thuTu: fields.integer({ label: 'Thứ tự trong nhánh', defaultValue: 0 }),
        // Kiểu như trường mo của đá (multiRelationship: danh sách slug, không có ô trống).
        mo: fields.multiRelationship({
          label: 'Mỏ Việt Nam liên quan',
          collection: 'mo',
          description: 'Trang mỏ được chọn sẽ có link "Xem đá hình thành ở đây" mở môi trường này. Để trống nếu không gắn với mỏ nào.',
        }),
        moTa: fields.text({ label: 'Mô tả ngắn', multiline: true, description: '1 câu, hiện trên thẻ chọn' }),
        baiDoc: BAI_DOC_NUOI('Bài đọc chính'),
        giaiDoan: fields.array(
          fields.object({
            ten: fields.text({ label: 'Tên giai đoạn', validation: { length: { min: 1 } } }),
            moTa: fields.text({ label: 'Chuyện gì xảy ra', multiline: true, description: '1–2 câu, chỉ ý đã có trong bài' }),
            thoiGian: fields.text({ label: 'Thời gian', description: 'Chỉ ghi khi bài có, ví dụ "kỷ Cambri" hay "620–670 °C". Để trống nếu không.' }),
            vaiTro: fields.select({ label: 'Vai trò', description: 'Cảnh vẽ theo vai trò. Cần ít nhất một giai đoạn "Tinh thể mọc".', options: opts(VAI_GIAI_DOAN), defaultValue: 'chuan-bi' }),
          }),
          { label: 'Các giai đoạn (đồng hồ chạy lần lượt)', validation: { length: { min: 1 } }, itemLabel: (p) => p.fields.ten.value || 'Giai đoạn mới' }
        ),
        chat: fields.array(
          fields.object({
            ma: fields.text({ label: 'Mã chất', description: 'Chữ thường không dấu, ví dụ cr, fe, mg. Điều kiện của kết quả dùng mã này.', validation: { length: { min: 1 }, pattern: { regex: /^[a-z0-9-]+$/, message: 'Chỉ dùng chữ thường không dấu, số và gạch ngang' } } }),
            ten: fields.text({ label: 'Tên hiện trên lọ', validation: { length: { min: 1 } } }),
            kyHieu: fields.text({ label: 'Ký hiệu hoá học', description: 'Ví dụ Cr hoặc Cr₂O₃' }),
            mau: fields.text({ label: 'Màu lọ (mã hex)', defaultValue: '#9aa5a8', validation: { pattern: { regex: /^#[0-9A-Fa-f]{6}$/, message: 'Nhập dạng #RRGGBB' } } }),
            macDinh: fields.select({ label: 'Nấc lúc mở bàn', options: opts(NAC_NUOI), defaultValue: 'khong' }),
          }),
          { label: 'Kệ chất', validation: { length: { min: 1 } }, itemLabel: (p) => p.fields.ten.value || 'Chất mới' }
        ),
        ketQua: fields.array(
          fields.object({
            ten: fields.text({ label: 'Tên kết quả', validation: { length: { min: 1 } } }),
            da: fields.relationship({ label: 'Đá (để trống nếu không ra đá)', collection: 'da' }),
            mau: fields.text({ label: 'Màu tinh thể (mã hex)', defaultValue: '#d9dedc', validation: { pattern: { regex: /^#[0-9A-Fa-f]{6}$/, message: 'Nhập dạng #RRGGBB' } } }),
            dang: fields.select({ label: 'Dạng vẽ trên bàn', options: opts(DANG_NUOI), defaultValue: 'tam-luc-giac' }),
            khongMoc: fields.checkbox({ label: 'Không hình thành ở môi trường này', description: 'Bật khi bài ghi đá này hình thành ở nơi khác: bàn không vẽ tinh thể mọc, chỉ giải thích và chỉ sang môi trường kia.' }),
            moiTruongKhac: fields.relationship({ label: 'Môi trường nên xem thay (tuỳ chọn)', collection: 'moiTruongNuoi' }),
            dieuKien: fields.array(
              fields.object({
                chat: fields.text({ label: 'Mã chất', validation: { length: { min: 1 }, pattern: { regex: /^[a-z0-9-]+$/, message: 'Chỉ dùng chữ thường không dấu, số và gạch ngang' } } }),
                nac: fields.select({ label: 'Phải', options: opts(DIEU_KIEN_NAC), defaultValue: 'co' }),
              }),
              { label: 'Điều kiện (tất cả phải đúng)', itemLabel: (p) => `${p.fields.chat.value}: ${p.fields.nac.value}` }
            ),
            giaiThich: fields.text({ label: 'Giải thích', multiline: true, description: 'Lấy ý từ bài có nguồn, 1–2 câu', validation: { length: { min: 1 } } }),
            dauHieu: fields.array(fields.text({ label: 'Dấu hiệu', validation: { length: { min: 1 } } }), { label: 'Dấu vết bài ghi (bao thể, phát quang…)', itemLabel: (p) => p.value || 'Dấu hiệu mới' }),
            bai: BAI_DOC_NUOI('Bài nói về kết quả này'),
          }),
          {
            label: 'Kết quả (xét từ trên xuống, cái đầu tiên khớp thắng)',
            itemLabel: (p) => p.fields.ten.value || 'Kết quả mới',
          }
        ),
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
        nhom: fields.select({
          label: 'Nhóm đề tài',
          description: 'Dùng cho nút lọc ở trang Thuật ngữ. Để "Chưa xếp nhóm" thì mục chỉ hiện khi chọn "Tất cả".',
          options: opts(NHOM_THUAT_NGU),
          defaultValue: '',
        }),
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
        tacGia: fields.text({ label: 'Tác giả ảnh', description: 'Bỏ trống nếu là ảnh của bạn. Ảnh lấy từ Wikimedia Commons phải ghi tác giả.' }),
        giayPhep: fields.text({ label: 'Giấy phép', description: 'Ví dụ: CC BY-SA 4.0, CC0, Public domain' }),
        nguonAnh: fields.url({ label: 'Trang gốc của ảnh', description: 'Đường dẫn tới trang ảnh trên Wikimedia Commons' }),
      },
    }),
  },
});

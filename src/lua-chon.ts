// Danh sách lựa chọn dùng chung cho Keystatic (form) và trang web.
export const KIEU_CAT = [
  { label: 'Giác tròn (nhìn từ trên)', value: 'tron' },
  { label: 'Giác chữ nhật bậc (kiểu ngọc lục bảo)', value: 'chu-nhat' },
  { label: 'Nhìn ngang', value: 'nhin-ngang' },
  { label: 'Cabochon (mài tròn: ngọc bích, mắt mèo)', value: 'cabochon' },
  { label: 'Ngọc trai', value: 'ngoc-trai' },
  { label: 'Cụm tinh thể thô', value: 'tinh-the' },
] as const;

// Loại chủ đề — tách khoa học với tín ngưỡng.
export const LOAI_CHU_DE = [
  { label: 'Khoa học ngọc học', value: 'khoa-hoc' },
  { label: 'Văn hoá & lịch sử', value: 'van-hoa' },
  { label: 'Tín ngưỡng & phong thủy', value: 'tin-nguong' },
] as const;

// Loại ảnh trong Thư viện ảnh.
export const LOAI_ANH = [
  { label: 'Thẻ thông tin đá', value: 'the-thong-tin' },
  { label: 'Ảnh bao thể', value: 'bao-the' },
  { label: 'Hiệu ứng quang học', value: 'quang-hoc' },
  { label: 'Luân xa / phong thủy', value: 'tin-nguong' },
  { label: 'Ảnh đá thật', value: 'anh-da' },
  { label: 'Khác', value: 'khac' },
] as const;

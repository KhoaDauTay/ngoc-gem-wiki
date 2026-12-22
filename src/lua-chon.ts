// Danh sách lựa chọn dùng chung cho Keystatic (form) và trang web.
export const KIEU_CAT = [
  { label: 'Giác tròn (nhìn từ trên)', value: 'tron' },
  { label: 'Giác chữ nhật bậc (kiểu ngọc lục bảo)', value: 'chu-nhat' },
  { label: 'Nhìn ngang', value: 'nhin-ngang' },
  { label: 'Cabochon (mài tròn: ngọc bích, mắt mèo)', value: 'cabochon' },
  { label: 'Ngọc trai', value: 'ngoc-trai' },
  { label: 'Cụm tinh thể thô', value: 'tinh-the' },
  { label: 'Cabochon mắt mèo (dải sáng: mắt hổ, mắt mèo)', value: 'mat-meo' },
  { label: 'Cabochon opal (đốm phản sắc)', value: 'opal' },
  { label: 'Cabochon ánh trăng (ánh xanh: đá mặt trăng)', value: 'anh-trang' },
  { label: 'Cabochon sao (sao sáu cánh: ruby, sapphire sao)', value: 'sao' },
  { label: 'Cabochon có vân (ngọc lam, howlite)', value: 'cabochon-van' },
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

// Hệ tinh thể (thông số đá). Giá trị phải khớp đúng một trong các mục này.
export const HE_TINH_THE = [
  { label: '— Chưa rõ —', value: '' },
  { label: 'Lập phương', value: 'Lập phương' },
  { label: 'Bốn phương', value: 'Bốn phương' },
  { label: 'Sáu phương', value: 'Sáu phương' },
  { label: 'Ba phương', value: 'Ba phương' },
  { label: 'Trực thoi', value: 'Trực thoi' },
  { label: 'Một nghiêng', value: 'Một nghiêng' },
  { label: 'Ba nghiêng', value: 'Ba nghiêng' },
  { label: 'Vô định hình', value: 'Vô định hình' },
] as const;

// Màu thường gặp của đá (để lọc ở trang Đá quý).
export const MAU_SAC = [
  { label: 'Đỏ', value: 'do', hex: '#B3203A' },
  { label: 'Hồng', value: 'hong', hex: '#E58BB0' },
  { label: 'Cam', value: 'cam', hex: '#E0702A' },
  { label: 'Vàng', value: 'vang', hex: '#E3B21A' },
  { label: 'Lục', value: 'luc', hex: '#2E8B57' },
  { label: 'Lam', value: 'lam', hex: '#2F6FBF' },
  { label: 'Tím', value: 'tim', hex: '#7B4FA0' },
  { label: 'Nâu', value: 'nau', hex: '#8A5A2B' },
  { label: 'Đen', value: 'den', hex: '#222222' },
  { label: 'Trắng, không màu', value: 'trang', hex: '#F4F4F2' },
  { label: 'Nhiều màu', value: 'nhieu-mau', hex: 'conic-gradient(#B3203A, #E3B21A, #2E8B57, #2F6FBF, #7B4FA0, #B3203A)' },
] as const;

// Khối "Chú thích" chèn trong bài.
export const LOAI_CHU_THICH = [
  { label: 'Lưu ý', value: 'luu-y' },
  { label: 'Mẹo', value: 'meo' },
  { label: 'Cảnh báo khi mua', value: 'canh-bao' },
] as const;

// Bài trong loạt bài có thể là trang đá, chủ đề hoặc nhóm khoáng vật.
export const LOAI_BAI = [
  { label: 'Đá quý', value: 'da' },
  { label: 'Chủ đề', value: 'chuDe' },
  { label: 'Nhóm khoáng vật', value: 'nhom' },
] as const;
export const DUONG_DAN = { da: '/da/', chuDe: '/chu-de/', nhom: '/nhom/' } as const;

// Kiểu mỏ (đá chứa hoặc dạng tích tụ) của mỏ Việt Nam. Một mỏ có thể có nhiều kiểu.
export const KIEU_MO = [
  { label: 'Đá hoa', value: 'da-hoa' },
  { label: 'Bazan kiềm', value: 'bazan-kiem' },
  { label: 'Pegmatit', value: 'pegmatit' },
  { label: 'Gneis', value: 'gneis' },
  { label: 'Đá phiến mica', value: 'da-phien-mica' },
  { label: 'Sa khoáng', value: 'sa-khoang' },
] as const;

// Nhóm đề tài của thuật ngữ (chip lọc ở trang /thuat-ngu/). Mục chưa chọn nhóm vẫn hiện khi chọn "Tất cả".
export const NHOM_THUAT_NGU = [
  { label: '— Chưa xếp nhóm —', value: '' },
  { label: 'Quang học và màu', value: 'quang-hoc' },
  { label: 'Tinh thể và cấu trúc', value: 'tinh-the' },
  { label: 'Dụng cụ và phép đo', value: 'dung-cu' },
  { label: 'Bao thể và hình thành', value: 'bao-the' },
  { label: 'Xử lý, tổng hợp và đá giả', value: 'xu-ly' },
  { label: 'Chế tác và thương mại', value: 'che-tac' },
] as const;

// Bàn nuôi tinh thể (/phong-kiem-dinh/nuoi-tinh-the/, docs/lab/nuoi-tinh-the.md).
export const NHANH_NUOI = [
  { label: 'Trong tự nhiên', value: 'tu-nhien' },
  { label: 'Trong phòng lab', value: 'phong-lab' },
] as const;
// Kiểu cảnh 2D/3D đã có code vẽ. Thêm kiểu mới phải viết thêm cảnh (src/nuoi/canh-2d.ts, src/3d/nuoi/binh.ts) và KieuCanh (src/nuoi/canh.ts).
export const KIEU_CANH_NUOI = [
  { label: 'Khối đá hoa (biến chất)', value: 'da-hoa' },
  { label: 'Hốc pegmatit', value: 'pegmatit' },
  { label: 'Hốc trong dung nham bazan', value: 'hoc-bazan' },
  { label: 'Mạch cắt đá siêu mafic', value: 'doi-phan-ung' },
  { label: 'Ngọn lửa Verneuil', value: 'verneuil' },
  { label: 'Nồi hấp thuỷ nhiệt', value: 'thuy-nhiet' },
  { label: 'Nồi bạch kim (trợ dung)', value: 'tro-dung' },
  { label: 'Dung nham bazan chở đá từ sâu lên', value: 'bazan-mang' },
] as const;
// Vai trò của một giai đoạn: cảnh vẽ theo vai trò, không theo thứ tự, nên thêm bớt giai đoạn vẫn vẽ đúng.
export const VAI_GIAI_DOAN = [
  { label: 'Chuẩn bị (đá mẹ, nguyên liệu)', value: 'chuan-bi' },
  { label: 'Biến đổi (nung, nén, nóng chảy, hoà tan)', value: 'bien-doi' },
  { label: 'Tinh thể mọc', value: 'moc' },
  { label: 'Sau khi mọc (nguội, phong hoá, lộ ra)', value: 'sau' },
] as const;
// Dạng tinh thể vẽ trên bàn: minh hoạ dạng quen, không phải hình đo thật.
export const DANG_NUOI = [
  { label: 'Tấm lục giác (hồng ngọc; song tinh giả lục giác của alexandrite)', value: 'tam-luc-giac' },
  { label: 'Thùng lục giác (sapphire)', value: 'thung-luc-giac' },
  { label: 'Bát diện (spinel)', value: 'bat-dien' },
  { label: 'Khối boule (Verneuil)', value: 'boule' },
  { label: 'Lăng trụ lục giác (beryl)', value: 'lang-tru-luc-giac' },
  { label: 'Lăng trụ có chóp (thạch anh)', value: 'lang-tru-chop' },
  { label: 'Lăng trụ bốn phương có chóp (zircon)', value: 'lang-tru-bon-phuong' },
  { label: 'Mảnh tròn cạnh, bị ăn mòn, không mặt tinh thể (peridot trong khối nhân)', value: 'manh-mon' },
  { label: 'Không có tinh thể', value: 'khong' },
] as const;
// Nấc của một chất trên kệ. Điều kiện của kết quả: "có" = chút ít hoặc nhiều.
export const NAC_NUOI = [
  { label: 'Không có', value: 'khong' },
  { label: 'Chút ít', value: 'it' },
  { label: 'Nhiều', value: 'nhieu' },
] as const;
export const DIEU_KIEN_NAC = [
  { label: 'Không có', value: 'khong' },
  { label: 'Có (chút ít hoặc nhiều)', value: 'co' },
  { label: 'Chút ít', value: 'it' },
  { label: 'Nhiều', value: 'nhieu' },
] as const;

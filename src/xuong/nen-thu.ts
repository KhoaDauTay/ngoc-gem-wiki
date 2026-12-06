// Vùng E "Điều nên thử" của trang một dụng cụ: câu mở, không đáp án, không chấm.
// Ý lấy từ bài (ux-xuong.md mục 5.3, ke-hoach.md mục 1.1). Không có số ở đây.
// `da`/`so` = nút "Đặt sẵn" đưa đá về đúng cặp; trang chỉ hiện nút khi cả hai đá có dữ liệu cho dụng cụ.
import type { MaXuong } from './hop-dong.ts';

export type GoiYThu = { chu: string; da?: string; so?: string };

export const NEN_THU: Partial<Record<MaXuong, GoiYThu[]>> = {
  'kinh-lup': [
    { chu: 'Đổi đèn trường sáng sang trường tối với cùng một bao thể.' },
    { chu: 'Lấy nét từ mặt đá xuống sâu dần. Bao thể nằm ở lớp nào?' },
    { chu: 'So bao thể của hồng ngọc với spinel.', da: 'hong-ngoc', so: 'spinel' },
  ],
  'khuc-xa-ke': [
    { chu: 'Đọc với đèn trắng, rồi với đèn natri.', da: 'thach-anh-tim' },
    { chu: 'Xoay đá qua bốn vị trí. Vạch đứng yên hay chạy?' },
    { chu: 'So một đá đẳng hướng với một đá dị hướng.', da: 'spinel', so: 'hong-ngoc' },
  ],
  'phan-cuc': [
    { chu: 'Xoay bàn hết một vòng với spinel, rồi với hồng ngọc.', da: 'spinel', so: 'hong-ngoc' },
    { chu: 'Xoay tấm lọc trên đi 90°. Đá đẳng hướng bị căng trông thế nào?' },
    { chu: 'Tháo tấm lọc trên ra. Còn thấy khác biệt không?' },
  ],
  'luong-sac': [
    { chu: 'So một đá đẳng hướng với một đá đa sắc mạnh.', da: 'spinel', so: 'iolite' },
    { chu: 'Xoay kính từng nấc. Hai ô màu đổi ở hướng nào?' },
  ],
  'chat-long': [
    { chu: 'Thả cùng một đá vào hai chất lỏng khác nhau.' },
    { chu: 'Thả hai đá dễ nhầm vào cùng một lọ.', da: 'spinel', so: 'hong-ngoc' },
  ],
  uv: [
    { chu: 'Soi cùng một đá dưới sóng dài rồi sóng ngắn.', da: 'hong-ngoc' },
    { chu: 'So hai đá cùng màu dưới cùng một bước sóng.', da: 'hong-ngoc', so: 'spinel' },
  ],
  'can-thuy-tinh': [
    { chu: 'Ghi khối lượng trong không khí, nhúng nước, ghi lần nữa. Tự tính tỷ trọng.' },
    { chu: 'Để bọt bám vào đá rồi ghi lại. Số đổi ra sao?' },
  ],
  'can-carat': [
    { chu: 'Cân hai đá cùng cỡ nhưng khác loài.', da: 'thach-anh-tim', so: 'topaz' },
  ],
  'thuoc-kep': [
    { chu: 'Đo dài, rộng, sâu của một đá, rồi đổi sang đá khác cùng kiểu cắt.' },
  ],
  'giac-cat': [
    { chu: 'Kéo góc đáy nông dần. Cửa sổ hiện ra ở đâu?' },
    { chu: 'Giữ nguyên góc, đổi sang đá chiết suất thấp hơn.', da: 'kim-cuong', so: 'thach-anh-tim' },
  ],
  'quang-pho': [
    { chu: 'Chỉnh góc đèn tới khi phổ sáng nhất.' },
  ],
  'so-mau': [
    { chu: 'Kéo tông và độ bão hoà, xem màu đá đổi thế nào.' },
  ],
  'do-cung': [
    { chu: 'Cào bằng vật mềm hơn, rồi bằng vật cứng hơn.' },
    { chu: 'Chỉ thử trên đá thô. Không làm trên đá đã mài.' },
  ],
};

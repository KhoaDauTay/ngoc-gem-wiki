// TỰ SINH bằng scripts/ban-do/sinh-duong-vien.mjs, đừng sửa tay. Nguồn: Natural Earth 1:50m admin-0 countries
// (phạm vi công cộng), bỏ Nam Cực. Rút gọn Douglas–Peucker: sai số 0,9 đơn vị (Việt Nam 0,45),
// toạ độ tương đối làm tròn tới 1 đơn vị (Việt Nam và khung Đông Nam Á tới 0,1), bỏ đảo dưới 2 đơn vị² trừ vòng đất có chấm
// (kiểm mọi chấm trong noi-xuat-hien và mo). Khung Đông Nam Á: sai số 0,6, bỏ đảo dưới 2 đơn vị².
// Đường viền vẽ trong public/ban-do/the-gioi.svg và public/ban-do/dong-nam-a.svg (cùng viewBox với RONG×CAO
// và O_DNA.w×O_DNA.h). Phép chiếu: xem src/components/BanDoTheGioi.astro.
export const RONG = 1000;
export const CAO = 437;
export const S = 184.73158703608402;
export const Y_TREN = 1.3067131388872923;
export const O_DNA = {"lon0":94,"lon1":118.5,"lat0":4.5,"lat1":25.5,"w":300,"h":266,"ks":12.676851188694894,"c":0.9659258262890683};

// Cổng mở lớp 3D của hai bàn Xưởng (phân loại, phân cấp). Không import three: trang import tĩnh file này, chỉ khi
// nenMo3D() đúng mới import() ban-phan-loai.ts / ban-phan-cap.ts (chunk riêng có three).
// Lớp 3D là lớp thêm: không mở thì trang giữ giao diện 2D đầy đủ (mọi thao tác vẫn qua nút DOM).
import { chonBac, coWebGL2, giamChuyenDong } from '../nen/kha-nang';

export function nenMo3D(): boolean {
  try {
    if (giamChuyenDong().matches) return false;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return false;
    if (chonBac() === 'thap') return false;
    return coWebGL2();
  } catch {
    return false;
  }
}

/**
 * Mở lớp 3D vào `khung` (đang hidden) bằng hàm tạo nạp lười. Hiện khung khi dựng xong; lỗi, mất context, hay người
 * dùng bật giảm chuyển động giữa chừng thì huỷ và ẩn khung lại. Trả hàm lấy đối tượng (null khi chưa có / đã gỡ).
 */
export function moLop3D<T extends { huy(): void }>(
  khung: HTMLElement,
  nap: (khiLoi: () => void) => Promise<T>,
  khiCo?: (x: T) => void,
): () => T | null {
  let x: T | null = null;
  let go = false;
  const giam = giamChuyenDong();
  const tat = () => {
    if (go) return;
    go = true;
    giam.removeEventListener('change', khiDoi);
    try { x?.huy(); } catch { /* đã hỏng */ }
    x = null;
    khung.hidden = true;
    khung.replaceChildren();
  };
  const khiDoi = () => { if (giam.matches) tat(); };
  giam.addEventListener('change', khiDoi);
  khung.hidden = false; // khung cần có cỡ để renderer đo
  nap(() => queueMicrotask(tat)).then(
    (v) => {
      if (go) { v.huy(); return; }
      x = v;
      khiCo?.(v);
    },
    (e) => { console.info('[ban 3D] không mở được, giữ giao diện 2D', e); tat(); },
  );
  return () => x;
}

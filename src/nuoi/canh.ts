// Hợp đồng cảnh của Bàn nuôi tinh thể: cảnh 2D (canh-2d.ts) và sân khấu 3D (src/3d/nuoi/) cùng nhận một trạng thái.
// Trang chỉ gọi capNhat khi trạng thái đổi (đồng hồ chạy, đổi chất, kéo tua); cảnh không tự giữ vòng vẽ khi đồng hồ dừng.
import type { DangNuoi, VaiGiaiDoan } from './logic.ts';

export type KieuCanh = 'da-hoa' | 'pegmatit' | 'hoc-bazan' | 'doi-phan-ung' | 'verneuil' | 'thuy-nhiet' | 'tro-dung';

/** Một lọ trên kệ (cảnh 3D bày lọ; cảnh 2D bỏ qua). */
export type LoCanh = { ma: string; ten: string; kyHieu?: string; mau: string; nac: 'khong' | 'it' | 'nhieu' };

export type TrangThaiCanh = {
  /** 0–1 trên thanh thời gian. */
  t: number;
  /** Vai trò của giai đoạn đang chạy và phần đã qua (0–1) trong giai đoạn đó. */
  vai: VaiGiaiDoan;
  trong: number;
  /** Độ lớn tinh thể 0–1 (0 khi kết quả không mọc ở môi trường này). */
  lon: number;
  dang: DangNuoi | null;
  mau: string | null;
  /** Đồng hồ đang chạy (cảnh 3D chỉ giữ vòng vẽ khi true). */
  chay: boolean;
  /** Giảm chuyển động: không hạt rơi, không lửa lay. */
  tinh: boolean;
  lo: LoCanh[];
};

export type Canh = {
  capNhat(s: TrangThaiCanh): void;
  /**
   * Đổi môi trường tại chỗ (chỉ thay bình chứa; sân khấu 3D giữ renderer, kệ, tinh thể). Cảnh không có phương thức này
   * thì trang dựng cảnh mới. Gọi xong, trang gọi capNhat với trạng thái của môi trường mới.
   */
  doiKieu?(kieu: KieuCanh): void | Promise<void>;
  /** Gỡ cảnh (rời trang, mất context). */
  huy?(): void;
};

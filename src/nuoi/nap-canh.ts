// Chọn cảnh cho Bàn nuôi tinh thể: luôn dựng cảnh 2D ngay (nhẹ, chạy mọi máy), rồi thử nâng lên sân khấu 3D.
// 3D chỉ nạp khi máy có WebGL2 và URL không có ?canh=2d; nạp lười để trang chọn nơi không tải three.js.
// Mất context một lần trong phiên thì không thử 3D lại (nhớ trong module, không lưu storage).
import type { Canh, KieuCanh, TrangThaiCanh } from './canh.ts';

let daMat = false;
let coWebgl2: boolean | null = null;

/** Sân khấu 3D đã mất WebGL context trong phiên này (trang không thử 3D lại). */
export function daMat3D(): boolean {
  return daMat;
}

export function muon3D(): boolean {
  if (daMat || typeof location === 'undefined') return false;
  if (new URLSearchParams(location.search).get('canh') === '2d') return false;
  // Thử WebGL2 một lần mỗi phiên: mỗi lần thử tạo một context, không nên lặp.
  if (coWebgl2 === null) {
    try {
      const c = document.createElement('canvas').getContext('webgl2');
      coWebgl2 = !!c;
      c?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      coWebgl2 = false;
    }
  }
  return coWebgl2;
}

export type TuyChonThu3D = {
  /** Bỏ lượt dựng (lượt cũ dừng ngay, không gắn canvas). */
  signal?: AbortSignal;
  /** Mất context sau khi đã trả Canh: trang huỷ sân khấu, dựng lại 2D. */
  khiMat?(): void;
  /** Trạng thái trang hiện giờ (nơi đang mở và trạng thái cảnh): sân khấu áp nó trước khi hiện, để không lộ cảnh trống. */
  layTrangThai?(): { kieu: KieuCanh; s: TrangThaiCanh } | null;
  /** Chạm một lọ trên kệ 3D (mã chất, toạ độ client chỗ chạm): trang đổi nấc như bấm nút lọ. */
  khiBamLo?(ma: string, diem?: { x: number; y: number }): void;
};

/** Dựng sân khấu 3D trong `khung`. Trả null nếu không dựng được hay bị bỏ (lúc đó trang giữ cảnh 2D). */
export async function thu3D(khung: HTMLElement, kieu: KieuCanh, tc: TuyChonThu3D = {}): Promise<Canh | null> {
  if (!muon3D() || tc.signal?.aborted) return null;
  try {
    const m = await import('../3d/nuoi/index.ts');
    if (tc.signal?.aborted || daMat) return null;
    return await m.taoSanKhauNuoi(khung, kieu, {
      signal: tc.signal,
      layTrangThai: tc.layTrangThai,
      khiBamLo: tc.khiBamLo,
      khiMat: () => {
        daMat = true;
        tc.khiMat?.();
      },
    });
  } catch (e) {
    console.warn('[nuôi] không dựng được 3D, dùng 2D', e);
    return null;
  }
}

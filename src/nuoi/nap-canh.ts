// Chọn cảnh cho Bàn nuôi tinh thể: luôn dựng cảnh 2D ngay (nhẹ, chạy mọi máy), rồi thử nâng lên sân khấu 3D.
// 3D chỉ nạp khi máy có WebGL2 và URL không có ?canh=2d; nạp lười để trang chọn nơi không tải three.js.
import type { Canh, KieuCanh } from './canh.ts';

export function muon3D(): boolean {
  if (typeof location === 'undefined') return false;
  if (new URLSearchParams(location.search).get('canh') === '2d') return false;
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/** Dựng sân khấu 3D trong `khung`. Trả null nếu không dựng được (lúc đó trang giữ cảnh 2D). */
export async function thu3D(khung: HTMLElement, kieu: KieuCanh): Promise<Canh | null> {
  if (!muon3D()) return null;
  try {
    const m = await import('../3d/nuoi/index.ts');
    return await m.taoSanKhauNuoi(khung, kieu);
  } catch (e) {
    console.warn('[nuôi] không dựng được 3D, dùng 2D', e);
    return null;
  }
}

// Hợp đồng chung của mọi code 3D (bàn thẩm định và Kho). Viết ở bước KHUNG của Phiên bản 15
// (docs/phien-ban/v15-chot.md mục 3.1) và ĐÓNG BĂNG: vai nào cần đổi thì ghi vào báo cáo, agent chính quyết.
// Thêm trường tuỳ chọn ("?") vào kiểu của chính mình thì không cần hỏi.
// File này chỉ import kiểu của three (bị xoá khi build), nên import nó không kéo three vào chunk tải sẵn.
import type * as THREE from 'three';
import type { HinhThuc, KetQuaNoi, KieuBaoThe, MaDungCu, MaTuChoi, SongUV } from '../game/ban';

export type Bac = 'cao' | 'vua' | 'thap';

/** Thứ tự vẽ (renderOrder). Mọi vật đều depthTest: true; LOP sắp thứ tự vẽ trong danh sách trong suốt, nên quyết định vật nào bị nắp độ sâu của mẫu chặn. */
// Thứ tự vẽ trong danh sách trong suốt. LƯU Ý three r181: Group có renderOrder đặt groupOrder cho mọi con, và
// danh sách trong suốt sắp theo groupOrder TRƯỚC renderOrder; nên chỉ đặt renderOrder lên MESH, nhóm để 0.
// MAU 3 → BAO_THE 4 (bên trong đá) → LOE 4.2 → NAP 4.5 (nắp độ sâu: ghi độ sâu mặt đá) → KINH 4.7 (vật trong suốt
// của dụng cụ, hiệu ứng: phần nằm SAU mẫu bị nắp chặn, phần trước mẫu vẫn phủ lên, đúng vật lý) → NHAN 5.
export const LOP = { BAN: 0, DUNG_CU: 1, GIA_DO: 2, MAU: 3, BAO_THE: 4, LOE: 4.2, NAP: 4.5, KINH: 4.7, NHAN: 5 } as const;

export interface NguCanh {
  renderer: THREE.WebGLRenderer;
  canh: THREE.Scene;
  may: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  bac: Bac;
  giam: MediaQueryList;           // prefers-reduced-motion
  yeuCauVe(): void;               // vẽ ít nhất một khung nữa
  giuVe(id: string, bat: boolean): void; // giữ vòng vẽ khi có hoạt cảnh
  yeuCauBong(): void;             // cập nhật shadow map ở khung kế
}

export interface PhanCanh {
  /** Trả true nếu còn đang động (vòng vẽ chạy tiếp). */
  /** dt (giây) đã kẹp ≤ 0,05 cho hoạt cảnh; dtThoMs = khoảng rAF thật, chưa kẹp (đo hiệu năng). */
  capNhat?(dt: number, t: number, dtThoMs?: number): boolean;
  /** Gọi ngay sau khi vẽ xong một khung (thêm ở khung, tuỳ chọn): kết thúc hoạt cảnh sau khung cuối của nó. */
  sauVe?(t: number): void;
  doiBac?(b: Bac): void;
  huy(): void;
}

export interface ThongSoDa {
  mau: string;                    // màu nhận diện
  kieu: string;                   // KIEU_CAT của src/lua-chon.ts
  tho: boolean;
  ior: number | null;             // mép thấp của chiết suất trong bài; null → 1,55
  tanSac: number | null;          // B–G đọc từ bảng bài; null → 0
  catKhaiRo?: boolean;
}

export interface KhoiDa { hinh: THREE.BufferGeometry; mai: boolean; dinh: number; day: number; }

export interface VatLieuDa extends PhanCanh {
  vatLieu: THREE.Material;
  khucXa: boolean;                // true nếu đang dùng shader BVH
  datTiLe(k: number): void;       // bù attenuationDistance theo tỉ lệ hiển thị
  datCheDo(c: 'thuong' | 'phan-cuc' | 'uv', ts?: { sang?: number; mauUv?: string | null }): void;
}

export interface BaoThe3D extends PhanCanh {
  nhom: THREE.Group;
  datHien(v: number): void;       // 0–1, theo góc bắt sáng (logic ở ban-tham-dinh.ts)
  datTieuCu(z: number): void;     // 0–100, cùng thang núm lấy nét
}

export interface VatLieuChung {
  kim: THREE.Material; vangHong: THREE.Material; thep: THREE.Material; thepSang: THREE.Material;
  nhuaDen: THREE.Material; caoSu: THREE.Material; nhung: THREE.Material;
  thuyTinh(doDay: number): THREE.Material;
}

export type TrangThaiDungCu = 'nghi' | 'dang-dung' | 'cat';

export interface DungCu3D extends PhanCanh {
  ma: MaDungCu;
  nhom: THREE.Group;              // dựng tại gốc, tỉ lệ 1; vị trí do P5 (bo-cuc.ts) đặt
  hitbox: THREE.Object3D;         // to hơn mô hình 30%, vô hình
  nhan: THREE.Object3D[];         // chữ trong cảnh; chỉ hiện ở 'dang-dung'
  boPhan: Record<string, THREE.Object3D>;
  hop: THREE.Box3;                // hộp bao cục bộ (để kiểm tập trung)
  datTrangThai(t: TrangThaiDungCu): void; // 'cat': tắt nhãn, tắt đổ bóng, giảm sáng 60%
}

export interface DiemMay { pos: THREE.Vector3; nhin: THREE.Vector3; fov: number; }
export type HopBao = { x: number; y: number; w: number; h: number }; // px CSS trong khung sân khấu
export type { HinhThuc, KetQuaNoi, KieuBaoThe, MaDungCu, MaTuChoi, SongUV };

/** Số ngẫu nhiên có hạt giống: cùng mẫu thì bao thể và khối thô vẽ giống nhau mỗi lần (dùng chung, không phụ thuộc three). */
export const hatGiong = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);

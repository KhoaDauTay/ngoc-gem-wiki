// Bố cục bàn theo chế độ tập trung (v15-chot.md mục 1.1): điểm đặt máy quay cho từng dụng cụ, tư thế nghỉ của dụng
// cụ ở hai cánh (không vật nào nằm sau mẫu theo hướng máy quay, không chen vào hình chiếu của mẫu), tư thế dùng ở
// giữa bàn (như V14), tư thế cất ngoài khung hình khi đang dùng dụng cụ khác.
// Đơn vị: 1 ≈ 10 cm. Mẫu nằm ở gốc (0; 0,78; 0) khi nghỉ.
import * as THREE from 'three';
import type { MaDungCu } from '../hop-dong';

export type CheDoMay = MaDungCu | 'nghi';

/** Máy quay theo chế độ: x, y, z, fov. Kính lúp tính riêng (LUP_LECH, fov chia cho độ phóng). */
export const VI_TRI_CAMERA: Record<CheDoMay, [number, number, number, number]> = {
  nghi: [0, 2.5, 5.6, 34],
  'khuc-xa-ke': [0.4, 2.5, 3.9, 34],
  // Kính phân cực: nhìn thẳng từ trên qua tấm phân tích, như người dùng nhìn xuống kính thật.
  'phan-cuc': [0, 4.6, 0.6, 32],
  'luong-sac': [1.9, 1.9, 3.6, 32],
  'chat-long': [0, 2.6, 7.4, 34],
  uv: [0.6, 2.2, 4.4, 32],
  'kinh-lup': [0, 2.35, 2.2, 34],
};
/** Tên theo hợp đồng V15 (cùng bảng). */
export const DIEM_MAY = VI_TRI_CAMERA;

/**
 * Nửa bề ngang (đơn vị cảnh, tại điểm nhìn) phải thấy được ở mỗi chế độ. Khung hẹp (điện thoại dọc) thì máy quay lùi
 * ra theo hướng nhìn cho đủ bề ngang này. Chất lỏng tính theo số cốc (rongChatLong).
 */
export const RONG_CAN: Record<CheDoMay, number> = {
  nghi: 2.4,
  'khuc-xa-ke': 1.45,
  'phan-cuc': 1.2,
  'luong-sac': 1.15,
  'chat-long': 2.9,
  uv: 1.15,
  'kinh-lup': 0,
};
export const rongChatLong = (soCoc: number) => (Math.max(1, soCoc) - 1) * 0.575 + 0.65;

/** Kính lúp: máy quay đặt cách tâm viên đá chừng này (nhìn chếch từ trên), fov chia cho độ phóng. */
export const LUP_LECH = new THREE.Vector3(0, 1.3, 2.2);
export const LUP_FOV = 34;
/** Núm lấy nét dời đá theo trục nhìn tối đa chừng này mỗi phía (z = 0 hoặc 100). */
export const LUP_DOI_NET = 0.12;

export type TuThe = { v: THREE.Vector3; s: number; ry: number };
export const tuThe = (p: [number, number, number], s: number, ry: number): TuThe => ({ v: new THREE.Vector3(...p), s, ry });

/**
 * Chỗ nghỉ ở toàn bàn. ben: cánh trái (−1) hay phải (1); mep: mép trong của dụng cụ cách trục giữa bàn chừng này
 * (x tính từ hộp bao thật của mô hình, nên P3 đổi mô hình thì chỗ nghỉ tự dời theo).
 * Không chỗ nào ở sau mẫu (|x| nhỏ, z âm): cánh trái có khúc xạ kế, lưỡng sắc (trước-trái), dãy lọ chất lỏng (góc
 * sau-trái); cánh phải có kính phân cực, đèn UV (trước-phải), kính lúp (góc sau-phải).
 */
export type ONghi = { ben: -1 | 1; y: number; z: number; s: number; ry: number; mep: number };
export const O_NGHI: Record<MaDungCu, ONghi> = {
  'khuc-xa-ke': { ben: -1, y: 0, z: -0.55, s: 0.6, ry: 0.35, mep: 1.3 },
  'luong-sac': { ben: -1, y: 0.1, z: 0.95, s: 0.8, ry: 0.5, mep: 1.15 },
  'chat-long': { ben: -1, y: 0, z: -2.4, s: 0.42, ry: 0.2, mep: 1.2 },
  'phan-cuc': { ben: 1, y: 0, z: -0.65, s: 0.5, ry: -0.35, mep: 1.3 },
  uv: { ben: 1, y: 0.15, z: 0.95, s: 0.8, ry: -0.4, mep: 1.15 },
  'kinh-lup': { ben: 1, y: 0, z: -2.2, s: 1, ry: -0.3, mep: 1.3 },
};

/** Tư thế dùng (giữa bàn, như V14). null = không có tư thế dùng: kính lúp ẩn mô hình, máy quay nhìn qua nó. */
export const TU_THE_DUNG: Record<MaDungCu, TuThe | null> = {
  'khuc-xa-ke': tuThe([0, 0, 0], 1, 0),
  'phan-cuc': tuThe([0, 0, 0], 1, 0),
  'luong-sac': tuThe([1.35, 1.0, 0.45], 1, -0.32),
  uv: tuThe([0, 2.05, 0.15], 1, 0),
  'chat-long': tuThe([0, 0, 0], 1, 0),
  'kinh-lup': null,
};

/** Tư thế cất: lùi ngang ra khỏi mọi khung hình (|x| = X_CAT), rồi ẩn hẳn. */
export const X_CAT = 9;

/** Thời lượng (ms): máy quay và đá; dụng cụ vào giữa bàn theo đường cung; lần thứ hai trong cùng một mẫu. */
export const MS_CHUYEN = 450;
export const MS_VAO = 400;
export const MS_LAP = 150;
/** Độ nhấc của đường cung khi dụng cụ vào giữa bàn và khi về chỗ nghỉ. */
export const CUNG_VAO = 0.3;
export const CUNG_VE = 0.15;
/** Rê chuột trên dụng cụ ở toàn bàn: nhấc chừng này trong 150 ms. */
export const NHAC_RE = 0.03;

/** Giữ tên V14 cho chỗ cũ còn đọc (tư thế nghỉ thô, chưa tính hộp bao). */
export const VI_TRI: Partial<Record<MaDungCu, { nghi: TuThe; dung: TuThe }>> = Object.fromEntries(
  (Object.keys(O_NGHI) as MaDungCu[]).filter((m) => TU_THE_DUNG[m]).map((m) => {
    const o = O_NGHI[m];
    return [m, { nghi: tuThe([o.ben * (o.mep + 0.6), o.y, o.z], o.s, o.ry), dung: TU_THE_DUNG[m]! }];
  }),
);

// Bản thử Đợt C (docs/nang-cap/thu-vien.md): máy quay quỹ đạo của sân khấu Xưởng bằng camera-controls 3.1.2, chỉ khi URL
// có `?mayquay=cc` (san-khau.ts nạp file này bằng import động: trang không có cờ không tải thư viện).
//
// san-khau.ts vẫn giữ QuyDao `qDich` làm trạng thái của API (quyDao(), datQuyDao, veGoc, vuaKhung, phong, phím, sự kiện
// 'quy-dao'); ở đây chỉ đổi ai chạy máy quay: camera-controls nhận kéo, chụm hai ngón, làm mượt, và đọc/ghi qDich qua
// dat()/doc(). Đổi hệ: ngang = azimuth (theta), cao = π/2 − polar (phi), cach = bán kính, nhin = target.
// Giữ như bản tự viết: bánh xe không chiếm cuộn trang (san-khau.ts tự xử lý Ctrl/khung đang chọn rồi gọi dat); màn cảm ứng
// với chamCuon giữ touch-action pan-y (camera-controls đặt 'none' khi dựng và mỗi lần đổi enabled: bên gọi đặt lại), kéo dọc
// một ngón không nghiêng máy quay; tốc độ kéo như cũ (hết bề rộng khung ≈ 250°); hai ngón chỉ phóng (không trượt).
// Giảm chuyển động: smoothTime 0 (máy quay theo tay ngay, không quán tính), chuyển máy quay do lệnh cũng tức thì.
import * as THREE from 'three';
import CameraControls from 'camera-controls';
import type { GioiHanQuyDao, QuyDao } from './thuan';

CameraControls.install({
  THREE: {
    Vector2: THREE.Vector2, Vector3: THREE.Vector3, Vector4: THREE.Vector4, Quaternion: THREE.Quaternion,
    Matrix4: THREE.Matrix4, Spherical: THREE.Spherical, Box3: THREE.Box3, Sphere: THREE.Sphere, Raycaster: THREE.Raycaster,
  },
});

const A = CameraControls.ACTION;
/** Làm mượt (giây) khi không giảm chuyển động: gần nhịp tienToi của bản tự viết. */
const MUOT = 0.18, MUOT_KEO = 0.06;

export type MayQuayCC = {
  /** Đưa máy quay tới q (chuyen = có chuyển mượt). */
  dat(q: QuyDao, chuyen: boolean): void;
  /** Đọc trạng thái đích (sau khi người dùng kéo) vào out. */
  doc(out: QuyDao): void;
  /** Gọi mỗi khung; true nếu máy quay còn đang chuyển. */
  capNhat(dt: number): boolean;
  /** Bật khi kiểu kéo là 'quy-dao'. Bên gọi đặt lại touch-action sau đó. */
  batTat(bat: boolean): void;
  /** Gọi ở pointerdown của khung TRƯỚC camera-controls: chỉnh tốc độ theo loại con trỏ; chan = bỏ cú kéo này. */
  truocKeo(e: PointerEvent, chan: boolean): void;
  huy(): void;
};

export type TuyChonMayQuayCC = {
  may: THREE.PerspectiveCamera;
  khung: HTMLElement;
  gh: GioiHanQuyDao;
  giam: MediaQueryList;
  chamCuon: boolean;
  /** Đặt lại touch-action và con trỏ chuột của khung (camera-controls ghi đè). */
  datTouchAction(): void;
  /** Máy quay đổi (người dùng kéo hoặc đang chuyển): yêu cầu vẽ. */
  khiDoi(): void;
  /** Người dùng buông tay. */
  khiXong(): void;
};

export function taoMayQuayCC(o: TuyChonMayQuayCC): MayQuayCC {
  const cc = new CameraControls(o.may, o.khung);
  cc.mouseButtons.left = A.ROTATE;
  cc.mouseButtons.middle = A.NONE;
  cc.mouseButtons.right = A.NONE;
  cc.mouseButtons.wheel = A.NONE;
  cc.touches.one = A.TOUCH_ROTATE;
  cc.touches.two = A.TOUCH_DOLLY;
  cc.touches.three = A.NONE;
  cc.dollyToCursor = false;
  cc.minDistance = o.gh.cachMin;
  cc.maxDistance = o.gh.cachMax;
  cc.minPolarAngle = Math.PI / 2 - o.gh.caoMax;
  cc.maxPolarAngle = Math.PI / 2 - o.gh.caoMin;
  const apGiam = () => {
    cc.smoothTime = o.giam.matches ? 0 : MUOT;
    cc.draggingSmoothTime = o.giam.matches ? 0 : MUOT_KEO;
  };
  apGiam();
  const doiGiam = () => { apGiam(); o.khiDoi(); };
  o.giam.addEventListener('change', doiGiam);
  o.datTouchAction();

  const khiDoi = () => o.khiDoi();
  const khiXong = () => o.khiXong();
  cc.addEventListener('control', khiDoi);
  cc.addEventListener('update', khiDoi);
  cc.addEventListener('controlend', khiXong);

  // Bỏ một cú kéo (chanKeo của dụng cụ): tắt tới khi nhả mọi ngón.
  let dangChan = false;
  const moLai = () => {
    if (!dangChan) return;
    dangChan = false;
    window.removeEventListener('pointerup', moLai);
    window.removeEventListener('pointercancel', moLai);
    cc.enabled = true;
    o.datTouchAction();
  };

  const vT = new THREE.Vector3();
  const cau = new THREE.Spherical();

  return {
    dat(q, chuyen) {
      const c = chuyen && !o.giam.matches;
      void cc.setTarget(q.nhin[0], q.nhin[1], q.nhin[2], c);
      void cc.rotateTo(q.ngang, Math.PI / 2 - q.cao, c);
      void cc.dollyTo(q.cach, c);
      if (!c) cc.update(0);
      o.khiDoi();
    },
    doc(out) {
      cc.getTarget(vT, true);
      cc.getSpherical(cau, true);
      out.nhin[0] = vT.x; out.nhin[1] = vT.y; out.nhin[2] = vT.z;
      out.ngang = cau.theta;
      out.cao = Math.PI / 2 - cau.phi;
      out.cach = cau.radius;
    },
    capNhat: (dt) => cc.update(dt),
    batTat(bat) {
      cc.enabled = bat;
    },
    truocKeo(e, chan) {
      const r = o.khung.getBoundingClientRect();
      const w = Math.max(200, r.width), h = Math.max(1, r.height);
      // Bản tự viết: k = 1,4π / bề rộng (rad/px). camera-controls: 2π · tốc độ / chiều cao.
      const toc = (0.7 * h) / w;
      cc.azimuthRotateSpeed = toc;
      cc.polarRotateSpeed = e.pointerType === 'touch' && o.chamCuon ? 0 : toc;
      if (chan && cc.enabled) {
        dangChan = true;
        cc.enabled = false;
        o.datTouchAction();
        window.addEventListener('pointerup', moLai);
        window.addEventListener('pointercancel', moLai);
      }
    },
    huy() {
      moLai();
      o.giam.removeEventListener('change', doiGiam);
      cc.removeEventListener('control', khiDoi);
      cc.removeEventListener('update', khiDoi);
      cc.removeEventListener('controlend', khiXong);
      cc.dispose();
    },
  };
}

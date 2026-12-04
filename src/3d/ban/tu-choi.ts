// Hoạt cảnh từ chối (V14 F6): đá thô bập bênh trên lăng kính, nhẫn chấu che nghiêng hở khe ánh natri, nhẫn dừng ở
// miệng cốc chất lỏng. KHUNG V15: chuyển nguyên khungHoat, nghiengQuanh, Hoat và vệt sáng "khe" của ban-3d.ts V14.
import * as THREE from 'three';
import type { MaTuChoi, NguCanh } from '../hop-dong';
import { em } from '../nen/hoat-canh';
import { COC_CAO } from './dung-cu/chat-long';
import { MAT_LANG_KINH } from './dung-cu/khuc-xa-ke';

/** Hoạt cảnh từ chối đang chạy. tre: chờ dụng cụ tiến vào trước khi đá thử áp. */
export type Hoat = { ma: MaTuChoi; bd: number; tre: number; batDau: boolean; s0: number; xong: () => void };

/** Phần trạng thái của bàn mà hoạt cảnh đọc (lớp ghép index.ts giữ). */
export type TrangThaiHoat = {
  nhomDa: THREE.Object3D;
  daDich: THREE.Vector3;
  tiLeDich: number;
  coNhan: boolean;
  dinhVat: number;
  dayVat: number;
  dinhNhan: number;
};

export type TuChoi3D = {
  /** Một khung của hoạt cảnh; trả true khi xong. e = ms kể từ lúc đá bắt đầu thử áp. */
  khungHoat(h: Hoat, e: number, s: TrangThaiHoat): boolean;
  datLai(s: TrangThaiHoat): void;
  huy(): void;
};

/** Đặt đá ở tư thế nghiêng quanh điểm tựa (px, py): tâm cách điểm tựa (rx, ry) khi chưa nghiêng. */
const nghiengQuanh = (out: THREE.Vector3, px: number, py: number, rx: number, ry: number, th: number, z: number) => {
  const c = Math.cos(th), s = Math.sin(th);
  return out.set(px + rx * c - ry * s, py + rx * s + ry * c, z);
};

/**
 * kim: vật liệu kim loại của nhẫn (loé khi chạm miệng cốc). chatLong: nhóm dãy cốc, xCoc0: x cục bộ của cốc đầu.
 * Vệt ánh đèn natri lọt qua khe khi nhẫn chấu che bị nghiêng trên lăng kính được thêm vào cảnh ở đây.
 */
export function taoTuChoi(nc: NguCanh, kim: THREE.MeshStandardMaterial, chatLong: THREE.Object3D, xCoc0: () => number | undefined): TuChoi3D {
  const giam = nc.giam;
  const khe = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({
    color: '#ffc24a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  khe.rotation.x = -Math.PI / 2;
  khe.visible = false;
  nc.canh.add(khe);
  const kheVl = khe.material as THREE.MeshBasicMaterial;

  const hP0 = new THREE.Vector3();
  const hC = new THREE.Vector3();
  const hT = new THREE.Vector3();

  return {
    datLai(s) {
      s.nhomDa.rotation.z = 0;
      kheVl.opacity = 0;
      khe.visible = false;
      kim.emissiveIntensity = 0;
    },
    khungHoat(h, e, st) {
      const { nhomDa, daDich } = st;
      if (!h.batDau) {
        h.batDau = true;
        hP0.copy(nhomDa.position);
        h.s0 = nhomDa.scale.x;
      }
      // Tỉ lệ đi cùng vị trí trong 250 ms đầu (không gán thẳng: đá giật kích thước lúc bắt đầu áp).
      const s = giam.matches ? st.tiLeDich : h.s0 + (st.tiLeDich - h.s0) * em(Math.min(1, Math.max(0, e / 250)));
      nhomDa.scale.setScalar(s);
      const r = Math.max(st.dinhVat, st.coNhan ? st.dinhNhan : 0) * s; // tâm cách mặt lăng kính khi điểm thấp nhất chạm kính
      const tinh = giam.matches;
      if (h.ma === 'tho-khong-phang') {
        // Đá thô hạ xuống lăng kính, tựa trên một đỉnh rồi bập bênh tắt dần (lắc quanh z, tâm không vọt lên).
        hC.set(daDich.x, MAT_LANG_KINH + r, daDich.z);
        if (tinh) {
          nhomDa.rotation.z = 0.2;
          nghiengQuanh(nhomDa.position, hC.x, MAT_LANG_KINH, 0, r, 0.2, hC.z);
          return e >= 1000;
        }
        if (e < 250) {
          nhomDa.rotation.z = 0;
          nhomDa.position.lerpVectors(hP0, hC, em(e / 250));
        } else if (e < 700) {
          const u = (e - 250) / 1000;
          const th = 0.24 * Math.sin((u * 2 * Math.PI) / 0.2) * Math.exp(-u / 0.2) * (1 - u / 0.45);
          nhomDa.rotation.z = th;
          nghiengQuanh(nhomDa.position, hC.x, MAT_LANG_KINH, 0, r, th, hC.z);
        } else if (e < 900) {
          nhomDa.rotation.z = 0;
          nhomDa.position.lerpVectors(hC, daDich, em((e - 700) / 200));
        } else return true;
        return false;
      }
      if (h.ma === 'chau-che') {
        // Móng chấu chạm kính trước mặt bàn: khối nghiêng quanh một móng, hở khe phía đèn natri, ánh vàng lọt qua.
        const a = 0.42 * s;
        hC.set(daDich.x, MAT_LANG_KINH + r, daDich.z);
        const nghieng = (f: number) => {
          const th = -0.15 * f;
          nhomDa.rotation.z = th;
          nghiengQuanh(hT, hC.x + a, MAT_LANG_KINH, -a, r, th, hC.z);
          khe.position.set(hC.x - a, MAT_LANG_KINH + 0.003, hC.z);
          khe.visible = f > 0;
          kheVl.opacity = 0.85 * f;
        };
        if (tinh) {
          nghieng(1);
          nhomDa.position.copy(hT);
          return e >= 1000;
        }
        if (e < 250) {
          nhomDa.rotation.z = 0;
          nhomDa.position.lerpVectors(hP0, hC, em(e / 250));
        } else if (e < 750) {
          nghieng(em((e - 250) / 100));
          nhomDa.position.copy(hT);
        } else if (e < 900) {
          const p = em((e - 750) / 150);
          nghieng(1 - p);
          nhomDa.position.lerpVectors(hT, daDich, p);
        } else return true;
        return false;
      }
      // kim-loai-nhan: nhẫn đưa tới miệng cốc đầu tiên thì dừng, vòng kim loại loé lên.
      const day = (st.coNhan ? 1.455 : st.dayVat) * s;
      hC.set(xCoc0() ?? 0, COC_CAO, 0);
      chatLong.localToWorld(hC);
      hC.y += day + 0.02;
      if (tinh) {
        nhomDa.position.copy(hC);
        kim.emissiveIntensity = 0.6;
        return e >= 1000;
      }
      if (e < 350) {
        nhomDa.position.lerpVectors(hP0, hC, em(e / 350));
      } else if (e < 550) {
        nhomDa.position.copy(hC);
        kim.emissiveIntensity = 0.9 * Math.sin((Math.PI * (e - 350)) / 200);
      } else if (e < 800) {
        kim.emissiveIntensity = 0;
        nhomDa.position.lerpVectors(hC, daDich, em((e - 550) / 250));
      } else return true;
      return false;
    },
    huy() {
      khe.removeFromParent();
      khe.geometry.dispose();
      kheVl.dispose();
    },
  };
}

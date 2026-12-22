// Tinh thể của Bàn nuôi tinh thể (sân khấu 3D). Một mesh duy nhất; mỗi dạng một geometry dựng lần đầu cần tới rồi giữ
// tới huy(), đổi dạng chỉ đổi geometry (cùng thuộc tính position/normal/uv nên cùng chương trình shader). Hai vật liệu
// dựng sẵn từ đầu: bậc Cao dùng MeshPhysicalMaterial có transmission, bậc khác dùng MeshStandardMaterial trong mờ (rẻ);
// đổi bậc chỉ đổi vật liệu đang gắn, không tạo mới. Hình là minh hoạ dạng quen, không phải hình đo thật.
// Mọi geometry đặt đáy ở y = 0, tâm ngang ở gốc: bình chứa đặt tinh thể theo đáy hoặc theo tâm.
import * as THREE from 'three';
import type { Bac } from '../hop-dong';
import type { DangNuoi } from '../../nuoi/logic.ts';

/** Chỗ đặt tinh thể do bình chứa trả về mỗi lần cập nhật. */
export type ChoDat = {
  x: number;
  y: number;
  z: number;
  /** Cỡ khi lon = 1 (đơn vị thế giới, theo chiều cao của hình chuẩn hoá). */
  co: number;
  /** 'day': y là đáy tinh thể; 'giua': y là tâm. */
  neo: 'day' | 'giua';
  /** Boule giữ bề ngang, chỉ dài ra theo lon (Verneuil). */
  keoDai?: boolean;
  /** Phát sáng nóng 0–1 (tinh thể còn nóng đỏ). */
  sang: number;
};

type DangVe = Exclude<DangNuoi, 'khong'>;

/** Lăng trụ phẳng mặt: bỏ chỉ số rồi tính pháp tuyến theo mặt (mặt giác sắc, không cần cờ flatShading). */
function phangMat(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const k = g.toNonIndexed();
  g.dispose();
  k.computeVertexNormals();
  return k;
}

const lathe = (ds: [number, number][], doan: number) =>
  new THREE.LatheGeometry(ds.map(([x, y]) => new THREE.Vector2(x, y)), doan);

function dungHinh(dang: DangVe): THREE.BufferGeometry {
  switch (dang) {
    case 'tam-luc-giac': {
      // Tấm lục giác dẹt (hồng ngọc trong đá hoa hay có dạng tấm).
      const g = new THREE.CylinderGeometry(0.5, 0.5, 0.2, 6);
      g.translate(0, 0.1, 0);
      return phangMat(g);
    }
    case 'thung-luc-giac':
      // Thùng lục giác: lăng trụ sáu phương phình giữa, hai đầu thu lại.
      return phangMat(lathe([[0, 0], [0.24, 0], [0.34, 0.28], [0.34, 0.72], [0.24, 1], [0, 1]], 6));
    case 'bat-dien': {
      const g = new THREE.OctahedronGeometry(0.5);
      g.rotateY(Math.PI / 4);
      g.translate(0, 0.5, 0);
      return phangMat(g);
    }
    case 'boule': {
      // Boule Verneuil: cổ hẹp trên bệ, phình dần, đầu tròn (dạng quả lê dựng ngược).
      return lathe([[0, 0], [0.1, 0], [0.18, 0.1], [0.3, 0.3], [0.38, 0.5], [0.42, 0.68], [0.4, 0.82], [0.31, 0.93], [0.17, 0.99], [0, 1]], 28);
    }
    case 'lang-tru-luc-giac': {
      // Lăng trụ lục giác dài (beryl).
      const g = new THREE.CylinderGeometry(0.2, 0.2, 1, 6);
      g.translate(0, 0.5, 0);
      return phangMat(g);
    }
    case 'lang-tru-chop':
      // Lăng trụ lục giác có chóp (thạch anh).
      return phangMat(lathe([[0, 0], [0.2, 0], [0.2, 0.74], [0, 1]], 6));
  }
}

const CAM = new THREE.Color('#ff7a2a');
const TRANG = new THREE.Color('#ffffff');

export type TinhThe = {
  mesh: THREE.Mesh;
  /** Đặt dạng, màu, độ lớn và chỗ. Không cấp phát geometry trừ lần đầu gặp một dạng. */
  dat(dang: DangNuoi | null, mau: string | null, lon: number, cho: ChoDat): void;
  datBac(b: Bac): void;
  huy(): void;
};

export function taoTinhThe(bac: Bac): TinhThe {
  const hinh = new Map<DangVe, { g: THREE.BufferGeometry; cao: number }>();
  const layHinh = (d: DangVe) => {
    let h = hinh.get(d);
    if (!h) {
      const g = dungHinh(d);
      g.computeBoundingBox();
      h = { g, cao: g.boundingBox ? g.boundingBox.max.y - g.boundingBox.min.y : 1 };
      hinh.set(d, h);
    }
    return h;
  };

  const vlCao = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.06, metalness: 0, transmission: 0.6, thickness: 0.6, ior: 1.7,
    attenuationColor: new THREE.Color('#ffffff'), attenuationDistance: 0.9, specularIntensity: 1,
    emissive: '#000000', envMapIntensity: 1.4,
  });
  const vlRe = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.14, metalness: 0.08, transparent: true, opacity: 0.88,
    emissive: '#000000', envMapIntensity: 1.6,
  });
  const mesh = new THREE.Mesh(layHinh('tam-luc-giac').g, bac === 'cao' ? vlCao : vlRe);
  mesh.castShadow = true;
  mesh.visible = false;
  mesh.name = 'tinh-the';

  let mauCu = '';
  const mauDa = new THREE.Color();
  const tamEm = new THREE.Color();
  let sangCu = -1;

  function apMau(mau: string, sang: number) {
    if (mau !== mauCu) {
      mauCu = mau;
      mauDa.set(mau);
      vlCao.color.copy(mauDa).lerp(TRANG, 0.35);
      vlCao.attenuationColor.copy(mauDa);
      vlRe.color.copy(mauDa);
      sangCu = -1;
    }
    if (sang !== sangCu) {
      sangCu = sang;
      // Ánh màu đá rất nhẹ (để đá không chìm trong bóng) cộng sắc nóng đỏ khi còn nóng.
      tamEm.copy(mauDa).multiplyScalar(0.1).lerp(CAM, Math.min(1, sang) * 0.85);
      vlCao.emissive.copy(tamEm);
      vlRe.emissive.copy(tamEm);
    }
  }

  return {
    mesh,
    dat(dang, mau, lon, cho) {
      const thay = !!dang && dang !== 'khong' && !!mau && Number.isFinite(lon) && lon > 0.004;
      mesh.visible = thay;
      if (!thay) return;
      const h = layHinh(dang as DangVe);
      if (mesh.geometry !== h.g) mesh.geometry = h.g;
      apMau(mau!, cho.sang);
      const l = Math.min(1, lon);
      let sy: number;
      if (dang === 'boule' && cho.keoDai) {
        const ngang = cho.co * 0.62;
        sy = cho.co * l;
        mesh.scale.set(ngang * (0.55 + 0.45 * Math.min(1, l * 3)), Math.max(0.001, sy), ngang * (0.55 + 0.45 * Math.min(1, l * 3)));
      } else {
        const k = cho.co * (0.12 + 0.88 * l);
        sy = k;
        mesh.scale.setScalar(k);
      }
      const cao = h.cao * sy;
      mesh.position.set(cho.x, cho.neo === 'day' ? cho.y : cho.y - cao / 2, cho.z);
    },
    datBac(b) {
      mesh.material = b === 'cao' ? vlCao : vlRe;
    },
    huy() {
      mesh.removeFromParent();
      for (const h of hinh.values()) h.g.dispose();
      hinh.clear();
      vlCao.dispose();
      vlRe.dispose();
    },
  };
}

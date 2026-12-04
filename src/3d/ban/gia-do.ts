// Giá đỡ mẫu: đế nhung (đá rời khi nghỉ), nhíp (kẹp đá khi soi kính lúp), ổ nhẫn theo hình thức (chấu lộ / chấu che).
// P4 (V15): đai Lathe comfort-fit, ổ Lathe có thành và gờ, chấu là ống cong (không cạnh sắc), cả nhẫn gộp một
// geometry (một draw call); nhíp thép chải đùn có vát, đầu khía; đế nhung Lathe bo mép.
// Giữ mốc của V14 cho hoạt cảnh từ chối và khúc xạ kế: chấu lộ đỉnh móng 0,17 (≤ 0,28, dưới mặt bàn đá 0,3);
// chấu che móng to + thanh ngang ở y 0,36 phủ mép mặt bàn, đỉnh 0,44. Hàm nhan(h) trả dinh đúng như V14.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LOP, type HinhThuc, type NguCanh, type PhanCanh, type VatLieuChung } from '../hop-dong';
import { donNhom, vatLieuChungCua } from '../nen/vat-lieu';
import { DAY_LOT } from './ban-go';
import { bong } from './dung-cu/chung';

export type GiaDo = PhanCanh & {
  /** Dựng lại ổ nhẫn cho hình thức h (dùng lại cùng một nhóm). null = không gắn nhẫn (nhóm rỗng). */
  nhan(h: HinhThuc): { nhom: THREE.Group; dinh: number } | null;
  nhip: THREE.Group;
  de: THREE.Mesh;
  /** Nhóm ổ nhẫn (luôn cùng một đối tượng; khung thêm để lớp ghép gắn một lần). */
  nhomNhan: THREE.Group;
};

const v2 = (x: number, y: number) => new THREE.Vector2(x, y);
const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const eu = new THREE.Euler();
const vt = new THREE.Vector3();
const vs = new THREE.Vector3();

/** Áp vị trí, góc Euler, tỉ lệ vào geometry (để gộp). */
function dat(g: THREE.BufferGeometry, p: [number, number, number], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) {
  m4.compose(vt.set(...p), q.setFromEuler(eu.set(...r)), vs.set(...s));
  return g.applyMatrix4(m4);
}

/** Điểm (bán kính r, cao y) trên mặt phẳng hướng tâm góc g. */
const huongTam = (g: number, r: number, y: number) => new THREE.Vector3(Math.cos(g) * r, y, Math.sin(g) * r);

/** Đai nhẫn comfort-fit: mặt cắt siêu elip, mặt ngoài phẳng hơn, mặt trong vồng (đeo êm). Trục đai theo Z. */
function daiNhan(): THREE.BufferGeometry {
  const rc = 0.72;
  const a = 0.085; // nửa bề dày theo bán kính
  const b = 0.1; // nửa bề rộng theo trục
  const ds: THREE.Vector2[] = [];
  const N = 28;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const p = c >= 0 ? 0.4 : 0.8;
    ds.push(v2(rc + a * Math.sign(c) * Math.abs(c) ** p, b * Math.sign(s) * Math.abs(s) ** 0.45));
  }
  const g = new THREE.LatheGeometry(ds, 64);
  g.rotateX(Math.PI / 2);
  return g;
}

/** Ổ (giỏ) nhẫn: chén côn có thành dày và gờ trên bo tròn. */
function oNhan(): THREE.BufferGeometry {
  const ds = [
    v2(0.3, -0.675), v2(0.34, -0.668), v2(0.55, -0.43), v2(0.735, -0.215), v2(0.75, -0.195),
    v2(0.745, -0.175), v2(0.725, -0.165), v2(0.69, -0.175), v2(0.5, -0.4), v2(0.29, -0.635), v2(0.285, -0.66), v2(0.3, -0.675),
  ];
  return new THREE.LatheGeometry(ds, 48);
}

/** Một chấu: ống cong từ ổ lên ôm mép đá; đầu dưới chìm trong thành ổ, đầu trên chìm trong móng. */
function chau(g: number, ds: [number, number][], banKinh: number): THREE.BufferGeometry {
  const cong = new THREE.CatmullRomCurve3(ds.map(([r, y]) => huongTam(g, r, y)));
  return new THREE.TubeGeometry(cong, 20, banKinh, 8, false);
}

export function dungGiaDo(nc: NguCanh, vl: VatLieuChung): GiaDo {
  const giu = vatLieuChungCua(nc);
  const { kim, thepSang } = vl;

  // ---- Đế nhung giữ đá rời khi nghỉ (đặt trên tấm lót) ----
  const de = new THREE.Mesh(
    new THREE.LatheGeometry([
      v2(0, 0), v2(0.37, 0), v2(0.383, 0.01), v2(0.381, 0.03), v2(0.272, 0.308), v2(0.26, 0.332),
      v2(0.238, 0.341), v2(0.13, 0.332), v2(0, 0.328),
    ], 40),
    vl.nhung,
  );
  de.position.y = DAY_LOT;
  de.renderOrder = LOP.GIA_DO;
  de.name = 'de-nhung';
  bong(de);

  // ---- Nhíp thép chải, đầu khía (kẹp đá khi soi kính lúp) ----
  const nhip = new THREE.Group();
  nhip.name = 'nhip';
  {
    const DAY = 0.028;
    const tuyChon: THREE.ExtrudeGeometryOptions = {
      depth: DAY, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, curveSegments: 4,
    };
    const cang = (dau: 1 | -1) => {
      // Đường giữa càng (x, z) từ khớp tới mũi, nửa bề rộng giảm dần; mũi uốn vào trong.
      const tam: [number, number, number][] = [
        [2.28, 0.012, 0.03], [2.02, 0.07, 0.04], [1.4, 0.1, 0.038], [0.76, 0.1, 0.028], [0.62, 0.058, 0.02],
      ];
      const ngoai: THREE.Vector2[] = [];
      const trong: THREE.Vector2[] = [];
      for (let i = 0; i < tam.length; i++) {
        const a = tam[Math.max(0, i - 1)];
        const b = tam[Math.min(tam.length - 1, i + 1)];
        let nx = -(b[1] - a[1]);
        let ny = b[0] - a[0];
        const l = Math.hypot(nx, ny);
        nx /= l; ny /= l;
        if (ny < 0) { nx = -nx; ny = -ny; } // pháp tuyến hướng ra ngoài (z dương)
        const [x, z, w] = tam[i];
        ngoai.push(v2(x + nx * w, z + ny * w));
        trong.push(v2(x - nx * w, z - ny * w));
      }
      // Khía ở mặt trong gần mũi: răng cưa nhỏ giữa hai điểm trong cuối.
      const p = trong[trong.length - 1];
      const p0 = trong[trong.length - 2];
      const khia: THREE.Vector2[] = [];
      for (let k = 6; k >= 1; k--) {
        const t = (k * 0.022) / p.distanceTo(p0);
        const x = p.x + (p0.x - p.x) * t;
        const y = p.y + (p0.y - p.y) * t;
        khia.push(v2(x, y + (k % 2 ? 0.006 : 0)));
      }
      const vien = [...ngoai, p, ...khia.reverse(), ...trong.slice(0, -1).reverse()];
      const hinh = new THREE.Shape(vien.map((v) => v2(v.x, v.y * dau)));
      const g = new THREE.ExtrudeGeometry(hinh, tuyChon);
      g.rotateX(Math.PI / 2); // mặt phẳng hình → mặt phẳng xz, chiều đùn → −y
      g.translate(0, DAY / 2, 0);
      return g;
    };
    const khop = new THREE.CapsuleGeometry(0.03, 0.05, 4, 10).toNonIndexed();
    dat(khop, [2.29, 0, 0], [Math.PI / 2, 0, 0]);
    const gop = mergeGeometries([cang(1), cang(-1), khop], false);
    // Hai hàm tách theo trục đứng (y): kẹp trên và dưới gờ đá (gờ mỏng theo y), không kẹp ngang xuyên thân đá.
    // Lớp ghép (index.ts) dời nhíp theo x để mũi chạm đúng mép gờ của viên đá đang bày.
    gop?.rotateX(-Math.PI / 2);
    const mNhip = new THREE.Mesh(gop ?? new THREE.BufferGeometry(), thepSang);
    mNhip.renderOrder = LOP.GIA_DO;
    mNhip.castShadow = false;
    nhip.add(mNhip);
  }

  // ---- Ổ nhẫn ----
  const nhan = new THREE.Group();
  nhan.name = 'nhan';
  function dungNhan(h: HinhThuc) {
    donNhom(nhan, giu);
    const coNhan = h === 'gan-lo' || h === 'gan-che';
    if (!coNhan) return null;
    const che = h === 'gan-che';
    const phan: THREE.BufferGeometry[] = [];
    phan.push(dat(daiNhan(), [0, -1.37, 0], [0, 0.45, 0]));
    phan.push(oNhan());
    for (let i = 0; i < 4; i++) {
      const g = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const c = Math.cos(g);
      const s = Math.sin(g);
      if (che) {
        // Chấu che: chấu to, móng to và thanh ngang phủ kín mép mặt bàn (vì vậy không áp được lên khúc xạ kế).
        phan.push(chau(g, [[0.56, -0.46], [0.8, -0.26], [0.96, 0], [0.97, 0.2], [0.92, 0.33], [0.84, 0.36]], 0.05));
        phan.push(dat(new THREE.SphereGeometry(0.16, 20, 12), [c * 0.42, 0.36, s * 0.42], [0, 0, 0], [1, 0.5, 1]));
        const thanh = new THREE.CapsuleGeometry(0.038, 0.42, 4, 10);
        thanh.rotateZ(Math.PI / 2); // trục dọc theo x
        phan.push(dat(thanh, [c * 0.65, 0.36, s * 0.65], [0, -g, 0], [1, 0.75, 1.2]));
      } else {
        // Chấu lộ: chấu ngoài gờ, móng nhỏ ôm mép vương miện, đỉnh móng 0,17 (dưới mặt bàn 0,3),
        // nên úp lên lăng kính thì mặt bàn chạm kính trước, chấu không đâm xuyên.
        phan.push(chau(g, [[0.56, -0.46], [0.86, -0.3], [1.02, -0.12], [1.03, 0.02], [0.98, 0.1], [0.92, 0.13]], 0.042));
        phan.push(dat(new THREE.SphereGeometry(0.08, 16, 10), [c * 0.92, 0.13, s * 0.92], [0, 0, 0], [1, 0.5, 1]));
      }
    }
    const gop = mergeGeometries(phan, false);
    for (const p of phan) p.dispose();
    if (gop) {
      const m = new THREE.Mesh(gop, kim);
      m.castShadow = true;
      m.receiveShadow = true;
      m.renderOrder = LOP.GIA_DO;
      nhan.add(m);
    }
    const dinh = che ? 0.36 + 0.16 * 0.5 : 0.13 + 0.08 * 0.5;
    return { nhom: nhan, dinh };
  }

  return {
    de, nhip, nhomNhan: nhan,
    nhan: dungNhan,
    huy() {
      donNhom(nhan, giu);
      donNhom(nhip, giu);
      de.geometry.dispose();
    },
  };
}

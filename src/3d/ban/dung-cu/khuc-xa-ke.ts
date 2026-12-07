// Khúc xạ kế (P3, V15; đợt hiệu ứng 3D 3.4, A6): hộp nhựa đen bo cạnh trên đế cao su, tấm thép có bán trụ thuỷ tinh
// ở giữa (mặt phẳng trên cùng ở MAT_LANG_KINH, đá úp lên đây), giọt dầu tiếp xúc hình chỏm cầu (loang thành màng khi
// đá chạm), nắp tách riêng lật quanh bản lề mép sau, thị kính chếch 35° ở bên phải có vòng kính phân cực tháo/lắp
// được, núm thang ở mặt trước quay theo sợi chỉ, đèn rời bên trái chiếu một chùm sáng nón vào cửa sau.
// Bậc Cao: lăng kính dùng transmission khi đang dùng (RT transmission chỉ chạy ở chế độ này). Bậc Thấp: không chùm sáng.
// Chuyển động (nắp, giọt loang) chỉ khi người chơi thao tác; giảm chuyển động: tới trạng thái cuối ngay.
// Draw call khi dùng: thân (gồm cao su) 1, nắp 1, thép 1, núm 1, vòng phân cực 1 (ẩn khi tháo), lăng kính + lọ 1,
// giọt 1, kính đèn 1, chùm sáng 1 (một lượt, ẩn ở Thấp), bóng 1 = 10. Khi nghỉ (v6, 3D-Đ9): giọt dầu và chùm sáng ẩn
// (chỉ nhỏ dầu, bật đèn lúc đo), thân + nắp và thép + núm gộp (chung.ts) → 5.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Bac, DungCu3D, NguCanh, VatLieuChung } from '../../hop-dong';
import { tween } from '../../nen/hoat-canh';
import { bong, bongDuoi, dat, gop, goiDungCu, khongBong, luoi, taoVatLieuRieng } from './chung';

/** Độ cao mặt lăng kính (toạ độ cục bộ của dụng cụ, tỉ lệ 1). Mốc của V14: máy quay, từ chối dùng số này. */
export const MAT_LANG_KINH = 0.66;

const MAU_DEN = { natri: new THREE.Color('#ffb52e'), trang: new THREE.Color('#fff4e6') } as const;

/** Bản lề nắp: mép sau của tấm thép (z), nắp dài NAP_DAI về phía trước khi đậy. */
const BAN_LE_Z = -0.29;
const NAP_DAI = 0.58;
/** Góc nắp mở (rad, ngả ra sau quá phương đứng). */
const NAP_MO = -1.9;
/** Thời lượng lật nắp (ms). */
const MS_NAP = 280;

/** Trục ống thị kính (ống quay −0,96 rad quanh z): hướng lên-phải, và tâm chén mắt. */
const GOC_ONG = -0.96;
const TRUC_ONG = new THREE.Vector3(-Math.sin(GOC_ONG), Math.cos(GOC_ONG), 0);
const CHEN_MAT = new THREE.Vector3(1.47, 0.86, 0.16);

/** Núm thang: một vòng ứng với chừng này chiết suất (quy ước trình bày). */
const VONG_NUM = 0.25;
const THANG_DAU = 1.3;

export type KhucXaKe3D = DungCu3D & {
  matLangKinh: number;
  datDen(d: 'natri' | 'trang'): void;
  /** Khoảnh khắc 'cham': giọt dầu loang thành màng dưới mặt đá (≤ 350 ms; giảm chuyển động: tức thì). */
  cham(): void;
  /** Vật liệu kính đèn natri (vòng vẽ của lớp ghép đổi độ sáng theo chế độ). */
  vlDenNatri: THREE.MeshStandardMaterial;
  /**
   * Đậy/mở nắp (bài Kiểm định 2: đậy nắp khi đọc). `caoDa`: đỉnh viên đá cao hơn mặt lăng kính bao nhiêu (đơn vị
   * cục bộ); nắp đậy tựa lên đá, không xuyên qua. 280 ms; giảm chuyển động: tức thì.
   */
  datNap(dong: boolean, caoDa?: number): void;
  /** Kính phân cực ở thị kính: góc truyền (độ), null = tháo ra (vòng ẩn). */
  datKinhPhanCuc(gocDo: number | null): void;
  /** Núm thang quay theo sợi chỉ (chiết suất đang đọc). */
  datChi(chi: number): void;
};

/** Chỏm cầu bán kính đáy R, cao h (Lathe, đáy phẳng ở y = 0). */
function chomCau(R: number, h: number, doan = 8): THREE.BufferGeometry {
  const rho = (R * R + h * h) / (2 * h);
  const phiMax = Math.asin(Math.min(1, R / rho));
  const ds: THREE.Vector2[] = [];
  for (let i = doan; i >= 0; i--) {
    const phi = (i / doan) * phiMax;
    ds.push(new THREE.Vector2(Math.max(1e-4, rho * Math.sin(phi)), h - rho * (1 - Math.cos(phi))));
  }
  return new THREE.LatheGeometry(ds, 28);
}

/** Gộp hình có thuộc tính màu đỉnh (gop() của chung.ts bỏ màu). */
function gopMau(ds: [THREE.BufferGeometry, string][]): THREE.BufferGeometry {
  const c = new THREE.Color();
  const hs = ds.map(([g, mau]) => {
    for (const ten of Object.keys(g.attributes)) if (ten !== 'position' && ten !== 'normal' && ten !== 'uv') g.deleteAttribute(ten);
    c.set(mau).convertSRGBToLinear();
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3));
    g.clearGroups();
    return g;
  });
  const kq = mergeGeometries(hs, false);
  for (const g of hs) g.dispose();
  return kq ?? new THREE.BufferGeometry();
}

/** Texture dải sáng cho chùm nón: sáng ở miệng đèn (v = 0, đáy canvas), nhạt dần về phía thân (v = 1). */
function veChum(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d')!;
  const doc = g.createLinearGradient(0, 0, 0, 64);
  doc.addColorStop(0, 'rgba(255,255,255,0)');
  doc.addColorStop(0.4, 'rgba(255,255,255,0.35)');
  doc.addColorStop(1, 'rgba(255,255,255,0.9)');
  g.fillStyle = doc;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function dungKhucXaKe(nc: NguCanh, vl: VatLieuChung): KhucXaKe3D {
  const r = taoVatLieuRieng(vl);
  const nhua = r.nhuaDen;
  const thepSang = r.thepSang;
  const g = new THREE.Group();

  // Thân, hộp đèn rời, ống thị kính, và phần cao su (chân đế, chén mắt, nắp lọ): cùng nhựa đen, một mesh (v6, 3D-Đ9:
  // cao su đổi sang nhựa đen, khác nhẹ về độ bóng, bớt một lần vẽ).
  const than = luoi(gop([
    dat(new RoundedBoxGeometry(2.0, 0.5, 1.2, 3, 0.08), [0, 0.28, 0]),
    dat(new RoundedBoxGeometry(0.3, 0.36, 0.3, 2, 0.05), [-1.4, 0.18, 0]), // đèn LED rời
    dat(new THREE.CylinderGeometry(0.12, 0.14, 0.62, 24), [1.18, 0.66, 0.16], [0, 0, GOC_ONG]), // ống thị kính
    ...[[-0.85, -0.5], [0.85, -0.5], [-0.85, 0.5], [0.85, 0.5]].map(([x, z]) => dat(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), [x, 0.015, z])),
    dat(new THREE.CylinderGeometry(0.16, 0.13, 0.12, 24), [CHEN_MAT.x, CHEN_MAT.y, CHEN_MAT.z], [0, 0, GOC_ONG]), // chén mắt
    dat(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 16), [-0.68, 0.84, 0.36]), // nắp lọ
  ]), nhua, 'than');

  // Nắp: mesh riêng, gốc ở bản lề (mép sau), nắp chìa về phía trước (+z) khi đậy. Cùng vật liệu nhựa của thân.
  const napHinh = new RoundedBoxGeometry(0.78, 0.04, NAP_DAI, 2, 0.015);
  napHinh.translate(0, 0, NAP_DAI / 2);
  const nap = luoi(napHinh, nhua, 'nap');
  nap.position.set(0, MAT_LANG_KINH + 0.025, BAN_LE_Z);
  nap.rotation.x = NAP_MO;

  // Thép sáng: tấm mặt trên, vành thị kính, trục bản lề.
  const thep = luoi(gop([
    dat(new RoundedBoxGeometry(0.9, 0.06, 0.72, 2, 0.02), [0, 0.55, 0]),
    dat(new THREE.CylinderGeometry(0.145, 0.145, 0.06, 24), [1.38, 0.8, 0.16], [0, 0, GOC_ONG]),
    dat(new THREE.CylinderGeometry(0.018, 0.018, 0.8, 10), [0, MAT_LANG_KINH + 0.025, BAN_LE_Z], [0, 0, Math.PI / 2]),
  ]), thepSang, 'thep');

  // Núm thang: trụ có khía (khía cho thấy núm đang quay), trục theo z ở mặt trước thân.
  const khia: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.08, 0.08, 0.06, 20)];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    khia.push(dat(new THREE.BoxGeometry(0.016, 0.062, 0.018), [Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08], [0, -a, 0]));
  }
  khia.push(dat(new THREE.BoxGeometry(0.014, 0.012, 0.06), [0, 0.034, 0.045])); // vạch chỉ trên mặt núm
  const numHinh = gop(khia);
  numHinh.rotateX(Math.PI / 2);
  const num = luoi(numHinh, thepSang, 'num');
  num.position.set(0.7, 0.3, 0.62);

  // Vòng kính phân cực ở thị kính: vành thép + tai vặn, quay quanh trục ống. Ẩn khi tháo (bài: tháo kính phân cực
  // khi tìm vạch, gắn lại khi đọc lưỡng chiết).
  const vongHinh = gop([
    new THREE.TorusGeometry(0.15, 0.018, 8, 40).rotateX(Math.PI / 2),
    dat(new THREE.BoxGeometry(0.05, 0.03, 0.06), [0, 0, 0.175]),
  ]);
  const vongPC = luoi(vongHinh, thepSang, 'vongPC');
  const vongNhom = new THREE.Group();
  vongNhom.position.copy(CHEN_MAT).addScaledVector(TRUC_ONG, 0.075);
  vongNhom.rotation.z = GOC_ONG;
  vongNhom.add(vongPC);
  vongPC.visible = false;

  // Lăng kính (bán trụ N-LaSF, mặt phẳng ngửa lên ở MAT_LANG_KINH) và lọ dung dịch nâu: một mesh, màu theo đỉnh.
  const trU = new THREE.CylinderGeometry(0.16, 0.16, 0.5, 32, 1, false, -Math.PI / 2, Math.PI);
  trU.rotateX(Math.PI / 2);
  const matPhang = new THREE.PlaneGeometry(0.32, 0.5);
  matPhang.rotateX(-Math.PI / 2);
  const lo = new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(0.075, 0), new THREE.Vector2(0.085, 0.02), new THREE.Vector2(0.085, 0.2),
    new THREE.Vector2(0.06, 0.25), new THREE.Vector2(0.045, 0.27), new THREE.Vector2(0.045, 0.3),
  ], 20);
  const hinhKinh = gopMau([
    [dat(trU, [0, MAT_LANG_KINH, 0]), '#e3f1fb'],
    [dat(matPhang, [0, MAT_LANG_KINH, 0]), '#e3f1fb'],
    [dat(lo, [-0.68, 0.53, 0.36]), '#4a2a12'],
  ]);
  const vlKinhThuong = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', vertexColors: true, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.55, ior: 1.88,
    envMapIntensity: 2.6, clearcoat: 1, clearcoatRoughness: 0.04, depthWrite: false,
    emissive: MAU_DEN.natri.clone(), emissiveIntensity: 0,
  });
  // Bậc Cao, đang dùng: thuỷ tinh thật (transmission). Hai vật liệu riêng để đổi không phải biên dịch lại giữa chừng.
  const vlKinhTx = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', vertexColors: true, roughness: 0.04, metalness: 0, transmission: 1, thickness: 0.3, ior: 1.88,
    envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.04, emissive: MAU_DEN.natri.clone(), emissiveIntensity: 0,
  });
  const langKinh = luoi(hinhKinh, vlKinhThuong, 'langKinh');

  // Giọt dầu tiếp xúc: chỏm cầu nhỏ trên mặt lăng kính; chạm đá thì loang rộng, dẹt lại (giữ thể tích r²h).
  const vlGiot = new THREE.MeshPhysicalMaterial({
    color: '#fff3c4', roughness: 0, transparent: true, opacity: 0.5, envMapIntensity: 2.4, clearcoat: 1, depthWrite: false,
  });
  const giot = luoi(chomCau(0.075, 0.028), vlGiot, 'giot');
  giot.position.y = MAT_LANG_KINH + 0.001;
  giot.visible = false; // chỉ có dầu khi đang dùng (khiDoi); Xưởng tự đặt qua boPhan.giot

  // Kính đèn LED, hướng vào cửa sau của thân.
  const denNatri = new THREE.MeshStandardMaterial({ color: '#2b2010', emissive: MAU_DEN.natri, emissiveIntensity: 2.2 });
  const kinhDen = luoi(new THREE.CircleGeometry(0.1, 24), denNatri, 'denNatri');
  kinhDen.rotation.y = Math.PI / 2;
  kinhDen.position.set(-1.245, 0.22, 0);
  kinhDen.userData.boQuaSang = true; // màu đèn do datDen, độ sáng do lớp ghép

  // Chùm sáng nón từ đèn tới cửa sau của thân (cộng sáng, không ghi độ sâu). Bậc Cao có bloom làm loé thêm.
  const vlChum = new THREE.MeshBasicMaterial({
    color: MAU_DEN.natri.clone().multiplyScalar(0.55), map: veChum(), transparent: true, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    // Cộng sáng không phụ thuộc thứ tự: vẽ hai mặt một lượt (trong suốt DoubleSide mặc định vẽ hai lượt).
    forceSinglePass: true,
  });
  const chumHinh = new THREE.CylinderGeometry(0.15, 0.095, 0.25, 24, 1, true);
  chumHinh.rotateZ(-Math.PI / 2); // trục theo +x: đáy hẹp (miệng đèn, v = 0) ở x âm, miệng rộng ở cửa thân
  const chum = luoi(chumHinh, vlChum, 'chum');
  chum.position.set(-1.12, 0.22, 0);
  chum.userData.boQuaSang = true;
  chum.userData.boQuaHop = true;
  chum.userData.texRieng = true;

  g.add(than, nap, thep, num, vongNhom, langKinh, giot, kinhDen, chum, bongDuoi(nc, 3.0, 1.5, 'chu-nhat', 0.55));
  bong(g);
  khongBong(giot, langKinh, kinhDen, chum);

  let den: 'natri' | 'trang' = 'natri';
  let bac: Bac = nc.bac;
  let trangThai: 'nghi' | 'dang-dung' | 'cat' = 'nghi';
  let loang: { huy(): void } | null = null;
  let latNap: { huy(): void } | null = null;
  let gocNap = NAP_MO;

  const datGiot = (s: number) => {
    giot.scale.set(s, 1 / (s * s), s);
    vlGiot.opacity = 0.5 - (s - 1) * 0.25;
    nc.yeuCauVe();
  };
  const apNap = (a: number) => {
    gocNap = a;
    nap.rotation.x = a;
    nc.yeuCauVe();
    nc.yeuCauBong();
  };
  /** Ánh đèn đi qua lăng kính khi đang dùng; chùm nón chỉ khi đang dùng, ẩn ở Thấp; transmission chỉ ở Cao khi đang dùng. */
  const apBac = () => {
    const dung = trangThai === 'dang-dung';
    const tx = bac === 'cao' && dung;
    const m = tx ? vlKinhTx : vlKinhThuong;
    if (langKinh.material !== m) langKinh.material = m;
    vlKinhThuong.emissiveIntensity = vlKinhTx.emissiveIntensity = dung ? 0.18 : 0;
    chum.visible = bac !== 'thap' && dung;
    nc.yeuCauVe();
  };

  // Biên dịch sẵn vật liệu transmission (bậc Cao) với đèn của cảnh thật: lần đầu dùng không giật.
  const bienDichTx = () => {
    if (bac !== 'cao') return;
    try {
      const tam = new THREE.Scene();
      const m = new THREE.Mesh(hinhKinh, vlKinhTx);
      tam.add(m);
      void nc.renderer.compileAsync(tam, nc.may, nc.canh).catch(() => undefined);
    } catch { /* không biên dịch trước được: biên dịch lúc dùng */ }
  };
  bienDichTx();

  const dc = goiDungCu(nc, 'khuc-xa-ke', g, {
    boPhan: { langKinh, giot, nap, thiKinh: than, denNatri: kinhDen, num, vongPC, chum },
    khiDoi(t) {
      trangThai = t;
      giot.visible = t === 'dang-dung';
      if (t !== 'dang-dung') {
        loang?.huy(); loang = null; datGiot(1);
        latNap?.huy(); latNap = null; apNap(NAP_MO);
        vongPC.visible = false;
      }
      apBac();
    },
    huy() {
      loang?.huy();
      latNap?.huy();
      // vlKinhTx có thể không gắn vào mesh lúc huỷ: dispose riêng.
      if (langKinh.material !== vlKinhTx) vlKinhTx.dispose();
      if (langKinh.material !== vlKinhThuong) vlKinhThuong.dispose();
    },
  });
  apBac();

  return {
    ...dc,
    matLangKinh: MAT_LANG_KINH,
    vlDenNatri: denNatri,
    doiBac(b: Bac) {
      if (b === bac) return;
      bac = b;
      bienDichTx();
      apBac();
    },
    datDen(d) {
      if (d === den) return;
      den = d;
      denNatri.emissive.copy(MAU_DEN[d]);
      vlChum.color.copy(MAU_DEN[d]).multiplyScalar(0.55);
      vlKinhThuong.emissive.copy(MAU_DEN[d]);
      vlKinhTx.emissive.copy(MAU_DEN[d]);
      nc.yeuCauVe();
    },
    cham() {
      loang?.huy();
      datGiot(1);
      loang = tween(nc, 320, (p) => datGiot(1 + 0.75 * p));
    },
    datNap(dong, caoDa = 0.32) {
      // Đậy: nắp nằm ngang (0) hoặc tựa trên đỉnh đá ở giữa lăng kính (cách bản lề −BAN_LE_Z).
      const dich = dong ? -Math.atan2(Math.max(0, caoDa) + 0.01, -BAN_LE_Z) : NAP_MO;
      if (Math.abs(dich - gocNap) < 1e-4) return;
      latNap?.huy();
      const tu = gocNap;
      latNap = tween(nc, MS_NAP, (p) => apNap(tu + (dich - tu) * p));
    },
    datKinhPhanCuc(gocDo) {
      const hien = gocDo != null;
      const ry = hien ? (gocDo * Math.PI) / 180 : 0;
      if (vongPC.visible === hien && vongPC.rotation.y === ry) return;
      vongPC.visible = hien;
      vongPC.rotation.y = ry;
      nc.yeuCauVe();
    },
    datChi(chi) {
      const a = ((chi - THANG_DAU) / VONG_NUM) * Math.PI * 2;
      if (num.rotation.z === a) return;
      num.rotation.z = a;
      nc.yeuCauVe();
    },
  };
}

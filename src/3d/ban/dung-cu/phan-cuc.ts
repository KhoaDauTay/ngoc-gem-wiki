// Kính phân cực để bàn (P3, V15; đợt hiệu ứng 3D 3.5, A6): đế hộp nhựa có đèn, tấm phân cực dưới đứng yên (vân chỉ
// phương dao động), đĩa mẫu xoay riêng có vạch khắc 0/90/180/270° (sáng lên khi qua góc tắt), cột thép, tấm phân tích
// trên vành tròn. Tấm trên xoay được (datGocTren, quyết định 3: mặc định bắt chéo 90°, nấc khoá ở UI) có tai vặn.
// Trường tối thật: cửa sáng của đế đi qua hai tấm nên sáng theo cos²α (α = góc tấm trên so với tấm dưới; bắt chéo
// gần tắt hẳn, song song sáng đủ). Độ sáng riêng của viên đá giữa hai kính do vật liệu đá (A3) tính theo
// doSangPhanCucDu; nhờ trường tối, đá sáng/tối hiện rõ trên nền đen thay vì một mảng phẳng.
// Mọi thứ nằm DƯỚI tấm trên mà ánh sáng của nó đi qua tấm dưới (cửa sáng, phản chiếu trên tấm dưới, vân tấm dưới)
// tối theo cùng hệ số cos²α; độ sáng trường KHÔNG theo độ sáng của đá (bản V15 cho cửa sáng sáng lên khi đá sáng: sai,
// nền phải tối đều quanh đá). Cửa sáng tự đặt cường độ ngay trước khi vẽ (onBeforeRender) nên lớp ghép ghi đè
// emissiveIntensity cũng không đổi được trường.
// Thang 0–90° khắc trên vành tấm trên (vạch mỗi 10°, vạch dài ở hai nấc khoá 0° song song và 90° bắt chéo), tai vặn
// là kim chỉ: ở phía trước khi bắt chéo, quay sang phải khi song song.
// Tấm trên gần trong để máy quay nhìn từ trên vẫn thấy mẫu.
// Draw call: đế 1, cửa sáng 1, tấm dưới (kèm vân) 1, tấm trên (kèm vân) 1, thép tĩnh 1, đĩa xoay 1, vạch khắc 1,
// tai vặn 1, thang 1, bóng 1 = 10; khi nghỉ thép tĩnh, đĩa, tai vặn gộp một lần, vạch và thang gộp một lần (7);
// đang dùng thêm cần + quả cầu hội tụ (#20) = 12.
// v5 (3D-Đ9): vân chỉ phương vẽ chung texture với tấm lọc (veTamLoc), bớt hai lần vẽ trong suốt.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { DungCu3D, NguCanh, VatLieuChung } from '../../hop-dong';
import { tween } from '../../nen/hoat-canh';
import { bong, bongDuoi, dat, gop, goiDungCu, khongBong, luoi, taoVatLieuRieng } from './chung';

/** Độ cao mặt đĩa mẫu (toạ độ cục bộ, tỉ lệ 1): lớp ghép đặt đáy mẫu (hoặc đai nhẫn) ở đây. */
export const MAT_DIA_PC = 0.47;
/** Độ cao tấm phân tích trên. */
export const TAM_TREN_PC = 1.9;

/** Độ sáng còn lại của trường khi bắt chéo (tấm phân cực thật không tắt hẳn; giữ thấy được đế). */
const TRUONG_TOI = 0.05;
/** Độ sáng trường theo góc tấm trên (độ): cos²α, sàn TRUONG_TOI. */
export const sangTruong = (gocDo: number) => {
  const c = Math.cos((gocDo * Math.PI) / 180);
  return TRUONG_TOI + (1 - TRUONG_TOI) * c * c;
};

export type PhanCuc3D = DungCu3D & {
  /** Góc tấm phân tích trên so với tấm dưới (độ): 90 = bắt chéo (mặc định), 0 = song song. Không hoạt cảnh. */
  datGocTren(gocDo: number): void;
  /**
   * Giữ chữ ký V15. Độ sáng của đá giữa hai kính KHÔNG đổi độ sáng trường (nền tối đều quanh đá); đá sáng/tối do vật
   * liệu đá (A3). Hàm chỉ yêu cầu vẽ lại.
   */
  datSang(s: number): void;
  /** Góc xoay của đĩa mẫu (rad), cùng góc xoay mẫu. */
  datGoc(rad: number): void;
  /** Vạch khắc loé lên một nhịp khi đá qua góc tắt (≤ 300 ms; giảm chuyển động: không loé dần, chỉ sáng rồi tắt). */
  loeVach(): void;
  /** Vật liệu cửa sáng. Cường độ do dụng cụ tự đặt trước mỗi lần vẽ; lớp ghép không cần (và không nên) ghi. */
  vlSang: THREE.MeshStandardMaterial;
  /**
   * Quả cầu hội tụ (#20): hạ (true) / cất (false), cần quay vào giữa và hạ xuống trong MS_CAU (giảm chuyển động: tức
   * thì). `khiDoi(tien)` gọi mỗi khung với tiến độ 0–1 (cho TrangThaiThiKinh.cauHoiTu.tien). Ngoài chế độ dùng: cất.
   */
  datCauHoiTu(bat: boolean, khiDoi?: (tien: number) => void): void;
};

/** Quả cầu hội tụ: góc cần lúc cất (rad, quay sang sau), độ cao cất / hạ, thời lượng hạ (ms). */
const CAU_GOC_CAT = 1.25;
const CAU_Y_CAT = TAM_TREN_PC - 0.12;
const CAU_Y_HA = TAM_TREN_PC - 0.32;
export const MS_CAU = 250;

/** Màu tấm lọc (sRGB 0–255). */
const MAU_LOC = '34,37,46';
/** Độ sáng tự phát của vân (bằng độ đục 0,9 của lớp vân không chiếu sáng bản cũ). */
const PHAT_VAN = 0.9;

/**
 * Tấm lọc và vân chỉ phương trên một texture (map và emissiveMap của mặt trụ): nền màu tấm với alpha = độ đục `duc`,
 * vạch mảnh song song + mũi tên hai đầu (không chữ) phủ lên trong vùng bán kính [trong, ngoai] (phần của bán kính
 * texture). Mặt đáy CylinderGeometry: u theo z, v theo x, nên `theoZ` = vạch chạy theo trục z thế giới là vạch ngang
 * trên canvas. Vạch nhân độ đục 0,9 của vật liệu vân cũ.
 */
function veTamLoc(duc: number, theoZ: boolean, trong: number, ngoai: number): THREE.CanvasTexture {
  const N = 256, T = N / 2;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!;
  g.fillStyle = `rgba(${MAU_LOC},${duc})`;
  g.fillRect(0, 0, N, N);
  g.save();
  g.beginPath();
  g.arc(T, T, T * ngoai, 0, Math.PI * 2);
  if (trong > 0) g.arc(T, T, T * trong, 0, Math.PI * 2, true);
  g.clip('evenodd');
  g.translate(T, T);
  if (theoZ) g.rotate(Math.PI / 2);
  g.scale(ngoai, ngoai);
  g.translate(-T, -T);
  g.strokeStyle = 'rgba(255,255,255,0.081)';
  g.lineWidth = 2;
  for (let x = 4; x < N; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, N); g.stroke(); }
  g.strokeStyle = g.fillStyle = 'rgba(255,236,190,0.72)';
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(T, 24); g.lineTo(T, 232); g.stroke();
  for (const [y, h] of [[14, 1], [242, -1]]) {
    g.beginPath(); g.moveTo(T, y); g.lineTo(T - 13, y + 22 * h); g.lineTo(T + 13, y + 22 * h); g.fill();
  }
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function dungPhanCuc(nc: NguCanh, vl: VatLieuChung): PhanCuc3D {
  const r = taoVatLieuRieng(vl);
  const g = new THREE.Group();

  // Đế hộp đèn nhựa xám đen + chân cột.
  const de = luoi(gop([
    dat(new RoundedBoxGeometry(2.5, 0.34, 2.3, 3, 0.07), [0, 0.17, 0]),
    dat(new RoundedBoxGeometry(0.34, 0.12, 0.34, 2, 0.04), [-1.35, 0.4, 0]),
  ]), r.nhuaDen, 'de');

  // Cửa sáng của đèn đế.
  const sangKinhPC = new THREE.MeshStandardMaterial({ color: '#2a2720', emissive: '#fff1d6', emissiveIntensity: 0.35 });
  const cuaSang = luoi(new THREE.CircleGeometry(0.95, 48), sangKinhPC, 'cuaSang');
  cuaSang.rotation.x = -Math.PI / 2;
  cuaSang.position.y = 0.342;

  // Tấm lọc: dưới tối (polarizer); trên gần trong (analyzer) vật liệu riêng, chỉ còn chút phản xạ, để nhìn từ trên
  // không làm tối thêm mẫu (giữ tương phản tắt/sáng sin²2θ). Màu, độ đục và vân chỉ phương nằm trong texture
  // (veTamLoc); vân tự phát sáng (emissiveMap cùng texture) như lớp vân không chiếu sáng của bản cũ.
  // Vân: dưới dọc (0°, theo z), cả mặt tấm; trên ngang (90°, theo x), chỉ một vòng mảnh (0,8–0,96) nên không che mẫu.
  const texLoc = veTamLoc(0.42, true, 0, 0.98);
  const texLocTren = veTamLoc(0.15, false, 0.8 / 0.98, 0.96 / 0.98);
  const vlLoc = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', map: texLoc, emissive: '#ffffff', emissiveMap: texLoc, emissiveIntensity: PHAT_VAN,
    roughness: 0.12, metalness: 0, transparent: true, clearcoat: 0.6, envMapIntensity: 1.2, depthWrite: false,
  });
  const vlLocTren = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', map: texLocTren, emissive: '#ffffff', emissiveMap: texLocTren, emissiveIntensity: PHAT_VAN,
    roughness: 0.08, metalness: 0, transparent: true, clearcoat: 1, envMapIntensity: 1.2, depthWrite: false,
  });
  const loc = luoi(new THREE.CylinderGeometry(1.0, 1.0, 0.025, 48).translate(0, 0.37, 0), vlLoc, 'tamLoc');
  const locTren = luoi(new THREE.CylinderGeometry(0.98, 0.98, 0.012, 48).translate(0, TAM_TREN_PC, 0), vlLocTren, 'tamLocTren');
  loc.userData.texRieng = locTren.userData.texRieng = true; // huy() của goiDungCu dispose map
  // Nhóm xoay của tấm trên (quanh trục đứng qua tâm): tấm (kèm vân), tai vặn có khía.
  const tren = new THREE.Group();

  // Thép tĩnh: cột, tay đỡ, vành tấm trên, vành tấm dưới.
  const vanhTren = new THREE.TorusGeometry(1.0, 0.04, 10, 64);
  vanhTren.rotateX(Math.PI / 2);
  const vanhDuoi = new THREE.TorusGeometry(1.02, 0.03, 8, 64);
  vanhDuoi.rotateX(Math.PI / 2);
  const thep = luoi(gop([
    dat(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 16), [-1.35, 1.2, 0]),
    dat(new RoundedBoxGeometry(0.42, 0.07, 0.12, 2, 0.025), [-1.17, TAM_TREN_PC, 0]),
    dat(vanhTren, [0, TAM_TREN_PC, 0]),
    dat(vanhDuoi, [0, 0.37, 0]),
  ]), r.thepSang, 'thep');

  // Đĩa mẫu xoay: vành thép mỏng trên tấm dưới, mang bốn vạch khắc.
  const dia = new THREE.Group();
  dia.position.y = MAT_DIA_PC - 0.02;
  const vanhDia = new THREE.TorusGeometry(0.62, 0.022, 8, 56);
  vanhDia.rotateX(Math.PI / 2);
  const diaM = luoi(gop([
    vanhDia,
    dat(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10), [0.62, -0.06, 0]),
    dat(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10), [-0.62, -0.06, 0]),
  ]), r.thepSang, 'diaMau'); // v5 (3D-Đ9): cùng thép sáng với cột, vành: khi nghỉ gộp chung một lần vẽ
  // Vạch khắc trên đĩa và thang trên vành tấm trên chung một vật liệu (khi nghỉ gộp một lần vẽ, 3D-Đ9). Chỉ vạch đĩa
  // loé: emissiveMap 2×1 (trái đen, phải trắng), uv của vạch đĩa trỏ ô trắng, uv của thang trỏ ô đen.
  const texVach = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255, 255, 255, 255, 255]), 2, 1, THREE.RGBAFormat);
  texVach.magFilter = texVach.minFilter = THREE.NearestFilter;
  texVach.needsUpdate = true;
  const uvHang = (h: THREE.BufferGeometry, u: number) => {
    const uv = h.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u, 0.5);
    return h;
  };
  const vlVach = new THREE.MeshStandardMaterial({
    color: '#ece4cf', emissive: '#ffe7a8', emissiveMap: texVach, emissiveIntensity: 0, roughness: 0.42, metalness: 0.1,
  });
  const vach = luoi(uvHang(gop([0, 1, 2, 3].map((i) => {
    const a = (i * Math.PI) / 2;
    return dat(new THREE.BoxGeometry(0.16, 0.012, 0.03), [Math.cos(a) * 0.72, 0.012, -Math.sin(a) * 0.72], [0, a, 0]);
  })), 0.75), vlVach, 'vach');
  dia.add(diaM, vach);

  // Tai vặn của tấm trên: khối thép có khía ở vành, phía trước (người chơi vặn ở đây).
  const khia: THREE.BufferGeometry[] = [dat(new RoundedBoxGeometry(0.2, 0.06, 0.16, 2, 0.02), [0, TAM_TREN_PC, 1.08])];
  for (let i = 0; i < 5; i++) khia.push(dat(new THREE.BoxGeometry(0.014, 0.07, 0.17), [-0.08 + i * 0.04, TAM_TREN_PC, 1.08]));
  const taiVan = luoi(gop(khia), r.thepSang, 'taiVan');
  tren.add(locTren, taiVan);

  // Thang 0–90° khắc trên mặt vành tấm trên (tĩnh). Góc g của tấm trên ứng với vị trí tai vặn quay (90 − g)° từ phía
  // trước (+z) sang phải (+x): vạch g ở (sin a, cos a)·R, a = 90° − g.
  const thang: THREE.BufferGeometry[] = [];
  for (let gd = 0; gd <= 90; gd += 10) {
    const a = ((90 - gd) * Math.PI) / 180;
    const nac = gd === 0 || gd === 90;
    const dai = nac ? 0.075 : 0.04;
    const w = nac ? 0.016 : 0.01;
    thang.push(dat(new THREE.BoxGeometry(w, 0.008, dai), [Math.sin(a), TAM_TREN_PC + 0.041, Math.cos(a)], [0, a, 0]));
  }
  const thangM = luoi(uvHang(gop(thang), 0.25), vlVach, 'thang');

  // Quả cầu hội tụ (#20): quả cầu thuỷ tinh trên cần thép xoay quanh cột. Cất: cần quay sang bên, cao; hạ: cần quay
  // vào giữa, quả cầu nằm giữa đá và tấm trên. Chỉ hiện khi đang dùng (2 draw call). Không nhãn.
  const cau = new THREE.Group();
  cau.position.set(-1.35, CAU_Y_CAT, 0);
  cau.rotation.y = CAU_GOC_CAT;
  const canM = luoi(gop([
    dat(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 16), [0, 0, 0]),
    dat(new RoundedBoxGeometry(1.2, 0.04, 0.06, 2, 0.015), [0.68, 0, 0]),
    dat(new THREE.TorusGeometry(0.2, 0.02, 8, 32).rotateX(Math.PI / 2), [1.35, 0, 0]),
  ]), r.thepSang, 'canCau');
  const vlCau = new THREE.MeshPhysicalMaterial({
    color: '#eef6ff', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.28, ior: 1.52,
    clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2, depthWrite: false,
  });
  const cauM = luoi(new THREE.SphereGeometry(0.18, 32, 20), vlCau, 'quaCau');
  cauM.position.x = 1.35;
  cau.add(canM, cauM);
  cau.visible = false;

  g.add(de, cuaSang, loc, tren, thep, dia, thangM, cau, bongDuoi(nc, 2.8, 2.6, 'chu-nhat', 0.55));
  bong(g);
  khongBong(cuaSang, loc, locTren, vach, thangM, cauM);

  // Cửa sáng: tự tính độ sáng (cất: × 0,4 như goiDungCu; đang dùng: × trường cos²α) và tự đặt cường độ ngay trước
  // khi vẽ. Tấm dưới (phản chiếu môi trường) và vân tấm dưới tối theo cùng trường khi đang dùng.
  cuaSang.userData.boQuaSang = true;
  const mauSang = sangKinhPC.emissive.clone();
  const mauNen = sangKinhPC.color.clone();
  const envLoc = vlLoc.envMapIntensity;
  const ccLoc = vlLoc.clearcoat;
  /** Cường độ phát sáng cửa đèn: lúc dùng sáng hơn lúc nghỉ (song song 0,75; bắt chéo còn 0,05 × 0,75). */
  const CUONG_NGHI = 0.35, CUONG_DUNG = 0.75;
  let cuongCua = CUONG_NGHI;
  cuaSang.onBeforeRender = () => { sangKinhPC.emissiveIntensity = cuongCua; };
  let tt: 'nghi' | 'dang-dung' | 'cat' = 'nghi';
  let gocTren = 90;
  const apSang = () => {
    const k = tt === 'cat' ? 0.4 : 1;
    const dung = tt === 'dang-dung';
    const f = dung ? sangTruong(gocTren) : 1;
    sangKinhPC.emissive.copy(mauSang).multiplyScalar(k * f);
    sangKinhPC.color.copy(mauNen).multiplyScalar(k * f);
    cuongCua = dung ? CUONG_DUNG : CUONG_NGHI;
    sangKinhPC.emissiveIntensity = cuongCua;
    vlLoc.envMapIntensity = envLoc * (dung ? f : 1);
    vlLoc.clearcoat = ccLoc * (dung ? f : 1);
    vlLoc.emissiveIntensity = PHAT_VAN * (dung ? f : 1); // cất: goiDungCu đã nhân màu phát sáng
    nc.yeuCauVe();
  };

  let loe: { huy(): void } | null = null;
  let haCau: { huy(): void } | null = null;
  let tienCau = 0;
  const apCau = (p: number) => {
    tienCau = p;
    cau.rotation.y = CAU_GOC_CAT * (1 - p);
    cau.position.y = CAU_Y_CAT + (CAU_Y_HA - CAU_Y_CAT) * p;
    nc.yeuCauVe();
  };
  const dc = goiDungCu(nc, 'phan-cuc', g, {
    boPhan: { tamDuoi: loc, tamTren: locTren, cuaSang, diaMau: dia, vach, taiVan, nhomTren: tren, thang: thangM, quaCau: cau },
    khiDoi(t) {
      tt = t;
      cau.visible = t === 'dang-dung';
      if (t !== 'dang-dung') { haCau?.huy(); haCau = null; apCau(0); }
      apSang();
    },
    huy() { loe?.huy(); haCau?.huy(); texVach.dispose(); },
  });
  return {
    ...dc,
    vlSang: sangKinhPC,
    datGocTren(gocDo) {
      const g0 = Math.min(90, Math.max(0, gocDo));
      const ry = ((90 - g0) * Math.PI) / 180;
      if (g0 === gocTren && tren.rotation.y === ry) return;
      gocTren = g0;
      tren.rotation.y = ry;
      apSang();
    },
    datSang() { nc.yeuCauVe(); },
    datGoc(rad) {
      if (dia.rotation.y === rad) return;
      dia.rotation.y = rad;
      nc.yeuCauVe();
    },
    loeVach() {
      loe?.huy();
      if (nc.giam.matches) {
        // Giảm chuyển động: sáng tức thì rồi tắt, không mờ dần.
        vlVach.emissiveIntensity = 1.2;
        nc.yeuCauVe();
        const id = setTimeout(() => { vlVach.emissiveIntensity = 0; nc.yeuCauVe(); }, 250);
        loe = { huy() { clearTimeout(id); vlVach.emissiveIntensity = 0; } };
        return;
      }
      loe = tween(nc, 300, (p) => { vlVach.emissiveIntensity = 1.6 * (1 - p); nc.yeuCauVe(); });
    },
    datCauHoiTu(bat, khiDoi) {
      const dich = bat ? 1 : 0;
      haCau?.huy();
      haCau = null;
      if (Math.abs(tienCau - dich) < 1e-4) { khiDoi?.(dich); return; }
      const tu = tienCau;
      haCau = tween(nc, MS_CAU, (p) => { apCau(tu + (dich - tu) * p); khiDoi?.(tienCau); });
    },
  };
}

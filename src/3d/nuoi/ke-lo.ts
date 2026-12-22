// Kệ lọ chất của Bàn nuôi tinh thể (sân khấu 3D): mỗi chất một lọ thuỷ tinh có nắp và nhãn ký hiệu, chia hai khay
// hai bên bình chứa. Mức chất trong lọ theo nấc: 'khong' rỗng, 'it' thấp, 'nhieu' gần đầy; màu theo `mau` của chất.
// Dựng lại cả kệ chỉ khi danh sách chất đổi (đổi môi trường thì trang dựng sân khấu mới, nên thường chỉ dựng một lần);
// mỗi lần cập nhật chỉ đổi scale, visible, màu. Nhãn: một atlas chữ (veAtlasChu), một vật liệu cho mọi nhãn.
import * as THREE from 'three';
import { veAtlasChu, type AtlasChu } from '../nen/chu-canvas';
import type { LoCanh } from '../../nuoi/canh.ts';

const CAO_LO = 0.66;
const R_LO = 0.22;
/** Chiều cao lớp chất theo nấc (hình chất cao 1, đáy ở 0). */
const MUC: Record<LoCanh['nac'], number> = { khong: 0, it: 0.13, nhieu: 0.44 };
/** Bình chứa chiếm khoảng |x| < X_TRONG; lọ bày từ đó ra hai bên. */
const X_TRONG = 1.5;
const X_NGOAI = 3.05;

export type KeLo = {
  nhom: THREE.Group;
  capNhat(lo: readonly LoCanh[]): void;
  huy(): void;
};

type Lo = { ma: string; nhan: string; nhom: THREE.Group; chat: THREE.Mesh; vlChat: THREE.MeshStandardMaterial; hinhNhan: THREE.BufferGeometry; mau: string; nac: LoCanh['nac'] | '' };

export function taoKeLo(khiVeLai: () => void): KeLo {
  const nhom = new THREE.Group();
  nhom.name = 'ke-lo';

  // Dùng chung cho mọi lọ (dựng một lần).
  const hinhThan = new THREE.LatheGeometry(
    [[0.001, 0], [0.19, 0], [0.215, 0.02], [R_LO, 0.06], [R_LO, 0.5], [0.19, 0.57], [0.15, 0.6], [0.15, CAO_LO]].map(([x, y]) => new THREE.Vector2(x, y)),
    28,
  );
  const hinhChat = new THREE.CylinderGeometry(0.2, 0.2, 1, 24);
  hinhChat.translate(0, 0.5, 0);
  const hinhNap = new THREE.CylinderGeometry(0.162, 0.162, 0.08, 24);
  const hinhKhay = new THREE.BoxGeometry(1, 0.05, 0.7);
  const vlThuyTinh = new THREE.MeshStandardMaterial({
    color: '#e4eef2', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.24, depthWrite: false,
    side: THREE.DoubleSide, envMapIntensity: 1.6,
  });
  const vlNap = new THREE.MeshStandardMaterial({ color: '#13212a', roughness: 0.55, metalness: 0.1 });
  const vlKhay = new THREE.MeshStandardMaterial({ color: '#52646b', roughness: 0.6, metalness: 0.2 });
  let vlNhan: THREE.MeshStandardMaterial | null = null;
  let atlas: AtlasChu | null = null;
  const khay: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Mesh(hinhKhay, vlKhay);
    m.receiveShadow = true;
    m.castShadow = true;
    m.visible = false;
    khay.push(m);
    nhom.add(m);
  }

  let ds: Lo[] = [];

  function donLo() {
    for (const l of ds) {
      l.nhom.removeFromParent();
      l.vlChat.dispose();
      l.hinhNhan.dispose();
    }
    ds = [];
    atlas?.tex.dispose();
    atlas = null;
    vlNhan?.dispose();
    vlNhan = null;
  }

  function dung(lo: readonly LoCanh[]) {
    donLo();
    const n = lo.length;
    if (!n) { khay.forEach((k) => { k.visible = false; }); return; }
    atlas = veAtlasChu(
      lo.map((l) => ({ chu: l.kyHieu?.trim() || l.ten.split(/[\s(]/)[0] || l.ma, o: { font: 'be-vietnam' as const, co: 54, mau: '#13212a', nen: '#ffffff', rong: 170 } })),
      khiVeLai,
    );
    vlNhan = new THREE.MeshStandardMaterial({ map: atlas.tex, roughness: 0.85, metalness: 0 });
    const trai = Math.ceil(n / 2);
    const phai = n - trai;
    // Mỗi bên chia đều khoảng X_TRONG..X_NGOAI; lọ thu nhỏ khi nhiều.
    const buocToiDa = (X_NGOAI - X_TRONG) / Math.max(trai, 1);
    const tiLe = Math.min(1, buocToiDa / 0.56);
    const dat = (soBen: number, dau: 1 | -1, k: THREE.Mesh) => {
      if (!soBen) { k.visible = false; return; }
      const rongBen = soBen * buocToiDa;
      k.visible = true;
      k.scale.set(rongBen + 0.1, 1, 1);
      k.position.set(dau * (X_TRONG + rongBen / 2), 0.025, -0.55);
    };
    dat(trai, -1, khay[0]);
    dat(phai, 1, khay[1]);
    lo.forEach((l, i) => {
      const benTrai = i < trai;
      const j = benTrai ? trai - 1 - i : i - trai; // bên trái: chất đầu ở sát bình
      const x = (benTrai ? -1 : 1) * (X_TRONG + buocToiDa * (j + 0.5));
      const g = new THREE.Group();
      g.position.set(x, 0.05, -0.55 + (j % 2 ? -0.12 : 0.06));
      g.scale.setScalar(tiLe);
      // Lọ hơi quay về phía máy quay.
      g.rotation.y = -x * 0.08;
      const vlChat = new THREE.MeshStandardMaterial({ color: l.mau, roughness: 0.9, metalness: 0 });
      const chat = new THREE.Mesh(hinhChat, vlChat);
      chat.position.y = 0.025;
      chat.castShadow = true;
      const than = new THREE.Mesh(hinhThan, vlThuyTinh);
      than.renderOrder = 1;
      const nap = new THREE.Mesh(hinhNap, vlNap);
      nap.position.y = CAO_LO + 0.03;
      nap.castShadow = true;
      // Nhãn: mặt phẳng trước thân lọ, uv lấy ô của chất trong atlas.
      const hinhNhan = new THREE.PlaneGeometry(0.34, 0.34 * (96 / 170));
      const uv = atlas!.uv[i];
      const a = hinhNhan.attributes.uv as THREE.BufferAttribute;
      // PlaneGeometry: đỉnh 0 trên trái, 1 trên phải, 2 dưới trái, 3 dưới phải.
      a.setXY(0, uv.u0, uv.v1); a.setXY(1, uv.u1, uv.v1); a.setXY(2, uv.u0, uv.v0); a.setXY(3, uv.u1, uv.v0);
      a.needsUpdate = true;
      const nhan = new THREE.Mesh(hinhNhan, vlNhan!);
      nhan.position.set(0, 0.3, R_LO + 0.006);
      g.add(chat, than, nap, nhan);
      nhom.add(g);
      ds.push({ ma: l.ma, nhan: l.kyHieu ?? l.ten, nhom: g, chat, vlChat, hinhNhan, mau: l.mau, nac: '' });
    });
  }

  return {
    nhom,
    capNhat(lo) {
      let khac = lo.length !== ds.length;
      for (let i = 0; !khac && i < lo.length; i++) khac = lo[i].ma !== ds[i].ma || (lo[i].kyHieu ?? lo[i].ten) !== ds[i].nhan;
      if (khac) dung(lo);
      for (let i = 0; i < ds.length; i++) {
        const d = ds[i], l = lo[i];
        if (l.mau !== d.mau) { d.mau = l.mau; d.vlChat.color.set(l.mau); }
        if (l.nac !== d.nac) {
          d.nac = l.nac;
          const m = MUC[l.nac] ?? 0;
          d.chat.visible = m > 0;
          d.chat.scale.y = Math.max(0.001, m);
        }
      }
    },
    huy() {
      donLo();
      nhom.removeFromParent();
      hinhThan.dispose();
      hinhChat.dispose();
      hinhNap.dispose();
      hinhKhay.dispose();
      vlThuyTinh.dispose();
      vlNap.dispose();
      vlKhay.dispose();
    },
  };
}

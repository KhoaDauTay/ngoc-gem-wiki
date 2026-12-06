// Thử biên dịch sẵn (Đợt 3): node --experimental-strip-types --test src/3d/hieu-nang.test.ts
// Renderer giả ghi lại mỗi lần compileAsync: cảnh nào, đích nào (màn hình / RT), cảnh đích (đèn, môi trường), và
// trạng thái vật liệu lúc gọi (transmission). Không cần WebGL.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { chuanBiCanh, dangKyBienThe, dangKyChuanBi, datBienDichHaiDich } from './hieu-nang.ts';

type Lan = { canh: THREE.Scene; dich: 'man' | 'rt'; dichCanh: THREE.Scene | null; vl: { vl: THREE.Material; t: number | null; hien: boolean }[] };

function rendererGia() {
  const lan: Lan[] = [];
  let rt: THREE.WebGLRenderTarget | null = null;
  let soVe = 0;
  const r = {
    lan,
    get soVe() { return soVe; },
    getContext: () => ({ isContextLost: () => false }),
    getRenderTarget: () => rt,
    setRenderTarget: (x: THREE.WebGLRenderTarget | null) => { rt = x; },
    compileAsync(canh: THREE.Scene, _cam: THREE.Camera, dichCanh: THREE.Scene | null = null) {
      const vl: Lan['vl'] = [];
      canh.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (!m) return;
        let hien = true;
        for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) hien = false;
        vl.push({ vl: m, t: (m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial ? (m as THREE.MeshPhysicalMaterial).transmission : null, hien });
      });
      lan.push({ canh, dich: rt ? 'rt' : 'man', dichCanh, vl });
      return Promise.resolve();
    },
    render(canh: THREE.Scene, cam: THREE.Camera) {
      soVe++;
      const ds: THREE.Object3D[] = [];
      canh.traverseVisible((o) => ds.push(o));
      for (const o of ds) o.onBeforeRender(r as never, canh, cam, (o as THREE.Mesh).geometry, (o as THREE.Mesh).material as never, null as never);
    },
    shadowMap: { needsUpdate: false, autoUpdate: false },
    info: { autoReset: true, programs: [] as { name: string; cacheKey: string }[] },
  };
  return r;
}

const may = new THREE.PerspectiveCamera();

test('biến thể đăng ký được biên dịch cho cả màn hình lẫn RT, với đèn và môi trường của cảnh thật', async () => {
  const canh = new THREE.Scene();
  const vlBvh = new THREE.ShaderMaterial();
  const vlThuong = new THREE.MeshPhysicalMaterial({ transmission: 0 });
  const da = new THREE.Mesh(new THREE.BoxGeometry(), vlBvh);
  da.receiveShadow = true;
  canh.add(da);
  dangKyBienThe(da, vlThuong);
  const r = rendererGia();
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may);
  const coVl = r.lan.filter((l) => l.vl.some((x) => x.vl === vlThuong));
  assert.deepEqual(coVl.map((l) => l.dich).sort(), ['man', 'rt']);
  for (const l of coVl) {
    assert.equal(l.dichCanh, canh, 'đèn và môi trường lấy từ cảnh thật');
    assert.notEqual(l.canh, canh, 'biên dịch trên cảnh tạm, không gắn vào cảnh thật');
    const banSao = l.canh.children[0] as THREE.Mesh;
    assert.equal(banSao.geometry, da.geometry);
    assert.equal(banSao.receiveShadow, true);
  }
  assert.equal(da.material, vlBvh, 'vật thật giữ vật liệu đang gắn');
});

test('vật liệu transmission > 0 được biên dịch thêm bản transmission = 0, rồi trả nguyên', async () => {
  const canh = new THREE.Scene();
  const vl = new THREE.MeshPhysicalMaterial({ transmission: 1 });
  canh.add(new THREE.Mesh(new THREE.BoxGeometry(), vl));
  const r = rendererGia();
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may);
  const t0 = r.lan.filter((l) => l.vl.some((x) => x.vl === vl && x.t === 0));
  assert.deepEqual(t0.map((l) => l.dich).sort(), ['man', 'rt']);
  assert.ok(r.lan.some((l) => l.canh === canh && l.vl.some((x) => x.vl === vl && x.t === 1)), 'vẫn biên dịch bản đang dùng');
  assert.equal(vl.transmission, 1);
});

test('bản transmission 0 biên dịch TRƯỚC bản đang dùng (chương trình hiện hành của vật liệu là bản đang dùng)', async () => {
  const canh = new THREE.Scene();
  const vl = new THREE.MeshPhysicalMaterial({ transmission: 0.5 });
  canh.add(new THREE.Mesh(new THREE.BoxGeometry(), vl));
  const r = rendererGia();
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may);
  const iCuoi0 = r.lan.map((l, i) => (l.vl.some((x) => x.vl === vl && x.t === 0) ? i : -1)).reduce((a, b) => Math.max(a, b));
  const iDau = r.lan.findIndex((l) => l.canh === canh);
  assert.ok(iCuoi0 < iDau);
});

test('việc chuẩn bị riêng của vật trong cảnh (kể cả vật ẩn) được gọi và chờ; huỷ đăng ký thì thôi', async () => {
  const canh = new THREE.Scene();
  const nhom = new THREE.Group();
  nhom.visible = false;
  const vat = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  nhom.add(vat);
  canh.add(nhom);
  let goi = 0;
  let xong = false;
  const huy = dangKyChuanBi(vat, async () => { goi++; await new Promise((r) => setTimeout(r, 20)); xong = true; });
  const r = rendererGia();
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may);
  assert.equal(goi, 1);
  assert.ok(xong, 'chuanBiCanh chờ việc riêng xong');
  huy();
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may);
  assert.equal(goi, 1);
});

test('việc chuẩn bị ném lỗi không làm hỏng chuẩn bị; trạng thái hiện/ẩn và đích vẽ được trả nguyên', async () => {
  const canh = new THREE.Scene();
  const an = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  an.visible = false;
  canh.add(an);
  dangKyChuanBi(an, () => { throw new Error('thử'); });
  const r = rendererGia();
  const rtCu = new THREE.WebGLRenderTarget(1, 1);
  r.setRenderTarget(rtCu);
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may);
  assert.equal(an.visible, false);
  assert.equal(r.getRenderTarget(), rtCu);
  assert.equal(r.soVe, 1, 'vẫn vẽ thử 1×1 để tải texture');
  assert.equal(r.info.autoReset, true);
  // Bước "mọi vật cùng bật": vật ẩn được biên dịch ở trạng thái hiện.
  assert.ok(r.lan.some((l) => l.canh === canh && l.vl.some((x) => x.hien)));
});

test('vật sinh ra trong lượt vẽ thử (onBeforeRender gắn lượt vẽ phụ) được biên dịch thêm; lỗi khi vẽ thử không làm hỏng', async () => {
  const canh = new THREE.Scene();
  const da = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  const vlPhu = new THREE.ShaderMaterial({ name: 'phu' });
  da.onBeforeRender = () => {
    if (da.children.length) return;
    const phu = new THREE.Mesh(da.geometry, vlPhu);
    phu.visible = false;
    da.add(phu);
  };
  const hong = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  hong.visible = false;
  hong.onBeforeRender = () => { throw new TypeError('thử'); };
  canh.add(da, hong);
  const r = rendererGia();
  const canhBao = console.warn;
  console.warn = () => {};
  try {
    await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may);
  } finally {
    console.warn = canhBao;
  }
  const coPhu = r.lan.filter((l) => l.canh === canh && l.vl.some((x) => x.vl === vlPhu && x.hien));
  assert.deepEqual(coPhu.map((l) => l.dich).sort(), ['man', 'rt']);
  assert.equal(hong.visible, false);
  assert.equal((da.children[0] as THREE.Mesh).visible, false);
  assert.equal(r.getRenderTarget(), null);
});

/** Renderer giả kiểu three: compileAsync gọi this.compile (để bọc compile phủ cả hai). Ghi đích của mỗi lần compile. */
function rendererCompile() {
  const dich: ('man' | 'rt')[] = [];
  let rt: THREE.WebGLRenderTarget | null = null;
  const r = {
    dich,
    getContext: () => ({ isContextLost: () => false }),
    getRenderTarget: () => rt,
    setRenderTarget: (x: THREE.WebGLRenderTarget | null) => { rt = x; },
    compile(canh: THREE.Object3D) {
      dich.push(rt ? 'rt' : 'man');
      const kq = new Set<THREE.Material>();
      canh.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) kq.add(m); });
      return kq;
    },
    compileAsync(canh: THREE.Object3D) { this.compile(canh); return Promise.resolve(canh); },
    render() {},
    shadowMap: { needsUpdate: false, autoUpdate: false },
    info: { autoReset: true, programs: [] as { name: string; cacheKey: string }[] },
  };
  return r;
}

test('có composer: compile/compileAsync đích null của file khác biên dịch thêm bản RT; đích RT riêng thì không; tắt thì thôi', async () => {
  const r = rendererCompile();
  const R = r as unknown as THREE.WebGLRenderer;
  const canh = new THREE.Scene();
  const vl = new THREE.ShaderMaterial();
  canh.add(new THREE.Mesh(new THREE.BoxGeometry(), vl));
  datBienDichHaiDich(R, true);
  const kq = R.compile(canh, may);
  assert.deepEqual(r.dich, ['man', 'rt']);
  assert.ok(kq.has(vl));
  assert.equal(r.getRenderTarget(), null, 'đích được trả về null');
  r.dich.length = 0;
  await R.compileAsync(canh, may);
  assert.deepEqual(r.dich, ['man', 'rt'], 'compileAsync đi qua compile đã bọc');
  // File tự đặt RT riêng (khúc xạ chất lỏng, bao thể): giữ nguyên một lần.
  r.dich.length = 0;
  const rtRieng = new THREE.WebGLRenderTarget(1, 1);
  r.setRenderTarget(rtRieng);
  R.compile(canh, may);
  r.setRenderTarget(null);
  assert.deepEqual(r.dich, ['rt']);
  // Bỏ composer (hạ bậc): chỉ bản màn hình.
  r.dich.length = 0;
  datBienDichHaiDich(R, false);
  R.compile(canh, may);
  assert.deepEqual(r.dich, ['man']);
});

test('chuanBiCanh không biên dịch trùng khi bọc hai đích đang bật: mỗi lượt đúng một màn hình, một RT', async () => {
  const r = rendererCompile();
  const R = r as unknown as THREE.WebGLRenderer;
  const canh = new THREE.Scene();
  canh.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
  datBienDichHaiDich(R, true);
  await chuanBiCanh(R, canh, may);
  const man = r.dich.filter((d) => d === 'man').length;
  const rt = r.dich.filter((d) => d === 'rt').length;
  assert.ok(man >= 1);
  assert.equal(man, rt);
  datBienDichHaiDich(R, false);
});

// Thử biên dịch sẵn (Đợt 3): node --experimental-strip-types --test src/3d/hieu-nang.test.ts
// Renderer giả ghi lại mỗi lần compileAsync: cảnh nào, đích nào (màn hình / RT), cảnh đích (đèn, môi trường), và
// trạng thái vật liệu lúc gọi (transmission). Không cần WebGL.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  LUOT_GPU, bienDichTruoc, chuanBiCanh, danhDauLuot, dangKyBienThe, dangKyChuanBi, datBienDichHaiDich, khacKhoa, khoaGanNhat,
  laRtTransmission, taoSoLuot,
} from './hieu-nang.ts';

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

test('3D-Đ2: đăng ký biến thể muộn (cảnh đã chuẩn bị) thì biên dịch ngay đúng một lần, với đèn của cảnh thật', async () => {
  const canh = new THREE.Scene();
  const da = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  da.castShadow = true;
  canh.add(da);
  const vlGoc = da.material;
  const r = rendererGia();
  const R = r as unknown as THREE.WebGLRenderer;
  await chuanBiCanh(R, canh, may);
  const truoc = r.lan.length;
  const vlMuon = new THREE.ShaderMaterial({ name: 'bvh-muon' });
  dangKyBienThe(da, vlMuon);
  const coMuon = r.lan.slice(truoc).filter((l) => l.vl.some((x) => x.vl === vlMuon));
  assert.equal(coMuon.length, 1, 'gọi compile ngay một lần (bản RT do bọc hai đích lo khi có composer)');
  assert.equal(coMuon[0].dichCanh, canh, 'đèn, bóng, môi trường lấy từ cảnh thật');
  assert.notEqual(coMuon[0].canh, canh, 'biên dịch trên cảnh tạm');
  assert.equal((coMuon[0].canh.children[0] as THREE.Mesh).castShadow, true);
  assert.equal(da.material, vlGoc, 'vật thật giữ vật liệu');
  // Đăng ký lại cùng vật liệu, hay biên dịch trước tường minh: không biên dịch lần nữa.
  dangKyBienThe(da, vlMuon);
  await bienDichTruoc(R, canh, may, da, [vlMuon]);
  assert.equal(r.lan.slice(truoc).filter((l) => l.vl.some((x) => x.vl === vlMuon)).length, 1);
});

test('3D-Đ2: vật chưa nằm trong cảnh đã chuẩn bị thì đăng ký không biên dịch (chờ chuanBiCanh)', async () => {
  const canh = new THREE.Scene();
  const r = rendererGia();
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may);
  const truoc = r.lan.length;
  const roi = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  dangKyBienThe(roi, new THREE.ShaderMaterial());
  const canhKhac = new THREE.Scene();
  const vat = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  canhKhac.add(vat);
  dangKyBienThe(vat, new THREE.ShaderMaterial());
  assert.equal(r.lan.length, truoc);
});

test('3D-Đ2: bienDichTruoc chờ biên dịch xong mới resolve, đích được trả nguyên', async () => {
  const canh = new THREE.Scene();
  const da = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  canh.add(da);
  let xong = false;
  const rtCu = new THREE.WebGLRenderTarget(1, 1);
  let rt: THREE.WebGLRenderTarget | null = rtCu;
  let dichLucGoi: unknown = 'chua';
  const r = {
    getContext: () => ({ isContextLost: () => false }),
    getRenderTarget: () => rt,
    setRenderTarget: (x: THREE.WebGLRenderTarget | null) => { rt = x; },
    compileAsync() {
      dichLucGoi = rt;
      return new Promise((res) => setTimeout(() => { xong = true; res(undefined); }, 20));
    },
  };
  await bienDichTruoc(r as unknown as THREE.WebGLRenderer, canh, may, da, [new THREE.ShaderMaterial()]);
  assert.ok(xong);
  assert.equal(dichLucGoi, null, 'biên dịch với đích màn hình (bọc hai đích thêm bản RT)');
  assert.equal(rt, rtCu);
});

test('khacKhoa, khoaGanNhat: tìm phần khoá lệch so với bản cùng tên gần nhất', () => {
  assert.deepEqual(khacKhoa('a,b,c', 'a,x,c'), ['1: b → x']);
  assert.deepEqual(khacKhoa('a,b', 'a,b,c'), ['2: ∅ → c']);
  const da = new Map([['s1,1,0,7', 'da-phan-cuc'], ['s1,2,1,7', 'da-phan-cuc'], ['s2,1,0,7', 'khac']]);
  const g = khoaGanNhat('s1,2,0,7', 'da-phan-cuc', da);
  assert.ok(g);
  assert.equal(g!.khac.length, 1);
  assert.equal(khoaGanNhat('s1', 'khong-co', da), null);
});

// ---- 3D-Đ6: GPU theo lượt ----
test('taoSoLuot: gộp đoạn cùng lượt trong khung, trung bình theo khung (khung thiếu lượt tính 0), vòng giữ n khung', () => {
  const s = taoSoLuot(3);
  assert.equal(s.trungBinh(), null);
  s.them([{ ten: 'cảnh', ms: 2 }, { ten: 'transmission', ms: 1 }, { ten: 'cảnh', ms: 1 }, { ten: 'bloom', ms: 0.6 }]);
  s.them([{ ten: 'cảnh', ms: 3 }, { ten: 'bloom', ms: 0.4 }]);
  let tb = s.trungBinh()!;
  assert.ok(Math.abs(tb.luot['cảnh'] - 3) < 1e-9);
  assert.ok(Math.abs(tb.luot.transmission - 0.5) < 1e-9);
  assert.ok(Math.abs(tb.luot.bloom - 0.5) < 1e-9);
  assert.ok(Math.abs(tb.tong - 4) < 1e-9);
  // Số hỏng bị bỏ.
  s.them([{ ten: 'cảnh', ms: NaN }, { ten: 'bloom', ms: -1 }]);
  // Khung thứ 4 đẩy khung đầu ra.
  s.them([{ ten: 'cảnh', ms: 6 }]);
  tb = s.trungBinh()!;
  assert.ok(Math.abs(tb.luot['cảnh'] - 3) < 1e-9);
  assert.equal(tb.luot.transmission, undefined);
});

test('laRtTransmission: nhận RT khúc xạ của three r181, không nhận RT composer, bloom, null', () => {
  const tx = new THREE.WebGLRenderTarget(1, 1, {
    generateMipmaps: true, type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, samples: 4,
  });
  const comp = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const bloom = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  assert.equal(laRtTransmission(tx), true);
  assert.equal(laRtTransmission(comp), false);
  assert.equal(laRtTransmission(bloom), false);
  assert.equal(laRtTransmission(null), false);
  for (const r of [tx, comp, bloom]) r.dispose();
});

test('danhDauLuot không có HUD: không ném lỗi; LUOT_GPU có đủ năm lượt', () => {
  assert.doesNotThrow(() => danhDauLuot({} as THREE.WebGLRenderer, 'bloom'));
  assert.deepEqual([...LUOT_GPU], ['cảnh', 'transmission', 'CoC', 'bloom', 'hoàn thiện']);
});

// ---- 3D-Đ9: atlas nhãn, calls theo vật ----
import { xepAtlas } from './nen/chu-canvas.ts';
import { taoDemCalls, tenVatVe } from './hieu-nang.ts';

test('xepAtlas: mọi ô nằm trong atlas, không chồng nhau, giữ cỡ (cả ô rộng hơn atlas, cỡ lạ)', () => {
  const r = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const bo = [
    [256, 256, 256, 256, 384],
    Array.from({ length: 40 }, () => ({ rong: 20 + Math.floor(r() * 400), cao: 96 })),
    [{ rong: 900, cao: 96 }, { rong: 10, cao: 10 }, { rong: NaN, cao: 96 }, { rong: 0, cao: -5 }],
  ].map((d) => d.map((x) => (typeof x === 'number' ? { rong: x, cao: 96 } : x)));
  for (const ds of bo) {
    const kq = xepAtlas(ds, 512, 2);
    assert.equal(kq.o.length, ds.length);
    kq.o.forEach((o, i) => {
      assert.ok(o.x >= 0 && o.y >= 0 && o.x + o.rong <= kq.rong && o.y + o.cao <= kq.cao, `ô ${i} ra ngoài atlas`);
      const d = ds[i];
      if (Number.isFinite(d.rong) && d.rong >= 1) assert.ok(o.rong >= d.rong);
      for (let j = 0; j < i; j++) {
        const p = kq.o[j];
        const chong = o.x < p.x + p.rong && p.x < o.x + o.rong && o.y < p.y + p.cao && p.y < o.y + o.cao;
        assert.ok(!chong, `ô ${i} chồng ô ${j}`);
      }
    });
    assert.ok(Number.isFinite(kq.rong) && Number.isFinite(kq.cao));
  }
});

test('tenVatVe: userData.ten gần nhất, rồi vật cấp cao dưới Scene, mesh không cha là hậu kỳ', () => {
  const canh = new THREE.Scene();
  const dc = new THREE.Group();
  dc.userData.ten = 'uv';
  const con = new THREE.Mesh();
  dc.add(new THREE.Group().add(con));
  const ban = new THREE.Group();
  ban.name = 'ban';
  const chan = new THREE.Mesh();
  ban.add(chan);
  canh.add(dc, ban);
  assert.equal(tenVatVe(con), 'uv');
  assert.equal(tenVatVe(chan), 'ban');
  assert.equal(tenVatVe(new THREE.Mesh()), 'hậu kỳ');
  assert.equal(tenVatVe(null), 'khác');
  const tron = new THREE.Mesh();
  canh.add(tron);
  assert.equal(tenVatVe(tron), 'Mesh');
});

test('taoDemCalls: tách lượt bóng, xếp giảm dần, chot đặt lại', () => {
  const d = taoDemCalls();
  for (let i = 0; i < 3; i++) d.them('a', false);
  d.them('b', false);
  d.them('b', true);
  d.them('b', true);
  d.them('b', true);
  const k = d.chot();
  assert.deepEqual(k, [{ ten: 'b', ve: 1, bong: 3 }, { ten: 'a', ve: 3, bong: 0 }]);
  assert.deepEqual(d.chot(), []);
});

test('3D-Đ9, Đ10: chuanBiCanh không ghi visible vào mesh đang gộp (anGop) và đèn ẩn theo bậc (anTheoBac)', async () => {
  const r = rendererGia();
  const canh = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera();
  const ghi: string[] = [];
  const theoDoi = (o: THREE.Object3D, ten: string) => {
    let v = false;
    Object.defineProperty(o, 'visible', { configurable: true, get: () => v, set: (x: boolean) => { ghi.push(`${ten}=${x}`); v = x; } });
  };
  const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  m.userData.anGop = true;
  const den = new THREE.SpotLight();
  den.userData.anTheoBac = true;
  canh.add(m, den);
  theoDoi(m, 'mesh');
  theoDoi(den, 'den');
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, cam);
  assert.deepEqual(ghi, []);
});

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
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may, { nen: false });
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
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may, { nen: false });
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
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may, { nen: false });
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
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may, { nen: false });
  assert.equal(goi, 1);
  assert.ok(xong, 'chuanBiCanh chờ việc riêng xong');
  huy();
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may, { nen: false });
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
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may, { nen: false });
  assert.equal(an.visible, false);
  assert.equal(r.getRenderTarget(), rtCu);
  assert.ok(r.soVe >= 1, 'vẫn vẽ thử 1×1 để tải texture');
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
    await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may, { nen: false });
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
  await chuanBiCanh(R, canh, may, { nen: false });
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
  await chuanBiCanh(R, canh, may, { nen: false });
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
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, may, { nen: false });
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
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, canh, cam, { nen: false });
  assert.deepEqual(ghi, []);
});

// ---- v7 3D-6: khung dài theo blockingDuration, chuẩn bị hai phần, cờ chuẩn bị chung ----
import { choChuanBiNen, dangBienDichTruoc, laKhungDai, nhomCua, trongChuanBi } from './hieu-nang.ts';

test('laKhungDai: LoAF có blockingDuration 0 không tính; tab ẩn không tính; longtask dùng duration', () => {
  assert.equal(laKhungDai({ duration: 240, blockingDuration: 0 }, true), false, 'khung dài mà không chặn (bị điều tiết)');
  assert.equal(laKhungDai({ duration: 240, blockingDuration: 50 }, true), false, 'đúng 50 ms chưa tính');
  assert.equal(laKhungDai({ duration: 120, blockingDuration: 61 }, true), true);
  assert.equal(laKhungDai({ duration: 120, blockingDuration: 61 }, false), false, 'trang không hiện');
  assert.equal(laKhungDai({ duration: 80 }, true), true, 'longtask: không có blockingDuration');
  assert.equal(laKhungDai({ duration: 80, blockingDuration: null }, true), true);
  assert.equal(laKhungDai({ duration: 30 }, true), false);
  assert.equal(laKhungDai({ duration: 400, blockingDuration: 90 }, true, 100), false, 'ngưỡng 100 của lúc chuẩn bị');
  assert.equal(laKhungDai({ duration: Number.NaN }, true), false);
});

/** Bàn giả: mẫu đang hiện, một dụng cụ trên giá (thân hiện, phần đang dùng ẩn), một dụng cụ khác. */
function banGia() {
  const canh = new THREE.Scene();
  const mau = new THREE.Group();
  mau.userData.ten = 'mau';
  const vlDa = new THREE.MeshStandardMaterial({ name: 'da' });
  mau.add(new THREE.Mesh(new THREE.BoxGeometry(), vlDa));
  const lup = new THREE.Group();
  lup.userData.ten = 'kinh-lup';
  const vlThan = new THREE.MeshStandardMaterial({ name: 'than-lup' });
  const vlTruong = new THREE.MeshBasicMaterial({ name: 'truong-lup' });
  const truong = new THREE.Mesh(new THREE.BoxGeometry(), vlTruong);
  truong.visible = false;
  lup.add(new THREE.Mesh(new THREE.BoxGeometry(), vlThan), truong);
  const uv = new THREE.Group();
  uv.userData.ten = 'uv';
  const vlDen = new THREE.MeshBasicMaterial({ name: 'den-uv' });
  const bong = new THREE.Mesh(new THREE.BoxGeometry(), vlDen);
  bong.visible = false;
  uv.add(bong);
  canh.add(mau, lup, uv);
  return { canh, vlDa, vlThan, vlTruong, vlDen };
}
const coVl = (r: ReturnType<typeof rendererGia>, vl: THREE.Material) => r.lan.filter((l) => l.vl.some((x) => x.vl === vl));

test('nhomCua: userData.ten gần nhất', () => {
  const { canh } = banGia();
  const ds: string[] = [];
  canh.traverse((o) => { if ((o as THREE.Mesh).isMesh) ds.push(nhomCua(o)); });
  assert.deepEqual(ds, ['mau', 'kinh-lup', 'kinh-lup', 'uv']);
  assert.equal(nhomCua(canh), '');
});

test('3D-6: phần đầu chỉ biên dịch vật đang hiện (bản sao), dụng cụ ẩn chờ phần nền', async () => {
  const b = banGia();
  const r = rendererGia();
  const R = r as unknown as THREE.WebGLRenderer;
  await chuanBiCanh(R, b.canh, may, { uuTien: [] });
  assert.ok(coVl(r, b.vlDa).length >= 2 && coVl(r, b.vlThan).length >= 2, 'mẫu và thân dụng cụ (đang hiện) có ở phần đầu');
  assert.equal(coVl(r, b.vlTruong).length, 0, 'phần dụng cụ đang ẩn không biên dịch ở phần đầu');
  assert.equal(coVl(r, b.vlDen).length, 0);
  assert.ok(r.lan.every((l) => l.canh !== b.canh), 'phần đầu biên dịch trên bản sao, không compile cả cảnh');
  assert.ok(r.lan.every((l) => l.dichCanh === b.canh), 'đèn và môi trường của cảnh thật');
  await choChuanBiNen(b.canh);
  assert.ok(coVl(r, b.vlTruong).some((l) => l.vl.some((x) => x.vl === b.vlTruong && x.hien)), 'phần nền: phần ẩn biên dịch ở trạng thái hiện');
  assert.ok(coVl(r, b.vlDen).length >= 2);
  assert.equal(b.canh.children[1].children[1].visible, false, 'trả trạng thái ẩn');
});

test('3D-6: nhóm ưu tiên (dụng cụ cầm sẵn) vào phần đầu, kể cả phần đang ẩn; dụng cụ khác thì không', async () => {
  const b = banGia();
  const r = rendererGia();
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, b.canh, may, { uuTien: ['kinh-lup'] });
  assert.ok(coVl(r, b.vlTruong).length >= 2, 'phần ẩn của kính lúp có ở phần đầu, hai đích');
  assert.equal(coVl(r, b.vlDen).length, 0, 'đèn UV chờ phần nền');
  await choChuanBiNen(b.canh);
  assert.ok(coVl(r, b.vlDen).length >= 2);
});

test('3D-6: lần chuẩn bị mới của cùng cảnh huỷ phần nền của lần cũ', async () => {
  const b = banGia();
  const r = rendererGia();
  const R = r as unknown as THREE.WebGLRenderer;
  const a = chuanBiCanh(R, b.canh, may, { uuTien: [] });
  const c = chuanBiCanh(R, b.canh, may, { uuTien: [] });
  await a;
  await c;
  await choChuanBiNen(b.canh);
  // "cả cảnh" (compile cảnh thật, không bật vật ẩn) chỉ của lần sau: một lần màn hình, một lần RT.
  const caCanh = r.lan.filter((l) => l.canh === b.canh && !l.vl.some((x) => x.vl === b.vlTruong && x.hien));
  assert.deepEqual(caCanh.map((l) => l.dich).sort(), ['man', 'rt']);
});

test('3D-6: trongChuanBi bật cờ chung trong lúc chạy, trả cờ cả khi ném lỗi', () => {
  const R = rendererGia() as unknown as THREE.WebGLRenderer;
  assert.equal(dangBienDichTruoc(), false);
  assert.equal(trongChuanBi(R, () => dangBienDichTruoc()), true);
  assert.equal(trongChuanBi(R, () => trongChuanBi(R, () => dangBienDichTruoc())), true, 'lồng nhau');
  assert.throws(() => trongChuanBi(R, () => { throw new Error('thử'); }));
  assert.equal(dangBienDichTruoc(), false);
  assert.equal((globalThis as { __chuanBi3d?: number }).__chuanBi3d, 0, 'trong-trang.js đọc cùng biến');
});

// ---- v8 3D-2, 3D-4: đá thô ra nhanh, đứng yên không vẽ lại bóng ----
import { canBanRt, laChuanBiDau, tongBong } from './hieu-nang.ts';

/** Bàn giả đá thô: mẫu thô đang hiện (vá `tho:<vanMat>`), bao thể ẩn (chuanBiDau) có vật liệu loé đăng ký biến thể. */
function banTho() {
  const canh = new THREE.Scene();
  const mau = new THREE.Group();
  mau.userData.ten = 'mau';
  const vlTho = new THREE.MeshPhysicalMaterial({ name: 'da-tho', transmission: 0.35 });
  vlTho.customProgramCacheKey = () => 'da2::::tho:soc-ngang';
  const da = new THREE.Mesh(new THREE.BoxGeometry(), vlTho);
  const baoThe = new THREE.Group();
  baoThe.visible = false;
  baoThe.userData.chuanBiDau = true;
  const vlLoe = new THREE.MeshBasicMaterial({ name: 'loe', transparent: true, depthWrite: false });
  vlLoe.customProgramCacheKey = () => 'bao-the-v2|0|0.150|12.0|0|0|0';
  const loe = new THREE.Mesh(new THREE.PlaneGeometry(), vlLoe);
  baoThe.add(loe);
  const vlLoeSang = new THREE.MeshBasicMaterial({ name: 'loe-sang', transparent: true });
  dangKyBienThe(loe, vlLoeSang);
  mau.add(da, baoThe);
  const vlBan = new THREE.MeshStandardMaterial({ name: 'ban' });
  canh.add(mau, new THREE.Mesh(new THREE.BoxGeometry(), vlBan));
  return { canh, vlTho, vlLoe, vlLoeSang, vlBan, baoThe };
}

test('v8 3D-2: biến thể thô và bao thể ẩn (chuanBiDau) đăng ký trước mốc: biên dịch ở phần đầu, không cần ?dc=', async () => {
  const b = banTho();
  const r = rendererGia();
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, b.canh, may, { uuTien: [] });
  // chuanBiCanh trả sau phần đầu (mốc đặt ở đó); phần nền chưa chạy.
  assert.ok(coVl(r, b.vlTho).length >= 1, 'vật liệu thô (khoá tho:<vanMat>) có trước mốc');
  assert.ok(coVl(r, b.vlLoe).length >= 1, 'vật liệu loé của bao thể ẩn có trước mốc');
  assert.ok(coVl(r, b.vlLoeSang).length >= 1, 'biến thể đăng ký của bao thể có trước mốc');
  assert.ok(r.lan.every((l) => l.canh !== b.canh), 'phần đầu vẫn chỉ biên dịch trên bản sao');
  assert.equal(b.baoThe.visible, false, 'bao thể giữ trạng thái ẩn');
  assert.equal(laChuanBiDau(b.baoThe.children[0]), true);
  assert.equal(laChuanBiDau(b.canh), false);
  await choChuanBiNen(b.canh);
});

const dichCua = (r: ReturnType<typeof rendererGia>, vl: THREE.Material, chon: (l: Lan) => boolean = () => true) =>
  [...new Set(r.lan.filter((l) => chon(l) && l.vl.some((x) => x.vl === vl)).map((l) => l.dich))].sort();

test('v8 3D-2: không composer: phần đầu chỉ biên dịch bản RT cho vật đục; phần nền vẫn đủ hai đích', async () => {
  const b = banTho();
  const r = rendererGia();
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, b.canh, may, { uuTien: [] });
  assert.deepEqual(dichCua(r, b.vlTho), ['man'], 'đá truyền qua: không vẽ vào RT khúc xạ');
  assert.deepEqual(dichCua(r, b.vlLoe), ['man'], 'bao thể trong suốt: không cần bản RT ở phần đầu');
  assert.deepEqual(dichCua(r, b.vlBan), ['man', 'rt'], 'vật đục: RT khúc xạ cần bản RT');
  await choChuanBiNen(b.canh);
  assert.deepEqual(dichCua(r, b.vlTho), ['man', 'rt'], 'phần nền (cả cảnh) biên dịch đủ hai đích');
});

test('v8 3D-2: có composer thì phần đầu biên dịch hai đích cho mọi vật liệu', async () => {
  const b = banTho();
  const r = rendererGia();
  const R = r as unknown as THREE.WebGLRenderer;
  datBienDichHaiDich(R, true);
  try {
    await chuanBiCanh(R, b.canh, may, { uuTien: [], nen: false });
    for (const vl of [b.vlTho, b.vlLoe]) assert.deepEqual(dichCua(r, vl, (l) => l.canh !== b.canh), ['man', 'rt']);
  } finally {
    datBienDichHaiDich(R, false);
  }
});

test('canBanRt: vật đục cần, trong suốt và truyền qua không (trừ khi có composer)', () => {
  assert.equal(canBanRt(new THREE.MeshStandardMaterial(), false), true);
  assert.equal(canBanRt(new THREE.MeshBasicMaterial({ transparent: true }), false), false);
  assert.equal(canBanRt(new THREE.MeshPhysicalMaterial({ transmission: 0.5 }), false), false);
  assert.equal(canBanRt(new THREE.MeshPhysicalMaterial({ transmission: 0 }), false), true);
  assert.equal(canBanRt(new THREE.MeshBasicMaterial({ transparent: true }), true), true);
});

type LanVe = { bong: boolean; anHien: boolean; dich: unknown; cat: boolean };
/** Renderer giả có bóng: ghi mỗi lần render (cờ needsUpdate, vật `an` có đang hiện, đích, vùng cắt). */
function rendererBong(o: { bat: boolean; manHinh?: boolean; an?: THREE.Object3D }) {
  const ve: LanVe[] = [];
  let rt: THREE.WebGLRenderTarget | null = null;
  let vp = new THREE.Vector4(0, 0, 300, 200);
  let sc = new THREE.Vector4(0, 0, 300, 200);
  let cat = false;
  const v4 = (x: THREE.Vector4 | number, y: number, w: number, h: number) =>
    (typeof x === 'number' ? new THREE.Vector4(x, y, w, h) : x.clone());
  const shadowMap = { enabled: o.bat, needsUpdate: false, autoUpdate: false };
  const r = {
    ve, shadowMap,
    layVp: () => vp,
    layCat: () => cat,
    getContext: () => ({ isContextLost: () => false }),
    getRenderTarget: () => rt,
    setRenderTarget: (x: THREE.WebGLRenderTarget | null) => { rt = x; },
    compileAsync: () => Promise.resolve(),
    render() { ve.push({ bong: shadowMap.needsUpdate, anHien: !!o.an?.visible, dich: rt, cat }); },
    info: { autoReset: true, programs: [] },
    ...(o.manHinh ? {
      getViewport: (v: THREE.Vector4) => v.copy(vp),
      setViewport: (x: THREE.Vector4 | number, y = 0, w = 0, h = 0) => { vp = v4(x, y, w, h); },
      getScissor: (v: THREE.Vector4) => v.copy(sc),
      setScissor: (x: THREE.Vector4 | number, y = 0, w = 0, h = 0) => { sc = v4(x, y, w, h); },
      getScissorTest: () => cat,
      setScissorTest: (b: boolean) => { cat = b; },
    } : {}),
  };
  return r;
}

test('v8 3D-4: vẽ thử xong thì nướng lại bóng ở trạng thái hiện/ẩn thật và tắt cờ (khung đầu không vẽ bóng)', async () => {
  const b = banTho();
  const an = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  an.visible = false;
  an.castShadow = true;
  b.canh.add(an);
  const r = rendererBong({ bat: true, an });
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, b.canh, may, { uuTien: [], nen: false });
  assert.ok(r.ve.some((v) => v.bong && v.anHien), 'lượt vẽ thử phần nền vẫn bật vật ẩn (vật liệu bóng)');
  const iCuoi = r.ve.length - 1;
  assert.ok(r.ve[iCuoi].bong && !r.ve[iCuoi].anHien, 'lượt cuối nướng bóng với trạng thái thật');
  assert.equal(r.ve.length, 4, 'mỗi lượt vẽ thử (phần đầu, phần nền) thêm đúng một lần nướng');
  assert.ok(r.ve.every((v) => v.bong), 'lần nào cũng vẽ bóng (cờ bật trước khi vẽ)');
  assert.equal(r.shadowMap.needsUpdate, false, 'không còn cờ vẽ lại bóng cho khung đầu');
  assert.equal(an.visible, false);
});

test('v8 3D-4: không có shadow map thì giữ luật cũ (cờ bật, không nướng thêm)', async () => {
  const b = banTho();
  const r = rendererBong({ bat: false });
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, b.canh, may, { uuTien: [], nen: false });
  assert.equal(r.ve.length, 2, 'một lượt vẽ thử ở phần đầu, một ở phần nền');
  assert.equal(r.shadowMap.needsUpdate, true);
});

test('v8 3D-2: không composer, renderer có khung nhìn: vẽ thử ra màn hình trong vùng cắt 1×1, rồi trả khung nhìn, vùng cắt', async () => {
  const b = banTho();
  const r = rendererBong({ bat: false, manHinh: true });
  await chuanBiCanh(r as unknown as THREE.WebGLRenderer, b.canh, may, { uuTien: [], nen: false });
  assert.ok(r.ve.length >= 1);
  assert.ok(r.ve.every((v) => v.dich === null && v.cat), 'màn hình, có vùng cắt');
  assert.deepEqual(r.layVp().toArray(), [0, 0, 300, 200], 'trả khung nhìn');
  assert.equal(r.layCat(), false, 'trả cờ vùng cắt');
  assert.equal(r.getRenderTarget(), null);
});

test('tongBong: cộng cột bóng của bảng calls theo vật', () => {
  assert.equal(tongBong([]), 0);
  assert.equal(tongBong([{ ten: 'mau', ve: 3, bong: 2 }, { ten: 'ban', ve: 5, bong: 0 }, { ten: 'kinh-lup', ve: 1, bong: 4 }]), 6);
});

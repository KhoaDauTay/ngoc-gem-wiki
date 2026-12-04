// Hiệu ứng quang học của cabochon: mắt mèo (một dải sáng) và sao (ba dải lệch 0°/60°/120°, thành sao 6 cánh).
// Dải sáng kiểu Kajiya–Kay: exp(−k·(H·T)²), T là hướng sợi bao thể (cố định theo viên đá), H nửa đường giữa
// hướng đèn và hướng nhìn. Vì T gắn với đá, dải chạy theo góc người chơi xoay; không có gì tự trôi theo thời gian,
// nên giảm chuyển động thì đứng yên. Không thêm draw call: chỉ vá shader của chính vật liệu đá (onBeforeCompile).
// Sao 6 cánh: Yokoi et al. 1986 (ba hệ kim rutile lệch 60°); bài đá chưa ghi số cánh nên dùng 6 cho kiểu 'sao'.
import * as THREE from 'three';
import type { NguCanh, PhanCanh } from '../hop-dong';

/** Hướng softbox chính của môi trường studio (nen/moi-truong.ts: trên-trái, hơi phía trước). */
const HUONG_DEN = new THREE.Vector3(-0.5, 0.79, 0.35).normalize();

export interface HieuUngVatLieu {
  /** Khoá bộ nhớ đệm chương trình shader. */
  khoa: string;
  /** Vá shader (gọi trong onBeforeCompile của vật liệu). */
  va(s: THREE.WebGLProgramParametersWithUniforms): void;
  /** 0–1: tắt dải khi đá nằm giữa hai kính phân cực hay dưới UV. */
  datCuongDo(k: number): void;
  huy(): void;
}

/** Bản vá dải sáng cho kiểu cắt; kiểu khác trả null. */
export function ganHieuUng(kieu: string): HieuUngVatLieu | null {
  const soDai = kieu === 'mat-meo' ? 1 : kieu === 'sao' ? 3 : 0;
  if (!soDai) return null;
  const sangGoc = soDai === 1 ? 0.6 : 0.42;
  const T = [0, 60, 120].slice(0, soDai).map((d) => {
    const g = (d * Math.PI) / 180;
    return new THREE.Vector3(Math.cos(g), 0, Math.sin(g));
  });
  const u = {
    uDaDen: { value: HUONG_DEN.clone() },
    uDaManh: { value: soDai === 1 ? 70 : 110 },
    uDaSang: { value: sangGoc },
    uDaMau: { value: new THREE.Color('#fff4e0') },
    uDaT0: { value: T[0] },
    uDaT1: { value: T[1] ?? T[0] },
    uDaT2: { value: T[2] ?? T[0] },
  };
  return {
    khoa: `dai${soDai}`,
    va(s) {
      Object.assign(s.uniforms, u);
      s.vertexShader =
        'uniform vec3 uDaT0;\nuniform vec3 uDaT1;\nuniform vec3 uDaT2;\nvarying vec3 vDaT0;\nvarying vec3 vDaT1;\nvarying vec3 vDaT2;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
  vDaT0 = normalize( mat3( modelViewMatrix ) * uDaT0 );
  vDaT1 = normalize( mat3( modelViewMatrix ) * uDaT1 );
  vDaT2 = normalize( mat3( modelViewMatrix ) * uDaT2 );`,
        );
      s.fragmentShader =
        `#define DA_DAI ${soDai}\nuniform vec3 uDaDen;\nuniform float uDaManh;\nuniform float uDaSang;\nuniform vec3 uDaMau;\nvarying vec3 vDaT0;\nvarying vec3 vDaT1;\nvarying vec3 vDaT2;\n` +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `{
    vec3 Ld = normalize( ( viewMatrix * vec4( uDaDen, 0.0 ) ).xyz );
    vec3 Hd = normalize( Ld + normalize( vViewPosition ) );
    float tHd = dot( Hd, normalize( vDaT0 ) );
    float bd = exp( - uDaManh * tHd * tHd );
    #if DA_DAI > 1
    tHd = dot( Hd, normalize( vDaT1 ) ); bd += exp( - uDaManh * tHd * tHd );
    tHd = dot( Hd, normalize( vDaT2 ) ); bd += exp( - uDaManh * tHd * tHd );
    #endif
    outgoingLight += uDaMau * ( uDaSang * bd * saturate( dot( normal, Ld ) * 0.5 + 0.5 ) );
  }
  #include <opaque_fragment>`,
        );
    },
    datCuongDo(k) { u.uDaSang.value = sangGoc * k; },
    huy() { /* uniform thuần, không có tài nguyên GPU riêng */ },
  };
}

/**
 * API cũ của khung (giữ cho tương thích): gắn dải sáng vào một MeshPhysicalMaterial có sẵn.
 * vat-lieu-da.ts đã tự gắn theo kiểu cắt, nên lớp ghép không cần gọi hàm này.
 */
export function taoHieuUng(nc: NguCanh, vatLieu: THREE.Material, kieu: string): (PhanCanh & { datGoc(yaw: number): void }) | null {
  const hu = ganHieuUng(kieu);
  if (!hu || !(vatLieu instanceof THREE.MeshPhysicalMaterial)) return null;
  const cu = vatLieu.onBeforeCompile;
  vatLieu.onBeforeCompile = (s, r) => { cu.call(vatLieu, s, r); hu.va(s); };
  vatLieu.customProgramCacheKey = () => `da-hu:${hu.khoa}`;
  vatLieu.needsUpdate = true;
  nc.yeuCauVe();
  return {
    datGoc() { /* dải gắn với hình học của đá: tự chạy theo góc xoay */ },
    huy() { hu.huy(); },
  };
}

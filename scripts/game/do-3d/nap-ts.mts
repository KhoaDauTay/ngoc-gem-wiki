// A10: cho node nạp module của src/ có import không đuôi (vd. `from './cong-thuc'`, Vite tự thêm .ts). Chỉ dùng trong
// script đo: gọi `ganNapTs()` trước khi import động. Móc đồng bộ module.registerHooks (Node ≥ 23.5), không cần cờ.
import * as mod from 'node:module';

let daGan = false;
export function ganNapTs(): boolean {
  if (daGan) return true;
  const dk = (mod as unknown as { registerHooks?: (h: unknown) => void }).registerHooks;
  if (typeof dk !== 'function') return false;
  dk({
    resolve(spec: string, ctx: unknown, next: (s: string, c: unknown) => unknown) {
      try {
        return next(spec, ctx);
      } catch (e) {
        // Chỉ đường dẫn tương đối không đuôi: thử .ts rồi /index.ts.
        if (!/^\.\.?\//.test(spec) || /\.[cm]?[jt]s$/.test(spec)) throw e;
        for (const duoi of ['.ts', '/index.ts']) {
          try { return next(spec + duoi, ctx); } catch { /* thử đuôi kế */ }
        }
        throw e;
      }
    },
  });
  daGan = true;
  return true;
}

// Kiểu cho module ảo của @vite-pwa/astro (chỉ phần Base.astro dùng). Khai riêng ở đây thay vì tham chiếu
// @unplugin-pwa/core (phụ thuộc gián tiếp, đường dẫn có thể đổi giữa các bản).
declare module 'virtual:pwa-register' {
  export interface RegisterSWOptions {
    immediate?: boolean;
    onNeedRefresh?: () => void;
    onOfflineReady?: () => void;
    onRegisteredSW?: (swScriptUrl: string, registration: ServiceWorkerRegistration | undefined) => void;
    onRegisterError?: (error: unknown) => void;
  }
  export function registerSW(options?: RegisterSWOptions): (reloadPage?: boolean) => Promise<void>;
}

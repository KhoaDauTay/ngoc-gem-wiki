# Thư viện game, 3D, animation để nâng cấp web (tra 2026-12-07)

Ba agent tra web theo ba mảng: 3D, animation, game. Phiên bản và giấy phép lấy từ npm registry hoặc GitHub. Phần lớn số gzip chưa xác minh (bundlephobia giới hạn lượt), nên trước khi cài cần đo lại bằng `npm view <gói>` và build thử.

**Hiện trạng site:** three.js 0.181 thuần, three-mesh-bvh 0.10. Renderer, hậu kỳ, hoạt cảnh, hiệu ứng hạt, âm thanh và kéo thả đều tự viết. Chuyển động trên trang dùng CSS và `Element.animate`.

**Kết luận chung:** không đổi engine, không thêm khung game. Phần lớn lợi ích đến từ API trình duyệt (không thêm KB nào) và vài thư viện nhỏ, mỗi thư viện giải đúng một chỗ yếu đang có.

## Đợt A: API trình duyệt, 0 KB

| Việc | Ở đâu | Hỗ trợ |
|---|---|---|
| View Transitions cùng trang | Kho đá: đổi kiểu xem lưới/danh sách/bảng, lọc, mở khung xem trước | Baseline từ 10/2025 |
| View Transitions giữa các trang (fade ngắn, tên đá chuyển từ thẻ Kho sang trang đá) | Toàn site, tăng cường dần | Chrome/Edge 126+, Safari 18.2+; Firefox một phần |
| `@starting-style` | Hộp xem ảnh, `<dialog>`, popover, `<details>` | Baseline 2024 |
| Animation theo cuộn (`animation-timeline`) | **Chỉ** thanh tiến độ đọc và tô mục lục. Không làm kiểu hiện dần từng section | Chrome 115+, Safari 26; Firefox mới bật |
| `linear()` easing | Thay bảng easing tự viết | Baseline (kiểm lại trước khi dùng) |

- Mọi chuyển động bọc trong `prefers-reduced-motion: no-preference`.
- **Không** dùng `<ClientRouter>` của Astro: nó đổi vòng đời script, dễ làm hỏng game 3D, Xưởng và Pagefind.

## Đợt B: thư viện nhỏ, sửa đúng chỗ yếu

| Thư viện | Bản | Giấy phép | Dùng cho |
|---|---|---|---|
| troika-three-text | 0.54.0 (11/2026) | MIT | Chữ SDF trong 3D: nhãn thị kính, nhãn mẫu vật trên bàn. Sắc ở mọi mức phóng, thay atlas canvas. Phải thử dấu tiếng Việt (`ữ ặ ễ ỹ ở Ộ Ữ`) |
| idb-keyval | 6.3.0 | Apache-2.0 | Lịch sử, hồ sơ mẫu, phiếu bàn đôi sang IndexedDB (~0,8 KB). localStorage chỉ khoảng 5 MB và chạy đồng bộ. Cần di trú dữ liệu cũ một lần |
| stats-gl, lil-gui | 4.2.3, 0.21.0 | MIT | Chỉ nạp khi `?debug=`: đo thời gian GPU theo bậc Cao/Vừa/Thấp, chỉnh tham số vật liệu đá |

## Đợt C: thử trên nhánh, đo rồi mới quyết

| Thư viện | Bản | Giấy phép | Dùng cho | Điều kiện |
|---|---|---|---|---|
| three 0.187 | r187 (30/10/2026) | MIT | Bản vá, `compileAsync` song song | Kiểm lại từng cảnh và shader `onBeforeCompile`; `@types/three` đổi theo |
| pmndrs/postprocessing | 6.39.6 | Zlib | Thay EffectComposer + bloom tự chế, gộp nhiều hiệu ứng vào một lượt | Đo FPS điện thoại trước và sau; chỉ chạy với WebGL |
| camera-controls | 3.1.2 | MIT | Xoay, pinch trên điện thoại, chuyển máy quay mượt | So với máy quay tự viết trên một dụng cụ |
| @vite-pwa/astro | 2.0.5 (hỗ trợ Astro 7) | MIT | Chơi offline | Loại trừ `/keystatic`, `/api`, `/pagefind`; báo "có bản mới" để người đọc không kẹt nội dung cũ sau mỗi lần designer lưu. **Đã thử trên nhánh** (decision.md 2026-12-07) |
| Motion (`animate` mini) | 15.x | MIT (kiểm lại) | Spring, stagger nếu WAAPI không đủ | Chỉ khi có nhu cầu cụ thể |

## Theo dõi

- **WebGPURenderer + TSL:**
  - shader tuỳ biến (`ShaderMaterial`, `onBeforeCompile`) không chạy trên renderer này, nên phải viết lại toàn bộ khúc xạ, tán sắc, bao thể;
  - EffectComposer cũng không dùng được;
  - iOS trước 26 và Android cũ rơi về WebGL2.
  Chỉ xem lại khi iOS 26 phủ rộng.
- **GSAP 3.x:** miễn phí cả plugin, nhưng giấy phép là của Webflow, có điều khoản thu hồi, không phải MIT.
- **XState v5:** chỉ dùng nếu luồng ca trong `ban.ts` trở nên rối.
- **cannon-es (34 KB):** chỉ cho hình ảnh đá lăn, không được quyết định kết quả, để mã ca vẫn dựng lại đúng.
- **Konva, three.quarks, Rive, Theatre.js, anime.js:** chưa có nhu cầu. three.quarks còn đòi three 0.182 trở lên.

## Không dùng

| Thư viện | Lý do |
|---|---|
| Rapier, Jolt, ammo.js | 0,9–1,6 MB gzip, quá nặng cho điện thoại |
| Phaser 4, PixiJS 8, Two.js | Trùng việc với three.js; vẽ vào canvas nên mất lợi thế truy cập của SVG |
| Babylon, PlayCanvas, Needle | Đổi engine nghĩa là viết lại toàn bộ 3D |
| three-gpu-pathtracer | Chỉ còn bản WebGPU. Có thể dùng dựng ảnh tham chiếu offline để so với bậc Cao |
| ECS (bitECS, miniplex, koota) | Game chỉ có một mẫu đá, vài dụng cụ và một sổ ghi |
| Lottie, dotLottie, Howler, Tone.js, Hammer.js | Nặng hơn nhu cầu; site đã tự làm bằng Web Audio và Pointer Events |
| glTF, KTX2, Draco | Đá sinh thủ tục, không có mô hình để nén |

## Học từ PhET (không cài gì)

Mỗi điều dưới đây có một chỗ tương ứng ở site:
- **Mô hình dữ liệu tách khỏi giao diện:** đúng như cách `hop-dong.ts` và `dung-cu/*` đang làm.
- **"Lab" tự do trước, thử thách sau:** giống Xưởng đi trước Phòng kiểm định.
- **Nút "Đặt lại tất cả" và trạng thái đầu rõ ràng:** Xưởng nên có.
- **Số hiện ngay khi kéo.**
- **Mô tả cho trình đọc màn hình là yêu cầu bắt buộc.**

## Nguồn chính

- three.js: https://github.com/mrdoob/three.js/releases
- Hỗ trợ WebGPU: https://web.dev/blog/webgpu-supported-major-browsers
- troika: https://github.com/protectwise/troika
- postprocessing: https://github.com/pmndrs/postprocessing
- camera-controls: https://github.com/yomotsu/camera-controls
- stats-gl: https://www.npmjs.com/package/stats-gl
- idb-keyval: https://www.npmjs.com/package/idb-keyval
- @vite-pwa/astro: https://vite-pwa-org.netlify.app/frameworks/astro
- View Transitions:
  - https://caniuse.com/cross-document-view-transitions
  - https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available
- `@starting-style`: https://web.dev/blog/baseline-entry-animations
- Animation theo cuộn: https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/
- Giấy phép GSAP: https://gsap.com/community/standard-license/
- Motion: https://motion.dev/docs/animate
- PhET: https://github.com/phetsims/scenery
- Phaser: https://phaser.io/download/stable

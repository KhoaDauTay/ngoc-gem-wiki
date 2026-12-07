# Nâng cấp sau V15: các đợt v1–v5

Mỗi `vN.md` là kế hoạch duy nhất của đợt đó: mục tiêu, việc xếp ưu tiên có mã nguồn, bảng chia file theo agent, tiêu chí xong. Ba tài liệu đề xuất gốc giữ lại để tra chi tiết: `nghien-cuu.md` (NC-n, Researcher), `game.md` (GD-n, Game Design), `3d.md` (3D-Đn, 3D Design). PD-n là việc của bản Product Design trong từng `vN.md`.

| Đợt | Trọng tâm | Agent | Trạng thái |
|---|---|---|---|
| v1 | Hình trong dụng cụ: 3D bốn dụng cụ, `daSac`, `chietSuatBeta`/`quangTinh`, `kieuBaoThe`, L1–L19 (`docs/3d/hinh-trong-dung-cu/ke-hoach.md`) | — | Đã làm trong cây làm việc; chưa commit, chưa tag (06/12/2026) |
| v2 | Lỗi chặn game (GD-1, GD-8), chặn NaN chung (3D-Đ1), tìm kiếm và đọc bài, sửa số lệch nguồn | 10 | Chưa làm |
| v3 | Xưởng và ca kiểm định cho người mới, đá thô có vân, khôi phục WebGL, dữ liệu cho 20 đá quen, cờ `--thieu` | 10 | Chưa làm |
| v4 | Quét nội dung (quang tính, nβ, 2V, quang phổ ≥ 50 đá), bài mỏng, trang thuật ngữ, ca tập và nghi vấn đúng cách, cabochon, draw call | 10 | Chưa làm |
| v5 | Đầu trang, bàn phím, in, ca trực tăng dần, luyện theo mỏ, Sổ mẫu theo mỏ, opal và đổi màu alexandrite, thuật ngữ và link chéo | 10 | Chưa làm |
| v6 | Dọn việc treo v2–v5 (draw call, cờ ánh labrador trên bàn, cảnh báo WebGL, tương phản màu đá, quy ước `trang`, NC-15, đa sắc 6 đá, thuật ngữ), tìm không dấu, "Đánh giá chất lượng" cho người mua, vùng bấm Sổ mẫu, lưới `/chu-de/` 768 | 10 | Chưa làm |
| v7 | Tên ở chợ tìm ra bài (`tenKhac`), "Đọc tiếp" và neo đọc được ở trang đá, mục lục nổi bài chủ đề, luyện mỏ không đoán được, ca khó cần nhiều phép đo hơn, mắt mèo và hiện tượng theo đèn thật, ảnh mốc hiện tượng, số đầu trang khớp bảng, quang phổ và UV | 10 | Đã qua kiểm ở worktree (07/12/2026); chưa commit, chưa xem deploy |
| v8 | Tên Việt ở mọi chỗ chọn đá (so sánh, mỏ, game, Xưởng, Sổ mẫu), "Dễ nhầm với" lấy lại link sau đổi tên, luyện một đá và luyện nhóm không biết trước đáp án, ca tập chơi lại, tiến độ Bậc 2, mục lục nổi và chip đá ở trang nhóm, mỏ, đoạn trích tìm kiếm, 404, menu 375, đá thô ra nhanh và không vẽ lại bóng, ảnh mốc v7, hướng đèn ở Xưởng, bao thể và trường `mo` có nguồn | 10 | Đã qua kiểm ở worktree (07/12/2026); chưa commit, chưa xem deploy; ảnh mốc v7 chưa chụp |

## Cách chạy một đợt

1. **Mở đợt:** đợt trước đã có tag; `git status` sạch.
2. **Agent làm:** giao theo bảng "Chia file theo agent". Mỗi agent chỉ sửa file của mình, đọc diff đợt trước trên file đó trước khi sửa; cần đổi file của agent khác thì gửi yêu cầu, không tự sửa. Agent kiểm (cuối bảng) là người duy nhất ghi `decision.md`.
3. **Review đọc diff:** `git diff --stat` không có file ngoài bảng chia file; đọc diff từng file theo cột "Cách sửa"; số liệu mới có `nguon`.
4. **Kiểm máy:** `npm run kiem`, `node --test src/**/*.test.ts`, `npm run build`, `npm run quet`, cùng các lệnh riêng trong "Tiêu chí xong" của đợt. Tất cả xanh.
5. **Commit:** `git commit -m "vN: <tóm tắt>"` bằng tài khoản cá nhân (git config local).
6. **Tag:** `git tag vN`.
7. **Push:** `git push && git push origin vN`. Vercel tự build; agent kiểm xem bản deploy một lượt theo dòng "Một lượt xem deploy" rồi ghi "Nhận xét sau khi lên" (commit riêng `vN: nhận xét sau khi lên`).

Luật chung cho mọi đợt: không quiz mới; game không giải hộ, không tự gạch nghi vấn; nguồn chỉ in ở bài; một lịch sử `/lich-su/`; chữ gọn; mọi số liệu có nguồn. Không hai agent cùng một file trong một đợt; mỗi đợt tối đa khoảng 10 agent.

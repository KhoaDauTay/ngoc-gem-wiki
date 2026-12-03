---
name: tu-quyet-dinh
description: Use whenever a choice comes up on the Ngọc gem wiki that would otherwise be a question to the user (scope, naming, which stones/topics next, conflicting sources, design trade-offs, how many agents, what to drop). Decide autonomously, consulting the advisor tool for non-trivial ones, and record every decision in decision.md so the owner can review later without being asked. Not for destructive or outward-facing actions beyond the normal push to the repo.
---

# Tự quyết định và ghi lại

Chủ dự án không muốn bị hỏi việc thường. Mọi lựa chọn mở được quyết ngay, ghi vào `decision.md` ở gốc repo, rồi làm tiếp.

## Khi nào dùng
- Lựa chọn phạm vi: thêm đá/chủ đề nào, bỏ gì, gộp hay tách bài.
- Đặt tên, slug, nhóm, khu trên trang Chủ đề.
- Nguồn mâu thuẫn: chọn số nào, ghi chú ra sao.
- Đánh đổi thiết kế/UI, cấu trúc dữ liệu, số agent chạy song song.
- Agent con báo "cần chủ dự án quyết".

## Khi nào KHÔNG tự quyết (vẫn phải hỏi)
- Xoá vĩnh viễn dữ liệu, ghi đè lịch sử git, force push.
- Đăng nhập, nhập mật khẩu/khoá, đổi biến môi trường, đổi tài khoản git (luôn commit bằng tài khoản cá nhân trong git config local).
- Đăng ra ngoài repo (mạng xã hội, gửi tin nhắn), mua bán.
- Trái với CLAUDE.md: bịa số liệu, dùng ảnh có bản quyền, trình bày chữa bệnh như sự thật.

## Cách quyết
1. Nêu lựa chọn và 2–3 phương án trong đầu.
2. Việc nhỏ, có mặc định rõ (theo CLAUDE.md, theo tiền lệ trong `decision.md`): chọn luôn.
3. Việc lớn hoặc khó đảo ngược (schema, cấu trúc trang, xoá nội dung, lệch tiền lệ): gọi `advisor` trước, rồi chọn.
4. Ưu tiên: đúng nguồn > dễ cho người đọc > designer tự sửa được trong Keystatic > ít code.
5. Chọn phương án đảo ngược được nếu hai bên ngang nhau.

## Ghi vào decision.md
Thêm một mục lên **đầu** phần "Nhật ký" (mới nhất trên cùng), đúng mẫu:

```markdown
### YYYY-MM-DD — <tên quyết định ngắn>
- **Bối cảnh:** <vì sao phải chọn, 1 câu>
- **Quyết định:** <chọn gì>
- **Lý do:** <1–2 câu>
- **Phương án bỏ:** <các phương án khác, ngắn>
- **Đảo ngược:** <dễ / khó, làm sao nếu chủ dự án muốn đổi>
```

- Ngày tuyệt đối (không "hôm qua").
- Tiếng Việt có dấu, ngắn gọn; không chép số liệu dài, chỉ trỏ file.
- Quyết định đã ghi là tiền lệ: lần sau gặp lại thì làm theo, không ghi lặp.
- Khi chủ dự án sửa một quyết định: cập nhật mục cũ (thêm dòng **Chủ dự án đổi:** …), không xoá.

## Báo lại
Cuối lượt, trong tin nhắn cho chủ dự án, liệt kê ngắn các quyết định mới (một dòng mỗi cái) kèm câu "chi tiết trong decision.md". Không hỏi xác nhận.

# Quy trình làm việc nhóm

## 1. Nhận việc
- Mỗi việc là 1 **issue**. Người làm tự gán mình vào issue và kéo thẻ sang cột "Đang làm" trên bảng Project.

## 2. Mở nhánh
- Tạo nhánh từ `main` mới nhất: `git switch main && git pull && git switch -c <loai>/<ten-viec>`.
- Loại: `feat` (tính năng), `fix` (sửa lỗi), `docs` (tài liệu), `chore` (việc vặt).
- Ví dụ: `feat/form-dat-hang`, `fix/tinh-sai-phi-giao`.

## 3. Viết commit
- Dạng `<loai>: <việc đã làm>`, ví dụ `feat: thêm bước chọn quận`.
- Mỗi commit làm 1 việc, đọc tiêu đề là hiểu.

## 4. Mở PR
- `git push -u origin <nhánh>` rồi `gh pr create`.
- Phần mô tả ghi: làm gì · vì sao · cách kiểm · `Closes #<số issue>`.
- Sửa nhỏ (1–2 dòng) thì được push thẳng lên `main`, không cần PR.

## 5. Duyệt và merge
- Cần **1 người khác** bấm Approve; người viết PR không tự duyệt.
- Có góp ý thì sửa trên cùng nhánh, push lên; PR tự cập nhật và phải được duyệt lại.
- Người duyệt bấm **Squash and merge**, rồi xóa nhánh.

## 6. Không commit
- File `.env` (khóa bí mật), `node_modules/`, `.next/`.

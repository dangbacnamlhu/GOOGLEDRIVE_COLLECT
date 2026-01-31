# Phân tích dự án GOOGLEDRIVE_COLLECT & Tối ưu Google Apps Script

## 1. Tổng quan dự án

| Thành phần | Mô tả |
|------------|--------|
| **Mục đích** | Hệ thống quản lý MSDS (Material Safety Data Sheet) – thu thập và sắp xếp file từ Form theo NCC (MST) và Buyer |
| **Form 1** | Thu thập thông tin Nhà cung cấp (MST, tên công ty, địa chỉ...) |
| **Form 2** | Form nộp hàng: MST, Tên thương mại, Nhân viên thu mua (dropdown), Upload file MSDS |
| **Khóa liên kết** | Mã số thuế (MST) |
| **Drive** | File lưu theo folder MST; tên file: `[MST] - [Buyer] - [Tên hàng] - [Ngày].ext` |
| **File trùng** | File cũ cùng tên hàng → chuyển vào `Archive_Old_Versions` |

---

## 2. Phân tích các file trong dự án

### 2.1 `.cursorrules`
- **Vai trò:** Quy tắc cho AI trong Cursor (chuyên gia Apps Script, quy tắc Form/Drive/Archive).
- **Nội dung:** 5 quy tắc ngắn gọn, trùng với logic trong README và Main.gs.

### 2.2 `README.md`
- **Vai trò:** Hướng dẫn triển khai đầy đủ (Drive, Form 1/2, cài script, trigger, filter).
- **Lưu ý:** Trong README có nhúng lại toàn bộ code; bản “chuẩn” để chạy nên lấy từ **Main.gs** để tránh lệch khi chỉnh sửa.

### 2.3 `Main.gs`
- **Vai trò:** Mã nguồn chính – gắn vào **Form 2** (Trình chỉnh sửa kịch bản).
- **Luồng xử lý:**
  1. `onFormSubmit(e)` lấy MST, Tên thương mại, Buyer, danh sách `fileIds` từ câu trả lời.
  2. Lấy/tạo folder MST và folder `Archive_Old_Versions`.
  3. Với mỗi file: đặt tên mới → tìm file trùng tên → đổi tên + chuyển bản cũ vào Archive → đổi tên file mới, add vào folder MST, remove khỏi vị trí cũ.

---

## 3. Các vấn đề & rủi ro trong code hiện tại

| # | Vấn đề | Mức độ | Mô tả |
|---|--------|--------|--------|
| 1 | **Vị trí file Form** | Cao | Form upload lưu file vào **folder đính kèm của Form/Sheet**, không phải Root. `DriveApp.getRootFolder().removeFile(file)` có thể không remove được → file vẫn nằm trong folder Form. |
| 2 | **CONFIG.MASTER_SHEET_ID** | Thấp | Khai báo trong CONFIG nhưng không dùng trong code (dead config). |
| 3 | **Không bắt lỗi** | Cao | Không có try-catch; một file lỗi (quyền, xóa, rename) có thể làm cả trigger fail, không xử lý nổi các file còn lại. |
| 4 | **Nhiều file một lần gửi** | Trung bình | Cùng một câu trả lời “Tên thương mại” cho mọi file trong submission – đúng nếu 1 sản phẩm nhiều file; sai nếu Form cho phép nhiều sản phẩm khác tên trong một lần gửi. |
| 5 | **Tên file trùng ngày** | Trung bình | `getFilesByName(newName)` chỉ trùng khi cùng MST + Buyer + Tên hàng + **cùng ngày**. Nếu cùng ngày gửi 2 lần thì mới archive bản cũ; logic đúng nhưng cần rõ trong tài liệu. |
| 6 | **Quota & thời gian chạy** | Trung bình | Trigger “On form submit” giới hạn ~6 phút; nhiều file + nhiều Drive API có thể chạm quota hoặc timeout. |

---

## 4. Các cách tối ưu trên Google Apps Script

### 4.1 Đúng vị trí file Form (quan trọng)
- File upload từ Form nằm trong folder của **Spreadsheet đính kèm Form** (Response folder).
- **Cách làm:** Sau khi `targetFolder.addFile(file)`, remove file khỏi **parent hiện tại** của file thay vì Root:
  - Lấy parent: `const parents = file.getParents(); if (parents.hasNext()) parents.next().removeFile(file);`
- Như vậy file không còn nằm trong folder Form, chỉ còn trong folder MST.

### 4.2 Dùng PropertiesService cho CONFIG (tùy chọn)
- Để đổi `PARENT_FOLDER_ID` / `MASTER_SHEET_ID` mà không cần sửa code và deploy lại:
  - Dùng `PropertiesService.getScriptProperties().getProperty('PARENT_FOLDER_ID')` và set trong Project Settings hoặc bằng script một lần.
- Code chỉ cần đọc từ Script Properties thay vì hằng số.

### 4.3 Xử lý lỗi từng file (try-catch theo file)
- Bọc xử lý **từng file** trong `try/catch`: nếu một file lỗi thì ghi log (hoặc ghi vào Sheet), tiếp tục xử lý file khác.
- Tránh toàn bộ trigger fail chỉ vì một file.

### 4.4 Giảm gọi Drive không cần thiết
- Tránh gọi `DriveApp.getRootFolder()` nếu không dùng.
- Dùng một lần `getFolderById`/`getFileById` rồi tái sử dụng biến (code hiện tại đã ổn).
- Nếu sau này mở rộng: có thể dùng **Advanced Drive Service** (Drive API v3) để batch (nhiều thao tác trong một request) nếu cần tối ưu nặng.

### 4.5 Trigger và quota
- **On form submit:** thời gian chạy tối đa ~6 phút; tổng thời gian chạy/ngày có giới hạn (tài khoản consumer/workspace).
- Nếu một lần gửi quá nhiều file, cân nhắc:
  - Giới hạn số file tối đa mỗi câu hỏi (Form), hoặc
  - Chuyển phần “di chuyển file” sang trigger time-driven (chạy mỗi vài phút, xử lý hàng đợi) – phức tạp hơn.

### 4.6 Lock khi cùng MST (tùy chọn)
- Nếu nhiều người cùng lúc gửi Form cho cùng MST, có thể tranh chạy khi tạo folder / archive.
- Dùng `LockService.getScriptLock().tryLock(30000)` trước khi xử lý Drive, unlock khi xong; nếu không lấy được lock thì retry hoặc ghi log.

### 4.7 Bỏ hoặc dùng MASTER_SHEET_ID
- Hoặc xóa `MASTER_SHEET_ID` khỏi CONFIG nếu không dùng.
- Hoặc dùng để ghi log lỗi / lịch sử nộp file vào một Sheet (ví dụ: timestamp, MST, buyer, tên file, lỗi nếu có).

### 4.8 Tên file an toàn
- MST/tên hàng/buyer có ký tự đặc biệt (`/ \ : * ? " < > |`) có thể gây lỗi trên một số hệ thống.
- Có thể chuẩn hóa: thay ký tự cấm bằng `_` hoặc bỏ, trước khi ghép vào `newName`.

---

## 5. Checklist triển khai trên Apps Script (copy code)

1. **Mở Form 2** → Menu (3 chấm) → **Trình chỉnh sửa kịch bản** (Extensions → Apps Script).
2. **Xóa code mẫu** trong `Code.gs`, **copy toàn bộ nội dung từ `Main.gs`** (trong repo) và dán vào.
3. **Sửa CONFIG:**
   - `PARENT_FOLDER_ID`: mở folder gốc KHO_MSDS trên Drive → URL dạng `.../folders/xxxxxxxx` → copy đoạn `xxxxxxxx`.
   - `MASTER_SHEET_ID`: nếu dùng Sheet tổng thì lấy từ URL Sheet (`.../d/xxxxxxxx/...`); không dùng thì có thể để nguyên hoặc xóa trong code.
4. **Lưu** (Ctrl+S), đặt tên dự án nếu cần.
5. **Trigger:**
   - Biểu tượng **Trình kích hoạt** (bên trái) → **Thêm trình kích hoạt**.
   - Hàm: `onFormSubmit`, Sự kiện: **Từ biểu mẫu** → **Khi gửi biểu mẫu**.
6. **Lần chạy đầu:** Có thể cần **Xem lại quyền** (authorize) khi test gửi Form.

---

## 6. Tóm tắt nhanh: làm gì trên Apps Script

| Việc nên làm | Mục đích |
|--------------|----------|
| Remove file khỏi **parent hiện tại** thay vì Root | File Form nằm trong folder Form/Sheet, không phải Root |
| Thêm try-catch **theo từng file** + ghi log/Sheet | Tránh cả trigger fail vì 1 file lỗi |
| Bỏ hoặc dùng `MASTER_SHEET_ID` | Tránh config thừa; hoặc dùng để ghi log |
| (Tùy chọn) CONFIG qua Script Properties | Đổi folder/Sheet không cần sửa code |
| (Tùy chọn) Lock khi xử lý Drive | An toàn khi nhiều submission cùng MST |
| Chuẩn hóa ký tự cấm trong tên file | Tránh lỗi tên file trên Drive/OS |

Bạn có thể copy trực tiếp `Main.gs` vào trình chỉnh sửa kịch bản của Form 2, sửa 2 ID trong CONFIG rồi tạo trigger như trên. Nếu muốn, tôi có thể đề xuất phiên bản `Main.gs` đã áp dụng các tối ưu (remove đúng parent, try-catch, dùng MASTER_SHEET_ID để ghi lỗi).

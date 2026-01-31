Đây là bộ nội dung hoàn chỉnh để bạn thiết lập vào Cursor và triển khai hệ thống quản lý MSDS. Tôi đã gộp tất cả logic: 2 Form, Đa Buyer, Phân loại Folder theo MST và xử lý file bản cũ.
​1. Thiết lập File .cursorrules (Để AI luôn hiểu đúng dự án)
​Bạn tạo một file tên là .cursorrules trong thư mục dự án trên Cursor và dán nội dung này vào. Nó giúp AI không trả lời lạc đề:
Bạn là chuyên gia Google Apps Script. Dự án: Hệ thống Quản lý MSDS.
Quy tắc:
1. Hệ thống dùng 2 Form: Form 1 (Thông tin NCC), Form 2 (Nộp mặt hàng).
2. Key kết nối giữa 2 Form là "Mã số thuế".
3. Form 2 có Dropdown chọn "Nhân viên thu mua" (Buyer).
4. File trên Drive phải lưu vào Folder theo MST. Tên file: [MST] - [Buyer] - [Tên hàng] - [Ngày].
5. Nếu có file trùng tên hàng, di chuyển file cũ vào thư mục "Archive_Old_Versions".
2. File Main.gs (Mã nguồn chính - Dán vào Cursor để quản lý)
​Đây là code tổng hợp tất cả các bước chúng ta đã chốt:
/**
 * DỰ ÁN QUẢN LÝ MSDS - PHIÊN BẢN ĐA BUYER & PHÂN LOẠI MST
 * Cài đặt: Dán vào Script của Form 2 (Form nộp hàng)
 */

const CONFIG = {
  PARENT_FOLDER_ID: "ID_THU_MUC_GOC_CUA_BAN", // Thay ID thư mục KHO_MSDS
  MASTER_SHEET_ID: "ID_FILE_SHEETS_TONG"     // Thay ID file Sheets của bạn
};

function onFormSubmit(e) {
  const itemResponses = e.response.getItemResponses();
  let mst = "", tenHang = "", buyer = "", fileIds = [];

  // 1. Trích xuất dữ liệu từ câu trả lời của NCC
  itemResponses.forEach(item => {
    const title = item.getItem().getTitle();
    const response = item.getResponse();
    
    if (title.includes("Mã số thuế")) mst = response.toString().trim();
    if (title.includes("Tên thương mại")) tenHang = response.toString().trim();
    if (title.includes("Nhân viên thu mua")) buyer = response.toString().trim();
    if (item.getItem().getType() == FormApp.ItemType.FILE_UPLOAD) fileIds = response;
  });

  if (!mst || fileIds.length === 0) return;

  // 2. Xử lý Thư mục
  const parentFolder = DriveApp.getFolderById(CONFIG.PARENT_FOLDER_ID);
  const targetFolder = getOrCreateFolder(parentFolder, mst);
  const archiveFolder = getOrCreateFolder(targetFolder, "Archive_Old_Versions");

  // 3. Xử lý File
  fileIds.forEach(fileId => {
    const file = DriveApp.getFileById(fileId);
    const timeStamp = Utilities.formatDate(new Date(), "GMT+7", "dd-MM-yyyy");
    const extension = file.getName().substring(file.getName().lastIndexOf("."));
    const newName = `${mst} - ${buyer} - ${tenHang} - (${timeStamp})${extension}`;

    // Kiểm tra trùng và lưu trữ bản cũ
    const existingFiles = targetFolder.getFilesByName(newName);
    while (existingFiles.hasNext()) {
      let oldFile = existingFiles.next();
      oldFile.setName("OLD_" + timeStamp + "_" + oldFile.getName());
      archiveFolder.addFile(oldFile);
      targetFolder.removeFile(oldFile);
    }

    // Lưu file mới
    file.setName(newName);
    targetFolder.addFile(file);
    DriveApp.getRootFolder().removeFile(file);
  });
}

/**
 * Hàm hỗ trợ tìm hoặc tạo thư mục
 */
function getOrCreateFolder(parent, folderName) {
  const folders = parent.getFoldersByName(folderName);
  return folders.hasNext() ? folders.next() : parent.createFolder(folderName);
}
3. Quy trình Triển khai Chuẩn (Tóm tắt để bạn theo dõi)
​Bước 1: Chuẩn bị Google Drive
​Tạo thư mục gốc KHO_MSDS. Chuột phải -> Lấy ID (đoạn mã sau /folders/ trên URL).
​Tạo file Google Sheets tổng để nhận data từ 2 Form.
​Bước 2: Tạo Form 1 (Hồ sơ NCC)
​Các câu hỏi: Tên công ty, Mã số thuế, Địa chỉ...
​Mục đích: Lấy danh sách NCC chuẩn.
​Bước 3: Tạo Form 2 (Nộp hàng - Quan trọng nhất)
​Câu hỏi 1: Mã số thuế (Bắt buộc).
​Câu hỏi 2: Tên thương mại mặt hàng.
​Câu hỏi 3: Nhân viên thu mua phụ trách (Dropdown: An, Bình, Chi...).
​Câu hỏi 4: Đính kèm MSDS (Upload file).
​Vào Cài đặt Form -> Bật "Hiển thị liên kết để gửi câu trả lời khác".
​Bước 4: Cài đặt Code (Làm thủ công do máy bị khóa Admin)
​Mở Form 2 -> Nhấp vào 3 chấm -> Trình chỉnh sửa kịch bản.
​Copy code từ Cursor dán vào đây. Thay 2 cái ID ở phần CONFIG.
​Nhấn nút Lưu (Save).
​Chọn biểu tượng Đồng hồ (Trình kích hoạt) bên trái -> Thêm Trình kích hoạt:
​Chọn hàm chạy: onFormSubmit.
​Sự kiện: Đang gửi biểu mẫu (On form submit).
​Bước 5: Quản lý và Filter
​Các Buyer mở Sheet kết quả của Form 2.
​Dùng tính năng Bộ lọc (Filter) tại cột "Nhân viên thu mua" để xem danh sách hàng mình phụ trách.
​Tại sao quy trình này tối ưu cho bạn?
​Dễ cho bạn: Không phải quản lý mã nguyên liệu phức tạp, chỉ cần filter theo tên mình.
​An toàn: Chỉ lộ tên Buyer, không lộ danh mục sản xuất.
​Gọn gàng: Drive tự động ngăn nắp theo MST, không bao giờ lo file đè lên nhau mà mất bản cũ.
​Bạn hãy thử copy phần code này vào Cursor để AI "đọc" qua một lần, nếu bạn muốn sửa tên Buyer hay thêm tính năng gì, chỉ cần bảo AI của Cursor sửa trực tiếp trên file này nhé!
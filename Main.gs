/**
 * ╔══════════════════════════════════════════════════════════════════════════════╗
 * ║          DỰ ÁN QUẢN LÝ MSDS - PHIÊN BẢN ĐẦY ĐỦ                               ║
 * ║          Tạo Form 1, Form 2 tự động + Xử lý file upload                       ║
 * ╚══════════════════════════════════════════════════════════════════════════════╝
 * 
 * HƯỚNG DẪN SỬ DỤNG:
 * ──────────────────
 * 1. Vào Google Drive → Tạo thư mục "KHO_MSDS" → Copy ID từ URL
 * 2. Paste code này vào: https://script.google.com/home → New Project
 * 3. Sửa CONFIG bên dưới (thay ID thư mục, danh sách Buyer)
 * 4. Chạy hàm setupAll() → Tự động tạo Form 1, Form 2, Sheet tổng
 * 5. Copy link Form 1 gửi NCC đăng ký, link Form 2 gửi NCC nộp hàng
 * 6. Thêm Trigger cho Form 2: onFormSubmit → On form submit
 * 
 * LƯU Ý: Chạy setupAll() CHỈ 1 LẦN. Sau đó chỉ cần trigger onFormSubmit.
 */

// ════════════════════════════════════════════════════════════════════════════════
// CẤU HÌNH - SỬA CÁC GIÁ TRỊ NÀY TRƯỚC KHI CHẠY
// ════════════════════════════════════════════════════════════════════════════════

const CONFIG = {
  // [BẮT BUỘC] ID thư mục gốc KHO_MSDS trên Drive
  // Cách lấy: Mở folder trên Drive → URL dạng .../folders/xxxxxxxx → copy "xxxxxxxx"
  PARENT_FOLDER_ID: "ID_THU_MUC_GOC_CUA_BAN",
  
  // [TÙY CHỌN] Tên các thư mục/file sẽ tạo
  FOLDER_NAME: "KHO_MSDS",
  SHEET_NAME: "MSDS_Data_Tong",
  FORM1_NAME: "Form 1 - Đăng ký Nhà Cung Cấp",
  FORM2_NAME: "Form 2 - Nộp Mặt Hàng MSDS",
  
  // [TÙY CHỌN] Danh sách Nhân viên thu mua (Buyer) - thêm/bớt tùy ý
  BUYERS: ["An", "Bình", "Chi", "Dũng", "Em"],
  
  // [TỰ ĐỘNG] Các ID này sẽ được điền sau khi chạy setupAll()
  MASTER_SHEET_ID: "",  // ID Sheet tổng (tự động tạo)
  FORM1_ID: "",         // ID Form 1 (tự động tạo)
  FORM2_ID: ""          // ID Form 2 (tự động tạo)
};

// ════════════════════════════════════════════════════════════════════════════════
// PHẦN 1: TẠO FORM 1 - ĐĂNG KÝ NHÀ CUNG CẤP
// ════════════════════════════════════════════════════════════════════════════════

/**
 * Tạo Form 1 - Đăng ký thông tin Nhà Cung Cấp
 * Mục đích: Thu thập MST, Tên công ty, Địa chỉ, SĐT, Email của NCC
 * 
 * @returns {Object} { formUrl, editUrl, formId }
 */
function createForm1_DangKyNCC() {
  console.log("🔨 Đang tạo Form 1 - Đăng ký NCC...");
  
  const form = FormApp.create(CONFIG.FORM1_NAME);
  
  // Mô tả Form
  form.setDescription(
    "Vui lòng điền đầy đủ thông tin Nhà Cung Cấp.\n" +
    "Mã số thuế sẽ được dùng làm khóa liên kết khi nộp MSDS."
  );
  
  // Câu hỏi 1: Tên công ty (bắt buộc)
  form.addTextItem()
    .setTitle("Tên công ty")
    .setHelpText("Tên đầy đủ của Nhà Cung Cấp")
    .setRequired(true);
  
  // Câu hỏi 2: Mã số thuế (bắt buộc) - KEY LIÊN KẾT
  form.addTextItem()
    .setTitle("Mã số thuế")
    .setHelpText("MST 10 hoặc 13 số - Đây là khóa liên kết với Form nộp hàng")
    .setRequired(true);
  
  // Câu hỏi 3: Địa chỉ
  form.addParagraphTextItem()
    .setTitle("Địa chỉ")
    .setHelpText("Địa chỉ trụ sở chính")
    .setRequired(false);
  
  // Câu hỏi 4: Số điện thoại
  form.addTextItem()
    .setTitle("Số điện thoại liên hệ")
    .setRequired(false);
  
  // Câu hỏi 5: Email
  form.addTextItem()
    .setTitle("Email liên hệ")
    .setRequired(false);
  
  // Câu hỏi 6: Người đại diện
  form.addTextItem()
    .setTitle("Người đại diện / Người liên hệ")
    .setRequired(false);
  
  // Cài đặt Form
  form.setConfirmationMessage(
    "Cảm ơn bạn đã đăng ký!\n" +
    "Vui lòng sử dụng Form 2 để nộp MSDS cho từng mặt hàng."
  );
  form.setAllowResponseEdits(false);
  form.setLimitOneResponsePerUser(false);
  
  const result = {
    formUrl: form.getPublishedUrl(),      // Link để NCC điền
    editUrl: form.getEditUrl(),           // Link để Admin chỉnh sửa Form
    formId: form.getId()
  };
  
  console.log("✅ Form 1 đã tạo xong!");
  console.log("📋 Link Form 1 (gửi NCC): " + result.formUrl);
  console.log("🔧 Link chỉnh sửa Form 1: " + result.editUrl);
  
  return result;
}

// ════════════════════════════════════════════════════════════════════════════════
// PHẦN 2: TẠO FORM 2 - NỘP MẶT HÀNG MSDS
// ════════════════════════════════════════════════════════════════════════════════

/**
 * Tạo Form 2 - Nộp mặt hàng và upload file MSDS
 * Mục đích: NCC nộp file MSDS cho từng mặt hàng, gắn với Buyer phụ trách
 * 
 * @returns {Object} { formUrl, editUrl, formId }
 */
function createForm2_NopMSDS() {
  console.log("🔨 Đang tạo Form 2 - Nộp MSDS...");
  
  const form = FormApp.create(CONFIG.FORM2_NAME);
  
  // Mô tả Form
  form.setDescription(
    "Vui lòng điền thông tin và đính kèm file MSDS.\n" +
    "Mỗi lần gửi = 1 mặt hàng. Có thể gửi nhiều lần cho nhiều mặt hàng."
  );
  
  // Câu hỏi 1: Mã số thuế (bắt buộc) - KEY LIÊN KẾT
  form.addTextItem()
    .setTitle("Mã số thuế")
    .setHelpText("Nhập MST đã đăng ký ở Form 1")
    .setRequired(true);
  
  // Câu hỏi 2: Tên thương mại mặt hàng (bắt buộc)
  form.addTextItem()
    .setTitle("Tên thương mại mặt hàng")
    .setHelpText("Tên sản phẩm / nguyên liệu cần nộp MSDS")
    .setRequired(true);
  
  // Câu hỏi 3: Nhân viên thu mua phụ trách (Dropdown - bắt buộc)
  form.addListItem()
    .setTitle("Nhân viên thu mua phụ trách")
    .setHelpText("Chọn Buyer phụ trách mặt hàng này")
    .setChoiceValues(CONFIG.BUYERS)
    .setRequired(true);
  
  // Câu hỏi 4: Upload file MSDS (bắt buộc)
  form.addFileUploadItem()
    .setTitle("Đính kèm file MSDS")
    .setHelpText("Chấp nhận PDF, Word, Excel, hình ảnh. Tối đa 10MB/file.")
    .setRequired(true);
  
  // Câu hỏi 5: Ghi chú (tùy chọn)
  form.addParagraphTextItem()
    .setTitle("Ghi chú thêm")
    .setHelpText("Thông tin bổ sung nếu có")
    .setRequired(false);
  
  // Cài đặt Form
  form.setConfirmationMessage(
    "Đã nhận file MSDS!\n" +
    "File sẽ được tự động lưu vào thư mục theo MST của bạn.\n" +
    "Bạn có thể gửi tiếp cho mặt hàng khác."
  );
  form.setAllowResponseEdits(false);
  form.setLimitOneResponsePerUser(false);
  
  const result = {
    formUrl: form.getPublishedUrl(),      // Link để NCC điền
    editUrl: form.getEditUrl(),           // Link để Admin chỉnh sửa Form
    formId: form.getId()
  };
  
  console.log("✅ Form 2 đã tạo xong!");
  console.log("📋 Link Form 2 (gửi NCC): " + result.formUrl);
  console.log("🔧 Link chỉnh sửa Form 2: " + result.editUrl);
  
  return result;
}

// ════════════════════════════════════════════════════════════════════════════════
// PHẦN 3: TẠO SHEET TỔNG VÀ LIÊN KẾT FORM
// ════════════════════════════════════════════════════════════════════════════════

/**
 * Tạo Google Sheet tổng để nhận response từ 2 Form
 * 
 * @param {String} form1Id - ID của Form 1
 * @param {String} form2Id - ID của Form 2
 * @returns {Object} { sheetUrl, sheetId }
 */
function createMasterSheet(form1Id, form2Id) {
  console.log("🔨 Đang tạo Sheet tổng...");
  
  const ss = SpreadsheetApp.create(CONFIG.SHEET_NAME);
  
  // Liên kết Form 1 với Sheet (tab riêng)
  if (form1Id) {
    const form1 = FormApp.openById(form1Id);
    form1.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    console.log("✅ Đã liên kết Form 1 với Sheet");
  }
  
  // Liên kết Form 2 với Sheet (tab riêng)
  if (form2Id) {
    const form2 = FormApp.openById(form2Id);
    form2.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    console.log("✅ Đã liên kết Form 2 với Sheet");
  }
  
  const result = {
    sheetUrl: ss.getUrl(),
    sheetId: ss.getId()
  };
  
  console.log("✅ Sheet tổng đã tạo xong!");
  console.log("📊 Link Sheet: " + result.sheetUrl);
  
  return result;
}

// ════════════════════════════════════════════════════════════════════════════════
// PHẦN 4: SETUP TẤT CẢ - CHẠY HÀM NÀY ĐẦU TIÊN
// ════════════════════════════════════════════════════════════════════════════════

/**
 * ⭐ HÀM CHÍNH - CHẠY 1 LẦN ĐỂ TẠO TOÀN BỘ HỆ THỐNG
 * 
 * Tạo: Form 1 + Form 2 + Sheet tổng + Trigger cho Form 2
 * In ra console: Tất cả các link cần thiết
 * 
 * CÁCH CHẠY:
 * 1. Sửa CONFIG.PARENT_FOLDER_ID ở trên
 * 2. Sửa CONFIG.BUYERS nếu cần
 * 3. Chọn hàm "setupAll" trong dropdown
 * 4. Click nút ▶ Run
 * 5. Authorize quyền khi được hỏi
 * 6. Xem kết quả trong tab "Execution log"
 */
function setupAll() {
  console.log("═══════════════════════════════════════════════════════════");
  console.log("🚀 BẮT ĐẦU THIẾT LẬP HỆ THỐNG QUẢN LÝ MSDS");
  console.log("═══════════════════════════════════════════════════════════");
  
  // Kiểm tra CONFIG
  if (CONFIG.PARENT_FOLDER_ID === "ID_THU_MUC_GOC_CUA_BAN") {
    console.error("❌ LỖI: Bạn chưa sửa PARENT_FOLDER_ID trong CONFIG!");
    console.error("   Vui lòng thay 'ID_THU_MUC_GOC_CUA_BAN' bằng ID folder KHO_MSDS trên Drive.");
    return;
  }
  
  // Bước 1: Tạo Form 1
  console.log("\n📌 BƯỚC 1: Tạo Form 1 - Đăng ký NCC");
  const form1Result = createForm1_DangKyNCC();
  
  // Bước 2: Tạo Form 2
  console.log("\n📌 BƯỚC 2: Tạo Form 2 - Nộp MSDS");
  const form2Result = createForm2_NopMSDS();
  
  // Bước 3: Tạo Sheet tổng và liên kết
  console.log("\n📌 BƯỚC 3: Tạo Sheet tổng và liên kết Form");
  const sheetResult = createMasterSheet(form1Result.formId, form2Result.formId);
  
  // Bước 4: Tạo Trigger cho Form 2
  console.log("\n📌 BƯỚC 4: Tạo Trigger xử lý file cho Form 2");
  createForm2Trigger(form2Result.formId);
  
  // In tổng kết
  console.log("\n═══════════════════════════════════════════════════════════");
  console.log("✅ THIẾT LẬP HOÀN TẤT! SAO CHÉP CÁC LINK DƯỚI ĐÂY:");
  console.log("═══════════════════════════════════════════════════════════");
  console.log("\n📋 FORM 1 - Đăng ký NCC (gửi link này cho NCC điền thông tin):");
  console.log("   " + form1Result.formUrl);
  console.log("\n📋 FORM 2 - Nộp MSDS (gửi link này cho NCC nộp file):");
  console.log("   " + form2Result.formUrl);
  console.log("\n📊 SHEET TỔNG (xem tất cả response tại đây):");
  console.log("   " + sheetResult.sheetUrl);
  console.log("\n🔧 Link chỉnh sửa Form 1:");
  console.log("   " + form1Result.editUrl);
  console.log("\n🔧 Link chỉnh sửa Form 2:");
  console.log("   " + form2Result.editUrl);
  console.log("\n═══════════════════════════════════════════════════════════");
  console.log("📁 File MSDS sẽ được lưu vào: Folder theo MST trong " + CONFIG.FOLDER_NAME);
  console.log("═══════════════════════════════════════════════════════════");
  
  return {
    form1Url: form1Result.formUrl,
    form2Url: form2Result.formUrl,
    sheetUrl: sheetResult.sheetUrl
  };
}

/**
 * Tạo Trigger tự động cho Form 2
 * Khi có response mới → chạy onFormSubmit()
 */
function createForm2Trigger(form2Id) {
  // Xóa trigger cũ (nếu có) để tránh trùng
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === "onFormSubmit") {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  
  // Tạo trigger mới
  ScriptApp.newTrigger("onFormSubmit")
    .forForm(form2Id)
    .onFormSubmit()
    .create();
  
  console.log("✅ Đã tạo Trigger cho Form 2 → onFormSubmit()");
}

// ════════════════════════════════════════════════════════════════════════════════
// PHẦN 5: XỬ LÝ KHI FORM 2 ĐƯỢC GỬI (TRIGGER TỰ ĐỘNG CHẠY)
// ════════════════════════════════════════════════════════════════════════════════

/**
 * Hàm xử lý khi Form 2 được submit
 * Tự động chạy bởi Trigger - KHÔNG CẦN GỌI THỦ CÔNG
 * 
 * Luồng xử lý:
 * 1. Lấy MST, Tên hàng, Buyer, File từ response
 * 2. Tạo folder MST (nếu chưa có) trong KHO_MSDS
 * 3. Tạo folder Archive_Old_Versions (nếu chưa có)
 * 4. Đổi tên file: [MST] - [Buyer] - [Tên hàng] - (dd-MM-yyyy).ext
 * 5. Nếu trùng tên → chuyển file cũ vào Archive
 * 6. Lưu file mới vào folder MST
 * 
 * @param {Object} e - Event object từ Form submit
 */
function onFormSubmit(e) {
  const itemResponses = e.response.getItemResponses();
  let mst = "", tenHang = "", buyer = "", fileIds = [];

  // 1. Trích xuất dữ liệu từ câu trả lời
  itemResponses.forEach(item => {
    const title = item.getItem().getTitle();
    const response = item.getResponse();
    
    // Khớp với tên câu hỏi trong Form 2
    if (title.includes("Mã số thuế")) mst = response.toString().trim();
    if (title.includes("Tên thương mại")) tenHang = response.toString().trim();
    if (title.includes("Nhân viên thu mua")) buyer = response.toString().trim();
    if (item.getItem().getType() == FormApp.ItemType.FILE_UPLOAD) fileIds = response;
  });

  // Kiểm tra dữ liệu bắt buộc
  if (!mst || fileIds.length === 0) {
    console.warn("⚠️ Thiếu MST hoặc không có file → Bỏ qua");
    return;
  }

  // 2. Xử lý Thư mục
  const parentFolder = DriveApp.getFolderById(CONFIG.PARENT_FOLDER_ID);
  const targetFolder = getOrCreateFolder(parentFolder, mst);
  const archiveFolder = getOrCreateFolder(targetFolder, "Archive_Old_Versions");

  // 3. Xử lý từng File (try-catch để 1 file lỗi không làm fail cả trigger)
  const timeStamp = Utilities.formatDate(new Date(), "GMT+7", "dd-MM-yyyy");
  
  fileIds.forEach(fileId => {
    try {
      const file = DriveApp.getFileById(fileId);
      const originalName = file.getName();
      const extension = originalName.includes(".") 
        ? originalName.substring(originalName.lastIndexOf(".")) 
        : "";
      
      // Tên file mới: [MST] - [Buyer] - [Tên hàng] - (dd-MM-yyyy).ext
      const newName = `${mst} - ${buyer} - ${tenHang} - (${timeStamp})${extension}`;

      // Kiểm tra file trùng tên và lưu trữ bản cũ
      const existingFiles = targetFolder.getFilesByName(newName);
      while (existingFiles.hasNext()) {
        const oldFile = existingFiles.next();
        const archiveName = "OLD_" + timeStamp + "_" + oldFile.getName();
        oldFile.setName(archiveName);
        archiveFolder.addFile(oldFile);
        targetFolder.removeFile(oldFile);
        console.log("📦 Đã archive file cũ: " + archiveName);
      }

      // Đổi tên và lưu file mới
      file.setName(newName);
      targetFolder.addFile(file);
      
      // Xóa file khỏi folder gốc (folder Form upload, không phải Root)
      const parents = file.getParents();
      if (parents.hasNext()) {
        parents.next().removeFile(file);
      }
      
      console.log("✅ Đã lưu file: " + newName);
      
    } catch (err) {
      console.error("❌ Lỗi xử lý file " + fileId + ": " + err.message);
    }
  });
  
  console.log("✅ Hoàn tất xử lý Form submit cho MST: " + mst);
}

// ════════════════════════════════════════════════════════════════════════════════
// PHẦN 6: CÁC HÀM HỖ TRỢ
// ════════════════════════════════════════════════════════════════════════════════

/**
 * Tìm hoặc tạo thư mục con trong thư mục cha
 * 
 * @param {Folder} parent - Thư mục cha
 * @param {String} folderName - Tên thư mục cần tìm/tạo
 * @returns {Folder} Thư mục tìm được hoặc mới tạo
 */
function getOrCreateFolder(parent, folderName) {
  const folders = parent.getFoldersByName(folderName);
  return folders.hasNext() ? folders.next() : parent.createFolder(folderName);
}

/**
 * Hàm test - Chạy riêng để kiểm tra CONFIG
 */
function testConfig() {
  console.log("🔍 Kiểm tra CONFIG...");
  
  if (CONFIG.PARENT_FOLDER_ID === "ID_THU_MUC_GOC_CUA_BAN") {
    console.error("❌ PARENT_FOLDER_ID chưa được cấu hình!");
    return false;
  }
  
  try {
    const folder = DriveApp.getFolderById(CONFIG.PARENT_FOLDER_ID);
    console.log("✅ Tìm thấy folder: " + folder.getName());
    console.log("✅ Danh sách Buyer: " + CONFIG.BUYERS.join(", "));
    return true;
  } catch (err) {
    console.error("❌ Không tìm thấy folder với ID: " + CONFIG.PARENT_FOLDER_ID);
    console.error("   Chi tiết lỗi: " + err.message);
    return false;
  }
}

// ════════════════════════════════════════════════════════════════════════════════
// GHI CHÚ BỔ SUNG
// ════════════════════════════════════════════════════════════════════════════════
/**
 * 📌 CẤU TRÚC THƯ MỤC SAU KHI CHẠY:
 * 
 * KHO_MSDS/
 * ├── 0123456789/                          ← Folder theo MST
 * │   ├── Archive_Old_Versions/            ← Chứa file cũ bị thay thế
 * │   │   └── OLD_31-01-2026_...pdf
 * │   └── 0123456789 - An - Hóa chất X - (31-01-2026).pdf
 * ├── 9876543210/
 * │   ├── Archive_Old_Versions/
 * │   └── 9876543210 - Bình - Nguyên liệu Y - (31-01-2026).pdf
 * └── ...
 * 
 * 📌 DANH SÁCH HÀM:
 * - setupAll()              → Chạy 1 lần để tạo toàn bộ hệ thống
 * - testConfig()            → Test kiểm tra CONFIG trước khi chạy
 * - createForm1_DangKyNCC() → Tạo riêng Form 1 (nếu cần)
 * - createForm2_NopMSDS()   → Tạo riêng Form 2 (nếu cần)
 * - onFormSubmit(e)         → Tự động chạy khi Form 2 submit (không gọi thủ công)
 * 
 * 📌 LƯU Ý QUAN TRỌNG:
 * 1. Chạy setupAll() CHỈ 1 LẦN. Chạy lại sẽ tạo Form/Sheet mới.
 * 2. Sau khi chạy, lưu lại các link Form để gửi NCC.
 * 3. Xem log trong Executions nếu cần debug.
 * 4. Thay đổi BUYERS: sửa CONFIG.BUYERS rồi vào Form 2 edit câu hỏi dropdown.
 */

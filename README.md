# FB Spreadsheet Messenger

Userscript biến giao diện Messenger trên Facebook Web thành một bảng tính kiểu Google Sheets.
Bạn vẫn dùng chính phiên đăng nhập Messenger đang mở. Script chỉ đọc và gửi tin qua trang này, không gửi dữ liệu đi đâu cả.

Phiên bản hiện tại: **2.1.0**

---

## 1. Cài đặt

1. Cài một trình quản lý userscript cho trình duyệt: **Tampermonkey** hoặc **Violentmonkey**.
2. Mở extension, chọn **Tạo script mới**, xóa nội dung mẫu, dán toàn bộ nội dung file `FB_Spreadsheet_Messenger.user.js`, rồi lưu (Ctrl+S).
   Cách khác: kéo thả file `.user.js` vào trình duyệt, extension sẽ tự hỏi cài đặt.
3. Mở `https://www.facebook.com/messages` (hoặc `web.facebook.com`) và tải lại trang (F5).
4. Giao diện bảng tính sẽ tự phủ kín màn hình.

> **Yêu cầu quan trọng:** Facebook phải để ngôn ngữ **Tiếng Việt**. Script nhận diện tin nhắn qua các nhãn tiếng Việt như `Đoạn chat` và `Nhập, Tin nhắn do ...`. Nếu để tiếng Anh, bảng sẽ trống.

---

## 2. Làm quen với giao diện

| Khu vực | Ý nghĩa |
|---|---|
| Thanh tiêu đề | Tên file giả "Báo cáo tuần". Có nút ↻ (làm mới) và ✕ (đóng hẳn). Các menu Tệp, Chỉnh sửa… chỉ để trang trí. |
| Thanh công thức | Ô địa chỉ (ví dụ `C5`) và nội dung đầy đủ của ô đang chọn. |
| Lưới | Cột A = Thời gian, cột B = Người gửi, cột C = Nội dung. Mỗi dòng là một tin nhắn, dòng 1 là tiêu đề. |
| Tab ở đáy | Mỗi tab là một cuộc trò chuyện (bạn bè hoặc nhóm). Bấm tab để mở. |

Tin nhắn mới nhất nằm ở dưới cùng. Tin do bạn gửi có tên người gửi **"Bạn"** màu xanh lá ở cột B.

---

## 3. Xem tin nhắn

1. Bấm một **tab** ở đáy để mở cuộc trò chuyện.
2. Bảng tự cuộn xuống tin mới nhất. Nếu bạn đang cuộn lên đọc tin cũ, bảng **không** tự nhảy xuống khi có tin mới.
3. Tin dài bị cắt trong ô. Bấm vào ô và đọc đầy đủ ở **thanh công thức**.

---

## 4. Gửi tin nhắn

Ô gửi tin là **ô cột C ở dòng trống đầu tiên**, ngay dưới tin nhắn cuối cùng. Khi mở cuộc trò chuyện hoặc sau khi gửi xong, ô này được chọn sẵn (viền xanh).

1. Mở cuộc trò chuyện bằng tab ở đáy.
2. Đảm bảo ô xanh đang nằm ở **cột C, dòng trống đầu tiên**. Nếu chưa, bấm vào ô đó.
3. Bắt đầu gõ chữ. Một ô nhập sẽ hiện ra ngay trong ô đó.
4. Nhấn **Enter** để gửi.
5. Nhấn **Esc** để hủy nếu không muốn gửi.

Các cách mở ô nhập: gõ thẳng chữ, nhấn **Enter**, nhấn **F2**, hoặc **bấm đúp** vào ô.

**Lưu ý khi gõ tiếng Việt (Telex, VNI):**
Để chắc chắn dấu không bị lỗi ở ký tự đầu tiên, hãy nhấn **Enter** (hoặc bấm đúp) để mở ô nhập trước, rồi mới gõ.

Sau khi gửi, tin mới xuất hiện trong bảng sau chưa tới một giây, và ô gửi tự động chuyển xuống dòng trống kế tiếp.

---

## 5. Phím tắt

| Phím | Tác dụng |
|---|---|
| ↑ ↓ ← → | Di chuyển ô đang chọn |
| Tab | Sang ô bên phải |
| Enter | Xuống ô dưới. Ở ô gửi tin thì mở ô nhập |
| F2 | Mở ô nhập (chỉ ở ô gửi tin) |
| Enter (trong ô nhập) | Gửi tin |
| Esc (trong ô nhập) | Hủy, không gửi |
| Esc (ngoài ô nhập) | Ẩn nhanh toàn bộ bảng, trả về Messenger |
| Alt + S | Ẩn hoặc hiện lại bảng |

Khi bảng đang hiện, các phím mũi tên, Tab, Enter bị chặn không lọt xuống Messenger bên dưới, nên bạn sẽ không vô tình gửi tin ngoài ý muốn.

---

## 6. Giới hạn hiện tại

- Chỉ hiển thị khoảng **150 tin gần nhất** của mỗi cuộc trò chuyện.
- Chỉ gửi và đọc **văn bản**. Ảnh, sticker, file, thả cảm xúc, trả lời trích dẫn chưa hỗ trợ. Tin không có chữ hiện là `[Tệp đính kèm]`.
- Chỉ gửi được **một dòng** mỗi lần (Enter là gửi, không xuống dòng).
- Chỉ thấy các cuộc trò chuyện đã tải trong danh sách bên trái của Messenger. Muốn thấy thêm thì phải cuộn danh sách gốc của Messenger (bấm ✕ để đóng bảng, cuộn, rồi mở lại).
- Dữ liệu cập nhật khi Messenger tự cập nhật, có thể trễ khoảng 0,3 giây.

---

## 7. Xử lý sự cố

**Bảng trống, hiện "Đang chờ Messenger..."**
Bạn chưa ở trang Messenger. Vào `facebook.com/messages`, đợi danh sách chat tải xong rồi bấm ↻.

**Không thấy tin nhắn dù đã mở cuộc trò chuyện**
Kiểm tra ngôn ngữ Facebook có phải Tiếng Việt không. Nếu vẫn lỗi, Facebook có thể đã đổi cấu trúc trang. Mở DevTools (F12), kiểm tra lại các selector trong mục `CONFIG.selectors` ở đầu file.

**Gõ xong Enter nhưng tin không được gửi**
Thanh trạng thái sẽ cho biết lý do:
- "Không tìm thấy ô soạn tin" nghĩa là chưa có cuộc trò chuyện nào đang mở. Bấm một tab ở đáy, đợi 1 đến 2 giây rồi thử lại.
- Nếu không có thông báo lỗi mà tin vẫn không đi, script sẽ tự bấm nút Gửi của Facebook làm phương án dự phòng. Nếu nút này cũng bị đổi tên, sửa `sendButton` trong `CONFIG.selectors`.

**Gõ chữ mà không thấy ô nhập hiện ra**
Ô đang chọn không phải ô gửi tin. Bấm vào **cột C, dòng trống đầu tiên** (ngay dưới tin cuối).

**Muốn thoát hẳn**
Bấm ✕ trên thanh tiêu đề. Script gỡ giao diện và trả lại tên tab trình duyệt. Tải lại trang (F5) để bật lại.

---

## 8. Tùy chỉnh nhanh

Mở script và sửa phần `CONFIG` ở đầu file:

| Tùy chọn | Ý nghĩa |
|---|---|
| `docTitle` | Tên file hiện trên thanh tiêu đề |
| `tabTitle` | Tiêu đề tab trình duyệt |
| `headers` | Tên các cột A, B, C |
| `maxMessages` | Số tin tối đa hiển thị |
| `cellMaxChars` | Độ dài tối đa của chữ trong một ô |
| `colWidths` | Độ rộng từng cột (px) |

---

## 9. Lưu ý

- Script chỉ chạy trên trình duyệt của bạn và dùng phiên đăng nhập sẵn có. Hãy chỉ dùng với tài khoản của chính bạn.
- Facebook có thể thay đổi giao diện bất cứ lúc nào, khi đó các selector cần được cập nhật.

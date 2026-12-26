# Hồng Anh TOEIC

App tự học tiếng Anh và luyện TOEIC bằng tiếng Việt. Điểm chính là gọi điện nói chuyện hai chiều với cô Hồng Anh, giáo viên 3D.

- Mở app: https://anhhdhrm123.github.io/honganhtoeic/
- Giao diện: GitHub Pages (kho này). Trang phải nằm ngoài Apps Script vì Apps Script chặn mic.
- Dữ liệu học: Google Sheet `HongAnhToeicDB`, qua Apps Script trong thư mục `may-chu`.
- Nối máy mới: mở app, nhập mã học. Mã nằm ở tab `MA_HOC` của Google Sheet.

Kho này không chứa mã học, khóa hay dữ liệu học của ai.

## Cài lại máy chủ từ đầu

1. Tạo Google Sheet mới, mở **Tiện ích mở rộng**, chọn **Apps Script**.
2. Dán toàn bộ `may-chu/Code.gs` vào `Mã.gs`. Vào **Cài đặt dự án**, bật hiện tệp `appsscript.json`, rồi dán `may-chu/appsscript.json`.
3. Chạy hàm `caiDat` một lần và cấp quyền.
4. **Triển khai**, **Tùy chọn triển khai mới**, loại **Ứng dụng web**: thực thi dưới tên **Tôi**, người có quyền truy cập **Bất kỳ ai**.
5. Chép URL kết thúc bằng `/exec` vào `js/config.js`.

Sửa `Code.gs` sau này thì triển khai lại bằng **Quản lý các bản triển khai**, **Phiên bản mới**, để URL không đổi.

## Nói tự do với Gemini (không bắt buộc)

Lấy khóa ở https://aistudio.google.com/apikey. Mở bảng `HongAnhToeicDB`, menu **Hồng Anh TOEIC**, chọn **Dán khóa Gemini**. Máy chủ thử khóa ngay và cất trong Thuộc tính tập lệnh, không ghi ra bảng. App tự hiện mục Nói tự do. Không có khóa thì mọi phần còn lại vẫn chạy.

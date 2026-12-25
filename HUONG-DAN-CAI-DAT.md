# Hướng dẫn cài đặt

Làm một lần trên máy tính. Cần một tài khoản Google và một tài khoản GitHub.

> Danh sách đảng viên là thông tin nhạy cảm. Trước khi nhập danh sách thật, hãy hỏi chi bộ hoặc cấp ủy về việc lưu trên Google. Khi thử, chỉ dùng tên giả.

## Phần 1. Nơi lưu dữ liệu (Google)

1. Mở https://sheets.new để tạo bảng tính mới. Đặt tên, ví dụ "Điểm danh khu phố". **Không chia sẻ** bảng tính này.
2. Chọn menu **Tiện ích mở rộng > Apps Script**.
3. Xóa hết chữ trong ô soạn thảo. Mở tệp `apps-script/Code.gs`, sao chép toàn bộ rồi dán vào. Bấm biểu tượng **Lưu**.
4. Bấm **Triển khai > Tùy chọn triển khai mới**. Bấm bánh răng cạnh "Chọn loại", chọn **Ứng dụng web**, rồi đặt:
   - Thực thi bằng tên: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai** (không chọn mục "có Tài khoản Google")
5. Bấm **Triển khai**, rồi **Ủy quyền truy cập** và chọn tài khoản của bạn. Google có thể báo ứng dụng chưa được xác minh, vì đây là mã bạn tự cài. Bấm **Nâng cao**, rồi bấm dòng đi tới dự án, rồi **Cho phép**. Mã chỉ xin quyền với đúng bảng tính này.
6. Sao chép **URL của ứng dụng web**, kết thúc bằng `/exec`. Dán thử vào trình duyệt: thấy dòng "API điểm danh đang chạy." là đúng.
7. Quay lại bảng tính và tải lại trang. Chờ vài giây, menu **Điểm danh** xuất hiện. Chọn **Điểm danh > Đặt tài khoản quản lý**, nhập tên đăng nhập khó đoán (từ 4 ký tự, không dấu cách) rồi mật khẩu (từ 8 ký tự, nên từ 12).

## Phần 2. Trang web (GitHub)

1. Mở tệp `config.js`, dán địa chỉ ở bước 6 vào giữa hai dấu nháy:

   ```js
   window.DIA_CHI_API = 'https://script.google.com/macros/s/.../exec';
   ```

2. Vào https://github.com/new, đặt tên kho, ví dụ `diem-danh`, chọn **Public**, bấm **Create repository**. Tài khoản miễn phí cần kho công khai để dùng GitHub Pages.
3. Bấm **uploading an existing file**, kéo **toàn bộ nội dung bên trong** thư mục dự án vào (không kéo cả thư mục ngoài), rồi bấm **Commit changes**. `index.html` phải nằm ngay ở trang đầu của kho.
4. Vào **Settings > Pages**. Ở mục Source chọn **Deploy from a branch**; ở mục Branch chọn **main** và **/ (root)**, bấm **Save**.
5. Chờ vài phút. Trang web nằm tại `https://TEN-CUA-BAN.github.io/diem-danh/`, đăng nhập quản lý ngay tại đó.

## Phần 3. Thử trước khi dùng thật

1. Đăng nhập trang quản lý, thêm vài tên giả, tạo cuộc họp bắt đầu trong 30 phút tới, bấm **Chiếu mã QR**.
2. Quét bằng một máy Android và một iPhone, thử cả camera lẫn Zalo.
3. Xem số người có mặt tăng lên sau khoảng 10 giây, rồi thử tải báo cáo Excel.
4. Thử xong, để xóa dữ liệu giả: trong bảng tính, xóa các dòng từ dòng 2 trở xuống ở cả 5 trang tính, giữ nguyên dòng 1.

## Phần 4. Bản dùng thử cho khách (không bắt buộc)

Bản dùng thử có máy chủ riêng, chỉ chứa dữ liệu giả và không nối với bảng tính thật. Nên dùng một tài khoản Google khác, để nhiều khách vào thử cùng lúc không làm chậm trang thật.

1. Mở https://script.new. **Không** mở từ bảng tính điểm danh. Đặt tên dự án, ví dụ "Điểm danh dùng thử".
2. Xóa hết chữ trong ô soạn thảo, dán toàn bộ tệp `apps-script/DungThu.gs`, bấm **Lưu**.
3. Bấm **Triển khai > Tùy chọn triển khai mới**, chọn loại **Ứng dụng web**, thực thi bằng tên **Tôi**, người có quyền truy cập **Bất kỳ ai**, rồi bấm **Triển khai**.
4. Sao chép địa chỉ kết thúc bằng `/exec`. Dán thử vào trình duyệt: thấy dòng "API dùng thử đang chạy." là đúng.
5. Mở `config.js`, dán địa chỉ đó vào dòng `DIA_CHI_API_THU`. Không đổi dòng `DIA_CHI_API`.

## Khi gặp trục trặc

| Hiện tượng | Cách xử lý |
|---|---|
| "Trang chưa được nối với nơi lưu dữ liệu" | `config.js` chưa có địa chỉ `/exec` |
| Luôn báo "Không kết nối được" | Kiểm tra mục truy cập là **Bất kỳ ai** và địa chỉ kết thúc bằng `/exec` |
| "Chưa đặt tài khoản" | Làm lại bước 7 phần 1 |
| Quên tên đăng nhập hoặc mật khẩu | Đặt tài khoản mới từ menu **Điểm danh** trong bảng tính |
| Vừa sửa `config.js` mà trang chưa đổi | Chờ vài phút rồi tải lại trang |

**Khi thay `Code.gs` bằng bản mới:** vào **Triển khai > Quản lý các tùy chọn triển khai**, bấm bút chì, ở mục Phiên bản chọn **Phiên bản mới**, rồi **Triển khai**. Làm vậy địa chỉ `/exec` không đổi.

**Sao lưu:** thỉnh thoảng mở bảng tính, chọn **Tệp > Tải xuống > Microsoft Excel**.

## Giữ an toàn

- Bật xác minh hai bước cho cả tài khoản Google và GitHub. Ai chiếm được tài khoản GitHub có thể sửa trang web; ai chiếm được tài khoản Google xem được toàn bộ dữ liệu.
- Đặt mật khẩu quản lý riêng, từ 12 ký tự, không dùng lại mật khẩu Google hay GitHub.
- Trang quản lý chỉ hỏi tên đăng nhập và mật khẩu quản lý. Nếu trang hỏi mật khẩu Google, số điện thoại, mã OTP hay CCCD, đó là trang giả.
- Mã nguồn công khai nên người khác có thể dựng trang giống hệt. Luôn mở trang quản lý từ dấu trang và xem đúng địa chỉ `TEN-CUA-BAN.github.io`.
- Đừng chia sẻ tên đăng nhập công khai. Nhập sai 10 lần thì đúng tên đó bị khóa 10 phút, các tên khác không ảnh hưởng.
- Đăng xuất khi dùng máy chung. Nghi lộ mật khẩu thì đặt mật khẩu mới, mọi phiên cũ hết hiệu lực ngay.

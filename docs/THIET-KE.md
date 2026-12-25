# Thiết kế hệ thống điểm danh họp khu phố

## Mục đích

Thay sổ ký tên giấy trong các buổi họp chi bộ khu phố. Đảng viên quét mã QR để điểm danh, người tổ chức có ngay số người dự và báo cáo mà không phải tổng hợp bằng tay.

Hai yêu cầu quan trọng nhất:

- Người lớn tuổi tự làm được: không cài ứng dụng, không tạo tài khoản, chữ và nút lớn.
- Người tổ chức chỉ làm việc trên trang web, không phải sửa bảng tính.

## Cách hoạt động

```
Điện thoại / máy tính  →  Trang web (GitHub Pages)
                       →  API (Google Apps Script)  →  Google Trang tính
```

Trang web là HTML, CSS và JavaScript thuần, không cần bước biên dịch. Dữ liệu nằm trong một Google Trang tính riêng tư. Cách này miễn phí và không cần trông coi máy chủ; đổi lại mỗi thao tác có thể chờ vài giây.

## Quy tắc điểm danh

- Mỗi buổi họp có một mã QR riêng, dùng được từ 30 phút trước giờ họp đến khi bấm Kết thúc, muộn nhất 4 giờ sau giờ họp.
- Ngoài khoảng thời gian đó, trang không gửi danh sách tên về điện thoại.
- Người trùng tên được phân biệt bằng năm sinh hoặc tổ.
- Điểm danh lại chỉ báo giờ đã ghi, không tạo bản ghi thứ hai.
- Mạng lỗi thì báo rõ và cho thử lại; chỉ hiện dấu tích khi đã lưu xong.
- Người tổ chức có thể đánh dấu hộ hoặc bỏ đánh dấu, kể cả sau khi kết thúc.

## Lịch họp và danh sách

- Họp một lần hoặc hằng tuần. Lịch hằng tuần tạo sẵn các buổi của 8 tuần tới; từng buổi sửa hoặc hủy riêng được.
- Danh sách tải lên từ Excel hoặc CSV, có bước xem trước. Người đã có trong danh sách được bỏ qua.
- Người ngừng tham gia không còn trong các buổi sau nhưng lịch sử vẫn giữ, và có thể khôi phục.

## Báo cáo

File Excel có ba trang: theo cuộc họp, theo đảng viên, và bảng tổng hợp người × cuộc họp.

"Phải dự" là những người đang tham gia vào ngày họp, nên thêm hay ngừng một người không làm sai số liệu cũ. Buổi bị hủy hoặc chưa diễn ra không được tính.

## Dữ liệu

| Trang tính | Nội dung |
|---|---|
| `DangVien` | Họ tên, năm sinh, tổ |
| `GiaiDoanThamGia` | Khoảng thời gian tham gia của từng người |
| `ChuoiHop` | Lịch họp hằng tuần |
| `CuocHop` | Từng buổi họp và mã QR |
| `DiemDanh` | Ai có mặt, buổi nào, lúc mấy giờ, ghi bằng cách nào |

Không lưu số điện thoại, CCCD hay địa chỉ. Giờ giấc tính theo giờ Việt Nam.

## Bảo mật

- Mọi thao tác quản lý cần tên đăng nhập và mật khẩu; phiên đăng nhập hết hạn sau 6 giờ. Nhập sai 10 lần thì tạm khóa riêng tên đó 10 phút.
- Bản dùng thử (`dung-thu.html`) nối tới một dự án Apps Script riêng (`DungThu.gs`), sinh ra từ `Code.gs` nên cùng quy tắc với bản thật. Dự án này không có bảng tính: mỗi khách có một phòng dữ liệu giả trong bộ nhớ tạm, tự xóa sau 6 giờ.
- Mật khẩu chỉ lưu dạng băm có muối. Đổi mật khẩu làm mọi phiên cũ hết hiệu lực.
- Trang web chỉ được kết nối tới Google Apps Script và không chạy khi bị nhúng vào trang khác.
- Địa chỉ API trong `config.js` là công khai theo thiết kế. Danh sách và mật khẩu không nằm trong kho mã nguồn.

## Giới hạn

- Có thể bấm hộ người vắng; người tổ chức cần đối chiếu với số người trong phòng.
- Ai có mã QR đều xem được danh sách tên trong giờ điểm danh.
- Chưa phân loại vắng có lý do.

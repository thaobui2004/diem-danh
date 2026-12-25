# Điểm danh đảng viên họp khu phố

Đảng viên quét mã QR, chọn tên, bấm "Tôi có mặt". Người tổ chức quản lý danh sách, cuộc họp và báo cáo tại `quan-ly.html`.

- Cài đặt lần đầu: [HUONG-DAN-CAI-DAT.md](HUONG-DAN-CAI-DAT.md)
- Dùng hằng ngày: [HUONG-DAN-SU-DUNG.md](HUONG-DAN-SU-DUNG.md)
- Thiết kế và quy tắc: [docs/THIET-KE.md](docs/THIET-KE.md)

Trang web chạy trên GitHub Pages. Dữ liệu nằm trong Google Trang tính riêng của người cài đặt. **Không đưa danh sách đảng viên hay mật khẩu vào kho này.**

## Dành cho người sửa mã

| Tệp | Việc |
|---|---|
| `index.html`, `assets/diem-danh.js` | Trang đảng viên điểm danh |
| `quan-ly.html`, `assets/quan-ly.js` | Trang quản lý |
| `assets/danh-sach.js`, `assets/excel.js` | Đọc danh sách, xuất Excel |
| `apps-script/Code.gs` | API và dữ liệu, dán vào Google Apps Script |

Chạy thử với dữ liệu giả (cần Node 20 trở lên): `node tests/may-chu-thu.js`.
Kiểm thử: `node --test tests/*.test.js` và `node tests/trinh-duyet.js` (cần Playwright).

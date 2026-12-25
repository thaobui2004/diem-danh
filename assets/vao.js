// Mã QR in trước đây trỏ về trang chủ kèm ?m=...: đưa thẳng sang trang điểm danh.
if (/[?&]m=/.test(location.search)) {
  document.documentElement.hidden = true;
  location.replace('diem-danh.html' + location.search);
}

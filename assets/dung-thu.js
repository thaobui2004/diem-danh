// Bản dùng thử: cùng giao diện với trang thật, nhưng nối tới máy chủ dùng thử chỉ có dữ liệu giả.
(function () {
  window.DIA_CHI_API = window.DIA_CHI_API_THU;
  window.DungThu = { lamLai: null };
  var dai = document.createElement('div'), chu = document.createElement('span');
  dai.className = 'dai-thu';
  dai.appendChild(chu);
  if (document.body.className === 'trang-diem-danh') chu.textContent = 'Dùng thử: đây là màn hình đảng viên thấy sau khi quét mã. Tên đều là giả.';
  else {
    chu.textContent = 'Bạn đang dùng thử với dữ liệu giả, tự xóa sau 6 giờ.';
    var lai = document.createElement('button');
    lai.type = 'button'; lai.textContent = 'Làm lại từ đầu';
    lai.addEventListener('click', function () { window.DungThu.lamLai(); });
    dai.appendChild(lai);
  }
  document.body.insertBefore(dai, document.body.firstChild);
})();

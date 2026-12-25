(function () {
  var h = Chung.h, goc = document.getElementById('noi-dung');
  var maQR = (location.search.match(/[?&]m=([0-9a-f]{32})(?:&|$)/) || [])[1];
  var KHOA_NHO = window.DungThu ? 'dung-thu-ten' : 'diem-danh-ten';
  var hop, danhSach, choNguoiKhac = false;

  function nho(id) {
    try {
      if (id === undefined) return localStorage.getItem(KHOA_NHO);
      localStorage.setItem(KHOA_NHO, id);
    } catch (e) { /* trình duyệt chặn lưu: lần sau chọn lại tên */ }
    return null;
  }

  function hien() {
    Chung.thay.apply(null, [goc].concat([].slice.call(arguments)));
    window.scrollTo(0, 0);
  }

  function dauTrang() {
    return h('header', { class: 'dau-hop' }, h('p', { class: 'ten-hop' }, hop.ten),
      h('p', null, Chung.ngayDu(hop.ngay), ', ', hop.gio), hop.diaDiem && h('p', null, hop.diaDiem));
  }

  function thongBao(tieuDe, chu, nut) {
    hien(hop && dauTrang(), h('div', { class: hop ? 'than' : 'than chao' }, !hop && h('span', { class: 'hieu' }, h('img', { src: 'assets/bieu-tuong.svg', alt: '' }), 'Điểm danh'), h('div', { class: 'loi-nhan' }, h('h1', null, tieuDe), chu && h('p', null, chu), nut)));
  }

  function tai() {
    hien(h('p', { class: 'cho' }, 'Đang mở danh sách…'));
    Chung.goi('thongTinHop', { maQR: maQR }).then(function (r) {
      hop = r.hop;
      document.title = 'Điểm danh: ' + hop.ten;
      var lai = h('button', { class: 'nut', type: 'button', onclick: tai }, 'Kiểm tra lại');
      if (r.trangThai === 'chuaMo') return thongBao('Chưa đến giờ điểm danh', 'Mã này dùng được từ 30 phút trước giờ họp. Đến lúc đó, hãy bấm "Kiểm tra lại".', lai);
      if (r.trangThai === 'daDong') return thongBao('Đã hết giờ điểm danh', 'Nếu có dự họp mà chưa điểm danh, hãy báo người tổ chức.');
      if (r.trangThai === 'daHuy') return thongBao('Cuộc họp này đã hủy', 'Hãy hỏi người tổ chức về lịch họp mới.');
      danhSach = DanhSach.sapTen(r.danhSach);
      var cu = nho(), toi = danhSach.filter(function (x) { return x.id === cu; })[0];
      if (toi) xacNhan(toi); else chonTen();
    }).catch(function (e) {
      if (e.ma === 'KHONG_THAY_HOP') return thongBao('Mã QR không còn dùng được', 'Hãy quét mã mới tại cuộc họp.');
      thongBao('Chưa mở được danh sách', e.message, h('button', { class: 'nut', type: 'button', onclick: tai }, 'Thử lại'));
    });
  }

  function chonTen() {
    var ds = h('ul', { class: 'so-ten' });
    var o = h('input', { type: 'search', id: 'tim', autocomplete: 'off', placeholder: 'Gõ tên để tìm nhanh', oninput: ve });
    function ve() {
      var kq = danhSach.filter(function (x) { return DanhSach.khop(x.ten, o.value); });
      Chung.thay(ds, kq.map(function (x) {
        return h('li', null, h('button', { type: 'button', onclick: function () { xacNhan(x); } },
          h('span', null, Chung.tenDam(x.ten)), x.phu && h('span', { class: 'phu' }, x.phu)));
      }), !kq.length && h('li', { class: 'trong' }, danhSach.length ? 'Không thấy tên này. Hãy xóa bớt chữ hoặc báo người tổ chức.' : 'Danh sách còn trống. Hãy báo người tổ chức.'));
    }
    ve();
    hien(dauTrang(), h('div', { class: 'than' }, h('h1', null, h('label', { for: 'tim' }, choNguoiKhac ? 'Chọn tên người cần điểm danh' : 'Đồng chí tên là gì?')), o, ds));
  }

  function xacNhan(x) {
    var loi = h('p', { class: 'loi', role: 'alert' });
    var nut = h('button', { class: 'nut nut-chinh', type: 'button', onclick: gui }, choNguoiKhac ? 'Có mặt' : 'Tôi có mặt');
    var khac = h('button', { class: 'nut', type: 'button', onclick: chonTen }, 'Chọn tên khác');
    var chuNut = nut.textContent;
    function gui() {
      nut.disabled = khac.disabled = true; nut.textContent = 'Đang ghi…'; loi.textContent = '';
      Chung.goi('diemDanh', { maQR: maQR, id: x.id }).then(function (r) {
        if (!choNguoiKhac) nho(x.id);
        xong(r);
      }).catch(function (e) {
        if (e.ma === 'NGOAI_GIO') return tai();
        nut.disabled = khac.disabled = false;
        nut.textContent = e.ma === 'MANG' || e.ma === 'LOI_MAY_CHU' ? 'Thử lại' : chuNut;
        loi.textContent = 'Chưa điểm danh được. ' + e.message;
      });
    }
    hien(dauTrang(), h('div', { class: 'than' }, h('div', { class: 'xac-nhan' },
      h('h1', null, choNguoiKhac ? 'Điểm danh cho' : 'Đồng chí là', h('strong', null, x.ten), x.phu && h('span', { class: 'phu' }, x.phu)),
      loi, nut, khac)));
  }

  function xong(r) {
    hien(h('div', { class: 'xong' },
      h('img', { class: 'tich', src: 'assets/tich.svg', alt: '' }),
      h('h1', null, 'Đã điểm danh'),
      h('p', { class: 'ten-xong' }, r.ten),
      h('p', { class: 'hop-xong' }, hop.ten + ', lúc ' + r.gio + '.'),
      h('button', { class: 'nut nut-chinh', type: 'button', onclick: thoat }, 'Thoát'),
      h('button', { class: 'nut-chu', type: 'button', onclick: function () { choNguoiKhac = true; chonTen(); } }, 'Điểm danh cho người khác')));
  }

  function thoat() {
    // Trình duyệt thường không cho trang tự đóng khi mở từ mã QR, nên luôn có màn hình kết thúc.
    hien(h('div', { class: 'xong ket' }, h('img', { class: 'tich', src: 'assets/tich.svg', alt: '' }),
      h('h1', null, 'Cảm ơn đồng chí'), h('p', null, 'Đã điểm danh xong. Đồng chí có thể đóng trang này.')));
    window.close();
  }

  if (maQR) tai();
  else location.replace('./'); // không có mã cuộc họp thì về trang chủ
})();

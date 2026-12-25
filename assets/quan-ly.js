(function () {
  var h = Chung.h, thay = Chung.thay;
  var $ = function (id) { return document.getElementById(id); };
  var goc = $('noi-dung'), thanh = $('thanh-dau');
  var thu = window.DungThu;
  var KHOA_PHIEN = thu ? 'phien-thu' : 'phien', phien = sessionStorage.getItem(KHOA_PHIEN);
  var luot = 0, hen = null; // luot tăng mỗi lần đổi trang: kết quả về muộn của trang cũ bị bỏ

  // ---------- Khung chung ----------

  function goi(lenh, d) {
    return Chung.goi(lenh, Object.assign({ phien: phien }, d)).catch(function (e) {
      if (e.ma === 'HET_PHIEN') { phien = null; sessionStorage.removeItem(KHOA_PHIEN); if (thu) vaoThu(); else dangNhap(e.message); e.daBao = true; }
      throw e;
    });
  }

  var henBao;
  function bao(chu) {
    $('thong-bao').textContent = chu;
    clearTimeout(henBao);
    henBao = setTimeout(function () { $('thong-bao').textContent = ''; }, 4500);
  }
  function baoLoi(e) { if (!e.daBao) bao(e.message); }

  function nut(chu, viec, lop) { return h('button', { type: 'button', class: 'nut ' + (lop || ''), onclick: viec }, chu); }
  function o(nhan, dv, ghiChu) { return h('label', { class: 'o' }, h('span', null, nhan), dv, ghiChu && h('small', null, ghiChu)); }

  /** Chạy một việc, khóa nút trong lúc chờ để không bấm hai lần. */
  function cho(b, viec) {
    if (b.disabled) return Promise.resolve();
    b.disabled = true;
    return viec().catch(baoLoi).then(function () { b.disabled = false; });
  }

  /** Hộp thoại có biểu mẫu. luu() trả Promise; lỗi hiện ngay trong hộp, dữ liệu đã nhập giữ nguyên. */
  function hopThoai(tieuDe, noiDung, chuLuu, luu) {
    var loi = h('p', { class: 'loi', role: 'alert' });
    var b = h('button', { class: 'nut nut-chinh' }, chuLuu);
    var dl = h('dialog', { 'aria-label': tieuDe }, h('h2', null, tieuDe),
      h('form', { onsubmit: function (e) {
        e.preventDefault();
        if (b.disabled) return;
        b.disabled = true; loi.textContent = ''; b.textContent = 'Đang lưu…';
        Promise.resolve().then(luu).then(function () { dl.close(); }).catch(function (x) {
          if (x.daBao) return dl.close();
          loi.textContent = x.message; b.disabled = false; b.textContent = chuLuu;
        });
      } }, noiDung, loi, h('div', { class: 'cuoi' }, nut('Đóng', function () { dl.close(); }), b)));
    dl.addEventListener('close', function () { dl.remove(); });
    document.body.appendChild(dl);
    dl.showModal();
    return dl;
  }
  function hoi(tieuDe, chu, chuLuu, luu) { return hopThoai(tieuDe, h('p', null, chu), chuLuu, luu); }

  function mo(tai, ve) {
    var l = ++luot;
    clearTimeout(hen);
    thay(goc, h('p', { class: 'cho' }, 'Đang tải…'));
    return tai().then(function (r) { if (l === luot) ve(r, l); }).catch(function (e) {
      if (l !== luot || e.daBao) return;
      thay(goc, h('div', { class: 'trong' }, h('p', null, e.message), h('p', null, nut('Thử lại', function () { mo(tai, ve); }))));
    });
  }

  // ---------- Đăng nhập ----------

  function dangNhap(chu) {
    luot++; clearTimeout(hen);
    thanh.hidden = true; dongQR();
    document.querySelectorAll('dialog').forEach(function (d) { d.close(); });
    var ten = h('input', { autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' });
    var mk = h('input', { type: 'password', autocomplete: 'current-password', required: true });
    var loi = h('p', { class: 'loi', role: 'alert' }, chu || ''), b = h('button', { class: 'nut nut-chinh' }, 'Đăng nhập');
    thay(goc, h('div', { class: 'dang-nhap' }, h('div', { class: 'gioi-thieu' }, h('span', { class: 'hieu' }, h('img', { src: 'assets/bieu-tuong.svg', alt: '' }), 'Điểm danh'),
      h('h1', null, 'Họp khu\u00a0phố, ', h('em', null, 'quét là có mặt.')), h('p', null, 'Đảng viên quét mã QR tại cuộc họp để điểm danh. Người tổ chức đăng nhập để tạo cuộc họp và xem báo cáo.')),
      h('form', { onsubmit: function (e) {
        e.preventDefault(); if (b.disabled) return;
        b.disabled = true; loi.textContent = '';
        Chung.goi('dangNhap', { ten: ten.value, matKhau: mk.value }).then(function (r) {
          phien = r.phien; sessionStorage.setItem(KHOA_PHIEN, phien); chuyen();
        }).catch(function (x) { loi.textContent = x.message; b.disabled = false; mk.select(); });
      } }, o('Tên đăng nhập', ten), o('Mật khẩu', mk), loi, b,
        h('p', { class: 'hoac' }, 'hoặc'), h('a', { class: 'nut nut-khach', href: 'dung-thu.html' }, 'Dùng thử với tư cách khách'))));
    ten.focus();
  }

  /** Khách không cần tài khoản: máy chủ dùng thử mở cho mỗi người một phòng dữ liệu giả riêng. */
  function vaoThu() {
    luot++; clearTimeout(hen); dongQR();
    document.querySelectorAll('dialog').forEach(function (d) { d.close(); });
    thay(goc, h('p', { class: 'cho' }, 'Đang chuẩn bị dữ liệu dùng thử…'));
    var l = luot;
    Chung.goi('dangNhap', {}).then(function (r) {
      if (l !== luot) return;
      phien = r.phien; sessionStorage.setItem(KHOA_PHIEN, phien); chuyen();
    }).catch(function (e) { if (l === luot) thay(goc, h('p', { class: 'cho' }, 'Chưa mở được bản dùng thử. ', e.message), h('p', { class: 'cho' }, nut('Thử lại', vaoThu))); });
  }
  if (thu) thu.lamLai = function () { phien = null; sessionStorage.removeItem(KHOA_PHIEN); if (location.hash) history.replaceState(null, '', location.pathname); vaoThu(); };

  function chuyen() {
    if (!phien) return thu ? vaoThu() : dangNhap();
    dongQR(); thanh.hidden = false; window.scrollTo(0, 0);
    var m = location.hash.slice(1).split('/');
    var muc = m[0] === 'dang-vien' || m[0] === 'bao-cao' ? m[0] : 'hop';
    thanh.querySelectorAll('nav a').forEach(function (a) {
      if (a.getAttribute('href') === '#' + muc) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (muc === 'dang-vien') trangDangVien();
    else if (muc === 'bao-cao') trangBaoCao();
    else if (m[1]) trangMotHop(m[1]);
    else trangHop();
  }

  // ---------- Cuộc họp ----------

  function moTa(x) { return Chung.ngayDu(x.ngay) + ', ' + x.gio + (x.diaDiem ? ', ' + x.diaDiem : ''); }
  function theoGio(a, b) { return (a.ngay + a.gio).localeCompare(b.ngay + b.gio); }

  function trangHop() {
    mo(function () { return goi('dsHop'); }, function (r) {
      var ds = r.hop.sort(theoGio);
      var mo_ = ds.filter(function (x) { return x.trangThai === 'dangMo'; });
      var toi = ds.filter(function (x) { return x.trangThai === 'chuaMo' || (x.trangThai === 'daHuy' && x.ngay >= r.homNay); });
      var qua = ds.filter(function (x) { return mo_.indexOf(x) < 0 && toi.indexOf(x) < 0; }).reverse();
      thay(goc, h('div', { class: 'dau-muc' }, h('h1', null, 'Cuộc họp'), nut('Tạo cuộc họp', function () { suaHop(null, r.homNay); }, 'nut-chinh')),
        mo_.map(function (x) {
          return h('section', { class: 'dang-mo' }, h('div', null, h('h2', null, x.ten), h('p', null, moTa(x)), h('p', null, h('b', null, x.coMat + ' người'), ' đã có mặt')),
            h('div', { class: 'nhom-nut' }, h('button', { type: 'button', class: 'nut nut-chinh', onclick: function () { location.hash = 'hop/' + x.id; } }, 'Mở điểm danh')));
        }),
        !ds.length && h('p', { class: 'trong' }, 'Chưa có cuộc họp nào. Bấm "Tạo cuộc họp" để có mã QR đầu tiên.'),
        toi.length > 0 && [h('h2', null, 'Sắp tới'), danhSachHop(toi)],
        qua.length > 0 && [h('h2', null, 'Đã qua'), danhSachHop(qua, true)]);
    });
  }

  function danhSachHop(ds, qua) {
    return h('ul', { class: 'bang' }, ds.map(function (x) {
      return h('li', { class: x.trangThai === 'daHuy' && 'hang-nhac' }, h('div', { class: 'chinh' }, h('a', { href: '#hop/' + x.id }, x.ten),
        h('span', { class: 'phu' }, moTa(x), x.chuoiDangChay && !qua ? ', họp hằng tuần' : '')),
        x.trangThai === 'daHuy' ? h('span', null, 'Đã hủy') : qua && h('span', { class: 'so' }, x.coMat + ' có mặt'));
    }));
  }

  function suaHop(x, homNay, xong) {
    var ten = h('input', { required: true, maxlength: 120, value: x ? x.ten : 'Họp chi bộ khu phố' });
    var ngay = h('input', { type: 'date', required: true, value: x ? x.ngay : homNay });
    var gio = h('input', { type: 'time', required: true, value: x ? x.gio : '19:00' });
    var noi = h('input', { maxlength: 120, value: x ? x.diaDiem : '' });
    var lap = h('input', { type: 'checkbox' });
    hopThoai(x ? 'Sửa cuộc họp' : 'Tạo cuộc họp', [o('Tên cuộc họp', ten), h('div', { class: 'hai-cot' }, o('Ngày', ngay), o('Giờ', gio)), o('Địa điểm (không bắt buộc)', noi),
      !x && h('label', { class: 'chon' }, lap, 'Lặp lại hằng tuần vào cùng thứ và giờ')], x ? 'Lưu' : 'Tạo cuộc họp', function () {
      var d = { ten: ten.value, ngay: ngay.value, gio: gio.value.slice(0, 5), diaDiem: noi.value };
      if (x) return goi('suaHop', Object.assign(d, { id: x.id })).then(function () { bao('Đã lưu cuộc họp'); xong(); });
      return goi('taoHop', Object.assign(d, { lap: lap.checked })).then(function (r) { bao('Đã tạo cuộc họp'); location.hash = 'hop/' + r.id; });
    });
  }

  function trangMotHop(id) {
    var tai = function () { return Promise.all([goi('chiTietHop', { id: id }), goi('dsHop')]).then(function (r) { r[0].tom = r[1].hop.filter(function (x) { return x.id === id; })[0] || {}; return r[0]; }); };
    var lai = function () { trangMotHop(id); };
    mo(tai, function (r, l) {
      var x = r.hop, tt = x.trangThai, so = h('b'), tong = h('span'), vach = h('i'), vang = h('dd'), tyLe = h('dd'), ul = h('ul', { class: 'bang' }), dangGhi = 0, banGhi = 0;
      var tim = h('input', { type: 'search', placeholder: 'Tìm tên', 'aria-label': 'Tìm tên', oninput: ve });
      var chuaCo = h('input', { type: 'checkbox', onchange: ve });
      var ds = DanhSach.sapTen(r.ds);

      function demLai() {
        so.textContent = ds.filter(function (p) { return p.gio; }).length;
        tong.textContent = 'trên ' + ds.length + ' đảng viên có mặt';
        var co = Number(so.textContent);
        vang.textContent = ds.length - co; tyLe.textContent = ds.length ? Math.round(co / ds.length * 100) + '%' : '–'; vach.style.width = ds.length ? co / ds.length * 100 + '%' : '0';
        var q = $('chieu-qr').querySelector('.dem'); if (q) thay(q, h('b', null, so.textContent), h('span', null, tong.textContent));
      }
      function ve() {
        demLai();
        var kq = ds.filter(function (p) { return DanhSach.khop(p.ten, tim.value) && !(chuaCo.checked && p.gio); });
        thay(ul, kq.map(function (p) {
          return h('li', null, h('div', { class: 'chinh' }, Chung.tenDam(p.ten), p.phu && h('span', { class: 'phu' }, p.phu)),
            tt !== 'daHuy' && tt !== 'chuaMo' && h('button', { type: 'button', class: 'nut nut-co', 'aria-pressed': p.gio ? 'true' : 'false', 'aria-label': (p.gio ? 'Bỏ đánh dấu ' : 'Đánh dấu có mặt: ') + p.ten, onclick: function (e) { danhDau(p, e.currentTarget); } }, p.gio ? 'Có mặt ' + p.gio : 'Đánh dấu'));
        }), !kq.length && h('li', { class: 'trong' }, ds.length ? 'Không có tên phù hợp.' : 'Chưa có đảng viên nào tham gia vào ngày này. Hãy thêm ở mục Đảng viên.'));
      }
      function danhDau(p, b) {
        function ghi() {
          dangGhi++;
          return goi('danhDau', { idHop: id, id: p.id, coMat: !p.gio }).then(function (k) { p.gio = k.gio; }).then(xong, function (e) { xong(); throw e; });
        }
        function xong() { dangGhi--; banGhi++; ve(); }
        if (p.gio) hoi('Bỏ điểm danh?', p.ten + ' đang được ghi có mặt lúc ' + p.gio + '.', 'Bỏ điểm danh', ghi);
        else cho(b, ghi);
      }
      function capNhat() {
        hen = setTimeout(function () {
          if (l !== luot) return;
          if (document.hidden || dangGhi) return capNhat();
          var truoc = banGhi;
          goi('chiTietHop', { id: id }).then(function (m) {
            if (l !== luot) return;
            if (m.hop.trangThai !== tt) return lai();
            // Bỏ kết quả nếu vừa có người được đánh dấu tay trong lúc chờ.
            if (!dangGhi && truoc === banGhi) { ds = DanhSach.sapTen(m.ds); if (goc.contains(document.activeElement) && ul.contains(document.activeElement)) capNhatTaiCho(); else ve(); }
            capNhat();
          }).catch(function (e) { if (l === luot && !e.daBao) capNhat(); });
        }, thu ? 4000 : 10000);
      }
      function capNhatTaiCho() { // giữ vị trí bàn phím đang đứng
        var ten = document.activeElement.getAttribute('aria-label'); ve();
        var b = [].filter.call(ul.querySelectorAll('button'), function (y) { return y.getAttribute('aria-label') === ten; })[0]; if (b) b.focus();
      }

      var chu = { chuaMo: 'Mã QR dùng được từ 30 phút trước giờ họp.', dangMo: 'Đang nhận điểm danh.', daDong: 'Đã kết thúc điểm danh. Vẫn có thể sửa danh sách bên dưới.', daHuy: 'Cuộc họp đã hủy, không tính vào báo cáo.' }[tt];
      var coSo = tt === 'dangMo' || tt === 'daDong';
      thay(goc, h('div', { class: 'mot-hop' }, h('div', { class: !coSo && 'mot-cot' }, h('h1', null, x.ten), h('p', null, moTa(x)), h('p', { class: 'phu' }, chu),
        tt !== 'daHuy' && h('div', { class: 'nhom-nut' },
          tt !== 'daDong' && nut('Chiếu mã QR', function () { chieuQR(x); demLai(); }, 'nut-chinh'),
          thu && tt === 'dangMo' && nutDangVien(x),
          tt !== 'daDong' && nut('In mã QR', function () { inQR(x); }),
          tt === 'dangMo' && nut('Kết thúc', function () { hoi('Kết thúc điểm danh?', 'Mã QR sẽ ngừng hoạt động. Bạn vẫn có thể sửa danh sách sau đó.', 'Kết thúc', function () { return goi('ketThuc', { id: id }).then(function () { bao('Đã kết thúc điểm danh'); lai(); }); }); }),
          tt === 'daDong' && nut('Mở lại mã QR', function (e) { cho(e.currentTarget, function () { return goi('moLai', { id: id }).then(lai); }); }),
          nut('Sửa', function () { suaHop(x, null, lai); }),
          tt !== 'daDong' && nut('Hủy buổi này', function () { hoi('Hủy buổi họp này?', 'Mã QR sẽ ngừng hoạt động và buổi này không tính vào báo cáo. Không hoàn tác được.', 'Hủy buổi họp', function () { return goi('huyHop', { id: id }).then(function () { bao('Đã hủy buổi họp'); lai(); }); }); }),
          r.tom.chuoiDangChay && nut('Dừng lịch hằng tuần', function () { hoi('Dừng lịch họp hằng tuần?', 'Các buổi chưa diễn ra của lịch này sẽ bị xóa. Các buổi đã qua vẫn giữ nguyên.', 'Dừng lịch', function () { return goi('dungChuoi', { id: r.tom.chuoi }).then(function () { bao('Đã dừng lịch hằng tuần'); location.hash = 'hop'; }); }); }))),
        coSo && h('div', { class: 'toi' }, h('p', { class: 'dem' }, so, tong), h('div', { class: 'vach' }, vach),
          h('dl', null, h('div', null, h('dt', null, tt === 'dangMo' ? 'Chưa có mặt' : 'Vắng'), vang), h('div', null, h('dt', null, 'Tỷ lệ'), tyLe)))),
        tt !== 'daHuy' && [h('div', { class: 'loc' }, tim, tt !== 'chuaMo' && h('label', { class: 'chon' }, chuaCo, 'Chỉ hiện người chưa có mặt')), ul]);
      ve();
      if (dangChieu === id && tt === 'dangMo') { chieuQR(x); demLai(); } else if (dangChieu === id && tt !== 'chuaMo') dongQR();
      if (tt === 'dangMo' || tt === 'chuaMo') capNhat();
    });
  }

  // ---------- Mã QR ----------

  var dangChieu = null;
  function linkQR(x) { return new URL((thu ? 'dung-thu-dang-vien.html' : 'diem-danh.html') + '?m=' + x.maQR, location.href).href; }
  function nutDangVien(x) { return h('a', { class: 'nut', href: linkQR(x), target: '_blank', rel: 'noopener' }, 'Mở màn hình đảng viên'); }
  function veQR(x) {
    var q = qrcode(0, 'M');
    q.addData(linkQR(x)); q.make();
    var n = q.getModuleCount(), d = '';
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) if (q.isDark(i, j)) d += 'M' + (j + 4) + ' ' + (i + 4) + 'h1v1h-1z';
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    s.setAttribute('viewBox', '0 0 ' + (n + 8) + ' ' + (n + 8)); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Mã QR điểm danh');
    p.setAttribute('d', d); p.setAttribute('fill', '#000'); s.appendChild(p);
    return s;
  }
  function chieuQR(x) {
    var k = $('chieu-qr'); dangChieu = x.id;
    thay(k, h('div', { class: 'trai' }, h('h1', null, x.ten), h('p', null, moTa(x)), h('p', { class: 'moi' }, 'Mở camera hoặc Zalo, quét mã, chọn tên của mình'),
      h('p', { class: 'dem' }), h('div', { class: 'nhom-nut' }, nut('Đóng màn hình QR', dongQR), thu && nutDangVien(x))), h('div', { class: 'phai' }, veQR(x)));
    k.hidden = false;
    k.querySelector('button').focus();
  }
  function dongQR() { dangChieu = null; $('chieu-qr').hidden = true; thay($('chieu-qr')); }
  function inQR(x) {
    thay($('to-in'), h('h1', null, x.ten), h('p', null, moTa(x)), veQR(x), h('p', { class: 'moi' }, 'Quét mã để điểm danh'), h('p', null, 'Mở camera hoặc Zalo, quét mã, chọn tên của mình, bấm "Tôi có mặt".'));
    window.print();
  }

  // ---------- Đảng viên ----------

  function trangDangVien() {
    mo(function () { return goi('dsDangVien'); }, function (r) {
      var ds = DanhSach.sapTen(r.ds), ul = h('ul', { class: 'bang' });
      var co = ds.filter(function (x) { return x.trangThai === 'thamGia'; }), ng = ds.filter(function (x) { return x.trangThai === 'ngung'; });
      var tim = h('input', { type: 'search', placeholder: 'Tìm tên', 'aria-label': 'Tìm tên', oninput: ve });
      var loc = h('select', { 'aria-label': 'Lọc', onchange: ve }, h('option', { value: 'thamGia' }, 'Đang tham gia (' + co.length + ')'), h('option', { value: 'ngung' }, 'Đã ngừng (' + ng.length + ')'));
      loc.style.width = 'auto';
      function ve() {
        var kq = (loc.value === 'ngung' ? ng : co).filter(function (x) { return DanhSach.khop(x.ten, tim.value); });
        thay(ul, kq.map(function (x) {
          var phu = [x.namSinh && 'Sinh năm ' + x.namSinh, x.to && 'Tổ ' + x.to.replace(/^tổ\s+/i, ''), x.trangThai === 'ngung' ? 'Ngừng từ ' + Chung.ngayVN(x.denNgay) : x.denNgay ? 'Sẽ ngừng từ ' + Chung.ngayVN(x.denNgay) : x.tuNgay > r.homNay && 'Tham gia từ ' + Chung.ngayVN(x.tuNgay)].filter(Boolean).join(', ');
          return h('li', { class: 'dv' }, h('div', { class: 'chinh' }, Chung.tenDam(x.ten), phu && h('span', { class: 'phu' }, phu)),
            h('div', { class: 'nhom-nut' }, nut('Sửa', function () { suaNguoi(x); }), x.denNgay ? nut('Khôi phục', function () { doiThamGia(x, true); }) : nut('Ngừng tham gia', function () { doiThamGia(x, false); })));
        }), !kq.length && h('li', { class: 'trong' }, ds.length ? 'Không có tên phù hợp.' : 'Danh sách còn trống. Tải lên file Excel hoặc thêm từng người.'));
      }
      function suaNguoi(x) {
        var ten = h('input', { required: true, maxlength: 80, value: x ? x.ten : '' });
        var nam = h('input', { inputmode: 'numeric', maxlength: 4, value: x ? x.namSinh : '' }), to = h('input', { maxlength: 40, value: x ? x.to : '' });
        var tu = h('input', { type: 'date', required: true, value: x ? x.tuNgay : r.homNay });
        var dl = hopThoai(x ? 'Sửa thông tin' : 'Thêm đảng viên', [o('Họ tên', ten), h('div', { class: 'hai-cot' }, o('Năm sinh', nam), o('Tổ', to)), o('Tham gia họp từ ngày', tu, 'Các buổi trước ngày này không bị tính vắng.'),
          x && !x.soBuoi && h('p', null, h('button', { type: 'button', class: 'nut-chu', onclick: function () { dl.close(); hoi('Xóa khỏi danh sách?', 'Chỉ nên xóa khi nhập nhầm ' + x.ten + '. Không hoàn tác được.', 'Xóa', function () { return goi('xoaDangVien', { id: x.id }).then(function () { bao('Đã xóa ' + x.ten); trangDangVien(); }); }); } }, 'Xóa vì nhập nhầm'))],
          x ? 'Lưu' : 'Thêm', function () {
            var d = { ten: ten.value, namSinh: nam.value, to: to.value };
            if (x) return goi('suaDangVien', Object.assign(d, { id: x.id, tuNgay: tu.value })).then(function () { bao('Đã lưu'); trangDangVien(); });
            return goi('nhapDangVien', { tuNgay: tu.value, hang: [d] }).then(function (k) {
              if (!k.them) throw new Error('Đã có người cùng họ tên và năm sinh. Nếu là người khác, hãy thêm năm sinh hoặc ghi rõ hơn trong họ tên.');
              bao('Đã thêm ' + d.ten); trangDangVien();
            });
          });
      }
      function doiThamGia(x, lai) {
        var tu = h('input', { type: 'date', required: true, value: r.homNay });
        hopThoai(lai ? 'Khôi phục ' + x.ten : x.ten + ' ngừng tham gia', [o(lai ? 'Tham gia lại từ ngày' : 'Ngừng từ ngày', tu), h('p', null, lai ? 'Tên sẽ xuất hiện lại trong các buổi họp từ ngày này.' : 'Tên sẽ không còn trong các buổi họp từ ngày này. Lịch sử điểm danh vẫn được giữ.')],
          lai ? 'Khôi phục' : 'Ngừng tham gia', function () { return goi(lai ? 'khoiPhuc' : 'ngungThamGia', { id: x.id, tuNgay: tu.value }).then(function () { bao(lai ? 'Đã khôi phục ' + x.ten : 'Đã ghi ngừng tham gia'); trangDangVien(); }); });
      }
      thay(goc, h('div', { class: 'dau-muc' }, h('h1', null, 'Đảng viên'), h('div', { class: 'nhom-nut' }, nut('Tải lên danh sách', function () { taiLen(ds, r.homNay); }, 'nut-chinh'), nut('Thêm một người', function () { suaNguoi(null); }))),
        h('div', { class: 'loc' }, tim, loc), ul);
      ve();
    });
  }

  function taiLen(hienCo, homNay) {
    var tep = h('input', { type: 'file', accept: '.xlsx,.csv', required: true });
    hopThoai('Tải lên danh sách', [h('p', null, 'File Excel (.xlsx) hoặc CSV có cột Họ tên. Cột Năm sinh và Tổ không bắt buộc.'), h('label', { class: 'o' }, h('span', null, 'Chọn file'), tep),
      h('p', null, h('button', { type: 'button', class: 'nut-chu', onclick: function () { Excel.fileMau().catch(baoLoi); } }, 'Tải file mẫu'))], 'Xem trước', function () {
      return Excel.docFile(tep.files[0]).then(function (b) {
        var hang = DanhSach.phanLoai(DanhSach.docBang(b).hang, hienCo);
        if (!hang.length) throw new Error('File không có dòng dữ liệu nào.');
        xemTruoc(hang, homNay);
      });
    });
  }

  function xemTruoc(hang, homNay) {
    var nhom = function (l) { return hang.filter(function (x) { return x.loai === l; }); };
    var moi = nhom('moi'), hoi_ = nhom('hoi'), daCo = nhom('daCo'), sai = nhom('loi');
    var tu = h('input', { type: 'date', required: true, value: homNay });
    function dong(x, chon) {
      x.o = h('input', { type: 'checkbox' }); x.o.checked = chon;
      return h('li', null, h('label', { class: 'chon' }, x.o, h('span', null, x.ten, h('span', { class: 'phu' }, [x.namSinh, x.to && 'Tổ ' + x.to.replace(/^tổ\s+/i, '')].filter(Boolean).join(', ')))));
    }
    var chonDuoc = moi.concat(hoi_);
    var ds = [
      h('ul', { class: 'tom' }, h('li', null, h('b', null, moi.length + ' người mới')), h('li', null, daCo.length + ' người đã có, sẽ bỏ qua'), hoi_.length > 0 && h('li', null, hoi_.length + ' tên trùng, cần bạn xem'), sai.length > 0 && h('li', { class: 'loi' }, sai.length + ' dòng lỗi, không nhập được')),
      h('div', { class: 'xem-truoc' },
        sai.length > 0 && [h('h3', null, 'Dòng lỗi'), h('ul', { class: 'bang' }, sai.map(function (x) { return h('li', null, 'Dòng ' + x.dong + ': ' + x.loi + (x.ten ? ' (' + x.ten + ')' : '')); }))],
        hoi_.length > 0 && [h('h3', null, 'Trùng tên: chỉ đánh dấu nếu là người khác'), h('ul', { class: 'bang' }, hoi_.map(function (x) { return dong(x, false); }))],
        moi.length > 0 && [h('h3', null, 'Người mới: bỏ dấu nếu không muốn thêm'), h('ul', { class: 'bang' }, moi.map(function (x) { return dong(x, true); }))]),
      chonDuoc.length > 0 && o('Tham gia họp từ ngày', tu, 'Các buổi trước ngày này không bị tính vắng.')];
    hopThoai('Kiểm tra trước khi lưu', ds, 'Lưu danh sách', function () {
      var gui = chonDuoc.filter(function (x) { return x.o.checked; }).map(function (x) { return { ten: x.ten, namSinh: x.namSinh, to: x.to, nguoiKhac: x.loai === 'hoi' }; });
      if (!gui.length) throw new Error('Chưa chọn người nào để thêm.');
      return goi('nhapDangVien', { tuNgay: tu.value, hang: gui }).then(function (k) { bao('Đã thêm ' + k.them + ' người' + (k.boQua ? ', bỏ qua ' + k.boQua + ' người đã có' : '')); trangDangVien(); });
    });
  }

  // ---------- Báo cáo ----------

  var khoang = null;
  function trangBaoCao() {
    if (!khoang) { var n = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); khoang = { tu: n.slice(0, 4) + '-01-01', den: n }; }
    mo(function () { return goi('baoCao', khoang); }, function (bc) {
      var tu = h('input', { type: 'date', required: true, value: khoang.tu }), den = h('input', { type: 'date', required: true, value: khoang.den });
      var pt = function (a, b) { return b ? Math.round(a / b * 100) + '%' : ''; };
      var so = function (x) { return [x.phaiDu, x.coMat, x.phaiDu - x.coMat, pt(x.coMat, x.phaiDu)].map(function (v) { return h('td', { class: 'r' }, v); }); };
      var cotSo = ['Phải dự', 'Có mặt', 'Vắng', 'Tỷ lệ'].map(function (t) { return h('th', { class: 'r', scope: 'col' }, t); });
      thay(goc, h('div', { class: 'dau-muc' }, h('h1', null, 'Báo cáo'), bc.hop.length > 0 && nut('Tải báo cáo Excel', function (e) { cho(e.currentTarget, function () { return Excel.xuatBaoCao(Object.assign({}, bc, { nguoi: DanhSach.sapTen(bc.nguoi) })); }); }, 'nut-chinh')),
        h('form', { class: 'khoang', onsubmit: function (e) { e.preventDefault(); if (tu.value > den.value) return bao('"Từ ngày" phải trước "Đến ngày".'); khoang = { tu: tu.value, den: den.value }; trangBaoCao(); } }, o('Từ ngày', tu), o('Đến ngày', den), h('button', { class: 'nut' }, 'Xem')),
        bc.hop.length > 0 && (function () {
          var c = bc.hop.reduce(function (s, x) { return s + x.coMat; }, 0), p = bc.hop.reduce(function (s, x) { return s + x.phaiDu; }, 0);
          return h('dl', { class: 'so-lieu' }, [['Cuộc họp đã diễn ra', bc.hop.length], ['Số người dự trung bình', Math.round(c / bc.hop.length * 10) / 10], ['Tỷ lệ có mặt', pt(c, p) || '–']].map(function (v) { return h('div', null, h('dt', null, v[0]), h('dd', null, String(v[1]).replace('.', ','))); }));
        })(),
        !bc.hop.length ? h('p', { class: 'trong' }, 'Không có cuộc họp nào đã diễn ra trong khoảng thời gian này.') : [
          h('h2', null, 'Theo cuộc họp'), h('div', { class: 'cuon' }, h('table', null, h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Ngày'), h('th', { scope: 'col' }, 'Cuộc họp'), cotSo)),
            h('tbody', null, bc.hop.map(function (x) { return h('tr', null, h('td', null, Chung.ngayVN(x.ngay)), h('td', null, h('a', { href: '#hop/' + x.id }, x.ten)), so(x)); })))),
          h('h2', null, 'Theo đảng viên'), h('div', { class: 'cuon' }, h('table', null, h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Họ tên (bấm để xem các buổi đã dự)'), cotSo.map(function (t) { return t.cloneNode(true); }))),
            h('tbody', null, DanhSach.sapTen(bc.nguoi).map(function (p) {
              var b = Excel.buoiDaDu(p, bc.hop);
              return h('tr', null, h('td', null, h('details', null, h('summary', null, p.ten, p.namSinh && h('span', { class: 'phu nam' }, p.namSinh)), b.length ? h('ul', null, b.map(function (t) { return h('li', null, t); })) : h('p', { class: 'phu' }, 'Chưa dự buổi nào.'))), so(p));
            }))))]);
    });
  }

  $('dang-xuat').addEventListener('click', function () {
    var p = phien; phien = null; sessionStorage.removeItem(KHOA_PHIEN);
    if (thu) { location.href = './'; return; }
    Chung.goi('dangXuat', { phien: p }).catch(function () {}); dangNhap(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dangChieu) dongQR(); });
  window.addEventListener('hashchange', chuyen);
  chuyen();
})();

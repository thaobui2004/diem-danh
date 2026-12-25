// Bản dùng thử: chạy nguyên API trong trình duyệt với dữ liệu giả, lưu trên máy người xem, không kết nối đi đâu.
(function () {
  var KHOA = 'dung-thu', PHIEN = new Array(65).join('d'), QR = new Array(33).join('d');
  var TEN = ['Nguyễn Văn An', 'Trần Thị Bình', 'Lê Văn Cường', 'Phạm Thị Dung', 'Hoàng Văn Đức', 'Vũ Thị Giang', 'Đặng Văn Hải', 'Bùi Thị Hường', 'Đỗ Văn Khánh', 'Ngô Thị Lan', 'Nguyễn Văn An', 'Dương Thị Ánh', 'Phan Văn Minh', 'Trịnh Thị Nga', 'Lý Văn Phúc', 'Mai Thị Quỳnh', 'Hồ Văn Sơn', 'Đinh Thị Thảo'];
  var NGAY = 864e5, kho = null, boNho = null;

  function vn(ms) { return new Date(ms + 7 * 36e5).toISOString(); }

  function duLieuMau() {
    var dau = Math.floor((Date.now() - 10 * 6e4) / 3e5) * 3e5; // buổi đang họp bắt đầu khoảng 10 phút trước
    var gio = vn(dau).slice(11, 16), ten = 'Họp chi bộ khu phố 3', noi = 'Nhà văn hóa khu phố 3';
    var b = {
      DangVien: [['id', 'ten', 'namSinh', 'to']], GiaiDoanThamGia: [['id', 'dangVien', 'tuNgay', 'denNgay']],
      ChuoiHop: [['id', 'ten', 'ngayDau', 'gio', 'diaDiem', 'sinhDen', 'ngayDung'], ['C1', ten, vn(dau - 21 * NGAY).slice(0, 10), gio, noi, vn(dau).slice(0, 10), '']],
      CuocHop: [['id', 'chuoi', 'ten', 'ngay', 'gio', 'diaDiem', 'trangThai', 'maQR']], DiemDanh: [['cuocHop', 'dangVien', 'luc', 'cach']],
    };
    TEN.forEach(function (t, i) {
      b.DangVien.push(['D' + i, t, String(1950 + i), String(i % 3 + 1)]);
      b.GiaiDoanThamGia.push(['G' + i, 'D' + i, vn(dau - 30 * NGAY).slice(0, 10), '']);
    });
    [[2, 9], [4, 9, 13], [9], [1, 3, 7, 8, 9, 12, 13, 15, 16, 17]].forEach(function (vang, k) {
      var luc = dau - (3 - k) * 7 * NGAY;
      b.CuocHop.push(['H' + k, 'C1', ten, vn(luc).slice(0, 10), gio, noi, k < 3 ? 'ketThuc' : 'thuong', k < 3 ? new Array(33).join(String(k)) : QR]);
      TEN.forEach(function (t, i) { if (vang.indexOf(i) < 0) b.DiemDanh.push(['H' + k, 'D' + i, vn(luc - (18 - i) * 6e4).slice(0, 19).replace('T', ' '), 'QR']); });
    });
    return { luc: dau, bang: b };
  }

  function doc() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KHOA)); } catch (e) { /* trình duyệt chặn lưu: giữ trong bộ nhớ */ }
    kho = s || boNho;
    if (!kho || Date.now() - kho.luc > 3 * 36e5) { kho = duLieuMau(); ghi(); }
  }
  function ghi() { boNho = kho; try { localStorage.setItem(KHOA, JSON.stringify(kho)); } catch (e) { /* như trên */ } }
  function xoa() { boNho = null; try { localStorage.removeItem(KHOA); localStorage.removeItem('dung-thu-ten'); } catch (e) { /* như trên */ } }

  function trang(ten) {
    var o = kho.bang[ten];
    return {
      getLastRow: function () { return o.length; }, getMaxRows: function () { return 1e6; }, insertRowsAfter: function () {}, setFrozenRows: function () {},
      deleteRow: function (d) { o.splice(d - 1, 1); },
      getRange: function (d, c, sd) {
        var r = {
          setNumberFormat: function () { return r; },
          setValues: function (v) { v.forEach(function (x, i) { o[d - 1 + i] = x.map(String); }); return r; },
          getDisplayValues: function () { return o.slice(d - 1, d - 1 + sd); },
        };
        return r;
      },
    };
  }
  function uuid() { return Array.from(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }

  var cache = {}, doPost = window.taoApiDungThu(
    { getActive: function () { return { getSheetByName: function (t) { return kho.bang[t] ? trang(t) : null; }, insertSheet: function (t) { kho.bang[t] = []; return trang(t); } }; }, flush: function () {} },
    { getScriptProperties: function () { return { getProperty: function (k) { return k === 'muoi' ? 'thu' : null; }, setProperty: function () {} }; } },
    { getScriptCache: function () { return { get: function (k) { return k === 'phien_' + PHIEN ? 'thu' : cache[k] || null; }, put: function (k, v) { cache[k] = v; }, remove: function (k) { delete cache[k]; } }; } },
    { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } },
    { getUuid: uuid },
    { MimeType: { JSON: '' }, createTextOutput: function (t) { return { setMimeType: function () { return t; } }; } });

  window.DungThu = {
    phien: PHIEN,
    goi: function (noiDung) { doc(); var kq = JSON.parse(doPost({ postData: { contents: noiDung } })); ghi(); return kq; },
    // Quét bằng điện thoại khác thì máy đó chưa có cuộc họp vừa tạo: đưa về buổi họp mẫu.
    maQR: function (m) { doc(); return kho.bang.CuocHop.some(function (h) { return h[7] === m; }) ? m : QR; },
    thoat: function () { xoa(); location.href = 'quan-ly.html'; },
  };

  var dai = document.createElement('div'), chu = document.createElement('span'), lai = document.createElement('button');
  var dangVien = document.body.className === 'trang-diem-danh';
  dai.className = 'dai-thu';
  chu.textContent = dangVien ? 'Dùng thử: đây là màn hình đảng viên thấy sau khi quét mã. Tên đều là giả.' : 'Bạn đang dùng thử. Dữ liệu đều là giả và chỉ lưu trên máy này.';
  dai.appendChild(chu);
  if (!dangVien) {
    lai.type = 'button'; lai.textContent = 'Làm lại từ đầu';
    lai.addEventListener('click', function () { xoa(); location.hash = ''; location.reload(); });
    dai.appendChild(lai);
  }
  document.body.insertBefore(dai, document.body.firstChild);
})();

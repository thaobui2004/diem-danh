// Phần riêng của máy chủ dùng thử. Không dùng bảng tính: mỗi khách có một "phòng" dữ liệu giả
// nằm trong bộ nhớ tạm của Google, tự xóa sau 6 giờ kể từ lần sửa cuối.
// Mã phòng nằm trong 16 ký tự cuối của mã QR, nên điện thoại quét mã là vào đúng phòng của người chiếu.

var GIAY_PHONG = 6 * 60 * 60;
var TOI_DA_PHONG = 90000; // Google giới hạn 100 KB mỗi phòng
var TEN_GIA = ['Nguyễn Văn An', 'Trần Thị Bình', 'Lê Văn Cường', 'Phạm Thị Dung', 'Hoàng Văn Đức', 'Vũ Thị Giang', 'Đặng Văn Hải', 'Bùi Thị Hường', 'Đỗ Văn Khánh', 'Ngô Thị Lan', 'Nguyễn Văn An', 'Dương Thị Ánh', 'Phan Văn Minh', 'Trịnh Thị Nga', 'Lý Văn Phúc', 'Mai Thị Quỳnh', 'Hồ Văn Sơn', 'Đinh Thị Thảo'];
var phong = null, maPhong = null;

function doGet() { return traLoi_({ ok: true, duLieu: 'API dùng thử đang chạy.' }); }

function doPost(e) {
  var d; phong = maPhong = null;
  try { d = JSON.parse(e.postData.contents); } catch (x) { d = null; }
  if (d && d.lenh === 'dangNhap') return traLoi_({ ok: true, duLieu: { phien: moPhong_() } });
  if (d) {
    maPhong = /^[0-9a-f]{64}$/.test(d.phien) ? d.phien.slice(0, 16) : /^[0-9a-f]{32}$/.test(d.maQR) ? d.maQR.slice(16) : null;
    docPhong_();
  }
  return apiThat_(BangThu, ThuocTinhThu, NhoThu, KhoaThu, TienIchThu, ContentService)(e);
}

function traLoi_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ma_(n) { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, n); }

function docPhong_() {
  var s = maPhong && CacheService.getScriptCache().get('phong_' + maPhong);
  phong = s ? JSON.parse(s) : null;
}

function ghiPhong_() {
  if (!phong) return;
  var s = JSON.stringify(phong);
  if (unescape(encodeURIComponent(s)).length > TOI_DA_PHONG) throw { ma: 'DU_LIEU_SAI', loi: 'Bản dùng thử không chứa được danh sách dài như vậy. Hãy thử với khoảng 100 người.' };
  CacheService.getScriptCache().put('phong_' + maPhong, s, GIAY_PHONG);
}

function moPhong_() {
  maPhong = ma_(16);
  phong = duLieuMau_(maPhong);
  phong.phien = maPhong + ma_(48);
  ghiPhong_();
  return phong.phien;
}

function duLieuMau_(p) {
  var NGAY = 864e5, vn = function (ms) { return new Date(ms + 7 * 36e5).toISOString(); };
  var dau = Math.floor((Date.now() - 6e5) / 3e5) * 3e5; // buổi đang họp bắt đầu khoảng 10 phút trước
  var gio = vn(dau).slice(11, 16), ten = 'Họp chi bộ khu phố 3', noi = 'Nhà văn hóa khu phố 3';
  var b = {
    DangVien: [['id', 'ten', 'namSinh', 'to']], GiaiDoanThamGia: [['id', 'dangVien', 'tuNgay', 'denNgay']],
    ChuoiHop: [['id', 'ten', 'ngayDau', 'gio', 'diaDiem', 'sinhDen', 'ngayDung'], ['C1', ten, vn(dau - 21 * NGAY).slice(0, 10), gio, noi, vn(dau).slice(0, 10), '']],
    CuocHop: [['id', 'chuoi', 'ten', 'ngay', 'gio', 'diaDiem', 'trangThai', 'maQR']], DiemDanh: [['cuocHop', 'dangVien', 'luc', 'cach']],
  };
  TEN_GIA.forEach(function (t, i) {
    b.DangVien.push(['D' + i, t, String(1950 + i), String(i % 3 + 1)]);
    b.GiaiDoanThamGia.push(['G' + i, 'D' + i, vn(dau - 30 * NGAY).slice(0, 10), '']);
  });
  [[2, 9], [4, 9, 13], [9], [1, 3, 7, 8, 9, 12, 13, 15, 16, 17]].forEach(function (vang, k) {
    var luc = dau - (3 - k) * 7 * NGAY;
    b.CuocHop.push(['H' + k, 'C1', ten, vn(luc).slice(0, 10), gio, noi, k < 3 ? 'ketThuc' : 'thuong', ma_(16) + p]);
    TEN_GIA.forEach(function (t, i) { if (vang.indexOf(i) < 0) b.DiemDanh.push(['H' + k, 'D' + i, vn(luc - (18 - i) * 6e4).slice(0, 19).replace('T', ' '), 'QR']); });
  });
  return { phien: '', bang: b, yc: [] };
}

// ---------- Thay các dịch vụ Google của bản thật bằng dữ liệu của phòng ----------

function trangThu_(ten) {
  var o = phong.bang[ten];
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
var BangThu = {
  getActive: function () {
    if (!phong) throw { ma: 'KHONG_THAY_HOP', loi: 'Phòng dùng thử này đã hết hạn. Hãy quét mã mới.' };
    return { getSheetByName: trangThu_ };
  },
  flush: function () { ghiPhong_(); },
};
var ThuocTinhThu = { getScriptProperties: function () { return { getProperty: function () { return 'thu'; }, setProperty: function () {} }; } };
var NhoThu = { getScriptCache: function () { return {
  get: function (k) {
    if (!phong) return null;
    if (k.slice(0, 6) === 'phien_') return k.slice(6) === phong.phien ? 'thu' : null;
    var cu = phong.yc.filter(function (x) { return x[0] === k; })[0];
    return cu ? cu[1] : null;
  },
  put: function (k, v) { phong.yc = phong.yc.slice(-19).concat([[k, v]]); },
  remove: function () { CacheService.getScriptCache().remove('phong_' + maPhong); },
}; } };
var KhoaThu = { getScriptLock: function () {
  var k = LockService.getScriptLock();
  return { waitLock: function (ms) { k.waitLock(ms); docPhong_(); }, releaseLock: function () { k.releaseLock(); } }; // đọc lại phòng sau khi giữ khóa để không đè lên người vừa ghi
} };
var TienIchThu = { getUuid: function () { return ma_(16) + maPhong; } };

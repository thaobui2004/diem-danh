/**
 * Máy chủ cho bản DÙNG THỬ, chỉ chứa dữ liệu giả. KHÔNG dán vào bảng tính thật.
 * Dán vào một dự án Apps Script mới tạo tại https://script.new. Xem HUONG-DAN-CAI-DAT.md, phần 4.
 * Tệp tự sinh bằng tests/tao-dung-thu.js, đừng sửa trực tiếp.
 */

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

// ---------- Từ đây trở xuống giống hệt Code.gs ----------

function apiThat_(BangTinh, PropertiesService, CacheService, LockService, Utilities, ContentService) {
var BANG = {
  DangVien: ['id', 'ten', 'namSinh', 'to'],
  GiaiDoanThamGia: ['id', 'dangVien', 'tuNgay', 'denNgay'], // tính từ tuNgay đến trước denNgay
  ChuoiHop: ['id', 'ten', 'ngayDau', 'gio', 'diaDiem', 'sinhDen', 'ngayDung'],
  CuocHop: ['id', 'chuoi', 'ten', 'ngay', 'gio', 'diaDiem', 'trangThai', 'maQR'],
  DiemDanh: ['cuocHop', 'dangVien', 'luc', 'cach'],
};
var PHUT = 60 * 1000;
var MO_TRUOC = 30 * PHUT;
var DONG_SAU = 4 * 60 * PHUT;
var SO_NGAY_SINH_TRUOC = 56;
var GIAY_PHIEN = 6 * 60 * 60;
var SO_LAN_SAI = 10;
var GIAY_KHOA = 10 * 60;

// ---------- Cửa vào ----------

function doGet() {
  return traVe_({ ok: true, duLieu: 'API điểm danh đang chạy.' });
}

function doPost(e) {
  try {
    var d;
    try { d = JSON.parse(e.postData.contents); } catch (x) { d = null; }
    if (!d || typeof d !== 'object') throw loi_('DU_LIEU_SAI', 'Yêu cầu không hợp lệ.');
    return traVe_({ ok: true, duLieu: chay_(d) });
  } catch (x) {
    if (x && x.ma) return traVe_({ ok: false, ma: x.ma, loi: x.loi });
    console.error(x && x.stack || x);
    return traVe_({ ok: false, ma: 'LOI_MAY_CHU', loi: 'Máy chủ đang bận. Hãy thử lại sau vài giây.' });
  }
}

function traVe_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function chay_(d) {
  var congKhai = { thongTinHop: thongTinHop_, diemDanh: diemDanh_, dangNhap: dangNhap_ };
  var doc = { dangXuat: dangXuat_, dsHop: dsHop_, chiTietHop: chiTietHop_, dsDangVien: dsDangVien_, baoCao: baoCao_ };
  var ghi = {
    taoHop: taoHop_, suaHop: suaHop_, huyHop: huyHop_, ketThuc: ketThuc_, moLai: moLai_, dungChuoi: dungChuoi_,
    danhDau: danhDau_, nhapDangVien: nhapDangVien_, suaDangVien: suaDangVien_, ngungThamGia: ngungThamGia_,
    khoiPhuc: khoiPhuc_, xoaDangVien: xoaDangVien_,
  };
  var co = function (o) { return Object.prototype.hasOwnProperty.call(o, d.lenh); };
  if (co(congKhai)) return congKhai[d.lenh](d);
  kiemTraPhien_(d.phien);
  if (co(doc)) return doc[d.lenh](d);
  if (!co(ghi)) throw loi_('LENH_SAI', 'Trang web và phần dữ liệu không cùng phiên bản.');
  return coKhoa_(function () {
    // Mạng chập chờn có thể gửi lại cùng một yêu cầu: trả kết quả cũ, không làm lần hai.
    var cache = CacheService.getScriptCache();
    var khoa = d.maYC ? 'yc_' + String(d.maYC).slice(0, 60) : null;
    var cu = khoa && cache.get(khoa);
    if (cu) return JSON.parse(cu);
    var kq = ghi[d.lenh](d) || {};
    if (khoa) cache.put(khoa, JSON.stringify(kq), 600);
    return kq;
  });
}

function coKhoa_(viec) {
  var khoa = LockService.getScriptLock();
  khoa.waitLock(25000);
  try {
    var kq = viec();
    BangTinh.flush();
    return kq;
  } finally {
    khoa.releaseLock();
  }
}

function loi_(ma, loi) { return { ma: ma, loi: loi }; }

// ---------- Thời gian (Việt Nam, UTC+7, không đổi giờ mùa) ----------

function bayGio_() { return Date.now(); }
function chuoiVN_(ms) { return new Date(ms + 7 * 60 * PHUT).toISOString().slice(0, 19).replace('T', ' '); }
function homNay_() { return chuoiVN_(bayGio_()).slice(0, 10); }
function moc_(ngay, gio) { return Date.parse(ngay + 'T' + gio + ':00+07:00'); }
function congNgay_(ngay, n) { return new Date(Date.parse(ngay + 'T00:00:00Z') + n * 24 * 60 * PHUT).toISOString().slice(0, 10); }

// ---------- Kiểm tra dữ liệu nhập ----------

function vanBan_(s, tenO, batBuoc, toiDa) {
  s = String(s == null ? '' : s).normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/^[=+\-@'\s]+/, ''); // không để Sheets hoặc Excel hiểu thành công thức
  if (batBuoc && !s) throw loi_('DU_LIEU_SAI', 'Chưa nhập ' + tenO + '.');
  if (s.length > toiDa) throw loi_('DU_LIEU_SAI', 'Mục ' + tenO + ' quá dài.');
  return s;
}

function ngay_(s, tenO) {
  s = String(s || '');
  var hopLe = /^20\d\d-\d\d-\d\d$/.test(s);
  if (hopLe) { var t = new Date(s + 'T00:00:00Z'); hopLe = !isNaN(t) && t.toISOString().slice(0, 10) === s; }
  if (!hopLe) throw loi_('DU_LIEU_SAI', (tenO || 'Ngày') + ' không hợp lệ.');
  return s;
}

function gio_(s) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || ''))) throw loi_('DU_LIEU_SAI', 'Giờ họp không hợp lệ.');
  return s;
}

function nguoi_(d) {
  var nam = vanBan_(d.namSinh, 'năm sinh', false, 10);
  if (nam && !/^(19|20)\d\d$/.test(nam)) throw loi_('DU_LIEU_SAI', 'Năm sinh phải có 4 chữ số, ví dụ 1955.');
  return { ten: vanBan_(d.ten, 'họ tên', true, 80), namSinh: nam, to: vanBan_(d.to, 'tổ', false, 40) };
}

function khoaTen_(ten) { return ten.toLowerCase(); }

// ---------- Đọc và ghi bảng tính ----------

function trang_(ten) {
  var ss = BangTinh.getActive();
  var t = ss.getSheetByName(ten);
  if (!t) {
    t = ss.insertSheet(ten);
    t.getRange(1, 1, 1, BANG[ten].length).setNumberFormat('@').setValues([BANG[ten]]);
    t.setFrozenRows(1);
  }
  return t;
}

function doc_(ten) {
  var t = trang_(ten), cot = BANG[ten], n = t.getLastRow() - 1;
  if (n < 1) return [];
  return t.getRange(2, 1, n, cot.length).getDisplayValues().map(function (r, i) {
    var o = { _dong: i + 2 };
    cot.forEach(function (c, j) { o[c] = r[j]; });
    return o;
  }).filter(function (o) { return o[cot[0]] !== ''; });
}

function hang_(ten, o) { return BANG[ten].map(function (c) { return o[c] == null ? '' : String(o[c]); }); }

function them_(ten, ds) {
  if (!ds.length) return;
  var t = trang_(ten), dau = t.getLastRow() + 1, thieu = dau + ds.length - 1 - t.getMaxRows();
  if (thieu > 0) t.insertRowsAfter(t.getMaxRows(), thieu + 200);
  t.getRange(dau, 1, ds.length, BANG[ten].length).setNumberFormat('@').setValues(ds.map(function (o) { return hang_(ten, o); }));
}

function sua_(ten, o) {
  trang_(ten).getRange(o._dong, 1, 1, BANG[ten].length).setNumberFormat('@').setValues([hang_(ten, o)]);
}

function xoa_(ten, ds) {
  var t = trang_(ten);
  ds.map(function (o) { return o._dong; }).sort(function (a, b) { return b - a; }).forEach(function (d) {
    if (t.getMaxRows() <= 2) t.insertRowsAfter(t.getMaxRows(), 10); // Sheets không cho xóa hết dòng thường
    t.deleteRow(d);
  });
}

function tim_(ds, id, loai) {
  for (var i = 0; i < ds.length; i++) if (id && ds[i].id === id) return ds[i];
  throw loi_('KHONG_THAY', 'Không tìm thấy ' + loai + '. Hãy tải lại trang.');
}

function maMoi_(dau) { return dau + Utilities.getUuid().replace(/-/g, '').slice(0, 12); }

// ---------- Mật khẩu và phiên ----------

function bam_(matKhau, muoi) {
  var h = matKhau;
  for (var i = 0; i < 200; i++) h = Utilities.base64Encode(Utilities.computeHmacSha256Signature(h, muoi, Utilities.Charset.UTF_8));
  return h;
}

function datMatKhau_(mk) {
  mk = String(mk || '').normalize('NFC').trim();
  if (mk.length < 8) throw loi_('DU_LIEU_SAI', 'Mật khẩu cần ít nhất 8 ký tự.');
  var p = PropertiesService.getScriptProperties(), muoi = Utilities.getUuid();
  p.setProperty('muoi', muoi);
  p.setProperty('matKhau', bam_(mk, muoi));
}

function tenDN_(s) { return String(s || '').normalize('NFC').trim().toLowerCase(); }

function datTaiKhoan_(ten, mk) {
  ten = tenDN_(ten);
  if (ten.length < 4 || ten.length > 40 || /\s/.test(ten)) throw loi_('DU_LIEU_SAI', 'Tên đăng nhập cần 4 đến 40 ký tự, không có dấu cách.');
  datMatKhau_(mk);
  PropertiesService.getScriptProperties().setProperty('tenDangNhap', ten);
}

function dangNhap_(d) {
  return coKhoa_(function () {
    var cache = CacheService.getScriptCache(), p = PropertiesService.getScriptProperties();
    // Đếm riêng từng tên: người lạ đoán bừa tên khác không làm khóa tài khoản thật.
    var dung = p.getProperty('tenDangNhap'), ten = dung ? tenDN_(d.ten) : '';
    var khoaSai = 'sai_' + Utilities.base64Encode(Utilities.computeHmacSha256Signature(ten, 'ten', Utilities.Charset.UTF_8));
    var sai = Number(cache.get(khoaSai) || 0);
    if (sai >= SO_LAN_SAI) throw loi_('TAM_KHOA', 'Nhập sai quá nhiều lần. Hãy thử lại sau 10 phút.');
    if (!p.getProperty('matKhau')) throw loi_('CHUA_CAI', 'Chưa đặt tài khoản. Mở bảng tính, chọn menu Điểm danh > Đặt tài khoản quản lý.');
    var dungMK = bam_(String(d.matKhau || '').normalize('NFC').trim(), p.getProperty('muoi')) === p.getProperty('matKhau');
    if (!dungMK || (dung && ten !== dung)) {
      cache.put(khoaSai, String(sai + 1), GIAY_KHOA);
      throw loi_('SAI_MAT_KHAU', dung ? 'Tên đăng nhập hoặc mật khẩu chưa đúng.' : 'Mật khẩu chưa đúng.');
    }
    cache.remove(khoaSai);
    var phien = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    cache.put('phien_' + phien, p.getProperty('muoi'), GIAY_PHIEN); // đổi mật khẩu là đổi muối, phiên cũ hết hiệu lực
    return { phien: phien };
  });
}

function kiemTraPhien_(phien) {
  var v = /^[0-9a-f]{64}$/.test(String(phien || '')) && CacheService.getScriptCache().get('phien_' + phien);
  if (!v || v !== PropertiesService.getScriptProperties().getProperty('muoi')) throw loi_('HET_PHIEN', 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.');
}

function dangXuat_(d) { CacheService.getScriptCache().remove('phien_' + d.phien); return {}; }

// ---------- Quy tắc chung ----------

function trangThaiHop_(h) {
  var dau = moc_(h.ngay, h.gio), t = bayGio_();
  if (h.trangThai === 'huy') return 'daHuy';
  if (h.trangThai === 'ketThuc' || t > dau + DONG_SAU) return 'daDong';
  return t < dau - MO_TRUOC ? 'chuaMo' : 'dangMo';
}

function thamGiaNgay_(giaiDoan) {
  var theoNguoi = {};
  giaiDoan.forEach(function (g) { (theoNguoi[g.dangVien] = theoNguoi[g.dangVien] || []).push(g); });
  return function (id, ngay) {
    return (theoNguoi[id] || []).some(function (g) { return g.tuNgay <= ngay && (!g.denNgay || ngay < g.denNgay); });
  };
}

/** Phần chữ nhỏ để phân biệt người trùng tên; người không trùng thì để trống. */
function ganPhu_(ds) {
  var dem = {}, demNam = {};
  ds.forEach(function (x) {
    var k = khoaTen_(x.ten), kn = k + '|' + x.namSinh;
    dem[k] = (dem[k] || 0) + 1; demNam[kn] = (demNam[kn] || 0) + 1;
  });
  return ds.map(function (x) {
    var k = khoaTen_(x.ten), phu = '';
    if (dem[k] > 1) {
      phu = x.namSinh;
      if (x.to && (!phu || demNam[k + '|' + x.namSinh] > 1)) phu += (phu ? ', ' : '') + 'Tổ ' + x.to.replace(/^tổ\s+/i, '');
    }
    return { id: x.id, ten: x.ten, phu: phu };
  });
}

function hopTheoQR_(maQR) {
  var ds = doc_('CuocHop');
  for (var i = 0; i < ds.length; i++) if (maQR && ds[i].maQR === maQR) return ds[i];
  throw loi_('KHONG_THAY_HOP', 'Mã QR này không còn dùng được. Hãy quét mã mới tại cuộc họp.');
}

// ---------- Đảng viên điểm danh ----------

function thongTinHop_(d) {
  var h = hopTheoQR_(d.maQR);
  var kq = { hop: { ten: h.ten, ngay: h.ngay, gio: h.gio, diaDiem: h.diaDiem }, trangThai: trangThaiHop_(h) };
  if (kq.trangThai === 'dangMo') {
    var co = thamGiaNgay_(doc_('GiaiDoanThamGia'));
    kq.danhSach = ganPhu_(doc_('DangVien').filter(function (x) { return co(x.id, h.ngay); }));
  }
  return kq;
}

function diemDanh_(d) {
  return coKhoa_(function () {
    var h = hopTheoQR_(d.maQR);
    if (trangThaiHop_(h) !== 'dangMo') throw loi_('NGOAI_GIO', 'Cuộc họp này hiện không nhận điểm danh.');
    var nguoi = doc_('DangVien').filter(function (x) { return x.id === d.id; })[0];
    if (!nguoi || !thamGiaNgay_(doc_('GiaiDoanThamGia'))(nguoi.id, h.ngay)) throw loi_('KHONG_CO_TEN', 'Tên này không có trong danh sách cuộc họp. Hãy báo người tổ chức.');
    var r = ghiCoMat_(h.id, nguoi.id, 'QR');
    return { ten: nguoi.ten, gio: r.luc.slice(11, 16), daCo: r.daCo };
  });
}

function ghiCoMat_(idHop, idNguoi, cach) {
  var cu = doc_('DiemDanh').filter(function (x) { return x.cuocHop === idHop && x.dangVien === idNguoi; })[0];
  if (cu) return { luc: cu.luc, daCo: true };
  var luc = chuoiVN_(bayGio_());
  them_('DiemDanh', [{ cuocHop: idHop, dangVien: idNguoi, luc: luc, cach: cach }]);
  return { luc: luc, daCo: false };
}

// ---------- Cuộc họp ----------

function buoi_(o) {
  return { id: maMoi_('H'), chuoi: o.chuoi || '', ten: o.ten, ngay: o.ngay, gio: o.gio, diaDiem: o.diaDiem, trangThai: 'thuong', maQR: Utilities.getUuid().replace(/-/g, '') };
}

function buoiCanSinh_(c) {
  var den = congNgay_(homNay_(), SO_NGAY_SINH_TRUOC), ds = [];
  if (c.ngayDung) return ds;
  for (var n = c.sinhDen ? congNgay_(c.sinhDen, 7) : c.ngayDau; n <= den; n = congNgay_(n, 7)) ds.push(n);
  return ds;
}

function sinhBuoi_() {
  doc_('ChuoiHop').forEach(function (c) {
    var ds = buoiCanSinh_(c);
    if (!ds.length) return;
    // Lâu không mở trang thì không tự thêm các buổi đã trôi qua, vì không rõ có họp hay không.
    them_('CuocHop', ds.filter(function (n) { return n >= homNay_(); }).map(function (n) {
      return buoi_({ chuoi: c.id, ten: c.ten, ngay: n, gio: c.gio, diaDiem: c.diaDiem });
    }));
    c.sinhDen = ds[ds.length - 1];
    sua_('ChuoiHop', c);
  });
}

function dsHop_() {
  if (doc_('ChuoiHop').some(function (c) { return buoiCanSinh_(c).length; })) coKhoa_(sinhBuoi_);
  var dem = {}, dangChay = {};
  doc_('DiemDanh').forEach(function (x) { dem[x.cuocHop] = (dem[x.cuocHop] || 0) + 1; });
  doc_('ChuoiHop').forEach(function (c) { if (!c.ngayDung) dangChay[c.id] = true; });
  return {
    homNay: homNay_(),
    hop: doc_('CuocHop').map(function (h) {
      return { id: h.id, chuoi: h.chuoi, chuoiDangChay: !!dangChay[h.chuoi], ten: h.ten, ngay: h.ngay, gio: h.gio, diaDiem: h.diaDiem, maQR: h.maQR, trangThai: trangThaiHop_(h), coMat: dem[h.id] || 0 };
    }),
  };
}

function thongTinNhap_(d) {
  return { ten: vanBan_(d.ten, 'tên cuộc họp', true, 120), ngay: ngay_(d.ngay, 'Ngày họp'), gio: gio_(d.gio), diaDiem: vanBan_(d.diaDiem, 'địa điểm', false, 120) };
}

function taoHop_(d) {
  var o = thongTinNhap_(d);
  if (!d.lap) { var b = buoi_(o); them_('CuocHop', [b]); return { id: b.id }; }
  if (o.ngay < homNay_()) throw loi_('DU_LIEU_SAI', 'Buổi đầu của lịch hằng tuần phải từ hôm nay trở đi.');
  var dau = buoi_({ chuoi: maMoi_('C'), ten: o.ten, ngay: o.ngay, gio: o.gio, diaDiem: o.diaDiem });
  them_('CuocHop', [dau]);
  them_('ChuoiHop', [{ id: dau.chuoi, ten: o.ten, ngayDau: o.ngay, gio: o.gio, diaDiem: o.diaDiem, sinhDen: o.ngay, ngayDung: '' }]);
  sinhBuoi_();
  return { id: dau.id };
}

function suaHop_(d) {
  var h = tim_(doc_('CuocHop'), d.id, 'cuộc họp'), o = thongTinNhap_(d);
  if (h.trangThai === 'huy') throw loi_('DU_LIEU_SAI', 'Cuộc họp này đã hủy.');
  h.ten = o.ten; h.ngay = o.ngay; h.gio = o.gio; h.diaDiem = o.diaDiem;
  sua_('CuocHop', h);
}

function huyHop_(d) {
  var h = tim_(doc_('CuocHop'), d.id, 'cuộc họp');
  h.trangThai = 'huy';
  sua_('CuocHop', h);
}

function canDenGio_(h) {
  if (h.trangThai === 'huy') throw loi_('DU_LIEU_SAI', 'Cuộc họp này đã hủy.');
  if (trangThaiHop_(h) === 'chuaMo') throw loi_('CHUA_DEN_GIO', 'Cuộc họp chưa đến giờ điểm danh.');
}

function ketThuc_(d) {
  var h = tim_(doc_('CuocHop'), d.id, 'cuộc họp');
  canDenGio_(h);
  h.trangThai = 'ketThuc';
  sua_('CuocHop', h);
}

function moLai_(d) {
  var h = tim_(doc_('CuocHop'), d.id, 'cuộc họp');
  if (h.trangThai !== 'ketThuc') return;
  h.trangThai = 'thuong';
  if (trangThaiHop_(h) === 'daDong') throw loi_('NGOAI_GIO', 'Đã quá 4 giờ kể từ giờ họp nên không mở lại được mã QR. Vẫn có thể đánh dấu có mặt trong danh sách.');
  sua_('CuocHop', h);
}

function dungChuoi_(d) {
  var c = tim_(doc_('ChuoiHop'), d.id, 'lịch họp'), coDD = {};
  doc_('DiemDanh').forEach(function (x) { coDD[x.cuocHop] = true; });
  c.ngayDung = homNay_();
  sua_('ChuoiHop', c);
  xoa_('CuocHop', doc_('CuocHop').filter(function (h) {
    return h.chuoi === c.id && moc_(h.ngay, h.gio) > bayGio_() && !coDD[h.id];
  }));
}

function chiTietHop_(d) {
  var h = tim_(doc_('CuocHop'), d.id, 'cuộc họp'), co = thamGiaNgay_(doc_('GiaiDoanThamGia')), dd = {};
  doc_('DiemDanh').forEach(function (x) { if (x.cuocHop === h.id) dd[x.dangVien] = x; });
  var ds = ganPhu_(doc_('DangVien').filter(function (x) { return dd[x.id] || co(x.id, h.ngay); }));
  ds.forEach(function (x) { x.gio = dd[x.id] ? dd[x.id].luc.slice(11, 16) : ''; });
  return {
    hop: { id: h.id, ten: h.ten, ngay: h.ngay, gio: h.gio, diaDiem: h.diaDiem, maQR: h.maQR, trangThai: trangThaiHop_(h) },
    ds: ds, phaiDu: ds.length, coMat: ds.filter(function (x) { return x.gio; }).length,
  };
}

function danhDau_(d) {
  var h = tim_(doc_('CuocHop'), d.idHop, 'cuộc họp'), x = tim_(doc_('DangVien'), d.id, 'đảng viên');
  canDenGio_(h);
  if (d.coMat) return { gio: ghiCoMat_(h.id, x.id, 'Người tổ chức').luc.slice(11, 16) };
  xoa_('DiemDanh', doc_('DiemDanh').filter(function (y) { return y.cuocHop === h.id && y.dangVien === x.id; }));
  return { gio: '' };
}

// ---------- Đảng viên ----------

function giaiDoanCuoi_(id) {
  return doc_('GiaiDoanThamGia').filter(function (g) { return g.dangVien === id; })
    .sort(function (a, b) { return a.tuNgay < b.tuNgay ? 1 : a.tuNgay > b.tuNgay ? -1 : b._dong - a._dong; });
}

function dsDangVien_() {
  var gd = {}, buoi = {}, nay = homNay_();
  doc_('GiaiDoanThamGia').forEach(function (g) { if (!gd[g.dangVien] || g.tuNgay >= gd[g.dangVien].tuNgay) gd[g.dangVien] = g; });
  doc_('DiemDanh').forEach(function (x) { buoi[x.dangVien] = (buoi[x.dangVien] || 0) + 1; });
  return { homNay: nay, ds: doc_('DangVien').map(function (x) {
    var g = gd[x.id] || { tuNgay: '', denNgay: nay };
    return { id: x.id, ten: x.ten, namSinh: x.namSinh, to: x.to, tuNgay: g.tuNgay, denNgay: g.denNgay, soBuoi: buoi[x.id] || 0, trangThai: g.denNgay && g.denNgay <= nay ? 'ngung' : 'thamGia' };
  }) };
}

function nhapDangVien_(d) {
  var tu = ngay_(d.tuNgay, 'Ngày bắt đầu tham gia');
  if (!Array.isArray(d.hang) || !d.hang.length || d.hang.length > 3000) throw loi_('DU_LIEU_SAI', 'Danh sách trống hoặc quá dài.');
  var co = {}, moi = [], boQua = 0;
  doc_('DangVien').forEach(function (x) { co[khoaTen_(x.ten) + '|' + x.namSinh] = true; });
  d.hang.forEach(function (h) {
    var o = nguoi_(h || {}), k = khoaTen_(o.ten) + '|' + o.namSinh;
    if (co[k] && !h.nguoiKhac) { boQua++; return; }
    co[k] = true;
    o.id = maMoi_('D');
    moi.push(o);
  });
  them_('DangVien', moi);
  them_('GiaiDoanThamGia', moi.map(function (o) { return { id: maMoi_('G'), dangVien: o.id, tuNgay: tu, denNgay: '' }; }));
  return { them: moi.length, boQua: boQua };
}

function suaDangVien_(d) {
  var x = tim_(doc_('DangVien'), d.id, 'đảng viên'), o = nguoi_(d);
  if (d.tuNgay) {
    var gd = giaiDoanCuoi_(x.id), tu = ngay_(d.tuNgay, 'Ngày bắt đầu tham gia');
    if (gd[0] && gd[0].tuNgay !== tu) {
      if (gd[0].denNgay && tu > gd[0].denNgay) throw loi_('DU_LIEU_SAI', 'Ngày bắt đầu phải trước ngày ngừng tham gia.');
      if (gd[1] && tu < gd[1].denNgay) throw loi_('DU_LIEU_SAI', 'Ngày bắt đầu bị chồng với giai đoạn tham gia trước đó.');
      gd[0].tuNgay = tu;
      sua_('GiaiDoanThamGia', gd[0]);
    }
  }
  x.ten = o.ten; x.namSinh = o.namSinh; x.to = o.to;
  sua_('DangVien', x);
}

function ngungThamGia_(d) {
  tim_(doc_('DangVien'), d.id, 'đảng viên');
  var g = giaiDoanCuoi_(d.id)[0], tu = ngay_(d.tuNgay, 'Ngày ngừng');
  if (!g) return;
  g.denNgay = tu < g.tuNgay ? g.tuNgay : tu;
  sua_('GiaiDoanThamGia', g);
}

function khoiPhuc_(d) {
  tim_(doc_('DangVien'), d.id, 'đảng viên');
  var g = giaiDoanCuoi_(d.id)[0], tu = ngay_(d.tuNgay, 'Ngày tham gia lại');
  if (g && !g.denNgay) return;
  if (g && (g.denNgay > homNay_() || tu === g.denNgay)) { g.denNgay = ''; sua_('GiaiDoanThamGia', g); return; }
  if (g && tu < g.denNgay) throw loi_('DU_LIEU_SAI', 'Ngày tham gia lại phải sau ngày ngừng.');
  them_('GiaiDoanThamGia', [{ id: maMoi_('G'), dangVien: d.id, tuNgay: tu, denNgay: '' }]);
}

function xoaDangVien_(d) {
  var x = tim_(doc_('DangVien'), d.id, 'đảng viên');
  if (doc_('DiemDanh').some(function (y) { return y.dangVien === x.id; })) throw loi_('DA_CO_DIEM_DANH', 'Người này đã có điểm danh. Hãy dùng "Ngừng tham gia" để giữ lịch sử.');
  xoa_('GiaiDoanThamGia', doc_('GiaiDoanThamGia').filter(function (g) { return g.dangVien === x.id; }));
  xoa_('DangVien', [x]);
}

// ---------- Báo cáo ----------

/** Mỗi ô: giờ có mặt, 'V' là vắng, '' là không thuộc diện dự buổi đó. */
function baoCao_(d) {
  var tu = ngay_(d.tu, 'Từ ngày'), den = ngay_(d.den, 'Đến ngày');
  if (tu > den) throw loi_('DU_LIEU_SAI', '"Từ ngày" phải trước "Đến ngày".');
  var hop = doc_('CuocHop').filter(function (h) {
    return h.trangThai !== 'huy' && h.ngay >= tu && h.ngay <= den && (h.trangThai === 'ketThuc' || moc_(h.ngay, h.gio) <= bayGio_());
  }).sort(function (a, b) { return moc_(a.ngay, a.gio) - moc_(b.ngay, b.gio); })
    .map(function (h) { return { id: h.id, ten: h.ten, ngay: h.ngay, gio: h.gio, diaDiem: h.diaDiem, phaiDu: 0, coMat: 0 }; });
  var dd = {}, co = thamGiaNgay_(doc_('GiaiDoanThamGia')), nay = homNay_();
  doc_('DiemDanh').forEach(function (x) { dd[x.cuocHop + '|' + x.dangVien] = x.luc.slice(11, 16); });
  var nguoi = doc_('DangVien').map(function (x) {
    var p = { id: x.id, ten: x.ten, namSinh: x.namSinh, to: x.to, dangThamGia: co(x.id, nay), phaiDu: 0, coMat: 0 };
    p.o = hop.map(function (h) {
      var gio = dd[h.id + '|' + x.id];
      if (!gio && !co(x.id, h.ngay)) return '';
      p.phaiDu++; h.phaiDu++;
      if (gio) { p.coMat++; h.coMat++; }
      return gio || 'V';
    });
    return p;
  }).filter(function (p) { return p.phaiDu || p.dangThamGia; });
  return { tu: tu, den: den, hop: hop, nguoi: nguoi };
}

return doPost;
}

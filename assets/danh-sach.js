// Xử lý danh sách tên. Không đụng tới trang web nên kiểm thử được bằng Node.
(function (goc, tao) {
  if (typeof module === 'object' && module.exports) module.exports = tao();
  else goc.DanhSach = tao();
})(this, function () {
  function sach(s) {
    return String(s == null ? '' : s).normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function boDau(s) {
    return sach(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  }

  var COT = {
    ten: /^(ho va ten|ho ten|ten dang vien|ho ten dang vien|ho va ten dang vien)$/,
    hoDem: /^(ho|ho dem|ho va dem|ho va ten dem|ho ten dem|ho va chu dem)$/,
    tenGoi: /^ten$/,
    namSinh: /^(nam sinh|ngay sinh|sinh nam|ngay thang nam sinh|ngay, thang, nam sinh|nam)$/,
    to: /^(to|to dang|to dan pho|to dan cu|to dang vien)$/,
  };

  function timCot(hang) {
    var c = {};
    hang.forEach(function (o, i) {
      var k = boDau(o).replace(/[*:.]+$/, '').trim();
      Object.keys(COT).forEach(function (t) { if (c[t] == null && COT[t].test(k)) c[t] = i; });
    });
    if (c.ten == null && c.hoDem != null && c.tenGoi != null) { c.ten = c.hoDem; c.ten2 = c.tenGoi; }
    if (c.ten == null && c.tenGoi != null) c.ten = c.tenGoi;
    if (c.ten == null) return null;
    // Ô tiêu đề "Họ và tên" gộp hai cột: họ đệm bên trái, tên bên phải.
    if (c.ten2 == null && sach(hang[c.ten + 1]) && sach(hang[c.ten + 1]) === sach(hang[c.ten])) c.ten2 = c.ten + 1;
    return c;
  }

  function docBang(bang) {
    var cot = null, dau = 0;
    for (; dau < Math.min(bang.length, 30) && !cot; dau++) cot = timCot(Array.from(bang[dau] || [], sach));
    if (!cot) throw new Error('Không tìm thấy cột "Họ tên" trong file. Hãy đặt tiêu đề cột là Họ tên, Năm sinh, Tổ, hoặc dùng file mẫu.');
    var kq = [];
    for (var i = dau; i < bang.length; i++) {
      var r = bang[i] || [];
      if (!Array.from(r, sach).some(Boolean)) continue;
      var ten = sach(sach(r[cot.ten]) + (cot.ten2 != null ? ' ' + sach(r[cot.ten2]) : ''));
      var tho = cot.namSinh == null ? '' : sach(r[cot.namSinh]);
      var nam = (tho.match(/(?:^|\D)((?:19|20)\d\d)(?!\d)/) || [])[1] || '';
      var h = { dong: i + 1, ten: ten, namSinh: nam, to: cot.to == null ? '' : sach(r[cot.to]).slice(0, 40) };
      if (!ten) h.loi = 'Thiếu họ tên';
      else if (/\d/.test(ten) || !/[^\s\W]|[À-ỹ]/.test(ten)) h.loi = 'Họ tên không hợp lệ';
      else if (ten.length > 80) h.loi = 'Họ tên quá dài';
      else if (tho && !nam) h.loi = 'Năm sinh "' + tho.slice(0, 20) + '" cần đủ 4 chữ số';
      kq.push(h);
    }
    return { hang: kq };
  }

  function docCSV(s) {
    s = s.replace(/^\ufeff/, '');
    var dong1 = s.split(/\r?\n/, 1)[0];
    var ngan = [';', '\t', ','].sort(function (a, b) { return dong1.split(b).length - dong1.split(a).length; })[0];
    var kq = [], r = [], o = '', trong = false;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (trong) {
        if (c === '"' && s[i + 1] === '"') { o += '"'; i++; }
        else if (c === '"') trong = false;
        else o += c;
      } else if (c === '"' && !o) trong = true;
      else if (c === ngan) { r.push(o); o = ''; }
      else if (c === '\n') { r.push(o); kq.push(r); r = []; o = ''; }
      else if (c !== '\r') o += c;
    }
    if (o || r.length) { r.push(o); kq.push(r); }
    return kq;
  }

  /** daCo: trùng cả tên lẫn năm sinh; hoi: trùng tên nhưng thiếu năm sinh để biết chắc. */
  function phanLoai(hang, hienCo) {
    var theoTen = {};
    function nho(x) { var k = sach(x.ten).toLowerCase(); (theoTen[k] = theoTen[k] || []).push(x.namSinh || ''); }
    hienCo.forEach(nho);
    return hang.map(function (h) {
      var kq = Object.assign({}, h);
      if (h.loi) { kq.loai = 'loi'; return kq; }
      var ds = theoTen[h.ten.toLowerCase()] || [];
      if (!ds.length) kq.loai = 'moi';
      else if (h.namSinh && ds.indexOf(h.namSinh) >= 0) kq.loai = 'daCo';
      else if (!h.namSinh || ds.indexOf('') >= 0) kq.loai = 'hoi';
      else kq.loai = 'moi';
      nho(h);
      return kq;
    });
  }

  function tenGoi(ten) { return ten.slice(ten.lastIndexOf(' ') + 1); }

  function sapTen(ds) {
    return ds.slice().sort(function (a, b) {
      return tenGoi(a.ten).localeCompare(tenGoi(b.ten), 'vi') || a.ten.localeCompare(b.ten, 'vi') || String(a.namSinh || a.phu || '').localeCompare(String(b.namSinh || b.phu || ''));
    });
  }

  /** Gõ không dấu thì tìm không dấu; gõ có dấu thì phải đúng dấu. */
  function khop(ten, tim) {
    var coDau = boDau(tim) !== sach(tim).toLowerCase();
    var trong = coDau ? sach(ten).toLowerCase() : boDau(ten);
    return (coDau ? sach(tim).toLowerCase() : boDau(tim)).split(' ').every(function (t) { return trong.indexOf(t) >= 0; });
  }

  return { sach: sach, docBang: docBang, docCSV: docCSV, phanLoai: phanLoai, sapTen: sapTen, khop: khop, tenGoi: tenGoi };
});

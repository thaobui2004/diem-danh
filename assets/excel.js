// Đọc và ghi Excel ngay trên máy người dùng, không gửi file đi đâu.
(function () {
  var dangTai;
  function thuVien() {
    if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
    dangTai = dangTai || new Promise(function (ok, hong) {
      var s = document.createElement('script');
      s.src = 'assets/vendor/exceljs.min.js';
      s.onload = function () { ok(window.ExcelJS); };
      s.onerror = function () { dangTai = null; hong(new Error('Chưa tải được phần đọc Excel. Hãy thử lại.')); };
      document.head.appendChild(s);
    });
    return dangTai;
  }

  function chu(o) {
    var v = o.value;
    if (v && typeof v === 'object' && 'result' in v) v = v.result;
    if (v == null) return '';
    if (v instanceof Date) return ('0' + v.getUTCDate()).slice(-2) + '/' + ('0' + (v.getUTCMonth() + 1)).slice(-2) + '/' + v.getUTCFullYear();
    if (v.richText) return v.richText.map(function (x) { return x.text; }).join('');
    if (typeof v === 'object') return v.text == null ? '' : typeof v.text === 'object' ? chu({ value: v.text }) : String(v.text);
    return String(v);
  }

  function docFile(f) {
    var ten = f.name.toLowerCase();
    if (f.size > 5e6) return Promise.reject(new Error('File quá lớn (trên 5 MB).'));
    if (/\.csv$/.test(ten)) return f.text().then(function (t) {
      if (t.indexOf('\ufffd') >= 0) throw new Error('File CSV bị lỗi dấu tiếng Việt. Hãy mở bằng Excel, chọn Lưu thành .xlsx rồi tải lên lại.');
      return DanhSach.docCSV(t);
    });
    if (!/\.xlsx$/.test(ten)) return Promise.reject(new Error('Chỉ đọc được file .xlsx hoặc .csv. Với file .xls cũ, hãy mở bằng Excel rồi chọn Lưu thành .xlsx.'));
    return Promise.all([thuVien(), f.arrayBuffer()]).then(function (r) {
      var wb = new r[0].Workbook();
      return wb.xlsx.load(r[1]).catch(function () { throw new Error('Không đọc được file Excel này. File có thể bị hỏng hoặc đặt mật khẩu.'); }).then(function () {
        var ws = wb.worksheets.filter(function (s) { return s.state === 'visible' && s.actualRowCount; })[0], kq = [];
        if (!ws) throw new Error('File Excel không có dữ liệu.');
        for (var i = 1; i <= Math.min(ws.rowCount, 5000); i++) {
          var hang = [], r = ws.getRow(i);
          for (var j = 1; j <= Math.min(ws.columnCount, 40); j++) hang.push(chu(r.getCell(j)));
          kq.push(hang);
        }
        return kq;
      });
    });
  }

  function taiVe(wb, ten) {
    return wb.xlsx.writeBuffer().then(function (b) {
      var u = URL.createObjectURL(new Blob([b], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      var a = Chung.h('a', { href: u, download: ten });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
    });
  }

  function trang(wb, ten, tieuDe, cot, hang, opt) {
    opt = opt || {};
    var ws = wb.addWorksheet(ten, { views: [{ state: 'frozen', ySplit: 2, xSplit: opt.coDinh || 0 }], pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '2:2' } });
    ws.addRow([tieuDe]).font = { bold: true, size: 14 };
    var d = ws.addRow(cot.map(function (c) { return c[0]; }));
    d.eachCell(function (c) { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF161513' } }; });
    d.alignment = { wrapText: true, vertical: 'middle' };
    hang.forEach(function (r) { ws.addRow(r).alignment = { wrapText: true, vertical: 'top' }; });
    cot.forEach(function (c, i) { ws.getColumn(i + 1).width = c[1]; if (c[2]) ws.getColumn(i + 1).numFmt = c[2]; });
    return ws;
  }

  function tyLe(a, b) { return b ? a / b : ''; }
  function buoiDaDu(p, hop) {
    return hop.filter(function (x, i) { return p.o[i] && p.o[i] !== 'V'; }).map(function (x) { return Chung.ngayVN(x.ngay) + ' ' + x.ten; });
  }

  function xuatBaoCao(bc) {
    return thuVien().then(function (X) {
      var wb = new X.Workbook(), khoang = ' từ ' + Chung.ngayVN(bc.tu) + ' đến ' + Chung.ngayVN(bc.den);
      trang(wb, 'Theo cuộc họp', 'Báo cáo theo cuộc họp' + khoang,
        [['STT', 6], ['Ngày', 13], ['Giờ', 8], ['Cuộc họp', 40], ['Địa điểm', 28], ['Phải dự', 10], ['Có mặt', 10], ['Vắng', 10], ['Tỷ lệ', 10, '0%']],
        bc.hop.map(function (x, i) { return [i + 1, Chung.ngayVN(x.ngay), x.gio, x.ten, x.diaDiem, x.phaiDu, x.coMat, x.phaiDu - x.coMat, tyLe(x.coMat, x.phaiDu)]; }));
      trang(wb, 'Theo đảng viên', 'Báo cáo theo đảng viên' + khoang,
        [['STT', 6], ['Họ tên', 28], ['Năm sinh', 10], ['Tổ', 10], ['Phải dự', 10], ['Có mặt', 10], ['Vắng', 10], ['Tỷ lệ', 10, '0%'], ['Các buổi đã dự', 60]],
        bc.nguoi.map(function (p, i) { return [i + 1, p.ten, p.namSinh, p.to, p.phaiDu, p.coMat, p.phaiDu - p.coMat, tyLe(p.coMat, p.phaiDu), buoiDaDu(p, bc.hop).join('\n')]; }));
      trang(wb, 'Bảng tổng hợp', 'Giờ có mặt của từng người' + khoang + ' ("–": không thuộc diện dự buổi đó)',
        [['STT', 6], ['Họ tên', 28], ['Năm sinh', 10]].concat(bc.hop.map(function (x) { return [Chung.ngayVN(x.ngay) + ' ' + x.gio + '\n' + x.ten, 18]; })),
        bc.nguoi.map(function (p, i) { return [i + 1, p.ten, p.namSinh].concat(p.o.map(function (o) { return o === 'V' ? 'Vắng' : o || '–'; })); }), { coDinh: 3 });
      return taiVe(wb, 'diem-danh_' + bc.tu + '_' + bc.den + '.xlsx');
    });
  }

  function fileMau() {
    return thuVien().then(function (X) {
      var wb = new X.Workbook(), ws = wb.addWorksheet('Danh sách');
      ws.addRow(['Họ tên', 'Năm sinh', 'Tổ']).font = { bold: true };
      ws.addRow(['Nguyễn Văn Mẫu', 1955, '1']);
      ws.addRow(['Trần Thị Ví Dụ', 1962, '2']);
      [30, 12, 12].forEach(function (w, i) { ws.getColumn(i + 1).width = w; });
      return taiVe(wb, 'danh-sach-mau.xlsx');
    });
  }

  window.Excel = { docFile: docFile, xuatBaoCao: xuatBaoCao, fileMau: fileMau, buoiDaDu: buoiDaDu };
})();

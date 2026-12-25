(function () {
  // Không chạy khi bị trang khác nhúng vào khung, tránh bị lừa bấm hoặc nhập mật khẩu qua trang giả.
  if (window.top !== window.self) {
    document.body.textContent = 'Hãy mở trang điểm danh trực tiếp trong trình duyệt.';
    throw new Error('Trang bị nhúng vào trang khác');
  }

  function maNgauNhien() {
    var a = new Uint8Array(16); crypto.getRandomValues(a);
    return Array.from(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }

  function loi(ma, chu) { var e = new Error(chu); e.ma = ma; return e; }
  function doi(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function goiMotLan(noiDung) {
    if (window.DungThu) return doi(150).then(function () { // bản dùng thử: không có yêu cầu mạng nào
      var o = window.DungThu.goi(noiDung);
      if (o.ok) return o.duLieu;
      throw loi(o.ma, o.loi);
    });
    if (!window.DIA_CHI_API) return Promise.reject(loi('CHUA_CAI', 'Trang chưa được nối với nơi lưu dữ liệu. Hãy điền địa chỉ API vào tệp config.js.'));
    var huy = window.AbortController ? new AbortController() : null;
    var hen = huy && setTimeout(function () { huy.abort(); }, 35000);
    // text/plain để trình duyệt không gửi yêu cầu dò trước, thứ mà Apps Script không trả lời.
    return fetch(window.DIA_CHI_API, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: noiDung,
      credentials: 'omit', redirect: 'follow', signal: huy ? huy.signal : undefined,
    }).then(function (r) { return r.text(); }).then(function (t) {
      clearTimeout(hen);
      var o; try { o = JSON.parse(t); } catch (e) { throw loi('MANG', ''); }
      if (o.ok) return o.duLieu;
      throw loi(o.ma, o.loi);
    }).catch(function (e) {
      clearTimeout(hen);
      throw e.ma ? e : loi('MANG', '');
    });
  }

  /** Thử tối đa 3 lần khi mạng lỗi. maYC giữ nguyên nên máy chủ không ghi hai lần. */
  function goi(lenh, d) {
    var noiDung = JSON.stringify(Object.assign({ lenh: lenh, maYC: maNgauNhien() }, d));
    function thu(lan) {
      return goiMotLan(noiDung).catch(function (e) {
        if ((e.ma === 'MANG' || e.ma === 'LOI_MAY_CHU') && lan < 3) return doi(lan * 1200 + Math.random() * 800).then(function () { return thu(lan + 1); });
        if (e.ma === 'MANG') throw loi('MANG', 'Không kết nối được. Hãy kiểm tra mạng rồi thử lại.');
        throw e;
      });
    }
    return thu(1);
  }

  /** Tạo phần tử. Chữ luôn đi qua textContent nên tên người không thể thành mã. */
  function h(the, thuoc) {
    var p = document.createElement(the);
    Object.keys(thuoc || {}).forEach(function (k) {
      var v = thuoc[k];
      if (v == null || v === false) return;
      if (k.slice(0, 2) === 'on') p.addEventListener(k.slice(2), v);
      else if (k === 'value') p.value = v;
      else p.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) them(p, arguments[i]);
    return p;
  }
  function them(p, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { them(p, x); });
    else p.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function thay(p) { p.textContent = ''; for (var i = 1; i < arguments.length; i++) them(p, arguments[i]); }

  var THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  function ngayVN(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; }
  function thu(s) { return THU[new Date(s + 'T00:00:00Z').getUTCDay()]; }
  function ngayDu(s) { return thu(s) + ', ' + ngayVN(s); }

  function tenDam(ten) {
    var t = DanhSach.tenGoi(ten);
    return [ten.slice(0, ten.length - t.length), h('b', null, t)];
  }

  window.Chung = { goi: goi, h: h, thay: thay, ngayVN: ngayVN, ngayDu: ngayDu, thu: thu, tenDam: tenDam };
})();

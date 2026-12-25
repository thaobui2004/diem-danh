// Chạy trọn luồng trong trình duyệt: node tests/trinh-duyet.js [thư mục lưu ảnh]
const { chromium } = require('playwright'); const assert = require('node:assert/strict'); const fs = require('fs'); const os = require('os'); const path = require('path');
const { chay } = require('./may-chu-thu');
const ANH = process.argv[2]; const TAM = fs.mkdtempSync(path.join(os.tmpdir(), 'dd-'));
let hong; (async () => {
  const g = await chay(0), U = 'http://127.0.0.1:' + g.cong; const mayChu = new Set();
  // Cố định giờ thử lúc 18:50 hôm nay
  const nay = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
  g.lech.ms = Date.parse(nay + 'T18:50:00+07:00') - Date.now();
  const b = await chromium.launch(); const loi = []; const cac = [];
  const mo = async o => { const c = await b.newContext(Object.assign({ locale: 'vi-VN', deviceScaleFactor: 2, acceptDownloads: true }, o)); const p = await c.newPage(); p.setDefaultTimeout(12000); cac.push(p); c.on('request', r => { const u = new URL(r.url()); if (/^http/.test(u.protocol)) mayChu.add(u.hostname); }); p.on('pageerror', e => loi.push('' + e)); p.on('console', m => { if (/Content Security|Refused/.test(m.text())) loi.push(m.text()); }); return p; };
  const chup = async (p, t, o) => { if (ANH) await p.screenshot(Object.assign({ path: path.join(ANH, t + '.png') }, o)); };
  const tran = async p => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'trang bị tràn ngang');
  const Q = await mo({ viewport: { width: 1280, height: 800 } });
  await Q.goto(U + '/quan-ly.html'); await Q.waitForSelector('.nut-khach'); assert.equal(new URL(Q.url()).pathname, '/'); await chup(Q, '01-dang-nhap');
  await Q.fill('input[type=password]', 'sai mat khau'); await Q.click('text="Đăng nhập"'); await Q.waitForSelector('text=Mật khẩu chưa đúng');
  await Q.fill('input[type=password]', 'mat-khau-thu'); await Q.click('text="Đăng nhập"'); await Q.waitForSelector('text=Chưa có cuộc họp nào');

  hong = async () => { for (const [i, p] of cac.entries()) console.log(i, p.url(), (await p.innerText('body')).slice(0, 500)); };
  // Nhập danh sách từ file mẫu tải về rồi từ một file Excel giống thực tế
  await Q.click('nav >> text=Đảng viên'); await Q.click('text=Tải lên danh sách');
  let [t] = await Promise.all([Q.waitForEvent('download'), Q.click('text=Tải file mẫu')]); await t.saveAs(TAM + '/mau.xlsx');
  await Q.addScriptTag({ url: '/assets/vendor/exceljs.min.js' });
  const TEN = ['Nguyễn Văn An', 'Trần Thị Bình', 'Lê Văn Cường', 'Phạm Thị Dung', 'Hoàng Văn Đức', 'Vũ Thị Giang', 'Đặng Văn Hải', 'Bùi Thị Hường', 'Đỗ Văn Khánh', 'Ngô Thị Lan', 'Nguyễn Văn An', 'Dương Thị Ánh'];
  const b64 = await Q.evaluate(async TEN => { const w = new ExcelJS.Workbook(), s = w.addWorksheet('DS'); s.addRow(['DANH SÁCH ĐẢNG VIÊN']); s.mergeCells('A1:D1'); s.addRow([]); s.addRow(['STT', 'Họ và tên', '', 'Ngày sinh', 'Tổ']); s.mergeCells('B3:C3'); TEN.forEach((t, i) => { const k = t.lastIndexOf(' '); s.addRow([i + 1, t.slice(0, k), t.slice(k + 1), new Date(Date.UTC(1950 + i, 4, 19)), i % 3 + 1]); }); s.addRow(['', '', '', 1950, '']); const u = new Uint8Array(await w.xlsx.writeBuffer()); let r = ''; u.forEach(x => { r += String.fromCharCode(x); }); return btoa(r); }, TEN);
  fs.writeFileSync(TAM + '/ds.xlsx', Buffer.from(b64, 'base64'));
  await Q.setInputFiles('input[type=file]', TAM + '/ds.xlsx'); await Q.click('text="Xem trước"');
  await Q.waitForSelector('text=12 người mới'); await Q.waitForSelector('text=1 dòng lỗi'); await Q.waitForSelector('text=Dòng 16'); await chup(Q, '02-xem-truoc');
  g.matMang = 1; // máy chủ ghi xong nhưng mất trả lời: không được nhập hai lần
  await Q.click('text="Lưu danh sách"'); await Q.waitForSelector('text=Đang tham gia (12)', { state: 'attached' }); await tran(Q); await chup(Q, '03-dang-vien');
  await Q.click('text=Thêm một người'); await Q.fill('dialog input >> nth=0', 'Mai <img src=x onerror=alert(1)> Phúc'); await Q.click('dialog >> text="Thêm"'); await Q.waitForSelector('text=Đang tham gia (13)', { state: 'attached' });
  assert.equal(await Q.locator('main img').count(), 0);

  // Tạo họp hằng tuần
  await Q.click('nav >> text=Cuộc họp'); await Q.click('main >> text="Tạo cuộc họp"'); await Q.fill('dialog input[type=date]', nay); await Q.fill('dialog input >> nth=3', 'Nhà văn hóa khu phố 3'); await Q.check('dialog input[type=checkbox]'); await chup(Q, '04-tao-hop');
  await Q.click('dialog .cuoi >> text="Tạo cuộc họp"'); await Q.waitForSelector('text=trên 13 đảng viên'); await tran(Q);
  await Q.click('text=Chiếu mã QR'); await chup(Q, '05-chieu-qr');
  const maQR = g.goi('dsHop', { phien: await Q.evaluate(() => sessionStorage.phien) }).duLieu.hop.find(x => x.ngay === nay).maQR;
  // Đọc thử mã QR trên màn hình chiếu nếu máy có zbarimg hoặc OpenCV: làm ngoài tệp này
  await Q.emulateMedia({ media: 'print' }); if (ANH) { await Q.evaluate(() => { window.print = () => {}; }); await Q.evaluate(() => [...document.querySelectorAll('button')].find(x => x.textContent === 'In mã QR').click()); await Q.pdf({ path: ANH + '/in-qr.pdf', preferCSSPageSize: true }); } await Q.emulateMedia({ media: null });

  // Đảng viên điểm danh bằng điện thoại
  const D = await mo({ viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true });
  await D.goto(U + '/?m=' + maQR); await D.waitForSelector('text=Đồng chí tên là gì?'); assert.equal(new URL(D.url()).pathname, '/diem-danh.html'); await tran(D); await chup(D, '06-chon-ten');
  assert.equal(await D.locator('.so-ten li').count(), 13);
  assert.deepEqual(await D.locator('.so-ten li:has-text("Nguyễn Văn An") .phu').allTextContents(), ['1950', '1960']);
  await D.fill('#tim', 'huong'); assert.equal(await D.locator('.so-ten li').count(), 1);
  await D.click('text=Bùi Thị'); await chup(D, '07-xac-nhan'); await tran(D);
  g.matMang = 9; await D.click('text="Tôi có mặt"'); await D.waitForSelector('text=Chưa điểm danh được', { timeout: 20000 }); await chup(D, '08-mat-mang'); assert.equal(await D.locator('.tich').count(), 0);
  g.matMang = 0; await D.click('text="Thử lại"'); await D.waitForSelector('.tich'); await D.waitForTimeout(600); await tran(D); await chup(D, '09-xong');
  await D.click('text=Điểm danh cho người khác'); await D.click('text=Hoàng Văn'); await D.click('text="Có mặt"'); await D.waitForSelector('.tich'); await D.waitForTimeout(600); await tran(D); await chup(D, '27-da-diem-danh'); await D.click('text="Thoát"'); await D.waitForSelector('text=Cảm ơn đồng chí'); await tran(D); await chup(D, '28-thoat'); assert.equal(await D.locator('button').count(), 0); await D.reload(); await D.waitForSelector('.xac-nhan');
  await D.reload(); await D.waitForSelector('text=Đồng chí là'); assert.match(await D.textContent('.xac-nhan'), /Bùi Thị Hường/); // nhớ tên mình, không nhớ người điểm danh hộ
  await D.click('text="Tôi có mặt"'); await D.waitForSelector('text=lúc 18:50');

  // Màn hình chiếu tự cập nhật, đánh dấu hộ
  await Q.waitForFunction(() => document.querySelector('#chieu-qr .dem b').textContent === '2', null, { timeout: 15000 });
  await Q.keyboard.press('Escape'); await Q.click('[aria-label="Đánh dấu có mặt: Ngô Thị Lan"]'); await Q.waitForSelector('[aria-label="Bỏ đánh dấu Ngô Thị Lan"]'); await Q.evaluate(() => scrollTo(0, 0)); await tran(Q); await chup(Q, '10-chi-tiet');
  await Q.click('main >> text="Kết thúc"'); await Q.click('dialog >> text="Kết thúc"'); await Q.waitForSelector('text=Đã kết thúc điểm danh. Vẫn');
  await D.reload(); await D.waitForSelector('text=Đã hết giờ điểm danh'); await chup(D, '11-het-gio');

  await D.goto(U + '/diem-danh.html'); await D.waitForSelector('.nut-khach'); assert.equal(new URL(D.url()).pathname, '/'); await tran(D);

  // Ngừng tham gia
  await Q.click('nav >> text=Đảng viên'); await Q.click('li:has-text("Phạm Thị Dung") >> text=Ngừng tham gia'); await Q.click('dialog button:has-text("Ngừng tham gia")'); await Q.waitForSelector('text=Đã ngừng (1)', { state: 'attached' });
  await Q.selectOption('select', 'ngung'); await Q.click('text=Khôi phục'); await Q.click('dialog button:has-text("Khôi phục")'); await Q.waitForSelector('text=Đã ngừng (0)', { state: 'attached' });

  // Báo cáo: kết thúc trước giờ họp vẫn tính vì đã kết thúc
  await Q.click('nav >> text=Báo cáo'); await Q.waitForSelector('text=23%'); await Q.click('summary:has-text("Bùi Thị Hường")'); await tran(Q); await Q.evaluate(() => scrollTo(0, 0)); await chup(Q, '12-bao-cao', { fullPage: true });
  [t] = await Promise.all([Q.waitForEvent('download'), Q.click('text=Tải báo cáo Excel')]); await t.saveAs((ANH || TAM) + '/bao-cao.xlsx');
  await Q.click('nav >> text=Cuộc họp'); await Q.waitForSelector('text=Sắp tới'); await chup(Q, '13-cuoc-hop');

  // Màn hình quản lý trên điện thoại, rồi hết phiên
  const M = await mo({ viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true }); await M.goto(U + '/'); await M.fill('input[type=password]', 'mat-khau-thu'); await M.click('text="Đăng nhập"'); await M.waitForSelector('text=Sắp tới'); await tran(M); await chup(M, '14-dt-cuoc-hop'); await M.click('a[href^="#hop/"] >> nth=-1'); await M.waitForSelector('text=trên 13'); await tran(M); await chup(M, '17-dt-chi-tiet');
  await M.click('nav >> text=Đảng viên'); await M.waitForSelector('.dv'); await tran(M); await chup(M, '15-dt-dang-vien'); await M.click('nav >> text=Báo cáo'); await M.waitForSelector('table'); await tran(M);
  g.ctx.datMatKhau_('mat-khau-thu'); await M.click('nav >> text=Cuộc họp'); await M.waitForSelector('text=Phiên đăng nhập đã hết'); await M.fill('input[type=password]', 'mat-khau-thu'); await M.click('text="Đăng nhập"'); await M.waitForSelector('text=Sắp tới');
  assert.deepEqual(loi, []);
  // Bảo mật: chỉ nói chuyện với đúng một nơi, không gửi được dữ liệu đi nơi khác, không chạy khi bị nhúng
  assert.deepEqual([...mayChu], ['127.0.0.1']);
  for (const trang of ['/', '/diem-danh.html?m=' + maQR]) {
    const X = await mo({}); await X.goto(U + trang);
    assert.equal(await X.evaluate(() => fetch('https://example.com/lay-cap', { method: 'POST', body: 'x', mode: 'no-cors' }).then(() => 'gửi được', () => 'bị chặn')), 'bị chặn');
    assert.equal(await X.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.maLa = 1'; document.body.append(s); return window.maLa || 'bị chặn'; }), 'bị chặn');
  }
  // Khách dùng thử: chỉ gọi máy chủ dùng thử; điện thoại (máy khác hẳn) quét mã thì máy tính thấy ngay
  const theoDoi = p => p.context().on('request', r => { if (/\/api$/.test(r.url()) && r.frame().url().includes('dung-thu')) gui++; }); let gui = 0;
  const truoc = JSON.stringify(Object.values(g.trang).map(t => t.o));
  const G = await mo({ viewport: { width: 1280, height: 800 } }); theoDoi(G);
  await G.goto(U + '/'); await chup(G, '20-dang-nhap'); await G.click('text=Dùng thử với tư cách khách'); await G.waitForSelector('.dang-mo'); await tran(G); await chup(G, '21-khach');
  await G.click('nav >> text=Đảng viên'); await G.click('text=Thêm một người'); await G.fill('dialog input >> nth=0', 'Khách Mới Thêm'); await G.click('dialog .cuoi >> text="Thêm"'); await G.waitForSelector('text=Đang tham gia (19)', { state: 'attached' });
  await G.click('nav >> text=Cuộc họp'); await G.click('text=Mở điểm danh'); await G.waitForSelector('text=trên 19'); await G.click('text=Chiếu mã QR'); await chup(G, '22-khach-qr');
  const so = n => G.waitForFunction(n => document.querySelector('.toi .dem b').textContent === n, String(n)); await so(8);
  const lk = await G.getAttribute('#chieu-qr a', 'href');
  const dienThoai = async ten => { const p = await mo({ viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true }); theoDoi(p); await p.goto(lk); await p.waitForSelector('.so-ten li'); await tran(p); await chup(p, '23-khach-dang-vien'); await p.click('text=' + ten); await p.click('text="Tôi có mặt"'); await p.waitForSelector('.tich'); await p.context().close(); };
  await Promise.all([dienThoai('Bùi Thị'), dienThoai('Khách Mới')]); await so(10); assert.equal(await G.textContent('#chieu-qr .dem b'), '10'); // hai người bấm cùng lúc
  await G.keyboard.press('Escape'); assert.equal(await G.textContent('.toi dd'), '9'); await chup(G, '26-hai-may');
  const dong = await G.evaluate(() => [...document.querySelectorAll('main ul li')].filter(l => /Khách Mới Thêm|Bùi Thị/.test(l.textContent)).map(l => l.textContent)); assert.equal(dong.length, 2); assert.ok(dong.every(x => /\d\d:\d\d/.test(x)), dong.join());
  await G.reload(); await so(10);
  await G.click('nav >> text=Báo cáo'); await G.waitForSelector('table'); await Promise.all([G.waitForEvent('download'), G.click('text=Tải báo cáo Excel')]);
  await G.click('text=Làm lại từ đầu'); await G.waitForSelector('.dang-mo'); await G.click('nav >> text=Đảng viên'); await G.waitForSelector('text=Đang tham gia (18)', { state: 'attached' });
  Object.keys(g.thu.cache).forEach(k => delete g.thu.cache[k]); await G.click('nav >> text=Cuộc họp'); await G.waitForSelector('.dang-mo'); // phòng hết hạn: tự mở phòng mới
  await G.click('text=Thoát dùng thử'); await G.waitForSelector('input[type=password]');
  const Đ = await mo({ viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true }); theoDoi(Đ); await Đ.goto(lk); await Đ.waitForSelector('text=Mã QR không còn dùng được');
  await Đ.goto(U + '/dung-thu.html'); await Đ.waitForSelector('.dang-mo'); await tran(Đ); await chup(Đ, '24-khach-dt'); await Đ.goto(U + '/'); await Đ.waitForSelector('.nut-khach'); await tran(Đ); await chup(Đ, '25-dang-nhap-dt');
  assert.equal(gui, 0); assert.equal(JSON.stringify(Object.values(g.trang).map(t => t.o)), truoc); assert.deepEqual([...mayChu], ['127.0.0.1']); assert.deepEqual(loi.filter(x => !/Refused|Content Security/.test(x)), []);
  const K = await b.newPage(); await K.route('**/trang-gia', r => r.fulfill({ contentType: 'text/html', body: '<iframe src="' + U + '/"></iframe>' })); await K.goto(U + '/trang-gia');
  await K.frameLocator('iframe').locator('text=Hãy mở trang điểm danh trực tiếp').waitFor(); assert.equal(await K.frameLocator('iframe').locator('input').count(), 0); await b.close(); g.tat(); console.log('Trình duyệt: đạt tất cả');
})().catch(async e => { console.error(e.message); if (hong) await hong().catch(() => {}); process.exit(1); });

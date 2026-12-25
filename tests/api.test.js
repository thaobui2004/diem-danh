const test = require('node:test');
const assert = require('node:assert/strict');
const { taoGoogle } = require('./gia-lap-google');

function moi() {
  const g = taoGoogle();
  g.ctx.datMatKhau_('mat-khau-thu');
  const dn = () => g.goi('dangNhap', { matKhau: 'mat-khau-thu' }).duLieu.phien;
  const phien = dn(); let hienTai = phien;
  const ql = (lenh, d) => { let r = g.goi(lenh, Object.assign({ phien: hienTai }, d)); if (r.ma === 'HET_PHIEN') { hienTai = dn(); r = g.goi(lenh, Object.assign({ phien: hienTai }, d)); } assert.ok(r.ok, lenh + ': ' + r.loi); return r.duLieu; };
  const luc = s => { g.dongHo.bayGio = Date.parse(s.replace(' ', 'T') + ':00+07:00'); };
  const nhap = (tens, tuNgay = '2026-12-01') => ql('nhapDangVien', { tuNgay, hang: tens.map(t => (typeof t === 'string' ? { ten: t } : t)) });
  const id = ten => ql('dsDangVien').ds.find(x => x.ten === ten).id;
  const hop = (o = {}) => { const { id } = ql('taoHop', Object.assign({ ten: 'Họp khu phố', ngay: '2026-12-26', gio: '19:00', diaDiem: '', lap: false }, o)); return ql('dsHop').hop.find(h => h.id === id); };
  return Object.assign(g, { phien, ql, luc, nhap, id, hop });
}

test('điểm danh bằng QR, lần hai không tạo bản ghi trùng', () => {
  const g = moi(); g.nhap(['Nguyễn Văn An', 'Trần Thị Bình']); const h = g.hop();
  const tt = g.goi('thongTinHop', { maQR: h.maQR }).duLieu;
  assert.equal(tt.trangThai, 'dangMo');
  assert.deepEqual(tt.danhSach.map(x => x.ten).sort(), ['Nguyễn Văn An', 'Trần Thị Bình']);
  assert.deepEqual(Object.keys(tt.danhSach[0]).sort(), ['id', 'phu', 'ten']);
  const a = tt.danhSach[0].id;
  g.luc('2026-12-26 19:05');
  assert.deepEqual(g.goi('diemDanh', { maQR: h.maQR, id: a }).duLieu, { ten: tt.danhSach[0].ten, gio: '19:05', daCo: false });
  g.luc('2026-12-26 19:20');
  assert.deepEqual(g.goi('diemDanh', { maQR: h.maQR, id: a }).duLieu, { ten: tt.danhSach[0].ten, gio: '19:05', daCo: true });
  assert.equal(g.ql('chiTietHop', { id: h.id }).coMat, 1);
});

test('khung giờ QR: 30 phút trước đến 4 giờ sau; ngoài giờ không lộ tên', () => {
  const g = moi(); g.nhap(['Nguyễn Văn An']); const a = g.id('Nguyễn Văn An'); const h = g.hop();
  for (const [luc, tt] of [['18:29', 'chuaMo'], ['18:30', 'dangMo'], ['23:00', 'dangMo'], ['23:01', 'daDong']]) {
    g.luc('2026-12-26 ' + luc);
    const r = g.goi('thongTinHop', { maQR: h.maQR }).duLieu;
    assert.equal(r.trangThai, tt, luc);
    if (tt !== 'dangMo') { assert.equal(r.danhSach, undefined); assert.equal(g.goi('diemDanh', { maQR: h.maQR, id: a }).ma, 'NGOAI_GIO'); }
  }
});

test('kết thúc, mở lại, hủy; vẫn sửa điểm danh sau khi kết thúc', () => {
  const g = moi(); g.nhap(['Nguyễn Văn An']); const a = g.id('Nguyễn Văn An'); const h = g.hop();
  g.ql('ketThuc', { id: h.id });
  assert.equal(g.goi('thongTinHop', { maQR: h.maQR }).duLieu.trangThai, 'daDong');
  g.ql('danhDau', { idHop: h.id, id: a, coMat: true }); assert.equal(g.ql('chiTietHop', { id: h.id }).coMat, 1);
  g.ql('danhDau', { idHop: h.id, id: a, coMat: false }); assert.equal(g.ql('chiTietHop', { id: h.id }).coMat, 0);
  g.ql('moLai', { id: h.id }); assert.equal(g.goi('thongTinHop', { maQR: h.maQR }).duLieu.trangThai, 'dangMo');
  g.ql('huyHop', { id: h.id }); assert.equal(g.goi('thongTinHop', { maQR: h.maQR }).duLieu.trangThai, 'daHuy');
  const sau = g.hop({ ngay: '2026-12-30' });
  assert.equal(g.goi('ketThuc', { phien: g.phien, id: sau.id }).ma, 'CHUA_DEN_GIO');
});

test('mọi lệnh quản lý đều cần phiên hợp lệ, phiên hết sau 6 giờ', () => {
  const g = moi();
  for (const l of ['dsHop', 'taoHop', 'suaHop', 'huyHop', 'ketThuc', 'moLai', 'dungChuoi', 'chiTietHop', 'danhDau', 'dsDangVien', 'nhapDangVien', 'suaDangVien', 'ngungThamGia', 'khoiPhuc', 'xoaDangVien', 'baoCao']) {
    assert.equal(g.goi(l, {}).ma, 'HET_PHIEN', l); assert.equal(g.goi(l, { phien: 'bia' }).ma, 'HET_PHIEN', l);
  }
  assert.equal(g.goi('constructor', { phien: g.phien }).ma, 'LENH_SAI');
  assert.equal(g.goi('dsHop', { phien: g.phien }).ok, true);
  g.dongHo.bayGio += 6 * 3600e3 + 1000;
  assert.equal(g.goi('dsHop', { phien: g.phien }).ma, 'HET_PHIEN');
});

test('đăng nhập: khóa tạm sau 10 lần sai; đổi mật khẩu làm hết phiên cũ', () => {
  const g = moi();
  g.ctx.datMatKhau_('mat-khau-moi'); assert.equal(g.goi('dsHop', { phien: g.phien }).ma, 'HET_PHIEN');
  for (let i = 0; i < 10; i++) assert.equal(g.goi('dangNhap', { matKhau: 'sai' }).ma, 'SAI_MAT_KHAU');
  assert.equal(g.goi('dangNhap', { matKhau: 'mat-khau-moi' }).ma, 'TAM_KHOA');
  g.dongHo.bayGio += 11 * 60e3; assert.equal(g.goi('dangNhap', { matKhau: 'mat-khau-moi' }).ok, true);
  assert.throws(() => g.ctx.datMatKhau_('ngan'));
});

test('tài khoản có tên đăng nhập: sai tên hay mật khẩu báo như nhau, khóa riêng từng tên', () => {
  const g = moi(); g.ctx.datTaiKhoan_(' ToTruong3 ', 'mat-khau-moi');
  const dn = (ten, matKhau) => g.goi('dangNhap', { ten, matKhau });
  assert.equal(dn('totruong3', 'mat-khau-moi').ok, true); assert.equal(dn('TOTRUONG3 ', 'mat-khau-moi').ok, true);
  assert.deepEqual(dn('nguoila', 'mat-khau-moi'), dn('totruong3', 'sai')); assert.equal(dn('', 'mat-khau-moi').ma, 'SAI_MAT_KHAU');
  for (let i = 0; i < 12; i++) dn('admin', 'doan' + i);
  assert.equal(dn('admin', 'x').ma, 'TAM_KHOA'); assert.equal(dn('totruong3', 'mat-khau-moi').ok, true);
  assert.throws(() => g.ctx.datTaiKhoan_('abc', 'mat-khau-moi')); assert.throws(() => g.ctx.datTaiKhoan_('hai chu', 'mat-khau-moi'));
});

test('bản dùng thử được sinh từ đúng Code.gs hiện tại', () => {
  const { tao, DICH } = require('./tao-dung-thu'); assert.equal(require('fs').readFileSync(DICH, 'utf8'), tao());
});

test('máy chủ dùng thử: mỗi khách một phòng, điện thoại quét mã thấy đúng phòng', () => {
  const t = taoGoogle('DungThu.gs'); t.dongHo.bayGio = Date.now();
  const A = t.goi('dangNhap').duLieu.phien, B = t.goi('dangNhap').duLieu.phien;
  const hop = p => t.goi('dsHop', { phien: p }).duLieu.hop, ha = hop(A).find(x => x.trangThai === 'dangMo'), hb = hop(B).find(x => x.trangThai === 'dangMo');
  assert.equal(ha.coMat, 8); assert.notEqual(ha.maQR, hb.maQR); assert.ok(hop(A).length > 8);
  assert.equal(t.goi('nhapDangVien', { phien: A, tuNgay: ha.ngay, maYC: 'x1', hang: [{ ten: 'Khách Mới' }] }).duLieu.them, 1);
  assert.equal(t.goi('nhapDangVien', { phien: A, tuNgay: ha.ngay, maYC: 'x1', hang: [{ ten: 'Khách Mới' }] }).duLieu.them, 1); // gửi lại không ghi hai lần
  const ds = t.goi('thongTinHop', { maQR: ha.maQR }).duLieu.danhSach; assert.equal(ds.length, 19); assert.equal(t.goi('thongTinHop', { maQR: hb.maQR }).duLieu.danhSach.length, 18);
  assert.equal(t.goi('diemDanh', { maQR: ha.maQR, id: ds.find(x => x.ten === 'Khách Mới').id }).ok, true); assert.equal(t.goi('diemDanh', { maQR: ha.maQR, id: 'D7' }).ok, true);
  const ct = t.goi('chiTietHop', { phien: A, id: ha.id }).duLieu; assert.equal(ct.coMat, 10); assert.ok(ct.ds.find(x => x.id === 'D7').gio); assert.equal(t.goi('chiTietHop', { phien: B, id: hb.id }).duLieu.coMat, 8);
  // cuộc họp khách tự tạo cũng quét được
  const gio = new Date(Date.now() + 7 * 36e5 - 6e4).toISOString(), moi = t.goi('taoHop', { phien: A, ten: 'Họp thử', ngay: gio.slice(0, 10), gio: gio.slice(11, 16) }).duLieu.id;
  assert.equal(t.goi('thongTinHop', { maQR: hop(A).find(x => x.id === moi).maQR }).duLieu.hop.ten, 'Họp thử');
  assert.equal(new Set(hop(A).map(x => x.id)).size, hop(A).length); assert.equal(new Set(hop(A).map(x => x.maQR)).size, hop(A).length);
  // biết mã QR không đủ để quản lý; phiên bịa bị từ chối
  assert.equal(t.goi('dsHop', { phien: ha.maQR.slice(16) + 'a'.repeat(48) }).ma, 'HET_PHIEN'); assert.equal(t.goi('dsHop', { maQR: ha.maQR }).ma, 'HET_PHIEN');
  assert.equal(t.goi('nhapDangVien', { phien: B, tuNgay: ha.ngay, hang: Array.from({ length: 2500 }, (_, i) => ({ ten: 'Người ' + i })) }).ma, 'DU_LIEU_SAI'); assert.equal(t.goi('dsDangVien', { phien: B }).duLieu.ds.length, 18);
  assert.equal(t.goiTho('hỏng').ok, false); assert.deepEqual(Object.keys(t.trang), []); // không đụng bảng tính nào
  t.dongHo.bayGio += 6.1 * 36e5; assert.equal(t.goi('dsHop', { phien: A }).ma, 'HET_PHIEN'); assert.equal(t.goi('thongTinHop', { maQR: ha.maQR }).ma, 'KHONG_THAY_HOP');
});

test('máy chủ dùng thử không nhắc tới dịch vụ cần xin quyền', () => {
  assert.doesNotMatch(require('fs').readFileSync(require('./tao-dung-thu').DICH, 'utf8'), /SpreadsheetApp|UrlFetchApp|DriveApp|OnlyCurrentDoc|onOpen/);
});

test('họp hằng tuần: sinh 8 tuần, buổi hủy hoặc dời không sinh lại, dừng chuỗi giữ buổi đã qua', () => {
  const g = moi(); g.nhap(['Nguyễn Văn An']);
  const dau = g.hop({ lap: true }); const ds = () => g.ql('dsHop').hop.filter(h => h.chuoi).map(h => h.ngay).sort();
  assert.equal(ds().length, 9); assert.equal(ds()[1], '2027-01-02'); assert.equal(ds()[8], '2027-02-20');
  assert.equal(new Set(g.ql('dsHop').hop.map(h => h.maQR)).size, 9);
  const hai = g.ql('dsHop').hop.find(h => h.ngay === '2027-01-02');
  g.ql('suaHop', { id: hai.id, ten: hai.ten, ngay: '2027-01-03', gio: '08:00', diaDiem: 'Nhà văn hóa' });
  g.luc('2027-01-04 09:00'); assert.equal(ds().length, 10); assert.ok(!ds().includes('2027-01-02'));
  g.ql('dungChuoi', { id: dau.chuoi }); assert.deepEqual(ds(), ['2026-12-26', '2027-01-03']);
  g.luc('2027-02-01 09:00'); assert.equal(ds().length, 2);
});

test('ngừng tham gia và khôi phục giữ đúng lịch sử', () => {
  const g = moi(); g.nhap(['Nguyễn Văn An', 'Trần Thị Bình']); const a = g.id('Nguyễn Văn An');
  const h1 = g.hop(); g.goi('diemDanh', { maQR: h1.maQR, id: a });
  const h2 = g.hop({ ngay: '2027-01-02' }); const h3 = g.hop({ ngay: '2027-01-09' });
  g.luc('2026-12-28 08:00'); g.ql('ngungThamGia', { id: a, tuNgay: '2026-12-28' });
  assert.equal(g.ql('dsDangVien').ds.find(x => x.id === a).trangThai, 'ngung');
  g.luc('2027-01-02 19:00'); assert.deepEqual(g.goi('thongTinHop', { maQR: h2.maQR }).duLieu.danhSach.map(x => x.ten), ['Trần Thị Bình']);
  assert.equal(g.goi('diemDanh', { maQR: h2.maQR, id: a }).ma, 'KHONG_CO_TEN');
  g.luc('2027-01-05 08:00'); g.ql('khoiPhuc', { id: a, tuNgay: '2027-01-05' });
  g.luc('2027-01-09 20:00'); g.goi('diemDanh', { maQR: h3.maQR, id: a });
  const bc = g.ql('baoCao', { tu: '2026-12-01', den: '2027-01-31' }); const p = bc.nguoi.find(x => x.id === a);
  assert.deepEqual(p.o, ['18:45', '', '20:00']); assert.equal(p.phaiDu, 2); assert.equal(p.coMat, 2);
  assert.deepEqual(bc.hop.map(h => [h.phaiDu, h.coMat]), [[2, 1], [1, 0], [2, 1]]);
});

test('báo cáo bỏ buổi hủy, chưa diễn ra, ngoài khoảng; người mới không bị tính vắng buổi cũ', () => {
  const g = moi(); g.nhap(['Nguyễn Văn An']);
  g.hop(); const huy = g.hop({ ten: 'Hủy' }); g.ql('huyHop', { id: huy.id }); g.hop({ ngay: '2027-01-20' }); g.hop({ ten: 'Cũ', ngay: '2026-11-01' });
  g.luc('2026-12-27 08:00'); g.nhap(['Lê Văn Cường'], '2026-12-27');
  const bc = g.ql('baoCao', { tu: '2026-12-01', den: '2027-12-31' });
  assert.deepEqual(bc.hop.map(h => h.ten), ['Họp khu phố']);
  assert.deepEqual(bc.nguoi.map(x => [x.ten, x.phaiDu, x.coMat, x.o]), [['Nguyễn Văn An', 1, 0, ['V']], ['Lê Văn Cường', 0, 0, ['']]]);
});

test('nhập lại danh sách bỏ qua người đã có; trùng tên hiện năm sinh', () => {
  const g = moi();
  assert.deepEqual(g.nhap([{ ten: '  nguyễn  văn an ', namSinh: '1955' }, { ten: 'Nguyễn Văn An', namSinh: '1962' }]), { them: 2, boQua: 0 });
  assert.deepEqual(g.nhap([{ ten: 'Nguyễn Văn An'.normalize('NFD'), namSinh: '1962' }, { ten: 'Đỗ Thị Dung' }]), { them: 1, boQua: 1 });
  assert.deepEqual(g.nhap([{ ten: 'Nguyễn Văn An', namSinh: '1962', nguoiKhac: true }]), { them: 1, boQua: 0 });
  const h = g.hop(); const ds = g.goi('thongTinHop', { maQR: h.maQR }).duLieu.danhSach;
  assert.deepEqual(ds.map(x => x.phu), ['1955', '1962', '', '1962']);
});

test('gửi lại cùng mã yêu cầu không làm hai lần', () => {
  const g = moi(); const d = { maYC: 'x1', ten: 'A', ngay: '2026-12-26', gio: '19:00', lap: false };
  assert.deepEqual(g.ql('taoHop', d), g.ql('taoHop', d)); assert.equal(g.ql('dsHop').hop.length, 1);
});

test('vượt 1000 dòng, công thức và ngày giờ trong Sheets', () => {
  const g = moi();
  g.nhap(Array.from({ length: 1200 }, (_, i) => ({ ten: 'Người ' + String.fromCharCode(65 + i % 26) + 'x'.repeat(1 + i / 26 | 0) })));
  assert.equal(g.ql('dsDangVien').ds.length, 1200);
  g.hop({ ten: '=IMPORTXML("x")' }); const h = g.ql('dsHop').hop[0];
  assert.equal(h.ten, 'IMPORTXML("x")'); assert.equal(h.ngay, '2026-12-26'); assert.equal(h.gio, '19:00');
});

test('dữ liệu sai bị từ chối, khóa luôn được nhả', () => {
  const g = moi();
  for (const o of [{ ten: '' }, { ngay: '2026-02-30' }, { gio: '25:00' }, { ngay: '2026-12-01', lap: true }])
    assert.equal(g.goi('taoHop', Object.assign({ phien: g.phien, ten: 'A', ngay: '2026-12-26', gio: '19:00' }, o)).ma, 'DU_LIEU_SAI');
  assert.equal(g.khoa.dangGiu, false);
  assert.equal(g.goi('nhapDangVien', { phien: g.phien, tuNgay: '2026-12-01', hang: [{ ten: 'A B', namSinh: '55' }] }).ma, 'DU_LIEU_SAI');
  assert.equal(g.goi('thongTinHop', { maQR: 'bia' }).ma, 'KHONG_THAY_HOP');
  assert.equal(g.goi('thongTinHop', {}).ma, 'KHONG_THAY_HOP');
  assert.equal(g.goiTho('không phải json').ma, 'DU_LIEU_SAI');
});

test('sửa và xóa đảng viên nhập nhầm; không xóa người đã có điểm danh', () => {
  const g = moi(); g.nhap(['Nguyễn Văn An', 'Trần Thị Bình']); const a = g.id('Nguyễn Văn An'), b = g.id('Trần Thị Bình');
  const h = g.hop(); g.goi('diemDanh', { maQR: h.maQR, id: a });
  assert.equal(g.goi('xoaDangVien', { phien: g.phien, id: a }).ma, 'DA_CO_DIEM_DANH');
  g.ql('xoaDangVien', { id: b });
  g.ql('suaDangVien', { id: a, ten: 'Nguyễn Văn Ân', namSinh: '1950', to: '3', tuNgay: '2026-12-10' });
  const ds = g.ql('dsDangVien').ds; assert.equal(ds.length, 1);
  assert.deepEqual([ds[0].ten, ds[0].namSinh, ds[0].to, ds[0].tuNgay, ds[0].soBuoi], ['Nguyễn Văn Ân', '1950', '3', '2026-12-10', 1]);
});

test('trang nạp đúng phiên bản mới nhất của từng tệp', () => {
  const { TRANG, danh } = require('./danh-phien-ban'); const fs = require('fs');
  TRANG.forEach(f => assert.equal(fs.readFileSync(f, 'utf8'), danh(fs.readFileSync(f, 'utf8')), f + ': chạy node tests/danh-phien-ban.js'));
});

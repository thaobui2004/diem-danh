const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../assets/danh-sach.js');
const gon = r => r.hang.map(h => [h.ten, h.namSinh, h.to, h.loi || '']);

test('bỏ qua dòng tiêu đề phía trên, nhận tên cột quen thuộc', () => {
  const r = D.docBang([['ĐẢNG BỘ PHƯỜNG X'], ['DANH SÁCH ĐẢNG VIÊN'], [], ['STT', 'Họ và tên', 'Ngày sinh', 'Tổ đảng'], ['1', ' Nguyễn  Văn An', '02/09/1955', '1'], ['2', 'Trần Thị Bình', '1960', ''], ['', '', '', '']]);
  assert.deepEqual(gon(r), [['Nguyễn Văn An', '1955', '1', ''], ['Trần Thị Bình', '1960', '', '']]);
  assert.equal(r.hang[0].dong, 5);
});
test('họ và tên tách hai cột, có hoặc không gộp ô tiêu đề', () => {
  assert.deepEqual(gon(D.docBang([['Họ và tên', 'Họ và tên', 'Năm sinh'], ['Nguyễn Văn', 'An', 1955]])), [['Nguyễn Văn An', '1955', '', '']]);
  assert.deepEqual(gon(D.docBang([['Họ và tên đệm', 'Tên'], ['Nguyễn Văn', 'An']])), [['Nguyễn Văn An', '', '', '']]);
});
test('dòng lỗi được chỉ rõ; không thấy cột họ tên thì báo', () => {
  const r = D.docBang([['Họ tên', 'Năm sinh'], ['', '1955'], ['Lê Văn C', '55'], ['12345', '']]);
  assert.deepEqual(r.hang.map(h => !!h.loi), [true, true, true]);
  assert.throws(() => D.docBang([['a', 'b'], ['c', 'd']]), /Họ tên/);
});
test('CSV: dấu phẩy, chấm phẩy, ngoặc kép, BOM', () => {
  assert.deepEqual(D.docCSV('\ufeffHọ tên;Tổ\r\n"An; ""Ba""";1\r\n'), [['Họ tên', 'Tổ'], ['An; "Ba"', '1']]);
  assert.deepEqual(D.docCSV('Họ tên,Tổ\nAn,1'), [['Họ tên', 'Tổ'], ['An', '1']]);
});
test('phân loại: mới, đã có, cần hỏi', () => {
  const co = [{ ten: 'Nguyễn Văn An', namSinh: '1955' }, { ten: 'Trần Thị Bình', namSinh: '' }];
  const h = (ten, namSinh = '') => ({ ten, namSinh, to: '' });
  const r = D.phanLoai([h('nguyễn văn an', '1955'), h('Nguyễn Văn An', '1960'), h('Nguyễn Văn An'), h('Trần Thị Bình'), h('Lê C'), h('Lê C'), { ten: '', loi: 'x' }], co);
  assert.deepEqual(r.map(x => x.loai), ['daCo', 'moi', 'hoi', 'hoi', 'moi', 'hoi', 'loi']);
});
test('sắp theo tên gọi và tìm không dấu', () => {
  assert.deepEqual(D.sapTen([{ ten: 'Trần Thị Bình' }, { ten: 'Lê Ánh' }, { ten: 'Đỗ An' }, { ten: 'Bùi An' }]).map(x => x.ten), ['Bùi An', 'Đỗ An', 'Lê Ánh', 'Trần Thị Bình']);
  assert.ok(D.khop('Đỗ Thị Hường', 'do huong')); assert.ok(D.khop('Đỗ Thị Hường', 'hường')); assert.ok(!D.khop('Đỗ Thị Hường', 'an'));
});

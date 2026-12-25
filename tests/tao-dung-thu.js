// Tạo apps-script/DungThu.gs từ Code.gs để máy chủ dùng thử luôn chạy đúng quy tắc của bản thật.
// Chạy lại sau mỗi lần sửa Code.gs: node tests/tao-dung-thu.js, rồi dán bản mới vào dự án Apps Script dùng thử.
const fs = require('fs'); const path = require('path');
const doc = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const DICH = path.join(__dirname, '../apps-script/DungThu.gs');
function tao() {
  const that = doc('../apps-script/Code.gs');
  const dau = that.indexOf('var BANG'), menu = that.indexOf('// ---------- Menu'), cua = that.indexOf('// ---------- Cửa vào');
  if (!(dau >= 0 && dau < menu && menu < cua)) throw new Error('Code.gs đổi bố cục, cần sửa tao-dung-thu.js');
  // Đổi tên dịch vụ bảng tính để Google không xin quyền đọc bảng tính của người cài.
  const than = (that.slice(dau, menu) + that.slice(cua)).replace(/\bSpreadsheetApp\b/g, 'BangTinh');
  return '/**\n * Máy chủ cho bản DÙNG THỬ, chỉ chứa dữ liệu giả. KHÔNG dán vào bảng tính thật.\n * Dán vào một dự án Apps Script mới tạo tại https://script.new. Xem HUONG-DAN-CAI-DAT.md, phần 4.\n * Tệp tự sinh bằng tests/tao-dung-thu.js, đừng sửa trực tiếp.\n */\n\n'
    + doc('phong-dung-thu.gs') + '\n// ---------- Từ đây trở xuống giống hệt Code.gs ----------\n\nfunction apiThat_(BangTinh, PropertiesService, CacheService, LockService, Utilities, ContentService) {\n' + than + '\nreturn doPost;\n}\n';
}
module.exports = { tao, DICH };
if (require.main === module) fs.writeFileSync(DICH, tao());

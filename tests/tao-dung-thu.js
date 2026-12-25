// Tạo assets/dung-thu-api.js từ apps-script/Code.gs để bản dùng thử luôn chạy đúng quy tắc của bản thật.
// Chạy lại sau mỗi lần sửa Code.gs: node tests/tao-dung-thu.js
const fs = require('fs'); const path = require('path');
const DICH = path.join(__dirname, '../assets/dung-thu-api.js');
const DV = 'SpreadsheetApp, PropertiesService, CacheService, LockService, Utilities, ContentService';
const tao = () => '// Tệp tự sinh từ apps-script/Code.gs bằng tests/tao-dung-thu.js. Đừng sửa trực tiếp.\nwindow.taoApiDungThu = function (' + DV + ') {\n'
  + fs.readFileSync(path.join(__dirname, '../apps-script/Code.gs'), 'utf8') + '\nreturn doPost;\n};\n';
module.exports = { tao, DICH };
if (require.main === module) fs.writeFileSync(DICH, tao());

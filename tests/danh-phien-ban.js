// Gắn mã phiên bản (?v=...) vào các tệp mà trang nạp, để điện thoại không dùng lại tệp cũ sau khi cập nhật.
// Chạy sau mỗi lần sửa config.js hoặc assets/: node tests/danh-phien-ban.js
const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const GOC = path.join(__dirname, '..');
const TRANG = fs.readdirSync(GOC).filter(f => f.endsWith('.html')).map(f => path.join(GOC, f));
const danh = html => html.replace(/(src|href)="((?:assets\/[^"?]+|config)\.(?:js|css))(?:\?v=\w+)?"/g, (_, t, f) =>
  t + '="' + f + '?v=' + crypto.createHash('sha256').update(fs.readFileSync(path.join(GOC, f))).digest('hex').slice(0, 10) + '"');
module.exports = { TRANG, danh };
if (require.main === module) TRANG.forEach(f => fs.writeFileSync(f, danh(fs.readFileSync(f, 'utf8'))));

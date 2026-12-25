// Chạy thử trên máy: node tests/may-chu-thu.js rồi mở http://localhost:8080 (mật khẩu: mat-khau-thu)
// Dữ liệu chỉ nằm trong bộ nhớ, toàn tên giả.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { taoGoogle } = require('./gia-lap-google');
const GOC = path.join(__dirname, '..');
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
function chay(cong) {
  const g = taoGoogle(); g.dongHo.bayGio = Date.now(); g.ctx.datMatKhau_('mat-khau-thu');
  const lech = { ms: 0 }; g.ctx.bayGio_ = () => (g.dongHo.bayGio = Date.now() + lech.ms); g.lech = lech;
  const t = g.thu = taoGoogle('DungThu.gs'); // máy chủ dùng thử, tách hẳn khỏi bản thật
  const s = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x');
    if (q.method === 'POST') { let b = ''; q.on('data', c => { b += c; }); q.on('end', () => {
      g.ctx.bayGio_(); t.dongHo.bayGio = Date.now();
      const kq = JSON.stringify((u.pathname === '/api-thu' ? t : g).goiTho(b));
      if (g.matMang > 0) { g.matMang--; return q.socket.destroy(); } // đã ghi nhưng trả lời bị mất
      r.setHeader('Content-Type', 'application/json'); r.end(kq); }); return; }
    if (u.pathname === '/config.js') { r.setHeader('Content-Type', LOAI['.js']); return r.end("window.DIA_CHI_API='/api';window.DIA_CHI_API_THU='/api-thu';"); }
    const f = path.join(GOC, path.normalize(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!f.startsWith(GOC) || !fs.existsSync(f) || !LOAI[path.extname(f)]) { r.statusCode = 404; return r.end(); }
    r.setHeader('Content-Type', LOAI[path.extname(f)]); fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => s.listen(cong, '127.0.0.1', () => ok(Object.assign(g, { tat: () => s.close(), cong: s.address().port }))));
}
module.exports = { chay };
if (require.main === module) chay(8080).then(() => console.log('http://localhost:8080, mật khẩu: mat-khau-thu'));

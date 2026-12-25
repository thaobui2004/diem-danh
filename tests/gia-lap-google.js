// Bản giả lập các dịch vụ Google mà Code.gs dùng, cố tình "khó tính" như Sheets thật:
// tự đổi kiểu ngày/số khi ô không phải dạng văn bản, coi chuỗi bắt đầu bằng "=" là công thức,
// và báo lỗi khi ghi ra ngoài số dòng hiện có.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

class Trang {
  constructor(ten) { this.ten = ten; this.o = []; this.dinhDang = []; this.max = 1000; this.maxCot = 26; }
  getName() { return this.ten; }
  getLastRow() { for (let i = this.o.length; i > 0; i--) if ((this.o[i - 1] || []).some(v => v !== '' && v != null)) return i; return 0; }
  getMaxRows() { return this.max; }
  insertRowsAfter(sau, n) { this.max += n; }
  setFrozenRows() {}
  deleteRow(d) { this.o.splice(d - 1, 1); this.dinhDang.splice(d - 1, 1); this.max--; }
  getRange(d, c, sd = 1, sc = 1) {
    if (d < 1 || c < 1 || sd < 1 || sc < 1 || d + sd - 1 > this.max || c + sc - 1 > this.maxCot) throw new Error('Tọa độ ngoài phạm vi trang tính');
    const t = this;
    return {
      setNumberFormat(f) { for (let i = 0; i < sd; i++) for (let j = 0; j < sc; j++) (t.dinhDang[d - 1 + i] = t.dinhDang[d - 1 + i] || [])[c - 1 + j] = f; return this; },
      setValues(v) {
        if (v.length !== sd || v.some(r => r.length !== sc)) throw new Error('Sai kích thước');
        v.forEach((r, i) => r.forEach((x, j) => {
          const f = (t.dinhDang[d - 1 + i] || [])[c - 1 + j];
          if (typeof x === 'string' && x[0] === '=') x = '#ERROR!';
          else if (f !== '@' && typeof x === 'string' && /^\d{4}-\d\d-\d\d|^\d\d:\d\d$/.test(x)) x = 'BỊ ĐỔI KIỂU';
          (t.o[d - 1 + i] = t.o[d - 1 + i] || [])[c - 1 + j] = x;
        }));
        return this;
      },
      getDisplayValues() { return Array.from({ length: sd }, (_, i) => Array.from({ length: sc }, (_, j) => { const x = (t.o[d - 1 + i] || [])[c - 1 + j]; return x == null ? '' : String(x); })); },
    };
  }
}

function taoGoogle(tep = 'Code.gs') {
  const trang = {}; const thuocTinh = {}; const cache = {};
  const dongHo = { bayGio: Date.parse('2026-12-26T18:45:00+07:00') };
  const bytes = b => Array.from(b, x => (x > 127 ? x - 256 : x));
  const khoa = { dangGiu: false };
  const ctx = {
    console, JSON, Date, Math,
    SpreadsheetApp: {
      getActive: () => ({
        getSheetByName: t => trang[t] || null,
        insertSheet: t => (trang[t] = new Trang(t)),
      }),
      flush() {},
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in thuocTinh ? thuocTinh[k] : null), setProperty: (k, v) => { thuocTinh[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({
      get: k => (cache[k] && cache[k].het > dongHo.bayGio ? cache[k].v : null),
      put: (k, v, s) => { if (s > 21600) throw new Error('quá 6 giờ'); cache[k] = { v: String(v), het: dongHo.bayGio + s * 1000 }; },
      remove: k => { delete cache[k]; },
    }) },
    LockService: { getScriptLock: () => ({
      waitLock() { if (khoa.dangGiu) throw new Error('khóa lồng nhau'); khoa.dangGiu = true; },
      releaseLock() { khoa.dangGiu = false; },
    }) },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      Charset: { UTF_8: 'utf8' },
      computeHmacSha256Signature: (v, k) => bytes(crypto.createHmac('sha256', k).update(v, 'utf8').digest()),
      base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64'),
    },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType: () => ({ getContent: () => t }) }) },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../apps-script', tep), 'utf8'), ctx);
  if (tep === 'Code.gs') ctx.bayGio_ = () => dongHo.bayGio;
  const goiTho = noiDung => JSON.parse(ctx.doPost({ postData: { contents: noiDung } }).getContent());
  return { ctx, trang, cache, dongHo, khoa, goiTho, goi: (lenh, d) => goiTho(JSON.stringify(Object.assign({ lenh }, d))) };
}
module.exports = { taoGoogle };

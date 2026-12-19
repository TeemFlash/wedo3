/* WeDo 3.0 — маленький генератор PDF: каждая страница — одна JPEG-картинка во весь лист.
   Так в PDF точно попадает то же, что видно на экране, вместе с русским текстом и шрифтом. */
var PDF = (function () {
  'use strict';
  function bytes(s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; }
  function b64(d) { var s = atob(d), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function utf16hex(str) {
    var h = 'FEFF';
    for (var i = 0; i < str.length; i++) h += ('000' + str.charCodeAt(i).toString(16).toUpperCase()).slice(-4);
    return '<' + h + '>';
  }
  /* pages: [{ canvas }], widthPt/heightPt — размер листа в пунктах (A4 альбом: 842 × 595) */
  function make(pages, opts) {
    opts = opts || {};
    var Wp = opts.width || 842, Hp = opts.height || 595, q = opts.quality || 0.88;
    var chunks = [], offs = [], len = 0;
    function push(x) { var b = typeof x === 'string' ? bytes(x) : x; chunks.push(b); len += b.length; }
    function obj(n, body) { offs[n] = len; push(n + ' 0 obj\n'); body(); push('\nendobj\n'); }
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    var n = pages.length, kids = [];
    for (var i = 0; i < n; i++) kids.push((4 + i * 3) + ' 0 R');
    obj(1, function () { push('<< /Type /Catalog /Pages 2 0 R >>'); });
    obj(2, function () { push('<< /Type /Pages /Count ' + n + ' /Kids [' + kids.join(' ') + '] >>'); });
    obj(3, function () {
      push('<< /Title ' + utf16hex(opts.title || 'WeDo 3.0') + ' /Creator ' + utf16hex('WeDo 3.0') + ' /Producer (WeDo 3.0) >>');
    });
    pages.forEach(function (p, i) {
      var po = 4 + i * 3, co = po + 1, io = po + 2;
      var cv = p.canvas;
      var jpg = b64(cv.toDataURL('image/jpeg', q).split(',')[1]);
      var content = 'q ' + Wp + ' 0 0 ' + Hp + ' 0 0 cm /Im0 Do Q';
      obj(po, function () {
        push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + Wp + ' ' + Hp + '] /Resources << /XObject << /Im0 ' + io + ' 0 R >> >> /Contents ' + co + ' 0 R >>');
      });
      obj(co, function () { push('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream'); });
      obj(io, function () {
        push('<< /Type /XObject /Subtype /Image /Width ' + cv.width + ' /Height ' + cv.height +
          ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n');
        push(jpg); push('\nendstream');
      });
    });
    var total = 4 + n * 3;
    var xref = len;
    var x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var k = 1; k < total; k++) x += ('0000000000' + offs[k]).slice(-10) + ' 00000 n \n';
    push(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(chunks, { type: 'application/pdf' });
  }
  return { make: make };
})();

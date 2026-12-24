/* WeDo 3.0 — библиотека сложных моделей для генератора инструкций.
   Сами модели лежат в js/lib/*.js. Каждая модель собрана из деталей набора 45300 и проходит KIT.validate: хватает деталей, всё держится,
   шестерёнки сцеплены, подвижная часть ничего не задевает.
   Сетка: x и z — в шипах (1 шип = 20 LDU), h — высота низа детали в пластинах (1 пластина = 8 LDU, кирпич = 3). */
var LIB = (function () {
  'use strict';
  var C = { LIME: 27, GREEN: 10, ORANGE: 191, AZURE: 322, WHITE: 15, BLACK: 0, GREY: 71, DGREY: 72, TAN: 19, RED: 4, YELLOW: 14, GLASS: 43, CLEAR: 47, TGREEN: 34, TRED: 36, TYELLOW: 46 };
  /* «ровный» габарит деталей, у которых что-то выступает за сетку */
  var NOM = {
    '21980': [-20, 0, -20, 20, 56, 100], '44728': [-20, 0, -10, 20, 8, 10], '57909': [-20, 0, -20, 20, 24, 20], '17114': [-20, 0, -20, 20, 24, 20], '92013': [-20, 0, -20, 20, 24, 20],
    '73587': [-10, 0, -10, 10, 8, 10], '18746': [-10, 0, -60, 10, 8, 60], '4727': [-20, 0, -20, 20, 24, 20], '98262': [-20, 0, -20, 20, 24, 20], '32530': [-20, 0, -10, 20, 8, 10],
    '19071c01': [-40, 0, -80, 40, 72, 80],     '61485': [-40, 0, -40, 40, 8, 40], '85984': [-20, -16, -10, 20, 0, 10], '60474': [-40, 0, -40, 40, 8, 40]
  };
  /* куда смотрит главная ось детали: у осей и катушки это локальная X, у шестерёнок, втулок и колёс — Z */
  var DX = { '+x': 'I', '-x': 'Y180', '+z': 'Y90', '-z': 'Y270', '+y': 'Z270', '-y': 'Z90' };
  var DZ = { '+z': 'I', '-z': 'Y180', '+x': 'Y270', '-x': 'Y90', '+y': 'X270', '-y': 'X90' };
  var DY = { '+y': 'I', '-y': 'X180', '+z': 'X270', '-z': 'X90', '+x': 'Z90', '-x': 'Z270' };

  function Builder(title) {
    this.m = { title: title, parts: [], steps: [], swing: [] };
    this.n = 0; this.cur = null; this.subName = null; this.y0 = 0;   /* y0 — поднять всё, что ставится дальше, на столько пластин */
  }
  Builder.prototype = {
    step: function (text, o) { this.cur = { text: text, parts: [] }; if (this.subName) this.cur.sub = this.subName; if (o) for (var k in o) this.cur[k] = o[k]; this.m.steps.push(this.cur); return this; },
    /* отдельный узел: собираем в стороне, потом attach */
    sub: function (name, fn, text, o) { this.subName = name; fn(); this.subName = null; var s = { text: text, attach: name, parts: [] }; if (o) for (var k in o) s[k] = o[k]; this.m.steps.push(s); this.cur = null; return this; },
    put: function (part, color, pos, rot, id, extra) {
      id = id || 'd' + (++this.n);
      pos = [pos[0], pos[1] - this.y0 * 8, pos[2]];
      var q = { id: id, part: part, color: color, pos: pos.map(function (v) { return Math.round(v * 100) / 100; }), rot: rot };
      if (extra) for (var k in extra) q[k] = extra[k];
      if (this.last) { q.g = this.last; this.last = null; }   /* координаты в сетке — из них делаются образцы для Claude */
      if (this.group) q.group = this.group;
      this.m.parts.push(q); this.cur.parts.push(id); return id;
    },
    /* кирпичи и пластины: (x, z) — угол с наименьшими координатами в шипах, h — низ в пластинах */
    b: function (part, color, x, z, h, rot, id) {
      var b = NOM[part] || KIT.G[part].b, R = KIT.parseRot(rot || 'I'), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      [b[0], b[3]].forEach(function (X) { [b[1], b[4]].forEach(function (Y) { [b[2], b[5]].forEach(function (Z) {
        for (var i = 0; i < 3; i++) { var v = R[i * 3] * X + R[i * 3 + 1] * Y + R[i * 3 + 2] * Z; lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }
      }); }); });
      this.last = [x, z, r3(h + this.y0), rot || 'I'];
      return this.put(part, color, [x * 20 - lo[0], -h * 8 - hi[1], z * 20 - lo[2]], rot || 'I', id);
    },
    /* всё, что на осях: (x, z) — центр в шипах, H — высота центра в LDU; dir — куда смотрит ось детали */
    a: function (part, color, x, z, H, dir, id, extra) {
      var t = KIT.CAT[part].t, map = t === 'axle' || t === 'pin' || t === 'reel' || part === '29219' ? DX : part === '32474' || t === 'beam' ? DY : DZ;
      this.last = [x, z, r3(H / 8 + this.y0), dir];
      return this.put(part, color, [x * 20, -H, z * 20], map[dir], id, extra);
    },
    wheel: function (x, z, H, dir, tyre) { this.a('55982', C.WHITE, x, z, H, dir); this.a(tyre || '92402', C.BLACK, x, z, H, dir); },
    belt: function (part, color, a, b) { var id = 'd' + (++this.n); this.m.parts.push({ id: id, part: part, color: color, on: [a, b] }); this.cur.parts.push(id); return id; },
    string: function (path) { var y0 = this.y0, id = 'd' + (++this.n); this.m.parts.push({ id: id, part: '23241', color: C.BLACK, path: path.map(function (p) { return [p[0] * 20, -p[1] - y0 * 8, p[2] * 20]; }) }); this.cur.parts.push(id); return id; },
    cable: function (text, dev, port, via) { var y0 = this.y0; this.m.steps.push({ text: text, cable: dev, port: port, parts: [], via: via && via.map(function (p) { return [p[0] * 20, -p[1] - y0 * 8, p[2] * 20]; }) }); this.cur = null; }
  };
  /* высота отверстия у балки-кирпича, который стоит на пластине h */
  function hole(h) { return h * 8 + 14; }

  var MODELS_ = {}, ORDER = [];
  function def(key, o) { o.key = key; MODELS_[key] = o; ORDER.push(key); }

  function get(key, opts) {
    var d = MODELS_[key]; if (!d) return null;
    var M = new Builder(d.title); d.build(M, opts || {});
    var m = M.m; m.key = key; m.look = d.look; m.how = d.how; m.program = typeof d.program === 'function' ? d.program(opts || {}) : d.program; m.blocks = d.blocks && d.blocks(opts || {});
    return m;
  }
  function r3(v) { return Math.round(v * 1000) / 1000; }

  /* ---------- Язык, на котором Claude описывает модель ----------
     Та же сетка, что и в библиотеке: x, z в шипах, h в пластинах. Кирпичи задаются углом, детали на осях — центром. */
  var ON_AXLE = { axle: 1, pin: 1, gear: 1, worm: 1, bush: 1, rim: 1, tyre: 1, reel: 1, joiner: 1, beam: 1 };
  var FLEX = { belt: 1, string: 1 };
  function onAxle(part) { var c = KIT.CAT[part]; return !!(c && ON_AXLE[c.t]); }
  function toGrid(m) {
    var skip = {}, look = m.look || { lat: 24, lon: 40 };
    var parts = m.parts.filter(function (q) { if (!q.g) skip[q.id] = 1; return !!q.g; }).map(function (q) { return { id: q.id, part: q.part, color: q.color, x: q.g[0], z: q.g[1], h: q.g[2], rot: q.g[3] }; });
    var steps = m.steps.map(function (s) {
      return { text: s.text, parts: (s.parts || []).filter(function (id) { return !skip[id]; }), sub: typeof s.sub === 'string' ? s.sub : '', attach: s.attach || '', cable: s.cable || '', port: s.port || 0, below: !!(s.look && s.look.lat < 0) };
    }).filter(function (s) { return s.parts.length || s.attach || s.cable; });
    return { title: m.title, how: m.how || '', program: m.program || '', blocks: (m.blocks || []).map(function (r) { return r.map(function (b) { var a = typeof b === 'string' ? [b, null] : b; return { block: a[0], value: a[1] == null ? '' : String(a[1]) }; }); }),
      look: { lat: look.lat, lon: look.lon }, swing: (m.swing || []).map(function (w) { return { part: w.part, from: w.from, to: w.to }; }), parts: parts, steps: steps };
  }
  function fromGrid(t) {
    var M = new Builder(String(t.title || 'Модель')), bad = [];
    M.cur = { parts: [] };
    (t.parts || []).forEach(function (q) {
      var c = KIT.CAT[q.part], dir = /^[+-][xyz]$/.test(q.rot);
      if (!c || !KIT.G[q.part] || FLEX[c.t]) { bad.push(q.id + ': детали «' + q.part + '» нет в справочнике.'); return; }
      if (![q.x, q.z, q.h].every(function (v) { return typeof v === 'number' && isFinite(v); })) { bad.push(q.id + ': x, z и h должны быть числами.'); return; }
      if (onAxle(q.part) !== dir) { bad.push(q.id + ' (' + c.d + '): поворот «' + q.rot + '» не подходит. ' + (onAxle(q.part) ? 'Для деталей на осях rot — направление оси: +x, -x, +z, -z, +y или -y.' : 'Для этой детали rot — I, Y90, Y180, Y270 или другой поворот из списка.')); return; }
      if (!dir && !KIT.parseRot(q.rot)) { bad.push(q.id + ': непонятный поворот «' + q.rot + '».'); return; }
      if (dir) M.a(q.part, q.color, q.x, q.z, q.h * 8, q.rot, q.id); else M.b(q.part, q.color, q.x, q.z, q.h, q.rot, q.id);
    });
    var m = M.m, look = t.look && typeof t.look.lat === 'number' && typeof t.look.lon === 'number' ? { lat: t.look.lat, lon: t.look.lon } : { lat: 24, lon: 40 };
    m.look = look; m.how = t.how || ''; m.program = t.program || '';
    m.swing = (t.swing || []).filter(function (w) { return w && w.part; });
    m.steps = (t.steps || []).map(function (s) {
      var o = { text: s.text || '', parts: s.parts || [] };
      if (s.sub) o.sub = s.sub; if (s.attach) o.attach = s.attach;
      if (s.cable) { o.cable = s.cable; o.port = s.port === -1 ? -1 : 1; o.parts = []; }
      if (s.below) o.look = { lat: -24, lon: look.lon };
      return o;
    });
    m.blocks = blocks(t.blocks); m.bad = bad;
    return m;
  }
  /* программа: [{block, value}] → формат W.EXAMPLES; незнакомые блоки пропускаем */
  function blocks(rows) {
    if (!Array.isArray(rows) || typeof W === 'undefined') return null;
    var out = rows.map(function (r) {
      return (r || []).map(function (b) {
        var d = b && W.BLOCKS[b.block], p = d && d.param; if (!d) return null;
        if (!p) return [b.block, null];
        var v = String(b.value == null ? '' : b.value).replace(',', '.'), n = parseFloat(v);
        if (p.kind === 'num') return [b.block, isFinite(n) ? Math.min(p.max, Math.max(p.min, n)) : p.def];
        if (p.kind === 'color') return [b.block, W.COLORS[n] ? n : p.def];
        if (p.kind === 'note') return [b.block, W.NOTES[n] ? n : p.def];
        if (p.kind === 'tilt') return [b.block, W.TILTS.some(function (t) { return t.id === v; }) ? v : p.def];
        return [b.block, v === 'ccw' ? 'ccw' : 'cw'];
      }).filter(Boolean);
    }).filter(function (r) { return r.length > 1; });
    return out.length ? out : null;
  }
  /* справочник деталей в сетке: размеры при повороте I, шипы и отверстия — от угла детали */
  function catalog() {
    var rows = [];
    Object.keys(KIT.CAT).forEach(function (id) {
      var g = KIT.G[id], c = KIT.CAT[id]; if (!g || FLEX[c.t]) return;
      var cols = Object.keys(KIT.SET).filter(function (k) { return k.split(':')[0] === id; }).map(function (k) { var col = k.split(':')[1]; return col + ' ' + (KIT.COLOR_NAMES[col] || '') + ' ×' + KIT.SET[k]; });
      if (!cols.length) return;
      var s = id + ' — ' + c.d + '. Цвета: ' + cols.join(', ') + '.', b = NOM[id] || g.b, ax = 'xyz';
      if (onAxle(id)) {
        if (c.t === 'axle' || c.t === 'pin') s += ' Длина ' + r3((g.b[3] - g.b[0]) / 20) + ' шипа.';
        else {
          var i = c.t === 'reel' ? 0 : c.t === 'beam' ? 1 : 2, o = (i + 1) % 3;
          s += ' Толщина вдоль оси ' + r3((g.b[i + 3] - g.b[i]) / 20) + ' шипа, наружный радиус ' + r3((g.b[o + 3] - g.b[o]) / 40) + ' шипа.';
          if (c.t === 'gear') s += ' Делительный радиус ' + r3(c.r / 20) + ' шипа (' + r3(c.r / 8) + ' пластины).';
        }
        rows.push(s); return;
      }
      var rel = function (p) { return '(' + r3((p[0] - b[0]) / 20) + '; ' + r3((p[2] - b[2]) / 20) + '; ' + r3((b[4] - p[1]) / 8) + ')'; };
      var wx = (b[3] - b[0]) / 20, wz = (b[5] - b[2]) / 20, wh = (b[4] - b[1]) / 8;
      s += ' Размер ' + r3(wx) + '×' + r3(wz) + ' (x×z), высота ' + r3(wh) + '.';
      var full = g.s.length === Math.round(wx * wz) && g.s.every(function (p) { return Math.abs(p[1] - b[1]) < 0.6; });
      s += full ? ' Шипы сверху везде.' : g.s.length ? ' Шипы (x; z; h): ' + g.s.map(rel).join(' ') + '.' : ' Сверху шипов нет.';
      if (g.s2 && g.s2.length) s += ' Боковые шипы: ' + g.s2.map(function (p) { var d = p.slice(3), q = d.map(Math.abs).indexOf(1); return rel(p) + ' в сторону ' + (d[q] * (q === 1 ? -1 : 1) < 0 ? '-' : '+') + ax[q]; }).join(', ') + '.';
      if (g.h && g.h.length) s += ' Отверстия (x; z; h): ' + g.h.map(function (h) { return (h[4] === 'x' ? 'КРЕСТОВОЕ ' : '') + rel(h) + ' вдоль ' + ax[h[3]]; }).join(', ') + '.';
      rows.push(s);
    });
    return rows.join('\n');
  }
  /* какая готовая модель ближе всего к словам запроса */
  function find(text) {
    var t = ' ' + String(text).toLowerCase().replace(/ё/g, 'е') + ' ', best = null, top = 0;
    ORDER.forEach(function (k) {
      var n = 0; MODELS_[k].words.forEach(function (w, i) { if (new RegExp('[^а-яa-z]' + w.replace(/ё/g, 'е')).test(t)) n += 3 - Math.min(i, 8) * 0.15; });
      if (n > top) { top = n; best = k; }
    });
    return best;
  }
  return { toGrid: toGrid, fromGrid: fromGrid, catalog: catalog, onAxle: onAxle, find: find, def: def, hole: hole, get: get, all: function () { return ORDER.map(function (k) { return MODELS_[k]; }); }, info: function (k) { return MODELS_[k]; }, C: C };
})();

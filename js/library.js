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
      if (this.group) q.group = this.group;
      this.m.parts.push(q); this.cur.parts.push(id); return id;
    },
    /* кирпичи и пластины: (x, z) — угол с наименьшими координатами в шипах, h — низ в пластинах */
    b: function (part, color, x, z, h, rot, id) {
      var b = NOM[part] || KIT.G[part].b, R = KIT.parseRot(rot || 'I'), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      [b[0], b[3]].forEach(function (X) { [b[1], b[4]].forEach(function (Y) { [b[2], b[5]].forEach(function (Z) {
        for (var i = 0; i < 3; i++) { var v = R[i * 3] * X + R[i * 3 + 1] * Y + R[i * 3 + 2] * Z; lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }
      }); }); });
      return this.put(part, color, [x * 20 - lo[0], -h * 8 - hi[1], z * 20 - lo[2]], rot || 'I', id);
    },
    /* всё, что на осях: (x, z) — центр в шипах, H — высота центра в LDU; dir — куда смотрит ось детали */
    a: function (part, color, x, z, H, dir, id, extra) {
      var t = KIT.CAT[part].t, map = t === 'axle' || t === 'pin' || t === 'reel' || part === '29219' ? DX : part === '32474' || t === 'beam' ? DY : DZ;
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
  return { def: def, hole: hole, get: get, all: function () { return ORDER.map(function (k) { return MODELS_[k]; }); }, info: function (k) { return MODELS_[k]; }, C: C };
})();

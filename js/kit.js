/* WeDo 3.0 — детали набора 45300 для Claude и проверка моделей, которые он собирает.
   Координаты LDraw: 1 шип = 20, кирпич = 24, пластина = 8, ось Y смотрит ВНИЗ (меньше y — выше).
   Геометрия деталей (габариты, шипы, отверстия) — из js/kitgeo.js (tools/connectors.py). */
var KIT = (function () {
  'use strict';
  var G = typeof KITGEO !== 'undefined' ? KITGEO : {};

  /* ---------- Поправки к извлечённой геометрии ---------- */
  function fix(id, f) { if (G[id]) f(G[id]); }
  fix('21980', function (g) {   /* мотор: выход оси спереди (z = -20), рядом три отверстия под штифт */
    g.h = [[0, 26, -10, 2, 'x', -20, 0], [-20, 26, -10, 2, 'r', -20, 0], [20, 26, -10, 2, 'r', -20, 0], [0, 46, -10, 2, 'r', -20, 0]];
    g.b = [-30, 0, -20, 30, 56, 100];
  });
  fix('19071c01', function (g) { g.h = []; });
  fix('32526', function (g) {
    g.h = [0, 20, 40, 60, 80].map(function (z) { return [0, 0, z, 1, 'r', -10, 10]; }).concat([[20, 0, 80, 1, 'r', -10, 10], [40, 0, 80, 1, 'r', -10, 10]]);
    g.boxes = [[-9, -10, -9, 9, 10, 89], [-9, -10, 71, 49, 10, 89]];
  });
  fix('32905', function (g) { g.h = [[0, 0, 0, 2, 'x', -20, 20]]; });
  fix('3648b', function (g) { g.h = [[0, 0, 0, 2, 'x', -9.6, 9.6]]; });
  fix('6562', function (g) { g.h = []; });
  fix('4287b', function (g) { g.foot = [-10, -10, 10, 10]; });  /* перевёрнутый скос стоит только на одном шипе */

  /* ---------- Что это за детали ----------
     t: brick — шипы сверху и/или «антишипы» снизу; axle — ось вдоль локальной X; pin — штифт вдоль X;
     gear — шестерёнка, ось вращения — локальная Z; bush, rim, tyre, beam, worm, rack. */
  var CAT = {
    '3700': { t: 'brick', d: 'балка-кирпич 1×2: 1 круглое отверстие поперёк (ось Z)' },
    '3701': { t: 'brick', d: 'балка-кирпич 1×4: 3 круглых отверстия' },
    '3702': { t: 'brick', d: 'балка-кирпич 1×8: 7 круглых отверстий' },
    '3895': { t: 'brick', d: 'балка-кирпич 1×12: 11 круглых отверстий' },
    '3703': { t: 'brick', d: 'балка-кирпич 1×16: 15 круглых отверстий' },
    '31493': { t: 'brick', d: 'кирпич 1×2 с КРЕСТОВЫМ отверстием: ось в нём не крутится' },
    '3001': { t: 'brick', d: 'кирпич 2×4' }, '3003': { t: 'brick', d: 'кирпич 2×2' }, '3004': { t: 'brick', d: 'кирпич 1×2' }, '3010': { t: 'brick', d: 'кирпич 1×4' },
    '3738': { t: 'brick', d: 'пластина 2×8 с 7 вертикальными отверстиями' }, '32001': { t: 'brick', d: 'пластина 2×6 с 5 вертикальными отверстиями' },
    '3709b': { t: 'brick', d: 'пластина 2×4 с 3 вертикальными отверстиями' },
    '4282': { t: 'brick', d: 'пластина 2×16' }, '60479': { t: 'brick', d: 'пластина 1×12' }, '3666': { t: 'brick', d: 'пластина 1×6' },
    '3710': { t: 'brick', d: 'пластина 1×4' }, '3023': { t: 'brick', d: 'пластина 1×2' }, '3176': { t: 'brick', d: 'пластина 3×2 с дыркой' },
    '64799': { t: 'brick', d: 'рамка 4×4 (пластина с дырой посередине)' }, '32059': { t: 'brick', d: 'клин-пластина 4×6' },
    '6141': { t: 'brick', d: 'круглая пластина 1×1' }, '3069b': { t: 'brick', d: 'гладкая плитка 1×2, сверху шипов нет' },
    '4162': { t: 'brick', d: 'гладкая плитка 1×8, сверху шипов нет' },
    '3040b': { t: 'brick', d: 'скос 45° 2×1' }, '4286': { t: 'brick', d: 'скос 33° 3×1' }, '4287b': { t: 'brick', d: 'перевёрнутый скос 33° 3×1, снизу держится одним шипом (x=0,z=0)' },
    '85984': { t: 'brick', d: 'скос 30° 1×2 без шипов' }, '60481': { t: 'brick', d: 'скос 65° 2×1×2' },
    '19071c01': { t: 'brick', d: 'смартхаб с батарейным отсеком. Ставится на шипы, сверху тоже есть шипы. кнопка ближе к краю z<0' },
    '21980': { t: 'brick', d: 'мотор. Выход оси: крестовое отверстие в точке (0,26,-20), ось смотрит в -Z; ось вставляется спереди и уходит в -Z. Сверху 4 шипа, снизу ставится на шипы' },
    '20844': { t: 'brick', d: 'датчик расстояния, «глаза» смотрят в +X' }, '20841': { t: 'brick', d: 'датчик наклона (обычно — пульт отдельно от модели)' },
    '4519': { t: 'axle', d: 'ось 3 (60 LDU)' }, '32062': { t: 'axle', d: 'ось 2 (40 LDU)' }, '87083': { t: 'axle', d: 'ось 4 с упором на конце x=+40' },
    '3706': { t: 'axle', d: 'ось 6 (120 LDU)' }, '44294': { t: 'axle', d: 'ось 7 (140 LDU)' }, '3737': { t: 'axle', d: 'ось 10 (200 LDU)' },
    '2780': { t: 'pin', d: 'штифт с трением, 40 LDU' }, '6562': { t: 'axle', d: 'штифт-ось: половина штифт, половина ось' },
    '10928': { t: 'gear', z: 8, r: 10, kind: 'spur', d: 'шестерёнка 8 зубьев' },
    '3648b': { t: 'gear', z: 24, r: 30, kind: 'spur', d: 'шестерёнка 24 зуба' },
    '32270': { t: 'gear', z: 12, r: 15, kind: 'double', d: 'двойная коническая 12 зубьев: сцепляется и параллельно, и под 90°' },
    '18575': { t: 'gear', z: 20, r: 25, kind: 'double', d: 'двойная коническая 20 зубьев: сцепляется и параллельно, и под 90°' },
    '32198': { t: 'gear', z: 20, r: 25, kind: 'bevel', d: 'коническая 20 зубьев, только под 90°; зубья со стороны z<0' },
    '32905': { t: 'worm', d: 'червяк, длина 40 по оси Z' },
    '3743': { t: 'rack', d: 'зубчатая рейка 1×4, зубья сверху (y=-6), длина вдоль X' },
    '3713': { t: 'bush', d: 'втулка: держит ось, не даёт ей выпасть' }, '32123a': { t: 'bush', d: 'полувтулка, толщина 10' },
    '55982': { t: 'rim', d: 'диск колеса, z -17..20 (z>0 — внутренняя сторона)' },
    '92402': { t: 'tyre', d: 'шина для диска 55982, ставится в ту же точку и с тем же поворотом' },
    '56891': { t: 'tyre', d: 'широкая шина для диска 55982' },
    '32524': { t: 'beam', d: 'балка 7 без шипов, отверстия вдоль Y' }, '32526': { t: 'beam', d: 'угловая балка 3×5, отверстия вдоль Y' }
  };
  var ROTATING = { gear: 1, worm: 1, bush: 1, rim: 1 };

  /* Сколько каких деталей в наборе 45300: «номер:цвет» → штук */
  var SET = {};
  if (typeof MODELS !== 'undefined') Object.keys(MODELS.SET).forEach(function (k) { SET[k] = MODELS.SET[k]; });
  [['31493:72', 4], ['3176:71', 1], ['64799:71', 2], ['32059:27', 2], ['3040b:0', 2], ['3040b:27', 4], ['4286:191', 4], ['4287b:27', 4],
    ['85984:191', 4], ['60481:71', 4], ['3069b:322', 2], ['4162:71', 4], ['6141:0', 4]].forEach(function (e) { SET[e[0]] = e[1]; });
  var COLOR_NAMES = { 0: 'чёрный', 4: 'красный', 10: 'зелёный', 14: 'жёлтый', 15: 'белый', 19: 'бежевый', 27: 'салатовый', 71: 'светло-серый', 72: 'тёмно-серый', 191: 'оранжевый', 322: 'лазурный' };

  /* ---------- Повороты ---------- */
  var ROT = {
    I: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    Y90: [0, 0, -1, 0, 1, 0, 1, 0, 0], Y180: [-1, 0, 0, 0, 1, 0, 0, 0, -1], Y270: [0, 0, 1, 0, 1, 0, -1, 0, 0],
    X90: [1, 0, 0, 0, 0, 1, 0, -1, 0], X180: [1, 0, 0, 0, -1, 0, 0, 0, -1], X270: [1, 0, 0, 0, 0, -1, 0, 1, 0],
    Z90: [0, -1, 0, 1, 0, 0, 0, 0, 1], Z180: [-1, 0, 0, 0, -1, 0, 0, 0, 1], Z270: [0, 1, 0, -1, 0, 0, 0, 0, 1]
  };
  function mmul(a, b) {
    var r = [];
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]);
    return r;
  }
  /* «Y90» или «Y90*X90» (сначала X90, потом Y90) или 9 чисел по строкам */
  function parseRot(r) {
    if (r == null || r === '') return ROT.I.slice();
    if (Array.isArray(r)) {
      if (r.length !== 9 || r.some(function (v) { return [0, 1, -1].indexOf(v) < 0; })) return null;
      var det = r[0] * (r[4] * r[8] - r[5] * r[7]) - r[1] * (r[3] * r[8] - r[5] * r[6]) + r[2] * (r[3] * r[7] - r[4] * r[6]);
      return det === 1 ? r.slice() : null;
    }
    var m = ROT.I.slice(), ok = true;
    String(r).replace(/\s+/g, '').split('*').forEach(function (n) { if (!ROT[n]) ok = false; else m = mmul(m, ROT[n]); });
    return ok ? m : null;
  }
  function rotName(m) {
    var k = Object.keys(ROT).filter(function (n) { return ROT[n].every(function (v, i) { return v === m[i]; }); })[0];
    if (k) return k;
    var a = Object.keys(ROT), i, j;
    for (i = 0; i < a.length; i++) for (j = 0; j < a.length; j++) {
      var p = mmul(ROT[a[i]], ROT[a[j]]);
      if (p.every(function (v, q) { return v === m[q]; })) return a[i] + '*' + a[j];
    }
    return m;
  }

  /* ---------- Мир ---------- */
  function wp(P, x, y, z) { var m = P.R; return [P.p[0] + m[0] * x + m[1] * y + m[2] * z, P.p[1] + m[3] * x + m[4] * y + m[5] * z, P.p[2] + m[6] * x + m[7] * y + m[8] * z]; }
  function wd(P, v) { var m = P.R; return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
  function box(P, b) {
    var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    [b[0], b[3]].forEach(function (x) { [b[1], b[4]].forEach(function (y) { [b[2], b[5]].forEach(function (z) {
      var q = wp(P, x, y, z); for (var i = 0; i < 3; i++) { if (q[i] < lo[i]) lo[i] = q[i]; if (q[i] > hi[i]) hi[i] = q[i]; }
    }); }); });
    return lo.concat(hi);
  }
  var E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function len(a) { return Math.sqrt(dot(a, a)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function fmt(p) { return '(' + p.map(function (v) { return r1(v); }).join(', ') + ')'; }
  /* расстояние от точки до прямой (p0, d — единичный) и координата проекции */
  function lineDist(q, p0, d) { var v = sub(q, p0), t = dot(v, d); return { d: len(sub(v, [d[0] * t, d[1] * t, d[2] * t])), t: t }; }

  /* ---------- Проверка ----------
     model: { title, parts:[{id, part, color, pos:[x,y,z], rot}], steps:[{text, parts:[id…]}] } */
  function validate(model) {
    var errors = [], warns = [];
    function err(s) { if (errors.length < 40) errors.push(s); }
    if (!model || !Array.isArray(model.parts) || !model.parts.length) return { ok: false, errors: ['Нет списка деталей parts.'], warnings: [] };
    var byId = {}, list = [];
    model.parts.forEach(function (q, i) {
      var id = q && q.id != null ? String(q.id) : 'p' + (i + 1);
      if (byId[id]) { err('Номер детали «' + id + '» повторяется.'); return; }
      var g = G[q.part], c = CAT[q.part];
      if (!g || !c) { err(id + ': детали «' + q.part + '» нет в списке набора.'); return; }
      var R = parseRot(q.rot);
      if (!R) { err(id + ': непонятный поворот «' + JSON.stringify(q.rot) + '». Допустимо: ' + Object.keys(ROT).join(', ') + ' или произведение, например «Y90*X90».'); return; }
      if (!Array.isArray(q.pos) || q.pos.length !== 3 || q.pos.some(function (v) { return typeof v !== 'number' || !isFinite(v); })) { err(id + ': pos должен быть [x, y, z] числами.'); return; }
      var P = { id: id, part: q.part, color: q.color, p: q.pos.slice(), R: R, g: g, c: c, t: c.t, i: list.length, group: q.group || '' };
      P.name = (typeof MODELS !== 'undefined' ? MODELS.name(q.part) : q.part);
      P.label = id + ' (' + P.name + ')';
      P.boxes = (g.boxes || [g.b]).map(function (b) { return box(P, b); });
      P.bb = box(P, g.b);
      byId[id] = P; list.push(P);
    });
    if (errors.length) return { ok: false, errors: errors, warnings: warns };

    /* набор */
    var need = {};
    list.forEach(function (P) { var k = P.part + ':' + P.color; need[k] = (need[k] || 0) + 1; });
    Object.keys(need).forEach(function (k) {
      if (need[k] > (SET[k] || 0)) {
        var id = k.split(':')[0], have = Object.keys(SET).filter(function (s) { return s.split(':')[0] === id; })
          .map(function (s) { return 'цвет ' + s.split(':')[1] + ' — ' + SET[s] + ' шт.'; });
        err('Деталь ' + id + ' цвета ' + k.split(':')[1] + ': нужно ' + need[k] + ', в наборе ' + (SET[k] || 0) + (have.length ? ' (есть: ' + have.join(', ') + ')' : '') + '.');
      }
    });
    var hubs = list.filter(function (P) { return P.part === '19071c01'; }), motors = list.filter(function (P) { return P.part === '21980'; });
    if (hubs.length !== 1) err('В модели должен быть ровно один смартхаб 19071c01.');
    if (motors.length !== 1) err('В модели должен быть ровно один мотор 21980.');
    var sensors = list.filter(function (P) { return P.part === '20844' || P.part === '20841'; });
    if (motors.length + sensors.length > 2) warns.push('У хаба два порта: мотор и один датчик работают одновременно.');

    /* ---- соединения ---- */
    var links = [], linked = {};
    function link(a, b, type, extra) {
      var k = a.i < b.i ? a.i + '-' + b.i : b.i + '-' + a.i;
      linked[k] = linked[k] || {}; linked[k][type] = 1;
      var L = { a: a, b: b, type: type }; if (extra) Object.keys(extra).forEach(function (x) { L[x] = extra[x]; });
      links.push(L);
    }
    function isLinked(a, b) { return linked[a.i < b.i ? a.i + '-' + b.i : b.i + '-' + a.i]; }
    var upright = function (P) { return P.R[4] === 1; };

    /* 1) шипы → низ детали сверху */
    var bricks = list.filter(function (P) { return P.t === 'brick'; });
    bricks.forEach(function (A) {
      if (!A.g.s.length || !upright(A)) return;
      var studs = A.g.s.map(function (s) { return wp(A, s[0], s[1], s[2]); });
      bricks.forEach(function (B) {
        if (A === B || !upright(B)) return;
        var bot = B.bb[4];
        var f = B.g.foot ? box(B, [B.g.foot[0], 0, B.g.foot[1], B.g.foot[2], 0, B.g.foot[3]]) : B.bb;
        var n = studs.filter(function (s) {
          return Math.abs(s[1] - bot) < 0.6 && s[0] > f[0] + 4 && s[0] < f[3] - 4 && s[2] > f[2] + 4 && s[2] < f[5] - 4;
        }).length;
        if (n) link(A, B, 'stud', { n: n });
      });
    });

    /* 2) оси и штифты в отверстиях */
    var holes = [];
    list.forEach(function (H) {
      (H.g.h || []).forEach(function (h) {
        var c = wp(H, h[0], h[1], h[2]), d = wd(H, E[h[3]]);
        var e0 = wp(H, h[0] + (h[3] === 0 ? h[5] - h[0] : 0), h[1] + (h[3] === 1 ? h[5] - h[1] : 0), h[2] + (h[3] === 2 ? h[5] - h[2] : 0));
        var e1 = wp(H, h[0] + (h[3] === 0 ? h[6] - h[0] : 0), h[1] + (h[3] === 1 ? h[6] - h[1] : 0), h[2] + (h[3] === 2 ? h[6] - h[2] : 0));
        holes.push({ P: H, c: c, d: d, type: h[4], e0: e0, e1: e1, motor: H.part === '21980' && h[4] === 'x' });
      });
    });
    var shafts = list.filter(function (P) { return P.t === 'axle' || P.t === 'pin'; });
    shafts.forEach(function (S) {
      var d = wd(S, [1, 0, 0]), p0 = wp(S, 0, 0, 0), lo = S.g.b[0], hi = S.g.b[3];
      S.axis = d; S.p0 = p0; S.span = [lo, hi];
      S.inHoles = [];
      holes.forEach(function (h) {
        if (h.P === S) return;
        if (Math.abs(Math.abs(dot(d, h.d)) - 1) > 0.01) return;
        if (lineDist(h.c, p0, d).d > 2) return;
        var t0 = dot(sub(h.e0, p0), d), t1 = dot(sub(h.e1, p0), d);
        var a = Math.max(Math.min(t0, t1), lo), b = Math.min(Math.max(t0, t1), hi);
        if (b - a < 3) return;
        var kind = h.type === 'x' ? (S.t === 'pin' ? 'round' : 'cross') : 'round';
        S.inHoles.push(h);
        link(S, h.P, kind, { motor: h.motor && kind === 'cross' });
      });
    });

    /* 3) шина на диске */
    var rims = list.filter(function (P) { return P.t === 'rim'; });
    list.filter(function (P) { return P.t === 'tyre'; }).forEach(function (T) {
      var c = wp(T, 0, 0, 0), ax = wd(T, [0, 0, 1]);
      var r = rims.filter(function (Rm) { return len(sub(wp(Rm, 0, 0, 0), c)) < 4 && Math.abs(Math.abs(dot(ax, wd(Rm, [0, 0, 1]))) - 1) < 0.01; })[0];
      if (r) link(T, r, 'tyre'); else err(T.label + ': шина не надета на диск 55982 (поставь её в ту же точку, что и диск, с тем же поворотом).');
    });

    /* 4) зацепления шестерёнок */
    var gears = list.filter(function (P) { return P.t === 'gear'; });
    gears.forEach(function (P) { P.c0 = wp(P, 0, 0, 0); P.ax = wd(P, [0, 0, 1]); });
    for (var i = 0; i < gears.length; i++) for (var j = i + 1; j < gears.length; j++) {
      var A = gears[i], B = gears[j], par = Math.abs(Math.abs(dot(A.ax, B.ax)) - 1) < 0.01, v = sub(B.c0, A.c0);
      if (par && A.c.kind !== 'bevel' && B.c.kind !== 'bevel') {
        var along = dot(v, A.ax), rad = len(sub(v, [A.ax[0] * along, A.ax[1] * along, A.ax[2] * along]));
        if (Math.abs(along) < 8 && Math.abs(rad - (A.c.r + B.c.r)) <= 2.5) link(A, B, 'mesh', { ratio: A.c.z / B.c.z, sign: -1 });
        else if (Math.abs(along) < 8 && rad < A.c.r + B.c.r - 2.5 && rad > 1) err(A.label + ' и ' + B.label + ' слишком близко: расстояние между осями ' + r1(rad) + ', а для зацепления нужно ' + (A.c.r + B.c.r) + '.');
        else if (Math.abs(along) < 8 && rad > A.c.r + B.c.r + 2.5 && rad < A.c.r + B.c.r + 8) warns.push(A.label + ' и ' + B.label + ' почти сцепились: между осями ' + r1(rad) + ', нужно ' + (A.c.r + B.c.r) + '.');
      } else if (Math.abs(dot(A.ax, B.ax)) < 0.01 && A.c.kind !== 'spur' && B.c.kind !== 'spur') {
        /* под 90°: оси пересекаются, центр каждой шестерёнки на радиусе другой от точки пересечения */
        var n = cross(A.ax, B.ax), w = sub(B.c0, A.c0), nn = dot(n, n);
        if (Math.abs(dot(w, n)) / Math.sqrt(nn) > 3) continue;
        var ta = dot(cross(w, B.ax), n) / nn, X = [A.c0[0] + A.ax[0] * ta, A.c0[1] + A.ax[1] * ta, A.c0[2] + A.ax[2] * ta];
        var da = len(sub(X, A.c0)), db = len(sub(X, B.c0));
        if (Math.abs(da - B.c.r) <= 3 && Math.abs(db - A.c.r) <= 3) link(A, B, 'mesh', { ratio: A.c.z / B.c.z, sign: 0 });
      }
    }
    /* червяк и шестерёнка */
    list.filter(function (P) { return P.t === 'worm'; }).forEach(function (Wm) {
      var wc = wp(Wm, 0, 0, 0), wa = wd(Wm, [0, 0, 1]);
      gears.forEach(function (Gr) {
        if (Gr.c.kind === 'bevel' || Math.abs(dot(wa, Gr.ax)) > 0.01) return;
        var n = cross(wa, Gr.ax), nn = len(n), w = sub(Gr.c0, wc), dist = Math.abs(dot(w, n)) / nn;
        var along = dot(w, wa), off = dot(sub(wc, Gr.c0), Gr.ax);
        if (Math.abs(dist - (Gr.c.r + 10)) <= 3 && Math.abs(along) <= 16 && Math.abs(off) <= 6) link(Wm, Gr, 'worm', { ratio: 1 / Gr.c.z });
      });
    });
    /* рейка */
    list.filter(function (P) { return P.t === 'rack'; }).forEach(function (Rk) {
      gears.forEach(function (Gr) {
        if (Gr.c.kind === 'bevel') return;
        var inv = [Rk.R[0], Rk.R[3], Rk.R[6], Rk.R[1], Rk.R[4], Rk.R[7], Rk.R[2], Rk.R[5], Rk.R[8]];
        var l = sub(Gr.c0, Rk.p), q = [inv[0] * l[0] + inv[1] * l[1] + inv[2] * l[2], inv[3] * l[0] + inv[4] * l[1] + inv[5] * l[2], inv[6] * l[0] + inv[7] * l[1] + inv[8] * l[2]];
        var axl = Math.abs(dot(Gr.ax, wd(Rk, [0, 0, 1])));
        if (axl > 0.99 && Math.abs(q[0]) <= 40 && Math.abs(q[2]) <= 6 && Math.abs(q[1] - (-3 - Gr.c.r)) <= 3) link(Gr, Rk, 'rack', { ratio: 1 });
      });
    });

    /* ---- пересечения ---- */
    function holdsOn(T, X) {  /* шина и деталь, которая держит её диск */
      return links.some(function (L) { return L.type === 'tyre' && (L.a === T || L.b === T) && isLinked(L.a === T ? L.b : L.a, X); });
    }
    function sharedShaft(A, B) {
      var s = shafts.filter(function (S) { return S !== A && S !== B && isLinked(S, A) && isLinked(S, B); })[0];
      if (!s) return null;
      var a = s.axis.map(Math.abs); return a.indexOf(Math.max(a[0], a[1], a[2]));
    }
    var hits = 0;
    for (i = 0; i < list.length; i++) for (j = i + 1; j < list.length; j++) {
      var A2 = list[i], B2 = list[j], k = isLinked(A2, B2);
      if (k && (k.round || k.cross || k.tyre || k.mesh || k.worm || k.rack)) continue;
      if ((A2.t === 'tyre' && holdsOn(A2, B2)) || (B2.t === 'tyre' && holdsOn(B2, A2))) continue;
      var sh = sharedShaft(A2, B2), worst = null;
      A2.boxes.forEach(function (a) { B2.boxes.forEach(function (b) {
        var o = [0, 1, 2].map(function (q) { return Math.min(a[q + 3], b[q + 3]) - Math.max(a[q], b[q]); });
        if (sh != null && o[sh] <= 3) return;  /* соседи на одной оси чуть касаются — это нормально */
        if (o[0] > 1.5 && o[1] > 1.5 && o[2] > 1.5 && (!worst || o[0] * o[1] * o[2] > worst[0] * worst[1] * worst[2])) worst = o;
      }); });
      if (worst && hits++ < 12) err(A2.label + ' и ' + B2.label + ' пересекаются (перекрытие по X/Y/Z: ' + worst.map(r1).join(' / ') + ' LDU).');
    }

    /* ---- всё ли держится ---- */
    var par0 = list.map(function (P, q) { return q; });
    function find(q) { while (par0[q] !== q) q = par0[q] = par0[par0[q]]; return q; }
    links.forEach(function (L) { if (L.type === 'stud' || L.type === 'round' || L.type === 'cross' || L.type === 'tyre') par0[find(L.a.i)] = find(L.b.i); });
    var groups = {};
    list.forEach(function (P) { (groups[P.group] = groups[P.group] || []).push(P); });
    Object.keys(groups).forEach(function (gname) {
      var comp = {};
      groups[gname].forEach(function (P) { var r = find(P.i); (comp[r] = comp[r] || []).push(P); });
      var keys = Object.keys(comp).sort(function (a, b) { return comp[b].length - comp[a].length; });
      if (gname === '' && hubs.length) { var hr = find(hubs[0].i); keys.sort(function (a, b) { return (+b === hr) - (+a === hr) || comp[b].length - comp[a].length; }); }
      keys.slice(1).forEach(function (r) {
        var loose = comp[r];
        err('Не прикреплены к основной части' + (gname ? ' группы «' + gname + '»' : '') + ': ' + loose.slice(0, 8).map(function (P) { return P.label; }).join(', ') + (loose.length > 8 ? ' и ещё ' + (loose.length - 8) : '') + '. ' + hint(loose[0]));
      });
    });
    function hint(P) {
      if (P.t === 'brick') {
        var bot = P.bb[4], under = bricks.filter(function (A) {
          return A !== P && A.bb[0] < P.bb[3] - 2 && A.bb[3] > P.bb[0] + 2 && A.bb[2] < P.bb[5] - 2 && A.bb[5] > P.bb[2] + 2 && A.bb[1] >= bot - 30 && A.bb[1] <= bot + 30;
        }).map(function (A) { return A.id + ' верх y=' + r1(A.bb[1]); });
        return 'Низ ' + P.id + ' на y=' + r1(bot) + (under.length ? ', рядом под ней: ' + under.slice(0, 3).join(', ') : ', под ней ничего нет') + '.';
      }
      if (P.t === 'axle' || P.t === 'pin') return P.id + ' не проходит ни через одно отверстие: ось детали — локальная X, линия ' + fmt(P.p0) + ' в направлении ' + fmt(P.axis) + '.';
      return '';
    }
    /* шестерёнки, колёса, втулки — только на оси */
    list.forEach(function (P) {
      if ((ROTATING[P.t]) && !links.some(function (L) { return (L.a === P || L.b === P) && (L.type === 'cross' || L.type === 'round'); }))
        err(P.label + ' не надет(а) на ось: центр ' + fmt(wp(P, 0, 0, 0)) + ', ось вращения ' + fmt(wd(P, [0, 0, 1])) + '.');
    });

    /* ---- механизм: что крутит мотор ---- */
    var rp = list.map(function (P, q) { return q; });
    function rf(q) { while (rp[q] !== q) q = rp[q] = rp[rp[q]]; return q; }
    var frameLock = {};
    links.forEach(function (L) {
      if (L.type === 'tyre') rp[rf(L.a.i)] = rf(L.b.i);
      if (L.type !== 'cross' || L.motor) return;
      var other = L.a.t === 'axle' ? L.b : L.a, ax = L.a.t === 'axle' ? L.a : L.b;
      if (ROTATING[other.t] || other.t === 'axle') rp[rf(ax.i)] = rf(other.i);
      else frameLock[ax.id] = other;
    });
    var src = links.filter(function (L) { return L.motor; }).map(function (L) { return L.a.t === 'axle' ? L.a : L.b; });
    var info = { driven: [], ratio: null };
    if (motors.length === 1 && !src.length) err('В выход мотора (крестовое отверстие в точке ' + fmt(wp(motors[0], 0, 26, -20)) + ', направление ' + fmt(wd(motors[0], [0, 0, -1])) + ') не вставлена ось.');
    if (src.length) {
      var speed = {}, q0 = rf(src[0].i), queue = [q0], members = function (r) { return list.filter(function (P) { return rf(P.i) === r; }); };
      speed[q0] = 1;
      while (queue.length) {
        var g0 = queue.shift();
        members(g0).forEach(function (P) {
          if (frameLock[P.id]) err('Механизм заклинит: ' + P.label + ' зажата крестовым отверстием ' + frameLock[P.id].label + ', а мотор её крутит.');
        });
        links.forEach(function (L) {
          if (L.type !== 'mesh' && L.type !== 'worm' && L.type !== 'rack') return;
          var from = rf(L.a.i) === g0 ? L.a : rf(L.b.i) === g0 ? L.b : null; if (!from) return;
          var to = from === L.a ? L.b : L.a, tg = rf(to.i);
          if (L.type === 'worm' && from.t !== 'worm') { if (speed[tg] == null) err('Механизм заклинит: шестерёнка ' + from.label + ' не может крутить червяк ' + to.label + '.'); return; }
          if (L.type === 'rack') { info.rack = to.label; return; }
          var r = L.type === 'worm' ? L.ratio : (from === L.a ? L.ratio : 1 / L.ratio);
          var s = speed[g0] * r * (L.sign === -1 ? -1 : 1), sg = L.sign === 0;
          if (speed[tg] == null) { speed[tg] = sg ? Math.abs(s) * (speed[g0] < 0 ? -1 : 1) : s; speed[tg + 'u'] = sg || speed[g0 + 'u']; queue.push(tg); }
          else if (Math.abs(Math.abs(speed[tg]) - Math.abs(s)) > 1e-6 * Math.abs(s) || (!sg && !speed[tg + 'u'] && !speed[g0 + 'u'] && Math.sign(speed[tg]) !== Math.sign(s)))
            err('Механизм заклинит: ' + to.label + ' получает вращение двумя путями с разной скоростью или направлением.');
        });
      }
      Object.keys(speed).filter(function (k2) { return !/u$/.test(k2); }).forEach(function (k2) {
        var ms = members(+k2).filter(function (P) { return P.t !== 'axle'; });
        info.driven.push({ parts: members(+k2).map(function (P) { return P.id; }), names: ms.map(function (P) { return P.name; }), speed: speed[k2] });
      });
      var useful = info.driven.some(function (d) { return d.names.length; }) || info.rack;
      if (!useful) err('Мотор крутит пустую ось: на ней нет ни шестерёнки, ни колеса, ни червяка.');
      var slow = info.driven.filter(function (d) { return d.names.length; }).map(function (d) { return Math.abs(d.speed); });
      if (slow.length) info.ratio = Math.min.apply(null, slow);
    }
    /* шестерёнки, которые ни с чем не сцеплены и не на моторной оси */
    if (src.length) {
      gears.forEach(function (P) {
        var on = info.driven.some(function (d) { return d.parts.indexOf(P.id) >= 0; });
        if (!on) err(P.label + ' не крутится от мотора: ни с чем не сцеплена. Проверь межосевое расстояние (сумма делительных радиусов) и что шестерёнки в одной плоскости.');
      });
    }

    /* ---- шаги ---- */
    if (!Array.isArray(model.steps) || !model.steps.length) err('Нет шагов steps.');
    else {
      var seen = {}, placed = {};
      model.steps.forEach(function (s, n) {
        var ids = (s && s.parts) || [];
        if (!ids.length) err('Шаг ' + (n + 1) + ' пустой.');
        if (ids.length > 5) err('Шаг ' + (n + 1) + ': ' + ids.length + ' деталей, а надо 1–4 (как в настоящих инструкциях LEGO). Раздели шаг.');
        ids.forEach(function (id) {
          if (!byId[id]) err('Шаг ' + (n + 1) + ': нет детали «' + id + '».');
          else if (seen[id]) err('Деталь ' + id + ' есть и в шаге ' + seen[id] + ', и в шаге ' + (n + 1) + '.');
          else seen[id] = n + 1;
        });
        if (n > 0 && !s.sub && ids.length && ids.every(function (id) { return byId[id]; })) {
          var touches = ids.some(function (id) { return links.some(function (L) { var o = L.a.id === id ? L.b : L.b.id === id ? L.a : null; return o && placed[o.id] && L.type !== 'mesh'; }); });
          if (!touches && !ids.some(function (id) { return byId[id].group; })) warns.push('Шаг ' + (n + 1) + ' не присоединяется к тому, что собрано раньше. Если это отдельный узел, пометь шаг sub: true.');
        }
        ids.forEach(function (id) { placed[id] = 1; });
      });
      list.forEach(function (P) { if (!seen[P.id]) err('Деталь ' + P.label + ' не попала ни в один шаг.'); });
    }
    return { ok: !errors.length, errors: errors, warnings: warns, info: info, links: links.length };
  }

  /* ---------- Модель Claude → модель для книжки ---------- */
  function toBook(model) {
    var by = {};
    model.parts.forEach(function (q) { by[q.id] = { id: q.part, color: q.color, m: q.pos.concat(parseRot(q.rot)) }; });
    return {
      title: model.title || 'Модель',
      steps: model.steps.map(function (s) { return { text: s.text, parts: s.parts.map(function (id) { return by[id]; }).filter(Boolean) }; }),
      look: model.look && typeof model.look.lat === 'number' ? { lat: model.look.lat, lon: model.look.lon } : { lat: 28, lon: 145 },
      finish: [model.how, model.program].filter(Boolean).join(' '),
      ai: true
    };
  }
  /* Модель генератора → формат Claude (для примеров в подсказке и тестов) */
  function fromBook(m) {
    var parts = [], steps = [], n = 0;
    m.steps.forEach(function (s) {
      var ids = [];
      s.parts.forEach(function (it) {
        var id = 'p' + (++n);
        parts.push({ id: id, part: it.id, color: it.color, pos: it.m.slice(0, 3), rot: rotName(it.m.slice(3)) });
        ids.push(id);
      });
      steps.push({ text: s.text || '', parts: ids });
    });
    return { title: m.title, parts: parts, steps: steps };
  }

  /* ---------- Справочник для Claude ---------- */
  function catalog() {
    var rows = [];
    Object.keys(CAT).forEach(function (id) {
      var g = G[id], c = CAT[id]; if (!g) return;
      var cols = Object.keys(SET).filter(function (k) { return k.split(':')[0] === id; }).map(function (k) { var col = k.split(':')[1]; return col + ' ' + (COLOR_NAMES[col] || '') + ' ×' + SET[k]; });
      if (!cols.length) return;
      var b = g.b, s = '';
      s += id + ' — ' + c.d + '. Цвет и количество: ' + cols.join(', ') + '. Габарит: x ' + b[0] + '..' + b[3] + ', y ' + b[1] + '..' + b[4] + ', z ' + b[2] + '..' + b[5] + '.';
      if (g.s.length) {
        var ys = {}; g.s.forEach(function (p) { (ys[p[1]] = ys[p[1]] || []).push('(' + p[0] + ',' + p[2] + ')'); });
        s += ' Шипы сверху: ' + Object.keys(ys).map(function (y) { return 'на y=' + y + ' в (x,z) ' + ys[y].join(' '); }).join('; ') + '.';
      }
      if (c.t === 'brick') s += ' Низ (куда входят шипы снизу): y=' + b[4] + '.';
      if (g.h && g.h.length) s += ' Отверстия: ' + g.h.map(function (h) { return (h[4] === 'x' ? 'крестовое' : 'круглое') + ' (' + h[0] + ',' + h[1] + ',' + h[2] + ') ось ' + 'XYZ'[h[3]] + ' ' + h[5] + '..' + h[6]; }).join('; ') + '.';
      if (c.t === 'gear') s += ' Делительный радиус ' + c.r + ' (межосевое расстояние = сумма радиусов).';
      rows.push(s);
    });
    return rows.join('\n');
  }

  return { validate: validate, toBook: toBook, fromBook: fromBook, catalog: catalog, parseRot: parseRot, rotName: rotName, ROT: ROT, CAT: CAT, SET: SET, G: G };
})();

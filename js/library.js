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
    '19071c01': [-40, 0, -80, 40, 72, 80],     '2458': [-20, 0, -10, 20, 24, 10], '61485': [-40, 0, -40, 40, 8, 40], '85984': [-20, -16, -10, 20, 0, 10], '60474': [-40, 0, -40, 40, 8, 40]
  };
  /* куда смотрит главная ось детали: у осей и катушки это локальная X, у шестерёнок, втулок и колёс — Z */
  var DX = { '+x': 'I', '-x': 'Y180', '+z': 'Y90', '-z': 'Y270', '+y': 'Z270', '-y': 'Z90' };
  var DZ = { '+z': 'I', '-z': 'Y180', '+x': 'Y270', '-x': 'Y90', '+y': 'X270', '-y': 'X90' };
  var DY = { '+y': 'I', '-y': 'X180', '+z': 'X270', '-z': 'X90', '+x': 'Z90', '-x': 'Z270' };

  /* направление оси → поворот детали. '+x@90' — то же, но колесо или балка повёрнуты на четверть оборота вокруг оси; бывает ещё @180 и @270 */
  function axRot(part, dir) {
    var t = KIT.CAT[part].t, map = t === 'axle' || t === 'pin' || t === 'reel' || part === '29219' ? DX : part === '32474' || t === 'beam' ? DY : DZ, q = dir.split('@');
    return map[q[0]] + (q[1] ? '*' + (map === DX ? 'X' : map === DY ? 'Y' : 'Z') + q[1] : '');
  }

  function Builder(title) {
    this.m = { title: title, parts: [], steps: [], swing: [] };
    this.n = 0; this.cur = null; this.subName = null; this.y0 = 0;   /* y0 — поднять всё, что ставится дальше, на столько пластин */
  }
  Builder.prototype = {
    step: function (text, o) { this.cur = { text: text || '', parts: [] }; if (this.subName) this.cur.sub = this.subName; if (this.twin) this.cur.twin = this.twin; if (o) for (var k in o) this.cur[k] = o[k]; this.m.steps.push(this.cur); return this; },
    /* отдельный узел: собираем в стороне, потом attach */
    sub: function (name, fn, text, o) {
      this.subName = name; fn.call(this, 0); this.subName = null;
      if (o && o.twin) { this.subName = name + ' 2'; this.twin = name; fn.call(this, 1); this.subName = null; }   /* два одинаковых узла: fn(0) и fn(1) отличаются только местом */
      var s = { text: text || '', attach: name, parts: [] }; if (o) for (var k in o) if (k !== 'twin') s[k] = o[k]; this.m.steps.push(s);
      if (this.twin) { this.m.steps.push({ text: '', attach: name + ' 2', parts: [], twin: this.twin }); this.twin = null; }
      this.cur = null; return this;
    },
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
      this.last = [x, z, r3(H / 8 + this.y0), dir];
      return this.put(part, color, [x * 20, -H, z * 20], axRot(part, dir), id, extra);
    },
    wheel: function (x, z, H, dir, tyre) { this.a('55982', C.WHITE, x, z, H, dir); this.a(tyre || '92402', C.BLACK, x, z, H, dir); },
    belt: function (part, color, a, b) { var id = 'd' + (++this.n); this.m.parts.push({ id: id, part: part, color: color, on: [a, b] }); this.cur.parts.push(id); return id; },
    string: function (path) { var y0 = this.y0, id = 'd' + (++this.n); this.m.parts.push({ id: id, part: '23241', color: C.BLACK, path: path.map(function (p) { return [p[0] * 20, -p[1] - y0 * 8, p[2] * 20]; }) }); this.cur.parts.push(id); return id; }
  };
  /* высота отверстия у балки-кирпича, который стоит на пластине h */
  function hole(h) { return h * 8 + 14; }

  var MODELS_ = {}, ORDER = [];
  function def(key, o) { o.key = key; MODELS_[key] = o; ORDER.push(key); }

  function get(key, opts) {
    var d = MODELS_[key]; if (!d) return null;
    var M = new Builder(d.title); d.build(M, opts || {});
    var m = M.m; m.key = key; m.look = d.look; m.stand = !!d.stand; if (d.show) m.show = d.show; m.how = d.how; m.program = typeof d.program === 'function' ? d.program(opts || {}) : d.program; m.blocks = d.blocks && d.blocks(opts || {});
    return m;
  }
  /* модель текстом, шаг на строку: «узел|lat,lon|деталь цвет x z h поворот id; …», «>узел|lat,lon|» — поставить готовый узел на модель; четвёртое поле — подсказка к шагу */
  function rows(M, text) {
    text.trim().split(/\s*\n\s*/).forEach(function (l) {
      var f = l.trim().split('|'), sub = f[0], v = f[1].split(','), look = f[1] ? { lat: +v[0], lon: +v[1] } : null, st = { text: '', parts: [] };
      if (look) st.look = look;
      if (sub.charAt(0) === '>') st.attach = sub.slice(1); else if (sub) st.sub = sub;
      if (f[3]) st.tip = f[3];
      M.m.steps.push(st); M.cur = st;
      f[2].split(';').forEach(function (t) {
        var q = t.trim().split(' '); if (q.length < 6) return;
        if (onAxle(q[0])) M.a(q[0], +q[1], +q[2], +q[3], q[4] * 8, q[5], q[6]); else M.b(q[0], +q[1], +q[2], +q[3], +q[4], q[5], q[6]);
      });
    });
  }
  /* Гоночные машины: светофор на старте. С датчиком машина ждёт руку и сама тормозит перед преградой, без датчика едет 4 секунды */
  var RACE = {
    program: function (who, she, o) {
      return (o.dist ? 'Поднеси руку к датчику и убери: лампочка на хабе загорится жёлтым, потом зелёным, и ' + who + ' стартует. Перед преградой он' + (she ? 'а' : '') + ' остановится сам' + (she ? 'а' : '') + '. На финише положи подушку: на полной скорости тормозной путь длинный.' :
        'Лампочка на хабе загорается красным, жёлтым и зелёным, как на старте гонки. На зелёном ' + who + ' едет 4 секунды изо всех сил.') + ' Если машина поехала назад, поменяй направление мотора в блоках программы.';
    },
    blocks: function (o) {
      return o.dist ? [['start', ['light', 1], ['waitNear', 4], ['light', 3], ['wait', 1], ['light', 4], ['motorPower', 10], ['motorOn', 'cw'], ['wait', 1], ['waitNear', 8], ['motorStop']]] :
        [['start', ['light', 1], ['wait', 1], ['light', 3], ['wait', 1], ['light', 4], ['motorPower', 10], ['motorFwd', 4], ['light', 1]]];
    }
  };
  function make(title, build) { var M = new Builder(title); build(M); return M.m; }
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
      return { text: s.text || s.tip || '', parts: (s.parts || []).filter(function (id) { return !skip[id]; }), sub: typeof s.sub === 'string' ? s.sub : '', attach: s.attach || '', below: !!(s.look && s.look.lat < 0) };
    }).filter(function (s) { return s.parts.length || s.attach; });
    return { title: m.title, how: m.how || '', program: m.program || '', blocks: (m.blocks || []).map(function (r) { return r.map(function (b) { var a = typeof b === 'string' ? [b, null] : b; return { block: a[0], value: a[1] == null ? '' : String(a[1]) }; }); }),
      look: { lat: look.lat, lon: look.lon }, swing: (m.swing || []).map(function (w) { return { part: w.part, from: w.from, to: w.to }; }), parts: parts, steps: steps };
  }
  function fromGrid(t) {
    var M = new Builder(String(t.title || 'Модель')), bad = [];
    M.cur = { parts: [] };
    (t.parts || []).forEach(function (q) {
      var c = KIT.CAT[q.part], dir = /^[+-][xyz](@(90|180|270))?$/.test(q.rot);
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
      var o = { text: s.text || '', tip: s.text || '', parts: s.parts || [] };
      if (s.sub) o.sub = s.sub; if (s.attach) o.attach = s.attach;
      if (s.below) o.look = { lat: -24, lon: look.lon };
      return o;
    });
    m.blocks = blocks(t.blocks); m.bad = bad;
    return m;
  }
  /* Зеркальная деталь: левая рука → правая, x → −x. Форму детали не отразить, поэтому ищем поворот, который даёт то же самое */
  var SYM = {};
  function symAxis(part) {
    if (SYM[part] != null) return SYM[part];
    var g = KIT.G[part], key = function (p) { return p.map(function (v) { return typeof v === 'number' ? Math.round(v * 2) / 2 + 0 : v; }).join(); };
    var flip = function (p, i) { p = p.slice(); p[i] = -p[i]; return p; };
    var fits = [0, 2, 1].filter(function (i) {
      if (i !== 1 && Math.abs(g.b[i] + g.b[i + 3]) > 1 || i === 1 && Math.abs(g.b[1] + g.b[4]) > 1) return false;
      var same = function (list, n) { var set = {}; list.forEach(function (p) { set[key(p.slice(0, n))] = 1; }); return list.every(function (p) { return set[key(flip(p.slice(0, n), i))]; }); };
      return same(g.s, 3) && same((g.h || []).map(function (h) { return h.slice(0, 3).concat(h[3], h[4]); }), 5) && (g.s2 || []).every(function (p) { var f = flip(flip(p, i), i + 3); return g.s2.some(function (o) { return key(o) === key(f); }); });
    });
    return (SYM[part] = fits.length ? fits[0] : 0);
  }
  function mirror(q) {
    var ax = symAxis(q.part), dir = onAxle(q.part), R = KIT.parseRot(dir ? axRot(q.part, q.rot) : q.rot), M = R && R.map(function (v, n) { var r = Math.floor(n / 3), c = n % 3; return ((r === 0 ? -1 : 1) * (c === ax ? -1 : 1) * v) + 0; }), o = {};
    if (!M) return null;
    for (var k in q) o[k] = q[k];
    if (dir) {
      ['+x', '-x', '+z', '-z', '+y', '-y'].some(function (d) { return ['', '@90', '@180', '@270'].some(function (a) { var ok = KIT.parseRot(axRot(q.part, d + a)).every(function (v, i) { return v === M[i]; }); if (ok) o.rot = d + a; return ok; }); });
      o.x = -q.x + 0; return o;
    }
    var b = NOM[q.part] || KIT.G[q.part].b, w = 0; [0, 1, 2].forEach(function (i) { w += Math.abs(R[i]) * (b[i + 3] - b[i]); });
    o.rot = KIT.rotName(M); if (Array.isArray(o.rot)) return null;
    o.x = r3(-q.x - w / 20) + 0; return o;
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
  /* описания, где в справочнике KIT координаты LDraw, — теми же словами, но в сетке */
  var ABOUT = {
    '2780': 'чёрный штифт с трением: скрепляет две балки намертво, если их два рядом. В шарнире, который крутится, тормозит мотор',
    '6562': 'бежевый гладкий штифт-ось для подвижных шарниров: в сторону −направления гладкий штифт на 1 шип (деталь на нём крутится легко и не слетает), в сторону +направления ось на 1 шип. Палец кривошипа: ось в боковом отверстии шкива 4185, с другой стороны шкива её запирает полувтулка 32123a; палец, шкив и полувтулку ставь одним шагом, потом они вместе надеваются на ось',
    '18651': 'штифт-ось длиной 3: в сторону −направления штифт с трением на 1 шип (сидит в балке намертво), в сторону +направления гладкая ось на 2 шипа: на неё надень рычаг или лапу и запри втулкой 3713. x, z, h — середина всей длины: она на полшипа дальше границы штифта и оси', '3706': 'ось 6', '3737': 'ось 10', '4519': 'ось 3', '32062': 'ось 2', '44294': 'ось 7', '87083': 'ось 4 с упором на конце (+ направление)',
    '6588': 'прозрачный редуктор: внутри лежит червяк 32905, над ним шестерёнка 3648b. При rot I червяк вдоль x, при Y90 — вдоль z. Ставь его на пластину 3709b, которая лежит на высоте низа мотора: тогда червяк точно напротив выхода мотора',
    '21980': 'мотор. Выход — крестовое отверстие на стороне z=0 (при rot I), ось вставляется спереди и выходит в сторону -z. Провод выходит с другой стороны, посередине у самого верха: там (z от 6 до 7, посередине ширины, верхние 2 пластины высоты) должно быть пусто, а дальше — проход к разъёмам хаба. Он шире своего основания: выше h + 1,5 бока выступают на полшипа (занято 3 шипа по ширине), поэтому стенки ставь в шипе от него или ниже',
    '44728': 'уголок: сверху 2 шипа, а на стороне -z вертикальная стенка вниз с четырьмя боковыми шипами', '4185': 'прозрачный шкив; с резинкой 2815 в той же точке это узкое колесо радиусом 1,9 шипа, в его боковые отверстия вставляются штифты-кривошипы',
    '32198': 'коническая 20 зубьев, только под 90°', '32530': 'пластина 1×2 со стойкой и круглым отверстием вдоль z ровно на высоте оси мотора', '32905': 'червяк, длина 2 шипа',
    '42022': 'скруглённый кирпич 1×6: высокий край у +z, плавно спускается к -z', '50950': 'скруглённый скос 1×3 без шипов: высокий край у +z, низкий у -z', '55982': 'диск колеса (на него шина 92402 или 56891 в ту же точку с тем же rot)', '56891': 'широкая шина для диска 55982',
    '57909': 'кирпич 2×2 с шаром на стороне +x', '92013': 'прозрачный кирпич 2×2 с чашкой под шар на стороне +x', '17114': 'кирпич 2×2 с двумя шарами по сторонам x', '87087': 'кирпич 1×1 с шипом сбоку, на стороне -z', '4287b': 'перевёрнутый скос 1×3, снизу держится одним шипом у +z', '3665a': 'перевёрнутый скос 1×2, снизу держится одним шипом у +z',
    '19071c01': 'смартхаб — самая большая деталь. Кнопка ближе к стороне z=0, разъёмы на стороне z=8, на 7–8 пластин выше низа: перед ними 2 пустых шипа и проход для руки. По бокам полки на 1 шип шире корпуса на высоте 3–6: рядом с хабом туда детали не ставь',
    '59443': 'соединитель двух осей в одну линию', '32474': 'шарик с крестовым отверстием', '32524': 'балка 7 без шипов', '32526': 'угловая балка 3×5', '32123a': 'полувтулка', '3700': 'балка-кирпич 1×2: 1 круглое отверстие', '29219': 'трубка-соединитель штифтов',
    '60474': 'круглая пластина 4×4, щёлкает на основание 61485 и крутится', '61485': 'основание поворотного круга 4×4: сверху только 60474 в те же x, z и на 1 выше', '20841': 'датчик наклона. Провод выходит с торца, где вырез: оставь за ним пустой шип',
    '20844': 'датчик расстояния 2×4, «глаза» смотрят в +x (при rot I). Провод выходит сзади, на стороне −x, посередине: оставь за ним пустой шип и проход к хабу'
  };
  var NOT_FOR_AI = { '3743': 1 };
  /* справочник деталей в сетке: размеры при повороте I, шипы и отверстия — от угла детали */
  function catalog() {
    var rows = [];
    Object.keys(KIT.CAT).forEach(function (id) {
      var g = KIT.G[id], c = KIT.CAT[id]; if (!g || FLEX[c.t] || NOT_FOR_AI[id]) return;
      var cols = Object.keys(KIT.SET).filter(function (k) { return k.split(':')[0] === id; }).map(function (k) { var col = k.split(':')[1]; return col + ' ' + (KIT.COLOR_NAMES[col] || '') + ' ×' + KIT.SET[k]; });
      if (!cols.length) return;
      var s = id + ' — ' + (ABOUT[id] || c.d) + '. Цвета: ' + cols.join(', ') + '.', b = NOM[id] || g.b, ax = 'xyz';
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
      var n = 0; MODELS_[k].words.forEach(function (w) { if (new RegExp('[^а-яa-z]' + w.replace(/ё/g, 'е')).test(t)) n += w.length; });
      if (n > top) { top = n; best = k; }
    });
    return best;
  }
  return { make: make, rows: rows, race: RACE, mirror: mirror, axRot: axRot, NOT_FOR_AI: NOT_FOR_AI, toGrid: toGrid, fromGrid: fromGrid, catalog: catalog, onAxle: onAxle, find: find, def: def, hole: hole, get: get, all: function () { return ORDER.map(function (k) { return MODELS_[k]; }); }, info: function (k) { return MODELS_[k]; }, C: C };
})();

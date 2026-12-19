/* WeDo 3.0 — генераторы моделей для инструкций сборки.
   Каждый генератор по параметрам собирает модель из деталей набора WeDo 2.0
   (координаты LDraw: 1 шип = 20, кирпич = 24, пластина = 8, ось Y смотрит вниз)
   и сразу делит её на шаги. */
var MODELS = (function () {
  'use strict';

  /* Повороты вокруг вертикали (строки матрицы LDraw) */
  var ROT = {
    I: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    Y90: [0, 0, -1, 0, 1, 0, 1, 0, 0],   /* длинная сторона детали X → вдоль Z */
    Y180: [-1, 0, 0, 0, 1, 0, 0, 0, -1],
    Y270: [0, 0, 1, 0, 1, 0, -1, 0, 0]
  };
  function P(id, color, x, y, z, rot) { return { id: id, color: color, m: [x, y, z].concat(ROT[rot || 'I']) }; }

  /* Названия деталей по-русски (остальные берутся из библиотеки LDraw) */
  var NAMES = {
    '19071': 'Смартхаб WeDo 2.0', '21980': 'Мотор WeDo 2.0', '20841': 'Датчик наклона', '20844': 'Датчик расстояния',
    '3702': 'Балка-кирпич 1×8 с отверстиями', '3701': 'Балка-кирпич 1×4 с отверстиями', '3894': 'Балка-кирпич 1×6 с отверстиями',
    '3700': 'Балка-кирпич 1×2 с отверстием', '3895': 'Балка-кирпич 1×12 с отверстиями',
    '3460': 'Пластина 1×8', '3666': 'Пластина 1×6', '3710': 'Пластина 1×4', '3023': 'Пластина 1×2', '3024': 'Пластина 1×1',
    '3034': 'Пластина 2×8', '3795': 'Пластина 2×6', '3020': 'Пластина 2×4', '3022': 'Пластина 2×2', '3032': 'Пластина 4×6',
    '3705': 'Ось 4', '4519': 'Ось 3', '3706': 'Ось 6', '3707': 'Ось 8', '3708': 'Ось 12', '32073': 'Ось 5',
    '55982': 'Диск колеса', '56898': 'Шина', '3713': 'Втулка', '3648b': 'Шестерёнка 24 зуба', '3649': 'Шестерёнка 40 зубьев',
    '3647': 'Шестерёнка 8 зубьев', '3001': 'Кирпич 2×4', '3003': 'Кирпич 2×2', '3004': 'Кирпич 1×2', '3005': 'Кирпич 1×1',
    '3622': 'Кирпич 1×3', '3010': 'Кирпич 1×4', '3009': 'Кирпич 1×6', '3008': 'Кирпич 1×8', '3039': 'Скос 2×2',
    '3040b': 'Скос 1×2', '3068b': 'Плитка 2×2', '3069b': 'Плитка 1×2', '3062b': 'Круглый кирпич 1×1'
  };
  function name(id, part) { return NAMES[id] || (part && part.n ? part.n.replace(/^[~=_]+/, '') : id); }

  /* Цвета, из которых можно выбирать */
  var PALETTE = [4, 1, 14, 2, 15, 0, 25, 71, 72, 73, 27, 5];

  /* ---------- Машинка ----------
     Две балки 1×8, мотор между ними крутит заднее левое колесо прямо своей осью. */
  function car(o) {
    var c = o.color, a = o.accent, w = o.wheel;
    var steps = [];
    steps.push({ text: 'Собери левую балку: на балку с отверстиями положи две пластины 1×8.',
      parts: [P('3702', a, 0, 0, -70), P('3460', c, 0, -8, -70), P('3460', c, 0, -16, -70)] });
    steps.push({ text: 'Точно так же собери правую балку.',
      parts: [P('3702', a, 0, 0, 70), P('3460', c, 0, -8, 70), P('3460', c, 0, -16, 70)] });
    steps.push({ text: 'Соедини балки сверху четырьмя пластинами 2×8.',
      parts: [-60, -20, 20, 60].map(function (x) { return P('3034', c, x, -24, 0, 'Y90'); }) });
    steps.push({ text: 'Прижми мотор снизу к пластинам. Дырка для оси смотрит на левую балку.',
      parts: [P('21980', 71, 60, -16, -40)], look: { lat: -25, lon: 30 } });
    steps.push({ text: 'Вставь ось 4 через балку прямо в мотор, а с другой стороны — ось 3.',
      parts: [P('3705', 71, 60, 10, -80, 'Y90'), P('4519', 71, 60, 10, 90, 'Y90')] });
    steps.push({ text: 'Надень шины на диски и поставь задние колёса.',
      parts: [P('55982', w, 60, 10, -100), P('56898', 0, 60, 10, -100), P('55982', w, 60, 10, 100, 'Y180'), P('56898', 0, 60, 10, 100, 'Y180')] });
    steps.push({ text: 'Проведи длинную ось 12 через обе балки спереди и надень передние колёса.',
      parts: [P('3708', 71, -60, 10, 0, 'Y90'), P('55982', w, -60, 10, -100), P('56898', 0, -60, 10, -100),
        P('55982', w, -60, 10, 100, 'Y180'), P('56898', 0, -60, 10, 100, 'Y180')] });
    steps.push({ text: 'Поставь смартхаб назад, кнопкой вверх.', parts: [P('19071', 15, 40, -60, 0)] });
    if (o.sensor === 'distance') {
      steps.push({ text: 'Спереди поставь датчик расстояния: «глаза» смотрят вперёд.', parts: [P('20844', 15, -40, -48, 0, 'Y180')] });
    } else {
      steps.push({ text: 'Собери капот: кирпич 2×4, сверху скос и плитка.',
        parts: [P('3001', c, -40, -48, 0, 'Y90'), P('3039', a, -60, -72, 0, 'Y270'), P('3068b', a, -20, -72, 0)] });
    }
    if (o.spoiler) {
      steps.push({ text: 'Сделай спойлер: два кирпича 1×1 на хаб, сверху пластина 1×6.',
        parts: [P('3005', a, 70, -84, -30), P('3005', a, 70, -84, 30), P('3666', c, 70, -92, 0, 'Y90')] });
    }
    return {
      title: o.title || 'Машинка', steps: steps, look: { lat: 28, lon: 40 },
      finish: 'Подключи кабель мотора к хабу' + (o.sensor === 'distance' ? ', а датчик — во второй порт' : '') +
        '. Собери программу: блок мотора по часовой — машинка едет.' +
        (o.sensor === 'distance' ? ' С блоком «Когда близко» она остановится перед стеной.' : '')
    };
  }

  /* ---------- Вертушка ----------
     Мотор стоит на хабе, на его оси — шестерёнка или колесо. */
  function fan(o) {
    var c = o.color, a = o.accent;
    var steps = [];
    steps.push({ text: 'Положи смартхаб кнопкой вверх.', parts: [P('19071', 15, 0, 0, 0)] });
    steps.push({ text: 'Поставь мотор на хаб, дырка для оси смотрит вперёд, к краю хаба.', parts: [P('21980', 71, 0, -56, -60)] });
    steps.push({ text: 'Вставь ось 4 в мотор.', parts: [P('3705', 71, 0, -30, -100, 'Y90')] });
    var rotor;
    if (o.rotor === 'wheel') rotor = [P('55982', c, 0, -30, -112, 'Y180'), P('56898', 0, 0, -30, -112, 'Y180')];
    else if (o.rotor === 'gear24') rotor = [P('3648b', c, 0, -30, -116)];
    else rotor = [P('3649', c, 0, -30, -116)];
    steps.push({ text: o.rotor === 'wheel' ? 'Надень шину на диск и посади колесо на ось.' : 'Надень шестерёнку на ось.', parts: rotor });
    steps.push({ text: 'Закрепи всё втулкой на конце оси.', parts: [P('3713', a, 0, -30, -130)] });
    if (o.sensor === 'distance') {
      steps.push({ text: 'Поставь датчик расстояния за мотором. «Глаза» смотрят вбок.', parts: [P('20844', 15, 0, -24, 60)] });
    } else {
      steps.push({ text: 'Укрась вертушку: кирпич 2×4 за мотором и скос сверху.',
        parts: [P('3001', a, 0, -24, 60), P('3039', c, -20, -48, 60, 'Y180'), P('3039', c, 20, -48, 60)] });
    }
    if (o.sensor === 'tilt') {
      steps.push({ text: 'Отдельно собери пульт: кирпич 2×4 и датчик наклона сверху.',
        parts: [P('3001', a, 0, 12, 200), P('20841', 15, 0, -12, 200)], look: { lat: 28, lon: 40 } });
    }
    return {
      title: o.title || 'Вертушка', steps: steps, look: { lat: 26, lon: -40 },
      finish: 'Подключи мотор к хабу' + (o.sensor ? ' и датчик во второй порт' : '') + '. Открой пример «Вентилятор» — вертушка закрутится.' +
        (o.sensor === 'distance' ? ' Поднеси руку к датчику и запусти строку «Когда близко».' : '') +
        (o.sensor === 'tilt' ? ' Наклоняй пульт и меняй силу мотора блоком «Когда наклон».' : '')
    };
  }

  /* ---------- Домик / башня из кирпичей ----------
     Стены перевязаны «кирпичной кладкой»: углы и швы чередуются через ряд. */
  var BRICK = { 1: '3005', 2: '3004', 3: '3622', 4: '3010', 6: '3009', 8: '3008' };
  var PLATE2 = { 4: '3020', 6: '3795', 8: '3034' };
  function fill(n, odd) {
    var out = [], left = n;
    if (odd && n >= 3) { out.push(n === 3 ? 1 : 2); left -= out[0]; }
    while (left > 0) {
      var s = [4, 3, 2, 1].filter(function (k) { return k <= left && !(left - k === 0 && false); })[0];
      if (left === 5) s = 3;
      out.push(s); left -= s;
    }
    return out;
  }
  function house(o) {
    var W = o.w, D = o.d, H = o.h, c = o.color, a = o.accent;
    var x0 = -W * 10 + 10, z0 = -D * 10 + 10;
    var X = function (i) { return x0 + 20 * i; }, Z = function (k) { return z0 + 20 * k; };
    var steps = [];
    var base = [];
    for (var r = 0; r < D / 2; r++) base.push(P(PLATE2[W], o.base, 0, 0, Z(2 * r) + 10));
    steps.push({ text: 'Положи рядом ' + base.length + ' пластины — это пол.', parts: base });
    var door = o.door ? Math.floor((W - 2) / 2) : -1;
    function seg(list, from, to, fixed, along, y, odd, color) {
      /* ряд кирпичей вдоль X (along='x', fixed = номер ряда z) или вдоль Z */
      var cells = [];
      for (var i = from; i <= to; i++) cells.push(i);
      var runs = [], cur = [];
      cells.forEach(function (i) {
        var hole = along === 'x' && fixed === 0 && door >= 0 && y < 3 && (i === door || i === door + 1);
        if (hole) { if (cur.length) runs.push(cur); cur = []; } else cur.push(i);
      });
      if (cur.length) runs.push(cur);
      runs.forEach(function (run) {
        var pos = run[0];
        fill(run.length, odd).forEach(function (len) {
          var mid = pos + (len - 1) / 2, id = BRICK[len];
          if (along === 'x') list.push(P(id, color, X(mid), -24 * (y + 1), Z(fixed)));
          else list.push(P(id, color, X(fixed), -24 * (y + 1), Z(mid), 'Y90'));
          pos += len;
        });
      });
    }
    for (var y = 0; y < H; y++) {
      var row = [], odd = y % 2 === 1;
      var col = (o.stripes && y % 2 === 1) ? a : c;
      if (!odd) {
        seg(row, 0, W - 1, 0, 'x', y, false, col); seg(row, 0, W - 1, D - 1, 'x', y, false, col);
        seg(row, 1, D - 2, 0, 'z', y, false, col); seg(row, 1, D - 2, W - 1, 'z', y, false, col);
      } else {
        seg(row, 0, D - 1, 0, 'z', y, true, col); seg(row, 0, D - 1, W - 1, 'z', y, true, col);
        seg(row, 1, W - 2, 0, 'x', y, true, col); seg(row, 1, W - 2, D - 1, 'x', y, true, col);
      }
      steps.push({ text: y === 0 ? 'Построй первый ряд стен' + (door >= 0 ? ', спереди оставь место для двери.' : '.') :
        (y === 3 && door >= 0 ? 'Над дверью кирпич ложится мостиком.' : 'Ряд ' + (y + 1) + ': швы не должны совпадать с рядом ниже.'), parts: row });
    }
    var roof = [];
    for (var q = 0; q < D / 2; q++) roof.push(P(PLATE2[W], o.roof, 0, -24 * H - 8, Z(2 * q) + 10));
    steps.push({ text: 'Накрой стены крышей из пластин.', parts: roof });
    var top = [];
    top.push(P('3004', a, X(W - 2) + 10, -24 * H - 32, Z(1)), P('3004', a, X(W - 2) + 10, -24 * H - 56, Z(1), 'I'));
    if (o.antenna) top.push(P('3062b', 14, X(1), -24 * H - 32, Z(D - 2)));
    steps.push({ text: o.antenna ? 'Труба и лампочка на крыше — готово!' : 'Поставь трубу на крышу.', parts: top });
    return {
      title: o.title || (H >= 7 ? 'Башня' : 'Домик'), steps: steps, look: { lat: 30, lon: 35 }, maxPerStep: 12,
      finish: 'Это постройка без мотора. Поставь рядом хаб и запрограммируй лампу: пусть в домике горит свет.'
    };
  }

  /* ---------- Список генераторов и их настройки ---------- */
  var KINDS = [
    { id: 'car', name: 'Машинка', make: car, def: { color: 4, accent: 72, wheel: 15, sensor: 'distance', spoiler: true },
      opts: [
        { key: 'color', label: 'Цвет кузова', type: 'color' },
        { key: 'accent', label: 'Цвет балок', type: 'color' },
        { key: 'sensor', label: 'Спереди', type: 'choice', items: [['distance', 'Датчик расстояния'], ['none', 'Капот']] },
        { key: 'spoiler', label: 'Спойлер', type: 'choice', items: [[true, 'Есть'], [false, 'Нет']] }
      ] },
    { id: 'fan', name: 'Вертушка', make: fan, def: { color: 14, accent: 4, rotor: 'gear40', sensor: 'distance' },
      opts: [
        { key: 'rotor', label: 'Что крутится', type: 'choice', items: [['gear40', 'Шестерёнка 40'], ['gear24', 'Шестерёнка 24'], ['wheel', 'Колесо']] },
        { key: 'color', label: 'Цвет', type: 'color' },
        { key: 'sensor', label: 'Датчик', type: 'choice', items: [['distance', 'Расстояния'], ['tilt', 'Наклона (пульт)'], ['none', 'Без датчика']] }
      ] },
    { id: 'house', name: 'Домик', make: house, def: { w: 6, d: 4, h: 4, color: 4, accent: 15, base: 2, roof: 1, door: true, stripes: false, antenna: true },
      opts: [
        { key: 'w', label: 'Ширина', type: 'choice', items: [[4, '4'], [6, '6'], [8, '8']] },
        { key: 'd', label: 'Глубина', type: 'choice', items: [[4, '4'], [6, '6'], [8, '8']] },
        { key: 'h', label: 'Этажность (ряды)', type: 'choice', items: [[3, '3'], [4, '4'], [6, '6'], [9, '9']] },
        { key: 'color', label: 'Стены', type: 'color' },
        { key: 'roof', label: 'Крыша', type: 'color' },
        { key: 'stripes', label: 'Полоски', type: 'choice', items: [[false, 'Нет'], [true, 'Да']] },
        { key: 'door', label: 'Дверь', type: 'choice', items: [[true, 'Есть'], [false, 'Нет']] }
      ] }
  ];
  function kind(id) { return KINDS.filter(function (k) { return k.id === id; })[0]; }

  /* ---------- Запрос словами: «красная машинка без датчика» ---------- */
  var COLOR_WORDS = [[/красн/, 4], [/син/, 1], [/ж[её]лт/, 14], [/зел[её]н/, 2], [/бел/, 15], [/ч[её]рн/, 0], [/оранж/, 25],
    [/сер/, 71], [/голуб/, 73], [/салат/, 27], [/розов/, 5]];
  function parseRequest(text) {
    var t = ' ' + text.toLowerCase().replace(/ё/g, 'е') + ' ';
    var k = null, o = {};
    if (/машин|авто|тачк|гонк|джип|багги|car/.test(t)) k = 'car';
    else if (/вентил|вертуш|пропел|мельниц|карусел|юла|fan/.test(t)) k = 'fan';
    else if (/дом|избуш|башн|замок|гараж|house|tower/.test(t)) k = 'house';
    if (!k) return null;
    /* цвета по порядку упоминания */
    var found = [];
    COLOR_WORDS.forEach(function (cw) { var m = t.search(cw[0]); if (m >= 0) found.push([m, cw[1]]); });
    found.sort(function (x, y) { return x[0] - y[0]; });
    if (found[0]) o.color = found[0][1];
    if (found[1]) { o.accent = found[1][1]; if (k === 'house') o.roof = found[1][1]; }
    var no = /без\s+(датчик|сенсор)/.test(t);
    if (k === 'car') {
      if (no || /капот/.test(t)) o.sensor = 'none'; else if (/датчик|сенсор|видит|глаз|стоп|расстоян/.test(t)) o.sensor = 'distance';
      if (/без\s+спойлер/.test(t)) o.spoiler = false; else if (/спойлер|крыл/.test(t)) o.spoiler = true;
    }
    if (k === 'fan') {
      if (/колес/.test(t)) o.rotor = 'wheel'; else if (/24|маленьк/.test(t)) o.rotor = 'gear24'; else if (/шестер|40|больш/.test(t)) o.rotor = 'gear40';
      if (no) o.sensor = 'none'; else if (/наклон|пульт/.test(t)) o.sensor = 'tilt'; else if (/расстоян|рук|близк/.test(t)) o.sensor = 'distance';
    }
    if (k === 'house') {
      if (/башн/.test(t)) { o.w = 4; o.d = 4; o.h = 9; o.door = false; }
      if (/больш|широк/.test(t)) { o.w = 8; o.d = 6; }
      if (/маленьк|мини|крошечн/.test(t)) { o.w = 4; o.d = 4; o.h = 3; }
      if (/высок/.test(t)) o.h = 9;
      if (/полос/.test(t)) o.stripes = true;
      if (/без\s+двер/.test(t)) o.door = false;
    }
    return { kind: k, opts: o };
  }

  /* Модель → плоский список деталей с номерами шагов, плюс «длинные» шаги режутся на части */
  function build(kindId, opts) {
    var k = kind(kindId);
    var o = {};
    Object.keys(k.def).forEach(function (key) { o[key] = k.def[key]; });
    Object.keys(opts || {}).forEach(function (key) { o[key] = opts[key]; });
    var m = k.make(o);
    m.kind = kindId; m.opts = o;
    return m;
  }

  /* Шаги для чужой модели без «0 STEP»: снизу вверх слоями, не больше 6 деталей за шаг */
  function autoSteps(items, parts) {
    function bottom(it) {
      var p = parts[it.id]; if (!p) return it.m[1];
      var b = p.b, m = it.m, best = -1e9;
      [b[0], b[3]].forEach(function (x) { [b[1], b[4]].forEach(function (y) { [b[2], b[5]].forEach(function (z) {
        var wy = m[1] + m[6] * x / 10 + m[7] * y / 10 + m[8] * z / 10; if (wy > best) best = wy;
      }); }); });
      return best;
    }
    var list = items.map(function (it, i) { return { it: it, y: bottom(it), i: i }; });
    list.sort(function (a, b) { return Math.abs(b.y - a.y) > 4 ? b.y - a.y : a.i - b.i; });
    var steps = [], cur = [], lastY = null;
    list.forEach(function (e) {
      if (cur.length && (cur.length >= 6 || Math.abs(e.y - lastY) > 4)) { steps.push({ parts: cur }); cur = []; }
      cur.push(e.it); lastY = e.y;
    });
    if (cur.length) steps.push({ parts: cur });
    return steps;
  }

  return { KINDS: KINDS, kind: kind, build: build, parseRequest: parseRequest, autoSteps: autoSteps, name: name, PALETTE: PALETTE, P: P };
})();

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

  /* ---------- Электроника: что выбрано и как подключить ---------- */
  function devices(o) { return (o.motor ? 1 : 0) + (o.dist ? 1 : 0) + (o.tilt ? 1 : 0); }
  function wiring(o, what) {
    var list = [];
    if (o.motor) list.push('мотор');
    if (o.dist) list.push('датчик расстояния');
    if (o.tilt) list.push('датчик наклона');
    if (!list.length) return 'В модели нет электроники: она собирается просто как игрушка.';
    if (!o.hub) return 'Подключи ' + list.join(' и ') + ' к смартхабу, без него электроника не заработает.';
    var t = 'Подключи к хабу ' + list.slice(0, 2).join(' и ') + '.';
    if (list.length > 2) t += ' У хаба только два порта, поэтому ' + list[2] + ' подключай вместо одного из них.';
    return t + ' ' + what;
  }
  /* Пульт: кирпич 2×4 и датчик наклона на нём, стоит отдельно от модели */
  function tiltRemote(x, y, z, a) {
    return { text: 'Отдельно собери пульт: кирпич 2×4, сверху датчик наклона.', parts: [P('3001', a, x, y, z), P('20841', 15, x, y - 24, z)] };
  }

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
    if (o.motor) {
      steps.push({ text: 'Прижми мотор снизу к пластинам. Дырка для оси смотрит на левую балку.',
        parts: [P('21980', 71, 60, -16, -40)], look: { lat: -25, lon: 30 } });
      steps.push({ text: 'Вставь ось 4 через балку прямо в мотор, а с другой стороны — ось 3.',
        parts: [P('3705', 71, 60, 10, -80, 'Y90'), P('4519', 71, 60, 10, 90, 'Y90')] });
    } else {
      steps.push({ text: 'Проведи ось 12 через обе балки сзади.', parts: [P('3708', 71, 60, 10, 0, 'Y90')] });
    }
    steps.push({ text: 'Надень шины на диски и поставь задние колёса.',
      parts: [P('55982', w, 60, 10, -100), P('56898', 0, 60, 10, -100), P('55982', w, 60, 10, 100, 'Y180'), P('56898', 0, 60, 10, 100, 'Y180')] });
    steps.push({ text: 'Проведи длинную ось 12 через обе балки спереди и надень передние колёса.',
      parts: [P('3708', 71, -60, 10, 0, 'Y90'), P('55982', w, -60, 10, -100), P('56898', 0, -60, 10, -100),
        P('55982', w, -60, 10, 100, 'Y180'), P('56898', 0, -60, 10, 100, 'Y180')] });
    var top = -24;
    if (o.hub) { steps.push({ text: 'Поставь смартхаб назад, кнопкой вверх.', parts: [P('19071', 15, 40, -60, 0)] }); top = -60; }
    else steps.push({ text: 'Сзади поставь кирпич 2×4 — это кабина.', parts: [P('3001', a, 40, -48, 0, 'Y90')] });
    if (o.dist) {
      steps.push({ text: 'Спереди поставь датчик расстояния: «глаза» смотрят вперёд.', parts: [P('20844', 15, -40, -48, 0, 'Y180')] });
    } else {
      steps.push({ text: 'Собери капот: кирпич 2×4, сверху скос и плитка.',
        parts: [P('3001', c, -40, -48, 0, 'Y90'), P('3039', a, -60, -72, 0, 'Y270'), P('3068b', a, -20, -72, 0)] });
    }
    if (o.spoiler) {
      var sy = o.hub ? top - 24 : -48;
      steps.push({ text: 'Сделай спойлер: два кирпича 1×1, сверху пластина 1×6.',
        parts: [P('3005', a, 70, sy, -30), P('3005', a, 70, sy, 30), P('3666', c, 70, sy - 8, 0, 'Y90')] });
    }
    if (o.tilt) steps.push(tiltRemote(0, 40, -230, a));
    var what = o.motor ? 'Мотор по часовой — машинка едет.' : '';
    if (o.motor && o.dist) what += ' С блоком «Когда близко» она остановится перед стеной.';
    if (o.motor && o.tilt) what += ' Наклоняй пульт и запускай мотор блоком «Когда наклон».';
    return { title: o.title || 'Машинка', steps: steps, look: { lat: 28, lon: 40 }, finish: wiring(o, what) };
  }

  /* ---------- Вертушка ----------
     Мотор стоит на хабе (или на пластинах), на его оси — шестерёнка или колесо.
     Без мотора ось держит балка с отверстиями, и крутить можно рукой.
     dx, dy, dz сдвигают всю постройку: так её же ставят рядом с домиком. */
  function fanSteps(o, dx, dy, dz, house) {
    var c = o.color, a = o.accent, steps = [];
    function M(id, col, x, y, z, r) { return P(id, col, x + dx, y + dy, z + dz, r); }
    if (o.hub) steps.push({ text: 'Положи смартхаб кнопкой вверх.', parts: [M('19071', 15, 0, 0, 0)] });
    else steps.push({ text: 'Положи рядом две пластины 2×8 — это основа.', parts: [M('3034', a, -20, 0, 0, 'Y90'), M('3034', a, 20, 0, 0, 'Y90')] });
    var ay;
    if (house && !o.motor) {
      /* у домика без мотора на основе стоят только датчики */
    } else if (o.motor) {
      steps.push({ text: 'Поставь мотор сверху: дырка для оси смотрит вперёд, к краю.', parts: [M('21980', 71, 0, -56, -60)] });
      ay = -30;
      steps.push({ text: 'Вставь ось 4 в мотор.', parts: [M('3705', 71, 0, ay, -100, 'Y90')] });
    } else {
      steps.push({ text: 'Поставь спереди кирпич 1×4, а на него балку 1×4 с отверстиями.', parts: [M('3010', a, 0, -24, -70), M('3701', c, 0, -48, -70)] });
      ay = -38;
      steps.push({ text: 'Вставь ось 4 в среднее отверстие балки.', parts: [M('3705', 71, 0, ay, -100, 'Y90')] });
    }
    var rotor;
    if (house && !o.motor) rotor = null;
    else if (o.rotor === 'wheel') rotor = [M('55982', c, 0, ay, -112, 'Y180'), M('56898', 0, 0, ay, -112, 'Y180')];
    else if (o.rotor === 'gear24') rotor = [M('3648b', c, 0, ay, -116)];
    else rotor = [M('3649', c, 0, ay, -116)];
    if (rotor) {
      steps.push({ text: o.rotor === 'wheel' ? 'Надень шину на диск и посади колесо на ось.' : 'Надень шестерёнку на ось.', parts: rotor });
      steps.push({ text: 'Закрепи всё втулкой на конце оси.', parts: [M('3713', a, 0, ay, -130)] });
    }
    if (house && !o.dist) { /* без украшений */ } else if (o.dist) steps.push({ text: 'Поставь датчик расстояния сзади. «Глаза» смотрят вбок.', parts: [M('20844', 15, 0, -24, 60)] });
    else steps.push({ text: 'Укрась: кирпич 2×4 сзади и два скоса сверху.',
      parts: [M('3001', a, 0, -24, 60), M('3039', c, -20, -48, 60, 'Y180'), M('3039', c, 20, -48, 60)] });
    if (o.tilt) {
      var tr = house ? tiltRemote(110, 12, 40, a) : tiltRemote(0, 12, 200, a);
      tr.parts = tr.parts.map(function (p) { p.m[0] += dx; p.m[1] += dy; p.m[2] += dz; return p; });
      steps.push(tr);
    }
    return steps;
  }
  function fan(o) {
    var steps = fanSteps(o, 0, o.hub ? 0 : 28, 0);
    var what = o.motor ? 'Открой пример «Вентилятор» — вертушка закрутится.' : 'Без мотора вертушку крутят рукой.';
    if (o.motor && o.dist) what += ' Поднеси руку к датчику и запусти строку «Когда близко».';
    if (o.motor && o.tilt) what += ' Наклоняй пульт и меняй силу мотора блоком «Когда наклон».';
    return { title: o.title || 'Вертушка', steps: steps, look: { lat: 26, lon: -40 }, finish: wiring(o, what) };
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
    var what = '';
    if (o.hub || devices(o)) {
      var mod = fanSteps({ hub: o.hub, motor: o.motor, dist: o.dist, tilt: o.tilt, rotor: 'gear40', color: a, accent: c },
        W * 10 + 60, (o.hub ? 0 : 28) - 28, 0, true);
      mod[0].text = o.hub ? 'Рядом с домиком положи смартхаб — это пульт управления.' : 'Рядом с домиком положи две пластины 2×8.';
      steps = steps.concat(mod);
      what = (o.hub ? 'Запрограммируй лампу хаба: пусть в домике горит свет.' : '') +
        (o.motor ? ' Мотор крутит шестерёнку — это флюгер.' : '') +
        (o.dist ? ' С датчиком расстояния и блоком «Когда близко» получится сигнализация.' : '');
    }
    return {
      title: o.title || (H >= 7 ? 'Башня' : 'Домик'), steps: steps, look: { lat: 30, lon: 35 }, maxPerStep: 12,
      finish: devices(o) || o.hub ? wiring(o, what.trim()) : 'Это постройка без электроники. Поставь рядом хаб и запрограммируй лампу: пусть в домике горит свет.'
    };
  }

  /* ---------- Список генераторов и их настройки ---------- */
  var KINDS = [
    { id: 'car', name: 'Машинка', make: car, def: { color: 4, accent: 72, wheel: 15, hub: true, motor: true, dist: true, tilt: false, spoiler: true },
      opts: [
        { key: 'electro', label: 'Электроника', type: 'toggles', items: [['hub', 'Смартхаб'], ['motor', 'Мотор'], ['dist', 'Датчик расстояния'], ['tilt', 'Датчик наклона']] },
        { key: 'color', label: 'Цвет кузова', type: 'color' },
        { key: 'accent', label: 'Цвет балок', type: 'color' },
        { key: 'spoiler', label: 'Спойлер', type: 'choice', items: [[true, 'Есть'], [false, 'Нет']] }
      ] },
    { id: 'fan', name: 'Вертушка', make: fan, def: { color: 14, accent: 4, rotor: 'gear40', hub: true, motor: true, dist: true, tilt: false },
      opts: [
        { key: 'electro', label: 'Электроника', type: 'toggles', items: [['hub', 'Смартхаб'], ['motor', 'Мотор'], ['dist', 'Датчик расстояния'], ['tilt', 'Датчик наклона']] },
        { key: 'rotor', label: 'Что крутится', type: 'choice', items: [['gear40', 'Шестерёнка 40'], ['gear24', 'Шестерёнка 24'], ['wheel', 'Колесо']] },
        { key: 'color', label: 'Цвет', type: 'color' }
      ] },
    { id: 'house', name: 'Домик', make: house, def: { w: 6, d: 4, h: 4, color: 4, accent: 15, base: 2, roof: 1, door: true, stripes: false, antenna: true, hub: false, motor: false, dist: false, tilt: false },
      opts: [
        { key: 'electro', label: 'Электроника', type: 'toggles', items: [['hub', 'Смартхаб'], ['motor', 'Мотор'], ['dist', 'Датчик расстояния'], ['tilt', 'Датчик наклона']] },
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
    /* электроника: «без мотора», «со всеми датчиками», «с датчиком наклона» */
    if (/вс[а-я]*\s+(датчик|сенсор)|вс[а-я]*\s+электрон|полн[а-я]*\s+набор|обоими/.test(t)) { o.hub = o.motor = o.dist = o.tilt = true; }
    if (/без\s+(датчиков|сенсоров|электрон)|без\s+датчика(?!\s+(расстоян|наклон))/.test(t)) { o.dist = o.tilt = false; }
    if (/без\s+электрон/.test(t)) { o.hub = o.motor = false; }
    if (/без\s+(хаба|смартхаба|смарт-хаба)/.test(t)) o.hub = false; else if (/хаб/.test(t)) o.hub = true;
    if (/без\s+мотор/.test(t)) o.motor = false; else if (/мотор|двигат|ехал|езд|крут/.test(t)) o.motor = true;
    if (/без\s+(датчика\s+)?расстоян/.test(t)) o.dist = false; else if (/расстоян|движени|видит|глаз|близк|сигнализ|охран/.test(t)) o.dist = true;
    if (/без\s+(датчика\s+)?наклон|без\s+пульт/.test(t)) o.tilt = false; else if (/наклон|пульт/.test(t)) o.tilt = true;
    if (k === 'car') {
      if (/капот/.test(t)) o.dist = false;
      if (/без\s+спойлер/.test(t)) o.spoiler = false; else if (/спойлер|крыл/.test(t)) o.spoiler = true;
    }
    if (k === 'fan') {
      if (/колес/.test(t)) o.rotor = 'wheel'; else if (/24|маленьк/.test(t)) o.rotor = 'gear24'; else if (/шестер|40|больш/.test(t)) o.rotor = 'gear40';
    }
    if (k === 'house' && (o.motor || o.dist || o.tilt) && o.hub == null) o.hub = true;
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

  return { KINDS: KINDS, kind: kind, devices: devices, build: build, parseRequest: parseRequest, autoSteps: autoSteps, name: name, PALETTE: PALETTE, P: P };
})();

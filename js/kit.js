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
  fix('19071c01', function (g) { g.h = [[-50, 34, -20, 0, 'r', -60, -40], [-50, 34, 0, 0, 'r', -60, -40], [-50, 34, 20, 0, 'r', -60, -40], [50, 34, -20, 0, 'r', 40, 60], [50, 34, 0, 0, 'r', 40, 60], [50, 34, 20, 0, 'r', 40, 60]]; g.boxes = [[-40, 0, -80, 40, 72, 80], [-60, 24, -40, 60, 48, 40]]; g.foot = [-40, -80, 40, 80]; g.feet = [[48, -60, -40, -40, 40], [48, 40, -40, 60, 40]]; });
  fix('32526', function (g) {
    g.h = [0, 20, 40, 60, 80].map(function (z) { return [0, 0, z, 1, 'r', -10, 10]; }).concat([[20, 0, 80, 1, 'r', -10, 10], [40, 0, 80, 1, 'r', -10, 10]]);
    g.boxes = [[-9, -10, -9, 9, 10, 89], [-9, -10, 71, 49, 10, 89]];
  });
  fix('32905', function (g) { g.h = [[0, 0, 0, 2, 'x', -20, 20]]; });
  fix('3648b', function (g) { g.h = [[0, 0, 0, 2, 'x', -9.6, 9.6]]; });
  fix('6562', function (g) { g.h = []; });
  fix('18651', function (g) { g.h = []; });
  fix('4287b', function (g) { g.foot = [-10, -10, 10, 10]; });  /* перевёрнутый скос стоит только на одном шипе */
  fix('3665a', function (g) { g.foot = [-10, -10, 10, 10]; g.s = [[0, 0, 0], [0, 0, -20]]; });   /* второй шип стоит в углублении: основание на 4 ниже, но верх вровень с первым */
  fix('6143', function (g) { g.b = [-20, 0, -20, 20, 24, 20]; g.s = [[-10, 0, -10], [-10, 0, 10], [10, 0, -10], [10, 0, 10]]; g.h = [[0, 12, 0, 1, 'x', 0, 24]]; });
  fix('6588', function (g) {   /* прозрачный редуктор: снизу червяк вдоль X, над ним шестерёнка 24 на оси вдоль Z */
    g.h = [[-31, 18, 0, 0, 'r', -40, -22], [31, 18, 0, 0, 'r', 22, 40], [0, -22, -17, 2, 'r', -20, -13], [0, -22, 17, 2, 'r', 13, 20]];
    g.boxes = [[-40, -40, -20, -36, 40, 20], [36, -40, -20, 40, 40, 20], [-40, -40, -20, 40, 40, -13], [-40, -40, 13, 40, 40, 20], [-40, 34, -20, 40, 40, 20]];
  });
  fix('44728', function (g) { g.bot = 8; g.foot = [-20, -10, 20, 10]; g.boxes = [[-20, 0, -10, 20, 8, 10], [-20, 0, -14, 20, 40, -10]]; g.s2 = [[-10, 10, -14, 0, 0, -1], [10, 10, -14, 0, 0, -1], [-10, 30, -14, 0, 0, -1], [10, 30, -14, 0, 0, -1]]; });
  fix('87087', function (g) { g.s2 = [[0, 10, -10, 0, 0, -1]]; });
  fix('32530', function (g) { g.boxes = [[-20, 0, -10, 20, 8, 10], [-9, -31, -10, 9, 0, 10]]; g.h = [[0, -22, 0, 2, 'r', -10, 10], [0, -2, 0, 2, 'r', -10, 10]]; });
  fix('57909', function (g) { g.b = [-20, 0, -20, 52.8, 24, 20]; g.boxes = [[-20, 0, -20, 20, 24, 20], [20, 1, -9, 28, 19, 9]]; g.foot = [-20, -20, 20, 20]; g.h = [[0, 12, 0, 1, 'x', 0, 24]]; g.ball = [[40, 10, 0]]; });
  fix('17114', function (g) { g.b = [-52.8, 0, -20, 52.8, 24, 20]; g.boxes = [[-20, 0, -20, 20, 24, 20], [20, 1, -9, 28, 19, 9], [-28, 1, -9, -20, 19, 9]]; g.foot = [-20, -20, 20, 20]; g.h = [[0, 12, 0, 1, 'x', 0, 24]]; g.ball = [[40, 10, 0], [-40, 10, 0]]; });
  fix('92013', function (g) { g.boxes = [[-20, 0, -20, 20, 24, 20]]; g.foot = [-20, -20, 20, 20]; g.h = [[0, 12, 0, 1, 'x', 0, 24]]; g.cup = [[40, 10, 0]]; });
  fix('4032b', function (g) { g.h = [[0, 4, 0, 1, 'x', 0, 8]]; });
  fix('15535', function (g) { g.h = [[0, 4, 0, 1, 'r', 0, 8]]; });
  fix('4727', function (g) { g.h = [[0, 12, 0, 1, 'x', 0, 24]]; });
  fix('98262', function (g) { g.h = [[0, 12, 0, 1, 'x', 0, 24]]; });
  /* шкив: крестовое отверстие в центре и круглые на расстоянии 20 — в них ставят палец кривошипа, он держится трением ('f') */
  fix('4185', function (g) { g.h = [[0, 0, 0, 2, 'x', -5, 5], [0, -20, 0, 2, 'f', -5, 5], [0, 20, 0, 2, 'f', -5, 5]]; });
  fix('2458', function (g) { g.b = [-20, 0, -10, 20, 24, 10]; g.h = []; g.pin = [0, 10, -20]; });   /* кирпич с гладким штифтом: на нём деталь крутится */
  fix('32013', function (g) { g.boxes = [[-10, -9, -9, 10, 9, 9], [-9, -9, -30, 9, 9, -9]]; g.h = [[0, 0, 0, 0, 'r', -10, 10], [0, 0, -20, 2, 'x', -30, -10]]; });
  fix('60474', function (g) { g.h = [[0, 4, 0, 1, 'r', 0, 8]]; });
  fix('32012', function (g) { g.h = [[0, 0, 0, 0, 'x', -20, 20]]; });
  fix('3176', function (g) { g.h = [[0, 4, -30, 1, 'r', 0, 8]]; g.foot = [-20, -20, 20, 20]; });
  fix('32474', function (g) { g.h = [[0, -2, 0, 1, 'x', -10, 6]]; });
  fix('59443', function (g) { g.h = [[0, 0, 0, 2, 'x', -20, 20]]; });
  fix('45590', function (g) { g.h = [[0, 0, 0, 2, 'x', -10, 10], [20, 0, 0, 2, 'x', -10, 10]]; });
  fix('29219', function (g) { g.h = [[0, 0, 0, 0, 'r', -20, 20]]; });
  fix('73587', function (g) { g.h = []; g.boxes = [[-7, 0, -7, 7, 8, 7], [-3, -38, -3, 3, 0, 3]]; });
  fix('61485', function (g) { g.boxes = [[-40, 0, -40, 40, 8, 40]]; g.turn = [0, 0, 0]; });   /* на неё сверху щёлкает 60474 и крутится */
  fix('42022', function (g) { g.boxes = [[-10, 0, -20, 10, 24, 20], [-10, 4, -60, 10, 24, -20], [-10, 11, -85, 10, 24, -60], [-10, 18, -100, 10, 24, -85]]; });
  fix('50950', function (g) { g.boxes = [[-10, 0, 10, 10, 24, 30], [-10, 6, -10, 10, 24, 10], [-10, 16, -30, 10, 24, -10]]; });
  fix('18746', function (g) { g.foot = [-10, -20, 10, 20]; g.boxes = [[-16, 0, -36, 16, 8, 36]]; });
  /* скосы: на них можно ставить детали вплотную, поэтому делим габарит на ступеньки */
  fix('3040b', function (g) { g.boxes = [[-10, 0, -10, 10, 24, 10], [-10, 12, -20, 10, 24, -10], [-10, 20, -30, 10, 24, -20]]; });
  fix('60481', function (g) { g.boxes = [[-10, 0, -10, 10, 48, 10], [-10, 22, -20, 10, 48, -10], [-10, 44, -30, 10, 48, -20]]; });
  fix('4286', function (g) { g.boxes = [[-10, 0, -10, 10, 24, 10], [-10, 8, -30, 10, 24, -10], [-10, 18, -50, 10, 24, -30]]; });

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
    '2780': { t: 'pin', d: 'штифт с трением, 40 LDU' }, '6562': { t: 'axle', d: 'гладкий штифт-ось: на −x штифт, на нём деталь легко крутится, на +x ось' },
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
    '6588': { t: 'brick', d: 'прозрачный редуктор 2×4: внутри червяк 32905 вдоль локальной X на y=18, над ним шестерёнка 3648b в точке (0,-22,0) на оси вдоль Z. Обе оси проходят через стенки. Если стоит на 1 пластину (8) выше низа мотора, червяк точно напротив выхода мотора' },
    '32530': { t: 'brick', d: 'пластина 1×2 со стойкой: круглое отверстие вдоль Z на y=-22 — это ровно высота оси мотора, если низ стойки на одном уровне с низом мотора' },
    '6143': { t: 'brick', d: 'прозрачный круглый кирпич 2×2, вертикальное крестовое отверстие: садится на вертикальную ось и крутится с ней' },
    '4032b': { t: 'brick', d: 'круглая пластина 2×2, вертикальное крестовое отверстие' },
    '15535': { t: 'brick', d: 'круглая плитка 2×2 с отверстием, сверху шипов нет' }, '18674': { t: 'brick', d: 'круглая пластина 2×2 с одним шипом в центре' },
    '60474': { t: 'brick', d: 'круглая пластина 4×4. Щёлкает на основание 61485 (низ на y основания) и крутится' },
    '61485': { t: 'brick', d: 'основание поворотного круга 4×4: сверху ставится только 60474 в ту же точку x,z, на 8 выше' },
    '2654a': { t: 'brick', d: 'скользящая опора 2×2: ставится под модель вместо колеса' },
    '3062b': { t: 'brick', d: 'прозрачный круглый кирпич 1×1 (фара, лампочка)' }, '87087': { t: 'brick', d: 'кирпич 1×1 с шипом сбоку (на стороне z<0)' },
    '44728': { t: 'brick', d: 'уголок 1×2/2×2: сверху 2 шипа, на грани z=-14 ещё 4 шипа вбок (в сторону z<0)' },
    '98138p07': { t: 'brick', d: 'круглая плитка 1×1 «глаз»' }, '14769p01': { t: 'brick', d: 'круглая плитка 2×2 «глаз»' },
    '3665a': { t: 'brick', d: 'перевёрнутый скос 2×1: сверху 2 шипа, снизу держится одним (x=0,z=0)' },
    '42022': { t: 'brick', d: 'скруглённый кирпич 6×1: высокий край у z=20, плавно спускается к z=-100' },
    '50950': { t: 'brick', d: 'скруглённый скос 3×1 без шипов: высокий край у z=30, низкий у z=-30' },
    '93273': { t: 'brick', d: 'дуга 4×1 без шипов сверху, выпуклая' },
    '92013': { t: 'brick', d: 'прозрачный кирпич 2×2 с чашкой под шар (центр чашки (40,10,0))' }, '57909': { t: 'brick', d: 'кирпич 2×2 с шаром (центр (40,10,0)), вертикальное крестовое отверстие' },
    '17114': { t: 'brick', d: 'кирпич 2×2 с двумя шарами (±40,10,0)' },
    '18746': { t: 'brick', d: 'сноуборд/лыжа: 2 шипа по центру' }, '4727': { t: 'brick', d: 'листья цветка' }, '98262': { t: 'brick', d: 'цветок' },
    '73587': { t: 'brick', d: 'антенна 1×1' },
    '4185': { t: 'gear', z: 30, r: 30, kind: 'pulley', d: 'прозрачный шкив 24 мм для ремня, крестовое отверстие вдоль Z' },
    '2815': { t: 'tyre', d: 'резинка на шкив 4185: получается узкое колесо' },
    '32012': { t: 'reel', d: 'катушка для верёвки, крестовое отверстие вдоль X' }, '32474': { t: 'bush', d: 'шарик с крестовым отверстием вдоль Y' },
    '59443': { t: 'joiner', d: 'соединитель двух осей в одну линию, вдоль Z' }, '45590': { t: 'joiner', d: 'резиновый соединитель двух параллельных осей' },
    '2458': { t: 'brick', d: 'кирпич 1×2 с гладким штифтом сбоку (в сторону z<0): на нём крутится балка или колесо' },
    '32013': { t: 'joiner', d: 'наконечник тяги: круглое отверстие вдоль X, ось вставляется со стороны z<0' },
    '29219': { t: 'joiner', d: 'трубка-соединитель штифтов вдоль X' }, '18651': { t: 'axle', d: 'штифт-ось длиной 3: на −x один шип штифта с трением, дальше ось на 2 шипа' },
    '85544': { t: 'belt', d: 'красный ремень 24 мм: натягивается на два шкива (поле on: [шкив, шкив]), лучшее расстояние между осями 40–80' },
    '85546': { t: 'belt', d: 'жёлтый ремень 33 мм: на два шкива с расстоянием между осями 60–110' },
    '23241': { t: 'string', d: 'верёвка 0,5 м: path — список точек от катушки до крючка' },
    '32524': { t: 'beam', d: 'балка 7 без шипов, отверстия вдоль Y' }, '32526': { t: 'beam', d: 'угловая балка 3×5, отверстия вдоль Y' }
  };
  var ROTATING = { gear: 1, worm: 1, bush: 1, rim: 1, reel: 1, joiner: 1 };

  /* Сколько каких деталей в наборе: «номер:цвет» → штук */
  var SET = SETS.cur.stock;
  var COLOR_NAMES = { 0: 'чёрный', 4: 'красный', 10: 'зелёный', 14: 'жёлтый', 15: 'белый', 19: 'бежевый', 27: 'салатовый', 71: 'светло-серый', 72: 'тёмно-серый', 191: 'оранжевый', 322: 'лазурный', 43: 'прозрачный голубой', 47: 'прозрачный', 34: 'прозрачный зелёный', 36: 'прозрачный красный', 46: 'прозрачный жёлтый' };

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
  /* модель собирали лёжа на спине (model.stand), а живёт она стоя: −z становится верхом, шипы смотрят на зрителя */
  function stand(m) { return [-m[0], m[2], m[1], -m[3], -m[4], -m[5], m[9], m[10], m[11], m[6], m[7], m[8]]; }
  function standPoint(p) { return [-p[0], p[2], p[1]]; }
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
  function lp(P, w) { var m = P.R, v = [w[0] - P.p[0], w[1] - P.p[1], w[2] - P.p[2]]; return [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]]; }
  function ld(P, v) { var m = P.R; return [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]]; }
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
  /* GRID — сообщения в сетке: x и z в шипах, h в пластинах (так считает Claude), иначе в единицах LDraw */
  var GRID = false, FAST = false;
  function r2(v) { return Math.round(v * 100) / 100 + 0; }
  function fmt(p) { return GRID ? '(x=' + r2(p[0] / 20) + ', z=' + r2(p[2] / 20) + ', h=' + r2(-p[1] / 8) + ')' : '(' + p.map(function (v) { return r1(v); }).join(', ') + ')'; }
  function fdir(v) { var i = v.map(Math.abs).indexOf(Math.max.apply(null, v.map(Math.abs))); return GRID ? (i === 1 ? (v[1] < 0 ? 'вверх (+y)' : 'вниз (-y)') : (v[i] < 0 ? '-' : '+') + 'xyz'[i]) : fmt(v); }
  function dst(v) { return GRID ? r2(v / 20) + ' шипа' : String(r1(v)); }
  function hgt(y) { return GRID ? 'h=' + r2(-y / 8) : 'y=' + r1(y); }
  /* расстояние от точки до прямой (p0, d — единичный) и координата проекции */
  function lineDist(q, p0, d) { var v = sub(q, p0), t = dot(v, d); return { d: len(sub(v, [d[0] * t, d[1] * t, d[2] * t])), t: t }; }

  /* ---------- Проверка ----------
     model: { title, parts:[{id, part, color, pos:[x,y,z], rot}], steps:[{text, parts:[id…]}] } */
  function validate(model, opts) {
    GRID = !!(opts && opts.grid); FAST = !!(opts && opts.fast);   /* fast — без прокрутки механизма: когда надо перебрать много вариантов */
    try { return check(model, !(opts && opts.steps === false)); } finally { GRID = FAST = false; }
  }
  function check(model, withSteps) {
    var errors = [], warns = [];
    function err(s) { if (errors.length < 40) errors.push(s); }
    if (!model || !Array.isArray(model.parts) || !model.parts.length) return { ok: false, errors: ['Нет списка деталей parts.'], warnings: [] };
    var byId = {}, list = [], flex = [];
    model.parts.forEach(function (q, i) {
      var id = q && q.id != null ? String(q.id) : 'p' + (i + 1);
      if (byId[id]) { err('Номер детали «' + id + '» повторяется.'); return; }
      var g = G[q.part], c = CAT[q.part];
      if (c && (c.t === 'belt' || c.t === 'string')) {
        var F = { id: id, part: q.part, color: q.color, t: c.t, on: q.on || [], path: q.path || [], label: id + ' (' + (typeof MODELS !== 'undefined' ? MODELS.name(q.part) : q.part) + ')' };
        byId[id] = F; flex.push(F); return;
      }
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
    list.concat(flex).forEach(function (P) { var k = P.part + ':' + P.color; need[k] = (need[k] || 0) + 1; });
    Object.keys(need).forEach(function (k) {
      if (need[k] > (SET[k] || 0)) {
        var id = k.split(':')[0], have = Object.keys(SET).filter(function (s) { return s.split(':')[0] === id; })
          .map(function (s) { return 'цвет ' + s.split(':')[1] + ' — ' + SET[s] + ' шт.'; });
        err('Деталь ' + id + ' цвета ' + k.split(':')[1] + ': нужно ' + need[k] + ', в наборе ' + (SET[k] || 0) + (have.length ? ' (есть: ' + have.join(', ') + ')' : '') + '.');
      }
    });
    var hubs = list.filter(function (P) { return SETS.is(P.part, 'hub'); }), motors = list.filter(function (P) { return SETS.is(P.part, 'motor'); });
    if (hubs.length !== 1) err('В модели должен быть ровно один смартхаб 19071c01.');
    if (motors.length !== 1) err('В модели должен быть ровно один мотор 21980.');
    var sensors = list.filter(function (P) { return SETS.is(P.part, 'sensor'); });
    if (motors.length + sensors.length > 2) warns.push('У хаба два порта: мотор и один датчик работают одновременно.');
    /* штекер занимает 34×20 и выступает на 25 LDU: перед разъёмами должно быть пусто, иначе мотор и датчик не подключить */
    if (hubs.length === 1) {
      var shut = [], ways = [[-37, 1, 81, -3, 21, 106], [3, 1, 81, 37, 21, 106]].filter(function (b) {
        var z = box(hubs[0], b), who = list.filter(function (P) { return P !== hubs[0] && P.boxes.some(function (q) { return q[0] < z[3] - 1 && z[0] < q[3] - 1 && q[1] < z[4] - 1 && z[1] < q[4] - 1 && q[2] < z[5] - 1 && z[2] < q[5] - 1; }); });
        who.forEach(function (P) { if (shut.indexOf(P.label) < 0) shut.push(P.label); }); return !who.length;
      }).length;
      if (ways < Math.min(2, motors.length + sensors.length)) err('Штекер не войдёт в разъём хаба: мешает ' + shut.join(', ') + '. Перед стороной хаба с разъёмами (z = 8 при rot I) нужно 1,5 свободных шипа.');
    }

    /* ---- соединения ---- */
    var links = [], linked = {};
    function link(a, b, type, extra) {
      var k = a.i < b.i ? a.i + '-' + b.i : b.i + '-' + a.i;
      linked[k] = linked[k] || {}; linked[k][type] = 1;
      var L = { a: a, b: b, type: type }; if (extra) Object.keys(extra).forEach(function (x) { L[x] = extra[x]; });
      links.push(L);
    }
    function isLinked(a, b) { return linked[a.i < b.i ? a.i + '-' + b.i : b.i + '-' + a.i]; }
    /* 1) шипы → низ другой детали; детали могут стоять и боком: сравниваем в координатах верхней детали */
    var bricks = list.filter(function (P) { return P.t === 'brick'; }), sits = list.filter(function (P) { return P.t === 'brick' || P.t === 'rack'; });   /* рейка тоже надевается на шипы */
    bricks.forEach(function (A) {
      var studs = A.g.s.map(function (s) { return { p: wp(A, s[0], s[1], s[2]), d: wd(A, [0, -1, 0]) }; })
        .concat((A.g.s2 || []).map(function (s) { return { p: wp(A, s[0], s[1], s[2]), d: wd(A, [s[3], s[4], s[5]]) }; }));
      if (!studs.length) return;
      sits.forEach(function (B) {
        if (A === B || B.part === '15535x') return;
        var bot = B.g.bot != null ? B.g.bot : B.g.b[4], f = B.g.foot || [B.g.b[0], B.g.b[2], B.g.b[3], B.g.b[5]], n = 0, sd = null, at = [0, 0, 0], pts = [];
        studs.forEach(function (s) {
          var q = lp(B, s.p), d = ld(B, s.d);
          if (d[1] < -0.99 && Math.abs(q[1] - bot) < 0.6 && (sd = s.d) && q[0] > f[0] + 4 && q[0] < f[2] - 4 && q[2] > f[1] + 4 && q[2] < f[3] - 4) { n++; at = add(at, s.p, 1); pts.push(s.p); }
        });
        (B.g.feet || []).forEach(function (e) {   /* второй уровень снизу: боковые полки хаба */
          studs.forEach(function (s) { var q = lp(B, s.p), d = ld(B, s.d); if (d[1] < -0.99 && Math.abs(q[1] - e[0]) < 0.6 && (sd = s.d) && q[0] > e[1] + 4 && q[0] < e[3] - 4 && q[2] > e[2] + 4 && q[2] < e[4] - 4) { n++; at = add(at, s.p, 1); pts.push(s.p); } });
        });
        if (n) link(A, B, 'stud', { n: n, d: sd, at: [at[0] / n, at[1] / n, at[2] / n], pts: pts });
      });
      /* поворотный круг */
      if (A.part === '60474') list.filter(function (T) { return T.part === '61485'; }).forEach(function (T) {
        var q = lp(T, A.p); if (Math.abs(q[0]) < 1 && Math.abs(q[2]) < 1 && Math.abs(q[1] + 8) < 1) link(A, T, 'turn');
      });
    });
    /* шары в чашках */
    list.forEach(function (A) { (A.g.ball || []).forEach(function (b) { var w = wp(A, b[0], b[1], b[2]); list.forEach(function (B) { (B.g.cup || []).forEach(function (c) { if (len(sub(wp(B, c[0], c[1], c[2]), w)) < 4) link(A, B, 'ball'); }); }); }); });

    /* 2) оси и штифты в отверстиях */
    var holes = [];
    list.forEach(function (H) {
      (H.g.h || []).forEach(function (h) {
        var c = wp(H, h[0], h[1], h[2]), d = wd(H, E[h[3]]);
        var e0 = wp(H, h[0] + (h[3] === 0 ? h[5] - h[0] : 0), h[1] + (h[3] === 1 ? h[5] - h[1] : 0), h[2] + (h[3] === 2 ? h[5] - h[2] : 0));
        var e1 = wp(H, h[0] + (h[3] === 0 ? h[6] - h[0] : 0), h[1] + (h[3] === 1 ? h[6] - h[1] : 0), h[2] + (h[3] === 2 ? h[6] - h[2] : 0));
        holes.push({ P: H, c: c, d: d, type: h[4], e0: e0, e1: e1, motor: SETS.is(H.part, 'motor') && h[4] === 'x' });
      });
    });
    var shafts = list.filter(function (P) { return P.t === 'axle' || P.t === 'pin' || P.g.pin; });
    shafts.forEach(function (S) {
      var pn = S.g.pin, d = wd(S, pn ? [0, 0, -1] : [1, 0, 0]), p0 = pn ? wp(S, pn[0], pn[1], pn[2]) : wp(S, 0, 0, 0), lo = pn ? -10 : S.g.b[0], hi = pn ? 10 : S.g.b[3];
      S.axis = d; S.p0 = p0; S.span = [lo, hi];
      S.inHoles = [];
      holes.forEach(function (h) {
        if (h.P === S) return;
        if (Math.abs(Math.abs(dot(d, h.d)) - 1) > 0.01) return;
        if (lineDist(h.c, p0, d).d > 2) return;
        var t0 = dot(sub(h.e0, p0), d), t1 = dot(sub(h.e1, p0), d);
        var a = Math.max(Math.min(t0, t1), lo), b = Math.min(Math.max(t0, t1), hi);
        if (b - a < 3) return;
        var kind = h.type === 'f' ? 'cross' : h.type === 'x' ? (S.t === 'pin' ? 'round' : 'cross') : 'round';
        S.inHoles.push(h);
        link(S, h.P, kind, { motor: h.motor && kind === 'cross' });
      });
    });

    /* 3) шина на диске */
    var rims = list.filter(function (P) { return P.t === 'rim' || P.part === '4185'; });
    list.filter(function (P) { return P.t === 'tyre'; }).forEach(function (T) {
      var c = wp(T, 0, 0, 0), ax = wd(T, [0, 0, 1]);
      var r = rims.filter(function (Rm) { return (Rm.part === '4185') === (T.part === '2815') && len(sub(wp(Rm, 0, 0, 0), c)) < 4 && Math.abs(Math.abs(dot(ax, wd(Rm, [0, 0, 1]))) - 1) < 0.01; })[0];
      if (r) link(T, r, 'tyre'); else err(T.label + ': шина не надета на диск (поставь её в ту же точку, что и диск, с тем же поворотом).');
    });

    /* 4) зацепления шестерёнок */
    var gears = list.filter(function (P) { return P.t === 'gear'; });
    gears.forEach(function (P) { P.c0 = wp(P, 0, 0, 0); P.ax = wd(P, [0, 0, 1]); });
    for (var i = 0; i < gears.length; i++) for (var j = i + 1; j < gears.length; j++) {
      var A = gears[i], B = gears[j], par = Math.abs(Math.abs(dot(A.ax, B.ax)) - 1) < 0.01, v = sub(B.c0, A.c0);
      if (A.c.kind === 'pulley' || B.c.kind === 'pulley') continue;
      if (par && A.c.kind !== 'bevel' && B.c.kind !== 'bevel') {
        var along = dot(v, A.ax), rad = len(sub(v, [A.ax[0] * along, A.ax[1] * along, A.ax[2] * along]));
        if (Math.abs(along) < 8 && Math.abs(rad - (A.c.r + B.c.r)) <= 2.5) link(A, B, 'mesh', { ratio: A.c.z / B.c.z, sign: -1 });
        else if (Math.abs(along) < 8 && rad < A.c.r + B.c.r - 2.5 && rad > 1) err(A.label + ' и ' + B.label + ' слишком близко: расстояние между осями ' + dst(rad) + ', а для зацепления нужно ' + dst(A.c.r + B.c.r) + '.');
        else if (Math.abs(along) < 8 && rad > A.c.r + B.c.r + 2.5 && rad < A.c.r + B.c.r + 8) warns.push(A.label + ' и ' + B.label + ' почти сцепились: между осями ' + dst(rad) + ', нужно ' + dst(A.c.r + B.c.r) + '.');
      } else if (Math.abs(dot(A.ax, B.ax)) < 0.01 && A.c.kind !== 'spur' && B.c.kind !== 'spur') {
        /* под 90°. Оси пересекаются в точке X. Зубья сцеплены, когда середина каждой двойной шестерёнки стоит
           от X на радиусе другой плюс 5 (12 и 20 зубьев: 1,5 и 1 шип). Это измерено по 3D-моделям зубьев и совпадает
           с тем, как такие пары ставят в настоящих моделях. У тонкой 32198 зубья только с одной стороны: ими она смотрит на X. */
        var n = cross(A.ax, B.ax), w = sub(B.c0, A.c0), nn = dot(n, n);
        if (Math.abs(dot(w, n)) / Math.sqrt(nn) > 3) continue;
        var ta = dot(cross(w, B.ax), n) / nn, X = [A.c0[0] + A.ax[0] * ta, A.c0[1] + A.ax[1] * ta, A.c0[2] + A.ax[2] * ta];
        var sa = dot(sub(X, A.c0), A.ax), sb = dot(sub(X, B.c0), B.ax), ma = A.c.kind === 'bevel' ? 3 : 0, mb = B.c.kind === 'bevel' ? 3 : 0;
        var da = Math.abs(sa) + ma, db = Math.abs(sb) + mb, na = B.c.r + 5, nb = A.c.r + 5;
        var back = (ma && sa > 0 ? A : null) || (mb && sb > 0 ? B : null);
        if (Math.abs(da - na) <= 1.5 && Math.abs(db - nb) <= 1.5 && !back) link(A, B, 'mesh', { ratio: A.c.z / B.c.z, sign: 0 });
        else if (A.c.r + 4 > db - 10 && B.c.r + 4 > da - 10 && da > 4 && db > 4) {   /* зубья почти или уже достают друг до друга */
          if (back) err(back.label + ' стоит зубьями в другую сторону: зубья тонкой конической шестерёнки (сторона z<0) должны смотреть на ' + (back === A ? B : A).label + '.');
          if (Math.abs(da - na) > 1.5 || Math.abs(db - nb) > 1.5) err('Зубья ' + A.label + ' и ' + B.label + ' не сцеплены как надо: от точки, где пересекаются оси, центр первой должен быть в ' + dst(na - ma) + ' (сейчас ' + dst(Math.abs(sa)) + '), второй — в ' + dst(nb - mb) + ' (сейчас ' + dst(Math.abs(sb)) + ').');
        }
      }
    }
    /* червяк и шестерёнка */
    list.filter(function (P) { return P.t === 'worm'; }).forEach(function (Wm) {
      var wc = wp(Wm, 0, 0, 0), wa = wd(Wm, [0, 0, 1]);
      gears.forEach(function (Gr) {
        if (Gr.c.kind === 'bevel' || Gr.c.kind === 'pulley' || Math.abs(dot(wa, Gr.ax)) > 0.01) return;
        var n = cross(wa, Gr.ax), nn = len(n), w = sub(Gr.c0, wc), dist = Math.abs(dot(w, n)) / nn;
        var along = dot(w, wa), off = dot(sub(wc, Gr.c0), Gr.ax);
        if (Math.abs(dist - (Gr.c.r + 10)) <= 3 && Math.abs(along) <= 16 && Math.abs(off) <= 6) link(Wm, Gr, 'worm', { ratio: 1 / Gr.c.z });
      });
    });
    /* рейка */
    list.filter(function (P) { return P.t === 'rack'; }).forEach(function (Rk) {
      gears.forEach(function (Gr) {
        if (Gr.c.kind === 'bevel' || Gr.c.kind === 'pulley') return;
        var inv = [Rk.R[0], Rk.R[3], Rk.R[6], Rk.R[1], Rk.R[4], Rk.R[7], Rk.R[2], Rk.R[5], Rk.R[8]];
        var l = sub(Gr.c0, Rk.p), q = [inv[0] * l[0] + inv[1] * l[1] + inv[2] * l[2], inv[3] * l[0] + inv[4] * l[1] + inv[5] * l[2], inv[6] * l[0] + inv[7] * l[1] + inv[8] * l[2]];
        var axl = Math.abs(dot(Gr.ax, wd(Rk, [0, 0, 1])));
        if (axl > 0.99 && Math.abs(q[0]) <= 40 && Math.abs(q[2]) <= 6 && Math.abs(q[1] - (-3 - Gr.c.r)) <= 3) link(Gr, Rk, 'rack', { ratio: 1 });
      });
    });

    /* ремни на шкивах */
    flex.forEach(function (F) {
      if (F.t !== 'belt') return;
      var a = byId[F.on[0]], b = byId[F.on[1]];
      if (!a || !b || a === b || a.part !== '4185' || b.part !== '4185') { err(F.label + ': ремень надевается на два шкива 4185, укажи их в поле on.'); return; }
      if (Math.abs(Math.abs(dot(a.ax, b.ax)) - 1) > 0.01) { err(F.label + ': оси шкивов должны быть параллельны.'); return; }
      var v = sub(b.c0, a.c0), al = dot(v, a.ax), d = len(sub(v, [a.ax[0] * al, a.ax[1] * al, a.ax[2] * al]));
      if (Math.abs(al) > 6) err(F.label + ': шкивы должны стоять друг напротив друга, сейчас сдвиг вдоль оси ' + r1(al) + '.');
      var L0 = F.part === '85544' ? 188 : 259, L1 = 2 * d + Math.PI * 2 * 26;
      if (L1 < L0 * 0.98 || L1 > L0 * 1.45) err(F.label + ': расстояние между осями ' + r1(d) + ' не подходит для этого ремня, нужно ' + Math.ceil((L0 * 0.98 - 163) / 2) + '–' + Math.floor((L0 * 1.45 - 163) / 2) + '.');
      link(a, b, 'belt', { ratio: 1, sign: 1 });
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
    /* круглые детали сравниваем как цилиндры: угол коробки рядом с шестерёнкой — ещё не столкновение */
    function touches(P, own, o) {
      if (!ROTATING[P.t] && P.t !== 'tyre' && P.t !== 'axle' && P.t !== 'pin') return true;
      var d = P.t === 'axle' || P.t === 'pin' || P.t === 'reel' ? wd(P, [1, 0, 0]) : wd(P, [0, 0, 1]), q = d.map(Math.abs).indexOf(Math.max(Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])));
      if (Math.abs(d[q]) < 0.999) return true;
      var s = 0, r = 0; for (var n = 0; n < 3; n++) if (n !== q) { var c = (own[n] + own[n + 3]) / 2, v = Math.max(o[n] - c, 0, c - o[n + 3]); s += v * v; r = Math.max(r, (own[n + 3] - own[n]) / 2); }
      return Math.sqrt(s) < r - 1.5;
    }
    var hits = 0;
    for (i = 0; i < list.length; i++) for (j = i + 1; j < list.length; j++) {
      var A2 = list[i], B2 = list[j], k = isLinked(A2, B2);
      if (k && (k.round || k.cross || k.tyre || k.mesh || k.worm || k.rack || k.ball || k.turn)) continue;
      if ((A2.t === 'tyre' && holdsOn(A2, B2)) || (B2.t === 'tyre' && holdsOn(B2, A2))) continue;
      var sh = sharedShaft(A2, B2), worst = null;
      A2.boxes.forEach(function (a) { B2.boxes.forEach(function (b) {
        var o = [0, 1, 2].map(function (q) { return Math.min(a[q + 3], b[q + 3]) - Math.max(a[q], b[q]); });
        if (sh != null && o[sh] <= 3) return;  /* соседи на одной оси чуть касаются — это нормально */
        if (o[0] > 1.5 && o[1] > 1.5 && o[2] > 1.5 && touches(A2, a, b) && touches(B2, b, a) && (!worst || o[0] * o[1] * o[2] > worst[0] * worst[1] * worst[2])) worst = o;
      }); });
      if (worst && hits++ < 12) err(A2.label + ' и ' + B2.label + ' пересекаются ' + (GRID ? '(перекрытие: ' + r2(worst[0] / 20) + ' шипа по x, ' + r2(worst[1] / 8) + ' пластины по высоте, ' + r2(worst[2] / 20) + ' шипа по z).' : '(перекрытие по X/Y/Z: ' + worst.map(r1).join(' / ') + ' LDU).'));
    }

    /* ---- всё ли держится ---- */
    var par0 = list.map(function (P, q) { return q; });
    function find(q) { while (par0[q] !== q) q = par0[q] = par0[par0[q]]; return q; }
    links.forEach(function (L) { if (L.type === 'stud' || L.type === 'round' || L.type === 'cross' || L.type === 'tyre' || L.type === 'ball' || L.type === 'turn') par0[find(L.a.i)] = find(L.b.i); });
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
        }).map(function (A) { return A.id + ' верх ' + hgt(A.bb[1]); });
        return 'Низ ' + P.id + ' на ' + hgt(bot) + (under.length ? ', рядом под ней: ' + under.slice(0, 3).join(', ') : ', под ней ничего нет') + '.';
      }
      if (P.t === 'axle' || P.t === 'pin') return P.id + ' не проходит ни через одно отверстие: центр ' + fmt(P.p0) + ', направление ' + fdir(P.axis) + '.';
      return '';
    }
    /* шестерёнки, колёса, втулки — только на оси */
    list.forEach(function (P) {
      if ((ROTATING[P.t]) && !links.some(function (L) { return (L.a === P || L.b === P) && (L.type === 'cross' || L.type === 'round'); }))
        err(P.label + ' не надет(а) на ось: центр ' + fmt(wp(P, 0, 0, 0)) + ', ось вращения ' + fdir(wd(P, [0, 0, 1])) + '.');
    });

    /* ---- механизм: что крутит мотор ----
       жёсткие тела: шипы, крестовые отверстия, шины и штифты (кроме шарниров hinge) */
    var hinge = {}; model.parts.forEach(function (q) { if (q.hinge) hinge[q.id] = 1; });
    list.forEach(function (P) { if ((P.t === 'pin' || P.t === 'axle') && P.inHoles.some(function (h) { return h.type === 'f'; })) hinge[P.id] = 1; });   /* палец кривошипа: тяга на нём крутится */
    var grip = elbows(hinge);
    var rp = list.map(function (P, q) { return q; });
    function rf(q) { while (rp[q] !== q) q = rp[q] = rp[rp[q]]; return q; }
    links.forEach(function (L) {
      if (L.motor) return;
      var pin = L.type !== 'round' ? null : L.a.t === 'pin' ? L.a : L.b.t === 'pin' ? L.b : null;
      /* 18651: половина-штифт (x < −10) сидит с трением, а на половине-оси деталь крутится */
      var sh = L.type !== 'round' ? null : L.a.part === '18651' ? L.a : L.b.part === '18651' ? L.b : null, tight = sh && sh.inHoles.some(function (h) { return h.P === (sh === L.a ? L.b : L.a) && h.type === 'r' && dot(sub(h.c, sh.p0), sh.axis) < -10; });
      if (L.type === 'stud' || L.type === 'tyre' || L.type === 'cross' || tight || (pin && (!hinge[pin.id] || (grip[pin.id] && grip[pin.id][(pin === L.a ? L.b : L.a).i])))) rp[rf(L.a.i)] = rf(L.b.i);
    });
    /* Локти и плечи: если тяга от кривошипа держится за раму цепочкой деталей на одиночных штифтах, она в этих штифтах сгибается.
       Возвращает, с какой стороны штифт сидит неподвижно */
    function elbows(hinge) {
      var up = list.map(function (P, q) { return q; }), hold = {}, edges, crank = {}, starts = [], b0, more = true, seen = {};
      function uf(q) { while (up[q] !== q) q = up[q] = up[up[q]]; return q; }
      if (!motors.length) return hold;
      links.forEach(function (L) { if (!L.motor && (L.type === 'stud' || L.type === 'tyre' || L.type === 'cross')) up[uf(L.a.i)] = uf(L.b.i); });
      var pins = list.filter(function (P) { return P.t === 'pin' && !hinge[P.id]; });
      var turns = list.filter(function (P) { return P.t === 'axle' && P.inHoles.length > 1 && !hinge[P.id]; });   /* детали на одной оси крутятся друг относительно друга, но ось плюс штифт рядом держат жёстко */
      function line(P, Q) { return Math.abs(Math.abs(dot(P.axis, Q.axis)) - 1) < 0.01 && len(cross(sub(P.p0, Q.p0), P.axis)) < 3; }
      while (more) {   /* два штифта рядом держат жёстко — это одна деталь */
        more = false; edges = {};
        pins.concat(turns).forEach(function (P) {
          var r = {}; P.inHoles.forEach(function (h) { if (P.t === 'pin' || h.type === 'r') r[uf(h.P.i)] = 1; }); if (P.t === 'axle') r[uf(P.i)] = 1;   /* ось в крестовом отверстии заодно со своей деталью */
          r = Object.keys(r).map(Number).sort(function (x, y) { return x - y; });
          for (var x = 0; x < r.length; x++) for (var y = x + 1; y < r.length; y++) { var k = r[x] + '-' + r[y]; (edges[k] = edges[k] || []).push(P); }
        });
        Object.keys(edges).some(function (k) { var e = edges[k]; if (!e.some(function (P) { return !line(P, e[0]); })) return false; var q = k.split('-'); up[uf(+q[0])] = uf(+q[1]); return (more = true); });
      }
      b0 = uf(motors[0].i);
      list.forEach(function (P) { if (P.t !== 'pin' && P.t !== 'axle' || !hinge[P.id]) return; P.inHoles.forEach(function (h) { if (h.type === 'f') crank[uf(h.P.i)] = 1; }); P.inHoles.forEach(function (h) { if (h.type !== 'f') starts.push(uf(h.P.i)); }); });
      function lead(b, from) {
        if (b === b0) return true;
        if (seen[b]) return seen[b] === 2; seen[b] = 1;   /* 2 — уже дошли до рамы: вторая тяга к тому же рычагу тоже на шарнире */
        var ok = false;
        Object.keys(edges).forEach(function (k) {
          var q = k.split('-').map(Number), n = q[0] === b ? q[1] : q[1] === b ? q[0] : -1; if (n < 0 || n === from || crank[n]) return;
          if (!lead(n, b)) return;
          ok = true; edges[k].forEach(function (P) { if (P.t !== 'pin') return; hinge[P.id] = 1; hold[P.id] = {}; P.inHoles.forEach(function (h) { if (uf(h.P.i) === n) hold[P.id][h.P.i] = 1; }); });
        });
        if (ok) seen[b] = 2;
        return ok;
      }
      starts.forEach(function (r) { if (r === b0 || crank[r]) return; Object.keys(seen).forEach(function (k) { if (seen[k] !== 2) delete seen[k]; }); lead(r, -1); });
      return hold;
    }
    var base0 = motors.length ? rf(motors[0].i) : -1;
    var src = links.filter(function (L) { return L.motor; }).map(function (L) { return L.a.t === 'axle' ? L.a : L.b; });
    var info = { driven: [], ratio: null };
    if (motors.length === 1 && !src.length) err('В выход мотора (крестовое отверстие в точке ' + fmt(wp(motors[0], 0, 26, -20)) + ', направление ' + fdir(wd(motors[0], [0, 0, -1])) + ') не вставлена ось.');
    if (src.length) {
      var speed = {}, q0 = rf(src[0].i), queue = [q0], members = function (r) { return list.filter(function (P) { return rf(P.i) === r; }); };
      speed[q0] = 1;
      while (queue.length) {
        var g0 = queue.shift();
        if (g0 === base0) {
          var lk = links.filter(function (L) { return L.type === 'cross' && !L.motor && (L.a.t === 'brick' || L.b.t === 'brick' || L.a.t === 'beam' || L.b.t === 'beam') && rf(L.a.i) === g0; })[0];
          err('Механизм заклинит: мотор крутит деталь, которая жёстко соединена с корпусом' + (lk ? ' (проверь крестовое отверстие: ' + lk.a.label + ' и ' + lk.b.label + ')' : '') + '.'); break;
        }
        links.forEach(function (L) {
          if (L.type !== 'mesh' && L.type !== 'worm' && L.type !== 'rack' && L.type !== 'belt') return;
          var from = rf(L.a.i) === g0 ? L.a : rf(L.b.i) === g0 ? L.b : null; if (!from) return;
          var to = from === L.a ? L.b : L.a, tg = rf(to.i);
          if (L.type === 'worm' && from.t !== 'worm') { if (speed[tg] == null) err('Механизм заклинит: шестерёнка ' + from.label + ' не может крутить червяк ' + to.label + '.'); return; }
          if (L.type === 'rack') { info.rack = to.label; return; }
          if (tg === g0) { err('Механизм заклинит: ' + from.label + ' и ' + to.label + ' сидят на одной детали и сцеплены друг с другом.'); return; }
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
      if (typeof PHYS !== 'undefined' && !FAST) {
        var ph = PHYS.run({ list: list, links: links, rf: rf, base: base0, src: q0, speed: speed, model: model, isLinked: isLinked, wp: wp, wd: wd, lp: lp, fmt: fmt, fdir: fdir, up: model.stand ? standPoint : null });
        ph.errors.forEach(err); warns = warns.concat(ph.warnings); info.moving = ph.info.moving; info.linked = ph.info.linked; info.phys = ph.info;
      }
    }
    /* ---- провода: им нужно место у мотора и датчика, путь до хаба и доступ к разъёмам ---- */
    if (typeof WIRES !== 'undefined' && hubs.length === 1 && motors.length === 1) {
      var fl = model.stand ? 2 : 1, wr = WIRES.run({ list: list, wp: wp, wd: wd, fast: FAST, moving: info.phys ? info.phys.sweep : [], floor: { axis: fl, at: Math.max.apply(null, list.map(function (P) { return P.bb[fl + 3]; })) } });
      wr.errors.forEach(err); info.wires = wr.paths;
    }
    /* шестерёнки, которые ни с чем не сцеплены и не на моторной оси */
    if (src.length) {
      gears.forEach(function (P) {
        var on = info.driven.some(function (d) { return d.parts.indexOf(P.id) >= 0; });
        if (!on && P.c.kind !== 'pulley') err(P.label + ' не крутится от мотора: ни с чем не сцеплена. Проверь межосевое расстояние (сумма делительных радиусов) и что шестерёнки в одной плоскости.');
      });
    }

    /* ---- шаги ---- */
    if (!withSteps) { /* порядок сборки посчитают потом */ }
    else if (!Array.isArray(model.steps) || !model.steps.length) err('Нет шагов steps.');
    else {
      var seen = {}, placed = {}, subs = {};
      model.steps.forEach(function (s, n) {
        var ids = (s && s.parts) || [];
        if (s && s.sub && typeof s.sub === 'string') subs[s.sub] = subs[s.sub] || 1;
        if (s && s.attach) {
          if (!subs[s.attach]) err('Шаг ' + (n + 1) + ' присоединяет узел «' + s.attach + '», но он ещё не собран.');
          else if (subs[s.attach] === 2) err('Узел «' + s.attach + '» присоединяется дважды.');
          subs[s.attach] = 2; if (!ids.length) return;
        }
        if (s && s.cable) return;
        if (!ids.length) err('Шаг ' + (n + 1) + ' пустой.');
        if (ids.length > 5) err('Шаг ' + (n + 1) + ': ' + ids.length + ' деталей, а надо 1–4 (как в настоящих инструкциях LEGO). Раздели шаг.');
        ids.forEach(function (id) {
          if (!byId[id]) err('Шаг ' + (n + 1) + ': нет детали «' + id + '».');
          else if (seen[id]) err('Деталь ' + id + ' есть и в шаге ' + seen[id] + ', и в шаге ' + (n + 1) + '.');
          else seen[id] = n + 1;
        });
        if (n > 0 && !s.sub && ids.length && ids.every(function (id) { return byId[id]; })) {
          var touches = ids.some(function (id) { return links.some(function (L) { var o = L.a.id === id ? L.b : L.b.id === id ? L.a : null; return o && placed[o.id] && L.type !== 'mesh'; }); });
          if (!touches && !ids.some(function (id) { return byId[id].group || !byId[id].p; })) warns.push('Шаг ' + (n + 1) + ' не присоединяется к тому, что собрано раньше. Если это отдельный узел, пометь шаг sub.');
        }
        ids.forEach(function (id) { placed[id] = 1; });
      });
      list.concat(flex).forEach(function (P) { if (!seen[P.id]) err('Деталь ' + P.label + ' не попала ни в один шаг.'); });
      Object.keys(subs).forEach(function (k) { if (subs[k] === 1) err('Узел «' + k + '» собран, но нет шага attach, который ставит его на модель.'); });
    }
    return { ok: !errors.length, errors: errors, warnings: warns, info: info, links: links.length, graph: { list: list, links: links, byId: byId, body: typeof rf === 'function' ? list.map(function (P) { return rf(P.i); }) : null } };
  }

  /* ---------- Откуда вставлять новые детали ----------
     Для каждого шага: группы новых деталей, направление, откуда они приходят, и расстояние.
     По этому плану книжка рисует детали «на подлёте» с красной стрелкой. */
  function plan(model, res) {
    var gr = (res || validate(model)).graph;
    if (!gr) return model.steps.map(function () { return { moves: [] }; });
    var T = pather(gr), main = {}, subs = {};
    return model.steps.map(function (s) {
      var ids = s.parts || [], map = typeof s.sub === 'string' ? (subs[s.sub] = subs[s.sub] || {}) : main, out;
      if (s.attach) ids = Object.keys(subs[s.attach] || {}).concat(ids);
      T.eye(toEye(s.look || model.look || { lat: 28, lon: 145 }));
      var mv = s.cable ? [] : T.moves(ids, map);
      if (s.attach && !mv.length && Object.keys(map).length) mv = T.float(ids, map);
      out = { moves: mv, mesh: s.cable || s.attach ? [] : T.meshes(ids, map) };
      ids.forEach(function (id) { map[id] = 1; });
      return out;
    });
  }
  /* Как деталь попадает на место: направления и свободные пути. Этим же пользуется js/assemble.js, когда сам расставляет шаги */
  function pather(gr) {
    var by = gr.byId, links = gr.links, eye = [0, 0, 0];
    function range(P, d) {   /* проекция детали на направление */
      var b = P.bb, lo = 1e9, hi = -1e9;
      [0, 3].forEach(function (i) { [1, 4].forEach(function (j) { [2, 5].forEach(function (k) { var v = b[i] * d[0] + b[j] * d[1] + b[k] * d[2]; lo = Math.min(lo, v); hi = Math.max(hi, v); }); }); });
      return [lo, hi];
    }
    function over(a, b) { return [0, 1, 2].every(function (q) { return Math.min(a[q + 3], b[q + 3]) - Math.max(a[q], b[q]) > 2; }); }
    function clear(ps, placed, d, skip, dist) {   /* пройдут ли детали по прямой */
      for (var t = 12; t <= dist; t += 12) for (var i = 0; i < ps.length; i++) for (var j = 0; j < placed.length; j++) {
        if (skip[placed[j].id + '|' + ps[i].id]) continue;
        if ((ps[i].t === 'tyre' || placed[j].t === 'tyre') && over(ps[i].bb, placed[j].bb)) continue;   /* ось проходит сквозь коробку шины */
        var A = ps[i].boxes, B = placed[j].boxes;
        for (var x = 0; x < A.length; x++) for (var y = 0; y < B.length; y++) {
          var ok = false;
          for (var q = 0; q < 3; q++) if (Math.min(A[x][q + 3] + d[q] * t, B[y][q + 3]) - Math.max(A[x][q] + d[q] * t, B[y][q]) < 2) { ok = true; break; }
          if (!ok) return false;
        }
      }
      return true;
    }
    function moves(ids, placedMap) {
      var news = ids.map(function (id) { return by[id]; }).filter(function (P) { return P && P.p; }), out = [], lost = [];
      var pm = {}; Object.keys(placedMap).forEach(function (id) { if (by[id] && by[id].p) pm[id] = 1; });
      if (!Object.keys(pm).length) {   /* первый шаг узла: самая большая деталь лежит, остальные приходят к ней */
        var big = news.slice().sort(function (a, b) { return vol(b) - vol(a); })[0];
        if (!big || news.length > 3) return [];
        pm[big.id] = 1; news = news.filter(function (P) { return P !== big; });
      }
      var isNew = {}; news.forEach(function (P) { isNew[P.id] = 1; });
      var up = {}; function f(x) { while (up[x] !== x) x = up[x]; return x; }
      news.forEach(function (P) { up[P.id] = P.id; });
      links.forEach(function (L) { if (isNew[L.a.id] && isNew[L.b.id] && L.type !== 'mesh' && L.type !== 'belt' && L.type !== 'worm') up[f(L.a.id)] = f(L.b.id); });
      var cl = {}; news.forEach(function (P) { (cl[f(P.id)] = cl[f(P.id)] || []).push(P); });
      Object.keys(cl).forEach(function (k) {
        var m = move(cl[k], pm);
        if (m === null) { lost.push(cl[k]); return; }
        if (m) { out.push(m); return; }
        if (cl[k].length < 2 || cl[k].length > 6) return;
        /* целиком не вставить (ось с кирпичами по обе стороны) — разбираем по одной детали */
        var pm2 = {}, rest = cl[k].slice(), guard = 0; Object.keys(pm).forEach(function (id) { pm2[id] = 1; });
        rest.sort(function (a, b) { return (b.t === 'axle') - (a.t === 'axle'); });
        while (rest.length && guard++ < 12) {
          var P = rest.shift(), m2 = move([P], pm2);
          if (m2 === null && rest.length) { rest.push(P); continue; }
          if (m2) {
            out.forEach(function (q) { if (q.solo && dot(q.d, m2.d) > 0.9) m2.dist = Math.max(m2.dist, q.dist + 40); });
            m2.solo = 1; out.push(m2);
          }
          pm2[P.id] = 1;
        }
      });
      /* деталь без собственного крепления (червяк в редукторе) летит вместе с той, внутри которой лежит */
      lost.forEach(function (ps) {
        var c = ps[0].bb, mid = [(c[0] + c[3]) / 2, (c[1] + c[4]) / 2, (c[2] + c[5]) / 2];
        out.some(function (m) { var inside = m.ids.some(function (id) { var b = by[id].bb; return mid[0] > b[0] && mid[0] < b[3] && mid[1] > b[1] && mid[1] < b[4] && mid[2] > b[2] && mid[2] < b[5]; }); if (inside) ps.forEach(function (P) { m.ids.push(P.id); }); return inside; });
      });
      return out;
    }
    function vol(P) { var b = P.bb; return (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]); }
    /* null — ни с чем не соединяется, false — соединяется, но прямого пути нет */
    function move(ps, pm) {
      var placed = Object.keys(pm).map(function (id) { return by[id]; }), inC = {}; ps.forEach(function (P) { inC[P.id] = 1; });
      var cand = [], skip = {}, weak = [];
      links.forEach(function (L) {
        var n = inC[L.a.id] ? L.a : inC[L.b.id] ? L.b : null; if (!n) return;
        var o = n === L.a ? L.b : L.a; if (!pm[o.id]) return;
        var d;
        if (L.type === 'stud') { d = L.d; if (n === L.a) d = [-d[0], -d[1], -d[2]]; cand.push({ d: d, w: 3, o: o }); }
        else if (L.type === 'round' || L.type === 'cross') {
          var S = n.t === 'axle' || n.t === 'pin' ? n : o, ax = S.axis || wd(S, [1, 0, 0]);
          skip[o.id + '|' + n.id] = 1;
          [1, -1].forEach(function (sg) { cand.push({ d: [ax[0] * sg, ax[1] * sg, ax[2] * sg], w: 2, o: o, shaft: true }); });
        } else if (L.type === 'tyre') { skip[o.id + '|' + n.id] = 1; var az = wd(n, [0, 0, 1]); [1, -1].forEach(function (sg) { cand.push({ d: [az[0] * sg, az[1] * sg, az[2] * sg], w: 1, o: o, shaft: true }); }); }
        else if (L.type === 'turn') cand.push({ d: wd(n, [0, n === L.a ? -1 : 1, 0]), w: 3, o: o });
        else if (L.type === 'ball') cand.push({ d: norm(sub(n.p, o.p)), w: 1, o: o });
        else if (L.type === 'worm' || L.type === 'mesh') {   /* шестерёнка без оси: опускаем её на соседнюю */
          var ga = wd(o, [0, 0, 1]), v = sub(wp(n, 0, 0, 0), wp(o, 0, 0, 0)), t = dot(v, ga), rd = [v[0] - ga[0] * t, v[1] - ga[1] * t, v[2] - ga[2] * t];
          skip[o.id + '|' + n.id] = 1;
          if (len(rd) > 5) weak.push({ d: norm(rd), w: 1, o: o });
        }
      });
      var fall = !cand.length; if (fall) cand = weak;
      if (!cand.length) return null;
      var best = null;
      cand.forEach(function (c) {
        var d = c.d, need = 0, lo = Math.min.apply(null, ps.map(function (P) { return range(P, d)[0]; }));
        if (c.shaft) cand.forEach(function (e) { need = Math.max(need, range(e.o, d)[1] - lo); });
        var size = Math.max.apply(null, ps.map(function (P) { return range(P, d)[1]; })) - lo;
        var dist = fall ? 80 : c.shaft ? Math.min(Math.max(need + 14, 40), 190) : Math.min(Math.max(44, size * 0.55), 90);
        var score = (clear(ps, placed, d, skip, dist) ? 100 : 0) + c.w * 4 - dist / 20 + (d[1] < -0.9 ? 3 : 0) + (c.shaft ? dot(d, eye) * 6 : 0);   /* ось вставляем с той стороны, с которой смотрим */
        if (!best || score > best.score) best = { score: score, d: d, dist: dist };
      });
      return best.score > 60 ? { ids: ps.map(function (P) { return P.id; }), d: best.d, dist: best.dist } : false;
    }
    /* узел ни за что не держится, пока не поставят следующую деталь: ищем сторону, с которой он пройдёт */
    function float(ids, map) {
      var ps = ids.map(function (id) { return by[id]; }).filter(function (P) { return P && P.p; }), placed = Object.keys(map).map(function (id) { return by[id]; }).filter(function (P) { return P && P.p; }), out = [];
      [[0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [1, 0, 0], [-1, 0, 0]].some(function (d) {
        if (!clear(ps, placed, d, {}, 90)) return false;
        out.push({ ids: ps.map(function (P) { return P.id; }), d: d, dist: 90 }); return true;
      });
      return out;
    }
    /* где новые шестерёнки сцепляются — для увеличенной картинки */
    function meshes(ids, map) {
      var out = [];
      links.forEach(function (L) {
        if (L.type !== 'mesh' && L.type !== 'worm') return;
        var na = ids.indexOf(L.a.id) >= 0, nb = ids.indexOf(L.b.id) >= 0;
        if (!(na || nb) || !((na || map[L.a.id]) && (nb || map[L.b.id]))) return;
        var a = wp(L.a, 0, 0, 0), b = wp(L.b, 0, 0, 0);
        out.push({ at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], ids: [L.a.id, L.b.id] });
      });
      return out;
    }
    return { move: move, moves: moves, float: float, meshes: meshes, eye: function (v) { eye = v; } };
  }

  /* направление от модели к глазу при взгляде look */
  function toEye(L) { var a = L.lat * Math.PI / 180, o = L.lon * Math.PI / 180; return [-Math.sin(o) * Math.cos(a), -Math.sin(a), -Math.cos(o) * Math.cos(a)]; }

  /* ---------- Гибкие детали ---------- */
  /* Ремень на двух шкивах: две касательные и две дуги */
  function beltPath(A, B) {
    var R = 27, ax = norm(wd(A, [0, 0, 1])), a = wp(A, 0, 0, 0), b = wp(B, 0, 0, 0), v = sub(b, a), al = dot(v, ax);
    var u = norm(sub(v, [ax[0] * al, ax[1] * al, ax[2] * al])), w = cross(ax, u), out = [], i, t;
    function pt(c, t) { return [0, 1, 2].map(function (q) { return c[q] + R * (Math.cos(t) * u[q] + Math.sin(t) * w[q]); }); }
    for (i = 0; i <= 14; i++) { t = -Math.PI / 2 + Math.PI * i / 14; out.push(pt(b, t)); }
    for (i = 0; i <= 14; i++) { t = Math.PI / 2 + Math.PI * i / 14; out.push(pt(a, t)); }
    return out;
  }
  function norm(v) { var l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function add(a, d, k) { return [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k]; }
  function place(q) { return { p: q.pos, R: parseRot(q.rot) }; }
  function item(q, by) {
    var c = CAT[q.part];
    if (c && c.t === 'belt') return { id: q.part, color: q.color, w: 5, h: 5, closed: true, path: beltPath(place(by[q.on[0]]), place(by[q.on[1]])) };
    if (c && c.t === 'string') return { id: q.part, color: q.color, w: 2.6, h: 2.6, path: q.path };
    return { id: q.part, color: q.color, m: q.pos.concat(parseRot(q.rot)) };
  }

  /* ---------- Модель → модель для книжки ----------
     Шаг: { text, parts:[…], sub:'узел' } — деталь узла; { text, attach:'узел' } — узел ставим на модель;
     { text, cable:'id мотора или датчика', port:1|-1, via } — подключаем провод. look в шаге поворачивает модель. */
  function toBook(model) {
    var by = {}, items = {};
    model.parts.forEach(function (q) { by[q.id] = q; });
    model.parts.forEach(function (q) { items[q.id] = item(q, by); });
    var hub = model.parts.filter(function (q) { return SETS.is(q.part, 'hub'); })[0], res = validate(model), pl = plan(model, res), subs = {}, twins = {};
    Object.keys(items).forEach(function (id) { items[id].key = id; });
    engage(res, items);
    /* провода на рисунках не показаны, поэтому у мотора и датчика пишем, куда их вывести */
    var wire = {}; (res.info && res.info.wires || []).forEach(function (w) {
      wire[w.part] = 'Провод ' + (SETS.is(by[w.part].part, 'motor') ? 'мотора' : 'датчика') + ' выведи ' + (model.stand ? 'наружу' : turn(w.way)) + ' и не зажимай деталями.';
    });
    var book = {
      title: model.title || 'Модель', key: model.key,
      steps: model.steps.filter(function (s) {
        if (s.twin) { if (s.sub) twins[s.twin] = (twins[s.twin] || []).concat((s.parts || []).map(function (id) { return items[id]; }).filter(Boolean)); return false; }   /* второй такой же узел: отдельно не показываем */
        return !s.cable;
      }).map(function (s) {
        var n = model.steps.indexOf(s), o = { moves: pl[n].moves, mesh: pl[n].mesh, text: s.text, parts: (s.parts || []).map(function (id) { return items[id]; }).filter(Boolean) };
        if (typeof s.sub === 'string') { o.sub = s.sub; subs[s.sub] = (subs[s.sub] || []).concat(o.parts); if (twins[s.sub]) o.times = 2; }
        if (s.attach) { o.attach = s.attach; o.subParts = o.one = subs[s.attach] || []; if (twins[s.attach]) { o.times = 2; o.subParts = o.one.concat(twins[s.attach]); } }
        if (s.look) o.look = s.look; if (s.tip || wire[(s.parts || [])[0]]) o.tip = s.tip || wire[s.parts[0]];
        if (s.dir) o.dir = s.dir;
        return o;
      }),
      look: model.look && typeof model.look.lat === 'number' ? { lat: model.look.lat, lon: model.look.lon } : { lat: 28, lon: 145 },
      show: model.show, stand: !!model.stand,
      how: model.how || model.about || '', program: model.program || '', blocks: model.blocks, moving: movingIds(model, res), spins: spins(model, res), sensors: model.sensors,
      finish: [model.how, model.program].filter(Boolean).join(' '),
      ai: true
    };
    book.twins = [].concat.apply([], Object.keys(twins).map(function (k) { return twins[k]; }));
    return book;
  }
  /* на сколько процентов предельной силы нагружен мотор в самом тяжёлом положении */
  function load(model, res) { var r = res || validate(model, { steps: false }), p = r.info && r.info.phys && r.info.phys.power; return p ? Math.round(100 * p.share) : null; }
  /* как модель едет по ровному полу: speed — м/с, pull — какой груз (граммы силы) ещё тащит, gear — во сколько раз колесо быстрее мотора */
  function ride(model, res) { var r = res || validate(model, { steps: false }), p = r.info && r.info.phys && r.info.phys.ride; return p ? { speed: Math.round(100 * p.v) / 100, pull: 5 * Math.round(p.pull / 5), gear: Math.round(100 * p.ratio) / 100, up: p.up, wheels: p.wheels } : null; }
  /* куда провод сворачивает, когда вышел из детали */
  function turn(way) {
    for (var i = 1; i < (way || []).length; i++) for (var k = 0; k < 3; k++) {
      var d = way[i][k] - way[0][k]; if (Math.abs(d) > 14) return k === 1 ? (d > 0 ? 'вниз' : 'вверх') : k === 0 ? 'вбок' : d > 0 ? 'назад' : 'вперёд';
    }
    return 'наружу';
  }
  /* Поворачиваем валы на картинке на долю зуба, чтобы зубья одной шестерёнки входили между зубьями другой.
     Вал с самым большим узлом (винт, кривошип с тягами) не трогаем, подкручиваем соседние. У всех шестерёнок
     в LDraw зуб смотрит вдоль их +x. */
  function engage(res, items) {
    var g = res.graph; if (!g || !res.info || !res.info.driven) return;
    var of = {}, set = {}, rods = res.info.linked || {}, D = res.info.driven;
    D.forEach(function (d, i) { d.parts.forEach(function (id) { of[id] = i; }); });
    var mesh = g.links.filter(function (L) { return L.type === 'mesh' && of[L.a.id] != null && of[L.b.id] != null; });
    if (!mesh.length) return;
    function weight(i) { return D[i].parts.length + (Object.keys(rods).length && D[i].parts.some(function (id) { return g.byId[id].part === '4185' || g.byId[id].t === 'pin'; }) ? 100 : 0); }
    function axes(id) { var m = items[id].m; return { c: m.slice(0, 3), x: [m[3], m[6], m[9]], y: [m[4], m[7], m[10]], z: [m[5], m[8], m[11]] }; }
    /* сдвиг ближайшего зуба от точки касания вдоль общей касательной */
    function shift(A, z, r, dir) { var st = 2 * Math.PI / z, a = -Math.atan2(dot(dir, A.y), dot(dir, A.x)); a -= Math.round(a / st) * st; return a * r; }
    function spin(i, ax, at, a) {
      var c = Math.cos(a), s = Math.sin(a), x = ax[0], y = ax[1], z = ax[2], t = 1 - c;
      var R = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
      D[i].parts.forEach(function (id) {
        var m = items[id] && items[id].m; if (!m) return;
        var v = [m[0] - at[0], m[1] - at[1], m[2] - at[2]], q = [0, 1, 2].map(function (k) { return at[k] + R[k * 3] * v[0] + R[k * 3 + 1] * v[1] + R[k * 3 + 2] * v[2]; });
        items[id].m = q.concat(mmul(R, m.slice(3)));
      });
    }
    var left = mesh.slice();
    while (left.length) {
      var ids = {}; left.forEach(function (L) { ids[of[L.a.id]] = ids[of[L.b.id]] = 1; });
      var root = Object.keys(ids).sort(function (a, b) { return weight(b) - weight(a); })[0]; set[root] = 1;
      for (var go = true; go;) {
        go = false;
        left = left.filter(function (L) {
          var P = L.a, Q = L.b, ip = of[P.id], iq = of[Q.id];
          if (set[ip] && set[iq]) return false;
          if (!set[ip] && !set[iq]) return true;
          if (!set[ip]) { P = L.b; Q = L.a; iq = ip; }
          var A = axes(P.id), B = axes(Q.id), v = sub(B.c, A.c);
          var da = norm(add(v, A.z, -dot(v, A.z))), db = norm(add([-v[0], -v[1], -v[2]], B.z, dot(v, B.z)));
          var T = cross(A.z, da), sg = dot(cross(B.z, db), T) < 0 ? -1 : 1, pt = 2 * Math.PI * P.c.r / P.c.z;
          var u = shift(A, P.c.z, P.c.r, da) + pt / 2 - sg * shift(B, Q.c.z, Q.c.r, db); u -= Math.round(u / pt) * pt;
          spin(iq, B.z, B.c, sg * u / Q.c.r);
          set[iq] = 1; go = true; return false;
        });
      }
    }
  }
  /* какие детали крутит мотор — для страницы «Как это работает» */
  function movingIds(model, res) {
    var out = {};
    if (res.info && res.info.driven) res.info.driven.forEach(function (d) { d.parts.forEach(function (id) { out[id] = d.speed; }); });
    if (res.info && res.info.linked) Object.keys(res.info.linked).forEach(function (id) { out[id] = 0; });   /* тяги и рычаги, которые двигает кривошип */
    return out;
  }
  /* куда крутится каждая часть механизма: знак скорости вокруг оси вала. Точка касания двух шестерёнок движется одинаково */
  function spins(model, res) {
    var g = res.graph, out = [], bodies = {}, of = {};
    if (!g || !res.info || !res.info.driven) return out;
    res.info.driven.forEach(function (d, i) { bodies[i] = { parts: d.parts, speed: Math.abs(d.speed), dir: 0 }; d.parts.forEach(function (id) { of[id] = i; }); });
    var ax = function (P) { return P.axis || wd(P, [0, 0, 1]); };
    Object.keys(bodies).forEach(function (i) {
      var b = bodies[i], S = b.parts.map(function (id) { return g.byId[id]; }).filter(function (P) { return P.t === 'axle'; })[0];
      b.axis = S ? S.axis : [0, 1, 0]; b.at = S ? S.p0 : [0, 0, 0]; b.span = S ? S.span : [0, 0];
      if (S && g.links.some(function (L) { return L.motor && (L.a === S || L.b === S); })) { b.dir = 1; b.motor = true; }
      b.names = b.parts.map(function (id) { return g.byId[id]; }).filter(function (P) { return P.t === 'gear' || P.t === 'worm'; }).map(function (P) { return { part: P.part, z: P.c.z || 1, t: P.t, kind: P.c.kind }; });
    });
    for (var n = 0; n < 4; n++) g.links.forEach(function (L) {
      if (L.type !== 'mesh' && L.type !== 'belt') return;
      var A = bodies[of[L.a.id]], B = bodies[of[L.b.id]]; if (!A || !B || !A.dir === !B.dir) return;
      var P = L.a, Q = L.b; if (!A.dir) { var t = A; A = B; B = t; P = L.b; Q = L.a; }
      if (L.type === 'belt') { B.dir = A.dir * (dot(A.axis, B.axis) < 0 ? -1 : 1); return; }
      var cp = wp(P, 0, 0, 0), cq = wp(Q, 0, 0, 0), v = sub(cq, cp), c;
      if (Math.abs(dot(ax2(P), ax2(Q))) > 0.9) c = add(cp, v, P.c.r / (P.c.r + Q.c.r));
      else { var u = dot(v, ax2(Q)); c = add(cp, ax2(Q), u); }
      var va = cross(A.axis, sub(c, cp)), vb = cross(B.axis, sub(c, cq));
      B.dir = A.dir * (dot(va, vb) < 0 ? -1 : 1);
    });
    function ax2(P) { return wd(P, [0, 0, 1]); }
    Object.keys(bodies).forEach(function (i) { out.push(bodies[i]); });
    return out;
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

  return { stand: stand, standPoint: standPoint, validate: validate, plan: plan, pather: pather, toEye: toEye, toBook: toBook, load: load, ride: ride, mmul: mmul, fromBook: fromBook, catalog: catalog, parseRot: parseRot, rotName: rotName, ROT: ROT, CAT: CAT, SET: SET, G: G, COLOR_NAMES: COLOR_NAMES };
})();

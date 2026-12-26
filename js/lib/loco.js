/* Паровоз: две конические передачи одна за другой крутят ведущую ось, тяги передают вращение на передние колёса */
LIB.def('loco', {
  name: 'Паровоз', short: 'Едет, а тяги на колёсах ходят, как у настоящего',
  title: 'Паровоз', sensors: ['dist'], words: ['паровоз', 'поезд', 'локомотив', 'тепловоз', 'электричк', 'вагон', 'железн', 'машин', 'авто', 'грузовик', 'трактор', 'едет', 'ездит'],
  about: 'Паровоз с трубой и будкой машиниста едет сам, а зелёные тяги на колёсах ходят, как у настоящего.', look: { lat: 24, lon: 42 },
  strong: 97, motor: 32,
  zone: function (p, x, z, h, unit) { if (Math.abs(x) > 1.9 && z > 6 && h >= 5) return 'Будка'; if (p === '4286' || p === '3062b') return 'Передний щиток'; if (p === '4185' || p === '32524') return 'Колесо или тяга'; return ''; },
  how: 'Мотор стоит в будке. Его маленькая коническая шестерёнка крутит большую бежевую, а рядом с ней вторая пара шестерёнок опускает вращение на ось колёс. Колёса крутятся почти в три раза медленнее мотора, зато сильнее. Зелёные тяги надеты на пальцы в колёсах и крутят переднюю пару. Справа пальцы сдвинуты на четверть оборота: когда одна тяга не может толкать, толкает другая.',
  program: function (o) { return (o.dist ? 'Паровоз едет, пока датчик под круглой дверцей не увидит преграду. Тогда он останавливается, гудит и отъезжает назад.' : 'Паровоз едет вперёд, гудит на станции и возвращается.') + ' Если он поехал назад, поменяй направление мотора в блоках программы.'; },
  blocks: function (o) { return o.dist ? [['start', ['motorPower', 6], ['motorOn', 'cw'], ['waitNear', 4], ['motorStop'], ['sound', 7], ['motorBack', 2], ['forever', null]]] : [['start', ['motorPower', 6], ['motorFwd', 4], ['sound', 7], ['wait', 1], ['motorBack', 4]]]; },
  build: function (M, o) {
    var C = LIB.C, S = [-2, 1], W = [-3, 2], R = { lat: 24, lon: 318 };
    M.y0 = 2;
    /* рама */
    M.step(); S.forEach(function (x) { M.b('3703', C.LIME, x, -4, 0, 'Y90'); });
    M.step(); M.b('32001', C.ORANGE, -3, -9, -1); M.b('32001', C.ORANGE, -3, 7, -1);
    M.step(); S.forEach(function (x) { M.b('3701', C.LIME, x, -8, 0, 'Y90'); });
    M.step(); M.b('32001', C.ORANGE, -3, 11, -1);
    M.step(); M.b('3700', C.LIME, -1, 6, 0); M.b('3700', C.LIME, -1, 7, 0);
    M.step(); M.b('57909', C.DGREY, -1, 11, 0, 'Y270');
    M.step(); if (o.dist) M.b('20844', C.WHITE, -1, -10, 0, 'Y270', 'dist'); else M.b('3001', C.AZURE, -1, -9, 0, 'Y90');
    M.step(); M.a('18575', C.BLACK, -0.5, 4, 14, '+x'); M.a('3706', C.BLACK, 0, 4, 14, '+x');
    M.step(); M.a('3706', C.BLACK, 0, -2, 14, '+x');
    M.step(); M.b('3709b', C.ORANGE, -2, -8, 3);
    M.step(); S.forEach(function (x) { M.b('60479', C.WHITE, x, -6, 3, 'Y90'); });
    M.step(); S.forEach(function (x) { M.b('3710', C.WHITE, x, 2, 4, 'Y90'); });
    M.sub('Передача', function () {
      M.step(); M.b('3701', C.LIME, -2, 2, 5, 'Y90');
      M.step(); M.a('87083', C.DGREY, 0, 4, 54, '-x'); M.a('32270', C.BLACK, -0.5, 4, 54, '+x');
      M.step(); M.a('32123a', C.YELLOW, 0.25, 4, 54, '+x'); M.a('32198', C.TAN, 0.85, 4, 54, '+x');
      M.step(); M.b('3701', C.LIME, 1, 2, 5, 'Y90');
    });
    M.sub('Мотор', function () {
      M.step(); M.b('21980', C.WHITE, -1, 6, 3, 'I', 'motor');
      M.step(); M.a('32062', C.RED, 0, 6, 54, '+z'); M.a('32270', C.BLACK, 0, 5.5, 54, '+z');
    }, '', { tip: 'Поверни маленькую шестерёнку, чтобы её зубья вошли между зубьями бежевой.' });
    /* котёл */
    M.step(); M.b('19071c01', C.WHITE, -2, -6, 4, 'I', 'hub');
    M.step(); [-2, 0].forEach(function (x) { M.b('3003', C.BLACK, x, -8, 4); });
    M.step(); [-2, 0].forEach(function (x) { M.b('3003', C.BLACK, x, -8, 7); });
    M.step(); M.b('3710', C.WHITE, -2, -7, 10);
    M.step(); [-2, 0].forEach(function (x) { M.b('44728', C.WHITE, x, -8, 10); });
    M.step(); W.forEach(function (x) { M.b('42022', C.LIME, x, -5, 10); });
    M.sub('Дверца', function () {
      M.step(); M.b('60474', C.AZURE, -2, -8.6, 3.5, 'X270');
      M.step(); M.b('4032b', C.GREEN, -1, -9, 6, 'X270');
      M.step(); M.b('15535', C.DGREY, -1, -9.4, 6, 'X270');
    });
    M.sub('Труба', function () {
      [[0, 1], [2, 3], [4]].forEach(function (q) { M.step(); q.forEach(function (i) { M.b('2654a', C.BLACK, -1, -8, 11 + i); }); });
      M.step(); M.b('15535', C.DGREY, -1, -8, 16);
    });
    M.step(); M.b('4032b', C.GREEN, -1, -2, 13);
    M.step(); M.b('6143', C.GLASS, -1, -2, 14); M.b('18674', C.WHITE, -1, -2, 17);
    /* будка */
    M.step(); W.forEach(function (x) { M.b('3004', C.AZURE, x, 6, 0, 'Y90'); });
    M.step(); W.forEach(function (x) { M.b('3004', C.AZURE, x, 12, 0, 'Y90'); });
    M.step(); W.forEach(function (x) { M.b('3702', C.LIME, x, 6, 3, 'Y90'); });
    M.step(); W.forEach(function (x) { M.b('3010', C.AZURE, x, 6, 6, 'Y90'); });
    M.step(); W.forEach(function (x) { M.b('3004', C.AZURE, x, 10, 6, 'Y90'); });
    M.step(); [-3, 1].forEach(function (x) { M.b('3003', C.AZURE, x, 12, 6); });
    M.step(); W.forEach(function (x) { M.b('3666', C.WHITE, x, 6, 9, 'Y90'); });
    M.step(); W.forEach(function (x) { M.b('3023', C.WHITE, x, 12, 9, 'Y90'); });
    M.step(); M.b('32001', C.ORANGE, -3, 6, 10);
    M.step(); W.forEach(function (x) { M.b('3666', C.WHITE, x, 8, 10, 'Y90'); });
    M.step(); W.forEach(function (x) { M.b('60481', C.GREY, x, 6, 11); });
    M.step(); W.forEach(function (x) { M.b('60481', C.GREY, x, 12, 11, 'Y180'); });
    M.sub('Крыша', function () {
      M.step(); M.b('32059', C.LIME, -3, 6, 17); M.b('32059', C.LIME, -3, 10, 17, 'Y180');
      [[0, 1], [2, 3]].forEach(function (q) { M.step(); q.forEach(function (i) { M.b('4162', C.GREY, -2 + i, 6, 18, 'Y90'); }); });
    });
    /* цилиндры и скотосбрасыватель */
    M.step(); W.forEach(function (x) { M.b('3023', C.WHITE, x, -8, 0, 'Y90'); });
    M.step(); [-3, -2].forEach(function (x) { M.b('4286', C.ORANGE, x, -11, 0); });
    M.step(); [1, 2].forEach(function (x) { M.b('4286', C.ORANGE, x, -11, 0); });
    M.step(); W.forEach(function (x) { M.b('3062b', C.TYELLOW, x, -9, 3); });
    /* колёса */
    M.step(); M.a('44294', C.GREY, 0, 10, 14, '+x');
    M.step(); [-2.5, 2.5].forEach(function (x) { M.a('3713', C.GREY, x, 10, 14, '+x'); });
    M.step(); [-3.25, 3.25].forEach(function (x) { M.a('4185', C.GLASS, x, 10, 14, '+x'); });
    M.step(); M.a('32123a', C.YELLOW, -2.25, -2, 14, '+x'); M.a('32123a', C.YELLOW, 2.25, -2, 14, '+x');
    M.step(); M.a('32123a', C.YELLOW, -2.25, 4, 14, '+x');
    M.step(); [-2, 4].forEach(function (z) { M.a('4185', C.GLASS, -2.75, z, 14, '+x'); });
    /* передний конец тяги крутится на гладкой оси, задний держит штифт: на двух тугих штифтах с каждой стороны мотор работал бы на пределе */
    M.step(); M.a('18651', C.BLACK, -3.5, -2, 34, '-x'); M.a('2780', C.BLACK, -3, 4, 34, '+x');
    M.step(); M.a('32524', C.GREEN, -3.5, 1, 34, '+x');
    M.step(); M.a('3713', C.GREY, -4.5, -2, 34, '+x');
    M.step('', { look: R }); [-2, 4].forEach(function (z) { M.a('4185', C.GLASS, 2.75, z, 14, '+x@90'); });
    M.step('', { look: R, tip: 'Слева пальцы сверху, а здесь ставь их спереди: на четверть оборота дальше. Так паровоз не застрянет.' }); M.a('18651', C.BLACK, 3.5, -3, 14, '+x'); M.a('2780', C.BLACK, 3, 3, 14, '+x');
    M.step('', { look: R }); M.a('32524', C.GREEN, 3.5, 0, 14, '+x');
    M.step('', { look: R, tip: 'Прижми втулку к балке, но оставь щёлку: балка должна легко крутиться.' }); M.a('3713', C.GREY, 4.5, -3, 14, '+x');
  }
});

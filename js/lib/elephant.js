/* Слон: червяк крутит ось с кривошипами, балки ног ходят по кругу, левые и правые ноги сдвинуты на четверть оборота */
LIB.def('elephant', {
  name: 'Слон', short: 'Идёт на четырёх ногах',
  title: 'Шагающий слон', sensors: ['dist'], words: ['слон', 'мамонт', 'животн', 'звер', 'шага', 'ходяч', 'ноги', 'робот'],
  about: 'Большой слон идёт на четырёх ногах и останавливается перед преградой.', look: { lat: 20, lon: 42 },
  how: 'Мотор крутит червяк, а червяк медленно поворачивает большую шестерёнку: один оборот за 24 оборота мотора, поэтому ноги сильные. На концах осей стоят шкивы с пальцами. Пальцы водят балки с ногами по кругу: нога опускается, толкает слона вперёд, поднимается и делает новый шаг.',
  program: function (o) { return (o.dist ? 'Слон идёт, пока датчик под хоботом не увидит преграду. Тогда он останавливается, трубит и отходит назад.' : 'Слон идёт вперёд, останавливается, трубит и идёт дальше.') + ' Если он пошёл назад, поменяй направление мотора в блоках программы.'; },
  blocks: function (o) { return o.dist ? [['start', ['motorPower', 10], ['motorOn', 'cw'], ['waitNear', 4], ['motorStop'], ['sound', 2], ['motorBack', 5], ['forever', null]]] : [['start', ['motorPower', 10], ['motorFwd', 8], ['sound', 2], ['wait', 1], ['forever', null]]]; },
  build: function (M, o) {
    var C = LIB.C, S = [-2, 1];
    M.y0 = 4;
    var W = [-3, 2];
    M.step();
    S.forEach(function (x) { M.b('3703', C.LIME, x, -2, 3, 'Y90'); });
    M.step('', { look: { lat: -24, lon: 42 } });
    M.b('3710', C.WHITE, -2, -2, 2); M.b('3710', C.WHITE, -2, -1, 2); M.b('3710', C.WHITE, -2, 6, 2); M.b('64799', C.GREY, -2, 10, 2);
    M.step();
    if (o.dist) M.b('20844', C.WHITE, -1, -4, 3, 'Y270', 'dist'); else M.b('57909', C.DGREY, -1, -2, 3, 'Y90');
    M.b('3003', C.BLACK, -1, 6, 3); M.b('3003', C.BLACK, -1, 11, 3);
    M.step();
    M.a('3648b', C.DGREY, 0, 3, 38, '+x'); M.a('44294', C.GREY, 0, 3, 38, '+x');
    M.step();
    M.a('44294', C.GREY, 0, 9, 38, '+x');
    M.step();
    M.b('3001', C.ORANGE, -2, -2, 6); M.b('3001', C.ORANGE, -2, 12, 6);
    M.step();
    M.b('3023', C.WHITE, -2, 0, 6); M.b('3023', C.WHITE, 0, 0, 6); M.b('3710', C.WHITE, -2, 0, 7);
    M.step();
    M.b('3700', C.LIME, -1, 0, 8);
    M.step();
    M.b('3001', C.ORANGE, -2, -2, 9); M.b('3001', C.ORANGE, -2, 12, 9);
    M.sub('Мотор', function () {
      M.step();
      M.b('21980', C.WHITE, -1, 5, 6, 'I', 'motor');
      M.step();
      M.a('32123a', C.YELLOW, 0, 4.75, 78, '+z'); M.a('32123a', C.YELLOW, 0, 4.25, 78, '+z'); M.a('32905', C.GREY, 0, 3, 78, '+z');
      M.step();
      M.a('32123a', C.YELLOW, 0, 1.75, 78, '+z'); M.a('32123a', C.YELLOW, 0, 1.25, 78, '+z'); M.a('3706', C.BLACK, 0, 3, 78, '+z');
    });
    M.sub('Бок', function (i) {
      var x = W[1 - i];
      M.step(); M.b('3895', C.LIME, x, -2, 9, 'Y90'); M.b('3701', C.LIME, x, 10, 9, 'Y90');
      M.step(); M.b('60479', C.WHITE, x, 0, 12, 'Y90');
      M.step(); M.b('3004', C.AZURE, x, 2, 13, 'Y90'); M.b('3010', C.AZURE, x, 4, 13, 'Y90'); M.b('3004', C.AZURE, x, 8, 13, 'Y90');
      M.step(); M.b('3666', C.WHITE, x, 3, 16, 'Y90');
    }, '', { twin: true });
    M.step();
    M.b('32001', C.ORANGE, -3, -2, 12); M.b('32001', C.ORANGE, -3, 12, 12);
    M.step();
    M.b('4282', C.BLACK, -2, -2, 13, 'Y90'); M.b('4282', C.BLACK, 0, -2, 13, 'Y90');
    M.step();
    M.b('19071c01', C.WHITE, -2, 3, 14, 'I', 'hub');
    M.step();
    W.forEach(function (x) { M.b('42022', C.LIME, x, 4, 20); });
    M.step();
    [-2, -1, 0, 1].forEach(function (x) { M.b('4286', C.ORANGE, x, 11, 14, 'Y180'); });
    /* голова */
    M.step();
    M.b('31493', C.DGREY, -2, -2, 14); M.b('3700', C.LIME, 0, -2, 14);
    M.step();
    M.b('3700', C.LIME, -2, -1, 14); M.b('31493', C.DGREY, 0, -1, 14); M.b('31493', C.DGREY, -2, 0, 14); M.b('3700', C.LIME, 0, 0, 14);
    M.sub('Голова', function () {
      M.step(); [-2, 0].forEach(function (x) { M.b('32001', C.ORANGE, x, -5, 17, 'Y90'); });
      M.step(); M.b('3701', C.LIME, 1, -6, 18, 'Y90'); M.b('31493', C.DGREY, -1, -3, 18);
      M.step(); [0.5, -0.5].forEach(function (x) { M.put('32526', C.GREEN, [x * 20, -78, -120], 'Y90*X270'); });
      M.step(); M.b('3701', C.LIME, -2, -6, 18, 'Y90');
      M.step(); [-5, -4].forEach(function (z) { M.a('2780', C.BLACK, -1, z, 158, '+x'); M.a('2780', C.BLACK, 1, z, 158, '+x'); });
      M.step(); M.b('87087', C.WHITE, -2, -6, 21); M.b('3004', C.AZURE, -1, -6, 21); M.b('87087', C.WHITE, 1, -6, 21);
      M.step(); M.b('3001', C.AZURE, -2, -5, 21); M.b('3001', C.AZURE, -2, -3, 21);
      M.step(); [-2, -1, 0, 1].forEach(function (x) { M.b('3040b', C.LIME, x, -6, 24); });
      M.step(); S.forEach(function (x) { M.b('98138p07', C.WHITE, x, -6.4, 21.5, 'X270'); });
      M.step(); M.b('44728', C.WHITE, -2, -4, 24, 'Y270'); M.b('44728', C.WHITE, 1, -4, 24, 'Y90');
      M.step(); M.b('3040b', C.BLACK, -1, -4, 24, 'Y180'); M.b('3040b', C.BLACK, 0, -4, 24, 'Y180'); S.forEach(function (x) { M.b('50950', C.LIME, x, -4, 25, 'Y180'); });
      M.step(); M.b('60474', C.AZURE, -2.6, -5, 17.5, 'Z270'); M.b('60474', C.AZURE, 2.2, -5, 17.5, 'Z90');
    });
    /* ноги */
    M.step();
    [3, 9].forEach(function (z) { [-2.5, 2.5].forEach(function (x) { M.a('3713', C.GREY, x, z, 38, '+x'); }); });
    M.step();
    [3, 9].forEach(function (z) { M.a('4185', C.GLASS, -3.25, z, 38, '+x'); M.a('4185', C.GLASS, 3.25, z, 38, '+x@90'); });
    M.step();
    [3, 9].forEach(function (z) { M.a('2780', C.BLACK, -3.5, z, 58, '+x'); M.a('2780', C.BLACK, 3.5, z - 1, 38, '+x'); });
    [0, 1].forEach(function (i) {
      var x = i ? 3.5 : -4.5, x2 = i ? 3.5 : -5.5, z0 = i ? 1 : 2, h = i ? 3 : 5.5;
      M.step(); M.b('3702', C.LIME, x, z0, h, 'Y90');
      M.step(); [0, 6].forEach(function (d) { M.b('6143', C.GLASS, x2, z0 + d, h - 3); });
      M.step(); [0, 6].forEach(function (d) { M.b('3003', d ? C.BLACK : C.AZURE, x2, z0 + d, h - 6); });
      M.step(); [0, 6].forEach(function (d) { M.b('3709b', C.ORANGE, i ? 1.5 : -5.5, z0 + d, h - 7); });
    });
  }
});

/* Слон: червяк крутит ось с кривошипами, балки ног ходят по кругу, левые и правые ноги сдвинуты на четверть оборота */
LIB.def('elephant', {
  name: 'Слон', short: 'Идёт на четырёх ногах',
  title: 'Шагающий слон', sensors: ['dist'], words: ['слон', 'мамонт', 'животн', 'звер', 'шага', 'ходяч', 'ноги', 'робот'],
  about: 'Слон с хоботом, бивнями и хвостом идёт на четырёх ногах. Хобот можно поднять рукой.', look: { lat: 20, lon: 42 },
  strong: 99, motor: 18,
  zone: function (p, x, z, h, unit) { if (p === '60474') return 'Ухо'; if (p === '32526') return 'Хобот'; if (p === '4519') return 'Бивень'; if (Math.abs(x) > 2.9 && h < 13 && p !== '2780') return 'Нога'; return ''; },
  how: 'Мотор крутит червяк, а червяк медленно поворачивает шестерёнку: один оборот за 24 оборота мотора, поэтому ноги сильные. На концах осей стоят прозрачные шкивы с пальцами. Пальцы водят балки с ногами по кругу: нога опускается, толкает слона вперёд, поднимается и делает новый шаг. Левые и правые ноги шагают по очереди.',
  program: function (o) { return (o.dist ? 'Слон идёт, пока датчик под хоботом не увидит преграду. Тогда он останавливается, трубит и отходит назад.' : 'Слон идёт вперёд, останавливается, трубит и идёт дальше.') + ' Если он пошёл назад, поменяй направление мотора в блоках программы.'; },
  blocks: function (o) { return o.dist ? [['start', ['motorPower', 10], ['motorOn', 'cw'], ['waitNear', 4], ['motorStop'], ['sound', 2], ['motorBack', 5], ['forever', null]]] : [['start', ['motorPower', 10], ['motorFwd', 8], ['sound', 2], ['wait', 1], ['forever', null]]]; },
  build: function (M, o) {
    var C = LIB.C, S = [-2, 1], W = [-3, 2], R = { lat: 20, lon: 318 }, B = { lat: 26, lon: 138 };
    M.y0 = 4;
    /* рама с двумя осями */
    M.step(); S.forEach(function (x) { M.b('3895', C.LIME, x, 0, 3, 'Y90'); });
    M.step('', { look: { lat: -24, lon: 42 } }); M.b('3710', C.WHITE, -2, 11, 2);
    M.step(); M.b('3710', C.WHITE, -2, 6, 2); M.b('3700', C.LIME, -1, 6, 3);
    M.step(); M.a('3648b', C.DGREY, 0, 3, 38, '+x'); M.a('3706', C.BLACK, 0, 3, 38, '+x');
    M.step(); M.a('3706', C.BLACK, 0, 9, 38, '+x');
    /* передняя стенка */
    M.step(); M.b('32001', C.ORANGE, -3, -1, 6);
    if (o.dist) { M.step('', { look: { lat: -24, lon: 42 } }); M.b('20844', C.WHITE, -1, -4, 3, 'Y270', 'dist'); }
    M.step(); M.b('3666', C.WHITE, -3, 0, 7);
    M.step(); M.b('3701', C.LIME, -2, 0, 8);
    M.step(); M.b('3710', C.WHITE, -2, 0, 11);
    M.step(); M.b('3023', C.WHITE, -2, 0, 12); M.b('3023', C.WHITE, 0, 0, 12);
    M.sub('Мотор', function () {
      M.step(); M.b('21980', C.WHITE, -1, 5, 6, 'I', 'motor');
      M.step(); M.a('3713', C.GREY, 0, 4.5, 78, '+z');
      M.step(); M.a('32905', C.GREY, 0, 3, 78, '+z');
      M.step(); M.a('3713', C.GREY, 0, 1.5, 78, '+z'); M.a('44294', C.GREY, 0, 2.5, 78, '+z');
    });
    /* круп и спина */
    M.step(); M.b('3010', C.AZURE, -2, 11, 6);
    /* посередине крупа проём: туда выходит провод мотора */
    M.step(); [-2, 1].forEach(function (x) { M.b('3040b', C.LIME, x, 11, 9, 'Y180'); });
    M.step(); [-2, 1].forEach(function (x) { M.b('6141', C.BLACK, x, 11, 12); });
    M.step(); M.b('4282', C.BLACK, -2, -4, 13, 'Y90'); M.b('4282', C.BLACK, 0, -4, 13, 'Y90');
    M.step(); M.b('19071c01', C.WHITE, -2, 0, 14, 'I', 'hub');
    M.step(); W.forEach(function (x) { M.b('42022', C.LIME, x, 1, 20); });
    M.step('', { look: B }); [-2, -1].forEach(function (x) { M.b('4286', C.ORANGE, x, 8, 14, 'Y180'); });
    M.step('', { look: B }); [0, 1].forEach(function (x) { M.b('4286', C.ORANGE, x, 8, 14, 'Y180'); });
    M.sub('Хвост', function () {
      M.step(); M.b('3176', C.GREY, -1, 11, 14, 'Y180'); M.a('87083', C.DGREY, 0, 13.5, 84, '+y');
      M.step(); M.a('3713', C.GREY, 0, 13.5, 102, '+y'); M.a('3713', C.GREY, 0, 13.5, 54, '+y');
    }, '', { look: B });
    M.sub('Голова', function () {
      M.step(); M.b('3001', C.AZURE, -2, -3, 14);
      M.step(); M.b('31493', C.DGREY, -3, -4, 14); M.b('31493', C.DGREY, 1, -4, 14);
      M.step(); S.forEach(function (x) { M.b('3701', C.LIME, x, -6, 17, 'Y90'); });
      M.step(); M.b('3001', C.ORANGE, -1, -4, 17, 'Y90');
      M.step(); M.a('2780', C.BLACK, -1, -5, 150, '+x'); M.a('2780', C.BLACK, 1, -5, 150, '+x');
      M.step(); [-0.5, 0.5].forEach(function (x) { M.a('32526', C.GREEN, x, -5, 150, '+x@270'); });
      M.step(); M.a('2780', C.BLACK, 0, -5, 70, '+x');
      M.step(); M.a('4519', C.GREY, -2, -4.5, 126, '+z'); M.a('4519', C.GREY, 2, -4.5, 126, '+z');
      M.step(); M.b('3700', C.LIME, -1, -6, 20);
      M.step(); M.b('87087', C.WHITE, -2, -6, 20); M.b('87087', C.WHITE, 1, -6, 20);
      M.step(); M.b('3001', C.AZURE, -2, -5, 20); M.b('3001', C.ORANGE, -2, -3, 20);
      M.step(); [-2, 0].forEach(function (x) { M.b('32001', C.ORANGE, x, -6, 23, 'Y90'); });
      M.step(); M.b('44728', C.WHITE, -2, -3, 24, 'Y270'); M.b('44728', C.WHITE, 1, -3, 24, 'Y90');
      M.step(); [-1, 0].forEach(function (x) { M.b('93273', C.AZURE, x, -6, 24); });
      M.step(); S.forEach(function (x) { M.b('50950', C.LIME, x, -6, 24); });
      M.step(); S.forEach(function (x) { M.b('98138p07', C.WHITE, x, -6.4, 20.5, 'X270'); });
      M.step(); M.b('60474', C.AZURE, -2.6, -4, 17.5, 'Z270'); M.b('60474', C.AZURE, 2.2, -4, 17.5, 'Z90');
    });
    /* ноги */
    M.step(); [3, 9].forEach(function (z) { M.a('32123a', C.YELLOW, -2.25, z, 38, '+x'); });
    M.step(); [3, 9].forEach(function (z) { M.a('4185', C.GLASS, -2.75, z, 38, '+x'); });
    M.step(); [3, 9].forEach(function (z) { M.a('2780', C.BLACK, -3, z, 58, '+x'); });
    legs(0);
    M.step('', { look: R }); [3, 9].forEach(function (z) { M.a('32123a', C.YELLOW, 2.25, z, 38, '+x'); });
    M.step('', { look: R }); [3, 9].forEach(function (z) { M.a('4185', C.GLASS, 2.75, z, 38, '+x@90'); });
    M.step('', { look: R, tip: 'Слева пальцы сверху, а здесь ставь их спереди: на четверть оборота дальше. Тогда ноги шагают по очереди.' }); [3, 9].forEach(function (z) { M.a('2780', C.BLACK, 3, z - 1, 38, '+x'); });
    function legs(i) {
      var x = i ? 3 : -4, x2 = i ? 3 : -5, z0 = i ? 1 : 2, h = i ? 3 : 5.5, v = i ? { look: R } : null;
      M.step('', v); M.b('3702', C.LIME, x, z0, h, 'Y90');
      M.step('', v); M.b('3003', C.AZURE, x2, z0, h - 3);
      M.step('', v); [6, 7].forEach(function (d) { M.b('3004', C.AZURE, x2, z0 + d, h - 3); });
      M.step('', v); M.b('4162', C.GREY, i ? 4 : -5, z0, h, 'Y90');
      M.step('', v); [0, 6].forEach(function (d) { M.b('3003', C.BLACK, x2, z0 + d, h - 6); });
      M.step('', v); [0, 6].forEach(function (d) { M.b('3709b', C.ORANGE, i ? 1 : -5, z0 + d, h - 7); });
    }
    legs(1);
  }
});

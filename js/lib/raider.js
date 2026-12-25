/* Вертолёт: одна коническая шестерёнка между двумя маленькими — несущий винт сверху и толкающий винт в хвосте крутятся от одного мотора */
LIB.def('raider', {
  name: 'Вертолёт', short: 'Два винта от одного мотора',
  title: 'Вертолёт', sensors: ['dist'], words: ['вертолет', 'верталет', 'геликоптер', 'коптер', 'винт', 'пропеллер', 'самолет', 'лета', 'воен'],
  about: 'Большой вертолёт: один мотор крутит сразу два винта, верхний и хвостовой.', look: { lat: 22, lon: 42 }, wired: true,
  how: 'Мотор стоит на хабе и крутит маленькую коническую шестерёнку. Она поворачивает большую шестерёнку на вертикальном валу: на нём несущий винт. С другой стороны большую шестерёнку касается ещё одна маленькая: она крутит длинную ось и винт в хвосте.',
  program: function (o) { return o.dist ? 'Поднеси руку к датчику в носу: вертолёт запускает винты и разгоняет их, а потом останавливается.' : 'Вертолёт медленно запускает винты, разгоняет их и плавно останавливает.'; },
  blocks: function (o) { return o.dist ? [['start', ['light', 1], ['waitNear', 4], ['light', 4], ['motorPower', 3], ['motorFwd', 2], ['motorPower', 8], ['motorFwd', 5], ['forever', null]]] : [['start', ['light', 4], ['motorPower', 3], ['motorFwd', 2], ['motorPower', 8], ['motorFwd', 5], ['motorPower', 3], ['motorFwd', 2]]]; },
  build: function (M, o) {
    var C = LIB.C, S = [-2, 0], W = [-3, 2];
    M.step();
    S.forEach(function (x) { M.b('4282', C.BLACK, x, -4, 3, 'Y90'); });
    M.step();
    [0, 2, 4, 8].forEach(function (z) { M.b('3709b', C.ORANGE, -2, z, 4); });
    M.step();
    M.b('32001', C.ORANGE, -3, 6, 4); M.b('32001', C.ORANGE, -3, 10, 4);
    M.step('', { look: { lat: -24, lon: 42 } });
    W.forEach(function (x) { M.b('31493', C.DGREY, x, 6, 1, 'Y90'); });
    M.step('', { look: { lat: -24, lon: 42 } });
    W.forEach(function (x) { M.b('18746', C.ORANGE, x, 4, 0); });
    M.step();
    W.forEach(function (x) { M.b('3703', C.LIME, x, -2, 5, 'Y90'); });
    M.step();
    M.b('19071c01', C.WHITE, -2, 0, 5, 'I', 'hub');
    M.step();
    W.forEach(function (x) { M.b('3010', C.AZURE, x, 6, 8, 'Y90'); M.b('3701', C.LIME, x, 10, 8, 'Y90'); });
    M.step();
    W.forEach(function (x) { M.b('3701', C.LIME, x, 6, 11, 'Y90'); });
    M.step();
    W.forEach(function (x) { M.b('3004', C.AZURE, x, 10, 11, 'Y90'); M.b('3004', C.AZURE, x, 12, 11, 'Y90'); });
    /* нос — до мотора: штекеры мотора и датчика вставляют в хаб, пока сверху открыто */
    M.step();
    if (o.dist) M.b('20844', C.WHITE, -1, -6, 4, 'Y270', 'dist'); else M.b('3001', C.ORANGE, -1, -6, 4, 'Y90');
    M.step();
    S.forEach(function (x) { M.b('3003', C.BLACK, x, -2, 4); }); [-2, 1].forEach(function (x) { M.b('3665a', C.ORANGE, x, -4, 4, 'I'); });
    M.step();
    M.b('3001', C.ORANGE, -2, -4, 7); M.b('3001', C.ORANGE, -2, -2, 7);
    M.step();
    S.forEach(function (x) { M.b('3003', C.AZURE, x, -2, 10); });
    M.step();
    [-2, -1, 0, 1].forEach(function (x) { M.b('3040b', x === -2 || x === 1 ? C.LIME : C.BLACK, x, -4, 10); });
    M.step();
    W.forEach(function (x) { M.b('42022', C.LIME, x, 0, 11); });
    M.sub('Мотор', function () {
      M.step();
      M.b('21980', C.WHITE, -1, 3, 14, 'Y180', 'motor');
      M.step();
      M.a('32062', C.RED, 0, 9, 142, '+z'); M.a('32270', C.BLACK, 0, 9.75, 142, '+z');
    }, '', { tip: o.dist ? 'Сначала вставь в хаб штекеры мотора и датчика, потом ставь мотор.' : 'Сначала вставь в хаб штекер мотора, потом ставь мотор.' });
    M.sub('Вал винта', function () {
      M.step();
      M.b('32001', C.ORANGE, -3, 10, 14);
      M.step();
      M.a('32198', C.TAN, 0, 11, 127, '+y'); M.a('3706', C.BLACK, 0, 11, 142, '+y'); M.a('32123a', C.YELLOW, 0, 11, 107, '+y');
    });
    M.sub('Хвост', function () {
      M.step(); [-1, 0].forEach(function (x) { M.b('3702', C.LIME, x, 12, 11, 'Y90'); });
      M.step('', { look: { lat: -24, lon: 42 } }); M.b('3738', C.GREEN, -1, 12, 10, 'Y90');
      M.step(); M.b('3666', C.WHITE, -3, 12, 14); M.b('3666', C.WHITE, -3, 13, 14); M.b('32059', C.LIME, -3, 16, 14, 'I');
      M.step(); M.b('3023', C.WHITE, -1, 14, 14); M.b('3023', C.WHITE, -1, 15, 14); W.forEach(function (x) { M.b('60481', C.GREY, x, 18, 15); });
      M.step(); M.b('3023', C.WHITE, -1, 13, 15); M.b('3023', C.WHITE, -1, 19, 15);
      M.step(); M.b('3700', C.LIME, -1, 13, 16); M.b('3700', C.LIME, -1, 19, 16);
      M.step(); M.a('32270', C.BLACK, 0, 12.25, 142, '+z'); M.a('3713', C.GREY, 0, 14.5, 142, '+z'); M.a('3713', C.GREY, 0, 18.5, 142, '+z'); M.a('3737', C.BLACK, 0, 16.75, 142, '+z');
      M.step(); M.b('31493', C.DGREY, -1, 20.5, 16);
      M.step(); M.b('3710', C.WHITE, -2, 20.5, 19); M.b('3710', C.WHITE, -2, 20.5, 15);
    });
    M.step();
    W.forEach(function (x) { M.b('3004', C.AZURE, x, 10, 15, 'Y90'); M.b('3700', C.LIME, x, 12, 15, 'Y90'); });
    M.step();
    W.forEach(function (x) { M.b('3666', C.WHITE, x, 9, 18, 'Y90'); });
    M.step();
    M.b('32001', C.ORANGE, -3, 10, 20);
    M.step();
    M.b('3738', C.GREEN, -1, 6, 21, 'Y90');
    M.sub('Винт', function () {
      M.step(); M.b('4032b', C.GREEN, -1, 10, 23.25); M.b('60474', C.AZURE, -2, 9, 24.25);
      M.step(); M.b('4162', C.GREY, 0, 10, 25.25); M.b('4162', C.GREY, -8, 11, 25.25); M.b('4162', C.GREY, 0, 11, 25.25, 'Y90'); M.b('4162', C.GREY, -1, 3, 25.25, 'Y90');
    });
    M.step();
    W.forEach(function (x) { M.b('50950', C.LIME, x, 7, 14, 'I'); });
    /* крылья с ракетами */
    M.step('', { look: { lat: -24, lon: 42 } });
    [9, 10].forEach(function (z) { M.b('60479', C.WHITE, -6, z, 2); });
    M.sub('Ракеты', function (i) {
      var x = i ? -6 : 4;
      M.step(); M.b('3003', C.BLACK, x, 9, 3); M.b('44728', C.WHITE, x, 9, 6);
      M.step(); M.b('3062b', C.TRED, x, 7.6, 4.5, 'X270'); M.b('3062b', C.TYELLOW, x + 1, 7.6, 4.5, 'X270'); M.b('3062b', C.TGREEN, x, 7.6, 2, 'X270'); M.b('6141', C.BLACK, x + 1, 8.4, 2, 'X270');
    }, '', { twin: true });
  }
});

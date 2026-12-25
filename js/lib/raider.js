/* Вертолёт: бежевая коническая шестерёнка между двумя маленькими крутит несущий винт, вторая маленькая через вал и ещё одну пару — хвостовой */
LIB.def('raider', {
  name: 'Вертолёт', short: 'Два винта от одного мотора',
  title: 'Вертолёт', sensors: ['dist'], words: ['вертолет', 'верталет', 'геликоптер', 'коптер', 'винт', 'пропеллер', 'самолет', 'лета', 'воен'],
  about: 'Вертолёт с прозрачной кабиной: один мотор крутит сразу два винта, верхний и хвостовой.', look: { lat: 22, lon: 42 }, wired: true,
  strong: 98,
  zone: function (p, x, z, h, unit) { if (/борт/.test(unit)) return 'Борт'; if (h <= 4) return 'Лыжи'; if (z < 0 && h > 8) return 'Кабина'; return ''; },
  how: 'Мотор лежит на хабе и крутит маленькую коническую шестерёнку. Она поворачивает бежевую на вертикальном валу: на нём несущий винт. С другой стороны с бежевой сцеплена ещё одна маленькая: она крутит длинный вал вдоль хвоста. В конце хвоста две одинаковые шестерёнки поворачивают вращение вбок, к хвостовому винту.',
  program: function (o) { return o.dist ? 'Поднеси руку к датчику в носу: вертолёт запускает винты и разгоняет их, а потом останавливается.' : 'Вертолёт медленно запускает винты, разгоняет их и плавно останавливает.'; },
  blocks: function (o) { return o.dist ? [['start', ['light', 1], ['waitNear', 4], ['light', 4], ['motorPower', 3], ['motorFwd', 2], ['motorPower', 8], ['motorFwd', 5], ['forever', null]]] : [['start', ['light', 4], ['motorPower', 3], ['motorFwd', 2], ['motorPower', 8], ['motorFwd', 5], ['motorPower', 3], ['motorFwd', 2]]]; },
  build: function (M, o) {
    var C = LIB.C, S = [-2, 0], W = [-3, 2], R = { lat: 22, lon: 318 }, B = { lat: 24, lon: 138 };
    M.y0 = 5;
    /* пол и шасси */
    M.step(); S.forEach(function (x) { M.b('4282', C.BLACK, x, -5, 0, 'Y90'); });
    M.step('', { look: { lat: -24, lon: 42 } }); M.b('32001', C.ORANGE, -3, -1, -1); M.b('32001', C.ORANGE, -3, 5, -1);
    M.step('', { look: { lat: -24, lon: 42 } }); W.forEach(function (x) { M.b('3004', C.AZURE, x, -1, -4, 'Y90'); });
    M.step('', { look: { lat: -24, lon: 42 } }); W.forEach(function (x) { M.b('3004', C.AZURE, x, 5, -4, 'Y90'); });
    M.step('', { look: { lat: -24, lon: 42 } }); W.forEach(function (x) { M.b('60479', C.WHITE, x, -3, -5, 'Y90'); });
    /* хаб и корма */
    M.step(); M.b('19071c01', C.WHITE, -2, 0, 1, 'I', 'hub');
    M.step(); M.b('3001', C.ORANGE, -2, 8, 1); M.b('3010', C.AZURE, -2, 10, 1);
    M.step(); M.b('3001', C.ORANGE, -2, 8, 4); M.b('3001', C.AZURE, -2, 10, 4);
    /* нос */
    M.step(); if (o.dist) M.b('20844', C.WHITE, -1, -6, 1, 'Y270', 'dist'); else M.b('3001', C.AZURE, -1, -6, 1, 'Y90');
    M.step(); [-2, 1].forEach(function (x) { M.b('4286', C.ORANGE, x, -5, 1); });
    M.step(); M.b('3001', C.ORANGE, -2, -2, 1);
    M.step(); [-1, 0].forEach(function (x) { M.b('42022', C.GLASS, x, -6, 4); });
    M.step(); [-2, 1].forEach(function (x) { M.b('42022', C.LIME, x, -6, 4); });
    M.step(); [-1, 0].forEach(function (x) { M.b('3040b', C.BLACK, x, -2, 7); });
    M.step(); [-2, 1].forEach(function (x) { M.b('50950', C.LIME, x, -3, 7); });
    /* борта с огнями: слева красный, справа зелёный */
    M.step(); W.forEach(function (x) { M.b('42022', C.LIME, x, 1, 7); });
    [0, 1].forEach(function (i) {
      var x = i ? 3 : -4, v = i ? { look: R } : null;
      M.sub(i ? 'Правый борт' : 'Левый борт', function () {
        M.step('', v); M.b('3701', C.LIME, x, 2, 4, 'Y90');
        M.step('', v); [3, 5].forEach(function (z) { M.a('2780', C.BLACK, i ? 3 : -3, z, 46, '+x'); });
        M.step('', v); M.b('87087', C.WHITE, x, 2, 1); M.b('3062b', i ? C.TGREEN : C.TRED, x, 0.8, 1.5, 'X270');
        M.step('', v); M.b('3003', C.BLACK, i ? 3 : -5, 3, 1);
      }, '', v);
    });
    M.sub('Мотор', function () {
      M.step(); M.b('3738', C.GREEN, -1, 4, 10, 'Y90');
      M.step(); M.b('21980', C.WHITE, -1, 2, 11, 'Y180', 'motor');
      M.step('', { look: B }); M.a('32062', C.RED, 0, 8, 118, '+z'); M.a('32270', C.BLACK, 0, 8.5, 118, '+z');
      M.step('', { look: B }); M.b('3709b', C.ORANGE, -1, 7, 18, 'Y90');
      M.step('', { look: B, tip: 'Бежевая шестерёнка лежит зубьями вниз, на маленькой.' }); M.a('32198', C.TAN, 0, 10, 135, '+y'); M.a('3706', C.BLACK, 0, 10, 140, '+y');
      M.step('', { look: B }); M.a('3713', C.GREY, 0, 10, 162, '+y'); M.a('32123a', C.YELLOW, 0, 10, 177, '+y');
    }, '', { tip: o.dist ? 'Сначала вставь в хаб штекеры мотора и датчика, потом ставь мотор.' : 'Сначала вставь в хаб штекер мотора, потом ставь мотор.' });
    M.sub('Хвост', function () {
      M.step(); [-1, 0].forEach(function (x) { M.b('3702', C.LIME, x, 10, 7, 'Y90'); });
      M.step(); M.b('3738', C.GREEN, -1, 12, 10, 'Y90');
      M.step(); [-1, 0].forEach(function (x) { M.b('3004', C.AZURE, x, 18, 7, 'Y90'); });
      M.step(); [-1, 0].forEach(function (x) { M.b('3710', C.WHITE, x, 13, 11, 'Y90'); });
      M.step(); M.b('3023', C.WHITE, -1, 13, 12); M.b('3023', C.WHITE, -1, 16, 12);
      M.step(); M.b('3700', C.LIME, -1, 13, 13); M.b('3700', C.LIME, -1, 16, 13);
      M.step(); M.a('44294', C.GREY, 0, 14.5, 118, '+z'); M.a('3713', C.GREY, 0, 12.5, 118, '+z');
      M.step(); M.a('32270', C.BLACK, 0, 11.5, 118, '+z');
      M.step(); M.a('18575', C.BLACK, 0, 17.5, 118, '+z');
      M.step(); [18, 19].forEach(function (z) { M.b('3023', C.WHITE, -1, z, 11); });
      M.step(); [18, 19].forEach(function (z) { M.b('3023', C.WHITE, -1, z, 12); });
      M.step(); [-1, 0].forEach(function (x) { M.b('3700', C.LIME, x, 18, 13, 'Y90'); });
      M.step('', { look: R, tip: 'Зубья двух больших шестерёнок должны войти друг в друга.' }); M.a('87083', C.DGREY, 0.15, 19, 118, '+x'); M.a('18575', C.BLACK, 1.5, 19, 118, '+x');
      M.step(); M.a('32123a', C.YELLOW, -1.25, 19, 118, '+x'); M.b('4032b', C.GREEN, -1.9, 18, 118 / 8 - 2.5, 'Z270');
      M.step(); M.b('3710', C.WHITE, -2.3, 18, 12.25, 'Z270'); M.b('3710', C.WHITE, -2.3, 19, 7.25, 'Z270');
      M.step(); [-1, 0].forEach(function (x) { M.b('60481', C.GREY, x, 18, 16); });
      M.step(); M.b('3666', C.WHITE, -3, 14, 6); M.b('3666', C.WHITE, -3, 15, 6);
    });
    M.sub('Винт', function () {
      M.step(); M.b('4032b', C.GREEN, -1, 9, 23);
      M.step(); M.b('60474', C.AZURE, -2, 8, 24);
      M.step(); M.b('4162', C.GREY, 0, 9, 25); M.b('4162', C.GREY, -8, 10, 25);
      M.step(); M.b('4162', C.GREY, 0, 10, 25, 'Y90'); M.b('4162', C.GREY, -1, 2, 25, 'Y90');
    });
  }
});

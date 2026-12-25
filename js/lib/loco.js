/* Паровоз: мотор через коническую и прямую передачу крутит ведущие колёса, дышла передают вращение на вторую пару */
LIB.def('loco', {
  name: 'Паровоз', short: 'Колёса двигают шатуны, как у настоящего',
  title: 'Паровоз', sensors: ['dist'], words: ['паровоз', 'поезд', 'локомотив', 'тепловоз', 'электричк', 'вагон', 'железн', 'машин', 'авто', 'грузовик', 'трактор', 'едет', 'ездит'],
  about: 'Паровоз из 113 деталей: едет сам, а шатуны на колёсах ходят, как у настоящего.', look: { lat: 24, lon: 42 },
  how: 'Мотор крутит маленькую коническую шестерёнку, она — большую на оси ведущих колёс. В колёсах стоят пальцы, а на них — шатуны: они крутят вторую пару колёс. Справа палец сдвинут на четверть оборота, как у настоящего паровоза: пока один шатун в мёртвой точке, тянет другой.',
  program: function (o) { return (o.dist ? 'Паровоз едет, пока датчик под буфером не увидит преграду. Тогда он останавливается, гудит и отъезжает назад.' : 'Паровоз едет вперёд, гудит на станции и возвращается.') + ' Если он поехал назад, поменяй направление мотора в блоках программы.'; },
  blocks: function (o) { return o.dist ? [['start', ['motorPower', 6], ['motorOn', 'cw'], ['waitNear', 4], ['motorStop'], ['sound', 7], ['motorBack', 2], ['forever', null]]] : [['start', ['motorPower', 6], ['motorFwd', 4], ['sound', 7], ['wait', 1], ['motorBack', 4]]]; },
  build: function (M, o) {
    var C = LIB.C, S = [-2, 1], W = [-3, 2];
    M.step('');
    S.forEach(function (x) { M.b('3703', C.LIME, x, -4, 3, 'Y90'); });
    M.step('', { look: { lat: -24, lon: 42 } });
    [-4, -1, 2, 8].forEach(function (z) { M.b('3710', C.WHITE, -2, z, 2); });
    M.step('');
    if (o.dist) M.b('20844', C.WHITE, -1, -4, 3, 'Y270', 'dist'); else M.b('3001', C.ORANGE, -1, -4, 3, 'Y90');
    M.step('');
    [-2, 0].forEach(function (x) { M.b('32001', C.ORANGE, x, -4, 6, 'Y90'); });
    M.step('');
    [2, 4, 6].forEach(function (z) { M.b('3709b', C.ORANGE, -2, z, 6); });
    /* ведущая ось: коническая шестерёнка стоит между балками */
    M.step('');
    M.a('32198', C.TAN, -0.75, 11, 38, '-x'); M.a('3713', C.GREY, 0.5, 11, 38, '+x'); M.a('3706', C.BLACK, 0, 11, 38, '+x');
    M.step('');
    M.a('3706', C.BLACK, 0, 5, 38, '+x');
    M.step('');
    S.forEach(function (x) { M.b('3010', C.AZURE, x, 8, 6, 'Y90'); });
    M.sub('Мотор', function () {
      M.step('');
      M.b('21980', C.WHITE, -1, 13, 1, 'I', 'motor');
      M.step('');
      M.a('32062', C.RED, 0, 13, 38, '+z'); M.a('32270', C.BLACK, 0, 12.25, 38, '-z');
      M.step('');
      M.b('32001', C.ORANGE, -3, 13, 8);
      M.step('');
      S.forEach(function (x) { M.b('3895', C.LIME, x, 9, 9, 'Y90'); });
      M.step('', { look: { lat: -24, lon: 42 } });
      M.b('32001', C.ORANGE, -3, 19, 8);
    }, '');
    M.sub('Топка', function (i) {
      var x = W[1 - i];
      M.step(''); M.b('3702', C.LIME, x, 13, 3, 'Y90');
      M.step(''); M.b('3023', C.WHITE, x, 13, 6, 'Y90'); M.b('3666', C.WHITE, x, 15, 6, 'Y90');
      M.step(''); M.b('3666', C.WHITE, x, 13, 7, 'Y90'); M.b('3023', C.WHITE, x, 19, 7, 'Y90');
    }, '', { twin: true });
    M.step('');
    W.forEach(function (x) { M.b('3701', C.LIME, x, 13, 9, 'Y90'); M.b('3701', C.LIME, x, 17, 9, 'Y90'); });
    M.step('');
    M.b('32059', C.LIME, -3, 9, 12, 'I');
    M.step('');
    M.b('3001', C.AZURE, -2, 13, 12); M.b('3001', C.AZURE, -2, 19, 12);
    M.step('');
    W.forEach(function (x) { M.b('3004', C.AZURE, x, 13, 12, 'Y90'); M.b('3004', C.AZURE, x, 15, 12, 'Y90'); });
    M.step('');
    W.forEach(function (x) { M.b('3004', C.AZURE, x, 17, 12, 'Y90'); M.b('3700', C.LIME, x, 19, 12, 'Y90'); });
    M.step('');
    M.b('19071c01', C.WHITE, -2, 0, 7, 'I', 'hub');
    M.step('');
    W.forEach(function (x) { M.b('42022', C.LIME, x, 1, 13); });
    M.step('');
    [-2, 0].forEach(function (x) { M.b('3003', C.BLACK, x, -2, 7); });
    M.step('');
    [-2, 0].forEach(function (x) { M.b('3003', C.BLACK, x, -2, 10); });
    M.step('');
    [-3, 1].forEach(function (x) { M.b('44728', C.WHITE, x, -4, 7, 'I', x < 0 ? 'br1' : 'br2'); });
    M.step('');
    [-3, 1].forEach(function (x) { [3, 5.5].forEach(function (h) { M.b('85984', C.ORANGE, x, -5, h, o.r || 'X270*Y180'); }); });
    M.step('');
    [-2, -1].forEach(function (z) { M.b('3040b', C.LIME, -2, z, 13, 'Y270'); M.b('3040b', C.LIME, 0, z, 13, 'Y90'); });
    M.step('');
    M.b('4032b', C.GREEN, -1, -2, 16); M.b('6143', C.GLASS, -1, -2, 17); M.b('15535', C.DGREY, -1, -2, 20);
    M.step('');
    M.b('4032b', C.GREEN, -1, 3, 16); M.b('6143', C.GLASS, -1, 3, 17); M.b('18674', C.WHITE, -1, 3, 20);
    M.step('');
    W.forEach(function (x) { M.b('60481', C.GREY, x, 13, 15); M.b('31493', C.DGREY, x, 17, 15, 'Y90'); });
    M.step('');
    W.forEach(function (x) { M.b('31493', C.DGREY, x, 17, 18, 'Y90'); });
    M.step('');
    M.b('3738', C.GREEN, -4, 14, 21); M.b('3738', C.GREEN, -4, 16, 21);
    M.step('');
    [0, 1, 2, 3].forEach(function (i) { M.b('4162', C.GREY, -4, 14 + i, 22); });
    /* колёса */
    M.step('');
    [[-2, '-x'], [2, '+x']].forEach(function (e) { M.a('6562', C.TAN, e[0], 0, 38, e[1]); });
    M.step('');
    M.wheel(-3, 0, 38, '+x'); M.wheel(3, 0, 38, '-x');
    M.step('');
    [[-3, '-x'], [3, '+x']].forEach(function (e) { M.a('6562', C.TAN, e[0], 17, 38, e[1]); });
    M.step('');
    M.wheel(-4, 17, 38, '+x'); M.wheel(4, 17, 38, '-x');
    M.step('');
    [5, 11].forEach(function (z) { [-2.25, 2.25].forEach(function (x) { M.a('32123a', C.YELLOW, x, z, 38, '+x'); }); });
    M.step('');
    [-2.75, 2.75].forEach(function (x) { M.a('4185', C.GLASS, x, 11, 38, x < 0 ? '+x' : '+x@90'); M.a('2815', C.BLACK, x, 11, 38, '+x'); });
    M.step('');
    [-2.75, 2.75].forEach(function (x) { M.a('4185', C.GLASS, x, 5, 38, x < 0 ? '+x' : '+x@90'); });
    M.step('');
    [5, 11].forEach(function (z) { M.a('2780', C.BLACK, -3, z, 58, '+x'); M.a('2780', C.BLACK, 3, z - 1, 38, '+x'); });
    M.step('');
    M.a('32524', C.GREEN, -3.5, 8, 58, '+x'); M.a('32524', C.GREEN, 3.5, 7, 38, '+x');
  }
});

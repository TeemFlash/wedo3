/* WeDo 3.0 — наборы конструктора.
   Здесь только список наборов и тот, для которого сейчас собираем. Всё, что отличает один набор от другого — сколько каких деталей
   в коробке, какие из них хаб, мотор и датчики, сколько они весят, какой величины модель, — лежит в js/sets/<ключ>.js.
   Остальные файлы (проверка, прочность, верстак, подсказка для Claude) спрашивают это отсюда. Как добавить набор — в README. */
var SETS = (function () {
  'use strict';
  var S = {
    all: {}, cur: null,
    def: function (key, o) { o.key = key; S.all[key] = o; if (!S.cur) S.cur = o; return o; },
    use: function (key) { if (S.all[key]) S.cur = S.all[key]; return S.cur; },
    /* роль детали: hub, motor, sensor */
    is: function (part, role) { return (S.cur[role] || []).indexOf(String(part)) >= 0; },
    electric: function (part) { return S.is(part, 'hub') || S.is(part, 'motor') || S.is(part, 'sensor'); }
  };
  return S;
})();

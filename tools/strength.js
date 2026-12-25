/* Прочность готовых моделей и рабочих основ.
     node tools/strength.js            — балл каждой модели и основы, самые слабые места
     node tools/strength.js trex car   — только эти
   Для готовых моделей сверяет балл с полем strong в js/lib/<ключ>.js: если модель изменили и балл другой, скрипт заканчивается с ошибкой. */
'use strict';
var fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
global.window = global;
/* файлы сайта — обычные скрипты с одной глобальной переменной; берём их в том же порядке, что и страница генератора */
var list = fs.readFileSync(path.join(root, 'build.html'), 'utf8').match(/js\/[^"]+\.js/g).filter(function (f) { return !/js\/(ldraw|render|blocks|ai|pdf|book|build)\.js$/.test(f); });
list.forEach(function (f) { (0, eval)(fs.readFileSync(path.join(root, f), 'utf8').replace(/^var (\w+) = /m, 'var $1 = globalThis.$1 = ')); });

var only = process.argv.slice(2), bad = 0;
function show(key, m, want) {
  var r = KIT.validate(m, { steps: false, fast: true }), c = STRONG.check(r), said = {};
  console.log(key + ': ' + c.score + ' из 100, деталей ' + m.parts.length + (want == null || want === c.score ? '' : '  ← в файле записано ' + want));
  c.weak.filter(function (w) { return w.v < 0.8; }).forEach(function (w) {
    var t = STRONG.say(w, function (P) { return P.part; }, c.run.weight); if (said[t] || Object.keys(said).length > 2) return;
    said[t] = 1; console.log('   ' + t);
  });
  if (r.errors.length) { bad++; console.log('   ошибки проверки: ' + r.errors.join('; ')); }
  return c.score;
}
LIB.all().forEach(function (d) {
  if (only.length && only.indexOf(d.key) < 0) return;
  var s = show(d.key, LIB.get(d.key, { dist: true }), d.strong); if (s !== d.strong) bad++;
});
BASES.all().forEach(function (d) { if (!only.length || only.indexOf(d.key) >= 0) show('основа ' + d.key, BASES.get(d.key)); });
process.exit(bad ? 1 : 0);

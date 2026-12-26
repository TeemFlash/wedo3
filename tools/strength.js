/* Прочность, нагрузка на мотор и место для проводов у готовых моделей и рабочих основ.
     node tools/strength.js            — балл каждой модели и основы, самые слабые места
     node tools/strength.js trex car   — только эти
   Для готовых моделей сверяет числа с полями strong, motor, speed и pull в js/lib/<ключ>.js: если модель изменили и они другие, скрипт заканчивается с ошибкой. */
'use strict';
var fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
global.window = global;
/* файлы сайта — обычные скрипты с одной глобальной переменной; берём их в том же порядке, что и страница генератора */
var list = fs.readFileSync(path.join(root, 'build.html'), 'utf8').match(/js\/[^"]+\.js/g).filter(function (f) { return !/js\/(ldraw|render|blocks|ai|pdf|book|build)\.js$/.test(f); });
list.forEach(function (f) { (0, eval)(fs.readFileSync(path.join(root, f), 'utf8').replace(/^var (\w+) = /m, 'var $1 = globalThis.$1 = ')); });

var only = process.argv.slice(2), bad = 0;
function show(key, m, want) {
  var r = KIT.validate(m, { steps: false }), c = STRONG.check(r), said = {}, load = KIT.load(m, r);
  console.log(key + ': ' + c.score + ' из 100, мотор ' + load + '%, провода ' + (r.info && r.info.wires || []).map(function (w) { return Math.round(w.cm); }).join(' и ') + ' см, деталей ' + m.parts.length + (want == null || want === c.score ? '' : '  ← в файле записано ' + want));
  c.weak.filter(function (w) { return w.v < 0.8; }).forEach(function (w) {
    var t = STRONG.say(w, function (P) { return P.part; }, c.run.weight); if (said[t] || Object.keys(said).length > 2) return;
    said[t] = 1; console.log('   ' + t);
  });
  if (r.errors.length) { bad++; console.log('   ошибки проверки: ' + r.errors.join('; ')); }
  var ride = KIT.ride(m, r); if (ride) console.log('   едет ' + ride.speed + ' м/с, передача ' + ride.gear + ', тяга ' + ride.pull + ' г');
  return { score: c.score, load: load, ride: ride || {} };
}
LIB.all().forEach(function (d) {
  if (only.length && only.indexOf(d.key) < 0) return;
  var s = show(d.key, LIB.get(d.key, { dist: true }), d.strong); if (s.score !== d.strong || s.load !== d.motor || (d.speed && (s.ride.speed !== d.speed || s.ride.pull !== d.pull))) { bad++; console.log('   в файле: strong ' + d.strong + ', motor ' + d.motor + (d.speed ? ', speed ' + d.speed + ', pull ' + d.pull : '')); }
});
BASES.all().forEach(function (d) { if (!only.length || only.indexOf(d.key) >= 0) show('основа ' + d.key, BASES.get(d.key)); });
process.exit(bad ? 1 : 0);

/* WeDo 3.0 — верстак, на котором Claude собирает модель по частям.
   Здесь нет ни сети, ни картинок: только детали на столе, их проверка и ответы словами.
   start — выбрать замысел и рабочую основу, edit — снять, подвинуть или добавить детали, finish — закончить.
   Верстак помнит последнюю модель, которая прошла проверку: её и получит ребёнок, даже если Claude не успеет закончить. */
var MAKER = (function () {
  'use strict';
  var FEW = SETS.cur.few, MANY = SETS.cur.many;   /* меньше — это ещё не модель, а механизм; больше — ребёнку долго и скучно собирать. У шагающих основ свой предел: много деталей уходит на ноги */
  var FIRM = 0.5, GOOD = 80;   /* модель принимаем, если самое слабое место держит хотя бы половину нормы (js/strong.js), а в целом не меньше 80 из 100 */

  /* Укрепить без Claude: для каждого слабого места js/brace.js ищет деталь из остатка набора, которая свяжет отпадающую часть с остальными.
     parts — детали в сетке, build(parts) → модель. Берём только то, после чего модель проходит всю проверку, становится крепче и не меняется на вид:
     ничего не заменяем, а новую деталь должны почти закрывать соседи. Заметная деталь лучше поломки, только если место совсем слабое */
  function seen(r, id, stand) { return Math.max.apply(null, [38, 142, 218, 322].map(function (lon) { return ASM.shown(r, id, { lat: 20, lon: lon }, stand); })); }
  /* из двух одинаково крепких выбираем деталь поменьше: она меньше торчит и меняет вид */
  function worth(o) { return Math.min(1, o.low) - o.add.concat(o.two || []).reduce(function (a, q) { var g = KIT.G[q.part].b; return a + 0.03 + 0.02 * (g[3] - g[0]) * (g[5] - g[2]) / 400; }, 0); }
  function pain(c) { return c.weak.reduce(function (a, w) { return a + 1 - w.v; }, 0); }   /* сколько всего не хватает слабым местам: заметно и тогда, когда укрепили одну ногу из четырёх */
  function harden(parts, build, opts) {
    opts = opts || {}; var until = Date.now() + (opts.time || 12000), added = [], skip = {}, aim = opts.aim || 0.6, n, m = build(parts), r = KIT.validate(m, { grid: true, steps: false }), c;
    if (r.errors.length || !r.graph) return { parts: parts, added: added, strong: null };
    c = STRONG.check(r, { time: 3000 }); var first = c, warned = r.warnings.length, stuck = ASM.steps(m, r).forced.length;
    for (n = 0; n < (opts.steps || 6) && Date.now() < until; n++) {
      var S = c.weak.filter(function (w) { return w.v < aim && !skip[w.L.a.id + '-' + w.L.b.id]; })[0]; if (!S) break;
      if (Date.now() > until - 500) break;
      var done = BRACE.ideas(m, r, S, { time: 2500, id: 'fix' + (n + 1), tries: 16, noswap: true }).sort(function (a, b) { return worth(b) - worth(a); }).slice(0, 4).some(function (o) {
        if (Date.now() > until) return false;
        var twin = null, near = parts.filter(function (q) { return q.id === S.L.a.id || q.id === S.L.b.id; })[0], unit = near ? near.unit || '' : '';
        if (o.two) { twin = {}; for (var k in o.two) twin[k] = o.two[k]; twin.id = o.add[0].id + 'm'; }
        return (twin ? [twin, null] : [null]).some(function (t) {   /* сначала с зеркальной парой, не вышло — одну */
          var adds = o.add.concat(t ? [t] : []).map(function (q) { var w = {}; for (var k in q) w[k] = q[k]; w.unit = unit; return w; });
          var next = parts.filter(function (q) { return o.remove.indexOf(q.id) < 0; }).concat(adds), m2 = build(next), r2 = m2.bad && m2.bad.length ? null : KIT.validate(m2, { grid: true, steps: false });
          if (!r2 || r2.errors.length || r2.warnings.length > warned || ASM.steps(m2, r2).forced.length > stuck || adds.some(function (q) { return seen(r2, q.id, m2.stand) > (S.v < 0.4 ? 1 : 0.45); })) return false;
          var c2 = STRONG.check(r2, { time: 3000 }); if (c2.score < c.score || (c2.score === c.score && pain(c2) > pain(c) - 0.05)) return false;
          parts = next; m = m2; r = r2; c = c2; added.push({ add: adds, remove: o.remove }); return true;
        });
      });
      if (!done) skip[S.L.a.id + '-' + S.L.b.id] = 1;
    }
    if (c.run.cut) c = STRONG.check(r, { time: 20000 });   /* этот балл увидит ребёнок: считаем до конца */
    return { parts: parts, added: added, strong: c, was: first };
  }

  function create(photo) {   /* photo — у Claude есть снимок, с которым сравнивать */
    var T = { idea: null, parts: [], swing: [], best: null, now: null, reviewed: false, edits: 0, asked: 0, tight: 0, frail: 0, soft: '', lessons: [], diary: KNOW.diary() };
    function find(id) { return T.parts.filter(function (q) { return q.id === id; })[0]; }
    function names(k) { return KIT.COLOR_NAMES[k] || k; }

    /* ---------- Проверка того, что на столе ---------- */
    function build(parts) {
      var m = LIB.fromGrid({ title: T.idea.title, parts: parts || T.parts, swing: T.swing, steps: [], look: { lat: 24, lon: 40 } }), unit = {};
      m.stand = !!(T.base && T.base.stand);
      (parts || T.parts).forEach(function (q) { unit[q.id] = q.unit || ''; });
      m.parts.forEach(function (q) { q.unit = unit[q.id]; });
      return m;
    }
    function check() {
      var m = build(), r, bad = {};
      if (m.bad.length) r = { errors: m.bad, warnings: [] };
      else r = KIT.validate(m, { grid: true, steps: false });
      var c = { model: m, res: r, errors: r.errors.slice(), warnings: r.warnings.slice() };
      /* у ребёнка мотор уже не потянул такую же нагрузку: запас берём больше */
      var pw = r.info && r.info.phys && r.info.phys.power, W = SETS.cur.power;
      if (pw && W && !c.errors.length && pw.share > KNOW.drive() * W.work / W.stall) c.errors.push('Мотор не потянет: нагружен на ' + Math.round(100 * pw.share) + '% предельной силы, а после прошлых сборок, где мотору не хватило силы, можно до ' + limit() + '%.');
      if (!c.errors.length) {
        var a = ASM.steps(m, r); m.steps = a.steps; c.forced = a.forced;
        if (a.forced.length) c.warnings.push('Эти детали некуда вставить по прямой, им мешают соседние: ' + a.forced.slice(0, 6).join(', ') + '. Подвинь их или соседей.');
      }
      c.errors.concat(c.warnings).forEach(function (e) { e = e.replace(/рядом под ней: .*$/, ''); T.parts.forEach(function (q) { if (e.length < 900 && new RegExp('(^|[^\\wА-Яа-я-])' + q.id.replace(/[^\w]/g, '\\$&') + '(?![\\wА-Яа-я-])').test(e)) bad[q.id] = 1; }); });
      c.bad = c.errors.length ? Object.keys(bad) : [];
      T.now = c; T.diary.note(c.errors.concat(c.warnings));
      if (!c.errors.length && T.parts.length) T.best = { model: m, parts: T.parts.map(copy), swing: T.swing.slice(), check: { errors: [], warnings: c.warnings } };
      return c;
    }
    function copy(q) { var o = {}; for (var k in q) o[k] = q[k]; return o; }
    function limit() { return Math.round(100 * KNOW.drive() * SETS.cur.power.work / SETS.cur.power.stall); }

    /* ---------- Ответы словами ---------- */
    function r2(v) { return Math.round(v * 100) / 100 + 0; }
    function line(q) { return q.id + ': ' + q.part + ' цвет ' + q.color + ' x=' + r2(q.x) + ' z=' + r2(q.z) + ' h=' + r2(q.h) + ' ' + q.rot + (q.unit ? ' [' + q.unit + ']' : ''); }
    function stock(all) {
      var used = {}, out = {}; T.parts.forEach(function (q) { var k = q.part + ':' + q.color; used[k] = (used[k] || 0) + 1; });
      Object.keys(KIT.SET).forEach(function (k) {
        var id = k.split(':')[0], c = k.split(':')[1], left = KIT.SET[k] - (used[k] || 0);
        if (!KIT.G[id] || LIB.NOT_FOR_AI[id] || /belt|string/.test((KIT.CAT[id] || {}).t)) return;
        if (all ? left > 0 : left === 0 && used[k]) (out[id] = out[id] || []).push(all ? names(c).toLowerCase() + ' (' + c + ') ×' + left : names(c).toLowerCase());
      });
      return Object.keys(out).map(function (id) { return id + ' ' + out[id].join(', '); }).join('; ');
    }
    function bounds(c) {
      var b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      c.res.graph.list.forEach(function (P) { for (var i = 0; i < 3; i++) { b[i] = Math.min(b[i], P.bb[i]); b[i + 3] = Math.max(b[i + 3], P.bb[i + 3]); } });
      return b;
    }
    /* пропорции рядом с настоящими: длина к высоте и ширина к длине. Детали набора крупные, поэтому небольшая разница не ошибка */
    function shape(c) {
      var R = T.idea && T.idea.real, b, l, w, h, a, k, s, far = [];
      if (!R || !c.res.graph) return '';
      b = bounds(c); w = (b[3] - b[0]) / 20; l = (b[5] - b[2]) / 20; h = (b[4] - b[1]) / 20;
      if (T.base && T.base.stand) { a = l; l = h; h = a; }
      a = (l / h) / (R.length / R.height); k = (w / l) / (R.width / R.length);
      if (a < 0.7) far.push('модель слишком короткая и высокая: удлини то, что у настоящего длинное, или опусти верх');
      if (a > 1.45) far.push('модель слишком длинная и низкая: укороти её или подними верх');
      if (k > 2.2) far.push('модель слишком широкая: сузь то, что торчит в стороны, или удлини тело');
      if (k < 0.5) far.push('модель слишком узкая');
      s = function (v) { return String(Math.round(v * 10) / 10).replace('.', ','); };
      return 'Пропорции: у настоящего длина : высота = ' + s(R.length / R.height) + ', у модели ' + s(l / h) + '; ширина : длина = ' + s(100 * R.width / R.length) + '%, у модели ' + s(100 * w / l) + '%.' + (far.length ? ' Заметно расходится: ' + far.join('; ') + '.' : ' Близко к настоящему.');
    }
    /* Части, по которым модель узнают: какую долю длины, ширины или высоты всей модели занимает каждая.
       Claude называет детали одной части похоже (neck1, neck2…), в ids — эти начала имён или имена деталей основы */
    function owns(ids, id) { return ids.some(function (p) { return id === p || id === p + 'm' || (!/\d$/.test(p) && id.indexOf(p) === 0); }); }
    function share(c, F) {
      var ps = c.res.graph.list.filter(function (P) { return owns(F.ids, P.id); }), i = { length: 2, width: 0, height: 1 }[F.side], B = bounds(c), lo, hi;
      if (T.base && T.base.stand && i) i = 3 - i;
      if (!ps.length) return null;
      lo = Math.min.apply(null, ps.map(function (P) { return P.bb[i]; })); hi = Math.max.apply(null, ps.map(function (P) { return P.bb[i + 3]; }));
      return Math.round(100 * (hi - lo) / (B[i + 3] - B[i]));
    }
    var OF = { length: 'длины', width: 'ширины', height: 'высоты' };
    function traits(c) {
      var I = T.idea, s = [], v; if (!I || !c.res.graph) return '';
      if (I.main) {
        v = share(c, I.main);
        s.push('Главная черта «' + I.main.name + '»: ' + (v == null ? 'деталей с именами на ' + I.main.ids.join(', ') + ' ещё нет.' : v + '% ' + OF[I.main.side] + ' модели, задумано ' + I.main.goal + '%.' + (v < I.main.goal * 0.85 ? ' Мало: её должно быть видно первой. Увеличь её или уменьши всё остальное.' : '')));
      }
      I.parts.forEach(function (F) {
        v = share(c, F); if (v == null) return;
        s.push(F.name + ' ' + v + '% ' + OF[F.side] + ', у настоящего ' + F.real + '%' + (v < F.real * 0.6 ? ' (мелко)' : v > F.real * 1.7 && v - F.real > 12 ? ' (слишком крупно)' : '') + '.');
      });
      return s.join(' ');
    }
    function size(c) {
      if (!c.res.graph) return '';
      var b = bounds(c), x = r2((b[3] - b[0]) / 20), z = r2((b[5] - b[2]) / 20), h = (b[4] - b[1]) / 8, st = T.base && T.base.stand;
      return 'Занято: x от ' + r2(b[0] / 20) + ' до ' + r2(b[3] / 20) + ', z от ' + r2(b[2] / 20) + ' до ' + r2(b[5] / 20) + ', h от ' + r2(-b[4] / 8) + ' до ' + r2(-b[1] / 8) + '. Готовая модель: ширина ' + x + ', ' +
        (st ? 'рост ' + z + ', толщина ' + r2(h * 0.4) : 'длина ' + z + ', высота ' + r2(h * 0.4)) + ' (всё в шипах).';
    }
    function bare(c) {   /* белый хаб бросается в глаза — считаем, сколько его видно */
      if (!c.res.graph) return '';
      var hub = T.parts.filter(function (q) { return SETS.is(q.part, 'hub'); })[0]; if (!hub) return '';
      var s = Math.round(100 * Math.max(ASM.shown(c.res, hub.id, { lat: 20, lon: 35 }, c.model.stand), ASM.shown(c.res, hub.id, { lat: 20, lon: 325 }, c.model.stand)));
      return s > 45 ? 'Хаб открыт на ' + s + '%: бросается в глаза белая коробка. Закрой его бока и верх (кроме кнопки и места перед разъёмами) деталями в цвет модели.' : 'Хаб открыт на ' + s + '%.';
    }
    /* Прочность в руках ребёнка (js/strong.js): балл, слабые места словами и, если просят, чем их укрепить */
    function strong(c) {
      if (c.errors.length || !c.res.graph) return null;
      return c.strong || (c.strong = STRONG.check(c.res, { time: 6000 }));
    }
    function called(P) { return P.id + ' (' + P.part + ')'; }
    function brace(c, S) {
      /* BRACE смотрит только, влезает ли деталь и крепче ли стало; крутится ли после неё механизм, проверяем здесь, иначе совет заклинит модель */
      var o = null, two = false, n = c.res.warnings.length;
      function runs(o, t) {
        var m = {}, r; for (var k in o.model) m[k] = o.model[k]; if (t) m.parts = m.parts.concat(LIB.fromGrid({ parts: [t] }).parts);
        r = KIT.validate(m, { grid: true, steps: false }); return !r.errors.length && r.warnings.length <= n;
      }
      BRACE.ideas(c.model, c.res, S, { time: 3000, tries: 20 }).slice(0, 6).some(function (q) {
        var t = null; if (q.two) { t = {}; for (var k in q.two) t[k] = q.two[k]; t.id = q.add[0].id + 'm'; }
        if (t && runs(q, t)) { o = q; two = true; } else if (runs(q, null)) o = q;
        return !!o;
      });
      if (!o) return ' Свободной детали, которая это скрепит, сайт не нашёл: перестрой место, чтобы часть заходила на соседей хотя бы на 4 шипа, или замени деталь более длинной.';
      return ' Проверено сайтом, поможет: ' + (o.remove.length ? 'вместо ' + o.remove.join(', ') + ' ' : '') + 'поставь ' + o.add.map(function (q) { return line(q).replace(/^\S+: /, ''); }).join('; ') + (two ? ' (и зеркальную пару, mirror = true)' : '') + ' — станет держать ' + (o.low >= 1 ? 'как надо' : 'в ' + r2(Math.round(10 * o.low / S.v) / 10) + ' раза больше') + '.';
    }
    function firm(c, deep) {
      var s = strong(c), low; if (!s) return '';
      low = s.weak.filter(function (w) { return w.v < 0.8; });
      return 'Прочность в руках ребёнка: ' + s.score + ' из 100.' + (low.length ? ' Что сломается первым:\n' + low.slice(0, deep ? 4 : 2).map(function (w, i) { return '- ' + STRONG.say(w, called, s.run.weight) + (w.v < 0.6 && i < (deep ? 3 : 1) ? brace(c, w) : ''); }).join('\n') : ' Слабых мест нет.');
    }
    /* что модель делает на ходу: длина шага, наклон, размах тяг и рычагов */
    function motion(c) {
      var p = c.res.info && c.res.info.phys, s = []; if (!p) return '';
      var tyre = {}; T.parts.forEach(function (q) { if (/^(92402|2815|56891)$/.test(q.part)) tyre[q.id] = 1; });
      var R = p.ride;
      if (((c.res.info.driven) || []).some(function (d) { return d.parts.some(function (id) { return tyre[id]; }); })) s.push('мотор крутит колёса с шинами, модель едет' + (R ? ' со скоростью около ' + r2(Math.round(R.v * 100) / 100) + ' м/с, колесо делает ' + r2(Math.round(R.ratio * 100) / 100) + ' оборота за оборот мотора' + ', тянет ещё ' + Math.round(R.pull) + ' г' : ''));
      else if (p.gait) s.push(p.gait.step > 15 ? 'идёт, за один круг ног проходит ' + r2(Math.round(p.gait.step / 2) / 10) + ' шипа и наклоняется до ' + Math.round(p.gait.tilt) + '°' + (p.gait.tilt > 12 ? ' (сильно качается: сдвинь вес к середине опоры или расширь ступни)' : '') : 'ноги или тяги двигаются, но сама модель на них с места не уходит');
      (p.sway || []).filter(function (w) { return w.deg > 5; }).forEach(function (w) { s.push('качается на ' + w.deg + '°: ' + w.parts.slice(0, 5).join(', ') + (w.parts.length > 5 ? ' и ещё ' + (w.parts.length - 5) : '')); });
      return s.length ? 'На ходу: ' + s.join('; ') + '.' : '';
    }
    /* сколько силы мотора уходит в самом тяжёлом положении и дотягиваются ли провода */
    function effort(c) {
      var i = c.res.info || {}, p = i.phys && i.phys.power, s = [], W = SETS.cur.power, by = {};
      if (p && W) {
        var most = Object.keys(p.why).filter(function (k) { return p.why[k] > 0.15 * p.need; }).sort(function (a, b) { return p.why[b] - p.why[a]; }).map(function (k) { return ({ lift: 'подъём веса', pin: 'штифты с трением в шарнирах', axle: 'трение осей', roll: 'качение', slope: 'запас на горку', slide: 'опора, которая скользит' })[k] + ' ' + Math.round(100 * p.why[k] / p.stall) + '%'; });
        s.push('Мотор в самом тяжёлом положении нагружен на ' + Math.round(100 * p.share) + '% предельной силы, можно до ' + limit() + '%' + (most.length ? ' (' + most.join(', ') + ')' : '') + '.');
      }
      T.parts.forEach(function (q) { by[q.id] = q; });
      if (i.wires && i.wires.length) s.push('Провода проходят: ' + i.wires.map(function (w) { return (by[w.part] && SETS.is(by[w.part].part, 'motor') ? 'от мотора ' : 'от датчика ') + Math.round(w.cm) + ' см'; }).join(', ') + ' до разъёма хаба.');
      return s.join(' ');
    }
    function report(c, notes) {
      var s = [], n = c.errors.length;
      if (notes.length) s.push('Не выполнено:\n- ' + notes.join('\n- '));
      if (n) s.push('Ошибок: ' + n + '. На картинке виноватые детали ярко-розовые.\n- ' + c.errors.slice(0, 14).join('\n- ') + (n > 14 ? '\n- и ещё ' + (n - 14) : ''));
      else s.push('Ошибок нет: модель держится, механизм крутится и ничего не задевает.');
      if (c.warnings.length) s.push('Замечания:\n- ' + c.warnings.join('\n- '));
      if (!n && motion(c)) s.push(motion(c));
      if (!n && effort(c)) s.push(effort(c));
      if (!n) s.push(firm(c, c.deep));
      s.push('Деталей: ' + T.parts.length + '. ' + size(c) + ' ' + bare(c));
      if (shape(c)) s.push(shape(c));
      if (traits(c)) s.push(traits(c));
      if (photo && !n) s.push('Сравни с фото: какая часть отличается сильнее всего? Её и правь следующей.');
      var gone = stock(false); if (gone) s.push('В наборе кончились: ' + gone + '.');
      return s.join('\n');
    }
    function answer(c, notes, extra) { return { ok: !c.errors.length, text: report(c, notes || []) + (extra ? '\n' + extra : ''), model: c.model, bad: c.bad, stand: c.model.stand }; }

    /* Лишние детали: снаружи их почти не видно, а без них модель так же работает и не становится слабее */
    function idle(c) {
      if (!c.res.graph || c.errors.length) return [];
      var st = c.model.stand, cur = c.model.parts, out = [], n = c.res.warnings.length, was = strong(c), until = Date.now() + 9000;   /* большую модель проверяем не дольше 8 секунд */
      var views = [[20, 40], [20, 140], [20, 220], [20, 320], [-20, 40]].map(function (v) { return { lat: v[0], lon: v[1] }; });
      c.model.parts.filter(function (q) { var t = KIT.CAT[q.part].t; return (t === 'brick' || t === 'plate') && !SETS.electric(q.part); }).map(function (q) {
        var v = 0; views.forEach(function (l) { if (v < 0.2) v = Math.max(v, ASM.shown(c.res, q.id, l, st)); }); return { q: q, v: v };
      }).filter(function (o) { return o.v < 0.2; }).sort(function (a, b) { return a.v - b.v; }).slice(0, 14).forEach(function (o) {
        if (Date.now() > until) return;
        var m = {}, less = cur.filter(function (p) { return p !== o.q; }), r; for (var k in c.model) m[k] = c.model[k]; m.parts = less; m.steps = [];
        r = KIT.validate(m, { grid: true, steps: false });
        if (r.errors.length || r.warnings.length > n - (c.forced.length ? 1 : 0) || ASM.steps(m, r).forced.length > c.forced.length) return;   /* без неё соседей может стать некуда вставить */
        var s = STRONG.check(r, { time: 1500 }); if (s.score < was.score - 1 || s.low < was.low - 0.03) return;   /* её не видно, но она скрепляет */
        cur = less; out.push(o.q.id);
      });
      return out;
    }

    /* ---------- Действия ---------- */
    function start(t) {
      var m = typeof BASES !== 'undefined' && BASES.get(t.base), g;
      var real = t.real || {};
      function part(F) {
        var ids = ((F && F.ids) || []).map(String).filter(Boolean), v = +(F && F.real), g = +(F && F.goal);
        return F && F.name && ids.length && OF[F.side] && v > 0 && v <= 100 ? { name: String(F.name), ids: ids, side: F.side, real: Math.round(v), goal: Math.round(g > 0 && g <= 100 ? g : v) } : null;
      }
      T.idea = { title: String(t.title || 'Модель').slice(0, 40), signs: (t.signs || []).slice(0, 8), alike: (t.alike || []).slice(0, 3), main: part(t.main), parts: (t.parts || []).map(part).filter(Boolean).slice(0, 6), roles: String(t.roles || ''), real: real.length > 0 && real.width > 0 && real.height > 0 ? { length: +real.length, width: +real.width, height: +real.height } : null }; T.base = m ? BASES.info(t.base) : null;
      T.parts = []; T.swing = []; T.best = null; T.reviewed = false; T.asked = 0; T.tight = 0; T.frail = 0; T.soft = '';
      if (!m) return { ok: false, text: 'Стол пустой. Первой деталью ставь основание рамы. Осталось в наборе: ' + stock(true) + '.', model: null, bad: [] };
      g = LIB.toGrid(m); g.steps.forEach(function (s) { s.parts.forEach(function (id) { var q = g.parts.filter(function (p) { return p.id === id; })[0]; q.unit = s.sub; T.parts.push(q); }); });
      /* хаб, мотор и прочее с именами, остальное b1, b2… — чтобы не путать с деталями Claude */
      var n = 0, map = {}; T.parts.forEach(function (q) { map[q.id] = /^d\d+$/.test(q.id) ? 'b' + (++n) : q.id; q.id = map[q.id]; });
      T.swing = m.swing.map(function (w) { return { part: map[w.part] || w.part, from: w.from, to: w.to }; });
      var c = check(), still = T.base.still ? 'Эта основа стоит на месте, а детям чаще нужен робот, который едет или идёт. Оставь её, только если в просьбе прямо сказано про такое движение или предмет сам стоит на месте. Иначе начни заново с run, stride, walk или car.\n\n' : '';
      return answer(c, [], still + 'Основа на столе:\n' + T.parts.map(line).join('\n') + '\n\nОсталось в наборе: ' + stock(true) + '.');
    }
    function edit(t) {
      var notes = [], ids = {};
      if (!T.idea) return { ok: false, text: 'Сначала вызови start_model.', model: null, bad: [] };
      T.edits++;
      (t.remove || []).forEach(function (id) {
        var n = T.parts.length;
        T.parts = T.parts.filter(function (q) { return !(q.id === id || q.unit === id); });
        if (T.parts.length === n) notes.push('Снять «' + id + '»: такой детали или узла нет.');
      });
      (t.move || []).forEach(function (w) {
        var hit = T.parts.filter(function (q) { return w.ids.indexOf(q.id) >= 0 || (q.unit && w.ids.indexOf(q.unit) >= 0); });
        if (!hit.length) notes.push('Подвинуть «' + w.ids.join(', ') + '»: таких деталей нет.');
        hit.forEach(function (q) { q.x = r2(q.x + (w.x || 0)); q.z = r2(q.z + (w.z || 0)); q.h = r2(q.h + (w.h || 0)); });
      });
      T.parts.forEach(function (q) { ids[q.id] = 1; });
      (t.add || []).forEach(function (p) {
        var q = { id: String(p.id), part: String(p.part), color: p.color, x: +p.x, z: +p.z, h: +p.h, rot: String(p.rot || 'I'), unit: p.unit || '' }, two = null;
        if (ids[q.id]) { T.parts = T.parts.filter(function (o) { return o.id !== q.id && o.id !== q.id + 'm'; }); }   /* та же деталь ещё раз — значит, исправленная */
        if (p.mirror) {
          try { two = LIB.mirror(q); } catch (e) { two = null; }
          if (!two) notes.push(q.id + ': зеркальную пару сделать не получилось, поставь её сам.');
          else if (Math.abs(two.x - q.x) < 0.01 && two.rot === q.rot) { notes.push(q.id + ': стоит ровно посередине, вторая такая же не нужна.'); two = null; }
          else { two.id = q.id + 'm'; two.unit = twin(q.unit); }
        }
        [q, two].forEach(function (o) { if (o) { ids[o.id] = 1; T.parts.push(o); } });
      });
      if (t.swing && t.swing.length) T.swing = t.swing.map(function (w) { return { part: w.part, from: +w.from, to: +w.to }; });
      T.swing.forEach(function (w) { if (!find(w.part)) notes.push('swing: детали «' + w.part + '» нет.'); });
      return answer(check(), notes);
    }
    function twin(u) {
      if (!u) return '';
      var v = u.replace(/лев/, 'прав').replace(/Лев/, 'Прав'); if (v !== u) return v;
      v = u.replace(/прав/, 'лев').replace(/Прав/, 'Лев'); return v !== u ? v : u;   /* узел без стороны (голова) — одна общая часть */
    }
    /* finish: сначала придирчивый взгляд на готовую модель, потом согласие */
    function finish(t, left) {
      if (!T.idea) return { ok: false, text: 'Сначала вызови start_model.', model: null, bad: [] };
      var c = check(), miss = (t.signs || []).filter(function (s) { return !s.seen; });
      T.words = { how: t.how || '', program: t.program || '', blocks: t.blocks, look: t.look };
      if (t.lessons && t.lessons.length) T.lessons = t.lessons.map(String);
      if (c.errors.length) return answer(c, ['Закончить нельзя, пока есть ошибки.']);
      if (left > 1 && T.parts.length < FEW) return answer(c, ['Рано заканчивать: всего ' + T.parts.length + ' деталей. Обычно выходит 45–65, у шагающих до 110. Дострой форму и главные признаки.']);
      if (left > 1 && miss.length) return answer(c, ['Рано заканчивать, ты сам видишь, чего не хватает: ' + miss.map(function (s) { return s.sign + (s.fix ? ' (' + s.fix + ')' : ''); }).join('; ') + '. Исправь это через edit_model.']);
      if (left > 1 && t.silhouette_ok === false) return answer(c, ['Рано заканчивать: чёрный силуэт похож на «' + (t.silhouette || '?') + '», а не на «' + T.idea.title + '». Найди на силуэте место, которое сбивает (морда, шея, хвост, посадка тела), и перестрой его через edit_model.']);
      if (left > 2 && T.idea.main && T.asked < 2) {   /* главная черта мельче, чем задумано; просим не больше двух раз */
        var big = share(c, T.idea.main);
        if (big == null || big < T.idea.main.goal * 0.75) { T.asked++; return answer(c, ['Рано заканчивать: главная черта «' + T.idea.main.name + '» ' + (big == null ? 'ещё не построена (или её детали названы не так, как в main.ids)' : 'занимает ' + big + '% ' + OF[T.idea.main.side] + ', а задумано ' + T.idea.main.goal + '%') + '. По ней модель узнают с первого взгляда.']); }
      }
      if (left > 2 && c.forced && c.forced.length && T.tight < 2) {   /* ребёнок дойдёт до этого шага и не сможет вставить деталь */
        T.tight++; return answer(c, ['Рано заканчивать: ' + c.forced.slice(0, 6).join(', ') + ' не вставить руками, путь закрыт соседями сверху и снизу. Чаще всего виновата деталь, под которой пусто, а над ней уже крыша: опусти её на опору, сними или соедини с крышей в отдельный узел.']);
      }
      if (left > 2 && T.frail < 2) {   /* хрупкую модель не отдаём, но и не спорим бесконечно: мелкое сайт потом укрепит сам */
        var S = strong(c), soft = S ? S.weak.filter(function (w) { return w.v < FIRM; }).map(function (w) { return 'слабое место ' + w.L.a.id + '–' + w.L.b.id; }).sort() : [];
        T.diary.note(soft);
        if (S && (soft.length || S.score < GOOD) && T.soft !== (soft.join() || 'всё')) { T.soft = soft.join() || 'всё'; T.frail++; c.deep = true; return answer(c, ['Рано заканчивать: ребёнок быстро сломает эту модель. Укрепи то, что ломается первым (список ниже), не меняя вида: перекрой стык, возьми деталь длиннее или поставь ту, что предложил сайт.']); }
      }
      if (left > 2 && !T.reviewed) {
        T.reviewed = true;
        var a = answer(c, []), spare = idle(c), num = T.parts.length, most = (T.base && T.base.many) || MANY; a.big = true;
        a.text = 'Проверка пройдена, но прежде чем отдать модель ребёнку, посмотри на неё ещё раз, крупно и строго, как покупатель в магазине игрушек.\n' + (photo ? 'После картинки модели ещё раз приложено фото. Пройди по нему спереди назад и назови три самых больших отличия в форме, долях и цвете: с них и начни.\n' : '') + 'Ты обещал: ' + T.idea.signs.join('; ') + '.\n' +
          '1. Смотри сначала только на чёрные силуэты внизу картинки. Кто это? ' + (T.idea.alike.length ? 'Не похоже ли это на: ' + T.idea.alike.map(function (a) { return a.name + ' (отличие: ' + a.differ + ')'; }).join('; ') + '? ' : '') + 'Если силуэт можно спутать, перестрой то, что сбивает: цвет и глаза плохую форму не спасают.\n2. Верны ли пропорции рядом с настоящим: голова, тело, руки, ноги, хвост, посадка? ' + shape(c) + '\n3. ' + (T.idea.main ? 'Главная черта — ' + T.idea.main.name + '. Бросается ли она в глаза первой, раньше хаба и колёс? ' : '') + (T.idea.roles ? 'Ты обещал роли: ' + T.idea.roles + '. Видно ли это? ' : '') + 'У каждой крупной части свой цвет?\n4. Есть ли голые места, дыры, торчащие палки, случайные цвета, открытый белый хаб?\n5. Симметрична ли модель там, где должна быть?\n6. Интересно ли на неё смотреть, когда она работает? Что ещё, кроме колёс или ног, движется на ходу?\n' +
          (spare.length ? '7. Лишние детали: ' + spare.join(', ') + '. Их почти не видно, и без них модель такая же крепкая. Сними их.\n' : '') +
          (num > most ? 'Деталей ' + num + ' — это много. Замени мелкие детали крупными и сними то, что не меняет ни вид, ни движение, чтобы осталось не больше ' + most + '.\n' : '') +
          'Выбери 2–4 самых заметных недостатка, исправь их одним-двумя edit_model и снова вызови finish_model. ' + bare(c);
        return a;
      }
      return { ok: true, done: true, text: 'Готово.' };
    }

    function ready() { var c = T.now; return { model: c.model, bad: [], stand: c.model.stand, big: true }; }
    /* свежий взгляд: модель показали тому, кто не знает, что это. ok — узнал. Возвращает ответ для строящего Claude */
    function doubt(v) {
      return answer(check(), ['Рано заканчивать: модель показали тому, кто не знал, что это. ' + v.text + ' Перестрой то, что сбивает, и вызови finish_model снова.']);
    }
    /* как назовёт это место ребёнок: главная черта и крупные части из замысла, иначе — узел */
    function zone(q) {
      var F = [T.idea.main].concat(T.idea.parts).filter(function (f) { return f && owns(f.ids, q.id); })[0], n = F ? F.name : q.unit;
      return n ? n.charAt(0).toUpperCase() + n.slice(1) : '';
    }
    /* то, что получит ребёнок: последняя модель, прошедшая проверку */
    function result() {
      var b = T.best; if (!b) return null;
      /* последнее слово за прочностью: если что-то ещё держится слабо, сайт добавляет скрепляющие детали сам */
      var h = harden(b.parts, build, { time: 12000 }); if (h.added.length) b = { parts: h.parts, swing: b.swing, model: build(h.parts), check: b.check };
      var m = b.model, w = T.words || {}, st = m.stand, L = w.look && isFinite(w.look.lat) && isFinite(w.look.lon) ? { lat: Math.max(8, Math.min(40, w.look.lat)), lon: w.look.lon } : null;
      var o = LIB.fromGrid({ title: T.idea.title, how: w.how, program: w.program, blocks: w.blocks, swing: b.swing, parts: b.parts, steps: [], look: st ? { lat: 34, lon: 40 } : L || { lat: 24, lon: 40 } });
      o.parts.forEach(function (q, i) { q.unit = b.parts[i].unit; q.zone = zone(b.parts[i]); }); o.stand = st; if (st) o.show = L || { lat: 14, lon: 28 };
      o.steps = ASM.steps(o, KIT.validate(o, { grid: true, steps: false })).steps;
      o.strong = h.strong ? h.strong.score : null; o.motor = KIT.load(o); o.ride = KIT.ride(o);
      return { model: o, check: b.check, count: b.parts.length, strong: h.strong, added: h.added, base: T.base ? T.base.key : '', rows: b.parts.map(function (q) { return (q.unit || '') + '|' + [q.part, q.color, r2(q.x), r2(q.z), r2(q.h), q.rot].join(' '); }) };
    }
    /* итог сборки — в память (js/know.js): какие ошибки были и какие выводы сделал Claude */
    function remember(r) {
      T.diary.close({ title: T.idea ? T.idea.title : '', parts: r ? r.count : T.parts.length, strong: r && r.strong ? r.strong.score : 0, edits: T.edits, lessons: T.lessons });
    }
    return { remember: remember, start: start, edit: edit, finish: finish, ready: ready, doubt: doubt, result: result, table: T, stock: stock, line: line };
  }
  return { create: create, harden: harden };
})();

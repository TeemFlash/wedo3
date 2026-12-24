/* WeDo 3.0 — детали LDraw: цвета, загрузка деталей и чтение моделей .ldr/.mpd.
   Детали лежат в parts/<номер>.json (координаты LDraw × 10). Рисует их js/render.js. */
var LD = (function () {
  'use strict';

  /* Цвета LDraw: код → [заливка, ребро] (из LDConfig.ldr) */
  var COLORS = {
    0: ['#1B2A34', '#595959', 'Чёрный'], 1: ['#1E5AA8', '#0f2d54', 'Синий'], 2: ['#00852B', '#004215', 'Зелёный'], 10: ['#58AB41', '#2c5520', 'Ярко-зелёный'],
    4: ['#B40000', '#5a0000', 'Красный'], 5: ['#D3359D', '#691a4e', 'Розовый'], 14: ['#FAC80A', '#7d6405', 'Жёлтый'],
    15: ['#F4F4F4', '#7a7a7a', 'Белый'], 18: ['#FFD67F', '#806b3f', 'Светло-жёлтый'], 19: ['#B0A06F', '#585037', 'Бежевый'],
    25: ['#D67923', '#6b3c11', 'Оранжевый'], 26: ['#901F76', '#480f3b', 'Пурпурный'], 27: ['#A5CA18', '#52650c', 'Салатовый'],
    28: ['#897D62', '#443e31', 'Тёмно-бежевый'], 29: ['#FF9ECD', '#804f66', 'Светло-розовый'],
    32: ['#202020', '#000000', ''], 47: ['#E8F0F4', '#9aa7ad', 'Прозрачный', 0.45], 34: ['#4FB85A', '#1d5a2a', 'Прозрачный зелёный', 0.72], 36: ['#D8322B', '#6a0f0b', 'Прозрачный красный', 0.75], 43: ['#A9D8EE', '#4f7f96', 'Прозрачный голубой', 0.62], 46: ['#F5CD2F', '#8a6f06', 'Прозрачный жёлтый', 0.72],
    70: ['#5F3109', '#2f1804', 'Коричневый'], 71: ['#A0A5A9', '#4d5154', 'Светло-серый'], 72: ['#6C6E68', '#363734', 'Тёмно-серый'],
    73: ['#7396C8', '#394b64', 'Голубой'], 79: ['#EEEEEE', '#BABABA', ''], 191: ['#FCAC00', '#7e5600', 'Оранжевый'],
    226: ['#FFEC6C', '#807636', 'Лимонный'], 256: ['#1B2A34', '#595959', ''], 272: ['#19325A', '#0c192d', 'Тёмно-синий'],
    320: ['#720012', '#390009', 'Тёмно-красный'], 321: ['#469BC3', '#234e62', 'Лазурный'], 322: ['#68C3E2', '#346271', 'Лазурный'],
    326: ['#E2F99A', '#717d4d', 'Светло-салатовый'], 334: ['#DFC176', '#C2982E', ''], 494: ['#D0D0D0', '#686868', '']
  };
  function rgb(hex) { return [parseInt(hex.substr(1, 2), 16) / 255, parseInt(hex.substr(3, 2), 16) / 255, parseInt(hex.substr(5, 2), 16) / 255]; }
  function colorOf(code) { return COLORS[code] || COLORS[71]; }

  /* ---------- загрузка деталей ----------
     Сначала ищем готовую деталь в parts/<номер>.json (детали набора WeDo 2.0, работают без сети).
     Если такой нет (например, в загруженной модели из Stud.io), качаем исходник LDraw
     с зеркала библиотеки и разворачиваем все подфайлы прямо в браузере. */
  var cache = {};
  var base = 'parts/';
  var MIRROR = 'https://raw.githubusercontent.com/gkjohnson/ldraw-parts-library/master/complete/ldraw/';
  var datCache = {};
  function normName(n) { return n.trim().toLowerCase().replace(/\\/g, '/'); }
  function partId(n) { return normName(n).replace(/\.dat$/, ''); }
  function fetchDat(name) {
    name = normName(name);
    if (datCache[name]) return datCache[name];
    var dirs = name.indexOf('s/') === 0 ? ['parts/'] : (name.indexOf('48/') === 0 || name.indexOf('8/') === 0 ? ['p/'] : ['parts/', 'p/']);
    var i = 0;
    function next() {
      if (i >= dirs.length) return Promise.resolve(null);
      var url = MIRROR + dirs[i++] + encodeURI(name);
      return fetch(url).then(function (r) { return r.ok ? r.text() : next(); }, next);
    }
    datCache[name] = next();
    return datCache[name];
  }
  var IDM = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
  function mul(a, b) {
    return [a[0] + a[3] * b[0] + a[4] * b[1] + a[5] * b[2], a[1] + a[6] * b[0] + a[7] * b[1] + a[8] * b[2], a[2] + a[9] * b[0] + a[10] * b[1] + a[11] * b[2],
      a[3] * b[3] + a[4] * b[6] + a[5] * b[9], a[3] * b[4] + a[4] * b[7] + a[5] * b[10], a[3] * b[5] + a[4] * b[8] + a[5] * b[11],
      a[6] * b[3] + a[7] * b[6] + a[8] * b[9], a[6] * b[4] + a[7] * b[7] + a[8] * b[10], a[6] * b[5] + a[7] * b[8] + a[8] * b[11],
      a[9] * b[3] + a[10] * b[6] + a[11] * b[9], a[9] * b[4] + a[10] * b[7] + a[11] * b[10], a[9] * b[5] + a[10] * b[8] + a[11] * b[11]];
  }
  /* Разворачивает .dat со всеми подфайлами в формат parts/*.json */
  function flattenDat(name, local) {
    var out = { t: {}, l: [], c: [], n: '' };
    function walk(nm, m, col, depth) {
      var src = local && local[normName(nm)];
      return (src != null ? Promise.resolve(src) : fetchDat(nm)).then(function (txt) {
        if (txt == null || depth > 40) return;
        var subs = [];
        txt.split(/\r?\n/).forEach(function (line, ln) {
          var p = line.trim().split(/\s+/);
          if (!out.n && depth === 0 && p[0] === '0' && ln === 0) out.n = line.trim().slice(1).trim();
          if (p.length < 8) return;
          var c = +p[1]; if (c === 16) c = col;
          var v, k, pt = function (o) { var x = +p[o], y = +p[o + 1], z = +p[o + 2]; return tp(m, x, y, z); };
          if (p[0] === '1' && p.length >= 15) {
            v = p.slice(2, 14).map(Number);
            subs.push([p.slice(14).join(' '), mul(m, v), c]);
          } else if (p[0] === '2') {
            out.l.push.apply(out.l, pt(2).concat(pt(5)).map(q10));
          } else if (p[0] === '3' || p[0] === '4') {
            var key = String(c), arr = out.t[key] || (out.t[key] = []);
            var a = pt(2), b = pt(5), d = pt(8);
            arr.push.apply(arr, a.concat(b, d).map(q10));
            if (p[0] === '4') { k = pt(11); arr.push.apply(arr, a.concat(d, k).map(q10)); }
          } else if (p[0] === '5') {
            out.c.push.apply(out.c, pt(2).concat(pt(5), pt(8), pt(11)).map(q10));
          }
        });
        return Promise.all(subs.map(function (s) { return walk(s[0], s[1], s[2], depth + 1); }));
      });
    }
    function q10(v) { return Math.round(v * 10); }
    return walk(name, IDM, 16, 0).then(function () {
      var b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], any = false;
      Object.keys(out.t).forEach(function (k) {
        var a = out.t[k];
        for (var i = 0; i < a.length; i += 3) for (var j = 0; j < 3; j++) { any = true; if (a[i + j] < b[j]) b[j] = a[i + j]; if (a[i + j] > b[j + 3]) b[j + 3] = a[i + j]; }
      });
      if (!any) throw new Error('Нет детали ' + name);
      out.b = b;
      return out;
    });
  }
  function loadPart(id) {
    if (!cache[id]) {
      cache[id] = fetch(base + id + '.json').then(function (r) {
        if (!r.ok) throw new Error('нет');
        return r.json();
      }).catch(function () { return flattenDat(id + '.dat'); });
      cache[id].catch(function () { delete cache[id]; });
    }
    return cache[id];
  }
  function loadAll(ids) {
    var u = {};
    ids.forEach(function (i) { u[i] = 1; });
    var list = Object.keys(u);
    return Promise.all(list.map(function (id) { return loadPart(id).catch(function () { return null; }); })).then(function (arr) {
      var m = {};
      list.forEach(function (id, k) { if (arr[k]) m[id] = arr[k]; });
      return m;
    });
  }

  /* ---------- модель .ldr / .mpd → список деталей с шагами ----------
     Подмодели MPD разворачиваются, шаги берутся из "0 STEP" главной модели. */
  function parseModel(text) {
    var files = {}, order = [], cur = null;
    text.split(/\r?\n/).forEach(function (line) {
      var t = line.trim(), p = t.split(/\s+/);
      if (p[0] === '0' && p[1] === 'FILE') { cur = normName(p.slice(2).join(' ')); files[cur] = []; order.push(cur); return; }
      if (p[0] === '0' && p[1] === 'NOFILE') { cur = null; return; }
      if (cur == null) { cur = '__main__'; files[cur] = []; order.push(cur); }
      files[cur].push(t);
    });
    var title = '';
    var main = order[0];
    var items = [];
    var stepNo = 0;
    function expand(name, m, col, top, depth) {
      (files[name] || []).forEach(function (t) {
        var p = t.split(/\s+/);
        if (top && p[0] === '0') {
          if (p[1] === 'STEP' || p[1] === 'ROTSTEP') stepNo++;
          if (!title && p.length > 1 && p[1] !== 'FILE' && p[1] !== 'Name:' && p[1] !== 'Author:' && p[1].charAt(0) !== '!' && p[1] !== 'BFC' && p[1] !== 'STEP') title = p.slice(1).join(' ');
          return;
        }
        if (p[0] !== '1' || p.length < 15) return;
        var c = +p[1]; if (c === 16) c = col;
        var mm = mul(m, p.slice(2, 14).map(Number));
        var ref = normName(p.slice(14).join(' '));
        if (files[ref] && depth < 20) expand(ref, mm, c, false, depth + 1);
        else items.push({ id: partId(ref), color: c, m: mm, step: stepNo });
      });
    }
    expand(main, IDM, 16, true, 0);
    var hasSteps = items.some(function (it) { return it.step > 0; });
    return { title: title, items: items, hasSteps: hasSteps };
  }

  /* ---------- матрицы: размещение [x,y,z, a,b,c, d,e,f, g,h,i] как в LDraw ---------- */
  function tp(m, x, y, z) {
    return [m[0] + m[3] * x + m[4] * y + m[5] * z, m[1] + m[6] * x + m[7] * y + m[8] * z, m[2] + m[9] * x + m[10] * y + m[11] * z];
  }

  /* Сам рендер — в js/render.js */
  return { COLORS: COLORS, colorOf: colorOf, rgb: rgb, tp: tp, loadPart: loadPart, loadAll: loadAll, parseModel: parseModel, mul: mul, setBase: function (b) { base = b; } };
})();

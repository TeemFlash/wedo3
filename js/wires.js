/* WeDo 3.0 — место для проводов.
   На рисунках провода не показаны, а в жизни у мотора и датчика сзади выходит плоский провод (7,5 × 1,2 мм),
   и на его конце штекер 13,9 × 7,5 × 13,7 мм (замер Philohome: philohome.com/wedo2reverse/connect.htm).
   Проверяем три вещи:
   1. там, где провод выходит из корпуса, есть пустое место, чтобы его согнуть;
   2. от мотора и датчика до разъёмов хаба есть свободный путь: щель шириной в шип и высотой в пластину, которую не пересекают движущиеся части;
   3. к разъёмам можно подлезть рукой со штекером, когда модель уже собрана.
   Где у детали провод и разъёмы, говорит набор: поле wire в js/sets/<набор>.js. */
var WIRES = (function () {
  'use strict';
  var CORD = 9, THIN = 3.5, HAND = 15;        /* половины сторон свободного места, LDU: ширина и толщина щели для провода (шип на пластину), штекер с пальцами */
  var LONG = 500;                             /* провод длиннее, но конец должен лечь петлёй: 20 см */

  /* c: { list, wp, wd, moving: [[x0,y0,z0,x1,y1,z1]…] — коробки движущихся частей во всех положениях, floor: { axis, at } } */
  function run(c) {
    var W = SETS.cur.wire, out = { errors: [], paths: [], need: [] }; if (!W) return out;
    var hub = c.list.filter(function (P) { return SETS.is(P.part, 'hub'); })[0], dev = c.list.filter(function (P) { return W.out[P.part]; }); if (!hub || !dev.length) return out;
    function boxAt(P, b) { var a = c.wp(P, b[0], b[1], b[2]), e = c.wp(P, b[3], b[4], b[5]); return [0, 1, 2].map(function (i) { return Math.min(a[i], e[i]); }).concat([0, 1, 2].map(function (i) { return Math.max(a[i], e[i]); })); }
    function cut(a, b, m) { return a[0] < b[3] - m && b[0] < a[3] - m && a[1] < b[4] - m && b[1] < a[4] - m && a[2] < b[5] - m && b[2] < a[5] - m; }
    function who(z, me) { return c.list.filter(function (P) { return P !== me && P.boxes.some(function (q) { return cut(q, z, 1.5); }); }); }
    function names(l) { return l.slice(0, 3).map(function (P) { return P.label; }).join(', '); }

    /* 1. выход провода */
    dev.forEach(function (P) {
      var o = W.out[P.part], z = boxAt(P, o.free), w = who(z, P);
      if (w.length) out.errors.push('Провод зажат: ' + names(w) + ' стоит вплотную к месту, где провод выходит из ' + P.label + '. Оставь за ним пустой шип: ' + o.where + '.');
    });
    if (c.fast) return out;

    var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    c.list.forEach(function (P) { for (var i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], P.bb[i]); hi[i] = Math.max(hi[i], P.bb[i + 3]); } });
    /* сетка с шагом st: какие клетки заняты для бруска с половинами сторон r */
    function space(st) {
      var a = lo.map(function (v, i) { return Math.floor(v / st[i]) * st[i] - 50; }), n = [0, 1, 2].map(function (i) { return Math.ceil((hi[i] + 50 - a[i]) / st[i]) + 1; }), S = { n: n, size: n[0] * n[1] * n[2] };
      S.id = function (i, j, k) { return (i * n[1] + j) * n[2] + k; };
      S.at = function (v) { return [a[0] + Math.floor(v / n[2] / n[1]) * st[0], a[1] + Math.floor(v / n[2]) % n[1] * st[1], a[2] + v % n[2] * st[2]]; };
      S.grid = function (r, gap, still) {
        var g = new Uint8Array(S.size);
        function fill(b) {
          var f = [0, 1, 2].map(function (i) { return Math.max(0, Math.floor((b[i] - r[i] + 1 - a[i]) / st[i]) + 1); }), e = [0, 1, 2].map(function (i) { return Math.min(n[i] - 1, Math.ceil((b[i + 3] + r[i] - 1 - a[i]) / st[i]) - 1); });
          for (var i = f[0]; i <= e[0]; i++) for (var j = f[1]; j <= e[1]; j++) for (var q = S.id(i, j, f[2]), k = f[2]; k <= e[2]; k++) g[q++] = 1;
        }
        c.list.forEach(function (P) { P.boxes.forEach(fill); }); if (!still) (c.moving || []).forEach(fill);
        if (c.floor) { var b = [-1e5, -1e5, -1e5, 1e5, 1e5, 1e5]; b[c.floor.axis] = c.floor.at - gap; fill(b); }
        return g;
      };
      /* свободные клетки не дальше far от точки p */
      S.near = function (free, p, far) {
        var f = [0, 1, 2].map(function (i) { return Math.max(0, Math.ceil((p[i] - far - a[i]) / st[i])); }), e = [0, 1, 2].map(function (i) { return Math.min(n[i] - 1, Math.floor((p[i] + far - a[i]) / st[i])); }), o = [];
        for (var i = f[0]; i <= e[0]; i++) for (var j = f[1]; j <= e[1]; j++) for (var k = f[2]; k <= e[2]; k++) { var v = S.id(i, j, k); if (free(v)) o.push(v); }
        return o;
      };
      S.step = [[S.id(1, 0, 0), 0], [S.id(0, 1, 0), 1], [1, 2]]; S.dim = function (v) { return [Math.floor(v / n[2] / n[1]), Math.floor(v / n[2]) % n[1], v % n[2]]; };
      return S;
    }
    function point(P, a, d, t) { var v = c.wd(P, d); return c.wp(P, a[0], a[1], a[2]).map(function (x, i) { return x + v[i] * t; }); }

    /* 3. к разъёмам подлезает рука со штекером: место для самого штекера и проход для пальцев к нему */
    function plug(p) { var s = W.plug; return boxAt(hub, [p[0] - s[0] / 2, p[1] - s[1] / 2, p[2] + 1, p[0] + s[0] / 2, p[1] + s[1] / 2, p[2] + s[2]]); }
    var ports = [];
    (function () {
      var S = space([10, 10, 10]), g = S.grid([HAND, HAND, HAND], 0, true),   /* пока вставляют штекер, модель стоит */
         D = new Uint8Array(S.size), q = [0], h = 0; D[0] = 1;
      while (h < q.length) {
        var v = q[h++], d = S.dim(v);
        S.step.forEach(function (s) { [-1, 1].forEach(function (m) { var t = d[s[1]] + m, u = v + s[0] * m; if (t < 0 || t >= S.n[s[1]] || g[u] || D[u]) return; D[u] = 1; q.push(u); }); });
      }
      W.ports.forEach(function (p, i) { if (!who(plug(p), hub).length && S.near(function (v) { return D[v]; }, point(hub, p, W.face, 25), 11).length) ports.push(i); });
    })();
    if (ports.length < Math.min(W.ports.length, dev.length)) {
      var z = [0, 1, 2].map(function (i) { return Math.min(W.ports[0][i], W.ports[1][i]) - (i === 2 ? -1 : 16); }).concat([0, 1, 2].map(function (i) { return Math.max(W.ports[0][i], W.ports[1][i]) + (i === 2 ? 45 : 16); }));
      var w = who(boxAt(hub, z), hub);
      out.errors.push('К разъёмам хаба не подлезть: ' + (w.length ? 'мешает ' + names(w) : 'их закрыли соседние детали') + '. Перед стороной с разъёмами нужно 2 пустых шипа и проход наружу, чтобы вставить штекер рукой.');
      return out;
    }

    /* 2. путь провода. Он плоский, поэтому держим три сетки: лента лежит, стоит вдоль и стоит поперёк; сменить положение можно там, где помещаются оба */
    var S = space([5, 4, 5]), N = S.size, flat = [0, 1, 2].map(function (t) { return S.grid([0, 1, 2].map(function (i) { return i === t ? THIN : CORD; }), 3); });
    function free(v) { return !(flat[0][v] && flat[1][v] && flat[2][v]); }
    function route(P) {
      var o = W.out[P.part], D = new Int32Array(N * 3).fill(-1), from = new Int32Array(N * 3), q = [], h = 0, wait = {}, left = ports.length;
      var met = ports.map(function (i, k) { S.near(free, point(hub, W.ports[i], W.face, 25), 9).forEach(function (v) { for (var t = 0; t < 3; t++) (wait[v + N * t] = wait[v + N * t] || []).push(k); }); return null; });
      S.near(free, point(P, o.at, o.dir, 11), 9).forEach(function (v) { for (var t = 0; t < 3; t++) if (!flat[t][v]) { D[v + N * t] = 0; from[v + N * t] = -1; q.push(v + N * t); } });
      while (h < q.length && left) {
        var x = q[h++], t = Math.floor(x / N), v = x - N * t, d = S.dim(v), i, m, u;
        if (wait[x]) wait[x].forEach(function (k) { if (met[k] == null) { met[k] = x; left--; } });
        for (i = 0; i < 3; i++) if (i !== t && !flat[i][v] && D[v + N * i] < 0) { D[v + N * i] = D[x]; from[v + N * i] = x; q.push(v + N * i); }
        for (i = 0; i < 3; i++) for (m = -1; m <= 1; m += 2) {
          if (d[i] + m < 0 || d[i] + m >= S.n[i]) continue; u = v + S.step[i][0] * m;
          if (flat[t][u] || D[u + N * t] >= 0) continue; D[u + N * t] = D[x] + 1; from[u + N * t] = x; q.push(u + N * t);
        }
      }
      return met.map(function (x) {   /* клетки перебираются от близких к дальним, поэтому первая встреча — самый короткий путь */
        var b = { len: 1e9 };
        if (x != null) { b = { len: D[x] * 4.7 * 0.8, way: [] }; for (var y = x; y >= 0; y = from[y]) b.way.push(S.at(y % N)); b.way.reverse(); }
        return b;
      });
    }
    /* мотор и датчик берут разные разъёмы, из двух раскладок — короче */
    var L = dev.map(route), pick = dev.map(function (P, d) { return dev.length > 1 && ports.length > 1 ? (L[0][0].len + L[1][1].len <= L[0][1].len + L[1][0].len ? d : 1 - d) : L[d].reduce(function (b, r, i) { return r.len < L[d][b].len ? i : b; }, 0); });
    dev.forEach(function (P, d) {
      var r = L[d][pick[d]];
      if (r.len > 1e8) { out.errors.push('Проводу некуда пройти от ' + P.label + ' до разъёма хаба: его путь закрыт деталями или движущимися частями. Оставь щель шириной в 1 шип.'); return; }
      if (r.len > LONG) out.errors.push('Провод от ' + P.label + ' до хаба не дотянется: в обход деталей выходит ' + Math.round(r.len / 25) + ' см. Поверни деталь выходом к разъёмам или открой путь короче.');
      out.paths.push({ part: P.id, port: ports[pick[d]], cm: Math.round(r.len / 2.5) / 10, way: r.way });
    });
    return out;
  }
  return { run: run };
})();

/* WeDo 3.0 — «соберётся ли это по-настоящему»: проверки, которых не видно по одним стыкам деталей.
   1. Рычаги и шатуны: крутим мотор на полный оборот и решаем, где окажется каждая тяга. Не решается — заклинит.
   2. Движущиеся части не задевают корпус и друг друга ни в одном положении.
   3. Устойчивость: куда приходится центр тяжести и не упадёт ли модель, в том числе на ходу.
   4. Каждый вал опирается на две стенки и не может выпасть вбок.
   5. Тяжёлые узлы не висят на одном шипе.
   6. Мотору хватает силы: сколько он тратит на вес модели, на трение в шарнирах, осях, шестерёнках и о пол. */
var PHYS = (function () {
  'use strict';
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function len(a) { return Math.sqrt(dot(a, a)); }
  var ROUND = { gear: 1, worm: 1, bush: 1, rim: 1, tyre: 1, reel: 1 };
  /* масса в граммах: тяжёлые детали перечислены в наборе, остальное по объёму пластика */
  var MASS = SETS.cur.mass;
  function mass(P) {
    if (MASS[P.part]) return MASS[P.part];
    var b = P.g.b, v = (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]);
    if (P.t === 'axle' || P.t === 'pin') return v * 1.4e-5;
    return v * 3.4e-5;
  }
  /* Трение и потери. Н·мм — на один шарнир при любой нагрузке, eff — какая доля силы доходит через одну передачу.
     Замеров для этих деталей найти не удалось: это оценки с запасом, набор может задать свои в поле rub (js/sets/<набор>.js).
     pin — штифт с трением 2780, на нём шарнир еле крутится; smooth — гладкий штифт 6562; axle — ось в круглом отверстии */
  var RUB = { pin: 15, smooth: 1, axle: 0.5, mu: 0.3, slide: 0.3, roll: 0.04, slope: 0.1, grip: 0.5, eff: { spur: 0.9, bevel: 0.85, worm: 0.4, belt: 0.9 }, belt: 15 };
  function rub() { var o = {}, own = SETS.cur.rub || {}; Object.keys(RUB).forEach(function (k) { o[k] = own[k] != null ? own[k] : RUB[k]; }); return o; }
  /* решение линейной системы наименьших квадратов (J^T J + e) x = J^T r */
  function solve(J, r, n) {
    var A = [], i, j, k;
    for (i = 0; i < n; i++) { A.push([]); for (j = 0; j <= n; j++) A[i].push(0); }
    J.forEach(function (row, q) { for (i = 0; i < n; i++) { if (!row[i]) continue; for (j = 0; j < n; j++) A[i][j] += row[i] * row[j]; A[i][n] += row[i] * r[q]; } });
    for (i = 0; i < n; i++) A[i][i] += 1e-7;
    for (i = 0; i < n; i++) {
      var p = i; for (k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      var t = A[i]; A[i] = A[p]; A[p] = t;
      for (k = i + 1; k < n; k++) { var f = A[k][i] / A[i][i]; if (f) for (j = i; j <= n; j++) A[k][j] -= f * A[i][j]; }
    }
    var x = []; for (i = n - 1; i >= 0; i--) { var s = A[i][n]; for (j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; }
    return x;
  }

  /* насколько крепко связаны тяги в этом положении: 0 — мёртвая точка. Наименьшее собственное число J^T J, угол в долях плеча 20 LDU */
  function stiff(f, x, n) {
    var r0 = f(x), A = [], i, j, q; for (i = 0; i < n; i++) A.push(new Array(n).fill(0));
    var col = []; for (i = 0; i < n; i++) { var h = i % 3 === 2 ? 1e-4 : 1e-2, y = x.slice(); y[i] += h; var r = f(y); col.push(r.map(function (v, m) { return (v - r0[m]) / h / (i % 3 === 2 ? 20 : 1); })); }
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) for (q = 0; q < r0.length; q++) A[i][j] += col[i][q] * col[j][q];
    for (var it = 0; it < 60; it++) {   /* Якоби */
      var p = 0, s = 1, big = 0; for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) if (Math.abs(A[i][j]) > big) { big = Math.abs(A[i][j]); p = i; s = j; }
      if (big < 1e-9) break;
      var t = 0.5 * Math.atan2(2 * A[p][s], A[s][s] - A[p][p]), c = Math.cos(t), d = Math.sin(t);
      for (q = 0; q < n; q++) { var a = A[q][p], b = A[q][s]; A[q][p] = c * a - d * b; A[q][s] = d * a + c * b; }
      for (q = 0; q < n; q++) { var a2 = A[p][q], b2 = A[s][q]; A[p][q] = c * a2 - d * b2; A[s][q] = d * a2 + c * b2; }
    }
    var m = 1e9; for (i = 0; i < n; i++) m = Math.min(m, A[i][i]); return Math.sqrt(Math.max(m, 0));
  }

  /* c: { list, links, rf, base, speed, model, isLinked, wp, wd, lp, fmt } */
  function run(c) {
    var err = [], warn = [], list = c.list, links = c.links, rf = c.rf, base = c.base, info = { moving: [], linked: {}, sweep: [] };
    var body = {}; list.forEach(function (P) { var r = rf(P.i); (body[r] = body[r] || []).push(P); });
    function shaftOf(L) { return L.a.axis && (L.a.inHoles || []).some(function (h) { return h.P === L.b; }) ? [L.a, L.b] : [L.b, L.a]; }

    /* шарниры: вал или гладкий штифт в круглом отверстии другой детали */
    var joints = [], pivot = {};
    links.forEach(function (L) {
      if (L.type !== 'round') return;
      var q = shaftOf(L), S = q[0], H = q[1], ra = rf(S.i), rb = rf(H.i); if (ra === rb || !S.axis) return;
      (S.inHoles || []).forEach(function (h) { if (h.P === H) joints.push({ a: ra, b: rb, S: S, H: H, p: h.c, d: S.axis, w: Math.abs(dot(sub(h.e1, h.e0), S.axis)) }); });
    });
    /* вал, который свободно крутится во всём, что на нём висит (ось челюсти, двери): сам он ничего не решает, детали на нём соединены друг с другом напрямую */
    Object.keys(body).forEach(function (rk) {
      var r = +rk; if (r === base || body[r].some(function (P) { return P.t !== 'axle' && P.t !== 'bush'; })) return;
      if (c.speed[r] != null) return;
      var js = joints.filter(function (J) { return J.a === r || J.b === r; }), J0 = js[0];
      if (js.length < 2 || js.some(function (J) { return Math.abs(Math.abs(dot(J.d, J0.d)) - 1) > 0.01 || len(cross(sub(J.p, J0.p), J0.d)) > 1; })) return;
      var on = [], hub; js.forEach(function (J) { var o = J.a === r ? J.b : J.a; if (!on.some(function (K) { return K.o === o; })) on.push({ o: o, J: J }); });
      if (on.length < 2) return;
      hub = on.filter(function (K) { return K.o === base; })[0] || on[0];
      joints = joints.filter(function (J) { return J.a !== r && J.b !== r; });
      on.forEach(function (K) { if (K !== hub) joints.push({ a: hub.o, b: K.o, S: K.J.S, H: K.J.H, p: K.J.p, d: K.J.d, w: K.J.w }); });
      pivot[r] = 1;
    });
    var driven = Object.keys(c.speed).filter(function (k) { return !/u$/.test(k); }).map(Number);

    function shaftIn(r) { var ms = body[r]; return ms.filter(function (P) { return P.t === 'axle' && P.inHoles.some(function (h) { return (h.type === 'r' && rf(h.P.i) !== r) || h.motor; }); })[0] || ms.filter(function (P) { return P.t === 'axle'; })[0]; }
    /* во сколько раз быстрее (и в какую сторону) крутится вал to, когда вал from сделал один оборот. Только через параллельные шестерёнки и ремни: там направление известно точно */
    function ratio(from, to) {
      var k = {}, q = [from]; k[from] = 1;
      while (q.length) {
        var b = q.shift(); if (b === to) return k[b];
        links.forEach(function (L) {
          if (!(L.type === 'mesh' && L.sign === -1) && L.type !== 'belt') return;
          var a = rf(L.a.i), e = rf(L.b.i), o = a === b ? e : e === b ? a : null; if (o == null || k[o] != null) return;
          k[o] = k[b] * (a === b ? L.ratio : 1 / L.ratio) * (L.type === 'belt' ? 1 : -1); q.push(o);
        });
      }
      return null;
    }

    /* ---- 1–2. Прокручиваем механизм ---- */
    var seenLinked = {}, done = {}, mech = [];
    driven.forEach(function (root) {
      if (root === base || !body[root] || done[root]) return;
      var ms = body[root], axl = shaftIn(root);
      if (!axl) return;
      var d = axl.axis, p0 = axl.p0;
      /* тяги, которые висят на пальцах этой части */
      var free = [], q = [root], idx = {}, co = {}, coN = 0, odd = false;   /* co — другие валы, которые держат те же тяги и крутятся вместе с этим через шестерёнки */
      while (q.length) {
        var b0 = q.shift();
        joints.forEach(function (J) {
          var o = J.a === b0 ? J.b : J.b === b0 ? J.a : null; if (o == null || o === base || o === root || idx[o] != null) return;
          if (driven.indexOf(o) >= 0) {
            if (co[o] || b0 === root) return;
            var kr = ratio(root, o), sh = shaftIn(o);
            if (kr == null || !sh || Math.abs(Math.abs(dot(sh.axis, d)) - 1) > 0.01) { odd = true; return; }
            co[o] = { k: kr, p: sh.p0 }; coN++; return;
          }
          if (b0 === root && Math.abs(len(cross(sub(J.p, p0), d))) < 3 && !joints.some(function (K) { return K !== J && (K.a === o || K.b === o); })) return;   /* свободно висит на самой оси */
          idx[o] = free.length; free.push(o); q.push(o);
        });
      }
      var stuck = joints.filter(function (J) { return (J.a === root && J.b === base || J.b === root && J.a === base) && len(cross(sub(J.p, p0), d)) > 3; })[0];
      if (stuck) { err.push('Механизм заклинит: ' + stuck.S.label + ' крутится вместе с валом, но продет в деталь, которая закреплена на корпусе (' + stuck.H.label + ').'); return; }
      var js = joints.filter(function (J) { return (idx[J.a] != null || idx[J.b] != null) && (J.a === root || J.a === base || co[J.a] || idx[J.a] != null) && (J.b === root || J.b === base || co[J.b] || idx[J.b] != null); });
      if (odd) { warn.push('Два вала держат одну тягу, но как они крутятся друг относительно друга, посчитать не удалось: соедини их шестерёнками в одной плоскости (24, 8 и снова 24 зуба).'); return; }
      if (js.some(function (J) { return Math.abs(Math.abs(dot(J.d, d)) - 1) > 0.01; })) { warn.push('Тяги на разных направлениях осей проверить не удалось: посмотри, что они не заклинивают.'); js = []; free = []; idx = {}; }
      Object.keys(co).forEach(function (o) { done[o] = 1; ms = ms.concat(body[o]); });
      var big = ms.filter(function (P) { return !ROUND[P.t] && P.t !== 'axle' && P.t !== 'pin'; });
      if (!big.length && !free.length) return;
      var lim = [0, 360];
      (c.model.swing || []).forEach(function (w) { if (ms.some(function (P) { return P.id === w.part; })) lim = [w.from, w.to]; });
      if (coN && lim[1] === 360) for (var tn = 1; tn < 7; tn++) if (Object.keys(co).every(function (o) { return Math.abs(co[o].k * tn - Math.round(co[o].k * tn)) < 1e-6; })) { lim = [0, 360 * tn]; break; }
      info.moving.push({ parts: ms.map(function (P) { return P.id; }), axis: d, point: p0, from: lim[0], to: lim[1] });
      free.forEach(function (r) { body[r].forEach(function (P) { info.linked[P.id] = root; }); seenLinked[r] = 1; });
      /* плоские координаты поперёк оси */
      var U = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = cross(U, d), v = cross(d, u); u = u.map(function (x) { return x / len(cross(U, d)); }); v = cross(d, u);
      var P2 = function (p) { return [dot(sub(p, p0), u), dot(sub(p, p0), v)]; };
      var ctr = free.map(function (r) { var s = [0, 0], n = 0; js.forEach(function (J) { if (J.a === r || J.b === r) { var t = P2(J.p); s[0] += t[0]; s[1] += t[1]; n++; } }); return n ? [s[0] / n, s[1] / n] : [0, 0]; });
      var n = free.length * 3, X = [], Xp = null, jam = null, poses = [], weak = 1e9, i;
      for (i = 0; i < n; i++) X.push(0);
      Object.keys(co).forEach(function (o) { co[o].c = P2(co[o].p); });
      function turn(K, p, th) { var c0 = Math.cos(th * K.k), s0 = Math.sin(th * K.k), x = p[0] - K.c[0], y = p[1] - K.c[1]; return [K.c[0] + x * c0 - y * s0, K.c[1] + x * s0 + y * c0]; }
      function at(r, p, x, th) {
        if (r === base) return p;
        if (r === root) { var c0 = Math.cos(th), s0 = Math.sin(th); return [p[0] * c0 - p[1] * s0, p[0] * s0 + p[1] * c0]; }
        if (co[r]) return turn(co[r], p, th);
        var k = idx[r] * 3, C = ctr[idx[r]], a = Math.cos(x[k + 2]), b = Math.sin(x[k + 2]), px = p[0] - C[0], py = p[1] - C[1];
        return [C[0] + x[k] + px * a - py * b, C[1] + x[k + 1] + px * b + py * a];
      }
      function resid(x, th) { var o = []; js.forEach(function (J) { var p = P2(J.p), A = at(J.a, p, x, th), B = at(J.b, p, x, th); o.push(A[0] - B[0], A[1] - B[1]); }); return o; }
      var step = free.length ? 5 : 7.5;
      for (var an = lim[0]; an <= lim[1] + 0.01 && !jam; an += step) {
        var th = an * Math.PI / 180, x = X.map(function (q2, k) { return Xp ? 2 * q2 - Xp[k] : q2; }), worst = 0;
        if (n) {
          for (var it = 0; it < 25; it++) {
            var r0 = resid(x, th); worst = Math.max.apply(null, r0.map(Math.abs)); if (worst < 0.02) break;
            var J1 = r0.map(function () { return new Array(n).fill(0); });
            for (var k = 0; k < n; k++) { var h = k % 3 === 2 ? 1e-4 : 1e-2, y = x.slice(); y[k] += h; resid(y, th).forEach(function (z, m) { J1[m][k] = (z - r0[m]) / h; }); }
            var dx = solve(J1.map(function (row) { return row.map(function (z, k) { return k % 3 === 2 ? z / 30 : z; }); }), r0, n);
            x = x.map(function (z, k) { return z - (k % 3 === 2 ? dx[k] / 30 : dx[k]); });
          }
          if (worst > 1.5) { jam = an; break; }
        }
        if (n) weak = Math.min(weak, stiff(function (y) { return resid(y, th); }, x, n));
        Xp = Math.abs(an - lim[0]) < 0.01 ? null : X; X = x; poses.push({ an: an, th: th, x: x });
      }
      if (jam != null) { err.push('Механизм заклинит: рычаги не могут повернуться дальше ' + Math.round(jam) + '° (' + free.slice(0, 3).map(function (r) { return body[r][0].label; }).join(', ') + '). Проверь длину тяги и расстояние между осями.'); return; }
      if (n) { info.weak = weak; if (weak < 0.12) err.push('Механизм застрянет в мёртвой точке: все тяги одновременно вытягиваются в одну линию с осями, и вторая ось может провернуться не туда. Поверни кривошипы с одной стороны на 90°.'); }
      /* на сколько градусов на ходу качается каждая часть, которую водят тяги */
      free.forEach(function (r) { var a = poses.map(function (ps) { return ps.x[idx[r] * 3 + 2]; }); (info.sway = info.sway || []).push({ parts: body[r].map(function (P) { return P.id; }), deg: Math.round((Math.max.apply(null, a) - Math.min.apply(null, a)) * 180 / Math.PI) }); });
      /* столкновения во всех положениях */
      var movers = [root].concat(Object.keys(co).map(Number), free), isM = {}; movers.forEach(function (r) { isM[r] = 1; });
      var pts = [];
      movers.forEach(function (r) { body[r].forEach(function (P) {
        if (ROUND[P.t] || P.t === 'axle') return;
        P.boxes.forEach(function (b) {
          var g = [0, 1, 2].map(function (q) { var lo = b[q] + 1.5, hi = b[q + 3] - 1.5, n = Math.max(1, Math.ceil((hi - lo) / 10)), a = []; for (var z = 0; z <= n; z++) a.push(lo + (hi - lo) * z / n); return a; });
          g[0].forEach(function (x, i) { g[1].forEach(function (y, j) { g[2].forEach(function (z, k) {
            if (i && j && k && i < g[0].length - 1 && j < g[1].length - 1 && k < g[2].length - 1) return;
            pts.push({ r: r, P: P, q: P2([x, y, z]), t: dot(sub([x, y, z], p0), d) });
          }); }); });
        });
      }); });
      var bad = {}, stat = list.filter(function (P) { return !isM[rf(P.i)]; });
      function inside(O, w) {
        if (ROUND[O.t]) { var l = c.lp(O, w), g = O.g.b, ax = O.t === 'reel' ? 0 : 2, r2 = 0; for (var i = 0; i < 3; i++) if (i !== ax) r2 += l[i] * l[i]; return l[ax] > g[ax] + 1 && l[ax] < g[ax + 3] - 1 && r2 < Math.pow(g[(ax + 1) % 3 + 3] - 1.5, 2); }
        return O.boxes.some(function (b) { return w[0] > b[0] + 1 && w[0] < b[3] - 1 && w[1] > b[1] + 1 && w[1] < b[4] - 1 && w[2] > b[2] + 1 && w[2] < b[5] - 1; });
      }
      function world(q2, t) { return [0, 1, 2].map(function (i) { return p0[i] + u[i] * q2[0] + v[i] * q2[1] + d[i] * t; }); }
      function back(r, q2, ps) {   /* из положения шага — в исходное положение тела r */
        if (r === root) { var c0 = Math.cos(-ps.th), s0 = Math.sin(-ps.th); return [q2[0] * c0 - q2[1] * s0, q2[0] * s0 + q2[1] * c0]; }
        if (co[r]) return turn(co[r], q2, -ps.th);
        var k = idx[r] * 3, C = ctr[idx[r]], a = Math.cos(-ps.x[k + 2]), b = Math.sin(-ps.x[k + 2]), px = q2[0] - C[0] - ps.x[k], py = q2[1] - C[1] - ps.x[k + 1];
        return [C[0] + px * a - py * b, C[1] + px * b + py * a];
      }
      /* с кем деталь вообще может столкнуться: считаем один раз, а не для каждой точки */
      var cnt = 0, foes = {}, others = {};
      movers.forEach(function (r) { body[r].forEach(function (P) {
        foes[P.i] = stat.filter(function (O) { return !c.isLinked(O, P) && O !== axl && !(c.isLinked(O, axl) && rf(O.i) !== base); }).map(function (O) { return [O, P.id + '|' + O.id]; });
        others[P.i] = movers.filter(function (q) { return q !== r; }).map(function (q) { return [q, body[q].filter(function (O) { return !c.isLinked(O, P); }).map(function (O) { return [O, P.id + '|' + O.id]; })]; });
      }); });
      function over(O, w) { var b = O.bb; return w[0] > b[0] && w[0] < b[3] && w[1] > b[1] && w[1] < b[4] && w[2] > b[2] && w[2] < b[5]; }
      poses.forEach(function (ps, pi) {
        if (pi % (free.length ? 3 : 1)) return;
        pts.forEach(function (pt) {
          var q2 = at(pt.r, pt.q, ps.x, ps.th), w = world(q2, pt.t);
          foes[pt.P.i].forEach(function (F) { if (over(F[0], w) && !bad[F[1]] && inside(F[0], w)) bad[F[1]] = [pt.P, ps.an, F[0]]; });
          others[pt.P.i].forEach(function (Q) { if (!Q[1].length) return; var w2 = world(back(Q[0], q2, ps), pt.t); Q[1].forEach(function (F) { if (over(F[0], w2) && !bad[F[1]] && inside(F[0], w2)) bad[F[1]] = [pt.P, ps.an, F[0]]; }); });
        });
      });
      Object.keys(bad).forEach(function (k) { if (cnt++ > 3) return; var b = bad[k]; err.push('Механизм заденет: ' + b[0].label + ' при повороте на ' + Math.round(b[1]) + '° ударит по ' + b[2].label + '.'); });
      /* для расчёта силы мотора: как быстро поворачивается каждая часть, когда вал крутится */
      mech.push({ root: root, poses: poses, free: free, js: js, big: big, d: d, p0: p0,
        turn: function (r, i) { return r === base ? 0 : r === root ? poses[i].th : co[r] ? poses[i].th * co[r].k : idx[r] != null ? poses[i].x[idx[r] * 3 + 2] : null; },
        place: function (r, p, ps) { return isM[r] ? world(at(r, P2(p), ps.x, ps.th), dot(sub(p, p0), d)) : p; } });
      /* где побывают движущиеся части: провод там не проложить */
      poses.forEach(function (ps, i) { if (i % 2) return; movers.forEach(function (r) { body[r].forEach(function (P) { if (ROUND[P.t] || P.t === 'axle') return; P.boxes.forEach(function (b) {
        var a = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
        for (var k = 0; k < 8; k++) { var p = [b[k & 1 ? 3 : 0], b[k & 2 ? 4 : 1], b[k & 4 ? 5 : 2]], w = world(at(r, P2(p), ps.x, ps.th), dot(sub(p, p0), d)); for (var q = 0; q < 3; q++) { a[q] = Math.min(a[q], w[q]); a[q + 3] = Math.max(a[q + 3], w[q]); } }
        info.sweep.push(a);
      }); }); }); });
      /* для проверки устойчивости на ходу */
      if (free.length) info.walk = { poses: poses, body: function (P) { return rf(P.i); }, place: function (r, p, ps) { return isM[r] ? world(at(r, P2(p), ps.x, ps.th), dot(sub(p, p0), d)) : p; } };
    });

    /* деталь висит только на оси и болтается, хотя мотор её не крутит */
    Object.keys(body).forEach(function (rk) {
      var r = +rk; if (r === base || driven.indexOf(r) >= 0 || seenLinked[r]) return;
      var b = body[r].filter(function (P) { return P.t === 'brick' || P.t === 'beam'; }); if (!b.length || body[r].some(function (P) { return P.t === 'rim' || P.group || (c.model.loose || []).indexOf(P.id) >= 0; })) return;
      if (joints.some(function (J) { return J.a === r || J.b === r; })) err.push('Болтается: ' + b.slice(0, 3).map(function (P) { return P.label; }).join(', ') + ' держится только на оси и ни к чему не прикреплён. Поставь его на шипы.');
    });

    /* ---- 3. Устойчивость ---- */
    var up = c.up || function (p) { return p; }, down = c.up ? 2 : 1;   /* модель, которую собирают лёжа, а потом ставят: пол там, где z больше */
    function supports(P) {
      if (ROUND[P.t]) {
        var a = c.wd(P, P.t === 'reel' ? [1, 0, 0] : [0, 0, 1]), g = P.g.b, R = g[3], o = c.wp(P, 0, 0, 0);
        if (P.t === 'reel') R = g[4];
        if (Math.abs(a[down]) < 0.1) return [g[2], g[5]].map(function (z) { var q = [o[0] + a[0] * z, o[1] + a[1] * z, o[2] + a[2] * z]; return [q, R]; });   /* колесо катится: опора всегда прямо под его центром */
      }
      var out = []; P.boxes.forEach(function (b) { [b[0], b[3]].forEach(function (x) { [b[2], b[5]].forEach(function (z) { out.push([[x, b[4], z], 0], [[x, b[1], z], 0]); }); }); });
      return out;
    }
    var solid = list.filter(function (P) { return !P.group; }), sup = [];
    solid.forEach(function (P) { supports(P).forEach(function (s) { sup.push([rf(P.i), s[0], s[1]]); }); });
    /* сколько веса приходится на каждую точку, которой модель касается пола. ab — наклон пола, на котором она лежит */
    function loads(pts, ab, C) {
      var gap = pts.map(function (p) { return -p[1] - ab[0] * p[0] - ab[1] * p[2]; }), low = Math.min.apply(null, gap), on = [];
      gap.forEach(function (g, i) { if (g < low + 0.8) on.push(i); });
      var N = {}, tries = 0;
      while (on.length && tries++ < 40) {   /* наименьшие силы, которые держат вес; точки, которым пришлось бы тянуть пол вверх, выбрасываем */
        var A = [[0, 0, 0, 1], [0, 0, 0, 0], [0, 0, 0, 0]], v = function (i) { return [1, (pts[i][0] - C[0]) / 20, (pts[i][2] - C[2]) / 20]; };
        on.forEach(function (i) { var q = v(i); for (var r = 0; r < 3; r++) for (var k = 0; k < 3; k++) A[r][k] += q[r] * q[k]; });
        var l = solve([A[0].slice(0, 3), A[1].slice(0, 3), A[2].slice(0, 3)], [1, 0, 0], 3), worst = -1, bad = -1e-3; N = {};
        on.forEach(function (i) { var q = v(i), n = q[0] * l[0] + q[1] * l[1] + q[2] * l[2]; N[i] = Math.max(n, 0); if (n < bad) { bad = n; worst = i; } });
        if (worst < 0 || on.length < 3) break;
        on = on.filter(function (i) { return i !== worst; });
      }
      return N;
    }
    /* Ходьба: стоит та ступня, на которую приходится больше веса, а корпус едет относительно неё. Сколько LDU модель пройдёт за полный цикл ног */
    function gait(w) {
      var P = w.poses.filter(function (ps, i) { return i % 2 === 0; }).map(function (ps) { return rest(function (r, p) { return w.place(r, p, ps); }, true); });
      var sum = 0, slip = 0, t = 0; P.forEach(function (q) { t = Math.max(t, q.t); });
      for (var i = 0; i + 1 < P.length; i++) {
        var A = P[i], B = P[i + 1], mv = [], full = 0;
        [A, B].forEach(function (Q) { Object.keys(Q.load).forEach(function (k) { if (sup[k][2] || Q.load[k] <= 0) return; mv.push([B.at[k][2] - A.at[k][2], Q.load[k]]); full += Q.load[k]; }); });
        if (!full) continue;
        mv.sort(function (x, y) { return x[0] - y[0]; }); var acc = 0, med = 0; mv.some(function (x) { acc += x[1]; if (acc >= full / 2) { med = x[0]; return true; } return false; });
        sum -= med; mv.forEach(function (x) { slip += Math.abs(x[0] - med) * x[1] / full; });
      }
      return { step: Math.abs(sum), slip: slip, tilt: t };
    }
    function rest(place, quick) {   /* наклон, при котором модель стоит на полу, и точка центра тяжести */
      var M = 0, C = [0, 0, 0];
      solid.forEach(function (P) { var m = mass(P), b = P.bb, w = up(place(rf(P.i), [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2])); M += m; for (var i = 0; i < 3; i++) C[i] += w[i] * m; });
      C = C.map(function (v) { return v / M; });
      var pts = sup.map(function (s) { var p = up(place(s[0], s[1])).slice(); p[1] += s[2]; return p; }), low = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
      pts = pts.filter(function (p) { return p[1] > low - 90; });
      function tilt(cx, cz) {
        function f(a, b) { var m = 1e9; for (var i = 0; i < pts.length; i++) { var z = -pts[i][1] - a * (pts[i][0] - cx) - b * (pts[i][2] - cz); if (z < m) m = z; } return m; }
        function best(a) { var lo = -0.7, hi = 0.7; for (var i = 0; i < 22; i++) { var p = lo + (hi - lo) / 3, q = hi - (hi - lo) / 3; if (f(a, p) < f(a, q)) lo = p; else hi = q; } return [(lo + hi) / 2, f(a, (lo + hi) / 2)]; }
        var lo = -0.7, hi = 0.7; for (var i = 0; i < 22; i++) { var p = lo + (hi - lo) / 3, q = hi - (hi - lo) / 3; if (best(p)[1] < best(q)[1]) lo = p; else hi = q; }
        var a = (lo + hi) / 2, b = best(a)[0]; ab = [a, b]; return Math.atan(Math.sqrt(a * a + b * b)) * 180 / Math.PI;
      }
      var ab, t = tilt(C[0], C[2]), all = sup.map(function (s) { var p = up(place(s[0], s[1])).slice(); p[1] += s[2]; return p; });
      /* высота центра тяжести над полом */
      var lift = -1e9; pts.forEach(function (p) { lift = Math.max(lift, p[1] - ab[0] * (p[0] - C[0]) - ab[1] * (p[2] - C[2])); }); lift = (lift - C[1]) * Math.cos(t * Math.PI / 180);
      if (quick) return { c: C, t: t, at: all, load: loads(all, ab, C), h: lift };
      return { c: C, m: M, t: t, h: lift, load: loads(all, ab, C), near: Math.max(tilt(C[0] + 10, C[2]), tilt(C[0] - 10, C[2]), tilt(C[0], C[2] + 10), tilt(C[0], C[2] - 10)) };
    }
    {
      var r0 = rest(function (r, p) { return p; }); info.mass = r0.m; info.tilt = r0.t; info.near = r0.near;
      if (r0.t > 12) err.push('Модель упадёт: центр тяжести ' + c.fmt(c.up ? c.up(r0.c) : r0.c) + ' не над опорой. ' + (c.up ? 'Продли ступни вперёд (к +h) или назад.' : 'Сдвинь хаб к середине или расставь опоры шире.'));
      else if (r0.near > 18) err.push('Модель стоит неустойчиво: центр тяжести ' + c.fmt(c.up ? c.up(r0.c) : r0.c) + ' у самого края опоры. Нужен запас хотя бы полшипа.');
      if (info.walk && r0.t <= 12) {
        var G = gait(info.walk), tmax = G.tilt; info.gait = G;
        info.tiltMax = tmax; if (tmax > 20) err.push('Модель упадёт на ходу: при повороте мотора она наклоняется больше чем на ' + Math.round(tmax) + '°.');
      }
    }

    /* ---- 6. Хватит ли мотору силы ----
       Для каждого вала: сколько Н·мм нужно в самом тяжёлом положении. Потом по цепочке шестерёнок переводим это в силу на моторе */
    power();
    function power() {
      var W = SETS.cur.power, K = rub(), G = 0.00981, MM = 0.4, need = {}, why = {}, r0;
      if (!W || c.src == null) return;
      r0 = rest(function (r, p) { return p; });
      function ask(r, v, k) { if (!(v > 0.01)) return; need[r] = (need[r] || 0) + v; why[r] = why[r] || {}; why[r][k] = (why[r][k] || 0) + v; }
      /* у 6562 гладкая половина с защёлкой, у 18651 половина с трением; вторая половина у обеих — ось */
      function kind(J) { var S = J.S; return S.part === '2780' ? 'pin' : S.t === 'pin' ? 'smooth' : S.part === '6562' || S.part === '18651' ? (dot(sub(J.p, S.p0), S.axis) > (S.part === '18651' ? -10 : 0) ? 'axle' : S.part === '6562' ? 'smooth' : 'pin') : 'axle'; }
      var mg = r0.m * G, walks = info.walk && info.gait && !solid.some(function (P) { return P.t === 'tyre' && c.speed[rf(P.i)] != null; }), hinged = {};
      /* тяги и рычаги: работа, которую мотор делает за малый поворот, делённая на этот поворот */
      mech.forEach(function (M) {
        var top = { sum: 0 }, n = M.poses.length;
        if (M.free.length) {
          M.js.forEach(function (J) { hinged[J.S.id + '|' + J.H.id] = 1; });
          var high = M.poses.map(function (ps) { return rest(function (r, p) { return M.place(r, p, ps); }, true).h; });
          for (var i = 0; i + 1 < n; i++) {
            var dt = Math.abs(M.poses[i + 1].th - M.poses[i].th) || 1, f = { pin: 0, smooth: 0, axle: 0 }, up1 = Math.max(0, mg * MM * (high[i + 1] - high[i]) / dt), up2 = Math.max(0, mg * MM * (high[i] - high[i + 1]) / dt);
            M.js.forEach(function (J) { var a0 = M.turn(J.a, i), a1 = M.turn(J.a, i + 1), b0 = M.turn(J.b, i), b1 = M.turn(J.b, i + 1); if (a0 == null || b0 == null) return; var k = kind(J); f[k] += K[k] * Math.abs((a1 - a0) - (b1 - b0)) / dt; });
            var lift = Math.max(up1, up2), sum = lift + f.pin + f.smooth + f.axle; if (sum > top.sum) top = { sum: sum, lift: lift, pin: f.pin, rest: f.smooth + f.axle };
          }
          ask(M.root, top.lift, 'lift'); ask(M.root, top.pin, 'pin'); ask(M.root, top.rest, 'axle');
        } else if (Math.abs(M.d[1]) < 0.9) {   /* то, что торчит с вала сбоку, мотор поднимает сам */
          var o = [0, 0, 0]; body[M.root].forEach(function (P) { var m = mass(P), b = P.bb, q = sub([(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], M.p0), a = dot(q, M.d); for (var i = 0; i < 3; i++) o[i] += (q[i] - M.d[i] * a) * m; });
          ask(M.root, len(o) * G * MM, 'lift');
        }
      });
      /* оси в стенках */
      joints.forEach(function (J) {
        var r = c.speed[J.a] != null && J.b === base ? J.a : c.speed[J.b] != null && J.a === base ? J.b : null; if (r == null || hinged[J.S.id + '|' + J.H.id]) return;
        ask(r, K[kind(J)], kind(J) === 'pin' ? 'pin' : 'axle');
      });
      /* езда: вес на колёсах, которые катятся, и на опорах, которые скользят */
      var F = 0, drive = {}, slide = 0, dn = 0;
      Object.keys(r0.load).forEach(function (i) {
        var s = sup[i], N = r0.load[i] * mg; if (!N) return;
        if (!s[2]) { slide += N; return; }
        F += N * (K.roll + K.mu * 2.4 / (s[2] * MM)); if (c.speed[s[0]] != null) { drive[s[0]] = drive[s[0]] || { N: 0, R: s[2] * MM }; drive[s[0]].N += N; dn += N; }
      });
      if (dn > 0) Object.keys(drive).forEach(function (r) { var q = drive[r]; ask(+r, F * q.R * q.N / dn, 'roll'); ask(+r, K.slope * mg * q.R * q.N / dn, 'slope'); ask(+r, K.slide * slide * q.R * q.N / dn, 'slide'); });
      else if (walks) { var w = mech.filter(function (M) { return M.free.length; })[0], a = w && Math.abs(w.poses[w.poses.length - 1].th - w.poses[0].th) || 1; if (w) { ask(w.root, K.slide * mg * info.gait.slip * MM / a * 2, 'slide'); ask(w.root, K.slope * mg * info.gait.step * MM / a, 'roll'); } }
      /* от последнего вала к мотору */
      var tree = [c.src], dad = {}, i, slip = [];
      for (i = 0; i < tree.length; i++) links.forEach(function (L) {
        if (['mesh', 'worm', 'belt'].indexOf(L.type) < 0) return;
        var a = rf(L.a.i), b = rf(L.b.i), n = a === tree[i] ? b : b === tree[i] ? a : null; if (n == null || n === c.src || dad[n] || c.speed[n] == null) return;
        dad[n] = { r: tree[i], L: L }; tree.push(n);
      });
      for (i = tree.length - 1; i > 0; i--) {
        var r = tree[i], D = dad[r]; if (!need[r]) continue;
        var e = K.eff[D.L.type === 'mesh' ? (D.L.sign ? 'spur' : 'bevel') : D.L.type], k = Math.abs(c.speed[r] / c.speed[D.r]) / e;
        if (D.L.type === 'belt') { var hold = K.belt * links.filter(function (L) { return L.type === 'belt' && (rf(L.a.i) === r && rf(L.b.i) === D.r || rf(L.a.i) === D.r && rf(L.b.i) === r); }).length; if (need[r] > hold) slip.push([D.L, need[r], hold]); }
        Object.keys(why[r]).forEach(function (q) { ask(D.r, why[r][q] * k, q); });
      }
      var T = need[c.src] || 0, y = why[c.src] || {};
      info.power = { need: T, stall: W.stall, share: T / W.stall, why: y, slip: slip.length };
      ride();
      /* Езда по ровному полу. Чем сильнее нагружен мотор, тем медленнее он крутится: без груза W.free оборотов в минуту, на пределе силы ноль.
         v — скорость, м/с; pull — какой груз (граммы силы) модель ещё тащит за собой, когда мотор нагружен до рабочего предела, но не больше, чем удержат шины */
      function ride() {
        var top = Object.keys(drive).sort(function (a, b) { return drive[b].N - drive[a].N; })[0]; if (top == null || !(y.slope > 0)) return;
        var flat = T - y.slope, k = y.slope / (K.slope * mg), v = W.free / 60 * Math.max(0, 1 - flat / W.stall) * Math.abs(c.speed[top]) * 2 * Math.PI * drive[top].R / 1000;   /* k — сколько Н·мм на моторе стоит каждый ньютон тяги */
        info.ride = { v: v, ratio: Math.abs(c.speed[top]), R: drive[top].R, flat: flat, pull: Math.max(0, Math.min((W.work - flat) / k, K.grip * dn - F)) / G, up: Math.max(0, r0.m / 1000 * v / Math.max(0.05, Math.min((W.stall - flat) / k, K.grip * dn - F))), wheels: Object.keys(drive).length };
      }
      var most = Object.keys(y).sort(function (a, b) { return y[b] - y[a]; })[0], say = {
        lift: 'больше всего уходит на подъём веса: сделай эту часть легче или короче, уравновесь её или замедли передачу',
        pin: 'больше всего уходит на штифты с трением 2780 в шарнирах: на них тяги еле крутятся. Поставь в подвижные шарниры гладкие штифты 6562 или оси, а 2780 оставь там, где ничего не движется',
        axle: 'больше всего уходит на трение осей: убери лишние стенки, сквозь которые проходит вал',
        roll: 'больше всего уходит на то, чтобы катить модель: сделай её легче или замедли передачу',
        slope: 'больше всего уходит на то, чтобы катить модель, особенно в горку: сделай её легче или замедли передачу',
        slide: 'больше всего уходит на опору, которая скользит по полу: замени её колёсами или перенеси вес на колёса'
      }[most];
      if (T > W.work) err.push('Мотор не потянет: в самом тяжёлом положении нужно ' + Math.round(T / W.stall * 100) + '% его предельной силы, а с запасом можно не больше ' + Math.round(W.work / W.stall * 100) + '%. ' + say.charAt(0).toUpperCase() + say.slice(1) + '.');
      slip.forEach(function (q) { err.push('Ремень ' + q[0].a.id + ' — ' + q[0].b.id + ' проскользнёт: он передаёт около ' + q[2] + ' Н·мм, а нужно ' + Math.round(q[1]) + '. Поставь вместо него шестерёнки, надень рядом второй ремень или облегчи то, что он двигает.'); });
    }

    /* ---- 4. Валы: опоры и упоры ---- */
    Object.keys(body).forEach(function (rk) {
      var r = +rk; if (r === base) return;
      var ax = body[r].filter(function (P) { return P.t === 'axle' && P.inHoles.length; }); if (!ax.length) return;
      ax.forEach(function (S) {
        if (S.sx) return;
        var d = S.axis, line = ax.filter(function (T) { return Math.abs(Math.abs(dot(T.axis, d)) - 1) < 0.01 && len(cross(sub(T.p0, S.p0), d)) < 3; }); line.forEach(function (T) { T.sx = 1; });
        var bear = [], motor = false, stops = [];
        line.forEach(function (T) { T.inHoles.forEach(function (h) {
          var a = dot(sub(h.e0, S.p0), d), b = dot(sub(h.e1, S.p0), d), lo = Math.min(a, b), hi = Math.max(a, b);
          if (h.motor) { motor = true; bear.push([lo, hi]); return; }
          if (rf(h.P.i) !== r) bear.push([lo, hi]);
        }); });
        if (!bear.length) return;
        var m = 0; body[r].forEach(function (P) { m += mass(P); });
        var lo = Math.min.apply(null, bear.map(function (b) { return b[0]; })), hi = Math.max.apply(null, bear.map(function (b) { return b[1]; }));
        if (!motor && hi - lo < 30 && m > 3) { if (S.part !== '6562' && S.part !== '18651') err.push('Вал ' + S.label + ' держится только в одной стенке и будет болтаться. Нужны две опоры по разные стороны.'); }
        if (motor) return;
        /* детали на валу: могут ли они упереться в стенку с каждой стороны */
        var on = []; body[r].forEach(function (P) {
          if (P.t === 'axle' && P.part !== '87083') return;
          if (len(cross(sub(P.t === 'brick' ? [(P.bb[0] + P.bb[3]) / 2, (P.bb[1] + P.bb[4]) / 2, (P.bb[2] + P.bb[5]) / 2] : P.p, S.p0), d)) > 40) return;
          if (P.part === '87083') { var e = dot(sub(c.wp(P, 40, 0, 0), S.p0), d), s = dot(P.axis, d); on.push(s > 0 ? [e - 4, e] : [e, e + 4]); return; }
          var a = 1e9, b = -1e9; [0, 3].forEach(function (i) { [1, 4].forEach(function (j) { [2, 5].forEach(function (k) { var t = dot(sub([P.bb[i], P.bb[j], P.bb[k]], S.p0), d); a = Math.min(a, t); b = Math.max(b, t); }); }); }); on.push([a, b]);
        });
        if (S.part === '6562' || S.part === '18651') return;
        var up = 1e9, dn = 1e9; on.forEach(function (o) { bear.forEach(function (b) { if (b[0] - o[1] > -5) up = Math.min(up, Math.max(0, b[0] - o[1])); if (o[0] - b[1] > -5) dn = Math.min(dn, Math.max(0, o[0] - b[1])); }); });
        if (up > 14 || dn > 14) err.push('Вал ' + S.label + ' может выпасть в сторону ' + c.fdir(up > 14 ? d : d.map(function (z) { return -z; })) + ': поставь втулку 3713 или 32123a вплотную к стенке.');
      });
    });
    list.forEach(function (P) { delete P.sx; });

    /* ---- 5. Слабые места: узел висит на одном соединении ---- */
    Object.keys(body).forEach(function (rk) {
      var ps = body[rk]; if (ps.length < 3) return;
      var adj = {}; ps.forEach(function (P) { adj[P.i] = {}; });
      links.forEach(function (L) {
        if (rf(L.a.i) !== +rk || rf(L.b.i) !== +rk || L.motor || !(L.type === 'stud' || L.type === 'cross' || L.type === 'round' || L.type === 'tyre')) return;
        var n = L.type === 'stud' ? L.n : 9; adj[L.a.i][L.b.i] = (adj[L.a.i][L.b.i] || 0) + n; adj[L.b.i][L.a.i] = adj[L.a.i][L.b.i];
      });
      function side(from, cut) { var seen = {}, st = [from]; seen[from] = 1; while (st.length) { var q = st.pop(); for (var k in adj[q]) if (!seen[k] && !(q === from && +k === cut)) { seen[k] = 1; st.push(+k); } } return seen; }
      links.forEach(function (L) {
        if (L.type !== 'stud' || rf(L.a.i) !== +rk || adj[L.a.i][L.b.i] > 4) return;
        var s = side(L.b.i, L.a.i); if (s[L.a.i]) return;
        var A = ps.filter(function (P) { return s[P.i]; }), B = ps.filter(function (P) { return !s[P.i]; });
        function sum(X) { var m = 0, q = [0, 0, 0]; X.forEach(function (P) { var w = mass(P); m += w; for (var i = 0; i < 3; i++) q[i] += (P.bb[i] + P.bb[i + 3]) / 2 * w; }); return { m: m, c: q.map(function (v) { return v / m; }) }; }
        var a = sum(A), b = sum(B), S = a.m < b.m ? a : b, W = a.m < b.m ? A : B, n = adj[L.a.i][L.b.i], o = L.at || [0, 0, 0];
        var arm = Math.sqrt(Math.pow(S.c[0] - o[0], 2) + Math.pow(S.c[2] - o[2], 2)), force = S.m * 0.0098 * (1 + arm / (6 + 5 * n));
        if (S.m > 5 && n < 2) err.push('Слабое место: ' + W.slice(0, 3).map(function (P) { return P.label; }).join(', ') + (W.length > 3 ? ' и ещё ' + (W.length - 3) : '') + ' держится на одном шипе ' + L.a.id + ' — ' + L.b.id + '. Перекрой стык ещё одной деталью.');
        else if (force > 0.45 * n) err.push('Слабое место: ' + W.slice(0, 3).map(function (P) { return P.label; }).join(', ') + ' (' + Math.round(S.m) + ' г) держится на ' + n + ' шипах ' + L.a.id + ' — ' + L.b.id + ' и отломится. Перекрой стык ещё одной деталью.');
      });
    });
    return { errors: err, warnings: warn, info: info };
  }
  return { run: run, mass: mass };
})();

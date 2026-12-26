/* WeDo 3.0 — прочность модели в руках ребёнка.
   KIT и PHYS отвечают на вопрос «держится ли в теории»: каждая деталь на чём-то стоит, механизм крутится.
   Здесь проверяем практику: модель тянут за любую деталь, поднимают за что попало, роняют и давят сверху.

   Как считаем. Детали — жёсткие тела, соединения — пружины: шип, штифт в отверстии, ось в кресте, шар в чашке.
   Для каждой силы находим равновесие всей модели сразу, поэтому видно и рычаг (длинный хвост на двух шипах),
   и пользу перевязки (одна пластина поверх двух кирпичей). Потом сравниваем силу в каждом соединении с тем,
   сколько оно держит на самом деле (HOLD), и узнаём, при какой силе модель сломается и в каком месте.

   Откуда числа HOLD:
   — шип: около 1 Н трения на точку касания, у шипа 3–4 таких точки (Liu и др., StableLego, arXiv 2402.10711);
   — штифты и балки: ломаются не они сами, а выскакивает штифт (Lostroh, USQ, 2012): поперёк два штифта держат больше 50 Н;
   — вытянуть штифт или ось вдоль, согнуть одиночный штифт — оценка, в замерах этого нет. Опыт детей её уточняет (js/know.js).
   Файл не знает, какой это набор: свои числа набор кладёт в поле hold (js/sets/<набор>.js). */
var STRONG = (function () {
  'use strict';
  var MM = 0.4;   /* 1 LDU в миллиметрах */
  /* pull — вдоль соединения, Н; bend — изгиб, Н·мм; twist — поворот вокруг оси соединения, Н·мм */
  var HOLD = {
    stud: { pull: 3, slide: 15, twist: 12, wedge: 8 },   /* на один шип; wedge — сколько изгиба гасит сам шип: при наклоне он клинит в гнезде */
    pin: { pull: 15, bend: 100, twist: 15 },     /* штифт с трением в круглом отверстии */
    smooth: { pull: 8, bend: 80, twist: 0 },     /* гладкий штифт: на нём деталь крутится */
    axle: { pull: 4, bend: 300, twist: 250 },    /* ось в крестовом отверстии */
    ball: { pull: 5, bend: 0, twist: 0 },
    turn: { pull: 6, bend: 60, twist: 0 }
  };
  /* Что должна выдержать модель.
     hand — потянули или толкнули любую деталь за дальний конец, Н (3 Н — это 300 граммов: ребёнок задел рукой);
     trim — то же для мелкого украшения, которое при поломке отваливается одно;
     lift — подняли за любую крупную деталь: сила в весах модели, 1,5 — с рывком;
     hit — ударилась углом о стену или о стол: во сколько раз удар сильнее веса */
  var NEED = { hand: 3, trim: 1.5, lift: 1.5, hit: 2, cap: 6 };

  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function len(a) { return Math.sqrt(dot(a, a)); }
  function mm(p) { return [p[0] * MM, p[1] * MM, p[2] * MM]; }
  function mid(P) { var b = P.bb; return [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2]; }

  /* ---------- Соединения как пружины ----------
     c — середина, d — направление, pts — точки, ka/kt — жёсткость вдоль и поперёк, ra/rt — на поворот вокруг d и на изгиб */
  function joints(g) {
    var out = [];
    function put(J) { J.c = J.pts.reduce(function (s, p) { return add(s, p, 1 / J.pts.length); }, [0, 0, 0]); out.push(J); }
    g.links.forEach(function (L) {
      if (L.type === 'stud') {
        var n = L.pts.length;
        put({ a: L.a, b: L.b, kind: 'stud', n: n, d: L.d, pts: L.pts.map(mm), ka: 60, kt: 60, ra: n * 60, rt: n * 540 });
      } else if (L.type === 'tyre') put({ a: L.a, b: L.b, kind: 'tyre', n: 1, d: [1, 0, 0], pts: [mm(mid(L.b))], ka: 200, kt: 200, ra: 2e4, rt: 2e4 });
      else if (L.type === 'ball') put({ a: L.a, b: L.b, kind: 'ball', n: 1, d: [0, 1, 0], pts: [mm(add(mid(L.a), sub(mid(L.b), mid(L.a)), 0.5))], ka: 60, kt: 60, ra: 1, rt: 1 });
      else if (L.type === 'turn') put({ a: L.a, b: L.b, kind: 'turn', n: 1, d: [0, 1, 0], pts: [mm(mid(L.a))], ka: 100, kt: 100, ra: 1, rt: 5e3 });
    });
    g.list.forEach(function (S) {
      if (!S.inHoles) return;
      S.inHoles.forEach(function (h) {
        var a = dot(sub(h.e0, S.p0), S.axis), b = dot(sub(h.e1, S.p0), S.axis), lo = Math.max(Math.min(a, b), S.span[0]), hi = Math.min(Math.max(a, b), S.span[1]);
        var x = h.type === 'x', ax = S.t === 'axle', kind = ax && x ? 'axle' : S.part === '6562' ? (dot(sub(h.c, S.p0), S.axis) < 0 ? 'smooth' : 'free') : S.part === '18651' ? (dot(sub(h.c, S.p0), S.axis) < -10 ? 'pin' : 'free') : ax ? 'free' : S.part === '2780' && h.type === 'r' ? 'pin' : 'smooth';
        put({ a: S, b: h.P, kind: kind, n: 1, d: S.axis, motor: h.motor, pts: [mm(add(S.p0, S.axis, lo + 1)), mm(add(S.p0, S.axis, hi - 1))],
          ka: kind === 'free' ? 0 : 30, kt: 100, ra: kind === 'axle' ? (h.motor ? 5 : 5e3) : kind === 'pin' ? 300 : 0.5, rt: 200 });
      });
    });
    return out;
  }

  /* ---------- Решение: K u = f, матрица хранится полосой (профилем) ---------- */
  var RS = 20;   /* поворот меряем в мм на радиусе 20, чтобы числа были одного порядка */
  function system(list, J, held) {
    var N = list.length, C = list.map(function (P) { return mm(mid(P)); }), adj = list.map(function () { return []; }), i, k;
    J.forEach(function (L) { adj[L.a.i].push(L.b.i); adj[L.b.i].push(L.a.i); });
    /* порядок обхода от хаба, наоборот: так полоса узкая */
    var ord = [], seen = {}, q;
    function walk(s) { q = [s]; seen[s] = 1; while (q.length) { var v = q.shift(); ord.push(v); adj[v].sort(function (a, b) { return adj[a].length - adj[b].length; }).forEach(function (w) { if (!seen[w]) { seen[w] = 1; q.push(w); } }); } }
    walk(held); for (i = 0; i < N; i++) if (!seen[i]) walk(i);
    ord.reverse(); var at = []; ord.forEach(function (v, p) { at[v] = p * 6; });
    var M = N * 6, first = new Int32Array(M), rows = [];
    for (i = 0; i < M; i++) first[i] = Math.floor(i / 6) * 6;
    J.forEach(function (L) { var a = at[L.a.i], b = at[L.b.i], hi = Math.max(a, b), lo = Math.min(a, b); for (k = 0; k < 6; k++) first[hi + k] = Math.min(first[hi + k], lo); });
    for (i = 0; i < M; i++) rows.push(new Float64Array(i - first[i] + 1));
    function put(r, c, v) { if (c <= r) rows[r][c - first[r]] += v; }
    J.forEach(function (L) {
      var a = at[L.a.i], b = at[L.b.i], d = L.d;
      function block(r, ks, ka, B) {   /* B: 3×12 — как смещение в точке зависит от движения двух тел */
        for (var x = 0; x < 3; x++) for (var y = 0; y < 3; y++) {
          var s = (x === y ? ks : 0) + (ka - ks) * d[x] * d[y]; if (!s) continue;
          for (var m = 0; m < 12; m++) { if (!B[x][m]) continue; for (var n = 0; n < 12; n++) if (B[y][n]) put((m < 6 ? a : b) + m % 6, (n < 6 ? a : b) + n % 6, s * B[x][m] * B[y][n]); }
        }
      }
      L.B = L.pts.map(function (p) { var B = arm(sub(p, C[L.a.i]), sub(p, C[L.b.i])); block(0, L.kt, L.ka, B); return B; });
      var R = [0, 1, 2].map(function (x) { var r = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; r[3 + x] = -1 / RS; r[9 + x] = 1 / RS; return r; });
      block(0, L.rt, L.ra, R);
    });
    function arm(ra, rb) {   /* смещение точки = сдвиг + поворот × плечо; строка: −тело a, +тело b */
      function half(r, s) { return [[s, 0, 0, 0, s * r[2] / RS, -s * r[1] / RS], [0, s, 0, -s * r[2] / RS, 0, s * r[0] / RS], [0, 0, s, s * r[1] / RS, -s * r[0] / RS, 0]]; }
      var A = half(ra, -1), B = half(rb, 1); return [0, 1, 2].map(function (x) { return A[x].concat(B[x]); });
    }
    for (i = 0; i < M; i++) rows[i][i - first[i]] += 1e-3;                             /* свободно крутится и скользит — почти не сопротивляется */
    for (k = 0; k < 6; k++) rows[at[held] + k][at[held] + k - first[at[held] + k]] += 1e6;   /* хаб держат в руке */
    /* разложение Холецкого по профилю */
    for (i = 0; i < M; i++) {
      var ri = rows[i], fi = first[i];
      for (var j = fi; j <= i; j++) {
        var rj = rows[j], fj = first[j], s0 = ri[j - fi], from = Math.max(fi, fj);
        for (k = from; k < j; k++) s0 -= ri[k - fi] * rj[k - fj];
        if (j < i) ri[j - fi] = s0 / rj[j - fj]; else ri[j - fi] = Math.sqrt(Math.max(s0, 1e-9));
      }
    }
    return {
      at: at, C: C,
      solve: function (f) {
        var u = Float64Array.from(f), i, k, r, F;
        for (i = 0; i < M; i++) { r = rows[i]; F = first[i]; var s = u[i]; if (F < i) for (k = F; k < i; k++) if (u[k]) s -= r[k - F] * u[k]; u[i] = s / r[i - F]; }
        for (i = M - 1; i >= 0; i--) { r = rows[i]; F = first[i]; u[i] /= r[i - F]; if (u[i]) for (k = F; k < i; k++) u[k] -= r[k - F] * u[i]; }
        return u;
      },
      push: function (f, i, p, F) {   /* сила F в точке p на тело i */
        var a = at[i], m = cross(sub(p, C[i]), F); for (var k = 0; k < 3; k++) { f[a + k] += F[k]; f[a + 3 + k] += m[k] / RS; }
      },
      size: M
    };
  }

  /* сила и момент в соединении при движении u: [Fx, Fy, Fz, Mx, My, Mz] относительно середины */
  function inside(S, L, u) {
    var a = S.at[L.a.i], b = S.at[L.b.i], F = [0, 0, 0], M = [0, 0, 0], d = L.d;
    L.pts.forEach(function (p, q) {
      var B = L.B[q], v = [0, 1, 2].map(function (x) { var s = 0; for (var m = 0; m < 6; m++) s += B[x][m] * u[a + m] + B[x][m + 6] * u[b + m]; return s; });
      var al = dot(v, d), f = [0, 1, 2].map(function (x) { return L.kt * v[x] + (L.ka - L.kt) * al * d[x]; });
      F = add(F, f, 1); M = add(M, cross(sub(p, L.c), f), 1);
    });
    var t = [0, 1, 2].map(function (x) { return (u[b + 3 + x] - u[a + 3 + x]) / RS; }), tl = dot(t, d);
    M = add(add(M, t, L.rt), d, (L.ra - L.rt) * tl);
    return F.concat(M);
  }
  /* Насколько соединение нагружено: 1 — отрывается. Шипы отпускают по одному, начиная с дальнего от края, вокруг которого деталь отклоняется */
  function frame(L) {
    if (L.t1) return;
    var d = L.d, x = Math.abs(d[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1]; L.t1 = cross(d, x); var l = len(L.t1); L.t1 = L.t1.map(function (v) { return v / l; }); L.t2 = cross(d, L.t1);
    if (L.kind !== 'stud') return;
    L.lev = [L.t1, L.t2].map(function (t) {
      var s = L.pts.map(function (p) { return dot(sub(p, L.c), t); }), hi = Math.max.apply(null, s) + 4, lo = Math.min.apply(null, s) - 4;
      return [-1, 1].map(function (sg) {   /* сторона, которая отрывается: + или − */
        var e = sg > 0 ? lo : hi, q = 0, far = 0; s.forEach(function (v) { var r = Math.abs(v - e); q += r * r; far = Math.max(far, r); }); return { c: Math.abs(e), k: far / q };
      });
    });
    L.ring = L.pts.reduce(function (m, p) { return m + len(sub(p, L.c)); }, 0);
  }
  /* во сколько раз можно увеличить силу F, пока соединение не разойдётся; второе число — пока деталь не провернётся */
  function reserve(L, F, H) {
    var d = L.d, f = [F[0], F[1], F[2]], m = [F[3], F[4], F[5]], N = dot(f, d), T = Math.abs(dot(m, d)), V = len(add(f, d, -N)), h = H[L.kind], big = 1e9, r = big;
    function lim(cap, v) { return v > 1e-9 ? cap / v : big; }
    if (!h) return [big, big];
    frame(L);
    var bend = Math.sqrt(Math.max(0, dot(m, m) - T * T));
    if (L.kind === 'stud') {
      var A = N > 0 ? -N / L.n : 0, B = 0;
      /* момент вокруг t2 отрывает край вдоль t1 и наоборот */
      [L.t1, L.t2].forEach(function (t, i) {
        var M = -dot(cross(d, t), m), s = L.lev[i][M > 0 ? 1 : 0], x = (Math.abs(M) + N * s.c) * s.k; if (x <= 0) return;
        A += x; if (bend > 1e-9) B += Math.abs(M) * s.k * h.wedge * L.n / bend;
      });
      r = Math.min(lim(h.pull * L.n, N), A > 1e-9 ? Math.max((h.pull + B) / A, lim(h.wedge * L.n, bend)) : big, lim(h.slide * L.n, V));
      if (L.n > 1) return [Math.min(r, lim(L.ring * h.slide, T)), big];
      return [r, lim(h.twist, T)];
    }
    var u = Math.abs(N) / h.pull + (h.bend ? bend / h.bend : 0);
    if (L.kind === 'axle' && !L.motor) u = Math.max(u, T / h.twist);
    return [Math.min(lim(1, u), lim(60, V)), h.twist && L.kind === 'pin' ? lim(h.twist, T) : big];
  }

  /* ---------- Испытания ---------- */
  /* числа для расчёта: общие, поверх них — из набора, и поправка на то, что уже ломалось у ребёнка */
  function limits() {
    var h = {}, own = SETS.cur.hold || {};
    Object.keys(HOLD).forEach(function (k) { h[k] = {}; Object.keys(HOLD[k]).forEach(function (q) { h[k][q] = own[k] && own[k][q] != null ? own[k][q] : HOLD[k][q]; }); });
    return typeof KNOW !== 'undefined' ? KNOW.hold(h) : h;
  }
  /* слабое место словами: чем держится, при какой силе отвалится и что вместе с ним. name(деталь) — как её назвать */
  function shy(n, a, b, c) { var d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c); }
  function how(L) { return L.kind === 'stud' ? 'на ' + shy(L.n, 'шипе', 'шипах', 'шипах') : { pin: 'на штифте', smooth: 'на гладком штифте', axle: 'на оси', ball: 'на шаре', turn: 'на поворотном круге' }[L.kind] || ''; }
  function say(S, name, weight, whom) {   /* whom — то же имя в винительном падеже: «за балку» */
    var off = S.off || [], a = off.indexOf(S.L.a) >= 0 ? S.L.a : S.L.b, b = a === S.L.a ? S.L.b : S.L.a, g = Math.round(S.force * (S.test === 'hand' ? 1 : weight) * 102 / 10) * 10;
    whom = whom || name;
    return name(a) + ' держится за ' + whom(b) + ' ' + how(S.L) + ': ' + (S.test === 'hand' ? 'отойдёт, если потянуть ' + (S.by.P === a ? 'за край' : 'за ' + whom(S.by.P)) + ' с силой ' + g + ' г' : S.test === 'lift' ? 'отойдёт, если поднять модель за ' + whom(S.by.P) : 'отойдёт, если модель упадёт на ' + whom(S.by.P)) +
      (off.length > 1 ? ', и отвалится ' + shy(off.length, 'деталь', 'детали', 'деталей') : '') + '.';
  }
  function run(res, opts) {
    opts = opts || {};
    var g = res.graph; if (!g || !g.list.length) return null;
    var list = g.list, J = joints(g), hub = list.filter(function (P) { return SETS.is(P.part, 'hub'); })[0] || list[0], H = opts.hold || limits(), need = opts.need || NEED;
    var until = Date.now() + (opts.time || 6000), body = g.body || list.map(function () { return 0; }), W = 0, G = [0, 0, 0], wheel = {}, touch = {};
    J.forEach(function (L, q) { L.q = q; });
    list.forEach(function (P) { var m = PHYS.mass(P) * 0.0098; W += m; G = add(G, mm(mid(P)), m); });
    G = G.map(function (v) { return v / W; });
    g.links.forEach(function (L) { if (L.type === 'tyre') { wheel[L.a.i] = 1; wheel[L.b.i] = 1; } });
    J.forEach(function (L) { (touch[L.a.i] = touch[L.a.i] || []).push(L.c); (touch[L.b.i] = touch[L.b.i] || []).push(L.c); });

    /* модель, у которой соединения gone уже разошлись. Одни и те же места ломаются от разных сил, поэтому решения запоминаем */
    var states = {}, count = 0;
    function state(gone) {
      var key = gone.slice().sort(function (a, b) { return a - b; }).join(), T = states[key]; if (T) return T;
      var Js = J.filter(function (L) { return gone.indexOf(L.q) < 0; }), S = system(list, Js, hub.i), use = Js.filter(function (L) { return L.kind !== 'tyre' && L.kind !== 'free'; });
      count++;
      T = states[key] = { unit: {}, B: Js.map(function (L) { return L.B; }) };
      T.flow = function (f) { var u = S.solve(f); return use.map(function (L) { return inside(S, L, u); }); };
      T.use = use; T.S = S;
      var B = use.map(function (L) { return L.B; }), flow0 = T.flow; T.flow = function (f) { use.forEach(function (L, q) { L.B = B[q]; }); return flow0(f); };
      T.heavy = [0, 1, 2].map(function (k) { var f = new Float64Array(S.size); list.forEach(function (P) { var F = [0, 0, 0]; F[k] = PHYS.mass(P) * 0.0098; S.push(f, P.i, mm(mid(P)), F); }); return T.flow(f); });
      T.at = function (P, p) { return T.unit[P.i] || (T.unit[P.i] = [0, 1, 2].map(function (k) { var f = new Float64Array(S.size), F = [0, 0, 0]; F[k] = 1; S.push(f, P.i, p, F); return T.flow(f); })); };
      return T;
    }
    function worst(T, mix) {   /* mix: [[силы по соединениям, множитель]…] → соединение, которое разойдётся первым */
      var low = 1e8, who = null;
      T.use.forEach(function (L, q) {
        var F = [0, 0, 0, 0, 0, 0]; mix.forEach(function (m) { if (m[1]) for (var k = 0; k < 6; k++) F[k] += m[0][q][k] * m[1]; });
        var r = reserve(L, F, H)[0]; if (r < low) { low = r; who = L; }
      });
      return { force: low, L: who };
    }
    /* часть модели, которая отделилась: всё, что без разошедшихся соединений уже не связано с хабом */
    function parted(gone, a, b) {
      var k = body[a.i], same = body[b.i] === k, up = list.map(function (P, i) { return i; });
      function f(i) { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }
      J.forEach(function (L) { if (gone.indexOf(L.q) < 0 && L.kind !== 'free' && (!same || body[L.a.i] === k && body[L.b.i] === k)) up[f(L.a.i)] = f(L.b.i); });
      if (same && f(a.i) === f(b.i)) return null;   /* держится через соседей: нагрузка перейдёт на них */
      var A = [], B = []; list.forEach(function (P) { if (f(P.i) === f(a.i)) A.push(P); else if (f(P.i) === f(b.i)) B.push(P); });
      return A.indexOf(hub) >= 0 || (B.indexOf(hub) < 0 && A.length > B.length) ? B : A;
    }
    /* Тянем всё сильнее, пока что-то не отвалится. Если первое соединение разошлось, а деталь держат другие, считаем дальше без него */
    function pull(P, p, mix, enough) {
      var gone = [], best = 0, last = null;
      for (var n = 0; n < 7; n++) {
        var T = state(gone), w = worst(T, mix(T, T.at(P, p))), force = w.force;
        if (!w.L) return { force: Math.max(best, 1e6), L: last, off: [] };
        if (force > best) { best = force; last = w.L; }
        if (best >= enough) return { force: best, L: last, off: null };
        gone = gone.concat(w.L.q);
        var off = parted(gone, w.L.a, w.L.b); if (off) return { force: best, L: last, off: off };
        if (Date.now() > until && n > 0) { cut = true; break; }
      }
      return { force: best, L: last, off: null };
    }

    var out = [], cut = false;
    list.forEach(function (P) {
      if (P === hub || wheel[P.i] || !(P.t === 'brick' || P.t === 'beam' || P.t === 'rack') || (opts.only && !opts.only(P))) return;
      var b = P.bb, c = mid(P), o = (touch[P.i] || []).reduce(function (s, q) { return add(s, q, 1 / touch[P.i].length); }, [0, 0, 0]), p = mm(c), k;
      if (!touch[P.i]) return;
      /* берутся за дальний от крепления конец */
      for (k = 0; k < 3; k++) { var lo = b[k] * MM, hi = b[k + 3] * MM; if (hi - lo > 12) p[k] = Math.abs(hi - o[k]) > Math.abs(lo - o[k]) + 1 ? hi - 4 : Math.abs(lo - o[k]) > Math.abs(hi - o[k]) + 1 ? lo + 4 : p[k]; }
      var r = { P: P, size: Math.max(b[3] - b[0], b[5] - b[2], b[4] - b[1]) / 20, hand: 1e6 };
      [0, 1, 2].forEach(function (k) { [-1, 1].forEach(function (s) {
        var h = pull(P, p, function (T, U) { return [[U[k], s]]; }, Math.min(r.hand, need.cap || 12));
        if (h.force < r.hand) { r.hand = h.force; r.at = h.L; r.off = h.off; r.dir = [0, 0, 0]; r.dir[k] = s; }
      }); });
      /* подняли или уронили: сила проходит через центр тяжести, вес всех деталей тянет в другую сторону */
      var v = sub(G, p), l = len(v); if (l > 1) {
        v = v.map(function (x) { return x / l; });
        var mix = function (s) { return function (T, U) { return [0, 1, 2].map(function (k) { return [T.heavy[k], s * v[k]]; }).concat([0, 1, 2].map(function (k) { return [U[k], -s * v[k] * W]; })); }; };
        var a = pull(P, p, mix(1), 20), d = pull(P, p, mix(-1), 40);
        r.lift = a.force; r.liftAt = a.L; r.liftOff = a.off; r.drop = d.force; r.dropAt = d.L; r.dropOff = d.off;
      }
      out.push(r);
    });
    return { parts: out, weight: W, joints: J, hub: hub, states: count, cut: cut };   /* cut — не хватило времени: балл занижен, а не завышен */
  }

  /* ---------- Приговор ----------
     Каждой детали — своя норма. Мелкое украшение может держаться слабее, но всё, что при поломке уносит с собой
     несколько деталей, должно выдержать руку. Возвращает общий балл 0…100 и слабые места, самые слабые первыми. */
  function check(res, opts) {
    opts = opts || {}; var need = opts.need || NEED, R = run(res, opts); if (!R) return null;
    var spots = {}, sum = 0;
    R.parts.forEach(function (r) {
      var few = r.off && r.off.length < 3 && r.off.reduce(function (s, P) { return s + PHYS.mass(P); }, 0) < 5, big = r.size >= 2.9, tests = [['hand', r.hand, few ? need.trim : need.hand, r.at, r.off]];
      if (big && !few && r.lift != null) tests.push(['lift', r.lift, need.lift, r.liftAt, r.liftOff], ['hit', r.drop, need.hit, r.dropAt, r.dropOff]);
      r.score = 1;
      tests.forEach(function (t) {
        var v = Math.min(1, t[1] / t[2]); if (v >= 1 || !t[3]) return;
        r.score = Math.min(r.score, v);
        var k = t[3].q, S = spots[k]; if (!S) S = spots[k] = { L: t[3], v: 9, parts: [], off: null };
        if (S.parts.indexOf(r.P) < 0) S.parts.push(r.P);
        if (v < S.v) { S.v = v; S.test = t[0]; S.force = t[1]; S.need = t[2]; S.by = r; S.off = t[4]; }
      });
      sum += r.score;
    });
    var weak = Object.keys(spots).map(function (k) { return spots[k]; }).sort(function (a, b) { return a.v - b.v; });
    return { score: R.parts.length ? Math.round(100 * sum / R.parts.length) : 100, low: weak.length ? weak[0].v : 1, weak: weak, run: R, ok: !weak.length };
  }

  return { run: run, check: check, say: say, how: how, HOLD: HOLD, NEED: NEED, limits: limits, joints: joints };
})();

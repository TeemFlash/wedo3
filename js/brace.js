/* WeDo 3.0 — чем укрепить слабое место.
   STRONG находит соединение, которое разойдётся первым. Здесь перебираем детали, оставшиеся в наборе, и места, где
   они свяжут отвалившуюся часть с остальной моделью: пластина или балка поверх стыка, под ним или вместо короткой детали.
   Каждый вариант проверяем так же, как всю модель: ничего не задевает, механизм крутится, а слабое место стало крепче. */
var BRACE = (function () {
  'use strict';
  /* чем связывают: пластины, балки, кирпичи. Порядок не важен, важно, чтобы деталь была простой коробкой с шипами по всему верху */
  var TIES = ['3023', '3710', '3666', '60479', '3709b', '32001', '3738', '4282', '3700', '3701', '3702', '3895', '3703', '4162', '3004', '3010', '3003', '3001'];
  var SHAPES = {};

  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function key(p) { return Math.round(p[0]) + ',' + Math.round(p[1]) + ',' + Math.round(p[2]); }
  function mul(R, v) { return [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]]; }
  function cells(g) {   /* гнёзда снизу: середины клеток в площади опоры */
    var f = g.foot || [g.b[0], g.b[2], g.b[3], g.b[5]], y = g.bot != null ? g.bot : g.b[4], out = [];
    for (var x = f[0] + 10; x < f[2]; x += 20) for (var z = f[1] + 10; z < f[3]; z += 20) out.push([x, y, z]);
    return out;
  }
  /* деталь, стоящая углом в (0, 0) на высоте 0: где у неё шипы, гнёзда и коробка */
  function shape(part, rot) {
    var k = part + rot; if (SHAPES[k]) return SHAPES[k];
    var q = LIB.fromGrid({ parts: [{ id: 'q', part: part, color: 0, x: 0, z: 0, h: 0, rot: rot }] }).parts[0], R = KIT.parseRot(rot), g = KIT.G[part];
    function w(p) { return add(mul(R, p), q.pos); }
    var a = w([g.b[0], g.b[1], g.b[2]]), b = w([g.b[3], g.b[4], g.b[5]]);
    return (SHAPES[k] = { part: part, rot: rot, studs: g.s.map(w), cells: cells(g).map(w), box: [0, 1, 2].map(function (i) { return Math.min(a[i], b[i]); }).concat([0, 1, 2].map(function (i) { return Math.max(a[i], b[i]); })) });
  }
  function stock(model) {
    var left = {}, out = {}; Object.keys(KIT.SET).forEach(function (k) { left[k] = KIT.SET[k]; });
    model.parts.forEach(function (q) { left[q.part + ':' + q.color]--; });
    Object.keys(left).forEach(function (k) { if (left[k] > 0) { var p = k.split(':'); (out[p[0]] = out[p[0]] || []).push([+p[1], left[k]]); } });
    return out;
  }
  function near(part, color, have) {   /* цвет: такой же, как у соседа, а если такого нет — какой остался */
    var c = have[part]; if (!c) return null; var same = c.filter(function (x) { return x[0] === color; })[0]; return (same || c[0])[0];
  }

  /* Варианты для слабого места S (из STRONG.check). Возвращает [{ add: [детали в сетке], remove: [id], gain, low }] — лучшие первыми */
  function ideas(model, res, S, opts) {
    opts = opts || {}; var g = res.graph, list = g.list, off = {}, until = Date.now() + (opts.time || 5000);
    (S.off && S.off.length ? S.off : [S.L.b]).forEach(function (P) { off[P.i] = 1; });
    var BB = null; list.forEach(function (P) { BB = BB ? BB.map(function (v, i) { return i < 3 ? Math.min(v, P.bb[i]) : Math.max(v, P.bb[i]); }) : P.bb.slice(); });
    var boxes = []; list.forEach(function (P) { P.boxes.forEach(function (b) { boxes.push([b, P.i]); }); });
    var c = S.L.c.map(function (v) { return v / 0.4; }), REACH = opts.reach || 170, have = stock(model);
    function busy(p, skip) { return boxes.some(function (b) { return b[1] !== skip && p[0] > b[0][0] && p[0] < b[0][3] && p[1] > b[0][1] && p[1] < b[0][4] && p[2] > b[0][2] && p[2] < b[0][5]; }); }
    function sockets(gone) {   /* свободные шипы и гнёзда рядом со слабым местом, без детали gone */
      var U = {}, D = {}, A = [];
      list.forEach(function (P) {
        if (P.i === gone || (P.t !== 'brick' && P.t !== 'rack') || Math.abs(P.R[4] - 1) > 0.01) return;
        function put(M, p, dy, up) {
          var w = add(mul(P.R, p), P.p), v; if (Math.abs(w[0] - c[0]) > REACH || Math.abs(w[2] - c[2]) > REACH || Math.abs(w[1] - c[1]) > REACH) return;
          v = [w[0], w[1] + dy, w[2]]; if (boxes.some(function (b) { return b[1] !== gone && b[1] !== P.i && v[0] > b[0][0] && v[0] < b[0][3] && v[1] > b[0][1] && v[1] < b[0][4] && v[2] > b[0][2] && v[2] < b[0][5]; })) return;
          M[key(w)] = P.i; A.push([w, up, off[P.i] ? 1 : 0]);
        }
        P.g.s.forEach(function (s) { if (Math.abs(s[1] - P.g.b[1]) < 6 || P.g.boxes) put(U, s, -3, true); });
        if (!/^(2654a|18746)$/.test(P.part)) cells(P.g).forEach(function (q) { put(D, q, 3, false); });
      });
      return { U: U, D: D, A: A };
    }
    function hits(b, gone) { return boxes.some(function (q) { var o = q[0]; return q[1] !== gone && b[0] < o[3] - 1 && o[0] < b[3] - 1 && b[1] < o[4] - 1 && o[1] < b[4] - 1 && b[2] < o[5] - 1 && o[2] < b[5] - 1; }); }

    var found = [];
    function seek(K, gone, parts, must) {
      var seen = {};
      parts.forEach(function (part) { ['I', 'Y90'].forEach(function (rot) {
        var s = shape(part, rot);
        K.A.forEach(function (a) {
          if (!a[2] && gone == null) return;   /* без замены новая деталь обязана держаться за отпавшую часть */
          (a[1] ? s.cells : s.studs).forEach(function (q) {
            var d = [a[0][0] - q[0], a[0][1] - q[1], a[0][2] - q[2]], k = part + rot + key(d); if (seen[k]) return; seen[k] = 1;
            if (Math.abs(d[0] / 20 - Math.round(d[0] / 20)) > 0.02 || Math.abs(d[2] / 20 - Math.round(d[2] / 20)) > 0.02) return;
            var n = [0, 0], who = {};
            s.cells.forEach(function (p) { var i = K.U[key(add(p, d))]; if (i != null) { n[off[i] ? 1 : 0]++; who[i] = 1; } });
            s.studs.forEach(function (p) { var i = K.D[key(add(p, d))]; if (i != null) { n[off[i] ? 1 : 0]++; who[i] = 1; } });
            if (!n[0] || !n[1]) return;
            var b = [s.box[0] + d[0], s.box[1] + d[1], s.box[2] + d[2], s.box[3] + d[0], s.box[4] + d[1], s.box[5] + d[2]];
            var full = !must || b[0] <= must[0] + 1 && b[2] <= must[2] + 1 && b[3] >= must[3] - 1 && b[5] >= must[5] - 1;
            if (must && Math.abs(b[1] - must[1]) > 1 || hits(b, gone)) return;
            var v = (b[3] - b[0]) * (b[5] - b[2]) / 400, out = [0, 1, 2].reduce(function (n, i) { return n + (Math.max(0, BB[i] - b[i]) + Math.max(0, b[i + 3] - BB[i + 3])) / 20; }, 0);
            if (out > 3) return;   /* не торчит из модели */
            found.push({ part: part, rot: rot, d: d, n: n, gone: gone, rank: Math.min(n[0], 4) * Math.min(n[1], 4) - v * 0.15 - out - (gone == null ? 1.5 : full ? 0 : 1) });
          });
        });
      }); });
    }
    seek(sockets(null), null, TIES.filter(function (p) { return have[p]; }));
    /* вместо пластины или балки — другая такой же толщины, длиннее или сдвинутая: деталей не прибавится */
    if (!opts.noswap) list.forEach(function (P) {
      if (TIES.indexOf(P.part) < 0 || Math.abs(P.R[4] - 1) > 0.01 || (P.g.h || []).length && res.graph.links.some(function (L) { return (L.a === P || L.b === P) && L.type !== 'stud'; })) return;
      if (P !== S.L.a && P !== S.L.b && !g.links.some(function (L) { return L.type === 'stud' && (L.a === P && (L.b === S.L.a || L.b === S.L.b) || L.b === P && (L.a === S.L.a || L.a === S.L.b)); })) return;
      var h = P.g.b[4] - P.g.b[1], area = (P.bb[3] - P.bb[0]) * (P.bb[5] - P.bb[2]);
      seek(sockets(P.i), P.i, TIES.filter(function (p) { var b = KIT.G[p].b; return p !== '4162' && (have[p] || p === P.part) && Math.abs(b[4] - b[1] - h) < 1 && (b[3] - b[0]) * (b[5] - b[2]) > area - 100; }), P.bb);
    });
    found.sort(function (a, b) { return b.rank - a.rank; });

    /* лучшие по числу шипов проверяем по-настоящему */
    var out = [], kinds = {}, only = {}; S.parts.slice(0, 10).forEach(function (P) { only[P.id] = 1; }); only[S.by.P.id] = 1;
    function test(m, few) { var r = KIT.validate(m, { steps: false, fast: true }); if (r.errors.length) return null; var c = STRONG.check(r, { only: few ? function (P) { return only[P.id]; } : null, time: 1500 }); return c; }
    found.some(function (f) {
      var kd = f.part + f.rot + f.gone + Math.round(f.d[1]); kinds[kd] = (kinds[kd] || 0) + 1; if (kinds[kd] > 4) return false;
      if (out.length >= (opts.tries || 40) || Date.now() > until) return true;
      var old = f.gone == null ? null : list[f.gone], col = old && old.part === f.part ? old.color : near(f.part, old ? old.color : S.L.b.color, have);
      var q = { id: opts.id || 'x' + (model.parts.length + 1), part: f.part, color: col, x: Math.round(f.d[0] / 20), z: Math.round(f.d[2] / 20), h: Math.round(-f.d[1]) / 8, rot: f.rot };
      var two = opts.mirror === false || old ? null : LIB.mirror(q); if (two && Math.abs(two.x - q.x) < 0.01) two = null;
      function make(adds) { var m = {}; for (var k in model) m[k] = model[k]; m.parts = model.parts.filter(function (p) { return !old || p.id !== old.id; }).concat(LIB.fromGrid({ parts: adds }).parts); return m; }
      var one = make([q]), c1 = test(one, true); if (!c1) return false;
      out.push({ add: [q], remove: old ? [old.id] : [], low: c1.low, score: c1.score, model: one, two: two, rank: f.rank });
      return false;
    });
    out = out.filter(function (o) { return o.low > S.v * 1.12 + 0.02; });
    out.sort(function (a, b) { return Math.min(b.low, 1) - Math.min(a.low, 1) || b.score - a.score || b.rank - a.rank; });
    return out;
  }
  return { ideas: ideas, stock: stock };
})();

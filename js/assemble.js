/* WeDo 3.0 — порядок сборки. Деталям не нужны шаги: сайт мысленно РАЗБИРАЕТ готовую модель по одной детали
   (снимает только то, что можно вынуть по прямой, и так, чтобы остальное не развалилось), а потом читает это задом наперёд.
   Узел (part.unit) собирается отдельно и ставится на модель целиком. */
var ASM = (function () {
  'use strict';
  var SOLID = { stud: 1, round: 1, cross: 1, tyre: 1, ball: 1, turn: 1 };
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  /* res — результат KIT.validate без ошибок. Возвращает { steps, forced: [id…] } — forced нельзя вставить по прямой */
  function steps(model, res) {
    var gr = res.graph, by = gr.byId, T = KIT.pather(gr), order = {}, unit = {}, near = {};
    model.parts.forEach(function (q, i) { order[q.id] = i; near[q.id] = {}; });
    gr.links.forEach(function (L) { if (!SOLID[L.type]) return; near[L.a.id][L.b.id] = 1; near[L.b.id][L.a.id] = 1; });
    var ids = model.parts.map(function (q) { return q.id; });
    function groups(list) {   /* связные куски */
      var set = {}, out = []; list.forEach(function (id) { set[id] = 1; });
      list.forEach(function (id) {
        if (!set[id]) return; var st = [id], g = []; delete set[id];
        while (st.length) { var a = st.pop(); g.push(a); for (var b in near[a]) if (set[b]) { delete set[b]; st.push(b); } }
        out.push(g);
      });
      return out;
    }
    /* узел — связный кусок хотя бы из трёх деталей; что в него не попало, собираем на самой модели */
    var units = {};
    model.parts.forEach(function (q) { if (q.unit) (units[q.unit] = units[q.unit] || []).push(q.id); });
    Object.keys(units).forEach(function (u) {
      var g = groups(units[u]).sort(function (a, b) { return b.length - a.length; })[0];
      if (g.length < 3 || g.length > ids.length * 0.6) { delete units[u]; return; }
      g.sort(function (a, b) { return order[a] - order[b]; }); units[u] = g;
    });

    var forced = [];
    /* items: [[id…], …] → в каком порядке ставить; name — для узлов внутри */
    function sequence(items) {
      var left = items.slice(), out = [], seed = left[0];
      function rest(skip) { return [].concat.apply([], left.filter(function (it) { return skip.indexOf(it) < 0; })); }
      function map(list) { var m = {}; list.forEach(function (id) { m[id] = 1; }); return m; }
      function path(it, pm) {
        if (it.length === 1) { var m = T.move([by[it[0]]], pm); return !!m; }
        return T.moves(it, pm).length > 0 || T.float(it, pm).length > 0;
      }
      while (left.length > 1) {
        var found = null, i, it, r;
        for (i = left.length - 1; i > 0 && !found; i--) {
          it = left[i]; r = rest([it]);
          if (groups(r).length > 1) continue;
          if (path(it, map(r))) found = [it];
        }
        /* ось, на которой ещё что-то сидит: снимаем вместе — так её и вставляют */
        for (i = left.length - 1; i > 0 && !found; i--) {
          it = left[i]; if (it.length > 1 || by[it[0]].t !== 'axle' && by[it[0]].t !== 'pin') continue;
          var g = groups(rest([it])).filter(function (c) { return c.indexOf(seed[0]) < 0; }), off = [].concat.apply([], g);
          var with_ = left.filter(function (x) { return off.indexOf(x[0]) >= 0; }), whole = with_.filter(function (x) { return x.unit; });
          /* на оси висит целый узел (кузов, крышка): его приставляют рукой, а ось с втулками вставляют сквозь него */
          if (whole.length === 1 && path(whole[0], map(rest([it].concat(with_))))) with_.splice(with_.indexOf(whole[0]), 1); else whole = [];
          if ((!with_.length && !whole.length) || with_.length > 4 || with_.some(function (x) { return x.length > 1 || ({ brick: 1 })[by[x[0]].t] && by[x[0]].boxes.length > 3; })) continue;
          var base = map(rest([it].concat(with_)));
          if (T.move([by[it[0]]], base)) found = [it].concat(with_);
        }
        if (!found) {   /* прямого пути нет ни у чего: берём последнюю деталь, без которой остальное не развалится */
          for (i = left.length - 1; i > 0 && !found; i--) if (groups(rest([left[i]])).length === 1) found = [left[i]];
          if (!found) found = [left[left.length - 1]];
          forced = forced.concat(found[0]);
        }
        left = left.filter(function (x) { return found.indexOf(x) < 0; });
        out.unshift(found);
      }
      out.unshift([seed]);
      return out;
    }

    /* два одинаковых соседа — один шаг, диск с шиной — тоже */
    function pack(seq) {
      var out = [], cur = null;
      function kind(id) { return by[id].part + ':' + by[id].color; }
      function touch(a, b) { return a.some(function (x) { return b.some(function (y) { return near[x][y]; }); }); }
      seq.forEach(function (f) {
        var list = [].concat.apply([], f), one = list.length === 1 && f.length === 1, id = list[0];
        if (f.length === 1 && f[0].unit) { out.push({ attach: f[0].unit, parts: [] }); cur = null; return; }
        if (cur && one && cur.parts.length < 2) {
          var p = cur.parts[0], tyre = by[id].t === 'tyre' && by[p].t === 'rim' && near[id][p], small = by[p].t !== 'brick' && by[id].t !== 'brick' && near[id][p] && by[p].t === 'axle';
          if (cur.parts.length === 1 && (tyre || small || kind(p) === kind(id) && !touch([p], [id]))) { cur.parts.push(id); return; }
        }
        cur = { parts: list.slice(0, 4) }; out.push(cur);
        if (list.length > 4) { cur = { parts: list.slice(4) }; out.push(cur); }
      });
      return out;
    }

    /* одинаковые детали, до которых несколько шагов, ставим вместе, если вторая уже встаёт на место */
    function pairs(list) {
      var maps = {}, i, j, k;
      for (i = 0; i < list.length; i++) {
        var s = list[i], key = s.sub || '', map = maps[key] = maps[key] || {}, before = Object.keys(map);
        if (s.attach) { units[s.attach].forEach(function (id) { map[id] = 1; }); continue; }
        if (s.parts.length === 1) {
          var a = by[s.parts[0]];
          for (j = i + 1; j < Math.min(list.length, i + 6); j++) {
            var q = list[j]; if ((q.sub || '') !== key || q.attach) break; if (q.parts.length !== 1) continue;
            var b = by[q.parts[0]]; if (b.part !== a.part || b.color !== a.color || near[a.id][b.id]) continue;
            var now = {}; before.forEach(function (id) { now[id] = 1; });
            if (before.length ? !T.move([b], now) : a.t !== 'brick' || Math.abs(a.bb[4] - b.bb[4]) > 1) continue;
            now[a.id] = now[b.id] = 1;
            var fine = true; for (k = i + 1; k < j && fine; k++) { fine = T.moves(list[k].parts, now).length > 0; list[k].parts.forEach(function (id) { now[id] = 1; }); }
            if (fine) { s.parts.push(b.id); list.splice(j, 1); break; }
          }
        }
        s.parts.forEach(function (id) { map[id] = 1; });
      }
    }

    var inUnit = {}, result = [];
    Object.keys(units).forEach(function (u) { units[u].forEach(function (id) { inUnit[id] = u; }); });
    var put = {}, items = [];
    ids.forEach(function (id) { var u = inUnit[id]; if (!u) { items.push([id]); return; } if (!put[u]) { put[u] = units[u].slice(); put[u].unit = u; items.push(put[u]); } });
    /* начинать надо с детали, а не с узла, и чтобы всё остальное с ней было связано */
    var first = items.filter(function (it) { return !it.unit; })[0]; if (first) { items.splice(items.indexOf(first), 1); items.unshift(first); }
    pack(sequence(items)).forEach(function (s) {
      if (!s.attach) { result.push(s); return; }
      pack(sequence(units[s.attach].map(function (id) { return [id]; }))).forEach(function (q) { q.sub = s.attach; result.push(q); });
      result.push(s);
    });

    pairs(result);
    looks(model, res, T, result);
    result.forEach(function (s) { s.text = ''; });
    return { steps: result, forced: forced };
  }

  /* какая доля детали видна глазу в направлении e, если вокруг стоят коробки boxes */
  function open(P, e, boxes) {
    var seen = 0, all = 0;
    (P.boxes || []).forEach(function (b) {
      for (var k = 0; k < 3; k++) {
        if (Math.abs(e[k]) < 0.05) continue;
        var a = (k + 1) % 3, c = (k + 2) % 3, area = (b[a + 3] - b[a]) * (b[c + 3] - b[c]) * Math.abs(e[k]) / 9;
        for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
          var p = []; p[k] = e[k] > 0 ? b[k + 3] + 0.5 : b[k] - 0.5; p[a] = b[a] + (b[a + 3] - b[a]) * (i + 0.5) / 3; p[c] = b[c] + (b[c + 3] - b[c]) * (j + 0.5) / 3;
          all += area; if (!boxes.some(function (q) { return hit(p, e, q); })) seen += area;
        }
      }
    });
    return all ? seen / all : 0;
  }
  function hit(p, e, b) {
    var lo = 0.5, hi = 1e9;
    for (var k = 0; k < 3; k++) {
      if (Math.abs(e[k]) < 1e-6) { if (p[k] <= b[k] || p[k] >= b[k + 3]) return false; continue; }
      var s = (b[k] - p[k]) / e[k], t = (b[k + 3] - p[k]) / e[k]; if (s > t) { var z = s; s = t; t = z; }
      lo = Math.max(lo, s); hi = Math.min(hi, t); if (hi - lo < 1) return false;
    }
    return true;
  }

  /* ---------- С какой стороны показывать шаг ----------
     Пускаем лучи от новой детали к глазу и считаем, какая её часть видна. Взгляд меняем, только если иначе не видно. */
  function looks(model, res, T, list) {
    var by = res.graph.byId, home = model.look, L = [home, { lat: home.lat, lon: 360 - home.lon }, { lat: home.lat, lon: 180 - home.lon }, { lat: home.lat, lon: 180 + home.lon }, { lat: -24, lon: home.lon }, { lat: -24, lon: 360 - home.lon }];
    var eyes = L.map(KIT.toEye), done = {}, now = 0;
    list.forEach(function (s) {
      var key = s.sub || '', map = done[key] = done[key] || {}, ids = s.attach ? Object.keys(done[s.attach] || {}) : s.parts;
      if (!Object.keys(map).length) { if (s.sub) now = 0; ids.forEach(function (id) { map[id] = 1; }); return; }
      var boxes = [].concat.apply([], Object.keys(map).map(function (id) { return by[id].boxes || []; })), news = ids.map(function (id) { return by[id]; });
      T.eye(eyes[now]);
      var mv = T.moves(ids, map), vis = [], way = [], sc = eyes.map(function (e, i) {
        var v = 0; news.forEach(function (P) { v += open(P, e, boxes) / news.length; });
        var from = mv.length ? mv.reduce(function (a, m) { return a + dot(m.d, e); }, 0) / mv.length : 0;
        vis[i] = v; way[i] = from;
        return v + 0.35 * Math.min(from, 0.3) + (i === 0 ? 0.12 : 0) + (i === now ? 0.15 : 0) - (i > 3 ? 0.1 : 0);
      });
      /* с нынешней стороны видно — не вертим модель зря; домой возвращаемся, как только видно и оттуда */
      var best = vis[0] >= 0.3 && way[0] > -0.75 ? 0 : now && vis[now] >= 0.25 && way[now] > -0.75 ? now : sc.indexOf(Math.max.apply(null, sc)); now = best;
      if (best) s.look = L[best];
      ids.forEach(function (id) { map[id] = 1; });
    });
  }
  /* доля детали, которую видно на готовой модели */
  function shown(res, id, look, stand) {
    var by = res.graph.byId, e = KIT.toEye(look), boxes = [];
    if (stand) e = [-e[0], e[2], e[1]];   /* поза «стоя» сама себе обратная */
    res.graph.list.forEach(function (P) { if (P.id !== id) boxes = boxes.concat(P.boxes); });
    return open(by[id], e, boxes);
  }
  return { steps: steps, shown: shown };
})();

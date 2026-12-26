/* WeDo 3.0 — книжка-инструкция: из модели рисует страницы (обложка, детали, шаги, финал),
   хранит настройки и «Мои инструкции». Общая часть для генератора и раздела «Инструкции». */
var BOOK = (function () {
  'use strict';
  var PW = 1754, PH = 1240;           /* страница A4 альбомная, 150 точек на дюйм */
  var INK = '#1c2738', INK2 = '#51607a', BLUE = '#2f6fde';
  var FONT = '"Nunito", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';

  /* ---------- Настройки ---------- */
  var SKEY = 'wedo3.settings';
  var DEF = { ghost: false, quality: 'normal', author: '' };
  function settings() {
    var o = {}, d = {};
    try { d = JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { d = {}; }
    Object.keys(DEF).forEach(function (k) { o[k] = d[k] != null ? d[k] : DEF[k]; });
    return o;
  }
  function saveSettings(o) { try { localStorage.setItem(SKEY, JSON.stringify(o)); } catch (e) { /* нет места */ } }

  /* ---------- Мои инструкции ---------- */
  var MKEY = 'wedo3.instructions';
  function mine() {
    var list;
    try { list = JSON.parse(localStorage.getItem(MKEY)) || []; } catch (e) { list = []; }
    /* старые модели (домик, машинка, самосвал) больше не собираются — прячем их */
    if (typeof MODELS !== 'undefined') list = list.filter(function (x) { return !x.src || !x.src.kind || MODELS.has(x.src.kind); });
    if (typeof LIB !== 'undefined') list = list.filter(function (x) { return !x.src || !x.src.lib || LIB.info(x.src.lib); });
    return list;
  }
  function saveMine(list) { try { localStorage.setItem(MKEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
  /* src: { lib, opts }, { kind, opts }, { ldr, name } или { ai: модель от Claude } */
  function remember(src, title) {
    var list = mine();
    var key = JSON.stringify(src.ldr ? { ldr: src.ldr.length + ':' + src.name } : src.ai ? { ai: title + ':' + JSON.stringify(src.ai.parts).length } : src.lib ? { lib: src.lib, o: src.opts } : { k: src.kind, o: src.opts });
    list = list.filter(function (x) { return x.key !== key; });
    list.unshift({ key: key, title: title, src: src, at: Date.now() });
    if (list.length > 30) list.length = 30;
    if (!saveMine(list) && (src.ldr || src.ai)) { list.shift(); saveMine(list); return false; }
    return true;
  }
  function forget(key) { saveMine(mine().filter(function (x) { return x.key !== key; })); }

  /* ---------- Модель из описания ---------- */
  function modelFrom(src, parts) {
    if (src.lib) return KIT.toBook(LIB.get(src.lib, src.opts));
    if (src.kind) {   /* учебный стенд: та же проверка подсказывает, откуда вставлять детали */
      var m = MODELS.build(src.kind, src.opts), k = KIT.fromBook(m), b;
      var say = (m.finish || '').match(/[^.!]+[.!]+/g) || [], todo = function (t) { return /^\s*(Подключи|Поднеси|Поднес|Наклон|Напиши|Запуст|Постав)/.test(t); };
      k.look = m.look; k.how = say.filter(function (t) { return !todo(t); }).join('').trim(); k.program = say.filter(todo).join('').trim() || m.finish;
      try { b = KIT.toBook(k); b.kind = m.kind; return b; } catch (e) { return m; }
    }
    if (src.ai) return KIT.toBook(src.ai);
    var im = LD.parseModel(src.ldr), steps;
    if (im.hasSteps) {
      var by = {};
      im.items.forEach(function (it) { (by[it.step] = by[it.step] || []).push(it); });
      steps = Object.keys(by).sort(function (a, b) { return a - b; }).map(function (k) { return { parts: by[k] }; });
    } else steps = MODELS.autoSteps(im.items, parts || {});
    return { title: im.title || (src.name || 'Моя модель').replace(/\.[^.]+$/, ''), steps: splitBig(steps, 8), look: { lat: 30, lon: 45 },
      finish: 'Модель собрана! Подключи мотор и датчики к хабу и напиши для неё программу.', items: im.items };
  }
  function splitBig(steps, max) {
    var out = [];
    steps.forEach(function (s) {
      if (s.parts.length <= max) { out.push(s); return; }
      for (var i = 0; i < s.parts.length; i += max) out.push({ text: s.text, parts: s.parts.slice(i, i + max), look: s.look });
    });
    return out;
  }


  /* ---------- Рисование страниц ----------
     Оформление как в книжках LEGO: белая страница, большой номер шага и голубая рамка с деталями рядом с ним,
     новые детали стоят на своём месте и обведены красным. Если детали на месте не видно, она висит рядом, а тонкая
     стрелка показывает, куда её вставить. Узлы собираются отдельно, готовый узел — в кремовой рамке. */
  var RED = '#e3262e', BOX = '#cfe5fa', CREAM = '#fdf0d3', LINE = '#1b2430';
  function page(tint) {
    var c = document.createElement('canvas'); c.width = PW; c.height = PH;
    var g = c.getContext('2d');
    if (tint) { var gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, tint[0]); gr.addColorStop(1, tint[1]); g.fillStyle = gr; } else g.fillStyle = '#fff';
    g.fillRect(0, 0, PW, PH);
    return { c: c, g: g };
  }
  function font(g, size, weight) { g.font = (weight || 800) + ' ' + size + 'px ' + FONT; }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function lines(g, text, maxW) {
    var out = [], line = '';
    String(text).split(/\s+/).forEach(function (w) { var t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
    if (line) out.push(line);
    return out;
  }
  function wrap(g, text, x, y, maxW, lh, maxLines) {
    var l = lines(g, text, maxW); if (maxLines) l = l.slice(0, maxLines);
    l.forEach(function (t, i) { g.fillText(t, x, y + i * lh); });
    return l.length;
  }
  function footer(p, title, n, total) {
    var g = p.g; if (p.nofoot) return;
    font(g, 22, 800); g.fillStyle = '#8a94a3'; g.textBaseline = 'alphabetic';
    g.textAlign = 'left'; g.fillText(title, 56, PH - 30);
    g.textAlign = 'right'; g.fillText(n + ' / ' + total, PW - 56, PH - 30); g.textAlign = 'left';
  }
  function frame(g, x, y, w, h, fill, r) { rr(g, x, y, w, h, r || 12); g.fillStyle = fill; g.fill(); g.lineWidth = 3; g.strokeStyle = LINE; g.stroke(); }
  function fitDraw(g, img, x, y, w, h) {
    var s = Math.min(w / img.width, h / img.height);
    var dw = img.width * s, dh = img.height * s;
    g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  /* ---------- Картинки деталей ---------- */
  var AXLE = { '32062': 2, '4519': 3, '87083': 4, '3706': 6, '44294': 7, '3737': 10 };
  var thumbs = {}, nThumbs = 0;
  /* деталь в масштабе k (точек на LDU), повёрнутая так же, как в модели; возвращает обрезанный canvas */
  function thumb(it, parts, k, L) {
    var rot = it.path ? [] : it.m.slice(3), key = [it.id, it.color, k.toFixed(2), rot.map(Math.round).join(''), L.lat, L.lon].join('/');
    if (thumbs[key]) return thumbs[key];
    if (nThumbs++ > 260) { thumbs = {}; nThumbs = 0; }
    var o = it.path ? { id: it.id, color: it.color, path: it.path, w: it.w, h: it.h, closed: it.closed } : { id: it.id, color: it.color, m: [0, 0, 0].concat(rot) };
    if (it.id === '23241') o = { id: 'x', color: it.color, w: 3, h: 3, path: coil() };
    return (thumbs[key] = crop([o], parts, k, L));
  }
  function coil() { var p = []; for (var i = 0; i < 90; i++) { var a = i * 0.28; p.push([Math.cos(a) * (18 + i * 0.12), -i * 0.12, Math.sin(a) * (18 + i * 0.12)]); } return p; }
  function crop(items, parts, k, L) {
    var S = 1200, im = LD.snapshot(items, parts, { width: S, height: S, lat: L.lat, lon: L.lon, maxScale: k * 2, pad: 0.02, book: true });
    var b = im.box, x = Math.floor(b[0]) - 6, y = Math.floor(b[1]) - 6, w = Math.ceil(b[2] - b[0]) + 12, h = Math.ceil(b[3] - b[1]) + 12;
    var c = document.createElement('canvas'); c.width = Math.max(w, 1); c.height = Math.max(h, 1);
    c.getContext('2d').drawImage(im, -x, -y);
    c.k = im.scale;
    return c;
  }
  function group(items) {
    var m = {}, list = [];
    items.forEach(function (it) {
      var k = it.id + '/' + it.color;
      if (!m[k]) { m[k] = { it: it, id: it.id, color: it.color, n: 0 }; list.push(m[k]); }
      m[k].n++;
    });
    return list;
  }

  /* Рамка с деталями шага: сами детали в одном масштабе, под каждой — сколько их нужно. size — высота номера шага */
  function callout(g, x, y, maxW, maxH, items, parts, L) {
    var gr = group(items), k = 1.45, cells, tries = 0, pad = 18, gap = 24;
    if (!gr.length) return { w: 0, h: 0 };
    function build() {
      cells = gr.map(function (e) {
        var c = thumb(e.it, parts, k, L);
        return { e: e, c: c, w: Math.max(c.width / 2, AXLE[e.id] ? 84 : 48), h: c.height / 2 + 36 };
      });
      var rows = [], cur = null;
      cells.forEach(function (c) {
        if (!cur || cur.w + gap + c.w > maxW - pad * 2) { cur = { w: c.w, h: c.h, c: [c] }; rows.push(cur); } else { cur.w += gap + c.w; cur.h = Math.max(cur.h, c.h); cur.c.push(c); }
      });
      return { rows: rows, w: Math.max.apply(null, rows.map(function (r) { return r.w; })) + pad * 2, h: rows.reduce(function (s, r) { return s + r.h + 12; }, -12) + pad * 2 };
    }
    var lay = build();
    while ((lay.h > maxH || lay.w > maxW) && tries++ < 8) { k *= 0.85; lay = build(); }
    frame(g, x, y, lay.w, lay.h, BOX);
    var cy = y + pad;
    lay.rows.forEach(function (r) {
      var cx = x + pad;
      r.c.forEach(function (c) {
        var dw = c.c.width / 2, dh = c.c.height / 2;
        g.drawImage(c.c, cx + (c.w - dw) / 2, cy + r.h - 36 - dh, dw, dh);
        font(g, 28, 800); g.fillStyle = LINE; g.textAlign = 'left'; g.fillText(c.e.n + '×', cx + 2, cy + r.h - 4);
        if (AXLE[c.e.id]) badge(g, cx + 62, cy + r.h - 14, AXLE[c.e.id]);
        cx += c.w + gap;
      });
      cy += r.h + 12;
    });
    return { w: lay.w, h: lay.h };
  }
  function badge(g, x, y, n) {   /* длина оси в кружке */
    g.beginPath(); g.arc(x, y, 14, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = LINE; g.stroke();
    font(g, 18, 800); g.fillStyle = LINE; g.textAlign = 'center'; g.fillText(n, x, y + 6.5); g.textAlign = 'left';
  }

  /* ---------- Модель шага ---------- */
  function shifted(it, d, t) {
    var o = {}; for (var k in it) o[k] = it[k];
    if (it.path) o.path = it.path.map(function (p) { return [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t]; });
    else { o.m = it.m.slice(); o.m[0] += d[0] * t; o.m[1] += d[1] * t; o.m[2] += d[2] * t; }
    return o;
  }
  function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function ends(items, parts, d) {   /* центр и ближний к месту край группы деталей */
    var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    items.forEach(function (it) {
      var b = KIT.G[it.id] && KIT.G[it.id].b, pts = [];
      if (it.path) pts = it.path; else if (b) [b[0], b[3]].forEach(function (x) { [b[1], b[4]].forEach(function (y) { [b[2], b[5]].forEach(function (z) { pts.push(LD.tp(it.m, x, y, z)); }); }); }); else pts = [it.m.slice(0, 3)];
      pts.forEach(function (p) { for (var i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); } });
    });
    var c = [0, 1, 2].map(function (i) { return (lo[i] + hi[i]) / 2; }), h = Math.abs(d[0]) * (hi[0] - lo[0]) / 2 + Math.abs(d[1]) * (hi[1] - lo[1]) / 2 + Math.abs(d[2]) * (hi[2] - lo[2]) / 2;
    return [c[0] - d[0] * h, c[1] - d[1] * h, c[2] - d[2] * h];
  }
  function arrow(g, a, b, w, color) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy); if (L < 14) return;
    var ux = dx / L, uy = dy / L, hd = Math.min(w * 3.1, L * 0.62), hw = w * 1.75, e = [b[0] - ux * hd, b[1] - uy * hd];
    function path() {
      g.beginPath();
      g.moveTo(a[0] - uy * w / 2, a[1] + ux * w / 2); g.lineTo(e[0] - uy * w / 2, e[1] + ux * w / 2); g.lineTo(e[0] - uy * hw, e[1] + ux * hw);
      g.lineTo(b[0], b[1]); g.lineTo(e[0] + uy * hw, e[1] - ux * hw); g.lineTo(e[0] + uy * w / 2, e[1] - ux * w / 2); g.lineTo(a[0] + uy * w / 2, a[1] - ux * w / 2); g.closePath();
    }
    g.lineJoin = 'round'; path(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = color || RED; g.fill();
  }

  /* Какие новые детали видно на своих местах: доля видимых точек каждой */
  function seen(done, news, parts, L) {
    var hot = news.map(function (it, i) { var o = {}; for (var k in it) o[k] = it[k]; o.hot = i + 1; return o; });
    function count(items) {
      var c = LD.snapshot(items, parts, { width: 420, height: 420, lat: L.lat, lon: L.lon, mask: true, pad: 0.02, fitItems: done.concat(news) }), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = {};
      for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 200) n[d[i]] = (n[d[i]] || 0) + 1;
      return n;
    }
    var a = count(done.concat(hot)), b = count(hot), out = {};
    hot.forEach(function (h) { out[h.key] = (a[h.hot] || 0) / Math.max(b[h.hot] || 0, 12); });
    return out;
  }
  var SIDE = { axle: 1, pin: 1, gear: 1, bush: 1, worm: 1, rim: 1, tyre: 1, beam: 1 };
  /* Рисует модель в прямоугольнике. Возвращает, где на странице оказались новые детали */
  function scene(g, R, st, done, parts, L, cap, ghost) {
    var news = st.attach ? (st.subParts || []).concat(st.parts) : st.parts, by = {}, out = [], arrows = [], inPlace = [], moved = {}, first = !done.length, eye = KIT.toEye(L);
    news.forEach(function (it) { if (it.key) by[it.key] = it; });
    if (!first && !st.attach && (st.moves || []).length) {
      var vis = seen(done, news, parts, L), ok = {};
      news.forEach(function (it) { if (vis[it.key] >= 0.2) ok[it.id + '/' + it.color] = 1; });
      st.moves.forEach(function (m) {
        var its = m.ids.map(function (id) { return by[id]; }).filter(Boolean);
        if (!its.length) return;
        /* деталь видно на месте, или видно её пару с другой стороны — отодвигать не нужно. Ось, штифт или колесо
           вставляют сбоку, поэтому рядом с ними рисуем стрелку, если она с нашей стороны */
        if (its.some(function (it) { return ok[it.id + '/' + it.color]; })) {
          var near = m.d[0] * eye[0] + m.d[1] * eye[1] + m.d[2] * eye[2];
          if (its.every(function (it) { return SIDE[(KIT.CAT[it.id] || {}).t]; }) && Math.abs(m.d[1]) < 0.5 && near > 0.15 && its.some(function (it) { return vis[it.key] >= 0.2; })) inPlace.push({ from: ends(its, parts, [-m.d[0], -m.d[1], -m.d[2]]), d: m.d });
          return;
        }
        var a = ends(its, parts, m.d), b = ends(its, parts, [-m.d[0], -m.d[1], -m.d[2]]), size = Math.abs(dot3(m.d, [b[0] - a[0], b[1] - a[1], b[2] - a[2]])), shaft = its.length === 1 && SIDE[(KIT.CAT[its[0].id] || {}).t] && size > 30;
        var dist = shaft ? Math.max(m.dist, size + 44) : m.dist;   /* ось уходит внутрь: стрелка кончается там, где она войдёт */
        its.forEach(function (it) { moved[it.key] = 1; out.push(shifted(it, m.d, dist)); });
        arrows.push({ to: shaft ? b : a, d: m.d, dist: shaft ? dist - size : dist });
      });
    }
    news.forEach(function (it) { if (!it.key || !moved[it.key]) out.push(it); });
    var old = ghost ? done.map(function (it) { var o = {}; for (var k in it) o[k] = it[k]; o.ghost = true; return o; }) : done;
    var K = 1.6, o = { width: Math.round(R.w * K), height: Math.round(R.h * K), lat: L.lat, lon: L.lon, pad: 0.03, maxScale: cap * K, book: true };
    var im = LD.snapshot(old.concat(out), parts, o), hb = null;
    g.drawImage(im, R.x, R.y, R.w, R.h);
    if (!first) {
      o.mask = true;
      var mk = LD.snapshot(old.concat(out.map(function (it) { var q = {}; for (var k in it) q[k] = it[k]; q.hot = 1; return q; })), parts, o);
      hb = contour(g, mk, R, K);
    }
    var P = function (p) { var q = im.project(p); return [R.x + q[0] / K, R.y + q[1] / K]; };
    arrows.forEach(function (a) {
      var A = [0, 1, 2].map(function (i) { return a.to[i] + a.d[i] * a.dist * 0.94; }), B = [0, 1, 2].map(function (i) { return a.to[i] + a.d[i] * a.dist * 0.1; });
      arrow(g, P(A), P(B), 9);
    });
    inPlace.forEach(function (a) {
      var q = P(a.from), t = P([0, 1, 2].map(function (i) { return a.from[i] + a.d[i] * 20; })), dx = t[0] - q[0], dy = t[1] - q[1], n = Math.sqrt(dx * dx + dy * dy); if (n < 6) return;
      dx /= n; dy /= n; arrow(g, [q[0] + dx * 78, q[1] + dy * 78], [q[0] + dx * 14, q[1] + dy * 14], 9);
    });
    return { im: im, P: P, hot: hb };
  }
  /* Красная линия вокруг новых деталей */
  function contour(g, mk, R, K) {
    var w = mk.width, h = mk.height, x = mk.getContext('2d'), d = x.getImageData(0, 0, w, h), a = d.data, b = [1e9, 1e9, -1e9, -1e9];
    for (var i = 0; i < a.length; i += 4) if (a[i + 3] > 100) {
      a[i] = 227; a[i + 1] = 38; a[i + 2] = 46; a[i + 3] = 255;
      var px = (i / 4) % w, py = (i / 4 - px) / w; if (px < b[0]) b[0] = px; if (px > b[2]) b[2] = px; if (py < b[1]) b[1] = py; if (py > b[3]) b[3] = py;
    }
    if (b[0] > b[2]) return null;
    x.putImageData(d, 0, 0);
    var c = document.createElement('canvas'), r = 8.5; c.width = w; c.height = h; var q = c.getContext('2d');
    for (var t = 0; t < 24; t++) q.drawImage(mk, Math.cos(t * Math.PI / 12) * r, Math.sin(t * Math.PI / 12) * r);
    q.globalCompositeOperation = 'destination-out'; q.drawImage(mk, 0, 0);
    g.drawImage(c, R.x, R.y, R.w, R.h);
    return [R.x + b[0] / K, R.y + b[1] / K, R.x + b[2] / K, R.y + b[3] / K];
  }
  function turnIcon(g, x, y) {   /* «поверни модель» */
    frame(g, x, y, 76, 76, '#fff', 10);
    g.save(); g.translate(x + 38, y + 38); g.strokeStyle = BLUE; g.fillStyle = BLUE; g.lineWidth = 7; g.lineCap = 'butt';
    [0, Math.PI].forEach(function (a) {
      g.save(); g.rotate(a); g.beginPath(); g.arc(0, 0, 21, -2.75, -0.6); g.stroke();
      g.beginPath(); g.moveTo(29, 1); g.lineTo(8, -8); g.lineTo(27, -21); g.closePath(); g.fill(); g.restore();
    });
    g.restore();
  }
  function tipBox(g, text, x, bottom, maxW) {   /* редкая подсказка: на что обратить внимание */
    if (!text) return;
    font(g, 26, 700); var l = lines(g, text, maxW - 48), h = l.length * 34 + 30, w = Math.max.apply(null, l.map(function (t) { return g.measureText(t).width; })) + 48;
    frame(g, x, bottom - h, w, h, CREAM); g.fillStyle = LINE; l.forEach(function (t, i) { g.fillText(t, x + 24, bottom - h + 41 + i * 34); });
  }
  /* Оси этого шага в натуральную величину: лист A4 печатается 150 точек на дюйм, 1 LDU = 0,4 мм */
  function rulers(g, right, bottom, items, parts) {
    var was = {}, K = 0.4 / 25.4 * 150;
    items.forEach(function (it) {
      var n = AXLE[it.id]; if (!n || was[it.id]) return; was[it.id] = 1;
      var len = n * 20 * K, w = len + 118, y = bottom - 46;
      frame(g, right - w, y, w, 46, '#fff', 10);
      var im = LD.snapshot([{ id: it.id, color: it.color, m: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1] }], parts, { width: Math.round(len * 2) + 40, height: 90, lat: 0, lon: 0, maxScale: K * 2, pad: 0, book: true });
      g.drawImage(im, right - w + 4, y + 0.5, len + 20, 45);
      badge(g, right - 78, y + 23, n); font(g, 22, 800); g.fillStyle = LINE; g.fillText('1:1', right - 56, y + 31);
      bottom -= 58;
    });
  }
  /* Готовый узел в кремовой рамке и линия, куда его поставить */
  function subThumb(g, x, y, items, parts, L, maxW, maxH, left, times) {
    var c = crop(items, parts, 0.9, L), n = times > 1 ? 54 : 0, s = Math.min(0.5, (maxW - 28 - n) / c.width, (maxH - 28) / c.height), w = c.width * s + 28 + n, h = c.height * s + 28;
    if (!left) x -= w;
    frame(g, x, y, w, h, CREAM); g.drawImage(c, x + 14, y + 14, c.width * s, h - 28);
    if (n) { font(g, 32, 800); g.fillStyle = LINE; g.fillText(times + '×', x + w - 58, y + h - 20); }
    return { x: x, y: y, w: w, h: h };
  }
  function pointer(g, box, hot) {
    if (!hot) return;
    var x = box.x + box.w / 2, y = box.y + box.h, ty = (hot[1] + hot[3]) / 2, pts;
    if (hot[2] + 40 < x && ty > y + 20) pts = [[x, y], [x, ty], [hot[2] + 10, ty]];
    else if (hot[1] - 30 > y) pts = [[x, y], [x, y + 24], [(hot[0] + hot[2]) / 2, y + 24], [(hot[0] + hot[2]) / 2, hot[1] - 8]];
    else pts = [[box.x, box.y + box.h / 2], [Math.min(hot[2], box.x - 60), box.y + box.h / 2], [Math.min(hot[2], box.x - 60), hot[1] + 30]];
    g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.lineWidth = 3; g.strokeStyle = LINE; g.lineJoin = 'miter'; g.stroke();
    var a = pts[pts.length - 2], b = pts[pts.length - 1], q = Math.atan2(b[1] - a[1], b[0] - a[0]);
    g.save(); g.translate(b[0], b[1]); g.rotate(q); g.beginPath(); g.moveTo(3, 0); g.lineTo(-16, -8); g.lineTo(-16, 8); g.closePath(); g.fillStyle = LINE; g.fill(); g.restore();
  }

  /* Один шаг в колонке x … x + w */
  function drawStep(g, e, x, top, w, bottom, parts, look, cap, ghost, small) {
    var st = e.step, L = st.look || look, fs = small ? 76 : 104, m = 44;
    font(g, fs, 900); g.fillStyle = LINE; g.fillText(String(e.n), x + m, top + fs * 0.8);
    var nx = x + m + g.measureText(String(e.n)).width + 24, th = null, right = x + w - m;
    if (st.attach) th = subThumb(g, right, top, st.one || st.subParts || [], parts, L, Math.min(330, w * 0.4), 230, false, st.times);
    var box = callout(g, nx, top, (th ? th.x - 20 : right) - nx - (e.turned ? 100 : 0), small ? 230 : 250, st.parts, parts, L), hh = Math.max(box.h, fs * 0.85);
    if (e.turned) turnIcon(g, nx + (box.w ? box.w + 22 : 0), top);
    var R = { x: x + 20, y: top + hh + 14, w: w - 40 }, axles = st.parts.filter(function (it) { return AXLE[it.id]; }), foot = 0;
    if (st.tip) foot = axles.length && w < 1000 ? 130 : 80; else if (axles.length) foot = Math.min(50 * Object.keys(axles.reduce(function (o, it) { o[it.id] = 1; return o; }, {})).length, 60);
    R.h = bottom - R.y - foot;
    var s = scene(g, R, st, e.done, parts, L, cap, ghost);
    if (th) pointer(g, th, s.hot);
    if (e.done.length && !s.hot && (st.parts.length || st.attach)) (BOOK.blind = BOOK.blind || []).push(e.n + (small ? 'у' : ''));   /* новой детали не видно — шагу нужен другой взгляд look */
    if (axles.length) rulers(g, right, bottom, axles, parts);
    /* подсказка стоит левее линеек с осями, а если рядом тесно — над ними */
    var rul = axles.length ? Math.max.apply(null, axles.map(function (it) { return AXLE[it.id]; })) * 20 * 0.4 / 25.4 * 150 + 138 : 0, free = w - m * 2 - rul;
    if (free > 330 || !rul) tipBox(g, st.tip, x + m, bottom, free); else tipBox(g, st.tip, x + m, bottom - 58, w - m * 2);
  }
  function divider(g, x, y0, y1) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.lineWidth = 3; g.strokeStyle = '#9aa7b5'; g.stroke(); }
  function stepPage(list, parts, look, cap, ghost) {
    var p = page(), g = p.g, w = PW / list.length;
    list.forEach(function (e, i) { if (i) divider(g, i * w, 50, PH - 80); drawStep(g, e, i * w, 48, w, PH - 72, parts, look, cap, ghost); });
    return p;
  }

  /* Узел: собираем отдельно, в рамке; номер страницы — номер шага, на котором узел встанет на модель */
  function subPage(n, list, parts, look, cap, whole, times) {
    var p = page(), g = p.g, W0 = (PW - 80) / list.length, top = 226;
    font(g, 104, 900); g.fillStyle = LINE; g.fillText(String(n), 56, 48 + 84);
    subThumb(g, 80 + g.measureText(String(n)).width, 36, whole, parts, look, 380, 152, true, times);
    rr(g, 40, 204, PW - 80, PH - 204 - 66, 20); g.lineWidth = 4; g.strokeStyle = '#5f9ed6'; g.stroke();
    list.forEach(function (e, i) { var x = 40 + i * W0; if (i) divider(g, x, 236, PH - 98); drawStep(g, e, x, top + 8, W0, PH - 84, parts, look, cap, false, true); });
    return p;
  }

  /* Готовая модель: если её собирали лёжа, на картинках она уже стоит. show — откуда на неё смотреть */
  function ready(model, all) {
    if (!model.stand) return all;
    return all.map(function (it) { var o = {}; for (var k in it) o[k] = it[k]; if (it.m) o.m = KIT.stand(it.m); if (it.path) o.path = it.path.map(KIT.standPoint); return o; });
  }
  function show(model) { return model.show || model.look; }
  function coverPage(model, all, parts, nSteps, author) {
    var p = page(['#bfe0f5', '#f7fbfe']), g = p.g, V = show(model); p.nofoot = true;
    var img = LD.snapshot(ready(model, all), parts, { width: 1900, height: 1500, lat: V.lat, lon: V.lon, pad: 0.07, ground: true });
    var flat = (img.box[2] - img.box[0]) / (img.box[3] - img.box[1]) > 1.75;   /* длинная модель: название в одну строку, модель под ним во всю ширину */
    if (flat) fitDraw(g, img, 60, 130, PW - 60, 1100); else fitDraw(g, img, 470, 90, 1284, 1100);
    font(g, 30, 900); g.fillStyle = BLUE; g.fillText('WeDo 3.0 · инструкция', 80, 120);
    var size = 104; font(g, size, 900);
    var longest = Math.max.apply(null, model.title.split(/\s+/).map(function (w) { return g.measureText(w).width; })); if (longest > 640 && !flat) size = size * 640 / longest;
    if (flat) size = Math.min(104, 104 * 1560 / g.measureText(model.title).width);
    font(g, size, 900); g.fillStyle = INK; var ln = wrap(g, model.title, 76, 150 + size, flat ? 1600 : 660, size * 1.04, 3), y = 150 + size * (1 + ln * 1.04);
    var chips = [all.length, nSteps];
    chips = [chips[0] + ' ' + plural(chips[0], 'деталь', 'детали', 'деталей'), nSteps + ' ' + plural(nSteps, 'шаг', 'шага', 'шагов')];
    chips.forEach(function (t, i) {
      font(g, 32, 900); var w = g.measureText(t).width + 48;
      var cx = flat && i ? 80 + g.measureText(chips[0]).width + 64 : 80, cy = flat ? PH - 170 : y + i * 80;
      rr(g, cx, cy, w, 62, 31); g.fillStyle = '#fff'; g.fill(); g.fillStyle = INK; g.fillText(t, cx + 24, cy + 42);
    });
    if (author) { font(g, 34, 800); g.fillStyle = INK2; wrap(g, 'Автор: ' + author, 80, flat ? PH - 200 : y + 210, 560, 42, 1); }
    font(g, 20, 700); g.fillStyle = INK2; g.fillText('3D-модели деталей — библиотека LDraw, CC BY 2.0', 80, PH - 50);
    return p;
  }
  function plural(n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : (m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); }

  function bomPages(all, parts, model) {
    var groups = group(all), L = { lat: 30, lon: 45 }, list = groups.map(function (e) {
      var it = { id: e.id, color: e.color, m: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1] };
      if (e.it.path) { it = {}; for (var q in e.it) it[q] = e.it[q]; }
      if (/^(3737|44294|3706|4282|60479|3703|3895|4162)$/.test(e.id)) it.m = [0, 0, 0, 0, 0, -1, 0, 1, 0, 1, 0, 0];
      return { e: e, c: thumb(it, parts, 1, L) };
    });
    var m = document.createElement('canvas').getContext('2d');
    function layout(k) {   /* раскладка при масштабе k: страница, место и размер каждой детали */
      var out = [], pg = 0, x = 84, y = 156, rowH = 0;
      list.map(function (t) { var s = Math.min(k, 300 / (t.c.width / 2), 190 / (t.c.height / 2)); return { e: t.e, c: t.c, dw: t.c.width / 2 * s, dh: t.c.height / 2 * s }; })
        .sort(function (a, b) { return b.dh - a.dh; }).forEach(function (c) {
          var w = Math.max(c.dw, 160), h; font(m, 19, 800); c.nl = lines(m, MODELS.name(c.e.id, parts[c.e.id]), w).slice(0, 2); h = c.dh + 46 + c.nl.length * 23;
          if (x + w > PW - 70) { x = 84; y += rowH + 20; rowH = 0; }
          if (y + h > PH - 92) { pg++; x = 84; y = 156; rowH = 0; }
          rowH = Math.max(rowH, h); c.pg = pg; c.x = x; c.y = y; c.w = w; out.push(c); x += w + 30;
        });
      return { cells: out, n: pg + 1 };
    }
    var lay = layout(1.1), k; for (k = 1; lay.n > 1 && k > 0.62; k -= 0.06) { var t = layout(k); if (t.n < lay.n) lay = t; }
    var out = [];
    for (var i = 0; i < lay.n; i++) {
      var p = page(), g = p.g; out.push(p);
      frame(g, 40, 40, PW - 80, PH - 116, BOX, 20);
      font(g, 52, 900); g.fillStyle = INK; g.fillText(i ? 'Детали, продолжение' : 'Приготовь детали', 84, 118);
      if (!i && (model.kind || model.ai)) { font(g, 26, 700); g.fillStyle = INK2; g.fillText('Все они есть в наборе ' + SETS.cur.name.replace(' Education', '') + ' (' + SETS.cur.number + ').', 600, 114); }
      lay.cells.forEach(function (c) {
        if (c.pg !== i) return;
        g.drawImage(c.c, c.x + (c.w - c.dw) / 2, c.y, c.dw, c.dh);
        font(g, 32, 900); g.fillStyle = INK; g.fillText(c.e.n + '×', c.x, c.y + c.dh + 34);
        if (AXLE[c.e.id]) badge(g, c.x + 78, c.y + c.dh + 23, AXLE[c.e.id]);
        font(g, 19, 800); g.fillStyle = INK2; c.nl.forEach(function (t, j) { g.fillText(t, c.x, c.y + c.dh + 60 + j * 23); });
      });
    }
    return out;
  }

  /* ---------- «Как это работает»: корпус полупрозрачный, механизм в цвете ---------- */
  function mechPage(model, all, parts) {
    var mv = model.moving || {}, keys = Object.keys(mv);
    if (!keys.length) return null;
    var p = page(['#e9f5ee', '#ffffff']), g = p.g, look = show(model);
    var items = all.map(function (it) {
      if (mv[it.key] != null || SETS.is(it.id, 'motor') || it.path) return it;
      var o = {}; for (var k in it) o[k] = it[k]; o.alpha = 0.26; return o;
    });
    var R = { x: 560, y: 40, w: PW - 600, h: PH - 150 };
    var im = LD.snapshot(ready(model, items), parts, { width: Math.round(R.w * 1.5), height: Math.round(R.h * 1.5), lat: look.lat, lon: look.lon, pad: 0.05 });
    g.drawImage(im, R.x, R.y, R.w, R.h);
    var P = function (q) { var z = im.project(q); return [R.x + z[0] / 1.5, R.y + z[1] / 1.5]; };
    var put = [];
    (model.spins || []).map(function (b) {
      if (!model.stand) return b;
      var o = {}; for (var k in b) o[k] = b[k]; o.at = KIT.standPoint(b.at); o.axis = KIT.standPoint(b.axis); return o;
    }).sort(function (a, b) { return b.speed - a.speed; }).forEach(function (b) {   /* круговые стрелки вокруг валов */
      var u = Math.abs(b.axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], a = b.axis;
      var e1 = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]], e2 = [a[1] * e1[2] - a[2] * e1[1], a[2] * e1[0] - a[0] * e1[2], a[0] * e1[1] - a[1] * e1[0]];
      var hi = b.span[1], lo = b.span[0], w = P([b.at[0] + a[0] * hi, b.at[1] + a[1] * hi, b.at[2] + a[2] * hi]), v = P([b.at[0] + a[0] * lo, b.at[1] + a[1] * lo, b.at[2] + a[2] * lo]);
      var t = (w[1] + (a[0] + a[2]) * 0.01 > v[1]) === (Math.abs(a[1]) < 0.5) ? hi - 4 : lo + 4;
      if (Math.abs(a[1]) > 0.5) t = a[1] < 0 ? hi - 30 : lo + 30;
      var far = function (t) { var q = P([b.at[0] + a[0] * t, b.at[1] + a[1] * t, b.at[2] + a[2] * t]); return put.reduce(function (m, z) { return Math.min(m, Math.sqrt((z[0] - q[0]) * (z[0] - q[0]) + (z[1] - q[1]) * (z[1] - q[1]))); }, 1e9); };
      if (far(t) < 120) { var t2 = Math.abs(t - lo) < Math.abs(t - hi) ? hi - 4 : lo + 4; if (far(t2) > far(t)) t = t2; }
      if (far(t) < 70) return;   /* соседние валы: стрелки налезли бы друг на друга */
      var c = [b.at[0] + a[0] * t, b.at[1] + a[1] * t, b.at[2] + a[2] * t], r = 25, dir = b.dir || 1, pts = []; put.push(P(c));
      for (var i = 0; i <= 26; i++) { var f = (0.5 + dir * i / 26 * 1.45) * Math.PI; pts.push(P([0, 1, 2].map(function (q) { return c[q] + r * (e1[q] * Math.cos(f) + e2[q] * Math.sin(f)); }))); }
      [['#fff', 16], [RED, 9]].forEach(function (s) { g.beginPath(); pts.slice(0, 23).forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.lineWidth = s[1]; g.strokeStyle = s[0]; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); });
      arrow(g, pts[19], pts[26], 11);
    });
    font(g, 66, 900); g.fillStyle = '#1f7a45'; var y = 130 + 70 * (wrap(g, 'Как это работает', 70, 130, 480, 70) - 1);
    /* размер букв — такой, чтобы текст поместился целиком */
    var tips = ratioText(model), fs = 30, room = 860 - tips.length * 190;
    while (fs > 20) { font(g, fs, 800); if (lines(g, model.how, 470).length * fs * 1.33 <= room) break; fs--; }
    g.fillStyle = INK; y += 64; y += fs * 1.33 * wrap(g, model.how, 70, y, 470, fs * 1.33);
    tips.forEach(function (t) {
      font(g, 26, 800); var l = lines(g, t, 420), h = l.length * 34 + 34; y += 14;
      rr(g, 70, y - 10, 470, h, 20); g.fillStyle = '#d9efe2'; g.fill(); g.fillStyle = INK; l.forEach(function (s, i) { g.fillText(s, 95, y + 26 + i * 34); }); y += h + 4;
    });
    return p;
  }
  function ratioText(model) {
    var out = [], sp = (model.spins || []).filter(function (b) { return b.names && b.names.length; });
    var worm = sp.some(function (b) { return b.names.some(function (q) { return q.t === 'worm'; }); });
    if (worm) out.push('Червяк делает 24 оборота, а большая шестерёнка — один. Поэтому сила в 24 раза больше, и механизм не раскручивается сам.');
    var bev = []; sp.forEach(function (b) { b.names.forEach(function (q) { if (q.kind === 'double' || q.kind === 'bevel') bev.push({ z: q.z, s: b.speed, motor: b.motor }); }); });
    if (bev.length === 2 && bev[0].s !== bev[1].s && (bev[0].motor || bev[1].motor)) {   /* первая — та, что на моторе; вал после неё может быть и быстрее мотора */
      if (!bev[0].motor) bev.reverse();
      if (bev[0].s < bev[1].s) { out.push('На моторе ' + bev[0].z + ' зубьев, на втором валу ' + bev[1].z + ': он крутится в ' + (bev[0].z / bev[1].z).toFixed(1).replace('.', ',') + ' раза быстрее, но слабее.'); return out; }
      out.push('На моторе ' + bev[0].z + ' зубьев, на втором валу ' + bev[1].z + ': он крутится в ' + (bev[1].z / bev[0].z).toFixed(1).replace('.', ',') + ' раза медленнее, но сильнее.');
      /* дальше стоят ещё шестерёнки: сколько выходит всего */
      var slow = Math.min.apply(null, sp.map(function (b) { return Math.abs(b.speed) || 1e9; })), all = Math.abs(bev[0].s) / slow;
      if (!worm && slow < Math.abs(bev[1].s) - 1e-6) { var t = all.toFixed(1).replace(/\.0$/, '').replace('.', ','); out.push('Дальше маленькая шестерёнка крутит большую. Вместе получается в ' + t + (/,|[234]$/.test(t) ? ' раза' : ' раз') + ' медленнее мотора и почти во столько же раз сильнее.'); }
    }
    return out;
  }

  /* ---------- Финал и программа ---------- */
  function svgImg(name, size, color) {
    return new Promise(function (ok) {
      if (typeof W === 'undefined' || !W.ICONS || !W.ICONS[name]) { ok(null); return; }
      var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + color + '" color="' + color + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + W.ICONS[name] + '</svg>');
    });
  }
  function drawProgram(g, rows, x, y, maxW) {
    var jobs = [];
    rows.forEach(function (row, r) {
      var n = row.length, bw = Math.min(180, (maxW - 10) / n), bh = bw * 1.06;
      row.forEach(function (b, i) {
        var type = typeof b === 'string' ? b : b[0], def = W.BLOCKS[type], blk = W.makeBlock(type); if (typeof b !== 'string' && b[1] !== null) blk.p = b[1];
        var X = x + i * bw, Y = y + r * (bh + 34);
        jobs.push(svgImg(def.icon, 96, '#ffffff').then(function (im) {
          rr(g, X + 2, Y + 7, bw - 6, bh, 20); g.fillStyle = 'rgba(28,39,56,.22)'; g.fill();
          rr(g, X + 2, Y, bw - 6, bh, 20); g.fillStyle = W.catColor(def.cat); g.fill();
          if (im) g.drawImage(im, X + bw / 2 - 3 - bw * 0.2, Y + bh * 0.12, bw * 0.4, bw * 0.4);
          var t = W.paramText(blk), s = def.short || def.label;
          g.textAlign = 'center'; g.fillStyle = '#fff'; fitText(g, s, X + bw / 2 - 3, Y + bh * 0.68, bw - 16, bw * 0.14);
          if (t) { rr(g, X + bw * 0.12, Y + bh * 0.74, bw * 0.72, bh * 0.2, bh * 0.1); g.fillStyle = 'rgba(255,255,255,.92)'; g.fill(); g.fillStyle = INK; fitText(g, t, X + bw / 2 - 3, Y + bh * 0.885, bw * 0.66, bw * 0.13); }
          g.textAlign = 'left';
        }));
      });
    });
    return Promise.all(jobs);
  }
  function fitText(g, t, x, y, w, size) { font(g, size, 900); var m = g.measureText(t).width; if (m > w) font(g, size * w / m, 900); g.fillText(t, x, y); }

  function finishPage(model, all, parts) {
    var p = page(['#fff0c2', '#fffaf0']), g = p.g; p.nofoot = true;
    var V = show(model), img = LD.snapshot(ready(model, all), parts, { width: 1500, height: 1250, lat: model.stand ? V.lat : 22, lon: model.stand ? 360 - V.lon : V.lon + 180, pad: 0.06, ground: true });
    fitDraw(g, img, 800, 60, 940, model.blocks ? 760 : 1050);
    font(g, 112, 900); g.fillStyle = '#1f9d55'; g.fillText('Готово!', 76, 190);
    font(g, 32, 800); g.fillStyle = INK; var y = 262; y += 42 * wrap(g, model.program || model.finish || '', 80, y, 700, 42, 11);
    if (model.blocks) { var sens = all.some(function (it) { return SETS.is(it.id, 'sensor'); }); g.fillStyle = '#1f7a45'; wrap(g, 'Перед запуском подключи к смартхабу ' + (sens ? 'мотор и датчик' : 'мотор') + ': разъём любой. Лишний провод сложи петлёй и убери подальше от шестерёнок и колёс.', 80, y + 24, 700, 42, 4); }
    font(g, 19, 700); g.fillStyle = INK2;
    wrap(g, '3D-модели деталей: LDraw Parts Library, лицензия Creative Commons Attribution 2.0, авторы — в parts/CREDITS.txt. LEGO и WeDo — товарные знаки LEGO Group, которая не связана с этим приложением.', 80, PH - 66, PW - 160, 25, 2);
    if (!model.blocks || typeof W === 'undefined') return p;
    font(g, 40, 900); g.fillStyle = INK; g.fillText('Программа в WeDo 3.0', 80, 880);
    return drawProgram(g, model.blocks, 78, 912, PW - 150).then(function () { return p; });
  }

  /* ---------- Вся книжка ----------
     src → модель → страницы. opts: { onPage(page, n), onProgress(i, total), stale(), only(i) — рисовать не все страницы } */
  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
  function idsOf(m) { return [].concat.apply([], m.steps.map(function (s) { return s.parts.map(function (p) { return p.path ? null : p.id; }).filter(Boolean); })); }
  function extent(items, L) {   /* ширина и высота на экране в LDU */
    var R = LD.view(L.lat, L.lon), b = [1e9, 1e9, -1e9, -1e9];
    items.forEach(function (it) {
      var q = KIT.G[it.id] && KIT.G[it.id].b, pts = [];
      if (it.path) pts = it.path; else if (q) [q[0], q[3]].forEach(function (x) { [q[1], q[4]].forEach(function (y) { [q[2], q[5]].forEach(function (z) { pts.push(LD.tp(it.m, x, y, z)); }); }); }); else pts = [it.m.slice(0, 3)];
      pts.forEach(function (p) { for (var i = 0; i < 2; i++) { var v = R[i][0] * p[0] + R[i][1] * p[1] + R[i][2] * p[2]; if (v < b[i]) b[i] = v; if (v > b[i + 2]) b[i + 2] = v; } });
    });
    return [b[2] - b[0], b[3] - b[1]];
  }
  /* Сколько шагов подряд поместится рядом на странице, чтобы модель не стала мельче */
  function pages(list, cap, W0, H0, max, look, big) {   /* big — во сколько раз крупнее cap должны быть соседние шаги, чтобы встать рядом */
    var out = [], i = 0;
    function room(e, w) { if (!e.size) e.size = extent(e.done.concat(e.step.subParts || [], e.step.parts), e.step.look || look); return Math.min((w - 90) / e.size[0], H0 / e.size[1]); }
    while (i < list.length) {
      var n = Math.min(max, list.length - i), l, k;
      for (; ; n--) { l = list.slice(i, i + n); k = Math.min.apply(null, l.map(function (e) { return room(e, W0 / n); })); if (n === 1 || k >= cap * (n > 2 ? 1.35 : big)) break; }
      l.cap = Math.min(k, cap * 2.1);   /* пока модель маленькая, показываем её крупнее */
      out.push(l); i += n;
    }
    return out;
  }
  function plan(model, all, parts, set) {   /* список страниц: функции, каждая рисует одну */
    var look = model.look, jobs = [], total = model.steps.length, S = model.steps;
    var e = extent(all, look), cap = Math.min((PW - 60) / e[0], 860 / e[1]) * 1.02;
    if (model.stand) total++;
    jobs.push(function () { return coverPage(model, all, parts, total, set.author); });
    jobs.push(function () { return bomPages(all, parts, model); });
    var done = [], n = 0, i = 0, home = look.lat + '/' + look.lon, turned = home, main = [];
    function eye(s) { return s.look ? s.look.lat + '/' + s.look.lon : home; }
    function flush() { pages(main, cap, PW, 860, 2, look, 1.25).forEach(function (l) { jobs.push(function () { return stepPage(l, parts, look, l.cap, set.ghost); }); }); main = []; }
    while (i < S.length) {
      var s = S[i];
      if (typeof s.sub === 'string') {
        flush();
        var name = s.sub, list = [], sd = [], k = 0, was = home;
        while (i < S.length && S[i].sub === name) { list.push({ step: S[i], done: sd, n: ++k, turned: eye(S[i]) !== was }); was = eye(S[i]); sd = sd.concat(S[i].parts); i++; }
        (function (list, whole, num, times) {
          var x = extent(whole, look), c = Math.min(cap * 1.25, (PW / 2 - 90) / x[0], 700 / x[1]);
          pages(list, c, PW - 80, 700, 3, look, 0.95).forEach(function (l) { jobs.push(function () { return subPage(num, l, parts, look, l.cap, whole, times); }); });
        })(list, sd, n + 1, list[0].step.times);
        continue;
      }
      main.push({ step: s, n: ++n, done: done, turned: eye(s) !== turned });
      turned = eye(s);
      done = done.concat(s.attach ? s.subParts || [] : [], s.parts); i++;
    }
    flush();
    if (model.stand) (function (num) {   /* последний шаг: модель собирали лёжа, теперь ставим на ноги */
      jobs.push(function () {
        var up = ready(model, all), V = show(model), x = extent(up, V), p = page();
        drawStep(p.g, { step: { parts: [], tip: 'Поставь модель на ноги.' }, done: up, n: num, turned: true }, 0, 48, PW, PH - 72, parts, V, Math.min((PW - 90) / x[0], 830 / x[1]), false);
        return p;
      });
    })(++n);
    if (model.how && model.moving && Object.keys(model.moving).length) jobs.push(function () { return mechPage(model, all, parts); });
    jobs.push(function () { return finishPage(model, all, parts); });
    return { jobs: jobs, steps: total };
  }
  /* Книжка в 30 страниц не помещается в память планшета холстами — храним каждую страницу сжатой */
  function pack(p, quality) {
    return new Promise(function (ok, no) {
      p.c.toBlob(function (b) {
        if (!b) { no(new Error('не хватило памяти на страницу')); return; }
        p.jpg = b; p.w = p.c.width; p.h = p.c.height; p.url = URL.createObjectURL(b);
        p.c.width = p.c.height = 0; p.c = p.g = null; ok();
      }, 'image/jpeg', quality === 'high' ? 0.94 : 0.86);
    });
  }
  function release(pages) { (pages || []).forEach(function (p) { if (p.url) URL.revokeObjectURL(p.url); p.url = null; }); }
  function make(src, opts) {
    opts = opts || {};
    var set = settings();
    var pre = src.ldr ? null : modelFrom(src);
    var ids = pre ? idsOf(pre) : LD.parseModel(src.ldr).items.map(function (i) { return i.id; });
    var parts, model, all, missing = {};
    return (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { return LD.loadAll(ids); }).then(function (P) {
      if (opts.stale && opts.stale()) return null;
      parts = P;
      model = pre || modelFrom(src, parts);
      model.steps.forEach(function (s) {
        s.parts = s.parts.filter(function (it) { if (it.id === 'cable' || it.id === 'u9219') return false; if (!it.path && !parts[it.id]) { missing[it.id] = 1; return false; } return true; });
      });
      model.steps = model.steps.filter(function (s) { return s.parts.length || s.attach; });
      if (!model.steps.length) throw new Error('В модели нет деталей, которые удалось загрузить');
      all = [].concat.apply(model.twins || [], model.steps.map(function (s) { return s.parts; }));
      var pl = plan(model, all, parts, set), jobs = pl.jobs, pages = [], i = 0, count = all.length;
      function next() {
        if (opts.stale && opts.stale()) return null;
        if (i >= jobs.length) {
          return { pages: pages, model: model, steps: pl.steps, count: count, missing: Object.keys(missing) };
        }
        if (opts.only && !opts.only(i)) { i++; return next(); }
        if (opts.onProgress) opts.onProgress(i + 1, jobs.length);
        return Promise.resolve(jobs[i++]()).then(function (r) {
          r = (Array.isArray(r) ? r : [r]).filter(Boolean);
          var total = pages.length + r.length + jobs.length - i;   /* список деталей — вторая работа, дальше по странице на работу */
          return r.reduce(function (q, p) {
            return q.then(function () { if (pages.length) footer(p, model.title, pages.length + 1, total); return pack(p, set.quality); })
              .then(function () { pages.push(p); if (opts.onPage) opts.onPage(p, pages.length); });
          }, Promise.resolve()).then(tick);
        }).then(next);
      }
      return next();
    });
  }

  /* Обложка поменьше — для карточек в списке инструкций */
  function preview(src, w, h) {
    var pre = src.ldr ? null : modelFrom(src);
    return LD.loadAll(pre ? idsOf(pre) : LD.parseModel(src.ldr).items.map(function (i) { return i.id; })).then(function (P) {
      var m = pre || modelFrom(src, P);
      var all = [].concat.apply(m.twins || [], m.steps.map(function (s) { return s.parts; })).filter(function (it) { return it.path || P[it.id]; });
      var V = show(m); return LD.snapshot(ready(m, all), P, { width: w, height: h, lat: V.lat, lon: V.lon, pad: 0.05, ground: true });
    });
  }

  function pdf(pages, title) {
    return Promise.all(pages.map(function (p) { return p.jpg.arrayBuffer(); })).then(function (bufs) {
    var blob = PDF.make(pages.map(function (p, i) { return { jpg: new Uint8Array(bufs[i]), w: p.w, h: p.h }; }), { title: 'WeDo 3.0 — ' + title });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'инструкция-' + title.toLowerCase().replace(/[^0-9a-zа-яё]+/gi, '-').replace(/^-|-$/g, '') + '.pdf';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    return blob;
    });
  }

  return { make: make, release: release, preview: preview, pdf: pdf, plural: plural, settings: settings, saveSettings: saveSettings,
    mine: mine, remember: remember, forget: forget, modelFrom: modelFrom, W: PW, H: PH };
})();

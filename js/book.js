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
    /* старые модели (домик, вертушка) больше не собираются — прячем их */
    if (typeof MODELS !== 'undefined') list = list.filter(function (x) { return !x.src || !x.src.kind || MODELS.has(x.src.kind); });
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
     Оформление как в книжках LEGO: слева список деталей шага в натуральном масштабе, большой номер,
     новые детали висят рядом со своим местом, красная стрелка показывает, куда их ставить.
     Узлы собираются в синей рамке со своей нумерацией. */
  var RED = '#e3262e', BOX = '#d3e8f6', BOXL = '#8dbbd9', SUBC = '#2f6fde';
  function page(tint) {
    var c = document.createElement('canvas'); c.width = PW; c.height = PH;
    var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, PH);
    gr.addColorStop(0, tint ? tint[0] : '#f3f8fc'); gr.addColorStop(1, tint ? tint[1] : '#ffffff');
    g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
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
    var g = p.g, x = 70, w = PW - 140, y = PH - 34;
    if (p.nofoot) return;
    rr(g, x, y, w, 8, 4); g.fillStyle = '#dbe6ef'; g.fill();
    rr(g, x, y, Math.max(w * (n - 1) / Math.max(total - 1, 1), 12), 8, 4); g.fillStyle = BLUE; g.fill();
    font(g, 22, 800); g.fillStyle = INK2; g.textBaseline = 'alphabetic';
    g.textAlign = 'left'; g.fillText(title, x, y - 14);
    g.textAlign = 'right'; g.fillText(n + ' / ' + total, x + w, y - 14); g.textAlign = 'left';
  }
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
    var S = 1200, im = LD.snapshot(items, parts, { width: S, height: S, lat: L.lat, lon: L.lon, maxScale: k * 2, pad: 0.02, ao: true });
    var b = im.box, x = Math.floor(b[0]) - 6, y = Math.floor(b[1]) - 6, w = Math.ceil(b[2] - b[0]) + 12, h = Math.ceil(b[3] - b[1]) + 12;
    var c = document.createElement('canvas'); c.width = Math.max(w, 1); c.height = Math.max(h, 1);
    c.getContext('2d').drawImage(im, -x, -y);
    c.k = im.scale;
    return c;
  }
  function group(items) {
    var m = {}, list = [];
    items.forEach(function (it) {
      if (it.id === 'cable' || it.id === 'u9219') return;
      var k = it.id + '/' + it.color;
      if (!m[k]) { m[k] = { it: it, id: it.id, color: it.color, n: 0 }; list.push(m[k]); }
      m[k].n++;
    });
    return list;
  }

  /* Рамка с деталями шага. o: {x, y, maxW, maxH, row} → размеры. sub — готовый узел вместо деталей */
  function callout(g, x, y, maxW, maxH, items, parts, L, sub) {
    var gr = group(items), k = 1.25, cells, tries = 0, pad = 22, gap = 26;
    if (sub) gr = [{ sub: sub, n: 1 }].concat(gr);
    if (!gr.length) return { w: 0, h: 0 };
    function build() {
      cells = gr.map(function (e) {
        var c = e.sub ? crop(e.sub, parts, k * 0.62, L) : thumb(e.it, parts, k, L), z = e.sub ? 24 : 0;
        return { e: e, c: c, w: Math.max(c.width / 2 + z, AXLE[e.id] ? 92 : 64), h: c.height / 2 + 40 + z };
      });
      /* раскладываем рядами */
      var rows = [], cur = null;
      cells.forEach(function (c) {
        if (!cur || cur.w + gap + c.w > maxW - pad * 2) { cur = { w: c.w, h: c.h, c: [c] }; rows.push(cur); } else { cur.w += gap + c.w; cur.h = Math.max(cur.h, c.h); cur.c.push(c); }
      });
      return { rows: rows, w: Math.max.apply(null, rows.map(function (r) { return r.w; })) + pad * 2, h: rows.reduce(function (s, r) { return s + r.h + 14; }, -14) + pad * 2 };
    }
    var lay = build();
    while ((lay.h > maxH || lay.w > maxW) && tries++ < 7) { k *= 0.82; lay = build(); }
    rr(g, x, y, lay.w, lay.h, 22); g.fillStyle = BOX; g.fill(); g.lineWidth = 3; g.strokeStyle = BOXL; g.stroke();
    var cy = y + pad;
    lay.rows.forEach(function (r) {
      var cx = x + pad;
      r.c.forEach(function (c) {
        var dw = c.c.width / 2, dh = c.c.height / 2, dx = cx + (c.w - dw) / 2, dy = cy + r.h - 40 - dh - (c.e.sub ? 12 : 0);
        if (c.e.sub) { rr(g, dx - 10, dy - 10, dw + 20, dh + 20, 16); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = SUBC; g.lineWidth = 4; g.stroke(); }
        g.drawImage(c.c, dx, dy, dw, dh);
        font(g, 32, 900); g.fillStyle = INK; g.textAlign = 'left'; g.fillText(c.e.n + '×', cx, cy + r.h - 6);
        if (AXLE[c.e.id]) {
          var bx = cx + 66, by = cy + r.h - 17; g.beginPath(); g.arc(bx + 4, by, 17, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
          font(g, 22, 900); g.fillStyle = INK; g.textAlign = 'center'; g.fillText(AXLE[c.e.id], bx + 4, by + 8); g.textAlign = 'left';
        }
        cx += c.w + gap;
      });
      cy += r.h + 14;
    });
    return { w: lay.w, h: lay.h };
  }

  /* ---------- Модель шага ---------- */
  function shifted(it, d, t) {
    var o = {}; for (var k in it) o[k] = it[k];
    if (it.path) o.path = it.path.map(function (p) { return [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t]; });
    else { o.m = it.m.slice(); o.m[0] += d[0] * t; o.m[1] += d[1] * t; o.m[2] += d[2] * t; }
    return o;
  }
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
    g.lineJoin = 'round'; path(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = color || RED; g.fill();
  }
  /* Рисует модель в прямоугольнике: старые детали на месте, новые — на подлёте, со стрелками */
  function scene(g, R, st, done, parts, L, cap, ghost) {
    var news = st.attach ? (st.subParts || []).concat(st.parts) : st.parts, by = {}, out = [], arrows = [];
    news.forEach(function (it) { if (it.key) by[it.key] = it; });
    var moved = {};
    (st.moves || []).forEach(function (m) {
      var its = m.ids.map(function (id) { return by[id]; }).filter(Boolean); if (!its.length) return;
      its.forEach(function (it) { moved[it.key] = 1; out.push(shifted(it, m.d, m.dist)); });
      arrows.push({ to: ends(its, parts, m.d), d: m.d, dist: m.dist });
    });
    news.forEach(function (it) { if (!it.key || !moved[it.key]) out.push(it); });
    var old = ghost ? done.map(function (it) { var o = {}; for (var k in it) o[k] = it[k]; o.ghost = true; return o; }) : done;
    var im = LD.snapshot(old.concat(out), parts, { width: Math.round(R.w * 1.5), height: Math.round(R.h * 1.5), lat: L.lat, lon: L.lon, pad: 0.03, maxScale: cap * 1.5, ground: !!st.ground });
    g.drawImage(im, R.x, R.y, R.w, R.h);
    var P = function (p) { var q = im.project(p); return [R.x + q[0] / 1.5, R.y + q[1] / 1.5]; };
    var w = Math.max(8, Math.min(13, im.scale / 1.5 * 6));
    arrows.forEach(function (a) {
      var A = [a.to[0] + a.d[0] * a.dist * 0.94, a.to[1] + a.d[1] * a.dist * 0.94, a.to[2] + a.d[2] * a.dist * 0.94], B = [a.to[0] + a.d[0] * a.dist * 0.1, a.to[1] + a.d[1] * a.dist * 0.1, a.to[2] + a.d[2] * a.dist * 0.1];
      arrow(g, P(A), P(B), w);
    });
    return { im: im, P: P };
  }
  /* Круглая картинка с увеличением: сцепление шестерёнок или разъём */
  function lens(g, x, y, r, items, parts, L, at, rad, label) {
    var im = LD.snapshot(items, parts, { width: r * 3, height: r * 3, lat: L.lat, lon: L.lon, center: at, radius: rad, pad: 0 });
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.clip(); g.drawImage(im, x - r, y - r, 2 * r, 2 * r); g.restore();
    g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = 7; g.strokeStyle = '#ffc629'; g.stroke();
    if (label) { font(g, 24, 900); var w = g.measureText(label).width + 36; rr(g, x - w / 2, y + r - 22, w, 44, 22); g.fillStyle = '#ffc629'; g.fill(); g.fillStyle = INK; g.textAlign = 'center'; g.fillText(label, x, y + r + 9); g.textAlign = 'left'; }
    return function (p) { var q = im.project(p); return [x - r + q[0] / 1.5, y - r + q[1] / 1.5]; };
  }
  function turnIcon(g, x, y) {   /* «поверни модель» */
    g.save(); g.translate(x, y); g.strokeStyle = BLUE; g.fillStyle = BLUE; g.lineWidth = 8; g.lineCap = 'round';
    [0, Math.PI].forEach(function (a) {
      g.save(); g.rotate(a); g.beginPath(); g.arc(0, 0, 30, -2.7, -0.55); g.stroke();
      g.beginPath(); g.moveTo(38, 2); g.lineTo(14, -10); g.lineTo(37, -26); g.closePath(); g.fill(); g.restore();
    });
    g.restore();
  }
  function caption(g, text, x, bottom, maxW, size) {   /* подсказка; возвращает высоту */
    if (!text) return 0;
    size = size || 32; font(g, size, 800);
    var l = lines(g, text, maxW - 56), lh = size * 1.28, h = l.length * lh + 34, w = Math.max.apply(null, l.map(function (t) { return g.measureText(t).width; })) + 56;
    rr(g, x, bottom - h, w, h, 20); g.fillStyle = '#fff1c4'; g.fill(); g.fillStyle = INK;
    l.forEach(function (t, i) { g.fillText(t, x + 28, bottom - h + 17 + lh * (i + 0.76)); });
    return h;
  }
  function hubView(hub) {   /* смотрим на разъёмы хаба */
    var m = hub.m, d = [m[5], m[8], m[11]];
    return { lat: 26, lon: Math.atan2(-d[0], -d[2]) * 180 / Math.PI + 28 };
  }

  function stepPage(n, step, done, parts, look, cap, ghost, turned) {
    var p = page(), g = p.g, L = step.look || look;
    var box = callout(g, 60, 56, 560, 620, step.parts, parts, L, step.attach ? step.subParts : null);
    var ny = 56 + box.h + (box.h ? 150 : 110);
    font(g, 150, 900); g.fillStyle = INK; g.fillText(String(n), 60, ny);
    if (turned) turnIcon(g, 106, ny + 72);
    var ch = caption(g, step.text, 60, PH - 84, PW - 120), bottom = PH - 100 - ch, left = box.w ? Math.min(60 + box.w + 20, 640) : 330;
    if (box.w > 380 && box.h < 300) left = 330;   /* широкая низкая рамка: модель помещается под ней */
    var R = { x: left, y: left === 330 && box.h ? 40 + box.h * 0.55 : 34, w: PW - left - 40, h: 0 }; R.h = bottom - R.y;
    var hub = done.filter(function (it) { return it.id === '19071c01'; })[0];
    if (step.cable && hub) {
      var plug = step.parts.filter(function (it) { return it.id === 'u9219'; })[0], all = done.concat(step.parts), HL = hubView(hub);
      scene(g, R, { parts: step.parts }, done, parts, HL, cap, ghost);
      var at = plug.m.slice(0, 3), near = done.filter(function (it) { return it.id === '19071c01'; }).concat([plug]);
      var out = [hub.m[5], hub.m[8], hub.m[11]], P = lens(g, 210, bottom - 190, 165, near.concat(step.parts.filter(function (it) { return it.id === 'cable'; }).map(function (it) { return it; })), parts, { lat: 30, lon: HL.lon + 10 }, at, 52, 'до щелчка');
      arrow(g, P([at[0] + out[0] * 62, at[1] - 26, at[2] + out[2] * 62]), P([at[0] + out[0] * 24, at[1] - 14, at[2] + out[2] * 24]), 13);
      return p;
    }
    scene(g, R, step, done, parts, L, cap, ghost);
    if (step.mesh && step.mesh.length) {
      var ids = {}; step.mesh.forEach(function (m) { m.ids.forEach(function (i) { ids[i] = 1; }); });
      var gears = done.concat(step.parts).filter(function (it) { return ids[it.key]; });
      lens(g, 200, bottom - 170, 150, gears, parts, L, step.mesh[0].at, 44, 'зубья в зубья');
    }
    return p;
  }

  /* Узел: синяя рамка, по два шага на странице */
  function subPage(n, name, list, parts, look, cap, whole) {
    var p = page(['#e3edf9', '#eff5fc']), g = p.g;
    rr(g, 40, 40, PW - 80, PH - 130, 34); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 8; g.strokeStyle = SUBC; g.stroke();
    font(g, 92, 900); g.fillStyle = INK; g.fillText(String(n), 76, 142);
    var nw = g.measureText(String(n)).width;
    font(g, 34, 900); g.fillStyle = SUBC; g.fillText('Собираем отдельно: ' + name, 100 + nw, 104);
    font(g, 24, 800); g.fillStyle = INK2; g.fillText('Потом поставим на модель целиком.', 100 + nw, 140);
    var th = crop(whole, parts, 0.8, look), tw = th.width / 2, hh = th.height / 2, sc = Math.min(1, 118 / hh, 300 / tw);
    g.globalAlpha = 0.9; g.drawImage(th, PW - 80 - tw * sc, 54, tw * sc, hh * sc); g.globalAlpha = 1;
    /* длинному узлу (стрела крана, лодка) просторнее в две строки, остальным — в две колонки */
    var wide = th.width / th.height > 1.75 && list.length > 1, W0 = wide ? PW - 80 : (PW - 80) / list.length, H0 = wide ? (PH - 130 - 126) / 2 : PH - 130 - 126;
    list.forEach(function (e, i) {
      var x = 40 + (wide ? 0 : i * W0), top = 166 + (wide ? i * H0 : 0), bot = top + H0, L = e.step.look || look;
      if (i) { g.beginPath(); if (wide) { g.moveTo(80, top - 2); g.lineTo(PW - 80, top - 2); } else { g.moveTo(x, 200); g.lineTo(x, PH - 130); } g.lineWidth = 3; g.strokeStyle = '#c9dcf3'; g.stroke(); }
      var box = callout(g, x + 36, top + 14, wide ? 420 : W0 - 170, wide ? 250 : 330, e.step.parts, parts, L);
      g.beginPath(); g.arc(x + W0 - 76, top + 60, 42, 0, 7); g.fillStyle = SUBC; g.fill();
      font(g, 50, 900); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(String(e.n), x + W0 - 76, top + 78); g.textAlign = 'left';
      if (e.turned) turnIcon(g, x + W0 - 76, top + 160);
      var ch = caption(g, e.step.text, x + 36, bot - 20, wide ? W0 * 0.6 : W0 - 72, 28), mesh = e.step.mesh && e.step.mesh.length;
      var R = wide ? { x: x + 36 + Math.max(box.w, mesh ? 230 : 0) + 20, y: top + 8, h: H0 - 28 - ch } : { x: x + 24, y: top + 24 + box.h, w: W0 - 48, h: bot - 34 - ch - top - 24 - box.h };
      if (wide) R.w = x + W0 - 130 - R.x;
      scene(g, R, e.step, e.done, parts, L, cap);
      if (mesh) {
        var ids = {}; e.step.mesh.forEach(function (m) { m.ids.forEach(function (q) { ids[q] = 1; }); });
        var r = wide ? Math.min(105, (H0 - box.h - ch - 90) / 2) : 105;
        lens(g, x + 40 + Math.max(r, 96), bot - 48 - ch - r, r, e.done.concat(e.step.parts).filter(function (it) { return ids[it.key]; }), parts, L, e.step.mesh[0].at, 44, 'зубья в зубья');
      }
    });
    return p;
  }

  function coverPage(model, all, parts, nSteps, author) {
    var p = page(['#bfe0f5', '#f7fbfe']), g = p.g; p.nofoot = true;
    var img = LD.snapshot(all, parts, { width: 1900, height: 1500, lat: model.look.lat, lon: model.look.lon, pad: 0.07, ground: true });
    var flat = (img.box[2] - img.box[0]) / (img.box[3] - img.box[1]) > 1.75;   /* длинная модель: название в одну строку, модель под ним во всю ширину */
    if (flat) fitDraw(g, img, 60, 130, PW - 60, 1100); else fitDraw(g, img, 470, 90, 1284, 1100);
    font(g, 30, 900); g.fillStyle = BLUE; g.fillText('WeDo 3.0 · инструкция', 80, 120);
    var size = 104; font(g, size, 900);
    var longest = Math.max.apply(null, model.title.split(/\s+/).map(function (w) { return g.measureText(w).width; })); if (longest > 640 && !flat) size = size * 640 / longest;
    if (flat) size = Math.min(104, 104 * 1560 / g.measureText(model.title).width);
    font(g, size, 900); g.fillStyle = INK; var ln = wrap(g, model.title, 76, 150 + size, flat ? 1600 : 660, size * 1.04, 3), y = 150 + size * (1 + ln * 1.04);
    var chips = [all.filter(function (i) { return i.id !== 'cable' && i.id !== 'u9219'; }).length, nSteps];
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
    var groups = group(all), out = [], L = { lat: 30, lon: 45 }, k = 1.0;
    var cells = groups.map(function (e) {
      var it = { id: e.id, color: e.color, m: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1] };
      if (e.it.path) { it = {}; for (var q in e.it) it[q] = e.it[q]; }
      if (/^(3737|44294|3706|4282|60479|3703|3895|4162)$/.test(e.id)) it.m = [0, 0, 0, 0, 0, -1, 0, 1, 0, 1, 0, 0];
      var c = thumb(it, parts, k, L), s = Math.min(1, 300 / (c.width / 2), 190 / (c.height / 2));
      return { e: e, c: c, dw: c.width / 2 * s, dh: c.height / 2 * s };
    });
    cells.sort(function (a, b) { return b.dh - a.dh; });
    var p, g, x, y, rowH;
    function start(first) {
      p = page(); g = p.g; out.push(p);
      rr(g, 40, 40, PW - 80, PH - 130, 34); g.fillStyle = BOX; g.fill(); g.lineWidth = 3; g.strokeStyle = BOXL; g.stroke();
      font(g, 52, 900); g.fillStyle = INK; g.fillText(first ? 'Приготовь детали' : 'Детали, продолжение', 84, 118);
      if (first && (model.kind || model.ai)) { font(g, 26, 700); g.fillStyle = INK2; g.fillText('Все они есть в наборе LEGO WeDo 2.0 (45300).', 600, 114); }
      x = 84; y = 156; rowH = 0;
    }
    start(true);
    cells.forEach(function (c) {
      var name = MODELS.name(c.e.id, parts[c.e.id]), w = Math.max(c.dw, 168), h;
      font(g, 19, 800); var nl = lines(g, name, w).slice(0, 2); h = c.dh + 46 + nl.length * 23;
      if (x + w > PW - 84) { x = 84; y += rowH + 24; rowH = 0; }
      if (y + h > PH - 104) start(false);
      rowH = Math.max(rowH, h);
      g.drawImage(c.c, x + (w - c.dw) / 2, y, c.dw, c.dh);
      font(g, 32, 900); g.fillStyle = INK; g.fillText(c.e.n + '×', x, y + c.dh + 34);
      if (AXLE[c.e.id]) { font(g, 24, 900); g.fillText('ось ' + AXLE[c.e.id], x + 62, y + c.dh + 33); }
      font(g, 19, 800); g.fillStyle = INK2; nl.forEach(function (t, i) { g.fillText(t, x, y + c.dh + 60 + i * 23); });
      x += w + 34;
    });
    return out;
  }

  /* ---------- «Как это работает»: корпус полупрозрачный, механизм в цвете ---------- */
  function mechPage(model, all, parts) {
    var mv = model.moving || {}, keys = Object.keys(mv);
    if (!keys.length) return null;
    var p = page(['#e9f5ee', '#ffffff']), g = p.g, look = { lat: model.look.lat, lon: model.look.lon };
    var items = all.filter(function (it) { return it.id !== 'cable' && it.id !== 'u9219'; }).map(function (it) {
      if (mv[it.key] != null || it.id === '21980' || it.path) return it;
      var o = {}; for (var k in it) o[k] = it[k]; o.alpha = 0.26; return o;
    });
    var R = { x: 560, y: 40, w: PW - 600, h: PH - 150 };
    var im = LD.snapshot(items, parts, { width: Math.round(R.w * 1.5), height: Math.round(R.h * 1.5), lat: look.lat, lon: look.lon, pad: 0.05 });
    g.drawImage(im, R.x, R.y, R.w, R.h);
    var P = function (q) { var z = im.project(q); return [R.x + z[0] / 1.5, R.y + z[1] / 1.5]; };
    (model.spins || []).forEach(function (b) {   /* круговые стрелки вокруг валов */
      var u = Math.abs(b.axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], a = b.axis;
      var e1 = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]], e2 = [a[1] * e1[2] - a[2] * e1[1], a[2] * e1[0] - a[0] * e1[2], a[0] * e1[1] - a[1] * e1[0]];
      var hi = b.span[1], lo = b.span[0], w = P([b.at[0] + a[0] * hi, b.at[1] + a[1] * hi, b.at[2] + a[2] * hi]), v = P([b.at[0] + a[0] * lo, b.at[1] + a[1] * lo, b.at[2] + a[2] * lo]);
      var t = (w[1] + (a[0] + a[2]) * 0.01 > v[1]) === (Math.abs(a[1]) < 0.5) ? hi - 4 : lo + 4;
      if (Math.abs(a[1]) > 0.5) t = a[1] < 0 ? hi - 30 : lo + 30;
      var c = [b.at[0] + a[0] * t, b.at[1] + a[1] * t, b.at[2] + a[2] * t], r = 34, dir = b.dir || 1, pts = [];
      for (var i = 0; i <= 26; i++) { var f = (0.5 + dir * i / 26 * 1.45) * Math.PI; pts.push(P([0, 1, 2].map(function (q) { return c[q] + r * (e1[q] * Math.cos(f) + e2[q] * Math.sin(f)); }))); }
      [['#fff', 19], [RED, 12]].forEach(function (s) { g.beginPath(); pts.slice(0, 23).forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.lineWidth = s[1]; g.strokeStyle = s[0]; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); });
      arrow(g, pts[20], pts[26], 13);
    });
    font(g, 66, 900); g.fillStyle = '#1f7a45'; var y = 130 + 70 * (wrap(g, 'Как это работает', 70, 130, 480, 70) - 1);
    font(g, 30, 800); g.fillStyle = INK; y += 64; y += 40 * wrap(g, model.how, 70, y, 470, 40, 9);
    ratioText(model).forEach(function (t) {
      font(g, 26, 800); var l = lines(g, t, 420), h = l.length * 34 + 34; y += 14;
      rr(g, 70, y - 10, 470, h, 20); g.fillStyle = '#d9efe2'; g.fill(); g.fillStyle = INK; l.forEach(function (s, i) { g.fillText(s, 95, y + 26 + i * 34); }); y += h + 4;
    });
    return p;
  }
  function ratioText(model) {
    var out = [], sp = (model.spins || []).filter(function (b) { return b.names && b.names.length; });
    var worm = sp.some(function (b) { return b.names.some(function (q) { return q.t === 'worm'; }); });
    if (worm) out.push('Червяк делает 24 оборота, а большая шестерёнка — один. Поэтому сила в 24 раза больше, и механизм не раскручивается сам.');
    var bev = []; sp.forEach(function (b) { b.names.forEach(function (q) { if (q.kind === 'double' || q.kind === 'bevel') bev.push({ z: q.z, s: b.speed }); }); });
    if (bev.length === 2 && bev[0].s !== bev[1].s) {
      bev.sort(function (a, b) { return b.s - a.s; });
      out.push('На моторе ' + bev[0].z + ' зубьев, на втором валу ' + bev[1].z + ': он крутится в ' + (bev[1].z / bev[0].z).toFixed(1).replace('.', ',') + ' раза медленнее, но сильнее.');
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
    var img = LD.snapshot(all, parts, { width: 1500, height: 1250, lat: 22, lon: model.look.lon + 180, pad: 0.06, ground: true });
    fitDraw(g, img, 800, 60, 940, model.blocks ? 760 : 1050);
    font(g, 112, 900); g.fillStyle = '#1f9d55'; g.fillText('Готово!', 76, 190);
    font(g, 32, 800); g.fillStyle = INK; var y = 262; y += 42 * wrap(g, model.program || model.finish || '', 80, y, 700, 42, 11);
    font(g, 19, 700); g.fillStyle = INK2;
    wrap(g, '3D-модели деталей: LDraw Parts Library, лицензия Creative Commons Attribution 2.0, авторы — в parts/CREDITS.txt. LEGO и WeDo — товарные знаки LEGO Group, которая не связана с этим приложением.', 80, PH - 66, PW - 160, 25, 2);
    if (!model.blocks || typeof W === 'undefined') return p;
    font(g, 40, 900); g.fillStyle = INK; g.fillText('Программа в WeDo 3.0', 80, 880);
    return drawProgram(g, model.blocks, 78, 912, PW - 150).then(function () { return p; });
  }

  /* ---------- Вся книжка ----------
     src → модель → страницы. opts: { onPage(page, n), onProgress(i, total), stale() } */
  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
  function idsOf(m) { return [].concat.apply([], m.steps.map(function (s) { return s.parts.map(function (p) { return p.path ? null : p.id; }).filter(Boolean); })); }
  function plan(model, all, parts, set) {   /* список страниц: функции, каждая рисует одну */
    var look = model.look, jobs = [], total = model.steps.length;
    var fin = LD.snapshot(all, parts, { width: 1300, height: 1040, lat: look.lat, lon: look.lon, pad: 0.04 }), cap = fin.scale * 1.55;
    jobs.push(function () { return coverPage(model, all, parts, total, set.author); });
    jobs.push(function () { return bomPages(all, parts, model); });
    var done = [], n = 0, i = 0, S = model.steps, turned = false;
    while (i < S.length) {
      var s = S[i];
      if (typeof s.sub === 'string') {
        var name = s.sub, list = [], sd = [], k = 0, was = false;
        while (i < S.length && S[i].sub === name) { list.push({ step: S[i], done: sd, n: ++k, turned: !!S[i].look !== was }); was = !!S[i].look; sd = sd.concat(S[i].parts); i++; }
        (function (list, whole, num, name) {
          var c = LD.snapshot(whole, parts, { width: 800, height: 700, lat: look.lat, lon: look.lon, pad: 0.04 }).scale * 1.5;
          for (var q = 0; q < list.length; q += 2) (function (pair) { jobs.push(function () { return subPage(num, name, pair, parts, look, c, whole); }); })(list.length - q === 3 && list.length > 3 ? list.slice(q, q + 2) : list.slice(q, q + 2));
        })(list, sd, n + 1, name);
        continue;
      }
      n++;
      (function (s, num, before, t) { jobs.push(function () { return stepPage(num, s, before, parts, look, cap, set.ghost, t); }); })(s, n, done, !!(s.look || s.cable) !== turned);
      turned = !!(s.look || s.cable);
      done = done.concat(s.attach ? s.subParts || [] : [], s.parts); i++;
    }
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
        s.parts = s.parts.filter(function (it) { if (!it.path && !parts[it.id]) { missing[it.id] = 1; return false; } return true; });
      });
      model.steps = model.steps.filter(function (s) { return s.parts.length || s.attach; });
      if (!model.steps.length) throw new Error('В модели нет деталей, которые удалось загрузить');
      all = [].concat.apply([], model.steps.map(function (s) { return s.parts; }));
      var pl = plan(model, all, parts, set), jobs = pl.jobs, pages = [], i = 0, count = all.filter(function (it) { return it.id !== 'cable' && it.id !== 'u9219'; }).length;
      function next() {
        if (opts.stale && opts.stale()) return null;
        if (i >= jobs.length) {
          return { pages: pages, model: model, steps: pl.steps, count: count, missing: Object.keys(missing) };
        }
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
      var all = [].concat.apply([], m.steps.map(function (s) { return s.parts; })).filter(function (it) { return it.path || P[it.id]; });
      return LD.snapshot(all, P, { width: w, height: h, lat: m.look.lat, lon: m.look.lon, pad: 0.05, ground: true });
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

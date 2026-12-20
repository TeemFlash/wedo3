/* WeDo 3.0 — книжка-инструкция: из модели рисует страницы (обложка, детали, шаги, финал),
   хранит настройки и «Мои инструкции». Общая часть для генератора и раздела «Инструкции». */
var BOOK = (function () {
  'use strict';
  var PW = 1754, PH = 1240;           /* страница A4 альбомная, 150 точек на дюйм */
  var INK = '#1c2738', INK2 = '#51607a', PLATE = '#e4edf5', BLUE = '#2f6fde';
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
  /* src: { kind, opts }, { ldr, name } или { ai: модель от Claude } */
  function remember(src, title) {
    var list = mine();
    var key = JSON.stringify(src.ldr ? { ldr: src.ldr.length + ':' + src.name } : src.ai ? { ai: title + ':' + JSON.stringify(src.ai.parts).length } : { k: src.kind, o: src.opts });
    list = list.filter(function (x) { return x.key !== key; });
    list.unshift({ key: key, title: title, src: src, at: Date.now() });
    if (list.length > 30) list.length = 30;
    if (!saveMine(list) && (src.ldr || src.ai)) { list.shift(); saveMine(list); return false; }
    return true;
  }
  function forget(key) { saveMine(mine().filter(function (x) { return x.key !== key; })); }

  /* ---------- Модель из описания ---------- */
  function modelFrom(src, parts) {
    if (src.kind) return MODELS.build(src.kind, src.opts);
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


  /* ---------- Рисование страниц ---------- */
  function page() {
    var c = document.createElement('canvas'); c.width = PW; c.height = PH;
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PH);
    return { c: c, g: g };
  }
  function font(g, size, weight) { g.font = (weight || 800) + ' ' + size + 'px ' + FONT; }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function wrap(g, text, x, y, maxW, lh, maxLines) {
    var words = String(text).split(/\s+/), line = '', n = 0;
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(t).width > maxW && line) {
        g.fillText(line, x, y + n * lh); n++; line = words[i];
        if (maxLines && n >= maxLines) return n;
      } else line = t;
    }
    if (line) { g.fillText(line, x, y + n * lh); n++; }
    return n;
  }
  function footer(p, title, n, total) {
    var g = p.g;
    font(g, 24, 800); g.fillStyle = INK2; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText('WeDo 3.0 · ' + title, 70, PH - 46);
    g.textAlign = 'right'; g.fillText(n + ' / ' + total, PW - 70, PH - 46); g.textAlign = 'left';
  }
  function fitDraw(g, img, x, y, w, h) {
    var s = Math.min(w / img.width, h / img.height);
    var dw = img.width * s, dh = img.height * s;
    g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  /* Картинки деталей для списков: одна на деталь+цвет */
  var thumbs = {};
  function thumb(it, parts) {
    var key = it.id + '/' + it.color;
    if (!thumbs[key]) thumbs[key] = LD.snapshot([{ id: it.id, color: it.color, m: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1] }], parts, { width: 300, height: 230, pad: 0.08 });
    return thumbs[key];
  }
  function group(items) {
    var m = {}, list = [];
    items.forEach(function (it) {
      var k = it.id + '/' + it.color;
      if (!m[k]) { m[k] = { id: it.id, color: it.color, n: 0 }; list.push(m[k]); }
      m[k].n++;
    });
    return list;
  }

  function coverPage(model, all, parts, nSteps, author) {
    var p = page(), g = p.g;
    g.fillStyle = PLATE; g.fillRect(0, 0, PW, PH);
    rr(g, 50, 50, PW - 100, PH - 100, 48); g.fillStyle = '#fff'; g.fill();
    var img = LD.snapshot(all, parts, { width: 1300, height: 900, lat: model.look.lat, lon: model.look.lon, pad: 0.04 });
    fitDraw(g, img, 770, 150, 910, 960);
    font(g, 34, 900); g.fillStyle = BLUE; g.fillText('WeDo 3.0 · инструкция', 120, 170);
    font(g, 104, 900); g.fillStyle = INK; wrap(g, model.title, 120, 300, 620, 110, 3);
    var chips = [all.length + ' ' + plural(all.length, 'деталь', 'детали', 'деталей'), nSteps + ' ' + plural(nSteps, 'шаг', 'шага', 'шагов')];
    font(g, 34, 900);
    chips.forEach(function (t, i) {
      var w = g.measureText(t).width + 56;
      rr(g, 120, 560 + i * 90, w, 70, 22); g.fillStyle = PLATE; g.fill();
      g.fillStyle = INK; g.fillText(t, 148, 607 + i * 90);
    });
    if (author) { font(g, 36, 800); g.fillStyle = INK2; wrap(g, 'Автор: ' + author, 120, 800, 620, 44, 2); }
    font(g, 24, 700); g.fillStyle = INK2;
    wrap(g, 'Собрано генератором инструкций WeDo 3.0. 3D-модели деталей — библиотека LDraw (CC BY 2.0).', 120, PH - 130, 760, 32);
    return p;
  }
  function plural(n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : (m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); }

  function bomPages(all, parts, model) {
    var groups = group(all);
    var cols = 6, rows = 4, per = cols * rows, out = [];
    for (var s = 0; s < groups.length; s += per) {
      var p = page(), g = p.g;
      font(g, 64, 900); g.fillStyle = INK; g.fillText('Детали', 70, 130);
      font(g, 28, 700); g.fillStyle = INK2; g.fillText(model.kind || model.ai ? 'Все детали — из набора LEGO WeDo 2.0 (45300). Найди их перед началом.' : 'Найди их перед тем, как начать.', 330, 128);
      groups.slice(s, s + per).forEach(function (gr, i) {
        var cx = 70 + (i % cols) * 272, cy = 180 + Math.floor(i / cols) * 245;
        rr(g, cx, cy, 252, 225, 24); g.fillStyle = PLATE; g.fill();
        fitDraw(g, thumb(gr, parts), cx + 16, cy + 8, 220, 140);
        font(g, 38, 900); g.fillStyle = INK; g.fillText('×' + gr.n, cx + 18, cy + 186);
        font(g, 20, 800); g.fillStyle = INK2;
        wrap(g, MODELS.name(gr.id, parts[gr.id]), cx + 100, cy + 170, 140, 22, 2);
        var cname = (LD.COLORS[gr.color] || [])[2];
        if (cname) { font(g, 18, 700); g.fillText(cname, cx + 18, cy + 212); }
      });
      out.push(p);
    }
    return out;
  }

  function stepPage(n, total, step, done, parts, look, scaleCap, ghost) {
    var p = page(), g = p.g;
    /* номер шага */
    font(g, 140, 900); g.fillStyle = INK; g.fillText(String(n), 70, 200);
    var nw = g.measureText(String(n)).width;
    font(g, 30, 800); g.fillStyle = INK2; g.fillText('из ' + total, 80 + nw, 196);
    /* что понадобится */
    var gr = group(step.parts);
    var colsN = gr.length > 5 ? 2 : 1, rowsN = Math.ceil(gr.length / colsN);
    var cw = 270, ch = Math.min(190, Math.floor(820 / Math.max(rowsN, 1)));
    var bw = colsN * cw + 40, bh = rowsN * ch + 40;
    rr(g, 70, 240, bw, bh, 28); g.fillStyle = PLATE; g.fill();
    gr.forEach(function (it, i) {
      var x = 90 + (i % colsN) * cw, y = 260 + Math.floor(i / colsN) * ch;
      fitDraw(g, thumb(it, parts), x, y + 5, cw - 90, ch - 20);
      font(g, 34, 900); g.fillStyle = INK; g.fillText('×' + it.n, x + cw - 84, y + ch / 2 + 12);
    });
    /* сама модель */
    var L = step.look || look;
    var old = ghost ? done.map(function (it) { return { id: it.id, color: it.color, m: it.m, ghost: true }; }) : done;
    var img = LD.snapshot(old.concat(step.parts), parts,
      { width: 1250, height: 950, lat: L.lat, lon: L.lon, pad: 0.05, maxScale: scaleCap });
    var left = 70 + bw + 30;
    fitDraw(g, img, left, 150, PW - left - 60, 930);
    /* подсказка */
    if (step.text) {
      font(g, 34, 800);
      var tw = Math.min(g.measureText(step.text).width, PW - 220);
      var lines = Math.ceil(g.measureText(step.text).width / (PW - 220));
      var hh = 40 + lines * 44;
      rr(g, 70, PH - 110 - hh, tw + 60, hh, 24); g.fillStyle = '#fff4d6'; g.fill();
      g.fillStyle = INK; wrap(g, step.text, 100, PH - 110 - hh + 54, PW - 220, 44, 3);
    }
    return p;
  }

  function finishPage(model, all, parts) {
    var p = page(), g = p.g;
    g.fillStyle = PLATE; g.fillRect(0, 0, PW, PH);
    rr(g, 50, 50, PW - 100, PH - 100, 48); g.fillStyle = '#fff'; g.fill();
    var img = LD.snapshot(all, parts, { width: 1100, height: 850, lat: 24, lon: model.look.lon + 180, pad: 0.05 });
    fitDraw(g, img, 760, 150, 920, 850);
    font(g, 110, 900); g.fillStyle = '#1f9d55'; g.fillText('Готово!', 120, 260);
    font(g, 30, 800); g.fillStyle = INK; wrap(g, model.finish || '', 120, 340, 600, 40, 17);
    font(g, 20, 700); g.fillStyle = INK2;
    wrap(g, '3D-модели деталей: LDraw Parts Library (library.ldraw.org), лицензия Creative Commons Attribution 2.0. ' +
      'Полный список авторов — в файле parts/CREDITS.txt приложения. LEGO и WeDo — товарные знаки LEGO Group, ' +
      'которая не связана с этим приложением.', 120, PH - 170, 1480, 28, 3);
    return p;
  }


  /* ---------- Вся книжка ----------
     src → модель → страницы. opts: { onPage(page, n), onProgress(i, total), stale() } */
  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
  function make(src, opts) {
    opts = opts || {};
    var set = settings();
    var pre = src.kind || src.ai ? modelFrom(src) : null;
    var ids = pre ? [].concat.apply([], pre.steps.map(function (s) { return s.parts.map(function (p) { return p.id; }); })) :
      LD.parseModel(src.ldr).items.map(function (i) { return i.id; });
    var parts, model, all, missing = {};
    return (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { return LD.loadAll(ids); }).then(function (P) {
      if (opts.stale && opts.stale()) return null;
      parts = P;
      model = pre || modelFrom(src, parts);
      model.steps.forEach(function (s) {
        s.parts = s.parts.filter(function (it) { if (!parts[it.id]) { missing[it.id] = 1; return false; } return true; });
      });
      model.steps = model.steps.filter(function (s) { return s.parts.length; });
      if (!model.steps.length) throw new Error('В модели нет деталей, которые удалось загрузить');
      all = [].concat.apply([], model.steps.map(function (s) { return s.parts; }));
      /* масштаб: на первых шагах модель крупнее, но не больше чем в 1,8 раза от финальной */
      var fin = LD.snapshot(all, parts, { width: 1250, height: 950, lat: model.look.lat, lon: model.look.lon, pad: 0.05 });
      var cap = fin.scale * 1.8;
      var jobs = [];
      jobs.push(function () { return coverPage(model, all, parts, model.steps.length, set.author); });
      jobs.push(function () { return bomPages(all, parts, model); });
      var done = [];
      model.steps.forEach(function (s, i) {
        var before = done.slice();
        done = done.concat(s.parts);
        jobs.push(function () { return stepPage(i + 1, model.steps.length, s, before, parts, model.look, cap, set.ghost); });
      });
      jobs.push(function () { return finishPage(model, all, parts); });
      var pages = [], i = 0;
      function next() {
        if (opts.stale && opts.stale()) return null;
        if (i >= jobs.length) {
          pages.forEach(function (p, k) { if (k > 0) footer(p, model.title, k + 1, pages.length); });
          return { pages: pages, model: model, steps: model.steps.length, count: all.length, missing: Object.keys(missing) };
        }
        if (opts.onProgress) opts.onProgress(i + 1, jobs.length);
        var r = jobs[i++]();
        (Array.isArray(r) ? r : [r]).forEach(function (p) { pages.push(p); if (opts.onPage) opts.onPage(p, pages.length); });
        return tick().then(next);
      }
      return next();
    });
  }

  /* Обложка поменьше — для карточек в списке инструкций */
  function preview(src, w, h) {
    var pre = src.kind || src.ai ? modelFrom(src) : null;
    var ids = pre ? [].concat.apply([], pre.steps.map(function (s) { return s.parts.map(function (p) { return p.id; }); })) :
      LD.parseModel(src.ldr).items.map(function (i) { return i.id; });
    return LD.loadAll(ids).then(function (P) {
      var m = pre || modelFrom(src, P);
      var all = [].concat.apply([], m.steps.map(function (s) { return s.parts; })).filter(function (it) { return P[it.id]; });
      return LD.snapshot(all, P, { width: w, height: h, lat: m.look.lat, lon: m.look.lon, pad: 0.06 });
    });
  }

  function pdf(pages, title) {
    var q = settings().quality === 'high' ? 0.94 : 0.84;
    var blob = PDF.make(pages.map(function (p) { return { canvas: p.c }; }), { title: 'WeDo 3.0 — ' + title, quality: q });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'инструкция-' + title.toLowerCase().replace(/[^0-9a-zа-яё]+/gi, '-').replace(/^-|-$/g, '') + '.pdf';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    return blob;
  }

  return { make: make, preview: preview, pdf: pdf, plural: plural, settings: settings, saveSettings: saveSettings,
    mine: mine, remember: remember, forget: forget, modelFrom: modelFrom, W: PW, H: PH };
})();

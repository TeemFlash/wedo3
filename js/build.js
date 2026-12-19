/* WeDo 3.0 — генератор инструкций сборки: запрос → модель → страницы → PDF */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var PW = 1754, PH = 1240;           /* страница A4 альбомная, 150 точек на дюйм */
  var INK = '#1c2738', INK2 = '#51607a', PLATE = '#e4edf5', LINE = '#d4dee8', BLUE = '#2f6fde';
  var FONT = '"Nunito", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';

  var KIND_ICON = {
    car: '<rect x="3" y="9" width="18" height="6" rx="2"/><path d="M6 9l2-4h8l2 4"/><circle cx="7.5" cy="17" r="2.2"/><circle cx="16.5" cy="17" r="2.2"/>',
    fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-5 4-7 6-5s-1 5-6 5zM14 12c5 0 7 4 5 6s-5-1-5-6zM12 14c0 5-4 7-6 5s1-5 6-5zM10 12c-5 0-7-4-5-6s5 1 5 6z"/>',
    house: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>'
  };
  function kicon(n, s) { return '<svg class="ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + KIND_ICON[n] + '</svg>'; }

  var S = { kind: 'car', opts: {}, imported: null, pages: [], title: '', token: 0, busy: false };

  function toast(t, ms) {
    var el = $('#toast'); el.textContent = t; el.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, ms || 2500);
  }

  /* ---------- Левая панель ---------- */
  function renderKinds() {
    var html = MODELS.KINDS.map(function (k) {
      var on = !S.imported && S.kind === k.id;
      return '<button type="button" class="kind' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-kind="' + k.id + '">' + kicon(k.id, 34) + '<span>' + k.name + '</span></button>';
    }).join('');
    if (S.imported) html += '<button type="button" class="kind on" role="radio" aria-checked="true">' + kicon('file', 34) + '<span>Своя модель</span></button>';
    $('#kinds').innerHTML = html;
  }
  function curOpts() {
    var k = MODELS.kind(S.kind), o = {};
    Object.keys(k.def).forEach(function (key) { o[key] = k.def[key]; });
    Object.keys(S.opts).forEach(function (key) { o[key] = S.opts[key]; });
    return o;
  }
  function renderOpts() {
    if (S.imported) {
      $('#bopts').innerHTML = '<div class="bopt"><span class="bopt-l">Файл</span><p class="bfile">' + esc(S.imported.name) + ' · ' + S.imported.items.length + ' деталей</p></div>';
      return;
    }
    var k = MODELS.kind(S.kind), o = curOpts();
    $('#bopts').innerHTML = k.opts.map(function (op) {
      var body;
      if (op.type === 'color') {
        body = '<div class="bsw">' + MODELS.PALETTE.map(function (c) {
          var col = LD.COLORS[c];
          return '<button type="button" class="bswb' + (o[op.key] === c ? ' on' : '') + '" style="--s:' + col[0] + '" data-key="' + op.key + '" data-val="' + c + '" aria-label="' + col[2] + '"></button>';
        }).join('') + '</div>';
      } else if (op.type === 'toggles') {
        body = '<div class="bchips">' + op.items.map(function (it) {
          return '<button type="button" class="bchip tog' + (o[it[0]] ? ' on' : '') + '" aria-pressed="' + !!o[it[0]] + '" data-toggle="' + it[0] + '">' +
            '<i class="tick">' + (o[it[0]] ? W.icon('check', 18) : '') + '</i>' + it[1] + '</button>';
        }).join('') + '</div>' + electroHint(o);
      } else {
        body = '<div class="bchips">' + op.items.map(function (it) {
          return '<button type="button" class="bchip' + (o[op.key] === it[0] ? ' on' : '') + '" data-key="' + op.key + '" data-val="' + esc(JSON.stringify(it[0])) + '">' + it[1] + '</button>';
        }).join('') + '</div>';
      }
      return '<div class="bopt"><span class="bopt-l">' + op.label + '</span>' + body + '</div>';
    }).join('');
  }
  function electroHint(o) {
    var n = MODELS.devices(o), t = '';
    if (n && !o.hub) t = 'Без смартхаба мотор и датчики не заработают, но в модель они встанут.';
    else if (n > 2) t = 'У хаба два порта: одновременно работают только два устройства из трёх.';
    return t ? '<p class="bwarn">' + t + '</p>' : '';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- Модель для текущих настроек ---------- */
  function currentModel(parts) {
    if (S.imported) {
      var im = S.imported, steps;
      if (im.hasSteps) {
        var by = {};
        im.items.forEach(function (it) { (by[it.step] = by[it.step] || []).push(it); });
        steps = Object.keys(by).sort(function (a, b) { return a - b; }).map(function (k) { return { parts: by[k] }; });
      } else steps = MODELS.autoSteps(im.items, parts);
      return { title: im.title, steps: splitBig(steps, 8), look: { lat: 30, lon: 45 }, finish: 'Модель собрана! Подключи мотор и датчики к хабу и напиши для неё программу.' };
    }
    return MODELS.build(S.kind, S.opts);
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

  function coverPage(model, all, parts, nSteps) {
    var p = page(), g = p.g;
    g.fillStyle = PLATE; g.fillRect(0, 0, PW, PH);
    rr(g, 50, 50, PW - 100, PH - 100, 48); g.fillStyle = '#fff'; g.fill();
    var img = LD.snapshot(all, parts, { width: 1300, height: 900, lat: model.look.lat, lon: model.look.lon, pad: 0.04 });
    fitDraw(g, img, 420, 200, 1260, 900);
    font(g, 34, 900); g.fillStyle = BLUE; g.fillText('WeDo 3.0 · инструкция', 120, 170);
    font(g, 104, 900); g.fillStyle = INK; wrap(g, model.title, 120, 300, 620, 110, 3);
    var chips = [all.length + ' ' + plural(all.length, 'деталь', 'детали', 'деталей'), nSteps + ' ' + plural(nSteps, 'шаг', 'шага', 'шагов')];
    font(g, 34, 900);
    chips.forEach(function (t, i) {
      var w = g.measureText(t).width + 56;
      rr(g, 120, 560 + i * 90, w, 70, 22); g.fillStyle = PLATE; g.fill();
      g.fillStyle = INK; g.fillText(t, 148, 607 + i * 90);
    });
    font(g, 24, 700); g.fillStyle = INK2;
    wrap(g, 'Собрано генератором инструкций WeDo 3.0. 3D-модели деталей — библиотека LDraw (CC BY 2.0).', 120, PH - 130, 760, 32);
    return p;
  }
  function plural(n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : (m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); }

  function bomPages(all, parts, title) {
    var groups = group(all);
    var cols = 6, rows = 4, per = cols * rows, out = [];
    for (var s = 0; s < groups.length; s += per) {
      var p = page(), g = p.g;
      font(g, 64, 900); g.fillStyle = INK; g.fillText('Детали', 70, 130);
      font(g, 28, 700); g.fillStyle = INK2; g.fillText('Найди их в наборе перед тем, как начать.', 330, 128);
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

  function stepPage(n, total, step, done, parts, look, scaleCap) {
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
    var img = LD.snapshot(done.concat(step.parts.map(function (it) { return it; })), parts,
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
    fitDraw(g, img, 640, 150, 1040, 850);
    font(g, 110, 900); g.fillStyle = '#1f9d55'; g.fillText('Готово!', 120, 260);
    font(g, 36, 800); g.fillStyle = INK; wrap(g, model.finish || '', 120, 360, 520, 50, 9);
    font(g, 20, 700); g.fillStyle = INK2;
    wrap(g, '3D-модели деталей: LDraw Parts Library (library.ldraw.org), лицензия Creative Commons Attribution 2.0. ' +
      'Полный список авторов — в файле parts/CREDITS.txt приложения. LEGO и WeDo — товарные знаки LEGO Group, ' +
      'которая не связана с этим приложением.', 120, PH - 170, 1480, 28, 3);
    return p;
  }

  /* ---------- Генерация ---------- */
  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
  function setStatus(t, busy) {
    $('#bstatus').innerHTML = t ? '<span class="bspin' + (busy ? ' on' : '') + '"></span>' + esc(t) : '';
  }
  function generate() {
    var token = ++S.token;
    S.pages = []; $('#btnPdf').disabled = true;
    $('#pages').innerHTML = '';
    setStatus('Собираю модель…', true);
    var pre = S.imported ? null : MODELS.build(S.kind, S.opts);
    var ids = S.imported ? S.imported.items.map(function (i) { return i.id; }) :
      [].concat.apply([], pre.steps.map(function (s) { return s.parts.map(function (p) { return p.id; }); }));
    var parts;
    return (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { return LD.loadAll(ids); }).then(function (P) {
      if (token !== S.token) return;
      parts = P;
      var model = S.imported ? currentModel(parts) : pre;
      var missing = {};
      model.steps.forEach(function (s) {
        s.parts = s.parts.filter(function (it) { if (!parts[it.id]) { missing[it.id] = 1; return false; } return true; });
      });
      model.steps = model.steps.filter(function (s) { return s.parts.length; });
      if (!model.steps.length) throw new Error('В модели нет деталей, которые удалось загрузить');
      S.title = model.title;
      var all = [].concat.apply([], model.steps.map(function (s) { return s.parts; }));
      /* масштаб: на первых шагах модель крупнее, но не больше чем в 1,8 раза от финальной */
      var fin = LD.snapshot(all, parts, { width: 1250, height: 950, lat: model.look.lat, lon: model.look.lon, pad: 0.05 });
      var cap = fin.scale * 1.8;
      var jobs = [];
      jobs.push(function () { return coverPage(model, all, parts, model.steps.length); });
      jobs.push(function () { return bomPages(all, parts, model.title); });
      var done = [];
      model.steps.forEach(function (s, i) {
        var before = done.slice();
        done = done.concat(s.parts);
        jobs.push(function () { return stepPage(i + 1, model.steps.length, s, before, parts, model.look, cap); });
      });
      jobs.push(function () { return finishPage(model, all, parts); });
      var pages = [];
      var i = 0;
      function next() {
        if (token !== S.token) return;
        if (i >= jobs.length) return finish();
        setStatus('Рисую страницы: ' + (i + 1) + ' из ' + jobs.length, true);
        var r = jobs[i++]();
        (Array.isArray(r) ? r : [r]).forEach(function (p) { pages.push(p); show(p, pages.length); });
        return tick().then(next);
      }
      function finish() {
        var total = pages.length;
        pages.forEach(function (p, k) { if (k > 0) footer(p, model.title, k + 1, total); });
        document.querySelectorAll('#pages canvas').forEach(function (cv, k) { cv.getContext('2d').drawImage(pages[k].c, 0, 0, cv.width, cv.height); });
        S.pages = pages;
        $('#btnPdf').disabled = false;
        var miss = Object.keys(missing);
        setStatus(model.steps.length + ' ' + plural(model.steps.length, 'шаг', 'шага', 'шагов') + ', ' + all.length + ' ' + plural(all.length, 'деталь', 'детали', 'деталей') +
          (miss.length ? '. Не нашлись детали: ' + miss.join(', ') : '. Можно скачать PDF.'), false);
      }
      return next();
    }).catch(function (e) {
      if (token !== S.token) return;
      setStatus('Не получилось: ' + (e && e.message || e), false);
    });
  }
  function show(p, n) {
    var cv = document.createElement('canvas');
    cv.width = 877; cv.height = 620;
    cv.className = 'pg';
    cv.setAttribute('aria-label', 'Страница ' + n);
    cv.getContext('2d').drawImage(p.c, 0, 0, cv.width, cv.height);
    $('#pages').appendChild(cv);
  }
  var regenT = null;
  function regen() { clearTimeout(regenT); regenT = setTimeout(generate, 250); }

  /* ---------- PDF ---------- */
  function downloadPdf() {
    if (!S.pages.length) return;
    $('#btnPdf').disabled = true;
    setStatus('Готовлю PDF…', true);
    setTimeout(function () {
      try {
        var blob = PDF.make(S.pages.map(function (p) { return { canvas: p.c }; }), { title: 'WeDo 3.0 — ' + S.title });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'инструкция-' + S.title.toLowerCase().replace(/[^\wа-яё]+/gi, '-').replace(/^-|-$/g, '') + '.pdf';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
        setStatus('PDF готов: ' + S.pages.length + ' ' + plural(S.pages.length, 'страница', 'страницы', 'страниц') + ', ' + Math.round(blob.size / 1024) + ' КБ', false);
        toast('PDF скачан');
      } catch (e) { setStatus('Не получилось сделать PDF: ' + e.message, false); }
      $('#btnPdf').disabled = false;
    }, 30);
  }

  /* ---------- Своя модель из файла ---------- */
  function importFile() {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.ldr,.mpd,.dat,.l3b,.txt';
    inp.onchange = function () {
      var f = inp.files[0]; if (!f) return;
      f.text().then(function (txt) {
        var m = LD.parseModel(txt);
        if (!m.items.length) throw new Error('empty');
        S.imported = { name: f.name, title: m.title || f.name.replace(/\.[^.]+$/, ''), items: m.items, hasSteps: m.hasSteps };
        renderKinds(); renderOpts(); generate();
        toast('Модель открыта. Детали, которых нет в наборе, загрузятся из библиотеки LDraw', 4000);
      }).catch(function () { toast('Это не похоже на файл LDraw (.ldr или .mpd)', 3500); });
    };
    inp.click();
  }

  /* ---------- Случайная модель ---------- */
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function randomModel() {
    var k = pick(MODELS.KINDS);
    S.imported = null; S.kind = k.id; S.opts = {};
    k.opts.forEach(function (op) {
      if (op.type === 'toggles') op.items.forEach(function (it) { S.opts[it[0]] = Math.random() < 0.6; });
      else S.opts[op.key] = op.type === 'color' ? pick(MODELS.PALETTE) : pick(op.items)[0];
    });
    renderKinds(); renderOpts(); generate();
  }

  /* ---------- Запуск ---------- */
  function init() {
    $('#btnBack').innerHTML = W.icon('left', 26) + '<span>Назад</span>';
    $('#btnPdf').innerHTML = W.icon('down', 26) + '<span>Скачать PDF</span>';
    $('#btnRandom').innerHTML = W.icon('dice', 24) + '<span>Удиви меня</span>';
    $('#btnImport').innerHTML = W.icon('folder', 24) + '<span>Своя модель</span>';
    document.querySelector('.ask-go').innerHTML = W.icon('right', 28);
    renderKinds(); renderOpts();

    $('#ask').addEventListener('submit', function (e) {
      e.preventDefault();
      var t = $('#askText').value.trim(); if (!t) return;
      var r = MODELS.parseRequest(t);
      if (!r) { $('#askHint').textContent = 'Пока умею: машинку, вертушку, домик и башню. Или открой свою модель из файла.'; $('#askHint').classList.add('warn'); return; }
      $('#askHint').textContent = 'Собираю: ' + MODELS.kind(r.kind).name.toLowerCase() + '. Детали можно поменять ниже.';
      $('#askHint').classList.remove('warn');
      S.imported = null; S.kind = r.kind; S.opts = r.opts;
      renderKinds(); renderOpts(); generate();
      if (document.activeElement) document.activeElement.blur();
    });
    $('#kinds').addEventListener('click', function (e) {
      var b = e.target.closest('[data-kind]'); if (!b) return;
      if (b.dataset.kind === S.kind && !S.imported) return;
      S.imported = null; S.kind = b.dataset.kind; S.opts = {};
      renderKinds(); renderOpts(); generate();
    });
    $('#bopts').addEventListener('click', function (e) {
      var tg = e.target.closest('[data-toggle]');
      if (tg) { var key = tg.dataset.toggle; S.opts[key] = !curOpts()[key]; renderOpts(); regen(); return; }
      var b = e.target.closest('[data-key]'); if (!b) return;
      var v = b.classList.contains('bswb') ? +b.dataset.val : JSON.parse(b.dataset.val);
      S.opts[b.dataset.key] = v;
      renderOpts(); regen();
    });
    $('#btnPdf').addEventListener('click', downloadPdf);
    $('#btnImport').addEventListener('click', importFile);
    $('#btnRandom').addEventListener('click', randomModel);

    try { generate(); } catch (e) { setStatus('Этот браузер не умеет рисовать 3D (WebGL).', false); }
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* без офлайна */ }); });
  }
  init();
})();

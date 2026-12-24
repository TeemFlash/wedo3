/* WeDo 3.0 — генератор инструкций сборки: запрос → модель → страницы → PDF */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };

  var KIND_ICON = {
    car: '<rect x="3" y="9" width="18" height="6" rx="2"/><path d="M6 9l2-4h8l2 4"/><circle cx="7.5" cy="17" r="2.2"/><circle cx="16.5" cy="17" r="2.2"/>',
    bench: '<circle cx="8" cy="12" r="4"/><circle cx="17" cy="12" r="3"/><path d="M8 6v2M8 16v2M2 12h2M12 12h1M17 7.5v1.5M17 15v1.5M21.5 12H20"/>',
    worm: '<path d="M3 16h12"/><path d="M5 13l2 6M8 13l2 6M11 13l2 6"/><circle cx="17" cy="8" r="4"/><path d="M17 2v2M21 8h2M13 8h-2"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
    ai: '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/><path d="M19 3v4M17 5h4"/>'
  };
  function kicon(n, s) { return '<svg class="ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + KIND_ICON[n] + '</svg>'; }

  var S = { lib: 'dumper', kind: 'bench', opts: { dist: true }, imported: null, ai: null, pages: [], title: '', token: 0, busy: false };

  function toast(t, ms) {
    var el = $('#toast'); el.textContent = t; el.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, ms || 2500);
  }

  /* ---------- Левая панель ---------- */
  function renderKinds() {
    var own = S.imported || S.ai;
    var html = LIB.all().map(function (d) {
      var on = !own && S.lib === d.key;
      return '<button type="button" class="kind pic' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-lib="' + d.key + '"><img alt="" src="icons/lib/' + d.key + '.webp"><span>' + d.name + '</span></button>';
    }).join('');
    var bench = !own && !S.lib;
    html += '<button type="button" class="kind' + (bench ? ' on' : '') + '" role="radio" aria-checked="' + bench + '" data-kind="bench">' + kicon('bench', 40) + '<span>Передача</span></button>';
    if (S.ai) html += '<button type="button" class="kind on" role="radio" aria-checked="true">' + kicon('ai', 40) + '<span>От Claude</span></button>';
    if (S.imported) html += '<button type="button" class="kind on" role="radio" aria-checked="true">' + kicon('file', 40) + '<span>Из файла</span></button>';
    $('#kinds').innerHTML = html;
  }
  function curOpts() {
    var k = MODELS.kind(S.kind), o = {};
    Object.keys(k.def).forEach(function (key) { o[key] = k.def[key]; });
    Object.keys(S.opts).forEach(function (key) { o[key] = S.opts[key]; });
    return o;
  }
  function renderOpts() {
    if (S.ai) {
      var a = S.ai, info = a.check || {};
      $('#bopts').innerHTML = '<div class="bopt"><span class="bopt-l">Запрос</span><p class="bfile">' + esc(a.request) + '</p></div>' +
        '<div class="bopt"><span class="bopt-l">Как работает</span><p class="bfile">' + esc(a.model.how || '') + '</p></div>' +
        (info.errors && info.errors.length ? '<p class="bwarn">Claude не успел исправить всё: ' + esc(info.errors.slice(0, 3).join(' ')) + '</p>' : '') +
        '<div class="bchips"><button type="button" class="bchip" id="aiAgain">' + kicon('ai', 20) + ' Другой вариант</button></div>';
      return;
    }
    if (S.imported) {
      $('#bopts').innerHTML = '<div class="bopt"><span class="bopt-l">Файл</span><p class="bfile">' + esc(S.imported.name) + ' · ' + S.imported.items.length + ' деталей</p></div>';
      return;
    }
    if (S.lib) {
      var d = LIB.info(S.lib), on = !!S.opts.dist;
      $('#bopts').innerHTML = '<div class="bopt"><span class="bopt-l">' + esc(d.title) + '</span><p class="bfile">' + esc(d.about) + '</p></div>' +
        '<div class="bopt"><span class="bopt-l">Электроника</span><div class="bchips"><span class="bchip fixed">Смартхаб</span><span class="bchip fixed">Мотор</span>' +
        '<button type="button" class="bchip tog' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-toggle="dist"><i class="tick">' + (on ? W.icon('check', 18) : '') + '</i>Датчик расстояния</button></div></div>';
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
    var t = MODELS.devices(o) > 2 ? 'У хаба два порта: мотор работает с одним датчиком, второй подключай вместо первого.' : '';
    return t ? '<p class="bwarn">' + t + '</p>' : '';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- Генерация ---------- */
  function src() { return S.ai ? { ai: S.ai.model } : S.imported ? { ldr: S.imported.ldr, name: S.imported.name } : S.lib ? { lib: S.lib, opts: { dist: !!S.opts.dist } } : { kind: S.kind, opts: curOpts() }; }
  function setStatus(t, busy) {
    $('#bstatus').innerHTML = t ? '<span class="bspin' + (busy ? ' on' : '') + '"></span>' + esc(t) : '';
  }
  function clearPages() { $('#pages').innerHTML = ''; BOOK.release(S.pages); S.pages = []; $('#btnPdf').disabled = true; $('#btnSave').disabled = true; }
  function generate() {
    var token = ++S.token;
    clearPages();
    setStatus('Собираю модель…', true);
    var stale = function () { return token !== S.token; };
    return BOOK.make(src(), {
      stale: stale,
      onProgress: function (i, n) { setStatus('Рисую страницы: ' + i + ' из ' + n, true); },
      onPage: function (p, n) { if (stale()) BOOK.release([p]); else show(p, n); }
    }).then(function (r) {
      if (!r || stale()) return;
      S.pages = r.pages; S.title = r.model.title;
      $('#btnPdf').disabled = false; $('#btnSave').disabled = false;
      setStatus(r.steps + ' ' + BOOK.plural(r.steps, 'шаг', 'шага', 'шагов') + ', ' + r.count + ' ' + BOOK.plural(r.count, 'деталь', 'детали', 'деталей') +
        (r.missing.length ? '. Не нашлись детали: ' + r.missing.join(', ') : '. Можно скачать PDF.'), false);
    }).catch(function (e) {
      if (stale()) return;
      setStatus('Не получилось: ' + (e && e.message || e), false);
    });
  }
  function show(p, n) {
    var im = document.createElement('img');
    im.className = 'pg'; im.width = p.w; im.height = p.h; im.alt = 'Страница ' + n; im.src = p.url; im.decoding = 'async'; im.loading = 'lazy';
    $('#pages').appendChild(im);
  }
  var regenT = null;
  function regen() { clearTimeout(regenT); regenT = setTimeout(generate, 250); }

  /* ---------- PDF и «Мои инструкции» ---------- */
  function downloadPdf() {
    if (!S.pages.length) return;
    $('#btnPdf').disabled = true;
    setStatus('Готовлю PDF…', true);
    BOOK.pdf(S.pages, S.title).then(function (blob) {
      BOOK.remember(src(), S.title);
      setStatus('PDF готов: ' + S.pages.length + ' ' + BOOK.plural(S.pages.length, 'страница', 'страницы', 'страниц') + ', ' + (blob.size / 1048576).toFixed(1).replace('.', ',') + ' МБ. Инструкция сохранена в «Мои инструкции».', false);
      toast('PDF скачан');
    }).catch(function (e) { setStatus('Не получилось сделать PDF: ' + e.message, false); }).then(function () { $('#btnPdf').disabled = false; });
  }
  function saveMine() {
    if (!S.pages.length) return;
    toast(BOOK.remember(src(), S.title) ? 'Сохранено в «Мои инструкции»' : 'Модель слишком большая, чтобы сохранить её на устройстве', 3000);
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
        S.imported = { name: f.name, ldr: txt, items: m.items }; S.ai = null;
        renderKinds(); renderOpts(); generate();
        toast('Модель открыта. Детали, которых нет в наборе, загрузятся из библиотеки LDraw', 4000);
      }).catch(function () { toast('Это не похоже на файл LDraw (.ldr или .mpd)', 3500); });
    };
    inp.click();
  }

  /* ---------- Случайная модель ---------- */
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function randomModel() {
    S.imported = null; S.ai = null;
    S.lib = pick(LIB.all().filter(function (d) { return d.key !== S.lib; })).key; S.opts = { dist: Math.random() < 0.7 };
    renderKinds(); renderOpts(); generate();
  }

  /* ---------- Claude собирает модель ---------- */
  /* как модель выглядит спереди и сзади — Claude смотрит на неё перед тем, как закончить */
  function picture(model) {
    var b = KIT.toBook(model), all = [].concat.apply([], b.steps.map(function (s) { return s.parts; }));
    return LD.loadAll(all.filter(function (it) { return !it.path; }).map(function (it) { return it.id; })).then(function (P) {
      return [0, 180].map(function (turn) {
        var im = LD.snapshot(all.filter(function (it) { return it.path || P[it.id]; }), P, { width: 900, height: 700, lat: b.look.lat, lon: b.look.lon + turn, pad: 0.05, ground: true });
        var c = document.createElement('canvas'); c.width = 900; c.height = 700;
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 700); g.drawImage(im, 0, 0);
        return c.toDataURL('image/jpeg', 0.85).split(',')[1];
      });
    });
  }
  var aiCtl = null;
  function askClaude(text) {
    if (aiCtl) aiCtl.abort();
    var ctl = aiCtl = new AbortController(), token = ++S.token;
    clearPages();
    $('.ask-go').disabled = true;
    $('#askHint').innerHTML = 'Claude собирает «' + esc(text) + '». Сложная модель занимает несколько минут. <button type="button" class="linkbtn" id="aiStop">Остановить</button>';
    $('#askHint').classList.remove('warn');
    var done = function () { if (aiCtl === ctl) aiCtl = null; $('.ask-go').disabled = false; };
    AI.generate(text, { signal: ctl.signal, picture: picture, onStatus: function (t) { if (token === S.token) setStatus(t, true); } }).then(function (r) {
      done(); if (token !== S.token) return;
      S.ai = { model: r.model, check: r.check, request: text }; S.imported = null;
      $('#askHint').textContent = 'Claude собрал модель' + (r.rounds > 1 ? ' с ' + r.rounds + '-й попытки' : '') + ', и она прошла проверку сайта.';
      renderKinds(); renderOpts(); generate();
    }, function (e) {
      done(); if (token !== S.token) return;
      if (e && e.best) {
        S.ai = { model: e.best.model, check: e.best.check, request: text }; S.imported = null;
        $('#askHint').textContent = e.message + ' Показываю лучший вариант — проверь его перед сборкой.';
        $('#askHint').classList.add('warn');
        renderKinds(); renderOpts(); generate(); return;
      }
      setStatus('', false);
      $('#askHint').textContent = (e && e.message) || String(e); $('#askHint').classList.add('warn');
    });
  }
  function askHint() {
    return AI.hasKey() ? 'Напиши, что собрать. Claude придумает модель из набора WeDo 2.0 и инструкцию к ней.' :
      'Напиши словами или выбери модель ниже. Чтобы собирать что угодно, добавь ключ Claude в <a href="settings.html">Настройках</a>.';
  }

  /* смена передачи меняет механизм — название из запроса больше не подходит */
  function b0(e) { var b = e.target.closest('[data-key]'); return b && b.dataset.key === 'drive'; }

  /* ---------- Запуск ---------- */
  function init() {
    $('#btnBack').innerHTML = W.icon('left', 26) + '<span>Меню</span>';
    $('#btnPdf').innerHTML = W.icon('down', 26) + '<span>Скачать PDF</span>';
    $('#btnSave').innerHTML = W.icon('star', 22) + '<span>В мои</span>';
    $('#btnRandom').innerHTML = W.icon('dice', 24) + '<span>Удиви меня</span>';
    $('#btnImport').innerHTML = W.icon('folder', 24) + '<span>Своя модель</span>';
    document.querySelector('.ask-go').innerHTML = W.icon('right', 28);
    var q = new URLSearchParams(location.search);
    if (q.get('lib') && LIB.info(q.get('lib'))) { S.lib = q.get('lib'); S.opts = { dist: q.get('dist') !== '0' }; }
    else if (q.get('kind') && MODELS.has(q.get('kind'))) {
      var qo = {};
      try { qo = JSON.parse(q.get('o') || '{}'); } catch (e) { qo = {}; }
      var nk = MODELS.normalize(q.get('kind'), qo);
      S.lib = null; S.kind = nk.kind; S.opts = nk.opts;
    }
    renderKinds(); renderOpts();
    $('#askHint').innerHTML = askHint();
    if (AI.hasKey()) $('#askText').placeholder = 'например: дракон, который машет хвостом';
    $('#askHint').addEventListener('click', function (e) { if (e.target.id === 'aiStop' && aiCtl) { aiCtl.abort(); S.token++; aiCtl = null; $('.ask-go').disabled = false; setStatus('', false); $('#askHint').textContent = 'Остановлено.'; } });

    $('#ask').addEventListener('submit', function (e) {
      e.preventDefault();
      var t = $('#askText').value.trim(); if (!t) return;
      if (AI.hasKey()) { askClaude(t); if (document.activeElement) document.activeElement.blur(); return; }
      var dist = !/без\s+(датчик|сенсор)/i.test(t), hint = $('#askHint'), key = LIB.find(t), r = key ? null : MODELS.parseRequest(t);
      if (r && r.kind !== 'bench') { r = null; key = 'rover'; }
      if (!key && !r) {
        hint.innerHTML = 'Такой модели у меня пока нет. Есть ' + LIB.all().map(function (d) { return d.name.toLowerCase(); }).join(', ') + '. Чтобы собирать что угодно, добавь ключ Claude в <a href="settings.html">Настройках</a>.';
        hint.classList.add('warn'); return;
      }
      hint.classList.remove('warn');
      S.imported = null; S.ai = null;
      if (key) { S.lib = key; S.opts = { dist: dist }; hint.textContent = 'Ближе всего к запросу — «' + LIB.info(key).title + '»' + (dist ? ' с датчиком расстояния.' : ' без датчиков.'); }
      else { S.lib = null; S.kind = r.kind; S.opts = r.opts; hint.textContent = 'Собираю учебный стенд: ' + MODELS.describe(r.kind, MODELS.build(r.kind, r.opts).opts) + '.'; }
      renderKinds(); renderOpts(); generate();
      if (document.activeElement) document.activeElement.blur();
    });
    $('#kinds').addEventListener('click', function (e) {
      var b = e.target.closest('[data-kind], [data-lib]'); if (!b) return;
      var lib = b.dataset.lib || null;
      if (lib === S.lib && !S.imported && !S.ai) return;
      S.imported = null; S.ai = null; S.lib = lib; S.opts = lib ? { dist: true } : {};
      renderKinds(); renderOpts(); generate();
    });
    $('#bopts').addEventListener('click', function (e) {
      if (e.target.closest('#aiAgain') && S.ai) { askClaude(S.ai.request + ' (другой вариант, не такой, как раньше)'); return; }
      var tg = e.target.closest('[data-toggle]');
      if (e.target.closest('[data-key]') && b0(e)) delete S.opts.title;
      if (tg) { var key = tg.dataset.toggle; S.opts[key] = S.lib ? !S.opts[key] : !curOpts()[key]; renderOpts(); regen(); return; }
      var b = e.target.closest('[data-key]'); if (!b) return;
      var v = b.classList.contains('bswb') ? +b.dataset.val : JSON.parse(b.dataset.val);
      S.opts[b.dataset.key] = v;
      renderOpts(); regen();
    });
    $('#btnPdf').addEventListener('click', downloadPdf);
    $('#btnSave').addEventListener('click', saveMine);
    $('#btnImport').addEventListener('click', importFile);
    $('#btnRandom').addEventListener('click', randomModel);

    try { generate(); } catch (e) { setStatus('Этот браузер не умеет рисовать 3D (WebGL).', false); }
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* без офлайна */ }); });
  }
  init();
})();

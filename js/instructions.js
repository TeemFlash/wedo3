/* WeDo 3.0 — раздел «Инструкции»: готовые модели и мои, просмотр по шагам, PDF */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  function ready(d) {
    var m = LIB.get(d.key, { dist: true }), n = m.parts.length, k = m.steps.filter(function (s) { return !s.twin; }).length;
    return { title: d.title, note: d.short + (d.speed ? ', ' + String(d.speed).replace('.', ',') + ' м/с' : ''), meta: n + ' ' + BOOK.plural(n, 'деталь', 'детали', 'деталей') + ' · ' + k + ' ' + BOOK.plural(k, 'шаг', 'шага', 'шагов'), pic: 'icons/lib/' + d.key + '.webp', src: { lib: d.key, opts: { dist: true } } };
  }
  var RACE = LIB.all().filter(function (d) { return d.group === 'race'; }).map(ready), READY = LIB.all().filter(function (d) { return d.group !== 'race'; }).map(ready);
  var SMALL = [
    { title: 'Понижающая передача', note: 'Колесо медленнее мотора, но сильнее', src: { kind: 'bench', opts: { drive: 'down', dist: true } } },
    { title: 'Двойная понижающая', note: 'В 9 раз медленнее мотора', src: { kind: 'bench', opts: { drive: 'double', dist: false } } },
    { title: 'Повышающая передача', note: 'Колесо быстрее мотора', src: { kind: 'bench', opts: { drive: 'up', dist: true } } },
    { title: 'Промежуточная шестерёнка', note: 'Колесо крутится в ту же сторону', src: { kind: 'bench', opts: { drive: 'idler', dist: false } } },
    { title: 'Конические шестерёнки', note: 'Поворот вращения на 90°', src: { kind: 'bench', opts: { drive: 'bevel', dist: true } } },
    { title: 'Червячная передача', note: 'Очень медленно и сильно', src: { kind: 'bench', opts: { drive: 'worm', dist: false } } }
  ];
  SMALL.forEach(function (r) { r.src.opts.title = r.title; });
  var LISTS = { race: RACE, ready: READY, small: SMALL };

  function toast(t, ms) {
    var el = $('#toast'); el.textContent = t; el.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, ms || 2500);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function when(t) {
    var d = new Date(t);
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + ', ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }

  /* ---------- Карточки ---------- */
  var picQueue = [];
  function card(item, i, list) {
    return '<button type="button" class="card" data-list="' + list + '" data-i="' + i + '">' +
      '<span class="pic" data-pic="' + list + i + '">' + (item.pic ? '<img alt="" src="' + item.pic + '">' : '') + '</span><b>' + esc(item.title) + '</b><small>' + esc(item.note || when(item.at)) + '</small>' +
      (item.meta ? '<small class="meta">' + item.meta + '</small>' : '') +
      (list === 'mine' ? '<span class="del" role="button" tabindex="0" data-del="' + i + '" aria-label="Удалить">' + W.icon('trash', 22) + '</span>' : '') + '</button>';
  }
  function render() {
    var mine = BOOK.mine();
    $('#mine').innerHTML = mine.length ? mine.map(function (m, i) { return card(m, i, 'mine'); }).join('') :
      '<p class="empty">Пока пусто. Открой <a href="build.html">генератор</a>, придумай модель и скачай PDF — она появится здесь.</p>';
    Object.keys(LISTS).forEach(function (k) { $('#' + k).innerHTML = LISTS[k].map(function (r, i) { return card(r, i, k); }).join(''); });
    picQueue = mine.map(function (m, i) { return ['mine' + i, m.src]; }).concat(SMALL.map(function (r, i) { return ['small' + i, r.src]; }));
    pics();
  }
  /* картинки рисуются по одной, чтобы страница не подвисала */
  var picCache = {};
  function pics() {
    var job = picQueue.shift(); if (!job) return;
    var key = JSON.stringify(job[1]).slice(0, 4000);
    var el = document.querySelector('[data-pic="' + job[0] + '"]');
    var done = function (url) { if (el && url) el.innerHTML = '<img alt="" src="' + url + '">'; setTimeout(pics, 0); };
    if (picCache[key]) return done(picCache[key]);
    BOOK.preview(job[1], 400, 300).then(function (cv) { picCache[key] = cv.toDataURL('image/png'); done(picCache[key]); })
      .catch(function () { done(null); });
  }

  /* ---------- Просмотр по шагам ---------- */
  var V = { pages: [], i: 0, token: 0, title: '', src: null };
  function open(item) {
    var token = ++V.token;
    BOOK.release(V.pages); V.pages = []; V.i = 0; V.title = item.title; V.src = item.src;
    $('#viewer').hidden = false;
    $('#vTitle').textContent = item.title;
    $('#vPdf').disabled = true;
    $('#vPage').hidden = true;
    $('#vEdit').hidden = !(item.src.kind || item.src.lib);
    if (item.src.lib) $('#vEdit').href = 'build.html?lib=' + item.src.lib + '&dist=' + (item.src.opts && item.src.opts.dist ? 1 : 0);
    else if (item.src.kind) $('#vEdit').href = 'build.html?kind=' + item.src.kind + '&o=' + encodeURIComponent(JSON.stringify(item.src.opts || {}));
    $('#vStatus').textContent = 'Готовлю инструкцию…';
    upd();
    BOOK.make(item.src, {
      stale: function () { return token !== V.token; },
      onProgress: function (i, n) { if (!V.pages.length) $('#vStatus').textContent = 'Рисую страницы: ' + i + ' из ' + n; },
      onPage: function (p) { if (token !== V.token) { BOOK.release([p]); return; } V.pages.push(p); if (V.pages.length === 1) draw(); upd(); }
    }).then(function (r) {
      if (!r || token !== V.token) return;
      V.pages = r.pages; V.title = r.model.title;
      $('#vPdf').disabled = false; draw(); upd();
    }).catch(function (e) { if (token === V.token) $('#vStatus').textContent = 'Не получилось: ' + (e && e.message || e); });
    $('#vNext').focus();
  }
  function close() { V.token++; $('#viewer').hidden = true; $('#vPage').hidden = true; BOOK.release(V.pages); V.pages = []; render(); }
  function draw() {
    var p = V.pages[V.i]; if (!p) return;
    var im = $('#vPage');
    im.src = p.url; im.alt = 'Страница ' + (V.i + 1); im.hidden = false; $('#vStatus').textContent = '';
  }
  function upd() {
    var n = V.pages.length, ready = !$('#vPdf').disabled;
    $('#vCount').textContent = n ? (V.i + 1) + ' / ' + (ready ? n : n + '…') : '';
    $('#vPrev').disabled = V.i <= 0;
    $('#vNext').disabled = V.i >= n - 1;
  }
  function go(d) {
    var j = Math.max(0, Math.min(V.pages.length - 1, V.i + d));
    if (j !== V.i) { V.i = j; draw(); upd(); }
  }

  function init() {
    $('#btnBack').innerHTML = W.icon('left', 26) + '<span>Меню</span>';
    $('#btnGen').innerHTML = W.icon('wand', 24) + '<span>Генератор</span>'; $('#btnGen').setAttribute('aria-label', 'Генератор');
    $('#vClose').innerHTML = W.icon('close', 28);
    $('#vEdit').innerHTML = W.icon('wand', 22) + '<span>Изменить</span>'; $('#vEdit').setAttribute('aria-label', 'Изменить');
    $('#vPdf').innerHTML = W.icon('down', 24) + '<span>PDF</span>';
    $('#vPrev').innerHTML = W.icon('left', 40);
    $('#vNext').innerHTML = W.icon('right', 40);
    render();
    document.addEventListener('click', function (e) {
      var d = e.target.closest('[data-del]');
      if (d) {
        e.stopPropagation();
        var m = BOOK.mine()[+d.dataset.del];
        if (m) { BOOK.forget(m.key); render(); toast('Удалено'); }
        return;
      }
      var c = e.target.closest('.card');
      if (c) open(c.dataset.list === 'mine' ? BOOK.mine()[+c.dataset.i] : LISTS[c.dataset.list][+c.dataset.i]);
    });
    $('#vClose').addEventListener('click', close);
    $('#vPrev').addEventListener('click', function () { go(-1); });
    $('#vNext').addEventListener('click', function () { go(1); });
    $('#vPdf').addEventListener('click', function () {
      BOOK.pdf(V.pages, V.title).then(function () { BOOK.remember(V.src, V.title); toast('PDF скачан'); }).catch(function () { toast('Не получилось сделать PDF'); });
    });
    document.addEventListener('keydown', function (e) {
      if ($('#viewer').hidden) return;
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      if (e.key === 'Escape') close();
    });
    /* листание пальцем */
    var sx = null;
    $('#vStage').addEventListener('pointerdown', function (e) { sx = e.clientX; });
    $('#vStage').addEventListener('pointerup', function (e) {
      if (sx == null) return;
      var dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    });
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* без офлайна */ }); });
  }
  init();
})();

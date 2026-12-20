/* WeDo 3.0 — раздел «Инструкции»: готовые модели и мои, просмотр по шагам, PDF */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var READY = [
    { title: 'Машинка-разведчик', note: 'Мотор, хаб и датчик расстояния', src: { kind: 'car', opts: {} } },
    { title: 'Гоночная машинка', note: 'Синяя, со спойлером, без датчика', src: { kind: 'car', opts: { color: 1, accent: 0, wheel: 14, dist: false } } },
    { title: 'Машинка с пультом', note: 'Управляй наклоном пульта', src: { kind: 'car', opts: { color: 14, accent: 72, dist: false, tilt: true, spoiler: false } } },
    { title: 'Вентилятор', note: 'Шестерёнка на моторе и датчик', src: { kind: 'fan', opts: {} } },
    { title: 'Карусель', note: 'Колесо крутится на моторе', src: { kind: 'fan', opts: { rotor: 'wheel', color: 2, accent: 14, dist: false } } },
    { title: 'Вертушка с пультом', note: 'Скорость меняется наклоном', src: { kind: 'fan', opts: { color: 25, accent: 1, rotor: 'gear24', dist: false, tilt: true } } },
    { title: 'Домик с сигнализацией', note: 'Хаб и датчик рядом с домом', src: { kind: 'house', opts: { hub: true, dist: true } } },
    { title: 'Башня', note: 'Высокая, в полоску', src: { kind: 'house', opts: { w: 4, d: 4, h: 9, door: false, color: 15, accent: 4, roof: 4, stripes: true } } },
    { title: 'Домик', note: 'Без электроники', src: { kind: 'house', opts: { color: 14, roof: 4, base: 2 } } }
  ];
  READY.forEach(function (r) { r.src.opts.title = r.title; });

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
      '<span class="pic" data-pic="' + list + i + '"></span><b>' + esc(item.title) + '</b><small>' + esc(item.note || when(item.at)) + '</small>' +
      (list === 'mine' ? '<span class="del" role="button" tabindex="0" data-del="' + i + '" aria-label="Удалить">' + W.icon('trash', 22) + '</span>' : '') + '</button>';
  }
  function render() {
    var mine = BOOK.mine();
    $('#mine').innerHTML = mine.length ? mine.map(function (m, i) { return card(m, i, 'mine'); }).join('') :
      '<p class="empty">Пока пусто. Открой <a href="build.html">генератор</a>, придумай модель и скачай PDF — она появится здесь.</p>';
    $('#ready').innerHTML = READY.map(function (r, i) { return card(r, i, 'ready'); }).join('');
    picQueue = mine.map(function (m, i) { return ['mine' + i, m.src]; }).concat(READY.map(function (r, i) { return ['ready' + i, r.src]; }));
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
    V.pages = []; V.i = 0; V.title = item.title; V.src = item.src;
    $('#viewer').hidden = false;
    $('#vTitle').textContent = item.title;
    $('#vPdf').disabled = true;
    $('#vCanvas').hidden = true;
    $('#vEdit').hidden = !item.src.kind;
    if (item.src.kind) $('#vEdit').href = 'build.html?kind=' + item.src.kind + '&o=' + encodeURIComponent(JSON.stringify(item.src.opts || {}));
    $('#vStatus').textContent = 'Готовлю инструкцию…';
    upd();
    BOOK.make(item.src, {
      stale: function () { return token !== V.token; },
      onProgress: function (i, n) { if (!V.pages.length) $('#vStatus').textContent = 'Рисую страницы: ' + i + ' из ' + n; },
      onPage: function (p) { V.pages.push(p); if (V.pages.length === 1) draw(); upd(); }
    }).then(function (r) {
      if (!r || token !== V.token) return;
      V.pages = r.pages; V.title = r.model.title;
      $('#vPdf').disabled = false; draw(); upd();
    }).catch(function (e) { if (token === V.token) $('#vStatus').textContent = 'Не получилось: ' + (e && e.message || e); });
    $('#vNext').focus();
  }
  function close() { V.token++; $('#viewer').hidden = true; render(); }
  function draw() {
    var p = V.pages[V.i]; if (!p) return;
    var cv = $('#vCanvas');
    cv.getContext('2d').drawImage(p.c, 0, 0);
    cv.hidden = false; $('#vStatus').textContent = '';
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
    $('#btnGen').innerHTML = W.icon('wand', 24) + '<span>Генератор</span>';
    $('#vClose').innerHTML = W.icon('close', 28);
    $('#vEdit').innerHTML = W.icon('wand', 22) + '<span>Изменить</span>';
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
      if (c) open(c.dataset.list === 'mine' ? BOOK.mine()[+c.dataset.i] : READY[+c.dataset.i]);
    });
    $('#vClose').addEventListener('click', close);
    $('#vPrev').addEventListener('click', function () { go(-1); });
    $('#vNext').addEventListener('click', function () { go(1); });
    $('#vPdf').addEventListener('click', function () {
      try { BOOK.pdf(V.pages, V.title); BOOK.remember(V.src, V.title); toast('PDF скачан'); } catch (e) { toast('Не получилось сделать PDF'); }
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

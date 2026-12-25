/* WeDo 3.0 — настройки */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var PROG = 'wedo3.v1';
  function prog() { try { return JSON.parse(localStorage.getItem(PROG)) || {}; } catch (e) { return {}; } }
  function toast(t, ms) {
    var el = $('#toast'); el.textContent = t; el.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, ms || 2200);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function seg(name, items, val) {
    return '<div class="seg" role="radiogroup">' + items.map(function (it) {
      return '<button type="button" role="radio" aria-checked="' + (it[0] === val) + '" class="' + (it[0] === val ? 'on' : '') + '" data-set="' + name + '" data-val="' + esc(JSON.stringify(it[0])) + '">' + it[1] + '</button>';
    }).join('') + '</div>';
  }
  function row(title, hint, ctrl) { return '<div class="set-row"><div class="lbl"><b>' + title + '</b><span>' + hint + '</span></div>' + ctrl + '</div>'; }
  function render() {
    var s = BOOK.settings(), p = prog(), n = BOOK.mine().length;
    $('#set').innerHTML =
      '<section class="sec"><h2>Программирование</h2><div class="set-list">' +
        row('Уровень', 'Сколько блоков видно в палитре', seg('level', W.LEVELS.map(function (l) { return [l.n, l.name]; }), p.level || 1)) +
      '</div></section>' +
      '<section class="sec"><h2>Инструкции</h2><div class="set-list">' +
        row('Выделять новые детали', 'Детали с прошлых шагов становятся бледнее', seg('ghost', [[false, 'Нет'], [true, 'Да']], s.ghost)) +
        row('Качество PDF', 'Высокое — картинки чётче, но файл больше', seg('quality', [['normal', 'Обычное'], ['high', 'Высокое']], s.quality)) +
        row('Имя автора', 'Пишется на обложке инструкции', '<input type="text" id="author" maxlength="40" placeholder="Например, Тимур" value="' + esc(s.author) + '">') +
      '</div></section>' +
      aiSection() +
      '<section class="sec"><h2>Данные на этом устройстве</h2><div class="set-list">' +
        row('Мои инструкции', n ? 'Сохранено: ' + n : 'Пока пусто', '<button type="button" class="danger" data-danger="mine"' + (n ? '' : ' disabled') + '>Удалить все</button>') +
        row('Программа', 'Начать программу с чистого листа', '<button type="button" class="danger" data-danger="prog">Очистить</button>') +
      '</div></section>' +
      '<section class="sec"><h2>О приложении</h2><p class="about">WeDo 3.0 — программирование робота WeDo 2.0 для детей. ' +
        '3D-модели деталей взяты из <a href="https://library.ldraw.org" target="_blank" rel="noopener">библиотеки LDraw</a> по лицензии ' +
        '<a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">CC BY 2.0</a>, <a href="parts/CREDITS.txt" target="_blank">авторы деталей</a>. ' +
        'LEGO и WeDo — товарные знаки LEGO Group, которая не связана с этим приложением.</p></section>';
  }
  /* Claude собирает модели в генераторе инструкций. Ключ хранится только на этом устройстве. */
  function aiSection() {
    var a = AI.settings();
    return '<section class="sec"><h2>Claude в генераторе инструкций</h2><div class="set-list">' +
      row('Ключ Claude API', a.key ? 'Ключ сохранён на этом устройстве' : 'С ключом Claude сам придумывает модель по любому запросу',
        '<span class="keyrow"><input type="password" id="aiKey" autocomplete="off" spellcheck="false" placeholder="sk-ant-…" value="' + esc(a.key) + '">' +
        '<button type="button" class="chk" id="aiCheck"' + (a.key ? '' : ' disabled') + '>Проверить</button></span>') +
      row('Старание', 'Дольше думает — меньше ошибок, но дороже', seg('aiEffort', [['medium', 'Быстро'], ['high', 'Хорошо'], ['xhigh', 'Лучше всего']], a.effort)) +
      '</div><p class="about">Ключ создаётся на <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">console.anthropic.com</a>. ' +
      'Он хранится только в этом браузере и отправляется только в Anthropic. Каждая модель оплачивается с баланса ключа: по оценке от 1 до 3 долларов и 5–15 минут работы, ' +
      'больше, если Claude долго исправляет ошибки. Без ключа в генераторе есть 4 готовые сложные модели.</p></section>';
  }
  function checkKey() {
    var b = $('#aiCheck'); b.disabled = true; b.textContent = 'Проверяю…';
    import(new URL('js/vendor/anthropic.mjs', document.baseURI).href).then(function (m) {
      var client = new m.default({ apiKey: AI.settings().key, dangerouslyAllowBrowser: true, maxRetries: 0 });
      return client.models.retrieve(AI.MODEL).catch(function (e) { if (e && (e.status === 404 || e.status === 403)) return client.models.retrieve(AI.SPARE); throw e; });
    }).then(function () { toast('Ключ работает', 2500); }, function (e) {
      toast(e && e.status === 401 ? 'Ключ не подошёл' : e && e.status === 404 ? 'Ключу недоступны модели Claude Opus' : 'Не получилось проверить: ' + ((e && e.message) || e), 4000);
    }).then(function () { b.disabled = false; b.textContent = 'Проверить'; });
  }
  var armed = null;
  function init() {
    $('#btnBack').innerHTML = W.icon('left', 26) + '<span>Меню</span>';
    render();
    $('#set').addEventListener('click', function (e) {
      var b = e.target.closest('[data-set]');
      if (b) {
        var key = b.dataset.set, val = JSON.parse(b.dataset.val);
        if (key === 'level') {
          var p = prog(); p.level = val; if (!p.rows) p.rows = [];
          try { localStorage.setItem(PROG, JSON.stringify(p)); } catch (x) { /* нет места */ }
        } else if (key === 'aiEffort') { var a = AI.settings(); a.effort = val; AI.saveSettings(a); }
        else { var s = BOOK.settings(); s[key] = val; BOOK.saveSettings(s); }
        render(); toast('Сохранено'); return;
      }
      if (e.target.closest('#aiCheck')) { checkKey(); return; }
      var d = e.target.closest('[data-danger]');
      if (d) {
        /* опасная кнопка срабатывает со второго нажатия */
        if (armed !== d.dataset.danger) {
          armed = d.dataset.danger; d.classList.add('armed'); d.textContent = 'Нажми ещё раз';
          setTimeout(function () { if (armed === d.dataset.danger) { armed = null; render(); } }, 4000);
          return;
        }
        armed = null;
        if (d.dataset.danger === 'mine') { try { localStorage.removeItem('wedo3.instructions'); } catch (x) { /* ок */ } toast('Мои инструкции удалены'); }
        else { var q = prog(); try { localStorage.setItem(PROG, JSON.stringify({ rows: [], level: q.level || 1 })); } catch (x) { /* ок */ } toast('Программа очищена'); }
        render();
      }
    });
    $('#set').addEventListener('change', function (e) {
      if (e.target.id !== 'aiKey') return;
      var a = AI.settings(), had = !!a.key; a.key = e.target.value.trim(); AI.saveSettings(a);
      if (!!a.key !== had) render();
      toast(a.key ? 'Ключ сохранён на этом устройстве' : 'Ключ удалён');
    });
    $('#set').addEventListener('input', function (e) {
      if (e.target.id === 'aiKey') { var c = $('#aiCheck'); if (c) c.disabled = !e.target.value.trim(); }
      if (e.target.id !== 'author') return;
      var s = BOOK.settings(); s.author = e.target.value.trim(); BOOK.saveSettings(s);
    });
  }
  init();
})();

/* WeDo 3.0 — интерфейс: программа, палитра, окно настройки блока, панель хаба */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var STORE = 'wedo3.v1';
  var MAX_ROWS = 4;

  var S = { rows: [W.makeRow()], level: 1, cat: 'motor', active: 0 };
  var undoStack = [];

  /* ---------- Сохранение ---------- */
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(STORE));
      if (d && Array.isArray(d.rows) && d.rows.length) {
        S.rows = d.rows.filter(function (r) { return r.blocks && r.blocks.length && W.BLOCKS[r.blocks[0].type]; });
        S.rows.forEach(function (r) { r.blocks = r.blocks.filter(function (b) { return W.BLOCKS[b.type]; }); });
        if (!S.rows.length) S.rows = [W.makeRow()];
      }
      /* уровень могли поменять в настройках, даже если программы ещё нет */
      if (d && d.level) S.level = d.level;
    } catch (e) { /* начинаем с чистого листа */ }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ rows: S.rows, level: S.level })); } catch (e) { /* нет места */ }
  }
  function snapshot() {
    undoStack.push(JSON.stringify({ rows: S.rows, active: S.active }));
    if (undoStack.length > 60) undoStack.shift();
    updateUndo();
  }
  function mutate(fn) { snapshot(); fn(); save(); renderProgram(); }
  function undo() {
    if (!undoStack.length) return;
    var d = JSON.parse(undoStack.pop());
    S.rows = d.rows; S.active = Math.min(d.active, S.rows.length - 1);
    save(); renderProgram(); updateUndo();
    toast('Отменено');
  }
  function updateUndo() { $('#btnUndo').disabled = !undoStack.length; }

  /* ---------- Хаб и исполнитель ---------- */
  var hub = new W.Hub();
  var missingShown = {};
  var engine = new W.Engine(hub, {
    onActive: function (id, on) {
      if (!id) return;
      var el = document.querySelector('#program .brick[data-id="' + id + '"]');
      if (el) el.classList.toggle('running', on);
    },
    onArmed: function (id, on) {
      var el = document.querySelector('#program .brick[data-id="' + id + '"]');
      if (el) el.classList.toggle('armed', on);
    },
    onClear: function () {
      document.querySelectorAll('#program .running, #program .armed').forEach(function (el) { el.classList.remove('running', 'armed'); });
    },
    onState: function (on) {
      $('#btnStart').classList.toggle('on', on);
      if (on) missingShown = {};
    },
    onMissing: function (kind) {
      if (missingShown[kind]) return;
      missingShown[kind] = true;
      toast(kind === 'distance' ? 'Подключи к хабу датчик расстояния' : 'Подключи к хабу датчик наклона', 4000);
    }
  });

  /* ---------- Кирпичик-блок ---------- */
  function brickHTML(b, where, extra) {
    var def = W.BLOCKS[b.type];
    var color = W.catColor(def.cat);
    var cls = 'brick' + (def.trigger ? ' trigger' : '') + (extra || '');
    var text = where === 'palette' ? (def.short || def.label) : (W.paramText(b) || def.short || def.label);
    var dot = '';
    if (def.param && def.param.kind === 'color') dot = '<i class="dot" style="background:' + W.COLORS[b.p].css + '"></i>';
    if (def.param && def.param.kind === 'note') dot = '<i class="dot" style="background:' + W.NOTES[b.p].c + '"></i>';
    if (def.param && def.param.kind === 'tilt' && where !== 'palette') dot = W.icon(b.p, 14);
    var aria = def.label + (where === 'program' && def.param ? ', ' + W.paramText(b) : '');
    return '<button type="button" class="' + cls + '" style="--c:' + color + '" data-type="' + b.type + '" data-id="' + (b.id || '') + '" aria-label="' + aria + '">' +
      '<span class="b-ico">' + W.icon(def.icon, 40) + '</span>' +
      '<span class="b-pill">' + dot + '<span>' + text + '</span></span></button>';
  }

  /* ---------- Программа ---------- */
  function renderProgram() {
    var html = '';
    var programEmpty = S.rows.every(function (r) { return r.blocks.length <= 1; });
    S.rows.forEach(function (row, ri) {
      var after = false;
      var bricks = row.blocks.map(function (b) {
        var h = brickHTML(b, 'program', after ? ' ghosted' : '');
        if (b.type === 'forever') after = true;
        return h;
      }).join('');
      var active = ri === S.active;
      html += '<div class="row' + (active ? ' active' : '') + '" data-row="' + ri + '">' +
        '<div class="track">' + bricks +
        '<button type="button" class="slot" data-slot="' + ri + '" aria-label="Добавлять блоки в эту строку">' + W.icon('plus', 28) + '</button>' +
        (active && programEmpty ? '<p class="hint">Нажми на блок внизу, и он встанет сюда</p>' : '') +
        '</div></div>';
    });
    if (S.rows.length < MAX_ROWS) {
      html += '<button type="button" class="addrow" id="addRow">' + W.icon('plus', 22) + '<span>Новая строка</span></button>';
    }
    $('#program').innerHTML = html;
  }

  function findBlock(id) {
    for (var r = 0; r < S.rows.length; r++)
      for (var i = 0; i < S.rows[r].blocks.length; i++)
        if (S.rows[r].blocks[i].id === id) return { ri: r, bi: i, b: S.rows[r].blocks[i] };
    return null;
  }

  function addToActive(type) {
    var b = W.makeBlock(type);
    if (S.active >= S.rows.length) S.active = S.rows.length - 1;
    mutate(function () { S.rows[S.active].blocks.push(b); });
    var el = document.querySelector('#program .brick[data-id="' + b.id + '"]');
    if (el) { el.classList.add('pop'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  /* ---------- Палитра ---------- */
  function renderLevels() {
    $('#levels').innerHTML = W.LEVELS.map(function (l) {
      var stars = '';
      for (var i = 0; i < l.n; i++) stars += W.icon('star', 16);
      var on = l.n === S.level;
      return '<button type="button" role="radio" aria-checked="' + on + '" class="lvl' + (on ? ' on' : '') + '" data-level="' + l.n + '">' +
        '<span class="stars">' + stars + '</span><span class="lvl-name">' + l.name + '</span></button>';
    }).join('');
  }

  function renderPalette() {
    $('#cats').innerHTML = W.CATS.map(function (c) {
      var on = c.id === S.cat;
      return '<button type="button" class="cat' + (on ? ' on' : '') + '" data-cat="' + c.id + '" style="--c:' + c.color + '" aria-pressed="' + on + '">' +
        W.icon(c.icon, 26) + '<span>' + c.name + '</span></button>';
    }).join('');
    var types = Object.keys(W.BLOCKS).filter(function (t) {
      var d = W.BLOCKS[t];
      return d.cat === S.cat && d.level <= S.level;
    });
    $('#shelf').innerHTML = types.map(function (t) { return brickHTML({ type: t, p: W.BLOCKS[t].param ? W.BLOCKS[t].param.def : null }, 'palette'); }).join('');
    $('#shelf').style.setProperty('--c', W.catColor(S.cat));
    $('#trash').innerHTML = W.icon('trash', 40) + '<span>Отпусти, чтобы убрать</span>';
  }

  /* ---------- Перетаскивание и нажатия ---------- */
  var drag = null, justDragged = false;

  function onDown(e) {
    if (e.button && e.button !== 0) return;
    if (!$('#sheetWrap').hidden) return;
    var brick = e.target.closest('.brick');
    if (!brick) return;
    var src = brick.closest('#shelf') ? 'palette' : (brick.closest('#program') ? 'program' : null);
    if (!src) return;
    drag = { src: src, el: brick, type: brick.dataset.type, id: brick.dataset.id, x: e.clientX, y: e.clientY, started: false,
      movable: !(src === 'program' && W.BLOCKS[brick.dataset.type].trigger) };
  }

  function onMove(e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.started) {
      if (!drag.movable || dx * dx + dy * dy < 120) return;
      startDrag(e);
    }
    e.preventDefault();
    drag.ghost.style.transform = 'translate(' + (e.clientX - drag.ox) + 'px,' + (e.clientY - drag.oy) + 'px) rotate(-3deg) scale(1.08)';
    showTarget(findTarget(e.clientX, e.clientY));
  }

  function startDrag(e) {
    drag.started = true;
    var r = drag.el.getBoundingClientRect();
    drag.ox = drag.x - r.left; drag.oy = drag.y - r.top;
    var g = drag.el.cloneNode(true);
    g.classList.add('ghost');
    g.classList.remove('running', 'pop');
    g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
    document.body.appendChild(g);
    drag.ghost = g;
    if (drag.src === 'program') {
      drag.el.classList.add('dragging');
      document.body.classList.add('dragging-program');
    }
    document.body.classList.add('is-dragging');
    if (e) drag.ghost.style.transform = 'translate(' + (e.clientX - drag.ox) + 'px,' + (e.clientY - drag.oy) + 'px)';
  }

  function findTarget(x, y, d) {
    d = d || drag;
    var el = document.elementFromPoint(x, y);
    if (!el) return null;
    if (d.src === 'program' && el.closest('#palette')) return { trash: true };
    if (!el.closest('#program')) return null;
    var rowEl = el.closest('.row');
    if (!rowEl) {
      var best = null, bestD = Infinity;
      document.querySelectorAll('#program .row').forEach(function (r) {
        var b = r.getBoundingClientRect();
        var d = y < b.top ? b.top - y : (y > b.bottom ? y - b.bottom : 0);
        if (d < bestD) { bestD = d; best = r; }
      });
      if (!best || bestD > 60) return null;
      rowEl = best;
    }
    var ri = +rowEl.dataset.row;
    var bricks = Array.prototype.filter.call(rowEl.querySelectorAll('.brick'), function (b) { return b.dataset.id !== d.id; });
    var idx = bricks.length;
    for (var k = 1; k < bricks.length; k++) {
      var r = bricks[k].getBoundingClientRect();
      if (y < r.top - 8 || (y <= r.bottom + 8 && x < r.left + r.width / 2)) { idx = k; break; }
    }
    return { ri: ri, idx: idx, before: idx < bricks.length ? bricks[idx] : null, rowEl: rowEl };
  }

  function showTarget(t) {
    document.querySelectorAll('.ins-before, .ins-end').forEach(function (el) { el.classList.remove('ins-before', 'ins-end'); });
    $('#palette').classList.toggle('trash-hot', !!(t && t.trash));
    if (!t || t.trash) return;
    if (t.before) t.before.classList.add('ins-before');
    else t.rowEl.classList.add('ins-end');
  }

  function onUp(e) {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.started) return; // нажатие обработает событие click
    justDragged = true; setTimeout(function () { justDragged = false; }, 0);
    var t = findTarget(e.clientX, e.clientY, d);
    endDrag(d);
    if (!t) return;
    if (t.trash) {
      mutate(function () { var f = findBlock(d.id); if (f) S.rows[f.ri].blocks.splice(f.bi, 1); });
      return;
    }
    mutate(function () {
      var b;
      if (d.src === 'program') {
        var f = findBlock(d.id);
        b = S.rows[f.ri].blocks.splice(f.bi, 1)[0];
      } else b = W.makeBlock(d.type);
      S.rows[t.ri].blocks.splice(Math.max(1, t.idx), 0, b);
      S.active = t.ri;
      d.newId = b.id;
    });
    var el = document.querySelector('#program .brick[data-id="' + d.newId + '"]');
    if (el) el.classList.add('pop');
  }

  function endDrag(d) {
    if (d.ghost) d.ghost.remove();
    if (d.el) d.el.classList.remove('dragging');
    document.body.classList.remove('is-dragging', 'dragging-program');
    $('#palette').classList.remove('trash-hot');
    showTarget(null);
  }

  function onCancel() { if (drag) { endDrag(drag); drag = null; } }

  function tap(d) {
    if (d.src === 'palette') addToActive(d.type);
    else openBlockSheet(d.id);
  }

  /* ---------- Окно настройки ---------- */
  var sheetSnap = false, sheetId = null, sheetOnClose = null;

  function openSheet(html, onClose) {
    $('#sheet').innerHTML = html;
    $('#sheetWrap').hidden = false;
    sheetSnap = false; sheetOnClose = onClose || null;
    var f = $('#sheet').querySelector('[data-focus]') || $('#sheet').querySelector('button');
    if (f) f.focus();
  }
  function closeSheet() {
    if ($('#sheetWrap').hidden) return;
    $('#sheetWrap').hidden = true;
    sheetId = null;
    if (sheetOnClose) sheetOnClose();
  }
  function sheetChange(fn) {
    if (!sheetSnap) { snapshot(); sheetSnap = true; }
    fn(); save(); renderProgram();
  }

  function paramEditor(b) {
    var def = W.BLOCKS[b.type];
    if (!def.param) return '';
    var p = def.param, v = b.p;
    if (p.kind === 'num') {
      return '<div class="num">' +
        '<button type="button" class="step" data-step="-1" aria-label="Меньше">−</button>' +
        '<output class="num-val">' + p.fmt(v) + '</output>' +
        '<button type="button" class="step" data-step="1" aria-label="Больше">+</button></div>' +
        '<div class="chips">' + p.presets.map(function (x) {
          return '<button type="button" class="chip' + (x === v ? ' on' : '') + '" data-set="' + x + '">' + p.fmt(x) + '</button>';
        }).join('') + '</div>';
    }
    if (p.kind === 'color') {
      return '<div class="swatches">' + W.COLORS.map(function (c, i) {
        return '<button type="button" class="sw' + (i === v ? ' on' : '') + '" data-set="' + i + '" style="--s:' + c.css + '" aria-label="' + c.name + '"><span>' + c.name + '</span></button>';
      }).join('') + '</div>';
    }
    if (p.kind === 'note') {
      return '<div class="xylo">' + W.NOTES.map(function (n, i) {
        return '<button type="button" class="bar' + (i === v ? ' on' : '') + '" data-set="' + i + '" style="--s:' + n.c + ';--h:' + (100 - i * 6) + '%" aria-label="' + n.n + '"><span>' + n.n + '</span></button>';
      }).join('') + '</div>';
    }
    if (p.kind === 'tilt') {
      return '<div class="tilts">' + W.TILTS.map(function (t) {
        return '<button type="button" class="opt' + (t.id === v ? ' on' : '') + '" data-set="' + t.id + '">' + W.icon(t.id, 34) + '<span>' + t.name + '</span></button>';
      }).join('') + '</div>';
    }
    if (p.kind === 'dir') {
      return '<div class="tilts">' +
        '<button type="button" class="opt' + (v === 'cw' ? ' on' : '') + '" data-set="cw">' + W.icon('cw', 34) + '<span>По часовой</span></button>' +
        '<button type="button" class="opt' + (v === 'ccw' ? ' on' : '') + '" data-set="ccw">' + W.icon('ccw', 34) + '<span>Против часовой</span></button></div>';
    }
    return '';
  }

  function openBlockSheet(id) {
    var f = findBlock(id);
    if (!f) return;
    sheetId = id;
    var b = f.b, def = W.BLOCKS[b.type];
    var html = '<div class="sh-head">' + brickHTML(b, 'program', ' big') +
      '<div><h2>' + def.label + '</h2><p>' + def.hint + '</p></div>' +
      '<button type="button" class="x" data-act="close" aria-label="Закрыть">' + W.icon('close', 28) + '</button></div>';
    if (def.trigger && S.level >= 3) {
      html += '<div class="trig-pick">' + ['start', 'onNear', 'onTilt'].map(function (t) {
        var d = W.BLOCKS[t];
        return '<button type="button" class="opt' + (t === b.type ? ' on' : '') + '" data-trig="' + t + '" style="--c:' + W.START_COLOR + '">' + W.icon(d.icon, 34) + '<span>' + d.label + '</span></button>';
      }).join('') + '</div>';
    }
    html += '<div class="sh-body">' + paramEditor(b) + '</div><div class="sh-actions">';
    if (def.trigger) {
      html += '<button type="button" class="act try" data-act="tryrow">' + W.icon('play', 26) + '<span>Запустить строку</span></button>';
      if (S.rows.length > 1) html += '<button type="button" class="act del" data-act="delrow">' + W.icon('trash', 24) + '<span>Убрать строку</span></button>';
    } else {
      html += '<button type="button" class="act try" data-act="try">' + W.icon('play', 26) + '<span>Попробовать</span></button>' +
        '<button type="button" class="act del" data-act="del">' + W.icon('trash', 24) + '<span>Убрать</span></button>';
    }
    html += '<button type="button" class="act done" data-act="close" data-focus>Готово</button></div>';
    openSheet(html);
  }

  function refreshBlockSheet() { if (sheetId) { var keep = sheetSnap; openBlockSheet(sheetId); sheetSnap = keep; } }

  function onSheetClick(e) {
    if (e.target === $('#sheetWrap')) { closeSheet(); return; }
    var btn = e.target.closest('button');
    if (!btn) return;
    var act = btn.dataset.act;
    if (act === 'close') { closeSheet(); return; }

    if (btn.dataset.example !== undefined) {
      var ex = W.EXAMPLES[+btn.dataset.example];
      engine.stop(true);
      mutate(function () { S.rows = W.buildExample(ex); S.active = 0; });
      if (S.level < ex.level) { S.level = ex.level; save(); renderLevels(); renderPalette(); }
      closeSheet(); toast('Открыт пример «' + ex.name + '»'); return;
    }
    if (act === 'new') { engine.stop(true); mutate(function () { S.rows = [W.makeRow()]; S.active = 0; }); closeSheet(); toast('Новая программа. Старую можно вернуть кнопкой «Отменить»', 3500); return; }
    if (act === 'export') { exportFile(); return; }
    if (act === 'import') { importFile(); return; }
    if (act === 'connect') { closeSheet(); connectHub(); return; }
    if (act === 'install') { closeSheet(); doInstall(); return; }

    var f = sheetId && findBlock(sheetId);
    if (!f) return;
    var b = f.b, def = W.BLOCKS[b.type];

    if (act === 'try') { engine.tryBlock(b); return; }
    if (act === 'del') { var id = b.id; closeSheet(); mutate(function () { var g = findBlock(id); S.rows[g.ri].blocks.splice(g.bi, 1); }); return; }
    if (act === 'tryrow') { closeSheet(); engine.runRowOnce(S.rows[f.ri]); return; }
    if (act === 'delrow') { var ri = f.ri; closeSheet(); mutate(function () { S.rows.splice(ri, 1); S.active = Math.min(S.active, S.rows.length - 1); }); return; }

    if (btn.dataset.trig) {
      var nt = btn.dataset.trig;
      if (nt !== b.type) sheetChange(function () { b.type = nt; b.p = W.BLOCKS[nt].param ? W.BLOCKS[nt].param.def : null; });
      refreshBlockSheet(); return;
    }
    if (btn.dataset.step) {
      var p = def.param;
      var nv = Math.round((b.p + p.step * +btn.dataset.step) * 10) / 10;
      nv = Math.max(p.min, Math.min(p.max, nv));
      if (nv !== b.p) sheetChange(function () { b.p = nv; });
      refreshBlockSheet(); return;
    }
    if (btn.dataset.set !== undefined) {
      var raw = btn.dataset.set;
      var val = def.param.kind === 'tilt' || def.param.kind === 'dir' ? raw : +raw;
      sheetChange(function () { b.p = val; });
      if (def.param.kind === 'note') hub.tone(W.NOTES[val], 300);
      refreshBlockSheet();
    }
  }


  /* ---------- Пульт: управление без программы ---------- */
  var remote = { open: false, power: 8, held: null };
  function openRemote() {
    engine.stop(true);
    sheetId = null;
    var pw = '';
    for (var i = 1; i <= 10; i++) pw += '<button type="button" class="pw' + (i <= remote.power ? ' on' : '') + '" data-rpower="' + i + '" aria-label="Сила ' + i + '"></button>';
    var html = '<div class="sh-head"><div><h2>Пульт</h2><p>Держи кнопку, и мотор крутится. Отпустил — остановился. Программа не нужна.</p></div>' +
      '<button type="button" class="x" data-act="close" aria-label="Закрыть">' + W.icon('close', 28) + '</button></div>' +
      '<div class="remote">' +
        '<div class="r-motor">' +
          '<button type="button" class="hold" data-hold="-1" aria-label="Мотор против часовой">' + W.icon('ccw', 56) + '<span>Против</span></button>' +
          '<button type="button" class="hold" data-hold="1" aria-label="Мотор по часовой">' + W.icon('cw', 56) + '<span>По часовой</span></button>' +
        '</div>' +
        '<div class="r-power"><span class="r-lbl">' + W.icon('power', 22) + 'Сила <b id="rPowerVal">' + remote.power + '</b></span><div class="pws">' + pw + '</div></div>' +
        '<div class="r-light"><span class="r-lbl">' + W.icon('bulb', 22) + 'Свет</span><div class="r-sw">' +
          W.COLORS.map(function (c, i) { return '<button type="button" class="rsw" data-rled="' + i + '" style="--s:' + c.css + '" aria-label="' + c.name + '"></button>'; }).join('') +
        '</div></div>' +
        '<div class="r-sound"><span class="r-lbl">' + W.icon('note', 22) + 'Звук</span><div class="xylo small">' +
          W.NOTES.map(function (n, i) { return '<button type="button" class="bar" data-rnote="' + i + '" style="--s:' + n.c + ';--h:' + (100 - i * 6) + '%" aria-label="' + n.n + '"><span>' + n.n + '</span></button>'; }).join('') +
        '</div></div>' +
      '</div>' +
      '<p class="r-keys">На клавиатуре: стрелки влево и вправо крутят мотор, пробел останавливает.</p>';
    openSheet(html, function () { remoteRelease(); remote.open = false; $('#sheet').classList.remove('wide'); $('#sheetWrap').classList.remove('beside-hub'); });
    $('#sheet').classList.add('wide'); $('#sheetWrap').classList.add('beside-hub');
    remote.open = true;
  }
  function remoteHold(dir) {
    remote.held = dir;
    hub.motor(dir * remote.power * 10);
    document.querySelectorAll('.hold').forEach(function (b) { b.classList.toggle('on', +b.dataset.hold === dir); });
  }
  function remoteRelease() {
    if (remote.held === null) return;
    remote.held = null;
    hub.brake();
    document.querySelectorAll('.hold.on').forEach(function (b) { b.classList.remove('on'); });
  }
  function onRemoteDown(e) {
    if (!remote.open) return;
    var h = e.target.closest('[data-hold]');
    if (h) { e.preventDefault(); try { h.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } remoteHold(+h.dataset.hold); }
  }
  function onRemoteClick(e) {
    if (!remote.open) return;
    var b;
    if ((b = e.target.closest('[data-rpower]'))) {
      remote.power = +b.dataset.rpower;
      document.querySelectorAll('.pw').forEach(function (x) { x.classList.toggle('on', +x.dataset.rpower <= remote.power); });
      $('#rPowerVal').textContent = remote.power;
      if (remote.held !== null) hub.motor(remote.held * remote.power * 10);
    } else if ((b = e.target.closest('[data-rled]'))) {
      hub.led(W.COLORS[+b.dataset.rled]);
    } else if ((b = e.target.closest('[data-rnote]'))) {
      hub.tone(W.NOTES[+b.dataset.rnote], 300);
    }
  }

  /* ---------- Меню: примеры, файл ---------- */
  function openMenu() {
    sheetId = null;
    var html = '<div class="sh-head"><div><h2>Мои программы</h2><p>Программа сохраняется сама. Начни новую или открой пример.</p></div>' +
      '<button type="button" class="x" data-act="close" aria-label="Закрыть">' + W.icon('close', 28) + '</button></div>' +
      '<div class="examples"><button type="button" class="ex new" data-act="new">' + W.icon('plus', 34) + '<span>Новая программа</span></button>' +
      W.EXAMPLES.map(function (ex, i) {
        var stars = ''; for (var k = 0; k < ex.level; k++) stars += W.icon('star', 14);
        var first = ex.rows[0].slice(1, 5).map(function (it) {
          var t = typeof it === 'string' ? it : it[0];
          return '<i style="background:' + W.catColor(W.BLOCKS[t].cat) + '">' + W.icon(W.BLOCKS[t].icon, 18) + '</i>';
        }).join('');
        return '<button type="button" class="ex" data-example="' + i + '"><span class="ex-blocks">' + first + '</span><span class="ex-name">' + ex.name + '</span><span class="ex-stars">' + stars + '</span></button>';
      }).join('') + '</div>' +
      '<div class="sh-actions">' + (standalone ? '' : '<button type="button" class="act try" data-act="install">Установить на телефон</button>') +
      '<button type="button" class="act" data-act="export">Сохранить в файл</button>' +
      '<button type="button" class="act" data-act="import">Открыть файл</button></div>';
    openSheet(html);
  }

  function exportFile() {
    var blob = new Blob([JSON.stringify({ app: 'wedo3', v: 1, level: S.level, rows: S.rows }, null, 1)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'программа-wedo3.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast('Файл сохранён');
  }
  function importFile() {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = function () {
      var file = inp.files[0]; if (!file) return;
      file.text().then(function (txt) {
        var d = JSON.parse(txt);
        if (!d || !Array.isArray(d.rows)) throw new Error('bad');
        var rows = d.rows.map(function (r) {
          return { id: W.newId(), blocks: r.blocks.filter(function (b) { return W.BLOCKS[b.type]; }).map(function (b) { return { id: W.newId(), type: b.type, p: b.p }; }) };
        }).filter(function (r) { return r.blocks.length && W.BLOCKS[r.blocks[0].type].trigger; });
        if (!rows.length) throw new Error('empty');
        engine.stop(true);
        mutate(function () { S.rows = rows.slice(0, MAX_ROWS); S.active = 0; });
        closeSheet(); toast('Программа открыта');
      }).catch(function () { toast('Этот файл не похож на программу WeDo 3.0', 3500); });
    };
    inp.click();
  }

  /* ---------- Панель хаба ---------- */
  var KIND_NAME = { motor: 'Мотор', distance: 'Датчик расстояния', tilt: 'Датчик наклона' };
  var KIND_ICON = { motor: 'gear', distance: 'near', tilt: 'tilt' };
  var builtMode = null;

  function buildHubPanel() {
    builtMode = hub.mode;
    var real = hub.mode === 'ble', busy = hub.mode === 'connecting';
    var segs = '';
    for (var i = 0; i < 10; i++) segs += '<i></i>';
    var html = '<div class="conn ' + hub.mode + '">' +
      '<div class="conn-text"><b>' + (real ? hub.name : busy ? 'Подключаю…' : 'Симулятор') + '</b>' +
      '<span>' + (real ? 'Хаб подключён' : busy ? 'Нажми зелёную кнопку на хабе' : 'Робот не подключён. Программа работает на экране') + '</span></div>' +
      '<button type="button" class="connbtn" id="btnConnect"' + (busy ? ' disabled' : '') + '>' + W.icon('bt', 22) + '<span>' + (real ? 'Отключить' : 'Подключить хаб') + '</span></button></div>' +

      '<div class="hubviz"><svg viewBox="0 0 220 148" aria-hidden="true">' +
      '<rect x="20" y="22" width="120" height="92" rx="18" class="hub-body"/>' +
      '<circle cx="80" cy="54" r="15" class="hub-led" id="hubLed"/>' +
      '<rect x="44" y="84" width="24" height="16" rx="4" class="hub-port"/><rect x="92" y="84" width="24" height="16" rx="4" class="hub-port"/>' +
      '<text x="56" y="96" class="hub-pn">1</text><text x="104" y="96" class="hub-pn">2</text>' +
      '<g transform="translate(178 66)"><circle r="30" class="wheel-rim"/><g class="wheel" id="wheel"><path d="M0-24V24M-24 0H24M-17-17 17 17M-17 17 17-17" class="wheel-spoke"/><circle r="7" class="wheel-hub"/></g></g>' +
      '<path d="M140 66h8" class="hub-cable"/>' +
      '<text x="80" y="138" class="hub-lbl">Хаб</text><text x="178" y="138" class="hub-lbl">Мотор</text>' +
      '</svg><div class="note-bubble" id="noteBubble"></div></div>' +

      (real ? '<ul class="ports">' + [0, 1].map(function (i) {
        var k = hub.ports[i];
        return '<li>' + '<b>' + (i + 1) + '</b>' + (k ? W.icon(KIND_ICON[k], 20) + '<span>' + KIND_NAME[k] + '</span>' : '<span class="muted">Пусто</span>') + '</li>';
      }).join('') + '</ul>' : '') +

      '<div class="sensor"><div class="s-head">' + W.icon('near', 22) + '<span>Расстояние</span><output id="distVal"></output></div>' +
      '<div class="meter" id="distMeter">' + segs + '</div>' +
      (real ? '' : '<input type="range" min="0" max="10" step="1" id="distRange" aria-label="Расстояние до датчика"><div class="range-labels"><span>близко</span><span>далеко</span></div>') +
      '</div>' +

      '<div class="sensor"><div class="s-head">' + W.icon('tilt', 22) + '<span>Наклон</span><output id="tiltVal"></output></div>' +
      '<div class="tiltpad' + (real ? ' readonly' : '') + '">' +
      '<button type="button" data-tilt="up" aria-label="Наклон вперёд">' + W.icon('up', 22) + '</button>' +
      '<button type="button" data-tilt="left" aria-label="Наклон влево">' + W.icon('left', 22) + '</button>' +
      '<button type="button" data-tilt="flat" aria-label="Ровно"><i></i></button>' +
      '<button type="button" data-tilt="right" aria-label="Наклон вправо">' + W.icon('right', 22) + '</button>' +
      '<button type="button" data-tilt="down" aria-label="Наклон назад">' + W.icon('down', 22) + '</button>' +
      '</div></div>';
    $('#hubpanel').innerHTML = html;
    updateHubPanel();
  }

  var TILT_RU = { flat: 'ровно', up: 'вперёд', down: 'назад', left: 'влево', right: 'вправо' };
  function updateHubPanel() {
    if (builtMode !== hub.mode || (hub.mode === 'ble' && JSON.stringify(hub.ports) !== builtPorts)) {
      builtPorts = JSON.stringify(hub.ports);
      buildHubPanel(); return;
    }
    var st = hub.state;
    var led = $('#hubLed');
    if (led) { led.style.fill = st.led; led.style.filter = st.led === W.COLORS[0].css ? 'none' : 'drop-shadow(0 0 8px ' + st.led + ')'; }
    var wheel = $('#wheel');
    if (wheel) {
      var m = st.motor;
      if (m === 0) wheel.style.animationPlayState = 'paused';
      else {
        wheel.style.animationDuration = (2.2 - Math.abs(m) / 100 * 1.8).toFixed(2) + 's';
        wheel.style.animationDirection = m > 0 ? 'normal' : 'reverse';
        wheel.style.animationPlayState = 'running';
      }
    }
    var nb = $('#noteBubble');
    if (nb) { nb.textContent = st.tone || ''; nb.classList.toggle('on', !!st.tone); }
    var hasD = hub.hasSensor('distance'), hasT = hub.hasSensor('tilt');
    $('#distVal').textContent = hasD ? st.distance : 'нет датчика';
    var segs = $('#distMeter').children;
    for (var i = 0; i < segs.length; i++) segs[i].classList.toggle('on', hasD && i < st.distance);
    $('#distMeter').classList.toggle('near', hasD && st.distance < 4);
    var dr = $('#distRange'); if (dr && document.activeElement !== dr) dr.value = st.distance;
    var tn = hub.tiltName();
    $('#tiltVal').textContent = hasT ? TILT_RU[tn] : 'нет датчика';
    document.querySelectorAll('.tiltpad button').forEach(function (b) { b.classList.toggle('on', hasT && b.dataset.tilt === tn); });
  }
  var builtPorts = '';

  async function connectHub() {
    if (hub.mode === 'ble') { engine.stop(); hub.disconnect(); return; }
    if (!W.Hub.bluetoothAvailable()) {
      openSheet('<div class="sh-head"><div><h2>Bluetooth недоступен</h2><p>Открой эту страницу в Google Chrome или Microsoft Edge на компьютере, планшете Android или Chromebook. Пока можно писать программы в симуляторе.</p></div>' +
        '<button type="button" class="x" data-act="close" aria-label="Закрыть">' + W.icon('close', 28) + '</button></div>' +
        '<div class="sh-actions"><button type="button" class="act done" data-act="close" data-focus>Понятно</button></div>');
      return;
    }
    try {
      await hub.connect();
      toast('Хаб подключён');
    } catch (err) {
      if (err && err.name === 'NotFoundError') return; // окно выбора закрыли
      if (err && err.name === 'SecurityError') {
        openSheet('<div class="sh-head"><div><h2>Здесь Bluetooth закрыт</h2><p>В этом окне браузер не даёт подключаться к роботу. Открой файл index.html в Google Chrome или Microsoft Edge, и кнопка заработает.</p></div>' +
          '<button type="button" class="x" data-act="close" aria-label="Закрыть">' + W.icon('close', 28) + '</button></div>' +
          '<div class="sh-actions"><button type="button" class="act done" data-act="close" data-focus>Понятно</button></div>');
        return;
      }
      console.warn(err);
      toast('Не получилось подключиться. Нажми кнопку на хабе, чтобы он замигал, и попробуй ещё раз', 5000);
    }
  }

  /* ---------- Мелочи ---------- */
  var toastTimer;
  function toast(msg, ms) {
    var t = $('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, ms || 2200);
  }

  function setLevel(n) {
    S.level = n; save(); renderLevels(); renderPalette();
    toast('Уровень ' + n + ': ' + W.LEVELS[n - 1].name);
  }

  /* ---------- Запуск ---------- */
  function init() {
    load();
    $('#btnMenu').innerHTML = W.icon('folder', 28);
    $('#btnRemote').innerHTML = W.icon('pad', 30) + '<span>Пульт</span>';
    $('#btnHome').innerHTML = W.icon('home', 28);
    $('#btnUndo').innerHTML = W.icon('undo', 28) + '<span>Отменить</span>';
    $('#btnStart').innerHTML = W.icon('play', 40);
    $('#btnStop').innerHTML = W.icon('stop', 34);
    renderLevels(); renderPalette(); renderProgram(); updateUndo();
    buildHubPanel();
    hub.on(updateHubPanel);

    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove, { passive: false });
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);

    $('#btnStart').addEventListener('click', function () { if (document.activeElement) document.activeElement.blur(); engine.start(S.rows); });
    $('#btnStop').addEventListener('click', function () { engine.stop(); });
    $('#btnUndo').addEventListener('click', undo);
    $('#btnMenu').addEventListener('click', openMenu);
    $('#btnRemote').addEventListener('click', openRemote);
    $('#btnInstall').innerHTML = W.icon('down', 26) + '<span>Установить</span>';
    $('#btnInstall').addEventListener('click', doInstall);
    $('#sheet').addEventListener('pointerdown', onRemoteDown);
    $('#sheet').addEventListener('pointerup', remoteRelease);
    $('#sheet').addEventListener('pointercancel', remoteRelease);
    $('#sheet').addEventListener('lostpointercapture', remoteRelease);
    $('#sheet').addEventListener('click', onRemoteClick);
    $('#sheet').addEventListener('contextmenu', function (e) { if (e.target.closest('[data-hold]')) e.preventDefault(); });
    document.addEventListener('keyup', function (e) {
      if (remote.open && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) remoteRelease();
    });
    $('#levels').addEventListener('click', function (e) { var b = e.target.closest('.lvl'); if (b) setLevel(+b.dataset.level); });
    $('#cats').addEventListener('click', function (e) { var b = e.target.closest('.cat'); if (b) { S.cat = b.dataset.cat; renderPalette(); } });
    $('#program').addEventListener('click', function (e) {
      if (e.target.closest('#addRow')) {
        mutate(function () { S.rows.push(W.makeRow()); S.active = S.rows.length - 1; });
        return;
      }
      var row = e.target.closest('.row');
      if (row && !e.target.closest('.brick')) {
        var ri = +row.dataset.row;
        if (ri !== S.active) { S.active = ri; renderProgram(); }
        if (e.target.closest('.slot')) {
          var shelf = $('#shelf'); shelf.classList.remove('nudge'); void shelf.offsetWidth; shelf.classList.add('nudge');
        }
      }
    });
    $('#sheetWrap').addEventListener('click', onSheetClick);
    document.addEventListener('click', function (e) {
      var brick = e.target.closest && e.target.closest('.brick');
      if (!brick || justDragged || !$('#sheetWrap').hidden) return;
      if (brick.closest('#shelf')) tap({ src: 'palette', type: brick.dataset.type });
      else if (brick.closest('#program')) tap({ src: 'program', id: brick.dataset.id });
    });
    $('#hubpanel').addEventListener('click', function (e) {
      if (e.target.closest('#btnConnect')) connectHub();
      var t = e.target.closest('[data-tilt]');
      if (t && hub.mode !== 'ble') hub.simTilt(t.dataset.tilt === 'flat' ? 'flat' : t.dataset.tilt);
    });
    $('#hubpanel').addEventListener('input', function (e) { if (e.target.id === 'distRange') hub.simDistance(+e.target.value); });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeSheet(); return; }
      if (remote.open) {
        if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.repeat) { e.preventDefault(); remoteHold(e.key === 'ArrowRight' ? 1 : -1); }
        if (e.key === ' ') { e.preventDefault(); remoteRelease(); hub.brake(); }
        return;
      }
      if (!$('#sheetWrap').hidden) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
    });
  }

  /* ---------- Установка на телефон ---------- */
  var installPrompt = null;
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); installPrompt = e;
    if (!standalone) $('#btnInstall').hidden = false;
  });
  window.addEventListener('appinstalled', function () { installPrompt = null; $('#btnInstall').hidden = true; toast('WeDo 3.0 установлено'); });
  function doInstall() {
    if (installPrompt) {
      installPrompt.prompt();
      installPrompt.userChoice.then(function () { installPrompt = null; $('#btnInstall').hidden = true; });
      return;
    }
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var text = standalone ? 'Приложение уже установлено и открыто.' :
      ios ? 'На iPhone и iPad Safari не умеет подключаться к роботу. Установи бесплатный браузер Bluefy, открой в нём эту страницу и нажми «Поделиться» → «На экран Домой».' :
      'Открой меню браузера Chrome (три точки справа сверху) и выбери «Установить приложение» или «Добавить на главный экран». Если такого пункта нет, обнови Chrome и открой страницу ещё раз.';
    openSheet('<div class="sh-head"><div><h2>Установить на телефон</h2><p>' + text + '</p></div>' +
      '<button type="button" class="x" data-act="close" aria-label="Закрыть">' + W.icon('close', 28) + '</button></div>' +
      '<div class="sh-actions"><button type="button" class="act done" data-act="close" data-focus>Понятно</button></div>');
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* без офлайна */ }); });
  }

  init();
})();

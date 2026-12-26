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

  var S = { lib: 'loco', kind: 'bench', opts: { dist: true }, imported: null, ai: null, pages: [], title: '', token: 0, busy: false };

  function toast(t, ms) {
    var el = $('#toast'); el.textContent = t; el.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, ms || 2500);
  }

  /* ---------- Левая панель ---------- */
  function renderKinds() {
    var own = S.imported || S.ai;
    var last = '', html = LIB.all().map(function (d) {
      var head = d.group === last ? '' : '<p class="kinds-h">' + (d.group === 'race' ? 'Гоночные машины' : 'Звери и машины') + '</p>'; last = d.group;
      var on = !own && S.lib === d.key;
      return head + '<button type="button" class="kind pic' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-lib="' + d.key + '"><img alt="" src="icons/lib/' + d.key + '.webp"><span>' + d.name + '</span></button>';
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
      $('#bopts').innerHTML = '<div class="bopt"><span class="bopt-l">Запрос</span><p class="bfile">' + esc(a.request || 'То, что на фото') + '</p>' + (a.photo ? '<img class="bphoto" alt="Фото образца" src="' + a.photo.url + '">' : '') + '</div>' +
        '<div class="bopt"><span class="bopt-l">Как работает</span><p class="bfile">' + esc(a.model.how || '') + '</p></div>' +
        (info.warnings && info.warnings.length ? '<p class="bwarn">' + esc(info.warnings.slice(0, 2).join(' ')) + '</p>' : '') +
        '<div class="bchips"><button type="button" class="bchip" id="aiAgain">' + kicon('ai', 20) + ' Другой вариант</button></div>' + handsHtml();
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
        (d.sensors.length ? '<button type="button" class="bchip tog' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-toggle="dist"><i class="tick">' + (on ? W.icon('check', 18) : '') + '</i>Датчик расстояния</button>' : '') + '</div></div>' + handsHtml();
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
  /* ---------- Прочность и что было в руках у ребёнка ----------
     Расчёт — только оценка. Поэтому спрашиваем, что стало с моделью на деле: ответ уходит в память генератора (js/know.js) */
  var H = null;   /* что ответили про эту модель: null, 'ask' — выбирают, что отвалилось, или готовый текст */
  function hands() { return S.ai ? { title: S.ai.model.title, strong: S.ai.model.strong, motor: S.ai.model.motor, weak: S.ai.weak, ride: S.ai.model.ride } : S.lib ? { title: LIB.info(S.lib).title, strong: LIB.info(S.lib).strong, motor: LIB.info(S.lib).motor, weak: LIB.info(S.lib).weak, ride: LIB.info(S.lib).speed && { speed: LIB.info(S.lib).speed, pull: LIB.info(S.lib).pull } } : null; }
  function handsModel() { return S.ai ? S.ai.model : LIB.get(S.lib, { dist: !!S.opts.dist }); }
  /* крупные части модели, которые ребёнок назовёт сам: голова, хвост, колесо. У готовых моделей их знает zone в js/lib/*.js, у моделей Claude — верстак */
  function zones(m) {
    var out = [], by = {}, sub = {}, d = S.ai ? null : LIB.info(S.lib);
    m.steps.forEach(function (s) { s.parts.forEach(function (id) { sub[id] = s.sub || ''; }); });
    m.parts.forEach(function (q) {
      var n = q.on ? '' : q.zone || (d && d.zone ? d.zone(q.part, q.pos[0] / 20, q.pos[2] / 20, -q.pos[1] / 8, sub[q.id]) : '') || sub[q.id]; if (!n) return;
      if (!by[n]) out.push(by[n] = { name: n, ids: {} }); by[n].ids[q.id] = 1;
    });
    return out;
  }
  function handsHtml() {
    var h = hands(), b; if (!h) return '';
    if (H === 'ask') b = '<p class="bfile">Что отвалилось?</p><div class="bchips">' + zones(handsModel()).map(function (u, i) { return '<button type="button" class="bchip" data-broke="' + i + '">' + esc(u.name) + '</button>'; }).join('') + '<button type="button" class="bchip" data-broke="-1">Другая деталь</button><button type="button" class="bchip" data-hands="back">Отмена</button></div>';
    else if (H) b = '<p class="bfile">' + esc(H) + '</p>';
    else b = '<div class="bchips"><button type="button" class="bchip" data-hands="fine">Держится крепко</button><button type="button" class="bchip" data-hands="broke">Что-то отвалилось</button><button type="button" class="bchip" data-hands="motor">Мотор не тянет</button><button type="button" class="bchip" data-hands="wire">Провод не помещается</button>' + (S.ai ? '<button type="button" class="bchip" data-hands="like">Нравится, запомни</button>' : '') + '</div>';
    return (h.strong ? '<div class="bopt"><span class="bopt-l">Прочность</span><div class="firm" role="img" aria-label="Прочность ' + h.strong + ' из 100"><i style="width:' + h.strong + '%"></i></div><p class="bfile">' + h.strong + ' из 100 по расчёту.' + (h.weak ? ' ' + esc(h.weak) : '') + '</p></div>' : '') +
      (h.motor ? '<div class="bopt"><span class="bopt-l">Нагрузка на мотор</span><div class="firm" role="img" aria-label="Мотор нагружен на ' + h.motor + ' процентов"><i style="width:' + h.motor + '%"></i></div><p class="bfile">' + h.motor + '% его предельной силы по расчёту, остальное — запас.</p></div>' : '') +
      speedHtml(h) +
      '<div class="bopt"><span class="bopt-l">Уже собрали из деталей?</span>' + b + '</div>';
  }
  /* скорость по ровному полу; у гоночных машин рядом видно остальные */
  function speedHtml(h) {
    var r = h.ride, n = function (v) { return String(v).replace('.', ','); }, d = S.ai || !S.lib ? null : LIB.info(S.lib), t; if (!r || !r.speed) return '';
    t = Math.round(3 / r.speed);
    return '<div class="bopt"><span class="bopt-l">Скорость</span>' + (d && d.group === 'race' ? LIB.all().filter(function (q) { return q.group === 'race'; }).sort(function (a, b) { return b.speed - a.speed; }).map(function (q) {
      return '<div class="lap' + (q.key === d.key ? ' on' : '') + '"><span>' + esc(q.name) + '</span><div class="firm"><i style="width:' + Math.round(q.speed * 100) + '%"></i></div><b>' + n(q.speed) + '</b></div>'; }).join('') : '') +
      '<p class="bfile">' + n(r.speed) + ' м/с по расчёту: 3 метра за ' + t + ' ' + BOOK.plural(t, 'секунду', 'секунды', 'секунд') + '. Сила тяги ' + r.pull + ' г.</p></div>';
  }
  function handsClick(b) {
    var h = hands(), v = b.dataset.hands, m, u, part, sum; if (!h) return;
    if (v === 'broke') H = 'ask';
    else if (v === 'back') H = null;
    else if (v === 'motor') { KNOW.failed('motor', h.title); H = 'Запомнил. В следующих моделях оставлю мотору больше запаса. Проверь ещё батарейки: на севших мотор слабеет.'; }
    else if (v === 'wire') { KNOW.failed('wire', h.title); H = 'Запомнил. В следующих моделях оставлю проводам больше места.'; }
    else if (v === 'fine') { KNOW.fine(); H = 'Отлично, запомнил: так держится хорошо.'; }
    else if (v === 'like') { KNOW.like({ title: h.title, ask: S.ai.request, base: S.ai.base, strong: h.strong, rows: S.ai.rows }); H = 'Запомнил. Следующие модели Claude будет делать с оглядкой на эту.'; }
    else {
      m = handsModel(); u = zones(m)[+b.dataset.broke]; part = u ? function (q) { return u.ids[q.id]; } : null;
      try { sum = part && KNOW.grip(m, part); } catch (e) { sum = null; }
      KNOW.broke({ title: h.title, what: u ? u.name.toLowerCase() : 'мелкая деталь', sum: sum || (u ? {} : { stud: 1 }) });
      H = 'Запомнил' + (sum && KNOW.said(sum) ? ': ' + u.name.toLowerCase() + ' держится ' + KNOW.said(sum) + ', и на деле этого мало' : '') + '. Следующие модели проверю строже.';
    }
    renderOpts();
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
        S.imported = { name: f.name, ldr: txt, items: m.items }; S.ai = null; H = null;
        renderKinds(); renderOpts(); generate();
        toast('Модель открыта. Детали, которых нет в наборе, загрузятся из библиотеки LDraw', 4000);
      }).catch(function () { toast('Это не похоже на файл LDraw (.ldr или .mpd)', 3500); });
    };
    inp.click();
  }

  /* ---------- Случайная модель ---------- */
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function randomModel() {
    S.imported = null; S.ai = null; H = null;
    S.lib = pick(LIB.all().filter(function (d) { return d.key !== S.lib; })).key; S.opts = { dist: Math.random() < 0.7 };
    renderKinds(); renderOpts(); generate();
  }

  /* ---------- Claude собирает модель ---------- */
  /* Модель на верстаке с четырёх сторон на одной картинке. a: { model, stand, bad, big }; виноватые детали розовые,
     в углу каждого вида — куда идут x, z и h, чтобы Claude не путал стороны. Внизу два чёрных силуэта: по ним видно, похожа ли форма, даже без цвета */
  function picture(a) {
    var bad = {}; (a.bad || []).forEach(function (id) { bad[id] = 1; });
    var items = a.model.parts.map(function (q) { var m = q.pos.concat(KIT.parseRot(q.rot)); return { id: q.part, color: bad[q.id] ? 5 : q.color, m: a.stand ? KIT.stand(m) : m }; });
    var V = a.stand ? [['Спереди сбоку', 14, 32], ['Спереди', 6, 0], ['Сбоку', 6, 90], ['Сзади', 14, 212]] : [['Спереди сбоку', 20, 38], ['Спереди', 8, 0], ['Сбоку', 8, 90], ['Сзади сбоку', 24, 218]];
    var w = a.big ? 800 : 620, h = a.big ? 720 : 540, low = a.big ? 420 : 300;
    return LD.loadAll(items.map(function (it) { return it.id; })).then(function (P) {
      var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w * 2; c.height = h * 2 + low;
      items = items.filter(function (it) { return P[it.id]; });
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      V.forEach(function (v, i) {
        var X = (i % 2) * w, Y = (i >> 1) * h, R = LD.view(v[1], v[2]);
        g.drawImage(LD.snapshot(items, P, { width: w, height: h - 34, lat: v[1], lon: v[2], pad: 0.04 }), X, Y + 34);
        g.strokeStyle = '#c9d3df'; g.lineWidth = 2; g.strokeRect(X, Y, w, h);
        g.fillStyle = '#1d2b3a'; g.font = '700 22px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(v[0], X + 14, Y + 20);
        [['+x', [1, 0, 0], '#d42a2a'], ['+z', [0, 0, 1], '#1f63d0'], ['+h', [0, -1, 0], '#1c8a3a']].forEach(function (ax) {
          var d = a.stand ? KIT.standPoint(ax[1]) : ax[1], dx = 0, dy = 0, k;
          for (k = 0; k < 3; k++) { dx += R[0][k] * d[k]; dy -= R[1][k] * d[k]; }
          if (Math.sqrt(dx * dx + dy * dy) < 0.3) return;   /* ось смотрит прямо на нас */
          var x0 = X + 62, y0 = Y + h - 62;
          g.strokeStyle = g.fillStyle = ax[2]; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dx * 32, y0 + dy * 32); g.stroke();
          g.font = '700 18px sans-serif'; g.textAlign = 'center'; g.fillText(ax[0], x0 + dx * 47, y0 + dy * 47);
        });
      });
      [['Силуэт сбоку', 90], ['Силуэт спереди', 0]].forEach(function (v, i) {
        var im = LD.snapshot(items, P, { width: w, height: low - 34, lat: 2, lon: v[1], pad: 0.05 }), k = im.getContext('2d'), X = i * w, Y = h * 2;
        k.globalCompositeOperation = 'source-in'; k.fillStyle = '#111'; k.fillRect(0, 0, im.width, im.height);
        g.drawImage(im, X, Y + 34);
        g.strokeStyle = '#c9d3df'; g.lineWidth = 2; g.strokeRect(X, Y, w, low);
        g.fillStyle = '#1d2b3a'; g.font = '700 22px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(v[0], X + 14, Y + 20);
      });
      return [c.toDataURL('image/jpeg', 0.86).split(',')[1]];
    });
  }
  /* ---------- Фото образца: на что модель должна быть похожа ---------- */
  var photo = null;   /* { data: jpeg в base64, url } */
  function renderPhoto() {
    $('#askPhoto').innerHTML = photo ? '<div class="photo-on"><img alt="Фото образца" src="' + photo.url + '"><span>Claude построит модель похожей на это фото<button type="button" class="linkbtn" id="photoOff">Убрать фото</button></span></div>' :
      '<button type="button" class="photo-add" id="photoAdd">' + W.icon('camera', 26) + '<span>Добавить фото: на что должно быть похоже</span></button>';
  }
  /* уменьшаем до 1280 точек и сохраняем заново: так быстрее, дешевле, и в файле не остаётся места съёмки */
  function takePhoto(file) {
    if (!file) return;
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      var d = c.toDataURL('image/jpeg', 0.86); photo = { url: d, data: d.split(',')[1] }; renderPhoto();
      $('#askHint').classList.remove('warn');
      $('#askHint').innerHTML = AI.hasKey() ? 'Фото есть. Напиши, что это, или сразу нажми стрелку. Фото уйдёт только в Claude.' : 'Собрать по фото может только Claude. Добавь его ключ в <a href="settings.html">Настройках</a>.';
    };
    im.onerror = function () { URL.revokeObjectURL(url); toast('Этот файл не открылся как фото. Попробуй JPG или PNG.', 4000); };
    im.src = url;
  }

  var aiCtl = null;
  function askClaude(text, shot) {
    if (aiCtl) aiCtl.abort();
    var ctl = aiCtl = new AbortController(), token = ++S.token;
    clearPages();
    $('.ask-go').disabled = true;
    $('#askHint').innerHTML = 'Claude собирает ' + (text ? '«' + esc(text) + '»' + (shot ? ' по фото' : '') : 'то, что на фото') + '. Он строит по частям и смотрит на каждую. По оценке это 5–15 минут, не закрывай страницу. <button type="button" class="linkbtn" id="aiStop">Остановить</button>';
    $('#askHint').classList.remove('warn');
    var done = function () { if (aiCtl === ctl) aiCtl = null; $('.ask-go').disabled = false; };
    AI.generate(text, { signal: ctl.signal, photo: shot ? shot.data : '', picture: picture, onStatus: function (t) { if (token === S.token) setStatus(t, true); } }).then(function (r) {
      done(); if (token !== S.token) return;
      S.ai = { model: r.model, check: r.check, request: text, photo: shot || null, base: r.base, rows: r.rows, weak: frail(r) }; S.imported = null; H = null;
      var min = Math.max(1, Math.round(r.seconds / 60));
      $('#askHint').textContent = (r.unfinished ? r.unfinished + ' Показываю последний вариант, который прошёл проверку сайта.' :
        'Claude собрал модель за ' + min + ' ' + BOOK.plural(min, 'минуту', 'минуты', 'минут') + ', и она прошла проверку сайта.') + (r.added && r.added.length ? ' Слабые места сайт укрепил сам.' : '');
      $('#askHint').classList.toggle('warn', !!r.unfinished);
      renderKinds(); renderOpts(); generate();
    }, function (e) {
      done(); if (token !== S.token) return;
      setStatus('', false);
      $('#askHint').textContent = (e && e.message) || String(e); $('#askHint').classList.add('warn');
    });
  }
  /* самое слабое место модели от Claude — словами для взрослого рядом */
  function frail(r) {
    var w = r.strong && r.strong.weak.filter(function (x) { return x.v < 0.6; })[0]; if (!w) return '';
    var unit = {}; r.model.parts.forEach(function (q) { unit[q.id] = q.unit; });
    function name(P) { return MODELS.name(P.part).toLowerCase() + (unit[P.id] ? ' («' + unit[P.id] + '»)' : ''); }
    function whom(P) { return name(P).replace(/ая(?= )/g, 'ую').replace(/(пластин|балк|плитк|рейк|рамк|антенн|дуг|опор|втулк|шестерёнк|катушк|стойк|шин)а(?= |$)/, '$1у'); }   /* «круглая пластина 4×4» → «круглую пластину 4×4» */
    return 'Слабое место: ' + STRONG.say(w, name, r.strong.run.weight, whom);
  }
  function askHint() {
    return AI.hasKey() ? 'Напиши, что собрать. Claude придумает модель из набора ' + SETS.cur.name.replace('LEGO Education ', '') + ' и инструкцию к ней.' :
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

    renderPhoto();
    $('#askPhoto').addEventListener('click', function (e) {
      if (e.target.closest('#photoAdd')) $('#photoFile').click();
      if (e.target.closest('#photoOff')) { photo = null; renderPhoto(); $('#askHint').innerHTML = askHint(); }
    });
    $('#photoFile').addEventListener('change', function () { takePhoto(this.files[0]); this.value = ''; });
    document.addEventListener('paste', function (e) {
      var f = Array.prototype.filter.call((e.clipboardData && e.clipboardData.files) || [], function (x) { return /^image\//.test(x.type); })[0]; if (f) { e.preventDefault(); takePhoto(f); }
    });
    $('#askHint').addEventListener('click', function (e) {
      if (e.target.id === 'withPhoto') $('#photoFile').click();
      if (e.target.id === 'noPhoto') { var t = $('#askText').value.trim(); if (t) askClaude(t, null); }
    });

    $('#ask').addEventListener('submit', function (e) {
      e.preventDefault();
      var t = $('#askText').value.trim(); if (!t && !photo) return;
      if (AI.hasKey()) {
        if (document.activeElement) document.activeElement.blur();
        if (photo) { askClaude(t, photo); return; }
        /* сначала просим фото: по нему форма получается точнее, чем по одному слову */
        $('#askHint').classList.remove('warn');
        $('#askHint').innerHTML = 'Есть фото, на что должно быть похоже? С ним форма и цвета выйдут точнее. <span class="bchips"><button type="button" class="bchip on" id="withPhoto">Добавить фото</button><button type="button" class="bchip" id="noPhoto">Собрать без фото</button></span>';
        return;
      }
      if (!t) { $('#askHint').innerHTML = 'Собрать по фото может только Claude. Добавь его ключ в <a href="settings.html">Настройках</a>.'; $('#askHint').classList.add('warn'); return; }
      var dist = !/без\s+(датчик|сенсор)/i.test(t), hint = $('#askHint'), key = LIB.find(t), r = key ? null : MODELS.parseRequest(t);
      if (r && r.kind !== 'bench') { r = null; key = 'loco'; }
      if (!key && !r) {
        hint.innerHTML = 'Такой модели у меня пока нет. Есть ' + LIB.all().map(function (d) { return d.name.toLowerCase(); }).join(', ') + '. Чтобы собирать что угодно, добавь ключ Claude в <a href="settings.html">Настройках</a>.';
        hint.classList.add('warn'); return;
      }
      hint.classList.remove('warn');
      S.imported = null; S.ai = null; H = null;
      if (key) { S.lib = key; S.opts = { dist: dist }; hint.textContent = 'Ближе всего к запросу — «' + LIB.info(key).title + '»' + (!LIB.info(key).sensors.length ? '.' : dist ? ' с датчиком расстояния.' : ' без датчиков.'); }
      else { S.lib = null; S.kind = r.kind; S.opts = r.opts; hint.textContent = 'Собираю учебный стенд: ' + MODELS.describe(r.kind, MODELS.build(r.kind, r.opts).opts) + '.'; }
      renderKinds(); renderOpts(); generate();
      if (document.activeElement) document.activeElement.blur();
    });
    $('#kinds').addEventListener('click', function (e) {
      var b = e.target.closest('[data-kind], [data-lib]'); if (!b) return;
      var lib = b.dataset.lib || null;
      if (lib === S.lib && !S.imported && !S.ai) return;
      S.imported = null; S.ai = null; H = null; S.lib = lib; S.opts = lib ? { dist: true } : {};
      renderKinds(); renderOpts(); generate();
    });
    $('#bopts').addEventListener('click', function (e) {
      if (e.target.closest('#aiAgain') && S.ai) { askClaude(S.ai.request.replace(/ ?\(другой вариант.*$/, '') + ' (другой вариант, не такой, как раньше)', S.ai.photo); return; }
      var hb = e.target.closest('[data-hands], [data-broke]'); if (hb) { handsClick(hb); return; }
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

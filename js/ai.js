/* WeDo 3.0 — Claude собирает модель по запросу.
   Ключ Claude API хранится только на этом устройстве (localStorage) и уходит только на api.anthropic.com.
   Claude присылает модель через инструмент submit_model, сайт проверяет её (KIT.validate)
   и, если нашёл ошибки, возвращает их Claude на исправление. */
var AI = (function () {
  'use strict';
  var SKEY = 'wedo3.ai';
  var MODEL = 'claude-opus-5-5';
  var ROUNDS = 6;

  function settings() {
    var d = {};
    try { d = JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { d = {}; }
    return { key: d.key || '', effort: d.effort || 'high' };
  }
  function saveSettings(o) { try { localStorage.setItem(SKEY, JSON.stringify({ key: o.key || '', effort: o.effort || 'high' })); } catch (e) { /* нет места */ } }
  function hasKey() { return !!settings().key; }

  var sdk = null;
  function loadSdk() {
    if (!sdk) sdk = import(new URL('js/vendor/anthropic.mjs', document.baseURI).href).then(function (m) { return m.default; });
    return sdk;
  }

  /* ---------- Подсказка для Claude ---------- */
  function axisName(v) { var n = ['X', 'Y', 'Z'], i = v.map(Math.abs).indexOf(1); return (v[i] < 0 ? '-' : '+') + n[i]; }
  function rotTable() {
    return Object.keys(KIT.ROT).map(function (k) {
      var m = KIT.ROT[k], col = function (j) { return [m[j], m[3 + j], m[6 + j]]; };
      return k + ': локальная X → ' + axisName(col(0)) + ', Y → ' + axisName(col(1)) + ', Z → ' + axisName(col(2));
    }).join('\n');
  }
  function examples() {
    var list = [
      ['bench', { drive: 'down', dist: true, title: 'Понижающая передача' }, 'понижающая передача с датчиком расстояния'],
      ['bench', { drive: 'bevel', dist: true, title: 'Карусель' }, 'карусель'],
      ['bench', { drive: 'worm', dist: false, tilt: true, title: 'Лебёдка' }, 'лебёдка с пультом'],
      ['car', { drive: 'down', dist: false, title: 'Трактор' }, 'трактор']
    ];
    return list.map(function (e) {
      var m = MODELS.build(e[0], e[1]), j = KIT.fromBook(m);
      j.parts.forEach(function (p) { p.group = ''; });
      if (e[1].tilt) {
        var last = m.steps[m.steps.length - 1], ids = j.steps[j.steps.length - 1].parts;
        if (/пульт/.test(last.text)) { ids.forEach(function (id) { j.parts.filter(function (p) { return p.id === id; })[0].group = 'пульт'; }); j.steps[j.steps.length - 1].sub = true; }
      }
      j.steps.forEach(function (s) { if (s.sub == null) s.sub = false; });
      j.how = (m.finish || '').split('. ')[0] + '.';
      j.program = 'Мотор по часовой, затем стоп.';
      j.look = m.look;
      return 'Пример — «' + e[2] + '» (проходит проверку):\n' + JSON.stringify(j);
    }).join('\n\n');
  }
  function system() {
    return [
      'Ты конструктор LEGO Education WeDo 2.0. По просьбе ребёнка (7–10 лет) ты собираешь работающую модель из деталей ОДНОГО набора 45300 и пишешь к ней пошаговую инструкцию, как в настоящих инструкциях LEGO.',
      'Модель отдаёшь только вызовом инструмента submit_model. Сайт проверит модель и вернёт ошибки — исправь их и вызови submit_model снова. Пока модель не прошла проверку, не отвечай текстом без вызова инструмента.',
      '',
      '## Координаты',
      'Единицы LDraw (LDU): 1 шип = 20, высота кирпича = 24, пластины = 8. Ось Y направлена ВНИЗ: чем меньше y, тем выше деталь. X и Z — горизонталь.',
      'Деталь задаётся точкой pos = [x, y, z] (это начало её локальных координат) и поворотом rot. Точка детали в мире = pos + R·(локальная точка). Все размеры ниже — в локальных координатах детали.',
      'Повороты (rot): одно имя или произведение «A*B» (сначала B, потом A):',
      rotTable(),
      'Кирпичи, пластины, хаб, мотор и датчики поворачивай только вокруг вертикали: I, Y90, Y180, Y270.',
      '',
      '## Как детали держатся (так их проверяет сайт)',
      '1. Шипы. Деталь B стоит на детали A, если низ B (pos.y B + «низ» из справочника) равен y шипа A, а шип попадает внутрь площади B. Пример: на пластину 2×16 с pos.y = 16 (шипы на y = 16) кирпич ставится с pos.y = 16 − 24 = −8, пластина — с pos.y = 16 − 8 = 8.',
      '2. Оси и штифты лежат вдоль своей локальной X, центр — в pos. Ось держится, если её линия совпадает с осью отверстия (±2 LDU) и заходит в него хотя бы на 3. Круглое отверстие — ось в нём вращается. Крестовое (шестерёнки, втулки, диск колеса, червяк, выход мотора, кирпич 31493) — ось сцеплена с деталью.',
      '3. Шестерёнки, червяк, втулки и диск колеса вращаются вокруг своей локальной Z и надеваются на ось центром.',
      '4. Зацепление параллельных шестерёнок: оси параллельны, шестерёнки в одной плоскости (сдвиг вдоль оси меньше 8), расстояние между осями = сумма делительных радиусов ±2,5. Радиусы: 8 зубьев — 10, 12 — 15, 20 — 25, 24 — 30. Значит 8+24 = 40 (2 отверстия балки), 24+24 = 60 (3 отверстия), 12+20 = 40, 8+8 = 20.',
      '5. Под 90° сцепляются только конические 32270, 18575, 32198: оси перпендикулярны и пересекаются, центр шестерёнки A лежит на расстоянии r(B) от точки пересечения осей, а центр B — на расстоянии r(A). Например, 12 зубьев на горизонтальной оси в точке (−55, −22, 0) и 20 зубьев на вертикальной оси x = −80 в точке (−80, −37, 0).',
      '6. Червяк и шестерёнка: оси перпендикулярны, расстояние между осями = r(шестерёнки) + 10, шестерёнка над серединой червяка. Червяк крутит шестерёнку, наоборот — нельзя.',
      '7. Мотор 21980: выход — крестовое отверстие в локальной точке (0, 26, −20), ось из мотора выходит в локальном направлении −Z. Первая ось механизма должна заходить в этот выход. Например, мотор с rot Y270 в pos (0, −48, −60): выход в (−20, −22, −60), ось смотрит в −X.',
      '8. Шина надевается на диск 55982: тот же pos и тот же rot, что у диска.',
      '9. Детали не пересекаются: габариты (из справочника) не могут заходить друг в друга больше чем на 1,5 LDU. Можно: ось в своём отверстии, шестерёнки в зацеплении, шина на диске, детали на одной оси вплотную.',
      '10. Всё должно держаться одним целым. Отдельный узел (например, пульт с датчиком наклона) — все его детали с одинаковым group, например "пульт"; у остальных group = "".',
      '11. Деталей не больше, чем в наборе, цвета — только из справочника. В модели ровно один смартхаб 19071c01 и один мотор 21980. У хаба два порта: мотор и один датчик.',
      '',
      '## Какой должна быть модель',
      '- Она делает то, что попросили: крутится, поднимает, едет, качается. Мотор что-то приводит в движение через ось, шестерёнки или червяк.',
      '- Прочная рама: основа из пластин, стенки из балок-кирпичей с отверстиями (их отверстия на 10 ниже верха балки, ось отверстия — локальная Z), оси проходят через отверстия, концы осей держат втулки.',
      '- Хаб стоит на шипах рамы, его не загораживают. Датчик расстояния «смотрит» (локальная +X) туда, где появится рука или препятствие.',
      '- Начинай с проверенных узлов из примеров ниже и меняй их под запрос: это надёжнее, чем считать всё заново.',
      '',
      '## Инструкция',
      '- Как у LEGO: снизу вверх — основа, рама, мотор, оси и шестерёнки, рабочая часть, хаб, датчики. Отдельный узел — отдельные шаги с sub: true.',
      '- В шаге 1–4 детали (обычно 1–3). Одинаковые детали, которые ставятся симметрично, можно в одном шаге.',
      '- Текст шага — одно-два коротких предложения для ребёнка: что взять (цвет и деталь) и куда поставить. «Вставь ось 6 в третье отверстие балки и надень большую шестерёнку».',
      '- title — короткое название (до 30 символов), how — 1–2 предложения, как работает механизм и во сколько раз меняется скорость, program — какую программу собрать из блоков WeDo (мотор по часовой/против, мощность, ждать, датчик расстояния, датчик наклона).',
      '- look — откуда смотреть на готовую модель: камера стоит в направлении (−sin lon, вверх, −cos lon) от модели; lon = 0 — со стороны −Z, 90 — со стороны −X, 180 — со стороны +Z, 270 — со стороны +X; lat 20–35 — немного сверху. Выбери вид, на котором видно механизм.',
      '- id деталей: "p1", "p2", … по порядку.',
      '',
      '## Справочник деталей набора',
      KIT.catalog(),
      '',
      '## Примеры',
      examples()
    ].join('\n');
  }

  var PARTS = Object.keys(KIT.CAT).filter(function (id) { return KIT.G[id] && Object.keys(KIT.SET).some(function (k) { return k.split(':')[0] === id; }); });
  var COLORS = Object.keys(KIT.SET).map(function (k) { return +k.split(':')[1]; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
  var TOOL = {
    name: 'submit_model',
    description: 'Отправить модель WeDo 2.0 с пошаговой инструкцией на проверку. Сайт проверит, что детали есть в наборе, не пересекаются, держатся вместе и что мотор что-то крутит, и вернёт ошибки или «ок».',
    eager_input_streaming: true,
    strict: true,
    input_schema: {
      type: 'object', additionalProperties: false,
      properties: {
        title: { type: 'string', description: 'Короткое название модели' },
        how: { type: 'string', description: 'Как работает механизм, 1–2 предложения' },
        program: { type: 'string', description: 'Какую программу собрать из блоков WeDo' },
        look: { type: 'object', additionalProperties: false, properties: { lat: { type: 'number' }, lon: { type: 'number' } }, required: ['lat', 'lon'] },
        parts: {
          type: 'array',
          items: {
            type: 'object', additionalProperties: false,
            properties: {
              id: { type: 'string' },
              part: { type: 'string', enum: PARTS },
              color: { type: 'integer', enum: COLORS },
              pos: { type: 'array', items: { type: 'number' }, description: '[x, y, z] в LDU' },
              rot: { type: 'string', description: 'I, Y90, Y180, Y270, X90, X180, X270, Z90, Z180, Z270 или «A*B»' },
              group: { type: 'string', description: '"" — основная модель; одинаковое имя — отдельный узел' }
            },
            required: ['id', 'part', 'color', 'pos', 'rot', 'group']
          }
        },
        steps: {
          type: 'array',
          items: {
            type: 'object', additionalProperties: false,
            properties: {
              text: { type: 'string' },
              parts: { type: 'array', items: { type: 'string' } },
              sub: { type: 'boolean', description: 'true — шаг отдельного узла' }
            },
            required: ['text', 'parts', 'sub']
          }
        }
      },
      required: ['title', 'how', 'program', 'look', 'parts', 'steps']
    }
  };

  function report(r) {
    var s = 'Проверка не пройдена. Ошибки:\n- ' + r.errors.join('\n- ');
    if (r.warnings.length) s += '\nЗамечания:\n- ' + r.warnings.join('\n- ');
    return s + '\nИсправь модель и вызови submit_model ещё раз (всю модель целиком).';
  }
  function errText(e) {
    var st = e && e.status;
    if (st === 401) return 'Ключ Claude API не подошёл. Проверь его в Настройках.';
    if (st === 403) return 'У этого ключа нет доступа к модели. Проверь ключ в Настройках.';
    if (st === 429) return 'Слишком много запросов или закончился лимит. Попробуй через минуту.';
    if (st === 529 || st === 503) return 'Claude сейчас перегружен. Попробуй чуть позже.';
    if (st === 400 && /credit|billing|balance/i.test(e.message || '')) return 'На счёте Claude API закончились деньги.';
    if (e && e.name === 'AbortError') return 'Остановлено.';
    return 'Claude не ответил: ' + ((e && e.message) || e);
  }

  /* Запрос → модель. opts: { onStatus(text), signal } */
  function generate(request, opts) {
    opts = opts || {};
    var st = settings();
    if (!st.key) return Promise.reject(new Error('Нужен ключ Claude API — добавь его в Настройках.'));
    var status = opts.onStatus || function () {};
    return loadSdk().then(function (Anthropic) {
      var client = new Anthropic({ apiKey: st.key, dangerouslyAllowBrowser: true, maxRetries: 2 });
      var sys = [{ type: 'text', text: system(), cache_control: { type: 'ephemeral' } }];
      var messages = [{ role: 'user', content: 'Собери модель: ' + request }];
      var round = 0, best = null, retries = 0;
      function turn() {
        round++;
        status(round === 1 ? 'Claude придумывает модель…' : 'Claude исправляет модель (попытка ' + round + ')…');
        var stream = client.beta.messages.stream({
          model: MODEL, max_tokens: 64000,
          thinking: { type: 'adaptive' },
          output_config: { effort: st.effort },
          betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
          system: sys, tools: [TOOL], tool_choice: { type: 'auto' }, messages: messages
        }, { signal: opts.signal });
        stream.on('inputJson', function (d, snap) {
          var n = snap && Array.isArray(snap.parts) ? snap.parts.length : 0;
          if (n) status((round === 1 ? 'Claude расставляет детали: ' : 'Claude исправляет модель: ') + n);
        });
        return stream.finalMessage().then(function (msg) {
          retries = 0;
          if (msg.stop_reason === 'refusal') throw new Error('Claude отказался собирать такую модель. Попробуй сказать по-другому.');
          var tu = msg.content.filter(function (b) { return b.type === 'tool_use' && b.name === 'submit_model'; })[0];
          if (msg.stop_reason === 'max_tokens') throw new Error('Модель получилась слишком большой. Попроси что-нибудь попроще.');
          messages.push({ role: 'assistant', content: msg.content });
          if (!tu) {
            if (round >= ROUNDS) throw new Error('Claude так и не прислал модель.');
            messages.push({ role: 'user', content: 'Отправь модель вызовом submit_model.' });
            return turn();
          }
          var r;
          try { r = KIT.validate(tu.input); } catch (e) { r = { ok: false, errors: ['Модель не читается: ' + e.message], warnings: [] }; }
          if (r.ok) return { model: tu.input, check: r, rounds: round };
          if (!best || r.errors.length < best.check.errors.length) best = { model: tu.input, check: r, rounds: round };
          if (round >= ROUNDS) {
            var e = new Error('Claude не смог собрать модель без ошибок за ' + ROUNDS + ' попыток.'); e.best = best; throw e;
          }
          status('Проверка нашла ' + r.errors.length + ' ' + BOOK.plural(r.errors.length, 'ошибку', 'ошибки', 'ошибок') + ', отдаю Claude на исправление…');
          messages.push({ role: 'user', content: [{ type: 'tool_result', tool_use_id: tu.id, is_error: true, content: report(r) }] });
          return turn();
        }, function (e) {
          /* обрыв связи или нечитаемый JSON инструмента — повторяем ход; ошибки API — наружу */
          if ((e && e.status) || (e && e.name === 'AbortError') || (opts.signal && opts.signal.aborted) || retries++ >= 2) throw new Error(errText(e));
          round--;
          return turn();
        });
      }
      return turn();
    });
  }

  return { generate: generate, settings: settings, saveSettings: saveSettings, hasKey: hasKey, system: system, TOOL: TOOL, MODEL: MODEL };
})();

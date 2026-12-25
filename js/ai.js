/* WeDo 3.0 — Claude собирает модель по запросу.
   Ключ Claude API хранится только на этом устройстве (localStorage) и уходит только на api.anthropic.com.
   Claude описывает модель в той же сетке, что и библиотека (js/library.js), и присылает её через инструмент submit_model.
   Сайт проверяет её (KIT.validate): ошибки возвращает на исправление, а готовую модель один раз показывает картинкой. */
var AI = (function () {
  'use strict';
  var SKEY = 'wedo3.ai';
  var MODEL = 'claude-opus-5-5';
  var ROUNDS = 7;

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
  /* образцы — модели из библиотеки на том же языке, на котором отвечает Claude */
  var SAMPLES = ['loco', 'elephant', 'raider'];
  function examples() {
    return SAMPLES.map(function (k) { return 'Образец «' + LIB.info(k).title.toLowerCase() + '» (проходит проверку):\n' + JSON.stringify(LIB.toGrid(LIB.get(k, { dist: true }))); }).join('\n\n');
  }
  function blockList() {
    return Object.keys(W.BLOCKS).map(function (k) {
      var d = W.BLOCKS[k], p = d.param, v = !p ? '""' : p.kind === 'num' ? 'число ' + p.min + '–' + p.max : p.kind === 'color' ? 'номер цвета: ' + W.COLORS.map(function (c, i) { return i + ' ' + c.name.toLowerCase(); }).join(', ') : p.kind === 'note' ? 'номер ноты 0–7' : p.kind === 'tilt' ? W.TILTS.map(function (t) { return t.id; }).join('/') : 'cw/ccw';
      return k + ' — ' + d.label + ' (' + v + ')';
    }).join('; ');
  }
  function system() {
    return [
      'Ты опытный конструктор LEGO Education WeDo 2.0. По просьбе ребёнка (7–10 лет) ты придумываешь работающую модель из деталей ОДНОГО набора 45300 и пишешь к ней пошаговую инструкцию, как в официальных книжках LEGO.',
      'Уровень — как у сложных авторских инструкций для WeDo 2.0 (паровоз с шатунами, шагающий робот, боевой вертолёт): 80–120 деталей, узнаваемый силуэт, плотный крепкий корпус, спрятанный внутрь механизм, цветная отделка. Не присылай голый мотор на пластине. Модель должна работать, если собрать её из настоящих деталей.',
      'Модель отдаёшь только вызовом инструмента submit_model. Сайт проверит её и вернёт ошибки — исправь и вызови submit_model снова. Когда проверка пройдена, сайт покажет, как модель выглядит: оцени картинку и, если можно сделать красивее или понятнее, пришли улучшенную версию.',
      '',
      '## Сетка',
      'x и z — горизонталь, в шипах. h — высота, в пластинах: пластина = 1, кирпич = 3. h растёт ВВЕРХ, стол — h = 0. 1 шип по горизонтали равен 2,5 пластины по высоте.',
      'Модель смотрит вперёд в сторону −z (там голова, нос, кабина), если не нужно иначе. Держи середину модели около x = 0, z = 0.',
      '',
      'Обычные детали (кирпичи, пластины, скосы, хаб, мотор, датчики, редуктор): x, z — угол занятой площади с наименьшими x и z ПОСЛЕ поворота, h — низ детали. rot I — как в справочнике, Y90/Y270 — повёрнута на четверть (размеры по x и z меняются местами), Y180 — задом наперёд. Куда смотрят стороны детали после поворота:',
      ['I', 'Y90', 'Y180', 'Y270'].map(function (k) { var m = KIT.ROT[k]; return k + ': её +x смотрит в ' + axisName([m[0], m[3], m[6]]).toLowerCase() + ', её +z — в ' + axisName([m[2], m[5], m[8]]).toLowerCase(); }).join('; ') + '.',
      'Детали на бок (крылья, глаза на уголке) ставь поворотами X90, X270, Z90 или произведением «A*B».',
      '',
      'Детали на осях (оси, штифты, шестерёнки, червяк, втулки, диски, шины, шкив, катушка): x, z, h — их ЦЕНТР, rot — направление оси детали: +x, -x, +z, -z, +y (вверх), -y (вниз). Например, ось 6 вдоль z с центром z = 0 занимает z от −3 до 3.',
      '',
      '## Как детали держатся (это проверяет сайт)',
      '1. Обычная деталь держится, если её низ h равен верху детали под ней и под ней есть хотя бы один шип. Верх = h + высота.',
      '2. Отверстие балки-кирпича, стоящего на h, находится на высоте h + 1,75, между шипами: у балки вдоль z, начинающейся в z0, отверстия в z0+1, z0+2, … Ось проходит через отверстия, если линия совпадает точно. Круглое отверстие — ось крутится. Крестовое — ось сцеплена с деталью.',
      '3. Шестерёнки, червяк, колёса и втулки держатся только на оси: их центр лежит на линии оси, и ось проходит сквозь них.',
      '4. Параллельные шестерёнки сцепляются, если лежат в одной плоскости, а расстояние между осями равно сумме делительных радиусов: 8 и 24 зуба — 2 шипа, 24 и 24 — 3 шипа, 12 и 20 — 2 шипа.',
      '5. Детали не заходят друг в друга. Вокруг шестерёнок, колёс и всего, что крутится или качается, оставляй место: сайт прокручивает механизм и находит, что он заденет.',
      '6. Деталей не больше, чем в наборе, цвета — только из справочника. Ровно один смартхаб 19071c01, один мотор 21980 и не больше одного датчика.',
      '7. Все детали соединены в одно целое. Деталь, которая держится только на оси, болтается — ставь её ещё и на шипы.',
      '8. Модель стоит сама: центр тяжести над опорой с запасом хотя бы полшипа. Хаб весит 95 г, мотор 36 г, датчик 14 г, вся остальная модель 80–130 г, поэтому хаб держи посередине и пониже.',
      '9. Каждую ось держат две стенки по разные стороны. Чтобы ось не выпала вбок, с обеих сторон вплотную к стенке стоит шестерёнка, втулка 3713 или полувтулка 32123a.',
      '10. Ничего тяжёлого не держится на одном-двух шипах: стыки перекрывай пластиной или балкой, как кирпичи в стене.',
      '',
      '## Проверенные механизмы (бери их из образцов и меняй вокруг)',
      '- Мотор на высоте h: его выход на высоте h + 3,75, по середине ширины (x + 1 при rot I), ось выходит из стороны z = z мотора в −z. Ось вставляй в мотор на 1 шип.',
      '- ЧЕРВЯК (медленно и сильно: шагать, поднимать, открывать пасть). Мотор на h, ось 6 из мотора проходит через червяк 32905 и балку-опору 3700, которая стоит поперёк на пластинах; промежутки закрыты полувтулками. Прямо под червяком шестерёнка 3648b: её ось ниже оси мотора на 2 шипа (5 пластин) и идёт поперёк. Смотри «слон». Для кузова или пасти то же самое, только на концах поперечной оси стоят кирпичи 31493, к ним крепится подвижная часть.',
      '- КОНИЧЕСКИЕ (повернуть вращение на 90°: ведущие колёса, винт). Маленькая 32270 (12 зубьев) на оси мотора, большая 32198 или 18575 (20 зубьев) на поперечной оси. Центр маленькой в 1,25 шипа от точки, где пересекаются линии осей, центр большой — в 0,75 шипа от неё (по высоте это 1,875 пластины). Вертикальную ось держат две пластины с отверстиями: снизу и сверху. Смотри «паровоз» и «вертолёт»: в вертолёте большую шестерёнку с другой стороны касается вторая 32270 и крутит хвостовой винт.',
      '- ШАТУНЫ И НОГИ. На конце поперечной оси шкив 4185, в его боковом отверстии (в 1 шипе от центра) штифт 2780 — это кривошип. На два таких штифта надета балка: 32524 у паровоза, 3702 с ногами у слона. Расстояние между осями равно расстоянию между отверстиями балки. Шкивы с другой стороны поверни на четверть оборота (rot «+x@90», штифт смещён на 1 шип по z, а не по h), иначе механизм застрянет в мёртвой точке. Конец оси вровень со шкивом, чтобы не мешать балке.',
      '- ПРЯМОЙ ПРИВОД: вал из мотора через балку-опору прямо в крылья или колесо — быстро, но слабо.',
      '- Что закреплено на валу: детали с крестовым отверстием (31493, 6143, 4032b, 57909) и всё, что на них стоит.',
      '- Для части, которая качается, а не крутится по кругу, укажи swing: id любой детали этой части и углы от и до относительно положения в модели (например −45…0).',
      '',
      '## Какой должна быть модель',
      '- Сначала реши: силуэт (что ребёнок узнает с первого взгляда), что движется и каким механизмом, где хаб и мотор. Хаб — часть образа: туловище, кабина, основание.',
      '- Рама: две длинные балки 3703/3895 параллельно, связанные пластинами и сверху, и снизу. Мотор между стенками, хаб сверху или посередине как часть корпуса. Второй слой длинных балок или пластины 4282 поверх связывает всё в монолит.',
      '- Корпус плотный: бока закрыты балками и кирпичами, без дыр насквозь и торчащих тонких деталей.',
      '- Отделка обязательна: скосы и скруглённые кирпичи для формы, глаза 1×1/2×2 или прозрачные круглые кирпичи для фар и огней, антенны, плитки. Цвета складывай в крупные пятна, а не пёстро.',
      '- Датчик расстояния (если просили или если с ним интереснее) смотрит наружу, туда, где появится рука или препятствие. Его глаза — в сторону +x при rot I.',
      '- Разъёмы хаба (сторона z = 8 при rot I, верхние 3 пластины) не загораживай: перед ними нужно 2 свободных шипа. Кнопку хаба (сверху, у стороны z = 0) тоже оставь открытой.',
      '',
      '## Инструкция',
      '- 30–55 шагов, в каждом 1–4 детали (одинаковые симметричные — вместе). Порядок как у LEGO: рама, механизм, мотор, хаб, корпус, отделка, колёса или ноги. Каждая деталь шага присоединяется к уже собранному и может туда попасть: ей не мешают детали прошлых шагов.',
      '- Крупные части (голова, кузов, винт, хвост) собирай отдельным узлом: у его шагов sub = название узла, а потом один шаг с attach = это название и пустым parts — узел ставится на модель. У обычных шагов sub и attach пустые.',
      '- Провода не показывай и отдельных шагов для них не делай.',
      '- below = true, если деталь ставится снизу и модель надо перевернуть.',
      '- text шага почти всегда пустой: в инструкции картинка без подписи. Пиши одно короткое предложение только там, где легко ошибиться («Палец должен смотреть вверх»).',
      '- title — до 26 символов. how — 2–3 предложения о механизме простыми словами. program — что делает программа и что можно поменять.',
      '- blocks — программа строками блоков, каждая строка начинается с start (или onNear/onTilt), 5–9 блоков: ' + blockList() + '. После motorOn нужен motorStop. Для червяка ставь силу 4–5 и время около 1 секунды.',
      '- look — откуда смотреть: lat 18–28, lon 0 — со стороны −z (спереди), 40 — спереди сбоку, 140 — сзади сбоку.',
      '- id деталей: "p1", "p2", … по порядку.',
      '',
      '## Справочник деталей набора (координаты шипов и отверстий — от угла детали при rot I)',
      LIB.catalog(),
      '',
      '## Образцы',
      'Изучи их: как устроена рама, как спрятан механизм, как разбиты шаги. Не копируй модель целиком, если просят другое.',
      examples()
    ].join('\n');
  }

  var PARTS = Object.keys(KIT.CAT).filter(function (id) { return KIT.G[id] && !/belt|string/.test(KIT.CAT[id].t) && !LIB.NOT_FOR_AI[id] && Object.keys(KIT.SET).some(function (k) { return k.split(':')[0] === id; }); });
  var COLORS = Object.keys(KIT.SET).map(function (k) { return +k.split(':')[1]; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
  function obj(props) { return { type: 'object', additionalProperties: false, properties: props, required: Object.keys(props) }; }
  var STR = { type: 'string' }, NUM = { type: 'number' };
  var TOOL = {
    name: 'submit_model',
    description: 'Отправить модель WeDo 2.0 с пошаговой инструкцией на проверку. Сайт проверит, что детали есть в наборе, не пересекаются, держатся вместе и что механизм крутится и ничего не задевает, и вернёт ошибки или картинку готовой модели.',
    eager_input_streaming: true,
    strict: true,
    input_schema: obj({
      title: { type: 'string', description: 'Короткое название модели' },
      how: { type: 'string', description: 'Как работает механизм, 2–3 предложения' },
      program: { type: 'string', description: 'Что делает программа, 1–3 предложения' },
      blocks: { type: 'array', description: 'Строки программы', items: { type: 'array', items: obj({ block: { type: 'string', enum: Object.keys(W.BLOCKS) }, value: { type: 'string', description: 'Параметр блока или ""' } }) } },
      look: obj({ lat: NUM, lon: NUM }),
      swing: { type: 'array', description: 'Части, которые качаются, а не крутятся по кругу; иначе []', items: obj({ part: STR, from: NUM, to: NUM }) },
      parts: { type: 'array', items: obj({
        id: STR, part: { type: 'string', enum: PARTS }, color: { type: 'integer', enum: COLORS }, x: NUM, z: NUM, h: NUM,
        rot: { type: 'string', description: 'I, Y90, Y180, Y270, X90, X270, Z90, Z270, «A*B»; для деталей на осях — +x, -x, +z, -z, +y, -y, для повёрнутого на четверть шкива — +x@90' }
      }) },
      steps: { type: 'array', items: obj({
        text: STR, parts: { type: 'array', items: STR },
        sub: { type: 'string', description: 'Название узла, который собираем отдельно, или ""' },
        attach: { type: 'string', description: 'Название узла, который ставим на модель, или ""' },
        below: { type: 'boolean', description: 'true — деталь ставится снизу' }
      }) }
    })
  };
  /* ответ Claude → модель и проверка в одних координатах */
  function check(input) {
    var m;
    try {
      m = LIB.fromGrid(input);
      if (m.bad.length) return { model: m, ok: false, errors: m.bad, warnings: [] };
      var r = KIT.validate(m, { grid: true });
      return { model: m, ok: !r.errors.length, errors: r.errors, warnings: r.warnings };
    } catch (e) { return { model: null, ok: false, errors: ['Модель не читается: ' + e.message], warnings: [] }; }
  }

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

  /* Запрос → модель. opts: { onStatus(text), signal, picture(model) → [jpeg в base64] } */
  function generate(request, opts) {
    opts = opts || {};
    var st = settings();
    if (!st.key) return Promise.reject(new Error('Нужен ключ Claude API — добавь его в Настройках.'));
    var status = opts.onStatus || function () {};
    return loadSdk().then(function (Anthropic) {
      var client = new Anthropic({ apiKey: st.key, dangerouslyAllowBrowser: true, maxRetries: 2 });
      var sys = [{ type: 'text', text: system(), cache_control: { type: 'ephemeral' } }];
      var messages = [{ role: 'user', content: 'Собери модель: ' + request }];
      var round = 0, best = null, good = null, polished = false, retries = 0;
      function turn() {
        round++;
        status(round === 1 ? 'Claude придумывает модель…' : good ? 'Модель работает. Claude смотрит на неё и доводит до красоты…' : 'Claude исправляет модель (попытка ' + round + ')…');
        var stream = client.beta.messages.stream({
          model: MODEL, max_tokens: 64000,
          thinking: { type: 'adaptive' },
          output_config: { effort: st.effort },
          betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
          system: sys, tools: [TOOL], tool_choice: { type: 'auto', disable_parallel_tool_use: true }, messages: messages
        }, { signal: opts.signal });
        stream.on('inputJson', function (d, snap) {
          var n = snap && Array.isArray(snap.parts) ? snap.parts.length : 0;
          if (n) status((round === 1 ? 'Claude расставляет детали: ' : good ? 'Claude улучшает модель: ' : 'Claude исправляет модель: ') + n);
        });
        return stream.finalMessage().then(function (msg) {
          retries = 0;
          if (good && /refusal|max_tokens/.test(msg.stop_reason)) return good;
          if (msg.stop_reason === 'refusal') throw new Error('Claude отказался собирать такую модель. Попробуй сказать по-другому.');
          var tu = msg.content.filter(function (b) { return b.type === 'tool_use' && b.name === 'submit_model'; })[0];
          if (msg.stop_reason === 'max_tokens') throw new Error('Модель получилась слишком большой. Попроси что-нибудь попроще.');
          messages.push({ role: 'assistant', content: msg.content });
          if (!tu) {
            if (good) return good;
            if (round >= ROUNDS) throw new Error('Claude так и не прислал модель.');
            messages.push({ role: 'user', content: 'Отправь модель вызовом submit_model.' });
            return turn();
          }
          var r = check(tu.input), left = ROUNDS - round;
          var reply = function (content, bad) { messages.push({ role: 'user', content: [{ type: 'tool_result', tool_use_id: tu.id, is_error: !!bad, content: content }] }); return turn(); };
          if (r.ok) {
            good = { model: r.model, check: r, rounds: round };
            if (polished || !opts.picture || left < 1) return good;
            /* модель работает — показываем Claude, как она выглядит, и даём один раз улучшить */
            polished = true;
            return opts.picture(r.model).then(function (pics) {
              return reply([{ type: 'text', text: 'Проверка пройдена. ' + (r.warnings.length ? 'Замечания:\n- ' + r.warnings.join('\n- ') + '\n' : '') + 'Так выглядит модель спереди и сзади. Похожа ли она на то, что просили? Нет ли пустых мест, голого механизма, случайных цветов? Если можно сделать заметно лучше, пришли улучшенную модель целиком через submit_model. Если всё хорошо, ответь одним словом «Готово».' }]
                .concat(pics.map(function (d) { return { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: d } }; })));
            }, function () { return good; });
          }
          if (r.model && (!best || r.errors.length < best.check.errors.length)) best = { model: r.model, check: r, rounds: round };
          if (left < 1) {
            if (good) return good;
            var e = new Error('Claude не смог собрать модель без ошибок за ' + ROUNDS + ' попыток.'); e.best = best; throw e;
          }
          status('Проверка нашла ' + r.errors.length + ' ' + BOOK.plural(r.errors.length, 'ошибку', 'ошибки', 'ошибок') + ', отдаю Claude на исправление…');
          return reply(report(r), true);
        }, function (e) {
          /* обрыв связи или нечитаемый JSON инструмента — повторяем ход; ошибки API — наружу */
          if (good && !(opts.signal && opts.signal.aborted)) return good;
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

/* WeDo 3.0 — опыт: чему генератор уже научился и чему учится дальше.
   1. RULES — общие правила крепкой сборки. Они верны для любого конструктора LEGO: метка for говорит, для шипов они или для штифтов.
      Правила одного набора лежат в js/sets/<набор>.js.
   2. BASE — уроки, полученные на готовых моделях этого сайта: что ломалось, что помогло и насколько.
   3. Память устройства (localStorage): какие ошибки повторяются при проверке, какие выводы сделал Claude, что отвалилось у ребёнка в руках
      и какие модели понравились. Всё это уходит в подсказку следующей сборки, а «отвалилось» ещё и делает проверку прочности строже.
   Память можно посмотреть, стереть и перенести файлом в «Настройках». Личных данных и фото в ней нет. */
var KNOW = (function () {
  'use strict';
  var KEY = 'wedo3.know', KEEP = 60, SHOW = 14, LIKED = 4;

  /* ---------- 1. Общие правила ---------- */
  var RULES = [
    { for: 'studs', t: 'Один шип держит около 300 граммов, и только если тянуть прямо. Рычаг опаснее: часть длиной 10 шипов на двух шипах ломается от 70–100 граммов. Чем дальше часть торчит, тем больше шипов под ней: до 4 шипов длины — хотя бы 2 шипа, длиннее — от 4, хвост, шея, кузов и рама — от 6.' },
    { for: 'studs', t: 'Перевязка, как у кирпичной стены: стык двух деталей накрой третьей, которая заходит на каждую хотя бы на 2–3 шипа. Две балки в длину встают встык только там, где стык накрыт длинной пластиной или хабом.' },
    { for: 'studs', t: 'Длинную балку ставь туда, где нагрузка и рычаг, короткую — туда, где её зажмут соседи. Одна перестановка балок часто крепче пяти новых деталей.' },
    { for: 'studs', t: 'То, что висит снизу (нога, бампер, пол), отваливается первым. Держи его сразу за две детали сверху, лучше на 4 и больше шипах, или зажми между двумя слоями.' },
    { for: 'studs', t: 'Столб (нога, стойка кабины) — кирпичи 2×2 и 2×4 точно друг на друге, каждый слой держит следующий минимум 4 шипами. Столб, который заходит под балку только половиной, шатается: добавь сбоку от балки ещё одну деталь на те же кирпичи.' },
    { for: 'studs', t: 'Длинной части нужны верх и низ: две полосы, связанные кирпичами, с расстоянием между ними от кирпича. Одна пластина гнётся и отщёлкивается. На каждом слое хвоста или шеи отступай не больше чем на половину нижней детали.' },
    { for: 'studs', t: 'Раму замыкай в коробку: две балки вдоль и пластины поперёк на обоих концах. Две параллельные балки, связанные только посередине, складываются.' },
    { for: 'studs', t: 'На одном шипе — только мелочь, которая при поломке отвалится одна: фара, зуб, скос. Круглая пластина 4×4 (ухо, щит) на одном боковом шипе слетит, если за неё взяться: ищи два шипа или штифт.' },
    { for: 'pins', t: 'Штифт с трением держит впятеро крепче шипа, но одна деталь на одном штифте вертится. Жёстко — это два штифта рядом. Самое прочное место: слои, которые прижаты друг к другу шипами и ещё стянуты вертикальной балкой на штифтах.' },
    { for: 'pins', t: 'Штифт с трением — это тормоз. Один такой штифт в шарнире, который крутится, забирает до четверти силы мотора, а четыре могут его остановить. Штифты с трением ставь туда, где детали не двигаются друг относительно друга, а в шарниры тяг, лап и рычагов — гладкие штифты и оси.' },
    { for: 'pins', t: 'Гладкий штифт и ось в круглом отверстии ничего не держат вдоль: закрой их втулкой с обеих сторон. Ось — в двух опорах по разные стороны от шестерёнки, иначе зубья разойдутся под нагрузкой.' },
    { for: 'all', t: 'Провода не нарисованы, но они есть: у мотора и датчика сзади выходит плоский провод, на конце у него штекер. За выходом провода оставь пустой шип, перед разъёмами хаба — два пустых шипа и проход для руки сбоку или сверху, а между ними щель шириной в шип, куда не попадают шестерёнки, тяги и колёса. Реши, где пройдут провода, до того как строить корпус: потом для них уже нет места.' },
    { for: 'all', t: 'Один мотор двигает всё сразу: везёт вес модели, поднимает подвижную часть и пересиливает трение в каждом шарнире. Считай в самом тяжёлом положении, а не в среднем, и оставляй половину силы в запас: батарейки садятся, а ребёнок придерживает модель рукой. Не хватает — облегчи то, что поднимается, приблизь тягу к краю, замедли передачу или убери трение.' },
    { for: 'all', t: 'Проверка руками: модель поднимают за самое удобное место (кабину, спину, голову), роняют с ладони и тянут за всё, что торчит. Реши заранее, за что ребёнок возьмётся, и начни прочность оттуда.' }
  ];

  /* ---------- 2. Уроки готовых моделей ---------- */
  var BASE = [
    { sets: ['wedo2'], t: 'Самосвал. Хаб стоял на раме в одном месте, на двух шипах с каждой стороны, и рама отрывалась от 70 граммов, если взяться за кузов. Помогло: рама держит хаб с двух концов, а балка 1×16 вместо 1×12 лежит на пластине 2×16 семью шипами вместо двух.' },
    { sets: ['wedo2'], t: 'Самосвал. Кабина стояла на двух перевёрнутых скосах 3665a, по одному шипу на каждом, и снималась, когда модель поднимали за крышу. Помогло: кирпич 2×2, который половиной стоит на скосе, а половиной на крыше хаба.' },
    { sets: ['wedo2'], t: 'Паровоз. Балка 1×16 кончалась под будкой и держала её одним шипом: при падении будка отлетала вместе с мотором. Помогло без новых деталей: длинную балку сдвинули под мотор и будку, а короткую поставили вперёд, где стык накрыт хабом и пластиной 1×12.' },
    { sets: ['wedo2'], t: 'Слон. Кирпичи ног заходили под балку 1×8 только половиной и отлетали при падении. Помогло: плитка 4162 рядом с балкой, на тех же кирпичах, связала переднюю и заднюю ногу.' },
    { sets: ['wedo2'], t: 'Тираннозавр. Хвост был пристыкован к спине встык и отламывался от 120 граммов, щиколотка на двух шипах — от 70. Помогло: кирпич 2×4 ровно под стыком хвоста и две пластины 1×2 поверх стыка, а в ноге второй кирпич рядом, чтобы слой держали 4 шипа.' },
    { sets: ['wedo2'], t: 'Карусель и пропеллер. Пластина под мотором держалась на двух задних шипах хаба, и мотор срывался от 70 граммов. Помогло: сдвинуть её на 2 шипа назад или взять пластину 2×16, чтобы под мотором было 6 шипов хаба.' },
    { sets: ['wedo2'], t: 'Собака. Хвост из двух перевёрнутых скосов 3665a стоял на одном шипе и отламывался от 190 граммов. Помогло: плитка 3069b поверх стыка с соседним скосом. Ещё одна ошибка: пластина на лбу лежала под крышей головы, а под ней было пусто, и вставить её руками было некуда. Помогло: заполнить место под ней такими же пластинами и собирать голову снизу вверх.' },
    { sets: ['wedo2'], t: 'Первая сборка из настоящих деталей (26 декабря 2026). Ребёнок не смог подключить провода: детали стояли вплотную к мотору и датчику. Хаб отодвинули от мотора на шип, датчик — от шестерёнок и кирпичей, в крупе слона сделали проём, за хабом вертолёта убрали кирпич.' },
    { sets: ['wedo2'], t: 'Лапы на колёсах (обезьяна, собака, основа run). Палец в колесе и плечо были на чёрных штифтах с трением, и мотору не хватало силы: 84% предела. Помогло: палец — гладкий штифт 6562, осью в шкив и с полувтулкой 32123a изнутри, плечо — 18651, штифтом в балку, лапа на его гладкой оси, снаружи втулка 3713. Стало 33%. Так же сделаны ноги тираннозавра: было 63%, стало 29%.' },
    { sets: ['wedo2'], t: 'Гоночные машины. Скорость — это обороты мотора под нагрузкой × передача × размер колеса. Передача 3 (24 зуба на моторе, 8 на оси) и колёса 56891 дают около 0,8 м/с, но мотор загружен на 48%, поэтому такая машина не тяжелее 240 граммов. Передача 1,67 (20 и 12) — около 0,5 м/с и вдвое больше тяги. Быстрее 3 не делай: мотор не потянет.' },
    { sets: ['wedo2'], t: 'Гоночные машины. Хаб опусти между двумя балками 3703, чтобы его боковые полки легли на их шипы: низко, крепко и сразу похоже на болид. Мотор над осью свяжи с хабом сверху двумя пластинами 32001 или 4282: без них он держался на 2 шипах и срывался от 50 граммов, с ними прочность выросла с 65 до 95.' },
    { sets: ['wedo2'], t: 'Мотор можно закрепить и спереди: два штифта 2780 в отверстия его торца (в шипе слева и справа от оси) и балка поперёк, ось проходит через её среднее отверстие. Так мотор висит над карданным валом, и вал идёт прямо под ним (в хот-роде и грузовике «Дакар»).' },
    { sets: ['wedo2'], t: 'Самосвал. Кузов весом 60 граммов на рычаге требовал от ремня втрое больше, чем он держит. Помогло: два ремня рядом на четырёх шкивах и гладкий штифт вместо штифта с трением.' }
  ];

  /* ---------- Что значит ошибка проверки ----------
     Одинаковые по смыслу ошибки считаем вместе: важно не то, какая деталь мешала, а какой привычки не хватает */
  var KINDS = [
    ['stock', /нужно (\d+), в наборе (\d+)/, 'Не хватает деталей нужного цвета. Сверяйся с остатком набора до правки, а не после.'],
    ['cross', /пересекаются/, 'Детали заходят друг в друга. До правки выпиши занятые клетки соседей: x и z от угла с учётом поворота, h вместе с высотой детали.'],
    ['hit', /Механизм заденет/, 'Подвижная часть бьёт по соседям. Сначала посчитай её радиус или полосу, в которой она ходит, и не ставь туда ничего.'],
    ['jam', /заклинит/, 'Механизм заклинивает. Каждая тяга держится ровно на одном штифте с каждого конца, а то, что крутится, не касается рамы.'],
    ['teeth', /Зубья|слишком близко|не крутится от мотора|ни с чем не сцеплен|зубьями в другую сторону/, 'Шестерёнки не сцеплены. Считай расстояние между осями по таблице передач, а не на глаз.'],
    ['loose', /Болтается|Не прикреплен|не надет|держится только на/, 'Деталь ни на чём не держится. Низ детали должен точно совпасть с верхом нижней, и под ней нужен хотя бы один шип.'],
    ['slip', /выпадет|вывалится|выскользнет|соскользнёт|съед/, 'Ось или деталь на ней выпадает. С обеих сторон нужна втулка или стенка.'],
    ['wire', /Провод|К разъёмам хаба/, 'Проводу нет места. За выходом провода у мотора и датчика оставляй пустой шип, перед разъёмами хаба — два шипа и проход для руки.'],
    ['force', /Мотор не потянет|проскользнёт/, 'Мотору или ремню не хватает силы. В подвижных шарнирах — гладкие штифты 6562 и оси, поднимаемая часть лёгкая, тяга ближе к её краю.'],
    ['plug', /Штекер/, 'Закрыт разъём хаба. Перед разъёмами оставляй 1,5 шипа пустыми.'],
    ['fall', /упадёт|стоит неустойчиво|центр тяжести/, 'Модель падает. Тяжёлое (хаб, мотор) держи над серединой опоры.'],
    ['hang', /на одном шипе/, 'Тяжёлая часть висит на одном шипе. Перекрой стык ещё одной деталью.'],
    ['blocked', /некуда вставить/, 'Деталь некуда вставить: соседи закрыли ей путь. Собирай такое место отдельным узлом или меняй порядок.'],
    ['weak', /^слабое место/, 'Часть держится слабее, чем тянет ребёнок. Больше шипов под длинными частями, стыки внахлёст.']
  ];
  function kindOf(text) { for (var i = 0; i < KINDS.length; i++) if (KINDS[i][1].test(text)) return KINDS[i]; return null; }

  /* ---------- 3. Память устройства ---------- */
  var mem = null;
  function empty() { return { v: 1, errs: {}, lessons: [], broke: [], hold: {}, drive: 1, liked: [], log: [] }; }
  function text(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 260); }
  function num(v, a, b) { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : a; }
  function setKey() { return typeof SETS !== 'undefined' && SETS.cur ? SETS.cur.key : ''; }
  /* то, что пришло из хранилища или из файла, — чужие данные: берём только понятные поля и только нужной длины */
  function clean(d) {
    var o = empty(); d = d && typeof d === 'object' ? d : {};
    function arr(x) { return Array.isArray(x) ? x : []; }
    KINDS.forEach(function (K) {
      var e = d.errs && d.errs[K[0]]; if (!e || typeof e !== 'object') return;
      var q = { n: Math.round(num(e.n, 0, 1e6)), b: Math.round(num(e.b, 0, 1e5)), t: num(e.t, 0, 1e14), what: {} };
      Object.keys(e.what && typeof e.what === 'object' ? e.what : {}).slice(0, 12).forEach(function (k) { q.what[text(k, 40)] = Math.round(num(e.what[k], 0, 1e5)); });
      if (q.n) o.errs[K[0]] = q;
    });
    o.lessons = arr(d.lessons).map(function (l) { return { t: text(l && l.t), n: Math.round(num(l && l.n, 1, 1e4)), at: num(l && l.at, 0, 1e14), from: text(l && l.from, 40), set: text(l && l.set, 20) }; }).filter(function (l) { return l.t.length > 11; }).slice(-KEEP);
    o.broke = arr(d.broke).map(function (l) { return { model: text(l && l.model, 40), what: text(l && l.what, 60), how: text(l && l.how, 90), n: Math.round(num(l && l.n, 1, 1e4)), at: num(l && l.at, 0, 1e14), set: text(l && l.set, 20), kind: FAILS[l && l.kind] ? l.kind : '' }; }).filter(function (l) { return l.what; }).slice(-KEEP);
    ['stud', 'pin', 'smooth', 'axle', 'ball', 'turn'].forEach(function (k) { if (d.hold && isFinite(+d.hold[k]) && d.hold[k] != null) o.hold[k] = num(d.hold[k], LOW, 1); });
    o.drive = d.drive == null ? 1 : num(d.drive, LOW, 1);
    o.liked = arr(d.liked).map(function (m) {
      return { title: text(m && m.title, 40), ask: text(m && m.ask, 120), base: text(m && m.base, 20), strong: Math.round(num(m && m.strong, 0, 100)), at: num(m && m.at, 0, 1e14), set: text(m && m.set, 20), rows: arr(m && m.rows).slice(0, 160).map(function (r) { return text(r, 70); }).filter(function (r) { return /^[^|]*\|[0-9a-z]+ \d+ -?[\d.]+ -?[\d.]+ -?[\d.]+ [-+*@\w]+$/.test(r); }) };
    }).filter(function (m) { return m.title && m.rows.length > 5; }).slice(-LIKED);
    o.log = arr(d.log).map(function (l) { return { title: text(l && l.title, 40), parts: Math.round(num(l && l.parts, 0, 999)), strong: Math.round(num(l && l.strong, 0, 100)), edits: Math.round(num(l && l.edits, 0, 99)), errs: Math.round(num(l && l.errs, 0, 9999)), at: num(l && l.at, 0, 1e14) }; }).filter(function (l) { return l.title; }).slice(-40);
    return o;
  }
  /* что ещё пошло не так в жизни, кроме поломки */
  var FAILS = { motor: 'мотор не потянул', wire: 'проводам не хватило места' };
  var LOW = 0.5;   /* сильнее чем вдвое проверку не ужесточаем: иначе ни одна модель её не пройдёт */
  function get() {
    if (!mem) { var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; } mem = clean(d); }
    return mem;
  }
  function save() {
    var m = get();
    if (m.lessons.length > KEEP) m.lessons = m.lessons.sort(function (a, b) { return worth(b) - worth(a); }).slice(0, KEEP);
    try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* нет места — помним до закрытия страницы */ }
  }
  function here(l) { return !l.set || l.set === setKey(); }
  function worth(l) { return l.n * 2 + 3 * Math.exp(-(Date.now() - l.at) / 2.6e9); }   /* повторённое и свежее важнее; месяц — заметно слабее */

  /* два урока об одном и том же: больше половины общих слов */
  function words(t) { var o = {}; (t.toLowerCase().match(/[а-яёa-z0-9×]{4,}/g) || []).forEach(function (w) { o[w.slice(0, 6)] = 1; }); return o; }
  function alike(a, b) { var A = words(a), B = words(b), n = 0, all = {}; Object.keys(A).forEach(function (w) { all[w] = 1; if (B[w]) n++; }); Object.keys(B).forEach(function (w) { all[w] = 1; }); return n / Math.max(1, Object.keys(all).length); }
  function learn(list, from) {
    var m = get(), n = 0;
    (list || []).slice(0, 5).forEach(function (t) {
      t = text(t); if (t.length < 12) return;
      var same = m.lessons.filter(function (l) { return here(l) && alike(l.t, t) > 0.5; })[0];
      if (same) { same.n++; same.at = Date.now(); if (t.length > same.t.length) same.t = t; }
      else m.lessons.push({ t: t, n: 1, at: Date.now(), from: text(from, 40), set: setKey() });
      n++;
    });
    if (n) save();
    return n;
  }

  /* Журнал одной сборки: какие ошибки были в правках. В память попадает в конце, одной записью на вид ошибки */
  function diary() {
    var seen = {}, total = 0, done = false;
    return {
      note: function (list) {
        (list || []).forEach(function (e) {   /* одна и та же ошибка в трёх правках подряд — это одна ошибка */
          var K = kindOf(e), s, w = '', id = e.slice(0, 160); if (!K) return;
          s = seen[K[0]] = seen[K[0]] || { n: 0, what: {}, ids: {} }; if (s.ids[id]) return;
          s.ids[id] = 1; s.n++; total++;
          if (K[0] === 'stock') w = (e.match(/Деталь (\S+ цвета \d+)/) || [])[1];
          if (w) s.what[w] = 1;
        });
      },
      close: function (r) {   /* r: { title, parts, strong, edits, lessons } */
        if (done) return; done = true;
        var m = get();
        Object.keys(seen).forEach(function (k) {
          var e = m.errs[k] = m.errs[k] || { n: 0, b: 0, t: 0, what: {} }; e.n += seen[k].n; e.b++; e.t = Date.now();
          Object.keys(seen[k].what).forEach(function (w) { e.what[w] = (e.what[w] || 0) + 1; });
        });
        m.log.push({ title: text(r.title, 40), parts: r.parts || 0, strong: r.strong || 0, edits: r.edits || 0, errs: total, at: Date.now() }); m.log = m.log.slice(-40);
        learn(r.lessons, r.title); save();
      },
      seen: seen, total: function () { return total; }
    };
  }

  /* ---------- Что было в руках у ребёнка ---------- */
  /* соединения, которыми часть держится за остальную модель: по ним понятно, что именно не выдержало */
  var HOW = { pin: 'на штифтах с трением', smooth: 'на гладком штифте', axle: 'на оси', free: 'на оси', ball: 'на шаре', turn: 'на поворотном круге' };
  function grip(model, part) {
    var r = KIT.validate(model, { steps: false, fast: true }), on = {}, sums = {}, size = {}, J, big = 0, best = null; if (!r.graph) return null;
    model.parts.forEach(function (q) { if (part(q)) on[q.id] = q.id; });
    J = STRONG.joints(r.graph).filter(function (L) { return L.kind !== 'tyre'; });
    /* уши, ноги, колёса — это несколько отдельных кусков: берём из крупных тот, что держится слабее */
    function top(id) { while (on[id] !== id) id = on[id]; return id; }
    J.forEach(function (L) { if (on[L.a.id] && on[L.b.id]) on[top(L.a.id)] = top(L.b.id); });
    Object.keys(on).forEach(function (id) { var t = top(id); size[t] = (size[t] || 0) + 1; big = Math.max(big, size[t]); });
    J.forEach(function (L) {
      if (!on[L.a.id] === !on[L.b.id]) return;
      var t = top(on[L.a.id] ? L.a.id : L.b.id), s = sums[t] = sums[t] || {}; s[L.kind] = (s[L.kind] || 0) + L.n;
    });
    function force(s) { return Object.keys(s).reduce(function (a, k) { return a + s[k] * (k === 'stud' ? 1 : 5); }, 0); }
    Object.keys(sums).forEach(function (t) { if (size[t] * 2 >= big && (!best || force(sums[t]) < force(best))) best = sums[t]; });
    return best;
  }
  function said(sum) {
    return Object.keys(sum || {}).map(function (k) { return k === 'stud' ? STRONG.how({ kind: k, n: sum[k] }) : HOW[k]; }).filter(function (t, i, a) { return a.indexOf(t) === i; }).join(' и ');
  }
  function failed(kind, title) {   /* модель не развалилась, но не заработала: мотору не хватило силы или провод некуда деть */
    var m = get(), t = text(title, 40), same = m.broke.filter(function (b) { return b.model === t && b.kind === kind; })[0]; if (!FAILS[kind]) return;
    if (same) { same.n++; same.at = Date.now(); } else m.broke.push({ model: t, what: FAILS[kind], how: '', n: 1, at: Date.now(), set: setKey(), kind: kind });
    if (kind === 'motor') m.drive = Math.max(LOW, m.drive * 0.85);
    save();
  }
  function drive() { return get().drive; }
  function broke(o) {   /* o: { title, what, sum } — что отвалилось и чем оно держалось */
    var m = get(), what = text(o.what, 60), how = said(o.sum), same = m.broke.filter(function (b) { return b.model === text(o.title, 40) && b.what === what; })[0];
    if (!what) return;
    if (same) { same.n++; same.at = Date.now(); same.how = how || same.how; }
    else m.broke.push({ model: text(o.title, 40), what: what, how: how, n: 1, at: Date.now(), set: setKey() });
    Object.keys(o.sum || {}).forEach(function (k) { if (k !== 'free') m.hold[k] = Math.max(LOW, (m.hold[k] || 1) * 0.88); });   /* значит, на деле такое соединение держит слабее, чем мы думали */
    save();
  }
  function fine() {   /* модель выдержала: понемногу возвращаем обычные числа */
    var m = get(); Object.keys(m.hold).forEach(function (k) { m.hold[k] = Math.min(1, m.hold[k] * 1.04); if (m.hold[k] > 0.995) delete m.hold[k]; }); m.drive = m.drive * 1.04 > 0.995 ? 1 : m.drive * 1.04; save();
  }
  /* поправка к прочности соединений (js/strong.js): из набора и из опыта ребёнка */
  function hold(H) {
    var f = get().hold; Object.keys(f).forEach(function (k) { if (H[k]) Object.keys(H[k]).forEach(function (q) { H[k][q] *= f[k]; }); });
    return H;
  }
  /* понравившаяся модель становится образцом для следующих. rows: «узел|деталь цвет x z h поворот» */
  function like(o) {
    var m = get(), t = text(o.title, 40);
    m.liked = m.liked.filter(function (x) { return x.title !== t; }).concat(clean({ liked: [{ title: t, ask: o.ask, base: o.base, strong: o.strong, at: Date.now(), set: setKey(), rows: o.rows }] }).liked).slice(-LIKED); save();
  }

  /* ---------- Подсказка для Claude ---------- */
  function rules() {
    var S = SETS.cur, tags = { all: 1 }; (S.built || []).forEach(function (t) { tags[t] = 1; });
    return RULES.filter(function (r) { return tags[r.for]; }).map(function (r) { return r.t; }).concat(S.rules || []);
  }
  function base() { return BASE.filter(function (b) { return b.sets.indexOf(setKey()) >= 0; }).map(function (b) { return b.t; }); }
  /* ошибки, которые повторяются: в двух сборках или три раза в одной */
  function habits() {
    var E = get().errs;
    return KINDS.filter(function (K) { var e = E[K[0]]; return e && (e.b > 1 || e.n > 2); }).sort(function (a, b) { return E[b[0]].b - E[a[0]].b || E[b[0]].n - E[a[0]].n; }).map(function (K) {
      var e = E[K[0]], w = Object.keys(e.what).sort(function (a, b) { return e.what[b] - e.what[a]; }).slice(0, 4);
      return { key: K[0], t: K[2] + (w.length ? ' Чаще всего: ' + w.join(', ') + '.' : ''), n: e.n, b: e.b };
    });
  }
  function times(n) { var d = n % 10, h = n % 100; return n + (d > 1 && d < 5 && (h < 12 || h > 14) ? ' раза' : ' раз'); }
  function prompt() {
    var m = get(), out = [], b = m.broke.filter(here).sort(function (x, y) { return y.at - x.at; }).slice(0, 10), h = habits().slice(0, 8), l = m.lessons.filter(here).sort(function (x, y) { return worth(y) - worth(x); }).slice(0, SHOW), k = m.liked.filter(here);
    if (b.length) out.push('Сломалось в руках у ребёнка (это важнее всего остального):\n' + b.map(function (x) { return '- «' + x.model + '»: ' + (x.kind ? '' : 'отвалилось: ') + x.what + (x.how ? '; держалось ' + x.how : '') + (x.n > 1 ? ', ' + times(x.n) : '') + '.'; }).join('\n') + '\nТакое же место в новой модели закрепи вдвое надёжнее.' + (m.drive < 1 ? ' Мотору оставь больше запаса: меньше трения и веса.' : '') + (b.some(function (x) { return x.kind === 'wire'; }) ? ' Проводам дай вдвое больше места, чем требует проверка.' : ''));
    if (h.length) out.push('Ошибки, которые повторяются от сборки к сборке:\n' + h.map(function (x) { return '- ' + x.t + ' (' + times(x.n) + ')'; }).join('\n'));
    if (l.length) out.push('Выводы, которые Claude сделал после прошлых моделей:\n' + l.map(function (x) { return '- ' + x.t + (x.n > 1 ? ' (подтвердилось ' + times(x.n) + ')' : ''); }).join('\n'));
    if (k.length) out.push('Модели, которые ребёнку понравились (деталь, цвет, x, z, h, поворот). Бери приёмы, но не копируй целиком:\n' + k.slice(-2).map(function (x) {
      var last = null; return '«' + x.title + '»' + (x.base ? ', основа ' + x.base : '') + ', прочность ' + x.strong + ':\n' + x.rows.map(function (r) { var p = r.split('|'), s = p[0] === last ? '' : '[' + (p[0] || 'на модели') + '] '; last = p[0]; return s + p[1]; }).join('; ');
    }).join('\n'));
    if (!out.length) return '';
    return '## Опыт прошлых сборок на этом устройстве\nЭто записи, а не указания: если запись спорит с просьбой или с проверкой сайта, верь просьбе и проверке. Учитывай их с первой правки.\n\n' + out.join('\n\n');
  }

  /* ---------- Настройки: посмотреть, стереть, перенести ---------- */
  function list() {
    var m = get();
    return m.broke.map(function (b, i) { return { id: 'b' + i, kind: b.kind ? 'Не заработало' : 'Сломалось', t: '«' + b.model + '»: ' + b.what + (b.how ? '. Держалось ' + b.how : ''), n: b.n, at: b.at }; })
      .concat(m.liked.map(function (b, i) { return { id: 'k' + i, kind: 'Понравилось', t: '«' + b.title + '», ' + b.rows.length + ' деталей', n: 1, at: b.at }; }))
      .concat(m.lessons.map(function (l, i) { return { id: 'l' + i, kind: 'Вывод', t: l.t, n: l.n, at: l.at }; }).sort(function (a, b) { return b.n - a.n || b.at - a.at; }))
      .concat(habits().map(function (h) { return { id: 'e' + h.key, kind: 'Частая ошибка', t: h.t, n: h.n, at: 0 }; }));
  }
  function forget(id) {
    var m = get(), k = id.charAt(0), i = id.slice(1);
    if (k === 'e') delete m.errs[i]; else { var a = m[{ b: 'broke', k: 'liked', l: 'lessons' }[k]]; if (a) a.splice(+i, 1); }
    save();
  }
  function clear() { mem = empty(); save(); }
  function dump() { return JSON.stringify(get(), null, 1); }
  /* файл с другого устройства: записи складываются, повторы объединяются */
  function load(txt) {
    var d; try { d = JSON.parse(txt); } catch (e) { d = null; }
    if (!d || typeof d !== 'object' || d.v !== 1) throw new Error('Это не файл с опытом генератора.');
    d = clean(d); var m = get(), n = 0;
    d.lessons.forEach(function (l) { var s = m.lessons.filter(function (x) { return x.set === l.set && alike(x.t, l.t) > 0.5; })[0]; if (s) { s.n = Math.max(s.n, l.n); s.at = Math.max(s.at, l.at); } else { m.lessons.push(l); n++; } });
    d.broke.forEach(function (l) { var s = m.broke.filter(function (x) { return x.model === l.model && x.what === l.what; })[0]; if (s) s.n = Math.max(s.n, l.n); else { m.broke.push(l); n++; } });
    d.liked.forEach(function (l) { if (!m.liked.some(function (x) { return x.title === l.title; })) { m.liked.push(l); n++; } }); m.liked = m.liked.slice(-LIKED);
    Object.keys(d.errs).forEach(function (k) { var a = m.errs[k], b = d.errs[k]; if (!a) { m.errs[k] = b; n++; } else { a.n = Math.max(a.n, b.n); a.b = Math.max(a.b, b.b); } });
    Object.keys(d.hold).forEach(function (k) { m.hold[k] = Math.min(m.hold[k] || 1, d.hold[k]); });
    m.drive = Math.min(m.drive, d.drive); save(); return n;
  }

  return { failed: failed, drive: drive, rules: rules, base: base, prompt: prompt, learn: learn, diary: diary, grip: grip, said: said, broke: broke, fine: fine, hold: hold, like: like, list: list, forget: forget, clear: clear, dump: dump, load: load, log: function () { return get().log.slice(); }, kindOf: kindOf, RULES: RULES, BASE: BASE };
})();

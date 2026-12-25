/* WeDo 3.0 — описание блоков, иконок и категорий */
window.W = window.W || {};

W.ICONS = {
  flag: '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>',
  cw: '<path d="M19.5 12a7.5 7.5 0 1 1-2.6-5.7"/><path d="M19 3v4.5h-4.5"/>',
  ccw: '<path d="M4.5 12a7.5 7.5 0 1 0 2.6-5.7"/><path d="M5 3v4.5h4.5"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  gear: '<circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  power: '<path d="M13 2 5 13.5h6L10 22l9-12h-6.5z"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.6 1 2.5h6c0-.9.2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r=".6"/><circle cx="15" cy="15" r=".6"/><circle cx="15" cy="9" r=".6"/><circle cx="9" cy="15" r=".6"/><circle cx="12" cy="12" r=".6"/>',
  note: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  hourglass: '<path d="M6 3h12M6 21h12"/><path d="M7.5 3v2.5a4.5 4.5 0 0 0 9 0V3M7.5 21v-2.5a4.5 4.5 0 0 1 9 0V21"/>',
  near: '<rect x="2.5" y="8" width="5" height="8" rx="1.5"/><path d="M11 9a4 4 0 0 1 0 6M14.5 6a8 8 0 0 1 0 12M18 3.5a11.5 11.5 0 0 1 0 17"/>',
  tilt: '<rect x="5" y="7" width="14" height="8" rx="2" transform="rotate(-18 12 11)"/><path d="M4 20h16"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  forever: '<path d="M12 12c-2-3-4-4.5-6-4.5a4.5 4.5 0 0 0 0 9c2 0 4-1.5 6-4.5s4-4.5 6-4.5a4.5 4.5 0 0 1 0 9c-2 0-4-1.5-6-4.5z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9.5h12V10"/><path d="M10 19.5v-5h4v5"/>',
  book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  wand: '<path d="M4 20 15 9"/><path d="M14 4l.8 2.2L17 7l-2.2.8L14 10l-.8-2.2L11 7l2.2-.8zM19 11l.5 1.5L21 13l-1.5.5L19 15l-.5-1.5L17 13l1.5-.5z"/>',
  blocks: '<rect x="3" y="12" width="8" height="8" rx="1.5"/><rect x="13" y="12" width="8" height="8" rx="1.5"/><rect x="8" y="3" width="8" height="8" rx="1.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
  bt: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  pad: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="15.5" cy="11.5" r=".8"/><circle cx="17.5" cy="13.8" r=".8"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  any: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  brick: '<rect x="3" y="9" width="18" height="10" rx="1.5"/><path d="M6 9V6.5h4V9M14 9V6.5h4V9"/>',
  star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.3L12 17.5l-5.5 2.9 1-6.3L3 9.7l6.2-.9z" fill="currentColor" stroke-linejoin="round"/>'
};

W.icon = function (name, size) {
  size = size || 24;
  return '<svg class="ico" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (W.ICONS[name] || '') + '</svg>';
};

W.COLORS = [
  { name: 'Выключить', short: 'Выкл', rgb: [0, 0, 0], css: '#2b3442' },
  { name: 'Красный', rgb: [255, 0, 0], css: '#e8343a' },
  { name: 'Оранжевый', short: 'Оранж.', rgb: [255, 90, 0], css: '#f5811f' },
  { name: 'Жёлтый', rgb: [255, 200, 0], css: '#ffd21f' },
  { name: 'Зелёный', rgb: [0, 255, 0], css: '#2fc35a' },
  { name: 'Голубой', rgb: [0, 200, 255], css: '#27c4ef' },
  { name: 'Синий', rgb: [0, 0, 255], css: '#2f5fe8' },
  { name: 'Фиолетовый', short: 'Фиолет.', rgb: [140, 0, 255], css: '#8a45e6' },
  { name: 'Розовый', rgb: [255, 0, 140], css: '#f2479b' },
  { name: 'Белый', rgb: [255, 255, 255], css: '#ffffff' }
];

/* Ноты: цвета как у детского ксилофона */
W.NOTES = [
  { n: 'До', f: 262, c: '#e8343a' },
  { n: 'Ре', f: 294, c: '#f5811f' },
  { n: 'Ми', f: 330, c: '#ffd21f' },
  { n: 'Фа', f: 349, c: '#2fc35a' },
  { n: 'Соль', f: 392, c: '#27c4ef' },
  { n: 'Ля', f: 440, c: '#2f5fe8' },
  { n: 'Си', f: 494, c: '#8a45e6' },
  { n: 'До²', f: 523, c: '#f2479b' }
];

W.TILTS = [
  { id: 'any', name: 'Любой' },
  { id: 'up', name: 'Вперёд' },
  { id: 'down', name: 'Назад' },
  { id: 'left', name: 'Влево' },
  { id: 'right', name: 'Вправо' }
];

W.CATS = [
  { id: 'motor', name: 'Мотор', color: '#2f6fde', icon: 'gear' },
  { id: 'light', name: 'Свет', color: '#e9a800', icon: 'bulb' },
  { id: 'sound', name: 'Звук', color: '#8a4fd8', icon: 'note' },
  { id: 'wait', name: 'Ждать', color: '#ef7414', icon: 'hourglass' },
  { id: 'loop', name: 'Повтор', color: '#1f9d55', icon: 'repeat' }
];
W.START_COLOR = '#1f9d55';

var secParam = function (def) {
  return { kind: 'num', min: 0.5, max: 10, step: 0.5, def: def, presets: [0.5, 1, 2, 3, 5], fmt: function (v) { return String(v).replace('.', ',') + ' с'; } };
};
var nearParam = { kind: 'num', min: 1, max: 9, step: 1, def: 4, presets: [2, 4, 6, 8], fmt: function (v) { return 'ближе ' + v; } };

W.LEVELS = [
  { n: 1, name: 'Первые шаги' },
  { n: 2, name: 'Датчики' },
  { n: 3, name: 'Изобретатель' }
];

/* level — с какого уровня блок есть в палитре */
W.BLOCKS = {
  start:      { cat: 'start', level: 1, trigger: true, icon: 'flag', label: 'Старт', hint: 'Строка начнётся, когда нажмёшь зелёную кнопку' },
  onNear:     { cat: 'start', level: 3, trigger: true, icon: 'near', label: 'Когда близко', short: 'Близко', param: nearParam, hint: 'Строка начнётся, когда что-то подойдёт к датчику' },
  onTilt:     { cat: 'start', level: 3, trigger: true, icon: 'tilt', label: 'Когда наклон', short: 'Наклон', param: { kind: 'tilt', def: 'any' }, hint: 'Строка начнётся, когда датчик наклонят' },

  motorFwd:   { cat: 'motor', level: 1, icon: 'cw', label: 'По часовой', short: 'По часовой', param: secParam(2), hint: 'Мотор крутится по часовой стрелке и останавливается' },
  motorBack:  { cat: 'motor', level: 1, icon: 'ccw', label: 'Против часовой', short: 'Против', param: secParam(2), hint: 'Мотор крутится против часовой стрелки и останавливается' },
  motorOn:    { cat: 'motor', level: 2, icon: 'gear', label: 'Включить', param: { kind: 'dir', def: 'cw' }, hint: 'Мотор крутится, пока его не остановят' },
  motorPower: { cat: 'motor', level: 2, icon: 'power', label: 'Сила', param: { kind: 'num', min: 1, max: 10, step: 1, def: 8, presets: [2, 4, 6, 8, 10], fmt: function (v) { return v + ' из 10'; } }, hint: 'Насколько быстро крутится мотор' },
  motorStop:  { cat: 'motor', level: 1, icon: 'stop', label: 'Стоп мотор', short: 'Стоп', hint: 'Мотор останавливается' },

  light:      { cat: 'light', level: 1, icon: 'bulb', label: 'Свет', param: { kind: 'color', def: 4 }, hint: 'Лампочка на хабе загорается этим цветом' },
  lightRandom:{ cat: 'light', level: 3, icon: 'dice', label: 'Любой цвет', short: 'Любой', hint: 'Лампочка загорается случайным цветом' },

  sound:      { cat: 'sound', level: 1, icon: 'note', label: 'Нота', param: { kind: 'note', def: 0 }, hint: 'Хаб играет ноту' },

  wait:       { cat: 'wait', level: 1, icon: 'hourglass', label: 'Ждать', param: secParam(1), hint: 'Программа ждёт и потом идёт дальше' },
  waitNear:   { cat: 'wait', level: 2, icon: 'near', label: 'Ждать: близко', short: 'Близко', param: nearParam, hint: 'Ждём, пока что-то подойдёт к датчику расстояния' },
  waitTilt:   { cat: 'wait', level: 2, icon: 'tilt', label: 'Ждать: наклон', short: 'Наклон', param: { kind: 'tilt', def: 'any' }, hint: 'Ждём, пока датчик наклона наклонят' },

  repeat:     { cat: 'loop', level: 1, icon: 'repeat', label: 'Повторить', short: 'Повтор', param: { kind: 'num', min: 2, max: 10, step: 1, def: 3, presets: [2, 3, 4, 5, 10], fmt: function (v) { return '× ' + v; } }, hint: 'Повторяет всё, что стоит слева, ещё раз' },
  forever:    { cat: 'loop', level: 2, icon: 'forever', label: 'Всегда', hint: 'Повторяет всё, что стоит слева, без конца' }
};

W.catColor = function (catId) {
  if (catId === 'start') return W.START_COLOR;
  for (var i = 0; i < W.CATS.length; i++) if (W.CATS[i].id === catId) return W.CATS[i].color;
  return '#555';
};

W.paramText = function (b) {
  var def = W.BLOCKS[b.type];
  if (!def || !def.param) return '';
  var p = def.param, v = b.p;
  if (p.kind === 'num') return p.fmt(v);
  if (p.kind === 'color') return W.COLORS[v].short || W.COLORS[v].name;
  if (p.kind === 'note') return W.NOTES[v].n;
  if (p.kind === 'tilt') { for (var i = 0; i < W.TILTS.length; i++) if (W.TILTS[i].id === v) return W.TILTS[i].name; }
  if (p.kind === 'dir') return v === 'cw' ? 'по часовой' : 'против';
  return '';
};

var uid = 1;
W.newId = function () { return 'b' + Date.now().toString(36) + (uid++); };
W.makeBlock = function (type) {
  var def = W.BLOCKS[type];
  return { id: W.newId(), type: type, p: def.param ? def.param.def : null };
};
W.makeRow = function () { return { id: W.newId(), blocks: [W.makeBlock('start')] }; };

/* Примеры программ */
W.EXAMPLES = [
  { name: 'Вентилятор', level: 1, rows: [['start', ['light', 4], ['motorFwd', 3], ['light', 0]]] },
  { name: 'Танец', level: 1, rows: [['start', ['motorFwd', 1], ['sound', 4], ['motorBack', 1], ['sound', 0], ['repeat', 3]]] },
  { name: 'Сигнализация', level: 2, rows: [['start', ['waitNear', 4], ['light', 1], ['sound', 7], ['wait', 0.5], ['light', 6], ['sound', 4], ['wait', 0.5], ['light', 0], ['forever', null]]] },
  { name: 'Светофор', level: 1, rows: [['start', ['light', 1], ['wait', 2], ['light', 3], ['wait', 1], ['light', 4], ['wait', 2], ['repeat', 3]]] }
];
W.buildExample = function (ex) {
  return ex.rows.map(function (r) {
    return {
      id: W.newId(),
      blocks: r.map(function (item) {
        if (typeof item === 'string') return W.makeBlock(item);
        var b = W.makeBlock(item[0]);
        if (item[1] !== null) b.p = item[1];
        return b;
      })
    };
  });
};

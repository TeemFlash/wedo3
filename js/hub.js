/* WeDo 3.0 — хаб: подключение по Bluetooth к WeDo 2.0 и симулятор.
   Протокол сверен с расширением WeDo 2.0 в Scratch 3 (scratch-vm, scratch3_wedo2). */
(function () {
  var SVC_DEVICE = '00001523-1212-efde-1523-785feabcd123';
  var SVC_IO = '00004f0e-1212-efde-1523-785feabcd123';
  var CH_ATTACHED_IO = '00001527-1212-efde-1523-785feabcd123';
  var CH_INPUT_VALUES = '00001560-1212-efde-1523-785feabcd123';
  var CH_INPUT_COMMAND = '00001563-1212-efde-1523-785feabcd123';
  var CH_OUTPUT_COMMAND = '00001565-1212-efde-1523-785feabcd123';

  var DEV = { MOTOR: 1, PIEZO: 22, LED: 23, TILT: 34, DISTANCE: 35 };
  var DEV_NAME = { 1: 'motor', 34: 'tilt', 35: 'distance' };
  var LED_PORT = 6, PIEZO_PORT = 5;
  var TILT_THRESHOLD = 15;

  function Hub() {
    this.mode = 'sim'; // 'sim' | 'ble' | 'connecting'
    this.name = '';
    this.device = null;
    this.out = null;
    this.inCmd = null;
    this.q = Promise.resolve();
    this.ports = [null, null]; // 'motor' | 'distance' | 'tilt' | null (только для ble)
    this.state = {
      motor: 0,           // -100..100 (знак = направление)
      led: W.COLORS[6].css,
      tone: null,         // имя ноты, пока звучит
      distance: 10,       // 0 (вплотную) .. 10 (ничего нет)
      tiltX: 0, tiltY: 0  // градусы со знаком
    };
    this.listeners = [];
    this.audio = null;
  }

  Hub.prototype.on = function (fn) { this.listeners.push(fn); };
  Hub.prototype.emit = function () { var s = this; this.listeners.forEach(function (fn) { fn(s); }); };
  Hub.prototype.isReal = function () { return this.mode === 'ble'; };
  Hub.bluetoothAvailable = function () { return !!(navigator.bluetooth && navigator.bluetooth.requestDevice); };

  /* ---------- Bluetooth ---------- */
  Hub.prototype.connect = async function () {
    if (!Hub.bluetoothAvailable()) throw new Error('no-bluetooth');
    var self = this;
    var device = await navigator.bluetooth.requestDevice({
      filters: [{ services: [SVC_DEVICE] }],
      optionalServices: [SVC_IO]
    });
    this.mode = 'connecting'; this.emit();
    try {
      device.addEventListener('gattserverdisconnected', function () { self._onDisconnect(); });
      var server = await device.gatt.connect();
      var dev = await server.getPrimaryService(SVC_DEVICE);
      var io = await server.getPrimaryService(SVC_IO);
      this.out = await io.getCharacteristic(CH_OUTPUT_COMMAND);
      this.inCmd = await io.getCharacteristic(CH_INPUT_COMMAND);
      var inVals = await io.getCharacteristic(CH_INPUT_VALUES);
      var attached = await dev.getCharacteristic(CH_ATTACHED_IO);
      this.device = device;
      this.name = device.name || 'WeDo 2.0';
      this.ports = [null, null];
      this.state.distance = 10; this.state.tiltX = 0; this.state.tiltY = 0;
      this.mode = 'ble';

      inVals.addEventListener('characteristicvaluechanged', function (e) { self._onValue(new Uint8Array(e.target.value.buffer)); });
      await inVals.startNotifications();
      attached.addEventListener('characteristicvaluechanged', function (e) { self._onAttached(new Uint8Array(e.target.value.buffer)); });
      await attached.startNotifications();

      // Лампочка в режим RGB и синий цвет как знак «подключено»
      this._write(this.inCmd, [1, 2, LED_PORT, DEV.LED, 1, 0, 0, 0, 0, 0, 0]);
      this.led(W.COLORS[6]);
      this.emit();
    } catch (err) {
      try { device.gatt.disconnect(); } catch (e) { /* ignore */ }
      this.mode = 'sim'; this.emit();
      throw err;
    }
  };

  Hub.prototype.disconnect = function () {
    if (this.device && this.device.gatt.connected) {
      this.stopAll();
      var d = this.device;
      this.q.then(function () { d.gatt.disconnect(); });
    } else this._onDisconnect();
  };

  Hub.prototype._onDisconnect = function () {
    this.mode = 'sim'; this.device = null; this.out = null; this.inCmd = null;
    this.ports = [null, null];
    this.state.motor = 0; this.state.distance = 10; this.state.tiltX = 0; this.state.tiltY = 0;
    this.emit();
  };

  Hub.prototype._write = function (ch, bytes) {
    if (!ch) return this.q;
    var data = new Uint8Array(bytes.map(function (b) { return b & 0xff; }));
    this.q = this.q.then(function () { return ch.writeValue(data); }).catch(function (e) { console.warn('BLE write', e); });
    return this.q;
  };

  Hub.prototype._onAttached = function (d) {
    var port = d[0];
    if (port !== 1 && port !== 2) return;
    if (d[1] === 0) { this.ports[port - 1] = null; this.emit(); return; }
    var type = d[3];
    this.ports[port - 1] = DEV_NAME[type] || null;
    if (type === DEV.TILT || type === DEV.DISTANCE) {
      // режим 0, дельта 1, единицы (наклон 0, расстояние 1), уведомления вкл.
      this._write(this.inCmd, [1, 2, port, type, 0, 1, 0, 0, 0, type === DEV.DISTANCE ? 1 : 0, 1]);
    }
    this.emit();
  };

  Hub.prototype._onValue = function (d) {
    var port = d[1];
    var kind = this.ports[port - 1];
    if (kind === 'distance') this.state.distance = Math.min(10, d[2]);
    if (kind === 'tilt') {
      this.state.tiltX = d[2] > 127 ? d[2] - 256 : d[2];
      this.state.tiltY = d[3] > 127 ? d[3] - 256 : d[3];
    }
    this.emit();
  };

  Hub.prototype._motorPorts = function () {
    var res = [];
    for (var i = 0; i < 2; i++) if (this.ports[i] === 'motor') res.push(i + 1);
    return res;
  };

  /* ---------- Команды (одинаковые для симулятора и хаба) ---------- */
  /* power: -100..100. На хабе мотор крутится только от ~30%, поэтому 1..100 → 30..100 */
  Hub.prototype.motor = function (power) {
    this.state.motor = power;
    if (this.isReal()) {
      var sign = power < 0 ? -1 : 1, p = Math.abs(power);
      var raw = p === 0 ? 0 : Math.round(30 + 0.7 * p) * sign;
      var self = this;
      this._motorPorts().forEach(function (port) { self._write(self.out, [port, 1, 1, raw]); });
    }
    this.emit();
  };

  Hub.prototype.brake = function () {
    this.state.motor = 0;
    if (this.isReal()) {
      var self = this;
      this._motorPorts().forEach(function (port) { self._write(self.out, [port, 1, 1, 127]); });
      setTimeout(function () {
        if (self.state.motor === 0) self._motorPorts().forEach(function (port) { self._write(self.out, [port, 1, 1, 0]); });
      }, 120);
    }
    this.emit();
  };

  Hub.prototype.led = function (color) {
    this.state.led = color.css;
    if (this.isReal()) this._write(this.out, [LED_PORT, 4, 3].concat(color.rgb));
    this.emit();
  };

  Hub.prototype.tone = function (note, ms) {
    var self = this;
    this.state.tone = note.n;
    if (this.isReal()) {
      this._write(this.out, [PIEZO_PORT, 2, 4, note.f, note.f >> 8, ms, ms >> 8]);
    } else {
      this._beep(note.f, ms);
    }
    this.emit();
    clearTimeout(this._toneTimer);
    this._toneTimer = setTimeout(function () { self.state.tone = null; self.emit(); }, ms);
  };

  Hub.prototype._beep = function (f, ms) {
    try {
      if (!this.audio) this.audio = new (window.AudioContext || window.webkitAudioContext)();
      var ctx = this.audio, t = ctx.currentTime;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + ms / 1000 + 0.05);
    } catch (e) { /* без звука */ }
  };

  Hub.prototype.stopAll = function () {
    if (this.state.motor !== 0 || this.isReal()) this.brake();
    if (this.isReal()) this._write(this.out, [PIEZO_PORT, 3]);
    this.state.tone = null;
    this.emit();
  };

  /* ---------- Датчики ---------- */
  Hub.prototype.hasSensor = function (kind) {
    if (!this.isReal()) return true;
    return this.ports[0] === kind || this.ports[1] === kind;
  };
  Hub.prototype.isNear = function (threshold) { return this.state.distance < threshold; };
  Hub.prototype.isTilted = function (dir) {
    var x = this.state.tiltX, y = this.state.tiltY, t = TILT_THRESHOLD;
    switch (dir) {
      case 'up': return -y >= t;
      case 'down': return y >= t;
      case 'left': return -x >= t;
      case 'right': return x >= t;
      default: return Math.abs(x) >= t || Math.abs(y) >= t;
    }
  };

  /* Симулятор: ручное управление датчиками */
  Hub.prototype.simDistance = function (v) { if (!this.isReal()) { this.state.distance = v; this.emit(); } };
  Hub.prototype.simTilt = function (dir) {
    if (this.isReal()) return;
    var m = { any: [0, 0], up: [0, -30], down: [0, 30], left: [-30, 0], right: [30, 0] }[dir] || [0, 0];
    this.state.tiltX = m[0]; this.state.tiltY = m[1];
    this.emit();
  };
  Hub.prototype.tiltName = function () {
    var dirs = ['up', 'down', 'left', 'right'];
    for (var i = 0; i < dirs.length; i++) if (this.isTilted(dirs[i])) return dirs[i];
    return 'flat';
  };

  W.Hub = Hub;
})();

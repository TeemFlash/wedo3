/* WeDo 3.0 — исполнитель программ.
   Строки работают одновременно. «Повторить ×N» и «Всегда» повторяют всё, что слева в строке. */
(function () {
  var STOP = { stopped: true };
  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function Engine(hub, cb) {
    this.hub = hub;
    this.cb = cb || {};          // onActive(blockId, on), onState(running), onMissing(kind)
    this.token = 0;
    this.running = false;
    this.power = 8;              // 1..10
    this.dir = 1;                // направление «включённого» мотора
  }

  Engine.prototype.alive = function (tok) { return tok === this.token; };

  Engine.prototype.sleep = async function (ms, tok) {
    var end = performance.now() + ms;
    while (true) {
      if (!this.alive(tok)) throw STOP;
      var left = end - performance.now();
      if (left <= 0) return;
      await delay(Math.min(40, left));
    }
  };

  Engine.prototype.until = async function (fn, tok) {
    while (!fn()) {
      if (!this.alive(tok)) throw STOP;
      await delay(40);
    }
  };

  Engine.prototype.mark = function (id, on) { if (this.cb.onActive) this.cb.onActive(id, on); };

  Engine.prototype.start = function (rows) {
    this.stop(true);
    var tok = ++this.token, self = this;
    this.running = true;
    this.power = 8;
    if (this.cb.onState) this.cb.onState(true);
    var jobs = rows.map(function (row) { return self.runRow(row, tok); });
    Promise.all(jobs).then(function () {
      if (self.alive(tok)) { self.running = false; if (self.cb.onState) self.cb.onState(false); }
    });
  };

  Engine.prototype.stop = function (silent) {
    this.token++;
    var wasRunning = this.running;
    this.running = false;
    this.hub.stopAll();
    if (this.cb.onClear) this.cb.onClear();
    if (!silent && wasRunning && this.cb.onState) this.cb.onState(false);
  };

  /* Проверить одну строку: нажали на «Старт» в строке */
  Engine.prototype.runRowOnce = function (row) {
    this.stop(true);
    var tok = ++this.token, self = this;
    this.running = true;
    if (this.cb.onState) this.cb.onState(true);
    this.seq(row.blocks, tok).catch(function () {}).then(function () {
      if (self.alive(tok)) { self.running = false; if (self.cb.onState) self.cb.onState(false); }
    });
  };

  /* Проверить один блок */
  Engine.prototype.tryBlock = function (block) {
    this.stop(true);
    var tok = ++this.token, self = this;
    this.running = true;
    if (this.cb.onState) this.cb.onState(true);
    this.exec(block, tok).catch(function () {}).then(function () {
      if (self.alive(tok)) {
        if (block.type === 'motorOn') return; // включённый мотор продолжает крутиться до «Стоп»
        self.running = false; if (self.cb.onState) self.cb.onState(false);
      }
    });
  };

  Engine.prototype.triggerCond = function (b) {
    var hub = this.hub;
    if (b.type === 'onNear') return function () { return hub.isNear(b.p); };
    if (b.type === 'onTilt') return function () { return hub.isTilted(b.p); };
    return null;
  };

  Engine.prototype.runRow = async function (row, tok) {
    var trig = row.blocks[0];
    try {
      if (!trig || trig.type === 'start') {
        this.mark(trig && trig.id, true);
        await this.sleep(150, tok);
        this.mark(trig && trig.id, false);
        await this.seq(row.blocks, tok);
        return;
      }
      var cond = this.triggerCond(trig);
      this.checkSensor(trig.type === 'onNear' ? 'distance' : 'tilt');
      if (this.cb.onArmed) this.cb.onArmed(trig.id, true);
      while (this.alive(tok)) {
        await this.until(cond, tok);
        if (this.cb.onArmed) this.cb.onArmed(trig.id, false);
        this.mark(trig.id, true);
        await this.sleep(150, tok);
        this.mark(trig.id, false);
        await this.seq(row.blocks, tok);
        await this.until(function () { return !cond(); }, tok);
        if (this.cb.onArmed) this.cb.onArmed(trig.id, true);
      }
    } catch (e) {
      if (e !== STOP) console.error(e);
    }
  };

  Engine.prototype.seq = async function (blocks, tok) {
    var counters = {};
    var i = 1;
    while (i < blocks.length) {
      if (!this.alive(tok)) throw STOP;
      var b = blocks[i];
      if (b.type === 'repeat') {
        this.mark(b.id, true); await this.sleep(180, tok); this.mark(b.id, false);
        var done = counters[b.id] || 1;
        if (done < b.p) { counters[b.id] = done + 1; i = 1; continue; }
        delete counters[b.id]; i++; continue;
      }
      if (b.type === 'forever') {
        this.mark(b.id, true); await this.sleep(180, tok); this.mark(b.id, false);
        counters = {};
        i = 1; continue;
      }
      this.mark(b.id, true);
      try { await this.exec(b, tok); }
      finally { this.mark(b.id, false); }
      i++;
    }
  };

  Engine.prototype.checkSensor = function (kind) {
    if (!this.hub.hasSensor(kind) && this.cb.onMissing) this.cb.onMissing(kind);
  };

  Engine.prototype.pct = function () { return this.power * 10; };

  Engine.prototype.exec = async function (b, tok) {
    var hub = this.hub;
    switch (b.type) {
      case 'motorFwd':
      case 'motorBack':
        this.dir = b.type === 'motorFwd' ? 1 : -1;
        hub.motor(this.dir * this.pct());
        try { await this.sleep(b.p * 1000, tok); }
        finally { if (this.alive(tok)) hub.brake(); }
        break;
      case 'motorOn':
        this.dir = b.p === 'ccw' ? -1 : 1;
        hub.motor(this.dir * this.pct());
        await this.sleep(200, tok);
        break;
      case 'motorPower':
        this.power = b.p;
        if (hub.state.motor !== 0) hub.motor((hub.state.motor > 0 ? 1 : -1) * this.pct());
        await this.sleep(200, tok);
        break;
      case 'motorStop':
        hub.brake();
        await this.sleep(200, tok);
        break;
      case 'light':
        hub.led(W.COLORS[b.p]);
        await this.sleep(250, tok);
        break;
      case 'lightRandom':
        hub.led(W.COLORS[1 + Math.floor(Math.random() * 9)]);
        await this.sleep(250, tok);
        break;
      case 'sound':
        hub.tone(W.NOTES[b.p], 400);
        await this.sleep(450, tok);
        break;
      case 'wait':
        await this.sleep(b.p * 1000, tok);
        break;
      case 'waitNear':
        this.checkSensor('distance');
        await this.until(function () { return hub.isNear(b.p); }, tok);
        break;
      case 'waitTilt':
        this.checkSensor('tilt');
        await this.until(function () { return hub.isTilted(b.p); }, tok);
        break;
      case 'start': case 'onNear': case 'onTilt':
        await this.sleep(200, tok);
        break;
    }
  };

  W.Engine = Engine;
})();

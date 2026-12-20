/* WeDo 3.0 — 3D-рендер деталей LDraw для инструкций сборки.
   Детали лежат в parts/<номер>.json (координаты LDraw × 10). Рисуем WebGL'ем в стиле
   бумажных инструкций: плоские цвета, мягкий свет, тёмные рёбра и контуры круглых деталей. */
var LD = (function () {
  'use strict';

  /* Цвета LDraw: код → [заливка, ребро] (из LDConfig.ldr) */
  var COLORS = {
    0: ['#1B2A34', '#595959', 'Чёрный'], 1: ['#1E5AA8', '#0f2d54', 'Синий'], 2: ['#00852B', '#004215', 'Зелёный'], 10: ['#58AB41', '#2c5520', 'Ярко-зелёный'],
    4: ['#B40000', '#5a0000', 'Красный'], 5: ['#D3359D', '#691a4e', 'Розовый'], 14: ['#FAC80A', '#7d6405', 'Жёлтый'],
    15: ['#F4F4F4', '#7a7a7a', 'Белый'], 18: ['#FFD67F', '#806b3f', 'Светло-жёлтый'], 19: ['#B0A06F', '#585037', 'Бежевый'],
    25: ['#D67923', '#6b3c11', 'Оранжевый'], 26: ['#901F76', '#480f3b', 'Пурпурный'], 27: ['#A5CA18', '#52650c', 'Салатовый'],
    28: ['#897D62', '#443e31', 'Тёмно-бежевый'], 29: ['#FF9ECD', '#804f66', 'Светло-розовый'],
    32: ['#202020', '#000000', ''], 47: ['#E8F0F4', '#9aa7ad', 'Прозрачный'], 43: ['#C1DFF0', '#61707a', 'Прозрачный голубой'], 46: ['#F5CD2F', '#B49208', ''],
    70: ['#5F3109', '#2f1804', 'Коричневый'], 71: ['#A0A5A9', '#4d5154', 'Светло-серый'], 72: ['#6C6E68', '#363734', 'Тёмно-серый'],
    73: ['#7396C8', '#394b64', 'Голубой'], 79: ['#EEEEEE', '#BABABA', ''], 191: ['#FCAC00', '#7e5600', 'Оранжевый'],
    226: ['#FFEC6C', '#807636', 'Лимонный'], 256: ['#1B2A34', '#595959', ''], 272: ['#19325A', '#0c192d', 'Тёмно-синий'],
    320: ['#720012', '#390009', 'Тёмно-красный'], 321: ['#469BC3', '#234e62', 'Лазурный'], 322: ['#68C3E2', '#346271', 'Лазурный'],
    326: ['#E2F99A', '#717d4d', 'Светло-салатовый'], 334: ['#DFC176', '#C2982E', ''], 494: ['#D0D0D0', '#686868', '']
  };
  function rgb(hex) { return [parseInt(hex.substr(1, 2), 16) / 255, parseInt(hex.substr(3, 2), 16) / 255, parseInt(hex.substr(5, 2), 16) / 255]; }
  function colorOf(code) { return COLORS[code] || COLORS[71]; }

  /* ---------- загрузка деталей ----------
     Сначала ищем готовую деталь в parts/<номер>.json (детали набора WeDo 2.0, работают без сети).
     Если такой нет (например, в загруженной модели из Stud.io), качаем исходник LDraw
     с зеркала библиотеки и разворачиваем все подфайлы прямо в браузере. */
  var cache = {};
  var base = 'parts/';
  var MIRROR = 'https://raw.githubusercontent.com/gkjohnson/ldraw-parts-library/master/complete/ldraw/';
  var datCache = {};
  function normName(n) { return n.trim().toLowerCase().replace(/\\/g, '/'); }
  function partId(n) { return normName(n).replace(/\.dat$/, ''); }
  function fetchDat(name) {
    name = normName(name);
    if (datCache[name]) return datCache[name];
    var dirs = name.indexOf('s/') === 0 ? ['parts/'] : (name.indexOf('48/') === 0 || name.indexOf('8/') === 0 ? ['p/'] : ['parts/', 'p/']);
    var i = 0;
    function next() {
      if (i >= dirs.length) return Promise.resolve(null);
      var url = MIRROR + dirs[i++] + encodeURI(name);
      return fetch(url).then(function (r) { return r.ok ? r.text() : next(); }, next);
    }
    datCache[name] = next();
    return datCache[name];
  }
  var IDM = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
  function mul(a, b) {
    return [a[0] + a[3] * b[0] + a[4] * b[1] + a[5] * b[2], a[1] + a[6] * b[0] + a[7] * b[1] + a[8] * b[2], a[2] + a[9] * b[0] + a[10] * b[1] + a[11] * b[2],
      a[3] * b[3] + a[4] * b[6] + a[5] * b[9], a[3] * b[4] + a[4] * b[7] + a[5] * b[10], a[3] * b[5] + a[4] * b[8] + a[5] * b[11],
      a[6] * b[3] + a[7] * b[6] + a[8] * b[9], a[6] * b[4] + a[7] * b[7] + a[8] * b[10], a[6] * b[5] + a[7] * b[8] + a[8] * b[11],
      a[9] * b[3] + a[10] * b[6] + a[11] * b[9], a[9] * b[4] + a[10] * b[7] + a[11] * b[10], a[9] * b[5] + a[10] * b[8] + a[11] * b[11]];
  }
  /* Разворачивает .dat со всеми подфайлами в формат parts/*.json */
  function flattenDat(name, local) {
    var out = { t: {}, l: [], c: [], n: '' };
    function walk(nm, m, col, depth) {
      var src = local && local[normName(nm)];
      return (src != null ? Promise.resolve(src) : fetchDat(nm)).then(function (txt) {
        if (txt == null || depth > 40) return;
        var subs = [];
        txt.split(/\r?\n/).forEach(function (line, ln) {
          var p = line.trim().split(/\s+/);
          if (!out.n && depth === 0 && p[0] === '0' && ln === 0) out.n = line.trim().slice(1).trim();
          if (p.length < 8) return;
          var c = +p[1]; if (c === 16) c = col;
          var v, k, pt = function (o) { var x = +p[o], y = +p[o + 1], z = +p[o + 2]; return tp(m, x, y, z); };
          if (p[0] === '1' && p.length >= 15) {
            v = p.slice(2, 14).map(Number);
            subs.push([p.slice(14).join(' '), mul(m, v), c]);
          } else if (p[0] === '2') {
            out.l.push.apply(out.l, pt(2).concat(pt(5)).map(q10));
          } else if (p[0] === '3' || p[0] === '4') {
            var key = String(c), arr = out.t[key] || (out.t[key] = []);
            var a = pt(2), b = pt(5), d = pt(8);
            arr.push.apply(arr, a.concat(b, d).map(q10));
            if (p[0] === '4') { k = pt(11); arr.push.apply(arr, a.concat(d, k).map(q10)); }
          } else if (p[0] === '5') {
            out.c.push.apply(out.c, pt(2).concat(pt(5), pt(8), pt(11)).map(q10));
          }
        });
        return Promise.all(subs.map(function (s) { return walk(s[0], s[1], s[2], depth + 1); }));
      });
    }
    function q10(v) { return Math.round(v * 10); }
    return walk(name, IDM, 16, 0).then(function () {
      var b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], any = false;
      Object.keys(out.t).forEach(function (k) {
        var a = out.t[k];
        for (var i = 0; i < a.length; i += 3) for (var j = 0; j < 3; j++) { any = true; if (a[i + j] < b[j]) b[j] = a[i + j]; if (a[i + j] > b[j + 3]) b[j + 3] = a[i + j]; }
      });
      if (!any) throw new Error('Нет детали ' + name);
      out.b = b;
      return out;
    });
  }
  function loadPart(id) {
    if (!cache[id]) {
      cache[id] = fetch(base + id + '.json').then(function (r) {
        if (!r.ok) throw new Error('нет');
        return r.json();
      }).catch(function () { return flattenDat(id + '.dat'); });
      cache[id].catch(function () { delete cache[id]; });
    }
    return cache[id];
  }
  function loadAll(ids) {
    var u = {};
    ids.forEach(function (i) { u[i] = 1; });
    var list = Object.keys(u);
    return Promise.all(list.map(function (id) { return loadPart(id).catch(function () { return null; }); })).then(function (arr) {
      var m = {};
      list.forEach(function (id, k) { if (arr[k]) m[id] = arr[k]; });
      return m;
    });
  }

  /* ---------- модель .ldr / .mpd → список деталей с шагами ----------
     Подмодели MPD разворачиваются, шаги берутся из "0 STEP" главной модели. */
  function parseModel(text) {
    var files = {}, order = [], cur = null;
    text.split(/\r?\n/).forEach(function (line) {
      var t = line.trim(), p = t.split(/\s+/);
      if (p[0] === '0' && p[1] === 'FILE') { cur = normName(p.slice(2).join(' ')); files[cur] = []; order.push(cur); return; }
      if (p[0] === '0' && p[1] === 'NOFILE') { cur = null; return; }
      if (cur == null) { cur = '__main__'; files[cur] = []; order.push(cur); }
      files[cur].push(t);
    });
    var title = '';
    var main = order[0];
    var items = [];
    var stepNo = 0;
    function expand(name, m, col, top, depth) {
      (files[name] || []).forEach(function (t) {
        var p = t.split(/\s+/);
        if (top && p[0] === '0') {
          if (p[1] === 'STEP' || p[1] === 'ROTSTEP') stepNo++;
          if (!title && p.length > 1 && p[1] !== 'FILE' && p[1] !== 'Name:' && p[1] !== 'Author:' && p[1].charAt(0) !== '!' && p[1] !== 'BFC' && p[1] !== 'STEP') title = p.slice(1).join(' ');
          return;
        }
        if (p[0] !== '1' || p.length < 15) return;
        var c = +p[1]; if (c === 16) c = col;
        var mm = mul(m, p.slice(2, 14).map(Number));
        var ref = normName(p.slice(14).join(' '));
        if (files[ref] && depth < 20) expand(ref, mm, c, false, depth + 1);
        else items.push({ id: partId(ref), color: c, m: mm, step: stepNo });
      });
    }
    expand(main, IDM, 16, true, 0);
    var hasSteps = items.some(function (it) { return it.step > 0; });
    return { title: title, items: items, hasSteps: hasSteps };
  }

  /* ---------- матрицы: размещение [x,y,z, a,b,c, d,e,f, g,h,i] как в LDraw ---------- */
  function tp(m, x, y, z) {
    return [m[0] + m[3] * x + m[4] * y + m[5] * z, m[1] + m[6] * x + m[7] * y + m[8] * z, m[2] + m[9] * x + m[10] * y + m[11] * z];
  }

  /* ---------- WebGL ---------- */
  var VS_TRI = 'attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform mat4 M;uniform mat4 N;uniform vec3 L;varying vec3 vc;' +
    'void main(){vec4 q=M*vec4(p,1.0);gl_Position=q;vec3 nn=normalize((N*vec4(n,0.0)).xyz);if(nn.z>0.0)nn=-nn;' +
    'float d=max(dot(nn,L),0.0);vc=c*(0.58+0.42*d)+vec3(0.06)*pow(d,8.0);}';
  var FS_TRI = 'precision mediump float;varying vec3 vc;void main(){gl_FragColor=vec4(vc,1.0);}';
  var VS_LINE = 'attribute vec3 p;attribute vec3 c;uniform mat4 M;varying vec3 vc;void main(){gl_Position=M*vec4(p,1.0);gl_Position.z-=0.0006;vc=c;}';
  /* условные линии: рисуем, только если контрольные точки по одну сторону от линии на экране */
  var VS_COND = 'attribute vec3 p;attribute vec3 o;attribute vec3 c1;attribute vec3 c2;attribute vec3 c;uniform mat4 M;varying vec3 vc;' +
    'void main(){vec4 a=M*vec4(p,1.0);vec2 b=(M*vec4(o,1.0)).xy;vec2 k1=(M*vec4(c1,1.0)).xy;vec2 k2=(M*vec4(c2,1.0)).xy;' +
    'vec2 d=b-a.xy;float s1=d.x*(k1.y-a.y)-d.y*(k1.x-a.x);float s2=d.x*(k2.y-a.y)-d.y*(k2.x-a.x);' +
    'gl_Position=a;gl_Position.z-=0.0006;if(s1*s2<0.0)gl_Position=vec4(2.0,2.0,2.0,1.0);vc=c;}';
  var FS_LINE = FS_TRI;

  function Renderer() {
    this.canvas = document.createElement('canvas');
    var gl = this.canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: false }) ||
      this.canvas.getContext('experimental-webgl', { preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL недоступен');
    this.gl = gl;
    this.tri = prog(gl, VS_TRI, FS_TRI);
    this.line = prog(gl, VS_LINE, FS_LINE);
    this.cond = prog(gl, VS_COND, FS_LINE);
    this.buf = gl.createBuffer();
  }
  function prog(gl, vs, fs) {
    function sh(t, s) {
      var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x));
      return x;
    }
    var p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  /* Вид: широта/долгота как в LDView (по умолчанию 30° и 45°) */
  function viewRot(lat, lon) {
    var a = lon * Math.PI / 180, b = -lat * Math.PI / 180;
    var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    /* LDraw: Y вниз. Экран: x вправо, y вверх, z от зрителя */
    return function (x, y, z) {
      var X = ca * x - sa * z, Z = sa * x + ca * z, Y = -y;
      return [X, cb * Y - sb * Z, sb * Y + cb * Z];
    };
  }

  /* Собирает геометрию сцены: items = [{id, color, m, ghost}] */
  function build(items, parts) {
    var T = [], Lq = [], C = [];
    items.forEach(function (it) {
      var P = parts[it.id]; if (!P) return;
      var m = it.m || [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
      var main = colorOf(it.color);
      var edge = rgb(main[1]);
      Object.keys(P.t).forEach(function (code) {
        var cc = code === '16' ? it.color : +code;
        var col = rgb(colorOf(cc)[0]);
        if (it.ghost) col = col.map(function (v) { return v * 0.45 + 0.55; });
        var a = P.t[code];
        for (var i = 0; i < a.length; i += 9) {
          var p0 = tp(m, a[i] / 10, a[i + 1] / 10, a[i + 2] / 10), p1 = tp(m, a[i + 3] / 10, a[i + 4] / 10, a[i + 5] / 10), p2 = tp(m, a[i + 6] / 10, a[i + 7] / 10, a[i + 8] / 10);
          T.push(p0, p1, p2, col);
        }
      });
      var ec = it.ghost ? edge.map(function (v) { return v * 0.4 + 0.6; }) : edge;
      var l = P.l;
      for (var j = 0; j < l.length; j += 6) Lq.push(tp(m, l[j] / 10, l[j + 1] / 10, l[j + 2] / 10), tp(m, l[j + 3] / 10, l[j + 4] / 10, l[j + 5] / 10), ec);
      var c = P.c;
      for (var k = 0; k < c.length; k += 12) {
        C.push(tp(m, c[k] / 10, c[k + 1] / 10, c[k + 2] / 10), tp(m, c[k + 3] / 10, c[k + 4] / 10, c[k + 5] / 10),
          tp(m, c[k + 6] / 10, c[k + 7] / 10, c[k + 8] / 10), tp(m, c[k + 9] / 10, c[k + 10] / 10, c[k + 11] / 10), ec);
      }
    });
    return { T: T, L: Lq, C: C };
  }

  /* Рисует сцену. opts: {width, height, lat, lon, pad, bg, fitItems} → canvas */
  Renderer.prototype.render = function (items, parts, opts) {
    opts = opts || {};
    var W = opts.width || 800, H = opts.height || 600;
    var gl = this.gl, cv = this.canvas;
    cv.width = W; cv.height = H;
    var R = viewRot(opts.lat == null ? 30 : opts.lat, opts.lon == null ? 45 : opts.lon);
    var g = build(items, parts);
    /* рамка вида — по всем точкам (или по fitItems) */
    var fit = opts.fitItems ? build(opts.fitItems, parts).T : g.T;
    var mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9, mnz = 1e9, mxz = -1e9;
    for (var i = 0; i < fit.length; i += 4) for (var j = 0; j < 3; j++) {
      var v = R(fit[i + j][0], fit[i + j][1], fit[i + j][2]);
      if (v[0] < mnx) mnx = v[0]; if (v[0] > mxx) mxx = v[0];
      if (v[1] < mny) mny = v[1]; if (v[1] > mxy) mxy = v[1];
      if (v[2] < mnz) mnz = v[2]; if (v[2] > mxz) mxz = v[2];
    }
    if (mnx > mxx) { mnx = mny = mnz = -1; mxx = mxy = mxz = 1; }
    var pad = opts.pad == null ? 0.06 : opts.pad;
    var cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2, w = (mxx - mnx), h = (mxy - mny);
    var scale = Math.min(W * (1 - 2 * pad) / Math.max(w, 1), H * (1 - 2 * pad) / Math.max(h, 1));
    if (opts.maxScale) scale = Math.min(scale, opts.maxScale);
    var sx = 2 * scale / W, sy = 2 * scale / H;
    /* полный разброс глубины всей сцены */
    var zmin = 1e9, zmax = -1e9;
    for (var q = 0; q < g.T.length; q += 4) for (var r = 0; r < 3; r++) { var zz = R(g.T[q + r][0], g.T[q + r][1], g.T[q + r][2])[2]; if (zz < zmin) zmin = zz; if (zz > zmax) zmax = zz; }
    var zc = (zmin + zmax) / 2, zs = 1.8 / Math.max(zmax - zmin, 1);
    /* матрица (столбцы): мир → вид → клип */
    var e0 = R(1, 0, 0), e1 = R(0, 1, 0), e2 = R(0, 0, 1), o = [0, 0, 0];
    var M = new Float32Array([
      e0[0] * sx, e0[1] * sy, e0[2] * zs, 0,
      e1[0] * sx, e1[1] * sy, e1[2] * zs, 0,
      e2[0] * sx, e2[1] * sy, e2[2] * zs, 0,
      (o[0] - cx) * sx, (o[1] - cy) * sy, (o[2] - zc) * zs, 1]);
    this.lastScale = scale;
    gl.viewport(0, 0, W, H);
    var bg = opts.bg || [0, 0, 0, 0];
    gl.clearColor(bg[0], bg[1], bg[2], bg[3]);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    /* свет приходит сверху-слева-спереди (в координатах вида) */
    var Lx = -0.35, Ly = 0.75, Lz = -0.55, ln = Math.sqrt(Lx * Lx + Ly * Ly + Lz * Lz);
    var N = new Float32Array([e0[0], e0[1], e0[2], 0, e1[0], e1[1], e1[2], 0, e2[0], e2[1], e2[2], 0, 0, 0, 0, 1]);
    this._tris(g.T, M, N, [Lx / ln, Ly / ln, Lz / ln]);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    this._lines(g.L, M);
    this._cond(g.C, M);
    return cv;
  };
  function setAttr(gl, pr, name, size, stride, off) {
    var loc = gl.getAttribLocation(pr, name);
    if (loc < 0) return;
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, off * 4);
  }
  function clearAttrs(gl) { for (var i = 0; i < 6; i++) gl.disableVertexAttribArray(i); }
  Renderer.prototype._tris = function (T, M, N, L) {
    var gl = this.gl, n = T.length / 4, d = new Float32Array(n * 3 * 9), k = 0;
    for (var i = 0; i < T.length; i += 4) {
      var a = T[i], b = T[i + 1], c = T[i + 2], col = T[i + 3];
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      /* нормаль в мировых координатах LDraw → инвертируем Y, как и в виде */
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      for (var j = 0; j < 3; j++) {
        var p = T[i + j];
        d[k++] = p[0]; d[k++] = p[1]; d[k++] = p[2];
        d[k++] = nx / l; d[k++] = ny / l; d[k++] = nz / l;
        d[k++] = col[0]; d[k++] = col[1]; d[k++] = col[2];
      }
    }
    var pr = this.tri; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STREAM_DRAW);
    clearAttrs(gl);
    setAttr(gl, pr, 'p', 3, 9, 0); setAttr(gl, pr, 'n', 3, 9, 3); setAttr(gl, pr, 'c', 3, 9, 6);
    gl.uniformMatrix4fv(gl.getUniformLocation(pr, 'M'), false, M);
    gl.uniformMatrix4fv(gl.getUniformLocation(pr, 'N'), false, N);
    gl.uniform3fv(gl.getUniformLocation(pr, 'L'), L);
    gl.drawArrays(gl.TRIANGLES, 0, n * 3);
  };
  Renderer.prototype._lines = function (Lq, M) {
    var gl = this.gl, n = Lq.length / 3, d = new Float32Array(n * 2 * 6), k = 0;
    for (var i = 0; i < Lq.length; i += 3) for (var j = 0; j < 2; j++) {
      var p = Lq[i + j], c = Lq[i + 2];
      d[k++] = p[0]; d[k++] = p[1]; d[k++] = p[2]; d[k++] = c[0]; d[k++] = c[1]; d[k++] = c[2];
    }
    var pr = this.line; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STREAM_DRAW);
    clearAttrs(gl);
    setAttr(gl, pr, 'p', 3, 6, 0); setAttr(gl, pr, 'c', 3, 6, 3);
    gl.uniformMatrix4fv(gl.getUniformLocation(pr, 'M'), false, M);
    gl.drawArrays(gl.LINES, 0, n * 2);
  };
  Renderer.prototype._cond = function (C, M) {
    var gl = this.gl, n = C.length / 5, d = new Float32Array(n * 2 * 15), k = 0;
    for (var i = 0; i < C.length; i += 5) for (var j = 0; j < 2; j++) {
      var p = C[i + j], o = C[i + 1 - j], c1 = C[i + 2], c2 = C[i + 3], c = C[i + 4];
      d[k++] = p[0]; d[k++] = p[1]; d[k++] = p[2]; d[k++] = o[0]; d[k++] = o[1]; d[k++] = o[2];
      d[k++] = c1[0]; d[k++] = c1[1]; d[k++] = c1[2]; d[k++] = c2[0]; d[k++] = c2[1]; d[k++] = c2[2];
      d[k++] = c[0]; d[k++] = c[1]; d[k++] = c[2];
    }
    var pr = this.cond; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STREAM_DRAW);
    clearAttrs(gl);
    setAttr(gl, pr, 'p', 3, 15, 0); setAttr(gl, pr, 'o', 3, 15, 3); setAttr(gl, pr, 'c1', 3, 15, 6);
    setAttr(gl, pr, 'c2', 3, 15, 9); setAttr(gl, pr, 'c', 3, 15, 12);
    gl.uniformMatrix4fv(gl.getUniformLocation(pr, 'M'), false, M);
    gl.drawArrays(gl.LINES, 0, n * 2);
  };

  /* Снимок в отдельный canvas (рендерер один на всё приложение) */
  var shared = null;
  function snapshot(items, parts, opts) {
    if (!shared) shared = new Renderer();
    var src = shared.render(items, parts, opts);
    var out = document.createElement('canvas');
    out.width = src.width; out.height = src.height;
    out.getContext('2d').drawImage(src, 0, 0);
    out.scale = shared.lastScale;
    return out;
  }

  return { COLORS: COLORS, colorOf: colorOf, loadPart: loadPart, loadAll: loadAll, snapshot: snapshot, parseModel: parseModel, mul: mul, setBase: function (b) { base = b; } };
})();

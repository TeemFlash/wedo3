/* WeDo 3.0 — 3D-картинки деталей для инструкций (WebGL2).
   Гладкие нормали на круглых деталях, мягкие тени, затенение в щелях, блики пластика,
   прозрачные детали, тонкие рёбра как в бумажных инструкциях. Гибкие детали (ремни, провода,
   верёвка) — трубки по точкам: { id, color, path: [[x,y,z]…], w, h, closed }. */
(function (LD) {
  'use strict';
  var IDM = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];

  /* Вид: широта/долгота как в LDView (по умолчанию 30° и 45°) → строки поворота.
     Экран: x вправо, y вверх, z от зрителя; в LDraw ось Y смотрит вниз. */
  function viewRows(lat, lon) {
    var a = lon * Math.PI / 180, b = -lat * Math.PI / 180;
    var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    return [[ca, 0, -sa], [-sb * sa, -cb, -sb * ca], [cb * sa, -sb, cb * ca]];
  }
  function ap(R, p) { return [R[0][0] * p[0] + R[0][1] * p[1] + R[0][2] * p[2], R[1][0] * p[0] + R[1][1] * p[1] + R[1][2] * p[2], R[2][0] * p[0] + R[2][1] * p[1] + R[2][2] * p[2]]; }
  function norm(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  /* ---------- Деталь → буферы ---------- */
  var COS = Math.cos(38 * Math.PI / 180);
  function meshData(P) {
    var pos = [], tn = [], col = [], own = [];
    Object.keys(P.t).forEach(function (code) {
      var a = P.t[code], c = code === '16' ? null : LD.rgb(LD.colorOf(+code)[0]);
      for (var i = 0; i < a.length; i += 9) {
        var x0 = a[i] / 10, y0 = a[i + 1] / 10, z0 = a[i + 2] / 10;
        var ux = a[i + 3] / 10 - x0, uy = a[i + 4] / 10 - y0, uz = a[i + 5] / 10 - z0, vx = a[i + 6] / 10 - x0, vy = a[i + 7] / 10 - y0, vz = a[i + 8] / 10 - z0;
        var n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.sqrt(dot(n, n));
        if (l < 1e-4) continue;
        for (var j = 0; j < 9; j++) pos.push(a[i + j] / 10);
        tn.push([n[0] / l, n[1] / l, n[2] / l, l]);
        own.push(c);
      }
    });
    /* гладкие нормали: складываем соседние грани, если угол между ними небольшой */
    var N = tn.length, at = new Map(), k, j;
    function key(q) { return Math.round(pos[q] * 5) + ',' + Math.round(pos[q + 1] * 5) + ',' + Math.round(pos[q + 2] * 5); }
    for (var t = 0; t < N; t++) for (k = 0; k < 3; k++) { var h = key(t * 9 + k * 3), arr = at.get(h); if (!arr) at.set(h, arr = []); arr.push(t); }
    var d = new Float32Array(N * 3 * 10), o = 0;
    for (t = 0; t < N; t++) {
      var n0 = tn[t], c0 = own[t];
      for (k = 0; k < 3; k++) {
        var q = t * 9 + k * 3, sx = 0, sy = 0, sz = 0;
        at.get(key(q)).forEach(function (u) {
          var m = tn[u], dp = m[0] * n0[0] + m[1] * n0[1] + m[2] * n0[2];
          if (Math.abs(dp) < COS) return;
          var w = (dp < 0 ? -1 : 1) * m[3];
          sx += m[0] * w; sy += m[1] * w; sz += m[2] * w;
        });
        var L = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
        d[o++] = pos[q]; d[o++] = pos[q + 1]; d[o++] = pos[q + 2];
        d[o++] = sx / L; d[o++] = sy / L; d[o++] = sz / L;
        d[o++] = c0 ? c0[0] : 0; d[o++] = c0 ? c0[1] : 0; d[o++] = c0 ? c0[2] : 0; d[o++] = c0 ? 1 : 0;
      }
    }
    var ln = new Float32Array(P.l.length); for (k = 0; k < P.l.length; k++) ln[k] = P.l[k] / 10;
    var nc = P.c.length / 12, cd = new Float32Array(nc * 2 * 12), z = 0;
    for (k = 0; k < nc; k++) for (var e = 0; e < 2; e++) {
      var b0 = k * 12 + e * 3, b1 = k * 12 + 3 - e * 3;
      for (j = 0; j < 3; j++) cd[z++] = P.c[b0 + j] / 10;
      for (j = 0; j < 3; j++) cd[z++] = P.c[b1 + j] / 10;
      for (j = 6; j < 12; j++) cd[z++] = P.c[k * 12 + j] / 10;
    }
    return { tri: d, line: ln, cond: cd, hull: hull(pos) };
  }
  var DIRS = [];
  (function () { for (var x = -1; x < 2; x++) for (var y = -1; y < 2; y++) for (var z = -1; z < 2; z++) if (x || y || z) { DIRS.push(norm([x, y, z])); if (!x || !y || !z) DIRS.push(norm([x || 0.4, y || 0.4, z || 0.4])); } })();
  /* крайние точки детали — по ним считаем рамку кадра */
  function hull(pos) {
    var seen = {}, out = [];
    DIRS.forEach(function (d) {
      var best = -1e9, bi = 0;
      for (var i = 0; i < pos.length; i += 3) { var v = pos[i] * d[0] + pos[i + 1] * d[1] + pos[i + 2] * d[2]; if (v > best) { best = v; bi = i; } }
      if (!seen[bi]) { seen[bi] = 1; out.push([pos[bi], pos[bi + 1], pos[bi + 2]]); }
    });
    return out;
  }
  /* Трубка по точкам (ремень, провод, верёвка) в формате parts/*.json.
     ribbon — плоский провод WeDo из шести жил; up0/up1 — куда смотрит плоскость провода в начале и в конце. */
  function tube(it) {
    var pts = it.path, n = pts.length, W = (it.w || 4) / 2, H = (it.h || it.w || 4) / 2, closed = !!it.closed, S, prof = [], k, i;
    if (it.ribbon) {
      for (var side = 1; side >= -1; side -= 2) for (var wire = 0; wire < 6; wire++) for (k = 0; k < 3; k++) {
        var cx = side * (7 - wire * 2.8), f0 = (side > 0 ? 0.25 : 1.25) * Math.PI + k * Math.PI / 4;
        prof.push([cx + Math.cos(f0) * 1.7, Math.sin(f0) * 1.7]);
      }
    } else for (k = 0; k < 10; k++) prof.push([Math.cos(k / 10 * 2 * Math.PI) * W, Math.sin(k / 10 * 2 * Math.PI) * H]);
    S = prof.length;
    function tan(i) { var a = pts[closed ? (i + n - 1) % n : Math.max(i - 1, 0)], b = pts[closed ? (i + 1) % n : Math.min(i + 1, n - 1)]; return norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); }
    function perp(u, t) { var d = dot(u, t); return norm([u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d]); }
    var fr = [], up = null;
    for (i = 0; i < n; i++) { var t = tan(i); up = perp(up || it.up0 || (Math.abs(t[1]) < 0.9 ? [0, -1, 0] : [1, 0, 0]), t); fr.push([t, up]); }
    if (it.up1 && !closed) {
      var tl = fr[n - 1][0], ue = perp(it.up1, tl), ul = fr[n - 1][1], tw = Math.atan2(dot(cross(ul, ue), tl), dot(ul, ue));
      fr.forEach(function (q, i) { var x = i / (n - 1), a = tw * x * x * (3 - 2 * x), s = cross(q[0], q[1]); q[1] = [0, 1, 2].map(function (j) { return q[1][j] * Math.cos(a) + s[j] * Math.sin(a); }); });
    }
    var rings = fr.map(function (q, i) {
      var sd = cross(q[0], q[1]);
      return prof.map(function (c) { return [0, 1, 2].map(function (j) { return pts[i][j] + sd[j] * c[0] + q[1][j] * c[1]; }); });
    });
    var T = [], C = [], m = closed ? n : n - 1;
    function put(A) { for (var i = 1; i < arguments.length; i++) { var p = arguments[i]; A.push(p[0] * 10, p[1] * 10, p[2] * 10); } }
    for (i = 0; i < m; i++) {
      var A = rings[i], B = rings[(i + 1) % n];
      for (k = 0; k < S; k++) {
        var k1 = (k + 1) % S;
        put(T, A[k], B[k], B[k1], A[k], B[k1], A[k1]);
        put(C, A[k], B[k], A[(k + S - 1) % S], A[k1]);
      }
    }
    if (!closed) [rings[0], rings[n - 1]].forEach(function (r) { for (k = 1; k < S - 1; k++) put(T, r[0], r[k], r[k + 1]); });
    return { t: { 16: T }, l: [], c: C };
  }

  /* ---------- Шейдеры ---------- */
  var H = '#version 300 es\nprecision highp float;precision highp int;\n';
  var VS = H + 'layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 c;' +
    'uniform mat4 W;uniform mat4 V;uniform mat4 Pm;uniform mat4 S;out vec3 vn;out vec4 vc;out vec3 vs;out vec3 vw;' +
    'void main(){vec4 v=V*(W*vec4(p,1.0));gl_Position=Pm*v;vn=mat3(V)*(mat3(W)*n);vc=c;vs=(S*v).xyz*0.5+0.5;vw=v.xyz;}';
  var FS = H + 'in vec3 vn;in vec4 vc;in vec3 vs;in vec3 vw;uniform vec4 col;uniform vec3 L;uniform highp sampler2DShadow sh;uniform sampler2D ao;uniform vec2 px;uniform float ghost;uniform float useAO;uniform float stx;uniform float book;out vec4 o;' +
    'float shadow(vec3 n){float b=0.0016+0.004*(1.0-max(dot(n,L),0.0));float s=0.0;' +
    'for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)s+=texture(sh,vec3(vs.xy+vec2(float(i),float(j))*stx,vs.z-b));return s/25.0;}' +
    'void main(){vec3 n=normalize(vn);if(n.z>0.0)n=-n;vec3 base=mix(col.rgb,vc.rgb,vc.a);base=pow(base,vec3(2.2));' +
    'float d=max(dot(n,L),0.0);float s=d>0.0?shadow(n):0.0;float a=useAO>0.5?texture(ao,gl_FragCoord.xy*px).r:1.0;' +
    'float hemi=0.5+0.5*n.y;vec3 amb=mix(vec3(0.40,0.41,0.45),vec3(0.66,0.68,0.72),hemi);' +
    'float fill=max(dot(n,normalize(vec3(0.75,0.15,-0.6))),0.0)*0.16;' +
    'vec3 h=normalize(L+vec3(0.0,0.0,-1.0));float sp=pow(max(dot(n,h),0.0),48.0)*0.22*s;float fr=pow(1.0-abs(n.z),4.0)*0.07;' +
    'vec3 r=base*(amb*a+fill*a+vec3(0.60,0.585,0.55)*d*s)+vec3(sp+fr*a);' +
    'if(book>0.5)r=base*(vec3(0.64+0.30*hemi+fill)*mix(1.0,a,0.55)+vec3(0.34)*d*mix(1.0,s,0.5))+vec3(sp*0.35);' +
    'r=pow(clamp(r,0.0,1.0),vec3(1.0/2.2));r=mix(r,vec3(1.0),ghost);o=vec4(r,col.a+(1.0-col.a)*(sp*2.0+fr*3.0));}';
  var VSD = H + 'layout(location=0) in vec3 p;uniform mat4 W;uniform mat4 V;uniform mat4 Pm;void main(){gl_Position=Pm*(V*(W*vec4(p,1.0)));}';
  var FSD = H + 'void main(){}';
  var VSL = H + 'layout(location=0) in vec3 p;uniform mat4 W;uniform mat4 V;uniform mat4 Pm;void main(){gl_Position=Pm*(V*(W*vec4(p,1.0)));gl_Position.z-=0.0009;}';
  var VSC = H + 'layout(location=0) in vec3 p;layout(location=1) in vec3 q;layout(location=2) in vec3 c1;layout(location=3) in vec3 c2;uniform mat4 W;uniform mat4 V;uniform mat4 Pm;' +
    'void main(){mat4 M=Pm*V*W;vec4 a=M*vec4(p,1.0);vec2 b=(M*vec4(q,1.0)).xy,k1=(M*vec4(c1,1.0)).xy,k2=(M*vec4(c2,1.0)).xy;vec2 d=b-a.xy;' +
    'float s1=d.x*(k1.y-a.y)-d.y*(k1.x-a.x),s2=d.x*(k2.y-a.y)-d.y*(k2.x-a.x);gl_Position=a;gl_Position.z-=0.0009;if(s1*s2<0.0)gl_Position=vec4(2.0,2.0,2.0,1.0);}';
  var FSL = H + 'uniform vec4 col;out vec4 o;void main(){o=col;}';
  var VSQ = H + 'out vec2 uv;void main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=q;gl_Position=vec4(q*2.0-1.0,0.0,1.0);}';
  /* затенение в щелях: сравниваем глубину точки с соседними на экране */
  var FSA = H + 'in vec2 uv;uniform sampler2D dep;uniform vec2 px;uniform float rad;uniform float zr;out vec4 o;' +
    'float Z(vec2 u){return texture(dep,u).r*zr;}' +
    'void main(){float z=Z(uv);if(z>zr*0.9999){o=vec4(1.0);return;}' +
    'vec2 dx=vec2(px.x,0.0),dy=vec2(0.0,px.y);float l=Z(uv-dx),r=Z(uv+dx),b=Z(uv-dy),t=Z(uv+dy);' +
    'float gx=abs(r-z)<abs(z-l)?r-z:z-l,gy=abs(t-z)<abs(z-b)?t-z:z-b;' +
    'float rot=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832;float occ=0.0;' +
    'for(int i=0;i<20;i++){float f=(float(i)+0.5)/20.0;float a=rot+float(i)*2.39996;vec2 k=vec2(cos(a),sin(a))*sqrt(f)*rad;' +
    'float zs=Z(uv+k*px);float exp0=z+gx*k.x+gy*k.y;float dz=exp0-zs;occ+=smoothstep(1.0,6.0,dz)*(1.0-smoothstep(26.0,60.0,dz));}' +
    'o=vec4(vec3(1.0-0.62*occ/20.0*1.5),1.0);}';
  var FSB = H + 'in vec2 uv;uniform sampler2D t;uniform sampler2D dep;uniform vec2 px;uniform float zr;out vec4 o;void main(){float z=texture(dep,uv).r*zr;float s=0.0,w=0.0;' +
    'for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++){vec2 u=uv+vec2(float(i),float(j))*px;float k=abs(texture(dep,u).r*zr-z)<14.0?1.0:0.0;s+=texture(t,u).r*k;w+=k;}o=vec4(vec3(s/max(w,1.0)),1.0);}';
  var VSG = H + 'layout(location=0) in vec3 p;uniform mat4 V;uniform mat4 Pm;uniform mat4 S;out vec3 vs;void main(){vec4 v=V*vec4(p,1.0);gl_Position=Pm*v;vs=(S*v).xyz*0.5+0.5;}';
  var FSG = H + 'in vec3 vs;uniform highp sampler2DShadow sh;uniform float stx;out vec4 o;void main(){float s=0.0;for(int i=-4;i<=4;i++)for(int j=-4;j<=4;j++)s+=texture(sh,vec3(vs.xy+vec2(float(i),float(j))*stx*2.5,vs.z-0.002));' +
    'if(vs.x<0.0||vs.y<0.0||vs.x>1.0||vs.y>1.0)s=81.0;o=vec4(0.10,0.14,0.22,0.30*(1.0-s/81.0));}';

  function prog(gl, vs, fs) {
    function sh(t, s) {
      var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x));
      return x;
    }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p: p, u: u };
  }
  var SM = 2048;

  function Renderer() {
    var cv = this.canvas = document.createElement('canvas');
    var gl = this.gl = cv.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: false });
    if (!gl) throw new Error('Этот браузер не умеет рисовать 3D (нужен WebGL 2). Обнови браузер.');
    this.main = prog(gl, VS, FS); this.depth = prog(gl, VSD, FSD); this.lin = prog(gl, VSL, FSL); this.cnd = prog(gl, VSC, FSL);
    this.aoP = prog(gl, VSQ, FSA); this.blur = prog(gl, VSQ, FSB); this.gnd = prog(gl, VSG, FSG);
    this.mesh = {};
    this.empty = gl.createVertexArray();
    var t = this.smT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SM, SM, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    par(gl, gl.LINEAR);
    this.smF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.smF);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.sz = [0, 0];
  }
  function par(gl, f) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  Renderer.prototype.targets = function (W, H) {
    if (this.sz[0] === W && this.sz[1] === H) return;
    var gl = this.gl, me = this; this.sz = [W, H];
    ['dT', 'aT', 'bT'].forEach(function (k) { if (me[k]) gl.deleteTexture(me[k]); });
    ['dF', 'aF', 'bF'].forEach(function (k) { if (me[k]) gl.deleteFramebuffer(me[k]); });
    this.dT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.dT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, W, H, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); par(gl, gl.NEAREST);
    this.dF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.dF);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.dT, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    [['aT', 'aF'], ['bT', 'bF']].forEach(function (q) {
      me[q[0]] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, me[q[0]]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); par(gl, gl.LINEAR);
      me[q[1]] = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, me[q[1]]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, me[q[0]], 0);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  Renderer.prototype.getMesh = function (it, parts) {
    if (it.path) return this.upload(meshData(tube(it)), true);
    if (this.mesh[it.id]) return this.mesh[it.id];
    var P = parts[it.id]; if (!P) return null;
    return (this.mesh[it.id] = this.upload(meshData(P)));
  };
  Renderer.prototype.upload = function (d, tmp) {
    var gl = this.gl, bufs = [];
    function vao(arr, attrs, stride) {
      if (!arr.length) return null;
      var v = gl.createVertexArray(), b = gl.createBuffer(); bufs.push(b);
      gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      var o = 0; attrs.forEach(function (n, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); o += n; });
      gl.bindVertexArray(null);
      return v;
    }
    return { tv: vao(d.tri, [3, 3, 4], 10), tn: d.tri.length / 10, lv: vao(d.line, [3], 3), ln: d.line.length / 3,
      cv: vao(d.cond, [3, 3, 3, 3], 12), cn: d.cond.length / 12, hull: d.hull, tmp: !!tmp, bufs: bufs };
  };
  function world(m) { return new Float32Array([m[3], m[6], m[9], 0, m[4], m[7], m[10], 0, m[5], m[8], m[11], 0, m[0], m[1], m[2], 1]); }

  /* Рисует сцену. opts: {width, height, lat, lon, pad, maxScale, fitItems, ground} → canvas.
     Кадр (view) можно передать готовым, чтобы картинки шагов не прыгали. */
  Renderer.prototype.render = function (items, parts, opts) {
    opts = opts || {};
    var me = this, gl = this.gl, W = opts.width || 800, Hh = opts.height || 600, cv = this.canvas;
    if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
    this.targets(W, Hh);
    var R = viewRows(opts.lat == null ? 30 : opts.lat, opts.lon == null ? 45 : opts.lon);
    var draw = items.map(function (it) { return { it: it, g: me.getMesh(it, parts), m: it.path ? IDM : (it.m || IDM) }; }).filter(function (d) { return d.g && d.g.tv; });
    function pts(list) { var out = []; list.forEach(function (d) { d.g.hull.forEach(function (p) { out.push(LD.tp(d.m, p[0], p[1], p[2])); }); }); return out; }
    var all = pts(draw), fit = opts.fitItems ? pts(opts.fitItems.map(function (it) { return { g: me.getMesh(it, parts), m: it.path ? IDM : (it.m || IDM) }; }).filter(function (d) { return d.g; })) : all;
    function bounds(list, f) { var b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; list.forEach(function (p) { var v = f(p); for (var j = 0; j < 3; j++) { if (v[j] < b[j]) b[j] = v[j]; if (v[j] > b[j + 3]) b[j + 3] = v[j]; } }); if (b[0] > b[3]) b = [-1, -1, -1, 1, 1, 1]; return b; }
    var rv = function (p) { return ap(R, p); };
    var bf = bounds(fit, rv), ba = bounds(all, rv);
    if (opts.fitExtra) opts.fitExtra.forEach(function (p) { var v = rv(p); for (var j = 0; j < 2; j++) { bf[j] = Math.min(bf[j], v[j]); bf[j + 3] = Math.max(bf[j + 3], v[j]); } });
    var gy = opts.ground ? Math.max.apply(null, all.map(function (p) { return p[1]; })) : 0;
    if (opts.center) { var c0 = rv(opts.center), r0 = opts.radius || 50; bf = [c0[0] - r0, c0[1] - r0, 0, c0[0] + r0, c0[1] + r0, 0]; }
    var pad = opts.pad == null ? 0.06 : opts.pad;
    var cx = (bf[0] + bf[3]) / 2, cy = (bf[1] + bf[4]) / 2, w = bf[3] - bf[0], h = bf[4] - bf[1];
    var scale = Math.min(W * (1 - 2 * pad) / Math.max(w, 1), Hh * (1 - 2 * pad) / Math.max(h, 1));
    if (opts.maxScale) scale = Math.min(scale, opts.maxScale);
    this.lastScale = scale;
    var zn = ba[2] - 30, zf = ba[5] + 30, zr = zf - zn;
    if (opts.ground) { zn -= 600; zf += 600; zr = zf - zn; }
    var V = new Float32Array([R[0][0], R[1][0], R[2][0], 0, R[0][1], R[1][1], R[2][1], 0, R[0][2], R[1][2], R[2][2], 0, 0, 0, 0, 1]);
    var sx = 2 * scale / W, sy = 2 * scale / Hh;
    var Pm = new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, 2 / zr, 0, -cx * sx, -cy * sy, -(zn + zf) / zr, 1]);
    this.project = function (p) { var v = ap(R, p); return [W / 2 + (v[0] - cx) * scale, Hh / 2 - (v[1] - cy) * scale]; };
    this.box = [W / 2 + (bf[0] - cx) * scale, Hh / 2 - (bf[4] - cy) * scale, W / 2 + (bf[3] - cx) * scale, Hh / 2 - (bf[1] - cy) * scale];   /* где на картинке сама модель */
    /* свет: сверху-слева-спереди в координатах вида */
    var L = norm([-0.42, 0.80, -0.50]), U = norm(cross([0, 0, 1], L)), Q = cross(L, U);
    var bl = bounds(all, function (p) { var v = ap(R, p); return [dot(v, U), dot(v, Q), -dot(v, L)]; });
    var m0 = 4; for (var j = 0; j < 3; j++) { bl[j] -= m0; bl[j + 3] += m0; }
    if (opts.ground) bl[5] += 900;
    var k0 = 2 / (bl[3] - bl[0]), k1 = 2 / (bl[4] - bl[1]), k2 = 2 / (bl[5] - bl[2]);
    var S = new Float32Array([U[0] * k0, Q[0] * k1, -L[0] * k2, 0, U[1] * k0, Q[1] * k1, -L[1] * k2, 0, U[2] * k0, Q[2] * k1, -L[2] * k2, 0,
      -(bl[0] + bl[3]) / 2 * k0, -(bl[1] + bl[4]) / 2 * k1, -(bl[2] + bl[5]) / 2 * k2, 1]);
    var solid = draw.filter(function (d) { return !alpha(d.it); }), glass = draw.filter(function (d) { return alpha(d.it); });
    draw.forEach(function (d) { d.w = world(d.m); });
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.depthMask(true);
    function depthPass(fb, w0, h0, mat, list) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w0, h0); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(me.depth.p); gl.uniformMatrix4fv(me.depth.u.V, false, V); gl.uniformMatrix4fv(me.depth.u.Pm, false, mat);
      list.forEach(function (d) { gl.uniformMatrix4fv(me.depth.u.W, false, d.w); gl.bindVertexArray(d.g.tv); gl.drawArrays(gl.TRIANGLES, 0, d.g.tn); });
    }
    if (opts.mask) {   /* только видимые точки новых деталей: номер детали в красном канале, остальное прозрачно */
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, Hh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var mu = me.lin.u; gl.useProgram(me.lin.p); gl.uniformMatrix4fv(mu.V, false, V); gl.uniformMatrix4fv(mu.Pm, false, Pm);
      draw.forEach(function (d) {
        if (!d.it.hot && alpha(d.it)) return;   /* сквозь прозрачные детали видно */
        if (d.it.hot) gl.uniform4f(mu.col, d.it.hot / 255, 0, 0, 1); else gl.uniform4f(mu.col, 0, 0, 0, 0);
        gl.uniformMatrix4fv(mu.W, false, d.w); gl.bindVertexArray(d.g.tv); gl.drawArrays(gl.TRIANGLES, 0, d.g.tn);
      });
      gl.bindVertexArray(null); drop();
      return cv;
    }
    /* 1. карта теней, 2. глубина кадра, 3. затенение в щелях */
    depthPass(this.smF, SM, SM, S, solid);
    var useAO = opts.ao !== false;
    if (useAO) {
      depthPass(this.dF, W, Hh, Pm, solid);
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.empty);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.aF); gl.useProgram(this.aoP.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.dT);
      gl.uniform1i(this.aoP.u.dep, 0); gl.uniform2f(this.aoP.u.px, 1 / W, 1 / Hh); gl.uniform1f(this.aoP.u.rad, Math.min(22 * scale, 70)); gl.uniform1f(this.aoP.u.zr, zr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.bF); gl.useProgram(this.blur.p);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.aT);
      gl.uniform1i(this.blur.u.dep, 0); gl.uniform1i(this.blur.u.t, 1); gl.uniform2f(this.blur.u.px, 1 / W, 1 / Hh); gl.uniform1f(this.blur.u.zr, zr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
    }
    /* 4. сама картинка */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, Hh);
    var bg = opts.bg || [1, 1, 1, 0]; gl.clearColor(bg[0], bg[1], bg[2], bg[3]); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.smT);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.bT);
    if (opts.ground) this.ground(all, gy, V, Pm, S);
    function tris(list) {
      var u = me.main.u; gl.useProgram(me.main.p);
      gl.uniformMatrix4fv(u.V, false, V); gl.uniformMatrix4fv(u.Pm, false, Pm); gl.uniformMatrix4fv(u.S, false, S); gl.uniform3fv(u.L, L);
      gl.uniform1i(u.sh, 0); gl.uniform1i(u.ao, 1); gl.uniform2f(u.px, 1 / W, 1 / Hh); gl.uniform1f(u.useAO, useAO ? 1 : 0); gl.uniform1f(u.stx, 1.3 / SM); gl.uniform1f(u.book, opts.book ? 1 : 0);
      list.forEach(function (d) {
        var c = LD.rgb(LD.colorOf(d.it.color)[0]);
        gl.uniform4f(u.col, c[0], c[1], c[2], alpha(d.it) || 1); gl.uniform1f(u.ghost, d.it.ghost ? 0.55 : 0);
        gl.uniformMatrix4fv(u.W, false, d.w); gl.bindVertexArray(d.g.tv); gl.drawArrays(gl.TRIANGLES, 0, d.g.tn);
      });
    }
    function lines(list, op) {
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      [[me.lin, 'lv', 'ln'], [me.cnd, 'cv', 'cn']].forEach(function (q) {
        var u = q[0].u; gl.useProgram(q[0].p); gl.uniformMatrix4fv(u.V, false, V);
        (opts.book ? [[0, 0], [1, 0], [0, 1]] : [[0, 0]]).forEach(function (o) {   /* в книжке контур толще: рисуем со сдвигом на точку */
          var M = new Float32Array(Pm); M[12] += o[0] * 2 / W; M[13] += o[1] * 2 / Hh; gl.uniformMatrix4fv(u.Pm, false, M);
          list.forEach(function (d) {
            if (!d.g[q[1]]) return;
            var c = LD.rgb(LD.colorOf(d.it.color)[1]);
            if (opts.book && !alpha(d.it)) { var f = LD.rgb(LD.colorOf(d.it.color)[0]); c = f[0] + f[1] + f[2] < 0.75 ? [0.44, 0.48, 0.53] : [0.07, 0.08, 0.1]; }
            gl.uniform4f(u.col, c[0], c[1], c[2], op * (d.it.ghost ? 0.3 : d.it.alpha ? 0.6 : 1));
            gl.uniformMatrix4fv(u.W, false, d.w); gl.bindVertexArray(d.g[q[1]]); gl.drawArrays(gl.LINES, 0, d.g[q[2]]);
          });
        });
      });
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    tris(solid);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    lines(solid, opts.lines == null ? 0.85 : opts.lines);
    if (glass.length) {
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      /* сначала только глубина, чтобы внутренние стенки не накладывались друг на друга */
      gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); tris(glass);
      gl.colorMask(true, true, true, true); tris(glass);
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND);
      lines(glass, 0.7);
    }
    gl.bindVertexArray(null);
    drop();
    function drop() { draw.forEach(function (d) { if (d.g.tmp) { d.g.bufs.forEach(function (b) { gl.deleteBuffer(b); }); [d.g.tv, d.g.lv, d.g.cv].forEach(function (v) { if (v) gl.deleteVertexArray(v); }); } }); }
    return cv;
  };
  function alpha(it) { return it.alpha || LD.colorOf(it.color)[3] || 0; }
  /* мягкая тень на столе */
  Renderer.prototype.ground = function (all, y, V, Pm, S) {
    var gl = this.gl, b = [1e9, 1e9, -1e9, -1e9];
    all.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[2]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[2]); });
    var e = 320, x0 = b[0] - e, z0 = b[1] - e, x1 = b[2] + e, z1 = b[3] + e;
    y += 0.5;
    var d = new Float32Array([x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1]);
    var v = gl.createVertexArray(), bf = gl.createBuffer();
    gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    var u = this.gnd.u; gl.useProgram(this.gnd.p); gl.uniformMatrix4fv(u.V, false, V); gl.uniformMatrix4fv(u.Pm, false, Pm); gl.uniformMatrix4fv(u.S, false, S);
    gl.uniform1i(u.sh, 0); gl.uniform1f(u.stx, 1 / SM);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.deleteBuffer(bf); gl.deleteVertexArray(v);
  };

  /* Снимок в отдельный canvas (рендерер один на всё приложение).
     У снимка есть scale (пикселей на единицу LDraw) и project([x,y,z]) → [px, py]. */
  LD.view = viewRows;
  var shared = null;
  LD.snapshot = function (items, parts, opts) {
    if (!shared) shared = new Renderer();
    var src = shared.render(items, parts, opts);
    var out = document.createElement('canvas');
    out.width = src.width; out.height = src.height;
    out.getContext('2d').drawImage(src, 0, 0);
    out.scale = shared.lastScale; out.project = shared.project; out.box = shared.box;
    return out;
  };
})(LD);

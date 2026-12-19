# Превращает деталь LDraw со всеми подфайлами в плоский набор треугольников и рёбер
import sys, os, json, re
CACHE = sys.argv[1]
LOWRES = os.environ.get('LOWRES') == '1'
def load(name):
    if LOWRES and name.lower().startswith('stud') and '/' not in name.replace('\\','/'):
        pp = os.path.join(CACHE, name.lower() + '.path')
        if os.path.exists(pp) and open(pp).read().startswith('p/'):
            lo = load_raw('8/' + name)
            if lo: return lo
    return load_raw(name)
def load_raw(name):
    p = os.path.join(CACHE, name.lower().replace('\\', '/').replace('/', '__'))
    if not os.path.exists(p) or not os.path.getsize(p): return None
    return open(p, encoding='utf-8', errors='replace').read()
def mul(a, b):  # 3x4 матрицы как (m[12]) : x y z a b c d e f g h i
    ax, ay, az, a0, a1, a2, a3, a4, a5, a6, a7, a8 = a
    bx, by, bz, b0, b1, b2, b3, b4, b5, b6, b7, b8 = b
    return (ax + a0*bx + a1*by + a2*bz, ay + a3*bx + a4*by + a5*bz, az + a6*bx + a7*by + a8*bz,
            a0*b0 + a1*b3 + a2*b6, a0*b1 + a1*b4 + a2*b7, a0*b2 + a1*b5 + a2*b8,
            a3*b0 + a4*b3 + a5*b6, a3*b1 + a4*b4 + a5*b7, a3*b2 + a4*b5 + a5*b8,
            a6*b0 + a7*b3 + a8*b6, a6*b1 + a7*b4 + a8*b7, a6*b2 + a7*b5 + a8*b8)
def tp(m, x, y, z):
    return (m[0] + m[3]*x + m[4]*y + m[5]*z, m[1] + m[6]*x + m[7]*y + m[8]*z, m[2] + m[9]*x + m[10]*y + m[11]*z)
ID = (0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1)
authors = set(); licenses = set()
def walk(name, m, col, out, top=False, depth=0):
    t = load(name)
    if t is None:
        print('missing', name, file=sys.stderr); return
    for line in t.splitlines():
        p = line.split()
        if not p: continue
        if p[0] == '0':
            if len(p) > 1 and p[1] == 'Author:': authors.add(' '.join(p[2:]))
            if len(p) > 1 and p[1] == '!LICENSE': licenses.add(' '.join(p[2:]))
            continue
        c = int(p[1]) if p[1].isdigit() else 16
        if c == 16: c = col
        elif c == 24: c = 24
        if p[0] == '1':
            v = list(map(float, p[2:14]))
            walk(' '.join(p[14:]), mul(m, tuple(v)), c, out, depth=depth+1)
        elif p[0] in '2345':
            n = {'2': 2, '3': 3, '4': 4, '5': 4}[p[0]]
            pts = [tp(m, *map(float, p[2+3*i:5+3*i])) for i in range(n)]
            if p[0] == '2': out['lines'].append(pts)
            elif p[0] == '5': out['cond'].append(pts)
            elif p[0] == '3': out['tris'].setdefault(c, []).append(pts)
            else:
                out['tris'].setdefault(c, []).append([pts[0], pts[1], pts[2]])
                out['tris'].setdefault(c, []).append([pts[0], pts[2], pts[3]])
def flat(name):
    out = {'tris': {}, 'lines': [], 'cond': []}
    walk(name, ID, 16, out, top=True)
    return out
def r(v): return round(v, 2)
def pack(out):
    res = {'t': {}, 'l': [], 'c': []}
    for c, tris in out['tris'].items():
        res['t'][str(c)] = [r(x) for tri in tris for pt in tri for x in pt]
    res['l'] = [r(x) for ln in out['lines'] for pt in ln for x in pt]
    res['c'] = [r(x) for ln in out['cond'] for pt in ln for x in pt]
    allp = [pt for tris in out['tris'].values() for tri in tris for pt in tri]
    if allp:
        res['b'] = [r(min(p[i] for p in allp)) for i in range(3)] + [r(max(p[i] for p in allp)) for i in range(3)]
    return res
if __name__ == '__main__':
    for n in sys.argv[2:]:
        authors.clear(); licenses.clear()
        o = flat(n + '.dat')
        pk = pack(o)
        t = load(n + '.dat')
        title = t.splitlines()[0][2:].strip()
        print(n, title, 'tris', sum(len(v) for v in o['tris'].values()), 'lines', len(o['lines']), 'cond', len(o['cond']), 'bbox', pk.get('b'), 'json', len(json.dumps(pk, separators=(',', ':'))) // 1024, 'KB', '| colors', list(o['tris'].keys()))

# Находит у деталей LDraw точки соединения и габариты для проверки моделей, которые собирает Claude:
#  s — шипы сверху (по примитивам stud*.dat), h — отверстия (круглые «r» и крестовые «x»)
#      как [x,y,z, ось 0/1/2, тип]; b — габариты без шипов.
# Результат — js/kitgeo.js. Запуск: python3 tools/connectors.py <кэш LDraw> js/kitgeo.js <номера деталей…>
import sys, os, re, json
CACHE, OUT = sys.argv[1], sys.argv[2]
IDS = sys.argv[3:]
src = open(os.path.join(os.path.dirname(__file__), 'flatten.py')).read().split("if __name__")[0]
g = {'__name__': 'lib'}; sys.argv = ['x', CACHE]; exec(src, g)
STUD = re.compile(r'^(stud|stud2|stud2a|stud6|stud6a|stud10|studp\d+|stud-logo\d*)\.dat$')
ROUND = re.compile(r'^(peghole|npeghole|beamhole|connhole|stud4a|stud4f\w*|confric\d*)\.dat$')
CROSS = re.compile(r'^(axlehole|axl2hole|axl3hole|axlehol\d+|axl\dhol\d*)\.dat$')
def walk(name, m, studs, holes, pts):
    t = g['load_raw'](name)
    if t is None: return
    for line in t.splitlines():
        p = line.split()
        if not p: continue
        if p[0] == '1':
            v = tuple(map(float, p[2:14])); sub = ' '.join(p[14:]).lower().replace('\\', '/').split('/')[-1]
            mm = g['mul'](m, v)
            ax = (mm[4], mm[7], mm[10])  # локальная ось Y примитива в координатах детали
            if STUD.match(sub):
                if ax[1] > 0.9: studs.add((round(mm[0], 1), round(mm[1], 1), round(mm[2], 1)))
                continue  # шипы не входят в габариты
            kind = 'r' if ROUND.match(sub) else 'x' if CROSS.match(sub) else None
            if kind:
                a = max(range(3), key=lambda i: abs(ax[i]))
                holes.append((mm[0], mm[1], mm[2], a, kind))
            walk(' '.join(p[14:]), mm, studs, holes, pts)
        elif p[0] in '34':
            n = 3 if p[0] == '3' else 4
            for i in range(n): pts.append(g['tp'](m, *map(float, p[2+3*i:5+3*i])))
res = {}
for pid in IDS:
    studs, holes, pts = set(), [], []
    walk(pid + '.dat', g['ID'], studs, holes, pts)
    if not pts: print('нет', pid); continue
    b = [round(min(q[i] for q in pts), 1) for i in range(3)] + [round(max(q[i] for q in pts), 1) for i in range(3)]
    # отверстия: примитивы на одной оси сливаются в одно отверстие (две стороны балки)
    hs = {}
    for x, y, z, a, k in holes:
        c = [x, y, z]; key = (a, k) + tuple(round(c[i]) for i in range(3) if i != a)
        hs.setdefault(key, []).append(c[a])
    H = []
    for key, along in sorted(hs.items()):
        a, k = key[0], key[1]
        along.sort(); groups = [[along[0]]]
        for v in along[1:]:
            if v - groups[-1][-1] <= 30: groups[-1].append(v)
            else: groups.append([v])
        for gr in groups:
            lo, hi = min(gr), max(gr)
            if hi - lo < 4: lo, hi = b[a], b[a + 3]  # одна сторона: отверстие насквозь через деталь
            rest = list(key[2:]); c = []
            for i in range(3): c.append(round((lo + hi) / 2, 1) if i == a else rest.pop(0))
            H.append(c + [a, k, round(lo, 1), round(hi, 1)])
    res[pid] = {'b': b, 's': sorted(studs), 'h': H}
with open(OUT, 'w') as f:
    f.write('/* Создано tools/connectors.py: габариты деталей, шипы сверху и отверстия (координаты LDraw) */\n')
    f.write('var KITGEO = ' + json.dumps(res, separators=(',', ':')) + ';\n')
print(len(res), 'деталей')

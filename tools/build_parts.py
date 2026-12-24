# Собирает детали LDraw в компактные файлы parts/<id>.json для приложения + список авторов
# Список номеров деталей читается из stdin (по одному в строке). Нужен кэш из fetch_ldraw.py.
import sys, os, json
sys.argv = [sys.argv[0], sys.argv[1]] + sys.argv[2:]
CACHE, OUT = sys.argv[1], sys.argv[2]
os.environ.setdefault('LOWRES', '0')
src = open(os.path.join(os.path.dirname(__file__), 'flatten.py')).read().split("if __name__")[0]
g = {'__name__': 'lib'}; sys.argv = ['x', CACHE]; exec(src, g)
ids = [l.split()[0] for l in sys.stdin.read().splitlines() if l.strip() and not l.startswith('#')]
os.makedirs(OUT, exist_ok=True)
credits = []
total = 0
for pid in ids:
    g['authors'].clear(); g['licenses'].clear()
    o = g['flat'](pid + '.dat')
    q = lambda v: int(round(v * 10))
    res = {'t': {}, 'l': [], 'c': []}
    for c, tris in o['tris'].items():
        res['t'][str(c)] = [q(x) for tri in tris for pt in tri for x in pt]
    res['l'] = [q(x) for ln in o['lines'] for pt in ln for x in pt]
    res['c'] = [q(x) for ln in o['cond'] for pt in ln for x in pt]
    allp = [pt for tris in o['tris'].values() for tri in tris for pt in tri]
    if not allp:
        print('нет детали в кэше, сначала запусти fetch_ldraw.py:', pid); continue
    res['b'] = [q(min(p[i] for p in allp)) for i in range(3)] + [q(max(p[i] for p in allp)) for i in range(3)]
    title = g['load'](pid + '.dat').splitlines()[0][2:].strip()
    res['n'] = title
    s = json.dumps(res, separators=(',', ':'))
    open(os.path.join(OUT, pid + '.json'), 'w').write(s)
    total += len(s)
    credits.append((pid, title, sorted(g['authors']), sorted(g['licenses'])))
with open(os.path.join(OUT, 'CREDITS.txt'), 'w', encoding='utf-8') as f:
    f.write('3D-модели деталей: LDraw Parts Library (https://library.ldraw.org), снимок из зеркала\n')
    f.write('https://github.com/gkjohnson/ldraw-parts-library (январь 2023).\n')
    f.write('Лицензия: Creative Commons Attribution 2.0 (CCAL 2.0), см. https://creativecommons.org/licenses/by/2.0/\n')
    f.write('Геометрия упрощена (низкополигональные примитивы) и переведена в формат JSON для приложения.\n')
    f.write('LDraw(TM) is a trademark of the Estate of James Jessiman. LEGO(R) is a trademark of the LEGO Group,\n')
    f.write('which does not sponsor, authorize or endorse this application.\n\n')
    for pid, title, au, li in credits:
        f.write('%s  %s\n    Авторы: %s\n    Лицензия: %s\n' % (pid, title, '; '.join(au), '; '.join(li)))
print('parts', len(ids), 'total KB', total // 1024)

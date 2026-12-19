# Скачивает детали LDraw (через зеркало на GitHub) со всеми подфайлами в кэш
import sys, os, re, urllib.request
BASE = 'https://raw.githubusercontent.com/gkjohnson/ldraw-parts-library/master/complete/ldraw/'
CACHE = sys.argv[1]
DIRS = ['parts/', 'p/', '']
def fetch(name):
    name = name.lower().replace('\\', '/')
    local = os.path.join(CACHE, name.replace('/', '__'))
    if os.path.exists(local):
        return open(local, encoding='utf-8', errors='replace').read() if os.path.getsize(local) else None
    for d in DIRS:
        try:
            data = urllib.request.urlopen(BASE + d + name, timeout=30).read().decode('utf-8', 'replace')
            open(local, 'w', encoding='utf-8').write(data)
            open(local + '.path', 'w').write(d + name)
            return data
        except Exception:
            pass
    open(local, 'w').close()
    return None
seen = set(); missing = []
def walk(name):
    key = name.lower().replace('\\', '/')
    if key in seen: return
    seen.add(key)
    t = fetch(key)
    if t is None:
        missing.append(key); return
    for line in t.splitlines():
        p = line.split()
        if len(p) >= 15 and p[0] == '1':
            walk(' '.join(p[14:]))
for n in sys.argv[2:]:
    walk(n if n.endswith('.dat') else n + '.dat')
print('files', len(seen), 'missing', missing)

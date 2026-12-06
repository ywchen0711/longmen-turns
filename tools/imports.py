# Check that every named import exists among the target module's exports.
import re, glob, os
ex = {}
for f in glob.glob('js/*.js'):
    s = open(f, encoding='utf-8').read()
    names = set(re.findall(r'export\s+(?:const|let|function\*?|class|async function)\s+([A-Za-z_$][\w$]*)', s))
    for grp in re.findall(r'export\s*\{([^}]*)\}', s):
        for part in grp.split(','):
            part = part.strip()
            if not part: continue
            names.add(part.split(' as ')[-1].strip())
    ex[os.path.basename(f)] = names
bad = 0
for f in glob.glob('js/*.js'):
    s = open(f, encoding='utf-8').read()
    for grp, mod in re.findall(r'import\s*\{([^}]*)\}\s*from\s*\'\./([\w.]+)\'', s):
        for part in grp.split(','):
            n = part.strip().split(' as ')[0].strip()
            if n and n not in ex.get(mod, set()):
                print(os.path.basename(f), '->', mod, 'missing', n); bad += 1
print('bad', bad)

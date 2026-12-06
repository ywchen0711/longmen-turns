# The townsfolk sheets: ansimuz's Gothicvania Town NPCs (CC0, https://opengameart.org/content/gothicvania-town)
# re-dressed pixel by pixel as wuxia folk. Four drawn bodies, each with its own idle and walk frames:
#   slim  (the hat man)     - merchants, scholars, clerks, farmers, porters, guards, 俠客, officials' men
#   stout (the bearded man) - monks, cooks, smiths, shopkeepers, escorts, the 盟主, bandits
#   elder (the old man)     - old fishermen, woodcutters, herbalists, beggars (his idle: standing under his load)
#   woman                   - village women, girls, old women, nuns, dancers, the noblewoman, 女俠
# and children made from the slim body and the woman by taking whole rows out of the torso and shins (never scaled).
# Every look below is a set of options on one body: headwear drawn by hand (ASCII art, whole pixels), beard, a
# palette for robe or jacket and trousers, sash, props. Faces, arms and the artist's frames are kept.
# Usage:  python -P tools/folk_npcs.py <gothicvania-town PNG/sprites dir> [--review hero.png]
# Writes assets/sprites/folk/<look>.png (row 0 idle, row 1 walk, facing right), js/folk_looks.js (sizes, anchors,
# walk cycles) and with --review shots/folk_all.png (every look at 4x beside 奕叡; hero.png is a 72x84 cell of him
# with the feet on row 76, e.g. from gallery.html window.__galleryRaw([0])) and shots/folk_walk.png.
import sys, os, glob, json
from PIL import Image

ARGS = sys.argv[1:]
REVIEW = None
if '--review' in ARGS:
    k = ARGS.index('--review'); REVIEW = ARGS[k + 1]; del ARGS[k:k + 2]
SRC = ARGS[0]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'sprites', 'folk')
PAD = 6   # extra rows on top of each cell (the 斗笠, the rod and buns reach above the source frames)

# the pack's shared palette, by letter
P = {'b': '983e1d', 'W': 'ffd9b9', 'd': '421e2f', 'w': 'd1b59f', 'r': '7d2214', 'p': '572834', 's': 'e1924d', 'g': '8a7a71',
     'o': 'bc6c17', 'K': '130a1b', 'm': '810936', 'M': '5a1236', 'v': '373e1d', 'V': '4e5426'}
REV = {v: k for k, v in P.items()}
REV.update({'582935': 'p', '8a7970': 'g'})


def hx(c):
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def mix(a, b, k):
    A, B = hx(a[1:]), hx(b[1:])
    return '#%02x%02x%02x' % tuple(round(A[i] * (1 - k) + B[i] * k) for i in range(3))


def tones(c):
    """light, mid, dark, darkest: lit toward a warm white, shaded toward the pack's plum shadow"""
    return [mix(c, '#fff2dc', 0.32), c, mix(c, '#1c1226', 0.3), mix(c, '#1c1226', 0.55)]


HAIRS = {'black': ['#4a3a40', '#2e2430', '#1a1420'], 'grey': ['#b8b4ac', '#8a8680', '#5e5a56'],
         'white': ['#f2eee6', '#cfcac2', '#9a958e'], 'brown': ['#6a4a34', '#4a3224', '#2e1e16']}
SKIN = {'s': '#e1924d', 'S': '#ffd9b9', 'x': '#b8683a', 'b': '#983e1d', 'm': '#a85a34', 'o': '#c8743a'}


class Frame:
    """A frame as a grid of palette letters (None = transparent); new colours are stored as '#rrggbb'."""
    def __init__(self, im, pad=PAD):
        im = im.convert('RGBA')
        self.w, self.h = im.width, im.height + pad
        PADN = pad
        self.g = [[None] * self.w for _ in range(self.h)]
        for y in range(im.height):
            for x in range(im.width):
                p = im.getpixel((x, y))
                if p[3]:
                    self.g[y + PADN][x] = REV.get('%02x%02x%02x' % p[:3], '#%02x%02x%02x' % p[:3])

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < self.w and 0 <= y < self.h else None

    def set(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[y][x] = c

    def rows(self, y0, y1, cols=None):
        for y in range(max(0, y0), min(self.h, y1)):
            for x in range(self.w):
                c = self.g[y][x]
                if c is not None and (cols is None or c in cols):
                    yield x, y, c

    def first_row(self, cols, y0=0, y1=None):
        for y in range(max(0, y0), min(self.h, y1 or self.h)):
            if any(c in cols for c in self.g[y] if c):
                return y
        return None

    def span(self, y, cols=None):
        if not 0 <= y < self.h:
            return None
        xs = [x for x in range(self.w) if self.g[y][x] is not None and (cols is None or self.g[y][x] in cols)]
        return (min(xs), max(xs)) if xs else None

    def ground(self):
        for y in range(self.h - 1, -1, -1):
            if any(self.g[y]):
                return y

    def stamp(self, ax, ay, art, pal, under=False):
        """Paint ASCII art with its top-left at (ax, ay): ' ' keeps, '.' erases, letters via pal; under: only on empty"""
        for j, line in enumerate(art):
            for i, ch in enumerate(line):
                if ch == ' ' or (under and self.get(ax + i, ay + j) is not None):
                    continue
                self.set(ax + i, ay + j, None if ch == '.' else pal[ch])

    def cut(self, rows):
        """take whole rows out (a shorter figure); everything above them drops down, the feet stay"""
        keep = [r for y, r in enumerate(self.g) if y not in rows]
        self.g = [[None] * self.w for _ in range(self.h - len(keep))] + keep

    def dup(self, rows):
        """repeat whole rows (a taller figure, never scaled); everything above them rises, the feet stay"""
        out = []
        for y, r in enumerate(self.g):
            out.append(r)
            if y in rows:
                out.append(list(r))
        self.g = out[len(out) - self.h:]

    def widen(self, cx, n, y0):
        """repeat column cx n times in every row from y0 down (a broader body); the rows above grow at the edge"""
        for y, r in enumerate(self.g):
            self.g[y] = r[:cx] + [r[cx]] * n + r[cx:] if y >= y0 else r + [None] * n
        self.w += n

    def image(self):
        im = Image.new('RGBA', (self.w, self.h))
        for y in range(self.h):
            for x in range(self.w):
                c = self.g[y][x]
                if c is not None:
                    im.putpixel((x, y), hx(c[1:] if c[0] == '#' else P[c]))
        return im


def frames(name, pad=PAD):
    out = {}
    for anim in ('idle', 'walk'):
        fs = glob.glob(os.path.join(SRC, f'{name}-{anim}', '*.png'))
        fs.sort(key=lambda f: int(f.rsplit('-', 1)[1].split('.')[0]))
        out[anim] = [Frame(Image.open(f), pad) for f in fs]
    return out


def clusters(F, cols, y0):
    seen, out = set(), []
    for x, y, c in F.rows(y0, F.h, cols):
        if (x, y) in seen:
            continue
        st, cl = [(x, y)], []
        seen.add((x, y))
        while st:
            p = st.pop(); cl.append(p)
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    q = (p[0] + dx, p[1] + dy)
                    if q not in seen and F.get(*q) in cols:
                        seen.add(q); st.append(q)
        out.append(cl)
    return out


def near_hand(F, y0, sleeve, reach):
    """the hand of the near arm (the one in front of the body): the skin cluster below y0 touching its sleeve"""
    best = None
    for cl in clusters(F, {'s'}, y0):
        near = any(F.get(x + dx, y + dy) in sleeve for x, y in cl for dx in range(-reach, reach + 1) for dy in range(-reach, 1))
        if near and (best is None or len(cl) > len(best)):
            best = cl
    return [(x, y, F.get(x, y)) for x, y in best] if best else None


# ---- props, drawn by hand (ASCII art, whole pixels); each is held in the near hand, so it follows the hand frame by
# frame; the hand's own pixels are put back over the grip
PROP_PAL = {'d': '#4a3018', 'l': '#c8a060', 't': '#8a5a2a', 'A': '#3a2412', 'b': '#c8a060', 'c': '#8a5a2a', 'r': '#6a4a2a',
            'w': '#ffffff', 'W': '#c8c8cc', 'h': '#8a5a2a', 's': '#e8ecf2', 'S': '#9aa0aa', 'q': '#c02020', 'R': '#c8503e',
            'e': '#e8a070', 'k': '#8a2a22', 'K': '#5a3a20', 'C': '#ece6d8', 'n': '#2a2a34', 'o': '#4a3018', 'O': '#7a5030'}
FAN = ['  t', ' lt', ' ld', 'ld ', 'd  ']                    # a closed folding fan, up and forward from the grip
ABACUS = ['AAAAAAA', 'AbcbcbA', 'ArrrrrA', 'AcbcbbA', 'AAAAAAA']
WHISK = ['   wh', '  wWh', ' wW h', ' wW  ', 'wW   ', 'w    ']
SPEAR = [' s ', ' s ', 'sSs', ' S ', 'qqq', ' q ']
UMBRELLA = ['       t       ', '    kRRRRRk    ', '  kRReRRReRRk  ', 'kRRReRRRRReRRRk', 'K K K K K K K K']


def hold(F, hand, prop, head_top, L):
    if not hand:
        return
    xs = [x for x, y, c in hand]; ys = [y for x, y, c in hand]
    hx, hy, hb = round(sum(xs) / len(xs)), min(ys), max(ys)
    pal = dict(PROP_PAL)
    if prop == 'fan':
        F.stamp(hx, hy - 5, FAN, pal)
    elif prop == 'abacus':
        F.stamp(hx - 3, hb, ABACUS, pal)
    elif prop == 'whisk':
        F.stamp(hx - 3, hy - 5, WHISK, pal)
    elif prop in ('banner', 'spear', 'staff'):
        px = hx + 1
        top = head_top - (12 if prop == 'spear' else 9)
        bottom = hb + (7 if prop == 'spear' else 3)
        for y in range(top, bottom + 1):
            if F.get(px, y) is None or hy - 2 <= y <= hb + 1:
                F.set(px, y, pal['o'] if y % 3 else pal['O'])
        if prop == 'spear':
            F.stamp(px - 1, top - 6, SPEAR, pal, under=True)
        elif prop == 'banner':                            # 算命幡: a crossbar and a cloth with two lines of writing
            for x in range(px, px + 6):
                F.set(x, top, pal['A'])
            for y in range(top + 1, top + 11):
                for x in range(px + 1, px + 6):
                    if F.get(x, y) is None:
                        edge = x == px + 5 or y == top + 10
                        F.set(x, y, pal['W'] if edge else pal['n'] if (x in (px + 2, px + 4) and 2 < y - top < 9 and y % 2) else pal['C'])
    elif prop == 'club':
        for y in range(hb, hb + 9):
            for x in (hx - 1, hx):
                F.set(x, y, pal['o'] if x == hx else pal['O'])
        for x in range(hx - 2, hx + 2):
            F.set(x, hb + 9, pal['A']); F.set(x, hb + 8, pal['o'])
    for x, y, c in hand:                                  # the fingers over the grip
        F.set(x, y, c)


def recolour(F, fn):
    for y in range(F.h):
        for x in range(F.w):
            c = F.g[y][x]
            if c is not None and c[0] != '#':
                n = fn(x, y, c)
                if n is not None:
                    F.g[y][x] = n


def n4(F, x, y):
    return [F.get(x + 1, y), F.get(x - 1, y), F.get(x, y + 1), F.get(x, y - 1)]


def handish(F, x, y):
    return sum(1 for q in n4(F, x, y) if q == 's') >= 2


def hairpal(L, key='hair'):
    h = HAIRS[L.get(key, 'black')]
    return {'h': h[1], 'H': h[0], 'a': h[2]}


def capal(c):
    t = tones(c)
    return {'k': t[1], 'H': t[0], 'D': t[2], 'X': t[3]}


# ============================================================================================================ slim
# rows from fr-6 (fr: the top skin row of the face); column 0 = fx-4 (fx: the first skin pixel of that row)
SLIM_HEAD = {
    'cap': ['          ', '      o   ', '   kkkkk  ', '  kHHkkkk ', ' kHkkkkkkk', ' DDDDDDDDD'],          # 瓜皮帽
    'fangjin': ['   kkkkk  ', '  kHkkkkk ', '  kHkkkkk ', ' kkkkkkkkk', ' kkkkkkkkk', ' DDDDDDDDD'],     # 方巾
    'wrap': ['          ', '          ', '   kkkkk  ', '  kHHkkkk ', ' kHkkkkkkk', ' DDDDDDDDD'],         # 頭巾
    'topknot': ['     aa   ', '    aHha  ', '   ahhhha ', '  aHhhhhha', ' ahhhhhhhh', ' ahhhhhhha'],    # 髮髻
    'guan': ['   kkkkk  ', '   kHkkk  ', 'X  kHkkk  X', 'XXkkkkkkkXX', ' kkkkkkkkk', ' DDDDDDDDD'],  # 烏紗帽
    'yayi': ['          ', '  kkkkkk  ', '  kHkkkk  ', '  kHkkkk  ', ' kkkkkkkkk', ' DDDDDDDDD'],     # 衙役's black hat
    'bald': ['          ', '          ', '    bssb  ', '  bsSSssb ', ' bsSsssssb', ' bsssssssb'],
    'helm': ['     qq    ', '    qqq    ', '     S     ', '   kkkkk   ', '  kHHkkkk  ', ' kHkkkkkkk ', ' HHHHHHHHHH', ' DDDDDDDDDD', ' kD        '],
}
SLIM_BACK = {  # at (fx-7, fr): what hangs at the back of the head (rows down from the face's top row)
    'wrap': ['kk', ' k', ' k'],
    'fangjin': ['k ', 'k ', ' k', ' k'],
    'pony': [' a', 'ah', 'ah', 'ah', 'ah', ' a', ' a'],
    'helm': ['kk', 'kk', 'kD', 'D '],
}
DOULI = [  # 15 wide; its last row (the rim's shadow) sits on the brow row
    '......lLl......',
    '....lLrLrld....',
    '..lLLrLLlrldd..',
    'lLLLrLLLllrdrdd',
    'dDDDDDDDDDDDDDd',
]
DOULI_PAL = {'L': '#f2dc9a', 'l': '#d8b464', 'r': '#b08a44', 'd': '#9a7436', 'D': '#5e4422'}
SLIM_SOCK = {'#2a2632', '#d8d0c0', '#f2ecdc'}


def slim(F, anim, i, L):
    gy = F.ground()
    fr = F.first_row({'s'}, 0, gy - 25)
    fx = F.span(fr, {'s'})[0]
    for x, y, c in list(F.rows(0, fr - 1)):               # the hat
        F.set(x, y, None)
    for y in (fr - 1, fr):                                # the brim's shadow at the right end of these rows
        sp = F.span(y)
        x = sp[1]
        while x > fx + 3 and F.get(x, y) == 'd':
            F.set(x, y, None); x -= 1
    for y in range(fr + 2, fr + 5):                       # the hair at the nape, cut shorter
        F.set(fx - 6, y, None)
        if y > fr + 2:
            F.set(fx - 5, y, None)
    hand = near_hand(F, fr + 8, {'W'}, 2)                 # the near hand (by its lit sleeve), for a prop
    # the beard: full (his own), a goatee, or shaved to the jaw
    beard = L.get('beard', 'full')
    if beard != 'full':
        for y in range(fr + 3, fr + 6):
            for x in range(fx - 1, fx + 5):
                if F.get(x, y) in ('b', 'r'):
                    if beard == 'goatee' and (y == fr + 5 or (y == fr + 4 and fx <= x <= fx + 1)):
                        continue
                    if y == fr + 5:
                        F.set(x, y, SKIN['x'] if F.get(x - 1, y) in ('W', 'g') else None)
                    else:
                        F.set(x, y, SKIN['x'] if (y == fr + 4 and x == fx - 1) else 's')
    hp = HAIRS[L.get('hair', 'black')]
    bp = HAIRS[L.get('beardc', L.get('hair', 'black'))]
    robe = tones(L.get('robe', '#7290b4'))
    jk = L.get('torso')
    torso = tones(jk) if jk else None
    short = L.get('short', False)
    tro = tones(L.get('tro', '#5a5048'))
    wraps = tones(L.get('wraps', '#d8d0c0'))
    collar = L.get('collar', '#f2ead8')
    waist = gy - 18

    def fn(x, y, c):
        if y <= fr + 5:                                   # head and neck: hair at the back, beard at the chin
            if y <= fr + 4 or c in 'bdr':
                pal = bp if (y >= fr + 3 and x >= fx - 1) else hp
                return {'b': pal[0], 'r': pal[1], 'd': pal[2]}.get(c)
        if c in 'Wg' and 17 <= x <= 22 and y <= fr + 6:
            return collar if c == 'W' else '#b8b0a0'
        if y >= gy - 6:                                   # shins, socks, shoes
            if short:
                return {'W': wraps[0], 'g': wraps[1], 'p': tro[2], 'd': tro[3]}.get(c)
            return {'W': '#f2ecdc', 'g': '#d8d0c0', 'p': '#2a2632', 'd': '#2a2632'}.get(c)
        if c in 'pd' and y >= waist:
            if short:
                return tro[1] if c == 'p' else tro[2]
            return robe[1] if c == 'p' else robe[2]
        if c == 'W':
            return robe[0]
        if c == 'g':
            return robe[1] if y < waist else (tro[2] if short else robe[2])
        if c in 'br':
            if handish(F, x, y):
                return None
            return (torso if jk else robe)[1 if c == 'b' else 2]
        if c in 'pd':
            return (torso if jk else robe)[2]
        return None
    recolour(F, fn)
    if jk:                                                # a 馬褂-like short jacket: torso and upper sleeves
        cl0 = F.span(fr + 6, {collar})
        sx0, sy0 = (cl0[0] - 2 if cl0 else fx - 2), fr + 7
        for x, y, c in list(F.rows(fr + 6, waist - 2, {robe[0], robe[1]})):
            if (x - sx0) ** 2 + (y - sy0) ** 2 <= (13 if L.get('armour') else 30):
                F.set(x, y, torso[0] if c == robe[0] else torso[1])
    if L.get('armour'):                                   # 札甲: lamellar over the torso, shoulders and a skirt to the knee
        mt = tones(L['armour'])
        lace = L.get('lace', '#7a2a2a')
        cl0 = F.span(fr + 6, {collar})
        sx0, sy0 = (cl0[0] - 2 if cl0 else fx - 2), fr + 7
        plate = set(torso[:3]) if jk else set()
        reg = [(x, y) for x, y, c in F.rows(fr + 6, waist - 2, plate)]
        reg += [(x, y) for x, y, c in F.rows(waist - 2, waist + 6, {tro[1], tro[2], robe[1], robe[2]})]
        xs0 = {}
        for x, y in reg:
            xs0[y] = min(xs0.get(y, 99), x)
        for x, y in reg:                                  # rows of small plates: a lit top edge, the plate, a laced seam
            band, row = (y - fr) % 3, (y - fr) // 3
            if band == 2:
                c = lace if (x + row) % 3 == 0 else mt[3]
            elif band == 0:
                c = mt[0] if (x + row * 2) % 3 else mt[1]
            else:
                c = mt[1] if (x + row * 2) % 3 else mt[2]
            if x == xs0[y]:
                c = mt[2] if band != 2 else mt[3]         # the back edge in shadow
            F.set(x, y, c)
        for x, y, c in list(F.rows(gy - 6, gy + 1, {tro[1], tro[2], tro[3]})):
            F.set(x, y, '#2a2228' if (x + y) % 3 else '#4a3c44')   # boots
    if not short:                                         # the robe skirt to the ankles
        hem = gy - 4 if anim == 'idle' else gy - 6
        rs = {robe[1], robe[2]}
        for y in range(waist, hem + 1):
            sp = F.span(y, rs | SLIM_SOCK)
            if not sp:
                continue
            for x in range(sp[0], sp[1] + 1):
                if F.get(x, y) in SLIM_SOCK or F.get(x, y) is None:
                    F.set(x, y, robe[2])
        sp = F.span(hem, rs)
        if sp:
            for x in range(sp[0] - 1, sp[1] + 2):
                F.set(x, hem, robe[3])
            if anim == 'idle':
                for y in (hem - 2, hem - 1):
                    a, b = F.span(y, rs)
                    F.set(a - 1, y, robe[1]); F.set(b + 1, y, robe[2])
    body = set(robe[:3]) | (set(torso[:3]) if jk else set())
    cl = F.span(fr + 6, {collar})                         # the 交領: a band from the inner collar to the front edge
    if cl:
        for k in range(1, 6):
            x, y = cl[1] + k - 1, fr + 6 + k
            if F.get(x, y) in body:
                F.set(x, y, L.get('trim', (torso if jk else robe)[3]))
    if L.get('sash'):                                     # two rows at the waist across the body, not the hands
        sc = tones(L['sash'])
        tor = body | {tro[1], tro[2]}
        for y in (waist - 2, waist - 1):
            for x in range(F.w):
                if F.get(x, y) in tor:
                    F.set(x, y, sc[1] if y == waist - 2 else sc[2])
        sp = F.span(waist - 1, {sc[1], sc[2]})
        if sp:
            F.set(sp[0], waist - 2, sc[0])
            if L.get('purse'):
                px = sp[1] - 1
                for (dx, dy, c) in ((0, 0, '#e8c050'), (0, 1, '#e8c050'), (-1, 1, '#a07820'), (0, 2, '#a07820')):
                    if F.get(px + dx, waist + dy) in tor:
                        F.set(px + dx, waist + dy, c)
            if L.get('sword'):                            # a scabbard slung behind the hip, the hilt forward
                for k in range(11):
                    x, y = sp[0] - 1 - k, waist - 1 + (k + 1) // 2
                    if F.get(x, y) is None:
                        F.set(x, y, '#c8a040' if k == 10 else '#2a2230')
                    if k < 10 and F.get(x, y + 1) is None:
                        F.set(x, y + 1, '#4a3c50')
                F.set(sp[1] + 1, waist - 2, '#c8a040'); F.set(sp[1] + 2, waist - 3, '#6a4a2a')
    head = L.get('head', 'cap')
    if head == 'douli':
        F.stamp(fx - 8, fr - 5, DOULI, DOULI_PAL)
    else:
        pal = dict(capal(L.get('headc', '#2c2a3e')))
        pal.update(hairpal(L))
        pal.update({'o': L.get('knob', '#c0302a'), 's': SKIN['s'], 'S': SKIN['S'], 'b': SKIN['b']})
        if head == 'bald':                                # a child monk: the back hair shaved too
            for y in range(fr - 1, fr + 5):
                for x in range(fx - 7, fx - 1):
                    if F.get(x, y) in hp:
                        F.set(x, y, SKIN['b'] if F.get(x - 1, y) is None else SKIN['s'])
        if head == 'helm':
            pal['q'] = L.get('plume', '#c02020'); pal['S'] = '#e8ecf2'
        art = SLIM_HEAD['topknot' if head == 'pony' else head]
        F.stamp(fx - 4, fr - len(art), art, pal)
        if head in SLIM_BACK:
            F.stamp(fx - 7, fr, SLIM_BACK[head], pal)
        if head in ('topknot', 'pony') and L.get('band'):
            F.set(fx + 1, fr - 4, L['band']); F.set(fx + 2, fr - 4, L['band'])
    if L.get('prop'):
        hold(F, hand, L['prop'], fr - (9 if head == 'helm' else 6), L)
    if L.get('tall'):                                     # a taller figure: whole leg rows repeated, never scaled
        F.dup(set([gy - 13, gy - 11, gy - 9, gy - 7][:L['tall']]))
    if L.get('child'):                                    # a child: whole rows out of the torso and the shins
        F.cut({fr + 8, fr + 9, fr + 10, fr + 11} | set(range(gy - 14, gy - 6)))


# ============================================================================================================ stout
# rows hy .. hy+6, column 0 = the forehead's front edge - 9 (the back of the head)
STOUT_HEAD = {
    'bald': ['...........', '....bssb...', '..bosmSmb..', '.boosSSsss.', '.bossmsss  ', '.b         ', '.b         '],
    'shaven': ['...........', '....bssb...', '..bosSSsb..', '.boosSSsss.', '.bossssss  ', '.b         ', '.b         '],
    'wrap': ['...........', '...kkkkk...', '..kHHkkkk..', '.kHkkkkkkk.', '.DDDDDDDD  ', 'kk         ', '.k         '],
    'topknot': ['....aa.....', '...aHha....', '..ahhhhha..', '.aHhhhhhha.', '.ahhhhhss  ', '.a         ', '.a         '],
    'guan': ['...kkkk....', '...kHkk....', 'XX.kHkk.XX.', 'XXkkkkkkkXX', '.DDDDDDDD  ', '.a         ', '.a         '],
    'turban': ['..kkkkk....', '.kHHkkkk...', 'kHkkkHkkk..', 'kkkkHkkkkk.', '.DDDDDDDD  ', '.k         ', '.k         '],
}
BEADS = ['   A      A', '    a    A ', '     A  a  ', '      aG   ']
KAS, KASD, SEAM, SEAMD = '#a8342a', '#76201e', '#c8902e', '#8e5a22'


def stout(F, anim, i, L):
    gy = F.ground()
    er = F.first_row({'p'})                               # the eyebrow row
    hy = er - 5
    ax = F.span(er - 1)[1] - 9
    for y in range(er, er + 4):                           # stray locks behind the ear
        if F.get(ax, y) in ('b', 'o'):
            F.set(ax, y, None)
        if F.get(ax + 1, y) in ('b', 'o'):
            F.set(ax + 1, y, 'b')
    if anim == 'idle' and i == 1:                         # the head thrown back: the temples are still hair
        for y in (er, er + 1):
            px = F.span(y, {'p', 's'})[0]
            for x in range(ax + 2, px):
                if F.get(x, y) in ('b', 'o'):
                    F.set(x, y, 's')
    chin = max(y for y in range(er, er + 6) if F.span(y, {'b', 'r'}))
    beard = L.get('beard', 'none')
    bp = HAIRS[L.get('beardc', 'black')]
    for y in range(er + 2, chin + 1):
        sp = F.span(y)
        for x in range(sp[0], sp[1] + 1):
            c = F.get(x, y)
            if c in ('b', 'r'):
                if beard == 'full' or (beard == 'short' and y >= chin - 1 and x > ax + 3):
                    F.set(x, y, bp[1] if c == 'b' else bp[2])
                else:
                    low = y == chin or F.get(x, y + 1) in (None, 'd')
                    F.set(x, y, SKIN['b'] if (low and (x == sp[0] or x == sp[1])) else SKIN['x'] if low else 's')
    if beard != 'full':
        mx = ax + 7
        if F.get(mx, er + 3) == 's':
            F.set(mx, er + 3, SKIN['m']); F.set(mx - 1, er + 3, SKIN['m'])
    neck = (ax + 5, chin + 1)
    hand = near_hand(F, chin + 1, {'p', 'g', 'd'}, 1)     # the near hand (by its sleeve), for a prop
    upper = L.get('upper', 'jacket')
    jac = tones(L.get('jacket', '#4a5a7a'))
    low = tones(L.get('lower', '#8e8a84'))
    lowr = L.get('lowmode', 'robe')
    wraps = tones(L.get('wraps', '#e8e0d0'))
    shoe = tones(L.get('shoe', '#3a3640'))
    apron = [y for x, y, c in F.rows(0, F.h, {'W', 'w'})]
    waist = max(apron) if apron else gy - 10

    def fn(x, y, c):
        if y <= chin:
            return None
        if y >= gy - 3 or (y > hy + 26 and c in 'pd'):
            return {'d': shoe[2], 'p': shoe[1], 'b': wraps[0], 'r': wraps[1]}.get(c)
        if upper == 'kasaya':
            if c in 'Wwg' or (c in 'pd' and y <= chin + 1):
                return {'W': 'R1', 'w': 'R2', 'g': 'R3', 'p': 'R3', 'd': 'R3'}[c]
            if c in 'pd':
                return KAS if c == 'p' else KASD
        else:
            if c in 'Ww':
                return jac[0] if c == 'W' else jac[1]
            if c == 'g':
                return jac[2] if any(q in ('W', 'w', jac[0], jac[1]) for q in n4(F, x, y)) else jac[1]
            if c in 'pd':
                return jac[1] if c == 'p' else jac[2]
        if c in 'br':
            if handish(F, x, y):
                return None
            return low[1] if c == 'b' else low[2]
        return None
    recolour(F, fn)
    rob = [(x, y) for x, y, c in F.rows(0, F.h, {'R1', 'R2', 'R3'})]
    if rob:                                               # the 袈裟's diagonal over a grey robe, with patch seams
        rt = tones(L.get('robe', '#8e8a84'))
        hipy = max(y for x, y in rob)
        hipx = max(x for x, y in rob if y >= hipy - 3)
        nx, ny = neck
        for x, y in rob:
            c = F.get(x, y)
            if x < nx + (y - ny) * (hipx - nx) / max(1, hipy - ny):
                F.set(x, y, KASD if c == 'R3' else KAS)
            else:
                F.set(x, y, {'R1': rt[0], 'R2': rt[1], 'R3': rt[2]}[c])
        for y in range(ny, hipy + 1):
            x = int(nx + (y - ny) * (hipx - nx) / max(1, hipy - ny))
            if F.get(x, y) in (KAS, KASD):
                F.set(x, y, SEAM)
        for x, y, c in list(F.rows(chin + 3, gy - 12, {KAS})):
            if (y - hy) % 6 == 0 and (x + y) % 7 != 0:
                F.set(x, y, SEAMD)
            elif (x - ax) % 5 == 0 and (y - hy) % 6 > 1:
                F.set(x, y, SEAMD)
    else:                                                 # the jacket's 交領 edge from the neck to the far hip; a sash
        trim = L.get('trim', jac[3])
        nx, ny = neck                                    # (neck to the far armpit, at chest height)
        ey = ny + 6
        sp = F.span(ey, {jac[0], jac[1], jac[2]})
        if sp:
            for k in range(0, 7):
                x = round(nx + k * (sp[1] - nx) / 6)
                if F.get(x, ny + k) in (jac[0], jac[1], jac[2]):
                    F.set(x, ny + k, trim)
                    if k < 3 and F.get(x - 1, ny + k) in (jac[0], jac[1], jac[2]):
                        F.set(x - 1, ny + k, '#f0e8d8')
        if L.get('sash'):
            sc = tones(L['sash'])
            for y in (waist - 1, waist):
                for x, yy, c in list(F.rows(y, y + 1, {jac[0], jac[1], jac[2], trim})):
                    F.set(x, y, sc[1] if y == waist - 1 else sc[2])
    hem = gy - 5 if lowr == 'robe' else gy - 3            # the lower half: a robe to the shins, or trousers
    lw = {low[1], low[2]}
    for y in range(gy - 12, gy - 2):
        sp = F.span(y, lw)
        if not sp:
            continue
        for x in range(sp[0], sp[1] + 1):
            c = F.get(x, y)
            if y <= hem and c is None and lowr == 'robe':
                F.set(x, y, low[2])
            elif y > hem and c in lw:
                F.set(x, y, wraps[0] if c == low[1] else wraps[1])
    if lowr == 'robe':
        sp = F.span(hem, lw)
        if sp:
            for x in range(sp[0], sp[1] + 1):
                F.set(x, hem, low[3])
    pal = dict(capal(L.get('headc', '#2c2a3e')))
    pal.update(hairpal(L))
    pal.update(SKIN)
    F.stamp(ax, hy, STOUT_HEAD[L.get('head', 'bald')], pal)
    if L.get('beads'):
        F.stamp(ax, chin + 1, BEADS, {'a': '#4a2c18', 'A': '#b08050', 'G': '#f0c850'})
    if L.get('prop'):
        hold(F, hand, L['prop'], hy, L)
    if L.get('tall'):                                     # taller: whole leg rows repeated; broader: whole columns
        F.dup(set([gy - 11, gy - 9, gy - 7, gy - 5][:L['tall']]))
    if L.get('broad'):
        F.widen(ax + 7, L['broad'], chin + 2)


# ============================================================================================================ elder
ELDER_HEAD = {  # rows top-4 .. top+1 (top: the brow row), column 0 = sx-7 (sx: the face's front skin pixel)
    'topknot': ['   aa   ', '  aHha  ', ' ahhhha ', 'ahhhHha ', 'ahhh    ', 'ahh     '],
    'wrap': ['        ', '  kkkk  ', ' kHHkkk ', 'kHkkkkkk', 'kDDDD   ', 'kk      '],
    'bald': ['        ', '        ', '  bssb  ', ' bsSSsb ', 'hhssss  ', 'hh      '],
}


def elder(F, anim, i, L):
    gy = F.ground()
    body = F.first_row({'v', 'V'})
    sy = F.first_row({'s'}, 0, body + 4)
    sx = F.span(sy, {'s'})[1]
    top = sy - 1
    for x, y, c in list(F.rows(0, body)):
        if c in 'mMobr' and not (sx - 4 <= x <= sx and y >= top):
            F.set(x, y, None)
    for x, y, c in list(F.rows(top, body, {'m', 'M'})):   # inside the face: the eyes go dark, the rest is grey hair
        side = [F.get(x - 1, y), F.get(x + 1, y)]
        F.set(x, y, '#2a1a24' if all(q in ('s', 'W', 'g', 'b') for q in side) else 'g')
    jac = tones(L.get('jacket', '#3e4c6c'))
    tro = tones(L.get('tro', '#7c6c58'))
    onearm = L.get('onearm')

    def fn(x, y, c):
        if y < body:
            return None
        if y >= gy - 2:
            return {'K': '#6a4e2a', 'g': '#c8a868'}.get(c)
        if c in 'vV':
            return jac[1] if c == 'v' else jac[0]
        if c in 'mM':
            return tro[1] if c == 'm' else tro[2]
        if c in 'obr':
            if y >= gy - 7:
                return {'o': '#e1924d', 'b': '#b86a34', 'r': '#8a4a24'}[c]
            if handish(F, x, y) and not onearm:
                return None
            if onearm:                                    # the empty sleeve, flat against the jacket
                return jac[2] if c == 'r' else jac[1]
            return {'o': mix(jac[0], '#fff2dc', 0.2), 'b': jac[0], 'r': jac[1]}[c]
        if c == 'K':
            return '#6a4e2a'
        return None
    recolour(F, fn)
    if onearm:                                            # no hand on the strap: the jacket there
        for x, y, c in list(F.rows(body - 4, body + 9, {'s'})):
            if x < sx - 4:
                F.set(x, y, jac[2] if F.get(x, y + 1) is None else jac[1])
    prop = L.get('prop', 'basket')
    cp = {'basket': ['#c8a468', '#ac8a4e', '#7e5e30'], 'herb': ['#c8a468', '#ac8a4e', '#7e5e30'],
          'firewood': ['#a8743c', '#7a4e26', '#4e3018']}.get(prop) or tones(L.get('propc', '#5a6a8a'))[:3]
    sk = [(x, y, c) for x, y, c in F.rows(0, F.h, {'p', 'd'})]
    topy = min(y for x, y, c in sk) if sk else 0
    for x, y, c in sk:
        if c == 'd':
            F.set(x, y, cp[2])
        elif prop in ('basket', 'herb'):
            F.set(x, y, cp[1] if (y - sy) % 3 == 0 else cp[0])
        elif prop == 'firewood':
            F.set(x, y, cp[0] if (y - sy) % 2 == 0 else cp[1])
        else:
            F.set(x, y, cp[0] if (x + y) % 5 else cp[1])
    if prop == 'firewood':                                # the cut ends of the sticks at the back
        for y in range(F.h):
            sp = F.span(y, set(cp))
            if sp and (y - sy) % 2 == 0:
                F.set(sp[0], y, '#d8b07a')
    if prop == 'herb':                                    # leaves over the basket's rim
        for x, y, c in list(F.rows(topy, topy + 2, set(cp))):
            F.set(x, y, '#5a8a3a' if (x + y) % 2 else '#3e6a2a')
    if L.get('rod'):
        bas = {cp[0], cp[1]}
        ty = F.first_row(bas)
        sp = F.span(ty, bas | {cp[2]})
        rx = (sp[0] + sp[1]) // 2
        for k in range(18):
            x, y = rx - k // 3, ty + 1 - k
            if F.get(x, y) is None:
                F.set(x, y, '#d8c080' if k % 3 else '#9a8448')
    sash = tones(L.get('sash', '#b07a3a'))
    js = {jac[0], jac[1]}
    wy = max(y for x, y, c in F.rows(0, F.h, js))
    for x, y, c in list(F.rows(wy - 1, wy + 1, js)):
        F.set(x, y, sash[1] if y == wy - 1 else sash[2])
    for y in range(body, body + 5):
        bx = F.span(y, {'W', 'g'})
        if bx and F.get(bx[0] - 1, y) in js:
            F.set(bx[0] - 1, y, L.get('trim', '#c8bca0'))
    head = L.get('head', 'douli')
    if head == 'douli':
        F.stamp(sx - 9, top - 5, DOULI, DOULI_PAL)
    else:
        pal = dict(capal(L.get('headc', '#6a5a4a')))
        pal.update(hairpal(L, 'hair'))
        pal.update(SKIN)
        F.stamp(sx - 7, top - 4, ELDER_HEAD[head], pal)


# ============================================================================================================ woman
WOMAN_HEAD = {  # rows t .. t+9 (t: the bonnet's top row), column 0 = the neck's right pixel - 5
    'bun': ['.pahoa....', '..aooa....', '..aoohha..', '.aoooohha.', '.aooooooa.', '.aoooosSs.', '.aoorsses.', '..aosssss.', '..aaossr..', '....sss...'],
    'twin': ['.aa..aa...', 'ahoaaoha..', '.aaoohha..', '.aoooohha.', '.aooooooa.', '.aoooosSs.', '.aoorsses.', '..aosssss.', '..aaossr..', '....sss...'],
    'low': ['..........', '..........', '..aoohha..', '.aoooohha.', 'aaooooooa.', 'ahaoooosSs', 'aoaoorsses', '.aa.osssss', '..aaossr..', '....sss...'],
    'hood': ['..........', '..nnnn....', '.nNNnnn...', '.nNnnnnn..', 'nNnnnnnnn.', 'nnnnnnsSs.', 'nnnnrsses.', 'nnnnsssss.', 'nnnnossr..', '.nnnnsss..'],
    'band': ['..........', '..........', '..aoohha..', '.aoooohha.', '.cccccccc.', '.aoooosSs.', 'aaoorsses.', 'aaaosssss.', 'aaaaossr..', 'aaa.sss...'],
}
WOMAN_TAIL = ['aa', 'aa', 'ao', 'aa', '.a']                 # long hair down the back (band), at (neck-5, t+10)


def woman(F, anim, i, L):
    t = F.first_row(set(P))
    ax = F.span(t + 9, {'b'})[1] - 5
    for x, y, c in list(F.rows(0, t + 10)):
        F.set(x, y, None)
    tie = F.first_row({'W'}, t + 10)
    back = F.span(tie - 1)[0]
    top = tones(L.get('top', '#a8bccf'))
    sk = tones(L.get('skirt', '#3e4a76'))
    sa = tones(L.get('sash', '#b04a40'))

    def fn(x, y, c):
        if c in 'mM':
            if y < tie:
                return top[1] if c == 'm' else top[2]
            return sk[1] if c == 'm' else sk[2]
        if c in 'Wg':
            if (x < back and y < tie + 7) or y <= tie + 1:
                return sa[1] if c == 'W' else sa[2]
            return mix(sk[1], '#fff2dc', 0.1) if c == 'W' else sk[2]
        if c == 'b':
            return L.get('shoe', '#4a2e34')
        return None
    recolour(F, fn)
    nx = ax + 4
    trim = L.get('trim', top[3])
    for k in range(min(5, tie - (t + 10))):
        if F.get(nx + k, t + 10 + k) in (top[1], top[2]):
            F.set(nx + k, t + 10 + k, trim)
            if F.get(nx + k - 1, t + 10 + k) in (top[1], top[2]) and k < 2:
                F.set(nx + k - 1, t + 10 + k, '#f0e8d8')
    hair = L.get('hair', 'bun')
    h = HAIRS[L.get('hairc', 'black')]
    hood = tones(L.get('hoodc', '#d8d8dc'))
    pal = {'a': h[2], 'o': h[1], 'h': h[0], 'p': L.get('pin', '#c8a060'), 'c': L.get('band', '#b04a40'),
           'n': hood[1], 'N': hood[0], 's': SKIN['s'], 'S': SKIN['S'], 'r': SKIN['x'], 'e': '#2a1a20'}
    F.stamp(ax, t, WOMAN_HEAD[hair], pal)
    if hair == 'band':
        F.stamp(ax, t + 10, WOMAN_TAIL, pal)
    if L.get('flower'):
        F.set(ax + 6, t + 2, L['flower']); F.set(ax + 7, t + 1, L['flower'])
    prop = L.get('prop')
    if prop:                                              # held at the folded arm's front (her hands are in the sleeves)
        best = None
        for y in range(tie - 6, tie - 1):
            sp = F.span(y, {top[0], top[1], top[2]})
            if sp and (best is None or sp[1] > best[0]):
                best = (sp[1], y)
        gx, gy0 = best
        if prop == 'umbrella':                            # 油紙傘: the shaft up past her face, the canopy over her head
            for y in range(t - 2, gy0 + 1):
                if F.get(gx + 1, y) is None or y >= gy0 - 1:
                    F.set(gx + 1, y, '#6a4a2a' if y % 3 else '#8a6a3a')
            F.stamp(gx + 1 - 7, t - 7, UMBRELLA, PROP_PAL)
        elif prop == 'fan':
            F.stamp(gx, gy0 - 5, FAN, PROP_PAL)
    if L.get('child'):
        F.cut({tie - 3, tie - 2, tie + 3, tie + 4, tie + 5, tie + 7, tie + 8, tie + 9, tie + 11, tie + 12})


BASES = {'slim': ('hat-man', slim), 'stout': ('bearded', stout), 'elder': ('oldman', elder), 'woman': ('woman', woman)}
SPEED = {'slim': 26, 'stout': 22, 'elder': 17, 'woman': 20}
FPS = {'slim': 5, 'stout': 5, 'elder': 4, 'woman': 6}

# ============================================================================================================ looks
# key: (body, roles shown in the review, options)
LOOKS = {
    # ---- slim
    'merchant': ('slim', '富商・錢萬里', dict(prop='abacus', head='cap', robe='#7290b4', torso='#34405e', sash='#a8342e', purse=1, trim='#c8a040')),
    'clerk': ('slim', '瘦高賬房', dict(prop='abacus', head='cap', robe='#6a7a6a', beard='goatee', sash='#3a3a44', knob='#3a3a44', headc='#24242c')),
    'scholar': ('slim', '書生', dict(prop='fan', head='fangjin', robe='#e0dccf', beard='none', sash='#3a3a48', collar='#3a3a48', trim='#3a3a48')),
    'poet': ('slim', '文對仗', dict(prop='fan', head='fangjin', robe='#e8e0d0', torso='#3a3a44', beard='goatee', sash='#3a3a44', trim='#e8e0d0')),
    'innkeeper': ('slim', '溫如玉', dict(head='fangjin', robe='#4a8a6a', beard='none', sash='#2a4a3a', headc='#1e2a24')),
    'storyteller': ('slim', '說書人', dict(prop='fan', head='fangjin', robe='#8a9aac', beard='goatee', sash='#4a5a6c')),
    'oldscholar': ('slim', '老學究', dict(head='fangjin', robe='#4a5a6a', hair='grey', beardc='grey', sash='#2a3440')),
    'advisor': ('slim', '師爺', dict(prop='fan', head='fangjin', robe='#3a4a3a', beard='goatee', sash='#1e2a1e', headc='#141418')),
    'seer': ('slim', '算命先生・胡半仙', dict(prop='banner', pad=12, head='topknot', hair='grey', beardc='grey', beard='goatee', robe='#2a3050', sash='#e8d8a0', band='#e8d8a0')),
    'taoist': ('slim', '高個道士', dict(prop='whisk', head='topknot', hair='grey', beardc='white', robe='#5a6a8a', sash='#2a3a5a', band='#e8d8a0', trim='#e8e8e0')),
    'elderm': ('slim', '白髮長老', dict(prop='staff', pad=10, head='topknot', hair='white', beardc='white', robe='#c8c8c0', sash='#5a5a64', band='#8a8a94')),
    'changfeng': ('slim', '奕長風', dict(head='topknot', hair='grey', beardc='grey', robe='#2a4a52', sash='#26335e', sword=1, band='#c8a040', trim='#c8a040')),
    'xia': ('slim', '長腿遊俠', dict(head='pony', beard='none', robe='#2a2a3a', sash='#8a2a2a', sword=1, band='#8a2a2a')),
    'chu': ('slim', '楚天闊', dict(head='pony', beard='none', robe='#3a6ac8', sash='#e8f0ff', sword=1, band='#e8f0ff', trim='#e8f0ff')),
    'farmer': ('slim', '村夫', dict(head='wrap', headc='#b84a3a', short=1, robe='#8a7a60', tro='#6a5e4a', sash='#4a3a2a')),
    'porter': ('slim', '挑夫', dict(head='douli', short=1, robe='#6a5038', tro='#8a7a5a', wraps='#e8dcc0', sash='#3a2a1e')),
    'waiter': ('slim', '店小二', dict(head='wrap', headc='#e8e4d8', beard='none', short=1, robe='#5a6a7a', tro='#3a3a44', sash='#f4f0e4')),
    'peddler': ('slim', '小販', dict(head='wrap', headc='#8a6a3a', beard='goatee', short=1, robe='#4a6a3a', tro='#5a5040', sash='#c8a040')),
    'rogue': ('slim', '瘦猴', dict(head='wrap', headc='#4a3a2a', beard='none', short=1, robe='#8a6a4a', tro='#4a4038', sash='#2a1e16', hair='brown')),
    'hunter': ('slim', '獵戶', dict(head='topknot', short=1, robe='#6a4a2a', tro='#4a3a2a', sash='#c8a878', band='#c8a878')),
    'apprentice': ('slim', '鐵匠學徒・頑皮少年', dict(head='wrap', headc='#5a4020', beard='none', short=1, robe='#6a5038', tro='#a89878', sash='#3a2a1e')),
    'yayi': ('slim', '衙役', dict(head='yayi', headc='#1a1a24', beard='none', robe='#a02a2a', torso='#1a1a24', sash='#e8c868', trim='#e8c868')),
    'guard': ('slim', '城門守衛', dict(head='helm', headc='#8a909a', armour='#8a909a', lace='#8a2a2a', plume='#c02020', robe='#7a2a2a', torso='#4a2626', short=1, tro='#3a3a44', wraps='#3a3036', sash='#5a3a2a', prop='spear', tall=4, pad=24)),
    'herbboy': ('slim', '採藥少年', dict(head='wrap', headc='#e8d8b0', beard='none', short=1, robe='#7a8a5a', tro='#b8a888', sash='#5a6a3a')),
    # ---- children (the slim body and the woman with rows taken out)
    'boy': ('slim', '小虎', dict(child=1, head='topknot', beard='none', short=1, robe='#3a8ad8', tro='#e8e0d0', sash='#2a5a8a', band='#e02a2a')),
    'boy2': ('slim', '小童', dict(child=1, head='topknot', beard='none', short=1, robe='#5a8a4a', tro='#e8e0d0', sash='#c8a040', band='#c8a040')),
    'cowherd': ('slim', '牧童', dict(child=1, head='douli', beard='none', short=1, robe='#a89a78', tro='#e8d8b0', sash='#6a5a3a')),
    'pageboy': ('slim', '書僮', dict(child=1, head='cap', beard='none', robe='#5a7090', sash='#2a3a54', knob='#5a7090')),
    'novice2': ('slim', '小沙彌', dict(child=1, head='bald', beard='none', robe='#8e8a84', sash='#5a5a64')),
    'novice': ('slim', '了空', dict(child=1, head='bald', beard='none', robe='#c8902a', sash='#a8281e')),
    'girl': ('woman', '小丫頭・阿蓮', dict(child=1, hair='twin', top='#f0b8c8', skirt='#c8506a', sash='#ffd060')),
    'girl2': ('woman', '小蓮', dict(child=1, hair='twin', top='#ffffff', skirt='#f08aa8', sash='#e02a2a', pin='#e02a2a')),
    # ---- stout
    'monk': ('stout', '魁梧武僧', dict(head='bald', upper='kasaya', beads=1, lower='#8e8a84')),
    'cook': ('stout', '矮胖廚子・牛飽飽', dict(head='wrap', headc='#f0ece0', jacket='#e8dcc8', lower='#8a8478', lowmode='trousers', sash='#a83a2a', trim='#a83a2a')),
    'shopkeep': ('stout', '胖掌櫃・掌櫃', dict(prop='abacus', head='wrap', headc='#c8a040', beard='short', jacket='#8a6a3a', lower='#5a4a3a', sash='#3a2a1e')),
    'bunseller': ('stout', '包子鋪老闆', dict(head='wrap', headc='#f4f0e8', jacket='#5a6a80', lower='#3a4a5a', lowmode='trousers', sash='#e8dcc0')),
    'smith': ('stout', '鐵匠・武大膽', dict(head='wrap', headc='#a02020', beard='full', jacket='#5a4a3a', lower='#3a3028', lowmode='trousers', sash='#2a1e16')),
    'smithold': ('stout', '阿伯', dict(head='shaven', beard='short', beardc='grey', jacket='#6a5038', lower='#4a3a2a', lowmode='trousers', sash='#2a2018')),
    'escort': ('slim', '鏢師', dict(head='wrap', headc='#a02020', armour='#8a5a34', lace='#3a2a1e', robe='#8a2a2a', torso='#4a2e22', short=1, tro='#2a2a34', wraps='#3a3036', sash='#c8a040', prop='spear', tall=3, pad=24)),
    'trader': ('stout', '賈八方', dict(head='wrap', headc='#3a6a8a', beard='short', jacket='#a05a2a', lower='#5a4030', sash='#3a6a8a')),
    'strongman': ('stout', '搬運力士', dict(head='shaven', beard='full', jacket='#8a6a4a', lower='#3a3a4a', lowmode='trousers', sash='#3a2a1e')),
    'bandit': ('stout', '巨漢山賊', dict(prop='club', tall=4, broad=3, pad=10, head='topknot', beard='full', jacket='#4a3a2a', lower='#2a2018', lowmode='trousers', sash='#8a2a2a', trim='#8a6a4a')),
    'drunk': ('stout', '醉漢', dict(head='topknot', beard='short', jacket='#7a3a3a', lower='#5a3a2a', sash='#e8c8a8')),
    'official': ('stout', '官老爺', dict(head='guan', headc='#16161c', beard='full', jacket='#8a1a2a', lower='#6a1420', sash='#e8c050', trim='#e8c050')),
    'general': ('slim', '將軍', dict(head='helm', headc='#c8a040', armour='#c8a040', lace='#a01a1a', plume='#e02020', robe='#a01a1a', torso='#5a1e1e', short=1, tro='#3a1a1a', wraps='#2a1a1e', sash='#3a1a1a', sword=1, tall=4, pad=14)),
    'huo': ('stout', '霍天下', dict(head='topknot', beard='full', jacket='#c82a2a', lower='#8a1a1a', sash='#ffd060', trim='#ffd060')),
    'hushang': ('stout', '胡商', dict(head='turban', headc='#ece8de', beard='full', beardc='brown', jacket='#3a7a8a', lower='#c8a028', sash='#a02a2a', trim='#ffe080')),
    # ---- elder
    'fisher': ('elder', '漁翁・漁夫', dict(head='douli', prop='basket', rod=1)),
    'onearm': ('elder', '獨臂漁翁', dict(head='douli', prop='basket', rod=1, onearm=1, jacket='#4a5a4a')),
    'woodcutter': ('elder', '樵夫', dict(head='wrap', headc='#5a6a3a', prop='firewood', jacket='#6a4a2a', tro='#5a4a30')),
    'herbalist': ('elder', '郎中', dict(head='topknot', hair='grey', prop='herb', jacket='#4a6a5a', tro='#3a4a3a', sash='#2a3a2a')),
    'oldman': ('elder', '駝背老翁', dict(head='topknot', hair='white', prop='bundle', propc='#4a6a8a', jacket='#6a5a4a', tro='#8a7a6a')),
    'beggar': ('elder', '乞丐', dict(head='wrap', headc='#7a7060', prop='bundle', propc='#7a6a50', jacket='#6a6050', tro='#5a5040', sash='#4a4030')),
    # ---- woman
    'villager': ('woman', '村婦・胖大嬸・大嬸', dict()),
    'teapicker': ('woman', '採茶少女', dict(hair='twin', top='#d8ccb0', skirt='#5a7a5a', sash='#e85a6a')),
    'umbrella': ('woman', '撐傘姑娘', dict(prop='umbrella', pad=12, top='#e8c8d0', skirt='#a86a7a', sash='#3a6aa0', flower='#ff80b0')),
    'dancer': ('woman', '婀娜舞姬', dict(prop='fan', top='#f8e0e8', skirt='#d84a7a', sash='#ffe080', flower='#ff5a7a', pin='#ffd060')),
    'noble': ('woman', '貴婦', dict(top='#c8a8d8', skirt='#6a3a8a', sash='#ffe080', pin='#ffe080', trim='#ffe080')),
    'oldwoman': ('woman', '小老太・莫記得', dict(hair='low', hairc='white', top='#7a6a8a', skirt='#4a3a5a', sash='#c8b8e0')),
    'flowerwoman': ('woman', '賣花婆婆', dict(hair='low', hairc='grey', top='#9a7a6a', skirt='#5a4a3a', sash='#4a6a8a', flower='#ff6a8a')),
    'nun': ('woman', '尼姑', dict(hair='hood', hoodc='#e8e8ec', top='#9a9aa4', skirt='#6a6a74', sash='#5a5a64')),
    'abbess': ('woman', '靜慈師太', dict(hair='hood', hoodc='#5a5048', top='#c8c0b0', skirt='#8a8278', sash='#3a3430')),
    'aman': ('woman', '阿蠻', dict(hair='band', band='#e8c868', top='#5a9a6a', skirt='#2a5a3a', sash='#e8c868')),
    'xianv': ('woman', '俠女', dict(hair='band', band='#a8c4dc', top='#eef2f6', skirt='#4a6a8a', sash='#4a6a8a', trim='#4a6a8a')),
}


def build(key):
    base, roles, L = LOOKS[key]
    src, fn = BASES[base]
    fr = frames(src, L.get('pad', PAD))
    if base == 'elder':                                   # he only stands under his load: idle frame 0
        fr['idle'] = fr['idle'][:1]
    for anim, fl in fr.items():
        for i, F in enumerate(fl):
            fn(F, anim, i, L)
    return fr


def feetgap(F):
    g = F.ground(); xs = sorted(set(x for x, y, c in F.rows(g - 2, g + 1)))
    runs = []
    for x in xs:
        if runs and x - runs[-1][1] <= 1: runs[-1][1] = x
        else: runs.append([x, x])
    return (sum(runs[-1]) - sum(runs[0])) / 2 if len(runs) > 1 else 0


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in glob.glob(os.path.join(OUT, '*.png')) + glob.glob(os.path.join(OUT, '*.json')):
        os.remove(f)
    meta, built = {}, {}
    only = [a for a in ARGS[1:]]
    for key, (base, roles, L) in LOOKS.items():
        fr = build(key)
        built[key] = fr
        w, h = fr['idle'][0].w, fr['idle'][0].h
        n = max(len(fr['idle']), len(fr['walk']))
        sheet = Image.new('RGBA', (w * n, h * 2))
        for r, anim in enumerate(('idle', 'walk')):
            for i, F in enumerate(fr[anim]):
                sheet.paste(F.image(), (i * w, r * h))
        sheet.save(os.path.join(OUT, key + '.png'))
        F0 = fr['idle'][0]; gy = F0.ground()
        xs = [x for x, y, c in F0.rows(gy - 1, gy + 1)]
        held = {'#d8c080', '#9a8448'} | set(PROP_PAL.values()) | {L.get('plume')}   # rods, poles, canopies, plumes
        tall = gy - min(y for x, y, c in F0.rows(0, F0.h) if c not in held)
        cyc = round(2 * max(feetgap(F) for F in fr['walk']))
        if base == 'woman':                               # her feet hide under the skirt
            cyc = 20 if L.get('child') else 24
        meta[key] = {'w': w, 'h': h, 'idle': len(fr['idle']), 'walk': len(fr['walk']), 'ax': (min(xs) + max(xs)) // 2, 'ay': gy,
                     'tall': tall, 'cycle': cyc, 'speed': SPEED[base] + (4 if L.get('child') else 0), 'fps': FPS[base]}
    with open(os.path.join(ROOT, 'js', 'folk_looks.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Written by tools/folk_npcs.py: every townsfolk sheet in assets/sprites/folk/ (row 0 idle, row 1 walk, facing\n'
                '// right). w, h: the cell; ax, ay: the feet\'s middle and the ground row; tall: feet to crown; cycle: ground one walk\n'
                '// cycle covers; speed: walking pace (px/s); fps: idle frame rate.\nexport const FOLK_LOOKS = {\n')
        for k, m in meta.items():
            body = ', '.join(f'{a}: {b}' for a, b in m.items())
            f.write(f"  {k}: {{ {body} }},   // {LOOKS[k][1]}\n")
        f.write('};\n')
    print(len(meta), 'looks')
    if REVIEW:
        review(meta, built)


def review(meta, built):
    from PIL import ImageDraw, ImageFont
    font = ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 15)
    big = ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 20)
    Z, CW, CH, FEET = 4, 48, 72, 64
    hero = Image.open(REVIEW).convert('RGBA').crop((12, 12, 60, 84))   # 72x84 cell, feet on 76 -> 48x72, feet on 64
    keys = list(meta)
    cols = 10
    items = [('奕叡（參照）', hero, None)] + [(LOOKS[k][1], None, k) for k in keys]
    rows = (len(items) + cols - 1) // cols
    W, H = cols * CW * Z, rows * (CH * Z + 46) + 10
    out = Image.new('RGBA', (W, H), (42, 50, 66, 255)); d = ImageDraw.Draw(out)
    for n, (lab, im, k) in enumerate(items):
        cx, cy = (n % cols) * CW * Z, (n // cols) * (CH * Z + 46)
        cell = Image.new('RGBA', (CW, CH), (42, 50, 66, 255))
        if im is not None:
            cell.alpha_composite(im)
        else:
            m = meta[k]
            cell.alpha_composite(built[k]['idle'][0].image(), (CW // 2 - m['ax'], FEET - m['ay']))
        out.alpha_composite(cell.resize((CW * Z, CH * Z), Image.NEAREST), (cx, cy))
        d.text((cx + 6, cy + CH * Z + 2), lab, font=font, fill=(240, 232, 210))
        if k:
            d.text((cx + 6, cy + CH * Z + 22), k, font=font, fill=(150, 160, 180))
    out.save(os.path.join(ROOT, 'shots', 'folk_all.png'))
    Z = 3                                                 # walk strips: every look's walk frames at 3x
    W = max(meta[k]['w'] * meta[k]['walk'] for k in keys) * Z + 170
    out = Image.new('RGBA', (W, sum(meta[k]['h'] * Z + 6 for k in keys)), (42, 50, 66, 255)); d = ImageDraw.Draw(out)
    y = 0
    for k in keys:
        m = meta[k]
        d.text((6, y + m['h'] * Z // 2 - 10), LOOKS[k][1].split('・')[0], font=big, fill=(240, 232, 210))
        for i, F in enumerate(built[k]['walk']):
            out.alpha_composite(F.image().resize((m['w'] * Z, m['h'] * Z), Image.NEAREST), (170 + i * m['w'] * Z, y))
        y += m['h'] * Z + 6
    out.save(os.path.join(ROOT, 'shots', 'folk_walk.png'))


main()

# Trial: re-dress ansimuz's Gothicvania Town NPCs (CC0, https://opengameart.org/content/gothicvania-town) as wuxia
# townsfolk, pixel by pixel. Every edit is whole-pixel at the original scale (no scaling, no smoothing):
#   hat-man -> 商人 (skullcap, long robe, brocade vest)    bearded -> 和尚 (bald, saffron robe, red kasaya, beads)
#   oldman  -> 漁翁 (斗笠 straw hat, fish basket, rod)       woman   -> 村婦 (black hair in a bun, indigo cotton)
# Usage:  python -P tools/trial_npcs.py <gothicvania-town PNG/sprites dir> [out dir = assets/trial] [--compare cur.png]
# --compare: cur.png is window.__galleryRaw([0, 24, 41, 14, 13]) from gallery.html (奕叡 and the current 漁夫, 魁梧武僧,
# 胖大嬸, 富商, each a 72x84 cell with the feet on row 76); writes shots/npc_trial.png and shots/npc_trial_walk.png.
# Writes <out>/<role>.png (default out: assets/sprites/folk) (row 0 idle, row 1 walk; every cell the source frame size plus PAD rows on top) and
# <out>/trial.json (cell size, frame counts).
import sys, os, glob, json
from PIL import Image

ARGS = [a for a in sys.argv[1:]]
CMP = None
if '--compare' in ARGS:
    k = ARGS.index('--compare'); CMP = ARGS[k + 1]; del ARGS[k:k + 2]
SRC = ARGS[0]
OUT = ARGS[1] if len(ARGS) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sprites', 'folk')
PAD = 6   # extra rows on top of each cell (the 斗笠 and the rod reach above the source frames)

# the pack's shared palette, by letter
P = {'b': '983e1d', 'W': 'ffd9b9', 'd': '421e2f', 'w': 'd1b59f', 'r': '7d2214', 'p': '572834', 's': 'e1924d', 'g': '8a7a71',
     'o': 'bc6c17', 'K': '130a1b', 'm': '810936', 'M': '5a1236', 'v': '373e1d', 'V': '4e5426'}
ALIAS = {'582935': 'p', '8a7970': 'g'}
REV = {v: k for k, v in P.items()}
REV.update(ALIAS)


def hx(c):
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


class Frame:
    """A frame as a grid of palette letters (None = transparent); new colours are stored as '#rrggbb'."""
    def __init__(self, im):
        im = im.convert('RGBA')
        self.w, self.h = im.width, im.height + PAD
        self.g = [[None] * self.w for _ in range(self.h)]
        for y in range(im.height):
            for x in range(im.width):
                p = im.getpixel((x, y))
                if p[3]:
                    self.g[y + PAD][x] = REV.get('%02x%02x%02x' % p[:3], '#%02x%02x%02x' % p[:3])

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
        for y in range(y0, y1 or self.h):
            if any(c in cols for c in self.g[y] if c):
                return y
        return None

    def span(self, y, cols=None):
        xs = [x for x in range(self.w) if self.g[y][x] is not None and (cols is None or self.g[y][x] in cols)]
        return (min(xs), max(xs)) if xs else None

    def ground(self):
        for y in range(self.h - 1, -1, -1):
            if any(self.g[y]):
                return y

    def stamp(self, ax, ay, art, pal):
        """Paint hand-drawn ASCII art with its top-left at (ax, ay): ' ' keeps, '.' erases, letters via pal."""
        for j, line in enumerate(art):
            for i, ch in enumerate(line):
                if ch == ' ':
                    continue
                self.set(ax + i, ay + j, None if ch == '.' else pal[ch])

    def image(self):
        im = Image.new('RGBA', (self.w, self.h))
        for y in range(self.h):
            for x in range(self.w):
                c = self.g[y][x]
                if c is not None:
                    im.putpixel((x, y), hx(c[1:] if c[0] == '#' else P[c]))
        return im


def frames(name):
    out = {}
    for anim in ('idle', 'walk'):
        fs = glob.glob(os.path.join(SRC, f'{name}-{anim}', '*.png'))
        fs.sort(key=lambda f: int(f.rsplit('-', 1)[1].split('.')[0]))
        out[anim] = [Frame(Image.open(f)) for f in fs]
    return out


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


# ---------------------------------------------------------------------------------------------------------- 商人
# hat-man: the wide hat comes off for a black 瓜皮帽 with a red knob; shirt, waistcoat and trousers become one long
# blue 右衽 robe (the cross collar a dark band from the white inner collar down to the wearer's right), tied with a
# red silk sash with a gold purse (荷包) at the hip; brown hair and beard go black.
MER = {'cap': '#2c2a3e', 'capH': '#4a4862', 'capD': '#1a1824', 'knob': '#c0302a',
       'slvL': '#8eaacb', 'slvM': '#6482a6', 'robeM': '#7290b4', 'robeD': '#56729a', 'robeX': '#3e5478',
       'vest': '#7c9abd', 'vestD': '#5e7ca2', 'vestX': '#56729a', 'trim': '#c8a040', 'jac': '#34405e', 'jacD': '#242e46', 'jacL': '#4c5a7c',
       'sash': '#a8342e', 'sashD': '#741e1e', 'sashL': '#d0604a', 'gold': '#e8c050', 'goldD': '#a07820', 'hair': '#2e2228', 'hairD': '#1c1418',
       'hairL': '#4a3834', 'collar': '#f2ead8', 'shin': '#2a2632', 'sock': '#d8d0c0', 'sockL': '#f2ecdc'}
CAP = [  # rows fr-5 .. fr-1, column 0 = fx-4 (fx: first skin pixel of the top face row)
    '      o   ',
    '   kkkkk  ',
    '  kHHkkkk ',
    ' kHkkkkkkk',
    ' DDDDDDDDD',
]


def merchant(F, anim, i):
    gy = F.ground()
    fr = F.first_row({'s'}, 0, gy - 25)
    fx = F.span(fr, {'s'})[0]
    # the hat: everything above the hairline row, and the brim's shadow at the end of the hairline row
    for x, y, c in list(F.rows(0, fr - 1)):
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
    waist = gy - 18

    def fn(x, y, c):
        if y <= fr + 5:                                   # head and neck
            if y <= fr + 4 or c in 'bdr':
                return {'b': MER['hairL'], 'r': MER['hair'], 'd': MER['hairD']}.get(c)
        if c in 'Wg' and y <= fr + 7 and 17 <= x <= 22 and y <= fr + 6:
            return MER['collar'] if c == 'W' else '#b8b0a0'
        if y >= gy - 6:                                   # shins, socks, shoes
            return {'W': MER['sockL'], 'g': MER['sock'], 'p': MER['shin'], 'd': MER['shin']}.get(c)
        if c in 'pd' and y >= waist:
            return MER['robeM'] if c == 'p' else MER['robeD']
        if c == 'W':
            return MER['slvL']
        if c == 'g':
            return MER['slvM'] if y < waist + 6 else MER['robeD']
        if c in 'br':
            if sum(1 for q in n4(F, x, y) if q == 's') >= 2:
                return None                               # finger shading on the hands
            return MER['vest'] if c == 'b' else MER['vestD']
        if c in 'pd':
            return MER['vestX']
        return None
    recolour(F, fn)
    # the robe skirt: from the waist to the hem fill across the legs; the trousers' light/dark split stays as folds
    hem = gy - 4 if anim == 'idle' else gy - 6
    robe = {MER['robeM'], MER['robeD']}
    top = None
    for y in range(waist, hem + 1):
        sp = F.span(y, robe | {MER['shin'], MER['sock'], MER['sockL']})
        if not sp:
            continue
        top = top if top is not None else y
        a, b = sp
        for x in range(a, b + 1):
            c = F.get(x, y)
            if c in (None, MER['shin'], MER['sock'], MER['sockL']):
                F.set(x, y, MER['robeD'])
    if top is not None:
        sp = F.span(hem, robe)
        if sp:
            for x in range(sp[0], sp[1] + 1):
                F.set(x, hem, MER['robeX'])
            F.set(sp[0] - 1, hem, MER['robeX']); F.set(sp[1] + 1, hem, MER['robeX'])
            if anim == 'idle':                            # the skirt flares a little above the hem
                for y in (hem - 2, hem - 1):
                    a, b = F.span(y, robe)
                    F.set(a - 1, y, MER['robeM']); F.set(b + 1, y, MER['robeD'])
    # a 馬褂-like short jacket over the robe: the torso and the upper sleeves (within reach of the shoulder) go dark navy;
    # the robe's longer sleeves show below it
    cl0 = F.span(fr + 6, {MER['collar']})
    sx0, sy0 = (cl0[0] - 2 if cl0 else fx - 2), fr + 7
    for x, y, c in list(F.rows(fr + 6, waist - 2)):
        if c in (MER['vest'], MER['vestD'], MER['vestX']):
            F.set(x, y, MER['jac'] if c == MER['vest'] else MER['jacD'])
        elif c in (MER['slvL'], MER['slvM']) and (x - sx0) ** 2 + (y - sy0) ** 2 <= 30:
            F.set(x, y, MER['jacL'] if c == MER['slvL'] else MER['jac'])
    # the 交領: a dark band from the inner collar down to the front edge
    cl = F.span(fr + 6, {MER['collar']})
    if cl:
        for k in range(1, 6):
            x, y = cl[1] + k - 1, fr + 6 + k
            if F.get(x, y) in (MER['jac'], MER['jacD']):
                F.set(x, y, MER['trim'])
    # the sash: two rows at the waist across the torso (not the arms or hands), a gold purse below at the front
    tor = {MER['vest'], MER['vestD'], MER['vestX'], MER['robeM'], MER['robeD'], MER['jac'], MER['jacD']}
    for y in (waist - 2, waist - 1):
        for x in range(F.w):
            if F.get(x, y) in tor:
                F.set(x, y, MER['sash'] if y == waist - 2 else MER['sashD'])
    sp = F.span(waist - 1, {MER['sash'], MER['sashD']})
    if sp:
        F.set(sp[0], waist - 2, MER['sashL'])
        px = sp[1] - 1
        for (dx, dy, c) in ((0, 0, 'gold'), (0, 1, 'gold'), (-1, 1, 'goldD'), (0, 2, 'goldD')):
            if F.get(px + dx, waist + dy) in tor:
                F.set(px + dx, waist + dy, MER[c])
    F.stamp(fx - 4, fr - 5, CAP, {'o': MER['knob'], 'k': MER['cap'], 'H': MER['capH'], 'D': MER['capD']})


# ---------------------------------------------------------------------------------------------------------- 和尚
# bearded: the ginger mop is shaved to a shaded bald dome with three 戒疤 (ordination scars) and the beard to a clean,
# heavy jowl; the shirt and the white apron become one grey 僧衣 under a patched red 袈裟 draped over his near (left)
# shoulder and wrapped diagonally across the belly to the far hip, with ochre seams; the trousers the robe's lower half
# to white leg wraps and grey cloth shoes; prayer beads round the neck.
MON = {'S': '#ffd9b9', 's': '#e1924d', 'o': '#c8743a', 'b': '#983e1d', 'm': '#a85a34', 'x': '#b8683a',
       'kas': '#a8342a', 'kasD': '#76201e', 'kasL': '#c8503e', 'seam': '#c8902e', 'seamD': '#8e5a22',
       'robe': '#b2aea6', 'robeM': '#8e8a84', 'robeD': '#66625e', 'low': '#8e8a84', 'lowD': '#66625e',
       'leg': '#e8e0d0', 'legD': '#b8b0a0', 'shoe': '#3a3640', 'shoeL': '#5a5662',
       'bead': '#4a2c18', 'beadL': '#b08050', 'gold': '#f0c850'}
BALD = [  # rows hy .. hy+6, column 0 = the leftmost pixel of row hy+4 (the back of the head)
    '...........',
    '....bssb...',
    '..bosmSmb..',
    '.boosSSsss.',
    '.bossmsss  ',
    '.b         ',
    '.b         ',
]
BEADS = [  # rows hy+10 .. hy+13, same columns: a mala hanging from the neck
    '   A      A',
    '    a    A ',
    '     A  a  ',
    '      aG   ',
]


def monk(F, anim, i):
    gy = F.ground()
    er = F.first_row({'p'})                               # the eyebrow row
    hy = er - 5
    ax = F.span(er - 1)[1] - 9                            # aligned on the forehead's front edge
    F.stamp(ax, hy, BALD, MON)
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
    # clean-shaven: the beard becomes a heavy jowl, shaded underneath; a short mouth line
    chin = max(y for y in range(er, er + 6) if F.span(y, {'b', 'r'}))
    for y in range(er + 2, chin + 1):
        sp = F.span(y)
        for x in range(sp[0], sp[1] + 1):
            c = F.get(x, y)
            if c in ('b', 'r'):
                low = y == chin or F.get(x, y + 1) in (None, 'd')
                F.set(x, y, MON['b'] if (low and (x == sp[0] or x == sp[1])) else MON['x'] if low else 's')
    mx = ax + 7
    if F.get(mx, er + 3) == 's':
        F.set(mx, er + 3, MON['m']); F.set(mx - 1, er + 3, MON['m'])
    neck = (ax + 5, chin + 1)

    def fn(x, y, c):
        if y <= chin:
            return None
        if y >= gy - 3 or (y > hy + 26 and c in 'pd'):   # shoes (the shirt never reaches below the belly)
            return {'d': MON['shoe'], 'p': MON['shoeL'], 'b': MON['leg'], 'r': MON['legD']}.get(c)
        if c in 'Wwg' or (c in 'pd' and y <= chin + 1):
            return {'W': 'R1', 'w': 'R2', 'g': 'R3', 'p': 'R3', 'd': 'R3'}[c]
        if c in 'pd':
            return MON['kas'] if c == 'p' else MON['kasD']
        if c in 'br':
            if sum(1 for q in n4(F, x, y) if q == 's') >= 2:
                return None
            return MON['low'] if c == 'b' else MON['lowD']
        return None
    recolour(F, fn)
    # the 袈裟's diagonal: belly pixels left of the line from the neck to the far hip are mantle, the rest grey robe
    rob = [(x, y) for x, y, c in F.rows(0, F.h, {'R1', 'R2', 'R3'})]
    if rob:
        hipy = max(y for x, y in rob)
        hipx = max(x for x, y in rob if y >= hipy - 3)
        nx, ny = neck
        for x, y in rob:
            c = F.get(x, y)
            lim = nx + (y - ny) * (hipx - nx) / max(1, hipy - ny)
            if x < lim:
                F.set(x, y, MON['kas'] if c == 'R1' else MON['kasD'] if c == 'R3' else MON['kas'])
            else:
                F.set(x, y, {'R1': MON['robe'], 'R2': MON['robeM'], 'R3': MON['robeD']}[c])
        for y in range(ny, hipy + 1):                     # the mantle's hem: an ochre edge along the diagonal
            x = int(nx + (y - ny) * (hipx - nx) / max(1, hipy - ny))
            if F.get(x, y) in (MON['kas'], MON['kasD']):
                F.set(x, y, MON['seam'])
    # patches (割截衣): ochre seams across the mantle, broken where the cloth folds
    for x, y, c in list(F.rows(chin + 3, gy - 12, {MON['kas']})):
        if (y - hy) % 6 == 0 and (x + y) % 7 != 0:
            F.set(x, y, MON['seamD'])
        elif (x - ax) % 5 == 0 and (y - hy) % 6 > 1:
            F.set(x, y, MON['seamD'])
    # the robe's lower half: fill between the legs down to the hem; below it white leg wraps
    hem = gy - 5
    low = {MON['low'], MON['lowD']}
    for y in range(gy - 12, gy - 2):
        sp = F.span(y, low)
        if not sp:
            continue
        for x in range(sp[0], sp[1] + 1):
            c = F.get(x, y)
            if y <= hem and c is None:
                F.set(x, y, MON['lowD'])
            elif y > hem and c in low:
                F.set(x, y, MON['leg'] if c == MON['low'] else MON['legD'])
    sp = F.span(hem, low)
    if sp:
        for x in range(sp[0], sp[1] + 1):
            F.set(x, hem, MON['lowD'])
    F.stamp(ax, chin + 1, BEADS, {'a': MON['bead'], 'A': MON['beadL'], 'G': MON['gold']})


# ---------------------------------------------------------------------------------------------------------- 村婦
# woman: the bonnet comes off for a smaller head, black hair in a high bun with a wooden pin, a soft profile; the dress
# becomes a 襦裙: a pale cross-collar (右衽) blouse, an indigo long skirt, a muted red sash tied at the back where the
# apron's bow was; the apron itself is folded into the skirt (no Western apron).
WOM = {'a': '#1a1622', 'o': '#3a3346', 'h': '#625a74', 'p': '#c8a060', 's': '#e1924d', 'S': '#ffd9b9',
       'r': '#b8683a', 'e': '#2a1a20',
       'top': '#a8bccf', 'topD': '#7c92ac', 'trim': '#34406a', 'trimL': '#f0e8d8',
       'sk': '#3e4a76', 'skD': '#2a3356', 'skL': '#4e5c8a', 'sash': '#b04a40', 'sashD': '#7e3030', 'shoe': '#4a2e34'}
HAIR_BUN = [  # rows t .. t+9 (t: the bonnet's top row), column 0 = x of the neck's right pixel - 5
    '.pahoa....',
    '..aooa....',
    '..aoohha..',
    '.aoooohha.',
    '.aooooooa.',
    '.aoooosSs.',
    '.aoorsses.',
    '..aosssss.',
    '..aaossr..',
    '....sss...',
]


def woman(F, anim, i):
    t = F.first_row(set(P))
    ax = F.span(t + 9, {'b'})[1] - 5                     # the neck (the bonnet's 'bb' under the chin)
    for x, y, c in list(F.rows(0, t + 10)):
        F.set(x, y, None)
    F.stamp(ax, t, HAIR_BUN, WOM)
    tie = F.first_row({'W'}, t + 10)
    back = F.span(tie - 1)[0]                             # the blouse's back edge just above the sash

    def fn(x, y, c):
        if c in 'mM':
            if y < tie:
                return WOM['top'] if c == 'm' else WOM['topD']
            return WOM['sk'] if c == 'm' else WOM['skD']
        if c in 'Wg':
            if x < back and y < tie + 7:                  # the bow at the back -> the sash's knot and tails
                return WOM['sash'] if c == 'W' else WOM['sashD']
            if y <= tie + 1:                              # the band round the waist
                return WOM['sash'] if c == 'W' else WOM['sashD']
            return WOM['skL'] if c == 'W' else WOM['skD']  # the apron folds into the skirt's front panel
        if c == 'b':
            return WOM['shoe']                            # cloth shoes peeping under the hem
        return None
    recolour(F, fn)
    # the 交領: a dark band from the neck running down to the wearer's right (the front), a pale inner collar above it
    nx = ax + 4
    for k in range(min(5, tie - (t + 10))):
        if F.get(nx + k, t + 10 + k) in (WOM['top'], WOM['topD']):
            F.set(nx + k, t + 10 + k, WOM['trim'])
            if F.get(nx + k - 1, t + 10 + k) in (WOM['top'], WOM['topD']) and k < 2:
                F.set(nx + k - 1, t + 10 + k, WOM['trimL'])


# ---------------------------------------------------------------------------------------------------------- 漁翁
# oldman: the floppy feathered hat comes off for a conical 斗笠; the sack on his back becomes a woven fish basket;
# the green waistcoat and the sleeves one indigo 短褐 jacket with a pale cross collar and a rope sash; the crimson trousers rolled-up brown ones over bare
# shins and straw sandals. His white beard and face stay as drawn.
FIS = {'L': '#f2dc9a', 'l': '#d8b464', 'r': '#b08a44', 'd': '#9a7436', 'D': '#5e4422',
       'jac': '#3e4c6c', 'jacL': '#5a6c90', 'slv': '#6576a0', 'slvD': '#46557a', 'slvL': '#8494b8',
       'sash': '#b07a3a', 'sashD': '#7a5024', 'trim': '#c8bca0',
       'bas': '#c8a468', 'basW': '#ac8a4e', 'basD': '#7e5e30', 'tro': '#7c6c58', 'troD': '#584a3c',
       'shin': '#e1924d', 'shinD': '#b86a34', 'shinX': '#8a4a24', 'san': '#c8a868', 'sanD': '#6a4e2a',
       'grey': '#8a7a71', 'white': '#ffd9b9', 'eye': '#2a1a24', 'rod': '#d8c080', 'rodD': '#9a8448'}
DOULI = [  # the 斗笠, 15 wide; its last row (the rim's shadow) sits on the brow row - 1
    '......lLl......',
    '....lLrLrld....',
    '..lLLrLLlrldd..',
    'lLLLrLLLllrdrdd',
    'dDDDDDDDDDDDDDd',
]
FRONT = {('idle', 6), ('idle', 7)}                        # frames where he turns his face to us


def fisher(F, anim, i):
    gy = F.ground()
    body = F.first_row({'v', 'V'})
    sy = F.first_row({'s'}, 0, body + 4)                  # the face's top skin row; sx its front pixel
    sx = F.span(sy, {'s'})[1]
    front = (anim, i) in FRONT
    x0, x1 = (sx - 4, sx + 1) if front else (sx - 4, sx)
    top = sy - 1                                          # the brow row
    for x, y, c in list(F.rows(0, body)):
        if c in 'mMobr' and not (x0 <= x <= x1 and y >= top):
            F.set(x, y, None)
    for x, y, c in list(F.rows(top, body, {'m', 'M'})):   # inside the face: the eyes go dark, the rest is grey hair
        side = [F.get(x - 1, y), F.get(x + 1, y)]
        F.set(x, y, FIS['eye'] if all(q in ('s', 'W', 'g', 'b') for q in side) else 'g')
    cx = sx - 2

    def fn(x, y, c):
        if y < body:
            return None
        if y >= gy - 2:
            return {'K': FIS['sanD'], 'g': FIS['san']}.get(c)
        if c in 'vV':
            return FIS['jac'] if c == 'v' else FIS['jacL']
        if c in 'mM':
            return FIS['tro'] if c == 'm' else FIS['troD']
        if c in 'obr':
            if y >= gy - 7:
                return {'o': FIS['shin'], 'b': FIS['shinD'], 'r': FIS['shinX']}[c]
            if sum(1 for q in n4(F, x, y) if q == 's') >= 2:
                return None
            return {'o': FIS['slvL'], 'b': FIS['slv'], 'r': FIS['slvD']}[c]
        if c == 'K':
            return FIS['sanD']
        return None
    recolour(F, fn)
    # the sack -> a basket woven in bands
    for x, y, c in list(F.rows(0, F.h, {'p', 'd'})):
        if c == 'd':
            F.set(x, y, FIS['basD'])
        else:
            F.set(x, y, FIS['basW'] if (y - sy) % 3 == 0 else FIS['bas'])
    # the rod, stuck in the basket's neck: a stair-stepped bamboo line, light above the basket
    bas = {FIS['bas'], FIS['basW']}
    ty = F.first_row(bas)
    sp = F.span(ty, bas | {FIS['basD']})
    rx = (sp[0] + sp[1]) // 2
    ground = max(y for x, y, c in F.rows(0, F.h, bas | {FIS['basD']})) >= gy - 1
    for k in range(14 if ground else 18):                 # on his back it leans behind him; on the ground, away
        x, y = (rx + 1 + k // 2, ty + 1 - k) if ground else (rx - k // 3, ty + 1 - k)
        if F.get(x, y) is None:
            F.set(x, y, FIS['rod'] if k % 3 else FIS['rodD'])
    # a rope sash: the jacket's lowest row; the 交領: a pale edge down the jacket front beside the beard
    jac = {FIS['jac'], FIS['jacL']}
    wy = max(y for x, y, c in F.rows(0, F.h, jac))
    for x, y, c in list(F.rows(wy - 1, wy + 1, jac)):
        F.set(x, y, FIS['sash'] if y == wy - 1 else FIS['sashD'])
    for y in range(body, body + 5):
        bx = F.span(y, {'W', 'g'})
        if bx and F.get(bx[0] - 1, y) in jac:
            F.set(bx[0] - 1, y, FIS['trim'])
    F.stamp(cx - 7, top - 5, DOULI, FIS)


ROLES = [('merchant', 'hat-man', merchant), ('monk', 'bearded', monk), ('woman', 'woman', woman), ('fisher', 'oldman', fisher)]


def main():
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    for role, src, fn in ROLES:
        fr = frames(src)
        for anim, fl in fr.items():
            for i, F in enumerate(fl):
                fn(F, anim, i)
        w, h = fr['idle'][0].w, fr['idle'][0].h
        n = max(len(fr['idle']), len(fr['walk']))
        sheet = Image.new('RGBA', (w * n, h * 2))
        for r, anim in enumerate(('idle', 'walk')):
            for i, F in enumerate(fr[anim]):
                sheet.paste(F.image(), (i * w, r * h))
        sheet.save(os.path.join(OUT, role + '.png'))
        # anchors for the game (js/folk.js): ax = the feet's middle and ay = the ground row of idle frame 0; cycle =
        # ground covered by one walk cycle (two steps: twice the widest gap between the feet), so feet never slide
        F0 = fr['idle'][0]; gy = F0.ground()
        xs = [x for x, y, c in F0.rows(gy - 1, gy + 1)]
        def feetgap(F):
            g = F.ground(); xs = sorted(set(x for x, y, c in F.rows(g - 2, g + 1)))
            runs = []
            for x in xs:
                if runs and x - runs[-1][1] <= 1: runs[-1][1] = x
                else: runs.append([x, x])
            return (sum(runs[-1]) - sum(runs[0])) / 2 if len(runs) > 1 else 0
        cyc = round(2 * max(feetgap(F) for F in fr['walk']))
        meta[role] = {'source': src, 'w': w, 'h': h, 'idle': len(fr['idle']), 'walk': len(fr['walk']),
                      'ax': (min(xs) + max(xs)) // 2, 'ay': gy, 'top': min(y for x, y, c in F0.rows(0, F0.h)), 'cycle': cyc}
    with open(os.path.join(OUT, 'trial.json'), 'w') as f:
        json.dump(meta, f, indent=1)
    print(meta)
    if CMP:
        compare(meta)


SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shots')
BG = (42, 50, 66, 255)
ORDER = [('fisher', '漁翁', '漁夫 #23'), ('monk', '和尚', '魁梧武僧 #40'), ('woman', '村婦', '胖大嬸 #13'), ('merchant', '商人', '富商 #12')]


def cell(meta, role, anim, i):
    m = meta[role]
    sh = Image.open(os.path.join(OUT, role + '.png'))
    r = 0 if anim == 'idle' else 1
    return sh.crop((i * m['w'], r * m['h'], i * m['w'] + m['w'], r * m['h'] + m['h']))


def feet_on(im, cw=72, ch=84, feet=76):
    # place a frame in a cw x ch cell: bottom pixel row on `feet`, bbox centred
    b = im.getbbox(); c = Image.new('RGBA', (cw, ch))
    c.alpha_composite(im, (cw // 2 - (b[0] + b[2]) // 2, feet - (b[3] - 1)))
    return c


def compare(meta):
    from PIL import ImageDraw, ImageFont
    font = ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 22); small = ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 16)
    Z, CW, CH = 5, 72, 84
    cur = Image.open(CMP).convert('RGBA')
    cells = [cur.crop((k * CW, 0, k * CW + CW, CH)) for k in range(5)]
    LW, TH = 150, 40
    W, H = LW + 5 * CW * Z, TH + 2 * (CH * Z + TH)
    out = Image.new('RGBA', (W, H), BG); d = ImageDraw.Draw(out)
    heads = [('奕叡（參照）', '')] + [(f'{zh}', '') for _, zh, _ in ORDER]
    for k, (t, _) in enumerate(heads):
        d.text((LW + k * CW * Z + 12, 8), t, font=font, fill=(240, 232, 210))
    SRCN = {'fisher': 'oldman', 'monk': 'bearded', 'woman': 'woman', 'merchant': 'hat-man'}
    rows = [('現在\n程式繪製', cells, ['奕叡'] + [o[2] for o in ORDER]),
            ('改製\nGothicvania\nTown', [cells[0]] + [feet_on(cell(meta, r, 'idle', 0)) for r, _, _ in ORDER],
             ['奕叡'] + [SRCN[r] + ' → ' + zh for r, zh, _ in ORDER])]
    for j, (lab, ims, subs) in enumerate(rows):
        y = TH + j * (CH * Z + TH)
        d.multiline_text((12, y + 40), lab, font=font, fill=(240, 232, 210), spacing=6)
        for k, im in enumerate(ims):
            x = LW + k * CW * Z
            g = Image.new('RGBA', (CW, CH), BG); g.alpha_composite(im)
            out.alpha_composite(g.resize((CW * Z, CH * Z), Image.NEAREST), (x, y))
            d.text((x + 12, y + CH * Z + 6), subs[k], font=small, fill=(160, 170, 190))
    out.save(os.path.join(SHOTS, 'npc_trial.png'))
    # every frame of the new ones: idle, then walk, one character per row
    Z = 4
    rows = []
    for role, zh, _ in ORDER:
        m = meta[role]
        rows.append((zh, [cell(meta, role, 'idle', i) for i in range(m['idle'])], [cell(meta, role, 'walk', i) for i in range(m['walk'])], m['w'], m['h']))
    gap = 3
    W = LW + max(len(a) + len(b) for _, a, b, _, _ in rows) * 40 * Z + 60 + 40
    H = TH + sum(h * Z + 30 for *_, h in rows)
    out = Image.new('RGBA', (W, H), BG); d = ImageDraw.Draw(out)
    d.text((LW, 8), 'idle（站立）', font=font, fill=(240, 232, 210))
    y = TH
    for zh, idle, walk, w, h in rows:
        d.text((12, y + h * Z // 2 - 12), zh, font=font, fill=(240, 232, 210))
        x = LW
        for k, im in enumerate(idle + [None] + walk):
            if im is None:
                if y == TH:
                    d.text((x + 40, 8), 'walk（走路）', font=font, fill=(240, 232, 210))
                d.line([(x + 18, y), (x + 18, y + h * Z)], fill=(90, 100, 120), width=2); x += 40; continue
            out.alpha_composite(im.resize((w * Z, h * Z), Image.NEAREST), (x, y)); x += w * Z + gap
        y += h * Z + 30
    out.save(os.path.join(SHOTS, 'npc_trial_walk.png'))


main()

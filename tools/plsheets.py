#!/usr/bin/env python3
"""Pack the PixelLab characters into the game's sheets.

Reads tools/pixellab/manifest.json (entries[<spec id>] = {character, anims{<spec anim>: <PixelLab animation>}}) and
tools/pixellab/spec.json (the anims per id, the specials, the passer-by aliases), downloads every character's ZIP from
PixelLab (cached in tools/pixellab/raw/, git-ignored; never committed) and writes

  assets/sprites/pl/<id>.png   one row per spec anim, every frame in one shared cell per character, facing east
  js/pldata.js                 per id: cell w/h, the feet anchor, a head box and eye, the height, per anim
                               {row, n, fps, loop, hit}; the skill -> special anim map; the passer-by aliases

Every frame of a character is put on one canvas (the v3 clips are 68x68 with a reference frame first, the template
clips 48x48: both centred on the same point), each clip's lowest row is moved onto the idle's ground row (a clip that
drifted up or down a pixel or two), and all frames are cut to the union of their opaque boxes, so the feet of every
anim sit on one line and the body keeps one x. hit: the frame of greatest reach (the right-most opaque column).

  python3 tools/plsheets.py                 fetch what is missing, pack everything
  python3 tools/plsheets.py --only yirui    pack one (or a few, comma separated)
  python3 tools/plsheets.py --refetch       download every ZIP again
"""
import argparse, io, json, os, re, sys, time, urllib.request, zipfile
from PIL import Image, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLDIR = os.path.join(ROOT, 'tools', 'pixellab')
URL = 'https://api.pixellab.ai/mcp/characters/{}/download'

# frames per second and looping, per spec anim (special_<n> and anything unknown: SPECIAL)
TIMING = {
    'idle': (8, True), 'run': (14, True), 'walk': (10, True), 'attack': (24, False), 'defend': (16, False),
    'hurt': (18, False), 'ko': (12, False), 'cast': (12, False), 'jump': (12, False), 'climb': (10, True),
}
SPECIAL = (13, False)


def fetch(cid, raw, refetch=False):
    path = os.path.join(raw, cid + '.zip')
    if os.path.exists(path) and not refetch:
        try:
            zipfile.ZipFile(path).close()
            return path
        except zipfile.BadZipFile:
            pass
    last = None
    for attempt in range(6):
        try:
            req = urllib.request.Request(URL.format(cid), headers={'User-Agent': 'plsheets/1.0'})
            with urllib.request.urlopen(req, timeout=240) as r:
                data = r.read()
            zipfile.ZipFile(io.BytesIO(data)).close()
            with open(path + '.part', 'wb') as f:
                f.write(data)
            os.replace(path + '.part', path)
            return path
        except Exception as e:  # timeouts, 5xx, a half-sent archive: wait and try again
            last = e
            print('  retry', cid[:8], attempt + 1, e, file=sys.stderr)
            time.sleep(4 + attempt * 6)
    raise RuntimeError('could not download %s: %s' % (cid, last))


def load_zip(path):
    z = zipfile.ZipFile(path)
    names = z.namelist()
    anims, east = {}, None
    for n in names:
        m = re.match(r'(?:.*/)?animations/([^/]+)/east/frame_(\d+)\.png$', n)
        if m:
            anims.setdefault(m.group(1), []).append((int(m.group(2)), n))
        elif re.match(r'(?:.*/)?rotations/east\.png$', n):
            east = n
    img = lambda n: Image.open(io.BytesIO(z.read(n))).convert('RGBA')
    return {k: [img(n) for _, n in sorted(v)] for k, v in anims.items()}, (img(east) if east else None)


def pad(im, size):
    if im.size == (size, size):
        return im
    c = Image.new('RGBA', (size, size))
    c.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
    return c


def same(a, b):
    return a.size == b.size and a.tobytes() == b.tobytes()


def bbox(im):
    return im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()


def body_reach(im, below):
    # the right-most column, above the knees (row < below), of the biggest blob of opaque pixels: the body and what it
    # holds (not a flying ball or spark, not a blade resting point down)
    W, H = im.size
    A = im.getchannel('A').load()
    seen, best = set(), (0, 0)
    for y in range(H):
        for x in range(W):
            if A[x, y] <= 8 or (x, y) in seen:
                continue
            stack, n, right = [(x, y)], 0, 0
            seen.add((x, y))
            while stack:
                cx, cy = stack.pop()
                n += 1
                if cy < below:
                    right = max(right, cx)
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in seen and A[nx, ny] > 8:
                        seen.add((nx, ny))
                        stack.append((nx, ny))
            best = max(best, (n, right))
    return best[1]


def shift(im, dx, dy):
    if not dx and not dy:
        return im
    c = Image.new('RGBA', im.size)
    c.paste(im, (dx, dy))
    return c


def pack(eid, entry, spec_anims, zips, out_dir):
    clips, east = zips[entry['character']]
    want = [a for a in spec_anims if a in entry['anims']] + [a for a in entry['anims'] if a not in spec_anims]
    size = max(max(f.width for f in clips[entry['anims'][a]]) for a in want)
    frames = {}
    for a in want:
        src = clips.get(entry['anims'][a])
        if not src:
            print('  ! %s: no clip %s for %s' % (eid, entry['anims'][a], a), file=sys.stderr)
            continue
        fr = [pad(f, size) for f in src]
        # the v3 clips (on a canvas bigger than the character's) start with the reference image, the east rotation
        # (sometimes re-quantised a little): not part of the motion
        if len(fr) > 1 and east is not None and (src[0].width > east.width or same(fr[0], pad(east, size))):
            fr = fr[1:]
        frames[a] = fr
    base = 'idle' if 'idle' in frames else next(iter(frames))
    ground = max(bbox(f)[3] for f in frames[base] if bbox(f))
    for a, fr in frames.items():   # each clip's lowest row onto the idle's ground row
        lo = max((bbox(f)[3] for f in fr if bbox(f)), default=ground)
        dy = ground - lo
        if a == 'jump':   # the field lifts the figure itself: every jump frame stands on the ground row
            frames[a] = [shift(f, 0, ground - bbox(f)[3]) if bbox(f) else f for f in fr]
        elif dy and abs(dy) <= 6:
            frames[a] = [shift(f, 0, dy) for f in fr]
    # the feet: the middle of the opaque pixels in the idle's lowest 12 rows; the head: the top rows of the idle
    f0 = frames[base][0]
    A = f0.getchannel('A').load()
    W, H = f0.size
    xs = [x for y in range(ground - 12, ground) for x in range(W) if A[x, y] > 8]   # the legs and the hem, not a scabbard tip
    feet = round(sorted(xs)[len(xs) // 2]) if xs else W // 2
    band = range(max(0, feet - 9), min(W, feet + 10))
    top = next(y for y in range(H) if any(A[x, y] > 8 for x in band))
    hx = [x for y in range(top, top + 11) for x in band if A[x, y] > 8]
    head = [min(hx), top, max(hx) - min(hx) + 1, 11]
    # union box of every frame
    boxes = [bbox(f) for fr in frames.values() for f in fr if bbox(f)]
    x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
    x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
    cw, ch = x1 - x0, y1 - y0
    sheet = Image.new('RGBA', (cw * max(len(f) for f in frames.values()), ch * len(frames)))
    meta = {'w': cw, 'h': ch, 'ax': feet - x0, 'ay': ground - y0, 'tall': ground - top,
            'head': [head[0] - x0, head[1] - y0, head[2], head[3]],
            'eye': [head[0] - x0 + round(head[2] * 0.72), head[1] - y0 + 6], 'anims': {}}
    for row, (a, fr) in enumerate(frames.items()):
        for i, f in enumerate(fr):
            sheet.paste(f.crop((x0, y0, x1, y1)), (i * cw, row * ch))
        fps, loop = TIMING.get(a, SPECIAL)
        d = {'row': row, 'n': len(fr), 'fps': fps, 'loop': loop}
        if a == 'attack' or a.startswith('special'):
            # the blow: the frame that reaches farthest from the pose it starts in (forward reach above the knees,
            # plus how much of the silhouette has moved), so a blade resting point down or a ball in the air don't count
            m0 = fr[0].getchannel('A').point(lambda v: 255 if v > 8 else 0)
            r0 = body_reach(fr[0], ground - 10)
            score = []
            for f in fr:
                m = f.getchannel('A').point(lambda v: 255 if v > 8 else 0)
                moved = sum(ImageChops.difference(m, m0).histogram()[1:])
                score.append(max(0, body_reach(f, ground - 10) - r0) * 12 + moved)
            d['hit'] = score.index(max(score))
        meta['anims'][a] = d
    sheet.save(os.path.join(out_dir, eid.replace(':', '_') + '.png'), optimize=True)
    return meta


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--raw', default=os.path.join(PLDIR, 'raw'))
    ap.add_argument('--only', default='')
    ap.add_argument('--refetch', action='store_true')
    ap.add_argument('--fetch-only', action='store_true')
    args = ap.parse_args()
    man = json.load(open(os.path.join(PLDIR, 'manifest.json'), encoding='utf-8'))['entries']
    spec = json.load(open(os.path.join(PLDIR, 'spec.json'), encoding='utf-8'))
    chars = {c['id']: c for c in spec['characters']}
    os.makedirs(args.raw, exist_ok=True)
    out_dir = os.path.join(ROOT, 'assets', 'sprites', 'pl')
    os.makedirs(out_dir, exist_ok=True)
    only = set(filter(None, args.only.split(',')))
    ids = [k for k in man if not only or k in only]
    zips = {}
    for k in ids:
        cid = man[k]['character']
        if cid not in zips:
            print('fetch', k, cid[:8])
            zips[cid] = fetch(cid, args.raw, args.refetch)
    if args.fetch_only:
        return
    zips = {cid: load_zip(p) for cid, p in zips.items()}
    data_path = os.path.join(ROOT, 'js', 'pldata.js')
    PL = {}
    if only and os.path.exists(data_path):  # keep the others' entries
        m = re.search(r'export const PL = (\{.*?\});\n', open(data_path, encoding='utf-8').read(), re.S)
        if m:
            PL = json.loads(m.group(1))
    for k in ids:
        c = chars.get(k, {})
        anims = c.get('anims') or list(man[k]['anims'])
        if c.get('reuse_sprite_of'):
            anims = ['idle', 'walk']
        PL[k] = pack(k, man[k], anims, zips, out_dir)
        print('packed', k, PL[k]['w'], 'x', PL[k]['h'], ' '.join('%s:%d' % (a, d['n']) for a, d in PL[k]['anims'].items()))
    PL = {k: PL[k] for k in man if k in PL}
    # which skill plays which special: by skill id, or by an ultimate's name (〔〕 stripped)
    SPEC = {}
    for c in spec['characters']:
        for s in c.get('specials', []):
            sid = s['skill_id'].strip()
            keys = ['ult:' + n.strip().strip('〔〕') for n in sid[4:].split(' / ')] if sid.startswith('ult ') else [sid]
            for key in keys:
                SPEC.setdefault(c['id'], {})[key] = s['anim']
    alias = spec['notes'].get('passer_aliases', {})
    with open(data_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Written by tools/plsheets.py from tools/pixellab/manifest.json: the PixelLab character sheets in\n'
                '// assets/sprites/pl/<id>.png (one row per anim, facing east). w, h: the cell; ax, ay: the feet (middle, ground\n'
                '// row + 1); tall: feet to crown; head: [x, y, w, h] of the head in the idle\'s first frame; eye: its eye pixel;\n'
                '// anims: {row, n, fps, loop, hit (attack / special: the frame of greatest reach)}.\n')
        f.write('export const PL = ' + json.dumps(PL, ensure_ascii=False, separators=(',', ':')) + ';\n')
        f.write('// skill id (or \'ult:\' + an ultimate\'s name) -> the special anim that character plays for it\n')
        f.write('export const PL_SPECIALS = ' + json.dumps(SPEC, ensure_ascii=False, separators=(',', ':')) + ';\n')
        f.write('// passers-by who wear a named townsperson\'s sheet\n')
        f.write('export const PL_ALIAS = ' + json.dumps(alias, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('wrote', len(PL), 'sheets')


if __name__ == '__main__':
    main()

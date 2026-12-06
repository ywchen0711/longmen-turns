"""Rebuild the subset fonts after changing any text in the game.
    python tools/fonts.py <folder with GenWanMin2TW-R.otf, GenWanMin2TW-SB.otf and LXGWWenKaiTC-Medium.ttf>
Fonts: 源雲明體 GenWanMin2 TW, https://github.com/ButTaiwan/genwan-font (release GenWanMin2TW-otf.zip), SIL OFL 1.1;
霞鶩文楷 TC (LXGW WenKai TC) Medium, https://github.com/lxgw/LxgwWenkaiTC (release v1.530), SIL OFL 1.1, for the
words painted on the scenery (plaques, banners, signs).
Needs fonttools and brotli (pip install fonttools brotli)."""
import glob, io, os, subprocess, sys
src = sys.argv[1]
chars = set()
for f in glob.glob('js/**/*.js', recursive=True) + glob.glob('*.html'):
    chars |= set(io.open(f, encoding='utf-8').read())
chars |= set(chr(c) for c in range(0x20, 0x7f)) | set('，。、；：？！「」『』（）《》〈〉…—・·～　０１２３４５６７８９')
chars = ''.join(sorted(c for c in chars if ord(c) >= 0x20))
io.open('chars.tmp', 'w', encoding='utf-8').write(chars)
for w in ('R', 'SB'):
    subprocess.check_call([sys.executable, '-m', 'fontTools.subset', os.path.join(src, f'GenWanMin2TW-{w}.otf'), '--text-file=chars.tmp',
                           '--flavor=woff2', '--layout-features=*', f'--output-file=assets/fonts/GenWanMin2TW-{w}.subset.woff2'])
subprocess.check_call([sys.executable, '-m', 'fontTools.subset', os.path.join(src, 'LXGWWenKaiTC-Medium.ttf'), '--text-file=chars.tmp',
                       '--flavor=woff2', '--layout-features=*', '--output-file=assets/fonts/LXGWWenKaiTC-M.subset.woff2'])
os.remove('chars.tmp')
print(len(chars), 'characters')

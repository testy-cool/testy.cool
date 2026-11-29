"""Build the small fonts of the status line gallery, with every glyph one terminal cell wide.

    uv run --no-project --with fonttools --with brotli python scripts/build-statusline-fonts.py

statuslines-{regular,bold}.woff2 are cuts of JetBrains Mono Nerd Font (OFL 1.1).
statuslines-symbols.woff2 has DejaVu glyphs scaled to one cell, and a drawn U+2442.
"""
import json, os, subprocess, sys
from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont

WEB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(WEB, 'public/fonts/statuslines')
def find(pattern):
    path = subprocess.run(['fc-match', '-f', '%{file}', pattern], capture_output=True, text=True).stdout
    return path
NERD = find('JetBrainsMono Nerd Font Mono:style=Regular')
BOLD = find('JetBrainsMono Nerd Font Mono:style=Bold')
DEJAVU = [find('DejaVu Sans Mono:style=Book'), find('DejaVu Sans:style=Book')]
for p, want in ((NERD, 'JetBrainsMonoNerdFontMono-Regular'), (BOLD, 'JetBrainsMonoNerdFontMono-Bold'), (DEJAVU[0], 'DejaVuSansMono.ttf'), (DEJAVU[1], 'DejaVuSans.ttf')):
    if want not in p: sys.exit(f'font not installed: {want} (got {p})')

data = json.load(open(os.path.join(WEB, 'data/statuslines.json')))
chars = set(map(chr, range(32, 127))) | {'❯'}
for look in data['looks']:
    chars |= {c for row in look['view']['rows'] for seg in row for c in seg[0]}
base = set(TTFont(NERD).getBestCmap())
own = {c for c in chars if ord(c) in base}
for src, name in ((NERD, 'regular'), (BOLD, 'bold')):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = []; o.hinting = False; o.name_IDs = ['*']
    f = subset.load_font(src, o); s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in own]); s.subset(f)
    subset.save_font(f, os.path.join(OUT, f'statuslines-{name}.woff2'), o)

sources = [TTFont(p) for p in DEJAVU]
glyphs, cmap, order = {}, {}, ['.notdef']
glyphs['.notdef'] = TTGlyphPen(None).glyph()
for c in sorted(chars - own):
    name = f'u{ord(c):04X}'; pen = TTGlyphPen(None)
    font = next((f for f in sources if ord(c) in f.getBestCmap()), None)
    if c == '⑂':  # a fork: a stem that parts in two
        for pts in ([(270, 0), (330, 0), (330, 330), (270, 330)], [(130, 270), (470, 270), (470, 330), (130, 330)], [(130, 330), (190, 330), (190, 620), (130, 620)], [(410, 330), (470, 330), (470, 620), (410, 620)]):
            pen.moveTo(pts[0]); [pen.lineTo(p) for p in pts[:0:-1]]; pen.closePath()
    elif font is None:
        sys.exit(f'no font has U+{ord(c):04X} {c}')
    else:
        gs = font.getGlyphSet(); g = gs[font.getBestCmap()[ord(c)]]; k = 1000 / font['head'].unitsPerEm
        braille = 0x2800 <= ord(c) <= 0x28FF
        rec = DecomposingRecordingPen(gs); g.draw(rec); bp = BoundsPen(gs); g.draw(bp)
        x0, y0, x1, y1 = bp.bounds or (0, 0, g.width, 0)
        if braille: sx = 600 / (g.width * k); s = min(1, sx); dx = 0
        else: s = min(1, 600 / max(1, (x1 - x0) * k)); dx = (600 - (x1 - x0) * k * s) / 2 - x0 * k * s
        mid = (y0 + y1) / 2 * k
        rec.replay(TransformPen(pen, (k * s, 0, 0, k * s, dx, 0 if braille else mid * (1 - s))))
    glyphs[name] = pen.glyph(); cmap[ord(c)] = name; order.append(name)
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({n: (600, getattr(glyphs[n], 'xMin', 0) or 0) for n in order}); fb.setupHorizontalHeader(ascent=1020, descent=-300)
fb.setupNameTable({'familyName': 'Status Lines Symbols', 'styleName': 'Regular', 'copyright': 'Glyphs from DejaVu fonts, scaled. See LICENSE.txt.'})
fb.setupOS2(sTypoAscender=1020, sTypoDescender=-300, usWinAscent=1020, usWinDescent=300); fb.setupPost()
fb.font.flavor = 'woff2'; fb.save(os.path.join(OUT, 'statuslines-symbols.woff2'))
print(len(own), 'own,', len(cmap), 'symbols')

#!/usr/bin/env python3
"""Builds the Juhar logo as clean vector SVG files (no raster, no live fonts).
Run (from the repo root):  python3 brand/build_logo.py brand
Needs fontTools (pip install fonttools) and the two brand fonts (Noto Serif Medium, DM Sans Regular)."""
import math, sys, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
FONTS = os.environ.get('JUHAR_FONTS', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'apps', 'mobile', 'assets', 'fonts'))

# ── palette ──
GOLD, GOLD_DK, GOLD_LT = '#D4A537', '#A87B1E', '#F2D57E'
MAROON, MAROON_DK, MAROON_LT = '#7A1020', '#4A0812', '#9B1B2E'
CREAM, CREAM_DK = '#FFF4DB', '#F1D9A6'

def text_path(font_file, text, size, tracking=0.0):
    """Outline of `text` as one SVG path, baseline at y=0, starting at x=0. Returns (d, width)."""
    font = TTFont(os.path.join(FONTS, font_file))
    cmap, gs, upm = font.getBestCmap(), font.getGlyphSet(), font['head'].unitsPerEm
    hmtx = font['hmtx']
    s = size / upm
    x, parts = 0.0, []
    for ch in text:
        if ch == ' ':
            x += hmtx[cmap[ord(' ')]][0] * s + tracking
            continue
        name = cmap[ord(ch)]
        pen = SVGPathPen(gs, ntos=lambda v: f'{v:.2f}')
        gs[name].draw(TransformPen(pen, (s, 0, 0, -s, x, 0)))
        parts.append(pen.getCommands())
        x += hmtx[name][0] * s + tracking
    return ' '.join(parts), x - tracking

def mirror(group, cx=200):
    return f'<g transform="translate({2*cx} 0) scale(-1 1)">{group}</g>'

def defs(uid):
    return f'''<defs>
  <linearGradient id="gold{uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{GOLD_LT}"/><stop offset=".5" stop-color="{GOLD}"/><stop offset="1" stop-color="{GOLD_DK}"/></linearGradient>
  <linearGradient id="maroon{uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{MAROON_LT}"/><stop offset="1" stop-color="{MAROON_DK}"/></linearGradient>
  <linearGradient id="goldH{uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#B8861F"/><stop offset=".5" stop-color="{GOLD_LT}"/><stop offset="1" stop-color="#B8861F"/></linearGradient>
  <linearGradient id="maroonH{uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{MAROON_DK}"/><stop offset=".5" stop-color="{MAROON_LT}"/><stop offset="1" stop-color="{MAROON_DK}"/></linearGradient>
  <linearGradient id="cream{uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{CREAM}"/><stop offset="1" stop-color="{CREAM_DK}"/></linearGradient>
</defs>'''

# ── emblem (viewBox 0 0 400 400) ──
def diamond(half, cx=200, cy=200):
    return f'{cx},{cy-half} {cx+half},{cy} {cx},{cy+half} {cx-half},{cy}'

def checker(uid):
    """Checkerboard turned 45 degrees so its squares follow the diamond's edges, clipped to the inner diamond."""
    n, side = 9, 232.0
    c = side / n
    cells = []
    for i in range(n):
        for j in range(n):
            if (i + j) % 2 == 0:
                cells.append(f'<rect x="{-side/2 + i*c:.2f}" y="{-side/2 + j*c:.2f}" width="{c+0.4:.2f}" height="{c+0.4:.2f}"/>')
    return f'''<clipPath id="ck{uid}"><polygon points="{diamond(150)}"/></clipPath>
<polygon points="{diamond(150)}" fill="{MAROON}"/>
<g clip-path="url(#ck{uid})"><g transform="translate(200 200) rotate(45)" fill="{MAROON_DK}">{''.join(cells)}</g></g>'''

def frame(uid, plate):
    pts = lambda h: diamond(h)
    tips = ''
    for (x, y) in [(200, 19), (200, 381), (19, 200), (381, 200)]:
        tips += f'<polygon points="{diamond(11, x, y)}" fill="url(#maroon{uid})" stroke="url(#gold{uid})" stroke-width="2.5" stroke-linejoin="round"/>'
        tips += f'<polygon points="{diamond(3.6, x, y)}" fill="{CREAM}"/>'
    return f'''<polygon points="{pts(192)}" fill="{plate}" stroke="url(#gold{uid})" stroke-width="6" stroke-linejoin="round"/>
<polygon points="{pts(172)}" fill="none" stroke="url(#gold{uid})" stroke-width="2.4" stroke-linejoin="round"/>
<polygon points="{pts(156)}" fill="none" stroke="url(#gold{uid})" stroke-width="3" stroke-linejoin="round"/>{tips}'''

def spire(uid, gold_body):
    """A curved temple tower (rekha deul): ribbed shaft, ribbed disc, pot and finial. Centred on x=104."""
    sh = f'url(#goldH{uid})' if gold_body else f'url(#maroonH{uid})'
    rib = MAROON_DK if gold_body else GOLD
    ribs = ''.join(f'<path d="M{104-w:.1f},{y} Q104,{y+5} {104+w:.1f},{y}" fill="none" stroke="{rib}" stroke-width="1.5" opacity=".55"/>' for y, w in [(150, 13), (170, 17), (190, 20), (210, 23), (230, 26)])
    return f'''<g stroke-linejoin="round" stroke-linecap="round">
<path d="M104,66 L104,86" stroke="{GOLD_DK}" stroke-width="2.4"/>
<path d="M104,66 L116,71 L104,76 Z" fill="url(#gold{uid})"/>
<path d="M97,98 C96,90 100,86 104,86 C108,86 112,90 111,98 Z" fill="url(#gold{uid})" stroke="{GOLD_DK}" stroke-width="1.2"/>
<ellipse cx="104" cy="102" rx="14" ry="5" fill="{sh}" stroke="{GOLD_DK}" stroke-width="1.4"/>
<ellipse cx="104" cy="110" rx="17" ry="5.5" fill="{sh}" stroke="{GOLD_DK}" stroke-width="1.4"/>
<path d="M92,114 C78,150 70,204 72,258 L136,258 C138,204 130,150 116,114 Z" fill="{sh}" stroke="{GOLD_DK}" stroke-width="1.8"/>
{ribs}
<path d="M104,116 V256 M93,124 C82,160 78,210 80,256 M115,124 C126,160 130,210 128,256" fill="none" stroke="{rib}" stroke-width="1.2" opacity=".45"/>
<rect x="66" y="256" width="76" height="13" rx="3" fill="{sh}" stroke="{GOLD_DK}" stroke-width="1.6"/>
</g>'''

def finger(uid, bx, by, length, width, angle):
    return (f'<rect x="{bx-width/2:.1f}" y="{by-length:.1f}" width="{width}" height="{length+10:.1f}" rx="{width/2}" '
            f'transform="rotate({angle} {bx} {by})" fill="url(#cream{uid})" stroke="url(#gold{uid})" stroke-width="2.4"/>')

def hand(uid):
    """The left hand of a namaste (the right one is its mirror): palm, four fingers, a thumb."""
    palm = f'<path d="M158,252 C158,232 172,206 200,206 L200,300 L192,300 C172,290 160,272 158,252 Z" fill="url(#cream{uid})" stroke="url(#gold{uid})" stroke-width="2.6"/>'
    fingers = ''.join(finger(uid, *args) for args in [(166, 246, 96, 12, -3.5), (175, 234, 110, 12.5, -2.5), (184, 222, 122, 13, -1.5), (193, 214, 130, 13.5, -0.5)])
    thumb = f'<ellipse cx="181" cy="258" rx="7.5" ry="23" transform="rotate(26 181 258)" fill="url(#cream{uid})" stroke="url(#gold{uid})" stroke-width="2.2"/>'
    return f'<g stroke-linejoin="round" stroke-linecap="round">{palm}{fingers}{thumb}</g>'

def cuff(uid):
    # a band that follows the lower-left edge of the diamond (the line y = x + 192), with a white ikat zigzag
    def pt(t, off):  # t along the edge from x=112, off across it
        x, y = 112 + t, 304 + t
        return (x + off * 0.7071, y - off * 0.7071)
    L = 62
    q = [pt(0, -24), pt(L, -24), pt(L, 24), pt(0, 24)]
    poly = ' '.join(f'{x:.1f},{y:.1f}' for x, y in q)
    zig = []
    steps = 9
    for k in range(steps + 1):
        t = L * k / steps
        zig.append(pt(t, -9 if k % 2 == 0 else 9))
    zpts = ' '.join(f'{x:.1f},{y:.1f}' for x, y in zig)
    beads = ''
    for k in range(7):
        x, y = pt(4 + k * 9, -19)
        x2, y2 = pt(4 + k * 9, 19)
        beads += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="1.5" fill="{CREAM}"/><circle cx="{x2:.1f}" cy="{y2:.1f}" r="1.5" fill="{CREAM}"/>'
    return f'''<g stroke-linejoin="round">
<polygon points="{poly}" fill="url(#maroon{uid})" stroke="url(#gold{uid})" stroke-width="3"/>
<polyline points="{zpts}" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linejoin="miter"/>{beads}
</g>'''

def temple():
    return f'''<g stroke-linejoin="round">
<path d="M200,300 C205,304 212,314 214,332 L186,332 C188,314 195,304 200,300 Z" fill="#F7F3F1" stroke="#CFC6C2" stroke-width="1.2"/>
<path d="M200,306 V332 M193,318 V332 M207,318 V332" stroke="#D9D0CC" stroke-width="1"/>
<rect x="180" y="332" width="40" height="10" rx="2" fill="#FFFFFF" stroke="#CFC6C2" stroke-width="1.2"/>
<rect x="182" y="332" width="36" height="3" fill="#C8202F"/>
<rect x="184" y="342" width="32" height="24" fill="#FFFFFF" stroke="#CFC6C2" stroke-width="1.2"/>
<path d="M193,366 V354 C193,348 207,348 207,354 V366 Z" fill="#B3182A"/>
<circle cx="200" cy="297" r="2.4" fill="#C8202F"/>
</g>'''

def centre(uid):
    return f'<path d="M200,86 V300" stroke="{GOLD}" stroke-width="2.6" stroke-linecap="round"/>'

def emblem(uid, plate, detail='full'):
    """detail: 'full' (spires, cuffs, temple) or 'simple' (frame, checker and hands only, for small sizes)."""
    out = [defs(uid), frame(uid, plate), checker(uid)]
    if detail == 'full':
        out += [spire(uid, True), mirror(spire(uid, False)), hand(uid), mirror(hand(uid)), centre(uid), cuff(uid), mirror(cuff(uid)), temple()]
    else:
        out += ['<g transform="translate(200 196) scale(1.22) translate(-200 -194)">' + hand(uid) + mirror(hand(uid)) + centre(uid) + '</g>']
    return '\n'.join(out)

# ── wordmark ──
def wordmark(color, vine_uid, width_target=560):
    d, w = text_path('NotoSerif-Medium.ttf', 'JUHAR', 150, tracking=8)
    scale = width_target / w
    return d, w, scale

def vine(uid, x0, x1, y):
    pts = []
    n = 60
    for i in range(n + 1):
        t = i / n
        x = x0 + (x1 - x0) * t
        pts.append((x, y + 16 * math.sin(t * 2 * math.pi * 1.35 + 0.4)))
    d = 'M' + ' L'.join(f'{x:.1f},{yy:.1f}' for x, yy in pts)
    def leaf(x, yy, ang, sz):
        return f'<path d="M0,0 C{sz*.35:.1f},{-sz*.55:.1f} {sz*.95:.1f},{-sz*.4:.1f} {sz:.1f},0 C{sz*.7:.1f},{sz*.4:.1f} {sz*.3:.1f},{sz*.45:.1f} 0,0 Z" transform="translate({x:.1f} {yy:.1f}) rotate({ang})" fill="url(#gold{uid})" stroke="{GOLD_DK}" stroke-width=".8"/>'
    leaves = leaf(x0 + 2, pts[0][1], -20, 30) + leaf(x1 - 2, pts[-1][1], 200, 30) + leaf(pts[30][0], pts[30][1], -40, 24) + leaf(pts[18][0], pts[18][1], 215, 20)
    return f'<path d="{d}" fill="none" stroke="url(#gold{uid})" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>{leaves}'

# ── assembled files ──
def full_logo(dark=False):
    uid = 'f' + ('d' if dark else 'l')
    word = '#F4E7CC' if dark else MAROON
    tag = '#CDBBA0' if dark else '#7A1020'
    plate = '#2B1015' if dark else '#FFF8E8'
    d, w, s = wordmark(word, uid)
    tw = 560
    tx = (640 - tw) / 2
    ty = 540
    tag_d, tag_w = text_path('DMSans-Regular.ttf', 'A TRADITION WORTH WEARING', 25, tracking=7.5)
    tgx = (640 - tag_w) / 2
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 680" role="img" aria-label="Juhar, a tradition worth wearing">
<title>Juhar: a tradition worth wearing</title>
<g transform="translate(110 14) scale(1.0)">{emblem(uid, plate)}</g>
<g transform="translate({tx:.1f} {ty}) scale({s:.4f})"><path d="{d}" fill="{word}"/></g>
<g transform="translate(0 0)">{vine(uid, 40, 600, 506)}</g>
<g transform="translate({tgx:.1f} 622)"><path d="{tag_d}" fill="{tag}"/></g>
</svg>'''

def emblem_only(dark=False, simple=False):
    uid = 'e' + ('d' if dark else 'l') + ('s' if simple else 'f')
    plate = '#2B1015' if dark else '#FFF8E8'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="Juhar emblem">
<title>Juhar emblem</title>
{emblem(uid, plate, 'simple' if simple else 'full')}
</svg>'''

def horizontal(dark=False):
    uid = 'h' + ('d' if dark else 'l')
    word = '#F4E7CC' if dark else MAROON
    plate = '#2B1015' if dark else '#FFF8E8'
    d, w, s = text_path('NotoSerif-Medium.ttf', 'JUHAR', 100, tracking=6) + (None,)
    d, w = text_path('NotoSerif-Medium.ttf', 'JUHAR', 100, tracking=6)
    tag_d, tag_w = text_path('DMSans-Regular.ttf', 'A TRADITION WORTH WEARING', 15.5, tracking=4.6)
    tagc = '#CDBBA0' if dark else MAROON
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 158" role="img" aria-label="Juhar, a tradition worth wearing">
<title>Juhar: a tradition worth wearing</title>
<g transform="translate(6 11) scale(.34)">{emblem(uid, plate, 'simple')}</g>
<g transform="translate(160 92)"><path d="{d}" fill="{word}"/></g>
<g transform="translate(160 142)"><path d="{tag_d}" fill="{tagc}"/></g>
</svg>'''

def app_icon(foreground_only=False):
    uid = 'i' + ('f' if foreground_only else 'b')
    em = f'<g transform="translate({1024*(1-0.66)/2:.1f} {1024*(1-0.66)/2:.1f}) scale({1024*0.66/400:.4f})">{emblem(uid, "#FFF4DB", "simple")}</g>'
    bg = '' if foreground_only else f'''<defs><radialGradient id="bgi" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#A21A2E"/><stop offset="1" stop-color="#5A0A16"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#bgi)"/>'''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" role="img" aria-label="Juhar app icon">{bg}{em}</svg>'

files = {
    'logo-full.svg': full_logo(False),
    'logo-full-dark.svg': full_logo(True),
    'emblem.svg': emblem_only(False, False),
    'emblem-dark.svg': emblem_only(True, False),
    'emblem-simple.svg': emblem_only(False, True),
    'emblem-simple-dark.svg': emblem_only(True, True),
    'logo-horizontal.svg': horizontal(False),
    'logo-horizontal-dark.svg': horizontal(True),
    'app-icon.svg': app_icon(False),
    'app-icon-foreground.svg': app_icon(True),
}
os.makedirs(OUT, exist_ok=True)
for name, svg in files.items():
    with open(os.path.join(OUT, name), 'w') as f:
        f.write(svg)
print('wrote', len(files), 'files to', OUT)

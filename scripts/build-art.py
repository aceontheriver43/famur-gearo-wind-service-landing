#!/usr/bin/env python3
"""
Składa rysunki techniczne turbiny FGearo 4.8 126 (rotor + gondola, wał główny z łożyskowaniem, przekładnia)
w jeden zoptymalizowany plik SVG dla sceny „Wewnątrz turbiny”.

Wejście (assets-source/art/, poza repozytorium): trzy rysunki dostarczone przez dział marketingu
  rotor-asset4.svg   – piasta, łopaty, obrys gondoli, wieża (układ współrzędnych 10647 × 9448)
  shaft-asset3.svg   – wał główny z łożyskowaniem i kołnierzem piasty
  gearbox-asset2.svg – przekładnia
Wyjście (public/assets/art/):
  fgearo-4-8-126.svg         – warstwy do animacji (ładowane leniwie przez scenę)
  fgearo-4-8-126-poster.svg  – statyczny plakat (lżejszy; hero, brak JS, ograniczony ruch)

Położenie i skala rysunków względem siebie pochodzą z okładki karty technicznej FGearo 4.8 126
(odczytane z wektorów okładki; patrz COVER poniżej), więc kompozycja jest taka, jak ułożył ją projektant.
Skrypt nie zmienia geometrii rysunków: łączy odcinki w polilinie, upraszcza je z tolerancją 0,1 jednostki
rysunku (niewidoczne nawet przy największym zbliżeniu) i zaokrągla współrzędne do 0,1.
"""
import re, sys, math, json, collections, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets-source' / 'art'
OUT = ROOT / 'public' / 'assets' / 'art'

# --- położenie rysunków w okładce karty (jednostki strony PDF 595,28 × 841,89 pt): skala i przesunięcie ---
COVER = {
    'rotor':   dict(s=0.09611, tx=-208.3, ty=-113.3),
    'shaft':   dict(s=0.09520, tx=360.0,  ty=204.2),
    'gearbox': dict(s=0.09563, tx=437.6,  ty=232.6),
}


def rel(part):
    """Transformacja rysunku → układ rotora (jednostki Asset 4)."""
    r, p = COVER['rotor'], COVER[part]
    k = p['s'] / r['s']
    return k, (p['tx'] - r['tx']) / r['s'], (p['ty'] - r['ty']) / r['s']


# ------------------------------------------------------------------ parser ścieżek
TOK = re.compile(r'([MmLlHhVvCcSsZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)')


def parse_d(d):
    t = [(m.group(1) or float(m.group(2))) for m in TOK.finditer(d)]
    i = 0; cmd = None; x = y = sx = sy = 0.0; lc = None; subs = []; cur = None

    def num(n):
        nonlocal i
        v = t[i:i + n]; i += n; return v
    while i < len(t):
        if isinstance(t[i], str): cmd = t[i]; i += 1
        c = cmd
        if c in 'Zz':
            if cur is not None: cur['closed'] = True
            x, y = sx, sy; lc = None; continue
        rl = c.islower(); C = c.upper()
        if C == 'M':
            a, b = num(2); x, y = (x + a, y + b) if rl else (a, b); sx, sy = x, y
            cur = {'segs': [('M', (x, y))], 'closed': False}; subs.append(cur); cmd = 'l' if rl else 'L'; lc = None
        elif C in 'LHV':
            if C == 'L': a, b = num(2); x, y = (x + a, y + b) if rl else (a, b)
            elif C == 'H': (a,) = num(1); x = x + a if rl else a
            else: (a,) = num(1); y = y + a if rl else a
            cur['segs'].append(('L', (x, y))); lc = None
        elif C == 'C':
            a = num(6)
            if rl: a = [a[0] + x, a[1] + y, a[2] + x, a[3] + y, a[4] + x, a[5] + y]
            cur['segs'].append(('C', tuple(a))); lc = (a[2], a[3]); x, y = a[4], a[5]
        elif C == 'S':
            a = num(4)
            if rl: a = [a[0] + x, a[1] + y, a[2] + x, a[3] + y]
            x1, y1 = (2 * x - lc[0], 2 * y - lc[1]) if lc else (x, y)
            cur['segs'].append(('C', (x1, y1, a[0], a[1], a[2], a[3]))); lc = (a[0], a[1]); x, y = a[2], a[3]
        else:
            raise ValueError(c)
    return subs


def seg_points(sub):
    out = []
    for s in sub['segs']:
        if s[0] in 'ML': out.append(s[1])
        else: out += [s[1][0:2], s[1][2:4], s[1][4:6]]
    return out


def bbox_of(subs):
    pts = [p for s in subs for p in seg_points(s)]
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


# ------------------------------------------------------------------ formatowanie
def f1(v):
    s = f'{v:.1f}'
    if s.endswith('.0'): s = s[:-2]
    if s.startswith('0.'): s = s[1:]
    elif s.startswith('-0.'): s = '-' + s[2:]
    return '0' if s in ('', '-0') else s


def join_nums(vals):
    out = ''
    for v in vals:
        s = f1(v)
        out += s if (not out or s[0] == '-') else ' ' + s
    return out


def emit_poly(pts):
    """Polilinia → 'M x y l dx dy …' (przyrosty liczone z zaokrąglonych wartości bezwzględnych: bez dryfu)."""
    q = [(round(p[0], 1), round(p[1], 1)) for p in pts]
    d = 'M' + join_nums(q[0])
    deltas = []
    for a, b in zip(q, q[1:]):
        dx, dy = round(b[0] - a[0], 1), round(b[1] - a[1], 1)
        if dx == 0 and dy == 0: continue
        deltas += [dx, dy]
    return d + ('l' + join_nums(deltas) if deltas else '')


def emit_sub(sub):
    """Podścieżka z krzywymi → 'M … C …' w postaci bezwzględnej."""
    d = ''
    for s in sub['segs']:
        if s[0] == 'M': d += 'M' + join_nums(s[1])
        elif s[0] == 'L': d += 'L' + join_nums(s[1])
        else: d += 'C' + join_nums(s[1])
    return d + ('Z' if sub['closed'] else '')


# ------------------------------------------------------------------ łączenie i upraszczanie polilinii
def rdp(pts, eps):
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]; bx, by = pts[b]
        dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy)
        md = -1; mi = -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs((px - ax) * dy - (py - ay) * dx) / L if L > 1e-9 else math.hypot(px - ax, py - ay)
            if d > md: md = d; mi = i
        if md > eps:
            keep[mi] = True; stack += [(a, mi), (mi, b)]
    return [p for p, k in zip(pts, keep) if k]


def chain(polys, tol=0.06):
    key = lambda p: (round(p[0] / tol), round(p[1] / tol))
    ends = collections.defaultdict(list)
    for i, p in enumerate(polys):
        ends[key(p[0])].append((i, 0)); ends[key(p[-1])].append((i, 1))
    used = [False] * len(polys); out = []
    for i in range(len(polys)):
        if used[i]: continue
        used[i] = True; cur = list(polys[i])
        for side in (1, 0):
            while True:
                tip = cur[-1] if side == 1 else cur[0]
                nxt = None
                for j, e in ends[key(tip)]:
                    if not used[j]: nxt = (j, e); break
                if not nxt: break
                j, e = nxt; used[j] = True; q = polys[j]
                # dołącz tak, by punkt wspólny nie powtarzał się
                if side == 1: cur += (q[1:] if e == 0 else q[::-1][1:])
                else: cur = (q[::-1][:-1] + cur) if e == 1 else (q[:-1] + cur)
        out.append(cur)
    return out


# ------------------------------------------------------------------ wczytanie elementów
def elements(svg_text):
    body = svg_text[svg_text.index('<g id="Layer_3"'):]
    out = []
    for m in re.finditer(r'<(path|line|polyline|ellipse)\b([^>]*)/>', body):
        tag, attrs = m.group(1), m.group(2)
        cls = (re.search(r'class="([^"]*)"', attrs) or [None, ''])[1]
        out.append((tag, attrs, cls))
    return out


def attr(attrs, name):
    m = re.search(r'\b' + name + r'="([^"]*)"', attrs)
    return m.group(1) if m else None


def element_subs(tag, attrs):
    """Zwraca podścieżki elementu (ellipse nie jest konwertowana – obsługiwana osobno)."""
    if tag == 'path': return parse_d(attr(attrs, 'd'))
    if tag == 'line':
        a = [float(attr(attrs, k)) for k in ('x1', 'y1', 'x2', 'y2')]
        return [{'segs': [('M', (a[0], a[1])), ('L', (a[2], a[3]))], 'closed': False}]
    if tag == 'polyline':
        v = [float(x) for x in re.findall(r'-?[\d.]+', attr(attrs, 'points'))]
        pts = list(zip(v[0::2], v[1::2]))
        return [{'segs': [('M', pts[0])] + [('L', p) for p in pts[1:]], 'closed': False}]
    raise ValueError(tag)


# ------------------------------------------------------------------ przekładnia (Asset 2)
def build_gearbox(eps=0.1, min_diag=0.0):
    els = elements((SRC / 'gearbox-asset2.svg').read_text(encoding='utf8'))
    solid, dashed, occ = [], [], None
    for tag, attrs, cls in els:
        subs = element_subs(tag, attrs)
        if 'cls-3' in cls:
            occ = ''.join(emit_sub(s) for s in subs); continue
        (dashed if 'cls-1' in cls else solid).extend(subs)  # w pliku przekładni .cls-1 ma stroke-dasharray

    def process(subs):
        polys = [[p for p in seg_points(s)] for s in subs if all(x[0] in 'ML' for x in s['segs'])]
        curved = [s for s in subs if any(x[0] == 'C' for x in s['segs'])]
        merged = chain([p for p in polys if len(p) >= 2])
        ds = []
        for p in merged:
            if min_diag:
                xs = [q[0] for q in p]; ys = [q[1] for q in p]
                if math.hypot(max(xs) - min(xs), max(ys) - min(ys)) < min_diag: continue
            closed = len(p) > 3 and math.hypot(p[0][0] - p[-1][0], p[0][1] - p[-1][1]) < 0.06
            q = rdp(p, eps)
            if len(q) >= 2 and not (len(q) == 2 and math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) < 0.15):
                ds.append(emit_poly(q))
        if min_diag:
            curved = [c for c in curved if math.hypot(*[(lambda b: (b[2] - b[0], b[3] - b[1]))(bbox_of([c]))][0]) >= min_diag]
        ds += [emit_sub(s) for s in curved]
        return ''.join(ds), len(merged), len(curved)
    ln, n1, c1 = process(solid)
    hd, n2, c2 = process(dashed)
    return {'occ': occ, 'ln': ln, 'hid': hd, 'stats': (n1, c1, n2, c2)}


# ------------------------------------------------------------------ rotor i gondola (Asset 4)
ROTOR_GROUPS = {
    'tower': [0, 1], 'nacelle': [3], 'blades': [4, 18, 19],
    'blade_l': [13, 14], 'blade_t': [20, 21], 'blade_b': [2],
    'hub': [5, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17],
}


def build_rotor():
    els = elements((SRC / 'rotor-asset4.svg').read_text(encoding='utf8'))
    groups = {}
    for g, idxs in ROTOR_GROUPS.items():
        d = ''
        for i in idxs:
            tag, attrs, _ = els[i]
            d += ''.join(emit_sub(s) for s in element_subs(tag, attrs))
        groups[g] = d
    return groups


# ------------------------------------------------------------------ wał główny (Asset 3)
def build_shaft():
    els = elements((SRC / 'shaft-asset3.svg').read_text(encoding='utf8'))
    occ = None; body = []; bolts = []; hidden = []
    for tag, attrs, cls in els:
        if 'cls-3' in cls and tag == 'path':
            occ = ''.join(emit_sub(s) for s in element_subs(tag, attrs)); continue
        if tag == 'ellipse':
            cx, cy, rx, ry = [float(attr(attrs, k)) for k in ('cx', 'cy', 'rx', 'ry')]
            tr = attr(attrs, 'transform') or ''
            if tr:   # elipsy z obrotem to łby śrub kołnierza
                bolts.append({'kind': 'ellipse', 'cx': cx, 'cy': cy, 'rx': rx, 'ry': ry, 'tr': tr, 'c': (cx, cy)})
            else:    # elipsy bez obrotu to otwory w stopach łożysk: część korpusu
                d = ellipse_path(cx, cy, rx, ry, '')
                body.append({'kind': 'path', 'subs': parse_d(d), 'bbox': (cx - rx, cy - ry, cx + rx, cy + ry), 'dashed': False,
                             'c': (cx, cy), 'diag': 99})
            continue
        subs = element_subs(tag, attrs)
        x0, y0, x1, y1 = bbox_of(subs)
        item = {'kind': 'path', 'subs': subs, 'bbox': (x0, y0, x1, y1), 'dashed': 'cls-2' in cls,
                'c': ((x0 + x1) / 2, (y0 + y1) / 2), 'diag': math.hypot(x1 - x0, y1 - y0)}
        if 'cls-2' in cls: hidden.append(item)
        else: body.append(item)
    return occ, body, bolts, hidden


def ellipse_path(cx, cy, rx, ry, tr):
    """Elipsa z transformacją 'translate(a b) rotate(r)' → ścieżka (4 krzywe Béziera) w układzie rysunku."""
    m = re.search(r'translate\(([-\d. ]+)\)\s*rotate\(([-\d.]+)\)', tr)
    tx, ty = (float(v) for v in m.group(1).split()) if m else (0, 0)
    ang = math.radians(float(m.group(2))) if m else 0
    k = 0.5522847498
    P = [(rx, 0), (rx, k * ry), (k * rx, ry), (0, ry), (-k * rx, ry), (-rx, k * ry), (-rx, 0), (-rx, -k * ry), (-k * rx, -ry), (0, -ry), (k * rx, -ry), (rx, -k * ry), (rx, 0)]
    ca, sa = math.cos(ang), math.sin(ang)
    T = lambda p: (cx * ca - cy * sa + tx + 0 * p[0] + (p[0] * ca - p[1] * sa), cx * sa + cy * ca + ty + (p[0] * sa + p[1] * ca))
    # transform="translate rotate" działa na punkty (cx+px, cy+py): rotate wokół początku, potem translate
    def T2(p):
        X, Y = cx + p[0], cy + p[1]
        return (X * ca - Y * sa + tx, X * sa + Y * ca + ty)
    pts = [T2(p) for p in P]
    d = 'M' + join_nums(pts[0])
    for i in range(1, 13, 3): d += 'C' + join_nums([c for p in pts[i:i + 3] for c in p])
    return d + 'Z'


STYLE_STANDALONE = (
    '.ln,.hid{fill:none;stroke:#52c3f1;stroke-width:1.1;vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-linejoin:round}'
    '.hid{stroke-dasharray:6 3 2 3;stroke-opacity:.75}.occ{fill:#00324a;stroke:none}'
)


def tf(part):
    k, tx, ty = rel(part)
    return f'matrix({k:.5f} 0 0 {k:.5f} {tx:.1f} {ty:.1f})'


def shaft_parts():
    occ3, body3, bolts3, hid3 = build_shaft()
    small = [i for i in body3 if 3 < i['diag'] < 45]
    body = [i for i in body3 if not (3 < i['diag'] < 45)]
    sub_d = lambda items: ''.join(emit_sub(s) for it in items for s in it['subs'])
    bolts_d = ''.join(ellipse_path(b['cx'], b['cy'], b['rx'], b['ry'], b['tr']) for b in bolts3) + sub_d(small)
    return {'occ': occ3, 'ln': sub_d(body), 'hid': sub_d(hid3), 'bolts': bolts_d, 'n_bolts': len(bolts3)}


def master_svg(gb, rotor, sh):
    P = lambda cls, d: f'<path class="{cls}" d="{d}"/>' if d else ''
    W, H = 10647, 9448
    fade = lambda i, x1, y1, x2, y2: (f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">'
                                      '<stop offset="0" stop-color="#52c3f1" stop-opacity="0"/><stop offset="1" stop-color="#52c3f1"/></linearGradient>')
    grad = lambda i, x2, y2, stops: (f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="{x2}" y2="{y2}">'
                                     + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + '</linearGradient>')
    defs = ('<defs>' + fade('fg-fl', 0, 0, 1900, 0) + fade('fg-ft', 0, 0, 0, 1800) + fade('fg-fb', 0, 9448, 0, 8300)
            + '<linearGradient id="fg-fw" gradientUnits="userSpaceOnUse" x1="0" y1="7300" x2="0" y2="8650"><stop offset="0" stop-color="#52c3f1"/><stop offset="1" stop-color="#52c3f1" stop-opacity="0"/></linearGradient></defs>')
    PF = lambda g, d: f'<path class="ln" style="stroke:url(#{g})" d="{d}"/>'
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" data-art="fgearo-4-8-126">', defs,
        f'<g data-part="tower">{PF("fg-fw", rotor["tower"])}</g>',
        f'<g data-part="blades">{P("ln", rotor["blades"])}{PF("fg-fl", rotor["blade_l"])}{PF("fg-ft", rotor["blade_t"])}{PF("fg-fb", rotor["blade_b"])}</g>',
        f'<g data-part="shaft"><g transform="{tf("shaft")}">{P("occ", sh["occ"])}{P("ln", sh["ln"])}{P("hid", sh["hid"])}</g></g>',
        f'<g data-part="bolts"><g transform="{tf("shaft")}">{P("ln", sh["bolts"])}</g></g>',
        f'<g data-part="gearbox"><g transform="{tf("gearbox")}">{P("occ", gb["occ"])}{P("ln", gb["ln"])}{P("hid", gb["hid"])}</g></g>',
        f'<g data-part="nacelle">{P("occ", rotor["nacelle"])}{P("ln", rotor["nacelle"])}</g>',
        f'<g data-part="hub">{P("ln", rotor["hub"])}</g>',
        '</svg>']
    return '\n'.join(parts)


def poster_svg(gb, sh):
    P = lambda cls, d: f'<path class="{cls}" d="{d}"/>' if d else ''
    # ramka: złożenie wału i przekładni w układzie rotora
    def box(part, w, h):
        k, tx, ty = rel(part); return (tx, ty, tx + w * k, ty + h * k)
    a, b = box('shaft', 1491.84, 1135.76), box('gearbox', 2111.37, 2074.26)
    x0, y0, x1, y1 = min(a[0], b[0]) - 40, min(a[1], b[1]) - 40, max(a[2], b[2]) + 40, max(a[3], b[3]) + 40
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.0f} {y0:.0f} {x1 - x0:.0f} {y1 - y0:.0f}" role="img">'
            f'<style>{STYLE_STANDALONE}</style>'
            f'<g transform="{tf("shaft")}">{P("occ", sh["occ"])}{P("ln", sh["ln"])}{P("hid", sh["hid"])}{P("ln", sh["bolts"])}</g>'
            f'<g transform="{tf("gearbox")}">{P("occ", gb["occ"])}{P("ln", gb["ln"])}{P("hid", gb["hid"])}</g></svg>'), (x0, y0, x1, y1)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    gb = build_gearbox(0.25, 3.0)
    rotor = build_rotor()
    sh = shaft_parts()
    print('przekładnia: ciągłe', len(gb['ln']) // 1024, 'KB, przerywane', len(gb['hid']) // 1024, 'KB, sylweta', len(gb['occ']) // 1024, 'KB; wał: śrub', sh['n_bolts'])
    (OUT / 'fgearo-4-8-126.svg').write_text(master_svg(gb, rotor, sh), encoding='utf8')
    gbp = build_gearbox(0.4, 7.0)
    ptxt, box = poster_svg(gbp, sh)
    (OUT / 'fgearo-4-8-126-drivetrain.svg').write_text(ptxt, encoding='utf8')
    json.dump({'posterViewBox': [round(v) for v in box]}, open(OUT / 'fgearo-4-8-126.meta.json', 'w'))
    for f in sorted(OUT.glob('fgearo-4-8-126*')):
        print(f.name, f.stat().st_size // 1024, 'KB')

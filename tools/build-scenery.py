#!/usr/bin/env python3
"""Estrae scenografia e caselle della plancia dai fogli vettoriali dell'Hexagon Pack di Kenney (CC0).

Ogni foglio contiene tutti i disegni in un solo gruppo: un oggetto è l'insieme dei
tracciati che cadono nel suo riquadro. Scrive un SVG per oggetto in
assets/kenney/hexagon-pack/ e i data URL con le dimensioni in assets/kenney/scenery.json,
incorporato in mock/plancia.html (costante SCENERY).

Le 4 caselle degli smalti sono i terreni Mars, Grass, Sand e Stone portati sulle tinte
desaturate del gioco: il blu non esiste nel pacchetto, sono le onde di Sand ricolorate.

Uso: python3 tools/build-scenery.py cartella/Vector
     (la cartella con hexagonVector_objects.svg e hexagonVector_tiles.svg)
Pacchetto: https://opengameart.org/content/hexagon-pack-310x
Serve Inkscape, usato solo per misurare i tracciati.
"""
import base64
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KENNEY = os.path.join(ROOT, 'assets', 'kenney')
OUT = os.path.join(KENNEY, 'hexagon-pack')
BOARD = os.path.join(ROOT, 'mock', 'plancia.html')

# nome -> riquadro (x0, y0, x1, y1) nel foglio
OBJECTS = {
    'rock1': (131, 318, 175, 376), 'rock2': (188, 316, 232, 384), 'rock3': (246, 316, 301, 383),
    'rock4': (1424, 364, 1484, 427), 'stone1': (124, 454, 160, 485), 'stone2': (124, 500, 159, 537),
    'tent2': (234, 398, 275, 444), 'round1': (490, 388, 513, 438), 'round2': (460, 397, 478, 433),
    'pine1': (529, 395, 558, 439), 'pine2': (570, 401, 594, 437), 'ruin': (893, 368, 939, 424),
    'tower': (832, 586, 884, 675), 'castle': (1184, 468, 1288, 592), 'fire': (254, 572, 279, 612),
    'logs': (398, 762, 438, 797), 'hay': (615, 403, 651, 438), 'walls': (752, 586, 806, 643),
}


def blue_to_crimson(svg):
    def conv(m):
        r, g, b = (int(x, 16) for x in m.groups())
        return '#%02X%02X%02X' % (round(b * .8), r, r) if b > r + 20 else m.group(0)
    return re.sub(r'#([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})', conv, svg)


# smalto -> (riquadro nel foglio dei terreni, tinta della casella, contrasto della trama)
TILES = {
    'rosso': ((519.5, 449.5, 640.5, 590.5), '#B4706A', 1.5),      # Mars
    'verde': ((519.5, -0.5, 640.5, 140.5), '#72957A', 1.8),       # Grass
    'azzurro': ((519.5, 299.5, 640.5, 440.5), '#6A88A6', 2.2),    # Sand: le dune diventano onde
    'nero': ((519.5, 599.5, 640.5, 740.5), '#4E5055', 1.8),       # Stone
}


def rgb(h):
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def retint(svg, base, target, contrast):
    """Porta la tinta base del terreno su target e conserva la trama come chiaro/scuro."""
    lum = lambda h: sum(c * k for c, k in zip(rgb(h), (.299, .587, .114)))

    def conv(m):
        f = 1 + (lum(m.group(0)) / lum(base) - 1) * contrast
        return '#' + ''.join('%02X' % max(0, min(255, round(c * f))) for c in rgb(target))
    return re.sub(r'#[0-9A-Fa-f]{6}', conv, svg)


def data_url(path, mime):
    return f'data:{mime};base64,' + base64.b64encode(open(path, 'rb').read()).decode('ascii')


class Sheet:
    """Foglio vettoriale: tracciati con il loro riquadro."""

    def __init__(self, path):
        head, body = open(path, encoding='utf-8').read().split('</defs>', 1)
        self.paths = re.findall(r'<path\b[^>]*/>', body)
        self.gradients = {re.search(r'id="([^"]+)"', g).group(1): g
                          for g in re.findall(r'<(?:linear|radial)Gradient.*?</(?:linear|radial)Gradient>', head, re.S)}
        q = subprocess.run(['inkscape', '--query-all', path], capture_output=True, text=True, check=True).stdout
        self.boxes = [tuple(map(float, l.split(',')[1:])) for l in q.splitlines() if l.startswith('path')]
        if len(self.boxes) != len(self.paths):
            raise SystemExit(f'{path}: {len(self.paths)} tracciati, {len(self.boxes)} misure')

    def extract(self, name, area):
        x0, y0, x1, y1 = area
        own = [(p, b) for p, b in zip(self.paths, self.boxes)
               if b[0] >= x0 and b[1] >= y0 and b[0] + b[2] <= x1 and b[1] + b[3] <= y1]
        if not own:
            raise SystemExit(f'{name}: nessun tracciato nel riquadro')
        left, top = min(b[0] for _, b in own), min(b[1] for _, b in own)
        w, h = max(b[0] + b[2] for _, b in own) - left, max(b[1] + b[3] for _, b in own) - top
        # nel foglio le ombre perdono la trasparenza: il nero pieno torna ombra
        art = ''.join(p.replace('fill="#000000"', 'fill="#000000" fill-opacity=".25"') if 'fill-opacity' not in p else p for p, _ in own)
        defs = ''.join(self.gradients[g] for g in dict.fromkeys(re.findall(r'url\(#([^)]+)\)', art)))
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w:.2f}" height="{h:.2f}" '
               f'viewBox="{left:.2f} {top:.2f} {w:.2f} {h:.2f}" preserveAspectRatio="none"><defs>{defs}</defs>{art}</svg>')
        return svg, round(w, 1), round(h, 1), own


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    objects = Sheet(os.path.join(sys.argv[1], 'hexagonVector_objects.svg'))
    terrain = Sheet(os.path.join(sys.argv[1], 'hexagonVector_tiles.svg'))
    os.makedirs(OUT, exist_ok=True)
    scenery = {}

    def save(name, svg, w, h):
        path = os.path.join(OUT, name + '.svg')
        open(path, 'w', encoding='utf-8').write(svg)
        scenery[name] = {'w': w, 'h': h, 'src': data_url(path, 'image/svg+xml')}

    for name, area in OBJECTS.items():
        svg, w, h, _ = objects.extract(name, area)
        save(name, svg, w, h)
        if name == 'tent2':
            save('tent1', blue_to_crimson(svg), w, h)   # tenda rossa per la squadra 1
    for name, (area, target, contrast) in TILES.items():
        svg, w, h, own = terrain.extract(name, area)
        biggest = max(own, key=lambda o: o[1][2] * o[1][3])[0]
        save('tile-' + name, retint(svg, re.search(r'#[0-9A-Fa-f]{6}', biggest).group(0), target, contrast), w, h)
    text = json.dumps(scenery, separators=(',', ':'), sort_keys=True)
    open(os.path.join(KENNEY, 'scenery.json'), 'w', encoding='utf-8').write(text)

    page = open(BOARD, encoding='utf-8').read()
    page, n = re.subn(r'^  const SCENERY = .*$', lambda _: f'  const SCENERY = {text};', page, flags=re.M)
    if n:
        open(BOARD, 'w', encoding='utf-8').write(page)
    print(f'{len(scenery)} disegni, {len(text) // 1024} KB' + ('' if n else ' (SCENERY non trovata nella plancia)'))


if __name__ == '__main__':
    main()

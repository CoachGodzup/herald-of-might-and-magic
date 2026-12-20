#!/usr/bin/env python3
"""Estrae dall'Hexagon Pack di Kenney (CC0) gli oggetti in più del prototipo Campioni: alberi, cactus, cristallo, chiesetta (tempio) e torre di guardia.

Scrive un SVG per oggetto in assets/kenney/hexagon-pack/, i data URL in assets/kenney/scenery-campioni.json e li incorpora
in mock/campioni.html (costante SCENERY_EXTRA). Stesso uso di tools/build-scenery.py:
    python3 tools/build-scenery-campioni.py cartella/Vector
"""
import importlib.util
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('scenery', os.path.join(HERE, 'build-scenery.py'))
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)

# nome -> riquadro (x0, y0, x1, y1) nel foglio degli oggetti
OBJECTS = {
    'pino': (524, 392, 561, 439), 'cipresso': (488, 388, 516, 437), 'cactus': (1444, 267, 1470, 304),
    'cristallo': (346, 396, 369, 435), 'tempio': (1040, 339, 1125, 419), 'vedetta': (831, 584, 885, 675),
}


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    sheet = base.Sheet(os.path.join(sys.argv[1], 'hexagonVector_objects.svg'))
    scenery = {}
    for name, area in OBJECTS.items():
        svg, w, h, _ = sheet.extract(name, area)
        path = os.path.join(base.OUT, name + '.svg')
        open(path, 'w', encoding='utf-8').write(svg)
        scenery[name] = {'w': w, 'h': h, 'src': base.data_url(path, 'image/svg+xml')}
    text = json.dumps(scenery, separators=(',', ':'), sort_keys=True)
    open(os.path.join(base.KENNEY, 'scenery-campioni.json'), 'w', encoding='utf-8').write(text)
    page_path = os.path.join(base.ROOT, 'mock', 'campioni.html')
    page = open(page_path, encoding='utf-8').read()
    page, n = re.subn(r'^  const SCENERY_EXTRA = .*$', lambda _: f'  const SCENERY_EXTRA = {text};', page, flags=re.M)
    if n:
        open(page_path, 'w', encoding='utf-8').write(page)
    print(f'{len(scenery)} disegni, {len(text) // 1024} KB' + ('' if n else ' (SCENERY_EXTRA non trovata in campioni.html)'))


if __name__ == '__main__':
    main()

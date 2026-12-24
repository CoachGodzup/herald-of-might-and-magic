#!/usr/bin/env python3
"""Estrae dall'Hexagon Pack di Kenney (CC0) gli oggetti delle mappe: alberi, cactus, cristallo, chiesetta (tempio) e torre di guardia.

Scrive un SVG per oggetto in assets/kenney/hexagon-pack/ e i data URL
in assets/kenney/scenery-campioni.json, letto da src/battle/scenery.ts. Stesso uso di tools/build-scenery.py:
    python3 tools/build-scenery-campioni.py cartella/Vector
"""
import importlib.util
import json
import os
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
    print(f'{len(scenery)} disegni, {len(text) // 1024} KB')


if __name__ == '__main__':
    main()

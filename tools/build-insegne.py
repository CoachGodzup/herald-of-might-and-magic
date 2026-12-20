#!/usr/bin/env python3
"""Estrae le insegne dei capi dagli stemmi di Wikimedia Commons e le scrive in assets/insegne/ (fonti e licenze in CREDITS.md).

Uso: python3 tools/build-insegne.py cartella     (con dentro genova.svg, giglio.svg, vespolate.svg, cannone.svg, vado.svg, arco.svg)
Serve Inkscape. L'ape, piatta nell'originale, riceve contorno scuro e tre toni come le figure di Sodacan, con gli ori del giglio.
L'arco del capo viene dallo stemma d'esempio 26-50 e prende contorno e due toni d'oro.
"""
import os
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'insegne')
NS = '{http://www.w3.org/2000/svg}'
BASE, SHADE, LIGHT, LINE = '#ffe24b', '#ddad00', '#fff2ac', '#554400'
SOLID = ['path3977', 'path3985', 'path3999', 'path4011', 'path4013', 'path4027']     # ali, testa, torace, addome


def inkscape(*args):
    return subprocess.run(['inkscape', *args], check=True, capture_output=True, text=True).stdout


def shade_bee(src, dst):
    ET.register_namespace('', NS[1:-1])
    tree = ET.parse(src)
    parent = {c: p for p in tree.iter() for c in p}
    bee = next(e for e in tree.iter() if e.get('id') == 'g3975')
    k, ox, oy = 0.46708589, 65.418303, 42.7402                       # trasformazione del gruppo nel foglio
    boxes = {r[0]: [float(v) for v in r[1:]] for r in (line.split(',') for line in inkscape('--query-all', src).splitlines()) if len(r) == 5}
    for e in list(bee.iter()):
        if e.tag != NS + 'path':
            if e.get('style'):
                del e.attrib['style']
            continue
        name, d = e.get('id'), e.get('d')
        e.attrib.pop('style', None)
        e.attrib.update(fill=BASE if 'z' in d.lower() else 'none', stroke=LINE, **{'stroke-width': '5.5', 'stroke-linejoin': 'round', 'stroke-linecap': 'round'})
        if name not in SOLID:
            continue
        x, y, w, h = boxes[name]
        cx, cy = (x + w / 2 - ox) / k, (y + h / 2 - oy) / k
        group = ET.Element(NS + 'g')
        clip = ET.SubElement(group, NS + 'clipPath', id='c-' + name)
        ET.SubElement(clip, NS + 'path', d=d)
        inner = ET.SubElement(group, NS + 'g', {'clip-path': f'url(#c-{name})'})
        ET.SubElement(inner, NS + 'path', d=d, fill=SHADE)
        ET.SubElement(inner, NS + 'path', d=d, fill=BASE, transform='translate(-9 -7)')
        ET.SubElement(inner, NS + 'path', d=d, fill=LIGHT, transform=f'translate({cx - 7} {cy - 7}) scale(.5) translate({-cx} {-cy})')
        p = parent[e]
        i = list(p).index(e)
        p.remove(e)
        e.set('fill', 'none')
        group.append(e)
        p.insert(i, group)
    tree.write(dst)


def shade_arco(src, dst):
    ET.register_namespace('', NS[1:-1])
    tree = ET.parse(src)
    arc = next(e for e in tree.iter() if e.get('id') == 'g22038')
    for e in arc.iter():
        style = e.get('style')
        if not style:
            continue
        for old, new in (('#0e2a51', LINE), ('#0b52b5', BASE), ('#0e68e3', LIGHT)):
            style = style.replace(old, new)
        e.set('style', style)
    tree.write(dst)


def keep_only(src, dst, ids):
    tree = ET.parse(src)
    root = tree.getroot()
    for e in list(root):
        if e.tag != NS + 'defs' and e.get('id') not in ids:
            root.remove(e)
    tree.write(dst)


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    src = os.path.abspath(sys.argv[1])
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        bee = os.path.join(tmp, 'api.svg')
        shade_bee(os.path.join(src, 'genova.svg'), bee)
        arc = os.path.join(tmp, 'arco.svg')
        shade_arco(os.path.join(src, 'arco.svg'), arc)
        swords = os.path.join(tmp, 'spada.svg')
        keep_only(os.path.join(src, 'vado.svg'), swords, ['g22440', 'g22466'])
        inkscape(swords, '--export-area-drawing', '-w', '256', '-o', os.path.join(OUT, 'spada.png'))
        for path, node, name, *more in [(bee, 'g3975', 'api'), ('giglio.svg', 'g5388-2', 'giglio'),
                                        ('vespolate.svg', 'crown', 'corona'), ('cannone.svg', 'g77644', 'cannone', '--export-area=151:308:293:376')]:
            inkscape(os.path.join(src, path), '--export-id=' + node, '--export-id-only', '-w', '256', *more, '-o', os.path.join(OUT, name + '.png'))
    inkscape(arc, '--export-id=g588', '--export-id-only', '-w', '256', '-o', os.path.join(OUT, 'arco.png'))
    print(', '.join(sorted(os.listdir(OUT))))


if __name__ == '__main__':
    main()

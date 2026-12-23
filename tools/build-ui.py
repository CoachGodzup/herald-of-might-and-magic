#!/usr/bin/env python3
"""Prepara cornici, pulsanti e icone dell'interfaccia da cinque pacchetti di Kenney (CC0).

Scrive gli SVG in assets/kenney/ui/ (con le licenze) e le icone in mock/icone.js; li usa mock/components.css.
L'alloro e il teschio ridisegnati stanno in assets/victory/; la croce è in DRAWN.

Uso: python3 tools/build-ui.py UI-pack-RPG Fantasy-UI-Borders Board-Game-Icons Game-icons UI-pack-adventure
     (le cinque cartelle estratte; le trovi su opengameart.org:
      ui-pack-rpg-extension, fantasy-ui-borders, board-game-icons, game-icons, ui-pack-adventure)
Serve Inkscape, usato solo per misurare i tracciati.
"""
import glob
import importlib.util
import json
import os
import re
import shutil
import struct
import sys
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'kenney', 'ui')
spec = importlib.util.spec_from_file_location('scenery', os.path.join(ROOT, 'tools', 'build-scenery.py'))
scenery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(scenery)

# nome -> (riquadro nel foglio RPG, tinta nuova o None)
SHAPES = {
    'legno': ((385, 89, 581, 141), None), 'legno-premuto': ((595, 93, 791, 142), None),
    'oro': ((385, 149, 581, 201), '#E9B93C'), 'oro-premuto': ((595, 153, 791, 202), '#D9A527'),
    'pergamena': ((28, 198, 133, 307), None),
}
# nome nel gioco -> icona di Board Game Icons
ICONS = {
    'attacco': 'sword', 'salute': 'suit_hearts', 'velocita': 'chess_knight', 'tiro': 'bow', 'truppa': 'pawns', 'torre': 'structure_tower',
    'attendi': 'hourglass', 'registro': 'book_open', 'menu': 'flag_triangle', 'ancora': 'arrow_rotate', 'scudo': 'shield',
    'dadi': 'dice_3D_detailed', 'plancia': 'hexagon_tile',
}

# insegna disegnata per il gioco (nei pacchetti non c'è)
DRAWN = {
    'croce': 'M-3 -3 -13 -29 0 -21 13 -29 3 -3 3 -3 29 -13 21 0 29 13 3 3 3 3 13 29 0 21 -13 29 -3 3 -3 3 -29 13 -21 0 -29 -13 -3 -3Z',
}
# icone ridisegnate per la schermata di vittoria (SVG in assets/victory, viewBox -32 -32 64 64)
DRAWN_FILES = {'vittoria': 'alloro.svg', 'sconfitta': 'teschio.svg'}


def white_pixels(path):
    """PNG a 1 bit con tavolozza: insieme dei pixel opachi."""
    data, pos, idat, trns = open(path, 'rb').read(), 8, b'', b''
    while pos < len(data):
        n, kind = struct.unpack('>I4s', data[pos:pos + 8])
        body = data[pos + 8:pos + 8 + n]
        if kind == b'IHDR':
            w, h, depth, color = struct.unpack('>IIBB', body[:10])
        elif kind == b'tRNS':
            trns = body
        elif kind == b'IDAT':
            idat += body
        pos += 12 + n
    if (depth, color) != (1, 3):
        raise SystemExit(f'{path}: formato inatteso')
    raw, stride, prev, out = zlib.decompress(idat), (w + 7) // 8, None, set()
    prev = bytearray(stride)
    for y in range(h):
        f, row = raw[y * (stride + 1)], bytearray(raw[y * (stride + 1) + 1:(y + 1) * (stride + 1)])
        for i in range(stride):
            a, b, c = row[i - 1] if i else 0, prev[i], prev[i - 1] if i else 0
            p = a + b - c
            paeth = min((abs(p - a), 0, a), (abs(p - b), 1, b), (abs(p - c), 2, c))[2]
            row[i] = (row[i] + (0, a, b, (a + b) // 2, paeth)[f]) & 255
        for x in range(w):
            v = row[x // 8] >> (7 - x % 8) & 1
            if v >= len(trns) or trns[v]:
                out.add((x, y))
        prev = row
    return w, h, out


def runs(pixels, w, h):
    """I pixel come tracciato: un rettangolo per ogni striscia orizzontale."""
    d = ''
    for y in range(h):
        x = 0
        while x < w:
            start = x
            while (x, y) in pixels:
                x += 1
            if x > start:
                d += f'M{start} {y}h{x - start}v1h-{x - start}z'
            x += 1
    return d


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges">{body}</svg>'


def main():
    if len(sys.argv) != 6:
        raise SystemExit(__doc__)
    rpg, borders, board, game, adventure = sys.argv[1:]
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)

    def save(name, text):
        open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8').write(text)

    sheet = scenery.Sheet(os.path.join(rpg, 'Vector', 'uipack_rpg_vector.svg'))
    for name, (area, tint) in SHAPES.items():
        art, _, _, own = sheet.extract(name, area)
        if tint:
            base = re.search(r'fill="(#[0-9A-Fa-f]{6})"', max(own, key=lambda o: o[1][2] * o[1][3])[0]).group(1)
            art = scenery.retint(art, base, tint, 1.6)
        save(name, art)

    # cornice delle finestre: assi di legno, angoli dorati e pergamena al centro
    w, h, px = white_pixels(os.path.join(borders, 'PNG', 'Double', 'Border', 'panel-border-010.png'))
    gold = runs(px, w, h)
    save('cornice', svg(w + 8, h + 8, f'<path d="M0 0H{w + 8}V{h + 8}H0z" fill="#2b1809"/><path d="M2 2H{w + 6}V{h + 6}H2z" fill="#7a4c27"/>'
         f'<path d="M2 2H{w + 6}V4H2zM2 2H4V{h + 6}H2z" fill="#9c6738"/><path d="M15 15H{w - 7}V{h - 7}H15z" fill="#2b1809"/><path d="M17 17H{w - 9}V{h - 9}H17z" fill="#f6ecd4"/>'
         f'<path transform="translate(4 5)" d="{gold}" fill="#4a2d14"/><path transform="translate(4 4)" d="{gold}" fill="#e9b93c"/>'))
    w, h, px = white_pixels(os.path.join(borders, 'PNG', 'Double', 'Divider', 'divider-003.png'))
    save('fregio', svg(w, h, f'<path d="{runs(px, w, h)}" fill="#8d6414"/>'))

    for n in ('musicOn', 'musicOff', 'audioOn', 'audioOff'):
        shutil.copy(os.path.join(game, 'PNG', 'White', '2x', n + '.png'), OUT)
    shutil.copy(os.path.join(adventure, 'Vector', 'banner_classic_curtain.svg'), os.path.join(OUT, 'nastro.svg'))     # nastro col nome della casata, a fine partita
    texts = [open(next(p for p in glob.glob(os.path.join(d, '*')) if 'licen' in os.path.basename(p).lower()), encoding='utf-8', errors='replace').read().strip() for d in (rpg, borders, board, game, adventure)]
    open(os.path.join(OUT, 'License.txt'), 'w', encoding='utf-8').write('\n\n\n'.join(texts) + '\n')

    icons = {}
    for name, src in ICONS.items():
        art = open(os.path.join(board, 'Vector', 'Icons', src + '.svg'), encoding='utf-8').read()
        icons[name] = ''.join(f'<path d="{d}"/>' for d in re.findall(r'<path[^>]*\bd="([^"]+)"', art))
    icons.update((name, f'<path fill-rule="evenodd" d="{d}"/>') for name, d in DRAWN.items())
    for name, fname in DRAWN_FILES.items():
        art = open(os.path.join(ROOT, 'assets', 'victory', fname), encoding='utf-8').read().strip()
        icons[name] = re.sub(r'^<svg[^>]*>|</svg>$', '', art)
    open(os.path.join(ROOT, 'mock', 'icone.js'), 'w', encoding='utf-8').write(
        '/* Icone di Kenney, Board Game Icons (CC0); croce, alloro e teschio ridisegnati per il gioco. File scritto da tools/build-ui.py: non modificarlo a mano. */\n'
        f'window.ICONE = {json.dumps(icons, separators=(",", ":"), ensure_ascii=False)};\n'
        '/* icona("scudo") è decorativa; icona("scudo", "Scudo") ha un nome per i lettori di schermo */\n'
        'window.icona = (nome, label) => `<svg class="ico" viewBox="-32 -32 64 64" ${label ? `role="img" aria-label="${label}"` : \'aria-hidden="true"\'}>${window.ICONE[nome]}</svg>`;\n'
        'document.querySelectorAll("[data-ico]").forEach(el => el.insertAdjacentHTML("afterbegin", window.icona(el.dataset.ico)));\n')
    print(f'{len(os.listdir(OUT))} file in assets/kenney/ui, {len(icons)} icone')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Genera i token PNG del bestiario (17 creature + gigantessa × 6 tinte + al naturale).

Legge assets/sodacan/manifest.json, ricolora ogni SVG sorgente con la palette
Sodacan tramite tools/sodacan.py (3 sfumature Inside + Outline) e rasterizza
con Inkscape un PNG trasparente 128×128 (o --size) in assets/tokens/.
Scrive anche assets/tokens.json con i data URL base64 e aggiorna la copia nei due mock.

Uso: python3 tools/build-bestiary-tokens.py [--size 96] [--only leone,serpente]

Con --out i PNG vanno in un'altra cartella e tokens.json non viene toccato.
I token grandi dell'editor dello stemma si generano con:
  python3 tools/build-bestiary-tokens.py --size 512 --out assets/tokens-hd
"""
import argparse
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

from sodacan import creature_svg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = os.path.join(ROOT, 'assets', 'sodacan', 'manifest.json')
SRC_DIR = os.path.join(ROOT, 'assets', 'sodacan', 'src')
OUT_DIR = os.path.join(ROOT, 'assets', 'tokens')
TOKENS_JSON = os.path.join(ROOT, 'assets', 'tokens.json')
SODACAN = os.path.join(ROOT, 'tools', 'sodacan.py')

# tinte del gioco -> tinta della palette Sodacan
TINCTURES = {
    'oro': 'or',
    'argento': 'argent',
    'rosso': 'gules',
    'azzurro': 'azure',
    'nero': 'sable',
    'verde': 'vert',
}


def find_inkscape():
    for cand in (shutil.which('inkscape'), '/Applications/Inkscape.app/Contents/MacOS/inkscape', '/opt/homebrew/bin/inkscape'):
        if cand and os.path.exists(cand):
            return cand
    raise SystemExit('Inkscape non trovato.')


def recolour(src, dst, steps, flatten=None):
    """steps: lista di dict {source, tincture, uncommon?}; unisce i passaggi in sequenza."""
    tmpdir = tempfile.mkdtemp(prefix='sodacan-')
    try:
        cur = src
        for i, st in enumerate(steps):
            out = os.path.join(tmpdir, f'step{i}.svg')
            cmd = [sys.executable, SODACAN, 'recolor', cur, out,
                   '--tincture', st['tincture'], '--source', st['source']]
            if st.get('uncommon'):
                cmd.append('--uncommon')
            if flatten and i == len(steps) - 1:
                cmd += ['--flatten', ','.join(flatten)]
            r = subprocess.run(cmd, capture_output=True, text=True)
            if r.returncode != 0:
                raise SystemExit(f'Errore recolor {src} {st}: {r.stderr}')
            cur = out
        shutil.copyfile(cur, dst)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def render(inkscape, src, dst, size):
    r = subprocess.run([inkscape, '--export-type=png', f'--export-filename={dst}',
                        '--export-background-opacity=0', '-w', str(size), '-h', str(size), src],
                       capture_output=True, text=True)
    if r.returncode != 0 or not os.path.exists(dst):
        raise SystemExit(f'Errore render {src}: {r.stderr[-300:]}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--size', type=int, default=96)
    ap.add_argument('--only', default='')
    ap.add_argument('--out', default='', help='cartella alternativa per i PNG (non aggiorna tokens.json)')
    args = ap.parse_args()
    only = set(x.strip() for x in args.only.split(',') if x.strip())
    inkscape = find_inkscape()
    manifest = json.load(open(MANIFEST, encoding='utf-8'))
    out_dir = os.path.abspath(args.out) if args.out else OUT_DIR
    os.makedirs(out_dir, exist_ok=True)
    tokens = {}
    tmpdir = tempfile.mkdtemp(prefix='bestiary-')
    total = 0
    try:
        for c in manifest['creatures']:
            key = c['key']
            if only and key not in only:
                continue
            src = os.path.join(SRC_DIR, c['file'])
            entry = {}
            # 'naturale' usa la palette non comune (colori naturali)
            for tid, pal in {'nat': 'naturale', **TINCTURES}.items():
                svg = os.path.join(tmpdir, f'{key}-{tid}.svg')
                if 'parts' in c:        # ruoli espliciti: chiaro, medio, scuro, bordo
                    open(svg, 'w', encoding='utf-8').write(creature_svg(c, SRC_DIR, pal))
                else:
                    steps = c['natural']['steps'] if tid == 'nat' else [{'source': fam, 'tincture': pal} for fam in c['sources']]
                    recolour(src, svg, steps, c.get('flatten'))
                png = os.path.join(out_dir, f'{key}-{tid}.png')
                render(inkscape, svg, png, args.size)
                entry[tid] = png
            tokens[key] = entry
            sz = sum(os.path.getsize(p) for p in entry.values())
            total += sz
            print(f"{key:<10} 7 token ({args.size}px), {sz/1024:.0f} KB")
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
    if args.out:
        print(f"Token generati in {out_dir}: {total/1024:.0f} KB (tokens.json invariato).")
        return
    # aggiorna tokens.json (mantiene eventuali creature non rigenerate)
    data = {}
    if os.path.exists(TOKENS_JSON):
        try:
            data = json.load(open(TOKENS_JSON, encoding='utf-8'))
        except Exception:
            data = {}
    for key, entry in tokens.items():
        data[key] = {}
        for tid, png in entry.items():
            b64 = base64.b64encode(open(png, 'rb').read()).decode('ascii')
            data[key][tid] = 'data:image/png;base64,' + b64
    json.dump(data, open(TOKENS_JSON, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # copia incorporata nelle due pagine
    text = open(TOKENS_JSON, encoding='utf-8').read()
    for page, const in (('creazione-scudo.html', 'SODACAN_TOKENS'), ('plancia.html', 'TOKENS')):
        path = os.path.join(ROOT, 'mock', page)
        html, n = re.subn(rf'^  const {const} = .*;$', lambda _: f'  const {const} = {text};', open(path, encoding='utf-8').read(), flags=re.M)
        if n != 1:
            raise SystemExit(f'{page}: costante {const} non trovata')
        open(path, 'w', encoding='utf-8').write(html)
    print(f"Token generati: {sum(len(v) for v in tokens.values())} PNG, {total/1024:.0f} KB; {TOKENS_JSON} aggiornato ({os.path.getsize(TOKENS_JSON)//1024} KB).")


if __name__ == '__main__':
    main()

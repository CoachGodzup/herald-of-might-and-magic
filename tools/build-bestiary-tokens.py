#!/usr/bin/env python3
"""Genera i token PNG del bestiario (7 creature × 6 tinte + al naturale).

Legge assets/sodacan/manifest.json, ricolora ogni SVG sorgente con la palette
Sodacan tramite tools/sodacan.py (3 sfumature Inside + Outline) e rasterizza
con Inkscape un PNG trasparente 128×128 (o --size) in assets/tokens/.
Scrive anche assets/tokens.json con i data URL base64 pronti per i mock.

Uso: python3 tools/build-bestiary-tokens.py [--size 96] [--only leone,serpente]

Con --out i PNG vanno in un'altra cartella e tokens.json non viene toccato.
I token grandi dell'editor dello stemma si generano con:
  python3 tools/build-bestiary-tokens.py --size 512 --out assets/tokens-hd
"""
import argparse
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile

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
            # versione al naturale: ricolorata con la palette non comune (colori naturali)
            nat_png = os.path.join(out_dir, f'{key}-nat.png')
            nat_steps = (c.get('natural') or {}).get('steps')
            flatten = c.get('flatten')
            if nat_steps:
                nat_svg = os.path.join(tmpdir, f'{key}-nat.svg')
                recolour(src, nat_svg, nat_steps, flatten)
                render(inkscape, nat_svg, nat_png, args.size)
            else:
                render(inkscape, src, nat_png, args.size)
            entry['nat'] = nat_png
            for tid, pal in TINCTURES.items():
                svg = os.path.join(tmpdir, f'{key}-{tid}.svg')
                recolour(src, svg, [{'source': fam, 'tincture': pal} for fam in c['sources']], flatten)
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
    print(f"Token generati: {sum(len(v) for v in tokens.values())} PNG, {total/1024:.0f} KB; {TOKENS_JSON} aggiornato ({os.path.getsize(TOKENS_JSON)//1024} KB).")


if __name__ == '__main__':
    main()

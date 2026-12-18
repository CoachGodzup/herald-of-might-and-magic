#!/usr/bin/env python3
"""Strumento per ricolorare asset araldici in stile Sodacan.

Usa le palette ufficiali di Wikimedia Commons:
  - palette principale:              File:Sodacan color palette.svg
  - palette non comune (dettagli / al naturale): File:Sodacan uncommon color palette.svg
    (pagina di riferimento: https://commons.wikimedia.org/wiki/User:SaluteVII/Gallery_of_Sodacan-style_assets)

Ogni tinta della palette principale ha 3 sfumature "Inside" (chiaro, medio, scuro)
e 1 colore "Outline" per i bordi esterni.

Comandi:
  sodacan.py list FILE.svg
      mostra i gruppi di colore del file (famiglie, conteggi, sfumature)
  sodacan.py recolor IN.svg OUT.svg --tincture azure [--source or|auto|...] [--outline HEX]
      sostituisce le sfumature del gruppo sorgente con quelle della tinta scelta
      (la più scura diventa Outline, le altre sono distribuite sulle 3 sfumature Inside).
      I dettagli di altri gruppi (lingua, artigli, ecc.) restano invariati.
  sodacan.py render IN.svg OUT.png [-w 128] [--bg white|transparent]
      rasterizza con Inkscape (utile per anteprime o per le sagome di gioco).
  sodacan.py palette [--uncommon]
      stampa le palette.

Esempi:
  tools/sodacan.py recolor leone-or.svg leone-gules.svg --tincture gules --source or
  tools/sodacan.py recolor boar.svg boar-or.svg --tincture or --source argent
  tools/sodacan.py recolor lion.svg lion-nat.svg --tincture tenne --source or --uncommon
"""
import argparse
import colorsys
import os
import re
import shutil
import subprocess

# ---------------------------------------------------------------------------
# Palette (da File:Sodacan color palette.svg)
# nome -> (etichetta, [inside chiaro, inside medio, inside scuro], outline)
# ---------------------------------------------------------------------------
MAIN = {
    'or':      ('Or',      ['#fff1a1', '#fee46e', '#e4c900'], '#806600'),
    'gules':   ('Gules',   ['#ee6c6c', '#e94545', '#cd0707'], '#920000'),
    'vert':    ('Vert',    ['#21cb6d', '#21ad5e', '#218b4d'], '#2a4a16'),
    'azure':   ('Azure',   ['#4286ec', '#1668e2', '#1353b4'], '#162e52'),
    'purpure': ('Purpure', ['#c2779e', '#a44476', '#782e51'], '#541b32'),
    'argent':  ('Argent',  ['#ffffff', '#ececec', '#cccccc'], '#808080'),
    'sable':   ('Sable',   ['#4d4d4d', '#2d2d2d', '#212121'], '#000000'),
}

# Palette non comune (da File:Sodacan uncommon color palette.svg)
# Da usare per dettagli (es. lingua, artigli, occhi) o per la versione "al naturale".
UNCOMMON = {
    'tenne':           ('Tenne',           ['#dd6f1f', '#c15f1d', '#a7531b'], '#904817'),
    'sanguine':        ('Sanguine',         ['#8f1b1b', '#791717', '#581111'], '#400808'),
    'murray':          ('Murray',           ['#bb2f77', '#a52969', '#90245c'], '#5d173b'),
    'buff':            ('Buff',             ['#e3b85c', '#dfad42', '#c49021'], '#896517'),
    'celestial-azure': ('Celestial Azure',  ['#95ddea', '#66c8e1', '#27a9cb'], '#1a6f85'),
    'carnation':       ('Carnation',        ['#fcd1ad', '#fcbf8c', '#f9aa68'], '#be661d'),
    'brunatre':        ('Brunatre',         ['#7b3c13', '#693310', '#50270c'], '#311807'),
    'orange':          ('Orange',           ['#f96c0e', '#e35d03', '#c45002'], '#712e01'),
    'rose':            ('Rose',             ['#e65ce6', '#df2ddf', '#c21ec2'], '#821482'),
    'eisenfarbe':      ('Eisenfarbe',       ['#b3b3b3', '#999999', '#808080'], '#4d4d4d'),
}

# Alias italiani / nomi alternativi delle tinte
ALIASES = {
    'oro': 'or', 'argento': 'argent', 'rosso': 'gules', 'azzurro': 'azure',
    'nero': 'sable', 'verde': 'vert', 'porpora': 'purpure', 'pourpre': 'purpure',
    'sinople': 'vert', 'gueules': 'gules', 'azur': 'azure',
}

# Famiglie di colore riconosciute da classify() -> etichetta araldica mostrata da list
FAMILY_LABEL = {
    'gold': 'Or (gialli/oro)', 'grey': 'Argent (grigi/bianchi)', 'black': 'Sable (neri)',
    'red': 'Gules (rossi)', 'orange': 'Arancioni/bruni', 'green': 'Vert (verdi)',
    'blue': 'Azure (blu)', 'purple': 'Purpure (viola)', 'magenta': 'Magenta/rosa',
}

# Sorgenti selezionabili con --source: famiglia -> classi di colore incluse
SOURCE_GROUPS = {
    'or': ('gold',), 'argent': ('grey', 'white'), 'sable': ('black',),
    'gules': ('red',), 'vert': ('green',), 'azure': ('blue',), 'purpure': ('purple',),
    'orange': ('orange',), 'magenta': ('magenta',),
}


def norm_key(name):
    k = name.strip().lower().replace('_', '-').replace(' ', '-')
    return ALIASES.get(k, k)


def norm_hex(h):
    """#abc o #aabbcc -> #aabbcc minuscolo."""
    h = h.strip().lower()
    if re.fullmatch(r'#[0-9a-f]{3}', h):
        return '#' + ''.join(c * 2 for c in h[1:])
    return h


def hex_to_rgb(h):
    h = norm_hex(h)
    return int(h[1:3], 16) / 255.0, int(h[3:5], 16) / 255.0, int(h[5:7], 16) / 255.0


def lum(h):
    r, g, b = hex_to_rgb(h)
    return 0.299 * r + 0.587 * g + 0.114 * b


def classify(h):
    """Famiglia cromatica di un colore esadecimale."""
    r, g, b = hex_to_rgb(h)
    hh, s, v = colorsys.rgb_to_hsv(r, g, b)
    if s < 0.14:
        if v >= 0.97:
            return 'white'
        if v < 0.23:
            return 'black'
        return 'grey'
    if v < 0.2:
        return 'black'
    deg = hh * 360.0
    if deg < 18 or deg >= 340:
        return 'red'
    if deg < 38:
        return 'orange'
    if deg < 75:
        return 'gold'
    if deg < 165:
        return 'green'
    if deg < 255:
        return 'blue'
    if deg < 320:
        return 'purple'
    return 'magenta'


HEX_RE = re.compile(r'#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F])')


def find_colours(text):
    """Counter-like dict: hex normalizzato -> numero di occorrenze nel testo SVG."""
    counts = {}
    for m in HEX_RE.finditer(text):
        k = norm_hex(m.group(0))
        # esclude i colori dentro i commenti XML
        line_start = text.rfind('\n', 0, m.start()) + 1
        if '<!--' in text[line_start:m.start()]:
            continue
        counts[k] = counts.get(k, 0) + 1
    return counts


def selected_sources(counts, source):
    """Insieme di colori del file che appartengono al gruppo sorgente."""
    classes = SOURCE_GROUPS.get(norm_key(source))
    if classes is None:
        raise SystemExit(f"Sorgente sconosciuta: {source}. Valori: {', '.join(SOURCE_GROUPS)} o auto.")
    return sorted([c for c in counts if classify(c) in classes])


def auto_source(counts):
    """Sceglie il gruppo con più occorrenze (esclusi bianchi/neri se c'è di meglio)."""
    groups = {}
    for c, n in counts.items():
        cl = classify(c)
        # i bianchi sono quasi sempre luci/highlight: li contano in argent
        g = 'sable' if cl == 'black' else 'argent' if cl in ('grey', 'white') else \
            'or' if cl == 'gold' else 'gules' if cl == 'red' else \
            'vert' if cl == 'green' else 'azure' if cl == 'blue' else \
            'purpure' if cl == 'purple' else cl
        groups[g] = groups.get(g, 0) + n
    # preferisce i gruppi cromatici rispetto a sable/argent quando sono consistenti
    best = None
    for g, n in sorted(groups.items(), key=lambda kv: -kv[1]):
        if g in ('sable', 'argent') and n < 0.75 * max(groups.values()):
            continue
        best = g
        break
    return best or max(groups, key=groups.get)


def target_ramp(tincture, uncommon=False):
    key = norm_key(tincture)
    table = UNCOMMON if uncommon else MAIN
    if key not in table:
        # consente di usare una tinta non comune anche senza flag, se il nome è univoco
        if key in MAIN:
            table, uncommon = MAIN, False
        elif key in UNCOMMON:
            table, uncommon = UNCOMMON, True
        else:
            raise SystemExit(f"Tinta sconosciuta: {tincture}. Vedere `palette`.")
    label, inside, outline = table[key]
    return label, inside, outline


def build_map(src_cols, tincture, uncommon=False, outline_override=None, flatten=None):
    """Mappa i colori sorgente sulle 3 sfumature Inside + Outline della tinta."""
    label, inside, outline = target_ramp(tincture, uncommon)
    if outline_override:
        outline = norm_hex(outline_override)
    # rampa target dal più scuro al più chiaro: outline, scuro, medio, chiaro
    tgt = [(outline, 'Outline')] + [(c, 'Inside') for c in sorted(inside, key=lum)]
    src = sorted(src_cols, key=lum)
    out = {}
    if not src:
        return label, out, []
    t_lums = [lum(c) for c, _ in tgt]
    t_min, t_max = min(t_lums), max(t_lums)
    t_norm = [(l - t_min) / (t_max - t_min) if t_max > t_min else 0.0 for l in t_lums]
    s_lums = [lum(c) for c in src]
    s_min, s_max = min(s_lums), max(s_lums)
    for i, c in enumerate(src):
        if i == 0:
            out[c] = norm_hex(outline)          # il più scuro = Outline
            continue
        sn = (s_lums[i] - s_min) / (s_max - s_min) if s_max > s_min else 1.0
        j = min(range(len(tgt)), key=lambda k: (abs(t_norm[k] - sn), -t_lums[k]))
        out[c] = norm_hex(tgt[j][0])
    # --flatten: layer residui (es. grigi di ombra del lupo) uniti alla sfumatura Inside più scura
    dark_inside = sorted(inside, key=lum)[0]
    for c in (flatten or []):
        c = norm_hex(c)
        if c not in out:
            out[c] = norm_hex(dark_inside)
            out.setdefault('__extra__', [])
    rows = [(c, out[c]) for c in src]
    for c in (flatten or []):
        c = norm_hex(c)
        if c not in src:
            rows.append((c, out[c]))
    return label, out, rows


def cmd_palette(args):
    for title, table in (('Palette principale (Sodacan color palette.svg)', MAIN),
                         ('Palette non comune (Sodacan uncommon color palette.svg)', UNCOMMON)):
        if args.uncommon and title.startswith('Palette principale'):
            continue
        if args.main and title.startswith('Palette non comune'):
            continue
        print(title)
        for key, (label, inside, outline) in table.items():
            print(f"  {key:<16} {label:<16} inside {' '.join(inside):<24} outline {outline}")
        print()


def cmd_list(args):
    text = open(args.file, encoding='utf-8').read()
    counts = find_colours(text)
    groups = {}
    for c, n in counts.items():
        groups.setdefault(classify(c), []).append((c, n))
    order = ['gold', 'grey', 'white', 'black', 'red', 'orange', 'green', 'blue', 'purple', 'magenta']
    for cl in order + [k for k in groups if k not in order]:
        if cl not in groups:
            continue
        items = sorted(groups[cl], key=lambda t: -lum(t[0]))
        tot = sum(n for _, n in items)
        print(f"{FAMILY_LABEL.get(cl, cl):<26} {tot:>4} occorrenze, {len(items)} colori")
        print('    ' + '  '.join(f"{c}×{n} (L={lum(c):.2f})" for c, n in items))
    print("\nGruppo più frequente (auto):", auto_source(counts))


def cmd_recolor(args):
    text = open(args.input, encoding='utf-8').read()
    counts = find_colours(text)
    source = args.source or 'auto'
    if source == 'auto':
        source = auto_source(counts)
    src_cols = selected_sources(counts, source)
    if not src_cols:
        raise SystemExit(f"Nessun colore del gruppo '{source}' trovato in {args.input}.")
    flatten = [x.strip() for x in (args.flatten or '').split(',') if x.strip()]
    label, mapping, rows = build_map(src_cols, args.tincture, args.uncommon, args.outline, flatten)
    if not rows:
        raise SystemExit('Nessun colore da mappare.')
    print(f"Riclororo gruppo '{norm_key(source)}' -> {label} ({args.tincture})")
    for a, b in rows:
        print(f"  {a} -> {b}")
    # sostituzione su tutto il testo, preservando il resto del file
    def repl(m):
        k = norm_hex(m.group(0))
        return mapping.get(k, m.group(0))
    out_text = HEX_RE.sub(repl, text)
    with open(args.output, 'w', encoding='utf-8') as f:
        f.write(out_text)
    print(f"Scritto {args.output}")


def cmd_render(args):
    inkscape = shutil.which('inkscape') or '/Applications/Inkscape.app/Contents/MacOS/inkscape'
    if not (shutil.which('inkscape') or os.path.exists(inkscape)):
        raise SystemExit('Inkscape non trovato: installalo o rasterizza con un altro strumento.')
    cmd = [inkscape, '--export-type=png', f'--export-filename={args.output}']
    if args.width:
        cmd += ['-w', str(args.width)]
    if args.bg == 'white':
        cmd += ['--export-background=white', '--export-background-opacity=1']
    else:
        cmd += ['--export-background-opacity=0']
    cmd.append(args.file)
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"Scritto {args.output}")


def main():
    ap = argparse.ArgumentParser(description='Ricolora asset araldici in stile Sodacan con le palette ufficiali.')
    sub = ap.add_subparsers(dest='cmd', required=True)

    p = sub.add_parser('palette', help='stampa le palette')
    p.add_argument('--uncommon', action='store_true', help='solo palette non comune')
    p.add_argument('--main', action='store_true', help='solo palette principale')
    p.set_defaults(func=cmd_palette)

    p = sub.add_parser('list', help='analizza i gruppi di colore di un SVG')
    p.add_argument('file')
    p.set_defaults(func=cmd_list)

    p = sub.add_parser('recolor', help='ricolora un SVG sostituendo un gruppo di colore')
    p.add_argument('input')
    p.add_argument('output')
    p.add_argument('--tincture', required=True, help='tinta di destinazione (es. azure, or, gules, vert, argent, sable, tenne, ...)')
    p.add_argument('--source', default='auto', help='gruppo sorgente: auto | or | argent | sable | gules | vert | azure | purpure | orange | magenta')
    p.add_argument('--outline', help='colore outline esplicito (hex), sostituisce quello della palette')
    p.add_argument('--uncommon', action='store_true', help='usa la palette non comune per la tinta di destinazione')
    p.add_argument('--flatten', default='', help='colori esadecimali separati da virgola da unire alla sfumatura Inside più scura (es. layer grigi residui)')
    p.set_defaults(func=cmd_recolor)

    p = sub.add_parser('render', help='rasterizza un SVG in PNG con Inkscape')
    p.add_argument('input')
    p.add_argument('output')
    p.add_argument('-w', '--width', type=int, default=128)
    p.add_argument('--bg', choices=['white', 'transparent'], default='transparent')
    p.set_defaults(func=cmd_render)

    args = ap.parse_args()
    args.func(args)


if __name__ == '__main__':
    main()

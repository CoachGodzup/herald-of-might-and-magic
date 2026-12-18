#!/usr/bin/env python3
"""Prepara effetti visivi e suoni della plancia dai pacchetti originali (serve ffmpeg con libmp3lame).

  python3 tools/build-fx.py CARTELLA

CARTELLA contiene i pacchetti scompattati: Kenney Particle Pack, RPG Sounds, Interface Sounds, Sci-Fi Sounds
e "100 CC0 SFX" di rubberduck (link in CREDITS.md).
Scrive assets/kenney/vfx/*.png (sprite 192 px già tinti) e assets/audio/*.mp3.
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# nome -> (sprite del Particle Pack, colore)
SPRITES = {
    'fuoco-alone': ('light_01', 'ff8a2a'), 'fuoco-scoppio': ('scorch_03', 'ff5a1a'), 'fuoco-colonna': ('muzzle_04', 'ffa53a'), 'fuoco-fiamma': ('flame_05', 'ffe08a'),
    'onda-anello': ('circle_03', '6ab0ff'), 'onda-cresta': ('slash_04', 'cfe6ff'), 'onda-gocce': ('dirt_02', 'a8d4ff'), 'onda-vortice': ('twirl_01', '3f8cff'),
    'ombra-fumo': ('smoke_07', '1c1230'), 'ombra-vortice': ('twirl_03', 'a77bff'), 'ombra-spirale': ('twirl_02', 'd3bdff'), 'ombra-lampo': ('star_08', 'eadfff'),
    'radice-viticcio': ('trace_04', '2fbf62'), 'radice-terra': ('dirt_01', '8a6238'), 'radice-cerchio': ('magic_01', '8ff0a8'),
    'cura-alone': ('light_03', '7df0a0'), 'cura-raggio': ('trace_06', 'd9ffe4'), 'cura-cuore': ('symbol_01', 'b6ffc5'),
    'scudo-cupola': ('circle_01', 'ffd76e'), 'scudo-rune': ('magic_02', 'fff0b8'), 'scudo-stella': ('star_09', 'ffe9a0'),
    'ko-fumo': ('smoke_09', 'efe4cc'), 'colpo-lampo': ('scorch_01', 'fff1c4'), 'colpo-fendente': ('slash_03', 'ffffff'),
}

# nome -> [(file, filtri ffmpeg, ritardo in ms)]: i pezzi si sommano
SOUNDS = {
    'passo':   [('bookPlace2', 'volume=0.8', 0)],
    'volo':    [('cloth1', 'volume=2', 0), ('bookPlace3', 'volume=0.5', 380)],
    'colpo':   [('knifeSlice2', 'volume=0.5,atrim=0:0.3', 0), ('chop', 'volume=1', 110), ('impactMetal_002', 'volume=0.8', 120)],
    'ko':      [('slam_02', 'volume=0.9', 0), ('lowFrequency_explosion_001', 'volume=0.7', 20)],
    'rosso':   [('thrusterFire_000', 'atrim=0:1.2,lowpass=f=4500,afade=t=in:d=0.08,afade=t=out:st=0.3:d=0.9', 0), ('explosionCrunch_000', 'volume=0.7', 90)],
    'azzurro': [('thrusterFire_002', 'atrim=0:1.1,lowpass=f=900,afade=t=in:d=0.35,afade=t=out:st=0.4:d=0.7', 0), ('splash_01', 'volume=3', 180), ('splash_02', 'volume=2.5', 420)],
    'nero':    [('forceField_001', 'asetrate=22050,aresample=44100,areverse,volume=0.5', 0), ('lowFrequency_explosion_000', 'atrim=0:1.6,afade=t=out:st=0.6:d=1', 250)],
    'verde':   [('creak2', 'volume=2', 0), ('dropLeather', 'volume=0.7', 160), ('creak3', 'volume=2', 330)],
    'cura':    [('glass_002', 'volume=0.6', 0), ('glass_005', 'volume=0.6', 130), ('bell_03', 'volume=0.5', 240)],
    'scudo':   [('forceField_003', 'volume=0.6', 0), ('metal_05', 'volume=1', 60)],
}


def find(folder, name):
    hits = sorted(os.path.join(d, f) for d, _, fs in os.walk(folder) for f in fs if f == name)
    if not hits:
        raise SystemExit(f'{name} non trovato in {folder}')
    return hits[0]


def ffmpeg(*args):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], check=True)


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    src = sys.argv[1]
    vfx, audio = os.path.join(ROOT, 'assets/kenney/vfx'), os.path.join(ROOT, 'assets/audio')
    os.makedirs(vfx, exist_ok=True)
    os.makedirs(audio, exist_ok=True)
    for name, (sprite, col) in SPRITES.items():
        # gli originali sono bianchi su fondo nero: la luminosità diventa trasparenza, il colore è quello scelto
        ffmpeg('-i', find(src, sprite + '.png'), '-f', 'lavfi', '-i', f'color=c=0x{col}:s=192x192',
               '-filter_complex', '[0]format=gray,scale=192:192:flags=lanczos[a];[1]format=rgba[c];[c][a]alphamerge',
               '-frames:v', '1', os.path.join(vfx, name + '.png'))
    for name, parts in SOUNDS.items():
        args, graph = [], []
        for i, (file, filters, delay) in enumerate(parts):
            args += ['-i', find(src, file + '.ogg')]
            graph.append(f'[{i}]aresample=44100,aformat=channel_layouts=mono,{filters},adelay={delay}[a{i}]')
        mix = ''.join(f'[a{i}]' for i in range(len(parts))) + f'amix=inputs={len(parts)}:normalize=0:duration=longest,alimiter=limit=0.8:level=1[o]'
        ffmpeg(*args, '-filter_complex', ';'.join(graph + [mix]), '-map', '[o]', '-map_metadata', '-1', '-b:a', '96k', os.path.join(audio, name + '.mp3'))
    print(f'{len(SPRITES)} sprite e {len(SOUNDS)} suoni')


if __name__ == '__main__':
    main()

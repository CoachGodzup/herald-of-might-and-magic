/* Asset: file presenti, licenze al loro posto. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const at = p => new URL('../' + p, import.meta.url),
  read = p => readFileSync(at(p), 'utf8');
/* Pagine, fogli di stile e codice del gioco (non i dati) */
const sources = () =>
  [
    'index.html',
    'battle.html',
    ...readdirSync(at('src'), { recursive: true })
      .filter(f => /\.(ts|css)$/.test(f))
      .map(f => 'src/' + f)
  ].map(read);

test('126 token in entrambe le risoluzioni', () => {
  const names = JSON.parse(read('assets/sodacan/manifest.json'))
    .creatures.flatMap(c =>
      ['nat', 'oro', 'argento', 'rosso', 'azzurro', 'nero', 'verde'].map(k => `${c.key}-${k}.png`)
    )
    .sort();
  assert.equal(names.length, 126);
  for (const dir of ['tokens', 'tokens-hd'])
    assert.deepEqual(
      readdirSync(at('assets/' + dir))
        .filter(f => f.endsWith('.png'))
        .sort(),
      names
    );
});

test("la scenografia ha tutte le rocce e i terreni che usa, e nient'altro", () => {
  const scenery = JSON.parse(read('assets/kenney/scenery.json'));
  assert.deepEqual(Object.keys(scenery).sort(), [
    'rock1',
    'rock2',
    'rock3',
    'rock4',
    'stone1',
    'stone2',
    'tile-acqua',
    'tile-bianco',
    'tile-nero',
    'tile-pietra',
    'tile-rosso',
    'tile-terra',
    'tile-verde'
  ]);
});

test("immagini e icone dell'interfaccia esistono tutte, e nessuna avanza", () => {
  const text = sources().join('\n');
  const used = new Set([...text.matchAll(/assets\/kenney\/ui\/([\w-]+\.\w+)/g)].map(m => m[1]));
  assert.deepEqual(
    [...used].sort(),
    readdirSync(at('assets/kenney/ui'))
      .filter(f => f !== 'License.txt')
      .sort()
  );
  const icons = Object.keys(JSON.parse(read('src/shared/icons.json')));
  const asked = [...text.matchAll(/data-ico="(\w+)"|icon\('(\w+)'\)/g)].map(m => m[1] || m[2]);
  assert.ok(asked.length > 12);
  for (const n of asked) assert.ok(icons.includes(n), n);
  for (const n of icons) assert.ok(new RegExp(`["']${n}["']`).test(text), n + ' non è usata');
});

test("ogni capo con un'insegna ha la sua immagine, citata nei crediti", () => {
  const used = [...read('src/shared/chief.ts').matchAll(/name: .Capo.* img: '(\w+)'/g)].map(m => m[1] + '.png').sort(),
    credits = read('CREDITS.md');
  assert.equal(used.length, 6);
  assert.deepEqual(readdirSync(at('assets/insegne')).sort(), used);
  for (const f of used) assert.ok(credits.includes('`' + f + '`'), f);
});

test('ogni pacchetto Kenney ha licenza e voce nei crediti', () => {
  const credits = read('CREDITS.md');
  for (const d of readdirSync(at('assets/kenney'), { withFileTypes: true }).filter(d => d.isDirectory())) {
    assert.ok(existsSync(at(`assets/kenney/${d.name}/License.txt`)), d.name);
    assert.ok(credits.includes(`assets/kenney/${d.name}/`), d.name + ' manca in CREDITS.md');
  }
});

test('ricoloro: il bordo e le sfumature originali non restano nelle creature con ruoli espliciti', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hornm-svg-'));
  try {
    const creatures = JSON.parse(read('assets/sodacan/manifest.json')).creatures.filter(c => c.parts);
    assert.deepEqual(creatures.map(c => c.key).sort(), [
      'albero',
      'angelo',
      'aquila',
      'arciere',
      'cavaliere',
      'cavallo',
      'centauro',
      'cinghiale',
      'fante',
      'fuciliere',
      'gigante',
      'gigante-femmina',
      'grifone',
      'leone',
      'lupo',
      'torre',
      'viverna'
    ]);
    for (const c of creatures) {
      const out = join(dir, c.key + '.svg');
      execFileSync('python3', [fileURLToPath(at('tools/sodacan.py')), 'creature', c.key, out, '--tincture', 'azure']);
      const svg = readFileSync(out, 'utf8').toLowerCase(),
        src = read('assets/sodacan/src/' + c.file);
      const azure = { chiaro: '#4286ec', medio: '#1668e2', scuro: '#1353b4', bordo: '#162e52' };
      for (const [role, inside] of Object.entries(azure))
        if (Object.values(c.parts).some(p => !p.solo_naturale && p[role]))
          assert.ok(svg.includes(inside), `${c.key}: manca ${inside}`);
      const fixedColors = new Set(
        Object.values(c.parts)
          .filter(p => p.tinta)
          .flatMap(p => {
            const roles = p.come ? c.parts[p.come] : p;
            return ['chiaro', 'medio', 'scuro', 'bordo'].flatMap(role => roles[role] || []);
          })
      );
      for (const part of Object.values(c.parts).filter(p => !p.gruppo && !p.solo_naturale && !p.tinta_per)) {
        for (const old of (part.bordo || []).filter(b => b !== azure.bordo && !fixedColors.has(b)))
          assert.ok(!svg.includes(old), `${c.key}: resta ${old}`);
      }
      const shapes = t => [...t.matchAll(/\sd="([^"]*)"/g)].map(m => m[1]);
      assert.deepEqual(shapes(svg), shapes(src.toLowerCase()), c.key + ': la geometria non cambia');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('gigantessa: capelli ramati solo in oro, per staccarli dalle foglie', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hornm-svg-'));
  try {
    for (const t of ['or', 'azure', 'naturale']) {
      const out = join(dir, t + '.svg');
      execFileSync('python3', [
        fileURLToPath(at('tools/sodacan.py')),
        'creature',
        'gigante-femmina',
        out,
        '--tincture',
        t
      ]);
      const blond = ['#dec35d', '#bca33e', '#a3861a', '#784d13', '#764e15'].filter(c =>
        readFileSync(out, 'utf8').toLowerCase().includes(c)
      ).length;
      assert.equal(blond, t === 'or' ? 0 : 5, t);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('ogni suono e sprite degli effetti usato esiste, e ha i crediti', () => {
  const page = read('src/battle/effects.ts'),
    credits = read('CREDITS.md');
  const vfx = page.slice(page.indexOf('const VFX'), page.indexOf('const FX_MS'));
  const sprites = new Set([...vfx.matchAll(/\['([\w-]+)', \d+/g)].map(m => m[1]));
  assert.deepEqual(
    [...sprites].sort(),
    readdirSync(at('assets/kenney/vfx'))
      .filter(f => f.endsWith('.png'))
      .map(f => f.slice(0, -4))
      .sort()
  );
  for (const s of ['passo', 'volo', 'colpo', 'ko', 'rosso', 'azzurro', 'nero', 'verde', 'cura', 'scudo']) {
    assert.ok(existsSync(at(`assets/audio/${s}.mp3`)), s);
    assert.ok(credits.includes('`' + s + '.mp3`'), s + ' manca in CREDITS.md');
  }
  const music = read('src/shared/audio.ts').match(/medieval[\w.-]+/)[0];
  assert.ok(existsSync(at('assets/audio/' + music)) && credits.includes(music) && credits.includes('Frank Schröter'));
});

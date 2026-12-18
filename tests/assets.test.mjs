/* Asset: file presenti, copie incorporate aggiornate, licenze al loro posto. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const at = p => new URL('../' + p, import.meta.url), read = p => readFileSync(at(p), 'utf8');

test('119 token in entrambe le risoluzioni', () => {
  const names = Object.entries(JSON.parse(read('assets/tokens.json'))).flatMap(([c, t]) => Object.keys(t).map(k => `${c}-${k}.png`)).sort();
  assert.equal(names.length, 119);
  for (const dir of ['tokens', 'tokens-hd']) assert.deepEqual(readdirSync(at('assets/' + dir)).filter(f => f.endsWith('.png')).sort(), names);
});

test('la scenografia incorporata nella plancia coincide con scenery.json', () => {
  const inline = read('mock/plancia.html').match(/^ {2}const SCENERY = (.*);$/m)[1];
  assert.equal(inline, read('assets/kenney/scenery.json'));
});

test('ogni decorazione usata dalla plancia esiste', () => {
  const page = read('mock/plancia.html'), scenery = JSON.parse(read('assets/kenney/scenery.json'));
  const props = page.slice(page.indexOf('const PROPS_BACK'), page.indexOf('const GROUND'));
  const used = [...props.matchAll(/\['(\w+)'/g)].map(m => m[1]);
  assert.ok(used.length > 30);
  const tiles = ['rosso', 'verde', 'azzurro', 'nero'].map(t => 'tile-' + t);
  for (const n of [...used, 'rock1', 'rock2', 'rock3', 'rock4', ...tiles]) assert.ok(scenery[n], n);
});

test('ogni pacchetto Kenney ha licenza e voce nei crediti', () => {
  const credits = read('CREDITS.md');
  for (const d of readdirSync(at('assets/kenney'), { withFileTypes: true }).filter(d => d.isDirectory())) {
    assert.ok(existsSync(at(`assets/kenney/${d.name}/License.txt`)), d.name);
    assert.ok(credits.includes(`assets/kenney/${d.name}/`), d.name + ' manca in CREDITS.md');
  }
});

test('i token incorporati nelle due pagine coincidono con tokens.json', () => {
  const tokens = JSON.parse(read('assets/tokens.json'));
  for (const [page, name] of [['creazione-scudo', 'SODACAN_TOKENS'], ['plancia', 'TOKENS']]) {
    const inline = read(`mock/${page}.html`).match(new RegExp(`^ {2}const ${name} = (.*);$`, 'm'))[1];
    assert.deepEqual(JSON.parse(inline), tokens, page);
  }
});

test('ricoloro: il bordo e le sfumature originali non restano nelle creature con ruoli espliciti', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hornm-svg-'));
  try {
    const creatures = JSON.parse(read('assets/sodacan/manifest.json')).creatures.filter(c => c.parts);
    assert.deepEqual(creatures.map(c => c.key).sort(), ['albero', 'angelo', 'arciere', 'cavaliere', 'cavallo', 'centauro', 'cinghiale', 'fante', 'fuciliere', 'gigante', 'grifone', 'leone', 'lupo', 'torre']);
    for (const c of creatures) {
      const out = join(dir, c.key + '.svg');
      execFileSync('python3', [fileURLToPath(at('tools/sodacan.py')), 'creature', c.key, out, '--tincture', 'azure']);
      const svg = readFileSync(out, 'utf8').toLowerCase(), src = read('assets/sodacan/src/' + c.file);
      const azure = { chiaro: '#4286ec', medio: '#1668e2', scuro: '#1353b4', bordo: '#162e52' };
      for (const [role, inside] of Object.entries(azure)) if (Object.values(c.parts).some(p => !p.solo_naturale && p[role])) assert.ok(svg.includes(inside), `${c.key}: manca ${inside}`);
      for (const part of Object.values(c.parts).filter(p => !p.gruppo && !p.solo_naturale && c.key !== 'leone')) {
        for (const old of part.bordo.filter(b => b !== azure.bordo)) assert.ok(!svg.includes(old), `${c.key}: resta ${old}`);
      }
      const shapes = t => [...t.matchAll(/\sd="([^"]*)"/g)].map(m => m[1]);
      assert.deepEqual(shapes(svg), shapes(src.toLowerCase()), c.key + ': la geometria non cambia');
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('ogni suono e sprite degli effetti usato esiste, e ha i crediti', () => {
  const page = read('mock/plancia.html'), credits = read('CREDITS.md');
  const vfx = page.slice(page.indexOf('const VFX = {'), page.indexOf('const FX_MS'));
  const sprites = new Set([...vfx.matchAll(/\['([\w-]+)', \d+/g)].map(m => m[1]));
  assert.deepEqual([...sprites].sort(), readdirSync(at('assets/kenney/vfx')).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4)).sort());
  for (const s of ['passo', 'volo', 'colpo', 'ko', 'rosso', 'azzurro', 'nero', 'verde', 'cura', 'scudo']) {
    assert.ok(existsSync(at(`assets/audio/${s}.mp3`)), s);
    assert.ok(credits.includes('`' + s + '.mp3`'), s + ' manca in CREDITS.md');
  }
  const music = read('mock/audio.js').match(/medieval[\w.-]+/)[0];
  assert.ok(existsSync(at('assets/audio/' + music)) && credits.includes(music) && credits.includes('Frank Schröter'));
});

/* Partite in due, da capo a fondo: dall'editor allo scudo della squadra 2, alla vittoria e ritorno.
   Le mosse le suggerisce l'IA del gioco, ma le fanno clic e tocchi veri, e ognuna si controlla. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, pageUrl } from './browser.mjs';

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* La pagina con i gesti di chi gioca: clic col mouse, o tocco sui telefoni */
async function player(opts) {
  const page = await browser.newPage(opts);
  const press = (x, y) => (opts.touch ? page.tapAt(x, y) : page.clickAt(x, y));
  page.press = async selector => {
    await page.settle();
    const at = await page.eval(sel => {
      const el = document.querySelector(sel);
      if (!el) throw new Error('manca ' + sel);
      // le magie scorrono di lato nella loro fila
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const b = el.getBoundingClientRect(),
        x = b.x + b.width / 2,
        y = b.y + b.height / 2;
      if (!el.contains(document.elementFromPoint(x, y))) throw new Error(sel + ' è coperto');
      return [x, y];
    }, selector);
    await press(...at);
  };
  /* Il centro della casella sullo schermo */
  page.cell = async ({ q, r }) => {
    const at = await page.eval(
      (q, r) => {
        const c = window.herald.rules.hexCenter(q, r),
          board = document.getElementById('board');
        board.scrollIntoView({ block: 'nearest' });
        const p = new DOMPoint(c.x, c.y).matrixTransform(board.getScreenCTM());
        return [p.x, p.y];
      },
      q,
      r
    );
    await press(...at);
  };
  page.textOf = sel => page.eval(s => document.querySelector(s)?.textContent.trim() ?? '', sel);
  page.active = () => page.eval(() => window.herald.rules.activeUnit()?.id ?? null);
  page.over = () => page.eval(() => !!document.getElementById('btnAgain'));
  page.lines = () => page.eval(() => document.querySelectorAll('#logList .log-line').length);
  return page;
}

/* Lo scudo di una squadra, disegnato nell'editor: forma, figura del primo campo, nome */
async function draw(page, form, creature, name) {
  await page.press(`[data-form="${form}"]`);
  await page.press('.field[data-i="0"]');
  await page.press(`#pop [data-key="c:${creature}"]`);
  await page.key('Escape');
  await page.eval(n => {
    const input = document.getElementById('houseInput');
    input.value = n;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, name);
}

/* Dall'editor alla battaglia in due */
async function setUp(page) {
  await page.goto(pageUrl('index.html'));
  await page.key('Escape'); // tutorial
  await draw(page, 'quadripartito', 'leone', 'Rossi');
  await page.press('#btnPlay');
  await page.press('#goDuo');
  assert.match(await page.textOf('#turno'), /Squadra 2/);
  await draw(page, 'bipartito', 'gigante', 'Blu');
  const load = page.nextLoad();
  await page.press('#btnPlay');
  await load;
  assert.deepEqual([await page.textOf('#houseA'), await page.textOf('#houseB')], ['Casa Rossi', 'Casa Blu']);
  assert.match(await page.eval(() => location.hash), /due=1/);
}

const seat = async page => ((await page.textOf('#hintbar .turno')).endsWith('1') ? 'A' : 'B');

/* Una mossa intera di chi ha il turno; restituisce che cosa ha fatto */
async function move(page, side) {
  const plan = await page.eval(side => {
    const G = window.herald.rules;
    G.DIFFICULTY.B = 1; // qui la squadra 2 è una persona: stessi suggerimenti della 1
    const p = G.plan(side),
      at = o => o && { q: o.q, r: o.r };
    const spell = p.spell && {
      bg: p.spell.bg,
      at: at(p.spell.tgt),
      // le magie in linea vogliono anche l'esagono che dà la direzione
      toward: p.spell.tgt.dir === undefined ? null : G.lineCells(p.spell.tgt.q, p.spell.tgt.r, p.spell.tgt.dir, 2)[1]
    };
    return { id: p.u.id, from: at(p.u), dest: p.dest.d ? at(p.dest) : null, target: at(p.target), spell };
  }, side);
  const what = `squadra ${side}: ${JSON.stringify(plan)}`;
  const mine = async () => (await page.active()) === plan.id;

  await page.cell(plan.from);
  assert.ok(await mine(), 'la pedina si sceglie, ' + what);

  // un'onda lungo il bordo non ha un secondo esagono da toccare: si passa
  if (plan.spell && plan.spell.toward !== undefined) {
    const lines = await page.lines();
    await page.press(`[data-spell="${plan.spell.bg}"]`);
    assert.ok(await page.eval(() => !!document.querySelector('.spell.armed')), 'la magia si arma, ' + what);
    await page.cell(plan.spell.at);
    if (plan.spell.toward) await page.cell({ q: plan.spell.toward[0], r: plan.spell.toward[1] });
    assert.ok((await page.lines()) > lines, 'la magia parte, ' + what);
    return 'magia';
  }

  let did = 'attesa';
  if (plan.dest && !plan.spell) {
    await page.cell(plan.dest);
    const moved = await page.eval(id => {
      const u = window.herald.rules.unitById(id);
      return { q: u.q, r: u.r };
    }, plan.id);
    assert.deepEqual(moved, plan.dest, 'la pedina si muove, ' + what);
    did = 'passo';
  }
  if (plan.target && (await mine())) {
    const lines = await page.lines();
    await page.cell(plan.target);
    assert.ok((await page.lines()) > lines, 'il colpo parte, ' + what);
    did = 'colpo';
  }
  if (!(await page.over()) && (await mine())) await page.press('#btnWait');
  return did;
}

/* Si gioca fino alla schermata di vittoria */
async function playToTheEnd(page) {
  const done = { passo: 0, colpo: 0, magia: 0, attesa: 0 },
    turns = { A: 0, B: 0 };
  let last = await seat(page);
  for (let k = 0; !(await page.over()); k++) {
    assert.ok(k < 400, 'la partita non finisce');
    const side = await seat(page);
    if (side !== last) await sleep(360); // cambio di mano: per un attimo i comandi sono fermi
    last = side;
    turns[side]++;
    done[await move(page, side)]++;
    assert.deepEqual(page.errors, []);
  }
  return { done, turns };
}

async function assertWinner(page) {
  await page.settle();
  const end = await page.eval(() => {
    const G = window.herald.rules;
    return {
      title: document.querySelector('.ov-card h2').textContent,
      text: document.querySelector('.ov-card p').textContent,
      fallen: ['A', 'B'].map(s => !G.towerOf(s).hp || !G.alive(s).length)
    };
  });
  // in due nessuno legge "Sconfitta": si festeggia chi ha vinto
  assert.ok(['Vittoria!', 'Pareggio'].includes(end.title), end.title);
  if (end.title === 'Pareggio') return;
  const [a, b] = end.fallen;
  if (a !== b) assert.match(end.text, new RegExp(`^${b ? 'Casa Rossi' : 'Casa Blu'} vince`));
  else assert.match(end.text, /^Casa (Rossi|Blu) vince/); // ai punti, dopo l'ultimo round
}

const SCREENS = {
  'col mouse': { width: 1440, height: 900 },
  'col tocco sul telefono': { width: 390, height: 844, touch: true }
};
for (const [how, screen] of Object.entries(SCREENS)) {
  test(`partita in due ${how}: dall'editor alla vittoria, poi rivincita e ritorno all'editor`, async () => {
    const page = await player({ ...screen, seed: 1 });
    await setUp(page);
    const { done, turns } = await playToTheEnd(page);
    assert.ok(turns.A > 3 && turns.B > 3, `giocano entrambi: ${JSON.stringify(turns)}`);
    assert.ok(
      done.passo + done.colpo > 0 && done.colpo > 0 && done.magia > 0,
      `passi, colpi e magie: ${JSON.stringify(done)}`
    );
    await assertWinner(page);

    await page.press('#btnAgain');
    assert.ok(!(await page.over()));
    assert.deepEqual([await page.textOf('#houseA'), await page.textOf('#houseB')], ['Casa Rossi', 'Casa Blu']);
    assert.match(await page.textOf('#roundLabel'), /Round 1/);
    assert.match(await page.textOf('#hintbar .turno'), /^Squadra [12]$/, 'si resta in due');

    await page.press('[popovertarget="menu"]');
    const load = page.nextLoad();
    await page.press('#btnEdit');
    await load;
    assert.equal(await page.eval(() => document.getElementById('houseInput').value), 'Rossi');
    assert.deepEqual(page.errors, []);
    await page.close();
  });
}

test("in due ognuno comanda solo le sue pedine, e la mano passa dall'uno all'altro", async () => {
  const page = await player({ width: 1440, height: 900, seed: 2 });
  await setUp(page);
  for (let turn = 0; turn < 4; turn++) {
    await sleep(360);
    const side = await seat(page),
      other = side === 'A' ? 'B' : 'A';
    const theirs = await page.eval(s => {
      const u = window.herald.rules.alive(s)[0];
      return { q: u.q, r: u.r };
    }, other);
    await page.cell(theirs);
    assert.equal(await page.active(), null, 'le pedine degli altri non si scelgono');
    const lines = await page.lines();
    await page.key('1');
    await page.key(' ');
    assert.equal(await page.lines(), lines, 'senza una pedina scelta non succede niente');
    await move(page, side);
    assert.equal(await seat(page), other, 'la mano passa');
  }
  assert.deepEqual(page.errors, []);
  await page.close();
});

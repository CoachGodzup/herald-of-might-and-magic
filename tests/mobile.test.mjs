/* Telefoni, con il tocco al posto del mouse: ogni bottone si vede tutto senza scorrere, niente li copre,
   e sulla battaglia non compaiono popup di testo. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, pageUrl } from './browser.mjs';

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const pack = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const QUARTERED = {
  forma: 'quadripartito',
  nome: 'Casa del Grifone Rampante',
  campi: ['leone', 'gigante', 'grifone', 'arciere'].map((cre, i) => ({
    cre,
    animale: null,
    nat: true,
    sfondo: ['rosso', 'azzurro', 'oro', 'argento'][i]
  }))
};
const PHONES = [
  [360, 640],
  [390, 844],
  [412, 915],
  [844, 390],
  [667, 375]
];

/* I bottoni visibili che escono dallo schermo o hanno qualcosa sopra */
const hidden = (page, selector) =>
  page.eval(
    (sel, width, height) => {
      const out = [];
      for (const el of document.querySelectorAll(sel)) {
        if (!el.checkVisibility({ visibilityProperty: true })) continue;
        // le magie scorrono di lato nella loro fila (la pagina no): si porta in vista quella da controllare
        const row = el.closest('.spell-row');
        if (row) row.scrollLeft += el.getBoundingClientRect().left - row.getBoundingClientRect().left;
        const b = el.getBoundingClientRect(),
          name = el.id || el.dataset.spell || el.getAttribute('aria-label') || el.textContent.trim().slice(0, 20);
        if (b.left < 0 || b.top < 0 || b.right > width + 1 || b.bottom > height + 1) {
          out.push(`${name}: fuori schermo (${Math.round(b.x)},${Math.round(b.y)})`);
          continue;
        }
        for (const [fx, fy] of [
          [0.5, 0.5],
          [0.15, 0.2],
          [0.85, 0.2],
          [0.15, 0.8],
          [0.85, 0.8]
        ]) {
          const top = document.elementFromPoint(b.x + b.width * fx, b.y + b.height * fy);
          if (!el.contains(top)) {
            out.push(`${name}: coperto da ${top?.id || top?.getAttribute('class') || top?.tagName}`);
            break;
          }
        }
      }
      return out;
    },
    selector,
    ...page.size
  );

async function battle(width, height) {
  const page = await browser.newPage({ width, height, touch: true });
  page.size = [width, height];
  await page.goto(pageUrl('battle.html', `#stemma=${pack(QUARTERED)}&seed=classico`));
  await page.settle();
  return page;
}
const select = page =>
  page.eval(() => {
    const u = window.herald.rules.ready('A')[0] || window.herald.rules.ready('B')[0];
    document
      .querySelector(`.hex[data-q="${u.q}"][data-r="${u.r}"]`)
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });

for (const [w, h] of PHONES) {
  test(`battaglia a ${w}×${h}: bottoni e magie tutti visibili, anche con una pedina scelta`, async () => {
    const page = await battle(w, h);
    // il computer può avere la prima mossa: si aspetta il proprio turno
    await page.waitFor(() => window.herald.rules.ready('A').length && !document.querySelector('.hint.ai'));
    assert.equal(await page.eval(() => document.querySelectorAll('.spell').length), 4);
    assert.deepEqual(await hidden(page, 'button'), []);
    const tops = await page.eval(() =>
      [...document.querySelectorAll('.spell')].map(b => Math.round(b.getBoundingClientRect().top))
    );
    assert.equal(new Set(tops).size, 1, 'le magie stanno su una riga sola: ' + tops);
    await select(page);
    await page.settle();
    assert.deepEqual(await hidden(page, 'button'), [], 'con la scheda della pedina aperta');
    await page.close();
  });

  test(`battaglia a ${w}×${h}: nessun bottone sopra la plancia e schede che non si accavallano`, async () => {
    const page = await battle(w, h);
    await page.waitFor(() => window.herald.rules.ready('A').length && !document.querySelector('.hint.ai'));
    await select(page);
    await page.settle();
    const bad = await page.eval(width => {
      const out = [];
      const covered = [...document.querySelectorAll('.hex')].filter(el => {
        const b = el.getBoundingClientRect();
        return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('button, .card, .hint');
      });
      if (covered.length) out.push(`${covered.length} caselle coperte`);
      const boxes = ['#spells', '#hintbar', '#unitCard', '#abil', '.side-btns'].map(s => [
        s,
        document.querySelector(s).getBoundingClientRect()
      ]);
      boxes.forEach(([a, x], i) => {
        for (const [b, y] of boxes.slice(i + 1))
          if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1)
            out.push(`${a} sopra ${b}`);
      });
      if (document.documentElement.scrollWidth > width) out.push('scroll orizzontale');
      const cut = [...document.querySelectorAll('.queue li')].filter(li => li.getBoundingClientRect().right > width);
      if (cut.length) out.push(`${cut.length} pedine della coda fuori schermo`);
      return out;
    }, w);
    assert.deepEqual(bad, []);
    await page.close();
  });
}

test('toccando una magia non si apre nessun popup: il testo va nel suggerimento', async () => {
  const page = await battle(390, 844);
  await page.waitFor(() => window.herald.rules.ready('A').length && !document.querySelector('.hint.ai'));
  const hint = () => page.eval(() => document.getElementById('hintbar').textContent);
  const popup = () =>
    page.eval(() => [...document.querySelectorAll('.tip')].some(t => t.checkVisibility({ visibilityProperty: true })));

  await page.click('[data-spell="rosso"]'); // senza pedina scelta: dice che cosa fa e perché non parte
  assert.ok(!(await popup()));
  assert.match(await hint(), /Rogo.*danno.*Scegli prima una pedina/);
  await select(page);
  await page.click('[data-spell="rosso"]'); // armata
  assert.ok(!(await popup()));
  assert.match(await hint(), /Rogo \(forza 1\).*tocca l'esagono/i);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('scorrendo le magie si arriva all’ultima, e ridisegnando la fila non torna indietro', async () => {
  const page = await battle(360, 640);
  await page.waitFor(() => window.herald.rules.ready('A').length && !document.querySelector('.hint.ai'));
  const left = () => page.eval(() => document.querySelector('.spell-row').scrollLeft);
  await page.eval(() => void (document.querySelector('.spell-row').scrollLeft = 999));
  const end = await left();
  assert.ok(end > 0, 'la fila scorre');
  await page.click('[data-spell="argento"]');
  assert.match(await page.eval(() => document.getElementById('hintbar').textContent), /Rugiada Lunare/);
  assert.equal(await left(), end);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('col tocco vero si sceglie la pedina, si arma una magia e la si lancia', async () => {
  const page = await battle(390, 844);
  await page.waitFor(() => window.herald.rules.ready('A').length && !document.querySelector('.hint.ai'));
  const tap = async selector => {
    await page.settle();
    const [x, y] = await page.eval(sel => {
      const b = document.querySelector(sel).getBoundingClientRect();
      return [b.x + b.width / 2, b.y + b.height / 2];
    }, selector);
    await page.tapAt(x, y);
  };
  const u = await page.eval(() => {
    const { q, r } = window.herald.rules.ready('A')[0];
    return { q, r };
  });
  await tap(`.hex[data-q="${u.q}"][data-r="${u.r}"]`);
  await page.waitFor(() => window.herald.rules.activeUnit());
  await tap('[data-spell="rosso"]');
  await page.waitFor(() => document.querySelector('.spell.armed'));
  await tap('.hex[data-q="4"][data-r="4"]');
  await page.waitFor(() => / lancia /.test(document.getElementById('logList').textContent));
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('la plancia sta ferma mentre si tocca: se si spostasse, il clic finirebbe su un’altra casella', async () => {
  // anche tablet e scrivania: lì la plancia si stringe o si allarga se le schede sotto cambiano altezza
  for (const [w, h] of [...PHONES, [768, 1024], [820, 1180], [1000, 700], [1100, 800], [1280, 680], [1440, 900]]) {
    const page = await battle(w, h);
    await page.waitFor(() => window.herald.rules.ready('A').length && !document.querySelector('.hint.ai'));
    const sweep = () =>
      page.eval(() => {
        const board = document.getElementById('board'),
          where = () => JSON.stringify(board.getBoundingClientRect()),
          first = where(),
          moved = [];
        // tutte le caselle: pedine con schede lunghe e corte, torri, caselle vuote e speciali
        for (const hex of [...document.querySelectorAll('.hex')]) {
          const { q, r } = hex.dataset;
          document
            .querySelector(`.hex[data-q="${q}"][data-r="${r}"]`)
            .dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
          if (where() !== first) moved.push(q + ',' + r);
        }
        return moved.slice(0, 5);
      });
    assert.deepEqual(await sweep(), [], `${w}×${h}, nessuna pedina scelta`);
    await select(page);
    assert.deepEqual(await sweep(), [], `${w}×${h}, con una pedina scelta`);
    await page.close();
  }
});

test('editor sui telefoni: bottoni visibili, e le scelte dei popup si raggiungono', async () => {
  for (const [w, h] of PHONES) {
    const page = await browser.newPage({ width: w, height: h, touch: true });
    page.size = [w, h];
    await page.goto(pageUrl('index.html'));
    const size = `${w}×${h}`;
    await page.settle();
    assert.deepEqual(await hidden(page, '#tut button'), [], size + ': tutorial');
    await page.key('Escape');
    assert.deepEqual(await hidden(page, 'button'), [], size + ': scudo');
    for (const opener of ['.field[data-i="0"]', '.chief']) {
      await page.click(opener);
      await page.settle();
      const lost = await page.eval(() =>
        [...document.querySelectorAll('#pop button')]
          .filter(el => {
            if (!el.checkVisibility()) return false;
            el.scrollIntoView({ block: 'nearest' });
            const b = el.getBoundingClientRect(),
              top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
            return !el.contains(top);
          })
          .map(el => el.getAttribute('aria-label') || el.textContent.trim().slice(0, 20))
      );
      assert.deepEqual(lost, [], `${size}: popup di ${opener}`);
      await page.key('Escape');
    }
    await page.click('#btnPlay');
    await page.settle();
    assert.deepEqual(await hidden(page, '#modes button'), [], size + ': come giocare');
    assert.deepEqual(page.errors, []);
    await page.close();
  }
});

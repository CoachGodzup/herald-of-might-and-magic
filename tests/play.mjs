/* Gioca una partita intera sulla plancia con mosse deterministiche e ne restituisce il registro.
   policy 'wait': la squadra 1 attende sempre; 'fight': prova magie, attacchi e movimenti in ordine fisso. */
export const playGame = (page, policy, maxRounds = 12) => page.eval(async (policy, maxRounds) => {
  const list = document.getElementById('logList');
  const log = [];
  let last = null, tail = null;
  const collect = () => {                       // il registro tiene 80 righe: si accumula a ogni passo
    if (list.lastElementChild === tail) return;
    tail = list.lastElementChild;
    const now = [...list.children].map(e => e.textContent.trim());
    let k = 0;
    if (last) for (k = Math.min(last.length, now.length); k > 0; k--) if (last.slice(-k).every((t, i) => t === now[i])) break;
    log.push(...now.slice(k));
    last = now;
  };
  const hexClick = (q, r) => document.querySelector(`.hex[data-q="${q}"][data-r="${r}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  const press = (key, code) => document.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true }));
  const over = () => document.querySelector('#btnAgain');
  const mine = () => { const b = document.getElementById('btnWait'); return b && !b.disabled; };
  const sweep = () => { for (let q = 8; q >= 0; q--) for (let r = 0; r < 9; r++) { if (!mine() || over()) return; hexClick(q, r); collect(); } };
  const end = performance.now() + 60000;
  while (!over()) {
    if (performance.now() > end) throw new Error('partita troppo lunga');
    if (+document.getElementById('roundLabel').textContent.match(/\d+/)[0] > maxRounds) break;
    if (mine()) {
      if (policy === 'fight') {
        for (const k of ['1', '2']) { press(k, 'Digit' + k); sweep(); press('Escape', 'Escape'); if (!mine() || over()) break; }
      }
      if (mine() && !over()) press(' ', 'Space');
    } else await new Promise(r => setTimeout(r, 1));
    collect();
  }
  collect();
  return { log, result: document.querySelector('#overlay h2')?.textContent || null };
}, policy, maxRounds);

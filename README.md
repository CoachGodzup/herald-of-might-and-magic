# Herald of Might and Magic

> Titolo di lavoro — tattico a turni su griglia esagonale isometrica, schermaglia 1v1 nel browser (desktop), senza installazione.

Disegni uno **scudo araldico** e quello che disegni scende in campo: ogni **figura** schiera due pedine, il suo **colore** dà un piccolo vantaggio e un piccolo svantaggio, lo **sfondo** è la magia, e il **capo** (la fascia in cima, facoltativa) aiuta tutto l'esercito in cambio di 1 di salute a pedina. Vince chi **abbatte la torre** dell'altra casata o ne elimina le pedine.

**Stato attuale: bozza 0.6**, due pagine giocabili senza dipendenze, collegate tra loro.

## Mock interattivi

Si aprono direttamente nel browser (doppio clic sul file):

| File | Cosa fa |
|---|---|
| [`mock/creazione-scudo.html`](mock/creazione-scudo.html) | **Editor dello scudo**: si clicca un campo e si scelgono figura, colore e sfondo. Tre forme: 3 figure uguali, 2 + 2, oppure 4 diverse. Ogni scudo a caso ha un **seme**: riscriverlo lo rigenera uguale. |
| [`mock/campioni.html`](mock/campioni.html) | **Battaglia** contro il computer o in due sullo stesso schermo: pedine con poca salute, spinte e urti, magie con una riserva di mana, una torre per squadra. Avversario e mappa generati da un seed riutilizzabile (`#seed=...`). Regole in `mock/campioni.js`. |

**Sono collegati**: nell'editor il pulsante **Gioca** salva lo stemma e apre la battaglia con la compagnia appena creata; dalla battaglia **Modifica scudo** (nel menu e a fine partita) riporta all'editor con lo stemma corrente. Lo stesso collegamento funziona anche via `localStorage` (ultimo stemma salvato).

Per avviarli in locale c'è un `Makefile`: `make start` apre il server su `http://localhost:8000` e l'editor nel browser (`make stop` lo ferma); `make serve` lo avvia in primo piano. `make help` elenca anche test e bilanciamento.

La prima versione della battaglia, con le truppe numerate, è nel tag git `plancia-classica`.

## Documentazione

- [`DESIGN.md`](DESIGN.md) — regole, creature, magie, interfaccia e fonti dei disegni.
- [`EQUILIBRIO.md`](EQUILIBRIO.md) — percentuali di vittoria misurate con il simulatore.
- [`CREDITS.md`](CREDITS.md) — autori, fonti e **licenze degli asset** grafici (bestiario in stile Sodacan: CC BY-SA, CC0, CC BY).

## Contenuti

```
DESIGN.md                        # documento di design (bozza 0.6)
EQUILIBRIO.md                    # misure del bilanciamento
CREDITS.md                       # crediti e licenze degli asset
mock/creazione-scudo.html        # mock standalone dell'editor dello stemma
mock/campioni.html               # mock standalone della battaglia
mock/campioni.js                 # le regole, senza grafica
mock/capo.js                     # la fascia in cima allo scudo, disegnata per entrambe le pagine
assets/insegne/                  # insegne dei capi, da stemmi di Wikimedia Commons (tools/build-insegne.py)
mock/tokens.css, mock/base.css   # colori e fondamenta comuni
mock/components.css, mock/icone.js  # finestre, pulsanti e icone condivisi
mock/battle.css, mock/editor.css # lo stile proprio di ciascuna pagina
assets/sodacan/                  # SVG sorgente Sodacan + manifest (autori, licenze)
assets/tokens/                   # 126 token PNG (17 creature + gigantessa × 6 tinte + al naturale)
assets/tokens-hd/                # gli stessi token a 512px, per lo scudo gigante dell'editor
assets/kenney/                   # effetti delle magie, rocce, terreno, cornici e pulsanti (Kenney, CC0)
tools/sodacan.py                 # ricoloro SVG con le palette Sodacan
tools/build-bestiary-tokens.py   # genera i token del bestiario
tools/build-scenery.py           # estrae rocce e terreno della battaglia dall'Hexagon Pack
tools/build-ui.py                # prepara cornici, pulsanti e icone dai pacchetti Kenney
tools/build-fx.py                # prepara animazioni delle magie e suoni dai pacchetti originali
tools/balance.mjs                # misura l'equilibrio di creature, forme, colori, capi e magie simulando partite
assets/audio/                    # musica (Frank Schröter, CC BY 4.0) e suoni (CC0)
tests/                           # test automatici dei mock (Node + Chrome)
.opencode/agents/sodacan.md      # agente di ricoloro
.claude/agents/bilanciamento.md  # agente di bilanciamento (creature e magie, con tools/balance.mjs)
```

## Test

```
node --test --test-timeout=300000 tests/*.test.mjs
```

Servono **Node 22+** e **Chrome** (altro percorso: `CHROME_PATH=...`), nessuna dipendenza da installare. I test aprono i mock in un Chrome invisibile e usano clic e tasti veri.

| File | Cosa controlla |
|---|---|
| `tests/editor.test.mjs` | scelte nel popup, vantaggi dei colori, tutorial, regole dello scudo, scudi salvati in passato, tastiera, passaggio alla battaglia e ritorno |
| `tests/campioni.test.mjs` | le regole sul motore: spinte, acqua, magie, capi, torri, mappe, vittoria; partite intere nella pagina |
| `tests/battle.test.mjs` | la pagina della battaglia: movimento, scheda, due giocatori, magie, menu, impaginazione a 4 dimensioni, zoom, suoni, fine partita |
| `tests/duo.test.mjs` | partite in due da capo a fondo, col mouse e col tocco: dall'editor allo scudo della squadra 2, alla vittoria, rivincita e ritorno |
| `tests/mobile.test.mjs` | telefoni col tocco: bottoni e magie tutti raggiungibili, niente sopra la plancia, nessun popup di testo |
| `tests/random.test.mjs` | centinaia di clic a caso su plancia, fuori, bottoni e tasti: nessun errore e partita sempre in uno stato possibile |
| `tests/assets.test.mjs` | token, ricoloro, terreno incorporato, effetti, suoni, licenze e crediti |

Il controllo statico è `npm run lint` (ESLint; prima serve `npm install`).

Per i valori: `node tools/balance.mjs 400` fa giocare l'IA contro sé stessa e stampa le percentuali di vittoria di creature, forme, colori, capi e magie, più durata e modo in cui finiscono le partite. È lento: con 400 partite per voce ci vogliono diversi minuti.

## Licenze

- **Asset grafici** (bestiario, 17 creature): SVG in **stile Sodacan** da Wikimedia Commons — Ashoppio, Sodacan e Heralder (CC BY-SA 4.0 / 3.0), LuminousityLotusWiki (CC0), Eugenio Hansen, OFS (CC BY-SA 3.0), CoachGodzup (CC BY 4.0, biscione e albero), Glasshouse (CC BY-SA 3.0), Doc Taxon (CC BY-SA 4.0, gigantessa), Wowthatsmeow (CC BY-SA 4.0) — ricolorati con le palette Sodacan (3 sfumature Inside + Outline; palette non comune per dettagli e *al naturale*). I derivati CC BY-SA restano CC BY-SA. Effetti e scenografia: **Kenney** (Particle Pack, Hexagon Pack), CC0. Dettagli in [`CREDITS.md`](CREDITS.md).
- **Codice e documentazione**: nessuna licenza ancora scelta; tutti i diritti riservati all'autore del repository.

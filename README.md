# Herald of Might and Magic

> Titolo di lavoro — tattico a turni su griglia esagonale isometrica, schermaglia 1v1 nel browser (desktop), senza installazione.

Disegni uno **scudo araldico** e quello che disegni scende in campo: ogni **figura** è una truppa, il suo **colore** dà un piccolo vantaggio e un piccolo svantaggio, lo **sfondo** è la magia, e il **capo** (la fascia in cima, facoltativa) aiuta tutto l'esercito in cambio del 20% della salute. Vince chi **abbatte la torre** dell'altra casata.

**Stato attuale: bozza 0.6**, due pagine giocabili senza dipendenze, collegate tra loro.

## Mock interattivi

Si aprono direttamente nel browser (doppio clic sul file):

| File | Cosa fa |
|---|---|
| [`mock/creazione-scudo.html`](mock/creazione-scudo.html) | **Editor dello scudo**: si clicca un campo e si scelgono figura, colore e sfondo. Tre forme: 3 truppe uguali, 2 + 2, oppure 4 diverse. Ogni scudo a caso ha un **seme**: riscriverlo lo rigenera uguale. |
| [`mock/plancia.html`](mock/plancia.html) | **Battaglia** contro il computer o in due sullo stesso schermo: truppe numerate, una torre per squadra, magie con una riserva di mana. Avversario e mappa generati da un seed riutilizzabile (`#seed=...`). |
| [`mock/campioni.html`](mock/campioni.html) | **Prototipo Campioni**: una pedina per figura con poca salute, spinte e urti, e si sceglie chi muovere. Usa l'ultimo scudo salvato; i colori delle figure danno un piccolo vantaggio e svantaggio, e capi e magie funzionano. Regole in `mock/campioni.js`, prove con `node tools/campioni.mjs`. |

**Sono collegati**: nell'editor il pulsante **Gioca** salva lo stemma e apre la plancia con la compagnia appena creata; dalla plancia **Modifica scudo** (nel menu e a fine partita) riporta all'editor con lo stemma e la compagnia correnti. Lo stesso collegamento funziona anche via `localStorage` (ultimo stemma salvato). Per l'editor in modalità Campioni si può usare `?campioni` oppure `?modalita=campioni`; di default (o con `?modalita=plancia`) vale la plancia classica.

Per avviarli in locale c'è un `Makefile`: `make start` apre il server su `http://localhost:8000` e l'editor nel browser (`make stop` lo ferma); `make serve` lo avvia in primo piano. `make help` elenca anche test, golden e bilanciamento.

## Documentazione

- [`DESIGN.md`](DESIGN.md) — regole, creature, magie, equilibrio misurato, interfaccia e fonti dei disegni.
- [`CREDITS.md`](CREDITS.md) — autori, fonti e **licenze degli asset** grafici (bestiario in stile Sodacan: CC BY-SA, CC0, CC BY).

## Contenuti

```
DESIGN.md                        # documento di design (bozza 0.6)
CREDITS.md                       # crediti e licenze degli asset
mock/creazione-scudo.html        # mock standalone dell'editor dello stemma
mock/plancia.html                # mock standalone della plancia di gioco
mock/capo.js                     # la fascia in cima allo scudo, disegnata per entrambe le pagine
assets/insegne/                  # insegne dei capi, da stemmi di Wikimedia Commons (tools/build-insegne.py)
mock/ui.css, mock/icone.js       # aspetto condiviso dalle due pagine: finestre, pulsanti, icone
assets/sodacan/                  # SVG sorgente Sodacan + manifest (autori, licenze)
assets/tokens/                   # 126 token PNG (17 creature + gigantessa × 6 tinte + al naturale)
assets/tokens-hd/                # gli stessi token a 512px, per lo scudo gigante dell'editor
assets/kenney/                   # effetti delle magie, rocce, terreno, cornici e pulsanti (Kenney, CC0)
tools/sodacan.py                 # ricoloro SVG con le palette Sodacan
tools/build-bestiary-tokens.py   # genera i token del bestiario
tools/build-scenery.py           # estrae rocce e terreno della plancia dall'Hexagon Pack
tools/build-ui.py                # prepara cornici, pulsanti e icone dai pacchetti Kenney
tools/build-fx.py                # prepara animazioni delle magie e suoni dai pacchetti originali
tools/balance.mjs                # misura l'equilibrio di creature, magie, forme e stili simulando partite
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
| `tests/editor.test.mjs` | scelte nel popup, vantaggi dei colori, tutorial, regole dello scudo, scudi salvati in passato, tastiera, passaggio alla plancia e ritorno |
| `tests/plancia.test.mjs` | 4 partite intere confrontate riga per riga con `tests/golden/`, torri, movimento, terreno, zoom, suoni, comandi, magie, menu, impaginazione a 4 dimensioni con 2 e 4 magie |
| `tests/balance.test.mjs` | tutte le regole sul motore vero, valori uguali nelle due pagine, creature, colori, capi, forme, stili e magie tra 36% e 64% di vittorie |
| `tests/campioni.test.mjs` | il prototipo: spinte, acqua, presa, stordimento, alternanza, partite intere nella pagina |
| `tests/assets.test.mjs` | token, ricoloro, terreno incorporato, effetti, suoni, licenze e crediti |

Per i valori: `node tools/balance.mjs creature 200` (oppure `colori`, `capi`, `assalti`, `scudi`, `mappe`, `magie`, `forme`, `stili`) fa giocare l'IA contro sé stessa e stampa le percentuali di vittoria. `--stat '{"leone":{"forza":4}}'` e `--vals '{"rosso":[8,10,13]}'` provano valori diversi senza toccare i file.

Le partite di riferimento segnalano ogni cambio alle regole. Se il cambio è voluto: `UPDATE_GOLDEN=1 node --test tests/plancia.test.mjs`, poi si controlla il diff di `tests/golden/`.

## Licenze

- **Asset grafici** (bestiario, 17 creature): SVG in **stile Sodacan** da Wikimedia Commons — Ashoppio, Sodacan e Heralder (CC BY-SA 4.0 / 3.0), LuminousityLotusWiki (CC0), Eugenio Hansen, OFS (CC BY-SA 3.0), CoachGodzup (CC BY 4.0, biscione e albero), Glasshouse (CC BY-SA 3.0), Doc Taxon (CC BY-SA 4.0, gigantessa), Wowthatsmeow (CC BY-SA 4.0) — ricolorati con le palette Sodacan (3 sfumature Inside + Outline; palette non comune per dettagli e *al naturale*). I derivati CC BY-SA restano CC BY-SA. Effetti e scenografia: **Kenney** (Particle Pack, Hexagon Pack), CC0. Dettagli in [`CREDITS.md`](CREDITS.md).
- **Codice e documentazione**: nessuna licenza ancora scelta; tutti i diritti riservati all'autore del repository.

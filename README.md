# Herald of Might and Magic

> Titolo di lavoro — tattico a turni su griglia esagonale isometrica, schermaglia 1v1 nel browser, su computer e telefono.

Disegni uno **scudo araldico** e quello che disegni scende in campo: ogni **figura** schiera due pedine, il suo **colore** dà un piccolo vantaggio e un piccolo svantaggio, lo **sfondo** è la magia, e il **capo** (la fascia in cima, facoltativa) aiuta tutto l'esercito in cambio di 1 di salute a pedina. Vince chi **abbatte la torre** dell'altra casata o ne elimina le pedine.

**Stato attuale: bozza 0.6**. TypeScript e Vite, nessuna libreria nel gioco.

## Si gioca qui

**<https://coachgodzup.github.io/herald-of-might-and-magic/>**

| Pagina | Cosa fa |
|---|---|
| [`index.html`](index.html) | **Editor dello scudo**: si clicca un campo e si scelgono figura, colore e sfondo. Tre forme: 3 figure uguali, 2 + 2, oppure 4 diverse. Ogni scudo a caso ha un **seme**: riscriverlo lo rigenera uguale. |
| [`battle.html`](battle.html) | **Battaglia** contro il computer o in due sullo stesso schermo: pedine con poca salute, spinte e urti, magie con una riserva di mana, una torre per squadra. Avversario e mappa generati da un seed riutilizzabile (`#seed=...`). |

**Gioca** salva lo stemma e apre la battaglia; **Modifica scudo** (nel menu e a fine partita) riporta all'editor. Lo scudo viaggia nell'indirizzo, quindi un link basta a condividerlo.

La prima versione della battaglia, con le truppe numerate, è nel tag git `plancia-classica`.

## In locale

Servono **Node 22.18+** e, per i test, **Chrome**.

```
npm install
npm run dev        # gioco in locale, si aggiorna a ogni modifica
npm run build      # controllo dei tipi e sito in dist/
npm test           # costruisce il sito ed esegue tutti i test
npm run lint
npm run balance    # simulatore del bilanciamento
```

## Documentazione

- [`DESIGN.md`](DESIGN.md) — regole, creature, magie, interfaccia e fonti dei disegni.
- [`EQUILIBRIO.md`](EQUILIBRIO.md) — percentuali di vittoria misurate con il simulatore.
- [`CREDITS.md`](CREDITS.md) — autori, fonti e **licenze degli asset** grafici (bestiario in stile Sodacan: CC BY-SA, CC0, CC BY).

## Contenuti

```
DESIGN.md                        # documento di design (bozza 0.6)
EQUILIBRIO.md                    # misure del bilanciamento
CREDITS.md                       # crediti e licenze degli asset
index.html, battle.html          # le due pagine: editor e battaglia
src/core/                        # le regole, senza grafica: creature, magie, mappe, partita, computer
src/battle/, src/editor/         # il codice di ciascuna pagina
src/shared/                      # stemmi, icone, suoni e salvataggi usati da entrambe
src/styles/                      # colori, componenti e stile delle pagine
public/                          # reindirizzamenti dai vecchi indirizzi
assets/insegne/                  # insegne dei capi, da stemmi di Wikimedia Commons (tools/build-insegne.py)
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
tests/                           # test automatici (Node + Chrome)
.opencode/agents/sodacan.md      # agente di ricoloro
.claude/agents/bilanciamento.md  # agente di bilanciamento (creature e magie, con tools/balance.mjs)
```

## Test

`npm test` costruisce il sito e lo prova in un Chrome invisibile, con clic, tocchi e tasti veri (altro percorso di Chrome: `CHROME_PATH=...`). Le regole si provano anche da sole, senza browser.

| File | Cosa controlla |
|---|---|
| `tests/editor.test.mjs` | scelte nel popup, vantaggi dei colori, tutorial, regole dello scudo, scudi salvati in passato, tastiera, passaggio alla battaglia e ritorno |
| `tests/golden.test.mjs` | 200 partite campione: ogni mossa, danno e riga del registro come prima |
| `tests/rules.test.mjs` | le regole sul motore: spinte, acqua, magie, capi, torri, mappe, vittoria; partite intere nella pagina |
| `tests/battle.test.mjs` | la pagina della battaglia: movimento, scheda, due giocatori, magie, menu, impaginazione a 4 dimensioni, zoom, suoni, fine partita |
| `tests/duo.test.mjs` | partite in due da capo a fondo, col mouse e col tocco: dall'editor allo scudo della squadra 2, alla vittoria, rivincita e ritorno |
| `tests/mobile.test.mjs` | telefoni col tocco: bottoni e magie tutti raggiungibili, niente sopra la plancia, nessun popup di testo |
| `tests/random.test.mjs` | centinaia di clic a caso su plancia, fuori, bottoni e tasti: nessun errore e partita sempre in uno stato possibile |
| `tests/assets.test.mjs` | token, ricoloro, terreno, effetti, suoni, licenze e crediti |

Il controllo statico è `npm run lint` (ESLint).

Per i valori: `node tools/balance.mjs 400` fa giocare l'IA contro sé stessa e stampa le percentuali di vittoria di creature, forme, colori, capi e magie, più durata e modo in cui finiscono le partite. È lento: con 400 partite per voce ci vogliono diversi minuti.

## Licenze

- **Asset grafici** (bestiario, 17 creature): SVG in **stile Sodacan** da Wikimedia Commons — Ashoppio, Sodacan e Heralder (CC BY-SA 4.0 / 3.0), LuminousityLotusWiki (CC0), Eugenio Hansen, OFS (CC BY-SA 3.0), CoachGodzup (CC BY 4.0, biscione e albero), Glasshouse (CC BY-SA 3.0), Doc Taxon (CC BY-SA 4.0, gigantessa), Wowthatsmeow (CC BY-SA 4.0) — ricolorati con le palette Sodacan (3 sfumature Inside + Outline; palette non comune per dettagli e *al naturale*). I derivati CC BY-SA restano CC BY-SA. Effetti e scenografia: **Kenney** (Particle Pack, Hexagon Pack), CC0. Dettagli in [`CREDITS.md`](CREDITS.md).
- **Codice e documentazione**: nessuna licenza ancora scelta; tutti i diritti riservati all'autore del repository.

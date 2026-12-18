# Herald of Might and Magic

> Titolo di lavoro — tattico a turni su griglia esagonale isometrica, schermaglia 1v1 nel browser (desktop), senza installazione.

Scegli uno **stemma** (semplice, bipartito o quadripartito): ogni campo ha un **animale** (una delle 16 creature del bestiario in stile Sodacan), il suo **colore** (una tinta o *al naturale*) e uno **sfondo libero** che è la **magia** del campo (offensiva se smalto, difensiva se metallo; unica regola: non lo stesso colore dell'animale). Il colore dell'animale decide i contrasti degli attacchi delle tue pedine; lo sfondo decide l'incantesimo. Schiera fino a 8 creature, lascia vuoti gli slot per potenziare le magie e sconfiggi tutte le creature nemiche.

**Stato attuale: bozza 0.5** — documento di design e due mock interattivi autonomi, senza dipendenze, collegati tra loro.

## Mock interattivi

Si aprono direttamente nel browser (doppio clic sul file):

| File | Cosa fa |
|---|---|
| [`mock/creazione-scudo.html`](mock/creazione-scudo.html) | **Editor dello stemma (v0.5)**: uno scudo gigante da cliccare. Ogni campo apre un popup con animale, colore, sfondo (= magia) e pedine; sotto lo scudo solo nome, forma, scudo a caso e *Gioca*. |
| [`mock/plancia.html`](mock/plancia.html) | **Plancia di gioco (v0.5)**: schermaglia completa giocabile contro un'IA semplice sulla mappa *Passo delle Rocche*, con **avversario generato da seed** riutilizzabile (`#seed=...`; `classico` = 4 Grifoni d'argento + 4 Cinghiali neri) — movimento, attacchi, ritorsioni, abilità, incantesimi con effetti Kenney, Carica, barriera, stati, caselle smalti con bonus, squadre 1/2 e barra dell'equilibrio, vittoria/sconfitta. |

**Sono collegati**: nell'editor il pulsante **Gioca** salva lo stemma e apre la plancia con la compagnia appena creata; dalla plancia **Modifica scudo** (nel menu e a fine partita) riporta all'editor con lo stemma e la compagnia correnti. Lo stesso collegamento funziona anche via `localStorage` (ultimo stemma salvato).

## Documentazione

- [`DESIGN.md`](DESIGN.md) — documento di design completo: sistema araldico e ruota dei contrasti, creature, compagnia, battaglia, magie, interfaccia, architettura, bilanciamento, rischi, roadmap, glossario.
- [`CREDITS.md`](CREDITS.md) — autori, fonti e **licenze degli asset** grafici (bestiario in stile Sodacan: CC BY-SA, CC0, CC BY).

## Contenuti

```
DESIGN.md                        # documento di design (bozza 0.5)
CREDITS.md                       # crediti e licenze degli asset
mock/creazione-scudo.html        # mock standalone dell'editor dello stemma
mock/plancia.html                # mock standalone della plancia di gioco
assets/sodacan/                  # SVG sorgente Sodacan + manifest (autori, licenze)
assets/tokens/                   # 112 token PNG (16 creature × 6 tinte + al naturale)
assets/tokens-hd/                # gli stessi token a 512px, per lo scudo gigante dell'editor
assets/kenney/                   # effetti delle magie e scenografia della plancia (Kenney, CC0)
tools/sodacan.py                 # ricoloro SVG con le palette Sodacan
tools/build-bestiary-tokens.py   # genera i token del bestiario
tools/build-scenery.py           # estrae scenografia e caselle della plancia dall'Hexagon Pack
tools/build-fx.py                # prepara animazioni delle magie e suoni dai pacchetti originali
tools/balance.mjs                # misura l'equilibrio di magie e animali simulando partite
assets/audio/                    # musica (Frank Schröter, CC BY 4.0) e suoni (CC0)
tests/                           # test automatici dei mock (Node + Chrome)
.opencode/agents/sodacan.md      # agente di ricoloro
.claude/agents/bilanciamento.md  # agente di bilanciamento (creature e magie, con tools/balance.mjs)
```

## Test

```
node --test --test-timeout=120000 tests/*.test.mjs
```

Servono **Node 22+** e **Chrome** (altro percorso: `CHROME_PATH=...`), nessuna dipendenza da installare. I test aprono i mock in un Chrome invisibile e usano clic e tasti veri.

| File | Cosa controlla |
|---|---|
| `tests/editor.test.mjs` | scelte nel popup, ruota dei contrasti, tutorial, regole dello scudo, limite dei Punti Arma, tastiera, passaggio alla plancia e ritorno |
| `tests/plancia.test.mjs` | 4 partite intere confrontate riga per riga con `tests/golden/`, zoom, caselle per seed, suoni, comandi, magie, menu, impaginazione a 4 dimensioni con 2 e 4 magie |
| `tests/balance.test.mjs` | valori delle magie uguali nelle due pagine, cura ad area, nessuna magia fuori dal 40–60% di vittorie |
| `tests/assets.test.mjs` | token, ricoloro, scenografia incorporata, effetti, suoni, licenze e crediti |

Per ritoccare le magie: `node tools/balance.mjs 400` fa giocare l'IA contro sé stessa e stampa le percentuali di vittoria; `--vals '{"rosso":[2,4,5,7,8]}'` prova valori diversi senza toccare i file. Per gli animali: `node tools/balance.mjs creature 400`, con `--stat '{"viverna":{"forza":7}}'`.

Le partite di riferimento segnalano ogni cambio alle regole. Se il cambio è voluto: `UPDATE_GOLDEN=1 node --test tests/plancia.test.mjs`, poi si controlla il diff di `tests/golden/`.

## Licenze

- **Asset grafici** (bestiario, 16 creature): SVG in **stile Sodacan** da Wikimedia Commons — Ashoppio, Sodacan e Heralder (CC BY-SA 4.0 / 3.0), LuminousityLotusWiki (CC0), Eugenio Hansen, OFS (CC BY-SA 3.0), CoachGodzup (CC BY 4.0, biscione e albero), Glasshouse (CC BY-SA 3.0), Wowthatsmeow (CC BY-SA 4.0) — ricolorati con le palette Sodacan (3 sfumature Inside + Outline; palette non comune per dettagli e *al naturale*). I derivati CC BY-SA restano CC BY-SA. Effetti e scenografia: **Kenney** (Particle Pack, Hexagon Pack), CC0. Dettagli in [`CREDITS.md`](CREDITS.md).
- **Codice e documentazione**: nessuna licenza ancora scelta; tutti i diritti riservati all'autore del repository.

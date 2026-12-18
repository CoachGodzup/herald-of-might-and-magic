# Herald of Might and Magic

> Titolo di lavoro — tattico a turni su griglia esagonale isometrica, schermaglia 1v1 nel browser (desktop), senza installazione.

Scegli uno **stemma** (semplice, bipartito o quadripartito): ogni campo ha un **animale** (una delle 7 creature del bestiario in stile Sodacan), il suo **colore** (una tinta o *al naturale*) e uno **sfondo libero** che è la **magia** del campo (offensiva se smalto, difensiva se metallo; unica regola: non lo stesso colore dell'animale). Il colore dell'animale decide i contrasti degli attacchi delle tue pedine; lo sfondo decide l'incantesimo. Schiera fino a 8 creature, lascia vuoti gli slot per potenziare le magie e sconfiggi tutte le creature nemiche.

**Stato attuale: bozza 0.5** — documento di design e due mock interattivi autonomi, senza dipendenze, collegati tra loro.

## Mock interattivi

Si aprono direttamente nel browser (doppio clic sul file):

| File | Cosa fa |
|---|---|
| [`mock/creazione-scudo.html`](mock/creazione-scudo.html) | **Editor dello stemma (v0.5)**: uno scudo gigante da cliccare. Ogni campo apre un popup con animale, colore, sfondo (= magia) e pedine; sotto lo scudo solo nome, forma, scudo a caso e *Gioca*. |
| [`mock/plancia.html`](mock/plancia.html) | **Plancia di gioco (v0.5)**: schermaglia completa giocabile contro un'IA semplice sulla mappa *Passo delle Rocche*, con **avversario generato da seed** riutilizzabile (`#seed=...`; `classico` = 4 Grifoni d'argento + 4 Cinghiali neri) — movimento, attacchi, ritorsioni, abilità, incantesimi con effetti Kenney, Carica, barriera, stati, caselle smalti con bonus, squadre 1/2 e barra dell'equilibrio, vittoria/sconfitta. |

**Sono collegati**: nell'editor il pulsante **Gioca** salva lo stemma e apre la plancia con la compagnia appena creata; dalla plancia **✎ Modifica stemma** (in alto, nel menu di fine partita e a fondo pagina) riporta all'editor con lo stemma e la compagnia correnti. Lo stesso collegamento funziona anche via `localStorage` (ultimo stemma salvato).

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
assets/tokens/                   # 49 token PNG (7 creature × 6 tinte + al naturale)
assets/tokens-hd/                # gli stessi token a 512px, per lo scudo gigante dell'editor
assets/kenney/                   # sprite effetti magie (Kenney Particle Pack, CC0)
tools/sodacan.py                 # ricoloro SVG con le palette Sodacan
tools/build-bestiary-tokens.py   # genera i token del bestiario
.opencode/agents/sodacan.md      # agente di ricoloro
```

## Licenze

- **Asset grafici** (bestiario, 7 creature): SVG in **stile Sodacan** da Wikimedia Commons — Ashoppio e Sodacan (CC BY-SA 4.0 / 3.0), LuminousityLotusWiki (CC0), Eugenio Hansen, OFS (CC BY-SA 3.0), CoachGodzup (CC BY 4.0, biscione) — ricolorati con le palette Sodacan (3 sfumature Inside + Outline; palette non comune per dettagli e *al naturale*). I derivati CC BY-SA restano CC BY-SA. Effetti magie: **Kenney Particle Pack**, CC0. Dettagli in [`CREDITS.md`](CREDITS.md).
- **Codice e documentazione**: nessuna licenza ancora scelta; tutti i diritti riservati all'autore del repository.

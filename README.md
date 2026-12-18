# Herald of Might and Magic

> Titolo di lavoro — tattico a turni su griglia esagonale isometrica, schermaglia 1v1 nel browser (desktop), senza installazione.

Scegli uno **stemma** (semplice, bipartito o quadripartito): ogni campo ha un **animale** (creatura araldica), il suo **colore** (una tinta o *al naturale*) e uno **sfondo a contrasto** che è la **magia** del campo (offensiva se smalto, difensiva se metallo). Il colore dell'animale decide i contrasti degli attacchi delle tue pedine; lo sfondo decide l'incantesimo. Schiera fino a 8 creature, lascia vuoti gli slot per potenziare le magie e sconfiggi tutte le creature nemiche.

**Stato attuale: bozza 0.5** — documento di design e due mock interattivi autonomi, senza dipendenze, collegati tra loro.

## Mock interattivi

Si aprono direttamente nel browser (doppio clic sul file):

| File | Cosa fa |
|---|---|
| [`mock/creazione-scudo.html`](mock/creazione-scudo.html) | **Editor dello stemma (v0.5)**: forma, animale, colore dell'animale, sfondo a contrasto = magia; scudo disegnato in tempo reale, Punti Arma, livelli delle magie. |
| [`mock/plancia.html`](mock/plancia.html) | **Plancia di gioco (v0.5)**: schermaglia completa giocabile contro un'IA semplice sulla mappa *Passo delle Rocche* — movimento, attacchi, ritorsioni, abilità, incantesimi, Carica, barriera, stati, vittoria/sconfitta. |

**Sono collegati**: nell'editor il pulsante **⚔ Gioca la schermaglia →** (o il link a fondo pagina) salva lo stemma e apre la plancia con la compagnia appena creata; dalla plancia **✎ Modifica stemma** (in alto, nel menu di fine partita e a fondo pagina) riporta all'editor con lo stemma e la compagnia correnti. Lo stesso collegamento funziona anche via `localStorage` (ultimo stemma salvato).

## Documentazione

- [`DESIGN.md`](DESIGN.md) — documento di design completo: sistema araldico e ruota dei contrasti, creature, compagnia, battaglia, magie, interfaccia, architettura, bilanciamento, rischi, roadmap, glossario.
- [`CREDITS.md`](CREDITS.md) — autori, fonti e **licenze degli asset** grafici (sagome delle creature).

## Contenuti

```
DESIGN.md                    # documento di design (bozza 0.5)
CREDITS.md                   # crediti e licenze degli asset
mock/creazione-scudo.html    # mock standalone dell'editor dello stemma
mock/plancia.html            # mock standalone della plancia di gioco
```

## Licenze

- **Asset grafici** (sagome delle 6 creature): **pubblico dominio** — ricavate da illustrazioni di A. C. Fox-Davies e G. Johnston, *A Complete Guide to Heraldry* (1909), via Wikimedia Commons (`{{PD-old-70-1923}}`). Dettagli in [`CREDITS.md`](CREDITS.md).
- **Codice e documentazione**: nessuna licenza ancora scelta; tutti i diritti riservati all'autore del repository.

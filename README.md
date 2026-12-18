# Herald of Might and Magic

> Titolo di lavoro — tattico a turni su griglia esagonale isometrica, schermaglia 1v1 nel browser (desktop), senza installazione.

Scegli uno **stemma** (semplice, bipartito o quadripartito): ogni campo ha un **animale** (creatura araldica), il suo **colore** (una tinta o *al naturale*) e uno **sfondo a contrasto** che è la **magia** del campo (offensiva se smalto, difensiva se metallo). Il colore dell'animale decide i contrasti degli attacchi delle tue pedine; lo sfondo decide l'incantesimo. Schiera fino a 8 creature, lascia vuoti gli slot per potenziare le magie e sconfiggi tutte le creature nemiche.

**Stato attuale: bozza 0.5** — documento di design e due mock interattivi autonomi, senza dipendenze.

## Mock interattivi

Si aprono direttamente nel browser (doppio clic sul file):

| File | Cosa fa |
|---|---|
| [`mock/creazione-scudo.html`](mock/creazione-scudo.html) | **Editor dello stemma (v0.5)**: forma, animale, colore dell'animale, sfondo a contrasto = magia; scudo disegnato in tempo reale, Punti Arma, livelli delle magie. |
| [`mock/plancia.html`](mock/plancia.html) | **Plancia di gioco (v0.5)**: schermaglia completa giocabile contro un'IA semplice sulla mappa *Passo delle Rocche* — movimento, attacchi, ritorsioni, abilità, incantesimi, Carica, barriera, stati, vittoria/sconfitta. |

## Documentazione

- [`DESIGN.md`](DESIGN.md) — documento di design completo: sistema araldico e ruota dei contrasti, creature, compagnia, battaglia, magie, interfaccia, architettura, bilanciamento, rischi, roadmap, glossario.

## Contenuti

```
DESIGN.md                    # documento di design (bozza 0.5)
mock/creazione-scudo.html    # mock standalone dell'editor dello stemma
mock/plancia.html            # mock standalone della plancia di gioco
```

## Crediti

Le sagome delle creature (Leone, Aquila, Grifone, Cinghiale, Lupo, Viverna) derivano da illustrazioni di pubblico dominio di Arthur Charles Fox-Davies e Graham Johnston tratte da *A Complete Guide to Heraldry* (Wikimedia Commons); i file sorgente sono elencati nel §4.4 di `DESIGN.md`.

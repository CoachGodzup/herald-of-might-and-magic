# Herald of Might and Magic — Equilibrio

Misure del 23 dicembre 2026. Le regole sono in [`DESIGN.md`](DESIGN.md) e in [`mock/campioni.js`](mock/campioni.js).

## Metodo

`node tools/balance.mjs 400` fa giocare l'IA contro sé stessa, a piena forza, con le regole vere. Ogni sfida si gioca a lati invertiti, con 400 partite per voce. **50 = pari**: l'obiettivo è tra 45 e 55, si tollera tra 40 e 60. Differenze di 2-3 punti sono rumore.

Vale per l'IA, non per le persone: l'IA sfrutta poco le difese, quindi i valori vanno confermati giocando.

## Creature

«In squadra» è la creatura in metà di uno scudo bipartito; «tre uguali» è la creatura sullo scudo semplice.

| Creatura | In squadra | Tre uguali |
|---|---:|---:|
| Leone | 48,3 | 43,5 |
| Cinghiale | 56,8 | 50,8 |
| Cavallo | 45,8 | 39,3 |
| Gigante | 78 | 79,5 |
| Aquila | 54,3 | 64,8 |
| Grifone | 33,8 | 28 |
| Angelo | 50 | 35,3 |
| Viverna | 50,4 | 38 |
| Arciere | 37,8 | 39,8 |
| Centauro | 54,8 | 42 |
| Fuciliere | 32,4 | 28,5 |

## Forme

| Forma | Vittorie |
|---|---:|
| Semplice | 46 |
| Bipartito | 50 |
| Quadripartito | 50 |

## Colori della figura

Ogni colore contro lo stesso scudo al naturale.

| Colore | Vittorie |
|---|---:|
| Rosso | 44,1 |
| Verde | 45,5 |
| Nero | 56,6 |
| Oro | 50,3 |
| Azzurro | 41,1 |
| Argento | 44,5 |
| Al naturale | 50 |

## Capi

Ogni capo contro squadre senza capo: 50 significa che il vantaggio vale il prezzo.

| Capo | Vittorie |
|---|---:|
| Spada | 46 |
| Aquila | 55 |
| Malta | 47 |
| Cannone | 41,8 |
| Api | 42 |
| Corona | 49 |
| Arco | 40,8 |
| Giglio | 47 |
| Leone | 55,3 |
| Cinghiale | 30,1 |
| Gigante | 33,9 |
| Lupo | 33 |
| Viverna | 32,3 |

## Magie

| Magia | Forza 2 | Forza 3 |
|---|---:|---:|
| Cupola d'Aurora | 40,8 | 37,5 |
| Rugiada Lunare | 45,8 | 34,3 |
| Rogo | 52,5 | 55 |
| Maremoto | 46 | 49,1 |
| Abisso | 48 | 42,3 |
| Bosco Vivo | 44,5 | 49 |

## Andamento delle partite

Dalla prova sulle creature (4400 partite):

| | |
|---|---:|
| Round in media | 5,7 |
| Attacchi a partita | 27,6 |
| Magie a partita | 5,1 |
| Finite abbattendo la torre | 32,2% |
| Finite eliminando le pedine | 66,3% |
| Finite allo scadere dei round | 1,5% |
| Vinte da chi muove per primo | 56,7% |

## Cosa resta fuori obiettivo

- **Gigante** molto più forte di tutti (78 in squadra, 79,5 in tre).
- **Grifone** (33,8), **Fuciliere** (32,4) e **Arciere** (37,8) deboli. Sullo scudo semplice l'Aquila sale a 64,8.
- **Capi** Cinghiale, Viverna, Lupo e Gigante non valgono il prezzo (30,1-33,9).
- **Colori**: Nero sopra (56,6).
- **Magie difensive** a forza 3 basse (Cupola 37,5, Rugiada 34,3): in parte è l'IA che le usa male.
- La **torre** decide il 32,2% delle partite, appena sotto il terzo voluto; le partite a tempo scaduto sono l'1,5%, sopra l'1%.

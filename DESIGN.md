# Herald of Might and Magic — Design Document

| | |
|---|---|
| **Titolo di lavoro** | Herald of Might and Magic |
| **Genere** | Tattico a turni su griglia esagonale, schermaglia 1v1 |
| **Piattaforma** | Browser desktop (HTML5 / WebGL), nessuna installazione |
| **Modalità (MVP)** | Schermaglia contro IA; hotseat locale come estensione |
| **Durata partita** | 15–25 minuti (6–10 round) |
| **Lingue** | Italiano, Inglese |
| **Versione** | Bozza 0.5 — 18 dicembre 2026 |

> **Mock interattivi** (si aprono direttamente nel browser, senza dipendenze, e sono **collegati tra loro**):
> - [`mock/creazione-scudo.html`](mock/creazione-scudo.html) — **editor dello stemma v0.5**: per ogni campo si sceglie l'animale, il suo colore (tinta o *Al naturale* come opzione) e lo sfondo libero (che è la magia; unica regola: non lo stesso colore dell'animale). Si clicca direttamente sul campo dello scudo e un popup mostra le scelte; i Punti Arma non si possono superare. Il pulsante *Gioca* salva lo stemma e apre la plancia con la compagnia appena creata.
> - [`mock/plancia.html`](mock/plancia.html) — **plancia di gioco v0.5**: schermaglia completa giocabile contro un'IA semplice sulla mappa *Passo delle Rocche* (regole del cap. 6). Senza uno stemma dell'editor gioca la compagnia dimostrativa *Casa del Grifone*; il pulsante *✎ Modifica stemma* riporta all'editor con lo stemma corrente.
>
> **Crediti e licenze degli asset**: [`CREDITS.md`](CREDITS.md) (bestiario in stile Sodacan: Ashoppio, Sodacan, LuminousityLotusWiki, Eugenio Hansen OFS, CoachGodzup — CC BY-SA / CC0 / CC BY).

---

## 1. Visione in una frase

> Scegli uno **stemma** (semplice, bipartito o quadripartito) e, per ogni campo, un **animale** (creatura), il suo **colore** (una tinta o *al naturale*) e uno **sfondo libero** che è la **magia** del campo: offensiva se lo sfondo è uno smalto, difensiva se è un metallo. Lo sfondo può essere qualsiasi tinta e ripetersi; unica eccezione: non lo stesso colore dell'animale. Il colore dell'animale è il tipo delle tue pedine e decide i contrasti dei loro attacchi; lo sfondo decide la magia e non si ripete tra i campi. Schiera fino a **8 creature araldiche** (8, 4 + 4 o 2 + 2 + 2 + 2), lascia vuoti gli slot che vuoi per rendere più potenti le tue magie, e vinci la schermaglia sconfiggendo ogni creatura nemica su una griglia esagonale isometrica.

### Pilastri di design

1. **Lo stemma è la tua magia.** Ogni campo ha uno sfondo libero (tranne lo stesso colore dell'animale) che dà l'incantesimo del campo; la forma dello stemma fissa gli slot di colore disponibili e il livello base delle magie, e ogni slot lasciato vuoto rende più potente la magia di quel campo.
2. **Ogni colore è una lama a doppio taglio.** Ogni smalto o metallo corrisponde a una magia, contrasta bene uno smalto (vantaggio) ed è debole contro un altro (svantaggio). Il contrasto vale per gli **attacchi delle creature** (in base al **colore dell'animale**) e per gli **incantesimi offensivi** (in base allo **sfondo**).
3. **Un campo, un animale, uno sfondo.** Ogni campo dello stemma sceglie una creatura (l'animale), il suo colore (una tinta, ripetibile in altri campi, oppure *al naturale*) e uno sfondo libero (qualsiasi tinta, ripetibile tra i campi, ma non lo stesso colore dell'animale); lo scudo raffigura l'animale di ogni campo una volta sola. Il colore dell'animale è il tipo delle pedine; lo sfondo è la magia del campo.
4. **Il mana si carica col tempo.** Ogni magia dello stemma ha la sua Carica: più l'incantesimo è forte, più round impiega a caricarsi.
5. **Araldica viva e libera.** Le creature sono figure araldiche in stile Sodacan da Wikimedia Commons, ricolorabili con la palette Sodacan in ogni smalto o lasciate *al naturale* (palette non comune).

---

## 2. Flusso di gioco

```
Home ─▶ Schermaglia (mappa, difficoltà) ─▶ Editor Stemma* ─▶ Compagnia ─▶ Schieramento ─▶ Battaglia ─▶ Esito
                                                │
                                                └─ (stemma salvato e riusabile)
```

\* **La creazione dello stemma è obbligatoria** prima di ogni partita: si crea uno stemma nuovo o se ne richiama uno salvato.

1. **Home**: titolo, *Schermaglia*, *Sfida in due* (hotseat, post-MVP), *Crediti*, *Impostazioni*.
2. **Schermaglia**: si sceglie mappa e difficoltà. A difficoltà Facile/Normale l'avversario (IA) mostra in anticipo stemma e compagnia; a Difficile li rivela solo dopo la conferma.
3. **Editor Stemma**: forma, animali, colore di ogni animale (tinta o Al naturale), sfondo libero (magia) di ogni campo, nome della casata; lo scudo disegna l'animale scelto in ogni campo, una volta sola (cap. 3.4–3.5).
4. **Compagnia**: per ogni campo si sceglie quante pedine schierare (fino a 8 / 4 / 2, oppure *niente*); le pedine sono nel colore dell'animale del campo, oppure *al naturale* (scelta fatta nell'editor); gli slot non schierati restano vuoti e potenziano la magia del campo (cap. 5).
5. **Schieramento**: le creature occupano gli esagoni delle 2 colonne posteriori del proprio lato.
6. **Battaglia** (cap. 6).
7. **Esito**: vittoria, sconfitta o pareggio; statistiche; rigioca / cambia stemma.

---

## 3. Sistema araldico

### 3.1 Tinte, magie e incantesimi

L'interfaccia usa i **nomi araldici francesi** delle tinte (Or, Argent, Gueules, Azur, Sable, Sinople); le spiegazioni e i testi di regola usano l'**italiano** (oro, argento, rosso, azzurro, nero, verde). Le tinte sono metà **metalli** (Oro, Argento) e metà **smalti** (Gueules, Azur, Sable, Sinople).

| Tinta (FR) | Italiano | Tipo | Colore (HEX) | Sigla | Magia | Incantesimo | Tipo di magia | Tema |
|---|---|---|---|---|---|---|---|---|
| **Or** | oro | Metallo | `#E0A81E` | OR | Splendore | Egida dell'Aurora | difensiva (barriera) | luce, sole, protezione |
| **Argent** | argento | Metallo | `#C9D0D8` | AR | Luna | Rugiada Lunare | difensiva (cura ad area) | luna, cura |
| **Gueules** | rosso | Smalto | `#C62828` | GU | Fiamma | Vampa | offensiva (danno, area circolare) | fuoco |
| **Azur** | azzurro | Smalto | `#1E5AA8` | AZ | Marea | Onda d'Urto | offensiva (danno, in linea) | acqua, tempesta |
| **Sable** | nero | Smalto | `#1B1B1F` | SA | Ombra | Mano dell'Abisso | offensiva (un solo nemico, fa saltare il turno) | tenebre, abisso |
| **Sinople** | verde | Smalto | `#1B7F4B` | SI | Radice | Groviglio | offensiva (danno basso, intrappola) | natura, radici |

- **Tipo di magia = tipo di tinta dello sfondo**: uno **smalto** dà sempre una magia **offensiva** (danno, che usa il contrasto); un **metallo** dà sempre una magia **difensiva** (cura o barriera, che non usa il contrasto).
- Le pelli araldiche (armellino, vaio) e la porpora sono previste come espansione futura, non nel MVP.

### 3.2 La ruota dei contrasti

Ogni tinta **contrasta bene** con una sola altra (la domina) ed è **debole** contro una terza (quella che la domina). Con le altre tre è neutra.

```
   ORO ───────▶ VERDE
    ▲              │
    │              ▼
 ARGENTO         NERO
    ▲              │
    │              ▼
  ROSSO ◀────── AZZURRO
```

La freccia `A ─▶ B` significa: **A contrasta bene B** (A batte B; B è debole contro A).

| Tinta | Contrasta bene (batte) | È debole contro | Motivazione |
|---|---|---|---|
| Or | Sinople | Argent | lo Splendore inaridisce la Radice |
| Sinople | Sable | Or | le Radici spaccano la Terra |
| Sable | Azur | Sinople | l'Abisso inghiotte la Marea |
| Azur | Gueules | Sable | la Marea spegne la Fiamma |
| Gueules | Argent | Azur | la Fiamma fonde l'Argento |
| Argent | Or | Gueules | la Luna eclissa il Sole |

**Moltiplicatore di contrasto `M`** (attacco di una creatura o incantesimo offensivo di tinta A contro una creatura di tinta B):

| Caso | M |
|---|---|
| A contrasta bene B | **×1,5** |
| B contrasta bene A (A è debole contro B) | **×0,75** |
| Altrimenti, oppure A o B sono *al naturale* | **×1,0** |

**Dove si applica il contrasto:**

- **Attacchi in mischia** (attacco e ritorsione): la tinta è il **colore dell'animale** della creatura.
- **Incantesimi offensivi** (Vampa, Onda d'Urto, Mano dell'Abisso, Groviglio): la tinta è lo **sfondo** del campo che dà l'incantesimo; il contrasto si valuta contro il colore dell'animale del bersaglio (per l'Onda d'Urto, contro ogni bersaglio colpito).
- **Incantesimi difensivi** (Egida dell'Aurora, Rugiada Lunare): **non usano il contrasto** (né moltiplicatori né penalità).

### 3.3 Al naturale

Una creatura *al naturale* non ha smalto: **non dà né subisce vantaggi o svantaggi di contrasto** (M = 1 in ogni caso), sia in attacco sia in difesa (dagli attacchi e dalle magie offensive). È un'opzione **per campo**: le pedine di quel campo sono tutte *al naturale* — occupano gli slot (che quindi non danno il +1 livello) ma non prendono la tinta. Il campo conserva comunque il suo sfondo a contrasto, che resta la sua magia. È la scelta "sicura": non teme nessuno smalto, ma non sfrutta nessun contrasto.

### 3.4 Lo stemma del giocatore

Lo stemma è composto da **campi** (1, 2 o 4). Ogni campo sceglie:

1. un **animale** (una delle 16 creature del bestiario, oppure *niente*);
2. il **colore dell'animale**: una delle 6 tinte, **ripetibile** in più campi (es. due campi con animali rossi), oppure *al naturale*;
3. uno **sfondo libero**, che è la **magia** del campo: qualsiasi tinta (smalto → offensiva, metallo → difensiva), ripetibile tra i campi; **unica eccezione: non può avere lo stesso colore dell'animale** (con *al naturale* nessun vincolo).

La forma dello stemma decide quanti **slot di colore**, quante **pedine per campo** e quale **livello base** ha la magia di ogni campo:

| Forma | Campi | Slot di colore | Pedine per campo | Livello base della magia |
|---|---|---|---|---|
| **Semplice** | 1 | 8 | 8 | **3** |
| **Bipartito** (partito) | 2 | 4 + 4 | 4 | **2** |
| **Quadripartito** (inquartato) | 4 | 2 + 2 + 2 + 2 | 2 | **1** |

Conseguenze degli sfondi liberi (unica regola: sfondo ≠ colore dell'animale):

- gli **sfondi** possono essere qualsiasi tinta e ripetersi tra i campi; gli **animali** possono ripetere lo stesso colore;
- qualsiasi combinazione smalto/metallo è ammessa (es. animale smalto su sfondo smalto), quindi le magie offensive/difensive si scelgono liberamente;
- un campo con sfondo smalto deve avere un animale di **metallo** (oro o argento); un campo con sfondo metallo deve avere un animale di **smalto**. In un quadripartito servono quindi almeno 2 campi con animale di metallo; in un semplice le possibilità sono: animale smalto + sfondo metallo (es. Grifone rosso su fondo Or), animale metallo + sfondo smalto (es. Leone d'oro su fondo Gueules), animale al naturale + sfondo libero.

Lo stemma produce quattro effetti concreti:

1. **Slot e creature.** Ogni campo dà un certo numero di slot (8 / 4 / 2) e una creatura: le pedine schierate del campo sono tutte di quel tipo, nel **colore dell'animale** (o *al naturale*). Ogni pedina non schierata lascia **vuoto** il suo slot: **+1 livello** alla magia del campo (quella dello sfondo), fino a 5. Un campo senza animale (*niente*) non schiera pedine e ha tutti gli slot vuoti.
2. **Disegno sullo scudo.** Lo scudo raffigura **una volta** l'animale di ogni campo, nel suo colore (oro sugli smalti, rosso scuro sull'oro, azzurro sull'argento, argento sul nero) oppure in tonalità naturali se *al naturale*, sopra lo **sfondo** del campo (pieno, più il tratteggio della tinta). Un campo senza animale resta del solo sfondo.
3. **Incantesimi.** Ogni campo dà l'incantesimo dello **sfondo**, al **livello** = livello base (3 / 2 / 1) + slot vuoti di quel campo, fino a un massimo di **5**. Esempi: stemma semplice con sfondo Gueules e 8 Leoni d'oro → Vampa di livello 3; togliendone 2 (2 slot vuoti) → Vampa di livello 5. Bipartito con sfondo Or (4 Grifoni rossi) e sfondo Azur (niente): Egida dell'Aurora L2 e Onda d'Urto L2 + 4 = L5 (oltre il tetto).
4. **Carica.** Ogni magia dello stemma ha una **Carica** da 0 a 5. All'inizio di ogni tuo round ogni Carica sale di 1 (fino a 5); è comune a tutte le magie (non dipende dal livello). Lanciare un incantesimo costa tanti punti Carica quanti è il suo livello: livello 1 = pronto ogni round, livello 3 = ogni 3 round, livello 5 = ogni 5 round. All'inizio della battaglia le Cariche sono a 0 (prima ricarica all'inizio del round 1). Massimo **1 incantesimo per round** per lato.

> **La scelta chiave: pedine o magia?** Ogni pedina non schierata toglie una creatura dal campo e aggiunge +1 livello (e +1 round di attesa per un lancio) alla magia di quel campo. La creatura di un campo è una sola (es. tutti Leoni), ma se ne possono schierare meno del massimo.
> - **Semplice** (8 slot, 1 campo, sfondo Gueules, animale Or): 8 × Leone d'oro → Vampa L3; 7 × Leone d'oro (1 slot vuoto) → Vampa L4; 6 × Leone d'oro (2 vuoti) → Vampa L5. Oltre non serve: il livello massimo è 5.
> - **Bipartito** (4 + 4): sfondo Or con 4 × Grifone rosso + sfondo Gueules con 4 × Leone d'oro → Egida dell'Aurora L2 e Vampa L2; 4 × Grifone rosso + 2 × Leone d'oro → Egida L2 e Vampa L4; sfondo Or con 4 × Grifone rosso + sfondo Azur *niente* → Egida L2 e Onda d'Urto L5.
> - **Quadripartito** (2 + 2 + 2 + 2): sfondi Or, Gueules, Azur, Argent con animali di tipo opposto e 2 + 2 + 2 + 2 pedine → quattro magie L1; *niente* in un campo → la sua magia sale a L3 (1 + 2), le altre restano L1.

### 3.5 Editor dello stemma (UI/UX)

Principio: **si gioca con lo scudo, non con un modulo**. Poche parole, tutto si tocca.

- **Scudo gigante** al centro (SVG, forma *heater*), aggiornato in tempo reale: sfondo con il suo tratteggio, animale e una borchia con il numero di pedine. Un campo vuoto mostra un **+**.
- **Popup del campo**: si apre cliccando sul campo, accanto allo scudo (dal basso su schermi stretti), mentre gli altri campi si scuriscono. Contiene, in quest'ordine:
  1. **Animale**: le 16 creature oppure *Nessuno* (0 pedine, magia più forte). Sotto, la scheda di quello scelto: salute, attacco, velocità, raggio, costo, abilità, bonus del colore.
  2. **Colore**: l'animale scelto nelle 6 tinte e *al naturale*.
  3. **Sfondo e magia**: 6 scudetti con il nome della magia; è disabilitata solo la tinta uguale al colore dell'animale.
  4. **Pedine**: un gettone per slot, si clicca quante schierarne; accanto, i Punti Arma totali.
  5. Una riga: incantesimo con livello in stelle ed effetto.
- **Sotto lo scudo**: nastro con il nome della casata (max 24 caratteri, facoltativo), 3 forme a icona, dado per uno scudo a caso, **Gioca**.
- **Punti Arma**: il limite di 240 non si può superare; le pedine in eccesso non vengono schierate e i gettoni troppo cari sono disabilitati.
- **Colore della scena**: porpora, l'unica tinta araldica non usata dal gioco, così nessuno scudo si confonde col fondo.
- **Lingua**: nell'editor le tinte sono in italiano semplice (oro, rosso…).
- **Tastiera**: i campi sono raggiungibili con Tab, Invio apre, Esc chiude.
- **Persistenza**: salvataggio automatico in `localStorage`. Da fare: fino a 5 stemmi recenti, esportazione/importazione JSON.
- **Mini tutorial**: quattro schede accanto allo scudo (8 pedine, colore dell'animale, sfondo e magia, mana), ognuna con l'elemento corrispondente in evidenza. Si apre da solo alla prima visita (chiave `hornm.tutorial`), poi dal pulsante **?**; toccare un campo lo chiude.
- **Ruota dei contrasti**: accanto allo scudo, sei sigilli in cerchio uniti da frecce in senso orario; ogni colore è forte contro il successivo (×1,5) e debole contro il precedente (×0,75). È disegnata dai dati `beats`. Sta a sinistra; passa a destra quando il popup si apre a sinistra; si nasconde col popup aperto sotto i 1280 px.
- **Implementazione attuale**: `mock/creazione-scudo.html` (v0.5), con i token a 96px incorporati e quelli a 512px caricati da `assets/tokens-hd/` (se mancano restano i primi). **Gioca** richiede almeno un animale, salva lo stato compatto e apre `mock/plancia.html#stemma=…`; da lì *Modifica scudo* nel menu riporta all'editor con lo stesso stato.

### 3.6 Incantesimi di stemma

Tutti si lanciano **al massimo una volta per round per lato**, durante l'attivazione di una propria creatura. L'**origine** è una creatura alleata entro il **raggio** dell'incantesimo dal bersaglio (basta che esista un alleato a portata; nel mock si usa il più vicino); **non serve linea di vista**. Il **costo in Carica è pari al livello** (1–5). Il moltiplicatore di contrasto `M` (della tinta dello **sfondo**) si applica ai danni degli incantesimi **offensivi**; non si applica a cure e barriere.

| Tinta (sfondo) | Incantesimo | Tipo | Bersaglio | Raggio | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|---|---|---|---|
| Or | Egida dell'Aurora | difensiva | 1 alleato | 5 | barriera 4 | barriera 7 | barriera 9 | barriera 12 | barriera 16 |
| Argent | Rugiada Lunare | difensiva | 1 alleato e gli alleati entro 1 esagono | 5 | cura 4 | cura 7 | cura 10 | cura 15 | cura 19 |
| Gueules | Vampa | offensiva | tutti i nemici entro 1 esagono dal bersaglio (area circolare) | 4 | 2 | 3 | 5 | 6 | 8 |
| Azur | Onda d'Urto | offensiva | tutti i nemici sulla linea (origine → bersaglio e oltre, fino al bordo) | 5 | 2 | 3 | 4 | 5 | 6 |
| Sable | Mano dell'Abisso | offensiva | 1 nemico (perde il prossimo turno) | 4 | 2 | 5 | 8 | 12 | 14 |
| Sinople | Groviglio | offensiva | 1 nemico (intrappolato) | 4 | 3 | 5 | 7 | 9 | 10 |

- **Barriera** (Egida dell'Aurora): assorbe i prossimi X danni subiti dalla creatura (attacchi in mischia, ritorsioni e incantesimi), prima della Resistenza; si somma a una barriera già presente e nel mock non decade nel tempo. Non usa il contrasto.
- **Cura** (Rugiada Lunare): il bersaglio e gli alleati feriti entro 1 esagono recuperano Resistenza fino al massimo della creatura; non usa il contrasto. Il bersaglio deve essere ferito.
- **Perde il turno** (Mano dell'Abisso): il bersaglio salta la prossima attivazione (anche se è in corso il round successivo); colpisce un solo nemico.
- **Intrappolato / Bloccato** (Groviglio): non può muoversi durante la sua prossima attivazione (può attaccare se già adiacente, o attendere).
- **Vampa** (area circolare): colpisce il bersaglio e tutti i nemici entro 1 esagono; **Onda d'Urto** (in linea): colpisce tutti i nemici sulla linea dall'origine attraverso il bersaglio fino al bordo; il contrasto si valuta separatamente contro ogni creatura colpita.
- **Rallentato** (effetto dello stato generico `slow`): Velocità −2 (minimo 1) fino al termine della prossima attivazione; nel mock attuale non è più inflitto da incantesimi.
- Un incantesimo offensivo può bersagliare qualunque nemico entro il raggio da almeno un alleato (anche se non è adiacente a nessuno); un incantesimo difensivo può bersagliare qualunque alleato entro il raggio.

**Bilanciamento.** I valori sono tarati con `node tools/balance.mjs`: l'IA della plancia gioca contro sé stessa con le regole vere, a lati invertiti, con squadre identiche in cui cambia solo lo sfondo, cioè la magia. Obiettivo: ogni sfondo vicino al 50% di vittorie contro gli altri, a ogni livello. Prima della taratura Vampa vinceva il 61–70% e Mano dell'Abisso il 33–40%. Valori attuali (300 partite per coppia e livello, caselle diverse a ogni partita):

| Livello | Egida | Rugiada | Vampa | Onda d'Urto | Mano dell'Abisso | Groviglio |
|---|---|---|---|---|---|---|
| 1 | 50% | 54% | 52% | 50% | 45% | 49% |
| 2 | 56% | 52% | 49% | 46% | 49% | 48% |
| 3 | 50% | 48% | 56% | 46% | 52% | 48% |
| 4 | 49% | 44% | 54% | 48% | 55% | 50% |
| 5 | 53% | 44% | 55% | 46% | 53% | 48% |

Tutte le magie stanno tra il 44% e il 56%. La misura vale per l'IA attuale, non per giocatori umani.

---

## 4. Creature

### 4.1 Come funzionano le statistiche

| Statistica | Significato |
|---|---|
| **Gittata** | Distanza massima di un tiro (solo Centauro, Arciere, Fuciliere e Torre; gli altri colpiscono da adiacenti). |
| **Velocità** | Esagoni percorribili in un'attivazione (movimento) e ordine di iniziativa (decrescente). |
| **Forza** | Danno base di un attacco in mischia. |
| **Resistenza** | Punti vita: a 0 la creatura è sconfitta. |

Ogni creatura occupa **1 esagono**. Non ci sono creature a 2 esagoni nel MVP.

### 4.2 Le 16 creature del bestiario

Statistiche base valide in ogni versione (*al naturale* o con tinta). Il costo è in Punti Arma (per il budget della compagnia).

| Creatura | Postura araldica | Ruolo | Vel. | Forza | Res. | Costo | Abilità |
|---|---|---|---|---|---|---|---|
| **Leone** | passante | Fante d'assalto | 4 | 7 | 14 | 30 | **Assalto**: +2 Forza all'attacco se prima ha percorso almeno 2 esagoni in questo turno. |
| **Aquila** | spiegata | Esploratrice | 6 | 5 | 8 | 26 | **Volo**: Vel. 6, sorvola esagoni occupati e ostacoli (sosta solo su esagono libero); dopo l'attacco può muoversi ancora con il movimento rimasto. **Picchiata**: quando attacca non subisce ritorsioni. |
| **Grifone** | passante | Cavaliere volante | 6 | 6 | 12 | 30 | **Volo** (Vel. 6, muovi → colpisci → muoviti). |
| **Cinghiale** | rampante | Guardiano | 3 | 5 | 15 | 28 | **Caparbietà**: una volta per battaglia, se il danno lo porterebbe a 0 Resistenza, resta a 1 ma resta **Bloccato** fino alla prossima attivazione. |
| **Lupo** | passante | Predatore agile | 6 | 5 | 9 | 26 | **Branco**: +2 Forza all'attacco se un'altra creatura alleata è adiacente al bersaglio. |
| **Viverna** | rampante | Predatore alato | 7 | 7 | 11 | 34 | **Volo** (Vel. 7, muovi → colpisci → muoviti). |
| **Serpente** | biscione | Divoratore lento | 3 | 6 | 12 | 32 | **Ingoia**: quando il suo attacco (o la sua ritorsione) sconfigge una creatura, recupera Resistenza pari alla Resistenza massima della vittima (fino al massimo). |
| **Centauro** | sagittario | Arciere mobile | 5 | 4 | 9 | 31 | **Tiro**, gittata 3. |
| **Arciere** | — | Tiratore a piedi | 3 | 4 | 9 | 26 | **Tiro**, gittata 4. |
| **Fuciliere** | — | Tiratore pesante | 3 | 7 | 7 | 36 | **Tiro**, gittata 4; da vicino la Forza è ridotta a un terzo. |
| **Torre** | — | Postazione | 0 | 8 | 36 | 80 | **Tiro**, gittata 4. **Immobile**. **Mura**: recupera 1 Resistenza ogni 3 round. **Unica**: una sola pedina in tutto lo scudo; i posti liberi del suo campo potenziano la magia come ogni posto vuoto. |
| **Fante** | stante | Tank | 2 | 4 | 18 | 30 | **Armatura**: 1 danno in meno da ogni attacco, tiro o ritorsione (minimo 1); non protegge dalle magie. |
| **Cavaliere** | al galoppo | Élite | 6 | 8 | 23 | 60 | **Armatura**, come il Fante. Costosissimo: quattro esauriscono i Punti Arma. |
| **Gigante** | stante | Bruto lento | 2 | 8 | 17 | 40 | **Spazzata**: quando attacca colpisce con metà danno anche gli altri nemici adiacenti. |
| **Albero** | sradicato | Fonte di mana | 0 | 3 | 18 | 26 | **Linfa**: a ogni round +1 mana alla magia del suo campo per ogni albero vivo (fino a 5). **Immobile**. |
| **Angelo** | stante | Sostegno volante | 5 | 6 | 13 | 32 | **Volo** (Vel. 5). **Benedizione**: a fine turno l'alleato adiacente più ferito recupera 2 Resistenza. |

**Nuove creature.** Media di vittorie contro il resto del bestiario (`node tools/balance.mjs creature 200`): Centauro 33%, Arciere 62%, Fuciliere 58%, Torre 49%, Fante 53%, Cavaliere 52%, Gigante 53%, Albero 48%, Angelo 49%. Il Centauro è tenuto di proposito sotto l'Arciere: mobile e a distanza, in mano a un giocatore rende più di quanto misuri l'IA. Le altre: Leone 51%, Aquila 62%, Grifone 50%, Cinghiale 64%, Lupo 21%, Viverna 61%, Serpente 34%.

**Viverna e Grifone.** Con Forza 8 e Resistenza 11/11 la Viverna vinceva in media il 71% delle partite contro il resto del bestiario e il Grifone il 41% (`node tools/balance.mjs creature 1000`). Con Viverna a Forza 7 e Grifone a Resistenza 12 e le caselle casuali si passa al 54% e 45%: la Viverna resta la più veloce, il Grifone è il volante più solido. Restano da ritoccare il Lupo (22%), l'Aquila (67%) e il Cinghiale (66%).

Le abilità si applicano all'attacco attivo; **Ingoia** vale anche sulla ritorsione. **Caparbietà** vale una sola volta per battaglia (anche contro un incantesimo) e scatta solo se il danno porterebbe la Resistenza a 0 o meno. I **volanti** (Vel. 6–7) possono muoversi, attaccare (un solo attacco per attivazione) e spendere il movimento rimasto per riposizionarsi; senza movimento residuo l'attivazione termina. L'**Aquila** in attacco non subisce la ritorsione del difensore (Picchiata).

### 4.3 Colore, al naturale, forza

- **Il colore di una creatura è il colore dell'animale del campo in cui è schierata.** Le pedine di un campo con animale Or sono creature d'oro: il loro tipo è Or e i loro attacchi (e quelli contro di loro) seguono la ruota dei contrasti. Non esistono bonus di caratteristica legati al colore: la forza rispetto alle altre tinte è tutta nei moltiplicatori ×1,5 / ×0,75.
- **Al naturale**: statistiche base, nessun contrasto; le pedine del campo restano senza tinta e occupano comunque gli slot (che non danno il +1 livello).
- Il colore della creatura **non** dipende dallo sfondo del campo (che invece dà la magia).

Formula del danno in mischia: `Danno = round(Forza effettiva × M)`, minimo 1, dove `Forza effettiva = Forza base + bonus di abilità` (Assalto, Branco).

Esempio: Leone d'oro (Forza 7; 9 con Assalto) contro:

| Bersaglio | Contrasto | Danno (senza / con Assalto) |
|---|---|---|
| creatura di Sinople (verde) | Or contrasta bene ×1,5 | 7 × 1,5 = 10,5 → **11** / 9 × 1,5 = 13,5 → **14** |
| creatura d'Argento | Or è debole ×0,75 | 7 × 0,75 = 5,25 → **5** / 9 × 0,75 = 6,75 → **7** |
| creatura Gueules, Azur, Sable o *al naturale* | neutro ×1,0 | **7** / **9** |

> Il contrasto vale in entrambe le direzioni: se la creatura di Sinople attacca il Leone d'oro, il suo attacco è potenziato (×1,5) e quello del Leone è ridotto (×0,75).

### 4.4 Fonti Wikimedia Commons — bestiario in stile Sodacan

Gli asset del bestiario sono SVG in **stile Sodacan** da Wikimedia Commons, scelti dalla [pagina di Ashoppio](https://commons.wikimedia.org/wiki/User:Ashoppio/sodacan) e dalla [galleria di SaluteVII](https://commons.wikimedia.org/wiki/User:SaluteVII/Gallery_of_Sodacan-style_assets). Autori, licenze e modifiche sono dettagliati in [`CREDITS.md`](CREDITS.md); i sorgenti sono in `assets/sodacan/src/` con metadati in `assets/sodacan/manifest.json`.

| Creatura | File Commons | Autore | Licenza |
|---|---|---|---|
| Leone | [Lion Rampant Guardant Or - Sodacan.svg](https://commons.wikimedia.org/wiki/File:Lion_Rampant_Guardant_Or_-_Sodacan.svg) | Ashoppio | CC BY-SA 4.0 |
| Aquila | [Eagle no crown-sodacan.svg](https://commons.wikimedia.org/wiki/File:Eagle_no_crown-sodacan.svg) | Ashoppio | CC BY-SA 4.0 |
| Grifone | [Silver-Gold Griffin Supporter (Heraldry).svg](https://commons.wikimedia.org/wiki/File:Silver-Gold_Griffin_Supporter_(Heraldry).svg) | Sodacan | CC BY-SA 3.0 |
| Cinghiale | [White Boar Badge of Richard III.svg](https://commons.wikimedia.org/wiki/File:White_Boar_Badge_of_Richard_III.svg) | Sodacan | CC BY-SA 3.0 |
| Lupo | [Wolf Supporter Heraldry.svg](https://commons.wikimedia.org/wiki/File:Wolf_Supporter_Heraldry.svg) | LuminousityLotusWiki | CC0 1.0 |
| Viverna | [Braganca Dragon.svg](https://commons.wikimedia.org/wiki/File:Braganca_Dragon.svg) | Sodacan, Eugenio Hansen OFS | CC BY-SA 3.0 |
| Serpente | [Arms of the House of Visconti (1395) - Carnation.svg](https://commons.wikimedia.org/wiki/File:Arms_of_the_House_of_Visconti_(1395)_-_Carnation.svg) (solo biscione) | CoachGodzup | CC BY 4.0 |
| Centauro | [Centaur with snake tail.svg](https://commons.wikimedia.org/wiki/File:Centaur_with_snake_tail.svg) | non indicato su Commons | CC BY-SA 3.0 |
| Arciere | [Meuble héraldique Archer.svg](https://commons.wikimedia.org/wiki/File:Meuble_héraldique_Archer.svg), la figura dello [stemma di Morsleben](https://commons.wikimedia.org/wiki/File:Wappen_Morsleben.png) | non indicato su Commons | CC0 1.0 |
| Torre | [Tower, silver.svg](https://commons.wikimedia.org/wiki/File:Tower,_silver.svg) | Heralder | CC BY-SA 3.0 |
| Fuciliere | [Coat of arms of Hetmanate.svg](https://commons.wikimedia.org/wiki/File:Coat_of_arms_of_Hetmanate.svg) | Wowthatsmeow (con elementi di Sodacan, MihalyVG, Felipe Fidelis Tobias) | CC BY-SA 4.0 |
| Fante | [Coat of Arms of Posen.svg](https://commons.wikimedia.org/wiki/File:Coat_of_Arms_of_Posen.svg) | Glasshouse (con elementi di Sodacan e Heralder) | CC BY-SA 3.0 |
| Cavaliere | [Emblem of the Royal Cavalry Armory of Seville.svg](https://commons.wikimedia.org/wiki/File:Emblem_of_the_Royal_Cavalry_Armory_of_Seville.svg) | Heralder (cavallo e cavaliere di Sodacan) | CC BY-SA 4.0 |
| Gigante | [Coat of Arms of Posen.svg](https://commons.wikimedia.org/wiki/File:Coat_of_Arms_of_Posen.svg) | Glasshouse (con elementi di Sodacan e Heralder) | CC BY-SA 3.0 |
| Albero | [Bornasco-stemma.svg](https://commons.wikimedia.org/wiki/File:Bornasco-stemma.svg) | CoachGodzup | CC BY 4.0 |
| Angelo | [Angelic Supporter (Heraldry).svg](https://commons.wikimedia.org/wiki/File:Angelic_Supporter_(Heraldry).svg) | Sodacan | CC BY-SA 3.0 |

**Effetti e suoni**: sprite del [Kenney Particle Pack](https://kenney.nl/assets/particle-pack) (CC0) in `assets/kenney/vfx/` (animazioni) e `assets/kenney/particle-pack/` (icone delle magie); suoni in `assets/audio/`. Si rigenerano con `tools/build-fx.py`; fonti in `CREDITS.md`.

**Palette e ricoloro**: ogni tinta usa 3 sfumature *Inside* (chiara, media, scura) + 1 colore *Outline* per i bordi esterni ([Sodacan color palette.svg](https://commons.wikimedia.org/wiki/File:Sodacan_color_palette.svg)); dettagli e versione *al naturale* usano la [palette non comune](https://commons.wikimedia.org/wiki/File:Sodacan_uncommon_color_palette.svg): leone con criniera e ciuffo della coda Buff e corpo Tenne, aquila Brunatre/Or, grifone con corpo Tenne come il leone e i colori dell'aquila americana (testa Argent, ali Brunatre, becco e zampe Or, artigli Sable), cinghiale Brunatre, lupo Brunatre, viverna Orange (creatura fantastica, a contrasto), serpente Celestial Azure. Lo strumento `tools/sodacan.py` e l'agente `.opencode/agents/sodacan.md` eseguono il ricoloro; `tools/build-bestiary-tokens.py` genera i **49 token PNG 96×96** (`assets/tokens/`, `assets/tokens.json`).

**Catalogo futuro** (file PD già individuati nella stessa serie, o di Vinycomb): Cervo (Stag Trippant), Unicorno, Drago segreante, Aquila bicipite, Coccatrice, Basilisco, Idra, Pegaso, Cane talbot, Cinghiale passante.

### 4.5 Pipeline degli asset

- `scripts/fetch-assets.mjs` scarica i file sorgente da Commons **fissando la revisione** (URL con `oldid`) e li salva in `assets/source/`; genera automaticamente `CREDITS.md` con titolo, autore, licenza e link.
- `scripts/build-sprites.mjs` normalizza ogni SVG (rimozione sfondo, unione dei tracciati in silhouette) e produce **7 varianti per creatura** (42 sprite totali):
  - *al naturale*: palette naturalistica (leone ocra, aquila bruna, cinghiale grigio…);
  - 6 tinte: tinta piatta con leggera ombreggiatura; Or e Argent con gradiente metallico.
- Output: SVG ottimizzati (SVGO) per l'editor stemma e atlanti PNG @2x (o SVG inline) per il campo di battaglia.
- Se un SVG non è normalizzabile in modo pulito, il fallback è la silhouette ricavata dal canale alpha.
- Nel **mock v0.5** (editor e plancia) le sagome delle 6 creature sono già ricavate dai file PD (silhouette bianche 128×128 usate come maschera: `mask` SVG nella plancia, `mask-image` CSS nei ritratti) e ricolorate con i colori di tinta o in tonalità naturali.

---

## 5. Compagnia e mobilitazione

- **Slot e creature**: ogni campo dello stemma dà una creatura e N slot di quel colore — 8 (semplice), 4 + 4 (bipartito), 2 + 2 + 2 + 2 (quadripartito). La creatura di un campo è una sola: tutte le sue pedine sono dello stesso tipo (es. 8 Leoni, oppure 4 Leoni e 4 Grifoni).
- **Pedine schierate**: per ogni campo si sceglie quante delle N pedine schierare (da 1 a N, oppure *niente* = 0 pedine).
  - le pedine sono nel **colore dell'animale** del campo — è il loro tipo — oppure *al naturale* (nessuna tinta, nessun contrasto), se il campo è segnato così nell'editor;
  - ogni **slot vuoto** (pedina non schierata) dà +1 livello alla magia del campo (lo sfondo), max 5.
- **Budget**: 240 Punti Arma (somma dei costi delle pedine schierate). Non c'è un limite di copie: 8 Leoni costano 240 PA ed entrano esatti; 8 Viverne costano 272 PA e non entrano (al massimo 7 Viverne, 238 PA, con 1 slot vuoto → magia L4).
- **Anteprima scheda** con statistiche base, colore (e indicatore ▲/▼ di contrasto), abilità, sfondo/magia del campo.

Esempi di compagnie valide (v0.5):

| Stemma (sfondo / animale) | Pedine | Magie | Note |
|---|---|---|---|
| Semplice: sfondo Gueules / animale Or | 8 × Leone d'oro (240 PA) | Vampa **L3** | 8 pedine d'oro |
| Semplice: sfondo Gueules / animale Or | 7 × Viverna d'oro (238 PA) | Vampa **L4** | 7 pedine, 1 slot vuoto |
| Semplice: sfondo Gueules / animale Or | 6 × Leone d'oro (180 PA) | Vampa **L5** | 6 pedine, 2 slot vuoti: il massimo (8 danni ad area, Carica 5) |
| Semplice: sfondo Or / animale Gueules | niente (0 PA) | Egida dell'Aurora **L5** | nessuna pedina, 8 slot vuoti (3 + 8 → max 5) |
| Bipartito: sfondo Or / animale Gueules + sfondo Gueules / animale Or | 4 × Grifone rosso + 4 × Leone d'oro (240 PA) | Egida dell'Aurora **L2**, Vampa **L2** | 8 pedine, due colori, una magia difensiva e una offensiva |
| Bipartito: sfondo Or / animale Gueules + sfondo Gueules / animale Or | 4 × Grifone rosso + 2 × Leone d'oro (180 PA) | Egida dell'Aurora **L2**, Vampa **L4** | 6 pedine, 2 slot vuoti nel campo Gueules |
| Bipartito: sfondo Or / animale Gueules + sfondo Azur / animale Argent | 4 × Grifone rosso + niente (120 PA) | Egida dell'Aurora **L2**, Onda d'Urto **L5** | 4 pedine, 4 slot vuoti nel campo Azur (2 + 4 → max 5) |
| Quadripartito: sfondi Or, Gueules, Azur, Argent (animali di tipo opposto) | 2 × Grifone rosso, 2 × Leone d'oro, 2 × Aquila d'argento, 2 × Lupo azzurro (224 PA) | quattro magie **L1** | 8 pedine, massima varietà |
| Quadripartito: sfondi Or, Gueules, Azur, Argent | 2 × Grifone rosso + 2 × Leone d'oro + niente + niente (120 PA) | Egida **L1**, Vampa **L1**, Onda d'Urto **L3**, Rugiada Lunare **L3** | 4 pedine, 2 slot vuoti per Azur e Argent |

---

## 6. Battaglia

### 6.1 La griglia esagonale isometrica

- **Mappa**: 11 colonne × 9 righe di esagoni *pointy-top* (vertice in alto), coordinate assiali `(q, r)` (odd-r, con `q` 0–10 e `r` 0–8) e coordinate cubiche per i calcoli; forma rettangolare in coordinate *odd-r*.
- **Vista**: isometrica, esagoni resi come prismi (faccia superiore + due facce laterali) con schiacciamento verticale (~0,64) per simulare la profondità.
- **Profondità (z-order)**: ordinamento per `r` crescente, poi per `q` crescente; le creature sono ordinate con l'esagono che occupano.
- **Distanza**: distanza esagonale `( |dq| + |dr| + |dq+dr| ) / 2`; 6 direzioni: `(+1,0) (+1,−1) (0,−1) (−1,0) (−1,+1) (0,+1)`.
- **Movimento**: un esagono costa 1; non si può attraversare un esagono occupato da un'altra creatura né un ostacolo. Con **Volo** si sorvola ogni esagono (costo 1) ma ci si può fermare solo su un esagono libero.
- **Ostacoli**: blocchi scenici (roccia, albero) che bloccano movimento e schieramento; le mappe sono simmetriche per rotazione di 180°.
- **Mappe MVP** (3): *Pianura degli Stendardi* (nessun ostacolo), *Passo delle Rocche* (4 rocce: usata nel mock della plancia), *Bosco dei Sussurri* (6 alberi).
- **Schieramento**: le 2 colonne posteriori di ciascun lato (18 esagoni meno gli ostacoli); una creatura per esagono. Ogni lato schiera fino a 8 creature (al massimo 16 sul campo).

### 6.2 Round, iniziativa e attivazione

1. All'inizio di ogni **round** le creature viventi vengono ordinate per **Velocità decrescente** (tenendo conto di *rallentato*). A parità di Velocità si **alternano le fazioni** (iniziando dalla fazione che ha l'iniziativa del round); l'iniziativa di round alterna chi parte (round 1: il giocatore; round 2: l'avversario; e così via).
2. Ogni creatura vivente si attiva **una volta per round**. Durante la sua attivazione può:
   - **Muoversi** fino a Velocità esagoni (anche 0, anche in più tratti o dopo l'attacco, purché entro il budget), evitando esagoni occupati e ostacoli salvo *Volo*;
   - compiere **una** azione: **Attaccare** (bersaglio adiacente, o entro la gittata per chi tira) o **Attendere**;
   - lanciare un **incantesimo di stemma** è un'azione gratuita del giocatore: al massimo **un incantesimo per round per lato**, durante l'attivazione di una qualsiasi propria creatura, se la Carica della tinta è sufficiente (vedi 6.4).
3. All'inizio di ogni proprio round ogni **Carica** delle magie dello stemma sale di 1, più 1 per ogni Albero vivo nel campo di quella magia (massimo 5). Le Cariche partono da 0; quindi un incantesimo di livello 1 è lanciabile dal round 1, uno di livello 3 dal round 3, uno di livello 5 dal round 5.
4. I segnalini **ritorsione** si azzerano all'inizio di ogni round. Gli stati *rallentato* e *bloccato* si consumano al termine della prossima attivazione del bersaglio.

### 6.3 Attacco e ritorsione

**Attacco in mischia** (bersaglio adiacente, distanza 1):

1. `Forza effettiva = Forza base + bonus di abilità` (Assalto: Leone che ha percorso almeno 2 esagoni in questo turno; Branco: Lupo con un altro alleato adiacente al bersaglio).
2. `Danno = round(Forza effettiva × M)`, minimo 1, dove `M` è il moltiplicatore di contrasto (1,5 / 1 / 0,75) tra il **colore dell'animale** dell'attaccante e quello del difensore.
3. **Barriera**: se il difensore ha una barriera, questa assorbe il danno prima della Resistenza (la barriera si riduce; il danno in eccesso intacca la Resistenza).
4. **Ritorsione**: se il difensore sopravvive (Resistenza > 0, compresa Caparbietà) e non ha ancora ritorsione in questo round, colpisce l'attaccante con `round(Forza base × M)` (senza bonus di abilità, stessa barriera e stesso contrasto tra i due colori, valutato in senso inverso). La ritorsione non innesca altre ritorsioni. Il difensore consuma il segnalino anche se l'attaccante muore. Se il difensore muore, non c'è ritorsione.

**Tiro** (Centauro, Arciere, Fuciliere, Torre): bersaglio entro la gittata e con la linea libera dalle rocce; le creature non la fermano. Il danno si calcola come in mischia, ma il bersaglio **non ritorce**. Contro un nemico adiacente si può sempre attaccare, con la Forza **dimezzata** (per eccesso; ridotta a **un terzo** per il Fuciliere) e con la normale ritorsione; anche la ritorsione di chi tira è ridotta allo stesso modo.

**Assedio**: se restano solo creature immobili (torri, alberi) e nessuna può colpire (né con un tiro né con una magia), vince chi ha più Resistenza in campo; a parità è pareggio.

**Tempo scaduto**: alla fine del round 30 la partita si chiude con lo stesso conteggio. Serve contro le partite senza fine, per esempio quando più alberi rendono una magia di controllo o di cura pronta a ogni round.

Non esistono attacchi di opportunità nel MVP.

### 6.4 Magia in battaglia

- **Requisiti**: l'incantesimo appartiene a una magia dello stemma del lato attivo; la Carica è ≥ livello; non è già stato lanciato un incantesimo in questo round da quel lato; esiste almeno un bersaglio valido entro il **raggio** da una creatura alleata viva (origine). Il costo in Carica è pari al livello.
- **Bersagli**: offensivi → un nemico (Onda d'Urto: il nemico bersaglio e tutti i nemici a lui adiacenti); difensivi → un alleato (anche a Resistenza piena, ma la cura sprecata non aggiunge nulla).
- **Danno magico**: `Danno = max(1, round(valore_livello × M))`, con `M` tra la tinta dello **sfondo** (la magia) e il colore dell'animale del bersaglio; per l'Onda d'Urto si calcola separatamente su ogni bersaglio. Se il bersaglio ha barriera, assorbe prima della Resistenza. Caparbietà vale anche contro il danno magico.
- **Stati**: *Rallentato* (Mano dell'Abisso) e *Bloccato* (Groviglio) si applicano al bersaglio che sopravvive al colpo.
- **Difensive**: Egida dell'Aurora aggiunge X di barriera all'alleato; Rugiada Lunare cura fino a X Resistenza (senza superare il massimo). Nessun contrasto.
- **Registro**: ogni lancio è annotato con magia, livello, valore, Carica spesa, origine e bersaglio, più le righe dei singoli effetti.

### 6.5 Risoluzione, vittoria e sconfitta

- Una creatura a **0 Resistenza** (o meno) è **sconfitta** e rimossa dal campo.
- **Vittoria**: quando tutte le creature nemiche sono sconfitte.
- **Sconfitta**: quando tutte le proprie creature sono sconfitte.
- **Pareggio**: se in seguito a una ritorsione (o a un effetto simultaneo) entrambe le fazioni restano senza creature.
- Il gioco termina immediatamente al verificarsi di una condizione; non ci sono limiti di round nel MVP.

### 6.6 Esempio di round

> **Round 3.**
> Compagnia A — stemma **bipartito**. Campo 1: sfondo **Or** (Egida dell'Aurora) con animale **Gueules** e 3 × Grifone rosso (Forza 6, Res. 12): 1 slot vuoto → Egida dell'Aurora **livello 3** (barriera 9). Campo 2: sfondo **Azur** (Onda d'Urto) con animale **Argent** e 4 × Aquila d'argento (Forza 4, Res. 8): Onda d'Urto **livello 2** (4 danni). Costo totale 3×30 + 4×26 = 194 PA. Nessun incantesimo nei round precedenti: all'inizio del round 3 la Carica è Or 3, Azur 3.
> Compagnia B — stemma **quadripartito**, tutte le pedine schierate: sfondo **Or** con animale **Sable** (2 × Lupo nero), sfondo **Gueules** con animale **Or** (2 × Leone d'oro), sfondo **Azur** con animale **Argent** (2 × Aquila d'argento), sfondo **Argent** con animale **Sinople** (2 × Cinghiale verde): Egida dell'Aurora, Vampa, Onda d'Urto e Rugiada Lunare di **livello 1**. B ha lanciato Vampa nel round 2: all'inizio del round 3 la Carica è Or 3, Gueules 2, Azur 3, Argent 3.
>
> Iniziativa: l'Aquila d'argento di A (Vel. 8) agisce prima del Leone d'oro di B (Vel. 4).
>
> 1. L'Aquila d'argento di A vola e attacca il Leone d'oro di B: Argento contrasta bene Or → 4 × 1,5 = 6 danni (Res. 14 → 8). Il Leone ritorce: Or è debole contro Argento → 7 × 0,75 = 5,25 → 5 danni (Aquila Res. 8 → 3). Segnalino ritorsione del Leone consumato.
> 2. A lancia **Egida dell'Aurora livello 3** (barriera 9; Carica Or 3 → 0) sull'Aquila d'argento (3/8): barriera 9. La magia difensiva non usa il contrasto. A non può lanciare altro in questo round.
> 3. B risponde con **Vampa livello 1** (2 danni; Carica Gueules 2 → 1) sul Grifone rosso di A: Gueules contro Gueules = ×1,0 → 2 danni (Res. 12 → 10). B non può lanciare altro in questo round.
>
> Fine del round 3. Cariche di A: Or 0, Azur 3. Cariche di B: Or 3, Gueules 1, Azur 3, Argent 3.
> Nota: la barriera dell'Aquila assorbirà i prossimi 9 danni (attacchi, ritorsioni o incantesimi) prima della sua Resistenza.

---

## 7. Modalità e progressione

### MVP
- **Schermaglia contro IA** su 3 mappe e 3 difficoltà (Facile / Normale / Difficile), con IA che gioca in modo leale (usa le stesse azioni del giocatore).
- **Sfida in due (hotseat)** sullo stesso browser, con schermata "passa il dispositivo" per la scelta segreta di stemma e compagnia.
- Nessuna progressione meta: statistiche locali (vittorie/sconfitte) e stemmi salvati.

### Post-MVP
- **Sfida a distanza asincrona senza server**: seed + stemma + compagnia codificati in un link; il secondo giocatore rigioca e restituisce il log delle azioni.
- **PvP online in tempo reale** (server autorevole WebSocket) con stanza privata.
- **Campagna** "Le Armi d'Europa": serie di scenari con stemmi storici e nuove creature dal catalogo Commons.
- **Nuove creature, pelli araldiche, forme di stemma** (troncato, in banda, croce di Sant'Andrea).

---

## 8. Interfaccia e UX

### Schermata Compagnia
- Per ogni **campo dello stemma** (con il suo animale, il suo colore e il suo sfondo-magia, come disegnati sullo scudo): stepper delle pedine schierate (1..N, oppure 0 con *Niente*); gli **slot** del campo sono mostrati come cerchi (pieni = pedine schierate, vuoti = slot che potenziano la magia).
- Per ogni magia (sfondo): incantesimo, tipo (offensiva/difensiva), livello corrente, Carica necessaria, slot vuoti/pieni.
- Totali sempre visibili: pedine schierate (x/8), Punti Arma spesi (x/240) con avviso se si supera il budget.

### Schermata di battaglia — mock v0.5 (`mock/plancia.html`)
Il mock giocabile attuale usa la compagnia creata nell'editor (semplice, bipartito o quadripartito, anche con campi *Niente* o animali *al naturale*); se non c'è uno stemma salvato, gioca la schermaglia dimostrativa:
- **Casa del Grifone** (giocatore): stemma bipartito; campo 1 sfondo Gueules (Vampa L2) con 4 × Grifone rosso (Or→Gueules), campo 2 sfondo Or (Egida dell'Aurora L2) con 4 × Leone d'oro (Gueules→Or), 240 PA.
- **Casa del Cinghiale** (IA): stemma bipartito; campo 1 sfondo Azur (Onda d'Urto L2) con 4 × Grifone d'argento (Argent→Azur), campo 2 sfondo Or (Egida dell'Aurora) con 4 × Cinghiale nero (Sable→Or).
- **Mappa**: *Passo delle Rocche* (4 rocce disposte a 180°). Lo schieramento del giocatore usa le 2 colonne posteriori del proprio lato (semplice: 8 esagoni; bipartito: campo 0 davanti, campo 1 dietro; quadripartito: campi 0–1 davanti, 2–3 dietro).

Principio: **la plancia è la scena, il resto è un HUD**. Poche parole, i dettagli compaiono quando servono. Stesso padiglione porpora dell'editor.

- **Alto**: squadre **1** e **2** ai lati (per l'avversario anche le magie con la loro Carica); al centro il round, l'**ordine dei turni** come fila di gettoni (grande quello di turno, sbiaditi quelli che hanno già agito) e la barra dell'equilibrio.
- **Centro**: plancia esagonale isometrica **9×9** su un'isola di sabbia da torneo, con castello, alberi, tende e fuochi (Kenney Hexagon Pack). La scenografia è solo decorativa: bloccano il passaggio solo le 4 rocce sulle caselle. Creatura di turno dentro un anello oro che pulsa ai suoi piedi, esagoni raggiungibili chiari con bordo tratteggiato, bersagli rossi, bersagli delle magie arancioni (offensive) o verdi (difensive).
- **Bonus di casella**: sugli esagoni raggiungibili che danno un vantaggio alla creatura di turno compare un gettone **+1** con spada (danno) o cuore (Resistenza). Sostituisce la legenda.
- **Sopra ogni creatura**: numero di squadra, barriera in oro, stati (**Z** perde il turno, **✕** bloccato, **½** rallentato), barra della Resistenza.
- **Suggerimento** sotto la plancia: una sola frase, con l'anteprima di danno e ritorsione quando si punta un bersaglio.
- **Basso**: scheda della creatura puntata (altrimenti di quella di turno) con Resistenza, Forza, Velocità e contrasti, abilità nel tooltip; le **magie della squadra 1**, sempre visibili, con gettoni di Carica e tooltip con bersaglio o motivo per cui non sono pronte; **Attendi**, *Registro*, *Menu*.
- **Registro**: pannello a scomparsa con tutti i calcoli. **Menu**: nuova battaglia, stesso avversario, modifica scudo, seed, crediti.
- **Animazioni**: salto negli spostamenti (più alto per chi vola), affondo e contraccolpo negli attacchi, sbuffo alla sconfitta. Con *riduci movimento* attivo le creature si spostano senza animazione.
- **Interazione**: clic su un esagono raggiungibile per muoversi (anche in più tratti); clic su un nemico adiacente per attaccarlo (i volanti possono poi spendere il movimento rimasto); clic su una magia (o tasti `1`–`4`) e poi sul bersaglio, `Esc` annulla; `Spazio` attende.
- **Avversario con seed**: a ogni *Nuova battaglia* la compagnia B è generata da un **seed** riproducibile (PRNG deterministico; forma semplice/bipartita/quadripartita, nome, sfondi distinti, animali di tipo opposto, creatura e pedine entro 240 PA, magie dal livello base + slot vuoti) mostrato nel menu e nell'URL (`#seed=...`). Il seed speciale `classico` riproduce l'avversario storico *Casa del Cinghiale* (4 Grifoni d'argento + 4 Cinghiali neri, Onda d'Urto L2 + Egida dell'Aurora L2) ed è il default senza hash; *Stesso avversario* nel menu rigioca lo stesso seed. Tutte le unità nemiche sono schierate entro la griglia (anche per il quadripartito). La compagnia del giocatore resta quella dal proprio stemma.
- **Squadre 1 e 2**: al posto degli stemmi, l'interfaccia identifica le due squadre con **1** (giocatore, rosso cremisi) e **2** (avversario, blu marina), ben visibili in alto accanto ai nomi; lo stesso numero compare su pedine (sul lato del giocatore: 1 a sinistra, 2 a destra), iniziativa e scheda attiva. **Barra dell'equilibrio** in alto al centro: mostra la quota di Resistenza+barriera totale rimasta di squadra 1 contro squadra 2 (con i valori numerici). Gli animali restano girati verso il nemico (A a destra, B a sinistra) dal loro verso naturale (Grifone e Serpente a destra, gli altri a sinistra).
- **Caselle smalti**: le 81 caselle sono divise in **zone** (8 semi esagonali, diversi a ogni seed e simmetrici per rotazione di 180°) colorate con i quattro smalti in tinte **desaturate** per non affaticare la lettura, con una trama leggera dai terreni del Kenney Hexagon Pack (terra marziana per il rosso, erba per il verde, onde per l'azzurro, pietra per il nero), con confini di zona scuri. L'area di movimento della creatura attiva è evidenziata da un **bordo spesso e tratteggiato** attorno agli esagoni raggiungibili. Se una pedina termina il movimento su una casella del **proprio colore**: rosso o nero → **+1 danno** ai suoi attacchi (e ritorsioni); verde o azzurro → **+1 Resistenza** (si perde uscendo dalla casella).
- **Effetti**: ogni magia ha un'animazione a strati (alone o cerchio a terra, corpo, scintille) di circa 1,3 secondi, su ogni bersaglio colpito; ci sono anche un fendente per gli attacchi e una nuvola per le sconfitte. Strati e tempi sono in `VFX`. Con *riduci movimento* resta solo il primo strato.
- **Audio** (`mock/audio.js`, condiviso con l'editor): musica in sottofondo che riparte da dov'era passando da una pagina all'altra, suoni per mossa (passo o battito d'ali), colpo, sconfitta e ogni magia. *Musica* e *Suoni* si spengono dal menu della plancia e in basso a sinistra nell'editor; la scelta resta in `hornm.audio`. La musica parte al primo clic o tasto, come impongono i browser.
- **Fine partita**: lo stemma della casata vincitrice, con campi e animali, dentro un achievement con elmo e lambrecchini; il nome è sul cartiglio. In caso di pareggio solo il testo.
- **Zoom**: rotellina, pizzico, pulsanti + e − o tasti `+` `-`; `0` mostra tutta la plancia. Da 1× a 3×; con lo zoom si trascina per spostarsi.
- **Caselle**: la disposizione dei colori nasce dal seed (`makeTiles`): semi mossi e mescolati, confini sfrangiati, simmetria di 180° tra le squadre, almeno 14 caselle per colore. Stesso seed, stesse caselle.
- **Risanamento**: oro e argento non hanno caselle, quindi le creature di **colore** oro o argento recuperano 2 Resistenza all'inizio di ogni terzo round (3, 6, 9...), senza superare il massimo. Valori in `REGEN`.
- **Colore e sfondo**: i bonus delle creature (contrasti, caselle, risanamento) dipendono solo dal **colore dell'animale**; lo **sfondo** decide solo la magia. Una creatura al naturale non ha bonus né malus.
- **Fine partita**: riquadro con *Vittoria!*, *Sconfitta* o *Pareggio*, gli animali del vincitore, *Nuova battaglia* e *Modifica scudo*.
- **Semplificazioni del mock** (da rivedere in produzione): avversario e mappa fissi (la compagnia del giocatore arriva dall'editor); IA greedy a 1 passo; origine degli incantesimi = alleato più vicino entro il raggio; schermata unica senza schermate Home/Compagnia/Schieramento.

Schermata di battaglia completa (MVP): come il mock, con in più scelta del percorso passo-passo con anteprima, animazione di attacco (mezzo secondo), lampo di colore della tinta e audio.

### Accessibilità
- Ogni tinta è sempre accompagnata da **pattern araldico di tratteggio** (Or = punti, Gueules = righe verticali, Azur = righe orizzontali, Sable = reticolo, Sinople = diagonali, Argent = pieno metallico), sigla (OR, AR, GU, AZ, SA, SI) e nome: mai il solo colore.
- Contrasto testo/sfondo WCAG AA, font minimo 16 px, scala UI regolabile.
- Comandi: mouse + scorciatoie tastiera (`1`–`2` incantesimi, `Spazio` attendi, `Esc` annulla; in produzione `1`–`8` creatura, `M` prossimo incantesimo); *reduced motion* rispettato.
- i18n IT/EN con file stringhe JSON separati.

### Audio (MVP)
- Effetti sintetizzati o liberi (CC0): impatto, tiro magico, cura, vittoria/sconfitta; volume regolabile, muto di default finché l'utente non interagisce.

---

## 9. Architettura tecnica (browser)

### Stack
- **TypeScript** strict, **Vite** per build e dev server.
- **Svelte 5** (o Preact) per UI DOM: home, editor stemma (SVG inline), compagnia, HUD, esito.
- **PixiJS 8** (WebGL, fallback Canvas) per il campo di battaglia: tile esagonali, sprite, animazioni, ordinamento in profondità.
- **Nessun backend per il MVP**: build statica su GitHub Pages / Cloudflare Pages / Netlify; PWA opzionale per gioco offline.
- **Vitest** per i test unitari, **Playwright** per il flusso end-to-end.

### Struttura del progetto

```
/index.html
/README.md                   # presentazione del progetto e dei mock
/CREDITS.md                  # crediti e licenze degli asset (bestiario in stile Sodacan)
/mock/creazione-scudo.html   # mock interattivo standalone dell'editor stemma (v0.5)
/mock/plancia.html           # mock interattivo standalone della plancia di gioco (v0.5)
/src/main.ts
/src/core/                   # regole pure, deterministiche, senza DOM
  hex.ts                     # coordinate assiali/cubiche, distanza, vicini, raggiungibilità
  battle.ts                  # stato, round, iniziativa, azioni, condizioni di fine
  combat.ts                  # formule danno, ritorsione, abilità
  tinctures.ts               # ruota dei contrasti, moltiplicatori, nomi FR/IT
  stemma.ts                  # forme, campi (animale + colore + sfondo), slot, livelli, validazione
  spells.ts                  # incantesimi per livello, Carica, effetti di stato (barriera, rallentato, bloccato)
  army.ts                    # pedine per campo, slot vuoti, budget
  ai.ts                      # euristica e scelta azioni
  rng.ts                     # PRNG con seed (mulberry32)
/src/render/                 # PixiJS: scena, esagoni, sprite, animazioni, depth sort
/src/ui/                     # Svelte: schermate, editor stemma SVG, HUD
/src/data/                   # creatures.json, tinctures.json, spells.json, maps.json, strings/
/scripts/                    # fetch-assets.mjs, build-sprites.mjs, make-credits.mjs
/tests/                      # unit + replay golden + e2e
```

### Principi
- **Core puro e deterministico**: lo stato di battaglia è un oggetto serializzabile; ogni azione è un evento `BattleAction`; il core emette `BattleEvent[]` che il renderer riproduce. Abilita test, replay (seed + log azioni), IA e futuro netplay.
- **Dati guidati da JSON**: tutti i numeri (creature, tinte/incantesimi, mappe, costi) in file JSON validati con Zod; bilanciamento senza toccare il codice.
- **RNG con seed**: unica fonte di casualità, iniettabile.
- I due mock sono pagine HTML autonome (CSS + JS + sagome in linea, nessuna dipendenza) e servono da riferimento visivo e di regole per il port TS.

### Modello dati (estratto, v0.5)

```json
{
  "id": "leone",
  "nome": "Leone",
  "postura": "passante",
  "stat": { "velocita": 4, "forza": 7, "resistenza": 14 },
  "costo": 30,
  "abilita": ["assalto"],
  "sorgente": {
    "file": "Coa Illustration Elements Animal Lion Passant.svg",
    "pagina": "https://commons.wikimedia.org/wiki/File:Coa_Illustration_Elements_Animal_Lion_Passant.svg",
    "autore": "Arthur Charles Fox-Davies",
    "licenza": "Public domain"
  }
}
```

```json
{
  "id": "rosso",
  "fr": "Gueules",
  "it": "rosso",
  "tipo": "smalto",
  "sigla": "GU",
  "hex": "#C62828",
  "pattern": "righe-verticali",
  "beats": "argento",
  "weak": "azzurro",
  "magia": "Fiamma",
  "incantesimo": { "id": "vampa", "nome": "Vampa", "kind": "offensiva", "effect": "danno", "vals": [2, 3, 5, 6, 8], "target": "tutti i nemici entro 1 esagono dal bersaglio", "range": 4 }
}
```

```json
{
  "oro": { "id": "egida", "nome": "Egida dell'Aurora", "kind": "difensiva", "effect": "scudo", "vals": [4, 7, 9, 12, 16], "target": "1 alleato", "range": 5 }
}
```

```json
{
  "versione": "0.5",
  "forma": "bipartito",
  "nomeCasata": "Casa del Grifone",
  "campi": [
    { "indice": 0, "animale": "grifone", "coloreAnimale": "rosso", "alNaturale": false, "sfondo": "oro", "pedine": 4, "slotTotali": 4, "slotVuoti": 0 },
    { "indice": 1, "animale": "leone", "coloreAnimale": "oro", "alNaturale": false, "sfondo": "rosso", "pedine": 4, "slotTotali": 4, "slotVuoti": 0 }
  ],
  "magie": {
    "oro": { "incantesimo": "egida", "livello": 2 },
    "rosso": { "incantesimo": "vampa", "livello": 2 }
  },
  "pedineTotali": 8,
  "puntiArma": 240,
  "budget": 240
}
```

- `coloreAnimale` è `null` quando `alNaturale` è `true`; `sfondo` è sempre una tinta di tipo opposto a `coloreAnimale` e diversa dagli sfondi degli altri campi; `livello` = livello base della forma + `slotVuoti` del campo, max 5. La **Carica** è stato di battaglia (0–5 per magia), non fa parte dello stemma salvato.
- Vedi anche lo stato di battaglia del mock: `{ round, ptr, active, units[], magic: { A: [{ tid, level, charge, used }], B: [...] }, order[] }`.

### IA
- Genera tutte le azioni legali: per ogni creatura, esagoni raggiungibili + attacchi possibili, incantesimi lanciabili (Carica sufficiente) su bersagli validi, attesa.
- Valuta ogni azione con una funzione di utilità: danno inflitto, bonus per uccisioni, qualità del contrasto, danno subito in ritorsione, minaccia residua, posizione (adiacenza, controllo del centro, protezione dei feriti), valore delle cure/barriere/blocchi, valore di conservare la Carica per un livello superiore.
- Difficoltà: **Facile** = scelta casuale tra le azioni nel 60% del punteggio migliore (o euristica greedy come nel mock); **Normale** = 1-ply greedy; **Difficile** = 2-ply con beam search (valuta la miglior risposta dell'avversario).
- L'IA non bara: vede solo ciò che il giocatore vedrebbe nella stessa situazione.
- IA del mock (`mock/plancia.html`): prima tenta un incantesimo (danno massimo con bonus uccisione, cura se mancano ≥ 3 Res., scudo se ferita), poi si muove verso il nemico più vicino solo se si avvicina e attacca il bersaglio col punteggio migliore (danno efficace + bonus uccisione − ritorsione).

### Persistenza, performance, qualità
- `localStorage`: stemmi, impostazioni, statistiche (`hornm.*.v1`); esportazione/importazione JSON dello stemma.
- Budget: primo caricamento < 1,5 MB gzip, 60 fps su hardware medio, 1280×720 minimo; mobile non supportato nel MVP (tablet in landscape best-effort).
- Test: unit su hex/contrasti/danno/stemma/slot/incantesimi/Carica/barriera/stati/vittoria; test di replay deterministici; e2e Playwright sul flusso completo (home → stemma → compagnia → schieramento → battaglia → esito).
- Deploy: build statica, cache immutabile degli asset con hash; tagging versione in `CREDITS.md`.

---

## 10. Bilanciamento: numeri di partenza

- **Pedine**: fino a 8 per lato (max 16 unità sul campo); 8 / 4+4 / 2+2+2+2 secondo lo stemma, una creatura per campo (nessun limite di copie).
- **TTK**: una creatura media cade in 2–3 colpi (Resistenza ≈ 2 × Forza).
- **Durata target**: 6–10 round; 15–25 minuti.
- **Contrasto**: ×1,5 = un colpo di vantaggio vale quasi un attacco e mezzo; ×0,75 = attacchi poco efficaci. Vale per gli attacchi delle creature (colore dell'animale) e per gli incantesimi offensivi (sfondo); non per cura e barriera.
- **Magie**: 6 incantesimi (4 offensivi dagli smalti, 2 difensivi dai metalli); livello 1–5 (base 3 / 2 / 1 + slot vuoti del campo, max 5); costo in Carica = livello; 1 incantesimo per round per lato; Carica massima 5. Valori a L1: Egida 4, Rugiada 4 (ad area), Vampa 2 (ad area), Onda d'Urto 2 (in linea), Mano dell'Abisso 2 + salta un turno, Groviglio 3 + bloccato.
- **Slot vuoti**: ogni pedina non schierata vale +1 livello (e +1 round di attesa per un lancio) alla magia del suo campo; è il prezzo per rinunciare a una pedina. Con *Niente* in un campo: semplice → L5, bipartito → L5, quadripartito → L3.
- **Sfondi e animali**: gli sfondi sono liberi (qualsiasi tinta, ripetibile) e l'unico vincolo è non usare lo stesso colore dell'animale nello stesso campo; le magie offensive/difensive dipendono solo dal tipo dello sfondo scelto.
- **Budget compagnia**: 240 PA. 8 Leoni, 8 Grifoni o 8 Cinghiali entrano; 8 Viverne (272 PA) no → 7 Viverne + 1 slot vuoto (L4).
- **Punti di attenzione da playtest**: il Volo su mappe con ostacoli; il Cinghiale con Caparbietà + cure + barriera; lo scudo semplice con 6 pedine e magia L5 (o niente pedine e magia L5) contro compagnie complete; la Carica iniziale (le magie L3+ non esistono prima del round 3–5); il tetto al livello 5; l'*al naturale* (rischio che sia troppo forte o troppo debole); la scelta di una sola creatura per campo (varietà vs. potenza); l'equilibrio tra magie difensive (barriera/cura senza contrasto) e offensive; la ripetizione del colore dell'animale in più campi.

---

## 11. Rischi e domande aperte

| Tema | Nota |
|---|---|
| **Nome** | "Herald of Might and Magic" evoca il marchio *Heroes of Might and Magic* (Ubisoft): usarlo solo come titolo di lavoro; per la pubblicazione scegliere un titolo originale. |
| **Licenze** | Tenere `CREDITS.md` aggiornato: il bestiario attuale è in stile Sodacan (CC BY-SA 3.0/4.0, CC0, CC BY 4.0; i derivati CC BY-SA restano CC BY-SA). Nota: la frase seguente è superata —  (`{{PD-old-70-1923}}`, *A Complete Guide to Heraldry*, 1909) e sono già documentate in `CREDITS.md` con fonti, modifiche e licenza; le alternative CC BY-SA richiedono attribuzione e condivisione allo stesso modo delle immagini derivate. La licenza di codice e documentazione resta da scegliere. |
| **Recolor SVG** | I file Commons possono avere struttura complessa (layer di ombre, accenti): il ricoloro va verificato su ogni file (es. layer grigio del lupo unito alla sfumatura più scura). |
| **Al naturale** | Capire in playtest se la neutralità basta o se serve un piccolo incentivo (es. +1 Resistenza). |
| **Magie difensive** | Egida dell'Aurora (barriera) e Rugiada Lunare (cura) non usano il contrasto e la barriera si somma: verificare che non rendano i metalli troppo forti, che la barriera non vada limitata (tetto o scadenza a fine round) e che l'assenza di contrasto non le renda troppo deboli contro i danni alti. |
| **Sfondi liberi** | Gli sfondi sono liberi (unica regola: non lo stesso colore dell'animale) e ripetibili; verificare in playtest se riduce la varietà o se conviene reintrodurre un incentivo a sfondi diversi. |
| **Tetto livello 5** | Regge con 8 slot? Alternative: livello massimo 4, oppure +1 livello per ogni 2 slot vuoti oltre il primo. Con *Niente* un campo del bipartito arriva subito a L5 (base 2 + 4 slot vuoti). |
| **Carica** | Le Cariche partono da 0: verificare se il primo round senza magie di livello alto è accettabile o se partire con 1 Carica per magia. |
| **Una creatura per campo** | Il campo schiera solo un tipo di creatura (8 / 4 / 2 copie): verificare se la varietà basta, se il budget 240 PA regge (8 Viverne no) e se conviene permettere 2 creature diverse nello stesso campo del bipartito (2 + 2). |
| **Colore dell'animale ripetuto** | Due campi possono avere lo stesso colore d'animale (con animali e sfondi diversi): verificare che non renda troppo prevedibile o troppo forte un solo contrasto. |
| **16 unità sul campo** | 8 pedine per lato allungano i round: verificare durata e leggibilità su 9×9. |
| **Mobilizzazione** | In schermaglia il giocatore vede l'avversario prima di scegliere; per il PvP (hotseat/online) serve una scelta simultanea e nascosta. |
| **Forma bipartita** | Nel MVP solo partito verticale; valutare troncato/in banda e la scelta del verso. |

---

## 12. Roadmap

| Milestone | Contenuto | Uscita |
|---|---|---|
| **M0 — Prototipo core** | `core/` completo (hex, round, danni, contrasti, stemma/slot, incantesimi, Carica), test unitari, loop di battaglia su griglia testuale | Settimane 1–2 |
| **M1 — Vertical slice** | 6 creature + 6 incantesimi (5 livelli), editor stemma SVG con gli animali disegnati sullo scudo, 1 mappa, IA Facile, asset PD con licenze, resa PixiJS della griglia isometrica | Settimane 3–5 |
| **M2 — MVP** | 3 mappe, 3 difficoltà, hotseat, audio, accessibilità, crediti, bilanciamento su playtest, deploy statico | Settimane 6–8 |
| **M3 — Dopo il MVP** | Sfida asincrona via link, PvP online, campagna, nuove creature e pelli araldiche | — |

**Criteri di successo dell'MVP**: partita completa in meno di 25 minuti, nessun crash in 30 partite consecutive, 60 fps, almeno 10 playtest con feedback sul bilanciamento di stemma/compagnia/Carica.

---

## 13. Glossario

- **Campo / quartiere**: ciascuna partizione dello stemma (1, 2 o 4).
- **Smalto**: colore araldico (Gueules, Azur, Sable, Sinople).
- **Metallo**: Or, Argent.
- **Al naturale**: animale raffigurato nei colori naturali, senza tinta: nessun contrasto.
- **Animale del campo**: la creatura scelta per un campo dello stemma (una sola per campo, oppure *niente*); tutte le pedine del campo sono di quel tipo e lo scudo la raffigura una volta sola.
- **Colore dell'animale**: la tinta (o *al naturale*) scelta per l'animale di un campo; è il **tipo** delle pedine del campo e decide il contrasto dei loro attacchi. Può ripetersi in più campi.
- **Sfondo**: la tinta dello sfondo del campo, libera (unica regola: diversa dal colore dell'animale) e ripetibile tra i campi; è la **magia** del campo (offensiva se smalto, difensiva se metallo).
- **Slot di colore**: posto nella compagnia fornito da un campo dello stemma (8 / 4 / 2); può essere pieno (pedina nel colore dell'animale o al naturale) o vuoto (pedina non schierata).
- **Livello della magia**: potenza dell'incantesimo di un campo = livello base (3 semplice, 2 bipartito, 1 quadripartito) + slot vuoti di quel campo, max 5.
- **Carica**: mana per magia (0–5); +1 all'inizio di ogni proprio round; lanciare un incantesimo costa tanti punti quanti è il suo livello.
- **Barriera**: scudo dell'Egida dell'Aurora; assorbe i prossimi X danni prima della Resistenza, si somma e non usa il contrasto.
- **Rallentato**: Velocità −2 (minimo 1) fino al termine della prossima attivazione (Mano dell'Abisso).
- **Bloccato**: non può muoversi durante la prossima attivazione (Groviglio).
- **Contrasto**: relazione di vantaggio/svantaggio tra tinte (ruota); vale per gli attacchi delle creature e per gli incantesimi offensivi.
- **Ritorsione**: contrattacco gratuito del difensore, una volta per round.
- **Postura**: posizione araldica della figura (passante, rampante, spiegata…).

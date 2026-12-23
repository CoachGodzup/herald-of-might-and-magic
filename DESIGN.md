# Herald of Might and Magic — Design

Bozza 0.6. Tattico a turni su esagoni: disegni uno scudo araldico e quello che disegni scende in campo. Si gioca aprendo due pagine nel browser, senza installare niente: [`mock/creazione-scudo.html`](mock/creazione-scudo.html) (editor) e [`mock/plancia.html`](mock/plancia.html) (battaglia). Le regole della bozza 0.5 restano nel tag git `pre-rebalancing`.

## 1. Principio

> **Lo scudo è il tuo esercito.** Ogni segno sullo scudo ha un solo significato, e l'obiettivo è abbattere la torre nemica.

| Sullo scudo | In battaglia |
|---|---|
| **Figura** | una truppa: quante creature e con quali abilità |
| **Colore della figura** | un piccolo vantaggio e un piccolo svantaggio |
| **Sfondo** | la magia |
| **Partizione** | com'è composta la squadra |

Prima di aggiungere una regola: si riesce a leggerla sullo scudo? Se no, non entra.

## 2. Lo scudo

| Forma | Truppe | Magie | Grandezza dei gruppi | Vittorie misurate |
|---|---|---|---|---|
| Semplice | 3 uguali | 1 forte | ×1,18 | 48% |
| Bipartito | 2 + 2 | 2 medie | ×1 | 50% |
| Quadripartito | 4 diverse | 4 deboli | ×1,08 | 51% |

- Unica regola di composizione: figura e sfondo di colore diverso. Gli sfondi si possono ripetere.
- Ogni figura può essere in una delle 6 tinte o **al naturale** (colori fuori dalle 6 tinte, nessun vantaggio né svantaggio).
- **Forza della magia** = quanto scudo occupa il suo colore: un quarto 1, metà 2, tre quarti o tutto 3. Due campi dello stesso colore danno una sola magia, più forte.
- Niente Punti Arma, posti vuoti o quantità da scegliere: la grandezza del gruppo la decide la creatura.

### Il colore della figura

| Colore | Vantaggio | Svantaggio | Vittorie misurate |
|---|---|---|---|
| Rosso | +10% attacco | −10% salute | 49% |
| Nero | +5% attacco | −1 velocità | 53% |
| Oro | +5% salute | −1 velocità | 55% |
| Verde | +10% salute | −5% attacco | 59% |
| Azzurro | +1 velocità | −12% attacco | 45% |
| Argento | +1 velocità | −15% salute | 39% |
| Al naturale | – | – | 50% |

Rosso e nero colpiscono più forte, oro e verde resistono di più, azzurro e argento sono più veloci. Sul gigante, che è sempre lento, i quattro colori che toccano la velocità non hanno effetto. Il vantaggio non dipende dal nemico: non ci sono confronti tra colori, né per gli attacchi né per le magie. La ruota dei contrasti delle bozze precedenti è stata tolta perché complicava senza dare nulla.

### Il capo

La fascia in cima allo scudo, facoltativa e una sola per casata. Dà un vantaggio a tutte le truppe, reclute comprese e torre esclusa, e costa sempre il **20% della salute**.

| Capo | Vantaggio | Vittorie misurate |
|---|---|---|
| Spada | +1 attacco a testa, tranne a chi tira | 50% |
| Aquila | +1 velocità, fino a 6; +15% attacco, tranne a chi tira e alle aquile | 45% |
| Malta | ogni truppa ferita recupera 5 salute a round | 57% |
| Cannone | gli attacchi feriscono anche i nemici accanto al bersaglio, per tre quarti del danno | 46% |
| Giglio | +1 mana a round | 52% |
| Api | reclute ogni 2 round invece di 3, e più numerose (42% della truppa invece di un terzo) | 53% |
| Corona | le reclute escono veterane: attacco e salute doppi | 50% |
| Arco | +40% danni a chi tira: arcieri, centauri e fucilieri | 51% con almeno un tiratore |

- Il prezzo è uguale per tutti: si regola il vantaggio, non il costo. Senza capo si vince il 48%.
- **Eccezioni necessarie**: senza il tetto di 6 i grifoni azzurri con il capo d'aquila vincevano il 100%; con l'attacco anche a chi tira, i centauri veloci il 95%. La spada vale anche per le aquile (scelta voluta): resta escluso solo chi tira; l'impeto del capo d'aquila invece continua a non valere per le aquile.
- **Arco**: senza tiratori nello scudo è solo un costo, quindi gli scudi a caso lo ricevono solo se ne hanno uno.
- Metà degli avversari ha un capo.

### Il seme dello scudo

Ogni scudo a caso nasce da un seme di 6 lettere e cifre, scritto nell'editor e nel menu della battaglia. Riscriverlo ridà lo stesso scudo. Se poi lo si modifica il seme resta, con un pulsante per rifare l'originale. Cambiare creature, colori o capi nel codice cambia gli scudi dei semi vecchi.

## 3. Le truppe

Una truppa è una pedina con un numero. Attacco e salute sono **a testa**: la truppa fa *numero × attacco* danni, e quando perde salute ne cadono. Una truppa ferita colpisce meno.

| Creatura | Ruolo | Mestiere | Truppa | Attacco | Salute | Velocità | Raggio | Abilità | Vittorie misurate |
|---|---|---|---|---|---|---|---|---|---|
| **Leone** | Terra | tuttofare | 6 | 3 | 9 | 4 | 1 | Assalto: +1 Attacco a testa se prima ha percorso almeno 2 esagoni. | 51% |
| **Cinghiale** | Terra | veloce e resistente, poco danno | 6 | 2 | 15 | 5 | 1 | Testardo: corre, incassa e risponde a ogni attacco ravvicinato, non solo al primo del round. | 49% |
| **Cavallo** | Terra | veloce e forte, fragile | 7 | 4 | 6 | 5 | 1 | Galoppo: veloce e colpisce forte, ma cade in fretta. | 50% |
| **Gigante** | Terra | lento e forte, difende | 3 | 8 | 28 | 2 | 1 | Colosso: lento e potente, tiene il campo. Niente lo rende più veloce, né colore né capo. | 73% |
| **Aquila** | Volo | la più veloce, poco danno, fragile | 11 | 1 | 5 | 7 | 1 | Mordi e fuggi: chi viene attaccato non risponde, e dopo il colpo può usare il movimento rimasto. Contro le torri fa metà danni. In volo supera rocce e truppe. | 48% |
| **Grifone** | Volo | tuttofare | 6 | 3 | 11 | 5 | 1 | Equilibrato: attacco, salute e velocità senza punti deboli. In volo supera rocce e truppe. | 53% |
| **Angelo** | Volo | tanta difesa, poca offesa, cura | 5 | 2 | 19 | 4 | 1 | Benedizione: a fine turno cura la truppa vicina più ferita. In volo supera rocce e truppe. | 49% |
| **Viverna** | Volo | veloce, stordisce, poco danno | 6 | 2 | 12 | 6 | 1 | Veleno: chi viene colpito e sopravvive perde il prossimo turno, ma mai due di fila. In volo supera rocce e truppe. | 51% |
| **Arciere** | Tiro | forte, poco mobile | 8 | 2 | 5 | 2 | 4 | Tiro lungo: colpisce fino a 4 esagoni senza risposta. Da vicino fa metà danni; le rocce fermano il tiro. | 50% |
| **Centauro** | Tiro | meno forte, molto mobile | 5 | 2 | 16 | 5 | 3 | Tiro in corsa: si sposta molto e colpisce fino a 3 esagoni senza risposta. Da vicino fa metà danni; le rocce fermano il tiro. | 49% |
| **Fuciliere** | Tiro | colpo fortissimo, poi un turno fermo | 6 | 5 | 7 | 2 | 3 | Polvere da sparo: colpo fortissimo fino a 3 esagoni senza risposta, poi salta un turno per ricaricare. Da vicino fa metà danni; le rocce fermano il tiro. | 53% |

- Ogni creatura ha un mestiere diverso, scelto dall'utente: si ritoccano i numeri, non il mestiere. Non ci sono bonus tra ruoli: tutto viene da velocità, gittata e risposte.
- **Viverna**: chi ha appena perso un turno non può essere stordito di nuovo prima di aver agito, se no resterebbe fermo per sempre.
- **Fuciliere**: ogni suo attacco, anche da vicino, gli costa il turno dopo. Quando è attaccato risponde lo stesso.
- **Tre giganti** non si schiodano ed è voluto: con il capo delle api arrivano all'80%.
- **Disegni fuori dal gioco**: fante e cavaliere sono pronti per diventare aspetti alternativi di cinghiale e cavallo. Lupo, serpente e albero sono da parte. Gli scudi salvati con le creature di prima si aprono lo stesso.

## 4. La battaglia

- **Plancia** 9×9 (le righe dispari hanno un esagono in meno). La mappa nasce dal seed, vedi sotto.
- **Torre**: una per squadra, a metà del lato corto, con lo scudo della casata. 85 di salute, immobile, raggiungibile da tre esagoni soltanto. A inizio round fa 8 danni alla truppa nemica più vicina entro 3 esagoni. Non risponde agli attacchi, non ha colore, le magie non la toccano.
- **Reclute**: ogni tre round da ogni torre esce una piccola truppa, un terzo del normale, presa a turno dalle figure dello scudo. Agisce subito. Se gli esagoni attorno alla torre sono occupati, non esce.
- **Risanamento**: a inizio round ogni torre ridà 5 salute alle truppe amiche adiacenti, mai oltre il massimo. L'IA non si ritira apposta per curarsi.
- **Fine**: vince chi abbatte la torre o elimina tutte le truppe. Dopo 20 round vince la torre messa meglio; a parità, chi ha più salute in campo.
- **Turno**: agiscono le truppe dalla più veloce; a parità le squadre si alternano e parte sempre la stessa, scelta dal seed. Una truppa si muove e poi attacca. Una truppa senza azioni (per esempio bloccata, senza bersagli né magie da lanciare) salta il turno da sola.
- **Risposta**: chi viene attaccato da vicino e sopravvive risponde, una volta a round, con le creature rimaste.
- **Tiro**: senza risposta; le rocce lo fermano; da adiacenti fa metà danni.

### Mappe

Ogni seed ha la sua mappa (`makeMap`). Si disegna metà plancia e l'altra è la stessa girata di 180°: nessuno è avvantaggiato.

| Mappa | Terreno | Ostacoli |
|---|---|---|
| Passo delle Rocche | verde | 4-6 rocce |
| Cava di Pietra | verde con un affioramento di pietra | 4-6 rocce, sulla pietra |
| Lande Rosse | rosso con pietra | 4-6 rocce, sulla pietra |
| Laghi Gemelli | verde | due laghi e 2-4 rocce |
| Guado del Fiume | verde | un fiume da bordo a bordo, con un ponte e due guadi, e 2 rocce |
| Gola d'Ossidiana | nero con pietra | 4-6 rocce, sulla pietra |
| Piana di Neve | bianco | 2-4 rocce |

- **Rocce e acqua** fermano chi cammina; chi vola le scavalca ma non ci si ferma. Le rocce fermano anche i tiri, l'acqua no. Ponte e guado si attraversano normalmente.
- **Coerenza**: il sentiero unisce sempre le due torri e passa il fiume sul ponte; le canne crescono sulla riva, le rocce stanno sulla pietra e mai attaccate tra loro. Ogni esagono libero si raggiunge a piedi e gli schieramenti sono sempre sgombri.
- Il **tipo di terreno** è solo estetico: verde, rosso, nero e bianco (più terra battuta, pietra e acqua). `classico` è sempre il Passo delle Rocche con le stesse quattro rocce.

### Magie

Una riserva di mana per casata: +1 a round, massimo 4. Ogni magia costa 2 e se ne lancia una a round, nel turno di una propria truppa. Le cure riportano in campo i caduti, mai oltre il numero di partenza.

| Sfondo | Magia | Effetto | Forza 1 | Forza 2 | Forza 3 | Vittorie misurate (1 / 2 / 3) |
|---|---|---|---|---|---|---|
| Or | Egida dell'Aurora | barriera su una truppa | 14 | 22 | 29 | 46 / 51 / 48% |
| Argent | Rugiada Lunare | cura una truppa e le alleate vicine | 8 | 11 | 17 | 51 / 49 / 53% |
| Gueules | Vampa | danni a un nemico e a chi gli sta accanto | 8 | 10 | 13 | 55 / 55 / 49% |
| Azur | Onda d'Urto | danni a tutti i nemici in linea | 8 | 10 | 15 | 58 / 52 / 53% |
| Sable | Mano dell'Abisso | danni a un nemico, che salta il turno | 3 | 9 | 15 | 43 / 45 / 50% |
| Sinople | Groviglio | danni a un nemico, che resta bloccato | 6 | 13 | 19 | 47 / 48 / 48% |

### Magie del prototipo Campioni (`mock/campioni.html`)

Lo sfondo di ogni campo dà la magia del suo colore; la **forza** (1, 2 o 3) è la quota di scudo: un quarto 1, metà 2, tre quarti o tutto 3, e due campi dello stesso colore si sommano. Una magia di forza N costa N mana (+1 a round, massimo 4; il capo del giglio dà +1 in più) e si lancia **al posto dell'attacco** della pedina che sta muovendo, quindi più magie nello stesso round, una per pedina. I metalli (oro, argento) difendono, gli altri attaccano.

| Sfondo | Magia | Forza 1 / 2 / 3 |
|---|---|---|
| Or | Cupola d'Aurora | cupola su 1 / 7 / 19 esagoni: chi è dentro non subisce danni, spinte o urti (forza 2 e 3 anche nel round dopo) |
| Argent | Rugiada Lunare | cura 3 / 5 / piena a una pedina e 0 / 2 / 3 alle vicine; la forza 3 toglie la pietra |
| Gueules | Rogo | 1 / 2 / 3 danni ai nemici su 1 / 7 / 7 esagoni; il fuoco resta 1 / 2 / 2 round e brucia 1 a chi ci finisce |
| Azur | Maremoto | un'onda su una riga di 3 / 5 / 9 esagoni spinge i nemici di 1 / 2 / 3 e fa 0 / 1 / 3 danni |
| Sable | Abisso | 2 / 4 danni a un nemico, a forza 3 muore (il gigante perde 4) e si apre una voragine per 2 round |
| Sinople | Bosco Vivo | 1 / 2 / 3 alberi accanto al bersaglio: i nemici vicini restano radicati e perdono 1 / 2 / 3; Rogo o il Terremoto del gigante li sradicano |

`node tools/campioni.mjs` misura ogni magia da sola (`Magie, scudo intero` e `metà scudo`). Valori approssimativi, perché l'IA sfrutta poco le difese; da rifinire provando a giocare.

### Colori della figura in Campioni

Ogni figura ha un colore che le dà un piccolo vantaggio e uno svantaggio, con numeri interi pensati per le pedine (minimo 1). Sul **gigante** azzurro e argento danno metà del bonus passi (+1 invece di +2), mentre nero e oro non hanno effetto. `node tools/campioni.mjs colori` misura ogni colore contro lo stesso scudo al naturale: 50 = pari (200-250 partite, valori indicativi).

| Colore | Vantaggio | Svantaggio | Vittorie misurate |
|---|---|---|---:|
| Rosso | +1 danno da vicino (non in risposta) | −1 salute | 45% |
| Verde | +1 salute | −1 danno (minimo 1) | 44% |
| Nero | +1 danno | −1 passo, −1 salute | 57% |
| Oro | +1 salute | −2 passi | 50% |
| Azzurro | +2 passi | −1 danno (minimo 1) | 43% |
| Argento | +2 passi | −1 salute | 51% |
| Al naturale | – | – | 50% |

- Un punto di danno o di salute pesa molto più di un passo: per questo i colori veloci danno +2 passi e rosso colpisce solo da vicino.

### Capi del prototipo Campioni (`mock/campioni.js`)

Ogni capo costa **1 di salute a ogni pedina** (mai alla torre) e vale per tutte le truppe, reclute comprese. `node tools/campioni.mjs` misura ogni capo contro scudi senza capo: 50 significa che il vantaggio vale il prezzo (600 partite; misure precedenti ai colori della figura).

| Capo | Vantaggio | Vittorie misurate |
|---|---|---|
| Spada | +1 danno a chi attacca da vicino (non quando risponde), aquile comprese | 51% |
| Aquila | +4 passi a tutti; +2 ai giganti | 55% |
| Malta | a inizio round ogni pedina ferita recupera 2 di salute | 49% |
| Cannone | chi attacca fa 1 danno anche ai nemici accanto al bersaglio | 47% |
| Api | una recluta ogni 2 round invece di 3, con 1 di salute in più | 49% |
| Corona | a ogni recluta tutte le pedine guadagnano +2 di salute massima | 51% |
| Arco | +1 danno a chi tira: arcieri, centauri e fucilieri | 50% |
| Giglio | +1 mana a round | 55% |
| Leone | Impeto: +1 danno a chi colpisce dopo almeno 2 passi (non in risposta) | da misurare |
| Cinghiale | Zanne: +1 danno a chi risponde a un attacco | da misurare |
| Gigante | Sfondamento: le spinte dei tuoi attacchi spingono di 1 esagono in più | da misurare |
| Lupo | Preda: chi abbatte un nemico attaccandolo recupera 1 di salute | da misurare |
| Viverna | Scaglie: i tiri da 3 esagoni o più fanno 1 danno in meno | da misurare |

- **Nuovi capi**: Leone, Cinghiale, Gigante, Lupo e Viverna usano i token del bestiario come insegna e non sono ancora stati misurati nel bilanciamento.
- **Aquila**: dà +4 passi a tutti e metà del bonus ai giganti (+2).
- **Cannone**: con 2 danni di scoppio il vantaggio cresce troppo; resta a 1, il capo più debole della lista.
- Nel prototipo il **gigante** si muove di **2 esagoni** e ha **Terremoto**: quando si muove, i nemici accanto alla casella d'arrivo perdono 1 di salute (le reclute ancora al riparo non contano) e gli alberi lì accanto vengono sradicati. Nelle squadre miste arriva al 78%; con tre giganti all'88% (400 partite): è molto forte, da tenere d'occhio.
- **Bosco Vivo**: gli alberi creati dalla magia sono ostacoli come rocce, ma si possono togliere dal campo: il Rogo li brucia nell'area colpita e il Terremoto del gigante li sradica accanto alla casella d'arrivo.
- Una pedina **intrappolata** (radicata o bloccata) che non può muoversi, attaccare né lanciare perde il turno e non compare tra quelle da muovere. La radice dura fino alla sua prossima mossa, anche se salta il turno. Quando una pedina non ha più azioni, la sua mossa si chiude subito.

## 5. Equilibrio

`node tools/balance.mjs` fa giocare l'IA contro sé stessa con le regole vere: `creature`, `colori`, `capi`, `assalti`, `magie`, `forme`, `stili`, `mappe`, `scudi`. Obiettivo 45–55%, tollerato 40–60%. Vale per l'IA, non per le persone: i valori vanno confermati giocando.

- La torre decide il 48,9% delle partite nella prova tra creature. Una partita dura 6-8 round: torre più robusta e reclute l'hanno allungata di un paio di round.
- Un esagono di velocità vale molto più di un 10% di attacco o di salute: con malus uguali per tutti, azzurro e argento vincevano il 73%. Oggi è il contrario: verde (59%) e oro (55%) rendono più di argento (39%) e azzurro (45%). È il prossimo equilibrio da rivedere.
- **Scudi tutti uguali**: i più forti sono tre fucilieri verdi con cannone o api (85%) e tre viverne con la spada (81-84%). Le partite finite a tempo sono il 2-3%.
- **Stili**: puntare sulla torre vince il 40%, giocare misto il 52%, eliminare prima le truppe il 58%.
- **Squadre di un solo ruolo**, su qualunque mappa: terra 41-50%, volo 59-66%, tiro 38-45%. Chi tira ha bisogno di qualcuno davanti.
- **Assalto alla torre**: con velocità 7 tre aquile blu o argento abbattevano la torre in due round e vincevano il 92-100%. Le squadre miste non lo mostravano. Da qui la regola dell'aquila (metà danni alle torri), il cavallo a velocità 5 e la prova `scudi`, che misura gli scudi tutti uguali. Anche i giganti sono un assalto alla torre: a velocità 2, con nulla che li acceleri e danni normali alle torri, restano molto forti negli assalti e nella prova tra creature (media 73%); è un'esagerazione voluta della nuova velocità 2, da tenere d'occhio.
- A squadre identiche chi muove per primo vince il 43%: un piccolo svantaggio, ma lo decide il seed e tocca a entrambi. Alternare chi inizia a ogni round dava due mosse di fila e decideva le partite: non reintrodurlo.
- **Errore storico**: fino alla bozza 0.5 le creature di terra si muovevano di un solo esagono per volta, qualunque fosse la velocità, e l'IA non proseguiva. Le misure di allora non sono confrontabili con queste.

## 6. Interfaccia

- **Aspetto**: tutto è un oggetto sul tavolo. Finestre in cornice di legno con angoli dorati, pulsanti intagliati (dorato solo quello principale), schede di pergamena, sigillo di ceralacca per chiudere, icone piene da gioco da tavolo. Niente angoli tondi, ombre da sito o interruttori barrati. Lo stile sta in `mock/ui.css`.
- **Easter egg**: nel popup dell'editor, un clic sulla scheda del gigante già scelto alterna gigante e gigantessa. Vale per quel campo, resta nello scudo salvato e arriva in battaglia. Cambia solo il disegno.
- **Editor**: uno scudo gigante da cliccare. Ogni campo apre un popup con figure divise per ruolo, scheda, colore, sfondo. Tutorial in 4 schede, riaperto dal pulsante *?*. Con `?campioni` o `?modalita=campioni` mostra le regole di Campioni e **Gioca** apre `campioni.html`; default `plancia.html` (`?modalita=plancia`).
- **Battaglia**: la plancia è la scena e riempie lo spazio, senza cornice attorno. In alto squadre, ordine dei turni e salute delle due torri; in basso la truppa puntata, le magie e *Attendi*. Su ogni truppa il numero di creature. Una sola frase di suggerimento, con danni e caduti previsti.
- **Due modi di giocare**: *Gioca* chiede se sfidare il computer o giocare in due sullo stesso schermo. In due la squadra 2 disegna il suo scudo dopo la prima; in battaglia magie, suggerimenti e comandi sono di chi ha il turno, con un terzo di secondo di pausa al cambio di mano. *Nuova battaglia* tiene gli scudi e cambia mappa.
- **Avversario**: generato da un seed (`#seed=...`); `classico` è sempre Casa del Cinghiale.
- **Fine partita**: lo stemma del vincitore compare dentro l'achievement di Molony, con i lambrecchini ritinti del colore del primo campo dello scudo e una corona sull'elmo al posto del cimiero; il nome della casata sta su un nastro Kenney. L'alloro e il teschio sono ridisegnati in palette Sodacan Or (`assets/victory/`).
- **Menu della battaglia**: le voci stanno dentro un mantello araldico coronato, svuotato dello stemma (`assets/menu/manto.png`).
- **IA**: prova ogni esagono raggiungibile e ogni bersaglio e sceglie lo scambio migliore; nei primi round evita di esporsi. `FOCUS` regola quanto le interessa la torre.
- **Accessibilità**: tratteggi araldici per ogni tinta nell'editor, tastiera (`1`–`4` magie, `Spazio` attendi, `Esc` annulla, `+` `-` `0` zoom), *riduci movimento* rispettato.

## 7. Bestiario

### Fonti Wikimedia Commons — bestiario in stile Sodacan

Gli asset del bestiario sono SVG in **stile Sodacan** da Wikimedia Commons, scelti dalla [pagina di Ashoppio](https://commons.wikimedia.org/wiki/User:Ashoppio/sodacan) e dalla [galleria di SaluteVII](https://commons.wikimedia.org/wiki/User:SaluteVII/Gallery_of_Sodacan-style_assets). Autori, licenze e modifiche sono dettagliati in [`CREDITS.md`](CREDITS.md); i sorgenti sono in `assets/sodacan/src/` con metadati in `assets/sodacan/manifest.json`.

| Creatura | File Commons | Autore | Licenza |
|---|---|---|---|
| Leone | [Coat of arms of Malawi.svg](https://commons.wikimedia.org/wiki/File:Coat_of_arms_of_Malawi.svg) (solo il leone) | Sodacan | CC BY-SA 3.0 |
| Aquila | [Giustenice-Stemma2.svg](https://commons.wikimedia.org/wiki/File:Giustenice-Stemma2.svg) | Ashoppio | CC BY-SA 4.0 |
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
| Gigante | [Coat of Arms of Posen.svg](https://commons.wikimedia.org/wiki/File:Coat_of_Arms_of_Posen.svg) e [Wildman Supporter (Heraldry).svg](https://commons.wikimedia.org/wiki/File:Wildman_Supporter_(Heraldry).svg) (clava) | Glasshouse; clava di Sodacan | CC BY-SA 3.0 |
| Gigante (femmina) | [Coat of Arms of the Principality of Schwarzburg-Rudolstadt.svg](https://commons.wikimedia.org/wiki/File:Coat_of_Arms_of_the_Principality_of_Schwarzburg-Rudolstadt.svg) | Glasshouse / Doc Taxon | CC BY-SA 4.0 |
| Albero | [Bornasco-stemma.svg](https://commons.wikimedia.org/wiki/File:Bornasco-stemma.svg) | CoachGodzup | CC BY 4.0 |
| Cavallo | [Coat of Arms of Dartford Grammar School for Girls.svg](https://commons.wikimedia.org/wiki/File:Coat_of_Arms_of_Dartford_Grammar_School_for_Girls.svg) | ProfAuthor (cavallo da Arms of Kent County Council di Fenn-O-maniC, a sua volta da Arms of Mark Phillips) | CC BY-SA 4.0 |
| Angelo | [Angelic Supporter (Heraldry).svg](https://commons.wikimedia.org/wiki/File:Angelic_Supporter_(Heraldry).svg) | Sodacan | CC BY-SA 3.0 |

**Effetti e suoni**: sprite del [Kenney Particle Pack](https://kenney.nl/assets/particle-pack) (CC0) in `assets/kenney/vfx/` (animazioni) e `assets/kenney/particle-pack/` (icone delle magie); suoni in `assets/audio/`. Si rigenerano con `tools/build-fx.py`; fonti in `CREDITS.md`.

**Palette e ricoloro**: ogni tinta usa 3 sfumature *Inside* (chiara, media, scura) + 1 colore *Outline* per i bordi esterni ([Sodacan color palette.svg](https://commons.wikimedia.org/wiki/File:Sodacan_color_palette.svg)); dettagli e versione *al naturale* usano la [palette non comune](https://commons.wikimedia.org/wiki/File:Sodacan_uncommon_color_palette.svg): leone con i colori originali di Sodacan (corpo fulvo e criniera bruna; nelle tinte la criniera segue il corpo, un tono più scura), aquila Brunatre con becco e zampe Buff e lingua Gules, grifone con corpo Tenne e i colori dell'aquila americana (testa Argent, ali Brunatre, becco e zampe Or, artigli Sable, lingua Gules, occhi naturali), cinghiale Brunatre con setole e zoccoli Sable, lupo Brunatre, viverna Orange (creatura fantastica, a contrasto) con corna e placche ventrali Buff, spine e artigli Sable, lingua Gules e denti Argent, serpente Celestial Azure, centauro con zoccoli Sable, cavallo con occhi Argent/Sable e zoccoli Sable; gigantessa easter egg con foglie Tenne e copertura di foglie sul seno. Lo strumento `tools/sodacan.py` e l'agente `.opencode/agents/sodacan.md` eseguono il ricoloro; `tools/build-bestiary-tokens.py` genera i **126 token PNG 96×96** (`assets/tokens/`, `assets/tokens.json`) e le copie 512×512 (`assets/tokens-hd/`).

**Orso e cavaliere a cavallo** (non ancora usati): se serviranno, partire da [Coat of arms of Princess Marie of Denmark.svg](https://commons.wikimedia.org/wiki/File:Coat_of_arms_of_Princess_Marie_of_Denmark.svg) di Sodacan, CC BY-SA 3.0. Quando si usa, va aggiunto anche a `CREDITS.md`.

**Lancieri** (non ancora usati): se serviranno, partire da [Royal Coat of Arms of the Kingdom of Hawaii.svg](https://commons.wikimedia.org/wiki/File:Royal_Coat_of_Arms_of_the_Kingdom_of_Hawaii.svg) di Sodacan, CC BY-SA 3.0. Anche questo, quando si usa, va aggiunto a `CREDITS.md`.

**Catalogo futuro** (file PD già individuati nella stessa serie, o di Vinycomb): Cervo (Stag Trippant), Unicorno, Drago segreante, Aquila bicipite, Coccatrice, Basilisco, Idra, Pegaso, Cane talbot, Cinghiale passante.

### Pipeline degli asset

- `scripts/fetch-assets.mjs` scarica i file sorgente da Commons **fissando la revisione** (URL con `oldid`) e li salva in `assets/source/`; genera automaticamente `CREDITS.md` con titolo, autore, licenza e link.
- `scripts/build-sprites.mjs` normalizza ogni SVG (rimozione sfondo, unione dei tracciati in silhouette) e produce **7 varianti per creatura** (42 sprite totali):
  - *al naturale*: palette naturalistica (leone ocra, aquila bruna, cinghiale grigio…);
  - 6 tinte: tinta piatta con leggera ombreggiatura; Or e Argent con gradiente metallico.
- Output: SVG ottimizzati (SVGO) per l'editor stemma e atlanti PNG @2x (o SVG inline) per il campo di battaglia.
- Se un SVG non è normalizzabile in modo pulito, il fallback è la silhouette ricavata dal canale alpha.
- Nel **mock v0.5** (editor e plancia) le sagome delle 6 creature sono già ricavate dai file PD (silhouette bianche 128×128 usate come maschera: `mask` SVG nella plancia, `mask-image` CSS nei ritratti) e ricolorate con i colori di tinta o in tonalità naturali.

## 8. Idee in attesa

- **Aspetti alternativi** delle figure, con le stesse regole.
- Cliccare un nemico lontano per avvicinarsi e attaccare in un gesto solo.
- Difficoltà.

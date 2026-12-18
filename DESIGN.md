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
| Bipartito | 2 + 2 | 2 medie | ×1 | 56% |
| Quadripartito | 4 diverse | 4 deboli | ×1,08 | 46% |

- Unica regola di composizione: figura e sfondo di colore diverso. Gli sfondi si possono ripetere.
- Ogni figura può essere in una delle 6 tinte o **al naturale** (colori fuori dalle 6 tinte, nessun vantaggio né svantaggio).
- **Forza della magia** = quanto scudo occupa il suo colore: un quarto 1, metà 2, tre quarti o tutto 3. Due campi dello stesso colore danno una sola magia, più forte.
- Niente Punti Arma, posti vuoti o quantità da scegliere: la grandezza del gruppo la decide la creatura.

### Il colore della figura

| Colore | Vantaggio | Svantaggio | Vittorie misurate |
|---|---|---|---|
| Rosso | +10% attacco | −10% salute | 51% |
| Nero | +5% attacco | −1 velocità | 58% |
| Oro | +5% salute | −1 velocità | 55% |
| Verde | +10% salute | −5% attacco | 53% |
| Azzurro | +1 velocità | −20% attacco | 44% |
| Argento | +1 velocità | −20% salute | 47% |
| Al naturale | – | – | 43% |

Rosso e nero colpiscono più forte, oro e verde resistono di più, azzurro e argento sono più veloci. Il vantaggio non dipende dal nemico: non ci sono confronti tra colori, né per gli attacchi né per le magie. La ruota dei contrasti delle bozze precedenti è stata tolta perché complicava senza dare nulla.

## 3. Le truppe

Una truppa è una pedina con un numero. Attacco e salute sono **a testa**: la truppa fa *numero × attacco* danni, e quando perde salute ne cadono. Una truppa ferita colpisce meno.

| Creatura | Ruolo | Truppa | Attacco | Salute | Velocità | Raggio | Abilità | Vittorie misurate |
|---|---|---|---|---|---|---|---|---|
| **Leone** | Terra | 6 | 3 | 10 | 4 | 1 | Assalto: +1 Attacco a testa se prima ha percorso almeno 2 esagoni. | 53% |
| **Cinghiale** | Terra | 8 | 2 | 12 | 3 | 1 | Testardo: risponde a ogni attacco ravvicinato, non solo al primo del round. | 52% |
| **Cavallo** | Terra | 6 | 3 | 10 | 6 | 1 | Galoppo: la creatura di terra più veloce. | 52% |
| **Gigante** | Terra | 3 | 6 | 30 | 2 | 1 | Sfondatore: danni doppi alle torri. | 49% |
| **Aquila** | Volo | 9 | 2 | 6 | 6 | 1 | Picchiata: chi viene attaccato non risponde. In volo supera rocce e truppe. | 56% |
| **Grifone** | Volo | 6 | 3 | 10 | 5 | 1 | Colpisci e fuggi: dopo l'attacco può usare il movimento rimasto. In volo supera rocce e truppe. | 49% |
| **Angelo** | Volo | 5 | 4 | 10 | 5 | 1 | Benedizione: a fine turno cura la truppa vicina più ferita. In volo supera rocce e truppe. | 45% |
| **Arciere** | Tiro | 8 | 2 | 8 | 2 | 4 | Tiro lungo: colpisce fino a 4 esagoni senza risposta. Da vicino fa metà danni; le rocce fermano il tiro. | 48% |
| **Centauro** | Tiro | 5 | 2 | 19 | 4 | 3 | Tiro in corsa: colpisce fino a 3 esagoni senza risposta. Da vicino fa metà danni; le rocce fermano il tiro. | 49% |

- **Terra**: cinghiale e gigante reggono bene chi vola; il cavallo raggiunge chi tira. **Volo**: scavalca rocce e truppe e piomba su chi tira. **Tiro**: logora i lenti e soffre chi arriva in fretta. Non ci sono bonus tra ruoli: viene da velocità, gittata e risposte.
- **Disegni fuori dal gioco**: viverna, fuciliere, fante e cavaliere sono pronti per diventare aspetti alternativi di grifone, arciere, cinghiale e cavallo. Lupo, serpente e albero sono da parte. Gli scudi salvati con le creature di prima si aprono lo stesso.

## 4. La battaglia

- **Plancia** 9×9 speculare (le righe dispari hanno un esagono in meno), con quattro rocce. Prato, sentiero, fiori e sassi cambiano col seed e sono solo estetici.
- **Torre**: una per squadra, a metà del lato corto, con lo scudo della casata. 85 di salute, immobile, raggiungibile da tre esagoni soltanto. A inizio round fa 8 danni alla truppa nemica più vicina entro 3 esagoni. Non risponde agli attacchi, non ha colore, le magie non la toccano.
- **Reclute**: ogni tre round da ogni torre esce una piccola truppa, un terzo del normale, presa a turno dalle figure dello scudo. Agisce subito. Se gli esagoni attorno alla torre sono occupati, non esce.
- **Fine**: vince chi abbatte la torre o elimina tutte le truppe. Dopo 20 round vince la torre messa meglio; a parità, chi ha più salute in campo.
- **Turno**: agiscono le truppe dalla più veloce; a parità le squadre si alternano e parte sempre la stessa, scelta dal seed. Una truppa si muove e poi attacca.
- **Risposta**: chi viene attaccato da vicino e sopravvive risponde, una volta a round, con le creature rimaste.
- **Tiro**: senza risposta; le rocce lo fermano; da adiacenti fa metà danni.

### Magie

Una riserva di mana per casata: +1 a round, massimo 4. Ogni magia costa 2 e se ne lancia una a round, nel turno di una propria truppa. Le cure riportano in campo i caduti, mai oltre il numero di partenza.

| Sfondo | Magia | Effetto | Forza 1 | Forza 2 | Forza 3 | Vittorie misurate (1 / 2 / 3) |
|---|---|---|---|---|---|---|
| Or | Egida dell'Aurora | barriera su una truppa | 14 | 22 | 29 | 46 / 54 / 45% |
| Argent | Rugiada Lunare | cura una truppa e le alleate vicine | 8 | 11 | 17 | 50 / 52 / 52% |
| Gueules | Vampa | danni a un nemico e a chi gli sta accanto | 8 | 10 | 13 | 53 / 51 / 48% |
| Azur | Onda d'Urto | danni a tutti i nemici in linea | 8 | 10 | 15 | 52 / 45 / 54% |
| Sable | Mano dell'Abisso | danni a un nemico, che salta il turno | 3 | 9 | 15 | 52 / 46 / 49% |
| Sinople | Groviglio | danni a un nemico, che resta bloccato | 6 | 13 | 19 | 47 / 52 / 52% |

## 5. Equilibrio

`node tools/balance.mjs` fa giocare l'IA contro sé stessa con le regole vere: `creature`, `colori`, `magie`, `forme`, `stili`. Obiettivo 45–55%, tollerato 40–60%. Vale per l'IA, non per le persone: i valori vanno confermati giocando.

- La torre decide il 58,3% delle partite nella prova tra creature. Una partita dura 6-8 round: torre più robusta e reclute l'hanno allungata di un paio di round.
- Un esagono di velocità vale molto più di un 10% di attacco o di salute: con malus uguali per tutti, azzurro e argento vincevano il 73%.
- **Stili**: puntare sulla torre vince il 48%, giocare misto il 45%, eliminare prima le truppe il 56%.
- Chi muove per primo vince circa il 50%. Alternare chi inizia a ogni round dava due mosse di fila e decideva le partite: non reintrodurlo.
- **Errore storico**: fino alla bozza 0.5 le creature di terra si muovevano di un solo esagono per volta, qualunque fosse la velocità, e l'IA non proseguiva. Le misure di allora non sono confrontabili con queste.

## 6. Interfaccia

- **Editor**: uno scudo gigante da cliccare. Ogni campo apre un popup con figure divise per ruolo, scheda, colore, sfondo. Tutorial in 4 schede, riaperto dal pulsante *?*.
- **Battaglia**: la plancia è la scena e riempie lo spazio, senza cornice attorno. In alto squadre, ordine dei turni e salute delle due torri; in basso la truppa puntata, le magie e *Attendi*. Su ogni truppa il numero di creature. Una sola frase di suggerimento, con danni e caduti previsti.
- **Avversario**: generato da un seed (`#seed=...`); `classico` è sempre Casa del Cinghiale.
- **IA**: prova ogni esagono raggiungibile e ogni bersaglio e sceglie lo scambio migliore; nei primi round evita di esporsi. `FOCUS` regola quanto le interessa la torre.
- **Accessibilità**: tratteggi araldici per ogni tinta nell'editor, tastiera (`1`–`4` magie, `Spazio` attendi, `Esc` annulla, `+` `-` `0` zoom), *riduci movimento* rispettato.

## 7. Bestiario

### Fonti Wikimedia Commons — bestiario in stile Sodacan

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
| Cavallo | [Coat of Arms of Dartford Grammar School for Girls.svg](https://commons.wikimedia.org/wiki/File:Coat_of_Arms_of_Dartford_Grammar_School_for_Girls.svg) | ProfAuthor (cavallo da Arms of Kent County Council di Fenn-O-maniC, a sua volta da Arms of Mark Phillips) | CC BY-SA 4.0 |
| Angelo | [Angelic Supporter (Heraldry).svg](https://commons.wikimedia.org/wiki/File:Angelic_Supporter_(Heraldry).svg) | Sodacan | CC BY-SA 3.0 |

**Effetti e suoni**: sprite del [Kenney Particle Pack](https://kenney.nl/assets/particle-pack) (CC0) in `assets/kenney/vfx/` (animazioni) e `assets/kenney/particle-pack/` (icone delle magie); suoni in `assets/audio/`. Si rigenerano con `tools/build-fx.py`; fonti in `CREDITS.md`.

**Palette e ricoloro**: ogni tinta usa 3 sfumature *Inside* (chiara, media, scura) + 1 colore *Outline* per i bordi esterni ([Sodacan color palette.svg](https://commons.wikimedia.org/wiki/File:Sodacan_color_palette.svg)); dettagli e versione *al naturale* usano la [palette non comune](https://commons.wikimedia.org/wiki/File:Sodacan_uncommon_color_palette.svg): leone con criniera e ciuffo della coda Buff e corpo Tenne, aquila Brunatre/Or, grifone con corpo Tenne come il leone e i colori dell'aquila americana (testa Argent, ali Brunatre, becco e zampe Or, artigli Sable), cinghiale Brunatre, lupo Brunatre, viverna Orange (creatura fantastica, a contrasto), serpente Celestial Azure. Lo strumento `tools/sodacan.py` e l'agente `.opencode/agents/sodacan.md` eseguono il ricoloro; `tools/build-bestiary-tokens.py` genera i **49 token PNG 96×96** (`assets/tokens/`, `assets/tokens.json`).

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

- **Armi nel capo dello scudo** (spada, scettro, fucile): solo quando la base è divertente da giocare.
- **Aspetti alternativi** delle figure, con le stesse regole.
- Cliccare un nemico lontano per avvicinarsi e attaccare in un gesto solo.
- Mappe diverse, difficoltà, due giocatori sullo stesso computer.

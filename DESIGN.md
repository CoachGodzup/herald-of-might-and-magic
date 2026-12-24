# Herald of Might and Magic — Design

Bozza 0.6. Tattico a turni su esagoni: disegni uno scudo araldico e quello che disegni scende in campo. Si gioca aprendo due pagine nel browser, senza installare niente: [`mock/creazione-scudo.html`](mock/creazione-scudo.html) (editor) e [`mock/campioni.html`](mock/campioni.html) (battaglia). Le regole stanno in [`mock/campioni.js`](mock/campioni.js). La versione con le truppe numerate è nel tag git `plancia-classica`, quella della bozza 0.5 nel tag `pre-rebalancing`.

## 1. Principio

> **Lo scudo è il tuo esercito.** Ogni segno sullo scudo ha un solo significato, e l'obiettivo è abbattere la torre nemica.

| Sullo scudo | In battaglia |
|---|---|
| **Figura** | due pedine con le loro abilità |
| **Colore della figura** | un piccolo vantaggio e un piccolo svantaggio |
| **Sfondo** | la magia |
| **Partizione** | com'è composta la squadra |

Prima di aggiungere una regola: si riesce a leggerla sullo scudo? Se no, non entra.

## 2. Lo scudo

| Forma | Pedine | Magie | Salute |
|---|---|---|---|
| Semplice | 3 figure uguali: 6 pedine | 1, di forza 3 | +2 a pedina |
| Bipartito | 2 + 2 figure: 8 pedine | 2, di forza 2 | – |
| Quadripartito | 4 figure diverse: 8 pedine | 4, di forza 1 | – |

- Unica regola di composizione: figura e sfondo di colore diverso. Gli sfondi si possono ripetere.
- Ogni figura può essere in una delle 6 tinte o **al naturale** (colori fuori dalle 6 tinte, nessun vantaggio né svantaggio).
- **Forza della magia** = quanto scudo occupa il suo colore: un quarto 1, metà 2, tre quarti o tutto 3. Due campi dello stesso colore danno una sola magia, più forte.
- Niente Punti Arma, posti vuoti o quantità da scegliere.

### Il colore della figura

Numeri interi pensati per le pedine; danno e salute non scendono mai sotto 1. Sul **gigante** azzurro e argento danno metà dei passi (+1 invece di +2), nero e oro non hanno effetto.

| Colore | Vantaggio | Svantaggio |
|---|---|---|
| Rosso | +1 danno da vicino (non in risposta) | −1 salute |
| Verde | +1 salute | −1 danno |
| Nero | +1 danno | −1 passo, −1 salute |
| Oro | +1 salute | −2 passi |
| Azzurro | +2 passi | −1 danno |
| Argento | +2 passi | −1 salute |
| Al naturale | – | – |

Il vantaggio non dipende dal nemico: non ci sono confronti tra colori, né per gli attacchi né per le magie.

### Il capo

La fascia in cima allo scudo, facoltativa e una sola per casata. Costa sempre **1 di salute a ogni pedina** (mai alla torre) e vale per tutte le pedine, reclute comprese.

| Capo | Vantaggio |
|---|---|
| Spada | +1 danno a chi colpisce da vicino (non quando risponde), aquile comprese |
| Aquila | +4 passi a tutti; ai giganti +2 |
| Malta | a inizio round ogni pedina ferita recupera 2 di salute |
| Cannone | chi attacca fa 1 danno anche ai nemici accanto al bersaglio |
| Api | una recluta ogni 2 round invece di 3, con 1 di salute in più |
| Corona | a ogni recluta tutte le pedine guadagnano +2 di salute massima |
| Arco | +1 danno a chi tira |
| Giglio | +1 mana a round |
| Leone | Impeto: +1 danno a chi colpisce dopo almeno 2 passi (non in risposta) |
| Cinghiale | Zanne: +1 danno a chi risponde a un attacco |
| Gigante | Sfondamento: le spinte dei tuoi attacchi arrivano 1 esagono più in là |
| Lupo | Preda: chi abbatte un nemico attaccandolo recupera 1 di salute |
| Viverna | Scaglie: i tiri da 3 esagoni o più fanno 1 danno in meno |

- Negli scudi a caso l'arco arriva solo a chi ha un tiratore, lo sfondamento solo a chi ha una figura che spinge.
- Leone, Cinghiale, Gigante, Lupo e Viverna usano il token del bestiario come insegna; gli altri hanno un'insegna propria.

### Il seme dello scudo

Ogni scudo a caso nasce da un seme di 6 lettere e cifre, scritto nell'editor e nel menu della battaglia. Riscriverlo ridà lo stesso scudo. Se poi lo si modifica il seme resta, con un pulsante per rifare l'originale. Cambiare creature, colori o capi nel codice cambia gli scudi dei semi vecchi.

## 3. Le pedine

Ogni pedina ha poca salute e colpisce sempre a piena forza: i conti si fanno a mente.

| Creatura | Ruolo | Salute | Danno | Passi | Tiro | Abilità |
|---|---|---:|---:|---:|---:|---|
| **Leone** | Terra | 4 | 2 | 4 | – | Assalto: +1 danno se prima fa almeno 2 passi. |
| **Cinghiale** | Terra | 6 | 1 | 5 | – | Spinta: sposta di 1 chi colpisce. |
| **Cavallo** | Terra | 4 | 2 | 4 | – | Carica: se prima fa almeno 2 passi, spinge di 1. |
| **Gigante** | Terra | 5 | 3 | 2 | – | Spinge di 2 chi colpisce, nessuno può spostarlo. Terremoto: quando si muove, i nemici accanto all'arrivo perdono 1 e gli alberi lì accanto sono sradicati. |
| **Aquila** | Volo | 4 | 1 | 6 | – | Mordi e fuggi: chi è colpito non risponde più a nessuno per il round; dopo il colpo ha almeno 3 passi per scappare. Danno doppio alle torri. |
| **Grifone** | Volo | 3 | 2 | 4 | – | Artigli: spinge di 1 chi colpisce. |
| **Angelo** | Volo | 7 | 1 | 4 | – | Benedizione: a fine mossa ridà 1 di salute al vicino più ferito. |
| **Viverna** | Volo | 4 | 1 | 6 | 2 | Sguardo di pietra: chi è colpito diventa pietra, non risponde e perde la prossima mossa, mai due di fila. |
| **Arciere** | Tiro | 3 | 2 | 2 | 4 | Tira senza risposta. Da vicino fa 1 danno. |
| **Centauro** | Tiro | 6 | 1 | 5 | 3 | Tira senza risposta, e corre. |
| **Fuciliere** | Tiro | 3 | 3 | 2 | 3 | Dopo ogni attacco salta un round per ricaricare. Da vicino fa 1 danno. |

- Ogni creatura ha un mestiere diverso, scelto dall'autore del gioco: si ritoccano i numeri, non il mestiere. Non ci sono bonus tra ruoli.
- **Disegni fuori dal gioco**: fante e cavaliere sono pronti per diventare aspetti alternativi di cinghiale e cavallo. Lupo, serpente e albero sono da parte. Gli scudi salvati con le creature di prima si aprono lo stesso.

## 4. La battaglia

- **Plancia** 9×9 (le righe dispari hanno un esagono in meno). La mappa nasce dal seed, vedi sotto.
- **Turni**: le squadre si alternano muovendo **una pedina alla volta**, a scelta di chi ha il turno. Il round finisce quando tutte hanno mosso. Chi inizia lo decide il seed, ed è lo stesso a ogni round.
- **Mossa**: la pedina si muove e poi attacca, oppure lancia una magia, oppure chiude con *Fine mossa*. A terra non si attraversa nessuno; chi vola scavalca pedine, rocce e acqua. Finché non ha colpito si può tornare indietro (non dopo un terremoto).
- **Risposta**: chi è attaccato da vicino, sopravvive e resta accanto risponde, una volta a round.
- **Spinte e urti**: la spinta va nella direzione del colpo. Contro una roccia, un muro o un'altra pedina è un urto: 1 danno (anche alla pedina urtata). In acqua, in una voragine o fuori dalle mappe senza muro la pedina è fuori gioco. Chi vola non annega: si ferma sulla riva.
- **Tiro**: senza risposta; le rocce lo fermano, l'acqua no.
- **Torre**: una per squadra, a metà del lato corto, con lo scudo della casata. 12 di salute, immobile, non risponde. A inizio round fa 1 danno al nemico più vicino entro 3 esagoni e ridà 1 di salute agli amici accanto.
- **Reclute**: ogni tre round da ogni torre esce una pedina, presa a turno dai campi dello scudo. Agisce subito ed è al riparo dagli attacchi fino al round dopo. Se gli esagoni attorno alla torre sono occupati, non esce.
- **Fine**: vince chi abbatte la torre o elimina tutte le pedine. Dopo 20 round vince la torre messa meglio; a parità, chi ha più salute in campo.

### Mappe

Ogni seed ha la sua mappa (`makeMap`). Si disegna metà plancia e l'altra è la stessa girata di 180°: nessuno è avvantaggiato.

| Mappa | Terreno | Rocce | Acqua | Ai bordi |
|---|---|---|---|---|
| Passo delle Rocche | verde | 8-12 | – | si cade |
| Cava di Pietra | verde con un affioramento di pietra | 8-12, sulla pietra | – | muro |
| Lande Rosse | rosso con pietra | 8-12, sulla pietra | – | muro |
| Laghi Gemelli | verde | 6-8 | due laghi | si cade |
| Guado del Fiume | verde | 4-6 | un fiume con un ponte e due guadi | si cade |
| Gola d'Ossidiana | nero con pietra | 8-12, sulla pietra | – | muro |
| Piana di Neve | bianco | 6-8 | – | si cade |

- **Coerenza**: il sentiero unisce sempre le due torri e passa il fiume sul ponte; le rocce non si toccano tra loro. Ogni esagono libero si raggiunge a piedi.
- **Caselle speciali**, una coppia di ciascuna: il **tempio** ridà 2 di salute a chi ci sta a inizio round; dalla **torre di guardia** chi tira fa +1 danno.
- Il tipo di terreno è solo estetico. Il seed `classico` è sempre il Passo delle Rocche con le stesse rocce.

### Magie

Lo sfondo di ogni campo dà la magia del suo colore. Una magia di forza N costa N mana (+1 a round, massimo 4) e si lancia **al posto dell'attacco** della pedina che sta muovendo: nello stesso round se ne possono lanciare più d'una, una per pedina. I metalli difendono, gli smalti attaccano. Sulla torre hanno effetto solo la Cupola (la protegge) e il Rogo (la brucia).

| Sfondo | Magia | Effetto a forza 1 / 2 / 3 |
|---|---|---|
| Or | Cupola d'Aurora | cupola su 1 / 7 / 19 esagoni: chi è dentro non subisce danni, spinte o urti (forza 2 e 3 anche nel round dopo) |
| Argent | Rugiada Lunare | cura 3 / 5 / piena a una pedina e 0 / 2 / 3 alle vicine; la forza 3 toglie la pietra |
| Gueules | Rogo | 1 / 2 / 3 danni ai nemici su 1 / 7 / 7 esagoni; il fuoco resta 1 / 2 / 2 round e brucia 1 a chi ci finisce |
| Azur | Maremoto | un'onda su una riga di 3 / 5 / 9 esagoni spinge i nemici di 1 / 2 / 3 e fa 0 / 1 / 3 danni |
| Sable | Abisso | 2 / 4 danni a un nemico; a forza 3 muore (il gigante perde 4) e si apre una voragine per 2 round |
| Sinople | Bosco Vivo | 1 / 2 / 3 alberi accanto al bersaglio: i nemici vicini restano radicati e perdono 1 / 2 / 3 |

- Gli alberi del Bosco Vivo sono ostacoli come rocce, ma si tolgono: il Rogo li brucia, il Terremoto del gigante li sradica.
- Una pedina radicata non si muove alla sua prossima mossa, ma può attaccare. Chi non può muoversi, attaccare né lanciare perde il turno.

## 5. Equilibrio

Le percentuali di vittoria di creature, forme, colori, capi e magie, con il metodo e cosa resta da sistemare, stanno in [`EQUILIBRIO.md`](EQUILIBRIO.md).

## 6. Interfaccia

- **Aspetto**: tutto è un oggetto sul tavolo. Finestre in cornice di legno con angoli dorati, pulsanti intagliati (dorato solo quello principale), schede di pergamena, sigillo di ceralacca per chiudere, icone piene da gioco da tavolo. Niente angoli tondi, ombre da sito o interruttori barrati. Lo stile sta nei fogli di `mock/`: `tokens.css` (colori), `base.css`, `components.css` (finestre e pulsanti), `battle.css` ed `editor.css`.
- **Easter egg**: nel popup dell'editor, un clic sulla scheda del gigante già scelto alterna gigante e gigantessa. Vale per quel campo, resta nello scudo salvato e arriva in battaglia. Cambia solo il disegno.
- **Editor**: uno scudo gigante da cliccare. Ogni campo apre un popup con figure divise per ruolo, scheda, colore, sfondo. Tutorial in 4 schede, riaperto dal pulsante *?*. **Gioca** apre la battaglia.
- **Battaglia**: la plancia è la scena e riempie lo spazio. In alto round, salute delle due torri e chi deve ancora muovere; in basso le magie, il suggerimento, la scheda della pedina e *Fine mossa*. Prima di colpire si vedono danni, spinta e caduti previsti.
- **Telefoni**: i comandi stanno tutti sullo schermo. Le magie sono su una riga che scorre di lato; non si aprono popup, l'effetto si legge nel suggerimento toccando la magia. Di traverso la plancia sta a sinistra e i comandi a destra.
- **Due modi di giocare**: contro il computer (Facile, Normale, Difficile) o in due sullo stesso schermo. In due la squadra 2 disegna il suo scudo dopo la prima. *Nuova battaglia* tiene gli scudi e cambia mappa.
- **Avversario**: generato da un seed (`#seed=...`); `classico` è sempre Casa del Cinghiale.
- **Fine partita**: lo stemma del vincitore compare dentro l'achievement di Molony, con i lambrecchini ritinti del colore del primo campo dello scudo e una corona sull'elmo al posto del cimiero; il nome della casata sta su un nastro Kenney. L'alloro e il teschio sono ridisegnati in palette Sodacan Or (`assets/victory/`).
- **Menu della battaglia**: le voci stanno dentro un mantello araldico coronato, svuotato dello stemma (`assets/menu/manto.png`).
- **IA**: per ogni pedina prova ogni esagono raggiungibile e ogni bersaglio e sceglie la mossa che rende di più; alle difficoltà basse sbaglia di proposito e a Facile non usa magie.
- **Accessibilità**: tratteggi araldici per ogni tinta nell'editor, tastiera (`1`–`6` magie, `Spazio` fine mossa, `Esc` annulla, `+` `-` `0` zoom), *riduci movimento* rispettato.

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

**Effetti e suoni**: sprite del [Kenney Particle Pack](https://kenney.nl/assets/particle-pack) (CC0) in `assets/kenney/vfx/` (animazioni e icone delle magie); suoni in `assets/audio/`. Si rigenerano con `tools/build-fx.py`; fonti in `CREDITS.md`.

**Palette e ricoloro**: ogni tinta usa 3 sfumature *Inside* (chiara, media, scura) + 1 colore *Outline* per i bordi esterni ([Sodacan color palette.svg](https://commons.wikimedia.org/wiki/File:Sodacan_color_palette.svg)); dettagli e versione *al naturale* usano la [palette non comune](https://commons.wikimedia.org/wiki/File:Sodacan_uncommon_color_palette.svg): leone con i colori originali di Sodacan (corpo fulvo e criniera bruna; nelle tinte la criniera segue il corpo, un tono più scura), aquila Brunatre con becco e zampe Buff e lingua Gules, grifone con corpo Tenne e i colori dell'aquila americana (testa Argent, ali Brunatre, becco e zampe Or, artigli Sable, lingua Gules, occhi naturali), cinghiale Brunatre con setole e zoccoli Sable, lupo Brunatre, viverna Orange (creatura fantastica, a contrasto) con corna e placche ventrali Buff, spine e artigli Sable, lingua Gules e denti Argent, serpente Celestial Azure, centauro con zoccoli Sable, cavallo con occhi Argent/Sable e zoccoli Sable; gigantessa easter egg con foglie Tenne e copertura di foglie sul seno. Lo strumento `tools/sodacan.py` e l'agente `.opencode/agents/sodacan.md` eseguono il ricoloro; `tools/build-bestiary-tokens.py` genera i **126 token PNG 96×96** (`assets/tokens/`, `assets/tokens.json`) e le copie 512×512 (`assets/tokens-hd/`).

**Orso e cavaliere a cavallo** (non ancora usati): se serviranno, partire da [Coat of arms of Princess Marie of Denmark.svg](https://commons.wikimedia.org/wiki/File:Coat_of_arms_of_Princess_Marie_of_Denmark.svg) di Sodacan, CC BY-SA 3.0. Quando si usa, va aggiunto anche a `CREDITS.md`.

**Lancieri** (non ancora usati): se serviranno, partire da [Royal Coat of Arms of the Kingdom of Hawaii.svg](https://commons.wikimedia.org/wiki/File:Royal_Coat_of_Arms_of_the_Kingdom_of_Hawaii.svg) di Sodacan, CC BY-SA 3.0. Anche questo, quando si usa, va aggiunto a `CREDITS.md`.

**Catalogo futuro** (file PD già individuati nella stessa serie, o di Vinycomb): Cervo (Stag Trippant), Unicorno, Drago segreante, Aquila bicipite, Coccatrice, Basilisco, Idra, Pegaso, Cane talbot, Cinghiale passante.

### Pipeline degli asset

- `tools/build-bestiary-tokens.py` ricolora gli SVG di `assets/sodacan/src/` (con `tools/sodacan.py`), li rasterizza e incorpora i token nell'editor.
- `tools/build-scenery.py` e `tools/build-scenery-campioni.py` estraggono rocce, terreno e oggetti delle mappe dai pacchetti Kenney.
- `tools/build-ui.py`, `tools/build-fx.py` e `tools/build-insegne.py` preparano cornici e icone, animazioni e suoni, insegne dei capi.

## 8. Idee in attesa

- **Aspetti alternativi** delle figure, con le stesse regole.
- Cliccare un nemico lontano per avvicinarsi e attaccare in un gesto solo.

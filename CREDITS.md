# Crediti e licenze degli asset

Questo file documenta **autori, fonti e licenze** delle immagini usate nei mock e nel progetto. Riguarda esclusivamente gli **asset grafici** (le sagome delle creature); per il codice e la documentazione vedi la nota in fondo.

## Sagome delle creature

Le sagome delle 6 creature incorporate in `mock/creazione-scudo.html` e `mock/plancia.html` (immagini 128×128 bianche su trasparente, usate come maschera per ricolorare le creature in ogni tinta o in tonalità naturali) sono **riduzioni a silhouette** dei seguenti file, tutti di **pubblico dominio** (*Public domain*):

| Creatura | File sorgente su Wikimedia Commons | Autore | Licenza |
|---|---|---|---|
| Leone | [Coa Illustration Elements Animal Lion Passant.svg](https://commons.wikimedia.org/wiki/File:Coa_Illustration_Elements_Animal_Lion_Passant.svg) | Arthur Charles Fox-Davies | Pubblico dominio |
| Aquila | [Coa Illustration Elements Animal Eagle Displayed with Wings Inverted.svg](https://commons.wikimedia.org/wiki/File:Coa_Illustration_Elements_Animal_Eagle_Displayed_with_Wings_Inverted.svg) | Arthur Charles Fox-Davies | Pubblico dominio |
| Grifone | [Coa Illustration Elements Animal Griffin Passant.svg](https://commons.wikimedia.org/wiki/File:Coa_Illustration_Elements_Animal_Griffin_Passant.svg) | Arthur Charles Fox-Davies, illustrazioni di Graham Johnston | Pubblico dominio |
| Cinghiale | [Coa Illustration Elements Animal Boar Rampant.svg](https://commons.wikimedia.org/wiki/File:Coa_Illustration_Elements_Animal_Boar_Rampant.svg) | Arthur Charles Fox-Davies | Pubblico dominio |
| Lupo | [Coa Illustration Elements Animal Wolf Passant.svg](https://commons.wikimedia.org/wiki/File:Coa_Illustration_Elements_Animal_Wolf_Passant.svg) | Arthur Charles Fox-Davies | Pubblico dominio |
| Viverna | [Coa Illustration Elements Animal Wyvern Rampant.svg](https://commons.wikimedia.org/wiki/File:Coa_Illustration_Elements_Animal_Wyvern_Rampant.svg) | Arthur Charles Fox-Davies | Pubblico dominio |

**Origine**: le opere provengono da *A Complete Guide to Heraldry* di A. C. Fox-Davies (illustrazioni di Graham Johnston), edizione del **1909**, digitalizzate su Wikimedia Commons. Su Commons tutti e sei i file sono marcati con il template `{{PD-old-70-1923}}` (licenza `pd`, *Copyrighted: False*): autore deceduto da oltre 70 anni e opera pubblicata prima del 1923, quindi di pubblico dominio nei Paesi con tutela *life+70* e negli Stati Uniti (*PD-US-expired* / *PD-Art*).

**Licenza applicabile agli asset**: **pubblico dominio** (*Public domain*). Le sagome derivate possono essere usate, copiate, modificate e ridistribuite senza restrizioni e senza obbligo di attribuzione; l'attribuzione qui sopra è fornita per trasparenza e come ringraziamento agli autori.

**Cosa è stato modificato**: ciascun file originale è stato rasterizzato, privato dello sfondo, convertito in una silhouette bianca su trasparente e ridimensionato a 128×128 pixel; nei mock è ricolorato via maschera (le tinte e i colori non fanno parte dell'opera originale). Le silhouette sono incorporate in base64 dentro le due pagine HTML, che restano utilizzabili anche offline.

**Alternative valutate ma non usate**: [Lion rampant - Heraldry.svg](https://commons.wikimedia.org/wiki/File:Lion_rampant_-_Heraldry.svg) e [Heraldic figures - Griffin.svg](https://commons.wikimedia.org/wiki/File:Heraldic_figures_-_Griffin.svg) (CC BY-SA 2.5), [Heraldic Eagle 01.svg](https://commons.wikimedia.org/wiki/File:Heraldic_Eagle_01.svg) / [06.svg](https://commons.wikimedia.org/wiki/File:Heraldic_Eagle_06.svg) di David Liuzzo (attribuzione) e [Unicorn Supporter (Heraldry).svg](https://commons.wikimedia.org/wiki/File:Unicorn_Supporter_(Heraldry).svg) di Sodacan (CC BY-SA 3.0): non compaiono in questo repository.

## Note

- La scheda completa degli asset (con dimensioni e catalogo futuro) è nel §4.4 di [`DESIGN.md`](DESIGN.md).
- **Codice e documentazione** (`DESIGN.md`, `README.md`, `mock/*.html` come codice): al momento **nessuna licenza è stata scelta**; tutti i diritti sono riservati all'autore del repository finché non viene aggiunto un file `LICENSE`. Le licenze degli asset qui sopra restano valide a prescindere dalla licenza del codice.
- Se in futuro si aggiungeranno immagini con licenze diverse (es. CC BY-SA), andranno annotate in questo file con autore, licenza e link alla fonte.

# Crediti e licenze degli asset

Questo file documenta **autori, fonti e licenze** delle immagini usate nei mock e nel progetto. Riguarda gli **asset grafici** (bestiario); per il codice e la documentazione vedi la nota in fondo.

## Bestiario in stile Sodacan

Le creature di `mock/creazione-scudo.html` e `mock/plancia.html` sono ricavate da SVG in **stile Sodacan** di Wikimedia Commons, ricolorati con le palette Sodacan e rasterizzati in token PNG 96×96 trasparenti (`assets/tokens/`). Riferimenti di stile e palette:

- [User:Ashoppio/sodacan](https://commons.wikimedia.org/wiki/User:Ashoppio/sodacan)
- [Gallery of Sodacan-style assets](https://commons.wikimedia.org/wiki/User:SaluteVII/Gallery_of_Sodacan-style_assets)
- Palette principale: [Sodacan color palette.svg](https://commons.wikimedia.org/wiki/File:Sodacan_color_palette.svg) — 3 sfumature *Inside* + *Outline* per Or, Gules, Vert, Azure, Purpure, Argent, Sable.
- Palette non comune: [Sodacan uncommon color palette.svg](https://commons.wikimedia.org/wiki/File:Sodacan_uncommon_color_palette.svg) — usata per i dettagli e per la versione *al naturale*.

| Creatura | File sorgente su Wikimedia Commons | Autore | Licenza | Modifiche |
|---|---|---|---|---|
| **Leone** | [Lion Rampant Guardant Or - Sodacan.svg](https://commons.wikimedia.org/wiki/File:Lion_Rampant_Guardant_Or_-_Sodacan.svg) | Ashoppio (ashoppio) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Ricolorato per ogni tinta (corpo) con la palette Sodacan; lingua e artigli invariati. |
| **Aquila** | [Eagle no crown-sodacan.svg](https://commons.wikimedia.org/wiki/File:Eagle_no_crown-sodacan.svg) | Ashoppio (ashoppio) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Ricolorato per ogni tinta; becco e artigli restano Gules (Or nella versione al naturale). |
| **Grifone** | [Silver-Gold Griffin Supporter (Heraldry).svg](https://commons.wikimedia.org/wiki/File:Silver-Gold_Griffin_Supporter_(Heraldry).svg) | Sodacan | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Corpo e ali uniti nella tinta della creatura; al naturale corpo Buff e ali Brunatre. |
| **Cinghiale** | [White Boar Badge of Richard III.svg](https://commons.wikimedia.org/wiki/File:White_Boar_Badge_of_Richard_III.svg) | Sodacan | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Rimosso il ciuffo d'erba del badge; criniera e zanne restano Or. |
| **Lupo** | [Wolf Supporter Heraldry.svg](https://commons.wikimedia.org/wiki/File:Wolf_Supporter_Heraldry.svg) | LuminousityLotusWiki | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Layer grigio di ombra unito alla sfumatura Inside più scura; al naturale ricolorato Brunatre (marrone) con la palette non comune; lingua e artigli invariati. |
| **Viverna** | [Braganca Dragon.svg](https://commons.wikimedia.org/wiki/File:Braganca_Dragon.svg) (derivato da [Coat of Arms of Catherine of Braganza.svg](https://commons.wikimedia.org/wiki/File:Coat_of_Arms_of_Catherine_of_Braganza.svg) di Sodacan) | Sodacan (originale), Eugenio Hansen, OFS (derivato) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Ricolorato per ogni tinta; lingua e artigli restano Gules. |
| **Serpente** (Biscione) | [Arms of the House of Visconti (1395) - Carnation.svg](https://commons.wikimedia.org/wiki/File:Arms_of_the_House_of_Visconti_(1395)_-_Carnation.svg) | CoachGodzup | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Estratto il solo biscione (senza scudo e senza il bambino); corona e dettagli invariati. |

**Versioni al naturale** (palette non comune): leone Buff; aquila Brunatre con becco/artigli Or; grifone Buff (corpo) + Brunatre (ali); cinghiale Brunatre; lupo Brunatre (marrone); viverna Orange (creatura fantastica, scelta a contrasto); serpente Tenne. **Versioni colorate**: 6 tinte del gioco (oro/Or, argento/Argent, rosso/Gules, azzurro/Azure, nero/Sable, verde/Vert) con 3 sfumature Inside + Outline.

**Origine e modifiche**: i file sorgente sono in `assets/sodacan/src/`; i metadati completi in `assets/sodacan/manifest.json`. La pipeline (`tools/build-bestiary-tokens.py` + `tools/sodacan.py`) ricolora gli SVG sostituendo i gruppi di colore con le tinte della palette e rasterizza con Inkscape PNG 96×96 trasparenti, incorporati in base64 nei due mock (che restano utilizzabili offline). I token derivati da opere CC BY-SA restano **CC BY-SA 3.0 / 4.0** (opere derivate, con attribuzione e condivisione allo stesso modo); il wolf è CC0; il biscione derivato da CC BY 4.0 resta CC BY 4.0 con attribuzione a CoachGodzup. Il file `Lion passant Azure.svg` (CC BY-SA 4.0) è stato consultato solo come esempio di mappatura dei colori, non è incluso nel repository.

## Agente e tool di ricoloro

- `tools/sodacan.py`: comandi `palette`, `list`, `recolor` (`--tincture`, `--source`, `--outline`, `--uncommon`, `--flatten`), `render`.
- `tools/build-bestiary-tokens.py`: genera i 49 token (7 creature × 7 varianti) e `assets/tokens.json`.
- `assets/kenney/`: sprite degli effetti magie (Kenney Particle Pack, CC0), dati in `assets/kenney/sprites.json`.
- `.opencode/agents/sodacan.md`: agente di ricoloro (palette principale e non comune per dettagli/al naturale, regole di attribuzione).

## Effetti delle magie — Kenney Particle Pack

Le animazioni delle magie in `mock/plancia.html` usano sprite del **Particle Pack** di **Kenney** (Kenney Vleugels, [kenney.nl/assets/particle-pack](https://kenney.nl/assets/particle-pack)), rilasciato con licenza **CC0 1.0** ([license](https://creativecommons.org/publicdomain/zero/1.0/)). Credito gradito ma non obbligatorio: *Kenney (www.kenney.nl)*.

| Magia / effetto | Sprite | File in `assets/kenney/particle-pack/` |
|---|---|---|
| Vampa (fuoco, rosso) | `fire_01.png` | sì |
| Onda d'Urto (linea, azzurro) | `slash_04.png` | sì |
| Mano dell'Abisso (ombra, nero) | `smoke_05.png` | sì |
| Groviglio (radici, verde) | `scratch_01.png` | sì |
| Rugiada Lunare (cura) | `spark_02.png` | sì |
| Egida dell'Aurora (scudo) | `light_03.png` | sì |

Modifiche: ridimensionamento a 128×128 px, tinta applicata al volo con filtro SVG (`feFlood` + `feComposite`) e incorporazione in base64 in `mock/plancia.html`; `License.txt` originale è in `assets/kenney/particle-pack/`. Gli sprite sono di pubblico dominio (CC0), nessun obbligo di attribuzione.

## Note

- La scheda completa degli asset è nel §4.4 di [`DESIGN.md`](DESIGN.md).
- **Codice e documentazione** (`DESIGN.md`, `README.md`, `mock/*.html` come codice): al momento **nessuna licenza è stata scelta**; tutti i diritti sono riservati all'autore del repository finché non viene aggiunto un file `LICENSE`. Le licenze degli asset qui sopra restano valide a prescindere dalla licenza del codice.
- Se in futuro si aggiungeranno immagini con licenze diverse, andranno annotate in questo file con autore, licenza e link alla fonte.

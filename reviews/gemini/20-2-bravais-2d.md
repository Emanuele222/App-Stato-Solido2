# Rapporto — Incarico Gemini 20, Passo 2: «Reticolo, base e reticoli di Bravais 2D» (`20-2-bravais-2d`)

## 1. Cosa hai fatto

Completate tutte le correzioni richieste dall'Appendice B (punti 1–20) e dalle regole comuni nella sezione `src/renderer/src/sections/crystal-bravais-2d/` (C1), lasciando intatti `physics/`, `ui/`, `viz/`, `crystallography.ts`, `reciprocal.ts` e il capitolo Fononi:

- **`model.ts` e `model.test.ts`**:
  - Introdotto l'helper condiviso di posizionamento anti-collisione per etichette 2D (`placeLabels2D`, `vectorMidpointCandidates`, `pointLabelCandidates`, `estimateLabelSizePx`, `estimateWindowScales`, `boundsOfPoints`, `boxesOverlapPx`, `circleIntersectsBox`, `segmentIntersectsBox`, `PlacedLabel2D`, `HoverTarget`), puro e privo di dipendenze da React/DOM, che valuta gli ingombri su più scale (`800×700` e `1280×800`) evitando punti, atomi con `radiusUnits`, maniglie (`radiusPx: 14`), aste di vettori e altre etichette, compensando la baseline alfabetica di `drawLabel` (`dy = offsetY + 0.27 * size`) (punto 1).
  - Aggiunta `effectiveStructureClassification(l, fracs, species)` (punto 3): quando la base ha 2 atomi uguali in posizioni semintere (`isBravaisStructure2D` vero), costruisce il reticolo più fitto (`transformBasis2D`) e lo classifica con `classifyLattice2D`, rilevando anche la rotazione di $45^\circ$ (`rotated45`) per il quadrato centrato ($a/\sqrt{2}$).
  - Aggiunta `conventionalCellPolygon(l, conv, rhombic)` (punto 13) per traslare la cella convenzionale del rettangolare centrato in modo da contenere il rombo primitivo (i 4 vertici del rombo sui punti medi dei lati), e `nearestNeighborBonds(l, fracs, rect)` (punto 15) per i legami tra primi vicini con base di 2 atomi.
  - Aggiornata `formatFrac` affinché formatti le coordinate decimali come `(0,23; 0,22)` mantenendo la forma compatta senza virgole (`⅔⅓`, `½½`) per le frazioni esatte (punto 17).
  - Aggiunti test unitari in `model.test.ts` per classificazione effettiva, cella convenzionale, legami primi vicini, rotazioni `n = 7, 8`, `formatFrac`, anti-collisione su vista 1 e vista 2, `ROTATION_MAX = 8` e ripristino di `frac2` a `[0.5, 0.5]`.
- **`manifest.ts` e `store.ts`**:
  - Resa facoltativa `ParamSpec.quantity` e rimossa da `phiDeg` (slider $\varphi$ neutro, punto 11); impostato `ROTATION_MAX = 8` (punto 6).
  - In `store.ts`: in `setParam`, `pulse` scatta solo se `spec.quantity` è definito; in `setBasisCount(2)`, `frac2` viene sempre ripristinato a `DEFAULT_FRAC2` (`[0.5, 0.5]`, punto 17).
- **`formulas.ts` e `SectionSlider.tsx`**:
  - In `formulas.ts`: marcato `\varphi` con `\htmlData{q=phi}{\varphi}` in `AREA_FORMULA` (punto 11) e separato `\text{primitiva} \iff \det M = \pm 1` su una terza riga autonoma in `PAIR_FORMULAS[2]` (punto 16).
  - Creato `SectionSlider.tsx` locale alla sezione (sul modello di `recip-bragg/SectionSlider.tsx`) con `quantity` opzionale, `onHover` dedicato e nessun spazio prima di `°` (punti 11, 17).
- **`strings.ts`**:
  - Titoli delle viste con sola iniziale maiuscola (`'Reticolo e base'`, `'Vettori primitivi'`, punto 19); rimosso `(eq. bravais)` e ogni riferimento di riga/equazione (punto 18); `oblique` aggiornato a `'φ ≠ 90° e |a₁| ≠ |a₂|'` e aggiunta la nota sull'equivalenza tra $\varphi = 60^\circ$ e $120^\circ$ per il reticolo esagonale (punto 18).
  - Aggiornate intestazioni e note per nido d'ape (`'Nido d’ape: non di Bravais'` / `'reticolo dei punti: esagonale + base di 2 atomi'`), strutture di Bravais effettive (`rettangolare centrato`, `quadrato ruotato di 45°`), rotazione con base (`'ruota il reticolo dei punti, non la struttura'`) e legenda `'tratteggio = intorno copiato'` (punti 2, 3, 4, 7).
  - Inseriti nella guida principale l'esperimento di trascinamento dell'atomo fuori dalla crocetta come primo «Cosa provare» (punto 5), la restrizione cristallografica (matrice intera $\Rightarrow 2\cos(2\pi/n)$ intero, condizione necessaria non sufficiente con il quadrato che fallisce $n = 6$, e vuoto di $36^\circ$ tra tre pentagoni, punto 6), la spiegazione delle coordinate frazionarie rispetto ad $\mathbf{a}_1, \mathbf{a}_2$ (punto 17) e `0{,}618` con `{,}` in TeX (punto 12).
- **`crystal-bravais-2d.css` e `Bravais2DSection.tsx`**:
  - Trasformato `.bravais-stage` in colonna flex con fascia superiore opaca `.bravais-topstrip` (`var(--bg)` / `var(--panel)`) per riquadro tipo, legenda e spia sopra `.bravais-canvas-wrap` (punto 8).
  - Mantenuta fissa la barra degli strumenti in entrambe le viste con spazio dello stepper $n$ sempre riservato tramite `visibility: hidden`, `pointer-events: none` e `inert` (punto 9).
  - Implementata l'evidenziazione per singolo termine (`R`, `Ω₂`, `a₁`, `a₂`, `φ`, `a′₁`, `a′₂`, `Ω′₂`) su formule, valori, guida e slider senza evidenziazione globale su `'a'` (punto 11).
  - In `Rotazione` con `basisCount >= 1`: passato `atomAlpha = 0` e spia `'ruota il reticolo dei punti, non la struttura'` senza mai accendere `'coincide'` su strutture non di Bravais (punto 4).
  - Nascoste visivamente le etichette `m₁₁…m₂₂` dentro `.bravais-matrix-grid` mantenendole accessibili agli screen reader (punto 16), fissata l'altezza minima della riga `Punto` (`.bravais-point-dd`, punto 17), aumentato il contrasto di `.view-hint` a `var(--text-soft)` (punto 17) e normalizzata con `{,}` la traccia $2\cos(2\pi/n)$ passata a `RichText` (punto 12).
- **`LatticeBasisView.tsx`** (a cura di `@bravais-view1-author`) e **`PrimitivePairView.tsx`** (a cura di `@bravais-view2-author`):
  - Vista 1: atomi ridotti, rimozione di `vec.label` ed etichette `a₁, a₂, R / 2a₁+a₂, T, φ, 36°` e specie nella cella d'origine (`Na`/`Cl` o `A`/`B`) posizionate via `placeLabels2D`; atomi nascosti quando `atomAlpha < 0.02`; maniglie `b0`/`b1` nascoste in `Traslazione`, vettori copiati `sc` a punti + punta spessa distinti dal tratteggio `[5, 4]` di `conv` e `st` attenuati; a $n = 5$ nascosti cerchi/vettori ruotati, attenuato il reticolo e pentagoni spessi in `TOKENS.text`; arco $\varphi$ e settore neutro; cella convenzionale da `conventionalCellPolygon`, cella ridotta della struttura quando più fitta, e legami primi vicini sottili con 2 atomi (punti 1, 4, 7, 10, 11, 13, 15).
  - Vista 2: crocette sui punti reticolari, pesi a `13 px` orientati verso il baricentro tramite `placeLabels2D`, soppressione delle etichette duplicate `a₁`/`a₂` quando coincidono con `a′₁`/`a′₂` (es. `M = [[1,0],[2,1]]`), evidenziazione selettiva per `a1`/`a2`/`a1p`/`a2p`/`omega`/`omegap`/`phi` (punti 1, 11, 14, 16).

---

## 2. Cosa hai verificato davvero

### Controlli statici, test automatici e build (dopo l'ultima modifica al codice)

1. Controllo file modificati e colori grezzi:
   - `git status --short` (eseguito dopo l'ultima modifica al codice sorgente): nella cartella di lavoro risultano modificati per il Passo 2 esclusivamente i 10 file esistenti di `src/renderer/src/sections/crystal-bravais-2d/` (`Bravais2DSection.tsx`, `LatticeBasisView.tsx`, `PrimitivePairView.tsx`, `crystal-bravais-2d.css`, `formulas.ts`, `manifest.ts`, `model.test.ts`, `model.ts`, `store.ts`, `strings.ts`) più il nuovo `SectionSlider.tsx`. Zero modifiche a `physics/`, `ui/`, `viz/`, `crystallography.ts`, `reciprocal.ts` o al capitolo Fononi; zero colori esadecimali/RGB nella cartella (confermato da `grep` e da `@bravais-verifier`).
2. Typecheck, suite di test e build:
   ```bash
   export PATH="$PWD/.tools/node/bin:$PATH" && npm run typecheck && npm test
   ```
   - `npm run typecheck` (`tsc --noEmit -p tsconfig.node.json && tsc --noEmit -p tsconfig.web.json`): **uscita 0**, 0 errori (eseguito direttamente da noi e riconfermato da `@bravais-verifier`).
   - `npm test` (`vitest run`): **uscita 0**, **`36` file di test passati su `36`**, **`463` test passati su `463`** (durata `10.82s` nella nostra esecuzione finale; `11.21s` in quella di `@bravais-verifier`), inclusi tutti i **`25` test su `25`** di `src/renderer/src/sections/crystal-bravais-2d/model.test.ts` (`525ms`).
   - `npm run build` (eseguito da `@bravais-verifier` dopo la modifica finale `#44`): **uscita 0** (`out/main/index.js` `1.21 kB` in `50ms`, `out/preload/index.js` `0.14 kB` in `19ms`, `out/renderer/` `314` moduli trasformati in `844ms`).

### Verifica nel browser, misure dal DOM e ispezione visiva (eseguiti da `@bravais-verifier` dopo `#44`)

Verifica eseguita con `Google Chrome 158.0.8127.108` headless via CDP sul renderer Vite (`http://localhost:5173/`, poi arrestato con porta `5173` pulita su `lsof`):

- **Console e KaTeX**: `0` `.katex-error`, `0` `pageErrors`, `0` errori applicativi in console.
- **Misure alle tre dimensioni**:
  - **`1280×800`**: `docScroll = 1280×800`, `stageScroll = 800/800` (nessuno scorrimento). Vista 1 iniziale `viewH = 566,22 px`, canvas `660×496,97 px` (`660×462,97 px` con `Traslazione`/`Rotazione`; `584,72` / `660×497,95 px` con NaCl specie uguali). Vista 2 `viewH = 540,22 px`, canvas `660×470,97 px`. Fascia `.bravais-topstrip` opaca (`rgb(15, 17, 20)`) con chip/spia (`rgb(19, 22, 26)`) sopra il canvas (`topstripBottom === wrapTop`). Altezza `.topbar` fissa a `80,5 px` e bottoni in posizione identica (`Reticolo e base` `x=236, y=37.5, w=112.52, h=32`; `Vettori primitivi` `x=352.52, y=37.5, w=112.05, h=32`) tra Vista 1, Vista 1 + Rotazione e Vista 2.
  - **`1100×800`**: `docScroll = 1100×800`, `stageScroll = 800/800` (nessuno scorrimento). Vista 1 `viewH = 532,22 px` (canvas `540×462,97 px`). Vista 2 `viewH = 506,22 px`. Tutte le viste ben oltre `240 px`. Altezza `.topbar` fissa a `114,5 px` (`Reticolo e base` `x=216, y=37.5, h=28`; `Vettori primitivi` `x=332.52, y=37.5, h=28`) in tutte le modalità.
  - **`800×700`**: `docScroll = 800×700` in tutte le viste compresa la Vista 2 (`stageScroll` `747/700` iniziale/centrato, `783/700` nido d'ape/NaCl/Traslazione/Rotazione 5, `809/700` Vista 2: scorre solo `.stage`). Vista 1 `viewH = 480,00 px` (canvas `490×392,25 px` iniziale/nido d'ape/NaCl, `490×357,22 px` centrato, `490×376,75 px` Traslazione, `490×358,25 px` Rotazione `n = 5`); Vista 2 `viewH = 480,00 px` (canvas `490×410,75 px`). `.topbar` fissa a `121 px`.
  - **Altezza riga `Punto` (`<dd>`)**: stabile a `24,05 px` a `1280×800` (a riposo e con `R = -a₁`) e `40,30 px` a `800×700` (a riposo e con `R = -a₁ + a₂`).
- **Casi fisici e grafici controllati via screenshot PNG e DOM (Appendice B #1–#20)**:
  - **Vista 2 (`800×700` e `1280×800`)**: esagonale `(2a₁, a₂)` con `a′₂` interamente leggibile e distante da `¼` e dalle punte; quadrato `(a₁, a₂)`; `M = [[1,0],[2,1]]`; crocette visibili; pesi `13 px` verso il baricentro; `primitiva ⟺ det M = ±1` su riga propria; `m₁₁…m₂₂` nascoste nella griglia $2\times 2$.
  - **Vista 1 (`800×700` e `1280×800`)**: nido d'ape con titolo `Nido d’ape: non di Bravais` + `reticolo dei punti: esagonale + base di 2 atomi`, `a₁, a₂, R` staccati dagli atomi, legami primi vicini visibili; in `Traslazione` maniglie `b0`/`b1` nascoste e atomi nell'origine cliccabili, etichette `A`/`B`, `T` fuori dagli atomi, tratteggio a punti distinto + legenda `tratteggio = intorno copiato`; in `Rotazione` `n = 5` cerchi/vettori ruotati nascosti, reticolo/cella attenuati, pentagoni spessi in `TOKENS.text`, `0,618` senza spazio dopo la virgola, `36°`; in `Rotazione` `n = 6` atomi nascosti e spia `ruota il reticolo dei punti, non la struttura` (non accesa su `coincide`); stepper `n` fino a `8`.
  - **NaCl, Rettangolare + `00, ½½` e Rettangolare centrato**: NaCl con `Na`/`Cl` etichettati in `Traslazione`, `a₁, a₂, R` liberi, commutazione specie uguali → `quadrato (ruotato di 45°)`; rettangolare + `00, ½½` uguali → `rettangolare centrato`; rettangolare centrato con cella convenzionale $4\times 3\text{ Å}$ che racchiude il rombo primitivo.
  - **Formula viva e controlli**: slider $\varphi$ neutro (`120,0°` senza spazio), atomo spostato `(0,39; 0,29)` + nota frazionaria, `+` ripristina `½½`, obliquo `'φ ≠ 90° e |a₁| ≠ |a₂|'`, zero `(eq. bravais)` o `_` o `**`, titoli delle viste in sentence-case, hover distinti su `R`, `Ω₂`, `a₁`, `a₂`, `φ` in Vista 1 e su `a₁`, `a₂`, `Ω₂`, `a′₁`, `a′₂`, `Ω′₂` in Vista 2.
  - **Tasto `'r'` (punto 20)**: premendo `r` (`KeyR`) sul canvas, sui toggle vista e sul `<select>` dei preset, il titolo `<h1>` rimane `'Reticolo, base e reticoli di Bravais 2D'` e non viene aperta nessuna altra sezione (nessun handler `r`/`KeyR` esiste in `crystal-bravais-2d/` né in `ui/shell.tsx`).

---

## 3. Cosa non hai potuto verificare

- Avvio nella finestra desktop nativa di **Electron** (non eseguita in questo ambiente sandbox; verificato il bundle di build di produzione `npm run build` e l'interfaccia web servita da Vite su Chrome headless).
- Esecuzione interattiva tramite il subagent `browser` di Antigravity (`invoke_subagent` non disponibile ai worker dello swarm; la verifica visiva completa è stata eseguita da `@bravais-verifier` con `Google Chrome 158.0.8127.108` headless via CDP).

---

## 4. Problemi trovati in ordine di gravità

Dopo le ultime modifiche e la verifica finale di `@bravais-verifier` non restano problemi **bloccanti**, **importanti** o **minori** aperti nella sezione `crystal-bravais-2d/`. Elenco dei difetti riscontrati all'avvio o durante il lavoro e già risolti:

### Bloccanti (risolti)
1. **Collisione tra etichette dei vettori, atomi, maniglie e pesi (`LatticeBasisView.tsx`, `PrimitivePairView.tsx`)**:
   - `LatticeView2D` disegna `vec.label` sulle punte prima di `labels` e `handles`, coprendo `a′₂` in esagonale `(2a₁, a₂)` e sovrapponendo `a₁, a₂, R` agli atomi di NaCl e nido d'ape (aggravato da `atomRadius = 0.13 * reducedLen`). **Risolto** riducendo `atomRadius`, omettendo `vec.label` ed emettendo tutte le etichette tramite il nuovo helper condiviso `placeLabels2D` in `model.ts`.

### Importanti (risolti)
2. **Nido d'ape, classificazione effettiva con base e rotazione con base (`Bravais2DSection.tsx`, `model.ts`, `strings.ts`, `LatticeBasisView.tsx`)**:
   - Mancavano il titolo corretto per il nido d'ape, la riduzione/riclassificazione della struttura con 2 atomi uguali in `00, ½½`, l'occultamento degli atomi e l'avviso corretto in `Rotazione` (`n = 6` su nido d'ape accendeva `coincide`), e le rifiniture di `Traslazione` e `n = 5`. **Risolto** con `effectiveStructureClassification`, `atomAlpha = 0`, maniglie base nascoste in `Traslazione`, `sc` a puntini + legenda, pentagoni spessi su `n = 5` e `ROTATION_MAX = 8` + restrizione nella guida principale.
3. **Sovrapposizione di chip/spia al reticolo, barra comandi mobile ed evidenziazione globale su `'a'` (`Bravais2DSection.tsx`, `crystal-bravais-2d.css`, `formulas.ts`, `SectionSlider.tsx`)**:
   - Chip/spia erano sovrapposti in `position: absolute`, i comandi cambiavano larghezza tra viste e `Rotazione`, e tutti i termini `a₁, a₂, R, Ω₂, φ` condividevano `quantity = 'a'`. **Risolto** con `.bravais-topstrip`, barra comandi fissa (`visibility: hidden` + `inert`), `SectionSlider` neutro per $\varphi$ e stato per-termine `hoverTarget`.

### Minori (risolti, inclusi i due riscontrati da `@bravais-verifier` a `800×700`)
4. **Overflow documentale in Vista 2 e salto riga `Punto` a `800×700` (`crystal-bravais-2d.css:202-218, 233-243`)**:
   - Alla prima verifica nel browser a `800×700`, `.bravais-matrix-grid .stepper-label` (`position: absolute` dentro `.stepper` statico) usciva dall'area scrollabile di `.stage` portando `document.documentElement.scrollHeight` a `787 px`, e `.bravais-point-dd` passava da `39 px` (testo su 2 righe) a `24,05 px` su hover. **Risolto** aggiungendo `position: relative` su `.bravais-matrix-grid .stepper`, `top: 0; left: 0` su `.stepper-label` e `@media (max-width: 899px) { .bravais-point-dd { min-height: 3.1em; } }`.
5. **Disallineamento `rotationPointsOnly` / `rotationPointsNote` (`Bravais2DSection.tsx` vs `strings.ts`)**:
   - Segnalato al primo `typecheck` di `@bravais-view1-author` (#40) e **risolto** allineando `strings.ts` su `rotationPointsOnly`.
6. **Cella convenzionale, legami primi vicini, crocette in Vista 2, `0{,}618`, `formatFrac`, ripristino `½½`, testi e titoli (punti 12–20)**:
   - Tutti **risolti** nei file della sezione (`conventionalCellPolygon`, `nearestNeighborBonds`, crocette Vista 2, `{,}`, `PAIR_FORMULAS[2]`, `setBasisCount(2)`, `formatFrac`, rimozione `(eq. bravais)`, nota $60^\circ = 120^\circ$, sentence-case).

---

## 5. Dubbi e domande per la regia

- Nessun dubbio bloccante aperto sul Passo 2 (`crystal-bravais-2d` è completo e pronto per il Passo 3).
- **Nota per il Passo 10 (ritocchi ai file comuni)**: come in `recip-bragg/`, anche qui è stato creato un `SectionSlider.tsx` locale soltanto per supportare `quantity` facoltativa (cursore neutro $\varphi$), `onHover` per sotto-termine e assenza di spazio prima di `°`. Nel Passo 10 converrà unificarlo con `ParamSlider` in `src/renderer/src/ui/controls.tsx`.
- **Nota sul tasto `'r'` (punto 20)**: non esiste alcuna scorciatoia su `'r'`/`KeyR` in `crystal-bravais-2d/` né in `ui/shell.tsx`; l'unica risposta nativa al tasto `r` avviene quando un `<select>` nativo ha il focus (ricerca incrementale all'interno dello stesso menu a tendina, es. verso «Rettangolare», senza mai cambiare sezione) oppure con la scorciatoia di sistema/browser `Cmd+R`/`Ctrl+R` (ricaricamento pagina).

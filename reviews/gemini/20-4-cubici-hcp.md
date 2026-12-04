# Rapporto — Incarico Gemini 20, Passo 4: «Reticoli cubici ed esagonale compatto» (`20-4-cubici-hcp`)

## 1. Cosa hai fatto

Completata la rifinitura della sezione `src/renderer/src/sections/crystal-cubic-hcp/` (C3, «Reticoli cubici ed esagonale compatto», dispensa «Struttura cristallina» §§7–9) risolvendo tutti i problemi rilevati negli audit statico e runtime (`#62`, `#63`), senza modificare `physics/`, `ui/`, `viz/`, `crystallography.ts`, `reciprocal.ts` né il capitolo Fononi:

- **`SectionSlider.tsx` (nuovo, locale alla sezione), `Bravais14Bar.tsx` e `CubicHcpSection.tsx`**:
  - Creato `SectionSlider.tsx` con `quantity` opzionale, nessuna spaziatura prima di `°` (`formatSliderUnit` produce `72°`, `108°`, …) e callback `onHover` per evidenziamento indipendente dei singoli cursori.
  - In `Bravais14Bar.tsx`: resi neutri i cursori degli angoli `α`, `β`, `γ` (nessun `quantity="a"` né `data-q`), eliminato lo spazio prima di `°`, e introdotto stato `hovered` per ciascuno dei 5 cursori (`b/a`, `c/a`, `α`, `β`, `γ`) così che il passaggio su uno non illumini tutti gli altri.
  - In `CubicHcpSection.tsx`: il cursore `c/a` usa `SectionSlider` con stato di hover indipendente (`hoveredSlider === 'cOverA'` + rilevazione mirata di `c` in `asideRef` con `.cubic-has-sub-hl` / `.is-sub-on` e passaggio diretto `c → a` in `onAsideOverCapture`) senza impostare `highlight = 'a'` né illuminare `a`; sostituiti tutti i letterali `R_cont` a schermo con `<Tex tex="R_{\mathrm{cont}}" />`; corretto `ariaLabel` di `BRAVAIS14_VOLUME_FORMULA` in `s.formula.ariaBravais14`; alzata a `< 0.005` la tolleranza dei marcatori `c/a` così da illuminare `Mg, Co 1,62` su `Mg` (`5,21 / 3,21 ≈ 1,623`); nascosto `clic: atomo` nei «14 reticoli» usando `s.stackViewerLabels` con `ariaLabel: s.views.bravais14Aria`; rimossa la doppia interpolazione `useTweened(..., GLIDE)` passando direttamente `GLIDE`/`FOLLOW` (`st.transition`) a `CrystalViewer3D`.
- **`strings.ts`, `manifest.ts` e `StackTopView2D.tsx`**:
  - Impostati i titoli delle viste con sola iniziale maiuscola (`'Cella e sfere'`, `'Strato A: siti B e C'`, `'Impilamento 3D'`).
  - Eliminati tutti i riferimenti di riga (`r. …`) e di esercizi (`E25`, `E26`) da `presetSources`, `bravais14.noteUnequal` (`(dispensa, §7)`) e `guide.foot` (`§§7–9`); spostate tutte le stringhe italiane in `strings.ts` (incluse `presetNotes`, `presetSources`, `countingTerms`, `titles`, `addLayerAria`, etichette della scheda valori).
  - Corretto `params.rFactorLabel` in `'Rapporto R / R di contatto'` (zero `_`) e abbreviata l’etichetta del preset `mg` in `'HCP — Mg (a = 3,21; c = 5,21 Å)'`.
  - Inseriti tutti i «perché» essenziali direttamente nella guida principale (`guide.idea`, `guide.parameters`, `guide.tryThis`, con termini `\htmlData{q=...}` anche in `tryThis`): celle cubiche convenzionali vs romboedri primitivi, contatto lungo le diagonali di cubo (`4R = √3a`) e di faccia (`4R = √2a`) anziché lungo lo spigolo, HCP non di Bravais per gli intorni ruotati di `180°` tra strati A e B, derivazione di `c/a = √(8/3) ≈ 1,633` da `(a/√3)² + (c/2)² = a²`, e `f` come frazione (`0,74 = 74 %`, mai `%`).
- **`model.ts` e `store.ts`**:
  - In `store.ts`: aggiunto `transition: 'follow' | 'glide'`; `setStackPreset('fcc')` e `setStackPreset('hcp')` reimpostano `cOverA = IDEAL_C_OVER_A` e azzerano `presetId` se la struttura era `hcp` o `hex` (inoltre `setView('stack')` azzera `hex` con `c/a < 1,2` così da evitare sfere compenetrate provenendo da `hex-ca`).
  - In `model.ts`: `pointKey(v, unit, zUnit)` normalizzato su `zUnit` (`c` per `hex`/`hcp`, `2h` per il prisma di impilamento) ed edge key frazionarie in `buildBravais14Scene` (`polyhedronEdgesFractional`), più rimozione di `idx` dagli ID `n1-`/`n2-`, per evitare il ricambio di ID durante le variazioni di `c/a` o dei parametri dei 14 reticoli.
  - In `buildCellScene`: omesse le etichette alle punte dei vettori e posizionate le etichette `a_1, a_2, a_3` lungo le aste (`VECTOR_LABEL_T`) come `Point3D`, abbinate a `rotateAboutZ` per `CELL_VIEW_AZIMUTH` attorno all’asse `z` rispetto alla vista iniziale `0,42 rad`, così che tutte le etichette (`a_1..a_3` e `1/8, 1/2, 1/6, 1`) risultino separate con tutti e 4 gli interruttori attivi; ampliato il margine di `frame` per HCP (`Math.max(a * 1.38, Math.hypot(a, c / 2) + 0.48 * a)`) e cubici (`1.15 * a` / `1.32 * a`).
  - In `buildStackScene`: sfere semitrasparenti in `fcc` (`0.72` per i 14 atomi del cubo, `0.36` per gli altri) e `hcp` (`0.78`) con spigoli del cubo FCC più marcati (`width: 2.5`), freccia `[111]` prolungata sopra l’ultimo strato (`maxZ + 0.9 * a`) così da non coprire le sfere, e `frame` calcolato sull’intero ingombro verticale e radiale.
- **`crystal-cubic-hcp.css`**:
  - Introdotta fascia superiore opaca `.cubic-topstrip` sopra `.cubic-canvas-wrap` in `.cubic-stage` (eliminando overflow dei bordi in `.cubic-chip` e sovrapposizione sulle sfere in Vista 1 e Vista 2), impostato `flex: 0 1 auto; max-width: 100%` su `.cubic-struct-row .preset` e `.preset select`, stile `.cubic-param-neutral` per gli angoli neutri e sotto `max-width: 899px` ampliata la riga superiore di `.stack-grid` (`minmax(245px, auto) minmax(315px, 1fr)`) per garantire `.stack-top2d >= 145 px` e `.crystal3d >= 240 px` a `800×700`.
- **`model.test.ts`**:
  - Estesi i test (da 6 a 14): `buildCellScene` (4 interruttori attivi, distanza `vec-lbl-*` vs `cnt:* > 0,25a`, `rFactor = 0`, `pickedKey` sullo strato B con `basisIdx = 1`, invarianza degli ID su `c/a`), `buildStackScene` (`ABAB`, `ABC`, `ABCABC`, freccia `[111]` sopra le sfere, contenimento nel `frame`), gusci e `omegaOverA3` di `hex`, reset di `setStackPreset` nello store, `formatSliderUnit` senza spazio prima di `°`, e volumi + angoli non validi (`valid: false`) in `buildBravais14Scene`.

---

## 2. Cosa hai verificato davvero

### Controlli statici, test automatici e build (dopo l'ultima modifica al codice)

1. **Perimetro dei file e colori**:
   - `git status --short` (verificato anche da `@cubic-verifier` `#70`): risultano modificati o aggiunti esclusivamente i 10 file in `src/renderer/src/sections/crystal-cubic-hcp/` (`Bravais14Bar.tsx`, `CubicHcpSection.tsx`, `SectionSlider.tsx` nuovo, `StackTopView2D.tsx`, `crystal-cubic-hcp.css`, `manifest.ts`, `model.test.ts`, `model.ts`, `store.ts`, `strings.ts`), più questo rapporto `reviews/gemini/20-4-cubici-hcp.md`. Nessuna modifica a `physics/`, `ui/`, `viz/`, `crystallography.ts`, `reciprocal.ts` o Fononi; `0` colori esadecimali/RGB/HSL grezzi.
2. **Typecheck, suite di test e build**:
   ```bash
   export PATH="$PWD/.tools/node/bin:$PATH" && npm run typecheck && npm test && npm run build
   ```
   - `npm run typecheck` (`tsc --noEmit -p tsconfig.node.json && tsc --noEmit -p tsconfig.web.json`): **uscita 0**, `0` errori (eseguito direttamente da noi e riconfermato da `@cubic-verifier` `#70`).
   - `npm test` (`vitest run`): **uscita 0**, **`36/36` file di test**, **`477/477` test passati** (`13.89s` nella nostra esecuzione; `12.81s` in quella di `@cubic-verifier`), inclusi **`14/14` test** in `src/renderer/src/sections/crystal-cubic-hcp/model.test.ts` (`371ms`).
   - `npm run build` (`npm run typecheck && electron-vite build`, eseguito da `@cubic-verifier` `#70`): **uscita 0** (`out/main/index.js` `1.21 kB` in `54ms`, `out/preload/index.js` `0.14 kB` in `19ms`, `out/renderer/` `315` moduli in `1.14s`).

### Verifica nel browser, misure dal DOM e screenshot (eseguiti da `@cubic-verifier` `#70` dopo l'ultima modifica al codice)

Verifica eseguita con Google Chrome headless via CDP su server temporaneo `vite src/renderer --port 5173`, poi arrestato (`lsof -nP -iTCP:5173 -sTCP:LISTEN` pulito):

- **Console, errori e WebGL**: `0` errori e `0` avvisi in console, `0` errori JS `pageerror`, `0` `.katex-error`, `0` richieste fallite (`1` solo 404 per `/favicon.ico`), WebGL attivo (`canvasNonZero: true`).
- **Misure alle tre dimensioni**:
  - **Vista 1 apertura (`FCC — Cu`, `R/R_cont = 0,50`)**:
    - `1280×800`: `docScroll [1280, 800]`, `.stage [660, 800]` (`scrollH 800`), `.crystal3d 660×460.7`, `.params 143.28`, `.topstrip 61.02`.
    - `1100×800`: `docScroll [1100, 800]`, `.stage [540, 800]` (`scrollH 800`), `.crystal3d 540×460.7`, `.params 143.28`.
    - `800×700`: `docScroll [800, 700]`, `.stage [490, 700]` (`scrollH 740`), `.crystal3d 490×394.48`, `.params 143.28`.
  - **Vista 1 «14 reticoli» (`Cubico P`, `Trigonale R`, `Monoclino C`, `Triclino P`)**: `docScroll <= innerH` a tutte e tre le risoluzioni; `.stage scrollH = 800` a `1280×800` e `1100×800` (`761..876` a `800×700`); `.crystal3d` a `1100×800`: `474.23` (`Cubico P`), `434.45` (`Trigonale R`), `396.67` (`Monoclino C`), `358.89` (`Triclino P`, tutte `>= 240 px`).
  - **Vista 2 («Impilamento»)**:
    - `ABAB` `1280×800`: `docScrollH 800`, `.stage scrollH 800`, `.stack-top2d 236.39×529.47`, `.crystal3d 402.61×538.69`.
    - `ABAB` `1100×800`: `docScrollH 800`, `.stage scrollH 800`, `.stack-top2d 189.59×483.97`, `.crystal3d 329.41×511.19`.
    - `800×700`: `docScrollH 700`, `.stage scrollH 786`, `.stack-top2d 470×170.25` (`>= 145 px`), `.crystal3d 490×240` (`>= 240 px`) sia in `ABAB` sia in `ABCABC`.
- **Numeri fisici, controlli e collisioni a schermo**:
  - **Vista 1 apertura (`FCC — Cu`)**: `f = 0,09` (al contatto `f = 0,74`), `R = 0,638 Å (0,177 a)`, `R_cont = 1,276 Å (0,354 a)`, `Ω = 11,76 Å³ (0,250 a³) · angolo 60°`, `12 a 2,553 Å (0,707 a)`, `6 a 3,610 Å (1,000 a)`, `4 (8×⅛ + 6×½ = 4)`.
  - **Preset al contatto (`R/R_cont = 1,00`)**: `SC — Po` (`f = 0,52`, nessuno slider `a`, `R = 0,500 a`, `Ω = 1,000 a³ · angolo 90°`, `6 a 1,000 a`, `12 a 1,414 a`, `1 (8×⅛ = 1)`); `BCC — Fe` (`f = 0,68`, `R = 1,243 Å (0,433 a)`, `Ω = 11,82 Å³ (0,500 a³) · angolo 109,47°`, `8 a 2,485 Å (0,866 a)`, `6 a 2,870 Å (1,000 a)`, `2 (8×⅛ + 1×1 = 2)`); `HCP — Co` (`f = 0,73`, `1 nel prisma rombico (6 atomi nel prisma esagonale)`, `Ω = 1,403 a³ · angolo 120°`, `12 = 6 + 6`: `6 a 0,9947 a · 6 a 1,0000 a`, `6 a 1,410 a`); `Esag. semplice (c = a)` (`f = 0,60`, `1 nel prisma rombico (3 atomi nel prisma esagonale)`, `Ω = 0,866 a³ · angolo 120°`, `8 a 1,000 a`, `12 a 1,414 a`); `HCP — Mg` (`f = 0,74`, `Ω = 46,49 Å³ (1,406 a³) · angolo 120°`, `12 = 6 + 6`: `6 a 3,197 Å (0,9959 a) · 6 a 3,210 Å (1,0000 a)`, `6 a 4,530 Å (1,411 a)`, `select` non troncato con `clientW = scrollW = 225`, `measuredTextW = 192.04`, `arrowAllowance = 16.96 px` a 1280/1100/800, pillola `Mg, Co 1,62` `.is-active`, `0` sfere tagliate).
  - **Tutti e 4 gli interruttori attivi + hover**: screenshot PNG su `SC`, `BCC`, `FCC`, `Hex`, `HCP` a `1280×800` (+ `FCC`/`HCP` a `1100×800`) confermano separazione netta di `a_1, a_2, a_3` da `1/8, 1/2, 1/6, 1`, `0` overflow di `.cubic-chip` (`overflowRight = -11`) e `topstripOverlapsCanvas = false`. Hover su `c/a` o su `c` accende solo `c` (`subOnCount = 7`, `qOnCount = 0`, `aActive = false`, `caActive = true`); passaggio diretto `c → a` in formula riaccende `a` (`aActive = true`, `caActive = false`, `subOnCount = 0`, `qOnCount = 33`).
  - **«14 reticoli»**: `α`, `β`, `γ` neutri (`data-q: null`, `isNeutral: true`), valori `72°`, `108°`, `78°`, `104°`, `112°` senza spazio prima di `°`, hover indipendente su tutti e 5 i cursori del `Triclino P`, suggerimento `Trascina: ruota`, `ariaBravais14` attivo.
  - **Vista 2 (`Impilamento`)**: `ABAB` `f = 0,74`, `12 a 1,0000 a`; `ABCABC` `c/a = 1,633`, `f = 0,74`, `12 a 0,7071 a`, spigoli FCC `[111]` ben visibili attraverso le sfere semitrasparenti e punta `[111]` sopra l’ultimo strato; `Hex (c=a)` → `Impilamento` azzera `c/a = 1,633`; `Zn` → `ABCABC` → `Cella e sfere` ripristina `presetId = null` (`Libero (generico)`) e `c/a = 1,633`; clic `B` → `C` su SVG genera `A B C` (`FCC (ABCABC…)`); `0` sovrapposizioni fra le pillole `c/a` (`caOverlaps: []`).
  - **Scansione DOM (con `<details>` chiuso e aperto)**: `0` `_`, `0` `**`, `0` riferimenti di riga/esercizio (`r.`, `E25`, `E26`), titoli delle viste sentence-case, `14` `[data-q]` in `Cosa provare`, tutti i «perché» nella guida principale (`2583` caratteri chiuso / `4639` aperto).

---

## 3. Cosa non hai potuto verificare

- Avvio della finestra desktop nativa di **Electron** (non eseguito; verificati `npm run build` di produzione e l'app servita via Vite in Google Chrome headless).
- Fluidità visiva delle transizioni continue in movimento (`FOLLOW`/`GLIDE` su trascinamento cursori e auto-rotazione `Ruota`): Chrome headless ha eseguito la verifica con `prefers-reduced-motion: reduce` attivo (`Ruota` disabilitato e transizioni immediate).

---

## 4. Problemi trovati in ordine di gravità

Dopo le correzioni e la verifica finale di `@cubic-verifier` (`#70`) non restano problemi **bloccanti**, **importanti** o **minori** aperti nella sezione `crystal-cubic-hcp/`. Problemi individuati negli audit iniziali (`#62`, `#63`) o emersi durante la prima verifica (`#67`) e già risolti:

### Bloccanti / Importanti (risolti)
1. **Collisioni fra etichette 3D con tutti e 4 gli interruttori attivi (`model.ts`, `CubicHcpSection.tsx`)**:
   - Le punte di `a_1..a_3` coincidevano con `1/8, 1/2, 1/6`; inoltre `CrystalViewer3D` ignora `initialView` al montaggio quando `frame` è presente, lasciando la camera a `DEFAULT_VIEW` (`0,42; 1,12`) dove `FCC (0,0,0)/(1,0.5,0.5)` e i vertici esagonali si sovrapponevano in proiezione 2D (`#62`, `#63`, `#67`). **Risolto** spostando `a_1..a_3` come `Point3D` lungo le aste (`VECTOR_LABEL_T`) e applicando `rotateAboutZ` con `CELL_VIEW_AZIMUTH` in `buildCellScene`.
2. **Riferimenti di riga/esercizio, titolo viste ALL-CAPS e `_` letterali a schermo (`strings.ts`, `manifest.ts`, `CubicHcpSection.tsx`)**:
   - Presenti `r. ...`, `E25`/`E26`, `CELLA E SFERE`/`STRATO A: SITI B E C`/`IMPILAMENTO 3D`, `R_cont` e `R_contatto`. **Risolto** sostituendo con `dispensa, §7–§9`, sentence-case, `<Tex tex="R_{\mathrm{cont}}" />` e `'Rapporto R / R di contatto'`.
3. **Overflow di `.cubic-chip`, troncamento `<select>` `Mg`, occlusioni in Vista 2 e compressione 2D a `800×700` (`crystal-cubic-hcp.css`, `CubicHcpSection.tsx`, `model.ts`, `manifest.ts`)**:
   - `.cubic-chip` sconfinava sul bordo destro e copriva le sfere superiori in Vista 2; `HCP — Mg (a = 3,21 Å, c = 5,21 Å)` si troncava a `1280×800`; gli spigoli FCC `[111]` erano occultati dietro sfere opache; `.stack-top2d` scendeva a `116,75 px` a `800×700`. **Risolto** con fascia `.cubic-topstrip`, `<select>` flessibile ed etichetta Mg abbreviata, sfere semitrasparenti + `[111]` sopra l’ultimo strato + `frame` centrato sul fascio completo, e altezza riga `minmax(245px, auto)` sotto `899 px`.
4. **Stato `setStackPreset` / `cOverA`, cursori `14 reticoli` e hover `c/a` / `c → a` (`store.ts`, `SectionSlider.tsx`, `Bravais14Bar.tsx`, `CubicHcpSection.tsx`)**:
   - `setStackPreset` non resettava `cOverA`/`presetId`; gli angoli di `Bravais14Bar` avevano `quantity="a"`, spazio prima di `°` e hover accoppiato su tutti e 5 i cursori; `c/a` illuminava `a`; il passaggio `c → a` nella stessa `LiveFormula` non riaccendeva `a`. **Risolto** su tutti i punti.
5. **«Perché» essenziali assenti nella guida principale e lacune di test (`strings.ts`, `model.test.ts`)**:
   - **Risolto** portando i «perché» in `idea`/`parameters`/`tryThis` con `\htmlData{q=...}` e ampliando `model.test.ts` a 14 test.

### Minori (risolti)
6. **Tolleranza marcatore `Mg` (`0.005`), hint `clic: atomo` nei `14 reticoli`, `ariaBravais14`, stringhe inline e doppio tween `useTweened` (`CubicHcpSection.tsx`, `StackTopView2D.tsx`, `model.ts`)**:
   - Tutti **risolti** (inclusa eliminazione del churn di `pointKey` con `zUnit` e `polyhedronEdgesFractional`).

---

## 5. Dubbi e domande per la regia

- Nessun dubbio bloccante aperto sul Passo 4 (`crystal-cubic-hcp` è pronto per il Passo 5).
- **Segnalazione per i file comuni (`viz/CrystalViewer3D.tsx`, fuori perimetro in questo passo)**: in `CrystalViewer3D.tsx:487-497`, quando `props.frame` è passato fin dal primo render, l’effetto di inquadratura imposta `framedRef.current = true` usando `DEFAULT_VIEW` (`azimuth: 0.42, polar: 1.12`) e di fatto ignora `props.initialView` all’apertura (usato poi solo al clic su «Vista iniziale» in `resetView`). In `crystal-cubic-hcp` il problema è stato aggirato localmente con `rotateAboutZ` in `buildCellScene` senza toccare `viz/`; la regia potrà valutare nel Passo 10 se applicare `props.initialView` anche al primo framing quando `props.frame` è presente.

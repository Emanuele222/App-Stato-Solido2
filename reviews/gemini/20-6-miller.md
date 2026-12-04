# Rapporto — Incarico Gemini 20, Passo 6: «Direzioni e piani: indici di Miller» (`20-6-miller`)

## 1. Cosa hai fatto

Creata da zero la sezione `src/renderer/src/sections/crystal-miller/` (C5, «Direzioni e piani: indici di Miller», dispensa «Struttura cristallina» §11, §12–§14), senza modificare `physics/`, `ui/`, `viz/`, `crystallography.ts` (registrata da `@ondata1-verifier`), `reciprocal.ts` né il capitolo Fononi:

- **`manifest.ts`**:
  - Definiti i valori discreti agganciati delle intercette (`FINITE_INTERCEPTS = ±¼, ±⅓, ±½, ±1, ±2, ±3` più soglia `HANDLE_INF_THRESHOLD = 3.18` per `∞`), le 9 righe della tabella §11 (`MILLER_PRESETS`, apertura `p111` = `1, 1, 1 → (111)` cubico), gli esempi di direzioni (`DIRECTION_PRESETS`), i sistemi non cubici (`NON_CUBIC_SYSTEMS`, `NON_CUBIC_DEFAULTS`) e i preset 2D (`LATTICE_2D_DEFAULTS`, `FAMILY_2D_PRESETS`).
- **`model.ts`**:
  - Implementate `analyzeMillerPlane` (usa `millerFromIntercepts(intercepts, 12)`, `dSpacing3D`, `directionPlaneNormalAngle`, `constrainCellParams`, `conventionalCell`, `validAngleRange`, `cellAnglesValid`), `analyzeDirection` (da `u,v,w` ridotti con `reduceToIntegers` oppure da `P₁ → P₂` con `directionFromPoints`, e molteplicità cubiche `⟨100⟩ = 6`, `⟨110⟩ = 12`, `⟨111⟩ = 8`), `clipPlaneToFractionalBox`, `cellPlaneFamily` (tutti i piani paralleli della famiglia ritagliati nella cella `[0, 1]³` senza dividere `(200)`), `computeDSpacingSegment` / `dSpacingCandidates`, `buildMillerScene` (con barra della spaziatura `d` in colore `QUANTITIES.hkl`, segmenti con trattini alle estremità e ottimizzatore deterministico di proiezione 2D `projectSceneLabelBoxes` / `minBoxClearance` alle altezze `440 px` e `360 px` per separare `a, b, c, d, n_⊥, [hkl], [uvw]`) e `analyze2DFamily` (verifica su 81 punti reticolari `[-4..4]²`, passo lungo la retta e densità lineare).
- **`formulas.ts`**:
  - Formule vive con `\htmlData{q=hkl}{…}` per indici, intercette `p, q, r`, direzioni `[uvw]` e `d_{hkl}` / `d_{hk}` (regola post-revisione) e `\htmlData{q=a}{…}` per `a, b, c, Ω₂`, incluse le formule di `dSpacingFormula` per cubico, tetragonale, ortorombico, esagonale e caso generale `2π/|G_{hkl}|`, con virgola `{,}` nel TeX.
- **`SectionSlider.tsx` e `store.ts`**:
  - Cursore locale con supporto opzionale a `quantity` (neutro per `α, β, γ, φ`), `formatValue` per le intercette frazionarie e nessun spazio prima di `°`; store Zustand `useMillerStore` con validazione degli angoli tramite `validAngleRange` / `cellAnglesValid` e sincronizzazione fra modo diretto (`Intercette → (hkl)`) e modo inverso (`(hkl) → Piano`).
- **`Family2DView.tsx`, `MillerSection.tsx`, `crystal-miller.css`, `strings.ts`**:
  - Vista 1 «Dal piano agli indici» (`CrystalViewer3D`, maniglie 3D vincolate sugli assi `a, b, c`, cursori `p, q, r` + pulsante `∞`, stepper `h, k, l` `−3…3` nel modo inverso, tabella viva a 4 passi con nota «piani a spaziatura dimezzata» su `(200)` e vero pedice `d₁₀₀/2` via `<Tex>`, strumento `Direzioni [uvw]` e strumento `Cella non cubica`).
  - Vista 2 «Famiglie in 2D» (`LatticeView2D`, famiglie `(hk)` e `(20)` tratteggiata a metà passo, vettori `a₁, a₂` trascinabili, `d` in colore `QUANTITIES.hkl`, verifica di copertura dei punti).
  - Testi in `strings.ts` senza `_`, `**`, riferimenti di riga `r.` né spazi prima di `°`; guida principale con tutti i concetti essenziali (`idea`, `parameters`, `tryThis`) e nota finale `.foot`.
- **`model.test.ts`**:
  - 12 test unitari che coprono le 9 righe della tabella §11, `(200)` non ridotto con `d₂₀₀ = d₁₀₀/2`, aggancio `±¼..±3/∞`, direzioni `P₁→P₂` (`[210]`, `[112]`, `[1̄1̄0]`, `[2 1̄ 2̄]`), molteplicità `6/12/8`, `[233] ⊥ (233)` nel cubico (`0,00°`) contro `22,28°` nel tetragonale (`c/a = 1,50`) e `(221)` obliquo, colore `QUANTITIES.hkl` su `d`, assenza di collisioni 3D proiettate a `440 px` e `360 px`, copertura 2D su 81 punti e rendering KaTeX strict privo di errori, warning, `_`, `**`, `r.` o `\htmlData` fuori da `$…$`.

---

## 2. Cosa hai verificato davvero

### Controlli statici e test di sezione (eseguiti direttamente dopo la nostra ultima modifica al codice)

```bash
export PATH="$PWD/.tools/node/bin:$PATH" && npm run typecheck && node_modules/.bin/vitest run src/renderer/src/sections/crystal-miller/model.test.ts
```

- **`npm run typecheck`** (`tsc --noEmit -p tsconfig.node.json && tsc --noEmit -p tsconfig.web.json`): **uscita 0**, 0 errori.
- **`vitest run src/renderer/src/sections/crystal-miller/model.test.ts`**: **uscita 0**, **`12/12` test passati** (`804ms`, `0` warning KaTeX strict).

### Verifica globale di integrazione, build e browser headless CDP (eseguita da `@ondata1-verifier`, `#88`, dopo registrazione in `crystallography.ts` e tutti i fix `#80/#81` e `#84/#85`)

- **`git status --short`**: modificati/aggiunti solo `crystallography.ts` (registrazione C4/C5), `crystal-structures/`, `crystal-miller/`, `recip-brillouin/` (oltre a Passi 0–4 preesistenti); `0` modifiche in `physics/`, `ui/`, `viz/`, `reciprocal.ts` e Fononi.
- **Assenza colori grezzi**: `grep -rnE '#[0-9a-fA-F]{3,8}\b|rgba?\s*\(|hsla?\s*\(' src/renderer/src/sections/{crystal-structures,crystal-miller,recip-brillouin}/` → `0` occorrenze (`ZERO_RAW_COLORS_ALL_3`).
- **`npm run typecheck`**: uscita `0`.
- **`npm test`**: uscita `0` (`38 passed (38)` file, `506 passed (506)` test in `11.51s`; `crystal-miller/model.test.ts`: `12 tests`, `382ms`).
- **`npm run build`**: uscita `0` (`out/main/index.js 1.21 kB`, `out/preload/index.js 0.14 kB`, `out/renderer/` `334 modules transformed`, `906ms`).
- **Browser headless Chrome CDP su Vite temporaneo `5173`** (poi arrestato, porta `5173` libera):
  - `0` errori/warning JS o console (unico `>=400`: `404 /favicon.ico`), `0` `.katex-error`, `0` overflow KaTeX, `0` `_` / `**` / `r.` / spazio prima di `°` / `\htmlData` grezzo in pannelli e guida (`<details>` espanso).
  - `docScroll` esatto a `1280×800`, `1100×800` e `800×700`; zero overflow `.stage` a `1280` e `1100`.
  - **`c5` (14 stati + 9 preset)**:
    - Apertura: `(111) · Cubico`, `d₁₁₁ = 2,309 Å (0,5774 a)`, `{111} · 8`, `0,00°`.
    - Tutte le 9 righe della tabella §11 verificate incluse `(200)` non ridotto con nota `d₂₀₀ = d₁₀₀/2`, `(1̄02)`, `(233)` da `3, 2, 2` (`×6`), `(221)` obliquo (`20,54°`).
    - `c5ColorCheck`: viola `rgb(214, 140, 255)` su indici e `d_{hkl}` sia nella formula sia nel disegno.
    - Direzioni: `[100]·⟨100⟩=6`, `[110]·⟨110⟩=12`, `[111]·⟨111⟩=8`, `[1̄1̄0] (110→000)` `12`.
    - Cella non cubica: tetragonale `(233)` con `d₂₃₃ = 0,970 Å` e angolo `22,28°`; triclino `18,83°`; cursori `α, β, γ` neutri senza spazio prima di `°`.
    - Vista 2 «Famiglie in 2D»: `(10)/(11)/(20)` (`1 retta ogni 2`, cursore `φ` neutro).
    - Misure `viewBodyH`: Vista 1 `575,9` (`1280×800`), `541,9` (`1100×800`), `435,4` (`800×700`); con entrambi gli strumenti `Direzioni [uvw]` e `Cella non cubica` aperti a `1100×800`: `viewBodyH = 261,1` e `canvasWrapH = 240`; Vista 2: `615,0` (`1280×800`), `553,7` (`1100×800`), `399,4` (`800×700`).
    - Screenshot PNG ispezionati da `@ondata1-verifier`: zero overlap e zero tagli.

---

## 3. Cosa non hai potuto verificare

- Avvio della finestra desktop nativa di **Electron** (non lanciato; verificata la build di produzione con `npm run build` e il renderer web in Chrome headless CDP).
- Trascinamento manuale continuo con il puntatore sulle maniglie 3D degli assi (`LineHandle3D` in `CrystalViewer3D`) e sulle punte `a₁, a₂` in 2D (`LatticeView2D`): la logica di aggancio (`snapIntercept`, `params2DFromDrag`) è verificata dai test unitari e dai cambi stato in CDP, non da eventi drag fisici sul canvas WebGL/2D.
- Rotazione continua / transizioni intermedie (`autoRotate`, `FOLLOW`, `GLIDE`) in movimento prolungato fuori da `prefers-reduced-motion`.

---

## 4. Problemi trovati in ordine di gravità

Dopo le correzioni e la verifica finale di `@ondata1-verifier` (`#88`) non restano problemi **bloccanti**, **importanti** o **minori** aperti in `crystal-miller/`. Problemi emersi durante le verifiche e già risolti:

### Bloccante (risolto)
1. **Delimitatori `$` mancanti nella guida (`strings.ts:229, 231`, segnalato in `#84`)**:
   - In «Come intervengono i parametri», `${p}, ${qr}, ${r}` e `${b}/${a}$, `${c}/${a}` erano privi di delimitatori `$…$` e mostravano `\htmlData{q=...}{...}` grezzo a schermo. **Risolto** (`#85`) racchiudendo ogni termine fra `$…$` e aggiungendo in `model.test.ts` il controllo automatico contro `\` e `\htmlData` fuori dai delimitatori matematici.

### Importanti (risolti)
2. **Angolo `[233]`–normale nel tetragonale errato nel testo di `tryThis` (`strings.ts:236`, segnalato in `#80`)**:
   - Era riportato `19,55°` invece del valore esatto `arccos(22 / √(33,25 · 17)) = 22,28°` per `c/a = 1,50`. **Risolto** (`#81`) aggiornando il testo a `22,28°` e aggiungendo l’asserzione numerica esatta in `model.test.ts`.
3. **Sovrapposizione etichette 3D su `(221)` obliquo, `(233)` e punta freccia su `d` in `(200)` (`model.ts`, segnalato in `#84`)**:
   - Le punte coniche delle due frecce contrapposte di `d` toccavano la `'d'` in `(200)`, mentre in `(221)`/`(233)` non cubici `n_⊥`, `[hkl]` e `d` si sovrapponevano. **Risolto** (`#85`) sostituendo i coni di `d` con una linea `Segment3D` + trattini terminali perpendicolari (`d-seg-line`, `d-tick-0`, `d-tick-1`) e introducendo `projectSceneLabelBoxes` / `minBoxClearance` (a `440 px` e `360 px`) per posizionare `n_⊥`, `[hkl]` e `d` senza collisioni su tutte le 9 righe §11 e sui casi non cubici.

### Minori (risolti)
4. **Pedice semplice `d100/2` nella riga `Spaziatura` per `(200)` cubico (`MillerSection.tsx:763`, segnalato in `#80`)**:
   - Mostrava testo semplice `d100/2` invece del pedice KaTeX colorato. **Risolto** (`#81`) con `<Tex tex="\\htmlData{q=hkl}{d_{100}}/2" />` e rimozione dell’helper inutilizzato `values.halfOf`.
5. **Validazione parametri non cubici nello store (`store.ts:310-335`)**:
   - `setNonCubicParam('betaDeg', 179)` sul sistema tetragonale non scartava l’angolo fuori intervallo perché `constrainCellParams` fissava `β = 90°`. **Risolto** imponendo `clamp` e salvando i valori vincolati restituiti da `constrainCellParams` dopo `cellAnglesValid`.

---

## 5. Dubbi e domande per la regia

- Nessun dubbio aperto sul Passo 6 (`crystal-miller/` è completo, registrato in `crystallography.ts` e verificato con build e browser verdi).

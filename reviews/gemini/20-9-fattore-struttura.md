# Rapporto — Incarico Gemini 20, Passo 9: «Fattore di struttura e diffrattogramma di polvere» (`20-9-fattore-struttura`)

## 1. Cosa hai fatto

Implementata da zero la quinta sezione del capitolo «Reticolo reciproco e diffrazione» (`src/renderer/src/sections/recip-structure-factor/`, 12 file) secondo `incarichi/opus-28-fattore-struttura.md`, `incarichi/opus-cristallo-regole-sezioni.md`, `incarichi/gemini-20-completamento-cristallo.md` e la dispensa `materiale/struttura-cristallina/dispensa.tex` (§14, r. 2451–2943; esercizi E21, E24–E27, E29–E30, E32, E34), senza modificare `physics/`, `ui/`, `viz/`, `crystallography.ts`, `reciprocal.ts` (registrata successivamente da `@ondata2-verifier`) né file di altri autori o del capitolo Fononi:

- [manifest.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/manifest.ts): definizione di `STRUCTURE_OPTIONS` (`sc`, `bcc`, `fcc`, `diamond`, `nacl`, `cscl`, `zincblende`, `hcp`), `LAMBDA_OPTIONS` (`Cu Kα₁ · 1,5406 Å`, `Cu Kβ · 1,3922 Å`, `Mo Kα₁ · 0,7093 Å` da `ANODES`), `SECTION_PRESETS` (`Si · 5,431 Å`, `Al · 4,0496 Å`, `W · 3,165 Å`, `NaCl · 5,64 Å`, `KCl · 6,29 Å`, `CsCl · 4,11 Å`, `CsI · ≈ 4 Å`, `Mg · 3,21 / 5,21 Å`, `GaAs · 5,65 Å`) e `PARAMS` (`a` legato a `quantity: 'a'`, `c` neutro per HCP, `f_B/f_A` legato a `quantity: 'fj'`).
- [model.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/model.ts): wrapper di presentazione su `powderPattern`, `structureFactorOf`, `reflectionStatus`, `isLatticeExtinction`, `aluminumFormFactor`, `hydrogenFormFactor` e `latticeConstantFromPeak` (`physics/diffraction.ts`), con:
  - `computePowderModel`: calcolo dei picchi con `{ outOfFigure: 'mark' }` (nessun `NaN`), sovrapposizione opzionale di $K_\beta$ (peso `0.2`), indicizzazione cubica con `N = h² + k² + l²` e sequenze scalate, e gestione dei riflessi `weak` annullati quando $f_A = f_B$;
  - `layoutStickLabels`: algoritmo anti-collisione per etichette verticali dei picchi su qualsiasi larghezza;
  - `computePhasorModel` e `buildVista2PeakList`: somma dei fasori $f_j e^{-i\mathbf G\cdot\mathbf r_j}$, casi simbolici per tutte le 8 strutture (diamante $8f$, $4f(1\pm i)$, $0$; BCC $(100)$ vs $(200)$; NaCl/CsCl/zincoblenda con $\propto (f_A - f_B)^2$; HCP), inclusi i riflessi estinti dalla centratura (`BCC (100)`, `FCC (100)/(110)`) in Vista 2;
  - `computeFormFactorToolModel`: campionamento della curva dell'Al fino a $\sin\theta/\lambda = 0{,}8\text{ Å}^{-1}$ con i 10 riflessi FCC ($111\dots511/333$) e curva analitica dell'H.
- [PowderView.tsx](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/PowderView.tsx): Vista 1 (`Diffrattogramma di polvere`) con `PlotCanvas` + `drawStickPeaks` / `nearestPeak`, estinti tratteggiati con `×`, `Kβ` in grigio neutro, fascia e marcatura `fuori figura (sin θ/λ > 0,8 Å⁻¹)` per `Al + Mo Kα₁`, dicitura «altezze non in scala» accanto al grafico, selezione picco via clic su bastoncino o riga, pulsante `Fasori di (hkl) →` e tabella compatta di indicizzazione sotto il grafico (`hkl`, `2θ` a 2 decimali, `sin²θ`, `rapporto`, `N`, `d`, `a`).
- [PhasorView.tsx](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/PhasorView.tsx): Vista 2 (`Fasori`) con piano complesso dei fasori `f_j` (`QUANTITIES.fj`) e risultante `S_G` (`QUANTITIES.SG`), separazione automatica dei tratti collineari sovrapposti, selettore di picco e pillole rapide in Vista 2, vista laterale dedicata dei piani `(100)` vs `(200)` per il BCC, tabella dei casi della struttura e tabella dei siti nella cella convenzionale.
- [FormFactorTool.tsx](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/FormFactorTool.tsx): strumento opzionale (`ToolToggle`) `Fattore di forma` con doppia modalità (`Valori f (Al e H)` affiancati e `Confronto f / Z`), stop esplicito a $0{,}8\text{ Å}^{-1}$ per l'Al, riflessi dell'Al annotati senza collisioni, punto $(0{,}5\text{ Å}^{-1}; 0{,}07)$ dell'H e lettura interattiva al passaggio del mouse.
- [formulas.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/formulas.ts), [strings.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/strings.ts), [store.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/store.ts), [SectionSlider.tsx](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/SectionSlider.tsx), [StructureFactorSection.tsx](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/StructureFactorSection.tsx), [recip-structure-factor.css](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/recip-structure-factor.css), [model.test.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/recip-structure-factor/model.test.ts): integrazione con `SectionLayout`, `LiveFormula`, `GuidePanel`, slider neutro per `c`, stili basati esclusivamente sui token di `ui/theme.ts` e 15 test unitari.

---

## 2. Cosa hai verificato davvero, con i comandi eseguiti e i risultati

### Controlli statici, typecheck e test unitari locali (dopo l'ultima modifica al codice)

1. **Assenza di colori esadecimali/RGB/HSL nella sezione**:
   - Comando: `grep -rnE '#[0-9a-fA-F]{3,8}\b|rgba?\s*\(|hsla?\s*\(' src/renderer/src/sections/recip-structure-factor/ || echo "ZERO_RAW_COLORS"`
   - Risultato: `ZERO_RAW_COLORS` (`0` occorrenze).
2. **Typecheck e test unitari della sezione**:
   - Comando: `export PATH="$PWD/.tools/node/bin:$PATH" && npm run typecheck && node_modules/.bin/vitest run src/renderer/src/sections/recip-structure-factor/model.test.ts`
   - `npm run typecheck` (`tsc --noEmit -p tsconfig.node.json && tsc --noEmit -p tsconfig.web.json`): **exit `0`**, `0` errori.
   - `recip-structure-factor/model.test.ts`: **`15/15` test passati** (`953ms`):
     - apertura (`Si`, `5,431 Å`, `Cu Kα₁`, estinti visibili, fattore di forma spento, tool chiuso);
     - picchi del `Si` (`111` `28,44°`, `220` `47,30°`, `311` `56,12°`, `400` `69,13°`, `444` `158,63°`, estinti `200` `32,96°` e `222` `58,86°`, `511/333` uniti `N = 27`, `Kβ` `111β` `25,65°` e `220β` `42,51°`);
     - `Al` (`4,0496 Å`, max 10 picchi `38,47°…116,57°`, `×3 = 3:4:8:11:12`, `a = 4,050 Å`), `Al + Mo Kα₁` (`outOfFigure` oltre `0,8 Å⁻¹` a `69,14°`, `0` `NaN` anche in `computePhasorModel`), strumento fattore di forma (`Al` fermo a `0,8 Å⁻¹`, `H` a `0,5 Å⁻¹` ≈ `0,07`);
     - `W` (`3,165 Å`, `40,27°…131,19°` con rapporti `1:2:…:7`, più `400`), `Mg` (`d₁₀₀ = 2,780 Å` a `32,17°`, `d₀₀₂ = 2,605 Å` a `34,40°`, `d₁₀₁ = 2,453 Å` a `36,61°`, `(001)` estinto), `NaCl` (`27,37°`, `31,70°`, `45,45°`; `46°`/`1,54 Å` → `5,574 Å` vs `45,45°`/`1,5406 Å` → `5,640 Å`), `KCl` e `CsI`, `CsCl` `f_B/f_A = 1/3` (`|S₁₀₀|²/|S₁₁₀|² = 0,25`) e zincoblenda;
     - `diamante` (`64f²`, `32f²`, `0`), `BCC (100)` vs `(200)` in Vista 2;
     - anti-collisione delle etichette su `490`, `540` e `660 px` per `Si`, `Mg`, `W`, `Al` (`0` sovrapposizioni e `0` sforamenti);
     - KaTeX `strict` senza errori, parità `$`, assenza di `_^`/`\htmlData` fuori `$...$`, assenza di `**`, `r.`, `E20–E29`, spazi prima di `°` e traduzione «debole» per `weak`.

### Verifiche globali, build e browser CDP riferite da `@ondata2-verifier` (`#107`)

- `grep -rnE '#[0-9a-fA-F]{3,8}\b|rgba?\s*\(|hsla?\s*\(' src/renderer/src/sections/recip-ewald/ src/renderer/src/sections/recip-structure-factor/` → **`ZERO_RAW_COLORS`**.
- `npm run typecheck`: **exit `0`**.
- `npm test` (`vitest run`): **`40/40` file di test**, **`531/531` test passati** (`12.27s`), inclusi `recip-structure-factor/model.test.ts` (`15/15`, `1091ms`) e `physics/diffraction.test.ts` (`46/46`, `1163ms`).
- `npm run build` (`npm run typecheck && electron-vite build`): **exit `0`** (`out/main/index.js 1.21 kB`, `out/preload/index.js 0.14 kB`, `355 modules transformed`, `✓ built in 1.04s`).
- Browser headless Chrome CDP su server Vite temporaneo (porta `5173`, poi chiusa e verificata libera) a **1280×800**, **1100×800**, **800×700**:
  - `0` consoleErrors, `0` pageErrors, `0` networkFailures, `0` `.katex-error`, `katexOverflows: []`, `badHits: []`, `hasNaN: false`, `docScrollH === innerH` (`800/800`, `700/700`), `docScrollW === innerW`, zero collisioni etichette nelle schermate PNG ispezionate;
  - V1 `Si` `800×700`: `docScrollH=700`, `stage=700×700`, `paramsTop=544 >= viewBottom=544`, `bodyH=363.5`, `<select>` `scrollW === clientW` (`152`, `154`, `168`);
  - V2 `Fasori` `Si` `800×700`: `docScrollH=700`, `stage=700×700`, `paramsTop=544 >= viewBottom=544`, `bodyH=381.6`;
  - Strumento `Fattore di forma` aperto (`Al`): `1280×800` `stage=800×800`, `views=[378.2, 656.7]` (`bodyH=275.7 / 251.5`), `paramsTop=656.7`; `1100×800` `stage=800×800`, `views=[390.5, 656.7]` (`bodyH=244 / 220.8`), `paramsTop=656.7`; `800×700` `docScrollH=700`, `stageScrollH=852` (scroll interno senza overlap: `paramsTop=696 >= views[1].viewBottom=696`, `bodyH=257.9 / 194.1`); nessuna sovrapposizione `2θ (°)` / `a ricavato medio` / `sin θ/λ (Å⁻¹)` nei PNG;
  - Numeri verificati a schermo: `Si` (`28,44°`, `47,30°`, `56,12°`, `69,13°`, ..., `158,63°`; estinti `32,96°`, `58,86°`; `511/333` `94,95°`; `Kβ`), `Al` (`10` picchi `×3 = 3:4:8:11:12:16:19:20`, `a = 4,050 Å`), `Al + Mo Kα₁` (`43` righe con `(533)..(880)` `fuori figura (sin θ/λ > 0,8 Å⁻¹)` e `hasNaN: false`), `W` (`1:2:…:8`), `Mg` (`d₁₀₀ = 2,780 Å`, `d₀₀₂ = 2,605 Å`, `d₁₀₁ = 2,453 Å`), `NaCl`/`KCl`/`CsCl`/`CsI`, Vista 2 `BCC (100)` vista di lato e `diamante` (`8f 64f²`, `4f(1±i) 32f²`, `0`).

---

## 3. Cosa non hai potuto verificare

- Avvio nella finestra desktop nativa di **Electron** (verificati `npm run build` di produzione e l'interfaccia web su server Vite in Chrome headless tramite `@ondata2-verifier`).
- Ispezione visiva diretta personale dei PNG CDP e delle metriche live nel browser: eseguite e riportate in dettaglio da `@ondata2-verifier` (`#102`, `#105`, `#107`), mentre i test logici/KaTeX/anti-collisione, `npm run typecheck` e la suite della sezione sono stati eseguiti direttamente qui dopo ogni modifica.
- Fotogrammi intermedi delle transizioni animate (`FOLLOW`/`GLIDE` su `a`, `c`, `f_B/f_A` al cambio preset/slider): in test unitari e CDP sono stati verificati gli stati iniziali e di arrivo.

---

## 4. Problemi trovati in ordine di gravità

Dopo l'ultima iterazione (`#106`) e la verifica finale (`#107`) non restano problemi **bloccanti**, **importanti** o **minori** aperti in `src/renderer/src/sections/recip-structure-factor/`. Problemi individuati durante lo sviluppo e la verifica CDP, già risolti:

### Bloccanti (risolti)
1. **Overflow dello strumento «Fattore di forma» sopra `.params` e sotto `740 px` (`recip-structure-factor.css:3-56`, `FormFactorTool.tsx:78`, `PowderView.tsx:122`, `PhasorView.tsx:135`)**:
   - *Cosa era sbagliato*: inizialmente `min-height: 230/240px` su `.view-body` e `PlotCanvas minHeight={225}` superavano la traccia `44fr` a `1280×800` e `1100×800`, spingendo `.sf-view-tool` sopra `.params`; sotto `740 px` (`800×700`), `grid-template-rows: auto auto auto` lasciava `.scene` compressa a `408 px` mentre `.sf-scene` forzava `440 px` / `335px 245px`, sovrapponendo la scena a `.params`.
   - *Come è stato risolto*: rimossi i `min-height` bloccanti su `.view-body`, aggiunti `min-height: 0; overflow: hidden;` su `.sf-scene`, `.sf-view-main`, `.sf-view-tool`, tracce `minmax(0, 52fr) minmax(0, 48fr)` sopra `740 px`, e sotto `740 px` `minmax(340px, 1fr)` (senza tool) / `minmax(560px, 1fr)` (con `has-tool`) direttamente su `.stage:has(.sf-scene)` così `.params` scorre sempre sotto `.scene`.
2. **Parità `$` errata in `guide.details` (`strings.ts:185-187`)**:
   - *Cosa era sbagliato*: `$|${SG}$|^2$` introduceva 4 `$` attorno a `${SG}`, invertendo la parità dei `$` successivi e lasciando `16(f_A-f_B)^2` e `\htmlData{q=SG}` fuori dal modo matematico.
   - *Come è stato risolto*: sostituito con `$|${SG}|^2$` in tutti e tre i punti di `strings.ts:185-187` ed esteso `model.test.ts:432-441` per verificare parità `$` e assenza di `_^`/`\htmlData` nei segmenti pari.

### Importanti (risolti)
3. **Sovrapposizione asse `2θ (°)` su `Indicizzazione` e taglio di `sin θ/λ (Å⁻¹)` con `has-tool` aperto (`recip-structure-factor.css:196-238, 637-646`, `PowderView.tsx:122`, `FormFactorTool.tsx:78`)**:
   - *Cosa era sbagliato*: `crystal.css` applica `min-height: var(--plot-min-h, 180px)` a `.plot-canvas-host`; con `minHeight={160}` e `b: 36`, in altezza ridotta `PlotCanvas` spingeva `2θ (°)` su `a ricavato medio` e sfiorava il bordo inferiore in `FormFactorTool`.
   - *Come è stato risolto*: portato `minHeight={110}` in `PowderView` e `minHeight={135}` in `FormFactorTool`, `min-height: 0; overflow: hidden;` sui wrapper dei canvas, `max-height: 82px` su `.sf-indexing-wrap` quando `has-tool` è aperto, e margine inferiore `b: 38` nei `standardFrame`.
4. **Taglio a destra della riga `Picco` in `.sf-values` a `800×700` (`StructureFactorSection.tsx:338-343`, `recip-structure-factor.css:663-667`)**:
   - *Cosa era sbagliato*: `<span className="sub nowrap">` raggruppava tutti i valori su un'unica riga non spezzabile, troncando `· N = 3` sul bordo destro a `800×700`.
   - *Come è stato risolto*: usata la classe flex-wrap `.sf-wrap` su `<dd>` con `nowrap` sui singoli elementi.

### Minori (risolti)
5. **Troncamento tendina `Materiale` a `800×700`, coerenza KaTeX HCP e valori di controllo in test (`manifest.ts`, `model.ts:786-803`, `strings.ts:175-177`)**:
   - Accorciate le etichette preset in `manifest.ts` (`Si · 5,431 Å`, …) con `flex: 1 1 220px` sotto `899 px`; uniformati `sMap` e `a2Map` dell'HCP in `model.ts` al formato `$...$`; allineato `222` del `Si` a `58,86°` (`58,856°`) e distinto il caso `W` (primi 7 picchi `1:…:7` più `(400)` ad alto angolo, osservato a `153,57°` nel DOM) in `strings.ts` e `model.test.ts`.

---

## 5. Dubbi e domande per la regia

- Nessun dubbio o blocco aperto sul Passo 9: l'architettura scelta (due viste principali commutabili in `.topbar` — `Diffrattogramma di polvere` e `Fasori` — più lo strumento opzionale `Fattore di forma` tramite `ToolToggle`) mantiene entrambe le viste sopra ~`240 px` a `1100×800` anche a strumento aperto (eccetto il solo pannello inferiore dello strumento a `1100×800` con `bodyH = 220.8 px`, `viewHeight ~246 px`) senza sovrapposizioni né scorrimento della pagina.
- Da verificare alla chiusura generale del capitolo con i revisori didattici/fisici la sola preferenza estetica sull'aggiunta o meno di `KBr` (`a = 6,60 Å`, presente in `POWDER_PRESETS` di `diffraction.ts`) nel menu `SECTION_PRESETS` (attualmente contiene gli 8 preset richiesti dall'incarico più `GaAs` per la zincoblenda).

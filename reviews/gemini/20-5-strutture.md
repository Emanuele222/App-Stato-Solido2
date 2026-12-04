# Rapporto Passo 5 — «Reticolo + base: le strutture» (C4, `crystal-structures`)

## 1. Cosa hai fatto

Implementata in autonomia la sezione C4 **«Reticolo + base: le strutture»** in `src/renderer/src/sections/crystal-structures/` (10 file, senza toccare `crystallography.ts`, `physics/`, `ui/`, `viz/` né altri capitoli):

- [manifest.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/manifest.ts): definizione di parametri (`a` con `quantity: 'a'`, `u` neutro senza `quantity`), marcatori di `u` (`U_MARKERS`: ideale `3/8 = 0,375` e GaN `0,38`), tutti i 18 preset della dispensa §10 (`NaCl` 5,63 Å con nota su es. §12 a 5,64 Å, `KCl` 6,29 Å, `MgO` 4,20 Å, `LiH` 4,08 Å, `KBr` 6,59 Å; `CsCl` 4,11 Å, `CuZn (ottone β)` 2,94 Å; `C` 3,57 Å, `Si` 5,43 Å, `Ge` 5,66 Å, `Sn grigio` 6,49 Å; `ZnS` 5,41 Å, `GaAs` 5,65 Å, `ZnSe` 5,67 Å, `SiC` 4,35 Å; `GaN` wurtzite `c/a ≃ 1,63, u ≃ 0,38` senza `a` inventato; `Wurtzite ideale`; `HCP ideale`) e stato di apertura (`INITIAL_PRESET = 'si'`, `INITIAL_LATTICE = 'fcc'`, `INITIAL_CUBIC_OFFSET = 'quarter'`, `INITIAL_SAME_SPECIES = true`, `INITIAL_A = 5.43`).
- [store.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/store.ts): store Zustand (`useStructuresStore`) con apertura su **Diamante (`Si`, `a = 5,43 Å`)**, cella convenzionale, **conteggio attivo**, passaggi coerenti tra reticoli (`sc`/`fcc`/`hex`), base (`000`, `½½½`, `¼¼¼`), specie uguali/diverse, `u`, marcatori `u` (`applyUMarker`), toggle di Vista 1 e strumenti di Vista 2 (`bravais`, `inversion`).
- [model.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/model.ts):
  - `resolveStructure`: riconoscimento automatico della struttura risultante (`sc`, `bcc`, `fcc`, `hex`, `hcp`, `hcp-diff`, `nacl`, `sc-half-fcc`, `cscl`, `sc-quarter`, `diamond`, `zincblende`, `wurtzite`, `wurtzite-same`), conteggio in cella convenzionale tramite `atomsInConventionalCell` (`4+4`, `1+1`, `8`, `4+4`, `2+2`), shell di coordinazione (`6 / 8 / 4 / 4 / 4`) con `coordinationShell` + `COORDINATION_TOLERANCE` e formule wurtzite (`wurtziteBondLengths`), `packingFractionValue = π√3/16 ≃ 0,34` solo per diamante (omesso per `NaCl`/`CsCl`), confronto raggi ionici per `NaCl` (`2,83` vs `a/2 = 2,82 Å`) e `CsCl` (`3,55` vs `√3a/2 = 3,56 Å`), centro di inversione (`hasInversionCenter`).
  - `buildVista1Scene`: scena `CrystalViewer3D` con sottoreticoli A/B (`SPECIES`, toni neutri chiari/scuri), poliedro di coordinazione semitrasparente via inviluppo convesso esatto (`convexHullFaces`: tetraedro 4, ottaedro 8, cubo 6, cubottaedro 14), cella primitiva + `a₁, a₂, a₃`, etichette di conteggio `1/8, 1/4, 1/2, 1`, `VIEW_AZIMUTH` (`{ sc: 0.32, fcc: 1.32, hex: 0.80 }`) e posizionamento 2D anti-sovrapposizione (`placeCountingLabels`, `chooseClearPointAmongSegments`, `projectSceneLabels2D`).
  - `analyzeBravaisTest` / `buildBravaisTestScene`: test di traslazione di Vista 2 («È di Bravais?»), in cui `CsCl` con atomi uguali diventa `BCC` (`8/8`) e `NaCl` con atomi uguali diventa `SC` di lato `a/2` (`6/6`).
  - `analyzeInversionTest` / `buildInversionTestScene`: cluster chiuso di 8 atomi intorno al punto medio di un legame per l’inversione animata (`r' = 2P - r`), che conserva le specie in `diamante` e le scambia in `zincoblenda`.
- [formulas.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/formulas.ts): `LATTICE_R_FORMULA`, `mainStructureFormula`, `countingFormulaTex`, `secondaryFormulaTex` con marcatori `QuantityId` (`a`, `rAtom`), `{,}` nei decimali TeX, pedici KaTeX ASCII-safe (`texSpeciesSub`), formule spezzate su due righe su wurtzite (`\begin{aligned}`) e blocchi `{...}` su `countingFormulaTex` per evitare rotture di riga.
- [strings.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/strings.ts): testi UI in italiano, note della dispensa §10 senza riferimenti a numeri di riga (`r.`), indici a pedice veri (nessun `_` né `**`), chiarimenti sulla base `⅔⅓½` rispetto all’errore `⅓⅓` delle slide e sulla scelta `a₁, a₂` a `120°`, guida con `idea`, `parameters`, `tryThis`.
- [SectionSlider.tsx](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/SectionSlider.tsx) e [useToolProgress.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/useToolProgress.ts): slider con `quantity` opzionale (`u` neutro, nessuno spazio prima di `°`) e hook RAF `0 → 1` rispettoso di `prefers-reduced-motion`.
- [StructuresSection.tsx](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/StructuresSection.tsx) e [crystal-structures.css](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/crystal-structures.css): `export function StructuresSection()` con Vista 1 (`'Costruisci la struttura'`) e Vista 2 (`'Che cosa resta uguale'`), controlli di reticolo/base/preset/toggle, pannello Formula Viva + valori + guida, nessun colore esadecimale/RGB/HSL grezzo.
- [model.test.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/model.test.ts): 13 test su stato di apertura, tabella §10, raggi ionici, wurtzite, Vista 2 Bravais/inversione, `SC + ¼¼¼`, poliedri convessi, separazione a coppie delle etichette 3D, compilazione KaTeX `strict`, igiene dei testi e store.

## 2. Cosa hai verificato davvero, con i comandi eseguiti e i risultati

### Verifiche eseguite direttamente dopo l’ultima modifica al codice
1. **Typecheck completo**:
   - Comando: `export PATH="$PWD/.tools/node/bin:$PATH" && npm run typecheck` (`tsc --noEmit -p tsconfig.node.json && tsc --noEmit -p tsconfig.web.json`)
   - Esito: `Command exited with code 0` (0 errori).
2. **Test unitari della sezione**:
   - Comando: `export PATH="$PWD/.tools/node/bin:$PATH" && node_modules/.bin/vitest run src/renderer/src/sections/crystal-structures/model.test.ts`
   - Esito: `Test Files  1 passed (1)`, `Tests  13 passed (13)` (`1786ms`). Copre:
     - apertura (`Si`, `a = 5,43 Å`, convenzionale, conteggio attivo);
     - coordinazioni `6 / 8 / 4 / 4 / 4` e conteggi `4+4, 1+1, 8, 4+4, 2+2`;
     - tutti i preset della tabella §10 e assenza di `a` inventato per `GaN`;
     - raggi ionici `NaCl` (`2,83` vs `a/2 = 2,82 Å`) e `CsCl` (`3,55` vs `√3a/2 = 3,56 Å`) senza `f`;
     - wurtzite ideale (`0,612a` con `u = 3/8`) e `GaN` (`u = 0,38`, `4 = 3 + 1` a `0,6096a` e `0,6194a`);
     - Vista 2 (`CsCl` uguali → `BCC`, `NaCl` uguali → `SC` di lato `a/2`; inversione diamante vs zincoblenda);
     - `SC + ¼¼¼` senza poliedri degeneri (`1` solo poliedro primitivo, dimero in coordinazione);
     - inviluppo convesso (`4`, `8`, `6`, `14` facce);
     - separazione 2D a coppie di tutte le etichette 3D (`a₁, a₂, a₃`, distanze di legame, frazioni `cnt:*`) su apertura `Si` (`490×380` e `660×500`), su tutti i 6 tipi a `660×500` (`si`, `zns`, `nacl`, `cscl`, `gan`, `hcp-ideal`), e su `si`, `zns`, `cscl`, `gan`, `hcp-ideal` completi + `nacl` legami/primitiva a `490×380`;
     - compilazione KaTeX con `strict: error` su tutte le formule vive e della guida, assenza di spazio prima di `°`, `**` e `r.`, e transizioni dello store.
3. **Assenza di colori raw nella sezione**:
   - Comando: `grep -rnE "#[0-9a-fA-F]{3,8}|(rgb|rgba|hsl|hsla)\(" src/renderer/src/sections/crystal-structures/ || echo "ZERO_RAW_COLORS"`
   - Esito: `ZERO_RAW_COLORS`.

### Verifiche globali e browser CDP riferite da `@ondata1-verifier` dopo la registrazione in `crystallography.ts` (`#88`)
- `npm run typecheck`: exit 0; `npm test`: exit 0 (`38 passed (38)`, `506 passed (506)`, `11.51s`); `npm run build`: exit 0 (`out/main/index.js 1.21 kB`, `out/preload/index.js 0.14 kB`, `out/renderer/` `334 modules transformed`, `906ms`).
- `grep -rnE '#[0-9a-fA-F]{3,8}\b|rgba?\s*\(|hsla?\s*\(' src/renderer/src/sections/{crystal-structures,crystal-miller,recip-brillouin}/` → `ZERO_RAW_COLORS_ALL_3`.
- Verifica browser headless Chrome CDP su Vite temp `5173` (poi fermato) su `c4` (18 stati) e viewport `1280×800`, `1100×800`, `800×700`:
  - `0` errori/warning JS o console (unico `>=400`: `404 /favicon.ico`), `0` `.katex-error`, `0` overflow KaTeX, `0` `_`/`**`/`r.`/spazio prima di `°`/`\htmlData` grezzo in pannelli e guida (`<details>` espanso);
  - Apertura `Diamante · Si`: `18 disegnati → 8 contati`, `8×⅛ + 6×½ + 4 = 8`, `f = 0,34 (π√3/16)`, `4 (poliedro: tetraedro)` a `2,35 Å`; `NaCl` (`8 (Na 4 + Cl 4)`, `6 ottaedro`, `2,83 Å` vs `a/2 = 2,82 Å`, niente `f`); `CsCl` (`2 (Cs 1 + Cl 1)`, `8 cubo`, `3,55 Å` vs `√3a/2 = 3,56 Å`); `ZnS` (`8 (Zn 4 + S 4)`, invert. `no`); `GaN` wurtzite (`u = 0,380` → `14 → 4`, `4 = 3 + 1`, `3 a 0,6096 a · 1 a 0,6194 a · c/a = 1,630`; `u = 3/8` → `0,612 a · c/a = 1,633`); `HCP` (`9 → 2`, `12 anticubottaedro`);
  - Vista 2: `CsCl` `0/8` vs uguali → `BCC` `8/8`; `NaCl` uguali → `SC a/2` `6/6`; inversione diamante (`sì`) vs zincoblenda (`no`); slider `u` neutro (`dataQ: null`);
  - Dimensioni `viewBodyH`: apertura `471,0` (`1280`/`1100`), `455,5` (`800`); `GaN` `446,5` / `417,2` / `455,5`; Vista 2 `495,3` (`1100`) / `455,5` (`800`); a `800×700` `.stage` `scrollH` `820`/`850`/`796` (atteso per compatto); PNG ispezionati senza sovrapposizioni né tagli della Formula Viva.

## 3. Cosa non hai potuto verificare

- Non ho avviato né ispezionato direttamente il browser headless né eseguito personalmente `npm test` globale / `npm run build` / il lancio dell’app Electron nativa: il server Vite `5173`, le schermate CDP WebGL e la build finale sono stati eseguiti e riportati da `@ondata1-verifier` (`#88`), e il processo Electron desktop nativo non è stato lanciato.
- Nel test geometrico di non-sovrapposizione a `490×380` (`800×700`), per `NaCl` (griglia `3×3×3 = 27` etichette `cnt:*`) la combinazione contemporanea di `showCounting: true` + `showCoordination: true` + `showPrimitiveCell: true` a `490×380` non è verificata priva di collisioni `cnt` vs `cnt` perché 27 box da ~`32×26 px` superano l’area compatta del cubo senza staccare le etichette dagli atomi (`r > 0,27a`); a `660×500` (`1280×800`) invece tutte le 27 etichette + legami + primitiva passano con 0 collisioni, e a `490×380` `NaCl` con `legami + primitiva` (`showCounting: false`) passa con 0 collisioni.

## 4. Problemi trovati in ordine di gravità

### Risolti dopo la prima verifica (`#83`) — nessun blocco residuo
1. **[Importante — risolto] Formula Viva troncata su Wurtzite e rottura `(2 + 2)` in `formulas.ts`** (`src/renderer/src/sections/crystal-structures/formulas.ts:50-71`):
   - *Cosa era sbagliato*: `mainStructureFormula` per `wurtzite` su una sola riga eccedeva la larghezza di `.formula-panel` su `GaN` a `1280×800` e `800×700`; in `countingFormulaTex` `(2 + 2)` poteva spezzarsi tra le parentesi su `800×700`.
   - *Fix*: `mainStructureFormula` per `wurtzite` e `wurtzite-same` spezzata su due righe con `\begin{aligned} ... \\[2pt] ... \end{aligned}`; in `countingFormulaTex` aggiunti i gruppi `{...}` attorno a `{(a + b)}` e `{(\text{primitiva: }...)}`. Verificato in `model.test.ts` (KaTeX `strict`) e nei PNG CDP (`#88`).
2. **[Importante — risolto] Sovrapposizione etichette `cnt:*` in Diamante e GaN (`model.ts`)** (`src/renderer/src/sections/crystal-structures/model.ts:145-149, 192-250, 975, 1064-1126`):
   - *Cosa era sbagliato*: con `VIEW_AZIMUTH` iniziale `{ sc: 0.48, fcc: 0.48, hex: 0.68 }` (`0.48` vicino ad `atan(0,5) ≈ 0,464`) e assenza di decluttering tra `cnt:*`, in Diamante `1` si sovrapponeva a `1/2` e `1/8`, in `GaN` `1/4` si sovrapponeva a `1`, e il secondo parallelepipedo `sub2` in apertura riduceva il raggio di framing su `Si`.
   - *Fix*: `VIEW_AZIMUTH` portato a `{ sc: 0.32, fcc: 1.32, hex: 0.80 }`, introdotto `placeCountingLabels` con micro-scostamenti minimi attorno all’atomo (dando priorità a `660×500` e `0` collisioni su entrambe le viste dove fisicamente possibile), `sub2` vincolato a `opts.showPrimitiveCell`, e aggiunto controllo a coppie completo in [model.test.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/model.test.ts#L292-L343). Verificato in `model.test.ts` e nei PNG CDP (`#88`).
3. **[Minore — risolto] Cifre ravvicinate su coordinata wurtzite in Vista 1** (`src/renderer/src/sections/crystal-structures/StructuresSection.tsx:541-543`):
   - *Cosa era sbagliato*: `${spB} 00${formatNumber(st.u, 3)}` rendeva `N 000,380` invece di `N 0 0 0,380`.
   - *Fix*: inseriti gli spazi `0 0 ${formatNumber(st.u, 3)}`.

## 5. Dubbi e domande per la regia

1. **Arrotondamento di `a/2` su `NaCl` con `a = 5,63 Å` (tab. §10) vs `5,64 Å` (es. §12)**:
   - Nella dispensa, la tabella §10 riporta `NaCl` con `a = 5,63 Å`, mentre l’esempio §12 usa `a = 5,64 Å` e confronta `r(Na⁺) + r(Cl⁻) ≃ 2,83 Å` con `a/2 = 2,82 Å`. Nel pannello formule (`formulas.ts:89-90`) e nella nota testuale manteniamo fedelmente `a = 5,63 Å` (es. §12: `5,64 Å`) e il confronto `2,83 Å ↔ a/2 = 2,82 Å` della dispensa; sull’etichetta 3D dinamica del legame (`formatBondDistLabel` in [model.ts](file:///Users/emanuelerinna/Desktop/App%20Stato%20Solido/src/renderer/src/sections/crystal-structures/model.ts#L817-L824)), `a = 5,63 Å` produce `5,63 / 2 = 2,815`, che in aritmetica binaria IEEE-754 con `toFixed(2)` (`formatNumber` in `ui/format.ts`) viene visualizzato come `2,81 Å`. Chiediamo conferma alla regia se lasciare `2,81 Å` sul legame dinamico da `a = 5,63 Å` (matematicamente fedele a `(5,63/2).toFixed(2)` con nota es. §12) oppure se arrotondare a 3 cifre significative / half-away-from-zero (`2,82 Å`) su quell’etichetta.
2. **Conteggio di `NaCl` (`27` etichette) a finestra stretta (`800×700`)**:
   - Se `800×700` viene considerato target secondario per viste con 27 etichette simultanee (`NaCl` + conteggio + legami + primitiva), la resa resta già pulita a `1280×800` e `1100×800`; in caso si volesse evitare qualsiasi sfioramento tra frazioni anche su `NaCl` a `800×700`, potrebbe convenire rendere `Point3D` con pill più compatti o nascondere i pesi duplicati degli atomi posteriori quando `cellAtoms.length > 20` (opzione da valutare a livello di UI condivisa `viz/`).

# Rapporto — Incarico Gemini 20, Passo 7: «Laue ed Ewald» (`20-7-ewald`)

## 1. Cosa hai fatto

Implementata da zero la sezione `src/renderer/src/sections/recip-ewald/` («Laue ed Ewald», dispensa «Struttura cristallina» §13, r. 2048–2309 e r. 2391–2448, esercizio E28 r. 3446–3450) secondo `incarichi/opus-26-laue-ewald.md`, `incarichi/opus-cristallo-regole-sezioni.md` e `incarichi/gemini-20-completamento-cristallo.md` (righe 9–10), esportando `EwaldSection` da `src/renderer/src/sections/recip-ewald/EwaldSection.tsx` (registrata in `src/renderer/src/sections/reciprocal.ts:11,20` da `@ondata2-verifier`), senza modificare `physics/`, `ui/`, `viz/`, `crystallography.ts` né il capitolo Fononi e senza introdurre colori esadecimali/RGB/HSL:

- **`manifest.ts` e `store.ts`**:
  - Definiti i 4 reticoli reciproci 2D (`square`, `rectangular` con `b = 0,60 a`, `hexagonal` 120°, `oblique` `(0,4; 0,9) a`), le sorgenti preset (`Cu Kα₁ · 1,5406 Å`, `Cu Kβ · 1,3922 Å`, `Mo Kα₁ · 0,7093 Å`, `λ > 2dₘₐₓ (8,5 Å)`), le 3 modalità (`mono`, `laue`, `powder`) e i casi notevoli `K/G` per la vista 2.
  - Stato di apertura: reticolo quadrato `a = 4,00 Å`, `Cu Kα₁` (`λ = 1,5406 Å`, raggio `2π/λ ≈ 2,60` unità reciproche come nella figura `ewald`), fascio incidente a `-58°` (orizzontale `0°` in `Polveri` come in `polveri_ewald`), angolo del cristallo `0,0°` con `0` riflessi attivi e attivazione pulita di `G = (1, 1)` su una piccola rotazione (`2,8°`).
  - Store Zustand (`useRecipEwaldStore`) con `pulse` limitato ad `a` (`['a']`) e `λ`/`λₘᵢₙ`/`λₘₐₓ` (`['lambda']`), nessun impulso dai cursori neutri (`angleDeg`, `kg`, `nAtoms`).
- **`model.ts` (`buildEwaldModel`, `layoutEwaldLabels2D`, `buildLatticeSumModel`)**:
  - Vista 1 appoggiata direttamente a `ewald2D`, `ewaldDefaultTolerance`, `laue2D`, `powderRings2D`, `reduceLattice2D` e `twoThetaFromD` di `src/renderer/src/physics/` (`k′ = k + G`, cerchio centrato in `-k`, disco limite `|G| ≤ 4π/λ`, verifica `λ > 2dₘₐₓ`, angolo esatto `crystalRotationForReflection` al clic su un punto `G` entro il cerchio limite, lunetta continua `buildLaueBandPolygon` tra `λₘᵢₙ` e `λₘₐₓ`, due fasci simmetrici `±2θ` per anello in `Polveri`).
  - Posizionatore anti-collisione puro `layoutEwaldLabels2D` (senza `vec.label` su `Vector2D`), verificato su `620×520`, `500×500` e `430×360` per `O`, `k`, `k'`, `G`, `2θ` e l'etichetta del cerchio di Ewald (`λ_{min}` in Laue).
  - Vista 2 appoggiata a `latticeSum1D`: calcolo della somma normalizzata `sin²(NKa/2)/(N² sin²(Ka/2))` (con interpolazione morbida fra `⌊N⌋` e `⌈N⌉` durante le transizioni) e dei singoli fasori complessi `e^{-inKa}`.
- **`EwaldView.tsx`, `LatticeSumView.tsx`, `EwaldSection.tsx`, `SectionSlider.tsx`, `recip-ewald.css`**:
  - Vista 1 («Costruzione di Ewald»): `LatticeView2D` con fascia di stato `.ew-chip`, tabella cliccabile dei riflessi/anelli attivi (`(hk)`/`{hk}`, `d`, `2θ` a due decimali, più `λ` in modalità Laue) e verifica in linea della condizione di Laue/Bragg.
  - Vista 2 («Somma reticolare»): pannello superiore `PlotCanvas` con catena di `N` atomi a passo `a`, onda reale `cos(Kx)`, barre `Re(e^{-inKa})` e poligono somma dei fasori `∑ e^{-inKa}` nel piano complesso; pannello inferiore `PlotCanvas` (`viz/plot.ts`) con la curva normalizzata, cursore interattivo cliccabile/trascinabile (con rilascio gestito anche su `window` `pointerup`/`pointercancel`), parentesi di larghezza `2/N` e etichetta `I_{max} = N²` che evitano il cursore.
  - `SectionSlider.tsx` locale con `quantity` facoltativa (neutro per `φ`, `K/G` e `N`), nessuno spazio prima di `°` e `keyStep` da tastiera per lo slider `λ`.
- **`formulas.ts`, `strings.ts` e `model.test.ts`**:
  - Formule vive con `\htmlData{q=…}` per `k`, `k′`, `Δk`, `G`, `λ`, `θ`/`2θ`, `d`, `a`, spezzate in `\begin{gathered}` su più righe così da restare dentro `277 px` a `800×700`.
  - Guida principale completa dei «perché» essenziali e «Dettagli formali» chiusi all'apertura con nota esplicita `k′ = k + G` (Laue/Ewald) vs `k′ = k − G` (Brillouin) e `k₀/k` vs `k/k′`, nessun rifiuto/superiorità impropria di Laue su Bragg, nessun riferimento a righe o sigle `E28` a schermo, pedici veri, `{,}` nel TeX, `0` spazio prima di `°`, due decimali su `θ` e `2θ`.
  - `10` test unitari in `model.test.ts`.

---

## 2. Cosa hai verificato davvero, con i comandi eseguiti e i risultati

### Verifiche eseguite direttamente dopo l'ultima modifica al codice e dopo la registrazione in `reciprocal.ts`

1. **Perimetro dei file e assenza di colori raw**:
   - `ls -la src/renderer/src/sections/recip-ewald/`: presenti esattamente gli 11 file della sezione (`EwaldSection.tsx`, `EwaldView.tsx`, `LatticeSumView.tsx`, `SectionSlider.tsx`, `formulas.ts`, `manifest.ts`, `model.test.ts`, `model.ts`, `recip-ewald.css`, `store.ts`, `strings.ts`), più questo rapporto `reviews/gemini/20-7-ewald.md`.
   - `grep -rnE '#[0-9a-fA-F]{3,8}\b|rgba?\s*\(|hsla?\s*\(' src/renderer/src/sections/recip-ewald/`: **`0` match** (`exit 1`).
2. **Typecheck e test unitari della sezione**:
   - `export PATH="$PWD/.tools/node/bin:$PATH" && npm run typecheck`: **exit 0** (`tsc --noEmit -p tsconfig.node.json && tsc --noEmit -p tsconfig.web.json`).
   - `node_modules/.bin/vitest run src/renderer/src/sections/recip-ewald/model.test.ts`: **`10/10` test passati** (`506ms` sui test, `987ms` totali):
     - apertura `a = 4,00 Å`, `Cu Kα₁` (`1,5406 Å`), `k/b ≈ 2,596`, `0` riflessi a `0,0°`, attivazione del solo `(1, 1)` a `2,8°` con `d = 2,828 Å` e `2θ = 31,61°` identico a Bragg;
     - coincidenza esatta di `2θ` con Bragg (`twoThetaFromD`) su tutti e 4 i reticoli;
     - `λ > 2dₘₐₓ` → `0` riflessi in `Monocromatico`, `Laue policromatico` e `Polveri`;
     - `Mo Kα₁` (`0,7093 Å`) con più del triplo di anelli rispetto a `Cu Kα₁`;
     - condizione di Laue `2k·G + G² = 0` e fasci simmetrici a `±2θ` in `Polveri`;
     - E28 (`N = 10`): `100` (`K/G = 1,00`), `40,86 ≈ 41` (`1,05`), `0` (`1,10`), cancellazione (`1,25`), `2°` ordine (`2,00`);
     - zero collisioni e contenimento nei margini di `layoutEwaldLabels2D` su `4` reticoli × `3` `a` × `3` modalità × `3` `λ` × orientazioni su tutti e `3` i viewport;
     - neutralità dei cursori nello store, `formatSliderUnit` senza spazio prima di `°`, rendering KaTeX `strict` (`0` errori) e controllo assenza residui (`\htmlData`, `_`, `**`, `r.`, `E28`, `\s°`) fuori da `$…$`.
3. **Porta `5173` libera**:
   - `lsof -nP -iTCP:5173 -sTCP:LISTEN`: nessun processo in ascolto (`PORT_5173_FREE`).

### Verifiche eseguite da `@ondata2-verifier` sul codice attuale registrato (`#107`)

- **Suite completa e build di produzione**:
  - `npm test` (`vitest run`): **`40/40` file, `531/531` test passati** (`12.27s`), inclusi `recip-ewald/model.test.ts` (`10/10`, `1211ms`) e `physics/diffraction.test.ts` (`46/46`, `1163ms`).
  - `npm run build` (`npm run typecheck && electron-vite build`): **exit 0** (`355 modules transformed`, `✓ built in 1.04s`).
- **Verifica browser headless Chrome CDP (`1280×800`, `1100×800`, `800×700`) su server temporaneo Vite (poi chiuso)**:
  - `0` errori console/JS/rete, `0` `.katex-error`, `katexOverflows: []`, `badHits: []`, `hasNaN: false`, `docScrollH === innerH` (`800/800`, `700/700`), `docScrollW === innerW`, `stageScrollH === stageClientH` (`800/800`, `700/700`), `<select>` `scrollW === clientW`, nessuna collisione nelle schermate PNG ispezionate.
  - Altezze `viewBodyH`: Vista 1 `640,2 px` (`1280×800`), `558,2 px` (`1100×800`), `433,7 px` (`800×700`); Vista 2 `654,5 px` (`1280×800`), `594,2 px` (`1100×800`), `469,7 px` (`800×700`), tutte `>> 240 px` a `1100×800`.
  - Hover live (`Input.dispatchMouseEvent`): cursore `a` illumina `7` nodi `.formula-panel .is-on`; cursore neutro `Angolo del cristallo` (`dataQ: null`) `0` nodi; `K/G` e `N` hanno `dataQ: null`.
  - Numeri verificati nel DOM: `a = 4,00 Å` + `Cu Kα₁` (`1,5406 Å`) a `φ = 0°` → `0` riflessi; `φ = 2,8°` → `(1, 1)` (`d = 2,828 Å`, `2θ = 31,61°`, `θ = 15,80°`, `2k·G + G² = 0,00`); `Mo Kα₁` (`0,7093 Å`, `|k| = 8,858 Å⁻¹`, `|G| ≤ 17,717 Å⁻¹`); `λ = 8,5000 Å` (`λ > 2dₘₐₓ = 8,00 Å`) → `0` riflessi; `Laue policromatico` (`24` riflessi, `(1, 1)` a `λ = 1,540 Å`, `2θ = 31,60°`); `Polveri` (`14` anelli, `{-1, 0}` con `d = 4,000 Å` e fasci a `±22,21°`); Vista 2 `N = 10` → `I = 100,00` (`K/G = 1,00`), `40,86` (`1,05`), `0,00` (`1,10`), `2,00` (`1,25`); nota `k′ = k + G` vs Brillouin `k′ = k − G` verificata nei `<details>`.

---

## 3. Cosa non hai potuto verificare

- Avvio della finestra desktop nativa **Electron** (sono stati verificati `npm run build` completo di main/preload/renderer e la versione web del renderer in Chrome headless su Vite `5173`).
- Fotogrammi intermedi delle transizioni `FOLLOW`/`GLIDE` su canvas durante il moto in tempo reale (verificati nei test e in CDP gli stati stazionari e le curve interpolate nei singoli passaggi).
- Ispezione visiva diretta delle PNG scattate in CDP (le PNG sono state ispezionate direttamente da `@ondata2-verifier`, che ha riportato esito `#107` 100% PASS dopo le 4 correzioni da `#101`).

---

## 4. Problemi trovati in ordine di gravità

Dopo le correzioni successive alla prima verifica CDP (`#101`) non restano problemi **bloccanti**, **importanti** o **minori** aperti in `src/renderer/src/sections/recip-ewald/`. Problemi individuati durante lo sviluppo e la verifica CDP e già risolti:

### Importanti (risolti)
1. **Overflow KaTeX in Formula Viva a `1100×800` e `800×700` (`formulas.ts:28, 42`, rilevato in `#101`)**: `FORMULA_EWALD` (`346 px > 319 / 277 px`) e `FORMULA_SUM` (`298 px > 277 px` a `800×700`) tagliavano il bordo destro del pannello. Risolto spezzando `FORMULA_EWALD` su 3 righe e `FORMULA_SUM` su 2 righe dentro `\begin{gathered}` (`katexOverflows: []` in `#107`).

### Minori (risolti)
2. **Collisione dell’etichetta `2θ` con `vec-kPrime` in `Polveri` con `Mo Kα₁` (`model.ts:584-620, 782-805`)**: individuata dal test esaustivo di collisione a `430×360` con `2θ ≈ 10°` (i due vettori `k` e `k′` distano pochi pixel); risolto portando a `50000` la penalità di sovrapposizione tra etichette e aggiungendo candidati dietro il vertice `C` e con scostamenti perpendicolari più ampi.
3. **Mancanza di `$…$` attorno a `${d} \ge ${lam}/2` (`strings.ts:156`)**: individuata in revisione prima del completamento iniziale e corretta subito in `$${d} \ge ${lam}/2$`, aggiungendo in `model.test.ts` il controllo automatico di parità `$` e assenza di `\htmlData` nei segmenti pari.
4. **Pedice canvas `λₘᵢₙ` spaziato in `Laue`, tendina `Sorgente` troncata ed etichetta `2/N` attraversata dal cursore (`model.ts:840`, `manifest.ts:50,53`, `LatticeSumView.tsx:278-328`, rilevati in `#101`)**: risolti passando `'λ_{min}'` a `drawLabel` e `'I_{max}'` a `drawMathText`, accorciando le voci della tendina in `'Cu Kα₁ · 1,5406 Å'` e `'λ > 2dₘₐₓ (8,5 Å)'`, ed escludendo la fascia attorno a `xc` nel posizionamento di `2/N` e `I_{max}`.
5. **Mancato rilascio del trascinamento sul grafico Vista 2 se `pointerup` avviene dentro il canvas (`LatticeSumView.tsx:68-78`)**: `PlotCanvas` espone `onPointerDown`/`onPointerMove`/`onPointerLeave` ma non `onPointerUp`; aggiunto listener su `window` (`pointerup`/`pointercancel`) per azzerare sempre `draggingRef`.

---

## 5. Dubbi e domande per la regia

- Nessun blocco o dubbio aperto sul Passo 7 (`recip-ewald`). A titolo puramente informativo per i ritocchi comuni (Passo 10): `PlotCanvas` (`src/renderer/src/viz/PlotCanvas.tsx`) non espone `onPointerUp`, costringendo le sezioni con trascinamento su grafico (`LatticeSumView.tsx`) ad agganciare un listener su `window`; potrebbe essere utile aggiungerlo in un eventuale aggiornamento futuro di `viz/`.

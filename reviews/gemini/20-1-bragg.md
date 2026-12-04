# Rapporto — Incarico Gemini 20, Passo 1: «Raggi X e legge di Bragg» (`20-1-bragg`)

## 1. Cosa hai fatto

Completato l'intervento di correzione sulla sezione `src/renderer/src/sections/recip-bragg/` (R1, Appendice A di `incarichi/gemini-20-completamento-cristallo.md` punti 1–29 e regole comuni), riprendendo e portando a termine il refactor lasciato a metà da Opus nei file già committati:

- **`recip-bragg.css`**:
  - Completato il refactor di impaginazione per `.bragg-planes-body` (colonna flex assoluta dentro `.view-body`), `.bragg-orders` (barra in flusso sopra il canvas, senza `position: absolute` sovrapposto ai raggi) e `.bragg-planes-canvas` / `.bragg-planes-canvas > canvas` (evita il collasso a `300×150` px).
  - Aggiunta `.bragg-param-neutral` (`--q: var(--text-soft)`) così il cursore neutro della tensione $V$ è visibile senza colore di grandezza (punto 1).
  - Aggiunti `.bragg-stepper` / `.bragg-stepper.is-on` (bordo e tinta su `--q` quando `SG` è attivo) e `min-width: 2.4ch` su `.bragg-stepper .stepper output` per evitare scatti tra 9 e 10 (punti 23, 25).
  - Aggiunti gli stili per la tabella compatta degli ordini (`.bragg-orders-block`, `.bragg-orders-title`, `.bragg-orders-table`, `tr.is-lit`, `.bragg-missing-row`, `.bragg-block`) e rimossa la classe morta `.bragg-order-row` (punto 9).
  - Aggiunta la regola `@media (max-width: 899px)` su `.stage:has(.bragg-scene) .preset` (`flex: 1 1 260px` e `max-width: none` sul `select`) per impedire il taglio delle tendine a `800×700` (punto 8).
- **`BraggSection.tsx` & `formulas.ts`**:
  - In `formulas.ts` (`membersTex`), normalizzate tutte le virgole decimali passate in TeX da `,` a `{,}` (`texDecimal`).
  - In `BraggSection.tsx`: rimosso il campo inutilizzato `z` da `tubeTarget`, aggiunto `onFocus`/`onBlur` sullo stepper $N_p$ per coerenza con l'evidenziazione da tastiera, e sostituito `key={tex}` con `key={i}` sui due membri dinamici in `.bragg-members` per non smontare la formula durante le animazioni.
- **`manifest.ts`, `strings.ts` & `model.test.ts`**:
  - Accorciate e rifinite le etichette di `LAMBDA_PRESETS` in `manifest.ts` (`Cu Kα · 1,54 Å`, `Cu Kα₁ · 1,5406 Å`, `Cu Kβ · 1,3922 Å`, `Mo Kα₁ · 0,7093 Å`) con pedici veri `₁` e senza `, arrot.` (punti 8, 21).
  - Sostituito `E_Kα` con `E(Kα)` nel tooltip `zTitle` (`strings.ts:41`) e formattato `$K_\beta$` nella nota `.foot` (`strings.ts:175`) (punto 21, regola «mai `_`»).
  - Aggiunti in `model.test.ts` due test unitari per `membersTex` (virgola TeX `{,}` e assenza di `(n = 1)` quando $\lambda > 2d$).
- **`BraggPlanesView.tsx`** (a cura dell'autore della vista):
  - Regolato `yC` al 35–41 % di `hTop` lasciando margine sotto per `E` (`maxDPx` con margine 22 px) e ridotta `stripH` minima a `58 px` alle altezze basse per dare spazio ai raggi sopra `C` a $\theta \ge 50^\circ$ (punti 2, 7).
  - Aggiunto controllo di compattezza anche su $d\cos\theta$ (`cdPx < 16`) per nascondere `D`/`F` ad alti angoli, spostata l'etichetta $\theta$ sopra il raggio `A` per $\theta < 30^\circ$, e introdotto `pickRayLabel` + `boxHitsSegment`/`boxHitsArc` per evitare sovrapposizioni di `A` e `B` con raggi, archi e bordi a qualsiasi $(d, \theta)$ (punto 2).
  - Rifinita la fascia inferiore (`rulerW` fino al 37 % / 250 px, `legendW` misurata su `A`, `B`, `A + B`, intestazione `onde in uscita` adattiva a `800×700`) (punto 10).
- **`ScanView.tsx` & `TubeView.tsx`** (a cura dell'autore dei grafici):
  - In `ScanView.tsx`: posizionamento di `n = 0` dentro il riquadro sia per $N_p = 2\text{–}4$ sia per $N_p$ grandi; scala adattiva e anti-collisione per le etichette dei picchi e per `piani indipendenti` con `boxesOverlap`; margine superiore `t: 34` e `yLabel` a `f.y0 - 22` per separarla dalla targhetta $2\theta$ a $2\theta \approx 2^\circ$; `Y_MAX` a `1,20 × N_p,max²`; interpolazione di `markerY` tra `lo` e `hi` con `latticeSum1D`; etichetta `oltre l’ultimo ordine` (`s.scan.beyond`) sulla coda sfumata (punti 4, 11, 29).
  - In `TubeView.tsx`: `Y_MAX` portato a `1,38 × tubeAxisMax()`, rimozione del limite inferiore che schiacciava `K_{α1,2}` sulla punta a `Cu 50 kV`, raggruppamento e posizionamento anti-collisione per $\lambda_{\min}$, `K_{α1,2}`/`K_β`, messaggio sotto soglia e `Moseley Z = …`; al clic su una riga entro 10 px vince la riga più intensa (`K_α1` su `K_α2`) raggruppando solo il doppietto non risolto (`< 6 px`); il passaggio su `V` evidenzia solo $\lambda_{\min}$ (punti 1, 5, 6, 11, 21).

---

## 2. Cosa hai verificato davvero

### Controlli statici, test automatici e build (eseguiti dopo l'ultima modifica al codice)

1. Controllo file modificati e colori grezzi:
   ```bash
   git diff --stat -- src/renderer/src/sections/recip-bragg/
   ```
   - Risultato: modificati esclusivamente 9 file in `src/renderer/src/sections/recip-bragg/` (`BraggPlanesView.tsx`, `BraggSection.tsx`, `ScanView.tsx`, `TubeView.tsx`, `formulas.ts`, `manifest.ts`, `model.test.ts`, `recip-bragg.css`, `strings.ts`); nessun file in `physics/`, `ui/`, `viz/`, `reciprocal.ts` o capitolo Fononi toccato. Zero colori esadecimali/RGB nella cartella (verificato dal verificatore `@bragg-verifier`).
2. Typecheck, suite di test completa e build di produzione:
   ```bash
   export PATH="$PWD/.tools/node/bin:$PATH" && npm run typecheck && npm test && npm run build
   ```
   - `npm run typecheck` (`tsc --noEmit -p tsconfig.node.json && tsc --noEmit -p tsconfig.web.json`): **uscita 0**, 0 errori.
   - `npm test` (`vitest run`): **uscita 0**, **`36` file di test passati su `36`**, **`452` test passati su `452`** (durata `12.77s`), inclusi tutti i `12` test di `src/renderer/src/sections/recip-bragg/model.test.ts`.
   - `npm run build` (`npm run typecheck && electron-vite build`): **uscita 0**, completato (`out/main/index.js` `1.21 kB` in `35ms`, `out/preload/index.js` `0.14 kB` in `22ms`, `out/renderer/` con `313` moduli trasformati, `✓ built in 919ms`).

### Verifica nel browser e misure dal DOM (eseguita da `@bragg-verifier` dopo la correzione finale di `TubeView.tsx`)

Verifica eseguita con `Google Chrome 158.0.8127.107` headless via CDP sul renderer Vite (`http://localhost:5173/`):

- **Console e KaTeX**: `0` `.katex-error`, `0` errori JavaScript non gestiti (`pageErrors`), `0` errori applicativi in console (solo il `404` standard su `/favicon.ico`).
- **Misure alle tre dimensioni**:
  - **`1280×800`**: pagina `1280×800` (`scrollH: 800`), `.stage` `scrollH: 800 / clientH: 800` (nessuno scorrimento). Scansione: Vista 1 `343,95 px` (canvas `660×288,95`), Vista 2 `270,27 px` (canvas `660×243,27`). Tubo: Vista 1 `319,39 px` (`660×264,39`), Vista 2 `294,83 px` (`660×267,83`).
  - **`1100×800`**: pagina `1100×800` (`scrollH: 800`), `.stage` `scrollH: 800 / clientH: 800` (nessuno scorrimento). Scansione: Vista 1 `343,95 px` (`540×288,95`), Vista 2 `270,27 px` (`540×243,27`). Tubo: Vista 1 `298,70 px`, Vista 2 `275,73 px` (tutte le viste $\ge 240$ px).
  - **`800×700`**: pagina `800×700` (`scrollH: 700`), `.stage` `scrollH: 732 / clientH: 700` in Scansione (`730 / 700` in Tubo: scorre solo la colonna centrale). Scansione: Vista 1 `268,80 px` (`490×213,80`), Vista 2 `211,20 px` (`490×184,20`). Tubo: Vista 1 `249,59 px`, Vista 2 `230,41 px`. Tendine `Famiglia` (`scrollW: 394, clientW: 394`) e `Sorgente` (`scrollW: 389, clientW: 389`) impilate senza troncamenti.
  - Larghezza di `output` dello stepper $N_p$: stabile a `19,64 px` sia a $N_p = 9$ sia a $N_p = 10$.
- **Casi numerici e fisici dell'Appendice A controllati a schermo (0 sovrapposizioni)**:
  - **NaCl (200)** ($d = 2{,}82\text{ Å}$, $\lambda = 1{,}54\text{ Å}$): apertura $\theta = 9{,}00^\circ$, formula viva con `{,}` (`2dsinθ = 0,8823 Å`, `λ = 1,5400 Å (n = 1)`), ordini `1` ($15{,}85^\circ / 31{,}69^\circ / (200)$), `2` ($33{,}10^\circ / 66{,}20^\circ / (400)$ con piani tratteggiati a $d/2$), `3` ($55{,}00^\circ / 110{,}00^\circ / (600)$ con piani tratteggiati a $d/3$, raggi liberi dai bottoni `Ordini`), `n = 4: sinθ = 1,092 > 1`.
  - **$d = 1{,}00\text{ Å}$ ($\theta = 9^\circ, 55^\circ, 80^\circ$ a `1280×800` e $55^\circ$ a `800×700`) e $d = 2{,}00\text{ Å}$ ($\theta = 9^\circ, 55^\circ$)**: barra `1 Å`, lettere secondarie `D`/`F` nascoste sotto soglia, `DE + EF = 2d sinθ` nel righello in basso, `A`/`B` separate a $80^\circ$, legenda `A, B, A + B` in `onde in uscita` leggibile; con $d = 1{,}00\text{ Å}, \lambda = 2{,}1000\text{ Å}$ ($\lambda > 2d$) compare `nessuno: λ > 2d` e `λ = 2,1000 Å > 2d = 2,0000 Å` senza `(n = 1)`.
  - **Scansione $\theta:2\theta$**: $N_p = 2$ (`n = 0` dentro il riquadro, lontano dal tick `0°`), $N_p = 9$, $N_p = 12$ (picchi dentro l'asse $y$), $\theta = 1{,}00^\circ / 2\theta = 2{,}00^\circ$ (targhetta separata da `I / I_{piano}`), `Mo Kα₁ · 0,7093 Å` (7 ordini `n = 1..7`, righe `(10 0 0)`/`(12 0 0)`/`(14 0 0)` su riga singola `h = 21,19 px`, famiglia `nacl200` conservata, coda sfumata verso `180°` con `oltre l’ultimo ordine`).
  - **Tubo a raggi X**: slider $V$ neutro (`--q: #c5c7cb`), hover su $V$ accende solo $\lambda_{\min}$ (`activeSliders: []`), clic su $K_\alpha$ seleziona `1,5406` (`Cu Kα₁`), Cu e Mo a `5 kV` ($\lambda_{\min} = 2{,}480\text{ Å}$ non tagliata), `8,5 kV` ($\lambda_{\min} = 1{,}459\text{ Å}$ separata da `Moseley Z = 29`; Cu `8,5 kV: niente righe (serve eV > 8,98 keV)`, Mo `8,5 kV: niente righe (serve eV > 19,61 keV)` + `soglia K del Mo non data dalla dispensa`), `25 kV` (`0,496 Å`), `50 kV` (`0,248 Å`, picco dentro l'asse $y$, etichette $K_{\alpha1,2}$ e $K_\beta$ staccate sopra le punte vere a `1280×800`, `1100×800` e `800×700`); Moseley `Z = 29` (`8,00 keV, 1,550 Å`) e `Z = 42` (`17,15 keV, 0,723 Å`).
  - **Hover della formula viva**: `hkl` (`d` e $d_{nh\,nk\,nl}$) accende fascia viola tra i piani e slider $d$; `braggAngle` accende spicchi $\theta$/$2\theta$ e slider $\theta$; `lambda` accende slider $\lambda$; `SG` accende `.bragg-stepper.is-on`.

---

## 3. Cosa non hai potuto verificare

- Avvio nella finestra desktop di **Electron**: in questo ambiente sandbox `electron-vite dev --rendererOnly` fallisce all'avvio sulla cache GPU (`~/Library/Application Support/stato-solido/GPUPersistentCache`), pertanto la verifica visiva è stata svolta sul server Vite del renderer (`http://localhost:5173/`).
- Esecuzione interattiva tramite il subagent `browser` di Antigravity (`invoke_subagent` non disponibile ai worker dello swarm): il controllo completo nel browser è stato eseguito da `@bragg-verifier` tramite `Google Chrome 158.0.8127.107` headless via CDP.

---

## 4. Problemi trovati in ordine di gravità

Dopo l'ultima verifica di `@bragg-verifier` e le prove di build/test non restano problemi **bloccanti**, **importanti** o **minori** aperti nella sezione `recip-bragg`. Di seguito i problemi individuati nella situazione iniziale (commit `65eb453`) e risolti in questo passo:

### Bloccanti (risolti)
1. **Refactor CSS incompleto in `recip-bragg.css` rispetto a `BraggSection.tsx` e `SectionSlider.tsx`**:
   - `BraggSection.tsx:164,183` emetteva `.bragg-planes-body` e `.bragg-planes-canvas`, ma `recip-bragg.css` non aveva tali regole (e `ui/ui.css:367` dimensiona solo `.view-body > canvas`), facendo collassare il canvas dei piani a `300×150` px; inoltre mancava `.bragg-param-neutral` (`SectionSlider.tsx:50`), lasciando `--q` indefinita su slider $V$. **Risolto** in `recip-bragg.css` e verificato su tutte e tre le larghezze.
2. **Sovrapposizione etichette con $d$ piccolo e $\theta$ alti in `BraggPlanesView.tsx`**:
   - Agli estremi $\theta \ge 75^\circ$ (es. `80°–89°`) con $d = 1\text{–}2\text{ Å}$, `startA`/`startB` e `D`/`F` potevano collidere. **Risolto** con `compact` esteso a `cdPx < 16` e `pickRayLabel` / `boxHitsSegment` / `boxHitsArc` in `BraggPlanesView.tsx`.

### Importanti (risolti)
3. **Etichette in `ScanView.tsx` (punti 4a–4c, 11, 29)**:
   - A $N_p = 2$ `n = 0` finiva sul tick `0°` sotto `f.y1`; le etichette spostate dei picchi potevano uscire da `[f.x0, f.x1]` o collidere con ordini vicini (Mo); la targhetta $2\theta$ poteva avvicinarsi a `I / I_{piano}` a $2\theta \approx 2^\circ$; il marker sulla curva usava `st.planes` non interpolato mentre la curva era interpolata. **Risolto** in `ScanView.tsx`.
4. **Etichette e headroom in `TubeView.tsx` (punto 5)**:
   - `Math.max(f.y0 + 26, frameY(f, g.tip) - 5)` spingeva `K_{α1,2}` verso la punta a `Cu 50 kV` (e i primi test visivi a `800×700` hanno rilevato il pedice ancora vicino all'apice prima del secondo ritocco). **Risolto** portando `Y_MAX` a `1,38 × tubeAxisMax()` e alzando `placeLabel` a `Math.max(f.y0 + 13, pyTip - 10)` (`maxY: pyTip - 6`) in `TubeView.tsx:21,144-145`.
5. **Tendina «Sorgente» tagliata a `800×700` e tabella ordini senza CSS (punti 8, 9)**:
   - `'Cu Kα · 1,54 Å, arrot.'` in `manifest.ts:59` e due `.preset` affiancate a `490 px` di stage troncavano il `select`; `recip-bragg.css` mancava delle regole di `.bragg-orders-block` / `.bragg-orders-table` (e conservava la morta `.bragg-order-row`). **Risolto** in `manifest.ts` e `recip-bragg.css`.

### Minori (risolti)
6. **Virgole TeX in `membersTex` (`BraggSection.tsx:219-224` / `formulas.ts:31-34`)**:
   - `formatNumber(..., 4)` passava `,` nuda a KaTeX invece di `{,}`, e `key={tex}` rimontava i membri durante l'animazione. **Risolto** con `texDecimal` in `formulas.ts` e `key={i}` in `BraggSection.tsx`.
7. **Pedici e stato visivo dello stepper (`strings.ts:41,175`, `recip-bragg.css`, `BraggSection.tsx:45`)**:
   - `zTitle` conteneva `E_Kα`, `foot` usava `Kβ` testuale, mancavano `.bragg-stepper.is-on` e la larghezza fissa `min-width: 2.4ch` su `.bragg-stepper .stepper output`, e `tubeTarget` conteneva un `z` inutilizzato. **Risolto** in `strings.ts`, `recip-bragg.css` e `BraggSection.tsx`.

---

## 5. Dubbi e domande per la regia

- Nessun dubbio bloccante aperto sul Passo 1 (`recip-bragg` è pronto per il proseguimento con il Passo 2).
- Nota organizzativa per il Passo 10 (ritocchi ai file comuni): `SectionSlider.tsx` duplica `ParamSlider` di `src/renderer/src/ui/controls.tsx` solo per supportare `quantity` facoltativa (cursore neutro `V`) e l'assenza di spazio prima di `°`; in Passo 10 si potrà valutare se portare queste due opzioni direttamente in `ParamSlider`.

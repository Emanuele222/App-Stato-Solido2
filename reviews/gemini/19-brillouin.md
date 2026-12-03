# Rapporto incarico Gemini 19 — Sezione «Zone di Brillouin» (`recip-brillouin`)

## 1. Cosa hai fatto
Ho implementato la sezione `recip-brillouin` («Zone di Brillouin», dispensa `materiale/struttura-cristallina/dispensa.tex` §13 r. 2310–2390, §5 r. 392–431, esercizio E33 r. 3497–3503) in `src/renderer/src/sections/recip-brillouin/` e l'ho registrata in `src/renderer/src/sections/reciprocal.ts` (solo le due righe di import e registrazione di `BrillouinSection`):

- `manifest.ts`: preset 2D (`square`, `rectangular` con `b = 0,60 a`, `hexagonal` con `φ = 120°`, `oblique` con `a₂ = (0,4; 0,9) a`), parametri `a` (`2,00–5,00 Å`, apertura `3,00 Å`), `shells` (`1–4`, apertura `3`), `k` iniziale nella 2ª zona del quadrato (`(1,28; 0,30) π/a`), reticoli 3D (`fcc`, `bcc`, `sc`).
- `model.ts`: costruzione del modello 2D (`buildBrillouin2DModel` con `reciprocalLattice2D`, `brillouinZones2D`, `braggLines2D` filtrate alle rette che delimitano le zone `1…n`), ripiegamento animabile (`buildFoldedZone2D`, `interpolatedFoldPolygon`), aggancio magnetico ai piani di Bragg (`snapKToBraggLines`) e analisi di `k` (`analyzeK2D` con indice di zona, `foldToFirstZone2D`, verifica $\mathbf{k}\cdot(\frac12\mathbf{G}) = (\frac12G)^2$ e onda diffratta $\mathbf{k}' = \mathbf{k} - \mathbf{G}$), e costruzione 3D (`buildBrillouin3DModel` con `firstBrillouinZone3D`, punti notevoli `fccBrillouinPoints`, `bccBrillouinPoints`, `scBrillouinPoints` e cammino $L\text{–}\Gamma\text{–}X\text{–}W\text{–}K\text{–}\Gamma$ da `fccBrillouinPath`).
- `model.test.ts`: 7 test unitari (apertura, E33 su quadrato e conteggio rette di Bragg per guscio, aree uguali a $(2\pi)^2/\Omega_2$ e ripiegamento esatto delle zone 2, 3, 4 per tutti e 4 i reticoli 2D agli estremi di `a`, aggancio a un piano di Bragg con $|\mathbf{k}'| = |\mathbf{k}|$, poliedri 3D FCC 14 facce / $4(2\pi/a)^3$, BCC 12 facce / $2(2\pi/a)^3$, SC 6 facce / $(2\pi/a)^3$).
- `formulas.ts`: formule vive KaTeX con `\htmlData{q=k}{…}` e `\htmlData{q=a}{…}` per $\mathbf{k}\cdot(\frac12\mathbf{G}) = (\frac12 G)^2$, $\mathbf{k}' = \mathbf{k} - \mathbf{G}$ e aree/volumi.
- `store.ts`: stato Zustand con transizioni `FOLLOW` / `GLIDE` (`useTweened`), gestione del ripiegamento e dello snap su piani di Bragg.
- `Brillouin2DView.tsx`: vista 2D su `LatticeView2D` con zone `1…n` colorate solo con `DERIVED_TONES.reciprocal` e toni neutri `SPECIES`/`TOKENS`, numeri di zona sui frammenti, piani di Bragg tratteggiati (continui e spessi quando toccati da $\mathbf{k}$), vettori $\mathbf{k}$ (`k`), $\mathbf{G}$ (`reciprocal`) e $\mathbf{k}' = \mathbf{k} - \mathbf{G}$ (`kPrime`), e animazione interpolata «Ripiega».
- `Brillouin3DView.tsx`: vista 3D su `CrystalViewer3D` per FCC (ottaedro troncato, esagoni blu `reciprocal` e quadrati neutri `SPECIES.same`, punti `L, Γ, X, W, K` e cammino $L\text{–}\Gamma\text{–}X\text{–}W\text{–}K\text{–}\Gamma$), BCC (dodecaedro rombico, `Γ, H, N, P`) e SC (cubo, `Γ, X, M, R`).
- `BrillouinSection.tsx` e `recip-brillouin.css`: `SectionLayout` a vista singola per volta, chip indice/diffrazione e barra aree in sovrimpressione, valori vivi senza troncamenti e `GuidePanel` con collegamenti a «Reticolo vuoto e schemi di zona», «Bande dei materiali veri» e «Celle: primitiva, convenzionale, Wigner–Seitz», più dichiarazione esplicita della convenzione $\mathbf{k}' = \mathbf{k} - \mathbf{G}$ rispetto a «Laue ed Ewald» ($\mathbf{k}' = \mathbf{k} + \mathbf{G}$).
- `strings.ts`: tutte le stringhe italiane della sezione, senza asterischi Markdown.

## 2. Cosa hai verificato davvero, con i comandi eseguiti e i risultati

### Verifiche automatiche (dopo l'ultima modifica)
Comando eseguito:
```bash
export PATH="$PWD/.tools/node/bin:$PATH" && npm run typecheck && npm test && npm run build && git status --short
```
Risultati osservati:
- `npm run typecheck`: `tsc --noEmit -p tsconfig.node.json && tsc --noEmit -p tsconfig.web.json` — uscita `0`, nessun errore.
- `npm test`: `36` file di test passati su `36`, `450` test passati su `450` (inclusi i `7` test di `src/renderer/src/sections/recip-brillouin/model.test.ts`), durata `13,48 s`.
- `npm run build`: `electron-vite build` completato con uscita `0` (`✓ built in 1.11s`).
- `git status --short`: `M src/renderer/src/sections/reciprocal.ts` e `?? src/renderer/src/sections/recip-brillouin/`.

### Numeri controllati a schermo (browser su `http://localhost:5173/`, `a = 3,00 Å`)
Poiché nessun processo era in ascolto sulla porta `5173` all'avvio della verifica (`lsof -i :5173` senza server attivo; primo tentativo browser `ERR_CONNECTION_REFUSED`), ho avviato temporaneamente il solo server Vite del renderer (`node_modules/.bin/vite src/renderer --port 5173`), ho verificato la sezione nel browser e ho chiuso il processo prima di terminare.

- **Apertura (Quadrato, `a = 3,00 Å`, `3` gusci):**
  - `.bz-chip`: `k nella 2ª zona`
  - `.bz-areas`: `Aree: 1ª 4,386  2ª 4,386  3ª 4,386  = (2π)²/Ω₂ = 4,386 Å⁻²`
  - Pannello destro (E33): `(2π/a)² = 4,386 Å⁻²`, `aree calcolate: 1ª = 4,386 · 2ª = 4,386 · 3ª = 4,386 Å⁻²`, `E33: 1ª |kₓ|, |kᵧ| < 1,047, 2ª |kₓ| + |kᵧ| < 2,094 Å⁻¹` (valori esatti $\pi/3 = 1,0472\text{ Å}^{-1}$, $2\pi/3 = 2,0944\text{ Å}^{-1}$, $(2\pi/3)^2 = 4,3865\text{ Å}^{-2}$).
  - Vettore `k`: `(1,34; 0,31) Å⁻¹` (`(1,28; 0,30) π/a`), `|k| = 1,377 Å⁻¹`, `2ª zona (1 piano attraversato)`, `Ripiegato`: `k − G = (−0,75; 0,31) Å⁻¹`.
- **Aggancio al piano di Bragg (clic sul bordo destro `k_x = π/a`):**
  - `.bz-chip`: `k sul piano di Bragg (1, 0) · 1ª zona` / `|k′| = 1,073 Å⁻¹ = |k| = 1,073 Å⁻¹`
  - Pannello destro: `attivo su G = (1, 0): diffrazione k′ = k − G`, `k · (½G) = 1,097 = (½G)² = 1,097`, `k′ = (−1,05; 0,23) Å⁻¹`, `|k′| = 1,073 Å⁻¹`, `Ripiegato: già nella 1ª zona`.
- **«Ripiega» e altri reticoli 2D:**
  - Con `2ª` zona selezionata e clic su «Ripiega»: animazione interpolata completata (`zona 2ª ripiegata → copre la 1ª`), i 4 triangoli della 2ª zona ricoprono esattamente il quadrato della 1ª zona.
  - Esagonale (`a = 3,00 Å`): `1ª 5,065 · 2ª 5,065 · 3ª 5,065 = (2π)²/Ω₂ = 5,065 Å⁻²`.
  - Obliquo (`a = 3,00 Å`): `1ª 4,874 · 2ª 4,874 · 3ª 4,874 = (2π)²/Ω₂ = 4,874 Å⁻²`.
- **Vista 2 «Prima zona in 3D» (`a = 3,00 Å`):**
  - **FCC**: `ottaedro troncato`, `14 facce (8 esagoni + 6 quadrati)`, `Reciproco (= WS di) BCC (lato 4π/a)`, `Volume (1ª zona): 4(2π/a)³ = 36,748 Å⁻³`, punti `L, Γ, X, W, K` etichettati e cammino `L–Γ–X–W–K–Γ` evidenziato.
  - **BCC**: `dodecaedro rombico`, `12 facce rombiche`, `Reciproco (= WS di) FCC (lato 4π/a)`, `Volume (1ª zona): 2(2π/a)³ = 18,374 Å⁻³`, punti `Γ, H, N, P` etichettati.

### Misure dal DOM alle tre dimensioni (dopo l'ultima modifica CSS/JSX, stato con diffrazione Bragg attiva)
- **`1280×800`** (Vista 1, rilevata prima della seconda passata su `1100`/`800`, nessuna modifica strutturale a `≥1280` successiva; Vista 2 FCC rilevata dopo l'ultima modifica):
  - Pagina `1280 × 800`, nessuno scorrimento (`wheel Δy = 0`).
  - `.stage`: `660 × 800` (somma figli `49 + 653,72 + 97,28 = 800,00 px`).
  - `.view-body` / canvas 2D: `660 × 627,72 px`; canvas 3D FCC: `660 × 648 px`.
  - `.bz-chip`: `228,39 × 45,70 px` (`x=230, y=83`); `.bz-areas`: `352,39 × 27,25 px` (`x=230, y=667,47`), nessuna sovrapposizione né troncamento.
- **`1100×800`** (dopo l'ultima modifica):
  - Pagina `1100 × 800`, nessuno scorrimento di pagina né di `.stage`.
  - `.stage`: `540 × 800` (somma figli `76,5 + 626,22 + 97,28 = 800,00 px`).
  - `.view-body` / canvas: `540 × 581,72 px`.
  - `.params`: `540 × 97,28 px` su due righe pulite.
  - `.bz-chip`: `228,39 × 45,70 px` (`x=210, y=129`); `.bz-areas`: `352,39 × 27,25 px` (`x=210, y=667,47`), nessuna sovrapposizione.
  - `.bz-values`: `319 × 302,58 px`, `0` elementi o formule `.katex` oltre il bordo destro.
- **`800×700`** (dopo l'ultima modifica):
  - Pagina `800 × 700` (barra laterale collassata al pulsante menu).
  - `.stage`: `490 × 700` (somma figli `83 + 493,72 + 123,28 = 700,00 px`), `stageScrolled: false`, `stageDeltaY: 0` (nessuna barra di scorrimento verticale nemmeno su `.stage`).
  - `.view-body` / canvas: `490 × 449,22 px` (`>> 240 px`).
  - `.params`: `490 × 123,28 px`.
  - `.bz-chip`: `228,39 × 45,70 px` (`x=10, y=135,5`); `.bz-areas`: `352,39 × 27,25 px` (`x=10, y=541,47`), nessuna sovrapposizione.
  - `.bz-values`: `277 × 365,78 px`, `0` elementi o formule `.katex` oltre il bordo destro.
- **Console / KaTeX**: `0` errori console riportati dal tool browser e `0` elementi `.katex-error` nel DOM.

## 3. Cosa non hai potuto verificare
- Avvio dentro la finestra desktop di **Electron**: in questo ambiente sandbox `electron-vite dev --rendererOnly` tenta comunque di lanciare il processo Electron e fallisce in avvio sulla cache GPU (`~/Library/Application Support/stato-solido/GPUPersistentCache`), quindi la verifica visiva è stata svolta aprendo il renderer servito da Vite nel browser integrato.
- I non-error `console.warn` non sono esposti separatamente dallo strumento browser (`page.evaluate` non disponibile in sandbox); ho verificato `ConsoleErrors = 0` e l'assenza di `.katex-error` nel DOM.
- Misura DOM esplicita di Vista 1 a `1280×800` rieseguita dopo l'ultimo ritocco CSS (le modifiche dell'ultimo giro riguardavano il wrapping di `.bz-values` — già privo di overflow a `1280×800` e verificato senza overflow a `1100×800` e `800×700` — e `@media (max-height: 740px)`, inattivo a `1280×800`).

## 4. Problemi trovati
Nessun problema bloccante o importante aperto dopo le correzioni. Due problemi di impaginazione emersi alla prima prova browser (`1100×800` e `800×700`) sono già stati risolti e riverificati:
1. *(Risolto — era importante)* **Troncamento orizzontale in `.bz-values` sotto 1280 px**: le righe `nowrap` lunghe con formule KaTeX superavano la colonna di destra a `1100×800` (`319 px`) e `800×700` (`277 px`). Risolto accorciando le etichette `dt` (`Ripiegato`, `Bragg`, `Area zone`) e sostituendo le righe uniche `nowrap` con contenitori `.bz-wrap` (`flex-wrap: wrap`).
2. *(Risolto — era minore)* **Scorrimento di `5,78 px` in `.stage` a `800×700`**: la regola globale `@media (max-height: 740px)` in `src/renderer/src/ui/ui.css:778` imponeva `minmax(480px, 1fr)` alla scena. Risolto in `recip-brillouin.css` con `.stage:has(.bz-scene) { grid-template-rows: auto minmax(340px, 1fr) auto; }` e accorciando le etichette del menu `PresetMenu` così il selettore resta su una riga.

## 5. Richieste per i file comuni e dubbi per la regia
- **Richieste per i file comuni**: nessuna. Tutte le funzioni di `physics/lattice.ts` e i componenti `LatticeView2D`, `CrystalViewer3D`, `LiveFormula`, `GuidePanel` sono bastati senza modifiche.
- **Nota per la regia**: in `src/renderer/src/ui/katex.ts` è consentito solo `\htmlData{q=<id>}` con chiavi di `QUANTITIES` (non `DERIVED_TONES`), quindi nelle formule vive $\mathbf{G}$ usa `q('a', …)` e $\mathbf{k}'$ usa `q('k', …)`, mentre nella scena 2D/3D usano `DERIVED_TONES.reciprocal` e `DERIVED_TONES.kPrime` come indicato in `incarichi/opus-27-brillouin.md`.
- **Nota sul server 5173**: come previsto dall'incarico non ho lasciato alcun processo attivo; se serve alla regia, la porta `5173` è ora libera.

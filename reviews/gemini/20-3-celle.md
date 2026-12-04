# Rapporto — Incarico Gemini 20, Passo 3: «Celle: primitiva, convenzionale, Wigner–Seitz» (`20-3-celle`)

## 1. Cosa hai fatto

Completata e rifinita la sezione `src/renderer/src/sections/crystal-cells/` (C2, «Celle: primitiva, convenzionale, Wigner–Seitz», dispensa §5) conservando l'impianto funzionante già scritto da Opus e correggendo i punti emersi dalla verifica iniziale (`#51`, `#52`), senza modificare `physics/`, `ui/`, `viz/`, `crystallography.ts`, `reciprocal.ts` né il capitolo Fononi:

- **`model.ts`**:
  - Corrette `formatCount` e `texCount` affinché omettano `= total` ogni volta che `terms.length === 1 && Math.abs(terms[0].weight - 1) < 1e-9` (così `2d×2d traslata` e le celle traslate mostrano `2` o `1` invece di `2 = 2`).
  - Aggiunto l'helper puro di posizionamento anti-collisione per etichette 2D (`estimateLabelSizePx`, `estimateWindowScales`, `boxesOverlapPx`, `circleIntersectsBox`, `segmentIntersectsBox`, `placedLabelBoxPx`, `vectorMidpointCandidates`, `pointLabelCandidates`, `coverageLabelCandidates`, `placeLabels2D`, `buildCellLabelContext`, `layoutCellLabels`) che valuta gli ingombri alle scale tipiche di `800×700`, `1100×800` e `1280×800` evitando atomi (`radiusUnits`), anelli dei punti contati, maniglia dell'origine (`radiusPx: 14`), aste dei vettori (`penalty: 500`), bordi delle forme, linee della costruzione di Wigner–Seitz e sovrapposizioni reciproche.
- **`strings.ts`**:
  - Impostati i titoli delle viste con sola iniziale maiuscola (`views.buildTag: 'Prova a costruire la cella'`, `views.ws3dTag: 'Wigner–Seitz in 3D'`).
  - Portati i «perché» essenziali nella guida principale (`guide.idea`, `guide.parameters`, `guide.tryThis`, non più solo nei «Dettagli formali» chiusi): perché $d\times d$ non è una cella ($\text{Na} \neq \text{Cl}$, $d$ non è una traslazione del reticolo e lascia metà del piano vuoto a scacchiera), perché il triangolo non è una cella ($3\times\frac16 = \frac12$ punto, i triangoli capovolti restano vuoti e richiederebbero una rotazione di 180°, due triangoli formano il rombo primitivo), perché le celle di Wigner–Seitz di punti diversi non si sovrappongono mai (regione dei punti più vicini) e perché in 3D il BCC richiede anche i 6 secondi vicini (che tagliano le 6 facce quadrate dell'ottaedro troncato, volume $a^3/2$ contro $a^3/4$ del dodecaedro rombico FCC), più l'anticipo sulla prima zona di Brillouin nel reticolo reciproco (capitolo «Reticolo reciproco e diffrazione»).
  - Uniformato `$2${Om2}$` nei parametri della guida, spostata `'Origine della forma'` in `params.originHandle`, e resa `scene.legend3D(id)` condizionale così che `'facce grigie: secondi vicini'` compaia soltanto per il BCC (per SC e FCC solo `'facce azzurre: primi vicini'`).
- **`BuildCellView.tsx`**:
  - Omesso `vec.label` sui vettori `a1` e `a2` e delegato il posizionamento di `a_1`, `a_2`, pesi (`¼`, `½`, `⅙`, `1`, …), `'vuoto'` e `'sovrapposizione'` a `layoutCellLabels` (con segmenti e punti medi rilevanti della costruzione di Wigner–Seitz inclusi fra gli ostacoli).
  - Sostituita la stringa fissa `'Origine della forma'` con `s.params.originHandle` e aggiunta la prop opzionale `handleOrigin` (usata per mantenere la maniglia allineata a `shownOrigin` durante le transizioni `glide` come «Origine iniziale»).
- **`CellsSection.tsx` e `crystal-cells.css`**:
  - Racchiusi chip e spia in una fascia superiore opaca flex `.cells-topstrip` (`var(--bg)` / `var(--panel)`) sopra `.cells-canvas-wrap` in entrambe le viste, eliminando la sovrapposizione tra `.cells-chip` e `.cells-lamp` a `800×700` e liberando il canvas dalle sovrapposizioni superiori.
  - Rimosso il `<span className="sub note">` vuoto per `sc` nella scheda valori 3D e collegata `s.scene.legend3D(st.lattice3d)`.
  - Impostato `flex: 0 1 auto; max-width: 100%` su `.stage:has(.cells-stage) .params .preset` e `.preset select` in `crystal-cells.css` affinché `'Cubico a corpo centrato (BCC)'` (e le etichette lunghe delle forme) non vengano troncate a `1100×800` né a `800×700`.
- **`store.ts` e `useToolProgress.ts`**:
  - In `store.ts` (`selectLattice2D`): quando si passa al motivo `'oblique'` mentre `shape === 'ws'`, `wsStep` riparte da `1` (con `translated: false`) per avviare la costruzione in 4 passi dal Passo 1.
  - In `useToolProgress.ts`: stato associato alla coppia `{ key, u }` per partire da `u = 0` già al primo render di un nuovo `key` senza lampo a `u = 1` sul frame 0.
- **`model.test.ts`**:
  - Aggiunti test unitari per `square` (`primitive`, `shifted`, `ws`, `triangle`), `oblique` (`primitive`, `shifted`), `formatCount` / `texCount` con peso 1 (inclusa `nacl` `shifted`), `texFraction` con virgola `{,}`, `texCubeCount` (SC/BCC/FCC), distanze dei primi e secondi vicini in `ws3DInfo` ($a$, $\sqrt{3}a/2$, $a/\sqrt{2}$) e verifica di assenza di collisioni di `buildCellLabelContext` / `placeLabels2D` su tutte le forme di `nacl` (compresi `Trasla` e `Tutti gli R`), `hexagonal`, `square` e `oblique`.

---

## 2. Cosa hai verificato davvero

### Controlli statici, test automatici e build (dopo l'ultima modifica al codice)

1. **File modificati e assenza di colori grezzi**:
   - `git status --short` (e verifica di `@cells-verifier` `#56`): per il Passo 3 risultano modificati esclusivamente gli 8 file in `src/renderer/src/sections/crystal-cells/` (`BuildCellView.tsx`, `CellsSection.tsx`, `crystal-cells.css`, `model.test.ts`, `model.ts`, `store.ts`, `strings.ts`, `useToolProgress.ts`), poi questo rapporto `reviews/gemini/20-3-celle.md`. Nessuna modifica a `physics/`, `ui/`, `viz/`, `crystallography.ts`, `reciprocal.ts` o al capitolo Fononi; nessun colore esadecimale/RGB/HSL grezzo (`NO_RAW_COLORS`).
2. **Typecheck, suite di test e build**:
   ```bash
   export PATH="$PWD/.tools/node/bin:$PATH" && npm run typecheck && npm test && npm run build
   ```
   - `npm run typecheck` (`tsc --noEmit -p tsconfig.node.json && tsc --noEmit -p tsconfig.web.json`): **uscita 0**, 0 errori (eseguito direttamente da noi e riconfermato da `@cells-verifier`).
   - `npm test` (`vitest run`): **uscita 0**, **`36/36` file di test passati**, **`469/469` test passati** (`12.01s` nella nostra esecuzione; `11.64s` in quella di `@cells-verifier`), inclusi tutti i **`21/21` test** di `src/renderer/src/sections/crystal-cells/model.test.ts`.
   - `npm run build` (`npm run typecheck && electron-vite build`, eseguito da `@cells-verifier` `#56`): **uscita 0** (`out/main/index.js` `1.21 kB` in `33ms`, `out/preload/index.js` `0.14 kB` in `17ms`, `out/renderer/` `314` moduli trasformati e compilati in `919ms`).

### Verifica nel browser, misure dal DOM e screenshot (eseguiti da `@cells-verifier` `#56` dopo l'ultima modifica al codice)

Verifica eseguita con Google Chrome headless via CDP su server Vite temporaneo (`localhost:5173`, poi arrestato con `lsof -nP -iTCP:5173 -sTCP:LISTEN` pulito):

- **Console, errori e KaTeX**: `0` errori di console, `0` errori applicativi, `0` eccezioni non catturate, `0` richieste fallite, `0` `.katex-error` in tutti gli stati testati.
- **Misure alle tre dimensioni**:
  - **`1280×800`**: `docScroll = [1280, 800]`, `stageScroll = [660, 660, 800, 800]` (nessuno scorrimento), `wrapH = 486–578,7 px`, `chipLampOverlap = false`.
  - **`1100×800`**: `docScroll = [1100, 800]`, `stageScroll = [540, 540, 800, 800]` (nessuno scorrimento); Vista 1 `sceneH = 606 px`, `viewH = 543,5 px`, `wrapH = 433,5–481,7 px`; Vista 2 `sceneH = 626,7 px`, `viewH = 600,7 px`, `wrapH = 539 px` (tutte $\ge 240\text{ px}$); menu `Reticolo` in Vista 2 con `'Cubico a corpo centrato (BCC)'` non troncato (`selW = 221`, `textW = 186,8`, `pad = 16`, `scrollW = clientW = 219`).
  - **`800×700`**: `docScroll = [800, 700]` (nessuno scorrimento di pagina); `stageScroll = [490, 490, 700, 700]` su `nacl` `primitive` e `ws3d` BCC, `[490, 490, 709, 700]` (9 px di scorrimento solo nella colonna centrale `.stage` su `nacl` `2d×2d` traslata), `wrapH = 325,4–438,5 px`; `chipLampOverlap = false` (`gapY = 6 px` nella fascia `.cells-topstrip` su `nacl` `2d×2d` sottoreticolo e `Tutti gli R`, e su `primitive`); menu `Reticolo` 3D non troncato (`selW = 221`, `textW = 186,8`).
- **Contenuti, numeri e assenza di collisioni (DOM + screenshot PNG a `1280×800` e `800×700`)**:
  - Titoli viste con sola iniziale maiuscola: `'Prova a costruire la cella'` e `'Wigner–Seitz in 3D'`.
  - `2d×2d traslata`: mostra `punti = 2`, `Punti (Na): 2`, `Cl: 2` (mai `2 = 2`).
  - `2d×2d`: con sottoreticolo `'copre il piano con il sottoreticolo: non primitiva, convenzionale (2 punti)'`; con `Tutti gli R` mostra righe di sovrapposizione, etichetta `'sovrapposizione'` e spia `'con tutti gli R si sovrappone: è convenzionale, va traslata con il sottoreticolo'`.
  - Nessuna collisione tra etichette 2D (`a₁`, `a₂`, pesi, `'vuoto'`, `'sovrapposizione'`) su `nacl` (`small`, `triangle`, `primitive`, `conventional` sottoreticolo e `Tutti gli R`, `shifted`, `ws`), `hexagonal` (`primitive`, `triangle`) e `oblique` (`ws`).
  - Passaggio da `hexagonal` `ws` a `oblique` riparte da `Passo 1` (`1 · Si sceglie un punto del reticolo`); i passi `1→2→3→4` completano fino a `A = 8,28 Å² = 1 Ω₂` e tassellano con `Trasla`.
  - Vista 2 (`Wigner–Seitz in 3D`): SC (`6 primi a 4,00 Å / 12 secondi a 5,66 Å`, `6 quadrati (primi vicini)`, `64,00 Å³ = a³ = Ω`, `V = a³ = 64,00 Å³ = 1 Ω`, `m = 8×⅛ = 1`), BCC (`8 primi a 3,46 Å / 6 secondi a 4,00 Å`, `8 esagoni (primi vicini) + 6 quadrati (secondi vicini) = 14`, `32,00 Å³ = a³/2 = Ω`, `V = a³ = 64,00 Å³ = 2 Ω`, `m = 8×⅛ + 1 = 2`), FCC (`12 primi a 2,83 Å / 6 secondi a 4,00 Å`, `12 rombi (primi vicini)`, `16,00 Å³ = a³/4 = Ω`, `V = a³ = 64,00 Å³ = 4 Ω`, `m = 8×⅛ + 6×½ = 4`); il pulsante `Secondi vicini` nasconde/mostra sfere e segmenti dei secondi vicini sul BCC; per SC e FCC `.cells-chip` mostra solo `'facce azzurre: primi vicini'`; `emptySubNotes = 0`.
  - Guida principale (`mainGuideLen = 3137`): contiene tutti e 4 i «perché» richiesti; `0` `_`, `0` `**` e `0` riferimenti di riga della dispensa in `.aside` (con `<details>` sia chiuso sia aperto) e `.stage`.

---

## 3. Cosa non hai potuto verificare

- Avvio della finestra desktop nativa di **Electron** (non eseguita; verificati `npm run build` di produzione e l'interfaccia web servita da Vite in Chrome headless).
- Animazione continua in movimento (`Rotazione` 3D e fotogrammi intermedi di `Trasla` / `glide`): Chrome headless ha eseguito la verifica con `prefers-reduced-motion: reduce` attivo (`true`), disabilitando `Rotazione` e portando `useToolProgress` direttamente a `1`.
- Trascinamento interattivo con il puntatore sulla maniglia dell'origine («Origine iniziale») e trascinamento continuo dello slider `a` nella Vista 2 dopo gli ultimi ritocchi (il riallineamento di `handles[0].p` tramite `handleOrigin` è stato verificato per ispezione del codice dopo la modifica).

---

## 4. Problemi trovati in ordine di gravità

Dopo le correzioni e la verifica finale di `@cells-verifier` (`#56`) non restano problemi **bloccanti**, **importanti** o **minori** aperti nella sezione `crystal-cells/`. Problemi rilevati durante l'audit iniziale (`#51`, `#52`) o in corso d'opera e già risolti:

### Importanti (risolti)
1. **Sovrapposizione di `.cells-chip` e `.cells-lamp` a `800×700` (`crystal-cells.css`, `CellsSection.tsx`)**:
   - Su `nacl` `2d×2d` traslata a `800×700`, chip e spia posizionati in `position: absolute` si sovrapponevano di `4 px` (`gapX = -4`). **Risolto** spostandoli nella fascia flex opaca `.cells-topstrip` sopra `.cells-canvas-wrap`.
2. **Collisioni fra etichette 2D (`BuildCellView.tsx`, `model.ts`)**:
   - Le etichette `a_1`, `a_2` disegnate alle punte da `LatticeView2D`, i pesi con offset fisso `(13, -11)` dentro le sfere di `Cl` / sulla maniglia d'origine, e `sovrapposizione` centrata su `(d, d)` in `2d×2d` + `Tutti gli R` si sovrapponevano (inoltre durante i test su `nacl/small`, `nacl/triangle` e `nacl/conventional`, il posizionamento iniziale aveva evidenziato collisioni rispettivamente sull'asta diagonale `a₁`, sul `Cl` sul bordo del triangolo vuoto e su `w2` ordinato per ultimo). **Risolto** omettendo `vec.label`, introducendo `layoutCellLabels` / `placeLabels2D` con ostacoli `radiusUnits` + `rimUnits` sulle tre scale, campionamento interno dei pezzi di copertura, priorità ai punti interni (`weight = 1` prima dei bordi) e penalità `500` sulle aste dei vettori.
3. **Ridondanza `2 = 2` su `2d×2d traslata` (`model.ts`)**:
   - `formatCount` e `texCount` saltavano `= total` solo per `count === 1 && weight === 1`. **Risolto** omettendo `= total` ogniqualvolta `terms.length === 1 && Math.abs(terms[0].weight - 1) < 1e-9`.
4. **Titoli delle viste tutto maiuscolo e «perché» mancanti nella guida principale (`strings.ts`)**:
   - `buildTag` e `ws3dTag` erano tutto maiuscolo, e i «perché» di $d\times d$, triangolo, non-sovrapposizione/secondi vicini WS e anticipo su Brillouin stavano solo nei «Dettagli formali» chiusi. **Risolto** portandoli in sentence-case e nella guida principale.

### Minori (risolti)
5. **Menu `Reticolo` troncato in Vista 2 (`crystal-cells.css`)**:
   - `'Cubico a corpo centrato (BCC)'` veniva troncato a `1100×800` e `800×700` per il vincolo `max-width: 260px` di `.preset select`. **Risolto** con `flex: 0 1 auto; max-width: 100%` nella regola locale di sezione.
6. **Reset del passo WS su cambio a `'oblique'`, etichetta `Origine della forma`, legenda 3D e `<span className="sub note">` vuoto (`store.ts`, `BuildCellView.tsx`, `CellsSection.tsx`, `strings.ts`, `useToolProgress.ts`)**:
   - Passando a `'oblique'` con `ws` selezionato restava `Passo 4`; `'Origine della forma'` era hardcoded; `'facce grigie: secondi vicini'` appariva anche per SC/FCC con `<span className="sub note">` vuoto per SC; `$2\Omega_2$` non era marcato nella guida; `useToolProgress` poteva rendere un fotogramma iniziale a `u = 1`; `handles[0].p` non seguiva il glide su reset. Tutti **risolti**.

---

## 5. Dubbi e domande per la regia

- Nessun dubbio bloccante aperto sul Passo 3 (`crystal-cells` è pronto per il Passo 4).
- **Nota minore per eventuale rifinitura (`formulas.ts`)**: come segnalato nell'audit (`#51`), `MULTIPLICITY_2D` marca `A` con `\htmlData{q=a}{A}`, mentre `MULTIPLICITY_3D` lascia `V` non marcato (`V = m\Omega`, coerente con il testo della guida `$V = m\Omega$`); lasciato invariato come da perimetro di `#53`.

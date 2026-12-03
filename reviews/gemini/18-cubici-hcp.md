# Rapporto — Incarico Gemini 18: sezione «Reticoli cubici ed esagonale compatto» (`crystal-cubic-hcp`)

## 1. Cosa hai fatto

Ho realizzato da zero la sezione `crystal-cubic-hcp` in `src/renderer/src/sections/crystal-cubic-hcp/`, seguendo le indicazioni di `incarichi/gemini-18-cubici-hcp.md`, `incarichi/opus-21-cubici-hcp.md`, `incarichi/opus-cristallo-regole-sezioni.md` e la dispensa `materiale/struttura-cristallina/dispensa.tex` (§7 r. 592–741, §8 r. 744–880, §9 r. 884–972):

- `manifest.ts`: specifiche dei parametri (`a`, `R/R_cont`, `c/a`), 16 preset dalla dispensa (Cu 3,61; Al 4,05; Au 4,08; Ar 5,26 a 4,2 K; Fe 2,87; W 3,16; Na 4,23 a 5 K; Cs 6,05 a 78 K; Po senza `a` numerico; Mg `a = 3,21 Å, c = 5,21 Å`; Co 1,62, Ti 1,59, Be 1,58, Zn 1,86 senza `a` inventato; esagonale semplice `c = a` e `c = √(8/3)a`), segni notevoli su `c/a`, e metadati dei 14 reticoli di Bravais.
- `model.ts`:
  - `analyzeStructure`: calcolo di raggio di contatto, frazione di impacchettamento `f`, primi e secondi vicini (usando `coordinationShell` con `COORDINATION_TOLERANCE = 0,1` e `coordinationShells`), volume primitivo `Ω`, angolo tra i vettori primitivi, conteggio per cella convenzionale (`atomsInConventionalCell` per SC/BCC/FCC e `atomsInHexagonalPrism` con pesi `⅙`, `½`, `1` per esagonale semplice e HCP).
  - `buildCellScene`: costruzione della scena `CrystalScene3D` per la vista 1 con sfere fino al contatto, toni neutri (`SPECIES`), primi vicini e secondi vicini dell'atomo selezionato (default su centro BCC, faccia FCC, vertice SC/Hex, strato B interno HCP; clic su qualsiasi sfera della cella per spostare il centro), cella primitiva (cubo SC, romboedri BCC/FCC, prisma rombico Hex/HCP) con vettori `a₁, a₂, a₃`, e sovrapposizione delle frazioni di conteggio (`1/8`, `1/2`, `1/6`, `1`).
  - `recognizeStacking`, `buildStackAtoms`, `fccTiltedCubeEdges`, `buildStackScene`: costruzione degli strati compatti `A`, `B`, `C` (`000`, `⅔⅓½`-offset `(2/3, 1/3)` e `(1/3, 2/3)` nella base a 120°), riconoscimento `ABAB…` (HCP con prisma esagonale) e `ABCABC…` (FCC con cubo convenzionale orientato con `[111]` verticale e diagonale `[111]`).
  - `buildBravais14Scene`: adattatore 3D per tutti i 14 reticoli di Bravais (§7) con `bravaisLattice3D`, `constrainCellParams` e `cellAnglesValid`.
- `model.test.ts`: 6 gruppi di test su tutti i numeri di riferimento della dispensa (§7–§9), compresa la coincidenza di tutti i 14 atomi del cubo FCC lungo `[111]` con la pila `ABCA` e `ACBA`.
- `formulas.ts`: formule vive KaTeX con `\htmlData{q=rAtom}{…}` e `\htmlData{q=a}{…}` per `f = N·(4/3)πR³/V`, relazioni di contatto di ciascun reticolo, volumi primitivi e convenzionali, rapporto ideale `c/a = √(8/3)`, `f_max = π/(3√2) ≃ 0,74` e formula dei volumi per la galleria dei 14 reticoli.
- `strings.ts`: tutti i testi in italiano, note sui preset con temperature e fonti dei valori doppi, scheda guida (`GuidePanel`) con le quattro sezioni e nota `.foot`, senza asterischi Markdown.
- `store.ts`: stato Zustand della sezione, apertura su `FCC (Cu)` con `R/R_cont = 0,50`.
- `StackTopView2D.tsx`: vista SVG 2D dall'alto dello strato A con siti `B` e `C` cliccabili.
- `Bravais14Bar.tsx`: strumento compatto «14 reticoli» con i 7 sistemi, vincoli della tabella r. 609–629 (inclusa la correzione del monoclino `α = γ = 90° ≠ β`) e cursori angolari limitati con `validAngleRange` e `cellAnglesValid`.
- `CubicHcpSection.tsx` e `crystal-cubic-hcp.css`: impaginazione `SectionLayout` con 2 viste principali («Cella e sfere» e «Impilamento») e strumento «14 reticoli», solo variabili CSS del tema.
- `src/renderer/src/sections/crystallography.ts`: registrato `CubicHcpSection` nella voce `crystal-cubic-hcp` (uniche due righe modificate fuori dalla cartella della sezione).

---

## 2. Cosa hai verificato davvero

### Verifiche automatiche e build (eseguite dopo l'ultima modifica)
- `export PATH="$PWD/.tools/node/bin:$PATH" && npm run typecheck && npm test && npm run build`:
  - `tsc --noEmit -p tsconfig.node.json && tsc --noEmit -p tsconfig.web.json`: **exit 0**, 0 errori.
  - `vitest run`: **35 test files passed (35)**, **443 tests passed (443)**, di cui `src/renderer/src/sections/crystal-cubic-hcp/model.test.ts` (`6/6` verdi).
  - `electron-vite build`: **exit 0**, build di produzione completata (`out/main/index.js` + `out/renderer/`).
- `git status --short`: verificato che nessun file vietato è stato modificato (`crystallography.ts` modificato sulle sole due righe di `crystal-cubic-hcp`).

### Numeri controllati a schermo (su `http://localhost:5173`, Chrome integrato)
- **Apertura (FCC — Cu, `a = 3,61 Å`, `R/R_cont = 0,50`)**: `f = 0,09` (al contatto: `f = 0,74`), `R = 0,638 Å (0,177 a)`, `R_cont = 1,276 Å (0,354 a)`, `Ω = 11,76 Å³ (0,250 a³) · angolo 60°`, primi vicini `12 a 2,553 Å (0,707 a)`, secondi vicini `6 a 3,610 Å (1,000 a)`, conteggio `4 (8×⅛ + 6×½ = 4)`.
- **FCC — Cu a contatto (`R/R_cont = 1,00`)**: `f = 0,74`, stato `sfere al contatto`.
- **SC — Po (`R/R_cont = 1,00`)**: `f = 0,52`, nessun valore di `a` inventato in Å (slider `a` assente, nota esplicita), `R = R_cont = 0,500 a`, `Ω = 1,000 a³ · angolo 90°`, primi vicini `6 a 1,000 a`, secondi vicini `12 a 1,414 a`.
- **BCC — Fe (`a = 2,87 Å`, `R/R_cont = 1,00`)**: `f = 0,68`, `R = R_cont = 1,243 Å (0,433 a)`, `Ω = 11,82 Å³ (0,500 a³) · angolo 109,47°`, primi vicini `8 a 2,485 Å (0,866 a)`, secondi vicini `6 a 2,870 Å (1,000 a)`.
- **HCP — Co (`c/a = 1,62`, `R/R_cont = 1,00`)**: `f = 0,73`, `1 nel prisma rombico (6 atomi nel prisma esagonale)`, `Ω = 1,403 a³ · angolo 120°`, primi vicini `12 = 6 + 6` (`6 a 0,9947 a · 6 a 1,0000 a`), secondi vicini `6 a 1,410 a`.
- **Esagonale semplice (`c = a`, `R/R_cont = 1,00`)**: `f = 0,60`, `1 nel prisma rombico (3 atomi nel prisma esagonale)`, `Ω = 0,866 a³ · angolo 120°`, primi vicini `8 a 1,000 a`, secondi vicini `12 a 1,414 a`.
- **Vista 2 — «Impilamento»**:
  - `ABAB (HCP)`: riconosciuto come `HCP (ABAB…)`, mostra il prisma esagonale.
  - `ABCABC (FCC)`: riconosciuto come `FCC (ABCABC…)`, `c/a = 1,633`, `f = 0,74`, primi vicini `12 a 0,7071 a`, mostra il cubo FCC inclinato con la diagonale `[111]` verticale.
  - Clic sul segno `Zn 1,86` da `ABCABC`: passa correttamente ad `ABAB (HCP)` con `c/a = 1,860`, `f = 0,65` e primi vicini `12 = 6 a 1,0000 a + 6 a 1,0946 a`.
- **Strumento «14 reticoli»**: verificati Trigonale R (`1` punto, `α = β = γ ≠ 90°, < 120°`) e Monoclino C (`2` punti, `α = γ = 90° ≠ β`).
- **Console del browser**: 0 errori e 0 warning al ricaricamento e durante tutte le interazioni verificate dopo gli ultimi ritocchi CSS/TSX.

### Misure DOM alle tre dimensioni (px)

#### Vista 1 — «Cella e sfere»
| Misura | 1280×800 | 1100×800 | 800×700 |
|---|---:|---:|---:|
| `documentElement` (`scrollH × clientH`) | 800 × 800 | 800 × 800 | 700 × 700 |
| `.stage` (`W × H`, `scrollH`) | 660 × 800 (800) | 540 × 800 (800) | 490 × 700 (741,78) |
| `.topbar` (`H`) | 110,5 | 110,5 | 117 |
| `.scene` (`H`) | 578,72 | 544,72 | 480 |
| `.crystal3d` (`W × H`) | 660 × 554,22 | 540 × 520,22 | 490 × 455,5 |
| `.params` (`H`) | 110,78 | 144,78 | 144,78 |
| `.aside` (`H / scrollH / horizOverflow`) | 800 / 1338,14 / 0 | 800 / 1475,72 / 0 | 700 / 1630,56 / 0 |
| Overlap `.crystal3d-hint` vs azioni | 0 | 0 | 0 |

*(Nota: la riduzione di `.params` su `c/a` è stata applicata dopo la rilevazione completa di Vista 1 e misurata di nuovo su Vista 2, dove i cursori hanno l'altezza maggiore.)*

#### Vista 2 — «Impilamento» (dopo tutti i fix)
| Misura | 1280×800 | 1100×800 | 800×700 |
|---|---:|---:|---:|
| `.stage` (`W × H`, `scrollH`) | 660 × 800 (800) | 540 × 800 (800) | 490 × 700 (741,28) |
| `.topbar` (`H`) | 49 | 76,5 | 83 |
| `.scene` (`H`) | 639,72 | 612,22 | 515 |
| `.stack-top2d` (`W × H`) | 236,39 × 524,47 | 189,59 × 478,97 | 470 × 116,75 |
| `.crystal3d` (`W × H`) | 402,61 × 615,22 | 329,41 × 587,72 | 490 × 275,5 |
| `.params` (`H`) | 111,28 | 111,28 | 143,28 |
| `.aside` (`H / scrollH / horizOverflow`) | 800 / 1292,47 / 0 | 800 / 1392,55 / 0 | 700 / 1547,39 / 0 |
| Overlap `.crystal3d` vs `.params` | 0 | 0 | 0 |
| Overlap `.crystal3d-hint` vs azioni | 0 | 0 | 0 |

---

## 3. Cosa non hai potuto verificare

- Avvio nella finestra desktop Electron compilata (`out/main/index.js`): la verifica visiva è stata svolta nel browser sul server di sviluppo (`http://localhost:5173`), come richiesto dall'incarico.
- Ri-misura esplicita della Vista 1 con «14 reticoli» aperto a `800×700` dopo l'ultima modifica CSS (il CSS modificato nell'ultimo giro riguarda solo `.stack-grid` sotto `899px` e `.cubic-ca-stack`).

---

## 4. Problemi trovati (residui noti)

- **Minore** — `src/renderer/src/sections/crystal-cubic-hcp/CubicHcpSection.tsx` / `viz/CrystalViewer3D.tsx`: attivando insieme tutti e quattro gli interruttori di Vista 1 (`Primi vicini`, `Secondi vicini`, `Cella primitiva`, `Conteggio`) sulla vista frontale iniziale del FCC, alcune etichette di frazione (`1/8`, `1/2`) e l'etichetta `a₂` possono sovrapporsi leggermente finché non si ruota la scena. È intrinseco alla proiezione 2D di ~15 sprite simultanei e si risolve ruotando il cubo con il mouse o disattivando uno dei livelli.

---

## 5. Richieste per i file comuni e dubbi per la regia

- **Richieste per i file comuni**: **nessuna**. Tutta la fisica necessaria (`buildStructure`, `coordinationShell`, `coordinationShells`, `atomsInConventionalCell`, `atomsInHexagonalPrism`, `bravaisLattice3D`, `validAngleRange`, `cellAnglesValid`) era già presente e completa nei moduli di `physics/`.
- **Scelte / dubbi per la regia**:
  1. Nella vista 2 («Impilamento»), quando la sequenza è `ABCABC…` (FCC), ho bloccato il rapporto geometrico a `c/a = √(8/3)` nascondendo il cursore `c/a` e mostrando i pulsanti dei metalli HCP (`Be 1,58`, `Ti 1,59`, `Mg, Co 1,62`, `Zn 1,86`): cliccandone uno, la pila passa automaticamente ad `ABAB` (HCP) con quel valore di `c/a`, così numero mostrato, cursore, geometria 3D e `f` restano sempre coerenti.
  2. Nella vista 1, per i preset senza costante reticolare numerica nella dispensa (`Po`, `Co`, `Ti`, `Be`, `Zn` e i due esagonali semplici geometrici), il cursore `a` viene sostituito da un riquadro informativo e tutte le lunghezze e i volumi vengono espressi in unità di `a` (e `a³`), senza inventare un valore in Å.

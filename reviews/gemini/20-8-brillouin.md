# Rapporto — Incarico Gemini 20, Passo 8: «Zone di Brillouin» (`20-8-brillouin`)

## 1. Cosa hai fatto

Completato l’audit e gli interventi di adeguamento post-revisione sulla sezione `src/renderer/src/sections/recip-brillouin/` («Zone di Brillouin», dispensa «Struttura cristallina» §§5, 13) rispetto a `incarichi/gemini-20-completamento-cristallo.md` (righe 9–10), `incarichi/opus-27-brillouin.md`, `incarichi/opus-cristallo-regole-sezioni.md` e al divario residuo segnalato in `reviews/gemini/19-brillouin.md` (riga 73), senza toccare `reciprocal.ts`, `physics/`, `ui/`, `viz/`, `crystallography.ts` né altre sezioni e senza introdurre alcun colore esadecimale/RGB/HSL:

- **`SectionSlider.tsx` (nuovo, locale alla sezione), `BrillouinSection.tsx`, `store.ts` e `recip-brillouin.css`**:
  - Creato `SectionSlider.tsx` (riuso delle classi `.param` di `ui/ui.css`, `quantity` facoltativa e `formatSliderUnit` senza spazio prima di `°`); convertito lo slider «Gusci di G (zone mostrate)» in controllo neutro (nessun `data-q`, classe `.bz-param-neutral` con `--q: var(--text-soft)`, nessun `onHighlight`) e rimosso `pulse: pulse(['a'])` da `setShells` in `store.ts`. Lo slider `a` mantiene `quantity="a"`.
  - Trasformate `.bz-chip` e `.bz-areas` da overlay `position: absolute` sopra il canvas a fasce flex opache sopra e sotto `.bz-canvas-wrap` dentro `.bz-stage`, impedendo ogni sovrapposizione sulle zone colorate, su `O` e sui vettori anche a `800×700` e `shells = 4`.
  - Corretto il bug in `BrillouinSection.tsx` dove `.replace(',', '{,}')` e `.replace('−', '-')` senza flag globale sostituivano solo la prima virgola e il primo segno meno nei vettori `k`, `k − G` e `k′` (`texNum` e `texVec` ora usano `/,/g` e `/−/g`). Introdotto `braggDigits` (`4` decimali nel raro caso `!primaryHit` con valori identici a `3` decimali) e sostituito `bz-line nowrap` con `bz-wrap` sui blocchi di area e volume in `Values2D`/`Values3D`.
- **`strings.ts`, `manifest.ts` e `formulas.ts`**:
  - Titoli delle viste portati in sentence-case: `scene2d.tag` = `'Zone di Brillouin in 2D · reticolo reciproco'`, `scene3d.tag` = `'Prima zona di Brillouin in 3D · <RETICOLO> (<poliedro>)'`.
  - Rimossi tutti i riferimenti di riga (`r. …`) e la sigla `E33` da schermo (`manifest.ts` `'Quadrato'`, `Values2D` senza `E33:`, `guide.tryThis` `'Quadrato (esercizio nella dispensa, §13)'`, `guide.details` con `'dispensa, §13'` e `'dispensa, §5 e §13'`), rimosso `squareBoundsE33` inutilizzato con `_` e corretto `'Gusci di G (zone mostrate)'`.
  - Eliminati gli avvisi KaTeX `unknownSymbol` per il carattere `ª` dentro `\text{…}`/`$…$`: `V_{\text{zona }1}` in `formulas.ts`, `1ª` / `2ª` in HTML fuori da `<Tex>` in `Values2D` e `2ª, 3ª o 4ª` fuori da `$…$` in `guide.parameters`.
  - Portati tutti i «perché» essenziali e i collegamenti nella guida principale (`guide.idea`, `guide.parameters`, `guide.tryThis`, zero `**`): derivazione dei piani di Bragg dalla condizione di Laue $2\mathbf k\cdot\mathbf G = G^2$ divisa per 4, perché tutte le zone hanno area $(2\pi)^2/\Omega_2$ (cella primitiva fatta a pezzi e ripiegata con $-\mathbf G$; equivalenza $\mathbf k \leftrightarrow \mathbf k + \mathbf G$), dualità reciproca FCC↔BCC alla base delle forme 3D, e rimandi espliciti a «Celle: primitiva, convenzionale, Wigner–Seitz», «Reticolo vuoto e schemi di zona» e «Bande dei materiali veri».
- **`model.ts`, `Brillouin2DView.tsx`, `Brillouin3DView.tsx` e `model.test.ts`**:
  - Introdotto in `model.ts` il posizionatore puro anti-collisione `layoutBrillouin2DLabels` (verificato simultaneamente su `490×385` e `660×565` con trasformata esatta `LatticeView2D`), eliminando la collisione fra `O` e `1` a `shells = 4` (specialmente in `rectangular`) e gestendo `k`, `k'`, `G` (anche fuori finestra ai gusci esterni), `k − G` durante «Ripiega», `O` e i numeri di zona `1…n` senza sovrapposizioni reciproche né con la maniglia `k`.
  - In `model.ts` (`scBrillouinPoints`) scelti punti simmetrici ben separati nella vista iniziale (`Γ = (0,0,0)`, `X = (0,h,0)`, `M = (0,h,h)`, `R = (-h,h,h)`), e in `Brillouin3DView.tsx` adattato `frame.radius` al reticolo 3D (`fcc`, `bcc`, `sc`).
  - Esteso `model.test.ts` da `7` a `11` test unitari.

---

## 2. Cosa hai verificato davvero, con i comandi eseguiti e i risultati

### Controlli statici, test unitari, typecheck e build (dopo l'ultima modifica al codice)

1. **Perimetro dei file e assenza di colori grezzi**:
   - `git status --short` (verificato da noi e riconfermato da `@ondata1-verifier` `#88`): per il Passo 8 risultano modificati/aggiunti solo gli 11 file in `src/renderer/src/sections/recip-brillouin/` (`Brillouin2DView.tsx`, `Brillouin3DView.tsx`, `BrillouinSection.tsx`, `SectionSlider.tsx` nuovo, `formulas.ts`, `manifest.ts`, `model.test.ts`, `model.ts`, `recip-brillouin.css`, `store.ts`, `strings.ts`), più questo rapporto `reviews/gemini/20-8-brillouin.md`; `0` modifiche a `reciprocal.ts`, `physics/`, `ui/`, `viz/` o Fononi.
   - Scansione `grep -rnE '#[0-9a-fA-F]{3,8}\b|rgba?\s*\(|hsla?\s*\(' src/renderer/src/sections/{crystal-structures,crystal-miller,recip-brillouin}/` (eseguita da `@ondata1-verifier` `#88`, più nostra scansione diretta su `recip-brillouin/`): **`0` occorrenze**.
   - Controllo KaTeX `strict` sugli 80 frammenti `$…$` in `strings.ts` e sulle formule principali (eseguito con `node` + `katex`): **`0` avvisi** (eliminati gli avvisi su `ª`), **`0`** `_` fuori da identificatori/TeX, **`0`** `**`, **`0`** `r.`, **`0`** `E33`, **`0`** spazi prima di `°`.
2. **Typecheck, test e build**:
   - Comando eseguito direttamente da noi dopo la registrazione di Passi 5 e 6:
     ```bash
     export PATH="$PWD/.tools/node/bin:$PATH" && npm run typecheck && node_modules/.bin/vitest run src/renderer/src/sections/recip-brillouin/model.test.ts
     ```
     - `npm run typecheck`: **uscita `0`**, `0` errori.
     - `recip-brillouin/model.test.ts`: **`11/11` test passati** (`658ms` nell'esecuzione isolata; `1340ms` nella suite completa di `@ondata1-verifier`), inclusi test di assenza collisioni 2D su tutti e 4 i reticoli × `shells = 1..4` × `a = 2,00..5,00 Å` × 3 stati di `k` sui due viewport di riferimento (`490×385`, `660×565`) e durante «Ripiega», `setShells` neutro nello store, `formatSliderUnit('°')` e distanze `Γ, X, M, R` nello `SC`.
   - Suite completa e build eseguite da `@ondata1-verifier` (`#88`) dopo tutte le modifiche di Ondata 1:
     - `npm run typecheck`: **uscita `0`**.
     - `npm test`: **uscita `0`**, **`38/38` file di test**, **`506/506` test passati** (`11.51s`).
     - `npm run build`: **uscita `0`** (`out/main/index.js 1.21 kB`, `out/preload/index.js 0.14 kB`, `out/renderer/` `334 modules transformed`, `906ms`).

### Verifica browser Chrome CDP alle tre dimensioni (`1280×800`, `1100×800`, `800×700`)

Eseguita da `@ondata1-verifier` (`#88`) in Google Chrome headless via CDP su server temporaneo Vite (`localhost:5173`, poi chiuso con porta `5173` libera; tracciato `bz_report_v2.json` su 16 stati, inclusa la misura esplicita di Vista 1 a `1280×800` che mancava in `19-brillouin.md`):

- **Console, KaTeX e scansioni DOM (con `<details>` espanso)**:
  - `0` errori e `0` avvisi JS o console (unico stato `>= 400`: `404 /favicon.ico`).
  - `0` `.katex-error`, `0` overflow KaTeX, `0` `_`, `**`, `r.`, spazio prima di `°` o `\htmlData` grezzo nei pannelli e nella guida.
- **Misure dal DOM alle tre dimensioni**:
  - `docScroll` esatto (`<= innerH`) a `1280×800`, `1100×800`, `800×700`; `.stage scrollH` = **`800`** (`1280×800`), **`800`** (`1100×800`), **`700`** (`800×700`) senza alcun overflow.
  - `viewBodyH` **Vista 1 («Zone in 2D»)**: **`629,2 px`** (`1280×800`), **`583,2 px`** (`1100×800`), **`449,7 px`** (`800×700`) (tutte `>> 240 px`).
  - `viewBodyH` **Vista 2 («Prima zona in 3D» — FCC)**: **`628,0 px`** (`1280×800`), **`600,5 px`** (`1100×800`), **`498,0 px`** (`800×700`).
- **Numeri fisici, interazioni e hover verificati a schermo**:
  - **Apertura Vista 1** (`Quadrato`, `a = 3,00 Å`, `3` gusci): `(2π/a)² = 4,386 Å⁻²` (`1ª/2ª/3ª = 4,386 Å⁻²`), bordi `|k_x|, |k_y| < 1,047`, `|k_x|+|k_y| < 2,094 Å⁻¹`, `k = (1,34; 0,31) Å⁻¹`, `2ª zona`; con **«Ripiega»**: `k−G = (−0,75; 0,31) Å⁻¹`.
  - **Aggancio al piano di Bragg**: `k = (1,05; 0,32)` su `(1, 0)`, chip `k sul piano di Bragg (1, 0) · 1ª zona | |k′| = |k| = 1,094 Å⁻¹`, `k·(½G) = 1,097 = (½G)²`.
  - **Reticolo `oblique`, `s = 4`**: aree tutte uguali a `4,874 Å⁻²`.
  - **Hover / neutralità slider**: hover su `a` illumina la formula (`5` nodi evidenziati); slider `shells` neutro (`dataQ: null`, `0` nodi evidenziati).
  - **Vista 2 («Prima zona in 3D»)**: `FCC` `14 facce (8 esagoni + 6 quadrati)`, `4(2π/a)³ = 36,748 Å⁻³`, punti `L, Γ, X, W, K`; `BCC` `12 facce rombiche`, `2(2π/a)³ = 18,374 Å⁻³`; `SC` `6 facce quadrate`, `(2π/a)³ = 9,187 Å⁻³`.

---

## 3. Cosa non hai potuto verificare

- Avvio nella finestra desktop nativa di **Electron** (verificati `npm run build` di produzione e l’interfaccia web servita da Vite `5173` in Chrome headless).
- Ispezione visiva diretta delle 10 schermate PNG di `recip-brillouin` ripetuta *dopo* la registrazione di C4/C5: le 10 PNG sono state ispezionate visivamente da `@ondata1-verifier` nella passata subito successiva al nostro `[ready-brillouin]` (`#78`), prima della registrazione di C4/C5; nessuna modifica a `recip-brillouin/` è intervenuta in seguito e metriche/DOM sono stati riverificati post-registrazione su `bz_report_v2.json` (`#88`).
- Fotogrammi intermedi delle animazioni continue (`FOLLOW`/`GLIDE` su `a` e «Ripiega», oltre a `Rotazione` 3D) in tempo reale: nei test unitari è stato verificato lo stato finale (`foldProgress = 1`) e in CDP gli stati discreti.

---

## 4. Problemi trovati in ordine di gravità

Dopo le correzioni e la verifica finale (`#88`) non restano problemi **bloccanti**, **importanti** o **minori** aperti in `src/renderer/src/sections/recip-brillouin/`. Problemi individuati durante l’audit iniziale e già risolti:

### Importanti (risolti)
1. **Slider `shells` colorato e collegato alla grandezza `a` (`BrillouinSection.tsx:138-151`, `store.ts:101`)**: usava `ParamSlider` con `quantity="a"`, colorandosi di ciano, evidenziando `a`/`G`/`Ω₂` al passaggio del mouse e generando `pulse(['a'])` su `setShells`. Risolto con `SectionSlider.tsx` neutro (`.bz-param-neutral`, nessun `data-q`) e rimozione di `pulse(['a'])` da `setShells`.
2. **Collisioni 2D (`O` vs `1`, etichette vettori), overlay `.bz-chip`/`.bz-areas` sul canvas e scala/punti 3D `SC` (`Brillouin2DView.tsx`, `Brillouin3DView.tsx`, `BrillouinSection.tsx`, `recip-brillouin.css`, `model.ts`)**: `O` (`dx: -11, dy: 12`) e `1` (`[-0.22·minDist, -0.22·minDist]`) si sovrapponevano a `shells = 4` (specie in `rectangular`); le etichette di `k`, `k'`, `G` non evitavano altri testi/bordo; `.bz-chip` e `.bz-areas` coprivano gli angoli del canvas; nello `SC` `R = (h,h,h)` si avvicinava a `Γ` in proiezione con `frame.radius` tarato su `FCC`. Risolto con `layoutBrillouin2DLabels`, fasce flex esterne a `.bz-canvas-wrap`, `scBrillouinPoints` su ottante separato e `frame.radius` per reticolo.
3. **Bug `{,}` sulla 2ª coordinata dei vettori e avvisi KaTeX su `ª` (`BrillouinSection.tsx:48-49, 349`, `formulas.ts:31`, `strings.ts:136`)**: `.replace(',', '{,}')` e `.replace('−', '-')` senza flag `/g` lasciavano `,` e `−` nella seconda coordinata dei vettori dentro `<Tex>`; `ª` in `\text{1ª zona}`, `\text{1ª }` e `$2ª$` generava avvisi `unknownSymbol` di KaTeX in modalità strict. Risolto su tutti i punti (`texVec`, `V_{\text{zona }1}`, `1ª`/`2ª` in HTML).
4. **«Perché» essenziali e rimando a «Celle» assenti dalla guida principale (`strings.ts:127-142`)**: mancavano in `idea`/`parameters`/`tryThis` la derivazione dei piani di Bragg da Laue, il motivo dell’area uguale via ripiegamento a pezzi e $\mathbf k \leftrightarrow \mathbf k + \mathbf G$, la dualità FCC↔BCC per le zone 3D e il collegamento a «Celle: primitiva, convenzionale, Wigner–Seitz». Risolto integrandoli nella guida principale.

### Minori (risolti)
5. **Titoli viste ALL-CAPS, riferimenti di riga (`r. …`), `E33` a schermo, `_` in stringa inutilizzata, refuso grammaticale e wrapping valori 3D (`manifest.ts:29`, `strings.ts`, `BrillouinSection.tsx`)**: risolti convertendo `scene2d.tag` e `scene3d.tag` in sentence-case, sostituendo `r. …` / `E33` con `dispensa, §5 / §13`, rimuovendo `squareBoundsE33`, correggendo `zone mostrate` e adottando `.bz-wrap` per area/volume.

---

## 5. Dubbi e domande per la regia

- Nessun dubbio o blocco aperto sul Passo 8 (`recip-brillouin`): anche il divario di `reviews/gemini/19-brillouin.md` riga 73 (misura esplicita di Vista 1 a `1280×800`) è chiuso e verificato post-registrazione (`viewBodyH = 629,2 px`, `.stage scrollH = 800 px`, `docScroll` `1280×800`).

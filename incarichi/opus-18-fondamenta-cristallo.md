# Incarico 18 — Fondamenta dei capitoli «Cristallografia» e «Reticolo reciproco e diffrazione»

**Due autori in parallelo, su file disgiunti.**
- **18A (fisica)**: esegue solo la parte A. Scrive `physics/lattice.ts`, `structures.ts`, `diffraction.ts` e i loro test, e aggiunge in coda a `physics/constants.ts` e `physics/index.ts`.
- **18B (componenti)**: esegue le parti B, C e D e tocca tutto il resto dei permessi, **mai** `physics/`. Finché 18A non ha finito, nel laboratorio e nell'anteprima della home usa dati scritti a mano: vertici della cella FCC e dell'ottaedro troncato, picchi del Si da `riferimento-formule.md`. Dichiarali con un `// TODO 18A`. La regia ti chiederà di collegarli alla fisica vera quando 18A avrà finito.
- Mentre lavorate entrambi, `npm run typecheck` e `npm test` possono fallire per file a metà dell'altro autore: ignora gli errori fuori dai tuoi file e segnalali nel rapporto. La build la esegue solo la regia. Leggi prima `CLAUDE.md`, `progetto.md` (in particolare «Capitolo 2», «Capitolo 3», «Notazione» e la voce 8 della roadmap) e `materiale/struttura-cristallina/riferimento-formule.md`. Per ogni formula la fonte è `materiale/struttura-cristallina/dispensa.tex`: cita la riga nei commenti e nei test.

Comandi: `export PATH="$PWD/.tools/node/bin:$PATH"`, poi `npm run typecheck`, `npm test`, `npm run build`. Niente `npx`, che si blocca. Per vedere l'app: `node_modules/.bin/electron-vite dev --rendererOnly` sulla porta 5173. Chiudilo alla fine con `pkill -f "electron-vite dev --rendererOnly"`.

## Obiettivo
Preparare tutto quello che serve alle 10 sezioni dei due capitoli, che arriveranno dopo con incarichi separati. Le sezioni saranno scritte da **due autori in parallelo**, uno per capitolo. Per questo dopo di te devono poter lavorare senza toccare file comuni. Al termine di questo incarico:
1. la fisica è completa e testata;
2. i componenti grafici sono pronti e provati in un laboratorio di sviluppo;
3. i due capitoli sono attivi nella home, con le 10 sezioni elencate e non ancora selezionabili.

## Permessi
- **Puoi creare**:
  - `src/renderer/src/physics/lattice.ts`, `structures.ts`, `diffraction.ts` con i loro `*.test.ts`;
  - `src/renderer/src/viz/CrystalViewer3D.tsx`, `viz/LatticeView2D.tsx`, `viz/plot.ts` ed eventuali file di supporto in `viz/`;
  - `src/renderer/src/ui/GuidePanel.tsx`;
  - `src/renderer/src/sections/crystallography.ts` e `sections/reciprocal.ts`;
  - `src/renderer/src/dev/` (laboratorio);
  - le anteprime nuove in `src/renderer/src/home/`.
- **Puoi modificare, solo aggiungendo in coda e senza rompere niente**:
  - `physics/constants.ts`, `physics/index.ts`;
  - `ui/theme.ts`, `ui/theme.test.ts`;
  - `sections/registry.ts`, `src/renderer/src/strings.ts`;
  - `home/HomeScreen.tsx`, `home/strings.ts`, `home/curves.ts` (con il suo test), `home/BandPreviewCanvas.tsx`;
  - eventualmente `App.tsx`, solo per montare il laboratorio in sviluppo.
- **Non toccare**:
  - `viz/Surface3D.tsx`;
  - le cartelle `tight-binding-2d`, `real-bands`, `pseudopotential`: sono legate agli incarichi 15 e 17, in sospeso;
  - i capitoli Fononi (`phonon-*`) e Trasporto (`transport-*`), compresi `transport-common/`;
  - `progetto.md`, `materiale/`, `.claude/`, `incarichi/`, `mockup-quasi-libero.html`.
- Le funzioni private di altri moduli che ti servono vanno duplicate, dichiarandolo nel commento: per esempio la fase del diamante in `pseudopotential.ts:213` o `normalize3` in `phonon3d.ts`.
- **Riusa**, importandoli senza modificarli: `fccReciprocalVectors` e `fccShellCounts` (`pseudopotential.ts`), `CRYSTALS_3D` e `crystalBasisTau2` (`phonon3d.ts`), `kPathFromVertices` (`bandStructure.ts`). In UI: `useCanvasDraw`, `drawMathText`, `placeFreeLabel`, `niceStep`, `withAlpha` (`viz/canvas.ts`); `ParamSlider`, `ToolToggle`, `Stepper`, `PresetMenu`, `Panel` (`ui/controls.tsx`); `useTweened` e `useReducedMotion` (`ui/motion.ts`); `LiveFormula`, `ChartLegend`.
- Nessuna dipendenza nuova: `three` c'è già. Niente commit né push.

## A. Fisica (`physics/`, TypeScript puro, senza React né DOM)
**Regole**:
- unità in Å, Å⁻¹, keV ed eV; angoli in radianti nelle API e in gradi solo nei formatter;
- ogni funzione pubblica ha un test con un numero della dispensa (riga citata) o un limite analitico;
- tolleranze oneste, cioè quelle del numero di cifre che la dispensa riporta;
- in testa a ogni file, un commento che elenca l'API per gli autori delle sezioni.

### `lattice.ts` — reticoli, celle, reciproco, Wigner–Seitz, zone
- **Vettori 2D e 3D**: somma, scalare, prodotto vettoriale (anche lo scalare z in 2D), norma, determinante e inversa 3×3, rotazione 2D. Tipi semplici e immutabili (`readonly [number, number]`, `readonly [number, number, number]` o equivalenti) usati in modo coerente in tutti e tre i file.
- **Reticoli 2D**:
  - costruttore da (|a₁|, |a₂|/|a₁|, φ);
  - `classifyLattice2D`, che restituisce obliquo, rettangolare, rettangolare centrato, quadrato o esagonale, con una tolleranza e con il riconoscimento del «rombico» (|**a**₁| = |**a**₂| con φ qualsiasi) come rettangolare centrato, r. 567–575;
  - punti in una finestra rettangolare o circolare.
- **Reticoli 3D**:
  - SC, BCC e FCC con i vettori delle eq. `bcc` (r. 769) ed `fcc` (r. 783) **così come li scrive la dispensa**;
  - esagonale (eq. `hex`, r. 889: **a**₁ e **a**₂ a 120°);
  - i 14 reticoli di Bravais da (a, b, c, α, β, γ) più la centratura P/I/F/C/R, con la cella convenzionale e i punti di centratura (tabella r. 609–629);
  - angolo tra i vettori primitivi (109,47° e 60°).
- **Celle**:
  - Ω₂ e Ω₃;
  - `cellMultiplicity` (m = V/Ω);
  - conteggio pesato dei punti in una cella: vertice ⅛ o ¼, spigolo ¼ o ½, faccia ½, interno 1, vertice del prisma esagonale ⅙ (r. 447–462). Il conteggio va fatto per poligoni o parallelepipedi qualsiasi, non solo per celle allineate agli assi: serve a «prova a costruire la cella», dove il triangolo vale ½ e il quadratino d×d non è una cella;
  - `isPrimitivePair(M)` con det M = ±1 (r. 304–310).
- **Copertura per traslazione** (per C2): dato un poligono e il reticolo, stabilire se le sue traslazioni **R** coprono il piano senza vuoti né sovrapposizioni. Un criterio sufficiente: area del poligono = Ω₂ e assenza di sovrapposizioni fra il poligono e le copie vicine. Restituire anche vuoti e sovrapposizioni come poligoni da disegnare.
- **Reticolo reciproco**:
  - **b**ᵢ = 2π(**a**ⱼ×**a**ₖ)/(**a**₁·(**a**₂×**a**₃)) e il caso 2D;
  - controllo **a**ᵢ·**b**ⱼ = 2πδᵢⱼ;
  - volume (2π)³/Ω;
  - **G**_hkl e d_hkl = 2π/|**G**_hkl| per qualsiasi cella (r. 1824–1856, 2005–2011).
- **Vicini**: gusci di vicini con numero e distanza (coordinazione).
- **Wigner–Seitz e zone**:
  - WS 2D per intersezione di semipiani (r. 395–402);
  - WS 3D come poliedro convesso, con vertici, facce poligonali ordinate, normale e **G** di origine di ogni faccia, e volume;
  - per il BCC i secondi vicini sono necessari;
  - la stessa funzione applicata al reciproco dà la 1ª zona di Brillouin.
- **Zone di Brillouin 2D** (r. 2310–2390):
  - piani di Bragg **k**·(½**G**) = (½G)²;
  - indice di zona di un punto **k** = 1 + numero di piani di Bragg attraversati dal segmento O → **k**;
  - poligoni di ogni zona fino alla n-esima, per colorarli;
  - ripiegamento **k** → **k** − **G** nella prima zona;
  - aree uguali.
- **Restrizione cristallografica**: 2cos(2π/n) intero ⇒ n ∈ {1, 2, 3, 4, 6} (r. 577–589); per ogni reticolo 2D, gli ordini di rotazione che lo lasciano invariato.

### `structures.ts` — strutture, impacchettamento, Miller
- **Strutture** come reticolo + base, con specie e coordinate frazionarie (tabella r. 1197–1216): SC, BCC, FCC, esagonale semplice, HCP (000, ⅔⅓½), NaCl, CsCl, diamante (000, ¼¼¼), zincoblenda (vettori in ordine diverso dall'eq. `fcc`, r. 1111–1135; dichiaralo), wurtzite con u (r. 1137–1189).
- **Costanti reticolari** delle tabelle (r. 875–880, 994–1135, 946–951 per c/a).
- **Atomi** nella cella convenzionale, contati e disegnati: il diamante ha 18 atomi disegnati e 8 contati.
- **Raggio di contatto e impacchettamento**: f = N·(4/3)πR³/V per SC, BCC, FCC, HCP, esagonale semplice e diamante. Valori: 0,52; 0,68; 0,74; 0,74; 0,37 e 0,60; 0,34.
- **Coordinazione** e c/a ideale √(8/3).
- **Lunghezze dei legami** della wurtzite in funzione di u: tutte √(3/8)·a per u = 3/8.
- **Centro di inversione** (r. 735–741): presente nel diamante, assente nella zincoblenda.
- **Test «È di Bravais?»**: tutti i siti hanno lo stesso intorno per traslazione? Il nido d'ape no, l'HCP no, il CsCl con atomi uguali sì (diventa BCC).
- **Miller**:
  - dalle intercette (anche ∞ e negative) agli indici (hkl), con i passi intermedi (reciproci, mcm, interi più piccoli) per la tabella a quattro passi;
  - la tabella di test è quella a 9 righe di r. 1286–1306, compreso (221) su assi obliqui;
  - [uvw] da due punti;
  - molteplicità delle famiglie cubiche ⟨100⟩ = 6, ⟨110⟩ = 12, ⟨111⟩ = 8 e {hkl};
  - d_hkl con le formule ortogonale, cubica ed esagonale (riepilogo r. 2946+), coerenti con d = 2π/|**G**|;
  - angolo fra [hkl] e la normale a (hkl): zero solo nel cubico.

### `diffraction.ts` — raggi X, Bragg, Laue/Ewald, fattore di struttura, polvere
- **Costanti** in `constants.ts`: `HC_KEV_ANG = 12.39842` (CODATA). La dispensa arrotonda a 12,4; i test usano la tolleranza adatta.
- **Righe Cu e Mo** dalla tabella r. 1528–1540, con intensità 100 : 50 : 20 e soglia K del Cu = 8,98 keV.
- **Tubo e sonde**:
  - λ_min = hc/eV;
  - legge di Moseley 10,2 eV·(Z−1)²;
  - sonde fotoni, neutroni ed elettroni (r. 1410–1420), con la correzione relativistica degli elettroni (r. 1434–1437).
- **Bragg**: θ da (d, λ, n), ordini ammessi nλ ≤ 2d, riflesso (nh nk nl).
- **Ewald 2D**:
  - dato il reticolo reciproco, il vettore **k** (con λ e una direzione) e una rotazione del cristallo, trovare i **G** sul cerchio entro una tolleranza, con **k**′ e 2θ;
  - il disco |**G**| ≤ 4π/λ (r. 2286–2298);
  - con λ tra λ_min e λ_max (Laue policromatico), l'insieme dei **G** raggiunti;
  - polveri: gli anelli |**G**| e i 2θ corrispondenti.
- **Somma reticolare 1D**: sin²(NKa/2)/sin²(Ka/2) con il limite corretto per Ka → 2πm (r. 2152). Test E28: N = 10 dà 100 al picco, poi ≈ 41, poi 0.
- **Fattore di struttura**:
  - S_G = Σⱼ fⱼ e^{−i**G**·**r**ⱼ}, con il **segno della dispensa** (r. 2486), come numero complesso e come fasori per la vista testa-coda;
  - classificazione dei riflessi: permesso, estinto, debole (∝ (f_A − f_B)²) per tutte le strutture della tabella r. 2690–2704, comprese NaCl/KCl, CsCl/CsI e HCP (2h + k = 3n con l dispari);
  - diamante: 8f, 4f(1 ± i), 0.
- **Fattore di forma**:
  - idrogeno analitico f = 16/(4 + G²a₀²)² (E29: ≈ 0,07 a sinθ/λ = 0,5 Å⁻¹; a₀ è già in `constants.ts`);
  - Al: interpolazione monotona dei punti letti dalla figura `fattore_forma_al.tex` (elenco in `riferimento-formule.md`, punto 14), con f(0) = 13. Esporre un flag `fromFigure: true` perché le sezioni lo dichiarino;
  - Al³⁺ con f(0) = 10 solo se ricavabile in modo onesto dalla stessa figura, altrimenti lascialo fuori e scrivilo nel rapporto;
  - G = 4π sinθ/λ.
- **Polvere**:
  - riflessi di una struttura per (a, c, λ): hkl rappresentativo, N, molteplicità, d, 2θ, |S_G|², stato (osservato, estinto, debole);
  - coincidenze raggruppate (511/333);
  - righe Kα1 e Kβ;
  - intensità relativa = |S_G|² × molteplicità (× f² se richiesto). Il fattore di Lorentz-polarizzazione non c'è: la dispensa non lo dà, r. 2890.
- **Indicizzazione cubica**: sin²θ = (λ²/4a²)N, sequenze di N per SC, BCC, FCC e diamante; a = λ√N/(2 sinθ); 2θ = arccos(1 − λ²N/2a²); precisione Δd/d = −cotθ Δθ.

### Test minimi (numeri da `riferimento-formule.md`, «Numeri di riferimento»)
- **Cristallografia**:
  - f = 0,52 / 0,68 / 0,74 / 0,74 / 0,34;
  - coordinazione 6 / 8 / 12 / 12 / 4;
  - c/a = 1,63299;
  - Ω_BCC = a³/2 e Ω_FCC = a³/4;
  - conteggi 1 / 2 / 4, prisma esagonale 3, diamante 8 su 18 disegnati;
  - WS: FCC con 12 facce rombiche e volume a³/4, BCC con 8 esagoni + 6 quadrati e volume a³/2;
  - WS 2D: area = Ω₂ per un obliquo;
  - le 9 righe di Miller;
  - (200) a metà spaziatura di (100).
- **Reticolo reciproco**:
  - **a**ᵢ·**b**ⱼ = 2πδᵢⱼ;
  - il reciproco del FCC coincide con il BCC di lato 4π/a, con volume 4(2π/a)³; il reciproco del BCC ha volume 2(2π/a)³;
  - i **b**ᵢ della tabella r. 1944–1958;
  - E33: nel quadrato 1ª e 2ª zona hanno entrambe area (2π/a)²;
  - indice di zona in punti noti.
- **Diffrazione**:
  - NaCl: 15,9°, 33,1°, ≈ 55°, nessun quarto ordine;
  - λ_min 0,25 / 0,50 / 0,413 Å;
  - Moseley Cu 8,0 keV e Mo 17,1 keV;
  - Si (punto 8): 2θ, d e sinθ di 111, 220, 311, 400, 444; 200 e 222 estinti; 511/333 insieme; Kβ 25,7° e 42,5°;
  - Al: i 2θ del punto 9 al centesimo, sin²θ ×3 = 3 : 4 : 8 : 11 : 12, al massimo 10 picchi (E27);
  - W: i 7 picchi di E25;
  - Mg: d e 2θ di E26;
  - NaCl: E24 e la precisione al punto 12;
  - KBr: E31;
  - somma reticolare: E28;
  - E29 per l'idrogeno.

## B. Componenti grafici (`viz/`, `ui/`)
Stile: lavagna scura piatta, linee sottili e nette, nessun bagliore. **Un colore = una grandezza** e nessun colore esadecimale fuori da `ui/theme.ts`. Transizioni interpolate. `prefers-reduced-motion` rispettato.

### `ui/theme.ts` (con `theme.test.ts`, che impone colori distinti)
- **Riusa**:
  - `a` per il reticolo diretto, **a**ᵢ, a/b/c, **R** e per convenzione G = 2πn/a nei termini di formula;
  - `k` per **k** e Δ**k**;
  - `n` per n(**r**) e n_G.
- **Toni derivati nuovi** in `DERIVED_TONES`:
  - `reciprocal` da `a`, per **b**ᵢ, punti e vettori **G**, zone di Brillouin, ben distinguibile da `a` accanto a esso;
  - `kPrime` da `k`;
  - `dSpacing` da `hkl`.
- **Grandezze nuove** in `QUANTITIES`:
  - `hkl` per indici di Miller, piani e direzioni;
  - `lambda` per λ;
  - `braggAngle` per θ e 2θ (`Theta` è già Debye);
  - `SG` per S_G e l'intensità I ∝ |S_G|²;
  - `fj` per il fattore di forma;
  - `rAtom` per il raggio atomico R e l'impacchettamento.
- **Vincoli sui colori**:
  - tinte lontane da `a` (#58c4dd), `k` (#f4d345) e `n` (#f28482), che compaiono nelle stesse scene;
  - leggibili su #0f1114.
- **Specie atomiche**: una tabella `SPECIES` a parte, con toni **neutri** (chiaro e scuro, per esempio per il catione e l'anione e per i due sottoreticoli A/B). Il colore resta riservato alle grandezze.

### `viz/CrystalViewer3D.tsx` — visore 3D comune (Three.js)
- **Caricamento**: import dinamico di `three`, come fa `Surface3D.tsx:285` (leggilo senza modificarlo, anche per `makeLabelTexture` e per l'orbita fatta a mano).
- **Camera e controlli**:
  - camera **ortografica**;
  - rotazione con il trascinamento e con i tasti freccia, zoom con la rotella o il pinch, pulsante «vista iniziale»;
  - auto-rotazione opzionale, disattivata con `prefers-reduced-motion`.
- **API dichiarativa**: le sezioni passano una scena descritta da dati, ogni oggetto con un `id` stabile. Quando la scena cambia, posizioni, raggi e opacità si **interpolano** per id.
- **Primitive**:
  - sfere (atomo, specie, raggio, opacità, evidenziata);
  - segmenti (spigoli di cella, legami; anche tratteggiati, per quelli nascosti o per i riferimenti);
  - vettori con freccia ed etichetta (sprite di testo, anche matematico semplice: **a**₁, **b**₂, [110]);
  - poligoni piani semitrasparenti (piani di Miller ritagliati dentro la cella, facce);
  - poliedri convessi semitrasparenti con spigoli (WS, zone di Brillouin) con colore per faccia;
  - punti etichettati (Γ, X, L, K, W).
- **Interazione**:
  - hover e clic sugli oggetti con `id` (callback);
  - **maniglie vincolate a una retta** (callback con il parametro lungo la retta), per le intercette di Miller della sezione C5;
  - evidenziazione per grandezza (`highlight: QuantityId | null`), coerente con le formule vive.
- **Misure**: ricordati che `Surface3D` ha avuto un'altezza di 5–38 px. Imposta un'altezza minima esplicita, usa `ResizeObserver` e il devicePixelRatio, e libera le risorse WebGL allo smontaggio. Se WebGL non c'è, mostra un messaggio di ripiego.

### `viz/LatticeView2D.tsx` — vista 2D comune (Canvas, `useCanvasDraw`)
- **Coordinate**: in unità fisiche (Å o Å⁻¹), con adattamento automatico o una finestra fissata dalla sezione; asse y verso l'alto.
- **Livelli**:
  - punti (stile per specie o per gruppo, evidenziati);
  - vettori;
  - poligoni (celle, WS, zone colorate, vuoti e sovrapposizioni);
  - famiglie di rette date da normale, spaziatura e offset, ritagliate alla vista;
  - cerchi e dischi (Ewald);
  - etichette matematiche (`drawMathText`, `placeFreeLabel`);
  - mappa di colore opzionale da una funzione campionata, per n(**r**) ed e^{i**G**·**r**}.
- **Interazione**:
  - **maniglie trascinabili** (estremi di **a**₁ e **a**₂, vettore **k**, vertice di una cella) con callback e aggancio opzionale (angoli 90° e 120°, lunghezze uguali, punti del reticolo);
  - tastiera per le maniglie;
  - hover.
- **Due istanze affiancate** (diretto | reciproco) devono funzionare senza stato condiviso nascosto.

### `viz/plot.ts` (più un piccolo componente `PlotCanvas` se ti è utile)
- Scritto nuovo, sul modello di `sections/transport-common/plot.ts`, che non va toccato.
- `PlotFrame` (rettangolo e intervalli x, y), assi con tacche (`niceStep`) ed etichette, curve, riempimento sotto una curva.
- **Picchi a bastoncino** con etichetta hkl: pieni se osservati, tratteggiati se estinti, grigi per Kβ.
- **Un'unica `drawArrow`**: oggi ne esistono 4 copie nelle sezioni; non toccarle, ma da qui in avanti si usa questa.
- Usi previsti: diffrattogramma I(2θ), somma reticolare, f(sinθ/λ), spettro del tubo, scansione θ:2θ.

### `ui/GuidePanel.tsx`
È la scheda guida in 4 parti: «L'idea», «Come intervengono i parametri», «Cosa provare» e `<details className="panel-details">` con «Dettagli formali» chiuso. Più una nota `.foot` per le fonti esterne o lette dalle figure. Tienila sul modello di `GuidePanel` in `sections/transport-common/ui.tsx` (righe 59–100), con lo hover che accende la grandezza. `RichText` non interpreta il Markdown: niente asterischi nelle stringhe.

## C. Registro, testi, home
- **Registro dei capitoli**:
  - crea `sections/crystallography.ts` e `sections/reciprocal.ts`, ciascuno con le 5 voci del suo capitolo (`component: null`);
  - `registry.ts` le include in `SECTIONS`, `CHAPTERS` e `ALL_CHAPTERS` (con `status: 'active'`, `sectionsCount`, `defaultSectionId` sulla prima sezione);
  - evita gli import circolari: se serve, sposta il tipo `SectionEntry` in un file di tipi;
  - così l'autore di ciascun capitolo toccherà solo il suo file.
- **Id, cartelle e titoli** (gli id sono anche i nomi delle cartelle delle sezioni):
  - `crystallography`, accento `a`:
    - `crystal-bravais-2d` «Reticolo, base e reticoli di Bravais 2D»;
    - `crystal-cells` «Celle: primitiva, convenzionale, Wigner–Seitz»;
    - `crystal-cubic-hcp` «Reticoli cubici ed esagonale compatto»;
    - `crystal-structures` «Reticolo + base: le strutture»;
    - `crystal-miller` «Direzioni e piani: indici di Miller».
  - `reciprocal-diffraction`, accento `k`:
    - `recip-bragg` «Raggi X e legge di Bragg»;
    - `recip-lattice` «Il reticolo reciproco»;
    - `recip-ewald` «Laue ed Ewald»;
    - `recip-brillouin` «Zone di Brillouin»;
    - `recip-structure-factor` «Fattore di struttura e diffrattogramma di polvere».
- **`strings.ts`**:
  - titoli dei capitoli e delle sezioni;
  - `upcoming` resta solo con «Semiconduttori»: correggi gli indici posizionali, cioè `s.upcoming[2]` diventa `[0]` in `registry.ts` e in `HomeScreen.tsx`;
  - aggiorna `footnote` se elenca i capitoli.
- **Home**: due `ActiveChapterCard` al posto dei riquadri «in arrivo».
  - **Reciproco**: anteprima a curve con il diffrattogramma del Si da `diffraction.ts`, via `curves.ts` (`MethodPreviewData`), come fa il Trasporto.
  - **Cristallografia**: una curva non è naturale. Aggiungi a `BandPreviewCanvas` un **callback di disegno libero opzionale**, retrocompatibile, con una miniatura per sezione (reticolo 2D, cella WS, cubo FCC, NaCl, piano di Miller), sullo stile dello schizzo `drawCrystallography` di `UpcomingSketchCanvas`.
  - **Il cursore fermo per 2 s scorre le sezioni**, come negli altri capitoli.
  - Il clic su un capitolo senza sezioni pronte non deve rompere niente: guarda come è stato gestito il caso transitorio dei Fononi.

## D. Laboratorio di sviluppo (`src/renderer/src/dev/CrystalLab.tsx`)
- Si apre solo in sviluppo (`import.meta.env.DEV`) con l'hash `#lab-cristallo` e non compare in produzione. Serve alla regia per verificare i componenti prima delle sezioni.
- **Contenuto, in una pagina**:
  1. `CrystalViewer3D` con la cella FCC, i vettori primitivi, la WS del BCC (ottaedro troncato) e un piano (111) ritagliato nella cella, più una maniglia vincolata su un asse;
  2. `LatticeView2D` doppio: obliquo con **a**₁ e **a**₂ trascinabili | reciproco con **b**ᵢ e le zone di Brillouin 1–3 colorate e un cerchio di Ewald;
  3. il diffrattogramma del Si con `plot.ts`, Kβ compreso;
  4. il `GuidePanel` con testi di prova.

## Criteri di accettazione
- `npm run typecheck`, `npm test` (tutti i test esistenti più i nuovi) e `npm run build` verdi.
- Home: 5 capitoli più Trasporto, con Cristallografia e Reticolo reciproco attivi e le loro anteprime. Nella barra laterale le 10 sezioni nuove sono visibili e grigie. Le sezioni esistenti sono invariate.
- Laboratorio a 1280×800, 1100×800 e 800×700: nessuna vista con altezza ridicola; rotazione, trascinamento e tastiera funzionano; console pulita.
- Nessun file fuori dai permessi è stato toccato (`git status` lo dimostra).

## Rapporto finale (in chat alla regia)
- File creati e modificati.
- API pubblica dei tre moduli di fisica, in breve.
- Test aggiunti, con il numero della dispensa e la riga per ciascuno.
- Colori scelti.
- Scelte e limiti: per esempio Al³⁺, le tolleranze, le duplicazioni dichiarate.
- Cosa resta incerto.
- Dipendenze nuove: nessuna attesa.

# Regole comuni per le sezioni dei capitoli «Cristallografia» (incarichi 19–23) e «Reticolo reciproco e diffrazione» (24–28)

Ogni incarico di sezione rimanda a questo file. In caso di conflitto vale l'incarico della sezione.

## Da leggere prima
`CLAUDE.md`; `progetto.md` («Capitolo 2», «Capitolo 3», «Notazione», «Design visivo», «Meccanismo delle formule vive»); `materiale/struttura-cristallina/riferimento-formule.md`; le righe della dispensa (`materiale/struttura-cristallina/dispensa.tex`) indicate dall'incarico, **lette davvero**; il rapporto dell'incarico 18 (API dei moduli, riassunta in testa a `physics/lattice.ts`, `structures.ts`, `diffraction.ts` e nei componenti `viz/CrystalViewer3D.tsx`, `viz/LatticeView2D.tsx`, `viz/plot.ts`, `ui/GuidePanel.tsx`). Come modello di sezione: `sections/phonon-3d/` (manifest, store, model, formulas, strings, viste, `*Section.tsx`, css).

## Permessi
- Scrivi **solo** nella cartella della tua sezione (`src/renderer/src/sections/<id>/`) e, per una sola riga (il componente al posto di `null`), nel file di registro del tuo capitolo: `sections/crystallography.ts` (filone A) o `sections/reciprocal.ts` (filone B).
- **Non** toccare `physics/`, `viz/`, `ui/`, `home/`, `registry.ts`, `strings.ts` globali, le altre sezioni. Se ti manca una funzione di fisica o un'opzione di un componente comune, **fermati e chiedila alla regia** nel rapporto (o con un messaggio), con la firma che ti servirebbe: un altro autore lavora in parallelo e i file comuni sono congelati. Piccoli calcoli di presentazione (formattazione, interpolazioni, geometria di disegno) possono stare in `model.ts` della sezione.
- Nessuna dipendenza nuova. Niente commit né push. Niente build (la fa la regia): esegui `npm run typecheck` e `npm test`.

## Struttura e stile
- Layout `SectionLayout` (scena al centro, parametri sotto, formula viva e `GuidePanel` a destra). **Al massimo 2 viste principali**; strumenti come `ToolToggle`, mai una terza vista fissa.
- **Formula viva** con `\htmlData{q=…}` sui termini, legata agli slider e agli oggetti in scena (hover → evidenziazione; slider → impulso e valore numerico sotto la formula).
- **Un colore = una grandezza**, solo da `ui/theme.ts` (`QUANTITIES`, `DERIVED_TONES`, `SPECIES` per gli atomi in toni neutri). Nessun colore esadecimale nella sezione.
- **Scheda guida** con `GuidePanel`: «L'idea» (1–2 frasi), «Come intervengono i parametri» (2–4 frasi con i termini colorati), «Cosa provare» (2–3 esperimenti con i preset), «Dettagli formali» chiuso (formule estese, definizioni, errori tipici della dispensa). Una nota `.foot` per ciò che non viene dalla dispensa o è letto da una figura. Niente asterischi Markdown nelle stringhe.
- Tutte le stringhe in `strings.ts` della sezione; identificatori in inglese.
- **Notazione della dispensa**, mai quella delle slide dove la dispensa la corregge (elenco in `riferimento-formule.md`, «Errori delle slide»). Coordinate frazionarie senza virgole (½½½); θ dai piani, ascissa 2θ; Δ**k** = **k**′ − **k**; segno e^{−i**G**·**r**}.
- Ogni cambio di parametro è interpolato; `prefers-reduced-motion` rispettato; nessun ciclo di animazione a riposo.
- **Misure**: nessuno scorrimento della pagina da 1100×800 in su (a 800×700 può scorrere solo la colonna centrale); nessuna vista alta meno di ~240 px a 1100×800; testi mai sovrapposti; console pulita.

## Vincoli di presentazione (dalla revisione di fedeltà della fisica, 02/12)
- **Angoli θ e 2θ sempre con due decimali**: 15,85°, 45,45°… Così ogni valore della dispensa scritto con un decimale torna ancora all'arrotondamento. Per l'esempio del NaCl usa λ = 1,54 Å come la dispensa (r. 1753–1759, r. 2927), non 1,5406, e mostra a₀ con due decimali (5,57 e 5,64 Å).
- **Pesi dei punti nella cella**: per celle che riempiono lo spazio per traslazione, ogni vertice vale ¼ in 2D e ⅛ in 3D, ogni lato o spigolo ½ o ¼, ogni faccia ½ (r. 443–457). Mai i pesi «ad angolo» φ/2π restituiti oggi da `countPointsInPolygon` per i parallelogrammi obliqui. Le frazioni d'angolo vanno bene solo per il triangolo (3×⅙), per il mezzo prisma e per il prisma esagonale (⅙).
- **Cella convenzionale** (per esempio 2d×2d del NaCl 2D): riempie lo spazio con un **sottoreticolo** di traslazioni, quindi verificala con `translationCoverage` sul sottoreticolo. A schermo non deve mai comparire «non è una cella»: la dicitura corretta è «non primitiva, convenzionale (m punti)».
- **`reflectionStatus` = 'weak'**: non tradurlo con «debole». Scrivi «∝ (f_A − f_B)²: si annulla solo se f_A = f_B». Nel CsCl compaiono tutti i riflessi; per KCl e CsI aggiungi «con f uguali il modello dà zero; nel cristallo restano debolissimi».
- **Intensità dei picchi**: sono |S_G|² × molteplicità con f costante. Dichiara accanto al grafico che mancano il calo di f con l'angolo e i fattori geometrici («altezze non in scala», r. 2892–2900). Fa eccezione l'Al con la curva della figura; oltre sinθ/λ = 0,8 Å⁻¹ non ci sono dati e la sezione non deve mostrare NaN né inventare valori.
- **Impacchettamento**: non mostrare f per strutture con due specie (NaCl, CsCl), oppure dichiara «sfere uguali, non raggi ionici». La dispensa le tratta con i raggi ionici (r. 1013–1019, r. 1048–1050).
- **Wurtzite e HCP**: le coordinate ⅔⅓ valgono con qualunque coppia **a**₁, **a**₂ a 120°, non a 60°. Il paragrafo sulla wurtzite usa una coppia diversa dall'eq. `hex`: dichiaralo se mostri i vettori.
- **Laue**: Δ**k** = **G** ⇔ 2**k**·**G** + G² = 0, e 2**k**·**G** = G² vale con −**G**. Ewald usa **k**′ = **k** + **G**, Brillouin **k**′ = **k** − **G**: dichiaralo dove compaiono entrambi.
- **Etichette dei preset**:
  - indica la fonte quando la dispensa dà due valori (NaCl 5,63 o 5,64; W 3,16 o 3,165; Al 4,05, 4,0496 o 4,0495);
  - «Sn grigio», «CuZn (ottone β)»;
  - temperature di gas nobili e alcalini (r. 877–880);
  - due decimali come nelle tabelle;
  - Co, Ti, Be, Zn e GaN hanno solo c/a (e u): non inventare a;
  - CsI «≈ 4 Å»;
  - Mo: soglia K «non data».
- **Simboli**:
  - N = h² + k² + l² (non n, che è l'ordine di Bragg);
  - K_α1, K_α2, K_β;
  - il punto K della zona e il vettore di diffusione **K** vanno tenuti distinti;
  - `reciprocalLattice3D` restituisce i **b**ᵢ nei campi `a1…a3`: etichettali **b**ᵢ;
  - coordinate frazionarie: dichiara se sono riferite ad a, b, c (cella convenzionale) o ad **a**₁, **a**₂, **a**₃;
  - (200) da ½ ∞ ∞, con la nota «piani a spaziatura dimezzata» (r. 1333–1334).

## API aggiunte dopo la revisione (18A, 03/12)
Nomi esatti; i dettagli sono nel commento in testa ai moduli.
- **Conteggio con i pesi della dispensa** (vertice ¼ o ⅛, lato o spigolo ½ o ¼, faccia ½):
  - `countPointsInCell2D(cell, points, origin?)`;
  - `countPointsInCell3D(cell, points, origin?)`;
  - `cellPolygon2D(cell, origin?)`.

  `countPointsInPolygon` e `countPointsInPolyhedron` restano a frazioni d'angolo: usale solo per triangolo e prismi (r. 498, r. 902–906). `atomsInConventionalCell` usa già i pesi di cella.
- **Copertura per traslazione:** `translationCoverage(poly, translations, window?)`. Il secondo argomento è il reticolo delle traslazioni: passa un sottoreticolo per una cella convenzionale.
- **Coordinazione:** `coordinationShell(s, atomIndex?, tolerance = COORDINATION_TOLERANCE = 0.1)` restituisce `{count, distances[{distance,count}], …}`. `coordinationNumber(s, i?, tol?)` usa la stessa tolleranza: HCP reale 12 = 6 + 6, GaN 4 = 3 + 1.
- **Angoli validi:** `validAngleRange(system)` e `cellAnglesValid(params)`, per limitare gli slider.
- **Miller:** `millerFromIntercepts(intercepts, maxDen?)`; con le maniglie usa `maxDen = 12`.
- **Ewald:** `ewaldDefaultTolerance(recip, λ)`, circa 0,25 riflessi attesi per orientazione a caso, a ogni λ.
- **Polveri:** `powderPattern(…, { outOfFigure: 'exclude' | 'mark' })`; i picchi marcati hanno `outOfFigure: true` e intensità 0. Mai NaN.
- **Preset:**
  - `LatticePreset.note` porta le temperature;
  - le etichette sono «Sn grigio» e «CuZn (ottone β)»;
  - Co, Ti, Be, Zn e GaN non hanno `a`;
  - `source` dice quale dei valori doppi è usato.

## Verifica dell'autore
1. `export PATH="$PWD/.tools/node/bin:$PATH"`; `npm run typecheck`; `npm test`.
2. `node_modules/.bin/electron-vite dev --rendererOnly` in background (porta 5173; niente `npx`), apri la sezione e controllala a 1280×800, 1100×800 e 800×700 (misure del DOM e console se hai gli strumenti del browser integrato). Prima di avviarlo controlla se c'è già un server sulla 5173 (`lsof -i :5173`): in quel caso usa quello. **Non chiudere mai il server** e non usare `pkill`: altri autori lavorano in parallelo e lo chiude la regia.
3. Controlla a mano i numeri della dispensa indicati nell'incarico, a schermo.

## Rapporto finale (in chat alla regia)
File creati e modificati (con `git status`), cosa mostra la sezione all'apertura, numeri controllati a schermo, misure alle tre dimensioni, richieste di funzioni comuni mancanti, scelte e limiti, cosa resta incerto.

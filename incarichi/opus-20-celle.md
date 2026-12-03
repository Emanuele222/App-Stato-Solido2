# Incarico 20 — Sezione «Celle: primitiva, convenzionale, Wigner–Seitz» (`crystal-cells`)

Filone A, seconda sezione. Regole comuni: `incarichi/opus-cristallo-regole-sezioni.md`.
**Fonte**: dispensa §5 (r. 352–529). Figure: `ws2d`, `ws3d`, `nacl`, `triangolo`, `parametri`, `vettori_primitivi`.

## Che cosa deve capire lo studente
1. Una cella deve riempire il piano **solo per traslazione**, senza vuoti né sovrapposizioni: il triangolo (½ punto, triangoli capovolti vuoti) e il quadratino di lato d del NaCl 2D (scacchiera: copre metà del piano) **non** sono celle.
2. Cella primitiva = 1 punto (Ω); convenzionale = m punti (V = mΩ); la primitiva non è unica, il suo volume sì; contare i punti con i pesi ⅛, ¼, ½, 1.
3. Wigner–Seitz: costruzione con le bisettrici, è primitiva, ha tutta la simmetria del reticolo; in 3D SC → cubo, FCC → dodecaedro rombico (a³/4), BCC → ottaedro troncato (a³/2, servono i secondi vicini). La stessa costruzione nel reciproco darà la zona di Brillouin (anticipo per il capitolo 3).

## Viste (2)
**Vista 1 — «Prova a costruire la cella» (2D)** (`LatticeView2D`, principale all'apertura):
- motivo NaCl 2D (reticolo quadrato di lato √2·d ruotato di 45°, base Na + Cl, r. 464–494) o un reticolo 2D a scelta (quadrato, esagonale, obliquo);
- menu della forma: **triangolo**, **quadratino d×d**, **rombo** (due triangoli), **quadrato √2·d** (primitivo), **2d×2d** (convenzionale), **cella traslata** (vertici dove non ci sono atomi, ancora valida), **Wigner–Seitz** (calcolata dal vivo); la forma si può spostare trascinandone l'origine;
- pulsante **«Trasla per tutti gli R»**: anima le copie traslate (interpolate, con `prefers-reduced-motion` → istantaneo) e mostra **vuoti** e **sovrapposizioni** colorati (da `lattice.ts`), oppure la spia «copre il piano: è una cella»;
- conteggio a frazioni accanto alla figura: punti reticolari (es. 3×⅙ = ½ per il triangolo, 4×¼ + 1 = 2 per 2d×2d) e atomi Na e Cl; area della forma contro Ω₂. Pesi come la dispensa (r. 443–457): per le forme che tassellano usa la funzione «di cella» che 18A sta aggiungendo a `lattice.ts` (vertice ¼, lato ½); la frazione d'angolo solo per il triangolo (r. 498). Mai i pesi d'angolo di `countPointsInPolygon` su un parallelogramma obliquo.
- **2d×2d**: non tassella con le traslazioni del reticolo dei punti, ma con il **sottoreticolo** {(2d,0),(0,2d)}: «Trasla» usa quel sottoreticolo e la spia dice «non primitiva, convenzionale (2 punti)». Mai «non è una cella».
- Con un reticolo obliquo e la forma WS: costruzione in 4 passi della dispensa (segmenti verso i vicini → bisettrici → regione più vicina all'origine), con area = area del parallelogramma (figura `ws2d`).

**Vista 2 — «Wigner–Seitz in 3D»** (`CrystalViewer3D`):
- reticolo SC, BCC o FCC; poliedro di Wigner–Seitz semitrasparente con le facce colorate per primi e secondi vicini (figura `ws3d`), i vicini evidenziati come sfere piccole, la cella cubica convenzionale a filo;
- numeri: facce (6; 12; 8 + 6), volume (a³; a³/4; a³/2) = Ω; m = V/Ω (1, 4, 2).

## Parametri e preset
Forma della cella, origine, reticolo 2D; reticolo 3D (SC/BCC/FCC), a. All'apertura: NaCl 2D con il **quadratino d×d** selezionato, non ancora traslato (la prima cosa da provare è premere «Trasla» e vedere la scacchiera).

## Formula viva
Ω = |**a**₁·(**a**₂×**a**₃)| (2D: |**a**₁×**a**₂|), V = mΩ, e il conteggio pesato (8·⅛ + 6·½ = 4 ecc.) che si aggiorna con la forma o il reticolo.

## Numeri da controllare a schermo
Triangolo ½ punto; quadratino: copre metà del piano; 2d×2d: 2 punti, 2 Na + 2 Cl, area 4d²; quadrato √2·d: 1 punto; WS 2D di un obliquo: stessa area del parallelogramma; WS FCC 12 facce a³/4; WS BCC 14 facce a³/2.

## Da evitare
Contare interi gli atomi sui vertici; dire che la WS del BCC si fa con i soli primi vicini; confondere la WS del BCC con quella del FCC.

## Aggiornamento dopo la revisione della fisica (02/12)
Leggi la sezione «Vincoli di presentazione» delle regole comuni. Prima di cominciare controlla nel rapporto di 18A (o in testa a `lattice.ts`) i nomi delle funzioni nuove: conteggio «di cella» (pesi ¼, ½, ⅛) e `translationCoverage` con un sottoreticolo di traslazioni.

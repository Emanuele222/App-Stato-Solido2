# Incarico 21 — Sezione «Reticoli cubici ed esagonale compatto» (`crystal-cubic-hcp`)

Filone A, terza sezione. Regole comuni: `incarichi/opus-cristallo-regole-sezioni.md`.
**Fonte**: dispensa §7 (r. 592–741, solo i 14 reticoli e le centrature), §8 (r. 744–880), §9 (r. 884–972). Figure: `cubici`, `primitive_cubiche`, `centrature`, `esagonale`, `hcp`.

## Che cosa deve capire lo studente
1. SC, BCC, FCC: punti per cella (1, 2, 4), vettori primitivi, Ω (a³, a³/2, a³/4), angolo fra i vettori primitivi (90°, 109,47°, 60°), primi e secondi vicini.
2. Numero di coordinazione e frazione di impacchettamento: sfere che si toccano lungo la direzione dei primi vicini (2R = a; 4R = √3a; 4R = √2a) → 0,52; 0,68; 0,74.
3. FCC e HCP sono i due impacchettamenti più compatti (0,74): stessi strati, sequenze ABCABC e ABAB; c/a ideale √(8/3) ≈ 1,633; la HCP non è di Bravais (reticolo esagonale + base 000, ⅔⅓½).

## Viste (2)
**Vista 1 — «Cella e sfere»** (`CrystalViewer3D`, principale):
- menu reticolo: SC, BCC, FCC, esagonale semplice, HCP; cella convenzionale con i punti colorati per posizione (vertici, centro, facce, come nella figura `cubici`, ma con toni neutri o la tinta di `a`, non colori nuovi);
- slider **R/R_contatto** da 0 a 1: le sfere crescono fino al contatto; f e il numero di coordinazione si aggiornano dal vivo (f = N·(4/3)πR³/V);
- interruttori: **primi vicini** e **secondi vicini** di un atomo scelto (segmenti con la distanza: a, √3a/2, a/√2…), **cella primitiva** romboedrica (BCC 109,47°, FCC 60°) con Ω, **conteggio** (8·⅛ + 6·½ = 4 sovrapposto agli atomi tagliati dalla cella).

**Vista 2 — «Impilamento»** (`CrystalViewer3D` o vista 2D dall'alto + 3D piccolo):
- strato A di sfere a contatto (triangolare); pulsanti «aggiungi strato in B» / «aggiungi strato in C»; la sequenza scritta (ABAB… / ABCABC…) e il riconoscimento HCP / FCC; con ABCABC si mostra che la cella FCC compare con la diagonale [111] verticale;
- slider **c/a** (per la HCP) con il valore ideale √(8/3) evidenziato e i segni di Mg 1,62, Co 1,62, Ti 1,59, Be 1,58, Zn 1,86; f al variare di c/a.

**Strumento (non vista fissa) — «I 14 reticoli»**: galleria compatta (menu o griglia piccola nel pannello parametri) dei 7 sistemi con le centrature P/I/F/C/R e i vincoli su a, b, c, α, β, γ (tabella r. 609–629, con la correzione del monoclino α = γ = 90° ≠ β); scegliendo un reticolo, la vista 1 lo mostra. **È la prima cosa da tagliare se il tempo stringe**: fallo per ultimo.

## Parametri e preset
Reticolo, a (Å), R/R_contatto, c/a. Preset con le costanti della dispensa (r. 875–880): FCC Cu 3,61, Al 4,05, Au 4,08, Ar 5,26; BCC Fe 2,87, W 3,16, Na 4,23, Cs 6,05; SC Po (r. 758: se la dispensa non dà a, mostralo senza numero); HCP Mg, Co, Ti, Be, Zn (solo c/a dalla dispensa: a non va inventato, mostra le distanze in unità di a). Etichette di Ar e degli alcalini con la temperatura della dispensa (r. 877–880). Fonte dichiarata per i valori doppi (W 3,16 o 3,165; Al 4,05). All'apertura: FCC (Cu) con le sfere a metà raggio.

## Formula viva
f = N·(4/3)πR³ / V con N, R, V colorati (`rAtom` per R, `a` per V); sotto, la relazione di contatto del reticolo scelto (4R = √2·a ecc.); in vista 2, c/a = √(8/3).

## Numeri da controllare a schermo
f 0,52 / 0,68 / 0,74 / 0,74 al contatto; esagonale semplice 0,60 con c = a; coordinazione 6 / 8 / 12 / 12 (HCP con c/a reale: «12 = 6 + 6» con le due distanze, es. Mg 0,9947a e 1,0000a, dalla `coordinationShells` corretta con la tolleranza fisica; mai «6»); secondi vicini 12 a √2a, 6 ad a, 6 ad a; angoli 109,47° e 60°; Ω a³/2 e a³/4; HCP 6 atomi nel prisma.

## Da evitare
Scrivere f in percentuale («0,74 %» delle slide); chiamare BCC una struttura con due specie; sfere a contatto lungo lo spigolo nel BCC o nel FCC.

## Aggiornamento dopo la revisione della fisica (02/12)
- Leggi «Vincoli di presentazione» nelle regole comuni.
- Coordinazione HCP: usa la versione di `coordinationShells` con la tolleranza fisica, che 18A sta aggiungendo.
- Conteggio nelle celle con la funzione «di cella» (⅛, ¼, ½); il prisma esagonale resta a ⅙ (r. 902–906).
- Galleria dei 14 reticoli: limita gli slider agli angoli validi esportati da `lattice.ts` (trigonale α < 120°).
- L'impilamento ABAB/ABCABC non è in `physics/`: costruiscilo nel `model.ts`, con i siti A, B, C dello strato triangolare.

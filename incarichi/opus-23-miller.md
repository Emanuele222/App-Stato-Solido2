# Incarico 23 — Sezione «Direzioni e piani: indici di Miller» (`crystal-miller`)

Filone A, quinta sezione. Regole comuni: `incarichi/opus-cristallo-regole-sezioni.md`.
**Fonte**: dispensa §11 (r. 1219–1350) e d_hkl (r. 1666; riepilogo: formule ortogonale, cubica, esagonale). Figure: `direzioni`, `miller`, `miller_extra`, `parametri`.

## Che cosa deve capire lo studente
1. Gli indici (hkl) sono i **reciproci** delle intercette ridotti ai più piccoli interi; un indice 0 = piano parallelo a quell'asse; negativi con la barra; (hkl) e (h̄k̄l̄) sono la stessa famiglia.
2. Le quattro parentesi: [uvw] direzione, ⟨uvw⟩ famiglia di direzioni, (hkl) piano, {hkl} famiglia di piani; nel cubico ⟨100⟩ = 6, ⟨110⟩ = 12, ⟨111⟩ = 8.
3. Una famiglia di piani paralleli ed equidistanti contiene tutti i punti; d_hkl = a/√(h²+k²+l²) nel cubico; (200) ha spaziatura metà di (100).
4. [hkl] ⊥ (hkl) **solo nel cubico**: in una cella non cubica la direzione con gli stessi indici non è normale al piano.

## Viste (2)
**Vista 1 — «Dal piano agli indici»** (`CrystalViewer3D`, principale):
- cella (cubica all'apertura) con gli assi a, b, c; **tre maniglie vincolate sugli assi** per le intercette p, q, r (valori agganciati a ±¼, ±⅓, ±½, ±1, ±2, ±3 e ∞ — ∞ con un pulsante per asse, o trascinando oltre il limite); il piano ritagliato dentro la cella (semitrasparente, colore `hkl`), la famiglia di piani paralleli nella cella con la spaziatura d evidenziata (tono `dSpacing`) e la normale;
- **tabella a quattro passi**, aggiornata dal vivo: intercette → reciproci → moltiplicati per l'mcm → (hkl);
- modo inverso: `Stepper` per h, k, l (−3…3) → il piano e le intercette.
- **Direzioni**: interruttore che mostra [uvw] come freccia da P₁ a P₂ (punti scelti fra quelli della cella, o stepper u, v, w), con la famiglia ⟨uvw⟩ e la sua molteplicità.

**Vista 2 — «Famiglie in 2D»** (`LatticeView2D`, più piccola): la famiglia (hk) in un reticolo 2D (figura `miller_extra`: (10), (11), (21)…), con d e la verifica che le rette contengono tutti i punti; utile per vedere lo stesso concetto senza prospettiva. Se lo spazio non basta, rendila uno strumento.

**Strumento — «Cella non cubica»**: slider su b/a, c/a, α, β, γ (o preset tetragonale, ortorombico, esagonale, monoclino); compare l'angolo fra [hkl] e la normale a (hkl), zero solo nel cubico; d_hkl calcolata con la formula generale (`structures.ts`).

## Parametri e preset
Intercette o (hkl); [uvw]; a (Å); cella. Preset dalla tabella r. 1286–1306: (100), (110), (111), (200), (210), (102), (1̄02), (233) dalle intercette 3 2 2, e (221) su assi obliqui. All'apertura: intercette 1 1 1 → (111) nella cella cubica.

## Formula viva
(hkl) = più piccoli interi proporzionali a (1/p, 1/q, 1/r), con p, q, r e h, k, l colorati (`hkl`); d_hkl = a/√(h²+k²+l²) (`dSpacing`, `a`); nel caso non cubico la formula ortogonale o esagonale e l'angolo [hkl]–normale.

## Numeri da controllare a schermo
Le 9 righe della tabella r. 1286–1306; d₂₀₀ = d₁₀₀/2; molteplicità 6 / 12 / 8; [233] ⊥ (233) nel cubico; angolo diverso da zero in una cella tetragonale con c ≠ a.

## Da evitare
Usare le intercette al posto dei reciproci; scrivere i punti tra parentesi tonde (½½½, non (½,½,½)); dire che [hkl] ⊥ (hkl) sempre.

## Aggiornamento dopo la revisione della fisica (02/12)
- Leggi «Vincoli di presentazione» nelle regole comuni.
- `millerFromIntercepts` con le maniglie: passa il denominatore massimo piccolo (12), che 18A sta aggiungendo come parametro opzionale; aggancia comunque le intercette ai valori elencati.
- (200) da ½ ∞ ∞ non va ridotto: nota «piani a spaziatura dimezzata» (r. 1333–1334).
- Cella non cubica: limita gli slider degli angoli ai valori validi esportati da `lattice.ts`.

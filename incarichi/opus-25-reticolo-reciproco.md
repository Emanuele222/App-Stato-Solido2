# Incarico 25 — Sezione «Il reticolo reciproco» (`recip-lattice`)

Filone B, seconda sezione. Regole comuni: `incarichi/opus-cristallo-regole-sezioni.md`.
**Fonte**: dispensa §13, r. 1762–2047: Fourier della densità (r. 1776–1815), reticolo reciproco (r. 1816–1981, tabella r. 1944–1975), reciproco e piani (r. 1982–2047). Figure: `reciproco`, `reciproco_rett`, `onde_reticolari`, `piani_G`.

## Che cosa deve capire lo studente
1. La densità elettronica è periodica, quindi si sviluppa in serie di Fourier n(**r**) = Σ n_G e^{i**G**·**r**}: i vettori **G** ammessi sono quelli con e^{i**G**·**R**} = 1, e formano il **reticolo reciproco**.
2. **b**ᵢ = 2π(**a**ⱼ×**a**ₖ)/Ω con **a**ᵢ·**b**ⱼ = 2πδᵢⱼ; **b**ᵢ ⊥ agli altri due **a**, non parallelo ad **a**ᵢ (salvo nei sistemi ortogonali); il reticolo reciproco ha le proporzioni invertite e cella di volume (2π)³/Ω.
3. Ogni **G**_hkl = h**b**₁ + k**b**₂ + l**b**₃ è perpendicolare ai piani (hkl) e d_hkl = 2π/|**G**_hkl|: il punto (h, k) del reciproco «è» la famiglia di piani (hk) del diretto. **G**_hkl ∥ [hkl] solo nel cubico.
4. SC → SC (2π/a), FCC → BCC e BCC → FCC (lato 4π/a), con volumi (2π/a)³, 4(2π/a)³, 2(2π/a)³.

## Viste (2)
**Vista 1 — «Diretto | reciproco»** (due `LatticeView2D` affiancate, principale):
- a sinistra il diretto con **a**₁ e **a**₂ trascinabili (stesso controllo della sezione C1); a destra il reciproco con **b**₁, **b**₂ ricalcolati dal vivo (tono `reciprocal`), con il riquadro di controllo **a**ᵢ·**b**ⱼ = 2πδᵢⱼ (matrice 2×2 con i numeri) e le aree Ω₂ e (2π)²/Ω₂;
- scelta di **G** = (h, k) cliccando un punto del reciproco o con `Stepper`: nel diretto compaiono le rette (hk), d = 2π/|**G**|, e le creste dell'onda e^{i**G**·**r**} come mappa di colore leggera (figura `onde_reticolari`); la direzione [hk] tratteggiata per mostrare che nell'obliquo non è parallela a **G** (figura `piani_G`).
**Vista 2 — «Cubici in 3D»** (`CrystalViewer3D`): reticolo diretto SC/FCC/BCC (cella e **a**ᵢ) e, con un interruttore, il suo reciproco (punti e **b**ᵢ, cubo convenzionale di lato 4π/a nei casi FCC/BCC), con la tabella dei **b**ᵢ della dispensa (r. 1944–1958) e i volumi.

**Strumento — «Densità come somma di onde»**: n(**r**) di un reticolo 2D con un atomo gaussiano per cella, costruita aggiungendo un guscio di **G** alla volta (slider 0…5 gusci): con pochi **G** la densità è un'onda, con molti si localizza sugli atomi. **Da tagliare se il tempo stringe** (terzo nell'ordine).

## Parametri e preset
**a**₁, **a**₂ (maniglie), (h, k), reticolo 3D. Preset 2D: quadrato, rettangolare (a > b: proporzioni invertite, figura `reciproco_rett`), esagonale (reciproco ruotato di 30°), obliquo della figura `reciproco` (**a**₁ = (1, 0), **a**₂ = (0,4; 0,9) in unità di a). All'apertura: rettangolare con **G** = (1, 0).

## Formula viva
**b**₁ = 2π(**a**₂×**a**₃)/(**a**₁·(**a**₂×**a**₃)) (in 2D la forma ridotta), **a**ᵢ·**b**ⱼ = 2πδᵢⱼ, d_hkl = 2π/|**G**_hkl|. Colori: `a` per **a**ᵢ, tono `reciprocal` per **b**ᵢ e **G** (i termini di formula usano `q('a', …)`), `hkl` per gli indici, `dSpacing` per d.

## Numeri da controllare a schermo
Rettangolare: **b**₁ = (2π/a)x̂, **b**₂ = (2π/b)ŷ; G₁₀ → λ = a, G₂₀ → a/2, G₁₁ → d = ab/√(a²+b²); prodotti **a**ᵢ·**b**ⱼ = 2π o 0; FCC → BCC di lato 4π/a, volume 4(2π/a)³; BCC → FCC, 2(2π/a)³.

## Da evitare
**b**ᵢ ∥ **a**ᵢ nei disegni obliqui; dimenticare il 2π; usare la convenzione dei cristallografi (|**G**| = 1/d); riprendere la tabella delle slide (b_i del FCC sbagliati, volumi scambiati).

## Aggiornamento dopo la revisione della fisica e la sezione R1 (02/12)
- Leggi «Vincoli di presentazione» nelle regole comuni. In particolare, `reciprocalLattice3D` restituisce i **b**ᵢ nei campi `a1…a3`: a schermo etichettali **b**ᵢ.
- **Modello di riferimento:** `sections/recip-bragg/` (R1, già finita) mostra come una sezione di questo capitolo usa `GuidePanel`, `viz/plot.ts`, `PlotCanvas` e lo store.
- **Colore di d nelle formule:** oggi KaTeX accetta solo `data-q` (grandezze) e non i toni. Nelle formule scrivi d con `q('hkl', …)` come ha fatto R1; nel disegno usa il tono `dSpacing`. Se una soluzione comune arriva più tardi, la regia la applicherà a tutte le sezioni.
- **n(**r**) per gusci:** se ti serve una funzione che non c'è in `physics/`, scrivila nel `model.ts` della sezione (somma di Fourier di gaussiane sui gusci di `neighborShells2D` del reciproco), con un test.

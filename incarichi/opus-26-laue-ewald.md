# Incarico 26 — Sezione «Laue ed Ewald» (`recip-ewald`)

Filone B, terza sezione. Regole comuni: `incarichi/opus-cristallo-regole-sezioni.md`.
**Fonte**: dispensa §13, r. 2048–2309 (von Laue r. 2048–2181; condizione di Laue, equivalenza con Bragg, sfera di Ewald r. 2182–2309) e metodi sperimentali (r. 2391–2448). Figure: `laue_geometria`, `laue_intuitiva`, `somma_reticolare`, `bragg_laue`, `ewald`, `polveri_ewald`, `laue_coni`.

## Che cosa deve capire lo studente
1. Con von Laue l'intensità diffusa è I(**K**) ∝ |∫ρ e^{−i**K**·**r**} dV|², **K** = Δ**k** = **k**′ − **k**: ogni atomo aggiunge un fasore e la somma reticolare è grande (N²) solo se **K** = **G**, e il picco è largo ∝ 1/N.
2. Condizione di Laue Δ**k** = **G** ⇔ 2**k**·**G** + G² = 0 ⇔ 2d sinθ = nλ: Laue e Bragg sono **equivalenti** (triangolo isoscele **k**, **k**′, **G** con |Δ**k**| = 2k sinθ); la condizione di Laue non è «più generale».
3. Costruzione di Ewald: **k** termina nell'origine O del reticolo reciproco, sfera (cerchio in 2D) di raggio 2π/λ centrata nella coda di **k**; c'è un fascio diffratto per ogni punto **G** sulla sfera; si raggiungono solo i **G** con |**G**| ≤ 4π/λ (d ≥ λ/2).
4. Con un cristallo fermo e λ fissa di solito non c'è nessun picco: servono la rotazione (cristallo rotante, Bragg–Brentano), uno spettro di λ (Laue) o tanti cristalli orientati a caso (polveri, coni di semiapertura 2θ).

## Viste (2)
**Vista 1 — «Costruzione di Ewald»** (`LatticeView2D` nel reciproco, principale, figura `ewald`):
- reticolo reciproco 2D (quadrato, rettangolare, esagonale, obliquo) ruotabile con uno slider **angolo del cristallo**; vettore **k** (colore `k`) che termina in O, con λ regolabile; cerchio di Ewald e disco limite |**G**| ≤ 4π/λ;
- i punti **G** sul cerchio (entro una tolleranza da `diffraction.ts`) si accendono, con **k**′ (tono `kPrime`), **G** (tono `reciprocal`), il triangolo isoscele e 2θ; elenco dei riflessi attivi con (hk), d e 2θ;
- **modalità** (menu): *monocromatico* (λ fissa, si ruota il cristallo: cristallo rotante), *Laue policromatico* (fascia di cerchi tra λ_min e λ_max: tutti i **G** nella regione colorata diffrangono), *polveri* (anelli di raggio |**G**| intersecati con il cerchio: due fasci simmetrici per anello, che in 3D diventano coni di semiapertura 2θ, figura `polveri_ewald`). Le modalità Laue e polveri sono le ultime da tagliare se il tempo stringe.
**Vista 2 — «Somma reticolare»** (`viz/plot.ts` + barre di fase, figure `laue_intuitiva` e `somma_reticolare`): catena di N atomi con passo a; per ogni atomo una barra (o fasore) di fase e^{−inKa}; slider **K/G** e **N**; curva sin²(NKa/2)/sin²(Ka/2) normalizzata a N² con il cursore; a K = G tutte le fasi allineate, a K = 1,25G si cancellano.

## Parametri e preset
Reticolo reciproco 2D, a (Å), λ (Å, preset Cu Kα1 e Mo Kα1), angolo del cristallo, modalità; K/G, N. All'apertura: quadrato con a e λ scelti in modo da avere **un** riflesso acceso dopo una piccola rotazione (come nella figura `ewald`: raggio 2,6 unità reticolari, **G** = (1,1)).

## Formula viva
Δ**k** = **k**′ − **k** = **G** ⇔ 2**k**·**G** + G² = 0 (con −**G**: 2**k**·**G** = G²) (dispensa r. 2186–2195), con |**k**| = 2π/λ e |Δ**k**| = 2k sinθ; nella vista 2, |Σₙ e^{−inKa}|² = sin²(NKa/2)/sin²(Ka/2). Colori: `k` e `kPrime`, `reciprocal` per **G** (termini `q('a', …)`), `braggAngle`, `lambda`.

## Numeri da controllare a schermo
E28 (N = 10): 100 al picco, ≈ 41, poi 0; con λ > 2d_max nessun riflesso; per ogni riflesso acceso, 2θ coincide con quello di Bragg per lo stesso d.

## Da evitare
Centrare il cerchio in O; scrivere che Laue è più generale di Bragg; mescolare **k**₀/**k** (notazione delle equazioni di Laue) con **k**/**k**′ senza dirlo.

## Aggiornamento dopo la revisione della fisica (02/12)
- Leggi «Vincoli di presentazione» nelle regole comuni.
- La tolleranza di default di `ewald2D` era l'1 % di k e a λ corta accendeva decine di riflessi. 18A la sta legando al reticolo reciproco: usa il default nuovo e controlla che con cristallo fermo e orientazione generica ci siano zero o pochissimi riflessi, come dice la dispensa (r. 2266–2267, r. 2293–2294).
- La modalità Laue policromatica resta l'eccezione voluta.
- Qui **k**′ = **k** + **G**, mentre in Brillouin (sezione successiva) **k**′ = **k** − **G**: dichiaralo nei Dettagli formali.

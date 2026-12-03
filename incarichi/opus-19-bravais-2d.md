# Incarico 19 — Sezione «Reticolo, base e reticoli di Bravais 2D» (`crystal-bravais-2d`)

Filone A (Cristallografia), prima sezione. Regole comuni: `incarichi/opus-cristallo-regole-sezioni.md`.
**Fonte**: dispensa §3 (r. 222–257), §4 (r. 260–349), §6 (r. 532–589), restrizione cristallografica del §7 (r. 577–589 e 683). Figure: `reticolo_base`, `vettori_primitivi`, `nido_ape`, `bravais2d_1…5`, `simmetrie`.

## Che cosa deve capire lo studente
1. Un reticolo è fatto di **punti**, una struttura di **atomi**: struttura = reticolo + base; gli atomi non devono stare sui punti reticolari e l'origine è arbitraria.
2. In 2D ci sono solo **5** reticoli di Bravais: ciò che decide il tipo sono |**a**₁|, |**a**₂| e φ, e il «rombico» non è un sesto tipo ma il rettangolare centrato.
3. La scelta dei vettori primitivi non è unica, ma una coppia è primitiva solo se il parallelogramma non contiene altri punti (det M = ±1); l'area Ω₂ non cambia.
4. Il nido d'ape (grafene) **non** è un reticolo di Bravais: gli intorni di A e B sono ruotati di 180°; è un triangolare con base di 2 atomi.
5. Solo gli ordini di rotazione 1, 2, 3, 4, 6 sono compatibili con un reticolo.

## Viste (2)
**Vista 1 — «Reticolo e base»** (`LatticeView2D`, vista principale all'apertura):
- reticolo con **a**₁ e **a**₂ trascinabili (maniglie con aggancio a φ = 90° e 120° e a |**a**₁| = |**a**₂|); cella primitiva (parallelogramma) evidenziata; etichetta del tipo riconosciuto (`classifyLattice2D`), con la cella convenzionale tratteggiata nel caso centrato;
- interruttore **Base**: 0 (solo punti, crocette), 1 atomo, 2 atomi (posizione del secondo trascinabile in coordinate frazionarie, specie uguale o diversa): la struttura si costruisce copiando la base su ogni punto con la stessa orientazione;
- strumento **Traslazione** (dal prototipo `~/Desktop/Reticolo, base e legami.html`, passo 4): scelto un atomo, il suo intorno (vettori verso i primi vicini) viene copiato su un altro atomo; con la base del nido d'ape l'intorno non coincide (ruotato di 180°) → «non è un reticolo di Bravais»; con un atomo per punto coincide sempre.
- strumento **Rotazione 360°/n** (n = 1…6 con `Stepper`): il reticolo ruota attorno a un punto; se coincide con sé stesso si accende la spia; con n = 5 nessun reticolo coincide e si mostra il vuoto di 36° fra i pentagoni (formula 2cos(2π/n) intero).

**Vista 2 — «Vettori primitivi»** (`LatticeView2D` più piccola o affiancata):
- **a**′₁ = m₁₁**a**₁ + m₁₂**a**₂, **a**′₂ = m₂₁**a**₁ + m₂₂**a**₂ con quattro `Stepper` interi (−2…2); parallelogramma di **a**′₁, **a**′₂ con i punti contati (vertici ¼, lati ½, interni 1, da `lattice.ts`) e la somma; det M e spia «primitiva sì/no»; Ω₂ della coppia contro Ω₂ del reticolo (rapporto = |det M|).
- Preset di coppie della figura `vettori_primitivi`: (**a**₁, **a**₂), (**a**₁, **a**₁+**a**₂) con det = 1, (2**a**₁, **a**₂) con det = 2 (4×¼ + 2×½ = 2 punti).

## Parametri e preset
- |**a**₁| (Å), |**a**₂|/|**a**₁|, φ (anche dalle maniglie); preset reticolo: obliquo, rettangolare, rettangolare centrato (e «rombico»), quadrato, esagonale, **nido d'ape** (grafene: la dispensa dà la distanza fra primi vicini d = 1,42 Å, esercizio a r. 3163, da cui a = √3·d ≈ 2,46 Å; base A + B), NaCl 2D (quadrato di lato √2·d ruotato di 45° con base Na + Cl, r. 464–494, che servirà anche alla sezione C2).
- All'apertura: esagonale con un atomo per punto, vista 1, nessuno strumento attivo.

## Formula viva
**R** = n₁**a**₁ + n₂**a**₂ (eq. `bravais`, r. 267) e Ω₂ = |**a**₁ × **a**₂| (eq. `volume`, r. 364), con det M nella vista 2. Colori: `a` per **a**ᵢ, **R**, Ω₂; il tipo di reticolo come testo.

## Numeri da controllare a schermo
Classificazione dei 5 tipi ai preset; φ = 120° e |**a**₁| = |**a**₂| → esagonale; |**a**₁| = |**a**₂| con φ = 75° → rettangolare centrato; det = 2 → 2 punti; rotazione n = 4 coincide sul quadrato e non sull'esagonale; n = 6 viceversa; n = 5 mai.

## Da evitare
Chiamare «esagonale» il nido d'ape; scrivere che la cella primitiva è unica; suggerire che i vettori primitivi debbano essere ortogonali; colorare il tipo di reticolo con un colore di grandezza.

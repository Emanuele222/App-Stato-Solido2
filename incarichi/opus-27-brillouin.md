# Incarico 27 — Sezione «Zone di Brillouin» (`recip-brillouin`)

Filone B, quarta sezione. Regole comuni: `incarichi/opus-cristallo-regole-sezioni.md`.
**Fonte**: dispensa §13, r. 2310–2390 (più WS del §5, r. 392–431, per il collegamento). Figure: `brillouin`, `ws2d`, `ws3d`, `reciproco`.

## Che cosa deve capire lo studente
1. I **piani di Bragg** sono gli assi dei segmenti O–**G**: **k**·(½**G**) = (½G)²; un'onda con **k** su un piano di Bragg soddisfa la condizione di diffrazione (**k**′ = **k** − **G**).
2. La 1ª zona di Brillouin è la cella di Wigner–Seitz del reticolo reciproco; la n-esima zona si raggiunge attraversando n − 1 piani di Bragg.
3. Le zone hanno forme diverse ma **la stessa area**: ripiegate con traslazioni **G**, ognuna ricopre esattamente la prima.
4. In 3D: 1ª zona del FCC = ottaedro troncato (la WS del BCC), del BCC = dodecaedro rombico (la WS del FCC); punti Γ, X, L, K, W.

## Viste (2)
**Vista 1 — «Zone in 2D»** (`LatticeView2D` nel reciproco, principale, figura `brillouin`):
- reticolo reciproco 2D (quadrato, rettangolare, esagonale, obliquo); slider **gusci di G** (1…4): compaiono i piani di Bragg (rette tratteggiate, tono `reciprocal`), e le zone 1…n colorate (scala di tinte neutre o derivate, non colori di grandezza nuovi) con il loro numero;
- contatore delle **aree**: tutte uguali a (2π)²/Ω₂;
- **k** trascinabile (colore `k`): mostra l'indice di zona e, quando tocca un piano di Bragg, **k**′ = **k** − **G** (tono `kPrime`) e il **G** responsabile;
- pulsante **«Ripiega»**: i pezzi della zona n scelta si traslano (animazione interpolata) dentro la 1ª zona e la ricoprono esattamente (figura `brillouin` c).
**Vista 2 — «Prima zona in 3D»** (`CrystalViewer3D`): FCC → ottaedro troncato, BCC → dodecaedro rombico (e SC → cubo), semitrasparenti, con Γ, X, L, K, W (FCC) o Γ, H, N, P (BCC) etichettati; per il FCC il cammino L–Γ–X–W–K–Γ evidenziato, con il collegamento esplicito alla sezione «Bande dei materiali veri».

## Parametri e preset
Reticolo 2D, a, gusci, **k**; reticolo 3D. All'apertura: quadrato con 3 gusci e **k** nella 2ª zona.

## Collegamenti da mostrare (testo nella scheda, non navigazione automatica)
«Reticolo vuoto e schemi di zona» (ripiegamento delle parabole = ripiegamento delle zone); «Bande dei materiali veri» (cammino nella 1ª zona del FCC); C2 «Celle» (stessa costruzione di Wigner–Seitz).

## Formula viva
**k**·(½**G**) = (½G)² e **k**′ = **k** − **G** (dispensa r. 2323 e 2332); area di ogni zona = (2π)²/Ω₂. Colori: `k`, `kPrime`, `reciprocal` per **G** (termini `q('a', …)`).

## Numeri da controllare a schermo
Quadrato (E33): 1ª zona |k_x|, |k_y| < π/a; 2ª fino a |k_x| + |k_y| < 2π/a; 1ª e 2ª zona di area (2π/a)²; FCC: 14 facce (8 esagoni + 6 quadrati), volume 4(2π/a)³; BCC: 12 facce, volume 2(2π/a)³.

## Da evitare
Scambiare le zone di FCC e BCC (le slide 3D hanno le etichette scambiate, r. 2384); far sembrare la 2ª zona più grande della prima.

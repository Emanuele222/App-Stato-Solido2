# Riferimento rapido — Struttura cristallina, reticolo reciproco e diffrazione

Estratto strutturato da `materiale/struttura-cristallina/dispensa.tex` (dispensa dell'utente «Struttura cristallina», 3520 righe; PDF in `dispensa.pdf`, figure TikZ in `figs/`, generatore `gen_figs.py` solo come riferimento: non eseguirlo).
**Fonte unica per fisica, notazione e numeri dei capitoli «Cristallografia» e «Reticolo reciproco e diffrazione».** In caso di dubbio vale il `.tex`; i numeri di riga sotto si riferiscono a quel file.

---

## Notazione della dispensa

| Grandezza | Simbolo | Note |
|---|---|---|
| Vettori primitivi del reticolo diretto | **a**₁, **a**₂, **a**₃ | grassetto; in 2D solo **a**₁, **a**₂ |
| Spigoli e angoli della cella convenzionale | a, b, c; α (tra b e c), β (tra c e a), γ (tra a e b) | 2D: angolo φ tra **a**₁ e **a**₂ |
| Vettore del reticolo | **R** = n₁**a**₁ + n₂**a**₂ + n₃**a**₃, nᵢ ∈ ℤ | le slide usano anche **T**, **R**_n (r. 274) |
| Volume della cella primitiva | Ω = \|**a**₁·(**a**₂×**a**₃)\|; 2D Ω = \|**a**₁×**a**₂\| | nello sviluppo di Fourier V_c, in von Laue V_cell |
| Cella convenzionale con m punti | V = mΩ | densità di punti m/V = 1/Ω |
| Coordinate frazionarie | **r** = x**a** + y**b** + z**c**, scritte «x y z» senza virgole né parentesi | es. 000, ½½½, ½½0, ⅔⅓½ |
| Frazione di impacchettamento | f (o APF) | è una frazione, non una percentuale |
| Direzione / famiglia di direzioni | [uvw] / ⟨uvw⟩ | negativi con la barra: [1̄1̄0] |
| Piano / famiglia di piani | (hkl) / {hkl} | indici = reciproci delle intercette |
| Distanza interplanare | d_hkl | |
| Vettori primitivi reciproci | **b**₁, **b**₂, **b**₃ | **a**ᵢ·**b**ⱼ = 2πδᵢⱼ |
| Vettore del reticolo reciproco | **G** = ν₁**b**₁ + ν₂**b**₂ + ν₃**b**₃ (r. 1829); per i piani **G**_hkl = h**b**₁ + k**b**₂ + l**b**₃ (r. 2005) | |
| Vettori d'onda | **k** incidente, **k**′ diffuso, \|**k**\| = 2π/λ | |
| Vettore di diffusione | **K** = **k**′ − **k** = Δ**k** (anche **Q**) | |
| Angolo di Bragg | θ, misurato **dai piani**; nei diffrattogrammi l'ascissa è 2θ | |
| Densità elettronica | n(**r**), coefficienti n_G; densità di carica ρ = −e n | |
| Fattore di struttura | S_G (anche S); ampiezza totale F = N_cell S_G | |
| Fattore di forma atomico | f_j | f(0) = Z |
| Somma dei quadrati degli indici | N = h² + k² + l² | |
| Parametro interno della wurtzite | u | ideale 3/8 |

**Simboli che si ripetono con significati diversi** (tenerli separati per sezione):
- k: indice di Miller (hkl) e vettore d'onda **k**;
- f: frazione di impacchettamento e fattore di forma f_j;
- n: ordine di Bragg, interi nᵢ, densità n(**r**) e n_G (e nelle slide anche il numero di piani, r. 1718);
- u: parametro della wurtzite (nel capitolo Fononi è lo spostamento u_n);
- Ω e V_c: stesso volume (cella primitiva) con due nomi;
- Θ_D (Debye, capitolo Fononi) e θ (Bragg).

---

## Convenzioni in conflitto dentro la dispensa (rischio di bug)
1. Nelle equazioni di Laue (r. 2244–2260) l'incidente è **k**₀ e il diffuso **k**; altrove sono **k** e **k**′. Nell'app usare sempre **k**, **k**′ e Δ**k** = **k**′ − **k** = **G**.
2. Brillouin usa **k**′ = **k** − **G** (r. 2332), Laue **k**′ = **k** + **G**: è lecito perché −**G** è nel reticolo reciproco. Dichiararlo dove compaiono entrambi.
3. Fattore di struttura con esponente **e^{−i**G**·**r**_j}** (r. 2486); le slide usano e^{+iQ·r} (r. 2513, 2607). Usare il segno della dispensa.
4. In qualche slide compare la convenzione dei cristallografi, senza 2π e con \|**G**\| = 1/d (r. 2758, 2825). Nell'app sempre d_hkl = 2π/\|**G**_hkl\| e \|**k**\| = 2π/λ.
5. **G**_hkl ⊥ (hkl) sempre; **G**_hkl ∥ [hkl] e [hkl] ⊥ (hkl) **solo nel cubico** (r. 2016–2020, r. 1328–1344); **b**ᵢ ∥ **a**ᵢ solo nei sistemi ortogonali.
6. Estinzione HCP: assenti i riflessi con **2h + k = 3n** e l dispari (r. 2666–2683); le slide scrivono la stessa condizione come h + 2k = 3n con un'altra scelta degli assi.
7. Zincoblenda (r. 1111–1135): **a**₁ = a/2(0,1,1), **a**₂ = a/2(1,0,1), **a**₃ = a/2(1,1,0), in ordine diverso dall'eq. `fcc` (r. 783). Base B₁ = 0, B₂ = ¼(**a**₁+**a**₂+**a**₃).
8. Esagonale: la dispensa usa **a**₁ e **a**₂ a 120° (eq. `hex`, r. 889); Ashcroft–Mermin a 60° (r. 909). Le coordinate frazionarie di HCP e wurtzite valgono solo con la scelta a 120°.

---

## Formule per sezione

### Reticolo, base, Bravais (§3–§4, r. 222–349)
- Struttura cristallina = reticolo + base; gli atomi non devono stare sui punti reticolari; l'origine è arbitraria (r. 245–254).
- **R** = n₁**a**₁ + n₂**a**₂ + n₃**a**₃ (eq. `bravais`, r. 267).
- Coppia di vettori primitiva ⇔ il parallelogramma non contiene altri punti ⇔ **det M = ±1** (r. 304–310). Esempio: (a₁, a₁+a₂) det = 1 primitiva; (2a₁, a₂) det = 2, contiene 4×¼ + 2×½ = 2 punti.
- Nido d'ape: legami dei siti A a 30°, 150°, 270°, dei siti B a 90°, 210°, 330°: intorni ruotati di 180°, quindi non è di Bravais; è un triangolare con base di 2 atomi (r. 326–333). Esagonale ≠ nido d'ape (r. 345).

### Celle (§5, r. 352–529)
- Cella primitiva: 1 punto, volume minimo; Ω₁ = \|**a**₁\|, Ω₂ = \|**a**₁×**a**₂\|, Ω₃ = \|**a**₁·(**a**₂×**a**₃)\| (eq. `volume`, r. 364).
- Cella convenzionale con m > 1 punti: V = mΩ (r. 381–390).
- Wigner–Seitz (r. 392–431): costruzione in 4 passi (bisettrici dei segmenti verso i vicini); primitiva, con tutta la simmetria del reticolo, indipendente dalla scelta dei vettori; per il BCC servono anche i secondi vicini. In 3D: SC → cubo; FCC → dodecaedro rombico (12 facce, volume a³/4); BCC → ottaedro troncato (8 esagoni + 6 quadrati, volume a³/2).
- Conteggio (r. 447–462): vertice ⅛ (3D) o ¼ (2D); spigolo ¼ (3D) o lato ½ (2D); faccia ½; interno 1; vertice del prisma esagonale ⅙.
- «NaCl 2D» (r. 464–494): reticolo quadrato di lato √2·d ruotato di 45°, base Na + Cl; convenzionale 2d×2d con 2 Na + 2 Cl (2 punti, area 4d²); i quadratini di lato d **non** sono celle (coprono metà del piano a scacchiera).
- Triangolo (r. 496–511): contiene 3×⅙ = ½ punto; per traslazione lascia vuoti i triangoli capovolti; due triangoli formano un rombo, che è una cella primitiva.

### Reticoli 2D (§6, r. 532–589)
| Reticolo | Condizioni | Punti nella cella |
|---|---|---|
| obliquo | \|**a**₁\| ≠ \|**a**₂\|, φ ≠ 90° | 1 |
| rettangolare | \|**a**₁\| ≠ \|**a**₂\|, φ = 90° | 1 |
| rettangolare centrato | cella convenzionale a 90° | 2 |
| quadrato | \|**a**₁\| = \|**a**₂\|, φ = 90° | 1 |
| esagonale | \|**a**₁\| = \|**a**₂\|, φ = 120° | 1 |

Il «rombico» è il rettangolare centrato; il «quadrato centrato» è un quadrato di lato a/√2 ruotato di 45° (r. 567–575). Restrizione cristallografica: 2cos(2π/n) intero ⇒ n = 1, 2, 3, 4, 6 (r. 577–589); con n = 5 tre pentagoni fanno 324° e resta un vuoto di 36° (r. 683).

### Reticoli 3D e simmetria (§7, r. 592–741)
- Centrature P, I, F, C (r. 600–607). Sette sistemi, 14 reticoli (tabella r. 609–629): cubico P/I/F, tetragonale P/I, ortorombico P/I/F/C, esagonale P, trigonale R, monoclino P/C, triclino P. «≠» significa «non necessariamente uguale».
- Monoclino: α = γ = 90° ≠ β (la slide scrive «β ≠ 120°», refuso, r. 630). Trigonale: a = b = c, α = β = γ ≠ 90°, < 120°.
- Perché 14 e non 28 (r. 633–639): tetragonale C = P, tetragonale F = I, un «cubico C» perderebbe gli assi di ordine 3.
- Operazioni: inversione, riflessione, rotazione 2π/n, roto-inversione n̄ (r. 646–691). Il cubo ha 3 assi di ordine 4, 4 di ordine 3, 6 di ordine 2.
- Il reticolo ha sempre il centro di inversione; la struttura può non averlo: zincoblenda no, diamante sì (a metà del legame) (r. 735–741).

### Cubici (§8, r. 744–880)
- BCC (eq. `bcc`, r. 769): **a**₁ = a/2(1,1,−1), **a**₂ = a/2(−1,1,1), **a**₃ = a/2(1,−1,1); angolo 109,47° (cos = −⅓); Ω = a³/2.
- FCC (eq. `fcc`, r. 783): **a**₁ = a/2(1,1,0), **a**₂ = a/2(0,1,1), **a**₃ = a/2(1,0,1); angolo 60°; Ω = a³/4; punti 000, ½½0, ½0½, 0½½.
- Contatto delle sfere (r. 828–834): SC 2R = a; BCC 4R = √3·a; FCC 4R = √2·a.
- Tabella dei cubici (r. 848–873):

| | SC | BCC | FCC |
|---|---|---|---|
| punti per cella convenzionale | 1 | 2 | 4 |
| Ω | a³ | a³/2 | a³/4 |
| angolo tra i vettori primitivi | 90° | 109,47° | 60° |
| primi vicini (numero, distanza) | 6, a | 8, √3a/2 ≃ 0,866a | 12, a/√2 ≃ 0,707a |
| secondi vicini | 12, √2a | 6, a | 6, a |
| f | π/6 ≃ 0,52 | √3π/8 ≃ 0,68 | √2π/6 ≃ 0,74 |

- Costanti reticolari (Å, r. 875–880). FCC: Cu 3,61; Ag 4,09; Au 4,08; Al 4,05; Ni 3,52; Pb 4,95; Pt 3,92; Ne 4,43; Ar 5,26; Kr 5,72; Xe 6,20. BCC: Fe 2,87; Cr 2,88; Mo 3,15; W 3,16; V 3,02; Nb 3,30; Ta 3,31; Li 3,49; Na 4,23; K 5,23; Rb 5,59; Cs 6,05. SC: solo il polonio (r. 758).

### Esagonale e HCP (§9, r. 884–972)
- **a**₁ = a x̂, **a**₂ = a(−½ x̂ + (√3/2) ŷ), **a**₃ = c ẑ (eq. `hex`); Ω = (√3/2)a²c.
- Prisma esagonale: 12×⅙ + 2×½ = 3 punti, volume 3Ω; mezzo prisma rombico contiene ½ punto e non è una cella (r. 902–907).
- HCP: ABAB (ABCABC = FCC); base 000 e ⅔⅓½; non è di Bravais (r. 923–944).
- c/a ideale = √(8/3) ≃ 1,633 (r. 946–951). Reali: Mg 1,62; Co 1,62; Ti 1,59; Be 1,58; Zn 1,86.
- Atomi nel prisma: 12×⅙ + 2×½ + 3 = 6. f: HCP π/(3√2) ≃ 0,74; esagonale semplice con lo stesso c ≃ 0,37; con c = a ≃ 0,60 (r. 956–963).

### Strutture (§10, r. 975–1216)
| Struttura | Reticolo | Base | Atomi | Primi vicini | Esempi (a in Å) |
|---|---|---|---|---|---|
| NaCl | FCC | Na 000, Cl ½½½ | 4 + 4 | 6 | LiH 4,08; MgO 4,20; NaCl 5,63; KCl 6,29; KBr 6,59 |
| CsCl | cubico semplice | Cs 000, Cl ½½½ | 1 + 1 | 8 | CsCl 4,11; CuZn 2,94 (anche CsBr, CsI, r. 1050) |
| diamante | FCC | 2 uguali: 000, ¼¼¼ | 8 | 4 | C 3,57; Si 5,43; Ge 5,66; Sn 6,49 |
| zincoblenda | FCC | Zn 000, S ¼¼¼ | 4 + 4 | 4 | ZnS 5,41; GaAs 5,65; ZnSe 5,67; SiC 4,35 |
| HCP | esagonale | 000, ⅔⅓½ | 2 (cella primitiva) | 12 | Mg, Ti, Zn |
| wurtzite | esagonale | Ga 000 e ⅔⅓½; N 00u e ⅔⅓(½+u) | 2 + 2 | 4 | GaN, ZnO |

- NaCl: raggi ionici 1,02 + 1,81 = 2,83 Å contro a/2 = 2,82 Å. CsCl: 1,74 + 1,81 = 3,55 Å contro √3a/2 = 3,56 Å. **Il CsCl non è BCC** (r. 1039–1077).
- Diamante: due FCC spostati di a/4(1,1,1); angolo 109,47°; nel disegno della cella 18 atomi, contati 8×⅛ + 6×½ + 4 = 8; cella primitiva con 2 atomi; f = π√3/16 ≃ 0,34 (2r = √3a/4) (r. 1079–1109).
- Wurtzite: ideale c/a = √(8/3) e u = 3/8, tutti i legami √(3/8)·a ≃ 0,612a; GaN reale c/a ≃ 1,63, u ≃ 0,38 (r. 1137–1189).
- Basi grandi: C₆₀ su FCC; virus dell'afta su BCC (r. 1191–1195).

### Miller (§11, r. 1219–1350)
- [uvw]: **r** = u**a** + v**b** + w**c** ridotto ai più piccoli interi (r. 1228–1247). Esempi: 1½0 → [210]; ½½1 → [112]; da P₁ a P₂ si usa P₂ − P₁. Nel cubico ⟨100⟩ = 6, ⟨110⟩ = 12, ⟨111⟩ = 8 direzioni.
- (hkl): intercette p, q, r → reciproci 1/p, 1/q, 1/r → più piccoli interi (r. 1272–1284).
- Tabella di test (r. 1286–1306):

| Intercette | Indici |
|---|---|
| 1 ∞ ∞ | (100) |
| 1 1 ∞ | (110) |
| 1 1 1 | (111) |
| ½ ∞ ∞ | (200) |
| ½ 1 ∞ | (210) |
| 1 ∞ ½ | (102) |
| −1 ∞ ½ | (1̄02) |
| 3 2 2 | (233) |
| ½ ½ 1 (assi obliqui) | (221) |

- (200) ha spaziatura metà di (100); indice 0 = piano parallelo a quell'asse; (hkl) e (h̄k̄l̄) stessa famiglia (r. 1328–1344).
- Spaziature (r. 1666 e riepilogo): ortogonale 1/d² = h²/a² + k²/b² + l²/c²; cubico d = a/√(h²+k²+l²); esagonale 1/d² = (4/3)(h² + hk + k²)/a² + l²/c².

### Raggi X e Bragg (§12, r. 1353–1759)
- Sonde (λ in Å): fotoni 12,4/E[keV]; neutroni 0,286/√E[eV]; elettroni 12,3/√E[eV] (r. 1410–1420).
- Tubo: λ_min = hc/eV ≃ 12,4/V[kV] Å (r. 1472); le righe dipendono solo dall'anodo e compaiono solo sopra l'energia di legame della shell K (Cu: 8,98 keV), non basta eV > E_Kα (r. 1547–1554). Moseley: E_Kα ≃ 10,2 eV·(Z−1)² (r. 1505).
- Righe (tabella r. 1528–1540; intensità 100 : 50 : 20):

| Anodo | Kα1 | Kα2 | Kβ |
|---|---|---|---|
| Cu | 1,54060 Å (8,05 keV) | 1,54439 Å (8,03 keV) | 1,39222 Å (8,91 keV) |
| Mo | 0,70930 Å (17,48 keV) | 0,71359 Å (17,37 keV) | 0,63229 Å (19,61 keV) |

- Bragg: 2d sinθ = nλ (r. 1649), esiste solo se nλ ≤ 2d; un piano singolo riflette specularmente a ogni angolo (AC = DB, r. 1685); differenza di cammino DE + EF (figura `bragg`). Ordine n sui (hkl) = riflesso (nh nk nl): d_{nh nk nl} = d_hkl/n (r. 1734–1747).
- Picchi intensi e stretti: I ∝ n_piani² (r. 1714–1720).

### Reticolo reciproco (§13, r. 1762–2047)
- n(**r**) = Σ_G n_G e^{i**G**·**r**}, n_G = (1/V_c)∫_cella n(**r**) e^{−i**G**·**r**} dV (eq. `fourier3d`, r. 1798); periodicità ⇒ e^{i**G**·**T**} = 1 (r. 1810). In 1D n_{−p} = n_p* (r. 1790–1795).
- **b**₁ = 2π(**a**₂×**a**₃)/(**a**₁·(**a**₂×**a**₃)) e cicliche; **a**ᵢ·**b**ⱼ = 2πδᵢⱼ (r. 1824–1828); volume della cella reciproca (2π)³/Ω (r. 1856).
- Rettangolare: **b**₁ = (2π/a)x̂, **b**₂ = (2π/b)ŷ, proporzioni invertite (r. 1867–1870). Onde: G₁₀ ha lunghezza d'onda a, G₂₀ a/2, G₁₁ d = ab/√(a²+b²) (r. 1885–1896).
- Reciproci dei cubici (tabella r. 1944–1958): SC → SC di lato 2π/a, volume (2π/a)³; FCC → BCC, **b**₁ = (2π/a)(1,1,−1), **b**₂ = (2π/a)(−1,1,1), **b**₃ = (2π/a)(1,−1,1), volume 4(2π/a)³; BCC → FCC, **b**₁ = (2π/a)(1,1,0), **b**₂ = (2π/a)(0,1,1), **b**₃ = (2π/a)(1,0,1), volume 2(2π/a)³. Il lato del cubo convenzionale reciproco è 4π/a.
- **G**_hkl ⊥ (hkl), d_hkl = 2π/\|**G**_hkl\| (r. 2005–2011); piano (120): **G** = **b**₁ + 2**b**₂ (r. 1986).

### Von Laue, Ewald (§13, r. 2048–2309)
- I(**K**) ∝ \|∫ρ(**r**) e^{−i**K**·**r**} dV\|² (r. 2093–2101).
- Somma reticolare 1D: \|Σ_n e^{−inKa}\|² = sin²(NKa/2)/sin²(Ka/2), massimo N² per K = G, larghezza ∝ 1/N (r. 2152).
- F = N_cell V_cell n_G se Δ**k** = **G** (r. 2172); si misura \|n_G\|, non la fase (r. 2177).
- Laue: Δ**k** = **G** ⇔ 2**k**·**G** + G² = 0; la forma 2**k**·**G** = G² vale per −**G** (r. 2194–2195), che è ancora nel reticolo (r. 2186–2195); \|Δ**k**\| = 2k sinθ, \|**G**\| = 2πn/d (r. 2202–2209). La condizione di Laue **non** è più generale di Bragg: sono equivalenti (r. 2226).
- Equazioni di Laue: Δ**k**·**a**ᵢ = 2πνᵢ; a(cosψ₁ − cosφ₁) = hλ (r. 2244–2260).
- Ewald (r. 2286–2298): **k** termina in O (origine del reticolo reciproco), la sfera di raggio 2π/λ è centrata nella coda di **k**; si raggiungono solo i **G** con \|**G**\| ≤ 4π/λ, cioè d ≥ λ/2.

### Zone di Brillouin (§13, r. 2310–2390)
- Piano di Bragg: **k**·(½**G**) = (½G)² (r. 2323); **k**′ = **k** − **G** (r. 2332).
- La n-esima zona si raggiunge attraversando n − 1 piani di Bragg (r. 2349–2352). Quadrato: 1ª zona \|k_x\|, \|k_y\| < π/a; 2ª fino a \|k_x\| + \|k_y\| < 2π/a (r. 2354–2357). Tutte le zone hanno la stessa area (r. 2372–2379).
- 1ª zona del BCC = dodecaedro rombico (WS del FCC); del FCC = ottaedro troncato (WS del BCC); le slide 3D hanno le etichette scambiate (r. 2381–2389).

### Metodi sperimentali (r. 2391–2448)
- Laue: fascio policromatico = fascio di sfere di Ewald tra λ_min e λ_max; trasmissione o riflessione all'indietro; CaF₂ (a = 5,463 Å): simmetria 4 lungo [100], 3 lungo [111].
- Cristallo rotante e Bragg–Brentano θ:2θ.
- Polveri (Debye–Scherrer): sfera di raggio \|**G**\| ∩ sfera di Ewald = cono di semiapertura 2θ; si perdono le direzioni di **G**.

### Fattore di struttura e di forma (§14, r. 2451–2943)
- F = N_cell S_G (r. 2461); S_G = Σⱼ fⱼ e^{−i**G**·**r**ⱼ} = Σⱼ fⱼ e^{−2πi(ν₁xⱼ+ν₂yⱼ+ν₃zⱼ)}; I ∝ \|S_G\|² (r. 2486).
- fⱼ = ∫ nⱼ(**ρ**) e^{−i**G**·**ρ**} dV (r. 2477); atomo sferico f = 4π∫ n(r) r² sin(Gr)/(Gr) dr, G = 4π sinθ/λ, f(0) = Z (r. 2720–2732).
- Estinzioni (r. 2523–2701):
  - BCC: S = 2f se h+k+l pari, 0 se dispari (mancano 100, 111, 210…).
  - FCC: S = 4f con indici tutti pari o tutti dispari, 0 se misti.
  - Diamante: S = [1 + e^{−iπ(h+k+l)/2}]·S_FCC → 8f (h+k+l = 4m), 4f(1 ± i) (tutti dispari, \|S\|² = 32f²), 0 (h+k+l = 4m+2 o misti); (222) debolissimo per i legami (r. 2591).
  - Zincoblenda: 4(f_A + f_B), 4(f_A ± i f_B), 4(f_A − f_B); ZnS mostra il (200), nel GaAs è debolissimo (r. 2624–2629).
  - CsCl: f_Cs ± f_Cl, tutti i riflessi; CsI (54 e 54 elettroni) somiglia a un BCC: solo (110), (200), (211), (220), (310) (r. 2631–2639).
  - NaCl: 4(f_Na + f_Cl) tutti pari, 4(f_Na − f_Cl) tutti dispari, (110) sempre assente; KCl (18 e 18 elettroni) somiglia a un SC di lato a/2: 200, 220, 222 (r. 2644–2660).
  - HCP: \|S\|² = 4f² cos²[π((2h+k)/3 + l/2)]; assenti 2h + k = 3n con l dispari (r. 2666–2683).
- Indicizzazione cubica: sin²θ = (λ²/4a²)N (r. 2849). Sequenze di N: SC 1, 2, 3, 4, 5, 6, 8, 9 (manca 7); BCC 2, 4, 6, …, 14, 16; FCC 3, 4, 8, 11, 12, 16, 19, 20; diamante 3, 8, 11, 16, 19, 24. a = λ√N/(2 sinθ).
- 2θ = arccos(1 − λ²N/(2a²)) (r. 2909). Precisione Δd/d = −cotθ Δθ (r. 2922).
- Le altezze dei picchi dipendono da \|S_G\|², dal numero di famiglie equivalenti, dal fattore di forma e da fattori geometrici (r. 2890): la dispensa non dà il fattore di Lorentz-polarizzazione.

---

## Numeri di riferimento per test e crosscheck
1. **Cubici e HCP**: f = 0,52 / 0,68 / 0,74 / 0,74 (HCP) / 0,34 (diamante) / 0,37 (esagonale semplice, stesso c) / 0,60 (c = a); coordinazione 6 / 8 / 12 / 12 / 4; c/a = √(8/3) = 1,63299.
2. **Volumi**: Ω_BCC = a³/2, Ω_FCC = a³/4; WS del FCC 12 facce (a³/4), del BCC 14 facce = 8 + 6 (a³/2); reciproci (2π/a)³, 4(2π/a)³, 2(2π/a)³.
3. **Conteggi**: SC 1, BCC 2, FCC 4, prisma esagonale 3 punti (6 atomi HCP), diamante 8 atomi (18 disegnati), NaCl 4 + 4.
4. **Miller**: le 9 righe della tabella sopra.
5. **NaCl e Bragg** (r. 1753–1759, E15): λ = 1,54 Å, d₂₀₀ = 2,82 Å → (200) θ ≃ 15,9°, (400) θ ≃ 33,1°, terzo ordine θ ≃ 55°, quarto inesistente.
6. **Tubo** (E19): λ_min = 0,25 Å a 50 kV, 0,50 Å a 25 kV, 0,413 Å a 30 kV; Moseley Cu 8,0 keV (1,55 Å), Mo 17,1 keV (contro 17,48 della tabella); a 8 kV e a 8,5 kV nessuna riga del Cu.
7. **Elettroni** a 200 kV: λ = 0,00251 nm con correzione relativistica, 0,00274 nm senza (r. 1434–1437).
8. **Si in polvere** (a = 5,431 Å, Cu Kα1 = 1,5406 Å; r. 2876–2890, E21): 111 a 28,4° (d = 3,136 Å, sinθ = 0,2457), 220 a 47,3° (1,920 Å; 0,4012), 311 a 56,1° (1,638 Å; 0,4704), 400 a 69,1°, … 444 a 158,6°; assenti 200 (33,0°), 222 (58,9°), 420, 600/442, 622; 511 e 333 coincidono (N = 27); Kβ (1,392 Å): 111β a 25,7°, 220β a 42,5°.
9. **Al** (a = 4,0496 Å, λ = 1,5406 Å; r. 2905–2915): 38,47° (111), 44,72° (200), 65,10° (220), 78,23° (311), 82,44° (222), 99,08° (400), 112,02° (331), 116,57° (420); sin²θ dei primi cinque 0,1085; 0,1447; 0,2895; 0,3980; 0,4342 → ×3 = 3 : 4 : 8 : 11 : 12 → a = 4,050 Å. E27: N ≤ 27,6, al massimo 10 picchi, ultimo 511/333 a 162,5°, d_min = 0,77 Å.
10. **W** (BCC, a = 3,165 Å, E25): 40,27°, 58,26°, 73,19°, 87,00°, 100,64°, 114,94°, 131,19°; sin²θ in rapporto 1 : 2 : … : 7.
11. **Mg** (HCP, a = 3,21 Å, c = 5,21 Å, E26): d₁₀₀ = 2,780 Å (32,2°), d₀₀₂ = 2,605 Å (34,4°), d₁₀₁ = 2,453 Å (36,6°).
12. **NaCl** (E24): 111 a 27,4°, 200 a 31,7°, 220 a 45,5°; precisione: 2θ = 46° → a₀ = 5,574 Å, 2θ = 45,45° → a₀ = 5,640 Å.
13. **Somma reticolare** (E28, N = 10): 100 al picco, ≈ 41, poi 0.
14. **Fattore di forma**: idrogeno f = 16/(4 + G²a₀²)², ≈ 0,07 a sinθ/λ = 0,5 Å⁻¹ (E29). Al (Z = 13), punti letti dalla figura `fattore_forma_al.tex` (sinθ/λ in Å⁻¹, f): 111 (0,214; 8,96), 200 (0,247; 8,51), 220 (0,349; 7,32), 311 (0,410; 6,66), 222 (0,428; 6,46), 400 (0,494; 5,76), 331 (0,538; 5,31), 420 (0,552; 5,17), 422 (0,605; 4,68), 511 (0,642; 4,35); ≈ 3,2 a 0,8 Å⁻¹; Al³⁺ parte da 10 (r. 2767–2787). **Sono letti da una figura: dichiararlo a schermo.**
15. **KBr** (a = 0,66 nm, E31): d = 0,381; 0,330; 0,233 nm; con Mo 10,7°, 12,3°, 17,5°.
16. **Brillouin, quadrato** (E33): piani k_x, k_y = ±π/a e ±k_x ± k_y = 2π/a; 1ª e 2ª zona hanno entrambe area (2π/a)².
17. **Precisione** (E34, Al, ±0,1° su 2θ): (111) a θ = 19,24° → ±0,010 Å; (422) a θ = 68,73° → ±0,0014 Å.
18. **Sincrotrone** a 2 GeV: γ ≃ 3900, Δφ ≃ 0,26 mrad (r. 1599); E22: Δφ ≃ 0,015°.

---

## Errori delle slide e degli appunti da non reintrodurre
- Monoclino: «β ≠ 120°» è un refuso (r. 630).
- HCP: le slide scrivono «0,74 %» e «0,37 %», ma sono frazioni (r. 956–963).
- Il CsCl non è BCC (r. 1039–1077); la slide «FCC vs BCC» confronta FCC e HCP (r. 1160).
- Diamante: gli appunti di Marsi parlano di «tetragonale» (refuso).
- Wurtzite: le coordinate ⅓⅓ delle slide sono sbagliate se **a**₁ e **a**₂ stanno a 120° (danno legami di 0,39a invece di 0,61a) (r. 1176–1188).
- Le slide scrivono i punti tra tonde; (hkl) indica i piani (r. 1259).
- Sonde: 12,3 keV → 12,4 (r. 1412); «12.600/kV» → 12,4 (r. 1476); le righe crescono come (Z−1)², non come Z (r. 1510).
- Reciproci dei cubici: nella slide i **b**ᵢ del FCC sono sbagliati, quelli del BCC in ordine sbagliato, i volumi scambiati (r. 1963–1973).
- Nella figura delle onde reticolari le slide scambiano a e b (r. 1898).
- La condizione di Laue non è più generale di Bragg (contro gli appunti di Marsi, r. 2226).
- Slide 3D di Brillouin con etichette scambiate (r. 2384).
- Tabella dell'Al: alcuni angoli delle slide sono calcolati da d arrotondati (99,13° per 99,08°; 116,47° per 116,57°) (r. 2915).
- KBr (E31): coefficiente di Moseley 11 → 10,2; λ del Mo «0,7 nm» → 0,071 nm; etichetta (331) → (311).

---

## Figure (`figs/`) e cosa mostrano
`reticolo_base` (punti + base = struttura), `vettori_primitivi` (4 coppie, una non primitiva), `nido_ape` (siti A/B ruotati), `bravais2d_1…5` (i 5 reticoli 2D), `ws2d` (WS di un obliquo e tassellatura), `ws3d` (WS di FCC e BCC), `nacl` (celle 2D giuste e sbagliate), `triangolo`, `parametri` (cella triclina), `centrature`, `simmetrie` (assi di ordine n, vuoto di 36°), `cubici`, `primitive_cubiche`, `esagonale`, `hcp`, `strutture` (NaCl, CsCl, diamante), `diamante_2fcc`, `wurtzite`, `direzioni`, `miller`, `miller_extra`, `lunghezze_onda`, `spettro_x` (Cu a 50, 25, 8,5 kV), `livelli_x`, `diffrattometro`, `bragg`, `bragg_punti`, `bragg_laue` (triangolo **k**, **k**′, **G**), `laue_geometria`, `laue_intuitiva` (K = G, 2G, 1,25G), `somma_reticolare`, `onde_reticolari`, `reciproco` (obliquo **a**₁ = (1, 0), **a**₂ = (0,4; 0,9), reciproco e zona esagonale), `reciproco_rett`, `piani_G`, `ewald` (quadrato, raggio 2,6, **G** = (1,1)), `polveri_ewald`, `laue_coni`, `brillouin` (piani di Bragg, zone 1–4 del quadrato, ripiegamento), `bcc_estinzione`, `fattore_forma_al`, `si_polvere`.

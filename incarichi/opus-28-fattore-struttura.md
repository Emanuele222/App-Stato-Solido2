# Incarico 28 — Sezione «Fattore di struttura e diffrattogramma di polvere» (`recip-structure-factor`)

Filone B, quinta sezione. Regole comuni: `incarichi/opus-cristallo-regole-sezioni.md`.
**Fonte**: dispensa §14, r. 2451–2943: fattore di struttura (r. 2457–2515), estinzioni (r. 2516–2705, tabella r. 2690–2704), fattore di forma (r. 2706–2791), dal diffrattogramma alla struttura (r. 2792–2943); esercizi E21, E24–E27, E29, E34. Figure: `si_polvere`, `bcc_estinzione`, `fattore_forma_al`, `diamante_2fcc`.

## Che cosa deve capire lo studente
1. La **posizione** dei picchi dipende solo dal reticolo (d_hkl), l'**intensità** dalla base: I ∝ |S_G|², S_G = Σⱼ fⱼ e^{−i**G**·**r**ⱼ}.
2. Estinzioni sistematiche: BCC (h+k+l dispari), FCC (indici misti), diamante (anche h+k+l = 4m+2), NaCl (tutti dispari ∝ (f_Na − f_Cl)²; KCl sembra un SC di lato a/2: con f uguali il modello dà zero, nel cristallo restano debolissimi), CsCl (CsI sembra un BCC), HCP (2h + k = 3n con l dispari). Un riflesso permesso dal reticolo può essere cancellato dalla base: il (200) del Si.
3. Indicizzare un cubico: i sin²θ stanno come gli N = h²+k²+l² permessi; la sequenza riconosce SC, BCC, FCC, diamante; a = λ√N/(2 sinθ).
4. Il fattore di forma f(sinθ/λ) parte da Z e cala con l'angolo; i picchi ad alto angolo sono più deboli ma danno a più precisa (Δd/d = −cotθ Δθ).

## Viste (2)
**Vista 1 — «Diffrattogramma di polvere»** (`viz/plot.ts`, principale, figura `si_polvere`):
- I(2θ) a bastoncini con etichetta hkl: osservati pieni, **estinti tratteggiati** (rossi nella figura: qui il tono `SG` attenuato o un tratteggio neutro, non un colore nuovo), Kβ in grigio se attiva;
- menu **struttura** (SC, BCC, FCC, diamante, NaCl, CsCl, zincoblenda, HCP), a (Å) e c (HCP), λ (Cu Kα1 1,5406; Cu Kβ 1,3922; Mo Kα1 0,7093), slider **f_B/f_A** (0…1; con 1 il NaCl diventa un SC di lato a/2, il CsCl un BCC);
- interruttori: **Kβ**, **fattore di forma** (intensità × f²: dichiarare nella `.foot` che per l'Al i valori sono letti dalla figura della dispensa e che il fattore di Lorentz-polarizzazione non è considerato);
- tabella di **indicizzazione** sotto il grafico (compatta): 2θ, sin²θ, rapporti, N, hkl, a ricavato.
**Vista 2 — «Fasori»** (Canvas 2D): per il picco selezionato (clic su un bastoncino) i fasori fⱼe^{−i**G**·**r**ⱼ} degli atomi della base sommati testa-coda (tono `fj` per i singoli, `SG` per la risultante), con |S_G|²; accanto, per il BCC (100) la vista di lato dei piani con gli atomi centrali in opposizione di fase (figura `bcc_estinzione`); per il diamante, i casi 8f, 4f(1 ± i), 0.

**Strumento — «Fattore di forma»**: piccolo grafico f(sinθ/λ) per Al (punti della figura) e H (formula analitica E29), con i riflessi dell'Al segnati sopra.

## Parametri e preset
Preset: **Si** (diamante, 5,431 Å), **Al** (FCC, 4,0496 Å), **W** (BCC, 3,165 Å), **NaCl** (5,64 Å, E24 r. 3209; la tabella di r. 1030 dà 5,63: dichiara la fonte), **KCl** (6,29 Å, f_K ≈ f_Cl), **CsCl** (4,11 Å), **CsI** (SC + base, quasi BCC; la dispensa dice solo «circa 4 Å», r. 1050: usa un valore esterno dichiarato nella `.foot`, oppure mostra il diffrattogramma in unità di a), **Mg** (HCP, 3,21 e 5,21 Å). All'apertura: Si con Cu Kα1, estinti visibili, fattore di forma spento.

## Formula viva
S_G = Σⱼ fⱼ e^{−i**G**·**r**ⱼ} (con `SG`, `fj`), I ∝ |S_G|²; sotto, sin²θ = (λ²/4a²)N oppure 2θ = arccos(1 − λ²N/2a²) per il picco selezionato.

## Numeri da controllare a schermo
Si: 111 28,4°, 220 47,3°, 311 56,1°, 400 69,1°, …, 444 158,6°; 200 (33,0°) e 222 (58,9°) estinti; 511/333 insieme; Kβ 111 a 25,7° e 220 a 42,5°. Al: 38,47°, 44,72°, 65,10°, 78,23°, 82,44°, 99,08°, 112,02°, 116,57°; sin²θ ×3 = 3 : 4 : 8 : 11 : 12 → a = 4,050 Å; al massimo 10 picchi. W: i 7 picchi di E25 con rapporti 1 : 2 : … : 7. Mg: d₁₀₀ 2,780 Å (32,2°), d₀₀₂ 2,605 Å (34,4°), d₁₀₁ 2,453 Å (36,6°). Diamante |S|² = 64f², 32f², 0.

## Da evitare
Segno + nell'esponente; confondere fattore di struttura (base) e fattore di forma (atomo); far credere che le altezze calcolate siano quelle sperimentali (dichiarare cosa manca).

## Aggiornamento dopo la revisione della fisica (02/12)
- Leggi «Vincoli di presentazione» nelle regole comuni.
- **`reflectionStatus` 'weak'** significa «∝ (f_A − f_B)², nullo solo con f uguali»: non scrivere «debole». Il CsCl mostra tutti i riflessi come un cubico semplice (r. 2633–2635); il (100) vale ¼ del (110) con f_B/f_A = 1/3, per esempio.
- **Intensità:** |S_G|² × molteplicità, con f costante oppure f(s) se il fattore di forma è acceso. Dichiara accanto al grafico che mancano i fattori geometrici e che le altezze non sono in scala (r. 2892–2900).
- **Al con il Mo:** oltre sinθ/λ = 0,8 Å⁻¹ non ci sono dati di figura. 18A sta togliendo i NaN; mostra quei picchi come «fuori figura», senza altezza inventata.
- **Angoli** a due decimali. E24: 27,37°, 31,70°, 45,45° (la dispensa scrive 45,5 per doppio arrotondamento). Esempio di r. 2928: a₀ = 5,57 Å con λ = 1,54 e 5,64 Å con λ = 1,5406. La dispensa usa due λ diverse: dichiaralo.
- **CsI:** «≈ 4 Å».
- **Indicizzazione:** N = h² + k² + l², distinto dall'ordine n.

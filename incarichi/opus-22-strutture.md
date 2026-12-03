# Incarico 22 — Sezione «Reticolo + base: le strutture» (`crystal-structures`)

Filone A, quarta sezione. Regole comuni: `incarichi/opus-cristallo-regole-sezioni.md`.
**Fonte**: dispensa §10 (r. 975–1216), più §3 (r. 222–257) e il centro di inversione (r. 735–741). Figure: `strutture`, `diamante_2fcc`, `wurtzite`, `reticolo_base`. Ispirazione: prototipo dell'utente `~/Desktop/Reticolo, base e legami.html`, passi 3–5 (solo idee: lo stile resta quello dell'app).

## Che cosa deve capire lo studente
1. Ogni struttura è **reticolo + base**: NaCl = FCC + (Na 000, Cl ½½½); CsCl = SC + (Cs 000, Cl ½½½) e **non** BCC; diamante = FCC + 2 atomi uguali (000, ¼¼¼), cioè due FCC compenetrati spostati di a/4(1,1,1); zincoblenda = come il diamante con due specie; wurtzite = esagonale + 4 atomi (u).
2. Numero di coordinazione (6, 8, 4, 4, 4) e poliedro di coordinazione (ottaedro, cubo, tetraedro).
3. Contare gli atomi nella cella: il diamante ne mostra 18 ma ne contiene 8 (8·⅛ + 6·½ + 4); la cella primitiva ne ha 2.
4. Il reticolo ha sempre il centro di inversione, la struttura no: il diamante sì (a metà del legame), la zincoblenda no.

## Viste (2)
**Vista 1 — «Costruisci la struttura»** (`CrystalViewer3D`, principale):
- menu **reticolo** (SC, FCC, esagonale) e **base** (preset NaCl, CsCl, diamante, zincoblenda, wurtzite, HCP, oppure modifica: specie A/B e coordinate frazionarie del secondo atomo fra 000, ½½½, ¼¼¼ e, per la wurtzite, slider **u** da 0,30 a 0,45 con il valore ideale 3/8);
- interruttori: **due sottoreticoli** (toni neutri chiaro e scuro, per mostrare i due FCC compenetrati), **poliedro di coordinazione** di un atomo scelto (semitrasparente, con i legami e la loro lunghezza), **conteggio** nella cella (atomi disegnati contro contati);
- nel caso wurtzite: lunghezze dei legami al variare di u (tutti uguali √(3/8)·a ≈ 0,612a solo per u = 3/8 e c/a ideale) e la nota sulle coordinate ⅓⅓ errate delle slide (r. 1176–1188).

**Vista 2 — «Che cosa resta uguale»** (strumenti sulla stessa scena o piccola vista accanto):
- **«È di Bravais?»**: con il test di traslazione degli intorni (da `structures.ts`); CsCl con atomi uguali → diventa BCC (cambia l'etichetta); NaCl con atomi uguali → SC di lato a/2;
- **centro di inversione**: inversione attorno al punto medio di un legame, animata; nel diamante gli atomi ricadono su atomi, nella zincoblenda le specie si scambiano.

## Parametri e preset
Struttura, a (Å), u. Preset con le costanti della dispensa (con la riga di origine quando la dispensa dà due valori): NaCl 5,63 (tabella r. 1030; E24 usa 5,64), KCl 6,29, MgO 4,20, LiH 4,08, KBr 6,59; CsCl 4,11, CuZn 2,94; C 3,57, Si 5,43, Ge 5,66, Sn grigio 6,49; CuZn come «CuZn (ottone β)»; ZnS 5,41, GaAs 5,65, ZnSe 5,67, SiC 4,35; GaN wurtzite (c/a ≃ 1,63, u ≃ 0,38, r. 1156; se la dispensa non dà a, mostrala in unità di a). All'apertura: diamante (Si), cella convenzionale, conteggio attivo.

## Formula viva
**r** = **R** + coordinate frazionarie della base (con **R** = n₁**a**₁ + n₂**a**₂ + n₃**a**₃), più la riga del conteggio (8·⅛ + 6·½ + 4 = 8) e, per la wurtzite, la lunghezza del legame in funzione di u.

## Numeri da controllare a schermo
Coordinazione 6 / 8 / 4 / 4 / 4; atomi 4 + 4, 1 + 1, 8, 4 + 4, 2 + 2; raggi ionici NaCl 2,83 contro a/2 = 2,82 Å e CsCl 3,55 contro √3a/2 = 3,56 Å; diamante f = 0,34; wurtzite legami 0,612a con u = 3/8; GaN (u = 0,38) coordinazione «4 = 3 + 1» con le due distanze (0,6096a e 0,6194a), mai «3».

## Da evitare
Chiamare BCC il CsCl; usare colori di grandezza per le specie; coordinate ⅓⅓ con vettori a 120°.

## Aggiornamento dopo la revisione della fisica (02/12)
- Leggi «Vincoli di presentazione» nelle regole comuni.
- **Impacchettamento:** non mostrare f per NaCl e CsCl. Se lo mostri, scrivi «sfere uguali, non raggi ionici»: la dispensa confronta i raggi ionici con a/2 e √3a/2 (r. 1013–1019, r. 1048–1050), e quello è il confronto da mostrare.
- **Wurtzite:** **a**₁, **a**₂ a 120°; le coordinate ⅔⅓ valgono con qualunque coppia a 120°. Se mostri i vettori, dichiara che il paragrafo della dispensa usa una coppia diversa dall'eq. `hex`.
- **Coordinazione:** usa la `coordinationShells` con la tolleranza fisica, che 18A sta aggiungendo.
- **Conteggio:** usa la funzione «di cella» (⅛, ¼, ½), non i pesi d'angolo di `atomsInPolyhedron` sulle celle oblique.

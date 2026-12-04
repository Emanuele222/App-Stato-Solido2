# Incarico Gemini 20 — completare i capitoli «Cristallografia» e «Reticolo reciproco e diffrazione»

La regia (Claude) ha finito i crediti: da qui il lavoro passa a te. **Esegui un passo alla volta**, nell'ordine; l'utente ti dice quale passo fare. Ogni passo si chiude con un rapporto in `reviews/gemini/20-<n>-<nome>.md` (struttura di `AGENTS.md`).

## Regole valide per tutti i passi
- Leggi una volta `AGENTS.md`, `CLAUDE.md`, `incarichi/opus-cristallo-regole-sezioni.md` (regole del capitolo, «Vincoli di presentazione», «API aggiunte dopo la revisione») e `incarichi/gemini-18-cubici-hcp.md` (le «Differenze» lì elencate valgono per ogni sezione: niente `physics/`, `ui/`, `viz/`; registrazione nel file del capitolo solo con le proprie due righe).
- Fonte: `materiale/struttura-cristallina/dispensa.tex` e `riferimento-formule.md`. Le righe citate negli incarichi vanno lette.
- **Server**: controlla `lsof -nP -iTCP:5173 -sTCP:LISTEN`. Se non c'è, avvialo tu (`export PATH="$PWD/.tools/node/bin:$PATH"; node_modules/.bin/electron-vite dev --rendererOnly`, niente `npx`) e chiudilo a fine passo.
- Prima di consegnare un passo: `npm run typecheck`, `npm test`, `npm run build` verdi; browser a 1280×800, 1100×800, 800×700 (nessuno scorrimento della pagina da 1100×800, viste ≥ ~240 px, testi mai sovrapposti, console pulita).
- **Decisioni già prese dalla regia dopo le revisioni (valgono per tutte le sezioni):** titoli delle viste con sola iniziale maiuscola; nessun riferimento di riga della dispensa a schermo (scrivi «dispensa, §N» o il nome della figura); pedici veri a schermo, mai «_»; nessuno slider con il colore di una grandezza che non controlla; i «perché» essenziali nella guida principale, non solo nei «Dettagli formali»; etichette mai sovrapposte anche agli estremi degli slider; d nelle formule con `q('hkl', …)` e nel disegno lo stesso colore; angoli θ e 2θ con due decimali; virgola decimale nel TeX scritta `{,}`; nessuno spazio prima di «°».
- Se trovi lavoro a metà di un altro autore (Opus si è fermato per i crediti), **non buttarlo**: leggilo, tienilo se funziona, completalo.

## Passo 0 — stato iniziale (prima di tutto)
L'app al momento potrebbe non caricarsi: `recip-bragg` ha correzioni a metà, `crystallography.ts` importa `crystal-cubic-hcp` (incarico 18, forse incompleto) e `reciprocal.ts` importa `recip-brillouin` (incarico 19). Esegui `npm run typecheck`, elenca gli errori e a quale cartella appartengono. Se una cartella registrata non esiste o non compila e non la stai completando in questo passo, rimetti temporaneamente `component: null` e togli l'import nel file del capitolo. Rapporto breve: `reviews/gemini/20-0-stato.md`.

## Ordine dei passi
| Passo | Cosa | Cartella | Incarico di contenuto |
|---|---|---|---|
| 1 | Correzioni a «Raggi X e legge di Bragg» (R1) | `recip-bragg/` | Appendice A qui sotto |
| 2 | Correzioni a «Reticolo, base e reticoli di Bravais 2D» (C1) | `crystal-bravais-2d/` | Appendice B qui sotto |
| 3 | Finire «Celle: primitiva, convenzionale, Wigner–Seitz» (C2): Opus l'ha lasciata a metà | `crystal-cells/` | `opus-20-celle.md` |
| 4 | Finire «Reticoli cubici ed esagonale compatto» (C3), se non è già consegnata | `crystal-cubic-hcp/` | `gemini-18-cubici-hcp.md` |
| 5 | «Reticolo + base: le strutture» (C4) | `crystal-structures/` | `opus-22-strutture.md` |
| 6 | «Direzioni e piani: indici di Miller» (C5) | `crystal-miller/` | `opus-23-miller.md` |
| 7 | «Laue ed Ewald» (R3): non ancora iniziata | `recip-ewald/` | `opus-26-laue-ewald.md` |
| 8 | «Zone di Brillouin» (R4), se non è già consegnata | `recip-brillouin/` | `gemini-19-brillouin.md` |
| 9 | «Fattore di struttura e diffrattogramma di polvere» (R5) | `recip-structure-factor/` | `opus-28-fattore-struttura.md` |
| 10 | Ritocchi ai file comuni | `viz/`, `ui/`, `strings.ts`, registri | `opus-29-ritocchi-comuni-cristallo.md` (solo quando nessun altro lavora; qui sì puoi toccare quei file, e solo quelli) |

La sezione «Il reticolo reciproco» (R2, `recip-lattice/`) è finita e non ha ancora avuto le revisioni: non toccarla.

---

## Appendice A — correzioni a R1 «Raggi X e legge di Bragg» (`sections/recip-bragg/`)
Dalle revisioni grafica e studente. I numeri sono già giusti: non cambiarli. Opus aveva cominciato queste correzioni: controlla cosa è già fatto.

**Bloccanti**
1. Slider V del tubo: oggi `quantity="lambda"` e accende λ, raggi, formula, guida. Rendilo neutro; al massimo il passaggio su V evidenzia il solo marcatore λ_min.
2. Figura di Bragg con d piccolo: la scala è fissa su d = 4,5 Å e con d = 1–2 Å le etichette A, B, θ, C, D, d, E, F, 2θ si sovrappongono. La scala segue d (interpolata) con d·scala ≥ ~60 px; sotto soglia nascondi le lettere secondarie e porta «DE + EF = 2d sinθ» fuori dalla figura.

**Importanti (grafica)**
3. d nella scena in colore chiaro `dSpacing`, nella formula viola `hkl`: usa lo stesso colore della formula per CE, «d» e «2d». Passaggio su d: accendi la fascia fra i piani; su θ: riempi lo spicchio dell'angolo.
4. Scansione: etichetta del cursore come targhetta in alto; etichetta del picco spostata di lato se il cursore è vicino; «piani indipendenti» a sinistra; «n = 0» accanto al suo picco o tolto; il cursore non supera il fondo scala.
5. Tubo: etichette sopra la punta vera (continuo + riga); asse y che contiene il picco del Cu a 50 kV; «K_α1,2» unica se le righe distano < ~6 px; a 8,5 kV etichette di λ_min e Moseley separate; a 5 kV λ_min non tagliata.
6. Clic su Kα: se due righe sono più vicine del raggio di clic vince la più intensa (Kα1).
7. θ ≥ 50°: raggi troncati sotto i bottoni «Ordini»; abbassa C al 40–45 % dell'altezza o sposta i bottoni.
8. Tendina «Sorgente» tagliata a 800×700: etichette più corte.
9. Nessun a capo dentro «(14 0 0)» né «scarto … λ»; nessuna riga che inizia con «·»; elenco degli ordini compatto con il Mo.
10. Legenda A, B, A + B in «onde in uscita».
11. Interpola V, N_p (curva) e il cambio di anodo (dissolvenza).

**Importanti (contenuto, nella guida principale)**
12. Perché λ ~ 1 Å: la luce visibile (~5000 Å) non dà nessun ordine con d di qualche Å; servono fotoni di ~12 keV (λ[Å] ≃ 12,4/E[keV]).
13. Riflesso (400): con n = 2 mostra i piani intermedi a d/2 tratteggiati («ordine 2 su (200) = ordine 1 su (400)»), con n = 3 a d/3.
14. Perché i picchi si stringono con N_p: fuori dall'angolo le fasi dei piani crescono di poco da un piano all'altro e su tanti piani si cancellano.
15. Gli 8,5 kV: le righe nascono solo se si strappa un elettrone dalla shell K (Cu 8,98 keV); Kα = L→K, Kβ = M→K.
16. Z (Moseley): stima per un anodo qualsiasi, la linea tratteggiata, non l'anodo del tubo.
17. Dettagli: «AC = DB = AB cosθ» usa lettere già usate nella scena; rinominale (P, Q).

**Minori**
18. Nessun riferimento di riga a schermo; togli «Kramers» o introducilo.
19. Guida: 2θ = 31,69° (λ = 1,54 Å), non 31,70°.
20. «Piani» (tendina) → «Famiglia»; stepper → «Numero di piani Nₚ»; cambiare solo λ non trasforma la famiglia in «Liberi (d modificato)».
21. Pedici veri ovunque (Nₚ, λₘᵢₙ), anche nei titoli e nei tooltip.
22. Titoli delle viste con sola iniziale maiuscola.
23. λ con gli stessi decimali in slider e formula; «9,00°» senza spazio; larghezza fissa del numero dello stepper.
24. «Fase» → «differenza di cammino / λ» (o φ = 2π·2d sinθ/λ); senza ordini possibili niente «(n = 1)».
25. Hover: I_max = Nₚ² I_piano accende lo stepper Nₚ; d_{nh nk nl} = d_hkl/n reagisce.
26. Slider θ: passo da tastiera 0,25–0,5°.
27. Punte di freccia anche sui raggi incidenti; nome accessibile corto per «Tubo a raggi X».
28. Nₚ iniziale 8–10.
29. Mo verso 180°: sfuma la curva oltre l'ultimo ordine ammesso o aggiungi una nota.

Verifica specifica: nessuna sovrapposizione con d = 1, 2 e 2,82 Å, θ = 9° e 55°, tubo Cu e Mo a 5, 8,5 e 50 kV.

---

## Appendice B — correzioni a C1 «Reticolo, base e reticoli di Bravais 2D» (`sections/crystal-bravais-2d/`)
Dalle revisioni grafica e studente. Nessun numero sbagliato. Opus potrebbe aver cominciato: controlla cosa è già fatto.

**Bloccante**
1. Etichette dei vettori sotto atomi, maniglie e pesi (vista 2 esagonale (2a₁, a₂): di a′₂ resta una «a»; vista 1 con NaCl e nido d'ape: a₁, a₂, R sopra gli atomi). Etichette a metà freccia, spostate verso l'esterno della cella; pesi ¼, ½, 1 verso il baricentro; etichette disegnate per ultime evitando punti, maniglie e altre etichette; atomi più piccoli (oggi 0,13·a). Verifica a 800×700 con esagonale (2a₁, a₂), quadrato (a₁, a₂), M = [[1,0],[2,1]], nido d'ape, NaCl.

**Importanti**
2. Il nido d'ape non va intitolato «Reticolo esagonale»: con una base il titolo parla della struttura («Nido d'ape: non di Bravais», sotto «reticolo dei punti: esagonale + base di 2 atomi»); in generale «Reticolo dei punti: …».
3. Tipo che segue la base: con 2 atomi uguali in 00 e ½½ indica il reticolo vero (rettangolare → rettangolare centrato; quadrato → quadrato ruotato di 45°, il «quadrato centrato» della dispensa), calcolato riducendo il reticolo della struttura e classificandolo con `classifyLattice2D`.
4. Rotazione con una base: con nido d'ape e n = 6 oggi «coincide». Nascondi gli atomi quando la Rotazione è attiva (oppure ruota la struttura intera e giudica gli atomi); la spia dice «ruota il reticolo dei punti, non la struttura».
5. Primo «Cosa provare»: «Trascina l'atomo fuori dalla crocetta: le crocette restano, gli atomi si spostano tutti insieme» (o atomo iniziale leggermente fuori dal punto).
6. Restrizione cristallografica nella guida principale: la rotazione nella base del reticolo è una matrice intera, quindi 2cos(2π/n) è intero; condizione necessaria, non sufficiente (quadrato con n = 6); i pentagoni lasciano un vuoto di 36°. Stepper fino a 8.
7. Traslazione: nascondi le maniglie della base; etichetta A e B (o Na e Cl) almeno nella cella d'origine; copie più spesse, vettori propri più tenui, «T» fuori dall'atomo; legenda «tratteggio = intorno copiato»; tratteggio della copia diverso da quello della cella convenzionale.
8. Riquadro del tipo e spia con sfondo opaco o fascia libera in alto.
9. Barra dei comandi in posizione fissa in entrambe le viste, con lo spazio dello stepper n già riservato.
10. n = 5: nascondi i cerchietti ruotati, attenua reticolo e cella, pentagoni nel colore del testo e più spessi.
11. Formula viva: un effetto per termine (R mostra un esempio 2a₁ + a₂ nella scena; Ω₂ riempie la cella; a₁ e a₂ accendono solo il proprio vettore e slider); φ con un solo trattamento (neutro anche nello slider, oppure colorato ovunque) e un arco nella scena.

**Minori**
12. Virgole nel TeX con `{,}` («0,618», non «0, 618»).
13. Cella convenzionale del rettangolare centrato che contiene il rombo primitivo.
14. Crocette anche nella vista 2.
15. Legami sottili neutri fra primi vicini con 2 atomi nella base.
16. Etichette m₁₁… più grandi o tolte; pesi a 13–14 px; «primitiva ⟺ det M = ±1» su una riga sua.
17. Niente spazio prima di «°»; altezza minima fissa della riga «Punto»; suggerimento in alto più leggibile; coordinate della base come «(0,23; 0,22)», spiegate una volta come frazionarie rispetto ad a₁, a₂; con «+» il secondo atomo riappare in ½½.
18. Togli «(eq. bravais)» e ogni riferimento di riga; obliquo «φ ≠ 90° e |a₁| ≠ |a₂|»; spiega una volta che 60° e 120° sono lo stesso esagonale.
19. Titoli delle viste con sola iniziale maiuscola.
20. Controlla che il tasto «r» non apra un'altra sezione per colpa di questa sezione; se la scorciatoia è della shell, segnalalo nel rapporto.

Verifica specifica: casi del punto 1, più nido d'ape con Traslazione e Rotazione n = 5 e 6.

---

## Dopo l'ultimo passo (per l'utente)
Quando avrai di nuovo crediti Claude: la regia rilancia i revisori (`critico-grafico`, `studente`, poi `revisore-fisica` e `fedelta-corso` a fine capitolo) sulle sezioni consegnate, aggiorna la roadmap in `progetto.md` e fa la build finale.

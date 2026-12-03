# Incarico Gemini 19 — sezione «Zone di Brillouin» (`recip-brillouin`)

Da eseguire **dopo** la consegna dell'incarico Gemini 18 (una cosa alla volta, `AGENTS.md`).

**Ruolo: autore di sezione.**
- Scrivi solo in `src/renderer/src/sections/recip-brillouin/`, più due righe in `src/renderer/src/sections/reciprocal.ts`: l'import del componente e `component: …` al posto di `null` nella voce `recip-brillouin`.
- **Non** scrivere in `physics/`: in questi capitoli la fisica è congelata e rivista. Le funzioni che ti servono esistono già in `physics/lattice.ts`:
  - `reciprocalLattice2D` e `braggLines2D`;
  - `brillouinZoneIndex2D`, `brillouinZones2D`, `foldToFirstZone2D`, `foldPolygonToFirstZone2D`: prendono il reticolo **reciproco**;
  - `firstBrillouinZone2D/3D`: prendono il reticolo **diretto**;
  - `fccBrillouinPoints` e `fccBrillouinPath`.

  Se ti manca un calcolo, mettilo nel `model.ts` della sezione con un test.
- Non toccare `ui/`, `viz/`, `home/`, `registry.ts`, `strings.ts` globale, né le altre sezioni.

## Il contenuto è già scritto
Leggi, in quest'ordine:
1. `AGENTS.md`, `CLAUDE.md`, e in `progetto.md` le parti «Capitolo 3 — Reticolo reciproco e diffrazione», «Notazione», «Design visivo» e «Meccanismo delle formule vive».
2. `incarichi/opus-cristallo-regole-sezioni.md`: regole comuni del capitolo (struttura, stile, misure, «Vincoli di presentazione», «API aggiunte dopo la revisione»). Valgono per te come per Opus, salvo le differenze elencate qui sotto.
3. `incarichi/opus-27-brillouin.md`: **è il tuo incarico vero**. Contiene cosa deve capire lo studente, viste, parametri, formula viva, numeri da controllare e cose da evitare.
4. Le righe della dispensa `materiale/struttura-cristallina/dispensa.tex` che l'incarico cita, lette davvero, più `materiale/struttura-cristallina/riferimento-formule.md`. Fai attenzione: qui **k**′ = **k** − **G**, mentre nella sezione Ewald è **k**′ = **k** + **G**. Dichiaralo nei Dettagli formali.

**Modelli:** `sections/recip-bragg/` (stesso capitolo, già finita) e `sections/recip-lattice/` (la sezione precedente, se è già finita quando cominci). Per lo schema di sezione `sections/crystal-bravais-2d/` (`LatticeView2D` con maniglie, poligoni, livelli); per il 3D `viz/CrystalViewer3D.tsx`, con un esempio d'uso in `dev/CrystalLab.tsx`. Per il collegamento al cammino L–Γ–X–W–K–Γ guarda `sections/real-bands/` (solo lettura).

## Differenze rispetto alle regole comuni (valgono per te)
- **Server.** È già attivo su http://localhost:5173, avviato dalla regia. Non avviarne un altro e non chiuderlo. Apri la sezione nel tuo browser: home → «Reticolo reciproco e diffrazione» → nella barra laterale «Zone di Brillouin», dopo che l'hai registrata.
- **Ricaricamenti.** Altri autori (Claude Opus) lavorano in parallelo su altre sezioni. Ogni tanto la pagina torna da sola alla home: è un difetto noto del ricaricamento a caldo, basta ricaricare.
- **Registrazione nel file del capitolo.** Opus può modificare `reciprocal.ts` nello stesso periodo, sulla sua riga. Fai la tua modifica **solo alla fine**: rileggi il file subito prima e cambia soltanto le tue due righe, senza riscrivere il file intero.
- **Difetto noto di `LatticeView2D`.** Un poligono con `hatch` e `stroke` insieme ripassa le righe del tratteggio su tutto il canvas: se ti serve un poligono tratteggiato con contorno, usane due.
- **Verifiche.** `npm run typecheck` e `npm test` verdi. Se falliscono per file non tuoi, aspetta qualche minuto e riprova. `npm run build` una sola volta, alla fine.
- **Misure del browser.** 1280×800, 1100×800 e 800×700, con i criteri delle regole comuni. Riporta le misure prese dal DOM.
- **Taglio.** La «Prima zona in 3D» è la parte da tagliare se il tempo stringe: falla dopo la vista 2D completa e verificata.

## Rapporto
`reviews/gemini/19-brillouin.md`, con la struttura di `AGENTS.md`, più:
- i numeri controllati a schermo: E33, cioè le aree uguali a (2π/a)²; la 1ª zona |k_x|, |k_y| < π/a; FCC con 14 facce e 4(2π/a)³; BCC con 12 facce e 2(2π/a)³;
- le misure alle tre dimensioni;
- le richieste per i file comuni.

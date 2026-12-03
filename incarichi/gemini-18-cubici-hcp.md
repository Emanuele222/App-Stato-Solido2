# Incarico Gemini 18 — sezione «Reticoli cubici ed esagonale compatto» (`crystal-cubic-hcp`)

**Ruolo: autore di sezione.**
- Scrivi solo in `src/renderer/src/sections/crystal-cubic-hcp/`, più due righe in `src/renderer/src/sections/crystallography.ts`: l'import del componente e `component: …` al posto di `null` nella voce `crystal-cubic-hcp`.
- **Non** scrivere in `physics/`: in questi capitoli la fisica è congelata e rivista. Se ti manca un calcolo, mettilo nel `model.ts` della sezione con un test, oppure chiedilo nel rapporto.
- Non toccare `ui/`, `viz/`, `home/`, `registry.ts`, `strings.ts` globale, né le altre sezioni.

## Il contenuto è già scritto
Leggi, in quest'ordine:
1. `AGENTS.md`, `CLAUDE.md`, e in `progetto.md` le parti «Capitolo 2 — Cristallografia», «Notazione», «Design visivo» e «Meccanismo delle formule vive».
2. `incarichi/opus-cristallo-regole-sezioni.md`: regole comuni del capitolo (struttura, stile, misure, «Vincoli di presentazione», «API aggiunte dopo la revisione»). Valgono per te come per Opus, salvo le differenze elencate qui sotto.
3. `incarichi/opus-21-cubici-hcp.md`: **è il tuo incarico vero**, comprese le sezioni «Aggiornamento» in fondo. Cosa deve capire lo studente, viste, parametri, preset, formula viva, numeri da controllare, cose da evitare.
4. Le righe della dispensa `materiale/struttura-cristallina/dispensa.tex` che l'incarico cita, lette davvero, più `materiale/struttura-cristallina/riferimento-formule.md`.

**Modello di sezione dello stesso capitolo:** `sections/crystal-bravais-2d/` (manifest, store, model, formulas, strings, viste, `*Section.tsx`, css), più `sections/phonon-3d/` per lo schema generale. Per il 3D usa `viz/CrystalViewer3D.tsx`, di cui `dev/CrystalLab.tsx` mostra un esempio d'uso. Per la scheda guida usa `ui/GuidePanel.tsx`.

## Differenze rispetto alle regole comuni (valgono per te)
- **Server.** È già attivo su http://localhost:5173, avviato dalla regia. Non avviarne un altro e non chiuderlo. Apri la sezione nel tuo browser: home → «Cristallografia» → nella barra laterale «Reticoli cubici ed esagonale compatto», dopo che l'hai registrata.
- **Ricaricamenti.** Altri autori (Claude Opus) lavorano in parallelo su `sections/crystal-cells/` e `sections/recip-lattice/`. Ogni tanto la pagina torna da sola alla home: è un difetto noto del ricaricamento a caldo, basta ricaricare.
- **Registrazione nel file del capitolo.** Opus modifica `crystallography.ts` nello stesso periodo, sulla sua riga. Fai la tua modifica **solo alla fine**: rileggi il file subito prima e cambia soltanto le tue due righe, senza riscrivere il file intero.
- **Verifiche.** `npm run typecheck` e `npm test` verdi. Se falliscono per file non tuoi, aspetta qualche minuto e riprova. `npm run build` una sola volta, alla fine.
- **Misure del browser.** 1280×800, 1100×800 e 800×700, con i criteri delle regole comuni: nessuno scorrimento della pagina da 1100×800 in su, nessuna vista alta meno di ~240 px a 1100×800, testi mai sovrapposti, console pulita. Riporta le misure prese dal DOM.
- **Taglio.** Lo strumento «I 14 reticoli» è il primo da tagliare: fallo per ultimo, solo se il resto è finito e verificato.

## Rapporto
`reviews/gemini/18-cubici-hcp.md`, con la struttura di `AGENTS.md`, più:
- i numeri controllati a schermo (APF 0,52 / 0,68 / 0,74 / 0,74; coordinazione, compresa la HCP reale «12 = 6 + 6»; angoli 109,47° e 60°; Ω);
- le misure alle tre dimensioni;
- le richieste per i file comuni.

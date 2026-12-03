# Incarico 29 — Ritocchi ai file comuni dei capitoli Cristallografia e Reticolo reciproco (bozza, in raccolta)

Livello `medium`. Da lanciare quando nessun autore lavora sui file comuni (`viz/`, `ui/`, `strings.ts`, `sections/registry.ts`, `crystallography.ts`, `reciprocal.ts`), tra un giro di sezioni e il successivo. Le richieste arrivano dai rapporti degli autori delle sezioni.

## Richieste raccolte
1. **`viz/LatticeView2D.tsx`: tratteggio più contorno.** Un poligono con `hatch` e `stroke` insieme ripassa le righe del tratteggio su tutto il canvas: dopo il `restore` il percorso corrente sono le righe, non il poligono. Va ricostruito il percorso del poligono prima di `ctx.stroke()`. Segnalato da C1, che lo aggira con due poligoni.
2. **`viz/LatticeView2D.tsx`: punti a crocetta.** Aggiungere `shape?: 'dot' | 'cross'` a `LatticePoint2D`, perché la dispensa disegna i punti reticolari come crocette. Oggi C1 le disegna come poligoni di due vertici; dopo la modifica va aggiornata C1.
3. **Toni nelle formule vive.** `ui/katex.ts` accetta solo l'attributo `data-q` (grandezze), quindi d (tono `dSpacing`) e **b**ᵢ/**G** (tono `reciprocal`) non si possono colorare con il loro tono. Servono:
   - un attributo `data-tone`, per esempio `\htmlData{q=hkl,tone=dSpacing}{d}`, ammesso nel trust;
   - la regola CSS `[data-tone=…]` → `--tone-*`;
   - un aiuto `tone('dSpacing', …)` accanto a `q(…)`;
   - l'evidenziazione col passaggio del mouse, che deve seguire la grandezza madre.

   Segnalato da R1. Dopo la modifica, aggiornare le formule delle sezioni che usano `q('hkl')` per d.
4. **Ciclo di import `strings.ts` → `sections/registry.ts` → `crystallography.ts`/`reciprocal.ts` → `strings.ts`.** Durante il ricaricamento a caldo dà «Cannot access 's' before initialization» (crystallography.ts:14) e la pagina torna alla home. Il ciclo `strings.ts` ↔ `registry.ts` c'era già, ma i due registri nuovi leggono `s.sections.*` al caricamento del modulo. Soluzione proposta: titoli letti in modo pigro (getter) oppure `chapterSectionCount` spostato fuori da `strings.ts`. Va verificato che la build e i test restino verdi.

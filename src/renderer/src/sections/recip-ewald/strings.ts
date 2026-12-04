/**
 * Testi della sezione «Laue ed Ewald» (dispensa «Struttura cristallina» §13).
 * RichText interpreta solo le formule fra $…$: niente asterischi Markdown,
 * nessun riferimento a righe o esercizi della dispensa a schermo, pedici veri,
 * nessuno spazio prima di «°», due decimali per θ e 2θ.
 */
import type { GuideContent } from '../../ui/GuidePanel'
import type { EwaldMode, Lattice2DId } from './manifest'

const k = '\\htmlData{q=k}{\\mathbf k}'
const kp = "\\htmlData{q=k}{\\mathbf k'}"
const dk = '\\htmlData{q=k}{\\Delta\\mathbf k}'
const G = '\\htmlData{q=a}{\\mathbf G}'
const GS = '\\htmlData{q=a}{G}'
const a = '\\htmlData{q=a}{a}'
const lam = '\\htmlData{q=lambda}{\\lambda}'
const th = '\\htmlData{q=braggAngle}{\\theta}'
const twoth = '\\htmlData{q=braggAngle}{2\\theta}'
const d = '\\htmlData{q=hkl}{d}'

export const strings = {
  chapter: 'Reticolo reciproco e diffrazione',
  title: 'Laue ed Ewald',
  toolsLabel: 'Viste di Laue ed Ewald',
  asideLabel: 'Formula viva e guida alla sezione',

  views: {
    group: 'Vista',
    ewald: 'Costruzione di Ewald',
    sum: 'Somma reticolare'
  },

  modes: {
    label: 'Modalità',
    mono: 'Monocromatico',
    laue: 'Laue policromatico',
    powder: 'Polveri'
  } satisfies Record<'label' | EwaldMode, string>,

  params: {
    latticeLabel: 'Reticolo 2D',
    latticeFree: 'Reticolo',
    lambdaPresetLabel: 'Sorgente',
    lambdaPresetFree: 'Libera',
    aLabel: 'Passo reticolare a',
    lambdaLabel: 'Lunghezza d’onda λ',
    lambdaMinLabel: 'Lunghezza d’onda minima λₘᵢₙ',
    lambdaMaxLabel: 'Lunghezza d’onda massima λₘₐₓ',
    angleLabel: 'Angolo del cristallo',
    angleSymbol: '\\varphi',
    kgPresetLabel: 'Caso notevole',
    kgPresetFree: 'Libero',
    kgLabel: 'Rapporto K/G',
    kgSymbol: 'K/G',
    nLabel: 'Numero di atomi N',
    nSymbol: 'N'
  },

  ewaldView: {
    tag: 'Costruzione di Ewald',
    ariaLabel: 'Costruzione di Ewald nello spazio reciproco 2D con reticolo, vettore incidente k, circonferenza di Ewald e cerchio limite',
    hintMono: 'cerchio centrato nella coda di k · ruota il cristallo o clicca un punto G nel cerchio limite',
    hintLaue: 'fascia tra le circonferenze di λₘᵢₙ e λₘₐₓ · clicca un punto acceso per i dettagli',
    hintPowder: 'anelli di raggio |G| centrati in O · due fasci simmetrici a ±2θ (cono 3D)',
    chipNoLimit: (lamStr: string, twoDMax: string): string =>
      `Nessun riflesso possibile: λ = ${lamStr} Å > 2dₘₐₓ = ${twoDMax} Å (|G| > 4π/λ)`,
    chipMonoNone: 'Nessun riflesso attivo: ruota il cristallo o riduci λ',
    chipMonoOne: (hk: string, dStr: string, twoThStr: string): string =>
      `Riflesso attivo (${hk}) · d = ${dStr} Å · 2θ = ${twoThStr}°`,
    chipMonoMany: (count: number, hk: string, dStr: string, twoThStr: string): string =>
      `${count} riflessi attivi · selezionato (${hk}), d = ${dStr} Å, 2θ = ${twoThStr}°`,
    chipLaueNone: 'Nessun punto G nella banda [λₘᵢₙ; λₘₐₓ]',
    chipLaueMany: (count: number, hk: string, lamStr: string, twoThStr: string): string =>
      `${count} riflessi nella banda · selezionato (${hk}) a λ = ${lamStr} Å, 2θ = ${twoThStr}°`,
    chipPowderNone: 'Nessun anello raggiungibile: λ > 2dₘₐₓ',
    chipPowderMany: (count: number, hk: string, dStr: string, twoThStr: string): string =>
      `${count} anelli |G| ≤ 4π/λ · selezionato {${hk}}, d = ${dStr} Å, 2θ = ${twoThStr}°`
  },

  sumView: {
    tag: 'Somma reticolare',
    ariaChain: 'Catena di N atomi a passo a con l’onda reale cos(Kx), le barre di fase e la somma dei fasori nel piano complesso',
    ariaPlot: 'Grafico della somma reticolare normalizzata sin²(NKa/2)/sin²(Ka/2)/N² in funzione di K/G',
    hint: 'clicca o trascina sul grafico per spostare K/G · guarda barre di fase e poligono dei fasori',
    chipAligned: (n: number, kg: string, iVal: string): string =>
      `N = ${n} atomi · K/G = ${kg} · I = ${iVal} (tutti in fase: massimo N²)`,
    chipCancelled: (n: number, kg: string, iVal: string): string =>
      `N = ${n} atomi · K/G = ${kg} · I = ${iVal} (interferenza distruttiva)`,
    chipGeneric: (n: number, kg: string, iVal: string, normVal: string): string =>
      `N = ${n} atomi · K/G = ${kg} · I = ${iVal} (I/N² = ${normVal})`,
    xLabel: 'K/G = Ka/(2π)',
    yLabel: 'I / N²',
    phasorTitle: 'Somma fasori',
    waveLabel: 'Re(e^{−inKa})',
    cursorTag: (kg: string, iVal: string): string => `K/G = ${kg} · I = ${iVal}`
  },

  formula: {
    title: 'Formula viva',
    ariaEwald: 'Delta k uguale k primo meno k uguale G, equivalente a due k scalare G più G al quadrato uguale zero',
    ariaSum: 'Intensità proporzionale al modulo quadro della somma di e alla meno i n K a, uguale seno quadro di N K a mezzi su seno quadro di K a mezzi'
  },

  values: {
    latticeLabel: 'Reticolo',
    latticeKinds: {
      square: 'quadrato',
      rectangular: 'rettangolare',
      hexagonal: 'esagonale',
      oblique: 'obliquo'
    } as Record<Lattice2DId, string>,
    kLabel: 'Onda e limite',
    kRadiusLine: (kNorm: string, rLim: string, dMin: string): string =>
      `|k| = ${kNorm} Å⁻¹ · |G| ≤ ${rLim} Å⁻¹ (d ≥ ${dMin} Å)`,
    laueBandLine: (rMin: string, rMax: string): string =>
      `banda raggiungibile: 4π/λₘₐₓ = ${rMin} ÷ 4π/λₘᵢₙ = ${rMax} Å⁻¹`,
    checkLabel: 'Condizione',
    checkNoneLimit: (lamStr: string, twoDMax: string): string =>
      `Nessun riflesso possibile: λ = ${lamStr} Å supera 2dₘₐₓ = ${twoDMax} Å.`,
    checkMonoNone: (hk: string, dev: string): string =>
      `Nessun punto sulla circonferenza (più vicino (${hk}), scarto ${dev} Å⁻¹).`,
    checkMonoHit: (hk: string, dStr: string, twoThStr: string, thStr: string, res: string): string =>
      `(${hk}) acceso · d = ${dStr} Å · 2θ = ${twoThStr}° (θ = ${thStr}°, uguale a Bragg) · 2k·G + G² = ${res}`,
    checkLaueHit: (hk: string, lamStr: string, dStr: string, twoThStr: string): string =>
      `(${hk}) soddisfa Laue a λ = ${lamStr} Å · d = ${dStr} Å · 2θ = ${twoThStr}°`,
    checkPowderHit: (hk: string, mult: number, dStr: string, twoThStr: string): string =>
      `{${hk}} (${mult} vettori) · d = ${dStr} Å · due fasci a ±${twoThStr}° (cono 3D)`,
    tableTitleMono: 'Riflessi attivi',
    tableTitleLaue: 'Riflessi nella banda',
    tableTitlePowder: 'Anelli raggiungibili',
    colHk: '(hk)',
    colHkPowder: '{hk}',
    colLambda: 'λ (Å)',
    colD: 'd (Å)',
    colTwoTheta: '2θ',
    noRows: 'Nessun riflesso attivo.',
    sumParamsLabel: 'Catena 1D',
    sumParamsValue: (n: number, kg: string, kaOverPi: string): string =>
      `N = ${n} atomi · K/G = ${kg} (Ka = ${kaOverPi}π)`,
    sumIntensityLabel: 'Intensità',
    sumIntensityValue: (iVal: string, normVal: string, n2: number): string =>
      `I = ${iVal} · I/N² = ${normVal} (massimo N² = ${n2})`,
    sumWidthLabel: 'Larghezza',
    sumWidthValue: (halfW: string, fullW: string): string =>
      `1° zero a ±1/N = ±${halfW} · larghezza 2/N = ${fullW}`,
    sumPhaseLabel: 'Sfasamento',
    sumPhaseValue: (degStr: string): string =>
      `Δφ tra atomi vicini = ${degStr}°`
  },

  guide: {
    title: 'Guida',
    idea: [
      `Nella descrizione di von Laue l’ampiezza diffusa somma il contributo $e^{-i\\mathbf K\\cdot\\mathbf r}$ di tutte le celle del cristallo con $${dk} = ${kp} - ${k}$: le fasi si allineano solo se $${dk} = ${G}$ (somma reticolare alta $N^2$ e larga $\\propto 1/N$). Con diffusione elastica ($|${kp}| = |${k}|$) la condizione di Laue equivale esattamente a $2${k}\\cdot${G} + ${GS}^2 = 0$, cioè alla legge di Bragg $2${d}\\sin${th} = n${lam}$: la legge di Bragg e la condizione di Laue sono equivalenti al $100\\,\\%$, non una «più generale» dell’altra.`,
      `La costruzione di Ewald disegna questa condizione nello spazio reciproco: si fa terminare $${k}$ nell’origine $O$ e si traccia la circonferenza (sfera in 3D) di raggio $2\\pi/${lam}$ centrata nella coda $-${k}$ (mai in $O$). Ogni punto $${G}$ che cade sulla circonferenza genera un fascio diffratto $${kp} = ${k} + ${G}$ ad angolo $${twoth}$ dal fascio incidente; sono raggiungibili solo i punti con $|${G}| \\le 4\\pi/${lam}$, cioè $${d} \\ge ${lam}/2$.`
    ],
    parameters: [
      `Con un cristallo fermo e una sola $${lam}$ in genere nessun punto $${G}$ cade sulla circonferenza di Ewald. I parametri mostrano i tre rimedi sperimentali: cambiare l’orientazione del cristallo (angolo $\\varphi$) per far attraversare la circonferenza ai punti $${G}$, allargare lo spettro tra $\\lambda_{\\min}$ e $\\lambda_{\\max}$ (Laue policromatico), oppure usare una polvere di cristalliti orientati a caso (ogni anello $|${G}|$ taglia il cerchio in due fasci simmetrici a $\\pm${twoth}$, che in 3D formano un cono).`,
      `Il reticolo 2D e il passo $${a}$ fissano i vettori reciproci ($\\propto 1/${a}$); $${lam}$ fissa il raggio del cerchio di Ewald ($2\\pi/${lam}$) e del cerchio limite ($4\\pi/${lam}$): se $${lam} > 2d_{\\max}$ il cerchio limite è più piccolo del primo $${G}$ e non esiste alcun riflesso. In «Somma reticolare» i due cursori neutri regolano $K/G$ (a $K = G$ e $2G$ le fasi si sommano, a $K = 1{,}25\\,G$ si cancellano a gruppi di $4$) e $N$ (il picco cresce come $N^2$ e la larghezza cala come $1/N$).`
    ],
    tryThis: [
      `All’apertura (quadrato $${a} = 4{,}00\\ \\text{Å}$, Cu $K\\alpha_1$, raggio $\\approx 2{,}60$ unità reciproche come nella figura «ewald» della dispensa) non c’è alcun riflesso: ruota di poco il cristallo verso $2{,}8^\\circ$ (o clicca su $(1, 1)$) per accendere solo $(1, 1)$ con $${twoth} = 31{,}61^\\circ$, identico a Bragg per $${d} = 2{,}83\\ \\text{Å}$.`,
      `Confronta Cu $K\\alpha_1$ ($1{,}5406\\ \\text{Å}$) con Mo $K\\alpha_1$ ($0{,}7093\\ \\text{Å}$, molti più punti dentro $|${G}| \\le 4\\pi/${lam}$) e poi porta $${lam} = 8{,}5000\\ \\text{Å}$ ($> 2d_{\\max}$) per vedere zero riflessi. Passa poi alle modalità Laue policromatico e Polveri.`,
      `Apri «Somma reticolare» con $N = 10$: controlla i valori $100$ a $K = G$, $\\approx 41$ a $K = 1{,}05\\,G$, $0$ a $K = 1{,}10\\,G$ e la cancellazione a $K = 1{,}25\\,G$; poi cambia $N$ per vedere i fasori chiudersi più in fretta e il picco stringersi come $1/N$.`
    ],
    details: [
      {
        heading: 'Condizione di Laue, segno di G ed equivalenza con Bragg',
        paragraphs: [
          `Da $\\mathbf k' = \\mathbf k + \\mathbf G$ elevando al quadrato con $|\\mathbf k'| = |\\mathbf k| = k$ si ottiene $2\\mathbf k\\cdot\\mathbf G + G^2 = 0$; poiché anche $-\\mathbf G$ è nel reticolo reciproco si scrive spesso $2\\mathbf k\\cdot\\mathbf G = G^2$ (dispensa, §13). Nel triangolo isoscele formato da $\\mathbf k$, $\\mathbf k'$ e $\\mathbf G$ la base vale $|\\Delta\\mathbf k| = 2k\\sin\\theta = 2\\pi n/d$, da cui $2d\\sin\\theta = n\\lambda$: Laue e Bragg esprimono esattamente la stessa legge geometrica.`,
          `Convenzioni della dispensa (§13): qui usiamo la convenzione di Laue/Ewald $\\mathbf k' = \\mathbf k + \\mathbf G$, mentre nella sezione «Zone di Brillouin» usiamo $\\mathbf k' = \\mathbf k - \\mathbf G$ (equivalente perché $-\\mathbf G$ appartiene al reticolo reciproco). Inoltre nelle equazioni di Laue per tre file di atomi ($\\Delta\\mathbf k\\cdot\\mathbf a_i = 2\\pi\\nu_i$) la dispensa indica talvolta l’onda incidente con $\\mathbf k_0$ e quella diffusa con $\\mathbf k$, qui scritte sempre $\\mathbf k$ e $\\mathbf k'$.`
        ]
      },
      {
        heading: 'Costruzione di Ewald e metodi sperimentali',
        paragraphs: [
          `Il cerchio (in 3D la sfera) di Ewald ha raggio $k = 2\\pi/\\lambda$ ed è centrato nella coda $-\\mathbf k$, non nell’origine $O$: l’asse del segmento $O\\mathbf G$ passa per $-\\mathbf k$ e coincide con i piani di Bragg della prima e delle successive zone di Brillouin. Si raggiungono solo i vettori con $|\\mathbf G| \\le 4\\pi/\\lambda$, cioè $d \\ge \\lambda/2$ (la stessa soglia di $\\sin\\theta \\le 1$).`,
          `Nel metodo di Laue policromatico un punto $\\mathbf G$ con $\\hat{\\mathbf k}\\cdot\\mathbf G < 0$ sceglie dal fascio continuo la lunghezza d’onda $\\lambda = -4\\pi(\\hat{\\mathbf k}\\cdot\\mathbf G)/G^2$, se compresa tra $\\lambda_{\\min}$ e $\\lambda_{\\max}$. Nel metodo delle polveri i granelli orientati a caso spalmano ogni $\\mathbf G$ su una sfera di raggio $|\\mathbf G| = 2\\pi/d$ centrata in $O$, che taglia la sfera di Ewald lungo una circonferenza: i fasci diffratti formano un cono di semiapertura $2\\theta$ attorno al fascio incidente.`
        ]
      },
      {
        heading: 'Somma reticolare 1D',
        paragraphs: [
          `Per una fila di $N$ atomi a passo $a$ la somma delle fasi dà $\\left|\\sum_{n=0}^{N-1} e^{-inKa}\\right|^2 = \\sin^2(NKa/2)/\\sin^2(Ka/2)$ (dispensa, §13). Nei punti del reticolo reciproco $Ka = 2\\pi m$ ($K = mG$) tutti gli atomi sono in fase e la somma vale $N^2$; il primo zero cade a distanza $\\Delta(Ka) = 2\\pi/N$, cioè $\\Delta(K/G) = 1/N$ (larghezza totale $2/N$).`
        ]
      }
    ],
    foot:
      'Scelte dell’app, non della dispensa: passo iniziale a = 4,00 Å con Cu Kα₁ (1,5406 Å, raggio ≈ 2,60 unità reciproche come nella figura «ewald»), proporzioni dei reticoli rettangolare (b = 0,60 a) e obliquo (a₂ = (0,4; 0,9) a), tolleranza automatica sulla circonferenza (0,25 riflessi attesi in media), e i valori dimostrativi λ = 8,5000 Å (λ > 2dₘₐₓ) e [λₘᵢₙ; λₘₐₓ] = [1,20; 2,20] Å in modalità Laue.'
  } satisfies GuideContent
} as const

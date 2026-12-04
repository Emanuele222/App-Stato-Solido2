/**
 * Testi della sezione «Raggi X e legge di Bragg» (dispensa «Struttura cristallina» §12,
 * r. 1353–1759). RichText interpreta solo le formule fra $…$: niente Markdown.
 * A schermo nessun riferimento di riga (lo studente ha il PDF): solo «dispensa, §12» o la figura.
 */
import type { GuideContent } from '../../ui/GuidePanel'

const d = '\\htmlData{q=hkl}{d}'
const th = '\\htmlData{q=braggAngle}{\\theta}'
const tth = '\\htmlData{q=braggAngle}{2\\theta}'
const lam = '\\htmlData{q=lambda}{\\lambda}'
const lamMin = '\\htmlData{q=lambda}{\\lambda_{\\min}}'
const I = '\\htmlData{q=SG}{I}'
const Np = '\\htmlData{q=SG}{N_p}'

export const strings = {
  chapter: 'Reticolo reciproco e diffrazione',
  title: 'Raggi X e legge di Bragg',
  toolsLabel: 'Strumenti della legge di Bragg',
  asideLabel: 'Formula viva e guida alla sezione',

  tools: {
    tube: 'Tubo a raggi X',
    tubeTitle: 'Spettro del tubo al posto della scansione'
  },

  params: {
    familyLabel: 'Famiglia',
    familyFree: 'd libera',
    lambdaLabel: 'Sorgente',
    lambdaFree: 'λ libera',
    theta: 'Angolo di Bragg θ, misurato dai piani',
    d: 'Distanza fra i piani d',
    lambda: 'Lunghezza d’onda λ',
    planesLabel: 'Numero di piani Nₚ',
    planesDecrease: 'Meno piani',
    planesIncrease: 'Più piani',
    voltage: 'Tensione del tubo V',
    anodeGroup: 'Anodo',
    zLabel: 'Z (stima di Moseley)',
    zTitle: 'Sposta solo la linea tratteggiata di Moseley: stima di E(Kα) per un anodo qualsiasi, non cambia l’anodo del tubo',
    zDecrease: 'Diminuisci Z',
    zIncrease: 'Aumenta Z'
  },

  planes: {
    tag: 'Piani e raggi',
    hintLit: (n: number, refl: string | null): string =>
      `picco acceso: ordine n = ${n}${refl ? `, riflesso ${refl}` : ''}`,
    hintHigher: (n: number, base: string | null, refl: string | null): string =>
      base && refl
        ? `ordine ${n} su ${base} = ordine 1 su ${refl}: piani a d/${n} (tratteggiati)`
        : `ordine ${n} = ordine 1 su piani a d/${n} (tratteggiati)`,
    hintOff: 'cerca l’angolo in cui i raggi escono in fase',
    aria: 'Piani reticolari visti di lato, con il fascio incidente e quello diffuso all’angolo θ dai piani e il cammino in più DE + EF',
    rayA: 'A',
    rayB: 'B',
    rulerLabel: 'DE + EF = 2d sinθ',
    rulerUnits: 'tacche: nλ',
    wavesLabel: 'onde in uscita',
    phasorLabel: 'Nₚ piani',
    legendA: 'A',
    legendB: 'B',
    legendSum: 'A + B',
    inPhase: 'in fase',
    opposite: 'in opposizione',
    partial: 'sfasate',
    scaleBar: '1 Å',
    orders: 'Ordini n =',
    ordersAria: 'Vai all’angolo di un ordine ammesso',
    orderButton: (n: number): string => `${n}`,
    orderAria: (n: number, theta: string): string => `Ordine n = ${n}: θ = ${theta}°`,
    noOrders: 'nessun ordine: λ > 2d',
    missing: (n: number): string => `n = ${n}: sinθ > 1`
  },

  scan: {
    tag: (planes: number): string => `Scansione θ:2θ · Nₚ = ${planes} piani`,
    hint: 'clic sul grafico: porta θ lì',
    aria: 'Intensità diffratta in funzione di 2θ per la famiglia di piani scelta, con il cursore all’angolo attuale',
    xLabel: '2θ',
    yLabel: 'I / I_{piano}',
    incoherent: 'piani indipendenti: Nₚ',
    zeroOrder: 'n = 0',
    beyond: 'oltre l’ultimo ordine'
  },

  tube: {
    tag: (anode: string): string => `Tubo a raggi X · anodo ${anode}`,
    hint: 'clic su una riga: usala come λ',
    aria: 'Spettro del tubo a raggi X: continuo da λ minima e righe caratteristiche K alfa 1, K alfa 2, K beta',
    xLabel: 'λ (Å)',
    yLabel: '√I (u. arb.)',
    lambdaMin: 'λ_{min}',
    noLines: (v: string, edge: string): string => `${v} kV: niente righe (serve eV > ${edge} keV)`,
    moseley: 'Moseley',
    lineNames: { Ka1: 'K_{α1}', Ka2: 'K_{α2}', Kb: 'K_{β}' } as Record<string, string>,
    kalphaPair: 'K_{α1,2}'
  },

  formula: {
    title: 'Formula viva',
    aria: 'Legge di Bragg: due d seno theta uguale n lambda'
  },

  values: {
    orders: 'Ordini ammessi',
    ordersHead: ['n', 'θ', '2θ', 'riflesso'] as const,
    none: 'nessuno: λ > 2d',
    pathRatio: 'Cammino / λ',
    offset: (frac: string): string => `scarto ${frac} λ`,
    intensity: 'Intensità',
    ofMax: (max: number): string => `su Nₚ² = ${max}`,
    tube: 'Tubo',
    lines: 'righe',
    present: 'presenti',
    absent: 'assenti',
    threshold: (edge: string, known: boolean): string =>
      known
        ? `soglia K del Cu: ${edge} keV`
        : `soglia K del Mo non data dalla dispensa: qui $\\ge E_{K\\beta}$ = ${edge} keV`,
    moseley: 'Moseley',
    moseleyNote: (z: number, e: string, l: string): string =>
      `$Z = ${z}$: $E_{K\\alpha} \\simeq$ ${e} keV, $${lam} \\simeq$ ${l} Å (stima, linea tratteggiata)`
  },

  guide: {
    title: 'Guida',
    idea: [
      `Un piano da solo riflette a ogni angolo; il picco nasce solo quando i raggi riflessi da piani successivi escono in fase, cioè quando il cammino in più $2${d}\\sin${th}$ è un multiplo intero di $${lam}$.`,
      `Con $${d}$ di qualche ångström la luce visibile ($${lam} \\approx 5000$ Å) non dà nessun ordine, perché servirebbe $n${lam} \\le 2${d}$: servono $${lam} \\sim 1$ Å, cioè fotoni di circa 12 keV, con $${lam}[\\text{Å}] \\simeq 12{,}4/E[\\text{keV}]$.`
    ],
    parameters: [
      `L’angolo $${th}$ si misura dai piani, non dalla normale; fascio incidente e diffuso formano $${tth}$, l’ascissa dei diffrattogrammi.`,
      `Piani più fitti (meno $${d}$) spingono i picchi ad angoli più grandi, perché $\\sin${th} = n${lam}/2${d}$. L’ordine $n$ sui piani $(hkl)$ è l’ordine 1 sui piani $(nh\\,nk\\,nl)$, a distanza $${d}/n$: il secondo ordine di NaCl (200) è il riflesso (400).`,
      `Con più piani $${Np}$ il picco diventa più alto, $${I}_{\\max} = N_p^2\\, ${I}_{\\text{piano}}$, e più stretto: appena fuori dall’angolo di Bragg la fase cresce di poco da un piano all’altro, ma su $${Np}$ piani i contributi fanno un giro completo e si cancellano. Più piani, meno basta uscire dall’angolo.`
    ],
    tryThis: [
      `Con NaCl (200) e $${lam} = 1{,}54$ Å cerca il primo picco muovendo $${th}$: si accende a $15{,}85^\\circ$ ($${tth} = 31{,}69^\\circ$). Gli altri ordini sono a $33{,}10^\\circ$ e $55{,}00^\\circ$, con i piani a $${d}/2$ e $${d}/3$ in scena; il quarto non c’è, perché darebbe $\\sin${th} > 1$.`,
      `Passa a Mo $K_{\\alpha1}$ ($${lam} = 0{,}709$ Å): con la stessa $${d}$ gli ordini diventano 7 e il primo scende a $7{,}22^\\circ$.`,
      `Apri il tubo con l’anodo di Cu e porta V a 8,5 kV: le righe spariscono, anche se 8,5 keV supera l’energia di un fotone $K_\\alpha$ (8,05 keV). Le righe nascono solo se l’elettrone incidente strappa un elettrone dalla shell K, legato con 8,98 keV nel Cu; poi un elettrone della L ($K_\\alpha$) o della M ($K_\\beta$) riempie la lacuna. Cambiando V si sposta $${lamMin}$, le righe restano ferme.`,
      `Lo stepper Z sposta solo la linea tratteggiata di Moseley, $E_{K\\alpha} \\simeq 10{,}2\\ \\text{eV}\\cdot(Z-1)^2$: è una stima per un anodo qualsiasi, non cambia l’anodo del tubo.`
    ],
    details: [
      {
        heading: 'Cammino in più e ordini',
        paragraphs: [
          `Dalle perpendicolari $CD$ e $CF$ al raggio $B$ (figura «bragg» della dispensa, §12): $DE = EF = ${d}\\sin${th}$, quindi il cammino in più è $2${d}\\sin${th}$ e l’interferenza è costruttiva se $2${d}\\sin${th} = n${lam}$.`,
          `Scrivendo $2(${d}/n)\\sin${th} = ${lam}$ si vede che l’ordine $n$ è un primo ordine su piani a distanza $${d}/n$, cioè il riflesso $(nh\\,nk\\,nl)$; ne segue $\\sin${th}_{nh\\,nk\\,nl} = n\\sin${th}_{hkl}$. I piani intermedi possono essere vuoti: servono solo a dare un nome al riflesso.`,
          `Perché un piano fa da specchio (figura «bragg_punti», con altre lettere): presi due punti $P$ e $Q$ dello stesso piano, il raggio che passa per $Q$ percorre in più un tratto prima della diffusione, quello che passa per $P$ un tratto dopo; i due tratti valgono entrambi $PQ\\cos${th}$ solo se l’angolo di uscita è uguale a quello di ingresso. È l’ordine zero, presente per qualsiasi lunghezza d’onda.`
        ]
      },
      {
        heading: 'Perché i picchi sono intensi e stretti',
        paragraphs: [
          `Ogni piano riflette da $10^{-3}$ a $10^{-5}$ del fascio e contribuiscono da $10^3$ a $10^5$ piani. Piani indipendenti darebbero $${I} = N_p\\, ${I}_{\\text{piano}}$; all’angolo di Bragg si sommano i campi in fase, $${I} = N_p^2\\, ${I}_{\\text{piano}}$. La curva della scansione è la somma reticolare $\\sin^2(N_p\\varphi/2)/\\sin^2(\\varphi/2)$ con $\\varphi = 2\\pi\\cdot 2${d}\\sin${th}/${lam}$, la differenza di fase fra piani successivi. I fasori dell’indicatore sono gli $N_p$ contributi, ciascuno ruotato di $\\varphi$ rispetto al precedente.`
        ]
      },
      {
        heading: 'Sonde e tubo a raggi X',
        paragraphs: [
          `Fotoni: $${lam}[\\text{Å}] \\simeq 12{,}4/E[\\text{keV}]$; neutroni: $0{,}286/\\sqrt{E[\\text{eV}]}$; elettroni: $12{,}3/\\sqrt{E[\\text{eV}]}$ (dispensa, §12).`,
          `Il continuo di frenamento parte da $${lamMin} = hc/eV \\simeq 12{,}4/V[\\text{kV}]$ Å, che dipende solo dalla tensione: 0,25 Å a 50 kV, 0,50 Å a 25 kV. Le righe $K_{\\alpha1}$, $K_{\\alpha2}$, $K_\\beta$ (intensità 100 : 50 : 20) dipendono solo dall’anodo: scegliendo $V$ non si sceglie la lunghezza d’onda delle righe.`,
          `Legge di Moseley: $E_{K\\alpha} \\simeq \\tfrac34 (13{,}6\\ \\text{eV})(Z-1)^2 \\simeq 10{,}2\\ \\text{eV}\\cdot(Z-1)^2$: Cu 8,0 keV (1,55 Å), Mo 17,1 keV, entro il 2 % della tabella. Cresce come $(Z-1)^2$, non come $Z$.`
        ]
      },
      {
        heading: 'Errori da non ripetere',
        paragraphs: [
          `$${th}$ non si misura dalla normale come in ottica. Per $${lam} = 1$ Å servono 12,4 keV, non 12,3; e $${lamMin} \\simeq 12{,}4/V$, non 12 600/V. Cambiando $V$ si sposta solo $${lamMin}$, non le righe.`
        ]
      }
    ],
    foot:
      'Lo spettro del tubo è schematico, come la figura della dispensa: la forma del continuo è qualitativa, con √I in ordinata; la crescita delle righe con la tensione e la loro larghezza sono scelte dell’app. La soglia K del Mo non è data dalla dispensa: l’app usa come limite inferiore l’energia della riga $K_\\beta$ (19,61 keV), perché la soglia vera è certamente più alta. La scansione usa pochi piani (2–12) perché la larghezza dei picchi si veda; nei cristalli veri sono migliaia. Con d piccola il disegno dei piani si ingrandisce (barra «1 Å»).'
  } satisfies GuideContent
} as const

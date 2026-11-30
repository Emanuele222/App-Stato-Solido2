/**
 * Testi della sezione «Effetto Hall» (dispense Riva, cap. 3, §3.2.4 e Tab. 3.1).
 * RichText interpreta solo testo e LaTeX fra $…$: niente Markdown.
 */
import type { GuideStrings } from '../transport-common/ui'

export const strings = {
  chapter: 'Modelli di trasporto',
  title: 'Effetto Hall',
  toolsLabel: 'Strumenti della scena dell’effetto Hall',
  asideLabel: 'Formula viva e guida alla sezione',

  tools: {
    positive: 'Portatori positivi (ipotesi)',
    positiveTitle: 'Che cosa misureremmo se la corrente fosse portata da cariche positive? È il caso apparente di Be e Zn',
    restart: 'Rifai il transitorio',
    restartTitle: 'Riparte con i bordi scarichi: si vede formarsi il campo di Hall'
  },

  params: {
    currentA: 'Corrente I',
    fieldT: 'Campo magnetico B'
  },

  presets: {
    label: 'Metallo',
    free: '—'
  },

  slabScene: {
    tag: 'Lastra percorsa da corrente, B uscente dallo schermo',
    hint: 'Vista dall’alto · deviazione ingrandita',
    aria: 'Lastra metallica vista dall’alto: i portatori deviati dalla forza di Lorentz si accumulano su un bordo e generano il campo di Hall',
    current: 'I',
    bOut: 'B uscente',
    lorentz: 'qv×B',
    electric: 'qE_y',
    electrons: 'portatori: elettroni (−e)',
    holes: 'portatori: positivi (+e), ipotesi',
    steady: 'regime: forze bilanciate, traiettorie diritte',
    building: 'il campo di Hall si sta formando',
    noB: 'B = 0: nessuna deviazione'
  },

  tableScene: {
    tag: 'Coefficiente di Hall: teoria e misure (Tab. 3.1)',
    hint: '$R_H$ in $10^{-11}\\,\\mathrm{m^3/C}$; Be e Zn solidi hanno il segno sbagliato',
    aria: 'Grafico a barre del coefficiente di Hall previsto e misurato per sette metalli, nel solido e nel liquido',
    legendAria: 'Legenda del grafico del coefficiente di Hall',
    legendTheory: '$-1/ne$ (elettroni liberi)',
    legendSolid: 'misura, solido',
    legendLiquid: 'misura, liquido',
    yLabel: 'R_H [10⁻¹¹ m³/C]',
    noData: 'n.d.'
  },

  formula: {
    title: 'Formula viva',
    aria: 'Coefficiente di Hall R_H = E_y/(jB) = −1/(ne) e tensione di Hall V_H = R_H I B / t'
  },

  values: {
    metal: 'Metallo',
    theory: 'Elettroni liberi',
    measured: 'Misurato',
    voltage: 'Tensione di Hall',
    field: 'Campo di Hall',
    angle: 'Angolo di Hall',
    slab: 'Lastra',
    noMeasure: 'nessuna misura in Tab. 3.1'
  },

  guide: {
    title: 'Guida alla sezione',
    blocks: [
      {
        heading: 'L’idea',
        paragraphs: [
          'Una corrente attraversa una lastra immersa in un campo $\\htmlData{q=B}{B}$ perpendicolare. La forza di Lorentz spinge i portatori verso un bordo; lì si accumula carica, nasce un campo trasverso $\\htmlData{q=Efield}{E_y}$ e cresce finché non bilancia esattamente la forza magnetica. Da quel momento le traiettorie tornano diritte e ai bordi si misura la tensione di Hall $V_H$.'
        ]
      },
      {
        heading: 'Come intervengono i parametri',
        paragraphs: [
          '$V_H$ cresce in proporzione a $\\htmlData{q=sigma}{I}$ e a $\\htmlData{q=B}{B}$, ma il rapporto $R_H = \\htmlData{q=Efield}{E_y}/(\\htmlData{q=sigma}{j}\\htmlData{q=B}{B})$ dipende solo dalla densità $\\htmlData{q=n}{n}$ e dal segno dei portatori: non c’entrano né $\\tau$ né $\\htmlData{q=B}{B}$. Per questo l’effetto Hall è lo strumento per contare i portatori. Cambiando metallo cambia $\\htmlData{q=n}{n}$ e quindi $R_H = -1/\\htmlData{q=n}{n}e$.'
        ]
      },
      {
        heading: 'Cosa provare',
        paragraphs: [
          'Con il rame e i valori iniziali ritrovi l’esempio della dispensa: $|V_H| \\approx 74$ nV. Poi scegli Berillio o Zinco: la misura nel solido è positiva, come se la corrente fosse portata da cariche positive. Attiva «Portatori positivi»: i portatori deviano verso lo stesso bordo, ma la carica accumulata ha segno opposto e $V_H$ cambia segno. Nel liquido Be e Zn tornano negativi: la colpa è del reticolo ordinato.'
        ]
      }
    ],
    detailsTitle: 'Dettagli formali',
    details: [
      {
        heading: 'La derivazione di Drude',
        paragraphs: [
          'A regime ($\\dot{\\mathbf v} = 0$) l’equazione $m(\\dot{\\mathbf v} + \\mathbf v/\\tau) = -e(\\mathcal{E} + \\mathbf v\\times B)$ con $\\mathbf j = -ne\\mathbf v_d$ dà $\\mathcal{E} = \\dfrac{m}{ne^2\\tau}\\mathbf j + \\dfrac{1}{ne}\\mathbf j\\times\\mathbf B$. Con $\\mathbf j = j\\hat x$ (lungo $y$ il circuito è aperto) e $\\mathbf B = B\\hat z$: $E_x = \\rho j$ e $E_y = -jB/ne$, cioè $R_H = -1/ne$ (eq. 3.2.7).'
        ]
      },
      {
        heading: 'Dalla definizione alla misura',
        paragraphs: [
          'Con $V_H = E_y w$ e $I = j\\,w t$ si ottiene $R_H = V_H t/(IB)$: servono solo corrente, campo, spessore e tensione. Il segno di $V_H$ dice il segno dei portatori; il valore dà $n$.'
        ]
      },
      {
        heading: 'Due fallimenti di Drude',
        paragraphs: [
          'Nella geometria di Hall $E_x = \\rho j$ non dipende da $B$: il modello prevede magnetoresistenza nulla, mentre la si osserva. E i segni positivi di Be e Zn non si spiegano con un gas di elettroni liberi, nemmeno quantistico: serviranno le bande e il concetto di lacuna.'
        ]
      },
      {
        heading: 'Quanto ruota la velocità fra due urti',
        paragraphs: [
          'Il rapporto $E_y/E_x = -\\omega_c\\tau$ con $\\omega_c = eB/m$: nel rame a $1$ T vale circa $4\\cdot 10^{-3}$, cioè le traiettorie vere si piegano di pochi millesimi di radiante. La scena ingrandisce molto la deviazione per renderla visibile.'
        ]
      }
    ],
    foot: 'Fonte: dispense Riva, cap. 3, §3.2.4 e Tab. 3.1 (valori sperimentali dalle slide). Lastra con $t = 1$ mm e $w = 1$ cm come nell’esempio della dispensa; $\\tau$ per $\\omega_c\\tau$ dalla resistività a temperatura ambiente (Kittel, cap. 6, Tab. 3, salvo il Cu).'
  } satisfies GuideStrings
} as const

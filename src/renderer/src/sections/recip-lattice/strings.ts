/**
 * Testi della sezione «Il reticolo reciproco» (dispensa «Struttura cristallina» §13,
 * r. 1762–2047). RichText interpreta solo le formule fra $…$: niente Markdown.
 */
import type { GuideContent } from '../../ui/GuidePanel'
import type { Cubic3DId } from './manifest'

const a1 = '\\htmlData{q=a}{\\mathbf a_1}'
const a2 = '\\htmlData{q=a}{\\mathbf a_2}'
const b1 = '\\htmlData{q=a}{\\mathbf b_1}'
const b2 = '\\htmlData{q=a}{\\mathbf b_2}'
const G = '\\htmlData{q=a}{\\mathbf G}'
const R = '\\mathbf R'
const d = '\\htmlData{q=hkl}{d}'
const hk = '\\htmlData{q=hkl}{hk}'
const n = '\\htmlData{q=n}{n(\\mathbf r)}'
const om2 = '\\htmlData{q=a}{\\Omega_2}'

const CUBIC_NAME: Record<Cubic3DId, string> = { sc: 'SC', fcc: 'FCC', bcc: 'BCC' }

export const strings = {
  chapter: 'Reticolo reciproco e diffrazione',
  title: 'Il reticolo reciproco',
  toolsLabel: 'Viste e strumenti del reticolo reciproco',
  asideLabel: 'Formula viva e guida alla sezione',

  tools: {
    viewGroup: 'Vista',
    planes: 'Diretto | reciproco',
    cubic: 'Cubici in 3D',
    density: 'Densità come somma di onde',
    densityTitle: 'Costruisce n(r) di un atomo gaussiano per cella sommando un guscio di G alla volta'
  },

  params: {
    presetLabel: 'Reticolo 2D',
    presetFree: 'Libero (maniglie)',
    hLabel: 'h',
    kLabel: 'k',
    hDecrease: 'Diminuisci h',
    hIncrease: 'Aumenta h',
    kDecrease: 'Diminuisci k',
    kIncrease: 'Aumenta k',
    shells: 'Gusci di G nella somma di Fourier',
    shellsSymbol: '\\text{gusci}',
    dragNote: 'Trascina le punte di a₁ e a₂ (o usa le frecce sulla maniglia)',
    cubicGroup: 'Reticolo cubico',
    showReciprocal: 'Mostra il reciproco'
  },

  direct: {
    tag: 'RETICOLO DIRETTO',
    hintWave: (hkTxt: string): string => `creste di $e^{i\\mathbf G\\cdot\\mathbf r}$: rette ${hkTxt}`,
    hintZero: 'G = 0: l’onda è una costante',
    hintDensity: (shells: number): string => (shells === 0 ? 'solo G = 0: densità uniforme' : `n(r) con ${shells} ${shells === 1 ? 'guscio' : 'gusci'} di G`),
    aria: 'Reticolo diretto con a₁ e a₂ trascinabili, le rette (hk), le creste dell’onda e^{iG·r}, la distanza d e la direzione [hk]',
    a1Handle: 'Estremo di a₁',
    a2Handle: 'Estremo di a₂',
    gDirection: 'direzione di G'
  },

  reciprocal: {
    tag: 'RETICOLO RECIPROCO',
    hint: 'clic su un punto: sceglie G',
    hintDensity: 'pieni: i G sommati',
    aria: 'Reticolo reciproco con b₁, b₂ e il vettore G scelto; clic su un punto per scegliere G = (h, k)',
    checkAria: 'Controllo: prodotti aᵢ·bⱼ e aree delle celle',
    aDir: (i: number): string => `dir. a_${i}`
  },

  cubic: {
    tagDirect: (id: Cubic3DId): string => `CUBICI IN 3D · ${CUBIC_NAME[id]}, RETICOLO DIRETTO (UNITÀ DI a)`,
    tagReciprocal: (id: Cubic3DId, recip: Cubic3DId): string =>
      `RECIPROCO DEL ${CUBIC_NAME[id]}: ${CUBIC_NAME[recip]} (UNITÀ DI 2π/a)`,
    hint: 'trascina per ruotare',
    ariaLabel: 'Reticolo cubico in 3D con i vettori primitivi, oppure il suo reticolo reciproco con i vettori b',
    resetView: 'Vista iniziale',
    webglUnavailable: 'La grafica 3D (WebGL) non è disponibile su questo computer.',
    loading: 'Caricamento della vista 3D…',
    autoRotate: 'Rotazione',
    name: CUBIC_NAME
  },

  formula: {
    title: 'Formula viva',
    aria2D: 'b uno uguale due pi greco per a due vettore z cappello, diviso a uno scalare a due vettore z cappello',
    aria3D: 'b uno uguale due pi greco per a due vettore a tre, diviso il prodotto misto a uno a due a tre'
  },

  values: {
    kind: 'Reticolo',
    kinds: {
      oblique: 'obliquo',
      rectangular: 'rettangolare',
      'centered-rectangular': 'rettangolare centrato',
      square: 'quadrato',
      hexagonal: 'esagonale'
    } as Record<string, string>,
    direct: 'Diretto',
    reciprocal: 'Reciproco',
    g: 'Vettore G',
    planes: 'Piani',
    d10: (d: string, ortho: boolean): string => (ortho ? `2π/|b₁| = d₁₀ = ${d} Å = |a₁|` : `2π/|b₁| = d₁₀ = ${d} Å ≠ |a₁|`),
    angleB1: (deg: string): string => `angolo fra b₁ e a₁: ${deg}°`,
    zero: 'G = 0: onda costante, nessuna famiglia di piani',
    order: (nn: number, base: string): string =>
      nn === 2 ? `rette di ${base} a spaziatura dimezzata: secondo ordine` : `rette di ${base} con spaziatura divisa per ${nn}: ordine ${nn}`,
    angleDir: (deg: string): string => `angolo fra G e [hk]: ${deg}°`,
    parallel: 'G ∥ [hk]',
    density: 'Densità',
    densityNote: (sh: number, terms: number): string =>
      sh === 0 ? 'solo il termine G = 0: n = 1/Ω₂' : `${terms} vettori G ≠ 0 in ${sh} ${sh === 1 ? 'guscio' : 'gusci'}`,
    cubicDirect: 'Diretto',
    cubicRecip: 'Reciproco',
    omega: 'Ω',
    recipVolume: 'Volume reciproco',
    recipIs: (kind: string, side: string): string => `${kind} di lato ${side}`,
    tableNote: 'Vettori della tabella della dispensa (r. 1944–1958), verificati con aᵢ·bⱼ = 2πδᵢⱼ'
  },

  guide: {
    title: 'Guida',
    idea: [
      `La densità elettronica è periodica, quindi contiene solo le onde piane $e^{i${G}\\cdot\\mathbf r}$ che non cambiano spostandosi di un vettore del reticolo, cioè quelle con $e^{i${G}\\cdot${R}} = 1$: i loro $${G}$ formano il reticolo reciproco. Ogni punto $${G}$ è un’onda le cui creste sono i piani reticolari $(${hk})$, a distanza $${d} = 2\\pi/|${G}|$.`
    ],
    parameters: [
      `Trascinando $${a1}$ e $${a2}$ si ricalcolano $${b1}$ e $${b2}$: $${b1}$ resta perpendicolare ad $${a2}$ e $${b2}$ ad $${a1}$, con $\\mathbf a_i\\cdot\\mathbf b_j = 2\\pi\\delta_{ij}$. Allungare $${a1}$ accorcia $${b1}$; la cella reciproca ha area $(2\\pi)^2/${om2}$.`,
      `Gli indici $(${hk})$ scelgono $${G}_{${hk}} = h${b1} + k${b2}$: nel diretto compaiono le rette $(${hk})$, perpendicolari a $${G}$ e distanti $${d} = 2\\pi/|${G}|$. Con un fattore comune, come $(20)$, le rette sono più fitte: è il secondo ordine di $(10)$.`,
      `La direzione $[${hk}] = h${a1} + k${a2}$, tratteggiata, è parallela a $${G}$ solo nel quadrato (in 3D nel cubico): nell’obliquo non lo è.`
    ],
    tryThis: [
      `Rettangolare, $${G} = (1, 0)$: le creste distano $${d}_{10} = a = 4{,}00$ Å. Con $(2, 0)$ diventano $a/2 = 2{,}00$ Å; con $(1, 1)$ $${d}_{11} = ab/\\sqrt{a^2+b^2} = 2{,}06$ Å.`,
      `Allunga $${a1}$: $${b1}$ si accorcia e $${b2}$ non cambia. Nell’obliquo della figura scegli $(12)$: $${G}_{12}$ è perpendicolare alle rette ma non parallelo a $[12]$, e $${b1}$ non è parallelo ad $${a1}$.`,
      `Nella vista 3D il reciproco dell’FCC è un BCC di lato $4\\pi/a$ e quello del BCC un FCC; con lo strumento «Densità» aggiungi gusci di $${G}$ e guarda $${n}$ passare da un’onda agli atomi.`
    ],
    details: [
      {
        heading: 'Sviluppo di Fourier della densità',
        paragraphs: [
          `$${n} = \\sum_{${G}} n_{${G}}\\,e^{i${G}\\cdot\\mathbf r}$ con $n_{${G}} = \\frac{1}{V_c}\\int_{\\text{cella}} ${n}\\,e^{-i${G}\\cdot\\mathbf r}\\,dV$. La periodicità $n(\\mathbf r + \\mathbf T) = ${n}$ per ogni $\\mathbf T$ impone $e^{i${G}\\cdot\\mathbf T} = 1$. In 1D i $${G}$ sono i multipli di $2\\pi/a$, e $n_{-p} = n_p^*$ perché $n$ è reale (r. 1776–1815).`
        ]
      },
      {
        heading: 'Vettori primitivi reciproci',
        paragraphs: [
          `$\\mathbf b_1 = 2\\pi\\,\\mathbf a_2\\times\\mathbf a_3/[\\mathbf a_1\\cdot(\\mathbf a_2\\times\\mathbf a_3)]$ e cicliche: i tre denominatori sono lo stesso volume $\\Omega$, e la cella reciproca ha volume $(2\\pi)^3/\\Omega$. In 2D si prende $\\mathbf a_3 = \\hat{\\mathbf z}$: $${b1} = 2\\pi\\,${a2}\\times\\hat{\\mathbf z}/${om2}$. Il reciproco è un reticolo di Bravais e il reciproco del reciproco è il diretto (r. 1816–1860).`,
          `Cubici (tabella r. 1944–1958): SC → SC di lato $2\\pi/a$, volume $(2\\pi/a)^3$; FCC ($\\Omega = a^3/4$) → BCC di lato $4\\pi/a$, volume $4(2\\pi/a)^3$; BCC ($\\Omega = a^3/2$) → FCC di lato $4\\pi/a$, volume $2(2\\pi/a)^3$.`
        ]
      },
      {
        heading: 'Perché G è normale ai piani e d = 2π/|G|',
        paragraphs: [
          `Il piano $(hkl)$ più vicino all’origine taglia gli assi in $\\mathbf a_1/h$, $\\mathbf a_2/k$, $\\mathbf a_3/l$; il vettore $\\mathbf a_1/h - \\mathbf a_3/l$ giace nel piano e $(\\mathbf a_1/h - \\mathbf a_3/l)\\cdot${G}_{hkl} = 2\\pi - 2\\pi = 0$. La distanza è la proiezione di $\\mathbf a_1/h$ sulla normale: $${d}_{hkl} = 2\\pi/|${G}_{hkl}|$. Per una cella ortogonale $1/${d}^2 = h^2/a^2 + k^2/b^2 + l^2/c^2$ (r. 1982–2047).`
        ]
      },
      {
        heading: 'Errori da non ripetere',
        paragraphs: [
          `Qui $|${G}| = 2\\pi/${d}$ e $|\\mathbf k| = 2\\pi/\\lambda$, mai la convenzione dei cristallografi $|${G}| = 1/${d}$. La tabella delle slide sui cubici è sbagliata: i $\\mathbf b_i$ del FCC non formano una terna, quelli del BCC sono in ordine sbagliato e i volumi di FCC e BCC sono scambiati (r. 1963–1973). $${G}_{hkl} \\parallel [hkl]$ vale solo nel cubico, non in generale come dice una slide (r. 2016–2020).`
        ]
      }
    ],
    foot:
      'Scelte dell’app, non della dispensa: le lunghezze dei preset (a = 4,00 Å, b = 2,40 Å, quadrato ed esagonale con a = 3,50 Å; l’obliquo riprende le proporzioni della figura «reciproco» con a = 4,00 Å) e l’atomo gaussiano dello strumento «Densità» (un elettrone per cella, larghezza σ pari a 0,13 volte il vettore primitivo più corto), che serve solo a illustrare lo sviluppo di Fourier. Nella vista 3D le lunghezze sono in unità di a (diretto) e di 2π/a (reciproco).'
  } satisfies GuideContent
} as const

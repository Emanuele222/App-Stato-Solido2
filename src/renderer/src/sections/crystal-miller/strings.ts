/**
 * Testi della sezione «Direzioni e piani: indici di Miller» (dispensa §11, §12–§14).
 * Nessun riferimento di riga (r.) a schermo, nessun '_' letterale, nessun '**' Markdown.
 */
import type { Lattice2DKind } from '../../physics'
import type { GuideContent } from '../../ui/GuidePanel'
import type { DirectionPresetId, Lattice2DPresetId, NonCubicSystemId, PresetId } from './manifest'

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`
const hkl = q('hkl', 'hkl')
const uvw = q('hkl', 'uvw')
const dhkl = q('hkl', 'd_{hkl}')
const p = q('hkl', 'p')
const qr = q('hkl', 'q')
const r = q('hkl', 'r')
const a = q('a', 'a')
const b = q('a', 'b')
const c = q('a', 'c')

export const strings = {
  chapter: 'Cristallografia',
  title: 'Direzioni e piani: indici di Miller',
  toolsLabel: 'Viste e strumenti della sezione',
  asideLabel: 'Formula viva, tabella e guida alla sezione',

  views: {
    group: 'Vista',
    plane3d: 'Dal piano agli indici',
    family2d: 'Famiglie in 2D',
    plane3dTag: 'Dal piano agli indici',
    family2dTag: 'Famiglie in 2D',
    plane3dAria:
      'Modello 3D della cella con assi a, b, c, maniglie per le intercette p, q, r, piano ritagliato (hkl), piani paralleli, spaziatura d e normale',
    family2dAria:
      'Reticolo bidimensionale con la famiglia di rette parallele (hk), la spaziatura interplanare d e tutti i punti del reticolo'
  },

  viewerLabels: {
    resetView: 'Vista iniziale',
    webglUnavailable: 'WebGL non disponibile in questo browser: il modello 3D non può essere disegnato.',
    loading: 'Caricamento della scena 3D…',
    autoRotate: 'Ruota',
    hint: 'Trascina: ruota · trascina le maniglie viola sugli assi per p, q, r'
  },

  viewerLabelsInverse: {
    resetView: 'Vista iniziale',
    webglUnavailable: 'WebGL non disponibile in questo browser: il modello 3D non può essere disegnato.',
    loading: 'Caricamento della scena 3D…',
    autoRotate: 'Ruota',
    hint: 'Trascina: ruota'
  },

  tools: {
    directions: 'Direzioni [uvw]',
    directionsTitle: 'Mostra il vettore direzione [uvw], gli estremi P₁ → P₂ e la famiglia ⟨uvw⟩',
    nonCubic: 'Cella non cubica',
    nonCubicTitle: 'Modifica rapporti assiali e angoli per verificare che [hkl] ⊥ (hkl) vale solo nel cubico'
  },

  params: {
    presetLabel: 'Tabella §11',
    presetFree: 'Libero',
    presets: {
      p100: '(100) — 1, ∞, ∞',
      p110: '(110) — 1, 1, ∞',
      p111: '(111) — 1, 1, 1',
      p200: '(200) — ½, ∞, ∞',
      p210: '(210) — ½, 1, ∞',
      p102: '(102) — 1, ∞, ½',
      'p-102': '(1̄02) — −1, ∞, ½',
      p233: '(233) — 3, 2, 2',
      p221: '(221) — ½, ½, 1 (obliqui)'
    } satisfies Record<PresetId, string>,
    modeGroup: 'Modo di controllo',
    modeIntercepts: 'Intercette → (hkl)',
    modeHkl: '(hkl) → Piano',
    aLabel: 'Costante reticolare a',
    interceptsGroup: 'Intercette p, q, r sugli assi a, b, c',
    axisLabels: ['Intercetta p sull’asse a', 'Intercetta q sull’asse b', 'Intercetta r sull’asse c'] as const,
    axisInfAria: [
      'Rendi il piano parallelo all’asse a (p = ∞)',
      'Rendi il piano parallelo all’asse b (q = ∞)',
      'Rendi il piano parallelo all’asse c (r = ∞)'
    ] as const,
    infButton: '∞',
    hklSteppersGroup: 'Indici di Miller h, k, l',
    hklLabels: ['Indice h', 'Indice k', 'Indice l'] as const,
    hklDec: ['Diminuisci h', 'Diminuisci k', 'Diminuisci l'] as const,
    hklInc: ['Aumenta h', 'Aumenta k', 'Aumenta l'] as const
  },

  directions: {
    group: 'Direzione [uvw]',
    modeUvw: 'Indici [uvw]',
    modePoints: 'Da P₁ a P₂',
    presetsLabel: 'Esempi:',
    presets: {
      d100: '[100]',
      d110: '[110]',
      d111: '[111]',
      d210: '[210]',
      d112: '[112]',
      'd-1-10': '[1̄1̄0] (110→000)'
    } satisfies Record<DirectionPresetId, string>,
    uvwLabels: ['u', 'v', 'w'] as const,
    uvwDec: ['Diminuisci u', 'Diminuisci v', 'Diminuisci w'] as const,
    uvwInc: ['Aumenta u', 'Aumenta v', 'Aumenta w'] as const,
    p1Label: 'P₁',
    p2Label: 'P₂',
    coordLabels: ['x', 'y', 'z'] as const
  },

  nonCubic: {
    group: 'Sistema cristallino della cella',
    systems: {
      tetragonal: 'Tetragonale',
      orthorhombic: 'Ortorombico',
      hexagonal: 'Esagonale',
      monoclinic: 'Monoclino',
      triclinic: 'Obliquo (triclino)'
    } satisfies Record<NonCubicSystemId, string>,
    cubicReturn: 'Cubico (reset)',
    bRatio: 'Rapporto b / a',
    cRatio: 'Rapporto c / a',
    alpha: 'Angolo α',
    beta: 'Angolo β',
    gamma: 'Angolo γ',
    systemNotes: {
      tetragonal: 'a = b ≠ c · α = β = γ = 90°',
      orthorhombic: 'a ≠ b ≠ c · α = β = γ = 90°',
      hexagonal: 'a = b ≠ c · α = β = 90°, γ = 120°',
      monoclinic: 'a ≠ b ≠ c · α = γ = 90° ≠ β',
      triclinic: 'assi obliqui: a ≠ b ≠ c · α ≠ β ≠ γ'
    } satisfies Record<NonCubicSystemId, string>
  },

  view2d: {
    latticeGroup: 'Reticolo 2D',
    lattices: {
      square: 'Quadrato',
      rectangular: 'Rettangolare',
      hexagonal: 'Esagonale',
      oblique: 'Obliquo'
    } satisfies Record<Lattice2DPresetId, string>,
    familyGroup: 'Famiglie notevoli (hk)',
    hLabel: 'h',
    kLabel: 'k',
    hDec: 'Diminuisci h',
    hInc: 'Aumenta h',
    kDec: 'Diminuisci k',
    kInc: 'Aumenta k',
    aLabel: 'Lunghezza a₁',
    ratioLabel: 'Rapporto |a₂|/|a₁|',
    phiLabel: 'Angolo φ fra a₁ e a₂',
    hint: 'Trascina le punte di a₁ e a₂: ogni retta parallela passa per i punti reticolari',
    a1Handle: 'Estremo del vettore a₁',
    a2Handle: 'Estremo del vettore a₂',
    kinds: {
      oblique: 'obliquo',
      rectangular: 'rettangolare',
      'centered-rectangular': 'rettangolare centrato',
      square: 'quadrato',
      hexagonal: 'esagonale'
    } satisfies Record<Lattice2DKind, string>
  },

  scene: {
    cubicLabel: 'Cubico',
    invalidPlaneTitle: 'Piano non definito',
    invalidPlaneNote: 'Almeno un’intercetta deve essere finita (almeno un indice non nullo).',
    invalidCellNote: 'Angoli non validi per una cella 3D (vettori complanari).',
    perpLabel: '[hkl] ⊥ (hkl)',
    nonPerpLabel: '∠( [hkl], normale ) =',
    halvedPlanesChip: 'piani a spaziatura dimezzata',
    allPoints2dChip: (n: number): string => `tutti i ${n} punti nella finestra giacciono sulle rette`,
    subPlanes2dChip: (factor: number): string => `spaziatura ridotta a 1/${factor}: le rette intermedie passano tra i punti`,
    invalid2dTitle: '(00) non definisce una famiglia di rette',
    invalid2dNote: 'Imposta almeno uno tra h e k diverso da zero.'
  },

  table: {
    title: 'Passaggi (dispensa, tab. §11)',
    colIntercepts: 'Intercette',
    colReciprocals: 'Reciproci',
    colMultiplier: 'Operazione',
    colIndices: 'Indici',
    noOp: '—',
    halvedNote: 'Non si divide per 2: $(200)$ indica piani a spaziatura dimezzata ($d_{200} = d_{100}/2$).',
    reducedFactorNote: (factor: number): string =>
      `Non si divide per ${factor}: i piani $(nh\\,nk\\,nl)$ hanno spaziatura ridotta a $1/${factor}$ rispetto alla famiglia primitiva.`
  },

  formula: {
    title: 'Formula viva',
    aria3d: 'Definizione degli indici di Miller come reciproci delle intercette e spaziatura interplanare',
    aria2d: 'Spaziatura e densità lineare delle rette di una famiglia (hk) in 2D'
  },

  values: {
    familyPlanes: 'Famiglia {hkl}',
    planesCount: (n: number): string => `${n} piani equivalenti`,
    spacing: 'Spaziatura',
    angleLabel: 'Angolo [hkl]–normale',
    angleZeroCubic: '0,00° (nel cubico [hkl] ⊥ (hkl))',
    angleZeroSpecial: '0,00° (asse di simmetria ortogonale)',
    angleNonZero: (deg: string): string => `${deg}° — non perpendicolari`,
    directionLabel: 'Direzione [uvw]',
    directionInvalid: 'scegli P₁ ≠ P₂ oppure almeno un indice ≠ 0',
    directionFamily: 'Famiglia ⟨uvw⟩',
    directionsCount: (n: number): string => `${n} direzioni equivalenti`,
    intercepts2d: 'Intercette',
    lineSpacing2d: 'Passo lungo retta',
    density2d: 'densità lineare',
    verification2d: 'Punti sulle rette',
    verificationPrimitive: (count: number): string => `tutti i ${count} punti verificati giacciono sulle rette (famiglia primitiva)`,
    verificationScaled: (count: number, factor: number): string =>
      `tutti i ${count} punti giacciono su 1 retta ogni ${factor} (spaziatura $1/${factor}$)`,
    lattice2dLabel: 'Reticolo 2D'
  },

  guide: {
    title: 'Guida',
    idea: [
      `Gli indici $(${hkl})$ sono i reciproci delle intercette $(${p},\\,${qr},\\,${r})$ sugli assi $(${a},\\,${b},\\,${c})$ ridotti ai più piccoli interi: un piano parallelo a un asse lo taglia all’infinito ($1/\\infty = 0$), mentre intercette più piccole avvicinano i piani e fanno crescere gli indici. $(${hkl})$ e $(\\bar{h}\\bar{k}\\bar{l})$ indicano la stessa famiglia di piani paralleli ed equidistanti.`,
      `Le quattro parentesi distinguono quattro oggetti diversi: $[${uvw}]$ è una direzione, $\\langle ${uvw}\\rangle$ la famiglia delle direzioni equivalenti per simmetria (nel cubico $\\langle 100\\rangle = 6$, $\\langle 110\\rangle = 12$, $\\langle 111\\rangle = 8$), $(${hkl})$ una famiglia di piani paralleli e $\\{${hkl}\\}$ l’insieme dei piani equivalenti per simmetria.`
    ],
    parameters: [
      `Trascina le maniglie viola sugli assi o usa i cursori di $${p}$, $${qr}$, $${r}$ (con $\\infty$ per rendere il piano parallelo all’asse) per seguire in diretta i quattro passi della tabella; con «$(hkl) \\to$ Piano» fissi direttamente gli indici e leggi le intercette.`,
      `Nel piano $(200)$ da $\\frac12\\,\\infty\\,\\infty$ i numeri non vanno divisi per $2$: indica piani a spaziatura dimezzata ($${q('hkl', 'd_{200}')} = ${q('hkl', 'd_{100}')}/2$), fondamentali nella diffrazione; in «Famiglie in 2D» vedi senza prospettiva che ogni famiglia primitiva contiene tutti i punti del reticolo e che rette più distanziate ($${dhkl}$ maggiore) sono anche più ricche di punti.`,
      `Con «Cella non cubica» deformi $${b}/${a}$, $${c}/${a}$ e gli angoli $\\alpha, \\beta, \\gamma$: la direzione $[hkl] = h\\mathbf{a}+k\\mathbf{b}+l\\mathbf{c}$ segue gli assi diretti, mentre la normale $\\mathbf{n}_\\perp$ segue gli assi reciproci e si inclina dal lato opposto. Così $[hkl] \\perp (hkl)$ vale sempre solo nel sistema cubico.`
    ],
    tryThis: [
      'Apri «Tabella §11» e prova $(200)$ ($\\frac{1}{2}, \\infty, \\infty$) rispetto a $(100)$: verifica che la spaziatura dimezza ($d_{200} = d_{100}/2$) e che compare il piano intermedio a $x = a/2$. Prova $(233)$ da intercette $3, 2, 2$ e $(\\bar{1}02)$ da $-1, \\infty, \\frac{1}{2}$.',
      'Attiva «Direzioni [uvw]» e confronta $[100]$ ($6$), $[110]$ ($12$) e $[111]$ ($8$) nel cubico; poi passa a «Da $P_1$ a $P_2$» con $P_1 = 110$ e $P_2 = 000$ per ottenere $[\\bar{1}\\bar{1}0]$.',
      'Con $(233)$ attivo, apri «Cella non cubica»: nel cubico l’angolo tra $[233]$ e la normale è $0{,}00^\\circ$; seleziona «Tetragonale» ($c/a = 1{,}50$) e osserva i due vettori separarsi ($22{,}28^\\circ$). Passa infine a «Famiglie in 2D» per confrontare $(10)$ e $(11)$.'
    ],
    details: [
      {
        heading: 'Come si trovano gli indici (hkl) (§11)',
        paragraphs: [
          '1) Si leggono le intercette $p, q, r$ con gli assi $\\mathbf{a}, \\mathbf{b}, \\mathbf{c}$ in unità delle costanti reticolari (se il piano passa per l’origine si usa un piano parallelo). 2) Se ne fanno i reciproci ($1/\\infty = 0$). 3) Se compaiono frazioni si moltiplica per il minimo comune denominatore. 4) Si scrivono gli indici tra tonde senza virgole, con la barra sopra quelli negativi (es. $(\\bar{1}02)$).',
          'Gli indici si definiscono allo stesso modo anche con assi obliqui (es. intercette $\\frac{1}{2}, \\frac{1}{2}, 1 \\to (221)$), perché le intercette sono misurate lungo i vettori del reticolo.'
        ]
      },
      {
        heading: 'Le nove righe della tabella §11',
        paragraphs: [
          '$1, \\infty, \\infty \\to (100)$; $1, 1, \\infty \\to (110)$; $1, 1, 1 \\to (111)$; $\\frac{1}{2}, \\infty, \\infty \\to (200)$; $\\frac{1}{2}, 1, \\infty \\to (210)$; $1, \\infty, \\frac{1}{2} \\to (102)$; $-1, \\infty, \\frac{1}{2} \\to (\\bar{1}02)$; $3, 2, 2 \\to \\frac{1}{3}, \\frac{1}{2}, \\frac{1}{2} \\xrightarrow{\\times 6} (233)$; $\\frac{1}{2}, \\frac{1}{2}, 1$ (assi obliqui) $\\to (221)$.'
        ]
      },
      {
        heading: 'Distanza interplanare d e normale (§12–§14)',
        paragraphs: [
          'Nel cubico ${d_{hkl}} = a/\\sqrt{h^2+k^2+l^2}$; nell’ortorombico $1/d^2 = h^2/a^2 + k^2/b^2 + l^2/c^2$; nell’esagonale ($\\gamma = 120^\\circ$) $1/d^2 = \\frac{4}{3}(h^2+hk+k^2)/a^2 + l^2/c^2$. In qualunque reticolo la normale a $(hkl)$ è $\\mathbf{G}_{hkl} = h\\mathbf{b}_1 + k\\mathbf{b}_2 + l\\mathbf{b}_3$ e vale $d_{hkl} = 2\\pi/|\\mathbf{G}_{hkl}|$.',
          'Poiché $\\mathbf{b}_i \\parallel \\mathbf{a}_i$ e tutti uguali solo nel sistema cubico, $[hkl] \\perp (hkl)$ vale in generale soltanto nel cubico (es. $[233] \\perp (233)$).'
        ]
      },
      {
        heading: 'Errori tipici da evitare',
        paragraphs: [
          'Usare le intercette direttamente invece dei loro reciproci; ridurre $(200)$ a $(100)$ dimenticando che $(200)$ ha spaziatura dimezzata; scrivere le coordinate dei punti tra parentesi tonde (riservate ai piani $(hkl)$: i punti si scrivono senza parentesi né virgole, come $\\frac{1}{2}\\frac{1}{2}\\frac{1}{2}$); supporre che $[hkl] \\perp (hkl)$ valga anche nelle celle non cubiche.'
        ]
      }
    ],
    foot:
      'Contenuti e tabella dalla dispensa «Struttura cristallina» (§11–§14). Costante reticolare iniziale a = 4,00 Å e parametri delle celle non cubiche (es. obliquo per (221) con b/a = 1,25; c/a = 1,15; α = 82°, β = 104°, γ = 74°) scelti per la visualizzazione.'
  } satisfies GuideContent
}

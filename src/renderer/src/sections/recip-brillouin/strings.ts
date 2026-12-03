/**
 * Testi della sezione «Zone di Brillouin» (dispensa «Struttura cristallina» §13,
 * r. 2310–2390; §5 r. 392–431; E33 r. 3497–3503). RichText legge solo $…$: niente Markdown.
 */
import type { GuideContent } from '../../ui/GuidePanel'
import type { Lattice2DId, Lattice3DId } from './manifest'

const k = '\\htmlData{q=k}{\\mathbf k}'
const kp = "\\htmlData{q=k}{\\mathbf k'}"
const G = '\\htmlData{q=a}{\\mathbf G}'
const a = '\\htmlData{q=a}{a}'
const om2 = '\\htmlData{q=a}{\\Omega_2}'

const LATTICE_3D_NAMES: Record<Lattice3DId, string> = {
  fcc: 'FCC',
  bcc: 'BCC',
  sc: 'SC'
}

const POLY_3D_NAMES: Record<Lattice3DId, string> = {
  fcc: 'ottaedro troncato',
  bcc: 'dodecaedro rombico',
  sc: 'cubo'
}

const RECIP_3D_NAMES: Record<Lattice3DId, string> = {
  fcc: 'BCC (lato 4π/a)',
  bcc: 'FCC (lato 4π/a)',
  sc: 'SC (lato 2π/a)'
}

export const strings = {
  chapter: 'Reticolo reciproco e diffrazione',
  title: 'Zone di Brillouin',
  toolsLabel: 'Viste delle zone di Brillouin',
  asideLabel: 'Formula viva e guida alla sezione',

  views: {
    group: 'Vista',
    zones2d: 'Zone in 2D',
    bz3d: 'Prima zona in 3D'
  },

  params: {
    lattice2dLabel: 'Reticolo 2D',
    lattice2dFree: 'Preset',
    aLabel: 'Passo reticolare a',
    shellsLabel: 'Gusci di G (zone mostrati)',
    shellsSymbol: '\\text{zone}',
    foldZoneLabel: 'Zona da ripiegare',
    foldZoneOption: (n: number): string => `${n}ª`,
    foldButton: 'Ripiega',
    foldButtonTitle: 'Trasla i frammenti della zona scelta di opportuni vettori −G dentro la 1ª zona',
    dragHint: 'Trascina k (si aggancia ai piani di Bragg)',
    lattice3dLabel: 'Reticolo 3D',
    lattice3dFree: 'Reticolo'
  },

  scene2d: {
    tag: 'ZONE DI BRILLOUIN IN 2D · RETICOLO RECIPROCO',
    hintDefault: 'rette tratteggiate: piani di Bragg · trascina k o clicca un punto',
    hintBragg: (hkTxt: string): string => `k sul piano di Bragg di G = (${hkTxt}): diffrazione k′ = k − G`,
    hintFolded: (n: number): string => `zona ${n}ª ripiegata nella 1ª zona: ricopre esattamente la prima`,
    ariaLabel: 'Spazio reciproco 2D con i piani di Bragg, le zone di Brillouin numerate e il vettore k trascinabile',
    kHandleAria: 'Estremo del vettore d’onda k',
    chipZone: (n: number): string => `k nella ${n}ª zona`,
    chipOnBragg: (hkTxt: string, zone: number): string => `k sul piano di Bragg (${hkTxt}) · ${zone}ª zona`,
    chipDiffraction: (kNorm: string, kpNorm: string): string => `|k′| = ${kpNorm} Å⁻¹ = |k| = ${kNorm} Å⁻¹`,
    chipFolded: (n: number): string => `zona ${n}ª ripiegata → copre la 1ª`,
    areasPrefix: 'Aree:',
    areasZone: (n: number, val: string): string => `${n}ª ${val}`,
    areasFormula: (expected: string): string => `= (2π)²/Ω₂ = ${expected} Å⁻²`
  },

  scene3d: {
    tag: (id: Lattice3DId): string => `PRIMA ZONA DI BRILLOUIN IN 3D · ${LATTICE_3D_NAMES[id]} (${POLY_3D_NAMES[id].toUpperCase()})`,
    hintFcc: 'cammino L–Γ–X–W–K–Γ di «Bande dei materiali veri» · trascina per ruotare',
    hintOther: 'trascina per ruotare · +/− zoom · frecce',
    viewer: {
      ariaLabel: 'Prima zona di Brillouin in tre dimensioni con i punti di alta simmetria',
      resetView: 'Vista iniziale',
      webglUnavailable: 'La grafica 3D (WebGL) non è disponibile su questo computer.',
      loading: 'Caricamento della vista 3D…',
      autoRotate: 'Rotazione',
      hint: 'trascina per ruotare'
    },
    names: LATTICE_3D_NAMES,
    polyNames: POLY_3D_NAMES,
    recipNames: RECIP_3D_NAMES
  },

  formula: {
    title: 'Formula viva',
    aria2D: 'k scalare mezzo G uguale mezzo G al quadrato, e k primo uguale k meno G',
    aria3D: 'k scalare mezzo G uguale mezzo G al quadrato'
  },

  values: {
    latticeKind: 'Reticolo',
    latticeKinds: {
      square: 'quadrato',
      rectangular: 'rettangolare',
      hexagonal: 'esagonale',
      oblique: 'obliquo'
    } as Record<Lattice2DId, string>,
    zoneAreaLabel: 'Area zone',
    zoneAreasDetail: (parts: string): string => `aree calcolate: ${parts} Å⁻²`,
    squareBoundsE33: (piOverA: string, twoPiOverA: string): string =>
      `E33: 1ª |k_x|, |k_y| < ${piOverA} (π/a); 2ª fino a |k_x|+|k_y| < ${twoPiOverA} (2π/a) Å⁻¹`,
    kLabel: 'Vettore k',
    kZone: (n: number): string => `${n}ª zona (${n - 1} ${n - 1 === 1 ? 'piano attraversato' : 'piani attraversati'})`,
    kReduced: 'Ripiegato',
    kAlreadyFirstZone: 'già nella 1ª zona',
    braggLabel: 'Bragg',
    braggActive: (hkTxt: string): string => `attivo su G = (${hkTxt}): diffrazione k′ = k − G`,
    braggNearest: (hkTxt: string): string => `più vicino G = (${hkTxt}): k non è sul piano`,
    polyhedronLabel: 'Poliedro (1ª zona)',
    facesFcc: (hex: number, sq: number): string => `14 facce (${hex} esagoni + ${sq} quadrati)`,
    facesBcc: (tot: number): string => `${tot} facce rombiche`,
    facesSc: (tot: number): string => `${tot} facce quadrate`,
    recipLatticeLabel: 'Reciproco (= WS di)',
    volumeLabel: 'Volume (1ª zona)',
    pointsLabel: 'Punti notevoli',
    fccPathNote: 'Cammino L–Γ–X–W–K–Γ evidenziato: è lo stesso asse delle bande in «Bande dei materiali veri».'
  },

  guide: {
    title: 'Guida',
    idea: [
      `I piani di Bragg sono gli assi dei segmenti $O\\text{–}${G}$: un’onda con vettore d’onda $${k}$ che termina su un piano di Bragg soddisfa $\\mathbf k\\cdot(\\frac12\\mathbf G) = (\\frac12G)^2$ ed è diffratta in $${kp} = ${k} - ${G}$ con lo stesso modulo.`,
      `I piani di Bragg dividono lo spazio reciproco nelle zone di Brillouin: la 1ª zona è la cella di Wigner–Seitz del reticolo reciproco, la $n$-esima raccoglie i punti raggiungibili attraversando $n - 1$ piani, e tutte le zone hanno la stessa area.`
    ],
    parameters: [
      `Il menu e il passo $${a}$ determinano il reticolo reciproco ($\\propto 1/${a}$) e l’area comune $(2\\pi)^2/${om2}$ di ogni zona; lo slider delle zone aggiunge i piani di Bragg di altri vettori $${G}$ fino al quarto ordine.`,
      `Trascinando $${k}$ (si aggancia da solo alle rette tratteggiate) leggi l’indice di zona; quando tocca un piano di Bragg compaiono il $${G}$ responsabile e l’onda diffratta $${kp} = ${k} - ${G}$.`,
      `Scegli una zona ($2ª$, $3ª$ o $4ª$) e premi «Ripiega»: i suoi pezzi traslano di vettori $-${G}$ e ricoprono esattamente la 1ª zona, mostrando l’equivalenza $\\mathbf k \\leftrightarrow \\mathbf k + \\mathbf G$ vista in «Reticolo vuoto e schemi di zona».`
    ],
    tryThis: [
      `Quadrato (E33): verifica che la 1ª zona è $|k_x|, |k_y| < \\pi/${a}$, la 2ª arriva a $|k_x| + |k_y| < 2\\pi/${a}$ e tutte le zone hanno area $(2\\pi/${a})^2$. Premi «Ripiega» sulla 2ª zona e poi sulla 3ª.`,
      `Trascina $${k}$ fino a toccare una retta di Bragg (es. $(1, 0)$ o $(1, 1)$): $${k}$ si aggancia, vedi $${kp} = ${k} - ${G}$ con $|${kp}| = |${k}|$, e poi cambia reticolo in esagonale o obliquo.`,
      `Passa a «Prima zona in 3D»: confronta l’ottaedro troncato dell’FCC ($14$ facce, $4(2\\pi/${a})^3$, con il cammino $L\\text{–}\\Gamma\\text{–}X\\text{–}W\\text{–}K\\text{–}\\Gamma$ di «Bande dei materiali veri») con il dodecaedro rombico del BCC ($12$ facce, $2(2\\pi/${a})^3$).`
    ],
    details: [
      {
        heading: 'Dalla condizione di Laue ai piani di Bragg (k′ = k − G)',
        paragraphs: [
          `Dividendo per $4$ la condizione di Laue $2\\mathbf k\\cdot\\mathbf G = G^2$ (§13, r. 2320–2336) si ottiene $\\mathbf k\\cdot(\\frac12\\mathbf G) = (\\frac12G)^2$: la proiezione di $\\mathbf k$ lungo $\\mathbf G$ vale $\\frac12 G$, cioè la punta di $\\mathbf k$ sta sull’asse del segmento $O\\mathbf G$ (piano di Bragg). L’onda diffratta è $\\mathbf k' = \\mathbf k - \\mathbf G$, con $|\\mathbf k'| = |\\mathbf k|$.`,
          `Nota sulle convenzioni (r. 2332 vs §13 Laue/Ewald): qui scriviamo $\\mathbf k' = \\mathbf k - \\mathbf G$ (costruzione di Brillouin nella dispensa), mentre nella sezione «Laue ed Ewald» usiamo $\\Delta\\mathbf k = \\mathbf k' - \\mathbf k = \\mathbf G$, ossia $\\mathbf k' = \\mathbf k + \\mathbf G$. Le due forme sono equivalenti perché $-\\mathbf G$ appartiene ancora al reticolo reciproco.`
        ]
      },
      {
        heading: 'Wigner–Seitz e uguale area di tutte le zone',
        paragraphs: [
          `La 1ª zona è la cella di Wigner–Seitz del reticolo reciproco (§5 r. 392–431, §13 r. 2311–2315): raccoglie i punti più vicini all’origine $O$ che a ogni altro $\\mathbf G \\neq 0$. In generale la $n$-esima zona è l’insieme dei punti per cui esattamente $n - 1$ punti del reticolo reciproco sono più vicini di $O$ (r. 2349–2352).`,
          `Ogni zona ha esattamente l’area $(2\\pi)^2/\\Omega_2$ (in 3D il volume $(2\\pi)^3/\\Omega$) della prima (r. 2372–2379): traslando ogni frammento di un opportuno $-\\mathbf G$, la zona ricopre la 1ª senza buchi né sovrapposizioni, perché $\\mathbf k$ e $\\mathbf k + \\mathbf G$ rappresentano la stessa onda nel cristallo (vedi «Reticolo vuoto e schemi di zona» e «Celle: primitiva, convenzionale, Wigner–Seitz»).`
        ]
      },
      {
        heading: 'Prima zona di FCC, BCC e SC in 3D',
        paragraphs: [
          `Il reciproco dell’FCC è un BCC, quindi la 1ª zona dell’FCC è la cella di Wigner–Seitz del BCC: un ottaedro troncato con $8$ facce esagonali (perpendicolari ai primi vicini $\\frac{2\\pi}{a}(\\pm 1,\\pm 1,\\pm 1)$) e $6$ facce quadrate (dai secondi vicini $\\frac{2\\pi}{a}(\\pm 2,0,0)$ e perm.), di volume $4(2\\pi/a)^3$ (r. 2381–2389). Contiene il cammino $L\\text{–}\\Gamma\\text{–}X\\text{–}W\\text{–}K\\text{–}\\Gamma$ della sezione «Bande dei materiali veri».`,
          `Il reciproco del BCC è un FCC, quindi la 1ª zona del BCC è la cella di Wigner–Seitz del FCC: un dodecaedro rombico con $12$ facce rombiche (dai $12$ primi vicini $\\frac{2\\pi}{a}(\\pm 1,\\pm 1,0)$ e perm.), di volume $2(2\\pi/a)^3$, con i punti $\\Gamma, H, N, P$. Per lo SC il reciproco è ancora SC e la 1ª zona è il cubo $[-\\pi/a, \\pi/a]^3$ di volume $(2\\pi/a)^3$.`
        ]
      },
      {
        heading: 'Errori da non ripetere',
        paragraphs: [
          `Nelle slide 3D del corso i titoli «FCC» e «BCC» indicano il reticolo di cui il poliedro è la cella di Wigner–Seitz e risultano scambiati rispetto al cristallo (r. 2384–2387): l’ottaedro troncato è la 1ª zona dell’FCC, il dodecaedro rombico è quella del BCC.`,
          `Tutte le zone di Brillouin hanno la stessa area: la 2ª zona sembra più estesa perché circonda la prima, ma i suoi quattro triangoli sommati danno esattamente $(2\\pi)^2/\\Omega_2$.`
        ]
      }
    ],
    foot:
      'Scelte dell’app, non della dispensa: i rapporti dei reticoli rettangolare (b = 0,60 a) e obliquo (a₂ = (0,4; 0,9) a, come nella figura «reciproco»), il valore predefinito a = 3,00 Å, i punti di alta simmetria 3D (L, Γ, X, W, K dell’FCC da «Bande dei materiali veri»; H, N, P del BCC; X, M, R dello SC) e la scala di toni neutri/blu usata per numerare le zone.'
  } satisfies GuideContent
} as const

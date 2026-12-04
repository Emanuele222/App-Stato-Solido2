/**
 * Testi della sezione «Reticoli cubici ed esagonale compatto» (dispensa §7–§9).
 * RichText interpreta solo le formule fra $…$: niente asterischi Markdown.
 */
import type { CrystalSystem } from '../../physics'
import type { GuideContent } from '../../ui/GuidePanel'
import type { LayerLetter, PresetId, StructureKind } from './manifest'
import type { CountingSummary, StackingKind } from './model'

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`
const aTex = q('a', 'a')
const cTex = q('a', 'c')
const rTex = q('rAtom', 'R')
const rContTex = q('rAtom', 'R_{\\mathrm{cont}}')
const fTex = q('rAtom', 'f')
const omegaTex = q('a', '\\Omega')

function countingTerms(cnt: CountingSummary): string {
  if (cnt.isHexPrism) {
    const parts = [`${cnt.vertex}×⅙`, `${cnt.face}×½`]
    if (cnt.interior > 0) parts.push(`${cnt.interior}×1`)
    return `${parts.join(' + ')} = ${cnt.total}`
  }
  const parts = [`${cnt.vertex}×⅛`]
  if (cnt.face > 0) parts.push(`${cnt.face}×½`)
  if (cnt.interior > 0) parts.push(`${cnt.interior}×1`)
  return `${parts.join(' + ')} = ${cnt.total}`
}

export const strings = {
  chapter: 'Cristallografia',
  title: 'Reticoli cubici ed esagonale compatto',
  toolsLabel: 'Viste e strumenti della sezione',
  asideLabel: 'Formula viva e guida alla sezione',

  views: {
    group: 'Vista',
    cell: 'Cella e sfere',
    stack: 'Impilamento',
    cellTag: 'Cella e sfere',
    stackTopTag: 'Strato A: siti B e C',
    stack3dTag: 'Impilamento 3D',
    cellAria: 'Modello 3D della cella cristallina con sfere regolabili fino al contatto, primi e secondi vicini, cella primitiva e conteggio',
    bravais14Aria: 'Modello 3D della cella convenzionale e primitiva del reticolo di Bravais selezionato fra i 14 reticoli 3D',
    stack3dAria: 'Modello 3D degli strati compatti impilati in sequenza ABAB (HCP) o ABCABC (FCC lungo [111])',
    stackTopAria: 'Vista dall’alto dello strato compatto A con gli incavi triangolari B e C cliccabili'
  },

  viewerLabels: {
    resetView: 'Vista iniziale',
    webglUnavailable: 'WebGL non disponibile in questo browser: il modello 3D non può essere disegnato.',
    loading: 'Caricamento della scena 3D…',
    autoRotate: 'Ruota',
    hint: 'Trascina: ruota · clic: atomo'
  },

  stackViewerLabels: {
    resetView: 'Vista iniziale',
    webglUnavailable: 'WebGL non disponibile in questo browser: la pila 3D non può essere disegnata.',
    loading: 'Caricamento della scena 3D…',
    autoRotate: 'Ruota',
    hint: 'Trascina: ruota'
  },

  tools: {
    firstNeighbors: 'Primi vicini',
    firstNeighborsTitle: 'Mostra i segmenti verso i primi vicini della sfera selezionata',
    secondNeighbors: 'Secondi vicini',
    secondNeighborsTitle: 'Mostra i segmenti tratteggiati verso i secondi vicini',
    primitiveCell: 'Cella primitiva',
    primitiveCellTitle: 'Mostra i vettori primitivi a₁, a₂, a₃ e la cella primitiva (romboedro o prisma rombico)',
    counting: 'Conteggio',
    countingTitle: 'Sovrappone le frazioni di appartenenza (⅛, ½, ⅙, 1) agli atomi tagliati dalla cella',
    bravais14: '14 reticoli',
    bravais14Title: 'Galleria compatta dei 7 sistemi cristallini e dei 14 reticoli di Bravais'
  },

  structures: {
    group: 'Reticolo',
    sc: 'SC',
    bcc: 'BCC',
    fcc: 'FCC',
    hex: 'Esag. semplice',
    hcp: 'HCP',
    fullNames: {
      sc: 'Cubico semplice (SC)',
      bcc: 'Cubico a corpo centrato (BCC)',
      fcc: 'Cubico a facce centrate (FCC)',
      hex: 'Esagonale semplice',
      hcp: 'Esagonale compatto (HCP)'
    } satisfies Record<StructureKind, string>
  },

  params: {
    presetLabel: 'Materiale',
    presetFree: 'Libero (generico)',
    presets: {
      cu: 'FCC — Cu (3,61 Å)',
      al: 'FCC — Al (4,05 Å)',
      au: 'FCC — Au (4,08 Å)',
      ar: 'FCC — Ar (5,26 Å, 4,2 K)',
      fe: 'BCC — Fe (2,87 Å)',
      w: 'BCC — W (3,16 Å)',
      na: 'BCC — Na (4,23 Å, 5 K)',
      cs: 'BCC — Cs (6,05 Å, 78 K)',
      po: 'SC — Po (senza a)',
      mg: 'HCP — Mg (a = 3,21; c = 5,21 Å)',
      co: 'HCP — Co (c/a = 1,62)',
      ti: 'HCP — Ti (c/a = 1,59)',
      be: 'HCP — Be (c/a = 1,58)',
      zn: 'HCP — Zn (c/a = 1,86)',
      'hex-ca': 'Esag. semplice (c = a)',
      'hex-ideal': 'Esag. semplice (c/a = √(8/3))'
    } satisfies Record<PresetId, string>,
    presetNotes: {
      ar: 'a 4,2 K',
      na: 'a 5 K',
      cs: 'a 78 K'
    } as Partial<Record<PresetId, string>>,
    presetSources: {
      cu: 'dispensa, tab. §8',
      al: 'dispensa, tab. §8 (altrove 4,0496 e 4,0495 Å)',
      au: 'dispensa, tab. §8',
      ar: 'dispensa, tab. §8',
      fe: 'dispensa, tab. §8',
      w: 'dispensa, tab. §8 (altrove 3,165 Å)',
      na: 'dispensa, tab. §8',
      cs: 'dispensa, tab. §8',
      po: 'dispensa, §8 (senza valore numerico di a)',
      mg: 'dispensa, §9 (a = 3,21 Å, c = 5,21 Å → c/a = 1,623; tab. §9 dà 1,62)',
      co: 'dispensa, tab. §9 (solo c/a)',
      ti: 'dispensa, tab. §9 (solo c/a)',
      be: 'dispensa, tab. §9 (solo c/a)',
      zn: 'dispensa, tab. §9 (solo c/a)',
      'hex-ca': 'dispensa, §9 (c = a)',
      'hex-ideal': 'dispensa, §9 (c = √(8/3)·a)'
    } satisfies Record<PresetId, string>,
    aLabel: 'Costante reticolare a',
    aSymbolicNote: 'La dispensa non dà a numerico: distanze e volumi sono espressi in unità di a.',
    rFactorLabel: 'Rapporto R / R di contatto',
    cOverALabel: 'Rapporto c / a',
    cOverAMarkersLabel: 'Valori notevoli di c/a',
    resetIdealCA: 'Ideale √(8/3)'
  },

  scene: {
    touching: 'sfere al contatto',
    notTouchingPrefix: (pct: string): string => `R = ${pct}·`,
    notBravaisChip: 'non è di Bravais: esagonale + base 000, ⅔⅓½',
    speciesLegendCubic: 'Toni neutri: vertici / centri facce o corpo (punti equivalenti)',
    speciesLegendHcp: 'Toni neutri: strato A (chiaro) e strato B (scuro), atomi identici',
    countingTerms,
    countingChip: (cnt: CountingSummary): string =>
      cnt.isHexPrism ? `Prisma esagonale: ${countingTerms(cnt)}` : `Cella cubica: ${countingTerms(cnt)}`
  },

  stack: {
    addA: '+ A',
    addB: '+ B',
    addC: '+ C',
    undo: 'Togli ultimo',
    reset: 'Solo A',
    presetABAB: 'ABAB (HCP)',
    presetABCABC: 'ABCABC (FCC)',
    sequenceLabel: 'Sequenza:',
    topHint: 'Clic su un incavo B o C per appoggiare lo strato successivo',
    addLayerAria: (letter: LayerLetter): string => `Aggiungi strato in ${letter}`,
    titles: {
      fcc: 'FCC (ABCABC…)',
      hcp: 'HCP (ABAB…)',
      mixed: 'Sequenza mista'
    },
    verdicts: {
      incomplete: 'Aggiungi almeno 3 strati per distinguere HCP (ABAB) da FCC (ABCABC).',
      hcp: 'Impilamento ABAB… → struttura HCP (non di Bravais, prisma esagonale mostrato).',
      fcc: 'Impilamento ABCABC… → reticolo FCC visto con la diagonale [111] verticale.',
      mixed: 'Sequenza mista (difetto di impilamento): ogni sfera tocca comunque 12 prime vicine a c/a ideale.'
    } satisfies Record<StackingKind, string>,
    fccCAWarning: 'Nel cubico FCC c/a è fissato a √(8/3) ≈ 1,633; clicca un metallo qui sotto o ABAB per variare c/a.'
  },

  bravais14: {
    backToMain: 'Torna ai 5 reticoli principali',
    systemLabel: 'Sistema cristallino e centrature:',
    showPrimitive: 'Cella primitiva',
    invalidAngles: 'Gli angoli scelti non formano una cella valida (vettori complanari).',
    systems: {
      cubic: 'Cubico',
      tetragonal: 'Tetragonale',
      orthorhombic: 'Ortorombico',
      hexagonal: 'Esagonale',
      trigonal: 'Trigonale (romboedrico)',
      monoclinic: 'Monoclino',
      triclinic: 'Triclino'
    } satisfies Record<CrystalSystem, string>,
    constraints: {
      cubic: 'a = b = c; α = β = γ = 90° · P, I, F (3)',
      tetragonal: 'a = b ≠ c; α = β = γ = 90° · P, I (2)',
      orthorhombic: 'a ≠ b ≠ c; α = β = γ = 90° · P, I, F, C (4)',
      hexagonal: 'a = b ≠ c; α = β = 90°, γ = 120° · P (1)',
      trigonal: 'a = b = c; α = β = γ ≠ 90°, < 120° · R (1)',
      monoclinic: 'a ≠ b ≠ c; α = γ = 90° ≠ β · P, C (2)',
      triclinic: 'a ≠ b ≠ c; α ≠ β ≠ γ · P (1)'
    } satisfies Record<CrystalSystem, string>,
    noteUnequal: '«≠» indica «non necessariamente uguale» (dispensa, §7). Monoclino: α = γ = 90° ≠ β.',
    sliderB: 'Rapporto b/a',
    sliderC: 'Rapporto c/a',
    sliderAlpha: 'Angolo α',
    sliderBeta: 'Angolo β',
    sliderGamma: 'Angolo γ'
  },

  formula: {
    title: 'Formula viva',
    aria: 'Frazione di impacchettamento f = N·(4/3)πR³/V',
    ariaBravais14: 'Volume della cella primitiva Ω = |a₁·(a₂×a₃)| e della cella convenzionale V = mΩ'
  },

  values: {
    structure: 'Struttura',
    bravais: 'Di Bravais?',
    bravaisYes: 'sì (1 punto per cella primitiva)',
    bravaisNoHcp: 'no: reticolo esagonale + base 000, ⅔⅓½',
    pointsCell: 'Punti / cella',
    primitiveCell: 'Cella primitiva',
    angleWord: 'angolo',
    contactRadius: 'Raggio R',
    atContact: 'al contatto:',
    packing: 'Impacchettamento',
    firstNeighbors: 'Primi vicini',
    secondNeighbors: 'Secondi vicini',
    neighborsAt: 'a',
    stackingSeq: 'Sequenza',
    stackingType: 'Riconoscimento',
    caLabel: 'c / a',
    layersCount: (n: number): string => `${n} ${n === 1 ? 'strato' : 'strati'}`,
    hexPointsNote: (pts: number): string => `1 nel prisma rombico (${pts} atomi nel prisma esagonale)`,
    bravais14Cell: 'Cella convenzionale',
    bravais14Omega: 'Volume Ω'
  },

  guide: {
    title: 'Guida',
    idea: [
      `I tre reticoli cubici (SC, BCC, FCC) si descrivono con il cubo convenzionale di lato $${aTex}$ perché i loro vettori primitivi formano romboedri che nascondono la simmetria cubica; il prezzo è contare $1$, $2$ o $4$ punti per cella e avere atomi più vicini lungo le diagonali che lungo lo spigolo.`,
      `FCC e HCP raggiungono entrambi il massimo compattamento per sfere rigide uguali (frazione $${fTex} \\simeq 0{,}74$, pari al 74 % del volume, non «0,74 %»): impilano gli stessi strati triangolari in sequenza ABCABC oppure ABAB. La HCP però non è un reticolo di Bravais (è esagonale semplice + base $000$, $\\frac{2}{3}\\frac{1}{3}\\frac{1}{2}$), perché i tre vicini sopra e sotto gli atomi di uno strato B formano triangoli ruotati di $180^\\circ$ rispetto allo strato A.`
    ],
    parameters: [
      `Il cursore $${rTex}/${rContTex}$ fa crescere le sfere fino al contatto lungo i primi vicini — lo spigolo nel SC ($2${rTex} = ${aTex}$), la diagonale del cubo nel BCC ($4${rTex} = \\sqrt{3}\\,${aTex}$) e la diagonale di faccia nel FCC ($4${rTex} = \\sqrt{2}\\,${aTex}$), mai lo spigolo in BCC e FCC — aggiornando $${fTex} = N\\cdot\\frac{4}{3}\\pi ${rTex}^3/${q('a', 'V')}$.`,
      `Nell’esagonale semplice e nella HCP, $${cTex}/${aTex}$ regola l’altezza del prisma rispetto al passo nel piano: nella HCP a contatto un atomo B poggia sul baricentro di un triangolo A (distanza orizzontale $${aTex}/\\sqrt{3}$, quota $${cTex}/2$), quindi $(${aTex}/\\sqrt{3})^2 + (${cTex}/2)^2 = ${aTex}^2$ dà il valore ideale $\\sqrt{8/3}\\simeq 1{,}633$.`,
      `Gli interruttori in alto mostrano i primi e secondi vicini dell’atomo scelto, la cella primitiva con volume $${omegaTex}$ e il conteggio dei punti tagliati dalla cella ($\\frac{1}{8}$, $\\frac{1}{2}$, $\\frac{1}{6}$, $1$).`
    ],
    tryThis: [
      `Porta $${rTex}/${rContTex}$ a $1{,}00$ su Po (SC), Fe (BCC) e Cu (FCC): verifica $${fTex} = 0{,}52$, $0{,}68$ e $0{,}74$ (frazioni, cioè 52 %, 68 %, 74 %) e attiva «Cella primitiva» per osservare i romboedri di BCC ($109{,}47^\\circ$, $${omegaTex} = ${aTex}^3/2$) e FCC ($60^\\circ$, $${omegaTex} = ${aTex}^3/4$).`,
      `Scegli Mg o Co (HCP reale) e attiva «Primi vicini»: con $${cTex}/${aTex} = 1{,}62$ i 12 primi vicini si dividono in due gusci ($12 = 6 + 6$, a $0{,}9947\\,${aTex}$ e $1{,}0000\\,${aTex}$). Confronta con Zn ($${cTex}/${aTex} = 1{,}86$).`,
      `Passa alla vista «Impilamento»: costruisci ABAB per vedere il prisma esagonale HCP, poi ABCABC per vedere comparire il cubo FCC di spigolo $\\sqrt{2}\\,${aTex}$ orientato con la diagonale $[111]$ verticale.`
    ],
    details: [
      {
        heading: 'Reticoli cubici: SC, BCC, FCC (§8)',
        paragraphs: [
          'SC: 1 punto per cella ($8\\times\\frac18$), $\\Omega = a^3$, 6 primi vicini a $a$, 12 secondi a $\\sqrt{2}a$, $f = \\pi/6 \\simeq 0{,}52$.',
          'BCC: 2 punti ($8\\times\\frac18 + 1$), vettori primitivi $\\frac{a}{2}(1,1,-1)$, $\\frac{a}{2}(-1,1,1)$, $\\frac{a}{2}(1,-1,1)$ con angolo $109{,}47^\\circ$ ($\\cos\\theta = -1/3$), $\\Omega = a^3/2$, 8 primi vicini a $\\sqrt{3}a/2$, 6 secondi ad $a$, $f = \\sqrt{3}\\pi/8 \\simeq 0{,}68$.',
          'FCC: 4 punti ($8\\times\\frac18 + 6\\times\\frac12$), vettori primitivi $\\frac{a}{2}(1,1,0)$, $\\frac{a}{2}(0,1,1)$, $\\frac{a}{2}(1,0,1)$ con angolo $60^\\circ$, $\\Omega = a^3/4$, 12 primi vicini a $a/\\sqrt{2}$, 6 secondi ad $a$, $f = \\sqrt{2}\\pi/6 \\simeq 0{,}74$.'
        ]
      },
      {
        heading: 'Esagonale semplice e struttura HCP (§9)',
        paragraphs: [
          'Il reticolo esagonale semplice ha $\\mathbf{a}_1 = a\\hat{x}$, $\\mathbf{a}_2 = a(-\\frac12\\hat{x} + \\frac{\\sqrt{3}}{2}\\hat{y})$, $\\mathbf{a}_3 = c\\hat{z}$ ($120^\\circ$ tra $\\mathbf{a}_1$ e $\\mathbf{a}_2$), cella primitiva rombica di volume $\\Omega = \\frac{\\sqrt{3}}{2}a^2c$. Il prisma esagonale ha volume $3\\Omega$ e contiene $12\\times\\frac16 + 2\\times\\frac12 = 3$ punti.',
          'La HCP è un reticolo esagonale semplice con base di due atomi identici in $000$ e $\\frac{2}{3}\\frac{1}{3}\\frac{1}{2}$ (nel prisma esagonale $6$ atomi). Non è un reticolo di Bravais perché gli intorni degli strati A e B sono ruotati di $180^\\circ$. Il rapporto ideale è $c/a = \\sqrt{8/3} \\simeq 1{,}633$, che dà $f = \\pi/(3\\sqrt{2}) \\simeq 0{,}74$. Con lo stesso $c$, l’esagonale semplice ha $f \\simeq 0{,}37$; con $c = a$, $f = \\pi/(3\\sqrt{3}) \\simeq 0{,}60$.'
        ]
      },
      {
        heading: 'I 14 reticoli di Bravais (§7)',
        paragraphs: [
          'In 3D esistono 7 sistemi cristallini e 14 reticoli di Bravais con centrature P (vertici), I (corpo), F (tutte le facce), C (una coppia di facce opposte) e R (romboedrico). Nel monoclino la condizione corretta è $\\alpha = \\gamma = 90^\\circ \\neq \\beta$; nel trigonale $a = b = c$, $\\alpha = \\beta = \\gamma \\neq 90^\\circ$, $< 120^\\circ$.'
        ]
      },
      {
        heading: 'Errori tipici da evitare',
        paragraphs: [
          'Scrivere la frazione di impacchettamento $f$ in percentuale (es. «0,74 %»): $0{,}74$ è una frazione, pari al 74 %. Credere che le sfere si tocchino lungo lo spigolo nel BCC o nel FCC: si toccano lungo la diagonale del cubo nel BCC e lungo la diagonale di faccia nel FCC. Chiamare BCC una struttura con due specie diverse (come CsCl).'
        ]
      }
    ],
    foot:
      'Dati dalla dispensa «Struttura cristallina» (§§7–9): Ar a 4,2 K, Na a 5 K, Cs a 78 K; W = 3,16 Å (altrove 3,165 Å); Al = 4,05 Å (altrove 4,0496 e 4,0495 Å); Mg con a = 3,21 Å, c = 5,21 Å (tabella §9 dà c/a = 1,62). Po, Co, Ti, Be e Zn non hanno costante a numerica nella dispensa. Nel monoclino «β ≠ 120°» di alcune slide è un refuso per β ≠ 90°.'
  } satisfies GuideContent
}

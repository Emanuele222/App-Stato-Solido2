/**
 * Testi della sezione «Reticolo, base e reticoli di Bravais 2D».
 * Fonte: dispensa «Struttura cristallina» §3 (r. 222–257), §4 (r. 260–349),
 * §5 (r. 352–370, 447–494), §6 (r. 532–589), §7 (r. 670–691).
 * RichText interpreta solo le formule fra $…$: niente Markdown.
 */
import type { GuideContent } from '../../ui/GuidePanel'
import type { Lattice2DKind } from '../../physics'
import type { LatticePresetId, PairPresetId } from './manifest'
import type { TranslationVerdict } from './model'

const A = (body: string): string => `\\htmlData{q=a}{${body}}`
const a1 = A('\\mathbf{a}_1')
const a2 = A('\\mathbf{a}_2')
const phi = '\\htmlData{q=phi}{\\varphi}'

export const strings = {
  chapter: 'Cristallografia',
  title: 'Reticolo, base e reticoli di Bravais 2D',
  toolsLabel: 'Viste e strumenti del reticolo 2D',
  asideLabel: 'Formula viva e guida alla sezione',

  views: {
    group: 'Vista',
    lattice: 'Reticolo e base',
    primitive: 'Vettori primitivi',
    latticeTag: 'Reticolo e base',
    primitiveTag: 'Vettori primitivi',
    latticeAria:
      'Reticolo bidimensionale con i vettori primitivi a₁ e a₂ trascinabili, la cella primitiva, i punti reticolari a crocetta e gli atomi della base',
    primitiveAria: 'Reticolo bidimensionale con una nuova coppia di vettori a′₁, a′₂ e i punti contati nel loro parallelogramma'
  },

  tools: {
    translate: 'Traslazione',
    translateTitle: 'Copia l’intorno dell’atomo cerchiato sull’atomo che scegli con un clic',
    rotate: 'Rotazione 360°/n',
    rotateTitle: 'Ruota il reticolo attorno a un punto reticolare e guarda se coincide con sé stesso',
    nLabel: 'n',
    nDecrease: 'Diminuisci l’ordine n della rotazione',
    nIncrease: 'Aumenta l’ordine n della rotazione'
  },

  params: {
    presetLabel: 'Reticolo',
    presetFree: 'Libero (modificato)',
    presets: {
      oblique: 'Obliquo',
      rectangular: 'Rettangolare',
      centered: 'Rettangolare centrato («rombico»)',
      square: 'Quadrato',
      hexagonal: 'Esagonale',
      honeycomb: 'Nido d’ape (grafene)',
      nacl2d: '«NaCl» 2D'
    } satisfies Record<LatticePresetId, string>,
    presetNotes: {
      oblique: 'φ ≠ 90° e |a₁| ≠ |a₂|',
      rectangular: '|a₁| ≠ |a₂|, φ = 90°',
      centered: 'cella convenzionale 4 × 3 Å, primitivi di 2,5 Å',
      square: '|a₁| = |a₂|, φ = 90°',
      hexagonal: '|a₁| = |a₂|, φ = 120°',
      honeycomb: 'esagonale con base A + B, d = 1,42 Å, a = √3·d',
      nacl2d: 'quadrato di lato √2·d ruotato di 45°, base Na + Cl'
    } satisfies Record<LatticePresetId, string>,
    a: 'Lunghezza di a₁',
    ratio: 'Rapporto |a₂|/|a₁|',
    phiDeg: 'Angolo φ fra a₁ e a₂',
    basisLabel: 'Atomi nella base',
    basisDecrease: 'Togli un atomo dalla base',
    basisIncrease: 'Aggiungi un atomo alla base',
    species: 'Specie diverse',
    speciesTitle: 'Il secondo atomo della base è di un’altra specie (tono scuro)',
    pairLabel: 'Coppia',
    pairFree: 'Libera',
    pairs: {
      identity: '(a₁, a₂)',
      sheared: '(a₁, a₁ + a₂)',
      double: '(2a₁, a₂)'
    } satisfies Record<PairPresetId, string>,
    pairNote: 'coppie della figura «vettori primitivi»',
    matrixLabel: 'M',
    mLabel: (i: number, j: number): string => `m${'₀₁₂'[i]}${'₀₁₂'[j]}`,
    mDecrease: (i: number, j: number): string => `Diminuisci m${'₀₁₂'[i]}${'₀₁₂'[j]}`,
    mIncrease: (i: number, j: number): string => `Aumenta m${'₀₁₂'[i]}${'₀₁₂'[j]}`
  },

  kinds: {
    oblique: 'obliquo',
    rectangular: 'rettangolare',
    'centered-rectangular': 'rettangolare centrato',
    square: 'quadrato',
    hexagonal: 'esagonale'
  } satisfies Record<Lattice2DKind, string>,

  scene: {
    kindPrefix: 'Reticolo dei punti:',
    honeycombTitle: 'Nido d’ape: non di Bravais',
    honeycombSubtitle: 'reticolo dei punti: esagonale + base di 2 atomi',
    nonBravaisTitle: (presetId: LatticePresetId | null): string =>
      presetId === 'nacl2d' ? '«NaCl» 2D: non di Bravais' : 'Struttura: non di Bravais',
    nonBravaisSubtitle: (kindName: string): string => `reticolo dei punti: ${kindName} + base di 2 atomi`,
    structureBravaisTitle: (kindName: string, rotated45: boolean): string =>
      rotated45 ? `Struttura: reticolo ${kindName} (ruotato di 45°)` : `Struttura: reticolo ${kindName}`,
    structureDenserSubtitle: (pointKindName: string, rotated45: boolean): string =>
      rotated45
        ? `reticolo dei punti: ${pointKindName} · «quadrato centrato» (lato a/√2)`
        : `reticolo dei punti: ${pointKindName} · atomi equivalenti`,
    pointsOnlySubtitle: 'solo punti reticolari (nessuna base)',
    singleAtomSubtitle: (kindName: string): string => `base di 1 atomo (è un reticolo ${kindName})`,
    rhombic: '«rombico» = rettangolare centrato',
    conventional: 'tratteggiata: cella convenzionale (2 punti)',
    denserCellNote: (conv2: boolean): string =>
      conv2 ? 'tratteggiata: cella primitiva della struttura (cella colorata = convenzionale, 2 punti)' : 'tratteggiata: cella ridotta della struttura',
    translateLegend: 'tratteggio = intorno copiato',
    latticeHint: (basis: number): string =>
      basis === 0
        ? 'Trascina le punte di a₁ e a₂; passa su un punto per vedere R'
        : 'Trascina a₁, a₂ e gli atomi della base; passa su un atomo per vedere R',
    translateHint: 'Clic su un atomo: vi si copia l’intorno dell’atomo cerchiato',
    rotateHint: (n: number, hasBasis: boolean): string =>
      hasBasis
        ? `Il reticolo dei punti ruota di 360°/${n} attorno all’origine (atomi nascosti)`
        : `Il reticolo ruota di 360°/${n} attorno al punto nell’origine`,
    countText: (vertex: number, edge: number, interior: number, total: string): string => {
      const parts: string[] = []
      if (vertex) parts.push(`${vertex}×¼`)
      if (edge) parts.push(`${edge}×½`)
      if (interior) parts.push(`${interior}×1`)
      return `${parts.join(' + ')} = ${total}`
    },
    primitiveHint: (count: string): string => `Punti nel parallelogramma: ${count}`,
    degenerateHint: 'det M = 0: a′₁ e a′₂ sono paralleli e non formano una cella',
    gap: '36°',
    lampOn: 'coincide',
    lampOff: 'non coincide',
    lampRotatePointsOnly: 'ruota il reticolo dei punti, non la struttura',
    lampRotatePointsMatch: 'punti: coincide · ruota il reticolo dei punti, non la struttura',
    lampRotatePointsNoMatch: 'punti: non coincide · ruota il reticolo dei punti, non la struttura',
    lampPrimitive: 'primitiva',
    lampNotPrimitive: 'non primitiva'
  },

  verdicts: {
    match: 'L’intorno coincide: la traslazione porta la struttura in sé.',
    species: 'Specie diverse: i due siti non sono equivalenti.',
    rotated: 'L’intorno non coincide: è ruotato di 180°. I due siti non sono equivalenti.',
    mismatch: 'L’intorno non coincide: i due siti non sono equivalenti.',
    farMismatch: 'I primi vicini coincidono, ma più lontano no: i siti non sono equivalenti.'
  } satisfies Record<TranslationVerdict, string>,

  formula: {
    title: 'Formula viva',
    aria: 'R = n₁a₁ + n₂a₂, Ω₂ = |a₁ × a₂|'
  },

  values: {
    kind: 'Tipo',
    vectors: 'Vettori',
    area: 'Area',
    r: 'Punto',
    rHint: 'passa su un punto o su un atomo',
    basis: 'Base',
    basisNone: 'nessuna: solo punti (crocette)',
    basisOne: (pos: string): string => `1 atomo in ${pos}`,
    basisTwo: (p1: string, p2: string, same: boolean): string => `2 atomi${same ? ' uguali' : ' diversi'} in ${p1} e ${p2}`,
    basisFracNote: 'coordinate frazionarie rispetto ad a₁, a₂',
    bravaisYes: 'è un reticolo di Bravais',
    bravaisDenser: (kindName: string, rotated45: boolean): string =>
      rotated45
        ? `tutti gli atomi sono equivalenti: è un reticolo ${kindName} ruotato di 45° (lato a/√2)`
        : `tutti gli atomi sono equivalenti: è un reticolo ${kindName}`,
    bravaisNo: (kind: string): string => `non è di Bravais: ${kind} con base di 2 atomi`,
    translation: 'Traslazione',
    rotation: 'Rotazione',
    rotationTrace: (n: number, deg: string, trace: string, integer: boolean): string =>
      `n = ${n}: angolo ${deg}°, $2\\cos(2\\pi/n) = ${trace}$${integer ? ', intero' : ', non intero'}`,
    rotationYes: 'il reticolo dei punti coincide con sé stesso',
    rotationNo: 'il reticolo dei punti non coincide',
    rotationPointsOnly: (coincides: boolean): string =>
      coincides
        ? 'ruota il reticolo dei punti, non la struttura (i punti reticolari coincidono)'
        : 'ruota il reticolo dei punti, non la struttura (i punti reticolari non coincidono)',
    rotationFive: 'nessun reticolo ha l’ordine 5: tre pentagoni fanno 324° e lasciano un vuoto di 36°',
    rotationOrders: (orders: string): string => `ordini del reticolo dei punti: ${orders}`,
    pair: 'Coppia',
    det: 'det M',
    primitiveYes: 'primitiva: det M = ±1',
    primitiveNo: 'non primitiva',
    degenerate: 'vettori paralleli: nessuna cella',
    count: 'Punti',
    areaRatio: 'Aree'
  },

  guide: {
    title: 'Guida',
    idea: [
      'Un reticolo è fatto di punti, non di atomi: dice come si ripete il cristallo. La struttura si ottiene copiando la base, con la stessa orientazione, su ogni punto $\\htmlData{q=a}{\\mathbf{R}}$: struttura = reticolo + base.',
      `In 2D bastano $|${a1}|$, $|${a2}|$ e $${phi}$ per riconoscere il tipo di reticolo, e i tipi sono soltanto cinque.`
    ],
    parameters: [
      `Trascina le punte di $${a1}$ e $${a2}$ o usa i cursori: le maniglie si agganciano a $${phi} = 90^\\circ$, $120^\\circ$ e a $|${a1}| = |${a2}|$. In alto c’è il tipo riconosciuto; nel rettangolare centrato compare, tratteggiata, la cella convenzionale (2 punti) che contiene il rombo primitivo.`,
      `La cella colorata è il parallelogramma di $${a1}$ e $${a2}$, di area $${A('\\Omega_2')} = |${a1}\\times${a2}|$. Le crocette sono i punti del reticolo; gli atomi della base (coordinate frazionarie rispetto ad $${a1}, ${a2}$, trascinabili) si ripetono uguali su ogni crocetta e non devono stare sopra di essa.`,
      `Nella vista «Vettori primitivi» una matrice intera $M$ costruisce la coppia $${A("\\mathbf{a}'_i")} = \\sum_j M_{ij}${A('\\mathbf{a}_j')}$: è primitiva solo se $\\det M = \\pm1$, e la sua area è $|\\det M|\\,${A('\\Omega_2')}$.`,
      `Con Rotazione, una simmetria del reticolo si scrive nella base di $${a1}, ${a2}$ come matrice intera: quindi la traccia $2\\cos(2\\pi/n)$ deve essere intera ($n = 1, 2, 3, 4, 6$). È condizione necessaria, non sufficiente (il quadrato fallisce $n = 6$), e con $n = 5$ tre pentagoni lasciano un vuoto di $36^\\circ$.`
    ],
    tryThis: [
      'Trascina l’atomo fuori dalla crocetta: le crocette restano, gli atomi si spostano tutti insieme.',
      'Scegli «Nido d’ape» e attiva Traslazione: l’intorno dell’atomo A copiato su B è ruotato di 180°. Non è un reticolo di Bravais, ma un esagonale con una base di 2 atomi; copiato su un altro A, invece, coincide.',
      'Con il quadrato attiva Rotazione e prova n = 4, poi passa all’esagonale: ora coincide n = 6 e non n = 4. Con n = 5 non coincide nessun reticolo.',
      `Porta $|${a2}|/|${a1}|$ a 1 e $${phi}$ a $75^\\circ$: il «rombico» è un rettangolare centrato. Nella vista «Vettori primitivi» scegli $(2${a1}, ${a2})$: $4\\times\\frac14 + 2\\times\\frac12 = 2$ punti e $\\det M = 2$.`
    ],
    details: [
      {
        heading: 'Reticolo di Bravais',
        paragraphs: [
          `Un reticolo di Bravais è un insieme infinito di punti con disposizione e orientazione uguali da qualunque punto lo si guardi: è l’insieme dei $${A('\\mathbf{R}')} = n_1${a1} + n_2${a2}$ con $n_1, n_2$ interi. I vettori primitivi non sono unici e non devono essere né ortogonali né della stessa lunghezza.`,
          'Struttura = reticolo + base. Gli atomi non devono stare sui punti reticolari e l’origine è arbitraria: spostando tutti i punti insieme si descrive lo stesso cristallo.'
        ]
      },
      {
        heading: 'I cinque reticoli 2D',
        paragraphs: [
          `Obliquo: $|${a1}| \\neq |${a2}|$, $${phi} \\neq 90^\\circ$. Rettangolare: $|${a1}| \\neq |${a2}|$, $${phi} = 90^\\circ$. Rettangolare centrato: cella convenzionale rettangolare con 2 punti. Quadrato: $|${a1}| = |${a2}|$, $${phi} = 90^\\circ$. Esagonale: $|${a1}| = |${a2}|$, $${phi} = 120^\\circ$ (scegliere $${phi} = 60^\\circ$ con $|${a1}| = |${a2}|$ dà lo stesso reticolo esagonale; le coordinate frazionarie $\\frac23\\frac13$ del nido d’ape si riferiscono ai vettori a $120^\\circ$).`,
          `Il «rombico» ($|${a1}| = |${a2}|$, $${phi}$ qualsiasi) non è un sesto tipo: è il rettangolare centrato, di cui il rombo è la cella primitiva. Il «quadrato centrato» è un quadrato di lato $a/\\sqrt2$ ruotato di 45°. Il tipo si riconosce dopo aver ridotto la coppia ai vettori più corti, quindi non dipende dalla coppia scelta.`
        ]
      },
      {
        heading: 'Coppie primitive e area',
        paragraphs: [
          `Con $${A("\\mathbf{a}'_i")} = \\sum_j M_{ij}${A('\\mathbf{a}_j')}$ e $M$ intera, la coppia è primitiva se e solo se $\\det M = \\pm1$, cioè se il parallelogramma non contiene altri punti oltre ai vertici. La cella primitiva non è unica, ma la sua area $${A('\\Omega_2')}$ sì.`,
          `Conteggio: un punto su un vertice vale ¼, su un lato ½, all’interno 1. Per $(2${a1}, ${a2})$: $4\\times\\frac14 + 2\\times\\frac12 = 2$ punti, area doppia.`
        ]
      },
      {
        heading: 'Il nido d’ape non è di Bravais',
        paragraphs: [
          'Nei siti A i tre legami puntano a 30°, 150° e 270°, nei siti B a 90°, 210° e 330°: stessa disposizione, ruotata di 180°. Manca la stessa orientazione, quindi non è un reticolo di Bravais: è un esagonale (triangolare) con base di due atomi, A e B. Esagonale non vuol dire nido d’ape: l’esagonale ha un punto anche al centro di ogni esagono.'
        ]
      },
      {
        heading: 'Restrizione cristallografica',
        paragraphs: [
          'Una rotazione che porta il reticolo in sé ha, nella base dei vettori primitivi, una matrice intera; la sua traccia vale $2\\cos\\theta$ e deve essere intera: $2\\cos\\theta \\in \\{-2, -1, 0, 1, 2\\}$, cioè ordini $n = 1, 2, 3, 4, 6$. È una condizione necessaria, non sufficiente (il quadrato non ha $n = 6$). Con i pentagoni ($2\\cos 72^\\circ \\simeq 0{,}618$) il piano non si ricopre: tre angoli di 108° fanno 324° e resta un vuoto di 36°.'
        ]
      },
      {
        heading: 'Errori tipici',
        paragraphs: [
          'Chiamare «esagonale» il nido d’ape; credere che la cella primitiva sia unica; pensare che i vettori primitivi debbano essere ortogonali; contare il «rombico» come sesto reticolo.'
        ]
      }
    ],
    foot:
      'Numeri dei preset: nido d’ape con d = 1,42 Å (esercizio della dispensa), quindi a = √3·d ≈ 2,46 Å; rettangolare centrato dall’esercizio con cella convenzionale 4 × 3 Å; «NaCl» 2D con d = 2,82 Å, scelto per la sezione (la dispensa lascia d generico); obliquo, rettangolare, quadrato ed esagonale con lunghezze scelte per la sezione. Lo strumento Rotazione ruota attorno a un punto reticolare.'
  } satisfies GuideContent
}

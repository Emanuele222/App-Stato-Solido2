/**
 * Testi della sezione «Reticolo + base: le strutture» (dispensa §10, §3, centro di inversione).
 * RichText interpreta solo le formule fra $…$: nessun asterisco Markdown (`**`), nessun `_` letterale,
 * nessun riferimento di riga della dispensa (`r.`).
 */
import type { GuideContent } from '../../ui/GuidePanel'
import type { BasisOffset, HexBasisKind, LatticeKind, PresetId, StructurePillId } from './manifest'
import type { BravaisVerdictKind, CoordinationInfo, CountingSummary, RecognizedStructureKind } from './model'

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`
const aTex = q('a', 'a')
const cTex = q('a', 'c')
const RTex = q('a', '\\mathbf{R}')
const a1Tex = q('a', '\\mathbf{a}_1')
const a2Tex = q('a', '\\mathbf{a}_2')
const a3Tex = q('a', '\\mathbf{a}_3')
const fTex = q('rAtom', 'f')
const PTex = q('a', '\\mathbf{P}')

function countingTermsText(c: CountingSummary): string {
  const parts: string[] = []
  if (c.vertex > 0) parts.push(`${c.vertex}×⅛`)
  if (c.face > 0) parts.push(`${c.face}×½`)
  if (c.edge > 0) parts.push(`${c.edge}×¼`)
  if (c.interior > 0) parts.push(`${c.interior}`)
  return `${parts.join(' + ')} = ${c.total}`
}

export const strings = {
  chapter: 'Cristallografia',
  title: 'Reticolo + base: le strutture',
  toolsLabel: 'Viste e strumenti della sezione',
  asideLabel: 'Formula viva e guida alla sezione',

  views: {
    group: 'Vista',
    build: 'Costruisci la struttura',
    symmetry: 'Che cosa resta uguale',
    buildAria: 'Modello 3D della struttura cristallina costruita come reticolo di Bravais più base, con sottoreticoli, poliedro di coordinazione e conteggio',
    symmetryAria: 'Modello 3D per verificare la simmetria di traslazione (è di Bravais?) e il centro di inversione'
  },

  viewerLabels: {
    resetView: 'Vista iniziale',
    webglUnavailable: 'WebGL non disponibile in questo browser: il modello 3D non può essere disegnato.',
    loading: 'Caricamento della scena 3D…',
    autoRotate: 'Ruota',
    hintBuild: 'Trascina: ruota · clic: scegli atomo',
    hintSymmetryBravais: 'Trascina: ruota · clic: scegli atomo bersaglio',
    hintSymmetryInversion: 'Trascina: ruota'
  },

  tools: {
    sublattices: 'Due sottoreticoli',
    sublatticesTitle: 'Colora in toni neutri chiaro e scuro i due sottoreticoli e mostra lo spostamento della base',
    coordination: 'Poliedro di coordinazione',
    coordinationTitle: 'Mostra il poliedro semitrasparente dei primi vicini dell’atomo scelto con le lunghezze dei legami',
    primitiveCell: 'Cella primitiva',
    primitiveCellTitle: 'Mostra la cella primitiva e i vettori a₁, a₂, a₃',
    counting: 'Conteggio',
    countingTitle: 'Mostra i pesi nella cella convenzionale (⅛, ¼, ½, 1) contro gli atomi disegnati',
    bravaisTest: 'È di Bravais?',
    bravaisTestTitle: 'Verifica se la traslazione tra due siti lascia invariata la struttura',
    inversionTest: 'Centro di inversione',
    inversionTestTitle: 'Inversione attorno al punto medio di un legame o al centro indicato'
  },

  latticeSelector: {
    label: 'Reticolo',
    sc: 'SC',
    fcc: 'FCC',
    hex: 'Esagonale'
  } satisfies Record<'label' | LatticeKind, string>,

  structurePills: {
    label: 'Struttura',
    nacl: 'NaCl',
    cscl: 'CsCl',
    diamond: 'Diamante',
    zincblende: 'Zincoblenda',
    wurtzite: 'Wurtzite',
    hcp: 'HCP'
  } satisfies Record<'label' | StructurePillId, string>,

  basisControls: {
    speciesLabel: 'Specie A/B',
    speciesEqual: 'Uguali',
    speciesDiff: 'Diverse',
    secondAtomLabel: '2° atomo',
    offsets: {
      '000': 'Solo 000 (1 atomo)',
      half: '½½½',
      quarter: '¼¼¼'
    } satisfies Record<BasisOffset, string>,
    hexBases: {
      single: 'Solo 000 (1 atomo)',
      hcp: '⅔⅓½ (HCP)',
      wurtzite: '4 atomi (u)'
    } satisfies Record<HexBasisKind, string>
  },

  recognizedNames: {
    sc: 'Cubico semplice (SC)',
    bcc: 'Cubico a corpo centrato (BCC)',
    fcc: 'Cubico a facce centrate (FCC)',
    hex: 'Esagonale semplice',
    hcp: 'Esagonale compatto (HCP)',
    'hcp-diff': 'Esagonale + base A (000), B (⅔⅓½)',
    nacl: 'Cloruro di sodio (NaCl)',
    'sc-half-fcc': 'Cubico semplice di lato a/2',
    cscl: 'Cloruro di cesio (CsCl)',
    'sc-quarter': 'SC + base (000, ¼¼¼)',
    diamond: 'Diamante',
    zincblende: 'Zincoblenda (ZnS cubico)',
    wurtzite: 'Wurtzite (ZnS esagonale)',
    'wurtzite-same': 'Esagonale + 4 atomi uguali (tipo lonsdaleite)'
  } satisfies Record<RecognizedStructureKind, string>,

  recognizedSubtitles: {
    sc: 'Reticolo di Bravais SC · 1 atomo per punto',
    bcc: 'Atomi uguali in 000 e ½½½ su SC → è un reticolo di Bravais BCC',
    fcc: 'Reticolo di Bravais FCC · 1 atomo per punto',
    hex: 'Reticolo di Bravais esagonale semplice · a₁, a₂ a 120°',
    hcp: 'Reticolo esagonale + base 000, ⅔⅓½ (non di Bravais)',
    'hcp-diff': 'Reticolo esagonale + base di 2 specie diverse (non di Bravais)',
    nacl: 'Reticolo FCC + base Na 000, Cl ½½½ · due FCC compenetrati',
    'sc-half-fcc': 'Atomi uguali su 000 e ½½½ del FCC → diventa SC di lato a/2',
    cscl: 'Reticolo SC + base Cs 000, Cl ½½½ · NON è BCC',
    'sc-quarter': 'Base a ¼¼¼ su SC (dimeri, non tetraedrica come su FCC)',
    diamond: 'Reticolo FCC + 2 atomi uguali 000, ¼¼¼ · due FCC compenetrati',
    zincblende: 'Reticolo FCC + 2 specie diverse 000, ¼¼¼ · priva di inversione',
    wurtzite: 'Reticolo esagonale (a₁, a₂ a 120°) + base di 4 atomi (u)',
    'wurtzite-same': 'Reticolo esagonale + 4 atomi uguali (non di Bravais)'
  } satisfies Record<RecognizedStructureKind, string>,

  params: {
    presetLabel: 'Materiale',
    presetFree: 'Libero (personalizzato)',
    presets: {
      si: 'Diamante · Si (5,43 Å)',
      c: 'Diamante · C (3,57 Å)',
      ge: 'Diamante · Ge (5,66 Å)',
      sn: 'Diamante · Sn grigio (6,49 Å)',
      zns: 'Zincoblenda · ZnS (5,41 Å)',
      gaas: 'Zincoblenda · GaAs (5,65 Å)',
      znse: 'Zincoblenda · ZnSe (5,67 Å)',
      sic: 'Zincoblenda · SiC (4,35 Å)',
      nacl: 'NaCl · NaCl (5,63 Å)',
      lih: 'NaCl · LiH (4,08 Å)',
      mgo: 'NaCl · MgO (4,20 Å)',
      kcl: 'NaCl · KCl (6,29 Å)',
      kbr: 'NaCl · KBr (6,59 Å)',
      cscl: 'CsCl · CsCl (4,11 Å)',
      cuzn: 'CsCl · CuZn (ottone β) (2,94 Å)',
      gan: 'Wurtzite · GaN (c/a = 1,63; u = 0,38)',
      'wurtzite-ideal': 'Wurtzite ideale (u = 3/8)',
      'hcp-ideal': 'HCP ideale (c/a = √(8/3))'
    } satisfies Record<PresetId, string>,
    presetSources: {
      si: 'dispensa, §10 (polveri §14 usa 5,431 Å)',
      c: 'dispensa, §10',
      ge: 'dispensa, §10',
      sn: 'dispensa, §10',
      zns: 'dispensa, §10',
      gaas: 'dispensa, §10',
      znse: 'dispensa, §10',
      sic: 'dispensa, §10',
      nacl: 'dispensa, tab. §10; es. §12 usa 5,64 Å',
      lih: 'dispensa, tab. §10',
      mgo: 'dispensa, tab. §10',
      kcl: 'dispensa, tab. §10',
      kbr: 'dispensa, tab. §10',
      cscl: 'dispensa, tab. §10',
      cuzn: 'dispensa, tab. §10',
      gan: 'dispensa, §10 (solo c/a ≃ 1,63 e u ≃ 0,38)',
      'wurtzite-ideal': 'dispensa, §10 (c/a = √(8/3), u = 3/8)',
      'hcp-ideal': 'dispensa, §9–§10 (c/a = √(8/3))'
    } satisfies Record<PresetId, string>,
    aLabel: 'Costante reticolare a',
    uLabel: 'Parametro interno u della wurtzite',
    uMarkersLabel: 'Valori notevoli di u',
    aSymbolicNote: 'La dispensa non dà a numerico: le distanze sono espresse in unità di a.'
  },

  scene: {
    countingTermsText,
    countingChip: (c: CountingSummary): string => {
      const spNote = c.bySpecies.length === 2 ? ` (${c.bySpecies.map((r) => `${r.species} ${r.total}`).join(' + ')})` : ''
      return `${c.drawn} disegnati · ${countingTermsText(c)} contati${spNote} · primitiva ${c.primitiveTotal}`
    },
    sublatticeLegend: (spA: string, spB: string): string =>
      `Toni neutri: sottoreticolo 1 (${spA}, chiaro) e sottoreticolo 2 (${spB}, scuro)`,
    wurtziteCoordsNote:
      'Vettori a₁, a₂ a 120° (eq. esagonale; il §10 sulla wurtzite usa un’altra coppia equivalente a 120°). Coordinate ⅓⅓ delle slide valgono solo a 60°.'
  },

  symmetry: {
    bravaisTargetBasis: 'Sito della base (B)',
    bravaisTargetLattice: 'Altro punto R (A′)',
    replayTranslation: 'Ripeti traslazione',
    invertToggle: 'Inversione 2P − r',
    replayInversion: 'Ripeti inversione',
    bravaisLampYes: 'È di Bravais',
    bravaisLampNo: 'Non è di Bravais',
    inversionLampYes: 'Ha centro di inversione',
    inversionLampNo: 'Nessun centro di inversione',
    bravaisVerdicts: {
      match: (matched: number, total: number, isBravais: boolean, name: string): string =>
        isBravais
          ? `Intorno identico (${matched}/${total}): tutti i siti sono equivalenti per traslazione → ${name}.`
          : `Questo spostamento (${matched}/${total}) è un vettore del reticolo R tra siti dello stesso sottoreticolo; gli altri siti della base però non sono equivalenti.`,
      speciesMismatch: (spA: string, spB: string): string =>
        `Specie diverse (${spA} ≠ ${spB}): la traslazione non porta la struttura in sé. Non è un reticolo di Bravais.`,
      orientationMismatch: (matched: number, total: number): string =>
        `Intorno ruotato/capovolto (${matched} su ${total} punte coincidono): stessa disposizione ma orientazione diversa, quindi non è di Bravais.`,
      farMismatch: 'Primi vicini coincidenti, ma gli atomi più lontani no.'
    },
    inversionVerdictYes: (isMidpoint: boolean): string =>
      isMidpoint
        ? 'Con centro P a metà legame ogni atomo ricade su un atomo uguale (i tetraedri si scambiano fra siti identici).'
        : 'Attorno al centro P ogni atomo ricade su un atomo della stessa specie.',
    inversionVerdictSwapped:
      'Attorno al punto medio del legame le posizioni coincidono, ma le due specie si scambiano (A ↔ B): nessun punto è centro di inversione.',
    inversionVerdictNo:
      'Attorno a P = (0, 0, u·c/2) le specie si scambiano e i legami obliqui non ricadono sui siti del cristallo.'
  },

  polyhedra: {
    tetrahedron: 'tetraedro',
    octahedron: 'ottaedro',
    cube: 'cubo',
    cuboctahedron: 'cubottaedro',
    anticuboctahedron: 'anticubottaedro',
    bipyramid: 'bipiramide esagonale',
    dimer: 'nessun poliedro (1 vicino)'
  } satisfies Record<CoordinationInfo['polyhedronNameKey'], string>,

  formula: {
    title: 'Formula viva',
    ariaBuild: 'Posizioni della struttura r = R + base, conteggio nella cella e parametri geometrici',
    ariaSymmetry: 'Trasformazione di simmetria della struttura'
  },

  values: {
    structure: 'Struttura',
    bravais: 'Di Bravais?',
    bravaisYes: (name: string): string => `sì → ${name}`,
    bravaisNo: (latticeName: string, nBasis: number): string => `no: ${latticeName} + base di ${nBasis} atomi`,
    latticeNames: {
      sc: 'SC',
      fcc: 'FCC',
      hex: 'esagonale semplice'
    } satisfies Record<LatticeKind, string>,
    basisFrac: 'Base (coord.)',
    fracRefCubic: 'frazionarie nella cella convenzionale cubica (a, b, c)',
    fracRefPrimCubic: 'frazionarie nella cella cubica semplice (a)',
    fracRefHex: 'frazionarie su a₁, a₂ a 120° e a₃ = c ẑ',
    counting: 'Atomi / cella',
    primitiveWord: 'primitiva',
    drawnWord: 'disegnati',
    countedWord: 'contati',
    coordination: 'Coordinazione',
    polyhedronWord: 'poliedro:',
    neighborsAt: 'a',
    packing: 'Impacchettamento',
    ionicRadii: 'Raggi ionici',
    ionicNoPackingNote: 'due specie diverse: si confrontano i raggi ionici, non f a sfere uguali',
    ionicNaClDetail: 'r(Na⁺) + r(Cl⁻) ≃ 1,02 + 1,81 = 2,83 Å contro a/2 = 2,82 Å',
    ionicCsClDetail: 'r(Cs⁺) + r(Cl⁻) ≃ 1,74 + 1,81 = 3,55 Å contro √3a/2 = 3,56 Å',
    wurtziteNote: 'wurtzite: tutti i legami uguali a √(3/8)a ≈ 0,612a solo per u = 3/8 e c/a = √(8/3)',
    inversion: 'Inversione',
    inversionYesBond: 'sì (a metà di ogni legame)',
    inversionYesCenter: 'sì (intorno al punto P)',
    inversionNoSwap: 'no (le specie A e B si scambiano)',
    inversionNo: 'no (priva di centro di inversione)',
    translationTest: 'Test traslazione',
    matchedTipsLabel: (m: number, t: number): string => `${m} su ${t} punte coincidono`
  },

  guide: {
    title: 'Guida',
    idea: [
      `Ogni struttura reale è reticolo di Bravais + base: $${RTex} = n_1${a1Tex}+n_2${a2Tex}+n_3${a3Tex}$ dice come si ripete il cristallo, la base dice che cosa sta su ogni punto. Anche con atomi tutti uguali, la struttura può non essere di Bravais se i siti hanno intorni ruotati o capovolti (diamante, HCP).`,
      'Per questo esistono cristalli diversi con lo stesso reticolo FCC (NaCl, diamante, zincoblenda), mentre il CsCl è cubico semplice (SC) con base di 2 ioni e non BCC: gli ioni stanno sui vertici e al centro di un cubo, ma al centro c’è Cl⁻ invece di Cs⁺.'
    ],
    parameters: [
      `Scegli il reticolo (SC, FCC, esagonale), una struttura della tabella o modifica la base (specie A/B uguali o diverse e posizione del secondo atomo tra $000$, $\\frac12\\frac12\\frac12$ e $\\frac14\\frac14\\frac14$); con la wurtzite il cursore $u$ varia tra $0{,}30$ e $0{,}45$. Il cursore $${aTex}$ scala la cella convenzionale.`,
      `Nel diamante i due sottoreticoli FCC spostati di $\\frac14\\frac14\\frac14$ formano legami tetraedrici a $109{,}47^\\circ$ ($2\\,${q('rAtom', 'r')} = \\sqrt{3}\\,${aTex}/4$, quindi $${fTex} = \\pi\\sqrt{3}/16 \\simeq 0{,}34$: struttura aperta al 34 %): nel disegno compaiono $18$ sfere, ma contano $8\\cdot\\frac18 + 6\\cdot\\frac12 + 4 = 8$ atomi nella cella cubica ($2$ in quella primitiva).`,
      `In NaCl e CsCl gli ioni hanno raggi diversi (il catione si restringe, l’anione si espande): invece di $f$ a sfere uguali si confronta la somma dei raggi ionici con la distanza reticolare $${aTex}/2$ (NaCl) o $\\sqrt{3}${aTex}/2$ (CsCl). Nella wurtzite i legami lungo $${cTex}$ ($u\\,${cTex}$) e obliqui ($\\sqrt{${aTex}^2/3 + ${cTex}^2(\\frac12-u)^2}$) coincidono in $\\sqrt{3/8}\\,${aTex} \\simeq 0{,}612\\,${aTex}$ solo per $u = 3/8$ e $${cTex}/${aTex} = \\sqrt{8/3}$.`
    ],
    tryThis: [
      `Su Diamante (Si, $${aTex} = 5{,}43\\;\\text{\\AA}$) attiva «Due sottoreticoli» e «Poliedro di coordinazione» (clicca un atomo per spostarlo), poi passa a «Specie A/B: Diverse»: ottieni subito la Zincoblenda ($4 + 4$ atomi, coordinazione $4$).`,
      `Seleziona CsCl e passa a «Che cosa resta uguale»: in «È di Bravais?» la traslazione sul centro $\\frac12\\frac12\\frac12$ fallisce per specie diverse; imposta «Specie A/B: Uguali» per vederla diventare BCC. Fai lo stesso con NaCl per ottenere un reticolo SC di lato $${aTex}/2$.`,
      `Confronta Diamante e Zincoblenda in «Centro di inversione» attorno al punto medio $${PTex}$ del legame: nel diamante gli atomi ricadono su atomi uguali; nella zincoblenda le specie si scambiano ($\\text{Zn} \\leftrightarrow \\text{S}$).`,
      `Scegli Wurtzite (GaN, $c/a = 1{,}63$; $u = 0{,}38$) e attiva «Poliedro di coordinazione»: vedi la coordinazione $4 = 3 + 1$ ($0{,}6096\\,${aTex}$ e $0{,}6194\\,${aTex}$); premi «3/8 = 0,375 (ideale)» per far tornare tutti e 4 i legami uguali a $0{,}612\\,${aTex}$.`
    ],
    details: [
      {
        heading: 'Riepilogo delle strutture (§10)',
        paragraphs: [
          'NaCl: reticolo FCC, base Na $000$, Cl $\\frac12\\frac12\\frac12$, $4 + 4$ atomi nella cella cubica, coordinazione $6$ (ottaedro). Raggi ionici nel NaCl ($a = 5{,}63\\;\\text{\\AA}$): $r(\\text{Na}^+) + r(\\text{Cl}^-) \\simeq 1{,}02 + 1{,}81 = 2{,}83\\;\\text{\\AA}$ contro $a/2 = 2{,}82\\;\\text{\\AA}$.',
          'CsCl: reticolo cubico semplice (SC), base Cs $000$, Cl $\\frac12\\frac12\\frac12$, $1 + 1$ atomi nella cella, coordinazione $8$ (cubo). Non è BCC perché il centro ospita una specie diversa. Nel CsCl ($a = 4{,}11\\;\\text{\\AA}$): $r(\\text{Cs}^+) + r(\\text{Cl}^-) \\simeq 1{,}74 + 1{,}81 = 3{,}55\\;\\text{\\AA}$ contro $\\sqrt{3}a/2 = 3{,}56\\;\\text{\\AA}$.',
          'Diamante e zincoblenda: reticolo FCC con vettori $\\frac{a}{2}(0,1,1)$, $\\frac{a}{2}(1,0,1)$, $\\frac{a}{2}(1,1,0)$ e base di $2$ atomi in $\\mathbf{0}$ e $\\frac14(\\mathbf{a}_1+\\mathbf{a}_2+\\mathbf{a}_3) = \\frac{a}{4}(\\hat{x}+\\hat{y}+\\hat{z})$. Nel diamante i due atomi sono uguali ($8$ nel cubo, $2$ nella cella primitiva, $f = \\pi\\sqrt{3}/16 \\simeq 0{,}34$); nella zincoblenda sono diversi ($4 + 4$, coordinazione $4$).',
          'Wurtzite: reticolo esagonale con $\\mathbf{a}_1, \\mathbf{a}_2$ a $120^\\circ$ ($\\Omega = \\frac{\\sqrt{3}}{2}a^2c$) e base di $4$ atomi: Ga in $000$ e $\\frac23\\frac13\\frac12$, N in $00u$ e $\\frac23\\frac13(\\frac12+u)$ ($2 + 2$ nella cella primitiva). Nel GaN $c/a \\simeq 1{,}63$ e $u \\simeq 0{,}38$ ($3$ legami a $0{,}6096a$ e $1$ a $0{,}6194a$).'
        ]
      },
      {
        heading: 'Centro di inversione e reticoli di Bravais (§3, §7)',
        paragraphs: [
          'Un reticolo di Bravais ha sempre il centro di inversione, ma la struttura può perderlo per effetto della base. Nel diamante il punto medio di ogni legame, $\\frac{a}{8}(1,1,1)$, manda l’intera struttura in sé stessa; nella zincoblenda scambia Zn e S, capovolgendo i tetraedri Zn–S.',
          'Anche basi molto grandi formano cristalli su reticoli di Bravais: per esempio il fullerene $\\text{C}_{60}$ cristallizza su un reticolo FCC e alcuni virus (come quello dell’afta epizootica) su un reticolo BCC.'
        ]
      },
      {
        heading: 'Errori tipici delle slide da evitare',
        paragraphs: [
          'Chiamare BCC il CsCl: la disposizione geometrica ricorda un BCC, ma i due siti hanno specie diverse, quindi il reticolo di Bravais è SC.',
          'Usare le coordinate $\\frac13\\frac13$ per HCP o wurtzite con $\\mathbf{a}_1, \\mathbf{a}_2$ a $120^\\circ$: le coordinate $\\frac13\\frac13$ valgono solo con vettori a $60^\\circ$ (a $120^\\circ$ avvicinano Ga e N a $0{,}39a$ invece di $0{,}612a$). Le coordinate giuste a $120^\\circ$ sono $\\frac23\\frac13$ (o $\\frac13\\frac23$).'
        ]
      }
    ],
    foot:
      'Dati dalla dispensa «Struttura cristallina» (§§9–10; §3; simmetria §7): NaCl 5,63 Å in tab. §10 (5,64 Å nell’esempio di Bragg §12); Si 5,43 Å (§10; 5,431 Å nelle polveri §14); GaN senza valore numerico di a (solo c/a ≃ 1,63 e u ≃ 0,38). Le formule frazionarie cubiche sono riferite alla cella convenzionale (per NaCl e diamante ½½½ e ¼¼¼ coincidono con ½(a₁+a₂+a₃) e ¼(a₁+a₂+a₃) nei vettori primitivi FCC).'
  } satisfies GuideContent
}

export function describeBravaisVerdict(
  verdict: BravaisVerdictKind,
  matched: number,
  total: number,
  isBravais: boolean,
  recognizedName: string,
  spA: string,
  spB: string
): string {
  switch (verdict) {
    case 'match':
      return strings.symmetry.bravaisVerdicts.match(matched, total, isBravais, recognizedName)
    case 'speciesMismatch':
      return strings.symmetry.bravaisVerdicts.speciesMismatch(spA, spB)
    case 'orientationMismatch':
      return strings.symmetry.bravaisVerdicts.orientationMismatch(matched, total)
    case 'farMismatch':
      return strings.symmetry.bravaisVerdicts.farMismatch
  }
}

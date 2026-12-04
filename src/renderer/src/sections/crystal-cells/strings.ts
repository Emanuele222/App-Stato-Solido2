/**
 * Testi della sezione «Celle: primitiva, convenzionale, Wigner–Seitz».
 * Fonte: dispensa «Struttura cristallina» §5 (r. 352–529), tabella dei cubici (r. 848–873).
 * RichText interpreta solo le formule fra $…$: niente Markdown.
 */
import type { GuideContent } from '../../ui/GuidePanel'
import type { Lattice2DId, Lattice3DId, ShapeId } from './manifest'
import type { CoverageVerdict } from './model'

const A = (body: string): string => `\\htmlData{q=a}{${body}}`
const a1 = A('\\mathbf{a}_1')
const a2 = A('\\mathbf{a}_2')
const a3 = A('\\mathbf{a}_3')
const R = A('\\mathbf{R}')
const Om2 = A('\\Omega_2')
const Om = A('\\Omega')

export const strings = {
  chapter: 'Cristallografia',
  title: 'Celle: primitiva, convenzionale, Wigner–Seitz',
  toolsLabel: 'Viste e strumenti delle celle',
  asideLabel: 'Formula viva e guida alla sezione',

  views: {
    group: 'Vista',
    build: 'Prova a costruire la cella',
    ws3d: 'Wigner–Seitz in 3D',
    buildTag: 'Prova a costruire la cella',
    ws3dTag: 'Wigner–Seitz in 3D',
    buildAria:
      'Motivo bidimensionale con la forma scelta, la sua origine trascinabile, i punti contati con i loro pesi e, dopo «Trasla», le copie traslate con vuoti e sovrapposizioni'
  },

  viewer: {
    ariaLabel: 'Cella di Wigner–Seitz tridimensionale con i primi e i secondi vicini e la cella cubica convenzionale',
    resetView: 'Vista iniziale',
    webglUnavailable: 'WebGL non è disponibile: la vista 3D non si può mostrare.',
    loading: 'Caricamento della vista 3D…',
    autoRotate: 'Rotazione',
    hint: 'Trascina per ruotare; rotella per lo zoom'
  },

  tools: {
    translate: 'Trasla per tutti gli R',
    translateTitle: 'Copia la forma su ogni vettore delle traslazioni e mostra vuoti e sovrapposizioni',
    allR: 'Tutti gli R',
    allRTitle: 'Trasla la cella convenzionale con tutti i vettori del reticolo invece che con il suo sottoreticolo',
    second: 'Secondi vicini',
    secondTitle: 'Mostra o nascondi i secondi vicini'
  },

  params: {
    latticeLabel: 'Motivo',
    lattices: {
      nacl: '«NaCl» 2D',
      square: 'Quadrato',
      hexagonal: 'Esagonale',
      oblique: 'Obliquo'
    } satisfies Record<Lattice2DId, string>,
    latticeNotes: {
      nacl: 'quadrato di lato √2·d ruotato di 45°, base Na + Cl, d = 2,82 Å',
      square: 'a = 3 Å, un atomo per punto',
      hexagonal: 'a = 3 Å, a₁ e a₂ a 120°',
      oblique: 'a₂ della figura della dispensa'
    } satisfies Record<Lattice2DId, string>,
    shapeLabel: 'Forma',
    shapeFree: '—',
    /** Nome della forma, che dipende dal motivo. */
    shape: (shape: ShapeId, lattice: Lattice2DId): string => {
      const nacl = lattice === 'nacl'
      switch (shape) {
        case 'triangle':
          return 'Triangolo'
        case 'small':
          return 'Quadratino d×d'
        case 'primitive':
          return nacl
            ? 'Quadrato √2·d (primitiva)'
            : lattice === 'hexagonal'
              ? 'Rombo: due triangoli (primitiva)'
              : lattice === 'square'
                ? 'Quadrato a×a (primitiva)'
                : 'Parallelogramma di a₁, a₂ (primitiva)'
        case 'conventional':
          return '2d×2d (convenzionale)'
        case 'shifted':
          return nacl ? '2d×2d traslata' : 'Primitiva traslata'
        case 'ws':
          return 'Wigner–Seitz'
      }
    },
    resetOrigin: 'Origine iniziale',
    resetOriginTitle: 'Riporta l’origine della forma nella posizione di partenza',
    originHandle: 'Origine della forma',
    wsStep: 'Passo',
    wsStepDecrease: 'Passo precedente della costruzione',
    wsStepIncrease: 'Passo successivo della costruzione',
    lattice3DLabel: 'Reticolo',
    lattices3D: { sc: 'Cubico semplice (SC)', bcc: 'Cubico a corpo centrato (BCC)', fcc: 'Cubico a facce centrate (FCC)' } satisfies Record<Lattice3DId, string>,
    a3d: 'Lato a della cella cubica convenzionale'
  },

  scene: {
    hintBuild: 'Trascina il cerchietto nell’origine della forma per spostarla, poi premi «Trasla per tutti gli R»',
    hintTranslated: 'In tinta le copie traslate; in chiaro i vuoti, a righe le sovrapposizioni',
    hintWs: (step: number): string =>
      [
        '1 · Si sceglie un punto del reticolo',
        '2 · Lo si congiunge con i punti vicini',
        '3 · Nel punto medio di ogni segmento si traccia la retta perpendicolare',
        '4 · La regione più piccola attorno al punto è la cella di Wigner–Seitz'
      ][step - 1] ?? '',
    legendNa: 'Na',
    legendCl: 'Cl',
    legendNaCl: 'Na chiari, Cl scuri · punti reticolari sui Na',
    legendPoints: 'un atomo su ogni punto reticolare',
    gap: 'vuoto',
    overlap: 'sovrapposizione',
    parallelogram: 'tratteggiato: parallelogramma di a₁, a₂, stessa area',
    legend3D: (id: Lattice3DId): string =>
      id === 'bcc' ? 'facce azzurre: primi vicini · facce grigie: secondi vicini' : 'facce azzurre: primi vicini',
    ws3dNames: { sc: 'cubo', bcc: 'ottaedro troncato', fcc: 'dodecaedro rombico' } satisfies Record<Lattice3DId, string>
  },

  lamp: {
    primitive: 'copre il piano: è una cella primitiva',
    conventional: (m: string): string => `copre il piano con il sottoreticolo: non primitiva, convenzionale (${m} punti)`,
    gapsHalf: 'copre solo metà del piano: non è una cella',
    gapsTriangle: 'lascia vuoti i triangoli capovolti: non è una cella',
    gaps: (frac: string): string => `copre ${frac} del piano: non è una cella`,
    overlapsConventional: 'con tutti gli R si sovrappone: è convenzionale, va traslata con il sottoreticolo',
    overlaps: 'si sovrappone: non è una cella'
  },

  verdicts: {
    primitive: 'Le copie riempiono il piano senza vuoti né sovrapposizioni: è una cella primitiva (1 punto).',
    conventional: (m: string): string =>
      `Traslata del sottoreticolo (2d, 0), (0, 2d) riempie il piano: non primitiva, convenzionale (${m} punti).`,
    gaps: 'Traslata dei vettori del reticolo lascia vuoti: non è una cella. Lo spazio vuoto non è ammesso.',
    overlapsConventional:
      'Con tutti gli R le copie si sovrappongono (area 2Ω₂): una cella convenzionale riempie il piano solo con un sottoinsieme dei vettori del reticolo.',
    overlaps: 'Le copie si sovrappongono: non è una cella.'
  } satisfies Record<CoverageVerdict, string | ((m: string) => string)>,

  formula: {
    title: 'Formula viva',
    aria2D: 'Ω₂ = |a₁ × a₂|; area della forma A = m Ω₂; conteggio dei punti con i pesi',
    aria3D: 'Ω = |a₁·(a₂×a₃)|; V = m Ω; conteggio dei punti nella cella cubica'
  },

  values: {
    shape: 'Forma',
    points: 'Punti',
    pointsNaCl: 'Punti (Na)',
    atoms: 'Atomi',
    none: 'nessuno',
    na: 'Na',
    cl: 'Cl',
    area: 'Area',
    translations: 'Traslazioni',
    allR: 'tutti gli R del reticolo',
    sublattice: 'sottoreticolo (2d, 0), (0, 2d)',
    coverage: 'Copertura',
    coverageHint: 'premi «Trasla per tutti gli R»',
    wsStep: 'Passo',
    wsArea: 'area della cella di Wigner–Seitz = area del parallelogramma',
    weightsCell: 'pesi della dispensa: vertice ¼, lato ½, interno 1',
    weightsAngle: 'frazioni d’angolo: un vertice vale (angolo interno)/360°',
    weightsCopies: 'ogni punto vale 1/(numero di celle che lo condividono)',
    lattice3D: 'Reticolo',
    neighbors: 'Vicini',
    neighborShell: (count: number, dist: string, which: string): string => `${count} ${which} a ${dist} Å`,
    first: 'primi',
    second: 'secondi',
    ws3d: 'Wigner–Seitz',
    faces: 'Facce',
    facesText: (id: Lattice3DId): string =>
      id === 'sc' ? '6 quadrati (primi vicini)' : id === 'fcc' ? '12 rombi (primi vicini)' : '8 esagoni (primi vicini) + 6 quadrati (secondi vicini) = 14',
    volumeWs: 'Volume',
    volumeWsFrac: { sc: 'a³', bcc: 'a³/2', fcc: 'a³/4' } satisfies Record<Lattice3DId, string>,
    conventional: 'Cella cubica',
    bccNote: 'per il BCC servono anche i secondi vicini: le loro facce quadrate',
    fccNote: 'i secondi vicini non tagliano la cella: bastano i primi'
  },

  guide: {
    title: 'Guida',
    idea: [
      `Una cella unitaria, ripetuta solo per traslazione, riempie lo spazio senza vuoti né sovrapposizioni. La cella primitiva contiene un solo punto reticolare e ha area (o volume) minimo $${Om}$; la convenzionale contiene $m$ punti e ha $V = m${Om}$, perché si trasla con un sottoreticolo.`,
      'La cella primitiva non è unica, il suo volume sì. La cella di Wigner–Seitz racchiude i punti dello spazio più vicini a quel punto reticolare che a qualsiasi altro: per questo le celle di punti diversi non si sovrappongono e hanno tutta la simmetria del reticolo. La stessa costruzione nel reticolo reciproco darà la prima zona di Brillouin (capitolo «Reticolo reciproco e diffrazione»).'
    ],
    parameters: [
      `Scegli motivo e forma; trascina il cerchietto nell’origine della forma per spostarla. «Trasla per tutti gli R» copia la forma su ogni vettore $${R}$: in tinta le copie, in chiaro i vuoti, a righe le sovrapposizioni.`,
      `I punti sul bordo si contano per la frazione condivisa: nei parallelogrammi un vertice vale ¼, un lato ½, l’interno 1; nel triangolo si usa la frazione d’angolo ($3\\times\\tfrac16 = \\tfrac12$). L’area della forma si confronta con $${Om2} = |${a1}\\times${a2}|$.`,
      `Nel «NaCl» 2D la cella convenzionale $2d\\times2d$ contiene 2 punti e ha area $2${Om2}$, quindi si trasla con il sottoreticolo $(2d, 0), (0, 2d)$ (con tutti gli $${R}$ si sovrappone).`,
      `Nella vista 3D scegli SC, BCC o FCC e regola $${A('a')}$: cambiano $${Om} = |${a1}\\cdot(${a2}\\times${a3})|$ e il volume della cella di Wigner–Seitz, sempre uguali tra loro.`
    ],
    tryThis: [
      `All’apertura premi «Trasla per tutti gli R»: nel «NaCl» 2D, Na e Cl sono specie diverse ($\\text{Na} \\neq \\text{Cl}$), quindi $d$ non è una traslazione del reticolo. Traslato dei veri vettori $${R}$, il quadratino $d\\times d$ copre solo metà del piano a scacchiera e lascia vuoti inammissibili; passa al quadrato $\\sqrt{2}\\,d$ (1 punto) per coprirlo tutto.`,
      'Con Esagonale scegli Triangolo e premi «Trasla per tutti gli R»: vale $3\\times\\tfrac16 = \\tfrac12$ punto e lascia vuoti i triangoli capovolti (servirebbe una rotazione di 180°, che non è una traslazione). Passa al Rombo: due triangoli formano una cella primitiva.',
      'Nel «NaCl» 2D confronta $2d\\times2d$ e «$2d\\times2d$ traslata»: l’origine non deve stare su un atomo, restano comunque 2 Na + 2 Cl. Nell’Obliquo con Wigner–Seitz segui i 4 passi (area uguale al parallelogramma).',
      'Nella vista 3D confronta FCC (12 primi vicini → dodecaedro rombico, volume $a^3/4$) e BCC (ottaedro troncato, volume $a^3/2$): per il BCC i soli primi vicini non bastano e servono anche i 6 secondi vicini, che tagliano le 6 facce quadrate.'
    ],
    details: [
      {
        heading: 'Cella unitaria, primitiva, convenzionale',
        paragraphs: [
          `Una cella unitaria è una regione che, ripetuta per traslazione, riempie tutto lo spazio senza sovrapposizioni né vuoti. Una cella primitiva la riempie traslata di tutti i vettori del reticolo: contiene un solo punto ed è la cella di volume minimo, $${A('\\Omega_1')} = |${a1}|$, $${Om2} = |${a1}\\times${a2}|$, $${A('\\Omega_3')} = |${a1}\\cdot(${a2}\\times${a3})|$. Poiché contiene un solo punto, $\\Omega = 1/n$ con $n$ punti per unità di volume.`,
          `Una cella convenzionale è più grande, scelta perché mostra tutta la simmetria del reticolo: contiene $m > 1$ punti, ha volume $V = m${Om}$ e riempie lo spazio traslata di un sottoinsieme dei vettori del reticolo. Le sue dimensioni sono le costanti reticolari.`
        ]
      },
      {
        heading: 'Contare i punti',
        paragraphs: [
          'Un punto sul bordo è condiviso con le celle adiacenti e conta 1/(numero di celle che lo condividono). Nel parallelepipedo: vertice ⅛, spigolo ¼, faccia ½, interno 1; nel parallelogramma: vertice ¼, lato ½. Così il cubo contiene $8\\cdot\\frac18 = 1$ punto (SC), $8\\cdot\\frac18 + 1 = 2$ (BCC), $8\\cdot\\frac18 + 6\\cdot\\frac12 = 4$ (FCC).',
          'Per figure di altra forma si conta quante celle condividono il punto: nel triangolo del reticolo esagonale ogni vertice vale ⅙ (3×⅙ = ½), nel prisma esagonale i vertici valgono ⅙.'
        ]
      },
      {
        heading: 'Il «NaCl» bidimensionale',
        paragraphs: [
          'I punti reticolari sono i punti con intorno identico: tutti i Na, oppure tutti i Cl, non un Na e un Cl. Il reticolo è quadrato di lato √2·d ruotato di 45° e la base è un Na più un Cl.',
          'Il quadrato √2·d è la cella primitiva (Na sui vertici, 4×¼ = 1, più un Cl al centro). Il quadrato 2d×2d è convenzionale: 2 Na + 2 Cl, 2 punti, area 4d² = 2(√2·d)². Traslato in modo che i vertici non cadano su alcun atomo resta valido: l’origine non deve stare su un atomo, ciò che non può cambiare è la dimensione della cella.',
          'Il quadratino d×d non è una cella: d non è un vettore del reticolo (porta i Na sui Cl), e traslato dei veri vettori copre solo metà del piano. Lo spazio vuoto non è ammesso. Allo stesso modo il triangolo del reticolo esagonale contiene ½ punto e lascia vuoti i triangoli capovolti: per riempirli servirebbe una rotazione di 180°, che non è una traslazione. Due triangoli formano un rombo, che è una cella primitiva.'
        ]
      },
      {
        heading: 'La cella di Wigner–Seitz',
        paragraphs: [
          'Costruzione: si sceglie un punto del reticolo, lo si congiunge con i punti vicini, nel punto medio di ogni segmento si traccia la retta perpendicolare (in 3D il piano), e la regione più piccola racchiusa attorno al punto è la cella di Wigner–Seitz.',
          'Contiene i punti dello spazio più vicini a quel punto reticolare che a qualsiasi altro: per questo le celle di punti diversi riempiono lo spazio senza sovrapporsi. È primitiva (un punto, volume Ω), non dipende dalla scelta dei vettori e ha tutta la simmetria del reticolo. Di solito bastano i primi vicini; a volte servono anche i secondi.',
          'In 3D: cubico semplice → cubo di lato a; FCC → dodecaedro rombico, una faccia rombica per ciascuno dei 12 primi vicini, volume a³/4; BCC → ottaedro troncato, 8 facce esagonali verso gli 8 primi vicini e 6 quadrate verso i 6 secondi vicini, volume a³/2. La stessa costruzione nel reticolo reciproco dà la prima zona di Brillouin (capitolo «Reticolo reciproco e diffrazione»).'
        ]
      },
      {
        heading: 'Errori tipici',
        paragraphs: [
          'Contare interi gli atomi sui vertici; credere che il triangolo o il quadratino d×d siano celle; credere che l’origine della cella debba stare su un atomo; costruire la Wigner–Seitz del BCC con i soli primi vicini (servono anche i 6 secondi vicini, che danno le facce quadrate); scambiare la Wigner–Seitz del BCC (ottaedro troncato, a³/2) con quella del FCC (dodecaedro rombico, a³/4).'
        ]
      }
    ],
    foot:
      'Scelte della sezione: d = 2,82 Å nel «NaCl» 2D (la dispensa lascia d generico); a = 3 Å per quadrato ed esagonale; nell’obliquo a₂ = (0,38; 0,92)·a₁, letto dalla figura della costruzione di Wigner–Seitz; nella vista 3D a è libero. La «primitiva traslata» dei reticoli diversi dal «NaCl» 2D ha l’origine in 0,30 a₁ + 0,25 a₂, scelta per la sezione. Sui bordi della cella di Wigner–Seitz il peso è 1/(numero di celle che condividono il punto), la regola generale della dispensa. Nella vista 3D le facce sono azzurre per i primi vicini e grigie per i secondi (la figura della dispensa usa verde e blu).'
  } satisfies GuideContent
}

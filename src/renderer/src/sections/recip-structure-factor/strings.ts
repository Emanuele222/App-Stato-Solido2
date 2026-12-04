/**
 * Testi e stringhe UI della sezione «Fattore di struttura e diffrattogramma di polvere»
 * (dispensa «Struttura cristallina» §14).
 * Regole: niente asterischi Markdown (**), niente _ letterali a schermo (solo pedici veri
 * o KaTeX), niente riferimenti a righe (r.) o numeri di esercizio (E21, E24…),
 * nessuno spazio prima di «°», due decimali sugli angoli θ/2θ, reflectionStatus 'weak'
 * espresso sempre come «∝ (f_A − f_B)²: si annulla solo se f_A = f_B».
 */
import type { GuideContent } from '../../ui/GuidePanel'
import type { PresetId } from './manifest'

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`
const SG = q('SG', 'S_{\\mathbf{G}}')
const I = q('SG', 'I')
const fj = q('fj', 'f_j')
const fA = q('fj', 'f_A')
const fB = q('fj', 'f_B')
const a = q('a', 'a')
const lam = q('lambda', '\\lambda')
const th = q('braggAngle', '\\theta')
const tth = q('braggAngle', '2\\theta')
const N = q('hkl', 'N')
const d = q('hkl', 'd_{hkl}')

export const strings = {
  chapter: 'Reticolo reciproco e diffrazione',
  title: 'Fattore di struttura e diffrattogramma di polvere',
  toolsLabel: 'Viste e strumenti del fattore di struttura',
  asideLabel: 'Formula viva e guida alla sezione',

  views: {
    group: 'Vista',
    powder: 'Diffrattogramma di polvere',
    phasors: 'Fasori',
    powderButton: 'Diffrattogramma',
    phasorsButton: 'Fasori',
    formFactorTool: 'Fattore di forma',
    formFactorToolTitle: 'Grafico di f(sin θ/λ) per Al (da figura) e H (formula analitica)'
  },

  params: {
    presetLabel: 'Materiale',
    presetFree: 'Personalizzato',
    structureLabel: 'Struttura',
    structureFree: 'Struttura',
    lambdaLabel: 'Sorgente',
    lambdaFree: 'Sorgente',
    aLabel: 'Passo reticolare a',
    cLabel: 'Altezza c (HCP)',
    fRatioLabel: 'Rapporto fB/fA',
    showKbeta: 'Riga Kβ',
    showKbetaTitle: 'Mostra in grigio anche i picchi della riga Kβ residua (peso 20 su 100)',
    showExtinct: 'Estinti',
    showExtinctTitle: 'Mostra tratteggiati i riflessi permessi dal reticolo ma cancellati dalla base',
    useFormFactor: 'Fattore di forma',
    useFormFactorTitle: 'Moltiplica per f(sin θ/λ)² (curva da figura disponibile per Al fino a 0,8 Å⁻¹)'
  },

  presetNotes: {
    si: 'diamante, esempio nella dispensa (§14); la tabella §10 usa 5,43 Å',
    al: 'FCC, esempio nella dispensa (§14: 4,0496 Å; altrove 4,05 e 4,0495 Å)',
    w: 'BCC, esempio nella dispensa (§14: 3,165 Å; tabella §8: 3,16 Å)',
    nacl: 'FCC + base, esempio nella dispensa (§14: 5,64 Å; tabella §10: 5,63 Å)',
    kcl: 'con f uguali il modello dà zero; nel cristallo restano debolissimi',
    cscl: 'SC + base (non è BCC); compaiono tutti i riflessi',
    csi: 'valore indicativo (la dispensa dice «circa 4 Å»); con f uguali il modello dà zero, nel cristallo restano debolissimi',
    mg: 'HCP, esempio nella dispensa (§14): c/a = 1,623',
    gaas: 'zincoblenda, Z = 31 e 33 (§14)'
  } satisfies Record<PresetId, string>,

  powder: {
    tag: 'Diffrattogramma di polvere',
    hint: 'clic su un bastoncino o una riga: seleziona il picco per i fasori',
    aria: 'Diffrattogramma di polvere I in funzione di 2θ con picchi osservati pieni, estinti tratteggiati ed eventuali righe K beta in grigio',
    xLabel: '2θ (°)',
    yLabel: 'I (u. arb.)',
    notToScale: 'altezze non in scala ($|S_{\\mathbf{G}}|^2 \\times$ moltip., no fattori geometrici/LP)',
    outOfFigureBadge: 'fuori figura ($\\sin\\theta/\\lambda > 0{,}8\\text{ Å}^{-1}$)',
    outOfFigureTag: 'fuori fig.',
    formFactorAlOnlyNote: 'curva angolare $f(\\sin\\theta/\\lambda)$ da figura solo per Al; qui $f$ costante',
    goAlButton: 'Passa ad Al',
    openPhasors: (hkl: string): string => `Fasori di ${hkl} →`,
    extinctLegend: 'tratteggiati = estinti dalla base (×)',
    kbetaLegend: 'grigi = $K_\\beta$',
    weakLegend: 'sottili = $\\propto (f_A - f_B)^2$',
    outOfFigureLegend: 'oltre $0{,}8\\text{ Å}^{-1}$ = fuori figura ($f$ non tabulato)',
    indexingTitle: 'Indicizzazione',
    hklCol: 'hkl',
    twoThetaCol: '2θ',
    sin2Col: 'sin²θ',
    ratioCol: 'rapporto',
    nCol: 'N',
    dCol: 'd (Å)',
    aCol: 'a (Å)',
    seqBadge: (mult: number, seq: string): string =>
      mult > 1 ? `rapporti ×${mult} = ${seq}` : `rapporti = ${seq}`,
    meanABadge: (meanA: string): string => `a ricavato medio = ${meanA} Å`,
    extinctSummary: (list: string): string => `Estinti dalla base: ${list}`,
    weakZeroedSummary: 'Con $f$ uguali i riflessi $\\propto (f_A - f_B)^2$ si annullano; nel cristallo restano debolissimi.',
    noPeaks: 'Nessun picco entro $2d \\ge \\lambda$.'
  },

  phasors: {
    tag: 'Fasori',
    hint: 'somma testa-coda $f_j e^{-i\\mathbf{G}\\cdot\\mathbf{r}_j}$ degli atomi nella cella convenzionale',
    aria: 'Piano complesso dei fasori degli atomi della base sommati testa-coda e risultante S G, con spiegazione delle estinzioni della struttura',
    peakLabel: 'Riflesso',
    quickLabel: 'Casi chiave:',
    extinctLatticeTag: 'estinto dal reticolo',
    extinctBasisTag: 'estinto dalla base',
    weakTag: '$\\propto (f_A - f_B)^2$',
    allowedTag: 'permesso',
    outOfFigureNote: 'Oltre $\\sin\\theta/\\lambda = 0{,}8\\text{ Å}^{-1}$ la figura dell’Al non dà $f$: fasori mostrati con $f$ costante.',
    complexPlaneTitle: 'Piano complesso ($f_j$ in rosa chiaro, risultante $S_{\\mathbf{G}}$ in magenta)',
    basisTableTitle: 'Contributi nella cella convenzionale',
    basisHead: ['#', 'atomo', 'r (fraz.)', 'G·r / π', 'f'] as const,
    bccSideTitle: 'Perché (100) si cancella e (200) no (vista di lato)',
    bcc100Title: '(a) piani (100)',
    bcc100Note: 'atomi centrali a $d_{100}/2$: sfasati di $\\lambda/2 \\rightarrow S = 0$',
    bcc200Title: '(b) piani (200)',
    bcc200Note: 'piani a $d_{100}/2$: tutti gli atomi sui piani $\\rightarrow S = 2f$'
  },

  formFactor: {
    tag: 'Fattore di forma',
    hint: 'curva dell’Al letta dalla figura della dispensa (fino a 0,8 Å⁻¹) e formula analitica dell’H',
    aria: 'Grafico del fattore di forma atomico f in funzione di sin θ su λ per alluminio (da figura fino a 0,8 Å⁻¹) e idrogeno (formula analitica)',
    modeRaw: 'Valori f (Al e H)',
    modeNorm: 'Confronto f / Z',
    alPanelTitle: 'Al (Z = 13, da figura dispensa)',
    hPanelTitle: 'H (Z = 1, formula analitica)',
    normPanelTitle: 'Confronto normalizzato f / Z',
    xLabel: 'sin θ/λ (Å⁻¹)',
    yLabel: 'f',
    yLabelNorm: 'f / Z',
    alStopLabel: 'fine figura: 0,8 Å⁻¹',
    hMarkLabel: '0,5 Å⁻¹ → 0,07',
    figureNotice: 'Al: punti letti dalla figura della dispensa (§14), validi fino a $\\sin\\theta/\\lambda = 0{,}8\\text{ Å}^{-1}$.'
  },

  formula: {
    title: 'Formula viva',
    aria: 'Fattore di struttura S G uguale somma sui siti j di f j per e alla meno i G scalar r j',
    selectedPrefix: 'Picco selezionato',
    noPeakSelected: 'Nessun picco selezionato',
    outOfFigureVal: 'fuori figura (oltre 0,8 Å⁻¹)'
  },

  values: {
    structure: 'Struttura',
    wavelength: 'Lunghezza d’onda',
    peak: 'Picco',
    spacing: 'Spaziatura d',
    structureFactor: 'Fattore di struttura',
    intensity: 'Intensità (× moltip.)',
    weakRule: '$\\propto (f_A - f_B)^2$: si annulla solo se $f_A = f_B$',
    kclCsiRule: 'con $f$ uguali il modello dà zero; nel cristallo restano debolissimi',
    naclPrecision:
      'Precisione ad alto angolo (dispensa, §14): sul (220) del NaCl, $2\\theta = 46{,}00^\\circ$ con $\\lambda = 1{,}54\\text{ Å}$ dà $a = 5{,}57\\text{ Å}$, mentre $2\\theta = 45{,}45^\\circ$ con $\\lambda = 1{,}5406\\text{ Å}$ dà $a = 5{,}64\\text{ Å}$ ($\\Delta d/d = -\\cot\\theta\\,\\Delta\\theta$).'
  },

  guide: {
    title: 'Guida',
    idea: [
      `La posizione $${tth}$ dei picchi dipende solo dal reticolo (dalla spaziatura $${d}$), mentre l’intensità e le assenze sistematiche dipendono dalla base attraverso $${SG} = \\sum_j ${fj}\\,e^{-i\\mathbf{G}\\cdot\\mathbf{r}_j}$ e $${I} \\propto |${SG}|^2$.`,
      `Un riflesso permesso dal reticolo si annulla quando gli atomi della base stanno su piani intermedi che diffondono in opposizione di fase ($\\Delta\\varphi = \\pi$, cammino $\\lambda/2$). Così nel Si il riflesso $(200)$ è permesso dal reticolo FCC ma cancellato dai due atomi della base.`
    ],
    parameters: [
      `La struttura sceglie reticolo e base; il passo $${a}$ (e $c$ nell’HCP) sposta tutti i picchi secondo $2${d}\\sin${th} = ${lam}$ senza cambiare quali riflessi sono estinti.`,
      `Cambiando $${lam}$ (Cu $K_{\\alpha1}$, Cu $K_\\beta$, Mo $K_{\\alpha1}$) i picchi si stringono verso piccoli angoli se $${lam}$ scende; la riga $K_\\beta$ (attiva con «Riga $K_\\beta$») aggiunge repliche al 20 % dell’intensità a $${tth}$ minori.`,
      `Nelle strutture a due specie (NaCl, CsCl, zincoblenda) il cursore $${fB}/${fA}$ controlla i riflessi con differenza di ampiezza $\\propto (${fA} - ${fB})^2$: si annullano solo quando $${fA} = ${fB}$.`,
      `Attivando «Fattore di forma» ogni atomo pesa per $${fj}(\\sin${th}/${lam})$: parte da $Z$ in avanti e cala con l’angolo perché parti diverse della nuvola elettronica interferiscono distruttivamente.`
    ],
    tryThis: [
      `All’apertura (Si, $${a} = 5{,}431\\text{ Å}$, Cu $K_{\\alpha1}$): osserva $(111)$ a $28{,}44^\\circ$, $(220)$ a $47{,}30^\\circ$, $(311)$ a $56{,}12^\\circ$, $(400)$ a $69{,}13^\\circ$ fino a $(444)$ a $158{,}63^\\circ$, con $(200)$ a $32{,}96^\\circ$ e $(222)$ a $58{,}86^\\circ$ estinti tratteggiati e $(511)/(333)$ sovrapposti ($${N} = 27$). Attiva «Riga $K_\\beta$» per vedere $111\\beta$ ($25{,}65^\\circ$) e $220\\beta$ ($42{,}51^\\circ$).`,
      `Passa ad Al (FCC, $4{,}0496\\text{ Å}$): la tabella mostra i primi 5 picchi ($38{,}47^\\circ$, $44{,}72^\\circ$, $65{,}10^\\circ$, $78{,}23^\\circ$, $82{,}44^\\circ$, poi $99{,}08^\\circ$, $112{,}02^\\circ$, $116{,}57^\\circ$) con $\\sin^2${th}$ nei rapporti $\\times 3 = 3:4:8:11:12$ e $${a} = 4{,}050\\text{ Å}$ (al massimo 10 picchi fino a $(511)/(333)$). Attiva «Fattore di forma» e passa a Mo $K_{\\alpha1}$: oltre $\\sin${th}/${lam} = 0{,}8\\text{ Å}^{-1}$ i picchi risultano «fuori figura».`,
      `Prova W (BCC: primi 7 picchi da $40{,}27^\\circ$ a $131{,}19^\\circ$ con rapporti $1:2:\\dots:7$, più $(400)$ ad alto angolo), Mg (HCP: primi picchi $100$ con $d_{100} = 2{,}780\\text{ Å}$ a $32{,}17^\\circ$, $002$ con $d_{002} = 2{,}605\\text{ Å}$ a $34{,}40^\\circ$, $101$ con $d_{101} = 2{,}453\\text{ Å}$ a $36{,}61^\\circ$; $(001)$ estinto), NaCl ($27{,}37^\\circ$, $31{,}70^\\circ$, $45{,}45^\\circ$) e KCl/CsI: con $f$ uguali il modello dà zero sui riflessi dispari (KCl imita un SC di lato $a/2$, CsI un BCC); nel cristallo restano debolissimi.`
    ],
    details: [
      {
        heading: 'Estinzioni sistematiche e regole di selezione',
        paragraphs: [
          `BCC ($000$, $\\frac{1}{2}\\frac{1}{2}\\frac{1}{2}$): $${SG} = f(1 + e^{-i\\pi(h+k+l)})$, cioè $2f$ per $h+k+l$ pari e $0$ per somma dispari. Nel riflesso $(100)$ i piani dei vertici distano $a$ e diffondono in fase, ma gli atomi al centro stanno a metà strada ($a/2$) e cancellano il fascio; nei piani $(200)$ a distanza $a/2$ tutti gli atomi giacciono sui piani e diffondono in fase.`,
          `FCC ($000$, $0\\frac{1}{2}\\frac{1}{2}$, $\\frac{1}{2}0\\frac{1}{2}$, $\\frac{1}{2}\\frac{1}{2}0$): $4f$ se gli indici sono tutti pari o tutti dispari, $0$ se misti.`,
          `Diamante (due FCC spostati di $\\frac{1}{4}\\frac{1}{4}\\frac{1}{4}$): $${SG} = [1 + e^{-i\\pi(h+k+l)/2}]S_{\\text{FCC}}$, quindi $|${SG}|^2$ vale $64f^2$ ($h+k+l=4m$), $32f^2$ (tutti dispari, $4f(1\\pm i)$) o $0$ ($4m+2$ o misti). Zincoblenda: i $4m+2$ diventano $16(f_A-f_B)^2$.`,
          `NaCl / KCl: $4(f_A + f_B)$ tutti pari, $4(f_A - f_B)$ tutti dispari, $0$ misti. CsCl / CsI: $f_A \\pm f_B$ per $h+k+l$ pari/dispari. HCP (base $000$, $\\frac{2}{3}\\frac{1}{3}\\frac{1}{2}$): $|${SG}|^2 = 4f^2\\cos^2[\\pi((2h+k)/3 + l/2)]$, nullo per $2h+k=3n$ con $l$ dispari (come $(001)$ e $(111)$).`,
          `Segno dell’esponente: la dispensa usa $e^{-i\\mathbf{G}\\cdot\\mathbf{r}_j}$ (alcune slide scrivono $+i$, che coniuga $${SG}$ lasciando invariato $|${SG}|^2$).`
        ]
      },
      {
        heading: 'Indicizzazione e precisione ad alto angolo',
        paragraphs: [
          `Nei cubici $d = a/\\sqrt{N}$ con $${N} = h^2+k^2+l^2$ (mai $n$, che indica l’ordine di Bragg), quindi $\\sin^2${th} = (${lam}^2/4${a}^2)${N}$ e $${a} = ${lam}\\sqrt{${N}}/(2\\sin${th})$. La sequenza degli $${N}$ permessi distingue SC (senza $7$), BCC (rapporti $1:2:\\dots:7$), FCC ($3,4,8,11,12\\dots$) e diamante ($3,8,11,16\\dots$).`,
          `Differenziando $2d\\sin${th} = ${lam}$ si ottiene $\\Delta d/d = -\\cot${th}\\,\\Delta${th}$: ad alti angoli lo stesso errore su $2${th}$ pesa molto meno. Nell’esempio del NaCl della dispensa (§14), sul $(220)$ prendere $2${th} = 46{,}00^\\circ$ con $${lam} = 1{,}54\\text{ Å}$ dà $a_0 = 5{,}57\\text{ Å}$, mentre con il picco vero $45{,}45^\\circ$ e $${lam} = 1{,}5406\\text{ Å}$ si ottiene $a_0 = 5{,}64\\text{ Å}$ (circa 1 % di scarto per mezzo grado).`
        ]
      },
      {
        heading: 'Fattore di forma atomico',
        paragraphs: [
          `Per un atomo a simmetria sferica $${fj} = 4\\pi\\int_0^\\infty n_j(r)\\,r^2\\,\\frac{\\sin Gr}{Gr}\\,\\mathrm{d}r$, funzione di $G = 4\\pi\\sin${th}/${lam}$ con $f(0) = Z$. Ad angoli maggiori $\\sin(Gr)/Gr$ oscilla dentro la nuvola elettronica e $f$ decresce; per l’idrogeno $f(G) = 16/(4+G^2a_0^2)^2$ vale circa $0{,}07$ già a $\\sin${th}/${lam} = 0{,}5\\text{ Å}^{-1}$.`
        ]
      }
    ],
    foot:
      'Altezze del diffrattogramma: proporzionali a $|S_{\\mathbf{G}}|^2 \\times$ molteplicità (con $f$ costante oppure $f(\\sin\\theta/\\lambda)$ per Al se attivo); mancano i fattori geometrici e di Lorentz-polarizzazione (altezze non in scala, dispensa §14). Per l’Al i punti di $f(\\sin\\theta/\\lambda)$ sono letti dalla figura della dispensa (§14) e si fermano a $\\sin\\theta/\\lambda = 0{,}8\\text{ Å}^{-1}$ (con Mo $K_{\\alpha1}$ i picchi successivi risultano «fuori figura»). Per il CsI la dispensa dà solo «circa 4 Å»: il preset usa $4{,}00\\text{ Å}$ come valore indicativo; per il NaCl il preset usa $5{,}64\\text{ Å}$ (esempio §14; la tabella §10 riporta $5{,}63\\text{ Å}$).'
  } satisfies GuideContent
} as const

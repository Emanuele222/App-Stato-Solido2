/**
 * Formule vive della sezione «Laue ed Ewald» (dispensa «Struttura cristallina» §13,
 * r. 2098–2156, r. 2183–2309).
 * Termini colorati con \htmlData{q=<id>}{…} dalla tabella unica di ui/theme.ts:
 * - `k` per k, Δk e k′ (in scena k′ usa il tono derivato `kPrime`);
 * - `a` per G (in scena usa il tono derivato `reciprocal`) e il passo a;
 * - `lambda` per λ;
 * - `braggAngle` per θ e 2θ;
 * - `hkl` per la spaziatura d (in scena `dSpacing` / `hkl`).
 */

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

const K = q('k', '\\mathbf k')
const KP = q('k', "\\mathbf k'")
const DK = q('k', '\\Delta\\mathbf k')
const G = q('a', '\\mathbf G')
const GS = q('a', 'G')
const LAM = q('lambda', '\\lambda')
const LAM_MIN = q('lambda', '\\lambda_{\\min}')
const LAM_MAX = q('lambda', '\\lambda_{\\max}')
const TH = q('braggAngle', '\\theta')
const TWOTH = q('braggAngle', '2\\theta')
const D = q('hkl', 'd')
const A = q('a', 'a')

/** Condizione di Laue ed equivalente scalare (dispensa, §13). */
export const FORMULA_EWALD = `\\begin{gathered} ${DK} = ${KP} - ${K} = ${G} \\\\ 2${K}\\cdot${G} + ${GS}^2 = 0 \\\\ (\\text{con }-${G}:\\ 2${K}\\cdot${G} = ${GS}^2) \\end{gathered}`

export const DEFS_EWALD: readonly string[] = [
  `|${K}| = |${KP}| = \\dfrac{2\\pi}{${LAM}}`,
  `|${DK}| = 2k\\sin${TH},\\quad 2${D}\\sin${TH} = ${LAM}`,
  `|${G}| \\le \\dfrac{4\\pi}{${LAM}}\\ (${D} \\ge \\tfrac{${LAM}}{2})`
]

export const DEFS_LAUE: readonly string[] = [
  `${LAM} = -\\dfrac{4\\pi\\,(\\hat{\\mathbf k}\\cdot${G})}{${GS}^2}\\in[${LAM_MIN};\\,${LAM_MAX}]`,
  `|${DK}| = 2k\\sin${TH},\\quad 2${D}\\sin${TH} = ${LAM}`
]

/** Somma reticolare di una catena di N atomi (dispensa, §13). */
export const FORMULA_SUM = `\\begin{gathered} I(K) \\propto \\left|\\sum_{n=0}^{N-1} e^{-inKa}\\right|^2 \\\\ = \\frac{\\sin^2(NKa/2)}{\\sin^2(Ka/2)} \\end{gathered}`

export const DEFS_SUM: readonly string[] = [
  `G = \\dfrac{2\\pi}{a},\\quad Ka = 2\\pi\\,(K/G)`,
  `I_{\\max} = N^2,\\quad \\text{larghezza}\\propto\\dfrac{1}{N}`
]

export const TEX = {
  K,
  KP,
  DK,
  G,
  GS,
  LAM,
  LAM_MIN,
  LAM_MAX,
  TH,
  TWOTH,
  D,
  A,
  q
} as const

/**
 * Formule vive della sezione «Reticolo, base e reticoli di Bravais 2D».
 * Ogni termine colorato porta \htmlData{q=<id>}{…} della tabella unica ui/theme.ts:
 * qui una sola grandezza, `a` (vettori primitivi aᵢ, R, Ω₂). Il tipo di reticolo è testo.
 * Nessun apostrofo tipografico dentro il TeX (i primi sono ').
 */

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

const a1 = q('a', '\\mathbf{a}_1')
const a2 = q('a', '\\mathbf{a}_2')
const R = q('a', '\\mathbf{R}')
const Omega = q('a', '\\Omega_2')

/** eq. `bravais` (r. 267), in 2D. */
export const BRAVAIS_FORMULA = `${R} = n_1${a1} + n_2${a2},\\qquad n_1, n_2 \\in \\mathbb{Z}`

/** eq. `volume` (r. 364), in 2D. */
export const AREA_FORMULA = `${Omega} = |${a1}\\times${a2}| = |${a1}|\\,|${a2}|\\sin\\htmlData{q=phi}{\\varphi}`

/** Cambio di base (r. 304–310). */
export const PAIR_FORMULAS: readonly string[] = [
  `${q('a', "\\mathbf{a}'_i")} = \\textstyle\\sum_j M_{ij}\\,${q('a', '\\mathbf{a}_j')},\\qquad M_{ij}\\in\\mathbb{Z}`,
  `${q('a', "\\Omega_2'")} = |\\det M|\\;${Omega}`,
  `\\text{primitiva} \\iff \\det M = \\pm 1`
]

/** Restrizione cristallografica (r. 577–589). */
export const ROTATION_FORMULA = `2\\cos\\frac{2\\pi}{n}\\in\\mathbb{Z}\\;\\Longrightarrow\\; n = 1, 2, 3, 4, 6`

/** Vettore R di un punto (n₁, n₂) con i numeri. */
export function rFormula(n1: number, n2: number): string {
  const term = (n: number, v: string, first: boolean): string => {
    if (n === 0) return ''
    const sign = n < 0 ? '-' : first ? '' : '+'
    const mag = Math.abs(n) === 1 ? '' : String(Math.abs(n))
    return `${sign}${mag}${v}`
  }
  const t1 = term(n1, a1, true)
  const t2 = term(n2, a2, t1 === '')
  const body = t1 + t2 || '\\mathbf{0}'
  return `${R} = ${body}`
}

/** a′₁, a′₂ con i numeri di M. */
export function pairFormula(i: 1 | 2, m1: number, m2: number): string {
  const term = (n: number, v: string, first: boolean): string => {
    if (n === 0) return ''
    const sign = n < 0 ? '-' : first ? '' : '+'
    const mag = Math.abs(n) === 1 ? '' : String(Math.abs(n))
    return `${sign}${mag}${v}`
  }
  const t1 = term(m1, a1, true)
  const t2 = term(m2, a2, t1 === '')
  return `${q('a', `\\mathbf{a}'_${i}`)} = ${t1 + t2 || '\\mathbf{0}'}`
}

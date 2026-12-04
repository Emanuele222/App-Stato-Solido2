/**
 * Formule vive della sezione «Fattore di struttura e diffrattogramma di polvere»
 * (dispensa «Struttura cristallina» §14).
 * Tutte le virgole decimali dentro TeX usano `{,}` e l'esponente di S_G ha sempre
 * segno negativo come nella dispensa (e^{-i G·r_j}).
 */

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

export const TEX = {
  SG: q('SG', 'S_{\\mathbf{G}}'),
  I: q('SG', 'I'),
  fj: q('fj', 'f_j'),
  fA: q('fj', 'f_A'),
  fB: q('fj', 'f_B'),
  a: q('a', 'a'),
  lambda: q('lambda', '\\lambda'),
  theta: q('braggAngle', '\\theta'),
  twoTheta: q('braggAngle', '2\\theta'),
  N: q('hkl', 'N'),
  d: q('hkl', 'd_{hkl}'),
  hkl: q('hkl', '(hkl)')
} as const

export const texNum = (formatted: string): string => formatted.replace(/,/g, '{,}').replace(/−/g, '-')

/** Formula viva principale: fattore di struttura (dispensa §14). */
export const MAIN_FORMULA = `${TEX.SG} = \\sum_j ${TEX.fj}\\, e^{-i\\mathbf{G}\\cdot\\mathbf{r}_j}`

export const INTENSITY_DEF = `${TEX.I} \\propto |${TEX.SG}|^2`

export const CUBIC_DEFS: readonly string[] = [
  INTENSITY_DEF,
  `\\sin^2${TEX.theta} = \\dfrac{${TEX.lambda}^2}{4${TEX.a}^2}\\,${TEX.N}, \\quad ${TEX.N} = h^2+k^2+l^2`,
  `${TEX.twoTheta} = \\arccos\\!\\left(1 - \\dfrac{${TEX.lambda}^2\\,${TEX.N}}{2${TEX.a}^2}\\right)`
]

export const HCP_DEFS: readonly string[] = [
  INTENSITY_DEF,
  `\\dfrac{1}{${TEX.d}^2} = \\dfrac{4}{3}\\dfrac{h^2+hk+k^2}{${TEX.a}^2} + \\dfrac{l^2}{c^2}`,
  `\\sin${TEX.theta} = \\dfrac{${TEX.lambda}}{2\\,${TEX.d}}`
]

export const FORM_FACTOR_DEF =
  `${TEX.fj} = 4\\pi \\int_0^\\infty n_j(r)\\,r^2\\,\\dfrac{\\sin Gr}{Gr}\\,\\mathrm{d}r, \\quad ` +
  `G = \\dfrac{4\\pi\\sin${TEX.theta}}{${TEX.lambda}}`

export const HYDROGEN_FORM_FACTOR_DEF = `${q('fj', 'f_{\\text{H}}')}(G) = \\dfrac{16}{(4 + G^2 a_0^2)^2}`

export function selectedPeakFormulaTex(opts: {
  readonly hklTex: string
  readonly twoThetaStr: string
  readonly sin2Str: string
  readonly abs2FormulaTex: string
}): readonly string[] {
  return [
    `${q('hkl', opts.hklTex)}: \\; ${TEX.twoTheta} = ${texNum(opts.twoThetaStr)}^\\circ, \\; \\sin^2${TEX.theta} = ${texNum(opts.sin2Str)}`,
    opts.abs2FormulaTex
  ]
}

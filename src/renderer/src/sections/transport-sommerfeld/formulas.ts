/**
 * Formule vive della sezione «Trasporto di Sommerfeld»
 * (dispense Riva, cap. 3: eq. 3.5.2, 3.5.3, 3.5.5, 3.5.6).
 */
const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

const dk = q('k', '\\delta\\mathbf k')
const dkS = q('k', '\\delta k')
const kF = q('k', 'k_F')
const field = q('Efield', '\\boldsymbol{\\mathcal{E}}')
const tau = q('tau', '\\tau')
const n = q('n', 'n')
const sigma = q('sigma', '\\sigma')
const vF = q('v', 'v_F')
const T = q('T', 'T')
const ell = q('tau', '\\ell')
const j = q('sigma', 'j')

export const MAIN_FORMULA = `${dk} = -\\dfrac{e${field}${tau}}{\\hbar},\\qquad ${sigma} = \\dfrac{${n}e^2${tau}}{m}`

export const SECONDARY_FORMULAS: readonly string[] = [
  `f(\\mathbf k) = f_0(\\mathbf k - ${dk}),\\quad ${j} \\sim e\\,${n}\\,\\dfrac{${dkS}}{${kF}}\\,${vF}`,
  `${ell} = ${vF}${tau},\\quad \\kappa = \\tfrac13 ${vF}^2${tau}\\,c_{\\mathrm{el}} = \\dfrac{\\pi^2}{3}\\dfrac{${n}k_B^2${T}${tau}}{m}`,
  `L = \\dfrac{\\kappa}{${sigma}${T}} = \\dfrac{\\pi^2}{3}\\left(\\dfrac{k_B}{e}\\right)^2`
]

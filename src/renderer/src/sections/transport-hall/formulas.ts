/**
 * Formule vive della sezione «Effetto Hall» (dispense Riva, §3.2.4, eq. 3.2.7).
 */
const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

const B = q('B', 'B')
const n = q('n', 'n')
const j = q('sigma', 'j')
const I = q('sigma', 'I')
const tau = q('tau', '\\tau')
const field = q('Efield', '\\mathcal{E}')
const Ey = q('Efield', 'E_y')

export const MAIN_FORMULA = `R_H \\equiv \\dfrac{${Ey}}{${j}\\,${B}} = -\\dfrac{1}{${n}e},\\qquad V_H = \\dfrac{R_H\\,${I}\\,${B}}{t}`

export const SECONDARY_FORMULAS: readonly string[] = [
  `m\\left(\\dfrac{\\mathrm{d}\\mathbf v}{\\mathrm{d}t} + \\dfrac{\\mathbf v}{${tau}}\\right) = -e\\left(${field} + \\mathbf v \\times ${B}\\right)`,
  `${field} = \\dfrac{m}{${n}e^2${tau}}\\,${j} + \\dfrac{1}{${n}e}\\,${j}\\times ${B}`
]

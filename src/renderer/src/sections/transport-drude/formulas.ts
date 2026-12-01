/**
 * Formule vive della sezione «Drude: urti e legge di Ohm»
 * (dispense Riva, cap. 3: eq. 3.2.1, 3.2.2 e §3.2.1).
 * Gli id in \htmlData{q=…} esistono tutti in ui/theme.ts.
 */
const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

const tau = q('tau', '\\tau')
const field = q('Efield', '\\mathcal{E}')
const vd = q('v', 'v_d')
const sigma = q('sigma', '\\sigma')
const n = q('n', 'n')
const T = q('T', 'T')
const ell = q('tau', '\\ell')
const j = q('sigma', 'j')

export const MAIN_FORMULA = `${vd} = -\\dfrac{e\\,${tau}}{m}\\,${field},\\qquad ${j} = -${n}e\\,${vd} = \\underbrace{\\dfrac{${n}e^2${tau}}{m}}_{${sigma}}\\,${field}`

export const SECONDARY_FORMULAS: readonly string[] = [
  `\\dfrac{\\mathrm{d}\\langle p\\rangle}{\\mathrm{d}t} = -e${field} - \\dfrac{\\langle p\\rangle}{${tau}}`,
  `P_{\\text{nessun urto}}(t) = e^{-t/${tau}},\\quad \\langle t\\rangle = ${tau}`,
  `${ell} = v_{\\mathrm{th}}${tau},\\quad v_{\\mathrm{th}} = \\sqrt{3k_B${T}/m}`
]

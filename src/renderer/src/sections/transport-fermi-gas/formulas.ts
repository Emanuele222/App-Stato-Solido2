/**
 * Formule vive della sezione «Gas di Fermi e Fermi–Dirac»
 * (dispense Riva, cap. 3: eq. 3.3.5, 3.3.7, 3.4.1, 3.4.4, 3.4.6).
 */
const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

const mu = q('EF', '\\mu')
const EF = q('EF', 'E_F')
const kF = q('k', 'k_F')
const T = q('T', 'T')
const kT = `k_B${T}`
const n = q('n', 'n')
const g = q('CV', 'g(E)')
const C = q('CV', 'C_{\\mathrm{el}}')

export const MAIN_FORMULA = `f(E) = \\dfrac{1}{e^{(E - ${mu})/${kT}} + 1}`

export const SECONDARY_FORMULAS: readonly string[] = [
  `${EF} = \\dfrac{\\hbar^2 ${kF}^2}{2m},\\quad ${kF} = (3\\pi^2 ${n})^{1/3}`,
  `${g} = \\dfrac{V}{2\\pi^2}\\left(\\dfrac{2m}{\\hbar^2}\\right)^{3/2}\\!\\sqrt{E}`,
  `N = \\int_0^\\infty ${g}\\,f(E)\\,\\mathrm{d}E`,
  `${mu} \\simeq ${EF}\\left[1 - \\dfrac{\\pi^2}{12}\\left(\\dfrac{${kT}}{${EF}}\\right)^{2}\\right]`,
  `${C} = \\dfrac{\\pi^2}{2}N k_B\\dfrac{${T}}{T_F} = \\gamma ${T}`
]

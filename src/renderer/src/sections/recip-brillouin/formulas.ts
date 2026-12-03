/**
 * Formule vive della sezione «Zone di Brillouin» (dispensa §13, r. 2320–2389).
 * KaTeX accetta solo gli id di `QUANTITIES` in \htmlData{q=<id>}{…}:
 * - `k` per k e k′ (in scena k′ usa il tono `kPrime`);
 * - `a` per G, bᵢ, Ω₂, Ω (in scena G, bᵢ e le zone usano il tono `reciprocal`).
 */

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

const K = q('k', '\\mathbf k')
const KP = q('k', "\\mathbf k'")
const G = q('a', '\\mathbf G')
const GS = q('a', 'G')
const OMEGA2 = q('a', '\\Omega_2')
const OMEGA = q('a', '\\Omega')
const A = q('a', 'a')
const B = (i: string): string => q('a', `\\mathbf b_${i}`)

/** Condizione del piano di Bragg e vettore diffratto (r. 2323 e r. 2332). */
export const FORMULA_2D = `${K}\\cdot\\bigl(\\tfrac{1}{2}${G}\\bigr) = \\bigl(\\tfrac{1}{2}${GS}\\bigr)^2,\\quad ${KP} = ${K} - ${G}`

export const DEFS_2D: readonly string[] = [
  `A_{\\text{zona}\\,n} = \\dfrac{(2\\pi)^2}{${OMEGA2}}`,
  `\\text{quadrato: } A_n = \\left(\\dfrac{2\\pi}{${A}}\\right)^{\\!2}`
]

/** In 3D: condizione sui piani di Bragg e volume della 1ª zona (r. 2381–2389). */
export const FORMULA_3D = `${K}\\cdot\\bigl(\\tfrac{1}{2}${G}\\bigr) = \\bigl(\\tfrac{1}{2}${GS}\\bigr)^2`

export const DEFS_3D: readonly string[] = [
  `V_{\\text{1ª zona}} = \\dfrac{(2\\pi)^3}{${OMEGA}}`,
  `${G}_{hkl} = h${B('1')} + k${B('2')} + l${B('3')}`
]

export const TEX = { K, KP, G, GS, OMEGA2, OMEGA, A, B, q } as const

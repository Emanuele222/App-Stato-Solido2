/**
 * Formule vive della sezione «Il reticolo reciproco» (dispensa §13, r. 1816–2011).
 * Termini colorati con \htmlData{q=<id>}{…} dalla tabella unica di ui/theme.ts: aᵢ, bᵢ, G, Ω → `a`
 * (KaTeX accetta solo grandezze, non i toni: bᵢ e G sono disegnati con il tono `reciprocal`
 * in scena), indici h, k e distanza d → `hkl` (in scena d ha il tono `dSpacing`), n(r) → `n`.
 */

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

const A = (i: string): string => q('a', `\\mathbf a_${i}`)
const B = (i: string): string => q('a', `\\mathbf b_${i}`)
const ZHAT = '\\hat{\\mathbf z}'
const H = q('hkl', 'h')
const K = q('hkl', 'k')
const G = q('a', '\\mathbf G')
const D = q('hkl', 'd')
const OMEGA2 = q('a', '\\Omega_2')
const OMEGA = q('a', '\\Omega')

/** b₁ in 2D: la forma della dispensa con a₃ = ẑ (r. 1824–1828). */
export const FORMULA_2D = `${B('1')} = 2\\pi\\,\\frac{${A('2')}\\times${ZHAT}}{${A('1')}\\cdot(${A('2')}\\times${ZHAT})}`

export const DEFS_2D: readonly string[] = [
  `${A('i')}\\cdot${B('j')} = 2\\pi\\,\\delta_{ij}`,
  `${G}_{${H}${K}} = ${H}\\,${B('1')} + ${K}\\,${B('2')}`,
  `${D}_{${H}${K}} = \\dfrac{2\\pi}{|${G}_{${H}${K}}|}`,
  `${OMEGA2} = |${A('1')}\\times${A('2')}|,\\quad |${B('1')}\\times${B('2')}| = \\dfrac{(2\\pi)^2}{${OMEGA2}}`
]

/** Strumento densità: sviluppo di Fourier (eq. `fourier3d`, r. 1798) con atomi gaussiani. */
export const DENSITY_DEFS: readonly string[] = [
  `${q('n', 'n(\\mathbf r)')} = \\sum_{${G}} ${q('n', 'n_{\\mathbf G}')}\\,e^{i${G}\\cdot\\mathbf r}`,
  `${q('n', 'n_{\\mathbf G}')} = \\dfrac{e^{-G^2\\sigma^2/2}}{${OMEGA2}}`
]

/** b₁ in 3D (r. 1824–1828) e volume della cella reciproca (r. 1856). */
export const FORMULA_3D = `${B('1')} = 2\\pi\\,\\frac{${A('2')}\\times${A('3')}}{${A('1')}\\cdot(${A('2')}\\times${A('3')})}`

export const DEFS_3D: readonly string[] = [
  `${A('i')}\\cdot${B('j')} = 2\\pi\\,\\delta_{ij}`,
  `${B('1')}\\cdot(${B('2')}\\times${B('3')}) = \\dfrac{(2\\pi)^3}{${OMEGA}}`
]

export const TEX = { A, B, G, D, H, K, OMEGA2, OMEGA, q } as const

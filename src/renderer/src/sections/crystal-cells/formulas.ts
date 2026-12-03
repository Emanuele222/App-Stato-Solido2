/**
 * Formule vive della sezione «Celle: primitiva, convenzionale, Wigner–Seitz».
 * Ogni termine colorato porta \htmlData{q=<id>}{…} della tabella unica ui/theme.ts: qui una
 * sola grandezza, `a` (vettori aᵢ, lato a, Ω e area della forma). Nessun apostrofo tipografico.
 */

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

const a1 = q('a', '\\mathbf{a}_1')
const a2 = q('a', '\\mathbf{a}_2')
const a3 = q('a', '\\mathbf{a}_3')
const Omega2 = q('a', '\\Omega_2')
const Omega = q('a', '\\Omega')

/** eq. `volume` (r. 364), in 2D. */
export const AREA_FORMULA = `${Omega2} = |${a1}\\times${a2}|`

/** eq. `volume` (r. 364), in 3D. */
export const VOLUME_FORMULA = `${Omega} = |${a1}\\cdot(${a2}\\times${a3})|`

/** Cella convenzionale con m punti (r. 381–390); in 2D il «volume» è l'area A della forma. */
export const MULTIPLICITY_2D = `${q('a', 'A')} = m\\,${Omega2}`
export const MULTIPLICITY_3D = `V = m\\,${Omega}`

/** A = (rapporto) Ω₂ con i numeri della forma. */
export function areaRatioFormula(ratioTex: string): string {
  return `${q('a', 'A')} = ${ratioTex === '1' ? '' : ratioTex + '\\,'}${Omega2}`
}

/** Conteggio pesato dei punti nella forma (r. 443–457). */
export function countFormula(countTex: string): string {
  return `\\text{punti} = ${countTex}`
}

/** Conteggio nel cubo convenzionale: m = 8·⅛ + 6·½ = 4 (r. 458–459). */
export function cubeCountFormula(countTex: string): string {
  return `m = ${countTex}`
}

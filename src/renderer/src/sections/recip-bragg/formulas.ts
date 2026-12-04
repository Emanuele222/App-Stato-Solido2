/**
 * Formule vive della sezione «Raggi X e legge di Bragg» (dispensa §12).
 * Termini colorati con \htmlData{q=<id>}{…} dalla tabella unica di ui/theme.ts:
 * d → `hkl` (il tono `dSpacing` non è una grandezza di formula: vedi rapporto), θ → `braggAngle`,
 * λ → `lambda`, intensità e numero di piani → `SG`.
 */

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

export const D = q('hkl', 'd')
export const THETA = q('braggAngle', '\\theta')
export const LAMBDA = q('lambda', '\\lambda')

/** Legge di Bragg (r. 1649). */
export const BRAGG_FORMULA = `2${D}\\sin${THETA} = n${LAMBDA}`

/** Formule di contorno: ordini finiti (r. 1655), nome dei riflessi (r. 1734–1747), picchi (r. 1714–1720). */
export const BRAGG_DEFS: readonly string[] = [
  `n${LAMBDA} \\le 2${D}`,
  `${q('hkl', 'd_{nh\\,nk\\,nl}')} = ${q('hkl', 'd_{hkl}')}/n`,
  `${q('SG', 'I_{\\max}')} = ${q('SG', 'N_p^2')}\\, ${q('SG', 'I_{\\text{piano}}')}`
]

/** Tubo: inizio del continuo (r. 1470–1474) e Moseley (r. 1505). */
export const TUBE_FORMULAS: readonly string[] = [
  `${q('lambda', '\\lambda_{\\min}')} = \\dfrac{hc}{eV} \\simeq \\dfrac{12{,}4}{V[\\text{kV}]}\\ \\text{Å}`,
  `E_{K\\alpha} \\simeq 10{,}2\\ \\text{eV}\\cdot(Z-1)^2`
]

const texDecimal = (s: string): string => s.replace(/,/g, '{,}')

/** I due membri numerici sotto la formula; senza ordini possibili solo il confronto con 2d. */
export function membersTex(pathDiff: string, nLambda: string, n: number | null, twoD: string): readonly string[] {
  const p = texDecimal(pathDiff)
  const nl = texDecimal(nLambda)
  const td = texDecimal(twoD)
  if (n === null) return [`2${D}\\sin${THETA} = ${p}\\ \\text{Å}`, `${LAMBDA} = ${nl}\\ \\text{Å} > 2${D} = ${td}\\ \\text{Å}`]
  return [`2${D}\\sin${THETA} = ${p}\\ \\text{Å}`, `${n === 1 ? '' : n}${LAMBDA} = ${nl}\\ \\text{Å}\\quad (n = ${n})`]
}

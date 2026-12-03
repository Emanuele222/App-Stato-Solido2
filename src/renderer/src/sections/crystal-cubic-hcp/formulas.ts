/**
 * Formule vive della sezione «Reticoli cubici ed esagonale compatto» (dispensa §7–§9).
 * Termini colorati solo con i QuantityId di `ui/theme.ts`: `rAtom` per R e f, `a` per a, c, V, Ω.
 * Nessun apostrofo tipografico nel TeX.
 */
import type { StructureKind } from './manifest'

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

const f = q('rAtom', 'f')
const R = q('rAtom', 'R')
const Rcont = q('rAtom', 'R_{\\mathrm{cont}}')
const a = q('a', 'a')
const c = q('a', 'c')
const V = q('a', 'V')
const Omega = q('a', '\\Omega')

export const APF_FORMULA = `${f} = \\frac{N\\cdot\\frac{4}{3}\\pi ${R}^3}{${V}}`

export const CONTACT_FORMULAS: Record<StructureKind, string> = {
  sc: `2${Rcont} = ${a}`,
  bcc: `4${Rcont} = \\sqrt{3}\\,${a}`,
  fcc: `4${Rcont} = \\sqrt{2}\\,${a}`,
  hex: `2${Rcont} = \\min(${a},\\,${c})`,
  hcp: `2${Rcont} = \\min\\!\\left(${a},\\,\\sqrt{\\tfrac{${a}^2}{3}+\\tfrac{${c}^2}{4}}\\right)`
}

export const VOLUME_FORMULAS: Record<StructureKind, string> = {
  sc: `${Omega} = ${a}^3`,
  bcc: `${Omega} = \\frac{${a}^3}{2},\\qquad ${V} = 2${Omega}`,
  fcc: `${Omega} = \\frac{${a}^3}{4},\\qquad ${V} = 4${Omega}`,
  hex: `${Omega} = \\frac{\\sqrt{3}}{2}${a}^2${c},\\qquad ${q('a', 'V_{\\mathrm{es}}')} = 3${Omega}`,
  hcp: `${Omega} = \\frac{\\sqrt{3}}{2}${a}^2${c},\\qquad ${q('a', 'V_{\\mathrm{es}}')} = 3${Omega}`
}

export const STACK_CA_FORMULA = `\\frac{${c}}{${a}} = \\sqrt{\\frac{8}{3}} \\simeq 1{,}633`

export const STACK_FMAX_FORMULA = `${q('rAtom', 'f_{\\max}')} = \\frac{\\pi}{3\\sqrt{2}} \\simeq 0{,}74`

export const BRAVAIS14_VOLUME_FORMULA = `${Omega} = |${q('a', '\\mathbf{a}_1')}\\cdot(${q('a', '\\mathbf{a}_2')}\\times${q('a', '\\mathbf{a}_3')})|,\\qquad ${V} = m${Omega}`

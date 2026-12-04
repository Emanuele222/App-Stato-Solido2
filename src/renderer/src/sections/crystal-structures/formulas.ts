/**
 * Formule vive della sezione «Reticolo + base: le strutture» (dispensa §10, §3, r. 735–741).
 * Termini colorati solo con QuantityId (`a`, `rAtom`). Nessun apostrofo tipografico nel TeX;
 * virgole decimali scritte `{,}`.
 */
import type { StructureAnalysis } from './model'
import type { SymmetryTool, ViewId } from './store'

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`
const Rvec = q('a', '\\mathbf{R}')
const aTex = q('a', 'a')
const cTex = q('a', 'c')
const fTex = q('rAtom', 'f')
const rTex = q('rAtom', 'r')

function texSpeciesSub(sp: string): string {
  // Evita caratteri Unicode non ASCII in KaTeX (es. ottone/NH₄)
  const clean = sp.replace(/[^A-Za-z0-9]/g, '')
  return clean ? `\\mathrm{${clean}}` : '1'
}

export const LATTICE_R_FORMULA = `${Rvec} = n_1${q('a', '\\mathbf{a}_1')} + n_2${q('a', '\\mathbf{a}_2')} + n_3${q('a', '\\mathbf{a}_3')}`

export function mainStructureFormula(analysis: StructureAnalysis): string {
  const sp = analysis.basisSpecies
  const spA = texSpeciesSub(sp[0] ?? 'A')
  const spB = texSpeciesSub(sp[1] ?? 'B')
  switch (analysis.kind) {
    case 'sc':
    case 'fcc':
    case 'hex':
      return `\\mathbf{r} = ${Rvec} + 000`
    case 'nacl':
    case 'cscl':
      return `\\mathbf{r}_{${spA}} = ${Rvec},\\quad \\mathbf{r}_{${spB}} = ${Rvec} + \\tfrac{1}{2}\\tfrac{1}{2}\\tfrac{1}{2}`
    case 'bcc':
    case 'sc-half-fcc':
      return `\\mathbf{r}_1 = ${Rvec} + 000,\\quad \\mathbf{r}_2 = ${Rvec} + \\tfrac{1}{2}\\tfrac{1}{2}\\tfrac{1}{2}`
    case 'diamond':
    case 'sc-quarter':
      return analysis.input.sameSpecies
        ? `\\mathbf{r}_1 = ${Rvec} + 000,\\quad \\mathbf{r}_2 = ${Rvec} + \\tfrac{1}{4}\\tfrac{1}{4}\\tfrac{1}{4}`
        : `\\mathbf{r}_{${spA}} = ${Rvec} + 000,\\quad \\mathbf{r}_{${spB}} = ${Rvec} + \\tfrac{1}{4}\\tfrac{1}{4}\\tfrac{1}{4}`
    case 'zincblende':
      return `\\mathbf{r}_{${spA}} = ${Rvec} + 000,\\quad \\mathbf{r}_{${spB}} = ${Rvec} + \\tfrac{1}{4}\\tfrac{1}{4}\\tfrac{1}{4}`
    case 'hcp':
      return `\\mathbf{r}_1 = ${Rvec} + 000,\\quad \\mathbf{r}_2 = ${Rvec} + \\tfrac{2}{3}\\tfrac{1}{3}\\tfrac{1}{2}`
    case 'hcp-diff':
      return `\\mathbf{r}_{${spA}} = ${Rvec} + 000,\\quad \\mathbf{r}_{${spB}} = ${Rvec} + \\tfrac{2}{3}\\tfrac{1}{3}\\tfrac{1}{2}`
    case 'wurtzite': {
      const spN = texSpeciesSub(analysis.basisSpecies[2] ?? 'B')
      return `\\begin{aligned}\\mathbf{r}_{${spA}} &= ${Rvec} + \\{000,\\,\\tfrac{2}{3}\\tfrac{1}{3}\\tfrac{1}{2}\\}\\\\[2pt] \\mathbf{r}_{${spN}} &= ${Rvec} + \\{00u,\\,\\tfrac{2}{3}\\tfrac{1}{3}(\\tfrac{1}{2}+u)\\}\\end{aligned}`
    }
    case 'wurtzite-same':
      return `\\begin{aligned}\\mathbf{r} = ${Rvec} + \\{&000,\\,\\tfrac{2}{3}\\tfrac{1}{3}\\tfrac{1}{2},\\\\[2pt] &00u,\\,\\tfrac{2}{3}\\tfrac{1}{3}(\\tfrac{1}{2}+u)\\}\\end{aligned}`
  }
}

export function countingFormulaTex(analysis: StructureAnalysis): string {
  const c = analysis.counting
  const terms: string[] = []
  if (c.vertex > 0) terms.push(`${c.vertex}\\cdot\\tfrac{1}{8}`)
  if (c.face > 0) terms.push(`${c.face}\\cdot\\tfrac{1}{2}`)
  if (c.edge > 0) terms.push(`${c.edge}\\cdot\\tfrac{1}{4}`)
  if (c.interior > 0) terms.push(`${c.interior}`)
  const sumPart = `${terms.join(' + ')} = ${c.total}`
  if (c.bySpecies.length === 2) {
    return `${sumPart}\\;{(${c.bySpecies[0].total} + ${c.bySpecies[1].total})},\\;\\text{primitiva: }${c.primitiveTotal}`
  }
  return `${sumPart}\\;\\text{${c.total === 1 ? 'atomo' : 'atomi'}}\\;{(\\text{primitiva: }${c.primitiveTotal})}`
}

export function secondaryFormulaTex(analysis: StructureAnalysis, view: ViewId, symmetryTool: SymmetryTool): string {
  if (view === 'symmetry') {
    if (symmetryTool === 'bravais') {
      return `\\mathbf{r}' = \\mathbf{r} + \\mathbf{T}`
    }
    return `\\mathbf{r}' = 2${q('a', '\\mathbf{P}')} - \\mathbf{r}`
  }

  if (analysis.kind === 'wurtzite' || analysis.kind === 'wurtzite-same') {
    return `d_{\\parallel} = u\\,${cTex},\\qquad d_{\\mathrm{obl}} = \\sqrt{\\frac{${aTex}^2}{3} + ${cTex}^2\\!\\left(\\tfrac{1}{2}-u\\right)^2}`
  }

  if (analysis.kind === 'diamond') {
    return `${fTex} = \\frac{\\pi\\sqrt{3}}{16} \\simeq 0{,}34\\qquad \\left(2${rTex} = \\frac{\\sqrt{3}}{4}\\,${aTex}\\right)`
  }

  if (analysis.ionicComparison?.presetId === 'nacl') {
    return `r(\\mathrm{Na}^+)+r(\\mathrm{Cl}^-) \\simeq 1{,}02+1{,}81 = 2{,}83\\;\\text{\\AA}\\;\\leftrightarrow\\;\\frac{${aTex}}{2} = 2{,}82\\;\\text{\\AA}`
  }

  if (analysis.ionicComparison?.presetId === 'cscl') {
    return `r(\\mathrm{Cs}^+)+r(\\mathrm{Cl}^-) \\simeq 1{,}74+1{,}81 = 3{,}55\\;\\text{\\AA}\\;\\leftrightarrow\\;\\frac{\\sqrt{3}\\,${aTex}}{2} = 3{,}56\\;\\text{\\AA}`
  }

  switch (analysis.kind) {
    case 'nacl':
    case 'sc-half-fcc':
    case 'sc':
      return `d_1 = \\frac{${aTex}}{2}` + (analysis.kind === 'sc' ? `\\;\\to\\; d_1 = ${aTex}` : '')
    case 'cscl':
    case 'bcc':
      return `d_1 = \\frac{\\sqrt{3}}{2}\\,${aTex}`
    case 'zincblende':
    case 'sc-quarter':
      return `d_1 = \\frac{\\sqrt{3}}{4}\\,${aTex}`
    case 'fcc':
      return `d_1 = \\frac{${aTex}}{\\sqrt{2}}`
    case 'hex':
      return `d_1 = ${aTex}`
    case 'hcp':
    case 'hcp-diff':
      return `d_1 = ${aTex}\\;\\left(\\tfrac{c}{a} = \\sqrt{\\tfrac{8}{3}} \\simeq 1{,}633\\right)`
  }
}

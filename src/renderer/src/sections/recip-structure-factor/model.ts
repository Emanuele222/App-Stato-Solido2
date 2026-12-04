/**
 * Modello puro (TypeScript senza React/DOM) per «Fattore di struttura e diffrattogramma di polvere»
 * (dispensa «Struttura cristallina» §14).
 * Tutta la fisica di base proviene da `physics/diffraction.ts` e `physics/structures.ts`;
 * qui stanno costruzione degli stati di sezione, indicizzazione per la vista, fasori simbolici,
 * profilo del fattore di forma e algoritmo anti-collisione delle etichette.
 */
import {
  ALUMINUM_FORM_FACTOR,
  aluminumFormFactor,
  gFromSinThetaOverLambda,
  hydrogenFormFactor,
  isLatticeExtinction,
  latticeConstantFromPeak,
  powderPattern,
  reflectionStatus,
  structureFactorOf,
  type FormFactorSpec,
  type PowderPeak,
  type PowderStatus,
  type ReflectionStatus,
  type StructureFactor
} from '../../physics/diffraction'
import { dSpacing3D, type Vec2, type Vec3 } from '../../physics/lattice'
import { buildStructure, type CrystalStructure } from '../../physics/structures'
import { boxesOverlap, type RectBox } from '../../viz/canvas'
import type { PlotFrame } from '../../viz/plot'
import {
  LAMBDA_OPTIONS,
  NUMERICS,
  SECTION_PRESETS,
  STRUCTURE_OPTIONS,
  type LambdaPresetId,
  type PresetId,
  type StructureKind
} from './manifest'

const DEG = Math.PI / 180
const RAD_TO_DEG = 180 / Math.PI

// ─── Formattazione indici ────────────────────────────────────────────────────

export function formatHklDigits(hkl: Vec3): string {
  const parts = hkl.map((v) => (v < 0 ? `${-v}̄` : String(v)))
  return hkl.some((v) => Math.abs(v) >= 10) ? parts.join(' ') : parts.join('')
}

export function formatHklParen(hkl: Vec3): string {
  return `(${formatHklDigits(hkl)})`
}

export function formatFamiliesSlash(families: readonly { readonly hkl: Vec3 }[]): string {
  return families.map((f) => formatHklDigits(f.hkl)).join('/')
}

export function formatFamiliesTex(families: readonly { readonly hkl: Vec3 }[]): string {
  const inner = families.map((f) => formatHklDigits(f.hkl)).join('/')
  return `(${inner})`
}

export function familyKey(hkl: Vec3): string {
  return `${hkl[0]},${hkl[1]},${hkl[2]}`
}

export function peakId(line: 'Ka1' | 'Kb', hkl: Vec3): string {
  return `${line}:${familyKey(hkl)}`
}

// ─── Struttura e fattori di forma attivi ─────────────────────────────────────

export interface FormFactorResolution {
  readonly spec?: FormFactorSpec
  readonly usesFigureAl: boolean
  readonly constantFallbackForNonAl: boolean
  /** Valori effettivi f_A e f_B (per i binari; null per i monoatomici). */
  readonly fPair: readonly [number, number] | null
  readonly speciesLabels: readonly string[]
  readonly effectiveRatio: number | null
}

export function buildActiveStructure(
  kind: StructureKind,
  a: number,
  c: number,
  presetId: PresetId | null
): CrystalStructure {
  const preset = presetId ? SECTION_PRESETS.find((p) => p.id === presetId) : undefined
  const species = preset && preset.structure === kind ? preset.species : undefined
  if (kind === 'hcp') {
    return buildStructure('hcp', a, { c, species })
  }
  return buildStructure(kind, a, species ? { species } : {})
}

export function resolveFormFactors(
  structure: CrystalStructure,
  presetId: PresetId | null,
  fRatio: number,
  useFormFactor: boolean
): FormFactorResolution {
  const preset = presetId ? SECTION_PRESETS.find((p) => p.id === presetId) : undefined
  const isAl = preset?.id === 'al' && structure.id === 'fcc'

  if (isAl && useFormFactor) {
    return {
      spec: { Al: aluminumFormFactor },
      usesFigureAl: true,
      constantFallbackForNonAl: false,
      fPair: null,
      speciesLabels: structure.species,
      effectiveRatio: null
    }
  }

  const isBinary = structure.species.length === 2
  if (isBinary) {
    const [spA, spB] = structure.species
    if (preset?.zPair && preset.structure === structure.id) {
      const [zA, zB] = preset.zPair
      return {
        spec: { [spA]: zA, [spB]: zB },
        usesFigureAl: false,
        constantFallbackForNonAl: useFormFactor,
        fPair: [zA, zB],
        speciesLabels: structure.species,
        effectiveRatio: Math.min(zA, zB) / Math.max(zA, zB)
      }
    }
    return {
      spec: { [spA]: 1, [spB]: fRatio },
      usesFigureAl: false,
      constantFallbackForNonAl: useFormFactor,
      fPair: [1, fRatio],
      speciesLabels: structure.species,
      effectiveRatio: fRatio
    }
  }

  return {
    spec: undefined,
    usesFigureAl: false,
    constantFallbackForNonAl: useFormFactor,
    fPair: null,
    speciesLabels: structure.species,
    effectiveRatio: null
  }
}

// ─── Modello del diffrattogramma di polvere (Vista 1) ────────────────────────

export interface SectionPeak {
  readonly id: string
  readonly fKey: string
  readonly hkl: Vec3
  readonly label: string
  readonly hklParen: string
  readonly line: 'Ka1' | 'Kb'
  readonly twoThetaDeg: number
  readonly thetaDeg: number
  readonly d: number
  readonly sinTheta: number
  readonly sin2Theta: number
  readonly n: number | null
  readonly multiplicity: number
  readonly abs2: number
  readonly intensity: number
  readonly status: PowderStatus
  readonly isZeroedWeak: boolean
  readonly outOfFigure: boolean
  readonly lambda: number
  readonly families: PowderPeak['families']
}

export interface IndexingRow {
  readonly id: string
  readonly fKey: string
  readonly hklLabel: string
  readonly hkl: Vec3
  readonly twoThetaDeg: number
  readonly sin2Theta: number
  readonly ratio: number
  readonly n: number | null
  readonly d: number
  readonly aExtracted: number | null
  readonly status: PowderStatus
  readonly outOfFigure: boolean
  readonly intensity: number
  readonly abs2: number
  readonly multiplicity: number
}

export interface PowderModel {
  readonly structure: CrystalStructure
  readonly lambda: number
  readonly kbLambda: number | null
  readonly ff: FormFactorResolution
  readonly peaks: readonly SectionPeak[]
  readonly kaPeaks: readonly SectionPeak[]
  readonly maxIntensity: number
  readonly outOfFigureBoundaryDeg: number | null
  readonly hasOutOfFigurePeaks: boolean
  readonly indexingRows: readonly IndexingRow[]
  readonly indexingMultiplier: number | null
  readonly indexingScaledSeq: readonly number[]
  readonly extractedAMean: number | null
  readonly extinctLabels: readonly string[]
  readonly vanishedWeakCount: number
}

function toSectionPeak(p: PowderPeak, line: 'Ka1' | 'Kb', scale = 1): SectionPeak {
  const baseLabel = formatFamiliesSlash(p.families)
  const label = line === 'Kb' ? `${baseLabel}β` : baseLabel
  const intensity = p.intensity * scale
  const outOfFigure = p.outOfFigure === true
  const isZeroedWeak = p.status === 'weak' && !outOfFigure && intensity <= 1e-12
  return {
    id: peakId(line, p.hkl),
    fKey: familyKey(p.hkl),
    hkl: p.hkl,
    label,
    hklParen: `(${baseLabel})`,
    line,
    twoThetaDeg: p.twoTheta * RAD_TO_DEG,
    thetaDeg: p.theta * RAD_TO_DEG,
    d: p.d,
    sinTheta: p.sinTheta,
    sin2Theta: p.sin2Theta,
    n: p.n ?? null,
    multiplicity: p.multiplicity,
    abs2: p.abs2,
    intensity,
    status: p.status,
    isZeroedWeak,
    outOfFigure,
    lambda: p.lambda,
    families: p.families
  }
}

export function computePowderModel(opts: {
  readonly structureKind: StructureKind
  readonly a: number
  readonly c: number
  readonly presetId: PresetId | null
  readonly fRatio: number
  readonly lambdaId: LambdaPresetId
  readonly showKbeta: boolean
  readonly showExtinct: boolean
  readonly useFormFactor: boolean
}): PowderModel {
  const structure = buildActiveStructure(opts.structureKind, opts.a, opts.c, opts.presetId)
  const lamOpt = LAMBDA_OPTIONS.find((l) => l.id === opts.lambdaId) ?? LAMBDA_OPTIONS[0]
  const ff = resolveFormFactors(structure, opts.presetId, opts.fRatio, opts.useFormFactor)

  const include = opts.showExtinct ? 'withExtinct' : 'observed'
  const rawKa = powderPattern(structure, {
    lambda: lamOpt.lambda,
    formFactors: ff.spec,
    include,
    outOfFigure: 'mark'
  })
  const kaPeaks = rawKa.map((p) => toSectionPeak(p, 'Ka1', 1))

  const kbPeaks: SectionPeak[] =
    opts.showKbeta && lamOpt.kbLambda !== null
      ? powderPattern(structure, {
          lambda: lamOpt.kbLambda,
          formFactors: ff.spec,
          include: 'observed',
          outOfFigure: 'mark'
        }).map((p) => toSectionPeak(p, 'Kb', NUMERICS.kbetaWeight))
      : []

  const peaks = [...kaPeaks, ...kbPeaks].sort((x, y) => x.twoThetaDeg - y.twoThetaDeg)
  let maxIntensity = 0
  for (const p of peaks) {
    if (p.status !== 'extinct' && Number.isFinite(p.intensity) && p.intensity > maxIntensity) {
      maxIntensity = p.intensity
    }
  }
  if (!(maxIntensity > 0)) maxIntensity = 1

  const outOfFigureBoundaryDeg =
    ff.usesFigureAl && NUMERICS.alFormFactorSMax * lamOpt.lambda <= 1
      ? 2 * Math.asin(NUMERICS.alFormFactorSMax * lamOpt.lambda) * RAD_TO_DEG
      : null

  const hasOutOfFigurePeaks = kaPeaks.some((p) => p.outOfFigure)

  // Righe della tabella di indicizzazione: picchi principali fisicamente presenti (I > 0 oppure fuori figura per Al+Mo)
  const observedKa = kaPeaks.filter((p) => p.status !== 'extinct' && (!p.isZeroedWeak || p.outOfFigure))
  const firstSin2 = observedKa[0]?.sin2Theta ?? 0
  const isCubic = structure.system === 'cubic'
  const indexingRows: IndexingRow[] = observedKa.map((p) => ({
    id: p.id,
    fKey: p.fKey,
    hklLabel: p.hklParen,
    hkl: p.hkl,
    twoThetaDeg: p.twoThetaDeg,
    sin2Theta: p.sin2Theta,
    ratio: firstSin2 > 0 ? p.sin2Theta / firstSin2 : 1,
    n: p.n,
    d: p.d,
    aExtracted: isCubic && p.n !== null ? latticeConstantFromPeak(lamOpt.lambda, p.n, p.thetaDeg * DEG) : null,
    status: p.status,
    outOfFigure: p.outOfFigure,
    intensity: p.intensity,
    abs2: p.abs2,
    multiplicity: p.multiplicity
  }))

  let indexingMultiplier: number | null = null
  let indexingScaledSeq: number[] = []
  if (isCubic && indexingRows.length >= 2) {
    for (const mult of [1, 2, 3, 4]) {
      const scaled = indexingRows.slice(0, 8).map((r) => r.ratio * mult)
      if (scaled.every((v) => Math.abs(v - Math.round(v)) < 0.04)) {
        indexingMultiplier = mult
        indexingScaledSeq = scaled.map((v) => Math.round(v))
        break
      }
    }
  }

  const aList = indexingRows.map((r) => r.aExtracted).filter((v): v is number => v !== null && Number.isFinite(v))
  const extractedAMean = aList.length > 0 ? aList.reduce((acc, v) => acc + v, 0) / aList.length : null

  const extinctLabels = kaPeaks.filter((p) => p.status === 'extinct').map((p) => `${p.hklParen} ${p.twoThetaDeg.toFixed(2).replace('.', ',')}°`)
  const vanishedWeakCount = kaPeaks.filter((p) => p.isZeroedWeak).length

  return {
    structure,
    lambda: lamOpt.lambda,
    kbLambda: lamOpt.kbLambda,
    ff,
    peaks,
    kaPeaks,
    maxIntensity,
    outOfFigureBoundaryDeg,
    hasOutOfFigurePeaks,
    indexingRows,
    indexingMultiplier,
    indexingScaledSeq,
    extractedAMean,
    extinctLabels,
    vanishedWeakCount
  }
}

// ─── Layout anti-collisione delle etichette verticali dei bastoncini ─────────

export interface StickDrawInput {
  readonly id: string
  readonly px: number
  readonly pyTop: number
  readonly label: string
  readonly kind: 'observed' | 'weak' | 'extinct' | 'kbeta' | 'outOfFigure'
  readonly intensity: number
  readonly twoThetaDeg: number
  readonly selected: boolean
  readonly hovered: boolean
}

export interface PlacedStickLabel {
  readonly id: string
  readonly label: string
  readonly kind: StickDrawInput['kind']
  /** Centro orizzontale del testo ruotato e base inferiore (y verso il basso). */
  readonly anchorX: number
  readonly anchorY: number
  readonly box: RectBox
  readonly leaderFrom?: Vec2
  readonly leaderTo?: Vec2
  readonly skipped: boolean
}

function labelPriority(s: StickDrawInput): number {
  if (s.hovered) return 0
  if (s.selected) return 1
  if (s.kind === 'observed') return 2
  if (s.kind === 'weak') return 3
  if (s.kind === 'outOfFigure') return 4
  if (s.kind === 'extinct') return 5
  return 6
}

/**
 * Posiziona etichette ruotate di 90° sui bastoncini senza mai sovrapporle né farle
 * uscire dal riquadro del grafico (`frame`), evitando anche i bastoncini più alti.
 */
export function layoutStickLabels(
  frame: PlotFrame,
  sticks: readonly StickDrawInput[],
  measureWidth: (text: string) => number,
  reservedBoxes: readonly RectBox[] = [],
  labelSize = 10
): PlacedStickLabel[] {
  const occupied: RectBox[] = [...reservedBoxes]
  const ordered = [...sticks].sort(
    (a, b) =>
      labelPriority(a) - labelPriority(b) ||
      b.intensity - a.intensity ||
      a.twoThetaDeg - b.twoThetaDeg
  )

  const out: PlacedStickLabel[] = []
  const thickness = labelSize * 1.15
  const halfW = thickness / 2
  const dxOffsets = [0, -7, 7, -14, 14, -21, 21]

  for (const s of ordered) {
    const textW = measureWidth(s.label)
    const boxH = textW + 2
    const baseGap = s.kind === 'extinct' ? 12 : 5
    const startY = Math.min(frame.y1 - 6, s.pyTop - baseGap)

    let chosen: { ax: number; ay: number; box: RectBox; score: number } | null = null

    // Livelli verticali verso l'alto dal bastoncino
    const yLevels: number[] = []
    for (let dy = 0; startY - dy - boxH >= frame.y0 + 2; dy += 12) {
      yLevels.push(startY - dy)
    }
    // Se il bastoncino è molto alto e ha poco spazio sopra, prova anche appena sotto la punta a lato
    if (yLevels.length === 0) {
      for (let ay = Math.min(frame.y1 - 6, frame.y0 + boxH + 4); ay <= frame.y1 - 6; ay += 14) {
        yLevels.push(ay)
      }
    }

    for (const dx of dxOffsets) {
      const ax = s.px + dx
      if (ax - halfW < frame.x0 + 2 || ax + halfW > frame.x1 - 2) continue
      for (const ay of yLevels) {
        const box: RectBox = {
          x0: ax - halfW,
          y0: ay - boxH,
          x1: ax + halfW,
          y1: ay
        }
        if (box.y0 < frame.y0 + 2 || box.y1 > frame.y1 - 4) continue
        if (occupied.some((occ) => boxesOverlap(box, occ, 2))) continue
        // Evita che l'etichetta passi sopra un altro bastoncino più alto
        const hitsStick = sticks.some(
          (other) =>
            other.id !== s.id &&
            other.px >= box.x0 - 1 &&
            other.px <= box.x1 + 1 &&
            other.pyTop < box.y1 - 2
        )
        if (hitsStick) continue

        const distY = Math.abs(ay - startY)
        const score = Math.abs(dx) * 2.5 + distY * 0.4 + (ay > s.pyTop ? 35 : 0)
        if (!chosen || score < chosen.score) {
          chosen = { ax, ay, box, score }
        }
        if (score === 0) break
      }
      if (chosen && chosen.score === 0) break
    }

    if (!chosen) {
      out.push({
        id: s.id,
        label: s.label,
        kind: s.kind,
        anchorX: s.px,
        anchorY: startY,
        box: { x0: s.px - halfW, y0: startY - boxH, x1: s.px + halfW, y1: startY },
        skipped: true
      })
      continue
    }

    occupied.push(chosen.box)
    const needsLeader = Math.hypot(chosen.ax - s.px, chosen.ay - startY) > 7
    out.push({
      id: s.id,
      label: s.label,
      kind: s.kind,
      anchorX: chosen.ax,
      anchorY: chosen.ay,
      box: chosen.box,
      leaderFrom: needsLeader ? [s.px, s.pyTop - (s.kind === 'extinct' ? 9 : 2)] : undefined,
      leaderTo: needsLeader ? [chosen.ax, chosen.ay + 1] : undefined,
      skipped: false
    })
  }

  return out
}

// ─── Modello dei fasori (Vista 2) ────────────────────────────────────────────

export interface Vista2PeakChoice {
  readonly fKey: string
  readonly hkl: Vec3
  readonly label: string
  readonly twoThetaDeg: number | null
  readonly status: ReflectionStatus
  readonly isLatticeExtinction: boolean
  readonly outOfFigure: boolean
}

export interface PhasorSiteRow {
  readonly index: number
  readonly species: string
  readonly frac: Vec3
  readonly f: number
  readonly dotOverPi: number
  readonly phasor: Vec2
  readonly start: Vec2
  readonly end: Vec2
}

export interface StructureCaseSummary {
  readonly title: string
  readonly rows: readonly {
    readonly id: string
    readonly condition: string
    readonly sExpr: string
    readonly abs2Expr: string
    readonly note?: string
    readonly active: boolean
  }[]
}

export interface PhasorModel {
  readonly structure: CrystalStructure
  readonly hkl: Vec3
  readonly hklLabel: string
  readonly status: ReflectionStatus
  readonly isLatticeExtinction: boolean
  readonly outOfFigureNote: boolean
  readonly sf: StructureFactor
  readonly sumF: number
  readonly sites: readonly PhasorSiteRow[]
  readonly symbolicS: string
  readonly symbolicAbs2: string
  readonly abs2Tex: string
  readonly bccPlanesMode: '100' | '200' | null
  readonly caseSummary: StructureCaseSummary
}

export function buildVista2PeakList(
  structure: CrystalStructure,
  lambda: number,
  formFactors: FormFactorSpec | undefined
): Vista2PeakChoice[] {
  const base = powderPattern(structure, { lambda, formFactors, include: 'withExtinct', outOfFigure: 'mark' })
  const list: Vista2PeakChoice[] = base.map((p) => ({
    fKey: familyKey(p.hkl),
    hkl: p.hkl,
    label: formatFamiliesSlash(p.families),
    twoThetaDeg: p.twoTheta * RAD_TO_DEG,
    status: p.status === 'observed' ? 'allowed' : p.status,
    isLatticeExtinction: false,
    outOfFigure: p.outOfFigure === true
  }))

  // Inserisce i riflessi esemplari estinti dalla centratura (es. BCC (100), FCC (100)/(110))
  const extras: Vec3[] =
    structure.id === 'bcc'
      ? [
          [1, 0, 0],
          [1, 1, 1]
        ]
      : structure.id === 'fcc' || structure.id === 'diamond' || structure.id === 'nacl' || structure.id === 'zincblende'
        ? [
            [1, 0, 0],
            [1, 1, 0]
          ]
        : []

  for (const hkl of extras) {
    const key = familyKey(hkl)
    if (list.some((x) => x.fKey === key)) continue
    const d = dSpacing3D(structure.cell, hkl)
    const sinTheta = lambda / (2 * d)
    const twoThetaDeg = sinTheta <= 1 ? 2 * Math.asin(sinTheta) * RAD_TO_DEG : null
    list.push({
      fKey: key,
      hkl,
      label: formatHklDigits(hkl),
      twoThetaDeg,
      status: reflectionStatus(structure, hkl),
      isLatticeExtinction: isLatticeExtinction(structure, hkl),
      outOfFigure: false
    })
  }

  return list.sort((a, b) => (a.twoThetaDeg ?? 999) - (b.twoThetaDeg ?? 999))
}

function diamondCase(hkl: Vec3): { id: string; sExpr: string; abs2Expr: string; abs2Tex: string } {
  const [h, k, l] = hkl
  const allOdd = Math.abs(h % 2) === 1 && Math.abs(k % 2) === 1 && Math.abs(l % 2) === 1
  const allEven = h % 2 === 0 && k % 2 === 0 && l % 2 === 0
  if (!allOdd && !allEven) return { id: 'mixed', sExpr: '$0$', abs2Expr: '$0$', abs2Tex: '|S_{\\mathbf{G}}|^2 = 0' }
  const sum = Math.abs(h + k + l)
  if (allOdd) {
    const sign = (((h + k + l) % 4) + 4) % 4 === 1 ? '-' : '+'
    return {
      id: 'odd',
      sExpr: `$4f(1 ${sign} i)$`,
      abs2Expr: '$32f^2$',
      abs2Tex: '|S_{\\mathbf{G}}|^2 = 32\\,f^2'
    }
  }
  if (sum % 4 === 0) {
    return { id: '4m', sExpr: '$8f$', abs2Expr: '$64f^2$', abs2Tex: '|S_{\\mathbf{G}}|^2 = 64\\,f^2' }
  }
  return { id: '4m2', sExpr: '$0$', abs2Expr: '$0$', abs2Tex: '|S_{\\mathbf{G}}|^2 = 0' }
}

function buildCaseSummary(
  structure: CrystalStructure,
  hkl: Vec3,
  _fPair: readonly [number, number] | null
): { summary: StructureCaseSummary; symbolicS: string; symbolicAbs2: string; abs2Tex: string; bccPlanesMode: '100' | '200' | null } {
  const [h, k, l] = hkl
  const sum = h + k + l
  const allEven = h % 2 === 0 && k % 2 === 0 && l % 2 === 0
  const allOdd = Math.abs(h % 2) === 1 && Math.abs(k % 2) === 1 && Math.abs(l % 2) === 1
  const unmixed = allEven || allOdd

  switch (structure.id) {
    case 'bcc': {
      const even = Math.abs(sum % 2) === 0
      return {
        bccPlanesMode: even ? '200' : '100',
        symbolicS: even ? '$2f$' : '$0$',
        symbolicAbs2: even ? '$4f^2$' : '$0$',
        abs2Tex: even ? '|S_{\\mathbf{G}}|^2 = 4\\,f^2' : '|S_{\\mathbf{G}}|^2 = 0',
        summary: {
          title: 'Regole del BCC',
          rows: [
            { id: 'even', condition: '$h + k + l$ pari (es. 110, 200)', sExpr: '$2f$', abs2Expr: '$4f^2$', note: 'tutti i piani in fase', active: even },
            { id: 'odd', condition: '$h + k + l$ dispari (es. 100, 111)', sExpr: '$0$', abs2Expr: '$0$', note: 'atomo centrale sfasato di $\\pi$ ($\\lambda/2$)', active: !even }
          ]
        }
      }
    }
    case 'fcc':
      return {
        bccPlanesMode: null,
        symbolicS: unmixed ? '$4f$' : '$0$',
        symbolicAbs2: unmixed ? '$16f^2$' : '$0$',
        abs2Tex: unmixed ? '|S_{\\mathbf{G}}|^2 = 16\\,f^2' : '|S_{\\mathbf{G}}|^2 = 0',
        summary: {
          title: 'Regole del FCC',
          rows: [
            { id: 'unmixed', condition: '$h, k, l$ tutti pari o tutti dispari', sExpr: '$4f$', abs2Expr: '$16f^2$', active: unmixed },
            { id: 'mixed', condition: 'indici misti (es. 100, 110)', sExpr: '$0$', abs2Expr: '$0$', active: !unmixed }
          ]
        }
      }
    case 'diamond': {
      const dc = diamondCase(hkl)
      return {
        bccPlanesMode: null,
        symbolicS: dc.sExpr,
        symbolicAbs2: dc.abs2Expr,
        abs2Tex: dc.abs2Tex,
        summary: {
          title: 'Casi del diamante (due FCC spostati di ¼¼¼)',
          rows: [
            { id: '4m', condition: 'tutti pari, $h + k + l = 4m$ (es. 220, 400)', sExpr: '$8f$', abs2Expr: '$64f^2$', note: 'i due FCC in fase', active: dc.id === '4m' },
            { id: 'odd', condition: 'tutti dispari (es. 111, 311)', sExpr: '$4f(1 \\pm i)$', abs2Expr: '$32f^2$', note: 'sfasati di $\\pm\\pi/2$', active: dc.id === 'odd' },
            { id: '4m2', condition: 'tutti pari, $h + k + l = 4m + 2$ (es. 200, 222)', sExpr: '$0$', abs2Expr: '$0$', note: 'permesso dal FCC, cancellato dalla base', active: dc.id === '4m2' },
            { id: 'mixed', condition: 'indici misti', sExpr: '$0$', abs2Expr: '$0$', note: 'estinzione del reticolo FCC', active: dc.id === 'mixed' }
          ]
        }
      }
    }
    case 'nacl': {
      const activeId = !unmixed ? 'mixed' : allEven ? 'even' : 'odd'
      const sMap = {
        even: '$4(f_A + f_B)$',
        odd: '$4(f_A - f_B)$',
        mixed: '$0$'
      }
      const a2Map = {
        even: '$16(f_A + f_B)^2$',
        odd: '$16(f_A - f_B)^2$',
        mixed: '$0$'
      }
      return {
        bccPlanesMode: null,
        symbolicS: sMap[activeId],
        symbolicAbs2: a2Map[activeId],
        abs2Tex:
          activeId === 'even'
            ? '|S_{\\mathbf{G}}|^2 = 16(f_A + f_B)^2'
            : activeId === 'odd'
              ? '|S_{\\mathbf{G}}|^2 = 16(f_A - f_B)^2'
              : '|S_{\\mathbf{G}}|^2 = 0',
        summary: {
          title: 'Regole tipo NaCl (FCC + base 000, ½½½)',
          rows: [
            { id: 'even', condition: 'h, k, l tutti pari (es. 200, 220)', sExpr: '$4(f_A + f_B)$', abs2Expr: '$16(f_A + f_B)^2$', active: activeId === 'even' },
            {
              id: 'odd',
              condition: 'h, k, l tutti dispari (es. 111, 311)',
              sExpr: '$4(f_A - f_B)$',
              abs2Expr: '$16(f_A - f_B)^2$',
              note: '$\\propto (f_A - f_B)^2$: si annulla solo se $f_A = f_B$',
              active: activeId === 'odd'
            },
            { id: 'mixed', condition: 'indici misti (es. 110)', sExpr: '$0$', abs2Expr: '$0$', note: 'estinzione del reticolo FCC', active: activeId === 'mixed' }
          ]
        }
      }
    }
    case 'cscl': {
      const even = Math.abs(sum % 2) === 0
      return {
        bccPlanesMode: null,
        symbolicS: even ? '$f_A + f_B$' : '$f_A - f_B$',
        symbolicAbs2: even ? '$(f_A + f_B)^2$' : '$(f_A - f_B)^2$',
        abs2Tex: even ? '|S_{\\mathbf{G}}|^2 = (f_A + f_B)^2' : '|S_{\\mathbf{G}}|^2 = (f_A - f_B)^2',
        summary: {
          title: 'Regole tipo CsCl (SC + base 000, ½½½)',
          rows: [
            { id: 'even', condition: 'h + k + l pari (es. 110, 200)', sExpr: '$f_A + f_B$', abs2Expr: '$(f_A + f_B)^2$', active: even },
            {
              id: 'odd',
              condition: 'h + k + l dispari (es. 100, 111)',
              sExpr: '$f_A - f_B$',
              abs2Expr: '$(f_A - f_B)^2$',
              note: '$\\propto (f_A - f_B)^2$: si annulla solo se $f_A = f_B$',
              active: !even
            }
          ]
        }
      }
    }
    case 'zincblende': {
      const activeId = !unmixed ? 'mixed' : allOdd ? 'odd' : Math.abs(sum) % 4 === 0 ? '4m' : '4m2'
      const sMap = {
        '4m': '$4(f_A + f_B)$',
        odd: '$4(f_A \\pm i f_B)$',
        '4m2': '$4(f_A - f_B)$',
        mixed: '$0$'
      }
      const a2Map = {
        '4m': '$16(f_A + f_B)^2$',
        odd: '$16(f_A^2 + f_B^2)$',
        '4m2': '$16(f_A - f_B)^2$',
        mixed: '$0$'
      }
      const texMap = {
        '4m': '|S_{\\mathbf{G}}|^2 = 16(f_A + f_B)^2',
        odd: '|S_{\\mathbf{G}}|^2 = 16(f_A^2 + f_B^2)',
        '4m2': '|S_{\\mathbf{G}}|^2 = 16(f_A - f_B)^2',
        mixed: '|S_{\\mathbf{G}}|^2 = 0'
      }
      return {
        bccPlanesMode: null,
        symbolicS: sMap[activeId],
        symbolicAbs2: a2Map[activeId],
        abs2Tex: texMap[activeId],
        summary: {
          title: 'Regole della zincoblenda',
          rows: [
            { id: '4m', condition: 'tutti pari, h + k + l = 4m', sExpr: '$4(f_A + f_B)$', abs2Expr: '$16(f_A + f_B)^2$', active: activeId === '4m' },
            { id: 'odd', condition: 'tutti dispari', sExpr: '$4(f_A \\pm i f_B)$', abs2Expr: '$16(f_A^2 + f_B^2)$', active: activeId === 'odd' },
            {
              id: '4m2',
              condition: 'tutti pari, h + k + l = 4m + 2 (es. 200)',
              sExpr: '$4(f_A - f_B)$',
              abs2Expr: '$16(f_A - f_B)^2$',
              note: '$\\propto (f_A - f_B)^2$: si annulla solo se $f_A = f_B$',
              active: activeId === '4m2'
            },
            { id: 'mixed', condition: 'indici misti', sExpr: '$0$', abs2Expr: '$0$', active: activeId === 'mixed' }
          ]
        }
      }
    }
    case 'hcp': {
      const m3 = (((2 * h + k) % 3) + 3) % 3 === 0
      const lOdd = Math.abs(l % 2) === 1
      const activeId = m3 ? (lOdd ? 'm3_odd' : 'm3_even') : lOdd ? 'nm3_odd' : 'nm3_even'
      const sMap = {
        m3_even: '$2f$',
        m3_odd: '$0$',
        nm3_even: '$f(1 + e^{\\mp 2\\pi i/3})$',
        nm3_odd: '$f(1 - e^{\\mp 2\\pi i/3})$'
      }
      const a2Map = {
        m3_even: '$4f^2$',
        m3_odd: '$0$',
        nm3_even: '$f^2$',
        nm3_odd: '$3f^2$'
      }
      const texMap = {
        m3_even: '|S_{\\mathbf{G}}|^2 = 4\\,f^2',
        m3_odd: '|S_{\\mathbf{G}}|^2 = 0',
        nm3_even: '|S_{\\mathbf{G}}|^2 = f^2',
        nm3_odd: '|S_{\\mathbf{G}}|^2 = 3\\,f^2'
      }
      return {
        bccPlanesMode: null,
        symbolicS: sMap[activeId],
        symbolicAbs2: a2Map[activeId],
        abs2Tex: texMap[activeId],
        summary: {
          title: 'Regole della HCP (base 000, ⅔⅓½)',
          rows: [
            { id: 'm3_even', condition: '$2h + k = 3n$, $l$ pari (es. 002, 110)', sExpr: '$\\pm 2f$', abs2Expr: '$4f^2$', active: activeId === 'm3_even' },
            { id: 'm3_odd', condition: '$2h + k = 3n$, $l$ dispari (es. 001, 111)', sExpr: '$0$', abs2Expr: '$0$', note: 'estinzione sistematica', active: activeId === 'm3_odd' },
            { id: 'nm3_even', condition: '$2h + k \\neq 3n$, $l$ pari (es. 100, 102)', sExpr: '$|S| = f$', abs2Expr: '$f^2$', active: activeId === 'nm3_even' },
            { id: 'nm3_odd', condition: '$2h + k \\neq 3n$, $l$ dispari (es. 101)', sExpr: '$|S| = \\sqrt{3}\\,f$', abs2Expr: '$3f^2$', active: activeId === 'nm3_odd' }
          ]
        }
      }
    }
    default:
      return {
        bccPlanesMode: null,
        symbolicS: '$f$',
        symbolicAbs2: '$f^2$',
        abs2Tex: '|S_{\\mathbf{G}}|^2 = f^2',
        summary: {
          title: 'Cubico semplice (1 atomo per cella)',
          rows: [{ id: 'all', condition: 'tutti gli $h, k, l$', sExpr: '$f$', abs2Expr: '$f^2$', active: true }]
        }
      }
  }
}

export function computePhasorModel(
  structure: CrystalStructure,
  hkl: Vec3,
  ff: FormFactorResolution
): PhasorModel {
  const sOverL = 1 / (2 * dSpacing3D(structure.cell, hkl))
  let outOfFigureNote = false
  let safeSpec = ff.spec
  if (ff.usesFigureAl && aluminumFormFactor(sOverL) === null) {
    // Al oltre 0,8 Å⁻¹: evita RangeError usando f = 1 costante nella vista dei fasori
    safeSpec = undefined
    outOfFigureNote = true
  }

  const sf = structureFactorOf(structure, hkl, safeSpec)
  const status = reflectionStatus(structure, hkl)
  const latExt = isLatticeExtinction(structure, hkl)

  const sites: PhasorSiteRow[] = structure.cellBasis.map((b, i) => {
    const fVal =
      safeSpec && safeSpec[b.species] !== undefined
        ? typeof safeSpec[b.species] === 'number'
          ? (safeSpec[b.species] as number)
          : ((safeSpec[b.species] as (s: number) => number | null)(sOverL) ?? 1)
        : 1
    const dotOverPi = 2 * (hkl[0] * b.frac[0] + hkl[1] * b.frac[1] + hkl[2] * b.frac[2])
    return {
      index: i + 1,
      species: b.species,
      frac: b.frac,
      f: fVal,
      dotOverPi,
      phasor: sf.phasors[i],
      start: sf.path[i],
      end: sf.path[i + 1]
    }
  })

  const sumF = sites.reduce((acc, row) => acc + row.f, 0)
  const sym = buildCaseSummary(structure, hkl, ff.fPair)

  return {
    structure,
    hkl,
    hklLabel: formatHklParen(hkl),
    status,
    isLatticeExtinction: latExt,
    outOfFigureNote,
    sf,
    sumF,
    sites,
    symbolicS: sym.symbolicS,
    symbolicAbs2: sym.symbolicAbs2,
    abs2Tex: sym.abs2Tex,
    bccPlanesMode: sym.bccPlanesMode,
    caseSummary: sym.summary
  }
}

// ─── Strumento «Fattore di forma» (Al da figura, H analitico) ─────────────────

export interface FormFactorReflectionMark {
  readonly hkl: Vec3
  readonly label: string
  readonly n: number
  readonly s: number
  readonly f: number
  readonly fNorm: number
  readonly preferBelowLeft: boolean
}

export interface FormFactorToolModel {
  readonly alCurveS: Float64Array
  readonly alCurveF: Float64Array
  readonly alCurveFNorm: Float64Array
  readonly hCurveS: Float64Array
  readonly hCurveF: Float64Array
  readonly alReflections: readonly FormFactorReflectionMark[]
  readonly hMark05: { readonly s: number; readonly f: number }
  readonly sMaxAlFigure: number
  readonly sMaxPlot: number
  readonly activeCuMaxS: number
}

export function computeFormFactorToolModel(aAl = 4.05, lambda = 1.5406): FormFactorToolModel {
  const nAl = NUMERICS.formFactorSamples
  const sMaxAl = ALUMINUM_FORM_FACTOR.sMax
  const sMaxPlot = 0.85

  const alCurveS = new Float64Array(nAl + 1)
  const alCurveF = new Float64Array(nAl + 1)
  const alCurveFNorm = new Float64Array(nAl + 1)
  for (let i = 0; i <= nAl; i++) {
    const s = (sMaxAl * i) / nAl
    const f = aluminumFormFactor(s) ?? 0
    alCurveS[i] = s
    alCurveF[i] = f
    alCurveFNorm[i] = f / ALUMINUM_FORM_FACTOR.z
  }

  const hCurveS = new Float64Array(nAl + 1)
  const hCurveF = new Float64Array(nAl + 1)
  for (let i = 0; i <= nAl; i++) {
    const s = (sMaxPlot * i) / nAl
    hCurveS[i] = s
    hCurveF[i] = hydrogenFormFactor(gFromSinThetaOverLambda(s))
  }

  const fccList: { hkl: Vec3; n: number; belowLeft?: boolean }[] = [
    { hkl: [1, 1, 1], n: 3 },
    { hkl: [2, 0, 0], n: 4 },
    { hkl: [2, 2, 0], n: 8 },
    { hkl: [3, 1, 1], n: 11 },
    { hkl: [2, 2, 2], n: 12, belowLeft: true },
    { hkl: [4, 0, 0], n: 16 },
    { hkl: [3, 3, 1], n: 19 },
    { hkl: [4, 2, 0], n: 20, belowLeft: true },
    { hkl: [4, 2, 2], n: 24 },
    { hkl: [5, 1, 1], n: 27 }
  ]

  const alReflections: FormFactorReflectionMark[] = fccList.map((item) => {
    const s = Math.sqrt(item.n) / (2 * aAl)
    const f = aluminumFormFactor(s) ?? 0
    return {
      hkl: item.hkl,
      label: item.n === 27 ? '511/333' : formatHklDigits(item.hkl),
      n: item.n,
      s,
      f,
      fNorm: f / ALUMINUM_FORM_FACTOR.z,
      preferBelowLeft: item.belowLeft === true
    }
  })

  return {
    alCurveS,
    alCurveF,
    alCurveFNorm,
    hCurveS,
    hCurveF,
    alReflections,
    hMark05: { s: 0.5, f: hydrogenFormFactor(gFromSinThetaOverLambda(0.5)) },
    sMaxAlFigure: sMaxAl,
    sMaxPlot,
    activeCuMaxS: 1 / lambda
  }
}

export function structureMeta(id: StructureKind) {
  return STRUCTURE_OPTIONS.find((s) => s.id === id) ?? STRUCTURE_OPTIONS[0]
}

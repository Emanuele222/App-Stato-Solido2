/**
 * Fisica, analisi strutturale e generatori di scena 3D per
 * «Reticolo + base: le strutture» (dispensa «Struttura cristallina» §10, §3, r. 735–741).
 *
 * Solo TypeScript puro: niente React né DOM. I calcoli principali usano
 * `physics/lattice.ts` e `physics/structures.ts`.
 */
import {
  add3,
  atomsInConventionalCell,
  atomsInSphere,
  buildStructure,
  coordinationShell,
  coordinationShells,
  COORDINATION_TOLERANCE,
  cross3,
  dot3,
  fromFractional3D,
  hasInversionCenter,
  hexagonalLattice,
  IDEAL_WURTZITE_U,
  isBravaisStructure,
  normalize3,
  norm3,
  packingFraction,
  parallelepiped,
  scale3,
  scLattice,
  sub3,
  toFractional3D,
  wurtziteBondLengths,
  type ConvexPolyhedron,
  type CoordinationNeighbor,
  type CrystalStructure,
  type Lattice3D,
  type PointPosition3D,
  type Vec3
} from '../../physics'
import { formatNumber } from '../../ui/format'
import { DERIVED_TONES, QUANTITIES, SPECIES, TOKENS, type SpeciesId } from '../../ui/theme'
import type { CrystalScene3D, Point3D, Polyhedron3D, Segment3D, Sphere3D, Vector3D } from '../../viz/CrystalViewer3D'
import type { BasisOffset, HexBasisKind, LatticeKind, PresetId } from './manifest'
import type { BravaisTargetKind } from './store'

export type RecognizedStructureKind =
  | 'sc'
  | 'bcc'
  | 'fcc'
  | 'hex'
  | 'hcp'
  | 'hcp-diff'
  | 'nacl'
  | 'sc-half-fcc'
  | 'cscl'
  | 'sc-quarter'
  | 'diamond'
  | 'zincblende'
  | 'wurtzite'
  | 'wurtzite-same'

export interface ResolveStructureInput {
  readonly lattice: LatticeKind
  readonly cubicOffset: BasisOffset
  readonly hexBasis: HexBasisKind
  readonly sameSpecies: boolean
  readonly aDisplay: number
  readonly hasRealA: boolean
  readonly cOverA: number
  readonly u: number
  readonly speciesNames: readonly [string, string]
  readonly presetId: PresetId | null
}

export interface CountingSpeciesRow {
  readonly species: string
  readonly total: number
  readonly vertex: number
  readonly edge: number
  readonly face: number
  readonly interior: number
}

export interface CountingSummary {
  readonly drawn: number
  readonly total: number
  readonly vertex: number
  readonly edge: number
  readonly face: number
  readonly interior: number
  readonly bySpecies: readonly CountingSpeciesRow[]
  readonly primitiveTotal: number
  readonly primitiveBySpecies: readonly { readonly species: string; readonly count: number }[]
}

export interface ShellDistanceItem {
  readonly distance: number
  readonly distanceOverA: number
  readonly count: number
  readonly kind?: 'axial' | 'oblique'
}

export interface CoordinationInfo {
  readonly count: number
  readonly isSplitShell: boolean
  readonly withinTolerance: boolean
  readonly distances: readonly ShellDistanceItem[]
  readonly polyhedronNameKey: 'tetrahedron' | 'octahedron' | 'cube' | 'cuboctahedron' | 'anticuboctahedron' | 'bipyramid' | 'dimer'
}

export interface IonicRadiiComparison {
  readonly presetId: 'nacl' | 'cscl'
  readonly rCation: number
  readonly rAnion: number
  readonly rSum: number
  readonly latticeDist: number
  readonly distFormulaKey: 'halfA' | 'sqrt3HalfA'
}

export interface StructureAnalysis {
  readonly input: ResolveStructureInput
  readonly kind: RecognizedStructureKind
  readonly structure: CrystalStructure
  readonly aDisplay: number
  readonly cOverA: number
  readonly u: number
  readonly hasRealA: boolean
  readonly isBravais: boolean
  readonly hasTwoSublattices: boolean
  readonly sublatticeShiftFrac: Vec3 | null
  readonly sublatticeShiftCart: Vec3 | null
  readonly basisFracs: readonly Vec3[]
  readonly basisSpecies: readonly string[]
  readonly fracReferenceKind: 'cubic-cell' | 'primitive-hex' | 'primitive-cubic'
  readonly counting: CountingSummary
  readonly coordination: CoordinationInfo
  /** Frazione di impacchettamento (mostrata solo per diamante o strutture monoatomiche). */
  readonly packingFractionValue: number | null
  readonly ionicComparison: IonicRadiiComparison | null
  readonly inversion: { readonly has: boolean; readonly center: Vec3; readonly isBondMidpoint: boolean }
}

const DEFAULT_VIEW = { azimuth: 0.42, polar: 1.12 }

// Rotazione di vista attorno all'asse z rispetto a DEFAULT_VIEW (0,42 rad) per evitare allineamenti 2D (es. atan(0,5) ≈ 0,464 o π/4)
const VIEW_AZIMUTH: Record<LatticeKind, number> = {
  sc: 0.32,
  fcc: 1.32,
  hex: 0.80
}

const LABEL_VIEWPORTS = [
  { w: 490, h: 380 },
  { w: 660, h: 500 }
] as const

function estimateLabelHalfBox(labelLen: number): { readonly halfW: number; readonly halfH: number } {
  return {
    halfW: Math.max(18, labelLen * 8 + 8) / 2,
    halfH: 13
  }
}

function screenAxesInCrystalFrame(rotZ: number): { readonly scrRight: Vec3; readonly scrUp: Vec3 } {
  const az = DEFAULT_VIEW.azimuth
  const pol = DEFAULT_VIEW.polar
  return {
    scrRight: rotateAboutZ([-Math.sin(az), Math.cos(az), 0], [0, 0, 0], -rotZ),
    scrUp: rotateAboutZ([-Math.cos(pol) * Math.cos(az), -Math.cos(pol) * Math.sin(az), Math.sin(pol)], [0, 0, 0], -rotZ)
  }
}

function projectPointPx(
  p: Vec3,
  center: Vec3,
  radius: number,
  viewport: { readonly w: number; readonly h: number }
): { readonly x: number; readonly y: number } {
  const az = DEFAULT_VIEW.azimuth
  const pol = DEFAULT_VIEW.polar
  const camRight: Vec3 = [-Math.sin(az), Math.cos(az), 0]
  const camUp: Vec3 = [-Math.cos(pol) * Math.cos(az), -Math.cos(pol) * Math.sin(az), Math.sin(pol)]
  const halfH = radius * 1.12
  const wpp = (2 * halfH) / viewport.h
  const labelPos = add3(p, add3(scale3(camUp, 11 * wpp), scale3(camRight, 9 * wpp)))
  const d = sub3(labelPos, center)
  return {
    x: viewport.w / 2 + dot3(d, camRight) / wpp,
    y: viewport.h / 2 - dot3(d, camUp) / wpp
  }
}

function placeCountingLabels(
  atoms: readonly { readonly key: string; readonly at: Vec3; readonly label: string }[],
  cellCenter: Vec3,
  rotZ: number,
  frameRadius: number,
  a: number
): readonly { readonly key: string; readonly pos: Vec3; readonly label: string }[] {
  const { scrRight, scrUp } = screenAxesInCrystalFrame(rotZ)
  const dirs: Vec3[] = []
  for (let k = 0; k < 16; k++) {
    const ang = (k * Math.PI) / 8
    dirs.push(add3(scale3(scrRight, Math.cos(ang)), scale3(scrUp, Math.sin(ang))))
  }
  const radii = [0, 0.035, 0.055, 0.075, 0.10, 0.135, 0.175, 0.22, 0.27]
  const placed: { readonly key: string; readonly pos: Vec3; readonly label: string }[] = []

  for (const item of atoms) {
    const myBox = estimateLabelHalfBox(item.label.length)
    let bestPos = item.at
    let bestScore = -Infinity

    outer: for (let ri = 0; ri < radii.length; ri++) {
      const r = radii[ri] * a
      const cands = r === 0 ? [item.at] : dirs.map((d) => add3(item.at, scale3(d, r)))
      for (const cand of cands) {
        const rad = Math.max(frameRadius, norm3(sub3(cand, cellCenter)) + 0.16 * a)
        let overlaps490 = 0
        let overlaps660 = 0
        let minClearance = Infinity
        for (const vp of LABEL_VIEWPORTS) {
          const cp = projectPointPx(rotateAboutZ(cand, cellCenter, rotZ), cellCenter, rad, vp)
          for (const prev of placed) {
            const ap = projectPointPx(rotateAboutZ(prev.pos, cellCenter, rotZ), cellCenter, rad, vp)
            const apBox = estimateLabelHalfBox(prev.label.length)
            const dx = Math.abs(cp.x - ap.x)
            const dy = Math.abs(cp.y - ap.y)
            if (dx < myBox.halfW + apBox.halfW + 2 && dy < myBox.halfH + apBox.halfH + 2) {
              if (vp.w <= 500) overlaps490++
              else overlaps660++
            }
            minClearance = Math.min(minClearance, Math.hypot(dx, dy))
          }
        }
        const totalOverlaps = overlaps490 + overlaps660
        if (ri === 0 && totalOverlaps === 0) {
          bestPos = cand
          break outer
        }
        const tier =
          totalOverlaps === 0
            ? 20000
            : overlaps660 === 0
              ? 10000 - overlaps490 * 500
              : -overlaps660 * 2000 - overlaps490 * 500
        const score = tier + Math.min(minClearance, 10) - ri * 50
        if (score > bestScore) {
          bestScore = score
          bestPos = cand
        }
      }
    }
    placed.push({ key: item.key, pos: bestPos, label: item.label })
  }
  return placed
}

function chooseClearPointAmongSegments(
  segmentsToTry: readonly { readonly from: Vec3; readonly to: Vec3 }[],
  cellCenter: Vec3,
  rotZ: number,
  frameRadius: number,
  a: number,
  avoidItems: readonly { readonly pos: Vec3; readonly labelLen: number }[],
  labelLen: number
): Vec3 {
  const { scrRight, scrUp } = screenAxesInCrystalFrame(rotZ)

  const candidates: { readonly pos: Vec3; readonly penalty: number }[] = []
  const ts = [0.5, 0.65, 0.35, 0.8, 0.2]
  for (let si = 0; si < segmentsToTry.length; si++) {
    const { from, to } = segmentsToTry[si]
    const seg = sub3(to, from)
    const len = norm3(seg)
    if (len < 1e-9) continue
    const midRaw = add3(from, scale3(seg, 0.5))
    const outRaw = normalize3(sub3(midRaw, cellCenter))
    const dirs: readonly [Vec3, number][] = [
      [outRaw, 0],
      [scrRight, 0.4],
      [scale3(scrRight, -1), 0.4],
      [scrUp, 0.4],
      [scale3(scrUp, -1), 0.4],
      [normalize3(add3(scrRight, scrUp)), 0.7],
      [normalize3(sub3(scrRight, scrUp)), 0.7],
      [normalize3(sub3(scrUp, scrRight)), 0.7],
      [normalize3(scale3(add3(scrRight, scrUp), -1)), 0.7]
    ]
    const radii = [0, 0.12, 0.2, 0.28, 0.36, 0.48, 0.62, 0.78, 0.96, 1.15]
    for (let ti = 0; ti < ts.length; ti++) {
      const base = add3(from, scale3(seg, ts[ti]))
      for (let ri = 0; ri < radii.length; ri++) {
        const r = radii[ri] * a
        if (r === 0) {
          candidates.push({ pos: base, penalty: si * 0.2 + ti * 1.4 })
          continue
        }
        for (const [d, dp] of dirs) {
          candidates.push({ pos: add3(base, scale3(d, r)), penalty: si * 0.2 + ti * 1.4 + ri * 1.1 + dp })
        }
      }
    }
  }
  if (candidates.length === 0) return segmentsToTry[0]?.from ?? [0, 0, 0]

  const myBox = estimateLabelHalfBox(labelLen)
  // Stima del raggio finale includendo l'eventuale sporgenza della nuova etichetta
  const estRadiusFor = (cand: Vec3): number => Math.max(frameRadius, norm3(sub3(cand, cellCenter)) + 0.16 * a)

  let best = candidates[0].pos
  let bestScore = -Infinity
  for (const cand of candidates) {
    const rad = estRadiusFor(cand.pos)
    let minClearance = Infinity
    let overlaps = 0
    for (const vp of LABEL_VIEWPORTS) {
      const cp = projectPointPx(rotateAboutZ(cand.pos, cellCenter, rotZ), cellCenter, rad, vp)
      for (const it of avoidItems) {
        const ap = projectPointPx(rotateAboutZ(it.pos, cellCenter, rotZ), cellCenter, rad, vp)
        const apBox = estimateLabelHalfBox(it.labelLen)
        const dx = Math.abs(cp.x - ap.x)
        const dy = Math.abs(cp.y - ap.y)
        if (dx < myBox.halfW + apBox.halfW + 3 && dy < myBox.halfH + apBox.halfH + 3) overlaps++
        minClearance = Math.min(minClearance, Math.hypot(dx, dy))
      }
    }
    const expandPenalty = Math.max(0, (rad - frameRadius) / a) * 200
    const score = (overlaps === 0 ? 10000 : -overlaps * 1000) + Math.min(minClearance, 16) - cand.penalty * 20 - expandPenalty
    if (score > bestScore) {
      bestScore = score
      best = cand.pos
    }
  }
  return best
}

export function rotateAboutZ(p: Vec3, center: Vec3, angle: number): Vec3 {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const dx = p[0] - center[0]
  const dy = p[1] - center[1]
  return [center[0] + dx * cos - dy * sin, center[1] + dx * sin + dy * cos, p[2]]
}

export function pointKey(v: Vec3, unit: number, zUnit = unit): string {
  const scales: readonly [number, number, number] = [unit, unit, zUnit]
  return v.map((x, i) => Math.round((x / scales[i]) * 24) + 0).join(',')
}

function customCrystal(
  id: CrystalStructure['id'],
  system: CrystalStructure['system'],
  bravais: CrystalStructure['bravais'],
  a: number,
  c: number,
  lattice: Lattice3D,
  basis: CrystalStructure['basis'],
  cell: Lattice3D,
  cellBasis: CrystalStructure['cellBasis'],
  u?: number
): CrystalStructure {
  const species = [...new Set(basis.map((b) => b.species))]
  return u === undefined
    ? { id, system, bravais, a, c, species, lattice, basis, cell, cellBasis }
    : { id, system, bravais, a, c, u, species, lattice, basis, cell, cellBasis }
}

/** Risolve la struttura e tutte le grandezze fisiche dai parametri della sezione. */
export function resolveStructure(input: ResolveStructureInput): StructureAnalysis {
  const { lattice, cubicOffset, hexBasis, sameSpecies, aDisplay: a, hasRealA, cOverA, u, speciesNames, presetId } = input
  const spA = speciesNames[0] || 'A'
  const spB = sameSpecies ? spA : speciesNames[1] || 'B'

  let kind: RecognizedStructureKind
  let structure: CrystalStructure
  let fracReferenceKind: StructureAnalysis['fracReferenceKind'] = 'cubic-cell'
  let sublatticeShiftFrac: Vec3 | null = null

  if (lattice === 'sc') {
    if (cubicOffset === '000') {
      kind = 'sc'
      structure = buildStructure('sc', a, { species: [spA] })
      fracReferenceKind = 'primitive-cubic'
    } else if (cubicOffset === 'half') {
      kind = sameSpecies ? 'bcc' : 'cscl'
      structure = buildStructure('cscl', a, { species: [spA, spB] })
      sublatticeShiftFrac = [0.5, 0.5, 0.5]
    } else {
      kind = 'sc-quarter'
      const lat = scLattice(a)
      const basis = [
        { species: spA, frac: [0, 0, 0] as const },
        { species: spB, frac: [0.25, 0.25, 0.25] as const }
      ]
      structure = customCrystal('sc', 'cubic', 'sc', a, a, lat, basis, lat, basis)
      sublatticeShiftFrac = [0.25, 0.25, 0.25]
    }
  } else if (lattice === 'fcc') {
    if (cubicOffset === '000') {
      kind = 'fcc'
      structure = buildStructure('fcc', a, { species: [spA] })
    } else if (cubicOffset === 'half') {
      kind = sameSpecies ? 'sc-half-fcc' : 'nacl'
      structure = buildStructure('nacl', a, { species: [spA, spB] })
      sublatticeShiftFrac = [0.5, 0.5, 0.5]
    } else {
      kind = sameSpecies ? 'diamond' : 'zincblende'
      structure = sameSpecies
        ? buildStructure('diamond', a, { species: [spA] })
        : buildStructure('zincblende', a, { species: [spA, spB] })
      sublatticeShiftFrac = [0.25, 0.25, 0.25]
    }
  } else {
    fracReferenceKind = 'primitive-hex'
    const c = a * cOverA
    if (hexBasis === 'single') {
      kind = 'hex'
      structure = buildStructure('hex', a, { cOverA, species: [spA] })
    } else if (hexBasis === 'hcp') {
      if (sameSpecies) {
        kind = 'hcp'
        structure = buildStructure('hcp', a, { cOverA, species: [spA] })
      } else {
        kind = 'hcp-diff'
        const lat = hexagonalLattice(a, c)
        const basis = [
          { species: spA, frac: [0, 0, 0] as const },
          { species: spB, frac: [2 / 3, 1 / 3, 0.5] as const }
        ]
        structure = customCrystal('hcp', 'hexagonal', 'hexagonal', a, c, lat, basis, lat, basis)
      }
      sublatticeShiftFrac = [2 / 3, 1 / 3, 0.5]
    } else {
      kind = sameSpecies ? 'wurtzite-same' : 'wurtzite'
      structure = buildStructure('wurtzite', a, { cOverA, u, species: [spA, spB] })
      sublatticeShiftFrac = [0, 0, u]
    }
  }

  const bravaisRes = isBravaisStructure(structure)
  const countingRaw = atomsInConventionalCell(structure)

  const bySpeciesMap = new Map<string, { total: number; vertex: number; edge: number; face: number; interior: number }>()
  const ensureRow = (sp: string) => {
    let r = bySpeciesMap.get(sp)
    if (!r) {
      r = { total: 0, vertex: 0, edge: 0, face: 0, interior: 0 }
      bySpeciesMap.set(sp, r)
    }
    return r
  }
  const totalsPos = { vertex: 0, edge: 0, face: 0, interior: 0 }
  for (const at of countingRaw.atoms) {
    totalsPos[at.position]++
    const row = ensureRow(at.species)
    row[at.position]++
    row.total += at.weight
  }
  const bySpecies: CountingSpeciesRow[] = [...bySpeciesMap.entries()].map(([species, v]) => ({
    species,
    total: Math.round(v.total * 1e6) / 1e6,
    vertex: v.vertex,
    edge: v.edge,
    face: v.face,
    interior: v.interior
  }))

  const primMap = new Map<string, number>()
  for (const b of structure.basis) primMap.set(b.species, (primMap.get(b.species) ?? 0) + 1)
  const primitiveBySpecies = [...primMap.entries()].map(([species, count]) => ({ species, count }))

  const counting: CountingSummary = {
    drawn: countingRaw.drawn,
    total: Math.round(countingRaw.total * 1e6) / 1e6,
    ...totalsPos,
    bySpecies,
    primitiveTotal: structure.basis.length,
    primitiveBySpecies
  }

  const coordination = computeCoordinationInfo(structure, kind, 0)

  // Impacchettamento: mostrato solo per diamante o strutture monoatomiche (mai per NaCl/CsCl/zincoblenda/wurtzite con 2 specie)
  const packingFractionValue =
    sameSpecies && kind !== 'sc-quarter' && kind !== 'wurtzite-same' ? packingFraction(structure) : null

  let ionicComparison: IonicRadiiComparison | null = null
  if (presetId === 'nacl' && kind === 'nacl') {
    ionicComparison = {
      presetId: 'nacl',
      rCation: 1.02,
      rAnion: 1.81,
      rSum: 2.83,
      latticeDist: a / 2,
      distFormulaKey: 'halfA'
    }
  } else if (presetId === 'cscl' && kind === 'cscl') {
    ionicComparison = {
      presetId: 'cscl',
      rCation: 1.74,
      rAnion: 1.81,
      rSum: 3.55,
      latticeDist: (Math.sqrt(3) * a) / 2,
      distFormulaKey: 'sqrt3HalfA'
    }
  }

  const invRaw = hasInversionCenter(structure)
  let inversionCenter: Vec3
  let isBondMidpoint = false
  if (kind === 'diamond' || kind === 'zincblende') {
    inversionCenter = [a / 8, a / 8, a / 8]
    isBondMidpoint = true
  } else if (kind === 'wurtzite' || kind === 'wurtzite-same') {
    inversionCenter = [0, 0, (u * structure.c) / 2]
    isBondMidpoint = true
  } else if (kind === 'nacl' || kind === 'cscl' || kind === 'bcc' || kind === 'sc-half-fcc') {
    // Nel cubo convenzionale l'atomo centrale ½½½ è un centro di inversione ben centrato nella cella
    inversionCenter = [a / 2, a / 2, a / 2]
  } else if (kind === 'sc-quarter') {
    inversionCenter = [a / 8, a / 8, a / 8]
    isBondMidpoint = true
  } else if (invRaw.has && invRaw.center) {
    inversionCenter = invRaw.center
  } else {
    inversionCenter = [0, 0, 0]
  }

  const sublatticeShiftCart = sublatticeShiftFrac
    ? lattice === 'hex'
      ? fromFractional3D(structure.lattice, sublatticeShiftFrac)
      : ([sublatticeShiftFrac[0] * a, sublatticeShiftFrac[1] * a, sublatticeShiftFrac[2] * a] as Vec3)
    : null

  return {
    input,
    kind,
    structure,
    aDisplay: a,
    cOverA: structure.c / a,
    u,
    hasRealA,
    isBravais: bravaisRes.isBravais,
    hasTwoSublattices: structure.basis.length >= 2,
    sublatticeShiftFrac,
    sublatticeShiftCart,
    basisFracs: structure.basis.map((b) => b.frac),
    basisSpecies: structure.basis.map((b) => b.species),
    fracReferenceKind,
    counting,
    coordination,
    packingFractionValue,
    ionicComparison,
    inversion: {
      has: invRaw.has,
      center: inversionCenter,
      isBondMidpoint
    }
  }
}

function computeCoordinationInfo(structure: CrystalStructure, kind: RecognizedStructureKind, basisIdx: number): CoordinationInfo {
  const a = structure.a
  const phys = coordinationShell(structure, basisIdx, COORDINATION_TOLERANCE)

  if (kind === 'wurtzite' || kind === 'wurtzite-same') {
    const bonds = wurtziteBondLengths(a, structure.c, structure.u ?? IDEAL_WURTZITE_U)
    const axial = bonds.axial
    const oblique = bonds.oblique
    const equal = Math.abs(axial - oblique) <= 1e-6 * a
    let distances: ShellDistanceItem[]
    if (equal) {
      distances = [{ distance: axial, distanceOverA: axial / a, count: 4 }]
    } else if (oblique < axial) {
      distances = [
        { distance: oblique, distanceOverA: oblique / a, count: 3, kind: 'oblique' },
        { distance: axial, distanceOverA: axial / a, count: 1, kind: 'axial' }
      ]
    } else {
      distances = [
        { distance: axial, distanceOverA: axial / a, count: 1, kind: 'axial' },
        { distance: oblique, distanceOverA: oblique / a, count: 3, kind: 'oblique' }
      ]
    }
    return {
      count: 4,
      isSplitShell: !equal,
      withinTolerance: phys.count === 4,
      distances,
      polyhedronNameKey: 'tetrahedron'
    }
  }

  let polyhedronNameKey: CoordinationInfo['polyhedronNameKey'] = 'octahedron'
  if (kind === 'diamond' || kind === 'zincblende') polyhedronNameKey = 'tetrahedron'
  else if (kind === 'cscl' || kind === 'bcc') polyhedronNameKey = 'cube'
  else if (kind === 'fcc') polyhedronNameKey = 'cuboctahedron'
  else if (kind === 'hcp' || kind === 'hcp-diff') polyhedronNameKey = 'anticuboctahedron'
  else if (kind === 'sc-quarter') polyhedronNameKey = 'dimer'
  else if (kind === 'hex' && phys.count === 8) polyhedronNameKey = 'bipyramid'

  return {
    count: phys.count,
    isSplitShell: phys.distances.length > 1,
    withinTolerance: true,
    distances: phys.distances.map((d) => ({
      distance: d.distance,
      distanceOverA: d.distance / a,
      count: d.count
    })),
    polyhedronNameKey
  }
}

/**
 * Vicini di coordinazione dell'atomo `basisIdx`:
 * nella wurtzite restituisce sempre i 4 vicini tetraedrici (1 assiale + 3 obliqui) su tutto [0,30; 0,45];
 * altrimenti usa `coordinationShell(s, basisIdx, COORDINATION_TOLERANCE)`.
 */
export function coordinationNeighborsFor(
  structure: CrystalStructure,
  kind: RecognizedStructureKind,
  basisIdx: number
): readonly CoordinationNeighbor[] {
  if (kind === 'wurtzite' || kind === 'wurtzite-same') {
    const shells = coordinationShells(structure, basisIdx, 2)
    const out: CoordinationNeighbor[] = []
    for (const sh of shells) {
      for (const v of sh.vectors) {
        out.push(v)
        if (out.length === 4) return out
      }
    }
    return out
  }
  return coordinationShell(structure, basisIdx, COORDINATION_TOLERANCE).neighbors
}

/**
 * Invilluppo convesso esatto dei `N` vertici intorno a `center` (per N ∈ {4, 6, 8, 12}).
 * Le facce complanari (es. i quadrati del cubo o del cubottaedro) restano un'unica faccia poligonale,
 * senza diagonali spurie. Restituisce `[]` se i punti sono meno di 4 o complanari.
 */
export function convexHullFaces(center: Vec3, offsets: readonly Vec3[]): Vec3[][] {
  const pts = offsets.map((v) => add3(center, v))
  const n = pts.length
  if (n < 4) return []

  let centroid: Vec3 = [0, 0, 0]
  for (const p of pts) centroid = add3(centroid, p)
  centroid = scale3(centroid, 1 / n)

  let scale = 0
  for (const p of pts) scale = Math.max(scale, norm3(sub3(p, centroid)))
  if (scale < 1e-9) return []
  const tol = 1e-6 * scale

  const seen = new Set<string>()
  const faces: Vec3[][] = []

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const cr = cross3(sub3(pts[j], pts[i]), sub3(pts[k], pts[i]))
        const crLen = norm3(cr)
        if (crLen < 1e-8 * scale * scale) continue
        let normal = scale3(cr, 1 / crLen)
        if (dot3(normal, sub3(pts[i], centroid)) < 0) normal = scale3(normal, -1)

        const offset = dot3(normal, pts[i])
        let valid = true
        const onPlane: number[] = []
        for (let t = 0; t < n; t++) {
          const d = dot3(normal, pts[t]) - offset
          if (d > tol) {
            valid = false
            break
          }
          if (Math.abs(d) <= tol) onPlane.push(t)
        }
        if (!valid || onPlane.length < 3) continue
        const key = onPlane.join(',')
        if (seen.has(key)) continue
        seen.add(key)

        // Ordina i vertici in senso antiorario attorno al centro della faccia visti da fuori
        let fc: Vec3 = [0, 0, 0]
        for (const idx of onPlane) fc = add3(fc, pts[idx])
        fc = scale3(fc, 1 / onPlane.length)
        const uAxis = normalize3(sub3(pts[onPlane[0]], fc))
        const wAxis = cross3(normal, uAxis)
        const ordered = [...onPlane].sort((aIdx, bIdx) => {
          const da = sub3(pts[aIdx], fc)
          const db = sub3(pts[bIdx], fc)
          return Math.atan2(dot3(da, wAxis), dot3(da, uAxis)) - Math.atan2(dot3(db, wAxis), dot3(db, uAxis))
        })
        faces.push(ordered.map((idx) => pts[idx]))
      }
    }
  }
  return faces
}

function polyhedronEdges(p: ConvexPolyhedron, unit: number, zUnit = unit): { id: string; from: Vec3; to: Vec3 }[] {
  const seen = new Set<string>()
  const out: { id: string; from: Vec3; to: Vec3 }[] = []
  for (const f of p.faces) {
    for (let i = 0; i < f.vertices.length; i++) {
      const from = p.vertices[f.vertices[i]]
      const to = p.vertices[f.vertices[(i + 1) % f.vertices.length]]
      const k1 = pointKey(from, unit, zUnit)
      const k2 = pointKey(to, unit, zUnit)
      const id = 'e:' + (k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1)
      if (seen.has(id)) continue
      seen.add(id)
      out.push({ id, from, to })
    }
  }
  return out
}

function weightLabel(weight: number): string {
  if (Math.abs(weight - 1) < 1e-6) return '1'
  if (Math.abs(weight - 0.5) < 1e-6) return '1/2'
  if (Math.abs(weight - 0.25) < 1e-6) return '1/4'
  if (Math.abs(weight - 0.125) < 1e-6) return '1/8'
  return formatNumber(weight, 2)
}

function identifyBasisIndex(structure: CrystalStructure, pos: Vec3): number {
  const frac = toFractional3D(structure.lattice, pos)
  const mod1 = (x: number): number => {
    const m = x - Math.floor(x)
    return m > 1 - 1e-6 ? 0 : m
  }
  const fMod = [mod1(frac[0]), mod1(frac[1]), mod1(frac[2])]
  let best = 0
  let bestD = Infinity
  structure.basis.forEach((b, idx) => {
    const d = Math.hypot(
      Math.min(Math.abs(fMod[0] - b.frac[0]), 1 - Math.abs(fMod[0] - b.frac[0])),
      Math.min(Math.abs(fMod[1] - b.frac[1]), 1 - Math.abs(fMod[1] - b.frac[1])),
      Math.min(Math.abs(fMod[2] - b.frac[2]), 1 - Math.abs(fMod[2] - b.frac[2]))
    )
    if (d < bestD) {
      bestD = d
      best = idx
    }
  })
  return best
}

function atomSublatticeIndex(kind: RecognizedStructureKind, basisIdx: number): 0 | 1 {
  if (kind === 'wurtzite' || kind === 'wurtzite-same') {
    return basisIdx < 2 ? 0 : 1
  }
  return basisIdx === 0 ? 0 : 1
}

function atomSpeciesTone(
  analysis: StructureAnalysis,
  basisIdx: number,
  showSublattices: boolean
): { species: SpeciesId; radius: number } {
  const a = analysis.aDisplay
  const subIdx = atomSublatticeIndex(analysis.kind, basisIdx)
  const same = analysis.input.sameSpecies
  let species: SpeciesId
  if (!analysis.hasTwoSublattices) {
    species = 'same'
  } else if (!same || showSublattices) {
    species = subIdx === 0 ? 'A' : 'B'
  } else {
    species = 'same'
  }

  let radius = 0.095 * a
  if (analysis.kind === 'diamond' || analysis.kind === 'zincblende') {
    radius = same ? 0.084 * a : subIdx === 0 ? 0.082 * a : 0.09 * a
  } else if (analysis.kind === 'nacl') {
    radius = 0.082 * a + (subIdx === 1 ? 0.032 * a : 0)
  } else if (analysis.kind === 'cscl') {
    radius = 0.1 * a + (subIdx === 1 ? 0.015 * a : 0)
  } else if (analysis.kind === 'wurtzite' || analysis.kind === 'wurtzite-same') {
    radius = same ? 0.084 * a : subIdx === 0 ? 0.092 * a : 0.078 * a
  } else if (analysis.kind === 'sc-half-fcc' || analysis.kind === 'bcc') {
    radius = 0.09 * a
  }
  return { species, radius }
}

function defaultPickedAtomIndex(
  atoms: readonly { readonly r: Vec3; readonly position: PointPosition3D }[],
  analysis: StructureAnalysis
): number {
  const a = analysis.aDisplay
  if (analysis.kind === 'diamond' || analysis.kind === 'zincblende') {
    const i = atoms.findIndex((x) => Math.abs(x.r[0] - 0.25 * a) < 1e-4 * a && Math.abs(x.r[1] - 0.25 * a) < 1e-4 * a && Math.abs(x.r[2] - 0.25 * a) < 1e-4 * a)
    if (i >= 0) return i
  }
  if (analysis.kind === 'nacl' || analysis.kind === 'cscl' || analysis.kind === 'bcc' || analysis.kind === 'sc-half-fcc') {
    const i = atoms.findIndex((x) => Math.abs(x.r[0] - 0.5 * a) < 1e-4 * a && Math.abs(x.r[1] - 0.5 * a) < 1e-4 * a && Math.abs(x.r[2] - 0.5 * a) < 1e-4 * a)
    if (i >= 0) return i
  }
  if (analysis.kind === 'wurtzite' || analysis.kind === 'wurtzite-same' || analysis.kind === 'hcp' || analysis.kind === 'hcp-diff') {
    const i = atoms.findIndex((x) => x.position === 'interior')
    if (i >= 0) return i
  }
  if (analysis.kind === 'fcc') {
    const i = atoms.findIndex((x) => Math.abs(x.r[0] - 0.5 * a) < 1e-4 * a && Math.abs(x.r[1] - 0.5 * a) < 1e-4 * a && Math.abs(x.r[2]) < 1e-4 * a)
    if (i >= 0) return i
  }
  const orig = atoms.findIndex((x) => norm3(x.r) < 1e-4 * a)
  return orig >= 0 ? orig : 0
}

function formatBondDistLabel(distance: number, analysis: StructureAnalysis): string {
  const overA = distance / analysis.aDisplay
  if (analysis.hasRealA) {
    return `${formatNumber(distance, 2)} Å`
  }
  const digits = analysis.coordination.isSplitShell ? 4 : 3
  return `${formatNumber(overA, digits)}a`
}

export interface Vista1SceneOptions {
  readonly showSublattices: boolean
  readonly showCoordination: boolean
  readonly showPrimitiveCell: boolean
  readonly showCounting: boolean
  readonly pickedKey: string | null
}

/** Costruisce la scena 3D di Vista 1 («Costruisci la struttura»). */
export function buildVista1Scene(
  analysis: StructureAnalysis,
  opts: Vista1SceneOptions
): { readonly scene: CrystalScene3D; readonly frame: { readonly center: Vec3; readonly radius: number }; readonly pickedBasisIndex: number } {
  const { structure, kind, aDisplay: a } = analysis
  const c = structure.c
  const isHex = structure.system === 'hexagonal'
  const zScale = isHex ? c : a

  const cellCount = atomsInConventionalCell(structure)
  const cellAtoms = cellCount.atoms

  let centerIdx = opts.pickedKey ? cellAtoms.findIndex((at) => 'at:' + pointKey(at.r, a, zScale) === opts.pickedKey) : -1
  if (centerIdx < 0) centerIdx = defaultPickedAtomIndex(cellAtoms, analysis)
  const centerAtom = cellAtoms[centerIdx]
  const centerKey = 'at:' + pointKey(centerAtom.r, a, zScale)
  const pickedBasisIndex = identifyBasisIndex(structure, centerAtom.r)

  const spheresMap = new Map<string, Sphere3D>()
  for (const at of cellAtoms) {
    const id = 'at:' + pointKey(at.r, a, zScale)
    const bIdx = identifyBasisIndex(structure, at.r)
    const { species, radius } = atomSpeciesTone(analysis, bIdx, opts.showSublattices)
    spheresMap.set(id, {
      id,
      center: at.r,
      radius,
      species,
      opacity: 1,
      highlighted: opts.showCoordination && id === centerKey,
      pickable: true
    })
  }

  const segments: Segment3D[] = []
  const cellPoly = parallelepiped(structure.cell)
  for (const e of polyhedronEdges(cellPoly, a, zScale)) {
    segments.push({
      id: 'cell-' + e.id,
      from: e.from,
      to: e.to,
      color: QUANTITIES.a.color,
      width: 1.35,
      opacity: opts.showPrimitiveCell ? 0.48 : 0.9,
      quantity: 'a'
    })
  }

  // Legami covalenti nella cella (diamante, zincoblenda, wurtzite, SC+¼¼¼)
  const isTetrahedralBonded =
    kind === 'diamond' || kind === 'zincblende' || kind === 'wurtzite' || kind === 'wurtzite-same' || kind === 'sc-quarter'
  const coordNeighbors = coordinationNeighborsFor(structure, kind, pickedBasisIndex)
  const coordTargetKeys = new Set(coordNeighbors.map((v) => pointKey(add3(centerAtom.r, v.r), a, zScale)))

  if (isTetrahedralBonded) {
    const maxBond = (kind === 'wurtzite' || kind === 'wurtzite-same' ? 0.78 : 0.48) * a
    const minBond = 0.2 * a
    for (let i = 0; i < cellAtoms.length; i++) {
      for (let j = i + 1; j < cellAtoms.length; j++) {
        const pi = cellAtoms[i].r
        const pj = cellAtoms[j].r
        const d = norm3(sub3(pi, pj))
        if (d < minBond || d > maxBond) continue
        // Se il poliedro di coordinazione è attivo, i legami dell'atomo scelto li disegnamo più marcati
        const k1 = pointKey(pi, a, zScale)
        const k2 = pointKey(pj, a, zScale)
        const isPickedBond =
          opts.showCoordination && ((k1 === pointKey(centerAtom.r, a, zScale) && coordTargetKeys.has(k2)) || (k2 === pointKey(centerAtom.r, a, zScale) && coordTargetKeys.has(k1)))
        if (isPickedBond) continue
        segments.push({
          id: 'bond-' + (k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1),
          from: pi,
          to: pj,
          color: TOKENS.muted,
          width: 1.4,
          opacity: opts.showCoordination ? 0.35 : 0.68
        })
      }
    }
  }

  const polyhedra: Polyhedron3D[] = []
  const vectors: Vector3D[] = []
  const points: Point3D[] = []

  // Poliedro di coordinazione, sfere esterne e legami dell'atomo scelto
  if (opts.showCoordination) {
    const coordColor = DERIVED_TONES.realPartWave.color
    const neighborOffsets = coordNeighbors.map((v) => v.r)
    const faces = convexHullFaces(centerAtom.r, neighborOffsets)
    if (faces.length > 0) {
      polyhedra.push({
        id: 'coord-poly',
        faces,
        color: coordColor,
        opacity: 0.16,
        edgeColor: coordColor,
        edgeWidth: 1.4,
        pickable: false
      })
    }

    coordNeighbors.forEach((v) => {
      const pos = add3(centerAtom.r, v.r)
      const k = pointKey(pos, a, zScale)
      const sid = 'at:' + k
      if (!spheresMap.has(sid)) {
        const bIdx = identifyBasisIndex(structure, pos)
        const { species, radius } = atomSpeciesTone(analysis, bIdx, opts.showSublattices)
        spheresMap.set(sid, {
          id: sid,
          center: pos,
          radius,
          species,
          opacity: 0.45,
          pickable: false
        })
      }
      segments.push({
        id: 'coord-bond-' + k,
        from: centerAtom.r,
        to: pos,
        color: TOKENS.text,
        width: 2.5,
        opacity: 0.96
      })
    })
  }

  // Due sottoreticoli: freccia dallo 000 al secondo sottoreticolo + contorni del secondo sottoreticolo cubico
  if (opts.showSublattices && analysis.sublatticeShiftCart) {
    const shift = analysis.sublatticeShiftCart
    vectors.push({
      id: 'sub-shift',
      from: [0, 0, 0],
      to: shift,
      color: TOKENS.textSoft,
      width: 2.0,
      opacity: 0.9
    })
    if ((kind === 'diamond' || kind === 'zincblende') && opts.showPrimitiveCell) {
      const shiftedPrim = parallelepiped(structure.lattice, shift)
      for (const e of polyhedronEdges(shiftedPrim, a, zScale)) {
        segments.push({
          id: 'sub2-' + e.id,
          from: e.from,
          to: e.to,
          color: SPECIES.B.stroke,
          width: 1.15,
          dashed: true,
          opacity: 0.6
        })
      }
    }
  }

  const rawCenter: Vec3 = isHex
    ? fromFractional3D(structure.lattice, [0.5, 0.5, 0.5])
    : [a / 2, a / 2, a / 2]
  const rotZ = DEFAULT_VIEW.azimuth - VIEW_AZIMUTH[analysis.input.lattice]

  const allPtsPre: { p: Vec3; r: number }[] = []
  for (const sp of spheresMap.values()) allPtsPre.push({ p: sp.center, r: sp.radius })
  for (const sg of segments) allPtsPre.push({ p: sg.from, r: 0 }, { p: sg.to, r: 0 })
  let baseRadius = isHex ? Math.hypot(a, c / 2) * 1.1 : a * 1.15
  for (const pt of allPtsPre) {
    baseRadius = Math.max(baseRadius, norm3(sub3(pt.p, rawCenter)) + pt.r + 0.14 * a)
  }

  // Pianifica le posizioni delle etichette (a₁, a₂, a₃ e distanze di legame) in 2 passaggi così il raggio di vista è definitivo
  interface PendingLabel {
    readonly id: string
    readonly label: string
    readonly color: string
    readonly labelBold: boolean
    readonly quantity?: 'a'
    readonly segments: readonly { readonly from: Vec3; readonly to: Vec3 }[]
  }
  const pending: PendingLabel[] = []

  if (opts.showPrimitiveCell) {
    const primPoly = parallelepiped(structure.lattice, [0, 0, 0])
    polyhedra.push({
      id: 'prim-poly',
      faces: primPoly.faces.map((f) => f.vertices.map((vi) => primPoly.vertices[vi])),
      color: QUANTITIES.a.color,
      opacity: 0.14,
      edgeColor: QUANTITIES.a.color,
      edgeWidth: 1.9,
      quantity: 'a',
      pickable: false
    })
    const vecEntries: readonly [string, string, Vec3][] = [
      ['a1', 'a_1', structure.lattice.a1],
      ['a2', 'a_2', structure.lattice.a2],
      ['a3', 'a_3', structure.lattice.a3]
    ]
    for (const [tag, label, vec] of vecEntries) {
      vectors.push({
        id: `vec-${tag}`,
        from: [0, 0, 0],
        to: vec,
        color: QUANTITIES.a.color,
        quantity: 'a'
      })
      pending.push({
        id: `vec-lbl-${tag}`,
        label,
        color: QUANTITIES.a.color,
        labelBold: true,
        quantity: 'a',
        segments: [{ from: [0, 0, 0], to: vec }]
      })
    }
  }

  if (opts.showCoordination) {
    const labeledDists: number[] = []
    coordNeighbors.forEach((v) => {
      const dist = norm3(v.r)
      if (labeledDists.some((d) => Math.abs(d - dist) <= 1e-4 * a)) return
      labeledDists.push(dist)
      const label = formatBondDistLabel(dist, analysis)
      const matchingSegments = coordNeighbors
        .filter((n) => Math.abs(norm3(n.r) - dist) <= 1e-4 * a)
        .map((n) => ({ from: centerAtom.r, to: add3(centerAtom.r, n.r) }))
      pending.push({
        id: `bond-lbl-${labeledDists.length - 1}`,
        label,
        color: TOKENS.text,
        labelBold: false,
        segments: matchingSegments
      })
    })
  }

  let settledRadius = baseRadius
  let placedDynamic: { readonly spec: PendingLabel; readonly pos: Vec3 }[] = []
  let placedCounting: readonly { readonly key: string; readonly pos: Vec3; readonly label: string }[] = []
  const rawCountingAtoms = opts.showCounting
    ? cellAtoms.map((at) => ({ key: 'cnt:' + pointKey(at.r, a, zScale), at: at.r, label: weightLabel(at.weight) }))
    : []
  for (let pass = 0; pass < 8; pass++) {
    const nextCounting = opts.showCounting
      ? placeCountingLabels(rawCountingAtoms, rawCenter, rotZ, settledRadius, a)
      : []
    const avoidItems: { readonly pos: Vec3; readonly labelLen: number }[] = nextCounting.map((c) => ({
      pos: c.pos,
      labelLen: c.label.length
    }))
    const nextPlaced: { readonly spec: PendingLabel; readonly pos: Vec3 }[] = []
    let maxR = baseRadius
    for (const c of nextCounting) {
      maxR = Math.max(maxR, norm3(sub3(c.pos, rawCenter)) + 0.16 * a)
    }
    for (const item of pending) {
      const pos = chooseClearPointAmongSegments(
        item.segments,
        rawCenter,
        rotZ,
        settledRadius,
        a,
        avoidItems,
        item.label.length
      )
      avoidItems.push({ pos, labelLen: item.label.length })
      maxR = Math.max(maxR, norm3(sub3(pos, rawCenter)) + 0.16 * a)
      nextPlaced.push({ spec: item, pos })
    }
    placedCounting = nextCounting
    placedDynamic = nextPlaced
    if (maxR <= settledRadius + 1e-6 * a) break
    settledRadius = maxR
  }
  for (const { spec, pos } of placedDynamic) {
    points.push({
      id: spec.id,
      at: pos,
      label: spec.label,
      color: spec.color,
      labelBold: spec.labelBold,
      ...(spec.quantity ? { quantity: spec.quantity } : {}),
      pickable: false
    })
  }

  // Conteggio nella cella convenzionale (pesi ⅛, ¼, ½, 1)
  if (opts.showCounting) {
    for (const c of placedCounting) {
      points.push({
        id: c.key,
        at: c.pos,
        label: c.label,
        color: TOKENS.text,
        labelBold: false,
        pickable: false
      })
    }
  }

  // Raggio della scena definitivo (coerente con quello usato dal posizionamento)
  let radius = settledRadius
  for (const pt of points) {
    radius = Math.max(radius, norm3(sub3(pt.at, rawCenter)) + 0.16 * a)
  }

  const rz = (p: Vec3): Vec3 => rotateAboutZ(p, rawCenter, rotZ)

  return {
    scene: {
      spheres: [...spheresMap.values()].map((sp) => ({ ...sp, center: rz(sp.center) })),
      segments: segments.map((sg) => ({ ...sg, from: rz(sg.from), to: rz(sg.to) })),
      vectors: vectors.map((v) => ({ ...v, from: v.from ? rz(v.from) : undefined, to: rz(v.to) })),
      polyhedra: polyhedra.map((po) => ({ ...po, faces: po.faces.map((f) => f.map(rz)) })),
      points: points.map((pt) => ({ ...pt, at: rz(pt.at) }))
    },
    frame: { center: rawCenter, radius },
    pickedBasisIndex
  }
}

// ─── Vista 2: «Che cosa resta uguale» — Test «È di Bravais?» ────────────────

export type BravaisVerdictKind = 'match' | 'speciesMismatch' | 'orientationMismatch' | 'farMismatch'

export interface BravaisTestAnalysis {
  readonly isBravais: boolean
  readonly sourceCenter: Vec3
  readonly sourceBasisIdx: number
  readonly sourceSpecies: string
  readonly targetCenter: Vec3
  readonly targetBasisIdx: number
  readonly targetSpecies: string
  readonly targetIsSameSublattice: boolean
  readonly sourceNeighbors: readonly CoordinationNeighbor[]
  readonly targetNeighbors: readonly CoordinationNeighbor[]
  readonly matchedTips: number
  readonly totalTips: number
  readonly tipMatches: readonly boolean[]
  readonly verdict: BravaisVerdictKind
  readonly shiftVector: Vec3
}

function sameSpeciesAndPos(aPos: Vec3, aSp: string, bPos: Vec3, bSp: string, tol: number): boolean {
  return aSp === bSp && norm3(sub3(aPos, bPos)) <= tol
}

export function analyzeBravaisTest(
  analysis: StructureAnalysis,
  targetKind: BravaisTargetKind,
  pickedTargetKey: string | null
): BravaisTestAnalysis {
  const { structure, kind, aDisplay: a } = analysis
  const c = structure.c
  const isHex = structure.system === 'hexagonal'
  const zScale = isHex ? c : a

  const cellAtoms = atomsInConventionalCell(structure).atoms
  // Origine di riferimento per l'intorno A
  const sourceCenter: Vec3 =
    kind === 'diamond' || kind === 'zincblende' || kind === 'sc-quarter'
      ? [0, 0, 0]
      : kind === 'nacl' || kind === 'cscl' || kind === 'bcc' || kind === 'sc-half-fcc'
        ? [0, 0, 0]
        : [0, 0, 0]
  const sourceBasisIdx = 0
  const sourceSpecies = structure.basis[0].species
  const sourceNeighbors = coordinationNeighborsFor(structure, kind, sourceBasisIdx)

  // Scelta dell'atomo bersaglio
  let defaultTarget: Vec3
  if (targetKind === 'basis' && structure.basis.length > 1) {
    defaultTarget = fromFractional3D(structure.lattice, structure.basis[1].frac)
    if (kind === 'wurtzite' || kind === 'wurtzite-same') {
      // Sceglie il vicino assiale N in 00u per confrontare direttamente i due siti
      defaultTarget = fromFractional3D(structure.lattice, structure.basis[2].frac)
    }
  } else {
    // Un altro punto del reticolo equivalente (es. a₁, oppure centro faccia ½½0 in FCC, o [a,0,0] in SC/Hex)
    defaultTarget = isHex
      ? structure.lattice.a1
      : analysis.input.lattice === 'fcc'
        ? [0.5 * a, 0.5 * a, 0]
        : [a, 0, 0]
  }

  let targetCenter = defaultTarget
  if (pickedTargetKey) {
    const found = cellAtoms.find((at) => 'at:' + pointKey(at.r, a, zScale) === pickedTargetKey)
    if (found && norm3(sub3(found.r, sourceCenter)) > 1e-4 * a) {
      targetCenter = found.r
    }
  }

  const targetBasisIdx = identifyBasisIndex(structure, targetCenter)
  const targetSpecies = structure.basis[targetBasisIdx].species
  const targetNeighbors = coordinationNeighborsFor(structure, kind, targetBasisIdx)

  // Verifica le punte traslate contro tutti gli atomi reali attorno a targetCenter
  const maxR = Math.max(...sourceNeighbors.map((v) => norm3(v.r)), a) * 1.15
  const nearby = atomsInSphere(structure, maxR, targetCenter)
  const tol = 1e-4 * a

  const tipMatches = sourceNeighbors.map((sv) => {
    const landedPos = add3(targetCenter, sv.r)
    return nearby.some((cand) => sameSpeciesAndPos(cand.r, cand.species, landedPos, sv.species, tol))
  })
  const matchedTips = tipMatches.filter(Boolean).length
  const totalTips = sourceNeighbors.length

  // La traslazione targetCenter - sourceCenter appartiene al reticolo di Bravais della struttura?
  const shiftVector = sub3(targetCenter, sourceCenter)
  const tFrac = toFractional3D(structure.lattice, shiftVector)
  const nearInt = (x: number): boolean => Math.abs(x - Math.round(x)) < 1e-5
  const isPointLatticeTranslation = nearInt(tFrac[0]) && nearInt(tFrac[1]) && nearInt(tFrac[2])

  const targetIsSameSublattice = isPointLatticeTranslation || (analysis.isBravais && targetSpecies === sourceSpecies)

  let verdict: BravaisVerdictKind
  if (targetSpecies !== sourceSpecies) {
    verdict = 'speciesMismatch'
  } else if (matchedTips === totalTips) {
    // Controlla anche la struttura globale rispetto a quella traslazione
    const shiftedMatchesAll = structure.basis.every((b) => {
      const moved = b.frac.map((x, i) => x + tFrac[i])
      return structure.basis.some(
        (b2) => b2.species === b.species && moved.every((m, i) => nearInt(m - b2.frac[i]))
      )
    })
    verdict = shiftedMatchesAll ? 'match' : 'farMismatch'
  } else {
    verdict = 'orientationMismatch'
  }

  return {
    isBravais: analysis.isBravais,
    sourceCenter,
    sourceBasisIdx,
    sourceSpecies,
    targetCenter,
    targetBasisIdx,
    targetSpecies,
    targetIsSameSublattice,
    sourceNeighbors,
    targetNeighbors,
    matchedTips,
    totalTips,
    tipMatches,
    verdict,
    shiftVector
  }
}

export function buildBravaisTestScene(
  analysis: StructureAnalysis,
  test: BravaisTestAnalysis,
  progress: number
): { readonly scene: CrystalScene3D; readonly frame: { readonly center: Vec3; readonly radius: number } } {
  const { structure, aDisplay: a } = analysis
  const c = structure.c
  const isHex = structure.system === 'hexagonal'
  const zScale = isHex ? c : a
  const cellAtoms = atomsInConventionalCell(structure).atoms

  const spheresMap = new Map<string, Sphere3D>()
  const addSphere = (pos: Vec3, bIdx: number, opacity: number, highlighted: boolean, pickable: boolean): void => {
    const id = 'at:' + pointKey(pos, a, zScale)
    if (spheresMap.has(id)) {
      const prev = spheresMap.get(id)!
      spheresMap.set(id, {
        ...prev,
        opacity: Math.max(prev.opacity ?? 1, opacity),
        highlighted: prev.highlighted || highlighted,
        pickable: prev.pickable || pickable
      })
      return
    }
    const { species, radius } = atomSpeciesTone(analysis, bIdx, false)
    spheresMap.set(id, {
      id,
      center: pos,
      radius,
      species,
      opacity,
      highlighted,
      pickable
    })
  }

  for (const at of cellAtoms) {
    const bIdx = identifyBasisIndex(structure, at.r)
    const isSrc = norm3(sub3(at.r, test.sourceCenter)) < 1e-4 * a
    const isTgt = norm3(sub3(at.r, test.targetCenter)) < 1e-4 * a
    addSphere(at.r, bIdx, isSrc || isTgt ? 1 : 0.72, isSrc || isTgt, !isSrc)
  }

  // Assicura la presenza degli atomi vicini della stella sorgente e di destinazione
  for (const sv of test.sourceNeighbors) {
    const p = add3(test.sourceCenter, sv.r)
    addSphere(p, identifyBasisIndex(structure, p), 0.78, false, false)
  }
  for (const tv of test.targetNeighbors) {
    const p = add3(test.targetCenter, tv.r)
    addSphere(p, identifyBasisIndex(structure, p), 0.65, false, false)
  }

  const segments: Segment3D[] = []
  const cellPoly = parallelepiped(structure.cell)
  for (const e of polyhedronEdges(cellPoly, a, zScale)) {
    segments.push({
      id: 'cell-' + e.id,
      from: e.from,
      to: e.to,
      color: QUANTITIES.a.color,
      width: 1.25,
      opacity: 0.55,
      quantity: 'a'
    })
  }

  // Stella di partenza attorno a A
  test.sourceNeighbors.forEach((sv, idx) => {
    const p = add3(test.sourceCenter, sv.r)
    segments.push({
      id: `src-star-${idx}`,
      from: test.sourceCenter,
      to: p,
      color: QUANTITIES.a.color,
      width: 2.3,
      opacity: 0.85,
      quantity: 'a'
    })
  })

  // Stella reale attorno al bersaglio (tenue tratteggiata per confronto)
  test.targetNeighbors.forEach((tv, idx) => {
    const p = add3(test.targetCenter, tv.r)
    segments.push({
      id: `tgt-star-${idx}`,
      from: test.targetCenter,
      to: p,
      color: TOKENS.muted,
      width: 1.3,
      dashed: true,
      opacity: 0.55
    })
  })

  // Stella copiata che trasla da A al bersaglio
  const curCenter = add3(test.sourceCenter, scale3(test.shiftVector, progress))
  const settled = progress >= 0.999

  test.sourceNeighbors.forEach((sv, idx) => {
    const tip = add3(curCenter, sv.r)
    const tipOk = settled ? test.tipMatches[idx] && test.targetSpecies === test.sourceSpecies : true
    segments.push({
      id: `copy-star-${idx}`,
      from: curCenter,
      to: tip,
      color: settled && !tipOk ? TOKENS.muted : TOKENS.text,
      width: settled && !tipOk ? 1.9 : 2.8,
      dashed: settled && !tipOk,
      opacity: settled && !tipOk ? 0.72 : 0.96
    })
  })

  const vectors: Vector3D[] = [
    {
      id: 'trans-vec',
      from: test.sourceCenter,
      to: test.targetCenter,
      color: TOKENS.textSoft,
      width: 1.8,
      opacity: 0.85
    }
  ]

  const points: Point3D[] = [
    {
      id: 'lbl-src',
      at: test.sourceCenter,
      label: test.sourceSpecies,
      color: QUANTITIES.a.color,
      labelBold: true,
      pickable: false
    },
    {
      id: 'lbl-tgt',
      at: test.targetCenter,
      label: test.targetSpecies + (test.targetSpecies === test.sourceSpecies ? "'" : ''),
      color: TOKENS.text,
      labelBold: true,
      pickable: false
    }
  ]

  const rawCenter: Vec3 = isHex ? fromFractional3D(structure.lattice, [0.5, 0.5, 0.5]) : [a / 2, a / 2, a / 2]
  let radius = isHex ? Math.hypot(a, c / 2) * 1.15 : a * 1.25
  for (const sp of spheresMap.values()) {
    radius = Math.max(radius, norm3(sub3(sp.center, rawCenter)) + sp.radius + 0.16 * a)
  }
  for (const sg of segments) {
    radius = Math.max(radius, norm3(sub3(sg.from, rawCenter)) + 0.14 * a, norm3(sub3(sg.to, rawCenter)) + 0.14 * a)
  }

  const rotZ = DEFAULT_VIEW.azimuth - VIEW_AZIMUTH[analysis.input.lattice]
  const rz = (p: Vec3): Vec3 => rotateAboutZ(p, rawCenter, rotZ)

  return {
    scene: {
      spheres: [...spheresMap.values()].map((sp) => ({ ...sp, center: rz(sp.center) })),
      segments: segments.map((sg) => ({ ...sg, from: rz(sg.from), to: rz(sg.to) })),
      vectors: vectors.map((v) => ({ ...v, from: v.from ? rz(v.from) : undefined, to: rz(v.to) })),
      points: points.map((pt) => ({ ...pt, at: rz(pt.at) }))
    },
    frame: { center: rawCenter, radius }
  }
}

// ─── Vista 2: «Che cosa resta uguale» — Centro di inversione ─────────────────

export interface InversionClusterAtom {
  readonly id: string
  readonly r: Vec3
  readonly invertedR: Vec3
  readonly basisIdx: number
  readonly speciesName: string
  readonly landsOnSite: boolean
  readonly landsOnSameSpecies: boolean
}

export interface InversionTestAnalysis {
  readonly hasInversionCenter: boolean
  readonly center: Vec3
  readonly isBondMidpoint: boolean
  readonly atoms: readonly InversionClusterAtom[]
  readonly bonds: readonly (readonly [number, number])[]
  readonly geometryPreserved: boolean
  readonly speciesSwapped: boolean
}

export function analyzeInversionTest(analysis: StructureAnalysis): InversionTestAnalysis {
  const { structure, kind, aDisplay: a, inversion } = analysis
  const P = inversion.center
  const tol = 1e-4 * a

  // Seleziona un cluster locale chiuso (o rappresentativo) attorno al centro P
  let searchR = 0.72 * a
  if (kind === 'diamond' || kind === 'zincblende') searchR = 0.62 * a
  else if (kind === 'nacl' || kind === 'cscl' || kind === 'bcc' || kind === 'sc-half-fcc') searchR = 0.92 * a
  else if (kind === 'sc' || kind === 'fcc' || kind === 'hex' || kind === 'hcp' || kind === 'hcp-diff') searchR = 1.05 * a
  else if (kind === 'wurtzite' || kind === 'wurtzite-same') searchR = 0.85 * structure.c

  const rawAtoms = atomsInSphere(structure, searchR, P)
  const allRef = atomsInSphere(structure, searchR * 1.45 + 0.5 * a, P)

  // Includi anche gli eventuali siti di destinazione 2P - r presenti nel cristallo per il riferimento
  const clusterAtoms: InversionClusterAtom[] = rawAtoms.map((at, idx) => {
    const inv = sub3(scale3(P, 2), at.r)
    const hit = allRef.find((c) => norm3(sub3(c.r, inv)) <= tol)
    return {
      id: `inv-at-${idx}`,
      r: at.r,
      invertedR: inv,
      basisIdx: at.basisIndex,
      speciesName: at.species,
      landsOnSite: !!hit,
      landsOnSameSpecies: !!hit && hit.species === at.species
    }
  })

  // Legami interni al cluster per mostrare il ribaltamento dei tetraedri / intorni
  const maxBond =
    kind === 'diamond' || kind === 'zincblende' || kind === 'sc-quarter'
      ? 0.48 * a
      : kind === 'wurtzite' || kind === 'wurtzite-same'
        ? 0.76 * a
        : kind === 'nacl'
          ? 0.55 * a
          : kind === 'cscl' || kind === 'bcc'
            ? 0.9 * a
            : 1.05 * a
  const minBond = 0.15 * a
  const bonds: [number, number][] = []
  for (let i = 0; i < clusterAtoms.length; i++) {
    for (let j = i + 1; j < clusterAtoms.length; j++) {
      const d = norm3(sub3(clusterAtoms[i].r, clusterAtoms[j].r))
      if (d >= minBond && d <= maxBond) bonds.push([i, j])
    }
  }

  const geometryPreserved = clusterAtoms.every((at) => at.landsOnSite)
  const speciesSwapped = geometryPreserved && !clusterAtoms.every((at) => at.landsOnSameSpecies)

  return {
    hasInversionCenter: inversion.has,
    center: P,
    isBondMidpoint: inversion.isBondMidpoint,
    atoms: clusterAtoms,
    bonds,
    geometryPreserved,
    speciesSwapped
  }
}

export function buildInversionTestScene(
  analysis: StructureAnalysis,
  inv: InversionTestAnalysis,
  progress: number,
  inversionActive: boolean
): { readonly scene: CrystalScene3D; readonly frame: { readonly center: Vec3; readonly radius: number } } {
  const { structure, aDisplay: a } = analysis
  const c = structure.c
  const isHex = structure.system === 'hexagonal'
  const zScale = isHex ? c : a
  const t = inversionActive ? progress : 0

  const spheresMap = new Map<string, Sphere3D>()
  const segments: Segment3D[] = []

  // Cella convenzionale di sfondo
  const cellPoly = parallelepiped(structure.cell)
  for (const e of polyhedronEdges(cellPoly, a, zScale)) {
    segments.push({
      id: 'cell-' + e.id,
      from: e.from,
      to: e.to,
      color: QUANTITIES.a.color,
      width: 1.15,
      opacity: 0.4,
      quantity: 'a'
    })
  }

  // Siti originali fissi (riferimento attenuato)
  inv.atoms.forEach((at, idx) => {
    const { species, radius } = atomSpeciesTone(analysis, at.basisIdx, false)
    spheresMap.set(`ref-${idx}`, {
      id: `ref-${idx}`,
      center: at.r,
      radius,
      species,
      opacity: t > 0.05 ? 0.34 : 0.95,
      pickable: false
    })
  })

  inv.bonds.forEach(([i, j], idx) => {
    segments.push({
      id: `ref-bond-${idx}`,
      from: inv.atoms[i].r,
      to: inv.atoms[j].r,
      color: TOKENS.muted,
      width: 1.3,
      dashed: true,
      opacity: t > 0.05 ? 0.4 : 0.8
    })
  })

  // Atomi e legami in inversione: r(t) = r + t*(2P - 2r) = (1-t)*r + t*(2P - r)
  if (t > 0.001) {
    const movedPos: Vec3[] = inv.atoms.map((at) => [
      at.r[0] + (at.invertedR[0] - at.r[0]) * t,
      at.r[1] + (at.invertedR[1] - at.r[1]) * t,
      at.r[2] + (at.invertedR[2] - at.r[2]) * t
    ])

    const settled = t >= 0.999
    inv.atoms.forEach((at, idx) => {
      const { species, radius } = atomSpeciesTone(analysis, at.basisIdx, false)
      const mismatch = settled && (!at.landsOnSite || !at.landsOnSameSpecies)
      spheresMap.set(`mov-${idx}`, {
        id: `mov-${idx}`,
        center: movedPos[idx],
        radius: radius * (mismatch ? 0.82 : 0.94),
        species,
        opacity: 0.92,
        highlighted: mismatch,
        pickable: false
      })
    })

    inv.bonds.forEach(([i, j], idx) => {
      const bothMatch =
        settled &&
        inv.atoms[i].landsOnSameSpecies &&
        inv.atoms[j].landsOnSameSpecies
      segments.push({
        id: `mov-bond-${idx}`,
        from: movedPos[i],
        to: movedPos[j],
        color: settled && !bothMatch ? TOKENS.textSoft : TOKENS.text,
        width: settled && !bothMatch ? 1.9 : 2.4,
        dashed: settled && !bothMatch,
        opacity: 0.95
      })
    })
  }

  const points: Point3D[] = [
    {
      id: 'inv-center-P',
      at: inv.center,
      label: 'P',
      color: QUANTITIES.a.color,
      labelBold: true,
      pickable: false
    }
  ]

  const rawCenter = inv.center
  let radius = isHex ? Math.hypot(a, c / 2) * 1.05 : a * 1.1
  for (const sp of spheresMap.values()) {
    radius = Math.max(radius, norm3(sub3(sp.center, rawCenter)) + sp.radius + 0.16 * a)
  }
  for (const sg of segments) {
    radius = Math.max(radius, norm3(sub3(sg.from, rawCenter)) + 0.12 * a, norm3(sub3(sg.to, rawCenter)) + 0.12 * a)
  }

  const rotZ = DEFAULT_VIEW.azimuth - VIEW_AZIMUTH[analysis.input.lattice]
  const rz = (p: Vec3): Vec3 => rotateAboutZ(p, rawCenter, rotZ)

  return {
    scene: {
      spheres: [...spheresMap.values()].map((sp) => ({ ...sp, center: rz(sp.center) })),
      segments: segments.map((sg) => ({ ...sg, from: rz(sg.from), to: rz(sg.to) })),
      points: points.map((pt) => ({ ...pt, at: rz(pt.at) }))
    },
    frame: { center: rawCenter, radius }
  }
}

/**
 * Calcola i riquadri 2D proiettati sullo schermo per tutti i `Point3D` nella vista iniziale
 * (DEFAULT_VIEW = { azimuth: 0.42, polar: 1.12 } di `CrystalViewer3D.tsx`): usato dai test per
 * garantire l'assenza di sovrapposizioni tra etichette 3D.
 */
export function projectSceneLabels2D(
  scene: CrystalScene3D,
  frame: { readonly center: Vec3; readonly radius: number },
  viewport: { readonly w: number; readonly h: number }
): readonly { readonly id: string; readonly label: string; readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number }[] {
  const az = DEFAULT_VIEW.azimuth
  const pol = DEFAULT_VIEW.polar
  const camRight: Vec3 = [-Math.sin(az), Math.cos(az), 0]
  const camUp: Vec3 = [-Math.cos(pol) * Math.cos(az), -Math.cos(pol) * Math.sin(az), Math.sin(pol)]
  const halfH = frame.radius * 1.12
  const wpp = (2 * halfH) / viewport.h
  const cx = viewport.w / 2
  const cy = viewport.h / 2

  return (scene.points ?? []).map((pt) => {
    const labelPos = add3(pt.at, add3(scale3(camUp, 11 * wpp), scale3(camRight, 9 * wpp)))
    const d = sub3(labelPos, frame.center)
    const sx = cx + dot3(d, camRight) / wpp
    const sy = cy - dot3(d, camUp) / wpp
    const { halfW, halfH } = estimateLabelHalfBox(pt.label.length)
    return {
      id: pt.id,
      label: pt.label,
      x0: sx - halfW,
      x1: sx + halfW,
      y0: sy - halfH,
      y1: sy + halfH
    }
  })
}

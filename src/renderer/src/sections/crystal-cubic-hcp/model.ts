/**
 * Calcoli e adattatori di scena per «Reticoli cubici ed esagonale compatto» (incarico 21).
 * Solo funzioni pure: la fisica viene da `physics/lattice.ts` e `physics/structures.ts`;
 * qui stanno l'analisi dei gusci per la vista, l'impilamento ABAB/ABCABC con il cubo
 * FCC orientato lungo [111] e gli adattatori verso `CrystalViewer3D`.
 */
import {
  add3,
  atomsInConventionalCell,
  atomsInHexagonalPrism,
  bravaisLattice3D,
  buildStructure,
  cellAnglesValid,
  cellVolume3D,
  constrainCellParams,
  contactRadius,
  coordinationShell,
  coordinationShells,
  COORDINATION_TOLERANCE,
  fromFractional3D,
  hexagonalLattice,
  hexagonalPrism,
  norm3,
  packingFraction,
  parallelepiped,
  primitiveAngles,
  scale3,
  sub3,
  toFractional3D,
  type Centering,
  type ConvexPolyhedron,
  type CoordinationNeighbor,
  type CrystalStructure,
  type CrystalSystem,
  type Lattice3D,
  type Vec3
} from '../../physics'
import { formatNumber } from '../../ui/format'
import { DERIVED_TONES, QUANTITIES, TOKENS, type SpeciesId } from '../../ui/theme'
import type { CrystalScene3D, Point3D, Polyhedron3D, Segment3D, Sphere3D, Vector3D } from '../../viz/CrystalViewer3D'
import type { Bravais14Defaults, LayerLetter, StructureKind } from './manifest'

const DEG = Math.PI / 180

export interface CountingSummary {
  readonly total: number
  readonly vertex: number
  readonly edge: number
  readonly face: number
  readonly interior: number
  /** Vero se la cella mostrata è il prisma esagonale (pesi d'angolo ⅙, ½, 1), falso per il cubo (⅛, ¼, ½, 1). */
  readonly isHexPrism: boolean
}

export interface ShellSummary {
  readonly count: number
  readonly distances: readonly { readonly distance: number; readonly distanceOverA: number; readonly count: number }[]
}

export interface StructureAnalysis {
  readonly kind: StructureKind
  readonly structure: CrystalStructure
  readonly aDisplay: number
  readonly cOverA: number
  readonly rFactor: number
  readonly rContact: number
  readonly rContactOverA: number
  readonly rCurrent: number
  readonly fContact: number
  readonly fCurrent: number
  readonly omega: number
  readonly omegaOverA3: number
  readonly cellVolume: number
  readonly cellVolumeOverA3: number
  readonly primitivePoints: number
  readonly conventionalCounting: CountingSummary
  readonly primitiveAngleDeg: number
  readonly firstShell: ShellSummary
  readonly secondShell: { readonly count: number; readonly distance: number; readonly distanceOverA: number } | null
  readonly isBravais: boolean
}

/** Chiave stabile in dodicesimi di `(unit, unit, zUnit)` (rappresenta ½, ⅓, ⅔, ¼, ¾, ⅙ senza churn su c/a). */
export function pointKey(v: Vec3, unit: number, zUnit = unit): string {
  const scales: readonly [number, number, number] = [unit, unit, zUnit]
  return v.map((x, i) => Math.round((x / scales[i]) * 12) + 0).join(',')
}

/** Angoli di contatto / impacchettamento tra i vettori primitivi (tabella r. 848–873 e §9). */
export function characteristicPrimitiveAngleDeg(kind: StructureKind, l: Lattice3D): number {
  const ang = primitiveAngles(l)
  if (kind === 'hex' || kind === 'hcp') return ang.gamma / DEG
  return ang.alpha / DEG
}

/** Analisi completa del reticolo/struttura corrente usando `physics/structures.ts`. */
export function analyzeStructure(
  kind: StructureKind,
  aDisplay: number,
  cOverA: number,
  rFactor: number
): StructureAnalysis {
  const structure = buildStructure(kind, aDisplay, kind === 'hex' || kind === 'hcp' ? { cOverA } : {})
  const rContact = contactRadius(structure)
  const fContact = packingFraction(structure)
  const fCurrent = fContact * rFactor ** 3
  const omega = cellVolume3D(structure.lattice)
  const a3 = aDisplay ** 3

  const isHex = kind === 'hex' || kind === 'hcp'
  const cellCount = isHex ? atomsInHexagonalPrism(structure) : atomsInConventionalCell(structure)
  const byPos = { vertex: 0, edge: 0, face: 0, interior: 0 }
  for (const at of cellCount.atoms) byPos[at.position]++

  const cellVolume = isHex ? 3 * omega : cellVolume3D(structure.cell)

  const first = coordinationShell(structure, 0, COORDINATION_TOLERANCE)
  const shells = coordinationShells(structure, 0, 8)
  const next = shells.find((sh) => sh.distance > first.maxDistance * (1 + 1e-6))

  return {
    kind,
    structure,
    aDisplay,
    cOverA: structure.c / aDisplay,
    rFactor,
    rContact,
    rContactOverA: rContact / aDisplay,
    rCurrent: rFactor * rContact,
    fContact,
    fCurrent,
    omega,
    omegaOverA3: omega / a3,
    cellVolume,
    cellVolumeOverA3: cellVolume / a3,
    primitivePoints: structure.basis.length,
    conventionalCounting: {
      total: Math.round(cellCount.total * 1e6) / 1e6,
      ...byPos,
      isHexPrism: isHex
    },
    primitiveAngleDeg: characteristicPrimitiveAngleDeg(kind, structure.lattice),
    firstShell: {
      count: first.count,
      distances: first.distances.map((d) => ({
        distance: d.distance,
        distanceOverA: d.distance / aDisplay,
        count: d.count
      }))
    },
    secondShell: next
      ? {
          count: next.count,
          distance: next.distance,
          distanceOverA: next.distance / aDisplay
        }
      : null,
    isBravais: kind !== 'hcp'
  }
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

function polyhedronEdgesFractional(p: ConvexPolyhedron, cell: Lattice3D): { id: string; from: Vec3; to: Vec3 }[] {
  const seen = new Set<string>()
  const out: { id: string; from: Vec3; to: Vec3 }[] = []
  for (const f of p.faces) {
    for (let i = 0; i < f.vertices.length; i++) {
      const from = p.vertices[f.vertices[i]]
      const to = p.vertices[f.vertices[(i + 1) % f.vertices.length]]
      const k1 = pointKey(toFractional3D(cell, from), 1)
      const k2 = pointKey(toFractional3D(cell, to), 1)
      const id = 'e:' + (k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1)
      if (seen.has(id)) continue
      seen.add(id)
      out.push({ id, from, to })
    }
  }
  return out
}

function polyhedronTo3D(id: string, p: ConvexPolyhedron, color: string, opacity: number, edgeWidth = 1.6): Polyhedron3D {
  return {
    id,
    faces: p.faces.map((f) => f.vertices.map((i) => p.vertices[i])),
    color,
    opacity,
    edgeColor: color,
    edgeWidth,
    quantity: 'a',
    pickable: false
  }
}

export interface CellSceneOptions {
  readonly showFirstNeighbors: boolean
  readonly showSecondNeighbors: boolean
  readonly showPrimitiveCell: boolean
  readonly showCounting: boolean
  readonly pickedKey: string | null
}

function weightLabel(weight: number): string {
  if (Math.abs(weight - 1) < 1e-6) return '1'
  if (Math.abs(weight - 0.5) < 1e-6) return '1/2'
  if (Math.abs(weight - 0.25) < 1e-6) return '1/4'
  if (Math.abs(weight - 1 / 6) < 1e-6) return '1/6'
  if (Math.abs(weight - 0.125) < 1e-6) return '1/8'
  return formatNumber(weight, 2)
}

function isVertexPosition(r: Vec3, a: number, kind: StructureKind): boolean {
  if (kind === 'sc' || kind === 'bcc' || kind === 'fcc') {
    return r.every((c) => Math.abs(c) < 1e-6 * a || Math.abs(c - a) < 1e-6 * a)
  }
  return true
}

function defaultPickedIndex(kind: StructureKind, atoms: readonly { r: Vec3; position: string }[], a: number): number {
  if (kind === 'bcc') {
    const i = atoms.findIndex((x) => x.position === 'interior')
    if (i >= 0) return i
  }
  if (kind === 'hcp') {
    const i = atoms.findIndex((x) => x.position === 'interior')
    if (i >= 0) return i
  }
  if (kind === 'fcc') {
    // centro della faccia inferiore (½ ½ 0): 8 vicini nella cella e 4 subito sotto
    const i = atoms.findIndex((x) => Math.abs(x.r[0] - a / 2) < 1e-5 && Math.abs(x.r[1] - a / 2) < 1e-5 && Math.abs(x.r[2]) < 1e-5)
    if (i >= 0) return i
  }
  const originIdx = atoms.findIndex((x) => norm3(x.r) < 1e-5 * a)
  return originIdx >= 0 ? originIdx : 0
}

// Rotazione di vista attorno all'asse z per evitare sovrapposizioni 2D fra le etichette 3D alla vista iniziale (azimut 0,42 rad)
const CELL_VIEW_AZIMUTH: Record<StructureKind, number> = {
  sc: 0.65,
  bcc: 0.65,
  fcc: 0.69,
  hex: 0.71,
  hcp: 0.66
}

// Posizioni frazionarie lungo a₁, a₂, a₃ per tenere le etichette dei vettori lontane dalle frazioni di conteggio
const VECTOR_LABEL_T: Record<StructureKind, readonly [number, number, number]> = {
  sc: [0.5, 0.5, 0.62],
  bcc: [0.6, 0.56, 0.5],
  fcc: [0.5, 0.42, 0.54],
  hex: [0.5, 0.5, 0.34],
  hcp: [0.5, 0.5, 0.62]
}

function rotateAboutZ(p: Vec3, center: Vec3, angle: number): Vec3 {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const dx = p[0] - center[0]
  const dy = p[1] - center[1]
  return [center[0] + dx * cos - dy * sin, center[1] + dx * sin + dy * cos, p[2]]
}

/** Costruisce la scena `CrystalScene3D` per la vista 1 («Cella e sfere»). */
export function buildCellScene(analysis: StructureAnalysis, opts: CellSceneOptions): { scene: CrystalScene3D; frame: { center: Vec3; radius: number } } {
  const { kind, structure, aDisplay: a, rFactor, rCurrent } = analysis
  const c = structure.c
  const isHex = kind === 'hex' || kind === 'hcp'
  const zScale = isHex ? c : a
  const cellCount = isHex ? atomsInHexagonalPrism(structure) : atomsInConventionalCell(structure)
  const cellAtoms = cellCount.atoms

  const sphereRadius = rFactor === 0 ? 0.042 * a : Math.max(0.036 * a, rCurrent)
  const anyNeighbors = opts.showFirstNeighbors || opts.showSecondNeighbors

  // atomo scelto per i vicini
  let centerIdx = opts.pickedKey ? cellAtoms.findIndex((at) => 'at:' + pointKey(at.r, a, zScale) === opts.pickedKey) : -1
  if (centerIdx < 0) centerIdx = defaultPickedIndex(kind, cellAtoms, a)
  const centerAtom = cellAtoms[centerIdx]
  const centerKey = 'at:' + pointKey(centerAtom.r, a, zScale)

  // determina l'indice nella base (0 o 1 per HCP)
  let basisIdx = 0
  if (kind === 'hcp' && Math.abs(centerAtom.r[2] - c / 2) < 1e-5 * a) basisIdx = 1

  const spheresMap = new Map<string, Sphere3D>()
  for (const at of cellAtoms) {
    const id = 'at:' + pointKey(at.r, a, zScale)
    let species: SpeciesId = 'same'
    if (kind === 'bcc' || kind === 'fcc') {
      species = isVertexPosition(at.r, a, kind) ? 'same' : 'A'
    } else if (kind === 'hcp') {
      species = Math.abs(at.r[2] - c / 2) < 1e-5 * a ? 'B' : 'A'
    }
    spheresMap.set(id, {
      id,
      center: at.r,
      radius: sphereRadius,
      species,
      opacity: 1,
      highlighted: anyNeighbors && id === centerKey,
      quantity: 'rAtom',
      pickable: true
    })
  }

  const segments: Segment3D[] = []
  const cellPoly = isHex ? hexagonalPrism(a, c) : parallelepiped(structure.cell)
  for (const e of polyhedronEdges(cellPoly, a, zScale)) {
    segments.push({
      id: 'cell-' + e.id,
      from: e.from,
      to: e.to,
      color: QUANTITIES.a.color,
      width: 1.35,
      opacity: opts.showPrimitiveCell ? 0.45 : 0.9,
      quantity: 'a'
    })
  }

  const addNeighborVecs = (prefix: string, vecs: readonly CoordinationNeighbor[], color: string, width: number, dashed: boolean): void => {
    vecs.forEach((v) => {
      const pos = add3(centerAtom.r, v.r)
      const sid = 'at:' + pointKey(pos, a, zScale)
      if (!spheresMap.has(sid)) {
        let species: SpeciesId = 'same'
        if (kind === 'hcp') {
          const zMod = ((pos[2] % c) + c) % c
          species = Math.abs(zMod - c / 2) < 1e-4 * a ? 'B' : 'A'
        } else if (kind === 'bcc' || kind === 'fcc') {
          const modA = (x: number): number => {
            const m = ((x % a) + a) % a
            return Math.min(m, Math.abs(m - a))
          }
          const isVert = modA(pos[0]) < 1e-4 * a && modA(pos[1]) < 1e-4 * a && modA(pos[2]) < 1e-4 * a
          species = isVert ? 'same' : 'A'
        }
        spheresMap.set(sid, {
          id: sid,
          center: pos,
          radius: sphereRadius,
          species,
          opacity: 0.48,
          quantity: 'rAtom',
          pickable: false
        })
      }
      segments.push({
        id: `${prefix}-${pointKey(pos, a, zScale)}`,
        from: centerAtom.r,
        to: pos,
        color,
        width,
        dashed,
        opacity: 0.95
      })
    })
  }

  if (opts.showFirstNeighbors) {
    const first = coordinationShell(structure, basisIdx, COORDINATION_TOLERANCE)
    addNeighborVecs('n1', first.neighbors, DERIVED_TONES.dSpacing.color, 2.2, false)
  }

  if (opts.showSecondNeighbors) {
    const first = coordinationShell(structure, basisIdx, COORDINATION_TOLERANCE)
    const shells = coordinationShells(structure, basisIdx, 8)
    const next = shells.find((sh) => sh.distance > first.maxDistance * (1 + 1e-6))
    if (next) {
      addNeighborVecs('n2', next.vectors, TOKENS.textSoft, 1.5, true)
    }
  }

  // cella primitiva: etichette a metà vettore (lontane dalle frazioni sui vertici/facce)
  const polyhedra: Polyhedron3D[] = []
  const vectors: Vector3D[] = []
  const points: Point3D[] = []
  if (opts.showPrimitiveCell) {
    const origin: Vec3 = kind === 'bcc' ? [a / 2, a / 2, a / 2] : [0, 0, 0]
    const primPoly = parallelepiped(structure.lattice, origin)
    polyhedra.push(polyhedronTo3D('prim-poly', primPoly, QUANTITIES.a.color, 0.14, 2.0))
    const vecEntries: readonly [string, string, Vec3, number][] = [
      ['a1', 'a_1', structure.lattice.a1, VECTOR_LABEL_T[kind][0]],
      ['a2', 'a_2', structure.lattice.a2, VECTOR_LABEL_T[kind][1]],
      ['a3', 'a_3', structure.lattice.a3, VECTOR_LABEL_T[kind][2]]
    ]
    for (const [tag, label, vec, t] of vecEntries) {
      vectors.push({ id: `vec-${tag}`, from: origin, to: add3(origin, vec), color: QUANTITIES.a.color, quantity: 'a' })
      points.push({
        id: `vec-lbl-${tag}`,
        at: add3(origin, scale3(vec, t)),
        label,
        color: QUANTITIES.a.color,
        labelBold: true,
        quantity: 'a',
        pickable: false
      })
    }
  }

  // etichette del conteggio
  if (opts.showCounting) {
    for (const at of cellAtoms) {
      points.push({
        id: 'cnt:' + pointKey(at.r, a, zScale),
        at: at.r,
        label: weightLabel(at.weight),
        color: TOKENS.text,
        labelBold: false,
        pickable: false
      })
    }
  }

  const hexRadius = Math.max(a * 1.38, Math.hypot(a, c / 2) + 0.48 * a)
  const frame = isHex
    ? { center: [0, 0, c / 2] as const, radius: hexRadius * (anyNeighbors ? 1.18 : 1) }
    : { center: [a / 2, a / 2, a / 2] as const, radius: a * (anyNeighbors || (opts.showPrimitiveCell && kind === 'bcc') ? 1.32 : 1.15) }

  // ruota attorno a z rispetto alla vista predefinita (0,42 rad) così le etichette 3D non si sovrappongono
  const rotZ = 0.42 - CELL_VIEW_AZIMUTH[kind]
  const rz = (p: Vec3): Vec3 => rotateAboutZ(p, frame.center, rotZ)

  return {
    scene: {
      spheres: [...spheresMap.values()].map((sp) => ({ ...sp, center: rz(sp.center) })),
      segments: segments.map((sg) => ({ ...sg, from: rz(sg.from), to: rz(sg.to) })),
      vectors: vectors.map((v) => ({ ...v, from: v.from ? rz(v.from) : undefined, to: rz(v.to) })),
      polyhedra: polyhedra.map((po) => ({ ...po, faces: po.faces.map((f) => f.map(rz)) })),
      points: points.map((pt) => ({ ...pt, at: rz(pt.at) }))
    },
    frame
  }
}

// ─── Vista 2: Impilamento ABAB / ABCABC e cubo FCC [111] ─────────────────────

export type StackingKind = 'incomplete' | 'hcp' | 'fcc' | 'mixed'

export interface StackingRecognition {
  readonly kind: StackingKind
  readonly period: number
  /** Vero se layers[1] === 'C' (serve a orientare il cubo FCC quando compare ACBA...). */
  readonly flippedBC: boolean
}

export function recognizeStacking(layers: readonly LayerLetter[]): StackingRecognition {
  if (layers.length < 3) return { kind: 'incomplete', period: 0, flippedBC: false }
  const isPeriod2 = layers[0] !== layers[1] && layers.every((l, i) => l === layers[i % 2])
  if (isPeriod2) return { kind: 'hcp', period: 2, flippedBC: false }
  const first3Distinct = new Set(layers.slice(0, 3)).size === 3
  const isPeriod3 = first3Distinct && layers.every((l, i) => l === layers[i % 3])
  if (isPeriod3) {
    // orientazione rispetto a layers[0] -> layers[1]: A->B normale, A->C invertito
    const cycle: Record<LayerLetter, LayerLetter> = { A: 'B', B: 'C', C: 'A' }
    const flipped = cycle[layers[0]] !== layers[1]
    return { kind: 'fcc', period: 3, flippedBC: flipped }
  }
  return { kind: 'mixed', period: 0, flippedBC: false }
}

/** Spostamenti frazionari nella base esagonale a 120° (eq. `hex`, r. 889). */
export function layerFracOffset(letter: LayerLetter): readonly [number, number] {
  switch (letter) {
    case 'A':
      return [0, 0]
    case 'B':
      return [2 / 3, 1 / 3]
    case 'C':
      return [1 / 3, 2 / 3]
  }
}

/**
 * Trasforma un punto del cubo FCC convenzionale `[0, a_cub]³` (con a_cub = √2·a) nel
 * sistema dello strato esagonale dove ẑ coincide con [111], `(0,0,0)` sta in A a z = 0,
 * il piano z = h cade su B (o C se `flippedBC`) e `(a_cub, a_cub, a_cub)` cade in A a z = 3h.
 */
export function fccCubePointInStack(vCub: Vec3, flippedBC = false): Vec3 {
  const s = flippedBC ? -1 : 1
  const e1: Vec3 = [(-s * 1) / Math.SQRT2, (s * 1) / Math.SQRT2, 0]
  const e2: Vec3 = [(-s * 1) / Math.sqrt(6), (-s * 1) / Math.sqrt(6), (s * 2) / Math.sqrt(6)]
  const e3: Vec3 = [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)]
  const dot = (u: Vec3, w: Vec3): number => u[0] * w[0] + u[1] * w[1] + u[2] * w[2]
  return [dot(vCub, e1), dot(vCub, e2), dot(vCub, e3)]
}

/** Vertici e spigoli del cubo convenzionale FCC lungo [111] (spigolo √2·a, diagonale √6·a). */
export function fccTiltedCubeEdges(a: number, baseZ: number, flippedBC = false): {
  readonly vertices: Vec3[]
  readonly edges: { readonly from: Vec3; readonly to: Vec3 }[]
  readonly diagonal: { readonly from: Vec3; readonly to: Vec3 }
  readonly atomPositions: Vec3[]
} {
  const aCub = Math.SQRT2 * a
  const mapV = (fx: number, fy: number, fz: number): Vec3 => {
    const p = fccCubePointInStack([fx * aCub, fy * aCub, fz * aCub], flippedBC)
    return [p[0], p[1], p[2] + baseZ]
  }
  const corners: readonly [number, number, number][] = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [1, 1, 1],
    [0, 1, 1]
  ]
  const vertices = corners.map(([x, y, z]) => mapV(x, y, z))
  const edgePairs: readonly [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ]
  const edges = edgePairs.map(([i, j]) => ({ from: vertices[i], to: vertices[j] }))
  const faceCenters: readonly [number, number, number][] = [
    [0.5, 0.5, 0],
    [0.5, 0, 0.5],
    [0, 0.5, 0.5],
    [0.5, 0.5, 1],
    [0.5, 1, 0.5],
    [1, 0.5, 0.5]
  ]
  const atomPositions = [...vertices, ...faceCenters.map(([x, y, z]) => mapV(x, y, z))]
  return {
    vertices,
    edges,
    diagonal: { from: vertices[0], to: vertices[6] },
    atomPositions
  }
}

export interface StackAtom {
  readonly id: string
  readonly layerIndex: number
  readonly letter: LayerLetter
  readonly center: Vec3
}

/** Genera le sfere a contatto degli strati impilati A/B/C. */
export function buildStackAtoms(layers: readonly LayerLetter[], a: number, cOverA: number): StackAtom[] {
  const lat = hexagonalLattice(a, cOverA * a)
  const h = (cOverA / 2) * a
  const out: StackAtom[] = []
  layers.forEach((letter, k) => {
    const [ox, oy] = layerFracOffset(letter)
    const rMax = letter === 'A' ? 1.05 * a : 1.22 * a
    for (let n1 = -2; n1 <= 2; n1++) {
      for (let n2 = -2; n2 <= 2; n2++) {
        const p2 = fromFractional3D(lat, [n1 + ox, n2 + oy, 0])
        if (Math.hypot(p2[0], p2[1]) <= rMax) {
          out.push({
            id: `st-${k}-${letter}-${n1}-${n2}`,
            layerIndex: k,
            letter,
            center: [p2[0], p2[1], k * h]
          })
        }
      }
    }
  })
  return out
}

function layerSpecies(letter: LayerLetter): SpeciesId {
  return letter === 'A' ? 'same' : letter === 'B' ? 'A' : 'B'
}

export function buildStackScene(
  layers: readonly LayerLetter[],
  a: number,
  cOverA: number
): { scene: CrystalScene3D; frame: { center: Vec3; radius: number }; recognition: StackingRecognition } {
  const recognition = recognizeStacking(layers)
  const effectiveCOverA = recognition.kind === 'fcc' ? Math.sqrt(8 / 3) : cOverA
  const h = (effectiveCOverA / 2) * a
  const stackAtoms = buildStackAtoms(layers, a, effectiveCOverA)
  const radius = a / 2

  const cube = recognition.kind === 'fcc' ? fccTiltedCubeEdges(a, 0, recognition.flippedBC) : null
  const isCubeAtom = (p: Vec3): boolean =>
    cube !== null && cube.atomPositions.some((q) => norm3(sub3(p, q)) < 1e-4 * a)

  const spheres: Sphere3D[] = stackAtoms.map((at) => ({
    id: at.id,
    center: at.center,
    radius,
    species: layerSpecies(at.letter),
    // sfere semitrasparenti in HCP/FCC così prisma esagonale e cubo FCC [111] restano ben visibili
    opacity: recognition.kind === 'fcc' ? (isCubeAtom(at.center) ? 0.72 : 0.36) : recognition.kind === 'hcp' ? 0.78 : 1,
    quantity: 'rAtom',
    pickable: false
  }))

  const segments: Segment3D[] = []
  const vectors: Vector3D[] = []

  if (recognition.kind === 'hcp') {
    const prism = hexagonalPrism(a, 2 * h)
    for (const e of polyhedronEdges(prism, a, 2 * h)) {
      segments.push({
        id: 'hcp-prism-' + e.id,
        from: e.from,
        to: e.to,
        color: QUANTITIES.a.color,
        width: 2.0,
        opacity: 1,
        quantity: 'a'
      })
    }
  }

  const maxZ = Math.max(2 * h, (layers.length - 1) * h, recognition.kind === 'fcc' ? 3 * h : 0)

  if (cube) {
    cube.edges.forEach((e, idx) => {
      segments.push({
        id: `fcc-cube-e-${idx}`,
        from: e.from,
        to: e.to,
        color: QUANTITIES.a.color,
        width: 2.5,
        opacity: 1,
        quantity: 'a'
      })
    })
    // la freccia [111] attraversa la diagonale del cubo e sporge sopra l'ultimo strato per non coprire le sfere
    vectors.push({
      id: 'fcc-diag-111',
      from: cube.diagonal.from,
      to: [0, 0, maxZ + 0.9 * a],
      color: DERIVED_TONES.dSpacing.color,
      label: '[111]',
      labelBold: false,
      width: 2.4,
      quantity: 'a'
    })
    // se ci sono solo 3 strati (ABC), mostra il vertice superiore in A (z = 3h) come sfera attenuata
    if (layers.length === 3) {
      spheres.push({
        id: 'fcc-top-ghost',
        center: cube.diagonal.to,
        radius,
        species: 'same',
        opacity: 0.35,
        pickable: false
      })
    }
  }

  const zMin = -radius
  const zMax = Math.max(maxZ + radius, cube ? maxZ + 1.05 * a : 0)
  const cz = (zMin + zMax) / 2
  let frameRadius = a * 1.65
  for (const sp of spheres) {
    const d = Math.hypot(sp.center[0], sp.center[1], sp.center[2] - cz) + sp.radius
    if (d > frameRadius) frameRadius = d
  }
  for (const sg of segments) {
    for (const pt of [sg.from, sg.to]) {
      const d = Math.hypot(pt[0], pt[1], pt[2] - cz)
      if (d > frameRadius) frameRadius = d
    }
  }
  for (const v of vectors) {
    for (const pt of [v.from ?? [0, 0, 0], v.to]) {
      const d = Math.hypot(pt[0], pt[1], pt[2] - cz) + (v.label ? 0.3 * a : 0)
      if (d > frameRadius) frameRadius = d
    }
  }

  return {
    scene: { spheres, segments, vectors },
    frame: { center: [0, 0, cz], radius: frameRadius * 1.02 },
    recognition
  }
}

// ─── Strumento: I 14 reticoli di Bravais (tabella r. 609–629) ─────────────────

export function buildBravais14Scene(
  system: CrystalSystem,
  centering: Centering,
  a: number,
  params: Bravais14Defaults,
  showPrimitive: boolean
): {
  readonly scene: CrystalScene3D
  readonly frame: { readonly center: Vec3; readonly radius: number }
  readonly valid: boolean
  readonly pointsPerCell: number
  readonly omegaOverA3: number
  readonly cellVolumeOverA3: number
} {
  const raw = {
    a,
    b: a * params.bRatio,
    c: a * params.cRatio,
    alpha: params.alphaDeg * DEG,
    beta: params.betaDeg * DEG,
    gamma: params.gammaDeg * DEG
  }
  const constrained = constrainCellParams(system, raw)
  const valid = cellAnglesValid(constrained)
  if (!valid) {
    return {
      scene: {},
      frame: { center: [a / 2, a / 2, a / 2], radius: a * 1.4 },
      valid: false,
      pointsPerCell: 1,
      omegaOverA3: 1,
      cellVolumeOverA3: 1
    }
  }

  const lat = bravaisLattice3D(system, centering, constrained)
  const convPoly = parallelepiped(lat.conventional)
  const segments: Segment3D[] = polyhedronEdgesFractional(convPoly, lat.conventional).map((e) => ({
    id: 'b14-' + e.id,
    from: e.from,
    to: e.to,
    color: QUANTITIES.a.color,
    width: 1.45,
    opacity: showPrimitive ? 0.45 : 0.92,
    quantity: 'a'
  }))

  const spheresMap = new Map<string, Sphere3D>()
  const r = 0.085 * a
  for (let i = 0; i <= 1; i++) {
    for (let j = 0; j <= 1; j++) {
      for (let k = 0; k <= 1; k++) {
        const pos = fromFractional3D(lat.conventional, [i, j, k])
        const id = `b14-v-${i}${j}${k}`
        spheresMap.set(id, { id, center: pos, radius: r, species: 'same', opacity: 1, pickable: false })
      }
    }
  }

  // punti di centratura (I: 1; F: 6 facce; C: 2 basi z=0 e z=1)
  const extraCenterings: Vec3[] = []
  if (centering === 'I') extraCenterings.push([0.5, 0.5, 0.5])
  else if (centering === 'F') {
    extraCenterings.push([0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5])
  } else if (centering === 'C') {
    extraCenterings.push([0.5, 0.5, 0], [0.5, 0.5, 1])
  }
  extraCenterings.forEach((f, idx) => {
    const pos = fromFractional3D(lat.conventional, f)
    const id = `b14-c-${idx}`
    spheresMap.set(id, { id, center: pos, radius: r, species: 'A', opacity: 1, pickable: false })
  })

  const polyhedra: Polyhedron3D[] = []
  const vectors: Vector3D[] = []
  if (showPrimitive) {
    const origin: Vec3 = centering === 'I' ? fromFractional3D(lat.conventional, [0.5, 0.5, 0.5]) : [0, 0, 0]
    const primPoly = parallelepiped(lat.primitive, origin)
    polyhedra.push(polyhedronTo3D('b14-prim', primPoly, QUANTITIES.a.color, 0.14, 2.0))
    vectors.push(
      { id: 'b14-a1', from: origin, to: add3(origin, lat.primitive.a1), color: QUANTITIES.a.color, label: 'a_1', quantity: 'a' },
      { id: 'b14-a2', from: origin, to: add3(origin, lat.primitive.a2), color: QUANTITIES.a.color, label: 'a_2', quantity: 'a' },
      { id: 'b14-a3', from: origin, to: add3(origin, lat.primitive.a3), color: QUANTITIES.a.color, label: 'a_3', quantity: 'a' }
    )
  }

  let cen: Vec3 = [0, 0, 0]
  for (const v of convPoly.vertices) cen = add3(cen, v)
  cen = scale3(cen, 1 / convPoly.vertices.length)
  let rad = 0
  for (const v of convPoly.vertices) rad = Math.max(rad, norm3(sub3(v, cen)))

  const omega = cellVolume3D(lat.primitive)
  const cellVol = cellVolume3D(lat.conventional)
  const a3 = a ** 3

  return {
    scene: {
      spheres: [...spheresMap.values()],
      segments,
      polyhedra,
      vectors
    },
    frame: { center: cen, radius: rad * 1.15 },
    valid: true,
    pointsPerCell: lat.pointsPerConventionalCell,
    omegaOverA3: omega / a3,
    cellVolumeOverA3: cellVol / a3
  }
}

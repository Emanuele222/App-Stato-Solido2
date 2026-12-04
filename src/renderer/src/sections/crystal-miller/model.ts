/**
 * Calcoli geometrici e fisici per «Direzioni e piani: indici di Miller»
 * (Cristallografia, dispensa §11, §12–§14). TypeScript puro: niente React né DOM.
 */
import {
  add2,
  add3,
  angleBetween3,
  cellAnglesValid,
  cellArea2D,
  classifyLattice2D,
  constrainCellParams,
  conventionalCell,
  cross3,
  directionFromPoints,
  directionPlaneNormalAngle,
  dot2,
  dot3,
  dSpacing2D,
  dSpacing3D,
  familyMembers,
  familyMultiplicity,
  fromFractional2D,
  fromFractional3D,
  gVector2D,
  gVector3D,
  lattice2D,
  latticePoints2D,
  millerFromIntercepts,
  norm2,
  norm3,
  normalize3,
  reduceToIntegers,
  scale2,
  scale3,
  scLattice,
  sub3,
  toFraction,
  toFractional3D,
  validAngleRange,
  type CrystalSystem,
  type Fraction,
  type Lattice2D,
  type Lattice2DKind,
  type Lattice3D,
  type Vec2,
  type Vec3
} from '../../physics'
import { formatNumber } from '../../ui/format'
import { QUANTITIES, TOKENS } from '../../ui/theme'
import type { CrystalScene3D, LineHandle3D, Point3D, Polygon3D, Segment3D, Sphere3D, Vector3D } from '../../viz/CrystalViewer3D'
import { FINITE_INTERCEPTS, HANDLE_EXTENT, HANDLE_INF_THRESHOLD, type Lattice2DParams, type NonCubicCellParams } from './manifest'

const DEG = Math.PI / 180
const TWO_PI = 2 * Math.PI

function gcd2(a: number, b: number): number {
  let x = Math.abs(Math.round(a))
  let y = Math.abs(Math.round(b))
  while (y !== 0) {
    const t = x % y
    x = y
    y = t
  }
  return x
}

export function gcd3(a: number, b: number, c: number): number {
  return gcd2(gcd2(a, b), c)
}

export function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x))
}

// ── Aggancio e formattazione di intercette e indici ──────────────────────────

/** Aggancia un valore trascinato in 3D a ±¼, ±⅓, ±½, ±1, ±2, ±3 o ∞ oltre la soglia. */
export function snapIntercept(raw: number): number {
  if (!Number.isFinite(raw) || Math.abs(raw) > HANDLE_INF_THRESHOLD) return Infinity
  let best = FINITE_INTERCEPTS[0]
  let bestDist = Infinity
  for (const cand of FINITE_INTERCEPTS) {
    const d = Math.abs(cand - raw)
    if (d < bestDist - 1e-12 || (Math.abs(d - bestDist) <= 1e-12 && raw >= 0 && cand > 0)) {
      bestDist = d
      best = cand
    }
  }
  return best
}

/** Indice in `FINITE_INTERCEPTS` più vicino a `x` (default 1 → indice 9). */
export function interceptIndex(x: number): number {
  if (!Number.isFinite(x)) return 9
  let bestIdx = 0
  let bestDist = Infinity
  FINITE_INTERCEPTS.forEach((v, i) => {
    const d = Math.abs(v - x)
    if (d < bestDist) {
      bestDist = d
      bestIdx = i
    }
  })
  return bestIdx
}

/** Intercette dai valori di (h, k, l): 1/h, 1/k, 1/l (0 → ∞). */
export function interceptsFromHkl(hkl: readonly [number, number, number]): readonly [number, number, number] {
  return hkl.map((v) => (v === 0 ? Infinity : 1 / v)) as unknown as readonly [number, number, number]
}

/** Testo compatto di un'intercetta: ½, −⅓, 1, 3, ∞. */
export function formatInterceptText(x: number): string {
  if (!Number.isFinite(x)) return '∞'
  const f = toFraction(x, 12)
  const sign = f.num < 0 ? '−' : ''
  const num = Math.abs(f.num)
  if (f.den === 1) return `${sign}${num}`
  if (num === 1 && f.den === 2) return `${sign}½`
  if (num === 1 && f.den === 3) return `${sign}⅓`
  if (num === 1 && f.den === 4) return `${sign}¼`
  if (num === 2 && f.den === 3) return `${sign}⅔`
  if (num === 3 && f.den === 4) return `${sign}¾`
  return `${sign}${num}/${f.den}`
}

/** Intercetta in TeX (\frac{1}{2}, -\frac{1}{3}, \infty). */
export function texIntercept(x: number): string {
  if (!Number.isFinite(x)) return '\\infty'
  return texFraction(toFraction(x, 12))
}

/** Frazione in TeX. */
export function texFraction(f: Fraction): string {
  if (f.num === 0) return '0'
  const sign = f.num < 0 ? '-' : ''
  const num = Math.abs(f.num)
  if (f.den === 1) return `${sign}${num}`
  return `${sign}\\frac{${num}}{${f.den}}`
}

/** Indici con barra combinante U+0304 per i negativi: (1̄02), [1̄1̄0], ⟨110⟩, {111}. */
export function formatIndicesText(indices: readonly number[], open = '(', close = ')'): string {
  const fmt = (n: number): string => {
    const r = Math.round(n) + 0
    if (r < 0) return String(-r).split('').map((ch) => `${ch}\u0304`).join('')
    return String(r)
  }
  const hasMultiDigit = indices.some((n) => Math.abs(Math.round(n)) >= 10)
  const sep = hasMultiDigit ? ' ' : ''
  return `${open}${indices.map(fmt).join(sep)}${close}`
}

/** Indici in TeX con \bar{…} per i negativi. */
export function texIndices(indices: readonly number[], open = '(', close = ')'): string {
  const fmt = (n: number): string => {
    const r = Math.round(n) + 0
    return r < 0 ? `\\bar{${-r}}` : String(r)
  }
  const hasMultiDigit = indices.some((n) => Math.abs(Math.round(n)) >= 10)
  const sep = hasMultiDigit ? '\\,' : ''
  return `${open}${indices.map(fmt).join(sep)}${close}`
}

/** Pedice compatto per d_{hkl} in TeX. */
export function texIndicesSubscript(indices: readonly number[]): string {
  return texIndices(indices, '', '')
}

// ── Molteplicità e sistemi cristallini ───────────────────────────────────────

function generalMultiplicity(system: CrystalSystem, indices: Vec3): number {
  if (system === 'cubic' || system === 'tetragonal' || system === 'orthorhombic' || system === 'hexagonal') {
    return familyMultiplicity(system, indices)
  }
  const [h, k, l] = indices
  const seen = new Set<string>()
  const add = (v: Vec3): void => {
    seen.add(`${v[0] + 0},${v[1] + 0},${v[2] + 0}`)
  }
  if (system === 'monoclinic') {
    // 2/m attorno all'asse b: (h,k,l), (-h,k,-l), (-h,-k,-l), (h,-k,l)
    add([h, k, l])
    add([-h, k, -l])
    add([-h, -k, -l])
    add([h, -k, l])
  } else {
    // triclino (-1): (h,k,l) e (-h,-k,-l); trigonale qui trattato per la cella generica
    add([h, k, l])
    add([-h, -k, -l])
  }
  return seen.size
}

/** Costruisce la cella 3D valida dai parametri di controllo. */
export function buildUnitCell(a: number, system: CrystalSystem, params: NonCubicCellParams): {
  readonly cell: Lattice3D
  readonly valid: boolean
  readonly b: number
  readonly c: number
  readonly alphaDeg: number
  readonly betaDeg: number
  readonly gammaDeg: number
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
  const range = validAngleRange(system)
  const inRange =
    !range ||
    ((range.angle === 'alpha' ? constrained.alpha : constrained.beta) > range.min + 1e-4 &&
      (range.angle === 'alpha' ? constrained.alpha : constrained.beta) < range.max - 1e-4)
  const valid = inRange && cellAnglesValid(constrained)
  if (!valid) {
    return {
      cell: scLattice(a),
      valid: false,
      b: a,
      c: a,
      alphaDeg: 90,
      betaDeg: 90,
      gammaDeg: 90
    }
  }
  return {
    cell: conventionalCell(constrained),
    valid: true,
    b: constrained.b,
    c: constrained.c,
    alphaDeg: constrained.alpha / DEG,
    betaDeg: constrained.beta / DEG,
    gammaDeg: constrained.gamma / DEG
  }
}

export interface MillerPlaneAnalysis {
  readonly mode: 'intercepts' | 'hkl'
  readonly intercepts: readonly [number, number, number]
  readonly reciprocals: readonly Fraction[]
  readonly multiplier: number
  readonly hkl: Vec3
  readonly valid: boolean
  readonly commonFactor: number
  readonly primitiveHkl: Vec3
  readonly system: CrystalSystem
  readonly a: number
  readonly b: number
  readonly c: number
  readonly alphaDeg: number
  readonly betaDeg: number
  readonly gammaDeg: number
  readonly cell: Lattice3D
  readonly cellValid: boolean
  readonly dSpacing: number | null
  readonly dPrimitive: number | null
  readonly angleToNormalDeg: number | null
  readonly planeMultiplicity: number | null
  readonly familyPreview: readonly Vec3[]
}

/** Analisi completa di un piano (hkl) e della cella corrente. */
export function analyzeMillerPlane(opts: {
  readonly mode: 'intercepts' | 'hkl'
  readonly intercepts: readonly [number, number, number]
  readonly hklInput: readonly [number, number, number]
  readonly a: number
  readonly system: CrystalSystem
  readonly cellParams: NonCubicCellParams
}): MillerPlaneAnalysis {
  const cellInfo = buildUnitCell(opts.a, opts.system, opts.cellParams)
  const usedIntercepts = opts.mode === 'intercepts' ? opts.intercepts : interceptsFromHkl(opts.hklInput)
  const miller = millerFromIntercepts(usedIntercepts, 12)
  const hkl: Vec3 = opts.mode === 'hkl' ? [opts.hklInput[0], opts.hklInput[1], opts.hklInput[2]] : miller.hkl
  const valid = hkl[0] !== 0 || hkl[1] !== 0 || hkl[2] !== 0
  const commonFactor = valid ? gcd3(hkl[0], hkl[1], hkl[2]) : 1
  const primitiveHkl: Vec3 = valid ? [hkl[0] / commonFactor, hkl[1] / commonFactor, hkl[2] / commonFactor] : [0, 0, 0]

  const dSpacing = valid ? dSpacing3D(cellInfo.cell, hkl) : null
  const dPrimitive = valid ? dSpacing3D(cellInfo.cell, primitiveHkl) : null
  const rawAngleDeg = valid ? (directionPlaneNormalAngle(cellInfo.cell, hkl) * 180) / Math.PI : null
  const angleToNormalDeg = rawAngleDeg === null ? null : Math.abs(rawAngleDeg) < 1e-7 ? 0 : rawAngleDeg

  const members =
    valid && (opts.system === 'cubic' || opts.system === 'tetragonal' || opts.system === 'orthorhombic' || opts.system === 'hexagonal')
      ? familyMembers(opts.system, hkl)
      : []
  const planeMultiplicity = valid ? generalMultiplicity(opts.system, hkl) : null

  return {
    mode: opts.mode,
    intercepts: usedIntercepts,
    reciprocals: miller.reciprocals,
    multiplier: miller.multiplier,
    hkl,
    valid,
    commonFactor,
    primitiveHkl,
    system: opts.system,
    a: opts.a,
    b: cellInfo.b,
    c: cellInfo.c,
    alphaDeg: cellInfo.alphaDeg,
    betaDeg: cellInfo.betaDeg,
    gammaDeg: cellInfo.gammaDeg,
    cell: cellInfo.cell,
    cellValid: cellInfo.valid,
    dSpacing,
    dPrimitive,
    angleToNormalDeg,
    planeMultiplicity,
    familyPreview: members
  }
}

export interface DirectionAnalysis {
  readonly mode: 'uvw' | 'points'
  readonly valid: boolean
  readonly uvw: Vec3
  readonly rawUvw: Vec3
  readonly p1: Vec3
  readonly p2: Vec3
  readonly multiplicity: number | null
  readonly members: readonly Vec3[]
}

/** Analisi di una direzione cristallografica [uvw] (da indici o da P₁ → P₂). */
export function analyzeDirection(opts: {
  readonly mode: 'uvw' | 'points'
  readonly uvwInput: readonly [number, number, number]
  readonly p1: readonly [number, number, number]
  readonly p2: readonly [number, number, number]
  readonly system: CrystalSystem
}): DirectionAnalysis {
  if (opts.mode === 'points') {
    const diff = sub3(opts.p2, opts.p1)
    if (norm3(diff) < 1e-9) {
      return {
        mode: 'points',
        valid: false,
        uvw: [0, 0, 0],
        rawUvw: [0, 0, 0],
        p1: opts.p1,
        p2: opts.p2,
        multiplicity: null,
        members: []
      }
    }
    const uvw = directionFromPoints(opts.p1, opts.p2)
    const members =
      opts.system === 'cubic' || opts.system === 'tetragonal' || opts.system === 'orthorhombic' || opts.system === 'hexagonal'
        ? familyMembers(opts.system, uvw)
        : []
    return {
      mode: 'points',
      valid: true,
      uvw,
      rawUvw: uvw,
      p1: opts.p1,
      p2: opts.p2,
      multiplicity: generalMultiplicity(opts.system, uvw),
      members
    }
  }

  const [u, v, w] = opts.uvwInput
  if (u === 0 && v === 0 && w === 0) {
    return {
      mode: 'uvw',
      valid: false,
      uvw: [0, 0, 0],
      rawUvw: [0, 0, 0],
      p1: [0, 0, 0],
      p2: [0, 0, 0],
      multiplicity: null,
      members: []
    }
  }
  const red = reduceToIntegers([u, v, w])
  const uvw: Vec3 = [red[0], red[1], red[2]]
  const origin: Vec3 = [uvw[0] < 0 ? 1 : 0, uvw[1] < 0 ? 1 : 0, uvw[2] < 0 ? 1 : 0]
  const scale = 1 / Math.max(Math.abs(uvw[0]), Math.abs(uvw[1]), Math.abs(uvw[2]), 1)
  const tip = add3(origin, scale3(uvw, scale))
  const members =
    opts.system === 'cubic' || opts.system === 'tetragonal' || opts.system === 'orthorhombic' || opts.system === 'hexagonal'
      ? familyMembers(opts.system, uvw)
      : []

  return {
    mode: 'uvw',
    valid: true,
    uvw,
    rawUvw: [u, v, w],
    p1: origin,
    p2: tip,
    multiplicity: generalMultiplicity(opts.system, uvw),
    members
  }
}

// ── Ritaglio dei piani nella cella e spaziatura d ────────────────────────────

const BOX_EDGE_INDEX_PAIRS: readonly (readonly [number, number])[] = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7]
]

/** Tutti i vertici di intersezione fra hx + ky + lz = m e il parallelepipedo frazionario [lo, hi]. */
export function intersectPlaneWithFractionalBox(
  hkl: Vec3,
  m: number,
  boxMin: Vec3 = [0, 0, 0],
  boxMax: Vec3 = [1, 1, 1]
): Vec3[] {
  const [x0, y0, z0] = boxMin
  const [x1, y1, z1] = boxMax
  const corners: Vec3[] = [
    [x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]
  ]
  const nScale = Math.max(1, norm3(hkl))
  const eps = 1e-7 * nScale
  const raw: Vec3[] = []

  for (const [ia, ib] of BOX_EDGE_INDEX_PAIRS) {
    const a = corners[ia]
    const b = corners[ib]
    const da = dot3(hkl, a) - m
    const db = dot3(hkl, b) - m
    if (Math.abs(da) <= eps && Math.abs(db) <= eps) {
      raw.push(a, b)
    } else if ((da <= eps && db >= -eps) || (da >= -eps && db <= eps)) {
      const denom = da - db
      if (Math.abs(denom) > 1e-12 * nScale) {
        const t = clamp(da / denom, 0, 1)
        raw.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])])
      }
    }
  }

  const unique: Vec3[] = []
  for (const p of raw) {
    if (!unique.some((q) => norm3(sub3(p, q)) < 1e-6)) unique.push(p)
  }
  return unique
}

/** Poligono convesso ordinato di hx + ky + lz = m ritagliato in [boxMin, boxMax], o null se degenere. */
export function clipPlaneToFractionalBox(
  hkl: Vec3,
  m: number,
  boxMin: Vec3 = [0, 0, 0],
  boxMax: Vec3 = [1, 1, 1]
): Vec3[] | null {
  const verts = intersectPlaneWithFractionalBox(hkl, m, boxMin, boxMax)
  if (verts.length < 3) return null
  let cen: Vec3 = [0, 0, 0]
  for (const v of verts) cen = add3(cen, v)
  cen = scale3(cen, 1 / verts.length)
  const n = normalize3(hkl)
  const u = normalize3(sub3(verts[0], cen))
  const w = cross3(n, u)
  const ordered = [...verts].sort((a, b) => {
    const da = sub3(a, cen)
    const db = sub3(b, cen)
    return Math.atan2(dot3(da, w), dot3(da, u)) - Math.atan2(dot3(db, w), dot3(db, u))
  })
  let areaVec: Vec3 = [0, 0, 0]
  for (let i = 0; i < ordered.length; i++) {
    areaVec = add3(areaVec, cross3(ordered[i], ordered[(i + 1) % ordered.length]))
  }
  const area = Math.abs(dot3(areaVec, n)) / 2
  return area > 1e-6 ? ordered : null
}

export interface ClippedCellPlane {
  readonly m: number
  readonly fracVerts: readonly Vec3[]
  readonly cartVerts: readonly Vec3[]
  readonly isPrimary: boolean
}

/** Tutti i piani della famiglia (hkl) con area > 0 dentro la cella [0, 1]³. */
export function cellPlaneFamily(
  cell: Lattice3D,
  hkl: Vec3,
  definingM: number
): { readonly planes: readonly ClippedCellPlane[]; readonly primaryM: number | null } {
  const [h, k, l] = hkl
  if (h === 0 && k === 0 && l === 0) return { planes: [], primaryM: null }
  const sMin = Math.min(0, h) + Math.min(0, k) + Math.min(0, l)
  const sMax = Math.max(0, h) + Math.max(0, k) + Math.max(0, l)
  const raw: { m: number; fracVerts: Vec3[] }[] = []
  for (let m = sMin; m <= sMax; m++) {
    const poly = clipPlaneToFractionalBox(hkl, m)
    if (poly) raw.push({ m, fracVerts: poly })
  }
  if (raw.length === 0) return { planes: [], primaryM: null }

  let primaryM = raw.some((p) => p.m === definingM) ? definingM : raw[0].m
  if (!raw.some((p) => p.m === definingM)) {
    let bestScore = Infinity
    for (const p of raw) {
      const score = Math.abs(p.m - definingM) + (p.m === 0 ? 0.25 : 0)
      if (score < bestScore) {
        bestScore = score
        primaryM = p.m
      }
    }
  }

  const planes: ClippedCellPlane[] = raw.map((p) => ({
    m: p.m,
    fracVerts: p.fracVerts,
    cartVerts: p.fracVerts.map((f) => fromFractional3D(cell, f)),
    isPrimary: p.m === primaryM
  }))
  return { planes, primaryM }
}

function fracCentroid(pts: readonly Vec3[]): Vec3 {
  let c: Vec3 = [0, 0, 0]
  for (const p of pts) c = add3(c, p)
  return scale3(c, 1 / Math.max(1, pts.length))
}

/**
 * Tutti i candidati per il segmento perpendicolare d_hkl fra piani consecutivi m e m+1.
 * Ogni candidato ha lunghezza esatta d_hkl = 2π/|G_hkl|.
 */
function dSpacingCandidates(
  cell: Lattice3D,
  hkl: Vec3,
  primaryM: number | null,
  planes: readonly ClippedCellPlane[]
): { readonly from: Vec3; readonly to: Vec3; readonly length: number; readonly touchesPrimary: boolean }[] {
  if (hkl[0] === 0 && hkl[1] === 0 && hkl[2] === 0) return []
  const g = gVector3D(cell, hkl)
  const gLen = norm3(g)
  if (gLen < 1e-12) return []
  const d = TWO_PI / gLen
  const nHat = scale3(g, 1 / gLen)
  const shiftCart = scale3(nHat, d)
  const shiftFrac = toFractional3D(cell, shiftCart)

  const boxMin: Vec3 = [
    Math.max(0, -shiftFrac[0]),
    Math.max(0, -shiftFrac[1]),
    Math.max(0, -shiftFrac[2])
  ]
  const boxMax: Vec3 = [
    Math.min(1, 1 - shiftFrac[0]),
    Math.min(1, 1 - shiftFrac[1]),
    Math.min(1, 1 - shiftFrac[2])
  ]
  const overlapNonEmpty = boxMin[0] <= boxMax[0] + 1e-6 && boxMin[1] <= boxMax[1] + 1e-6 && boxMin[2] <= boxMax[2] + 1e-6
  const out: { from: Vec3; to: Vec3; length: number; touchesPrimary: boolean }[] = []

  if (overlapNonEmpty) {
    const sMin = Math.min(0, hkl[0]) + Math.min(0, hkl[1]) + Math.min(0, hkl[2])
    const sMax = Math.max(0, hkl[0]) + Math.max(0, hkl[1]) + Math.max(0, hkl[2])
    const mOrder: number[] = []
    if (primaryM !== null) mOrder.push(primaryM - 1, primaryM)
    for (let m = sMin; m < sMax; m++) {
      if (!mOrder.includes(m)) mOrder.push(m)
    }

    for (const m of mOrder) {
      const touchesPrimary = primaryM !== null && (m === primaryM || m === primaryM - 1)
      const poly = clipPlaneToFractionalBox(hkl, m, boxMin, boxMax)
      if (poly && poly.length >= 3) {
        const cen = fracCentroid(poly)
        const anchors: Vec3[] = [cen]
        for (let i = 0; i < poly.length; i++) {
          const v = poly[i]
          const vNext = poly[(i + 1) % poly.length]
          anchors.push(
            add3(scale3(cen, 0.55), scale3(v, 0.45)),
            add3(scale3(cen, 0.2), scale3(v, 0.8)),
            add3(scale3(cen, 0.35), scale3(scale3(add3(v, vNext), 0.5), 0.65))
          )
        }
        for (const f0 of anchors) {
          const from = fromFractional3D(cell, f0)
          out.push({ from, to: add3(from, shiftCart), length: d, touchesPrimary })
        }
        continue
      }
      const pts = intersectPlaneWithFractionalBox(hkl, m, boxMin, boxMax)
      if (pts.length > 0) {
        const cen = fracCentroid(pts)
        const anchors: Vec3[] = [cen, ...pts]
        if (pts.length >= 2) {
          anchors.push(add3(scale3(pts[0], 0.25), scale3(pts[1], 0.75)))
          anchors.push(add3(scale3(pts[0], 0.75), scale3(pts[1], 0.25)))
        }
        for (const f0 of anchors) {
          const from = fromFractional3D(cell, f0)
          out.push({ from, to: add3(from, shiftCart), length: d, touchesPrimary })
        }
      }
    }
  }

  if (out.length === 0) {
    const primary = planes.find((p) => p.isPrimary) ?? planes[0]
    if (primary) {
      const cen = fracCentroid(primary.fracVerts)
      for (const f0 of [cen, ...primary.fracVerts]) {
        const p0 = fromFractional3D(cell, f0)
        out.push({ from: p0, to: add3(p0, shiftCart), length: d, touchesPrimary: true })
      }
    } else {
      out.push({ from: [0, 0, 0], to: shiftCart, length: d, touchesPrimary: false })
    }
  }
  return out
}

/**
 * Segmento perpendicolare fra due piani consecutivi m e m+1 della famiglia (hkl):
 * la sua lunghezza è esattamente d_hkl = 2π/|G_hkl|.
 */
export function computeDSpacingSegment(
  cell: Lattice3D,
  hkl: Vec3,
  primaryM: number | null,
  planes: readonly ClippedCellPlane[]
): { readonly from: Vec3; readonly to: Vec3; readonly length: number } | null {
  const cands = dSpacingCandidates(cell, hkl, primaryM, planes)
  return cands.length > 0 ? { from: cands[0].from, to: cands[0].to, length: cands[0].length } : null
}

// ── Proiezione 2D delle etichette nella vista iniziale di CrystalViewer3D ───

const DEFAULT_CAM_AZIMUTH = 0.42
const DEFAULT_CAM_POLAR = 1.12
const CAM_RIGHT: Vec3 = [-Math.sin(DEFAULT_CAM_AZIMUTH), Math.cos(DEFAULT_CAM_AZIMUTH), 0]
const CAM_UP: Vec3 = [
  -Math.cos(DEFAULT_CAM_POLAR) * Math.cos(DEFAULT_CAM_AZIMUTH),
  -Math.cos(DEFAULT_CAM_POLAR) * Math.sin(DEFAULT_CAM_AZIMUTH),
  Math.sin(DEFAULT_CAM_POLAR)
]

export interface ProjectedLabelBox {
  readonly id: string
  readonly label: string
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}

function estimateLabelBoxSize(label: string): { w: number; h: number } {
  const clean = label.replace(/\u0304/g, '').replace(/[_^{}]/g, '')
  return { w: clean.length * 10.5 + 12, h: 30 }
}

/** Proietta le etichette di `Vector3D` e `Point3D` usando la stessa geometria di `CrystalViewer3D`. */
export function projectSceneLabelBoxes(
  scene: CrystalScene3D,
  frame: { readonly center: Vec3; readonly radius: number },
  viewportH = 440
): ProjectedLabelBox[] {
  const wpp = (2 * frame.radius * 1.12) / Math.max(200, viewportH)
  const boxes: ProjectedLabelBox[] = []
  const pushSprite = (id: string, label: string, spritePos: Vec3): void => {
    const rel = sub3(spritePos, frame.center)
    const cx = dot3(rel, CAM_RIGHT) / wpp
    const cy = -dot3(rel, CAM_UP) / wpp
    const { w, h } = estimateLabelBoxSize(label)
    boxes.push({ id, label, x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 })
  }

  for (const v of scene.vectors ?? []) {
    if (!v.label) continue
    const from = v.from ?? [0, 0, 0]
    const dir = normalize3(sub3(v.to, from))
    const spritePos = add3(add3(v.to, scale3(dir, 20 * wpp)), scale3(CAM_UP, 6 * wpp))
    pushSprite(v.id, v.label, spritePos)
  }
  for (const pt of scene.points ?? []) {
    const spritePos = add3(add3(pt.at, scale3(CAM_UP, 11 * wpp)), scale3(CAM_RIGHT, 9 * wpp))
    pushSprite(pt.id, pt.label, spritePos)
  }
  return boxes
}

/** Minima separazione in pixel fra due riquadri (negativo = sovrapposizione). */
export function minBoxClearance(boxes: readonly ProjectedLabelBox[]): number {
  if (boxes.length < 2) return Infinity
  let minGap = Infinity
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]
      const b = boxes[j]
      const gx = Math.max(a.x0 - b.x1, b.x0 - a.x1)
      const gy = Math.max(a.y0 - b.y1, b.y0 - a.y1)
      const gap = Math.max(gx, gy)
      if (gap < minGap) minGap = gap
    }
  }
  return minGap
}

function minClearanceForNewBox(cand: ProjectedLabelBox, others: readonly ProjectedLabelBox[]): number {
  let minGap = Infinity
  for (const b of others) {
    const gx = Math.max(cand.x0 - b.x1, b.x0 - cand.x1)
    const gy = Math.max(cand.y0 - b.y1, b.y0 - cand.y1)
    const gap = Math.max(gx, gy)
    if (gap < minGap) minGap = gap
  }
  return minGap
}

/**
 * Poligono tratteggiato attraverso le intercette reali (p, q, r) quando almeno
 * una cade fuori da (0, 1] (es. 3, 2, 2 → (233) o −1, ∞, ½ → (1̄02)).
 */
function buildInterceptGuideVerts(cell: Lattice3D, intercepts: readonly [number, number, number]): Vec3[] | null {
  const finiteAxes = intercepts.map((v, idx) => ({ v, idx })).filter((x) => Number.isFinite(x.v))
  if (finiteAxes.length === 0) return null
  const needsGuide = finiteAxes.some((x) => x.v < -1e-6 || x.v > 1 + 1e-6)
  if (!needsGuide) return null

  const basis: readonly Vec3[] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1]
  ]
  const ptOnAxis = (axisIdx: number, t: number): Vec3 => scale3(basis[axisIdx], t)

  let fracVerts: Vec3[]
  if (finiteAxes.length === 3) {
    fracVerts = [
      ptOnAxis(0, intercepts[0]),
      ptOnAxis(1, intercepts[1]),
      ptOnAxis(2, intercepts[2])
    ]
  } else if (finiteAxes.length === 2) {
    const infAxis = [0, 1, 2].find((i) => !Number.isFinite(intercepts[i]))!
    const a = finiteAxes[0]
    const b = finiteAxes[1]
    const pa = ptOnAxis(a.idx, a.v)
    const pb = ptOnAxis(b.idx, b.v)
    const shift = basis[infAxis]
    fracVerts = [pa, pb, add3(pb, shift), add3(pa, shift)]
  } else {
    const ax = finiteAxes[0]
    const others = [0, 1, 2].filter((i) => i !== ax.idx)
    const p0 = ptOnAxis(ax.idx, ax.v)
    const e1 = basis[others[0]]
    const e2 = basis[others[1]]
    fracVerts = [p0, add3(p0, e1), add3(add3(p0, e1), e2), add3(p0, e2)]
  }
  return fracVerts.map((f) => fromFractional3D(cell, f))
}

export interface MillerSceneOptions {
  readonly showDirections: boolean
  readonly nonCubicOpen: boolean
}

/** Costruisce `CrystalScene3D` e inquadratura per la Vista 1 («Dal piano agli indici»). */
export function buildMillerScene(
  analysis: MillerPlaneAnalysis,
  dir: DirectionAnalysis,
  opts: MillerSceneOptions
): { readonly scene: CrystalScene3D; readonly frame: { readonly center: Vec3; readonly radius: number } } {
  const { cell, a, hkl, valid, intercepts, multiplier } = analysis
  const HKL = QUANTITIES.hkl.color
  const A_COL = QUANTITIES.a.color

  // Spigoli della cella [0, 1]³
  const cellVerts: Vec3[] = []
  for (let i = 0; i <= 1; i++) {
    for (let j = 0; j <= 1; j++) {
      for (let k = 0; k <= 1; k++) {
        cellVerts.push(fromFractional3D(cell, [i, j, k]))
      }
    }
  }
  const idxOf = (i: number, j: number, k: number): number => i * 4 + j * 2 + k

  const segments: Segment3D[] = []
  for (let u = 0; u <= 1; u++) {
    for (let v = 0; v <= 1; v++) {
      segments.push(
        { id: `ce-x-${u}${v}`, from: cellVerts[idxOf(0, u, v)], to: cellVerts[idxOf(1, u, v)], color: A_COL, width: 1.35, opacity: 0.72, quantity: 'a' },
        { id: `ce-y-${u}${v}`, from: cellVerts[idxOf(u, 0, v)], to: cellVerts[idxOf(u, 1, v)], color: A_COL, width: 1.35, opacity: 0.72, quantity: 'a' },
        { id: `ce-z-${u}${v}`, from: cellVerts[idxOf(u, v, 0)], to: cellVerts[idxOf(u, v, 1)], color: A_COL, width: 1.35, opacity: 0.72, quantity: 'a' }
      )
    }
  }

  // Punti reticolari sui vertici della cella
  const spheres: Sphere3D[] = cellVerts.map((pos, i) => ({
    id: `lat-${i}`,
    center: pos,
    radius: 0.032 * a,
    species: 'same',
    opacity: 0.88,
    pickable: false
  }))

  // Assi principali a, b, c uscenti dall'origine
  const vectors: Vector3D[] = [
    { id: 'axis-a', to: cell.a1, color: A_COL, label: 'a', labelBold: true, width: 2.3, quantity: 'a' },
    { id: 'axis-b', to: cell.a2, color: A_COL, label: 'b', labelBold: true, width: 2.3, quantity: 'a' },
    { id: 'axis-c', to: cell.a3, color: A_COL, label: 'c', labelBold: true, width: 2.3, quantity: 'a' }
  ]

  const polygons: Polygon3D[] = []
  const points: Point3D[] = []
  const extraFramePoints: Vec3[] = []

  // Direzione [uvw] (aggiunta prima di n_⊥ e d per massimizzare la separazione delle etichette)
  if (opts.showDirections && dir.valid) {
    const p1Cart = fromFractional3D(cell, dir.p1)
    const p2Cart = fromFractional3D(cell, dir.p2)
    vectors.push({
      id: 'dir-uvw',
      from: p1Cart,
      to: p2Cart,
      color: HKL,
      label: formatIndicesText(dir.uvw, '[', ']'),
      labelBold: false,
      width: 2.9,
      quantity: 'hkl'
    })
    extraFramePoints.push(p1Cart, p2Cart)
    if (dir.mode === 'points') {
      spheres.push(
        { id: 'dir-p1', center: p1Cart, radius: 0.048 * a, color: HKL, opacity: 1, quantity: 'hkl', pickable: false },
        { id: 'dir-p2', center: p2Cart, radius: 0.048 * a, color: HKL, opacity: 1, quantity: 'hkl', pickable: false }
      )
    }
  }

  // Maniglie vincolate sugli assi (in modalità intercette) o punti intercetta (in modalità inversa)
  const handles: LineHandle3D[] = []
  const axisDirs: readonly Vec3[] = [cell.a1, cell.a2, cell.a3]
  const axisIds = ['p', 'q', 'r'] as const
  const axisNames = ['Intercetta p sull’asse a', 'Intercetta q sull’asse b', 'Intercetta r sull’asse c']

  intercepts.forEach((val, idx) => {
    if (!Number.isFinite(val)) return
    const ptCart = scale3(axisDirs[idx], val)
    extraFramePoints.push(ptCart)
    if (analysis.mode === 'intercepts') {
      handles.push({
        id: axisIds[idx],
        origin: [0, 0, 0],
        direction: axisDirs[idx],
        t: val,
        tMin: -HANDLE_EXTENT,
        tMax: HANDLE_EXTENT,
        color: HKL,
        ariaLabel: axisNames[idx],
        step: 0.25,
        quantity: 'hkl'
      })
    } else {
      spheres.push({
        id: `inv-int-${axisIds[idx]}`,
        center: ptCart,
        radius: 0.042 * a,
        color: HKL,
        opacity: 0.95,
        quantity: 'hkl',
        pickable: false
      })
    }
  })

  const guideVerts = valid && analysis.mode === 'intercepts' ? buildInterceptGuideVerts(cell, intercepts) : null
  if (guideVerts) extraFramePoints.push(...guideVerts)

  const computeFrame = (pts: readonly Vec3[]): { readonly center: Vec3; readonly radius: number } => {
    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]
    for (const p of pts) {
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], p[i])
        max[i] = Math.max(max[i], p[i])
      }
    }
    const center: Vec3 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]
    let radius = 0
    for (const p of pts) radius = Math.max(radius, norm3(sub3(p, center)))
    return { center, radius: Math.max(radius * 1.16, 1.15 * a) }
  }

  // Piani nella cella + normale n_⊥ + distanza d con disposizione non sovrapposta
  if (valid) {
    const { planes, primaryM } = cellPlaneFamily(cell, hkl, multiplier)
    for (const pl of planes) {
      polygons.push({
        id: `plane-m-${pl.m}`,
        vertices: pl.cartVerts,
        color: HKL,
        opacity: pl.isPrimary ? 0.36 : 0.1,
        edgeColor: HKL,
        edgeWidth: pl.isPrimary ? 2.1 : 1.0,
        quantity: 'hkl',
        pickable: false
      })
    }

    if (guideVerts) {
      polygons.push({
        id: 'plane-intercept-guide',
        vertices: guideVerts,
        color: HKL,
        opacity: 0.08,
        edgeColor: HKL,
        edgeWidth: 1.4,
        dashedEdges: true,
        quantity: 'hkl',
        pickable: false
      })
    }

    const g = gVector3D(cell, hkl)
    const nHat = normalize3(g)
    const frameEst = computeFrame([...cellVerts, ...extraFramePoints])

    if (opts.nonCubicOpen) {
      const dirVec = normalize3(fromFractional3D(cell, hkl))
      const showRefDir = !opts.showDirections || dir.uvw[0] !== hkl[0] || dir.uvw[1] !== hkl[1] || dir.uvw[2] !== hkl[2]
      const arrowScale = Math.max(a, frameEst.radius * 0.65)
      const lengthPairs: readonly (readonly [number, number])[] = [
        [0.88, 1.38],
        [1.12, 1.48],
        [0.64, 1.3],
        [1.4, 0.84],
        [1.24, 1.62],
        [0.56, 1.12],
        [1.52, 0.62],
        [0.55, 1.75],
        [1.75, 0.55]
      ]
      let bestPair = lengthPairs[0]
      let bestScore = -Infinity
      for (const pair of lengthPairs) {
        const nVec: Vector3D = { id: 'plane-normal', from: [0, 0, 0], to: scale3(nHat, pair[0] * arrowScale), color: TOKENS.text, label: 'n_⊥', labelBold: true, width: 2.3 }
        const candVecs: Vector3D[] = [...vectors, nVec]
        if (showRefDir) {
          candVecs.push({
            id: 'ref-hkl-dir',
            from: [0, 0, 0],
            to: scale3(dirVec, pair[1] * arrowScale),
            color: HKL,
            label: formatIndicesText(hkl, '[', ']'),
            labelBold: false,
            width: 2.6,
            quantity: 'hkl'
          })
        }
        const candFrame = computeFrame([...cellVerts, ...extraFramePoints, nVec.to, ...(showRefDir ? [candVecs[candVecs.length - 1].to] : [])])
        const clr440 = minBoxClearance(projectSceneLabelBoxes({ vectors: candVecs, points }, candFrame, 440))
        const clr360 = minBoxClearance(projectSceneLabelBoxes({ vectors: candVecs, points }, candFrame, 360))
        const clr = Math.min(clr440, clr360)
        if (clr > bestScore) {
          bestScore = clr
          bestPair = pair
        }
      }

      const nTip = scale3(nHat, bestPair[0] * arrowScale)
      vectors.push({
        id: 'plane-normal',
        from: [0, 0, 0],
        to: nTip,
        color: TOKENS.text,
        label: 'n_⊥',
        labelBold: true,
        width: 2.3
      })
      extraFramePoints.push(nTip)
      if (showRefDir) {
        const dTip = scale3(dirVec, bestPair[1] * arrowScale)
        vectors.push({
          id: 'ref-hkl-dir',
          from: [0, 0, 0],
          to: dTip,
          color: HKL,
          label: formatIndicesText(hkl, '[', ']'),
          labelBold: false,
          width: 2.6,
          quantity: 'hkl'
        })
        extraFramePoints.push(dTip)
      }

      // Arco dell'angolo fra [hkl] e n_⊥ quando non sono collineari
      const ang = angleBetween3(nHat, dirVec)
      if (ang > 0.005) {
        const arcR = 0.42 * arrowScale
        const perp = normalize3(sub3(dirVec, scale3(nHat, dot3(nHat, dirVec))))
        const steps = 12
        for (let i = 0; i < steps; i++) {
          const t0 = (ang * i) / steps
          const t1 = (ang * (i + 1)) / steps
          const a0 = add3(scale3(nHat, arcR * Math.cos(t0)), scale3(perp, arcR * Math.sin(t0)))
          const a1 = add3(scale3(nHat, arcR * Math.cos(t1)), scale3(perp, arcR * Math.sin(t1)))
          segments.push({
            id: `ang-arc-${i}`,
            from: a0,
            to: a1,
            color: TOKENS.text,
            width: 1.6,
            opacity: 0.9
          })
        }
      }
    } else {
      const primary = planes.find((p) => p.isPrimary) ?? planes[0]
      const baseCands: Vec3[] = primary
        ? (() => {
            const cen = fracCentroid(primary.fracVerts)
            return [
              fromFractional3D(cell, cen),
              ...primary.fracVerts.map((v) => fromFractional3D(cell, add3(scale3(cen, 0.55), scale3(v, 0.45))))
            ]
          })()
        : [scale3(add3(add3(cell.a1, cell.a2), cell.a3), 0.5)]
      const nLengths = [0.55, 0.78, 0.42, 0.98, 1.18]
      let bestBase = baseCands[0]
      let bestLen = nLengths[0]
      let bestScore = -Infinity
      for (const bCand of baseCands) {
        for (const nl of nLengths) {
          const nTip = add3(bCand, scale3(nHat, nl * a))
          const nVec: Vector3D = { id: 'plane-normal', from: bCand, to: nTip, color: TOKENS.text, label: 'n_⊥', labelBold: true, width: 2.1 }
          const candFrame = computeFrame([...cellVerts, ...extraFramePoints, nTip])
          const clr440 = minBoxClearance(projectSceneLabelBoxes({ vectors: [...vectors, nVec], points }, candFrame, 440))
          const clr360 = minBoxClearance(projectSceneLabelBoxes({ vectors: [...vectors, nVec], points }, candFrame, 360))
          const minClr = Math.min(clr440, clr360)
          const clr = minClr + (bCand === baseCands[0] && minClr > 14 ? 4 : 0)
          if (clr > bestScore) {
            bestScore = clr
            bestBase = bCand
            bestLen = nl
          }
        }
      }
      const nTip = add3(bestBase, scale3(nHat, bestLen * a))
      vectors.push({
        id: 'plane-normal',
        from: bestBase,
        to: nTip,
        color: TOKENS.text,
        label: 'n_⊥',
        labelBold: true,
        width: 2.1
      })
      extraFramePoints.push(nTip)
    }

    // Segmento della spaziatura d_hkl: linea netta con trattini alle estremità ed etichetta separata dalle altre
    const dCands = dSpacingCandidates(cell, hkl, primaryM, planes)
    if (dCands.length > 0) {
      const frameNow = computeFrame([...cellVerts, ...extraFramePoints])
      const existing440 = projectSceneLabelBoxes({ vectors, points }, frameNow, 440)
      const existing360 = projectSceneLabelBoxes({ vectors, points }, frameNow, 360)
      let bestCand = dCands[0]
      let bestScore = -Infinity
      for (const cand of dCands) {
        const mid = scale3(add3(cand.from, cand.to), 0.5)
        const cand440 = projectSceneLabelBoxes({ points: [{ id: 'd-label', at: mid, label: 'd' }] }, frameNow, 440)
        const cand360 = projectSceneLabelBoxes({ points: [{ id: 'd-label', at: mid, label: 'd' }] }, frameNow, 360)
        const clr = Math.min(minClearanceForNewBox(cand440[0], existing440), minClearanceForNewBox(cand360[0], existing360))
        const score = clr + (cand.touchesPrimary && clr > 14 ? 6 : 0)
        if (score > bestScore) {
          bestScore = score
          bestCand = cand
        }
      }

      const mid = scale3(add3(bestCand.from, bestCand.to), 0.5)
      const refAxis: Vec3 = Math.abs(nHat[2]) < 0.85 ? [0, 0, 1] : [1, 0, 0]
      const uTick = normalize3(cross3(nHat, refAxis))
      const tickHalf = 0.055 * a
      segments.push(
        { id: 'd-seg-line', from: bestCand.from, to: bestCand.to, color: HKL, width: 2.6, quantity: 'hkl' },
        { id: 'd-tick-0', from: sub3(bestCand.from, scale3(uTick, tickHalf)), to: add3(bestCand.from, scale3(uTick, tickHalf)), color: HKL, width: 2.0, quantity: 'hkl' },
        { id: 'd-tick-1', from: sub3(bestCand.to, scale3(uTick, tickHalf)), to: add3(bestCand.to, scale3(uTick, tickHalf)), color: HKL, width: 2.0, quantity: 'hkl' }
      )
      points.push({
        id: 'd-label',
        at: mid,
        label: 'd',
        color: HKL,
        labelBold: false,
        quantity: 'hkl',
        pickable: false
      })
      void frameEst
    }
  }

  return {
    scene: { spheres, segments, vectors, polygons, points, handles },
    frame: computeFrame([...cellVerts, ...extraFramePoints])
  }
}

// ── Vista 2: Famiglie di rette (hk) in 2D ────────────────────────────────────

export interface Family2DAnalysis {
  readonly lattice: Lattice2D
  readonly kind: Lattice2DKind
  readonly hk: Vec2
  readonly valid: boolean
  readonly commonFactor: number
  readonly dSpacing: number | null
  readonly sParallel: number | null
  readonly linearDensity: number | null
  readonly omega2: number
  readonly allPointsOnLines: boolean
  readonly checkedPoints: number
  readonly primitiveLinesContainAll: boolean
  readonly g: Vec2
}

/** Analisi completa della famiglia (hk) nel reticolo 2D. */
export function analyze2DFamily(params: Lattice2DParams, hk: readonly [number, number]): Family2DAnalysis {
  const lattice = lattice2D(params.a, params.ratio, params.phiDeg * DEG)
  const omega2 = cellArea2D(lattice)
  const kind = classifyLattice2D(lattice, 2e-3).kind
  const [h, k] = hk
  const valid = h !== 0 || k !== 0

  if (!valid) {
    return {
      lattice,
      kind,
      hk: [0, 0],
      valid: false,
      commonFactor: 1,
      dSpacing: null,
      sParallel: null,
      linearDensity: null,
      omega2,
      allPointsOnLines: false,
      checkedPoints: 0,
      primitiveLinesContainAll: false,
      g: [0, 0]
    }
  }

  const g = gVector2D(lattice, [h, k])
  const dSpacing = dSpacing2D(lattice, [h, k])
  const commonFactor = gcd2(h, k)
  const hp = h / commonFactor
  const kp = k / commonFactor
  // Vettore minimo fra punti lungo una stessa retta (hk): (-k' a₁ + h' a₂)
  const stepAlongLine = add2(scale2(lattice.a1, -kp), scale2(lattice.a2, hp))
  const sParallel = norm2(stepAlongLine)
  const linearDensity = 1 / sParallel

  // Verifica numerica diretta su una griglia [-4..4]² di 81 punti reticolari
  let allPointsOnLines = true
  let checkedPoints = 0
  const mValues = new Set<number>()
  for (let n1 = -4; n1 <= 4; n1++) {
    for (let n2 = -4; n2 <= 4; n2++) {
      checkedPoints++
      const r = fromFractional2D(lattice, [n1, n2])
      const mExact = dot2(r, g) / TWO_PI
      const mInt = Math.round(mExact)
      if (Math.abs(mExact - mInt) > 1e-7) allPointsOnLines = false
      mValues.add(mInt)
    }
  }
  const primitiveLinesContainAll = commonFactor === 1 && allPointsOnLines && mValues.has(0) && mValues.has(1)

  return {
    lattice,
    kind,
    hk: [h, k],
    valid,
    commonFactor,
    dSpacing,
    sParallel,
    linearDensity,
    omega2,
    allPointsOnLines,
    checkedPoints,
    primitiveLinesContainAll,
    g
  }
}

/** Punti reticolari 2D e posizione ottimizzata dell'etichetta d nella vista 2D. */
export function lattice2DWindowPoints(lattice: Lattice2D, half: number): Vec2[] {
  const reach = 2.6 * half
  return latticePoints2D(lattice, { kind: 'rect', xMin: -reach, xMax: reach, yMin: -reach, yMax: reach }).map((q) => q.r)
}

/** Parametri (a, ratio, phiDeg) ricostruiti da una coppia (a₁, a₂) trascinata in 2D. */
export function params2DFromDrag(id: 'a1' | 'a2', p: Vec2, current: Lattice2DParams): Lattice2DParams {
  const lat = lattice2D(current.a, current.ratio, current.phiDeg * DEG)
  const a1 = id === 'a1' ? p : lat.a1
  const a2 = id === 'a2' ? p : lat.a2
  const l1 = clamp(norm2(a1), 1.4, 4.8)
  const l2 = clamp(norm2(a2), 1.4, 5.8)
  const ratio = clamp(l2 / l1, 0.55, 2.0)
  const cross = a1[0] * a2[1] - a1[1] * a2[0]
  const dot = dot2(a1, a2)
  const rawPhi = Math.atan2(Math.abs(cross), dot) / DEG
  const phiDeg = clamp(rawPhi, 35, 145)
  return {
    a: Math.round(l1 * 100) / 100,
    ratio: Math.round(ratio * 100) / 100,
    phiDeg: Math.round(phiDeg * 10) / 10
  }
}

export function formatAngle2(deg: number): string {
  return `${formatNumber(deg, 2)}°`
}

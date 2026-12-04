/**
 * Modello fisico e layout anti-collisione per la sezione «Laue ed Ewald»
 * (dispensa «Struttura cristallina» §13, r. 2048–2309, r. 2391–2448).
 * TypeScript puro: niente React né DOM.
 */
import {
  add2,
  angleBetween2,
  dSpacing2D,
  ewald2D,
  ewaldDefaultTolerance,
  lattice2D,
  latticePoints2D,
  latticeSum1D,
  laue2D,
  laueResidual2D,
  norm2,
  powderRings2D,
  reciprocalLattice2D,
  reduceLattice2D,
  scale2,
  sub2,
  twoThetaFromD,
  waveNumber,
  type Ewald2D,
  type Lattice2D,
  type LaueReflection2D,
  type PowderRing2D,
  type Vec2
} from '../../physics'
import { formatNumber } from '../../ui/format'
import type { QuantityId } from '../../ui/theme'
import {
  INCIDENT_ANGLE_DEG,
  NUMERICS,
  POWDER_INCIDENT_ANGLE_DEG,
  PRESETS_2D,
  type EwaldMode,
  type Lattice2DId
} from './manifest'

const DEG = Math.PI / 180
const TWO_PI = 2 * Math.PI

export interface RecipPresetSpec {
  readonly id: Lattice2DId
  readonly direct: Lattice2D
  readonly recip: Lattice2D
  /** Massima spaziatura interplanare d_max (Å), dal vettore reciproco più corto. */
  readonly dMax: number
}

export function buildPresetLattice(
  kind: Lattice2DId,
  a: number,
  ratioOverride?: number,
  phiDegOverride?: number
): RecipPresetSpec {
  const spec = PRESETS_2D.find((p) => p.id === kind) ?? PRESETS_2D[0]
  const ratio = ratioOverride ?? spec.ratio
  const phiDeg = phiDegOverride ?? spec.phiDeg
  const direct = lattice2D(a, ratio, phiDeg * DEG)
  const recip = reciprocalLattice2D(direct)
  const reduced = reduceLattice2D(recip)
  const dMax = TWO_PI / norm2(reduced.a1)
  return { id: kind, direct, recip, dMax }
}

/** Formatta una coppia di indici (h, k). */
export function formatHk(hk: Vec2): string {
  return `${hk[0]}, ${hk[1]}`
}

/** Angolo 2θ di Bragg (radianti) da d e λ, con guardia numerica al bordo d = λ/2. */
export function braggTwoThetaFromD(d: number, lambda: number): number | null {
  const exact = twoThetaFromD(d, lambda)
  if (exact !== null) return exact
  const ratio = lambda / (2 * d)
  if (ratio > 1 && ratio <= 1 + 1e-9) return Math.PI
  return null
}

export interface MonoReflectionRow {
  readonly id: string
  readonly hk: Vec2
  readonly g: Vec2
  readonly kPrime: Vec2
  readonly d: number
  /** 2θ di Bragg per lo stesso d (coincide con l'angolo fra k e k' sul cerchio). */
  readonly twoThetaRad: number
  readonly twoThetaDeg: number
  readonly thetaDeg: number
  readonly deviation: number
  readonly residual: number
}

export interface LaueReflectionRow {
  readonly id: string
  readonly hk: Vec2
  readonly g: Vec2
  readonly lambda: number
  readonly k: Vec2
  readonly kPrime: Vec2
  readonly d: number
  readonly twoThetaRad: number
  readonly twoThetaDeg: number
}

export interface PowderRingRow {
  readonly id: string
  readonly hk: Vec2
  readonly multiplicity: number
  readonly gNorm: number
  readonly d: number
  readonly twoThetaRad: number
  readonly twoThetaDeg: number
  readonly pPlus: Vec2
  readonly pMinus: Vec2
  readonly kPrimePlus: Vec2
  readonly kPrimeMinus: Vec2
}

export interface EwaldModel {
  readonly mode: EwaldMode
  readonly latticeKind: Lattice2DId
  readonly a: number
  readonly direct: Lattice2D
  readonly recipUnrotated: Lattice2D
  readonly recipRotated: Lattice2D
  readonly dMax: number
  readonly lambda: number
  readonly lambdaMin: number
  readonly lambdaMax: number
  readonly incidentAngleRad: number
  readonly crystalRotationDeg: number
  readonly crystalRotationRad: number
  readonly k: Vec2
  readonly kNorm: number
  readonly center: Vec2
  readonly reachRadius: number
  readonly tolerance: number
  readonly beyondBraggLimit: boolean
  readonly ewald: Ewald2D
  readonly monoReflections: readonly MonoReflectionRow[]
  readonly nearestPoint: { readonly hk: Vec2; readonly g: Vec2; readonly deviation: number } | null
  readonly laueReflections: readonly LaueReflectionRow[]
  readonly laueInnerCenter: Vec2
  readonly laueInnerRadius: number
  readonly laueOuterCenter: Vec2
  readonly laueOuterRadius: number
  readonly powderRings: readonly PowderRingRow[]
  readonly gridPoints: readonly { readonly id: string; readonly hk: Vec2; readonly p: Vec2 }[]
  readonly fitTo: readonly Vec2[]
  readonly fitBounds: { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number }
}

const hkId = (hk: Vec2): string => `${hk[0]},${hk[1]}`

export function buildEwaldModel(opts: {
  readonly mode: EwaldMode
  readonly latticeKind: Lattice2DId
  readonly a: number
  readonly ratio?: number
  readonly phiDeg?: number
  readonly lambda: number
  readonly lambdaMin: number
  readonly lambdaMax: number
  readonly crystalRotationDeg: number
}): EwaldModel {
  const { mode, latticeKind, a, ratio, phiDeg, lambda, lambdaMin, lambdaMax, crystalRotationDeg } = opts
  const spec = buildPresetLattice(latticeKind, a, ratio, phiDeg)
  const incDeg = mode === 'powder' ? POWDER_INCIDENT_ANGLE_DEG : INCIDENT_ANGLE_DEG
  const incidentAngleRad = incDeg * DEG
  const crystalRotationRad = crystalRotationDeg * DEG
  const lamRef = mode === 'laue' ? lambdaMin : lambda
  const kNorm = waveNumber(lamRef)
  const tolerance = ewaldDefaultTolerance(spec.recip, lambda)

  const ewald = ewald2D({
    recip: spec.recip,
    lambda,
    incidentAngle: incidentAngleRad,
    crystalRotation: crystalRotationRad,
    tolerance
  })

  // Modalità monocromatica
  const monoReflections: MonoReflectionRow[] = ewald.reflections
    .map((r) => {
      const d = TWO_PI / norm2(r.g)
      const tt = braggTwoThetaFromD(d, lambda) ?? r.twoTheta
      return {
        id: hkId(r.hk),
        hk: r.hk,
        g: r.g,
        kPrime: r.kPrime,
        d,
        twoThetaRad: tt,
        twoThetaDeg: tt / DEG,
        thetaDeg: tt / (2 * DEG),
        deviation: r.deviation,
        residual: laueResidual2D(ewald.k, r.g)
      }
    })
    .sort((x, y) => x.twoThetaRad - y.twoThetaRad || Math.abs(x.deviation) - Math.abs(y.deviation))

  let nearestPoint: { readonly hk: Vec2; readonly g: Vec2; readonly deviation: number } | null = null
  for (const pt of ewald.points) {
    if (!nearestPoint || Math.abs(pt.deviation) < Math.abs(nearestPoint.deviation)) {
      nearestPoint = { hk: pt.hk, g: pt.g, deviation: pt.deviation }
    }
  }

  // Modalità Laue policromatico
  const laueRaw: LaueReflection2D[] =
    mode === 'laue'
      ? laue2D({
          recip: spec.recip,
          lambdaMin,
          lambdaMax,
          incidentAngle: incidentAngleRad,
          crystalRotation: crystalRotationRad
        })
      : []
  const kHat: Vec2 = [Math.cos(incidentAngleRad), Math.sin(incidentAngleRad)]
  const laueReflections: LaueReflectionRow[] = laueRaw
    .map((r) => {
      const d = TWO_PI / norm2(r.g)
      const kVec = scale2(kHat, waveNumber(r.lambda))
      const tt = braggTwoThetaFromD(d, r.lambda) ?? r.twoTheta
      return {
        id: hkId(r.hk),
        hk: r.hk,
        g: r.g,
        lambda: r.lambda,
        k: kVec,
        kPrime: r.kPrime,
        d,
        twoThetaRad: tt,
        twoThetaDeg: tt / DEG
      }
    })
    .sort((x, y) => x.twoThetaRad - y.twoThetaRad || x.lambda - y.lambda)

  const kMax = waveNumber(lambdaMin)
  const kMin = waveNumber(lambdaMax)
  const laueOuterCenter = scale2(kHat, -kMax)
  const laueOuterRadius = kMax
  const laueInnerCenter = scale2(kHat, -kMin)
  const laueInnerRadius = kMin

  // Modalità polveri
  const kPerp: Vec2 = [-kHat[1], kHat[0]]
  const powderRaw: PowderRing2D[] = mode === 'powder' ? powderRings2D(spec.recip, lambda) : []
  const powderRings: PowderRingRow[] = powderRaw.map((ring, idx) => {
    const x = -(ring.g * ring.g) / (2 * ewald.radius)
    const y = Math.sqrt(Math.max(0, ring.g * ring.g - x * x))
    const pPlus = add2(scale2(kHat, x), scale2(kPerp, y))
    const pMinus = add2(scale2(kHat, x), scale2(kPerp, -y))
    const kPrimePlus = add2(ewald.k, pPlus)
    const kPrimeMinus = add2(ewald.k, pMinus)
    const tt = braggTwoThetaFromD(ring.d, lambda) ?? ring.twoTheta
    return {
      id: `ring-${idx}`,
      hk: ring.members[0],
      multiplicity: ring.members.length,
      gNorm: ring.g,
      d: ring.d,
      twoThetaRad: tt,
      twoThetaDeg: tt / DEG,
      pPlus,
      pMinus,
      kPrimePlus,
      kPrimeMinus
    }
  })

  // Finestra di visualizzazione (adattamento pulito per tutte le λ e i modi)
  const bMax = Math.max(norm2(spec.recip.a1), norm2(spec.recip.a2))
  const oPad = 1.65 * bMax
  const cRef = mode === 'laue' ? laueOuterCenter : ewald.center
  const rRef = mode === 'laue' ? laueOuterRadius : ewald.radius
  let xMin = Math.min(-oPad, cRef[0] - rRef * 1.1)
  let xMax = Math.max(oPad, cRef[0] + rRef * 1.1)
  let yMin = Math.min(-oPad, cRef[1] - rRef * 1.1)
  let yMax = Math.max(oPad, cRef[1] + rRef * 1.1)
  if (mode === 'powder' && powderRings.length > 0) {
    const maxRing = powderRings[powderRings.length - 1].gNorm * 1.08
    xMin = Math.min(xMin, -maxRing)
    xMax = Math.max(xMax, maxRing)
    yMin = Math.min(yMin, -maxRing)
    yMax = Math.max(yMax, maxRing)
  }
  const fitBounds = { xMin, xMax, yMin, yMax }
  const fitTo: Vec2[] = [
    [xMin, yMin],
    [xMax, yMax]
  ]

  // Punti di sfondo del reticolo reciproco entro una cornice leggermente più ampia della vista
  const span = Math.max(xMax - xMin, yMax - yMin)
  const gridWin = {
    kind: 'rect' as const,
    xMin: xMin - 0.35 * span,
    xMax: xMax + 0.35 * span,
    yMin: yMin - 0.35 * span,
    yMax: yMax + 0.35 * span
  }
  const recipRot = ewald.recip
  const gridPoints = latticePoints2D(recipRot, gridWin).map((q) => ({
    id: hkId([q.n1, q.n2]),
    hk: [q.n1, q.n2] as Vec2,
    p: q.r
  }))

  const activeLam = mode === 'laue' ? lambdaMin : lambda
  const beyondBraggLimit = activeLam > 2 * spec.dMax + 1e-9

  return {
    mode,
    latticeKind,
    a,
    direct: spec.direct,
    recipUnrotated: spec.recip,
    recipRotated: recipRot,
    dMax: spec.dMax,
    lambda,
    lambdaMin,
    lambdaMax,
    incidentAngleRad,
    crystalRotationDeg,
    crystalRotationRad,
    k: mode === 'laue' ? scale2(kHat, waveNumber(lambdaMin)) : ewald.k,
    kNorm,
    center: mode === 'laue' ? laueOuterCenter : ewald.center,
    reachRadius: 2 * kNorm,
    tolerance,
    beyondBraggLimit,
    ewald,
    monoReflections,
    nearestPoint,
    laueReflections,
    laueInnerCenter,
    laueInnerRadius,
    laueOuterCenter,
    laueOuterRadius,
    powderRings,
    gridPoints,
    fitTo,
    fitBounds
  }
}

/**
 * Calcola l'angolo di rotazione del cristallo (gradi in [-180, 180]) più vicino a
 * `currentDeg` che porta il vettore non ruotato `G₀ = h b₁ + k b₂` esattamente sulla
 * circonferenza di Ewald (|k + R(φ)G₀| = k). Restituisce null se |G₀| = 0 o |G₀| > 2k.
 */
export function crystalRotationForReflection(
  recipUnrotated: Lattice2D,
  hk: Vec2,
  lambda: number,
  incidentAngleDeg: number,
  currentDeg: number
): number | null {
  if (hk[0] === 0 && hk[1] === 0) return null
  const g0 = add2(scale2(recipUnrotated.a1, hk[0]), scale2(recipUnrotated.a2, hk[1]))
  const gLen = norm2(g0)
  const kMag = waveNumber(lambda)
  if (gLen < 1e-9 || gLen > 2 * kMag * (1 + 1e-9)) return null
  const ratio = Math.max(-1, Math.min(1, -gLen / (2 * kMag)))
  const delta = Math.acos(ratio)
  const gAng = Math.atan2(g0[1], g0[0])
  const inc = incidentAngleDeg * DEG
  const wrapDeg = (rad: number): number => {
    let deg = ((rad / DEG + 180) % 360 + 360) % 360 - 180
    if (deg <= -180) deg += 360
    return deg
  }
  const c1 = wrapDeg(inc + delta - gAng)
  const c2 = wrapDeg(inc - delta - gAng)
  const angDist = (aDeg: number, bDeg: number): number => Math.abs(wrapDeg((aDeg - bDeg) * DEG))
  return angDist(c1, currentDeg) <= angDist(c2, currentDeg) ? c1 : c2
}

/** Poligono della lunetta compresa tra la circonferenza di λ_min (esterna) e λ_max (interna). */
export function buildLaueBandPolygon(
  outerCenter: Vec2,
  outerRadius: number,
  innerCenter: Vec2,
  innerRadius: number,
  incidentAngleRad: number,
  steps = NUMERICS.lauePolygonSteps
): Vec2[] {
  const pts: Vec2[] = []
  // Entrambe le circonferenze passano per O = (0, 0) ad angolo `incidentAngleRad` dal centro
  for (let i = 0; i <= steps; i++) {
    const t = incidentAngleRad + (TWO_PI * i) / steps
    pts.push([outerCenter[0] + outerRadius * Math.cos(t), outerCenter[1] + outerRadius * Math.sin(t)])
  }
  for (let i = steps; i >= 0; i--) {
    const t = incidentAngleRad + (TWO_PI * i) / steps
    pts.push([innerCenter[0] + innerRadius * Math.cos(t), innerCenter[1] + innerRadius * Math.sin(t)])
  }
  return pts
}

/** Spicchio e arco per l'angolo 2θ al vertice C = −k tra k e k'. */
export function buildTwoThetaArc(
  center: Vec2,
  kVec: Vec2,
  kPrimeVec: Vec2,
  radius: number,
  steps = 20
): { readonly sector: Vec2[]; readonly arc: Vec2[]; readonly bisectorAngle: number; readonly span: number } | null {
  const a0 = Math.atan2(kVec[1], kVec[0])
  const a1 = Math.atan2(kPrimeVec[1], kPrimeVec[0])
  let diff = a1 - a0
  while (diff > Math.PI) diff -= TWO_PI
  while (diff < -Math.PI) diff += TWO_PI
  if (Math.abs(diff) < 1e-4 || !(radius > 0)) return null
  const arcPts: Vec2[] = []
  for (let i = 0; i <= steps; i++) {
    const ang = a0 + (diff * i) / steps
    arcPts.push([center[0] + radius * Math.cos(ang), center[1] + radius * Math.sin(ang)])
  }
  return {
    sector: [center, ...arcPts],
    arc: [...arcPts, ...arcPts.slice(0, -1).reverse()],
    bisectorAngle: a0 + diff / 2,
    span: Math.abs(diff)
  }
}

/** Riferimento per verificare la spaziatura nel test Ewald + Bragg. */
export function directSpacingForHk(direct: Lattice2D, hk: Vec2): number {
  return dSpacing2D(direct, hk)
}

// ═════════════════════════════════════════════════════════════════════════════
// Layout anti-collisione delle etichette 2D in Vista 1
// ═════════════════════════════════════════════════════════════════════════════

export interface EwaldLabel2D {
  readonly id: string
  readonly at: Vec2
  readonly text: string
  readonly color: string
  readonly size: number
  readonly dx: number
  readonly dy: number
  readonly bold?: boolean
  readonly italic?: boolean
  readonly backdrop?: boolean
  readonly quantity?: QuantityId
}

export interface EwaldLabelColors {
  readonly origin: string
  readonly k: string
  readonly kPrime: string
  readonly reciprocal: string
  readonly braggAngle: string
  readonly lambda: string
}

export interface LabelBoxPx {
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}

export const EWALD_LABEL_VIEWPORTS = [
  { w: 620, h: 520 },
  { w: 500, h: 500 },
  { w: 430, h: 360 }
] as const

const SUB_SUP_RE = /[_^{}]/g

function approxLabelWidthPx(text: string, size: number, bold: boolean): number {
  const clean = text.replace(SUB_SUP_RE, '')
  const charW = (bold ? 0.64 : 0.58) * size
  return Math.max(8, clean.length * charW)
}

export function ewaldViewportTransform(
  fitBounds: EwaldModel['fitBounds'],
  w: number,
  h: number,
  fitPadding = 0.08
): { readonly cx: number; readonly cy: number; readonly scale: number; readonly toPx: (p: Vec2) => Vec2 } {
  const spanX = Math.max(1e-6, fitBounds.xMax - fitBounds.xMin)
  const spanY = Math.max(1e-6, fitBounds.yMax - fitBounds.yMin)
  const cx = (fitBounds.xMin + fitBounds.xMax) / 2
  const cy = (fitBounds.yMin + fitBounds.yMax) / 2
  const upp = Math.max(spanX / w, spanY / h) * (1 + 2 * fitPadding)
  const scale = 1 / Math.max(1e-9, upp)
  const toPx = (p: Vec2): Vec2 => [w / 2 + (p[0] - cx) * scale, h / 2 - (p[1] - cy) * scale]
  return { cx, cy, scale, toPx }
}

export function labelBoxPx(
  label: Pick<EwaldLabel2D, 'at' | 'text' | 'size' | 'dx' | 'dy' | 'bold' | 'backdrop'>,
  fitBounds: EwaldModel['fitBounds'],
  w: number,
  h: number
): LabelBoxPx {
  const { toPx } = ewaldViewportTransform(fitBounds, w, h)
  const [x, y] = toPx(label.at)
  const cx = x + label.dx
  const cy = y + label.dy
  const tw = approxLabelWidthPx(label.text, label.size, !!label.bold)
  const padX = label.backdrop === false ? 1 : 3.5
  return {
    x0: cx - tw / 2 - padX,
    x1: cx + tw / 2 + padX,
    y0: cy - label.size * 0.92,
    y1: cy + label.size * 0.38
  }
}

export function boxesOverlapPx(a: LabelBoxPx, b: LabelBoxPx, margin = 2): boolean {
  return !(a.x1 + margin <= b.x0 || b.x1 + margin <= a.x0 || a.y1 + margin <= b.y0 || b.y1 + margin <= a.y0)
}

function circleHitsBoxPx(c: Vec2, r: number, box: LabelBoxPx): boolean {
  const nx = Math.max(box.x0, Math.min(c[0], box.x1))
  const ny = Math.max(box.y0, Math.min(c[1], box.y1))
  return Math.hypot(nx - c[0], ny - c[1]) <= r
}

function segIntersectsSeg(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const cross = (p: Vec2, q: Vec2, r: Vec2): number => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
  const d1 = cross(c, d, a)
  const d2 = cross(c, d, b)
  const d3 = cross(a, b, c)
  const d4 = cross(a, b, d)
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
}

function segmentHitsBoxPx(p0: Vec2, p1: Vec2, box: LabelBoxPx, pad = 2): boolean {
  const x0 = box.x0 - pad
  const y0 = box.y0 - pad
  const x1 = box.x1 + pad
  const y1 = box.y1 + pad
  const inside = (p: Vec2): boolean => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1
  if (inside(p0) || inside(p1)) return true
  if (Math.max(p0[0], p1[0]) < x0 || Math.min(p0[0], p1[0]) > x1 || Math.max(p0[1], p1[1]) < y0 || Math.min(p0[1], p1[1]) > y1) {
    return false
  }
  const c0: Vec2 = [x0, y0]
  const c1: Vec2 = [x1, y0]
  const c2: Vec2 = [x1, y1]
  const c3: Vec2 = [x0, y1]
  return (
    segIntersectsSeg(p0, p1, c0, c1) ||
    segIntersectsSeg(p0, p1, c1, c2) ||
    segIntersectsSeg(p0, p1, c2, c3) ||
    segIntersectsSeg(p0, p1, c3, c0)
  )
}

interface ShaftSpec {
  readonly id: string
  readonly from: Vec2
  readonly to: Vec2
}

interface CircleSpec {
  readonly id: string
  readonly at: Vec2
  readonly rPx: number
}

interface Candidate {
  readonly at: Vec2
  readonly dx: number
  readonly dy: number
  readonly prefPenalty: number
}

function vectorCandidates(from: Vec2, to: Vec2): Candidate[] {
  const diff = sub2(to, from)
  const len = norm2(diff)
  const ux = len > 1e-9 ? diff[0] / len : 1
  const uy = len > 1e-9 ? diff[1] / len : 0
  // In pixel: +ux a destra, -uy verso il basso
  const pxUx = ux
  const pxUy = -uy
  const nx = -pxUy
  const ny = pxUx
  const cands: Candidate[] = []
  for (const frac of [0.52, 0.68, 0.36, 0.82, 0.2]) {
    const pt = add2(from, scale2(diff, frac))
    const bias = Math.abs(frac - 0.52) * 20
    cands.push(
      { at: pt, dx: nx * 15, dy: ny * 15 + 4, prefPenalty: bias },
      { at: pt, dx: -nx * 15, dy: -ny * 15 + 4, prefPenalty: bias + 3 },
      { at: pt, dx: nx * 24, dy: ny * 24 + 4, prefPenalty: bias + 12 },
      { at: pt, dx: -nx * 24, dy: -ny * 24 + 4, prefPenalty: bias + 14 },
      { at: pt, dx: nx * 34, dy: ny * 34 + 4, prefPenalty: bias + 28 },
      { at: pt, dx: -nx * 34, dy: -ny * 34 + 4, prefPenalty: bias + 30 }
    )
  }
  for (const dist of [16, 26, 36]) {
    cands.push(
      { at: to, dx: pxUx * dist + nx * 10, dy: pxUy * dist + ny * 10 + 4, prefPenalty: 20 + dist * 0.5 },
      { at: to, dx: pxUx * dist - nx * 10, dy: pxUy * dist - ny * 10 + 4, prefPenalty: 22 + dist * 0.5 },
      { at: from, dx: -pxUx * dist + nx * 10, dy: -pxUy * dist + ny * 10 + 4, prefPenalty: 34 + dist * 0.5 }
    )
  }
  return cands
}

/**
 * Posiziona tutte le etichette di Vista 1 (`O`, `k`, `k'`, `G`, `2θ`) evitando sovrapposizioni
 * reciproche, con i vettori, i punti reticolari e i bordi in tutti i viewport di riferimento.
 */
export function layoutEwaldLabels2D(
  model: EwaldModel,
  selectedId: string | null,
  colors: EwaldLabelColors
): EwaldLabel2D[] {
  const { mode, fitBounds, k, center, gridPoints } = model

  // Identifica la geometria attiva da etichettare
  let activeFrom: Vec2 | null = null
  let activeTip: Vec2 | null = null
  let activeKPrime: Vec2 | null = null
  let twoThetaAngle = 0
  let twoThetaBisector = 0

  if (mode === 'mono' && model.monoReflections.length > 0) {
    const r = model.monoReflections.find((x) => x.id === selectedId) ?? model.monoReflections[0]
    activeFrom = center
    activeTip = r.g
    activeKPrime = r.kPrime
    const arc = buildTwoThetaArc(center, k, r.kPrime, 1)
    if (arc) {
      twoThetaAngle = arc.span
      twoThetaBisector = arc.bisectorAngle
    }
  } else if (mode === 'laue' && model.laueReflections.length > 0) {
    const r = model.laueReflections.find((x) => x.id === selectedId) ?? model.laueReflections[0]
    activeFrom = scale2(r.k, -1)
    activeTip = r.g
    activeKPrime = r.kPrime
    const arc = buildTwoThetaArc(activeFrom, r.k, r.kPrime, 1)
    if (arc) {
      twoThetaAngle = arc.span
      twoThetaBisector = arc.bisectorAngle
    }
  } else if (mode === 'powder' && model.powderRings.length > 0) {
    const r = model.powderRings.find((x) => x.id === selectedId) ?? model.powderRings[0]
    activeFrom = center
    activeTip = r.pPlus
    activeKPrime = r.kPrimePlus
    const arc = buildTwoThetaArc(center, k, r.kPrimePlus, 1)
    if (arc) {
      twoThetaAngle = arc.span
      twoThetaBisector = arc.bisectorAngle
    }
  }

  const shafts: ShaftSpec[] = [{ id: 'k', from: center, to: [0, 0] }]
  if (activeFrom && activeTip && activeKPrime) {
    shafts.push(
      { id: 'kPrime', from: activeFrom, to: activeTip },
      { id: 'G', from: [0, 0], to: activeTip }
    )
    if (mode === 'powder') {
      const r = model.powderRings.find((x) => x.id === selectedId) ?? model.powderRings[0]
      shafts.push(
        { id: 'kPrimeMinus', from: center, to: r.pMinus },
        { id: 'GMinus', from: [0, 0], to: r.pMinus }
      )
    }
  }

  const circles: CircleSpec[] = [
    { id: 'origin', at: [0, 0], rPx: 7 },
    { id: 'center', at: center, rPx: 6 }
  ]
  if (activeTip) circles.push({ id: 'activeG', at: activeTip, rPx: 7 })

  const dots = gridPoints.filter((g) => g.hk[0] !== 0 || g.hk[1] !== 0).map((g) => g.p)
  const placed: { readonly label: EwaldLabel2D; readonly boxes: readonly LabelBoxPx[] }[] = []

  const scoreCandidate = (
    cand: Candidate,
    text: string,
    size: number,
    bold: boolean,
    backdrop: boolean,
    ownShaftId: string | null,
    skipCircleId: string | null
  ): { readonly penalty: number; readonly boxes: LabelBoxPx[] } => {
    let penalty = cand.prefPenalty
    const boxes: LabelBoxPx[] = []
    for (const vp of EWALD_LABEL_VIEWPORTS) {
      const box = labelBoxPx(
        { at: cand.at, text, size, dx: cand.dx, dy: cand.dy, bold, backdrop },
        fitBounds,
        vp.w,
        vp.h
      )
      boxes.push(box)
      if (box.x0 < 6 || box.x1 > vp.w - 6 || box.y0 < 8 || box.y1 > vp.h - 6) penalty += 10000
      for (const p of placed) {
        if (boxesOverlapPx(box, p.boxes[boxes.length - 1], 2.5)) penalty += 50000
      }
      const { toPx } = ewaldViewportTransform(fitBounds, vp.w, vp.h)
      for (const c of circles) {
        if (c.id === skipCircleId) continue
        if (circleHitsBoxPx(toPx(c.at), c.rPx, box)) penalty += 1500
      }
      for (const s of shafts) {
        const p0 = toPx(s.from)
        const p1 = toPx(s.to)
        if (segmentHitsBoxPx(p0, p1, box, 2)) penalty += s.id === ownShaftId ? 380 : 650
      }
      if (dots.length <= 160) {
        for (const d of dots) {
          if (circleHitsBoxPx(toPx(d), 4, box)) penalty += 80
        }
      }
    }
    return { penalty, boxes }
  }

  const pickBest = (
    spec: Omit<EwaldLabel2D, 'at' | 'dx' | 'dy'>,
    cands: readonly Candidate[],
    ownShaftId: string | null,
    skipCircleId: string | null
  ): void => {
    let bestCand = cands[0]
    let bestScore = scoreCandidate(bestCand, spec.text, spec.size, !!spec.bold, spec.backdrop !== false, ownShaftId, skipCircleId)
    for (let i = 1; i < cands.length; i++) {
      const sc = scoreCandidate(cands[i], spec.text, spec.size, !!spec.bold, spec.backdrop !== false, ownShaftId, skipCircleId)
      if (sc.penalty < bestScore.penalty) {
        bestScore = sc
        bestCand = cands[i]
      }
    }
    placed.push({
      label: { ...spec, at: bestCand.at, dx: bestCand.dx, dy: bestCand.dy },
      boxes: bestScore.boxes
    })
  }

  // 1. Etichette vettori principali
  const kFrom = mode === 'laue' && activeFrom ? activeFrom : center
  pickBest(
    { id: 'vec-k', text: 'k', color: colors.k, size: 14, bold: true, backdrop: true, quantity: 'k' },
    vectorCandidates(kFrom, [0, 0]),
    'k',
    null
  )

  if (activeFrom && activeTip && activeKPrime) {
    pickBest(
      { id: 'vec-kPrime', text: "k'", color: colors.kPrime, size: 14, bold: true, backdrop: true, quantity: 'k' },
      vectorCandidates(activeFrom, activeTip),
      'kPrime',
      null
    )
    pickBest(
      { id: 'vec-G', text: 'G', color: colors.reciprocal, size: 14, bold: true, backdrop: true, quantity: 'a' },
      vectorCandidates([0, 0], activeTip),
      'G',
      'activeG'
    )
    if (twoThetaAngle > 1e-3) {
      const refK = mode === 'laue' ? sub2([0, 0], activeFrom) : k
      const kLen = norm2(refK)
      const dir: Vec2 = [Math.cos(twoThetaBisector), Math.sin(twoThetaBisector)]
      const pxDir: Vec2 = [dir[0], -dir[1]]
      const pxPerp: Vec2 = [-pxDir[1], pxDir[0]]
      const thCands: Candidate[] = [
        // Dietro il vertice C quando l'angolo 2θ è molto stretto
        { at: activeFrom, dx: -pxDir[0] * 18 + pxPerp[0] * 8, dy: -pxDir[1] * 18 + pxPerp[1] * 8 + 4, prefPenalty: 26 },
        { at: activeFrom, dx: -pxDir[0] * 18 - pxPerp[0] * 8, dy: -pxDir[1] * 18 - pxPerp[1] * 8 + 4, prefPenalty: 28 }
      ]
      for (const f of [0.34, 0.48, 0.22, 0.72, 0.92, 1.12]) {
        const pt = add2(activeFrom, scale2(dir, kLen * f))
        const pen = Math.abs(f - 0.36) * 18
        thCands.push(
          { at: pt, dx: 0, dy: 4, prefPenalty: pen },
          { at: pt, dx: pxDir[0] * 16, dy: pxDir[1] * 16 + 4, prefPenalty: pen + 10 },
          { at: pt, dx: pxPerp[0] * 18, dy: pxPerp[1] * 18 + 4, prefPenalty: pen + 18 },
          { at: pt, dx: -pxPerp[0] * 18, dy: -pxPerp[1] * 18 + 4, prefPenalty: pen + 20 },
          { at: pt, dx: pxPerp[0] * 28, dy: pxPerp[1] * 28 + 4, prefPenalty: pen + 26 },
          { at: pt, dx: -pxPerp[0] * 28, dy: -pxPerp[1] * 28 + 4, prefPenalty: pen + 28 },
          { at: pt, dx: pxDir[0] * 26 + pxPerp[0] * 14, dy: pxDir[1] * 26 + pxPerp[1] * 14 + 4, prefPenalty: pen + 30 },
          { at: pt, dx: pxDir[0] * 26 - pxPerp[0] * 14, dy: pxDir[1] * 26 - pxPerp[1] * 14 + 4, prefPenalty: pen + 32 }
        )
      }
      pickBest(
        { id: 'lbl-2theta', text: '2θ', color: colors.braggAngle, size: 12.5, italic: true, backdrop: true, quantity: 'braggAngle' },
        thCands,
        null,
        null
      )
    }
  }

  // 2. Etichetta origine O
  pickBest(
    { id: 'origin-O', text: 'O', color: colors.origin, size: 12.5, italic: true, backdrop: true },
    [
      { at: [0, 0], dx: 13, dy: 14, prefPenalty: 0 },
      { at: [0, 0], dx: 13, dy: -10, prefPenalty: 3 },
      { at: [0, 0], dx: -13, dy: 14, prefPenalty: 5 },
      { at: [0, 0], dx: -13, dy: -10, prefPenalty: 7 },
      { at: [0, 0], dx: 20, dy: 4, prefPenalty: 12 },
      { at: [0, 0], dx: -20, dy: 4, prefPenalty: 14 },
      { at: [0, 0], dx: 0, dy: 20, prefPenalty: 18 },
      { at: [0, 0], dx: 0, dy: -16, prefPenalty: 20 }
    ],
    null,
    'origin'
  )

  // 3. Etichetta cerchio di Ewald lungo un punto libero della circonferenza
  const ewaldCircleCands: Candidate[] = []
  const angles = [0.65 * Math.PI, 0.85 * Math.PI, -0.7 * Math.PI, 0.35 * Math.PI, -0.35 * Math.PI]
  for (let i = 0; i < angles.length; i++) {
    const ang = angles[i]
    const onCircle: Vec2 = [center[0] + model.kNorm * Math.cos(ang), center[1] + model.kNorm * Math.sin(ang)]
    ewaldCircleCands.push({
      at: onCircle,
      dx: Math.cos(ang) * 12,
      dy: -Math.sin(ang) * 12 - 4,
      prefPenalty: i * 4
    })
  }
  const ewaldText = mode === 'laue' ? 'λ_{min}' : 'cerchio di Ewald'
  // Inserisci l'etichetta solo se non collide con nulla
  let bestEwaldCand: Candidate | null = null
  let bestEwaldScore: { penalty: number; boxes: LabelBoxPx[] } | null = null
  for (const c of ewaldCircleCands) {
    const sc = scoreCandidate(c, ewaldText, 11, false, true, null, null)
    if (!bestEwaldScore || sc.penalty < bestEwaldScore.penalty) {
      bestEwaldScore = sc
      bestEwaldCand = c
    }
  }
  if (bestEwaldCand && bestEwaldScore && bestEwaldScore.penalty < 2000) {
    placed.push({
      label: {
        id: 'lbl-ewald-circle',
        at: bestEwaldCand.at,
        dx: bestEwaldCand.dx,
        dy: bestEwaldCand.dy,
        text: ewaldText,
        color: colors.lambda,
        size: 11,
        italic: false,
        backdrop: true,
        quantity: 'lambda'
      },
      boxes: bestEwaldScore.boxes
    })
  }

  return placed.map((p) => p.label)
}

// ═════════════════════════════════════════════════════════════════════════════
// Modello Vista 2: Somma reticolare 1D (dispensa §13, r. 2107–2167, E28)
// ═════════════════════════════════════════════════════════════════════════════

export interface PhasorStep {
  readonly index: number
  readonly phaseRad: number
  readonly re: number
  readonly im: number
  readonly cumRe: number
  readonly cumIm: number
}

export interface LatticeSumModel {
  readonly n: number
  readonly kg: number
  readonly ka: number
  readonly intensity: number
  readonly normalizedIntensity: number
  readonly maxIntensity: number
  readonly phasors: readonly PhasorStep[]
  readonly totalRe: number
  readonly totalIm: number
  readonly amplitude: number
  /** Sfasamento tra atomi adiacenti in gradi modulo 360°, in [-180, 180] o [0, 360). */
  readonly stepPhaseDeg: number
  readonly peakHalfWidth: number
  readonly aligned: boolean
  readonly cancelled: boolean
}

/**
 * Calcola somma reticolare e fasori e^{-inKa} (supporta N interpolato continuo nella curva,
 * mentre `phasors` usa `Math.round(n)` atomi discreti).
 */
export function buildLatticeSumModel(n: number, kg: number): LatticeSumModel {
  const nInt = Math.max(1, Math.round(n))
  const ka = TWO_PI * kg
  const lo = Math.max(1, Math.floor(n))
  const hi = Math.max(1, Math.ceil(n))
  const frac = n - lo
  const iLo = latticeSum1D(lo, ka)
  const iHi = hi === lo ? iLo : latticeSum1D(hi, ka)
  const intensity = hi === lo ? iLo : iLo + (iHi - iLo) * frac
  const maxIntensity = n * n
  const normalizedIntensity = maxIntensity > 0 ? intensity / maxIntensity : 0

  const phasors: PhasorStep[] = []
  let cumRe = 0
  let cumIm = 0
  for (let j = 0; j < nInt; j++) {
    const phaseRad = -j * ka
    const re = Math.cos(phaseRad)
    const im = Math.sin(phaseRad)
    cumRe += re
    cumIm += im
    phasors.push({ index: j, phaseRad, re, im, cumRe, cumIm })
  }
  const rawDeg = (((ka / DEG) % 360) + 360) % 360
  const stepPhaseDeg = rawDeg > 359.995 ? 0 : rawDeg
  const aligned = Math.abs(kg - Math.round(kg)) < 0.005
  const cancelled = !aligned && normalizedIntensity < 0.05

  return {
    n: nInt,
    kg,
    ka,
    intensity,
    normalizedIntensity,
    maxIntensity,
    phasors,
    totalRe: cumRe,
    totalIm: cumIm,
    amplitude: Math.hypot(cumRe, cumIm),
    stepPhaseDeg,
    peakHalfWidth: 1 / n,
    aligned,
    cancelled
  }
}

export interface SumCurve {
  readonly x: Float64Array
  readonly y: Float64Array
}

/** Curva normalizzata I(K)/N² = sin²(NKa/2)/(N² sin²(Ka/2)) per K/G ∈ [0, 2,5]. */
export function buildSumCurve(n: number, samples = NUMERICS.sumSamples): SumCurve {
  const x = new Float64Array(samples)
  const y = new Float64Array(samples)
  const n2 = n * n
  for (let i = 0; i < samples; i++) {
    const kg = (2.5 * i) / (samples - 1)
    x[i] = kg
    y[i] = latticeSum1D(n, TWO_PI * kg) / n2
  }
  return { x, y }
}

/** Formatta K/G con due decimali per etichette compatte. */
export function formatKg(kg: number): string {
  return formatNumber(kg, 2)
}

/** Calcola l'angolo esatto 2θ (gradi) tra due vettori (per verifiche in test). */
export function angleDegBetween(u: Vec2, v: Vec2): number {
  return angleBetween2(u, v) / DEG
}

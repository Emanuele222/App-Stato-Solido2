/**
 * Calcoli di presentazione della sezione «Zone di Brillouin» (dispensa §13, r. 2310–2390;
 * E33 r. 3497–3503). Tutta la geometria di base (reticolo reciproco, rette di Bragg, zone 2D,
 * ripiegamento, poliedro 3D della 1ª zona, punti notevoli FCC) viene da `physics/lattice.ts`.
 * Niente React né DOM.
 */
import {
  add2,
  bccLattice,
  braggLines2D,
  braggPlaneSignedDistance2D,
  brillouinZoneIndex2D,
  brillouinZones2D,
  cellArea2D,
  cross2,
  dot2,
  fccBrillouinPath,
  fccBrillouinPoints,
  fccLattice,
  firstBrillouinZone3D,
  foldPolygonToFirstZone2D,
  foldToFirstZone2D,
  lattice2D,
  latticePoints2D,
  norm2,
  polygonArea,
  polygonCentroid,
  reciprocalLattice2D,
  scale2,
  scLattice,
  sub2,
  translatePolygon,
  type BraggLine2D,
  type BrillouinZone2D,
  type ConvexPolyhedron,
  type Lattice2D,
  type Lattice3D,
  type Polygon2,
  type Vec2,
  type Vec3
} from '../../physics'
import type { QuantityId } from '../../ui/theme'
import { PRESETS_2D, type Lattice2DId, type Lattice3DId } from './manifest'

const TWO_PI = 2 * Math.PI
const DEG = Math.PI / 180

export interface Brillouin2DModel {
  readonly kind: Lattice2DId
  readonly a: number
  readonly shells: number
  readonly direct: Lattice2D
  readonly recip: Lattice2D
  /** Area diretta Ω₂ (Å²). */
  readonly omegaDirect: number
  /** Area della cella primitiva reciproca = (2π)²/Ω₂ (Å⁻²). */
  readonly zoneAreaExpected: number
  /** Zone 1…shells (ciascuna con area = (2π)²/Ω₂). */
  readonly zones: readonly BrillouinZone2D[]
  /** Rette di Bragg che delimitano le zone 1…shells, ordinate per distanza |G|/2. */
  readonly braggLines: readonly BraggLine2D[]
  /** Semi-ampiezza consigliata della finestra 2D (Å⁻¹). */
  readonly windowHalf: number
  /** Punti del reticolo reciproco nella finestra di lavoro. */
  readonly recipPoints: readonly { readonly id: string; readonly hk: Vec2; readonly p: Vec2 }[]
}

export interface FoldedPiece2D {
  /** Poligono già traslato di −G dentro la 1ª zona. */
  readonly target: Polygon2
  /** Vettore G di ripiegamento (a t = 0 il pezzo sta in target + G). */
  readonly g: Vec2
}

export interface BraggHit {
  readonly line: BraggLine2D
  /** k′ = k − G (r. 2332). */
  readonly kPrime: Vec2
  /** k·(½G). */
  readonly lhs: number
  /** (½G)². */
  readonly rhs: number
}

export interface KAnalysis2D {
  readonly k: Vec2
  readonly kNorm: number
  /** Indice 1, 2, 3… della zona di Brillouin in cui cade k. */
  readonly zoneIndex: number
  /** Ripiegamento nella 1ª zona: k_rid = k − G. */
  readonly folded: { readonly k: Vec2; readonly g: Vec2; readonly hk: Vec2 }
  /** Piani di Bragg visibili toccati da k (vuoto se k è interno a una zona). */
  readonly hits: readonly BraggHit[]
  /** Piano di Bragg visibile più vicino (per il controllo live k·(½G) vs (½G)²). */
  readonly nearest: {
    readonly line: BraggLine2D
    readonly signedDist: number
    readonly lhs: number
    readonly rhs: number
  } | null
}

export interface Brillouin3DModel {
  readonly kind: Lattice3DId
  readonly a: number
  readonly direct: Lattice3D
  readonly polyhedron: ConvexPolyhedron
  /** Facce con vertici 3D ordinati e se ciascuna è esagonale (utile per colorare FCC). */
  readonly faces: readonly { readonly vertices: readonly Vec3[]; readonly sides: number }[]
  readonly hexFaces: number
  readonly squareFaces: number
  readonly rhombicFaces: number
  readonly totalFaces: number
  readonly volume: number
  /** Volume atteso in unità di (2π/a)³: 4 per FCC, 2 per BCC, 1 per SC. */
  readonly volumeFactor: 4 | 2 | 1
  /** Punti di alta simmetria etichettati. */
  readonly points: readonly { readonly label: string; readonly k: Vec3 }[]
  /** Segmenti del cammino L–Γ–X–W–K–Γ (solo per FCC, vuoto altrove). */
  readonly pathSegments: readonly { readonly id: string; readonly from: Vec3; readonly to: Vec3 }[]
}

// ─── costruzione 2D ──────────────────────────────────────────────────────────

export function directLattice2D(kind: Lattice2DId, a: number): Lattice2D {
  const preset = PRESETS_2D.find((p) => p.id === kind) ?? PRESETS_2D[0]
  return lattice2D(a, preset.ratio, preset.phiDeg * DEG)
}

/** Verifica se almeno un lato di un poligono giace sulla retta k·(½G) = (½G)². */
function lineFormsZoneEdge(line: BraggLine2D, zones: readonly BrillouinZone2D[], minLen: number): boolean {
  const gNorm = norm2(line.g)
  const tol = 1e-5 * Math.max(1e-9, gNorm)
  for (const z of zones) {
    for (const poly of z.pieces) {
      for (let i = 0; i < poly.length; i++) {
        const p0 = poly[i]
        const p1 = poly[(i + 1) % poly.length]
        if (norm2(sub2(p1, p0)) < minLen) continue
        if (
          Math.abs(braggPlaneSignedDistance2D(p0, line.g)) <= tol &&
          Math.abs(braggPlaneSignedDistance2D(p1, line.g)) <= tol
        ) {
          return true
        }
      }
    }
  }
  return false
}

export function buildBrillouin2DModel(kind: Lattice2DId, a: number, shells: number): Brillouin2DModel {
  const direct = directLattice2D(kind, a)
  const recip = reciprocalLattice2D(direct)
  const omegaDirect = cellArea2D(direct)
  const zoneAreaExpected = (TWO_PI * TWO_PI) / omegaDirect
  const zones = brillouinZones2D(recip, shells)

  let maxExtent = Math.max(norm2(recip.a1), norm2(recip.a2))
  for (const z of zones) {
    for (const poly of z.pieces) {
      for (const v of poly) maxExtent = Math.max(maxExtent, Math.abs(v[0]), Math.abs(v[1]))
    }
  }
  const minEdgeLen = 1e-5 * Math.sqrt(zoneAreaExpected)
  const candLines = braggLines2D(recip, maxExtent * 1.45)
  const braggLines = candLines.filter((L) => lineFormsZoneEdge(L, zones, minEdgeLen))

  // Spazio sufficiente attorno alle zone perché etichette e punti G siano sempre leggibili
  const windowHalf = Math.max(maxExtent * 1.24, 1.3 * Math.max(norm2(recip.a1), norm2(recip.a2)))
  const ptsReach = windowHalf * 2.2
  const recipPoints = latticePoints2D(recip, {
    kind: 'rect',
    xMin: -ptsReach,
    xMax: ptsReach,
    yMin: -ptsReach,
    yMax: ptsReach
  }).map((q) => ({ id: `${q.n1},${q.n2}`, hk: [q.n1, q.n2] as Vec2, p: q.r }))

  return {
    kind,
    a,
    shells,
    direct,
    recip,
    omegaDirect,
    zoneAreaExpected,
    zones,
    braggLines,
    windowHalf,
    recipPoints
  }
}

/** Frammenti della zona `zoneIndex` ripiegati dentro la 1ª zona di Brillouin. */
export function buildFoldedZone2D(recip: Lattice2D, zone: BrillouinZone2D): FoldedPiece2D[] {
  const out: FoldedPiece2D[] = []
  for (const piece of zone.pieces) {
    for (const f of foldPolygonToFirstZone2D(recip, piece)) {
      out.push({ target: f.polygon, g: f.g })
    }
  }
  return out
}

/** Posizione interpolata di un frammento ripiegato per progress ∈ [0, 1] (0 = zona n, 1 = 1ª zona). */
export function interpolatedFoldPolygon(piece: FoldedPiece2D, progress: number): Polygon2 {
  const t = Math.max(0, Math.min(1, progress))
  return translatePolygon(piece.target, scale2(piece.g, 1 - t))
}

/** Centro interno sicuro e area di un pezzo convesso, per decidere dove mettere l'etichetta «n». */
export function pieceLabelPoint(poly: Polygon2): { readonly at: Vec2; readonly area: number } {
  return { at: polygonCentroid(poly), area: polygonArea(poly) }
}

// ─── analisi di k e aggancio ai piani di Bragg ───────────────────────────────

function clampToBox(p: Vec2, half: number): Vec2 {
  return [Math.max(-half, Math.min(half, p[0])), Math.max(-half, Math.min(half, p[1]))]
}

/** Intersezione fra due rette di Bragg k·g₁ = |g₁|²/2 e k·g₂ = |g₂|²/2 (null se parallele). */
function intersectBraggLines(l1: BraggLine2D, l2: BraggLine2D): Vec2 | null {
  const d = cross2(l1.g, l2.g)
  const scale = norm2(l1.g) * norm2(l2.g)
  if (Math.abs(d) <= 1e-8 * scale) return null
  const c1 = dot2(l1.g, l1.g) / 2
  const c2 = dot2(l2.g, l2.g) / 2
  return [(c1 * l2.g[1] - c2 * l1.g[1]) / d, (l1.g[0] * c2 - l2.g[0] * c1) / d]
}

/**
 * Aggancia `raw` al piano di Bragg più vicino (o all'intersezione di due piani di Bragg)
 * se dista meno di `snapRadius` Å⁻¹; limita sempre dentro `[-maxHalf, maxHalf]²`.
 */
export function snapKToBraggLines(
  raw: Vec2,
  braggLines: readonly BraggLine2D[],
  snapRadius: number,
  maxHalf: number
): { readonly k: Vec2; readonly snapped: boolean } {
  const p = clampToBox(raw, maxHalf)
  const near: { line: BraggLine2D; signedDist: number; absDist: number }[] = []
  for (const line of braggLines) {
    const sd = braggPlaneSignedDistance2D(p, line.g)
    const ad = Math.abs(sd)
    if (ad <= snapRadius) near.push({ line, signedDist: sd, absDist: ad })
  }
  if (near.length === 0) return { k: p, snapped: false }
  near.sort((x, y) => x.absDist - y.absDist)

  // Se è vicino a due rette non parallele (vertice di zona), prova l'intersezione esatta.
  if (near.length >= 2) {
    for (let i = 1; i < near.length; i++) {
      const inter = intersectBraggLines(near[0].line, near[i].line)
      if (inter && norm2(sub2(inter, p)) <= snapRadius * 1.6) {
        return { k: clampToBox(inter, maxHalf), snapped: true }
      }
    }
  }

  const best = near[0]
  const nHat = scale2(best.line.g, 1 / norm2(best.line.g))
  const proj = sub2(p, scale2(nHat, best.signedDist))
  return { k: clampToBox(proj, maxHalf), snapped: true }
}

/** Analizza k nello spazio reciproco: indice di zona, ripiegamento e diffrazione di Bragg. */
export function analyzeK2D(recip: Lattice2D, braggLines: readonly BraggLine2D[], k: Vec2): KAnalysis2D {
  const zoneIndex = brillouinZoneIndex2D(recip, k)
  const folded = foldToFirstZone2D(recip, k)
  const hits: BraggHit[] = []
  let nearest: KAnalysis2D['nearest'] = null
  let minAbs = Infinity

  for (const line of braggLines) {
    const gLen = norm2(line.g)
    const sd = braggPlaneSignedDistance2D(k, line.g)
    const ad = Math.abs(sd)
    const halfG = scale2(line.g, 0.5)
    const lhs = dot2(k, halfG)
    const rhs = dot2(halfG, halfG)
    if (ad < minAbs) {
      minAbs = ad
      nearest = { line, signedDist: sd, lhs, rhs }
    }
    // Tolleranza relativa alla scala di |G|: coglie con sicurezza l'aggancio al piano di Bragg
    if (ad <= 1e-3 * gLen) {
      hits.push({ line, kPrime: sub2(k, line.g), lhs, rhs })
    }
  }

  return { k, kNorm: norm2(k), zoneIndex, folded, hits, nearest }
}

/** Segmento del piano di Bragg ritagliato nella finestra `[-half, half]²` per disegnare piani attivi. */
export function braggLineSegmentInBox(line: BraggLine2D, half: number): readonly [Vec2, Vec2] | null {
  const gLen = norm2(line.g)
  if (gLen < 1e-12) return null
  const n = scale2(line.g, 1 / gLen)
  const d = line.distance
  const pts: Vec2[] = []
  const eps = 1e-9 * half
  if (Math.abs(n[1]) > 1e-9) {
    for (const x of [-half, half]) {
      const y = (d - n[0] * x) / n[1]
      if (y >= -half - eps && y <= half + eps) pts.push([x, Math.max(-half, Math.min(half, y))])
    }
  }
  if (Math.abs(n[0]) > 1e-9) {
    for (const y of [-half, half]) {
      const x = (d - n[1] * y) / n[0]
      if (x >= -half - eps && x <= half + eps) {
        const cand: Vec2 = [Math.max(-half, Math.min(half, x)), y]
        if (!pts.some((p) => norm2(sub2(p, cand)) < 1e-7 * half)) pts.push(cand)
      }
    }
  }
  return pts.length >= 2 ? [pts[0], pts[1]] : null
}

// ─── prima zona in 3D ────────────────────────────────────────────────────────

/** Punti notevoli della 1ª zona del BCC (dodecaedro rombico, dispensa / convenzione standard). */
export function bccBrillouinPoints(a: number): readonly { readonly label: string; readonly k: Vec3 }[] {
  const s = TWO_PI / a
  return [
    { label: 'Γ', k: [0, 0, 0] },
    { label: 'H', k: [s, 0, 0] },
    { label: 'N', k: [0.5 * s, 0.5 * s, 0] },
    { label: 'P', k: [0.5 * s, 0.5 * s, 0.5 * s] }
  ]
}

/** Punti notevoli della 1ª zona dello SC (cubo [−π/a, π/a]³) ben separati nella vista 3D iniziale. */
export function scBrillouinPoints(a: number): readonly { readonly label: string; readonly k: Vec3 }[] {
  const h = Math.PI / a
  return [
    { label: 'Γ', k: [0, 0, 0] },
    { label: 'X', k: [0, h, 0] },
    { label: 'M', k: [0, h, h] },
    { label: 'R', k: [-h, h, h] }
  ]
}

export function buildBrillouin3DModel(kind: Lattice3DId, a: number): Brillouin3DModel {
  const direct = kind === 'fcc' ? fccLattice(a) : kind === 'bcc' ? bccLattice(a) : scLattice(a)
  const polyhedron = firstBrillouinZone3D(direct)
  const faces = polyhedron.faces.map((f) => ({
    vertices: f.vertices.map((i) => polyhedron.vertices[i]),
    sides: f.vertices.length
  }))

  let hexFaces = 0
  let squareFaces = 0
  let rhombicFaces = 0
  if (kind === 'fcc') {
    for (const f of faces) {
      if (f.sides === 6) hexFaces++
      else if (f.sides === 4) squareFaces++
    }
  } else if (kind === 'bcc') {
    rhombicFaces = faces.length
  } else {
    squareFaces = faces.length
  }

  const volumeFactor: 4 | 2 | 1 = kind === 'fcc' ? 4 : kind === 'bcc' ? 2 : 1
  const points =
    kind === 'fcc' ? fccBrillouinPoints(a) : kind === 'bcc' ? bccBrillouinPoints(a) : scBrillouinPoints(a)

  let pathSegments: { id: string; from: Vec3; to: Vec3 }[] = []
  if (kind === 'fcc') {
    const path = fccBrillouinPath(a, 1)
    pathSegments = path.labels.slice(0, -1).map((v, i) => ({
      id: `path-${i}-${v.label}`,
      from: path.points[v.index],
      to: path.points[path.labels[i + 1].index]
    }))
  }

  return {
    kind,
    a,
    direct,
    polyhedron,
    faces,
    hexFaces,
    squareFaces,
    rhombicFaces,
    totalFaces: faces.length,
    volume: polyhedron.volume,
    volumeFactor,
    points,
    pathSegments
  }
}

// ─── posizionamento anti-collisione delle etichette 2D ───────────────────────

export interface Brillouin2DLabel {
  readonly id: string
  readonly at: Vec2
  readonly text: string
  readonly color: string
  readonly size: number
  readonly dx?: number
  readonly dy?: number
  readonly bold?: boolean
  readonly italic?: boolean
  readonly backdrop?: boolean
  readonly quantity?: QuantityId
}

export interface Brillouin2DLabelColors {
  readonly origin: string
  readonly zone1: string
  readonly zoneOther: string
  readonly k: string
  readonly kPrime: string
  readonly reciprocal: string
}

export interface LabelBoxPx {
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}

export const BRILLOUIN_LABEL_VIEWPORTS = [
  { w: 490, h: 385 },
  { w: 660, h: 565 }
] as const

const FIT_PADDING = 0.08

/** Scala e trasformazione in pixel esattamente coerenti con `LatticeView2D` (`fitTo = [-W, W]²`). */
export function brillouinViewportTransform(windowHalf: number, w: number, h: number): {
  readonly scale: number
  readonly toPx: (p: Vec2) => Vec2
} {
  const span = 2 * windowHalf
  const upp = Math.max(span / w, span / h) * (1 + 2 * FIT_PADDING)
  const scale = 1 / Math.max(1e-9, upp)
  return {
    scale,
    toPx: (p: Vec2): Vec2 => [w / 2 + p[0] * scale, h / 2 - p[1] * scale]
  }
}

export function estimateLabelWidthPx(text: string, size: number, bold: boolean): number {
  const perChar = bold ? size * 0.62 : size * 0.56
  let narrow = 0
  for (const ch of text) {
    if (ch === ' ' || ch === "'" || ch === '′') narrow += size * 0.28
    else if (ch === '1' || ch === 'i' || ch === 'l') narrow += size * 0.48
    else narrow += perChar
  }
  return Math.max(size * 0.62, narrow)
}

export function labelBoxPx(
  lb: Pick<Brillouin2DLabel, 'at' | 'text' | 'size' | 'dx' | 'dy' | 'bold' | 'backdrop'>,
  windowHalf: number,
  w: number,
  h: number
): LabelBoxPx {
  const { toPx } = brillouinViewportTransform(windowHalf, w, h)
  const [px, py] = toPx(lb.at)
  const cx = px + (lb.dx ?? 0)
  const cy = py + (lb.dy ?? 0)
  const padX = lb.backdrop === false ? 1 : 3
  const tw = estimateLabelWidthPx(lb.text, lb.size, !!lb.bold)
  return {
    x0: cx - tw / 2 - padX,
    y0: cy - lb.size * 0.92,
    x1: cx + tw / 2 + padX,
    y1: cy + lb.size * 0.38
  }
}

export function boxesOverlapPx(a: LabelBoxPx, b: LabelBoxPx, pad = 2.5): boolean {
  return !(a.x1 + pad <= b.x0 || b.x1 + pad <= a.x0 || a.y1 + pad <= b.y0 || b.y1 + pad <= a.y0)
}

function circleHitsBoxPx(c: Vec2, r: number, b: LabelBoxPx): boolean {
  const nx = Math.max(b.x0, Math.min(b.x1, c[0]))
  const ny = Math.max(b.y0, Math.min(b.y1, c[1]))
  return Math.hypot(c[0] - nx, c[1] - ny) < r
}

function segIntersectsSeg(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const ccw = (p1: Vec2, p2: Vec2, p3: Vec2): number => (p2[0] - p1[0]) * (p3[1] - p1[1]) - (p2[1] - p1[1]) * (p3[0] - p1[0])
  const d1 = ccw(c, d, a)
  const d2 = ccw(c, d, b)
  const d3 = ccw(a, b, c)
  const d4 = ccw(a, b, d)
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true
  return false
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

function distToSegment2(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const l2 = dx * dx + dy * dy
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0
  return Math.hypot(p[0] - (a[0] + u * dx), p[1] - (a[1] + u * dy))
}

function minEdgeDistance(p: Vec2, poly: readonly Vec2[]): number {
  let best = Infinity
  for (let i = 0; i < poly.length; i++) {
    best = Math.min(best, distToSegment2(p, poly[i], poly[(i + 1) % poly.length]))
  }
  return best
}

function pointInPolygon(p: Vec2, vs: readonly Vec2[]): boolean {
  let inside = false
  for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
    const [xi, yi] = vs[i]
    const [xj, yj] = vs[j]
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** Raggio massimo da [0, 0] lungo la direzione unitaria `u` prima di uscire dal poligono convesso `poly`. */
function rayExitDistanceConvex(u: Vec2, poly: readonly Vec2[]): number {
  let best = Infinity
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const e = sub2(b, a)
    const denom = cross2(u, e)
    if (Math.abs(denom) < 1e-12) continue
    const t = cross2(a, e) / denom
    const s = cross2(a, u) / denom
    if (t > 1e-9 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.min(best, t)
  }
  return Number.isFinite(best) ? best : 0
}

function clampRayToSquare(dir: Vec2, half: number): Vec2 {
  const m = Math.max(Math.abs(dir[0]), Math.abs(dir[1]))
  if (m <= half || m < 1e-12) return dir
  const s = half / m
  return [dir[0] * s, dir[1] * s]
}

interface PlacedLabel {
  readonly label: Brillouin2DLabel
  readonly boxes: readonly LabelBoxPx[]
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

function scoreCandidate(
  cand: Candidate,
  text: string,
  size: number,
  bold: boolean,
  backdrop: boolean,
  ownShaftId: string | null,
  skipCircleId: string | null,
  windowHalf: number,
  placed: readonly PlacedLabel[],
  shafts: readonly ShaftSpec[],
  circles: readonly CircleSpec[],
  recipDots: readonly Vec2[]
): { readonly penalty: number; readonly boxes: LabelBoxPx[] } {
  let penalty = cand.prefPenalty
  const boxes: LabelBoxPx[] = []
  for (const vp of BRILLOUIN_LABEL_VIEWPORTS) {
    const box = labelBoxPx(
      { at: cand.at, text, size, dx: cand.dx, dy: cand.dy, bold, backdrop },
      windowHalf,
      vp.w,
      vp.h
    )
    boxes.push(box)
    if (box.x0 < 6 || box.x1 > vp.w - 6 || box.y0 < 8 || box.y1 > vp.h - 6) penalty += 10000
    for (const p of placed) {
      const pb = p.boxes[boxes.length - 1]
      if (boxesOverlapPx(box, pb, 2.5)) penalty += 5000
    }
    const { toPx } = brillouinViewportTransform(windowHalf, vp.w, vp.h)
    for (const c of circles) {
      if (c.id === skipCircleId) continue
      if (circleHitsBoxPx(toPx(c.at), c.rPx, box)) penalty += c.id === 'k-handle' ? 2500 : 1200
    }
    for (const s of shafts) {
      const p0 = toPx(s.from)
      const tip = s.id === ownShaftId ? add2(s.from, scale2(sub2(s.to, s.from), 0.86)) : s.to
      const p1 = toPx(tip)
      if (segmentHitsBoxPx(p0, p1, box, 2)) penalty += s.id === ownShaftId ? 350 : 600
    }
    for (const dot of recipDots) {
      if (circleHitsBoxPx(toPx(dot), 4.5, box)) penalty += 160
    }
  }
  return { penalty, boxes }
}

function vectorCandidates(from: Vec2, to: Vec2, windowHalf: number): Candidate[] {
  const diff = sub2(to, from)
  const len = norm2(diff)
  const ux = len > 1e-9 ? diff[0] / len : 1
  const uy = len > 1e-9 ? diff[1] / len : 0
  // In pixel: x cresce a destra (+ux), y cresce in basso (−uy)
  const pxUx = ux
  const pxUy = -uy
  const nx = -pxUy
  const ny = pxUx
  const outOfView = Math.max(Math.abs(to[0]), Math.abs(to[1])) > windowHalf * 0.9
  const tip = outOfView ? clampRayToSquare(to, windowHalf * 0.86) : to
  const cands: Candidate[] = []
  if (!outOfView) {
    cands.push(
      { at: tip, dx: pxUx * 13 + nx * 10, dy: pxUy * 13 + ny * 10, prefPenalty: 0 },
      { at: tip, dx: pxUx * 13 - nx * 10, dy: pxUy * 13 - ny * 10, prefPenalty: 4 },
      { at: tip, dx: pxUx * 16, dy: pxUy * 16, prefPenalty: 8 },
      { at: tip, dx: nx * 15, dy: ny * 15, prefPenalty: 14 },
      { at: tip, dx: -nx * 15, dy: -ny * 15, prefPenalty: 16 }
    )
  } else {
    cands.push(
      { at: tip, dx: nx * 14, dy: ny * 14, prefPenalty: 0 },
      { at: tip, dx: -nx * 14, dy: -ny * 14, prefPenalty: 4 }
    )
  }
  for (const frac of [0.74, 0.55, 0.38]) {
    const mid = add2(from, scale2(sub2(tip, from), frac))
    cands.push(
      { at: mid, dx: nx * 15, dy: ny * 15, prefPenalty: 25 + (1 - frac) * 15 },
      { at: mid, dx: -nx * 15, dy: -ny * 15, prefPenalty: 28 + (1 - frac) * 15 }
    )
  }
  return cands
}

/**
 * Calcola tutte le etichette della vista 2D (`k`, `k'`, `G`, `k − G`, `O`, numeri di zona `1…n`)
 * evitando sovrapposizioni reciproche, con la maniglia `k`, i punti reticolari e i bordi.
 */
export function layoutBrillouin2DLabels(
  model: Brillouin2DModel,
  kAnalysis: KAnalysis2D,
  foldZone: number,
  foldProgress: number,
  colors: Brillouin2DLabelColors
): Brillouin2DLabel[] {
  const { windowHalf, zones, zoneAreaExpected, recipPoints } = model
  const { k, hits } = kAnalysis
  const primaryHit = hits[0]
  const isFolding = foldProgress > 0.005

  const shafts: ShaftSpec[] = [{ id: 'k', from: [0, 0], to: k }]
  const circles: CircleSpec[] = [
    { id: 'origin', at: [0, 0], rPx: 6.5 },
    { id: 'k-handle', at: k, rPx: 11.5 }
  ]
  if (primaryHit) {
    shafts.push(
      { id: 'G', from: [0, 0], to: primaryHit.line.g },
      { id: 'kPrime', from: [0, 0], to: primaryHit.kPrime },
      { id: 'minusG', from: k, to: primaryHit.kPrime }
    )
    circles.push(
      { id: 'half-g', at: scale2(primaryHit.line.g, 0.5), rPx: 5.5 },
      { id: 'hit-g', at: primaryHit.line.g, rPx: 6.5 }
    )
  }
  const kFolded = isFolding && kAnalysis.zoneIndex === foldZone ? sub2(k, scale2(kAnalysis.folded.g, foldProgress)) : null
  const showKFoldedLabel = kFolded !== null && foldProgress > 0.85 && norm2(sub2(k, kFolded)) > 1e-4
  if (kFolded && norm2(sub2(k, kFolded)) > 1e-4) {
    shafts.push({ id: 'kFolded', from: [0, 0], to: kFolded })
  }

  const recipDots = recipPoints
    .filter((q) => q.hk[0] !== 0 || q.hk[1] !== 0)
    .map((q) => q.p)

  const placed: PlacedLabel[] = []
  const pickBest = (
    spec: Omit<Brillouin2DLabel, 'at' | 'dx' | 'dy'>,
    cands: readonly Candidate[],
    ownShaftId: string | null,
    skipCircleId: string | null,
    requireClean: boolean
  ): boolean => {
    let bestCand: Candidate | null = null
    let bestScore: { penalty: number; boxes: LabelBoxPx[] } | null = null
    for (const c of cands) {
      const sc = scoreCandidate(
        c,
        spec.text,
        spec.size,
        !!spec.bold,
        spec.backdrop !== false,
        ownShaftId,
        skipCircleId,
        windowHalf,
        placed,
        shafts,
        circles,
        recipDots
      )
      if (!bestScore || sc.penalty < bestScore.penalty) {
        bestScore = sc
        bestCand = c
      }
    }
    if (!bestCand || !bestScore) return false
    if (requireClean && bestScore.penalty >= 2400) return false
    placed.push({
      label: { ...spec, at: bestCand.at, dx: bestCand.dx, dy: bestCand.dy },
      boxes: bestScore.boxes
    })
    return true
  }

  // 1. Etichette dei vettori (`k`, `k'`, `G`, `k − G`)
  pickBest(
    { id: 'vec-k', text: 'k', color: colors.k, size: 14, bold: true, backdrop: true, quantity: 'k' },
    vectorCandidates([0, 0], k, windowHalf),
    'k',
    'k-handle',
    false
  )
  if (primaryHit) {
    pickBest(
      { id: 'vec-kPrime', text: "k'", color: colors.kPrime, size: 14, bold: true, backdrop: true, quantity: 'k' },
      vectorCandidates([0, 0], primaryHit.kPrime, windowHalf),
      'kPrime',
      null,
      false
    )
    pickBest(
      { id: 'vec-G', text: 'G', color: colors.reciprocal, size: 14, bold: true, backdrop: true, quantity: 'a' },
      vectorCandidates([0, 0], primaryHit.line.g, windowHalf),
      'G',
      'hit-g',
      false
    )
  }
  if (showKFoldedLabel && kFolded) {
    pickBest(
      { id: 'vec-kFolded', text: 'k − G', color: colors.k, size: 13, bold: true, backdrop: true, quantity: 'k' },
      vectorCandidates([0, 0], kFolded, windowHalf),
      'kFolded',
      null,
      false
    )
  }

  // 2. Etichetta origine `O`
  pickBest(
    { id: 'origin-O', text: 'O', color: colors.origin, size: 12, italic: true, backdrop: false },
    [
      { at: [0, 0], dx: -12, dy: 13, prefPenalty: 0 },
      { at: [0, 0], dx: -12, dy: -10, prefPenalty: 3 },
      { at: [0, 0], dx: 12, dy: 13, prefPenalty: 6 },
      { at: [0, 0], dx: 12, dy: -10, prefPenalty: 9 },
      { at: [0, 0], dx: -19, dy: 4, prefPenalty: 14 },
      { at: [0, 0], dx: 19, dy: 4, prefPenalty: 16 }
    ],
    null,
    'origin',
    false
  )

  if (foldProgress > 0.35) return placed.map((p) => p.label)

  // 3. Numero `1` dentro la 1ª zona, lontano da O, k, k′, G
  const z1Poly = zones[0]?.pieces[0]
  if (z1Poly) {
    const scaleMin = brillouinViewportTransform(windowHalf, BRILLOUIN_LABEL_VIEWPORTS[0].w, BRILLOUIN_LABEL_VIEWPORTS[0].h).scale
    const dirs: Vec2[] = [
      [-0.707, 0.707],
      [0.707, 0.707],
      [0.707, -0.707],
      [-0.707, -0.707],
      [0, 1],
      [0, -1],
      [-1, 0],
      [1, 0]
    ]
    const z1Cands: Candidate[] = []
    for (let di = 0; di < dirs.length; di++) {
      const rMax = rayExitDistanceConvex(dirs[di], z1Poly)
      for (const [fi, frac] of [0.58, 0.44, 0.7].entries()) {
        const pt = scale2(dirs[di], rMax * frac)
        const edgePx = minEdgeDistance(pt, z1Poly) * scaleMin
        if (edgePx < 4.5) continue
        z1Cands.push({ at: pt, dx: 0, dy: 4, prefPenalty: di * 2 + fi * 6 + Math.max(0, 8 - edgePx) * 8 })
      }
    }
    if (z1Cands.length === 0) z1Cands.push({ at: [0, 0], dx: 14, dy: -12, prefPenalty: 50 })
    pickBest(
      { id: 'lbl-z1', text: '1', color: colors.zone1, size: 12, bold: true, backdrop: false, quantity: 'a' },
      z1Cands,
      null,
      null,
      false
    )
  }

  // 4. Numeri `2…n` sui frammenti abbastanza grandi delle zone esterne
  const scaleMin = brillouinViewportTransform(windowHalf, BRILLOUIN_LABEL_VIEWPORTS[0].w, BRILLOUIN_LABEL_VIEWPORTS[0].h).scale
  const minPieceArea = 0.02 * zoneAreaExpected
  for (const z of zones) {
    if (z.index === 1) continue
    z.pieces.forEach((poly, i) => {
      const area = polygonArea(poly)
      if (area < minPieceArea || area * scaleMin * scaleMin < 110) return
      const cen = polygonCentroid(poly)
      if (Math.abs(cen[0]) > windowHalf * 0.92 || Math.abs(cen[1]) > windowHalf * 0.92) return
      const rawPts: Vec2[] = [cen]
      for (const v of poly) rawPts.push(add2(scale2(cen, 0.72), scale2(v, 0.28)))
      const cands: Candidate[] = []
      rawPts.forEach((pt, idx) => {
        if (!pointInPolygon(pt, poly)) return
        if (Math.abs(pt[0]) > windowHalf * 0.92 || Math.abs(pt[1]) > windowHalf * 0.92) return
        const edgePx = minEdgeDistance(pt, poly) * scaleMin
        if (edgePx < 4.8) return
        cands.push({ at: pt, dx: 0, dy: 4, prefPenalty: idx * 8 + Math.max(0, 7 - edgePx) * 5 })
      })
      if (cands.length === 0) return
      pickBest(
        { id: `lbl-z${z.index}-${i}`, text: String(z.index), color: colors.zoneOther, size: 11, bold: true, backdrop: false, quantity: 'a' },
        cands,
        null,
        null,
        true
      )
    })
  }

  return placed.map((p) => p.label)
}

/** Verifica che la somma di due vettori sia comoda anche nella view. */
export { add2 }

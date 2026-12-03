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

/** Punti notevoli della 1ª zona dello SC (cubo [−π/a, π/a]³). */
export function scBrillouinPoints(a: number): readonly { readonly label: string; readonly k: Vec3 }[] {
  const h = Math.PI / a
  return [
    { label: 'Γ', k: [0, 0, 0] },
    { label: 'X', k: [h, 0, 0] },
    { label: 'M', k: [h, h, 0] },
    { label: 'R', k: [h, h, h] }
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

/** Verifica che la somma di due vettori sia comoda anche nella view. */
export { add2 }

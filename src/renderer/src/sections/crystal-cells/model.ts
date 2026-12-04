/**
 * Calcoli di presentazione della sezione «Celle: primitiva, convenzionale, Wigner–Seitz».
 * Solo funzioni pure (test in `model.test.ts`): la fisica viene da `physics/lattice.ts`
 * (celle, conteggi, copertura per traslazione, Wigner–Seitz); qui stanno le forme del menu,
 * la geometria del disegno e i formati. Niente React né DOM.
 *
 * Pesi dei punti sul bordo (r. 443–457, «1/(numero di celle che lo condividono)»):
 * - parallelogrammi (primitiva, quadratino, 2d×2d, traslata): `countPointsInCell2D`, cioè
 *   vertice ¼, lato ½, interno 1 per qualunque angolo;
 * - triangolo: frazione d'angolo di `countPointsInPolygon` (3×⅙ = ½, r. 498);
 * - Wigner–Seitz (esagono o quadrato, non un parallelogramma): il peso è 1/(numero di copie
 *   traslate che contengono il punto), calcolato qui da `copiesWeightCount`. Sui parallelogrammi
 *   dà gli stessi pesi di `countPointsInCell2D` (verificato nel test).
 */
import {
  add2,
  bccLattice,
  cellArea2D,
  cellPolygon2D,
  cellVolume3D,
  countPointsInCell2D,
  countPointsInCell3D,
  countPointsInPolygon,
  cross2,
  ensureCounterClockwise,
  fccLattice,
  fromFractional2D,
  latticePoints2D,
  latticePointsInSphere3D,
  neighborShells2D,
  neighborShells3D,
  norm2,
  norm3,
  polygonArea,
  polygonCentroid,
  scale2,
  scLattice,
  sub2,
  toFractional2D,
  translatePolygon,
  translationCoverage,
  wignerSeitz2D,
  wignerSeitz3D,
  type ConvexPolyhedron,
  type Lattice2D,
  type Lattice3D,
  type Polygon2,
  type TranslationCoverage,
  type Vec2,
  type Vec3
} from '../../physics'
import { formatNumber } from '../../ui/format'
import type { QuantityId, SpeciesId } from '../../ui/theme'
import { LATTICE_A, NACL2D_D, OBLIQUE_A2, SHAPES_BY_LATTICE, type Lattice2DId, type Lattice3DId, type ShapeId } from './manifest'

// ─── reticoli 2D e basi ───────────────────────────────────────────────────────

/**
 * Reticolo dei punti di ciascun motivo.
 * «NaCl» 2D: quadrato di lato √2·d ruotato di 45°, a₁ = (d, d), a₂ = (−d, d) (r. 470–471);
 * esagonale con a₁, a₂ a 120° come l'eq. `hex` (r. 889); obliquo della figura `ws2d`.
 */
export function latticeFor(id: Lattice2DId): Lattice2D {
  const d = NACL2D_D
  const a = LATTICE_A
  switch (id) {
    case 'nacl':
      return { a1: [d, d], a2: [-d, d] }
    case 'square':
      return { a1: [a, 0], a2: [0, a] }
    case 'hexagonal':
      return { a1: [a, 0], a2: [-a / 2, (a * Math.sqrt(3)) / 2] }
    case 'oblique':
      return { a1: [a, 0], a2: [a * OBLIQUE_A2[0], a * OBLIQUE_A2[1]] }
  }
}

export interface BasisAtom {
  readonly species: SpeciesId
  /** Coordinate frazionarie rispetto ad a₁, a₂. */
  readonly frac: Vec2
}

/** Base: Na nell'origine (punti reticolari sui Na) e Cl in ½½, cioè in (0, d) (r. 470–472). */
export function basisFor(id: Lattice2DId): readonly BasisAtom[] {
  return id === 'nacl'
    ? [
        { species: 'A', frac: [0, 0] },
        { species: 'B', frac: [0.5, 0.5] }
      ]
    : [{ species: 'same', frac: [0, 0] }]
}

export function shapesFor(id: Lattice2DId): readonly ShapeId[] {
  return SHAPES_BY_LATTICE[id]
}

export interface Rect {
  readonly xMin: number
  readonly xMax: number
  readonly yMin: number
  readonly yMax: number
}

export interface Atom {
  readonly id: string
  readonly p: Vec2
  readonly j: number
  readonly species: SpeciesId
}

/** Struttura = reticolo + base (r. 228–232): atomi dentro il rettangolo. */
export function atomsInRect(l: Lattice2D, basis: readonly BasisAtom[], rect: Rect): Atom[] {
  const out: Atom[] = []
  const offsets = basis.map((b) => fromFractional2D(l, b.frac))
  const pad = Math.max(...offsets.map(norm2), 0)
  const pts = latticePoints2D(l, { kind: 'rect', xMin: rect.xMin - pad, xMax: rect.xMax + pad, yMin: rect.yMin - pad, yMax: rect.yMax + pad })
  for (const q of pts) {
    offsets.forEach((o, j) => {
      const p = add2(q.r, o)
      if (p[0] < rect.xMin || p[0] > rect.xMax || p[1] < rect.yMin || p[1] > rect.yMax) return
      out.push({ id: `A:${q.n1}:${q.n2}:${j}`, p, j, species: basis[j].species })
    })
  }
  return out
}

/** Distanza minima fra due atomi (raggio dei pallini). */
export function nearestAtomDistance(id: Lattice2DId): number {
  if (id === 'nacl') return NACL2D_D
  const l = latticeFor(id)
  return neighborShells2D(l, 1)[0].distance
}

// ─── forme del menu ───────────────────────────────────────────────────────────

export type CountMethod = 'cell' | 'angle' | 'copies'

export interface ShapeDef {
  readonly lattice: Lattice2DId
  readonly shape: ShapeId
  /** Vertici (antiorari) rispetto all'origine della forma. */
  readonly local: Polygon2
  /** Origine della forma senza spostamenti dell'utente. */
  readonly baseOrigin: Vec2
  readonly method: CountMethod
  /** Coppia che genera il parallelogramma (metodo 'cell'). */
  readonly cell: Lattice2D | null
  /** Reticolo delle traslazioni usate da «Trasla». */
  readonly translations: Lattice2D
  /** Vero se le traslazioni sono un sottoreticolo (cella convenzionale, r. 381–390). */
  readonly sublattice: boolean
  /** La forma è, per costruzione, una cella convenzionale (m > 1). */
  readonly conventional: boolean
}

/**
 * Definizione di una forma. Con `allR` la cella convenzionale si trasla con tutti i vettori
 * del reticolo invece che con il suo sottoreticolo (si vede che si sovrappone).
 */
export function shapeDef(latticeId: Lattice2DId, shape: ShapeId, allR = false): ShapeDef {
  const l = latticeFor(latticeId)
  const d = NACL2D_D
  const base = { lattice: latticeId, shape, translations: l, sublattice: false, conventional: false }
  switch (shape) {
    case 'triangle': {
      // triangolo con i vertici su tre punti: 0, a₁, a₁ + a₂ (equilatero nell'esagonale, r. 496–503)
      const local = ensureCounterClockwise([[0, 0], l.a1, add2(l.a1, l.a2)])
      return { ...base, local, baseOrigin: [0, 0], method: 'angle', cell: null }
    }
    case 'small': {
      // quadratino d×d con i vertici su Na e Cl (r. 480–484)
      const cell: Lattice2D = { a1: [d, 0], a2: [0, d] }
      return { ...base, local: cellPolygon2D(cell), baseOrigin: [0, 0], method: 'cell', cell }
    }
    case 'primitive':
      return { ...base, local: cellPolygon2D(l), baseOrigin: [0, 0], method: 'cell', cell: l }
    case 'conventional':
    case 'shifted': {
      if (latticeId !== 'nacl') {
        // cella primitiva traslata: i vertici non cadono su alcun atomo
        return { ...base, local: cellPolygon2D(l), baseOrigin: fromFractional2D(l, [0.3, 0.25]), method: 'cell', cell: l }
      }
      // 2d×2d (r. 474–476), traslata di (d/2, d/2) come la cella viola della figura `nacl`
      const cell: Lattice2D = { a1: [2 * d, 0], a2: [0, 2 * d] }
      return {
        ...base,
        local: cellPolygon2D(cell),
        baseOrigin: shape === 'shifted' ? [d / 2, d / 2] : [0, 0],
        method: 'cell',
        cell,
        translations: allR ? l : cell,
        sublattice: !allR,
        conventional: true
      }
    }
    case 'ws': {
      const ws = wignerSeitz2D(l)
      return { ...base, local: ws.polygon, baseOrigin: [0, 0], method: 'copies', cell: null }
    }
  }
}

export function shapePolygon(def: ShapeDef, origin: Vec2): Polygon2 {
  return translatePolygon(def.local, origin)
}

/** Stesso numero di vertici (6) per ogni forma, ripetendo vertici: serve a interpolare i cambi di forma. */
export function padPolygon(p: Polygon2, n = 6): Vec2[] {
  const out: Vec2[] = []
  for (let i = 0; i < n; i++) out.push(p[Math.floor((i * p.length) / n)])
  return out
}

// ─── conteggio dei punti ──────────────────────────────────────────────────────

export interface WeightedPoint {
  readonly p: Vec2
  readonly weight: number
}

export interface WeightCount {
  readonly total: number
  readonly points: readonly WeightedPoint[]
}

function pointInConvex(poly: Polygon2, p: Vec2, eps: number): boolean {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    // poligono antiorario: dentro se a sinistra di ogni lato (a meno di eps)
    if (cross2(sub2(b, a), sub2(p, a)) < -eps * norm2(sub2(b, a))) return false
  }
  return true
}

/**
 * Peso «di cella» per una forma qualunque che tassella con `translations`: un punto della
 * forma (bordo compreso) pesa 1/(numero di copie traslate che lo contengono) (r. 443–445).
 */
export function copiesWeightCount(poly: Polygon2, translations: Lattice2D, points: readonly Vec2[], tol = 1e-7): WeightCount {
  const p = ensureCounterClockwise(poly)
  const cen = polygonCentroid(p)
  let circ = 0
  for (const v of p) circ = Math.max(circ, norm2(sub2(v, cen)))
  const eps = tol * Math.max(1, circ)
  const shifts = latticePoints2D(translations, { kind: 'circle', radius: 2 * circ * (1 + 1e-6) }).map((q) => q.r)
  const out: WeightedPoint[] = []
  let total = 0
  for (const pt of points) {
    if (!pointInConvex(p, pt, eps)) continue
    let n = 0
    for (const r of shifts) if (pointInConvex(p, sub2(pt, r), eps)) n++
    const weight = 1 / Math.max(1, n)
    out.push({ p: pt, weight })
    total += weight
  }
  return { total, points: out }
}

/** Conta i punti nella forma con il metodo della forma. */
export function countInShape(def: ShapeDef, origin: Vec2, points: readonly Vec2[]): WeightCount {
  const poly = shapePolygon(def, origin)
  if (def.method === 'cell' && def.cell) {
    const c = countPointsInCell2D(def.cell, points, origin)
    return { total: c.total, points: c.points.map((x) => ({ p: x.point, weight: x.weight })) }
  }
  if (def.method === 'angle') {
    const c = countPointsInPolygon(poly, points)
    return { total: c.total, points: c.points.map((x) => ({ p: x.point, weight: x.weight })) }
  }
  return copiesWeightCount(poly, def.translations, points)
}

export interface ShapeAnalysis {
  readonly def: ShapeDef
  readonly origin: Vec2
  readonly polygon: Polygon2
  /** Area della forma. */
  readonly area: number
  /** Ω₂ = |a₁ × a₂| del reticolo dei punti. */
  readonly omega: number
  /** Area / Ω₂: per una cella è m, il numero di punti (V = mΩ, r. 381–390). */
  readonly ratio: number
  /** Punti reticolari (nel «NaCl» 2D coincidono con i Na). */
  readonly points: WeightCount
  /** Atomi per specie (solo «NaCl» 2D): Na e Cl. */
  readonly na: WeightCount | null
  readonly cl: WeightCount | null
}

export function analyzeShape(latticeId: Lattice2DId, shape: ShapeId, offset: Vec2, allR = false): ShapeAnalysis {
  const def = shapeDef(latticeId, shape, allR)
  const l = latticeFor(latticeId)
  const origin = add2(def.baseOrigin, offset)
  const polygon = shapePolygon(def, origin)
  const xs = polygon.map((p) => p[0])
  const ys = polygon.map((p) => p[1])
  const rect: Rect = { xMin: Math.min(...xs) - 1, xMax: Math.max(...xs) + 1, yMin: Math.min(...ys) - 1, yMax: Math.max(...ys) + 1 }
  const lp = latticePoints2D(l, { kind: 'rect', ...rect }).map((q) => q.r)
  const points = countInShape(def, origin, lp)
  let na: WeightCount | null = null
  let cl: WeightCount | null = null
  if (latticeId === 'nacl') {
    na = points
    const off = fromFractional2D(l, [0.5, 0.5])
    const clPts = latticePoints2D(l, { kind: 'rect', xMin: rect.xMin - NACL2D_D, xMax: rect.xMax + NACL2D_D, yMin: rect.yMin - NACL2D_D, yMax: rect.yMax + NACL2D_D }).map((q) =>
      add2(q.r, off)
    )
    cl = countInShape(def, origin, clPts)
  }
  const area = polygonArea(polygon)
  const omega = cellArea2D(l)
  return { def, origin, polygon, area, omega, ratio: area / omega, points, na, cl }
}

// ─── copertura per traslazione ────────────────────────────────────────────────

export function rectPolygon(r: Rect): Polygon2 {
  return [
    [r.xMin, r.yMin],
    [r.xMax, r.yMin],
    [r.xMax, r.yMax],
    [r.xMin, r.yMax]
  ]
}

export function coverageOf(a: ShapeAnalysis, window: Rect): TranslationCoverage {
  return translationCoverage(a.polygon, a.def.translations, rectPolygon(window))
}

export type CoverageVerdict = 'primitive' | 'conventional' | 'gaps' | 'overlapsConventional' | 'overlaps'

/** Verdetto della spia: mai «non è una cella» per la convenzionale (regole comuni, 02/12). */
export function coverageVerdict(def: ShapeDef, c: Pick<TranslationCoverage, 'tiles' | 'hasGaps' | 'hasOverlaps'>): CoverageVerdict {
  if (c.tiles) return def.sublattice ? 'conventional' : 'primitive'
  if (c.hasOverlaps) return def.conventional ? 'overlapsConventional' : 'overlaps'
  return 'gaps'
}

export interface PieceGroup {
  readonly centroid: Vec2
  readonly area: number
}

/**
 * Riunisce i pezzi convessi dei vuoti (o delle sovrapposizioni) che si toccano lungo un lato
 * (due vertici in comune): un gruppo per ogni regione, con baricentro e area. Serve solo per
 * mettere l'etichetta «vuoto» al centro di una regione.
 */
export function groupPieces(pieces: readonly Polygon2[], tol = 1e-6): PieceGroup[] {
  const n = pieces.length
  const parent = pieces.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  const scale = Math.max(1, ...pieces.flatMap((p) => p.map((v) => Math.abs(v[0]) + Math.abs(v[1]))))
  const eps = tol * scale
  const sameV = (u: Vec2, v: Vec2): boolean => Math.abs(u[0] - v[0]) < eps && Math.abs(u[1] - v[1]) < eps
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let shared = 0
      for (const u of pieces[i]) if (pieces[j].some((v) => sameV(u, v))) shared++
      if (shared >= 2) parent[find(i)] = find(j)
    }
  }
  const acc = new Map<number, { ax: number; ay: number; area: number }>()
  pieces.forEach((p, i) => {
    const r = find(i)
    const a = polygonArea(p)
    const c = polygonCentroid(p)
    const g = acc.get(r) ?? { ax: 0, ay: 0, area: 0 }
    g.ax += c[0] * a
    g.ay += c[1] * a
    g.area += a
    acc.set(r, g)
  })
  return [...acc.values()].filter((g) => g.area > 0).map((g) => ({ centroid: [g.ax / g.area, g.ay / g.area] as Vec2, area: g.area }))
}

/** Gruppo con baricentro più vicino a `p` (con area almeno `minArea`). */
export function nearestGroup(groups: readonly PieceGroup[], p: Vec2, minArea = 0): PieceGroup | null {
  let best: PieceGroup | null = null
  let bd = Infinity
  for (const g of groups) {
    if (g.area < minArea) continue
    const d = norm2(sub2(g.centroid, p))
    if (d < bd) {
      bd = d
      best = g
    }
  }
  return best
}

// ─── costruzione di Wigner–Seitz in 2D (r. 395–402, figura `ws2d`) ─────────────

export interface WsConstructionLine {
  /** Vettore verso il vicino. */
  readonly g: Vec2
  /** Estremi del tratto di asse (perpendicolare a g nel punto medio). */
  readonly from: Vec2
  readonly to: Vec2
  /** Vero se l'asse forma davvero un lato della cella. */
  readonly relevant: boolean
}

/**
 * Segmenti verso i vicini (fino al terzo guscio) e i loro assi, attorno all'origine. Un asse è
 * «rilevante» se contiene un lato della cella di Wigner–Seitz di `wignerSeitz2D`.
 */
export function wsConstruction(l: Lattice2D, shells = 3): WsConstructionLine[] {
  const ws = wignerSeitz2D(l)
  const rel = ws.edges.map((e) => e.g)
  const vecs = neighborShells2D(l, shells).flatMap((s) => s.vectors)
  const maxG = Math.max(...vecs.map(norm2))
  return vecs.map((g) => {
    const mid = scale2(g, 0.5)
    const len = norm2(g)
    const t: Vec2 = [-g[1] / len, g[0] / len]
    const half = 0.32 * maxG + 0.25 * len
    const relevant = rel.some((r) => norm2(sub2(r, g)) < 1e-7 * Math.max(1, len))
    return { g, from: add2(mid, scale2(t, -half)), to: add2(mid, scale2(t, half)), relevant }
  })
}

// ─── Wigner–Seitz in 3D (r. 417–431, figura `ws3d`) ───────────────────────────

export function lattice3DFor(id: Lattice3DId, a: number): Lattice3D {
  return id === 'sc' ? scLattice(a) : id === 'bcc' ? bccLattice(a) : fccLattice(a)
}

export interface Ws3DFace {
  readonly vertices: readonly Vec3[]
  /** Guscio di vicini che genera la faccia: 1 primi, 2 secondi. */
  readonly shell: number
  readonly sides: number
}

export interface Ws3DInfo {
  readonly lattice: Lattice3D
  readonly poly: ConvexPolyhedron
  readonly faces: readonly Ws3DFace[]
  /** Facce generate dai primi e dai secondi vicini. */
  readonly facesByShell: readonly [number, number]
  /** Primi e secondi vicini: numero, distanza, vettori. */
  readonly shells: readonly { readonly count: number; readonly distance: number; readonly vectors: readonly Vec3[] }[]
  /** Volume della cella di Wigner–Seitz. */
  readonly volume: number
  /** Ω = |a₁·(a₂×a₃)|. */
  readonly omega: number
  /** Lato della cella convenzionale. */
  readonly a: number
  /** m = V/Ω con V = a³. */
  readonly m: number
}

export function ws3DInfo(id: Lattice3DId, a: number): Ws3DInfo {
  const lattice = lattice3DFor(id, a)
  const poly = wignerSeitz3D(lattice)
  const shells = neighborShells3D(lattice, 2)
  const faces: Ws3DFace[] = poly.faces.map((f) => {
    const g = f.g ? norm3(f.g) : 0
    const shell = Math.abs(g - shells[0].distance) < 1e-6 * a ? 1 : 2
    return { vertices: f.vertices.map((i) => poly.vertices[i]), shell, sides: f.vertices.length }
  })
  const facesByShell: [number, number] = [faces.filter((f) => f.shell === 1).length, faces.filter((f) => f.shell === 2).length]
  const omega = cellVolume3D(lattice)
  return { lattice, poly, faces, facesByShell, shells, volume: poly.volume, omega, a, m: (a * a * a) / omega }
}

export interface CubeCount {
  readonly vertex: number
  readonly face: number
  readonly edge: number
  readonly interior: number
  readonly total: number
}

/**
 * Punti nella cella cubica convenzionale [0, a]³ con i pesi della tabella r. 443–457:
 * SC 8×⅛ = 1, BCC 8×⅛ + 1 = 2, FCC 8×⅛ + 6×½ = 4 (r. 458–459).
 */
export function conventionalCubeCount(id: Lattice3DId, a: number): CubeCount {
  const l = lattice3DFor(id, a)
  const pts = latticePointsInSphere3D(l, 2 * a, [a / 2, a / 2, a / 2]).map((q) => q.r)
  const c = countPointsInCell3D(scLattice(a), pts)
  return {
    vertex: c.byPosition.vertex.count,
    face: c.byPosition.face.count,
    edge: c.byPosition.edge.count,
    interior: c.byPosition.interior.count,
    total: c.total
  }
}

/** Spigoli del cubo di lato a centrato in c. */
export function cubeEdges(a: number, c: Vec3 = [0, 0, 0]): { id: string; from: Vec3; to: Vec3 }[] {
  const h = a / 2
  const v = (i: number): Vec3 => [c[0] + (i & 1 ? h : -h), c[1] + (i & 2 ? h : -h), c[2] + (i & 4 ? h : -h)]
  const out: { id: string; from: Vec3; to: Vec3 }[] = []
  for (let i = 0; i < 8; i++) {
    for (const bit of [1, 2, 4]) {
      const j = i | bit
      if (j !== i) out.push({ id: `cube${i}-${j}`, from: v(i), to: v(j) })
    }
  }
  return out
}

/** Chiave stabile di un punto (per gli id delle sfere): coordinate in unità di a/4. */
export function pointKey(v: Vec3, a: number): string {
  return v.map((x) => Math.round((x / a) * 4) + 0).join(',')
}

// ─── formati ──────────────────────────────────────────────────────────────────

const VULGAR: Readonly<Record<string, string>> = {
  '1/2': '½',
  '1/3': '⅓',
  '2/3': '⅔',
  '1/4': '¼',
  '3/4': '¾',
  '1/6': '⅙',
  '5/6': '⅚',
  '1/8': '⅛',
  '3/8': '⅜',
  '5/8': '⅝',
  '7/8': '⅞'
}

/** x come frazione semplice (denominatori fino a 24), oppure null. */
export function asFraction(x: number): { n: number; d: number } | null {
  for (const d of [1, 2, 3, 4, 6, 8, 12, 24]) {
    const n = Math.round(x * d)
    if (Math.abs(n / d - x) < 1e-6) return { n, d }
  }
  return null
}

/** ½, 2, 1½, ⅛, oppure con due decimali se non è una frazione semplice. */
export function formatFraction(x: number): string {
  const f = asFraction(x)
  if (!f) return formatNumber(x, 2)
  const whole = Math.floor(f.n / f.d)
  const rest = f.n - whole * f.d
  if (rest === 0) return String(whole)
  const g = gcd(rest, f.d)
  const key = `${rest / g}/${f.d / g}`
  const frac = VULGAR[key] ?? key
  return whole === 0 ? frac : `${whole}${frac}`
}

/** Stessa frazione in TeX: \tfrac12, 1\tfrac12, 2. */
export function texFraction(x: number): string {
  const f = asFraction(x)
  if (!f) return formatNumber(x, 2).replace(',', '{,}')
  const whole = Math.floor(f.n / f.d)
  const rest = f.n - whole * f.d
  if (rest === 0) return String(whole)
  const g = gcd(rest, f.d)
  const frac = `\\tfrac{${rest / g}}{${f.d / g}}`
  return whole === 0 ? frac : `${whole}${frac}`
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

export interface CountTerm {
  readonly count: number
  readonly weight: number
}

/** Termini del conteggio raggruppati per peso, dal peso più piccolo (4×¼ + 1). */
export function countTerms(c: WeightCount): CountTerm[] {
  const terms: { count: number; weight: number }[] = []
  for (const p of c.points) {
    const t = terms.find((x) => Math.abs(x.weight - p.weight) < 1e-6)
    if (t) t.count++
    else terms.push({ count: 1, weight: p.weight })
  }
  return terms.sort((a, b) => a.weight - b.weight)
}

/** «4×¼ + 1 = 2», «3×⅙ = ½», «2», «nessuno». */
export function formatCount(c: WeightCount, none: string): string {
  const terms = countTerms(c)
  if (terms.length === 0) return none
  const body = terms.map((t) => (Math.abs(t.weight - 1) < 1e-9 ? String(t.count) : `${t.count}×${formatFraction(t.weight)}`)).join(' + ')
  if (terms.length === 1 && Math.abs(terms[0].weight - 1) < 1e-9) return body
  return `${body} = ${formatFraction(c.total)}`
}

/** Lo stesso conteggio in TeX: 4\cdot\tfrac14 + 1 = 2. */
export function texCount(c: WeightCount): string {
  const terms = countTerms(c)
  if (terms.length === 0) return '0'
  const body = terms.map((t) => (Math.abs(t.weight - 1) < 1e-9 ? String(t.count) : `${t.count}\\cdot${texFraction(t.weight)}`)).join(' + ')
  if (terms.length === 1 && Math.abs(terms[0].weight - 1) < 1e-9) return body
  return `${body} = ${texFraction(c.total)}`
}

/** Conteggio del cubo convenzionale in TeX: 8\cdot\tfrac18 + 6\cdot\tfrac12 = 4. */
export function texCubeCount(c: CubeCount): string {
  const parts: string[] = []
  if (c.vertex) parts.push(`${c.vertex}\\cdot\\tfrac18`)
  if (c.edge) parts.push(`${c.edge}\\cdot\\tfrac14`)
  if (c.face) parts.push(`${c.face}\\cdot\\tfrac12`)
  if (c.interior) parts.push(String(c.interior))
  return `${parts.join(' + ')} = ${formatFraction(c.total)}`
}

/** «8×⅛ + 6×½ = 4». */
export function formatCubeCount(c: CubeCount): string {
  const parts: string[] = []
  if (c.vertex) parts.push(`${c.vertex}×⅛`)
  if (c.edge) parts.push(`${c.edge}×¼`)
  if (c.face) parts.push(`${c.face}×½`)
  if (c.interior) parts.push(String(c.interior))
  return `${parts.join(' + ')} = ${formatFraction(c.total)}`
}

/** Area come multiplo di Ω₂: «½», «2», oppure decimali. */
export function formatRatio(x: number): string {
  return formatFraction(x)
}

/** Riduzione di uno spostamento: la componente dentro la cella delle traslazioni (per l'aggancio). */
export function reduceOffset(offset: Vec2, l: Lattice2D): Vec2 {
  const f = toFractional2D(l, offset)
  return fromFractional2D(l, [f[0] - Math.round(f[0]), f[1] - Math.round(f[1])])
}

/** Punti di aggancio dell'origine: la griglia dei mezzi vettori del reticolo (atomi e centri vuoti). */
export function snapGrid(l: Lattice2D, rect: Rect): Vec2[] {
  const half: Lattice2D = { a1: scale2(l.a1, 0.5), a2: scale2(l.a2, 0.5) }
  return latticePoints2D(half, { kind: 'rect', ...rect }).map((q) => q.r)
}

// ─── posizionamento 2D delle etichette senza sovrapposizioni ──────────────────

export interface LabelBoxPx {
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}

export interface LabelCircleObstacle {
  readonly p: Vec2
  /** Raggio minimo in pixel (es. maniglie ~14 px, punti ~9 px). */
  readonly radiusPx: number
  /** Raggio fisico in Å (es. atomi con `radiusUnits`), scalato da `scale`. */
  readonly radiusUnits?: number
}

export interface LabelSegmentObstacle {
  readonly from: Vec2
  readonly to: Vec2
  /** Semi-spessore in pixel attorno al segmento (default 3). */
  readonly padPx?: number
  /** Penalità per l'attraversamento del segmento (default 80; più alta per le aste dei vettori). */
  readonly penalty?: number
}

export interface LabelAnchorCandidate {
  /** Posizione fisica `at` passata a `Label2D`. */
  readonly at: Vec2
  /** Spostamento desiderato in pixel del centro visivo rispetto ad `at` (x destra, y giù). */
  readonly offsetX: number
  readonly offsetY: number
  /** Penalità base di preferenza (0 = prima scelta). */
  readonly penalty?: number
}

export interface LabelPlaceInput {
  readonly id: string
  readonly text: string
  readonly size: number
  readonly color: string
  readonly bold?: boolean
  readonly italic?: boolean
  readonly quantity?: QuantityId
  readonly candidates: readonly LabelAnchorCandidate[]
}

export interface PlacedLabel2D {
  readonly id: string
  readonly at: Vec2
  readonly text: string
  readonly color: string
  readonly size: number
  readonly align: 'center'
  readonly dx: number
  readonly dy: number
  readonly bold?: boolean
  readonly italic?: boolean
  readonly quantity?: QuantityId
}

export interface LabelPlacementContext {
  /** Scale di prova (pixel per Å), es. `[800×700, 1100×800, 1280×800]`. */
  readonly scales: readonly number[]
  readonly circles: readonly LabelCircleObstacle[]
  readonly segments?: readonly LabelSegmentObstacle[]
  /** Finestra visibile in unità fisiche: le etichette restano dentro i bordi. */
  readonly window?: Rect
}

const DEG = Math.PI / 180
const NARROW_CHARS = "1.,:;|!iIlj'′()[]"
const WIDE_CHARS = 'mMwWNABGORQMD¼½¾⅓⅔⅙⅚Ωφ'

function charFactor(ch: string, bold: boolean): number {
  let f = 0.58
  if (ch === ' ') f = 0.28
  else if (NARROW_CHARS.includes(ch)) f = 0.36
  else if (WIDE_CHARS.includes(ch)) f = 0.74
  return bold ? f + 0.04 : f
}

/** Stima conservativa in pixel dell'ingombro di un'etichetta `mathLabel` (senza ctx canvas). */
export function estimateLabelSizePx(text: string, size: number, bold = false): { readonly width: number; readonly height: number } {
  let w = 0
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if ((ch === '_' || ch === '^') && i + 1 < text.length) {
      let sub = ''
      if (text[i + 1] === '{') {
        const end = text.indexOf('}', i + 2)
        sub = text.slice(i + 2, end < 0 ? text.length : end)
        i = end < 0 ? text.length : end + 1
      } else {
        sub = text[i + 1]
        i += 2
      }
      for (const sCh of sub) w += charFactor(sCh, false) * size * 0.72
      w += 1
    } else {
      w += charFactor(ch, bold) * size
      i++
    }
  }
  return { width: w + 2, height: size * 1.3 }
}

/** Scale tipiche (px/Å) di `LatticeView2D` con finestra fissa a 800×700, 1100×800 e 1280×800. */
export function estimateWindowScales(win: Rect): readonly [number, number, number] {
  const spanX = Math.max(1e-6, win.xMax - win.xMin)
  const spanY = Math.max(1e-6, win.yMax - win.yMin)
  const sSmall = Math.min(440 / spanX, 370 / spanY)
  const sMid = Math.min(520 / spanX, 500 / spanY)
  const sLarge = Math.min(640 / spanX, 580 / spanY)
  return [sSmall, Math.max(sSmall, sMid), Math.max(sSmall, sMid, sLarge)]
}

export function boxesOverlapPx(a: LabelBoxPx, b: LabelBoxPx, pad = 2): boolean {
  return a.x0 - pad < b.x1 && a.x1 + pad > b.x0 && a.y0 - pad < b.y1 && a.y1 + pad > b.y0
}

export function circleIntersectsBox(cx: number, cy: number, r: number, box: LabelBoxPx): boolean {
  const nx = Math.max(box.x0, Math.min(cx, box.x1))
  const ny = Math.max(box.y0, Math.min(cy, box.y1))
  const dx = cx - nx
  const dy = cy - ny
  return dx * dx + dy * dy <= r * r
}

export function segmentIntersectsBox(x0: number, y0: number, x1: number, y1: number, pad: number, box: LabelBoxPx): boolean {
  const bx0 = box.x0 - pad
  const bx1 = box.x1 + pad
  const by0 = box.y0 - pad
  const by1 = box.y1 + pad
  const dx = x1 - x0
  const dy = y1 - y0
  let t0 = 0
  let t1 = 1
  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-12) return q >= 0
    const r = q / p
    if (p < 0) {
      if (r > t1) return false
      if (r > t0) t0 = r
    } else {
      if (r < t0) return false
      if (r < t1) t1 = r
    }
    return true
  }
  return (
    clip(-dx, x0 - bx0) &&
    clip(dx, bx1 - x0) &&
    clip(-dy, y0 - by0) &&
    clip(dy, by1 - y0) &&
    t0 <= t1
  )
}

/** Rettangolo in pixel (origine fisica in (0, 0), y verso il basso) di un'etichetta già posizionata. */
export function placedLabelBoxPx(lb: PlacedLabel2D, scale: number): LabelBoxPx {
  const { width, height } = estimateLabelSizePx(lb.text, lb.size, lb.bold)
  const halfW = width / 2 + 3
  const halfH = height / 2 + 0.5
  const cx = lb.at[0] * scale + lb.dx
  const cy = -lb.at[1] * scale + (lb.dy - 0.27 * lb.size)
  return { x0: cx - halfW, y0: cy - halfH, x1: cx + halfW, y1: cy + halfH }
}

/**
 * Candidati lungo un vettore (preferenza: punto medio, spostato all'esterno della cella).
 * `outwardHint` è in coordinate fisiche.
 */
export function vectorMidpointCandidates(
  from: Vec2,
  to: Vec2,
  outwardHint: Vec2,
  distancesPx: readonly number[] = [14, 21, 26, 32]
): LabelAnchorCandidate[] {
  const v = sub2(to, from)
  const len = norm2(v)
  if (len < 1e-9) return [{ at: from, offsetX: 0, offsetY: -16, penalty: 0 }]
  const ux = v[0] / len
  const uy = -v[1] / len
  const n1: readonly [number, number] = [-uy, ux]
  const n2: readonly [number, number] = [uy, -ux]
  const hx = outwardHint[0]
  const hy = -outwardHint[1]
  const dot1 = n1[0] * hx + n1[1] * hy
  const nOut = dot1 >= 0 ? n1 : n2
  const nIn: readonly [number, number] = [-nOut[0], -nOut[1]]

  const ts = [0.5, 0.64, 0.36, 0.72, 0.28, 0.78, 0.22, 0.57, 0.43]
  const out: LabelAnchorCandidate[] = []
  ts.forEach((t, tIdx) => {
    const at = add2(from, scale2(v, t))
    distancesPx.forEach((d, dIdx) => {
      out.push({
        at,
        offsetX: nOut[0] * d,
        offsetY: nOut[1] * d,
        penalty: tIdx * 0.8 + dIdx * 0.45
      })
    })
  })
  ;[0.5, 0.64, 0.36, 0.72, 0.28, 0.78, 0.22].forEach((t, tIdx) => {
    const at = add2(from, scale2(v, t))
    distancesPx.slice(0, 3).forEach((d, dIdx) => {
      out.push({
        at,
        offsetX: nIn[0] * d,
        offsetY: nIn[1] * d,
        penalty: 10 + tIdx * 0.8 + dIdx * 0.45
      })
    })
  })
  return out
}

/**
 * Candidati radiali attorno a un punto `p`, preferendo la direzione fisica `preferredDir`.
 * Se `rimUnits > 0`, l'ancora parte dal bordo del cerchio atomico così la distanza dal bordo
 * resta leggibile a tutte le scale.
 */
export function pointLabelCandidates(
  p: Vec2,
  preferredDir: Vec2,
  distancesPx: readonly number[] = [13, 17, 22, 28],
  rimUnits = 0
): LabelAnchorCandidate[] {
  const len = norm2(preferredDir)
  const sx = len > 1e-9 ? preferredDir[0] / len : 0.707
  const sy = len > 1e-9 ? -preferredDir[1] / len : -0.707
  const angles = [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180]
  const out: LabelAnchorCandidate[] = []
  distancesPx.forEach((d, dIdx) => {
    angles.forEach((deg, aIdx) => {
      const r = deg * DEG
      const c = Math.cos(r)
      const sn = Math.sin(r)
      const dx = sx * c - sy * sn
      const dy = sx * sn + sy * c
      const at: Vec2 = rimUnits > 0 ? [p[0] + dx * rimUnits, p[1] - dy * rimUnits] : p
      out.push({
        at,
        offsetX: dx * d,
        offsetY: dy * d,
        penalty: aIdx * 0.65 + dIdx * 1.4
      })
    })
  })
  return out
}

/** Candidati per le etichette di regione («vuoto», «sovrapposizione»): baricentri e punti interni dei pezzi. */
export function coverageLabelCandidates(
  pieces: readonly Polygon2[],
  cen: Vec2,
  win: Rect,
  minArea: number
): LabelAnchorCandidate[] {
  const anchors: { readonly p: Vec2; readonly penalty: number }[] = []
  const pushUnique = (p: Vec2, penalty: number): void => {
    if (p[0] < win.xMin + 1.2 || p[0] > win.xMax - 1.2 || p[1] < win.yMin + 1.2 || p[1] > win.yMax - 1.2) return
    if (anchors.some((q) => norm2(sub2(q.p, p)) < 0.15)) return
    anchors.push({ p, penalty })
  }
  const groups = groupPieces(pieces).filter((g) => g.area >= minArea)
  groups.sort((a, b) => norm2(sub2(a.centroid, cen)) - norm2(sub2(b.centroid, cen)))
  groups.slice(0, 12).forEach((g, idx) => pushUnique(g.centroid, idx * 0.35))

  const singles = pieces
    .map((poly) => ({ poly, centroid: polygonCentroid(poly), area: polygonArea(poly) }))
    .filter((g) => g.area >= minArea)
    .sort((a, b) => norm2(sub2(a.centroid, cen)) - norm2(sub2(b.centroid, cen)))
  singles.slice(0, 14).forEach((g, idx) => pushUnique(g.centroid, idx * 0.35))

  // punti strettamente interni vicino ai lati dei pezzi più vicini (es. triangoli vuoti in NaCl)
  singles.slice(0, 5).forEach((g, gIdx) => {
    const vs = g.poly
    for (let i = 0; i < vs.length; i++) {
      const a = vs[i]
      const b = vs[(i + 1) % vs.length]
      pushUnique(
        [
          0.35 * a[0] + 0.5 * b[0] + 0.15 * g.centroid[0],
          0.35 * a[1] + 0.5 * b[1] + 0.15 * g.centroid[1]
        ],
        2 + gIdx * 0.4
      )
      pushUnique(
        [
          0.5 * a[0] + 0.35 * b[0] + 0.15 * g.centroid[0],
          0.5 * a[1] + 0.35 * b[1] + 0.15 * g.centroid[1]
        ],
        2 + gIdx * 0.4
      )
    }
  })

  const out: LabelAnchorCandidate[] = []
  const offsets: readonly (readonly [number, number])[] = [
    [0, 0],
    [0, -6],
    [0, 6],
    [8, 0],
    [-8, 0]
  ]
  anchors.forEach((anch, aIdx) => {
    offsets.forEach(([ox, oy], oIdx) => {
      out.push({
        at: anch.p,
        offsetX: ox,
        offsetY: oy,
        penalty: anch.penalty + oIdx * 0.5 + aIdx * 0.05
      })
    })
  })
  return out
}

/**
 * Posiziona un insieme di etichette in ordine di priorità evitando punti, atomi, maniglie,
 * aste di vettori, lati delle forme e tutte le etichette già posizionate su tutte le scale.
 */
export function placeLabels2D(items: readonly LabelPlaceInput[], context: LabelPlacementContext): PlacedLabel2D[] {
  const scales = context.scales.length > 0 ? context.scales : [24]
  const segments = context.segments ?? []
  const placed: { at: Vec2; offsetX: number; offsetY: number; halfW: number; halfH: number }[] = []
  const out: PlacedLabel2D[] = []

  for (const item of items) {
    if (item.candidates.length === 0) continue
    const { width, height } = estimateLabelSizePx(item.text, item.size, item.bold)
    const halfW = width / 2 + 3
    const halfH = height / 2 + 0.5
    let best = item.candidates[0]
    let bestScore = Infinity

    for (const cand of item.candidates) {
      let worst = 0
      for (const scale of scales) {
        let score = cand.penalty ?? 0
        const cx = cand.at[0] * scale + cand.offsetX
        const cy = -cand.at[1] * scale + cand.offsetY
        const box: LabelBoxPx = { x0: cx - halfW, y0: cy - halfH, x1: cx + halfW, y1: cy + halfH }

        if (context.window) {
          const w = context.window
          if (
            box.x0 < w.xMin * scale + 3 ||
            box.x1 > w.xMax * scale - 3 ||
            box.y0 < -w.yMax * scale + 3 ||
            box.y1 > -w.yMin * scale - 3
          ) {
            score += 500
          }
        }
        for (const obs of context.circles) {
          const r = Math.max(obs.radiusPx, (obs.radiusUnits ?? 0) * scale) + 2
          if (circleIntersectsBox(obs.p[0] * scale, -obs.p[1] * scale, r, box)) {
            score += 1000
          }
        }
        for (const pl of placed) {
          const px = pl.at[0] * scale + pl.offsetX
          const py = -pl.at[1] * scale + pl.offsetY
          const pBox: LabelBoxPx = { x0: px - pl.halfW, y0: py - pl.halfH, x1: px + pl.halfW, y1: py + pl.halfH }
          if (boxesOverlapPx(box, pBox, 2)) {
            score += 1000
          }
        }
        for (const seg of segments) {
          if (
            segmentIntersectsBox(
              seg.from[0] * scale,
              -seg.from[1] * scale,
              seg.to[0] * scale,
              -seg.to[1] * scale,
              seg.padPx ?? 3,
              box
            )
          ) {
            score += seg.penalty ?? 80
          }
        }
        if (score > worst) worst = score
      }
      if (worst < bestScore) {
        bestScore = worst
        best = cand
        if (worst === 0) break
      }
    }

    placed.push({ at: best.at, offsetX: best.offsetX, offsetY: best.offsetY, halfW, halfH })
    out.push({
      id: item.id,
      at: best.at,
      text: item.text,
      color: item.color,
      size: item.size,
      align: 'center',
      dx: best.offsetX,
      // drawLabel usa textBaseline = 'alphabetic' con rettangolo [y - 0.92s, y + 0.38s] (centro a y - 0.27s)
      dy: best.offsetY + 0.27 * item.size,
      bold: item.bold,
      italic: item.italic,
      quantity: item.quantity
    })
  }
  return out
}

export interface CellLabelAtomInput {
  readonly p: Vec2
  readonly radiusUnits: number
}

export interface CellLabelPointInput {
  readonly id: string
  readonly p: Vec2
  readonly weight: number
  /** Raggio fisico dell'atomo sotto il punto (0 se nessun atomo). */
  readonly rimUnits: number
}

export interface CellLabelLayoutInput {
  readonly lattice: Lattice2D
  readonly origin: Vec2
  readonly polygon: readonly Vec2[]
  readonly showCell: boolean
  readonly settled: boolean
  readonly window: Rect
  readonly atoms: readonly CellLabelAtomInput[]
  readonly countedPoints: readonly CellLabelPointInput[]
  readonly coverage: {
    readonly gaps: readonly Polygon2[]
    readonly overlaps: readonly Polygon2[]
    readonly area: number
    readonly gapText: string
    readonly overlapText: string
  } | null
  readonly extraSegments?: readonly LabelSegmentObstacle[]
  readonly extraCircles?: readonly LabelCircleObstacle[]
  readonly aColor: string
  readonly textColor: string
}

/** Costruisce contesto e candidati per tutte le etichette 2D della vista «Prova a costruire la cella». */
export function buildCellLabelContext(input: CellLabelLayoutInput): {
  readonly items: readonly LabelPlaceInput[]
  readonly context: LabelPlacementContext
} {
  const { lattice: l, window: win } = input
  const margin = 2.5
  const nearWin = (p: Vec2): boolean =>
    p[0] >= win.xMin - margin && p[0] <= win.xMax + margin && p[1] >= win.yMin - margin && p[1] <= win.yMax + margin

  const circles: LabelCircleObstacle[] = [{ p: input.origin, radiusPx: 14 }]
  for (const at of input.atoms) {
    if (nearWin(at.p)) circles.push({ p: at.p, radiusPx: 5, radiusUnits: at.radiusUnits })
  }
  if (input.settled && input.showCell) {
    for (const c of input.countedPoints) {
      circles.push({ p: c.p, radiusPx: 9 })
    }
  }
  if (input.extraCircles) {
    for (const c of input.extraCircles) {
      if (nearWin(c.p)) circles.push(c)
    }
  }

  const segments: LabelSegmentObstacle[] = [
    { from: [0, 0], to: l.a1, padPx: 4, penalty: 500 },
    { from: [0, 0], to: l.a2, padPx: 4, penalty: 500 }
  ]
  if (input.showCell && input.polygon.length >= 2) {
    for (let i = 0; i < input.polygon.length; i++) {
      const a = input.polygon[i]
      const b = input.polygon[(i + 1) % input.polygon.length]
      if (norm2(sub2(b, a)) > 1e-6) segments.push({ from: a, to: b, padPx: 2 })
    }
  }
  if (input.extraSegments) segments.push(...input.extraSegments)

  const cellCenter = scale2(add2(l.a1, l.a2), 0.5)
  const items: LabelPlaceInput[] = [
    {
      id: 'a1',
      text: 'a_1',
      size: 13.5,
      color: input.aColor,
      bold: true,
      quantity: 'a',
      candidates: vectorMidpointCandidates([0, 0], l.a1, sub2(scale2(l.a1, 0.5), cellCenter))
    },
    {
      id: 'a2',
      text: 'a_2',
      size: 13.5,
      color: input.aColor,
      bold: true,
      quantity: 'a',
      candidates: vectorMidpointCandidates([0, 0], l.a2, sub2(scale2(l.a2, 0.5), cellCenter))
    }
  ]

  const polyCen = input.polygon.length >= 3 ? polygonCentroid(input.polygon) : input.origin
  if (input.settled && input.showCell) {
    // punti interni prima (più vincolati), poi lati e vertici
    const sorted = [...input.countedPoints].sort((a, b) => b.weight - a.weight)
    for (const c of sorted) {
      const toCenter = sub2(polyCen, c.p)
      const dir: Vec2 = norm2(toCenter) > 1e-4 ? toCenter : [0.707, -0.707]
      items.push({
        id: c.id,
        text: formatFraction(c.weight),
        size: 12,
        color: input.textColor,
        italic: false,
        candidates: pointLabelCandidates(c.p, dir, [13, 17, 22, 28], c.rimUnits)
      })
    }
  }

  if (input.coverage && input.showCell) {
    const gapCands = coverageLabelCandidates(input.coverage.gaps, polyCen, win, 0.2 * input.coverage.area)
    if (gapCands.length > 0) {
      items.push({
        id: 'gapLabel',
        text: input.coverage.gapText,
        size: 12,
        color: input.textColor,
        italic: false,
        candidates: gapCands
      })
    }
    const ovlCands = coverageLabelCandidates(input.coverage.overlaps, polyCen, win, 0.05 * input.coverage.area)
    if (ovlCands.length > 0) {
      items.push({
        id: 'ovlLabel',
        text: input.coverage.overlapText,
        size: 12,
        color: input.textColor,
        italic: false,
        candidates: ovlCands
      })
    }
  }

  return {
    items,
    context: {
      scales: estimateWindowScales(win),
      circles,
      segments,
      window: win
    }
  }
}

/** Posiziona tutte le etichette 2D di `BuildCellView` evitando collisioni. */
export function layoutCellLabels(input: CellLabelLayoutInput): PlacedLabel2D[] {
  const { items, context } = buildCellLabelContext(input)
  return placeLabels2D(items, context)
}


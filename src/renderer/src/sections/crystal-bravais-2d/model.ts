/**
 * Calcoli di presentazione della sezione «Reticolo, base e reticoli di Bravais 2D».
 * Solo funzioni pure: la fisica viene da `physics/lattice.ts` e `physics/structures.ts`;
 * qui stanno la geometria del disegno (atomi copiati sui punti, stelle dei primi vicini,
 * pentagoni) e i formati. Niente React né DOM (c'è un test in `model.test.ts`).
 */
import {
  add2,
  classifyLattice2D,
  cross2,
  det2,
  ensureCounterClockwise,
  fromFractional2D,
  isBravaisStructure2D,
  isCrystallographicRotationOrder,
  lattice2D,
  latticePoints2D,
  norm2,
  reduceLattice2D,
  rotate2,
  rotationOrdersOfLattice2D,
  scale2,
  sub2,
  toFractional2D,
  transformBasis2D,
  type Lattice2D,
  type Lattice2DClassification,
  type Lattice2DKind,
  type Mat2,
  type PointPosition2D,
  type Vec2
} from '../../physics'
import { formatNumber } from '../../ui/format'
import type { QuantityId, SpeciesId } from '../../ui/theme'
import type { BasisCount, Frac, IntMatrix, LatticeParams } from './manifest'

export type HoverTarget = 'R' | 'omega' | 'a1' | 'a2' | 'phi' | 'a1p' | 'a2p' | 'omegap' | null

const DEG = Math.PI / 180

// ─── reticolo dai parametri e parametri dalle maniglie ────────────────────────

/** a₁ = |a₁|(cos θ, sin θ), a₂ ruotato di φ rispetto ad a₁ (lattice2D ruotato di θ). */
export function latticeFromParams(p: LatticeParams): Lattice2D {
  const l = lattice2D(p.a, p.ratio, p.phiDeg * DEG)
  const th = p.thetaDeg * DEG
  return { a1: rotate2(l.a1, th), a2: rotate2(l.a2, th) }
}

/** Angolo orientato (gradi, in (−180, 180]) da u a v. */
export function signedAngleDeg(u: Vec2, v: Vec2): number {
  return Math.atan2(cross2(u, v), u[0] * v[0] + u[1] * v[1]) / DEG
}

/** Il più vicino a `prev` fra gli angoli equivalenti a `deg` (niente salti di 360° nelle transizioni). */
export function unwrapDeg(deg: number, prev: number): number {
  return prev + (((((deg - prev + 180) % 360) + 360) % 360) - 180)
}

/**
 * Parametri da due vettori trascinati: |a₁|, |a₂|/|a₁|, φ da a₁ ad a₂ (orientato) e θ di a₁.
 * I limiti degli slider li applica lo store.
 */
export function paramsFromVectors(a1: Vec2, a2: Vec2, prevThetaDeg: number): LatticeParams {
  const a = norm2(a1)
  return {
    a,
    ratio: norm2(a2) / Math.max(1e-9, a),
    phiDeg: signedAngleDeg(a1, a2),
    thetaDeg: unwrapDeg(Math.atan2(a1[1], a1[0]) / DEG, prevThetaDeg)
  }
}

export function classify(l: Lattice2D): Lattice2DClassification {
  return classifyLattice2D(l)
}

/** Ordine fisso dei cinque tipi (tabella r. 553–565), per i testi. */
export const KINDS: readonly Lattice2DKind[] = ['oblique', 'rectangular', 'centered-rectangular', 'square', 'hexagonal']

// ─── base e atomi ────────────────────────────────────────────────────────────

/** Coordinate frazionarie della base: 0 atomi = un atomo «virtuale» sul punto (serve agli strumenti). */
export function basisFracs(count: BasisCount, f1: Frac, f2: Frac): Frac[] {
  return count === 2 ? [f1, f2] : [f1]
}

export function basisSpecies(count: BasisCount, same: boolean): SpeciesId[] {
  if (count < 2) return ['same']
  return same ? ['same', 'same'] : ['A', 'B']
}

export interface Atom {
  readonly id: string
  readonly n1: number
  readonly n2: number
  readonly j: number
  readonly p: Vec2
  readonly species: SpeciesId
}

export function atomId(n1: number, n2: number, j: number): string {
  return `A:${n1}:${n2}:${j}`
}

export function parseAtomId(id: string): { n1: number; n2: number; j: number } | null {
  const m = /^A:(-?\d+):(-?\d+):(\d+)$/.exec(id)
  return m ? { n1: Number(m[1]), n2: Number(m[2]), j: Number(m[3]) } : null
}

export interface Rect {
  readonly xMin: number
  readonly xMax: number
  readonly yMin: number
  readonly yMax: number
}

/** Struttura = reticolo + base (r. 228–232): la base copiata, con la stessa orientazione, su ogni R. */
export function atomsInRect(l: Lattice2D, fracs: readonly Frac[], species: readonly SpeciesId[], rect: Rect): Atom[] {
  const out: Atom[] = []
  const offsets = fracs.map((f) => fromFractional2D(l, f))
  const pad = Math.max(...offsets.map(norm2), 0)
  const pts = latticePoints2D(l, { kind: 'rect', xMin: rect.xMin - pad, xMax: rect.xMax + pad, yMin: rect.yMin - pad, yMax: rect.yMax + pad })
  for (const q of pts) {
    offsets.forEach((o, j) => {
      const p = add2(q.r, o)
      if (p[0] < rect.xMin || p[0] > rect.xMax || p[1] < rect.yMin || p[1] > rect.yMax) return
      out.push({ id: atomId(q.n1, q.n2, j), n1: q.n1, n2: q.n2, j, p, species: species[j] ?? 'same' })
    })
  }
  return out
}

export function atomPosition(l: Lattice2D, fracs: readonly Frac[], n1: number, n2: number, j: number): Vec2 {
  const f = fracs[Math.min(j, fracs.length - 1)]
  return fromFractional2D(l, [n1 + f[0], n2 + f[1]])
}

/** Distanza minima fra due atomi della struttura (per il raggio dei pallini). */
export function minAtomDistance(l: Lattice2D, fracs: readonly Frac[]): number {
  const r = reduceLattice2D(l)
  let d = Math.min(norm2(r.a1), norm2(r.a2))
  if (fracs.length === 2) {
    const delta = sub2(fromFractional2D(l, fracs[1]), fromFractional2D(l, fracs[0]))
    const R = norm2(delta) + Math.max(norm2(r.a1), norm2(r.a2)) * 2
    for (const q of latticePoints2D(l, { kind: 'circle', radius: R })) {
      const dd = norm2(add2(delta, q.r))
      if (dd > 1e-9) d = Math.min(d, dd)
    }
  }
  return d
}

// ─── intorno di un atomo e strumento «Traslazione» ───────────────────────────

export interface Star {
  readonly center: Vec2
  readonly species: SpeciesId
  /** Vettori verso i primi vicini. */
  readonly vectors: readonly Vec2[]
  readonly neighborSpecies: readonly SpeciesId[]
  readonly distance: number
}

/** Primi vicini dell'atomo (n₁, n₂, j): tutti gli atomi alla distanza minima. */
export function neighborStar(l: Lattice2D, fracs: readonly Frac[], species: readonly SpeciesId[], n1: number, n2: number, j: number): Star {
  const center = atomPosition(l, fracs, n1, n2, j)
  const r = reduceLattice2D(l)
  const R = 2 * Math.max(norm2(r.a1), norm2(r.a2))
  const items: { v: Vec2; d: number; s: SpeciesId }[] = []
  const pts = latticePoints2D(l, { kind: 'circle', radius: R + 2 * norm2(add2(r.a1, r.a2)), center })
  for (const q of pts) {
    fracs.forEach((f, k) => {
      const p = add2(q.r, fromFractional2D(l, f))
      const v = sub2(p, center)
      const d = norm2(v)
      if (d < 1e-9 || d > R) return
      items.push({ v, d, s: species[k] ?? 'same' })
    })
  }
  const dmin = Math.min(...items.map((x) => x.d))
  const shell = items.filter((x) => x.d <= dmin * (1 + 1e-4))
  return { center, species: species[j] ?? 'same', vectors: shell.map((x) => x.v), neighborSpecies: shell.map((x) => x.s), distance: dmin }
}

function sameStar(a: Star, b: Star, sign: 1 | -1, tol: number): boolean {
  if (a.vectors.length !== b.vectors.length) return false
  return a.vectors.every((v, i) =>
    b.vectors.some((w, k) => b.neighborSpecies[k] === a.neighborSpecies[i] && norm2(sub2(scale2(v, sign), w)) <= tol)
  )
}

const near = (x: number): boolean => Math.abs(x - Math.round(x)) < 1e-6

/** La traslazione T (cartesiana) porta ogni atomo su un atomo della stessa specie? */
export function translationMapsStructure(l: Lattice2D, fracs: readonly Frac[], species: readonly SpeciesId[], t: Vec2): boolean {
  const tf = toFractional2D(l, t)
  return fracs.every((f, k) =>
    fracs.some((g, m) => species[m] === species[k] && near(f[0] + tf[0] - g[0]) && near(f[1] + tf[1] - g[1]))
  )
}

export type TranslationVerdict = 'match' | 'species' | 'rotated' | 'mismatch' | 'farMismatch'

export interface TranslationResult {
  readonly source: Star
  readonly target: Star
  readonly t: Vec2
  readonly verdict: TranslationVerdict
}

/**
 * Strumento «Traslazione»: si copia l'intorno dell'atomo d'origine sull'atomo scelto.
 * - specie diverse: i siti non sono equivalenti (r. 314–317);
 * - la traslazione porta la struttura in sé: l'intorno coincide;
 * - altrimenti l'intorno non coincide; nel nido d'ape è ruotato di 180° (r. 326–333).
 */
export function translationResult(
  l: Lattice2D,
  fracs: readonly Frac[],
  species: readonly SpeciesId[],
  source: { n1: number; n2: number; j: number },
  target: { n1: number; n2: number; j: number }
): TranslationResult {
  const s = neighborStar(l, fracs, species, source.n1, source.n2, source.j)
  const g = neighborStar(l, fracs, species, target.n1, target.n2, target.j)
  const t = sub2(g.center, s.center)
  const tol = 1e-4 * Math.max(1, s.distance)
  let verdict: TranslationVerdict
  if (s.species !== g.species) verdict = 'species'
  else if (translationMapsStructure(l, fracs, species, t)) verdict = 'match'
  else if (!sameStar(s, g, 1, tol)) verdict = sameStar(s, g, -1, tol) ? 'rotated' : 'mismatch'
  else verdict = 'farMismatch'
  return { source: s, target: g, t, verdict }
}

/** «È di Bravais?» (r. 312–349): con 0 o 1 atomo sempre; con 2 dipende dalla base. */
export function structureIsBravais(l: Lattice2D, fracs: readonly Frac[], species: readonly SpeciesId[]): boolean {
  if (fracs.length < 2) return true
  return isBravaisStructure2D({ id: 'section', lattice: l, basis: fracs.map((f, j) => ({ species: species[j], frac: [f[0], f[1]] })) }).isBravais
}

export interface StructureClassification {
  readonly isBravais: boolean
  /** Classificazione del solo reticolo dei punti (a₁, a₂). */
  readonly pointLattice: Lattice2DClassification
  /**
   * Classificazione della struttura completa:
   * - con 0 o 1 atomo per punto: uguale a `pointLattice`;
   * - con 2 atomi uguali in posizioni ½: classificazione del reticolo più fitto ridotto;
   * - se non è di Bravais: null.
   */
  readonly structure: Lattice2DClassification | null
  /** Vero se 2 atomi uguali in posizioni ½ hanno generato un reticolo più fitto di `l`. */
  readonly denser: boolean
  /** Vero se un reticolo quadrato diventa un quadrato di lato a/√2 ruotato di 45°. */
  readonly rotated45: boolean
  /** Reticolo più fitto prima della riduzione. */
  readonly effectiveLattice: Lattice2D
}

/**
 * Classifica la struttura completa (reticolo + base): con 2 atomi uguali in posizioni
 * semintere (00 e ½½, ½0, 0½) riduce il reticolo più fitto e lo classifica con
 * `classifyLattice2D` (es. rettangolare → rettangolare centrato; quadrato → quadrato a 45°).
 */
export function effectiveStructureClassification(
  l: Lattice2D,
  fracs: readonly Frac[],
  species: readonly SpeciesId[]
): StructureClassification {
  const pointLattice = classifyLattice2D(l)
  if (fracs.length < 2) {
    return { isBravais: true, pointLattice, structure: pointLattice, denser: false, rotated45: false, effectiveLattice: l }
  }
  const bravais = structureIsBravais(l, fracs, species)
  if (!bravais) {
    return { isBravais: false, pointLattice, structure: null, denser: false, rotated45: false, effectiveLattice: l }
  }
  const wrap = (x: number): number => ((x % 1) + 1) % 1
  const dx = wrap(fracs[1][0] - fracs[0][0])
  const dy = wrap(fracs[1][1] - fracs[0][1])
  const hx = Math.abs(dx - 0.5) < 1e-4 ? 0.5 : 0
  const hy = Math.abs(dy - 0.5) < 1e-4 ? 0.5 : 0
  if (hx === 0 && hy === 0) {
    return { isBravais: true, pointLattice, structure: pointLattice, denser: false, rotated45: false, effectiveLattice: l }
  }
  const mat: Mat2 =
    hx === 0.5 && hy === 0.5
      ? [
          [0.5, 0.5],
          [0.5, -0.5]
        ]
      : hx === 0.5
        ? [
            [0.5, 0],
            [0, 1]
          ]
        : [
            [1, 0],
            [0, 0.5]
          ]
  const effectiveLattice = transformBasis2D(l, mat)
  const structure = classifyLattice2D(effectiveLattice)
  let rotated45 = false
  if (pointLattice.kind === 'square' && structure.kind === 'square') {
    const ang = Math.abs(signedAngleDeg(pointLattice.reduced.a1, structure.reduced.a1)) % 90
    rotated45 = Math.abs(ang - 45) < 0.5
  }
  return { isBravais: true, pointLattice, structure, denser: true, rotated45, effectiveLattice }
}

/**
 * Restituisce i 4 vertici della cella convenzionale del rettangolare centrato,
 * traslata in modo da contenere il rombo primitivo `[0, l.a1, l.a1 + l.a2, l.a2]`
 * quando `rhombic` è vero (o quando il rombo primitivo vi rientra).
 */
export function conventionalCellPolygon(l: Lattice2D, conv: Lattice2D, rhombic: boolean): Vec2[] {
  const c1 = conv.a1
  const c2 = conv.a2
  const shiftedOrigin = scale2(sub2(add2(l.a1, l.a2), add2(c1, c2)), 0.5)
  let origin: Vec2 = shiftedOrigin
  if (!rhombic) {
    const pair: Lattice2D = { a1: c1, a2: c2 }
    const primVerts: readonly Vec2[] = [[0, 0], l.a1, add2(l.a1, l.a2), l.a2]
    const eps = 1e-5
    const inside = primVerts.every((v) => {
      const [u, w] = toFractional2D(pair, sub2(v, shiftedOrigin))
      return u >= -eps && u <= 1 + eps && w >= -eps && w <= 1 + eps
    })
    if (!inside) origin = [0, 0]
  }
  return [origin, add2(origin, c1), add2(origin, add2(c1, c2)), add2(origin, c2)]
}

/** Legami sottili fra primi vicini quando la base ha 2 atomi, ritagliati sulla finestra `rect`. */
export function nearestNeighborBonds(
  l: Lattice2D,
  fracs: readonly Frac[],
  rect: Rect
): readonly (readonly [Vec2, Vec2])[] {
  if (fracs.length < 2) return []
  const dmin = minAtomDistance(l, fracs)
  if (!(dmin > 1e-6)) return []
  const pad = dmin * 1.15
  const padded: Rect = {
    xMin: rect.xMin - pad,
    xMax: rect.xMax + pad,
    yMin: rect.yMin - pad,
    yMax: rect.yMax + pad
  }
  const atoms = atomsInRect(
    l,
    fracs,
    fracs.map(() => 'same' as const),
    padded
  )
  const inRect = (p: Vec2): boolean =>
    p[0] >= rect.xMin && p[0] <= rect.xMax && p[1] >= rect.yMin && p[1] <= rect.yMax
  const tol = dmin * (1 + 1e-4)
  const bonds: (readonly [Vec2, Vec2])[] = []
  for (let i = 0; i < atoms.length; i++) {
    const a = atoms[i]
    for (let k = i + 1; k < atoms.length; k++) {
      const b = atoms[k]
      if (!inRect(a.p) && !inRect(b.p)) continue
      const d = norm2(sub2(a.p, b.p))
      if (d > 1e-6 && d <= tol) {
        bonds.push([a.p, b.p])
      }
    }
  }
  return bonds
}

// ─── strumento «Rotazione 360°/n» ─────────────────────────────────────────────

export interface RotationInfo {
  readonly n: number
  /** 2cos(2π/n), la traccia della rotazione (r. 577–589). */
  readonly trace: number
  /** n ∈ {1, 2, 3, 4, 6}. */
  readonly crystallographic: boolean
  /** La rotazione di 2π/n attorno a un punto porta questo reticolo in sé. */
  readonly coincides: boolean
  /** Ordini che lasciano invariato questo reticolo. */
  readonly orders: readonly number[]
}

export function rotationInfo(l: Lattice2D, n: number): RotationInfo {
  const orders = rotationOrdersOfLattice2D(l, 1e-6)
  return {
    n,
    trace: 2 * Math.cos((2 * Math.PI) / n),
    crystallographic: isCrystallographicRotationOrder(n),
    coincides: orders.includes(n),
    orders
  }
}

/**
 * Tre pentagoni regolari di lato `side` con un vertice comune nell'origine (r. 683):
 * 3 × 108° = 324°, resta un vuoto di 36° (rivolto verso −y). Restituisce i pentagoni e
 * il triangolo del vuoto.
 */
export function pentagonGap(side: number, center: Vec2 = [0, 0]): { pentagons: Vec2[][]; gap: Vec2[]; gapMid: Vec2 } {
  const pentagons: Vec2[][] = []
  for (let k = 0; k < 3; k++) {
    const start = -72 + 108 * k
    const verts: Vec2[] = [center]
    let p = center
    for (let e = 0; e < 4; e++) {
      const dir = (start + 72 * e) * DEG
      p = add2(p, [side * Math.cos(dir), side * Math.sin(dir)])
      verts.push(p)
    }
    pentagons.push(verts)
  }
  const u = (deg: number): Vec2 => add2(center, [side * Math.cos(deg * DEG), side * Math.sin(deg * DEG)])
  return { pentagons, gap: [center, u(252), u(288)], gapMid: u(270) }
}

// ─── vista «Vettori primitivi» ────────────────────────────────────────────────

export interface CountedLatticePoint {
  readonly p: Vec2
  readonly position: PointPosition2D
  /** Peso del conteggio della dispensa: vertice ¼, lato ½, interno 1 (r. 447–462). */
  readonly weight: number
}

export interface PrimitivePairInfo {
  readonly a1p: Vec2
  readonly a2p: Vec2
  readonly det: number
  /** det M = ±1 (r. 304–310). */
  readonly primitive: boolean
  readonly degenerate: boolean
  readonly polygon: Vec2[]
  readonly counted: readonly CountedLatticePoint[]
  readonly counts: Readonly<Record<PointPosition2D, number>>
  /** Somma dei pesi = |det M|. */
  readonly total: number
  /** Ω₂′ = |a′₁ × a′₂|. */
  readonly area: number
}

const POSITION_WEIGHT: Record<PointPosition2D, number> = { vertex: 0.25, edge: 0.5, interior: 1 }

export function toMat2(m: IntMatrix): Mat2 {
  return [
    [m[0][0], m[0][1]],
    [m[1][0], m[1][1]]
  ]
}

/** Coppia a′ᵢ = Σⱼ Mᵢⱼ aⱼ con il parallelogramma e i punti contati. */
export function primitivePairInfo(l: Lattice2D, m: IntMatrix): PrimitivePairInfo {
  const mm = toMat2(m)
  const { a1: a1p, a2: a2p } = transformBasis2D(l, mm)
  const det = Math.round(det2(mm))
  const area = Math.abs(cross2(a1p, a2p))
  const counts = { vertex: 0, edge: 0, interior: 0 }
  if (det === 0) {
    return { a1p, a2p, det, primitive: false, degenerate: true, polygon: [], counted: [], counts, total: 0, area }
  }
  const polygon = [...ensureCounterClockwise([[0, 0], a1p, add2(a1p, a2p), a2p])]
  const xs = polygon.map((p) => p[0])
  const ys = polygon.map((p) => p[1])
  const pts = latticePoints2D(l, {
    kind: 'rect',
    xMin: Math.min(...xs) - 1,
    xMax: Math.max(...xs) + 1,
    yMin: Math.min(...ys) - 1,
    yMax: Math.max(...ys) + 1
  }).map((q) => q.r)
  // classificazione propria (vertice, lato, interno) nelle coordinate (u, v) della coppia a′:
  // i pesi «ad angolo» di countPointsInPolygon non sono quelli della dispensa (r. 443–457)
  const pair: Lattice2D = { a1: a1p, a2: a2p }
  const eps = 1e-7
  const onSide = (x: number): boolean => Math.abs(x) < eps || Math.abs(x - 1) < eps
  const inside = (x: number): boolean => x > eps && x < 1 - eps
  const counted: CountedLatticePoint[] = []
  for (const p of pts) {
    const [u, v] = toFractional2D(pair, p)
    let position: PointPosition2D | null = null
    if (onSide(u) && onSide(v)) position = 'vertex'
    else if ((onSide(u) && inside(v)) || (onSide(v) && inside(u))) position = 'edge'
    else if (inside(u) && inside(v)) position = 'interior'
    if (position) counted.push({ p, position, weight: POSITION_WEIGHT[position] })
  }
  for (const c of counted) counts[c.position]++
  const total = counts.vertex * 0.25 + counts.edge * 0.5 + counts.interior
  return { a1p, a2p, det, primitive: Math.abs(det) === 1, degenerate: false, polygon, counted, counts, total, area }
}

// ─── formati ──────────────────────────────────────────────────────────────────

const VULGAR: readonly [number, string][] = [
  [0, '0'],
  [1 / 2, '½'],
  [1 / 3, '⅓'],
  [2 / 3, '⅔'],
  [1 / 4, '¼'],
  [3 / 4, '¾'],
  [1 / 6, '⅙'],
  [5 / 6, '⅚']
]

/** Coordinata frazionaria ridotta in [0, 1): ½, ⅓, ⅔… oppure con due decimali. */
export function formatFracCoord(x: number): { text: string; exact: boolean } {
  const y = ((x % 1) + 1) % 1
  for (const [v, s] of VULGAR) {
    if (Math.abs(y - v) < 2e-3 || (v === 0 && Math.abs(y - 1) < 2e-3)) return { text: s, exact: true }
  }
  return { text: formatNumber(y, 2), exact: false }
}

/** Coordinate frazionarie senza virgole (r. 525–529): «⅔⅓», oppure «(0,23; 0,22)» con i decimali. */
export function formatFrac(f: Frac): string {
  const a = formatFracCoord(f[0])
  const b = formatFracCoord(f[1])
  return a.exact && b.exact ? a.text + b.text : `(${a.text}; ${b.text})`
}

/** Peso del conteggio come frazione (¼, ½, 1). */
export function formatWeight(w: number): string {
  return w === 0.25 ? '¼' : w === 0.5 ? '½' : '1'
}

/** Mezzi interi: 2 → «2», 1,5 → «1½». */
export function formatHalfQuarter(x: number): string {
  const whole = Math.floor(x + 1e-9)
  const rest = x - whole
  const frac = Math.abs(rest) < 1e-9 ? '' : Math.abs(rest - 0.5) < 1e-9 ? '½' : Math.abs(rest - 0.25) < 1e-9 ? '¼' : '¾'
  return whole === 0 && frac ? frac : `${whole}${frac}`
}

// ─── posizionamento condiviso delle etichette 2D senza sovrapposizioni ────────

export interface LabelBoxPx {
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}

export interface LabelCircleObstacle {
  readonly p: Vec2
  /** Raggio minimo in pixel (es. maniglie ~13 px, punti ~6 px). */
  readonly radiusPx: number
  /** Raggio fisico in Å (es. atomi con `radiusUnits`), scalato da `pxPerUnit`. */
  readonly radiusUnits?: number
}

export interface LabelSegmentObstacle {
  readonly from: Vec2
  readonly to: Vec2
  /** Semi-spessore in pixel attorno al segmento (default 3). */
  readonly padPx?: number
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
  /** Scale di prova (pixel per Å), es. `[scala a 800×700, scala a 1280×800]`. */
  readonly scales: readonly number[]
  readonly circles: readonly LabelCircleObstacle[]
  readonly segments?: readonly LabelSegmentObstacle[]
  /** Finestra visibile in unità fisiche: le etichette restano dentro i bordi. */
  readonly window?: Rect
}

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

export function boundsOfPoints(pts: readonly Vec2[]): Rect {
  let xMin = Infinity
  let xMax = -Infinity
  let yMin = Infinity
  let yMax = -Infinity
  for (const p of pts) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue
    xMin = Math.min(xMin, p[0])
    xMax = Math.max(xMax, p[0])
    yMin = Math.min(yMin, p[1])
    yMax = Math.max(yMax, p[1])
  }
  if (!Number.isFinite(xMin)) return { xMin: -5, xMax: 5, yMin: -5, yMax: 5 }
  return { xMin, xMax, yMin, yMax }
}

/** Stima le scale (px/Å) tipiche della vista a 800×700 e 1280×800 dalla finestra fisica. */
export function estimateWindowScales(bounds: Rect, fitPadding = 0): readonly [number, number] {
  const spanX = Math.max(1e-6, bounds.xMax - bounds.xMin)
  const spanY = Math.max(1e-6, bounds.yMax - bounds.yMin)
  const factor = 1 + 2 * fitPadding
  const sSmall = Math.min(420 / spanX, 275 / spanY) / factor
  const sLarge = Math.min(640 / spanX, 550 / spanY) / factor
  return [sSmall, Math.max(sSmall, sLarge)]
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

/**
 * Genera candidati lungo un vettore (preferenza: punto medio, spostato all'esterno della cella).
 * `outwardHint` è in coordinate fisiche (es. dal baricentro della cella verso il punto medio).
 */
export function vectorMidpointCandidates(
  from: Vec2,
  to: Vec2,
  outwardHint: Vec2,
  distancesPx: readonly number[] = [15, 21, 28, 35]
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

  const ts = [0.5, 0.64, 0.36, 0.74, 0.26, 0.57, 0.43]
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
  // ripiego sul lato interno solo se l'esterno è ostruito
  ;[0.5, 0.64, 0.36, 0.74, 0.26].forEach((t, tIdx) => {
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

/** Genera candidati radiali attorno a un punto `p`, preferendo la direzione fisica `preferredDir`. */
export function pointLabelCandidates(
  p: Vec2,
  preferredDir: Vec2,
  distancesPx: readonly number[] = [15, 20, 26, 32]
): LabelAnchorCandidate[] {
  const len = norm2(preferredDir)
  const sx = len > 1e-9 ? preferredDir[0] / len : 0.707
  const sy = len > 1e-9 ? -preferredDir[1] / len : -0.707
  const angles = [0, 36, -36, 72, -72, 108, -108, 144, -144, 180]
  const out: LabelAnchorCandidate[] = []
  distancesPx.forEach((d, dIdx) => {
    angles.forEach((deg, aIdx) => {
      const r = deg * DEG
      const c = Math.cos(r)
      const sn = Math.sin(r)
      const dx = sx * c - sy * sn
      const dy = sx * sn + sy * c
      out.push({
        at: p,
        offsetX: dx * d,
        offsetY: dy * d,
        penalty: aIdx * 0.65 + dIdx * 1.4
      })
    })
  })
  return out
}

/**
 * Posiziona un insieme di etichette in ordine di priorità evitando punti, atomi, maniglie,
 * aste di vettori e tutte le etichette già posizionate su tutte le scale fornite.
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
            score += 80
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

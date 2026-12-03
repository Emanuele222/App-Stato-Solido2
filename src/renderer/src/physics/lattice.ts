/**
 * Reticoli di Bravais, celle, reticolo reciproco, Wigner–Seitz e zone di Brillouin.
 *
 * Fonte unica: materiale/struttura-cristallina/dispensa.tex (le righe sono citate
 * funzione per funzione). TypeScript puro: niente React né DOM.
 * Unità: lunghezze in Å, vettori d'onda in Å⁻¹, angoli in radianti (in gradi
 * solo nei formatter delle sezioni).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * API PER GLI AUTORI DELLE SEZIONI
 * ─────────────────────────────────────────────────────────────────────────────
 * Tipi (immutabili, gli stessi in lattice.ts, structures.ts, diffraction.ts)
 *   Vec2 = readonly [x, y]          (lo stesso tipo di tightBinding2d.ts)
 *   Vec3 = readonly [x, y, z]       (strutturalmente uguale a KVector)
 *   Mat2, Mat3                      matrici per righe
 *   Lattice2D { a1, a2 }            Lattice3D { a1, a2, a3 }
 *   Polygon2 = readonly Vec2[]      poligono in senso antiorario
 *   ConvexPolyhedron { vertices, faces[{ vertices, normal, offset, g?, area }], volume }
 *
 * Vettori: add2 sub2 scale2 dot2 cross2 (componente z) norm2 rotate2 angleBetween2 det2
 *          add3 sub3 scale3 dot3 cross3 norm3 normalize3 angleBetween3 det3 inverse3
 *          transpose3 mulMat3Vec3
 *
 * Reticoli 2D
 *   lattice2D(a, ratio, φ)                 a₁ = a x̂, a₂ = ratio·a (cos φ, sin φ)
 *   lattice2DParams(l)                     → { a, ratio, phi }
 *   latticePoint2D / toFractional2D / fromFractional2D
 *   latticePoints2D(l, window)             punti in un rettangolo o in un cerchio
 *   reduceLattice2D(l)                     base ridotta di Gauss (vettori più corti)
 *   classifyLattice2D(l, tol)              obliquo | rettangolare | rettangolare centrato |
 *                                          quadrato | esagonale (r. 553–575; «rombico» = rett. centrato)
 *   transformBasis2D(l, M), isPrimitivePair(M)        det M = ±1 (r. 304–310)
 *   rotationOrdersOfLattice2D(l)           ordini n ∈ {1,2,3,4,6} che lasciano invariato il reticolo
 *   isCrystallographicRotationOrder(n)     2cos(2π/n) intero (r. 577–589)
 *
 * Reticoli 3D
 *   scLattice(a), bccLattice(a), fccLattice(a), hexagonalLattice(a, c)   eq. bcc/fcc/hex della dispensa
 *   BRAVAIS_LATTICES_3D (14), constrainCellParams, conventionalCell, centeringFractions,
 *   validAngleRange(system)                intervallo dell'angolo libero (trigonale: α ∈ (0°, 120°))
 *   cellAnglesValid(params)                vero se i tre angoli formano una cella (conventionalCell non lancia)
 *   bravaisLattice3D(system, centering, params)  → cella convenzionale, punti di centratura, primitivi
 *   primitiveAngles(l)                     angoli tra i vettori (BCC 109,47°, FCC 60°)
 *   latticePoint3D / toFractional3D / fromFractional3D / latticePointsInSphere3D
 *
 * Celle e conteggi
 *   cellArea2D(l) = Ω₂, cellVolume3D(l) = Ω₃, cellMultiplicity(V, Ω) = m
 *   polygonArea, polygonSignedArea, polygonCentroid, isConvexPolygon, translatePolygon,
 *   clipPolygonByHalfPlane, intersectConvexPolygons, subtractConvexPolygon
 *   Due modi di pesare i punti sul bordo:
 *   - «di cella», come nella tabella r. 443–457 (didascalia r. 296–299, E2 «8×⅛», r. 3289–3291): il peso è
 *     1/(numero di copie traslate della cella che contengono il punto). Per parallelogrammi e
 *     parallelepipedi: vertice ¼ (2D) o ⅛ (3D), lato ½, spigolo ¼, faccia ½, interno 1, qualunque
 *     siano gli angoli. Sono i pesi da mostrare per le celle (primitive e convenzionali):
 *       cellPolygon2D(cell, origin)              il parallelogramma origin + {x₁c₁ + x₂c₂}
 *       countPointsInCell2D(cell, points, origin?)   posizioni 'vertex' | 'edge' | 'interior'
 *       countPointsInCell3D(cell, points, origin?)   posizioni 'vertex' | 'edge' | 'face' | 'interior'
 *   - «d'angolo» (frazione di angolo o di angolo solido), per figure che non sono parallelogrammi
 *     o parallelepipedi: triangolo 3×⅙ = ½ (r. 498–499), prisma esagonale 12×⅙ (r. 902–906).
 *     Nei rettangoli e nei cubi coincide con quello «di cella»; nei parallelogrammi obliqui no
 *     (vertici φ/2π e (π−φ)/2π, con la stessa somma):
 *       countPointsInPolygon(poly, points)      vertice = angolo interno/2π, lato ½, interno 1
 *       countPointsInPolyhedron(poly, points)   vertice = angolo solido/4π, spigolo = diedro/2π, faccia ½
 *   parallelepiped(l, origin), hexagonalPrism(a, c), convexPolyhedronFromHalfSpaces(planes)
 *   translationCoverage(poly, translations, window?)   «prova a costruire la cella»: vuoti e
 *     sovrapposizioni tra le copie del poligono traslate dei vettori di `translations`. Con il
 *     reticolo dei punti una cella primitiva tassella; una cella convenzionale tassella con il suo
 *     sottoreticolo di traslazioni (2d×2d del «NaCl» 2D con (2d, 0), (0, 2d)).
 *
 * Reciproco
 *   reciprocalLattice2D/3D(l), dualityMatrix2D/3D(l) (= aᵢ·bⱼ/2π), reciprocalCellArea2D,
 *   reciprocalCellVolume3D(l) = (2π)³/Ω, gVector2D/3D(direct, indici), dSpacing2D/3D(direct, indici)
 *
 * Vicini: neighborShells2D(l, n), neighborShells3D(l, n)  (numero e distanza per guscio)
 *
 * Wigner–Seitz e zone
 *   wignerSeitz2D(l) → { polygon, edges[{g, from, to}], area };  wignerSeitz3D(l) → ConvexPolyhedron
 *   firstBrillouinZone2D/3D(direct)     = WS del reticolo reciproco
 *   braggLines2D(recip, maxDist), brillouinZoneIndex2D(recip, k), brillouinZones2D(recip, nMax),
 *   foldToFirstZone2D(recip, k), foldPolygonToFirstZone2D(recip, poly)
 *   fccBrillouinPoints(a), fccBrillouinPath(a)   Γ, X, L, W, K della prima zona del FCC
 *   Le funzioni delle zone prendono il reticolo RECIPROCO (recip), non il diretto.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { kPathFromVertices, type KPath } from './bandStructure'
import { EPM_PATH_VERTICES_DIMLESS } from './pseudopotential'
import type { Vec2 } from './tightBinding2d'

export type { Vec2 } from './tightBinding2d'

/** Vettore cartesiano 3D (Å o Å⁻¹). Strutturalmente identico a KVector. */
export type Vec3 = readonly [number, number, number]
/** Matrice 2×2 scritta per righe. */
export type Mat2 = readonly [Vec2, Vec2]
/** Matrice 3×3 scritta per righe. */
export type Mat3 = readonly [Vec3, Vec3, Vec3]

/** Reticolo di Bravais 2D: R = n₁a₁ + n₂a₂ (dispensa r. 267–271). */
export interface Lattice2D {
  readonly a1: Vec2
  readonly a2: Vec2
}

/** Reticolo di Bravais 3D: R = n₁a₁ + n₂a₂ + n₃a₃ (eq. `bravais`, r. 267). */
export interface Lattice3D {
  readonly a1: Vec3
  readonly a2: Vec3
  readonly a3: Vec3
}

/** Poligono convesso o no, vertici in senso antiorario. */
export type Polygon2 = readonly Vec2[]

const TWO_PI = 2 * Math.PI

// ═════════════════════════════════════════════════════════════════════════════
// Vettori e matrici
// ═════════════════════════════════════════════════════════════════════════════

export function add2(u: Vec2, v: Vec2): Vec2 {
  return [u[0] + v[0], u[1] + v[1]]
}
export function sub2(u: Vec2, v: Vec2): Vec2 {
  return [u[0] - v[0], u[1] - v[1]]
}
export function scale2(u: Vec2, s: number): Vec2 {
  return [u[0] * s, u[1] * s]
}
export function dot2(u: Vec2, v: Vec2): number {
  return u[0] * v[0] + u[1] * v[1]
}
/** Componente z di u × v (area orientata del parallelogramma). */
export function cross2(u: Vec2, v: Vec2): number {
  return u[0] * v[1] - u[1] * v[0]
}
export function norm2(u: Vec2): number {
  return Math.hypot(u[0], u[1])
}
/** Rotazione antioraria di `angle` radianti attorno all'origine. */
export function rotate2(u: Vec2, angle: number): Vec2 {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [c * u[0] - s * u[1], s * u[0] + c * u[1]]
}
/** Angolo tra due vettori in [0, π]. */
export function angleBetween2(u: Vec2, v: Vec2): number {
  return Math.atan2(Math.abs(cross2(u, v)), dot2(u, v))
}
export function det2(m: Mat2): number {
  return m[0][0] * m[1][1] - m[0][1] * m[1][0]
}

export function add3(u: Vec3, v: Vec3): Vec3 {
  return [u[0] + v[0], u[1] + v[1], u[2] + v[2]]
}
export function sub3(u: Vec3, v: Vec3): Vec3 {
  return [u[0] - v[0], u[1] - v[1], u[2] - v[2]]
}
export function scale3(u: Vec3, s: number): Vec3 {
  return [u[0] * s, u[1] * s, u[2] * s]
}
export function dot3(u: Vec3, v: Vec3): number {
  return u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
}
export function cross3(u: Vec3, v: Vec3): Vec3 {
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
}
export function norm3(u: Vec3): number {
  return Math.hypot(u[0], u[1], u[2])
}
/**
 * Versore di u; restituisce `fallback` se |u| ≈ 0.
 * Duplicata (non esportata là) da `normalize3` di phonon3d.ts:215.
 */
export function normalize3(u: Vec3, fallback: Vec3 = [1, 0, 0]): Vec3 {
  const n = norm3(u)
  if (n < 1e-12) return fallback
  return [u[0] / n, u[1] / n, u[2] / n]
}
/** Angolo tra due vettori in [0, π]. */
export function angleBetween3(u: Vec3, v: Vec3): number {
  return Math.atan2(norm3(cross3(u, v)), dot3(u, v))
}
/** Determinante di una matrice per righe: r₀·(r₁ × r₂). */
export function det3(m: Mat3): number {
  return dot3(m[0], cross3(m[1], m[2]))
}
export function transpose3(m: Mat3): Mat3 {
  return [
    [m[0][0], m[1][0], m[2][0]],
    [m[0][1], m[1][1], m[2][1]],
    [m[0][2], m[1][2], m[2][2]]
  ]
}
/** Prodotto matrice (per righe) × vettore colonna. */
export function mulMat3Vec3(m: Mat3, v: Vec3): Vec3 {
  return [dot3(m[0], v), dot3(m[1], v), dot3(m[2], v)]
}
/** Inversa 3×3 (aggiunta / determinante). Lancia RangeError se la matrice è singolare. */
export function inverse3(m: Mat3): Mat3 {
  const d = det3(m)
  const scale = Math.max(norm3(m[0]) * norm3(m[1]) * norm3(m[2]), 1e-300)
  if (Math.abs(d) < 1e-12 * scale) throw new RangeError('matrice singolare')
  // Le colonne dell'inversa sono (r₁×r₂, r₂×r₀, r₀×r₁)/det.
  const c0 = scale3(cross3(m[1], m[2]), 1 / d)
  const c1 = scale3(cross3(m[2], m[0]), 1 / d)
  const c2 = scale3(cross3(m[0], m[1]), 1 / d)
  return transpose3([c0, c1, c2])
}

// ═════════════════════════════════════════════════════════════════════════════
// Reticoli 2D
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Reticolo 2D da (|a₁|, |a₂|/|a₁|, φ): a₁ = a x̂, a₂ = ratio·a (cos φ, sin φ).
 * φ è l'angolo tra a₁ e a₂ della tabella dei reticoli 2D (r. 553–565).
 */
export function lattice2D(a: number, ratio: number, phi: number): Lattice2D {
  if (!(a > 0) || !(ratio > 0)) throw new RangeError(`parametri del reticolo non validi: ${a}, ${ratio}`)
  if (!(Math.abs(Math.sin(phi)) > 1e-9)) throw new RangeError(`φ non valido (vettori paralleli): ${phi}`)
  return { a1: [a, 0], a2: [ratio * a * Math.cos(phi), ratio * a * Math.sin(phi)] }
}

/** Parametri (|a₁|, |a₂|/|a₁|, φ) di un reticolo 2D; φ in (0, π). */
export function lattice2DParams(l: Lattice2D): { readonly a: number; readonly ratio: number; readonly phi: number } {
  const a = norm2(l.a1)
  return { a, ratio: norm2(l.a2) / a, phi: angleBetween2(l.a1, l.a2) }
}

export function latticePoint2D(l: Lattice2D, n1: number, n2: number): Vec2 {
  return [n1 * l.a1[0] + n2 * l.a2[0], n1 * l.a1[1] + n2 * l.a2[1]]
}

/** Coordinate frazionarie (x₁, x₂) di r nella base (a₁, a₂). */
export function toFractional2D(l: Lattice2D, r: Vec2): Vec2 {
  const d = cross2(l.a1, l.a2)
  return [cross2(r, l.a2) / d, cross2(l.a1, r) / d]
}

export function fromFractional2D(l: Lattice2D, f: Vec2): Vec2 {
  return latticePoint2D(l, f[0], f[1])
}

/** Finestra per l'elenco dei punti: rettangolo allineato agli assi o cerchio. */
export type Window2D =
  | { readonly kind: 'rect'; readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number }
  | { readonly kind: 'circle'; readonly radius: number; readonly center?: Vec2 }

export interface LatticePoint2D {
  readonly n1: number
  readonly n2: number
  readonly r: Vec2
}

/** Tutti i punti R = n₁a₁ + n₂a₂ (+ origin) dentro la finestra (bordo incluso). */
export function latticePoints2D(l: Lattice2D, window: Window2D, origin: Vec2 = [0, 0]): LatticePoint2D[] {
  const corners: Vec2[] =
    window.kind === 'rect'
      ? [
          [window.xMin, window.yMin],
          [window.xMax, window.yMin],
          [window.xMax, window.yMax],
          [window.xMin, window.yMax]
        ]
      : (() => {
          const c = window.center ?? [0, 0]
          const r = window.radius
          return [
            [c[0] - r, c[1] - r],
            [c[0] + r, c[1] - r],
            [c[0] + r, c[1] + r],
            [c[0] - r, c[1] + r]
          ] as Vec2[]
        })()
  let lo1 = Infinity
  let hi1 = -Infinity
  let lo2 = Infinity
  let hi2 = -Infinity
  for (const c of corners) {
    const f = toFractional2D(l, sub2(c, origin))
    lo1 = Math.min(lo1, f[0])
    hi1 = Math.max(hi1, f[0])
    lo2 = Math.min(lo2, f[1])
    hi2 = Math.max(hi2, f[1])
  }
  const out: LatticePoint2D[] = []
  const eps = 1e-9
  for (let n1 = Math.floor(lo1) - 1; n1 <= Math.ceil(hi1) + 1; n1++) {
    for (let n2 = Math.floor(lo2) - 1; n2 <= Math.ceil(hi2) + 1; n2++) {
      const r = add2(origin, latticePoint2D(l, n1, n2))
      let inside: boolean
      if (window.kind === 'rect') {
        const sx = Math.max(1, Math.abs(window.xMax - window.xMin)) * eps
        const sy = Math.max(1, Math.abs(window.yMax - window.yMin)) * eps
        inside =
          r[0] >= window.xMin - sx && r[0] <= window.xMax + sx && r[1] >= window.yMin - sy && r[1] <= window.yMax + sy
      } else {
        const c = window.center ?? [0, 0]
        inside = norm2(sub2(r, c)) <= window.radius * (1 + eps)
      }
      if (inside) out.push({ n1, n2, r })
    }
  }
  return out
}

/** Nuova base a′ᵢ = Σⱼ Mᵢⱼ aⱼ (r. 304–310). */
export function transformBasis2D(l: Lattice2D, m: Mat2): Lattice2D {
  return {
    a1: add2(scale2(l.a1, m[0][0]), scale2(l.a2, m[0][1])),
    a2: add2(scale2(l.a1, m[1][0]), scale2(l.a2, m[1][1]))
  }
}

/**
 * La coppia a′ᵢ = Σⱼ Mᵢⱼ aⱼ, con M intera, è primitiva se e solo se det M = ±1
 * (dispensa r. 304–310: coppia 2 det 1, coppia 4 det 2).
 */
export function isPrimitivePair(m: Mat2): boolean {
  const entries = [m[0][0], m[0][1], m[1][0], m[1][1]]
  if (!entries.every((x) => Number.isInteger(x))) return false
  return Math.abs(det2(m)) === 1
}

/** Come isPrimitivePair, per una terna 3D (det M = ±1). */
export function isPrimitiveTriple(m: Mat3): boolean {
  if (!m.every((row) => row.every((x) => Number.isInteger(x)))) return false
  return Math.abs(Math.round(det3(m))) === 1
}

/**
 * Riduzione di Gauss–Lagrange: base dello stesso reticolo con |a₁| ≤ |a₂| e
 * |a₁·a₂| ≤ |a₁|²/2, scelta con a₁·a₂ ≤ 0 (angolo ≥ 90°). Serve per classificare
 * il reticolo indipendentemente dai vettori scelti.
 */
export function reduceLattice2D(l: Lattice2D): Lattice2D {
  let u = l.a1
  let v = l.a2
  if (Math.abs(cross2(u, v)) < 1e-12 * norm2(u) * norm2(v)) throw new RangeError('vettori paralleli')
  for (let iter = 0; iter < 200; iter++) {
    if (dot2(u, u) > dot2(v, v)) {
      const t = u
      u = v
      v = t
    }
    const m = Math.round(dot2(u, v) / dot2(u, u))
    if (m === 0) break
    v = sub2(v, scale2(u, m))
  }
  if (dot2(u, u) > dot2(v, v)) {
    const t = u
    u = v
    v = t
  }
  if (dot2(u, v) > 0) v = scale2(v, -1)
  return { a1: u, a2: v }
}

export type Lattice2DKind = 'oblique' | 'rectangular' | 'centered-rectangular' | 'square' | 'hexagonal'

export interface Lattice2DClassification {
  readonly kind: Lattice2DKind
  /** Base ridotta (vettori più corti, angolo ≥ 90°). */
  readonly reduced: Lattice2D
  /** Cella convenzionale: rettangolo con 2 punti per il rettangolare centrato, altrimenti la ridotta. */
  readonly conventional: Lattice2D
  readonly pointsPerConventionalCell: 1 | 2
  /**
   * |a₁| = |a₂| nella coppia data: reticolo «rombico». Non è un sesto tipo: è il
   * rettangolare centrato, a meno che φ = 90° (quadrato) o 60°/120° (esagonale) (r. 567–575).
   */
  readonly rhombic: boolean
}

/**
 * Classifica un reticolo 2D nei cinque tipi della tabella r. 553–565, dopo la
 * riduzione della base (quindi indipendentemente dalla coppia scelta). `tol` è
 * relativa (lunghezze e coseni).
 */
export function classifyLattice2D(l: Lattice2D, tol = 1e-3): Lattice2DClassification {
  const r = reduceLattice2D(l)
  const l1 = norm2(r.a1)
  const l2 = norm2(r.a2)
  const cosPhi = dot2(r.a1, r.a2) / (l1 * l2)
  const equalLen = Math.abs(l1 - l2) <= tol * l1
  const right = Math.abs(cosPhi) <= tol
  const hexAngle = Math.abs(cosPhi + 0.5) <= tol
  const halfProjection = Math.abs(2 * Math.abs(dot2(r.a1, r.a2)) - l1 * l1) <= tol * l1 * l1
  const rhombic = Math.abs(norm2(l.a1) - norm2(l.a2)) <= tol * norm2(l.a1)
  let kind: Lattice2DKind
  let conventional: Lattice2D = r
  let points: 1 | 2 = 1
  if (equalLen && right) kind = 'square'
  else if (equalLen && hexAngle) kind = 'hexagonal'
  else if (right) kind = 'rectangular'
  else if (equalLen) {
    kind = 'centered-rectangular'
    conventional = { a1: add2(r.a1, r.a2), a2: sub2(r.a1, r.a2) }
    points = 2
  } else if (halfProjection) {
    kind = 'centered-rectangular'
    conventional = { a1: r.a1, a2: add2(r.a1, scale2(r.a2, 2)) }
    points = 2
  } else kind = 'oblique'
  if (points === 2 && cross2(conventional.a1, conventional.a2) < 0) {
    conventional = { a1: conventional.a1, a2: scale2(conventional.a2, -1) }
  }
  return { kind, reduced: r, conventional, pointsPerConventionalCell: points, rhombic }
}

/** Ordini di rotazione cristallografici permessi (r. 577–589). */
export const ALLOWED_ROTATION_ORDERS: readonly number[] = [1, 2, 3, 4, 6]

/**
 * Restrizione cristallografica (r. 577–589): una rotazione di 2π/n può lasciare
 * invariato un reticolo solo se 2cos(2π/n) è intero, cioè n ∈ {1, 2, 3, 4, 6}.
 */
export function isCrystallographicRotationOrder(n: number): boolean {
  if (!Number.isInteger(n) || n < 1) return false
  const t = 2 * Math.cos(TWO_PI / n)
  return Math.abs(t - Math.round(t)) < 1e-9
}

/**
 * Ordini n (tra 1, 2, 3, 4, 6) tali che la rotazione di 2π/n attorno a un punto
 * reticolare porta il reticolo in sé: quadrato [1,2,4], esagonale [1,2,3,6], gli
 * altri [1,2]. `tol` relativa sulle coordinate frazionarie.
 */
export function rotationOrdersOfLattice2D(l: Lattice2D, tol = 1e-6): number[] {
  const isLatticeVector = (v: Vec2): boolean => {
    const f = toFractional2D(l, v)
    return Math.abs(f[0] - Math.round(f[0])) <= tol && Math.abs(f[1] - Math.round(f[1])) <= tol
  }
  return ALLOWED_ROTATION_ORDERS.filter((n) => {
    const ang = TWO_PI / n
    return isLatticeVector(rotate2(l.a1, ang)) && isLatticeVector(rotate2(l.a2, ang))
  })
}

// ═════════════════════════════════════════════════════════════════════════════
// Reticoli 3D
// ═════════════════════════════════════════════════════════════════════════════

/** Cubico semplice: a₁ = a x̂, a₂ = a ŷ, a₃ = a ẑ (r. 759–760). */
export function scLattice(a: number): Lattice3D {
  return { a1: [a, 0, 0], a2: [0, a, 0], a3: [0, 0, a] }
}

/** BCC come nell'eq. `bcc` (r. 769): a₁ = a/2(1,1,−1), a₂ = a/2(−1,1,1), a₃ = a/2(1,−1,1). */
export function bccLattice(a: number): Lattice3D {
  const h = a / 2
  return { a1: [h, h, -h], a2: [-h, h, h], a3: [h, -h, h] }
}

/** FCC come nell'eq. `fcc` (r. 783): a₁ = a/2(1,1,0), a₂ = a/2(0,1,1), a₃ = a/2(1,0,1). */
export function fccLattice(a: number): Lattice3D {
  const h = a / 2
  return { a1: [h, h, 0], a2: [0, h, h], a3: [h, 0, h] }
}

/**
 * Esagonale semplice come nell'eq. `hex` (r. 889): a₁ = a x̂, a₂ = a(−½ x̂ + (√3/2) ŷ),
 * a₃ = c ẑ, con a₁ e a₂ a 120° (non 60°, come invece in Ashcroft–Mermin, r. 909–910).
 */
export function hexagonalLattice(a: number, c: number): Lattice3D {
  return { a1: [a, 0, 0], a2: [-a / 2, (a * Math.sqrt(3)) / 2, 0], a3: [0, 0, c] }
}

export function latticePoint3D(l: Lattice3D, n1: number, n2: number, n3: number): Vec3 {
  return [
    n1 * l.a1[0] + n2 * l.a2[0] + n3 * l.a3[0],
    n1 * l.a1[1] + n2 * l.a2[1] + n3 * l.a3[1],
    n1 * l.a1[2] + n2 * l.a2[2] + n3 * l.a3[2]
  ]
}

export function fromFractional3D(l: Lattice3D, f: Vec3): Vec3 {
  return latticePoint3D(l, f[0], f[1], f[2])
}

/** Coordinate frazionarie di r nella base (a₁, a₂, a₃): xᵢ = bᵢ·r/2π. */
export function toFractional3D(l: Lattice3D, r: Vec3): Vec3 {
  const b = reciprocalLattice3D(l)
  return [dot3(b.a1, r) / TWO_PI, dot3(b.a2, r) / TWO_PI, dot3(b.a3, r) / TWO_PI]
}

export interface LatticePoint3D {
  readonly n: Vec3
  readonly r: Vec3
}

/** Punti R (+ center escluso: R è relativo all'origine) con |R − center| ≤ radius. */
export function latticePointsInSphere3D(l: Lattice3D, radius: number, center: Vec3 = [0, 0, 0]): LatticePoint3D[] {
  const b = reciprocalLattice3D(l)
  const bs = [b.a1, b.a2, b.a3]
  const fc = toFractional3D(l, center)
  const lo: number[] = []
  const hi: number[] = []
  for (let i = 0; i < 3; i++) {
    const span = (radius * norm3(bs[i])) / TWO_PI
    lo.push(Math.floor(fc[i] - span))
    hi.push(Math.ceil(fc[i] + span))
  }
  const out: LatticePoint3D[] = []
  const r2max = radius * radius * (1 + 1e-9) + 1e-18
  for (let n1 = lo[0]; n1 <= hi[0]; n1++) {
    for (let n2 = lo[1]; n2 <= hi[1]; n2++) {
      for (let n3 = lo[2]; n3 <= hi[2]; n3++) {
        const r = latticePoint3D(l, n1, n2, n3)
        const d = sub3(r, center)
        if (dot3(d, d) <= r2max) out.push({ n: [n1, n2, n3], r })
      }
    }
  }
  return out
}

/** Angoli tra i vettori primitivi: α = ∠(a₂,a₃), β = ∠(a₃,a₁), γ = ∠(a₁,a₂) (r. 514–517). */
export function primitiveAngles(l: Lattice3D): { readonly alpha: number; readonly beta: number; readonly gamma: number } {
  return { alpha: angleBetween3(l.a2, l.a3), beta: angleBetween3(l.a3, l.a1), gamma: angleBetween3(l.a1, l.a2) }
}

export type CrystalSystem =
  | 'cubic'
  | 'tetragonal'
  | 'orthorhombic'
  | 'hexagonal'
  | 'trigonal'
  | 'monoclinic'
  | 'triclinic'

/** Centrature (figura `centrature`, r. 600–607): P vertici, I corpo, F tutte le facce, C una coppia di facce; R romboedrico. */
export type Centering = 'P' | 'I' | 'F' | 'C' | 'R'

/** Parametri della cella convenzionale (r. 513–523): lunghezze in Å, angoli in radianti. */
export interface CellParams {
  readonly a: number
  readonly b: number
  readonly c: number
  readonly alpha: number
  readonly beta: number
  readonly gamma: number
}

export interface BravaisLatticeType {
  /** Es. 'cubic-F'. */
  readonly id: string
  readonly system: CrystalSystem
  readonly centering: Centering
}

/** I 14 reticoli di Bravais nell'ordine della tabella r. 609–629. */
export const BRAVAIS_LATTICES_3D: readonly BravaisLatticeType[] = (
  [
    ['cubic', 'P'],
    ['cubic', 'I'],
    ['cubic', 'F'],
    ['tetragonal', 'P'],
    ['tetragonal', 'I'],
    ['orthorhombic', 'P'],
    ['orthorhombic', 'I'],
    ['orthorhombic', 'F'],
    ['orthorhombic', 'C'],
    ['hexagonal', 'P'],
    ['trigonal', 'R'],
    ['monoclinic', 'P'],
    ['monoclinic', 'C'],
    ['triclinic', 'P']
  ] as const
).map(([system, centering]) => ({ id: `${system}-${centering}`, system, centering }))

const RIGHT = Math.PI / 2

/**
 * Impone ai parametri i vincoli del sistema (tabella r. 609–629): per esempio il
 * cubico usa solo `a`, l'esagonale fissa γ = 120°, il trigonale usa a e α.
 * Per il monoclino α = γ = 90° e β libero (r. 630: «β ≠ 120°» è un refuso).
 */
export function constrainCellParams(system: CrystalSystem, p: CellParams): CellParams {
  switch (system) {
    case 'cubic':
      return { a: p.a, b: p.a, c: p.a, alpha: RIGHT, beta: RIGHT, gamma: RIGHT }
    case 'tetragonal':
      return { a: p.a, b: p.a, c: p.c, alpha: RIGHT, beta: RIGHT, gamma: RIGHT }
    case 'orthorhombic':
      return { a: p.a, b: p.b, c: p.c, alpha: RIGHT, beta: RIGHT, gamma: RIGHT }
    case 'hexagonal':
      return { a: p.a, b: p.a, c: p.c, alpha: RIGHT, beta: RIGHT, gamma: (2 * Math.PI) / 3 }
    case 'trigonal':
      return { a: p.a, b: p.a, c: p.a, alpha: p.alpha, beta: p.alpha, gamma: p.alpha }
    case 'monoclinic':
      return { a: p.a, b: p.b, c: p.c, alpha: RIGHT, beta: p.beta, gamma: RIGHT }
    case 'triclinic':
      return p
  }
}

/**
 * Cella convenzionale (a, b, c) dai sei parametri, con a ∥ x̂ e b nel piano xy
 * (orientazione usuale). Per l'esagonale (γ = 120°) coincide con l'eq. `hex`.
 */
export function conventionalCell(p: CellParams): Lattice3D {
  const { a, b, c, alpha, beta, gamma } = p
  if (!(a > 0 && b > 0 && c > 0)) throw new RangeError('lunghezze della cella non valide')
  const cg = Math.cos(gamma)
  const sg = Math.sin(gamma)
  const cx = Math.cos(beta)
  const cy = (Math.cos(alpha) - Math.cos(beta) * cg) / sg
  const cz2 = 1 - cx * cx - cy * cy
  if (!(cz2 > 1e-12)) throw new RangeError('angoli della cella incompatibili')
  return {
    a1: [a, 0, 0],
    a2: [b * cg, b * sg, 0],
    a3: [c * cx, c * cy, c * Math.sqrt(cz2)]
  }
}

/**
 * Vero se i tre angoli formano davvero una cella, cioè se conventionalCell non
 * lancia: serve a limitare gli slider del triclino.
 */
export function cellAnglesValid(p: CellParams): boolean {
  const cg = Math.cos(p.gamma)
  const sg = Math.sin(p.gamma)
  if (!(Math.abs(sg) > 1e-12)) return false
  const cx = Math.cos(p.beta)
  const cy = (Math.cos(p.alpha) - Math.cos(p.beta) * cg) / sg
  return 1 - cx * cx - cy * cy > 1e-12
}

/**
 * Intervallo aperto (min, max), in radianti, dell'angolo libero di un sistema:
 * trigonale α ∈ (0°, 120°) (tabella r. 622: «< 120°»; con α ≥ 120° i tre vettori
 * diventano complanari e conventionalCell lancia RangeError), monoclino β ∈ (0°, 180°).
 * null per i sistemi con angoli fissi; per il triclino i tre angoli sono legati tra
 * loro e va usato cellAnglesValid.
 */
export function validAngleRange(system: CrystalSystem): { readonly angle: 'alpha' | 'beta'; readonly min: number; readonly max: number } | null {
  if (system === 'trigonal') return { angle: 'alpha', min: 0, max: (2 * Math.PI) / 3 }
  if (system === 'monoclinic') return { angle: 'beta', min: 0, max: Math.PI }
  return null
}

/**
 * Coordinate frazionarie dei punti reticolari nella cella convenzionale (r. 600–607):
 * P 000; I 000, ½½½; F 000, ½½0, ½0½, 0½½; C 000, ½½0; R (cella romboedrica) 000.
 */
export function centeringFractions(centering: Centering): readonly Vec3[] {
  switch (centering) {
    case 'P':
    case 'R':
      return [[0, 0, 0]]
    case 'I':
      return [
        [0, 0, 0],
        [0.5, 0.5, 0.5]
      ]
    case 'F':
      return [
        [0, 0, 0],
        [0.5, 0.5, 0],
        [0.5, 0, 0.5],
        [0, 0.5, 0.5]
      ]
    case 'C':
      return [
        [0, 0, 0],
        [0.5, 0.5, 0]
      ]
  }
}

export interface BravaisLattice3D {
  readonly type: BravaisLatticeType
  readonly params: CellParams
  /** Cella convenzionale (a, b, c). */
  readonly conventional: Lattice3D
  /** Punti di centratura in coordinate frazionarie della cella convenzionale. */
  readonly centeringPoints: readonly Vec3[]
  /** Vettori primitivi (per I e F gli stessi schemi delle eq. `bcc` e `fcc`). */
  readonly primitive: Lattice3D
  readonly pointsPerConventionalCell: number
}

/**
 * Uno dei 14 reticoli di Bravais (tabella r. 609–629) dai parametri della cella;
 * i parametri sono prima vincolati con constrainCellParams. Lancia RangeError per
 * una combinazione sistema–centratura che non è tra le 14.
 */
export function bravaisLattice3D(system: CrystalSystem, centering: Centering, params: CellParams): BravaisLattice3D {
  const type = BRAVAIS_LATTICES_3D.find((t) => t.system === system && t.centering === centering)
  if (!type) throw new RangeError(`${system} ${centering} non è uno dei 14 reticoli di Bravais`)
  const p = constrainCellParams(system, params)
  const conv = conventionalCell(p)
  const A = conv.a1
  const B = conv.a2
  const C = conv.a3
  const half = (u: Vec3, v: Vec3, w: Vec3, s: Vec3): Vec3 =>
    scale3(add3(add3(scale3(u, s[0]), scale3(v, s[1])), scale3(w, s[2])), 0.5)
  let primitive: Lattice3D
  switch (centering) {
    case 'P':
    case 'R':
      primitive = conv
      break
    case 'I':
      // stesso schema dell'eq. bcc: ½(A+B−C), ½(−A+B+C), ½(A−B+C)
      primitive = { a1: half(A, B, C, [1, 1, -1]), a2: half(A, B, C, [-1, 1, 1]), a3: half(A, B, C, [1, -1, 1]) }
      break
    case 'F':
      // stesso schema dell'eq. fcc: ½(A+B), ½(B+C), ½(A+C)
      primitive = { a1: half(A, B, C, [1, 1, 0]), a2: half(A, B, C, [0, 1, 1]), a3: half(A, B, C, [1, 0, 1]) }
      break
    case 'C':
      primitive = { a1: half(A, B, C, [1, -1, 0]), a2: half(A, B, C, [1, 1, 0]), a3: C }
      break
  }
  const pts = centeringFractions(centering)
  return { type, params: p, conventional: conv, centeringPoints: pts, primitive, pointsPerConventionalCell: pts.length }
}

// ═════════════════════════════════════════════════════════════════════════════
// Celle, poligoni e conteggi
// ═════════════════════════════════════════════════════════════════════════════

/** Ω₂ = |a₁ × a₂| (eq. `volume`, r. 364). */
export function cellArea2D(l: Lattice2D): number {
  return Math.abs(cross2(l.a1, l.a2))
}

/** Ω₃ = |a₁·(a₂ × a₃)| (eq. `volume`, r. 364). */
export function cellVolume3D(l: Lattice3D): number {
  return Math.abs(dot3(l.a1, cross3(l.a2, l.a3)))
}

/** m = V/Ω: punti reticolari nella cella convenzionale (r. 381–390). */
export function cellMultiplicity(conventionalVolume: number, primitiveVolume: number): number {
  if (!(primitiveVolume > 0)) throw new RangeError('volume primitivo non valido')
  return conventionalVolume / primitiveVolume
}

export function polygonSignedArea(p: Polygon2): number {
  let s = 0
  for (let i = 0; i < p.length; i++) {
    const j = (i + 1) % p.length
    s += p[i][0] * p[j][1] - p[j][0] * p[i][1]
  }
  return s / 2
}

export function polygonArea(p: Polygon2): number {
  return Math.abs(polygonSignedArea(p))
}

/** Baricentro dell'area (media dei vertici se l'area è nulla). */
export function polygonCentroid(p: Polygon2): Vec2 {
  const a = polygonSignedArea(p)
  if (Math.abs(a) < 1e-300 || p.length < 3) {
    let x = 0
    let y = 0
    for (const v of p) {
      x += v[0]
      y += v[1]
    }
    return [x / Math.max(p.length, 1), y / Math.max(p.length, 1)]
  }
  let cx = 0
  let cy = 0
  for (let i = 0; i < p.length; i++) {
    const j = (i + 1) % p.length
    const w = p[i][0] * p[j][1] - p[j][0] * p[i][1]
    cx += (p[i][0] + p[j][0]) * w
    cy += (p[i][1] + p[j][1]) * w
  }
  return [cx / (6 * a), cy / (6 * a)]
}

/** Restituisce il poligono in senso antiorario. */
export function ensureCounterClockwise(p: Polygon2): Polygon2 {
  return polygonSignedArea(p) < 0 ? [...p].reverse() : p
}

export function translatePolygon(p: Polygon2, t: Vec2): Polygon2 {
  return p.map((v) => add2(v, t))
}

function polygonScale(p: Polygon2): number {
  let s = 0
  for (const v of p) s = Math.max(s, Math.abs(v[0]), Math.abs(v[1]))
  return Math.max(s, 1e-12)
}

/** Vero se il poligono è convesso (vertici allineati ammessi). */
export function isConvexPolygon(p: Polygon2): boolean {
  if (p.length < 3) return false
  const tol = 1e-12 * polygonScale(p) ** 2
  let sign = 0
  for (let i = 0; i < p.length; i++) {
    const a = p[i]
    const b = p[(i + 1) % p.length]
    const c = p[(i + 2) % p.length]
    const z = cross2(sub2(b, a), sub2(c, b))
    if (Math.abs(z) <= tol) continue
    const s = Math.sign(z)
    if (sign === 0) sign = s
    else if (s !== sign) return false
  }
  return sign !== 0
}

/** Parte del poligono con n·x ≤ c (Sutherland–Hodgman). */
export function clipPolygonByHalfPlane(p: Polygon2, n: Vec2, c: number): Polygon2 {
  const out: Vec2[] = []
  const tol = 1e-12 * Math.max(Math.abs(c), polygonScale(p) * norm2(n))
  for (let i = 0; i < p.length; i++) {
    const s = p[i]
    const e = p[(i + 1) % p.length]
    const ds = dot2(n, s) - c
    const de = dot2(n, e) - c
    const sIn = ds <= tol
    const eIn = de <= tol
    if (sIn) out.push(s)
    if (sIn !== eIn) {
      const t = ds / (ds - de)
      out.push([s[0] + t * (e[0] - s[0]), s[1] + t * (e[1] - s[1])])
    }
  }
  return dedupePolygon(out)
}

function dedupePolygon(p: Vec2[]): Vec2[] {
  if (p.length === 0) return p
  const tol = 1e-10 * polygonScale(p)
  const out: Vec2[] = []
  for (const v of p) {
    const last = out[out.length - 1]
    if (!last || Math.abs(last[0] - v[0]) > tol || Math.abs(last[1] - v[1]) > tol) out.push(v)
  }
  while (out.length > 1) {
    const f = out[0]
    const l = out[out.length - 1]
    if (Math.abs(f[0] - l[0]) <= tol && Math.abs(f[1] - l[1]) <= tol) out.pop()
    else break
  }
  return out
}

interface HalfPlane {
  readonly n: Vec2
  readonly c: number
}

/** Semipiani n·x ≤ c dei lati di un poligono convesso antiorario (n uscente, unitario). */
function polygonHalfPlanes(p: Polygon2): HalfPlane[] {
  const ccw = ensureCounterClockwise(p)
  const out: HalfPlane[] = []
  for (let i = 0; i < ccw.length; i++) {
    const a = ccw[i]
    const b = ccw[(i + 1) % ccw.length]
    const d = sub2(b, a)
    const len = norm2(d)
    if (len < 1e-14) continue
    const n: Vec2 = [d[1] / len, -d[0] / len]
    out.push({ n, c: dot2(n, a) })
  }
  return out
}

/** Intersezione di due poligoni convessi (può essere vuota: []). */
export function intersectConvexPolygons(p: Polygon2, q: Polygon2): Polygon2 {
  let r: Polygon2 = ensureCounterClockwise(p)
  for (const h of polygonHalfPlanes(q)) {
    r = clipPolygonByHalfPlane(r, h.n, h.c)
    if (r.length < 3) return []
  }
  return r
}

/**
 * Differenza A \ C con A e C convessi, come lista di pezzi convessi disgiunti.
 */
export function subtractConvexPolygon(a: Polygon2, c: Polygon2): Polygon2[] {
  const out: Polygon2[] = []
  let rem: Polygon2 = ensureCounterClockwise(a)
  const eps = 1e-12 * polygonArea(a)
  for (const h of polygonHalfPlanes(c)) {
    const outside = clipPolygonByHalfPlane(rem, scale2(h.n, -1), -h.c)
    if (outside.length >= 3 && polygonArea(outside) > eps) out.push(outside)
    rem = clipPolygonByHalfPlane(rem, h.n, h.c)
    if (rem.length < 3) break
  }
  return out
}

export type PointPosition2D = 'interior' | 'edge' | 'vertex'

export interface CountedPoint<V, P> {
  readonly point: V
  /** Frazione del punto che appartiene alla figura. */
  readonly weight: number
  readonly position: P
}

export interface PointCount<V, P extends string> {
  /** Somma dei pesi: il numero di punti «contati». */
  readonly total: number
  /** Solo i punti con peso > 0, cioè quelli «disegnati». */
  readonly points: readonly CountedPoint<V, P>[]
  /** Per posizione: quanti punti e con che peso totale (es. vertici: 4 punti, peso 1). */
  readonly byPosition: Readonly<Record<P, { readonly count: number; readonly weight: number }>>
}

/**
 * Conta i punti in un poligono convesso con il peso geometrico, cioè la frazione
 * di un piccolo cerchio attorno al punto che cade nel poligono: 1 all'interno,
 * ½ su un lato, (angolo interno)/2π su un vertice (r. 447–462). Così il triangolo
 * equilatero vale 3×⅙ = ½ (r. 496–511) e un rettangolo 4×¼; in un parallelogramma
 * obliquo i quattro vertici pesano φ/2π e (π−φ)/2π, con somma sempre 1 come nel
 * conteggio «4×¼» della dispensa.
 */
export function countPointsInPolygon(
  polygon: Polygon2,
  points: readonly Vec2[],
  tol = 1e-7
): PointCount<Vec2, PointPosition2D> {
  if (!isConvexPolygon(polygon)) throw new RangeError('il conteggio richiede un poligono convesso')
  const hp = polygonHalfPlanes(polygon)
  const eps = tol * polygonScale(polygon)
  const counted: CountedPoint<Vec2, PointPosition2D>[] = []
  const by = { interior: { count: 0, weight: 0 }, edge: { count: 0, weight: 0 }, vertex: { count: 0, weight: 0 } }
  let total = 0
  for (const pt of points) {
    let outside = false
    const active: Vec2[] = []
    for (const h of hp) {
      const d = dot2(h.n, pt) - h.c
      if (d > eps) {
        outside = true
        break
      }
      if (d >= -eps) active.push(h.n)
    }
    if (outside) continue
    let weight: number
    let position: PointPosition2D
    if (active.length === 0) {
      weight = 1
      position = 'interior'
    } else if (active.length === 1) {
      weight = 0.5
      position = 'edge'
    } else {
      // vertice: angolo interno = π − angolo tra le normali uscenti
      const ang = angleBetween2(active[0], active[1])
      weight = (Math.PI - ang) / TWO_PI
      position = ang < 1e-9 ? 'edge' : 'vertex'
    }
    if (weight <= 1e-12) continue
    counted.push({ point: pt, weight, position })
    by[position].count++
    by[position].weight += weight
    total += weight
  }
  return { total, points: counted, byPosition: by }
}

// ── Poliedri convessi ────────────────────────────────────────────────────────

export interface HalfSpace3 {
  /** Normale uscente (non serve unitaria). */
  readonly normal: Vec3
  /** Semispazio normal·x ≤ offset. */
  readonly offset: number
  /** Vettore del reticolo che ha generato il piano (Wigner–Seitz), se c'è. */
  readonly g?: Vec3
}

export interface PolyhedronFace {
  /** Indici dei vertici, in senso antiorario visti da fuori. */
  readonly vertices: readonly number[]
  /** Normale uscente unitaria. */
  readonly normal: Vec3
  /** normal·x = offset sul piano della faccia. */
  readonly offset: number
  /** Vettore del reticolo che genera la faccia (Wigner–Seitz e zona di Brillouin). */
  readonly g?: Vec3
  readonly area: number
}

export interface ConvexPolyhedron {
  readonly vertices: readonly Vec3[]
  readonly faces: readonly PolyhedronFace[]
  readonly volume: number
}

/** Poliedro convesso intersezione di semispazi (deve essere limitato). */
export function convexPolyhedronFromHalfSpaces(planes: readonly HalfSpace3[]): ConvexPolyhedron {
  const pl: { n: Vec3; d: number; g?: Vec3 }[] = []
  for (const p of planes) {
    const len = norm3(p.normal)
    if (len < 1e-14) continue
    const n = scale3(p.normal, 1 / len)
    const d = p.offset / len
    if (pl.some((q) => norm3(sub3(q.n, n)) < 1e-9 && Math.abs(q.d - d) < 1e-9 * Math.max(1, Math.abs(d)))) continue
    pl.push(p.g ? { n, d, g: p.g } : { n, d })
  }
  const scale = Math.max(1e-12, ...pl.map((q) => Math.abs(q.d)))
  const tol = 1e-9 * scale
  const verts: Vec3[] = []
  for (let i = 0; i < pl.length; i++) {
    for (let j = i + 1; j < pl.length; j++) {
      for (let k = j + 1; k < pl.length; k++) {
        const m: Mat3 = [pl[i].n, pl[j].n, pl[k].n]
        if (Math.abs(det3(m)) < 1e-10) continue
        const x = mulMat3Vec3(inverse3(m), [pl[i].d, pl[j].d, pl[k].d])
        if (!pl.every((q) => dot3(q.n, x) <= q.d + tol)) continue
        if (verts.some((v) => norm3(sub3(v, x)) < 1e-7 * scale)) continue
        verts.push(x)
      }
    }
  }
  if (verts.length < 4) throw new RangeError('semispazi che non racchiudono un poliedro')
  let interior: Vec3 = [0, 0, 0]
  for (const v of verts) interior = add3(interior, v)
  interior = scale3(interior, 1 / verts.length)
  const faces: PolyhedronFace[] = []
  let volume = 0
  for (const q of pl) {
    const idx = verts.map((v, i) => (Math.abs(dot3(q.n, v) - q.d) <= 1e-7 * scale ? i : -1)).filter((i) => i >= 0)
    if (idx.length < 3) continue
    let c: Vec3 = [0, 0, 0]
    for (const i of idx) c = add3(c, verts[i])
    c = scale3(c, 1 / idx.length)
    const u = normalize3(sub3(verts[idx[0]], c))
    const w = cross3(q.n, u)
    const ordered = [...idx].sort((i1, i2) => {
      const d1 = sub3(verts[i1], c)
      const d2 = sub3(verts[i2], c)
      return Math.atan2(dot3(d1, w), dot3(d1, u)) - Math.atan2(dot3(d2, w), dot3(d2, u))
    })
    let areaVec: Vec3 = [0, 0, 0]
    for (let t = 0; t < ordered.length; t++) {
      areaVec = add3(areaVec, cross3(verts[ordered[t]], verts[ordered[(t + 1) % ordered.length]]))
    }
    const area = Math.abs(dot3(areaVec, q.n)) / 2
    volume += (area * (q.d - dot3(q.n, interior))) / 3
    faces.push(q.g ? { vertices: ordered, normal: q.n, offset: q.d, g: q.g, area } : { vertices: ordered, normal: q.n, offset: q.d, area })
  }
  return { vertices: verts, faces, volume }
}

/** Parallelepipedo origin + {x₁a₁ + x₂a₂ + x₃a₃, xᵢ ∈ [0, 1]}. */
export function parallelepiped(l: Lattice3D, origin: Vec3 = [0, 0, 0]): ConvexPolyhedron {
  const b = reciprocalLattice3D(l)
  const planes: HalfSpace3[] = []
  for (const bi of [b.a1, b.a2, b.a3]) {
    const o = dot3(bi, origin)
    planes.push({ normal: bi, offset: o + TWO_PI })
    planes.push({ normal: scale3(bi, -1), offset: -o })
  }
  return convexPolyhedronFromHalfSpaces(planes)
}

/**
 * Prisma esagonale di lato a e altezza c (0 ≤ z ≤ c), centrato sull'asse z, con i
 * vertici sui punti reticolari dell'eq. `hex` (angoli 0°, 60°, …): contiene
 * 12×⅙ + 2×½ = 3 punti (r. 902–907).
 */
export function hexagonalPrism(a: number, c: number, center: Vec2 = [0, 0]): ConvexPolyhedron {
  const planes: HalfSpace3[] = [
    { normal: [0, 0, 1], offset: c },
    { normal: [0, 0, -1], offset: 0 }
  ]
  const apothem = (a * Math.sqrt(3)) / 2
  for (let k = 0; k < 6; k++) {
    const ang = Math.PI / 6 + (k * Math.PI) / 3
    const n: Vec3 = [Math.cos(ang), Math.sin(ang), 0]
    planes.push({ normal: n, offset: apothem + n[0] * center[0] + n[1] * center[1] })
  }
  return convexPolyhedronFromHalfSpaces(planes)
}

/** Angolo solido del cono {x : nᵢ·x ≤ 0} (normali uscenti unitarie). */
function coneSolidAngle(normals: readonly Vec3[]): number {
  const rays: Vec3[] = []
  for (let i = 0; i < normals.length; i++) {
    for (let j = i + 1; j < normals.length; j++) {
      const d = cross3(normals[i], normals[j])
      if (norm3(d) < 1e-9) continue
      for (const s of [normalize3(d), scale3(normalize3(d), -1)]) {
        if (!normals.every((n) => dot3(n, s) <= 1e-9)) continue
        if (rays.some((r) => norm3(sub3(r, s)) < 1e-7)) continue
        rays.push(s)
      }
    }
  }
  if (rays.length < 3) return 0
  let axis: Vec3 = [0, 0, 0]
  for (const n of normals) axis = sub3(axis, n)
  axis = normalize3(axis)
  const u = normalize3(sub3(rays[0], scale3(axis, dot3(rays[0], axis))))
  const w = cross3(axis, u)
  const sorted = [...rays].sort((r1, r2) => Math.atan2(dot3(r1, w), dot3(r1, u)) - Math.atan2(dot3(r2, w), dot3(r2, u)))
  let omega = 0
  for (let t = 1; t + 1 < sorted.length; t++) {
    const r0 = sorted[0]
    const r1 = sorted[t]
    const r2 = sorted[t + 1]
    const num = Math.abs(dot3(r0, cross3(r1, r2)))
    const den = 1 + dot3(r0, r1) + dot3(r1, r2) + dot3(r2, r0)
    omega += 2 * Math.atan2(num, den)
  }
  return omega
}

export type PointPosition3D = 'interior' | 'face' | 'edge' | 'vertex'

/**
 * Conta i punti in un poliedro convesso con il peso geometrico: 1 all'interno, ½
 * su una faccia, (angolo diedro)/2π su uno spigolo, (angolo solido)/4π su un
 * vertice. Nel cubo: vertice ⅛, spigolo ¼, faccia ½ (r. 447–462); nel prisma
 * esagonale il vertice vale ⅙ (r. 902–907).
 */
export function countPointsInPolyhedron(
  poly: ConvexPolyhedron,
  points: readonly Vec3[],
  tol = 1e-7
): PointCount<Vec3, PointPosition3D> {
  const scale = Math.max(1e-12, ...poly.faces.map((f) => Math.abs(f.offset)), ...poly.vertices.map((v) => norm3(v)))
  const eps = tol * scale
  const counted: CountedPoint<Vec3, PointPosition3D>[] = []
  const by = {
    interior: { count: 0, weight: 0 },
    face: { count: 0, weight: 0 },
    edge: { count: 0, weight: 0 },
    vertex: { count: 0, weight: 0 }
  }
  let total = 0
  for (const pt of points) {
    let outside = false
    const active: Vec3[] = []
    for (const f of poly.faces) {
      const d = dot3(f.normal, pt) - f.offset
      if (d > eps) {
        outside = true
        break
      }
      if (d >= -eps) active.push(f.normal)
    }
    if (outside) continue
    let weight: number
    let position: PointPosition3D
    if (active.length === 0) {
      weight = 1
      position = 'interior'
    } else if (active.length === 1) {
      weight = 0.5
      position = 'face'
    } else if (active.length === 2) {
      weight = (Math.PI - angleBetween3(active[0], active[1])) / TWO_PI
      position = 'edge'
    } else {
      weight = coneSolidAngle(active) / (4 * Math.PI)
      position = 'vertex'
    }
    if (weight <= 1e-12) continue
    counted.push({ point: pt, weight, position })
    by[position].count++
    by[position].weight += weight
    total += weight
  }
  return { total, points: counted, byPosition: by }
}

// ── Pesi «di cella» (tabella r. 443–457) ───────────────────────────────────

/** Parallelogramma origin + {x₁c₁ + x₂c₂, xᵢ ∈ [0, 1]}, in senso antiorario. */
export function cellPolygon2D(cell: Lattice2D, origin: Vec2 = [0, 0]): Polygon2 {
  return ensureCounterClockwise([origin, add2(origin, cell.a1), add2(add2(origin, cell.a1), cell.a2), add2(origin, cell.a2)])
}

/**
 * Peso «di cella» di un punto di coordinate frazionarie f nella cella: fuori (null)
 * se una coordinata è fuori da [0, 1]; altrimenti ½ per ogni coordinata uguale a 0
 * o a 1. È 1/(numero di copie traslate della cella che contengono il punto).
 */
function cellWeight(f: readonly number[], tol: number): { weight: number; boundary: number } | null {
  let boundary = 0
  for (const x of f) {
    if (x < -tol || x > 1 + tol) return null
    if (Math.abs(x) <= tol || Math.abs(x - 1) <= tol) boundary++
  }
  return { weight: 0.5 ** boundary, boundary }
}

/**
 * Conta i punti nel parallelogramma origin + {x₁c₁ + x₂c₂} con i pesi della tabella
 * r. 443–457: vertice ¼, lato ½, interno 1, per qualunque angolo tra c₁ e c₂
 * (didascalia r. 296–299: 4×¼ = 1 per le coppie primitive, 4×¼ + 2×½ = 2 per
 * (2a₁, a₂)). `cell` è la coppia che genera la cella, non per forza primitiva.
 */
export function countPointsInCell2D(
  cell: Lattice2D,
  points: readonly Vec2[],
  origin: Vec2 = [0, 0],
  tol = 1e-7
): PointCount<Vec2, PointPosition2D> {
  if (Math.abs(cross2(cell.a1, cell.a2)) < 1e-14) throw new RangeError('cella degenere')
  const positions: readonly PointPosition2D[] = ['interior', 'edge', 'vertex']
  const counted: CountedPoint<Vec2, PointPosition2D>[] = []
  const by = { interior: { count: 0, weight: 0 }, edge: { count: 0, weight: 0 }, vertex: { count: 0, weight: 0 } }
  let total = 0
  for (const pt of points) {
    const w = cellWeight(toFractional2D(cell, sub2(pt, origin)), tol)
    if (!w) continue
    const position = positions[w.boundary]
    counted.push({ point: pt, weight: w.weight, position })
    by[position].count++
    by[position].weight += w.weight
    total += w.weight
  }
  return { total, points: counted, byPosition: by }
}

/**
 * Conta i punti nel parallelepipedo origin + {x₁c₁ + x₂c₂ + x₃c₃} con i pesi della
 * tabella r. 443–457: vertice ⅛, spigolo ¼, faccia ½, interno 1, per qualunque
 * angolo (romboedro primitivo del FCC 8×⅛ = 1; cubo FCC 8×⅛ + 6×½ = 4, r. 458–459).
 */
export function countPointsInCell3D(
  cell: Lattice3D,
  points: readonly Vec3[],
  origin: Vec3 = [0, 0, 0],
  tol = 1e-7
): PointCount<Vec3, PointPosition3D> {
  if (Math.abs(det3([cell.a1, cell.a2, cell.a3])) < 1e-14) throw new RangeError('cella degenere')
  const positions: readonly PointPosition3D[] = ['interior', 'face', 'edge', 'vertex']
  const counted: CountedPoint<Vec3, PointPosition3D>[] = []
  const by = {
    interior: { count: 0, weight: 0 },
    face: { count: 0, weight: 0 },
    edge: { count: 0, weight: 0 },
    vertex: { count: 0, weight: 0 }
  }
  let total = 0
  for (const pt of points) {
    const w = cellWeight(toFractional3D(cell, sub3(pt, origin)), tol)
    if (!w) continue
    const position = positions[w.boundary]
    counted.push({ point: pt, weight: w.weight, position })
    by[position].count++
    by[position].weight += w.weight
    total += w.weight
  }
  return { total, points: counted, byPosition: by }
}

// ── Copertura per traslazione («prova a costruire la cella») ────────────────

export interface TranslationCoverage {
  /** Vero se le traslazioni R del poligono coprono il piano senza vuoti né sovrapposizioni. */
  readonly tiles: boolean
  readonly polygonArea: number
  /** Ω₂ del reticolo delle traslazioni. */
  readonly cellArea: number
  /** Area del poligono / Ω₂ (½ per il triangolo, 1 per una cella primitiva). */
  readonly areaRatio: number
  readonly hasOverlaps: boolean
  readonly hasGaps: boolean
  /** Vuoti dentro la finestra, come pezzi convessi da disegnare. */
  readonly gaps: readonly Polygon2[]
  /** Sovrapposizioni tra copie dentro la finestra, come pezzi convessi. */
  readonly overlaps: readonly Polygon2[]
  /** Vettori R ≠ 0 per cui il poligono e la sua copia traslata si sovrappongono. */
  readonly overlappingTranslations: readonly Vec2[]
  /** Copie traslate che toccano la finestra (poligono + R). */
  readonly copies: readonly Polygon2[]
  readonly window: Polygon2
}

/**
 * Stabilisce se le copie di un poligono CONVESSO traslate di tutti i vettori del
 * reticolo `lattice` riempiono il piano senza vuoti né sovrapposizioni (definizione
 * di cella unitaria e primitiva, r. 355–360). Criterio: nessuna copia si sovrappone
 * all'originale e l'area è quella della cella di `lattice`. Restituisce anche vuoti e
 * sovrapposizioni dentro `window` (convessa; per default un rettangolo attorno al
 * poligono) come pezzi convessi.
 *
 * `lattice` è il reticolo delle TRASLAZIONI. Con il reticolo dei punti tassella una
 * cella primitiva; una cella convenzionale tassella con il proprio sottoreticolo di
 * traslazioni (r. 381–390). Esempi della dispensa nel «NaCl» 2D (r. 464–484), con
 * punti a₁ = (d, d), a₂ = (−d, d): il quadratino d×d copre metà del piano (r. 480–484);
 * la cella convenzionale 2d×2d (r. 474–476), traslata di a₁ e a₂, si sovrappone (area
 * 2Ω₂), ma traslata del sottoreticolo (2d, 0), (0, 2d) copre il piano. Il triangolo
 * lascia vuoti i triangoli capovolti (r. 496–503).
 */
export function translationCoverage(polygon: Polygon2, lattice: Lattice2D, window?: Polygon2): TranslationCoverage {
  if (!isConvexPolygon(polygon)) throw new RangeError('la copertura richiede un poligono convesso')
  const p = ensureCounterClockwise(polygon)
  const area = polygonArea(p)
  const omega = cellArea2D(lattice)
  const eps = 1e-9 * omega
  const cen = polygonCentroid(p)
  let circ = 0
  for (const v of p) circ = Math.max(circ, norm2(sub2(v, cen)))
  // Vettori R ≠ 0 con sovrapposizione all'originale: |R| < 2·circ.
  const overlapping: Vec2[] = []
  for (const q of latticePoints2D(lattice, { kind: 'circle', radius: 2 * circ })) {
    if (q.n1 === 0 && q.n2 === 0) continue
    const inter = intersectConvexPolygons(p, translatePolygon(p, q.r))
    if (inter.length >= 3 && polygonArea(inter) > eps) overlapping.push(q.r)
  }
  const half = Math.max(circ, norm2(lattice.a1), norm2(lattice.a2)) * 1.5
  const win: Polygon2 = window
    ? ensureCounterClockwise(window)
    : [
        [cen[0] - half, cen[1] - half],
        [cen[0] + half, cen[1] - half],
        [cen[0] + half, cen[1] + half],
        [cen[0] - half, cen[1] + half]
      ]
  const winCen = polygonCentroid(win)
  let winCirc = 0
  for (const v of win) winCirc = Math.max(winCirc, norm2(sub2(v, winCen)))
  const copies: Polygon2[] = []
  for (const q of latticePoints2D(lattice, { kind: 'circle', radius: winCirc + circ, center: sub2(winCen, cen) })) {
    const c = translatePolygon(p, q.r)
    const inter = intersectConvexPolygons(c, win)
    if (inter.length >= 3 && polygonArea(inter) > eps) copies.push(c)
  }
  let gaps: Polygon2[] = [win]
  for (const c of copies) {
    gaps = gaps.flatMap((g) => subtractConvexPolygon(g, c)).filter((g) => polygonArea(g) > eps)
  }
  const overlaps: Polygon2[] = []
  const halfSet = overlapping.filter((r) => {
    const f = toFractional2D(lattice, r)
    const n1 = Math.round(f[0])
    const n2 = Math.round(f[1])
    return n1 > 0 || (n1 === 0 && n2 > 0)
  })
  for (const c of copies) {
    for (const d of halfSet) {
      const inter = intersectConvexPolygons(intersectConvexPolygons(c, translatePolygon(c, d)), win)
      if (inter.length >= 3 && polygonArea(inter) > eps) overlaps.push(inter)
    }
  }
  const hasOverlaps = overlapping.length > 0
  const gapArea = gaps.reduce((s, g) => s + polygonArea(g), 0)
  const hasGaps = hasOverlaps ? gapArea > 1e-6 * omega : area < omega * (1 - 1e-9)
  return {
    tiles: !hasOverlaps && !hasGaps,
    polygonArea: area,
    cellArea: omega,
    areaRatio: area / omega,
    hasOverlaps,
    hasGaps,
    gaps,
    overlaps,
    overlappingTranslations: overlapping,
    copies,
    window: win
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// Reticolo reciproco
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Reciproco 2D: b₁ ⊥ a₂, b₂ ⊥ a₁, aᵢ·bⱼ = 2πδᵢⱼ (caso 2D di r. 1824–1828;
 * rettangolare r. 1867–1870, obliquo fig. `reciproco`).
 */
export function reciprocalLattice2D(l: Lattice2D): Lattice2D {
  const d = cross2(l.a1, l.a2)
  if (Math.abs(d) < 1e-300) throw new RangeError('vettori paralleli')
  return {
    a1: [(TWO_PI * l.a2[1]) / d, (-TWO_PI * l.a2[0]) / d],
    a2: [(-TWO_PI * l.a1[1]) / d, (TWO_PI * l.a1[0]) / d]
  }
}

/**
 * b₁ = 2π(a₂×a₃)/(a₁·(a₂×a₃)) e cicliche (r. 1824–1828). Il risultato usa gli
 * stessi nomi a1, a2, a3 di Lattice3D per i vettori b₁, b₂, b₃.
 */
export function reciprocalLattice3D(l: Lattice3D): Lattice3D {
  const v = dot3(l.a1, cross3(l.a2, l.a3))
  if (Math.abs(v) < 1e-300) throw new RangeError('vettori complanari')
  const k = TWO_PI / v
  return {
    a1: scale3(cross3(l.a2, l.a3), k),
    a2: scale3(cross3(l.a3, l.a1), k),
    a3: scale3(cross3(l.a1, l.a2), k)
  }
}

/** Matrice (aᵢ·bⱼ)/2π: deve essere l'identità (r. 1828). */
export function dualityMatrix2D(l: Lattice2D): Mat2 {
  const b = reciprocalLattice2D(l)
  const a = [l.a1, l.a2]
  const bb = [b.a1, b.a2]
  return [
    [dot2(a[0], bb[0]) / TWO_PI, dot2(a[0], bb[1]) / TWO_PI],
    [dot2(a[1], bb[0]) / TWO_PI, dot2(a[1], bb[1]) / TWO_PI]
  ]
}

/** Matrice (aᵢ·bⱼ)/2π: deve essere l'identità (r. 1828). */
export function dualityMatrix3D(l: Lattice3D): Mat3 {
  const b = reciprocalLattice3D(l)
  const a = [l.a1, l.a2, l.a3]
  const bb = [b.a1, b.a2, b.a3]
  const row = (i: number): Vec3 => [dot3(a[i], bb[0]) / TWO_PI, dot3(a[i], bb[1]) / TWO_PI, dot3(a[i], bb[2]) / TWO_PI]
  return [row(0), row(1), row(2)]
}

/** Area della cella reciproca 2D: (2π)²/Ω₂. */
export function reciprocalCellArea2D(l: Lattice2D): number {
  return (TWO_PI * TWO_PI) / cellArea2D(l)
}

/** Volume della cella primitiva reciproca: (2π)³/Ω (r. 1856). */
export function reciprocalCellVolume3D(l: Lattice3D): number {
  return TWO_PI ** 3 / cellVolume3D(l)
}

/** G_hk = h b₁ + k b₂ del reticolo diretto `direct`. */
export function gVector2D(direct: Lattice2D, hk: Vec2): Vec2 {
  const b = reciprocalLattice2D(direct)
  return add2(scale2(b.a1, hk[0]), scale2(b.a2, hk[1]))
}

/**
 * G_hkl = h b₁ + k b₂ + l b₃ (r. 2005). Con la cella convenzionale cubica
 * (scLattice(a)) gli indici sono i Miller del cubo.
 */
export function gVector3D(direct: Lattice3D, hkl: Vec3): Vec3 {
  return latticePoint3D(reciprocalLattice3D(direct), hkl[0], hkl[1], hkl[2])
}

/** d_hk = 2π/|G_hk| (r. 2005–2011). */
export function dSpacing2D(direct: Lattice2D, hk: Vec2): number {
  return TWO_PI / norm2(gVector2D(direct, hk))
}

/**
 * d_hkl = 2π/|G_hkl| per qualsiasi cella (r. 2005–2011). Per indici con un
 * fattore comune n dà d/n (riflesso (nh nk nl), r. 1734–1747).
 */
export function dSpacing3D(direct: Lattice3D, hkl: Vec3): number {
  const g = norm3(gVector3D(direct, hkl))
  if (g === 0) throw new RangeError('indici nulli')
  return TWO_PI / g
}

// ═════════════════════════════════════════════════════════════════════════════
// Vicini
// ═════════════════════════════════════════════════════════════════════════════

export interface NeighborShell<V> {
  readonly distance: number
  readonly count: number
  readonly vectors: readonly V[]
}

function groupShells<V>(items: { v: V; d: number }[], nShells: number): NeighborShell<V>[] {
  items.sort((x, y) => x.d - y.d)
  const shells: { distance: number; vectors: V[] }[] = []
  for (const it of items) {
    const last = shells[shells.length - 1]
    if (last && Math.abs(it.d - last.distance) <= 1e-7 * Math.max(1, last.distance)) last.vectors.push(it.v)
    else shells.push({ distance: it.d, vectors: [it.v] })
  }
  return shells.slice(0, nShells).map((s) => ({ distance: s.distance, count: s.vectors.length, vectors: s.vectors }))
}

/** Primi `nShells` gusci di vicini di un punto reticolare 2D (numero e distanza). */
export function neighborShells2D(l: Lattice2D, nShells: number): NeighborShell<Vec2>[] {
  const r = reduceLattice2D(l)
  const step = Math.max(norm2(r.a1), norm2(r.a2))
  for (let radius = 2 * step; ; radius *= 1.6) {
    const items = latticePoints2D(l, { kind: 'circle', radius })
      .filter((q) => q.n1 !== 0 || q.n2 !== 0)
      .map((q) => ({ v: q.r, d: norm2(q.r) }))
    const shells = groupShells(items, nShells + 1)
    // l'ultimo guscio può essere incompleto: servono nShells gusci più uno di margine
    if (shells.length > nShells && shells[nShells - 1].distance < radius * (1 - 1e-9)) return shells.slice(0, nShells)
  }
}

/**
 * Primi `nShells` gusci di vicini di un punto reticolare 3D: SC 6 a a, 12 a √2a;
 * BCC 8 a √3a/2, 6 a a; FCC 12 a a/√2, 6 a a (tabella r. 848–873).
 */
export function neighborShells3D(l: Lattice3D, nShells: number): NeighborShell<Vec3>[] {
  const step = Math.max(norm3(l.a1), norm3(l.a2), norm3(l.a3))
  for (let radius = 2 * step; ; radius *= 1.6) {
    const items = latticePointsInSphere3D(l, radius)
      .filter((q) => q.n[0] !== 0 || q.n[1] !== 0 || q.n[2] !== 0)
      .map((q) => ({ v: q.r, d: norm3(q.r) }))
    const shells = groupShells(items, nShells + 1)
    if (shells.length > nShells && shells[nShells - 1].distance < radius * (1 - 1e-9)) return shells.slice(0, nShells)
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// Wigner–Seitz e zone di Brillouin
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Vettori R le cui bisettrici formano davvero una faccia della cella di
 * Wigner–Seitz: R è rilevante se nessun altro R′ ≠ 0, R ha |R′|² ≤ R·R′.
 */
function relevantVectors<V>(cands: readonly V[], dot: (u: V, v: V) => number): V[] {
  return cands.filter((r) => {
    const rr = dot(r, r)
    return cands.every((q) => q === r || dot(q, q) > dot(r, q) + 1e-9 * rr)
  })
}

export interface WignerSeitz2D {
  /** Poligono antiorario attorno all'origine. */
  readonly polygon: Polygon2
  /** Un lato per ogni vicino che lo genera: bisettrice del segmento 0–g. */
  readonly edges: readonly { readonly g: Vec2; readonly from: Vec2; readonly to: Vec2 }[]
  readonly area: number
}

/**
 * Cella di Wigner–Seitz 2D per intersezione dei semipiani delimitati dagli assi
 * dei segmenti verso i vicini (costruzione in 4 passi, r. 395–402). L'area è Ω₂.
 * Applicata al reticolo reciproco dà la prima zona di Brillouin.
 */
export function wignerSeitz2D(l: Lattice2D): WignerSeitz2D {
  const r = reduceLattice2D(l)
  const bound = (norm2(r.a1) + norm2(r.a2)) * 1.001
  const cands = latticePoints2D(r, { kind: 'circle', radius: bound })
    .filter((q) => q.n1 !== 0 || q.n2 !== 0)
    .map((q) => q.r)
  const rel = relevantVectors(cands, dot2)
  const lines = rel.map((g) => ({ g, n: g, c: dot2(g, g) / 2 }))
  const scale = Math.max(...lines.map((x) => x.c))
  const verts: Vec2[] = []
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const A = lines[i]
      const B = lines[j]
      const det = cross2(A.n, B.n)
      if (Math.abs(det) < 1e-12 * scale) continue
      const x: Vec2 = [(A.c * B.n[1] - B.c * A.n[1]) / det, (A.n[0] * B.c - B.n[0] * A.c) / det]
      if (!lines.every((L) => dot2(L.n, x) <= L.c + 1e-9 * scale)) continue
      if (verts.some((v) => norm2(sub2(v, x)) < 1e-9 * Math.sqrt(scale))) continue
      verts.push(x)
    }
  }
  const polygon = verts.sort((u, v) => Math.atan2(u[1], u[0]) - Math.atan2(v[1], v[0]))
  const edges: { g: Vec2; from: Vec2; to: Vec2 }[] = []
  for (let i = 0; i < polygon.length; i++) {
    const from = polygon[i]
    const to = polygon[(i + 1) % polygon.length]
    const mid = scale2(add2(from, to), 0.5)
    const line = lines.find((L) => Math.abs(dot2(L.n, mid) - L.c) <= 1e-7 * scale)
    if (line) edges.push({ g: line.g, from, to })
  }
  return { polygon, edges, area: polygonArea(polygon) }
}

/**
 * Cella di Wigner–Seitz 3D come poliedro convesso; ogni faccia porta il vettore g
 * del vicino che la genera. SC → cubo; FCC → dodecaedro rombico (12 facce, a³/4);
 * BCC → ottaedro troncato (8 esagoni dai primi vicini + 6 quadrati dai secondi,
 * a³/2) (r. 395–431). I secondi vicini del BCC entrano da soli: si scelgono tutti i
 * vettori che generano davvero una faccia.
 */
export function wignerSeitz3D(l: Lattice3D): ConvexPolyhedron {
  const bound = (norm3(l.a1) + norm3(l.a2) + norm3(l.a3)) * 1.001
  const cands = latticePointsInSphere3D(l, bound)
    .filter((q) => q.n[0] !== 0 || q.n[1] !== 0 || q.n[2] !== 0)
    .map((q) => q.r)
  const rel = relevantVectors(cands, dot3)
  return convexPolyhedronFromHalfSpaces(rel.map((g) => ({ normal: g, offset: dot3(g, g) / 2, g })))
}

/** Prima zona di Brillouin 2D = cella di Wigner–Seitz del reciproco (r. 2345–2347). */
export function firstBrillouinZone2D(direct: Lattice2D): WignerSeitz2D {
  return wignerSeitz2D(reciprocalLattice2D(direct))
}

/**
 * Prima zona di Brillouin 3D: FCC → ottaedro troncato, BCC → dodecaedro rombico
 * (r. 2381–2389; le slide hanno le etichette scambiate).
 */
export function firstBrillouinZone3D(direct: Lattice3D): ConvexPolyhedron {
  return wignerSeitz3D(reciprocalLattice3D(direct))
}

export interface BraggLine2D {
  readonly g: Vec2
  /** Indici di G nella base (b₁, b₂) del reticolo `recip`. */
  readonly hk: Vec2
  /** Distanza della retta dall'origine: |G|/2. */
  readonly distance: number
}

/**
 * «Piani» (rette) di Bragg in 2D: k·(½G) = (½G)², assi dei segmenti O–G (r. 2320–2328),
 * per tutti i G con |G|/2 ≤ maxDistance, ordinati per distanza.
 */
export function braggLines2D(recip: Lattice2D, maxDistance: number): BraggLine2D[] {
  return latticePoints2D(recip, { kind: 'circle', radius: 2 * maxDistance })
    .filter((q) => q.n1 !== 0 || q.n2 !== 0)
    .map((q) => ({ g: q.r, hk: [q.n1, q.n2] as Vec2, distance: norm2(q.r) / 2 }))
    .sort((x, y) => x.distance - y.distance)
}

/** Distanza con segno di k dalla retta di Bragg di G: k·Ĝ − |G|/2 (> 0 oltre la retta). */
export function braggPlaneSignedDistance2D(k: Vec2, g: Vec2): number {
  const n = norm2(g)
  return dot2(k, g) / n - n / 2
}

/**
 * Indice della zona di Brillouin di k: 1 + numero di rette di Bragg attraversate
 * dal segmento O → k, cioè 1 + numero di G più vicini a k dell'origine (r. 2349–2352).
 * Su una retta di Bragg il punto è assegnato alla zona più interna.
 */
export function brillouinZoneIndex2D(recip: Lattice2D, k: Vec2): number {
  const kk = dot2(k, k)
  if (kk === 0) return 1
  let count = 0
  const tol = 1e-12 * kk
  for (const q of latticePoints2D(recip, { kind: 'circle', radius: 2 * Math.sqrt(kk) })) {
    if (q.n1 === 0 && q.n2 === 0) continue
    if (dot2(k, q.r) > dot2(q.r, q.r) / 2 + tol) count++
  }
  return count + 1
}

export interface BrillouinZone2D {
  readonly index: number
  /** Pezzi convessi della zona (frammenti tagliati da tutte le rette di Bragg). */
  readonly pieces: readonly Polygon2[]
  readonly area: number
}

/**
 * Zone di Brillouin 1…nMax di un reticolo reciproco 2D, come pezzi convessi
 * ottenuti tagliando il piano con le rette di Bragg (r. 2342–2379). Tutte le
 * zone hanno la stessa area (2π)²/Ω₂ del reticolo diretto (E33).
 */
export function brillouinZones2D(recip: Lattice2D, nMax: number): BrillouinZone2D[] {
  if (!Number.isInteger(nMax) || nMax < 1) throw new RangeError(`nMax non valido: ${nMax}`)
  const omega = cellArea2D(recip)
  const r0 = reduceLattice2D(recip)
  let half = Math.sqrt((nMax * omega) / Math.PI) * 1.5 + Math.max(norm2(r0.a1), norm2(r0.a2))
  const eps = 1e-9 * omega
  for (let attempt = 0; attempt < 8; attempt++, half *= 1.6) {
    const lines = braggLines2D(recip, half * Math.SQRT2)
    type Piece = { poly: Polygon2; crossed: number }
    let pieces: Piece[] = [
      {
        poly: [
          [-half, -half],
          [half, -half],
          [half, half],
          [-half, half]
        ],
        crossed: 0
      }
    ]
    for (const L of lines) {
      const n = scale2(L.g, 1 / norm2(L.g))
      const next: Piece[] = []
      for (const pc of pieces) {
        const inner = clipPolygonByHalfPlane(pc.poly, n, L.distance)
        const outer = clipPolygonByHalfPlane(pc.poly, scale2(n, -1), -L.distance)
        if (inner.length >= 3 && polygonArea(inner) > eps) next.push({ poly: inner, crossed: pc.crossed })
        if (outer.length >= 3 && polygonArea(outer) > eps && pc.crossed + 1 < nMax) {
          next.push({ poly: outer, crossed: pc.crossed + 1 })
        }
      }
      pieces = next
    }
    // Un pezzo con indice ≤ nMax che tocca il bordo del quadrato può essere troncato.
    const touches = pieces.some((pc) => pc.poly.some((v) => Math.abs(Math.abs(v[0]) - half) < 1e-9 * half || Math.abs(Math.abs(v[1]) - half) < 1e-9 * half))
    if (touches) continue
    const zones: BrillouinZone2D[] = []
    for (let n = 1; n <= nMax; n++) {
      const zp = pieces.filter((pc) => pc.crossed + 1 === n).map((pc) => pc.poly)
      zones.push({ index: n, pieces: zp, area: zp.reduce((s, q) => s + polygonArea(q), 0) })
    }
    return zones
  }
  throw new RangeError('zone di Brillouin: regione insufficiente')
}

/**
 * Ripiegamento nella prima zona: k′ = k − G con G il punto del reticolo reciproco
 * più vicino a k (r. 2332: k′ = k − G; Laue usa k + G, ma −G è nel reticolo).
 */
export function foldToFirstZone2D(recip: Lattice2D, k: Vec2): { readonly k: Vec2; readonly g: Vec2; readonly hk: Vec2 } {
  const f = toFractional2D(recip, k)
  let best: { k: Vec2; g: Vec2; hk: Vec2 } | null = null
  let bestD = Infinity
  const r = reduceLattice2D(recip)
  const reach = Math.ceil((norm2(r.a1) + norm2(r.a2)) / Math.min(norm2(recip.a1), norm2(recip.a2))) + 1
  for (let n1 = Math.round(f[0]) - reach; n1 <= Math.round(f[0]) + reach; n1++) {
    for (let n2 = Math.round(f[1]) - reach; n2 <= Math.round(f[1]) + reach; n2++) {
      const g = latticePoint2D(recip, n1, n2)
      const d = norm2(sub2(k, g))
      if (d < bestD - 1e-12 * Math.max(1, d)) {
        bestD = d
        best = { k: sub2(k, g), g, hk: [n1, n2] }
      }
    }
  }
  return best as { k: Vec2; g: Vec2; hk: Vec2 }
}

/**
 * Ripiega un pezzo convesso (per esempio un frammento della seconda zona) nella
 * prima zona: lo taglia lungo le celle di Wigner–Seitz attorno ai G e trasla ogni
 * parte di −G. I frammenti di una zona, ripiegati, ricoprono la prima zona senza
 * buchi né sovrapposizioni (r. 2372–2379).
 */
export function foldPolygonToFirstZone2D(recip: Lattice2D, polygon: Polygon2): { readonly polygon: Polygon2; readonly g: Vec2 }[] {
  const ws = wignerSeitz2D(recip).polygon
  const eps = 1e-10 * cellArea2D(recip)
  const gs: Vec2[] = []
  for (const v of [...polygon, polygonCentroid(polygon)]) {
    const g = foldToFirstZone2D(recip, v).g
    for (const q of latticePoints2D(recip, { kind: 'circle', radius: 2 * norm2(reduceLattice2D(recip).a2), center: g })) {
      if (!gs.some((x) => norm2(sub2(x, q.r)) < 1e-9)) gs.push(q.r)
    }
  }
  const out: { polygon: Polygon2; g: Vec2 }[] = []
  for (const g of gs) {
    const part = intersectConvexPolygons(polygon, translatePolygon(ws, g))
    if (part.length >= 3 && polygonArea(part) > eps) out.push({ polygon: translatePolygon(part, scale2(g, -1)), g })
  }
  return out
}

/**
 * Punti notevoli della prima zona del FCC (ottaedro troncato) in Å⁻¹, dagli
 * stessi vertici adimensionali (unità 2π/a) usati dal pseudopotenziale
 * (EPM_PATH_VERTICES_DIMLESS): L, Γ, X, W, K. La dispensa non li nomina.
 */
export function fccBrillouinPoints(a: number): readonly { readonly label: string; readonly k: Vec3 }[] {
  const s = TWO_PI / a
  const out: { label: string; k: Vec3 }[] = []
  for (const v of EPM_PATH_VERTICES_DIMLESS) {
    if (out.some((p) => p.label === v.label)) continue
    out.push({ label: v.label, k: [v.k[0] * s, v.k[1] * s, v.k[2] * s] })
  }
  return out
}

/** Cammino L–Γ–X–W–K–Γ nella prima zona del FCC (lo stesso delle «Bande dei materiali veri»). */
export function fccBrillouinPath(a: number, pointsPerSegment = 40): KPath {
  const s = TWO_PI / a
  return kPathFromVertices(
    EPM_PATH_VERTICES_DIMLESS.map((v) => ({ label: v.label, k: [v.k[0] * s, v.k[1] * s, v.k[2] * s] as Vec3 })),
    pointsPerSegment,
    3
  )
}

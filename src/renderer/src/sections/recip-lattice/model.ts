/**
 * Calcoli di presentazione della sezione «Il reticolo reciproco» (dispensa §13,
 * r. 1762–2047). La fisica (b₁, b₂, G, d, gusci) viene da physics/lattice.ts; qui stanno
 * i vincoli delle maniglie, i numeri mostrati, la somma di Fourier di n(r) per gusci di G
 * e la geometria delle celle cubiche del visore 3D.
 */
import {
  add2,
  add3,
  bccLattice,
  cellArea2D,
  cellVolume3D,
  classifyLattice2D,
  cross2,
  dot2,
  fccLattice,
  latticePoints2D,
  neighborShells2D,
  norm2,
  norm3,
  reciprocalCellVolume3D,
  reciprocalLattice2D,
  reciprocalLattice3D,
  rotate2,
  scale2,
  scale3,
  scLattice,
  type Lattice2D,
  type Lattice2DKind,
  type Lattice3D,
  type Vec2,
  type Vec3
} from '../../physics'
import { DRAG_LIMITS, type Cubic3DId } from './manifest'

const TWO_PI = 2 * Math.PI
const DEG = Math.PI / 180

// ─── maniglie di a₁ e a₂ ─────────────────────────────────────────────────────

/** Angolo orientato (gradi, in (−180, 180]) da u a v. */
export function signedAngleDeg(u: Vec2, v: Vec2): number {
  return Math.atan2(cross2(u, v), dot2(u, v)) / DEG
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x))
}

/**
 * Nuovo vettore trascinato, vincolato: |v| in [minLength, maxLength] e angolo orientato
 * da a₁ ad a₂ in [minAngle, maxAngle] (così a₁ × a₂ > 0 e il reciproco resta nella vista).
 * Fuori dall'intervallo l'angolo va al limite più vicino sul cerchio.
 */
export function constrainVector(id: 'a1' | 'a2', p: Vec2, other: Vec2): Vec2 {
  const len = clamp(norm2(p), DRAG_LIMITS.minLength, DRAG_LIMITS.maxLength)
  const ref = norm2(p) > 1e-9 ? p : ([1, 0] as Vec2)
  // angolo orientato da a₁ ad a₂
  const phi = id === 'a2' ? signedAngleDeg(other, ref) : signedAngleDeg(ref, other)
  const lo = DRAG_LIMITS.minAngleDeg
  const hi = DRAG_LIMITS.maxAngleDeg
  let phiC = phi
  if (phi < lo || phi > hi) {
    const dist = (a: number, b: number): number => Math.abs(((((a - b + 180) % 360) + 360) % 360) - 180)
    phiC = dist(phi, lo) <= dist(phi, hi) ? lo : hi
  }
  if (id === 'a2') {
    const u = scale2(other, 1 / norm2(other))
    return scale2(rotate2(u, phiC * DEG), len)
  }
  const u = scale2(other, 1 / norm2(other))
  return scale2(rotate2(u, -phiC * DEG), len)
}

/** a₁ e a₂ (quasi) paralleli: niente reciproco. */
export function isDegenerate(l: Lattice2D): boolean {
  const s = norm2(l.a1) * norm2(l.a2)
  return !(s > 0) || Math.abs(cross2(l.a1, l.a2)) < 1e-3 * s
}

// ─── reciproco 2D ────────────────────────────────────────────────────────────

export interface ReciprocalInfo {
  readonly b1: Vec2
  readonly b2: Vec2
  /** Ω₂ = |a₁ × a₂| (Å²). */
  readonly omega: number
  /** (2π)²/Ω₂ (Å⁻²). */
  readonly recipArea: number
  /** |b₁ × b₂|, deve coincidere con (2π)²/Ω₂. */
  readonly recipAreaDirect: number
  /** aᵢ·bⱼ (numeri, non divisi per 2π): righe i = 1, 2; colonne j = 1, 2. */
  readonly products: readonly [readonly [number, number], readonly [number, number]]
  /** 2π/|bᵢ| = d₁₀ e d₀₁ (Å): coincidono con |aᵢ| solo se a₁ ⊥ a₂. */
  readonly d10: number
  readonly d01: number
  /** Angolo fra b₁ e a₁ (gradi): 0 solo nei reticoli ortogonali. */
  readonly angleB1A1: number
  readonly kind: Lattice2DKind
}

/** b₁, b₂ e i numeri del riquadro di controllo aᵢ·bⱼ = 2πδᵢⱼ (r. 1824–1828, 1856). */
export function reciprocalInfo(l: Lattice2D): ReciprocalInfo {
  const r = reciprocalLattice2D(l)
  const omega = cellArea2D(l)
  const a = [l.a1, l.a2]
  const b = [r.a1, r.a2]
  const products: [[number, number], [number, number]] = [
    [dot2(a[0], b[0]), dot2(a[0], b[1])],
    [dot2(a[1], b[0]), dot2(a[1], b[1])]
  ]
  return {
    b1: r.a1,
    b2: r.a2,
    omega,
    recipArea: (TWO_PI * TWO_PI) / omega,
    recipAreaDirect: Math.abs(cross2(r.a1, r.a2)),
    products,
    d10: TWO_PI / norm2(r.a1),
    d01: TWO_PI / norm2(r.a2),
    angleB1A1: Math.abs(signedAngleDeg(l.a1, r.a1)),
    kind: classifyLattice2D(l, 2e-3).kind
  }
}

function gcd(a: number, b: number): number {
  a = Math.abs(Math.round(a))
  b = Math.abs(Math.round(b))
  while (b) [a, b] = [b, a % b]
  return a
}

export interface GInfo {
  /** G_hk = h b₁ + k b₂ (Å⁻¹). */
  readonly g: Vec2
  readonly gLen: number
  /** d = 2π/|G| (Å); ∞ per G = 0. */
  readonly d: number
  /** Direzione [hk] = h a₁ + k a₂ (Å). */
  readonly direction: Vec2
  /** Angolo fra G e [hk] (gradi); null per G = 0. */
  readonly angleToDirection: number | null
  /** Fattore comune n di (h, k): (hk) = n·(h/n k/n), d = d_{h/n k/n}/n. */
  readonly n: number
}

/**
 * G_hk, d_hk = 2π/|G_hk| e direzione [hk] (r. 2005–2020). Accetta indici non interi
 * (durante la transizione fra due G); `n` ha senso solo per indici interi.
 */
export function gInfo(l: Lattice2D, hk: Vec2): GInfo {
  const r = reciprocalLattice2D(l)
  const g = add2(scale2(r.a1, hk[0]), scale2(r.a2, hk[1]))
  const gLen = norm2(g)
  const direction = add2(scale2(l.a1, hk[0]), scale2(l.a2, hk[1]))
  const dl = norm2(direction)
  const zero = gLen < 1e-9
  return {
    g,
    gLen,
    d: zero ? Infinity : TWO_PI / gLen,
    direction,
    angleToDirection: zero || dl < 1e-9 ? null : Math.abs(signedAngleDeg(g, direction)),
    n: gcd(hk[0], hk[1])
  }
}

/** Indici con la barra per i negativi, per le etichette del canvas: (1̄2), [1̄2]. */
export function formatIndices(h: number, k: number, open = '(', close = ')'): string {
  const one = (x: number): string => (x < 0 ? String(-x).split('').map((c) => c + '̄').join('') : String(x))
  return `${open}${one(h)}${one(k)}${close}`
}

/** Indici in TeX: \bar{1}2. */
export function texIndices(h: number, k: number): string {
  const one = (x: number): string => (x < 0 ? `\\bar{${-x}}` : String(x))
  return `${one(h)}${one(k)}`
}

/** Pedice per G e d nelle etichette del canvas: `{1̄2}`. */
export function subscriptIndices(h: number, k: number): string {
  return formatIndices(h, k, '{', '}')
}

// ─── densità come somma di onde (strumento) ──────────────────────────────────

export interface DensityTerm {
  readonly g: Vec2
  /** Coefficiente n_G·Ω₂ = e^{−G²σ²/2} (reale e pari: ogni ±G dà un coseno). */
  readonly coef: number
}

export interface DensityModel {
  /** Densità media n₀ = 1/Ω₂ (un elettrone per cella), Å⁻². */
  readonly mean: number
  /** Gusci di G (escluso G = 0), dal più corto. */
  readonly shells: readonly (readonly DensityTerm[])[]
  /** Larghezza della gaussiana (Å). */
  readonly sigma: number
  /** Valore di riferimento per i colori: densità di un atomo isolato al centro, 1/(2πσ²). */
  readonly peak: number
}

/**
 * Reticolo 2D con un atomo gaussiano per cella, g(r) = e^{−r²/2σ²}/(2πσ²), normalizzato
 * a un elettrone. Sviluppo di Fourier (eq. `fourier3d`, r. 1798, in 2D):
 *   n(r) = Σ_G n_G e^{iG·r},   n_G = (1/Ω₂) ∫ g(r) e^{−iG·r} d²r = e^{−G²σ²/2}/Ω₂,
 * con G sui gusci di `neighborShells2D` del reciproco.
 */
export function densityModel(l: Lattice2D, sigma: number, nShells: number): DensityModel {
  const omega = cellArea2D(l)
  const recip = reciprocalLattice2D(l)
  const shells = nShells > 0 ? neighborShells2D(recip, nShells) : []
  return {
    mean: 1 / omega,
    shells: shells.map((s) => s.vectors.map((g) => ({ g, coef: Math.exp((-dot2(g, g) * sigma * sigma) / 2) }))),
    sigma,
    peak: 1 / (TWO_PI * sigma * sigma)
  }
}

/**
 * Somma parziale fino a `shellsShown` gusci; un valore frazionario pesa l'ultimo guscio
 * (transizione continua quando si aggiunge un guscio).
 */
export function densityAt(m: DensityModel, shellsShown: number, x: number, y: number): number {
  let s = 1
  for (let j = 0; j < m.shells.length; j++) {
    const w = clamp(shellsShown - j, 0, 1)
    if (w <= 0) break
    let part = 0
    for (const t of m.shells[j]) part += t.coef * Math.cos(t.g[0] * x + t.g[1] * y)
    s += w * part
  }
  return s * m.mean
}

/** La stessa densità sommata nello spazio reale (Σ_R g(r − R)), per i test. */
export function gaussianDensityRealSpace(l: Lattice2D, sigma: number, r: Vec2): number {
  const pts = latticePoints2D(l, { kind: 'circle', radius: 9 * sigma + norm2(l.a1) + norm2(l.a2), center: r })
  let s = 0
  for (const q of pts) {
    const dx = r[0] - q.r[0]
    const dy = r[1] - q.r[1]
    s += Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma))
  }
  return s / (TWO_PI * sigma * sigma)
}

/** σ dell'atomo: frazione del vettore primitivo più corto. */
export function atomSigma(l: Lattice2D, fraction: number): number {
  return fraction * Math.min(norm2(l.a1), norm2(l.a2))
}

// ─── reticoli cubici (vista 3D) ──────────────────────────────────────────────

/** Reticolo diretto in unità di a (a = 1), vettori primitivi delle eq. `bcc` e `fcc` (tabella r. 1944–1958). */
export function cubicDirect(id: Cubic3DId): Lattice3D {
  return id === 'sc' ? scLattice(1) : id === 'fcc' ? fccLattice(1) : bccLattice(1)
}

export interface CubicReciprocal {
  readonly direct: Lattice3D
  /** b₁, b₂, b₃ in unità di 2π/a (interi per i tre cubici). */
  readonly b: readonly [Vec3, Vec3, Vec3]
  /** Ω in unità di a³. */
  readonly omega: number
  /** (2π)³/Ω in unità di (2π/a)³. */
  readonly recipVolume: number
  /** Tipo del reciproco. */
  readonly recipKind: Cubic3DId
  /** Lato del cubo convenzionale del reciproco, in unità di 2π/a (SC 1, FCC e BCC 2 = 4π/a). */
  readonly recipCubeSide: number
}

/**
 * Tabella `tab:reciproci` (r. 1944–1958): SC → SC (2π/a)³; FCC → BCC di lato 4π/a, 4(2π/a)³;
 * BCC → FCC di lato 4π/a, 2(2π/a)³. I bᵢ vengono da reciprocalLattice3D (campi a1…a3 = b₁…b₃).
 */
export function cubicReciprocal(id: Cubic3DId): CubicReciprocal {
  const direct = cubicDirect(id)
  const r = reciprocalLattice3D(direct)
  const unit = (v: Vec3): Vec3 => scale3(v, 1 / TWO_PI).map((x) => Math.round(x * 1e9) / 1e9 + 0) as unknown as Vec3
  return {
    direct,
    b: [unit(r.a1), unit(r.a2), unit(r.a3)],
    omega: cellVolume3D(direct),
    recipVolume: reciprocalCellVolume3D(direct) / TWO_PI ** 3,
    recipKind: id === 'sc' ? 'sc' : id === 'fcc' ? 'bcc' : 'fcc',
    recipCubeSide: id === 'sc' ? 1 : 2
  }
}

/** Frazioni dei punti di una cella cubica convenzionale: vertici più centri (corpo o facce). */
export function cubicCellFractions(kind: Cubic3DId): Vec3[] {
  const out: Vec3[] = []
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) out.push([x, y, z])
  if (kind === 'bcc') out.push([0.5, 0.5, 0.5])
  if (kind === 'fcc') {
    out.push([0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5])
  }
  return out
}

/** Punti di un blocco di cubi convenzionali (lato `side`, origine `origin`, `cells` per lato). */
export function cubicPoints(kind: Cubic3DId, side: number, origin: Vec3, cells = 1): Vec3[] {
  const seen = new Set<string>()
  const out: Vec3[] = []
  for (let i = 0; i < cells; i++)
    for (let j = 0; j < cells; j++)
      for (let k = 0; k < cells; k++)
        for (const f of cubicCellFractions(kind)) {
          const p: Vec3 = add3(origin, scale3([i + f[0], j + f[1], k + f[2]], side))
          const key = p.map((x) => Math.round(x * 1000)).join(',')
          if (seen.has(key)) continue
          seen.add(key)
          out.push(p)
        }
  return out
}

/** Spigoli di un cubo (12 segmenti). */
export function cubeEdges(origin: Vec3, side: number): { from: Vec3; to: Vec3; key: string }[] {
  const out: { from: Vec3; to: Vec3; key: string }[] = []
  const c = (x: number, y: number, z: number): Vec3 => add3(origin, [x * side, y * side, z * side])
  for (const a of [0, 1])
    for (const b of [0, 1]) {
      out.push({ from: c(0, a, b), to: c(1, a, b), key: `x${a}${b}` })
      out.push({ from: c(a, 0, b), to: c(a, 1, b), key: `y${a}${b}` })
      out.push({ from: c(a, b, 0), to: c(a, b, 1), key: `z${a}${b}` })
    }
  return out
}

/** Spigoli del parallelepipedo generato da tre vettori (cella primitiva). */
export function parallelepipedEdges(v: readonly [Vec3, Vec3, Vec3], origin: Vec3 = [0, 0, 0]): { from: Vec3; to: Vec3; key: string }[] {
  const out: { from: Vec3; to: Vec3; key: string }[] = []
  const p = (i: number, j: number, k: number): Vec3 => add3(origin, add3(add3(scale3(v[0], i), scale3(v[1], j)), scale3(v[2], k)))
  for (const a of [0, 1])
    for (const b of [0, 1]) {
      out.push({ from: p(0, a, b), to: p(1, a, b), key: `p1${a}${b}` })
      out.push({ from: p(a, 0, b), to: p(a, 1, b), key: `p2${a}${b}` })
      out.push({ from: p(a, b, 0), to: p(a, b, 1), key: `p3${a}${b}` })
    }
  return out
}

/** Componenti intere o semintere di un vettore in TeX: (1, 1, \bar 1) → «(1, 1, −1)». */
export function texComponents(v: Vec3): string {
  const one = (x: number): string => {
    const r = Math.round(x * 2) / 2
    const s = Number.isInteger(r) ? String(Math.abs(r)) : `${Math.abs(r * 2)}/2`
    return (r < 0 ? '-' : '') + s
  }
  return `(${v.map(one).join(',\\,')})`
}

/** |v| per i test e i numeri. */
export function length3(v: Vec3): number {
  return norm3(v)
}

/**
 * Calcoli di presentazione della sezione «Raggi X e legge di Bragg» (dispensa §12).
 * Nessun React: le funzioni sono pure e provate in `model.test.ts`.
 * La fisica viene da `physics/diffraction.ts` (braggOrders, latticeSum1D, tubo, Moseley);
 * qui ci sono solo la geometria del disegno, i campionamenti e la forma qualitativa
 * dello spettro continuo (dichiarata nella nota della scheda guida).
 */
import {
  ANODES,
  braggOrders,
  latticeSum1D,
  moseleyKalphaEnergyKeV,
  photonWavelength,
  reflectionIndices,
  xrayTubeMinWavelength,
  type AnodeId,
  type XrayLineId
} from '../../physics/diffraction'
import type { Vec3 } from '../../physics/lattice'
import { NUMERICS } from './manifest'

const DEG = Math.PI / 180
const TWO_PI = 2 * Math.PI

// ─── Bragg: stato del cammino in più ──────────────────────────────────────────

export interface BraggState {
  /** DE + EF = 2d sinθ (Å). */
  readonly pathDiff: number
  /** (2d sinθ)/λ: numero di lunghezze d'onda contenute nel cammino in più. */
  readonly ratio: number
  /** Ordine più vicino, round(ratio). */
  readonly nearestN: number
  /** Scarto di fase in frazioni di λ, in [−½, ½]. */
  readonly phaseFrac: number
  /** Somma reticolare sin²(N_p φ/2)/sin²(φ/2), φ = 2π·2d sinθ/λ (al picco N_p²). */
  readonly intensity: number
  /** intensity / N_p², fra 0 e 1. */
  readonly normalized: number
  /** Vero se siamo sul picco di un ordine n ≥ 1 (oltre metà altezza). */
  readonly lit: boolean
}

export function braggState(thetaDeg: number, d: number, lambda: number, planes: number): BraggState {
  const pathDiff = 2 * d * Math.sin(thetaDeg * DEG)
  const ratio = pathDiff / lambda
  const nearestN = Math.round(ratio)
  const phaseFrac = ratio - nearestN
  const intensity = latticeSum1D(planes, TWO_PI * ratio)
  const normalized = intensity / (planes * planes)
  return { pathDiff, ratio, nearestN, phaseFrac, intensity, normalized, lit: nearestN >= 1 && normalized >= 0.5 }
}

// ─── Ordini ammessi ───────────────────────────────────────────────────────────

export interface BraggOrder {
  readonly n: number
  readonly thetaDeg: number
  readonly twoThetaDeg: number
  /** sinθ = nλ/2d. */
  readonly sinTheta: number
  /** Riflesso (nh nk nl), se la famiglia è nota. */
  readonly reflection: Vec3 | null
}

export interface OrdersInfo {
  readonly orders: readonly BraggOrder[]
  /** Primo ordine che non esiste (nλ > 2d) e il suo sinθ (> 1). */
  readonly firstMissing: { readonly n: number; readonly sinTheta: number }
}

export function allowedOrders(d: number, lambda: number, hkl: Vec3 | null): OrdersInfo {
  const orders = braggOrders(d, lambda).map(({ n, theta }) => ({
    n,
    thetaDeg: theta / DEG,
    twoThetaDeg: (2 * theta) / DEG,
    sinTheta: (n * lambda) / (2 * d),
    reflection: hkl ? reflectionIndices(hkl, n) : null
  }))
  const nMissing = orders.length + 1
  return { orders, firstMissing: { n: nMissing, sinTheta: (nMissing * lambda) / (2 * d) } }
}

/** Aggancia θ al θ_n più vicino se dista meno di `NUMERICS.snapDeg`. */
export function snapTheta(thetaDeg: number, d: number, lambda: number): number {
  for (const o of braggOrders(d, lambda)) {
    const t = o.theta / DEG
    if (Math.abs(t - thetaDeg) <= NUMERICS.snapDeg) return t
  }
  return thetaDeg
}

/** «(200)», «(400)»; con un indice a due cifre separa con spazi: «(10 0 0)». */
export function formatHkl(hkl: Vec3): string {
  const parts = hkl.map((h) => (h < 0 ? `${-h}̄` : String(h)))
  return `(${hkl.some((h) => Math.abs(h) >= 10) ? parts.join(' ') : parts.join('')})`
}

// ─── Scansione θ:2θ ───────────────────────────────────────────────────────────

export interface ScanCurve {
  /** 2θ in gradi. */
  readonly x: Float64Array
  /** Somma reticolare in unità dell'intensità di un piano. */
  readonly y: Float64Array
}

export function scanCurve(d: number, lambda: number, planes: number, samples: number = NUMERICS.scanSamples): ScanCurve {
  const x = new Float64Array(samples + 1)
  const y = new Float64Array(samples + 1)
  for (let i = 0; i <= samples; i++) {
    const tt = (180 * i) / samples
    x[i] = tt
    y[i] = latticeSum1D(planes, (TWO_PI * 2 * d * Math.sin((tt / 2) * DEG)) / lambda)
  }
  return { x, y }
}

// ─── Geometria della figura `bragg` ───────────────────────────────────────────

export interface Pt {
  readonly x: number
  readonly y: number
}

export interface BraggGeometry {
  readonly C: Pt
  readonly D: Pt
  readonly E: Pt
  readonly F: Pt
  /** Direzione del fascio incidente (verso destra e verso il basso, y in su). */
  readonly uIn: Pt
  /** Direzione del fascio diffuso. */
  readonly uOut: Pt
}

/**
 * Coordinate con y verso l'alto: C sul primo piano (origine), E sul secondo, CE = d.
 * D e F sono i piedi delle perpendicolari da C al raggio B prima e dopo E (r. 1636–1646):
 * DE = EF = d sinθ.
 */
export function braggGeometry(thetaDeg: number, d: number): BraggGeometry {
  const t = thetaDeg * DEG
  const c = Math.cos(t)
  const s = Math.sin(t)
  const E = { x: 0, y: -d }
  const uIn = { x: c, y: -s }
  const uOut = { x: c, y: s }
  const ds = d * s
  return {
    C: { x: 0, y: 0 },
    E,
    D: { x: E.x - ds * uIn.x, y: E.y - ds * uIn.y },
    F: { x: E.x + ds * uOut.x, y: E.y + ds * uOut.y },
    uIn,
    uOut
  }
}

// ─── Tubo a raggi X ───────────────────────────────────────────────────────────

export interface TubeLine {
  readonly id: XrayLineId
  readonly lambda: number
  readonly energyKeV: number
  readonly relativeIntensity: number
}

export interface TubeSpectrum {
  /** λ in Å. */
  readonly x: Float64Array
  /** √I (u. arb.), come nella figura `spettro_x` della dispensa. */
  readonly y: Float64Array
  readonly lambdaMin: number
  readonly linesPresent: boolean
  /** Soglia usata (keV): energia di legame K (Cu) oppure E_Kβ come limite inferiore (Mo). */
  readonly thresholdKeV: number
  /** Vero se la soglia è quella della dispensa (Cu, 8,98 keV). */
  readonly thresholdKnown: boolean
  readonly lines: readonly TubeLine[]
  /** Altezza (in √I) della riga Kα1 sopra il continuo, 0 se assente. */
  readonly lineAmplitude: number
}

/** Larghezza (σ, Å) delle righe disegnate: strette ma visibili. */
const LINE_SIGMA = 0.008

/**
 * Continuo qualitativo di Kramers, (λ/λ_min − 1)/λ², con l'attenuazione e^{−0,09 λ³} usata
 * nella figura `spettro_x` della dispensa (gen_figs.py). Zero sotto λ_min.
 */
export function continuum(lambda: number, lambdaMin: number): number {
  if (lambda <= lambdaMin) return 0
  return ((lambda / lambdaMin - 1) / (lambda * lambda)) * Math.exp(-0.09 * lambda ** 3)
}

/** Soglia delle righe: K della dispensa per il Cu; per il Mo (non data) il limite inferiore E_Kβ. */
export function lineThreshold(anode: AnodeId): { keV: number; known: boolean } {
  const a = ANODES[anode]
  if (a.kEdgeKeV !== null) return { keV: a.kEdgeKeV, known: true }
  const kb = a.lines.find((l) => l.id === 'Kb')
  return { keV: kb ? kb.energyKeV : Math.max(...a.lines.map((l) => l.energyKeV)), known: false }
}

/** Intensità (u. arb.) della riga Kα1 in funzione della tensione: cresce sopra la soglia (forma qualitativa). */
export function lineStrength(voltageKV: number, thresholdKeV: number): number {
  if (voltageKV <= thresholdKeV) return 0
  return 6 * Math.pow(voltageKV / thresholdKeV - 1, 0.6)
}

/** √I dello spettro alla lunghezza d'onda λ (continuo + righe), come nella figura `spettro_x`. */
export function tubeSqrtIntensityAt(anode: AnodeId, voltageKV: number, lambda: number): number {
  const lambdaMin = xrayTubeMinWavelength(voltageKV)
  const strength = lineStrength(voltageKV, lineThreshold(anode).keV)
  let I = continuum(lambda, lambdaMin)
  if (strength > 0) {
    for (const ln of ANODES[anode].lines) {
      const u = (lambda - ln.lambda) / LINE_SIGMA
      I += (ln.relativeIntensity / 100) * strength * Math.exp(-0.5 * u * u)
    }
  }
  return Math.sqrt(I)
}

export function tubeSpectrum(anode: AnodeId, voltageKV: number, samples: number = NUMERICS.tubeSamples): TubeSpectrum {
  const lambdaMin = xrayTubeMinWavelength(voltageKV)
  const th = lineThreshold(anode)
  const strength = lineStrength(voltageKV, th.keV)
  const lines = ANODES[anode].lines
  const x = new Float64Array(samples + 1)
  const y = new Float64Array(samples + 1)
  for (let i = 0; i <= samples; i++) {
    const l = (NUMERICS.tubeLambdaMax * i) / samples
    x[i] = l
    y[i] = tubeSqrtIntensityAt(anode, voltageKV, l)
  }
  const ka1 = lines.find((l) => l.id === 'Ka1')
  const lineAmplitude = strength > 0 && ka1 ? tubeSqrtIntensityAt(anode, voltageKV, ka1.lambda) : 0
  return {
    x,
    y,
    lambdaMin,
    linesPresent: strength > 0,
    thresholdKeV: th.keV,
    thresholdKnown: th.known,
    lines,
    lineAmplitude
  }
}

/** Fondo scala comune dello spettro: il picco più alto fra Cu e Mo a 50 kV (punte delle righe comprese). */
export function tubeAxisMax(): number {
  let m = 0
  for (const a of ['Cu', 'Mo'] as const) {
    const s = tubeSpectrum(a, 50)
    for (let i = 0; i < s.y.length; i++) m = Math.max(m, s.y[i])
    for (const ln of s.lines) m = Math.max(m, tubeSqrtIntensityAt(a, 50, ln.lambda))
  }
  return m
}

/** Moseley: E_Kα ≃ 10,2 eV·(Z−1)² (r. 1505) e la λ corrispondente. */
export function moseley(z: number): { energyKeV: number; lambda: number } {
  const energyKeV = moseleyKalphaEnergyKeV(z)
  return { energyKeV, lambda: photonWavelength(energyKeV) }
}

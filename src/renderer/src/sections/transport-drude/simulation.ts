/**
 * Gas di elettroni di Drude in 2D (dispensa §3.2.1–3.2.2), in unità «di scena»:
 * lunghezze in larghezze di riquadro, tempi in secondi d'animazione.
 * - Fra due urti ogni elettrone accelera con a = −e𝓔/m (qui lungo +x: il campo punta verso −x).
 * - In ogni intervallo dt urta con probabilità 1 − e^{−dt/τ}; dopo l'urto riparte con una
 *   velocità termica casuale, senza memoria del campo.
 * - Accanto all'insieme simulato si integra l'equazione media d⟨v⟩/dt = a − ⟨v⟩/τ:
 *   la media del gas deve seguirla (a meno del rumore statistico).
 * Generatore pseudo-casuale con seme fisso: la scena è riproducibile.
 */

export interface DrudeSimParams {
  /** τ in secondi d'animazione. */
  readonly tauVis: number
  /** Velocità termica quadratica media in riquadri/s. */
  readonly vthVis: number
  /** Accelerazione lungo +x in riquadri/s² (0 a campo spento). */
  readonly accelVis: number
}

export interface FlightRecord {
  readonly x: number
  readonly y: number
}

export class DrudeGas {
  readonly count: number
  readonly width: number
  readonly height: number
  readonly x: Float64Array
  readonly y: Float64Array
  readonly vx: Float64Array
  readonly vy: Float64Array
  /** Tempo dall'ultimo urto, in secondi di scena. */
  readonly age: Float64Array
  /** Tempo di scena totale. */
  time = 0
  /** Soluzione dell'equazione media di Drude, ⟨v_x⟩ del modello. */
  modelVx = 0
  /** Storia di ⟨v_x⟩ simulata e del modello: tempo, media simulata, modello. */
  readonly history: { t: number; sim: number; model: number }[] = []
  /** Istanti di accensione o spegnimento del campo (tempo di scena) e nuovo stato. */
  readonly switches: { t: number; on: boolean }[] = []
  /** Durate dei voli liberi conclusi, in unità di τ (al momento dell'urto). */
  readonly flights: number[] = []
  /** Traccia dell'elettrone marcato (indice 0) e punti d'urto. */
  readonly trail: FlightRecord[] = []
  readonly collisions: FlightRecord[] = []
  private seed: number
  private flightCursor = 0
  private lastAccelOn = false

  constructor(count = 1500, width = 1.7, height = 1, seed = 20261130) {
    this.count = count
    this.width = width
    this.height = height
    this.seed = seed
    this.x = new Float64Array(count)
    this.y = new Float64Array(count)
    this.vx = new Float64Array(count)
    this.vy = new Float64Array(count)
    this.age = new Float64Array(count)
  }

  /** Numero pseudo-casuale in [0, 1) (mulberry32). */
  random(): number {
    let t = (this.seed = (this.seed + 0x6d2b79f5) | 0)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  /** Normale standard (Box–Muller). */
  gaussian(): number {
    const u = Math.max(1e-12, this.random())
    const v = this.random()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }

  /** Posizioni uniformi e velocità termiche: ⟨v²⟩ = v_th² in 2D (σ = v_th/√2 per componente). */
  reset(p: DrudeSimParams): void {
    const s = p.vthVis / Math.SQRT2
    for (let i = 0; i < this.count; i++) {
      this.x[i] = this.random() * this.width
      this.y[i] = this.random() * this.height
      this.vx[i] = s * this.gaussian()
      this.vy[i] = s * this.gaussian()
      this.age[i] = 0
    }
    this.time = 0
    this.modelVx = 0
    this.history.length = 0
    this.switches.length = 0
    this.flights.length = 0
    this.trail.length = 0
    this.collisions.length = 0
    this.lastAccelOn = p.accelVis !== 0
  }

  /** Media di v_x sull'insieme. */
  meanVx(): number {
    let sum = 0
    for (let i = 0; i < this.count; i++) sum += this.vx[i]
    return sum / this.count
  }

  /** Avanza di dt secondi di scena (suddiviso in passi ≤ τ/20). */
  step(dt: number, p: DrudeSimParams): void {
    const on = p.accelVis !== 0
    if (on !== this.lastAccelOn) {
      this.switches.push({ t: this.time, on })
      this.lastAccelOn = on
    }
    const nSub = Math.max(1, Math.ceil(dt / (p.tauVis / 20)))
    const h = dt / nSub
    const pCollide = 1 - Math.exp(-h / p.tauVis)
    const s = p.vthVis / Math.SQRT2
    for (let k = 0; k < nSub; k++) {
      for (let i = 0; i < this.count; i++) {
        if (this.random() < pCollide) {
          if (this.flights.length < 6000) this.flights.push(this.age[i] / p.tauVis)
          else this.flights[this.flightCursor++ % 6000] = this.age[i] / p.tauVis
          if (i === 0) this.collisions.push({ x: this.x[0], y: this.y[0] })
          this.vx[i] = s * this.gaussian()
          this.vy[i] = s * this.gaussian()
          this.age[i] = 0
        } else {
          this.vx[i] += p.accelVis * h
        }
        this.age[i] += h
        this.x[i] += this.vx[i] * h
        this.y[i] += this.vy[i] * h
        // bordi: periodico in x (la deriva non accumula cariche), riflettente in y
        if (this.x[i] < 0) this.x[i] += this.width
        else if (this.x[i] >= this.width) this.x[i] -= this.width
        if (this.y[i] < 0) {
          this.y[i] = -this.y[i]
          this.vy[i] = -this.vy[i]
        } else if (this.y[i] > this.height) {
          this.y[i] = 2 * this.height - this.y[i]
          this.vy[i] = -this.vy[i]
        }
      }
      // equazione media, risolta esattamente sul passo: ⟨v⟩ → aτ con costante di tempo τ
      const target = p.accelVis * p.tauVis
      this.modelVx = target + (this.modelVx - target) * Math.exp(-h / p.tauVis)
      this.time += h
      this.trail.push({ x: this.x[0], y: this.y[0] })
    }
    if (this.trail.length > 900) this.trail.splice(0, this.trail.length - 900)
    if (this.collisions.length > 40) this.collisions.splice(0, this.collisions.length - 40)
    this.history.push({ t: this.time, sim: this.meanVx(), model: this.modelVx })
    const keep = this.time - 12 * p.tauVis - 2
    while (this.history.length > 2 && this.history[0].t < keep) this.history.shift()
    while (this.switches.length > 0 && this.switches[0].t < keep) this.switches.shift()
  }
}

/** Istogramma normalizzato dei voli: densità per unità di t/τ su [0, xMax]. */
export function flightHistogram(flights: readonly number[], bins: number, xMax: number): Float64Array {
  const out = new Float64Array(bins)
  if (flights.length === 0) return out
  const w = xMax / bins
  for (const f of flights) {
    const b = Math.floor(f / w)
    if (b >= 0 && b < bins) out[b] += 1
  }
  for (let b = 0; b < bins; b++) out[b] /= flights.length * w
  return out
}

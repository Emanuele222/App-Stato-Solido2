/**
 * Manifest della sezione «Laue ed Ewald» (dispensa «Struttura cristallina» §13,
 * r. 2048–2309, r. 2391–2448, esercizio E28 r. 3446–3450).
 * Unità: lunghezze in Å, vettori d'onda in Å⁻¹, angoli in gradi nella UI (radianti in physics/).
 */
import type { AnodeId, XrayLineId } from '../../physics'

export type ViewId = 'ewald' | 'sum'

export type EwaldMode = 'mono' | 'laue' | 'powder'

export type Lattice2DId = 'square' | 'rectangular' | 'hexagonal' | 'oblique'

export interface Lattice2DPreset {
  readonly id: Lattice2DId
  readonly label: string
  /** Rapporto |a₂|/|a₁|. */
  readonly ratio: number
  /** Angolo φ tra a₁ e a₂ in gradi. */
  readonly phiDeg: number
}

export const PRESETS_2D: readonly Lattice2DPreset[] = [
  { id: 'square', label: 'Quadrato', ratio: 1, phiDeg: 90 },
  { id: 'rectangular', label: 'Rettangolare (b = 0,60 a)', ratio: 0.6, phiDeg: 90 },
  { id: 'hexagonal', label: 'Esagonale (120°)', ratio: 1, phiDeg: 120 },
  {
    id: 'oblique',
    label: 'Obliquo (0,4; 0,9) a',
    ratio: Math.hypot(0.4, 0.9),
    phiDeg: (Math.atan2(0.9, 0.4) * 180) / Math.PI
  }
]

export interface LambdaPreset {
  readonly id: string
  readonly label: string
  readonly lambda: number
  readonly anode?: AnodeId
  readonly line?: XrayLineId
}

/**
 * Righe caratteristiche da `physics/diffraction.ts` (Cu Kα₁ = 1,5406 Å, Mo Kα₁ = 0,7093 Å)
 * più un caso dimostrativo oltre il limite di Bragg/Ewald (λ > 2d_max, nessun riflesso).
 * Con a = 4,00 Å e Cu Kα₁ (1,5406 Å), il raggio di Ewald in unità reciproche vale
 * a/λ ≈ 2,60, come nella figura `ewald` della dispensa.
 */
export const LAMBDA_PRESETS: readonly LambdaPreset[] = [
  { id: 'cuKa1', label: 'Cu Kα₁ · 1,5406 Å', lambda: 1.5406, anode: 'Cu', line: 'Ka1' },
  { id: 'cuKb', label: 'Cu Kβ · 1,3922 Å', lambda: 1.39222, anode: 'Cu', line: 'Kb' },
  { id: 'moKa1', label: 'Mo Kα₁ · 0,7093 Å', lambda: 0.7093, anode: 'Mo', line: 'Ka1' },
  { id: 'beyondLimit', label: 'λ > 2dₘₐₓ (8,5 Å)', lambda: 8.5 }
]

export const INITIAL_LATTICE_2D: Lattice2DId = 'square'
export const INITIAL_MODE: EwaldMode = 'mono'

export const A_PARAM = {
  min: 2.0,
  max: 5.0,
  step: 0.05,
  initial: 4.0,
  digits: 2
} as const

export const LAMBDA_PARAM = {
  min: 0.5,
  max: 9.0,
  step: 0.0001,
  keyStep: 0.05,
  initial: 1.5406,
  digits: 4
} as const

export const LAUE_MIN_PARAM = {
  min: 0.5,
  max: 4.5,
  step: 0.05,
  initial: 1.2,
  digits: 2
} as const

export const LAUE_MAX_PARAM = {
  min: 0.7,
  max: 9.0,
  step: 0.05,
  initial: 2.2,
  digits: 2
} as const

export const ANGLE_PARAM = {
  min: -180,
  max: 180,
  step: 0.2,
  initial: 0,
  digits: 1
} as const

/**
 * Direzione del fascio incidente (gradi): in Monocromatico e Laue entra dall'alto a sinistra
 * (−58°) così il reticolo quadrato a 0,0° è allineato agli assi con 0 riflessi e una piccola
 * rotazione (+2,8°) accende esattamente G = (1, 1), come nella figura `ewald`.
 * In Polveri (tutte le orientazioni) il fascio è orizzontale (0°), come in `polveri_ewald`.
 */
export const INCIDENT_ANGLE_DEG = -58
export const POWDER_INCIDENT_ANGLE_DEG = 0

export const KG_PARAM = {
  min: 0,
  max: 2.5,
  step: 0.01,
  initial: 1.0,
  digits: 2
} as const

export const N_PARAM = {
  min: 2,
  max: 24,
  step: 1,
  initial: 10,
  digits: 0
} as const

export interface KgPreset {
  readonly id: string
  readonly label: string
  readonly valueForN: (n: number) => number
}

export const KG_PRESETS: readonly KgPreset[] = [
  { id: 'peak1', label: 'K = G (massimo = N²)', valueForN: () => 1.0 },
  { id: 'halfPeak', label: 'K = (1 + 1/2N)G (≈ 0,41 N²)', valueForN: (n) => 1 + 1 / (2 * n) },
  { id: 'firstZero', label: 'K = (1 + 1/N)G (primo zero)', valueForN: (n) => 1 + 1 / n },
  { id: 'cancel', label: 'K = 1,25 G (cancellazione)', valueForN: () => 1.25 },
  { id: 'peak2', label: 'K = 2 G (2° ordine)', valueForN: () => 2.0 }
]

export const NUMERICS = {
  sumSamples: 900,
  waveSamples: 320,
  lauePolygonSteps: 96,
  maxReflectionsDisplay: 80
} as const

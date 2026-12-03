/**
 * Manifest della sezione «Il reticolo reciproco» (dispensa «Struttura cristallina» §13,
 * r. 1762–2047): preset dei reticoli 2D, limiti delle maniglie, indici (h, k), reticoli 3D.
 * Lunghezze in Å, vettori d'onda in Å⁻¹.
 */
import type { Vec2 } from '../../physics/lattice'

export type ViewId = 'planes' | 'cubic'

export type Cubic3DId = 'sc' | 'fcc' | 'bcc'

export interface Lattice2DPreset {
  readonly id: string
  readonly label: string
  readonly a1: Vec2
  readonly a2: Vec2
}

const A_HEX = 3.5
const A_OBL = 4

/**
 * Preset 2D:
 * - rettangolare con |a₁| = a > |a₂| = b (figura `reciproco_rett`, r. 1867–1870): le proporzioni si invertono;
 * - quadrato;
 * - esagonale con a₁, a₂ a 120° (eq. `hex`, r. 889): il reciproco è esagonale ruotato di 30°;
 * - obliquo della figura `reciproco`: a₁ = (1, 0), a₂ = (0,4; 0,9) in unità di a.
 */
export const PRESETS_2D: readonly Lattice2DPreset[] = [
  { id: 'rect', label: 'Rettangolare, a = 4,00 Å > b = 2,40 Å', a1: [4, 0], a2: [0, 2.4] },
  { id: 'square', label: 'Quadrato, a = 3,50 Å', a1: [3.5, 0], a2: [0, 3.5] },
  {
    id: 'hex',
    label: 'Esagonale, a₁ e a₂ a 120°',
    a1: [A_HEX, 0],
    a2: [-A_HEX / 2, (A_HEX * Math.sqrt(3)) / 2]
  },
  { id: 'oblique', label: 'Obliquo della figura: a₂ = (0,4; 0,9) a', a1: [A_OBL, 0], a2: [0.4 * A_OBL, 0.9 * A_OBL] }
]

export const INITIAL_PRESET = PRESETS_2D[0]
/** All'apertura: G = (1, 0). */
export const INITIAL_HK: Vec2 = [1, 0]

/** Limiti delle maniglie: |aᵢ| in Å e angolo φ fra a₁ e a₂ (gradi), così il reciproco resta nella vista. */
export const DRAG_LIMITS = { minLength: 2.2, maxLength: 6, minAngleDeg: 30, maxAngleDeg: 150 } as const

/** Indici (h, k) scelti con i contatori. */
export const HK_RANGE = { min: -4, max: 4 } as const

/** Strumento «Densità come somma di onde»: gusci di G da 0 a 5. */
export const SHELLS = { min: 0, max: 5, initial: 2 } as const

/** Larghezza della gaussiana di ogni atomo, in unità del vettore primitivo più corto. */
export const ATOM_SIGMA_FRACTION = 0.13

/** Finestre di base: diretto in Å, reciproco in Å⁻¹ (centrate nell'origine). */
export const WINDOWS = {
  direct: { half: 7 },
  reciprocal: { half: 4.2 }
} as const

export const CUBIC_OPTIONS: readonly { readonly id: Cubic3DId; readonly label: string }[] = [
  { id: 'sc', label: 'SC' },
  { id: 'fcc', label: 'FCC' },
  { id: 'bcc', label: 'BCC' }
]

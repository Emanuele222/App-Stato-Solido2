/**
 * Manifest della sezione «Zone di Brillouin» (dispensa «Struttura cristallina» §13,
 * r. 2310–2390; §5 r. 392–431; esercizio E33 r. 3497–3503).
 * Unità: lunghezze in Å, vettori d'onda in Å⁻¹, aree reciproche in Å⁻², volumi in Å⁻³.
 */
import type { Vec2 } from '../../physics/lattice'

export type ViewId = 'zones2d' | 'bz3d'

export type Lattice2DId = 'square' | 'rectangular' | 'hexagonal' | 'oblique'

export type Lattice3DId = 'fcc' | 'bcc' | 'sc'

export interface Lattice2DPreset {
  readonly id: Lattice2DId
  readonly label: string
  /** Rapporto |a₂|/|a₁|. */
  readonly ratio: number
  /** Angolo φ tra a₁ e a₂ in gradi (tabella r. 553–565). */
  readonly phiDeg: number
}

/**
 * Quattro reticoli 2D richiesti dall'incarico (quadrato, rettangolare, esagonale, obliquo).
 * Rettangolare (b/a = 0,60) e obliquo (a₂ = (0,4; 0,9) a, della figura `reciproco`)
 * riprendono le proporzioni della sezione «Il reticolo reciproco».
 */
export const PRESETS_2D: readonly Lattice2DPreset[] = [
  { id: 'square', label: 'Quadrato (E33)', ratio: 1, phiDeg: 90 },
  { id: 'rectangular', label: 'Rettangolare (b = 0,60 a)', ratio: 0.6, phiDeg: 90 },
  { id: 'hexagonal', label: 'Esagonale (120°)', ratio: 1, phiDeg: 120 },
  {
    id: 'oblique',
    label: 'Obliquo (0,4; 0,9) a',
    ratio: Math.hypot(0.4, 0.9),
    phiDeg: (Math.atan2(0.9, 0.4) * 180) / Math.PI
  }
]

export const INITIAL_LATTICE_2D: Lattice2DId = 'square'

export const A_PARAM = {
  min: 2.0,
  max: 5.0,
  step: 0.05,
  initial: 3.0,
  digits: 2
} as const

export const SHELLS_PARAM = {
  min: 1,
  max: 4,
  step: 1,
  initial: 3
} as const

/**
 * All'apertura: reticolo quadrato con 3 gusci e k nella 2ª zona (|k_x| > π/a, |k_x| + |k_y| < 2π/a),
 * lontano dai bordi così si vede subito l'indice 2 e si può trascinare verso il piano di Bragg o ripiegare.
 */
export const INITIAL_K_IN_PI_OVER_A: Vec2 = [1.28, 0.3]

export const INITIAL_LATTICE_3D: Lattice3DId = 'fcc'

export const LATTICE_3D_OPTIONS: readonly { readonly id: Lattice3DId; readonly label: string }[] = [
  { id: 'fcc', label: 'FCC' },
  { id: 'bcc', label: 'BCC' },
  { id: 'sc', label: 'SC' }
]

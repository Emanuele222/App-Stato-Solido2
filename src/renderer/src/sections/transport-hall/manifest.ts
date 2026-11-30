/**
 * Manifest della sezione «Effetto Hall» (dispense Riva, cap. 3, §3.2.4).
 */
import type { QuantityId } from '../../ui/theme'

export type HallParamId = 'currentA' | 'fieldT'
export type HallParams = Readonly<Record<HallParamId, number>>

export interface HallParamSpec {
  readonly id: HallParamId
  readonly symbol: string
  readonly quantity: QuantityId
  readonly unit: string
  readonly min: number
  readonly max: number
  readonly step: number
  readonly digits: number
}

export const HALL_PARAMS: readonly HallParamSpec[] = [
  { id: 'currentA', symbol: 'I', quantity: 'sigma', unit: 'A', min: 0, max: 5, step: 0.05, digits: 2 },
  { id: 'fieldT', symbol: 'B', quantity: 'B', unit: 'T', min: 0, max: 3, step: 0.05, digits: 2 }
]

/** Esempio della dispensa: lastra di Cu da 1 mm, I = 1 A, B = 1 T ⇒ |V_H| ≈ 74 nV. */
export const INITIAL_PARAMS: HallParams = { currentA: 1, fieldT: 1 }

export const SCENE = {
  /** Larghezza w e spessore t della lastra (esempio della dispensa: t = 1 mm), in m. */
  slabWidthM: 0.01,
  slabThicknessM: 1e-3,
  /** Portatori disegnati. */
  carriers: 46,
  /** Tempo di scena con cui si forma il campo di Hall (s). */
  buildupVis: 1.6,
  /** Pendenza iniziale delle traiettorie in scena (deviazione ingrandita). */
  initialSlope: 0.55
} as const

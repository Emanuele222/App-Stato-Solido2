/**
 * Manifest della sezione «Gas di Fermi e Fermi–Dirac» (dispense Riva, cap. 3, §§3.3–3.4).
 */
import type { QuantityId } from '../../ui/theme'

export type FermiGasMode = 'distribution' | 'heat'

export interface FermiParamSpec {
  readonly id: 'temperatureK'
  readonly symbol: string
  readonly quantity: QuantityId
  readonly unit: string
  readonly min: number
  readonly max: number
  readonly step: number
  readonly digits: number
}

/** T fino a 40 000 K: valori irrealistici per un solido, servono a vedere il gradino sciogliersi. */
export const TEMPERATURE_PARAM: FermiParamSpec = {
  id: 'temperatureK',
  symbol: 'T',
  quantity: 'T',
  unit: 'K',
  min: 0,
  max: 40000,
  step: 50,
  digits: 0
}

export const INITIAL_TEMPERATURE_K = 6000

/** Scorciatoie di temperatura: ambiente e frazioni di T_F. */
export const QUICK_TEMPERATURES: readonly { readonly id: string; readonly kind: 'abs' | 'tf'; readonly value: number }[] = [
  { id: 'room', kind: 'abs', value: 300 },
  { id: 'tf10', kind: 'tf', value: 0.1 },
  { id: 'tf4', kind: 'tf', value: 0.25 }
]

export const SCENE = {
  /** Stati per raggio di Fermi nella sezione dello spazio k (schematico). */
  statesPerKF: 9,
  /** Estensione del disegno in unità di k_F. */
  kExtent: 1.55,
  /** Asse energie del grafico della distribuzione, in E_F. */
  eMax: 2,
  /** Punti dei grafici. */
  samples: 241,
  /** Asse T/T_F del grafico del calore specifico. */
  heatTMax: 1
} as const

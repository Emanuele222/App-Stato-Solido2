/**
 * Manifest della sezione «Drude: urti e legge di Ohm»
 * (dispense Riva, cap. 3, §§3.2.1–3.2.2): parametri, preset e scelte di scena.
 */
import type { QuantityId } from '../../ui/theme'

export type DrudeParamId = 'tauFs' | 'fieldVm' | 'temperatureK'
export type DrudeParams = Readonly<Record<DrudeParamId, number>>

export interface DrudeParamSpec {
  readonly id: DrudeParamId
  readonly symbol: string
  readonly quantity: QuantityId
  readonly unit: string
  readonly min: number
  readonly max: number
  readonly step: number
  readonly digits: number
}

export const DRUDE_PARAMS: readonly DrudeParamSpec[] = [
  { id: 'tauFs', symbol: '\\tau', quantity: 'tau', unit: 'fs', min: 2, max: 60, step: 0.5, digits: 1 },
  { id: 'fieldVm', symbol: '\\mathcal{E}', quantity: 'Efield', unit: 'V/m', min: 0, max: 2, step: 0.05, digits: 2 },
  { id: 'temperatureK', symbol: 'T', quantity: 'T', unit: 'K', min: 20, max: 600, step: 5, digits: 0 }
]

/** Rame a temperatura ambiente (§3.2.2: τ ≈ 2,5·10⁻¹⁴ s; 𝓔 = 1 V/m dà v_d ≈ 4,4 mm/s). */
export const INITIAL_PARAMS: DrudeParams = { tauFs: 25, fieldVm: 1, temperatureK: 300 }

export const SCENE = {
  /** Elettroni simulati (per la media) e disegnati. */
  simulated: 1500,
  drawn: 90,
  /** Riquadro di scena: larghezza in unità d'altezza. */
  boxWidth: 1.7,
  /** τ di scena per τ = 25 fs (secondi d'animazione); scala lineare con τ. */
  tauVisAt25fs: 0.32,
  /** v_th di scena a 300 K (riquadri/s); scala come √T. */
  vthVisAt300K: 0.42,
  /** Ingrandimento della deriva nella scena (dichiarato a schermo). */
  driftMagnification: 1e7,
  /** Rapporto massimo v_d/v_th mostrato in scena (oltre, si tronca e lo si dice). */
  maxVisualDriftRatio: 1.4,
  /** Finestra del grafico della deriva, in unità di τ. */
  historyTaus: 8,
  /** Istogramma dei voli: intervalli e limite in unità di τ. */
  histBins: 16,
  histMax: 4
} as const

/**
 * Modello della sezione «Drude»: grandezze reali (SI) dai parametri e
 * corrispondenza con le unità di scena del gas simulato.
 */
import {
  drudeConductivity,
  drudeDriftSpeed,
  meanFreePath,
  thermalSpeed,
  type TransportMetal
} from '../../physics/transport'
import { SCENE, type DrudeParams } from './manifest'
import type { DrudeSimParams } from './simulation'

export interface DrudeModel {
  readonly metal: TransportMetal
  readonly tauS: number
  /** Velocità di deriva reale (m/s) per il campo del cursore (anche a campo spento in scena). */
  readonly driftSpeed: number
  readonly conductivity: number
  readonly resistivity: number
  /** Densità di corrente a regime con il campo acceso (A/m²). */
  readonly currentDensity: number
  readonly thermalSpeed: number
  readonly meanFreePath: number
  readonly driftOverThermal: number
  /** Parametri del gas di scena. */
  readonly sim: DrudeSimParams
  /** v_d/v_th mostrato in scena e vero se troncato. */
  readonly visualDriftRatio: number
  readonly visualClamped: boolean
  /** Converte una velocità di scena (riquadri/s) in m/s reali di deriva. */
  readonly visToRealDrift: number
}

export function buildDrudeModel(params: DrudeParams, metal: TransportMetal, fieldOn: boolean): DrudeModel {
  const tauS = params.tauFs * 1e-15
  const driftSpeed = drudeDriftSpeed(tauS, params.fieldVm)
  const conductivity = drudeConductivity(metal.densityM3, tauS)
  const vth = thermalSpeed(params.temperatureK)
  const ratio = driftSpeed / vth
  const rawVisual = ratio * SCENE.driftMagnification
  const visualDriftRatio = Math.min(rawVisual, SCENE.maxVisualDriftRatio)
  const tauVis = SCENE.tauVisAt25fs * (params.tauFs / 25)
  const vthVis = SCENE.vthVisAt300K * Math.sqrt(params.temperatureK / 300)
  const vdVis = visualDriftRatio * vthVis
  const accel = tauVis > 0 ? vdVis / tauVis : 0
  // velocità di scena → m/s reali: v_d(scena) corrisponde a v_d reale
  const visToRealDrift = vdVis > 0 ? driftSpeed / vdVis : vth / (SCENE.driftMagnification * vthVis)
  return {
    metal,
    tauS,
    driftSpeed,
    conductivity,
    resistivity: 1 / conductivity,
    currentDensity: conductivity * params.fieldVm,
    thermalSpeed: vth,
    meanFreePath: meanFreePath(vth, tauS),
    driftOverThermal: ratio,
    sim: { tauVis, vthVis, accelVis: fieldOn ? accel : 0 },
    visualDriftRatio,
    visualClamped: rawVisual > SCENE.maxVisualDriftRatio,
    visToRealDrift
  }
}

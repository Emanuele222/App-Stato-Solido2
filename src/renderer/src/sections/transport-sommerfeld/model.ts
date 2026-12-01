/**
 * Modello della sezione «Trasporto di Sommerfeld»: traslazione della sfera,
 * cammino libero, conducibilità termica e bilancio Drude contro Sommerfeld.
 */
import {
  drudeConductivity,
  drudeDriftSpeed,
  drudeElectronicHeatCapacity,
  drudeThermalConductivity,
  fermiSphereShift,
  fermiTemperature,
  fermiVelocity,
  fermiWavevector,
  LORENZ_DRUDE,
  LORENZ_SOMMERFELD,
  meanFreePath,
  sommerfeldElectronicHeatCapacity,
  sommerfeldThermalConductivity,
  thermalSpeed,
  type TransportMetal
} from '../../physics/transport'
import { SCENE, type SommerfeldParams } from './manifest'

export interface ComparisonRow {
  readonly id: 'c' | 'v2' | 'cv2' | 'ell' | 'kappa' | 'L'
  readonly drude: number
  readonly sommerfeld: number
}

export interface SommerfeldModel {
  readonly metal: TransportMetal
  readonly tauS: number
  readonly kF: number
  readonly vF: number
  readonly TF: number
  readonly shift: number
  readonly shiftOverKF: number
  readonly visualShift: number
  readonly visualClamped: boolean
  readonly driftSpeed: number
  readonly conductivity: number
  readonly meanFreePathF: number
  readonly kappa: number
  readonly lorenz: number
  /** Larghezza della buccia termica in k, in unità di k_F: (k_BT/E_F)/2 per lato. */
  readonly thermalShell: number
  readonly rows: readonly ComparisonRow[]
}

export function buildSommerfeldModel(p: SommerfeldParams, metal: TransportMetal): SommerfeldModel {
  const n = metal.densityM3
  const tauS = p.tauFs * 1e-15
  const T = p.temperatureK
  const kF = fermiWavevector(n)
  const vF = fermiVelocity(n)
  const TF = fermiTemperature(n)
  const shift = fermiSphereShift(p.fieldVm, tauS)
  const shiftOverKF = shift / kF
  const raw = shiftOverKF * SCENE.shiftMagnification
  const vth = thermalSpeed(T)
  const cD = drudeElectronicHeatCapacity(n)
  const cS = sommerfeldElectronicHeatCapacity(n, T)
  const kappaD = drudeThermalConductivity(n, tauS, T)
  const kappaS = sommerfeldThermalConductivity(n, tauS, T)
  const sigma = drudeConductivity(n, tauS)
  return {
    metal,
    tauS,
    kF,
    vF,
    TF,
    shift,
    shiftOverKF,
    visualShift: Math.min(raw, SCENE.maxVisualShift),
    visualClamped: raw > SCENE.maxVisualShift,
    driftSpeed: drudeDriftSpeed(tauS, p.fieldVm),
    conductivity: sigma,
    meanFreePathF: meanFreePath(vF, tauS),
    kappa: kappaS,
    lorenz: kappaS / (sigma * T),
    thermalShell: T / TF / 2,
    rows: [
      { id: 'c', drude: cD, sommerfeld: cS },
      { id: 'v2', drude: vth * vth, sommerfeld: vF * vF },
      { id: 'cv2', drude: cD * vth * vth, sommerfeld: cS * vF * vF },
      { id: 'ell', drude: meanFreePath(vth, tauS), sommerfeld: meanFreePath(vF, tauS) },
      { id: 'kappa', drude: kappaD, sommerfeld: kappaS },
      { id: 'L', drude: LORENZ_DRUDE, sommerfeld: LORENZ_SOMMERFELD }
    ]
  }
}

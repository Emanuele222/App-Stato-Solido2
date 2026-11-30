/**
 * Modello della sezione «Effetto Hall»: grandezze reali dalla dispensa (§3.2.4).
 */
import { cyclotronFrequency, drudeRelaxationTime, hallCoefficient, hallVoltage, type TransportMetal } from '../../physics/transport'
import { SCENE, type HallParams } from './manifest'

export interface HallModel {
  readonly metal: TransportMetal
  /** R_H del gas di elettroni liberi, −1/ne (m³/C). */
  readonly rhTheory: number
  /** R_H usato in scena: −1/ne, o +1/ne con portatori positivi ipotetici. */
  readonly rhScene: number
  /** Valori misurati (m³/C) o null. */
  readonly rhSolid: number | null
  readonly rhLiquid: number | null
  readonly vhTheory: number
  readonly vhMeasured: number | null
  readonly currentDensity: number
  readonly hallField: number
  readonly omegaCTau: number
  readonly tauS: number
}

export function buildHallModel(params: HallParams, metal: TransportMetal, positive: boolean): HallModel {
  const rhTheory = hallCoefficient(metal.densityM3)
  const rhScene = positive ? -rhTheory : rhTheory
  const t = SCENE.slabThicknessM
  const rhSolid = metal.hallSolid === null ? null : metal.hallSolid * 1e-11
  const rhLiquid = metal.hallLiquid === null ? null : metal.hallLiquid * 1e-11
  const currentDensity = params.currentA / (SCENE.slabWidthM * t)
  const tauS = drudeRelaxationTime(metal.densityM3, 1 / metal.resistivityOhmM)
  return {
    metal,
    rhTheory,
    rhScene,
    rhSolid,
    rhLiquid,
    vhTheory: hallVoltage(rhScene, params.currentA, params.fieldT, t),
    vhMeasured: rhSolid === null ? null : hallVoltage(rhSolid, params.currentA, params.fieldT, t),
    currentDensity,
    hallField: rhScene * currentDensity * params.fieldT,
    omegaCTau: cyclotronFrequency(params.fieldT) * tauS,
    tauS
  }
}

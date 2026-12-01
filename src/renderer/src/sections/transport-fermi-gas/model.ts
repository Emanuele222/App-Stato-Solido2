/**
 * Modello della sezione «Gas di Fermi»: grandezze di Fermi del metallo e
 * termodinamica del gas a T (esatta e con lo sviluppo di Sommerfeld).
 */
import {
  exactChemicalPotential,
  exactEnergyPerElectron,
  exactHeatCapacityPerElectron,
  fermiEnergyEv,
  fermiTemperature,
  fermiVelocity,
  fermiWavevector,
  freeElectronGammaMolar,
  sommerfeldChemicalPotential,
  sommerfeldHeatCapacityPerElectron,
  TRANSPORT_METALS,
  type TransportMetal
} from '../../physics/transport'
import { KB_EV_K } from '../../physics/constants'
import { SCENE } from './manifest'

export interface FermiGasModel {
  readonly metal: TransportMetal
  readonly temperatureK: number
  readonly kF: number
  readonly EF: number
  readonly vF: number
  readonly TF: number
  /** t = k_BT/E_F. */
  readonly t: number
  readonly kTEv: number
  /** μ/E_F esatto e dello sviluppo. */
  readonly muExact: number
  readonly muSommerfeld: number
  readonly energyPerElectron: number
  readonly heatCapacityExact: number
  readonly heatCapacityLinear: number
  readonly gammaFree: number
}

export function buildFermiGasModel(metal: TransportMetal, temperatureK: number): FermiGasModel {
  const EF = fermiEnergyEv(metal.densityM3)
  const TF = fermiTemperature(metal.densityM3)
  const t = Math.max(0, temperatureK) / TF
  return {
    metal,
    temperatureK,
    kF: fermiWavevector(metal.densityM3),
    EF,
    vF: fermiVelocity(metal.densityM3),
    TF,
    t,
    kTEv: KB_EV_K * temperatureK,
    muExact: exactChemicalPotential(t),
    muSommerfeld: sommerfeldChemicalPotential(t),
    energyPerElectron: exactEnergyPerElectron(t),
    heatCapacityExact: t > 0 ? exactHeatCapacityPerElectron(t) : 0,
    heatCapacityLinear: sommerfeldHeatCapacityPerElectron(t),
    gammaFree: freeElectronGammaMolar(metal.densityM3, metal.valence) * 1e3
  }
}

let heatCurve: { t: Float64Array; c: Float64Array } | null = null

/** C_el/(N k_B) esatto su 0…T/T_F max (calcolato una volta). */
export function exactHeatCurve(): { t: Float64Array; c: Float64Array } {
  if (heatCurve) return heatCurve
  const n = 61
  const t = new Float64Array(n)
  const c = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    t[i] = (i / (n - 1)) * SCENE.heatTMax
    c[i] = t[i] === 0 ? 0 : exactHeatCapacityPerElectron(t[i])
  }
  heatCurve = { t, c }
  return heatCurve
}

/** γ libero e sperimentale per tutti i metalli (mJ mol⁻¹ K⁻²). */
export function gammaTable(): readonly { readonly id: string; readonly symbol: string; readonly free: number; readonly exp: number }[] {
  return TRANSPORT_METALS.map((m) => ({
    id: m.id,
    symbol: m.symbol,
    free: freeElectronGammaMolar(m.densityM3, m.valence) * 1e3,
    exp: m.gammaExpMJ
  }))
}

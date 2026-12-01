/**
 * Test del modulo di trasporto: numeri di riferimento dalle dispense di C. A. Riva,
 * cap. 3 (Tab. 3.1, Tab. 3.2, esempi numerici dei §§3.2–3.5) e limiti analitici.
 */
import { describe, expect, it } from 'vitest'
import {
  COPPER_BETA_MJ,
  LORENZ_DRUDE,
  LORENZ_SOMMERFELD,
  TRANSPORT_METALS,
  degeneracyPressure,
  dosRatio,
  drudeConductivity,
  drudeDriftSpeed,
  drudeDriftTransient,
  drudeErrorBudget,
  drudeRelaxationTime,
  drudeSurvivalProbability,
  drudeThermalConductivity,
  electronPhononCrossover,
  exactChemicalPotential,
  exactEnergyPerElectron,
  exactHeatCapacityPerElectron,
  fermiDirac,
  fermiDiracDerivative,
  fermiEnergyEv,
  fermiSphereShift,
  fermiTemperature,
  fermiVelocity,
  fermiWavevector,
  freeElectronBulkModulus,
  freeElectronGammaMolar,
  hallCoefficient,
  hallVoltage,
  meanFreePath,
  sommerfeldChemicalPotential,
  sommerfeldEnergyPerElectron,
  sommerfeldHeatCapacityPerElectron,
  sommerfeldThermalConductivity,
  statesWithinSphere,
  thermalSpeed,
  transportMetal,
  uncompensatedFraction,
  wignerSeitzRadiusBohr
} from './transport'

const cu = transportMetal('cu')!
const CU_TAU = 2.5e-14

describe('Drude (§3.2)', () => {
  it('sopravvivenza e^{−t/τ} e tempo medio fra urti τ', () => {
    expect(drudeSurvivalProbability(0, 1)).toBe(1)
    expect(drudeSurvivalProbability(1, 1)).toBeCloseTo(Math.exp(-1), 12)
    // ∫₀^∞ e^{−t/τ} dt = τ (quadratura a trapezi su 0…40τ)
    const tau = 2
    let sum = 0
    const n = 40000
    const h = (40 * tau) / n
    for (let i = 0; i <= n; i++) sum += (i === 0 || i === n ? 0.5 : 1) * drudeSurvivalProbability(i * h, tau)
    expect(sum * h).toBeCloseTo(tau, 4)
  })

  it('τ del rame da σ = 5,96·10⁷ Ω⁻¹m⁻¹ e n = 8,47·10²⁸ m⁻³: ≈ 2,5·10⁻¹⁴ s', () => {
    const tau = drudeRelaxationTime(cu.densityM3, 1 / cu.resistivityOhmM)
    expect(tau).toBeGreaterThan(2.45e-14)
    expect(tau).toBeLessThan(2.55e-14)
    // e tornando indietro si ritrova σ
    expect(drudeConductivity(cu.densityM3, tau) * cu.resistivityOhmM).toBeCloseTo(1, 10)
  })

  it('v_d nel rame per 𝓔 = 1 V/m ≈ 4,4·10⁻³ m/s', () => {
    expect(drudeDriftSpeed(CU_TAU, 1)).toBeCloseTo(4.4e-3, 4)
  })

  it('transitorio della deriva: 0 all’accensione, 1 − 1/e dopo τ, 1 a regime', () => {
    expect(drudeDriftTransient(0, CU_TAU)).toBe(0)
    expect(drudeDriftTransient(CU_TAU, CU_TAU)).toBeCloseTo(1 - Math.exp(-1), 12)
    expect(drudeDriftTransient(50 * CU_TAU, CU_TAU)).toBeCloseTo(1, 12)
  })

  it('v_th a 300 K ≈ 1,2·10⁵ m/s e ℓ = v_th τ ≈ 3 nm nel rame', () => {
    const v = thermalSpeed(300)
    expect(v).toBeGreaterThan(1.15e5)
    expect(v).toBeLessThan(1.2e5)
    const l = meanFreePath(v, CU_TAU)
    expect(l).toBeGreaterThan(2.8e-9)
    expect(l).toBeLessThan(3.0e-9)
  })

  it('numero di Lorenz di Drude (3/2)(k_B/e)² = 1,11·10⁻⁸ W Ω K⁻² ed è indipendente da n, τ, T', () => {
    expect(LORENZ_DRUDE).toBeCloseTo(1.11e-8, 10)
    for (const T of [77, 300, 600]) {
      const L = drudeThermalConductivity(cu.densityM3, CU_TAU, T) / (drudeConductivity(cu.densityM3, CU_TAU) * T)
      expect(L / LORENZ_DRUDE).toBeCloseTo(1, 10)
    }
  })

  it('Hall: R_H = −1/ne per i valori teorici della Tab. 3.1 (10⁻¹¹ m³/C)', () => {
    const expected: Record<string, number> = { na: -23.6, cu: -7.4, ag: -10.7, au: -10.6, be: -2.5, zn: -4.7, al: -3.5 }
    for (const [id, value] of Object.entries(expected)) {
      const m = transportMetal(id)!
      expect(hallCoefficient(m.densityM3) / 1e-11).toBeCloseTo(value, 0)
    }
  })

  it('Hall: lastra di Cu da 1 mm con I = 1 A e B = 1 T dà |V_H| ≈ 74 nV', () => {
    const vh = hallVoltage(hallCoefficient(cu.densityM3), 1, 1, 1e-3)
    expect(vh).toBeLessThan(0)
    expect(Math.abs(vh) / 1e-9).toBeCloseTo(74, 0)
  })

  it('Be e Zn: R_H positivo nel solido, negativo nel liquido (Tab. 3.1)', () => {
    for (const id of ['be', 'zn']) {
      const m = transportMetal(id)!
      expect(m.hallSolid!).toBeGreaterThan(0)
      expect(m.hallLiquid!).toBeLessThan(0)
    }
  })

  it('r_s del potassio = 4,86 a₀ (§3.1.1)', () => {
    expect(wignerSeitzRadiusBohr(1.4e28)).toBeCloseTo(4.86, 1)
  })
})

describe('Gas di Fermi a T = 0 (§3.3)', () => {
  it('Tab. 3.2: k_F, E_F, T_F, v_F dei cinque metalli', () => {
    const tab: Record<string, [number, number, number, number]> = {
      na: [0.92, 3.2, 3.8, 1.07],
      k: [0.75, 2.1, 2.5, 0.86],
      cu: [1.36, 7.0, 8.2, 1.57],
      ag: [1.2, 5.5, 6.4, 1.39],
      al: [1.75, 11.7, 13.5, 2.03]
    }
    for (const [id, [kF, EF, TF, vF]] of Object.entries(tab)) {
      const n = transportMetal(id)!.densityM3
      expect(Math.abs(fermiWavevector(n) * 1e-10 - kF)).toBeLessThan(0.006)
      expect(Math.abs(fermiEnergyEv(n) - EF) / EF).toBeLessThan(0.02)
      expect(Math.abs(fermiTemperature(n) / 1e4 - TF) / TF).toBeLessThan(0.02)
      expect(Math.abs(fermiVelocity(n) / 1e6 - vF)).toBeLessThan(0.006)
    }
  })

  it('il numero di stati entro k_F, k_F³/3π², restituisce n', () => {
    for (const m of TRANSPORT_METALS) {
      expect(statesWithinSphere(fermiWavevector(m.densityM3)) / m.densityM3).toBeCloseTo(1, 10)
    }
  })

  it('g(E) ∝ √E: g(E_F/4) = g(E_F)/2', () => {
    expect(dosRatio(0.25)).toBeCloseTo(0.5, 12)
    expect(dosRatio(-1)).toBe(0)
  })

  it('pressione di Pauli dell’argento ≈ 2,1·10¹⁰ Pa e modulo B del rame ≈ 64 GPa (§3.3.4)', () => {
    expect(degeneracyPressure(5.86e28) / 1e10).toBeCloseTo(2.1, 1)
    expect(freeElectronBulkModulus(cu.densityM3) / 1e9).toBeCloseTo(64, -1)
    expect(Math.abs(freeElectronBulkModulus(cu.densityM3) / 1e9 - 64)).toBeLessThan(2)
  })
})

describe('Gas di Fermi a T > 0 (§3.4)', () => {
  it('Fermi–Dirac: f(μ) = 1/2, gradino a T = 0, coda di Maxwell–Boltzmann', () => {
    expect(fermiDirac(1, 1, 0.05)).toBe(0.5)
    expect(fermiDirac(0.9, 1, 0)).toBe(1)
    expect(fermiDirac(1.1, 1, 0)).toBe(0)
    expect(fermiDirac(1 + 10 * 0.01, 1, 0.01)).toBeCloseTo(Math.exp(-10), 6)
    // simmetria particella–lacuna: f(μ + x) = 1 − f(μ − x)
    expect(fermiDirac(1.03, 1, 0.02) + fermiDirac(0.97, 1, 0.02)).toBeCloseTo(1, 12)
  })

  it('−∂f/∂E è normalizzata a 1 (peso dello sviluppo di Sommerfeld)', () => {
    const kT = 0.03
    let sum = 0
    const n = 20000
    const a = 1 - 40 * kT
    const h = (80 * kT) / n
    for (let i = 0; i <= n; i++) sum += (i === 0 || i === n ? 0.5 : 1) * fermiDiracDerivative(a + i * h, 1, kT)
    expect(sum * h).toBeCloseTo(1, 6)
  })

  it('μ esatto coincide con lo sviluppo di Sommerfeld per k_BT ≪ E_F (errore O(t⁴))', () => {
    for (const t of [0.01, 0.03, 0.05]) {
      const exact = exactChemicalPotential(t)
      const som = sommerfeldChemicalPotential(t)
      expect(Math.abs(exact - som)).toBeLessThan(2 * ((Math.PI ** 4) / 80) * t ** 4 + 1e-6)
    }
    expect(exactChemicalPotential(0)).toBe(1)
  })

  it('μ si abbassa al crescere di T e diventa negativo nel regime classico', () => {
    expect(exactChemicalPotential(0.1)).toBeLessThan(exactChemicalPotential(0.05))
    expect(exactChemicalPotential(1.5)).toBeLessThan(0)
  })

  it('U/N = (3/5)E_F a T = 0 e segue lo sviluppo (eq. 3.4.5) per t piccolo', () => {
    expect(exactEnergyPerElectron(0)).toBe(0.6)
    expect(exactEnergyPerElectron(0.02)).toBeCloseTo(sommerfeldEnergyPerElectron(0.02), 4)
  })

  it('C_el/Nk_B = (π²/2) T/T_F per T ≪ T_F e tende a 3/2 nel limite classico', () => {
    expect(exactHeatCapacityPerElectron(0.02) / sommerfeldHeatCapacityPerElectron(0.02)).toBeCloseTo(1, 2)
    expect(exactHeatCapacityPerElectron(20)).toBeCloseTo(1.5, 1)
  })

  it('γ del rame: (π²/2) R/T_F ≈ 0,50 mJ mol⁻¹ K⁻² e m*/m ≈ 1,4 (§3.4.4)', () => {
    const gamma = freeElectronGammaMolar(cu.densityM3, 1) * 1e3
    expect(gamma).toBeCloseTo(0.5, 2)
    expect(cu.gammaExpMJ / gamma).toBeCloseTo(1.38, 1)
  })

  it('rame: T* = √(γ/β) = 3,8 K per costruzione', () => {
    expect(electronPhononCrossover(0.695, COPPER_BETA_MJ)).toBeCloseTo(3.8, 10)
  })

  it('argento a 300 K: C_el ≈ 0,023 N k_B (§3.4.3)', () => {
    const t = 300 / fermiTemperature(5.86e28)
    expect(sommerfeldHeatCapacityPerElectron(t)).toBeCloseTo(0.023, 3)
  })
})

describe('Trasporto di Sommerfeld (§3.5)', () => {
  it('|δk|/k_F = v_d/v_F ≈ 3·10⁻⁹ nel rame per 𝓔 = 1 V/m', () => {
    const frac = uncompensatedFraction(1, CU_TAU, cu.densityM3)
    expect(frac).toBeGreaterThan(2.5e-9)
    expect(frac).toBeLessThan(3.0e-9)
    expect(frac).toBeCloseTo(drudeDriftSpeed(CU_TAU, 1) / fermiVelocity(cu.densityM3), 15)
    expect(fermiSphereShift(1, CU_TAU)).toBeGreaterThan(0)
  })

  it('ℓ = v_F τ ≈ 39 nm nel rame, 13 volte la stima di Drude', () => {
    const l = meanFreePath(fermiVelocity(cu.densityM3), CU_TAU)
    expect(l / 1e-9).toBeCloseTo(39, 0)
    expect(l / meanFreePath(thermalSpeed(300), CU_TAU)).toBeCloseTo(13.4, 0)
  })

  it('Wiedemann–Franz: κ/σT = (π²/3)(k_B/e)² = 2,44·10⁻⁸ W Ω K⁻²', () => {
    expect(LORENZ_SOMMERFELD).toBeCloseTo(2.44e-8, 10)
    const L = sommerfeldThermalConductivity(cu.densityM3, CU_TAU, 300) / (drudeConductivity(cu.densityM3, CU_TAU) * 300)
    expect(L / LORENZ_SOMMERFELD).toBeCloseTo(1, 10)
  })

  it('compensazione degli errori: c_D/c_S ≈ 80, v_F²/v_th² ≈ 180, prodotto 9/2π² ≈ 0,46 per il Cu a 300 K', () => {
    const b = drudeErrorBudget(cu.densityM3, 300)
    expect(b.heatCapacityRatio).toBeGreaterThan(75)
    expect(b.heatCapacityRatio).toBeLessThan(90)
    expect(b.speedSquaredRatio).toBeGreaterThan(170)
    expect(b.speedSquaredRatio).toBeLessThan(190)
    expect(b.productRatio).toBeCloseTo(9 / (2 * Math.PI * Math.PI), 12)
    expect(LORENZ_DRUDE / LORENZ_SOMMERFELD).toBeCloseTo(9 / (2 * Math.PI * Math.PI), 12)
  })
})

/**
 * Modelli di trasporto: gas di elettroni liberi di Drude e di Sommerfeld.
 * Fonte: dispense di C. A. Riva, cap. 3 «Il gas di elettroni liberi»
 * (materiale/trasporto/riferimento-formule.md). TypeScript puro, niente React né DOM.
 *
 * Unità: SI nelle grandezze di trasporto (n in m⁻³, τ in s, campi in V/m e T,
 * velocità in m/s); energie in eV dove indicato dal nome (…Ev).
 */
import { BOHR_RADIUS_M, E_CHARGE_C, HBAR_J_S, KB_EV_K, KB_J_K, ME_KG, NA_MOL, R_GAS } from './constants'

// ─── Materiali ──────────────────────────────────────────────────────────────

export interface TransportMetal {
  readonly id: string
  readonly name: string
  readonly symbol: string
  /** Elettroni di valenza per atomo z. */
  readonly valence: number
  /** Densità elettronica n in m⁻³ (dispensa Tab. 3.1 e 3.2). */
  readonly densityM3: number
  /** Resistività a temperatura ambiente in Ω·m; per il Cu dalla dispensa §3.2.2, per gli altri da Kittel cap. 6 Tab. 3 (295 K). */
  readonly resistivityOhmM: number
  /** Vero se la resistività è quella della dispensa (solo Cu). */
  readonly resistivityFromDispensa: boolean
  /** Coefficiente di Hall misurato nel solido e nel liquido, in 10⁻¹¹ m³/C (dispensa Tab. 3.1); null se assente. */
  readonly hallSolid: number | null
  readonly hallLiquid: number | null
  /** γ sperimentale in mJ·mol⁻¹·K⁻² (Cu dalla dispensa §3.4.4, gli altri da Kittel cap. 6 Tab. 2). */
  readonly gammaExpMJ: number
}

/** Metalli della dispensa (Tab. 3.1 e 3.2). */
export const TRANSPORT_METALS: readonly TransportMetal[] = [
  { id: 'na', name: 'Sodio', symbol: 'Na', valence: 1, densityM3: 2.65e28, resistivityOhmM: 4.75e-8, resistivityFromDispensa: false, hallSolid: -25, hallLiquid: -25.5, gammaExpMJ: 1.38 },
  { id: 'k', name: 'Potassio', symbol: 'K', valence: 1, densityM3: 1.4e28, resistivityOhmM: 7.19e-8, resistivityFromDispensa: false, hallSolid: null, hallLiquid: null, gammaExpMJ: 2.08 },
  { id: 'cu', name: 'Rame', symbol: 'Cu', valence: 1, densityM3: 8.47e28, resistivityOhmM: 1 / 5.96e7, resistivityFromDispensa: true, hallSolid: -5.5, hallLiquid: -8.25, gammaExpMJ: 0.695 },
  { id: 'ag', name: 'Argento', symbol: 'Ag', valence: 1, densityM3: 5.86e28, resistivityOhmM: 1.61e-8, resistivityFromDispensa: false, hallSolid: -9.0, hallLiquid: -12.0, gammaExpMJ: 0.646 },
  { id: 'au', name: 'Oro', symbol: 'Au', valence: 1, densityM3: 5.9e28, resistivityOhmM: 2.2e-8, resistivityFromDispensa: false, hallSolid: -7.2, hallLiquid: -11.8, gammaExpMJ: 0.729 },
  { id: 'be', name: 'Berillio', symbol: 'Be', valence: 2, densityM3: 24.7e28, resistivityOhmM: 3.25e-8, resistivityFromDispensa: false, hallSolid: 24.4, hallLiquid: -2.6, gammaExpMJ: 0.17 },
  { id: 'zn', name: 'Zinco', symbol: 'Zn', valence: 2, densityM3: 13.2e28, resistivityOhmM: 5.92e-8, resistivityFromDispensa: false, hallSolid: 3.3, hallLiquid: -5, gammaExpMJ: 0.64 },
  { id: 'al', name: 'Alluminio', symbol: 'Al', valence: 3, densityM3: 18.1e28, resistivityOhmM: 2.74e-8, resistivityFromDispensa: false, hallSolid: -3.5, hallLiquid: -3.9, gammaExpMJ: 1.35 }
]

export function transportMetal(id: string): TransportMetal | undefined {
  return TRANSPORT_METALS.find((m) => m.id === id)
}

/** Numeri di Lorenz misurati a 0 °C in W·Ω·K⁻² (dispensa §3.2.3). */
export const LORENZ_EXPERIMENTAL: readonly { readonly symbol: string; readonly value: number }[] = [
  { symbol: 'Cu', value: 2.23e-8 },
  { symbol: 'Ag', value: 2.31e-8 },
  { symbol: 'Au', value: 2.35e-8 },
  { symbol: 'Zn', value: 2.31e-8 }
]

// ─── Modello di Drude (§3.2) ────────────────────────────────────────────────

/** Probabilità di non aver subito urti dopo un tempo t: e^{−t/τ} (§3.2.1). */
export function drudeSurvivalProbability(tS: number, tauS: number): number {
  if (tS <= 0) return 1
  return Math.exp(-tS / tauS)
}

/** Modulo della velocità di deriva v_d = eτ𝓔/m (eq. 3.2.1); il verso è opposto al campo. */
export function drudeDriftSpeed(tauS: number, fieldVPerM: number, massRatio = 1): number {
  return (E_CHARGE_C * tauS * fieldVPerM) / (ME_KG * massRatio)
}

/**
 * Transitorio dell'impulso medio dopo l'accensione del campo al tempo 0:
 * dp/dt = F − p/τ ⇒ v(t) = v_d (1 − e^{−t/τ}) (§3.2.2).
 * Restituisce il rapporto v(t)/v_d.
 */
export function drudeDriftTransient(tS: number, tauS: number): number {
  if (tS <= 0) return 0
  return 1 - Math.exp(-tS / tauS)
}

/** Conducibilità di Drude σ = ne²τ/m (eq. 3.2.2), in Ω⁻¹·m⁻¹. */
export function drudeConductivity(densityM3: number, tauS: number, massRatio = 1): number {
  return (densityM3 * E_CHARGE_C * E_CHARGE_C * tauS) / (ME_KG * massRatio)
}

/** Tempo di rilassamento ricavato da σ misurata: τ = mσ/ne² (§3.2.2). */
export function drudeRelaxationTime(densityM3: number, conductivity: number, massRatio = 1): number {
  return (ME_KG * massRatio * conductivity) / (densityM3 * E_CHARGE_C * E_CHARGE_C)
}

/** Densità di corrente j = σ𝓔 (A/m²). */
export function drudeCurrentDensity(conductivity: number, fieldVPerM: number): number {
  return conductivity * fieldVPerM
}

/** Velocità termica classica v_th = √(3k_BT/m) (equipartizione, §3.2.2). */
export function thermalSpeed(temperatureK: number, massRatio = 1): number {
  return Math.sqrt((3 * KB_J_K * Math.max(0, temperatureK)) / (ME_KG * massRatio))
}

/** Cammino libero medio ℓ = vτ. */
export function meanFreePath(speed: number, tauS: number): number {
  return speed * tauS
}

/** Calore specifico elettronico classico per unità di volume c_el = (3/2) n k_B (J·m⁻³·K⁻¹). */
export function drudeElectronicHeatCapacity(densityM3: number): number {
  return 1.5 * densityM3 * KB_J_K
}

/** Conducibilità termica cinetica κ = (1/3) v² τ c_el (eq. 3.2.4), in W·m⁻¹·K⁻¹. */
export function kineticThermalConductivity(speed: number, tauS: number, heatCapacityPerVolume: number): number {
  return (speed * speed * tauS * heatCapacityPerVolume) / 3
}

/** κ di Drude: v = v_th e c_el = (3/2) n k_B ⇒ κ = (3/2) n k_B² T τ / m. */
export function drudeThermalConductivity(densityM3: number, tauS: number, temperatureK: number): number {
  return kineticThermalConductivity(thermalSpeed(temperatureK), tauS, drudeElectronicHeatCapacity(densityM3))
}

/** (k_B/e)² in V²·K⁻² = W·Ω·K⁻². */
export const KB_OVER_E_SQUARED = (KB_J_K / E_CHARGE_C) ** 2

/** Numero di Lorenz di Drude L = (3/2)(k_B/e)² ≈ 1,11·10⁻⁸ W·Ω·K⁻² (eq. 3.2.5). */
export const LORENZ_DRUDE = 1.5 * KB_OVER_E_SQUARED

/** Numero di Lorenz di Sommerfeld L = (π²/3)(k_B/e)² ≈ 2,44·10⁻⁸ W·Ω·K⁻² (eq. 3.5.6). */
export const LORENZ_SOMMERFELD = ((Math.PI * Math.PI) / 3) * KB_OVER_E_SQUARED

/** Coefficiente di Hall del gas di elettroni liberi R_H = −1/(ne) in m³/C (eq. 3.2.7). */
export function hallCoefficient(densityM3: number): number {
  return -1 / (densityM3 * E_CHARGE_C)
}

/** Tensione di Hall V_H = R_H I B / t (§3.2.4), con t spessore della lastra in m. */
export function hallVoltage(hallCoeff: number, currentA: number, fieldT: number, thicknessM: number): number {
  return (hallCoeff * currentA * fieldT) / thicknessM
}

/** Campo di Hall E_y = R_H j B. */
export function hallField(hallCoeff: number, currentDensity: number, fieldT: number): number {
  return hallCoeff * currentDensity * fieldT
}

/** Pulsazione di ciclotrone ω_c = eB/m (rad/s); ω_cτ misura quanto ruota la velocità fra due urti. */
export function cyclotronFrequency(fieldT: number, massRatio = 1): number {
  return (E_CHARGE_C * fieldT) / (ME_KG * massRatio)
}

/**
 * Angolo di Hall: con 𝓔 lungo x e B lungo z, la soluzione stazionaria di
 * m(dv/dt + v/τ) = −e(𝓔 + v×B) a j_y = 0 ha tan θ_H = E_y/E_x = −ω_cτ (per elettroni).
 */
export function hallAngle(fieldT: number, tauS: number, massRatio = 1): number {
  return Math.atan(cyclotronFrequency(fieldT, massRatio) * tauS)
}

/** Raggio r_s del volume per elettrone, (4/3)π r_s³ = 1/n, in unità di a₀ (§3.1.1). */
export function wignerSeitzRadiusBohr(densityM3: number): number {
  return Math.cbrt(3 / (4 * Math.PI * densityM3)) / BOHR_RADIUS_M
}

// ─── Gas di Fermi a T = 0 (§3.3) ────────────────────────────────────────────

/** Vettore d'onda di Fermi k_F = (3π² n)^{1/3} in m⁻¹ (eq. 3.3.7). */
export function fermiWavevector(densityM3: number): number {
  return Math.cbrt(3 * Math.PI * Math.PI * densityM3)
}

/** Energia di Fermi E_F = ħ²k_F²/2m in J. */
export function fermiEnergyJ(densityM3: number, massRatio = 1): number {
  const kF = fermiWavevector(densityM3)
  return (HBAR_J_S * HBAR_J_S * kF * kF) / (2 * ME_KG * massRatio)
}

/** Energia di Fermi in eV. */
export function fermiEnergyEv(densityM3: number, massRatio = 1): number {
  return fermiEnergyJ(densityM3, massRatio) / E_CHARGE_C
}

/** Velocità di Fermi v_F = ħk_F/m in m/s. */
export function fermiVelocity(densityM3: number, massRatio = 1): number {
  return (HBAR_J_S * fermiWavevector(densityM3)) / (ME_KG * massRatio)
}

/** Temperatura di Fermi T_F = E_F/k_B in K. */
export function fermiTemperature(densityM3: number, massRatio = 1): number {
  return fermiEnergyJ(densityM3, massRatio) / KB_J_K
}

/** Densità degli stati per unità di volume g(E)/V = (1/2π²)(2m/ħ²)^{3/2} √E, in J⁻¹·m⁻³ (eq. 3.3.5). */
export function densityOfStatesPerVolume(energyJ: number, massRatio = 1): number {
  if (energyJ <= 0) return 0
  const pref = Math.pow((2 * ME_KG * massRatio) / (HBAR_J_S * HBAR_J_S), 1.5) / (2 * Math.PI * Math.PI)
  return pref * Math.sqrt(energyJ)
}

/** g(E) in unità di g(E_F): √(E/E_F). Con g(E_F) = 3N/2E_F (eq. 3.3.8). */
export function dosRatio(energyOverEF: number): number {
  return energyOverEF > 0 ? Math.sqrt(energyOverEF) : 0
}

/** Numero di stati (spin compreso) entro la sfera di raggio k, per unità di volume: k³/3π². */
export function statesWithinSphere(kM: number): number {
  return (kM * kM * kM) / (3 * Math.PI * Math.PI)
}

/** Energia media per elettrone a T = 0: ⟨ε⟩ = (3/5) E_F (§3.3.4), stessa unità di E_F. */
export function groundStateMeanEnergy(fermiEnergy: number): number {
  return 0.6 * fermiEnergy
}

/** Pressione di degenerazione P₀ = (2/5) n E_F in Pa (§3.3.4). */
export function degeneracyPressure(densityM3: number): number {
  return 0.4 * densityM3 * fermiEnergyJ(densityM3)
}

/** Modulo di compressibilità B = (2/3) n E_F in Pa (§3.3.4). */
export function freeElectronBulkModulus(densityM3: number): number {
  return (2 / 3) * densityM3 * fermiEnergyJ(densityM3)
}

// ─── Gas di Fermi a T > 0 (§3.4) ────────────────────────────────────────────

/**
 * Distribuzione di Fermi–Dirac f(E) = 1/(e^{(E−μ)/k_BT} + 1) (eq. 3.4.1).
 * Energie e k_BT nella stessa unità; con k_BT = 0 è il gradino (f(μ) = 1/2).
 */
export function fermiDirac(energy: number, mu: number, kT: number): number {
  if (kT <= 0) return energy < mu ? 1 : energy > mu ? 0 : 0.5
  const x = (energy - mu) / kT
  if (x > 700) return 0
  if (x < -700) return 1
  return 1 / (Math.exp(x) + 1)
}

/** −∂f/∂E (stessa unità inversa di kT): la «buccia» termica larga ~k_BT attorno a μ. */
export function fermiDiracDerivative(energy: number, mu: number, kT: number): number {
  if (kT <= 0) return 0
  const x = (energy - mu) / kT
  if (Math.abs(x) > 700) return 0
  const ex = Math.exp(-Math.abs(x))
  return ex / ((1 + ex) * (1 + ex) * kT)
}

/** Potenziale chimico dello sviluppo di Sommerfeld al secondo ordine: μ/E_F = 1 − (π²/12)(k_BT/E_F)² (eq. 3.4.4). */
export function sommerfeldChemicalPotential(thermalRatio: number): number {
  return 1 - ((Math.PI * Math.PI) / 12) * thermalRatio * thermalRatio
}

/** Energia interna per elettrone dello sviluppo: U/(N E_F) = (3/5)[1 + (5π²/12)(k_BT/E_F)²] (eq. 3.4.5). */
export function sommerfeldEnergyPerElectron(thermalRatio: number): number {
  return 0.6 * (1 + ((5 * Math.PI * Math.PI) / 12) * thermalRatio * thermalRatio)
}

/** C_el/(N k_B) di Sommerfeld = (π²/2) T/T_F (eq. 3.4.6). */
export function sommerfeldHeatCapacityPerElectron(tOverTF: number): number {
  return ((Math.PI * Math.PI) / 2) * tOverTF
}

/** C_el/(N k_B) classico di Drude = 3/2. */
export const DRUDE_HEAT_CAPACITY_PER_ELECTRON = 1.5

/** γ del gas di elettroni liberi per mole di atomi: γ = (π²/2) z R / T_F, in J·mol⁻¹·K⁻² (§3.4.4). */
export function freeElectronGammaMolar(densityM3: number, valence: number, massRatio = 1): number {
  return ((Math.PI * Math.PI) / 2) * ((valence * R_GAS) / fermiTemperature(densityM3, massRatio))
}

/** Massa termica: rapporto m* su m pari a γ_exp/γ_FEG (§3.4.4). */
export function thermalMassRatio(gammaExp: number, gammaFree: number): number {
  return gammaExp / gammaFree
}

/**
 * Integrali del gas di Fermi in unità ridotte (energie in E_F, t = k_BT/E_F):
 * I_p(μ, t) = ∫₀^∞ E^p f(E) dE. Con E = u² si toglie la radice in 0 (integrando liscio).
 */
function fermiIntegral(power: number, mu: number, t: number): number {
  const top = Math.max(mu, 0) + 46 * t + 1e-9
  const uMax = Math.sqrt(top)
  const n = 1200 // pari, Simpson
  const h = uMax / n
  let sum = 0
  for (let i = 0; i <= n; i++) {
    const u = i * h
    const e = u * u
    const w = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2
    sum += w * 2 * u * Math.pow(e, power) * fermiDirac(e, mu, t)
  }
  return (sum * h) / 3
}

/**
 * Potenziale chimico esatto μ/E_F alla temperatura ridotta t = k_BT/E_F: risolve
 * ∫ g f dE = N, cioè ∫₀^∞ √E f(E) dE = (2/3) (eq. 3.4.2), per bisezione.
 * Vale anche nel regime classico t ≳ 1, dove μ diventa negativo.
 */
export function exactChemicalPotential(t: number): number {
  if (t <= 0) return 1
  const target = 2 / 3
  let lo = Math.min(-60 * t, -1)
  let hi = 1 + 2 * t
  for (let i = 0; i < 80; i++) {
    const mid = 0.5 * (lo + hi)
    if (fermiIntegral(0.5, mid, t) > target) hi = mid
    else lo = mid
  }
  return 0.5 * (lo + hi)
}

/** Energia interna esatta per elettrone U/(N E_F) a t = k_BT/E_F. */
export function exactEnergyPerElectron(t: number): number {
  if (t <= 0) return 0.6
  const mu = exactChemicalPotential(t)
  return fermiIntegral(1.5, mu, t) / (2 / 3)
}

/** C_el/(N k_B) esatto per derivata numerica di U: d(U/N E_F)/dt. */
export function exactHeatCapacityPerElectron(t: number): number {
  const h = Math.max(1e-4, t * 0.02)
  const lo = Math.max(0, t - h)
  return (exactEnergyPerElectron(t + h) - exactEnergyPerElectron(lo)) / (t + h - lo)
}

/** Calore specifico totale a bassa T: C/T = γ + βT² (§3.4.4), stesse unità di γ e β. */
export function lowTemperatureHeatCapacityOverT(gamma: number, beta: number, temperatureK: number): number {
  return gamma + beta * temperatureK * temperatureK
}

/** Temperatura T* = √(γ/β) a cui contributo elettronico e reticolare si eguagliano. */
export function electronPhononCrossover(gamma: number, beta: number): number {
  return Math.sqrt(gamma / beta)
}

/** β del rame ricavato dalla dispensa: T* ≃ 3,8 K e γ_exp = 0,695 mJ·mol⁻¹·K⁻² ⇒ β = γ/T*² (mJ·mol⁻¹·K⁻⁴). */
export const COPPER_CROSSOVER_K = 3.8
export const COPPER_BETA_MJ = 0.695 / (COPPER_CROSSOVER_K * COPPER_CROSSOVER_K)

// ─── Trasporto di Sommerfeld (§3.5) ─────────────────────────────────────────

/** Traslazione stazionaria della sfera di Fermi |δk| = e𝓔τ/ħ in m⁻¹ (eq. 3.5.2). */
export function fermiSphereShift(fieldVPerM: number, tauS: number): number {
  return (E_CHARGE_C * fieldVPerM * tauS) / HBAR_J_S
}

/** Frazione di elettroni non compensati ≈ δk/k_F = v_d/v_F (§3.5.2, «Chi trasporta la corrente?»). */
export function uncompensatedFraction(fieldVPerM: number, tauS: number, densityM3: number): number {
  return fermiSphereShift(fieldVPerM, tauS) / fermiWavevector(densityM3)
}

/** c_el di Sommerfeld per unità di volume = (π²/2) n k_B (T/T_F) (J·m⁻³·K⁻¹). */
export function sommerfeldElectronicHeatCapacity(densityM3: number, temperatureK: number): number {
  return sommerfeldHeatCapacityPerElectron(temperatureK / fermiTemperature(densityM3)) * densityM3 * KB_J_K
}

/** κ di Sommerfeld = (π²/3) n k_B² T τ / m (eq. 3.5.5), in W·m⁻¹·K⁻¹. */
export function sommerfeldThermalConductivity(densityM3: number, tauS: number, temperatureK: number): number {
  return ((Math.PI * Math.PI) / 3) * ((densityM3 * KB_J_K * KB_J_K * temperatureK * tauS) / ME_KG)
}

/**
 * Compensazione degli errori di Drude (§3.5.3, Approfondimento):
 * c_D/c_S = 3T_F/(π²T), v_F²/v_th² = 2T_F/(3T), e il loro prodotto c_D v_th²/(c_S v_F²) = 9/(2π²) ≈ 0,46.
 */
export interface DrudeErrorBudget {
  readonly heatCapacityRatio: number
  readonly speedSquaredRatio: number
  readonly productRatio: number
}

export function drudeErrorBudget(densityM3: number, temperatureK: number): DrudeErrorBudget {
  const tf = fermiTemperature(densityM3)
  const heatCapacityRatio = (3 * tf) / (Math.PI * Math.PI * temperatureK)
  const speedSquaredRatio = (2 * tf) / (3 * temperatureK)
  return { heatCapacityRatio, speedSquaredRatio, productRatio: heatCapacityRatio / speedSquaredRatio }
}

/** k_BT in eV. */
export function thermalEnergyEv(temperatureK: number): number {
  return KB_EV_K * temperatureK
}

/** Elettroni per mole di atomi: z N_A (per convertire capacità per elettrone in molari). */
export function electronsPerMole(valence: number): number {
  return valence * NA_MOL
}

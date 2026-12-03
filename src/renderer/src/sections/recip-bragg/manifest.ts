/**
 * Manifest della sezione «Raggi X e legge di Bragg» (dispensa «Struttura cristallina» §12,
 * r. 1353–1759): parametri, preset e scelte numeriche.
 */
import type { AnodeId } from '../../physics/diffraction'
import type { Vec3 } from '../../physics/lattice'
import type { QuantityId } from '../../ui/theme'

export type ParamId = 'theta' | 'd' | 'lambda'

export interface ParamSpec {
  readonly id: ParamId
  /** Simbolo in TeX. */
  readonly symbol: string
  readonly quantity: QuantityId
  readonly unit: string
  readonly min: number
  readonly max: number
  readonly step: number
  readonly digits: number
}

/** θ in gradi, misurato dai piani (r. 1631, r. 1680–1684); d e λ in Å. */
export const PARAMS: readonly ParamSpec[] = [
  { id: 'theta', symbol: '\\theta', quantity: 'braggAngle', unit: '°', min: 1, max: 89, step: 0.25, digits: 2 },
  { id: 'd', symbol: 'd', quantity: 'hkl', unit: 'Å', min: 1, max: 4.5, step: 0.01, digits: 2 },
  { id: 'lambda', symbol: '\\lambda', quantity: 'lambda', unit: 'Å', min: 0.5, max: 2.2, step: 0.0001, digits: 4 }
]

export type Params = Readonly<Record<ParamId, number>>

/** Famiglia di piani: fissa d e gli indici (per nominare i riflessi (nh nk nl)); λ si sceglie a parte. */
export interface FamilyPreset {
  readonly id: string
  readonly label: string
  readonly d: number
  readonly hkl: Vec3
}

/**
 * NaCl (200): d = a/2 = 2,82 Å (esempio r. 1753–1759).
 * NaCl (220): d = a/√8 = 1,99 Å con a = 5,63 Å (E24, 2θ ≃ 45,5° con Cu Kα1).
 * Si (111): d = 3,136 Å (r. 2876–2890).
 */
export const FAMILY_PRESETS: readonly FamilyPreset[] = [
  { id: 'nacl200', label: 'NaCl (200), d = 2,82 Å', d: 2.82, hkl: [2, 0, 0] },
  { id: 'nacl220', label: 'NaCl (220), d = 1,99 Å', d: 1.99, hkl: [2, 2, 0] },
  { id: 'si111', label: 'Si (111), d = 3,136 Å', d: 3.136, hkl: [1, 1, 1] }
]

export interface LambdaPreset {
  readonly id: string
  readonly label: string
  readonly lambda: number
}

/** Righe della tabella r. 1528–1540, più il valore arrotondato dell'esempio su NaCl. */
export const LAMBDA_PRESETS: readonly LambdaPreset[] = [
  { id: 'cuKa', label: 'Cu Kα · 1,54 Å, arrot.', lambda: 1.54 },
  { id: 'cuKa1', label: 'Cu Kα1 · 1,5406 Å', lambda: 1.5406 },
  { id: 'cuKb', label: 'Cu Kβ · 1,3922 Å', lambda: 1.39222 },
  { id: 'moKa1', label: 'Mo Kα1 · 0,7093 Å', lambda: 0.7093 }
]

export const INITIAL_FAMILY = FAMILY_PRESETS[0]

/** All'apertura: NaCl (200) con λ = 1,54 Å (r. 1753–1759) e θ lontano dal picco. */
export const INITIAL_PARAMS: Params = { theta: 9, d: INITIAL_FAMILY.d, lambda: 1.54 }

/** Numero di piani nella scansione (somma reticolare): pochi, perché la larghezza si veda. */
export const PLANES = { min: 2, max: 12, initial: 9 } as const

/** Tubo a raggi X: tensione 5–50 kV (incarico), anodo Cu o Mo, Z per Moseley. */
export const TUBE = {
  voltage: { min: 5, max: 50, step: 0.5, initial: 25 },
  anode: 'Cu' as AnodeId,
  z: { min: 11, max: 60, initial: 29 }
} as const

export const NUMERICS = {
  /** θ entro questa distanza (gradi) da un θ_n si aggancia al picco (≥ metà del passo dello slider). */
  snapDeg: 0.13,
  /** Campioni della curva I(2θ). */
  scanSamples: 1400,
  /** Campioni dello spettro del tubo. */
  tubeSamples: 1100,
  /** Asse λ dello spettro (Å): contiene λ_min = 2,48 Å a 5 kV. */
  tubeLambdaMax: 2.6,
  /** Interpiano minimo nel disegno (px): sotto, la scala del disegno cresce. */
  minPlanePx: 62
} as const

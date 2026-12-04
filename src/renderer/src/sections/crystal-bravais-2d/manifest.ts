/**
 * Manifest della sezione «Reticolo, base e reticoli di Bravais 2D»
 * (dispensa «Struttura cristallina» §3 r. 222–257, §4 r. 260–349, §6 r. 532–589,
 * restrizione cristallografica §6–§7 r. 577–589 e 683).
 */
import type { QuantityId } from '../../ui/theme'

export type ParamId = 'a' | 'ratio' | 'phiDeg'

export interface ParamSpec {
  readonly id: ParamId
  /** Simbolo in TeX. */
  readonly symbol: string
  /** Grandezza per la formula viva (omessa per parametri neutri come φ). */
  readonly quantity?: QuantityId
  readonly unit: string
  readonly min: number
  readonly max: number
  readonly step: number
  readonly digits: number
}

/** |a₁|, |a₂|/|a₁| (colore `a`) e φ (neutro). */
export const PARAMS: readonly ParamSpec[] = [
  { id: 'a', symbol: '|\\mathbf{a}_1|', quantity: 'a', unit: 'Å', min: 2, max: 4.5, step: 0.01, digits: 2 },
  { id: 'ratio', symbol: '|\\mathbf{a}_2|/|\\mathbf{a}_1|', quantity: 'a', unit: '', min: 0.5, max: 2, step: 0.01, digits: 2 },
  { id: 'phiDeg', symbol: '\\varphi', unit: '°', min: 30, max: 150, step: 0.5, digits: 1 }
]

/** Parametri del reticolo: i tre degli slider più l'orientazione θ di a₁ (solo dalle maniglie e dai preset). */
export type LatticeParams = {
  readonly a: number
  readonly ratio: number
  readonly phiDeg: number
  /** Angolo di a₁ rispetto all'asse x (gradi). */
  readonly thetaDeg: number
}

export type BasisCount = 0 | 1 | 2
export type Frac = readonly [number, number]

export type LatticePresetId = 'oblique' | 'rectangular' | 'centered' | 'square' | 'hexagonal' | 'honeycomb' | 'nacl2d'

export interface LatticePreset {
  readonly id: LatticePresetId
  readonly params: LatticeParams
  /** Base imposta dal preset (null: il preset lascia com'è la base scelta). */
  readonly basis: { readonly count: BasisCount; readonly frac1: Frac; readonly frac2: Frac; readonly sameSpecies: boolean } | null
}

/** Distanza fra primi vicini nel grafene, d = 1,42 Å (esercizio r. 3163): a = √3·d. */
export const GRAPHENE_D = 1.42
/** «NaCl» 2D: distanza Na–Cl d (r. 464–494); qui 2,82 Å, metà del lato del NaCl vero (tabella r. 1197). */
export const NACL2D_D = 2.82

export const LATTICE_PRESETS: readonly LatticePreset[] = [
  { id: 'oblique', params: { a: 3, ratio: 1.3, phiDeg: 75, thetaDeg: 0 }, basis: null },
  { id: 'rectangular', params: { a: 3, ratio: 1.5, phiDeg: 90, thetaDeg: 0 }, basis: null },
  // esercizio r. 3166–3168: convenzionale 4 × 3 Å → primitivi uguali di 2,5 Å a 2·arctan(3/4) = 73,74°
  { id: 'centered', params: { a: 2.5, ratio: 1, phiDeg: (2 * Math.atan(3 / 4) * 180) / Math.PI, thetaDeg: -((Math.atan(3 / 4) * 180) / Math.PI) }, basis: null },
  { id: 'square', params: { a: 3, ratio: 1, phiDeg: 90, thetaDeg: 0 }, basis: null },
  { id: 'hexagonal', params: { a: 3, ratio: 1, phiDeg: 120, thetaDeg: 0 }, basis: null },
  {
    id: 'honeycomb',
    params: { a: Math.sqrt(3) * GRAPHENE_D, ratio: 1, phiDeg: 120, thetaDeg: 0 },
    // honeycombStructure (physics/structures.ts): A in 0, B in ⅔a₁ + ⅓a₂
    basis: { count: 2, frac1: [0, 0], frac2: [2 / 3, 1 / 3], sameSpecies: true }
  },
  {
    id: 'nacl2d',
    // quadrato di lato √2·d ruotato di 45°: a₁ = (d, d), a₂ = (−d, d)
    params: { a: Math.SQRT2 * NACL2D_D, ratio: 1, phiDeg: 90, thetaDeg: 45 },
    basis: { count: 2, frac1: [0, 0], frac2: [0.5, 0.5], sameSpecies: false }
  }
]

export const INITIAL_PRESET: LatticePresetId = 'hexagonal'
export const INITIAL_PARAMS: LatticeParams = LATTICE_PRESETS.find((p) => p.id === INITIAL_PRESET)!.params

/** Matrice intera M (a′ᵢ = Σⱼ Mᵢⱼ aⱼ, r. 304–310) per righe. */
export type IntMatrix = readonly [readonly [number, number], readonly [number, number]]

export type PairPresetId = 'identity' | 'sheared' | 'double'

/** Coppie della figura `vettori_primitivi`: (a₁, a₂), (a₁, a₁ + a₂) det 1, (2a₁, a₂) det 2. */
export const PAIR_PRESETS: readonly { readonly id: PairPresetId; readonly m: IntMatrix }[] = [
  { id: 'identity', m: [[1, 0], [0, 1]] },
  { id: 'sheared', m: [[1, 0], [1, 1]] },
  { id: 'double', m: [[2, 0], [0, 1]] }
]

export const M_MIN = -2
export const M_MAX = 2

/** Posizioni speciali a cui si agganciano gli atomi della base (coordinate frazionarie). */
export const BASIS_SNAP_FRACS: readonly Frac[] = [
  [0, 0], [1, 0], [0, 1], [1, 1],
  [0.5, 0], [0, 0.5], [0.5, 0.5], [1, 0.5], [0.5, 1],
  [1 / 3, 2 / 3], [2 / 3, 1 / 3], [1 / 3, 1 / 3], [2 / 3, 2 / 3]
]

export const DEFAULT_FRAC2: Frac = [0.5, 0.5]

export const ROTATION_MIN = 1
export const ROTATION_MAX = 8
export const ROTATION_DEFAULT = 4

/** Durata dell'animazione di rotazione e della traslazione dell'intorno (ms). */
export const TOOL_ANIMATION_MS = 900

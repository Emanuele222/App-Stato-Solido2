/**
 * Manifest della sezione «Fattore di struttura e diffrattogramma di polvere»
 * (dispensa «Struttura cristallina» §14).
 */
import { ANODES } from '../../physics/diffraction'
import type { QuantityId } from '../../ui/theme'

export type ViewId = 'powder' | 'phasors'

export type StructureKind = 'sc' | 'bcc' | 'fcc' | 'diamond' | 'nacl' | 'cscl' | 'zincblende' | 'hcp'

export type PresetId = 'si' | 'al' | 'w' | 'nacl' | 'kcl' | 'cscl' | 'csi' | 'mg' | 'gaas'

export type LambdaPresetId = 'cuKa1' | 'cuKb' | 'moKa1'

export interface StructureOption {
  readonly id: StructureKind
  readonly label: string
  readonly isBinary: boolean
  readonly hasC: boolean
}

export const STRUCTURE_OPTIONS: readonly StructureOption[] = [
  { id: 'sc', label: 'SC (cubico semplice)', isBinary: false, hasC: false },
  { id: 'bcc', label: 'BCC (corpo centrato)', isBinary: false, hasC: false },
  { id: 'fcc', label: 'FCC (facce centrate)', isBinary: false, hasC: false },
  { id: 'diamond', label: 'Diamante', isBinary: false, hasC: false },
  { id: 'nacl', label: 'NaCl (salgemma)', isBinary: true, hasC: false },
  { id: 'cscl', label: 'CsCl', isBinary: true, hasC: false },
  { id: 'zincblende', label: 'Zincoblenda', isBinary: true, hasC: false },
  { id: 'hcp', label: 'HCP (esagonale compatto)', isBinary: false, hasC: true }
]

export interface LambdaOption {
  readonly id: LambdaPresetId
  readonly label: string
  readonly shortLabel: string
  readonly lambda: number
  /** Riga Kβ dello stesso anodo per la sovrapposizione opzionale, null se già Kβ. */
  readonly kbLambda: number | null
  readonly kbLabel: string | null
}

export const LAMBDA_OPTIONS: readonly LambdaOption[] = [
  {
    id: 'cuKa1',
    label: 'Cu Kα₁ · 1,5406 Å',
    shortLabel: 'Cu Kα₁ (1,5406 Å)',
    lambda: ANODES.Cu.lines[0].lambda,
    kbLambda: ANODES.Cu.lines[2].lambda,
    kbLabel: 'Cu Kβ (1,3922 Å)'
  },
  {
    id: 'cuKb',
    label: 'Cu Kβ · 1,3922 Å',
    shortLabel: 'Cu Kβ (1,3922 Å)',
    lambda: ANODES.Cu.lines[2].lambda,
    kbLambda: null,
    kbLabel: null
  },
  {
    id: 'moKa1',
    label: 'Mo Kα₁ · 0,7093 Å',
    shortLabel: 'Mo Kα₁ (0,7093 Å)',
    lambda: ANODES.Mo.lines[0].lambda,
    kbLambda: ANODES.Mo.lines[2].lambda,
    kbLabel: 'Mo Kβ (0,6323 Å)'
  }
]

export interface SectionPreset {
  readonly id: PresetId
  readonly powderPresetId: string
  readonly label: string
  readonly structure: StructureKind
  readonly a: number
  readonly c?: number
  readonly species: readonly string[]
  /** Rapporto f_B / f_A in [0, 1] per i binari (min(Z)/max(Z)), null per i monoatomici. */
  readonly fRatio: number | null
  /** Fattori di forma atomici (Z costanti per i binari; curva da figura per Al). */
  readonly zPair?: readonly [number, number]
  readonly usesFigureAl?: boolean
  readonly approximate?: boolean
}

export const SECTION_PRESETS: readonly SectionPreset[] = [
  {
    id: 'si',
    powderPresetId: 'Si',
    label: 'Si · 5,431 Å',
    structure: 'diamond',
    a: 5.431,
    species: ['Si'],
    fRatio: null
  },
  {
    id: 'al',
    powderPresetId: 'Al',
    label: 'Al · 4,0496 Å',
    structure: 'fcc',
    a: 4.0496,
    species: ['Al'],
    fRatio: null,
    usesFigureAl: true
  },
  {
    id: 'w',
    powderPresetId: 'W',
    label: 'W · 3,165 Å',
    structure: 'bcc',
    a: 3.165,
    species: ['W'],
    fRatio: null
  },
  {
    id: 'nacl',
    powderPresetId: 'NaCl',
    label: 'NaCl · 5,64 Å',
    structure: 'nacl',
    a: 5.64,
    species: ['Na', 'Cl'],
    fRatio: 10 / 18,
    zPair: [10, 18]
  },
  {
    id: 'kcl',
    powderPresetId: 'KCl',
    label: 'KCl · 6,29 Å',
    structure: 'nacl',
    a: 6.29,
    species: ['K', 'Cl'],
    fRatio: 1,
    zPair: [18, 18]
  },
  {
    id: 'cscl',
    powderPresetId: 'CsCl',
    label: 'CsCl · 4,11 Å',
    structure: 'cscl',
    a: 4.11,
    species: ['Cs', 'Cl'],
    fRatio: 18 / 54,
    zPair: [54, 18]
  },
  {
    id: 'csi',
    powderPresetId: 'CsI',
    label: 'CsI · ≈ 4 Å',
    structure: 'cscl',
    a: 4.0,
    species: ['Cs', 'I'],
    fRatio: 1,
    zPair: [54, 54],
    approximate: true
  },
  {
    id: 'mg',
    powderPresetId: 'Mg',
    label: 'Mg · 3,21 / 5,21 Å',
    structure: 'hcp',
    a: 3.21,
    c: 5.21,
    species: ['Mg'],
    fRatio: null
  },
  {
    id: 'gaas',
    powderPresetId: 'GaAs',
    label: 'GaAs · 5,65 Å',
    structure: 'zincblende',
    a: 5.65,
    species: ['Ga', 'As'],
    fRatio: 31 / 33,
    zPair: [31, 33]
  }
]

export type ParamId = 'a' | 'c' | 'fRatio'

export interface ParamSpec {
  readonly id: ParamId
  readonly symbol: string
  readonly quantity?: QuantityId
  readonly unit: string
  readonly min: number
  readonly max: number
  readonly step: number
  readonly keyStep: number
  readonly digits: number
}

export const PARAMS: Readonly<Record<ParamId, ParamSpec>> = {
  a: { id: 'a', symbol: 'a', quantity: 'a', unit: 'Å', min: 2.0, max: 7.5, step: 0.0001, keyStep: 0.01, digits: 3 },
  c: { id: 'c', symbol: 'c', unit: 'Å', min: 3.0, max: 8.5, step: 0.01, keyStep: 0.02, digits: 2 },
  fRatio: { id: 'fRatio', symbol: 'f_B / f_A', quantity: 'fj', unit: '', min: 0, max: 1, step: 0.01, keyStep: 0.02, digits: 2 }
}

export const INITIAL_PRESET: PresetId = 'si'
export const INITIAL_LAMBDA: LambdaPresetId = 'cuKa1'

export const NUMERICS = {
  /** Raggio x massimo del grafico I(2θ) in gradi. */
  twoThetaMin: 0,
  twoThetaMax: 180,
  /** Limite di sinθ/λ nella figura dell'alluminio (dispensa §14). */
  alFormFactorSMax: 0.8,
  /** Campioni della curva del fattore di forma. */
  formFactorSamples: 200,
  /** Peso della riga Kβ rispetto a Kα1 (tabella dispensa §12: 100 : 20). */
  kbetaWeight: 0.2
} as const

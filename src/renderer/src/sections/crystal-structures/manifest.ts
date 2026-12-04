/**
 * Manifest della sezione «Reticolo + base: le strutture»
 * (dispensa «Struttura cristallina» §10, §3, centro di inversione).
 */
import { IDEAL_C_OVER_A, IDEAL_WURTZITE_U } from '../../physics'
import type { QuantityId } from '../../ui/theme'

export type LatticeKind = 'sc' | 'fcc' | 'hex'
export type BasisOffset = '000' | 'half' | 'quarter'
export type HexBasisKind = 'single' | 'hcp' | 'wurtzite'
export type StructurePillId = 'nacl' | 'cscl' | 'diamond' | 'zincblende' | 'wurtzite' | 'hcp'

export type ParamId = 'a' | 'u'

export interface ParamSpec {
  readonly id: ParamId
  readonly symbol: string
  readonly quantity?: QuantityId
  readonly unit: string
  readonly min: number
  readonly max: number
  readonly step: number
  readonly digits: number
}

export const PARAMS: readonly ParamSpec[] = [
  { id: 'a', symbol: 'a', quantity: 'a', unit: 'Å', min: 2.5, max: 7.0, step: 0.01, digits: 2 },
  // u è il parametro interno della wurtzite (non lo spostamento fononico u_n): cursore neutro
  { id: 'u', symbol: 'u', unit: '', min: 0.3, max: 0.45, step: 0.001, digits: 3 }
]

export type PresetId =
  | 'si'
  | 'c'
  | 'ge'
  | 'sn'
  | 'zns'
  | 'gaas'
  | 'znse'
  | 'sic'
  | 'nacl'
  | 'lih'
  | 'mgo'
  | 'kcl'
  | 'kbr'
  | 'cscl'
  | 'cuzn'
  | 'gan'
  | 'wurtzite-ideal'
  | 'hcp-ideal'

export interface StructurePreset {
  readonly id: PresetId
  readonly kind: StructurePillId
  readonly lattice: LatticeKind
  readonly cubicOffset?: BasisOffset
  readonly hexBasis?: HexBasisKind
  readonly sameSpecies: boolean
  /** Costante reticolare a in Å se data dalla dispensa; assente per GaN, wurtzite ideale, HCP ideale. */
  readonly a?: number
  readonly cOverA?: number
  readonly u?: number
  readonly species: readonly [string, string]
}

export const PRESETS: readonly StructurePreset[] = [
  // Diamante (§10) — apertura su Si (a = 5,43 Å)
  { id: 'si', kind: 'diamond', lattice: 'fcc', cubicOffset: 'quarter', sameSpecies: true, a: 5.43, species: ['Si', 'Si'] },
  { id: 'c', kind: 'diamond', lattice: 'fcc', cubicOffset: 'quarter', sameSpecies: true, a: 3.57, species: ['C', 'C'] },
  { id: 'ge', kind: 'diamond', lattice: 'fcc', cubicOffset: 'quarter', sameSpecies: true, a: 5.66, species: ['Ge', 'Ge'] },
  { id: 'sn', kind: 'diamond', lattice: 'fcc', cubicOffset: 'quarter', sameSpecies: true, a: 6.49, species: ['Sn', 'Sn'] },
  // Zincoblenda (§10)
  { id: 'zns', kind: 'zincblende', lattice: 'fcc', cubicOffset: 'quarter', sameSpecies: false, a: 5.41, species: ['Zn', 'S'] },
  { id: 'gaas', kind: 'zincblende', lattice: 'fcc', cubicOffset: 'quarter', sameSpecies: false, a: 5.65, species: ['Ga', 'As'] },
  { id: 'znse', kind: 'zincblende', lattice: 'fcc', cubicOffset: 'quarter', sameSpecies: false, a: 5.67, species: ['Zn', 'Se'] },
  { id: 'sic', kind: 'zincblende', lattice: 'fcc', cubicOffset: 'quarter', sameSpecies: false, a: 4.35, species: ['Si', 'C'] },
  // NaCl (§10)
  { id: 'nacl', kind: 'nacl', lattice: 'fcc', cubicOffset: 'half', sameSpecies: false, a: 5.63, species: ['Na', 'Cl'] },
  { id: 'lih', kind: 'nacl', lattice: 'fcc', cubicOffset: 'half', sameSpecies: false, a: 4.08, species: ['Li', 'H'] },
  { id: 'mgo', kind: 'nacl', lattice: 'fcc', cubicOffset: 'half', sameSpecies: false, a: 4.2, species: ['Mg', 'O'] },
  { id: 'kcl', kind: 'nacl', lattice: 'fcc', cubicOffset: 'half', sameSpecies: false, a: 6.29, species: ['K', 'Cl'] },
  { id: 'kbr', kind: 'nacl', lattice: 'fcc', cubicOffset: 'half', sameSpecies: false, a: 6.59, species: ['K', 'Br'] },
  // CsCl (§10)
  { id: 'cscl', kind: 'cscl', lattice: 'sc', cubicOffset: 'half', sameSpecies: false, a: 4.11, species: ['Cs', 'Cl'] },
  { id: 'cuzn', kind: 'cscl', lattice: 'sc', cubicOffset: 'half', sameSpecies: false, a: 2.94, species: ['Cu', 'Zn'] },
  // Wurtzite (§10): GaN ha solo c/a ≃ 1,63 e u ≃ 0,38 (senza a numerica)
  {
    id: 'gan',
    kind: 'wurtzite',
    lattice: 'hex',
    hexBasis: 'wurtzite',
    sameSpecies: false,
    cOverA: 1.63,
    u: 0.38,
    species: ['Ga', 'N']
  },
  {
    id: 'wurtzite-ideal',
    kind: 'wurtzite',
    lattice: 'hex',
    hexBasis: 'wurtzite',
    sameSpecies: false,
    cOverA: IDEAL_C_OVER_A,
    u: IDEAL_WURTZITE_U,
    species: ['A', 'B']
  },
  // HCP (§9–§10)
  {
    id: 'hcp-ideal',
    kind: 'hcp',
    lattice: 'hex',
    hexBasis: 'hcp',
    sameSpecies: true,
    cOverA: IDEAL_C_OVER_A,
    species: ['A', 'A']
  }
]

export const INITIAL_PRESET: PresetId = 'si'
export const INITIAL_LATTICE: LatticeKind = 'fcc'
export const INITIAL_CUBIC_OFFSET: BasisOffset = 'quarter'
export const INITIAL_HEX_BASIS: HexBasisKind = 'wurtzite'
export const INITIAL_SAME_SPECIES = true
export const INITIAL_A = 5.43
export const INITIAL_U = IDEAL_WURTZITE_U
export const INITIAL_C_OVER_A = IDEAL_C_OVER_A
/** Valore interno in Å usato per disegnare in 3D quando la dispensa non dà un valore numerico di a. */
export const DISPLAY_A_FALLBACK = 3.6

export interface UMarker {
  readonly id: string
  readonly label: string
  readonly value: number
  readonly ideal?: boolean
}

export const U_MARKERS: readonly UMarker[] = [
  { id: 'ideal', label: '3/8 = 0,375 (ideale)', value: IDEAL_WURTZITE_U, ideal: true },
  { id: 'gan', label: 'GaN 0,38', value: 0.38 }
]

export const BRAVAIS_ANIM_MS = 700
export const INVERSION_ANIM_MS = 900

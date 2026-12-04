/**
 * Manifest della sezione «Reticoli cubici ed esagonale compatto»
 * (dispensa «Struttura cristallina» §7–§9).
 */
import { IDEAL_C_OVER_A, type Centering, type CrystalSystem } from '../../physics'
import type { QuantityId } from '../../ui/theme'

export type StructureKind = 'sc' | 'bcc' | 'fcc' | 'hex' | 'hcp'

export type ParamId = 'a' | 'rFactor' | 'cOverA'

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
  { id: 'a', symbol: 'a', quantity: 'a', unit: 'Å', min: 2.5, max: 6.5, step: 0.01, digits: 2 },
  { id: 'rFactor', symbol: 'R/R_{\\mathrm{cont}}', quantity: 'rAtom', unit: '', min: 0, max: 1, step: 0.01, digits: 2 },
  { id: 'cOverA', symbol: 'c/a', quantity: 'a', unit: '', min: 0.9, max: 2.0, step: 0.001, digits: 3 }
]

export type PresetId =
  | 'cu'
  | 'al'
  | 'au'
  | 'ar'
  | 'fe'
  | 'w'
  | 'na'
  | 'cs'
  | 'po'
  | 'mg'
  | 'co'
  | 'ti'
  | 'be'
  | 'zn'
  | 'hex-ca'
  | 'hex-ideal'

export interface CubicHcpPreset {
  readonly id: PresetId
  readonly structure: StructureKind
  /** Costante reticolare a in Å se data dalla dispensa; assente per Po, Co, Ti, Be, Zn e per i reticoli geometrici. */
  readonly a?: number
  /** c in Å (solo Mg). */
  readonly c?: number
  /** Rapporto c/a (esagonale semplice e HCP). */
  readonly cOverA?: number
  /** Simbolo chimico mostrato nella scheda valori. */
  readonly symbol?: string
}

/**
 * Preset della sezione dai valori delle tabelle §8 e §9 della dispensa (più Mg).
 * Etichette, note di misura e fonti stanno in `strings.ts`.
 */
export const PRESETS: readonly CubicHcpPreset[] = [
  // FCC (§8)
  { id: 'cu', structure: 'fcc', a: 3.61, symbol: 'Cu' },
  { id: 'al', structure: 'fcc', a: 4.05, symbol: 'Al' },
  { id: 'au', structure: 'fcc', a: 4.08, symbol: 'Au' },
  { id: 'ar', structure: 'fcc', a: 5.26, symbol: 'Ar' },
  // BCC (§8)
  { id: 'fe', structure: 'bcc', a: 2.87, symbol: 'Fe' },
  { id: 'w', structure: 'bcc', a: 3.16, symbol: 'W' },
  { id: 'na', structure: 'bcc', a: 4.23, symbol: 'Na' },
  { id: 'cs', structure: 'bcc', a: 6.05, symbol: 'Cs' },
  // SC (§8: nessun valore numerico di a nella dispensa)
  { id: 'po', structure: 'sc', symbol: 'Po' },
  // HCP (§9)
  { id: 'mg', structure: 'hcp', a: 3.21, c: 5.21, cOverA: 5.21 / 3.21, symbol: 'Mg' },
  { id: 'co', structure: 'hcp', cOverA: 1.62, symbol: 'Co' },
  { id: 'ti', structure: 'hcp', cOverA: 1.59, symbol: 'Ti' },
  { id: 'be', structure: 'hcp', cOverA: 1.58, symbol: 'Be' },
  { id: 'zn', structure: 'hcp', cOverA: 1.86, symbol: 'Zn' },
  // Esagonale semplice (§9)
  { id: 'hex-ca', structure: 'hex', cOverA: 1.0 },
  { id: 'hex-ideal', structure: 'hex', cOverA: IDEAL_C_OVER_A }
]

export const INITIAL_PRESET: PresetId = 'cu'
export const INITIAL_STRUCTURE: StructureKind = 'fcc'
export const INITIAL_A = 3.61
/** Valore interno in Å usato per il disegno 3D quando a non è dato numericamente (es. Po, Co, Ti, Be, Zn). */
export const DISPLAY_A_FALLBACK = 3.2
export const INITIAL_R_FACTOR = 0.5
export const INITIAL_C_OVER_A = IDEAL_C_OVER_A

export interface CAOverMarker {
  readonly id: string
  readonly label: string
  readonly value: number
  readonly ideal?: boolean
}

/** Segni notevoli sul cursore c/a (dispensa §9 r. 951–954). */
export const C_OVER_A_MARKERS: readonly CAOverMarker[] = [
  { id: 'be', label: 'Be 1,58', value: 1.58 },
  { id: 'ti', label: 'Ti 1,59', value: 1.59 },
  { id: 'mgco', label: 'Mg, Co 1,62', value: 1.62 },
  { id: 'ideal', label: '√(8/3) ≈ 1,633', value: IDEAL_C_OVER_A, ideal: true },
  { id: 'zn', label: 'Zn 1,86', value: 1.86 }
]

export type LayerLetter = 'A' | 'B' | 'C'

export const MAX_STACK_LAYERS = 7
export const INITIAL_STACK: readonly LayerLetter[] = ['A']

/** Parametri di default per la galleria dei 14 reticoli di Bravais (tabella r. 609–629). */
export type Bravais14Defaults = {
  readonly bRatio: number
  readonly cRatio: number
  readonly alphaDeg: number
  readonly betaDeg: number
  readonly gammaDeg: number
}

export const BRAVAIS_14_DEFAULTS: Record<CrystalSystem, Bravais14Defaults> = {
  cubic: { bRatio: 1, cRatio: 1, alphaDeg: 90, betaDeg: 90, gammaDeg: 90 },
  tetragonal: { bRatio: 1, cRatio: 1.45, alphaDeg: 90, betaDeg: 90, gammaDeg: 90 },
  orthorhombic: { bRatio: 1.25, cRatio: 1.55, alphaDeg: 90, betaDeg: 90, gammaDeg: 90 },
  hexagonal: { bRatio: 1, cRatio: IDEAL_C_OVER_A, alphaDeg: 90, betaDeg: 90, gammaDeg: 120 },
  trigonal: { bRatio: 1, cRatio: 1, alphaDeg: 72, betaDeg: 72, gammaDeg: 72 },
  monoclinic: { bRatio: 1.22, cRatio: 1.45, alphaDeg: 90, betaDeg: 108, gammaDeg: 90 },
  triclinic: { bRatio: 1.2, cRatio: 1.4, alphaDeg: 78, betaDeg: 104, gammaDeg: 112 }
}

export interface Bravais14Entry {
  readonly id: string
  readonly system: CrystalSystem
  readonly centering: Centering
}

export const BRAVAIS_14_ORDER: readonly Bravais14Entry[] = [
  { id: 'cubic-P', system: 'cubic', centering: 'P' },
  { id: 'cubic-I', system: 'cubic', centering: 'I' },
  { id: 'cubic-F', system: 'cubic', centering: 'F' },
  { id: 'tetragonal-P', system: 'tetragonal', centering: 'P' },
  { id: 'tetragonal-I', system: 'tetragonal', centering: 'I' },
  { id: 'orthorhombic-P', system: 'orthorhombic', centering: 'P' },
  { id: 'orthorhombic-I', system: 'orthorhombic', centering: 'I' },
  { id: 'orthorhombic-F', system: 'orthorhombic', centering: 'F' },
  { id: 'orthorhombic-C', system: 'orthorhombic', centering: 'C' },
  { id: 'hexagonal-P', system: 'hexagonal', centering: 'P' },
  { id: 'trigonal-R', system: 'trigonal', centering: 'R' },
  { id: 'monoclinic-P', system: 'monoclinic', centering: 'P' },
  { id: 'monoclinic-C', system: 'monoclinic', centering: 'C' },
  { id: 'triclinic-P', system: 'triclinic', centering: 'P' }
]

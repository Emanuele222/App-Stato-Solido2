/**
 * Manifest della sezione «Reticoli cubici ed esagonale compatto»
 * (dispensa «Struttura cristallina» §7 r. 592–741, §8 r. 744–880, §9 r. 884–972).
 */
import { IDEAL_C_OVER_A, type Centering, type CrystalSystem } from '../../physics'
import type { QuantityId } from '../../ui/theme'

export type StructureKind = 'sc' | 'bcc' | 'fcc' | 'hex' | 'hcp'

export type ParamId = 'a' | 'rFactor' | 'cOverA'

export interface ParamSpec {
  readonly id: ParamId
  readonly symbol: string
  readonly quantity: QuantityId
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
  /** c in Å (solo Mg di E26). */
  readonly c?: number
  /** Rapporto c/a (esagonale semplice e HCP). */
  readonly cOverA?: number
  /** Simbolo chimico mostrato nella scheda valori. */
  readonly symbol?: string
  /** Condizioni di misura (es. «a 4,2 K»). */
  readonly note?: string
  /** Riferimento alla dispensa. */
  readonly source: string
}

/**
 * Preset della sezione dai valori delle tabelle §8 (r. 758, 875–880) e §9 (r. 953–963),
 * più Mg da E26 (r. 3213, 3432–3437).
 */
export const PRESETS: readonly CubicHcpPreset[] = [
  // FCC (r. 876–878)
  { id: 'cu', structure: 'fcc', a: 3.61, symbol: 'Cu', source: 'tabella r. 876' },
  { id: 'al', structure: 'fcc', a: 4.05, symbol: 'Al', source: 'tabella r. 877 (altrove 4,0496 e 4,0495 Å)' },
  { id: 'au', structure: 'fcc', a: 4.08, symbol: 'Au', source: 'tabella r. 877' },
  { id: 'ar', structure: 'fcc', a: 5.26, symbol: 'Ar', note: 'a 4,2 K', source: 'tabella r. 878' },
  // BCC (r. 878–880)
  { id: 'fe', structure: 'bcc', a: 2.87, symbol: 'Fe', source: 'tabella r. 878' },
  { id: 'w', structure: 'bcc', a: 3.16, symbol: 'W', source: 'tabella r. 879 (E25 ricava 3,165 Å)' },
  { id: 'na', structure: 'bcc', a: 4.23, symbol: 'Na', note: 'a 5 K', source: 'tabella r. 880' },
  { id: 'cs', structure: 'bcc', a: 6.05, symbol: 'Cs', note: 'a 78 K', source: 'tabella r. 879' },
  // SC (r. 761–762: nessun valore numerico di a nella dispensa)
  { id: 'po', structure: 'sc', symbol: 'Po', source: 'r. 761–762 (senza valore numerico di a)' },
  // HCP (r. 953–954 e E26)
  {
    id: 'mg',
    structure: 'hcp',
    a: 3.21,
    c: 5.21,
    cOverA: 5.21 / 3.21,
    symbol: 'Mg',
    source: 'E26 r. 3213 (a = 3,21 Å, c = 5,21 Å → c/a = 1,623; tabella r. 953 dà c/a = 1,62)'
  },
  { id: 'co', structure: 'hcp', cOverA: 1.62, symbol: 'Co', source: 'tabella r. 953 (solo c/a)' },
  { id: 'ti', structure: 'hcp', cOverA: 1.59, symbol: 'Ti', source: 'tabella r. 953 (solo c/a)' },
  { id: 'be', structure: 'hcp', cOverA: 1.58, symbol: 'Be', source: 'tabella r. 954 (solo c/a)' },
  { id: 'zn', structure: 'hcp', cOverA: 1.86, symbol: 'Zn', source: 'tabella r. 954 (solo c/a)' },
  // Esagonale semplice (§9 r. 960–963)
  { id: 'hex-ca', structure: 'hex', cOverA: 1.0, source: '§9 r. 962–963 (c = a)' },
  { id: 'hex-ideal', structure: 'hex', cOverA: IDEAL_C_OVER_A, source: '§9 r. 960–961 (c = √(8/3)·a)' }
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

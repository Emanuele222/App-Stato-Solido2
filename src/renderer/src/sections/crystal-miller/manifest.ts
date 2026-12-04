/**
 * Manifest della sezione «Direzioni e piani: indici di Miller»
 * (Cristallografia, dispensa «Struttura cristallina» §11, §12–§14).
 */
import { IDEAL_C_OVER_A } from '../../physics'
import type { QuantityId } from '../../ui/theme'

/** Valori agganciati delle intercette finite in unità di a, b, c (opus-23-miller). */
export const FINITE_INTERCEPTS: readonly number[] = [
  -3,
  -2,
  -1,
  -0.5,
  -1 / 3,
  -0.25,
  0.25,
  1 / 3,
  0.5,
  1,
  2,
  3
]

/** Limite massimo di |t| sulle maniglie 3D prima dello sgancio su ∞. */
export const HANDLE_INF_THRESHOLD = 3.18
export const HANDLE_EXTENT = 3.35

export type PresetId =
  | 'p100'
  | 'p110'
  | 'p111'
  | 'p200'
  | 'p210'
  | 'p102'
  | 'p-102'
  | 'p233'
  | 'p221'

export interface MillerPreset {
  readonly id: PresetId
  readonly intercepts: readonly [number, number, number]
  readonly oblique?: boolean
}

/**
 * Le 9 righe della tabella §11 della dispensa (tab:miller).
 * Apertura: intercette 1, 1, 1 → (111) nella cella cubica.
 */
export const MILLER_PRESETS: readonly MillerPreset[] = [
  { id: 'p100', intercepts: [1, Infinity, Infinity] },
  { id: 'p110', intercepts: [1, 1, Infinity] },
  { id: 'p111', intercepts: [1, 1, 1] },
  { id: 'p200', intercepts: [0.5, Infinity, Infinity] },
  { id: 'p210', intercepts: [0.5, 1, Infinity] },
  { id: 'p102', intercepts: [1, Infinity, 0.5] },
  { id: 'p-102', intercepts: [-1, Infinity, 0.5] },
  { id: 'p233', intercepts: [3, 2, 2] },
  { id: 'p221', intercepts: [0.5, 0.5, 1], oblique: true }
]

export const INITIAL_PRESET: PresetId = 'p111'
export const INITIAL_INTERCEPTS: readonly [number, number, number] = [1, 1, 1]
export const INITIAL_HKL: readonly [number, number, number] = [1, 1, 1]

export const HKL_MIN = -3
export const HKL_MAX = 3

export const A_PARAM = {
  quantity: 'a' as QuantityId,
  symbol: 'a',
  unit: 'Å',
  min: 2.0,
  max: 7.0,
  step: 0.01,
  digits: 2,
  initial: 4.0
} as const

export type DirectionPresetId = 'd100' | 'd110' | 'd111' | 'd210' | 'd112' | 'd-1-10'

export interface DirectionPreset {
  readonly id: DirectionPresetId
  readonly mode: 'uvw' | 'points'
  readonly uvw: readonly [number, number, number]
  readonly p1: readonly [number, number, number]
  readonly p2: readonly [number, number, number]
}

/** Esempi della figura `direzioni` della dispensa (§11). */
export const DIRECTION_PRESETS: readonly DirectionPreset[] = [
  { id: 'd100', mode: 'uvw', uvw: [1, 0, 0], p1: [0, 0, 0], p2: [1, 0, 0] },
  { id: 'd110', mode: 'uvw', uvw: [1, 1, 0], p1: [0, 0, 0], p2: [1, 1, 0] },
  { id: 'd111', mode: 'uvw', uvw: [1, 1, 1], p1: [0, 0, 0], p2: [1, 1, 1] },
  { id: 'd210', mode: 'points', uvw: [2, 1, 0], p1: [0, 0, 0], p2: [1, 0.5, 0] },
  { id: 'd112', mode: 'points', uvw: [1, 1, 2], p1: [0, 0, 0], p2: [0.5, 0.5, 1] },
  { id: 'd-1-10', mode: 'points', uvw: [-1, -1, 0], p1: [1, 1, 0], p2: [0, 0, 0] }
]

/** Coordinate ammesse per i selettori P₁ e P₂ (0, ½, 1). */
export const POINT_FRAC_CHOICES: readonly number[] = [0, 0.5, 1]

export type NonCubicSystemId = 'tetragonal' | 'orthorhombic' | 'hexagonal' | 'monoclinic' | 'triclinic'

export interface NonCubicCellParams {
  readonly bRatio: number
  readonly cRatio: number
  readonly alphaDeg: number
  readonly betaDeg: number
  readonly gammaDeg: number
}

export const NON_CUBIC_SYSTEMS: readonly NonCubicSystemId[] = [
  'tetragonal',
  'orthorhombic',
  'hexagonal',
  'monoclinic',
  'triclinic'
]

export const NON_CUBIC_DEFAULTS: Record<NonCubicSystemId, NonCubicCellParams> = {
  tetragonal: { bRatio: 1, cRatio: 1.5, alphaDeg: 90, betaDeg: 90, gammaDeg: 90 },
  orthorhombic: { bRatio: 1.3, cRatio: 1.6, alphaDeg: 90, betaDeg: 90, gammaDeg: 90 },
  hexagonal: { bRatio: 1, cRatio: IDEAL_C_OVER_A, alphaDeg: 90, betaDeg: 90, gammaDeg: 120 },
  monoclinic: { bRatio: 1.25, cRatio: 1.45, alphaDeg: 90, betaDeg: 110, gammaDeg: 90 },
  triclinic: { bRatio: 1.25, cRatio: 1.15, alphaDeg: 82, betaDeg: 104, gammaDeg: 74 }
}

export type Lattice2DPresetId = 'square' | 'rectangular' | 'hexagonal' | 'oblique'

export interface Lattice2DParams {
  readonly a: number
  readonly ratio: number
  readonly phiDeg: number
}

export const LATTICE_2D_DEFAULTS: Record<Lattice2DPresetId, Lattice2DParams> = {
  square: { a: 2.8, ratio: 1, phiDeg: 90 },
  rectangular: { a: 2.6, ratio: 1.4, phiDeg: 90 },
  hexagonal: { a: 2.8, ratio: 1, phiDeg: 120 },
  oblique: { a: 2.6, ratio: 1.25, phiDeg: 72 }
}

export const FAMILY_2D_PRESETS: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [1, 1],
  [2, 1],
  [-1, 1],
  [2, 0]
]

/**
 * Stato della sezione «Laue ed Ewald» (Zustand).
 */
import { create } from 'zustand'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import {
  ANGLE_PARAM,
  A_PARAM,
  INITIAL_LATTICE_2D,
  INITIAL_MODE,
  KG_PARAM,
  KG_PRESETS,
  LAMBDA_PARAM,
  LAMBDA_PRESETS,
  LAUE_MAX_PARAM,
  LAUE_MIN_PARAM,
  N_PARAM,
  type EwaldMode,
  type Lattice2DId,
  type ViewId
} from './manifest'

export type TransitionKind = 'follow' | 'glide'

export interface RecipEwaldState {
  readonly view: ViewId
  readonly mode: EwaldMode
  readonly latticeKind: Lattice2DId
  readonly a: number
  readonly lambda: number
  readonly lambdaMin: number
  readonly lambdaMax: number
  readonly angleDeg: number
  readonly selectedId: string | null
  readonly kg: number
  readonly nAtoms: number
  readonly transition: TransitionKind
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setView(view: ViewId): void
  setMode(mode: EwaldMode): void
  selectLattice(kind: Lattice2DId): void
  setA(a: number): void
  setLambda(lambda: number): void
  selectLambdaPreset(id: string | null): void
  setLambdaMin(lambdaMin: number): void
  setLambdaMax(lambdaMax: number): void
  setAngle(angleDeg: number): void
  goToAngle(angleDeg: number, selectId?: string | null): void
  selectReflection(id: string | null): void
  setKg(kg: number, transition?: TransitionKind): void
  selectKgPreset(id: string | null): void
  setNAtoms(n: number): void
  setHighlight(q: QuantityId | null): void
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))
const roundTo = (x: number, decimals: number): number => {
  const f = 10 ** decimals
  return Math.round(x * f) / f
}

export const useRecipEwaldStore = create<RecipEwaldState>()((set, get) => {
  const pulse = (quantities: QuantityId[]): QuantityPulse => ({ quantities, seq: (get().pulse?.seq ?? 0) + 1 })
  return {
    view: 'ewald',
    mode: INITIAL_MODE,
    latticeKind: INITIAL_LATTICE_2D,
    a: A_PARAM.initial,
    lambda: LAMBDA_PARAM.initial,
    lambdaMin: LAUE_MIN_PARAM.initial,
    lambdaMax: LAUE_MAX_PARAM.initial,
    angleDeg: ANGLE_PARAM.initial,
    selectedId: null,
    kg: KG_PARAM.initial,
    nAtoms: N_PARAM.initial,
    transition: 'glide',
    highlight: null,
    pulse: null,

    setView(view) {
      set({ view })
    },

    setMode(mode) {
      set({ mode, selectedId: null, transition: 'glide' })
    },

    selectLattice(latticeKind) {
      set({ latticeKind, selectedId: null, transition: 'glide', pulse: pulse(['a']) })
    },

    setA(aVal) {
      const a = clamp(roundTo(aVal, 2), A_PARAM.min, A_PARAM.max)
      set({ a, transition: 'follow', pulse: pulse(['a']) })
    },

    setLambda(lamVal) {
      const lambda = clamp(roundTo(lamVal, 4), LAMBDA_PARAM.min, LAMBDA_PARAM.max)
      set({ lambda, transition: 'follow', pulse: pulse(['lambda']) })
    },

    selectLambdaPreset(id) {
      if (!id) return
      const p = LAMBDA_PRESETS.find((x) => x.id === id)
      if (!p) return
      set({ lambda: p.lambda, selectedId: null, transition: 'glide', pulse: pulse(['lambda']) })
    },

    setLambdaMin(v) {
      const st = get()
      const lambdaMin = clamp(roundTo(v, 2), LAUE_MIN_PARAM.min, Math.min(LAUE_MIN_PARAM.max, st.lambdaMax - 0.15))
      set({ lambdaMin, transition: 'follow', pulse: pulse(['lambda']) })
    },

    setLambdaMax(v) {
      const st = get()
      const lambdaMax = clamp(roundTo(v, 2), Math.max(LAUE_MAX_PARAM.min, st.lambdaMin + 0.15), LAUE_MAX_PARAM.max)
      set({ lambdaMax, transition: 'follow', pulse: pulse(['lambda']) })
    },

    setAngle(degVal) {
      const angleDeg = clamp(roundTo(degVal, 1), ANGLE_PARAM.min, ANGLE_PARAM.max)
      set({ angleDeg, transition: 'follow' })
    },

    goToAngle(degVal, selectId = null) {
      const angleDeg = clamp(roundTo(degVal, 2), ANGLE_PARAM.min, ANGLE_PARAM.max)
      set({ angleDeg, selectedId: selectId, transition: 'glide' })
    },

    selectReflection(selectedId) {
      set({ selectedId })
    },

    setKg(kgVal, transition = 'follow') {
      const kg = clamp(roundTo(kgVal, 2), KG_PARAM.min, KG_PARAM.max)
      set({ kg, transition })
    },

    selectKgPreset(id) {
      if (!id) return
      const p = KG_PRESETS.find((x) => x.id === id)
      if (!p) return
      const raw = p.valueForN(get().nAtoms)
      const kg = clamp(roundTo(raw, 2), KG_PARAM.min, KG_PARAM.max)
      set({ kg, transition: 'glide' })
    },

    setNAtoms(nVal) {
      const nAtoms = clamp(Math.round(nVal), N_PARAM.min, N_PARAM.max)
      set({ nAtoms, transition: 'glide' })
    },

    setHighlight(q) {
      if (get().highlight !== q) set({ highlight: q })
    }
  }
})

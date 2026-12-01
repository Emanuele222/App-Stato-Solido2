/**
 * Stato Zustand della sezione «Effetto Hall».
 */
import { create } from 'zustand'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import { DEFAULT_METAL_ID, metalById } from '../transport-common/metals'
import { HALL_PARAMS, INITIAL_PARAMS, type HallParamId, type HallParams } from './manifest'

export interface HallState {
  readonly params: HallParams
  readonly metalId: string
  /** Portatori positivi ipotetici (per capire il segno di R_H in Be e Zn). */
  readonly positiveCarriers: boolean
  readonly resetSeq: number
  readonly transition: 'follow' | 'glide'
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setParam(id: HallParamId, value: number): void
  selectMetal(id: string | null): void
  toggleCarriers(): void
  restart(): void
  setHighlight(q: QuantityId | null): void
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))

export const useHallStore = create<HallState>()((set, get) => ({
  params: INITIAL_PARAMS,
  metalId: DEFAULT_METAL_ID,
  positiveCarriers: false,
  resetSeq: 0,
  transition: 'follow',
  highlight: null,
  pulse: null,

  setParam(id, value) {
    const spec = HALL_PARAMS.find((p) => p.id === id)
    if (!spec) return
    const v = clamp(Math.round(value / spec.step) * spec.step, spec.min, spec.max)
    const seq = (get().pulse?.seq ?? 0) + 1
    set({ params: { ...get().params, [id]: Number(v.toFixed(4)) }, transition: 'follow', pulse: { quantities: [spec.quantity], seq } })
  },

  selectMetal(id) {
    if (id === null) return
    const seq = (get().pulse?.seq ?? 0) + 1
    set({ metalId: metalById(id).id, transition: 'glide', pulse: { quantities: ['n'], seq }, resetSeq: get().resetSeq + 1 })
  },

  toggleCarriers() {
    set({ positiveCarriers: !get().positiveCarriers, resetSeq: get().resetSeq + 1 })
  },

  restart() {
    set({ resetSeq: get().resetSeq + 1 })
  },

  setHighlight(q) {
    if (get().highlight !== q) set({ highlight: q })
  }
}))

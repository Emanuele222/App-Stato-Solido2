/**
 * Stato Zustand della sezione «Trasporto di Sommerfeld».
 */
import { create } from 'zustand'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import { DEFAULT_METAL_ID, metalById, roomTemperatureTauFs } from '../transport-common/metals'
import { INITIAL_PARAMS, SOMMERFELD_PARAMS, type SommerfeldParamId, type SommerfeldParams } from './manifest'

export interface SommerfeldState {
  readonly params: SommerfeldParams
  readonly metalId: string
  readonly tauFromMetal: boolean
  readonly fieldOn: boolean
  readonly transition: 'follow' | 'glide'
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setParam(id: SommerfeldParamId, value: number): void
  selectMetal(id: string | null): void
  toggleField(): void
  setHighlight(q: QuantityId | null): void
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))

export const useSommerfeldStore = create<SommerfeldState>()((set, get) => ({
  params: INITIAL_PARAMS,
  metalId: DEFAULT_METAL_ID,
  tauFromMetal: true,
  fieldOn: true,
  transition: 'follow',
  highlight: null,
  pulse: null,

  setParam(id, value) {
    const spec = SOMMERFELD_PARAMS.find((p) => p.id === id)
    if (!spec) return
    const v = clamp(Math.round(value / spec.step) * spec.step, spec.min, spec.max)
    const seq = (get().pulse?.seq ?? 0) + 1
    set({
      params: { ...get().params, [id]: Number(v.toFixed(4)) },
      tauFromMetal: id === 'tauFs' ? false : get().tauFromMetal,
      transition: 'follow',
      pulse: { quantities: [spec.quantity], seq }
    })
  },

  selectMetal(id) {
    if (id === null) {
      set({ tauFromMetal: false })
      return
    }
    const metal = metalById(id)
    const spec = SOMMERFELD_PARAMS[0]
    const tau = clamp(Math.round(roomTemperatureTauFs(metal) / spec.step) * spec.step, spec.min, spec.max)
    const seq = (get().pulse?.seq ?? 0) + 1
    set({ metalId: metal.id, tauFromMetal: true, params: { ...get().params, tauFs: tau }, transition: 'glide', pulse: { quantities: ['n', 'tau'], seq } })
  },

  toggleField() {
    const seq = (get().pulse?.seq ?? 0) + 1
    set({ fieldOn: !get().fieldOn, pulse: { quantities: ['Efield', 'k'], seq } })
  },

  setHighlight(q) {
    if (get().highlight !== q) set({ highlight: q })
  }
}))

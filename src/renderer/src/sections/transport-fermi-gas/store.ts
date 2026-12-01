/**
 * Stato Zustand della sezione «Gas di Fermi e Fermi–Dirac».
 */
import { create } from 'zustand'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import { DEFAULT_METAL_ID, metalById } from '../transport-common/metals'
import { INITIAL_TEMPERATURE_K, TEMPERATURE_PARAM, type FermiGasMode } from './manifest'

export interface FermiGasState {
  readonly temperatureK: number
  readonly metalId: string
  readonly mode: FermiGasMode
  readonly transition: 'follow' | 'glide'
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setTemperature(t: number, glide?: boolean): void
  selectMetal(id: string | null): void
  setMode(mode: FermiGasMode): void
  setHighlight(q: QuantityId | null): void
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))

export const useFermiGasStore = create<FermiGasState>()((set, get) => ({
  temperatureK: INITIAL_TEMPERATURE_K,
  metalId: DEFAULT_METAL_ID,
  mode: 'distribution',
  transition: 'follow',
  highlight: null,
  pulse: null,

  setTemperature(t, glide = false) {
    const p = TEMPERATURE_PARAM
    const v = clamp(glide ? Math.round(t) : Math.round(t / p.step) * p.step, p.min, p.max)
    const seq = (get().pulse?.seq ?? 0) + 1
    set({ temperatureK: v, transition: glide ? 'glide' : 'follow', pulse: { quantities: ['T'], seq } })
  },

  selectMetal(id) {
    if (id === null) return
    const seq = (get().pulse?.seq ?? 0) + 1
    set({ metalId: metalById(id).id, transition: 'glide', pulse: { quantities: ['n', 'EF'], seq } })
  },

  setMode(mode) {
    if (get().mode !== mode) set({ mode })
  },

  setHighlight(q) {
    if (get().highlight !== q) set({ highlight: q })
  }
}))

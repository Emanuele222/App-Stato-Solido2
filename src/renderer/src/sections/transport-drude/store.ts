/**
 * Stato Zustand della sezione «Drude: urti e legge di Ohm».
 */
import { create } from 'zustand'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import type { PlaybackSpeed } from '../../viz/PlaybackControls'
import { DEFAULT_METAL_ID, metalById, roomTemperatureTauFs } from '../transport-common/metals'
import { DRUDE_PARAMS, INITIAL_PARAMS, type DrudeParamId, type DrudeParams } from './manifest'

export interface DrudeState {
  readonly params: DrudeParams
  readonly metalId: string
  /** Vero se τ coincide con quello del metallo a temperatura ambiente. */
  readonly tauFromMetal: boolean
  readonly fieldOn: boolean
  readonly playing: boolean
  readonly speed: PlaybackSpeed
  /** Cresce a ogni «ricomincia»: la scena reinizializza il gas. */
  readonly resetSeq: number
  readonly transition: 'follow' | 'glide'
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setParam(id: DrudeParamId, value: number): void
  selectMetal(id: string | null): void
  toggleField(): void
  togglePlay(): void
  setSpeed(speed: PlaybackSpeed): void
  reset(): void
  setHighlight(q: QuantityId | null): void
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))

export const useDrudeStore = create<DrudeState>()((set, get) => ({
  params: INITIAL_PARAMS,
  metalId: DEFAULT_METAL_ID,
  tauFromMetal: true,
  fieldOn: true,
  playing: true,
  speed: 1,
  resetSeq: 0,
  transition: 'follow',
  highlight: null,
  pulse: null,

  setParam(id, value) {
    const spec = DRUDE_PARAMS.find((p) => p.id === id)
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
    const spec = DRUDE_PARAMS[0]
    const tau = clamp(Math.round(roomTemperatureTauFs(metal) / spec.step) * spec.step, spec.min, spec.max)
    const seq = (get().pulse?.seq ?? 0) + 1
    set({
      metalId: metal.id,
      tauFromMetal: true,
      params: { ...get().params, tauFs: tau },
      transition: 'glide',
      pulse: { quantities: ['n', 'tau'], seq }
    })
  },

  toggleField() {
    const seq = (get().pulse?.seq ?? 0) + 1
    set({ fieldOn: !get().fieldOn, pulse: { quantities: ['Efield'], seq } })
  },

  togglePlay() {
    set({ playing: !get().playing })
  },

  setSpeed(speed) {
    set({ speed })
  },

  reset() {
    set({ resetSeq: get().resetSeq + 1 })
  },

  setHighlight(q) {
    if (get().highlight !== q) set({ highlight: q })
  }
}))

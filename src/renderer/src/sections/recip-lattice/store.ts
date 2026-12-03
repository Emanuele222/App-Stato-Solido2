/**
 * Stato della sezione «Il reticolo reciproco» (Zustand).
 */
import { create } from 'zustand'
import type { Vec2 } from '../../physics/lattice'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import { HK_RANGE, INITIAL_HK, INITIAL_PRESET, PRESETS_2D, SHELLS, type Cubic3DId, type ViewId } from './manifest'
import { constrainVector } from './model'

export type TransitionKind = 'follow' | 'glide'

export interface RecipLatticeState {
  readonly view: ViewId
  /** Vettori primitivi di arrivo (Å). */
  readonly a1: Vec2
  readonly a2: Vec2
  readonly transition: TransitionKind
  readonly presetId: string | null
  readonly hk: Vec2
  readonly density: boolean
  readonly shells: number
  readonly cubic: Cubic3DId
  readonly showReciprocal3D: boolean
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setView(v: ViewId): void
  dragVector(id: 'a1' | 'a2', p: Vec2): void
  selectPreset(id: string | null): void
  setH(h: number): void
  setK(k: number): void
  pickG(h: number, k: number): void
  toggleDensity(): void
  setShells(n: number): void
  setCubic(id: Cubic3DId): void
  toggleReciprocal3D(): void
  setHighlight(q: QuantityId | null): void
}

const clampInt = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, Math.round(x)))

export const useRecipLatticeStore = create<RecipLatticeState>()((set, get) => {
  const pulse = (quantities: QuantityId[]): QuantityPulse => ({ quantities, seq: (get().pulse?.seq ?? 0) + 1 })
  return {
    view: 'planes',
    a1: INITIAL_PRESET.a1,
    a2: INITIAL_PRESET.a2,
    transition: 'glide',
    presetId: INITIAL_PRESET.id,
    hk: INITIAL_HK,
    density: false,
    shells: SHELLS.initial,
    cubic: 'fcc',
    showReciprocal3D: false,
    highlight: null,
    pulse: null,

    setView(view) {
      set({ view })
    },

    dragVector(id, p) {
      const st = get()
      const v = constrainVector(id, p, id === 'a1' ? st.a2 : st.a1)
      set({ [id]: v, transition: 'follow', presetId: null, pulse: pulse(['a']) } as Partial<RecipLatticeState>)
    },

    selectPreset(id) {
      const p = PRESETS_2D.find((x) => x.id === id)
      if (!p) {
        set({ presetId: null })
        return
      }
      set({ a1: p.a1, a2: p.a2, presetId: p.id, transition: 'glide', pulse: pulse(['a']) })
    },

    setH(h) {
      get().pickG(h, get().hk[1])
    },

    setK(k) {
      get().pickG(get().hk[0], k)
    },

    pickG(h, k) {
      const hk: Vec2 = [clampInt(h, HK_RANGE.min, HK_RANGE.max), clampInt(k, HK_RANGE.min, HK_RANGE.max)]
      const cur = get().hk
      if (hk[0] === cur[0] && hk[1] === cur[1]) return
      set({ hk, pulse: pulse(['hkl']) })
    },

    toggleDensity() {
      set({ density: !get().density, pulse: pulse(['n']) })
    },

    setShells(n) {
      set({ shells: clampInt(n, SHELLS.min, SHELLS.max), pulse: pulse(['n']) })
    },

    setCubic(cubic) {
      set({ cubic, pulse: pulse(['a']) })
    },

    toggleReciprocal3D() {
      set({ showReciprocal3D: !get().showReciprocal3D })
    },

    setHighlight(q) {
      if (get().highlight !== q) set({ highlight: q })
    }
  }
})

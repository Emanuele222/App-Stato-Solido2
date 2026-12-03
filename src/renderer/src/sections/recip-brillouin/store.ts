/**
 * Stato della sezione «Zone di Brillouin» (Zustand).
 */
import { create } from 'zustand'
import type { Vec2 } from '../../physics/lattice'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import {
  A_PARAM,
  INITIAL_K_IN_PI_OVER_A,
  INITIAL_LATTICE_2D,
  INITIAL_LATTICE_3D,
  SHELLS_PARAM,
  type Lattice2DId,
  type Lattice3DId,
  type ViewId
} from './manifest'
import { buildBrillouin2DModel, snapKToBraggLines } from './model'

export type TransitionKind = 'follow' | 'glide'

export interface RecipBrillouinState {
  readonly view: ViewId
  readonly lattice2d: Lattice2DId
  readonly a: number
  readonly transition: TransitionKind
  readonly shells: number
  /** Vettore k scelto dall'utente (Å⁻¹). */
  readonly k: Vec2
  /** Zona n ≥ 2 selezionata per il ripiegamento. */
  readonly foldZone: number
  /** Stato del pulsante «Ripiega». */
  readonly folded: boolean
  readonly lattice3d: Lattice3DId
  readonly autoRotate: boolean
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setView(v: ViewId): void
  selectLattice2D(id: Lattice2DId): void
  setA(a: number): void
  setShells(n: number): void
  dragK(raw: Vec2, snapRadius: number): void
  setFoldZone(n: number): void
  toggleFold(): void
  selectLattice3D(id: Lattice3DId): void
  setAutoRotate(on: boolean): void
  setHighlight(q: QuantityId | null): void
}

const initialK0 = Math.PI / A_PARAM.initial
const INITIAL_K: Vec2 = [INITIAL_K_IN_PI_OVER_A[0] * initialK0, INITIAL_K_IN_PI_OVER_A[1] * initialK0]

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))

function clampKToWindow(k: Vec2, kind: Lattice2DId, a: number, shells: number): Vec2 {
  const m = buildBrillouin2DModel(kind, a, shells)
  const lim = m.windowHalf * 0.94
  return [clamp(k[0], -lim, lim), clamp(k[1], -lim, lim)]
}

export const useRecipBrillouinStore = create<RecipBrillouinState>()((set, get) => {
  const pulse = (quantities: QuantityId[]): QuantityPulse => ({ quantities, seq: (get().pulse?.seq ?? 0) + 1 })
  return {
    view: 'zones2d',
    lattice2d: INITIAL_LATTICE_2D,
    a: A_PARAM.initial,
    transition: 'glide',
    shells: SHELLS_PARAM.initial,
    k: INITIAL_K,
    foldZone: 2,
    folded: false,
    lattice3d: INITIAL_LATTICE_3D,
    autoRotate: false,
    highlight: null,
    pulse: null,

    setView(view) {
      set({ view })
    },

    selectLattice2D(lattice2d) {
      const st = get()
      const k = clampKToWindow(st.k, lattice2d, st.a, st.shells)
      set({ lattice2d, k, transition: 'glide', pulse: pulse(['a']) })
    },

    setA(aVal) {
      const a = clamp(Math.round(aVal * 100) / 100, A_PARAM.min, A_PARAM.max)
      const st = get()
      const k = clampKToWindow(st.k, st.lattice2d, a, st.shells)
      set({ a, k, transition: 'follow', pulse: pulse(['a']) })
    },

    setShells(nVal) {
      const shells = clamp(Math.round(nVal), SHELLS_PARAM.min, SHELLS_PARAM.max)
      const st = get()
      const foldZone = shells >= 2 ? clamp(st.foldZone, 2, shells) : 2
      const folded = shells >= 2 ? st.folded : false
      const k = clampKToWindow(st.k, st.lattice2d, st.a, shells)
      set({ shells, foldZone, folded, k, pulse: pulse(['a']) })
    },

    dragK(raw, snapRadius) {
      const st = get()
      const m = buildBrillouin2DModel(st.lattice2d, st.a, st.shells)
      const res = snapKToBraggLines(raw, m.braggLines, snapRadius, m.windowHalf * 0.94)
      set({ k: res.k, pulse: pulse(['k']) })
    },

    setFoldZone(n) {
      const st = get()
      const maxZ = Math.max(2, st.shells)
      set({ foldZone: clamp(Math.round(n), 2, maxZ) })
    },

    toggleFold() {
      const st = get()
      if (st.shells < 2) return
      set({ folded: !st.folded })
    },

    selectLattice3D(lattice3d) {
      set({ lattice3d, pulse: pulse(['a']) })
    },

    setAutoRotate(autoRotate) {
      set({ autoRotate })
    },

    setHighlight(q) {
      if (get().highlight !== q) set({ highlight: q })
    }
  }
})

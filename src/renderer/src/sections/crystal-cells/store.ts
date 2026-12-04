/**
 * Stato della sezione «Celle: primitiva, convenzionale, Wigner–Seitz» (Zustand).
 */
import { create } from 'zustand'
import type { Vec2 } from '../../physics'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import {
  A3D,
  INITIAL_LATTICE_2D,
  INITIAL_LATTICE_3D,
  INITIAL_SHAPE,
  SHAPES_BY_LATTICE,
  WS_STEPS,
  type Lattice2DId,
  type Lattice3DId,
  type ShapeId
} from './manifest'

export type ViewId = 'build' | 'ws3d'
export type TransitionKind = 'follow' | 'glide'

export interface CellsState {
  readonly view: ViewId
  readonly lattice2d: Lattice2DId
  readonly shape: ShapeId
  /** Spostamento dell'origine della forma rispetto alla posizione di partenza (Å). */
  readonly offset: Vec2
  readonly transition: TransitionKind
  /** «Trasla per tutti gli R» attivo. */
  readonly translated: boolean
  /** Cella convenzionale traslata con tutti gli R invece che con il sottoreticolo. */
  readonly allR: boolean
  /** Cresce a ogni nuova traslazione: fa ripartire l'animazione. */
  readonly translateSeq: number
  /** Passo della costruzione di Wigner–Seitz (1–4). */
  readonly wsStep: number
  readonly lattice3d: Lattice3DId
  readonly a3d: number
  readonly showSecond: boolean
  readonly autoRotate: boolean
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setView(v: ViewId): void
  selectLattice2D(id: Lattice2DId): void
  selectShape(id: ShapeId): void
  setOffset(o: Vec2): void
  resetOrigin(): void
  toggleTranslate(): void
  toggleAllR(): void
  setWsStep(n: number): void
  selectLattice3D(id: Lattice3DId): void
  setA3D(a: number): void
  toggleSecond(): void
  setAutoRotate(on: boolean): void
  setHighlight(q: QuantityId | null): void
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))

export const useCellsStore = create<CellsState>()((set, get) => ({
  view: 'build',
  lattice2d: INITIAL_LATTICE_2D,
  shape: INITIAL_SHAPE,
  offset: [0, 0],
  transition: 'glide',
  translated: false,
  allR: false,
  translateSeq: 0,
  wsStep: WS_STEPS,
  lattice3d: INITIAL_LATTICE_3D,
  a3d: A3D.initial,
  showSecond: true,
  autoRotate: false,
  highlight: null,
  pulse: null,

  setView(v) {
    if (get().view !== v) set({ view: v })
  },

  selectLattice2D(id) {
    const st = get()
    if (st.lattice2d === id) return
    const shapes = SHAPES_BY_LATTICE[id]
    const shape = shapes.includes(st.shape) ? st.shape : 'primitive'
    const startObliqueWs = id === 'oblique' && shape === 'ws'
    set({
      lattice2d: id,
      shape,
      offset: [0, 0],
      transition: 'glide',
      allR: false,
      translated: startObliqueWs ? false : st.translated,
      translateSeq: st.translateSeq + 1,
      wsStep: startObliqueWs ? 1 : WS_STEPS,
      pulse: { quantities: ['a'], seq: (st.pulse?.seq ?? 0) + 1 }
    })
  },

  selectShape(id) {
    const st = get()
    if (st.shape === id || !SHAPES_BY_LATTICE[st.lattice2d].includes(id)) return
    set({
      shape: id,
      offset: [0, 0],
      transition: 'glide',
      allR: false,
      translateSeq: st.translateSeq + 1,
      // la costruzione di Wigner–Seitz parte dal primo passo, salvo con le copie già attive
      wsStep: id === 'ws' && !st.translated ? 1 : WS_STEPS,
      pulse: { quantities: ['a'], seq: (st.pulse?.seq ?? 0) + 1 }
    })
  },

  setOffset(o) {
    set({ offset: o, transition: 'follow' })
  },

  resetOrigin() {
    set({ offset: [0, 0], transition: 'glide' })
  },

  toggleTranslate() {
    const st = get()
    set({ translated: !st.translated, translateSeq: st.translateSeq + 1, wsStep: WS_STEPS })
  },

  toggleAllR() {
    const st = get()
    set({ allR: !st.allR, translateSeq: st.translateSeq + 1 })
  },

  setWsStep(n) {
    const step = clamp(Math.round(n), 1, WS_STEPS)
    const st = get()
    // le copie hanno senso solo con la cella finita
    set({ wsStep: step, translated: step < WS_STEPS ? false : st.translated })
  },

  selectLattice3D(id) {
    const st = get()
    if (st.lattice3d !== id) set({ lattice3d: id, pulse: { quantities: ['a'], seq: (st.pulse?.seq ?? 0) + 1 } })
  },

  setA3D(a) {
    const st = get()
    set({ a3d: clamp(a, A3D.min, A3D.max), pulse: { quantities: ['a'], seq: (st.pulse?.seq ?? 0) + 1 } })
  },

  toggleSecond() {
    set({ showSecond: !get().showSecond })
  },

  setAutoRotate(on) {
    set({ autoRotate: on })
  },

  setHighlight(q) {
    if (get().highlight !== q) set({ highlight: q })
  }
}))

/**
 * Stato della sezione «Reticolo, base e reticoli di Bravais 2D» (Zustand).
 */
import { create } from 'zustand'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import {
  DEFAULT_FRAC2,
  INITIAL_PARAMS,
  INITIAL_PRESET,
  LATTICE_PRESETS,
  M_MAX,
  M_MIN,
  PAIR_PRESETS,
  PARAMS,
  ROTATION_DEFAULT,
  ROTATION_MAX,
  ROTATION_MIN,
  type BasisCount,
  type Frac,
  type IntMatrix,
  type LatticeParams,
  type LatticePresetId,
  type PairPresetId,
  type ParamId
} from './manifest'

export type ViewId = 'lattice' | 'primitive'
export type ToolId = 'none' | 'translate' | 'rotate'
export type TransitionKind = 'follow' | 'glide'

/** Atomo identificato dalla cella (n₁, n₂) e dall'indice nella base. */
export interface AtomRef {
  readonly n1: number
  readonly n2: number
  readonly j: number
}

export interface Bravais2DState {
  readonly view: ViewId
  readonly params: LatticeParams
  readonly presetId: LatticePresetId | null
  readonly transition: TransitionKind
  readonly basisCount: BasisCount
  readonly frac1: Frac
  readonly frac2: Frac
  readonly sameSpecies: boolean
  readonly tool: ToolId
  readonly rotationOrder: number
  /** Atomo su cui si copia l'intorno dell'atomo d'origine (cella 0, atomo 0). */
  readonly target: AtomRef
  /** Cresce a ogni nuova traslazione o rotazione: fa ripartire l'animazione. */
  readonly toolSeq: number
  readonly m: IntMatrix
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setView(v: ViewId): void
  selectPreset(id: LatticePresetId | null): void
  setParam(id: ParamId, value: number): void
  /** Trascinamento delle maniglie: tutti i parametri insieme. */
  setLatticeFromDrag(p: LatticeParams): void
  setBasisCount(n: number): void
  setBasisFrac(j: 0 | 1, f: Frac): void
  toggleSpecies(): void
  setTool(t: ToolId): void
  setRotationOrder(n: number): void
  setTarget(t: AtomRef): void
  setM(i: 0 | 1, j: 0 | 1, value: number): void
  selectPair(id: PairPresetId | null): void
  setHighlight(q: QuantityId | null): void
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))

function defaultTarget(basisCount: BasisCount): AtomRef {
  return basisCount === 2 ? { n1: 1, n2: 0, j: 1 } : { n1: 1, n2: 0, j: 0 }
}

const initialPreset = LATTICE_PRESETS.find((p) => p.id === INITIAL_PRESET)!

export const useBravais2DStore = create<Bravais2DState>()((set, get) => ({
  view: 'lattice',
  params: INITIAL_PARAMS,
  presetId: initialPreset.id,
  transition: 'follow',
  basisCount: 1,
  frac1: [0, 0],
  frac2: DEFAULT_FRAC2,
  sameSpecies: true,
  tool: 'none',
  rotationOrder: ROTATION_DEFAULT,
  target: defaultTarget(1),
  toolSeq: 0,
  m: PAIR_PRESETS[0].m,
  highlight: null,
  pulse: null,

  setView(v) {
    if (get().view === v) return
    set({ view: v, tool: 'none' })
  },

  selectPreset(id) {
    if (id === null) {
      set({ presetId: null })
      return
    }
    const preset = LATTICE_PRESETS.find((p) => p.id === id)
    if (!preset) return
    const st = get()
    const seq = (st.pulse?.seq ?? 0) + 1
    // l'orientazione arriva per la via più breve (niente giri completi)
    const dTheta = ((((preset.params.thetaDeg - st.params.thetaDeg + 180) % 360) + 360) % 360) - 180
    const next: { -readonly [K in keyof Bravais2DState]?: Bravais2DState[K] } = {
      params: { ...preset.params, thetaDeg: st.params.thetaDeg + dTheta },
      presetId: id,
      transition: 'glide',
      pulse: { quantities: ['a'], seq },
      toolSeq: st.toolSeq + 1
    }
    if (preset.basis) {
      next.basisCount = preset.basis.count
      next.frac1 = preset.basis.frac1
      next.frac2 = preset.basis.frac2
      next.sameSpecies = preset.basis.sameSpecies
      next.target = defaultTarget(preset.basis.count)
    } else if (st.presetId === 'honeycomb' || st.presetId === 'nacl2d') {
      // si esce da un preset con base: si torna a un atomo per punto
      next.basisCount = 1
      next.frac1 = [0, 0]
      next.frac2 = DEFAULT_FRAC2
      next.sameSpecies = true
      next.target = defaultTarget(1)
    }
    set(next)
  },

  setParam(id, value) {
    const spec = PARAMS.find((p) => p.id === id)
    if (!spec) return
    const st = get()
    const seq = (st.pulse?.seq ?? 0) + 1
    set({
      params: { ...st.params, [id]: clamp(value, spec.min, spec.max) },
      presetId: null,
      transition: 'follow',
      pulse: spec.quantity ? { quantities: [spec.quantity], seq } : st.pulse
    })
  },

  setLatticeFromDrag(p) {
    const spec = (id: ParamId): { min: number; max: number } => PARAMS.find((x) => x.id === id)!
    const seq = (get().pulse?.seq ?? 0) + 1
    set({
      params: {
        a: clamp(p.a, spec('a').min, spec('a').max),
        ratio: clamp(p.ratio, spec('ratio').min, spec('ratio').max),
        phiDeg: clamp(p.phiDeg, spec('phiDeg').min, spec('phiDeg').max),
        thetaDeg: p.thetaDeg
      },
      presetId: null,
      transition: 'follow',
      pulse: { quantities: ['a'], seq }
    })
  },

  setBasisCount(n) {
    const count = clamp(Math.round(n), 0, 2) as BasisCount
    const st = get()
    if (count === st.basisCount) return
    set({
      basisCount: count,
      ...(count === 2 ? { frac2: DEFAULT_FRAC2 } : {}),
      transition: 'glide',
      presetId: st.presetId === 'honeycomb' || st.presetId === 'nacl2d' ? null : st.presetId,
      target: defaultTarget(count),
      toolSeq: st.toolSeq + 1
    })
  },

  setBasisFrac(j, f) {
    const st = get()
    set({
      ...(j === 0 ? { frac1: f } : { frac2: f }),
      transition: 'follow',
      presetId: st.presetId === 'honeycomb' || st.presetId === 'nacl2d' ? null : st.presetId
    })
  },

  toggleSpecies() {
    const st = get()
    set({
      sameSpecies: !st.sameSpecies,
      presetId: st.presetId === 'honeycomb' || st.presetId === 'nacl2d' ? null : st.presetId
    })
  },

  setTool(t) {
    const st = get()
    const next = st.tool === t ? 'none' : t
    set({ tool: next, toolSeq: st.toolSeq + 1, target: next === 'translate' ? defaultTarget(st.basisCount) : st.target })
  },

  setRotationOrder(n) {
    const st = get()
    set({ rotationOrder: clamp(Math.round(n), ROTATION_MIN, ROTATION_MAX), toolSeq: st.toolSeq + 1 })
  },

  setTarget(t) {
    const st = get()
    if (t.n1 === st.target.n1 && t.n2 === st.target.n2 && t.j === st.target.j) return
    set({ target: t, toolSeq: st.toolSeq + 1 })
  },

  setM(i, j, value) {
    const v = clamp(Math.round(value), M_MIN, M_MAX)
    const m = get().m
    const rows: [number, number][] = [[m[0][0], m[0][1]], [m[1][0], m[1][1]]]
    rows[i][j] = v
    set({ m: [rows[0], rows[1]] })
  },

  selectPair(id) {
    const p = PAIR_PRESETS.find((x) => x.id === id)
    if (p) set({ m: p.m })
  },

  setHighlight(q) {
    if (get().highlight !== q) set({ highlight: q })
  }
}))

/**
 * Stato Zustand della sezione «Reticoli cubici ed esagonale compatto».
 */
import { create } from 'zustand'
import { cellAnglesValid, constrainCellParams, IDEAL_C_OVER_A, validAngleRange } from '../../physics'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import {
  BRAVAIS_14_DEFAULTS,
  BRAVAIS_14_ORDER,
  DISPLAY_A_FALLBACK,
  INITIAL_A,
  INITIAL_C_OVER_A,
  INITIAL_PRESET,
  INITIAL_R_FACTOR,
  INITIAL_STACK,
  INITIAL_STRUCTURE,
  MAX_STACK_LAYERS,
  PARAMS,
  PRESETS,
  type Bravais14Defaults,
  type LayerLetter,
  type ParamId,
  type PresetId,
  type StructureKind
} from './manifest'

export type ViewId = 'cell' | 'stack'

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))
const DEG = Math.PI / 180

const DEFAULT_PRESET_FOR_STRUCTURE: Record<StructureKind, PresetId> = {
  sc: 'po',
  bcc: 'fe',
  fcc: 'cu',
  hex: 'hex-ca',
  hcp: 'mg'
}

export interface CubicHcpState {
  readonly view: ViewId
  readonly structure: StructureKind
  readonly presetId: PresetId | null
  readonly a: number
  readonly hasRealA: boolean
  readonly rFactor: number
  readonly cOverA: number
  readonly transition: 'follow' | 'glide'
  readonly showFirstNeighbors: boolean
  readonly showSecondNeighbors: boolean
  readonly showPrimitiveCell: boolean
  readonly showCounting: boolean
  readonly pickedKey: string | null
  readonly layers: readonly LayerLetter[]
  readonly show14Lattices: boolean
  readonly bravais14Id: string
  readonly bravais14Params: Bravais14Defaults
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setView(v: ViewId): void
  selectStructure(kind: StructureKind): void
  selectPreset(id: PresetId | null): void
  setParam(id: ParamId, value: number): void
  setCOverAValue(value: number): void
  toggleFirstNeighbors(): void
  toggleSecondNeighbors(): void
  togglePrimitiveCell(): void
  toggleCounting(): void
  setPickedKey(key: string | null): void
  addLayer(letter: LayerLetter): void
  removeLastLayer(): void
  resetLayers(): void
  setStackPreset(kind: 'hcp' | 'fcc'): void
  toggle14Lattices(): void
  selectBravais14(id: string): void
  setBravais14Param(key: keyof Bravais14Defaults, value: number): void
  setHighlight(q: QuantityId | null): void
}

function pulseFor(prev: QuantityPulse | null, q: QuantityId): QuantityPulse {
  return { quantities: [q], seq: (prev?.seq ?? 0) + 1 }
}

export const useCubicHcpStore = create<CubicHcpState>()((set, get) => ({
  view: 'cell',
  structure: INITIAL_STRUCTURE,
  presetId: INITIAL_PRESET,
  a: INITIAL_A,
  hasRealA: true,
  rFactor: INITIAL_R_FACTOR,
  cOverA: INITIAL_C_OVER_A,
  transition: 'glide',
  showFirstNeighbors: false,
  showSecondNeighbors: false,
  showPrimitiveCell: false,
  showCounting: false,
  pickedKey: null,
  layers: INITIAL_STACK,
  show14Lattices: false,
  bravais14Id: 'cubic-P',
  bravais14Params: BRAVAIS_14_DEFAULTS.cubic,
  highlight: null,
  pulse: null,

  setView(v) {
    const st = get()
    if (st.view === v) return
    if (v === 'stack' && st.structure === 'hex' && st.cOverA < 1.2) {
      set({ view: v, show14Lattices: false, cOverA: IDEAL_C_OVER_A, presetId: null, transition: 'glide' })
      return
    }
    set({ view: v, show14Lattices: false, transition: 'glide' })
  },

  selectStructure(kind) {
    const presetId = DEFAULT_PRESET_FOR_STRUCTURE[kind]
    get().selectPreset(presetId)
    set({ show14Lattices: false, transition: 'glide' })
  },

  selectPreset(id) {
    const st = get()
    if (id === null) {
      set({
        presetId: null,
        hasRealA: true,
        show14Lattices: false,
        transition: 'glide'
      })
      return
    }
    const preset = PRESETS.find((p) => p.id === id)
    if (!preset) return
    const hasRealA = preset.a !== undefined
    const a = preset.a ?? DISPLAY_A_FALLBACK
    const cOverA = preset.cOverA ?? (preset.structure === 'hcp' ? IDEAL_C_OVER_A : 1)
    set({
      structure: preset.structure,
      presetId: id,
      a,
      hasRealA,
      cOverA,
      pickedKey: null,
      show14Lattices: false,
      transition: 'glide',
      pulse: pulseFor(st.pulse, 'a')
    })
  },

  setParam(id, value) {
    const spec = PARAMS.find((p) => p.id === id)
    if (!spec) return
    const v = clamp(value, spec.min, spec.max)
    const st = get()
    if (id === 'a') {
      set({ a: v, hasRealA: true, presetId: null, transition: 'follow', pulse: pulseFor(st.pulse, 'a') })
    } else if (id === 'rFactor') {
      set({ rFactor: v, transition: 'follow', pulse: pulseFor(st.pulse, 'rAtom') })
    } else {
      set({
        cOverA: v,
        presetId: st.structure === 'hcp' || st.structure === 'hex' ? null : st.presetId,
        transition: 'follow',
        pulse: pulseFor(st.pulse, 'a')
      })
    }
  },

  setCOverAValue(value) {
    get().setParam('cOverA', value)
    set({ transition: 'glide' })
  },

  toggleFirstNeighbors() {
    set((s) => ({ showFirstNeighbors: !s.showFirstNeighbors }))
  },

  toggleSecondNeighbors() {
    set((s) => ({ showSecondNeighbors: !s.showSecondNeighbors }))
  },

  togglePrimitiveCell() {
    set((s) => ({ showPrimitiveCell: !s.showPrimitiveCell }))
  },

  toggleCounting() {
    set((s) => ({ showCounting: !s.showCounting }))
  },

  setPickedKey(key) {
    set({ pickedKey: key })
  },

  addLayer(letter) {
    const layers = get().layers
    if (layers.length >= MAX_STACK_LAYERS) return
    if (layers[layers.length - 1] === letter) return
    set({ layers: [...layers, letter], transition: 'glide' })
  },

  removeLastLayer() {
    const layers = get().layers
    if (layers.length <= 1) return
    set({ layers: layers.slice(0, -1), transition: 'glide' })
  },

  resetLayers() {
    set({ layers: ['A'], transition: 'glide' })
  },

  setStackPreset(kind) {
    const st = get()
    const clearPreset = st.structure === 'hcp' || st.structure === 'hex'
    if (kind === 'hcp') {
      set({
        layers: ['A', 'B', 'A', 'B'],
        cOverA: IDEAL_C_OVER_A,
        transition: 'glide',
        ...(clearPreset ? { presetId: null } : {})
      })
    } else {
      set({
        layers: ['A', 'B', 'C', 'A', 'B', 'C'],
        cOverA: IDEAL_C_OVER_A,
        transition: 'glide',
        ...(clearPreset ? { presetId: null } : {})
      })
    }
  },

  toggle14Lattices() {
    set((s) => ({ show14Lattices: !s.show14Lattices, transition: 'glide' }))
  },

  selectBravais14(id) {
    const entry = BRAVAIS_14_ORDER.find((e) => e.id === id)
    if (!entry) return
    set({
      bravais14Id: id,
      bravais14Params: BRAVAIS_14_DEFAULTS[entry.system],
      show14Lattices: true,
      transition: 'glide'
    })
  },

  setBravais14Param(key, value) {
    const st = get()
    const entry = BRAVAIS_14_ORDER.find((e) => e.id === st.bravais14Id)
    if (!entry) return
    const next = { ...st.bravais14Params, [key]: value }
    const range = validAngleRange(entry.system)
    if (range) {
      const minDeg = range.min / DEG + 20
      const maxDeg = range.max / DEG - 2
      if (range.angle === 'alpha') next.alphaDeg = clamp(next.alphaDeg, minDeg, maxDeg)
      else next.betaDeg = clamp(next.betaDeg, minDeg, maxDeg)
    }
    const constrained = constrainCellParams(entry.system, {
      a: 1,
      b: next.bRatio,
      c: next.cRatio,
      alpha: next.alphaDeg * DEG,
      beta: next.betaDeg * DEG,
      gamma: next.gammaDeg * DEG
    })
    if (!cellAnglesValid(constrained)) return
    set({ bravais14Params: next, transition: 'follow' })
  },

  setHighlight(q) {
    if (get().highlight !== q) set({ highlight: q })
  }
}))

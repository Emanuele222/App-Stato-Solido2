/**
 * Stato Zustand della sezione «Direzioni e piani: indici di Miller».
 */
import { create } from 'zustand'
import { cellAnglesValid, constrainCellParams, validAngleRange, type CrystalSystem } from '../../physics'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import {
  A_PARAM,
  DIRECTION_PRESETS,
  INITIAL_HKL,
  INITIAL_INTERCEPTS,
  INITIAL_PRESET,
  LATTICE_2D_DEFAULTS,
  MILLER_PRESETS,
  NON_CUBIC_DEFAULTS,
  type DirectionPresetId,
  type Lattice2DParams,
  type Lattice2DPresetId,
  type NonCubicCellParams,
  type NonCubicSystemId,
  type PresetId
} from './manifest'
import { clamp, interceptsFromHkl, snapIntercept } from './model'

export type ViewId = 'plane3d' | 'family2d'
export type InputMode = 'intercepts' | 'hkl'
export type DirectionMode = 'uvw' | 'points'

const DEG = Math.PI / 180

function pulseFor(prev: QuantityPulse | null, q: QuantityId): QuantityPulse {
  return { quantities: [q], seq: (prev?.seq ?? 0) + 1 }
}

export interface MillerState {
  readonly view: ViewId
  readonly mode: InputMode
  readonly presetId: PresetId | null
  readonly intercepts: readonly [number, number, number]
  readonly lastFinite: readonly [number, number, number]
  readonly hklInput: readonly [number, number, number]
  readonly a: number
  readonly showDirections: boolean
  readonly directionMode: DirectionMode
  readonly directionPresetId: DirectionPresetId | null
  readonly uvwInput: readonly [number, number, number]
  readonly p1: readonly [number, number, number]
  readonly p2: readonly [number, number, number]
  readonly nonCubicOpen: boolean
  readonly nonCubicSystem: NonCubicSystemId
  readonly autoObliqueFromPreset: boolean
  readonly cellParams: NonCubicCellParams
  readonly lattice2dPreset: Lattice2DPresetId | null
  readonly lattice2dParams: Lattice2DParams
  readonly hk2d: readonly [number, number]
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null
  readonly transition: 'follow' | 'glide'

  setView(view: ViewId): void
  setMode(mode: InputMode): void
  selectPreset(id: PresetId | null): void
  setIntercept(axis: 0 | 1 | 2, rawValue: number): void
  toggleAxisInfinity(axis: 0 | 1 | 2): void
  setHklComponent(axis: 0 | 1 | 2, value: number): void
  setA(value: number): void
  toggleDirections(): void
  setDirectionMode(mode: DirectionMode): void
  selectDirectionPreset(id: DirectionPresetId): void
  setUvwComponent(axis: 0 | 1 | 2, value: number): void
  setEndpoint(which: 'p1' | 'p2', axis: 0 | 1 | 2, value: number): void
  toggleNonCubic(): void
  selectNonCubicSystem(system: NonCubicSystemId): void
  setNonCubicParam(key: keyof NonCubicCellParams, value: number): void
  selectLattice2DPreset(id: Lattice2DPresetId): void
  setLattice2DParam(key: keyof Lattice2DParams, value: number): void
  setLattice2DFromDrag(params: Lattice2DParams): void
  setHk2d(axis: 0 | 1, value: number): void
  selectHk2dPreset(hk: readonly [number, number]): void
  setHighlight(q: QuantityId | null): void
}

export const useMillerStore = create<MillerState>()((set, get) => ({
  view: 'plane3d',
  mode: 'intercepts',
  presetId: INITIAL_PRESET,
  intercepts: INITIAL_INTERCEPTS,
  lastFinite: [1, 1, 1],
  hklInput: INITIAL_HKL,
  a: A_PARAM.initial,
  showDirections: false,
  directionMode: 'uvw',
  directionPresetId: 'd111',
  uvwInput: [1, 1, 1],
  p1: [0, 0, 0],
  p2: [1, 1, 1],
  nonCubicOpen: false,
  nonCubicSystem: 'tetragonal',
  autoObliqueFromPreset: false,
  cellParams: NON_CUBIC_DEFAULTS.tetragonal,
  lattice2dPreset: 'square',
  lattice2dParams: LATTICE_2D_DEFAULTS.square,
  hk2d: [1, 0],
  highlight: null,
  pulse: null,
  transition: 'glide',

  setView(view) {
    if (get().view === view) return
    set({ view, transition: 'glide' })
  },

  setMode(mode) {
    const st = get()
    if (st.mode === mode) return
    if (mode === 'hkl') {
      // Sincronizza gli stepper (h, k, l) con l'eventuale piano corrente (clamped a [-3, 3])
      // usando le intercette finite
      const toInt = (x: number): number => {
        if (!Number.isFinite(x)) return 0
        return clamp(Math.round(1 / x), -3, 3)
      }
      const nextHkl: [number, number, number] = [toInt(st.intercepts[0]), toInt(st.intercepts[1]), toInt(st.intercepts[2])]
      const nonZero = nextHkl[0] !== 0 || nextHkl[1] !== 0 || nextHkl[2] !== 0
      set({
        mode: 'hkl',
        hklInput: nonZero ? nextHkl : [1, 1, 1],
        presetId: null,
        transition: 'glide',
        pulse: pulseFor(st.pulse, 'hkl')
      })
    } else {
      const nextInt = interceptsFromHkl(st.hklInput)
      const nextFinite = [
        Number.isFinite(nextInt[0]) ? nextInt[0] : st.lastFinite[0],
        Number.isFinite(nextInt[1]) ? nextInt[1] : st.lastFinite[1],
        Number.isFinite(nextInt[2]) ? nextInt[2] : st.lastFinite[2]
      ] as const
      set({
        mode: 'intercepts',
        intercepts: nextInt,
        lastFinite: nextFinite,
        presetId: null,
        transition: 'glide',
        pulse: pulseFor(st.pulse, 'hkl')
      })
    }
  },

  selectPreset(id) {
    const st = get()
    if (id === null) {
      set({ presetId: null, transition: 'glide' })
      return
    }
    const preset = MILLER_PRESETS.find((p) => p.id === id)
    if (!preset) return
    const nextFinite = [
      Number.isFinite(preset.intercepts[0]) ? preset.intercepts[0] : st.lastFinite[0],
      Number.isFinite(preset.intercepts[1]) ? preset.intercepts[1] : st.lastFinite[1],
      Number.isFinite(preset.intercepts[2]) ? preset.intercepts[2] : st.lastFinite[2]
    ] as const
    if (preset.oblique) {
      set({
        view: 'plane3d',
        mode: 'intercepts',
        presetId: id,
        intercepts: preset.intercepts,
        lastFinite: nextFinite,
        nonCubicOpen: true,
        nonCubicSystem: 'triclinic',
        autoObliqueFromPreset: true,
        cellParams: NON_CUBIC_DEFAULTS.triclinic,
        transition: 'glide',
        pulse: pulseFor(st.pulse, 'hkl')
      })
    } else {
      const restoreCubic = st.autoObliqueFromPreset
      set({
        view: 'plane3d',
        mode: 'intercepts',
        presetId: id,
        intercepts: preset.intercepts,
        lastFinite: nextFinite,
        ...(restoreCubic ? { nonCubicOpen: false, autoObliqueFromPreset: false } : {}),
        transition: 'glide',
        pulse: pulseFor(st.pulse, 'hkl')
      })
    }
  },

  setIntercept(axis, rawValue) {
    const st = get()
    const snapped = snapIntercept(rawValue)
    const nextInt: [number, number, number] = [st.intercepts[0], st.intercepts[1], st.intercepts[2]]
    nextInt[axis] = snapped
    const nextFinite: [number, number, number] = [st.lastFinite[0], st.lastFinite[1], st.lastFinite[2]]
    if (Number.isFinite(snapped)) nextFinite[axis] = snapped
    set({
      intercepts: nextInt,
      lastFinite: nextFinite,
      presetId: null,
      transition: 'follow',
      pulse: pulseFor(st.pulse, 'hkl')
    })
  },

  toggleAxisInfinity(axis) {
    const st = get()
    const cur = st.intercepts[axis]
    const nextInt: [number, number, number] = [st.intercepts[0], st.intercepts[1], st.intercepts[2]]
    nextInt[axis] = Number.isFinite(cur) ? Infinity : st.lastFinite[axis]
    set({
      intercepts: nextInt,
      presetId: null,
      transition: 'glide',
      pulse: pulseFor(st.pulse, 'hkl')
    })
  },

  setHklComponent(axis, value) {
    const st = get()
    const next: [number, number, number] = [st.hklInput[0], st.hklInput[1], st.hklInput[2]]
    next[axis] = clamp(Math.round(value), -3, 3)
    set({
      hklInput: next,
      presetId: null,
      transition: 'glide',
      pulse: pulseFor(st.pulse, 'hkl')
    })
  },

  setA(value) {
    const v = clamp(value, A_PARAM.min, A_PARAM.max)
    set((st) => ({
      a: v,
      transition: 'follow',
      pulse: pulseFor(st.pulse, 'a')
    }))
  },

  toggleDirections() {
    set((st) => ({ showDirections: !st.showDirections, transition: 'glide' }))
  },

  setDirectionMode(directionMode) {
    set({ directionMode, directionPresetId: null, transition: 'glide' })
  },

  selectDirectionPreset(id) {
    const p = DIRECTION_PRESETS.find((x) => x.id === id)
    if (!p) return
    set((st) => ({
      showDirections: true,
      directionMode: p.mode,
      directionPresetId: id,
      uvwInput: p.uvw,
      p1: p.p1,
      p2: p.p2,
      transition: 'glide',
      pulse: pulseFor(st.pulse, 'hkl')
    }))
  },

  setUvwComponent(axis, value) {
    const st = get()
    const next: [number, number, number] = [st.uvwInput[0], st.uvwInput[1], st.uvwInput[2]]
    next[axis] = clamp(Math.round(value), -3, 3)
    set({
      uvwInput: next,
      directionPresetId: null,
      transition: 'glide',
      pulse: pulseFor(st.pulse, 'hkl')
    })
  },

  setEndpoint(which, axis, value) {
    const st = get()
    const next: [number, number, number] =
      which === 'p1' ? [st.p1[0], st.p1[1], st.p1[2]] : [st.p2[0], st.p2[1], st.p2[2]]
    next[axis] = value
    set({
      [which]: next,
      directionPresetId: null,
      transition: 'glide',
      pulse: pulseFor(st.pulse, 'hkl')
    })
  },

  toggleNonCubic() {
    set((st) => ({
      nonCubicOpen: !st.nonCubicOpen,
      autoObliqueFromPreset: false,
      transition: 'glide'
    }))
  },

  selectNonCubicSystem(system) {
    set((st) => ({
      nonCubicOpen: true,
      nonCubicSystem: system,
      autoObliqueFromPreset: false,
      cellParams: NON_CUBIC_DEFAULTS[system],
      transition: 'glide',
      pulse: pulseFor(st.pulse, 'a')
    }))
  },

  setNonCubicParam(key, value) {
    const st = get()
    const sys: CrystalSystem = st.nonCubicSystem
    const clampedValue =
      key === 'bRatio'
        ? clamp(value, 0.6, 1.8)
        : key === 'cRatio'
          ? clamp(value, 0.6, 2.0)
          : clamp(value, 45, 135)
    const next: NonCubicCellParams = { ...st.cellParams, [key]: clampedValue }
    const range = validAngleRange(sys)
    if (range) {
      const minDeg = range.min / DEG + 30
      const maxDeg = range.max / DEG - 30
      if (range.angle === 'alpha') {
        Object.assign(next, { alphaDeg: clamp(next.alphaDeg, minDeg, maxDeg) })
      } else {
        Object.assign(next, { betaDeg: clamp(next.betaDeg, minDeg, maxDeg) })
      }
    }
    const constrained = constrainCellParams(sys, {
      a: 1,
      b: next.bRatio,
      c: next.cRatio,
      alpha: next.alphaDeg * DEG,
      beta: next.betaDeg * DEG,
      gamma: next.gammaDeg * DEG
    })
    if (!cellAnglesValid(constrained)) return
    set({
      cellParams: {
        bRatio: constrained.b,
        cRatio: constrained.c,
        alphaDeg: Math.round((constrained.alpha / DEG) * 100) / 100,
        betaDeg: Math.round((constrained.beta / DEG) * 100) / 100,
        gammaDeg: Math.round((constrained.gamma / DEG) * 100) / 100
      },
      autoObliqueFromPreset: false,
      transition: 'follow',
      pulse: key === 'bRatio' || key === 'cRatio' ? pulseFor(st.pulse, 'a') : st.pulse
    })
  },

  selectLattice2DPreset(id) {
    set((st) => ({
      lattice2dPreset: id,
      lattice2dParams: LATTICE_2D_DEFAULTS[id],
      transition: 'glide',
      pulse: pulseFor(st.pulse, 'a')
    }))
  },

  setLattice2DParam(key, value) {
    set((st) => ({
      lattice2dPreset: null,
      lattice2dParams: { ...st.lattice2dParams, [key]: value },
      transition: 'follow',
      pulse: key === 'phiDeg' ? st.pulse : pulseFor(st.pulse, 'a')
    }))
  },

  setLattice2DFromDrag(params) {
    set({
      lattice2dPreset: null,
      lattice2dParams: params,
      transition: 'follow'
    })
  },

  setHk2d(axis, value) {
    const st = get()
    const next: [number, number] = [st.hk2d[0], st.hk2d[1]]
    next[axis] = clamp(Math.round(value), -3, 3)
    set({
      hk2d: next,
      transition: 'glide',
      pulse: pulseFor(st.pulse, 'hkl')
    })
  },

  selectHk2dPreset(hk) {
    set((st) => ({
      hk2d: hk,
      transition: 'glide',
      pulse: pulseFor(st.pulse, 'hkl')
    }))
  },

  setHighlight(highlight) {
    if (get().highlight !== highlight) set({ highlight })
  }
}))

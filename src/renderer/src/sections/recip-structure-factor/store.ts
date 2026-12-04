/**
 * Store Zustand per «Fattore di struttura e diffrattogramma di polvere».
 */
import { create } from 'zustand'
import { IDEAL_C_OVER_A } from '../../physics/structures'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import {
  INITIAL_LAMBDA,
  INITIAL_PRESET,
  PARAMS,
  SECTION_PRESETS,
  STRUCTURE_OPTIONS,
  type LambdaPresetId,
  type PresetId,
  type StructureKind,
  type ViewId
} from './manifest'
import { computePowderModel } from './model'

export type TransitionKind = 'follow' | 'glide'

export interface StructureFactorStoreState {
  readonly view: ViewId
  readonly showFormFactorTool: boolean
  readonly formFactorNorm: boolean
  readonly presetId: PresetId | null
  readonly structure: StructureKind
  readonly a: number
  readonly c: number
  readonly fRatio: number
  readonly lambdaId: LambdaPresetId
  readonly showKbeta: boolean
  readonly showExtinct: boolean
  readonly useFormFactor: boolean
  /** Chiave famiglia del picco selezionato (es. "1,1,1"). */
  readonly selectedFamilyKey: string
  readonly hoveredPeakId: string | null
  readonly transition: TransitionKind
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setView(v: ViewId): void
  toggleFormFactorTool(): void
  toggleFormFactorNorm(): void
  selectPreset(id: PresetId | null): void
  setStructure(kind: StructureKind): void
  setA(a: number): void
  setC(c: number): void
  setFRatio(r: number): void
  setLambdaId(id: LambdaPresetId): void
  toggleKbeta(): void
  toggleExtinct(): void
  toggleFormFactor(): void
  selectPeakByFamily(fKey: string): void
  openPhasorsForFamily(fKey: string): void
  setHoveredPeakId(id: string | null): void
  setHighlight(q: QuantityId | null): void
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))

const initialPreset = SECTION_PRESETS.find((p) => p.id === INITIAL_PRESET)!

export const useStructureFactorStore = create<StructureFactorStoreState>()((set, get) => {
  const pulse = (quantities: QuantityId[]): QuantityPulse => ({ quantities, seq: (get().pulse?.seq ?? 0) + 1 })

  const resolveFirstPeakKey = (opts: {
    structureKind: StructureKind
    a: number
    c: number
    presetId: PresetId | null
    fRatio: number
    lambdaId: LambdaPresetId
    showExtinct: boolean
    useFormFactor: boolean
    preferKey?: string
  }): string => {
    const model = computePowderModel({ ...opts, showKbeta: false })
    if (opts.preferKey && model.kaPeaks.some((p) => p.fKey === opts.preferKey)) return opts.preferKey
    const obs = model.kaPeaks.find((p) => p.status !== 'extinct' && !p.isZeroedWeak)
    return obs?.fKey ?? model.kaPeaks[0]?.fKey ?? '1,0,0'
  }

  return {
    view: 'powder',
    showFormFactorTool: false,
    formFactorNorm: false,
    presetId: initialPreset.id,
    structure: initialPreset.structure,
    a: initialPreset.a,
    c: 5.21,
    fRatio: 0.5,
    lambdaId: INITIAL_LAMBDA,
    showKbeta: false,
    showExtinct: true,
    useFormFactor: false,
    selectedFamilyKey: '1,1,1',
    hoveredPeakId: null,
    transition: 'follow',
    highlight: null,
    pulse: null,

    setView(v) {
      set({ view: v })
    },

    toggleFormFactorTool() {
      set({ showFormFactorTool: !get().showFormFactorTool })
    },

    toggleFormFactorNorm() {
      set({ formFactorNorm: !get().formFactorNorm })
    },

    selectPreset(id) {
      if (!id) {
        set({ presetId: null })
        return
      }
      const p = SECTION_PRESETS.find((x) => x.id === id)
      if (!p) return
      const st = get()
      const nextC = p.c ?? p.a * IDEAL_C_OVER_A
      const nextFRatio = p.fRatio ?? st.fRatio
      const firstKey = resolveFirstPeakKey({
        structureKind: p.structure,
        a: p.a,
        c: nextC,
        presetId: p.id,
        fRatio: nextFRatio,
        lambdaId: st.lambdaId,
        showExtinct: st.showExtinct,
        useFormFactor: st.useFormFactor
      })
      set({
        presetId: p.id,
        structure: p.structure,
        a: p.a,
        c: nextC,
        fRatio: nextFRatio,
        selectedFamilyKey: firstKey,
        transition: 'glide',
        pulse: pulse(['a'])
      })
    },

    setStructure(kind) {
      const st = get()
      const meta = STRUCTURE_OPTIONS.find((x) => x.id === kind)!
      const nextC = kind === 'hcp' && st.structure !== 'hcp' ? clamp(st.a * IDEAL_C_OVER_A, PARAMS.c.min, PARAMS.c.max) : st.c
      const nextFRatio = meta.isBinary ? clamp(st.fRatio, PARAMS.fRatio.min, PARAMS.fRatio.max) : st.fRatio
      const firstKey = resolveFirstPeakKey({
        structureKind: kind,
        a: st.a,
        c: nextC,
        presetId: null,
        fRatio: nextFRatio,
        lambdaId: st.lambdaId,
        showExtinct: st.showExtinct,
        useFormFactor: st.useFormFactor
      })
      set({
        presetId: null,
        structure: kind,
        c: nextC,
        fRatio: nextFRatio,
        selectedFamilyKey: firstKey,
        transition: 'glide',
        pulse: pulse(['SG'])
      })
    },

    setA(raw) {
      const st = get()
      const a = clamp(raw, PARAMS.a.min, PARAMS.a.max)
      const selectedFamilyKey = resolveFirstPeakKey({
        structureKind: st.structure,
        a,
        c: st.c,
        presetId: null,
        fRatio: st.fRatio,
        lambdaId: st.lambdaId,
        showExtinct: st.showExtinct,
        useFormFactor: st.useFormFactor,
        preferKey: st.selectedFamilyKey
      })
      set({ presetId: null, a, selectedFamilyKey, transition: 'follow', pulse: pulse(['a']) })
    },

    setC(raw) {
      const st = get()
      const c = clamp(raw, PARAMS.c.min, PARAMS.c.max)
      const selectedFamilyKey = resolveFirstPeakKey({
        structureKind: st.structure,
        a: st.a,
        c,
        presetId: null,
        fRatio: st.fRatio,
        lambdaId: st.lambdaId,
        showExtinct: st.showExtinct,
        useFormFactor: st.useFormFactor,
        preferKey: st.selectedFamilyKey
      })
      set({ presetId: null, c, selectedFamilyKey, transition: 'follow' })
    },

    setFRatio(raw) {
      const fRatio = clamp(raw, PARAMS.fRatio.min, PARAMS.fRatio.max)
      set({ presetId: null, fRatio, transition: 'follow', pulse: pulse(['fj']) })
    },

    setLambdaId(id) {
      const st = get()
      const selectedFamilyKey = resolveFirstPeakKey({
        structureKind: st.structure,
        a: st.a,
        c: st.c,
        presetId: st.presetId,
        fRatio: st.fRatio,
        lambdaId: id,
        showExtinct: st.showExtinct,
        useFormFactor: st.useFormFactor,
        preferKey: st.selectedFamilyKey
      })
      set({ lambdaId: id, selectedFamilyKey, transition: 'glide', pulse: pulse(['lambda']) })
    },

    toggleKbeta() {
      set({ showKbeta: !get().showKbeta })
    },

    toggleExtinct() {
      set({ showExtinct: !get().showExtinct })
    },

    toggleFormFactor() {
      const next = !get().useFormFactor
      set({ useFormFactor: next, pulse: pulse(['fj']) })
    },

    selectPeakByFamily(fKey) {
      set({ selectedFamilyKey: fKey, pulse: pulse(['SG', 'braggAngle']) })
    },

    openPhasorsForFamily(fKey) {
      set({ selectedFamilyKey: fKey, view: 'phasors', pulse: pulse(['SG']) })
    },

    setHoveredPeakId(id) {
      if (get().hoveredPeakId !== id) set({ hoveredPeakId: id })
    },

    setHighlight(q) {
      if (get().highlight !== q) set({ highlight: q })
    }
  }
})

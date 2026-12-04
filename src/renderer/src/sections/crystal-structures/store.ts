/**
 * Stato Zustand della sezione «Reticolo + base: le strutture».
 * All'apertura: diamante (Si), a = 5,43 Å, cella convenzionale, conteggio attivo.
 */
import { create } from 'zustand'
import { IDEAL_C_OVER_A, IDEAL_WURTZITE_U } from '../../physics'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import {
  DISPLAY_A_FALLBACK,
  INITIAL_A,
  INITIAL_C_OVER_A,
  INITIAL_CUBIC_OFFSET,
  INITIAL_HEX_BASIS,
  INITIAL_LATTICE,
  INITIAL_PRESET,
  INITIAL_SAME_SPECIES,
  INITIAL_U,
  PARAMS,
  PRESETS,
  type BasisOffset,
  type HexBasisKind,
  type LatticeKind,
  type PresetId,
  type StructurePillId
} from './manifest'

export type ViewId = 'build' | 'symmetry'
export type SymmetryTool = 'bravais' | 'inversion'
export type BravaisTargetKind = 'basis' | 'lattice'

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))

const DEFAULT_PRESET_FOR_PILL: Record<StructurePillId, PresetId> = {
  nacl: 'nacl',
  cscl: 'cscl',
  diamond: 'si',
  zincblende: 'zns',
  wurtzite: 'gan',
  hcp: 'hcp-ideal'
}

export interface StructuresState {
  readonly view: ViewId
  readonly symmetryTool: SymmetryTool
  readonly lattice: LatticeKind
  readonly cubicOffset: BasisOffset
  readonly hexBasis: HexBasisKind
  readonly sameSpecies: boolean
  readonly a: number
  readonly hasRealA: boolean
  readonly cOverA: number
  readonly u: number
  readonly presetId: PresetId | null
  readonly speciesNames: readonly [string, string]
  readonly transition: 'follow' | 'glide'
  // Vista 1 interruttori
  readonly showSublattices: boolean
  readonly showCoordination: boolean
  readonly showPrimitiveCell: boolean
  readonly showCounting: boolean
  readonly pickedKey: string | null
  // Vista 2 simmetrie
  readonly bravaisTargetKind: BravaisTargetKind
  readonly bravaisTargetKey: string | null
  readonly bravaisAnimSeq: number
  readonly inversionActive: boolean
  readonly inversionAnimSeq: number
  // Evidenziazione formula viva
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setView(v: ViewId): void
  setSymmetryTool(t: SymmetryTool): void
  selectStructurePill(kind: StructurePillId): void
  selectPreset(id: PresetId | null): void
  setLattice(l: LatticeKind): void
  setCubicOffset(offset: BasisOffset): void
  setHexBasis(basis: HexBasisKind): void
  setSameSpecies(same: boolean): void
  setA(value: number): void
  setU(value: number, glide?: boolean): void
  applyUMarker(id: 'ideal' | 'gan'): void
  toggleSublattices(): void
  toggleCoordination(): void
  togglePrimitiveCell(): void
  toggleCounting(): void
  setPickedKey(key: string | null): void
  setBravaisTargetKind(kind: BravaisTargetKind): void
  setBravaisTargetKey(key: string | null): void
  replayBravais(): void
  toggleInversion(): void
  replayInversion(): void
  setHighlight(q: QuantityId | null): void
}

function pulseFor(prev: QuantityPulse | null, q: QuantityId): QuantityPulse {
  return { quantities: [q], seq: (prev?.seq ?? 0) + 1 }
}

function matchPreset(
  lattice: LatticeKind,
  cubicOffset: BasisOffset,
  hexBasis: HexBasisKind,
  sameSpecies: boolean,
  a: number,
  hasRealA: boolean,
  cOverA: number,
  u: number
): PresetId | null {
  for (const p of PRESETS) {
    if (p.lattice !== lattice || p.sameSpecies !== sameSpecies) continue
    if (lattice === 'hex') {
      if (p.hexBasis !== hexBasis) continue
      if (Math.abs((p.cOverA ?? IDEAL_C_OVER_A) - cOverA) > 1e-4) continue
      if (hexBasis === 'wurtzite' && Math.abs((p.u ?? IDEAL_WURTZITE_U) - u) > 1e-4) continue
      if (p.a === undefined && !hasRealA) return p.id
    } else {
      if (p.cubicOffset !== cubicOffset) continue
      if (p.a !== undefined && hasRealA && Math.abs(p.a - a) < 1e-3) return p.id
    }
  }
  return null
}

function defaultSpeciesFor(sameSpecies: boolean, lattice: LatticeKind, hexBasis: HexBasisKind): readonly [string, string] {
  if (sameSpecies) return ['A', 'A']
  if (lattice === 'hex' && hexBasis === 'wurtzite') return ['A', 'B']
  return ['A', 'B']
}

export const useStructuresStore = create<StructuresState>()((set, get) => ({
  view: 'build',
  symmetryTool: 'bravais',
  lattice: INITIAL_LATTICE,
  cubicOffset: INITIAL_CUBIC_OFFSET,
  hexBasis: INITIAL_HEX_BASIS,
  sameSpecies: INITIAL_SAME_SPECIES,
  a: INITIAL_A,
  hasRealA: true,
  cOverA: INITIAL_C_OVER_A,
  u: INITIAL_U,
  presetId: INITIAL_PRESET,
  speciesNames: ['Si', 'Si'],
  transition: 'glide',
  showSublattices: false,
  showCoordination: false,
  showPrimitiveCell: false,
  showCounting: true,
  pickedKey: null,
  bravaisTargetKind: 'basis',
  bravaisTargetKey: null,
  bravaisAnimSeq: 1,
  inversionActive: true,
  inversionAnimSeq: 1,
  highlight: null,
  pulse: null,

  setView(v) {
    const st = get()
    if (st.view === v) return
    set((s) => ({
      view: v,
      transition: 'glide',
      bravaisAnimSeq: v === 'symmetry' && s.symmetryTool === 'bravais' ? s.bravaisAnimSeq + 1 : s.bravaisAnimSeq,
      inversionAnimSeq: v === 'symmetry' && s.symmetryTool === 'inversion' && s.inversionActive ? s.inversionAnimSeq + 1 : s.inversionAnimSeq
    }))
  },

  setSymmetryTool(t) {
    set((s) => ({
      symmetryTool: t,
      transition: 'glide',
      bravaisAnimSeq: t === 'bravais' ? s.bravaisAnimSeq + 1 : s.bravaisAnimSeq,
      inversionActive: t === 'inversion' ? true : s.inversionActive,
      inversionAnimSeq: t === 'inversion' ? s.inversionAnimSeq + 1 : s.inversionAnimSeq
    }))
  },

  selectStructurePill(kind) {
    const pid = DEFAULT_PRESET_FOR_PILL[kind]
    get().selectPreset(pid)
  },

  selectPreset(id) {
    const st = get()
    if (id === null) {
      set({
        presetId: null,
        hasRealA: true,
        speciesNames: defaultSpeciesFor(st.sameSpecies, st.lattice, st.hexBasis),
        transition: 'glide'
      })
      return
    }
    const preset = PRESETS.find((p) => p.id === id)
    if (!preset) return
    const hasRealA = preset.a !== undefined
    const a = preset.a ?? DISPLAY_A_FALLBACK
    const cOverA = preset.cOverA ?? IDEAL_C_OVER_A
    const u = preset.u ?? IDEAL_WURTZITE_U
    set({
      presetId: preset.id,
      lattice: preset.lattice,
      cubicOffset: preset.cubicOffset ?? st.cubicOffset,
      hexBasis: preset.hexBasis ?? st.hexBasis,
      sameSpecies: preset.sameSpecies,
      a,
      hasRealA,
      cOverA,
      u,
      speciesNames: preset.species,
      pickedKey: null,
      bravaisTargetKey: null,
      bravaisAnimSeq: st.view === 'symmetry' && st.symmetryTool === 'bravais' ? st.bravaisAnimSeq + 1 : st.bravaisAnimSeq,
      inversionAnimSeq:
        st.view === 'symmetry' && st.symmetryTool === 'inversion' && st.inversionActive ? st.inversionAnimSeq + 1 : st.inversionAnimSeq,
      transition: 'glide',
      pulse: hasRealA ? pulseFor(st.pulse, 'a') : st.pulse
    })
  },

  setLattice(l) {
    const st = get()
    if (st.lattice === l) return
    const nextCOverA = l === 'hex' ? IDEAL_C_OVER_A : st.cOverA
    const nextHasRealA = l === 'hex' ? false : true
    const nextA = l === 'hex' ? DISPLAY_A_FALLBACK : st.hasRealA ? st.a : 5.43
    const nextHexBasis: HexBasisKind = l === 'hex' ? (st.cubicOffset === '000' ? 'single' : st.hexBasis) : st.hexBasis
    const nextSame = l === 'hex' && nextHexBasis === 'wurtzite' ? false : l === 'hex' && nextHexBasis === 'hcp' ? true : st.sameSpecies
    const matched = matchPreset(l, st.cubicOffset, nextHexBasis, nextSame, nextA, nextHasRealA, nextCOverA, st.u)
    const matchedObj = matched ? PRESETS.find((p) => p.id === matched) : undefined
    set({
      lattice: l,
      hexBasis: nextHexBasis,
      sameSpecies: nextSame,
      a: nextA,
      hasRealA: nextHasRealA,
      cOverA: nextCOverA,
      presetId: matched,
      speciesNames: matchedObj ? matchedObj.species : defaultSpeciesFor(nextSame, l, nextHexBasis),
      pickedKey: null,
      bravaisTargetKey: null,
      bravaisAnimSeq: st.bravaisAnimSeq + 1,
      inversionAnimSeq: st.inversionActive ? st.inversionAnimSeq + 1 : st.inversionAnimSeq,
      transition: 'glide'
    })
  },

  setCubicOffset(offset) {
    const st = get()
    if (st.lattice === 'hex') return
    const nextSame = offset === '000' ? true : st.sameSpecies
    const matched = matchPreset(st.lattice, offset, st.hexBasis, nextSame, st.a, st.hasRealA, st.cOverA, st.u)
    const matchedObj = matched ? PRESETS.find((p) => p.id === matched) : undefined
    set({
      cubicOffset: offset,
      sameSpecies: nextSame,
      presetId: matched,
      speciesNames: matchedObj ? matchedObj.species : defaultSpeciesFor(nextSame, st.lattice, st.hexBasis),
      pickedKey: null,
      bravaisTargetKey: null,
      bravaisAnimSeq: st.bravaisAnimSeq + 1,
      inversionAnimSeq: st.inversionActive ? st.inversionAnimSeq + 1 : st.inversionAnimSeq,
      transition: 'glide'
    })
  },

  setHexBasis(basis) {
    const st = get()
    if (st.lattice !== 'hex') return
    const nextSame = basis === 'single' ? true : basis === 'hcp' ? true : false
    const nextCOverA = IDEAL_C_OVER_A
    const nextU = IDEAL_WURTZITE_U
    const matched = matchPreset('hex', st.cubicOffset, basis, nextSame, st.a, false, nextCOverA, nextU)
    const matchedObj = matched ? PRESETS.find((p) => p.id === matched) : undefined
    set({
      hexBasis: basis,
      sameSpecies: nextSame,
      cOverA: nextCOverA,
      u: nextU,
      hasRealA: false,
      presetId: matched,
      speciesNames: matchedObj ? matchedObj.species : defaultSpeciesFor(nextSame, 'hex', basis),
      pickedKey: null,
      bravaisTargetKey: null,
      bravaisAnimSeq: st.bravaisAnimSeq + 1,
      inversionAnimSeq: st.inversionActive ? st.inversionAnimSeq + 1 : st.inversionAnimSeq,
      transition: 'glide'
    })
  },

  setSameSpecies(same) {
    const st = get()
    if (st.sameSpecies === same) return
    const matched = matchPreset(st.lattice, st.cubicOffset, st.hexBasis, same, st.a, st.hasRealA, st.cOverA, st.u)
    const matchedObj = matched ? PRESETS.find((p) => p.id === matched) : undefined
    let speciesNames: readonly [string, string]
    if (matchedObj) {
      speciesNames = matchedObj.species
    } else if (same) {
      // mantiene il simbolo del primo atomo se è significativo (es. Cs -> Cs, Na -> Na, Zn -> Zn)
      const first = st.speciesNames[0] || 'A'
      speciesNames = [first, first]
    } else {
      speciesNames = defaultSpeciesFor(false, st.lattice, st.hexBasis)
    }
    set({
      sameSpecies: same,
      presetId: matched,
      speciesNames,
      bravaisTargetKey: null,
      bravaisAnimSeq: st.bravaisAnimSeq + 1,
      inversionAnimSeq: st.inversionActive ? st.inversionAnimSeq + 1 : st.inversionAnimSeq,
      transition: 'glide'
    })
  },

  setA(value) {
    const spec = PARAMS[0]
    const v = clamp(value, spec.min, spec.max)
    const st = get()
    const matched = matchPreset(st.lattice, st.cubicOffset, st.hexBasis, st.sameSpecies, v, true, st.cOverA, st.u)
    const matchedObj = matched ? PRESETS.find((p) => p.id === matched) : undefined
    set({
      a: v,
      hasRealA: true,
      presetId: matched,
      speciesNames: matchedObj ? matchedObj.species : st.speciesNames,
      transition: 'follow',
      pulse: pulseFor(st.pulse, 'a')
    })
  },

  setU(value, glide = false) {
    const spec = PARAMS[1]
    const v = clamp(value, spec.min, spec.max)
    const st = get()
    const matched = matchPreset(st.lattice, st.cubicOffset, st.hexBasis, st.sameSpecies, st.a, st.hasRealA, st.cOverA, v)
    set({
      u: v,
      presetId: matched,
      transition: glide ? 'glide' : 'follow'
    })
  },

  applyUMarker(id) {
    const st = get()
    if (id === 'gan') {
      get().selectPreset('gan')
      return
    }
    const nextSpecies = st.sameSpecies ? st.speciesNames : (['A', 'B'] as const)
    const matched = matchPreset('hex', st.cubicOffset, 'wurtzite', st.sameSpecies, st.a, false, IDEAL_C_OVER_A, IDEAL_WURTZITE_U)
    set({
      cOverA: IDEAL_C_OVER_A,
      u: IDEAL_WURTZITE_U,
      hasRealA: false,
      presetId: matched,
      speciesNames: matched ? PRESETS.find((p) => p.id === matched)!.species : nextSpecies,
      transition: 'glide'
    })
  },

  toggleSublattices() {
    set((s) => ({ showSublattices: !s.showSublattices }))
  },

  toggleCoordination() {
    set((s) => ({ showCoordination: !s.showCoordination }))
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

  setBravaisTargetKind(kind) {
    set((s) => ({
      bravaisTargetKind: kind,
      bravaisTargetKey: null,
      bravaisAnimSeq: s.bravaisAnimSeq + 1
    }))
  },

  setBravaisTargetKey(key) {
    set((s) => ({
      bravaisTargetKey: key,
      bravaisAnimSeq: s.bravaisAnimSeq + 1
    }))
  },

  replayBravais() {
    set((s) => ({ bravaisAnimSeq: s.bravaisAnimSeq + 1 }))
  },

  toggleInversion() {
    set((s) => ({
      inversionActive: !s.inversionActive,
      inversionAnimSeq: !s.inversionActive ? s.inversionAnimSeq + 1 : s.inversionAnimSeq
    }))
  },

  replayInversion() {
    set((s) => ({
      inversionActive: true,
      inversionAnimSeq: s.inversionAnimSeq + 1
    }))
  },

  setHighlight(q) {
    if (get().highlight !== q) set({ highlight: q })
  }
}))

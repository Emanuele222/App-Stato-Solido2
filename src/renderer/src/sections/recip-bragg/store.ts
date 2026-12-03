/**
 * Stato della sezione «Raggi X e legge di Bragg» (Zustand).
 * Le due tendine sono indipendenti: «Famiglia» fissa d e gli indici, «Sorgente» fissa λ.
 */
import { create } from 'zustand'
import type { AnodeId } from '../../physics/diffraction'
import type { Vec3 } from '../../physics/lattice'
import type { QuantityId } from '../../ui/theme'
import type { QuantityPulse } from '../../viz/LiveFormula'
import { FAMILY_PRESETS, INITIAL_FAMILY, INITIAL_PARAMS, LAMBDA_PRESETS, PARAMS, PLANES, TUBE, type ParamId, type Params } from './manifest'
import { snapTheta } from './model'

export type TransitionKind = 'follow' | 'glide'

export interface BraggStoreState {
  readonly params: Params
  readonly transition: TransitionKind
  /** Famiglia di piani attiva (null se d è stato cambiato a mano). */
  readonly familyId: string | null
  /** Indici della famiglia (per nominare i riflessi), null se d è libero. */
  readonly hkl: Vec3 | null
  readonly planes: number
  readonly showTube: boolean
  readonly voltage: number
  readonly anode: AnodeId
  readonly z: number
  readonly highlight: QuantityId | null
  readonly pulse: QuantityPulse | null

  setParam(id: ParamId, value: number): void
  /** Salto a un angolo (ordini, clic sulla scansione): transizione visibile. */
  goToTheta(thetaDeg: number): void
  selectFamily(id: string | null): void
  selectLambda(id: string | null): void
  setLambda(lambda: number): void
  setPlanes(n: number): void
  toggleTube(): void
  setVoltage(v: number): void
  setAnode(a: AnodeId): void
  setZ(z: number): void
  setHighlight(q: QuantityId | null): void
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x))
const spec = (id: ParamId) => PARAMS.find((p) => p.id === id)!

export const useBraggStore = create<BraggStoreState>()((set, get) => {
  const pulse = (quantities: QuantityId[]): QuantityPulse => ({ quantities, seq: (get().pulse?.seq ?? 0) + 1 })
  return {
    params: INITIAL_PARAMS,
    transition: 'follow',
    familyId: INITIAL_FAMILY.id,
    hkl: INITIAL_FAMILY.hkl,
    planes: PLANES.initial,
    showTube: false,
    voltage: TUBE.voltage.initial,
    anode: TUBE.anode,
    z: TUBE.z.initial,
    highlight: null,
    pulse: null,

    setParam(id, value) {
      const sp = spec(id)
      const st = get()
      let v = clamp(value, sp.min, sp.max)
      if (id === 'theta') v = snapTheta(v, st.params.d, st.params.lambda)
      set({
        params: { ...st.params, [id]: v },
        transition: 'follow',
        familyId: id === 'd' ? null : st.familyId,
        hkl: id === 'd' ? null : st.hkl,
        pulse: pulse([sp.quantity])
      })
    },

    goToTheta(thetaDeg) {
      const sp = spec('theta')
      set({
        params: { ...get().params, theta: clamp(thetaDeg, sp.min, sp.max) },
        transition: 'glide',
        pulse: pulse(['braggAngle'])
      })
    },

    selectFamily(id) {
      const f = FAMILY_PRESETS.find((p) => p.id === id)
      if (!f) return
      set({
        params: { ...get().params, d: f.d },
        transition: 'glide',
        familyId: f.id,
        hkl: f.hkl,
        pulse: pulse(['hkl'])
      })
    },

    selectLambda(id) {
      const p = LAMBDA_PRESETS.find((l) => l.id === id)
      if (p) get().setLambda(p.lambda)
    },

    setLambda(lambda) {
      const sp = spec('lambda')
      set({
        params: { ...get().params, lambda: clamp(lambda, sp.min, sp.max) },
        transition: 'glide',
        pulse: pulse(['lambda'])
      })
    },

    setPlanes(n) {
      set({ planes: clamp(Math.round(n), PLANES.min, PLANES.max), pulse: pulse(['SG']) })
    },

    toggleTube() {
      set({ showTube: !get().showTube })
    },

    setVoltage(v) {
      set({ voltage: clamp(v, TUBE.voltage.min, TUBE.voltage.max) })
    },

    setAnode(a) {
      set({ anode: a, z: a === 'Cu' ? 29 : 42 })
    },

    setZ(z) {
      set({ z: clamp(Math.round(z), TUBE.z.min, TUBE.z.max) })
    },

    setHighlight(q) {
      if (get().highlight !== q) set({ highlight: q })
    }
  }
})

/**
 * Vista 2 «Cubici in 3D»: reticolo diretto SC/FCC/BCC (cella convenzionale, punti, a₁ a₂ a₃ e
 * cella primitiva tratteggiata) oppure il suo reciproco (punti, b₁ b₂ b₃, cubo convenzionale
 * di lato 2π/a o 4π/a), dalla tabella r. 1944–1958. Diretto in unità di a, reciproco in
 * unità di 2π/a.
 */
import { useMemo, type JSX } from 'react'
import type { Vec3 } from '../../physics'
import { DERIVED_TONES, QUANTITIES, TOKENS, type QuantityId } from '../../ui/theme'
import { CrystalViewer3D, type CrystalScene3D, type Segment3D, type Sphere3D, type Vector3D } from '../../viz/CrystalViewer3D'
import type { Cubic3DId } from './manifest'
import { cubeEdges, cubicPoints, cubicReciprocal, parallelepipedEdges } from './model'
import { strings as s } from './strings'

const A_COLOR = QUANTITIES.a.color
const RECIP = DERIVED_TONES.reciprocal.color

const key = (p: Vec3): string => p.map((x) => Math.round(x * 1000) + 0).join(',')

/** Cubo del reciproco: FCC → BCC centrato nell'origine ([−1, 1]³), BCC → FCC in [0, 2]³, SC → SC in [0, 1]³ (2×2×2 punti). */
function reciprocalBlock(id: Cubic3DId): { origin: Vec3; side: number; cells: number; center: Vec3 } {
  if (id === 'fcc') return { origin: [-1, -1, -1], side: 2, cells: 1, center: [0, 0, 0] }
  if (id === 'bcc') return { origin: [0, 0, 0], side: 2, cells: 1, center: [1, 1, 1] }
  return { origin: [0, 0, 0], side: 1, cells: 2, center: [1, 1, 1] }
}

export function Cubic3DView({
  kind,
  reciprocal,
  highlight
}: {
  kind: Cubic3DId
  reciprocal: boolean
  highlight: QuantityId | null
}): JSX.Element {
  const scene = useMemo<CrystalScene3D>(() => {
    const info = cubicReciprocal(kind)
    if (!reciprocal) {
      const d = info.direct
      const spheres: Sphere3D[] = cubicPoints(kind, 1, [0, 0, 0]).map((p) => ({ id: 'd' + key(p), center: p, radius: 0.04, species: 'same', opacity: 0.9 }))
      const segments: Segment3D[] = cubeEdges([0, 0, 0], 1).map((e) => ({ id: 'dc' + e.key, from: e.from, to: e.to, color: TOKENS.textSoft, width: 1.2 }))
      if (kind !== 'sc') {
        for (const e of parallelepipedEdges([d.a1, d.a2, d.a3])) {
          segments.push({ id: 'dp' + e.key, from: e.from, to: e.to, color: A_COLOR, width: 1.2, dashed: true, opacity: 0.8, quantity: 'a' })
        }
      }
      const vectors: Vector3D[] = [d.a1, d.a2, d.a3].map((v, i) => ({ id: `a${i + 1}`, to: v, color: A_COLOR, label: `a_${i + 1}`, width: 2.4, quantity: 'a' }))
      return { spheres, segments, vectors }
    }
    const blk = reciprocalBlock(kind)
    const spheres: Sphere3D[] = cubicPoints(info.recipKind, blk.side, blk.origin, blk.cells).map((p) => ({
      id: 'r' + key(p),
      center: p,
      radius: 0.06,
      color: RECIP,
      opacity: 0.9,
      quantity: 'a'
    }))
    const segments: Segment3D[] = cubeEdges(blk.origin, blk.side).map((e) => ({
      id: 'rc' + e.key,
      from: e.from,
      to: e.to,
      color: TOKENS.textSoft,
      width: 1.2
    }))
    if (kind !== 'sc') {
      for (const e of parallelepipedEdges(info.b)) {
        segments.push({ id: 'rp' + e.key, from: e.from, to: e.to, color: RECIP, width: 1.2, dashed: true, opacity: 0.85, quantity: 'a' })
      }
    }
    const vectors: Vector3D[] = info.b.map((v, i) => ({ id: `b${i + 1}`, to: v, color: RECIP, label: `b_${i + 1}`, width: 2.6, quantity: 'a' }))
    return { spheres, segments, vectors }
  }, [kind, reciprocal])

  const frame = useMemo(() => {
    if (!reciprocal) return { center: [0.5, 0.5, 0.5] as Vec3, radius: 0.98 }
    return { center: reciprocalBlock(kind).center, radius: 1.95 }
  }, [kind, reciprocal])

  return (
    <CrystalViewer3D
      scene={scene}
      frame={frame}
      labels={{
        ariaLabel: s.cubic.ariaLabel,
        resetView: s.cubic.resetView,
        webglUnavailable: s.cubic.webglUnavailable,
        loading: s.cubic.loading,
        hint: s.cubic.hint
      }}
      highlight={highlight}
      minHeight={260}
    />
  )
}

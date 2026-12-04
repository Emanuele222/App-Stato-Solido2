/**
 * Vista 2 «Prima zona in 3D» (dispensa §13, r. 2381–2389; §5, r. 425–431, fig. `ws3d`):
 * - FCC → ottaedro troncato (8 esagoni + 6 quadrati, volume 4(2π/a)³), con Γ, X, L, K, W
 *   e il cammino L–Γ–X–W–K–Γ della sezione «Bande dei materiali veri»;
 * - BCC → dodecaedro rombico (12 facce rombiche, volume 2(2π/a)³), con Γ, H, N, P;
 * - SC → cubo (6 facce, volume (2π/a)³), con Γ, X, M, R.
 */
import { useMemo, type JSX } from 'react'
import { DERIVED_TONES, QUANTITIES, SPECIES, TOKENS, type QuantityId } from '../../ui/theme'
import {
  CrystalViewer3D,
  type CrystalScene3D,
  type Point3D,
  type Polyhedron3D,
  type Segment3D
} from '../../viz/CrystalViewer3D'
import type { Brillouin3DModel } from './model'
import { strings as s } from './strings'

const RECIP = DERIVED_TONES.reciprocal.color
const K_COLOR = QUANTITIES.k.color

export interface Brillouin3DViewProps {
  readonly model: Brillouin3DModel
  readonly highlight: QuantityId | null
  readonly autoRotate: boolean
  readonly onAutoRotateChange: (on: boolean) => void
}

export function Brillouin3DView(props: Brillouin3DViewProps): JSX.Element {
  const { model, highlight, autoRotate, onAutoRotateChange } = props

  const scene = useMemo<CrystalScene3D>(() => {
    const faceColors =
      model.kind === 'fcc' ? model.faces.map((f) => (f.sides === 6 ? RECIP : SPECIES.same.fill)) : undefined

    const poly: Polyhedron3D = {
      id: `bz3d-${model.kind}`,
      faces: model.faces.map((f) => f.vertices),
      color: RECIP,
      faceColors,
      opacity: 0.17,
      edgeColor: RECIP,
      edgeWidth: 1.6,
      quantity: 'a',
      pickable: false
    }

    const points: Point3D[] = model.points.map((pt) => ({
      id: `pt-${model.kind}-${pt.label}`,
      at: pt.k,
      label: pt.label,
      color: pt.label === 'Γ' ? TOKENS.text : K_COLOR,
      labelBold: true,
      quantity: pt.label === 'Γ' ? undefined : 'k',
      pickable: false
    }))

    const segments: Segment3D[] = model.pathSegments.map((seg) => ({
      id: seg.id,
      from: seg.from,
      to: seg.to,
      color: K_COLOR,
      width: 2.5,
      opacity: 0.95,
      quantity: 'k'
    }))

    return {
      polyhedra: [poly],
      points,
      segments
    }
  }, [model])

  const frame = useMemo(() => {
    const k0 = Math.PI / model.a
    const factor = model.kind === 'fcc' ? Math.sqrt(5) * 1.24 : model.kind === 'bcc' ? 2 * 1.24 : Math.sqrt(3) * 1.22
    return { center: [0, 0, 0] as const, radius: k0 * factor }
  }, [model.kind, model.a])

  return (
    <CrystalViewer3D
      scene={scene}
      frame={frame}
      labels={s.scene3d.viewer}
      highlight={highlight}
      autoRotate={autoRotate}
      onAutoRotateChange={onAutoRotateChange}
      minHeight={260}
    />
  )
}

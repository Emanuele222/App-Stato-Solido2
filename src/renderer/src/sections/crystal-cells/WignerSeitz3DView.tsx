/**
 * Vista 2 «Wigner–Seitz in 3D» (r. 417–431, figura `ws3d`): poliedro di Wigner–Seitz di SC,
 * BCC o FCC semitrasparente, facce azzurre per i primi vicini e grigie per i secondi, i vicini
 * come sfere piccole, la cella cubica convenzionale centrata sullo stesso punto reticolare.
 */
import { useMemo, type JSX } from 'react'
import type { Vec3 } from '../../physics'
import { QUANTITIES, SPECIES, TOKENS, type QuantityId } from '../../ui/theme'
import { CrystalViewer3D, type CrystalScene3D, type Segment3D, type Sphere3D } from '../../viz/CrystalViewer3D'
import type { Lattice3DId } from './manifest'
import { cubeEdges, pointKey, type Ws3DInfo } from './model'
import { strings as s } from './strings'

const A_COLOR = QUANTITIES.a.color
const SECOND_COLOR = SPECIES.same.fill

export interface WignerSeitz3DViewProps {
  readonly latticeId: Lattice3DId
  /** Wigner–Seitz con il lato a mostrato (interpolato). */
  readonly info: Ws3DInfo
  readonly showSecond: boolean
  readonly highlight: QuantityId | null
  readonly autoRotate: boolean
  readonly onAutoRotateChange: (on: boolean) => void
}

export function WignerSeitz3DView(props: WignerSeitz3DViewProps): JSX.Element {
  const { info, latticeId, showSecond } = props
  const a = info.a

  const scene = useMemo<CrystalScene3D>(() => {
    const spheres: Sphere3D[] = [{ id: 'center', center: [0, 0, 0], radius: 0.075 * a, color: TOKENS.text, pickable: false }]
    const segments: Segment3D[] = cubeEdges(a).map((e) => ({ ...e, color: TOKENS.muted, width: 1.3, opacity: 0.9 }))
    info.shells.forEach((shell, k) => {
      if (k === 1 && !showSecond) return
      shell.vectors.forEach((v: Vec3) => {
        const key = pointKey(v, a)
        spheres.push({
          id: `n:${key}`,
          center: v,
          radius: (k === 0 ? 0.06 : 0.05) * a,
          color: k === 0 ? A_COLOR : SECOND_COLOR,
          quantity: k === 0 ? 'a' : undefined,
          pickable: false
        })
        segments.push({
          id: `s:${key}`,
          from: [0, 0, 0],
          to: v,
          color: k === 0 ? A_COLOR : SECOND_COLOR,
          width: 1,
          dashed: k === 1,
          opacity: 0.55,
          quantity: k === 0 ? 'a' : undefined
        })
      })
    })
    return {
      spheres,
      segments,
      polyhedra: [
        {
          id: `ws-${latticeId}`,
          faces: info.faces.map((f) => f.vertices),
          color: A_COLOR,
          faceColors: info.faces.map((f) => (f.shell === 1 ? A_COLOR : SECOND_COLOR)),
          opacity: 0.2,
          edgeColor: A_COLOR,
          edgeWidth: 1.6,
          quantity: 'a',
          pickable: false
        }
      ]
    }
  }, [info, latticeId, showSecond, a])

  const frame = useMemo(() => ({ center: [0, 0, 0] as const, radius: 1.5 * a }), [a])

  return (
    <CrystalViewer3D
      scene={scene}
      frame={frame}
      labels={s.viewer}
      highlight={props.highlight}
      autoRotate={props.autoRotate}
      onAutoRotateChange={props.onAutoRotateChange}
      minHeight={240}
    />
  )
}

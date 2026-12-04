/**
 * Vista 2 «Famiglie in 2D» (`LatticeView2D`): mostra la famiglia di rette parallele (hk)
 * in un reticolo 2D con la spaziatura interplanare d (colore `hkl`), i vettori primitivi
 * a₁, a₂ trascinabili e la verifica visiva che ogni retta della famiglia primitiva
 * passa per i punti del reticolo.
 */
import { useMemo, type JSX } from 'react'
import { add2, dot2, dSpacing2D, gVector2D, lattice2D, latticePoints2D, norm2, scale2, type Vec2 } from '../../physics'
import { QUANTITIES, type QuantityId } from '../../ui/theme'
import {
  LatticeView2D,
  type Handle2D,
  type Label2D,
  type LatticePoint2D,
  type LineFamily2D,
  type Polygon2D,
  type Vector2D
} from '../../viz/LatticeView2D'
import type { Lattice2DParams } from './manifest'
import { formatIndicesText, gcd3 } from './model'
import { strings as s } from './strings'

const DEG = Math.PI / 180
const HALF_WINDOW = 7.4

const unit = (v: Vec2): Vec2 => {
  const l = norm2(v)
  return l > 1e-12 ? [v[0] / l, v[1] / l] : [1, 0]
}

export interface Family2DViewProps {
  readonly params: Lattice2DParams
  readonly targetParams: Lattice2DParams
  readonly hk: readonly [number, number]
  readonly highlight: QuantityId | null
  readonly onDragVector: (id: 'a1' | 'a2', p: Vec2) => void
}

export function Family2DView({ params, targetParams, hk, highlight, onDragVector }: Family2DViewProps): JSX.Element {
  const lattice = useMemo(
    () => lattice2D(params.a, params.ratio, params.phiDeg * DEG),
    [params.a, params.ratio, params.phiDeg]
  )
  const target = useMemo(
    () => lattice2D(targetParams.a, targetParams.ratio, targetParams.phiDeg * DEG),
    [targetParams.a, targetParams.ratio, targetParams.phiDeg]
  )

  const win = useMemo(() => ({ xMin: -HALF_WINDOW, xMax: HALF_WINDOW, yMin: -HALF_WINDOW, yMax: HALF_WINDOW }), [])

  const points = useMemo<LatticePoint2D[]>(() => {
    const reach = HALF_WINDOW * 2.8
    return latticePoints2D(lattice, { kind: 'rect', xMin: -reach, xMax: reach, yMin: -reach, yMax: reach }).map((q) => ({
      p: q.r,
      species: 'same' as const,
      radius: 3.8
    }))
  }, [lattice])

  const A_COL = QUANTITIES.a.color
  const HKL = QUANTITIES.hkl.color
  const [h, k] = hk
  const valid = h !== 0 || k !== 0
  const commonFactor = valid ? gcd3(h, k, 0) : 1

  const polygons: Polygon2D[] = [
    {
      id: 'cell-2d',
      vertices: [[0, 0], lattice.a1, add2(lattice.a1, lattice.a2), lattice.a2],
      fill: A_COL,
      fillAlpha: 0.08,
      stroke: A_COL,
      strokeWidth: 1.2,
      quantity: 'a',
      pickable: false
    }
  ]

  const lineFamilies: LineFamily2D[] = []
  const vectors: Vector2D[] = []
  const labels: Label2D[] = []
  const extraPoints: LatticePoint2D[] = []

  if (valid) {
    const g = gVector2D(lattice, [h, k])
    const d = dSpacing2D(lattice, [h, k])
    const n = unit(g)

    if (commonFactor === 1) {
      lineFamilies.push({
        id: 'lines-all',
        normal: g,
        spacing: d,
        offset: 0,
        color: HKL,
        width: 1.3,
        alpha: 0.72,
        quantity: 'hkl'
      })
    } else {
      // Rette che passano per i punti reticolari (multipli del fattore comune) + rette intermedie tratteggiate
      lineFamilies.push(
        {
          id: 'lines-lattice',
          normal: g,
          spacing: d * commonFactor,
          offset: 0,
          color: HKL,
          width: 1.5,
          alpha: 0.85,
          quantity: 'hkl'
        },
        {
          id: 'lines-sub',
          normal: g,
          spacing: d,
          offset: 0,
          color: HKL,
          width: 1.05,
          dashed: true,
          alpha: 0.62,
          quantity: 'hkl'
        }
      )
    }

    // Retta m = 1 che taglia gli assi in a₁/h e a₂/k
    lineFamilies.push({
      id: 'line-primary',
      normal: g,
      spacing: 1e6,
      offset: d,
      color: HKL,
      width: 2.35,
      alpha: 0.96,
      quantity: 'hkl'
    })

    if (h !== 0) {
      extraPoints.push({
        id: 'int-1',
        p: scale2(lattice.a1, 1 / h),
        radius: 5,
        color: HKL,
        hollow: true,
        quantity: 'hkl'
      })
    }
    if (k !== 0) {
      extraPoints.push({
        id: 'int-2',
        p: scale2(lattice.a2, 1 / k),
        radius: 5,
        color: HKL,
        hollow: true,
        quantity: 'hkl'
      })
    }

    // Spaziatura d sul lato opposto alla cella unitaria, con etichetta spostata lungo la tangente
    let t: Vec2 = [-n[1], n[0]]
    if (dot2(t, add2(lattice.a1, lattice.a2)) > 0) t = scale2(t, -1)
    const p0 = scale2(t, 0.56 * HALF_WINDOW)
    const p1 = add2(p0, scale2(n, d))
    if (d < 2.0 * HALF_WINDOW) {
      const mid = scale2(add2(p0, p1), 0.5)
      vectors.push(
        { id: 'd-2d-1', from: mid, to: p1, color: HKL, width: 1.9, quantity: 'hkl' },
        { id: 'd-2d-0', from: mid, to: p0, color: HKL, width: 1.9, quantity: 'hkl' }
      )
      const sub = formatIndicesText([h, k], '{', '}')
      labels.push({
        id: 'd-2d-lbl',
        at: mid,
        text: `d_${sub}`,
        color: HKL,
        italic: true,
        dx: t[0] * 18,
        dy: -t[1] * 18,
        quantity: 'hkl'
      })
    }
  }

  vectors.push(
    { id: 'a1', to: lattice.a1, color: A_COL, label: 'a_1', quantity: 'a' },
    { id: 'a2', to: lattice.a2, color: A_COL, label: 'a_2', quantity: 'a' }
  )

  const handles: Handle2D[] = [
    {
      id: 'a1',
      p: target.a1,
      color: A_COL,
      ariaLabel: s.view2d.a1Handle,
      step: 0.05,
      snap: { reference: target.a2, angles: [60, 90, 120], equalLength: true },
      quantity: 'a'
    },
    {
      id: 'a2',
      p: target.a2,
      color: A_COL,
      ariaLabel: s.view2d.a2Handle,
      step: 0.05,
      snap: { reference: target.a1, angles: [60, 90, 120], equalLength: true },
      quantity: 'a'
    }
  ]

  return (
    <LatticeView2D
      ariaLabel={s.views.family2dAria}
      window={win}
      polygons={polygons}
      lineFamilies={lineFamilies}
      points={[...points, ...extraPoints]}
      vectors={vectors}
      labels={labels}
      handles={handles}
      highlight={highlight}
      onHandleDrag={(id, p) => {
        if (id === 'a1' || id === 'a2') onDragVector(id, p)
      }}
      minHeight={240}
    />
  )
}

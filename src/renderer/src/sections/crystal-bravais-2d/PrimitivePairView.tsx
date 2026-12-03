/**
 * Vista 2 «Vettori primitivi»: la coppia a′ᵢ = Σⱼ Mᵢⱼ aⱼ (r. 304–310) con il suo
 * parallelogramma e i punti contati (vertice ¼, lato ½, interno 1).
 */
import { useMemo, type JSX } from 'react'
import { add2, latticePoints2D, norm2, reduceLattice2D, scale2, sub2, toFractional2D, transformBasis2D, type Lattice2D, type Vec2 } from '../../physics'
import { QUANTITIES, TOKENS, type QuantityId } from '../../ui/theme'
import { LatticeView2D, type Label2D, type LatticePoint2D, type Polygon2D, type Vector2D } from '../../viz/LatticeView2D'
import { formatWeight, type PrimitivePairInfo } from './model'
import { strings as s } from './strings'

const A_COLOR = QUANTITIES.a.color

export interface PrimitivePairViewProps {
  /** Reticolo mostrato (interpolato). */
  readonly lattice: Lattice2D
  /** M mostrata (interpolata, non intera durante la transizione). */
  readonly mShown: readonly [readonly [number, number], readonly [number, number]]
  /** Conteggio sulla coppia di arrivo. */
  readonly info: PrimitivePairInfo
  /** Reticolo di arrivo (su cui è calcolato `info`). */
  readonly target: Lattice2D
  readonly highlight: QuantityId | null
}

const same = (u: Vec2, v: Vec2): boolean => norm2(sub2(u, v)) < 1e-6 * Math.max(1, norm2(u))

export function PrimitivePairView({ lattice: l, mShown, info, target, highlight }: PrimitivePairViewProps): JSX.Element {
  const shown = transformBasis2D(l, [
    [mShown[0][0], mShown[0][1]],
    [mShown[1][0], mShown[1][1]]
  ])

  // inquadratura: la cella originale e il parallelogramma di arrivo
  // con un anello di celle attorno, così si vedono anche i punti fuori dal parallelogramma
  const fit = useMemo<Vec2[]>(() => {
    const core: Vec2[] = [[0, 0], target.a1, target.a2, add2(target.a1, target.a2), info.a1p, info.a2p, add2(info.a1p, info.a2p)]
    const r = reduceLattice2D(target)
    const ring: Vec2[] = [r.a1, scale2(r.a1, -1), r.a2, scale2(r.a2, -1)].map((v) => scale2(v, 0.9))
    return core.flatMap((p) => ring.map((v) => add2(p, v)))
  }, [target, info])

  const latticePts = useMemo(() => {
    const xs = fit.map((p) => p[0])
    const ys = fit.map((p) => p[1])
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 4)
    const h = 2.4 * span
    return latticePoints2D(l, { kind: 'rect', xMin: cx - h, xMax: cx + h, yMin: cy - h, yMax: cy + h })
  }, [l, fit])

  // i punti contati seguono il reticolo mostrato: stesse coordinate intere (n₁, n₂)
  const counted = useMemo(
    () =>
      info.counted.map((c) => {
        const f = toFractional2D(target, c.p)
        return { ...c, n1: Math.round(f[0]), n2: Math.round(f[1]) }
      }),
    [info, target]
  )

  const points: LatticePoint2D[] = latticePts.map((q) => ({ p: q.r, radius: 3, color: TOKENS.textSoft }))
  const labels: Label2D[] = []
  for (const c of counted) {
    const p = add2([c.n1 * l.a1[0], c.n1 * l.a1[1]], [c.n2 * l.a2[0], c.n2 * l.a2[1]])
    points.push({ p, radius: 4.5, color: TOKENS.text, highlighted: true })
    labels.push({ id: `w${c.n1}:${c.n2}`, at: p, text: formatWeight(c.weight), color: TOKENS.text, size: 12, dx: 11, dy: -9, italic: false })
  }

  const polygons: Polygon2D[] = [
    {
      id: 'cell',
      vertices: [[0, 0], l.a1, add2(l.a1, l.a2), l.a2],
      stroke: A_COLOR,
      strokeWidth: 1,
      dashed: true,
      opacity: 0.7,
      quantity: 'a',
      pickable: false
    }
  ]
  if (!info.degenerate) {
    polygons.push({
      id: 'pair',
      vertices: [[0, 0], shown.a1, add2(shown.a1, shown.a2), shown.a2],
      fill: A_COLOR,
      fillAlpha: 0.14,
      stroke: A_COLOR,
      strokeWidth: 2,
      quantity: 'a',
      pickable: false
    })
  }

  const hideA1 = same(shown.a1, l.a1) || same(shown.a2, l.a1)
  const hideA2 = same(shown.a1, l.a2) || same(shown.a2, l.a2)
  const vectors: Vector2D[] = [
    { id: 'a1', to: l.a1, color: A_COLOR, label: hideA1 ? undefined : 'a_1', width: 1.4, opacity: 0.6, quantity: 'a' },
    { id: 'a2', to: l.a2, color: A_COLOR, label: hideA2 ? undefined : 'a_2', width: 1.4, opacity: 0.6, quantity: 'a' }
  ]
  if (norm2(shown.a1) > 1e-6) vectors.push({ id: 'a1p', to: shown.a1, color: A_COLOR, label: "a'_1", width: 2.6, quantity: 'a' })
  if (norm2(shown.a2) > 1e-6) vectors.push({ id: 'a2p', to: shown.a2, color: A_COLOR, label: "a'_2", width: 2.6, quantity: 'a' })

  return (
    <LatticeView2D
      ariaLabel={s.views.primitiveAria}
      fitTo={fit}
      fitPadding={0.06}
      polygons={polygons}
      points={points}
      vectors={vectors}
      labels={labels}
      highlight={highlight}
      minHeight={240}
    />
  )
}

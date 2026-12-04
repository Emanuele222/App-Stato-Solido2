/**
 * Vista 2 «Vettori primitivi»: la coppia a′ᵢ = Σⱼ Mᵢⱼ aⱼ con il suo
 * parallelogramma, le crocette sui punti reticolari e i punti contati
 * (vertice ¼, lato ½, interno 1).
 */
import { useMemo, type JSX } from 'react'
import {
  add2,
  cross2,
  dot2,
  latticePoints2D,
  norm2,
  reduceLattice2D,
  scale2,
  sub2,
  toFractional2D,
  transformBasis2D,
  type Lattice2D,
  type Vec2
} from '../../physics'
import { QUANTITIES, TOKENS, type QuantityId } from '../../ui/theme'
import { withAlpha } from '../../viz/canvas'
import { LatticeView2D, type Label2D, type LatticePoint2D, type Polygon2D, type Vector2D } from '../../viz/LatticeView2D'
import {
  boundsOfPoints,
  estimateWindowScales,
  formatWeight,
  placeLabels2D,
  pointLabelCandidates,
  vectorMidpointCandidates,
  type CountedLatticePoint,
  type HoverTarget,
  type LabelCircleObstacle,
  type LabelPlaceInput,
  type LabelSegmentObstacle,
  type PrimitivePairInfo
} from './model'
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
  readonly hoverTarget: HoverTarget
}

const same = (u: Vec2, v: Vec2): boolean => norm2(sub2(u, v)) < 1e-6 * Math.max(1, norm2(u))

function weightDirection(
  c: CountedLatticePoint,
  pairBasis: Lattice2D,
  shown: Lattice2D,
  pairDegenerate: boolean
): Vec2 {
  const centroid = scale2(add2(shown.a1, shown.a2), 0.5)
  const toCentroid = sub2(centroid, c.p)
  if (pairDegenerate) return norm2(toCentroid) > 1e-4 ? toCentroid : [0.7, 0.7]

  const [u, v] = toFractional2D(pairBasis, c.p)
  const l1 = norm2(shown.a1)
  const l2 = norm2(shown.a2)
  const u1 = scale2(shown.a1, 1 / l1)
  const u2 = scale2(shown.a2, 1 / l2)

  if (c.position === 'vertex') {
    const s1 = u < 0.5 ? 1 : -1
    const s2 = v < 0.5 ? 1 : -1
    const bisector = add2(scale2(u1, s1), scale2(u2, s2))
    return norm2(bisector) > 1e-4 ? bisector : norm2(toCentroid) > 1e-4 ? toCentroid : [0.7, 0.7]
  }
  if (c.position === 'edge') {
    const onA2Edge = Math.abs(u) < 1e-4 || Math.abs(u - 1) < 1e-4
    const dir = onA2Edge ? u2 : u1
    const n: Vec2 = [-dir[1], dir[0]]
    return dot2(n, toCentroid) >= 0 ? n : scale2(n, -1)
  }
  return norm2(toCentroid) > 1e-4 ? toCentroid : [0.7, 0.7]
}

function buildPhiArc(l: Lattice2D): { readonly pts: Vec2[]; readonly midPt: Vec2; readonly dir: Vec2 } | null {
  const len1 = norm2(l.a1)
  const len2 = norm2(l.a2)
  if (len1 <= 1e-6 || len2 <= 1e-6) return null
  const startAng = Math.atan2(l.a1[1], l.a1[0])
  const dAng = Math.atan2(cross2(l.a1, l.a2), dot2(l.a1, l.a2))
  const arcR = Math.max(0.35, Math.min(0.85, 0.28 * Math.min(len1, len2)))
  const steps = 20
  const pts: Vec2[] = []
  for (let i = 0; i <= steps; i++) {
    const ang = startAng + (dAng * i) / steps
    pts.push([arcR * Math.cos(ang), arcR * Math.sin(ang)])
  }
  const midAng = startAng + dAng * 0.5
  return { pts, midPt: [arcR * Math.cos(midAng), arcR * Math.sin(midAng)], dir: [Math.cos(midAng), Math.sin(midAng)] }
}

export function PrimitivePairView({
  lattice: l,
  mShown,
  info,
  target,
  highlight,
  hoverTarget: ht
}: PrimitivePairViewProps): JSX.Element {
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

  const fitBounds = useMemo(() => boundsOfPoints(fit), [fit])
  const scales = useMemo(() => {
    const base = estimateWindowScales(fitBounds, 0.06)
    return [base[0] * 0.88, base[0], base[1]]
  }, [fitBounds])

  const reducedLen = useMemo(() => {
    const r = reduceLattice2D(target)
    return Math.min(norm2(r.a1), norm2(r.a2))
  }, [target])

  const latticePts = useMemo(() => {
    const cx = (fitBounds.xMin + fitBounds.xMax) / 2
    const cy = (fitBounds.yMin + fitBounds.yMax) / 2
    const span = Math.max(fitBounds.xMax - fitBounds.xMin, fitBounds.yMax - fitBounds.yMin, 4)
    const h = 2.4 * span
    return latticePoints2D(l, { kind: 'rect', xMin: cx - h, xMax: cx + h, yMin: cy - h, yMax: cy + h })
  }, [l, fitBounds])

  // i punti contati seguono il reticolo mostrato: stesse coordinate intere (n₁, n₂)
  const counted = useMemo(
    () =>
      info.counted.map((c) => {
        const f = toFractional2D(target, c.p)
        return { ...c, n1: Math.round(f[0]), n2: Math.round(f[1]) }
      }),
    [info, target]
  )

  const qFor = (kind: 'a1' | 'a2' | 'a1p' | 'a2p' | 'omega' | 'omegap'): QuantityId | undefined => {
    if (ht === null) return 'a'
    return ht === kind ? 'a' : undefined
  }

  const countedKeys = new Set(counted.map((c) => `${c.n1}:${c.n2}`))
  const points: LatticePoint2D[] = latticePts
    .filter((q) => !countedKeys.has(`${q.n1}:${q.n2}`))
    .map((q) => ({ p: q.r, radius: 3, color: TOKENS.textSoft }))

  const countedPts = counted.map((c) => ({
    ...c,
    pos: add2([c.n1 * l.a1[0], c.n1 * l.a1[1]], [c.n2 * l.a2[0], c.n2 * l.a2[1]])
  }))
  for (const c of countedPts) {
    points.push({ p: c.pos, radius: 4.5, color: TOKENS.text, highlighted: true })
  }

  // crocette sui punti reticolari come nella vista 1
  const arm = 0.13 * reducedLen
  const polygons: Polygon2D[] = latticePts.flatMap((q) => [
    { id: `cx${q.n1}:${q.n2}`, vertices: [add2(q.r, [-arm, 0]), add2(q.r, [arm, 0])], stroke: TOKENS.textSoft, strokeWidth: 1.4, pickable: false },
    { id: `cy${q.n1}:${q.n2}`, vertices: [add2(q.r, [0, -arm]), add2(q.r, [0, arm])], stroke: TOKENS.textSoft, strokeWidth: 1.4, pickable: false }
  ])

  polygons.push({
    id: 'cell',
    vertices: [[0, 0], l.a1, add2(l.a1, l.a2), l.a2],
    fill: ht === 'omega' ? A_COLOR : undefined,
    fillAlpha: ht === 'omega' ? 0.28 : undefined,
    stroke: A_COLOR,
    strokeWidth: ht === 'omega' ? 1.8 : 1,
    dashed: true,
    opacity: ht === 'omega' ? 1 : ht === null ? 0.7 : 0.45,
    quantity: qFor('omega'),
    pickable: false
  })
  if (!info.degenerate) {
    polygons.push({
      id: 'pair',
      vertices: [[0, 0], shown.a1, add2(shown.a1, shown.a2), shown.a2],
      fill: ht === 'omega' ? undefined : A_COLOR,
      fillAlpha: ht === 'omegap' ? 0.3 : 0.14,
      stroke: A_COLOR,
      strokeWidth: ht === 'omegap' ? 2.4 : 2,
      opacity: ht === 'omega' ? 0.45 : 1,
      quantity: qFor('omegap'),
      pickable: false
    })
  }

  const phiArc = ht === 'phi' ? buildPhiArc(l) : null
  if (phiArc) {
    polygons.push(
      { id: 'phiSector', vertices: [[0, 0], ...phiArc.pts], fill: TOKENS.text, fillAlpha: 0.16, pickable: false },
      {
        id: 'phiArc',
        vertices: [...phiArc.pts, ...phiArc.pts.slice(1, -1).reverse()],
        stroke: TOKENS.text,
        strokeWidth: 2.2,
        pickable: false
      }
    )
  }

  const hasA1p = norm2(shown.a1) > 1e-6
  const hasA2p = norm2(shown.a2) > 1e-6
  const hideA1 = same(shown.a1, l.a1) || same(shown.a2, l.a1)
  const hideA2 = same(shown.a1, l.a2) || same(shown.a2, l.a2)

  const baseAlpha1 = ht === 'a1' ? 1 : 0.6
  const baseAlpha2 = ht === 'a2' ? 1 : 0.6
  const primeAlpha = ht === 'a1' || ht === 'a2' ? 0.45 : 1

  const baseVec1: Vector2D = { id: 'a1', to: l.a1, color: A_COLOR, width: ht === 'a1' ? 2.6 : 1.4, opacity: baseAlpha1, quantity: qFor('a1') }
  const baseVec2: Vector2D = { id: 'a2', to: l.a2, color: A_COLOR, width: ht === 'a2' ? 2.6 : 1.4, opacity: baseAlpha2, quantity: qFor('a2') }
  const primeVecs: Vector2D[] = []
  if (hasA1p) primeVecs.push({ id: 'a1p', to: shown.a1, color: A_COLOR, width: ht === 'a1p' ? 3 : 2.6, opacity: primeAlpha, quantity: qFor('a1p') })
  if (hasA2p) primeVecs.push({ id: 'a2p', to: shown.a2, color: A_COLOR, width: ht === 'a2p' ? 3 : 2.6, opacity: primeAlpha, quantity: qFor('a2p') })

  const vectors: Vector2D[] = []
  if (ht === 'a1') {
    vectors.push(baseVec2, ...primeVecs, baseVec1)
  } else if (ht === 'a2') {
    vectors.push(baseVec1, ...primeVecs, baseVec2)
  } else {
    vectors.push(baseVec1, baseVec2, ...primeVecs)
  }

  // etichette esplicite a metà freccia (verso l'esterno) e pesi verso il baricentro, senza collisioni
  const circles: LabelCircleObstacle[] = []
  for (const q of latticePts) {
    if (
      countedKeys.has(`${q.n1}:${q.n2}`) ||
      q.r[0] < fitBounds.xMin - 2 ||
      q.r[0] > fitBounds.xMax + 2 ||
      q.r[1] < fitBounds.yMin - 2 ||
      q.r[1] > fitBounds.yMax + 2
    ) {
      continue
    }
    circles.push({ p: q.r, radiusPx: 6 })
  }
  for (const c of countedPts) {
    circles.push({ p: c.pos, radiusPx: 8.5 })
  }

  const segments: LabelSegmentObstacle[] = [
    { from: [0, 0], to: l.a1, padPx: 4 },
    { from: [0, 0], to: l.a2, padPx: 4 },
    { from: l.a1, to: add2(l.a1, l.a2), padPx: 1.5 },
    { from: l.a2, to: add2(l.a1, l.a2), padPx: 1.5 }
  ]
  if (hasA1p) segments.push({ from: [0, 0], to: shown.a1, padPx: 4 })
  if (hasA2p) segments.push({ from: [0, 0], to: shown.a2, padPx: 4 })
  if (!info.degenerate && hasA1p && hasA2p) {
    const tip = add2(shown.a1, shown.a2)
    segments.push({ from: shown.a1, to: tip, padPx: 2 }, { from: shown.a2, to: tip, padPx: 2 })
  }

  const pairDegenerate =
    !hasA1p || !hasA2p || Math.abs(cross2(shown.a1, shown.a2)) <= 1e-6 * norm2(shown.a1) * norm2(shown.a2)
  const outA1p = pairDegenerate ? scale2(l.a2, -0.5) : scale2(shown.a2, -0.5)
  const outA2p = pairDegenerate ? scale2(l.a2, 0.5) : scale2(shown.a1, -0.5)

  const a1LabelItem: LabelPlaceInput = {
    id: 'a1',
    text: 'a_1',
    size: 13.5,
    color: ht === 'a1' ? A_COLOR : withAlpha(A_COLOR, 0.78),
    bold: true,
    quantity: qFor('a1'),
    candidates: vectorMidpointCandidates([0, 0], l.a1, scale2(l.a2, -0.5))
  }
  const a2LabelItem: LabelPlaceInput = {
    id: 'a2',
    text: 'a_2',
    size: 13.5,
    color: ht === 'a2' ? A_COLOR : withAlpha(A_COLOR, 0.78),
    bold: true,
    quantity: qFor('a2'),
    candidates: vectorMidpointCandidates([0, 0], l.a2, scale2(l.a1, -0.5))
  }
  const a1pLabelItem: LabelPlaceInput | null = hasA1p
    ? {
        id: 'a1p',
        text: "a'_1",
        size: 14,
        color: ht === 'a1' || ht === 'a2' ? withAlpha(A_COLOR, 0.65) : A_COLOR,
        bold: true,
        quantity: qFor('a1p'),
        candidates: vectorMidpointCandidates([0, 0], shown.a1, outA1p)
      }
    : null
  const a2pLabelItem: LabelPlaceInput | null = hasA2p
    ? {
        id: 'a2p',
        text: "a'_2",
        size: 14,
        color: ht === 'a1' || ht === 'a2' ? withAlpha(A_COLOR, 0.65) : A_COLOR,
        bold: true,
        quantity: qFor('a2p'),
        candidates: vectorMidpointCandidates([0, 0], shown.a2, outA2p)
      }
    : null

  const items: LabelPlaceInput[] = []
  if (ht === 'a1' && hideA1) items.push(a1LabelItem)
  if (ht === 'a2' && hideA2) items.push(a2LabelItem)
  if (a1pLabelItem) items.push(a1pLabelItem)
  if (a2pLabelItem) items.push(a2pLabelItem)
  if (!hideA1) items.push(a1LabelItem)
  if (!hideA2) items.push(a2LabelItem)

  if (phiArc) {
    items.push({
      id: 'phi',
      text: 'φ',
      size: 13,
      color: TOKENS.text,
      italic: true,
      candidates: pointLabelCandidates(phiArc.midPt, phiArc.dir, [13, 18, 24, 30])
    })
  }

  const pairBasis: Lattice2D = { a1: info.a1p, a2: info.a2p }
  const posRank: Record<CountedLatticePoint['position'], number> = { vertex: 0, edge: 1, interior: 2 }
  const sortedCounted = [...countedPts].sort((a, b) => posRank[a.position] - posRank[b.position])
  for (const c of sortedCounted) {
    const dir = weightDirection(c, pairBasis, shown, info.degenerate || pairDegenerate)
    items.push({
      id: `w${c.n1}:${c.n2}`,
      text: formatWeight(c.weight),
      size: 13,
      color: TOKENS.text,
      italic: false,
      candidates: pointLabelCandidates(c.pos, dir, [20, 24, 29, 35])
    })
  }

  const labels: Label2D[] = placeLabels2D(items, { scales, circles, segments, window: fitBounds })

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

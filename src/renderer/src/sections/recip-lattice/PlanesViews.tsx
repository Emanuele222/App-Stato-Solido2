/**
 * Vista 1 «Diretto | reciproco»: due LatticeView2D affiancate.
 * - Diretto: a₁, a₂ trascinabili, cella primitiva, rette (hk) = creste di e^{iG·r} (figura
 *   `onde_reticolari`) con la retta che taglia gli assi in a₁/h e a₂/k, distanza d, direzione
 *   di G e direzione [hk] tratteggiata (figura `piani_G`); con lo strumento «Densità», n(r).
 * - Reciproco: punti G, b₁, b₂, cella reciproca, G scelto (clic su un punto), direzioni di
 *   a₁ e a₂ tratteggiate con gli angoli retti b₁ ⊥ a₂ e b₂ ⊥ a₁ (figura `reciproco`).
 */
import { useCallback, useMemo, type JSX } from 'react'
import { add2, latticePoints2D, norm2, reciprocalLattice2D, scale2, type Lattice2D, type Vec2 } from '../../physics'
import { DERIVED_TONES, QUANTITIES, TOKENS, type QuantityId } from '../../ui/theme'
import {
  LatticeView2D,
  divergingColorizer,
  type Handle2D,
  type Label2D,
  type LatticePoint2D,
  type LineFamily2D,
  type Polygon2D,
  type Vector2D
} from '../../viz/LatticeView2D'
import { WINDOWS } from './manifest'
import { densityAt, formatIndices, gInfo, subscriptIndices, type DensityModel } from './model'
import { strings as s } from './strings'

const A_COLOR = QUANTITIES.a.color
const RECIP = DERIVED_TONES.reciprocal.color
const HKL = QUANTITIES.hkl.color
const D_COLOR = DERIVED_TONES.dSpacing.color
const N_COLOR = QUANTITIES.n.color

const perp = (v: Vec2): Vec2 => [-v[1], v[0]]
const unit = (v: Vec2): Vec2 => {
  const l = norm2(v)
  return l > 1e-12 ? [v[0] / l, v[1] / l] : [1, 0]
}
const sameHk = (a: Vec2, b: Vec2): boolean => a[0] === b[0] && a[1] === b[1]
/** Chiave di un vettore G (Å⁻¹) arrotondata, per ritrovarlo fra i punti del reciproco. */
const gKey = (v: Vec2): string => `${Math.round(v[0] * 1e4) + 0},${Math.round(v[1] * 1e4) + 0}`

export interface DensityDisplay {
  readonly model: DensityModel
  /** Gusci mostrati (frazionario durante la transizione). */
  readonly shells: number
}

// ─── diretto ─────────────────────────────────────────────────────────────────

export interface DirectViewProps {
  readonly lattice: Lattice2D
  readonly target: Lattice2D
  /** (h, k) mostrati (interpolati) e di arrivo (interi). */
  readonly hk: Vec2
  readonly hkTarget: Vec2
  readonly density: DensityDisplay | null
  readonly highlight: QuantityId | null
  readonly onDrag: (id: 'a1' | 'a2', p: Vec2) => void
}

export function DirectView(props: DirectViewProps): JSX.Element {
  const { lattice: l, target, hk, hkTarget, density } = props
  const half = WINDOWS.direct.half
  const win = { xMin: -half, xMax: half, yMin: -half, yMax: half }

  const points = useMemo<LatticePoint2D[]>(() => {
    const big = 3.2 * half
    return latticePoints2D(l, { kind: 'rect', xMin: -big, xMax: big, yMin: -big, yMax: big }).map((q) => ({
      p: q.r,
      species: 'same' as const,
      radius: density ? 3 : 3.6
    }))
  }, [l, half, density])

  const gi = gInfo(l, hk)
  const g = gi.g
  const hasG = gi.gLen > 1e-6 && !density

  // onda e^{iG·r}: parte reale come mappa leggera; n(r) con lo strumento
  const waveSample = useCallback((x: number, y: number) => Math.cos(g[0] * x + g[1] * y), [g[0], g[1]]) // eslint-disable-line react-hooks/exhaustive-deps
  const waveColor = useMemo(() => divergingColorizer(RECIP, TOKENS.muted, 1, 0.26), [])
  const densitySample = useCallback(
    (x: number, y: number) => (density ? densityAt(density.model, density.shells, x, y) : 0),
    [density]
  )
  const densityColor = useMemo(() => divergingColorizer(N_COLOR, TOKENS.muted, density ? density.model.peak : 1, 0.8), [density?.model.peak]) // eslint-disable-line react-hooks/exhaustive-deps

  const polygons: Polygon2D[] = [
    {
      id: 'cell',
      vertices: [[0, 0], l.a1, add2(l.a1, l.a2), l.a2],
      fill: A_COLOR,
      fillAlpha: 0.08,
      stroke: A_COLOR,
      strokeWidth: 1.1,
      quantity: 'a',
      pickable: false
    }
  ]

  const lineFamilies: LineFamily2D[] = []
  const vectors: Vector2D[] = []
  const labels: Label2D[] = []
  const extraPoints: LatticePoint2D[] = []
  const sub = subscriptIndices(hkTarget[0], hkTarget[1])

  if (hasG) {
    const n = unit(g)
    lineFamilies.push({ id: 'planes', normal: g, spacing: gi.d, color: HKL, width: 1.1, alpha: 0.7, quantity: 'hkl' })
    // la retta G·r = 2π: taglia gli assi in a₁/h e a₂/k
    lineFamilies.push({ id: 'plane1', normal: g, spacing: 1e6, offset: gi.d, color: HKL, width: 2.2, alpha: 0.95, quantity: 'hkl' })
    if (Math.abs(hkTarget[0]) > 0) extraPoints.push({ p: scale2(l.a1, 1 / hk[0]), radius: 5, color: HKL, hollow: true, quantity: 'hkl' })
    if (Math.abs(hkTarget[1]) > 0) extraPoints.push({ p: scale2(l.a2, 1 / hk[1]), radius: 5, color: HKL, hollow: true, quantity: 'hkl' })

    // direzione [hk] (tratteggiata), tranne quando coincide con a₁ o a₂
    const coincide = sameHk(hkTarget, [1, 0]) || sameHk(hkTarget, [0, 1])
    if (!coincide && norm2(gi.direction) > 1e-6) {
      vectors.push({
        id: 'dir',
        to: gi.direction,
        color: HKL,
        label: formatIndices(hkTarget[0], hkTarget[1], '[', ']'),
        labelBold: false,
        width: 1.6,
        dashed: true,
        quantity: 'hkl'
      })
    }

    // G disegnato solo come direzione (ha le dimensioni dell'inverso di una lunghezza)
    // parte dal punto −a₂ (non dall'origine) per non coprire a₁ quando G ∥ a₁
    const lg = 0.62 * Math.min(norm2(target.a1), norm2(target.a2))
    const gFrom = scale2(l.a2, -1)
    vectors.push({ id: 'G', from: gFrom, to: add2(gFrom, scale2(n, lg)), color: RECIP, label: `G_${sub}`, width: 2.4, quantity: 'a' })

    // distanza d fra le rette m = 0 e m = 1, lontano da a₁, a₂
    let u = unit(perp(n))
    if (u[0] * (l.a1[0] + l.a2[0]) + u[1] * (l.a1[1] + l.a2[1]) > 0) u = scale2(u, -1)
    const p0 = scale2(u, 0.55 * half)
    const p1 = add2(p0, scale2(n, gi.d))
    if (gi.d < 2.2 * half) {
      vectors.push(
        { id: 'd1', from: add2(p0, scale2(n, gi.d / 2)), to: p1, color: D_COLOR, width: 1.6, quantity: 'hkl' },
        { id: 'd0', from: add2(p0, scale2(n, gi.d / 2)), to: p0, color: D_COLOR, width: 1.6, quantity: 'hkl' }
      )
      labels.push({ id: 'dl', at: add2(p0, scale2(n, gi.d / 2)), text: `d_${sub}`, color: D_COLOR, italic: true, dx: 0, dy: -14, quantity: 'hkl' })
    }
  }

  vectors.push(
    { id: 'a1', to: l.a1, color: A_COLOR, label: 'a_1', quantity: 'a' },
    { id: 'a2', to: l.a2, color: A_COLOR, label: 'a_2', quantity: 'a' }
  )

  const handles: Handle2D[] = [
    {
      id: 'a1',
      p: target.a1,
      color: A_COLOR,
      ariaLabel: s.direct.a1Handle,
      step: 0.05,
      snap: { reference: target.a2, angles: [90, 120, 60], equalLength: true },
      quantity: 'a'
    },
    {
      id: 'a2',
      p: target.a2,
      color: A_COLOR,
      ariaLabel: s.direct.a2Handle,
      step: 0.05,
      snap: { reference: target.a1, angles: [90, 120, 60], equalLength: true },
      quantity: 'a'
    }
  ]

  // con G = 0 l'onda è la costante 1: tutto il piano ha la tinta delle creste
  const colorMap = density ? { sample: densitySample, colorize: densityColor, cellPx: 4 } : { sample: waveSample, colorize: waveColor, cellPx: 4 }

  return (
    <LatticeView2D
      ariaLabel={s.direct.aria}
      window={win}
      colorMap={colorMap}
      polygons={polygons}
      lineFamilies={lineFamilies}
      points={[...points, ...extraPoints]}
      vectors={vectors}
      labels={labels}
      handles={handles}
      highlight={props.highlight}
      onHandleDrag={(id, p) => {
        if (id === 'a1' || id === 'a2') props.onDrag(id, p)
      }}
      minHeight={240}
    />
  )
}

// ─── reciproco ───────────────────────────────────────────────────────────────

export interface ReciprocalViewProps {
  readonly lattice: Lattice2D
  readonly target: Lattice2D
  readonly hk: Vec2
  readonly hkTarget: Vec2
  readonly density: DensityDisplay | null
  readonly highlight: QuantityId | null
  readonly onPick: (h: number, k: number) => void
}

export function ReciprocalView(props: ReciprocalViewProps): JSX.Element {
  const { lattice: l, target, hk, hkTarget, density } = props
  const r = reciprocalLattice2D(l)
  const b1 = r.a1
  const b2 = r.a2
  const half = WINDOWS.reciprocal.half

  // finestra di base fissa; si allarga solo se il G scelto ne esce
  // con lo strumento densità G non è disegnato: non allarga la finestra
  const gTarget: Vec2 = density ? [0, 0] : gInfo(target, hkTarget).g
  const bT = reciprocalLattice2D(target)
  const fitTo = useMemo<Vec2[]>(
    () => [
      [-half, -half],
      [half, half],
      [gTarget[0] * 1.15, gTarget[1] * 1.15],
      [-gTarget[0] * 0.3, -gTarget[1] * 0.3],
      [bT.a1[0] * 1.15, bT.a1[1] * 1.15],
      [bT.a2[0] * 1.15, bT.a2[1] * 1.15]
    ],
    [half, gTarget[0], gTarget[1], bT.a1[0], bT.a1[1], bT.a2[0], bT.a2[1]] // eslint-disable-line react-hooks/exhaustive-deps
  )
  const reach = Math.max(half, norm2(gTarget) * 1.2) * 3

  // pesi dei G nella somma di Fourier (strumento densità)
  const weights = useMemo(() => {
    const m = new Map<string, number>()
    if (!density) return m
    density.model.shells.forEach((shell, j) => {
      const w = Math.min(1, Math.max(0, density.shells - j))
      for (const t of shell) m.set(gKey(t.g), w * t.coef)
    })
    m.set(gKey([0, 0]), 1)
    return m
  }, [density])

  const points: LatticePoint2D[] = latticePoints2D(r, { kind: 'rect', xMin: -reach, xMax: reach, yMin: -reach, yMax: reach }).map((q) => {
    const selected = !density && q.n1 === hkTarget[0] && q.n2 === hkTarget[1]
    if (density) {
      const w = weights.get(gKey(q.r)) ?? 0
      return {
        id: `${q.n1},${q.n2}`,
        p: q.r,
        color: w > 0.01 ? N_COLOR : RECIP,
        radius: w > 0.01 ? 2.5 + 4 * Math.sqrt(w) : 3,
        hollow: w <= 0.01,
        opacity: w > 0.01 ? 0.4 + 0.6 * Math.min(1, w * 1.5) : 0.75
      }
    }
    return { id: `${q.n1},${q.n2}`, p: q.r, color: RECIP, radius: selected ? 4.5 : 3.4, highlighted: selected, quantity: 'a' as const }
  })

  const polygons: Polygon2D[] = [
    {
      id: 'rcell',
      vertices: [[0, 0], b1, add2(b1, b2), b2],
      fill: RECIP,
      fillAlpha: 0.1,
      stroke: RECIP,
      strokeWidth: 1,
      quantity: 'a',
      pickable: false
    }
  ]

  // angoli retti b₁ ⊥ a₂ e b₂ ⊥ a₁
  const m = 0.32
  for (const [id, bv, av] of [
    ['r1', b1, l.a2],
    ['r2', b2, l.a1]
  ] as const) {
    const ub = unit(bv)
    const ua = unit(av)
    polygons.push({
      id,
      vertices: [[0, 0], scale2(ub, m), add2(scale2(ub, m), scale2(ua, m)), scale2(ua, m)],
      stroke: TOKENS.textSoft,
      strokeWidth: 1,
      pickable: false
    })
  }

  const lineFamilies: LineFamily2D[] = [
    { id: 'dirA1', normal: perp(l.a1), spacing: 1e6, color: A_COLOR, width: 1, dashed: true, alpha: 0.5, quantity: 'a' },
    { id: 'dirA2', normal: perp(l.a2), spacing: 1e6, color: A_COLOR, width: 1, dashed: true, alpha: 0.5, quantity: 'a' }
  ]
  const labels: Label2D[] = [
    // sul lato negativo delle rette, dove di solito non arrivano G e bᵢ
    { id: 'la1', at: scale2(unit(l.a1), -0.8 * half), text: '∥ a_1', color: A_COLOR, size: 12, dy: -10, quantity: 'a' },
    { id: 'la2', at: scale2(unit(l.a2), -0.8 * half), text: '∥ a_2', color: A_COLOR, size: 12, dx: 18, quantity: 'a' }
  ]

  const gIsB1 = sameHk(hkTarget, [1, 0])
  const gIsB2 = sameHk(hkTarget, [0, 1])
  const g = gInfo(l, hk).g
  const sub = subscriptIndices(hkTarget[0], hkTarget[1])
  const vectors: Vector2D[] = [
    { id: 'b1', to: b1, color: RECIP, label: gIsB1 && !density ? undefined : 'b_1', quantity: 'a' },
    { id: 'b2', to: b2, color: RECIP, label: gIsB2 && !density ? undefined : 'b_2', quantity: 'a' }
  ]
  if (!density && norm2(g) > 1e-6) {
    vectors.push({
      id: 'G',
      to: g,
      color: RECIP,
      label: gIsB1 ? `G_${sub} = b_1` : gIsB2 ? `G_${sub} = b_2` : `G_${sub}`,
      width: 3,
      quantity: 'a'
    })
  }

  return (
    <LatticeView2D
      ariaLabel={s.reciprocal.aria}
      fitTo={fitTo}
      fitPadding={0.02}
      polygons={polygons}
      lineFamilies={lineFamilies}
      points={points}
      vectors={vectors}
      labels={labels}
      highlight={props.highlight}
      onPick={(hit) => {
        if (hit?.kind !== 'point') return
        const [h, k] = hit.id.split(',').map(Number)
        if (Number.isFinite(h) && Number.isFinite(k)) props.onPick(h, k)
      }}
      minHeight={240}
    />
  )
}

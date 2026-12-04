/**
 * Vista 1 «Prova a costruire la cella»: il motivo 2D, la forma scelta con l'origine
 * trascinabile, i punti contati con il loro peso; con «Trasla per tutti gli R» le copie
 * traslate (interpolate) e poi vuoti e sovrapposizioni da `translationCoverage`; con la
 * forma Wigner–Seitz la costruzione in 4 passi (r. 395–402, figura `ws2d`).
 */
import { useMemo, type JSX } from 'react'
import { add2, cellPolygon2D, fromFractional2D, latticePoints2D, polygonCentroid, scale2, toFractional2D, type Lattice2D, type TranslationCoverage, type Vec2 } from '../../physics'
import { QUANTITIES, TOKENS, type QuantityId } from '../../ui/theme'
import { LatticeView2D, type Handle2D, type Label2D, type LatticePoint2D, type Polygon2D, type Vector2D } from '../../viz/LatticeView2D'
import { WS_STEPS, type Lattice2DId } from './manifest'
import {
  atomsInRect,
  basisFor,
  layoutCellLabels,
  snapGrid,
  wsConstruction,
  type BasisAtom,
  type CellLabelAtomInput,
  type CellLabelPointInput,
  type LabelCircleObstacle,
  type LabelSegmentObstacle,
  type Rect,
  type ShapeAnalysis
} from './model'
import { strings as s } from './strings'

const A_COLOR = QUANTITIES.a.color

export interface BuildCellViewProps {
  readonly latticeId: Lattice2DId
  /** Reticolo mostrato (interpolato). */
  readonly lattice: Lattice2D
  /** Reticolo di arrivo. */
  readonly target: Lattice2D
  /** Opacità dei Cl (dissolvenza quando si lascia il «NaCl» 2D). */
  readonly clAlpha: number
  readonly radiusA: number
  readonly radiusB: number
  /** Forma mostrata (interpolata, coordinate assolute). */
  readonly shape: readonly Vec2[]
  readonly shownOrigin: Vec2
  /** Origine passata alla maniglia (interpolata nei cambi netti, immediata nel trascinamento). */
  readonly handleOrigin?: Vec2
  /** Analisi della forma di arrivo: conteggi, traslazioni. */
  readonly analysis: ShapeAnalysis
  readonly translated: boolean
  /** Avanzamento 0–1 dell'animazione delle copie. */
  readonly progress: number
  /** Vuoti e sovrapposizioni (solo a copie ferme). */
  readonly coverage: TranslationCoverage | null
  /** La forma mostrata coincide (quasi) con quella di arrivo: etichette dei pesi visibili. */
  readonly settled: boolean
  readonly wsStep: number
  readonly window: Rect
  /** Rettangolo grande per atomi e copie (copre canvas molto larghi). */
  readonly big: Rect
  readonly highlight: QuantityId | null
  readonly onDragOrigin: (p: Vec2) => void
}

/** Stesso vettore (stesse coordinate frazionarie) nel reticolo mostrato. */
function followVector(v: Vec2, from: Lattice2D, to: Lattice2D): Vec2 {
  return fromFractional2D(to, toFractional2D(from, v))
}

export function BuildCellView(props: BuildCellViewProps): JSX.Element {
  const { lattice: l, target, analysis, shape, shownOrigin, big } = props
  const def = analysis.def
  const isWs = def.shape === 'ws'
  const step = isWs ? props.wsStep : WS_STEPS
  const showCell = step >= WS_STEPS

  // atomi: Na (chiaro) e Cl (scuro) nel «NaCl» 2D, un atomo per punto negli altri motivi
  const basis = useMemo<BasisAtom[]>(() => {
    const b = basisFor('nacl')
    return props.latticeId === 'nacl' ? [...b] : [{ species: 'same', frac: [0, 0] }, b[1]]
  }, [props.latticeId])
  const atoms = useMemo(() => atomsInRect(l, basis, big), [l, basis, big])

  // traslazioni mostrate: le stesse coordinate frazionarie sul reticolo mostrato
  const shownTranslations = useMemo<Lattice2D>(
    () => ({ a1: followVector(def.translations.a1, target, l), a2: followVector(def.translations.a2, target, l) }),
    [def.translations, target, l]
  )

  const polygons: Polygon2D[] = []
  const points: LatticePoint2D[] = []
  const vectors: Vector2D[] = []
  const extraSegments: LabelSegmentObstacle[] = []
  const extraCircles: LabelCircleObstacle[] = []

  // copie traslate: partono dalla forma e scorrono fino a R
  if (props.translated && showCell) {
    const cen = polygonCentroid(shape)
    const u = props.progress
    const rs = latticePoints2D(shownTranslations, {
      kind: 'rect',
      xMin: big.xMin - cen[0],
      xMax: big.xMax - cen[0],
      yMin: big.yMin - cen[1],
      yMax: big.yMax - cen[1]
    })
    for (const q of rs) {
      if (q.n1 === 0 && q.n2 === 0) continue
      const t = scale2(q.r, u)
      polygons.push({
        id: `copy${q.n1}:${q.n2}`,
        vertices: shape.map((v) => add2(v, t)),
        fill: A_COLOR,
        fillAlpha: 0.13,
        stroke: A_COLOR,
        strokeWidth: 1,
        opacity: 0.35 + 0.55 * u,
        quantity: 'a',
        pickable: false
      })
    }
  }

  // vuoti (in chiaro) e sovrapposizioni (a righe)
  const cov = props.coverage
  if (cov && props.translated && showCell) {
    cov.gaps.forEach((g, i) =>
      polygons.push({ id: `gap${i}`, vertices: g, fill: TOKENS.text, fillAlpha: 0.13, pickable: false })
    )
    // righe e contorno in due poligoni distinti: con hatch e stroke insieme le righe escono dal ritaglio
    cov.overlaps.forEach((g, i) =>
      polygons.push({ id: `ovl${i}`, vertices: g, fill: TOKENS.text, fillAlpha: 0.04, hatch: true, pickable: false })
    )
  }

  // costruzione di Wigner–Seitz: segmenti verso i vicini, assi, punti medi
  if (isWs) {
    const lines = wsConstruction(l)
    const o = shownOrigin
    if (step >= 2) {
      lines.forEach((ln, i) => {
        const to = add2(o, ln.g)
        polygons.push({
          id: `seg${i}`,
          vertices: [o, to],
          stroke: A_COLOR,
          strokeWidth: ln.relevant ? 1.6 : 1,
          opacity: ln.relevant ? (step >= WS_STEPS ? 0.55 : 0.95) : 0.35,
          quantity: 'a',
          pickable: false
        })
        if (ln.relevant) extraSegments.push({ from: o, to, padPx: 2 })
      })
    }
    if (step >= 3) {
      lines.forEach((ln, i) => {
        const from = add2(o, ln.from)
        const to = add2(o, ln.to)
        const mid = add2(o, scale2(ln.g, 0.5))
        polygons.push({
          id: `bis${i}`,
          vertices: [from, to],
          stroke: ln.relevant ? TOKENS.text : TOKENS.dim,
          strokeWidth: ln.relevant ? 1.3 : 1,
          dashed: !ln.relevant,
          opacity: step >= WS_STEPS ? 0.6 : 1,
          pickable: false
        })
        points.push({ p: mid, radius: 2.4, color: ln.relevant ? TOKENS.text : TOKENS.dim })
        if (ln.relevant) {
          extraSegments.push({ from, to, padPx: 2 })
          extraCircles.push({ p: mid, radiusPx: 5 })
        }
      })
    }
    if (step >= WS_STEPS) {
      polygons.push({
        id: 'para',
        vertices: cellPolygon2D(l, o),
        stroke: TOKENS.textSoft,
        strokeWidth: 1.3,
        dashed: true,
        pickable: false
      })
    }
  }

  // la forma
  if (showCell) {
    polygons.push({
      id: 'shape',
      vertices: shape,
      fill: A_COLOR,
      fillAlpha: 0.24,
      stroke: A_COLOR,
      strokeWidth: 2.2,
      quantity: 'a',
      pickable: false
    })
  }

  // atomi (sotto i punti contati)
  const atomObstacles: CellLabelAtomInput[] = []
  for (const at of atoms) {
    const isCl = at.j === 1
    if (isCl && props.clAlpha < 0.02) continue
    const rUnits = isCl ? props.radiusB : props.radiusA
    atomObstacles.push({ p: at.p, radiusUnits: rUnits })
    points.push({
      id: at.id,
      p: at.p,
      species: at.species,
      radiusUnits: rUnits,
      opacity: isCl ? props.clAlpha : 1
    })
  }

  // primo passo della costruzione: il punto scelto
  if (isWs && step === 1) points.push({ p: shownOrigin, radius: 11, color: TOKENS.text, hollow: true, highlighted: true })

  // punti contati con il loro peso
  const countedPoints: CellLabelPointInput[] = []
  if (props.settled && showCell) {
    const unit = Math.max(1e-9, Math.hypot(props.window.xMax - props.window.xMin, props.window.yMax - props.window.yMin))
    const k = (p: Vec2): string => `${Math.round((p[0] / unit) * 1e4)}:${Math.round((p[1] / unit) * 1e4)}`
    analysis.points.points.forEach((c) => {
      points.push({ p: c.p, radius: 4, color: TOKENS.text, hollow: true, highlighted: true })
      countedPoints.push({ id: `w${k(c.p)}`, p: c.p, weight: c.weight, rimUnits: props.radiusA })
    })
    analysis.cl?.points.forEach((c) => {
      points.push({ p: c.p, radius: 4, color: TOKENS.text, hollow: true, highlighted: true })
      countedPoints.push({ id: `wc${k(c.p)}`, p: c.p, weight: c.weight, rimUnits: props.radiusB })
    })
  }

  // vettori primitivi (etichette posizionate da layoutCellLabels, mai sotto maniglie o pesi)
  vectors.push(
    { id: 'a1', to: l.a1, color: A_COLOR, width: 1.6, opacity: 0.85, quantity: 'a' },
    { id: 'a2', to: l.a2, color: A_COLOR, width: 1.6, opacity: 0.85, quantity: 'a' }
  )

  const handlePos = props.handleOrigin ?? shownOrigin

  const labels: Label2D[] = layoutCellLabels({
    lattice: l,
    origin: handlePos,
    polygon: props.settled ? analysis.polygon : shape,
    showCell,
    settled: props.settled,
    window: props.window,
    atoms: atomObstacles,
    countedPoints,
    coverage:
      cov && props.translated && showCell
        ? {
            gaps: cov.gaps,
            overlaps: cov.overlaps,
            area: analysis.area,
            gapText: s.scene.gap,
            overlapText: s.scene.overlap
          }
        : null,
    extraSegments,
    extraCircles,
    aColor: A_COLOR,
    textColor: TOKENS.text
  })

  // maniglia: origine della forma, agganciata alla griglia dei mezzi vettori (atomi e centri vuoti)
  const snapPoints = useMemo(() => snapGrid(target, big), [target, big])
  const handles: Handle2D[] = [
    {
      id: 'origin',
      p: handlePos,
      color: A_COLOR,
      ariaLabel: s.params.originHandle,
      step: 0.1,
      snap: { points: snapPoints, tolerancePx: 10 },
      quantity: 'a'
    }
  ]

  return (
    <LatticeView2D
      ariaLabel={s.views.buildAria}
      window={props.window}
      polygons={polygons}
      points={points}
      vectors={vectors}
      labels={labels}
      handles={handles}
      highlight={props.highlight}
      onHandleDrag={(id, p) => {
        if (id === 'origin') props.onDragOrigin(p)
      }}
      minHeight={240}
    />
  )
}


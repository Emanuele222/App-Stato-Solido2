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
  formatFraction,
  groupPieces,
  nearestGroup,
  snapGrid,
  wsConstruction,
  type BasisAtom,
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
  const labels: Label2D[] = []
  const points: LatticePoint2D[] = []
  const vectors: Vector2D[] = []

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
    const cen = polygonCentroid(analysis.polygon)
    const gap = nearestGroup(groupPieces(cov.gaps), cen, 0.2 * analysis.area)
    if (gap) labels.push({ id: 'gapLabel', at: gap.centroid, text: s.scene.gap, color: TOKENS.text, size: 12, italic: false })
    const ovl = nearestGroup(groupPieces(cov.overlaps), cen, 0.05 * analysis.area)
    if (ovl) labels.push({ id: 'ovlLabel', at: ovl.centroid, text: s.scene.overlap, color: TOKENS.text, size: 12, italic: false })
  }

  // costruzione di Wigner–Seitz: segmenti verso i vicini, assi, punti medi
  if (isWs) {
    const lines = wsConstruction(l)
    const o = shownOrigin
    if (step >= 2) {
      lines.forEach((ln, i) =>
        polygons.push({
          id: `seg${i}`,
          vertices: [o, add2(o, ln.g)],
          stroke: A_COLOR,
          strokeWidth: ln.relevant ? 1.6 : 1,
          opacity: ln.relevant ? (step >= WS_STEPS ? 0.55 : 0.95) : 0.35,
          quantity: 'a',
          pickable: false
        })
      )
    }
    if (step >= 3) {
      lines.forEach((ln, i) => {
        polygons.push({
          id: `bis${i}`,
          vertices: [add2(o, ln.from), add2(o, ln.to)],
          stroke: ln.relevant ? TOKENS.text : TOKENS.dim,
          strokeWidth: ln.relevant ? 1.3 : 1,
          dashed: !ln.relevant,
          opacity: step >= WS_STEPS ? 0.6 : 1,
          pickable: false
        })
        points.push({ p: add2(o, scale2(ln.g, 0.5)), radius: 2.4, color: ln.relevant ? TOKENS.text : TOKENS.dim })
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
  for (const at of atoms) {
    const isCl = at.j === 1
    if (isCl && props.clAlpha < 0.02) continue
    points.push({
      id: at.id,
      p: at.p,
      species: at.species,
      radiusUnits: isCl ? props.radiusB : props.radiusA,
      opacity: isCl ? props.clAlpha : 1
    })
  }

  // primo passo della costruzione: il punto scelto
  if (isWs && step === 1) points.push({ p: shownOrigin, radius: 11, color: TOKENS.text, hollow: true, highlighted: true })

  // punti contati con il loro peso
  if (props.settled && showCell) {
    const mark = (p: Vec2, w: number, key: string, r: number): void => {
      points.push({ p, radius: r, color: TOKENS.text, hollow: true, highlighted: true })
      labels.push({ id: key, at: p, text: formatFraction(w), color: TOKENS.text, size: 12, dx: 13, dy: -11, italic: false })
    }
    const unit = Math.max(1e-9, Math.hypot(props.window.xMax - props.window.xMin, props.window.yMax - props.window.yMin))
    const k = (p: Vec2): string => `${Math.round((p[0] / unit) * 1e4)}:${Math.round((p[1] / unit) * 1e4)}`
    analysis.points.points.forEach((c) => mark(c.p, c.weight, `w${k(c.p)}`, 4))
    analysis.cl?.points.forEach((c) => mark(c.p, c.weight, `wc${k(c.p)}`, 4))
  }

  // vettori primitivi
  vectors.push(
    { id: 'a1', to: l.a1, color: A_COLOR, label: 'a_1', width: 1.6, opacity: 0.85, quantity: 'a' },
    { id: 'a2', to: l.a2, color: A_COLOR, label: 'a_2', width: 1.6, opacity: 0.85, quantity: 'a' }
  )

  // maniglia: origine della forma, agganciata alla griglia dei mezzi vettori (atomi e centri vuoti)
  const snapPoints = useMemo(() => snapGrid(target, big), [target, big])
  const handles: Handle2D[] = [
    {
      id: 'origin',
      p: analysis.origin,
      color: A_COLOR,
      ariaLabel: 'Origine della forma',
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


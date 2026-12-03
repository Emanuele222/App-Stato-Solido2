/**
 * Vista 1 «Reticolo e base»: punti reticolari a crocetta, a₁ e a₂ trascinabili, cella
 * primitiva (e convenzionale tratteggiata nel rettangolare centrato), atomi della base
 * copiati su ogni punto, vettore R al passaggio del mouse; strumenti Traslazione e
 * Rotazione 360°/n.
 */
import { useMemo, type JSX } from 'react'
import { add2, fromFractional2D, latticePoints2D, norm2, reduceLattice2D, rotate2, scale2, toFractional2D, type Lattice2D, type Lattice2DClassification, type Vec2 } from '../../physics'
import { QUANTITIES, TOKENS, type QuantityId, type SpeciesId } from '../../ui/theme'
import {
  LatticeView2D,
  type Handle2D,
  type Hit2D,
  type Label2D,
  type LatticePoint2D,
  type Polygon2D,
  type Vector2D
} from '../../viz/LatticeView2D'
import { BASIS_SNAP_FRACS, type BasisCount, type Frac } from './manifest'
import { atomsInRect, minAtomDistance, parseAtomId, pentagonGap, type Rect, type TranslationResult } from './model'
import type { AtomRef, ToolId } from './store'
import { strings as s } from './strings'

const A_COLOR = QUANTITIES.a.color

export interface LatticeBasisViewProps {
  /** Reticolo mostrato (interpolato). */
  readonly lattice: Lattice2D
  /** Reticolo di arrivo: maniglie, finestra, classificazione. */
  readonly target: Lattice2D
  readonly classification: Lattice2DClassification
  readonly basisCount: BasisCount
  /** Coordinate frazionarie degli atomi disegnati (interpolate). */
  readonly drawFracs: readonly Frac[]
  /** Coordinate frazionarie di arrivo degli atomi della base (maniglie). */
  readonly targetFracs: readonly Frac[]
  readonly species: readonly SpeciesId[]
  readonly atomAlpha: number
  readonly tool: ToolId
  readonly rotationOrder: number
  /** Avanzamento 0–1 della rotazione. */
  readonly rotationProgress: number
  readonly rotationCoincides: boolean
  readonly translation: TranslationResult | null
  readonly translationProgress: number
  readonly source: AtomRef
  readonly targetAtom: AtomRef
  readonly hovered: { readonly n1: number; readonly n2: number } | null
  readonly highlight: QuantityId | null
  readonly onDragVector: (id: 'a1' | 'a2', p: Vec2) => void
  readonly onDragAtom: (j: 0 | 1, p: Vec2) => void
  readonly onPickAtom: (ref: AtomRef) => void
  readonly onHoverCell: (cell: { n1: number; n2: number } | null) => void
}

export function LatticeBasisView(props: LatticeBasisViewProps): JSX.Element {
  const { lattice: l, target, classification, basisCount, drawFracs, tool } = props

  // finestra fissa in Å (così |a₁| cambia davvero la spaziatura), centrata vicino alla cella
  const view = useMemo(() => {
    const la = norm2(target.a1)
    const lb = norm2(target.a2)
    const half = Math.max(6.5, 1.6 * Math.max(la, lb))
    const c = scale2(add2(target.a1, target.a2), 0.25)
    const win: Rect = { xMin: c[0] - half, xMax: c[0] + half, yMin: c[1] - half, yMax: c[1] + half }
    // i punti coprono anche canvas molto larghi o alti
    const big: Rect = { xMin: c[0] - 3.2 * half, xMax: c[0] + 3.2 * half, yMin: c[1] - 3.2 * half, yMax: c[1] + 3.2 * half }
    return { win, big }
  }, [target])

  const reducedLen = useMemo(() => {
    const r = reduceLattice2D(target)
    return Math.min(norm2(r.a1), norm2(r.a2))
  }, [target])

  const atomRadius = useMemo(() => {
    let r = 0.13 * reducedLen
    if (basisCount === 2) {
      const d = minAtomDistance(target, props.targetFracs)
      if (d < 2.6 * r) r = Math.max(0.07 * reducedLen, d / 2.6)
    }
    return r
  }, [target, reducedLen, basisCount, props.targetFracs])

  const geometry = useMemo(() => {
    const pts = latticePoints2D(l, { kind: 'rect', ...view.big })
    const arm = basisCount === 0 ? 0.13 * reducedLen : Math.max(1.6 * atomRadius, 0.14 * reducedLen)
    const crosses: Polygon2D[] = []
    for (const q of pts) {
      crosses.push(
        { id: `cx${q.n1}:${q.n2}`, vertices: [add2(q.r, [-arm, 0]), add2(q.r, [arm, 0])], stroke: TOKENS.textSoft, strokeWidth: 1.4, pickable: false },
        { id: `cy${q.n1}:${q.n2}`, vertices: [add2(q.r, [0, -arm]), add2(q.r, [0, arm])], stroke: TOKENS.textSoft, strokeWidth: 1.4, pickable: false }
      )
    }
    // senza base gli atomi spariscono in dissolvenza, poi restano solo punti invisibili (passaggio del mouse, clic)
    const virtual = basisCount === 0 && props.atomAlpha < 0.02
    const fr: Frac[] = virtual ? [[0, 0]] : [...drawFracs]
    const sp: SpeciesId[] = virtual ? ['same'] : [...props.species]
    const atoms = atomsInRect(l, fr, sp, view.big)
    return { crosses, atoms, virtual }
  }, [l, view.big, basisCount, drawFracs, props.species, props.atomAlpha, reducedLen, atomRadius])

  const tr = props.translation
  const isSel = (id: string, ref: AtomRef): boolean => id === `A:${ref.n1}:${ref.n2}:${ref.j}`

  const points: LatticePoint2D[] = geometry.atoms.map((at) => {
    const ringed = tool === 'translate' && (isSel(at.id, props.source) || isSel(at.id, props.targetAtom))
    if (geometry.virtual) {
      // punti invisibili sopra le crocette: servono al passaggio del mouse e al clic
      return { id: at.id, p: at.p, radius: ringed ? 5 : 7, color: TOKENS.text, opacity: ringed ? 1 : 0, hollow: ringed, highlighted: ringed }
    }
    return {
      id: at.id,
      p: at.p,
      species: at.species,
      radiusUnits: atomRadius,
      opacity: props.atomAlpha * (tool === 'rotate' ? 0.35 : 1),
      highlighted: ringed
    }
  })

  // cella primitiva e, se serve, convenzionale
  const polygons: Polygon2D[] = [...geometry.crosses]
  polygons.push({
    id: 'cell',
    vertices: [[0, 0], l.a1, add2(l.a1, l.a2), l.a2],
    fill: A_COLOR,
    fillAlpha: 0.1,
    stroke: A_COLOR,
    strokeWidth: 1.2,
    quantity: 'a',
    pickable: false
  })
  if (classification.pointsPerConventionalCell === 2) {
    // la convenzionale è data sulla base ridotta del reticolo di arrivo: la si porta su quello mostrato
    const c1 = followVector(classification.conventional.a1, target, l)
    const c2 = followVector(classification.conventional.a2, target, l)
    polygons.push({
      id: 'conv',
      vertices: [[0, 0], c1, add2(c1, c2), c2],
      stroke: TOKENS.textSoft,
      strokeWidth: 1.3,
      dashed: true,
      pickable: false
    })
  }

  const vectors: Vector2D[] = [
    { id: 'a1', to: l.a1, color: A_COLOR, label: 'a_1', quantity: 'a' },
    { id: 'a2', to: l.a2, color: A_COLOR, label: 'a_2', quantity: 'a' }
  ]
  const labels: Label2D[] = []

  // vettore R del punto sotto il cursore
  if (props.hovered && tool === 'none' && (props.hovered.n1 !== 0 || props.hovered.n2 !== 0)) {
    const { n1, n2 } = props.hovered
    const p1 = scale2(l.a1, n1)
    const R = add2(p1, scale2(l.a2, n2))
    if (n1 !== 0 && n2 !== 0) {
      vectors.push(
        { id: 'R1', to: p1, color: A_COLOR, width: 1.2, dashed: true, opacity: 0.7, quantity: 'a' },
        { id: 'R2', from: p1, to: R, color: A_COLOR, width: 1.2, dashed: true, opacity: 0.7, quantity: 'a' }
      )
    }
    vectors.push({ id: 'R', to: R, color: A_COLOR, label: 'R', width: 2.6, quantity: 'a' })
  }

  // strumento Traslazione: intorno d'origine, intorno di arrivo, copia che scorre
  if (tool === 'translate' && tr) {
    const u = props.translationProgress
    const anchor = add2(tr.source.center, scale2(tr.t, u))
    tr.source.vectors.forEach((v, i) =>
      vectors.push({ id: `ss${i}`, from: tr.source.center, to: add2(tr.source.center, v), color: TOKENS.text, width: 1.8 })
    )
    tr.target.vectors.forEach((v, i) =>
      vectors.push({ id: `st${i}`, from: tr.target.center, to: add2(tr.target.center, v), color: TOKENS.muted, width: 1.6 })
    )
    if (norm2(tr.t) > 1e-9) {
      vectors.push({ id: 'T', from: tr.source.center, to: tr.target.center, color: TOKENS.dim, width: 1.2, dashed: true, label: 'T' })
      tr.source.vectors.forEach((v, i) =>
        vectors.push({ id: `sc${i}`, from: anchor, to: add2(anchor, v), color: TOKENS.text, width: 1.8, dashed: true })
      )
    }
  }

  // strumento Rotazione: copia ruotata dei punti reticolari (cerchietti)
  if (tool === 'rotate') {
    const angle = ((2 * Math.PI) / props.rotationOrder) * props.rotationProgress
    for (const q of latticePoints2D(l, { kind: 'rect', ...view.win })) {
      points.push({ p: rotate2(q.r, angle), radius: 5, color: TOKENS.text, hollow: true, opacity: 0.95 })
    }
    vectors.push(
      { id: 'ra1', to: rotate2(l.a1, angle), color: TOKENS.muted, width: 1.4, dashed: true },
      { id: 'ra2', to: rotate2(l.a2, angle), color: TOKENS.muted, width: 1.4, dashed: true }
    )
    if (props.rotationOrder === 5) {
      const pg = pentagonGap(0.95 * reducedLen)
      pg.pentagons.forEach((v, i) => polygons.push({ id: `pent${i}`, vertices: v, stroke: TOKENS.muted, strokeWidth: 1.4, pickable: false }))
      // righe e contorno in due poligoni: con hatch e stroke insieme LatticeView2D ripassa le righe fuori dal ritaglio
      polygons.push({ id: 'gapHatch', vertices: pg.gap, hatch: true, pickable: false })
      polygons.push({ id: 'gap', vertices: pg.gap, stroke: TOKENS.text, strokeWidth: 1.4, pickable: false })
      labels.push({ id: 'gapLabel', at: pg.gapMid, text: s.scene.gap, color: TOKENS.text, dy: 16, italic: false })
    }
  }

  // maniglie: punte di a₁ e a₂ (aggancio a 90°, 120° e |a₁| = |a₂|) e atomi della base
  const handles: Handle2D[] = [
    {
      id: 'a1',
      p: target.a1,
      color: A_COLOR,
      ariaLabel: 'Estremo di a₁',
      step: 0.05,
      snap: { reference: target.a2, angles: [90, 120], equalLength: true },
      quantity: 'a'
    },
    {
      id: 'a2',
      p: target.a2,
      color: A_COLOR,
      ariaLabel: 'Estremo di a₂',
      step: 0.05,
      snap: { reference: target.a1, angles: [90, 120], equalLength: true },
      quantity: 'a'
    }
  ]
  if (basisCount >= 1 && tool !== 'rotate') {
    const snapPoints = BASIS_SNAP_FRACS.map((f) => fromFractional2D(target, f))
    props.targetFracs.slice(0, basisCount).forEach((f, j) => {
      handles.push({
        id: `b${j}`,
        p: fromFractional2D(target, f),
        color: TOKENS.text,
        ariaLabel: j === 0 ? 'Primo atomo della base' : 'Secondo atomo della base',
        step: 0.05,
        snap: { points: snapPoints, tolerancePx: 10 }
      })
    })
  }

  const onHover = (hit: Hit2D | null): void => {
    const ref = hit?.kind === 'point' ? parseAtomId(hit.id) : null
    props.onHoverCell(ref ? { n1: ref.n1, n2: ref.n2 } : null)
  }

  return (
    <LatticeView2D
      ariaLabel={s.views.latticeAria}
      window={view.win}
      polygons={polygons}
      points={points}
      vectors={vectors}
      labels={labels}
      handles={handles}
      highlight={props.highlight}
      onHandleDrag={(id, p) => {
        if (id === 'a1' || id === 'a2') props.onDragVector(id, p)
        else if (id === 'b0') props.onDragAtom(0, p)
        else if (id === 'b1') props.onDragAtom(1, p)
      }}
      onHover={onHover}
      onPick={
        tool === 'translate'
          ? (hit) => {
              const ref = hit?.kind === 'point' ? parseAtomId(hit.id) : null
              if (ref) props.onPickAtom(ref)
            }
          : undefined
      }
      minHeight={240}
    />
  )
}

/** Stesso vettore reticolare (stesse coordinate frazionarie) nel reticolo mostrato. */
function followVector(v: Vec2, from: Lattice2D, to: Lattice2D): Vec2 {
  return fromFractional2D(to, toFractional2D(from, v))
}

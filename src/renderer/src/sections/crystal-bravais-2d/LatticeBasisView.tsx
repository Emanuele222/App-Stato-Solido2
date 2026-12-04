/**
 * Vista 1 «Reticolo e base»: punti reticolari a crocetta, a₁ e a₂ trascinabili, cella
 * primitiva (e convenzionale tratteggiata nel rettangolare centrato), atomi della base
 * copiati su ogni punto, legami primi vicini con base di 2 atomi, vettore R al passaggio
 * del mouse o sull'esempio, arco di φ; strumenti Traslazione e Rotazione 360°/n.
 */
import { useMemo, type JSX } from 'react'
import {
  add2,
  cross2,
  dot2,
  fromFractional2D,
  latticePoints2D,
  norm2,
  reduceLattice2D,
  rotate2,
  scale2,
  sub2,
  toFractional2D,
  type Lattice2D,
  type Lattice2DClassification,
  type Vec2
} from '../../physics'
import { QUANTITIES, TOKENS, type QuantityId, type SpeciesId } from '../../ui/theme'
import { withAlpha } from '../../viz/canvas'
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
import {
  atomPosition,
  atomsInRect,
  conventionalCellPolygon,
  estimateWindowScales,
  minAtomDistance,
  nearestNeighborBonds,
  parseAtomId,
  pentagonGap,
  placeLabels2D,
  pointLabelCandidates,
  vectorMidpointCandidates,
  type HoverTarget,
  type LabelCircleObstacle,
  type LabelPlaceInput,
  type LabelSegmentObstacle,
  type Rect,
  type TranslationResult
} from './model'
import type { AtomRef, ToolId } from './store'
import { strings as s } from './strings'

const A_COLOR = QUANTITIES.a.color

export interface LatticeBasisViewProps {
  /** Reticolo mostrato (interpolato). */
  readonly lattice: Lattice2D
  /** Reticolo di arrivo: maniglie, finestra, classificazione. */
  readonly target: Lattice2D
  readonly classification: Lattice2DClassification
  readonly effectiveClassification: Lattice2DClassification | null
  readonly structureDenser: boolean
  readonly basisCount: BasisCount
  /** Coordinate frazionarie degli atomi disegnati (interpolate). */
  readonly drawFracs: readonly Frac[]
  /** Coordinate frazionarie di arrivo degli atomi della base (maniglie). */
  readonly targetFracs: readonly Frac[]
  readonly species: readonly SpeciesId[]
  readonly speciesLabels: readonly [string, string]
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
  readonly hoverTarget: HoverTarget
  readonly onDragVector: (id: 'a1' | 'a2', p: Vec2) => void
  readonly onDragAtom: (j: 0 | 1, p: Vec2) => void
  readonly onPickAtom: (ref: AtomRef) => void
  readonly onHoverCell: (cell: { n1: number; n2: number } | null) => void
}

export function LatticeBasisView(props: LatticeBasisViewProps): JSX.Element {
  const { lattice: l, target, classification, basisCount, drawFracs, tool, hoverTarget: ht } = props
  const isPentagonMode = tool === 'rotate' && props.rotationOrder === 5

  // finestra fissa in Å (così |a₁| cambia davvero la spaziatura), centrata vicino alla cella
  const view = useMemo(() => {
    const la = norm2(target.a1)
    const lb = norm2(target.a2)
    const half = Math.max(6.5, 1.6 * Math.max(la, lb))
    const c = scale2(add2(target.a1, target.a2), 0.25)
    const win: Rect = { xMin: c[0] - half, xMax: c[0] + half, yMin: c[1] - half, yMax: c[1] + half }
    // i punti coprono anche canvas molto larghi o alti
    const big: Rect = { xMin: c[0] - 3.2 * half, xMax: c[0] + 3.2 * half, yMin: c[1] - 3.2 * half, yMax: c[1] + 3.2 * half }
    const bond: Rect = { xMin: c[0] - 2.4 * half, xMax: c[0] + 2.4 * half, yMin: c[1] - 2.4 * half, yMax: c[1] + 2.4 * half }
    return { win, big, bond, c, half }
  }, [target])

  const reducedLen = useMemo(() => {
    const r = reduceLattice2D(target)
    return Math.min(norm2(r.a1), norm2(r.a2))
  }, [target])

  const atomRadius = useMemo(() => {
    let r = Math.min(0.28, Math.max(0.15, 0.08 * reducedLen))
    if (basisCount === 2) {
      const d = minAtomDistance(target, props.targetFracs)
      if (d < 2.6 * r) r = Math.max(0.05 * reducedLen, d / 2.6)
    }
    return r
  }, [target, reducedLen, basisCount, props.targetFracs])

  const geometry = useMemo(() => {
    const pts = latticePoints2D(l, { kind: 'rect', ...view.big })
    const arm = basisCount === 0 ? 0.13 * reducedLen : Math.max(1.6 * atomRadius, 0.14 * reducedLen)
    const crossStroke = isPentagonMode ? TOKENS.dim : TOKENS.textSoft
    const crossOpacity = isPentagonMode ? 0.28 : 1
    const crosses: Polygon2D[] = []
    for (const q of pts) {
      crosses.push(
        { id: `cx${q.n1}:${q.n2}`, vertices: [add2(q.r, [-arm, 0]), add2(q.r, [arm, 0])], stroke: crossStroke, strokeWidth: 1.4, opacity: crossOpacity, pickable: false },
        { id: `cy${q.n1}:${q.n2}`, vertices: [add2(q.r, [0, -arm]), add2(q.r, [0, arm])], stroke: crossStroke, strokeWidth: 1.4, opacity: crossOpacity, pickable: false }
      )
    }
    // atomi invisibili sui punti quando atomAlpha ≈ 0 (base = 0 oppure strumento Rotazione con base)
    const virtual = props.atomAlpha < 0.02
    const fr: Frac[] = virtual ? [[0, 0]] : [...drawFracs]
    const sp: SpeciesId[] = virtual ? ['same'] : [...props.species]
    const atoms = atomsInRect(l, fr, sp, view.big)
    const bonds = basisCount === 2 && !virtual && !isPentagonMode && tool !== 'rotate' ? nearestNeighborBonds(l, drawFracs, view.bond) : []
    return { pts, crosses, atoms, bonds, virtual }
  }, [l, view.big, view.bond, basisCount, drawFracs, props.species, props.atomAlpha, reducedLen, atomRadius, isPentagonMode, tool])

  const tr = props.translation
  const isSel = (id: string, ref: AtomRef): boolean => id === `A:${ref.n1}:${ref.n2}:${ref.j}`

  const qFor = (kind: 'a1' | 'a2' | 'omega' | 'R'): QuantityId | undefined => {
    if (isPentagonMode) return undefined
    if (ht === null) return 'a'
    return ht === kind ? 'a' : undefined
  }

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
      opacity: props.atomAlpha,
      highlighted: ringed
    }
  })

  // legami sottili primi vicini (base 2 atomi) sotto crocette e celle
  const polygons: Polygon2D[] = []
  geometry.bonds.forEach(([pa, pb], idx) => {
    polygons.push({
      id: `nn${idx}`,
      vertices: [pa, pb],
      stroke: TOKENS.dim,
      strokeWidth: tool === 'translate' ? 0.95 : 1.15,
      opacity: (tool === 'translate' ? 0.35 : 0.72) * props.atomAlpha,
      pickable: false
    })
  })
  polygons.push(...geometry.crosses)

  // cella primitiva e, se serve, convenzionale (centrata sul rombo primitivo) o cella ridotta della struttura
  polygons.push({
    id: 'cell',
    vertices: [[0, 0], l.a1, add2(l.a1, l.a2), l.a2],
    fill: A_COLOR,
    fillAlpha: isPentagonMode ? 0.03 : ht === 'omega' ? 0.34 : 0.1,
    stroke: A_COLOR,
    strokeWidth: ht === 'omega' ? 2.2 : 1.2,
    opacity: isPentagonMode ? 0.25 : ht === 'a1' || ht === 'a2' || ht === 'R' || ht === 'phi' ? 0.55 : 1,
    quantity: qFor('omega'),
    pickable: false
  })
  if (classification.pointsPerConventionalCell === 2) {
    // la convenzionale è data sulla base ridotta del reticolo di arrivo: la si porta su quello mostrato
    const c1 = followVector(classification.conventional.a1, target, l)
    const c2 = followVector(classification.conventional.a2, target, l)
    polygons.push({
      id: 'conv',
      vertices: conventionalCellPolygon(l, { a1: c1, a2: c2 }, classification.rhombic),
      stroke: isPentagonMode ? TOKENS.dim : TOKENS.textSoft,
      strokeWidth: 1.3,
      dashed: true,
      opacity: isPentagonMode ? 0.25 : 1,
      pickable: false
    })
  }
  if (props.structureDenser && props.effectiveClassification && !geometry.virtual && !isPentagonMode) {
    const e1 = followVector(props.effectiveClassification.reduced.a1, target, l)
    const e2 = followVector(props.effectiveClassification.reduced.a2, target, l)
    const a0 = fromFractional2D(l, drawFracs[0])
    polygons.push({
      id: 'effectiveCell',
      vertices: [a0, add2(a0, e1), add2(a0, add2(e1, e2)), add2(a0, e2)],
      stroke: TOKENS.textSoft,
      strokeWidth: 1.3,
      dashed: true,
      opacity: 0.45 * props.atomAlpha,
      pickable: false
    })
  }

  // arco dell'angolo φ vicino all'origine (sempre visibile; acceso neutro su hoverTarget === 'phi')
  let phiLabelMeta: { readonly midPt: Vec2; readonly dir: Vec2 } | null = null
  const len1 = norm2(l.a1)
  const len2 = norm2(l.a2)
  if (len1 > 1e-6 && len2 > 1e-6) {
    const startAng = Math.atan2(l.a1[1], l.a1[0])
    const dAng = Math.atan2(cross2(l.a1, l.a2), dot2(l.a1, l.a2))
    const arcR = Math.max(0.38, Math.min(0.85, 0.28 * Math.min(len1, len2)))
    const steps = 20
    const arcPts: Vec2[] = []
    for (let i = 0; i <= steps; i++) {
      const ang = startAng + (dAng * i) / steps
      arcPts.push([arcR * Math.cos(ang), arcR * Math.sin(ang)])
    }
    const arcHl = ht === 'phi'
    if (arcHl) {
      polygons.push({
        id: 'phiSector',
        vertices: [[0, 0], ...arcPts],
        fill: TOKENS.text,
        fillAlpha: 0.16,
        pickable: false
      })
    }
    // andata e ritorno lungo i punti dell'arco: Polygon2D chiude sempre con closePath()
    polygons.push({
      id: 'phiArc',
      vertices: [...arcPts, ...arcPts.slice(1, -1).reverse()],
      stroke: arcHl ? TOKENS.text : isPentagonMode ? TOKENS.dim : TOKENS.textSoft,
      strokeWidth: arcHl ? 2.4 : 1.3,
      opacity: isPentagonMode ? 0.25 : arcHl ? 1 : 0.72,
      pickable: false
    })
    const midAng = startAng + dAng * 0.5
    phiLabelMeta = { midPt: [arcR * Math.cos(midAng), arcR * Math.sin(midAng)], dir: [Math.cos(midAng), Math.sin(midAng)] }
  }

  const a1Color = isPentagonMode ? TOKENS.dim : A_COLOR
  const a2Color = isPentagonMode ? TOKENS.dim : A_COLOR
  const a1Alpha = isPentagonMode ? 0.28 : ht === 'a2' || ht === 'R' ? 0.42 : ht === 'phi' ? 0.85 : 1
  const a2Alpha = isPentagonMode ? 0.28 : ht === 'a1' || ht === 'R' ? 0.42 : ht === 'phi' ? 0.85 : 1

  const vectors: Vector2D[] = [
    { id: 'a1', to: l.a1, color: a1Color, width: ht === 'a1' ? 2.6 : 2, opacity: a1Alpha, quantity: qFor('a1') },
    { id: 'a2', to: l.a2, color: a2Color, width: ht === 'a2' ? 2.6 : 2, opacity: a2Alpha, quantity: qFor('a2') }
  ]

  // vettore R del punto sotto il cursore o esempio 2a₁ + a₂ su hoverTarget === 'R'
  let rInfo: { readonly n1: number; readonly n2: number; readonly vec: Vec2; readonly text: string } | null = null
  if (props.hovered && tool === 'none' && (props.hovered.n1 !== 0 || props.hovered.n2 !== 0)) {
    const { n1, n2 } = props.hovered
    const p1 = scale2(l.a1, n1)
    const R = add2(p1, scale2(l.a2, n2))
    if (n1 !== 0 && n2 !== 0) {
      vectors.push(
        { id: 'R1', to: p1, color: A_COLOR, width: 1.2, dashed: true, opacity: 0.7, quantity: qFor('R') },
        { id: 'R2', from: p1, to: R, color: A_COLOR, width: 1.2, dashed: true, opacity: 0.7, quantity: qFor('R') }
      )
    }
    vectors.push({ id: 'R', to: R, color: A_COLOR, width: 2.6, quantity: qFor('R') })
    rInfo = { n1, n2, vec: R, text: 'R' }
  } else if (ht === 'R') {
    const p1 = scale2(l.a1, 2)
    const R = add2(p1, l.a2)
    vectors.push(
      { id: 'R1', to: p1, color: A_COLOR, width: 1.3, dashed: true, opacity: 0.75, quantity: 'a' },
      { id: 'R2', from: p1, to: R, color: A_COLOR, width: 1.3, dashed: true, opacity: 0.75, quantity: 'a' },
      { id: 'R', to: R, color: A_COLOR, width: 2.8, quantity: 'a' }
    )
    rInfo = { n1: 2, n2: 1, vec: R, text: '2a_1 + a_2' }
  }

  const baseScales = estimateWindowScales(view.win, 0)
  const scales = [baseScales[0] * 0.88, baseScales[0], baseScales[1]]

  // strumento Traslazione: intorno d'origine, intorno di arrivo più tenue, copia a puntini distinta da conv [5, 4]
  const scSegments: LabelSegmentObstacle[] = []
  let hasTranslationArrow = false
  if (tool === 'translate' && tr) {
    const u = props.translationProgress
    const anchor = add2(tr.source.center, scale2(tr.t, u))
    tr.source.vectors.forEach((v, i) =>
      vectors.push({ id: `ss${i}`, from: tr.source.center, to: add2(tr.source.center, v), color: TOKENS.text, width: 1.8 })
    )
    tr.target.vectors.forEach((v, i) =>
      vectors.push({ id: `st${i}`, from: tr.target.center, to: add2(tr.target.center, v), color: TOKENS.muted, width: 1.2, opacity: 0.42 })
    )
    if (norm2(tr.t) > 1e-9) {
      hasTranslationArrow = true
      vectors.push({ id: 'T', from: tr.source.center, to: tr.target.center, color: TOKENS.textSoft, width: 1.5, opacity: 0.85 })
      const dotScale = Math.max(12, baseScales[0] * 0.76 + baseScales[1] * 0.24)
      const dotSpacing = 6.4 / dotScale
      tr.source.vectors.forEach((v, i) => {
        const len = norm2(v)
        if (len < 1e-6) return
        const dir = scale2(v, 1 / len)
        const tip = add2(anchor, v)
        const headPhys = Math.min(0.45 * len, 11 / Math.max(12, baseScales[0]))
        const startPos = Math.min(len * 0.25, atomRadius * 1.15)
        const endPos = len - headPhys * 0.75
        for (let sPos = startPos; sPos < endPos - 1e-4; sPos += dotSpacing) {
          points.push({ p: add2(anchor, scale2(dir, sPos)), radius: 2.1, color: TOKENS.text })
        }
        vectors.push({
          id: `sc${i}`,
          from: add2(anchor, scale2(dir, Math.max(0, len - headPhys))),
          to: tip,
          color: TOKENS.text,
          width: 2.8
        })
        scSegments.push({ from: anchor, to: tip, padPx: 4 })
      })
    }
  }

  // strumento Rotazione: cerchietti e vettori ruotati (nascosti a n = 5, dove restano solo i pentagoni)
  const rotatedDots: Vec2[] = []
  let pentagonData: { pentagons: Vec2[][]; gap: Vec2[]; gapMid: Vec2 } | null = null
  if (tool === 'rotate') {
    if (isPentagonMode) {
      const pg = pentagonGap(0.95 * reducedLen)
      pentagonData = pg
      pg.pentagons.forEach((v, i) => polygons.push({ id: `pent${i}`, vertices: v, stroke: TOKENS.text, strokeWidth: 2.2, pickable: false }))
      // righe e contorno in due poligoni: con hatch e stroke insieme LatticeView2D ripassa le righe fuori dal ritaglio
      polygons.push({ id: 'gapHatch', vertices: pg.gap, hatch: true, pickable: false })
      polygons.push({ id: 'gap', vertices: pg.gap, stroke: TOKENS.text, strokeWidth: 1.8, pickable: false })
    } else {
      const angle = ((2 * Math.PI) / props.rotationOrder) * props.rotationProgress
      for (const q of latticePoints2D(l, { kind: 'rect', ...view.win })) {
        const rp = rotate2(q.r, angle)
        rotatedDots.push(rp)
        points.push({ p: rp, radius: 5, color: TOKENS.text, hollow: true, opacity: 0.95 })
      }
      vectors.push(
        { id: 'ra1', to: rotate2(l.a1, angle), color: TOKENS.muted, width: 1.4, dashed: true },
        { id: 'ra2', to: rotate2(l.a2, angle), color: TOKENS.muted, width: 1.4, dashed: true }
      )
    }
  }

  // maniglie: punte di a₁ e a₂ (aggancio a 90°, 120° e |a₁| = |a₂|) e atomi della base (nascosti in Traslazione e Rotazione)
  const handles: Handle2D[] = [
    {
      id: 'a1',
      p: target.a1,
      color: isPentagonMode ? TOKENS.dim : A_COLOR,
      ariaLabel: 'Estremo di a₁',
      step: 0.05,
      snap: { reference: target.a2, angles: [90, 120], equalLength: true },
      quantity: qFor('a1')
    },
    {
      id: 'a2',
      p: target.a2,
      color: isPentagonMode ? TOKENS.dim : A_COLOR,
      ariaLabel: 'Estremo di a₂',
      step: 0.05,
      snap: { reference: target.a1, angles: [90, 120], equalLength: true },
      quantity: qFor('a2')
    }
  ]
  if (basisCount >= 1 && tool === 'none') {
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

  // etichette esplicite posizionate senza sovrapposizioni con atomi, crocette, maniglie e vettori
  const labels: Label2D[] = (() => {
    const obsMargin = view.half * 1.6
    const nearWin = (p: Vec2): boolean =>
      p[0] >= view.c[0] - obsMargin &&
      p[0] <= view.c[0] + obsMargin &&
      p[1] >= view.c[1] - obsMargin &&
      p[1] <= view.c[1] + obsMargin

    const circles: LabelCircleObstacle[] = []
    if (!geometry.virtual) {
      for (const at of geometry.atoms) {
        if (!nearWin(at.p)) continue
        const ringed = tool === 'translate' && (isSel(at.id, props.source) || isSel(at.id, props.targetAtom))
        circles.push({ p: at.p, radiusPx: ringed ? 9 : 4, radiusUnits: atomRadius })
      }
    }
    for (const q of geometry.pts) {
      if (nearWin(q.r)) circles.push({ p: q.r, radiusPx: 6 })
    }
    for (const rp of rotatedDots) {
      circles.push({ p: rp, radiusPx: 6 })
    }
    for (const hd of handles) {
      circles.push({ p: hd.p, radiusPx: 14 })
    }

    const segments: LabelSegmentObstacle[] = [
      { from: [0, 0], to: l.a1, padPx: 4 },
      { from: [0, 0], to: l.a2, padPx: 4 },
      { from: l.a1, to: add2(l.a1, l.a2), padPx: 2 },
      { from: l.a2, to: add2(l.a1, l.a2), padPx: 2 }
    ]
    if (rInfo) {
      segments.push({ from: [0, 0], to: rInfo.vec, padPx: 4 })
      if (rInfo.n1 !== 0 && rInfo.n2 !== 0) {
        const p1 = scale2(l.a1, rInfo.n1)
        segments.push({ from: [0, 0], to: p1, padPx: 2 }, { from: p1, to: rInfo.vec, padPx: 2 })
      }
    }
    if (tool === 'translate' && tr) {
      tr.source.vectors.forEach((v) => segments.push({ from: tr.source.center, to: add2(tr.source.center, v), padPx: 3 }))
      tr.target.vectors.forEach((v) => segments.push({ from: tr.target.center, to: add2(tr.target.center, v), padPx: 2 }))
      segments.push(...scSegments)
      if (hasTranslationArrow) segments.push({ from: tr.source.center, to: tr.target.center, padPx: 4 })
    }
    if (pentagonData) {
      for (const pv of pentagonData.pentagons) {
        for (let i = 0; i < pv.length; i++) {
          segments.push({ from: pv[i], to: pv[(i + 1) % pv.length], padPx: 3 })
        }
      }
      for (let i = 0; i < pentagonData.gap.length; i++) {
        segments.push({ from: pentagonData.gap[i], to: pentagonData.gap[(i + 1) % pentagonData.gap.length], padPx: 3 })
      }
    }

    const cellCenter = scale2(add2(l.a1, l.a2), 0.5)
    const items: LabelPlaceInput[] = []

    if (pentagonData) {
      items.push({
        id: 'gapLabel',
        text: s.scene.gap,
        size: 13,
        color: TOKENS.text,
        italic: false,
        candidates: [
          { at: pentagonData.gapMid, offsetX: 0, offsetY: 14, penalty: 0 },
          ...pointLabelCandidates(pentagonData.gapMid, [0, -1], [16, 22, 28])
        ]
      })
    }

    items.push(
      {
        id: 'a1',
        text: 'a_1',
        size: 14,
        color: isPentagonMode ? TOKENS.dim : withAlpha(A_COLOR, a1Alpha),
        bold: true,
        quantity: qFor('a1'),
        candidates: vectorMidpointCandidates([0, 0], l.a1, sub2(scale2(l.a1, 0.5), cellCenter))
      },
      {
        id: 'a2',
        text: 'a_2',
        size: 14,
        color: isPentagonMode ? TOKENS.dim : withAlpha(A_COLOR, a2Alpha),
        bold: true,
        quantity: qFor('a2'),
        candidates: vectorMidpointCandidates([0, 0], l.a2, sub2(scale2(l.a2, 0.5), cellCenter))
      }
    )

    if (rInfo) {
      const rOpp = sub2(scale2(l.a2, rInfo.n2), scale2(l.a1, rInfo.n1))
      const rOut = rInfo.n1 !== 0 && rInfo.n2 !== 0 && norm2(rOpp) > 1e-6 ? rOpp : ([-rInfo.vec[1], rInfo.vec[0]] as const)
      items.push({
        id: 'R',
        text: rInfo.text,
        size: 14,
        color: A_COLOR,
        bold: true,
        quantity: qFor('R'),
        candidates: vectorMidpointCandidates([0, 0], rInfo.vec, rOut, [16, 22, 29, 36])
      })
    }

    if (tool === 'translate' && tr && hasTranslationArrow) {
      const tMid = scale2(add2(tr.source.center, tr.target.center), 0.5)
      const perp1: Vec2 = [-tr.t[1], tr.t[0]]
      const perp2: Vec2 = [tr.t[1], -tr.t[0]]
      const fromCell = sub2(tMid, cellCenter)
      const tOut = dot2(perp1, fromCell) >= dot2(perp2, fromCell) ? perp1 : perp2
      items.push({
        id: 'T',
        text: 'T',
        size: 13.5,
        color: TOKENS.text,
        bold: true,
        candidates: vectorMidpointCandidates(tr.source.center, tr.target.center, tOut, [15, 21, 28, 35])
      })
    }

    if (ht === 'phi' && phiLabelMeta) {
      items.push({
        id: 'phi',
        text: 'φ',
        size: 13,
        color: TOKENS.text,
        italic: true,
        candidates: pointLabelCandidates(phiLabelMeta.midPt, phiLabelMeta.dir, [13, 18, 24, 30])
      })
    }

    if (tool === 'translate' && basisCount === 2 && !geometry.virtual) {
      const p0 = atomPosition(l, drawFracs, 0, 0, 0)
      const p1 = atomPosition(l, drawFracs, 0, 0, 1)
      const diff = sub2(p1, p0)
      const dir0: Vec2 = norm2(diff) > 1e-6 ? scale2(diff, -1) : [-1, -1]
      const dir1: Vec2 = norm2(diff) > 1e-6 ? diff : [1, 1]
      items.push(
        {
          id: 'sp0',
          text: props.speciesLabels[0],
          size: 13,
          color: TOKENS.text,
          italic: false,
          candidates: pointLabelCandidates(p0, dir0, [16, 22, 28, 34])
        },
        {
          id: 'sp1',
          text: props.speciesLabels[1],
          size: 13,
          color: TOKENS.text,
          italic: false,
          candidates: pointLabelCandidates(p1, dir1, [16, 22, 28, 34])
        }
      )
    }

    return placeLabels2D(items, { scales, circles, segments, window: view.win })
  })()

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

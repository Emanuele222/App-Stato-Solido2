/**
 * Vista 1 — «Costruzione di Ewald» (`LatticeView2D` nello spazio reciproco 2D):
 * - Monocromatico: reticolo reciproco ruotabile, k terminante in O, cerchio di Ewald
 *   centrato in −k (raggio 2π/λ), cerchio limite |G| ≤ 4π/λ, riflessi accesi con k′, G,
 *   asse di O–G e triangolo isoscele con 2θ.
 * - Laue policromatico: fascia tra λₘᵢₙ e λₘₐₓ con tutti i G attivi e dettaglio sul
 *   riflesso selezionato.
 * - Polveri: anelli |G| centrati in O intersecati col cerchio di Ewald in due fasci
 *   simmetrici a ±2θ (sezione del cono 3D).
 */
import { useCallback, useMemo, type JSX } from 'react'
import { add2, norm2, scale2, sub2, type Vec2 } from '../../physics'
import { DERIVED_TONES, QUANTITIES, TOKENS, type QuantityId } from '../../ui/theme'
import {
  LatticeView2D,
  type Circle2D,
  type Hit2D,
  type Label2D,
  type LatticePoint2D,
  type Polygon2D,
  type Vector2D
} from '../../viz/LatticeView2D'
import {
  buildLaueBandPolygon,
  buildTwoThetaArc,
  layoutEwaldLabels2D,
  type EwaldLabelColors,
  type EwaldModel
} from './model'
import { strings as s } from './strings'

const RECIP = DERIVED_TONES.reciprocal.color
const K_COLOR = QUANTITIES.k.color
const K_PRIME = DERIVED_TONES.kPrime.color
const LAM_COLOR = QUANTITIES.lambda.color
const BRAGG_COLOR = QUANTITIES.braggAngle.color

const LABEL_COLORS: EwaldLabelColors = {
  origin: TOKENS.text,
  k: K_COLOR,
  kPrime: K_PRIME,
  reciprocal: RECIP,
  braggAngle: BRAGG_COLOR,
  lambda: LAM_COLOR
}

export interface EwaldViewProps {
  readonly model: EwaldModel
  readonly selectedId: string | null
  readonly highlight: QuantityId | null
  readonly onPickPoint: (hk: Vec2) => void
  readonly onSelectReflection: (id: string | null) => void
}

export function EwaldView(props: EwaldViewProps): JSX.Element {
  const { model, selectedId, highlight, onPickPoint, onSelectReflection } = props
  const { mode } = model

  const polygons = useMemo<Polygon2D[]>(() => {
    const out: Polygon2D[] = []

    if (mode === 'laue') {
      const bandVerts = buildLaueBandPolygon(
        model.laueOuterCenter,
        model.laueOuterRadius,
        model.laueInnerCenter,
        model.laueInnerRadius,
        model.incidentAngleRad
      )
      out.push({
        id: 'laue-band',
        vertices: bandVerts,
        fill: LAM_COLOR,
        fillAlpha: 0.13,
        quantity: 'lambda',
        pickable: false
      })
    }

    // Geometria del triangolo attivo (asse di OG e spicchio 2θ)
    let arcCenter: Vec2 | null = null
    let arcK: Vec2 | null = null
    let arcKp: Vec2 | null = null
    let bisectorTip: Vec2 | null = null

    if (mode === 'mono' && model.monoReflections.length > 0) {
      const r = model.monoReflections.find((x) => x.id === selectedId) ?? model.monoReflections[0]
      arcCenter = model.center
      arcK = model.k
      arcKp = r.kPrime
      bisectorTip = r.g
    } else if (mode === 'laue' && model.laueReflections.length > 0) {
      const r = model.laueReflections.find((x) => x.id === selectedId) ?? model.laueReflections[0]
      arcCenter = scale2(r.k, -1)
      arcK = r.k
      arcKp = r.kPrime
      bisectorTip = r.g
    } else if (mode === 'powder' && model.powderRings.length > 0) {
      const r = model.powderRings.find((x) => x.id === selectedId) ?? model.powderRings[0]
      arcCenter = model.center
      arcK = model.k
      arcKp = r.kPrimePlus
      // Prolungamenti tratteggiati del cono (come nella figura `polveri_ewald`)
      const extPlus = add2(model.center, scale2(r.kPrimePlus, 1.42))
      const extMinus = add2(model.center, scale2(r.kPrimeMinus, 1.42))
      out.push(
        { id: 'cone-ext-plus', vertices: [r.pPlus, extPlus], stroke: K_PRIME, strokeWidth: 1.2, dashed: true, opacity: 0.55, quantity: 'k', pickable: false },
        { id: 'cone-ext-minus', vertices: [r.pMinus, extMinus], stroke: K_PRIME, strokeWidth: 1.2, dashed: true, opacity: 0.55, quantity: 'k', pickable: false }
      )
    }

    if (bisectorTip && arcCenter) {
      const mid = scale2(bisectorTip, 0.5)
      const dir = sub2(mid, arcCenter)
      const len = norm2(dir)
      if (len > 1e-6) {
        const u = scale2(dir, 1 / len)
        const p0 = sub2(arcCenter, scale2(u, len * 0.28))
        const p1 = add2(mid, scale2(u, len * 0.48))
        out.push({
          id: 'og-bisector',
          vertices: [p0, p1],
          stroke: TOKENS.muted,
          strokeWidth: 1.1,
          dashed: true,
          opacity: 0.7,
          pickable: false
        })
      }
    }

    if (arcCenter && arcK && arcKp) {
      const rArc = Math.min(norm2(arcK) * 0.28, Math.max(0.25, norm2(sub2(arcKp, arcK)) * 0.55))
      const built = buildTwoThetaArc(arcCenter, arcK, arcKp, rArc)
      if (built) {
        out.push(
          {
            id: 'two-theta-sector',
            vertices: built.sector,
            fill: BRAGG_COLOR,
            fillAlpha: 0.16,
            quantity: 'braggAngle',
            pickable: false
          },
          {
            id: 'two-theta-arc',
            vertices: built.arc,
            stroke: BRAGG_COLOR,
            strokeWidth: 1.5,
            quantity: 'braggAngle',
            pickable: false
          }
        )
      }
    }

    return out
  }, [mode, model, selectedId])

  const circles = useMemo<Circle2D[]>(() => {
    const out: Circle2D[] = []

    if (mode === 'mono') {
      out.push({
        id: 'limiting-circle',
        center: [0, 0],
        radius: model.reachRadius,
        stroke: TOKENS.dim,
        width: 1.2,
        fill: TOKENS.dim,
        fillAlpha: 0.04,
        dashed: true,
        quantity: 'lambda'
      })
      out.push({
        id: 'ewald-circle',
        center: model.center,
        radius: model.kNorm,
        stroke: LAM_COLOR,
        width: 2,
        fill: LAM_COLOR,
        fillAlpha: 0.05,
        quantity: 'lambda'
      })
    } else if (mode === 'laue') {
      out.push({
        id: 'laue-outer',
        center: model.laueOuterCenter,
        radius: model.laueOuterRadius,
        stroke: LAM_COLOR,
        width: 1.8,
        quantity: 'lambda'
      })
      out.push({
        id: 'laue-inner',
        center: model.laueInnerCenter,
        radius: model.laueInnerRadius,
        stroke: LAM_COLOR,
        width: 1.5,
        dashed: true,
        quantity: 'lambda'
      })
      if (model.laueReflections.length > 0) {
        const sel = model.laueReflections.find((x) => x.id === selectedId) ?? model.laueReflections[0]
        out.push({
          id: 'laue-sel-circle',
          center: scale2(sel.k, -1),
          radius: norm2(sel.k),
          stroke: LAM_COLOR,
          width: 1.3,
          dashed: true,
          quantity: 'lambda'
        })
      }
    } else {
      // Polveri: cerchio limite, anelli |G| centrati in O e cerchio di Ewald
      out.push({
        id: 'limiting-circle',
        center: [0, 0],
        radius: model.reachRadius,
        stroke: TOKENS.dim,
        width: 1.1,
        dashed: true,
        quantity: 'lambda'
      })
      const ringsShown = model.powderRings.slice(0, 24)
      const sel = model.powderRings.find((x) => x.id === selectedId) ?? model.powderRings[0]
      for (const ring of ringsShown) {
        const isSel = sel?.id === ring.id
        out.push({
          id: `powder-${ring.id}`,
          center: [0, 0],
          radius: ring.gNorm,
          stroke: RECIP,
          width: isSel ? 2.0 : 1.0,
          dashed: !isSel,
          quantity: 'a'
        })
      }
      out.push({
        id: 'ewald-circle',
        center: model.center,
        radius: model.kNorm,
        stroke: LAM_COLOR,
        width: 2.1,
        fill: LAM_COLOR,
        fillAlpha: 0.05,
        quantity: 'lambda'
      })
    }

    return out
  }, [mode, model, selectedId])

  const points = useMemo<LatticePoint2D[]>(() => {
    const activeSet = new Set<string>(
      mode === 'mono'
        ? model.monoReflections.map((r) => r.id)
        : mode === 'laue'
          ? model.laueReflections.map((r) => r.id)
          : []
    )
    const reachSq = model.reachRadius * model.reachRadius * (1 + 1e-6)
    const pts: LatticePoint2D[] = model.gridPoints.map((q) => {
      const isOrigin = q.hk[0] === 0 && q.hk[1] === 0
      const isLit = activeSet.has(q.id)
      const inReach = mode === 'powder' ? false : q.p[0] * q.p[0] + q.p[1] * q.p[1] <= reachSq
      if (isOrigin) {
        return { id: q.id, p: q.p, color: TOKENS.text, radius: 4.6, opacity: 1 }
      }
      if (mode === 'powder') {
        return { id: q.id, p: q.p, color: TOKENS.dim, radius: 2.2, opacity: 0.32 }
      }
      return {
        id: q.id,
        p: q.p,
        color: isLit ? RECIP : inReach ? RECIP : TOKENS.dim,
        radius: isLit ? 4.8 : inReach ? 3.1 : 2.3,
        highlighted: isLit,
        opacity: isLit ? 1 : inReach ? 0.85 : 0.45,
        quantity: isLit || inReach ? ('a' as const) : undefined
      }
    })

    // Centro della circonferenza di Ewald (coda di k)
    pts.push({
      id: 'ewald-center',
      p: model.center,
      color: LAM_COLOR,
      radius: 3.4,
      opacity: 0.9,
      quantity: 'lambda'
    })

    if (mode === 'powder' && model.powderRings.length > 0) {
      const sel = model.powderRings.find((x) => x.id === selectedId) ?? model.powderRings[0]
      for (const ring of model.powderRings.slice(0, 24)) {
        const isSel = sel?.id === ring.id
        pts.push(
          {
            id: `${ring.id}-plus`,
            p: ring.pPlus,
            color: K_PRIME,
            radius: isSel ? 4.6 : 2.6,
            highlighted: isSel,
            opacity: isSel ? 1 : 0.6,
            quantity: 'k'
          },
          {
            id: `${ring.id}-minus`,
            p: ring.pMinus,
            color: K_PRIME,
            radius: isSel ? 4.6 : 2.6,
            highlighted: isSel,
            opacity: isSel ? 1 : 0.6,
            quantity: 'k'
          }
        )
      }
    }

    return pts
  }, [mode, model, selectedId])

  // Vettori senza label interna: tutte le etichette passano da `layoutEwaldLabels2D`
  const vectors = useMemo<Vector2D[]>(() => {
    const out: Vector2D[] = []

    if (mode === 'mono') {
      const sel = model.monoReflections.find((x) => x.id === selectedId) ?? model.monoReflections[0]
      for (const r of model.monoReflections) {
        const isSel = sel?.id === r.id
        out.push(
          { id: `kp-${r.id}`, from: model.center, to: r.g, color: K_PRIME, width: isSel ? 2.4 : 1.7, opacity: isSel ? 1 : 0.65, quantity: 'k' },
          { id: `g-${r.id}`, from: [0, 0], to: r.g, color: RECIP, width: isSel ? 2.4 : 1.7, opacity: isSel ? 1 : 0.65, quantity: 'a' }
        )
      }
      out.push({ id: 'k', from: model.center, to: [0, 0], color: K_COLOR, width: 2.6, quantity: 'k' })
    } else if (mode === 'laue') {
      const sel = model.laueReflections.find((x) => x.id === selectedId) ?? model.laueReflections[0]
      for (const r of model.laueReflections.slice(0, 35)) {
        if (sel && r.id === sel.id) continue
        out.push({
          id: `kp-bg-${r.id}`,
          from: scale2(r.k, -1),
          to: r.g,
          color: K_PRIME,
          width: 1.1,
          opacity: 0.28,
          quantity: 'k'
        })
      }
      if (sel) {
        const cSel = scale2(sel.k, -1)
        out.push(
          { id: 'k-sel', from: cSel, to: [0, 0], color: K_COLOR, width: 2.5, quantity: 'k' },
          { id: 'kp-sel', from: cSel, to: sel.g, color: K_PRIME, width: 2.4, quantity: 'k' },
          { id: 'g-sel', from: [0, 0], to: sel.g, color: RECIP, width: 2.4, quantity: 'a' }
        )
      } else {
        out.push({ id: 'k', from: model.center, to: [0, 0], color: K_COLOR, width: 2.5, quantity: 'k' })
      }
    } else {
      const sel = model.powderRings.find((x) => x.id === selectedId) ?? model.powderRings[0]
      if (sel) {
        out.push(
          { id: 'kp-plus', from: model.center, to: sel.pPlus, color: K_PRIME, width: 2.3, quantity: 'k' },
          { id: 'kp-minus', from: model.center, to: sel.pMinus, color: K_PRIME, width: 2.1, opacity: 0.85, quantity: 'k' },
          { id: 'g-plus', from: [0, 0], to: sel.pPlus, color: RECIP, width: 2.3, quantity: 'a' },
          { id: 'g-minus', from: [0, 0], to: sel.pMinus, color: RECIP, width: 2.0, opacity: 0.8, quantity: 'a' }
        )
      }
      out.push({ id: 'k', from: model.center, to: [0, 0], color: K_COLOR, width: 2.6, quantity: 'k' })
    }

    return out
  }, [mode, model, selectedId])

  const labels = useMemo<Label2D[]>(
    () => layoutEwaldLabels2D(model, selectedId, LABEL_COLORS),
    [model, selectedId]
  )

  const onPick = useCallback(
    (hit: Hit2D | null, at: Vec2) => {
      if (mode === 'mono') {
        if (hit?.kind === 'point' && hit.id !== 'ewald-center') {
          const [h, kIdx] = hit.id.split(',').map(Number)
          if (Number.isFinite(h) && Number.isFinite(kIdx)) onPickPoint([h, kIdx])
        }
        return
      }
      if (mode === 'laue') {
        if (hit?.kind === 'point') {
          const found = model.laueReflections.find((r) => r.id === hit.id)
          if (found) onSelectReflection(found.id)
        }
        return
      }
      if (mode === 'powder' && model.powderRings.length > 0) {
        const distO = norm2(at)
        let best = model.powderRings[0]
        let bestErr = Math.abs(distO - best.gNorm)
        for (const r of model.powderRings) {
          const err = Math.min(Math.abs(distO - r.gNorm), norm2(sub2(at, r.pPlus)), norm2(sub2(at, r.pMinus)))
          if (err < bestErr) {
            bestErr = err
            best = r
          }
        }
        onSelectReflection(best.id)
      }
    },
    [mode, model.laueReflections, model.powderRings, onPickPoint, onSelectReflection]
  )

  return (
    <LatticeView2D
      ariaLabel={s.ewaldView.ariaLabel}
      fitTo={model.fitTo}
      fitPadding={0.08}
      polygons={polygons}
      circles={circles}
      points={points}
      vectors={vectors}
      labels={labels}
      highlight={highlight}
      axes
      onPick={onPick}
      minHeight={240}
    />
  )
}

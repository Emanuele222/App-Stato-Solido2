/**
 * Vista 1 «Zone in 2D» (dispensa §13, r. 2310–2379, figura `brillouin`):
 * reticolo reciproco 2D con piani di Bragg (rette tratteggiate, tono `reciprocal`),
 * zone 1…n colorate in tinte neutre/derivate con il loro numero, vettore k trascinabile
 * (con aggancio ai piani di Bragg e comparsa di k′ = k − G e del G responsabile) e
 * animazione «Ripiega» che trasla i pezzi della zona n scelta dentro la 1ª zona.
 */
import { useCallback, useMemo, type JSX } from 'react'
import { norm2, scale2, sub2, type Vec2 } from '../../physics'
import { DERIVED_TONES, QUANTITIES, SPECIES, TOKENS, type QuantityId } from '../../ui/theme'
import {
  LatticeView2D,
  type Handle2D,
  type Label2D,
  type LatticePoint2D,
  type LineFamily2D,
  type Polygon2D,
  type Vector2D
} from '../../viz/LatticeView2D'
import {
  interpolatedFoldPolygon,
  pieceLabelPoint,
  type Brillouin2DModel,
  type FoldedPiece2D,
  type KAnalysis2D
} from './model'
import { strings as s } from './strings'

const RECIP = DERIVED_TONES.reciprocal.color
const K_COLOR = QUANTITIES.k.color
const K_PRIME = DERIVED_TONES.kPrime.color

/** Tinte delle zone 1…4: solo toni derivati/neutri del tema (nessun colore di grandezza nuovo). */
function zoneStyle(zoneIndex: number): { fill: string; fillAlpha: number } {
  switch (zoneIndex) {
    case 1:
      return { fill: RECIP, fillAlpha: 0.32 }
    case 2:
      return { fill: SPECIES.A.fill, fillAlpha: 0.19 }
    case 3:
      return { fill: RECIP, fillAlpha: 0.16 }
    default:
      return { fill: SPECIES.same.fill, fillAlpha: 0.11 }
  }
}

const sameHk = (a: Vec2, b: Vec2): boolean => a[0] === b[0] && a[1] === b[1]

export interface Brillouin2DViewProps {
  readonly model: Brillouin2DModel
  readonly kAnalysis: KAnalysis2D
  readonly foldZone: number
  readonly foldedPieces: readonly FoldedPiece2D[]
  /** Avanzamento animazione «Ripiega» ∈ [0, 1]. */
  readonly foldProgress: number
  readonly highlight: QuantityId | null
  readonly onDragK: (raw: Vec2, snapRadius: number) => void
}

export function Brillouin2DView(props: Brillouin2DViewProps): JSX.Element {
  const { model, kAnalysis, foldZone, foldedPieces, foldProgress, highlight, onDragK } = props
  const { windowHalf, zones, braggLines, recipPoints, zoneAreaExpected } = model
  const { k, hits } = kAnalysis

  const fitTo = useMemo<Vec2[]>(
    () => [
      [-windowHalf, -windowHalf],
      [windowHalf, windowHalf]
    ],
    [windowHalf]
  )

  const snapRadius = 0.045 * windowHalf
  const isFolding = foldProgress > 0.005

  // Poligoni: zone 1…n (attenuate durante il ripiegamento), più i pezzi della zona n in moto
  const polygons = useMemo<Polygon2D[]>(() => {
    const out: Polygon2D[] = []
    const bgDim = isFolding ? 1 - 0.58 * foldProgress : 1
    for (const z of zones) {
      const style = zoneStyle(z.index)
      z.pieces.forEach((verts, pi) => {
        out.push({
          id: `z${z.index}-${pi}`,
          vertices: verts,
          fill: style.fill,
          fillAlpha: style.fillAlpha,
          stroke: z.index === 1 ? RECIP : withDimStroke(z.index),
          strokeWidth: z.index === 1 ? 1.5 : 0.9,
          opacity: z.index === 1 ? Math.max(0.55, bgDim) : bgDim,
          quantity: 'a',
          pickable: false
        })
      })
    }

    if (isFolding) {
      foldedPieces.forEach((fp, i) => {
        out.push({
          id: `fold-${i}`,
          vertices: interpolatedFoldPolygon(fp, foldProgress),
          fill: RECIP,
          fillAlpha: 0.36,
          stroke: TOKENS.textSoft,
          strokeWidth: 1.25,
          opacity: 0.95,
          quantity: 'a',
          pickable: false
        })
      })
      if (zones[0]?.pieces[0]) {
        out.push({
          id: 'z1-frame',
          vertices: zones[0].pieces[0],
          stroke: RECIP,
          strokeWidth: 1.9,
          quantity: 'a',
          pickable: false
        })
      }
    }
    return out
  }, [zones, isFolding, foldProgress, foldedPieces])

  // Rette di Bragg tratteggiate; quelle toccate da k vengono ridisegnate continue e più spesse
  const lineFamilies = useMemo<LineFamily2D[]>(() => {
    const out: LineFamily2D[] = braggLines.map((L, i) => ({
      id: `bragg-${i}`,
      normal: L.g,
      spacing: 1e6,
      offset: L.distance,
      color: RECIP,
      width: 1.1,
      dashed: true,
      alpha: isFolding ? 0.32 : 0.68,
      quantity: 'a'
    }))
    hits.forEach((h, i) => {
      out.push({
        id: `bragg-hit-${i}`,
        normal: h.line.g,
        spacing: 1e6,
        offset: h.line.distance,
        color: RECIP,
        width: 2.2,
        dashed: false,
        alpha: 0.95,
        quantity: 'a'
      })
    })
    return out
  }, [braggLines, hits, isFolding])

  // Punti del reticolo reciproco: origine O in evidenza, G attivo evidenziato
  const points = useMemo<LatticePoint2D[]>(() => {
    const pts: LatticePoint2D[] = recipPoints.map((q) => {
      const isOrigin = q.hk[0] === 0 && q.hk[1] === 0
      const isHitG = hits.some((h) => sameHk(h.line.hk, q.hk))
      return {
        id: q.id,
        p: q.p,
        color: isOrigin ? TOKENS.text : RECIP,
        radius: isOrigin ? 4 : isHitG ? 4.6 : 2.9,
        highlighted: isHitG,
        opacity: isOrigin ? 1 : 0.8,
        quantity: isOrigin ? undefined : ('a' as const)
      }
    })
    if (hits.length > 0) {
      pts.push({
        id: 'half-g',
        p: scale2(hits[0].line.g, 0.5),
        color: RECIP,
        radius: 3,
        quantity: 'a'
      })
    }
    return pts
  }, [recipPoints, hits])

  // Vettori: k (giallo), ed eventualmente G + (−G tratteggiato) + k′ = k − G (ambra) su un piano di Bragg
  const vectors = useMemo<Vector2D[]>(() => {
    const out: Vector2D[] = []
    const primaryHit = hits[0]
    if (primaryHit) {
      out.push(
        {
          id: 'G',
          to: primaryHit.line.g,
          color: RECIP,
          label: 'G',
          width: 2.1,
          quantity: 'a'
        },
        {
          id: 'minusG',
          from: k,
          to: primaryHit.kPrime,
          color: RECIP,
          dashed: true,
          width: 1.35,
          opacity: 0.85,
          quantity: 'a'
        },
        {
          id: 'kPrime',
          to: primaryHit.kPrime,
          color: K_PRIME,
          label: "k'",
          width: 2.3,
          quantity: 'k'
        }
      )
    } else if (isFolding && kAnalysis.zoneIndex === foldZone) {
      const kFolded = sub2(k, scale2(kAnalysis.folded.g, foldProgress))
      if (norm2(sub2(k, kFolded)) > 1e-4) {
        out.push({
          id: 'kFolded',
          to: kFolded,
          color: K_COLOR,
          dashed: true,
          width: 1.8,
          opacity: 0.85,
          label: foldProgress > 0.85 ? 'k - G' : undefined,
          quantity: 'k'
        })
      }
    }
    out.push({
      id: 'k',
      to: k,
      color: K_COLOR,
      label: 'k',
      width: 2.5,
      quantity: 'k'
    })
    return out
  }, [k, hits, isFolding, kAnalysis.zoneIndex, kAnalysis.folded.g, foldZone, foldProgress])

  // Numeri delle zone 1…n sui pezzi abbastanza grandi + etichetta O all'origine
  const labels = useMemo<Label2D[]>(() => {
    const out: Label2D[] = [
      {
        id: 'origin-O',
        at: [0, 0],
        text: 'O',
        color: TOKENS.muted,
        size: 12,
        italic: true,
        dx: -11,
        dy: 12,
        backdrop: false
      }
    ]
    if (foldProgress > 0.35) return out

    const minPieceArea = 0.024 * zoneAreaExpected
    const minDist = Math.min(norm2(model.recip.a1), norm2(model.recip.a2))
    for (const z of zones) {
      if (z.index === 1) {
        // Sposta leggermente '1' dall'origine O per non sovrapporsi al punto O o alla coda di k
        out.push({
          id: 'lbl-z1',
          at: [-0.22 * minDist, -0.22 * minDist],
          text: '1',
          color: TOKENS.text,
          size: 12,
          bold: true,
          backdrop: false,
          quantity: 'a'
        })
        continue
      }
      z.pieces.forEach((poly, i) => {
        const info = pieceLabelPoint(poly)
        if (info.area < minPieceArea) return
        if (Math.abs(info.at[0]) > windowHalf * 0.92 || Math.abs(info.at[1]) > windowHalf * 0.92) return
        out.push({
          id: `lbl-z${z.index}-${i}`,
          at: info.at,
          text: String(z.index),
          color: TOKENS.textSoft,
          size: 11,
          bold: true,
          backdrop: false,
          quantity: 'a'
        })
      })
    }
    return out
  }, [zones, foldProgress, zoneAreaExpected, model.recip.a1, model.recip.a2, windowHalf])

  const handles = useMemo<Handle2D[]>(
    () => [
      {
        id: 'k',
        p: k,
        color: K_COLOR,
        ariaLabel: s.scene2d.kHandleAria,
        step: 0.04 * windowHalf,
        quantity: 'k'
      }
    ],
    [k, windowHalf]
  )

  const handleDrag = useCallback(
    (id: string, p: Vec2) => {
      if (id === 'k') onDragK(p, snapRadius)
    },
    [onDragK, snapRadius]
  )

  const handlePick = useCallback(
    (_hit: unknown, at: Vec2) => {
      onDragK(at, snapRadius)
    },
    [onDragK, snapRadius]
  )

  return (
    <LatticeView2D
      ariaLabel={s.scene2d.ariaLabel}
      fitTo={fitTo}
      fitPadding={0.08}
      polygons={polygons}
      lineFamilies={lineFamilies}
      points={points}
      vectors={vectors}
      labels={labels}
      handles={handles}
      highlight={highlight}
      axes
      onHandleDrag={handleDrag}
      onPick={handlePick}
      minHeight={240}
    />
  )
}

function withDimStroke(zoneIndex: number): string {
  return zoneIndex === 2 ? TOKENS.textSoft : RECIP
}

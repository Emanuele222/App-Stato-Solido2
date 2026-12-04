/**
 * Vista 1 — «Piani e raggi» (figura `bragg` della dispensa, r. 1631–1662).
 * Piani reticolari di lato a distanza d, fascio incidente a θ dai piani, raggi A e B riflessi
 * in C ed E; perpendicolari CD e CF e cammino in più DE + EF. Con un ordine n ≥ 2 acceso
 * compaiono, tenui e tratteggiati, i piani a d/n (riflesso (nh nk nl), r. 1734–1747).
 * Sotto, l'indicatore di fase: righello 2d sinθ contro nλ, fasori degli Nₚ piani e onde in uscita.
 * Disegno su richiesta (nessun ciclo a riposo): si ridisegna quando cambiano i dati.
 */
import { memo, type JSX } from 'react'
import { formatNumber } from '../../ui/format'
import { QUANTITIES, SPECIES, TOKENS, type QuantityId } from '../../ui/theme'
import { boxesOverlap, drawMathText, measureMathText, sansFont, useCanvasDraw, withAlpha, type CanvasSize, type RectBox } from '../../viz/canvas'
import { drawArrow } from '../../viz/plot'
import { NUMERICS, PARAMS } from './manifest'
import { braggGeometry, type BraggState, type Pt } from './model'
import { strings as str } from './strings'

const D_MAX = PARAMS.find((p) => p.id === 'd')!.max
const DEG = Math.PI / 180

export interface BraggPlanesViewProps {
  readonly thetaDeg: number
  readonly d: number
  readonly lambda: number
  /** Numero di piani (interpolato: per i fasori si usa l'intero più vicino). */
  readonly planes: number
  readonly state: BraggState
  readonly highlight: QuantityId | null
}

export const BraggPlanesView = memo(function BraggPlanesView(props: BraggPlanesViewProps): JSX.Element {
  const ref = useCanvasDraw((ctx, size) => {
    draw(ctx, size, props)
    return false
  })
  return <canvas ref={ref} role="img" aria-label={str.planes.aria} />
})

function draw(ctx: CanvasRenderingContext2D, size: CanvasSize, p: BraggPlanesViewProps): void {
  const { w, h } = size
  const stripH = Math.max(58, Math.min(92, h * 0.3))
  const topH = h - stripH
  drawPlanes(ctx, w, topH, p)
  ctx.save()
  ctx.strokeStyle = TOKENS.line
  ctx.beginPath()
  ctx.moveTo(12, topH + 0.5)
  ctx.lineTo(w - 12, topH + 0.5)
  ctx.stroke()
  ctx.restore()
  const y0 = topH + 5
  const hh = stripH - 8
  const rulerW = Math.max(145, Math.min(250, w * 0.37))
  const phasorW = Math.min(90, Math.max(68, hh + 8))
  drawRuler(ctx, 14, y0, rulerW - 18, hh, p)
  drawPhasors(ctx, 14 + rulerW, y0, phasorW - 10, hh, p)
  drawWaves(ctx, 14 + rulerW + phasorW, y0, w - (14 + rulerW + phasorW) - 14, hh, p)
}

// ─── piani e raggi ────────────────────────────────────────────────────────────

interface Segment2D {
  readonly ax: number
  readonly ay: number
  readonly bx: number
  readonly by: number
}

function boxHitsSegment(box: RectBox, seg: Segment2D, pad = 2.5): boolean {
  const rx0 = box.x0 - pad
  const ry0 = box.y0 - pad
  const rx1 = box.x1 + pad
  const ry1 = box.y1 + pad
  const dx = seg.bx - seg.ax
  const dy = seg.by - seg.ay
  let t0 = 0
  let t1 = 1
  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-9) return q >= 0
    const r = q / p
    if (p < 0) {
      if (r > t1) return false
      if (r > t0) t0 = r
    } else {
      if (r < t0) return false
      if (r < t1) t1 = r
    }
    return true
  }
  return (
    clip(-dx, seg.ax - rx0) &&
    clip(dx, rx1 - seg.ax) &&
    clip(-dy, seg.ay - ry0) &&
    clip(dy, ry1 - seg.ay) &&
    t0 <= t1
  )
}

function boxHitsArc(box: RectBox, cx: number, cy: number, r: number, aStart: number, aEnd: number, pad = 3): boolean {
  const rx0 = box.x0 - pad
  const ry0 = box.y0 - pad
  const rx1 = box.x1 + pad
  const ry1 = box.y1 + pad
  const steps = 12
  for (let i = 0; i <= steps; i++) {
    const a = aStart + ((aEnd - aStart) * i) / steps
    const px = cx + Math.cos(a) * r
    const py = cy + Math.sin(a) * r
    if (px >= rx0 && px <= rx1 && py >= ry0 && py <= ry1) return true
  }
  return false
}

function mathBox(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  align: 'left' | 'center' | 'right' = 'left'
): RectBox {
  const width = measureMathText(ctx, text, size)
  const x0 = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x
  return { x0: x0 - 3, y0: y - size * 0.9, x1: x0 + width + 3, y1: y + size * 0.35 }
}

interface RayLabelChoice {
  readonly px: number
  readonly by: number
  readonly align: 'left' | 'right'
  readonly box: RectBox
}

function pickRayLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  w: number,
  hTop: number,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  otherStartX: number,
  tc: number,
  isA: boolean,
  yC: number,
  yE: number,
  arcCx: number,
  arcCy: number,
  arcR: number,
  occupied: RectBox[],
  segments: readonly Segment2D[]
): RayLabelChoice {
  const wText = measureMathText(ctx, text, 13)
  const rayLen = Math.hypot(ex - sx, ey - sy)
  const ux = Math.cos(tc)
  const uy = Math.sin(tc)
  const upX = uy
  const upY = -ux
  const dnX = -uy
  const dnY = ux

  const make = (px: number, py: number, align: 'left' | 'right'): RayLabelChoice => {
    const x0 = align === 'left' ? px : px - wText
    const by = py + 4.5
    return {
      px,
      by,
      align,
      box: { x0: x0 - 3, y0: by - 11.7, x1: x0 + wText + 3, y1: by + 4.55 }
    }
  }

  const pt = (t: number): [number, number] => [sx + ux * t, sy + uy * t]
  const cands: RayLabelChoice[] = []
  const fromLeft = sx <= 22

  if (fromLeft) {
    for (const tRaw of [20, 36, 54]) {
      const t = Math.min(rayLen * 0.68, tRaw)
      const [px, py] = pt(t)
      cands.push(make(px + upX * 15, py + upY * 15, 'left'))
      cands.push(make(px + dnX * 16, py + dnY * 16, 'left'))
    }
  } else {
    const yUp = Math.max(18, sy + 12) + 15 * Math.cos(tc)
    const yDn = Math.max(18, sy + 12)
    const tUp = Math.min(rayLen * 0.58, (yUp - sy) / Math.max(0.25, uy))
    const tDn = Math.min(rayLen * 0.58, (yDn - sy) / Math.max(0.25, uy))
    const [txUp, tyUp] = pt(tUp)
    const [txDn, tyDn] = pt(tDn)
    const otherTx = otherStartX + ux * tDn
    const thLeft = occupied[0]?.x0 ?? txDn
    if (isA) {
      cands.push(make(txUp + upX * 15, tyUp + upY * 15, 'left'))
      cands.push(make(txDn + upX * 16, 14, 'left'))
      cands.push(make(txDn + dnX * 15, tyDn + dnY * 15, 'right'))
      cands.push(make(Math.min(txDn, otherTx) - 10, 14, 'right'))
      cands.push(make(Math.min(txDn, otherTx) - 10, 18, 'right'))
      cands.push(make(Math.min(txDn, otherTx, thLeft) - 8, 16, 'right'))
      const tMid = Math.min(rayLen * 0.72, tUp + 16)
      const [mx, my] = pt(tMid)
      cands.push(make(mx + upX * 15, my + upY * 15, 'left'))
      cands.push(make(Math.min(mx, otherStartX + ux * tMid) - 10, 26, 'right'))
    } else {
      cands.push(make(txDn + dnX * 15, tyDn + dnY * 15, 'right'))
      for (const yTarget of [25, 33, 40]) {
        const t = Math.min(rayLen * 0.65, (yTarget - sy) / Math.max(0.25, uy))
        const [px, py] = pt(t)
        cands.push(make(px + dnX * 15, py + dnY * 15, 'right'))
      }
      const boxA = occupied[occupied.length - 1]
      if (boxA) {
        cands.push(make(Math.min(txDn - 11, boxA.x0 - 8), 14, 'right'))
        cands.push(make(Math.min(txDn - 11, boxA.x0 - 8), 19, 'right'))
        cands.push(make(Math.min(txDn - 11, boxA.x0 - 8), 24, 'right'))
        cands.push(make(Math.min(txDn - 11, boxA.x0 - 8, thLeft - 8), 20, 'right'))
      }
      cands.push(make(txUp + upX * 15, tyUp + upY * 15, 'left'))
      if (yC + 26 < yE) {
        const yBelow = yC + 16
        const tBelow = (yBelow - sy) / Math.max(0.25, uy)
        const [bx] = pt(tBelow)
        cands.push(make(bx - 12, yBelow, 'right'))
      }
    }
  }

  let best = cands[0]
  let bestScore = Infinity
  cands.forEach((cand, idx) => {
    const { box } = cand
    let score = idx * 0.05
    if (box.x0 < 6 || box.x1 > w - 6 || box.y0 < 3 || box.y1 > hTop - 3) score += 200
    for (const occ of occupied) {
      if (boxesOverlap(box, occ, 3)) score += 100
    }
    for (const seg of segments) {
      if (boxHitsSegment(box, seg, 2.5)) score += 30
    }
    if (boxHitsArc(box, arcCx, arcCy, arcR, Math.PI, Math.PI + tc, 3)) score += 30
    if (boxHitsArc(box, arcCx, arcCy, arcR * 1.35, -tc, tc, 3)) score += 30
    if (score < bestScore) {
      bestScore = score
      best = cand
    }
  })
  return best
}

function drawPlanes(ctx: CanvasRenderingContext2D, w: number, hTop: number, p: BraggPlanesViewProps): void {
  const { thetaDeg, d, state, highlight } = p
  const yC = Math.max(
    10 + (hTop - 10) * 0.35,
    Math.min(10 + (hTop - 10) * 0.41, hTop - 22 - NUMERICS.minPlanePx)
  )
  // scala: fissa (d massimo in vista) finché l'interpiano supera NUMERICS.minPlanePx, poi cresce
  const sFixed = Math.max(6, Math.min((hTop - yC - 20) / (1.05 * D_MAX), w / (4.2 * D_MAX)))
  const maxDPx = Math.max(24, Math.min(hTop - yC - 22, w / 4.2))
  const dPx = Math.min(maxDPx, Math.max(d * sFixed, NUMERICS.minPlanePx))
  const s = dPx / d
  const cx = w * 0.5
  const X = (q: Pt): number => cx + q.x * s
  const Y = (q: Pt): number => yC - q.y * s
  const g = braggGeometry(thetaDeg, d)
  const tc = thetaDeg * DEG
  const dsPx = d * Math.sin(tc) * s
  const cdPx = d * Math.cos(tc) * s
  const compact = dPx < 58 || dsPx < 15 || cdPx < 16

  const hklColor = QUANTITIES.hkl.color
  // fascia fra i due piani (passaggio su d)
  if (highlight === 'hkl') {
    ctx.save()
    ctx.fillStyle = withAlpha(hklColor, 0.14)
    ctx.fillRect(10, yC, w - 20, dPx)
    ctx.restore()
  }

  // piani: righe di atomi a distanza d (la prima è la superficie, in C)
  const atomStep = Math.max(14, Math.min(dPx, 42))
  const r = Math.max(2.2, Math.min(4, dPx * 0.08))
  ctx.save()
  for (let k = 0; ; k++) {
    const y = yC + k * dPx
    if (y > hTop - 4) break
    ctx.globalAlpha = k <= 1 ? 1 : Math.max(0.35, 1 - (k - 1) * 0.25)
    ctx.strokeStyle = TOKENS.lineStrong
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(10, Math.round(y) + 0.5)
    ctx.lineTo(w - 10, Math.round(y) + 0.5)
    ctx.stroke()
    ctx.fillStyle = SPECIES.same.fill
    const n0 = Math.ceil((10 - cx) / atomStep)
    for (let i = n0; cx + i * atomStep < w - 8; i++) {
      ctx.beginPath()
      ctx.arc(cx + i * atomStep, y, r, 0, 2 * Math.PI)
      ctx.fill()
    }
  }
  ctx.restore()

  // piani intermedi a d/n quando è acceso un ordine n ≥ 2 (riflesso (nh nk nl))
  const n = state.nearestN
  const show = n >= 2 ? Math.max(0, Math.min(1, (state.normalized - 0.5) * 2)) : 0
  if (show > 0) {
    ctx.save()
    ctx.strokeStyle = hklColor
    ctx.globalAlpha = 0.5 * show
    ctx.lineWidth = 1
    ctx.setLineDash([3, 4])
    for (let k = 0; ; k++) {
      const yk = yC + k * dPx
      if (yk > hTop - 4) break
      for (let j = 1; j < n; j++) {
        const y = Math.round(yk + (j * dPx) / n) + 0.5
        if (y > hTop - 4) break
        ctx.beginPath()
        ctx.moveTo(10, y)
        ctx.lineTo(w - 10, y)
        ctx.stroke()
      }
    }
    ctx.restore()
  }

  const lamColor = QUANTITIES.lambda.color
  const hlLam = highlight === 'lambda'
  const outAlpha = 0.22 + 0.78 * state.normalized
  const reach = Math.max(w, hTop) * 1.5
  // lunghezza dei raggi: fino ai bordi della vista
  const lenTo = (from: Pt, u: Pt, sign: 1 | -1): number => {
    const ux = u.x * sign
    const uy = u.y * sign
    let t = reach / s
    if (uy > 1e-6) t = Math.min(t, (Y(from) - 8) / (uy * s))
    if (ux < -1e-6) t = Math.min(t, (X(from) - 12) / (-ux * s))
    if (ux > 1e-6) t = Math.min(t, (w - 12 - X(from)) / (ux * s))
    return Math.max(0, t)
  }
  const along = (from: Pt, u: Pt, t: number): Pt => ({ x: from.x + u.x * t, y: from.y + u.y * t })

  // prolungamento tratteggiato del fascio incidente oltre C
  const extLen = Math.min(lenTo(g.C, g.uIn, 1), (hTop - yC - 6) / s, 2.2 * d + 2)
  const ext = along(g.C, g.uIn, Math.min(extLen, (dPx * 1.6) / s))
  ctx.save()
  ctx.strokeStyle = withAlpha(lamColor, 0.35)
  ctx.setLineDash([4, 4])
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(X(g.C), Y(g.C))
  ctx.lineTo(X(ext), Y(ext))
  ctx.stroke()
  ctx.restore()

  // raggi incidenti A (verso C) e B (verso E), con la punta
  const startA = along(g.C, g.uIn, -lenTo(g.C, g.uIn, -1))
  const startB = along(g.E, g.uIn, -lenTo(g.E, g.uIn, -1))
  const inW = hlLam ? 3 : 2
  drawArrow(ctx, X(startA), Y(startA), X(g.C), Y(g.C), { color: lamColor, width: inW, head: 8 })
  drawArrow(ctx, X(startB), Y(startB), X(g.E), Y(g.E), { color: lamColor, width: inW, head: 8 })
  // raggi diffusi: più chiari quando le onde si cancellano
  const outWidth = (state.lit ? 3 : 2) + (hlLam ? 1 : 0)
  const endA = along(g.C, g.uOut, lenTo(g.C, g.uOut, 1))
  const endB = along(g.E, g.uOut, lenTo(g.E, g.uOut, 1))
  drawArrow(ctx, X(g.C), Y(g.C), X(endA), Y(endA), { color: lamColor, width: outWidth, alpha: outAlpha, head: 9 })
  drawArrow(ctx, X(g.E), Y(g.E), X(endB), Y(endB), { color: lamColor, width: outWidth, alpha: outAlpha, head: 9 })

  // angoli: θ fra il piano e il fascio incidente in C, 2θ fra prolungamento e diffuso
  const arcR = Math.max(18, Math.min(38, dPx * 0.55, (yC - 22) * 0.78))
  const hlTh = highlight === 'braggAngle'
  const thColor = QUANTITIES.braggAngle.color
  ctx.save()
  if (hlTh) {
    ctx.fillStyle = withAlpha(thColor, 0.25)
    ctx.beginPath()
    ctx.moveTo(X(g.C), Y(g.C))
    ctx.arc(X(g.C), Y(g.C), arcR, Math.PI + tc, Math.PI, true)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = withAlpha(thColor, 0.14)
    ctx.beginPath()
    ctx.moveTo(X(g.C), Y(g.C))
    ctx.arc(X(g.C), Y(g.C), arcR * 1.35, tc, -tc, true)
    ctx.closePath()
    ctx.fill()
  }
  ctx.strokeStyle = thColor
  ctx.lineWidth = hlTh ? 2 : 1.3
  ctx.beginPath()
  ctx.arc(X(g.C), Y(g.C), arcR, Math.PI + tc, Math.PI, true)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(X(g.C), Y(g.C), arcR * 1.35, tc, -tc, true)
  ctx.stroke()
  ctx.restore()

  // CE = d, perpendicolari CD e CF, cammino in più DE + EF
  ctx.save()
  ctx.strokeStyle = hklColor
  ctx.lineWidth = highlight === 'hkl' ? 2.5 : 1.4
  ctx.setLineDash([2, 3])
  ctx.beginPath()
  ctx.moveTo(X(g.C), Y(g.C))
  ctx.lineTo(X(g.E), Y(g.E))
  ctx.stroke()
  ctx.setLineDash([])
  ctx.strokeStyle = TOKENS.textSoft
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(X(g.D), Y(g.D))
  ctx.lineTo(X(g.C), Y(g.C))
  ctx.lineTo(X(g.F), Y(g.F))
  ctx.stroke()
  ctx.strokeStyle = TOKENS.text
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.globalAlpha = 0.9
  ctx.beginPath()
  ctx.moveTo(X(g.D), Y(g.D))
  ctx.lineTo(X(g.E), Y(g.E))
  ctx.lineTo(X(g.F), Y(g.F))
  ctx.stroke()
  ctx.restore()

  // etichette fisse della figura e raccolta degli ingombri per posizionare A e B
  const occupied: RectBox[] = []
  const thAng = tc < 30 * DEG ? Math.PI + Math.max(16 * DEG, tc + 11 * DEG) : Math.PI + tc / 2
  const thX = X(g.C) + Math.cos(thAng) * (arcR + 10)
  const thY = Y(g.C) + Math.sin(thAng) * (arcR + 10) + 4
  drawMathText(ctx, 'θ', thX, thY, { size: 13, color: thColor, align: 'center', backdrop: withAlpha(TOKENS.bg, 0.7) })
  occupied.push(mathBox(ctx, 'θ', thX, thY, 13, 'center'))

  const tthX = X(g.C) + arcR * 1.35 + 6
  const tthY = Y(g.C) - 4
  drawMathText(ctx, '2θ', tthX, tthY, { size: 12.5, color: thColor, align: 'left', backdrop: withAlpha(TOKENS.bg, 0.8) })
  occupied.push(mathBox(ctx, '2θ', tthX, tthY, 12.5, 'left'))

  // etichetta d a sinistra di CE (a destra c'è il 2θ)
  const dX = X(g.C) - 6
  const dY = (Y(g.C) + Y(g.E)) / 2 + 4
  drawMathText(ctx, 'd', dX, dY, { size: 13, color: hklColor, align: 'right', backdrop: withAlpha(TOKENS.bg, 0.8) })
  occupied.push(mathBox(ctx, 'd', dX, dY, 13, 'right'))

  // lettere della figura (D ed F solo se c'è posto)
  const letter = (t: string, q: Pt, dx: number, dy: number): void => {
    const lx = X(q) + dx
    const ly = Y(q) + dy
    drawMathText(ctx, t, lx, ly, { size: 12, color: TOKENS.text, align: 'center', backdrop: withAlpha(TOKENS.bg, 0.75) })
    occupied.push(mathBox(ctx, t, lx, ly, 12, 'center'))
  }
  letter('C', g.C, 0, -10)
  letter('E', g.E, 0, 17)
  if (!compact) {
    letter('D', g.D, -11, 4)
    letter('F', g.F, 11, 4)
  }

  // barra di scala 1 Å (la scala cresce quando d è piccola)
  const sbX = 14
  const sbY = hTop - 8
  ctx.save()
  ctx.font = sansFont(10.5)
  const sbLabelW = ctx.measureText(str.planes.scaleBar).width
  const sbBox: RectBox = { x0: sbX - 3, y0: sbY - 13, x1: sbX + s + 8 + sbLabelW, y1: sbY + 5 }
  ctx.fillStyle = withAlpha(TOKENS.bg, 0.8)
  ctx.fillRect(sbBox.x0, sbBox.y0, sbBox.x1 - sbBox.x0, sbBox.y1 - sbBox.y0)
  ctx.strokeStyle = TOKENS.muted
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(sbX, sbY - 3)
  ctx.lineTo(sbX, sbY)
  ctx.lineTo(sbX + s, sbY)
  ctx.lineTo(sbX + s, sbY - 3)
  ctx.stroke()
  ctx.fillStyle = TOKENS.muted
  ctx.textAlign = 'left'
  ctx.fillText(str.planes.scaleBar, sbX + s + 5, sbY + 1)
  ctx.restore()
  occupied.push(sbBox)

  // etichette A e B sui raggi incidenti senza sovrapposizioni
  const segments: Segment2D[] = [
    { ax: X(startA), ay: Y(startA), bx: X(g.C), by: Y(g.C) },
    { ax: X(startB), ay: Y(startB), bx: X(g.E), by: Y(g.E) },
    { ax: X(g.C), ay: Y(g.C), bx: X(endA), by: Y(endA) },
    { ax: X(g.E), ay: Y(g.E), bx: X(endB), by: Y(endB) },
    { ax: 10, ay: yC, bx: w - 10, by: yC },
    { ax: 10, ay: Y(g.E), bx: w - 10, by: Y(g.E) }
  ]
  const pickA = pickRayLabel(
    ctx,
    str.planes.rayA,
    w,
    hTop,
    X(startA),
    Y(startA),
    X(g.C),
    Y(g.C),
    X(startB),
    tc,
    true,
    yC,
    Y(g.E),
    X(g.C),
    Y(g.C),
    arcR,
    occupied,
    segments
  )
  drawMathText(ctx, str.planes.rayA, pickA.px, pickA.by, {
    size: 13,
    color: lamColor,
    align: pickA.align,
    backdrop: withAlpha(TOKENS.bg, 0.7)
  })
  occupied.push(pickA.box)

  const pickB = pickRayLabel(
    ctx,
    str.planes.rayB,
    w,
    hTop,
    X(startB),
    Y(startB),
    X(g.E),
    Y(g.E),
    X(startA),
    tc,
    false,
    yC,
    Y(g.E),
    X(g.C),
    Y(g.C),
    arcR,
    occupied,
    segments
  )
  drawMathText(ctx, str.planes.rayB, pickB.px, pickB.by, {
    size: 13,
    color: lamColor,
    align: pickB.align,
    backdrop: withAlpha(TOKENS.bg, 0.7)
  })
}

// ─── righello: 2d sinθ contro nλ ─────────────────────────────────────────────

function drawRuler(ctx: CanvasRenderingContext2D, x0: number, y0: number, width: number, height: number, p: BraggPlanesViewProps): void {
  const { d, lambda, state } = p
  const hklColor = QUANTITIES.hkl.color
  const max = 2 * d
  const x1 = x0 + width - 22
  const px = (v: number): number => x0 + (v / max) * (x1 - x0)
  const yBar = y0 + height * 0.56
  ctx.save()
  drawMathText(ctx, str.planes.rulerLabel, x0, y0 + 11, { size: 12, color: TOKENS.text, align: 'left' })
  ctx.strokeStyle = TOKENS.lineStrong
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x0, yBar + 0.5)
  ctx.lineTo(x1, yBar + 0.5)
  ctx.stroke()
  ctx.strokeStyle = hklColor
  ctx.lineWidth = p.highlight === 'hkl' ? 2 : 1.25
  ctx.beginPath()
  ctx.moveTo(x1 + 0.5, yBar - 7)
  ctx.lineTo(x1 + 0.5, yBar + 7)
  ctx.stroke()
  drawMathText(ctx, '2d', x1 + 4, yBar + 4, { size: 11, color: hklColor, align: 'left' })
  // tacche nλ
  const lamColor = QUANTITIES.lambda.color
  const hl = p.highlight === 'lambda'
  const tickY = yBar + Math.min(20, height * 0.37)
  let labelRight = -Infinity
  for (let n = 1; n * lambda <= max + 1e-9; n++) {
    const x = Math.round(px(n * lambda)) + 0.5
    ctx.strokeStyle = lamColor
    ctx.lineWidth = hl ? 2 : 1.25
    ctx.beginPath()
    ctx.moveTo(x, yBar - 8)
    ctx.lineTo(x, yBar + 8)
    ctx.stroke()
    const label = n === 1 ? 'λ' : `${n}λ`
    const wl = measureMathText(ctx, label, 11)
    if (x - wl / 2 - 4 > labelRight) {
      drawMathText(ctx, label, x, tickY, { size: 11, color: lamColor, align: 'center' })
      labelRight = x + wl / 2
    }
  }
  // barra 2d sinθ (stesso tratto spesso di DE + EF nel disegno)
  const xEnd = px(state.pathDiff)
  ctx.strokeStyle = TOKENS.text
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.globalAlpha = 0.9
  ctx.beginPath()
  ctx.moveTo(x0 + 1, yBar)
  ctx.lineTo(Math.max(x0 + 1, xEnd), yBar)
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.beginPath()
  ctx.arc(xEnd, yBar, state.lit ? 5.5 : 4, 0, 2 * Math.PI)
  ctx.fillStyle = state.lit ? QUANTITIES.SG.color : TOKENS.bg
  ctx.fill()
  ctx.strokeStyle = state.lit ? QUANTITIES.SG.color : TOKENS.text
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.restore()
}

// ─── fasori degli Nₚ piani ───────────────────────────────────────────────────

function drawPhasors(ctx: CanvasRenderingContext2D, x0: number, y0: number, width: number, height: number, p: BraggPlanesViewProps): void {
  const N = Math.max(1, Math.round(p.planes))
  const phi = 2 * Math.PI * p.state.ratio
  const pts: { x: number; y: number }[] = [{ x: 0, y: 0 }]
  for (let j = 0; j < N; j++) {
    const last = pts[pts.length - 1]
    pts.push({ x: last.x + Math.cos(j * phi), y: last.y - Math.sin(j * phi) })
  }
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const q of pts) {
    minX = Math.min(minX, q.x)
    maxX = Math.max(maxX, q.x)
    minY = Math.min(minY, q.y)
    maxY = Math.max(maxY, q.y)
  }
  const boxTop = y0 + 16
  const boxH = Math.max(20, height - 18)
  const u = Math.min((width - 6) / N, (boxH - 2) / Math.max(2, N / Math.PI))
  const ox = x0 + width / 2 - ((minX + maxX) / 2) * u
  const oy = boxTop + boxH / 2 - ((minY + maxY) / 2) * u
  const P = (q: { x: number; y: number }): [number, number] => [ox + q.x * u, oy + q.y * u]
  ctx.save()
  ctx.font = sansFont(11)
  ctx.fillStyle = TOKENS.textSoft
  ctx.textAlign = 'center'
  ctx.fillText(str.planes.phasorLabel, x0 + width / 2, y0 + 10)
  ctx.strokeStyle = withAlpha(QUANTITIES.lambda.color, 0.75)
  ctx.lineWidth = 1.2
  ctx.beginPath()
  pts.forEach((q, i) => {
    const [x, y] = P(q)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.stroke()
  ctx.fillStyle = withAlpha(QUANTITIES.lambda.color, 0.75)
  for (const q of pts.slice(1, -1)) {
    const [x, y] = P(q)
    ctx.beginPath()
    ctx.arc(x, y, 1.4, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.restore()
  const [ax, ay] = P(pts[0])
  const [bx, by] = P(pts[pts.length - 1])
  drawArrow(ctx, ax, ay, bx, by, { color: QUANTITIES.SG.color, width: 2.2, head: 7 })
}

// ─── onde in uscita ──────────────────────────────────────────────────────────

function drawWaves(ctx: CanvasRenderingContext2D, x0: number, y0: number, width: number, height: number, p: BraggPlanesViewProps): void {
  const { state } = p
  const lamColor = QUANTITIES.lambda.color
  const sgColor = QUANTITIES.SG.color
  const absFrac = Math.abs(state.phaseFrac)
  const status = absFrac < 0.04 ? str.planes.inPhase : absFrac > 0.46 ? str.planes.opposite : str.planes.partial
  const rows: [string, string, number[], number][] = [
    [str.planes.legendA, lamColor, [], 1.2],
    [str.planes.legendB, lamColor, [4, 3], 1.2],
    [str.planes.legendSum, sgColor, [], 2.2]
  ]
  ctx.save()
  ctx.font = sansFont(10)
  const maxLegendW = Math.max(...rows.map(([label]) => ctx.measureText(label).width))
  const legendW = Math.ceil(6 + 10 + 4 + maxLegendW)
  const wv = Math.max(40, width - legendW)

  const leftText = str.planes.wavesLabel
  const phaseText = `${formatNumber(state.phaseFrac, 2, { signed: true })}\u00A0λ`
  const fullRight = `${status} · ${phaseText}`
  let headerSize = 11
  ctx.font = sansFont(headerSize)
  if (ctx.measureText(leftText).width + ctx.measureText(fullRight).width + 8 > width) {
    headerSize = 10
    ctx.font = sansFont(headerSize)
  }
  const rightText = ctx.measureText(leftText).width + ctx.measureText(fullRight).width + 6 <= width ? fullRight : phaseText

  ctx.fillStyle = TOKENS.textSoft
  ctx.textAlign = 'left'
  ctx.fillText(leftText, x0, y0 + 10)
  ctx.textAlign = 'right'
  ctx.fillStyle = absFrac < 0.04 ? sgColor : TOKENS.muted
  ctx.fillText(rightText, x0 + width, y0 + 10)

  const topBody = y0 + 15
  const bodyH = Math.max(24, height - 15)
  const yMid = topBody + bodyH / 2
  const amp = Math.max(5.5, (bodyH - 4) / 4.4)
  const cycles = 2.5
  const N = 160
  const phase = 2 * Math.PI * state.ratio
  const curve = (f: (t: number) => number, color: string, lw: number, dash: number[], alpha: number): void => {
    ctx.strokeStyle = color
    ctx.lineWidth = lw
    ctx.globalAlpha = alpha
    ctx.setLineDash(dash)
    ctx.beginPath()
    for (let i = 0; i <= N; i++) {
      const u = i / N
      const y = yMid - amp * f(2 * Math.PI * cycles * u)
      if (i === 0) ctx.moveTo(x0 + u * wv, y)
      else ctx.lineTo(x0 + u * wv, y)
    }
    ctx.stroke()
    ctx.setLineDash([])
    ctx.globalAlpha = 1
  }
  curve((t) => Math.cos(t) + Math.cos(t - phase), sgColor, 2.2, [], 1)
  curve((t) => Math.cos(t), lamColor, 1.2, [], 0.8)
  curve((t) => Math.cos(t - phase), lamColor, 1.2, [4, 3], 0.8)
  // legenda in fondo alle curve
  const lx = x0 + wv + 6
  const rowH = Math.min(14, bodyH / 3)
  const legendTop = topBody + Math.max(0, (bodyH - 3 * rowH) / 2)
  rows.forEach(([label, color, dash, lw], i) => {
    const y = legendTop + i * rowH + rowH / 2
    ctx.strokeStyle = color
    ctx.lineWidth = lw
    ctx.setLineDash(dash)
    ctx.beginPath()
    ctx.moveTo(lx, y)
    ctx.lineTo(lx + 10, y)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.font = sansFont(10)
    ctx.fillStyle = color
    ctx.textAlign = 'left'
    ctx.fillText(label, lx + 14, y + 3.5)
  })
  ctx.restore()
}

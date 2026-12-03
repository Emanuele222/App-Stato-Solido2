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
import { drawMathText, sansFont, useCanvasDraw, withAlpha, type CanvasSize } from '../../viz/canvas'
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
  const stripH = Math.max(66, Math.min(92, h * 0.3))
  const topH = h - stripH
  drawPlanes(ctx, w, topH, p)
  ctx.save()
  ctx.strokeStyle = TOKENS.line
  ctx.beginPath()
  ctx.moveTo(12, topH + 0.5)
  ctx.lineTo(w - 12, topH + 0.5)
  ctx.stroke()
  ctx.restore()
  const y0 = topH + 6
  const hh = stripH - 10
  const rulerW = Math.max(150, w * 0.4)
  const phasorW = Math.min(90, Math.max(64, hh + 8))
  drawRuler(ctx, 14, y0, rulerW - 20, hh, p)
  drawPhasors(ctx, 14 + rulerW, y0, phasorW - 10, hh, p)
  drawWaves(ctx, 14 + rulerW + phasorW, y0, w - (14 + rulerW + phasorW) - 14, hh, p)
}

// ─── piani e raggi ────────────────────────────────────────────────────────────

function drawPlanes(ctx: CanvasRenderingContext2D, w: number, hTop: number, p: BraggPlanesViewProps): void {
  const { thetaDeg, d, state, highlight } = p
  const yC = 10 + (hTop - 10) * 0.34
  // scala: fissa (d massimo in vista) finché l'interpiano supera NUMERICS.minPlanePx, poi cresce
  const sFixed = Math.max(6, Math.min((hTop - yC - 12) / (1.05 * D_MAX), w / (4.2 * D_MAX)))
  const maxDPx = Math.min(hTop - yC - 14, w / 4.2)
  const dPx = Math.min(maxDPx, Math.max(d * sFixed, NUMERICS.minPlanePx))
  const s = dPx / d
  const cx = w * 0.5
  const X = (q: Pt): number => cx + q.x * s
  const Y = (q: Pt): number => yC - q.y * s
  const g = braggGeometry(thetaDeg, d)
  const dsPx = d * Math.sin(thetaDeg * DEG) * s
  const compact = dPx < 60 || dsPx < 15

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
  const labelRay = (t: string, q: Pt): void => {
    const x = Math.max(16, X(q) + 4)
    const y = Math.max(16, Y(q) + 15)
    drawMathText(ctx, t, x, y, { size: 13, color: lamColor, backdrop: withAlpha(TOKENS.bg, 0.7) })
  }
  labelRay(str.planes.rayA, startA)
  labelRay(str.planes.rayB, startB)

  // angoli: θ fra il piano e il fascio incidente in C, 2θ fra prolungamento e diffuso
  const tc = thetaDeg * DEG
  const arcR = Math.max(20, Math.min(40, dPx * 0.6))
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
  const midIn = Math.PI + Math.max(tc, 10 * DEG) / 2
  drawMathText(ctx, 'θ', X(g.C) + Math.cos(midIn) * (arcR + 10), Y(g.C) + Math.sin(midIn) * (arcR + 10) + 4, {
    size: 13,
    color: thColor,
    align: 'center',
    backdrop: withAlpha(TOKENS.bg, 0.7)
  })
  drawMathText(ctx, '2θ', X(g.C) + arcR * 1.35 + 6, Y(g.C) - 4, {
    size: 12.5,
    color: thColor,
    align: 'left',
    backdrop: withAlpha(TOKENS.bg, 0.8)
  })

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

  // etichetta d a sinistra di CE (a destra c'è il 2θ)
  drawMathText(ctx, 'd', X(g.C) - 6, (Y(g.C) + Y(g.E)) / 2 + 4, {
    size: 13,
    color: hklColor,
    align: 'right',
    backdrop: withAlpha(TOKENS.bg, 0.8)
  })

  // lettere della figura (D ed F solo se c'è posto)
  const letter = (t: string, q: Pt, dx: number, dy: number): void => {
    drawMathText(ctx, t, X(q) + dx, Y(q) + dy, { size: 12, color: TOKENS.text, align: 'center', backdrop: withAlpha(TOKENS.bg, 0.75) })
  }
  letter('C', g.C, 0, -9)
  letter('E', g.E, 0, 17)
  if (!compact) {
    letter('D', g.D, -11, 4)
    letter('F', g.F, 11, 4)
  }

  // barra di scala 1 Å (la scala cresce quando d è piccola)
  const sbX = 14
  const sbY = hTop - 8
  ctx.save()
  ctx.fillStyle = withAlpha(TOKENS.bg, 0.8)
  ctx.fillRect(sbX - 3, sbY - 13, s + 34, 18)
  ctx.strokeStyle = TOKENS.muted
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(sbX, sbY - 3)
  ctx.lineTo(sbX, sbY)
  ctx.lineTo(sbX + s, sbY)
  ctx.lineTo(sbX + s, sbY - 3)
  ctx.stroke()
  ctx.font = sansFont(10.5)
  ctx.fillStyle = TOKENS.muted
  ctx.textAlign = 'left'
  ctx.fillText(str.planes.scaleBar, sbX + s + 5, sbY + 1)
  ctx.restore()
}

// ─── righello: 2d sinθ contro nλ ─────────────────────────────────────────────

function drawRuler(ctx: CanvasRenderingContext2D, x0: number, y0: number, width: number, height: number, p: BraggPlanesViewProps): void {
  const { d, lambda, state } = p
  const hklColor = QUANTITIES.hkl.color
  const max = 2 * d
  const x1 = x0 + width - 22
  const px = (v: number): number => x0 + (v / max) * (x1 - x0)
  const yBar = y0 + height * 0.55
  ctx.save()
  drawMathText(ctx, str.planes.rulerLabel, x0, y0 + 12, { size: 12, color: TOKENS.text, align: 'left' })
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
    if (x - 9 > labelRight) {
      const wl = drawMathText(ctx, label, x, yBar + 21, { size: 11, color: lamColor, align: 'center' })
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
  const boxTop = y0 + 18
  const boxH = height - 20
  const u = Math.min((width - 6) / N, boxH / 2)
  const ox = x0 + width / 2 - ((minX + maxX) / 2) * u
  const oy = boxTop + boxH / 2 - ((minY + maxY) / 2) * u
  const P = (q: { x: number; y: number }): [number, number] => [ox + q.x * u, oy + q.y * u]
  ctx.save()
  ctx.font = sansFont(11)
  ctx.fillStyle = TOKENS.textSoft
  ctx.textAlign = 'center'
  ctx.fillText(str.planes.phasorLabel, x0 + width / 2, y0 + 11)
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
  const legendW = 38
  const wv = Math.max(40, width - legendW)
  ctx.save()
  ctx.font = sansFont(11)
  ctx.fillStyle = TOKENS.textSoft
  ctx.textAlign = 'left'
  ctx.fillText(str.planes.wavesLabel, x0, y0 + 11)
  ctx.textAlign = 'right'
  ctx.fillStyle = absFrac < 0.04 ? sgColor : TOKENS.muted
  ctx.fillText(`${status} · ${formatNumber(state.phaseFrac, 2, { signed: true })} λ`, x0 + width, y0 + 11)
  const yMid = y0 + 18 + (height - 18) / 2
  const amp = Math.max(6, (height - 22) / 4.4)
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
  const rows: [string, string, number[], number][] = [
    [str.planes.legendA, lamColor, [], 1.2],
    [str.planes.legendB, lamColor, [4, 3], 1.2],
    [str.planes.legendSum, sgColor, [], 2.2]
  ]
  const rowH = Math.min(14, (height - 20) / 3)
  rows.forEach(([label, color, dash, lw], i) => {
    const y = y0 + 22 + i * rowH + rowH / 2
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
    ctx.fillText(label, lx + 13, y + 3.5)
  })
  ctx.restore()
}

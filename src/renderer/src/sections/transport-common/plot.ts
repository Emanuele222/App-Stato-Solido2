/**
 * Strumenti di disegno comuni ai grafici del capitolo «Modelli di trasporto»:
 * riquadro del grafico, mappe lineari e logaritmiche, assi con tacche e curve.
 * Colori solo dal tema (TOKENS e grandezze).
 */
import { formatNumber } from '../../ui/format'
import { TOKENS } from '../../ui/theme'
import { drawMathText, niceStep, sansFont } from '../../viz/canvas'

export interface PlotFrame {
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
  readonly xMin: number
  readonly xMax: number
  readonly yMin: number
  readonly yMax: number
  readonly yLog?: boolean
  readonly xLog?: boolean
}

export function frameX(f: PlotFrame, x: number): number {
  if (f.xLog) {
    const a = Math.log10(f.xMin)
    const b = Math.log10(f.xMax)
    return f.x0 + ((Math.log10(Math.max(x, f.xMin * 1e-6)) - a) / (b - a)) * (f.x1 - f.x0)
  }
  return f.x0 + ((x - f.xMin) / (f.xMax - f.xMin)) * (f.x1 - f.x0)
}

export function frameY(f: PlotFrame, y: number): number {
  if (f.yLog) {
    const a = Math.log10(f.yMin)
    const b = Math.log10(f.yMax)
    return f.y1 - ((Math.log10(Math.max(y, f.yMin * 1e-6)) - a) / (b - a)) * (f.y1 - f.y0)
  }
  return f.y1 - ((y - f.yMin) / (f.yMax - f.yMin)) * (f.y1 - f.y0)
}

export function invFrameX(f: PlotFrame, px: number): number {
  const u = (px - f.x0) / Math.max(1, f.x1 - f.x0)
  if (f.xLog) return Math.pow(10, Math.log10(f.xMin) + u * (Math.log10(f.xMax) - Math.log10(f.xMin)))
  return f.xMin + u * (f.xMax - f.xMin)
}

export interface AxisOptions {
  readonly xLabel?: string
  readonly yLabel?: string
  readonly xTicks?: number
  readonly yTicks?: number
  readonly xDigits?: number
  readonly yDigits?: number
  readonly grid?: boolean
  /** Etichette personalizzate sull'asse x (al posto delle tacche numeriche). */
  readonly xCustom?: readonly { readonly value: number; readonly label: string }[]
}

/** Assi, griglia leggera e tacche numeriche in formato italiano. */
export function drawAxes(ctx: CanvasRenderingContext2D, f: PlotFrame, opts: AxisOptions = {}): void {
  ctx.save()
  ctx.lineWidth = 1
  ctx.font = sansFont(10.5)
  ctx.fillStyle = TOKENS.muted
  // tacche y
  if (f.yLog) {
    const a = Math.ceil(Math.log10(f.yMin) - 1e-9)
    const b = Math.floor(Math.log10(f.yMax) + 1e-9)
    for (let p = a; p <= b; p++) {
      const y = frameY(f, Math.pow(10, p))
      gridLine(ctx, f.x0, y, f.x1, y, opts.grid !== false)
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      drawMathText(ctx, `10^{${p}}`, f.x0 - 5, y + 4, { size: 10.5, color: TOKENS.muted, align: 'right', italic: false })
    }
  } else {
    const step = niceStep(f.yMax - f.yMin, opts.yTicks ?? 4)
    const start = Math.ceil(f.yMin / step - 1e-9) * step
    for (let v = start; v <= f.yMax + step * 1e-6; v += step) {
      const y = frameY(f, v)
      gridLine(ctx, f.x0, y, f.x1, y, opts.grid !== false)
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.fillText(formatNumber(v, opts.yDigits ?? digitsFor(step)), f.x0 - 5, y)
    }
  }
  // tacche x
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  if (opts.xCustom) {
    for (const t of opts.xCustom) {
      const x = frameX(f, t.value)
      gridLine(ctx, x, f.y0, x, f.y1, opts.grid !== false)
      drawMathText(ctx, t.label, x, f.y1 + 15, { size: 11, color: TOKENS.muted, align: 'center' })
    }
  } else if (f.xLog) {
    const a = Math.ceil(Math.log10(f.xMin) - 1e-9)
    const b = Math.floor(Math.log10(f.xMax) + 1e-9)
    for (let p = a; p <= b; p++) {
      const x = frameX(f, Math.pow(10, p))
      gridLine(ctx, x, f.y0, x, f.y1, opts.grid !== false)
      drawMathText(ctx, `10^{${p}}`, x, f.y1 + 15, { size: 10.5, color: TOKENS.muted, align: 'center', italic: false })
    }
  } else {
    const step = niceStep(f.xMax - f.xMin, opts.xTicks ?? 5)
    const start = Math.ceil(f.xMin / step - 1e-9) * step
    for (let v = start; v <= f.xMax + step * 1e-6; v += step) {
      const x = frameX(f, v)
      gridLine(ctx, x, f.y0, x, f.y1, opts.grid !== false)
      ctx.fillStyle = TOKENS.muted
      ctx.fillText(formatNumber(v, opts.xDigits ?? digitsFor(step)), x, f.y1 + 5)
    }
  }
  // assi
  ctx.strokeStyle = TOKENS.lineStrong
  ctx.beginPath()
  ctx.moveTo(f.x0, f.y0)
  ctx.lineTo(f.x0, f.y1)
  ctx.lineTo(f.x1, f.y1)
  ctx.stroke()
  if (opts.xLabel) drawMathText(ctx, opts.xLabel, f.x1, f.y1 + 30, { size: 12, color: TOKENS.textSoft, align: 'right' })
  if (opts.yLabel) drawMathText(ctx, opts.yLabel, f.x0 + 4, f.y0 - 7, { size: 12, color: TOKENS.textSoft, align: 'left' })
  ctx.restore()
}

function gridLine(ctx: CanvasRenderingContext2D, xa: number, ya: number, xb: number, yb: number, show: boolean): void {
  if (!show) return
  ctx.strokeStyle = TOKENS.line
  ctx.globalAlpha = 0.6
  ctx.beginPath()
  ctx.moveTo(Math.round(xa) + 0.5, Math.round(ya) + 0.5)
  ctx.lineTo(Math.round(xb) + 0.5, Math.round(yb) + 0.5)
  ctx.stroke()
  ctx.globalAlpha = 1
}

function digitsFor(step: number): number {
  if (step >= 1) return 0
  return Math.min(4, Math.ceil(-Math.log10(step) - 1e-9))
}

/** Curva y(x) campionata, ritagliata al riquadro. */
export function drawCurve(
  ctx: CanvasRenderingContext2D,
  f: PlotFrame,
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  style: { color: string; width?: number; dash?: readonly number[]; alpha?: number }
): void {
  ctx.save()
  ctx.beginPath()
  ctx.rect(f.x0, f.y0 - 1, f.x1 - f.x0, f.y1 - f.y0 + 2)
  ctx.clip()
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.width ?? 2
  ctx.globalAlpha = style.alpha ?? 1
  ctx.setLineDash(style.dash ? [...style.dash] : [])
  ctx.lineJoin = 'round'
  ctx.beginPath()
  let started = false
  for (let i = 0; i < xs.length; i++) {
    const y = ys[i]
    if (!Number.isFinite(y)) {
      started = false
      continue
    }
    const px = frameX(f, xs[i])
    const py = frameY(f, y)
    if (!started) {
      ctx.moveTo(px, py)
      started = true
    } else ctx.lineTo(px, py)
  }
  ctx.stroke()
  ctx.restore()
}

/** Area sotto la curva fino a y = base. */
export function fillUnder(
  ctx: CanvasRenderingContext2D,
  f: PlotFrame,
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  color: string,
  alpha: number,
  base = 0
): void {
  if (xs.length < 2) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0)
  ctx.clip()
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(frameX(f, xs[0]), frameY(f, base))
  for (let i = 0; i < xs.length; i++) ctx.lineTo(frameX(f, xs[i]), frameY(f, ys[i]))
  ctx.lineTo(frameX(f, xs[xs.length - 1]), frameY(f, base))
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/** Freccia da (x0,y0) a (x1,y1) in pixel. */
export function drawArrow(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  width = 2,
  head = 8
): void {
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.hypot(dx, dy)
  if (len < 1) return
  const ux = dx / len
  const uy = dy / len
  const h = Math.min(head, len * 0.6)
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1 - ux * h * 0.6, y1 - uy * h * 0.6)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x1 - ux * h - uy * h * 0.5, y1 - uy * h + ux * h * 0.5)
  ctx.lineTo(x1 - ux * h + uy * h * 0.5, y1 - uy * h - ux * h * 0.5)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/** Riquadro standard: margini per tacche ed etichette. */
export function standardFrame(
  w: number,
  h: number,
  range: { xMin: number; xMax: number; yMin: number; yMax: number; xLog?: boolean; yLog?: boolean },
  pad: { l?: number; r?: number; t?: number; b?: number } = {}
): PlotFrame {
  return {
    x0: pad.l ?? 48,
    y0: pad.t ?? 22,
    x1: w - (pad.r ?? 14),
    y1: h - (pad.b ?? 34),
    ...range
  }
}

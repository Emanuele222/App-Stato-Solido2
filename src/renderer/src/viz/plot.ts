/**
 * Strumenti di disegno dei grafici dei capitoli «Cristallografia» e «Reticolo
 * reciproco e diffrazione» (incarico 18). Scritto nuovo sul modello di
 * `sections/transport-common/plot.ts`, che resta com'è.
 *
 * API per gli autori delle sezioni:
 * - `PlotFrame` (rettangolo in pixel + intervalli x, y), `standardFrame`, `frameX`, `frameY`,
 *   `invFrameX`, `invFrameY`, `clipToFrame`;
 * - `drawAxes` (tacche con `niceStep`, griglia leggera, etichette matematiche, tacche
 *   personalizzate, asse y senza numeri per le intensità «in unità arbitrarie»);
 * - `drawCurve`, `fillUnder`, `drawVLine`, `drawHLine`, `drawMarker`;
 * - `drawArrow` — l'unica freccia da usare d'ora in poi (ne esistono 4 copie nelle sezioni
 *   più vecchie, che restano dove sono);
 * - `drawStickPeaks` — picchi a bastoncino con etichetta hkl: pieni se osservati, tratteggiati
 *   con «×» se estinti, sottili se deboli, grigi per Kβ; restituisce le posizioni per l'hover;
 *   `nearestPeak` trova il picco sotto il cursore.
 * Usi previsti: diffrattogramma I(2θ), somma reticolare, f(sinθ/λ), spettro del tubo,
 * scansione θ:2θ. Per il componente React vedi `PlotCanvas.tsx`.
 * Colori solo dal tema: qui arrivano già risolti (stringhe #rrggbb di ui/theme.ts).
 */
import { formatNumber } from '../ui/format'
import { QUANTITIES, TOKENS } from '../ui/theme'
import { drawMathText, measureMathText, niceStep, sansFont, withAlpha, type RectBox } from './canvas'

export interface PlotFrame {
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
  readonly xMin: number
  readonly xMax: number
  readonly yMin: number
  readonly yMax: number
  readonly xLog?: boolean
  readonly yLog?: boolean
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

export function invFrameY(f: PlotFrame, py: number): number {
  const u = (f.y1 - py) / Math.max(1, f.y1 - f.y0)
  if (f.yLog) return Math.pow(10, Math.log10(f.yMin) + u * (Math.log10(f.yMax) - Math.log10(f.yMin)))
  return f.yMin + u * (f.yMax - f.yMin)
}

/** Riquadro standard: margini per tacche ed etichette (pixel CSS). */
export function standardFrame(
  w: number,
  h: number,
  range: { xMin: number; xMax: number; yMin: number; yMax: number; xLog?: boolean; yLog?: boolean },
  pad: { l?: number; r?: number; t?: number; b?: number } = {}
): PlotFrame {
  return {
    x0: pad.l ?? 48,
    y0: pad.t ?? 22,
    x1: Math.max((pad.l ?? 48) + 10, w - (pad.r ?? 14)),
    y1: Math.max((pad.t ?? 22) + 10, h - (pad.b ?? 34)),
    ...range
  }
}

/** Ritaglia il contesto al riquadro (con `extra` pixel di margine). Ricordarsi di `ctx.restore()`. */
export function clipToFrame(ctx: CanvasRenderingContext2D, f: PlotFrame, extra = 1): void {
  ctx.save()
  ctx.beginPath()
  ctx.rect(f.x0 - extra, f.y0 - extra, f.x1 - f.x0 + 2 * extra, f.y1 - f.y0 + 2 * extra)
  ctx.clip()
}

export interface AxisOptions {
  /** Etichetta dell'asse x (testo matematico: «2θ (°)», «sin θ/λ (Å^{−1})»). */
  readonly xLabel?: string
  readonly yLabel?: string
  readonly xTicks?: number
  readonly yTicks?: number
  readonly xDigits?: number
  readonly yDigits?: number
  /** Unità dopo il numero delle tacche x, es. «°». */
  readonly xUnit?: string
  readonly grid?: boolean
  /** false: asse y senza numeri (intensità in unità arbitrarie). */
  readonly yNumbers?: boolean
  /** Etichette personalizzate sull'asse x (al posto delle tacche numeriche). */
  readonly xCustom?: readonly { readonly value: number; readonly label: string }[]
  /** Colori di etichette e assi (default dal tema). */
  readonly xLabelColor?: string
  readonly yLabelColor?: string
}

/** Assi, griglia leggera e tacche numeriche in formato italiano. */
export function drawAxes(ctx: CanvasRenderingContext2D, f: PlotFrame, opts: AxisOptions = {}): void {
  ctx.save()
  ctx.lineWidth = 1
  ctx.font = sansFont(10.5)
  ctx.fillStyle = TOKENS.muted
  const grid = opts.grid !== false
  // tacche y
  if (f.yLog) {
    const a = Math.ceil(Math.log10(f.yMin) - 1e-9)
    const b = Math.floor(Math.log10(f.yMax) + 1e-9)
    for (let p = a; p <= b; p++) {
      const y = frameY(f, Math.pow(10, p))
      gridLine(ctx, f.x0, y, f.x1, y, grid)
      if (opts.yNumbers !== false)
        drawMathText(ctx, `10^{${p}}`, f.x0 - 5, y + 4, { size: 10.5, color: TOKENS.muted, align: 'right', italic: false })
    }
  } else {
    const step = niceStep(f.yMax - f.yMin, opts.yTicks ?? 4)
    const start = Math.ceil(f.yMin / step - 1e-9) * step
    for (let v = start; v <= f.yMax + step * 1e-6; v += step) {
      const y = frameY(f, v)
      gridLine(ctx, f.x0, y, f.x1, y, grid)
      if (opts.yNumbers !== false) {
        ctx.textAlign = 'right'
        ctx.textBaseline = 'middle'
        ctx.fillText(formatNumber(v, opts.yDigits ?? digitsFor(step)), f.x0 - 5, y)
      }
    }
  }
  // tacche x
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  if (opts.xCustom) {
    for (const t of opts.xCustom) {
      const x = frameX(f, t.value)
      gridLine(ctx, x, f.y0, x, f.y1, grid)
      drawMathText(ctx, t.label, x, f.y1 + 15, { size: 11, color: TOKENS.muted, align: 'center' })
    }
  } else if (f.xLog) {
    const a = Math.ceil(Math.log10(f.xMin) - 1e-9)
    const b = Math.floor(Math.log10(f.xMax) + 1e-9)
    for (let p = a; p <= b; p++) {
      const x = frameX(f, Math.pow(10, p))
      gridLine(ctx, x, f.y0, x, f.y1, grid)
      drawMathText(ctx, `10^{${p}}`, x, f.y1 + 15, { size: 10.5, color: TOKENS.muted, align: 'center', italic: false })
    }
  } else {
    const step = niceStep(f.xMax - f.xMin, opts.xTicks ?? 5)
    const start = Math.ceil(f.xMin / step - 1e-9) * step
    for (let v = start; v <= f.xMax + step * 1e-6; v += step) {
      const x = frameX(f, v)
      gridLine(ctx, x, f.y0, x, f.y1, grid)
      ctx.fillStyle = TOKENS.muted
      ctx.fillText(formatNumber(v, opts.xDigits ?? digitsFor(step)) + (opts.xUnit ?? ''), x, f.y1 + 5)
    }
  }
  // assi
  ctx.strokeStyle = TOKENS.lineStrong
  ctx.beginPath()
  ctx.moveTo(f.x0 + 0.5, f.y0)
  ctx.lineTo(f.x0 + 0.5, f.y1 + 0.5)
  ctx.lineTo(f.x1, f.y1 + 0.5)
  ctx.stroke()
  if (opts.xLabel)
    drawMathText(ctx, opts.xLabel, f.x1, f.y1 + 30, { size: 12, color: opts.xLabelColor ?? TOKENS.textSoft, align: 'right' })
  if (opts.yLabel)
    drawMathText(ctx, opts.yLabel, f.x0 + 4, f.y0 - 7, { size: 12, color: opts.yLabelColor ?? TOKENS.textSoft, align: 'left' })
  ctx.restore()
}

function gridLine(ctx: CanvasRenderingContext2D, xa: number, ya: number, xb: number, yb: number, show: boolean): void {
  if (!show) return
  ctx.save()
  ctx.strokeStyle = TOKENS.line
  ctx.globalAlpha = 0.6
  ctx.beginPath()
  ctx.moveTo(Math.round(xa) + 0.5, Math.round(ya) + 0.5)
  ctx.lineTo(Math.round(xb) + 0.5, Math.round(yb) + 0.5)
  ctx.stroke()
  ctx.restore()
}

function digitsFor(step: number): number {
  if (step >= 1) return 0
  return Math.min(4, Math.ceil(-Math.log10(step) - 1e-9))
}

export interface CurveStyle {
  readonly color: string
  readonly width?: number
  readonly dash?: readonly number[]
  readonly alpha?: number
}

/** Curva y(x) campionata, ritagliata al riquadro; i valori non finiti spezzano la curva. */
export function drawCurve(
  ctx: CanvasRenderingContext2D,
  f: PlotFrame,
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  style: CurveStyle
): void {
  clipToFrame(ctx, f)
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
  clipToFrame(ctx, f, 0)
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(frameX(f, xs[0]), frameY(f, base))
  for (let i = 0; i < xs.length; i++) {
    const y = Number.isFinite(ys[i]) ? ys[i] : base
    ctx.lineTo(frameX(f, xs[i]), frameY(f, y))
  }
  ctx.lineTo(frameX(f, xs[xs.length - 1]), frameY(f, base))
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/** Linea verticale a x (unità del grafico) per tutta l'altezza del riquadro. */
export function drawVLine(ctx: CanvasRenderingContext2D, f: PlotFrame, x: number, style: CurveStyle): void {
  const px = Math.round(frameX(f, x)) + 0.5
  if (px < f.x0 - 1 || px > f.x1 + 1) return
  ctx.save()
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.width ?? 1
  ctx.globalAlpha = style.alpha ?? 1
  ctx.setLineDash(style.dash ? [...style.dash] : [])
  ctx.beginPath()
  ctx.moveTo(px, f.y0)
  ctx.lineTo(px, f.y1)
  ctx.stroke()
  ctx.restore()
}

/** Linea orizzontale a y (unità del grafico) per tutta la larghezza del riquadro. */
export function drawHLine(ctx: CanvasRenderingContext2D, f: PlotFrame, y: number, style: CurveStyle): void {
  const py = Math.round(frameY(f, y)) + 0.5
  if (py < f.y0 - 1 || py > f.y1 + 1) return
  ctx.save()
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.width ?? 1
  ctx.globalAlpha = style.alpha ?? 1
  ctx.setLineDash(style.dash ? [...style.dash] : [])
  ctx.beginPath()
  ctx.moveTo(f.x0, py)
  ctx.lineTo(f.x1, py)
  ctx.stroke()
  ctx.restore()
}

/** Pallino (pieno o vuoto) in coordinate del grafico. */
export function drawMarker(
  ctx: CanvasRenderingContext2D,
  f: PlotFrame,
  x: number,
  y: number,
  style: { color: string; radius?: number; hollow?: boolean }
): void {
  const px = frameX(f, x)
  const py = frameY(f, y)
  ctx.save()
  ctx.beginPath()
  ctx.arc(px, py, style.radius ?? 4, 0, 2 * Math.PI)
  if (style.hollow) {
    ctx.fillStyle = TOKENS.bg
    ctx.fill()
    ctx.strokeStyle = style.color
    ctx.lineWidth = 1.5
    ctx.stroke()
  } else {
    ctx.fillStyle = style.color
    ctx.fill()
  }
  ctx.restore()
}

export interface ArrowStyle {
  readonly color: string
  /** Spessore del fusto (px, default 2). */
  readonly width?: number
  /** Lunghezza della punta (px, default 8; al massimo il 60 % della freccia). */
  readonly head?: number
  readonly dash?: readonly number[]
  readonly alpha?: number
}

/**
 * Freccia da (x0, y0) a (x1, y1) in pixel, con punta triangolare piena. È l'unica
 * freccia comune: le sezioni nuove usano questa.
 */
export function drawArrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, style: ArrowStyle): void {
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.hypot(dx, dy)
  if (len < 1) return
  const ux = dx / len
  const uy = dy / len
  const h = Math.min(style.head ?? 8, len * 0.6)
  ctx.save()
  ctx.globalAlpha = style.alpha ?? 1
  ctx.strokeStyle = style.color
  ctx.fillStyle = style.color
  ctx.lineWidth = style.width ?? 2
  ctx.lineCap = 'round'
  ctx.setLineDash(style.dash ? [...style.dash] : [])
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1 - ux * h * 0.6, y1 - uy * h * 0.6)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x1 - ux * h - uy * h * 0.5, y1 - uy * h + ux * h * 0.5)
  ctx.lineTo(x1 - ux * h + uy * h * 0.5, y1 - uy * h - ux * h * 0.5)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

// ─── Picchi a bastoncino ─────────────────────────────────────────────────────

/** observed: picco visto; extinct: S_G = 0 (tratteggiato, «×»); weak: ∝ (f_A − f_B)²; kbeta: riga Kβ (grigia). */
export type PeakState = 'observed' | 'extinct' | 'weak' | 'kbeta'

export interface StickPeak {
  /** Identificatore stabile (per hover e selezione). */
  readonly id: string
  /** Posizione sull'asse x (di solito 2θ in gradi). */
  readonly x: number
  /** Altezza nelle unità dell'asse y (ignorata per gli estinti). */
  readonly height: number
  readonly state: PeakState
  /** Etichetta, es. «111», «511/333», «111β», «1̄02». */
  readonly label?: string
}

export interface StickPeaksOptions {
  /** Colore dei picchi osservati e deboli (default: S_G). */
  readonly color?: string
  /** Altezza (unità y) del bastoncino tratteggiato degli estinti (default 45 % di yMax). */
  readonly extinctHeight?: number
  /** Id del picco evidenziato (hover o selezione). */
  readonly highlightId?: string | null
  /** Etichette ruotate di 90° (default, come nella figura della dispensa) o orizzontali. */
  readonly labelOrientation?: 'vertical' | 'horizontal'
  /** Dimensione del testo delle etichette (px, default 10.5). */
  readonly labelSize?: number
  /** Spessore dei picchi osservati (px, default 2). */
  readonly width?: number
  /** Opacità complessiva (per le dissolvenze). */
  readonly alpha?: number
}

/** Posizione disegnata di un picco: utile per l'hover e per le etichette della sezione. */
export interface DrawnPeak {
  readonly id: string
  readonly px: number
  readonly pyTop: number
  readonly labelBox: RectBox | null
}

/**
 * Picchi a bastoncino con etichetta hkl, sempre sopra il bastoncino (gli estinti sopra la
 * «×»: sotto l'asse ci sono le tacche); le etichette orizzontali salgono di riga se si
 * sovrappongono.
 */
export function drawStickPeaks(
  ctx: CanvasRenderingContext2D,
  f: PlotFrame,
  peaks: readonly StickPeak[],
  opts: StickPeaksOptions = {}
): DrawnPeak[] {
  const color = opts.color ?? QUANTITIES.SG.color
  const size = opts.labelSize ?? 10.5
  const vertical = (opts.labelOrientation ?? 'vertical') === 'vertical'
  const extinctH = opts.extinctHeight ?? f.yMin + 0.45 * (f.yMax - f.yMin)
  const out: DrawnPeak[] = []
  const occupied: RectBox[] = []
  const base = f.y1
  ctx.save()
  ctx.globalAlpha = opts.alpha ?? 1
  // prima estinti e Kβ, poi osservati sopra
  const order = [...peaks].sort((p, q) => rank(p.state) - rank(q.state))
  for (const p of order) {
    const px = Math.round(frameX(f, p.x)) + 0.5
    if (px < f.x0 - 0.5 || px > f.x1 + 0.5) continue
    const hl = opts.highlightId === p.id
    const h = p.state === 'extinct' ? extinctH : p.height
    const pyTop = Math.max(f.y0, frameY(f, h))
    let stroke = color
    let width = opts.width ?? 2
    let dash: number[] = []
    let labelColor = color
    if (p.state === 'extinct') {
      stroke = TOKENS.dim
      width = 1.25
      dash = [3, 3]
      labelColor = TOKENS.muted
    } else if (p.state === 'weak') {
      width = 1.25
      stroke = withAlpha(color, 0.75)
    } else if (p.state === 'kbeta') {
      stroke = TOKENS.muted
      width = 1.25
      labelColor = TOKENS.muted
    }
    if (hl) width += 1
    ctx.save()
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.setLineDash(dash)
    ctx.beginPath()
    ctx.moveTo(px, base)
    ctx.lineTo(px, pyTop)
    ctx.stroke()
    ctx.restore()
    if (p.state === 'extinct') {
      // «×» in cima al bastoncino tratteggiato
      ctx.save()
      ctx.strokeStyle = TOKENS.muted
      ctx.lineWidth = 1.25
      ctx.beginPath()
      ctx.moveTo(px - 3.5, pyTop - 7.5)
      ctx.lineTo(px + 3.5, pyTop - 0.5)
      ctx.moveTo(px + 3.5, pyTop - 7.5)
      ctx.lineTo(px - 3.5, pyTop - 0.5)
      ctx.stroke()
      ctx.restore()
    }
    let labelBox: RectBox | null = null
    if (p.label) {
      // sopra il bastoncino (sopra la «×» per gli estinti): sotto l'asse ci sono le tacche di 2θ
      const top = pyTop - (p.state === 'extinct' ? 11 : 4)
      labelBox = vertical
        ? drawVerticalLabel(ctx, p.label, px, top, false, size, hl ? TOKENS.text : labelColor)
        : drawHorizontalLabel(ctx, p.label, px, top, false, size, hl ? TOKENS.text : labelColor, occupied, f)
    }
    out.push({ id: p.id, px, pyTop, labelBox })
  }
  ctx.restore()
  return out
}

function rank(s: PeakState): number {
  return s === 'extinct' ? 0 : s === 'kbeta' ? 1 : s === 'weak' ? 2 : 3
}

/** Etichetta ruotata di 90° che parte da (x, y) e va verso l'alto (o verso il basso se `below`). */
function drawVerticalLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  below: boolean,
  size: number,
  color: string
): RectBox {
  const w = measureMathText(ctx, text, size, false)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-Math.PI / 2)
  // dopo la rotazione l'asse x del testo punta verso l'alto dello schermo
  drawMathText(ctx, text, below ? -w : 0, size * 0.35, { size, color, align: 'left', italic: false })
  ctx.restore()
  return below
    ? { x0: x - size * 0.6, y0: y, x1: x + size * 0.6, y1: y + w }
    : { x0: x - size * 0.6, y0: y - w, x1: x + size * 0.6, y1: y }
}

function drawHorizontalLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  below: boolean,
  size: number,
  color: string,
  occupied: RectBox[],
  f: PlotFrame
): RectBox {
  const w = measureMathText(ctx, text, size, false)
  const hgt = size * 1.2
  let x0 = Math.max(f.x0, Math.min(f.x1 - w, x - w / 2))
  let box: RectBox = below ? { x0, y0: y, x1: x0 + w, y1: y + hgt } : { x0, y0: y - hgt, x1: x0 + w, y1: y }
  for (let row = 0; row < 4; row++) {
    const hit = occupied.some((o) => !(box.x1 + 2 <= o.x0 || o.x1 + 2 <= box.x0 || box.y1 <= o.y0 || o.y1 <= box.y0))
    if (!hit) break
    const dy = below ? hgt : -hgt
    box = { x0: box.x0, y0: box.y0 + dy, x1: box.x1, y1: box.y1 + dy }
  }
  x0 = box.x0
  drawMathText(ctx, text, x0, box.y1 - size * 0.25, { size, color, align: 'left', italic: false })
  occupied.push(box)
  return box
}

/** Il picco più vicino al cursore entro `tolPx` (asse x), o null. */
export function nearestPeak(drawn: readonly DrawnPeak[], px: number, py: number, tolPx = 6): DrawnPeak | null {
  let best: DrawnPeak | null = null
  let bestD = Infinity
  for (const d of drawn) {
    let dist = Math.abs(d.px - px)
    if (d.labelBox && px >= d.labelBox.x0 && px <= d.labelBox.x1 && py >= d.labelBox.y0 && py <= d.labelBox.y1) dist = 0
    if (dist <= tolPx && dist < bestD) {
      best = d
      bestD = dist
    }
  }
  return best
}

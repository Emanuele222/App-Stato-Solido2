/**
 * Vista 2 — «Scansione θ:2θ»: intensità della famiglia di piani in funzione di 2θ, dalla
 * somma reticolare di `physics/diffraction.ts` (sin²(Nₚ φ/2)/sin²(φ/2), φ = 2π·2d sinθ/λ).
 * Asse y fisso (fino a Nₚ,max²), così si vede l'altezza crescere come Nₚ² e la larghezza
 * calare come 1/Nₚ; al cambio di Nₚ la curva passa per interpolazione fra le due somme.
 * Oltre l'ultimo ordine ammesso la curva è sfumata (la risalita verso 180° non è un picco).
 */
import { useMemo, useRef, type JSX } from 'react'
import { formatNumber } from '../../ui/format'
import { QUANTITIES, TOKENS, type QuantityId } from '../../ui/theme'
import { drawMathText, measureMathText, withAlpha } from '../../viz/canvas'
import { PlotCanvas } from '../../viz/PlotCanvas'
import {
  drawAxes,
  drawCurve,
  drawHLine,
  drawMarker,
  drawVLine,
  fillUnder,
  frameX,
  frameY,
  invFrameX,
  standardFrame,
  type PlotFrame
} from '../../viz/plot'
import { PLANES } from './manifest'
import { formatHkl, scanCurve, type BraggState, type OrdersInfo, type ScanCurve } from './model'
import { strings as s } from './strings'

const Y_MAX = PLANES.max * PLANES.max * 1.12

export interface ScanViewProps {
  readonly thetaDeg: number
  readonly d: number
  readonly lambda: number
  /** Numero di piani mostrato (interpolato durante la transizione). */
  readonly planes: number
  readonly state: BraggState
  readonly orders: OrdersInfo
  readonly highlight: QuantityId | null
  readonly onPickTheta: (thetaDeg: number) => void
}

function blend(a: ScanCurve, b: ScanCurve, t: number): Float64Array {
  const y = new Float64Array(a.y.length)
  for (let i = 0; i < y.length; i++) y[i] = a.y[i] + (b.y[i] - a.y[i]) * t
  return y
}

export function ScanView(p: ScanViewProps): JSX.Element {
  const lo = Math.floor(p.planes)
  const hi = Math.ceil(p.planes)
  const curveLo = useMemo(() => scanCurve(p.d, p.lambda, lo), [p.d, p.lambda, lo])
  const curveHi = useMemo(() => (hi === lo ? curveLo : scanCurve(p.d, p.lambda, hi)), [p.d, p.lambda, hi, lo, curveLo])
  const ys = hi === lo ? curveLo.y : blend(curveLo, curveHi, p.planes - lo)
  const xs = curveLo.x
  const frameRef = useRef<PlotFrame | null>(null)
  const sg = QUANTITIES.SG.color
  const th = QUANTITIES.braggAngle.color

  // 2θ oltre il quale l'ordine più vicino non esiste (n > nMax): curva sfumata
  const nMax = p.orders.orders.length
  const fadeFrom = (() => {
    const r = (nMax + 0.5) * p.lambda / (2 * p.d)
    return r >= 1 ? 181 : (2 * Math.asin(r) * 180) / Math.PI
  })()

  return (
    <PlotCanvas
      ariaLabel={s.scan.aria}
      minHeight={150}
      draw={(ctx, size) => {
        const f = standardFrame(size.w, size.h, { xMin: 0, xMax: 180, yMin: 0, yMax: Y_MAX }, { l: 44, b: 36, t: 30, r: 16 })
        frameRef.current = f
        drawAxes(ctx, f, { xLabel: s.scan.xLabel, yLabel: undefined, xUnit: '°', xTicks: 9, yTicks: 3, xLabelColor: th })
        drawMathText(ctx, s.scan.yLabel, 6, f.y0 - 17, { size: 12, color: sg, align: 'left' })
        // curva: parte ammessa piena, oltre l'ultimo ordine sfumata
        const iFade = xs.findIndex((x) => x > fadeFrom)
        const cut = iFade < 0 ? xs.length : iFade
        const hlSG = p.highlight === 'SG'
        const xa = xs.subarray(0, cut + 1)
        const ya = ys.subarray(0, cut + 1)
        fillUnder(ctx, f, xa, ya, sg, 0.12)
        drawCurve(ctx, f, xa, ya, { color: sg, width: hlSG ? 2.4 : 1.6 })
        if (cut < xs.length - 1) drawCurve(ctx, f, xs.subarray(cut), ys.subarray(cut), { color: sg, width: 1.2, alpha: 0.3, dash: [3, 3] })
        // piani indipendenti: I = Nₚ, etichetta a sinistra dopo la coda dell'ordine zero
        drawHLine(ctx, f, p.planes, { color: TOKENS.muted, dash: [3, 4], alpha: 0.8 })
        let iTail = 1
        while (iTail < ys.length - 1 && ys[iTail] > p.planes) iTail++
        drawMathText(ctx, s.scan.incoherent, Math.min(f.x1 - 140, frameX(f, xs[iTail]) + 6), frameY(f, p.planes) - 5, {
          size: 10.5,
          color: TOKENS.muted,
          align: 'left',
          italic: false,
          backdrop: withAlpha(TOKENS.bg, 0.7)
        })
        // ordine zero, accanto al suo picco
        const peakY = p.planes * p.planes
        drawMathText(ctx, s.scan.zeroOrder, f.x0 + 6, frameY(f, peakY) + 12, { size: 10.5, color: TOKENS.dim, align: 'left', italic: false })
        // cursore (tratteggiato) con targhetta sopra il grafico
        const tt = 2 * p.thetaDeg
        const xc = frameX(f, tt)
        drawVLine(ctx, f, tt, { color: th, width: p.highlight === 'braggAngle' ? 2 : 1.25, dash: [4, 3], alpha: 0.85 })
        drawMarker(ctx, f, tt, Math.min(Y_MAX, p.state.intensity), { color: p.state.lit ? sg : th, radius: 4.5, hollow: !p.state.lit })
        const tag = `2θ = ${formatNumber(tt, 2)}°`
        const tw = measureMathText(ctx, tag, 11, false)
        const tagX = Math.min(f.x1 - tw / 2 - 2, Math.max(f.x0 + tw / 2 + 2, xc))
        drawMathText(ctx, tag, tagX, f.y0 - 4, { size: 11, color: th, align: 'center', italic: false, backdrop: withAlpha(TOKENS.bg, 0.9) })
        // etichette degli ordini: di lato quando il cursore è vicino
        const pxs = p.orders.orders.map((o) => frameX(f, o.twoThetaDeg))
        const minGap = pxs.reduce((m, x, i) => (i ? Math.min(m, x - pxs[i - 1]) : m), Infinity)
        const yLab = Math.max(f.y0 + 12, frameY(f, peakY) - 6)
        p.orders.orders.forEach((o, i) => {
          const x = pxs[i]
          const lit = p.state.lit && p.state.nearestN === o.n
          const label =
            minGap > 78
              ? `n = ${o.n}${o.reflection ? ' · ' + formatHkl(o.reflection) : ''}`
              : minGap > 28
                ? `n = ${o.n}`
                : String(o.n)
          const lw = measureMathText(ctx, label, 11, false)
          let align: 'left' | 'center' | 'right' = 'center'
          let lx = x
          if (Math.abs(xc - x) < lw / 2 + 8) {
            // il cursore è sopra il picco: l'etichetta va dalla parte opposta
            if (xc >= x) {
              align = 'right'
              lx = x - 6
            } else {
              align = 'left'
              lx = x + 6
            }
          }
          if (align === 'center') lx = Math.min(f.x1 - lw / 2, Math.max(f.x0 + lw / 2, x))
          drawMathText(ctx, label, lx, yLab, {
            size: 11,
            color: lit ? TOKENS.text : sg,
            align,
            italic: false,
            backdrop: withAlpha(TOKENS.bg, 0.75)
          })
        })
      }}
      onPointerDown={(x) => {
        const f = frameRef.current
        if (!f || x < f.x0 || x > f.x1) return
        const tt = invFrameX(f, x)
        let target = tt / 2
        for (const o of p.orders.orders) if (Math.abs(o.twoThetaDeg - tt) < 2) target = o.thetaDeg
        p.onPickTheta(target)
      }}
    />
  )
}

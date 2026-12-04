/**
 * Vista 2 — «Scansione θ:2θ»: intensità della famiglia di piani in funzione di 2θ, dalla
 * somma reticolare di `physics/diffraction.ts` (sin²(Nₚ φ/2)/sin²(φ/2), φ = 2π·2d sinθ/λ).
 * Asse y fisso (fino a Nₚ,max²), così si vede l'altezza crescere come Nₚ² e la larghezza
 * calare come 1/Nₚ; al cambio di Nₚ la curva passa per interpolazione fra le due somme.
 * Oltre l'ultimo ordine ammesso la curva è sfumata (la risalita verso 180° non è un picco).
 */
import { useMemo, useRef, type JSX } from 'react'
import { latticeSum1D } from '../../physics/diffraction'
import { formatNumber } from '../../ui/format'
import { QUANTITIES, TOKENS, type QuantityId } from '../../ui/theme'
import { boxesOverlap, drawMathText, measureMathText, withAlpha, type RectBox } from '../../viz/canvas'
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

const DEG = Math.PI / 180
const Y_MAX = PLANES.max * PLANES.max * 1.2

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

function labelBox(x0: number, baseY: number, w: number, size: number): RectBox {
  return { x0: x0 - 2, y0: baseY - size * 0.9, x1: x0 + w + 2, y1: baseY + size * 0.3 }
}

export function ScanView(p: ScanViewProps): JSX.Element {
  const planes = Math.min(PLANES.max, Math.max(PLANES.min, p.planes))
  const lo = Math.floor(planes)
  const hi = Math.ceil(planes)
  const frac = planes - lo
  const curveLo = useMemo(() => scanCurve(p.d, p.lambda, lo), [p.d, p.lambda, lo])
  const curveHi = useMemo(() => (hi === lo ? curveLo : scanCurve(p.d, p.lambda, hi)), [p.d, p.lambda, hi, lo, curveLo])
  const ys = hi === lo ? curveLo.y : blend(curveLo, curveHi, frac)
  const xs = curveLo.x
  const frameRef = useRef<PlotFrame | null>(null)
  const sg = QUANTITIES.SG.color
  const th = QUANTITIES.braggAngle.color

  // 2θ oltre il quale l'ordine più vicino non esiste (n > nMax): curva sfumata
  const nMax = p.orders.orders.length
  const fadeFrom = (() => {
    const r = ((nMax + 0.5) * p.lambda) / (2 * p.d)
    return r >= 1 ? 181 : (2 * Math.asin(r) * 180) / Math.PI
  })()

  return (
    <PlotCanvas
      ariaLabel={s.scan.aria}
      minHeight={150}
      draw={(ctx, size) => {
        const f = standardFrame(size.w, size.h, { xMin: 0, xMax: 180, yMin: 0, yMax: Y_MAX }, { l: 44, b: 36, t: 34, r: 16 })
        frameRef.current = f
        drawAxes(ctx, f, { xLabel: s.scan.xLabel, yLabel: undefined, xUnit: '°', xTicks: 9, yTicks: 3, xLabelColor: th })
        drawMathText(ctx, s.scan.yLabel, 6, f.y0 - 22, { size: 12, color: sg, align: 'left' })

        // curva: parte ammessa piena, oltre l'ultimo ordine sfumata
        const iFade = xs.findIndex((x) => x > fadeFrom)
        const cut = iFade < 0 ? xs.length : iFade
        const hlSG = p.highlight === 'SG'
        const xa = xs.subarray(0, cut + 1)
        const ya = ys.subarray(0, cut + 1)
        fillUnder(ctx, f, xa, ya, sg, 0.12)
        drawCurve(ctx, f, xa, ya, { color: sg, width: hlSG ? 2.4 : 1.6 })
        if (cut < xs.length - 1) drawCurve(ctx, f, xs.subarray(cut), ys.subarray(cut), { color: sg, width: 1.2, alpha: 0.3, dash: [3, 3] })

        // linea orizzontale Nₚ (piani indipendenti)
        drawHLine(ctx, f, planes, { color: TOKENS.muted, dash: [3, 4], alpha: 0.8 })

        // cursore (tratteggiato) + pallino esattamente sulla curva interpolata + targhetta sopra il grafico
        const tt = 2 * p.thetaDeg
        const xc = frameX(f, tt)
        const phi = (2 * Math.PI * 2 * p.d * Math.sin(p.thetaDeg * DEG)) / p.lambda
        const iLo = latticeSum1D(lo, phi)
        const markerY = hi === lo ? iLo : iLo + (latticeSum1D(hi, phi) - iLo) * frac
        const peakY = hi === lo ? planes * planes : lo * lo + (hi * hi - lo * lo) * frac

        drawVLine(ctx, f, tt, { color: th, width: p.highlight === 'braggAngle' ? 2 : 1.25, dash: [4, 3], alpha: 0.85 })
        drawMarker(ctx, f, tt, Math.min(Y_MAX, markerY), { color: p.state.lit ? sg : th, radius: 4.5, hollow: !p.state.lit })

        const tag = `2θ = ${formatNumber(tt, 2)}°`
        const tw = measureMathText(ctx, tag, 11, false)
        const tagX0 = Math.min(f.x1 - tw - 2, Math.max(f.x0 + 2, xc - tw / 2))
        drawMathText(ctx, tag, tagX0, f.y0 - 4, { size: 11, color: th, align: 'left', italic: false, backdrop: withAlpha(TOKENS.bg, 0.9) })

        const occupied: RectBox[] = []
        const yMinBase = f.y0 + 12
        const yMaxBase = f.y1 - 8

        // ordine zero: accanto al picco se alto, oppure sopra il picco dentro il riquadro (mai sotto f.y1)
        const peakPy = frameY(f, peakY)
        const zeroW = measureMathText(ctx, s.scan.zeroOrder, 10.5, false)
        const zeroBeside = peakPy + 12 <= yMaxBase
        const zeroX0 = zeroBeside ? f.x0 + 6 : f.x0 + 4
        const zeroY = zeroBeside ? peakPy + 12 : Math.min(yMaxBase, Math.max(yMinBase, peakPy - 6))
        drawMathText(ctx, s.scan.zeroOrder, zeroX0, zeroY, {
          size: 10.5,
          color: TOKENS.dim,
          align: 'left',
          italic: false,
          backdrop: withAlpha(TOKENS.bg, 0.7)
        })
        const zeroBox = labelBox(zeroX0, zeroY, zeroW, 10.5)
        occupied.push(zeroBox)

        // etichette degli ordini: formato proporzionato alla distanza, evitando cursore, bordi ed etichette vicine
        const pxs = p.orders.orders.map((o) => frameX(f, o.twoThetaDeg))
        const minGap = pxs.reduce((m, x, i) => (i ? Math.min(m, x - pxs[i - 1]) : m), Infinity)
        const longTexts = p.orders.orders.map((o) => `n = ${o.n}${o.reflection ? ' · ' + formatHkl(o.reflection) : ''}`)
        const medTexts = p.orders.orders.map((o) => `n = ${o.n}`)
        const maxLongW = longTexts.reduce((m, t) => Math.max(m, measureMathText(ctx, t, 11, false)), 0)
        const maxMedW = medTexts.reduce((m, t) => Math.max(m, measureMathText(ctx, t, 11, false)), 0)
        const formatMode = minGap > maxLongW + 14 ? 'long' : minGap > maxMedW + 6 ? 'med' : 'short'
        const yLab = Math.min(yMaxBase, Math.max(yMinBase, peakPy - 6))
        const yStep = 14

        const yCandidates: number[] = [yLab]
        for (let k = 1; yLab - k * yStep >= yMinBase; k++) yCandidates.push(yLab - k * yStep)
        for (let k = 1; yLab + k * yStep <= yMaxBase; k++) yCandidates.push(yLab + k * yStep)

        p.orders.orders.forEach((o, i) => {
          const x = pxs[i]
          const lit = p.state.lit && p.state.nearestN === o.n
          const label = formatMode === 'long' ? longTexts[i] : formatMode === 'med' ? medTexts[i] : String(o.n)
          const lw = measureMathText(ctx, label, 11, false)
          const clampX = (raw: number): number => Math.max(f.x0 + 2, Math.min(f.x1 - lw - 2, raw))
          const nearCursor = Math.abs(xc - x) < lw / 2 + 8
          const rawXs = nearCursor
            ? xc >= x
              ? [x - 6 - lw, x + 6, x - lw / 2]
              : [x + 6, x - 6 - lw, x - lw / 2]
            : [x - lw / 2, x - 6 - lw, x + 6]
          const xCandidates = [...new Set(rawXs.map(clampX))]

          let bestX = xCandidates[0]
          let bestY = yCandidates[0]
          let bestScore = Infinity
          for (const cy of yCandidates) {
            for (let xi = 0; xi < xCandidates.length; xi++) {
              const cx0 = xCandidates[xi]
              const box = labelBox(cx0, cy, lw, 11)
              let score = xi * 5 + Math.abs(cy - yLab) * 0.5 + (cy > yLab ? 2 : 0)
              if (occupied.some((occ) => boxesOverlap(box, occ, 2))) score += 1000
              if (nearCursor && xc >= box.x0 - 2 && xc <= box.x1 + 2) score += 25
              if (score < bestScore) {
                bestScore = score
                bestX = cx0
                bestY = cy
              }
            }
          }

          drawMathText(ctx, label, bestX, bestY, {
            size: 11,
            color: lit ? TOKENS.text : sg,
            align: 'left',
            italic: false,
            backdrop: withAlpha(TOKENS.bg, 0.75)
          })
          occupied.push(labelBox(bestX, bestY, lw, 11))
        })

        // piani indipendenti: I = Nₚ, a sinistra dopo la coda dell'ordine zero (o sopra se i picchi sono bassi)
        let iTail = 1
        while (iTail < ys.length - 1 && ys[iTail] > planes) iTail++
        const incW = measureMathText(ctx, s.scan.incoherent, 10.5, false)
        const incYBase = Math.min(f.y1 - 6, Math.max(yMinBase, frameY(f, planes) - 5))
        const incXRaw = Math.min(f.x1 - incW - 4, Math.max(f.x0 + 6, frameX(f, xs[iTail]) + 6))
        const incXCands = [...new Set([incXRaw, Math.min(f.x1 - incW - 4, zeroBox.x1 + 6)])]
        let incX = incXRaw
        let incY = incYBase
        let foundInc = false
        for (let step = 0; !foundInc && incYBase - step * yStep >= yMinBase; step++) {
          const cy = incYBase - step * yStep
          for (const cx0 of incXCands) {
            const box = labelBox(cx0, cy, incW, 10.5)
            if (!occupied.some((occ) => boxesOverlap(box, occ, 2))) {
              incX = cx0
              incY = cy
              foundInc = true
              break
            }
          }
        }
        drawMathText(ctx, s.scan.incoherent, incX, incY, {
          size: 10.5,
          color: TOKENS.muted,
          align: 'left',
          italic: false,
          backdrop: withAlpha(TOKENS.bg, 0.75)
        })
        occupied.push(labelBox(incX, incY, incW, 10.5))

        // nota oltre l'ultimo ordine ammesso (quando il tratto sfumato verso 180° è visibile)
        if (cut < xs.length - 1) {
          const fadeStartX = frameX(f, xs[cut])
          const bw = measureMathText(ctx, s.scan.beyond, 10, false)
          if (f.x1 - fadeStartX >= Math.min(bw * 0.7, 50)) {
            let fadeMaxY = 0
            for (let i = cut; i < ys.length; i++) if (ys[i] > fadeMaxY) fadeMaxY = ys[i]
            const bx0 = Math.max(f.x0 + 4, f.x1 - bw - 4)
            const byBase = Math.max(yMinBase, Math.min(yMaxBase, frameY(f, fadeMaxY) - 6))
            const byCands = [byBase]
            for (let k = 1; byBase - k * 13 >= yMinBase; k++) byCands.push(byBase - k * 13)
            for (const cy of byCands) {
              const box = labelBox(bx0, cy, bw, 10)
              if (!occupied.some((occ) => boxesOverlap(box, occ, 2))) {
                drawMathText(ctx, s.scan.beyond, bx0, cy, {
                  size: 10,
                  color: TOKENS.dim,
                  align: 'left',
                  italic: false,
                  backdrop: withAlpha(TOKENS.bg, 0.75)
                })
                occupied.push(box)
                break
              }
            }
          }
        }
      }}
      onPointerDown={(x) => {
        const f = frameRef.current
        if (!f || x < f.x0 || x > f.x1) return
        const tt = invFrameX(f, x)
        let target = tt / 2
        let bestDist = 2
        for (const o of p.orders.orders) {
          const dist = Math.abs(o.twoThetaDeg - tt)
          if (dist < bestDist) {
            bestDist = dist
            target = o.thetaDeg
          }
        }
        p.onPickTheta(target)
      }}
    />
  )
}

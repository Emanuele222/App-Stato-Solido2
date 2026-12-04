/**
 * Vista 2 — «Somma reticolare» (dispensa §13, figure `laue_intuitiva` e `somma_reticolare`,
 * esercizio E28):
 * - Pannello superiore: catena di N atomi a passo a con l'onda cos(Kx), le barre di fase
 *   Re(e^{−inKa}) per ogni atomo e il poligono dei fasori ∑ e^{−inKa} nel piano complesso.
 * - Pannello inferiore: curva normalizzata sin²(NKa/2)/sin²(Ka/2) / N² in funzione di K/G
 *   con cursore interattivo, larghezza 2/N e valori E28 (100, ≈ 41, 0).
 */
import { useEffect, useMemo, useRef, type JSX } from 'react'
import { latticeSum1D } from '../../physics'
import { formatNumber } from '../../ui/format'
import { DERIVED_TONES, QUANTITIES, SPECIES, TOKENS } from '../../ui/theme'
import { boxesOverlap, drawMathText, measureMathText, withAlpha, type RectBox } from '../../viz/canvas'
import { PlotCanvas } from '../../viz/PlotCanvas'
import {
  drawArrow,
  drawAxes,
  drawCurve,
  drawHLine,
  drawMarker,
  drawVLine,
  fillUnder,
  frameX,
  invFrameX,
  standardFrame,
  type PlotFrame
} from '../../viz/plot'
import { N_PARAM, NUMERICS } from './manifest'
import { buildLatticeSumModel, buildSumCurve, formatKg, type SumCurve } from './model'
import { strings as s } from './strings'

const TWO_PI = 2 * Math.PI
const RECIP = DERIVED_TONES.reciprocal.color
const K_PRIME = DERIVED_TONES.kPrime.color
const K_COLOR = QUANTITIES.k.color

export interface LatticeSumViewProps {
  /** K/G mostrato (interpolato). */
  readonly kg: number
  /** N mostrato (interpolato nella curva; arrotondato nei pallini della catena). */
  readonly nShown: number
  readonly nTarget: number
  readonly onPickKg: (kg: number, glide?: boolean) => void
}

function blendCurves(a: SumCurve, b: SumCurve, t: number): Float64Array {
  const out = new Float64Array(a.y.length)
  for (let i = 0; i < out.length; i++) out[i] = a.y[i] + (b.y[i] - a.y[i]) * t
  return out
}

function labelBox(x0: number, baseY: number, w: number, size: number): RectBox {
  return { x0: x0 - 2, y0: baseY - size * 0.9, x1: x0 + w + 2, y1: baseY + size * 0.3 }
}

export function LatticeSumView(props: LatticeSumViewProps): JSX.Element {
  const { kg, nShown, onPickKg } = props
  const nClamped = Math.min(N_PARAM.max, Math.max(N_PARAM.min, nShown))
  const lo = Math.floor(nClamped)
  const hi = Math.ceil(nClamped)
  const frac = nClamped - lo

  const curveLo = useMemo(() => buildSumCurve(lo), [lo])
  const curveHi = useMemo(() => (hi === lo ? curveLo : buildSumCurve(hi)), [hi, lo, curveLo])
  const ys = hi === lo ? curveLo.y : blendCurves(curveLo, curveHi, frac)
  const xs = curveLo.x

  const sumModel = useMemo(() => buildLatticeSumModel(nClamped, kg), [nClamped, kg])
  const frameRef = useRef<PlotFrame | null>(null)
  const draggingRef = useRef(false)

  useEffect(() => {
    const stop = (): void => {
      draggingRef.current = false
    }
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [])

  return (
    <div className="ew-sum-stack">
      <div className="ew-sum-chain">
        <PlotCanvas
          ariaLabel={s.sumView.ariaChain}
          minHeight={130}
          draw={(ctx, size) => {
            const w = size.w
            const h = size.h
            ctx.fillStyle = TOKENS.bg
            ctx.fillRect(0, 0, w, h)

            const splitX = Math.round(w * 0.69)
            // Separatore verticale tra catena 1D e piano complesso dei fasori
            ctx.strokeStyle = TOKENS.line
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(splitX + 0.5, 8)
            ctx.lineTo(splitX + 0.5, h - 8)
            ctx.stroke()

            // ── Sinistra: catena di N atomi con onda cos(Kx) e barre Re(e^{-inKa}) ──
            const nInt = sumModel.n
            const padL = 22
            const padR = 16
            const padT = 26
            const padB = 18
            const chainW = Math.max(40, splitX - padL - padR)
            const xMinW = -0.35
            const xMaxW = Math.max(1.35, nInt - 1 + 0.35)
            const mapX = (x: number): number => padL + ((x - xMinW) / (xMaxW - xMinW)) * chainW
            const midY = padT + (h - padT - padB) * 0.55
            const ampPx = Math.max(18, Math.min((h - padT - padB) * 0.36, 44))

            // Linea di base atomica
            ctx.strokeStyle = TOKENS.lineStrong
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(padL, Math.round(midY) + 0.5)
            ctx.lineTo(splitX - padR, Math.round(midY) + 0.5)
            ctx.stroke()

            // Onda cos(Kx)
            ctx.strokeStyle = withAlpha(TOKENS.muted, 0.72)
            ctx.lineWidth = 1.3
            ctx.beginPath()
            for (let i = 0; i < NUMERICS.waveSamples; i++) {
              const xPhys = xMinW + ((xMaxW - xMinW) * i) / (NUMERICS.waveSamples - 1)
              const px = mapX(xPhys)
              const py = midY - ampPx * Math.cos(TWO_PI * kg * xPhys)
              if (i === 0) ctx.moveTo(px, py)
              else ctx.lineTo(px, py)
            }
            ctx.stroke()

            // Barre di fase per ogni atomo + pallini degli atomi
            const atomR = nInt <= 14 ? 4.2 : 3.2
            for (const ph of sumModel.phasors) {
              const px = mapX(ph.index)
              const barY = midY - ampPx * ph.re
              if (Math.abs(ph.re) > 0.02) {
                ctx.strokeStyle = ph.re >= 0 ? RECIP : K_PRIME
                ctx.lineWidth = nInt <= 14 ? 3.4 : 2.5
                ctx.lineCap = 'round'
                ctx.beginPath()
                ctx.moveTo(px, midY)
                ctx.lineTo(px, barY)
                ctx.stroke()
              }
              ctx.beginPath()
              ctx.arc(px, midY, atomR, 0, TWO_PI)
              ctx.fillStyle = SPECIES.same.fill
              ctx.fill()
              ctx.strokeStyle = SPECIES.same.stroke
              ctx.lineWidth = 1
              ctx.stroke()
            }

            // Quota passo `a` tra atomo 0 e atomo 1
            if (nInt >= 2) {
              const x0 = mapX(0)
              const x1 = mapX(1)
              const by = Math.max(14, midY - ampPx - 10)
              ctx.strokeStyle = TOKENS.muted
              ctx.lineWidth = 1
              ctx.beginPath()
              ctx.moveTo(x0, by + 3)
              ctx.lineTo(x0, by - 3)
              ctx.moveTo(x1, by + 3)
              ctx.lineTo(x1, by - 3)
              ctx.moveTo(x0, by)
              ctx.lineTo(x1, by)
              ctx.stroke()
              drawMathText(ctx, 'a', (x0 + x1) / 2, by - 4, { size: 11, color: TOKENS.textSoft, align: 'center', backdrop: withAlpha(TOKENS.bg, 0.85) })
            }

            drawMathText(ctx, s.sumView.waveLabel, padL, 14, { size: 11, color: TOKENS.muted, align: 'left' })

            // ── Destra: somma testa-coda dei fasori nel piano complesso ──
            const pPad = 14
            const cx = splitX + (w - splitX) / 2
            const cy = 22 + (h - 32) / 2
            const boxR = Math.max(24, Math.min((w - splitX) / 2 - pPad, (h - 40) / 2))

            let maxExt = 1.6
            for (const ph of sumModel.phasors) {
              maxExt = Math.max(maxExt, Math.abs(ph.cumRe), Math.abs(ph.cumIm))
            }
            const scale = boxR / (maxExt * 1.12)

            // Assi Re / Im tenui
            ctx.strokeStyle = withAlpha(TOKENS.lineStrong, 0.8)
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(cx - boxR, cy)
            ctx.lineTo(cx + boxR, cy)
            ctx.moveTo(cx, cy - boxR)
            ctx.lineTo(cx, cy + boxR)
            ctx.stroke()

            // Catena dei singoli fasori
            let prevX = cx
            let prevY = cy
            for (const ph of sumModel.phasors) {
              const nextX = cx + ph.cumRe * scale
              const nextY = cy - ph.cumIm * scale
              drawArrow(ctx, prevX, prevY, nextX, nextY, {
                color: RECIP,
                width: 1.5,
                head: 5,
                alpha: 0.85
              })
              prevX = nextX
              prevY = nextY
            }

            // Vettore somma risultante
            if (sumModel.amplitude > 0.08) {
              drawArrow(ctx, cx, cy, cx + sumModel.totalRe * scale, cy - sumModel.totalIm * scale, {
                color: K_COLOR,
                width: 2.2,
                head: 7
              })
            } else {
              ctx.beginPath()
              ctx.arc(cx, cy, 3.5, 0, TWO_PI)
              ctx.fillStyle = K_PRIME
              ctx.fill()
            }

            drawMathText(ctx, s.sumView.phasorTitle, splitX + 10, 14, { size: 11, color: TOKENS.muted, align: 'left', italic: false })
            const ampLabel = `|Σ| = ${formatNumber(sumModel.amplitude, 1)}`
            drawMathText(ctx, ampLabel, w - 10, h - 6, { size: 11, color: sumModel.aligned ? K_COLOR : TOKENS.textSoft, align: 'right', italic: false })
          }}
        />
      </div>

      <div className="ew-sum-plot">
        <PlotCanvas
          ariaLabel={s.sumView.ariaPlot}
          minHeight={160}
          draw={(ctx, size) => {
            const f = standardFrame(size.w, size.h, { xMin: 0, xMax: 2.5, yMin: 0, yMax: 1.18 }, { l: 48, r: 16, t: 30, b: 36 })
            frameRef.current = f
            drawAxes(ctx, f, { xLabel: s.sumView.xLabel, yLabel: undefined, xTicks: 5, yTicks: 2 })
            drawMathText(ctx, s.sumView.yLabel, 8, f.y0 - 16, { size: 11.5, color: RECIP, align: 'left' })

            // Riferimenti verticali in K/G = 1 e 2 e linea unitaria
            drawVLine(ctx, f, 1, { color: TOKENS.lineStrong, dash: [3, 4], alpha: 0.9 })
            drawVLine(ctx, f, 2, { color: TOKENS.lineStrong, dash: [3, 4], alpha: 0.9 })
            drawHLine(ctx, f, 1, { color: TOKENS.dim, dash: [3, 4], alpha: 0.7 })

            fillUnder(ctx, f, xs, ys, RECIP, 0.14)
            drawCurve(ctx, f, xs, ys, { color: RECIP, width: 1.9 })

            // Cursore live su K/G
            const xc = frameX(f, kg)
            const yNorm = Math.min(1.18, sumModel.normalizedIntensity)
            drawVLine(ctx, f, kg, { color: K_COLOR, width: 1.4, dash: [4, 3], alpha: 0.9 })
            drawMarker(ctx, f, kg, yNorm, { color: sumModel.aligned ? K_COLOR : RECIP, radius: 4.5 })

            const occupied: RectBox[] = []
            const tag = s.sumView.cursorTag(formatKg(kg), formatNumber(sumModel.intensity, 1))
            const tw = measureMathText(ctx, tag, 11, false)
            const tagX0 = Math.min(f.x1 - tw - 2, Math.max(f.x0 + 2, xc - tw / 2))
            drawMathText(ctx, tag, tagX0, f.y0 - 4, {
              size: 11,
              color: K_COLOR,
              align: 'left',
              italic: false,
              backdrop: withAlpha(TOKENS.bg, 0.92)
            })
            occupied.push(labelBox(tagX0, f.y0 - 4, tw, 11))

            // Larghezza 2/N attorno al picco K/G = 1 (o K/G = 2 se il cursore è vicino al picco 1)
            const halfW = 1 / nClamped
            const wText = `2/N = ${formatNumber(2 * halfW, 2)}`
            const wTw = measureMathText(ctx, wText, 10.5, false)
            const peakOrder = Math.abs(kg - 1) < 0.42 ? [2, 1] : [1, 2]
            for (const peakCenter of peakOrder) {
              const bx0 = frameX(f, peakCenter - halfW)
              const bx1 = frameX(f, peakCenter + halfW)
              const by = f.y0 + Math.round((f.y1 - f.y0) * 0.08)
              const xCands = [bx1 + 6, bx0 - wTw - 6].map((xRaw) => Math.min(f.x1 - wTw - 4, Math.max(f.x0 + 4, xRaw)))
              let placedW = false
              for (const lblX of xCands) {
                const wBox = labelBox(lblX, by + 3, wTw, 10.5)
                const hitsCursor = xc >= Math.min(bx0, wBox.x0) - 6 && xc <= Math.max(bx1, wBox.x1) + 6
                if (!hitsCursor && !occupied.some((occ) => boxesOverlap(wBox, occ, 3))) {
                  ctx.save()
                  ctx.strokeStyle = TOKENS.textSoft
                  ctx.lineWidth = 1.1
                  ctx.beginPath()
                  ctx.moveTo(bx0, by - 3)
                  ctx.lineTo(bx0, by + 3)
                  ctx.moveTo(bx1, by - 3)
                  ctx.lineTo(bx1, by + 3)
                  ctx.moveTo(bx0, by)
                  ctx.lineTo(bx1, by)
                  ctx.stroke()
                  ctx.restore()
                  drawMathText(ctx, wText, lblX, by + 3, {
                    size: 10.5,
                    color: TOKENS.textSoft,
                    align: 'left',
                    italic: false,
                    backdrop: withAlpha(TOKENS.bg, 0.85)
                  })
                  occupied.push(wBox)
                  placedW = true
                  break
                }
              }
              if (placedW) break
            }

            // Etichetta massimo N² (lontana dal cursore e da 2/N)
            const maxLabel = `I_{max} = N² = ${formatNumber(nClamped * nClamped, 0)}`
            const mW = measureMathText(ctx, maxLabel, 10.5, false)
            const mY = f.y0 + Math.round((f.y1 - f.y0) * 0.22)
            for (const mXRaw of [f.x1 - mW - 4, f.x0 + 6]) {
              const mX0 = Math.max(f.x0 + 4, Math.min(f.x1 - mW - 4, mXRaw))
              const mBox = labelBox(mX0, mY, mW, 10.5)
              const hitsCursor = xc >= mBox.x0 - 6 && xc <= mBox.x1 + 6
              if (!hitsCursor && !occupied.some((occ) => boxesOverlap(mBox, occ, 3))) {
                drawMathText(ctx, maxLabel, mX0, mY, {
                  size: 10.5,
                  color: TOKENS.muted,
                  align: 'left',
                  italic: false,
                  backdrop: withAlpha(TOKENS.bg, 0.85)
                })
                break
              }
            }

            // Assicura che latticeSum1D sia usato anche a fini di tipo coerenti
            void latticeSum1D
          }}
          onPointerDown={(x) => {
            const f = frameRef.current
            if (!f) return
            draggingRef.current = true
            onPickKg(Math.min(2.5, Math.max(0, invFrameX(f, x))), true)
          }}
          onPointerMove={(x) => {
            if (!draggingRef.current) return
            const f = frameRef.current
            if (!f) return
            onPickKg(Math.min(2.5, Math.max(0, invFrameX(f, x))), false)
          }}
          onPointerLeave={() => {
            draggingRef.current = false
          }}
        />
      </div>
    </div>
  )
}

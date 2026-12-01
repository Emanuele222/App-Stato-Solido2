/**
 * Vista 2 — velocità media ⟨vₓ⟩ del gas negli ultimi 8τ, confrontata con la
 * soluzione dell'equazione di Drude dp/dt = F − p/τ, e istogramma dei voli liberi
 * contro e^{−t/τ}/τ. Unità reali: la velocità di scena è riconvertita in mm/s.
 */
import { memo, useMemo, type JSX } from 'react'
import { quantityColor, TOKENS, type QuantityId } from '../../ui/theme'
import { RichText } from '../../ui/tex'
import { drawMathText, sansFont, useCanvasDraw, withAlpha } from '../../viz/canvas'
import { ChartLegend, type LegendEntry } from '../../viz/ChartLegend'
import { drawAxes, drawCurve, frameX, frameY, standardFrame } from '../transport-common/plot'
import { SCENE } from './manifest'
import type { DrudeModel } from './model'
import { flightHistogram, type DrudeGas } from './simulation'
import { strings as s } from './strings'

export interface DriftViewProps {
  readonly gas: DrudeGas
  readonly model: DrudeModel
  readonly fieldVm: number
  readonly running: boolean
  readonly highlight: QuantityId | null
}

const DIM = 0.28

export const DriftView = memo(function DriftView(props: DriftViewProps): JSX.Element {
  const historyRef = useCanvasDraw((ctx, size) => {
    drawHistory(ctx, size.w, size.h, props)
    return props.running
  })
  const histRef = useCanvasDraw((ctx, size) => {
    drawHistogram(ctx, size.w, size.h, props)
    return props.running
  })
  const legend = useMemo<readonly LegendEntry[]>(
    () => [
      { id: 'sim', keyKind: 'solid', color: 'var(--q-v)', label: s.driftScene.legendSim },
      { id: 'model', keyKind: 'dashed', color: 'var(--text-soft)', label: s.driftScene.legendModel },
      { id: 'vd', keyKind: 'dotted', color: 'var(--q-v)', label: <RichText text={s.driftScene.legendVd} /> },
      { id: 'hist', keyKind: 'dot', color: 'var(--q-tau)', label: s.driftScene.legendHist },
      { id: 'exp', keyKind: 'solid', color: 'var(--q-Ek)', label: <RichText text={s.driftScene.legendExp} /> }
    ],
    []
  )
  return (
    <div className="tr-view">
      <div className="tr-bar">
        <ChartLegend entries={legend} ariaLabel={s.driftScene.legendAria} />
      </div>
      <div className="tr-row">
        <div className="tr-cell">
          <canvas ref={historyRef} role="img" aria-label={s.driftScene.ariaHistory} />
        </div>
        <div className="tr-cell is-side">
          <canvas ref={histRef} role="img" aria-label={s.driftScene.ariaHist} />
        </div>
      </div>
    </div>
  )
})

function drawHistory(ctx: CanvasRenderingContext2D, w: number, h: number, p: DriftViewProps): void {
  const { gas, model, highlight } = p
  const tau = model.sim.tauVis
  const span = SCENE.historyTaus
  const toReal = model.visToRealDrift * 1e3 // mm/s
  const vdReal = model.driftSpeed * 1e3
  const yMax = Math.max(1.45 * vdReal, 1.5)
  const f = standardFrame(w, h, { xMin: -span, xMax: 0, yMin: -0.2 * yMax, yMax }, { l: 50, t: 24, b: 34, r: 12 })
  drawAxes(ctx, f, { xLabel: s.driftScene.xHistory, yLabel: s.driftScene.yHistory, xTicks: 8, yTicks: 4 })

  const now = gas.time
  const xs: number[] = []
  const sim: number[] = []
  const mod: number[] = []
  for (const pt of gas.history) {
    const x = (pt.t - now) / tau
    if (x < -span) continue
    xs.push(x)
    sim.push(pt.sim * toReal)
    mod.push(pt.model * toReal)
  }

  // accensioni e spegnimenti
  ctx.save()
  ctx.font = sansFont(10.5)
  for (const sw of gas.switches) {
    const x = (sw.t - now) / tau
    if (x < -span) continue
    const px = frameX(f, x)
    ctx.strokeStyle = withAlpha(quantityColor('Efield'), 0.55)
    ctx.setLineDash([3, 3])
    ctx.beginPath()
    ctx.moveTo(px, f.y0)
    ctx.lineTo(px, f.y1)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = quantityColor('Efield')
    ctx.textAlign = 'left'
    ctx.fillText(`𝓔 ${sw.on ? s.driftScene.switchOn : s.driftScene.switchOff}`, px + 4, f.y0 + 10)
  }
  ctx.restore()

  const aV = highlight && highlight !== 'v' && highlight !== 'tau' && highlight !== 'Efield' ? DIM : 1
  // v_d a regime per il campo del cursore
  if (p.fieldVm > 0) {
    const y = frameY(f, vdReal)
    ctx.save()
    ctx.globalAlpha = aV
    ctx.strokeStyle = quantityColor('v')
    ctx.setLineDash([2, 4])
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(f.x0, y)
    ctx.lineTo(f.x1, y)
    ctx.stroke()
    ctx.restore()
    drawMathText(ctx, 'v_d', f.x1 - 4, y - 5, { size: 13, color: withAlpha(quantityColor('v'), aV), align: 'right' })
  } else {
    ctx.save()
    ctx.font = sansFont(11)
    ctx.fillStyle = TOKENS.dim
    ctx.textAlign = 'right'
    ctx.fillText(s.driftScene.noField, f.x1 - 6, f.y0 + 26)
    ctx.restore()
  }
  drawCurve(ctx, f, xs, sim, { color: quantityColor('v'), width: 1.4, alpha: 0.85 * aV })
  drawCurve(ctx, f, xs, mod, { color: TOKENS.textSoft, width: 2, dash: [6, 4], alpha: aV })
}

function drawHistogram(ctx: CanvasRenderingContext2D, w: number, h: number, p: DriftViewProps): void {
  const { gas, highlight } = p
  const bins = SCENE.histBins
  const xMax = SCENE.histMax
  const hist = flightHistogram(gas.flights, bins, xMax)
  const f = standardFrame(w, h, { xMin: 0, xMax, yMin: 0, yMax: 1.1 }, { l: 34, t: 24, b: 34, r: 12 })
  drawAxes(ctx, f, { xLabel: s.driftScene.xHist, xTicks: 4, yTicks: 2, yDigits: 1 })
  const a = highlight && highlight !== 'tau' ? DIM : 1
  const bw = (f.x1 - f.x0) / bins
  ctx.save()
  ctx.globalAlpha = a
  ctx.fillStyle = withAlpha(quantityColor('tau'), 0.45)
  ctx.strokeStyle = quantityColor('tau')
  for (let b = 0; b < bins; b++) {
    const y = frameY(f, Math.min(hist[b], 1.1))
    ctx.fillRect(f.x0 + b * bw + 1, y, bw - 2, f.y1 - y)
  }
  ctx.restore()
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i <= 80; i++) {
    const x = (i / 80) * xMax
    xs.push(x)
    ys.push(Math.exp(-x))
  }
  drawCurve(ctx, f, xs, ys, { color: quantityColor('Ek'), width: 1.8, alpha: a })
  ctx.save()
  ctx.font = sansFont(11)
  ctx.fillStyle = TOKENS.muted
  ctx.textAlign = 'left'
  ctx.fillText(s.driftScene.histTitle, f.x0 + 6, f.y0 - 8)
  ctx.textAlign = 'right'
  ctx.fillStyle = TOKENS.dim
  ctx.fillText(`N = ${gas.flights.length}`, f.x1, f.y0 - 8)
  ctx.restore()
}

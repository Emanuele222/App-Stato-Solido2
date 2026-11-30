/**
 * Vista 2 — due modalità:
 * - «Distribuzione»: g(E) ∝ √E, f(E) a T e a T = 0, g(E)f(E), μ esatto e di Sommerfeld, fascia ±k_BT;
 * - «Calore specifico»: C_el/(N k_B) contro T/T_F (esatto, lineare, Drude 3/2) e γ misurato
 *   contro γ degli elettroni liberi per tutti i metalli (massa termica).
 */
import { memo, useMemo, type JSX } from 'react'
import { DRUDE_HEAT_CAPACITY_PER_ELECTRON, dosRatio, fermiDirac, sommerfeldHeatCapacityPerElectron } from '../../physics/transport'
import { formatNumber } from '../../ui/format'
import { quantityColor, TOKENS, type QuantityId } from '../../ui/theme'
import { RichText } from '../../ui/tex'
import { drawMathText, sansFont, useCanvasDraw, withAlpha } from '../../viz/canvas'
import { ChartLegend, type LegendEntry } from '../../viz/ChartLegend'
import { drawAxes, drawCurve, fillUnder, frameX, frameY, standardFrame } from '../transport-common/plot'
import { SCENE, type FermiGasMode } from './manifest'
import { exactHeatCurve, gammaTable, type FermiGasModel } from './model'
import { strings as s } from './strings'

export const DistributionView = memo(function DistributionView({
  model,
  mode,
  highlight
}: {
  model: FermiGasModel
  mode: FermiGasMode
  highlight: QuantityId | null
}): JSX.Element {
  const mainRef = useCanvasDraw((ctx, size) => {
    if (mode === 'distribution') drawDistribution(ctx, size.w, size.h, model, highlight)
    else drawHeat(ctx, size.w, size.h, model, highlight)
    return false
  })
  const sideRef = useCanvasDraw((ctx, size) => {
    if (mode === 'heat') drawGamma(ctx, size.w, size.h, model, highlight)
    return false
  })
  const legend = useMemo<readonly LegendEntry[]>(
    () =>
      mode === 'distribution'
        ? [
            { id: 'g', keyKind: 'dashed', color: 'var(--q-CV)', label: <RichText text={s.distScene.legendG} /> },
            { id: 'f', keyKind: 'solid', color: 'var(--q-EF)', label: <RichText text={s.distScene.legendF} /> },
            { id: 'gf', keyKind: 'dot', color: 'var(--q-EF)', label: <RichText text={s.distScene.legendGF} /> },
            { id: 'step', keyKind: 'dotted', color: 'var(--text-soft)', label: <RichText text={s.distScene.legendStep} /> },
            { id: 'mus', keyKind: 'dashed', color: 'var(--q-EF)', label: <RichText text={s.distScene.legendMuS} /> }
          ]
        : [
            { id: 'ex', keyKind: 'solid', color: 'var(--q-CV)', label: s.heatScene.legendExact },
            { id: 'lin', keyKind: 'dashed', color: 'var(--q-CV)', label: <RichText text={s.heatScene.legendLinear} /> },
            { id: 'dr', keyKind: 'dashed', color: 'var(--q-Ek)', label: <RichText text={s.heatScene.legendDrude} /> },
            { id: 'gexp', keyKind: 'dot', color: 'var(--q-CV)', label: <RichText text={s.heatScene.legendExp} /> },
            { id: 'gfree', keyKind: 'dot', color: 'var(--q-Ek)', label: <RichText text={s.heatScene.legendFree} /> }
          ],
    [mode]
  )
  return (
    <div className="tr-view">
      <div className="tr-bar">
        <ChartLegend entries={legend} ariaLabel={mode === 'distribution' ? s.distScene.legendAria : s.heatScene.legendAria} />
      </div>
      <div className="tr-row">
        <div className="tr-cell">
          <canvas ref={mainRef} role="img" aria-label={mode === 'distribution' ? s.distScene.aria : s.heatScene.aria} />
        </div>
        <div className="tr-cell is-side" style={mode === 'heat' ? undefined : { display: 'none' }}>
          <canvas ref={sideRef} role="img" aria-label={s.heatScene.aria} />
        </div>
      </div>
    </div>
  )
})

function drawDistribution(ctx: CanvasRenderingContext2D, w: number, h: number, m: FermiGasModel, hl: QuantityId | null): void {
  const eMax = Math.max(SCENE.eMax, m.muExact + 7 * m.t)
  const f = standardFrame(w, h, { xMin: 0, xMax: eMax, yMin: 0, yMax: 1.5 }, { l: 42, t: 20, b: 34, r: 14 })
  drawAxes(ctx, f, { xLabel: s.distScene.xLabel, yLabel: s.distScene.yLabel, xTicks: 6, yTicks: 3, yDigits: 1 })
  const dim = (ids: readonly QuantityId[]): number => (!hl || ids.includes(hl) ? 1 : 0.28)
  const efColor = quantityColor('EF')
  const n = SCENE.samples
  const xs = new Float64Array(n)
  const g = new Float64Array(n)
  const fT = new Float64Array(n)
  const gf = new Float64Array(n)
  const step = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const e = (i / (n - 1)) * eMax
    xs[i] = e
    g[i] = dosRatio(e)
    fT[i] = fermiDirac(e, m.muExact, m.t)
    gf[i] = g[i] * fT[i]
    step[i] = fermiDirac(e, 1, 0)
  }
  // fascia ±k_BT attorno a μ
  if (m.t > 0) {
    const x0 = frameX(f, Math.max(0, m.muExact - m.t))
    const x1 = frameX(f, m.muExact + m.t)
    ctx.save()
    ctx.globalAlpha = 0.14 * dim(['T'])
    ctx.fillStyle = quantityColor('T')
    ctx.fillRect(x0, f.y0, x1 - x0, f.y1 - f.y0)
    ctx.restore()
    drawMathText(ctx, '2k_BT', (x0 + x1) / 2, f.y0 + 12, { size: 11.5, color: withAlpha(quantityColor('T'), dim(['T'])), align: 'center', italic: true })
  }
  fillUnder(ctx, f, xs, gf, efColor, 0.28 * dim(['EF', 'CV', 'T']))
  drawCurve(ctx, f, xs, step, { color: TOKENS.textSoft, width: 1.2, dash: [2, 3], alpha: 0.8 * dim(['EF']) })
  drawCurve(ctx, f, xs, g, { color: quantityColor('CV'), width: 1.8, dash: [6, 4], alpha: dim(['CV']) })
  drawCurve(ctx, f, xs, fT, { color: efColor, width: 2.2, alpha: dim(['EF', 'T']) })

  // μ esatto e di Sommerfeld
  const xMu = frameX(f, m.muExact)
  ctx.save()
  ctx.globalAlpha = dim(['EF'])
  ctx.strokeStyle = efColor
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(xMu, f.y1)
  ctx.lineTo(xMu, frameY(f, 1.36))
  ctx.stroke()
  if (m.t > 0 && m.t < 0.5) {
    const xS = frameX(f, m.muSommerfeld)
    ctx.setLineDash([4, 3])
    ctx.beginPath()
    ctx.moveTo(xS, f.y1)
    ctx.lineTo(xS, frameY(f, 1.24))
    ctx.stroke()
  }
  ctx.restore()
  drawMathText(ctx, 'μ', xMu + 4, frameY(f, 1.36) + 4, { size: 15, color: withAlpha(efColor, dim(['EF'])) })
  // tacca E_F
  drawMathText(ctx, 'E_F', frameX(f, 1), f.y1 + 28, { size: 12, color: efColor, align: 'center' })
}

function drawHeat(ctx: CanvasRenderingContext2D, w: number, h: number, m: FermiGasModel, hl: QuantityId | null): void {
  const curve = exactHeatCurve()
  const f = standardFrame(w, h, { xMin: 0, xMax: SCENE.heatTMax, yMin: 0, yMax: 1.7 }, { l: 42, t: 20, b: 34, r: 14 })
  drawAxes(ctx, f, { xLabel: s.heatScene.xLabel, yLabel: s.heatScene.yLabel, xTicks: 5, yTicks: 3, yDigits: 1 })
  const dim = (ids: readonly QuantityId[]): number => (!hl || ids.includes(hl) ? 1 : 0.28)
  const cv = quantityColor('CV')
  const lin = new Float64Array(curve.t.length)
  const drude = new Float64Array(curve.t.length)
  for (let i = 0; i < curve.t.length; i++) {
    lin[i] = sommerfeldHeatCapacityPerElectron(curve.t[i])
    drude[i] = DRUDE_HEAT_CAPACITY_PER_ELECTRON
  }
  drawCurve(ctx, f, curve.t, drude, { color: quantityColor('Ek'), width: 1.6, dash: [6, 4], alpha: dim(['CV']) })
  drawCurve(ctx, f, curve.t, lin, { color: cv, width: 1.6, dash: [5, 4], alpha: dim(['CV', 'T']) })
  drawCurve(ctx, f, curve.t, curve.c, { color: cv, width: 2.3, alpha: dim(['CV', 'T']) })
  // cursore a T/T_F
  const tt = Math.min(m.t, SCENE.heatTMax)
  const x = frameX(f, tt)
  ctx.save()
  ctx.strokeStyle = quantityColor('T')
  ctx.globalAlpha = dim(['T'])
  ctx.setLineDash([3, 3])
  ctx.beginPath()
  ctx.moveTo(x, f.y0)
  ctx.lineTo(x, f.y1)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = quantityColor('T')
  ctx.beginPath()
  ctx.arc(x, frameY(f, m.heatCapacityExact), 4.5, 0, 2 * Math.PI)
  ctx.fill()
  ctx.restore()
  drawMathText(ctx, '3/2 (Drude)', f.x1 - 4, frameY(f, 1.5) - 6, { size: 11.5, color: TOKENS.muted, align: 'right', italic: false })
}

function drawGamma(ctx: CanvasRenderingContext2D, w: number, h: number, m: FermiGasModel, hl: QuantityId | null): void {
  const rows = gammaTable()
  const yMax = 2.4
  const f = standardFrame(w, h, { xMin: 0, xMax: rows.length, yMin: 0, yMax }, { l: 30, t: 22, b: 30, r: 8 })
  const gw = (f.x1 - f.x0) / rows.length
  const sel = rows.findIndex((r) => r.id === m.metal.id)
  if (sel >= 0) {
    ctx.fillStyle = TOKENS.raised
    ctx.fillRect(f.x0 + sel * gw, f.y0, gw, f.y1 - f.y0)
  }
  drawAxes(ctx, f, { yTicks: 3, yDigits: 1, xCustom: [] })
  const dim = !hl || hl === 'CV' ? 1 : 0.3
  const bw = Math.min(9, gw * 0.3)
  rows.forEach((r, i) => {
    const cx = f.x0 + (i + 0.5) * gw
    ctx.save()
    ctx.globalAlpha = dim
    ctx.fillStyle = withAlpha(quantityColor('Ek'), 0.8)
    const yF = frameY(f, Math.min(r.free, yMax))
    ctx.fillRect(cx - bw - 1, yF, bw, f.y1 - yF)
    ctx.fillStyle = quantityColor('CV')
    const yE = frameY(f, Math.min(r.exp, yMax))
    ctx.fillRect(cx + 1, yE, bw, f.y1 - yE)
    ctx.restore()
    ctx.save()
    ctx.font = sansFont(10.5, r.id === m.metal.id ? 600 : 400)
    ctx.fillStyle = r.id === m.metal.id ? TOKENS.text : TOKENS.muted
    ctx.textAlign = 'center'
    ctx.fillText(r.symbol, cx, f.y1 + 13)
    ctx.fillStyle = TOKENS.dim
    ctx.font = sansFont(9.5)
    ctx.fillText(formatNumber(r.exp / r.free, 1), cx, Math.min(yE, yF) - 5)
    ctx.restore()
  })
  ctx.save()
  ctx.font = sansFont(11)
  ctx.fillStyle = TOKENS.muted
  ctx.textAlign = 'left'
  ctx.fillText(s.heatScene.gammaTitle, f.x0 + 2, 12)
  ctx.restore()
}

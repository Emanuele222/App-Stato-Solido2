/**
 * Vista 1 — gas di elettroni di Drude: ioni fermi, elettroni in volo libero,
 * urti casuali, deriva lungo il campo (ingrandita e dichiarata).
 * Fa avanzare la simulazione condivisa con la vista della velocità media.
 */
import { memo, type JSX } from 'react'
import { quantityColor, TOKENS, type QuantityId } from '../../ui/theme'
import { drawMathText, sansFont, useCanvasDraw, withAlpha } from '../../viz/canvas'
import { drawArrow } from '../transport-common/plot'
import { SCENE } from './manifest'
import type { DrudeModel } from './model'
import type { DrudeGas } from './simulation'
import { strings as s } from './strings'

export interface ElectronGasViewProps {
  readonly gas: DrudeGas
  readonly model: DrudeModel
  readonly fieldOn: boolean
  readonly fieldVm: number
  readonly fieldMax: number
  readonly running: boolean
  readonly speed: number
  readonly highlight: QuantityId | null
}

const DIM = 0.28

export const ElectronGasView = memo(function ElectronGasView(props: ElectronGasViewProps): JSX.Element {
  const canvasRef = useCanvasDraw((ctx, size, dt) => {
    const { gas, model, running } = props
    if (running) gas.step(Math.min(dt, 1 / 20) * props.speed, model.sim)
    draw(ctx, size.w, size.h, props)
    return running
  })
  return (
    <div className="tr-view tr-drude-gas">
      <div className="tr-row">
        <div className="tr-cell">
          <canvas ref={canvasRef} role="img" aria-label={s.gasScene.aria} />
        </div>
      </div>
    </div>
  )
})

function alphaFor(highlight: QuantityId | null, ids: readonly QuantityId[]): number {
  if (!highlight) return 1
  return ids.includes(highlight) ? 1 : DIM
}

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, p: ElectronGasViewProps): void {
  const { gas, model, highlight } = p
  const padX = 18
  const padTop = 30
  const padBottom = 26
  const scale = Math.max(10, Math.min((w - 2 * padX) / gas.width, (h - padTop - padBottom) / gas.height))
  const bw = gas.width * scale
  const bh = gas.height * scale
  const ox = (w - bw) / 2
  const oy = padTop + (h - padTop - padBottom - bh) / 2
  const X = (x: number): number => ox + x * scale
  const Y = (y: number): number => oy + (gas.height - y) * scale

  // riquadro del metallo
  ctx.save()
  ctx.strokeStyle = TOKENS.line
  ctx.lineWidth = 1
  ctx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, Math.round(bw), Math.round(bh))
  ctx.restore()

  // ioni fermi: reticolo di cariche positive
  const pitch = 0.1
  ctx.save()
  ctx.strokeStyle = withAlpha(TOKENS.lineStrong, 0.9)
  ctx.lineWidth = 1
  for (let ix = 0.05; ix < gas.width; ix += pitch) {
    for (let iy = 0.05; iy < gas.height; iy += pitch) {
      const cx = X(ix)
      const cy = Y(iy)
      ctx.beginPath()
      ctx.arc(cx, cy, 4.2, 0, 2 * Math.PI)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(cx - 2, cy)
      ctx.lineTo(cx + 2, cy)
      ctx.moveTo(cx, cy - 2)
      ctx.lineTo(cx, cy + 2)
      ctx.stroke()
    }
  }
  ctx.restore()

  const vColor = quantityColor('v')
  const tauColor = quantityColor('tau')
  const fieldColor = quantityColor('Efield')

  // elettroni
  ctx.save()
  ctx.fillStyle = TOKENS.textSoft
  ctx.globalAlpha = 0.7 * (highlight && highlight !== 'n' ? 0.6 : 1)
  const drawn = Math.min(SCENE.drawn, gas.count)
  for (let i = 1; i < drawn; i++) {
    ctx.beginPath()
    ctx.arc(X(gas.x[i]), Y(gas.y[i]), highlight === 'n' ? 3.2 : 2.6, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.restore()

  // elettrone marcato: traccia dei voli e punti d'urto
  ctx.save()
  ctx.globalAlpha = alphaFor(highlight, ['v', 'tau'])
  ctx.strokeStyle = withAlpha(vColor, 0.55)
  ctx.lineWidth = 1.4
  ctx.beginPath()
  let prev: { x: number; y: number } | null = null
  for (const pt of gas.trail) {
    if (!prev || Math.abs(pt.x - prev.x) > gas.width / 2) ctx.moveTo(X(pt.x), Y(pt.y))
    else ctx.lineTo(X(pt.x), Y(pt.y))
    prev = pt
  }
  ctx.stroke()
  ctx.strokeStyle = tauColor
  ctx.lineWidth = 1.3
  gas.collisions.forEach((c, i) => {
    ctx.globalAlpha = alphaFor(highlight, ['tau', 'v']) * (0.25 + (0.75 * (i + 1)) / gas.collisions.length)
    ctx.beginPath()
    ctx.arc(X(c.x), Y(c.y), 4, 0, 2 * Math.PI)
    ctx.stroke()
  })
  ctx.globalAlpha = 1
  ctx.fillStyle = vColor
  ctx.beginPath()
  ctx.arc(X(gas.x[0]), Y(gas.y[0]), 4.2, 0, 2 * Math.PI)
  ctx.fill()
  ctx.restore()

  // campo: frecce verso −x (gli elettroni derivano verso +x)
  const fieldFrac = p.fieldMax > 0 ? p.fieldVm / p.fieldMax : 0
  ctx.save()
  ctx.globalAlpha = alphaFor(highlight, ['Efield'])
  if (p.fieldOn && fieldFrac > 0) {
    const len = 26 + 70 * fieldFrac
    const yA = oy - 13
    const xR = ox + bw
    drawArrow(ctx, xR, yA, xR - len, yA, fieldColor, 2, 8)
    drawMathText(ctx, '𝓔', xR - len - 8, yA + 5, { size: 15, color: fieldColor, align: 'right', italic: false })
  } else {
    ctx.font = sansFont(11)
    ctx.fillStyle = TOKENS.dim
    ctx.textAlign = 'right'
    ctx.fillText(s.gasScene.off, ox + bw, oy - 9)
  }
  ctx.restore()

  // deriva media misurata e prevista (lunghezza: spostamento in 0,5 s di scena)
  const cx = ox + bw / 2
  const cy = oy + bh + 14
  const k = 0.5 * scale
  const measured = gas.meanVx()
  ctx.save()
  ctx.globalAlpha = alphaFor(highlight, ['v'])
  if (Math.abs(gas.modelVx) * k > 2) {
    ctx.setLineDash([4, 3])
    ctx.strokeStyle = withAlpha(vColor, 0.6)
    ctx.lineWidth = 1.2
    ctx.strokeRect(cx, cy - 4, gas.modelVx * k, 8)
    ctx.setLineDash([])
  }
  drawArrow(ctx, cx, cy, cx + measured * k, cy, vColor, 2.5, 8)
  ctx.font = sansFont(11)
  ctx.fillStyle = TOKENS.muted
  ctx.textAlign = 'right'
  ctx.fillText(s.gasScene.drift, cx - 10, cy + 4)
  ctx.restore()

  // note in basso a sinistra: ingrandimento, troncamento, pausa
  ctx.save()
  ctx.font = sansFont(11)
  ctx.textAlign = 'left'
  ctx.fillStyle = model.visualClamped ? quantityColor('T') : TOKENS.dim
  ctx.fillText(model.visualClamped ? s.gasScene.clamped : s.gasScene.magnification, ox, oy - 9)
  if (!p.running) {
    ctx.fillStyle = TOKENS.muted
    ctx.textAlign = 'left'
    ctx.fillText(s.gasScene.paused, ox, cy + 4)
  }
  ctx.restore()
}

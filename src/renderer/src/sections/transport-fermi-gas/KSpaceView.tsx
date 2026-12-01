/**
 * Vista 1 — sezione k_z = 0 dello spazio dei vettori d'onda: stati permessi
 * (passo schematico), riempiti con f(E(k)); cerchio di raggio k_F e buccia termica.
 */
import { memo, type JSX } from 'react'
import { fermiDirac } from '../../physics/transport'
import { quantityColor, TOKENS, type QuantityId } from '../../ui/theme'
import { drawMathText, sansFont, useCanvasDraw, withAlpha } from '../../viz/canvas'
import { drawArrow } from '../transport-common/plot'
import { SCENE } from './manifest'
import type { FermiGasModel } from './model'
import { strings as s } from './strings'

export const KSpaceView = memo(function KSpaceView({
  model,
  highlight
}: {
  model: FermiGasModel
  highlight: QuantityId | null
}): JSX.Element {
  const ref = useCanvasDraw((ctx, size) => {
    draw(ctx, size.w, size.h, model, highlight)
    return false
  })
  return (
    <div className="tr-view tr-fermi-k">
      <div className="tr-row">
        <div className="tr-cell">
          <canvas ref={ref} role="img" aria-label={s.kScene.aria} />
        </div>
      </div>
    </div>
  )
})

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, m: FermiGasModel, hl: QuantityId | null): void {
  const R = Math.max(30, Math.min(w * 0.42, h - 40) / (2 * SCENE.kExtent)) // pixel per k_F
  const cx = w / 2
  const cy = h / 2 + 4
  const efColor = quantityColor('EF')
  const kColor = quantityColor('k')
  const tColor = quantityColor('T')
  const dim = (ids: readonly QuantityId[]): number => (!hl || ids.includes(hl) ? 1 : 0.3)

  // assi
  ctx.save()
  ctx.strokeStyle = TOKENS.lineStrong
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(cx - SCENE.kExtent * R, cy + 0.5)
  ctx.lineTo(cx + SCENE.kExtent * R, cy + 0.5)
  ctx.moveTo(cx + 0.5, cy - SCENE.kExtent * R)
  ctx.lineTo(cx + 0.5, cy + SCENE.kExtent * R)
  ctx.stroke()
  ctx.restore()
  drawMathText(ctx, 'k_x', cx + SCENE.kExtent * R - 2, cy + 16, { size: 13, color: TOKENS.muted, align: 'right' })
  drawMathText(ctx, 'k_y', cx + 8, cy - SCENE.kExtent * R + 10, { size: 13, color: TOKENS.muted })

  // buccia termica ±2k_BT attorno a μ (in k: √((μ ± 2t)/E_F))
  const mu = m.muExact
  const t = m.t
  if (t > 0) {
    const kIn = Math.sqrt(Math.max(0, mu - 2 * t))
    const kOut = Math.sqrt(Math.max(0, mu + 2 * t))
    ctx.save()
    ctx.globalAlpha = 0.16 * dim(['T'])
    ctx.fillStyle = tColor
    ctx.beginPath()
    ctx.arc(cx, cy, Math.min(kOut, SCENE.kExtent) * R, 0, 2 * Math.PI)
    ctx.arc(cx, cy, kIn * R, 0, 2 * Math.PI, true)
    ctx.fill('evenodd')
    ctx.restore()
  }

  // stati permessi: punti a passo 1/statesPerKF (in k_F), opacità = f(E)
  const step = 1 / SCENE.statesPerKF
  const nMax = Math.floor(SCENE.kExtent / step)
  ctx.save()
  for (let i = -nMax; i <= nMax; i++) {
    for (let j = -nMax; j <= nMax; j++) {
      const kx = i * step
      const ky = j * step
      const k2 = kx * kx + ky * ky
      if (k2 > SCENE.kExtent * SCENE.kExtent) continue
      const occ = fermiDirac(k2, mu, t)
      const px = cx + kx * R
      const py = cy - ky * R
      ctx.beginPath()
      ctx.arc(px, py, 2.6, 0, 2 * Math.PI)
      ctx.strokeStyle = TOKENS.lineStrong
      ctx.lineWidth = 1
      ctx.stroke()
      if (occ > 0.01) {
        ctx.globalAlpha = occ * dim(['EF', 'k', 'T', 'n'])
        ctx.fillStyle = efColor
        ctx.fill()
        ctx.globalAlpha = 1
      }
    }
  }
  ctx.restore()

  // cerchio di Fermi
  ctx.save()
  ctx.globalAlpha = dim(['k', 'EF', 'n'])
  ctx.strokeStyle = kColor
  ctx.lineWidth = 1.8
  ctx.setLineDash([6, 4])
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.setLineDash([])
  const ang = -Math.PI / 4
  drawArrow(ctx, cx, cy, cx + Math.cos(ang) * R, cy + Math.sin(ang) * R, kColor, 1.8, 8)
  drawMathText(ctx, 'k_F', cx + Math.cos(ang) * R * 0.55 + 6, cy + Math.sin(ang) * R * 0.55 - 2, {
    size: 15,
    color: kColor,
    backdrop: withAlpha(TOKENS.bg, 0.8)
  })
  ctx.restore()

  // didascalie
  ctx.save()
  ctx.font = sansFont(11)
  ctx.textAlign = 'left'
  ctx.fillStyle = TOKENS.dim
  ctx.fillText(s.kScene.schematic, 12, h - 10)
  if (t > 0) {
    ctx.fillStyle = tColor
    ctx.globalAlpha = 0.85 * dim(['T'])
    ctx.textAlign = 'right'
    ctx.fillText(s.kScene.shell, w - 12, h - 10)
  }
  ctx.restore()
}

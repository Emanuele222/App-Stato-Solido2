/**
 * Vista 1 — sfera di Fermi (sezione k_z = 0) a riposo e traslata di δk:
 * mezzaluna svuotata in coda, riempita in testa, velocità dei portatori non compensati.
 * La traslazione segue il campo con costante di tempo di scena (transitorio ~τ).
 */
import { memo, useRef, type JSX } from 'react'
import { useReducedMotion } from '../../ui/motion'
import { quantityColor, TOKENS, toneColor, type QuantityId } from '../../ui/theme'
import { drawMathText, sansFont, useCanvasDraw, withAlpha } from '../../viz/canvas'
import { drawArrow } from '../transport-common/plot'
import { SCENE } from './manifest'
import type { SommerfeldModel } from './model'
import { strings as s } from './strings'

export const FermiShiftView = memo(function FermiShiftView({
  model,
  fieldOn,
  highlight
}: {
  model: SommerfeldModel
  fieldOn: boolean
  highlight: QuantityId | null
}): JSX.Element {
  const reduced = useReducedMotion()
  const current = useRef(fieldOn ? model.visualShift : 0)
  const ref = useCanvasDraw((ctx, size, dt) => {
    const target = fieldOn ? model.visualShift : 0
    let again = false
    if (reduced) current.current = target
    else {
      const diff = target - current.current
      if (Math.abs(diff) > 1e-4) {
        current.current += diff * (1 - Math.exp(-dt / SCENE.relaxVis))
        again = true
      } else current.current = target
    }
    draw(ctx, size.w, size.h, model, current.current, fieldOn, highlight)
    return again
  })
  return (
    <div className="tr-view tr-sommerfeld-sphere">
      <div className="tr-row">
        <div className="tr-cell">
          <canvas ref={ref} role="img" aria-label={s.sphereScene.aria} />
        </div>
      </div>
    </div>
  )
})

function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  m: SommerfeldModel,
  shift: number,
  fieldOn: boolean,
  hl: QuantityId | null
): void {
  const R = Math.max(24, Math.min((w - 60) / 2 / 1.45, (h - 50) / 2 / 1.25))
  const cx = w / 2 - R * 0.1
  const cy = h / 2 + 8
  const dx = shift * R // elettroni: δk lungo +x con 𝓔 lungo −x
  const efColor = quantityColor('EF')
  const kColor = quantityColor('k')
  const vColor = quantityColor('v')
  const dim = (ids: readonly QuantityId[]): number => (!hl || ids.includes(hl) ? 1 : 0.3)

  // assi
  ctx.save()
  ctx.strokeStyle = TOKENS.line
  ctx.beginPath()
  ctx.moveTo(cx - 1.4 * R, cy + 0.5)
  ctx.lineTo(cx + 1.5 * R, cy + 0.5)
  ctx.moveTo(cx + 0.5, cy - 1.2 * R)
  ctx.lineTo(cx + 0.5, cy + 1.2 * R)
  ctx.stroke()
  ctx.restore()
  drawMathText(ctx, 'k_x', cx + 1.5 * R, cy + 16, { size: 13, color: TOKENS.muted, align: 'right' })
  drawMathText(ctx, 'k_y', cx + 8, cy - 1.2 * R + 10, { size: 13, color: TOKENS.muted })

  // sfera traslata (piena)
  ctx.save()
  ctx.globalAlpha = 0.2 * dim(['EF', 'k', 'n'])
  ctx.fillStyle = efColor
  ctx.beginPath()
  ctx.arc(cx + dx, cy, R, 0, 2 * Math.PI)
  ctx.fill()
  ctx.restore()

  if (dx > 0.5) {
    // mezzaluna in testa: dentro la sfera traslata, fuori da quella a riposo
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx + dx, cy, R, 0, 2 * Math.PI)
    ctx.clip()
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.arc(cx, cy, R, 0, 2 * Math.PI)
    ctx.globalAlpha = 0.85 * dim(['EF', 'k', 'v'])
    ctx.fillStyle = efColor
    ctx.fill('evenodd')
    ctx.restore()
    // mezzaluna in coda: dentro la sfera a riposo, fuori da quella traslata
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, 2 * Math.PI)
    ctx.clip()
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.arc(cx + dx, cy, R, 0, 2 * Math.PI)
    ctx.globalAlpha = 0.9 * dim(['EF', 'k', 'v'])
    ctx.fillStyle = toneColor('emptiedStates')
    ctx.fill('evenodd')
    ctx.restore()
  }

  // buccia termica (visibile solo ad alte T)
  const shellPx = m.thermalShell * R
  if (shellPx > 1) {
    ctx.save()
    ctx.globalAlpha = 0.35 * dim(['T'])
    ctx.strokeStyle = quantityColor('T')
    ctx.lineWidth = 2 * shellPx
    ctx.beginPath()
    ctx.arc(cx + dx, cy, R, 0, 2 * Math.PI)
    ctx.stroke()
    ctx.restore()
  }

  // contorni: a riposo tratteggiato, traslato pieno
  ctx.save()
  ctx.strokeStyle = TOKENS.textSoft
  ctx.globalAlpha = 0.75
  ctx.setLineDash([5, 4])
  ctx.lineWidth = 1.3
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.globalAlpha = dim(['EF', 'k'])
  ctx.strokeStyle = efColor
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.arc(cx + dx, cy, R, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.restore()

  // velocità dei portatori non compensati: frecce radiali sul bordo in testa
  if (dx > 2) {
    ctx.save()
    ctx.globalAlpha = dim(['v'])
    for (let i = -3; i <= 3; i++) {
      const th = (i / 3) * (Math.PI / 3)
      const weight = Math.cos(th)
      const x0 = cx + dx + R * Math.cos(th)
      const y0 = cy - R * Math.sin(th)
      const len = 14 + 16 * weight
      drawArrow(ctx, x0, y0, x0 + len * Math.cos(th), y0 - len * Math.sin(th), withAlpha(vColor, 0.4 + 0.6 * weight), 1.6, 6)
    }
    ctx.restore()
    drawMathText(ctx, 'v_F', cx + dx + R + 36, cy - 6, { size: 14, color: withAlpha(vColor, dim(['v'])) })
  }

  // δk e k_F
  ctx.save()
  ctx.globalAlpha = dim(['k'])
  if (dx > 6) {
    drawArrow(ctx, cx, cy + R + 14, cx + dx, cy + R + 14, kColor, 2, 7)
    drawMathText(ctx, 'δk', cx + dx / 2, cy + R + 32, { size: 14, color: kColor, align: 'center' })
  }
  const ang = (3 * Math.PI) / 4
  drawArrow(ctx, cx + dx, cy, cx + dx + Math.cos(ang) * R, cy - Math.sin(ang) * R, withAlpha(kColor, 0.75), 1.4, 7)
  drawMathText(ctx, 'k_F', cx + dx + Math.cos(ang) * R * 0.5 - 22, cy - Math.sin(ang) * R * 0.5 - 2, { size: 14, color: kColor })
  ctx.restore()

  // campo
  ctx.save()
  ctx.globalAlpha = dim(['Efield'])
  if (fieldOn && m.visualShift > 0) {
    drawArrow(ctx, w - 18, 20, w - 90, 20, quantityColor('Efield'), 2, 8)
    drawMathText(ctx, '𝓔', w - 98, 25, { size: 15, color: quantityColor('Efield'), align: 'right', italic: false })
  } else {
    ctx.font = sansFont(11)
    ctx.fillStyle = TOKENS.dim
    ctx.textAlign = 'right'
    ctx.fillText(s.sphereScene.off, w - 14, 22)
  }
  ctx.restore()

  // didascalie
  ctx.save()
  ctx.font = sansFont(11)
  ctx.textAlign = 'left'
  ctx.fillStyle = efColor
  ctx.globalAlpha = dim(['EF', 'k', 'v'])
  ctx.fillText(`■ ${s.sphereScene.front}`, 12, h - 26)
  ctx.fillStyle = toneColor('emptiedStates')
  ctx.fillText(`■ ${s.sphereScene.tail}`, 12, h - 10)
  ctx.globalAlpha = 1
  ctx.fillStyle = m.visualClamped ? quantityColor('T') : TOKENS.dim
  ctx.textAlign = 'right'
  ctx.fillText(m.visualClamped ? s.sphereScene.clamped : s.sphereScene.carriers, w - 12, h - 10)
  ctx.restore()
}

/**
 * Vista 2 — rapporti Drude/Sommerfeld su scala logaritmica, una riga per grandezza:
 * c_el (≈ 80), ⟨v²⟩ (≈ 1/180), il loro prodotto (9/2π²), ℓ, κ e L.
 * Accanto, i valori nelle loro unità; per L anche i valori misurati della dispensa.
 */
import { memo, type JSX } from 'react'
import { LORENZ_EXPERIMENTAL } from '../../physics/transport'
import { formatNumber } from '../../ui/format'
import { quantityColor, TOKENS, toneColor, type QuantityId } from '../../ui/theme'
import { drawMathText, drawRichText, sansFont, useCanvasDraw, withAlpha } from '../../viz/canvas'
import { formatScientific } from '../transport-common/ui'
import { SCENE } from './manifest'
import type { ComparisonRow, SommerfeldModel } from './model'
import { strings as s } from './strings'

const ROW_QUANTITY: Record<ComparisonRow['id'], readonly QuantityId[]> = {
  c: ['CV', 'T'],
  v2: ['v', 'T'],
  cv2: ['CV', 'v', 'T'],
  ell: ['tau', 'v'],
  kappa: ['T', 'tau'],
  L: ['T', 'sigma']
}

const UNITS: Record<ComparisonRow['id'], string> = {
  c: 'J m⁻³ K⁻¹',
  v2: 'm²/s²',
  cv2: 'W m⁻¹ K⁻¹ s⁻¹',
  ell: 'nm',
  kappa: 'W m⁻¹ K⁻¹',
  L: 'W Ω K⁻²'
}

export const CompareView = memo(function CompareView({
  model,
  highlight
}: {
  model: SommerfeldModel
  highlight: QuantityId | null
}): JSX.Element {
  const ref = useCanvasDraw((ctx, size) => {
    draw(ctx, size.w, size.h, model, highlight)
    return false
  })
  return (
    <div className="tr-view">
      <div className="tr-row">
        <div className="tr-cell">
          <canvas ref={ref} role="img" aria-label={s.compareScene.aria} />
        </div>
      </div>
    </div>
  )
})

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, m: SommerfeldModel, hl: QuantityId | null): void {
  const labelW = 78
  const valueW = Math.min(230, Math.max(150, w * 0.3))
  const x0 = labelW
  const x1 = w - valueW - 10
  const top = 26
  const bottom = h - 26
  const rows = m.rows
  const rowH = (bottom - top) / rows.length
  const a: number = SCENE.ratioMinExp
  const b: number = SCENE.ratioMaxExp
  const X = (ratio: number): number => x0 + ((Math.log10(Math.max(ratio, 10 ** a)) - a) / (b - a)) * (x1 - x0)
  const x1line = X(1)

  // griglia delle decadi e asse
  ctx.save()
  ctx.font = sansFont(10.5)
  ctx.textAlign = 'center'
  for (let p = a; p <= b; p++) {
    const x = Math.round(X(10 ** p)) + 0.5
    ctx.strokeStyle = p === 0 ? TOKENS.lineStrong : TOKENS.line
    ctx.globalAlpha = p === 0 ? 1 : 0.6
    ctx.beginPath()
    ctx.moveTo(x, top - 6)
    ctx.lineTo(x, bottom)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  ctx.restore()
  for (let p = a; p <= b; p++) {
    drawMathText(ctx, p === 0 ? '1' : `10^{${p}}`, X(10 ** p), bottom + 16, { size: 10.5, color: TOKENS.muted, align: 'center', italic: false })
  }
  ctx.save()
  ctx.font = sansFont(11)
  ctx.fillStyle = TOKENS.muted
  ctx.textAlign = 'left'
  ctx.fillText(`← ${s.compareScene.under}`, x0, 14)
  ctx.textAlign = 'right'
  ctx.fillText(`${s.compareScene.over} →`, x1, 14)
  ctx.restore()

  rows.forEach((r, i) => {
    const yc = top + (i + 0.5) * rowH
    const ratio = r.drude / r.sommerfeld
    const dim = !hl || ROW_QUANTITY[r.id].includes(hl) ? 1 : 0.3
    const emphasize = r.id === 'cv2' || r.id === 'L'
    if (emphasize) {
      ctx.fillStyle = TOKENS.raised
      ctx.fillRect(4, yc - rowH / 2 + 2, w - 8, rowH - 4)
    }
    // etichetta
    drawRichText(ctx, `$${s.compareScene.rows[r.id]}$`, 10, yc + 4, { size: 12.5, color: withAlpha(TOKENS.text, dim), italicMath: true })
    // barra da 1 al rapporto
    const xr = X(ratio)
    const barH = Math.min(14, rowH * 0.42)
    ctx.save()
    ctx.globalAlpha = dim
    ctx.fillStyle = withAlpha(ratio > 1 ? quantityColor('Ek') : toneColor('heatCurrent'), 0.75)
    ctx.fillRect(Math.min(x1line, xr), yc - barH / 2, Math.abs(xr - x1line), barH)
    ctx.restore()
    // valore del rapporto
    const txt = ratio >= 10 ? formatNumber(ratio, 0) : ratio >= 1 ? formatNumber(ratio, 2) : ratio >= 0.1 ? formatNumber(ratio, 2) : `1/${formatNumber(1 / ratio, 0)}`
    ctx.save()
    ctx.font = sansFont(11.5, 600)
    ctx.fillStyle = withAlpha(TOKENS.text, dim)
    ctx.textAlign = ratio > 1 ? 'left' : 'right'
    ctx.fillText(txt, ratio > 1 ? xr + 6 : xr - 6, yc + 4)
    ctx.restore()
    // valori nelle loro unità
    const scale = r.id === 'ell' ? 1e9 : 1
    ctx.save()
    ctx.font = sansFont(10.5)
    ctx.fillStyle = withAlpha(TOKENS.muted, dim)
    ctx.textAlign = 'left'
    ctx.fillText(`D ${formatScientific(r.drude * scale, 2)}`, x1 + 16, yc - 3)
    ctx.fillStyle = withAlpha(TOKENS.textSoft, dim)
    ctx.fillText(`S ${formatScientific(r.sommerfeld * scale, 2)}  ${UNITS[r.id]}`, x1 + 16, yc + 11)
    ctx.restore()
  })

  // L misurati: rombi sulla riga di L (rapporto misura/Sommerfeld)
  const iL = rows.findIndex((r) => r.id === 'L')
  if (iL >= 0) {
    const yc = top + (iL + 0.5) * rowH
    const lS = rows[iL].sommerfeld
    ctx.save()
    ctx.fillStyle = TOKENS.text
    for (const e of LORENZ_EXPERIMENTAL) {
      const x = X(e.value / lS)
      ctx.beginPath()
      ctx.moveTo(x, yc - 9)
      ctx.lineTo(x + 4, yc - 5)
      ctx.lineTo(x, yc - 1)
      ctx.lineTo(x - 4, yc - 5)
      ctx.closePath()
      ctx.fill()
    }
    ctx.font = sansFont(10)
    ctx.textAlign = 'left'
    ctx.fillText(`◆ ${s.compareScene.expL}`, x0 + 4, yc + rowH / 2 - 4)
    ctx.restore()
  }
}

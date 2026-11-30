/**
 * Vista 2 — coefficiente di Hall della Tab. 3.1: previsione −1/ne contro misure
 * nel solido e nel liquido, con il metallo scelto evidenziato.
 */
import { memo, useMemo, type JSX } from 'react'
import { hallCoefficient, TRANSPORT_METALS } from '../../physics/transport'
import { quantityColor, TOKENS, type QuantityId } from '../../ui/theme'
import { RichText } from '../../ui/tex'
import { drawMathText, sansFont, useCanvasDraw, withAlpha } from '../../viz/canvas'
import { ChartLegend, type LegendEntry } from '../../viz/ChartLegend'
import { drawAxes, frameY, standardFrame } from '../transport-common/plot'
import { strings as s } from './strings'

const METALS = TRANSPORT_METALS.filter((m) => m.hallSolid !== null)

export const HallTableView = memo(function HallTableView({
  metalId,
  highlight,
  onSelect
}: {
  metalId: string
  highlight: QuantityId | null
  onSelect: (id: string) => void
}): JSX.Element {
  const canvasRef = useCanvasDraw((ctx, size) => {
    draw(ctx, size.w, size.h, metalId, highlight)
    return false
  })
  const legend = useMemo<readonly LegendEntry[]>(
    () => [
      { id: 'th', keyKind: 'solid', color: 'var(--q-Ek)', label: <RichText text={s.tableScene.legendTheory} /> },
      { id: 'sol', keyKind: 'solid', color: 'var(--q-B)', label: s.tableScene.legendSolid },
      { id: 'liq', keyKind: 'dashed', color: 'var(--q-B)', label: s.tableScene.legendLiquid }
    ],
    []
  )
  return (
    <div className="tr-view">
      <div className="tr-bar">
        <ChartLegend entries={legend} ariaLabel={s.tableScene.legendAria} />
      </div>
      <div className="tr-row">
        <div className="tr-cell">
          <canvas
            ref={canvasRef}
            className="is-interactive"
            role="img"
            aria-label={s.tableScene.aria}
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect()
              const x = e.clientX - rect.left
              const f = frameFor(rect.width, rect.height)
              const idx = Math.floor(((x - f.x0) / (f.x1 - f.x0)) * METALS.length)
              if (idx >= 0 && idx < METALS.length) onSelect(METALS[idx].id)
            }}
          />
        </div>
      </div>
    </div>
  )
})

function frameFor(w: number, h: number) {
  return standardFrame(w, h, { xMin: 0, xMax: METALS.length, yMin: -28, yMax: 28 }, { l: 46, t: 22, b: 26, r: 12 })
}

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, metalId: string, highlight: QuantityId | null): void {
  const f = frameFor(w, h)
  const groupW = (f.x1 - f.x0) / METALS.length
  // colonna del metallo scelto
  const sel = METALS.findIndex((m) => m.id === metalId)
  if (sel >= 0) {
    ctx.save()
    ctx.fillStyle = TOKENS.raised
    ctx.fillRect(f.x0 + sel * groupW, f.y0, groupW, f.y1 - f.y0)
    ctx.restore()
  }
  drawAxes(ctx, f, { yLabel: s.tableScene.yLabel, yTicks: 5, xCustom: [] })
  // zero
  const y0 = frameY(f, 0)
  ctx.save()
  ctx.strokeStyle = TOKENS.lineStrong
  ctx.beginPath()
  ctx.moveTo(f.x0, y0 + 0.5)
  ctx.lineTo(f.x1, y0 + 0.5)
  ctx.stroke()
  ctx.restore()

  const dimB = highlight && highlight !== 'B' && highlight !== 'n' ? 0.3 : 1
  const bw = Math.min(16, groupW * 0.22)
  const theoryColor = quantityColor('Ek')
  const bColor = quantityColor('B')
  METALS.forEach((m, i) => {
    const cx = f.x0 + (i + 0.5) * groupW
    const vals: { v: number | null; kind: 'th' | 'sol' | 'liq' }[] = [
      { v: hallCoefficient(m.densityM3) / 1e-11, kind: 'th' },
      { v: m.hallSolid, kind: 'sol' },
      { v: m.hallLiquid, kind: 'liq' }
    ]
    vals.forEach((item, j) => {
      const x = cx + (j - 1) * (bw + 3) - bw / 2
      if (item.v === null) return
      const y = frameY(f, Math.max(-28, Math.min(28, item.v)))
      ctx.save()
      ctx.globalAlpha = dimB
      if (item.kind === 'th') {
        ctx.fillStyle = withAlpha(theoryColor, 0.75)
        ctx.fillRect(x, Math.min(y, y0), bw, Math.abs(y - y0))
      } else if (item.kind === 'sol') {
        ctx.fillStyle = withAlpha(bColor, 0.85)
        ctx.fillRect(x, Math.min(y, y0), bw, Math.abs(y - y0))
        if (item.v > 0) {
          // segno «sbagliato»: contorno chiaro per farlo saltare all'occhio
          ctx.strokeStyle = TOKENS.text
          ctx.lineWidth = 1.2
          ctx.strokeRect(x - 1.5, Math.min(y, y0) - 1.5, bw + 3, Math.abs(y - y0) + 3)
        }
      } else {
        ctx.strokeStyle = bColor
        ctx.setLineDash([3, 2])
        ctx.lineWidth = 1.3
        ctx.strokeRect(x + 0.5, Math.min(y, y0) + 0.5, bw - 1, Math.abs(y - y0))
      }
      ctx.restore()
    })
    // simbolo del metallo
    ctx.save()
    ctx.font = sansFont(12, m.id === metalId ? 600 : 400)
    ctx.fillStyle = m.id === metalId ? TOKENS.text : TOKENS.muted
    ctx.textAlign = 'center'
    ctx.fillText(m.symbol, cx, f.y1 + 16)
    ctx.restore()
    if ((m.hallSolid ?? 0) > 0) {
      drawMathText(ctx, `+${String(m.hallSolid).replace('.', ',')}`, cx + 2, frameY(f, Math.min(27, m.hallSolid!)) - 4, {
        size: 11,
        color: TOKENS.text,
        align: 'center',
        italic: false
      })
    }
  })
}

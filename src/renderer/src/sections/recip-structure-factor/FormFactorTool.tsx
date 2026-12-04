/**
 * Strumento — «Fattore di forma» (`ToolToggle`): grafico di f(sin θ/λ) per
 * l'alluminio (punti letti dalla figura della dispensa, fermi a 0,8 Å⁻¹, con i
 * riflessi dell'Al segnati sopra) e per l'idrogeno (formula analitica).
 */
import { useMemo, useRef, useState, type JSX } from 'react'
import { ALUMINUM_FORM_FACTOR, gFromSinThetaOverLambda } from '../../physics/diffraction'
import { formatNumber } from '../../ui/format'
import { RichText } from '../../ui/tex'
import { QUANTITIES, TOKENS } from '../../ui/theme'
import { boxesOverlap, drawMathText, measureMathText, sansFont, withAlpha, type RectBox } from '../../viz/canvas'
import { PlotCanvas } from '../../viz/PlotCanvas'
import {
  drawAxes,
  drawCurve,
  drawHLine,
  drawMarker,
  drawVLine,
  frameX,
  frameY,
  invFrameX,
  standardFrame,
  type PlotFrame
} from '../../viz/plot'
import { computeFormFactorToolModel } from './model'
import { strings as s } from './strings'

export interface FormFactorToolProps {
  readonly aAl: number
  readonly lambda: number
  readonly normalized: boolean
  readonly onToggleNormalized: () => void
}

export function FormFactorTool({
  aAl,
  lambda,
  normalized,
  onToggleNormalized
}: FormFactorToolProps): JSX.Element {
  const toolModel = useMemo(() => computeFormFactorToolModel(aAl, lambda), [aAl, lambda])
  const [hoverS, setHoverS] = useState<number | null>(null)
  const panelsRef = useRef<{ kind: 'al' | 'h' | 'norm'; frame: PlotFrame }[]>([])

  const alColor = QUANTITIES.fj.color
  const hColor = QUANTITIES.a.color
  const reflColor = QUANTITIES.SG.color

  return (
    <div className="sf-ff-layout">
      <div className="sf-ff-bar">
        <span className="sf-ff-note">
          <RichText text={s.formFactor.figureNotice} />
        </span>
        <div className="sf-ff-modes" role="group" aria-label="Modalità fattore di forma">
          <button
            type="button"
            className={'sf-quick-pill' + (!normalized ? ' is-active' : '')}
            aria-pressed={!normalized}
            onClick={() => normalized && onToggleNormalized()}
          >
            {s.formFactor.modeRaw}
          </button>
          <button
            type="button"
            className={'sf-quick-pill' + (normalized ? ' is-active' : '')}
            aria-pressed={normalized}
            onClick={() => !normalized && onToggleNormalized()}
          >
            {s.formFactor.modeNorm}
          </button>
        </div>
      </div>

      <div className="sf-ff-canvas-wrap">
        <PlotCanvas
          ariaLabel={s.formFactor.aria}
          minHeight={135}
          draw={(ctx, size) => {
            panelsRef.current = []
            if (normalized) {
              const f = standardFrame(
                size.w,
                size.h,
                { xMin: 0, xMax: toolModel.sMaxPlot, yMin: 0, yMax: 1.12 },
                { l: 42, r: 16, t: 26, b: 38 }
              )
              panelsRef.current.push({ kind: 'norm', frame: f })
              drawAxes(ctx, f, {
                xLabel: s.formFactor.xLabel,
                yLabel: s.formFactor.yLabelNorm,
                xTicks: 5,
                yTicks: 4
              })
              drawHLine(ctx, f, 1, { color: TOKENS.dim, dash: [4, 4], alpha: 0.7 })
              drawVLine(ctx, f, toolModel.sMaxAlFigure, { color: TOKENS.muted, dash: [3, 3], alpha: 0.75 })
              drawCurve(ctx, f, toolModel.alCurveS, toolModel.alCurveFNorm, { color: alColor, width: 2.2 })
              drawCurve(ctx, f, toolModel.hCurveS, toolModel.hCurveF, { color: hColor, width: 2.2 })

              const alEndX = frameX(f, toolModel.sMaxAlFigure)
              const alEndY = frameY(f, toolModel.alCurveFNorm[toolModel.alCurveFNorm.length - 1])
              drawMarker(ctx, f, toolModel.sMaxAlFigure, toolModel.alCurveFNorm[toolModel.alCurveFNorm.length - 1], {
                color: alColor,
                radius: 3.5
              })
              drawMathText(ctx, 'Al (stop 0,8)', alEndX - 6, alEndY - 8, {
                size: 10.5,
                color: alColor,
                align: 'right',
                italic: false,
                backdrop: withAlpha(TOKENS.bg, 0.8)
              })
              const hx = frameX(f, 0.22)
              const hy = frameY(f, toolModel.hCurveF[Math.round((0.22 / toolModel.sMaxPlot) * (toolModel.hCurveF.length - 1))])
              drawMathText(ctx, 'H (analitico)', hx + 8, hy - 8, {
                size: 10.5,
                color: hColor,
                align: 'left',
                italic: false,
                backdrop: withAlpha(TOKENS.bg, 0.8)
              })

              if (hoverS !== null) {
                drawHoverReadout(ctx, f, hoverS, toolModel, true)
              }
              return
            }

            // Due grafici affiancati: Al (Z = 13) a sinistra, H (Z = 1) a destra
            const midGap = 24
            const halfW = (size.w - midGap) / 2

            // Pannello sinistro: Alluminio (da figura, stop a 0,8 Å⁻¹)
            const fAl = standardFrame(
              halfW,
              size.h,
              { xMin: 0, xMax: toolModel.sMaxPlot, yMin: 0, yMax: 14.4 },
              { l: 38, r: 10, t: 28, b: 38 }
            )
            panelsRef.current.push({ kind: 'al', frame: fAl })
            drawAxes(ctx, fAl, {
              xLabel: s.formFactor.xLabel,
              yLabel: 'f (Al, Z = 13)',
              xTicks: 4,
              yTicks: 4,
              yLabelColor: alColor
            })
            drawHLine(ctx, fAl, ALUMINUM_FORM_FACTOR.z, { color: TOKENS.dim, dash: [4, 4], alpha: 0.65 })
            // Area oltre 0,8 Å⁻¹ dove la figura si ferma
            const bxAl = frameX(fAl, toolModel.sMaxAlFigure)
            ctx.save()
            ctx.fillStyle = withAlpha(TOKENS.dim, 0.14)
            ctx.fillRect(bxAl, fAl.y0, fAl.x1 - bxAl, fAl.y1 - fAl.y0)
            ctx.restore()
            drawVLine(ctx, fAl, toolModel.sMaxAlFigure, { color: TOKENS.muted, dash: [3, 3], alpha: 0.75 })
            drawCurve(ctx, fAl, toolModel.alCurveS, toolModel.alCurveF, { color: alColor, width: 2.2 })

            // Marcatori dei riflessi dell'Al (111..511/333) con posizionamento anti-collisione
            const occAl: RectBox[] = []
            for (const m of toolModel.alReflections) {
              if (m.s > toolModel.sMaxAlFigure) continue
              drawMarker(ctx, fAl, m.s, m.f, { color: reflColor, radius: 3.3 })
              const px = frameX(fAl, m.s)
              const py = frameY(fAl, m.f)
              const tw = measureMathText(ctx, m.label, 9.5, false)
              const cands = m.preferBelowLeft
                ? [
                    { x: px - 5, y: py + 11, align: 'right' as const },
                    { x: px + 5, y: py - 5, align: 'left' as const },
                    { x: px - 5, y: py - 5, align: 'right' as const }
                  ]
                : [
                    { x: px + 5, y: py - 5, align: 'left' as const },
                    { x: px - 5, y: py + 11, align: 'right' as const },
                    { x: px + 5, y: py + 11, align: 'left' as const }
                  ]
              for (const c of cands) {
                const x0 = c.align === 'left' ? c.x : c.x - tw
                const box: RectBox = { x0: x0 - 2, y0: c.y - 9, x1: x0 + tw + 2, y1: c.y + 3 }
                if (
                  box.x0 >= fAl.x0 + 2 &&
                  box.x1 <= fAl.x1 - 2 &&
                  box.y0 >= fAl.y0 + 2 &&
                  box.y1 <= fAl.y1 - 2 &&
                  !occAl.some((o) => boxesOverlap(box, o, 2))
                ) {
                  drawMathText(ctx, m.label, c.x, c.y, {
                    size: 9.5,
                    color: TOKENS.textSoft,
                    align: c.align,
                    italic: false,
                    backdrop: withAlpha(TOKENS.bg, 0.72)
                  })
                  occAl.push(box)
                  break
                }
              }
            }

            drawMathText(ctx, 'stop 0,8 Å^{−1}', bxAl - 4, fAl.y0 + 13, {
              size: 9.5,
              color: TOKENS.muted,
              align: 'right',
              italic: false
            })

            // Pannello destro: Idrogeno (formula analitica, Z = 1)
            const xOff = halfW + midGap
            const fH = standardFrame(
              halfW,
              size.h,
              { xMin: 0, xMax: toolModel.sMaxPlot, yMin: 0, yMax: 1.12 },
              { l: 38, r: 12, t: 28, b: 38 }
            )
            const fHShifted: PlotFrame = { ...fH, x0: fH.x0 + xOff, x1: fH.x1 + xOff }
            panelsRef.current.push({ kind: 'h', frame: fHShifted })
            drawAxes(ctx, fHShifted, {
              xLabel: s.formFactor.xLabel,
              yLabel: 'f (H, Z = 1)',
              xTicks: 4,
              yTicks: 4,
              yLabelColor: hColor
            })
            drawHLine(ctx, fHShifted, 1, { color: TOKENS.dim, dash: [4, 4], alpha: 0.65 })
            drawCurve(ctx, fHShifted, toolModel.hCurveS, toolModel.hCurveF, { color: hColor, width: 2.2 })

            // Punto 0,5 Å⁻¹ → ≈ 0,07 (dispensa §14)
            drawMarker(ctx, fHShifted, toolModel.hMark05.s, toolModel.hMark05.f, { color: hColor, radius: 3.8 })
            const hmx = frameX(fHShifted, toolModel.hMark05.s)
            const hmy = frameY(fHShifted, toolModel.hMark05.f)
            drawMathText(ctx, `0,5 Å^{−1} → ${formatNumber(toolModel.hMark05.f, 2)}`, hmx, hmy - 10, {
              size: 10,
              color: hColor,
              align: 'center',
              italic: false,
              backdrop: withAlpha(TOKENS.bg, 0.8)
            })

            if (hoverS !== null) {
              drawHoverReadout(ctx, fAl, hoverS, toolModel, false, fHShifted)
            }
          }}
          onPointerMove={(x) => {
            for (const p of panelsRef.current) {
              if (x >= p.frame.x0 && x <= p.frame.x1) {
                const sVal = Math.max(0, Math.min(toolModel.sMaxPlot, invFrameX(p.frame, x)))
                setHoverS(sVal)
                return
              }
            }
            setHoverS(null)
          }}
          onPointerLeave={() => setHoverS(null)}
        />
      </div>
    </div>
  )
}

function drawHoverReadout(
  ctx: CanvasRenderingContext2D,
  fLeft: PlotFrame,
  sVal: number,
  model: ReturnType<typeof computeFormFactorToolModel>,
  isNorm: boolean,
  fRight?: PlotFrame
): void {
  const g = gFromSinThetaOverLambda(sVal)
  const idx = Math.min(model.hCurveF.length - 1, Math.max(0, Math.round((sVal / model.sMaxPlot) * (model.hCurveF.length - 1))))
  const fH = model.hCurveF[idx]
  const inAl = sVal <= model.sMaxAlFigure
  const alIdx = Math.min(model.alCurveF.length - 1, Math.max(0, Math.round((sVal / model.sMaxAlFigure) * (model.alCurveF.length - 1))))
  const fAl = inAl ? (isNorm ? model.alCurveFNorm[alIdx] : model.alCurveF[alIdx]) : null

  drawVLine(ctx, fLeft, sVal, { color: TOKENS.textSoft, width: 1, dash: [2, 2], alpha: 0.7 })
  if (fRight) drawVLine(ctx, fRight, sVal, { color: TOKENS.textSoft, width: 1, dash: [2, 2], alpha: 0.7 })

  const txt =
    `sin θ/λ = ${formatNumber(sVal, 2)} Å⁻¹ · G = ${formatNumber(g, 2)} Å⁻¹ · ` +
    `Al: ${fAl !== null ? formatNumber(fAl, 2) : 'fuori fig.'} · H: ${formatNumber(fH, 2)}`
  ctx.save()
  ctx.font = sansFont(10.5)
  const w = ctx.measureText(txt).width + 10
  const x = Math.max(fLeft.x0 + 4, (fRight ? fRight.x1 : fLeft.x1) - w - 4)
  const y = fLeft.y0 + 2
  ctx.fillStyle = withAlpha(TOKENS.bg, 0.9)
  ctx.fillRect(x, y, w, 17)
  ctx.fillStyle = TOKENS.textSoft
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(txt, x + 5, y + 8.5)
  ctx.restore()
}

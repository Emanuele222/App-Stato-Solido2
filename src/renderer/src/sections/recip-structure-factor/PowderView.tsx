/**
 * Vista 1 — «Diffrattogramma di polvere»: bastoncini I(2θ) su PlotCanvas (viz/plot.ts)
 * con etichette anti-collisione, estinti tratteggiati, Kβ in grigio, picchi «fuori figura»
 * per Al + Mo oltre sin θ/λ = 0,8 Å⁻¹ e tabella di indicizzazione compatta sotto il grafico.
 */
import { useMemo, useRef, type JSX } from 'react'
import { formatNumber } from '../../ui/format'
import { RichText, Tex } from '../../ui/tex'
import { QUANTITIES, TOKENS, type QuantityId } from '../../ui/theme'
import { drawMathText, measureMathText, sansFont, withAlpha, type RectBox } from '../../viz/canvas'
import { PlotCanvas } from '../../viz/PlotCanvas'
import {
  drawAxes,
  drawStickPeaks,
  drawVLine,
  frameX,
  frameY,
  nearestPeak,
  standardFrame,
  type DrawnPeak,
  type PlotFrame,
  type StickPeak
} from '../../viz/plot'
import { NUMERICS } from './manifest'
import {
  layoutStickLabels,
  type PowderModel,
  type SectionPeak,
  type StickDrawInput
} from './model'
import { strings as s } from './strings'

export interface PowderViewProps {
  readonly model: PowderModel
  readonly selectedFamilyKey: string
  readonly hoveredPeakId: string | null
  readonly showKbeta: boolean
  readonly showExtinct: boolean
  readonly useFormFactor: boolean
  readonly highlight: QuantityId | null
  readonly onSelectFamily: (fKey: string) => void
  readonly onOpenPhasors: (fKey: string) => void
  readonly onHoverPeak: (id: string | null) => void
  readonly onSwitchToAl: () => void
}

export function PowderView({
  model,
  selectedFamilyKey,
  hoveredPeakId,
  showKbeta,
  showExtinct,
  useFormFactor,
  highlight,
  onSelectFamily,
  onOpenPhasors,
  onHoverPeak,
  onSwitchToAl
}: PowderViewProps): JSX.Element {
  const frameRef = useRef<PlotFrame | null>(null)
  const drawnRef = useRef<DrawnPeak[]>([])
  const peakByIdRef = useRef<Map<string, SectionPeak>>(new Map())

  const selectedKa = useMemo(
    () => model.kaPeaks.find((p) => p.fKey === selectedFamilyKey) ?? model.kaPeaks[0] ?? null,
    [model.kaPeaks, selectedFamilyKey]
  )
  const hoveredPeak = useMemo(
    () => (hoveredPeakId ? model.peaks.find((p) => p.id === hoveredPeakId) ?? null : null),
    [model.peaks, hoveredPeakId]
  )
  const activePeak = hoveredPeak ?? selectedKa

  const sgColor = QUANTITIES.SG.color
  const thColor = QUANTITIES.braggAngle.color
  const isCubic = model.structure.system === 'cubic'

  return (
    <div className="sf-powder-layout">
      <div className="sf-powder-strip">
        <div className="sf-powder-note">
          <RichText text={s.powder.notToScale} />
        </div>
        {useFormFactor && model.ff.constantFallbackForNonAl && (
          <div className="sf-powder-fallback">
            <RichText text={s.powder.formFactorAlOnlyNote} />
            <button type="button" className="sf-inline-btn" onClick={onSwitchToAl}>
              {s.powder.goAlButton}
            </button>
          </div>
        )}
        {activePeak && (
          <div className="sf-powder-readout num">
            <span className="sf-readout-hkl">{activePeak.hklParen}{activePeak.line === 'Kb' ? ' (Kβ)' : ''}</span>
            <span>2θ = {formatNumber(activePeak.twoThetaDeg, 2)}°</span>
            <span>d = {formatNumber(activePeak.d, 3)} Å</span>
            {activePeak.outOfFigure ? (
              <span className="sf-badge-out">{s.powder.outOfFigureTag}</span>
            ) : activePeak.status === 'extinct' ? (
              <span className="sf-badge-muted">estinto</span>
            ) : activePeak.isZeroedWeak ? (
              <span className="sf-badge-muted">
                <Tex tex="I = 0\;(f_A = f_B)" />
              </span>
            ) : (
              <span>m = {activePeak.multiplicity}</span>
            )}
            <button
              type="button"
              className="sf-inline-btn is-accent"
              onClick={() => onOpenPhasors(activePeak.fKey)}
            >
              {s.powder.openPhasors(activePeak.hklParen)}
            </button>
          </div>
        )}
      </div>

      <div className="sf-powder-canvas">
        <PlotCanvas
          ariaLabel={s.powder.aria}
          minHeight={110}
          draw={(ctx, size) => {
            const yMax = model.maxIntensity * 1.38
            const f = standardFrame(
              size.w,
              size.h,
              { xMin: NUMERICS.twoThetaMin, xMax: NUMERICS.twoThetaMax, yMin: 0, yMax },
              { l: 22, r: 14, t: 24, b: 38 }
            )
            frameRef.current = f
            drawAxes(ctx, f, {
              xLabel: s.powder.xLabel,
              yLabel: s.powder.yLabel,
              xUnit: '°',
              xTicks: 9,
              yTicks: 4,
              yNumbers: false,
              xLabelColor: highlight === 'braggAngle' ? thColor : TOKENS.textSoft,
              yLabelColor: highlight === 'SG' ? sgColor : TOKENS.textSoft
            })

            const reservedBoxes: RectBox[] = []

            // Zona fuori figura (Al con Mo oltre sin θ/λ = 0,8 Å⁻¹)
            if (model.outOfFigureBoundaryDeg !== null && model.outOfFigureBoundaryDeg < NUMERICS.twoThetaMax) {
              const bx = frameX(f, model.outOfFigureBoundaryDeg)
              ctx.save()
              ctx.fillStyle = withAlpha(TOKENS.dim, 0.14)
              ctx.fillRect(bx, f.y0, f.x1 - bx, f.y1 - f.y0)
              ctx.restore()
              drawVLine(ctx, f, model.outOfFigureBoundaryDeg, {
                color: TOKENS.muted,
                width: 1.2,
                dash: [4, 4],
                alpha: 0.85
              })
              const outText = f.x1 - bx > 155 ? 'fuori figura (sin θ/λ > 0,8 Å⁻¹)' : 'fuori figura (> 0,8 Å⁻¹)'
              const outW = measureMathText(ctx, outText, 10, false)
              const ox = Math.min(f.x1 - outW - 6, Math.max(bx + 6, f.x1 - outW - 8))
              const oy = f.y0 + 13
              drawMathText(ctx, outText, ox, oy, {
                size: 10,
                color: TOKENS.muted,
                align: 'left',
                italic: false,
                backdrop: withAlpha(TOKENS.bg, 0.85)
              })
              reservedBoxes.push({ x0: ox - 3, y0: oy - 11, x1: ox + outW + 3, y1: oy + 3 })
            }

            // Nota «altezze non in scala» dentro l'area del grafico (mai coperta da etichette)
            const scaleNote = 'altezze non in scala'
            const sw = measureMathText(ctx, scaleNote, 10, false)
            const sx = model.outOfFigureBoundaryDeg !== null ? f.x0 + 8 : f.x1 - sw - 6
            const sy = f.y0 + 13
            drawMathText(ctx, scaleNote, sx, sy, {
              size: 10,
              color: TOKENS.dim,
              align: 'left',
              italic: false,
              backdrop: withAlpha(TOKENS.bg, 0.78)
            })
            reservedBoxes.push({ x0: sx - 3, y0: sy - 11, x1: sx + sw + 3, y1: sy + 3 })

            if (model.peaks.length === 0) {
              ctx.save()
              ctx.font = sansFont(12.5)
              ctx.fillStyle = TOKENS.muted
              ctx.textAlign = 'center'
              ctx.textBaseline = 'middle'
              ctx.fillText('Nessun picco entro 2d ≥ λ', (f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2)
              ctx.restore()
              drawnRef.current = []
              return
            }

            const pMap = new Map<string, SectionPeak>()
            const standardSticks: StickPeak[] = []
            const outSticks: SectionPeak[] = []
            const zeroWeakSticks: SectionPeak[] = []
            const stickInputs: StickDrawInput[] = []

            for (const p of model.peaks) {
              pMap.set(p.id, p)
              const isSelected = p.line === 'Ka1' && p.fKey === selectedFamilyKey
              const isHovered = p.id === hoveredPeakId
              if (isSelected) {
                drawVLine(ctx, f, p.twoThetaDeg, {
                  color: thColor,
                  width: 1,
                  dash: [2, 3],
                  alpha: 0.45
                })
              }

              if (p.outOfFigure) {
                outSticks.push(p)
                const pyTop = frameY(f, yMax * 0.14)
                stickInputs.push({
                  id: p.id,
                  px: Math.round(frameX(f, p.twoThetaDeg)) + 0.5,
                  pyTop,
                  label: p.label,
                  kind: 'outOfFigure',
                  intensity: 0,
                  twoThetaDeg: p.twoThetaDeg,
                  selected: isSelected,
                  hovered: isHovered
                })
                continue
              }

              if (p.isZeroedWeak) {
                zeroWeakSticks.push(p)
                const pyTop = frameY(f, yMax * 0.07)
                stickInputs.push({
                  id: p.id,
                  px: Math.round(frameX(f, p.twoThetaDeg)) + 0.5,
                  pyTop,
                  label: p.label,
                  kind: 'weak',
                  intensity: 0,
                  twoThetaDeg: p.twoThetaDeg,
                  selected: isSelected,
                  hovered: isHovered
                })
                continue
              }

              const state =
                p.line === 'Kb'
                  ? 'kbeta'
                  : p.status === 'extinct'
                    ? 'extinct'
                    : p.status === 'weak'
                      ? 'weak'
                      : 'observed'

              standardSticks.push({
                id: p.id,
                x: p.twoThetaDeg,
                height: p.intensity,
                state
              })
              const hVal = state === 'extinct' ? yMax * 0.36 : p.intensity
              stickInputs.push({
                id: p.id,
                px: Math.round(frameX(f, p.twoThetaDeg)) + 0.5,
                pyTop: Math.max(f.y0, frameY(f, hVal)),
                label: p.label,
                kind: state,
                intensity: p.intensity,
                twoThetaDeg: p.twoThetaDeg,
                selected: isSelected,
                hovered: isHovered
              })
            }
            peakByIdRef.current = pMap

            // Disegna bastoncini standard tramite viz/plot.ts (senza etichette: le posizioniamo noi senza collisioni)
            const highlightId = hoveredPeakId ?? (selectedKa ? selectedKa.id : null)
            const baseDrawn = drawStickPeaks(ctx, f, standardSticks, {
              color: sgColor,
              extinctHeight: yMax * 0.36,
              highlightId,
              width: highlight === 'SG' ? 2.6 : 2.1
            })

            // Disegna i marcatori «fuori figura» (Al + Mo oltre 0,8 Å⁻¹)
            const extraDrawn: DrawnPeak[] = []
            for (const p of outSticks) {
              const px = Math.round(frameX(f, p.twoThetaDeg)) + 0.5
              const pyTop = frameY(f, yMax * 0.14)
              const hl = p.id === highlightId
              ctx.save()
              ctx.strokeStyle = hl ? TOKENS.text : TOKENS.muted
              ctx.lineWidth = hl ? 1.8 : 1.2
              ctx.setLineDash([2, 3])
              ctx.beginPath()
              ctx.moveTo(px, f.y1)
              ctx.lineTo(px, pyTop)
              ctx.stroke()
              ctx.setLineDash([])
              ctx.fillStyle = TOKENS.bg
              ctx.beginPath()
              ctx.arc(px, pyTop, 3, 0, Math.PI * 2)
              ctx.fill()
              ctx.stroke()
              ctx.restore()
              extraDrawn.push({ id: p.id, px, pyTop, labelBox: null })
            }

            // Disegna marcatori per picchi weak annullati quando f_A = f_B (KCl, CsI o slider = 1)
            for (const p of zeroWeakSticks) {
              const px = Math.round(frameX(f, p.twoThetaDeg)) + 0.5
              const pyTop = frameY(f, yMax * 0.07)
              const hl = p.id === highlightId
              ctx.save()
              ctx.strokeStyle = hl ? TOKENS.text : withAlpha(sgColor, 0.55)
              ctx.lineWidth = hl ? 1.6 : 1.1
              ctx.setLineDash([2, 2])
              ctx.beginPath()
              ctx.moveTo(px, f.y1)
              ctx.lineTo(px, pyTop)
              ctx.stroke()
              ctx.setLineDash([])
              ctx.fillStyle = TOKENS.bg
              ctx.beginPath()
              ctx.arc(px, pyTop, 2.8, 0, Math.PI * 2)
              ctx.fill()
              ctx.stroke()
              ctx.restore()
              extraDrawn.push({ id: p.id, px, pyTop, labelBox: null })
            }

            // Calcola e disegna le etichette anti-collisione
            const labelSize = size.w < 540 ? 9.5 : 10.5
            const placed = layoutStickLabels(
              f,
              stickInputs,
              (txt) => measureMathText(ctx, txt, labelSize, false),
              reservedBoxes,
              labelSize
            )

            const labelBoxById = new Map<string, RectBox>()
            for (const lab of placed) {
              if (lab.skipped) continue
              labelBoxById.set(lab.id, lab.box)
              const isHl = lab.id === highlightId
              const col = isHl
                ? TOKENS.text
                : lab.kind === 'extinct' || lab.kind === 'kbeta' || lab.kind === 'outOfFigure'
                  ? TOKENS.muted
                  : sgColor

              if (lab.leaderFrom && lab.leaderTo) {
                ctx.save()
                ctx.strokeStyle = withAlpha(TOKENS.dim, 0.7)
                ctx.lineWidth = 0.85
                ctx.setLineDash([2, 2])
                ctx.beginPath()
                ctx.moveTo(lab.leaderFrom[0], lab.leaderFrom[1])
                ctx.lineTo(lab.leaderTo[0], lab.leaderTo[1])
                ctx.stroke()
                ctx.restore()
              }

              ctx.save()
              ctx.translate(lab.anchorX, lab.anchorY)
              ctx.rotate(-Math.PI / 2)
              drawMathText(ctx, lab.label, 0, labelSize * 0.35, {
                size: labelSize,
                color: col,
                align: 'left',
                italic: false
              })
              ctx.restore()
            }

            drawnRef.current = [...baseDrawn, ...extraDrawn].map((d) => ({
              ...d,
              labelBox: labelBoxById.get(d.id) ?? d.labelBox
            }))
          }}
          onPointerMove={(x, y) => {
            const hit = nearestPeak(drawnRef.current, x, y, 8)
            onHoverPeak(hit ? hit.id : null)
          }}
          onPointerLeave={() => onHoverPeak(null)}
          onPointerDown={(x, y) => {
            const hit = nearestPeak(drawnRef.current, x, y, 10)
            if (!hit) return
            const pk = peakByIdRef.current.get(hit.id)
            if (pk) onSelectFamily(pk.fKey)
          }}
        />
      </div>

      {/* Legenda compatta del grafico */}
      <div className="sf-powder-legend">
        {showExtinct && model.extinctLabels.length > 0 && (
          <span>
            <RichText text={s.powder.extinctLegend} />
          </span>
        )}
        {showKbeta && model.kbLambda !== null && (
          <span>
            <RichText text={s.powder.kbetaLegend} />
          </span>
        )}
        {model.structure.species.length === 2 && (
          <span>
            <RichText text={s.powder.weakLegend} />
          </span>
        )}
        {model.hasOutOfFigurePeaks && (
          <span>
            <RichText text={s.powder.outOfFigureLegend} />
          </span>
        )}
      </div>

      {/* Tabella di indicizzazione compatta */}
      <div className="sf-indexing-wrap">
        <div className="sf-indexing-head">
          <span className="sf-indexing-title">{s.powder.indexingTitle}</span>
          <div className="sf-indexing-badges num">
            {model.indexingMultiplier !== null && model.indexingScaledSeq.length >= 2 && (
              <span className="sf-seq-badge">
                {s.powder.seqBadge(model.indexingMultiplier, model.indexingScaledSeq.join(' : '))}
              </span>
            )}
            {isCubic && model.extractedAMean !== null && (
              <span className="sf-a-badge">{s.powder.meanABadge(formatNumber(model.extractedAMean, 3))}</span>
            )}
          </div>
        </div>

        <div className="sf-indexing-scroll">
          <table className="sf-indexing-table num">
            <thead>
              <tr>
                <th data-q="hkl">{s.powder.hklCol}</th>
                <th data-q="braggAngle">{s.powder.twoThetaCol}</th>
                <th>{s.powder.sin2Col}</th>
                <th>{s.powder.ratioCol}</th>
                <th data-q="hkl" title="N = h² + k² + l²">{s.powder.nCol}</th>
                <th>{s.powder.dCol}</th>
                <th data-q="a">{s.powder.aCol}</th>
              </tr>
            </thead>
            <tbody>
              {model.indexingRows.map((r) => {
                const isSel = r.fKey === selectedFamilyKey
                return (
                  <tr
                    key={r.id}
                    className={(isSel ? 'is-selected' : '') + (r.outOfFigure ? ' is-out' : '')}
                    onClick={() => onSelectFamily(r.fKey)}
                  >
                    <td className="sf-col-hkl">
                      {r.hklLabel}
                      {r.outOfFigure && <span className="sf-row-tag">{s.powder.outOfFigureTag}</span>}
                    </td>
                    <td>{formatNumber(r.twoThetaDeg, 2)}°</td>
                    <td>{formatNumber(r.sin2Theta, 4)}</td>
                    <td>{formatNumber(r.ratio, 3)}</td>
                    <td>{r.n !== null ? r.n : '—'}</td>
                    <td>{formatNumber(r.d, 3)}</td>
                    <td>{r.aExtracted !== null ? formatNumber(r.aExtracted, 3) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {(model.extinctLabels.length > 0 && showExtinct) || model.vanishedWeakCount > 0 ? (
          <div className="sf-indexing-foot">
            {showExtinct && model.extinctLabels.length > 0 && (
              <span>{s.powder.extinctSummary(model.extinctLabels.slice(0, 5).join(', ') + (model.extinctLabels.length > 5 ? '…' : ''))}</span>
            )}
            {model.vanishedWeakCount > 0 && (
              <span>
                <RichText text={s.powder.weakZeroedSummary} />
              </span>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}

/**
 * Vista 2 — «Fasori»: somma testa-coda nel piano complesso dei fasori atomici
 * f_j e^{−iG·r_j} (f_j in rosa chiaro `fj`, risultante S_G in magenta `SG`),
 * con vista di lato dei piani (100) vs (200) per il BCC e riepilogo dei casi
 * simbolici della struttura (diamante 8f / 4f(1±i) / 0, NaCl/CsCl, HCP, ecc.).
 */
import { useMemo, type JSX } from 'react'
import { formatNumber } from '../../ui/format'
import { RichText, Tex } from '../../ui/tex'
import { DERIVED_TONES, QUANTITIES, SPECIES, TOKENS } from '../../ui/theme'
import { boxesOverlap, drawMathText, measureMathText, sansFont, withAlpha, type RectBox } from '../../viz/canvas'
import { PlotCanvas } from '../../viz/PlotCanvas'
import { drawArrow } from '../../viz/plot'
import { formatHklDigits, type PhasorModel, type Vista2PeakChoice } from './model'
import { texNum } from './formulas'
import { strings as s } from './strings'

export interface PhasorViewProps {
  readonly model: PhasorModel
  readonly choices: readonly Vista2PeakChoice[]
  readonly selectedFamilyKey: string
  readonly onSelectFamily: (fKey: string) => void
}

function formatFracCoord(x: number): string {
  const fracMap: [number, string][] = [
    [0, '0'],
    [0.25, '¼'],
    [0.5, '½'],
    [0.75, '¾'],
    [1 / 3, '⅓'],
    [2 / 3, '⅔']
  ]
  const w = ((x % 1) + 1) % 1
  for (const [val, sym] of fracMap) {
    if (Math.abs(w - val) < 1e-4) return sym
  }
  return formatNumber(x, 2)
}

function formatComplex(re: number, im: number): string {
  const r0 = Math.abs(re) < 1e-4 ? 0 : re
  const i0 = Math.abs(im) < 1e-4 ? 0 : im
  if (r0 === 0 && i0 === 0) return '0'
  if (i0 === 0) return formatNumber(r0, 2)
  if (r0 === 0) return `${formatNumber(i0, 2)} i`
  const sign = i0 >= 0 ? ' + ' : ' − '
  return `${formatNumber(r0, 2)}${sign}${formatNumber(Math.abs(i0), 2)} i`
}

export function PhasorView({
  model,
  choices,
  selectedFamilyKey,
  onSelectFamily
}: PhasorViewProps): JSX.Element {
  const quickChoices = useMemo(() => choices.slice(0, 6), [choices])
  const selectedChoice = choices.find((c) => c.fKey === selectedFamilyKey)

  const statusTag = model.isLatticeExtinction
    ? s.phasors.extinctLatticeTag
    : model.status === 'extinct'
      ? s.phasors.extinctBasisTag
      : model.status === 'weak'
        ? s.phasors.weakTag
        : s.phasors.allowedTag

  return (
    <div className="sf-phasor-layout">
      {/* Barra selezione picco in Vista 2 */}
      <div className="sf-phasor-bar">
        <div className="sf-phasor-select-wrap">
          <label htmlFor="sf-phasor-peak-select">{s.phasors.peakLabel}</label>
          <select
            id="sf-phasor-peak-select"
            value={selectedChoice?.fKey ?? model.hkl.join(',')}
            onChange={(e) => onSelectFamily(e.currentTarget.value)}
          >
            {choices.map((c) => {
              const tt = c.twoThetaDeg !== null ? `${formatNumber(c.twoThetaDeg, 2)}°` : '2d < λ'
              const tag = c.isLatticeExtinction
                ? 'est. reticolo'
                : c.status === 'extinct'
                  ? 'est. base'
                  : c.outOfFigure
                    ? 'fuori fig.'
                    : tt
              return (
                <option key={c.fKey} value={c.fKey}>
                  ({c.label}) · {tag}
                </option>
              )
            })}
          </select>
        </div>

        <div className="sf-phasor-quick" role="group" aria-label={s.phasors.quickLabel}>
          {quickChoices.map((c) => (
            <button
              key={c.fKey}
              type="button"
              className={
                'sf-quick-pill' +
                (c.status === 'extinct' ? ' is-extinct' : '') +
                (c.fKey === selectedFamilyKey ? ' is-active' : '')
              }
              aria-pressed={c.fKey === selectedFamilyKey}
              onClick={() => onSelectFamily(c.fKey)}
            >
              ({c.label})
            </button>
          ))}
        </div>

        <span className="sf-phasor-status">
          <RichText text={statusTag} />
        </span>
      </div>

      {model.outOfFigureNote && (
        <div className="sf-phasor-notice">
          <RichText text={s.phasors.outOfFigureNote} />
        </div>
      )}

      {/* Griglia principale: piano complesso a sinistra, vista laterale/casi a destra */}
      <div className="sf-phasor-grid">
        <div className="sf-phasor-plane-card">
          <div className="sf-subcard-head">
            <RichText text={s.phasors.complexPlaneTitle} />
          </div>
          <div className="sf-phasor-canvas-wrap">
            <PlotCanvas
              ariaLabel={s.phasors.aria}
              minHeight={155}
              draw={(ctx, size) => {
                drawComplexPhasors(ctx, size.w, size.h, model)
              }}
            />
          </div>
          <div className="sf-phasor-summary num">
            <span>
              <Tex tex={`S_{${formatHklDigits(model.hkl)}} = ${texNum(formatComplex(model.sf.re, model.sf.im))}`} />
            </span>
            <span className="sf-phasor-abs2">
              <Tex tex={`|S_{\\mathbf{G}}|^2 = ${texNum(formatNumber(model.sf.abs2, 2))}`} />
              {' · '}
              <RichText text={model.symbolicAbs2} />
            </span>
          </div>
        </div>

        <div className="sf-phasor-side-col">
          {model.bccPlanesMode !== null && (
            <div className="sf-bcc-card">
              <div className="sf-subcard-head">{s.phasors.bccSideTitle}</div>
              <div className="sf-bcc-canvas-wrap">
                <PlotCanvas
                  ariaLabel={s.phasors.bccSideTitle}
                  minHeight={150}
                  draw={(ctx, size) => {
                    drawBccSideView(ctx, size.w, size.h, model.bccPlanesMode!)
                  }}
                />
              </div>
              <div className="sf-bcc-captions">
                <span className={model.bccPlanesMode === '100' ? 'is-active' : ''}>
                  <RichText text={`${s.phasors.bcc100Title}: ${s.phasors.bcc100Note}`} />
                </span>
                <span className={model.bccPlanesMode === '200' ? 'is-active' : ''}>
                  <RichText text={`${s.phasors.bcc200Title}: ${s.phasors.bcc200Note}`} />
                </span>
              </div>
            </div>
          )}

          {/* Tabella dei casi simbolici della struttura */}
          <div className="sf-cases-card">
            <div className="sf-subcard-head">{model.caseSummary.title}</div>
            <div className="sf-cases-list">
              {model.caseSummary.rows.map((row) => (
                <div key={row.id} className={'sf-case-row' + (row.active ? ' is-active' : '')}>
                  <div className="sf-case-cond">
                    <RichText text={row.condition} />
                  </div>
                  <div className="sf-case-vals num">
                    <span>
                      <RichText text={row.sExpr} />
                    </span>
                    <span className="sf-case-abs2">
                      <RichText text={row.abs2Expr} />
                    </span>
                  </div>
                  {row.note && (
                    <div className="sf-case-note">
                      <RichText text={row.note} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Elenco compatto degli atomi nella cella convenzionale */}
          <div className="sf-sites-card">
            <div className="sf-subcard-head">{s.phasors.basisTableTitle}</div>
            <div className="sf-sites-scroll">
              <table className="sf-sites-table num">
                <thead>
                  <tr>
                    {s.phasors.basisHead.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {model.sites.map((site) => (
                    <tr key={site.index}>
                      <td>{site.index}</td>
                      <td>{site.species}</td>
                      <td>
                        {formatFracCoord(site.frac[0])} {formatFracCoord(site.frac[1])} {formatFracCoord(site.frac[2])}
                      </td>
                      <td>{formatNumber(site.dotOverPi, 2)}</td>
                      <td>{formatNumber(site.f, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function drawComplexPhasors(ctx: CanvasRenderingContext2D, w: number, h: number, model: PhasorModel): void {
  const pad = 26
  const R = Math.max(1, model.sumF)
  const availR = Math.max(24, Math.min((w - 2 * pad) / 2, (h - 2 * pad) / 2))
  const scale = (availR * 0.88) / R
  const cx = w / 2
  const cy = h / 2

  const toPx = (re: number, im: number): [number, number] => [cx + re * scale, cy - im * scale]

  // Cerchio di ampiezza massima Σ f_j
  ctx.save()
  ctx.strokeStyle = TOKENS.lineStrong
  ctx.lineWidth = 1
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.arc(cx, cy, R * scale, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  // Assi Re e Im
  ctx.save()
  ctx.strokeStyle = TOKENS.line
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(pad * 0.6, cy)
  ctx.lineTo(w - pad * 0.6, cy)
  ctx.moveTo(cx, pad * 0.6)
  ctx.lineTo(cx, h - pad * 0.6)
  ctx.stroke()
  ctx.restore()

  drawMathText(ctx, 'Re', w - pad * 0.6 - 2, cy - 6, { size: 11, color: TOKENS.muted, align: 'right' })
  drawMathText(ctx, 'Im', cx + 6, pad * 0.6 + 10, { size: 11, color: TOKENS.muted, align: 'left' })
  const sumLabelX = Math.min(w - 34, cx + R * scale * 0.72 + 4)
  const sumLabelY = Math.max(14, cy - R * scale * 0.72 - 4)
  drawMathText(ctx, 'Σ f_j', sumLabelX, sumLabelY, {
    size: 10,
    color: TOKENS.dim,
    align: 'left'
  })

  const fjColor = QUANTITIES.fj.color
  const sgColor = QUANTITIES.SG.color
  const occupied: RectBox[] = []

  // Disegna i singoli fasori testa-coda, separando leggermente in perpendicolare eventuali tratti collineari sovrapposti
  const drawnSegs: { x0: number; y0: number; x1: number; y1: number; ux: number; uy: number }[] = []

  model.sites.forEach((site, idx) => {
    const [rawX0, rawY0] = toPx(site.start[0], site.start[1])
    const [rawX1, rawY1] = toPx(site.end[0], site.end[1])
    const dx = rawX1 - rawX0
    const dy = rawY1 - rawY0
    const len = Math.hypot(dx, dy)
    if (len < 1) return

    const ux = dx / len
    const uy = dy / len
    // Normale unitaria al segmento
    const nx = -uy
    const ny = ux

    // Verifica se il segmento è collineare e sovrapposto ad uno precedente
    let overlapCount = 0
    for (const prev of drawnSegs) {
      const parallel = Math.abs(prev.ux * uy - prev.uy * ux) < 0.05
      if (!parallel) continue
      // Distanza perpendicolare fra le due rette
      const perpDist = Math.abs((rawX0 - prev.x0) * (-prev.uy) + (rawY0 - prev.y0) * prev.ux)
      if (perpDist < 4) overlapCount++
    }
    const shiftSign = overlapCount === 0 ? 0 : overlapCount % 2 === 1 ? 1 : -1
    const shiftMag = overlapCount === 0 ? 0 : Math.ceil(overlapCount / 2) * 4.5
    const ox = nx * shiftSign * shiftMag
    const oy = ny * shiftSign * shiftMag

    const x0 = rawX0 + ox
    const y0 = rawY0 + oy
    const x1 = rawX1 + ox
    const y1 = rawY1 + oy
    drawnSegs.push({ x0: rawX0, y0: rawY0, x1: rawX1, y1: rawY1, ux, uy })

    drawArrow(ctx, x0, y0, x1, y1, { color: fjColor, width: 1.9, head: 7.5 })

    // Etichetta compatta per il sito j senza collisioni
    const mx = (x0 + x1) / 2
    const my = (y0 + y1) / 2
    const tag = model.structure.species.length === 2 ? `${site.index}:${site.species}` : `${site.index}`
    const tw = measureMathText(ctx, tag, 9.5, false)
    const cands: [number, number][] = [
      [mx + nx * 10, my + ny * 10],
      [mx - nx * 10, my - ny * 10],
      [mx + nx * 18, my + ny * 18],
      [mx - nx * 18, my - ny * 18]
    ]
    for (const [lx, ly] of cands) {
      const box: RectBox = { x0: lx - tw / 2 - 2, y0: ly - 9, x1: lx + tw / 2 + 2, y1: ly + 3 }
      if (!occupied.some((o) => boxesOverlap(box, o, 2)) && box.x0 > 4 && box.x1 < w - 4 && box.y0 > 4 && box.y1 < h - 4) {
        drawMathText(ctx, tag, lx, ly, {
          size: 9.5,
          color: fjColor,
          align: 'center',
          italic: false,
          backdrop: withAlpha(TOKENS.bg, 0.72)
        })
        occupied.push(box)
        break
      }
    }
    if (idx === 0 && shiftMag > 0) {
      // Nessuna azione extra richiesta
    }
  })

  // Risultante S_G
  const sMag = Math.hypot(model.sf.re, model.sf.im)
  if (sMag < 1e-6) {
    ctx.save()
    ctx.strokeStyle = sgColor
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.arc(cx, cy, 6, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
    drawMathText(ctx, 'S_G = 0', cx + 10, cy + 16, {
      size: 11.5,
      color: sgColor,
      align: 'left',
      backdrop: withAlpha(TOKENS.bg, 0.85)
    })
  } else {
    const [sx0, sy0] = toPx(0, 0)
    const [sx1, sy1] = toPx(model.sf.re, model.sf.im)
    const dx = sx1 - sx0
    const dy = sy1 - sy0
    const len = Math.hypot(dx, dy)
    const nx = -dy / Math.max(1, len)
    const ny = dx / Math.max(1, len)
    // Sposta S_G leggermente fuori dall'asse se tutti i fasori giacciono sulla stessa retta
    const allCollinear = model.sites.every(
      (s) => Math.abs((s.end[0] - s.start[0]) * model.sf.im - (s.end[1] - s.start[1]) * model.sf.re) < 1e-5
    )
    const off = allCollinear ? 11 : 0
    if (off > 0) {
      ctx.save()
      ctx.strokeStyle = withAlpha(sgColor, 0.45)
      ctx.lineWidth = 1
      ctx.setLineDash([2, 2])
      ctx.beginPath()
      ctx.moveTo(sx0, sy0)
      ctx.lineTo(sx0 + nx * off, sy0 + ny * off)
      ctx.moveTo(sx1, sy1)
      ctx.lineTo(sx1 + nx * off, sy1 + ny * off)
      ctx.stroke()
      ctx.restore()
    }
    drawArrow(ctx, sx0 + nx * off, sy0 + ny * off, sx1 + nx * off, sy1 + ny * off, {
      color: sgColor,
      width: 2.8,
      head: 9
    })
    const lx = (sx0 + sx1) / 2 + nx * (off + 12)
    const ly = (sy0 + sy1) / 2 + ny * (off + 12)
    drawMathText(ctx, 'S_G', lx, ly, {
      size: 12,
      color: sgColor,
      align: 'center',
      backdrop: withAlpha(TOKENS.bg, 0.82)
    })
  }
}

/** Vista di lato dei piani (100) vs (200) del BCC (dispensa §14, figura `bcc_estinzione`). */
function drawBccSideView(ctx: CanvasRenderingContext2D, w: number, h: number, activeMode: '100' | '200'): void {
  const gap = 14
  const panelW = (w - gap - 16) / 2
  const panels: { mode: '100' | '200'; x0: number; title: string; subtitle: string }[] = [
    { mode: '100', x0: 8, title: '(a) piani (100)', subtitle: 'centrali a λ/2' },
    { mode: '200', x0: 8 + panelW + gap, title: '(b) piani (200)', subtitle: 'tutti in fase' }
  ]

  const topY = 22
  const botY = h - 22
  const spanY = Math.max(40, botY - topY)
  const sgColor = QUANTITIES.SG.color
  const planeColor = DERIVED_TONES.dSpacing.color
  const cornerFill = SPECIES.A.fill
  const cornerStroke = SPECIES.A.stroke
  const centerFill = QUANTITIES.fj.color

  for (const p of panels) {
    const isAct = p.mode === activeMode
    ctx.save()
    ctx.strokeStyle = isAct ? sgColor : TOKENS.line
    ctx.lineWidth = isAct ? 1.5 : 1
    ctx.fillStyle = isAct ? withAlpha(sgColor, 0.06) : withAlpha(TOKENS.panel, 0.5)
    ctx.beginPath()
    ctx.roundRect(p.x0, 4, panelW, h - 8, 6)
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    const pxL = p.x0 + 16
    const pxR = p.x0 + panelW - 16
    const cols = 3
    const rows = 3

    // Piani principali a y = topY, topY + spanY/2, botY
    for (let r = 0; r < rows; r++) {
      const py = topY + (r / (rows - 1)) * spanY
      ctx.save()
      ctx.strokeStyle = withAlpha(planeColor, 0.8)
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(pxL - 6, py)
      ctx.lineTo(pxR + 6, py)
      ctx.stroke()
      ctx.restore()
    }

    // Piani intermedi a metà strada (visibili solo in (200))
    if (p.mode === '200') {
      for (let r = 0; r < rows - 1; r++) {
        const py = topY + ((r + 0.5) / (rows - 1)) * spanY
        ctx.save()
        ctx.strokeStyle = withAlpha(QUANTITIES.fj.color, 0.85)
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(pxL - 6, py)
        ctx.lineTo(pxR + 6, py)
        ctx.stroke()
        ctx.restore()
      }
    }

    // Atomi dei vertici (sui piani interi)
    for (let r = 0; r < rows; r++) {
      const py = topY + (r / (rows - 1)) * spanY
      for (let c = 0; c < cols; c++) {
        const ax = pxL + (c / (cols - 1)) * (pxR - pxL)
        ctx.save()
        ctx.fillStyle = cornerFill
        ctx.strokeStyle = cornerStroke
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(ax, py, 4.2, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }
    }

    // Atomi al centro del cubo (½½½) a metà strada tra i piani
    for (let r = 0; r < rows - 1; r++) {
      const py = topY + ((r + 0.5) / (rows - 1)) * spanY
      for (let c = 0; c < cols - 1; c++) {
        const ax = pxL + ((c + 0.5) / (cols - 1)) * (pxR - pxL)
        ctx.save()
        ctx.fillStyle = centerFill
        ctx.strokeStyle = TOKENS.bg
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(ax, py, 4.2, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }
    }

    ctx.save()
    ctx.font = sansFont(10.5, isAct ? 600 : 400)
    ctx.fillStyle = isAct ? TOKENS.text : TOKENS.muted
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(p.title, p.x0 + panelW / 2, 16)
    ctx.font = sansFont(10)
    ctx.fillStyle = isAct ? sgColor : TOKENS.dim
    ctx.fillText(p.subtitle, p.x0 + panelW / 2, h - 8)
    ctx.restore()
  }
}

/**
 * Strumento «Tubo a raggi X» (dispensa r. 1453–1572, figura `spettro_x`): spettro schematico
 * con il continuo che parte da λ_min = hc/eV e le righe K_α1, K_α2, K_β dell'anodo
 * (100 : 50 : 20), assenti sotto la soglia della shell K. In ordinata √I come nella figura.
 * Marcatori: λ_min, λ di Moseley per Z (stima, tratteggiata), λ in uso nella vista dei piani.
 * Clic su una riga: la usa come λ (fra righe vicine vince la più intensa).
 * Al cambio di anodo lo spettro vecchio sfuma in quello nuovo.
 */
import { useMemo, useRef, type JSX } from 'react'
import type { AnodeId } from '../../physics/diffraction'
import { formatNumber } from '../../ui/format'
import { Smoothed, useReducedMotion } from '../../ui/motion'
import { QUANTITIES, TOKENS } from '../../ui/theme'
import { boxesOverlap, drawMathText, measureMathText, withAlpha, type RectBox } from '../../viz/canvas'
import { PlotCanvas } from '../../viz/PlotCanvas'
import { drawAxes, drawCurve, drawVLine, fillUnder, frameX, frameY, standardFrame, type PlotFrame } from '../../viz/plot'
import { NUMERICS } from './manifest'
import { moseley, tubeAxisMax, tubeSpectrum, tubeSqrtIntensityAt, type TubeSpectrum } from './model'
import { strings as s } from './strings'

const Y_MAX = tubeAxisMax() * 1.38

export interface TubeViewProps {
  readonly anode: AnodeId
  /** Tensione mostrata (interpolata). */
  readonly voltage: number
  /** Z mostrato (interpolato). */
  readonly z: number
  readonly lambda: number
  /** Passaggio sul cursore V: si accende solo il marcatore λ_min. */
  readonly voltageHover: boolean
  readonly highlightLambda: boolean
  readonly onPickLambda: (lambda: number) => void
}

export function TubeView(p: TubeViewProps): JSX.Element {
  const reduced = useReducedMotion()
  const spec = useMemo(() => tubeSpectrum(p.anode, p.voltage), [p.anode, p.voltage])
  const mos = useMemo(() => moseley(p.z), [p.z])
  const frameRef = useRef<PlotFrame | null>(null)
  // dissolvenza al cambio di anodo
  const fade = useRef({ anode: p.anode, prev: null as AnodeId | null, mix: new Smoothed(1, 0.14) })
  if (fade.current.anode !== p.anode) {
    fade.current.prev = fade.current.anode
    fade.current.anode = p.anode
    fade.current.mix.set(0, true)
    fade.current.mix.set(1)
  }
  const prevAnode = fade.current.prev
  const prevSpec = useMemo<TubeSpectrum | null>(() => (prevAnode ? tubeSpectrum(prevAnode, p.voltage) : null), [prevAnode, p.voltage])
  const lam = QUANTITIES.lambda.color

  return (
    <PlotCanvas
      ariaLabel={s.tube.aria}
      minHeight={150}
      draw={(ctx, size, dt) => {
        const again = fade.current.mix.step(dt, reduced)
        const mix = fade.current.mix.value
        const f = standardFrame(size.w, size.h, { xMin: 0, xMax: NUMERICS.tubeLambdaMax, yMin: 0, yMax: Y_MAX }, { l: 30, b: 36, t: 26, r: 16 })
        frameRef.current = f
        drawAxes(ctx, f, { xLabel: s.tube.xLabel, yLabel: s.tube.yLabel, yNumbers: false, xTicks: 6, xLabelColor: lam })

        const occupied: RectBox[] = []
        const placeLabel = (
          text: string,
          x: number,
          y: number,
          align: 'left' | 'center' | 'right',
          color: string,
          opts: { size?: number; italic?: boolean; bumpDir?: 'up' | 'down'; minY?: number; maxY?: number } = {}
        ): RectBox => {
          const sz = opts.size ?? 11
          const italic = opts.italic ?? true
          const bumpDir = opts.bumpDir ?? 'down'
          const minY = opts.minY ?? f.y0 + 2
          const maxY = opts.maxY ?? f.y1 - 12
          const w = measureMathText(ctx, text, sz, italic)
          const clampX = (raw: number): number => Math.max(f.x0 + 2, Math.min(Math.max(f.x0 + 2, f.x1 - w - 2), raw))
          const rawX0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2
          const baseX0 = clampX(rawX0)
          const clampedBaseY = Math.max(minY + sz, Math.min(maxY - 3, y))
          let box: RectBox = { x0: baseX0, y0: clampedBaseY - sz, x1: baseX0 + w, y1: clampedBaseY + 3 }
          const dy = bumpDir === 'up' ? -(sz + 3) : sz + 3
          for (let k = 0; k < 5 && occupied.some((o) => boxesOverlap(o, box, 3)); k++) {
            const ny0 = box.y0 + dy
            const ny1 = box.y1 + dy
            if (ny0 < minY || ny1 > maxY) break
            box = { ...box, y0: ny0, y1: ny1 }
          }
          if (occupied.some((o) => boxesOverlap(o, box, 3))) {
            const altXs = [clampX(x + 6), clampX(x - 6 - w)]
            for (const ax0 of altXs) {
              const cand: RectBox = { x0: ax0, y0: clampedBaseY - sz, x1: ax0 + w, y1: clampedBaseY + 3 }
              if (!occupied.some((o) => boxesOverlap(o, cand, 3))) {
                box = cand
                break
              }
            }
          }
          drawMathText(ctx, text, box.x0, box.y1 - 3, { size: sz, color, align: 'left', italic, backdrop: withAlpha(TOKENS.bg, 0.8) })
          occupied.push(box)
          return box
        }

        // posizioni delle righe (punteggiate): restano ferme quando cambia V
        for (const ln of spec.lines) drawVLine(ctx, f, ln.lambda, { color: TOKENS.dim, dash: [1, 3] })
        if (prevSpec && mix < 1) drawCurve(ctx, f, prevSpec.x, prevSpec.y, { color: TOKENS.textSoft, width: 1.6, alpha: 1 - mix })
        fillUnder(ctx, f, spec.x, spec.y, TOKENS.textSoft, 0.08 * mix)
        drawCurve(ctx, f, spec.x, spec.y, { color: TOKENS.textSoft, width: 1.8, alpha: mix })

        // λ_min (acceso dal passaggio su V o su λ)
        const hlMin = p.voltageHover || p.highlightLambda
        drawVLine(ctx, f, spec.lambdaMin, { color: lam, width: hlMin ? 2.4 : 1.4 })
        const xm = frameX(f, spec.lambdaMin)
        const minText = `${s.tube.lambdaMin} = ${formatNumber(spec.lambdaMin, 3)} Å`
        const minW = measureMathText(ctx, minText, 11.5, true)
        const minRight = xm + 5 + minW > f.x1 - 2
        placeLabel(minText, minRight ? xm - 5 : xm + 5, f.y0 + 12, minRight ? 'right' : 'left', lam, { size: 11.5, bumpDir: 'down' })

        // etichette delle righe sopra la punta vera (continuo + righe)
        if (spec.linesPresent) {
          const ordered = [...spec.lines].sort((a, b) => a.lambda - b.lambda)
          const groups: { names: string[]; lambda: number; minLambda: number; maxLambda: number; tip: number }[] = []
          for (const ln of ordered) {
            const tip = tubeSqrtIntensityAt(p.anode, p.voltage, ln.lambda)
            const last = groups[groups.length - 1]
            if (last && Math.abs(frameX(f, ln.lambda) - frameX(f, last.lambda)) < 6) {
              last.names.push(ln.id)
              last.maxLambda = Math.max(last.maxLambda, ln.lambda)
              last.tip = Math.max(last.tip, tip)
            } else {
              groups.push({ names: [ln.id], lambda: ln.lambda, minLambda: ln.lambda, maxLambda: ln.lambda, tip })
            }
          }
          for (const g of groups) {
            for (let i = 0; i < spec.x.length; i++) {
              const lx = spec.x[i]
              if (lx >= g.minLambda - 0.015 && lx <= g.maxLambda + 0.015 && spec.y[i] > g.tip) g.tip = spec.y[i]
            }
            const name = g.names.length > 1 && g.names.every((n) => n.startsWith('Ka')) ? s.tube.kalphaPair : s.tube.lineNames[g.names[0]]
            const x = frameX(f, g.lambda)
            const pyTip = frameY(f, g.tip)
            const y = Math.max(f.y0 + 13, pyTip - 10)
            placeLabel(name, x, y, 'center', TOKENS.text, { size: 11, italic: false, bumpDir: 'up', maxY: pyTip - 6 })
          }
        } else {
          placeLabel(s.tube.noLines(formatNumber(p.voltage, 1), formatNumber(spec.thresholdKeV, 2)), f.x0 + 8, f.y0 + 44, 'left', TOKENS.muted, {
            size: 11,
            italic: false,
            bumpDir: 'down',
            maxY: f.y1 - 36
          })
        }

        // Moseley per Z (stima per un anodo qualsiasi)
        drawVLine(ctx, f, mos.lambda, { color: TOKENS.muted, dash: [5, 4] })
        const xMo = frameX(f, mos.lambda)
        if (xMo >= f.x0 - 1 && xMo < f.x1 - 4) {
          const t = `${s.tube.moseley} Z = ${Math.round(p.z)}`
          const mw = measureMathText(ctx, t, 10.5, false)
          const right = xMo + 5 + mw > f.x1 - 2
          placeLabel(t, right ? xMo - 5 : xMo + 5, f.y1 - 22, right ? 'right' : 'left', TOKENS.muted, {
            size: 10.5,
            italic: false,
            bumpDir: 'up',
            maxY: f.y1 - 12
          })
        }

        // λ in uso nella vista dei piani (il passaggio su V non accende questo marcatore)
        const xl = frameX(f, p.lambda)
        const halfW = p.highlightLambda ? 6.5 : 5
        const triH = p.highlightLambda ? 10 : 8
        ctx.save()
        ctx.fillStyle = lam
        ctx.beginPath()
        ctx.moveTo(xl, f.y1 - 1)
        ctx.lineTo(xl - halfW, f.y1 - 1 - triH)
        ctx.lineTo(xl + halfW, f.y1 - 1 - triH)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
        return again
      }}
      onPointerDown={(x) => {
        const f = frameRef.current
        if (!f || x < f.x0 || x > f.x1) return
        // fra righe sovrapposte entro il raggio di clic vince la più intensa (K_α1 su K_α2)
        const near = spec.lines.filter((ln) => Math.abs(frameX(f, ln.lambda) - x) < 10)
        if (near.length === 0) return
        const closest = near.reduce((a, b) => (Math.abs(frameX(f, b.lambda) - x) < Math.abs(frameX(f, a.lambda) - x) ? b : a))
        const cx = frameX(f, closest.lambda)
        const cluster = near.filter((ln) => Math.abs(frameX(f, ln.lambda) - cx) < 6)
        const best = cluster.reduce((a, b) => (b.relativeIntensity > a.relativeIntensity ? b : a))
        p.onPickLambda(best.lambda)
      }}
    />
  )
}

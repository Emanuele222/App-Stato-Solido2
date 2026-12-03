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
import { drawMathText, measureMathText, withAlpha, type RectBox } from '../../viz/canvas'
import { PlotCanvas } from '../../viz/PlotCanvas'
import { drawAxes, drawCurve, drawVLine, fillUnder, frameX, frameY, standardFrame, type PlotFrame } from '../../viz/plot'
import { NUMERICS } from './manifest'
import { moseley, tubeAxisMax, tubeSpectrum, tubeSqrtIntensityAt, type TubeSpectrum } from './model'
import { strings as s } from './strings'

const Y_MAX = tubeAxisMax() * 1.12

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

const overlaps = (a: RectBox, b: RectBox): boolean => !(a.x1 + 3 <= b.x0 || b.x1 + 3 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0)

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
        const label = (text: string, x: number, y: number, align: 'left' | 'center' | 'right', color: string, size = 11, italic = true): RectBox => {
          const w = measureMathText(ctx, text, size, italic)
          const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2
          let box: RectBox = { x0, y0: y - size, x1: x0 + w, y1: y + 3 }
          for (let k = 0; k < 4 && occupied.some((o) => overlaps(o, box)); k++) box = { ...box, y0: box.y0 + size + 3, y1: box.y1 + size + 3 }
          drawMathText(ctx, text, box.x0, box.y1 - 3, { size, color, align: 'left', italic, backdrop: withAlpha(TOKENS.bg, 0.8) })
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
        label(minText, xm + 5 + minW > f.x1 ? xm - 5 : xm + 5, f.y0 + 12, xm + 5 + minW > f.x1 ? 'right' : 'left', lam, 11.5)
        // etichette delle righe sopra la punta vera (continuo + righe)
        if (spec.linesPresent) {
          const ordered = [...spec.lines].sort((a, b) => a.lambda - b.lambda)
          const groups: { names: string[]; lambda: number; tip: number }[] = []
          for (const ln of ordered) {
            const tip = tubeSqrtIntensityAt(p.anode, p.voltage, ln.lambda)
            const last = groups[groups.length - 1]
            if (last && Math.abs(frameX(f, ln.lambda) - frameX(f, last.lambda)) < 6) {
              last.names.push(ln.id)
              last.tip = Math.max(last.tip, tip)
            } else groups.push({ names: [ln.id], lambda: ln.lambda, tip })
          }
          for (const g of groups) {
            const name = g.names.length > 1 && g.names.every((n) => n.startsWith('Ka')) ? s.tube.kalphaPair : s.tube.lineNames[g.names[0]]
            const x = frameX(f, g.lambda)
            const y = Math.max(f.y0 + 26, frameY(f, g.tip) - 5)
            label(name, x, y, 'center', TOKENS.text, 11, false)
          }
        } else {
          label(s.tube.noLines(formatNumber(p.voltage, 1), formatNumber(spec.thresholdKeV, 2)), f.x0 + 8, f.y0 + 44, 'left', TOKENS.muted, 11, false)
        }
        // Moseley per Z (stima per un anodo qualsiasi)
        drawVLine(ctx, f, mos.lambda, { color: TOKENS.muted, dash: [5, 4] })
        const xMo = frameX(f, mos.lambda)
        if (xMo < f.x1 - 4) {
          const t = `${s.tube.moseley} Z = ${Math.round(p.z)}`
          const right = xMo > f.x1 - 110
          label(t, right ? xMo - 5 : xMo + 5, f.y1 - 22, right ? 'right' : 'left', TOKENS.muted, 10.5, false)
        }
        // λ in uso nella vista dei piani
        const xl = frameX(f, p.lambda)
        ctx.save()
        ctx.fillStyle = lam
        ctx.beginPath()
        ctx.moveTo(xl, f.y1 - 1)
        ctx.lineTo(xl - 5, f.y1 - 9)
        ctx.lineTo(xl + 5, f.y1 - 9)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
        return again
      }}
      onPointerDown={(x) => {
        const f = frameRef.current
        if (!f) return
        // fra le righe entro 10 px vince la più intensa (K_α1 su K_α2)
        const near = spec.lines.filter((ln) => Math.abs(frameX(f, ln.lambda) - x) < 10)
        if (near.length === 0) return
        const best = near.reduce((a, b) => (b.relativeIntensity > a.relativeIntensity ? b : a))
        p.onPickLambda(best.lambda)
      }}
    />
  )
}

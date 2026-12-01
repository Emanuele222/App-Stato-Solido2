/**
 * Vista 1 — lastra vista dall'alto: corrente lungo x, B uscente (⊙), portatori deviati
 * verso un bordo finché il campo di Hall non bilancia la forza di Lorentz.
 * Il transitorio e la deviazione sono in tempi e angoli di scena, ingranditi.
 */
import { memo, useEffect, useRef, type JSX } from 'react'
import { useReducedMotion } from '../../ui/motion'
import { quantityColor, TOKENS, type QuantityId } from '../../ui/theme'
import { drawMathText, sansFont, useCanvasDraw, withAlpha } from '../../viz/canvas'
import { drawArrow } from '../transport-common/plot'
import { HALL_PARAMS, SCENE, type HallParams } from './manifest'
import { strings as s } from './strings'

export interface SlabViewProps {
  readonly params: HallParams
  readonly positive: boolean
  readonly resetSeq: number
  readonly highlight: QuantityId | null
}

interface Carrier {
  x: number
  y: number
}

const DIM = 0.28

export const SlabView = memo(function SlabView(props: SlabViewProps): JSX.Element {
  const reduced = useReducedMotion()
  const state = useRef({ t: 0, carriers: [] as Carrier[], seed: 7 })

  useEffect(() => {
    const st = state.current
    st.t = reduced ? 1e3 : 0
    st.carriers = []
    for (let i = 0; i < SCENE.carriers; i++) st.carriers.push({ x: rand(st), y: 0.08 + 0.84 * rand(st) })
  }, [props.resetSeq, reduced])

  const canvasRef = useCanvasDraw((ctx, size, dt) => {
    const st = state.current
    const iFrac = props.params.currentA / HALL_PARAMS[0].max
    const bFrac = props.params.fieldT / HALL_PARAMS[1].max
    const moving = !reduced && iFrac > 0
    if (moving) step(st, dt, iFrac, bFrac, props.positive)
    else if (reduced) st.t = 1e3
    draw(ctx, size.w, size.h, props, st, iFrac, bFrac)
    return moving
  })

  return (
    <div className="tr-view tr-hall-slab">
      <div className="tr-row">
        <div className="tr-cell">
          <canvas ref={canvasRef} role="img" aria-label={s.slabScene.aria} />
        </div>
      </div>
    </div>
  )
})

function rand(st: { seed: number }): number {
  let t = (st.seed = (st.seed + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Frazione del campo di Hall già formata, 1 − e^{−t/t_b}. */
function buildup(t: number): number {
  return 1 - Math.exp(-t / SCENE.buildupVis)
}

function step(st: { t: number; carriers: Carrier[]; seed: number }, dt: number, iFrac: number, bFrac: number, positive: boolean): void {
  const h = Math.min(dt, 1 / 20)
  st.t += h
  const vx = (0.05 + 0.22 * iFrac) * (positive ? 1 : -1)
  // la velocità trasversa è proporzionale alla forza netta: magnetica meno elettrica
  const vy = -SCENE.initialSlope * Math.abs(vx) * (bFrac / 0.33) * (1 - buildup(st.t))
  for (const c of st.carriers) {
    c.x += vx * h
    c.y += vy * h
    if (c.x < 0) c.x += 1
    if (c.x > 1) c.x -= 1
    if (c.y < 0.03) {
      // il portatore si ferma sul bordo: rientra dal contatto con un y a caso
      c.y = 0.08 + 0.84 * rand(st)
      c.x = positive ? 0 : 1
    }
  }
}

function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: SlabViewProps,
  st: { t: number; carriers: Carrier[] },
  iFrac: number,
  bFrac: number
): void {
  const hl = p.highlight
  const a = (ids: readonly QuantityId[]): number => (!hl || ids.includes(hl) ? 1 : DIM)
  const padX = 64
  const sw = Math.max(80, w - 2 * padX)
  const sh = Math.max(60, Math.min(h - 96, sw * 0.42))
  const ox = (w - sw) / 2
  const oy = 44 + (h - 96 - sh) / 2
  const X = (x: number): number => ox + x * sw
  const Y = (y: number): number => oy + (1 - y) * sh
  const hFrac = iFrac > 0 && bFrac > 0 ? buildup(st.t) : 0
  const bColor = quantityColor('B')
  const fieldColor = quantityColor('Efield')
  const iColor = quantityColor('sigma')

  // lastra e contatti
  ctx.save()
  ctx.fillStyle = TOKENS.raised
  ctx.fillRect(ox, oy, sw, sh)
  ctx.strokeStyle = TOKENS.lineStrong
  ctx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, Math.round(sw), Math.round(sh))
  ctx.fillStyle = TOKENS.lineStrong
  ctx.fillRect(ox - 10, oy, 10, sh)
  ctx.fillRect(ox + sw, oy, 10, sh)
  ctx.restore()

  // B uscente: ⊙ con opacità proporzionale a B
  if (bFrac > 0) {
    ctx.save()
    ctx.globalAlpha = (0.25 + 0.6 * bFrac) * a(['B'])
    ctx.strokeStyle = bColor
    ctx.fillStyle = bColor
    ctx.lineWidth = 1
    for (let gx = 0.08; gx < 1; gx += 0.12) {
      for (let gy = 0.15; gy < 1; gy += 0.23) {
        ctx.beginPath()
        ctx.arc(X(gx), Y(gy), 5, 0, 2 * Math.PI)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(X(gx), Y(gy), 1.4, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  // cariche accumulate sui bordi: in basso i portatori, in alto la carica opposta
  const nCharges = Math.round(14 * hFrac * Math.min(1, iFrac * 3) * Math.min(1, bFrac * 3))
  const carrierSign = p.positive ? '+' : '−'
  const otherSign = p.positive ? '−' : '+'
  ctx.save()
  ctx.font = sansFont(13, 600)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < nCharges; i++) {
    const x = X((i + 0.5) / 14)
    ctx.fillStyle = TOKENS.text
    ctx.fillText(carrierSign, x, oy + sh + 11)
    ctx.fillStyle = TOKENS.textSoft
    ctx.fillText(otherSign, x, oy - 11)
  }
  ctx.restore()

  // campo di Hall: dal bordo positivo a quello negativo
  if (hFrac > 0.02) {
    const down = !p.positive // elettroni in basso: + sopra, campo verso il basso
    ctx.save()
    ctx.globalAlpha = Math.min(1, hFrac * 1.2) * a(['Efield'])
    for (const gx of [0.2, 0.5, 0.8]) {
      const len = sh * 0.28 * hFrac
      const yc = Y(0.5)
      drawArrow(ctx, X(gx) + 14, yc - (down ? len : -len) / 2, X(gx) + 14, yc + (down ? len : -len) / 2, fieldColor, 2, 7)
    }
    drawMathText(ctx, 'E_y', X(0.8) + 24, Y(0.5) + 4, { size: 14, color: fieldColor })
    ctx.restore()
  }

  // portatori
  ctx.save()
  for (const c of st.carriers) {
    ctx.beginPath()
    ctx.arc(X(c.x), Y(c.y), 3.2, 0, 2 * Math.PI)
    if (p.positive) {
      ctx.strokeStyle = TOKENS.text
      ctx.lineWidth = 1.3
      ctx.stroke()
    } else {
      ctx.fillStyle = TOKENS.text
      ctx.globalAlpha = 0.85
      ctx.fill()
      ctx.globalAlpha = 1
    }
  }
  ctx.restore()

  // forze su un portatore campione al centro
  if (iFrac > 0 && bFrac > 0) {
    const cx = X(0.36)
    const cy = Y(0.55)
    const fB = 34 * Math.min(1, bFrac * 2.2)
    ctx.save()
    ctx.fillStyle = TOKENS.text
    ctx.beginPath()
    ctx.arc(cx, cy, 4.5, 0, 2 * Math.PI)
    ctx.fill()
    ctx.globalAlpha = a(['B'])
    drawArrow(ctx, cx, cy + 6, cx, cy + 6 + fB, bColor, 2.2, 8)
    drawMathText(ctx, 'qv×B', cx - 8, cy + 6 + fB, { size: 12.5, color: bColor, align: 'right', backdrop: TOKENS.raised })
    ctx.globalAlpha = a(['Efield'])
    if (hFrac > 0.05) {
      drawArrow(ctx, cx, cy - 6, cx, cy - 6 - fB * hFrac, fieldColor, 2.2, 8)
      drawMathText(ctx, 'qE_y', cx - 8, cy - 6 - fB * hFrac + 8, { size: 12.5, color: fieldColor, align: 'right', backdrop: TOKENS.raised })
    }
    ctx.restore()
  }

  // corrente
  ctx.save()
  ctx.globalAlpha = a(['sigma'])
  if (iFrac > 0) {
    drawArrow(ctx, X(0.38), oy - 30, X(0.62), oy - 30, iColor, 2.2, 9)
    drawMathText(ctx, 'I', X(0.65), oy - 26, { size: 15, color: iColor })
  }
  ctx.restore()

  // didascalie
  ctx.save()
  ctx.font = sansFont(11)
  ctx.fillStyle = TOKENS.muted
  ctx.textAlign = 'left'
  ctx.fillText(p.positive ? s.slabScene.holes : s.slabScene.electrons, ox, h - 8)
  ctx.textAlign = 'right'
  const status = bFrac === 0 ? s.slabScene.noB : hFrac > 0.97 ? s.slabScene.steady : s.slabScene.building
  ctx.fillStyle = hFrac > 0.97 || bFrac === 0 ? TOKENS.muted : fieldColor
  ctx.fillText(status, ox + sw, h - 8)
  if (bFrac > 0) {
    ctx.fillStyle = withAlpha(bColor, a(['B']))
    ctx.textAlign = 'left'
    ctx.fillText(s.slabScene.bOut, ox, oy - 26)
  }
  ctx.restore()
}

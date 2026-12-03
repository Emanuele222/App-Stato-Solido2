/**
 * Vista 2D comune dei capitoli «Cristallografia» e «Reticolo reciproco» (incarico 18):
 * reticoli diretti e reciproci, celle, zone di Brillouin, piani, costruzione di Ewald.
 * Canvas 2D con `useCanvasDraw`; nessuno stato condiviso fra istanze (due viste
 * affiancate, diretto | reciproco, sono indipendenti).
 *
 * API per gli autori delle sezioni (tutte le coordinate in unità fisiche, Å o Å⁻¹,
 * asse y verso l'alto; la scala è la stessa sui due assi):
 * - `window`: finestra fissa {xMin, xMax, yMin, yMax}; se manca, la vista si adatta al
 *   contenuto (`fitTo` oppure poligoni, vettori, cerchi e maniglie) con margine `fitPadding`.
 *   I cambi di finestra sono interpolati; durante un trascinamento la finestra resta ferma.
 * - Livelli, dal basso: `colorMap` (funzione campionata, per n(r), e^{iG·r}, indici di zona)
 *   → `polygons` (celle, WS, zone, vuoti e sovrapposizioni, anche tratteggiati o a righe)
 *   → `lineFamilies` (rette r·n̂ = offset + m·spacing, ritagliate alla vista)
 *   → `circles` (Ewald, gusci) → `points` (specie neutre da SPECIES o colore) → `vectors`
 *   (freccia con etichetta, grassetto per i vettori) → `labels` → `handles`.
 * - `handles`: maniglie trascinabili (estremi di a₁ e a₂, vettore k, vertice di una cella)
 *   con aggancio opzionale (`snap`: angoli rispetto a un vettore di riferimento, lunghezza
 *   uguale, punti del reticolo) → `onHandleDrag(id, p, snapKind)`; ogni maniglia è anche
 *   un elemento focalizzabile: frecce = sposta di `step` (Maiusc × 5).
 * - `onHover(hit)` e `onPick(hit)` per punti, poligoni, vettori e maniglie con `id`.
 * - `highlight`: la grandezza accesa dalla formula viva; gli oggetti con `quantity` uguale si
 *   ispessiscono, gli altri oggetti con una `quantity` si attenuano.
 * Le transizioni dei parametri si fanno nella sezione (useTweened sui parametri, poi la
 * geometria ricalcolata); la vista interpola da sé solo la finestra e l'evidenziazione.
 */
import { useCallback, useEffect, useReducer, useRef, type CSSProperties, type JSX, type KeyboardEvent } from 'react'
import { Smoothed, useReducedMotion } from '../ui/motion'
import { SPECIES, TOKENS, type QuantityId, type SpeciesId } from '../ui/theme'
import { useCanvasDraw, withAlpha, type CanvasSize } from './canvas'
import { drawLabel, measureLabel } from './mathLabel'
import { drawArrow } from './plot'
import './crystal.css'

export type Vec2 = readonly [number, number]

export interface ViewWindow {
  readonly xMin: number
  readonly xMax: number
  readonly yMin: number
  readonly yMax: number
}

export interface LatticePoint2D {
  readonly id?: string
  readonly p: Vec2
  /** Specie atomica (toni neutri di SPECIES); in alternativa `color`. */
  readonly species?: SpeciesId
  readonly color?: string
  /** Raggio in pixel (default 3,5) oppure, se dato, `radiusUnits` in unità fisiche. */
  readonly radius?: number
  readonly radiusUnits?: number
  readonly hollow?: boolean
  readonly highlighted?: boolean
  readonly opacity?: number
  readonly quantity?: QuantityId
}

export interface Vector2D {
  readonly id: string
  /** Coda (default origine). */
  readonly from?: Vec2
  readonly to: Vec2
  readonly color: string
  /** Etichetta: `a_1`, `b_2`, `G_{hkl}`, `k'`. */
  readonly label?: string
  /** Grassetto tondo (vettore), default true. */
  readonly labelBold?: boolean
  readonly quantity?: QuantityId
  readonly width?: number
  readonly dashed?: boolean
  readonly opacity?: number
}

export interface Polygon2D {
  readonly id: string
  readonly vertices: readonly Vec2[]
  readonly fill?: string
  readonly fillAlpha?: number
  readonly stroke?: string
  readonly strokeWidth?: number
  readonly dashed?: boolean
  /** Righe oblique all'interno (per distinguere sovrapposizioni da vuoti senza un colore nuovo). */
  readonly hatch?: boolean
  readonly quantity?: QuantityId
  readonly opacity?: number
  /** false: non risponde a hover e clic (zone colorate di sfondo). Default true. */
  readonly pickable?: boolean
}

export interface LineFamily2D {
  readonly id: string
  /** Normale alle rette (anche non unitaria: conta solo la direzione), es. G_hk. */
  readonly normal: Vec2
  /** Distanza fra rette consecutive (es. d_hk = 2π/|G|). */
  readonly spacing: number
  /** Distanza dall'origine della retta m = 0 lungo n̂ (default 0). */
  readonly offset?: number
  readonly color: string
  readonly width?: number
  readonly dashed?: boolean
  readonly alpha?: number
  readonly quantity?: QuantityId
  /** Numero massimo di rette (default 160). */
  readonly maxLines?: number
}

export interface Circle2D {
  readonly id: string
  readonly center: Vec2
  readonly radius: number
  readonly stroke?: string
  readonly width?: number
  readonly fill?: string
  readonly fillAlpha?: number
  readonly dashed?: boolean
  readonly quantity?: QuantityId
}

export interface Label2D {
  readonly id: string
  readonly at: Vec2
  readonly text: string
  readonly color: string
  readonly size?: number
  readonly align?: 'left' | 'center' | 'right'
  /** Spostamento in pixel (dx a destra, dy verso il basso). */
  readonly dx?: number
  readonly dy?: number
  readonly bold?: boolean
  readonly italic?: boolean
  /** Fondo opaco dietro il testo (default true). */
  readonly backdrop?: boolean
  readonly quantity?: QuantityId
}

/** Colore RGBA (0–255, alfa 0–1) di un valore campionato; null = trasparente. */
export type Colorizer = (v: number) => readonly [number, number, number, number] | null

export interface ColorMap2D {
  /** Funzione campionata in unità fisiche. Passarla stabile (useMemo/useCallback): è la chiave della cache. */
  readonly sample: (x: number, y: number) => number
  readonly colorize: Colorizer
  /** Lato della cella di campionamento in pixel (default 3). */
  readonly cellPx?: number
  /** Interpolazione fra celle (default true; false per zone a gradini). */
  readonly smooth?: boolean
}

export interface HandleSnap {
  /** Coda del vettore che la maniglia rappresenta (default origine). */
  readonly origin?: Vec2
  /** Vettore di riferimento per angoli e lunghezze (es. a₁ quando si trascina a₂). */
  readonly reference?: Vec2
  /** Angoli (gradi) fra il vettore e il riferimento a cui agganciarsi, es. [90, 120]. */
  readonly angles?: readonly number[]
  /** Aggancia |v| = |riferimento|. */
  readonly equalLength?: boolean
  /** Punti a cui agganciarsi (es. punti del reticolo). */
  readonly points?: readonly Vec2[]
  /** Tolleranza in pixel (default 9). */
  readonly tolerancePx?: number
}

export type SnapKind = 'point' | 'angle' | 'length' | 'angle+length' | null

export interface Handle2D {
  readonly id: string
  readonly p: Vec2
  readonly color: string
  /** Nome accessibile, es. «Estremo di a₁». */
  readonly ariaLabel: string
  readonly snap?: HandleSnap
  /** Passo della tastiera in unità fisiche (default 1/60 della finestra). */
  readonly step?: number
  readonly quantity?: QuantityId
}

export type Hit2DKind = 'point' | 'polygon' | 'vector' | 'handle'

export interface Hit2D {
  readonly kind: Hit2DKind
  readonly id: string
  /** Posizione fisica del cursore. */
  readonly at: Vec2
}

export interface LatticeView2DProps {
  readonly ariaLabel: string
  readonly window?: ViewWindow
  /** Punti da includere nell'adattamento automatico (al posto del contenuto). */
  readonly fitTo?: readonly Vec2[]
  /** Margine relativo dell'adattamento automatico (default 0,12). */
  readonly fitPadding?: number
  readonly colorMap?: ColorMap2D | null
  readonly polygons?: readonly Polygon2D[]
  readonly lineFamilies?: readonly LineFamily2D[]
  readonly circles?: readonly Circle2D[]
  readonly points?: readonly LatticePoint2D[]
  readonly vectors?: readonly Vector2D[]
  readonly labels?: readonly Label2D[]
  readonly handles?: readonly Handle2D[]
  readonly onHandleDrag?: (id: string, p: Vec2, snap: SnapKind) => void
  readonly onHandleDragEnd?: (id: string) => void
  readonly onHover?: (hit: Hit2D | null) => void
  readonly onPick?: (hit: Hit2D | null, at: Vec2) => void
  readonly highlight?: QuantityId | null
  /** Assi x e y tenui passanti per l'origine. */
  readonly axes?: boolean
  /** Altezza minima in pixel CSS (default 240). */
  readonly minHeight?: number
  readonly className?: string
}

interface ViewTransform {
  readonly cx: number
  readonly cy: number
  readonly scale: number
  readonly w: number
  readonly h: number
}

function toPx(t: ViewTransform, p: Vec2): [number, number] {
  return [t.w / 2 + (p[0] - t.cx) * t.scale, t.h / 2 - (p[1] - t.cy) * t.scale]
}

function toPhys(t: ViewTransform, x: number, y: number): Vec2 {
  return [t.cx + (x - t.w / 2) / t.scale, t.cy - (y - t.h / 2) / t.scale]
}

function visibleWindow(t: ViewTransform): ViewWindow {
  const hw = t.w / 2 / t.scale
  const hh = t.h / 2 / t.scale
  return { xMin: t.cx - hw, xMax: t.cx + hw, yMin: t.cy - hh, yMax: t.cy + hh }
}

/** Aggancio di una maniglia (esportato per i test e per le sezioni che vogliono lo stesso criterio). */
export function snapHandlePoint(p: Vec2, snap: HandleSnap | undefined, pxPerUnit: number): { p: Vec2; kind: SnapKind } {
  if (!snap) return { p, kind: null }
  const tol = (snap.tolerancePx ?? 9) / Math.max(1e-9, pxPerUnit)
  if (snap.points) {
    let best: Vec2 | null = null
    let bd = tol
    for (const q of snap.points) {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1])
      if (d < bd) {
        bd = d
        best = q
      }
    }
    if (best) return { p: best, kind: 'point' }
  }
  const o = snap.origin ?? [0, 0]
  let vx = p[0] - o[0]
  let vy = p[1] - o[1]
  let len = Math.hypot(vx, vy)
  const r = snap.reference
  if (!r || len < 1e-9) return { p, kind: null }
  const rl = Math.hypot(r[0], r[1])
  if (rl < 1e-9) return { p, kind: null }
  let kind: SnapKind = null
  if (snap.equalLength && Math.abs(len - rl) < tol) {
    vx *= rl / len
    vy *= rl / len
    len = rl
    kind = 'length'
  }
  if (snap.angles && snap.angles.length > 0) {
    const theta = Math.atan2(r[0] * vy - r[1] * vx, r[0] * vx + r[1] * vy)
    let bestAng: number | null = null
    let bestErr = Infinity
    for (const deg of snap.angles) {
      for (const sgn of [1, -1]) {
        const a = (sgn * deg * Math.PI) / 180
        let err = theta - a
        err = Math.atan2(Math.sin(err), Math.cos(err))
        if (Math.abs(err) * len < tol && Math.abs(err) < bestErr) {
          bestErr = Math.abs(err)
          bestAng = a
        }
      }
    }
    if (bestAng !== null) {
      const base = Math.atan2(r[1], r[0]) + bestAng
      vx = Math.cos(base) * len
      vy = Math.sin(base) * len
      kind = kind === 'length' ? 'angle+length' : 'angle'
    }
  }
  return { p: [o[0] + vx, o[1] + vy], kind }
}

function boundsOf(points: Iterable<Vec2>): ViewWindow | null {
  let xMin = Infinity
  let xMax = -Infinity
  let yMin = Infinity
  let yMax = -Infinity
  for (const p of points) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue
    xMin = Math.min(xMin, p[0])
    xMax = Math.max(xMax, p[0])
    yMin = Math.min(yMin, p[1])
    yMax = Math.max(yMax, p[1])
  }
  if (!Number.isFinite(xMin)) return null
  return { xMin, xMax, yMin, yMax }
}

function contentPoints(props: LatticeView2DProps): Vec2[] {
  if (props.fitTo && props.fitTo.length > 0) return [...props.fitTo]
  const out: Vec2[] = []
  for (const pg of props.polygons ?? []) out.push(...pg.vertices)
  for (const v of props.vectors ?? []) out.push(v.from ?? [0, 0], v.to)
  for (const c of props.circles ?? []) out.push([c.center[0] - c.radius, c.center[1] - c.radius], [c.center[0] + c.radius, c.center[1] + c.radius])
  for (const h of props.handles ?? []) out.push(h.p)
  if (out.length === 0) for (const p of props.points ?? []) out.push(p.p)
  return out
}

interface ColorMapCache {
  key: string
  sample: ColorMap2D['sample'] | null
  colorize: Colorizer | null
  canvas: HTMLCanvasElement | null
}

const HANDLE_R = 6
const HIT_HANDLE = 14

export function LatticeView2D(props: LatticeView2DProps): JSX.Element {
  const reduced = useReducedMotion()
  const propsRef = useRef(props)
  propsRef.current = props

  const view = useRef({ cx: new Smoothed(0, 0.14), cy: new Smoothed(0, 0.14), half: new Smoothed(1, 0.14), init: false })
  const transformRef = useRef<ViewTransform>({ cx: 0, cy: 0, scale: 1, w: 1, h: 1 })
  const dragRef = useRef<{ id: string; pointerId: number; moved: boolean } | null>(null)
  const downRef = useRef<{ x: number; y: number } | null>(null)
  const snapRef = useRef<{ id: string; kind: SnapKind } | null>(null)
  const hoverRef = useRef<string | null>(null)
  const dimRef = useRef(new Smoothed(0, 0.1))
  const cmCache = useRef<ColorMapCache>({ key: '', sample: null, colorize: null, canvas: null })
  const handleEls = useRef(new Map<string, HTMLDivElement>())
  const focusedHandle = useRef<string | null>(null)

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, size: CanvasSize, dt: number): boolean => {
      const p = propsRef.current
      let again = false
      // finestra: fissa o adattata, interpolata
      if (!dragRef.current) {
        const win = p.window ?? boundsOf(contentPoints(p))
        if (win) {
          const pad = p.window ? 0 : (p.fitPadding ?? 0.12)
          const spanX = Math.max(1e-6, win.xMax - win.xMin)
          const spanY = Math.max(1e-6, win.yMax - win.yMin)
          const cx = (win.xMin + win.xMax) / 2
          const cy = (win.yMin + win.yMax) / 2
          // semi-ampiezza in «unità per pixel», così l'adattamento dipende dalla forma del canvas
          const upp = Math.max(spanX / size.w, spanY / size.h) * (1 + 2 * pad)
          const v = view.current
          const snap = !v.init || reduced
          v.cx.set(cx, snap)
          v.cy.set(cy, snap)
          v.half.set(upp, snap)
          v.init = true
        }
      }
      const v = view.current
      again = v.cx.step(dt, reduced) || again
      again = v.cy.step(dt, reduced) || again
      again = v.half.step(dt, reduced) || again
      const t: ViewTransform = { cx: v.cx.value, cy: v.cy.value, scale: 1 / Math.max(1e-9, v.half.value), w: size.w, h: size.h }
      transformRef.current = t

      // evidenziazione
      const hl = p.highlight ?? null
      const anyMatch =
        hl !== null &&
        [...(p.polygons ?? []), ...(p.vectors ?? []), ...(p.lineFamilies ?? []), ...(p.circles ?? []), ...(p.points ?? []), ...(p.labels ?? []), ...(p.handles ?? [])].some(
          (o) => o.quantity === hl
        )
      dimRef.current.set(anyMatch ? 1 : 0)
      again = dimRef.current.step(dt, reduced) || again
      const dim = dimRef.current.value
      const alphaFor = (q: QuantityId | undefined): number => (q === undefined ? 1 - 0.35 * dim : q === hl ? 1 : 1 - 0.65 * dim)
      const boost = (q: QuantityId | undefined): number => (q !== undefined && q === hl ? dim : 0)

      ctx.save()
      ctx.fillStyle = TOKENS.bg
      ctx.fillRect(0, 0, size.w, size.h)

      // mappa di colore
      if (p.colorMap) drawColorMap(ctx, t, p.colorMap, cmCache.current)

      // assi
      if (p.axes) {
        ctx.strokeStyle = withAlpha(TOKENS.lineStrong, 0.9)
        ctx.lineWidth = 1
        const [ox, oy] = toPx(t, [0, 0])
        ctx.beginPath()
        ctx.moveTo(0, Math.round(oy) + 0.5)
        ctx.lineTo(size.w, Math.round(oy) + 0.5)
        ctx.moveTo(Math.round(ox) + 0.5, 0)
        ctx.lineTo(Math.round(ox) + 0.5, size.h)
        ctx.stroke()
      }

      // poligoni
      for (const pg of p.polygons ?? []) {
        if (pg.vertices.length < 2) continue
        const a = (pg.opacity ?? 1) * alphaFor(pg.quantity)
        ctx.save()
        ctx.globalAlpha = a
        ctx.beginPath()
        pg.vertices.forEach((q, i) => {
          const [x, y] = toPx(t, q)
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        })
        ctx.closePath()
        if (pg.fill) {
          ctx.fillStyle = withAlpha(pg.fill, pg.fillAlpha ?? 0.18)
          ctx.fill()
        }
        if (pg.hatch) {
          ctx.save()
          ctx.clip()
          ctx.strokeStyle = withAlpha(pg.stroke ?? pg.fill ?? TOKENS.muted, 0.7)
          ctx.lineWidth = 1
          ctx.beginPath()
          for (let d = -size.h; d < size.w + size.h; d += 7) {
            ctx.moveTo(d, 0)
            ctx.lineTo(d + size.h, size.h)
          }
          ctx.stroke()
          ctx.restore()
        }
        if (pg.stroke) {
          ctx.strokeStyle = pg.stroke
          ctx.lineWidth = (pg.strokeWidth ?? 1.5) + boost(pg.quantity)
          ctx.setLineDash(pg.dashed ? [5, 4] : [])
          ctx.lineJoin = 'round'
          ctx.stroke()
        }
        ctx.restore()
      }

      // famiglie di rette
      const win = visibleWindow(t)
      for (const lf of p.lineFamilies ?? []) {
        const nl = Math.hypot(lf.normal[0], lf.normal[1])
        if (nl < 1e-12 || !(lf.spacing > 0)) continue
        const nx = lf.normal[0] / nl
        const ny = lf.normal[1] / nl
        const corners: Vec2[] = [
          [win.xMin, win.yMin],
          [win.xMax, win.yMin],
          [win.xMin, win.yMax],
          [win.xMax, win.yMax]
        ]
        const cs = corners.map((c) => c[0] * nx + c[1] * ny)
        const off = lf.offset ?? 0
        const m0 = Math.ceil((Math.min(...cs) - off) / lf.spacing)
        const m1 = Math.floor((Math.max(...cs) - off) / lf.spacing)
        if (m1 - m0 > (lf.maxLines ?? 160)) continue
        const L = Math.hypot(win.xMax - win.xMin, win.yMax - win.yMin)
        const mid: Vec2 = [(win.xMin + win.xMax) / 2, (win.yMin + win.yMax) / 2]
        const along = -ny * mid[0] + nx * mid[1]
        ctx.save()
        ctx.globalAlpha = (lf.alpha ?? 0.85) * alphaFor(lf.quantity)
        ctx.strokeStyle = lf.color
        ctx.lineWidth = (lf.width ?? 1.25) + boost(lf.quantity)
        ctx.setLineDash(lf.dashed ? [5, 4] : [])
        ctx.beginPath()
        for (let m = m0; m <= m1; m++) {
          const c = off + m * lf.spacing
          const bx = nx * c + -ny * along
          const by = ny * c + nx * along
          const [x0, y0] = toPx(t, [bx + ny * L, by - nx * L])
          const [x1, y1] = toPx(t, [bx - ny * L, by + nx * L])
          ctx.moveTo(x0, y0)
          ctx.lineTo(x1, y1)
        }
        ctx.stroke()
        ctx.restore()
      }

      // cerchi
      for (const c of p.circles ?? []) {
        const [x, y] = toPx(t, c.center)
        const r = c.radius * t.scale
        if (!(r > 0)) continue
        ctx.save()
        ctx.globalAlpha = alphaFor(c.quantity)
        ctx.beginPath()
        ctx.arc(x, y, r, 0, 2 * Math.PI)
        if (c.fill) {
          ctx.fillStyle = withAlpha(c.fill, c.fillAlpha ?? 0.12)
          ctx.fill()
        }
        if (c.stroke) {
          ctx.strokeStyle = c.stroke
          ctx.lineWidth = (c.width ?? 1.5) + boost(c.quantity)
          ctx.setLineDash(c.dashed ? [5, 4] : [])
          ctx.stroke()
        }
        ctx.restore()
      }

      // punti
      for (const pt of p.points ?? []) {
        const [x, y] = toPx(t, pt.p)
        const r = pt.radiusUnits !== undefined ? pt.radiusUnits * t.scale : (pt.radius ?? 3.5)
        if (x < -r - 2 || y < -r - 2 || x > size.w + r + 2 || y > size.h + r + 2) continue
        const sp = pt.species ? SPECIES[pt.species] : null
        const fill = sp ? sp.fill : (pt.color ?? TOKENS.textSoft)
        ctx.save()
        ctx.globalAlpha = (pt.opacity ?? 1) * alphaFor(pt.quantity)
        ctx.beginPath()
        ctx.arc(x, y, r, 0, 2 * Math.PI)
        if (pt.hollow) {
          ctx.fillStyle = TOKENS.bg
          ctx.fill()
          ctx.strokeStyle = fill
          ctx.lineWidth = 1.5
          ctx.stroke()
        } else {
          ctx.fillStyle = fill
          ctx.fill()
          if (sp && r > 5) {
            ctx.strokeStyle = sp.stroke
            ctx.lineWidth = 1
            ctx.stroke()
          }
        }
        if (pt.highlighted || (pt.id !== undefined && hoverRef.current === 'point:' + pt.id)) {
          ctx.beginPath()
          ctx.arc(x, y, r + 4, 0, 2 * Math.PI)
          ctx.strokeStyle = pt.color ?? TOKENS.text
          ctx.lineWidth = 1.25
          ctx.stroke()
        }
        ctx.restore()
      }

      // vettori
      const occupied: { x0: number; y0: number; x1: number; y1: number }[] = []
      for (const vec of p.vectors ?? []) {
        const [x0, y0] = toPx(t, vec.from ?? [0, 0])
        const [x1, y1] = toPx(t, vec.to)
        const a = (vec.opacity ?? 1) * alphaFor(vec.quantity)
        drawArrow(ctx, x0, y0, x1, y1, {
          color: vec.color,
          width: (vec.width ?? 2) + boost(vec.quantity) + (hoverRef.current === 'vector:' + vec.id ? 0.75 : 0),
          head: 9,
          dash: vec.dashed ? [5, 4] : undefined,
          alpha: a
        })
        if (vec.label) {
          const len = Math.hypot(x1 - x0, y1 - y0) || 1
          const ux = (x1 - x0) / len
          const uy = (y1 - y0) / len
          // etichetta oltre la punta, spostata di lato per non coprire il fusto
          const size14 = 14
          const w = measureLabel(ctx, vec.label, { size: size14, bold: vec.labelBold !== false })
          let lx = x1 + ux * 10 - uy * 9
          let ly = y1 + uy * 10 + ux * 9
          lx = Math.min(size.w - w / 2 - 4, Math.max(w / 2 + 4, lx))
          ly = Math.min(size.h - 6, Math.max(16, ly + 5))
          ctx.save()
          ctx.globalAlpha = a
          drawLabel(ctx, vec.label, lx, ly, {
            size: size14,
            color: vec.color,
            align: 'center',
            bold: vec.labelBold !== false,
            backdrop: withAlpha(TOKENS.bg, 0.82)
          })
          ctx.restore()
          occupied.push({ x0: lx - w / 2, y0: ly - 12, x1: lx + w / 2, y1: ly + 4 })
        }
      }

      // etichette
      for (const lb of p.labels ?? []) {
        const [x, y] = toPx(t, lb.at)
        ctx.save()
        ctx.globalAlpha = alphaFor(lb.quantity)
        drawLabel(ctx, lb.text, x + (lb.dx ?? 0), y + (lb.dy ?? 0), {
          size: lb.size ?? 13,
          color: lb.color,
          align: lb.align ?? 'center',
          bold: lb.bold,
          italic: lb.italic,
          backdrop: lb.backdrop === false ? undefined : withAlpha(TOKENS.bg, 0.82)
        })
        ctx.restore()
      }

      // maniglie
      for (const hd of p.handles ?? []) {
        const [x, y] = toPx(t, hd.p)
        const active = dragRef.current?.id === hd.id || hoverRef.current === 'handle:' + hd.id || focusedHandle.current === hd.id
        ctx.save()
        ctx.beginPath()
        ctx.arc(x, y, HANDLE_R + (active ? 1.5 : 0), 0, 2 * Math.PI)
        ctx.fillStyle = TOKENS.bg
        ctx.fill()
        ctx.strokeStyle = hd.color
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y, 2.2, 0, 2 * Math.PI)
        ctx.fillStyle = hd.color
        ctx.fill()
        const sn = snapRef.current
        if (sn && sn.id === hd.id && sn.kind) {
          ctx.beginPath()
          ctx.arc(x, y, HANDLE_R + 6, 0, 2 * Math.PI)
          ctx.setLineDash([2, 3])
          ctx.lineWidth = 1.25
          ctx.stroke()
        }
        ctx.restore()
        const el = handleEls.current.get(hd.id)
        if (el) {
          el.style.left = `${x}px`
          el.style.top = `${y}px`
        }
      }
      ctx.restore()
      return again
    },
    [reduced]
  )

  const canvasRef = useCanvasDraw(draw)

  // interazione col puntatore
  const hitTest = useCallback((x: number, y: number): Hit2D | null => {
    const p = propsRef.current
    const t = transformRef.current
    const at = toPhys(t, x, y)
    for (const hd of [...(p.handles ?? [])].reverse()) {
      const [hx, hy] = toPx(t, hd.p)
      if (Math.hypot(hx - x, hy - y) <= HIT_HANDLE) return { kind: 'handle', id: hd.id, at }
    }
    for (const pt of [...(p.points ?? [])].reverse()) {
      if (pt.id === undefined) continue
      const [px, py] = toPx(t, pt.p)
      const r = pt.radiusUnits !== undefined ? pt.radiusUnits * t.scale : (pt.radius ?? 3.5)
      if (Math.hypot(px - x, py - y) <= r + 4) return { kind: 'point', id: pt.id, at }
    }
    for (const vec of [...(p.vectors ?? [])].reverse()) {
      const [x0, y0] = toPx(t, vec.from ?? [0, 0])
      const [x1, y1] = toPx(t, vec.to)
      if (distToSegment(x, y, x0, y0, x1, y1) <= 5) return { kind: 'vector', id: vec.id, at }
    }
    for (const pg of [...(p.polygons ?? [])].reverse()) {
      if (pg.pickable === false) continue
      if (pointInPolygon(at, pg.vertices)) return { kind: 'polygon', id: pg.id, at }
    }
    return null
  }, [])

  const setHover = (hit: Hit2D | null): void => {
    const key = hit ? hit.kind + ':' + hit.id : null
    if (key === hoverRef.current) return
    hoverRef.current = key
    propsRef.current.onHover?.(hit)
    const c = canvasRef.current
    if (c) c.style.cursor = hit?.kind === 'handle' ? 'grab' : hit && propsRef.current.onPick ? 'pointer' : ''
    requestRedraw()
  }

  // un render in più fa partire un fotogramma di useCanvasDraw (hover, fuoco, fine del trascinamento)
  const [, forceRedraw] = useReducer((x: number) => x + 1, 0)
  const requestRedraw = (): void => forceRedraw()

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const local = (e: PointerEvent): [number, number] => {
      const r = c.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const onDown = (e: PointerEvent): void => {
      if (e.button !== 0) return
      const [x, y] = local(e)
      downRef.current = { x, y }
      const hit = hitTest(x, y)
      if (hit?.kind === 'handle') {
        dragRef.current = { id: hit.id, pointerId: e.pointerId, moved: false }
        c.setPointerCapture(e.pointerId)
        c.style.cursor = 'grabbing'
        e.preventDefault()
      }
    }
    const onMove = (e: PointerEvent): void => {
      const [x, y] = local(e)
      const d = dragRef.current
      if (d && d.pointerId === e.pointerId) {
        d.moved = true
        const p = propsRef.current
        const hd = p.handles?.find((h) => h.id === d.id)
        const t = transformRef.current
        const raw = toPhys(t, x, y)
        const res = snapHandlePoint(raw, hd?.snap, t.scale)
        snapRef.current = { id: d.id, kind: res.kind }
        p.onHandleDrag?.(d.id, res.p, res.kind)
        return
      }
      setHover(hitTest(x, y))
    }
    const onUp = (e: PointerEvent): void => {
      const d = dragRef.current
      const [x, y] = local(e)
      if (d && d.pointerId === e.pointerId) {
        dragRef.current = null
        snapRef.current = null
        if (c.hasPointerCapture(e.pointerId)) c.releasePointerCapture(e.pointerId)
        c.style.cursor = 'grab'
        propsRef.current.onHandleDragEnd?.(d.id)
        requestRedraw()
        return
      }
      const down = downRef.current
      downRef.current = null
      if (down && Math.hypot(down.x - x, down.y - y) < 5 && propsRef.current.onPick) {
        propsRef.current.onPick(hitTest(x, y), toPhys(transformRef.current, x, y))
      }
    }
    const onLeave = (): void => {
      if (!dragRef.current) setHover(null)
    }
    c.addEventListener('pointerdown', onDown)
    c.addEventListener('pointermove', onMove)
    c.addEventListener('pointerup', onUp)
    c.addEventListener('pointercancel', onUp)
    c.addEventListener('pointerleave', onLeave)
    return () => {
      c.removeEventListener('pointerdown', onDown)
      c.removeEventListener('pointermove', onMove)
      c.removeEventListener('pointerup', onUp)
      c.removeEventListener('pointercancel', onUp)
      c.removeEventListener('pointerleave', onLeave)
    }
  }, [hitTest]) // eslint-disable-line react-hooks/exhaustive-deps

  const onHandleKey = (hd: Handle2D, e: KeyboardEvent<HTMLDivElement>): void => {
    const keys: Record<string, Vec2> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }
    const dir = keys[e.key]
    if (!dir) return
    e.preventDefault()
    const t = transformRef.current
    const s = (hd.step ?? Math.min(t.w, t.h) / t.scale / 60) * (e.shiftKey ? 5 : 1)
    props.onHandleDrag?.(hd.id, [hd.p[0] + dir[0] * s, hd.p[1] + dir[1] * s], null)
  }

  return (
    <div
      className={'lattice2d-host' + (props.className ? ' ' + props.className : '')}
      style={{ '--lattice-min-h': `${props.minHeight ?? 240}px` } as CSSProperties}
    >
      <canvas ref={canvasRef} role="img" aria-label={props.ariaLabel} />
      {(props.handles ?? []).map((hd) => (
        <div
          key={hd.id}
          ref={(el) => {
            if (el) handleEls.current.set(hd.id, el)
            else handleEls.current.delete(hd.id)
          }}
          className="lattice2d-handle"
          role="slider"
          tabIndex={0}
          aria-label={hd.ariaLabel}
          aria-valuetext={`(${hd.p[0].toFixed(2).replace('.', ',')}; ${hd.p[1].toFixed(2).replace('.', ',')})`}
          style={{ '--handle-color': hd.color } as CSSProperties}
          onKeyDown={(e) => onHandleKey(hd, e)}
          onFocus={() => {
            focusedHandle.current = hd.id
            requestRedraw()
          }}
          onBlur={() => {
            focusedHandle.current = null
            requestRedraw()
          }}
        />
      ))}
    </div>
  )
}

function distToSegment(x: number, y: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = x1 - x0
  const dy = y1 - y0
  const l2 = dx * dx + dy * dy
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / l2)) : 0
  return Math.hypot(x - (x0 + u * dx), y - (y0 + u * dy))
}

function pointInPolygon(p: Vec2, vs: readonly Vec2[]): boolean {
  let inside = false
  for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
    const [xi, yi] = vs[i]
    const [xj, yj] = vs[j]
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function drawColorMap(ctx: CanvasRenderingContext2D, t: ViewTransform, cm: ColorMap2D, cache: ColorMapCache): void {
  const cell = Math.max(1, cm.cellPx ?? 3)
  const cols = Math.max(1, Math.ceil(t.w / cell))
  const rows = Math.max(1, Math.ceil(t.h / cell))
  const key = [cols, rows, t.cx.toFixed(5), t.cy.toFixed(5), t.scale.toFixed(5), cell].join('|')
  if (cache.key !== key || cache.sample !== cm.sample || cache.colorize !== cm.colorize || !cache.canvas) {
    const off = cache.canvas ?? document.createElement('canvas')
    off.width = cols
    off.height = rows
    const octx = off.getContext('2d')
    if (!octx) return
    const img = octx.createImageData(cols, rows)
    const data = img.data
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const [x, y] = toPhys(t, (c + 0.5) * cell, (r + 0.5) * cell)
        const rgba = cm.colorize(cm.sample(x, y))
        const i = (r * cols + c) * 4
        if (rgba) {
          data[i] = rgba[0]
          data[i + 1] = rgba[1]
          data[i + 2] = rgba[2]
          data[i + 3] = Math.round(Math.max(0, Math.min(1, rgba[3])) * 255)
        } else data[i + 3] = 0
      }
    }
    octx.putImageData(img, 0, 0)
    cache.canvas = off
    cache.key = key
    cache.sample = cm.sample
    cache.colorize = cm.colorize
  }
  ctx.save()
  ctx.imageSmoothingEnabled = cm.smooth !== false
  ctx.drawImage(cache.canvas, 0, 0, cols * cell, rows * cell)
  ctx.restore()
}

/** Colori RGB (0–255) di un colore #rrggbb del tema. */
export function rgbOf(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/**
 * Mappa divergente per funzioni con segno (Re e^{iG·r}, n(r) − n̄): positivo nel colore
 * `pos`, negativo in `neg`, trasparenza ∝ |v|/max (al più `maxAlpha`).
 */
export function divergingColorizer(pos: string, neg: string, max: number, maxAlpha = 0.55): Colorizer {
  const p = rgbOf(pos)
  const n = rgbOf(neg)
  return (v) => {
    if (!Number.isFinite(v) || v === 0) return null
    const u = Math.min(1, Math.abs(v) / Math.max(1e-12, max))
    const c = v > 0 ? p : n
    return [c[0], c[1], c[2], u * maxAlpha]
  }
}

/** Mappa a categorie intere (es. indice di zona 1, 2, 3…): `colors[i − 1]` con trasparenza `alphas[i − 1]`. */
export function categoricalColorizer(colors: readonly string[], alphas: readonly number[]): Colorizer {
  const rgb = colors.map(rgbOf)
  return (v) => {
    const i = Math.round(v) - 1
    if (i < 0 || i >= rgb.length) return null
    const c = rgb[i]
    return [c[0], c[1], c[2], alphas[i] ?? alphas[alphas.length - 1] ?? 0.2]
  }
}

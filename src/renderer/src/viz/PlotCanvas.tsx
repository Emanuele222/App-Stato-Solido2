/**
 * Componente minimo per i grafici di `viz/plot.ts`: un canvas che riempie il suo
 * contenitore (altezza minima esplicita), ridisegnato con `useCanvasDraw`, con
 * eventi del puntatore già tradotti in pixel CSS del canvas.
 *
 * Uso tipico:
 *   <PlotCanvas ariaLabel="Diffrattogramma del Si" minHeight={220}
 *     draw={(ctx, size) => { const f = standardFrame(size.w, size.h, range); drawAxes(ctx, f); … }}
 *     onPointerMove={(x, y) => …} onPointerLeave={() => …} />
 * `draw` restituisce true se serve un altro fotogramma (transizione in corso).
 */
import type { CSSProperties, JSX } from 'react'
import { useCanvasDraw, type CanvasSize } from './canvas'
import './crystal.css'

export interface PlotCanvasProps {
  readonly draw: (ctx: CanvasRenderingContext2D, size: CanvasSize, dt: number) => boolean | void
  readonly ariaLabel: string
  /** Altezza minima in pixel CSS (default 180). */
  readonly minHeight?: number
  readonly className?: string
  readonly onPointerMove?: (x: number, y: number) => void
  readonly onPointerDown?: (x: number, y: number) => void
  readonly onPointerLeave?: () => void
}

export function PlotCanvas({
  draw,
  ariaLabel,
  minHeight = 180,
  className,
  onPointerMove,
  onPointerDown,
  onPointerLeave
}: PlotCanvasProps): JSX.Element {
  const ref = useCanvasDraw((ctx, size, dt) => draw(ctx, size, dt) === true)
  const local = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  return (
    <div className={'plot-canvas-host' + (className ? ' ' + className : '')} style={{ '--plot-min-h': `${minHeight}px` } as CSSProperties}>
      <canvas
        ref={ref}
        role="img"
        aria-label={ariaLabel}
        onPointerMove={onPointerMove ? (e) => onPointerMove(...local(e)) : undefined}
        onPointerDown={onPointerDown ? (e) => onPointerDown(...local(e)) : undefined}
        onPointerLeave={onPointerLeave}
      />
    </div>
  )
}

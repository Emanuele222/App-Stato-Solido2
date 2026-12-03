/**
 * Etichette matematiche brevi per le viste di cristallografia (canvas 2D e sprite
 * del visore 3D): pedici e apici come `drawMathText` di `canvas.ts`, più il
 * grassetto tondo dei vettori della dispensa (**a**₁, **b**₂, **G**_hkl, **k**′).
 *
 * Sintassi: `a_1`, `G_{hkl}`, `k'`, `[110]`, `(1̄02)`; con `bold: true` la parte di
 * base è in grassetto tondo (vettore), i pedici restano tondi normali.
 * Il lettore di pedici e apici è duplicato da `canvas.ts` (`parseRuns`, privata).
 */
import { FONTS } from '../ui/theme'

export interface LabelStyle {
  readonly size?: number
  readonly color: string
  readonly align?: 'left' | 'center' | 'right'
  /** Grassetto tondo per la base (vettori). */
  readonly bold?: boolean
  /** Corsivo matematico per la base (default: true se non è grassetto). */
  readonly italic?: boolean
  /** Fondo dietro il testo (per staccarlo dalle linee). */
  readonly backdrop?: string
  /** Contorno del testo nel colore indicato (alternativa al fondo, per gli sprite 3D). */
  readonly halo?: string
}

interface Run {
  readonly text: string
  readonly kind: 'base' | 'sub' | 'sup'
}

/** Duplicata da `viz/canvas.ts` (privata lì): divide il testo in base, pedici `_` e apici `^`. */
function parseRuns(text: string): Run[] {
  const runs: Run[] = []
  let i = 0
  let buf = ''
  while (i < text.length) {
    const ch = text[i]
    if ((ch === '_' || ch === '^') && i + 1 < text.length) {
      const kind: Run['kind'] = ch === '_' ? 'sub' : 'sup'
      if (buf) runs.push({ text: buf, kind: 'base' })
      buf = ''
      if (text[i + 1] === '{') {
        const end = text.indexOf('}', i + 2)
        runs.push({ text: text.slice(i + 2, end < 0 ? text.length : end), kind })
        i = end < 0 ? text.length : end + 1
      } else {
        runs.push({ text: text[i + 1], kind })
        i += 2
      }
    } else {
      buf += ch
      i++
    }
  }
  if (buf) runs.push({ text: buf, kind: 'base' })
  return runs
}

const DIGITS_RE = /^[0-9\s()[\]⟨⟩{}/|,.;:=+\-−·̄]+$/

function fontFor(run: Run, size: number, style: LabelStyle): string {
  const px = run.kind === 'base' ? size : Math.round(size * 0.72)
  if (run.kind === 'base' && style.bold) return `bold ${px}px ${FONTS.mathUpright}`
  const italic = (style.italic ?? !style.bold) && !DIGITS_RE.test(run.text) && run.kind === 'base'
  const subItalic = run.kind !== 'base' && (style.italic ?? !style.bold) && !DIGITS_RE.test(run.text)
  return italic || subItalic ? `italic ${px}px ${FONTS.math}` : `${px}px ${FONTS.mathUpright}`
}

/** Larghezza in pixel di un'etichetta. */
export function measureLabel(ctx: CanvasRenderingContext2D, text: string, style: Omit<LabelStyle, 'color'> & { color?: string }): number {
  const size = style.size ?? 14
  let w = 0
  for (const r of parseRuns(text)) {
    ctx.font = fontFor(r, size, { ...style, color: '' })
    w += ctx.measureText(r.text).width + (r.kind === 'base' ? 0 : 1)
  }
  return w
}

/** Disegna l'etichetta con la linea di base in (x, y). Restituisce la larghezza. */
export function drawLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, style: LabelStyle): number {
  const size = style.size ?? 14
  const runs = parseRuns(text)
  const widths = runs.map((r) => {
    ctx.font = fontFor(r, size, style)
    return ctx.measureText(r.text).width + (r.kind === 'base' ? 0 : 1)
  })
  const total = widths.reduce((a, b) => a + b, 0)
  let x0 = x
  if (style.align === 'center') x0 = x - total / 2
  else if (style.align === 'right') x0 = x - total
  ctx.save()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  if (style.backdrop) {
    ctx.fillStyle = style.backdrop
    ctx.fillRect(x0 - 3, y - size * 0.92, total + 6, size * 1.3)
  }
  let cx = x0
  runs.forEach((r, i) => {
    ctx.font = fontFor(r, size, style)
    const dy = r.kind === 'sub' ? size * 0.26 : r.kind === 'sup' ? -size * 0.38 : 0
    const ox = r.kind === 'base' ? 0 : 1
    if (style.halo) {
      ctx.lineWidth = Math.max(3, size * 0.22)
      ctx.lineJoin = 'round'
      ctx.strokeStyle = style.halo
      ctx.strokeText(r.text, cx + ox, y + dy)
    }
    ctx.fillStyle = style.color
    ctx.fillText(r.text, cx + ox, y + dy)
    cx += widths[i]
  })
  ctx.restore()
  return total
}

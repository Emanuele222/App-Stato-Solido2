/**
 * Pezzi d'interfaccia comuni alle sezioni del capitolo «Modelli di trasporto»:
 * numeri a larghezza stabile, evidenziazione al passaggio sui termini colorati,
 * scheda guida in quattro parti e pulsanti segmentati.
 */
import type { JSX, PointerEvent } from 'react'
import { Panel } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { RichText } from '../../ui/tex'
import { isQuantityId, type QuantityId } from '../../ui/theme'
import './transport.css'

export function hoverQuantity(e: PointerEvent, setHighlight: (q: QuantityId | null) => void): void {
  const term = (e.target as Element).closest?.('[data-q]')
  const q = term?.getAttribute('data-q')
  setHighlight(isQuantityId(q) ? q : null)
}

/** Numero con cifre decimali fisse e larghezza minima in ch (niente «ballo» mentre cambia). */
export function Num({ value, digits = 2, width }: { value: number; digits?: number; width: number }): JSX.Element {
  return (
    <span className="num value-num" style={{ minWidth: `${width}ch` }}>
      {formatNumber(value, digits)}
    </span>
  )
}

const SUPERSCRIPTS: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }

/** Mantissa ed esponente in base 10: 2,5·10⁻¹⁴. */
export function formatScientific(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return formatNumber(x)
  if (x === 0) return '0'
  let exp = Math.floor(Math.log10(Math.abs(x)))
  let mant = Number((x / Math.pow(10, exp)).toFixed(digits))
  if (Math.abs(mant) >= 10) {
    mant /= 10
    exp += 1
  }
  const m = formatNumber(mant, digits)
  return exp === 0 ? m : `${m}·10${toSup(exp)}`
}

function toSup(n: number): string {
  return String(n)
    .split('')
    .map((c) => SUPERSCRIPTS[c] ?? c)
    .join('')
}

export function Sci({ value, digits = 2, width }: { value: number; digits?: number; width: number }): JSX.Element {
  return (
    <span className="num value-num" style={{ minWidth: `${width}ch` }}>
      {formatScientific(value, digits)}
    </span>
  )
}

export interface GuideBlock {
  readonly heading: string
  readonly paragraphs: readonly string[]
}

export interface GuideStrings {
  readonly title: string
  readonly blocks: readonly GuideBlock[]
  readonly detailsTitle: string
  readonly details: readonly GuideBlock[]
  readonly foot?: string
}

/** Scheda guida in quattro parti (L’idea, parametri, cosa provare, dettagli formali richiudibili). */
export function GuidePanel({
  guide,
  setHighlight
}: {
  guide: GuideStrings
  setHighlight: (q: QuantityId | null) => void
}): JSX.Element {
  return (
    <Panel title={guide.title} className="theory">
      <div onPointerOver={(e) => hoverQuantity(e, setHighlight)} onPointerLeave={() => setHighlight(null)}>
        {guide.blocks.map((block) => (
          <GuideBlockView key={block.heading} block={block} />
        ))}
        <details className="panel-details">
          <summary>{guide.detailsTitle}</summary>
          {guide.details.map((block) => (
            <GuideBlockView key={block.heading} block={block} />
          ))}
        </details>
        {guide.foot && (
          <p className="foot">
            <RichText text={guide.foot} />
          </p>
        )}
      </div>
    </Panel>
  )
}

function GuideBlockView({ block }: { block: GuideBlock }): JSX.Element {
  return (
    <div>
      <h3>
        <RichText text={block.heading} />
      </h3>
      {block.paragraphs.map((p, i) => (
        <p key={i}>
          <RichText text={p} />
        </p>
      ))}
    </div>
  )
}

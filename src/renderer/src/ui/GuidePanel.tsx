/**
 * Scheda guida dei capitoli «Cristallografia» e «Reticolo reciproco» (incarico 18), sul
 * modello di `GuidePanel` in `sections/transport-common/ui.tsx` (che resta com'è).
 * Quattro parti: «L'idea», «Come intervengono i parametri», «Cosa provare» e, in un
 * `<details className="panel-details">` chiuso, «Dettagli formali»; più una nota `.foot`
 * per le fonti esterne o i numeri letti dalle figure.
 *
 * Uso:
 *   <GuidePanel guide={s.guide} onHighlight={setHighlight} highlight={highlight} />
 * con, nel file di stringhe della sezione,
 *   guide: { title: 'Guida', idea: ['…'], parameters: ['…'], tryThis: ['…'],
 *            details: [{ heading: '…', paragraphs: ['…'] }], foot: '…' }
 * Le stringhe passano per `RichText`: formule fra $…$, termini colorati con
 * \htmlData{q=<id>}{…}; niente Markdown (gli asterischi resterebbero tali).
 * Passando con il mouse su un termine colorato si accende la grandezza (onHighlight);
 * un'evidenziazione che arriva da fuori (`highlight`) accende i termini corrispondenti.
 */
import { useEffect, useRef, type JSX, type PointerEvent } from 'react'
import { Panel } from './controls'
import { RichText } from './tex'
import { isQuantityId, type QuantityId } from './theme'
// stili dell'evidenziazione dei termini, insieme a quelli dei componenti di cristallografia
import '../viz/crystal.css'

export interface GuideBlock {
  readonly heading: string
  readonly paragraphs: readonly string[]
}

export interface GuideHeadings {
  readonly idea: string
  readonly parameters: string
  readonly tryThis: string
  readonly details: string
}

/** Titoli predefiniti delle quattro parti (sovrascrivibili con `guide.headings`). */
export const GUIDE_HEADINGS: GuideHeadings = {
  idea: 'L’idea',
  parameters: 'Come intervengono i parametri',
  tryThis: 'Cosa provare',
  details: 'Dettagli formali'
}

export interface GuideContent {
  /** Titolo del pannello (es. «Guida»). */
  readonly title: string
  readonly idea: readonly string[]
  readonly parameters: readonly string[]
  readonly tryThis: readonly string[]
  /** Blocchi dei dettagli formali (chiusi all'apertura). */
  readonly details: readonly GuideBlock[]
  /** Fonti esterne o numeri letti da una figura della dispensa. */
  readonly foot?: string
  readonly headings?: Partial<GuideHeadings>
}

export function GuidePanel({
  guide,
  onHighlight,
  highlight = null
}: {
  guide: GuideContent
  onHighlight: (q: QuantityId | null) => void
  highlight?: QuantityId | null
}): JSX.Element {
  const ref = useRef<HTMLDivElement>(null)
  const hovered = useRef<QuantityId | null>(null)
  const h = { ...GUIDE_HEADINGS, ...guide.headings }

  // evidenziazione in arrivo da fuori: stessi stili della formula viva (.has-hl / .is-on)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    let any = false
    root.querySelectorAll<HTMLElement>('[data-q]').forEach((el) => {
      const on = el.dataset.q === highlight
      el.classList.toggle('is-on', on)
      any ||= on
    })
    root.classList.toggle('has-hl', any)
  }, [highlight, guide])

  const report = (q: QuantityId | null): void => {
    if (hovered.current === q) return
    hovered.current = q
    onHighlight(q)
  }

  const onOver = (e: PointerEvent): void => {
    const term = (e.target as Element).closest?.('[data-q]')
    const q = term && ref.current?.contains(term) ? term.getAttribute('data-q') : null
    report(isQuantityId(q) ? q : null)
  }

  return (
    <Panel title={guide.title} className="theory guide-panel">
      <div ref={ref} className="guide-body" onPointerOver={onOver} onPointerLeave={() => report(null)}>
        <GuideBlockView block={{ heading: h.idea, paragraphs: guide.idea }} />
        <GuideBlockView block={{ heading: h.parameters, paragraphs: guide.parameters }} />
        <GuideBlockView block={{ heading: h.tryThis, paragraphs: guide.tryThis }} />
        <details className="panel-details">
          <summary>{h.details}</summary>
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

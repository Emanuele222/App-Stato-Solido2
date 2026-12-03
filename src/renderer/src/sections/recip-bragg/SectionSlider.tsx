/**
 * Cursore della sezione: stesso aspetto di `ParamSlider` (ui/controls.tsx, stesse classi CSS),
 * con due differenze che il componente comune non offre (richieste nel rapporto):
 * - `quantity` facoltativa: senza grandezza il cursore è neutro (tensione V del tubo), e il
 *   passaggio del mouse chiama solo `onHover`;
 * - gradi senza spazio («9,00°»), le altre unità con lo spazio («2,82 Å»).
 */
import { useId, type CSSProperties, type JSX } from 'react'
import { formatNumber } from '../../ui/format'
import { Tex } from '../../ui/tex'
import type { QuantityId } from '../../ui/theme'

export interface SectionSliderProps {
  readonly quantity?: QuantityId
  readonly symbol: string
  readonly label: string
  readonly value: number
  readonly min: number
  readonly max: number
  readonly step: number
  readonly unit: string
  readonly digits: number
  readonly active?: boolean
  readonly onChange: (value: number) => void
  readonly onHighlight?: (quantity: QuantityId | null) => void
  readonly onHover?: (on: boolean) => void
}

export function formatWithUnit(value: number, digits: number, unit: string): string {
  const n = formatNumber(value, digits)
  if (!unit) return n
  return unit === '°' ? `${n}°` : `${n} ${unit}`
}

export function SectionSlider(props: SectionSliderProps): JSX.Element {
  const { quantity, symbol, label, value, min, max, step, unit, digits, active, onChange, onHighlight, onHover } = props
  const id = useId()
  const text = formatWithUnit(value, digits, unit)
  const widest = Math.max(formatNumber(min, digits).length, formatNumber(max, digits).length) + unit.length + 1
  const enter = (): void => {
    if (quantity) onHighlight?.(quantity)
    onHover?.(true)
  }
  const leave = (): void => {
    if (quantity) onHighlight?.(null)
    onHover?.(false)
  }
  return (
    <div
      className={'param' + (active ? ' is-active' : '') + (quantity ? '' : ' bragg-param-neutral')}
      data-q={quantity}
      onMouseEnter={enter}
      onMouseLeave={leave}
    >
      <label className="param-symbol" htmlFor={id}>
        <Tex tex={symbol} />
      </label>
      <div className="param-track">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          aria-valuetext={text}
          onChange={(e) => onChange(Number(e.currentTarget.value))}
          onFocus={enter}
          onBlur={leave}
        />
      </div>
      <output className="param-value num" htmlFor={id} style={{ minWidth: `${widest}ch` } as CSSProperties}>
        {text}
      </output>
    </div>
  )
}

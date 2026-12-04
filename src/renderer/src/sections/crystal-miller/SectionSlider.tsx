/**
 * Cursore locale della sezione: riusa le classi CSS di `ParamSlider` (`ui/controls.tsx`),
 * aggiungendo:
 * - `quantity` facoltativa (cursori neutri per angoli α, β, γ e φ);
 * - `formatValue` opzionale (per mostrare frazioni sulle intercette p, q, r);
 * - nessuno spazio prima del simbolo dei gradi («110°»).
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
  readonly disabled?: boolean
  readonly formatValue?: (value: number) => string
  readonly widestCh?: number
  readonly onChange: (value: number) => void
  readonly onHighlight?: (quantity: QuantityId | null) => void
  readonly onHover?: (on: boolean) => void
}

export function formatSliderUnit(value: number, digits: number, unit: string): string {
  const n = formatNumber(value, digits)
  if (!unit) return n
  return unit === '°' ? `${n}°` : `${n}\u00A0${unit}`
}

export function SectionSlider(props: SectionSliderProps): JSX.Element {
  const {
    quantity,
    symbol,
    label,
    value,
    min,
    max,
    step,
    unit,
    digits,
    active,
    disabled,
    formatValue,
    widestCh,
    onChange,
    onHighlight,
    onHover
  } = props
  const id = useId()
  const text = formatValue ? formatValue(value) : formatSliderUnit(value, digits, unit)
  const widest = widestCh ?? Math.max(formatNumber(min, digits).length, formatNumber(max, digits).length) + unit.length + 1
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
      className={'param' + (active ? ' is-active' : '') + (quantity ? '' : ' miller-param-neutral') + (disabled ? ' is-disabled' : '')}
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
          disabled={disabled}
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

/**
 * Cursore locale della sezione: riusa le classi CSS di `ParamSlider` (`ui/ui.css`),
 * consentendo cursori neutri senza `quantity` (es. `c` nell'HCP) e passo fine da tastiera.
 */
import { useId, type CSSProperties, type JSX, type KeyboardEvent } from 'react'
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
  readonly keyStep?: number
  readonly unit: string
  readonly digits: number
  readonly active?: boolean
  readonly onChange: (value: number) => void
  readonly onHighlight?: (quantity: QuantityId | null) => void
}

export function formatSliderValue(value: number, digits: number, unit: string): string {
  const n = formatNumber(value, digits)
  if (!unit) return n
  return unit === '°' ? `${n}°` : `${n} ${unit}`
}

export function SectionSlider(props: SectionSliderProps): JSX.Element {
  const { quantity, symbol, label, value, min, max, step, keyStep, unit, digits, active, onChange, onHighlight } = props
  const id = useId()
  const text = formatSliderValue(value, digits, unit)
  const widest = Math.max(formatNumber(min, digits).length, formatNumber(max, digits).length) + unit.length + 1
  const enter = (): void => {
    if (quantity) onHighlight?.(quantity)
  }
  const leave = (): void => {
    if (quantity) onHighlight?.(null)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (!keyStep) return
    const delta =
      e.key === 'ArrowRight' || e.key === 'ArrowUp'
        ? keyStep
        : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
          ? -keyStep
          : e.key === 'PageUp'
            ? keyStep * 5
            : e.key === 'PageDown'
              ? -keyStep * 5
              : 0
    if (delta === 0) return
    e.preventDefault()
    onChange(Math.min(max, Math.max(min, Math.round((value + delta) / keyStep) * keyStep)))
  }

  return (
    <div
      className={'param' + (active ? ' is-active' : '') + (quantity ? '' : ' sf-param-neutral')}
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
          onKeyDown={onKeyDown}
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

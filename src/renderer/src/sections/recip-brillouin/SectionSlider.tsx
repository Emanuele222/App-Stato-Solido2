/**
 * Cursore locale della sezione: riusa le classi CSS di `ParamSlider` (ui/controls.tsx),
 * rendendo `quantity` facoltativa così lo slider «Gusci di G (zone mostrate)» resta neutro
 * senza ereditare il colore o l'evidenziazione di `a`.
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
}

export function formatSliderUnit(value: number, digits: number, unit: string): string {
  const n = formatNumber(value, digits)
  if (!unit) return n
  return unit === '°' ? `${n}°` : `${n}\u00A0${unit}`
}

export function SectionSlider(props: SectionSliderProps): JSX.Element {
  const { quantity, symbol, label, value, min, max, step, unit, digits, active, onChange, onHighlight } = props
  const id = useId()
  const text = formatSliderUnit(value, digits, unit)
  const unitWidth = unit ? unit.length + (unit === '°' ? 0 : 1) : 0
  const widest = Math.max(formatNumber(min, digits).length, formatNumber(max, digits).length) + unitWidth
  const enter = (): void => {
    if (quantity) onHighlight?.(quantity)
  }
  const leave = (): void => {
    if (quantity) onHighlight?.(null)
  }
  return (
    <div
      className={'param' + (quantity && active ? ' is-active' : '') + (quantity ? '' : ' bz-param-neutral')}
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

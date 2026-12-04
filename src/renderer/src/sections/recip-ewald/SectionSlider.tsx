/**
 * Cursore locale della sezione: riusa le classi CSS di `ParamSlider` (ui/controls.tsx),
 * con:
 * - `quantity` facoltativa (neutro per l'angolo del cristallo, K/G e N);
 * - formato senza spazio prima di «°» («2,8°») e spazio non separabile per le altre unità;
 * - passo tastiera `keyStep` opzionale quando lo slider usa precisione fine (es. λ = 1,5406 Å).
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
  readonly disabled?: boolean
  readonly onChange: (value: number) => void
  readonly onHighlight?: (quantity: QuantityId | null) => void
}

export function formatSliderUnit(value: number, digits: number, unit: string): string {
  const n = formatNumber(value, digits)
  if (!unit) return n
  return unit === '°' ? `${n}°` : `${n}\u00A0${unit}`
}

export function SectionSlider(props: SectionSliderProps): JSX.Element {
  const { quantity, symbol, label, value, min, max, step, keyStep, unit, digits, active, disabled, onChange, onHighlight } = props
  const id = useId()
  const text = formatSliderUnit(value, digits, unit)
  const unitWidth = unit ? unit.length + (unit === '°' ? 0 : 1) : 0
  const widest = Math.max(formatNumber(min, digits).length, formatNumber(max, digits).length) + unitWidth
  const zero = min < 0 && max > 0 ? ((0 - min) / (max - min)) * 100 : null

  const enter = (): void => {
    if (quantity) onHighlight?.(quantity)
  }
  const leave = (): void => {
    if (quantity) onHighlight?.(null)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (!keyStep || disabled) return
    const dir =
      e.key === 'ArrowRight' || e.key === 'ArrowUp'
        ? 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
          ? -1
          : e.key === 'PageUp'
            ? 4
            : e.key === 'PageDown'
              ? -4
              : 0
    if (dir === 0) return
    e.preventDefault()
    const delta = (e.shiftKey ? keyStep * 0.2 : keyStep) * dir
    const next = Math.min(max, Math.max(min, value + delta))
    onChange(next)
  }

  return (
    <div
      className={
        'param' +
        (quantity && active ? ' is-active' : '') +
        (quantity ? '' : ' ew-param-neutral') +
        (disabled ? ' ew-param-disabled' : '')
      }
      data-q={quantity}
      onMouseEnter={enter}
      onMouseLeave={leave}
    >
      <label className="param-symbol" htmlFor={id}>
        <Tex tex={symbol} />
      </label>
      <div className="param-track">
        {zero !== null && (
          <span
            className="param-zero"
            style={{ left: `calc(var(--thumb) / 2 + (100% - var(--thumb)) * ${zero / 100})` }}
            aria-hidden="true"
          />
        )}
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

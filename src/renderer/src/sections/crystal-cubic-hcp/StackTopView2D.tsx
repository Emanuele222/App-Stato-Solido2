/**
 * Vista 2D dall'alto dello strato compatto A (sfere a contatto) con gli incavi
 * triangolari B e C cliccabili per costruire la pila ABAB (HCP) o ABCABC (FCC).
 * Solo variabili CSS del tema, nessun colore esadecimale scritto a mano.
 */
import type { JSX } from 'react'
import type { LayerLetter } from './manifest'
import { strings as s } from './strings'

const SQRT3 = Math.sqrt(3)

// 7 sfere dello strato A (centro + 6 prime vicine a distanza 1, raggio 0,5)
const A_CENTERS: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
  [0.5, SQRT3 / 2],
  [-0.5, SQRT3 / 2],
  [-1, 0],
  [-0.5, -SQRT3 / 2],
  [0.5, -SQRT3 / 2]
]

// 3 incavi B (siti a dist. 1/√3 dal centro) e 3 incavi C (ruotati di 60°)
const B_SITES: readonly (readonly [number, number])[] = [
  [0.5, 1 / (2 * SQRT3)],
  [-0.5, 1 / (2 * SQRT3)],
  [0, -1 / SQRT3]
]

const C_SITES: readonly (readonly [number, number])[] = [
  [0, 1 / SQRT3],
  [-0.5, -1 / (2 * SQRT3)],
  [0.5, -1 / (2 * SQRT3)]
]

export interface StackTopView2DProps {
  readonly layers: readonly LayerLetter[]
  readonly canAdd: (letter: LayerLetter) => boolean
  readonly onAddLayer: (letter: LayerLetter) => void
}

export function StackTopView2D({ layers, canAdd, onAddLayer }: StackTopView2DProps): JSX.Element {
  const top = layers[layers.length - 1]
  const hasB = layers.includes('B')
  const hasC = layers.includes('C')

  const renderSiteGroup = (
    letter: 'B' | 'C',
    sites: readonly (readonly [number, number])[],
    present: boolean
  ): JSX.Element[] => {
    const clickable = canAdd(letter)
    const isTop = top === letter
    return sites.map(([x, y], idx) => (
      <g
        key={`${letter}-${idx}`}
        className={
          'stack-site' +
          (clickable ? ' is-clickable' : '') +
          (isTop ? ' is-top' : present ? ' is-present' : '')
        }
        onClick={clickable ? () => onAddLayer(letter) : undefined}
        role={clickable ? 'button' : undefined}
        tabIndex={clickable && idx === 0 ? 0 : undefined}
        aria-label={clickable && idx === 0 ? `Aggiungi strato in ${letter}` : undefined}
        onKeyDown={
          clickable && idx === 0
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onAddLayer(letter)
                }
              }
            : undefined
        }
      >
        {(isTop || present) && (
          <circle
            cx={x}
            cy={-y}
            r={0.48}
            className={'stack-ghost stack-ghost-' + letter.toLowerCase()}
          />
        )}
        <circle cx={x} cy={-y} r={0.18} className="stack-site-dot" />
        <text x={x} y={-y} dy="0.06" className="stack-site-label">
          {letter}
        </text>
      </g>
    ))
  }

  return (
    <div className="stack-top2d">
      <svg viewBox="-1.68 -1.58 3.36 3.16" className="stack-top2d-svg" role="img" aria-label={s.views.stackTopAria}>
        {/* sfere dello strato A */}
        {A_CENTERS.map(([x, y], idx) => (
          <g
            key={`a-${idx}`}
            className={canAdd('A') && idx === 0 ? 'stack-a-clickable' : undefined}
            onClick={canAdd('A') && idx === 0 ? () => onAddLayer('A') : undefined}
          >
            <circle
              cx={x}
              cy={-y}
              r={0.495}
              className={'stack-sphere-a' + (top === 'A' && idx === 0 ? ' is-top' : '')}
            />
            {idx === 0 && (
              <text x={x} y={-y} dy="0.06" className="stack-a-label">
                A
              </text>
            )}
          </g>
        ))}

        {/* incavi B e C */}
        {renderSiteGroup('B', B_SITES, hasB)}
        {renderSiteGroup('C', C_SITES, hasC)}
      </svg>
    </div>
  )
}

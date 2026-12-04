/**
 * Galleria compatta dei 7 sistemi cristallini e 14 reticoli di Bravais (dispensa, §7).
 * Mostrata solo quando lo strumento «14 reticoli» è attivo nella vista 1.
 */
import { useState, type JSX } from 'react'
import { validAngleRange, type CrystalSystem } from '../../physics'
import { ToolToggle } from '../../ui/controls'
import type { QuantityId } from '../../ui/theme'
import { BRAVAIS_14_ORDER, type Bravais14Defaults } from './manifest'
import { SectionSlider } from './SectionSlider'
import { strings as s } from './strings'

const SYSTEMS: readonly CrystalSystem[] = ['cubic', 'tetragonal', 'orthorhombic', 'hexagonal', 'trigonal', 'monoclinic', 'triclinic']
const DEG = Math.PI / 180

type SliderKey = 'b' | 'c' | 'alpha' | 'beta' | 'gamma'

export interface Bravais14BarProps {
  readonly selectedId: string
  readonly params: Bravais14Defaults
  readonly showPrimitive: boolean
  readonly highlight: QuantityId | null
  readonly onSelect: (id: string) => void
  readonly onParamChange: (key: keyof Bravais14Defaults, value: number) => void
  readonly onTogglePrimitive: () => void
  readonly onClose: () => void
  readonly onHighlight: (q: QuantityId | null) => void
}

export function Bravais14Bar({
  selectedId,
  params,
  showPrimitive,
  highlight,
  onSelect,
  onParamChange,
  onTogglePrimitive,
  onClose,
  onHighlight
}: Bravais14BarProps): JSX.Element {
  const [hovered, setHovered] = useState<SliderKey | null>(null)
  const current = BRAVAIS_14_ORDER.find((e) => e.id === selectedId) ?? BRAVAIS_14_ORDER[0]
  const sys = current.system
  const trigRange = validAngleRange('trigonal')!
  const monoRange = validAngleRange('monoclinic')!

  const showB = sys === 'orthorhombic' || sys === 'monoclinic' || sys === 'triclinic'
  const showC = sys === 'tetragonal' || sys === 'orthorhombic' || sys === 'hexagonal' || sys === 'monoclinic' || sys === 'triclinic'
  const showAlpha = sys === 'trigonal' || sys === 'triclinic'
  const showBeta = sys === 'monoclinic' || sys === 'triclinic'
  const showGamma = sys === 'triclinic'

  const setHoverFor = (key: SliderKey) => (on: boolean): void => {
    setHovered((prev) => (on ? key : prev === key ? null : prev))
  }

  return (
    <div className="bravais14-box" role="region" aria-label={s.tools.bravais14}>
      <div className="bravais14-head">
        <span className="bravais14-constraint">
          <strong>{s.bravais14.systems[sys]}:</strong> {s.bravais14.constraints[sys]}
        </span>
        <div className="bravais14-actions">
          <ToolToggle pressed={showPrimitive} onToggle={onTogglePrimitive} quantity="a">
            {s.bravais14.showPrimitive}
          </ToolToggle>
          <button type="button" className="crystal3d-btn" onClick={onClose}>
            {s.bravais14.backToMain}
          </button>
        </div>
      </div>

      <div className="bravais14-grid" role="group" aria-label={s.bravais14.systemLabel}>
        {SYSTEMS.map((system) => {
          const entries = BRAVAIS_14_ORDER.filter((e) => e.system === system)
          return (
            <div key={system} className={'bravais14-sys' + (system === sys ? ' is-active' : '')}>
              <span className="bravais14-sys-name">{s.bravais14.systems[system]}</span>
              <div className="bravais14-pills">
                {entries.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    className="bravais14-pill"
                    aria-pressed={entry.id === selectedId}
                    onClick={() => onSelect(entry.id)}
                  >
                    {entry.centering}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {(showB || showC || showAlpha || showBeta || showGamma) && (
        <div className="bravais14-sliders">
          {showB && (
            <SectionSlider
              quantity="a"
              symbol="b/a"
              label={s.bravais14.sliderB}
              value={params.bRatio}
              min={0.6}
              max={1.8}
              step={0.01}
              unit=""
              digits={2}
              active={hovered === 'b' || (hovered === null && highlight === 'a')}
              onChange={(v) => onParamChange('bRatio', v)}
              onHighlight={onHighlight}
              onHover={setHoverFor('b')}
            />
          )}
          {showC && (
            <SectionSlider
              quantity="a"
              symbol="c/a"
              label={s.bravais14.sliderC}
              value={params.cRatio}
              min={0.6}
              max={2.0}
              step={0.01}
              unit=""
              digits={2}
              active={hovered === 'c' || (hovered === null && highlight === 'a')}
              onChange={(v) => onParamChange('cRatio', v)}
              onHighlight={onHighlight}
              onHover={setHoverFor('c')}
            />
          )}
          {showAlpha && (
            <SectionSlider
              symbol="\alpha"
              label={s.bravais14.sliderAlpha}
              value={params.alphaDeg}
              min={sys === 'trigonal' ? Math.round(trigRange.min / DEG) + 30 : 45}
              max={sys === 'trigonal' ? Math.floor(trigRange.max / DEG) - 5 : 135}
              step={1}
              unit="°"
              digits={0}
              active={hovered === 'alpha'}
              onChange={(v) => onParamChange('alphaDeg', v)}
              onHover={setHoverFor('alpha')}
            />
          )}
          {showBeta && (
            <SectionSlider
              symbol="\beta"
              label={s.bravais14.sliderBeta}
              value={params.betaDeg}
              min={sys === 'monoclinic' ? Math.round(monoRange.min / DEG) + 45 : 45}
              max={sys === 'monoclinic' ? Math.round(monoRange.max / DEG) - 45 : 135}
              step={1}
              unit="°"
              digits={0}
              active={hovered === 'beta'}
              onChange={(v) => onParamChange('betaDeg', v)}
              onHover={setHoverFor('beta')}
            />
          )}
          {showGamma && (
            <SectionSlider
              symbol="\gamma"
              label={s.bravais14.sliderGamma}
              value={params.gammaDeg}
              min={45}
              max={135}
              step={1}
              unit="°"
              digits={0}
              active={hovered === 'gamma'}
              onChange={(v) => onParamChange('gammaDeg', v)}
              onHover={setHoverFor('gamma')}
            />
          )}
        </div>
      )}

      <p className="bravais14-note">{s.bravais14.noteUnequal}</p>
    </div>
  )
}

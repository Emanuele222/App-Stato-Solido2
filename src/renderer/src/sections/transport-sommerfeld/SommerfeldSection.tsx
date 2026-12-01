/**
 * Sezione «Trasporto di Sommerfeld» (dispense Riva, cap. 3, §3.5).
 */
import { useMemo, type JSX } from 'react'
import { Panel, ParamSlider, PresetMenu, ToolToggle } from '../../ui/controls'
import { FOLLOW, GLIDE, useTweened } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { RichText, Tex } from '../../ui/tex'
import type { QuantityId } from '../../ui/theme'
import { LiveFormula } from '../../viz/LiveFormula'
import { METAL_OPTIONS, metalById } from '../transport-common/metals'
import { GuidePanel, hoverQuantity, Num, Sci } from '../transport-common/ui'
import { CompareView } from './CompareView'
import { FermiShiftView } from './FermiShiftView'
import { MAIN_FORMULA, SECONDARY_FORMULAS } from './formulas'
import { SOMMERFELD_PARAMS } from './manifest'
import { buildSommerfeldModel, type SommerfeldModel } from './model'
import { useSommerfeldStore } from './store'
import { strings as s } from './strings'
import './sommerfeld.css'

export function SommerfeldSection(): JSX.Element {
  const st = useSommerfeldStore()
  const shown = useTweened(st.params, st.transition === 'glide' ? GLIDE : FOLLOW)
  const metal = metalById(st.metalId)
  const model = useMemo(() => buildSommerfeldModel(shown, metal), [shown, metal])

  const tools = (
    <ToolToggle pressed={st.fieldOn} onToggle={st.toggleField} quantity="Efield" title={s.tools.fieldTitle}>
      {s.tools.fieldOn}
    </ToolToggle>
  )

  const sliderValues = st.transition === 'glide' ? shown : st.params
  const params = (
    <div className="tr-params">
      <PresetMenu
        label={s.presets.label}
        freeLabel={s.presets.free}
        options={METAL_OPTIONS}
        value={st.tauFromMetal ? st.metalId : null}
        onSelect={st.selectMetal}
        note={s.presets.note}
      />
      {SOMMERFELD_PARAMS.map((spec) => (
        <ParamSlider
          key={spec.id}
          quantity={spec.quantity}
          symbol={spec.symbol}
          label={s.params[spec.id]}
          value={sliderValues[spec.id]}
          min={spec.min}
          max={spec.max}
          step={spec.step}
          unit={spec.unit}
          digits={spec.digits}
          active={st.highlight === spec.quantity}
          onChange={(v) => st.setParam(spec.id, v)}
          onHighlight={st.setHighlight}
        />
      ))}
    </div>
  )

  const scene = (
    <>
      <SceneView tag={s.sphereScene.tag} hint={<RichText text={s.sphereScene.hint} />}>
        <FermiShiftView model={model} fieldOn={st.fieldOn} highlight={st.highlight} />
      </SceneView>
      <SceneView tag={s.compareScene.tag} hint={s.compareScene.hint}>
        <CompareView model={model} highlight={st.highlight} />
      </SceneView>
    </>
  )

  const aside = (
    <>
      <Panel title={s.formula.title} className="formula-panel">
        <LiveFormula tex={MAIN_FORMULA} highlight={st.highlight} onHighlight={st.setHighlight} pulse={st.pulse} ariaLabel={s.formula.aria} className="formula-main" />
        <div className="formula-defs">
          {SECONDARY_FORMULAS.map((tex) => (
            <LiveFormula key={tex} tex={tex} display={false} highlight={st.highlight} onHighlight={st.setHighlight} pulse={st.pulse} />
          ))}
        </div>
        <SommerfeldValues model={model} temperatureK={shown.temperatureK} onHighlight={st.setHighlight} />
      </Panel>
      <GuidePanel guide={s.guide} setHighlight={st.setHighlight} />
    </>
  )

  return (
    <SectionLayout chapterTitle={s.chapter} sectionTitle={s.title} toolsLabel={s.toolsLabel} tools={tools} scene={scene} params={params} aside={aside} asideLabel={s.asideLabel} />
  )
}

function SommerfeldValues({
  model,
  temperatureK,
  onHighlight
}: {
  model: SommerfeldModel
  temperatureK: number
  onHighlight: (q: QuantityId | null) => void
}): JSX.Element {
  const v = s.values
  const c = model.rows.find((r) => r.id === 'c')!
  const v2 = model.rows.find((r) => r.id === 'v2')!
  return (
    <dl className="values" onPointerOver={(e) => hoverQuantity(e, onHighlight)} onPointerLeave={() => onHighlight(null)}>
      <dt>{v.shift}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=k}{\delta k}" /> = <Num value={model.shift} digits={0} width={5} />
          {' m⁻¹'}
        </span>
        <span className="sub">
          {' · '}
          <span className="nowrap">
            <Tex tex="\htmlData{q=k}{\delta k}/\htmlData{q=k}{k_F}" /> = <Sci value={model.shiftOverKF} digits={1} width={7} />
          </span>
        </span>
      </dd>

      <dt>{v.drift}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="v_d = \hbar\htmlData{q=k}{\delta k}/m" /> = <Num value={model.driftSpeed * 1e3} digits={2} width={5} />
          {' mm/s'}
        </span>
      </dd>

      <dt>{v.fermi}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=v}{v_F}" /> = <Num value={model.vF / 1e6} digits={2} width={4} />
          {' · 10⁶ m/s'}
        </span>
      </dd>

      <dt>{v.path}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=tau}{\ell} = \htmlData{q=v}{v_F}\htmlData{q=tau}{\tau}" /> = <Num value={model.meanFreePathF * 1e9} digits={1} width={5} />
          {' nm'}
        </span>
      </dd>

      <dt>{v.kappa}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\kappa" /> = <Num value={model.kappa} digits={0} width={5} />
          {' W/(m·K)'}
        </span>
        <span className="sub">{` · a ${Math.round(temperatureK)} K`}</span>
      </dd>

      <dt>{v.lorenz}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="L" /> = <Num value={model.lorenz * 1e8} digits={2} width={4} />
          {' · 10⁻⁸ WΩK⁻²'}
        </span>
        <span className="sub">{' · Drude 1,11'}</span>
      </dd>

      <dt>{v.budget}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="c_D/c_S" /> = <Num value={c.drude / c.sommerfeld} digits={0} width={4} />
        </span>
        <span className="sub">
          {' · '}
          <span className="nowrap">
            <Tex tex="v_F^2/v_{\mathrm{th}}^2" /> = <Num value={v2.sommerfeld / v2.drude} digits={0} width={4} />
          </span>
        </span>
      </dd>
    </dl>
  )
}

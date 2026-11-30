/**
 * Sezione «Effetto Hall» (dispense Riva, cap. 3, §3.2.4 e Tab. 3.1).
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
import { MAIN_FORMULA, SECONDARY_FORMULAS } from './formulas'
import { HallTableView } from './HallTableView'
import { HALL_PARAMS } from './manifest'
import { buildHallModel, type HallModel } from './model'
import { SlabView } from './SlabView'
import { useHallStore } from './store'
import { strings as s } from './strings'
import './hall.css'

export function HallSection(): JSX.Element {
  const st = useHallStore()
  const shown = useTweened(st.params, st.transition === 'glide' ? GLIDE : FOLLOW)
  const metal = metalById(st.metalId)
  const model = useMemo(() => buildHallModel(shown, metal, st.positiveCarriers), [shown, metal, st.positiveCarriers])

  const tools = (
    <>
      <ToolToggle pressed={st.positiveCarriers} onToggle={st.toggleCarriers} title={s.tools.positiveTitle}>
        {s.tools.positive}
      </ToolToggle>
      <ToolToggle pressed={false} onToggle={st.restart} title={s.tools.restartTitle}>
        {s.tools.restart}
      </ToolToggle>
    </>
  )

  const sliderValues = st.transition === 'glide' ? shown : st.params
  const params = (
    <div className="tr-params">
      <PresetMenu label={s.presets.label} freeLabel={s.presets.free} options={METAL_OPTIONS} value={st.metalId} onSelect={st.selectMetal} />
      {HALL_PARAMS.map((spec) => (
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
      <SceneView tag={s.slabScene.tag} hint={s.slabScene.hint}>
        <SlabView params={shown} positive={st.positiveCarriers} resetSeq={st.resetSeq} highlight={st.highlight} />
      </SceneView>
      <SceneView tag={s.tableScene.tag} hint={<RichText text={s.tableScene.hint} />}>
        <HallTableView metalId={st.metalId} highlight={st.highlight} onSelect={st.selectMetal} />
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
        <HallValues model={model} onHighlight={st.setHighlight} />
      </Panel>
      <GuidePanel guide={s.guide} setHighlight={st.setHighlight} />
    </>
  )

  return (
    <SectionLayout chapterTitle={s.chapter} sectionTitle={s.title} toolsLabel={s.toolsLabel} tools={tools} scene={scene} params={params} aside={aside} asideLabel={s.asideLabel} />
  )
}

function HallValues({ model, onHighlight }: { model: HallModel; onHighlight: (q: QuantityId | null) => void }): JSX.Element {
  const v = s.values
  const m = model.metal
  return (
    <dl className="values" onPointerOver={(e) => hoverQuantity(e, onHighlight)} onPointerLeave={() => onHighlight(null)}>
      <dt>{v.metal}</dt>
      <dd>
        <span className="nowrap">
          {m.name}: <Tex tex="\htmlData{q=n}{n}" /> = <Num value={m.densityM3 / 1e28} digits={2} width={5} />
          {' · 10²⁸ m⁻³'}
        </span>
      </dd>

      <dt>{v.theory}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="-1/\htmlData{q=n}{n}e" /> = <Num value={model.rhTheory / 1e-11} digits={2} width={6} />
          {' · 10⁻¹¹ m³/C'}
        </span>
      </dd>

      <dt>{v.measured}</dt>
      <dd>
        {model.rhSolid === null ? (
          <span className="sub">{v.noMeasure}</span>
        ) : (
          <>
            <span className="nowrap">
              <Tex tex="R_H^{\text{sol}}" /> = <Num value={model.rhSolid / 1e-11} digits={2} width={6} />
            </span>
            <span className="sub">
              {' · '}
              <span className="nowrap">
                <Tex tex="R_H^{\text{liq}}" /> = <Num value={(model.rhLiquid ?? 0) / 1e-11} digits={2} width={6} />
              </span>
            </span>
          </>
        )}
      </dd>

      <dt>{v.voltage}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="V_H" /> = <Num value={model.vhTheory / 1e-9} digits={1} width={6} />
          {' nV'}
        </span>
        {model.vhMeasured !== null && (
          <span className="sub">
            {' · misurato '}
            <span className="nowrap">
              <Num value={model.vhMeasured / 1e-9} digits={1} width={6} />
              {' nV'}
            </span>
          </span>
        )}
      </dd>

      <dt>{v.field}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=Efield}{E_y}" /> = <Num value={model.hallField / 1e-6} digits={2} width={6} />
          {' μV/m'}
        </span>
        <span className="sub">
          {' · '}
          <span className="nowrap">
            <Tex tex="\htmlData{q=sigma}{j}" /> = <Sci value={model.currentDensity} digits={1} width={7} />
            {' A/m²'}
          </span>
        </span>
      </dd>

      <dt>{v.angle}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\omega_c\htmlData{q=tau}{\tau}" /> = <Sci value={model.omegaCTau} digits={1} width={7} />
        </span>
      </dd>
    </dl>
  )
}

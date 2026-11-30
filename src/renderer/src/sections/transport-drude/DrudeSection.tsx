/**
 * Sezione «Drude: urti e legge di Ohm» (dispense Riva, cap. 3, §§3.2.1–3.2.2).
 */
import { useEffect, useMemo, useRef, type JSX } from 'react'
import { Panel, ParamSlider, PresetMenu, ToolToggle } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { FOLLOW, GLIDE, useReducedMotion, useTweened } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { RichText, Tex } from '../../ui/tex'
import type { QuantityId } from '../../ui/theme'
import { LiveFormula } from '../../viz/LiveFormula'
import { PlaybackControls } from '../../viz/PlaybackControls'
import { METAL_OPTIONS, metalById } from '../transport-common/metals'
import { GuidePanel, hoverQuantity, Num, Sci } from '../transport-common/ui'
import { DriftView } from './DriftView'
import { ElectronGasView } from './ElectronGasView'
import { MAIN_FORMULA, SECONDARY_FORMULAS } from './formulas'
import { DRUDE_PARAMS, SCENE } from './manifest'
import { buildDrudeModel, type DrudeModel } from './model'
import { DrudeGas } from './simulation'
import { useDrudeStore } from './store'
import { strings as s } from './strings'
import './drude.css'

export function DrudeSection(): JSX.Element {
  const st = useDrudeStore()
  const shown = useTweened(st.params, st.transition === 'glide' ? GLIDE : FOLLOW)
  const metal = metalById(st.metalId)
  const model = useMemo(() => buildDrudeModel(shown, metal, st.fieldOn), [shown, metal, st.fieldOn])
  const reduced = useReducedMotion()
  const running = st.playing && !reduced

  const gasRef = useRef<DrudeGas | null>(null)
  if (!gasRef.current) gasRef.current = new DrudeGas(SCENE.simulated, SCENE.boxWidth, 1)
  const gas = gasRef.current

  // (ri)partenza: gas termalizzato a campo spento, poi un breve rodaggio
  const modelRef = useRef<DrudeModel>(model)
  modelRef.current = model
  useEffect(() => {
    const m = modelRef.current
    gas.reset({ ...m.sim, accelVis: 0 })
    const warm = reduced ? 6 * m.sim.tauVis + 1 : 0.4
    for (let t = 0; t < warm; t += 1 / 60) gas.step(1 / 60, m.sim)
  }, [gas, st.resetSeq, reduced])

  const tools = (
    <>
      <ToolToggle pressed={st.fieldOn} onToggle={st.toggleField} quantity="Efield" title={s.tools.fieldTitle}>
        {s.tools.fieldOn}
      </ToolToggle>
      <PlaybackControls
        playing={st.playing}
        speed={st.speed}
        onTogglePlay={st.togglePlay}
        onSpeedChange={st.setSpeed}
        onReset={st.reset}
        labels={s.playback}
      />
    </>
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
      {DRUDE_PARAMS.map((spec) => (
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

  const fieldMax = DRUDE_PARAMS[1].max
  const scene = (
    <>
      <SceneView tag={s.gasScene.tag} hint={<RichText text={s.gasScene.hint} />}>
        <ElectronGasView
          gas={gas}
          model={model}
          fieldOn={st.fieldOn}
          fieldVm={shown.fieldVm}
          fieldMax={fieldMax}
          running={running}
          speed={st.speed}
          highlight={st.highlight}
        />
      </SceneView>
      <SceneView tag={s.driftScene.tag} hint={<RichText text={s.driftScene.hint} />}>
        <DriftView gas={gas} model={model} fieldVm={shown.fieldVm} running={running} highlight={st.highlight} />
      </SceneView>
    </>
  )

  const aside = (
    <>
      <Panel title={s.formula.title} className="formula-panel">
        <LiveFormula
          tex={MAIN_FORMULA}
          highlight={st.highlight}
          onHighlight={st.setHighlight}
          pulse={st.pulse}
          ariaLabel={s.formula.aria}
          className="formula-main"
        />
        <div className="formula-defs">
          {SECONDARY_FORMULAS.map((tex) => (
            <LiveFormula key={tex} tex={tex} display={false} highlight={st.highlight} onHighlight={st.setHighlight} pulse={st.pulse} />
          ))}
        </div>
        <DrudeValues model={model} fieldVm={shown.fieldVm} onHighlight={st.setHighlight} />
      </Panel>
      <GuidePanel guide={s.guide} setHighlight={st.setHighlight} />
    </>
  )

  return (
    <SectionLayout
      chapterTitle={s.chapter}
      sectionTitle={s.title}
      toolsLabel={s.toolsLabel}
      tools={tools}
      scene={scene}
      params={params}
      aside={aside}
      asideLabel={s.asideLabel}
    />
  )
}

function DrudeValues({
  model,
  fieldVm,
  onHighlight
}: {
  model: DrudeModel
  fieldVm: number
  onHighlight: (q: QuantityId | null) => void
}): JSX.Element {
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

      <dt>{v.drift}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=v}{v_d}" /> = <Num value={model.driftSpeed * 1e3} digits={2} width={5} />
          {' mm/s'}
        </span>
        <span className="sub">
          {' · '}
          <span className="nowrap">
            <Tex tex="\htmlData{q=Efield}{\mathcal{E}}" /> = {formatNumber(fieldVm, 2)}
            {' V/m'}
          </span>
        </span>
      </dd>

      <dt>{v.conductivity}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=sigma}{\sigma}" /> = <Num value={model.conductivity / 1e7} digits={2} width={5} />
          {' · 10⁷ Ω⁻¹m⁻¹'}
        </span>
        <span className="sub">
          {' · '}
          <span className="nowrap">
            <Tex tex="\htmlData{q=sigma}{\rho}" /> = <Num value={model.resistivity * 1e8} digits={2} width={4} />
            {' μΩ·cm'}
          </span>
        </span>
      </dd>

      <dt>{v.current}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=sigma}{j}" /> = <Num value={model.currentDensity / 1e6} digits={1} width={5} />
          {' A/mm²'}
        </span>
      </dd>

      <dt>{v.thermal}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="v_{\mathrm{th}}" /> = <Num value={model.thermalSpeed / 1e5} digits={2} width={4} />
          {' · 10⁵ m/s'}
        </span>
      </dd>

      <dt>{v.path}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=tau}{\ell} = v_{\mathrm{th}}\htmlData{q=tau}{\tau}" /> = <Num value={model.meanFreePath * 1e9} digits={2} width={4} />
          {' nm'}
        </span>
      </dd>

      <dt>{v.ratio}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=v}{v_d}/v_{\mathrm{th}}" /> = <Sci value={model.driftOverThermal} digits={1} width={8} />
        </span>
      </dd>
    </dl>
  )
}

/**
 * Sezione «Gas di Fermi e Fermi–Dirac» (dispense Riva, cap. 3, §§3.3–3.4).
 */
import { useMemo, type JSX } from 'react'
import { Panel, ParamSlider, PresetMenu, ToolToggle } from '../../ui/controls'
import { FOLLOW, GLIDE, useTweened } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { RichText, Tex } from '../../ui/tex'
import type { QuantityId } from '../../ui/theme'
import { LiveFormula } from '../../viz/LiveFormula'
import { METAL_OPTIONS, metalById } from '../transport-common/metals'
import { GuidePanel, hoverQuantity, Num } from '../transport-common/ui'
import { DistributionView } from './DistributionView'
import { MAIN_FORMULA, SECONDARY_FORMULAS } from './formulas'
import { KSpaceView } from './KSpaceView'
import { QUICK_TEMPERATURES, TEMPERATURE_PARAM, type FermiGasMode } from './manifest'
import { buildFermiGasModel, type FermiGasModel } from './model'
import { useFermiGasStore } from './store'
import { strings as s } from './strings'
import './fermi-gas.css'

const MODES: readonly FermiGasMode[] = ['distribution', 'heat']

export function FermiGasSection(): JSX.Element {
  const st = useFermiGasStore()
  const metal = metalById(st.metalId)
  const target = useMemo(() => ({ temperatureK: st.temperatureK, densityM3: metal.densityM3 }), [st.temperatureK, metal.densityM3])
  const shown = useTweened(target, st.transition === 'glide' ? GLIDE : FOLLOW)
  const model = useMemo(
    () => buildFermiGasModel({ ...metal, densityM3: shown.densityM3 }, shown.temperatureK),
    [metal, shown.densityM3, shown.temperatureK]
  )

  const tools = (
    <>
      {MODES.map((mode) => (
        <ToolToggle key={mode} pressed={st.mode === mode} onToggle={() => st.setMode(mode)} quantity={mode === 'heat' ? 'CV' : 'EF'} title={s.modeTitles[mode]}>
          {s.modes[mode]}
        </ToolToggle>
      ))}
    </>
  )

  const params = (
    <div className="tr-params">
      <PresetMenu label={s.presets.label} freeLabel={s.presets.free} options={METAL_OPTIONS} value={st.metalId} onSelect={st.selectMetal} />
      <ParamSlider
        quantity={TEMPERATURE_PARAM.quantity}
        symbol={TEMPERATURE_PARAM.symbol}
        label={s.params.temperatureK}
        value={st.transition === 'glide' ? shown.temperatureK : st.temperatureK}
        min={TEMPERATURE_PARAM.min}
        max={TEMPERATURE_PARAM.max}
        step={TEMPERATURE_PARAM.step}
        unit={TEMPERATURE_PARAM.unit}
        digits={TEMPERATURE_PARAM.digits}
        active={st.highlight === 'T'}
        onChange={(v) => st.setTemperature(v)}
        onHighlight={st.setHighlight}
      />
      <div className="tr-seg" role="group" aria-label={s.quick.label}>
        {QUICK_TEMPERATURES.map((qt) => (
          <button
            key={qt.id}
            type="button"
            className="tr-seg-btn"
            onClick={() => st.setTemperature(qt.kind === 'abs' ? qt.value : qt.value * model.TF, true)}
          >
            {s.quick[qt.id as 'room' | 'tf10' | 'tf4']}
          </button>
        ))}
      </div>
    </div>
  )

  const scene = (
    <>
      <SceneView tag={s.kScene.tag} hint={<RichText text={s.kScene.hint} />}>
        <KSpaceView model={model} highlight={st.highlight} />
      </SceneView>
      <SceneView
        tag={st.mode === 'distribution' ? s.distScene.tag : s.heatScene.tag}
        hint={<RichText text={st.mode === 'distribution' ? s.distScene.hint : s.heatScene.hint} />}
      >
        <DistributionView model={model} mode={st.mode} highlight={st.highlight} />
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
        <FermiValues model={model} onHighlight={st.setHighlight} />
      </Panel>
      <GuidePanel guide={s.guide} setHighlight={st.setHighlight} />
    </>
  )

  return (
    <SectionLayout chapterTitle={s.chapter} sectionTitle={s.title} toolsLabel={s.toolsLabel} tools={tools} scene={scene} params={params} aside={aside} asideLabel={s.asideLabel} />
  )
}

function FermiValues({ model, onHighlight }: { model: FermiGasModel; onHighlight: (q: QuantityId | null) => void }): JSX.Element {
  const v = s.values
  const m = model.metal
  const muShiftMeV = (model.muExact - 1) * model.EF * 1e3
  const muShiftSMeV = (model.muSommerfeld - 1) * model.EF * 1e3
  return (
    <dl className="values" onPointerOver={(e) => hoverQuantity(e, onHighlight)} onPointerLeave={() => onHighlight(null)}>
      <dt>{v.metal}</dt>
      <dd>
        <span className="nowrap">
          {m.name}: <Tex tex="\htmlData{q=n}{n}" /> = <Num value={m.densityM3 / 1e28} digits={2} width={5} />
          {' · 10²⁸ m⁻³'}
        </span>
      </dd>

      <dt>{v.fermi}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=k}{k_F}" /> = <Num value={model.kF * 1e-10} digits={2} width={4} />
          {' Å⁻¹'}
        </span>
      </dd>

      <dt>{v.energy}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=EF}{E_F}" /> = <Num value={model.EF} digits={2} width={5} />
          {' eV'}
        </span>
        <span className="sub">
          {' · '}
          <span className="nowrap">
            <Tex tex="T_F" /> = <Num value={model.TF / 1e4} digits={2} width={5} />
            {' · 10⁴ K'}
          </span>
        </span>
      </dd>

      <dt>{v.speed}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=v}{v_F}" /> = <Num value={model.vF / 1e6} digits={2} width={4} />
          {' · 10⁶ m/s'}
        </span>
      </dd>

      <dt>{v.thermal}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="k_B\htmlData{q=T}{T}" /> = <Num value={model.kTEv * 1e3} digits={1} width={6} />
          {' meV'}
        </span>
        <span className="sub">
          {' · '}
          <span className="nowrap">
            <Tex tex="k_B\htmlData{q=T}{T}/\htmlData{q=EF}{E_F}" /> = <Num value={model.t} digits={4} width={6} />
          </span>
        </span>
      </dd>

      <dt>{v.mu}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=EF}{\mu} - \htmlData{q=EF}{E_F}" /> = <Num value={muShiftMeV} digits={muShiftMeV > -10 ? 3 : 1} width={8} />
          {' meV'}
        </span>
        <span className="sub">
          {' · Sommerfeld '}
          <span className="nowrap">
            <Num value={muShiftSMeV} digits={muShiftSMeV > -10 ? 3 : 1} width={8} />
            {' meV'}
          </span>
        </span>
      </dd>

      <dt>{v.energyPer}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="U/N" /> = <Num value={model.energyPerElectron * model.EF} digits={3} width={6} />
          {' eV'}
        </span>
        <span className="sub">{' · ⅗E_F a T = 0'}</span>
      </dd>

      <dt>{v.heat}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=CV}{C_{\mathrm{el}}}/Nk_B" /> = <Num value={model.heatCapacityExact} digits={4} width={6} />
        </span>
        <span className="sub">{' · Drude 1,5'}</span>
      </dd>

      <dt>{v.gamma}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=CV}{\gamma}" /> = <Num value={model.gammaFree} digits={3} width={5} />
          {' mJ/(mol·K²)'}
        </span>
        <span className="sub">
          {' · misurato '}
          <Num value={m.gammaExpMJ} digits={3} width={5} />
          {' · '}
          <span className="nowrap">
            <Tex tex="m^*/m" /> = <Num value={m.gammaExpMJ / model.gammaFree} digits={2} width={4} />
          </span>
        </span>
      </dd>
    </dl>
  )
}

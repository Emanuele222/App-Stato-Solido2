/**
 * Sezione «Fattore di struttura e diffrattogramma di polvere»
 * (dispensa «Struttura cristallina» §14).
 *
 * Vista 1 — «Diffrattogramma di polvere»: bastoncini I(2θ) + tabella di indicizzazione.
 * Vista 2 — «Fasori»: somma testa-coda f_j e^{−iG·r_j}, vista laterale BCC (100)/(200), casi diamante.
 * Strumento — «Fattore di forma»: f(sin θ/λ) per Al (da figura fino a 0,8 Å⁻¹) e H (analitico).
 */
import { useMemo, type JSX, type PointerEvent } from 'react'
import { Panel, PresetMenu, ToolToggle } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { GuidePanel } from '../../ui/GuidePanel'
import { FOLLOW, GLIDE, useTweened } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { RichText, Tex } from '../../ui/tex'
import { isQuantityId, type QuantityId } from '../../ui/theme'
import { LiveFormula } from '../../viz/LiveFormula'
import { FormFactorTool } from './FormFactorTool'
import {
  CUBIC_DEFS,
  FORM_FACTOR_DEF,
  HCP_DEFS,
  HYDROGEN_FORM_FACTOR_DEF,
  MAIN_FORMULA,
  selectedPeakFormulaTex,
  texNum
} from './formulas'
import { LAMBDA_OPTIONS, PARAMS, SECTION_PRESETS, STRUCTURE_OPTIONS, type LambdaPresetId, type PresetId, type StructureKind } from './manifest'
import {
  buildVista2PeakList,
  computePhasorModel,
  computePowderModel,
  formatFamiliesTex,
  structureMeta
} from './model'
import { PhasorView } from './PhasorView'
import { PowderView } from './PowderView'
import { SectionSlider } from './SectionSlider'
import { useStructureFactorStore } from './store'
import { strings as s } from './strings'
import './recip-structure-factor.css'

const PRESET_OPTIONS = SECTION_PRESETS.map((p) => ({ id: p.id, label: p.label }))
const STRUCTURE_MENU_OPTIONS = STRUCTURE_OPTIONS.map((o) => ({ id: o.id, label: o.label }))
const LAMBDA_MENU_OPTIONS = LAMBDA_OPTIONS.map((l) => ({ id: l.id, label: l.label }))

function hoverQuantity(e: PointerEvent, setHighlight: (q: QuantityId | null) => void): void {
  const term = (e.target as Element).closest?.('[data-q]')
  const q = term?.getAttribute('data-q')
  setHighlight(isQuantityId(q) ? q : null)
}

export function StructureFactorSection(): JSX.Element {
  const st = useStructureFactorStore()
  const setHighlight = st.setHighlight

  // Transizione morbida sui parametri continui (rispetta prefers-reduced-motion)
  const targetNums = useMemo(() => ({ a: st.a, c: st.c, fRatio: st.fRatio }), [st.a, st.c, st.fRatio])
  const shown = useTweened(targetNums, st.transition === 'glide' ? GLIDE : FOLLOW)

  const powderModel = useMemo(
    () =>
      computePowderModel({
        structureKind: st.structure,
        a: shown.a,
        c: shown.c,
        presetId: st.presetId,
        fRatio: shown.fRatio,
        lambdaId: st.lambdaId,
        showKbeta: st.showKbeta,
        showExtinct: st.showExtinct,
        useFormFactor: st.useFormFactor
      }),
    [st.structure, shown.a, shown.c, st.presetId, shown.fRatio, st.lambdaId, st.showKbeta, st.showExtinct, st.useFormFactor]
  )

  const lamOption = LAMBDA_OPTIONS.find((l) => l.id === st.lambdaId) ?? LAMBDA_OPTIONS[0]
  const vista2Choices = useMemo(
    () => buildVista2PeakList(powderModel.structure, lamOption.lambda, powderModel.ff.spec),
    [powderModel.structure, lamOption.lambda, powderModel.ff.spec]
  )

  const activeVista2Choice = useMemo(
    () => vista2Choices.find((c) => c.fKey === st.selectedFamilyKey) ?? vista2Choices[0],
    [vista2Choices, st.selectedFamilyKey]
  )
  const activeHkl = activeVista2Choice?.hkl ?? [1, 1, 1]

  const phasorModel = useMemo(
    () => computePhasorModel(powderModel.structure, activeHkl, powderModel.ff),
    [powderModel.structure, activeHkl, powderModel.ff]
  )

  const selectedKa = useMemo(
    () => powderModel.kaPeaks.find((p) => p.fKey === st.selectedFamilyKey) ?? powderModel.kaPeaks[0] ?? null,
    [powderModel.kaPeaks, st.selectedFamilyKey]
  )

  const structInfo = structureMeta(st.structure)
  const sliderValues = st.transition === 'glide' ? shown : targetNums
  const aDigits = st.presetId === 'al' ? 4 : PARAMS.a.digits

  const presetNote = st.presetId ? s.presetNotes[st.presetId] : undefined

  // ── Barra degli strumenti ──
  const tools = (
    <>
      <div className="sf-seg" role="group" aria-label={s.views.group}>
        <ToolToggle pressed={st.view === 'powder'} onToggle={() => st.setView('powder')}>
          {s.views.powderButton}
        </ToolToggle>
        <ToolToggle pressed={st.view === 'phasors'} onToggle={() => st.setView('phasors')}>
          {s.views.phasorsButton}
        </ToolToggle>
      </div>
      <ToolToggle
        pressed={st.showFormFactorTool}
        onToggle={st.toggleFormFactorTool}
        quantity="fj"
        title={s.views.formFactorToolTitle}
      >
        {s.views.formFactorTool}
      </ToolToggle>
    </>
  )

  // ── Parametri sotto la scena ──
  const params = (
    <>
      <PresetMenu
        label={s.params.presetLabel}
        freeLabel={s.params.presetFree}
        options={PRESET_OPTIONS}
        value={st.presetId}
        onSelect={(id) => st.selectPreset((id as PresetId | null) ?? null)}
        note={presetNote}
      />
      <PresetMenu
        label={s.params.structureLabel}
        freeLabel={s.params.structureFree}
        options={STRUCTURE_MENU_OPTIONS}
        value={st.structure}
        onSelect={(id) => id && st.setStructure(id as StructureKind)}
      />
      <PresetMenu
        label={s.params.lambdaLabel}
        freeLabel={s.params.lambdaFree}
        options={LAMBDA_MENU_OPTIONS}
        value={st.lambdaId}
        onSelect={(id) => id && st.setLambdaId(id as LambdaPresetId)}
      />
      <SectionSlider
        quantity={PARAMS.a.quantity}
        symbol={PARAMS.a.symbol}
        label={s.params.aLabel}
        value={sliderValues.a}
        min={PARAMS.a.min}
        max={PARAMS.a.max}
        step={PARAMS.a.step}
        keyStep={PARAMS.a.keyStep}
        unit={PARAMS.a.unit}
        digits={aDigits}
        active={st.highlight === 'a'}
        onChange={st.setA}
        onHighlight={setHighlight}
      />
      {structInfo.hasC && (
        <SectionSlider
          symbol={PARAMS.c.symbol}
          label={s.params.cLabel}
          value={sliderValues.c}
          min={PARAMS.c.min}
          max={PARAMS.c.max}
          step={PARAMS.c.step}
          keyStep={PARAMS.c.keyStep}
          unit={PARAMS.c.unit}
          digits={PARAMS.c.digits}
          onChange={st.setC}
        />
      )}
      {structInfo.isBinary && (
        <SectionSlider
          quantity={PARAMS.fRatio.quantity}
          symbol={PARAMS.fRatio.symbol}
          label={s.params.fRatioLabel}
          value={sliderValues.fRatio}
          min={PARAMS.fRatio.min}
          max={PARAMS.fRatio.max}
          step={PARAMS.fRatio.step}
          keyStep={PARAMS.fRatio.keyStep}
          unit={PARAMS.fRatio.unit}
          digits={PARAMS.fRatio.digits}
          active={st.highlight === 'fj'}
          onChange={st.setFRatio}
          onHighlight={setHighlight}
        />
      )}
      <div className="sf-toggles">
        <ToolToggle
          pressed={st.showKbeta}
          onToggle={st.toggleKbeta}
          title={s.params.showKbetaTitle}
        >
          {s.params.showKbeta}
        </ToolToggle>
        <ToolToggle
          pressed={st.showExtinct}
          onToggle={st.toggleExtinct}
          title={s.params.showExtinctTitle}
        >
          {s.params.showExtinct}
        </ToolToggle>
        <ToolToggle
          pressed={st.useFormFactor}
          onToggle={st.toggleFormFactor}
          quantity="fj"
          title={s.params.useFormFactorTitle}
        >
          {s.params.useFormFactor}
        </ToolToggle>
      </div>
    </>
  )

  // ── Scena centrale ──
  const scene = (
    <div className={'sf-scene' + (st.showFormFactorTool ? ' has-tool' : '')}>
      {st.view === 'powder' ? (
        <SceneView tag={s.views.powder} hint={s.powder.hint} className="sf-view-main">
          <PowderView
            model={powderModel}
            selectedFamilyKey={st.selectedFamilyKey}
            hoveredPeakId={st.hoveredPeakId}
            showKbeta={st.showKbeta}
            showExtinct={st.showExtinct}
            useFormFactor={st.useFormFactor}
            highlight={st.highlight}
            onSelectFamily={st.selectPeakByFamily}
            onOpenPhasors={st.openPhasorsForFamily}
            onHoverPeak={st.setHoveredPeakId}
            onSwitchToAl={() => {
              st.selectPreset('al')
              if (!st.useFormFactor) st.toggleFormFactor()
            }}
          />
        </SceneView>
      ) : (
        <SceneView
          tag={s.views.phasors}
          hint={<RichText text={s.phasors.hint} />}
          className="sf-view-main"
        >
          <PhasorView
            model={phasorModel}
            choices={vista2Choices}
            selectedFamilyKey={st.selectedFamilyKey}
            onSelectFamily={st.selectPeakByFamily}
          />
        </SceneView>
      )}

      {st.showFormFactorTool && (
        <SceneView
          tag={s.formFactor.tag}
          hint={s.formFactor.hint}
          className="sf-view-tool"
        >
          <FormFactorTool
            aAl={st.presetId === 'al' ? st.a : 4.05}
            lambda={lamOption.lambda}
            normalized={st.formFactorNorm}
            onToggleNormalized={st.toggleFormFactorNorm}
          />
        </SceneView>
      )}
    </div>
  )

  // ── Colonna destra: Formula viva + valori + Guida ──
  const activePeakForFormula = selectedKa
  const memberTex = activePeakForFormula
    ? selectedPeakFormulaTex({
        hklTex: formatFamiliesTex(activePeakForFormula.families),
        twoThetaStr: formatNumber(activePeakForFormula.twoThetaDeg, 2),
        sin2Str: formatNumber(activePeakForFormula.sin2Theta, 4),
        abs2FormulaTex: phasorModel.abs2Tex
      })
    : []

  const defs = [
    ...(st.structure === 'hcp' ? HCP_DEFS : CUBIC_DEFS),
    ...(st.showFormFactorTool || st.useFormFactor ? [FORM_FACTOR_DEF, HYDROGEN_FORM_FACTOR_DEF] : [])
  ]

  const isWeak = phasorModel.status === 'weak'
  const isKclOrCsi = st.presetId === 'kcl' || st.presetId === 'csi'

  const aside = (
    <>
      <Panel title={s.formula.title} className="formula-panel sf-formula-panel">
        <LiveFormula
          tex={MAIN_FORMULA}
          highlight={st.highlight}
          onHighlight={setHighlight}
          pulse={st.pulse}
          ariaLabel={s.formula.aria}
          className="formula-main"
        />
        {memberTex.length > 0 && (
          <div className="sf-members">
            {memberTex.map((tex, idx) => (
              <LiveFormula key={idx} tex={tex} display={false} highlight={st.highlight} onHighlight={setHighlight} />
            ))}
          </div>
        )}
        <div className="formula-defs">
          {defs.map((tex) => (
            <LiveFormula key={tex} tex={tex} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
          ))}
        </div>

        <dl
          className="values sf-values"
          onPointerOver={(e) => hoverQuantity(e, setHighlight)}
          onPointerLeave={() => setHighlight(null)}
        >
          <dt>{s.values.structure}</dt>
          <dd>
            {structInfo.label} · a = {formatNumber(st.a, aDigits)}&nbsp;Å
            {structInfo.hasC && <>, c = {formatNumber(st.c, 2)}&nbsp;Å</>}
          </dd>

          <dt>{s.values.wavelength}</dt>
          <dd>{lamOption.shortLabel}</dd>

          {activePeakForFormula && (
            <>
              <dt>{s.values.peak}</dt>
              <dd className="sf-wrap">
                <span className="nowrap">{activePeakForFormula.hklParen}</span>
                <span className="sub nowrap">· 2θ = {formatNumber(activePeakForFormula.twoThetaDeg, 2)}°</span>
                <span className="sub nowrap">· d = {formatNumber(activePeakForFormula.d, 3)}&nbsp;Å</span>
                {activePeakForFormula.n !== null && <span className="sub nowrap">· N = {activePeakForFormula.n}</span>}
              </dd>

              <dt>{s.values.structureFactor}</dt>
              <dd>
                {activePeakForFormula.outOfFigure ? (
                  <span className="sub">{s.formula.outOfFigureVal}</span>
                ) : (
                  <>
                    <span className="nowrap">
                      <Tex tex={`|S_{\\mathbf{G}}|^2 = ${texNum(formatNumber(phasorModel.sf.abs2, 2))}`} />{' '}
                      <span className="sub">
                        (<RichText text={phasorModel.symbolicAbs2} />)
                      </span>
                    </span>
                    {isWeak && (
                      <span className="sub sf-block">
                        <RichText text={s.values.weakRule} />
                      </span>
                    )}
                    {isKclOrCsi && (
                      <span className="sub sf-block">
                        <RichText text={s.values.kclCsiRule} />
                      </span>
                    )}
                  </>
                )}
              </dd>

              <dt>{s.values.intensity}</dt>
              <dd>
                {activePeakForFormula.outOfFigure ? (
                  <span className="sub">{s.formula.outOfFigureVal}</span>
                ) : (
                  <span className="nowrap">
                    {formatNumber(activePeakForFormula.intensity, 1)}{' '}
                    <span className="sub">(m = {activePeakForFormula.multiplicity})</span>
                  </span>
                )}
              </dd>
            </>
          )}

          {(st.presetId === 'nacl' || st.structure === 'nacl') && (
            <>
              <dt>Precisione</dt>
              <dd className="sub">
                <RichText text={s.values.naclPrecision} />
              </dd>
            </>
          )}
        </dl>
      </Panel>
      <GuidePanel guide={s.guide} onHighlight={setHighlight} highlight={st.highlight} />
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

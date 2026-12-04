/**
 * Sezione «Laue ed Ewald» (dispensa «Struttura cristallina» §13, r. 2048–2309, r. 2391–2448).
 *
 * Vista 1 «Costruzione di Ewald»: spazio reciproco 2D ruotabile, vettore k che termina in O,
 * cerchio di Ewald (raggio 2π/λ centrato in −k) e cerchio limite |G| ≤ 4π/λ, nelle tre
 * modalità Monocromatico, Laue policromatico e Polveri.
 * Vista 2 «Somma reticolare»: catena di N atomi con barre di fase e^{-inKa}, poligono dei
 * fasori e curva sin²(NKa/2)/sin²(Ka/2).
 */
import { useCallback, useMemo, type JSX, type PointerEvent } from 'react'
import { isQuantityId, type QuantityId } from '../../ui/theme'
import { Panel, ParamSlider, PresetMenu, ToolToggle } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { GuidePanel } from '../../ui/GuidePanel'
import { FOLLOW, GLIDE, useTweened } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { Tex } from '../../ui/tex'
import type { Vec2 } from '../../physics'
import { LiveFormula } from '../../viz/LiveFormula'
import { EwaldView } from './EwaldView'
import { LatticeSumView } from './LatticeSumView'
import { SectionSlider } from './SectionSlider'
import { DEFS_EWALD, DEFS_LAUE, DEFS_SUM, FORMULA_EWALD, FORMULA_SUM, TEX } from './formulas'
import {
  ANGLE_PARAM,
  A_PARAM,
  INCIDENT_ANGLE_DEG,
  KG_PARAM,
  KG_PRESETS,
  LAMBDA_PARAM,
  LAMBDA_PRESETS,
  LAUE_MAX_PARAM,
  LAUE_MIN_PARAM,
  N_PARAM,
  POWDER_INCIDENT_ANGLE_DEG,
  PRESETS_2D,
  type EwaldMode,
  type Lattice2DId
} from './manifest'
import {
  buildEwaldModel,
  buildLatticeSumModel,
  crystalRotationForReflection,
  formatHk,
  type EwaldModel,
  type LatticeSumModel
} from './model'
import { useRecipEwaldStore } from './store'
import { strings as s } from './strings'
import './recip-ewald.css'

const LATTICE_OPTIONS = PRESETS_2D.map((p) => ({ id: p.id, label: p.label }))
const LAMBDA_OPTIONS = LAMBDA_PRESETS.map((p) => ({ id: p.id, label: p.label }))
const MODE_OPTIONS: readonly { readonly id: EwaldMode; readonly label: string }[] = [
  { id: 'mono', label: s.modes.mono },
  { id: 'laue', label: s.modes.laue },
  { id: 'powder', label: s.modes.powder }
]

const texNum = (x: number, digits: number): string =>
  formatNumber(x, digits).replace(/,/g, '{,}').replace(/−/g, '-')

function hoverQuantity(e: PointerEvent, setHighlight: (q: QuantityId | null) => void): void {
  const term = (e.target as Element).closest?.('[data-q]')
  const q = term?.getAttribute('data-q')
  setHighlight(isQuantityId(q) ? q : null)
}

export function EwaldSection(): JSX.Element {
  const st = useRecipEwaldStore()
  const setHighlight = st.setHighlight
  const preset = PRESETS_2D.find((p) => p.id === st.latticeKind) ?? PRESETS_2D[0]

  const animTargets = useMemo(
    () => ({
      a: st.a,
      ratio: preset.ratio,
      phiDeg: preset.phiDeg,
      lambda: st.lambda,
      lambdaMin: st.lambdaMin,
      lambdaMax: st.lambdaMax,
      angleDeg: st.angleDeg,
      kg: st.kg,
      n: st.nAtoms
    }),
    [st.a, preset.ratio, preset.phiDeg, st.lambda, st.lambdaMin, st.lambdaMax, st.angleDeg, st.kg, st.nAtoms]
  )
  const shown = useTweened(animTargets, st.transition === 'glide' ? GLIDE : FOLLOW)

  const ewaldShown = useMemo(
    () =>
      buildEwaldModel({
        mode: st.mode,
        latticeKind: st.latticeKind,
        a: shown.a,
        ratio: shown.ratio,
        phiDeg: shown.phiDeg,
        lambda: shown.lambda,
        lambdaMin: shown.lambdaMin,
        lambdaMax: shown.lambdaMax,
        crystalRotationDeg: shown.angleDeg
      }),
    [st.mode, st.latticeKind, shown.a, shown.ratio, shown.phiDeg, shown.lambda, shown.lambdaMin, shown.lambdaMax, shown.angleDeg]
  )

  const ewaldTarget = useMemo(
    () =>
      buildEwaldModel({
        mode: st.mode,
        latticeKind: st.latticeKind,
        a: st.a,
        lambda: st.lambda,
        lambdaMin: st.lambdaMin,
        lambdaMax: st.lambdaMax,
        crystalRotationDeg: st.angleDeg
      }),
    [st.mode, st.latticeKind, st.a, st.lambda, st.lambdaMin, st.lambdaMax, st.angleDeg]
  )

  const sumTarget = useMemo(() => buildLatticeSumModel(st.nAtoms, st.kg), [st.nAtoms, st.kg])

  const onPickPoint = useCallback((hk: Vec2) => {
    const cur = useRecipEwaldStore.getState()
    const target = buildEwaldModel({
      mode: cur.mode,
      latticeKind: cur.latticeKind,
      a: cur.a,
      lambda: cur.lambda,
      lambdaMin: cur.lambdaMin,
      lambdaMax: cur.lambdaMax,
      crystalRotationDeg: cur.angleDeg
    })
    const incDeg = cur.mode === 'powder' ? POWDER_INCIDENT_ANGLE_DEG : INCIDENT_ANGLE_DEG
    const rot = crystalRotationForReflection(target.recipUnrotated, hk, cur.lambda, incDeg, cur.angleDeg)
    if (rot !== null) cur.goToAngle(rot, `${hk[0]},${hk[1]}`)
  }, [])

  const onPickKg = useCallback((kgVal: number, glide?: boolean) => {
    useRecipEwaldStore.getState().setKg(kgVal, glide ? 'glide' : 'follow')
  }, [])

  const isEwald = st.view === 'ewald'
  const lambdaPresetId = LAMBDA_PRESETS.find((l) => Math.abs(l.lambda - st.lambda) < 1e-4)?.id ?? null
  const kgPresets = useMemo(
    () => KG_PRESETS.map((p) => ({ id: p.id, label: p.label, val: p.valueForN(st.nAtoms) })),
    [st.nAtoms]
  )
  const kgPresetId = kgPresets.find((p) => Math.abs(p.val - st.kg) < 0.005)?.id ?? null

  // ── barra degli strumenti ──
  const tools = (
    <div className="ew-seg" role="group" aria-label={s.views.group}>
      <ToolToggle pressed={isEwald} onToggle={() => st.setView('ewald')}>
        {s.views.ewald}
      </ToolToggle>
      <ToolToggle pressed={!isEwald} onToggle={() => st.setView('sum')}>
        {s.views.sum}
      </ToolToggle>
    </div>
  )

  // ── parametri ──
  const params = isEwald ? (
    <>
      <PresetMenu
        label={s.params.latticeLabel}
        freeLabel={s.params.latticeFree}
        options={LATTICE_OPTIONS}
        value={st.latticeKind}
        onSelect={(id) => id && st.selectLattice(id as Lattice2DId)}
      />
      <div className="preset ew-mode-menu">
        <label htmlFor="ew-mode-select">{s.modes.label}</label>
        <select
          id="ew-mode-select"
          value={st.mode}
          onChange={(e) => st.setMode(e.currentTarget.value as EwaldMode)}
        >
          {MODE_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      {st.mode !== 'laue' && (
        <PresetMenu
          label={s.params.lambdaPresetLabel}
          freeLabel={s.params.lambdaPresetFree}
          options={LAMBDA_OPTIONS}
          value={lambdaPresetId}
          onSelect={st.selectLambdaPreset}
        />
      )}
      <ParamSlider
        quantity="a"
        symbol="a"
        label={s.params.aLabel}
        value={st.a}
        min={A_PARAM.min}
        max={A_PARAM.max}
        step={A_PARAM.step}
        unit="Å"
        digits={A_PARAM.digits}
        active={st.highlight === 'a'}
        onChange={st.setA}
        onHighlight={setHighlight}
      />
      {st.mode !== 'laue' ? (
        <SectionSlider
          quantity="lambda"
          symbol="\lambda"
          label={s.params.lambdaLabel}
          value={st.lambda}
          min={LAMBDA_PARAM.min}
          max={LAMBDA_PARAM.max}
          step={LAMBDA_PARAM.step}
          keyStep={LAMBDA_PARAM.keyStep}
          unit="Å"
          digits={LAMBDA_PARAM.digits}
          active={st.highlight === 'lambda'}
          onChange={st.setLambda}
          onHighlight={setHighlight}
        />
      ) : (
        <>
          <SectionSlider
            quantity="lambda"
            symbol="\lambda_{\min}"
            label={s.params.lambdaMinLabel}
            value={st.lambdaMin}
            min={LAUE_MIN_PARAM.min}
            max={LAUE_MIN_PARAM.max}
            step={LAUE_MIN_PARAM.step}
            unit="Å"
            digits={LAUE_MIN_PARAM.digits}
            active={st.highlight === 'lambda'}
            onChange={st.setLambdaMin}
            onHighlight={setHighlight}
          />
          <SectionSlider
            quantity="lambda"
            symbol="\lambda_{\max}"
            label={s.params.lambdaMaxLabel}
            value={st.lambdaMax}
            min={LAUE_MAX_PARAM.min}
            max={LAUE_MAX_PARAM.max}
            step={LAUE_MAX_PARAM.step}
            unit="Å"
            digits={LAUE_MAX_PARAM.digits}
            active={st.highlight === 'lambda'}
            onChange={st.setLambdaMax}
            onHighlight={setHighlight}
          />
        </>
      )}
      {st.mode !== 'powder' && (
        <SectionSlider
          symbol={s.params.angleSymbol}
          label={s.params.angleLabel}
          value={st.angleDeg}
          min={ANGLE_PARAM.min}
          max={ANGLE_PARAM.max}
          step={ANGLE_PARAM.step}
          unit="°"
          digits={ANGLE_PARAM.digits}
          onChange={st.setAngle}
        />
      )}
    </>
  ) : (
    <>
      <PresetMenu
        label={s.params.kgPresetLabel}
        freeLabel={s.params.kgPresetFree}
        options={kgPresets.map((p) => ({ id: p.id, label: p.label }))}
        value={kgPresetId}
        onSelect={st.selectKgPreset}
      />
      <SectionSlider
        symbol={s.params.kgSymbol}
        label={s.params.kgLabel}
        value={st.kg}
        min={KG_PARAM.min}
        max={KG_PARAM.max}
        step={KG_PARAM.step}
        unit=""
        digits={KG_PARAM.digits}
        onChange={(v) => st.setKg(v, 'follow')}
      />
      <SectionSlider
        symbol={s.params.nSymbol}
        label={s.params.nLabel}
        value={st.nAtoms}
        min={N_PARAM.min}
        max={N_PARAM.max}
        step={N_PARAM.step}
        unit=""
        digits={N_PARAM.digits}
        onChange={st.setNAtoms}
      />
    </>
  )

  // ── scena ──
  const ewaldChip = buildEwaldChip(ewaldTarget, st.selectedId)
  const ewaldHint =
    st.mode === 'mono'
      ? s.ewaldView.hintMono
      : st.mode === 'laue'
        ? s.ewaldView.hintLaue
        : s.ewaldView.hintPowder

  const sumChip = sumTarget.aligned
    ? s.sumView.chipAligned(sumTarget.n, formatNumber(sumTarget.kg, 2), formatNumber(sumTarget.intensity, 2))
    : sumTarget.cancelled
      ? s.sumView.chipCancelled(sumTarget.n, formatNumber(sumTarget.kg, 2), formatNumber(sumTarget.intensity, 2))
      : s.sumView.chipGeneric(
          sumTarget.n,
          formatNumber(sumTarget.kg, 2),
          formatNumber(sumTarget.intensity, 2),
          formatNumber(sumTarget.normalizedIntensity, 3)
        )

  const scene = isEwald ? (
    <div className="ew-scene">
      <SceneView tag={s.ewaldView.tag} hint={ewaldHint}>
        <div className="ew-stage">
          <div className={'ew-chip num' + (ewaldChip.lit ? ' is-lit' : '')} aria-live="polite">
            <span className="ew-chip-main">{ewaldChip.text}</span>
          </div>
          <div className="ew-canvas-wrap">
            <EwaldView
              model={ewaldShown}
              selectedId={st.selectedId}
              highlight={st.highlight}
              onPickPoint={onPickPoint}
              onSelectReflection={st.selectReflection}
            />
          </div>
        </div>
      </SceneView>
    </div>
  ) : (
    <div className="ew-scene">
      <SceneView tag={s.sumView.tag} hint={s.sumView.hint}>
        <div className="ew-stage">
          <div className={'ew-chip num' + (sumTarget.aligned ? ' is-lit' : '')} aria-live="polite">
            <span className="ew-chip-main">{sumChip}</span>
          </div>
          <div className="ew-canvas-wrap">
            <LatticeSumView
              kg={shown.kg}
              nShown={shown.n}
              nTarget={st.nAtoms}
              onPickKg={onPickKg}
            />
          </div>
        </div>
      </SceneView>
    </div>
  )

  // ── colonna destra ──
  const ewaldDefs = st.mode === 'laue' ? DEFS_LAUE : DEFS_EWALD
  const aside = (
    <>
      <Panel title={s.formula.title} className="formula-panel ew-formula-panel">
        <LiveFormula
          tex={isEwald ? FORMULA_EWALD : FORMULA_SUM}
          highlight={st.highlight}
          onHighlight={setHighlight}
          pulse={st.pulse}
          ariaLabel={isEwald ? s.formula.ariaEwald : s.formula.ariaSum}
          className="formula-main"
        />
        <div className="formula-defs">
          {(isEwald ? ewaldDefs : DEFS_SUM).map((tex) => (
            <LiveFormula key={tex} tex={tex} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
          ))}
        </div>
        {isEwald ? (
          <EwaldValues model={ewaldTarget} selectedId={st.selectedId} onSelectReflection={st.selectReflection} onHighlight={setHighlight} />
        ) : (
          <SumValues model={sumTarget} onHighlight={setHighlight} />
        )}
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

function buildEwaldChip(m: EwaldModel, selectedId: string | null): { readonly text: string; readonly lit: boolean } {
  if (m.beyondBraggLimit) {
    const lam = m.mode === 'laue' ? m.lambdaMin : m.lambda
    return { text: s.ewaldView.chipNoLimit(formatNumber(lam, m.mode === 'laue' ? 2 : 4), formatNumber(2 * m.dMax, 2)), lit: false }
  }
  if (m.mode === 'mono') {
    if (m.monoReflections.length === 0) return { text: s.ewaldView.chipMonoNone, lit: false }
    const sel = m.monoReflections.find((x) => x.id === selectedId) ?? m.monoReflections[0]
    const txt =
      m.monoReflections.length === 1
        ? s.ewaldView.chipMonoOne(formatHk(sel.hk), formatNumber(sel.d, 3), formatNumber(sel.twoThetaDeg, 2))
        : s.ewaldView.chipMonoMany(m.monoReflections.length, formatHk(sel.hk), formatNumber(sel.d, 3), formatNumber(sel.twoThetaDeg, 2))
    return { text: txt, lit: true }
  }
  if (m.mode === 'laue') {
    if (m.laueReflections.length === 0) return { text: s.ewaldView.chipLaueNone, lit: false }
    const sel = m.laueReflections.find((x) => x.id === selectedId) ?? m.laueReflections[0]
    return {
      text: s.ewaldView.chipLaueMany(m.laueReflections.length, formatHk(sel.hk), formatNumber(sel.lambda, 3), formatNumber(sel.twoThetaDeg, 2)),
      lit: true
    }
  }
  if (m.powderRings.length === 0) return { text: s.ewaldView.chipPowderNone, lit: false }
  const sel = m.powderRings.find((x) => x.id === selectedId) ?? m.powderRings[0]
  return {
    text: s.ewaldView.chipPowderMany(m.powderRings.length, formatHk(sel.hk), formatNumber(sel.d, 3), formatNumber(sel.twoThetaDeg, 2)),
    lit: true
  }
}

function EwaldValues({
  model,
  selectedId,
  onSelectReflection,
  onHighlight
}: {
  model: EwaldModel
  selectedId: string | null
  onSelectReflection: (id: string | null) => void
  onHighlight: (q: QuantityId | null) => void
}): JSX.Element {
  const v = s.values
  const dMin = (model.mode === 'laue' ? model.lambdaMin : model.lambda) / 2

  let checkText: string
  if (model.beyondBraggLimit) {
    const lam = model.mode === 'laue' ? model.lambdaMin : model.lambda
    checkText = v.checkNoneLimit(formatNumber(lam, model.mode === 'laue' ? 2 : 4), formatNumber(2 * model.dMax, 2))
  } else if (model.mode === 'mono') {
    if (model.monoReflections.length > 0) {
      const sel = model.monoReflections.find((x) => x.id === selectedId) ?? model.monoReflections[0]
      checkText = v.checkMonoHit(
        formatHk(sel.hk),
        formatNumber(sel.d, 3),
        formatNumber(sel.twoThetaDeg, 2),
        formatNumber(sel.thetaDeg, 2),
        formatNumber(sel.residual, 2)
      )
    } else if (model.nearestPoint) {
      checkText = v.checkMonoNone(formatHk(model.nearestPoint.hk), formatNumber(model.nearestPoint.deviation, 3))
    } else {
      checkText = v.noRows
    }
  } else if (model.mode === 'laue') {
    if (model.laueReflections.length > 0) {
      const sel = model.laueReflections.find((x) => x.id === selectedId) ?? model.laueReflections[0]
      checkText = v.checkLaueHit(formatHk(sel.hk), formatNumber(sel.lambda, 3), formatNumber(sel.d, 3), formatNumber(sel.twoThetaDeg, 2))
    } else {
      checkText = v.noRows
    }
  } else if (model.powderRings.length > 0) {
    const sel = model.powderRings.find((x) => x.id === selectedId) ?? model.powderRings[0]
    checkText = v.checkPowderHit(formatHk(sel.hk), sel.multiplicity, formatNumber(sel.d, 3), formatNumber(sel.twoThetaDeg, 2))
  } else {
    checkText = v.noRows
  }

  const tableTitle =
    model.mode === 'mono' ? v.tableTitleMono : model.mode === 'laue' ? v.tableTitleLaue : v.tableTitlePowder

  return (
    <>
      <dl className="values ew-values" onPointerOver={(e) => hoverQuantity(e, onHighlight)} onPointerLeave={() => onHighlight(null)}>
        <dt>{v.latticeLabel}</dt>
        <dd>
          {v.latticeKinds[model.latticeKind]} (<Tex tex={`${TEX.A} = ${texNum(model.a, 2)}\\ \\text{Å}`} /> · dₘₐₓ = {formatNumber(model.dMax, 2)} Å)
        </dd>
        <dt>{v.kLabel}</dt>
        <dd className="sub">
          {model.mode === 'laue'
            ? v.laueBandLine(formatNumber((4 * Math.PI) / model.lambdaMax, 2), formatNumber((4 * Math.PI) / model.lambdaMin, 2))
            : v.kRadiusLine(formatNumber(model.kNorm, 3), formatNumber(model.reachRadius, 3), formatNumber(dMin, 3))}
        </dd>
        <dt>{v.checkLabel}</dt>
        <dd>{checkText}</dd>
      </dl>

      <div className="ew-table-block" onPointerOver={(e) => hoverQuantity(e, onHighlight)} onPointerLeave={() => onHighlight(null)}>
        <div className="ew-table-title">{tableTitle}</div>
        {model.mode === 'mono' && (
          <MonoTable rows={model.monoReflections} selectedId={selectedId} onSelect={onSelectReflection} />
        )}
        {model.mode === 'laue' && (
          <LaueTable rows={model.laueReflections} selectedId={selectedId} onSelect={onSelectReflection} />
        )}
        {model.mode === 'powder' && (
          <PowderTable rows={model.powderRings} selectedId={selectedId} onSelect={onSelectReflection} />
        )}
      </div>
    </>
  )
}

function MonoTable({
  rows,
  selectedId,
  onSelect
}: {
  rows: EwaldModel['monoReflections']
  selectedId: string | null
  onSelect: (id: string) => void
}): JSX.Element {
  const v = s.values
  if (rows.length === 0) return <p className="ew-empty">{v.noRows}</p>
  const activeId = rows.find((r) => r.id === selectedId)?.id ?? rows[0].id
  return (
    <div className="ew-table-scroll">
      <table className="ew-table num">
        <thead>
          <tr>
            <th>{v.colHk}</th>
            <th data-q="hkl">{v.colD}</th>
            <th data-q="braggAngle">{v.colTwoTheta}</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 40).map((r) => (
            <tr
              key={r.id}
              className={r.id === activeId ? 'is-selected' : undefined}
              onClick={() => onSelect(r.id)}
            >
              <td>({formatHk(r.hk)})</td>
              <td>{formatNumber(r.d, 3)}</td>
              <td>{formatNumber(r.twoThetaDeg, 2)}°</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LaueTable({
  rows,
  selectedId,
  onSelect
}: {
  rows: EwaldModel['laueReflections']
  selectedId: string | null
  onSelect: (id: string) => void
}): JSX.Element {
  const v = s.values
  if (rows.length === 0) return <p className="ew-empty">{v.noRows}</p>
  const activeId = rows.find((r) => r.id === selectedId)?.id ?? rows[0].id
  return (
    <div className="ew-table-scroll">
      <table className="ew-table num">
        <thead>
          <tr>
            <th>{v.colHk}</th>
            <th data-q="lambda">{v.colLambda}</th>
            <th data-q="hkl">{v.colD}</th>
            <th data-q="braggAngle">{v.colTwoTheta}</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 50).map((r) => (
            <tr
              key={r.id}
              className={r.id === activeId ? 'is-selected' : undefined}
              onClick={() => onSelect(r.id)}
            >
              <td>({formatHk(r.hk)})</td>
              <td>{formatNumber(r.lambda, 3)}</td>
              <td>{formatNumber(r.d, 3)}</td>
              <td>{formatNumber(r.twoThetaDeg, 2)}°</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function PowderTable({
  rows,
  selectedId,
  onSelect
}: {
  rows: EwaldModel['powderRings']
  selectedId: string | null
  onSelect: (id: string) => void
}): JSX.Element {
  const v = s.values
  if (rows.length === 0) return <p className="ew-empty">{v.noRows}</p>
  const activeId = rows.find((r) => r.id === selectedId)?.id ?? rows[0].id
  return (
    <div className="ew-table-scroll">
      <table className="ew-table num">
        <thead>
          <tr>
            <th>{v.colHkPowder}</th>
            <th data-q="hkl">{v.colD}</th>
            <th data-q="braggAngle">{v.colTwoTheta}</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 40).map((r) => (
            <tr
              key={r.id}
              className={r.id === activeId ? 'is-selected' : undefined}
              onClick={() => onSelect(r.id)}
            >
              <td>
                {'{'}
                {formatHk(r.hk)}
                {'}'} ×{r.multiplicity}
              </td>
              <td>{formatNumber(r.d, 3)}</td>
              <td>{formatNumber(r.twoThetaDeg, 2)}°</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SumValues({ model, onHighlight }: { model: LatticeSumModel; onHighlight: (q: QuantityId | null) => void }): JSX.Element {
  const v = s.values
  return (
    <dl className="values ew-values" onPointerOver={(e) => hoverQuantity(e, onHighlight)} onPointerLeave={() => onHighlight(null)}>
      <dt>{v.sumParamsLabel}</dt>
      <dd>{v.sumParamsValue(model.n, formatNumber(model.kg, 2), formatNumber(2 * model.kg, 2))}</dd>
      <dt>{v.sumIntensityLabel}</dt>
      <dd>{v.sumIntensityValue(formatNumber(model.intensity, 2), formatNumber(model.normalizedIntensity, 3), model.n * model.n)}</dd>
      <dt>{v.sumWidthLabel}</dt>
      <dd className="sub">{v.sumWidthValue(formatNumber(1 / model.n, 3), formatNumber(2 / model.n, 3))}</dd>
      <dt>{v.sumPhaseLabel}</dt>
      <dd className="sub">{v.sumPhaseValue(formatNumber(model.stepPhaseDeg, 2))}</dd>
    </dl>
  )
}

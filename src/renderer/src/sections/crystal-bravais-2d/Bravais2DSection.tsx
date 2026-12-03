/**
 * Sezione «Reticolo, base e reticoli di Bravais 2D» (Cristallografia, incarico 19).
 * Dispensa «Struttura cristallina» §3 (r. 222–257), §4 (r. 260–349), §6 (r. 532–589),
 * restrizione cristallografica (r. 577–589, 683).
 *
 * Due viste, una alla volta a tutta altezza (scelta nella barra degli strumenti):
 * 1. «Reticolo e base»: a₁, a₂ trascinabili, tipo riconosciuto, base 0/1/2 atomi,
 *    strumenti Traslazione e Rotazione 360°/n;
 * 2. «Vettori primitivi»: a′ = M a con det M e i punti contati.
 */
import { useCallback, useMemo, useState, type JSX } from 'react'
import { toFractional2D, type Vec2 } from '../../physics'
import { Panel, ParamSlider, PresetMenu, Stepper, ToolToggle } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { GuidePanel } from '../../ui/GuidePanel'
import { FOLLOW, GLIDE, useTweened } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { RichText, Tex } from '../../ui/tex'
import { LiveFormula } from '../../viz/LiveFormula'
import { AREA_FORMULA, BRAVAIS_FORMULA, PAIR_FORMULAS, pairFormula, rFormula, ROTATION_FORMULA } from './formulas'
import { LatticeBasisView } from './LatticeBasisView'
import {
  LATTICE_PRESETS,
  M_MAX,
  M_MIN,
  PAIR_PRESETS,
  PARAMS,
  ROTATION_MAX,
  ROTATION_MIN,
  TOOL_ANIMATION_MS,
  type Frac,
  type LatticePresetId,
  type PairPresetId
} from './manifest'
import {
  basisFracs,
  basisSpecies,
  classify,
  formatFrac,
  formatHalfQuarter,
  latticeFromParams,
  paramsFromVectors,
  primitivePairInfo,
  rotationInfo,
  structureIsBravais,
  translationResult
} from './model'
import { PrimitivePairView } from './PrimitivePairView'
import { useBravais2DStore, type AtomRef } from './store'
import { strings as s } from './strings'
import { useToolProgress } from './useToolProgress'
import './crystal-bravais-2d.css'

const PRESET_OPTIONS = LATTICE_PRESETS.map((p) => ({ id: p.id, label: s.params.presets[p.id] }))
const PAIR_OPTIONS = PAIR_PRESETS.map((p) => ({ id: p.id, label: s.params.pairs[p.id] }))
const ORIGIN: AtomRef = { n1: 0, n2: 0, j: 0 }

export function Bravais2DSection(): JSX.Element {
  const st = useBravais2DStore()
  const setHighlight = st.setHighlight
  const transition = st.transition === 'glide' ? GLIDE : FOLLOW

  // reticolo: mostrato (interpolato) e di arrivo
  const shownP = useTweened(st.params, transition)
  const lattice = useMemo(() => latticeFromParams(shownP), [shownP])
  const target = useMemo(() => latticeFromParams(st.params), [st.params])
  const classification = useMemo(() => classify(target), [target])

  // base: il secondo atomo nasce dal primo e vi torna; gli atomi compaiono e spariscono in dissolvenza
  const f2Target: Frac = st.basisCount === 2 ? st.frac2 : st.frac1
  const shownB = useTweened(
    { f1x: st.frac1[0], f1y: st.frac1[1], f2x: f2Target[0], f2y: f2Target[1], alpha: st.basisCount === 0 ? 0 : 1 },
    transition
  )
  const f1Shown: Frac = [shownB.f1x, shownB.f1y]
  const f2Shown: Frac = [shownB.f2x, shownB.f2y]
  const secondVisible = st.basisCount === 2 || Math.hypot(shownB.f2x - shownB.f1x, shownB.f2y - shownB.f1y) > 1e-3
  const drawFracs: Frac[] = secondVisible ? [f1Shown, f2Shown] : [f1Shown]
  const drawSpecies = basisSpecies(secondVisible ? 2 : 1, st.sameSpecies)

  const species = basisSpecies(st.basisCount, st.sameSpecies)
  const analysisFracs: Frac[] = st.basisCount === 0 ? [[0, 0]] : basisFracs(st.basisCount, st.frac1, st.frac2)
  const shownAnalysisFracs: Frac[] = st.basisCount === 0 ? [[0, 0]] : basisFracs(st.basisCount, f1Shown, f2Shown)
  const isBravais = useMemo(() => structureIsBravais(target, analysisFracs, species), [target, analysisFracs, species]) // eslint-disable-line react-hooks/exhaustive-deps

  // strumenti
  const toolActive = st.view === 'lattice' ? st.tool : 'none'
  const rotationProgress = useToolProgress(toolActive === 'rotate' ? st.toolSeq : -1, TOOL_ANIMATION_MS)
  const translationProgress = useToolProgress(toolActive === 'translate' ? st.toolSeq : -1, TOOL_ANIMATION_MS)
  const rot = useMemo(() => rotationInfo(target, st.rotationOrder), [target, st.rotationOrder])
  const targetRef: AtomRef = { ...st.target, j: Math.min(st.target.j, analysisFracs.length - 1) }
  const trTarget = toolActive === 'translate' ? translationResult(target, analysisFracs, species, ORIGIN, targetRef) : null
  const trShown = toolActive === 'translate' ? translationResult(lattice, shownAnalysisFracs, species, ORIGIN, targetRef) : null

  // vista 2: M interpolata, conteggio sulla M di arrivo
  const shownM = useTweened({ m11: st.m[0][0], m12: st.m[0][1], m21: st.m[1][0], m22: st.m[1][1] }, GLIDE)
  const pairInfo = useMemo(() => primitivePairInfo(target, st.m), [target, st.m])
  const countText = s.scene.countText(pairInfo.counts.vertex, pairInfo.counts.edge, pairInfo.counts.interior, formatHalfQuarter(pairInfo.total))
  const pairPreset = PAIR_PRESETS.find((p) => p.m[0][0] === st.m[0][0] && p.m[0][1] === st.m[0][1] && p.m[1][0] === st.m[1][0] && p.m[1][1] === st.m[1][1])

  // punto sotto il cursore → R
  const [hovered, setHovered] = useState<{ n1: number; n2: number } | null>(null)
  const onHoverCell = useCallback((c: { n1: number; n2: number } | null) => {
    setHovered((h) => (h === c || (h && c && h.n1 === c.n1 && h.n2 === c.n2) ? h : c))
  }, [])

  const onDragVector = (id: 'a1' | 'a2', p: Vec2): void => {
    const next = id === 'a1' ? paramsFromVectors(p, target.a2, st.params.thetaDeg) : paramsFromVectors(target.a1, p, st.params.thetaDeg)
    st.setLatticeFromDrag(next)
  }
  const onDragAtom = (j: 0 | 1, p: Vec2): void => {
    const f = toFractional2D(target, p)
    st.setBasisFrac(j, [f[0], f[1]])
  }

  const kindName = s.kinds[classification.kind]

  // ── barra degli strumenti ──
  const tools = (
    <>
      <div className="bravais-seg" role="group" aria-label={s.views.group}>
        <ToolToggle pressed={st.view === 'lattice'} onToggle={() => st.setView('lattice')}>
          {s.views.lattice}
        </ToolToggle>
        <ToolToggle pressed={st.view === 'primitive'} onToggle={() => st.setView('primitive')}>
          {s.views.primitive}
        </ToolToggle>
      </div>
      {st.view === 'lattice' && (
        <>
          <ToolToggle pressed={st.tool === 'translate'} onToggle={() => st.setTool('translate')} title={s.tools.translateTitle}>
            {s.tools.translate}
          </ToolToggle>
          <ToolToggle pressed={st.tool === 'rotate'} onToggle={() => st.setTool('rotate')} title={s.tools.rotateTitle}>
            {s.tools.rotate}
          </ToolToggle>
          {st.tool === 'rotate' && (
            <Stepper
              label={s.tools.nLabel}
              value={st.rotationOrder}
              min={ROTATION_MIN}
              max={ROTATION_MAX}
              onChange={st.setRotationOrder}
              decreaseLabel={s.tools.nDecrease}
              increaseLabel={s.tools.nIncrease}
            />
          )}
        </>
      )}
    </>
  )

  // ── parametri ──
  const sliderValues = st.transition === 'glide' ? shownP : st.params
  const params = (
    <>
      <PresetMenu
        label={s.params.presetLabel}
        freeLabel={s.params.presetFree}
        options={PRESET_OPTIONS}
        value={st.presetId}
        onSelect={(id) => st.selectPreset(id as LatticePresetId | null)}
        note={st.presetId ? s.params.presetNotes[st.presetId] : undefined}
      />
      {PARAMS.map((spec) => (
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
          onHighlight={setHighlight}
        />
      ))}
      {st.view === 'lattice' ? (
        <div className="bravais-basis">
          <Stepper
            label={s.params.basisLabel}
            value={st.basisCount}
            min={0}
            max={2}
            onChange={st.setBasisCount}
            decreaseLabel={s.params.basisDecrease}
            increaseLabel={s.params.basisIncrease}
          />
          {st.basisCount === 2 && (
            <ToolToggle pressed={!st.sameSpecies} onToggle={st.toggleSpecies} title={s.params.speciesTitle}>
              {s.params.species}
            </ToolToggle>
          )}
        </div>
      ) : (
        <div className="bravais-pair">
          <PresetMenu
            label={s.params.pairLabel}
            freeLabel={s.params.pairFree}
            options={PAIR_OPTIONS}
            value={pairPreset?.id ?? null}
            onSelect={(id) => st.selectPair(id as PairPresetId | null)}
          />
          <div className="bravais-matrix" role="group" aria-label={s.params.matrixLabel}>
            <span className="bravais-matrix-label">
              <Tex tex="M =" />
            </span>
            <div className="bravais-matrix-grid">
              {([0, 1] as const).flatMap((i) =>
                ([0, 1] as const).map((j) => (
                  <Stepper
                    key={`${i}${j}`}
                    label={s.params.mLabel(i + 1, j + 1)}
                    value={st.m[i][j]}
                    min={M_MIN}
                    max={M_MAX}
                    onChange={(v) => st.setM(i, j, v)}
                    decreaseLabel={s.params.mDecrease(i + 1, j + 1)}
                    increaseLabel={s.params.mIncrease(i + 1, j + 1)}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )

  // ── scena ──
  let chipNote: string | null = null
  if (st.basisCount === 2 && !isBravais) chipNote = s.values.bravaisNo(kindName)
  else if (classification.pointsPerConventionalCell === 2) chipNote = classification.rhombic ? s.scene.rhombic : s.scene.conventional
  const convNote = classification.pointsPerConventionalCell === 2 && chipNote !== s.scene.conventional ? s.scene.conventional : null

  let lamp: { on: boolean; text: string } | null = null
  if (toolActive === 'rotate' && rotationProgress >= 1) lamp = { on: rot.coincides, text: rot.coincides ? s.scene.lampOn : s.scene.lampOff }
  if (toolActive === 'translate' && trTarget && translationProgress >= 1) {
    const ok = trTarget.verdict === 'match'
    lamp = { on: ok, text: ok ? s.scene.lampOn : s.scene.lampOff }
  }

  const latticeHint =
    toolActive === 'translate' ? s.scene.translateHint : toolActive === 'rotate' ? s.scene.rotateHint(st.rotationOrder) : s.scene.latticeHint(st.basisCount)

  const scene =
    st.view === 'lattice' ? (
      <SceneView tag={s.views.latticeTag} hint={latticeHint}>
        <div className="bravais-stage">
          <LatticeBasisView
            lattice={lattice}
            target={target}
            classification={classification}
            basisCount={st.basisCount}
            drawFracs={drawFracs}
            targetFracs={[st.frac1, st.frac2]}
            species={drawSpecies}
            atomAlpha={shownB.alpha}
            tool={toolActive}
            rotationOrder={st.rotationOrder}
            rotationProgress={rotationProgress}
            rotationCoincides={rot.coincides}
            translation={trShown}
            translationProgress={translationProgress}
            source={ORIGIN}
            targetAtom={targetRef}
            hovered={hovered}
            highlight={st.highlight}
            onDragVector={onDragVector}
            onDragAtom={onDragAtom}
            onPickAtom={st.setTarget}
            onHoverCell={onHoverCell}
          />
          <div className="bravais-chip" aria-live="polite">
            <span className="bravais-chip-kind">
              {s.scene.kindPrefix} {kindName}
            </span>
            {chipNote && <span className="bravais-chip-note">{chipNote}</span>}
            {convNote && <span className="bravais-chip-note">{convNote}</span>}
          </div>
          {lamp && (
            <div className={'bravais-lamp' + (lamp.on ? ' is-on' : '')} aria-live="polite">
              <span className="bravais-lamp-dot" aria-hidden="true" />
              {lamp.text}
            </div>
          )}
        </div>
      </SceneView>
    ) : (
      <SceneView
        tag={s.views.primitiveTag}
        hint={
          pairInfo.degenerate
            ? s.scene.degenerateHint
            : s.scene.primitiveHint(countText)
        }
      >
        <div className="bravais-stage">
          <PrimitivePairView
            lattice={lattice}
            mShown={[
              [shownM.m11, shownM.m12],
              [shownM.m21, shownM.m22]
            ]}
            info={pairInfo}
            target={target}
            highlight={st.highlight}
          />
          <div className="bravais-chip">
            <span className="bravais-chip-kind">
              {s.scene.kindPrefix} {kindName}
            </span>
          </div>
          <div className={'bravais-lamp' + (pairInfo.primitive ? ' is-on' : '')} aria-live="polite">
            <span className="bravais-lamp-dot" aria-hidden="true" />
            det M = {formatNumber(pairInfo.det, 0)} · {pairInfo.primitive ? s.scene.lampPrimitive : s.scene.lampNotPrimitive}
          </div>
        </div>
      </SceneView>
    )

  // ── formula viva e valori ──
  const omega = Math.abs(target.a1[0] * target.a2[1] - target.a1[1] * target.a2[0])
  const v = s.values
  const aside = (
    <>
      <Panel title={s.formula.title} className="formula-panel bravais-formula-panel">
        <LiveFormula tex={BRAVAIS_FORMULA} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} ariaLabel={s.formula.aria} className="formula-main" />
        <div className="formula-defs">
          <LiveFormula tex={AREA_FORMULA} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
          {st.view === 'primitive' &&
            PAIR_FORMULAS.map((tex) => (
              <LiveFormula key={tex} tex={tex} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
            ))}
          {toolActive === 'rotate' && <LiveFormula tex={ROTATION_FORMULA} display={false} highlight={st.highlight} onHighlight={setHighlight} />}
        </div>
        <dl className="values">
          <dt>{v.kind}</dt>
          <dd>
            {kindName}
            {classification.rhombic && classification.kind === 'centered-rectangular' && <span className="sub note">{s.scene.rhombic}</span>}
          </dd>

          <dt>{v.vectors}</dt>
          <dd>
            <span className="nowrap">
              <Tex tex="|\htmlData{q=a}{\mathbf{a}_1}|" /> = {formatNumber(st.params.a, 2)}
              {' Å'}
            </span>
            {' · '}
            <span className="nowrap">
              <Tex tex="|\htmlData{q=a}{\mathbf{a}_2}|" /> = {formatNumber(st.params.a * st.params.ratio, 2)}
              {' Å'}
            </span>
            {' · '}
            <span className="nowrap">
              <Tex tex="\varphi" /> = {formatNumber(st.params.phiDeg, 1)}°
            </span>
          </dd>

          <dt>{v.area}</dt>
          <dd>
            <span className="nowrap">
              <Tex tex="\htmlData{q=a}{\Omega_2}" /> = {formatNumber(omega, 2)}
              {' Å²'}
            </span>
          </dd>

          {st.view === 'lattice' && (
            <>
              <dt>{v.r}</dt>
              <dd>
                {hovered ? (
                  <span className="nowrap">
                    <Tex tex={rFormula(hovered.n1, hovered.n2)} />
                  </span>
                ) : (
                  <span className="sub">{v.rHint}</span>
                )}
              </dd>

              <dt>{v.basis}</dt>
              <dd>
                {st.basisCount === 0
                  ? v.basisNone
                  : st.basisCount === 1
                    ? v.basisOne(formatFrac(st.frac1))
                    : v.basisTwo(formatFrac(st.frac1), formatFrac(st.frac2), st.sameSpecies)}
                <span className="sub note">
                  {st.basisCount < 2 ? v.bravaisYes : isBravais ? v.bravaisDenser : v.bravaisNo(kindName)}
                </span>
              </dd>
            </>
          )}

          {toolActive === 'translate' && trTarget && (
            <>
              <dt>{v.translation}</dt>
              <dd>{s.verdicts[trTarget.verdict]}</dd>
            </>
          )}

          {toolActive === 'rotate' && (
            <>
              <dt>{v.rotation}</dt>
              <dd>
                <RichText
                  text={v.rotationTrace(st.rotationOrder, formatNumber(360 / st.rotationOrder, 0), formatNumber(rot.trace, 3), rot.crystallographic)}
                />
                <span className="sub note">
                  {st.rotationOrder === 5 ? v.rotationFive : rot.coincides ? v.rotationYes : v.rotationNo}
                  {' · '}
                  {v.rotationOrders(rot.orders.join(', '))}
                </span>
              </dd>
            </>
          )}

          {st.view === 'primitive' && (
            <>
              <dt>{v.pair}</dt>
              <dd>
                <span className="nowrap">
                  <Tex tex={pairFormula(1, st.m[0][0], st.m[0][1])} />
                </span>
                <br />
                <span className="nowrap">
                  <Tex tex={pairFormula(2, st.m[1][0], st.m[1][1])} />
                </span>
              </dd>

              <dt>{v.det}</dt>
              <dd>
                {formatNumber(pairInfo.det, 0)}
                <span className="sub note">{pairInfo.degenerate ? v.degenerate : pairInfo.primitive ? v.primitiveYes : v.primitiveNo}</span>
              </dd>

              {!pairInfo.degenerate && (
                <>
                  <dt>{v.count}</dt>
                  <dd className="num">
                    {countText}
                  </dd>
                  <dt>{v.areaRatio}</dt>
                  <dd>
                    <span className="nowrap">
                      <Tex tex="\htmlData{q=a}{\Omega_2'}" /> = {formatNumber(pairInfo.area, 2)}
                      {' Å² = '}
                      {formatNumber(Math.abs(pairInfo.det), 0)}
                      {' × '}
                      <Tex tex="\htmlData{q=a}{\Omega_2}" />
                    </span>
                  </dd>
                </>
              )}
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

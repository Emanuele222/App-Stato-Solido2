/**
 * Sezione «Reticoli cubici ed esagonale compatto» (Cristallografia, dispensa §7–§9).
 *
 * Due viste principali + strumento compatto:
 * 1. «Cella e sfere» (CrystalViewer3D): SC, BCC, FCC, esagonale semplice, HCP;
 *    sfere fino al contatto, primi e secondi vicini, cella primitiva, conteggio.
 * 2. «Impilamento»: vista 2D dall'alto dello strato A (incavi B e C cliccabili) +
 *    vista 3D degli strati impilati con prisma HCP (ABAB) o cubo FCC lungo [111] (ABCABC)
 *    e cursore c/a con i segni dei metalli reali.
 * Strumento opzionale: «14 reticoli» (galleria dei 7 sistemi e 14 reticoli di Bravais).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type JSX, type PointerEvent } from 'react'
import { IDEAL_C_OVER_A } from '../../physics'
import { Panel, PresetMenu, ToolToggle } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { GuidePanel } from '../../ui/GuidePanel'
import { FOLLOW, GLIDE } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { Tex } from '../../ui/tex'
import { isQuantityId, type QuantityId } from '../../ui/theme'
import { CrystalViewer3D } from '../../viz/CrystalViewer3D'
import { LiveFormula } from '../../viz/LiveFormula'
import { Bravais14Bar } from './Bravais14Bar'
import { APF_FORMULA, BRAVAIS14_VOLUME_FORMULA, CONTACT_FORMULAS, STACK_CA_FORMULA, STACK_FMAX_FORMULA, VOLUME_FORMULAS } from './formulas'
import {
  BRAVAIS_14_ORDER,
  C_OVER_A_MARKERS,
  DISPLAY_A_FALLBACK,
  MAX_STACK_LAYERS,
  PARAMS,
  PRESETS,
  type LayerLetter,
  type ParamId,
  type PresetId,
  type StructureKind
} from './manifest'
import {
  analyzeStructure,
  buildBravais14Scene,
  buildCellScene,
  buildStackScene,
  recognizeStacking
} from './model'
import { SectionSlider } from './SectionSlider'
import { StackTopView2D } from './StackTopView2D'
import { useCubicHcpStore } from './store'
import { strings as s } from './strings'
import './crystal-cubic-hcp.css'

const PRESET_OPTIONS = PRESETS.map((p) => ({ id: p.id, label: s.params.presets[p.id] }))
const STRUCTURES: readonly StructureKind[] = ['sc', 'bcc', 'fcc', 'hex', 'hcp']
// vista iniziale di Impilamento quando si usa «Vista iniziale»
const VISTA2_VIEW = { azimuth: 0.42, polar: 1.12 }

function isCElement(el: Element): boolean {
  if (el.getAttribute('data-q') !== 'a') return false
  return (el.textContent ?? '').replace(/[\s\u200B]+/g, '') === 'c'
}

export function CubicHcpSection(): JSX.Element {
  const st = useCubicHcpStore()
  const setHighlight = st.setHighlight
  const viewerTransition = st.transition === 'glide' ? GLIDE : FOLLOW

  const [hoveredSlider, setHoveredSlider] = useState<ParamId | null>(null)
  const [asideHoverC, setAsideHoverC] = useState(false)
  const asideHoverCRef = useRef(false)
  const asideRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setHoveredSlider(null)
    asideHoverCRef.current = false
    setAsideHoverC(false)
  }, [st.view, st.show14Lattices, st.structure])

  const handleFormulaHighlight = useCallback(
    (q: QuantityId | null) => {
      if (asideHoverCRef.current) return
      setHighlight(q)
    },
    [setHighlight]
  )

  const onAsideOverCapture = (e: PointerEvent<HTMLDivElement>): void => {
    const term = (e.target as Element).closest?.('[data-q]')
    if (term && asideRef.current?.contains(term)) {
      if (isCElement(term)) {
        asideHoverCRef.current = true
        setAsideHoverC(true)
        if (st.highlight !== null) setHighlight(null)
        return
      }
      const q = term.getAttribute('data-q')
      asideHoverCRef.current = false
      setAsideHoverC(false)
      if (isQuantityId(q) && st.highlight !== q) setHighlight(q)
      return
    }
    asideHoverCRef.current = false
    setAsideHoverC(false)
  }

  const onAsideLeave = (): void => {
    asideHoverCRef.current = false
    setAsideHoverC(false)
    if (st.highlight !== null) setHighlight(null)
  }

  useEffect(() => {
    const root = asideRef.current
    if (!root) return
    const activeC = asideHoverC || hoveredSlider === 'cOverA'
    root.classList.toggle('cubic-has-sub-hl', activeC)
    root.querySelectorAll<HTMLElement>('[data-q]').forEach((el) => {
      el.classList.toggle('is-sub-on', activeC && isCElement(el))
    })
  }, [asideHoverC, hoveredSlider, st.view, st.show14Lattices, st.structure])

  const setSliderHover = (id: ParamId) => (on: boolean): void => {
    setHoveredSlider((prev) => (on ? id : prev === id ? null : prev))
  }

  const analysis = useMemo(
    () => analyzeStructure(st.structure, st.a, st.cOverA, st.rFactor),
    [st.structure, st.a, st.cOverA, st.rFactor]
  )

  const cell3D = useMemo(
    () =>
      buildCellScene(analysis, {
        showFirstNeighbors: st.showFirstNeighbors,
        showSecondNeighbors: st.showSecondNeighbors,
        showPrimitiveCell: st.showPrimitiveCell,
        showCounting: st.showCounting,
        pickedKey: st.pickedKey
      }),
    [analysis, st.showFirstNeighbors, st.showSecondNeighbors, st.showPrimitiveCell, st.showCounting, st.pickedKey]
  )

  const bravaisEntry = useMemo(
    () => BRAVAIS_14_ORDER.find((e) => e.id === st.bravais14Id) ?? BRAVAIS_14_ORDER[0],
    [st.bravais14Id]
  )
  const bravais3D = useMemo(
    () =>
      buildBravais14Scene(
        bravaisEntry.system,
        bravaisEntry.centering,
        DISPLAY_A_FALLBACK,
        st.bravais14Params,
        st.showPrimitiveCell
      ),
    [bravaisEntry, st.bravais14Params, st.showPrimitiveCell]
  )

  const stack3D = useMemo(
    () => buildStackScene(st.layers, DISPLAY_A_FALLBACK, st.cOverA),
    [st.layers, st.cOverA]
  )
  const stackRecognition = useMemo(() => recognizeStacking(st.layers), [st.layers])

  const stackAnalysis = useMemo(() => {
    const effectiveCA = stackRecognition.kind === 'fcc' ? IDEAL_C_OVER_A : st.cOverA
    return analyzeStructure(stackRecognition.kind === 'fcc' ? 'fcc' : 'hcp', DISPLAY_A_FALLBACK, effectiveCA, 1)
  }, [stackRecognition.kind, st.cOverA])

  const activePreset = st.presetId ? PRESETS.find((p) => p.id === st.presetId) ?? null : null
  const activePresetNote = activePreset ? s.params.presetNotes[activePreset.id] : undefined
  const presetNote = activePreset
    ? [activePresetNote, s.params.presetSources[activePreset.id]].filter(Boolean).join(' · ')
    : undefined

  // ── barra degli strumenti ──
  const tools = (
    <>
      <div className={'cubic-seg' + (st.view === 'cell' ? ' has-tools' : '')} role="group" aria-label={s.views.group}>
        <ToolToggle pressed={st.view === 'cell'} onToggle={() => st.setView('cell')}>
          {s.views.cell}
        </ToolToggle>
        <ToolToggle pressed={st.view === 'stack'} onToggle={() => st.setView('stack')}>
          {s.views.stack}
        </ToolToggle>
      </div>
      {st.view === 'cell' && (
        <>
          {!st.show14Lattices && (
            <>
              <ToolToggle
                pressed={st.showFirstNeighbors}
                onToggle={st.toggleFirstNeighbors}
                title={s.tools.firstNeighborsTitle}
              >
                {s.tools.firstNeighbors}
              </ToolToggle>
              <ToolToggle
                pressed={st.showSecondNeighbors}
                onToggle={st.toggleSecondNeighbors}
                title={s.tools.secondNeighborsTitle}
              >
                {s.tools.secondNeighbors}
              </ToolToggle>
              <ToolToggle
                pressed={st.showPrimitiveCell}
                quantity="a"
                onToggle={st.togglePrimitiveCell}
                title={s.tools.primitiveCellTitle}
              >
                {s.tools.primitiveCell}
              </ToolToggle>
              <ToolToggle
                pressed={st.showCounting}
                onToggle={st.toggleCounting}
                title={s.tools.countingTitle}
              >
                {s.tools.counting}
              </ToolToggle>
            </>
          )}
          <ToolToggle
            pressed={st.show14Lattices}
            onToggle={st.toggle14Lattices}
            title={s.tools.bravais14Title}
          >
            {s.tools.bravais14}
          </ToolToggle>
        </>
      )}
    </>
  )

  // ── parametri ──
  const aSpec = PARAMS[0]
  const rSpec = PARAMS[1]
  const caSpec = PARAMS[2]

  const canAddLayer = (letter: LayerLetter): boolean =>
    st.layers.length < MAX_STACK_LAYERS && st.layers[st.layers.length - 1] !== letter

  const params =
    st.view === 'cell' ? (
      st.show14Lattices ? (
        <Bravais14Bar
          selectedId={st.bravais14Id}
          params={st.bravais14Params}
          showPrimitive={st.showPrimitiveCell}
          highlight={st.highlight}
          onSelect={st.selectBravais14}
          onParamChange={st.setBravais14Param}
          onTogglePrimitive={st.togglePrimitiveCell}
          onClose={st.toggle14Lattices}
          onHighlight={setHighlight}
        />
      ) : (
        <div className="cubic-params-wrap">
          <div className="cubic-struct-row">
            <div className="cubic-struct-pills" role="group" aria-label={s.structures.group}>
              {STRUCTURES.map((kind) => (
                <ToolToggle
                  key={kind}
                  pressed={st.structure === kind}
                  onToggle={() => st.selectStructure(kind)}
                >
                  {s.structures[kind]}
                </ToolToggle>
              ))}
            </div>
            <PresetMenu
              label={s.params.presetLabel}
              freeLabel={s.params.presetFree}
              options={PRESET_OPTIONS}
              value={st.presetId}
              onSelect={(id) => st.selectPreset(id as PresetId | null)}
              note={presetNote}
            />
          </div>
          <div className="cubic-sliders-row">
            {st.hasRealA ? (
              <SectionSlider
                quantity={aSpec.quantity}
                symbol={aSpec.symbol}
                label={s.params.aLabel}
                value={st.a}
                min={aSpec.min}
                max={aSpec.max}
                step={aSpec.step}
                unit={aSpec.unit}
                digits={aSpec.digits}
                active={hoveredSlider === 'a' || (hoveredSlider === null && !asideHoverC && st.highlight === aSpec.quantity)}
                onChange={(v) => st.setParam('a', v)}
                onHighlight={setHighlight}
                onHover={setSliderHover('a')}
              />
            ) : (
              <div className="cubic-a-symbolic">{s.params.aSymbolicNote}</div>
            )}
            <SectionSlider
              quantity={rSpec.quantity}
              symbol={rSpec.symbol}
              label={s.params.rFactorLabel}
              value={st.rFactor}
              min={rSpec.min}
              max={rSpec.max}
              step={rSpec.step}
              unit={rSpec.unit}
              digits={rSpec.digits}
              active={hoveredSlider === 'rFactor' || (hoveredSlider === null && st.highlight === rSpec.quantity)}
              onChange={(v) => st.setParam('rFactor', v)}
              onHighlight={setHighlight}
              onHover={setSliderHover('rFactor')}
            />
            {(st.structure === 'hex' || st.structure === 'hcp') && (
              <div className="cubic-ca-wrap">
                <SectionSlider
                  quantity={caSpec.quantity}
                  symbol={caSpec.symbol}
                  label={s.params.cOverALabel}
                  value={st.cOverA}
                  min={caSpec.min}
                  max={caSpec.max}
                  step={caSpec.step}
                  unit={caSpec.unit}
                  digits={caSpec.digits}
                  active={hoveredSlider === 'cOverA' || asideHoverC}
                  onChange={(v) => st.setParam('cOverA', v)}
                  onHover={setSliderHover('cOverA')}
                />
                <div className="cubic-ca-marks" role="group" aria-label={s.params.cOverAMarkersLabel}>
                  {C_OVER_A_MARKERS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={'cubic-ca-mark' + (m.ideal ? ' is-ideal' : '') + (Math.abs(st.cOverA - m.value) < 0.005 ? ' is-active' : '')}
                      onClick={() => st.setCOverAValue(m.value)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )
    ) : (
      <div className="cubic-params-wrap">
        <div className="cubic-stack-controls">
          <div className="cubic-stack-btns">
            <button type="button" className="crystal3d-btn" disabled={!canAddLayer('A')} onClick={() => st.addLayer('A')}>
              {s.stack.addA}
            </button>
            <button type="button" className="crystal3d-btn" disabled={!canAddLayer('B')} onClick={() => st.addLayer('B')}>
              {s.stack.addB}
            </button>
            <button type="button" className="crystal3d-btn" disabled={!canAddLayer('C')} onClick={() => st.addLayer('C')}>
              {s.stack.addC}
            </button>
            <button type="button" className="crystal3d-btn" disabled={st.layers.length <= 1} onClick={st.removeLastLayer}>
              {s.stack.undo}
            </button>
            <button type="button" className="crystal3d-btn" disabled={st.layers.length === 1} onClick={st.resetLayers}>
              {s.stack.reset}
            </button>
          </div>
          <div className="cubic-stack-presets">
            <ToolToggle pressed={stackRecognition.kind === 'hcp'} onToggle={() => st.setStackPreset('hcp')}>
              {s.stack.presetABAB}
            </ToolToggle>
            <ToolToggle pressed={stackRecognition.kind === 'fcc'} onToggle={() => st.setStackPreset('fcc')}>
              {s.stack.presetABCABC}
            </ToolToggle>
          </div>
        </div>
        <div className="cubic-ca-wrap cubic-ca-stack">
          {stackRecognition.kind === 'fcc' ? (
            <div className="cubic-fcc-ca-note">{s.stack.fccCAWarning}</div>
          ) : (
            <SectionSlider
              quantity={caSpec.quantity}
              symbol={caSpec.symbol}
              label={s.params.cOverALabel}
              value={st.cOverA}
              min={caSpec.min}
              max={caSpec.max}
              step={caSpec.step}
              unit={caSpec.unit}
              digits={caSpec.digits}
              active={hoveredSlider === 'cOverA' || asideHoverC}
              onChange={(v) => st.setParam('cOverA', v)}
              onHover={setSliderHover('cOverA')}
            />
          )}
          <div className="cubic-ca-marks" role="group" aria-label={s.params.cOverAMarkersLabel}>
            {C_OVER_A_MARKERS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={
                  'cubic-ca-mark' +
                  (m.ideal ? ' is-ideal' : '') +
                  (Math.abs((stackRecognition.kind === 'fcc' ? IDEAL_C_OVER_A : st.cOverA) - m.value) < 0.005 ? ' is-active' : '')
                }
                onClick={() => {
                  if (stackRecognition.kind === 'fcc' && !m.ideal) {
                    st.setStackPreset('hcp')
                  }
                  st.setCOverAValue(m.value)
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    )

  // ── scena ──
  const scene =
    st.view === 'cell' ? (
      <SceneView tag={s.views.cellTag}>
        <div className="cubic-stage">
          <div className="cubic-topstrip">
            {!st.show14Lattices ? (
              <>
                <div className="cubic-chip" aria-live="polite">
                  <span className="cubic-chip-title">
                    {s.structures.fullNames[st.structure]}
                    {activePreset?.symbol ? ` · ${activePreset.symbol}` : ''}
                  </span>
                  {st.showCounting ? (
                    <span className="cubic-chip-note num">{s.scene.countingChip(analysis.conventionalCounting)}</span>
                  ) : !analysis.isBravais ? (
                    <span className="cubic-chip-note">{s.scene.notBravaisChip}</span>
                  ) : st.structure === 'bcc' || st.structure === 'fcc' ? (
                    <span className="cubic-chip-note">{s.scene.speciesLegendCubic}</span>
                  ) : null}
                  {analysis.kind === 'hcp' && st.showCounting && (
                    <span className="cubic-chip-note">{s.scene.speciesLegendHcp}</span>
                  )}
                </div>
                <div className={'cubic-status num' + (st.rFactor >= 0.995 ? ' is-contact' : '')} aria-live="polite">
                  <span>f = {formatNumber(analysis.fCurrent, 2)}</span>
                  <span className="cubic-status-sub">
                    {st.rFactor >= 0.995 ? (
                      s.scene.touching
                    ) : (
                      <>
                        {s.scene.notTouchingPrefix(formatNumber(st.rFactor, 2))}
                        <Tex tex="R_{\mathrm{cont}}" />
                      </>
                    )}
                  </span>
                </div>
              </>
            ) : (
              <div className="cubic-chip" aria-live="polite">
                <span className="cubic-chip-title">
                  {s.bravais14.systems[bravaisEntry.system]} {bravaisEntry.centering}
                </span>
                <span className="cubic-chip-note">
                  {bravais3D.valid ? s.bravais14.constraints[bravaisEntry.system] : s.bravais14.invalidAngles}
                </span>
              </div>
            )}
          </div>
          <div className="cubic-canvas-wrap">
            <CrystalViewer3D
              scene={st.show14Lattices ? bravais3D.scene : cell3D.scene}
              frame={st.show14Lattices ? bravais3D.frame : cell3D.frame}
              transition={viewerTransition}
              labels={
                st.show14Lattices
                  ? { ariaLabel: s.views.bravais14Aria, ...s.stackViewerLabels }
                  : { ariaLabel: s.views.cellAria, ...s.viewerLabels }
              }
              highlight={st.highlight}
              onPick={(id) => {
                if (!st.show14Lattices && id && id.startsWith('at:')) st.setPickedKey(id)
              }}
              minHeight={240}
            />
          </div>
        </div>
      </SceneView>
    ) : (
      <div className="stack-grid">
        <SceneView tag={s.views.stackTopTag} hint={s.stack.topHint} className="stack-top-view">
          <div className="stack-top-wrap">
            <StackTopView2D layers={st.layers} canAdd={canAddLayer} onAddLayer={st.addLayer} />
            <div className="stack-seq-bar num" aria-live="polite">
              <span className="stack-seq-label">{s.stack.sequenceLabel}</span>
              <span className="stack-seq-letters">{st.layers.join(' ')}</span>
            </div>
          </div>
        </SceneView>
        <SceneView tag={s.views.stack3dTag} className="stack-3d-view">
          <div className="cubic-stage">
            <div className="cubic-topstrip">
              <div className="cubic-chip" aria-live="polite">
                <span className="cubic-chip-title">
                  {stackRecognition.kind === 'fcc'
                    ? s.stack.titles.fcc
                    : stackRecognition.kind === 'hcp'
                      ? s.stack.titles.hcp
                      : stackRecognition.kind === 'mixed'
                        ? s.stack.titles.mixed
                        : s.values.layersCount(st.layers.length)}
                </span>
                <span className="cubic-chip-note">{s.stack.verdicts[stackRecognition.kind]}</span>
              </div>
            </div>
            <div className="cubic-canvas-wrap">
              <CrystalViewer3D
                scene={stack3D.scene}
                frame={stack3D.frame}
                initialView={VISTA2_VIEW}
                transition={viewerTransition}
                labels={{
                  ariaLabel: s.views.stack3dAria,
                  ...s.stackViewerLabels
                }}
                highlight={st.highlight}
                minHeight={240}
              />
            </div>
          </div>
        </SceneView>
      </div>
    )

  // ── formati dei valori nella colonna destra ──
  const v = s.values
  const distText = (dAng: number, dOverA: number, digitsA = 4): string => {
    const unitA = `${formatNumber(dOverA, digitsA)} a`
    return st.hasRealA ? `${formatNumber(dAng, 3)} Å (${unitA})` : unitA
  }
  const volText = (volAng3: number, volOverA3: number): string => {
    const unitA3 = `${formatNumber(volOverA3, 3)} a³`
    return st.hasRealA ? `${formatNumber(volAng3, 2)} Å³ (${unitA3})` : unitA3
  }

  const aside = (
    <div ref={asideRef} className="cubic-aside" onPointerOverCapture={onAsideOverCapture} onPointerLeave={onAsideLeave}>
      <Panel title={s.formula.title} className="formula-panel cubic-formula-panel">
        {st.view === 'cell' && st.show14Lattices ? (
          <LiveFormula
            tex={BRAVAIS14_VOLUME_FORMULA}
            highlight={st.highlight}
            onHighlight={handleFormulaHighlight}
            pulse={st.pulse}
            ariaLabel={s.formula.ariaBravais14}
            className="formula-main"
          />
        ) : (
          <>
            <LiveFormula
              tex={APF_FORMULA}
              highlight={st.highlight}
              onHighlight={handleFormulaHighlight}
              pulse={st.pulse}
              ariaLabel={s.formula.aria}
              className="formula-main"
            />
            <div className="formula-defs">
              {st.view === 'cell' ? (
                <>
                  <LiveFormula tex={CONTACT_FORMULAS[st.structure]} display={false} highlight={st.highlight} onHighlight={handleFormulaHighlight} pulse={st.pulse} />
                  <LiveFormula tex={VOLUME_FORMULAS[st.structure]} display={false} highlight={st.highlight} onHighlight={handleFormulaHighlight} pulse={st.pulse} />
                </>
              ) : (
                <>
                  <LiveFormula tex={STACK_CA_FORMULA} display={false} highlight={st.highlight} onHighlight={handleFormulaHighlight} pulse={st.pulse} />
                  <LiveFormula tex={STACK_FMAX_FORMULA} display={false} highlight={st.highlight} onHighlight={handleFormulaHighlight} pulse={st.pulse} />
                </>
              )}
            </div>
          </>
        )}

        {st.view === 'cell' ? (
          st.show14Lattices ? (
            <dl className="values">
              <dt>{v.structure}</dt>
              <dd>
                {s.bravais14.systems[bravaisEntry.system]} {bravaisEntry.centering}
              </dd>
              <dt>{v.pointsCell}</dt>
              <dd className="num">{bravais3D.pointsPerCell}</dd>
              <dt>{v.bravais14Cell}</dt>
              <dd>{s.bravais14.constraints[bravaisEntry.system]}</dd>
              <dt>{v.bravais14Omega}</dt>
              <dd className="num">
                {formatNumber(bravais3D.omegaOverA3, 3)} a³ (V = {formatNumber(bravais3D.cellVolumeOverA3, 3)} a³)
              </dd>
            </dl>
          ) : (
            <dl className="values">
              <dt>{v.structure}</dt>
              <dd>
                {s.structures.fullNames[st.structure]}
                {activePreset?.symbol ? ` · ${activePreset.symbol}` : ''}
                {activePresetNote ? <span className="sub note">{activePresetNote}</span> : null}
              </dd>

              <dt>{v.bravais}</dt>
              <dd>{analysis.isBravais ? v.bravaisYes : v.bravaisNoHcp}</dd>

              <dt>{v.pointsCell}</dt>
              <dd className="num">
                {analysis.kind === 'hex' || analysis.kind === 'hcp'
                  ? v.hexPointsNote(analysis.conventionalCounting.total)
                  : `${analysis.conventionalCounting.total} (${s.scene.countingTerms(analysis.conventionalCounting)})`}
              </dd>

              <dt>{v.primitiveCell}</dt>
              <dd className="num">
                Ω = {volText(analysis.omega, analysis.omegaOverA3)} · {v.angleWord}{' '}
                {formatNumber(analysis.primitiveAngleDeg, analysis.kind === 'bcc' ? 2 : 0)}°
              </dd>

              <dt>{v.contactRadius}</dt>
              <dd className="num">
                R = {distText(analysis.rCurrent, analysis.rCurrent / analysis.aDisplay, 3)}
                <span className="sub note">
                  {v.atContact} <Tex tex="R_{\mathrm{cont}}" /> = {distText(analysis.rContact, analysis.rContactOverA, 3)}
                </span>
              </dd>

              <dt>{v.packing}</dt>
              <dd className="num">
                f = {formatNumber(analysis.fCurrent, 2)}
                {st.rFactor < 0.995 && (
                  <span className="sub note">
                    {v.atContact} f = {formatNumber(analysis.fContact, 2)}
                  </span>
                )}
              </dd>

              <dt>{v.firstNeighbors}</dt>
              <dd className="num">
                {analysis.firstShell.distances.length === 1 ? (
                  <>
                    {analysis.firstShell.count} {v.neighborsAt}{' '}
                    {distText(analysis.firstShell.distances[0].distance, analysis.firstShell.distances[0].distanceOverA, 3)}
                  </>
                ) : (
                  <>
                    {analysis.firstShell.count} ={' '}
                    {analysis.firstShell.distances.map((d) => d.count).join(' + ')}
                    <span className="sub note">
                      {analysis.firstShell.distances
                        .map((d) => `${d.count} ${v.neighborsAt} ${distText(d.distance, d.distanceOverA, 4)}`)
                        .join(' · ')}
                    </span>
                  </>
                )}
              </dd>

              {analysis.secondShell && (
                <>
                  <dt>{v.secondNeighbors}</dt>
                  <dd className="num">
                    {analysis.secondShell.count} {v.neighborsAt}{' '}
                    {distText(analysis.secondShell.distance, analysis.secondShell.distanceOverA, 3)}
                  </dd>
                </>
              )}
            </dl>
          )
        ) : (
          <dl className="values">
            <dt>{v.stackingSeq}</dt>
            <dd className="num">
              {st.layers.join(' ')} ({v.layersCount(st.layers.length)})
            </dd>
            <dt>{v.stackingType}</dt>
            <dd>{s.stack.verdicts[stackRecognition.kind]}</dd>
            <dt>{v.caLabel}</dt>
            <dd className="num">
              {formatNumber(stackRecognition.kind === 'fcc' ? IDEAL_C_OVER_A : st.cOverA, 3)}
            </dd>
            <dt>{v.packing}</dt>
            <dd className="num">f = {formatNumber(stackAnalysis.fContact, 2)}</dd>
            <dt>{v.firstNeighbors}</dt>
            <dd className="num">
              {stackAnalysis.firstShell.distances.length === 1
                ? `${stackAnalysis.firstShell.count} ${v.neighborsAt} ${formatNumber(stackAnalysis.firstShell.distances[0].distanceOverA, 4)} a`
                : `${stackAnalysis.firstShell.count} = ${stackAnalysis.firstShell.distances.map((d) => `${d.count} ${v.neighborsAt} ${formatNumber(d.distanceOverA, 4)} a`).join(' + ')}`}
            </dd>
          </dl>
        )}
      </Panel>
      <GuidePanel guide={s.guide} onHighlight={handleFormulaHighlight} highlight={st.highlight} />
    </div>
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

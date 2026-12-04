/**
 * Sezione «Direzioni e piani: indici di Miller» (Cristallografia, dispensa §11, §12–§14).
 *
 * Due viste:
 * 1. «Dal piano agli indici» (`CrystalViewer3D`): intercette p, q, r sugli assi a, b, c
 *    (maniglie 3D + cursori + pulsante ∞), tabella viva a 4 passi, modo inverso (hkl) → piano,
 *    strumento «Direzioni [uvw]» (P₁ → P₂ o stepper u, v, w e famiglia ⟨uvw⟩), strumento
 *    «Cella non cubica» (b/a, c/a, α, β, γ e angolo fra [hkl] e la normale).
 * 2. «Famiglie in 2D» (`LatticeView2D`): famiglia di rette (hk), spaziatura d e verifica
 *    che ogni retta della famiglia primitiva contiene punti reticolari.
 */
import { useMemo, type JSX } from 'react'
import { validAngleRange, type CrystalSystem } from '../../physics'
import { Panel, PresetMenu, Stepper, ToolToggle } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { GuidePanel } from '../../ui/GuidePanel'
import { FOLLOW, GLIDE, useTweened } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { RichText, Tex } from '../../ui/tex'
import { CrystalViewer3D } from '../../viz/CrystalViewer3D'
import { LiveFormula } from '../../viz/LiveFormula'
import { Family2DView } from './Family2DView'
import {
  dSpacingFormula,
  DIRECTION_FORMULA,
  FAMILY_2D_FORMULA,
  MILLER_DEFINITION_FORMULA,
  NORMAL_ANGLE_FORMULA
} from './formulas'
import {
  A_PARAM,
  DIRECTION_PRESETS,
  FAMILY_2D_PRESETS,
  FINITE_INTERCEPTS,
  HKL_MAX,
  HKL_MIN,
  MILLER_PRESETS,
  NON_CUBIC_SYSTEMS,
  POINT_FRAC_CHOICES,
  type DirectionPresetId,
  type Lattice2DPresetId,
  type NonCubicSystemId,
  type PresetId
} from './manifest'
import {
  analyze2DFamily,
  analyzeDirection,
  analyzeMillerPlane,
  buildMillerScene,
  formatIndicesText,
  formatInterceptText,
  interceptIndex,
  params2DFromDrag,
  texFraction,
  texIndices,
  texIndicesSubscript,
  texIntercept
} from './model'
import { SectionSlider } from './SectionSlider'
import { useMillerStore } from './store'
import { strings as s } from './strings'
import './crystal-miller.css'

const DEG = Math.PI / 180
const PRESET_OPTIONS = MILLER_PRESETS.map((p) => ({ id: p.id, label: s.params.presets[p.id] }))
const LATTICE_2D_IDS: readonly Lattice2DPresetId[] = ['square', 'rectangular', 'hexagonal', 'oblique']
const AXIS_SYMBOLS = ['p', 'q', 'r'] as const
const HKL_SYMBOLS = ['h', 'k', 'l'] as const
const UVW_SYMBOLS = ['u', 'v', 'w'] as const

const texNum = (n: number, digits: number): string => formatNumber(n, digits).replace(/,/g, '{,}')

function coordLabel(x: number): string {
  if (Math.abs(x - 0.5) < 1e-6) return '½'
  return String(Math.round(x))
}

export function MillerSection(): JSX.Element {
  const st = useMillerStore()
  const setHighlight = st.setHighlight
  const transition = st.transition === 'glide' ? GLIDE : FOLLOW

  const activeSystem: CrystalSystem = st.nonCubicOpen ? st.nonCubicSystem : 'cubic'

  // ── Analisi 3D (piano + direzione) ──
  const plane = useMemo(
    () =>
      analyzeMillerPlane({
        mode: st.mode,
        intercepts: st.intercepts,
        hklInput: st.hklInput,
        a: st.a,
        system: activeSystem,
        cellParams: st.cellParams
      }),
    [st.mode, st.intercepts, st.hklInput, st.a, activeSystem, st.cellParams]
  )

  const dir = useMemo(
    () =>
      analyzeDirection({
        mode: st.directionMode,
        uvwInput: st.uvwInput,
        p1: st.p1,
        p2: st.p2,
        system: activeSystem
      }),
    [st.directionMode, st.uvwInput, st.p1, st.p2, activeSystem]
  )

  const scene3D = useMemo(
    () =>
      buildMillerScene(plane, dir, {
        showDirections: st.showDirections,
        nonCubicOpen: st.nonCubicOpen
      }),
    [plane, dir, st.showDirections, st.nonCubicOpen]
  )

  // ── Analisi 2D (Vista 2) ──
  const shown2D = useTweened(
    { a: st.lattice2dParams.a, ratio: st.lattice2dParams.ratio, phiDeg: st.lattice2dParams.phiDeg },
    transition
  )
  const family2D = useMemo(() => analyze2DFamily(st.lattice2dParams, st.hk2d), [st.lattice2dParams, st.hk2d])

  // ── Barra degli strumenti ──
  const tools = (
    <>
      <div className={'miller-seg' + (st.view === 'plane3d' ? ' has-tools' : '')} role="group" aria-label={s.views.group}>
        <ToolToggle pressed={st.view === 'plane3d'} onToggle={() => st.setView('plane3d')}>
          {s.views.plane3d}
        </ToolToggle>
        <ToolToggle pressed={st.view === 'family2d'} onToggle={() => st.setView('family2d')}>
          {s.views.family2d}
        </ToolToggle>
      </div>
      {st.view === 'plane3d' && (
        <>
          <ToolToggle
            pressed={st.showDirections}
            quantity="hkl"
            onToggle={st.toggleDirections}
            title={s.tools.directionsTitle}
          >
            {s.tools.directions}
          </ToolToggle>
          <ToolToggle
            pressed={st.nonCubicOpen}
            onToggle={st.toggleNonCubic}
            title={s.tools.nonCubicTitle}
          >
            {s.tools.nonCubic}
          </ToolToggle>
        </>
      )}
    </>
  )

  // ── Parametri sotto la scena ──
  const monoRange = validAngleRange('monoclinic')!
  const monoMinDeg = Math.round(monoRange.min / DEG) + 30
  const monoMaxDeg = Math.round(monoRange.max / DEG) - 30
  const showB = st.nonCubicSystem === 'orthorhombic' || st.nonCubicSystem === 'monoclinic' || st.nonCubicSystem === 'triclinic'
  const showC = true
  const showAlpha = st.nonCubicSystem === 'triclinic'
  const showBeta = st.nonCubicSystem === 'monoclinic' || st.nonCubicSystem === 'triclinic'
  const showGamma = st.nonCubicSystem === 'triclinic'

  const params =
    st.view === 'plane3d' ? (
      <div className="miller-params-wrap">
        <div className="miller-top-params">
          <PresetMenu
            label={s.params.presetLabel}
            freeLabel={s.params.presetFree}
            options={PRESET_OPTIONS}
            value={st.presetId}
            onSelect={(id) => st.selectPreset(id as PresetId | null)}
          />
          <div className="miller-mode-pills" role="group" aria-label={s.params.modeGroup}>
            <ToolToggle pressed={st.mode === 'intercepts'} onToggle={() => st.setMode('intercepts')}>
              {s.params.modeIntercepts}
            </ToolToggle>
            <ToolToggle pressed={st.mode === 'hkl'} onToggle={() => st.setMode('hkl')}>
              {s.params.modeHkl}
            </ToolToggle>
          </div>
          <div className="miller-a-slider">
            <SectionSlider
              quantity={A_PARAM.quantity}
              symbol={A_PARAM.symbol}
              label={s.params.aLabel}
              value={st.a}
              min={A_PARAM.min}
              max={A_PARAM.max}
              step={A_PARAM.step}
              unit={A_PARAM.unit}
              digits={A_PARAM.digits}
              active={st.highlight === 'a'}
              onChange={st.setA}
              onHighlight={setHighlight}
            />
          </div>
        </div>

        {st.mode === 'intercepts' ? (
          <div className="miller-axes-grid" role="group" aria-label={s.params.interceptsGroup}>
            {([0, 1, 2] as const).map((ax) => {
              const val = st.intercepts[ax]
              const isInf = !Number.isFinite(val)
              const idx = interceptIndex(val)
              return (
                <div key={AXIS_SYMBOLS[ax]} className="miller-axis-ctrl">
                  <SectionSlider
                    quantity="hkl"
                    symbol={AXIS_SYMBOLS[ax]}
                    label={s.params.axisLabels[ax]}
                    value={idx}
                    min={0}
                    max={FINITE_INTERCEPTS.length - 1}
                    step={1}
                    unit=""
                    digits={0}
                    widestCh={3}
                    formatValue={(i) => (isInf ? '∞' : formatInterceptText(FINITE_INTERCEPTS[Math.round(i)]))}
                    active={st.highlight === 'hkl'}
                    onChange={(i) => st.setIntercept(ax, FINITE_INTERCEPTS[Math.round(i)])}
                    onHighlight={setHighlight}
                  />
                  <button
                    type="button"
                    className="miller-inf-btn"
                    aria-pressed={isInf}
                    aria-label={s.params.axisInfAria[ax]}
                    onClick={() => st.toggleAxisInfinity(ax)}
                  >
                    {s.params.infButton}
                  </button>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="miller-hkl-row" role="group" aria-label={s.params.hklSteppersGroup}>
            {([0, 1, 2] as const).map((ax) => (
              <Stepper
                key={HKL_SYMBOLS[ax]}
                label={HKL_SYMBOLS[ax]}
                value={st.hklInput[ax]}
                min={HKL_MIN}
                max={HKL_MAX}
                onChange={(v) => st.setHklComponent(ax, v)}
                decreaseLabel={s.params.hklDec[ax]}
                increaseLabel={s.params.hklInc[ax]}
              />
            ))}
          </div>
        )}

        {st.showDirections && (
          <div className="miller-subpanel" role="region" aria-label={s.directions.group}>
            <div className="miller-subpanel-row">
              <div className="miller-mode-pills">
                <ToolToggle pressed={st.directionMode === 'uvw'} onToggle={() => st.setDirectionMode('uvw')}>
                  {s.directions.modeUvw}
                </ToolToggle>
                <ToolToggle pressed={st.directionMode === 'points'} onToggle={() => st.setDirectionMode('points')}>
                  {s.directions.modePoints}
                </ToolToggle>
              </div>
              <div className="miller-pill-strip">
                <span className="miller-strip-lbl">{s.directions.presetsLabel}</span>
                {DIRECTION_PRESETS.map((dp) => (
                  <button
                    key={dp.id}
                    type="button"
                    className={'miller-mini-pill' + (st.directionPresetId === dp.id ? ' is-active' : '')}
                    onClick={() => st.selectDirectionPreset(dp.id as DirectionPresetId)}
                  >
                    {s.directions.presets[dp.id]}
                  </button>
                ))}
              </div>
            </div>
            {st.directionMode === 'uvw' ? (
              <div className="miller-hkl-row">
                {([0, 1, 2] as const).map((ax) => (
                  <Stepper
                    key={UVW_SYMBOLS[ax]}
                    label={UVW_SYMBOLS[ax]}
                    value={st.uvwInput[ax]}
                    min={HKL_MIN}
                    max={HKL_MAX}
                    onChange={(v) => st.setUvwComponent(ax, v)}
                    decreaseLabel={s.directions.uvwDec[ax]}
                    increaseLabel={s.directions.uvwInc[ax]}
                  />
                ))}
              </div>
            ) : (
              <div className="miller-points-row">
                {(['p1', 'p2'] as const).map((which) => {
                  const pt = which === 'p1' ? st.p1 : st.p2
                  const ptLabel = which === 'p1' ? s.directions.p1Label : s.directions.p2Label
                  return (
                    <div key={which} className="miller-point-group">
                      <span className="miller-point-lbl">{ptLabel} =</span>
                      {([0, 1, 2] as const).map((ax) => (
                        <select
                          key={ax}
                          aria-label={`${ptLabel} ${s.directions.coordLabels[ax]}`}
                          value={pt[ax]}
                          onChange={(e) => st.setEndpoint(which, ax, Number(e.currentTarget.value))}
                        >
                          {POINT_FRAC_CHOICES.map((c) => (
                            <option key={c} value={c}>
                              {coordLabel(c)}
                            </option>
                          ))}
                        </select>
                      ))}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {st.nonCubicOpen && (
          <div className="miller-subpanel" role="region" aria-label={s.nonCubic.group}>
            <div className="miller-subpanel-row">
              <div className="miller-pill-strip">
                {NON_CUBIC_SYSTEMS.map((sys) => (
                  <button
                    key={sys}
                    type="button"
                    className={'miller-mini-pill' + (st.nonCubicSystem === sys ? ' is-active' : '')}
                    onClick={() => st.selectNonCubicSystem(sys as NonCubicSystemId)}
                  >
                    {s.nonCubic.systems[sys]}
                  </button>
                ))}
              </div>
              <button type="button" className="crystal3d-btn" onClick={st.toggleNonCubic}>
                {s.nonCubic.cubicReturn}
              </button>
            </div>
            <div className="miller-noncubic-sliders">
              {showB && (
                <SectionSlider
                  quantity="a"
                  symbol="b/a"
                  label={s.nonCubic.bRatio}
                  value={st.cellParams.bRatio}
                  min={0.6}
                  max={1.8}
                  step={0.01}
                  unit=""
                  digits={2}
                  active={st.highlight === 'a'}
                  onChange={(v) => st.setNonCubicParam('bRatio', v)}
                  onHighlight={setHighlight}
                />
              )}
              {showC && (
                <SectionSlider
                  quantity="a"
                  symbol="c/a"
                  label={s.nonCubic.cRatio}
                  value={st.cellParams.cRatio}
                  min={0.6}
                  max={2.0}
                  step={0.01}
                  unit=""
                  digits={2}
                  active={st.highlight === 'a'}
                  onChange={(v) => st.setNonCubicParam('cRatio', v)}
                  onHighlight={setHighlight}
                />
              )}
              {showAlpha && (
                <SectionSlider
                  symbol="\alpha"
                  label={s.nonCubic.alpha}
                  value={st.cellParams.alphaDeg}
                  min={45}
                  max={135}
                  step={1}
                  unit="°"
                  digits={0}
                  onChange={(v) => st.setNonCubicParam('alphaDeg', v)}
                />
              )}
              {showBeta && (
                <SectionSlider
                  symbol="\beta"
                  label={s.nonCubic.beta}
                  value={st.cellParams.betaDeg}
                  min={st.nonCubicSystem === 'monoclinic' ? monoMinDeg : 45}
                  max={st.nonCubicSystem === 'monoclinic' ? monoMaxDeg : 135}
                  step={1}
                  unit="°"
                  digits={0}
                  onChange={(v) => st.setNonCubicParam('betaDeg', v)}
                />
              )}
              {showGamma && (
                <SectionSlider
                  symbol="\gamma"
                  label={s.nonCubic.gamma}
                  value={st.cellParams.gammaDeg}
                  min={45}
                  max={135}
                  step={1}
                  unit="°"
                  digits={0}
                  onChange={(v) => st.setNonCubicParam('gammaDeg', v)}
                />
              )}
            </div>
          </div>
        )}
      </div>
    ) : (
      <div className="miller-params-wrap">
        <div className="miller-top-params">
          <div className="miller-pill-strip" role="group" aria-label={s.view2d.latticeGroup}>
            {LATTICE_2D_IDS.map((lid) => (
              <button
                key={lid}
                type="button"
                className={'miller-mini-pill' + (st.lattice2dPreset === lid ? ' is-active' : '')}
                onClick={() => st.selectLattice2DPreset(lid)}
              >
                {s.view2d.lattices[lid]}
              </button>
            ))}
          </div>
          <div className="miller-pill-strip" role="group" aria-label={s.view2d.familyGroup}>
            {FAMILY_2D_PRESETS.map(([hh, kk]) => {
              const active = st.hk2d[0] === hh && st.hk2d[1] === kk
              return (
                <button
                  key={`${hh},${kk}`}
                  type="button"
                  className={'miller-mini-pill' + (active ? ' is-active' : '')}
                  onClick={() => st.selectHk2dPreset([hh, kk])}
                >
                  {formatIndicesText([hh, kk])}
                </button>
              )
            })}
          </div>
          <div className="miller-hkl-row">
            <Stepper
              label={s.view2d.hLabel}
              value={st.hk2d[0]}
              min={HKL_MIN}
              max={HKL_MAX}
              onChange={(v) => st.setHk2d(0, v)}
              decreaseLabel={s.view2d.hDec}
              increaseLabel={s.view2d.hInc}
            />
            <Stepper
              label={s.view2d.kLabel}
              value={st.hk2d[1]}
              min={HKL_MIN}
              max={HKL_MAX}
              onChange={(v) => st.setHk2d(1, v)}
              decreaseLabel={s.view2d.kDec}
              increaseLabel={s.view2d.kInc}
            />
          </div>
        </div>
        <div className="miller-2d-sliders">
          <SectionSlider
            quantity="a"
            symbol="a_1"
            label={s.view2d.aLabel}
            value={st.lattice2dParams.a}
            min={1.4}
            max={4.8}
            step={0.05}
            unit="Å"
            digits={2}
            active={st.highlight === 'a'}
            onChange={(v) => st.setLattice2DParam('a', v)}
            onHighlight={setHighlight}
          />
          <SectionSlider
            quantity="a"
            symbol="a_2/a_1"
            label={s.view2d.ratioLabel}
            value={st.lattice2dParams.ratio}
            min={0.6}
            max={2.0}
            step={0.01}
            unit=""
            digits={2}
            active={st.highlight === 'a'}
            onChange={(v) => st.setLattice2DParam('ratio', v)}
            onHighlight={setHighlight}
          />
          <SectionSlider
            symbol="\varphi"
            label={s.view2d.phiLabel}
            value={st.lattice2dParams.phiDeg}
            min={35}
            max={145}
            step={1}
            unit="°"
            digits={0}
            onChange={(v) => st.setLattice2DParam('phiDeg', v)}
          />
        </div>
      </div>
    )

  // ── Scena centrale ──
  const systemTitle = st.nonCubicOpen ? s.nonCubic.systems[st.nonCubicSystem] : s.scene.cubicLabel

  const scene =
    st.view === 'plane3d' ? (
      <SceneView tag={s.views.plane3dTag}>
        <div className="miller-stage">
          <div className="miller-topstrip">
            <div className="miller-chip" aria-live="polite">
              <span className="miller-chip-title">
                {plane.valid ? (
                  <>
                    <Tex tex={`\\htmlData{q=hkl}{${texIndices(plane.hkl)}}`} />
                    {' · '}
                    {systemTitle}
                  </>
                ) : (
                  s.scene.invalidPlaneTitle
                )}
              </span>
              <span className="miller-chip-note num">
                {!plane.cellValid ? (
                  s.scene.invalidCellNote
                ) : plane.valid && plane.dSpacing !== null ? (
                  <>
                    <Tex
                      tex={`\\htmlData{q=hkl}{d_{${texIndicesSubscript(plane.hkl)}}} = ${texNum(plane.dSpacing, 3)}\\ \\text{Å}`}
                    />
                    {plane.commonFactor === 2 ? ` · ${s.scene.halvedPlanesChip}` : ''}
                    {st.nonCubicOpen ? ` · ${s.nonCubic.systemNotes[st.nonCubicSystem]}` : ''}
                  </>
                ) : (
                  s.scene.invalidPlaneNote
                )}
              </span>
            </div>
            {(st.nonCubicOpen || st.showDirections) && (
              <div className="miller-badges">
                {st.nonCubicOpen && plane.valid && plane.angleToNormalDeg !== null && (
                  <span
                    className={'miller-badge num' + (plane.angleToNormalDeg > 0.005 ? ' is-warn' : '')}
                    aria-live="polite"
                  >
                    <Tex
                      tex={`\\angle(${texIndices(plane.hkl, '[', ']')},\\,\\mathbf{n}_\\perp) = ${texNum(plane.angleToNormalDeg, 2)}^\\circ`}
                    />
                  </span>
                )}
                {st.showDirections && dir.valid && (
                  <span className="miller-badge num" aria-live="polite">
                    <Tex
                      tex={`\\htmlData{q=hkl}{${texIndices(dir.uvw, '[', ']')}} \\cdot \\langle ${texIndices(dir.uvw, '', '')}\\rangle = ${dir.multiplicity ?? '—'}`}
                    />
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="miller-canvas-wrap">
            <CrystalViewer3D
              scene={scene3D.scene}
              frame={scene3D.frame}
              transition={transition}
              labels={{
                ariaLabel: s.views.plane3dAria,
                ...(st.mode === 'intercepts' ? s.viewerLabels : s.viewerLabelsInverse)
              }}
              highlight={st.highlight}
              onHandleDrag={(id, t) => {
                const axis = id === 'p' ? 0 : id === 'q' ? 1 : 2
                st.setIntercept(axis, t)
              }}
              minHeight={240}
            />
          </div>
        </div>
      </SceneView>
    ) : (
      <SceneView tag={s.views.family2dTag} hint={s.view2d.hint}>
        <div className="miller-stage">
          <div className="miller-topstrip">
            <div className="miller-chip" aria-live="polite">
              <span className="miller-chip-title">
                {family2D.valid ? (
                  <>
                    <Tex tex={`\\htmlData{q=hkl}{${texIndices(family2D.hk)}}`} />
                    {' · '}
                    {s.view2d.kinds[family2D.kind]}
                  </>
                ) : (
                  s.scene.invalid2dTitle
                )}
              </span>
              <span className="miller-chip-note num">
                {family2D.valid && family2D.dSpacing !== null ? (
                  <Tex
                    tex={`\\htmlData{q=hkl}{d_{${texIndicesSubscript(family2D.hk)}}} = ${texNum(family2D.dSpacing, 3)}\\ \\text{Å}`}
                  />
                ) : (
                  s.scene.invalid2dNote
                )}
              </span>
            </div>
            {family2D.valid && (
              <div className="miller-badges">
                <span className={'miller-badge num' + (family2D.commonFactor === 1 ? ' is-ok' : '')}>
                  {family2D.commonFactor === 1
                    ? s.scene.allPoints2dChip(family2D.checkedPoints)
                    : s.scene.subPlanes2dChip(family2D.commonFactor)}
                </span>
              </div>
            )}
          </div>
          <div className="miller-canvas-wrap">
            <Family2DView
              params={shown2D}
              targetParams={st.lattice2dParams}
              hk={st.hk2d}
              highlight={st.highlight}
              onDragVector={(id, p) => st.setLattice2DFromDrag(params2DFromDrag(id, p, st.lattice2dParams))}
            />
          </div>
        </div>
      </SceneView>
    )

  // ── Colonna destra: Formula viva, Tabella 4 passi, Valori e Guida ──
  const v = s.values
  const interceptTexList = plane.intercepts.map(texIntercept).join(',\\ ')
  const recipTexList = plane.reciprocals.map(texFraction).join(',\\ ')
  const subHkl = plane.valid ? texIndicesSubscript(plane.hkl) : 'hkl'
  const subPrim = plane.valid ? texIndicesSubscript(plane.primitiveHkl) : 'hkl'

  const aside = (
    <>
      <Panel title={s.formula.title} className="formula-panel miller-formula-panel">
        {st.view === 'plane3d' ? (
          <>
            <LiveFormula
              tex={MILLER_DEFINITION_FORMULA}
              highlight={st.highlight}
              onHighlight={setHighlight}
              pulse={st.pulse}
              ariaLabel={s.formula.aria3d}
              className="formula-main"
            />
            <div className="formula-defs">
              <LiveFormula
                tex={dSpacingFormula(activeSystem)}
                display={false}
                highlight={st.highlight}
                onHighlight={setHighlight}
                pulse={st.pulse}
              />
              {st.showDirections && (
                <LiveFormula
                  tex={DIRECTION_FORMULA}
                  display={false}
                  highlight={st.highlight}
                  onHighlight={setHighlight}
                  pulse={st.pulse}
                />
              )}
              {st.nonCubicOpen && (
                <LiveFormula
                  tex={NORMAL_ANGLE_FORMULA}
                  display={false}
                  highlight={st.highlight}
                  onHighlight={setHighlight}
                  pulse={st.pulse}
                />
              )}
            </div>

            <div className="miller-steps" aria-label={s.table.title}>
              <table className="miller-steps-table">
                <thead>
                  <tr>
                    <th>{s.table.colIntercepts}</th>
                    <th>{s.table.colReciprocals}</th>
                    <th>{s.table.colMultiplier}</th>
                    <th>{s.table.colIndices}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="num">
                      <Tex tex={interceptTexList} />
                    </td>
                    <td className="num">
                      <Tex tex={recipTexList} />
                    </td>
                    <td className="num">
                      {plane.multiplier > 1 ? <Tex tex={`\\times ${plane.multiplier}`} /> : s.table.noOp}
                    </td>
                    <td className="num miller-hkl-cell" data-q={plane.valid ? 'hkl' : undefined}>
                      {plane.valid ? (
                        <Tex tex={`\\htmlData{q=hkl}{${texIndices(plane.hkl)}}`} />
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
              {plane.valid && plane.commonFactor > 1 && (
                <p className="miller-unreduced-note">
                  <RichText
                    text={
                      plane.commonFactor === 2
                        ? s.table.halvedNote
                        : s.table.reducedFactorNote(plane.commonFactor)
                    }
                  />
                </p>
              )}
            </div>

            <dl className="values">
              <dt>{v.familyPlanes}</dt>
              <dd className="num">
                {plane.valid ? (
                  <>
                    <Tex tex={`\\htmlData{q=hkl}{${texIndices(plane.hkl, '\\{', '\\}')}}`} />
                    {plane.planeMultiplicity !== null ? ` · ${v.planesCount(plane.planeMultiplicity)}` : ''}
                  </>
                ) : (
                  '—'
                )}
              </dd>

              <dt>{v.spacing}</dt>
              <dd className="num">
                {plane.valid && plane.dSpacing !== null ? (
                  <>
                    <Tex
                      tex={`\\htmlData{q=hkl}{d_{${subHkl}}} = ${texNum(plane.dSpacing, 3)}\\ \\text{Å}`}
                    />
                    {!st.nonCubicOpen && (
                      <span className="sub">
                        {' '}
                        ({formatNumber(plane.dSpacing / st.a, 4)} a
                        {plane.commonFactor === 2 && (
                          <>
                            {' = '}
                            <Tex tex={`\\htmlData{q=hkl}{d_{${subPrim}}}/2`} />
                          </>
                        )}
                        )
                      </span>
                    )}
                    {st.nonCubicOpen && plane.commonFactor === 2 && plane.dPrimitive !== null && (
                      <span className="sub note">
                        <Tex tex={`\\htmlData{q=hkl}{d_{${subHkl}}} = \\htmlData{q=hkl}{d_{${subPrim}}}/2`} />
                      </span>
                    )}
                  </>
                ) : (
                  '—'
                )}
              </dd>

              <dt>{v.angleLabel}</dt>
              <dd className="num">
                {plane.valid && plane.angleToNormalDeg !== null ? (
                  !st.nonCubicOpen ? (
                    v.angleZeroCubic
                  ) : plane.angleToNormalDeg < 0.005 ? (
                    v.angleZeroSpecial
                  ) : (
                    v.angleNonZero(formatNumber(plane.angleToNormalDeg, 2))
                  )
                ) : (
                  '—'
                )}
              </dd>

              {st.showDirections && (
                <>
                  <dt>{v.directionLabel}</dt>
                  <dd className="num">
                    {dir.valid ? (
                      <>
                        <Tex tex={`\\htmlData{q=hkl}{${texIndices(dir.uvw, '[', ']')}}`} />
                        {dir.mode === 'points' && (
                          <span className="sub">
                            {' '}
                            ({dir.p1.map(coordLabel).join('')} → {dir.p2.map(coordLabel).join('')})
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="sub">{v.directionInvalid}</span>
                    )}
                  </dd>

                  <dt>{v.directionFamily}</dt>
                  <dd className="num">
                    {dir.valid ? (
                      <>
                        <Tex tex={`\\htmlData{q=hkl}{\\langle ${texIndices(dir.uvw, '', '')}\\rangle}`} />
                        {dir.multiplicity !== null ? ` · ${v.directionsCount(dir.multiplicity)}` : ''}
                      </>
                    ) : (
                      '—'
                    )}
                  </dd>
                </>
              )}
            </dl>
          </>
        ) : (
          <>
            <LiveFormula
              tex={FAMILY_2D_FORMULA}
              highlight={st.highlight}
              onHighlight={setHighlight}
              pulse={st.pulse}
              ariaLabel={s.formula.aria2d}
              className="formula-main"
            />
            <dl className="values">
              <dt>{v.intercepts2d}</dt>
              <dd className="num">
                {family2D.valid ? (
                  <Tex
                    tex={`${texIntercept(st.hk2d[0] === 0 ? Infinity : 1 / st.hk2d[0])}\\,${qLabel('a_1')},\\; ${texIntercept(st.hk2d[1] === 0 ? Infinity : 1 / st.hk2d[1])}\\,${qLabel('a_2')}`}
                  />
                ) : (
                  '—'
                )}
              </dd>

              <dt>{v.spacing}</dt>
              <dd className="num">
                {family2D.valid && family2D.dSpacing !== null ? (
                  <Tex
                    tex={`\\htmlData{q=hkl}{d_{${texIndicesSubscript(family2D.hk)}}} = ${texNum(family2D.dSpacing, 3)}\\ \\text{Å}`}
                  />
                ) : (
                  '—'
                )}
              </dd>

              <dt>{v.lineSpacing2d}</dt>
              <dd className="num">
                {family2D.valid && family2D.sParallel !== null && family2D.linearDensity !== null ? (
                  <>
                    {formatNumber(family2D.sParallel, 3)} Å
                    <span className="sub note">
                      {v.density2d}: {formatNumber(family2D.linearDensity, 3)} Å⁻¹
                    </span>
                  </>
                ) : (
                  '—'
                )}
              </dd>

              <dt>{v.verification2d}</dt>
              <dd>
                {family2D.valid ? (
                  family2D.commonFactor === 1 ? (
                    v.verificationPrimitive(family2D.checkedPoints)
                  ) : (
                    <RichText text={v.verificationScaled(family2D.checkedPoints, family2D.commonFactor)} />
                  )
                ) : (
                  '—'
                )}
              </dd>

              <dt>{v.lattice2dLabel}</dt>
              <dd className="num">
                {s.view2d.kinds[family2D.kind]} · |a₁| = {formatNumber(st.lattice2dParams.a, 2)} Å · |a₂| ={' '}
                {formatNumber(st.lattice2dParams.a * st.lattice2dParams.ratio, 2)} Å · φ ={' '}
                {formatNumber(st.lattice2dParams.phiDeg, 0)}°
              </dd>
            </dl>
          </>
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

function qLabel(sym: string): string {
  return `\\htmlData{q=a}{\\mathbf{${sym}}}`
}

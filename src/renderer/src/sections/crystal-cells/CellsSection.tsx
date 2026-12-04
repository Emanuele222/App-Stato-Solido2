/**
 * Sezione «Celle: primitiva, convenzionale, Wigner–Seitz» (Cristallografia, incarico 20).
 * Dispensa «Struttura cristallina» §5 (r. 352–529): celle unitarie e primitive, convenzionali,
 * Wigner–Seitz, conteggio dei punti, «NaCl» 2D, triangolo.
 *
 * Due viste, una alla volta a tutta altezza:
 * 1. «Prova a costruire la cella» (2D): motivo, forma con l'origine trascinabile, conteggio
 *    a frazioni, «Trasla per tutti gli R» con vuoti e sovrapposizioni, costruzione di WS;
 * 2. «Wigner–Seitz in 3D»: SC, BCC, FCC con vicini, facce e cella cubica.
 */
import { useMemo, type JSX } from 'react'
import { cross2, polygonArea, sub2, type Vec2 } from '../../physics'
import { Panel, ParamSlider, PresetMenu, Stepper, ToolToggle } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { GuidePanel } from '../../ui/GuidePanel'
import { FOLLOW, GLIDE, useTweened } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { Tex } from '../../ui/tex'
import { LiveFormula } from '../../viz/LiveFormula'
import { BuildCellView } from './BuildCellView'
import {
  AREA_FORMULA,
  areaRatioFormula,
  countFormula,
  cubeCountFormula,
  MULTIPLICITY_2D,
  MULTIPLICITY_3D,
  VOLUME_FORMULA
} from './formulas'
import { A3D, LATTICES_2D, LATTICES_3D, NACL2D_D, TRANSLATE_ANIMATION_MS, WS_STEPS, type Lattice2DId, type Lattice3DId, type ShapeId } from './manifest'
import {
  analyzeShape,
  conventionalCubeCount,
  coverageOf,
  coverageVerdict,
  formatCount,
  formatCubeCount,
  formatFraction,
  latticeFor,
  nearestAtomDistance,
  padPolygon,
  shapesFor,
  texCount,
  texCubeCount,
  texFraction,
  ws3DInfo,
  type CoverageVerdict,
  type Rect
} from './model'
import { useCellsStore } from './store'
import { strings as s } from './strings'
import { useToolProgress } from './useToolProgress'
import { WignerSeitz3DView } from './WignerSeitz3DView'
import './crystal-cells.css'

const LATTICE_OPTIONS = LATTICES_2D.map((id) => ({ id, label: s.params.lattices[id] }))
const LATTICE3D_OPTIONS = LATTICES_3D.map((id) => ({ id, label: s.params.lattices3D[id] }))

/** Finestra fissa per motivo (Å), attorno alle forme di partenza. */
function viewWindow(id: Lattice2DId): { win: Rect; big: Rect; cover: Rect } {
  const l = latticeFor(id)
  const c: Vec2 = id === 'nacl' ? [NACL2D_D, NACL2D_D] : [(l.a1[0] + l.a2[0]) / 2, (l.a1[1] + l.a2[1]) / 2]
  const half = id === 'nacl' ? 3.2 * NACL2D_D : 8.4
  const r = (k: number): Rect => ({ xMin: c[0] - k * half, xMax: c[0] + k * half, yMin: c[1] - k * half, yMax: c[1] + k * half })
  // `cover`: dove si calcolano vuoti e sovrapposizioni (canvas fino a 2,2 volte più largo che alto)
  return { win: r(1), big: r(3), cover: r(2.3) }
}

export function CellsSection(): JSX.Element {
  const st = useCellsStore()
  const setHighlight = st.setHighlight
  const transition = st.transition === 'glide' ? GLIDE : FOLLOW

  // ── vista 1: forma di arrivo e forma mostrata (interpolata) ──
  const target = useMemo(() => latticeFor(st.lattice2d), [st.lattice2d])
  const analysis = useMemo(() => analyzeShape(st.lattice2d, st.shape, st.offset, st.allR), [st.lattice2d, st.shape, st.offset, st.allR])
  const local = useMemo(() => padPolygon(analysis.def.local), [analysis.def.local])
  const atomD = nearestAtomDistance(st.lattice2d)
  const isNaCl = st.lattice2d === 'nacl'
  const tweenTarget = {
    a1x: target.a1[0],
    a1y: target.a1[1],
    a2x: target.a2[0],
    a2y: target.a2[1],
    ox: analysis.origin[0],
    oy: analysis.origin[1],
    p0x: local[0][0],
    p0y: local[0][1],
    p1x: local[1][0],
    p1y: local[1][1],
    p2x: local[2][0],
    p2y: local[2][1],
    p3x: local[3][0],
    p3y: local[3][1],
    p4x: local[4][0],
    p4y: local[4][1],
    p5x: local[5][0],
    p5y: local[5][1],
    cl: isNaCl ? 1 : 0,
    rA: isNaCl ? 0.22 * atomD : 0.13 * atomD,
    rB: 0.32 * NACL2D_D
  }
  const tw = useTweened(tweenTarget, transition)
  const shownLattice = useMemo(() => ({ a1: [tw.a1x, tw.a1y] as Vec2, a2: [tw.a2x, tw.a2y] as Vec2 }), [tw.a1x, tw.a1y, tw.a2x, tw.a2y])
  const shownOrigin: Vec2 = [tw.ox, tw.oy]
  const shownShape: Vec2[] = [
    [tw.ox + tw.p0x, tw.oy + tw.p0y],
    [tw.ox + tw.p1x, tw.oy + tw.p1y],
    [tw.ox + tw.p2x, tw.oy + tw.p2y],
    [tw.ox + tw.p3x, tw.oy + tw.p3y],
    [tw.ox + tw.p4x, tw.oy + tw.p4y],
    [tw.ox + tw.p5x, tw.oy + tw.p5y]
  ]
  let drift = 0
  for (const k of Object.keys(tweenTarget) as (keyof typeof tweenTarget)[]) drift = Math.max(drift, Math.abs(tw[k] - tweenTarget[k]))
  const settled = drift < 0.25

  const view = useMemo(() => viewWindow(st.lattice2d), [st.lattice2d])
  const isWs = st.shape === 'ws'
  const cellReady = !isWs || st.wsStep >= WS_STEPS
  const translating = st.view === 'build' && st.translated && cellReady
  const progress = useToolProgress(translating ? st.translateSeq : -1, TRANSLATE_ANIMATION_MS)
  const coverage = useMemo(() => (translating ? coverageOf(analysis, view.cover) : null), [translating, analysis, view.cover])
  const verdict: CoverageVerdict | null = coverage ? coverageVerdict(analysis.def, coverage) : null
  const coverageShown = translating && progress >= 1 && settled ? coverage : null

  // ── vista 2: Wigner–Seitz 3D con a interpolato ──
  const shownA = useTweened({ a: st.a3d }, FOLLOW).a
  const ws3 = useMemo(() => ws3DInfo(st.lattice3d, shownA), [st.lattice3d, shownA])
  const ws3Target = useMemo(() => ws3DInfo(st.lattice3d, st.a3d), [st.lattice3d, st.a3d])
  const cube = useMemo(() => conventionalCubeCount(st.lattice3d, st.a3d), [st.lattice3d, st.a3d])

  // ── barra degli strumenti ──
  const tools = (
    <>
      <div className="cells-seg" role="group" aria-label={s.views.group}>
        <ToolToggle pressed={st.view === 'build'} onToggle={() => st.setView('build')}>
          {s.views.build}
        </ToolToggle>
        <ToolToggle pressed={st.view === 'ws3d'} onToggle={() => st.setView('ws3d')}>
          {s.views.ws3d}
        </ToolToggle>
      </div>
      {st.view === 'build' ? (
        <>
          <ToolToggle pressed={st.translated} onToggle={st.toggleTranslate} title={s.tools.translateTitle}>
            {s.tools.translate}
          </ToolToggle>
          {analysis.def.conventional && (
            <ToolToggle pressed={st.allR} onToggle={st.toggleAllR} title={s.tools.allRTitle}>
              {s.tools.allR}
            </ToolToggle>
          )}
        </>
      ) : (
        <ToolToggle pressed={st.showSecond} onToggle={st.toggleSecond} title={s.tools.secondTitle}>
          {s.tools.second}
        </ToolToggle>
      )}
    </>
  )

  // ── parametri ──
  const shapeOptions = shapesFor(st.lattice2d).map((id) => ({ id, label: s.params.shape(id, st.lattice2d) }))
  const params =
    st.view === 'build' ? (
      <>
        <PresetMenu
          label={s.params.latticeLabel}
          freeLabel={s.params.shapeFree}
          options={LATTICE_OPTIONS}
          value={st.lattice2d}
          onSelect={(id) => id && st.selectLattice2D(id as Lattice2DId)}
          note={s.params.latticeNotes[st.lattice2d]}
        />
        <div className="cells-row">
          <PresetMenu
            label={s.params.shapeLabel}
            freeLabel={s.params.shapeFree}
            options={shapeOptions}
            value={st.shape}
            onSelect={(id) => id && st.selectShape(id as ShapeId)}
          />
          {isWs && (
            <Stepper
              label={s.params.wsStep}
              value={st.wsStep}
              min={1}
              max={WS_STEPS}
              onChange={st.setWsStep}
              decreaseLabel={s.params.wsStepDecrease}
              increaseLabel={s.params.wsStepIncrease}
            />
          )}
          <button
            type="button"
            className="tool-toggle"
            title={s.params.resetOriginTitle}
            disabled={st.offset[0] === 0 && st.offset[1] === 0}
            onClick={st.resetOrigin}
          >
            {s.params.resetOrigin}
          </button>
        </div>
      </>
    ) : (
      <>
        <PresetMenu
          label={s.params.lattice3DLabel}
          freeLabel={s.params.shapeFree}
          options={LATTICE3D_OPTIONS}
          value={st.lattice3d}
          onSelect={(id) => id && st.selectLattice3D(id as Lattice3DId)}
        />
        <ParamSlider
          quantity="a"
          symbol="a"
          label={s.params.a3d}
          value={st.a3d}
          min={A3D.min}
          max={A3D.max}
          step={A3D.step}
          unit="Å"
          digits={A3D.digits}
          active={st.highlight === 'a'}
          onChange={st.setA3D}
          onHighlight={setHighlight}
        />
      </>
    )

  // ── scena ──
  let lamp: { on: boolean; text: string } | null = null
  if (verdict && translating && progress >= 1) {
    const m = formatFraction(analysis.ratio)
    const text =
      verdict === 'primitive'
        ? s.lamp.primitive
        : verdict === 'conventional'
          ? s.lamp.conventional(m)
          : verdict === 'overlapsConventional'
            ? s.lamp.overlapsConventional
            : verdict === 'overlaps'
              ? s.lamp.overlaps
              : st.shape === 'triangle'
                ? s.lamp.gapsTriangle
                : Math.abs(analysis.ratio - 0.5) < 1e-9
                  ? s.lamp.gapsHalf
                  : s.lamp.gaps(m)
    lamp = { on: verdict === 'primitive' || verdict === 'conventional', text }
  }

  const shapeName = s.params.shape(st.shape, st.lattice2d)
  const buildHint = isWs && st.wsStep < WS_STEPS ? s.scene.hintWs(st.wsStep) : translating ? s.scene.hintTranslated : isWs ? s.scene.hintWs(WS_STEPS) : s.scene.hintBuild

  const scene =
    st.view === 'build' ? (
      <SceneView tag={s.views.buildTag} hint={buildHint}>
        <div className="cells-stage">
          <div className="cells-topstrip">
            <div className="cells-chip">
              <span className="cells-chip-kind">{shapeName}</span>
              <span className="cells-chip-note">{isNaCl ? s.scene.legendNaCl : s.scene.legendPoints}</span>
              {isWs && st.wsStep >= WS_STEPS && <span className="cells-chip-note">{s.scene.parallelogram}</span>}
            </div>
            {lamp && (
              <div className={'cells-lamp' + (lamp.on ? ' is-on' : '')} aria-live="polite">
                <span className="cells-lamp-dot" aria-hidden="true" />
                {lamp.text}
              </div>
            )}
          </div>
          <div className="cells-canvas-wrap">
            <BuildCellView
              latticeId={st.lattice2d}
              lattice={shownLattice}
              target={target}
              clAlpha={tw.cl}
              radiusA={tw.rA}
              radiusB={tw.rB}
              shape={shownShape}
              shownOrigin={shownOrigin}
              handleOrigin={st.transition === 'glide' ? shownOrigin : analysis.origin}
              analysis={analysis}
              translated={translating}
              progress={progress}
              coverage={coverageShown}
              settled={settled}
              wsStep={st.wsStep}
              window={view.win}
              big={view.big}
              highlight={st.highlight}
              onDragOrigin={(p) => st.setOffset(sub2(p, analysis.def.baseOrigin))}
            />
          </div>
        </div>
      </SceneView>
    ) : (
      <SceneView tag={s.views.ws3dTag} hint={s.params.lattices3D[st.lattice3d]}>
        <div className="cells-stage">
          <div className="cells-topstrip">
            <div className="cells-chip">
              <span className="cells-chip-kind">{s.scene.ws3dNames[st.lattice3d]}</span>
              <span className="cells-chip-note">{s.scene.legend3D(st.lattice3d)}</span>
            </div>
          </div>
          <div className="cells-canvas-wrap">
            <WignerSeitz3DView
              latticeId={st.lattice3d}
              info={ws3}
              showSecond={st.showSecond}
              highlight={st.highlight}
              autoRotate={st.autoRotate}
              onAutoRotateChange={st.setAutoRotate}
            />
          </div>
        </div>
      </SceneView>
    )

  // ── formula viva e valori ──
  const v = s.values
  const omega2 = Math.abs(cross2(target.a1, target.a2))
  const weightsNote = analysis.def.method === 'cell' ? v.weightsCell : analysis.def.method === 'angle' ? v.weightsAngle : v.weightsCopies

  const aside =
    st.view === 'build' ? (
      <>
        <Panel title={s.formula.title} className="formula-panel cells-formula-panel">
          <LiveFormula tex={AREA_FORMULA} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} ariaLabel={s.formula.aria2D} className="formula-main" />
          <div className="formula-defs">
            <LiveFormula tex={MULTIPLICITY_2D} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
            {cellReady && (
              <>
                <LiveFormula tex={areaRatioFormula(texFraction(analysis.ratio))} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
                <LiveFormula tex={countFormula(texCount(analysis.points))} display={false} highlight={st.highlight} onHighlight={setHighlight} />
              </>
            )}
          </div>
          <dl className="values">
            <dt>{v.shape}</dt>
            <dd>{shapeName}</dd>

            {cellReady && (
              <>
                <dt>{isNaCl ? v.pointsNaCl : v.points}</dt>
                <dd>
                  <span className="num">{formatCount(analysis.points, v.none)}</span>
                  <span className="sub note">{weightsNote}</span>
                </dd>

                {isNaCl && analysis.na && analysis.cl && (
                  <>
                    <dt>{v.atoms}</dt>
                    <dd className="num">
                      {v.na} {formatFraction(analysis.na.total)} + {v.cl} {formatFraction(analysis.cl.total)}
                      <span className="sub note">
                        {v.cl}: {formatCount(analysis.cl, v.none)}
                      </span>
                    </dd>
                  </>
                )}

                <dt>{v.area}</dt>
                <dd>
                  <span className="nowrap">
                    <Tex tex="\htmlData{q=a}{A}" /> = {formatNumber(polygonArea(analysis.polygon), 2)} Å² = {formatFraction(analysis.ratio)}
                    {' '}
                    <Tex tex="\htmlData{q=a}{\Omega_2}" />
                  </span>
                  <span className="sub note">
                    <Tex tex="\htmlData{q=a}{\Omega_2}" /> = {formatNumber(omega2, 2)} Å²
                    {isWs ? ` · ${v.wsArea}` : ''}
                  </span>
                </dd>
              </>
            )}

            {isWs && st.wsStep < WS_STEPS && (
              <>
                <dt>{v.wsStep}</dt>
                <dd>{s.scene.hintWs(st.wsStep)}</dd>
              </>
            )}

            {analysis.def.conventional && (
              <>
                <dt>{v.translations}</dt>
                <dd>{st.allR ? v.allR : v.sublattice}</dd>
              </>
            )}

            {cellReady && (
              <>
                <dt>{v.coverage}</dt>
                <dd>
                  {verdict && progress >= 1 ? (
                    verdict === 'conventional' ? (
                      s.verdicts.conventional(formatFraction(analysis.ratio))
                    ) : (
                      s.verdicts[verdict]
                    )
                  ) : (
                    <span className="sub">{v.coverageHint}</span>
                  )}
                </dd>
              </>
            )}
          </dl>
        </Panel>
        <GuidePanel guide={s.guide} onHighlight={setHighlight} highlight={st.highlight} />
      </>
    ) : (
      <>
        <Panel title={s.formula.title} className="formula-panel cells-formula-panel">
          <LiveFormula tex={VOLUME_FORMULA} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} ariaLabel={s.formula.aria3D} className="formula-main" />
          <div className="formula-defs">
            <LiveFormula tex={MULTIPLICITY_3D} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
            <LiveFormula tex={cubeCountFormula(texCubeCount(cube))} display={false} highlight={st.highlight} onHighlight={setHighlight} />
          </div>
          <dl className="values">
            <dt>{v.lattice3D}</dt>
            <dd>{s.params.lattices3D[st.lattice3d]}</dd>

            <dt>{v.neighbors}</dt>
            <dd>
              {v.neighborShell(ws3Target.shells[0].count, formatNumber(ws3Target.shells[0].distance, 2), v.first)}
              <br />
              {v.neighborShell(ws3Target.shells[1].count, formatNumber(ws3Target.shells[1].distance, 2), v.second)}
            </dd>

            <dt>{v.ws3d}</dt>
            <dd>
              {s.scene.ws3dNames[st.lattice3d]}
              {st.lattice3d !== 'sc' && (
                <span className="sub note">{st.lattice3d === 'bcc' ? v.bccNote : v.fccNote}</span>
              )}
            </dd>

            <dt>{v.faces}</dt>
            <dd>{v.facesText(st.lattice3d)}</dd>

            <dt>{v.volumeWs}</dt>
            <dd>
              <span className="nowrap">
                {formatNumber(ws3Target.volume, 2)} Å³ = {v.volumeWsFrac[st.lattice3d]} ={' '}
                <Tex tex="\htmlData{q=a}{\Omega}" />
              </span>
            </dd>

            <dt>{v.conventional}</dt>
            <dd>
              <span className="nowrap">
                V = a³ = {formatNumber(st.a3d ** 3, 2)} Å³ = {formatFraction(ws3Target.m)}
                {' '}
                <Tex tex="\htmlData{q=a}{\Omega}" />
              </span>
              <span className="sub note">
                m = {formatCubeCount(cube)}
              </span>
            </dd>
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

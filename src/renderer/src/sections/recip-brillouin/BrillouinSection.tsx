/**
 * Sezione «Zone di Brillouin» (dispensa «Struttura cristallina» §§5, 13).
 *
 * Vista 1 «Zone in 2D»: piani di Bragg k·(½G) = (½G)², zone 1…4 colorate e numerate con
 * contatore delle aree tutte uguali a (2π)²/Ω₂, vettore k trascinabile con aggancio ai piani
 * di Bragg (diffrazione k′ = k − G e G responsabile) e pulsante «Ripiega» con animazione.
 * Vista 2 «Prima zona in 3D»: ottaedro troncato dell'FCC (14 facce, 4(2π/a)³, cammino
 * L–Γ–X–W–K–Γ), dodecaedro rombico del BCC (12 facce, 2(2π/a)³) e cubo dello SC.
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
import { Brillouin2DView } from './Brillouin2DView'
import { Brillouin3DView } from './Brillouin3DView'
import { SectionSlider } from './SectionSlider'
import { DEFS_2D, DEFS_3D, FORMULA_2D, FORMULA_3D, TEX } from './formulas'
import {
  A_PARAM,
  LATTICE_3D_OPTIONS,
  PRESETS_2D,
  SHELLS_PARAM,
  type Lattice2DId,
  type Lattice3DId
} from './manifest'
import {
  analyzeK2D,
  buildBrillouin2DModel,
  buildBrillouin3DModel,
  buildFoldedZone2D,
  type Brillouin2DModel,
  type Brillouin3DModel,
  type KAnalysis2D
} from './model'
import { useRecipBrillouinStore } from './store'
import { strings as s } from './strings'
import './recip-brillouin.css'

const PRESET_2D_OPTIONS = PRESETS_2D.map((p) => ({ id: p.id, label: p.label }))
const PRESET_3D_OPTIONS = LATTICE_3D_OPTIONS.map((p) => ({ id: p.id, label: p.label }))

const texNum = (x: number, digits: number): string =>
  formatNumber(x, digits).replace(/,/g, '{,}').replace(/−/g, '-')
const fmtVec = (v: Vec2, digits = 2): string => `(${formatNumber(v[0], digits)}; ${formatNumber(v[1], digits)})`
const texVec = (v: Vec2, digits = 2): string => fmtVec(v, digits).replace(/,/g, '{,}').replace(/−/g, '-')

function hoverQuantity(e: PointerEvent, setHighlight: (q: QuantityId | null) => void): void {
  const term = (e.target as Element).closest?.('[data-q]')
  const q = term?.getAttribute('data-q')
  setHighlight(isQuantityId(q) ? q : null)
}

export function BrillouinSection(): JSX.Element {
  const st = useRecipBrillouinStore()
  const setHighlight = st.setHighlight

  // Interpolazione morbida per a e per il ripiegamento (rispetta prefers-reduced-motion)
  const aTarget = useMemo(() => ({ a: st.a }), [st.a])
  const shownA = useTweened(aTarget, st.transition === 'glide' ? GLIDE : FOLLOW).a
  const foldTarget = useMemo(() => ({ fold: st.folded ? 1 : 0 }), [st.folded])
  const foldProgress = useTweened(foldTarget, GLIDE).fold

  const model2D = useMemo(
    () => buildBrillouin2DModel(st.lattice2d, shownA, st.shells),
    [st.lattice2d, shownA, st.shells]
  )
  const targetModel2D = useMemo(
    () => buildBrillouin2DModel(st.lattice2d, st.a, st.shells),
    [st.lattice2d, st.a, st.shells]
  )

  const kAnalysisShown = useMemo(
    () => analyzeK2D(model2D.recip, model2D.braggLines, st.k),
    [model2D.recip, model2D.braggLines, st.k]
  )
  const kAnalysisTarget = useMemo(
    () => analyzeK2D(targetModel2D.recip, targetModel2D.braggLines, st.k),
    [targetModel2D.recip, targetModel2D.braggLines, st.k]
  )

  const activeFoldZone = st.shells >= 2 ? Math.min(st.foldZone, st.shells) : 2
  const foldedPieces = useMemo(() => {
    const z = model2D.zones[activeFoldZone - 1]
    if (!z || activeFoldZone < 2) return []
    return buildFoldedZone2D(model2D.recip, z)
  }, [model2D.recip, model2D.zones, activeFoldZone])

  const model3D = useMemo(() => buildBrillouin3DModel(st.lattice3d, shownA), [st.lattice3d, shownA])
  const targetModel3D = useMemo(() => buildBrillouin3DModel(st.lattice3d, st.a), [st.lattice3d, st.a])

  const onDragK = useCallback((raw: Vec2, snapRadius: number) => {
    useRecipBrillouinStore.getState().dragK(raw, snapRadius)
  }, [])

  const is2D = st.view === 'zones2d'

  // ── barra degli strumenti ──
  const tools = (
    <div className="bz-seg" role="group" aria-label={s.views.group}>
      <ToolToggle pressed={is2D} onToggle={() => st.setView('zones2d')}>
        {s.views.zones2d}
      </ToolToggle>
      <ToolToggle pressed={!is2D} onToggle={() => st.setView('bz3d')}>
        {s.views.bz3d}
      </ToolToggle>
    </div>
  )

  // ── parametri ──
  const foldChoices = [2, 3, 4].filter((n) => n <= st.shells)
  const params = is2D ? (
    <>
      <PresetMenu
        label={s.params.lattice2dLabel}
        freeLabel={s.params.lattice2dFree}
        options={PRESET_2D_OPTIONS}
        value={st.lattice2d}
        onSelect={(id) => id && st.selectLattice2D(id as Lattice2DId)}
      />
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
      <SectionSlider
        symbol={s.params.shellsSymbol}
        label={s.params.shellsLabel}
        value={st.shells}
        min={SHELLS_PARAM.min}
        max={SHELLS_PARAM.max}
        step={SHELLS_PARAM.step}
        unit=""
        digits={0}
        onChange={st.setShells}
      />
      <div className="bz-fold-group">
        {foldChoices.length > 0 && (
          <div className="bz-seg" role="group" aria-label={s.params.foldZoneLabel}>
            <span className="bz-seg-label">{s.params.foldZoneLabel}</span>
            {foldChoices.map((n) => (
              <ToolToggle key={n} pressed={activeFoldZone === n} onToggle={() => st.setFoldZone(n)}>
                {s.params.foldZoneOption(n)}
              </ToolToggle>
            ))}
          </div>
        )}
        <button
          type="button"
          className="tool-toggle"
          aria-pressed={st.folded}
          disabled={st.shells < 2}
          title={s.params.foldButtonTitle}
          onClick={st.toggleFold}
        >
          {s.params.foldButton}
        </button>
      </div>
    </>
  ) : (
    <>
      <PresetMenu
        label={s.params.lattice3dLabel}
        freeLabel={s.params.lattice3dFree}
        options={PRESET_3D_OPTIONS}
        value={st.lattice3d}
        onSelect={(id) => id && st.selectLattice3D(id as Lattice3DId)}
      />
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
    </>
  )

  // ── scena ──
  const primaryHit = kAnalysisTarget.hits[0]
  const hint2D = st.folded
    ? s.scene2d.hintFolded(activeFoldZone)
    : primaryHit
      ? s.scene2d.hintBragg(`${primaryHit.line.hk[0]}, ${primaryHit.line.hk[1]}`)
      : s.scene2d.hintDefault

  const scene = is2D ? (
    <div className="bz-scene">
      <SceneView tag={s.scene2d.tag} hint={hint2D}>
        <div className="bz-stage">
          <div className="bz-chip num" aria-live="polite">
            {st.folded ? (
              <span className="bz-chip-main">{s.scene2d.chipFolded(activeFoldZone)}</span>
            ) : primaryHit ? (
              <>
                <span className="bz-chip-main is-bragg">
                  {s.scene2d.chipOnBragg(`${primaryHit.line.hk[0]}, ${primaryHit.line.hk[1]}`, kAnalysisTarget.zoneIndex)}
                </span>
                <span className="bz-chip-sub">
                  {s.scene2d.chipDiffraction(formatNumber(kAnalysisTarget.kNorm, 3), formatNumber(Math.hypot(...primaryHit.kPrime), 3))}
                </span>
              </>
            ) : (
              <span className="bz-chip-main">{s.scene2d.chipZone(kAnalysisTarget.zoneIndex)}</span>
            )}
          </div>
          <div className="bz-canvas-wrap">
            <Brillouin2DView
              model={model2D}
              kAnalysis={kAnalysisShown}
              foldZone={activeFoldZone}
              foldedPieces={foldedPieces}
              foldProgress={foldProgress}
              highlight={st.highlight}
              onDragK={onDragK}
            />
          </div>
          <div className="bz-areas num" aria-label={s.values.zoneAreaLabel}>
            <span className="bz-areas-prefix">{s.scene2d.areasPrefix}</span>
            {targetModel2D.zones.map((z) => (
              <span key={z.index} className="bz-area-pill">
                {s.scene2d.areasZone(z.index, formatNumber(z.area, 3))}
              </span>
            ))}
            <span className="bz-areas-eq">{s.scene2d.areasFormula(formatNumber(targetModel2D.zoneAreaExpected, 3))}</span>
          </div>
        </div>
      </SceneView>
    </div>
  ) : (
    <div className="bz-scene">
      <SceneView
        tag={s.scene3d.tag(st.lattice3d)}
        hint={st.lattice3d === 'fcc' ? s.scene3d.hintFcc : s.scene3d.hintOther}
      >
        <Brillouin3DView
          model={model3D}
          highlight={st.highlight}
          autoRotate={st.autoRotate}
          onAutoRotateChange={st.setAutoRotate}
        />
      </SceneView>
    </div>
  )

  // ── colonna destra ──
  const aside = (
    <>
      <Panel title={s.formula.title} className="formula-panel bz-formula-panel">
        <LiveFormula
          tex={is2D ? FORMULA_2D : FORMULA_3D}
          highlight={st.highlight}
          onHighlight={setHighlight}
          pulse={st.pulse}
          ariaLabel={is2D ? s.formula.aria2D : s.formula.aria3D}
          className="formula-main"
        />
        <div className="formula-defs">
          {(is2D ? DEFS_2D : DEFS_3D).map((tex) => (
            <LiveFormula key={tex} tex={tex} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
          ))}
        </div>
        {is2D ? (
          <Values2D model={targetModel2D} kAnalysis={kAnalysisTarget} onHighlight={setHighlight} />
        ) : (
          <Values3D model={targetModel3D} onHighlight={setHighlight} />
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

function Values2D({
  model,
  kAnalysis,
  onHighlight
}: {
  model: Brillouin2DModel
  kAnalysis: KAnalysis2D
  onHighlight: (q: QuantityId | null) => void
}): JSX.Element {
  const v = s.values
  const isSquare = model.kind === 'square'
  const piOverA = Math.PI / model.a
  const twoPiOverA = (2 * Math.PI) / model.a
  const areasList = model.zones.map((z) => `${z.index}ª = ${formatNumber(z.area, 3)}`).join(' · ')
  const primaryHit = kAnalysis.hits[0]
  const refLine = primaryHit ? primaryHit.line : kAnalysis.nearest?.line
  const refLhs = primaryHit ? primaryHit.lhs : kAnalysis.nearest?.lhs ?? 0
  const refRhs = primaryHit ? primaryHit.rhs : kAnalysis.nearest?.rhs ?? 0
  const braggDigits = !primaryHit && texNum(refLhs, 3) === texNum(refRhs, 3) ? 4 : 3
  const hkStr = refLine ? `${refLine.hk[0]}, ${refLine.hk[1]}` : ''

  return (
    <dl className="values bz-values" onPointerOver={(e) => hoverQuantity(e, onHighlight)} onPointerLeave={() => onHighlight(null)}>
      <dt>{v.latticeKind}</dt>
      <dd>
        {v.latticeKinds[model.kind]} (a = {formatNumber(model.a, 2)} Å)
      </dd>

      <dt>{v.zoneAreaLabel}</dt>
      <dd>
        <span className="bz-wrap">
          <span className="nowrap">
            <Tex tex={isSquare ? `(2\\pi/${TEX.A})^2` : `(2\\pi)^2/${TEX.OMEGA2}`} />
          </span>
          <span className="nowrap">
            <Tex tex={`= ${texNum(model.zoneAreaExpected, 3)}\\ \\text{Å}^{-2}`} />
          </span>
        </span>
        <span className="sub bz-line">{v.zoneAreasDetail(areasList)}</span>
        {isSquare && (
          <span className="sub bz-wrap">
            <span className="nowrap">
              {v.squareFirstLabel} <Tex tex={v.squareBoundsFirstTex(texNum(piOverA, 3))} />
            </span>
            <span className="nowrap">
              {v.squareSecondLabel} <Tex tex={v.squareBoundsSecondTex(texNum(twoPiOverA, 3))} />
            </span>
          </span>
        )}
      </dd>

      <dt>{v.kLabel}</dt>
      <dd>
        <span className="bz-wrap">
          <span className="nowrap">
            <Tex tex={`${TEX.K} = ${texVec(kAnalysis.k, 2)}\\ \\text{Å}^{-1}`} />
          </span>
          {isSquare && (
            <span className="sub nowrap">
              ({formatNumber(kAnalysis.k[0] / piOverA, 2)}; {formatNumber(kAnalysis.k[1] / piOverA, 2)}) π/a
            </span>
          )}
        </span>
        <span className="sub bz-wrap">
          <span className="nowrap">
            <Tex tex={`|${TEX.K}| = ${texNum(kAnalysis.kNorm, 3)}\\ \\text{Å}^{-1}`} />
          </span>
          <span>· {v.kZone(kAnalysis.zoneIndex)}</span>
        </span>
      </dd>

      <dt>{v.kReduced}</dt>
      <dd>
        {kAnalysis.zoneIndex === 1 ? (
          <span className="sub">{v.kAlreadyFirstZone}</span>
        ) : (
          <span className="nowrap">
            <Tex tex={`${TEX.K} - ${TEX.G} = ${texVec(kAnalysis.folded.k, 2)}\\ \\text{Å}^{-1}`} />
          </span>
        )}
      </dd>

      {refLine && (
        <>
          <dt>{v.braggLabel}</dt>
          <dd>
            <span className="bz-line">{primaryHit ? v.braggActive(hkStr) : v.braggNearest(hkStr)}</span>
            <span className="sub bz-wrap">
              <span className="nowrap">
                <Tex tex={`${TEX.K}\\cdot(\\tfrac{1}{2}${TEX.G}) = ${texNum(refLhs, braggDigits)}`} />
              </span>
              <span className="nowrap">
                <Tex tex={`${primaryHit ? '=' : '\\neq'}\\ (\\tfrac{1}{2}${TEX.GS})^2 = ${texNum(refRhs, braggDigits)}`} />
              </span>
            </span>
            {primaryHit && (
              <span className="bz-wrap">
                <span className="nowrap">
                  <Tex tex={`${TEX.KP} = ${texVec(primaryHit.kPrime, 2)}\\ \\text{Å}^{-1}`} />
                </span>
                <span className="nowrap">
                  <Tex tex={`|${TEX.KP}| = ${texNum(Math.hypot(...primaryHit.kPrime), 3)}\\ \\text{Å}^{-1}`} />
                </span>
              </span>
            )}
          </dd>
        </>
      )}
    </dl>
  )
}

function Values3D({ model, onHighlight }: { model: Brillouin3DModel; onHighlight: (q: QuantityId | null) => void }): JSX.Element {
  const v = s.values
  const facesText =
    model.kind === 'fcc'
      ? v.facesFcc(model.hexFaces, model.squareFaces)
      : model.kind === 'bcc'
        ? v.facesBcc(model.rhombicFaces)
        : v.facesSc(model.squareFaces)
  const volFactorTex = model.volumeFactor === 1 ? '' : `${model.volumeFactor}`
  const ptsList = model.points.map((p) => p.label).join(', ')

  return (
    <dl className="values bz-values" onPointerOver={(e) => hoverQuantity(e, onHighlight)} onPointerLeave={() => onHighlight(null)}>
      <dt>{v.polyhedronLabel}</dt>
      <dd>
        <span className="bz-line">{s.scene3d.polyNames[model.kind]}</span>
        <span className="sub bz-line">{facesText}</span>
      </dd>

      <dt>{v.recipLatticeLabel}</dt>
      <dd>{s.scene3d.recipNames[model.kind]}</dd>

      <dt>{v.volumeLabel}</dt>
      <dd>
        <span className="bz-wrap">
          <span className="nowrap">
            <Tex tex={`${volFactorTex}(2\\pi/${TEX.A})^3`} />
          </span>
          <span className="nowrap">
            <Tex tex={`= ${texNum(model.volume, 3)}\\ \\text{Å}^{-3}`} />
          </span>
        </span>
      </dd>

      <dt>{v.pointsLabel}</dt>
      <dd>
        <span className="bz-line">{ptsList}</span>
        {model.kind === 'fcc' && <span className="sub bz-line">{v.fccPathNote}</span>}
      </dd>
    </dl>
  )
}

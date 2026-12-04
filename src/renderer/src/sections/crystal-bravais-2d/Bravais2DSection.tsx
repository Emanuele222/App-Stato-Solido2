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
import { useCallback, useEffect, useMemo, useRef, useState, type JSX, type PointerEvent } from 'react'
import { toFractional2D, type Vec2 } from '../../physics'
import { Panel, PresetMenu, Stepper, ToolToggle } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { GuidePanel } from '../../ui/GuidePanel'
import { FOLLOW, GLIDE, useTweened } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { RichText, Tex } from '../../ui/tex'
import type { QuantityId } from '../../ui/theme'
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
  effectiveStructureClassification,
  formatFrac,
  formatHalfQuarter,
  latticeFromParams,
  paramsFromVectors,
  primitivePairInfo,
  rotationInfo,
  translationResult,
  type HoverTarget
} from './model'
import { PrimitivePairView } from './PrimitivePairView'
import { SectionSlider } from './SectionSlider'
import { useBravais2DStore, type AtomRef } from './store'
import { strings as s } from './strings'
import { useToolProgress } from './useToolProgress'
import './crystal-bravais-2d.css'

const PRESET_OPTIONS = LATTICE_PRESETS.map((p) => ({ id: p.id, label: s.params.presets[p.id] }))
const PAIR_OPTIONS = PAIR_PRESETS.map((p) => ({ id: p.id, label: s.params.pairs[p.id] }))
const ORIGIN: AtomRef = { n1: 0, n2: 0, j: 0 }

function classifyHoverElement(el: Element): HoverTarget | 'all-a' | null {
  const q = el.getAttribute('data-q')
  if (q === 'phi') return 'phi'
  if (q !== 'a') return null
  const txt = (el.textContent ?? '').replace(/[\s\u200B]+/g, '')
  if (txt === 'R') return 'R'
  if (txt === 'Ω2' || txt === 'Ω₂') return 'omega'
  if (/^Ω[2₂][′']$|^Ω[′'][2₂]$/.test(txt)) return 'omegap'
  if (txt === 'a1' || txt === 'a₁') return 'a1'
  if (txt === 'a2' || txt === 'a₂') return 'a2'
  if (/^a[′'][1₁]$|^a[1₁][′']$/.test(txt)) return 'a1p'
  if (/^a[′'][2₂]$|^a[2₂][′']$/.test(txt)) return 'a2p'
  return 'all-a'
}

export function Bravais2DSection(): JSX.Element {
  const st = useBravais2DStore()
  const setHighlight = st.setHighlight
  const transition = st.transition === 'glide' ? GLIDE : FOLLOW

  // evidenziazione per singolo termine (R, Ω₂, a₁, a₂, φ, a′₁, a′₂, Ω′₂)
  const [hoverTarget, setHoverTarget] = useState<HoverTarget>(null)
  const hoverSubRef = useRef<HoverTarget>(null)
  const asideRef = useRef<HTMLDivElement>(null)

  const handleFormulaHighlight = useCallback(
    (q: QuantityId | null) => {
      if (hoverSubRef.current !== null) return
      setHighlight(q)
    },
    [setHighlight]
  )

  const onAsideOverCapture = (e: PointerEvent<HTMLDivElement>): void => {
    const term = (e.target as Element).closest?.('[data-q]')
    const kind = term && asideRef.current?.contains(term) ? classifyHoverElement(term) : null
    if (kind && kind !== 'all-a') {
      hoverSubRef.current = kind
      setHoverTarget(kind)
      if (st.highlight !== null) setHighlight(null)
    } else if (kind === 'all-a') {
      hoverSubRef.current = null
      setHoverTarget(null)
    } else {
      hoverSubRef.current = null
      setHoverTarget(null)
      if (st.highlight !== null) setHighlight(null)
    }
  }

  const onAsideLeave = (): void => {
    hoverSubRef.current = null
    setHoverTarget(null)
    if (st.highlight !== null) setHighlight(null)
  }

  // reticolo: mostrato (interpolato) e di arrivo
  const shownP = useTweened(st.params, transition)
  const lattice = useMemo(() => latticeFromParams(shownP), [shownP])
  const target = useMemo(() => latticeFromParams(st.params), [st.params])

  // base: il secondo atomo nasce dal primo e vi torna; gli atomi compaiono e spariscono in dissolvenza
  const toolActive = st.view === 'lattice' ? st.tool : 'none'
  const f2Target: Frac = st.basisCount === 2 ? st.frac2 : st.frac1
  const shownB = useTweened(
    {
      f1x: st.frac1[0],
      f1y: st.frac1[1],
      f2x: f2Target[0],
      f2y: f2Target[1],
      alpha: st.basisCount === 0 || toolActive === 'rotate' ? 0 : 1
    },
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

  const structClass = useMemo(
    () => effectiveStructureClassification(target, analysisFracs, species),
    [target, analysisFracs, species]
  )
  const classification = structClass.pointLattice
  const isBravais = structClass.isBravais

  // strumenti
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

  useEffect(() => {
    const root = asideRef.current
    if (!root) return
    root.querySelectorAll<HTMLElement>('[data-q]').forEach((el) => {
      const match = hoverTarget !== null && classifyHoverElement(el) === hoverTarget
      el.classList.toggle('is-sub-on', match)
    })
  }, [hoverTarget, st.view, toolActive, st.m, hovered, st.basisCount, st.rotationOrder])

  const onDragVector = (id: 'a1' | 'a2', p: Vec2): void => {
    const next = id === 'a1' ? paramsFromVectors(p, target.a2, st.params.thetaDeg) : paramsFromVectors(target.a1, p, st.params.thetaDeg)
    st.setLatticeFromDrag(next)
  }
  const onDragAtom = (j: 0 | 1, p: Vec2): void => {
    const f = toFractional2D(target, p)
    st.setBasisFrac(j, [f[0], f[1]])
  }

  const pointKindName = s.kinds[classification.kind]
  const effectiveKindName = structClass.structure ? s.kinds[structClass.structure.kind] : null
  const speciesLabels: readonly [string, string] = st.presetId === 'nacl2d' && !st.sameSpecies ? ['Na', 'Cl'] : ['A', 'B']
  const sceneHighlight: QuantityId | null = hoverTarget === 'phi' ? null : hoverTarget !== null ? 'a' : st.highlight
  const formulaHighlight: QuantityId | null = hoverTarget !== null ? null : st.highlight

  // ── barra degli strumenti (posizione e larghezza fisse in entrambe le viste) ──
  const inLattice = st.view === 'lattice'
  const showRotateStepper = inLattice && st.tool === 'rotate'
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
      <div
        className={'bravais-tools-lattice' + (inLattice ? '' : ' is-hidden')}
        aria-hidden={!inLattice}
        inert={!inLattice}
      >
        <ToolToggle pressed={st.tool === 'translate'} onToggle={() => st.setTool('translate')} title={s.tools.translateTitle}>
          {s.tools.translate}
        </ToolToggle>
        <ToolToggle pressed={st.tool === 'rotate'} onToggle={() => st.setTool('rotate')} title={s.tools.rotateTitle}>
          {s.tools.rotate}
        </ToolToggle>
        <div
          className={'bravais-rot-stepper' + (showRotateStepper ? '' : ' is-hidden')}
          aria-hidden={!showRotateStepper}
          inert={!showRotateStepper}
        >
          <Stepper
            label={s.tools.nLabel}
            value={st.rotationOrder}
            min={ROTATION_MIN}
            max={ROTATION_MAX}
            onChange={st.setRotationOrder}
            decreaseLabel={s.tools.nDecrease}
            increaseLabel={s.tools.nIncrease}
          />
        </div>
      </div>
    </>
  )

  // ── parametri ──
  const sliderValues = st.transition === 'glide' ? shownP : st.params
  const sliderHoverTarget = (id: 'a' | 'ratio' | 'phiDeg'): HoverTarget =>
    id === 'a' ? 'a1' : id === 'ratio' ? 'a2' : 'phi'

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
      {PARAMS.map((spec) => {
        const sub = sliderHoverTarget(spec.id)
        const isActive = hoverTarget === sub || (hoverTarget === null && spec.quantity !== undefined && st.highlight === spec.quantity)
        return (
          <SectionSlider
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
            active={isActive}
            onChange={(v) => st.setParam(spec.id, v)}
            onHover={(on) => {
              hoverSubRef.current = on ? sub : null
              setHoverTarget(on ? sub : null)
              if (on && st.highlight !== null) setHighlight(null)
            }}
          />
        )
      })}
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

  // ── intestazione tipo / spia sopra il canvas ──
  let chipTitle = `${s.scene.kindPrefix} ${pointKindName}`
  const chipNotes: string[] = []
  if (st.basisCount === 0) {
    chipNotes.push(s.scene.pointsOnlySubtitle)
    if (classification.pointsPerConventionalCell === 2) {
      if (classification.rhombic) chipNotes.push(s.scene.rhombic)
      chipNotes.push(s.scene.conventional)
    }
  } else if (st.basisCount === 1) {
    chipNotes.push(s.scene.singleAtomSubtitle(pointKindName))
    if (classification.pointsPerConventionalCell === 2) {
      if (classification.rhombic) chipNotes.push(s.scene.rhombic)
      chipNotes.push(s.scene.conventional)
    }
  } else if (!isBravais) {
    if (st.presetId === 'honeycomb') {
      chipTitle = s.scene.honeycombTitle
      chipNotes.push(s.scene.honeycombSubtitle)
    } else {
      chipTitle = s.scene.nonBravaisTitle(st.presetId)
      chipNotes.push(s.scene.nonBravaisSubtitle(pointKindName))
    }
  } else if (structClass.denser && effectiveKindName) {
    chipTitle = s.scene.structureBravaisTitle(effectiveKindName, structClass.rotated45)
    chipNotes.push(s.scene.structureDenserSubtitle(pointKindName, structClass.rotated45))
    if (structClass.structure) {
      chipNotes.push(s.scene.denserCellNote(structClass.structure.pointsPerConventionalCell === 2))
    }
  } else {
    chipNotes.push(st.basisCount === 2 ? s.scene.nonBravaisSubtitle(pointKindName) : s.scene.singleAtomSubtitle(pointKindName))
    if (classification.pointsPerConventionalCell === 2) {
      if (classification.rhombic) chipNotes.push(s.scene.rhombic)
      chipNotes.push(s.scene.conventional)
    }
  }

  let lamp: { on: boolean; text: string } | null = null
  if (toolActive === 'rotate' && rotationProgress >= 1) {
    if (st.basisCount === 0) {
      lamp = { on: rot.coincides, text: rot.coincides ? s.scene.lampOn : s.scene.lampOff }
    } else if (!isBravais) {
      lamp = { on: false, text: s.scene.lampRotatePointsOnly }
    } else {
      lamp = {
        on: rot.coincides,
        text: rot.coincides ? s.scene.lampRotatePointsMatch : s.scene.lampRotatePointsNoMatch
      }
    }
  }
  if (toolActive === 'translate' && trTarget && translationProgress >= 1) {
    const ok = trTarget.verdict === 'match'
    lamp = { on: ok, text: ok ? s.scene.lampOn : s.scene.lampOff }
  }

  const latticeHint =
    toolActive === 'translate'
      ? s.scene.translateHint
      : toolActive === 'rotate'
        ? s.scene.rotateHint(st.rotationOrder, st.basisCount >= 1)
        : s.scene.latticeHint(st.basisCount)

  const scene =
    st.view === 'lattice' ? (
      <SceneView tag={s.views.latticeTag} hint={latticeHint}>
        <div className="bravais-stage">
          <div className="bravais-topstrip">
            <div className="bravais-chip" aria-live="polite">
              <span className="bravais-chip-kind">{chipTitle}</span>
              {chipNotes.map((note) => (
                <span key={note} className="bravais-chip-note">
                  {note}
                </span>
              ))}
            </div>
            {(toolActive === 'translate' || lamp) && (
              <div className="bravais-topstrip-right">
                {toolActive === 'translate' && (
                  <span className="bravais-legend">
                    <span className="bravais-legend-key" aria-hidden="true" />
                    {s.scene.translateLegend}
                  </span>
                )}
                {lamp && (
                  <div className={'bravais-lamp' + (lamp.on ? ' is-on' : '')} aria-live="polite">
                    <span className="bravais-lamp-dot" aria-hidden="true" />
                    {lamp.text}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="bravais-canvas-wrap">
            <LatticeBasisView
              lattice={lattice}
              target={target}
              classification={classification}
              effectiveClassification={structClass.structure}
              structureDenser={structClass.denser}
              speciesLabels={speciesLabels}
              hoverTarget={hoverTarget}
              basisCount={st.basisCount}
              drawFracs={drawFracs}
              targetFracs={[st.frac1, st.frac2]}
              species={drawSpecies}
              atomAlpha={toolActive === 'rotate' ? 0 : shownB.alpha}
              tool={toolActive}
              rotationOrder={st.rotationOrder}
              rotationProgress={rotationProgress}
              rotationCoincides={rot.coincides}
              translation={trShown}
              translationProgress={translationProgress}
              source={ORIGIN}
              targetAtom={targetRef}
              hovered={hovered}
              highlight={sceneHighlight}
              onDragVector={onDragVector}
              onDragAtom={onDragAtom}
              onPickAtom={st.setTarget}
              onHoverCell={onHoverCell}
            />
          </div>
        </div>
      </SceneView>
    ) : (
      <SceneView
        tag={s.views.primitiveTag}
        hint={pairInfo.degenerate ? s.scene.degenerateHint : s.scene.primitiveHint(countText)}
      >
        <div className="bravais-stage">
          <div className="bravais-topstrip">
            <div className="bravais-chip">
              <span className="bravais-chip-kind">
                {s.scene.kindPrefix} {pointKindName}
              </span>
            </div>
            <div className="bravais-topstrip-right">
              <div className={'bravais-lamp' + (pairInfo.primitive ? ' is-on' : '')} aria-live="polite">
                <span className="bravais-lamp-dot" aria-hidden="true" />
                det M = {formatNumber(pairInfo.det, 0)} · {pairInfo.primitive ? s.scene.lampPrimitive : s.scene.lampNotPrimitive}
              </div>
            </div>
          </div>
          <div className="bravais-canvas-wrap">
            <PrimitivePairView
              lattice={lattice}
              mShown={[
                [shownM.m11, shownM.m12],
                [shownM.m21, shownM.m22]
              ]}
              info={pairInfo}
              target={target}
              highlight={sceneHighlight}
              hoverTarget={hoverTarget}
            />
          </div>
        </div>
      </SceneView>
    )

  // ── formula viva e valori ──
  const omega = Math.abs(target.a1[0] * target.a2[1] - target.a1[1] * target.a2[0])
  const v = s.values
  const aside = (
    <div
      ref={asideRef}
      className={'bravais-aside' + (hoverTarget !== null ? ' bravais-has-sub-hl' : '')}
      onPointerOverCapture={onAsideOverCapture}
      onPointerLeave={onAsideLeave}
    >
      <Panel title={s.formula.title} className="formula-panel bravais-formula-panel">
        <LiveFormula
          tex={BRAVAIS_FORMULA}
          highlight={formulaHighlight}
          onHighlight={handleFormulaHighlight}
          pulse={st.pulse}
          ariaLabel={s.formula.aria}
          className="formula-main"
        />
        <div className="formula-defs">
          <LiveFormula tex={AREA_FORMULA} display={false} highlight={formulaHighlight} onHighlight={handleFormulaHighlight} pulse={st.pulse} />
          {st.view === 'primitive' &&
            PAIR_FORMULAS.map((tex) => (
              <LiveFormula key={tex} tex={tex} display={false} highlight={formulaHighlight} onHighlight={handleFormulaHighlight} pulse={st.pulse} />
            ))}
          {toolActive === 'rotate' && <LiveFormula tex={ROTATION_FORMULA} display={false} highlight={formulaHighlight} onHighlight={handleFormulaHighlight} />}
        </div>
        <dl className="values">
          <dt>{v.kind}</dt>
          <dd>
            {st.basisCount === 2 && !isBravais
              ? st.presetId === 'honeycomb'
                ? s.scene.honeycombTitle
                : `${pointKindName} + base (non di Bravais)`
              : structClass.denser && effectiveKindName
                ? structClass.rotated45
                  ? `${effectiveKindName} (ruotato di 45°)`
                  : effectiveKindName
                : pointKindName}
            {classification.rhombic && classification.kind === 'centered-rectangular' && !structClass.denser && (
              <span className="sub note">{s.scene.rhombic}</span>
            )}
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
              <Tex tex="\htmlData{q=phi}{\varphi}" /> = {formatNumber(st.params.phiDeg, 1)}°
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
              <dd className="bravais-point-dd">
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
                {st.basisCount >= 1 && <span className="sub note">{v.basisFracNote}</span>}
                <span className="sub note">
                  {st.basisCount < 2
                    ? v.bravaisYes
                    : isBravais
                      ? effectiveKindName
                        ? v.bravaisDenser(effectiveKindName, structClass.rotated45)
                        : v.bravaisYes
                      : v.bravaisNo(pointKindName)}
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
                  text={v.rotationTrace(
                    st.rotationOrder,
                    formatNumber(360 / st.rotationOrder, 0),
                    formatNumber(rot.trace, 3).replace(/,/g, '{,}'),
                    rot.crystallographic
                  )}
                />
                <span className="sub note">
                  {st.rotationOrder === 5
                    ? v.rotationFive
                    : st.basisCount >= 1
                      ? v.rotationPointsOnly(rot.coincides)
                      : rot.coincides
                        ? v.rotationYes
                        : v.rotationNo}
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
                  <dd className="num">{countText}</dd>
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
      <GuidePanel guide={s.guide} onHighlight={handleFormulaHighlight} highlight={formulaHighlight} />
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

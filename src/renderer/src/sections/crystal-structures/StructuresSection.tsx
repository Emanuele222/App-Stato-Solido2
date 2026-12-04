/**
 * Sezione «Reticolo + base: le strutture» (Cristallografia, dispensa §10, §3, r. 735–741).
 *
 * Due viste principali:
 * 1. «Costruisci la struttura»: selettore di reticolo (SC, FCC, esagonale) + strutture della
 *    dispensa + modifica base (specie A/B, offset 000/½½½/¼¼¼, slider u della wurtzite);
 *    interruttori due sottoreticoli, poliedro di coordinazione, cella primitiva e conteggio.
 * 2. «Che cosa resta uguale»: test di traslazione degli intorni («È di Bravais?») e
 *    inversione animata attorno al punto medio di un legame («Centro di inversione»).
 */
import { useMemo, useState, type JSX } from 'react'
import { Panel, PresetMenu, ToolToggle } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { GuidePanel } from '../../ui/GuidePanel'
import { FOLLOW, GLIDE, type Transition } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { CrystalViewer3D } from '../../viz/CrystalViewer3D'
import { LiveFormula } from '../../viz/LiveFormula'
import {
  BRAVAIS_ANIM_MS,
  INVERSION_ANIM_MS,
  PARAMS,
  PRESETS,
  U_MARKERS,
  type BasisOffset,
  type HexBasisKind,
  type LatticeKind,
  type PresetId,
  type StructurePillId
} from './manifest'
import { countingFormulaTex, LATTICE_R_FORMULA, mainStructureFormula, secondaryFormulaTex } from './formulas'
import {
  analyzeBravaisTest,
  analyzeInversionTest,
  buildBravaisTestScene,
  buildInversionTestScene,
  buildVista1Scene,
  resolveStructure
} from './model'
import { SectionSlider } from './SectionSlider'
import { useStructuresStore } from './store'
import { describeBravaisVerdict, strings as s } from './strings'
import { useToolProgress } from './useToolProgress'
import './crystal-structures.css'

const LATTICES: readonly LatticeKind[] = ['sc', 'fcc', 'hex']
const STRUCTURE_PILLS: readonly StructurePillId[] = ['nacl', 'cscl', 'diamond', 'zincblende', 'wurtzite', 'hcp']
const CUBIC_OFFSETS: readonly BasisOffset[] = ['000', 'half', 'quarter']
const HEX_BASES: readonly HexBasisKind[] = ['single', 'hcp', 'wurtzite']
const PRESET_OPTIONS = PRESETS.map((p) => ({ id: p.id, label: s.params.presets[p.id] }))

const INSTANT_TRANSITION: Transition = { duration: 0, easing: (x) => x }

function formatFracTriple(f: readonly [number, number, number]): string {
  const fmt = (x: number): string => {
    if (Math.abs(x) < 1e-6) return '0'
    if (Math.abs(x - 0.5) < 1e-6) return '½'
    if (Math.abs(x - 0.25) < 1e-6) return '¼'
    if (Math.abs(x - 1 / 3) < 1e-6) return '⅓'
    if (Math.abs(x - 2 / 3) < 1e-6) return '⅔'
    return formatNumber(x, 3)
  }
  return `${fmt(f[0])}${fmt(f[1])}${fmt(f[2])}`
}

export function StructuresSection(): JSX.Element {
  const st = useStructuresStore()
  const setHighlight = st.setHighlight
  const [hoveredSlider, setHoveredSlider] = useState<'a' | 'u' | null>(null)

  const viewerTransition = st.transition === 'glide' ? GLIDE : FOLLOW

  const analysis = useMemo(
    () =>
      resolveStructure({
        lattice: st.lattice,
        cubicOffset: st.cubicOffset,
        hexBasis: st.hexBasis,
        sameSpecies: st.sameSpecies,
        aDisplay: st.a,
        hasRealA: st.hasRealA,
        cOverA: st.cOverA,
        u: st.u,
        speciesNames: st.speciesNames,
        presetId: st.presetId
      }),
    [st.lattice, st.cubicOffset, st.hexBasis, st.sameSpecies, st.a, st.hasRealA, st.cOverA, st.u, st.speciesNames, st.presetId]
  )

  const vista1 = useMemo(
    () =>
      buildVista1Scene(analysis, {
        showSublattices: st.showSublattices,
        showCoordination: st.showCoordination,
        showPrimitiveCell: st.showPrimitiveCell,
        showCounting: st.showCounting,
        pickedKey: st.pickedKey
      }),
    [analysis, st.showSublattices, st.showCoordination, st.showPrimitiveCell, st.showCounting, st.pickedKey]
  )

  const bravaisTest = useMemo(
    () => analyzeBravaisTest(analysis, st.bravaisTargetKind, st.bravaisTargetKey),
    [analysis, st.bravaisTargetKind, st.bravaisTargetKey]
  )
  const bravaisProgress = useToolProgress(
    st.view === 'symmetry' && st.symmetryTool === 'bravais' ? st.bravaisAnimSeq : -1,
    BRAVAIS_ANIM_MS
  )
  const bravais3D = useMemo(
    () => buildBravaisTestScene(analysis, bravaisTest, bravaisProgress),
    [analysis, bravaisTest, bravaisProgress]
  )

  const inversionTest = useMemo(() => analyzeInversionTest(analysis), [analysis])
  const inversionProgress = useToolProgress(
    st.view === 'symmetry' && st.symmetryTool === 'inversion' && st.inversionActive ? st.inversionAnimSeq : -1,
    INVERSION_ANIM_MS
  )
  const inversion3D = useMemo(
    () => buildInversionTestScene(analysis, inversionTest, inversionProgress, st.inversionActive),
    [analysis, inversionTest, inversionProgress, st.inversionActive]
  )

  const activePreset = st.presetId ? PRESETS.find((p) => p.id === st.presetId) ?? null : null
  const presetNote = activePreset ? s.params.presetSources[activePreset.id] : undefined

  // Quale pillola di struttura è attiva?
  const activePill: StructurePillId | null =
    analysis.kind === 'nacl' ||
    analysis.kind === 'cscl' ||
    analysis.kind === 'diamond' ||
    analysis.kind === 'zincblende' ||
    analysis.kind === 'wurtzite' ||
    analysis.kind === 'hcp'
      ? analysis.kind
      : null

  const spA = analysis.basisSpecies[0] ?? 'A'
  const spB = analysis.basisSpecies[analysis.kind === 'wurtzite' ? 2 : 1] ?? 'B'

  // ── barra degli strumenti ──
  const tools = (
    <>
      <div className="struct-seg" role="group" aria-label={s.views.group}>
        <ToolToggle pressed={st.view === 'build'} onToggle={() => st.setView('build')}>
          {s.views.build}
        </ToolToggle>
        <ToolToggle pressed={st.view === 'symmetry'} onToggle={() => st.setView('symmetry')}>
          {s.views.symmetry}
        </ToolToggle>
      </div>
      {st.view === 'build' ? (
        <>
          {analysis.hasTwoSublattices && (
            <ToolToggle pressed={st.showSublattices} onToggle={st.toggleSublattices} title={s.tools.sublatticesTitle}>
              {s.tools.sublattices}
            </ToolToggle>
          )}
          <ToolToggle pressed={st.showCoordination} onToggle={st.toggleCoordination} title={s.tools.coordinationTitle}>
            {s.tools.coordination}
          </ToolToggle>
          <ToolToggle
            pressed={st.showPrimitiveCell}
            quantity="a"
            onToggle={st.togglePrimitiveCell}
            title={s.tools.primitiveCellTitle}
          >
            {s.tools.primitiveCell}
          </ToolToggle>
          <ToolToggle pressed={st.showCounting} onToggle={st.toggleCounting} title={s.tools.countingTitle}>
            {s.tools.counting}
          </ToolToggle>
        </>
      ) : (
        <>
          <ToolToggle
            pressed={st.symmetryTool === 'bravais'}
            onToggle={() => st.setSymmetryTool('bravais')}
            title={s.tools.bravaisTestTitle}
          >
            {s.tools.bravaisTest}
          </ToolToggle>
          <ToolToggle
            pressed={st.symmetryTool === 'inversion'}
            onToggle={() => st.setSymmetryTool('inversion')}
            title={s.tools.inversionTestTitle}
          >
            {s.tools.inversionTest}
          </ToolToggle>
        </>
      )}
    </>
  )

  // ── parametri ──
  const aSpec = PARAMS[0]
  const uSpec = PARAMS[1]
  const isWurtzite = analysis.kind === 'wurtzite' || analysis.kind === 'wurtzite-same'
  const showSpeciesToggle =
    (st.lattice !== 'hex' && st.cubicOffset !== '000') || (st.lattice === 'hex' && st.hexBasis !== 'single')

  const params = (
    <div className="struct-params-wrap">
      <div className="struct-row-top">
        <div className="struct-pills" role="group" aria-label={s.structurePills.label}>
          {STRUCTURE_PILLS.map((kind) => (
            <ToolToggle key={kind} pressed={activePill === kind} onToggle={() => st.selectStructurePill(kind)}>
              {s.structurePills[kind]}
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

      <div className="struct-row-basis">
        <div className="struct-control-group" role="group" aria-label={s.latticeSelector.label}>
          <span className="struct-group-lbl">{s.latticeSelector.label}</span>
          {LATTICES.map((l) => (
            <button
              key={l}
              type="button"
              className="struct-mini-btn"
              aria-pressed={st.lattice === l}
              onClick={() => st.setLattice(l)}
            >
              {s.latticeSelector[l]}
            </button>
          ))}
        </div>

        <div className="struct-control-group" role="group" aria-label={s.basisControls.secondAtomLabel}>
          <span className="struct-group-lbl">{s.basisControls.secondAtomLabel}</span>
          {st.lattice !== 'hex'
            ? CUBIC_OFFSETS.map((off) => (
                <button
                  key={off}
                  type="button"
                  className="struct-mini-btn"
                  aria-pressed={st.cubicOffset === off}
                  onClick={() => st.setCubicOffset(off)}
                >
                  {s.basisControls.offsets[off]}
                </button>
              ))
            : HEX_BASES.map((hb) => (
                <button
                  key={hb}
                  type="button"
                  className="struct-mini-btn"
                  aria-pressed={st.hexBasis === hb}
                  onClick={() => st.setHexBasis(hb)}
                >
                  {s.basisControls.hexBases[hb]}
                </button>
              ))}
        </div>

        {showSpeciesToggle && (
          <div className="struct-control-group" role="group" aria-label={s.basisControls.speciesLabel}>
            <span className="struct-group-lbl">{s.basisControls.speciesLabel}</span>
            <button
              type="button"
              className="struct-mini-btn"
              aria-pressed={st.sameSpecies}
              onClick={() => st.setSameSpecies(true)}
            >
              {s.basisControls.speciesEqual}
            </button>
            <button
              type="button"
              className="struct-mini-btn"
              aria-pressed={!st.sameSpecies}
              onClick={() => st.setSameSpecies(false)}
            >
              {s.basisControls.speciesDiff}
            </button>
          </div>
        )}
      </div>

      {st.view === 'build' ? (
        <div className="struct-row-sliders">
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
              active={hoveredSlider === 'a' || (hoveredSlider === null && st.highlight === 'a')}
              onChange={st.setA}
              onHighlight={setHighlight}
              onHover={(on) => setHoveredSlider((prev) => (on ? 'a' : prev === 'a' ? null : prev))}
            />
          ) : (
            <div className="struct-a-symbolic">{s.params.aSymbolicNote}</div>
          )}

          {isWurtzite && (
            <div className="struct-u-wrap">
              <SectionSlider
                symbol={uSpec.symbol}
                label={s.params.uLabel}
                value={st.u}
                min={uSpec.min}
                max={uSpec.max}
                step={uSpec.step}
                unit={uSpec.unit}
                digits={uSpec.digits}
                active={hoveredSlider === 'u'}
                onChange={(v) => st.setU(v)}
                onHover={(on) => setHoveredSlider((prev) => (on ? 'u' : prev === 'u' ? null : prev))}
              />
              <div className="struct-u-marks" role="group" aria-label={s.params.uMarkersLabel}>
                {U_MARKERS.map((m) => {
                  const active =
                    m.id === 'ideal'
                      ? Math.abs(st.u - m.value) < 0.0005 && Math.abs(st.cOverA - Math.sqrt(8 / 3)) < 0.001
                      : Math.abs(st.u - m.value) < 0.0005 && Math.abs(st.cOverA - 1.63) < 0.001
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={'struct-u-mark' + (m.ideal ? ' is-ideal' : '') + (active ? ' is-active' : '')}
                      onClick={() => st.applyUMarker(m.id as 'ideal' | 'gan')}
                    >
                      {m.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="struct-row-sym-actions">
          {st.symmetryTool === 'bravais' ? (
            <>
              {analysis.hasTwoSublattices && (
                <div className="struct-control-group" role="group" aria-label={s.tools.bravaisTest}>
                  <button
                    type="button"
                    className="struct-mini-btn"
                    aria-pressed={st.bravaisTargetKind === 'basis' && st.bravaisTargetKey === null}
                    onClick={() => st.setBravaisTargetKind('basis')}
                  >
                    {s.symmetry.bravaisTargetBasis}
                  </button>
                  <button
                    type="button"
                    className="struct-mini-btn"
                    aria-pressed={st.bravaisTargetKind === 'lattice' && st.bravaisTargetKey === null}
                    onClick={() => st.setBravaisTargetKind('lattice')}
                  >
                    {s.symmetry.bravaisTargetLattice}
                  </button>
                </div>
              )}
              <button type="button" className="crystal3d-btn" onClick={st.replayBravais}>
                {s.symmetry.replayTranslation}
              </button>
            </>
          ) : (
            <>
              <ToolToggle pressed={st.inversionActive} onToggle={st.toggleInversion}>
                {s.symmetry.invertToggle}
              </ToolToggle>
              <button type="button" className="crystal3d-btn" onClick={st.replayInversion}>
                {s.symmetry.replayInversion}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )

  // ── scena ──
  const distText = (dist: number, distOverA: number, digitsOverA = 3): string => {
    const unitA = `${formatNumber(distOverA, digitsOverA)} a`
    return analysis.hasRealA ? `${formatNumber(dist, 2)} Å (${unitA})` : unitA
  }

  const symViewerScene = st.symmetryTool === 'bravais' ? bravais3D : inversion3D
  const symAnimActive =
    (st.symmetryTool === 'bravais' && bravaisProgress < 1) ||
    (st.symmetryTool === 'inversion' && st.inversionActive && inversionProgress < 1)

  const bravaisSettled = bravaisProgress >= 0.999
  const inversionSettled = !st.inversionActive || inversionProgress >= 0.999

  const scene =
    st.view === 'build' ? (
      <SceneView tag={s.views.build}>
        <div className="struct-stage">
          <div className="struct-topstrip">
            <div className="struct-chip" aria-live="polite">
              <span className="struct-chip-title">
                {s.recognizedNames[analysis.kind]}
                {activePreset && !activePreset.id.includes('ideal') ? ` · ${activePreset.species.join('–')}` : ''}
              </span>
              <span className="struct-chip-note num">
                {st.showCounting
                  ? s.scene.countingChip(analysis.counting)
                  : st.showSublattices && analysis.hasTwoSublattices
                    ? s.scene.sublatticeLegend(spA, spB)
                    : isWurtzite
                      ? s.scene.wurtziteCoordsNote
                      : s.recognizedSubtitles[analysis.kind]}
              </span>
            </div>

            <div className="struct-status num" aria-live="polite">
              <span>
                Coord.{' '}
                {analysis.coordination.isSplitShell
                  ? `${analysis.coordination.count} = ${analysis.coordination.distances.map((d) => d.count).join(' + ')}`
                  : analysis.coordination.count}
              </span>
              <span className="struct-status-sub">
                {analysis.kind === 'diamond'
                  ? `f = ${formatNumber(analysis.packingFractionValue!, 2)}`
                  : st.showCoordination
                    ? s.polyhedra[analysis.coordination.polyhedronNameKey]
                    : analysis.isBravais
                      ? 'reticolo di Bravais'
                      : 'non di Bravais'}
              </span>
            </div>
          </div>

          <div className="struct-canvas-wrap">
            <CrystalViewer3D
              scene={vista1.scene}
              frame={vista1.frame}
              transition={viewerTransition}
              labels={{
                ariaLabel: s.views.buildAria,
                resetView: s.viewerLabels.resetView,
                webglUnavailable: s.viewerLabels.webglUnavailable,
                loading: s.viewerLabels.loading,
                autoRotate: s.viewerLabels.autoRotate,
                hint: s.viewerLabels.hintBuild
              }}
              highlight={st.highlight}
              onPick={(id) => {
                if (id && id.startsWith('at:')) st.setPickedKey(id)
              }}
              minHeight={240}
            />
          </div>
        </div>
      </SceneView>
    ) : (
      <SceneView tag={s.views.symmetry}>
        <div className="struct-stage">
          <div className="struct-topstrip">
            <div className="struct-chip" aria-live="polite">
              <span className="struct-chip-title">{s.recognizedNames[analysis.kind]}</span>
              <span className="struct-chip-note">
                {st.symmetryTool === 'bravais'
                  ? bravaisSettled
                    ? describeBravaisVerdict(
                        bravaisTest.verdict,
                        bravaisTest.matchedTips,
                        bravaisTest.totalTips,
                        analysis.isBravais,
                        s.recognizedNames[analysis.kind],
                        bravaisTest.sourceSpecies,
                        bravaisTest.targetSpecies
                      )
                    : s.recognizedSubtitles[analysis.kind]
                  : inversionSettled
                    ? inversionTest.hasInversionCenter
                      ? s.symmetry.inversionVerdictYes(inversionTest.isBondMidpoint)
                      : inversionTest.speciesSwapped
                        ? s.symmetry.inversionVerdictSwapped
                        : s.symmetry.inversionVerdictNo
                    : s.recognizedSubtitles[analysis.kind]}
              </span>
            </div>

            {st.symmetryTool === 'bravais' ? (
              <div className={'struct-lamp' + (analysis.isBravais ? ' is-on' : '')} aria-live="polite">
                <span className="struct-lamp-dot" aria-hidden="true" />
                <span>{analysis.isBravais ? `${s.symmetry.bravaisLampYes}: ${s.recognizedNames[analysis.kind]}` : s.symmetry.bravaisLampNo}</span>
              </div>
            ) : (
              <div className={'struct-lamp' + (inversionTest.hasInversionCenter ? ' is-on' : '')} aria-live="polite">
                <span className="struct-lamp-dot" aria-hidden="true" />
                <span>{inversionTest.hasInversionCenter ? s.symmetry.inversionLampYes : s.symmetry.inversionLampNo}</span>
              </div>
            )}
          </div>

          <div className="struct-canvas-wrap">
            <CrystalViewer3D
              scene={symViewerScene.scene}
              frame={symViewerScene.frame}
              transition={symAnimActive ? INSTANT_TRANSITION : viewerTransition}
              labels={{
                ariaLabel: s.views.symmetryAria,
                resetView: s.viewerLabels.resetView,
                webglUnavailable: s.viewerLabels.webglUnavailable,
                loading: s.viewerLabels.loading,
                autoRotate: s.viewerLabels.autoRotate,
                hint: st.symmetryTool === 'bravais' ? s.viewerLabels.hintSymmetryBravais : s.viewerLabels.hintSymmetryInversion
              }}
              highlight={st.highlight}
              onPick={(id) => {
                if (st.symmetryTool === 'bravais' && id && id.startsWith('at:')) st.setBravaisTargetKey(id)
              }}
              minHeight={240}
            />
          </div>
        </div>
      </SceneView>
    )

  // ── colonna destra (formula viva + valori + guida) ──
  const v = s.values
  const fracRefText =
    analysis.fracReferenceKind === 'primitive-hex'
      ? v.fracRefHex
      : analysis.fracReferenceKind === 'primitive-cubic'
        ? v.fracRefPrimCubic
        : v.fracRefCubic

  const basisSummaryText =
    analysis.kind === 'wurtzite' || analysis.kind === 'wurtzite-same'
      ? `${spA} 000, ⅔⅓½ · ${spB} 0 0 ${formatNumber(st.u, 3)}, ⅔⅓(${formatNumber(0.5 + st.u, 3)})`
      : analysis.basisFracs.length === 1
        ? `${spA} 000`
        : `${spA} ${formatFracTriple(analysis.basisFracs[0])}, ${spB} ${formatFracTriple(analysis.basisFracs[1])}`

  const aside = (
    <div className="struct-aside">
      <Panel title={s.formula.title} className="formula-panel struct-formula-panel">
        <LiveFormula
          tex={mainStructureFormula(analysis)}
          highlight={st.highlight}
          onHighlight={setHighlight}
          pulse={st.pulse}
          ariaLabel={st.view === 'build' ? s.formula.ariaBuild : s.formula.ariaSymmetry}
          className="formula-main"
        />
        <div className="formula-defs">
          <LiveFormula tex={LATTICE_R_FORMULA} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
          <LiveFormula tex={countingFormulaTex(analysis)} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
          <LiveFormula
            tex={secondaryFormulaTex(analysis, st.view, st.symmetryTool)}
            display={false}
            highlight={st.highlight}
            onHighlight={setHighlight}
            pulse={st.pulse}
          />
        </div>

        <dl className="values">
          <dt>{v.structure}</dt>
          <dd>
            {s.recognizedNames[analysis.kind]}
            {activePreset && !activePreset.id.includes('ideal') ? ` · ${activePreset.species.join('') === 'SiSi' ? 'Si' : activePreset.id === 'sn' ? 'Sn grigio' : activePreset.id === 'cuzn' ? 'CuZn (ottone β)' : activePreset.species.join('') === activePreset.species[0] + activePreset.species[0] ? activePreset.species[0] : activePreset.species.join('')}` : ''}
            {presetNote ? <span className="sub note">{presetNote}</span> : null}
          </dd>

          <dt>{v.bravais}</dt>
          <dd>
            {analysis.isBravais
              ? v.bravaisYes(s.recognizedNames[analysis.kind])
              : v.bravaisNo(v.latticeNames[st.lattice], analysis.structure.basis.length)}
          </dd>

          <dt>{v.basisFrac}</dt>
          <dd className="num">
            {basisSummaryText}
            <span className="sub note">{fracRefText}</span>
          </dd>

          <dt>{v.counting}</dt>
          <dd className="num">
            {analysis.counting.drawn} {v.drawnWord} → {analysis.counting.total} {v.countedWord}
            <span className="sub note">
              {s.scene.countingTermsText(analysis.counting)}
              {analysis.counting.bySpecies.length === 2
                ? ` (${analysis.counting.bySpecies.map((r) => `${r.species} ${r.total}`).join(' + ')})`
                : ''}
              {` · ${v.primitiveWord}: ${analysis.counting.primitiveTotal}`}
            </span>
          </dd>

          <dt>{v.coordination}</dt>
          <dd className="num">
            {analysis.coordination.isSplitShell ? (
              <>
                {analysis.coordination.count} = {analysis.coordination.distances.map((d) => d.count).join(' + ')} (
                {v.polyhedronWord} {s.polyhedra[analysis.coordination.polyhedronNameKey]})
                <span className="sub note">
                  {analysis.coordination.distances
                    .map((d) => `${d.count} ${v.neighborsAt} ${distText(d.distance, d.distanceOverA, 4)}`)
                    .join(' · ')}
                  {isWurtzite ? ` · c/a = ${formatNumber(analysis.cOverA, 3)}` : ''}
                </span>
              </>
            ) : (
              <>
                {analysis.coordination.count} ({v.polyhedronWord} {s.polyhedra[analysis.coordination.polyhedronNameKey]})
                <span className="sub note">
                  {v.neighborsAt} {distText(analysis.coordination.distances[0].distance, analysis.coordination.distances[0].distanceOverA, 3)}
                  {isWurtzite ? ` · c/a = ${formatNumber(analysis.cOverA, 3)}` : ''}
                </span>
              </>
            )}
          </dd>

          {analysis.kind === 'diamond' && analysis.packingFractionValue !== null && (
            <>
              <dt>{v.packing}</dt>
              <dd className="num">f = {formatNumber(analysis.packingFractionValue, 2)} (π√3/16; struttura aperta al 34 %)</dd>
            </>
          )}

          {analysis.ionicComparison && (
            <>
              <dt>{v.ionicRadii}</dt>
              <dd className="num">
                {analysis.ionicComparison.presetId === 'nacl' ? v.ionicNaClDetail : v.ionicCsClDetail}
                <span className="sub note">{v.ionicNoPackingNote}</span>
              </dd>
            </>
          )}

          {!analysis.hasTwoSublattices && analysis.packingFractionValue !== null && (
            <>
              <dt>{v.packing}</dt>
              <dd className="num">f = {formatNumber(analysis.packingFractionValue, 2)}</dd>
            </>
          )}

          {st.view === 'symmetry' && st.symmetryTool === 'bravais' && (
            <>
              <dt>{v.translationTest}</dt>
              <dd className="num">{v.matchedTipsLabel(bravaisTest.matchedTips, bravaisTest.totalTips)}</dd>
            </>
          )}

          <dt>{v.inversion}</dt>
          <dd>
            {inversionTest.hasInversionCenter
              ? inversionTest.isBondMidpoint
                ? v.inversionYesBond
                : v.inversionYesCenter
              : inversionTest.speciesSwapped
                ? v.inversionNoSwap
                : v.inversionNo}
          </dd>
        </dl>
      </Panel>
      <GuidePanel guide={s.guide} onHighlight={setHighlight} highlight={st.highlight} />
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

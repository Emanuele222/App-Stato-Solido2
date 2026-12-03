/**
 * Sezione «Il reticolo reciproco» (dispensa «Struttura cristallina» §13, r. 1762–2047).
 *
 * Vista 1 «Diretto | reciproco»: due LatticeView2D affiancate, a₁ e a₂ trascinabili, b₁ e b₂
 * dal vivo, G = (h, k) scelto con un clic o con i contatori, rette (hk), d = 2π/|G| e onda
 * e^{iG·r}; riquadro di controllo aᵢ·bⱼ = 2πδᵢⱼ con le aree. Strumento «Densità come somma di
 * onde»: n(r) per gusci di G. Vista 2 «Cubici in 3D»: SC, FCC, BCC e i loro reciproci.
 */
import { useCallback, useMemo, type JSX } from 'react'
import { isQuantityId, type QuantityId } from '../../ui/theme'
import { Panel, ParamSlider, PresetMenu, Stepper, ToolToggle } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { GuidePanel } from '../../ui/GuidePanel'
import { FOLLOW, GLIDE, useTweened } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { RichText, Tex } from '../../ui/tex'
import type { Lattice2D, Vec2 } from '../../physics'
import { LiveFormula } from '../../viz/LiveFormula'
import { Cubic3DView } from './Cubic3DView'
import { DEFS_2D, DEFS_3D, DENSITY_DEFS, FORMULA_2D, FORMULA_3D, TEX } from './formulas'
import { ATOM_SIGMA_FRACTION, CUBIC_OPTIONS, HK_RANGE, PRESETS_2D, SHELLS } from './manifest'
import {
  atomSigma,
  cubicReciprocal,
  densityModel,
  formatIndices,
  gInfo,
  isDegenerate,
  reciprocalInfo,
  texComponents,
  texIndices
} from './model'
import { DirectView, ReciprocalView, type DensityDisplay } from './PlanesViews'
import { useRecipLatticeStore } from './store'
import { strings as s } from './strings'
import './recip-lattice.css'

const PRESET_OPTIONS = PRESETS_2D.map((p) => ({ id: p.id, label: p.label }))

/** Numero con la virgola per KaTeX ({,} senza spazio) e meno ASCII. */
const texNum = (x: number, digits: number): string => formatNumber(x, digits).replace(',', '{,}').replace('−', '-')

function hoverQuantity(target: EventTarget, setHighlight: (q: QuantityId | null) => void): void {
  const term = (target as Element).closest?.('[data-q]')
  const q = term?.getAttribute('data-q')
  setHighlight(isQuantityId(q) ? q : null)
}

export function ReciprocalLatticeSection(): JSX.Element {
  const st = useRecipLatticeStore()
  const setHighlight = st.setHighlight

  // reticolo mostrato (interpolato) e di arrivo
  const tw = useTweened({ a1x: st.a1[0], a1y: st.a1[1], a2x: st.a2[0], a2y: st.a2[1] }, st.transition === 'glide' ? GLIDE : FOLLOW)
  const target: Lattice2D = useMemo(() => ({ a1: st.a1, a2: st.a2 }), [st.a1, st.a2])
  const shownRaw: Lattice2D = useMemo(
    () => ({ a1: [tw.a1x, tw.a1y], a2: [tw.a2x, tw.a2y] }),
    [tw.a1x, tw.a1y, tw.a2x, tw.a2y]
  )
  const shown = isDegenerate(shownRaw) ? target : shownRaw
  const hkT = useTweened({ h: st.hk[0], k: st.hk[1] }, GLIDE)
  const hkShown: Vec2 = [hkT.h, hkT.k]
  const shellsT = useTweened({ n: st.shells }, GLIDE)

  const density = useMemo<DensityDisplay | null>(() => {
    if (!st.density) return null
    return { model: densityModel(shown, atomSigma(shown, ATOM_SIGMA_FRACTION), SHELLS.max), shells: shellsT.n }
  }, [st.density, shown, shellsT.n])

  const info = useMemo(() => reciprocalInfo(target), [target])
  const g = useMemo(() => gInfo(target, st.hk), [target, st.hk])
  const hkText = formatIndices(st.hk[0], st.hk[1])

  const onDrag = useCallback((id: 'a1' | 'a2', p: Vec2) => useRecipLatticeStore.getState().dragVector(id, p), [])
  const onPick = useCallback((h: number, k: number) => useRecipLatticeStore.getState().pickG(h, k), [])

  const isPlanes = st.view === 'planes'

  // ── barra degli strumenti ──
  const tools = (
    <>
      <div className="rl-seg" role="group" aria-label={s.tools.viewGroup}>
        <ToolToggle pressed={isPlanes} onToggle={() => st.setView('planes')}>
          {s.tools.planes}
        </ToolToggle>
        <ToolToggle pressed={!isPlanes} onToggle={() => st.setView('cubic')}>
          {s.tools.cubic}
        </ToolToggle>
      </div>
      {isPlanes && (
        <ToolToggle pressed={st.density} onToggle={st.toggleDensity} quantity="n" title={s.tools.densityTitle}>
          {s.tools.density}
        </ToolToggle>
      )}
    </>
  )

  // ── parametri ──
  const params = isPlanes ? (
    <>
      <PresetMenu label={s.params.presetLabel} freeLabel={s.params.presetFree} options={PRESET_OPTIONS} value={st.presetId} onSelect={st.selectPreset} />
      <div className="rl-hk" data-q="hkl" onMouseEnter={() => setHighlight('hkl')} onMouseLeave={() => setHighlight(null)}>
        <Stepper
          label={s.params.hLabel}
          value={st.hk[0]}
          min={HK_RANGE.min}
          max={HK_RANGE.max}
          onChange={st.setH}
          decreaseLabel={s.params.hDecrease}
          increaseLabel={s.params.hIncrease}
        />
        <Stepper
          label={s.params.kLabel}
          value={st.hk[1]}
          min={HK_RANGE.min}
          max={HK_RANGE.max}
          onChange={st.setK}
          decreaseLabel={s.params.kDecrease}
          increaseLabel={s.params.kIncrease}
        />
      </div>
      {st.density && (
        <ParamSlider
          quantity="n"
          symbol={s.params.shellsSymbol}
          label={s.params.shells}
          value={st.shells}
          min={SHELLS.min}
          max={SHELLS.max}
          step={1}
          unit=""
          digits={0}
          active={st.highlight === 'n'}
          onChange={st.setShells}
          onHighlight={setHighlight}
        />
      )}
      <span className="rl-note">{s.params.dragNote}</span>
    </>
  ) : (
    <>
      <div className="rl-seg" role="group" aria-label={s.params.cubicGroup}>
        <span className="rl-seg-label">{s.params.cubicGroup}</span>
        {CUBIC_OPTIONS.map((o) => (
          <ToolToggle key={o.id} pressed={st.cubic === o.id} onToggle={() => st.setCubic(o.id)}>
            {o.label}
          </ToolToggle>
        ))}
      </div>
      <ToolToggle pressed={st.showReciprocal3D} onToggle={st.toggleReciprocal3D}>
        {s.params.showReciprocal}
      </ToolToggle>
    </>
  )

  // ── scena ──
  const directHint = st.density ? (
    s.direct.hintDensity(st.shells)
  ) : g.gLen < 1e-9 ? (
    s.direct.hintZero
  ) : (
    <RichText text={s.direct.hintWave(hkText)} />
  )

  const recipCube = cubicReciprocal(st.cubic)
  const scene = isPlanes ? (
    <div className="rl-scene">
      <SceneView tag={s.direct.tag} hint={directHint}>
        <DirectView lattice={shown} target={target} hk={hkShown} hkTarget={st.hk} density={density} highlight={st.highlight} onDrag={onDrag} />
      </SceneView>
      <SceneView tag={s.reciprocal.tag} hint={st.density ? s.reciprocal.hintDensity : s.reciprocal.hint}>
        <ReciprocalView lattice={shown} target={target} hk={hkShown} hkTarget={st.hk} density={density} highlight={st.highlight} onPick={onPick} />
        <CheckBox info={info} onHighlight={setHighlight} />
      </SceneView>
    </div>
  ) : (
    <div className="rl-scene is-cubic">
      <SceneView
        tag={st.showReciprocal3D ? s.cubic.tagReciprocal(st.cubic, recipCube.recipKind) : s.cubic.tagDirect(st.cubic)}
      >
        <Cubic3DView kind={st.cubic} reciprocal={st.showReciprocal3D} highlight={st.highlight} />
      </SceneView>
    </div>
  )

  // ── colonna destra ──
  const aside = (
    <>
      <Panel title={s.formula.title} className="formula-panel rl-formula-panel">
        <LiveFormula
          tex={isPlanes ? FORMULA_2D : FORMULA_3D}
          highlight={st.highlight}
          onHighlight={setHighlight}
          pulse={st.pulse}
          ariaLabel={isPlanes ? s.formula.aria2D : s.formula.aria3D}
          className="formula-main"
        />
        <div className="formula-defs">
          {(isPlanes ? [...DEFS_2D, ...(st.density ? DENSITY_DEFS : [])] : DEFS_3D).map((tex) => (
            <LiveFormula key={tex} tex={tex} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
          ))}
        </div>
        {isPlanes ? (
          <Values2D target={target} info={info} hk={st.hk} densityShells={st.density ? st.shells : null} onHighlight={setHighlight} />
        ) : (
          <Values3D kind={st.cubic} onHighlight={setHighlight} />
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

/** Riquadro di controllo nel reciproco: matrice aᵢ·bⱼ e aree Ω₂, (2π)²/Ω₂. */
function CheckBox({ info, onHighlight }: { info: ReturnType<typeof reciprocalInfo>; onHighlight: (q: QuantityId | null) => void }): JSX.Element {
  const p = info.products
  const m = `${TEX.A('i')}\\cdot${TEX.B('j')} = \\begin{pmatrix} ${texNum(p[0][0], 3)} & ${texNum(p[0][1], 3)} \\\\ ${texNum(p[1][0], 3)} & ${texNum(p[1][1], 3)} \\end{pmatrix}`
  return (
    <div
      className="rl-check"
      aria-label={s.reciprocal.checkAria}
      onPointerOver={(e) => hoverQuantity(e.target, onHighlight)}
      onPointerLeave={() => onHighlight(null)}
    >
      <Tex tex={m} />
      <div className="rl-check-areas">
        <span className="nowrap">
          <Tex tex={`2\\pi = ${texNum(2 * Math.PI, 3)}`} />
        </span>
        <span className="nowrap">
          <Tex tex={`${TEX.OMEGA2} = ${texNum(info.omega, 2)}\\ \\text{Å}^2`} />
        </span>
        <span className="nowrap">
          <Tex tex={`(2\\pi)^2/${TEX.OMEGA2} = ${texNum(info.recipArea, 3)}\\ \\text{Å}^{-2}`} />
        </span>
      </div>
    </div>
  )
}

const vecTex = (v: Vec2, digits: number): string => `(${texNum(v[0], digits)};\\ ${texNum(v[1], digits)})`

function Values2D({
  target,
  info,
  hk,
  densityShells,
  onHighlight
}: {
  target: Lattice2D
  info: ReturnType<typeof reciprocalInfo>
  hk: Vec2
  densityShells: number | null
  onHighlight: (q: QuantityId | null) => void
}): JSX.Element {
  const v = s.values
  const len1 = Math.hypot(...target.a1)
  const len2 = Math.hypot(...target.a2)
  const phi = (Math.acos((target.a1[0] * target.a2[0] + target.a1[1] * target.a2[1]) / (len1 * len2)) * 180) / Math.PI
  const g = gInfo(target, hk)
  const ortho = info.angleB1A1 < 0.05
  const sub = texIndices(hk[0], hk[1])
  const Gs = `${TEX.G}_{${TEX.q('hkl', sub)}}`
  const Ds = `${TEX.D}_{${TEX.q('hkl', sub)}}`
  const base = g.n > 1 ? formatIndices(hk[0] / g.n, hk[1] / g.n) : ''
  let terms = 0
  if (densityShells !== null && densityShells > 0) {
    const m = densityModel(target, 1, densityShells)
    terms = m.shells.reduce((acc, sh) => acc + sh.length, 0)
  }
  return (
    <dl className="values rl-values" onPointerOver={(e) => hoverQuantity(e.target, onHighlight)} onPointerLeave={() => onHighlight(null)}>
      <dt>{v.kind}</dt>
      <dd>{v.kinds[info.kind]}</dd>
      <dt>{v.direct}</dt>
      <dd>
        <span className="rl-line nowrap">
          <Tex tex={`|${TEX.A('1')}| = ${texNum(len1, 2)}\\ \\text{Å},\\ |${TEX.A('2')}| = ${texNum(len2, 2)}\\ \\text{Å}`} />
        </span>
        <span className="sub rl-line nowrap">
          <Tex tex={`\\varphi = ${texNum(phi, 1)}^\\circ,\\ ${TEX.OMEGA2} = ${texNum(len1 * len2 * Math.sin((phi * Math.PI) / 180), 2)}\\ \\text{Å}^2`} />
        </span>
      </dd>
      <dt>{v.reciprocal}</dt>
      <dd>
        <span className="rl-line nowrap">
          <Tex tex={`${TEX.B('1')} = ${vecTex(info.b1, 3)}\\ \\text{Å}^{-1}`} />
        </span>
        <span className="rl-line nowrap">
          <Tex tex={`${TEX.B('2')} = ${vecTex(info.b2, 3)}\\ \\text{Å}^{-1}`} />
        </span>
        <span className="sub rl-line">{v.d10(formatNumber(info.d10, 2), ortho)}</span>
        <span className="sub rl-line">{v.angleB1(formatNumber(info.angleB1A1, 1))}</span>
      </dd>
      <dt>{v.g}</dt>
      <dd>
        {g.gLen < 1e-9 ? (
          <span className="sub">{v.zero}</span>
        ) : (
          <>
            <span className="rl-line nowrap">
              <Tex tex={`${Gs} = ${vecTex(g.g, 3)}\\ \\text{Å}^{-1}`} />
            </span>
            <span className="rl-line nowrap">
              <Tex tex={`${Ds} = 2\\pi/|${Gs}| = ${texNum(g.d, 3)}\\ \\text{Å}`} />
            </span>
            <span className="sub rl-line">
              {g.angleToDirection !== null && g.angleToDirection < 0.05 ? v.parallel : v.angleDir(formatNumber(g.angleToDirection ?? 0, 1))}
            </span>
            {g.n > 1 && <span className="sub rl-line">{v.order(g.n, base)}</span>}
          </>
        )}
      </dd>
      {densityShells !== null && (
        <>
          <dt>{v.density}</dt>
          <dd>
            <span className="sub">{v.densityNote(densityShells, terms)}</span>
          </dd>
        </>
      )}
    </dl>
  )
}

function Values3D({ kind, onHighlight }: { kind: (typeof CUBIC_OPTIONS)[number]['id']; onHighlight: (q: QuantityId | null) => void }): JSX.Element {
  const v = s.values
  const r = cubicReciprocal(kind)
  const d = r.direct
  const pre = kind === 'sc' ? 'a' : '\\tfrac{a}{2}'
  const scaleDirect = kind === 'sc' ? 1 : 2
  const aRows = [d.a1, d.a2, d.a3].map(
    (vec, i) => `${TEX.A(String(i + 1))} = ${pre}${texComponents([vec[0] * scaleDirect, vec[1] * scaleDirect, vec[2] * scaleDirect])}`
  )
  const bRows = r.b.map((vec, i) => `${TEX.B(String(i + 1))} = \\tfrac{2\\pi}{a}${texComponents(vec)}`)
  const omegaTex = kind === 'sc' ? 'a^3' : kind === 'fcc' ? 'a^3/4' : 'a^3/2'
  const volTex = kind === 'sc' ? '(2\\pi/a)^3' : kind === 'fcc' ? '4(2\\pi/a)^3' : '2(2\\pi/a)^3'
  const side = r.recipCubeSide === 1 ? '2π/a' : '4π/a'
  return (
    <dl className="values rl-values" onPointerOver={(e) => hoverQuantity(e.target, onHighlight)} onPointerLeave={() => onHighlight(null)}>
      <dt>{v.cubicDirect}</dt>
      <dd>
        {aRows.map((t) => (
          <span key={t} className="rl-line nowrap">
            <Tex tex={t} />
          </span>
        ))}
        <span className="rl-line nowrap">
          <Tex tex={`${TEX.OMEGA} = ${omegaTex}`} />
        </span>
      </dd>
      <dt>{v.cubicRecip}</dt>
      <dd>
        {bRows.map((t) => (
          <span key={t} className="rl-line nowrap">
            <Tex tex={t} />
          </span>
        ))}
        <span className="rl-line nowrap">
          <Tex tex={`(2\\pi)^3/${TEX.OMEGA} = ${volTex}`} />
        </span>
        <span className="sub rl-line">{v.recipIs(s.cubic.name[r.recipKind], side)}</span>
      </dd>
      <dt />
      <dd className="sub rl-note-small">{v.tableNote}</dd>
    </dl>
  )
}

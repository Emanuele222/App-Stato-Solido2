/**
 * Sezione «Raggi X e legge di Bragg» (dispensa «Struttura cristallina» §12, r. 1353–1759).
 *
 * Vista 1 «Piani e raggi»: figura `bragg` dal vivo con il cammino in più DE + EF e l'indicatore
 * di fase (2d sinθ contro nλ, fasori degli Nₚ piani, onde in uscita). Vista 2 «Scansione θ:2θ»:
 * somma reticolare in funzione di 2θ con Nₚ piani; lo strumento «Tubo a raggi X» la sostituisce
 * con lo spettro schematico del tubo.
 */
import { useCallback, useMemo, useState, type JSX, type PointerEvent } from 'react'
import type { AnodeId } from '../../physics/diffraction'
import { Panel, PresetMenu, Stepper, ToolToggle } from '../../ui/controls'
import { formatNumber } from '../../ui/format'
import { GuidePanel } from '../../ui/GuidePanel'
import { FOLLOW, GLIDE, useTweened } from '../../ui/motion'
import { SceneView, SectionLayout } from '../../ui/shell'
import { RichText, Tex } from '../../ui/tex'
import { isQuantityId, type QuantityId } from '../../ui/theme'
import { LiveFormula } from '../../viz/LiveFormula'
import { BraggPlanesView } from './BraggPlanesView'
import { BRAGG_DEFS, BRAGG_FORMULA, membersTex, TUBE_FORMULAS } from './formulas'
import { FAMILY_PRESETS, LAMBDA_PRESETS, PARAMS, PLANES, TUBE } from './manifest'
import { allowedOrders, braggState, formatHkl, moseley, tubeSpectrum, type OrdersInfo, type BraggState } from './model'
import { ScanView } from './ScanView'
import { SectionSlider } from './SectionSlider'
import { useBraggStore, type BraggStoreState } from './store'
import { strings as s } from './strings'
import { TubeView } from './TubeView'
import './recip-bragg.css'

const FAMILY_OPTIONS = FAMILY_PRESETS.map((p) => ({ id: p.id, label: p.label }))
const LAMBDA_OPTIONS = LAMBDA_PRESETS.map((p) => ({ id: p.id, label: p.label }))
const ANODES_LIST: readonly AnodeId[] = ['Cu', 'Mo']

function hoverQuantity(e: PointerEvent, setHighlight: (q: QuantityId | null) => void): void {
  const term = (e.target as Element).closest?.('[data-q]')
  const q = term?.getAttribute('data-q')
  setHighlight(isQuantityId(q) ? q : null)
}

export function BraggSection(): JSX.Element {
  const st = useBraggStore()
  const shown = useTweened(st.params, st.transition === 'glide' ? GLIDE : FOLLOW)
  const planesTarget = useMemo(() => ({ planes: st.planes }), [st.planes])
  const shownPlanes = useTweened(planesTarget, GLIDE).planes
  const tubeTarget = useMemo(() => ({ voltage: st.voltage }), [st.voltage])
  const shownTube = useTweened(tubeTarget, FOLLOW)
  const zTarget = useMemo(() => ({ z: st.z }), [st.z])
  const shownZ = useTweened(zTarget, GLIDE).z
  const [voltageHover, setVoltageHover] = useState(false)
  const setHighlight = st.setHighlight

  const state = useMemo(() => braggState(shown.theta, shown.d, shown.lambda, st.planes), [shown, st.planes])
  const shownOrders = useMemo(() => allowedOrders(shown.d, shown.lambda, st.hkl), [shown.d, shown.lambda, st.hkl])
  const targetOrders = useMemo(() => allowedOrders(st.params.d, st.params.lambda, st.hkl), [st.params.d, st.params.lambda, st.hkl])
  const litOrder = state.lit ? shownOrders.orders.find((o) => o.n === state.nearestN) : undefined

  const onPickTheta = useCallback((t: number) => useBraggStore.getState().goToTheta(t), [])
  const onPickLambda = useCallback((l: number) => useBraggStore.getState().setLambda(l), [])

  const lambdaPresetId = LAMBDA_PRESETS.find((l) => Math.abs(l.lambda - st.params.lambda) < 1e-6)?.id ?? null
  const sliderValues = st.transition === 'glide' ? shown : st.params

  const tools = (
    <ToolToggle pressed={st.showTube} onToggle={st.toggleTube} quantity="lambda" title={s.tools.tubeTitle}>
      {s.tools.tube}
    </ToolToggle>
  )

  const planesStepper = (
    <div
      className={'bragg-stepper' + (st.highlight === 'SG' ? ' is-on' : '')}
      data-q="SG"
      onMouseEnter={() => setHighlight('SG')}
      onMouseLeave={() => setHighlight(null)}
      onFocus={() => setHighlight('SG')}
      onBlur={() => setHighlight(null)}
    >
      <Stepper
        label={s.params.planesLabel}
        value={st.planes}
        min={PLANES.min}
        max={PLANES.max}
        onChange={st.setPlanes}
        decreaseLabel={s.params.planesDecrease}
        increaseLabel={s.params.planesIncrease}
      />
    </div>
  )

  const params = (
    <>
      <PresetMenu label={s.params.familyLabel} freeLabel={s.params.familyFree} options={FAMILY_OPTIONS} value={st.familyId} onSelect={st.selectFamily} />
      {!st.showTube && (
        <PresetMenu label={s.params.lambdaLabel} freeLabel={s.params.lambdaFree} options={LAMBDA_OPTIONS} value={lambdaPresetId} onSelect={st.selectLambda} />
      )}
      {PARAMS.map((spec) => (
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
          active={st.highlight === spec.quantity}
          onChange={(v) => st.setParam(spec.id, v)}
          onHighlight={setHighlight}
        />
      ))}
      {!st.showTube && planesStepper}
      {st.showTube && (
        <>
          <SectionSlider
            symbol="V"
            label={s.params.voltage}
            value={st.voltage}
            min={TUBE.voltage.min}
            max={TUBE.voltage.max}
            step={TUBE.voltage.step}
            unit="kV"
            digits={1}
            onChange={st.setVoltage}
            onHover={setVoltageHover}
          />
          <div className="bragg-anode" role="group" aria-label={s.params.anodeGroup}>
            <span className="bragg-anode-label">{s.params.anodeGroup}</span>
            {ANODES_LIST.map((a) => (
              <ToolToggle key={a} pressed={st.anode === a} onToggle={() => st.setAnode(a)}>
                {a}
              </ToolToggle>
            ))}
          </div>
          <div className="bragg-stepper" title={s.params.zTitle}>
            <Stepper
              label={s.params.zLabel}
              value={st.z}
              min={TUBE.z.min}
              max={TUBE.z.max}
              onChange={st.setZ}
              decreaseLabel={s.params.zDecrease}
              increaseLabel={s.params.zIncrease}
            />
          </div>
        </>
      )}
    </>
  )

  const baseName = st.hkl ? formatHkl(st.hkl) : null
  const hint = litOrder ? (
    <span className="bragg-lit">
      {litOrder.n >= 2
        ? s.planes.hintHigher(litOrder.n, baseName, litOrder.reflection ? formatHkl(litOrder.reflection) : null)
        : s.planes.hintLit(litOrder.n, litOrder.reflection ? formatHkl(litOrder.reflection) : null)}
    </span>
  ) : (
    s.planes.hintOff
  )

  const scene = (
    <>
      <SceneView tag={s.planes.tag} hint={hint} className="bragg-view-planes">
        <div className="bragg-planes-body">
          <div className="bragg-orders" role="group" aria-label={s.planes.ordersAria}>
            <span className="bragg-orders-label">{s.planes.orders}</span>
            {targetOrders.orders.length === 0 && <span className="bragg-orders-missing">{s.planes.noOrders}</span>}
            {targetOrders.orders.map((o) => (
              <button
                key={o.n}
                type="button"
                className="bragg-order"
                data-q="braggAngle"
                aria-pressed={state.lit && state.nearestN === o.n}
                aria-label={s.planes.orderAria(o.n, formatNumber(o.thetaDeg, 2))}
                onClick={() => onPickTheta(o.thetaDeg)}
              >
                {s.planes.orderButton(o.n)}
              </button>
            ))}
            {targetOrders.orders.length > 0 && <span className="bragg-orders-missing">{s.planes.missing(targetOrders.firstMissing.n)}</span>}
          </div>
          <div className="bragg-planes-canvas">
            <BraggPlanesView thetaDeg={shown.theta} d={shown.d} lambda={shown.lambda} planes={shownPlanes} state={state} highlight={st.highlight} />
          </div>
        </div>
      </SceneView>
      {st.showTube ? (
        <SceneView tag={s.tube.tag(st.anode)} hint={s.tube.hint}>
          <TubeView
            anode={st.anode}
            voltage={shownTube.voltage}
            z={shownZ}
            lambda={st.params.lambda}
            voltageHover={voltageHover}
            highlightLambda={st.highlight === 'lambda'}
            onPickLambda={onPickLambda}
          />
        </SceneView>
      ) : (
        <SceneView tag={s.scan.tag(st.planes)} hint={s.scan.hint}>
          <ScanView
            thetaDeg={shown.theta}
            d={shown.d}
            lambda={shown.lambda}
            planes={shownPlanes}
            state={state}
            orders={shownOrders}
            highlight={st.highlight}
            onPickTheta={onPickTheta}
          />
        </SceneView>
      )}
    </>
  )

  const hasOrders = shownOrders.orders.length > 0
  const nShown = hasOrders ? Math.min(shownOrders.orders.length, Math.max(1, state.nearestN)) : null
  const members = membersTex(
    formatNumber(state.pathDiff, 4),
    formatNumber((nShown ?? 1) * shown.lambda, 4),
    nShown,
    formatNumber(2 * shown.d, 4)
  )

  const aside = (
    <>
      <Panel title={s.formula.title} className="formula-panel bragg-formula-panel">
        <LiveFormula tex={BRAGG_FORMULA} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} ariaLabel={s.formula.aria} className="formula-main" />
        <div className={'bragg-members' + (state.lit ? ' is-lit' : '')}>
          {members.map((tex, i) => (
            <LiveFormula key={i} tex={tex} display={false} highlight={st.highlight} onHighlight={setHighlight} />
          ))}
        </div>
        <div className="formula-defs">
          {(st.showTube ? TUBE_FORMULAS : BRAGG_DEFS).map((tex) => (
            <LiveFormula key={tex} tex={tex} display={false} highlight={st.highlight} onHighlight={setHighlight} pulse={st.pulse} />
          ))}
        </div>
        <OrdersTable orders={targetOrders} state={state} onHighlight={setHighlight} />
        <Values st={st} state={state} onHighlight={setHighlight} />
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
      scene={<div className={'bragg-scene' + (st.showTube ? ' is-tube' : '')}>{scene}</div>}
      params={params}
      aside={aside}
      asideLabel={s.asideLabel}
    />
  )
}

function OrdersTable({ orders, state, onHighlight }: { orders: OrdersInfo; state: BraggState; onHighlight: (q: QuantityId | null) => void }): JSX.Element {
  const v = s.values
  return (
    <div className="bragg-orders-block" onPointerOver={(e) => hoverQuantity(e, onHighlight)} onPointerLeave={() => onHighlight(null)}>
      <div className="bragg-orders-title">{v.orders}</div>
      {orders.orders.length === 0 ? (
        <div className="sub">{v.none}</div>
      ) : (
        <table className="bragg-orders-table num">
          <thead>
            <tr>
              <th>{v.ordersHead[0]}</th>
              <th data-q="braggAngle">{v.ordersHead[1]}</th>
              <th data-q="braggAngle">{v.ordersHead[2]}</th>
              <th data-q="hkl">{v.ordersHead[3]}</th>
            </tr>
          </thead>
          <tbody>
            {orders.orders.map((o) => (
              <tr key={o.n} className={state.lit && state.nearestN === o.n ? 'is-lit' : undefined}>
                <td>{o.n}</td>
                <td>{formatNumber(o.thetaDeg, 2)}°</td>
                <td>{formatNumber(o.twoThetaDeg, 2)}°</td>
                <td className="nowrap">{o.reflection ? formatHkl(o.reflection) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="sub bragg-missing-row">
        n = {orders.firstMissing.n}: <Tex tex="\sin\htmlData{q=braggAngle}{\theta}" /> = {formatNumber(orders.firstMissing.sinTheta, 3)} &gt; 1
      </div>
    </div>
  )
}

function Values({ st, state, onHighlight }: { st: BraggStoreState; state: BraggState; onHighlight: (q: QuantityId | null) => void }): JSX.Element {
  const v = s.values
  const tube = st.showTube ? tubeSpectrum(st.anode, st.voltage, 8) : null
  const mos = moseley(st.z)
  return (
    <dl className="values bragg-values" onPointerOver={(e) => hoverQuantity(e, onHighlight)} onPointerLeave={() => onHighlight(null)}>
      <dt>{v.pathRatio}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="2\htmlData{q=hkl}{d}\sin\htmlData{q=braggAngle}{\theta}/\htmlData{q=lambda}{\lambda}" /> = {formatNumber(state.ratio, 3)}
        </span>{' '}
        <span className="sub nowrap">({v.offset(formatNumber(state.phaseFrac, 2, { signed: true }))})</span>
      </dd>
      <dt>{v.intensity}</dt>
      <dd>
        <span className="nowrap">
          <Tex tex="\htmlData{q=SG}{I}/\htmlData{q=SG}{I_{\text{piano}}}" /> = {formatNumber(state.intensity, 1)}
        </span>{' '}
        <span className="sub nowrap">{v.ofMax(st.planes * st.planes)}</span>
      </dd>
      {tube && (
        <>
          <dt>{v.tube}</dt>
          <dd>
            <span className="nowrap">
              <Tex tex="\htmlData{q=lambda}{\lambda_{\min}}" /> = {formatNumber(tube.lambdaMin, 3)}&nbsp;Å
            </span>{' '}
            <span className="sub nowrap">
              ({v.lines} {tube.linesPresent ? v.present : v.absent})
            </span>
            <span className="sub note bragg-block">
              <RichText text={v.threshold(formatNumber(tube.thresholdKeV, 2), tube.thresholdKnown)} />
            </span>
          </dd>
          <dt>{v.moseley}</dt>
          <dd>
            <RichText text={v.moseleyNote(st.z, formatNumber(mos.energyKeV, 2), formatNumber(mos.lambda, 3))} />
          </dd>
        </>
      )}
    </dl>
  )
}

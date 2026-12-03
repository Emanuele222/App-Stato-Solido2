/**
 * Laboratorio di sviluppo dei componenti di cristallografia (incarico 18, parte D).
 * Si apre solo in sviluppo (`import.meta.env.DEV`) con l'indirizzo `#lab-cristallo`;
 * in produzione App.tsx non lo importa. Serve alla regia per provare CrystalViewer3D,
 * LatticeView2D, plot.ts e GuidePanel prima delle sezioni.
 * Geometria e picchi vengono da physics/ (lattice.ts, structures.ts, diffraction.ts, incarico 18A).
 */
import { useCallback, useMemo, useState, type JSX } from 'react'
import { ParamSlider, ToolToggle } from '../ui/controls'
import { GuidePanel } from '../ui/GuidePanel'
import { FOLLOW, useTweened } from '../ui/motion'
import { DERIVED_TONES, QUANTITIES, SPECIES, TOKENS, type QuantityId } from '../ui/theme'
import { formatNumber } from '../ui/format'
import { siPowderPeaks } from '../home/curves'
import {
  atomsInConventionalCell,
  bccLattice,
  brillouinZones2D,
  buildStructure,
  convexPolyhedronFromHalfSpaces,
  cross2,
  fccBrillouinPoints,
  fccLattice,
  firstBrillouinZone3D,
  latticePoints2D,
  millerFromIntercepts,
  parallelepiped,
  reciprocalLattice2D,
  wignerSeitz2D,
  wignerSeitz3D,
  type ConvexPolyhedron,
  type Lattice2D,
  type Vec3
} from '../physics'
import { CrystalViewer3D, type CrystalScene3D, type Polyhedron3D, type Sphere3D } from '../viz/CrystalViewer3D'
import {
  LatticeView2D,
  divergingColorizer,
  type Circle2D,
  type Handle2D,
  type LatticePoint2D,
  type Polygon2D,
  type SnapKind,
  type Vec2,
  type Vector2D
} from '../viz/LatticeView2D'
import { PlotCanvas } from '../viz/PlotCanvas'
import { drawAxes, drawStickPeaks, invFrameX, nearestPeak, standardFrame, type DrawnPeak, type StickPeak } from '../viz/plot'
import { labGuide, labStrings as s } from './strings'
import './lab.css'

type Mode3D = 'cell' | 'ws' | 'bz'

const DIRECT_WINDOW = { xMin: -9, xMax: 9, yMin: -6.5, yMax: 6.5 }
const RECIP_WINDOW = { xMin: -5.2, xMax: 5.2, yMin: -3.8, yMax: 3.8 }

// ─── Adattatori dalla fisica ai componenti (solo presentazione) ──────────────

/** Chiave stabile di un punto in quarti di `unit`: id che non cambia quando cambia a. */
function pointKey(v: Vec3, unit: number): string {
  return v.map((x) => Math.round((x / unit) * 4) + 0).join(',')
}

const add3v = (u: Vec3, t: Vec3): Vec3 => [u[0] + t[0], u[1] + t[1], u[2] + t[2]]

/** Facce di un poliedro convesso come liste di vertici (già ordinati da lattice.ts), traslate di t. */
function polyhedronFaces(p: ConvexPolyhedron, t: Vec3 = [0, 0, 0]): { faces: Vec3[][]; hexagon: boolean[] } {
  return {
    faces: p.faces.map((f) => f.vertices.map((i) => add3v(p.vertices[i], t))),
    hexagon: p.faces.map((f) => f.vertices.length === 6)
  }
}

/** Spigoli di un poliedro convesso (coppie di vertici consecutivi delle facce, senza doppioni). */
function polyhedronEdges(p: ConvexPolyhedron, unit: number): { id: string; from: Vec3; to: Vec3 }[] {
  const seen = new Set<string>()
  const out: { id: string; from: Vec3; to: Vec3 }[] = []
  for (const f of p.faces) {
    for (let i = 0; i < f.vertices.length; i++) {
      const from = p.vertices[f.vertices[i]]
      const to = p.vertices[f.vertices[(i + 1) % f.vertices.length]]
      const id = 'e' + [pointKey(from, unit), pointKey(to, unit)].sort().join('|')
      if (seen.has(id)) continue
      seen.add(id)
      out.push({ id, from, to })
    }
  }
  return out
}

/**
 * Piano di Miller dalle intercette (t, 1, 1) in unità di a: (hkl) da millerFromIntercepts
 * (r. 1272–1306); il piano è h x + k y + l z = m·a (m = moltiplicatore del passo 3) e il suo
 * ritaglio nel cubo [0, a]³ è la faccia sul piano del poliedro cubo ∩ {hkl·r ≤ m·a}.
 */
function millerPlaneInCube(t: number, a: number): { hkl: Vec3; section: Vec3[] } {
  const m = millerFromIntercepts([t, 1, 1])
  const n = m.hkl
  const d = m.multiplier * a
  try {
    const poly = convexPolyhedronFromHalfSpaces([
      { normal: [1, 0, 0], offset: a },
      { normal: [-1, 0, 0], offset: 0 },
      { normal: [0, 1, 0], offset: a },
      { normal: [0, -1, 0], offset: 0 },
      { normal: [0, 0, 1], offset: a },
      { normal: [0, 0, -1], offset: 0 },
      { normal: n, offset: d }
    ])
    const len = Math.hypot(n[0], n[1], n[2])
    const face = poly.faces.find(
      (f) => Math.abs(f.normal[0] - n[0] / len) + Math.abs(f.normal[1] - n[1] / len) + Math.abs(f.normal[2] - n[2] / len) < 1e-9
    )
    return { hkl: n, section: face ? face.vertices.map((i) => poly.vertices[i]) : [] }
  } catch {
    return { hkl: n, section: [] }
  }
}

export default function CrystalLab(): JSX.Element {
  const [highlight, setHighlight] = useState<QuantityId | null>(null)
  const [log, setLog] = useState<Record<string, string>>({})
  const note = useCallback((key: string, value: string) => setLog((l) => (l[key] === value ? l : { ...l, [key]: value })), [])

  return (
    <div className="lab">
      <header className="lab-head">
        <div>
          <h1>{s.title}</h1>
          <p>{s.subtitle}</p>
        </div>
        <a className="lab-back" href="#">
          {s.back}
        </a>
      </header>
      <div className="lab-row lab-row-3d">
        <Viewer3DDemo highlight={highlight} note={note} />
        <aside className="lab-side">
          <div className="lab-card">
            <h2>{s.log.title}</h2>
            <dl className="lab-log">
              {Object.entries(log).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd className="num">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="lab-hl" role="group" aria-label={s.highlight.label}>
              <span>{s.highlight.label}:</span>
              {(['a', 'k', 'hkl', 'lambda', 'SG'] as const).map((q) => (
                <ToolToggle key={q} quantity={q} pressed={highlight === q} onToggle={() => setHighlight(highlight === q ? null : q)}>
                  {q}
                </ToolToggle>
              ))}
            </div>
          </div>
          <GuidePanel guide={labGuide} onHighlight={setHighlight} highlight={highlight} />
        </aside>
      </div>
      <Lattice2DDemo highlight={highlight} note={note} />
      <div className="lab-row">
        <PowderDemo note={note} />
      </div>
    </div>
  )
}

// ─── 1. Visore 3D ─────────────────────────────────────────────────────────────

function Viewer3DDemo({ highlight, note }: { highlight: QuantityId | null; note: (k: string, v: string) => void }): JSX.Element {
  const [mode, setMode] = useState<Mode3D>('cell')
  const [a, setA] = useState(3.61)
  const [contact, setContact] = useState(false)
  const [intercept, setIntercept] = useState(1)
  const [autoRotate, setAutoRotate] = useState(false)

  const scene = useMemo<CrystalScene3D>(() => {
    if (mode === 'bz') {
      // 1ª zona del FCC (ottaedro troncato in Å⁻¹, firstBrillouinZone3D) con i punti notevoli
      const to = polyhedronFaces(firstBrillouinZone3D(fccLattice(a)))
      const poly: Polyhedron3D = {
        id: 'to',
        faces: to.faces,
        color: DERIVED_TONES.reciprocal.color,
        faceColors: to.hexagon.map((h) => (h ? DERIVED_TONES.reciprocal.color : SPECIES.same.fill)),
        opacity: 0.14,
        edgeColor: DERIVED_TONES.reciprocal.color
      }
      const bzPoints = fccBrillouinPoints(a)
      const L = bzPoints.find((p) => p.label === 'L')?.k ?? ([0, 0, 0] as Vec3)
      return {
        polyhedra: [poly],
        points: bzPoints.map((p) => ({ id: p.label, at: p.k, label: p.label, color: TOKENS.text })),
        vectors: [{ id: 'kvec', from: [0, 0, 0], to: L, color: QUANTITIES.k.color, label: 'k', quantity: 'k' }]
      }
    }
    // cella convenzionale del FCC: atomi (vertici e centri delle facce) e spigoli del cubo
    const fcc = buildStructure('fcc', a)
    const cellAtoms = atomsInConventionalCell(fcc).atoms
    const R = contact ? (Math.SQRT2 * a) / 4 : 0.06 * a
    const spheres: Sphere3D[] = cellAtoms.map((at) => ({
      id: 'at' + pointKey(at.r, a),
      center: at.r,
      radius: R,
      species: 'same',
      opacity: mode === 'ws' ? 0.25 : 1
    }))
    const segments = polyhedronEdges(parallelepiped(fcc.cell), a).map((e) => ({
      ...e,
      color: QUANTITIES.a.color,
      width: 1.25,
      quantity: 'a' as const,
      opacity: mode === 'ws' ? 0.35 : 1
    }))
    // Wigner–Seitz del BCC (ottaedro troncato) attorno al punto al centro del cubo
    const to = polyhedronFaces(wignerSeitz3D(bccLattice(a)), [a / 2, a / 2, a / 2])
    const poly: Polyhedron3D = {
      id: 'to',
      faces: to.faces,
      color: QUANTITIES.a.color,
      faceColors: to.hexagon.map((h) => (h ? QUANTITIES.a.color : SPECIES.same.fill)),
      opacity: 0.14,
      edgeColor: QUANTITIES.a.color,
      quantity: 'a'
    }
    const { a1: p1, a2: p2, a3: p3 } = fccLattice(a)
    // piano con intercette (t, 1, 1)·a
    const { section } = millerPlaneInCube(intercept, a)
    return {
      spheres,
      segments,
      polyhedra: mode === 'cell' ? [] : [poly],
      vectors:
        mode === 'cell'
          ? [
              { id: 'a1', to: p1, color: QUANTITIES.a.color, label: 'a_1', quantity: 'a' },
              { id: 'a2', to: p2, color: QUANTITIES.a.color, label: 'a_2', quantity: 'a' },
              { id: 'a3', to: p3, color: QUANTITIES.a.color, label: 'a_3', quantity: 'a' }
            ]
          : [],
      polygons:
        mode === 'cell' && section.length >= 3
          ? [{ id: 'plane', vertices: section, color: QUANTITIES.hkl.color, opacity: 0.3, edgeColor: QUANTITIES.hkl.color, quantity: 'hkl' }]
          : [],
      handles:
        mode === 'cell'
          ? [
              {
                id: 'px',
                origin: [0, 0, 0],
                direction: [a, 0, 0],
                t: intercept,
                tMin: 0.3,
                tMax: 2.5,
                color: QUANTITIES.hkl.color,
                ariaLabel: s.viewer.handleAria,
                quantity: 'hkl'
              }
            ]
          : []
    }
  }, [mode, a, contact, intercept])

  const frame = useMemo(() => {
    if (mode === 'bz') return { center: [0, 0, 0] as const, radius: (Math.PI / a) * Math.sqrt(5) * 1.05 }
    if (mode === 'ws') return { center: [a / 2, a / 2, a / 2] as const, radius: a * 0.95 }
    return { center: [a / 2, a / 2, a / 2] as const, radius: a * 0.95 }
  }, [mode, a])

  return (
    <section className="lab-card lab-3d">
      <div className="lab-card-head">
        <span className="view-tag">{s.viewer.tag}</span>
        <div className="lab-tools" role="group" aria-label={s.viewer.modesLabel}>
          {(['cell', 'ws', 'bz'] as const).map((m) => (
            <ToolToggle key={m} pressed={mode === m} onToggle={() => setMode(m)}>
              {s.viewer.modes[m]}
            </ToolToggle>
          ))}
          <ToolToggle pressed={contact} quantity="rAtom" onToggle={() => setContact((c) => !c)}>
            {s.viewer.contact}
          </ToolToggle>
        </div>
      </div>
      <div className="lab-3d-body">
        <CrystalViewer3D
          scene={scene}
          frame={frame}
          labels={{
            ariaLabel: s.viewer.ariaLabel,
            resetView: s.viewer.resetView,
            webglUnavailable: s.viewer.webglUnavailable,
            loading: s.viewer.loading,
            autoRotate: s.viewer.autoRotate,
            hint: s.viewer.hint
          }}
          highlight={highlight}
          autoRotate={autoRotate}
          onAutoRotateChange={setAutoRotate}
          onHover={(id) => note('3D ' + s.log.hover, id ?? s.log.none)}
          onPick={(id) => note('3D ' + s.log.pick, id ?? s.log.none)}
          onHandleDrag={(id, t) => {
            // passo 0,05 a: intercette razionali semplici, quindi (hkl) leggibili
            const tq = Math.round(t * 20) / 20
            setIntercept(tq)
            const hkl = millerFromIntercepts([tq, 1, 1]).hkl
            note('3D ' + s.log.handle, `${id}: intercette ${formatNumber(tq, 2)}, 1, 1 → (${hkl.join(' ')})`)
          }}
          minHeight={300}
        />
      </div>
      <div className="lab-params">
        <ParamSlider
          quantity="a"
          symbol="a"
          label={s.viewer.latticeConstant}
          value={a}
          min={3}
          max={4.6}
          step={0.01}
          unit="Å"
          digits={2}
          onChange={setA}
        />
      </div>
    </section>
  )
}

// ─── 2. Viste 2D affiancate ───────────────────────────────────────────────────

function Lattice2DDemo({ highlight, note }: { highlight: QuantityId | null; note: (k: string, v: string) => void }): JSX.Element {
  const [a1, setA1] = useState<Vec2>([3, 0])
  const [a2, setA2] = useState<Vec2>([1.2, 2.7])
  const [kTail, setKTail] = useState<Vec2>([-2.6, -0.9])
  const [wave, setWave] = useState(false)
  // le maniglie seguono il cursore con una transizione breve (FOLLOW), come i cursori
  const tw = useTweened({ a1x: a1[0], a1y: a1[1], a2x: a2[0], a2y: a2[1] }, FOLLOW)
  const A1: Vec2 = [tw.a1x, tw.a1y]
  const A2: Vec2 = [tw.a2x, tw.a2y]
  const lattice: Lattice2D = { a1: A1, a2: A2 }
  // a₁ ∥ a₂ (o quasi): niente reticolo né reciproco, invece di un'eccezione
  const degenerate = Math.abs(cross2(A1, A2)) < 1e-3 * (Math.hypot(...A1) * Math.hypot(...A2) || 1)

  const direct = useMemo(() => {
    const pts: LatticePoint2D[] = degenerate
      ? []
      : latticePoints2D(lattice, { kind: 'rect', ...DIRECT_WINDOW }).map((q) => ({ id: `${q.n1},${q.n2}`, p: q.r, species: 'same' as const, radius: 3.5 }))
    const cell: Polygon2D = {
      id: 'cell',
      vertices: [
        [0, 0],
        A1,
        [A1[0] + A2[0], A1[1] + A2[1]],
        A2
      ],
      fill: QUANTITIES.a.color,
      fillAlpha: 0.14,
      stroke: QUANTITIES.a.color,
      strokeWidth: 1.25,
      quantity: 'a'
    }
    const vectors: Vector2D[] = [
      { id: 'a1', to: A1, color: QUANTITIES.a.color, label: 'a_1', quantity: 'a' },
      { id: 'a2', to: A2, color: QUANTITIES.a.color, label: 'a_2', quantity: 'a' }
    ]
    return { pts, cell, vectors }
  }, [A1[0], A1[1], A2[0], A2[1]]) // eslint-disable-line react-hooks/exhaustive-deps

  const recipLattice: Lattice2D | null = degenerate ? null : reciprocalLattice2D(lattice)
  const b1: Vec2 = recipLattice ? recipLattice.a1 : [0, 0]
  const b2: Vec2 = recipLattice ? recipLattice.a2 : [0, 0]
  // onda e^{iG·r} con G = b₁ + b₂ (parte reale) e i suoi piani di fase costante
  const G: Vec2 = [b1[0] + b2[0], b1[1] + b2[1]]
  const waveSample = useCallback((x: number, y: number) => Math.cos(G[0] * x + G[1] * y), [G[0], G[1]]) // eslint-disable-line react-hooks/exhaustive-deps
  const waveColor = useMemo(() => divergingColorizer(DERIVED_TONES.reciprocal.color, TOKENS.muted, 1, 0.38), [])

  const handles: Handle2D[] = [
    {
      id: 'a1',
      p: a1,
      color: QUANTITIES.a.color,
      ariaLabel: s.direct.a1Handle,
      step: 0.05,
      snap: { reference: a2, angles: [90, 120, 60], equalLength: true },
      quantity: 'a'
    },
    {
      id: 'a2',
      p: a2,
      color: QUANTITIES.a.color,
      ariaLabel: s.direct.a2Handle,
      step: 0.05,
      snap: { reference: a1, angles: [90, 120, 60], equalLength: true },
      quantity: 'a'
    }
  ]

  // reciproco: punti G, zone 1–3, cerchio di Ewald
  const recip = useMemo(() => {
    if (!recipLattice) return { pts: [], zones: [], ws: [] as Vec2[] }
    const pts = latticePoints2D(recipLattice, { kind: 'rect', ...RECIP_WINDOW }).map((q) => ({ id: `${q.n1},${q.n2}`, p: q.r }))
    let zones: { zone: number; poly: readonly Vec2[] }[] = []
    let ws: readonly Vec2[] = []
    try {
      zones = brillouinZones2D(recipLattice, 3).flatMap((z) => z.pieces.map((poly) => ({ zone: z.index, poly })))
      ws = wignerSeitz2D(recipLattice).polygon
    } catch {
      // reticolo troppo schiacciato per la regione di lavoro: si mostrano solo i punti
    }
    return { pts, zones, ws }
  }, [b1[0], b1[1], b2[0], b2[1]]) // eslint-disable-line react-hooks/exhaustive-deps

  const k: Vec2 = [-kTail[0], -kTail[1]] // k termina in O, coda nel centro del cerchio (r. 2286–2298)
  const kLen = Math.hypot(k[0], k[1])
  const onCircle = recip.pts.filter((q) => {
    if (q.p[0] === 0 && q.p[1] === 0) return false
    return Math.abs(Math.hypot(q.p[0] - kTail[0], q.p[1] - kTail[1]) - kLen) < 0.04 * kLen
  })
  const zoneAlpha = [0.3, 0.17, 0.08]

  const recipPolys: Polygon2D[] = [
    ...recip.zones.map((z, i) => ({
      id: `z${z.zone}-${i}`,
      vertices: z.poly,
      fill: DERIVED_TONES.reciprocal.color,
      fillAlpha: zoneAlpha[z.zone - 1],
      pickable: false
    })),
    { id: 'bz1', vertices: recip.ws, stroke: DERIVED_TONES.reciprocal.color, strokeWidth: 1.5 }
  ]
  const recipPoints: LatticePoint2D[] = recip.pts.map((q) => ({
    id: q.id,
    p: q.p,
    color: DERIVED_TONES.reciprocal.color,
    radius: 3.2,
    highlighted: onCircle.some((o) => o.id === q.id)
  }))
  const circles: Circle2D[] = [{ id: 'ewald', center: kTail, radius: kLen, stroke: QUANTITIES.lambda.color, width: 1.25, quantity: 'lambda' }]
  const recipVectors: Vector2D[] = [
    { id: 'b1', to: b1, color: DERIVED_TONES.reciprocal.color, label: 'b_1' },
    { id: 'b2', to: b2, color: DERIVED_TONES.reciprocal.color, label: 'b_2' },
    { id: 'k', from: kTail, to: [0, 0], color: QUANTITIES.k.color, label: 'k', quantity: 'k' },
    ...onCircle.slice(0, 3).map((q) => ({ id: 'kp' + q.id, from: kTail, to: q.p, color: DERIVED_TONES.kPrime.color, label: "k'", quantity: 'k' as const, width: 1.5 }))
  ]

  return (
    <div className="lab-row lab-row-2d">
      <section className="lab-card">
        <div className="lab-card-head">
          <span className="view-tag">{s.direct.tag}</span>
          <ToolToggle pressed={wave} onToggle={() => setWave((w) => !w)}>
            {s.direct.wave}
          </ToolToggle>
        </div>
        <div className="lab-2d-body">
          <LatticeView2D
            ariaLabel={s.direct.ariaLabel}
            window={DIRECT_WINDOW}
            colorMap={wave ? { sample: waveSample, colorize: waveColor, cellPx: 3 } : null}
            lineFamilies={wave ? [{ id: 'planes', normal: G, spacing: (2 * Math.PI) / Math.hypot(G[0], G[1]), color: DERIVED_TONES.reciprocal.color, width: 1, alpha: 0.6 }] : []}
            polygons={[direct.cell]}
            points={direct.pts}
            vectors={direct.vectors}
            handles={handles}
            highlight={highlight}
            axes
            onHandleDrag={(id, p, snap: SnapKind) => {
              if (id === 'a1') setA1(p)
              else setA2(p)
              note('2D ' + s.log.handle, `${id} = (${formatNumber(p[0], 2)}; ${formatNumber(p[1], 2)}) Å`)
              note('2D ' + s.log.snap, snap ?? s.log.none)
            }}
            onHover={(hit) => note('2D ' + s.log.hover, hit ? `${hit.kind} ${hit.id}` : s.log.none)}
            onPick={(hit) => note('2D ' + s.log.pick, hit ? `${hit.kind} ${hit.id}` : s.log.none)}
            minHeight={260}
          />
        </div>
        <p className="lab-readout num">
          |a₂|/|a₁| = {formatNumber(Math.hypot(...a2) / Math.hypot(...a1), 3)} · φ ={' '}
          {formatNumber((Math.acos((a1[0] * a2[0] + a1[1] * a2[1]) / (Math.hypot(...a1) * Math.hypot(...a2))) * 180) / Math.PI, 1)}° · Ω₂ ={' '}
          {formatNumber(Math.abs(a1[0] * a2[1] - a1[1] * a2[0]), 2)} Å²
        </p>
      </section>
      <section className="lab-card">
        <div className="lab-card-head">
          <span className="view-tag">{s.reciprocal.tag}</span>
        </div>
        <div className="lab-2d-body">
          <LatticeView2D
            ariaLabel={s.reciprocal.ariaLabel}
            window={RECIP_WINDOW}
            polygons={recipPolys}
            circles={circles}
            points={recipPoints}
            vectors={recipVectors}
            handles={[{ id: 'ktail', p: kTail, color: QUANTITIES.k.color, ariaLabel: s.reciprocal.kHandle, step: 0.05, quantity: 'k' }]}
            highlight={highlight}
            axes
            onHandleDrag={(_id, p) => {
              setKTail(p)
              note('Ewald', `|k| = ${formatNumber(Math.hypot(p[0], p[1]), 2)} Å⁻¹ · G sul cerchio: ${onCircle.length}`)
            }}
            onHover={(hit) => note('2D* ' + s.log.hover, hit ? `${hit.kind} ${hit.id}` : s.log.none)}
            minHeight={260}
          />
        </div>
        <p className="lab-readout num">
          a₁·b₁/2π = {formatNumber((a1[0] * b1[0] + a1[1] * b1[1]) / (2 * Math.PI), 3)} · a₁·b₂ = {formatNumber(a1[0] * b2[0] + a1[1] * b2[1], 3)} · λ ={' '}
          {formatNumber((2 * Math.PI) / kLen, 2)} Å
        </p>
      </section>
    </div>
  )
}

// ─── 3. Diffrattogramma ───────────────────────────────────────────────────────

function PowderDemo({ note }: { note: (k: string, v: string) => void }): JSX.Element {
  const [hoverId, setHoverId] = useState<string | null>(null)
  const peaks = useMemo<StickPeak[]>(() => {
    // Si con Cu Kα1 (powderPattern, estinzioni comprese) e le prime due righe Kβ
    const data = siPowderPeaks()
    const max = Math.max(...data.map((p) => p.intensity))
    return data.map((p) => ({ id: p.id, x: p.twoThetaDeg, height: p.intensity / max, state: p.state, label: p.label }))
  }, [])
  const drawnRef = useMemo(() => ({ current: [] as DrawnPeak[], frame: null as ReturnType<typeof standardFrame> | null }), [])

  return (
    <section className="lab-card lab-plot">
      <div className="lab-card-head">
        <span className="view-tag">{s.plot.tag}</span>
        <span className="view-hint">{s.plot.hint}</span>
      </div>
      <div className="lab-plot-body">
        <PlotCanvas
          ariaLabel={s.plot.ariaLabel}
          minHeight={230}
          draw={(ctx, size) => {
            const f = standardFrame(size.w, size.h, { xMin: 10, xMax: 165, yMin: 0, yMax: 1.25 }, { l: 30, b: 74, t: 24, r: 16 })
            drawnRef.frame = f
            drawAxes(ctx, f, { xLabel: s.plot.xLabel, yLabel: s.plot.yLabel, xUnit: '°', yNumbers: false, xTicks: 8, yLabelColor: QUANTITIES.SG.color, xLabelColor: QUANTITIES.braggAngle.color })
            drawnRef.current = drawStickPeaks(ctx, f, peaks, { highlightId: hoverId })
          }}
          onPointerMove={(x, y) => {
            const hit = nearestPeak(drawnRef.current, x, y, 6)
            const id = hit?.id ?? null
            if (id !== hoverId) {
              setHoverId(id)
              const p = peaks.find((q) => q.id === id)
              const f = drawnRef.frame
              note('2θ', p ? `${p.label}: 2θ = ${formatNumber(p.x, 2)}° (${p.state})` : f ? `${formatNumber(invFrameX(f, x), 1)}°` : s.log.none)
            }
          }}
          onPointerLeave={() => setHoverId(null)}
        />
      </div>
    </section>
  )
}

/**
 * Visore 3D comune dei capitoli «Cristallografia» e «Reticolo reciproco» (incarico 18).
 * Three.js caricato con import dinamico (come `Surface3D`, che resta com'è), camera
 * ortografica, stile lavagna: materiali piatti senza luci, linee nette di spessore in
 * pixel, nessun bagliore.
 *
 * API per gli autori delle sezioni — la scena è un dato (`CrystalScene3D`), ogni oggetto
 * con un `id` stabile; coordinate in Å (o Å⁻¹ per il reciproco), asse z verso l'alto:
 * - `spheres`: atomi {center, radius (stesse unità), species (toni neutri di SPECIES) o color,
 *   opacity, highlighted};
 * - `segments`: spigoli e legami {from, to, color, width px, dashed (nascosti o riferimenti)};
 * - `vectors`: freccia con etichetta {from?, to, color, label: 'a_1', 'b_2', '[110]'; labelBold
 *   default true (grassetto tondo dei vettori)};
 * - `polygons`: piani semitrasparenti convessi (piano di Miller ritagliato nella cella, facce)
 *   {vertices in ordine, color, opacity, edgeColor};
 * - `polyhedra`: poliedri convessi semitrasparenti con spigoli (WS, zone di Brillouin)
 *   {faces: liste ordinate di vertici, color o faceColors per faccia, opacity, edgeColor};
 * - `points`: punti etichettati (Γ, X, L, K, W);
 * - `handles`: maniglie vincolate a una retta {origin, direction, t, tMin, tMax}: il trascinamento
 *   (o le frecce sulla maniglia focalizzata) chiama `onHandleDrag(id, t)` con t lungo la retta
 *   (punto = origin + t·direction). Servono per le intercette di Miller.
 * Quando la scena cambia, posizioni, raggi e opacità si interpolano per `id` (`transition`,
 * default GLIDE; azzerata da prefers-reduced-motion); gli oggetti nuovi compaiono in
 * dissolvenza, quelli tolti spariscono in dissolvenza. Passare la scena memoizzata.
 * Interazione: trascina = ruota, rotella o pizzico = zoom, frecce = ruota, +/− = zoom,
 * «Vista iniziale»; auto-rotazione opzionale (`autoRotate`, spenta con movimento ridotto).
 * `onHover(id)` e `onPick(id)` per gli oggetti con `pickable` (default true per sfere,
 * poligoni, poliedri e punti). `highlight` accende gli oggetti con la stessa `quantity` e
 * attenua gli altri, come la formula viva.
 * Misure: altezza minima esplicita (`minHeight`, default 280 px), ResizeObserver,
 * devicePixelRatio (al più 2), risorse WebGL liberate allo smontaggio; messaggio di
 * ripiego se WebGL manca.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type JSX, type KeyboardEvent } from 'react'
import { GLIDE, useReducedMotion, type Transition } from '../ui/motion'
import { SPECIES, TOKENS, type QuantityId, type SpeciesId } from '../ui/theme'
import { drawLabel, measureLabel } from './mathLabel'
import './crystal.css'

import type * as ThreeNS from 'three'
import type { LineMaterial as LineMaterialT } from 'three/examples/jsm/lines/LineMaterial.js'
import type { LineSegments2 as LineSegments2T } from 'three/examples/jsm/lines/LineSegments2.js'
import type { LineSegmentsGeometry as LineSegmentsGeometryT } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'

export type Vec3 = readonly [number, number, number]

export interface Sphere3D {
  readonly id: string
  readonly center: Vec3
  readonly radius: number
  readonly species?: SpeciesId
  readonly color?: string
  readonly opacity?: number
  readonly highlighted?: boolean
  readonly quantity?: QuantityId
  readonly pickable?: boolean
}

export interface Segment3D {
  readonly id: string
  readonly from: Vec3
  readonly to: Vec3
  readonly color?: string
  /** Spessore in pixel (default 1,5). */
  readonly width?: number
  readonly dashed?: boolean
  readonly opacity?: number
  readonly quantity?: QuantityId
}

export interface Vector3D {
  readonly id: string
  readonly from?: Vec3
  readonly to: Vec3
  readonly color: string
  readonly label?: string
  readonly labelBold?: boolean
  readonly width?: number
  readonly opacity?: number
  readonly quantity?: QuantityId
}

export interface Polygon3D {
  readonly id: string
  /** Vertici di un poligono piano convesso, in ordine lungo il contorno. */
  readonly vertices: readonly Vec3[]
  readonly color: string
  /** Opacità del riempimento (default 0,3). */
  readonly opacity?: number
  readonly edgeColor?: string
  readonly edgeWidth?: number
  readonly dashedEdges?: boolean
  readonly quantity?: QuantityId
  readonly pickable?: boolean
}

export interface Polyhedron3D {
  readonly id: string
  /** Facce convesse, ciascuna con i vertici in ordine lungo il contorno. */
  readonly faces: readonly (readonly Vec3[])[]
  readonly color: string
  /** Colore per faccia (stesso ordine di `faces`), es. esagoni e quadrati dell'ottaedro troncato. */
  readonly faceColors?: readonly string[]
  /** Opacità delle facce (default 0,16). */
  readonly opacity?: number
  readonly edgeColor?: string
  readonly edgeWidth?: number
  readonly quantity?: QuantityId
  readonly pickable?: boolean
}

export interface Point3D {
  readonly id: string
  readonly at: Vec3
  readonly label: string
  readonly color?: string
  readonly labelBold?: boolean
  readonly quantity?: QuantityId
  readonly pickable?: boolean
}

export interface LineHandle3D {
  readonly id: string
  readonly origin: Vec3
  /** Direzione della retta (non serve unitaria: t è in unità di |direction|). */
  readonly direction: Vec3
  readonly t: number
  readonly tMin: number
  readonly tMax: number
  readonly color: string
  readonly ariaLabel: string
  /** Passo della tastiera (default (tMax − tMin)/40). */
  readonly step?: number
  readonly quantity?: QuantityId
}

export interface CrystalScene3D {
  readonly spheres?: readonly Sphere3D[]
  readonly segments?: readonly Segment3D[]
  readonly vectors?: readonly Vector3D[]
  readonly polygons?: readonly Polygon3D[]
  readonly polyhedra?: readonly Polyhedron3D[]
  readonly points?: readonly Point3D[]
  readonly handles?: readonly LineHandle3D[]
}

export interface CrystalViewer3DLabels {
  readonly ariaLabel: string
  readonly resetView: string
  readonly webglUnavailable: string
  readonly loading: string
  /** Testo dell'interruttore di auto-rotazione (se manca, nessun pulsante). */
  readonly autoRotate?: string
  /** Suggerimento in basso a sinistra (es. «trascina per ruotare»). */
  readonly hint?: string
}

export interface CrystalViewer3DProps {
  readonly scene: CrystalScene3D
  readonly labels: CrystalViewer3DLabels
  readonly highlight?: QuantityId | null
  readonly onHover?: (id: string | null) => void
  readonly onPick?: (id: string | null) => void
  readonly onHandleDrag?: (id: string, t: number) => void
  /** Auto-rotazione lenta (spenta con prefers-reduced-motion). */
  readonly autoRotate?: boolean
  readonly onAutoRotateChange?: (on: boolean) => void
  readonly transition?: Transition
  /** Inquadratura fissa; se manca si calcola dalla scena all'apertura e con «Vista iniziale». */
  readonly frame?: { readonly center: Vec3; readonly radius: number }
  /** Vista iniziale: azimut e polare in radianti (default 0,42 e 1,12). */
  readonly initialView?: { readonly azimuth: number; readonly polar: number }
  readonly minHeight?: number
  readonly className?: string
}

type Three = typeof ThreeNS
interface Addons {
  LineSegments2: typeof LineSegments2T
  LineSegmentsGeometry: typeof LineSegmentsGeometryT
  LineMaterial: typeof LineMaterialT
}

type Kind = 'sphere' | 'segment' | 'vector' | 'polygon' | 'polyhedron' | 'point'

interface Item {
  key: string
  id: string
  kind: Kind
  sig: string
  spec: unknown
  root: ThreeNS.Object3D
  cur: Float64Array
  from: Float64Array
  to: Float64Array
  removing: boolean
  // parti
  meshes: ThreeNS.Mesh[]
  lines: LineSegments2T[]
  sprite?: { sprite: ThreeNS.Sprite; w: number; h: number }
  edgeRefs?: number[] // polyhedron: coppie di indici (in vertici appiattiti)
  faceOffsets?: number[]
  quantity?: QuantityId
  baseWidth: number
}

const DEFAULT_VIEW = { azimuth: 0.42, polar: 1.12 }

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch {
    return false
  }
}

function sphereColor(s: Sphere3D): { fill: string; stroke: string } {
  if (s.species) return { fill: SPECIES[s.species].fill, stroke: SPECIES[s.species].stroke }
  return { fill: s.color ?? SPECIES.same.fill, stroke: s.color ?? SPECIES.same.stroke }
}

/** Numeri interpolabili di un oggetto (l'ultimo è sempre l'opacità). */
function numbersOf(kind: Kind, spec: unknown): number[] {
  switch (kind) {
    case 'sphere': {
      const s = spec as Sphere3D
      return [...s.center, s.radius, s.opacity ?? 1]
    }
    case 'segment': {
      const s = spec as Segment3D
      return [...s.from, ...s.to, s.opacity ?? 1]
    }
    case 'vector': {
      const s = spec as Vector3D
      return [...(s.from ?? [0, 0, 0]), ...s.to, s.opacity ?? 1]
    }
    case 'polygon': {
      const s = spec as Polygon3D
      return [...s.vertices.flat(), s.opacity ?? 0.3]
    }
    case 'polyhedron': {
      const s = spec as Polyhedron3D
      return [...s.faces.flat(2), s.opacity ?? 0.16]
    }
    case 'point': {
      const s = spec as Point3D
      return [...s.at, 1]
    }
  }
}

/** Firma strutturale: se cambia, l'oggetto si ricostruisce (con dissolvenza). */
function signatureOf(kind: Kind, spec: unknown): string {
  switch (kind) {
    case 'sphere': {
      const s = spec as Sphere3D
      return `${s.species ?? ''}|${s.color ?? ''}|${s.highlighted ? 1 : 0}`
    }
    case 'segment': {
      const s = spec as Segment3D
      return `${s.color ?? ''}|${s.width ?? ''}|${s.dashed ? 1 : 0}`
    }
    case 'vector': {
      const s = spec as Vector3D
      return `${s.color}|${s.label ?? ''}|${s.labelBold === false ? 0 : 1}|${s.width ?? ''}`
    }
    case 'polygon': {
      const s = spec as Polygon3D
      return `${s.vertices.length}|${s.color}|${s.edgeColor ?? ''}|${s.edgeWidth ?? ''}|${s.dashedEdges ? 1 : 0}`
    }
    case 'polyhedron': {
      const s = spec as Polyhedron3D
      return `${s.faces.map((f) => f.length).join(',')}|${s.color}|${(s.faceColors ?? []).join(',')}|${s.edgeColor ?? ''}|${s.edgeWidth ?? ''}`
    }
    case 'point': {
      const s = spec as Point3D
      return `${s.label}|${s.color ?? ''}|${s.labelBold ? 1 : 0}`
    }
  }
}

function sceneBounds(scene: CrystalScene3D): { center: Vec3; radius: number } | null {
  // [x, y, z, raggio]: le sfere contano con il loro raggio, gli altri vertici con raggio 0
  const pts: (readonly [number, number, number, number])[] = []
  const add = (v: Vec3, r = 0): void => {
    pts.push([v[0], v[1], v[2], r])
  }
  for (const s of scene.spheres ?? []) add(s.center, s.radius)
  for (const s of scene.segments ?? []) {
    add(s.from)
    add(s.to)
  }
  for (const v of scene.vectors ?? []) {
    add(v.from ?? [0, 0, 0])
    add(v.to)
  }
  for (const p of scene.polygons ?? []) for (const q of p.vertices) add(q)
  for (const p of scene.polyhedra ?? []) for (const f of p.faces) for (const q of f) add(q)
  for (const p of scene.points ?? []) add(p.at)
  if (pts.length === 0) return null
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const p of pts) {
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], p[i] - p[3])
      max[i] = Math.max(max[i], p[i] + p[3])
    }
  }
  const center: Vec3 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]
  let radius = 0
  for (const p of pts) radius = Math.max(radius, Math.hypot(p[0] - center[0], p[1] - center[1], p[2] - center[2]) + p[3])
  return { center, radius: Math.max(radius, 1e-3) }
}

interface CameraState {
  azimuth: number
  polar: number
  zoom: number
  cx: number
  cy: number
  cz: number
  radius: number
}

export function CrystalViewer3D(props: CrystalViewer3DProps): JSX.Element {
  const reduced = useReducedMotion()
  const hostRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  const propsRef = useRef(props)
  propsRef.current = props
  const reducedRef = useRef(reduced)
  reducedRef.current = reduced

  const threeRef = useRef<{ THREE: Three; addons: Addons } | null>(null)
  const rendererRef = useRef<ThreeNS.WebGLRenderer | null>(null)
  const sceneRef = useRef<ThreeNS.Scene | null>(null)
  const cameraRef = useRef<ThreeNS.OrthographicCamera | null>(null)
  const sharedRef = useRef<{ sphere: ThreeNS.SphereGeometry; cone: ThreeNS.ConeGeometry; dot: ThreeNS.SphereGeometry } | null>(null)
  const itemsRef = useRef(new Map<string, Item>())
  const handleObjsRef = useRef(new Map<string, { dot: ThreeNS.Mesh; ring: ThreeNS.Mesh; guide: LineSegments2T }>())
  const handleElsRef = useRef(new Map<string, HTMLDivElement>())
  const tweenRef = useRef<{ start: number; duration: number; easing: (u: number) => number } | null>(null)
  const sizeRef = useRef({ w: 1, h: 1 })
  const camRef = useRef<CameraState>({ ...DEFAULT_VIEW, zoom: 1, cx: 0, cy: 0, cz: 0, radius: 1 })
  const camTargetRef = useRef<CameraState | null>(null)
  const framedRef = useRef(false)
  const rafRef = useRef(0)
  const lastFrameRef = useRef(0)
  const dimRef = useRef({ value: 0, target: 0 })
  const hoverIdRef = useRef<string | null>(null)
  const dragRef = useRef<{ mode: 'orbit' | 'handle'; id?: string; x: number; y: number; moved: number } | null>(null)
  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<number | null>(null)
  const seqRef = useRef(0)

  // ───────── ciclo di disegno su richiesta ─────────
  const requestFrame = useCallback(() => {
    if (rafRef.current) return
    rafRef.current = requestAnimationFrame((now) => {
      rafRef.current = 0
      const dt = lastFrameRef.current ? Math.min(0.1, (now - lastFrameRef.current) / 1000) : 1 / 60
      lastFrameRef.current = now
      const again = frame(now, dt)
      if (again) requestFrame()
      else lastFrameRef.current = 0
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ───────── inizializzazione ─────────
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    if (!isWebGLAvailable()) {
      setStatus('unavailable')
      return
    }
    let cancelled = false
    let ro: ResizeObserver | null = null
    Promise.all([
      import('three'),
      import('three/examples/jsm/lines/LineSegments2.js'),
      import('three/examples/jsm/lines/LineSegmentsGeometry.js'),
      import('three/examples/jsm/lines/LineMaterial.js')
    ])
      .then(([THREE, ls2, lsg, lm]) => {
        if (cancelled) return
        let renderer: ThreeNS.WebGLRenderer
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' })
        } catch {
          setStatus('unavailable')
          return
        }
        threeRef.current = {
          THREE,
          addons: { LineSegments2: ls2.LineSegments2, LineSegmentsGeometry: lsg.LineSegmentsGeometry, LineMaterial: lm.LineMaterial }
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setClearColor(TOKENS.bg, 1)
        const w = Math.max(10, host.clientWidth)
        const h = Math.max(10, host.clientHeight)
        sizeRef.current = { w, h }
        renderer.setSize(w, h, false)
        host.prepend(renderer.domElement)
        const scene = new THREE.Scene()
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 1000)
        camera.up.set(0, 0, 1)
        rendererRef.current = renderer
        sceneRef.current = scene
        cameraRef.current = camera
        sharedRef.current = {
          sphere: new THREE.SphereGeometry(1, 36, 24),
          cone: new THREE.ConeGeometry(1, 1, 20),
          dot: new THREE.SphereGeometry(1, 16, 12)
        }
        ro = new ResizeObserver(() => {
          const r = rendererRef.current
          const hh = hostRef.current
          if (!r || !hh) return
          const nw = Math.max(10, hh.clientWidth)
          const nh = Math.max(10, hh.clientHeight)
          sizeRef.current = { w: nw, h: nh }
          r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
          r.setSize(nw, nh, false)
          requestFrame()
        })
        ro.observe(host)
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('unavailable')
      })
    return () => {
      cancelled = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
      ro?.disconnect()
      for (const it of itemsRef.current.values()) disposeItem(it)
      itemsRef.current.clear()
      for (const h of handleObjsRef.current.values()) {
        ;(h.dot.material as ThreeNS.Material).dispose()
        ;(h.ring.material as ThreeNS.Material).dispose()
        h.guide.geometry.dispose()
        ;(h.guide.material as ThreeNS.Material).dispose()
      }
      handleObjsRef.current.clear()
      const sh = sharedRef.current
      if (sh) {
        sh.sphere.dispose()
        sh.cone.dispose()
        sh.dot.dispose()
      }
      sharedRef.current = null
      const r = rendererRef.current
      if (r) {
        r.dispose()
        r.forceContextLoss()
        r.domElement.remove()
      }
      rendererRef.current = null
      sceneRef.current = null
      cameraRef.current = null
      threeRef.current = null
      framedRef.current = false
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ───────── sincronizzazione della scena ─────────
  useEffect(() => {
    if (status !== 'ready') return
    syncScene()
    requestFrame()
  }, [status, props.scene]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status !== 'ready') return
    syncHandles()
    requestFrame()
  }, [status, props.scene.handles]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status !== 'ready') return
    requestFrame()
  }, [status, props.highlight, props.autoRotate, reduced, requestFrame])

  useEffect(() => {
    if (status !== 'ready' || !props.frame) return
    const c = camRef.current
    camTargetRef.current = { ...c, cx: props.frame.center[0], cy: props.frame.center[1], cz: props.frame.center[2], radius: props.frame.radius }
    if (!framedRef.current) {
      camRef.current = { ...camTargetRef.current }
      camTargetRef.current = null
      framedRef.current = true
    }
    requestFrame()
  }, [status, props.frame?.center[0], props.frame?.center[1], props.frame?.center[2], props.frame?.radius]) // eslint-disable-line react-hooks/exhaustive-deps

  function syncScene(): void {
    const three = threeRef.current
    const scene = sceneRef.current
    if (!three || !scene) return
    const sc = propsRef.current.scene
    const entries: { kind: Kind; spec: { id: string; quantity?: QuantityId } }[] = []
    for (const s of sc.polyhedra ?? []) entries.push({ kind: 'polyhedron', spec: s })
    for (const s of sc.polygons ?? []) entries.push({ kind: 'polygon', spec: s })
    for (const s of sc.segments ?? []) entries.push({ kind: 'segment', spec: s })
    for (const s of sc.spheres ?? []) entries.push({ kind: 'sphere', spec: s })
    for (const s of sc.vectors ?? []) entries.push({ kind: 'vector', spec: s })
    for (const s of sc.points ?? []) entries.push({ kind: 'point', spec: s })

    if (!framedRef.current && !propsRef.current.frame) {
      const b = sceneBounds(sc)
      if (b) {
        const c = camRef.current
        const iv = propsRef.current.initialView ?? DEFAULT_VIEW
        camRef.current = { ...c, azimuth: iv.azimuth, polar: iv.polar, cx: b.center[0], cy: b.center[1], cz: b.center[2], radius: b.radius }
        framedRef.current = true
      }
    }

    const items = itemsRef.current
    const seen = new Set<string>()
    for (const { kind, spec } of entries) {
      const key = kind + ':' + spec.id
      seen.add(key)
      const sig = signatureOf(kind, spec)
      const nums = numbersOf(kind, spec)
      const existing = items.get(key)
      if (existing && existing.sig === sig && existing.cur.length === nums.length && !existing.removing) {
        existing.from = Float64Array.from(existing.cur)
        existing.to = Float64Array.from(nums)
        existing.spec = spec
        existing.quantity = spec.quantity
        continue
      }
      if (existing) {
        // ricostruzione: il vecchio sparisce in dissolvenza con una chiave propria
        const oldKey = key + '#' + ++seqRef.current
        items.delete(key)
        existing.key = oldKey
        startRemoval(existing)
        items.set(oldKey, existing)
        seen.add(oldKey)
      }
      const item = buildItem(three.THREE, three.addons, kind, spec, key, sig, nums)
      // compare in dissolvenza nella posizione d'arrivo
      item.from = Float64Array.from(nums)
      item.from[item.from.length - 1] = 0
      item.cur = Float64Array.from(item.from)
      item.to = Float64Array.from(nums)
      items.set(key, item)
      scene.add(item.root)
      seen.add(key)
    }
    for (const [key, it] of items) {
      if (seen.has(key)) continue
      if (!it.removing) startRemoval(it)
      else it.from = Float64Array.from(it.cur) // la dissolvenza riparte da dove era arrivata
    }
    const tr = propsRef.current.transition ?? GLIDE
    tweenRef.current = { start: performance.now(), duration: reducedRef.current ? 0 : tr.duration, easing: tr.easing }
  }

  function startRemoval(it: Item): void {
    it.removing = true
    it.from = Float64Array.from(it.cur)
    it.to = Float64Array.from(it.cur)
    it.to[it.to.length - 1] = 0
  }

  function syncHandles(): void {
    const three = threeRef.current
    const scene = sceneRef.current
    if (!three || !scene) return
    const { THREE, addons } = three
    const handles = propsRef.current.scene.handles ?? []
    const objs = handleObjsRef.current
    const ids = new Set(handles.map((h) => h.id))
    for (const [id, o] of objs) {
      if (ids.has(id)) continue
      scene.remove(o.dot, o.ring, o.guide)
      ;(o.dot.material as ThreeNS.Material).dispose()
      ;(o.ring.material as ThreeNS.Material).dispose()
      o.guide.geometry.dispose()
      ;(o.guide.material as ThreeNS.Material).dispose()
      objs.delete(id)
    }
    for (const h of handles) {
      let o = objs.get(h.id)
      if (!o) {
        const shared = sharedRef.current!
        const dot = new THREE.Mesh(shared.dot, new THREE.MeshBasicMaterial({ color: h.color, depthTest: false, transparent: true }))
        const ring = new THREE.Mesh(shared.dot, new THREE.MeshBasicMaterial({ color: TOKENS.bg, depthTest: false, transparent: true }))
        dot.renderOrder = 21
        ring.renderOrder = 20
        dot.userData.handleId = h.id
        const guide = new addons.LineSegments2(
          new addons.LineSegmentsGeometry(),
          new addons.LineMaterial({ color: h.color, linewidth: 1.25, dashed: true, dashSize: 0.1, gapSize: 0.08, transparent: true, opacity: 0.55 })
        )
        guide.renderOrder = 10
        scene.add(guide, ring, dot)
        o = { dot, ring, guide }
        objs.set(h.id, o)
      }
      ;(o.dot.material as ThreeNS.MeshBasicMaterial).color.set(h.color)
      ;(o.guide.material as LineMaterialT).color.set(h.color)
      const a = add3(h.origin, scale3(h.direction, h.tMin))
      const b = add3(h.origin, scale3(h.direction, h.tMax))
      o.guide.geometry.setPositions([...a, ...b])
      o.guide.computeLineDistances()
    }
  }

  // ───────── costruzione degli oggetti ─────────
  function lineMat(addons: Addons, color: string, width: number, dashed: boolean): LineMaterialT {
    const s = sizeRef.current
    const m = new addons.LineMaterial({ color, linewidth: width, dashed, dashSize: 1, gapSize: 1, transparent: true })
    m.resolution.set(s.w, s.h)
    return m
  }

  function buildItem(THREE: Three, addons: Addons, kind: Kind, spec: unknown, key: string, sig: string, nums: number[]): Item {
    const shared = sharedRef.current!
    const root = new THREE.Group()
    const item: Item = {
      key,
      id: (spec as { id: string }).id,
      kind,
      sig,
      spec,
      root,
      cur: Float64Array.from(nums),
      from: Float64Array.from(nums),
      to: Float64Array.from(nums),
      removing: false,
      meshes: [],
      lines: [],
      quantity: (spec as { quantity?: QuantityId }).quantity,
      baseWidth: 1.5
    }
    const pick = (m: ThreeNS.Object3D, pickable: boolean | undefined): void => {
      if (pickable !== false) m.userData.itemId = item.id
    }
    if (kind === 'sphere') {
      const s = spec as Sphere3D
      const col = sphereColor(s)
      const fill = new THREE.Mesh(shared.sphere, new THREE.MeshBasicMaterial({ color: col.fill, transparent: true }))
      // contorno netto: sfera un po' più grande, vista dall'interno
      const outline = new THREE.Mesh(
        shared.sphere,
        new THREE.MeshBasicMaterial({ color: s.highlighted ? TOKENS.text : TOKENS.bg, side: THREE.BackSide, transparent: true })
      )
      pick(fill, s.pickable)
      fill.renderOrder = 2
      outline.renderOrder = 1
      root.add(outline, fill)
      item.meshes.push(fill, outline)
    } else if (kind === 'segment') {
      const s = spec as Segment3D
      const line = new addons.LineSegments2(new addons.LineSegmentsGeometry(), lineMat(addons, s.color ?? TOKENS.muted, s.width ?? 1.5, !!s.dashed))
      line.renderOrder = 3
      root.add(line)
      item.lines.push(line)
      item.baseWidth = s.width ?? 1.5
    } else if (kind === 'vector') {
      const s = spec as Vector3D
      const line = new addons.LineSegments2(new addons.LineSegmentsGeometry(), lineMat(addons, s.color, s.width ?? 2.25, false))
      const cone = new THREE.Mesh(shared.cone, new THREE.MeshBasicMaterial({ color: s.color, transparent: true }))
      line.renderOrder = 5
      cone.renderOrder = 5
      pick(cone, true)
      root.add(line, cone)
      item.lines.push(line)
      item.meshes.push(cone)
      item.baseWidth = s.width ?? 2.25
      if (s.label) item.sprite = makeLabelSprite(THREE, s.label, s.color, s.labelBold !== false)
      if (item.sprite) root.add(item.sprite.sprite)
    } else if (kind === 'polygon') {
      const s = spec as Polygon3D
      const n = s.vertices.length
      const geom = new THREE.BufferGeometry()
      geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
      const idx: number[] = []
      for (let i = 1; i < n - 1; i++) idx.push(0, i, i + 1)
      geom.setIndex(idx)
      const mesh = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ color: s.color, transparent: true, side: THREE.DoubleSide, depthWrite: false }))
      mesh.renderOrder = 9
      pick(mesh, s.pickable)
      const edges = new addons.LineSegments2(new addons.LineSegmentsGeometry(), lineMat(addons, s.edgeColor ?? s.color, s.edgeWidth ?? 1.5, !!s.dashedEdges))
      edges.renderOrder = 4
      root.add(mesh, edges)
      item.meshes.push(mesh)
      item.lines.push(edges)
      item.baseWidth = s.edgeWidth ?? 1.5
    } else if (kind === 'polyhedron') {
      const s = spec as Polyhedron3D
      const offsets: number[] = []
      let off = 0
      s.faces.forEach((f, fi) => {
        offsets.push(off)
        const geom = new THREE.BufferGeometry()
        geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(f.length * 3), 3))
        const idx: number[] = []
        for (let i = 1; i < f.length - 1; i++) idx.push(0, i, i + 1)
        geom.setIndex(idx)
        const mesh = new THREE.Mesh(
          geom,
          new THREE.MeshBasicMaterial({ color: s.faceColors?.[fi] ?? s.color, transparent: true, side: THREE.DoubleSide, depthWrite: false })
        )
        mesh.renderOrder = 8
        pick(mesh, s.pickable)
        root.add(mesh)
        item.meshes.push(mesh)
        off += f.length * 3
      })
      // spigoli unici, riferiti agli indici dei vertici appiattiti (così seguono l'interpolazione)
      const seen = new Map<string, true>()
      const refs: number[] = []
      const keyOf = (v: Vec3): string => v.map((c) => Math.round(c * 1e4)).join(',')
      s.faces.forEach((f, fi) => {
        for (let i = 0; i < f.length; i++) {
          const j = (i + 1) % f.length
          const ka = keyOf(f[i])
          const kb = keyOf(f[j])
          const k = ka < kb ? ka + '|' + kb : kb + '|' + ka
          if (seen.has(k)) continue
          seen.set(k, true)
          refs.push(offsets[fi] + i * 3, offsets[fi] + j * 3)
        }
      })
      item.edgeRefs = refs
      item.faceOffsets = offsets
      const edges = new addons.LineSegments2(new addons.LineSegmentsGeometry(), lineMat(addons, s.edgeColor ?? s.color, s.edgeWidth ?? 1.5, false))
      edges.renderOrder = 4
      root.add(edges)
      item.lines.push(edges)
      item.baseWidth = s.edgeWidth ?? 1.5
    } else if (kind === 'point') {
      const s = spec as Point3D
      const color = s.color ?? TOKENS.textSoft
      const dot = new THREE.Mesh(shared.dot, new THREE.MeshBasicMaterial({ color, transparent: true }))
      dot.renderOrder = 6
      pick(dot, s.pickable)
      root.add(dot)
      item.meshes.push(dot)
      item.sprite = makeLabelSprite(THREE, s.label, color, !!s.labelBold)
      root.add(item.sprite.sprite)
    }
    return item
  }

  // ───────── un fotogramma ─────────
  function frame(now: number, dt: number): boolean {
    const renderer = rendererRef.current
    const scene = sceneRef.current
    const camera = cameraRef.current
    const three = threeRef.current
    if (!renderer || !scene || !camera || !three) return false
    const p = propsRef.current
    const red = reducedRef.current
    let again = false

    // interpolazione degli oggetti
    const tw = tweenRef.current
    let e = 1
    if (tw) {
      const u = tw.duration > 0 ? Math.min(1, (now - tw.start) / tw.duration) : 1
      e = tw.easing(u)
      if (u >= 1) tweenRef.current = null
      else again = true
    }
    for (const [key, it] of itemsRef.current) {
      for (let i = 0; i < it.cur.length; i++) it.cur[i] = it.from[i] + (it.to[i] - it.from[i]) * e
      if (!tweenRef.current) it.cur.set(it.to)
      if (it.removing && !tweenRef.current) {
        scene.remove(it.root)
        disposeItem(it)
        itemsRef.current.delete(key)
      }
    }

    // camera
    const cam = camRef.current
    const tgt = camTargetRef.current
    if (tgt) {
      if (red) {
        camRef.current = { ...tgt }
        camTargetRef.current = null
      } else {
        const k = 1 - Math.exp(-dt / 0.12)
        let done = true
        for (const f of ['azimuth', 'polar', 'zoom', 'cx', 'cy', 'cz', 'radius'] as const) {
          cam[f] += (tgt[f] - cam[f]) * k
          if (Math.abs(tgt[f] - cam[f]) > 1e-4 * Math.max(1, Math.abs(tgt[f]))) done = false
        }
        if (done) {
          camRef.current = { ...tgt }
          camTargetRef.current = null
        } else again = true
      }
    }
    if (p.autoRotate && !red && !dragRef.current) {
      camRef.current.azimuth += dt * 0.25
      again = true
    }
    const c = camRef.current
    const { w, h } = sizeRef.current
    const halfH = (c.radius * 1.12) / c.zoom
    const halfW = halfH * (w / h)
    camera.left = -halfW
    camera.right = halfW
    camera.top = halfH
    camera.bottom = -halfH
    const dist = c.radius * 8
    camera.near = 0.01
    camera.far = dist * 2 + c.radius * 4
    const sp = Math.sin(c.polar)
    camera.position.set(c.cx + dist * sp * Math.cos(c.azimuth), c.cy + dist * sp * Math.sin(c.azimuth), c.cz + dist * Math.cos(c.polar))
    camera.lookAt(c.cx, c.cy, c.cz)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const wpp = (2 * halfH) / h // unità del mondo per pixel
    const camRight = new three.THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
    const camUp = new three.THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1)

    // evidenziazione
    const hl = p.highlight ?? null
    let anyMatch = false
    if (hl) for (const it of itemsRef.current.values()) if (it.quantity === hl && !it.removing) anyMatch = true
    const dim = dimRef.current
    dim.target = anyMatch ? 1 : 0
    if (red) dim.value = dim.target
    else {
      dim.value += (dim.target - dim.value) * (1 - Math.exp(-dt / 0.1))
      if (Math.abs(dim.target - dim.value) < 1e-3) dim.value = dim.target
      else again = true
    }
    const alphaFor = (q: QuantityId | undefined): number => (q === undefined ? 1 - 0.4 * dim.value : q === hl ? 1 : 1 - 0.7 * dim.value)
    const boost = (q: QuantityId | undefined): number => (q !== undefined && q === hl ? 1.25 * dim.value : 0)

    for (const it of itemsRef.current.values()) applyItem(three.THREE, it, wpp, camUp, camRight, alphaFor(it.quantity), boost(it.quantity))
    applyHandles(wpp)

    // risoluzione delle linee
    for (const it of itemsRef.current.values()) for (const l of it.lines) (l.material as LineMaterialT).resolution.set(w, h)
    for (const o of handleObjsRef.current.values()) {
      const m = o.guide.material as LineMaterialT
      m.resolution.set(w, h)
      m.dashSize = 6 * wpp
      m.gapSize = 5 * wpp
    }

    renderer.render(scene, camera)
    positionHandleOverlays(camera)
    return again
  }

  function applyItem(THREE: Three, it: Item, wpp: number, camUp: ThreeNS.Vector3, camRight: ThreeNS.Vector3, alpha: number, boost: number): void {
    const v = it.cur
    const op = Math.max(0, v[v.length - 1]) * alpha
    const hovered = hoverIdRef.current === it.id
    const setLine = (l: LineSegments2T, pos: number[], width: number, opacity: number): void => {
      l.geometry.setPositions(pos)
      const m = l.material as LineMaterialT
      m.linewidth = width
      m.opacity = opacity
      if (m.dashed) {
        m.dashSize = 5 * wpp
        m.gapSize = 4 * wpp
        l.computeLineDistances()
      }
    }
    switch (it.kind) {
      case 'sphere': {
        const [fill, outline] = it.meshes
        const r = Math.max(1e-6, v[3])
        fill.position.set(v[0], v[1], v[2])
        fill.scale.setScalar(r * (hovered ? 1.04 : 1))
        outline.position.set(v[0], v[1], v[2])
        outline.scale.setScalar(r * (hovered ? 1.04 : 1) + 1.6 * wpp)
        ;(fill.material as ThreeNS.MeshBasicMaterial).opacity = op
        ;(outline.material as ThreeNS.MeshBasicMaterial).opacity = op
        ;(outline.material as ThreeNS.MeshBasicMaterial).color.set(hovered || (it.spec as Sphere3D).highlighted ? TOKENS.text : TOKENS.bg)
        fill.visible = outline.visible = op > 0.003
        // sfere semitrasparenti: niente scrittura di profondità, così non nascondono ciò che sta dietro
        ;(fill.material as ThreeNS.MeshBasicMaterial).depthWrite = op > 0.95
        ;(outline.material as ThreeNS.MeshBasicMaterial).depthWrite = op > 0.95
        break
      }
      case 'segment': {
        setLine(it.lines[0], [v[0], v[1], v[2], v[3], v[4], v[5]], it.baseWidth + boost, op)
        it.lines[0].visible = op > 0.003
        break
      }
      case 'vector': {
        const from = new THREE.Vector3(v[0], v[1], v[2])
        const to = new THREE.Vector3(v[3], v[4], v[5])
        const dir = to.clone().sub(from)
        const len = dir.length()
        const visible = op > 0.003 && len > 1e-9
        it.root.visible = visible
        if (!visible) break
        dir.normalize()
        const head = Math.min(len * 0.45, 13 * wpp)
        const radius = head * 0.36
        const base = to.clone().addScaledVector(dir, -head)
        setLine(it.lines[0], [from.x, from.y, from.z, base.x, base.y, base.z], it.baseWidth + boost, op)
        const cone = it.meshes[0]
        cone.position.copy(to.clone().addScaledVector(dir, -head / 2))
        cone.scale.set(radius, head, radius)
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
        ;(cone.material as ThreeNS.MeshBasicMaterial).opacity = op
        if (it.sprite) {
          const s = it.sprite
          s.sprite.position.copy(to).addScaledVector(dir, 20 * wpp).addScaledVector(camUp, 6 * wpp)
          s.sprite.scale.set(s.w * wpp, s.h * wpp, 1)
          ;(s.sprite.material as ThreeNS.SpriteMaterial).opacity = op
        }
        break
      }
      case 'polygon': {
        const mesh = it.meshes[0]
        const n = (v.length - 1) / 3
        const attr = mesh.geometry.getAttribute('position') as ThreeNS.BufferAttribute
        for (let i = 0; i < n * 3; i++) attr.array[i] = v[i]
        attr.needsUpdate = true
        mesh.geometry.computeBoundingSphere()
        ;(mesh.material as ThreeNS.MeshBasicMaterial).opacity = op * (hovered ? 1.35 : 1)
        const pos: number[] = []
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          pos.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2], v[j * 3], v[j * 3 + 1], v[j * 3 + 2])
        }
        const edgeOp = Math.min(1, (op / Math.max(0.05, (it.spec as Polygon3D).opacity ?? 0.3)) * alpha)
        setLine(it.lines[0], pos, it.baseWidth + boost, Math.min(1, edgeOp))
        it.root.visible = op > 0.002
        break
      }
      case 'polyhedron': {
        const offs = it.faceOffsets ?? []
        it.meshes.forEach((mesh, fi) => {
          const attr = mesh.geometry.getAttribute('position') as ThreeNS.BufferAttribute
          const start = offs[fi]
          for (let i = 0; i < attr.array.length; i++) attr.array[i] = v[start + i]
          attr.needsUpdate = true
          mesh.geometry.computeBoundingSphere()
          ;(mesh.material as ThreeNS.MeshBasicMaterial).opacity = op * (hovered ? 1.4 : 1)
        })
        const refs = it.edgeRefs ?? []
        const pos: number[] = []
        for (const r of refs) pos.push(v[r], v[r + 1], v[r + 2])
        const base = (it.spec as Polyhedron3D).opacity ?? 0.16
        const edgeOp = Math.min(1, (op / Math.max(0.02, base)) * 0.95)
        setLine(it.lines[0], pos, it.baseWidth + boost, edgeOp)
        it.root.visible = op > 0.002
        break
      }
      case 'point': {
        const dot = it.meshes[0]
        dot.position.set(v[0], v[1], v[2])
        dot.scale.setScalar(3.5 * wpp)
        ;(dot.material as ThreeNS.MeshBasicMaterial).opacity = op
        if (it.sprite) {
          const s = it.sprite
          s.sprite.position.set(v[0], v[1], v[2]).addScaledVector(camUp, 11 * wpp).addScaledVector(camRight, 9 * wpp)
          s.sprite.scale.set(s.w * wpp, s.h * wpp, 1)
          ;(s.sprite.material as ThreeNS.SpriteMaterial).opacity = op
        }
        it.root.visible = op > 0.003
        break
      }
    }
  }

  function applyHandles(wpp: number): void {
    const handles = propsRef.current.scene.handles ?? []
    for (const h of handles) {
      const o = handleObjsRef.current.get(h.id)
      if (!o) continue
      const p = add3(h.origin, scale3(h.direction, h.t))
      const active = dragRef.current?.id === h.id || hoverIdRef.current === 'handle:' + h.id
      o.dot.position.set(p[0], p[1], p[2])
      o.ring.position.set(p[0], p[1], p[2])
      o.dot.scale.setScalar((active ? 6 : 5) * wpp)
      o.ring.scale.setScalar((active ? 8.5 : 7.5) * wpp)
    }
  }

  function positionHandleOverlays(camera: ThreeNS.OrthographicCamera): void {
    const three = threeRef.current
    if (!three) return
    const { w, h } = sizeRef.current
    for (const hd of propsRef.current.scene.handles ?? []) {
      const el = handleElsRef.current.get(hd.id)
      if (!el) continue
      const p = add3(hd.origin, scale3(hd.direction, hd.t))
      const v = new three.THREE.Vector3(p[0], p[1], p[2]).project(camera)
      el.style.left = `${((v.x + 1) / 2) * w}px`
      el.style.top = `${((1 - v.y) / 2) * h}px`
    }
  }

  function project(p: Vec3): { x: number; y: number } | null {
    const three = threeRef.current
    const camera = cameraRef.current
    if (!three || !camera) return null
    const { w, h } = sizeRef.current
    const v = new three.THREE.Vector3(p[0], p[1], p[2]).project(camera)
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }
  }

  function handleAt(x: number, y: number): LineHandle3D | null {
    for (const hd of propsRef.current.scene.handles ?? []) {
      const s = project(add3(hd.origin, scale3(hd.direction, hd.t)))
      if (s && Math.hypot(s.x - x, s.y - y) <= 14) return hd
    }
    return null
  }

  function pickAt(x: number, y: number): string | null {
    const three = threeRef.current
    const camera = cameraRef.current
    const scene = sceneRef.current
    if (!three || !camera || !scene) return null
    const { w, h } = sizeRef.current
    const ray = new three.THREE.Raycaster()
    ray.setFromCamera(new three.THREE.Vector2((x / w) * 2 - 1, -(y / h) * 2 + 1), camera)
    const targets: ThreeNS.Object3D[] = []
    for (const it of itemsRef.current.values()) {
      if (it.removing || !it.root.visible) continue
      for (const m of it.meshes) if (m.userData.itemId !== undefined && m.visible) targets.push(m)
    }
    const hits = ray.intersectObjects(targets, false)
    return hits.length > 0 ? (hits[0].object.userData.itemId as string) : null
  }

  // ───────── puntatore ─────────
  useEffect(() => {
    const host = hostRef.current
    if (!host || status !== 'ready') return
    const local = (e: PointerEvent | WheelEvent): [number, number] => {
      const r = host.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const setHover = (id: string | null): void => {
      if (hoverIdRef.current === id) return
      hoverIdRef.current = id
      if (!id?.startsWith('handle:')) propsRef.current.onHover?.(id)
      host.style.cursor = id?.startsWith('handle:') ? 'pointer' : id ? 'pointer' : ''
      requestFrame()
    }
    const onDown = (e: PointerEvent): void => {
      const [x, y] = local(e)
      pointersRef.current.set(e.pointerId, { x, y })
      host.setPointerCapture(e.pointerId)
      if (pointersRef.current.size === 2) {
        const [a, b] = [...pointersRef.current.values()]
        pinchRef.current = Math.hypot(a.x - b.x, a.y - b.y)
        dragRef.current = null
        return
      }
      if (e.button !== 0) return
      camTargetRef.current = null
      const hd = handleAt(x, y)
      dragRef.current = hd ? { mode: 'handle', id: hd.id, x, y, moved: 0 } : { mode: 'orbit', x, y, moved: 0 }
      requestFrame()
    }
    const onMove = (e: PointerEvent): void => {
      const [x, y] = local(e)
      if (pointersRef.current.has(e.pointerId)) pointersRef.current.set(e.pointerId, { x, y })
      if (pointersRef.current.size === 2 && pinchRef.current) {
        const [a, b] = [...pointersRef.current.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        const c = camRef.current
        c.zoom = clamp(c.zoom * (d / pinchRef.current), 0.4, 6)
        pinchRef.current = d
        requestFrame()
        return
      }
      const drag = dragRef.current
      if (!drag) {
        const hd = handleAt(x, y)
        setHover(hd ? 'handle:' + hd.id : pickAt(x, y))
        return
      }
      const dx = x - drag.x
      const dy = y - drag.y
      drag.moved += Math.hypot(dx, dy)
      drag.x = x
      drag.y = y
      if (drag.mode === 'orbit') {
        const c = camRef.current
        c.azimuth -= dx * 0.008
        c.polar = clamp(c.polar - dy * 0.008, 0.06, Math.PI - 0.06)
        requestFrame()
      } else if (drag.id) {
        const hd = propsRef.current.scene.handles?.find((h) => h.id === drag.id)
        if (!hd) return
        const a = project(hd.origin)
        const b = project(add3(hd.origin, hd.direction))
        if (!a || !b) return
        const bx = b.x - a.x
        const by = b.y - a.y
        const l2 = bx * bx + by * by
        if (l2 < 4) return // retta quasi perpendicolare allo schermo
        const t = clamp(((x - a.x) * bx + (y - a.y) * by) / l2, hd.tMin, hd.tMax)
        propsRef.current.onHandleDrag?.(hd.id, t)
      }
    }
    const onUp = (e: PointerEvent): void => {
      pointersRef.current.delete(e.pointerId)
      if (host.hasPointerCapture(e.pointerId)) host.releasePointerCapture(e.pointerId)
      if (pointersRef.current.size < 2) pinchRef.current = null
      const drag = dragRef.current
      dragRef.current = null
      if (drag && drag.mode === 'orbit' && drag.moved < 4) {
        const [x, y] = local(e)
        propsRef.current.onPick?.(pickAt(x, y))
      }
      requestFrame()
    }
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault()
      camTargetRef.current = null
      const c = camRef.current
      c.zoom = clamp(c.zoom * Math.exp(-e.deltaY * 0.0015), 0.4, 6)
      requestFrame()
    }
    const onLeave = (): void => {
      if (!dragRef.current) setHover(null)
    }
    host.addEventListener('pointerdown', onDown)
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerup', onUp)
    host.addEventListener('pointercancel', onUp)
    host.addEventListener('pointerleave', onLeave)
    host.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      host.removeEventListener('pointerdown', onDown)
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerup', onUp)
      host.removeEventListener('pointercancel', onUp)
      host.removeEventListener('pointerleave', onLeave)
      host.removeEventListener('wheel', onWheel)
    }
  }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.target !== e.currentTarget) return
    const c = camRef.current
    let handled = true
    if (e.key === 'ArrowLeft') c.azimuth += 0.08
    else if (e.key === 'ArrowRight') c.azimuth -= 0.08
    else if (e.key === 'ArrowUp') c.polar = clamp(c.polar - 0.08, 0.06, Math.PI - 0.06)
    else if (e.key === 'ArrowDown') c.polar = clamp(c.polar + 0.08, 0.06, Math.PI - 0.06)
    else if (e.key === '+' || e.key === '=') c.zoom = clamp(c.zoom * 1.12, 0.4, 6)
    else if (e.key === '-' || e.key === '_') c.zoom = clamp(c.zoom / 1.12, 0.4, 6)
    else handled = false
    if (handled) {
      e.preventDefault()
      camTargetRef.current = null
      requestFrame()
    }
  }

  const onHandleKey = (hd: LineHandle3D, e: KeyboardEvent<HTMLDivElement>): void => {
    const step = (hd.step ?? (hd.tMax - hd.tMin) / 40) * (e.shiftKey ? 5 : 1)
    let t = hd.t
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') t += step
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') t -= step
    else if (e.key === 'Home') t = hd.tMin
    else if (e.key === 'End') t = hd.tMax
    else return
    e.preventDefault()
    e.stopPropagation()
    props.onHandleDrag?.(hd.id, clamp(t, hd.tMin, hd.tMax))
  }

  const resetView = (): void => {
    const p = propsRef.current
    const b = p.frame ?? sceneBounds(p.scene)
    const iv = p.initialView ?? DEFAULT_VIEW
    const c = camRef.current
    // azimut ricondotto al giro più vicino, così il ritorno non fa giri inutili
    const turns = Math.round((c.azimuth - iv.azimuth) / (2 * Math.PI))
    camTargetRef.current = {
      azimuth: iv.azimuth + turns * 2 * Math.PI,
      polar: iv.polar,
      zoom: 1,
      cx: b ? b.center[0] : c.cx,
      cy: b ? b.center[1] : c.cy,
      cz: b ? b.center[2] : c.cz,
      radius: b ? b.radius : c.radius
    }
    requestFrame()
  }

  return (
    <div className={'crystal3d' + (props.className ? ' ' + props.className : '')} style={{ '--crystal3d-min-h': `${props.minHeight ?? 280}px` } as CSSProperties}>
      <div ref={hostRef} className="crystal3d-host" tabIndex={0} role="img" aria-label={props.labels.ariaLabel} onKeyDown={onKeyDown}>
        {status === 'loading' && <div className="crystal3d-fallback">{props.labels.loading}</div>}
        {status === 'unavailable' && <div className="crystal3d-fallback">{props.labels.webglUnavailable}</div>}
        {status === 'ready' &&
          (props.scene.handles ?? []).map((hd) => (
            <div
              key={hd.id}
              ref={(el) => {
                if (el) handleElsRef.current.set(hd.id, el)
                else handleElsRef.current.delete(hd.id)
              }}
              className="crystal3d-handle"
              role="slider"
              tabIndex={0}
              aria-label={hd.ariaLabel}
              aria-valuemin={hd.tMin}
              aria-valuemax={hd.tMax}
              aria-valuenow={Number(hd.t.toFixed(3))}
              onKeyDown={(e) => onHandleKey(hd, e)}
            />
          ))}
        {status === 'ready' && props.labels.hint && <div className="crystal3d-hint">{props.labels.hint}</div>}
      </div>
      {status === 'ready' && (
        <div className="crystal3d-actions">
          {props.labels.autoRotate && props.onAutoRotateChange && (
            <button
              type="button"
              className="crystal3d-btn"
              aria-pressed={!!props.autoRotate && !reduced}
              disabled={reduced}
              onClick={() => props.onAutoRotateChange?.(!props.autoRotate)}
            >
              {props.labels.autoRotate}
            </button>
          )}
          <button type="button" className="crystal3d-btn" onClick={resetView}>
            {props.labels.resetView}
          </button>
        </div>
      )}
    </div>
  )
}

function clamp(x: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, x))
}

function add3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

function scale3(a: Vec3, s: number): Vec3 {
  return [a[0] * s, a[1] * s, a[2] * s]
}

function makeLabelSprite(THREE: Three, text: string, color: string, bold: boolean): { sprite: ThreeNS.Sprite; w: number; h: number } {
  const size = 19
  const ss = 3 // sovracampionamento
  const probe = document.createElement('canvas').getContext('2d')!
  const tw = measureLabel(probe, text, { size, bold })
  const w = Math.ceil(tw + 10)
  const h = Math.ceil(size * 1.7)
  const canvas = document.createElement('canvas')
  canvas.width = w * ss
  canvas.height = h * ss
  const ctx = canvas.getContext('2d')!
  ctx.scale(ss, ss)
  drawLabel(ctx, text, w / 2, h * 0.66, { size, color, bold, align: 'center', halo: TOKENS.bg })
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
  const sprite = new THREE.Sprite(mat)
  sprite.renderOrder = 30
  return { sprite, w, h }
}

function disposeItem(it: Item): void {
  // le geometrie condivise (sfera, cono, punto) si liberano solo allo smontaggio
  for (const m of it.meshes) {
    if (it.kind === 'polygon' || it.kind === 'polyhedron') m.geometry.dispose()
    ;(m.material as { dispose: () => void }).dispose()
  }
  for (const l of it.lines) {
    l.geometry.dispose()
    ;(l.material as { dispose: () => void }).dispose()
  }
  if (it.sprite) {
    const mat = it.sprite.sprite.material as ThreeNS.SpriteMaterial
    mat.map?.dispose()
    mat.dispose()
  }
}

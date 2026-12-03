/**
 * Miniature del capitolo «Cristallografia» nella schermata iniziale (incarico 18).
 * Una curva non è naturale per questo capitolo: ogni sezione ha uno schizzo disegnato
 * dal codice (callback `draw` di MethodPreviewData, letta da BandPreviewCanvas), sullo
 * stile di `drawCrystallography` di UpcomingSketchCanvas:
 * 1. reticolo 2D obliquo con a₁, a₂ e la cella primitiva;
 * 2. cella di Wigner–Seitz di un reticolo esagonale, con le bisettrici;
 * 3. cubo FCC (vertici e centri delle facce);
 * 4. NaCl: due specie alternate sul cubo (toni neutri);
 * 5. piano (111) ritagliato nel cubo, con le intercette.
 * Geometria scritta a mano (schizzi, non numeri): TODO 18A solo se si vorranno i punti
 * di physics/structures.ts, non necessario.
 */
import { DERIVED_TONES, QUANTITIES, SPECIES, TOKENS } from '../ui/theme'
import { withAlpha } from '../viz/canvas'
import { drawLabel } from '../viz/mathLabel'
import { drawArrow } from '../viz/plot'
import type { MethodPreviewData } from './curves'

type Size = { readonly w: number; readonly h: number }
type V3 = readonly [number, number, number]

const EMPTY = new Float64Array(0)

function sketch(id: string, title: string, subtitle: string, draw: (ctx: CanvasRenderingContext2D, size: Size) => void): MethodPreviewData {
  return { id, title, subtitle, bands: [], kNormalized: EMPTY, eMin: 0, eMax: 1, kLabels: [], draw }
}

/** Proiezione obliqua di un cubo unitario centrato nel riquadro (azimut 28°, elevazione 22°). */
function cubeProjector(size: Size): { p: (v: V3) => [number, number]; depth: (v: V3) => number; s: number } {
  const az = (28 * Math.PI) / 180
  const el = (22 * Math.PI) / 180
  const s = Math.min(size.w * 0.42, (size.h - 30) * 0.62)
  const cx = size.w / 2
  const cy = (size.h - 12) / 2 + 4
  const rot = (v: V3): [number, number, number] => {
    const x = v[0] - 0.5
    const y = v[1] - 0.5
    const z = v[2] - 0.5
    const xr = x * Math.cos(az) - y * Math.sin(az)
    const yr = x * Math.sin(az) + y * Math.cos(az)
    return [xr, yr, z]
  }
  return {
    s,
    p: (v) => {
      const [xr, yr, z] = rot(v)
      return [cx + s * xr, cy - s * (z * Math.cos(el) - yr * Math.sin(el))]
    },
    depth: (v) => {
      const [, yr, z] = rot(v)
      // più grande = più lontano (la camera guarda dall'alto, da −y ruotato)
      return yr * Math.cos(el) - z * Math.sin(el)
    }
  }
}

const CUBE_EDGES: readonly [V3, V3][] = (() => {
  const out: [V3, V3][] = []
  const c: V3[] = []
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) c.push([x, y, z])
  for (let i = 0; i < c.length; i++)
    for (let j = i + 1; j < c.length; j++) {
      const d = Math.abs(c[i][0] - c[j][0]) + Math.abs(c[i][1] - c[j][1]) + Math.abs(c[i][2] - c[j][2])
      if (d === 1) out.push([c[i], c[j]])
    }
  return out
})()

function drawCube(ctx: CanvasRenderingContext2D, pr: ReturnType<typeof cubeProjector>, color: string): void {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.25
  for (const [a, b] of CUBE_EDGES) {
    // spigoli dietro tratteggiati (quelli che toccano il vertice più lontano)
    const back = isFar(a) || isFar(b)
    ctx.setLineDash(back ? [3, 3] : [])
    const [x0, y0] = pr.p(a)
    const [x1, y1] = pr.p(b)
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()
  }
  ctx.restore()
  function isFar(v: V3): boolean {
    // vertice lontano dalla camera: depth massimo
    let maxD = -Infinity
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) maxD = Math.max(maxD, pr.depth([x, y, z]))
    return Math.abs(pr.depth(v) - maxD) < 1e-9
  }
}

function drawAtoms(ctx: CanvasRenderingContext2D, pr: ReturnType<typeof cubeProjector>, atoms: readonly { v: V3; fill: string; r: number }[]): void {
  const sorted = [...atoms].sort((a, b) => pr.depth(b.v) - pr.depth(a.v))
  for (const at of sorted) {
    const [x, y] = pr.p(at.v)
    ctx.beginPath()
    ctx.arc(x, y, at.r, 0, 2 * Math.PI)
    ctx.fillStyle = at.fill
    ctx.fill()
    ctx.strokeStyle = TOKENS.bg
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
}

// 1. Reticolo 2D obliquo
function drawOblique(ctx: CanvasRenderingContext2D, size: Size): void {
  const s = Math.min(size.w / 6.2, (size.h - 16) / 3.6)
  const a1: [number, number] = [s, 0]
  const a2: [number, number] = [0.4 * s, -0.9 * s]
  const ox = size.w / 2 - 0.9 * s
  const oy = (size.h - 10) / 2 + 0.45 * s
  const pt = (n1: number, n2: number): [number, number] => [ox + n1 * a1[0] + n2 * a2[0], oy + n1 * a1[1] + n2 * a2[1]]
  // cella primitiva
  const c = [pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)]
  ctx.beginPath()
  c.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
  ctx.closePath()
  ctx.fillStyle = withAlpha(QUANTITIES.a.color, 0.14)
  ctx.fill()
  ctx.strokeStyle = withAlpha(QUANTITIES.a.color, 0.7)
  ctx.lineWidth = 1.25
  ctx.stroke()
  for (let n1 = -5; n1 <= 5; n1++)
    for (let n2 = -3; n2 <= 3; n2++) {
      const [x, y] = pt(n1, n2)
      if (x < 8 || x > size.w - 8 || y < 8 || y > size.h - 14) continue
      ctx.beginPath()
      ctx.arc(x, y, 2.6, 0, 2 * Math.PI)
      ctx.fillStyle = SPECIES.same.fill
      ctx.fill()
    }
  const [x0, y0] = pt(0, 0)
  drawArrow(ctx, x0, y0, x0 + a1[0], y0 + a1[1], { color: QUANTITIES.a.color, width: 2, head: 8 })
  drawArrow(ctx, x0, y0, x0 + a2[0], y0 + a2[1], { color: QUANTITIES.a.color, width: 2, head: 8 })
  drawLabel(ctx, 'a_1', x0 + a1[0] * 0.55, y0 + 16, { size: 13, color: QUANTITIES.a.color, bold: true, align: 'center', halo: TOKENS.bg })
  drawLabel(ctx, 'a_2', x0 + a2[0] * 0.5 - 13, y0 + a2[1] * 0.55, { size: 13, color: QUANTITIES.a.color, bold: true, align: 'center', halo: TOKENS.bg })
}

// 2. Wigner–Seitz di un reticolo esagonale
function drawWignerSeitz(ctx: CanvasRenderingContext2D, size: Size): void {
  const s = Math.min(size.w / 6.4, (size.h - 16) / 3.6)
  const cx = size.w / 2
  const cy = (size.h - 10) / 2
  const pts: [number, number][] = []
  for (let n1 = -6; n1 <= 6; n1++)
    for (let n2 = -4; n2 <= 4; n2++) {
      const x = cx + s * (n1 + 0.5 * n2)
      const y = cy - s * ((Math.sqrt(3) / 2) * n2)
      if (x > 6 && x < size.w - 6 && y > 6 && y < size.h - 12) pts.push([x, y])
    }
  // bisettrici verso i 6 primi vicini (tratteggiate)
  ctx.save()
  ctx.strokeStyle = withAlpha(TOKENS.muted, 0.7)
  ctx.lineWidth = 1
  ctx.setLineDash([3, 3])
  for (let k = 0; k < 6; k++) {
    const ang = (k * Math.PI) / 3
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + s * Math.cos(ang), cy - s * Math.sin(ang))
    ctx.stroke()
  }
  ctx.restore()
  // esagono di WS: vertici a distanza s/√3, ruotati di 30°
  const r = s / Math.sqrt(3)
  ctx.beginPath()
  for (let k = 0; k < 6; k++) {
    const ang = Math.PI / 6 + (k * Math.PI) / 3
    const x = cx + r * Math.cos(ang)
    const y = cy - r * Math.sin(ang)
    if (k === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = withAlpha(QUANTITIES.a.color, 0.16)
  ctx.fill()
  ctx.strokeStyle = QUANTITIES.a.color
  ctx.lineWidth = 1.75
  ctx.stroke()
  for (const [x, y] of pts) {
    ctx.beginPath()
    ctx.arc(x, y, 2.6, 0, 2 * Math.PI)
    ctx.fillStyle = Math.hypot(x - cx, y - cy) < 1 ? QUANTITIES.a.color : SPECIES.same.fill
    ctx.fill()
  }
}

// 3. Cubo FCC
function drawFcc(ctx: CanvasRenderingContext2D, size: Size): void {
  const pr = cubeProjector(size)
  drawCube(ctx, pr, withAlpha(QUANTITIES.a.color, 0.85))
  const atoms: { v: V3; fill: string; r: number }[] = []
  const r = Math.max(3, pr.s * 0.07)
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) atoms.push({ v: [x, y, z], fill: SPECIES.same.fill, r })
  const faces: V3[] = [
    [0.5, 0.5, 0],
    [0.5, 0.5, 1],
    [0.5, 0, 0.5],
    [0.5, 1, 0.5],
    [0, 0.5, 0.5],
    [1, 0.5, 0.5]
  ]
  for (const v of faces) atoms.push({ v, fill: SPECIES.same.fill, r })
  drawAtoms(ctx, pr, atoms)
}

// 4. NaCl
function drawNaCl(ctx: CanvasRenderingContext2D, size: Size): void {
  const pr = cubeProjector(size)
  drawCube(ctx, pr, withAlpha(TOKENS.muted, 0.7))
  const atoms: { v: V3; fill: string; r: number }[] = []
  const rA = Math.max(2.5, pr.s * 0.055)
  const rB = Math.max(3.5, pr.s * 0.085)
  for (const x of [0, 0.5, 1])
    for (const y of [0, 0.5, 1])
      for (const z of [0, 0.5, 1]) {
        const odd = Math.round(2 * (x + y + z)) % 2 === 1
        atoms.push({ v: [x, y, z], fill: odd ? SPECIES.B.fill : SPECIES.A.fill, r: odd ? rB : rA })
      }
  drawAtoms(ctx, pr, atoms)
}

// 5. Piano (111) nel cubo
function drawMiller(ctx: CanvasRenderingContext2D, size: Size): void {
  const pr = cubeProjector(size)
  drawCube(ctx, pr, withAlpha(QUANTITIES.a.color, 0.7))
  const tri: V3[] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1]
  ]
  ctx.beginPath()
  tri.forEach((v, i) => {
    const [x, y] = pr.p(v)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
  ctx.fillStyle = withAlpha(QUANTITIES.hkl.color, 0.3)
  ctx.fill()
  ctx.strokeStyle = QUANTITIES.hkl.color
  ctx.lineWidth = 1.75
  ctx.stroke()
  for (const v of tri) {
    const [x, y] = pr.p(v)
    ctx.beginPath()
    ctx.arc(x, y, 3.2, 0, 2 * Math.PI)
    ctx.fillStyle = QUANTITIES.hkl.color
    ctx.fill()
  }
  // normale [111] dal centro del triangolo
  const c: V3 = [1 / 3, 1 / 3, 1 / 3]
  const tip: V3 = [1 / 3 + 0.32, 1 / 3 + 0.32, 1 / 3 + 0.32]
  const [x0, y0] = pr.p(c)
  const [x1, y1] = pr.p(tip)
  drawArrow(ctx, x0, y0, x1, y1, { color: DERIVED_TONES.dSpacing.color, width: 1.5, head: 7 })
  drawLabel(ctx, '(111)', pr.p([0, 0, 1])[0] + 10, pr.p([0, 0, 1])[1] + 4, { size: 12, color: QUANTITIES.hkl.color, italic: false, halo: TOKENS.bg })
}

export function computeCrystallographyPreview(): readonly MethodPreviewData[] {
  return [
    sketch('crystal-bravais-2d', 'Reticoli di Bravais 2D', 'Reticolo obliquo con a₁, a₂ e la cella primitiva', drawOblique),
    sketch('crystal-cells', 'Celle e Wigner–Seitz', 'La cella di Wigner–Seitz dalle bisettrici verso i vicini', drawWignerSeitz),
    sketch('crystal-cubic-hcp', 'Reticoli cubici ed HCP', 'Cella convenzionale del FCC', drawFcc),
    sketch('crystal-structures', 'Reticolo + base', 'NaCl: FCC con base Na 000, Cl ½½½', drawNaCl),
    sketch('crystal-miller', 'Indici di Miller', 'Il piano (111) dalle intercette 1, 1, 1', drawMiller)
  ]
}

let cachedPreview: readonly MethodPreviewData[] | null = null
let cachedResting: MethodPreviewData | null = null

export function getCrystallographyPreview(): readonly MethodPreviewData[] {
  if (!cachedPreview) cachedPreview = computeCrystallographyPreview()
  return cachedPreview
}

/** Miniatura a riposo: il cubo FCC. */
export function getCrystallographyResting(): MethodPreviewData {
  if (!cachedResting) cachedResting = sketch('crystallography-resting', 'Cristallografia', 'Cella convenzionale del FCC', drawFcc)
  return cachedResting
}

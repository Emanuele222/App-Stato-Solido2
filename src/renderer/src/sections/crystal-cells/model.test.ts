/**
 * Numeri della sezione «Celle: primitiva, convenzionale, Wigner–Seitz» (incarico 20,
 * «Numeri da controllare a schermo»), calcolati con le stesse funzioni della vista.
 */
import { describe, expect, it } from 'vitest'
import { add2, cellArea2D, countPointsInCell2D, latticePoints2D, polygonArea, wignerSeitz2D, type Lattice2D, type Vec2 } from '../../physics'
import { QUANTITIES, TOKENS } from '../../ui/theme'
import { LATTICE_A, NACL2D_D, type Lattice2DId, type ShapeId } from './manifest'
import {
  analyzeShape,
  atomsInRect,
  basisFor,
  boxesOverlapPx,
  buildCellLabelContext,
  circleIntersectsBox,
  conventionalCubeCount,
  copiesWeightCount,
  coverageOf,
  coverageVerdict,
  formatCount,
  formatCubeCount,
  formatFraction,
  groupPieces,
  latticeFor,
  nearestAtomDistance,
  nearestGroup,
  placeLabels2D,
  placedLabelBoxPx,
  segmentIntersectsBox,
  texCount,
  texCubeCount,
  texFraction,
  ws3DInfo,
  wsConstruction,
  type CellLabelPointInput,
  type Rect
} from './model'

const d = NACL2D_D
const win = (half: number): Rect => ({ xMin: -half, xMax: half, yMin: -half, yMax: half })

describe('«NaCl» 2D (r. 464–494)', () => {
  it('quadratino d×d: ½ Na + ½ Cl, area ½ Ω₂, copre metà del piano', () => {
    const a = analyzeShape('nacl', 'small', [0, 0])
    expect(a.na!.total).toBeCloseTo(0.5, 12)
    expect(a.cl!.total).toBeCloseTo(0.5, 12)
    expect(a.ratio).toBeCloseTo(0.5, 12)
    const c = coverageOf(a, win(12))
    expect(c.tiles).toBe(false)
    expect(c.hasGaps).toBe(true)
    expect(c.hasOverlaps).toBe(false)
    expect(coverageVerdict(a.def, c)).toBe('gaps')
    const gapArea = c.gaps.reduce((s, g) => s + polygonArea(g), 0)
    expect(gapArea / (24 * 24)).toBeCloseTo(0.5, 1)
  })

  it('quadrato √2·d: 1 punto, 1 Na + 1 Cl, tassella con il reticolo', () => {
    const a = analyzeShape('nacl', 'primitive', [0, 0])
    expect(a.points.total).toBeCloseTo(1, 12)
    expect(formatCount(a.points, '')).toBe('4×¼ = 1')
    expect(a.cl!.total).toBeCloseTo(1, 12)
    expect(a.area).toBeCloseTo(2 * d * d, 9)
    const c = coverageOf(a, win(12))
    expect(c.tiles).toBe(true)
    expect(coverageVerdict(a.def, c)).toBe('primitive')
  })

  it('2d×2d: 2 punti (4×¼ + 1), 2 Na + 2 Cl, area 4d² = 2Ω₂; convenzionale con il sottoreticolo', () => {
    const a = analyzeShape('nacl', 'conventional', [0, 0])
    expect(a.points.total).toBeCloseTo(2, 12)
    expect(formatCount(a.points, '')).toBe('4×¼ + 1 = 2')
    expect(a.na!.total).toBeCloseTo(2, 12)
    expect(a.cl!.total).toBeCloseTo(2, 12)
    expect(formatCount(a.cl!, '')).toBe('4×½ = 2')
    expect(a.area).toBeCloseTo(4 * d * d, 9)
    expect(a.ratio).toBeCloseTo(2, 12)
    const c = coverageOf(a, win(12))
    expect(c.tiles).toBe(true)
    expect(coverageVerdict(a.def, c)).toBe('conventional')
    // con tutti gli R si sovrappone, ma la spia non dice «non è una cella»
    const all = analyzeShape('nacl', 'conventional', [0, 0], true)
    const ca = coverageOf(all, win(12))
    expect(ca.hasOverlaps).toBe(true)
    expect(coverageVerdict(all.def, ca)).toBe('overlapsConventional')
  })

  it('2d×2d traslata di (d/2, d/2): nessun atomo sui vertici, ancora 2 Na + 2 Cl', () => {
    const a = analyzeShape('nacl', 'shifted', [0, 0])
    expect(a.na!.total).toBeCloseTo(2, 12)
    expect(a.cl!.total).toBeCloseTo(2, 12)
    expect(a.na!.points.every((p) => p.weight === 1)).toBe(true)
    expect(formatCount(a.points, '')).toBe('2')
    expect(texCount(a.points)).toBe('2')
    expect(formatCount(a.cl!, '')).toBe('2')
    expect(coverageOf(a, win(12)).tiles).toBe(true)
  })

  it('Wigner–Seitz del «NaCl» 2D: Na al centro, Cl sui quattro vertici (4×¼)', () => {
    const a = analyzeShape('nacl', 'ws', [0, 0])
    expect(a.na!.total).toBeCloseTo(1, 12)
    expect(formatCount(a.cl!, '')).toBe('4×¼ = 1')
    expect(coverageOf(a, win(12)).tiles).toBe(true)
  })
})

describe('triangolo (r. 496–511)', () => {
  it('esagonale: 3×⅙ = ½ punto, lascia vuoti i triangoli capovolti', () => {
    const a = analyzeShape('hexagonal', 'triangle', [0, 0])
    expect(a.points.total).toBeCloseTo(0.5, 9)
    expect(formatCount(a.points, '')).toBe('3×⅙ = ½')
    expect(texCount(a.points)).toBe('3\\cdot\\tfrac{1}{6} = \\tfrac{1}{2}')
    const c = coverageOf(a, win(10))
    expect(c.tiles).toBe(false)
    expect(c.hasOverlaps).toBe(false)
    expect(coverageVerdict(a.def, c)).toBe('gaps')
    // il vuoto vicino al triangolo è un triangolo capovolto della stessa area
    const g = nearestGroup(groupPieces(c.gaps), [1.5, 0.87], 0.5 * a.area)
    expect(g).not.toBeNull()
    expect(g!.area).toBeCloseTo(a.area, 6)
  })

  it('rombo di due triangoli: 1 punto, tassella', () => {
    const a = analyzeShape('hexagonal', 'primitive', [0, 0])
    expect(a.points.total).toBeCloseTo(1, 12)
    expect(coverageOf(a, win(10)).tiles).toBe(true)
  })

  it('nel «NaCl» 2D il triangolo vale 2×⅛ + ¼ = ½ (frazioni d’angolo)', () => {
    const a = analyzeShape('nacl', 'triangle', [0, 0])
    expect(formatCount(a.points, '')).toBe('2×⅛ + 1×¼ = ½')
  })
})

describe('Wigner–Seitz 2D (r. 392–415, figura ws2d)', () => {
  it('obliquo: esagono con la stessa area del parallelogramma, 1 punto, tassella', () => {
    const l = latticeFor('oblique')
    const ws = wignerSeitz2D(l)
    expect(ws.polygon.length).toBe(6)
    expect(ws.area).toBeCloseTo(cellArea2D(l), 9)
    const a = analyzeShape('oblique', 'ws', [0, 0])
    expect(a.points.total).toBeCloseTo(1, 12)
    expect(coverageOf(a, win(10)).tiles).toBe(true)
    // costruzione: sei assi rilevanti, gli altri no
    const lines = wsConstruction(l)
    expect(lines.filter((x) => x.relevant).length).toBe(6)
  })

  it('spostata su un vertice: il punto pesa ⅓ in ciascuna delle 3 celle che si toccano', () => {
    const l = latticeFor('hexagonal')
    const ws = wignerSeitz2D(l)
    const v = ws.polygon[0]
    const a = analyzeShape('hexagonal', 'ws', [-v[0], -v[1]])
    expect(a.points.total).toBeCloseTo(1, 9)
    expect(a.points.points.some((p) => Math.abs(p.weight - 1 / 3) < 1e-9)).toBe(true)
  })

  it('il peso «per copie» coincide con countPointsInCell2D sui parallelogrammi', () => {
    const l: Lattice2D = latticeFor('oblique')
    const origin: Vec2 = [0.4, -0.3]
    const poly = [origin, [origin[0] + l.a1[0], origin[1] + l.a1[1]], [origin[0] + l.a1[0] + l.a2[0], origin[1] + l.a1[1] + l.a2[1]], [origin[0] + l.a2[0], origin[1] + l.a2[1]]] as Vec2[]
    const pts = latticePoints2D({ a1: [l.a1[0] / 2, l.a1[1] / 2], a2: [l.a2[0] / 2, l.a2[1] / 2] }, { kind: 'circle', radius: 8 }).map((q) => [q.r[0] + 0.4, q.r[1] - 0.3] as Vec2)
    const a = copiesWeightCount(poly, l, pts)
    const b = countPointsInCell2D(l, pts, origin)
    expect(a.total).toBeCloseTo(b.total, 12)
    expect(a.points.length).toBe(b.points.length)
  })
})

describe('Wigner–Seitz 3D (r. 417–431) e cella convenzionale (r. 458–459)', () => {
  const a = 4
  it('SC: cubo, 6 facce dai primi vicini, volume a³, m = 1', () => {
    const w = ws3DInfo('sc', a)
    expect(w.faces.length).toBe(6)
    expect(w.facesByShell).toEqual([6, 0])
    expect(w.volume).toBeCloseTo(a ** 3, 9)
    expect(w.m).toBeCloseTo(1, 12)
    expect(formatCubeCount(conventionalCubeCount('sc', a))).toBe('8×⅛ = 1')
  })
  it('FCC: dodecaedro rombico, 12 facce dai primi vicini, a³/4, m = 4', () => {
    const w = ws3DInfo('fcc', a)
    expect(w.faces.length).toBe(12)
    expect(w.facesByShell).toEqual([12, 0])
    expect(w.faces.every((f) => f.sides === 4)).toBe(true)
    expect(w.volume).toBeCloseTo(a ** 3 / 4, 9)
    expect(w.omega).toBeCloseTo(a ** 3 / 4, 9)
    expect(w.m).toBeCloseTo(4, 12)
    expect(formatCubeCount(conventionalCubeCount('fcc', a))).toBe('8×⅛ + 6×½ = 4')
  })
  it('BCC: ottaedro troncato, 8 esagoni (primi vicini) + 6 quadrati (secondi), a³/2, m = 2', () => {
    const w = ws3DInfo('bcc', a)
    expect(w.faces.length).toBe(14)
    expect(w.facesByShell).toEqual([8, 6])
    expect(w.faces.filter((f) => f.shell === 1).every((f) => f.sides === 6)).toBe(true)
    expect(w.faces.filter((f) => f.shell === 2).every((f) => f.sides === 4)).toBe(true)
    expect(w.volume).toBeCloseTo(a ** 3 / 2, 9)
    expect(w.m).toBeCloseTo(2, 12)
    expect(w.shells[0].count).toBe(8)
    expect(w.shells[0].distance).toBeCloseTo((Math.sqrt(3) * a) / 2, 12)
    expect(w.shells[1].count).toBe(6)
    expect(w.shells[1].distance).toBeCloseTo(a, 12)
    expect(formatCubeCount(conventionalCubeCount('bcc', a))).toBe('8×⅛ + 1 = 2')
    expect(texCubeCount(conventionalCubeCount('bcc', a))).toBe('8\\cdot\\tfrac18 + 1 = 2')
  })

  it('distanze dei primi e secondi vicini di SC e FCC', () => {
    const sc = ws3DInfo('sc', a)
    expect(sc.shells[0].distance).toBeCloseTo(a, 12)
    expect(sc.shells[1].distance).toBeCloseTo(Math.SQRT2 * a, 12)
    expect(texCubeCount(conventionalCubeCount('sc', a))).toBe('8\\cdot\\tfrac18 = 1')

    const fcc = ws3DInfo('fcc', a)
    expect(fcc.shells[0].distance).toBeCloseTo(a / Math.SQRT2, 12)
    expect(fcc.shells[1].distance).toBeCloseTo(a, 12)
    expect(texCubeCount(conventionalCubeCount('fcc', a))).toBe('8\\cdot\\tfrac18 + 6\\cdot\\tfrac12 = 4')
  })
})

describe('reticoli quadrato e obliquo', () => {
  it('quadrato: primitiva, traslata e WS hanno area a² = 9 e tassellano', () => {
    for (const shape of ['primitive', 'shifted', 'ws'] as const) {
      const a = analyzeShape('square', shape, [0, 0])
      expect(a.points.total).toBeCloseTo(1, 12)
      expect(a.area).toBeCloseTo(LATTICE_A * LATTICE_A, 9)
      expect(a.ratio).toBeCloseTo(1, 12)
      expect(coverageOf(a, win(10)).tiles).toBe(true)
    }
    const tri = analyzeShape('square', 'triangle', [0, 0])
    expect(tri.points.total).toBeCloseTo(0.5, 12)
    expect(formatCount(tri.points, '')).toBe('2×⅛ + 1×¼ = ½')
    expect(coverageOf(tri, win(10)).tiles).toBe(false)
  })

  it('obliquo: primitiva e primitiva traslata hanno 1 punto, stessa area e tassellano', () => {
    const prim = analyzeShape('oblique', 'primitive', [0, 0])
    const shifted = analyzeShape('oblique', 'shifted', [0, 0])
    expect(prim.points.total).toBeCloseTo(1, 12)
    expect(shifted.points.total).toBeCloseTo(1, 12)
    expect(shifted.area).toBeCloseTo(prim.area, 9)
    expect(formatCount(shifted.points, '')).toBe('1')
    expect(texCount(shifted.points)).toBe('1')
    expect(coverageOf(prim, win(10)).tiles).toBe(true)
    expect(coverageOf(shifted, win(10)).tiles).toBe(true)
  })
})

describe('formati', () => {
  it('frazioni e TeX con virgola decimale', () => {
    expect(formatFraction(0.5)).toBe('½')
    expect(formatFraction(2)).toBe('2')
    expect(formatFraction(1.5)).toBe('1½')
    expect(formatFraction(0.125)).toBe('⅛')
    expect(formatFraction(1 / 3)).toBe('⅓')
    expect(texFraction(1.23)).toBe('1{,}23')
    expect(texFraction(Math.SQRT2)).toBe('1{,}41')
    expect(texFraction(0.5)).toBe('\\tfrac{1}{2}')
  })

  it('conteggio con peso 1 senza ridondanza «n = n»', () => {
    const single = { total: 1, points: [{ p: [0, 0] as Vec2, weight: 1 }] }
    const two = { total: 2, points: [{ p: [0, 0] as Vec2, weight: 1 }, { p: [1, 1] as Vec2, weight: 1 }] }
    expect(formatCount(single, 'nessuno')).toBe('1')
    expect(texCount(single)).toBe('1')
    expect(formatCount(two, 'nessuno')).toBe('2')
    expect(texCount(two)).toBe('2')
    expect(formatCount({ total: 0, points: [] }, 'nessuno')).toBe('nessuno')
    expect(texCount({ total: 0, points: [] })).toBe('0')
  })
})

describe('posizionamento etichette 2D senza collisioni', () => {
  function sectionViewWindow(id: Lattice2DId): { win: Rect; big: Rect; cover: Rect } {
    const l = latticeFor(id)
    const c: Vec2 = id === 'nacl' ? [d, d] : [(l.a1[0] + l.a2[0]) / 2, (l.a1[1] + l.a2[1]) / 2]
    const half = id === 'nacl' ? 3.2 * d : 8.4
    const r = (k: number): Rect => ({ xMin: c[0] - k * half, xMax: c[0] + k * half, yMin: c[1] - k * half, yMax: c[1] + k * half })
    return { win: r(1), big: r(3), cover: r(2.3) }
  }

  function assertNoCollisions(latticeId: Lattice2DId, shape: ShapeId, translated: boolean, allR = false): void {
    const l = latticeFor(latticeId)
    const a = analyzeShape(latticeId, shape, [0, 0], allR)
    const { win, big, cover } = sectionViewWindow(latticeId)
    const atomD = nearestAtomDistance(latticeId)
    const isNaCl = latticeId === 'nacl'
    const rA = isNaCl ? 0.22 * atomD : 0.13 * atomD
    const rB = 0.32 * d
    const atoms = atomsInRect(l, basisFor(latticeId), big).map((at) => ({
      p: at.p,
      radiusUnits: at.j === 1 ? rB : rA
    }))
    const countedPoints: CellLabelPointInput[] = [
      ...a.points.points.map((c, i) => ({ id: `w${i}`, p: c.p, weight: c.weight, rimUnits: rA })),
      ...(a.cl?.points.map((c, i) => ({ id: `wc${i}`, p: c.p, weight: c.weight, rimUnits: rB })) ?? [])
    ]
    const cov = translated ? coverageOf(a, cover) : null
    const extraSegments = shape === 'ws' ? wsConstruction(l).filter((ln) => ln.relevant).map((ln) => ({ from: [0, 0] as Vec2, to: ln.g, padPx: 2 })) : []
    const extraCircles = shape === 'ws' ? wsConstruction(l).filter((ln) => ln.relevant).map((ln) => ({ p: add2([0, 0], [ln.g[0] * 0.5, ln.g[1] * 0.5]), radiusPx: 5 })) : []
    const { items, context } = buildCellLabelContext({
      lattice: l,
      origin: a.origin,
      polygon: a.polygon,
      showCell: true,
      settled: true,
      window: win,
      atoms,
      countedPoints,
      coverage: cov ? { gaps: cov.gaps, overlaps: cov.overlaps, area: a.area, gapText: 'vuoto', overlapText: 'sovrapposizione' } : null,
      extraSegments,
      extraCircles,
      aColor: QUANTITIES.a.color,
      textColor: TOKENS.text
    })
    const placed = placeLabels2D(items, context)
    expect(placed.length).toBe(items.length)

    for (const scale of context.scales) {
      const boxes = placed.map((lb) => placedLabelBoxPx(lb, scale))
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i]
        const id = placed[i].id
        expect(b.x0, `${latticeId}/${shape} ${id}@${scale} x0`).toBeGreaterThanOrEqual(win.xMin * scale + 2.9)
        expect(b.x1, `${latticeId}/${shape} ${id}@${scale} x1`).toBeLessThanOrEqual(win.xMax * scale - 2.9)
        expect(b.y0, `${latticeId}/${shape} ${id}@${scale} y0`).toBeGreaterThanOrEqual(-win.yMax * scale + 2.9)
        expect(b.y1, `${latticeId}/${shape} ${id}@${scale} y1`).toBeLessThanOrEqual(-win.yMin * scale - 2.9)
        for (let j = i + 1; j < boxes.length; j++) {
          expect(boxesOverlapPx(b, boxes[j], 2), `${latticeId}/${shape} ${id} vs ${placed[j].id}@${scale}`).toBe(false)
        }
        for (const obs of context.circles) {
          const r = Math.max(obs.radiusPx, (obs.radiusUnits ?? 0) * scale) + 2
          expect(circleIntersectsBox(obs.p[0] * scale, -obs.p[1] * scale, r, b), `${latticeId}/${shape} ${id} vs circle@${scale}`).toBe(false)
        }
        // aste di a₁ e a₂ mai coperte da alcuna etichetta
        for (const seg of context.segments!.slice(0, 2)) {
          expect(
            segmentIntersectsBox(seg.from[0] * scale, -seg.from[1] * scale, seg.to[0] * scale, -seg.to[1] * scale, seg.padPx ?? 3, b),
            `${latticeId}/${shape} (allR=${allR}) ${id}@${JSON.stringify(placed[i].at)} dx=${placed[i].dx.toFixed(1)} dy=${placed[i].dy.toFixed(1)} vs vec@${scale}`
          ).toBe(false)
        }
      }
    }
  }

  it('NaCl 2D: nessuna sovrapposizione su tutte le forme e con «Trasla» / «Tutti gli R»', () => {
    assertNoCollisions('nacl', 'small', false)
    assertNoCollisions('nacl', 'small', true)
    assertNoCollisions('nacl', 'triangle', true)
    assertNoCollisions('nacl', 'primitive', true)
    assertNoCollisions('nacl', 'conventional', true, false)
    assertNoCollisions('nacl', 'conventional', true, true)
    assertNoCollisions('nacl', 'shifted', true)
    assertNoCollisions('nacl', 'ws', true)
  })

  it('esagonale, quadrato e obliquo: nessuna sovrapposizione su primitiva, triangolo e WS', () => {
    assertNoCollisions('hexagonal', 'primitive', true)
    assertNoCollisions('hexagonal', 'triangle', true)
    assertNoCollisions('square', 'primitive', true)
    assertNoCollisions('square', 'shifted', true)
    assertNoCollisions('oblique', 'primitive', true)
    assertNoCollisions('oblique', 'ws', true)
  })
})

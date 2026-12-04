/**
 * Numeri della sezione «Reticolo, base e reticoli di Bravais 2D» (incarico 19,
 * «Numeri da controllare a schermo»), calcolati con le stesse funzioni della vista.
 */
import { describe, expect, it } from 'vitest'
import { add2, countPointsInCell2D, countPointsInPolygon, fromFractional2D, latticePoints2D, norm2, scale2, sub2, type Vec2 } from '../../physics'
import { TOKENS } from '../../ui/theme'
import { GRAPHENE_D, LATTICE_PRESETS, NACL2D_D, PAIR_PRESETS, PARAMS, ROTATION_MAX, type LatticePresetId } from './manifest'
import { useBravais2DStore } from './store'
import {
  atomsInRect,
  basisFracs,
  basisSpecies,
  boundsOfPoints,
  boxesOverlapPx,
  circleIntersectsBox,
  classify,
  conventionalCellPolygon,
  effectiveStructureClassification,
  estimateLabelSizePx,
  estimateWindowScales,
  formatFrac,
  latticeFromParams,
  nearestNeighborBonds,
  paramsFromVectors,
  pentagonGap,
  placeLabels2D,
  pointLabelCandidates,
  primitivePairInfo,
  rotationInfo,
  structureIsBravais,
  translationResult,
  vectorMidpointCandidates,
  type LabelBoxPx,
  type LabelCircleObstacle,
  type LabelPlaceInput,
  type Rect
} from './model'

const preset = (id: LatticePresetId) => LATTICE_PRESETS.find((p) => p.id === id)!

describe('classificazione dei preset (tabella r. 553–565)', () => {
  it('i cinque tipi', () => {
    expect(classify(latticeFromParams(preset('oblique').params)).kind).toBe('oblique')
    expect(classify(latticeFromParams(preset('rectangular').params)).kind).toBe('rectangular')
    expect(classify(latticeFromParams(preset('centered').params)).kind).toBe('centered-rectangular')
    expect(classify(latticeFromParams(preset('square').params)).kind).toBe('square')
    expect(classify(latticeFromParams(preset('hexagonal').params)).kind).toBe('hexagonal')
  })

  it('|a₁| = |a₂| con φ = 120° è esagonale; con φ = 75° è rettangolare centrato («rombico»)', () => {
    expect(classify(latticeFromParams({ a: 3, ratio: 1, phiDeg: 120, thetaDeg: 17 })).kind).toBe('hexagonal')
    const c = classify(latticeFromParams({ a: 3, ratio: 1, phiDeg: 75, thetaDeg: 0 }))
    expect(c.kind).toBe('centered-rectangular')
    expect(c.rhombic).toBe(true)
    expect(c.pointsPerConventionalCell).toBe(2)
  })

  it('rettangolare centrato dell’esercizio: cella convenzionale 4 × 3 Å, primitivi di 2,5 Å', () => {
    const c = classify(latticeFromParams(preset('centered').params))
    const lens = [Math.hypot(...c.conventional.a1), Math.hypot(...c.conventional.a2)].sort()
    expect(lens[0]).toBeCloseTo(3, 9)
    expect(lens[1]).toBeCloseTo(4, 9)
  })

  it('NaCl 2D: quadrato di lato √2·d ruotato di 45°', () => {
    const l = latticeFromParams(preset('nacl2d').params)
    expect(l.a1[0]).toBeCloseTo(2.82, 9)
    expect(l.a1[1]).toBeCloseTo(2.82, 9)
    expect(classify(l).kind).toBe('square')
  })

  it('i parametri dalle maniglie ridanno lo stesso reticolo', () => {
    const p = { a: 2.7, ratio: 1.4, phiDeg: 101, thetaDeg: 33 }
    const l = latticeFromParams(p)
    const q = paramsFromVectors(l.a1, l.a2, 30)
    expect(q.a).toBeCloseTo(p.a, 12)
    expect(q.ratio).toBeCloseTo(p.ratio, 12)
    expect(q.phiDeg).toBeCloseTo(p.phiDeg, 12)
    expect(q.thetaDeg).toBeCloseTo(p.thetaDeg, 12)
  })
})

describe('coppie di vettori primitivi (r. 304–310, figura vettori_primitivi)', () => {
  const l = latticeFromParams(preset('oblique').params)
  it('(a₁, a₁ + a₂): det 1, un punto', () => {
    const info = primitivePairInfo(l, PAIR_PRESETS.find((p) => p.id === 'sheared')!.m)
    expect(info.det).toBe(1)
    expect(info.primitive).toBe(true)
    expect(info.total).toBe(1)
  })
  it('(2a₁, a₂): det 2, 4×¼ + 2×½ = 2 punti, area doppia', () => {
    const info = primitivePairInfo(l, PAIR_PRESETS.find((p) => p.id === 'double')!.m)
    expect(info.det).toBe(2)
    expect(info.primitive).toBe(false)
    expect(info.counts).toEqual({ vertex: 4, edge: 2, interior: 0 })
    // pesi della dispensa: ogni vertice ¼, anche nel parallelogramma obliquo
    expect(info.counted.filter((c) => c.position === 'vertex').every((c) => c.weight === 0.25)).toBe(true)
    expect(info.total).toBe(2)
    expect(info.area / Math.abs(l.a1[0] * l.a2[1] - l.a1[1] * l.a2[0])).toBeCloseTo(2, 12)
  })
  it('la somma dei punti contati vale sempre |det M|', () => {
    for (const m of [
      [[2, 1], [-1, 2]],
      [[1, -2], [2, 1]],
      [[-2, 1], [1, 1]]
    ] as const) {
      const info = primitivePairInfo(l, m)
      expect(info.total).toBe(Math.abs(info.det))
      // stesso totale del conteggio «ad angolo» di physics/lattice.ts
      const pts = latticePoints2D(l, { kind: 'circle', radius: 40 }).map((q) => q.r)
      expect(countPointsInPolygon(info.polygon, pts).total).toBeCloseTo(info.total, 9)
    }
  })
})

describe('rotazioni (r. 577–589)', () => {
  const sq = latticeFromParams(preset('square').params)
  const hex = latticeFromParams(preset('hexagonal').params)
  it('n = 4 coincide sul quadrato e non sull’esagonale; n = 6 viceversa; n = 5 mai', () => {
    expect(rotationInfo(sq, 4).coincides).toBe(true)
    expect(rotationInfo(hex, 4).coincides).toBe(false)
    expect(rotationInfo(hex, 6).coincides).toBe(true)
    expect(rotationInfo(sq, 6).coincides).toBe(false)
    for (const id of ['oblique', 'rectangular', 'centered', 'square', 'hexagonal'] as const) {
      expect(rotationInfo(latticeFromParams(preset(id).params), 5).coincides).toBe(false)
    }
    expect(rotationInfo(sq, 5).trace).toBeCloseTo(0.618034, 6)
    expect(rotationInfo(sq, 5).crystallographic).toBe(false)
  })
  it('tre pentagoni lasciano un vuoto di 36°', () => {
    const { gap } = pentagonGap(1)
    const u = [gap[1][0] - gap[0][0], gap[1][1] - gap[0][1]]
    const v = [gap[2][0] - gap[0][0], gap[2][1] - gap[0][1]]
    const ang = (Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]))) * 180) / Math.PI
    expect(ang).toBeCloseTo(36, 9)
  })
})

describe('base e traslazione (r. 312–349)', () => {
  it('nido d’ape: d = 1,42 Å, A → B con intorno ruotato di 180°, non è di Bravais', () => {
    const p = preset('honeycomb')
    const l = latticeFromParams(p.params)
    const fr = basisFracs(2, p.basis!.frac1, p.basis!.frac2)
    const sp = basisSpecies(2, true)
    const res = translationResult(l, fr, sp, { n1: 0, n2: 0, j: 0 }, { n1: 0, n2: 0, j: 1 })
    expect(res.source.distance).toBeCloseTo(GRAPHENE_D, 9)
    expect(res.source.vectors).toHaveLength(3)
    expect(res.verdict).toBe('rotated')
    expect(structureIsBravais(l, fr, sp)).toBe(false)
    // A → A in un'altra cella: coincide
    expect(translationResult(l, fr, sp, { n1: 0, n2: 0, j: 0 }, { n1: 1, n2: -1, j: 0 }).verdict).toBe('match')
  })
  it('un atomo per punto: l’intorno coincide sempre', () => {
    const l = latticeFromParams(preset('oblique').params)
    const fr = basisFracs(1, [0.2, 0.3], [0.5, 0.5])
    const res = translationResult(l, fr, basisSpecies(1, true), { n1: 0, n2: 0, j: 0 }, { n1: 2, n2: -1, j: 0 })
    expect(res.verdict).toBe('match')
  })
  it('NaCl 2D: Na → Cl sono specie diverse; quattro primi vicini a distanza d', () => {
    const p = preset('nacl2d')
    const l = latticeFromParams(p.params)
    const fr = basisFracs(2, p.basis!.frac1, p.basis!.frac2)
    const res = translationResult(l, fr, basisSpecies(2, false), { n1: 0, n2: 0, j: 0 }, { n1: 0, n2: 0, j: 1 })
    expect(res.verdict).toBe('species')
    expect(res.source.vectors).toHaveLength(4)
    expect(res.source.distance).toBeCloseTo(2.82, 9)
  })
  it('due atomi uguali in ½½ su un quadrato: è di Bravais (quadrato più piccolo, r. 572–574)', () => {
    const l = latticeFromParams(preset('square').params)
    expect(structureIsBravais(l, basisFracs(2, [0, 0], [0.5, 0.5]), basisSpecies(2, true))).toBe(true)
    expect(structureIsBravais(l, basisFracs(2, [0, 0], [0.5, 0.5]), basisSpecies(2, false))).toBe(false)
  })
})

describe('classificazione effettiva della struttura (#3) e cella convenzionale (#13)', () => {
  it('rettangolare + 00, ½½ uguali → rettangolare centrato', () => {
    const l = latticeFromParams(preset('rectangular').params)
    const eff = effectiveStructureClassification(l, [[0, 0], [0.5, 0.5]], ['same', 'same'])
    expect(eff.isBravais).toBe(true)
    expect(eff.denser).toBe(true)
    expect(eff.pointLattice.kind).toBe('rectangular')
    expect(eff.structure?.kind).toBe('centered-rectangular')
  })

  it('quadrato + 00, ½½ uguali → quadrato ruotato di 45° con lato a/√2', () => {
    const l = latticeFromParams(preset('square').params)
    const eff = effectiveStructureClassification(l, [[0, 0], [0.5, 0.5]], ['same', 'same'])
    expect(eff.isBravais).toBe(true)
    expect(eff.denser).toBe(true)
    expect(eff.rotated45).toBe(true)
    expect(eff.structure?.kind).toBe('square')
    expect(norm2(eff.structure!.reduced.a1)).toBeCloseTo(3 / Math.SQRT2, 9)
  })

  it('NaCl 2D con specie uguali → quadrato ruotato di 45° di lato d; con specie diverse → non di Bravais', () => {
    const p = preset('nacl2d')
    const l = latticeFromParams(p.params)
    const fr = basisFracs(2, p.basis!.frac1, p.basis!.frac2)
    const diff = effectiveStructureClassification(l, fr, basisSpecies(2, false))
    expect(diff.isBravais).toBe(false)
    expect(diff.structure).toBeNull()
    const eq = effectiveStructureClassification(l, fr, basisSpecies(2, true))
    expect(eq.isBravais).toBe(true)
    expect(eq.rotated45).toBe(true)
    expect(eq.structure?.kind).toBe('square')
    expect(norm2(eq.structure!.reduced.a1)).toBeCloseTo(NACL2D_D, 9)
  })

  it('cella convenzionale del rettangolare centrato contiene il rombo primitivo (anche a φ = 45°)', () => {
    for (const l of [
      latticeFromParams(preset('centered').params),
      latticeFromParams({ a: 3, ratio: 1, phiDeg: 45, thetaDeg: 0 })
    ]) {
      const c = classify(l)
      expect(c.kind).toBe('centered-rectangular')
      const convVerts = conventionalCellPolygon(l, c.conventional, c.rhombic)
      const origin = convVerts[0]
      const primVerts: Vec2[] = [[0, 0], l.a1, add2(l.a1, l.a2), l.a2]
      for (const v of primVerts) {
        // ogni vertice del rombo primitivo deve stare dentro o sul bordo della cella convenzionale
        const rel = sub2(v, origin)
        const c1 = c.conventional.a1
        const c2 = c.conventional.a2
        const det = c1[0] * c2[1] - c1[1] * c2[0]
        const u = (rel[0] * c2[1] - rel[1] * c2[0]) / det
        const w = (c1[0] * rel[1] - c1[1] * rel[0]) / det
        expect(u).toBeGreaterThanOrEqual(-1e-6)
        expect(u).toBeLessThanOrEqual(1 + 1e-6)
        expect(w).toBeGreaterThanOrEqual(-1e-6)
        expect(w).toBeLessThanOrEqual(1 + 1e-6)
      }
      const pts = latticePoints2D(l, { kind: 'circle', radius: 20 }).map((q) => q.r)
      expect(countPointsInCell2D(c.conventional, pts, origin).total).toBeCloseTo(2, 9)
    }
  })

  it('legami primi vicini: nido d’ape (3 per atomo, 1,42 Å) e NaCl 2D (4 per atomo, 2,82 Å)', () => {
    const hc = preset('honeycomb')
    const lHc = latticeFromParams(hc.params)
    const bondsHc = nearestNeighborBonds(lHc, [hc.basis!.frac1, hc.basis!.frac2], { xMin: -5, xMax: 5, yMin: -5, yMax: 5 })
    expect(bondsHc.length).toBeGreaterThan(6)
    for (const [a, b] of bondsHc) expect(norm2(sub2(a, b))).toBeCloseTo(GRAPHENE_D, 6)

    const na = preset('nacl2d')
    const lNa = latticeFromParams(na.params)
    const bondsNa = nearestNeighborBonds(lNa, [na.basis!.frac1, na.basis!.frac2], { xMin: -6, xMax: 6, yMin: -6, yMax: 6 })
    expect(bondsNa.length).toBeGreaterThan(8)
    for (const [a, b] of bondsNa) expect(norm2(sub2(a, b))).toBeCloseTo(NACL2D_D, 6)
  })

  it('rotazioni n = 7 e 8 non sono cristallografiche e non coincidono su nessun reticolo', () => {
    for (const n of [7, 8]) {
      for (const id of ['oblique', 'rectangular', 'centered', 'square', 'hexagonal'] as const) {
        const r = rotationInfo(latticeFromParams(preset(id).params), n)
        expect(r.crystallographic).toBe(false)
        expect(r.coincides).toBe(false)
      }
    }
  })

  it('formatFrac usa virgole decimali con punto e virgola e frazioni compatte senza virgole', () => {
    expect(formatFrac([2 / 3, 1 / 3])).toBe('⅔⅓')
    expect(formatFrac([0.5, 0.5])).toBe('½½')
    expect(formatFrac([0.23, 0.22])).toBe('(0,23; 0,22)')
  })
})

describe('posizionamento etichette senza sovrapposizioni (#1)', () => {
  function assertClearAtScales(
    placed: ReturnType<typeof placeLabels2D>,
    circles: readonly LabelCircleObstacle[],
    scales: readonly number[]
  ): void {
    for (const scale of scales) {
      const boxes: LabelBoxPx[] = placed.map((lb) => {
        const { width, height } = estimateLabelSizePx(lb.text, lb.size, lb.bold)
        const cx = lb.at[0] * scale + lb.dx
        const cy = -lb.at[1] * scale + (lb.dy - 0.27 * lb.size)
        return { x0: cx - width / 2 - 2, y0: cy - height / 2, x1: cx + width / 2 + 2, y1: cy + height / 2 }
      })
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          expect(boxesOverlapPx(boxes[i], boxes[j], 0)).toBe(false)
        }
        for (const c of circles) {
          const r = Math.max(c.radiusPx, (c.radiusUnits ?? 0) * scale)
          expect(circleIntersectsBox(c.p[0] * scale, -c.p[1] * scale, r, boxes[i])).toBe(false)
        }
      }
    }
  }

  it('vista 2: nessuna sovrapposizione in esagonale (2a₁, a₂), quadrato (a₁, a₂) e M = [[1,0],[2,1]]', () => {
    for (const [presetId, mat] of [
      ['hexagonal', [[2, 0], [0, 1]]],
      ['square', [[1, 0], [0, 1]]],
      ['hexagonal', [[1, 0], [2, 1]]]
    ] as const) {
      const l = latticeFromParams(preset(presetId).params)
      const info = primitivePairInfo(l, mat)
      const fit: Vec2[] = [[0, 0], l.a1, l.a2, add2(l.a1, l.a2), info.a1p, info.a2p, add2(info.a1p, info.a2p)]
      const scales = estimateWindowScales(boundsOfPoints(fit), 0.06)
      const centroid = scale2(add2(info.a1p, info.a2p), 0.5)
      const circles: LabelCircleObstacle[] = info.counted.map((c) => ({ p: c.p, radiusPx: 6 }))
      const items: LabelPlaceInput[] = [
        {
          id: 'a1p',
          text: "a'_1",
          size: 14,
          bold: true,
          color: TOKENS.text,
          candidates: vectorMidpointCandidates([0, 0], info.a1p, sub2(scale2(info.a1p, 0.5), centroid))
        },
        {
          id: 'a2p',
          text: "a'_2",
          size: 14,
          bold: true,
          color: TOKENS.text,
          candidates: vectorMidpointCandidates([0, 0], info.a2p, sub2(scale2(info.a2p, 0.5), centroid))
        },
        ...info.counted.map((c, idx) => ({
          id: `w${idx}`,
          text: '¼',
          size: 13,
          italic: false,
          color: TOKENS.text,
          candidates: pointLabelCandidates(c.p, sub2(centroid, c.p))
        }))
      ]
      const placed = placeLabels2D(items, { scales, circles })
      assertClearAtScales(placed, circles, scales)
    }
  })

  it('vista 1: nessuna sovrapposizione con nido d’ape e NaCl 2D (atomi + maniglie + etichette)', () => {
    for (const id of ['honeycomb', 'nacl2d'] as const) {
      const p = preset(id)
      const l = latticeFromParams(p.params)
      const fr = basisFracs(2, p.basis!.frac1, p.basis!.frac2)
      const win: Rect = { xMin: -5.5, xMax: 6.5, yMin: -5.5, yMax: 6.5 }
      const scales = estimateWindowScales(win)
      const atomR = 0.08 * norm2(l.a1)
      const atoms = atomsInRect(l, fr, ['A', 'B'], win)
      const circles: LabelCircleObstacle[] = [
        ...atoms.map((a) => ({ p: a.p, radiusPx: 4, radiusUnits: atomR })),
        { p: l.a1, radiusPx: 14 },
        { p: l.a2, radiusPx: 14 },
        { p: fromFractional2D(l, fr[0]), radiusPx: 14 },
        { p: fromFractional2D(l, fr[1]), radiusPx: 14 }
      ]
      const cellCenter = scale2(add2(l.a1, l.a2), 0.5)
      const items: LabelPlaceInput[] = [
        {
          id: 'a1',
          text: 'a_1',
          size: 14,
          bold: true,
          color: TOKENS.text,
          candidates: vectorMidpointCandidates([0, 0], l.a1, sub2(scale2(l.a1, 0.5), cellCenter))
        },
        {
          id: 'a2',
          text: 'a_2',
          size: 14,
          bold: true,
          color: TOKENS.text,
          candidates: vectorMidpointCandidates([0, 0], l.a2, sub2(scale2(l.a2, 0.5), cellCenter))
        }
      ]
      const placed = placeLabels2D(items, { scales, circles, window: win })
      assertClearAtScales(placed, circles, scales)
    }
  })
})

describe('stato e parametri della sezione (#6, #11, #17)', () => {
  it('ROTATION_MAX vale 8 e φ è neutro (senza quantity)', () => {
    expect(ROTATION_MAX).toBe(8)
    const phiSpec = PARAMS.find((p) => p.id === 'phiDeg')!
    expect(phiSpec.quantity).toBeUndefined()
  })

  it('passando alla base da 2 atomi con «+», frac2 torna a [0.5, 0.5] (#17)', () => {
    const st = useBravais2DStore.getState()
    st.selectPreset('honeycomb')
    expect(useBravais2DStore.getState().frac2).toEqual([2 / 3, 1 / 3])
    st.setBasisCount(1)
    expect(useBravais2DStore.getState().basisCount).toBe(1)
    st.setBasisCount(2)
    expect(useBravais2DStore.getState().frac2).toEqual([0.5, 0.5])
    st.selectPreset('hexagonal')
    st.setBasisCount(1)
  })
})

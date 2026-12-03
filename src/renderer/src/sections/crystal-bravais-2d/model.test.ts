/**
 * Numeri della sezione «Reticolo, base e reticoli di Bravais 2D» (incarico 19,
 * «Numeri da controllare a schermo»), calcolati con le stesse funzioni della vista.
 */
import { describe, expect, it } from 'vitest'
import { countPointsInPolygon, latticePoints2D } from '../../physics'
import { GRAPHENE_D, LATTICE_PRESETS, PAIR_PRESETS, type LatticePresetId } from './manifest'
import {
  basisFracs,
  basisSpecies,
  classify,
  latticeFromParams,
  paramsFromVectors,
  pentagonGap,
  primitivePairInfo,
  rotationInfo,
  structureIsBravais,
  translationResult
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

/**
 * Test dei numeri della dispensa (§7–§9) per «Reticoli cubici ed esagonale compatto».
 */
import { describe, expect, it } from 'vitest'
import { IDEAL_C_OVER_A } from '../../physics'
import { BRAVAIS_14_DEFAULTS, BRAVAIS_14_ORDER } from './manifest'
import {
  analyzeStructure,
  buildBravais14Scene,
  buildStackAtoms,
  fccTiltedCubeEdges,
  recognizeStacking
} from './model'

describe('reticoli cubici ed esagonale compatto (§8–§9)', () => {
  it('frazione di impacchettamento al contatto: SC 0,52; BCC 0,68; FCC 0,74; HCP 0,74; Hex 0,60 e 0,37', () => {
    const sc = analyzeStructure('sc', 3, 1, 1)
    expect(sc.fContact).toBeCloseTo(Math.PI / 6, 12)
    expect(Number(sc.fContact.toFixed(2))).toBe(0.52)

    const bcc = analyzeStructure('bcc', 3, 1, 1)
    expect(bcc.fContact).toBeCloseTo((Math.sqrt(3) * Math.PI) / 8, 12)
    expect(Number(bcc.fContact.toFixed(2))).toBe(0.68)

    const fcc = analyzeStructure('fcc', 3.61, 1, 1)
    expect(fcc.fContact).toBeCloseTo((Math.SQRT2 * Math.PI) / 6, 12)
    expect(Number(fcc.fContact.toFixed(2))).toBe(0.74)

    const hcp = analyzeStructure('hcp', 3.2, IDEAL_C_OVER_A, 1)
    expect(hcp.fContact).toBeCloseTo(Math.PI / (3 * Math.SQRT2), 12)
    expect(Number(hcp.fContact.toFixed(2))).toBe(0.74)

    const hexSame = analyzeStructure('hex', 3.2, 1, 1)
    expect(hexSame.fContact).toBeCloseTo(Math.PI / (3 * Math.sqrt(3)), 12)
    expect(Number(hexSame.fContact.toFixed(2))).toBe(0.6)

    const hexIdealC = analyzeStructure('hex', 3.2, IDEAL_C_OVER_A, 1)
    expect(hexIdealC.fContact).toBeCloseTo(Math.PI / (6 * Math.SQRT2), 12)
    expect(Number(hexIdealC.fContact.toFixed(2))).toBe(0.37)

    // a metà raggio f scala come (1/2)³ = 1/8
    const fccHalf = analyzeStructure('fcc', 3.61, 1, 0.5)
    expect(fccHalf.fCurrent).toBeCloseTo(fcc.fContact / 8, 12)
  })

  it('primi e secondi vicini: SC 6/12, BCC 8/6, FCC 12/6, HCP reale 12 = 6 + 6', () => {
    const sc = analyzeStructure('sc', 3, 1, 1)
    expect(sc.firstShell.count).toBe(6)
    expect(sc.firstShell.distances[0].distanceOverA).toBeCloseTo(1, 9)
    expect(sc.secondShell?.count).toBe(12)
    expect(sc.secondShell?.distanceOverA).toBeCloseTo(Math.SQRT2, 9)

    const bcc = analyzeStructure('bcc', 3, 1, 1)
    expect(bcc.firstShell.count).toBe(8)
    expect(bcc.firstShell.distances[0].distanceOverA).toBeCloseTo(Math.sqrt(3) / 2, 9)
    expect(bcc.secondShell?.count).toBe(6)
    expect(bcc.secondShell?.distanceOverA).toBeCloseTo(1, 9)

    const fcc = analyzeStructure('fcc', 3.61, 1, 1)
    expect(fcc.firstShell.count).toBe(12)
    expect(fcc.firstShell.distances[0].distanceOverA).toBeCloseTo(Math.SQRT1_2, 9)
    expect(fcc.secondShell?.count).toBe(6)
    expect(fcc.secondShell?.distanceOverA).toBeCloseTo(1, 9)

    // HCP reale con c/a = 1,62 (Co, Mg tabella r. 953): 12 = 6 + 6 a 0,9947a e 1,0000a
    const hcpReal = analyzeStructure('hcp', 3.2, 1.62, 1)
    expect(hcpReal.firstShell.count).toBe(12)
    expect(hcpReal.firstShell.distances).toHaveLength(2)
    expect(hcpReal.firstShell.distances[0].count).toBe(6)
    expect(hcpReal.firstShell.distances[0].distanceOverA).toBeCloseTo(0.9947, 4)
    expect(hcpReal.firstShell.distances[1].count).toBe(6)
    expect(hcpReal.firstShell.distances[1].distanceOverA).toBeCloseTo(1.0, 4)
    expect(hcpReal.secondShell?.count).toBe(6)

    // Zn (c/a = 1,86): 12 = 6 + 6
    const zn = analyzeStructure('hcp', 3.2, 1.86, 1)
    expect(zn.firstShell.count).toBe(12)
    expect(zn.firstShell.distances).toHaveLength(2)
    expect(zn.firstShell.distances[0].distanceOverA).toBeCloseTo(1.0, 4)
    expect(zn.firstShell.distances[1].distanceOverA).toBeCloseTo(1.0946, 4)
  })

  it('angoli primitivi, volumi Ω e conteggio nella cella/prisma', () => {
    const sc = analyzeStructure('sc', 3, 1, 1)
    expect(sc.primitiveAngleDeg).toBeCloseTo(90, 9)
    expect(sc.omegaOverA3).toBeCloseTo(1, 12)
    expect(sc.conventionalCounting.total).toBe(1)

    const bcc = analyzeStructure('bcc', 3, 1, 1)
    expect(bcc.primitiveAngleDeg).toBeCloseTo(109.47122, 4)
    expect(bcc.omegaOverA3).toBeCloseTo(0.5, 12)
    expect(bcc.conventionalCounting.total).toBe(2)

    const fcc = analyzeStructure('fcc', 3, 1, 1)
    expect(fcc.primitiveAngleDeg).toBeCloseTo(60, 9)
    expect(fcc.omegaOverA3).toBeCloseTo(0.25, 12)
    expect(fcc.conventionalCounting.total).toBe(4)

    const hex = analyzeStructure('hex', 3, IDEAL_C_OVER_A, 1)
    expect(hex.primitiveAngleDeg).toBeCloseTo(120, 9)
    expect(hex.conventionalCounting.total).toBe(3)

    const hcp = analyzeStructure('hcp', 3, IDEAL_C_OVER_A, 1)
    expect(hcp.conventionalCounting.total).toBe(6)
    expect(hcp.isBravais).toBe(false)
  })
})

describe('impilamento ABAB / ABCABC e cubo FCC [111]', () => {
  it('riconosce HCP (ABAB), FCC (ABCABC) e sequenze miste', () => {
    expect(recognizeStacking(['A']).kind).toBe('incomplete')
    expect(recognizeStacking(['A', 'B']).kind).toBe('incomplete')
    expect(recognizeStacking(['A', 'B', 'A']).kind).toBe('hcp')
    expect(recognizeStacking(['A', 'B', 'A', 'B']).kind).toBe('hcp')
    expect(recognizeStacking(['A', 'B', 'C']).kind).toBe('fcc')
    expect(recognizeStacking(['A', 'B', 'C', 'A', 'B', 'C']).kind).toBe('fcc')
    expect(recognizeStacking(['A', 'C', 'B', 'A']).kind).toBe('fcc')
    expect(recognizeStacking(['A', 'C', 'B', 'A']).flippedBC).toBe(true)
    expect(recognizeStacking(['A', 'B', 'A', 'C']).kind).toBe('mixed')
  })

  it('tutti i 14 atomi del cubo convenzionale FCC lungo [111] coincidono con gli strati ABCA e ACBA', () => {
    const a = 3.2
    for (const [seq, flipped] of [
      [['A', 'B', 'C', 'A'] as const, false],
      [['A', 'C', 'B', 'A'] as const, true]
    ] as const) {
      const atoms = buildStackAtoms(seq, a, IDEAL_C_OVER_A)
      const cube = fccTiltedCubeEdges(a, 0, flipped)
      expect(cube.atomPositions).toHaveLength(14)
      for (const p of cube.atomPositions) {
        const minDist = Math.min(...atoms.map((at) => Math.hypot(at.center[0] - p[0], at.center[1] - p[1], at.center[2] - p[2])))
        expect(minDist).toBeLessThan(1e-9)
      }
    }
  })
})

describe('galleria dei 14 reticoli di Bravais (§7)', () => {
  it('tutti i 14 reticoli costruiscono una cella valida con molteplicità esatta', () => {
    const expectedPoints: Record<string, number> = { P: 1, R: 1, I: 2, C: 2, F: 4 }
    for (const entry of BRAVAIS_14_ORDER) {
      const res = buildBravais14Scene(entry.system, entry.centering, 3.2, BRAVAIS_14_DEFAULTS[entry.system], true)
      expect(res.valid).toBe(true)
      expect(res.pointsPerCell).toBe(expectedPoints[entry.centering])
    }
  })
})

/**
 * Numeri della sezione «Raggi X e legge di Bragg» contro la dispensa §12
 * (esempio NaCl r. 1753–1759; tubo r. 1470–1554; Moseley r. 1505).
 */
import { describe, expect, it } from 'vitest'
import { membersTex } from './formulas'
import {
  allowedOrders,
  braggGeometry,
  braggState,
  formatHkl,
  moseley,
  snapTheta,
  scanCurve,
  tubeSpectrum
} from './model'

describe('NaCl (200), λ = 1,54 Å, d = 2,82 Å', () => {
  const info = allowedOrders(2.82, 1.54, [2, 0, 0])
  it('θ ≃ 15,9°, 33,1°, ≈ 55°, niente n = 4', () => {
    expect(info.orders.map((o) => o.n)).toEqual([1, 2, 3])
    expect(Math.abs(info.orders[0].thetaDeg - 15.9)).toBeLessThan(0.06)
    expect(Math.abs(info.orders[1].thetaDeg - 33.1)).toBeLessThan(0.06)
    expect(Math.abs(info.orders[2].thetaDeg - 55)).toBeLessThan(0.5)
    expect(info.orders[0].sinTheta).toBeCloseTo(0.273, 3)
    expect(info.firstMissing.n).toBe(4)
    expect(info.firstMissing.sinTheta).toBeGreaterThan(1)
  })
  it('il secondo ordine si chiama (400), il terzo (600)', () => {
    expect(formatHkl(info.orders[1].reflection!)).toBe('(400)')
    expect(formatHkl(info.orders[2].reflection!)).toBe('(600)')
    expect(formatHkl([10, 0, 0])).toBe('(10 0 0)')
  })
  it('al picco la somma reticolare vale N_p² e il picco è acceso', () => {
    const t = info.orders[0].thetaDeg
    const s = braggState(t, 2.82, 1.54, 10)
    expect(s.nearestN).toBe(1)
    expect(s.intensity).toBeCloseTo(100, 6)
    expect(s.lit).toBe(true)
    expect(braggState(9, 2.82, 1.54, 10).lit).toBe(false)
  })
  it('l’aggancio porta θ esattamente su θ_n', () => {
    expect(snapTheta(15.8, 2.82, 1.54)).toBeCloseTo(info.orders[0].thetaDeg, 10)
    expect(snapTheta(15.5, 2.82, 1.54)).toBe(15.5)
  })
  it('la scansione ha il massimo N_p² vicino a 2θ = 31,7°', () => {
    const c = scanCurve(2.82, 1.54, 8, 3600)
    let best = -1
    for (let i = 0; i < c.x.length; i++) if (c.x[i] > 20 && c.x[i] < 45 && (best < 0 || c.y[i] > c.y[best])) best = i
    expect(c.x[best]).toBeCloseTo(31.7, 0)
    expect(c.y[best]).toBeGreaterThan(63)
  })
})

describe('geometria della figura bragg', () => {
  it('DE = EF = d sinθ', () => {
    const g = braggGeometry(20, 3)
    const de = Math.hypot(g.D.x - g.E.x, g.D.y - g.E.y)
    const ef = Math.hypot(g.F.x - g.E.x, g.F.y - g.E.y)
    expect(de).toBeCloseTo(3 * Math.sin((20 * Math.PI) / 180), 10)
    expect(ef).toBeCloseTo(de, 10)
    // CD ⊥ raggio incidente
    expect((g.D.x - g.C.x) * g.uIn.x + (g.D.y - g.C.y) * g.uIn.y).toBeCloseTo(0, 10)
  })
})

describe('tubo a raggi X', () => {
  it('λ_min = 0,25 Å a 50 kV e 0,50 Å a 25 kV', () => {
    expect(tubeSpectrum('Cu', 50).lambdaMin).toBeCloseTo(0.25, 2)
    expect(tubeSpectrum('Cu', 25).lambdaMin).toBeCloseTo(0.5, 2)
  })
  it('Cu: a 8,5 kV nessuna riga, a 25 kV sì', () => {
    expect(tubeSpectrum('Cu', 8.5).linesPresent).toBe(false)
    expect(tubeSpectrum('Cu', 25).linesPresent).toBe(true)
    expect(tubeSpectrum('Cu', 8.5).thresholdKnown).toBe(true)
  })
  it('Mo: soglia non data, si usa E_Kβ come limite inferiore', () => {
    const s = tubeSpectrum('Mo', 30)
    expect(s.thresholdKnown).toBe(false)
    expect(s.thresholdKeV).toBeCloseTo(19.61, 1)
    expect(tubeSpectrum('Mo', 15).linesPresent).toBe(false)
  })
  it('Moseley: Cu 8,0 keV (1,55 Å), Mo 17,1 keV', () => {
    expect(moseley(29).energyKeV).toBeCloseTo(8.0, 1)
    expect(moseley(29).lambda).toBeCloseTo(1.55, 2)
    expect(moseley(42).energyKeV).toBeCloseTo(17.1, 1)
  })
})

describe('formule numeriche (membersTex)', () => {
  it('converte le virgole decimali in {,} per KaTeX', () => {
    const tex = membersTex('0,8822', '1,5400', 1, '5,6400')
    expect(tex[0]).toContain('0{,}8822')
    expect(tex[0]).not.toMatch(/\d,\d/)
    expect(tex[1]).toContain('1{,}5400')
    expect(tex[1]).toContain('(n = 1)')
    expect(tex[1]).not.toMatch(/\d,\d/)
  })

  it('senza ordini ammessi non mostra (n = 1) e confronta λ con 2d', () => {
    const tex = membersTex('0,3129', '2,1000', null, '2,0000')
    expect(tex[1]).not.toContain('n =')
    expect(tex[1]).toContain('2{,}1000')
    expect(tex[1]).toContain('2{,}0000')
  })
})

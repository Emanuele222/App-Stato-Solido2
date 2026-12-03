/**
 * Numeri della sezione «Il reticolo reciproco» contro la dispensa §13: rettangolare
 * (r. 1867–1896), obliquo della figura `reciproco`, piani (12) della figura `piani_G`,
 * tabella dei cubici (r. 1944–1958) e sviluppo di Fourier della densità (r. 1798).
 */
import { describe, expect, it } from 'vitest'
import { PRESETS_2D } from './manifest'
import {
  constrainVector,
  cubicPoints,
  cubicReciprocal,
  densityAt,
  densityModel,
  formatIndices,
  gaussianDensityRealSpace,
  gInfo,
  reciprocalInfo,
  signedAngleDeg
} from './model'

const TWO_PI = 2 * Math.PI
const preset = (id: string) => PRESETS_2D.find((p) => p.id === id)!

describe('rettangolare a = 4 Å > b = 2,4 Å (r. 1867–1896)', () => {
  const l = { a1: preset('rect').a1, a2: preset('rect').a2 }
  const a = 4
  const b = 2.4
  const info = reciprocalInfo(l)
  it('b₁ = (2π/a) x̂, b₂ = (2π/b) ŷ: proporzioni invertite', () => {
    expect(info.b1[0]).toBeCloseTo(TWO_PI / a, 12)
    expect(info.b1[1]).toBeCloseTo(0, 12)
    expect(info.b2[0]).toBeCloseTo(0, 12)
    expect(info.b2[1]).toBeCloseTo(TWO_PI / b, 12)
    expect(info.kind).toBe('rectangular')
    expect(info.angleB1A1).toBeCloseTo(0, 9)
  })
  it('aᵢ·bⱼ = 2πδᵢⱼ e aree Ω₂, (2π)²/Ω₂', () => {
    expect(info.products[0][0]).toBeCloseTo(TWO_PI, 12)
    expect(info.products[1][1]).toBeCloseTo(TWO_PI, 12)
    expect(info.products[0][1]).toBeCloseTo(0, 12)
    expect(info.products[1][0]).toBeCloseTo(0, 12)
    expect(info.omega).toBeCloseTo(a * b, 12)
    expect(info.recipArea).toBeCloseTo((TWO_PI * TWO_PI) / (a * b), 12)
    expect(info.recipAreaDirect).toBeCloseTo(info.recipArea, 12)
  })
  it('G₁₀ → λ = a, G₂₀ → a/2, G₀₁ → b, G₁₁ → ab/√(a²+b²)', () => {
    expect(gInfo(l, [1, 0]).d).toBeCloseTo(a, 12)
    expect(gInfo(l, [2, 0]).d).toBeCloseTo(a / 2, 12)
    expect(gInfo(l, [2, 0]).n).toBe(2)
    expect(gInfo(l, [0, 1]).d).toBeCloseTo(b, 12)
    expect(gInfo(l, [1, 1]).d).toBeCloseTo((a * b) / Math.hypot(a, b), 12)
    expect(gInfo(l, [1, 1]).d).toBeCloseTo(2.058, 3)
    expect(gInfo(l, [0, 0]).d).toBe(Infinity)
  })
})

describe('obliquo della figura `reciproco`: a₁ = (1, 0), a₂ = (0,4; 0,9) in unità di a', () => {
  const p = preset('oblique')
  const a = p.a1[0]
  const info = reciprocalInfo({ a1: p.a1, a2: p.a2 })
  it('b₁ = (2π/a)(1; −0,444), b₂ = (2π/a)(0; 1,111) come nella figura', () => {
    expect((info.b1[0] * a) / TWO_PI).toBeCloseTo(1, 9)
    expect((info.b1[1] * a) / TWO_PI).toBeCloseTo(-0.444, 3)
    expect((info.b2[0] * a) / TWO_PI).toBeCloseTo(0, 9)
    expect((info.b2[1] * a) / TWO_PI).toBeCloseTo(1.111, 3)
  })
  it('b₁ ⊥ a₂ e b₂ ⊥ a₁, ma b₁ non è parallelo ad a₁', () => {
    expect(info.products[1][0]).toBeCloseTo(0, 12)
    expect(info.products[0][1]).toBeCloseTo(0, 12)
    expect(info.angleB1A1).toBeGreaterThan(20)
    expect(info.kind).toBe('oblique')
  })
  it('G₁₂ ⊥ rette (12) che passano per a₁/1… e d₁₂ = 2π/|G₁₂|; G₁₂ non ∥ [12] (figura `piani_G`)', () => {
    const l = { a1: p.a1, a2: p.a2 }
    const g = gInfo(l, [1, 2])
    // la retta G·r = 2π passa per a₁/h e a₂/k
    const on = (r: readonly [number, number]) => g.g[0] * r[0] + g.g[1] * r[1]
    expect(on([p.a1[0], p.a1[1]])).toBeCloseTo(TWO_PI, 9)
    expect(on([p.a2[0] / 2, p.a2[1] / 2])).toBeCloseTo(TWO_PI, 9)
    expect(g.d).toBeCloseTo(TWO_PI / g.gLen, 12)
    expect(g.angleToDirection!).toBeGreaterThan(5)
  })
})

describe('quadrato ed esagonale', () => {
  it('nel quadrato G_hk ∥ [hk]', () => {
    const p = preset('square')
    expect(gInfo({ a1: p.a1, a2: p.a2 }, [1, 2]).angleToDirection!).toBeCloseTo(0, 9)
  })
  it('esagonale a 120°: reciproco esagonale ruotato di 30°', () => {
    const p = preset('hex')
    const info = reciprocalInfo({ a1: p.a1, a2: p.a2 })
    expect(info.kind).toBe('hexagonal')
    expect(signedAngleDeg(p.a1, info.b1)).toBeCloseTo(30, 9)
    expect(Math.abs(signedAngleDeg(info.b1, info.b2))).toBeCloseTo(60, 9)
  })
})

describe('maniglie', () => {
  it('lunghezza e angolo restano nei limiti, a₁ × a₂ > 0', () => {
    const a1: [number, number] = [4, 0]
    const v = constrainVector('a2', [3, -1], a1)
    expect(signedAngleDeg(a1, v)).toBeCloseTo(30, 9)
    const w = constrainVector('a2', [-3, -0.2], a1)
    expect(signedAngleDeg(a1, w)).toBeCloseTo(150, 9)
    const long = constrainVector('a2', [0, 20], a1)
    expect(Math.hypot(...long)).toBeCloseTo(6, 9)
    const u = constrainVector('a1', [0, -3], [0, 3])
    expect(signedAngleDeg(u, [0, 3])).toBeCloseTo(150, 9)
  })
  it('indici negativi con la barra', () => {
    expect(formatIndices(-1, 2)).toBe('(1̄2)')
    expect(formatIndices(1, 0, '[', ']')).toBe('[10]')
  })
})

describe('reciproci dei cubici (tabella r. 1944–1958)', () => {
  it('SC → SC di lato 2π/a, volume (2π/a)³', () => {
    const r = cubicReciprocal('sc')
    expect(r.b).toEqual([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1]
    ])
    expect(r.recipVolume).toBeCloseTo(1, 12)
    expect(r.recipKind).toBe('sc')
  })
  it('FCC → BCC: b₁ = (2π/a)(1, 1, −1), b₂ = (2π/a)(−1, 1, 1), b₃ = (2π/a)(1, −1, 1); 4(2π/a)³', () => {
    const r = cubicReciprocal('fcc')
    expect(r.b).toEqual([
      [1, 1, -1],
      [-1, 1, 1],
      [1, -1, 1]
    ])
    expect(r.omega).toBeCloseTo(0.25, 12)
    expect(r.recipVolume).toBeCloseTo(4, 12)
    expect(r.recipKind).toBe('bcc')
    expect(r.recipCubeSide).toBe(2)
  })
  it('BCC → FCC: b₁ = (2π/a)(1, 1, 0), b₂ = (2π/a)(0, 1, 1), b₃ = (2π/a)(1, 0, 1); 2(2π/a)³', () => {
    const r = cubicReciprocal('bcc')
    expect(r.b).toEqual([
      [1, 1, 0],
      [0, 1, 1],
      [1, 0, 1]
    ])
    expect(r.omega).toBeCloseTo(0.5, 12)
    expect(r.recipVolume).toBeCloseTo(2, 12)
    expect(r.recipKind).toBe('fcc')
  })
  it('celle convenzionali: 8, 9 e 14 punti disegnati', () => {
    expect(cubicPoints('sc', 1, [0, 0, 0])).toHaveLength(8)
    expect(cubicPoints('bcc', 1, [0, 0, 0])).toHaveLength(9)
    expect(cubicPoints('fcc', 1, [0, 0, 0])).toHaveLength(14)
    expect(cubicPoints('sc', 1, [0, 0, 0], 2)).toHaveLength(27)
  })
})

describe('densità come somma di onde (eq. `fourier3d`, r. 1798)', () => {
  const p = preset('rect')
  const l = { a1: p.a1, a2: p.a2 }
  const sigma = 0.35
  it('con 0 gusci resta la media 1/Ω₂', () => {
    const m = densityModel(l, sigma, 5)
    expect(densityAt(m, 0, 0.7, 1.1)).toBeCloseTo(1 / (4 * 2.4), 12)
  })
  it('con molti gusci la somma di Fourier coincide con la somma delle gaussiane nello spazio reale', () => {
    const m = densityModel(l, sigma, 60)
    for (const r of [
      [0, 0],
      [1, 0.5],
      [2, 1.2],
      [0.3, -0.4]
    ] as const) {
      expect(densityAt(m, 60, r[0], r[1])).toBeCloseTo(gaussianDensityRealSpace(l, sigma, r), 6)
    }
  })
  it('più gusci → la densità si concentra sugli atomi', () => {
    const m = densityModel(l, sigma, 5)
    const atAtom = (s: number) => densityAt(m, s, 0, 0)
    expect(atAtom(0)).toBeLessThan(atAtom(1))
    expect(atAtom(1)).toBeLessThan(atAtom(3))
    expect(atAtom(3)).toBeLessThan(atAtom(5))
    // il primo guscio del rettangolare è ±b₁: un'onda lungo x, uguale su tutta la retta x = 0
    expect(densityAt(m, 1, 0, 0)).toBeCloseTo(densityAt(m, 1, 0, 1.2), 12)
  })
})

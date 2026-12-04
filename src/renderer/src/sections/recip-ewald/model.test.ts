import katex from 'katex'
import { describe, expect, it } from 'vitest'
import {
  angleBetween2,
  dSpacing2D,
  laueResidual2D,
  norm2,
  twoThetaFromD,
  waveNumber,
  type Vec2
} from '../../physics'
import { KATEX_OPTIONS } from '../../ui/katex'
import { DERIVED_TONES, QUANTITIES, TOKENS } from '../../ui/theme'
import { DEFS_EWALD, DEFS_LAUE, DEFS_SUM, FORMULA_EWALD, FORMULA_SUM } from './formulas'
import {
  A_PARAM,
  INCIDENT_ANGLE_DEG,
  LAMBDA_PRESETS,
  type EwaldMode,
  type Lattice2DId
} from './manifest'
import {
  boxesOverlapPx,
  buildEwaldModel,
  buildLatticeSumModel,
  buildLaueBandPolygon,
  buildSumCurve,
  crystalRotationForReflection,
  EWALD_LABEL_VIEWPORTS,
  labelBoxPx,
  layoutEwaldLabels2D,
  type EwaldLabelColors
} from './model'
import { formatSliderUnit } from './SectionSlider'
import { useRecipEwaldStore } from './store'
import { strings as s } from './strings'

const DEG = Math.PI / 180

const TEST_COLORS: EwaldLabelColors = {
  origin: TOKENS.text,
  k: QUANTITIES.k.color,
  kPrime: DERIVED_TONES.kPrime.color,
  reciprocal: DERIVED_TONES.reciprocal.color,
  braggAngle: QUANTITIES.braggAngle.color,
  lambda: QUANTITIES.lambda.color
}

describe('recip-ewald — Costruzione di Ewald (dispensa §13)', () => {
  it('apertura: quadrato a = 4,00 Å, Cu Kα₁ (1,5406 Å), raggio ≈ 2,60 b, 0 riflessi a riposo e G = (1, 1) su piccola rotazione', () => {
    const m0 = buildEwaldModel({
      mode: 'mono',
      latticeKind: 'square',
      a: 4.0,
      lambda: 1.5406,
      lambdaMin: 1.2,
      lambdaMax: 2.2,
      crystalRotationDeg: 0
    })
    const b = norm2(m0.recipUnrotated.a1)
    expect(m0.kNorm / b).toBeCloseTo(2.5964, 3)
    expect(m0.beyondBraggLimit).toBe(false)
    expect(m0.monoReflections.length).toBe(0)
    expect(m0.center[0]).toBeCloseTo(-m0.k[0], 10)
    expect(m0.center[1]).toBeCloseTo(-m0.k[1], 10)

    // Piccola rotazione (+2,8°) porta esattamente G = (1, 1) sul cerchio di Ewald
    const exactRot = crystalRotationForReflection(m0.recipUnrotated, [1, 1], 1.5406, INCIDENT_ANGLE_DEG, 0)
    expect(exactRot).not.toBeNull()
    expect(exactRot!).toBeCloseTo(2.8, 1)

    const mRot = buildEwaldModel({
      mode: 'mono',
      latticeKind: 'square',
      a: 4.0,
      lambda: 1.5406,
      lambdaMin: 1.2,
      lambdaMax: 2.2,
      crystalRotationDeg: 2.8
    })
    expect(mRot.monoReflections.length).toBe(1)
    expect(mRot.monoReflections[0].hk).toEqual([1, 1])
    const d11 = dSpacing2D(mRot.direct, [1, 1])
    expect(d11).toBeCloseTo(4 / Math.SQRT2, 10)
    const bragg2ThDeg = (twoThetaFromD(d11, 1.5406)! / DEG)
    expect(bragg2ThDeg).toBeCloseTo(31.61, 2)
    expect(mRot.monoReflections[0].twoThetaDeg).toBeCloseTo(bragg2ThDeg, 8)
  })

  it('2θ di Ewald coincide esattamente con 2θ di Bragg per lo stesso d su tutti e 4 i reticoli', () => {
    const kinds: Lattice2DId[] = ['square', 'rectangular', 'hexagonal', 'oblique']
    const testHks: Vec2[] = [
      [1, 0],
      [0, 1],
      [1, 1],
      [-1, 1],
      [2, 0]
    ]
    for (const kind of kinds) {
      for (const hk of testHks) {
        const base = buildEwaldModel({
          mode: 'mono',
          latticeKind: kind,
          a: 3.6,
          lambda: 1.5406,
          lambdaMin: 1.0,
          lambdaMax: 2.0,
          crystalRotationDeg: 0
        })
        const rot = crystalRotationForReflection(base.recipUnrotated, hk, 1.5406, INCIDENT_ANGLE_DEG, 0)
        if (rot === null) continue
        const hitModel = buildEwaldModel({
          mode: 'mono',
          latticeKind: kind,
          a: 3.6,
          lambda: 1.5406,
          lambdaMin: 1.0,
          lambdaMax: 2.0,
          crystalRotationDeg: rot
        })
        const found = hitModel.monoReflections.find((r) => r.hk[0] === hk[0] && r.hk[1] === hk[1])
        expect(found).toBeDefined()
        const dDirect = dSpacing2D(hitModel.direct, hk)
        const bragg2Th = twoThetaFromD(dDirect, 1.5406)!
        expect(found!.d).toBeCloseTo(dDirect, 10)
        expect(found!.twoThetaRad).toBeCloseTo(bragg2Th, 10)
        expect(angleBetween2(hitModel.k, found!.kPrime)).toBeCloseTo(bragg2Th, 8)
        expect(Math.abs(laueResidual2D(hitModel.k, found!.g))).toBeLessThan(1e-7)
      }
    }
  })

  it('con λ > 2d_max nessun riflesso in nessuna modalità o orientazione', () => {
    const kinds: Lattice2DId[] = ['square', 'rectangular', 'hexagonal', 'oblique']
    for (const kind of kinds) {
      const probe = buildEwaldModel({
        mode: 'mono',
        latticeKind: kind,
        a: 4.0,
        lambda: 1.5406,
        lambdaMin: 1.2,
        lambdaMax: 2.2,
        crystalRotationDeg: 0
      })
      const lamOver = 2 * probe.dMax + 0.5
      for (const rot of [0, 23, -67, 131]) {
        const mono = buildEwaldModel({
          mode: 'mono',
          latticeKind: kind,
          a: 4.0,
          lambda: lamOver,
          lambdaMin: lamOver,
          lambdaMax: lamOver + 1.0,
          crystalRotationDeg: rot
        })
        expect(mono.beyondBraggLimit).toBe(true)
        expect(mono.monoReflections.length).toBe(0)
        expect(mono.ewald.points.length).toBe(0)
      }
      const powder = buildEwaldModel({
        mode: 'powder',
        latticeKind: kind,
        a: 4.0,
        lambda: lamOver,
        lambdaMin: lamOver,
        lambdaMax: lamOver + 1.0,
        crystalRotationDeg: 0
      })
      expect(powder.beyondBraggLimit).toBe(true)
      expect(powder.powderRings.length).toBe(0)

      const laue = buildEwaldModel({
        mode: 'laue',
        latticeKind: kind,
        a: 4.0,
        lambda: lamOver,
        lambdaMin: lamOver,
        lambdaMax: lamOver + 1.0,
        crystalRotationDeg: 17
      })
      expect(laue.beyondBraggLimit).toBe(true)
      expect(laue.laueReflections.length).toBe(0)
    }
  })

  it('Mo Kα₁ (0,7093 Å) raggiunge molti più punti di Cu Kα₁ (1,5406 Å)', () => {
    const cu = buildEwaldModel({
      mode: 'powder',
      latticeKind: 'square',
      a: 4.0,
      lambda: 1.5406,
      lambdaMin: 1.2,
      lambdaMax: 2.2,
      crystalRotationDeg: 0
    })
    const mo = buildEwaldModel({
      mode: 'powder',
      latticeKind: 'square',
      a: 4.0,
      lambda: 0.7093,
      lambdaMin: 1.2,
      lambdaMax: 2.2,
      crystalRotationDeg: 0
    })
    expect(mo.powderRings.length).toBeGreaterThan(cu.powderRings.length * 3)
  })

  it('modalità Laue policromatico e Polveri: equazione di Laue esatta e fasci simmetrici a ±2θ', () => {
    const laue = buildEwaldModel({
      mode: 'laue',
      latticeKind: 'square',
      a: 4.0,
      lambda: 1.5406,
      lambdaMin: 1.2,
      lambdaMax: 2.2,
      crystalRotationDeg: 0
    })
    expect(laue.laueReflections.length).toBeGreaterThan(10)
    for (const r of laue.laueReflections) {
      expect(r.lambda).toBeGreaterThanOrEqual(1.2 - 1e-9)
      expect(r.lambda).toBeLessThanOrEqual(2.2 + 1e-9)
      expect(Math.abs(laueResidual2D(r.k, r.g))).toBeLessThan(1e-7)
      expect(norm2(r.kPrime)).toBeCloseTo(waveNumber(r.lambda), 8)
      expect(r.twoThetaRad).toBeCloseTo(twoThetaFromD(r.d, r.lambda)!, 9)
    }
    const band = buildLaueBandPolygon(
      laue.laueOuterCenter,
      laue.laueOuterRadius,
      laue.laueInnerCenter,
      laue.laueInnerRadius,
      laue.incidentAngleRad
    )
    expect(band.length).toBeGreaterThan(100)

    const powder = buildEwaldModel({
      mode: 'powder',
      latticeKind: 'square',
      a: 4.0,
      lambda: 1.5406,
      lambdaMin: 1.2,
      lambdaMax: 2.2,
      crystalRotationDeg: 0
    })
    expect(powder.powderRings.length).toBeGreaterThan(4)
    for (const ring of powder.powderRings) {
      expect(ring.gNorm).toBeLessThanOrEqual(powder.reachRadius + 1e-9)
      expect(norm2(ring.pPlus)).toBeCloseTo(ring.gNorm, 8)
      expect(norm2(ring.pMinus)).toBeCloseTo(ring.gNorm, 8)
      expect(norm2(ring.kPrimePlus)).toBeCloseTo(powder.kNorm, 8)
      expect(norm2(ring.kPrimeMinus)).toBeCloseTo(powder.kNorm, 8)
      expect(angleBetween2(powder.k, ring.kPrimePlus)).toBeCloseTo(ring.twoThetaRad, 8)
      expect(angleBetween2(powder.k, ring.kPrimeMinus)).toBeCloseTo(ring.twoThetaRad, 8)
      expect(ring.twoThetaRad).toBeCloseTo(twoThetaFromD(ring.d, 1.5406)!, 8)
    }
  })
})

describe('recip-ewald — Vista 2 Somma reticolare (E28)', () => {
  it('E28 con N = 10: 100 al picco K = G, ≈ 41 a K = 1,05 G, 0 a K = 1,10 G, cancellazione a K = 1,25 G', () => {
    const peak = buildLatticeSumModel(10, 1.0)
    expect(peak.intensity).toBeCloseTo(100, 9)
    expect(peak.normalizedIntensity).toBeCloseTo(1, 9)
    expect(peak.amplitude).toBeCloseTo(10, 9)
    expect(peak.aligned).toBe(true)
    expect(peak.phasors.every((p) => Math.abs(p.re - 1) < 1e-9 && Math.abs(p.im) < 1e-9)).toBe(true)

    const half = buildLatticeSumModel(10, 1.05)
    expect(half.intensity).toBeCloseTo(40.86, 1)
    expect(Math.round(half.intensity)).toBe(41)

    const firstZero = buildLatticeSumModel(10, 1.1)
    expect(firstZero.intensity).toBeCloseTo(0, 9)
    expect(firstZero.amplitude).toBeCloseTo(0, 8)

    const cancel10 = buildLatticeSumModel(10, 1.25)
    expect(cancel10.normalizedIntensity).toBeLessThan(0.05)
    expect(cancel10.cancelled).toBe(true)

    const cancel8 = buildLatticeSumModel(8, 1.25)
    expect(cancel8.intensity).toBeCloseTo(0, 9)

    const peak2 = buildLatticeSumModel(10, 2.0)
    expect(peak2.intensity).toBeCloseTo(100, 9)
    expect(peak2.aligned).toBe(true)

    const curve = buildSumCurve(10)
    expect(curve.y[0]).toBeCloseTo(1, 9)
    expect(Math.max(...curve.y)).toBeCloseTo(1, 4)
  })
})

describe('recip-ewald — Layout etichette 2D anti-collisione, store, slider e KaTeX', () => {
  it('zero collisioni fra etichette 2D su tutti i reticoli, modalità, estremi di a/λ e rotazioni', () => {
    const kinds: Lattice2DId[] = ['square', 'rectangular', 'hexagonal', 'oblique']
    const modes: EwaldMode[] = ['mono', 'laue', 'powder']
    const lambdas = [LAMBDA_PRESETS[2].lambda, LAMBDA_PRESETS[0].lambda, LAMBDA_PRESETS[3].lambda]
    for (const kind of kinds) {
      for (const a of [A_PARAM.min, A_PARAM.initial, A_PARAM.max]) {
        for (const mode of modes) {
          for (const lambda of lambdas) {
            const base = buildEwaldModel({
              mode,
              latticeKind: kind,
              a,
              lambda,
              lambdaMin: 1.2,
              lambdaMax: 2.2,
              crystalRotationDeg: 0
            })
            const angles = [0]
            if (mode === 'mono') {
              const rot11 = crystalRotationForReflection(base.recipUnrotated, [1, 1], lambda, INCIDENT_ANGLE_DEG, 0)
              if (rot11 !== null) angles.push(rot11)
            }
            for (const ang of angles) {
              const m =
                ang === 0
                  ? base
                  : buildEwaldModel({
                      mode,
                      latticeKind: kind,
                      a,
                      lambda,
                      lambdaMin: 1.2,
                      lambdaMax: 2.2,
                      crystalRotationDeg: ang
                    })
              const labels = layoutEwaldLabels2D(m, null, TEST_COLORS)
              expect(labels.some((l) => l.id === 'origin-O')).toBe(true)
              expect(labels.some((l) => l.id === 'vec-k')).toBe(true)
              for (const vp of EWALD_LABEL_VIEWPORTS) {
                const boxes = labels.map((lb) => labelBoxPx(lb, m.fitBounds, vp.w, vp.h))
                for (const b of boxes) {
                  expect(b.x0).toBeGreaterThanOrEqual(4)
                  expect(b.x1).toBeLessThanOrEqual(vp.w - 4)
                  expect(b.y0).toBeGreaterThanOrEqual(4)
                  expect(b.y1).toBeLessThanOrEqual(vp.h - 4)
                }
                for (let i = 0; i < boxes.length; i++) {
                  for (let j = i + 1; j < boxes.length; j++) {
                    expect(
                      boxesOverlapPx(boxes[i], boxes[j], 2),
                      `${kind} a=${a} mode=${mode} lam=${lambda} ang=${ang} vp=${vp.w}x${vp.h}: ${labels[i].id} vs ${labels[j].id}`
                    ).toBe(false)
                  }
                }
              }
            }
          }
        }
      }
    }
  })

  it('store: cursori neutri non emettono pulse, mentre a e λ sì', () => {
    const st = useRecipEwaldStore
    st.setState({ angleDeg: 0, kg: 1.0, nAtoms: 10, pulse: null })
    st.getState().setAngle(2.8)
    expect(st.getState().pulse).toBeNull()
    st.getState().setKg(1.25)
    expect(st.getState().pulse).toBeNull()
    st.getState().setNAtoms(12)
    expect(st.getState().pulse).toBeNull()
    st.getState().setA(3.5)
    expect(st.getState().pulse?.quantities).toEqual(['a'])
    st.getState().setLambda(0.7093)
    expect(st.getState().pulse?.quantities).toEqual(['lambda'])
  })

  it('formatSliderUnit non inserisce spazio prima di °', () => {
    expect(formatSliderUnit(2.8, 1, '°')).toBe('2,8°')
    expect(formatSliderUnit(0, 1, '°')).toBe('0,0°')
    expect(formatSliderUnit(1.5406, 4, 'Å')).toBe('1,5406\u00A0Å')
    expect(formatSliderUnit(10, 0, '')).toBe('10')
  })

  it('tutte le formule KaTeX passano strict e le stringhe non contengono residui fuori da $…$', () => {
    const strictOpts = {
      ...KATEX_OPTIONS,
      throwOnError: true,
      strict: (code: string) => (code === 'htmlExtension' ? 'ignore' : 'error')
    } as const

    for (const tex of [FORMULA_EWALD, ...DEFS_EWALD, ...DEFS_LAUE, FORMULA_SUM, ...DEFS_SUM]) {
      const html = katex.renderToString(tex, { ...strictOpts, displayMode: tex === FORMULA_EWALD || tex === FORMULA_SUM })
      expect(html).not.toContain('katex-error')
    }

    const collectStrings = (obj: unknown): string[] => {
      if (typeof obj === 'string') return [obj]
      if (Array.isArray(obj)) return obj.flatMap(collectStrings)
      if (obj && typeof obj === 'object') return Object.values(obj).flatMap(collectStrings)
      return []
    }
    const checkRich = (txt: string): void => {
      const parts = txt.split('$')
      expect(parts.length % 2).toBe(1) // $ sempre bilanciati
      parts.forEach((seg, idx) => {
        if (idx % 2 === 1) {
          const html = katex.renderToString(seg, { ...strictOpts, displayMode: false })
          expect(html).not.toContain('katex-error')
        } else {
          expect(seg).not.toContain('\\htmlData')
          expect(seg).not.toContain('\\')
          expect(seg).not.toContain('**')
          expect(seg).not.toContain('_')
          expect(seg).not.toMatch(/\br\.\s*\d/)
          expect(seg).not.toMatch(/\bE28\b/)
          expect(seg).not.toMatch(/\s°/)
        }
      })
    }

    for (const txt of collectStrings(s.guide)) checkRich(txt)
    for (const txt of collectStrings([s.views, s.modes, s.params, s.ewaldView, s.values])) {
      expect(txt).not.toContain('\\htmlData')
      expect(txt).not.toContain('**')
      expect(txt).not.toContain('_')
      expect(txt).not.toMatch(/\br\.\s*\d/)
      expect(txt).not.toMatch(/\bE28\b/)
      expect(txt).not.toMatch(/\s°/)
    }
    expect(s.sumView.tag).toBe('Somma reticolare')
    expect(s.ewaldView.tag).toBe('Costruzione di Ewald')
  })
})
